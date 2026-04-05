import React, { useState, useEffect } from 'react';
import { Settings, Brain } from 'lucide-react';
import ApiKeySetup from './components/ApiKeySetup.jsx';
import ModeSelector from './components/ModeSelector.jsx';
import ScoreGauge from './components/ScoreGauge.jsx';
import SettingsPanel from './components/SettingsPanel.jsx';
import { DEFAULT_SETTINGS } from '../shared/constants.js';

/**
 * Sends a message to the service worker and returns the response.
 * @param {object} message - The message to send.
 * @returns {Promise<*>} The response.
 */
function sendMessage(message) {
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
 * Root popup component for CogniFlow.
 */
export default function App() {
  const [hasApiKey, setHasApiKey] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [score, setScore] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('main');
  const [error, setError] = useState(null);

  /**
   * Loads state from the service worker on mount.
   */
  useEffect(() => {
    async function loadState() {
      try {
        const state = await sendMessage({ type: 'GET_STATE' });
        if (state) {
          setHasApiKey(state.hasApiKey);

          let tabIsActive = false;
          try {
            // Get active status specifically from the current tab
            const tabs = await new Promise(resolve => chrome.tabs.query({ active: true, currentWindow: true }, resolve));
            if (tabs && tabs[0]?.id && tabs[0].url?.startsWith('http')) {
              const tabState = await new Promise(resolve => {
                chrome.tabs.sendMessage(tabs[0].id, { type: 'GET_TAB_STATE' }, (resp) => {
                  resolve(resp || { isActive: false });
                });
              });
              tabIsActive = tabState.isActive;
            }
          } catch (e) {
            console.warn('[CogniFlow] Could not get tab state:', e);
          }

          if (state.settings) {
            setSettings({ ...state.settings, isActive: tabIsActive });
          }

          // If we have an API key, try to get the score
          if (state.hasApiKey) {
            try {
              const scoreResult = await sendMessage({ type: 'GET_SCORE' });
              if (scoreResult?.score) {
                setScore(scoreResult.score);
              }
            } catch (scoreErr) {
              console.error('[CogniFlow] Get score error:', scoreErr);
            }
          }
        }
      } catch (err) {
        console.error('[CogniFlow] Load state error:', err);
        setError('Failed to connect to CogniFlow');
      }
    }

    loadState();
  }, []);

  /**
   * Called when the API key is successfully saved.
   */
  async function handleApiKeySaved() {
    try {
      const state = await sendMessage({ type: 'GET_STATE' });
      if (state) {
        setHasApiKey(state.hasApiKey);
        if (state.settings) {
          setSettings(state.settings);
        }
      }
    } catch (err) {
      console.error('[CogniFlow] Refresh after API key save error:', err);
    }
  }

  /**
   * Handles profile change.
   * @param {string} profile - The new profile name.
   */
  async function handleProfileChange(profile) {
    try {
      setSettings((prev) => ({ ...prev, profile }));
      await sendMessage({ type: 'SET_PROFILE', profile });
      
      // Automatically open settings panel for Custom mode
      if (profile === 'Custom') {
        setActiveTab('settings');
      }
    } catch (err) {
      console.error('[CogniFlow] Profile change error:', err);
      setError('Failed to change profile');
    }
  }

  /**
   * Toggles the active/inactive state.
   */
  async function handleToggleActive() {
    try {
      const newActive = !settings.isActive;
      setSettings((prev) => ({ ...prev, isActive: newActive }));
      setError(null);

      if (newActive) {
        setLoading(true);
      }

      const response = await sendMessage({
        type: 'TOGGLE_ACTIVE',
        isActive: newActive,
      });

      if (response?.error) {
        setError(response.error);
        setSettings((prev) => ({ ...prev, isActive: false }));
        setLoading(false);
        return;
      }

      // If activating, wait a moment then check for score
      if (newActive) {
        setTimeout(async () => {
          try {
            const scoreResult = await sendMessage({ type: 'GET_SCORE' });
            if (scoreResult?.score) {
              setScore(scoreResult.score);
            }
          } catch {
            // Score may not be ready yet
          }
          setLoading(false);
        }, 3000);
      } else {
        setScore(null);
        setLoading(false);
      }
    } catch (err) {
      console.error('[CogniFlow] Toggle active error:', err);
      setError('Failed to toggle CogniFlow');
      setLoading(false);
    }
  }

  /**
   * Handles settings updates from the SettingsPanel.
   * @param {object} newSettings - Partial settings to merge.
   */
  async function handleSettingsUpdate(newSettings) {
    try {
      setSettings((prev) => ({
        ...prev,
        customSettings: {
          ...prev.customSettings,
          ...newSettings.customSettings,
        },
      }));
      await sendMessage({ type: 'UPDATE_SETTINGS', settings: newSettings });
    } catch (err) {
      console.error('[CogniFlow] Settings update error:', err);
    }
  }

  /**
   * Clears the cache.
   */
  async function handleClearCache() {
    try {
      await sendMessage({ type: 'CLEAR_CACHE' });
      setScore(null);
    } catch (err) {
      console.error('[CogniFlow] Clear cache error:', err);
    }
  }

  // ---- Render: API Key Setup ----
  if (!hasApiKey) {
    return <ApiKeySetup onSaved={handleApiKeySaved} />;
  }

  // ---- Render: Settings Panel ----
  if (activeTab === 'settings') {
    return (
      <SettingsPanel
        settings={settings}
        onUpdate={handleSettingsUpdate}
        onBack={() => setActiveTab('main')}
      />
    );
  }

  // ---- Render: Main UI ----
  return (
    <div className="px-4 py-3">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Brain size={22} className="text-cogni-purple" />
          <h1 className="text-base font-bold text-gray-900">CogniFlow</h1>
        </div>
        <button
          onClick={() => setActiveTab('settings')}
          className="p-1.5 rounded-md hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
          aria-label="Settings"
        >
          <Settings size={18} />
        </button>
      </div>

      {/* Score Gauge */}
      <ScoreGauge score={score} loading={loading} />

      {/* Mode Selector */}
      <ModeSelector
        currentProfile={settings.profile}
        onProfileChange={handleProfileChange}
      />

      {/* Activate / Deactivate Button */}
      <button
        onClick={handleToggleActive}
        disabled={loading}
        className={`w-full py-2.5 text-sm font-medium rounded-lg transition-colors mb-3 ${settings.isActive
          ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          : loading
            ? 'bg-gray-400 text-white cursor-not-allowed'
            : 'bg-cogni-purple text-white hover:bg-cogni-purple-dark'
          }`}
      >
        {loading
          ? 'Analyzing...'
          : settings.isActive
            ? 'Deactivate CogniFlow'
            : 'Activate CogniFlow'}
      </button>

      {/* Error Banner */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-3">
          <p className="text-xs text-red-600">{error}</p>
        </div>
      )}

      {/* Clear Cache */}
      <button
        onClick={handleClearCache}
        className="w-full py-1.5 text-[11px] text-gray-400 hover:text-gray-600 transition-colors"
      >
        Clear cache
      </button>
    </div>
  );
}
