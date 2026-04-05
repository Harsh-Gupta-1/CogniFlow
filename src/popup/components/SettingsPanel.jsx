import React from 'react';
import { ChevronLeft } from 'lucide-react';
import ToggleSwitch from './ToggleSwitch.jsx';

/** Font family options for the Custom mode dropdown */
const FONT_OPTIONS = [
  { label: 'System UI', value: 'system-ui, sans-serif' },
  { label: 'Arial', value: 'Arial, sans-serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Verdana', value: 'Verdana, sans-serif' },
  { label: 'OpenDyslexic', value: '"OpenDyslexic", "Open Dyslexic", Arial, sans-serif' },
];

/**
 * Settings panel for Custom mode sliders and general toggles.
 * @param {{
 *   settings: object,
 *   onUpdate: (newSettings: object) => void,
 *   onBack: () => void,
 * }} props
 */
export default function SettingsPanel({ settings, onUpdate, onBack }) {
  const customSettings = settings.customSettings || {};
  const isCustom = settings.profile === 'Custom';

  /**
   * Updates a single custom setting value.
   * @param {string} key - The setting key.
   * @param {*} value - The new value.
   */
  function updateCustom(key, value) {
    onUpdate({
      customSettings: {
        ...customSettings,
        [key]: value,
      },
    });
  }

  /**
   * Clears the API key from storage and reloads the popup.
   */
  async function handleClearApiKey() {
    try {
      await chrome.storage.local.remove('groqApiKey');
      window.location.reload();
    } catch (err) {
      console.error('[CogniFlow] Clear API key error:', err);
    }
  }

  /**
   * Clears the results cache.
   */
  async function handleClearCache() {
    try {
      await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({ type: 'CLEAR_CACHE' }, (res) => {
          if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
          else resolve(res);
        });
      });
    } catch (err) {
      console.error('[CogniFlow] Clear cache error:', err);
    }
  }

  return (
    <div className="px-4 py-3">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <button
          onClick={onBack}
          className="p-1 rounded-md hover:bg-gray-100 text-gray-500 transition-colors"
          aria-label="Back"
        >
          <ChevronLeft size={18} />
        </button>
        <h2 className="text-sm font-bold text-gray-900">Settings</h2>
      </div>

      {/* Custom Mode Settings */}
      {isCustom && (
        <div className="mb-4">
          <h3 className="text-[10px] uppercase tracking-wider text-gray-400 font-medium mb-3">
            Custom Mode
          </h3>

          {/* Font Family */}
          <div className="mb-3">
            <label className="text-xs text-gray-600 block mb-1">Font Family</label>
            <select
              value={customSettings.fontFamily || 'system-ui, sans-serif'}
              onChange={(e) => updateCustom('fontFamily', e.target.value)}
              className="w-full text-xs border border-gray-300 rounded-md px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-cogni-purple"
            >
              {FONT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Font Size */}
          <div className="mb-3">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-gray-600">Font Size</label>
              <span className="text-xs text-gray-400">{customSettings.fontSize || 16}px</span>
            </div>
            <input
              type="range"
              min="14"
              max="24"
              step="1"
              value={customSettings.fontSize || 16}
              onChange={(e) => updateCustom('fontSize', Number(e.target.value))}
              className="w-full h-1.5 bg-gray-200 rounded-full appearance-none cursor-pointer accent-cogni-purple"
            />
          </div>

          {/* Line Height */}
          <div className="mb-3">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-gray-600">Line Height</label>
              <span className="text-xs text-gray-400">{customSettings.lineHeight || 1.6}</span>
            </div>
            <input
              type="range"
              min="1.4"
              max="2.2"
              step="0.1"
              value={customSettings.lineHeight || 1.6}
              onChange={(e) => updateCustom('lineHeight', Number(e.target.value))}
              className="w-full h-1.5 bg-gray-200 rounded-full appearance-none cursor-pointer accent-cogni-purple"
            />
          </div>

          {/* Letter Spacing */}
          <div className="mb-3">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-gray-600">Letter Spacing</label>
              <span className="text-xs text-gray-400">{customSettings.letterSpacing || 0}em</span>
            </div>
            <input
              type="range"
              min="0"
              max="0.1"
              step="0.01"
              value={customSettings.letterSpacing || 0}
              onChange={(e) => updateCustom('letterSpacing', Number(e.target.value))}
              className="w-full h-1.5 bg-gray-200 rounded-full appearance-none cursor-pointer accent-cogni-purple"
            />
          </div>

          {/* Background Color */}
          <div className="mb-3">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-gray-600">Background Color</label>
              <input
                type="color"
                value={customSettings.backgroundColor || '#FFFFFF'}
                onChange={(e) => updateCustom('backgroundColor', e.target.value)}
                className="w-6 h-6 border border-gray-300 rounded cursor-pointer"
              />
            </div>
          </div>

          {/* Max Width */}
          <div className="mb-3">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-gray-600">Max Width</label>
              <span className="text-xs text-gray-400">{customSettings.maxWidth || 900}px</span>
            </div>
            <input
              type="range"
              min="600"
              max="1200"
              step="50"
              value={customSettings.maxWidth || 900}
              onChange={(e) => updateCustom('maxWidth', Number(e.target.value))}
              className="w-full h-1.5 bg-gray-200 rounded-full appearance-none cursor-pointer accent-cogni-purple"
            />
          </div>

          <hr className="my-3 border-gray-100" />
        </div>
      )}

      {/* General Settings */}
      <div className="mb-4">
        <h3 className="text-[10px] uppercase tracking-wider text-gray-400 font-medium mb-3">
          General
        </h3>
        <div className="space-y-3">
          <ToggleSwitch
            label="Pause all animations"
            checked={customSettings.pauseAnimations ?? true}
            onChange={(val) => updateCustom('pauseAnimations', val)}
          />
          <ToggleSwitch
            label="Block popups & overlays"
            checked={customSettings.blockPopups ?? true}
            onChange={(val) => updateCustom('blockPopups', val)}
          />
          <ToggleSwitch
            label="Simplify page text"
            checked={customSettings.simplifyText ?? true}
            onChange={(val) => updateCustom('simplifyText', val)}
          />
        </div>
      </div>

      {/* Danger Zone */}
      <div>
        <h3 className="text-[10px] uppercase tracking-wider text-gray-400 font-medium mb-3">
          Danger Zone
        </h3>
        <div className="flex flex-col gap-2">
          <button
            onClick={handleClearApiKey}
            className="w-full py-1.5 text-xs text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
          >
            Clear API Key
          </button>
          <button
            onClick={handleClearCache}
            className="w-full py-1.5 text-xs text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
          >
            Clear Cache
          </button>
        </div>
      </div>
    </div>
  );
}
