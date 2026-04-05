import React, { useState } from 'react';
import { Brain, Eye, EyeOff } from 'lucide-react';

/**
 * First-run API key setup screen.
 * @param {{ onSaved: () => void }} props
 */
export default function ApiKeySetup({ onSaved }) {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  /**
   * Saves the API key to chrome.storage.local via the service worker.
   */
  async function handleSave() {
    if (!apiKey.trim()) {
      setError('Please enter your API key');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const response = await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage(
          { type: 'SAVE_API_KEY', apiKey: apiKey.trim() },
          (res) => {
            if (chrome.runtime.lastError) {
              reject(new Error(chrome.runtime.lastError.message));
            } else {
              resolve(res);
            }
          }
        );
      });

      if (response?.success) {
        onSaved();
      } else {
        setError(response?.error || 'Failed to save API key');
      }
    } catch (err) {
      console.error('[CogniFlow] Save API key error:', err);
      setError(err.message || 'Failed to save API key');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col items-center px-6 pt-8 pb-6">
      {/* Icon */}
      <div className="mb-4">
        <Brain size={48} color="#6C63FF" strokeWidth={1.5} />
      </div>

      {/* Heading */}
      <h1 className="text-lg font-bold text-gray-900 mb-1">
        Welcome to CogniFlow
      </h1>
      <p className="text-xs text-gray-500 text-center mb-6">
        Enter your free Groq API key to get started
      </p>

      {/* API Key Input */}
      <div className="relative w-full mb-2">
        <input
          type={showKey ? 'text' : 'password'}
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="gsk_..."
          className="w-full px-3 py-2 pr-10 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cogni-purple focus:border-transparent"
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSave();
          }}
        />
        <button
          type="button"
          onClick={() => setShowKey(!showKey)}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          aria-label={showKey ? 'Hide API key' : 'Show API key'}
        >
          {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>

      {/* Error */}
      {error && (
        <p className="text-xs text-red-500 mb-2 w-full">{error}</p>
      )}

      {/* Link to get API key */}
      <a
        href="https://console.groq.com/keys"
        target="_blank"
        rel="noopener noreferrer"
        className="text-xs text-cogni-purple hover:text-cogni-purple-dark mb-4 self-start"
      >
        Get a free Groq API key →
      </a>

      {/* Save Button */}
      <button
        onClick={handleSave}
        disabled={saving}
        className={`w-full py-2.5 text-sm font-medium text-white rounded-lg transition-colors ${saving
          ? 'bg-gray-400 cursor-not-allowed'
          : 'bg-cogni-purple hover:bg-cogni-purple-dark'
          }`}
      >
        {saving ? 'Saving...' : 'Save API Key'}
      </button>
    </div>
  );
}
