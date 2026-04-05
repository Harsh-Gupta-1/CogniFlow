/**
 * CogniFlow — Content Script
 * Entry point injected into every page. Orchestrates DOM extraction,
 * style injection, text simplification, and page revert.
 */

import { extractPageContent, extractSegmentsFromNode } from './dom-extractor.js';
import { applySimplifications, revertAll, blockElements, revertBlocked } from './dom-patcher.js';
import { injectStyles, removeStyles, buildCssVarsFromSettings } from './css-injector.js';
import { startObserver } from './observer.js';
import { PROFILE_CSS_PRESETS } from '../shared/constants.js';

let isActive = false;
let currentProfile = 'ADHD';
let observer = null;
let isProcessing = false;  // Mutex guard to prevent duplicate API calls

/**
 * Sends a message to the service worker and returns the response.
 * @param {object} message - The message to send.
 * @returns {Promise<*>} The response from the service worker.
 */
function sendToBackground(message) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(response);
      }
    });
  });
}

/**
 * Triggers a full page simplification cycle:
 * extracts content → sends to service worker → service worker runs AI agents.
 */
async function triggerFullSimplification() {
  // Prevent duplicate calls
  if (isProcessing) {
    console.log('[CogniFlow] Already processing, skipping duplicate call');
    return;
  }
  isProcessing = true;

  try {
    const { segments, cssSnapshot, domSnapshot } = extractPageContent();
    console.log(`[CogniFlow] Sending ${segments.length} segments for simplification...`);

    const response = await sendToBackground({
      type: 'TRIGGER_SIMPLIFY',
      url: location.href,
      profile: currentProfile,
      segments,
      cssSnapshot,
      domSnapshot,
    });

    // Apply results directly from the response instead of waiting for
    // a separate APPLY_RESULTS message (which is unreliable in MV3)
    if (response && !response.error) {
      const cssVars = response.layoutOverrides?.cssVars || PROFILE_CSS_PRESETS[currentProfile] || {};
      injectStyles(cssVars, currentProfile);

      if (response.layoutOverrides?.blockSelectors) {
        blockElements(response.layoutOverrides.blockSelectors);
      }

      if (response.simplifications && response.simplifications.length > 0) {
        applySimplifications(response.simplifications);
        console.log(`[CogniFlow] ✅ Applied ${response.simplifications.length} text rewrites`);
      } else {
        console.warn('[CogniFlow] ⚠️ No text simplifications returned from AI');
      }

      isActive = true;
    } else {
      console.error('[CogniFlow] AI returned error:', response?.error);
    }
  } catch (err) {
    console.error('[CogniFlow] triggerFullSimplification error:', err);
  } finally {
    isProcessing = false;
  }
}

/**
 * Sends page content to the service worker for scoring only (no simplification).
 */
async function triggerAutoScore() {
  try {
    const { cssSnapshot, domSnapshot } = extractPageContent();

    await sendToBackground({
      type: 'TRIGGER_SIMPLIFY',
      url: location.href,
      profile: currentProfile,
      segments: [],
      cssSnapshot,
      domSnapshot,
    });
  } catch (err) {
    console.error('[CogniFlow] triggerAutoScore error:', err);
  }
}

let isNewContentProcessing = false;

/**
 * Handles new DOM content detected by the MutationObserver.
 * @param {Node} newNode - The newly added DOM node.
 */
async function handleNewContent(newNode) {
  if (!isActive || isProcessing || isNewContentProcessing) return;

  isNewContentProcessing = true;
  try {
    const segments = extractSegmentsFromNode(newNode);
    if (segments.length > 0) {
      const response = await sendToBackground({
        type: 'TRIGGER_SIMPLIFY',
        url: location.href,
        profile: currentProfile,
        segments,
        cssSnapshot: '',
        domSnapshot: '',
      });

      if (response && response.simplifications) {
        applySimplifications(response.simplifications);
      }
    }
  } catch (err) {
    console.error('[CogniFlow] handleNewContent error:', err);
  } finally {
    isNewContentProcessing = false;
  }
}

// ---------------------------------------------------------------------------
// Message listener — receives commands from service worker and popup
// ---------------------------------------------------------------------------

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  try {
    switch (message.type) {
      case 'GET_TAB_STATE': {
        sendResponse({ isActive, profile: currentProfile });
        break;
      }

      case 'INJECT_CUSTOM_CSS': {
        if (currentProfile === 'Custom' && isActive) {
          const cssVars = buildCssVarsFromSettings(message.settings);
          injectStyles(cssVars, currentProfile);
        }
        sendResponse({ success: true });
        break;
      }

      case 'APPLY_RESULTS': {
        const { simplifications, layoutOverrides, score } = message;

        // Service worker already merges profile presets + AI overrides
        // so use layoutOverrides.cssVars directly
        const cssVars = layoutOverrides?.cssVars || PROFILE_CSS_PRESETS[currentProfile] || {};

        injectStyles(cssVars, currentProfile);

        if (layoutOverrides?.blockSelectors) {
          blockElements(layoutOverrides.blockSelectors);
        }

        if (simplifications && simplifications.length > 0) {
          applySimplifications(simplifications);
        }

        isActive = true;
        console.log(`[CogniFlow] Applied: ${simplifications?.length || 0} rewrites, ${layoutOverrides?.blockSelectors?.length || 0} blocked elements`);
        sendResponse({ success: true });
        break;
      }

      case 'REVERT': {
        revertAll();
        revertBlocked();
        removeStyles();
        if (observer) observer.takeRecords();
        isActive = false;
        sendResponse({ success: true });
        break;
      }

      case 'UPDATE_PROFILE': {
        const newProfile = message.profile || currentProfile;
        const wasActive = isActive;

        if (wasActive) {
          // Revert old profile's changes first
          revertAll();
          revertBlocked();
          removeStyles();
          if (observer) observer.takeRecords();
        }

        currentProfile = newProfile;

        if (wasActive) {
          // Re-trigger full simplification with new profile
          console.log(`[CogniFlow] Profile switched to ${newProfile}, re-processing...`);
          triggerFullSimplification();
        }

        sendResponse({ success: true });
        break;
      }

      case 'TRIGGER_SIMPLIFY': {
        // Triggered by service worker when user activates via popup
        triggerFullSimplification();
        sendResponse({ success: true });
        break;
      }

      case 'AUTO_SCORE': {
        triggerAutoScore();
        sendResponse({ success: true });
        break;
      }

      default:
        sendResponse({ error: `Unknown content message type: ${message.type}` });
    }
  } catch (err) {
    console.error('[CogniFlow] Content message handler error:', err);
    sendResponse({ error: err.message });
  }

  return true; // Keep message channel open
});

// ---------------------------------------------------------------------------
// Initialization
// ---------------------------------------------------------------------------

(async function init() {
  try {
    const state = await sendToBackground({ type: 'GET_STATE' });

    if (state && state.settings) {
      currentProfile = state.settings.profile || 'ADHD';
      // Do NOT auto-simplify on page load — wait for user to click Activate
      // isActive is only set to true when APPLY_RESULTS is received
    }

    // Start observing for SPA content changes
    observer = startObserver(handleNewContent);
  } catch (err) {
    console.error('[CogniFlow] Content script init error:', err);
  }
})();

// Cleanup on unload
window.addEventListener('unload', () => {
  if (observer) {
    observer.disconnect();
    observer = null;
  }
});
