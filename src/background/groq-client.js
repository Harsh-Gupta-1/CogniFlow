/**
 * CogniFlow — Groq Client
 * Handles all communication with the Groq API.
 * Implements request queuing, rate-limit retry with exponential backoff,
 * and strict inter-request delays to stay within the free-tier TPM/RPM limits.
 */

import { safeParseJSON } from '../shared/utils.js';

const GROQ_MODEL = 'llama-3.1-8b-instant';
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

// Minimum gap between any two requests (ms).
// Groq free-tier: 30 RPM → 1 req/2s, but TPM is the real bottleneck (6,000).
// Using 6s to be safe so that two calls (score + simplify) fit in a minute.
const MIN_REQUEST_GAP_MS = 6000;

// Retry settings for 429 (rate-limit) responses
const MAX_RETRIES = 3;
const INITIAL_BACKOFF_MS = 15000; // 15 seconds — enough for TPM window to reset

export class GroqClient {
  constructor(apiKey) {
    this.apiKey = apiKey;
  }

  /**
   * Makes a request to the Groq API with queuing and rate-limit retry.
   * @param {object} body - The request body.
   * @returns {Promise<object>} The parsed JSON response.
   */
  async _request(body) {
    return new Promise((resolve, reject) => {
      // Queue requests to ensure serial execution
      GroqClient._queue = GroqClient._queue.then(async () => {
        // Enforce minimum gap between requests
        const elapsed = Date.now() - GroqClient.lastRequestTime;
        if (elapsed < MIN_REQUEST_GAP_MS) {
          await new Promise((r) => setTimeout(r, MIN_REQUEST_GAP_MS - elapsed));
        }

        let lastError = null;

        for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
          try {
            const response = await fetch(GROQ_API_URL, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${this.apiKey}`,
              },
              body: JSON.stringify(body),
            });

            GroqClient.lastRequestTime = Date.now();

            if (response.status === 429) {
              // Rate limited — wait and retry with exponential backoff
              const backoff = INITIAL_BACKOFF_MS * Math.pow(2, attempt);
              console.warn(
                `[CogniFlow] Groq rate limit hit (429). Retrying in ${backoff / 1000}s (attempt ${attempt + 1}/${MAX_RETRIES})...`
              );
              await new Promise((r) => setTimeout(r, backoff));
              continue;
            }

            if (!response.ok) {
              const errText = await response.text().catch(() => '');
              if (response.status === 401) {
                reject(new Error('Invalid Groq API key. Check your key in settings.'));
                return;
              }
              reject(new Error(`Groq API error (${response.status}): ${errText.slice(0, 300)}`));
              return;
            }

            resolve(await response.json());
            return;
          } catch (err) {
            lastError = err;
            if (attempt < MAX_RETRIES) {
              const backoff = INITIAL_BACKOFF_MS * Math.pow(2, attempt);
              console.warn(
                `[CogniFlow] Groq request failed: ${err.message}. Retrying in ${backoff / 1000}s...`
              );
              await new Promise((r) => setTimeout(r, backoff));
            }
          }
        }

        // All retries exhausted
        reject(lastError || new Error('Groq request failed after retries'));
      });
    });
  }

  /**
   * Extracts the text content from a Groq chat completion response.
   * @param {object} response - The Groq API response.
   * @returns {string} The extracted text content.
   */
  _extractText(response) {
    return response?.choices?.[0]?.message?.content || '';
  }

  /**
   * Sends a prompt to Groq and returns the parsed JSON result.
   * Uses JSON mode to enforce structured output.
   * @param {string} systemPrompt - The system prompt.
   * @param {string} userInput - The user input.
   * @returns {Promise<object>} The parsed JSON object from Groq's response.
   */
  async generateJSON(systemPrompt, userInput) {
    const response = await this._request({
      model: GROQ_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userInput },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
    });

    const text = this._extractText(response);
    const parsed = safeParseJSON(text);

    if (parsed === null) {
      throw new Error('Groq returned invalid JSON');
    }

    return parsed;
  }

  /**
   * Creates a GroqClient from the API key stored in chrome.storage.local.
   * @returns {Promise<GroqClient>} A new GroqClient instance.
   */
  static async fromStorage() {
    const { groqApiKey } = await chrome.storage.local.get('groqApiKey');
    if (!groqApiKey) {
      throw new Error('No API key configured');
    }
    return new GroqClient(groqApiKey);
  }
}

// Static queue and timestamp for rate limiting
GroqClient._queue = Promise.resolve();
GroqClient.lastRequestTime = 0;
