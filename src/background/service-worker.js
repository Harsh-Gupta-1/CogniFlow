/**
 * CogniFlow — Service Worker (Background Script)
 * Central coordinator for all message handling, AI orchestration, and badge updates.
 */

import { GroqClient } from './groq-client.js';
import { CacheManager } from './cache-manager.js';
import { scoreAndAnalyze } from '../agents/scoring-agent.js';
import { simplifyPage } from '../agents/simplify-agent.js';
import { DEFAULT_SETTINGS, PROFILE_CSS_PRESETS } from '../shared/constants.js';
import { deepMerge, getActiveTab } from '../shared/utils.js';

// ---------------------------------------------------------------------------
// Installation handler
// ---------------------------------------------------------------------------

chrome.runtime.onInstalled.addListener(async () => {
  try {
    await chrome.storage.sync.set(DEFAULT_SETTINGS);
    console.log('[CogniFlow] Installed — default settings saved');
  } catch (err) {
    console.error('[CogniFlow] Install error:', err);
  }
});

// ---------------------------------------------------------------------------
// Badge update utility
// ---------------------------------------------------------------------------

/**
 * Updates the extension badge with the cognitive accessibility score.
 * @param {number} score - The overall score (0-100).
 * @param {number} tabId - The tab ID to update the badge for.
 */
function updateBadge(score, tabId) {
  try {
    const roundedScore = Math.round(score);
    let color = '#EF4444'; // red by default

    if (roundedScore >= 70) {
      color = '#22C55E'; // green
    } else if (roundedScore >= 40) {
      color = '#F59E0B'; // amber
    }

    chrome.action.setBadgeText({ text: String(roundedScore), tabId });
    chrome.action.setBadgeBackgroundColor({ color, tabId });
  } catch (err) {
    console.error('[CogniFlow] Badge update error:', err);
  }
}

// ---------------------------------------------------------------------------
// Message handler
// ---------------------------------------------------------------------------

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const handleAsync = async () => {
    try {
      switch (message.type) {
        // ----- GET_STATE -----
        case 'GET_STATE': {
          const settings = await chrome.storage.sync.get(null);
          const { groqApiKey } = await chrome.storage.local.get('groqApiKey');
          return {
            settings: {
              profile: settings.profile || DEFAULT_SETTINGS.profile,
              customSettings: settings.customSettings || DEFAULT_SETTINGS.customSettings,
            },
            hasApiKey: !!groqApiKey,
          };
        }

        // ----- SET_PROFILE -----
        case 'SET_PROFILE': {
          await chrome.storage.sync.set({ profile: message.profile });

          // Tell the active tab's content script to switch profile
          const tab = await getActiveTab();
          if (tab && tab.id && tab.url?.startsWith('http')) {
            try {
              // Clear cache for this URL so new profile gets fresh results
              await CacheManager.clearForUrl(tab.url);
              await chrome.tabs.sendMessage(tab.id, {
                type: 'UPDATE_PROFILE',
                profile: message.profile,
              });
            } catch (tabErr) {
              console.warn('[CogniFlow] Could not update profile on tab:', tabErr);
            }
          }

          return { success: true };
        }

        case 'UPDATE_SETTINGS': {
          const currentSettings = await chrome.storage.sync.get(null);
          const merged = deepMerge(currentSettings, message.settings);
          await chrome.storage.sync.set(merged);

          // Clear cache so that if the user tweaks custom settings, the next analysis uses the fresh settings
          await CacheManager.clear();
          
          // Live preview: broadcast fast CSS update down to the active tab
          const tab = await getActiveTab();
          if (tab && tab.id) {
            try {
              await chrome.tabs.sendMessage(tab.id, {
                type: 'INJECT_CUSTOM_CSS',
                settings: merged.customSettings,
              });
            } catch (e) {
              // Tab likely doesn't have the content script injected yet
            }
          }
          
          return { success: true };
        }

        case 'SAVE_API_KEY': {
          await chrome.storage.local.set({ groqApiKey: message.apiKey });
          return { success: true };
        }

        // ----- TOGGLE_ACTIVE -----
        case 'TOGGLE_ACTIVE': {
          if (message.isActive) {
            const tab = await getActiveTab();
            if (tab && tab.id && tab.url?.startsWith('http')) {
              try {
                await chrome.tabs.sendMessage(tab.id, {
                  type: 'TRIGGER_SIMPLIFY',
                });
              } catch (tabErr) {
                console.warn('[CogniFlow] Content script not ready on tab:', tab.url);
              }
            }
          } else {
            // Deactivating — revert page
            const tab = await getActiveTab();
            if (tab && tab.id && tab.url?.startsWith('http')) {
              try {
                await chrome.tabs.sendMessage(tab.id, { type: 'REVERT' });
              } catch (tabErr) {
                console.warn('[CogniFlow] Content script not ready on tab:', tab.url);
              }
            }
          }

          return { success: true };
        }

        // ----- TRIGGER_SIMPLIFY -----
        case 'TRIGGER_SIMPLIFY': {
          const { url, profile, segments, cssSnapshot, domSnapshot } = message;

          let client;
          try {
            client = await GroqClient.fromStorage();
          } catch {
            return { error: 'No API key configured. Please set your Groq API key.' };
          }

          // Check cache
          const cached = await CacheManager.get(url, profile);
          if (cached && cached.score && cached.simplifications) {
            // Cache HIT — send results to content script
            const tabId = sender.tab?.id;
            if (tabId) {
              updateBadge(cached.score.overallScore, tabId);
              chrome.tabs.sendMessage(tabId, {
                type: 'APPLY_RESULTS',
                simplifications: cached.simplifications,
                layoutOverrides: cached.layoutOverrides || { cssVars: {}, blockSelectors: [] },
                score: cached.score,
              });
            }
            return {
              score: cached.score,
              layoutOverrides: cached.layoutOverrides,
              simplifications: cached.simplifications,
            };
          }

          // Cache MISS — run agents sequentially to stay within RPM limits
          const { score: scoreResult, layout: layoutResult } = await scoreAndAnalyze(
            client, domSnapshot, cssSnapshot
          );

          let simplifyResult = [];

          // Should we simplify text? Check if user toggled it off in custom settings
          let shouldSimplify = true;
          let customSettings = null;

          if (profile === 'Custom') {
            const stored = await chrome.storage.sync.get('customSettings');
            customSettings = stored.customSettings;
            if (customSettings && customSettings.simplifyText === false) {
              shouldSimplify = false;
            }
          }

          if (shouldSimplify && segments && segments.length > 0) {
            try {
              simplifyResult = await simplifyPage(client, segments, profile);
              console.log(`[CogniFlow] Simplify returned ${simplifyResult.length} rewrites`);
            } catch (simplifyErr) {
              console.error('[CogniFlow] Simplify call FAILED:', simplifyErr.message);
              // Continue with empty simplifications — score + layout still apply
            }
          }

          // Merge layout with profile presets
          let profilePresets = PROFILE_CSS_PRESETS[profile] || {};

          if (profile === 'Custom' && customSettings) {
            profilePresets = {
              '--cogni-font-family': customSettings.fontFamily || profilePresets['--cogni-font-family'],
              '--cogni-font-size': customSettings.fontSize ? `${customSettings.fontSize}px` : profilePresets['--cogni-font-size'],
              '--cogni-line-height': customSettings.lineHeight || profilePresets['--cogni-line-height'],
              '--cogni-letter-spacing': customSettings.letterSpacing !== undefined ? `${customSettings.letterSpacing}em` : profilePresets['--cogni-letter-spacing'],
              '--cogni-bg': customSettings.backgroundColor || profilePresets['--cogni-bg'],
              '--cogni-max-width': customSettings.maxWidth ? `${customSettings.maxWidth}px` : profilePresets['--cogni-max-width'],
              '--cogni-animation-state': customSettings.pauseAnimations ? 'paused' : 'running',
            };
          }

          const mergedCssVars = { ...profilePresets };
          const mergedLayout = {
            cssVars: mergedCssVars,
            blockSelectors: layoutResult.blockSelectors || [],
          };

          // ONLY cache if it was a successful API call
          const isFailure = scoreResult.topIssues.includes('Check your API key in settings') ||
            scoreResult.topIssues.includes('Could not analyze this page');

          if (!isFailure) {
            await CacheManager.set(url, profile, {
              score: scoreResult,
              layoutOverrides: mergedLayout,
              simplifications: simplifyResult,
            });
          }

          // Update badge
          const tabId = sender.tab?.id;
          if (tabId) {
            updateBadge(scoreResult.overallScore, tabId);

            // Send results to content script
            chrome.tabs.sendMessage(tabId, {
              type: 'APPLY_RESULTS',
              simplifications: simplifyResult,
              layoutOverrides: mergedLayout,
              score: scoreResult,
            });
          }

          return {
            score: scoreResult,
            layoutOverrides: mergedLayout,
            simplifications: simplifyResult,
          };
        }

        // ----- GET_SCORE -----
        case 'GET_SCORE': {
          const tab = await getActiveTab();
          if (!tab || !tab.url) {
            return { score: null };
          }

          const settings = await chrome.storage.sync.get('profile');
          const profile = settings.profile || 'ADHD';

          // Check cache first
          const cached = await CacheManager.get(tab.url, profile);
          if (cached && cached.score) {
            updateBadge(cached.score.overallScore, tab.id);
            return { score: cached.score };
          }

          return { score: null };
        }

        // ----- REVERT_PAGE -----
        case 'REVERT_PAGE': {
          const tab = await getActiveTab();
          if (tab && tab.id) {
            try {
              await chrome.tabs.sendMessage(tab.id, { type: 'REVERT' });
            } catch (tabErr) {
              console.warn('[CogniFlow] Could not send revert:', tabErr);
            }
          }
          return { success: true };
        }

        // ----- CLEAR_CACHE -----
        case 'CLEAR_CACHE': {
          await CacheManager.clear();
          return { success: true };
        }

        default:
          return { error: `Unknown message type: ${message.type}` };
      }
    } catch (err) {
      console.error('[CogniFlow] Message handler error:', err);
      return { error: err.message || 'Unknown error' };
    }
  };

  // Run async handler and respond
  handleAsync().then(sendResponse);

  // Return true to keep the message channel open for async response
  return true;
});

// Note: No auto-score on tab change — CogniFlow only activates when the user
// explicitly clicks "Activate CogniFlow" in the popup. This prevents unwanted
// API calls and unexpected page modifications.
