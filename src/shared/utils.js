/**
 * CogniFlow — Shared Utility Functions
 */

import { SCORE_COLORS } from './constants.js';

/**
 * Returns a stable XPath string for any DOM node.
 * @param {Node} node - The DOM node to generate an XPath for.
 * @returns {string} The full XPath string (e.g., "/html/body/main/p[2]").
 */
export function getXPath(node) {
  if (!node) return '';
  if (node.nodeType === Node.DOCUMENT_NODE) return '/';

  const parts = [];
  let current = node.nodeType === Node.TEXT_NODE ? node.parentNode : node;

  while (current && current !== document) {
    let index = 1;
    let sibling = current.previousSibling;
    while (sibling) {
      if (
        sibling.nodeType === Node.ELEMENT_NODE &&
        sibling.nodeName === current.nodeName
      ) {
        index++;
      }
      sibling = sibling.previousSibling;
    }

    const tagName = current.nodeName.toLowerCase();
    parts.unshift(`${tagName}[${index}]`);
    current = current.parentNode;
  }

  return '/' + parts.join('/');
}

/**
 * Finds a DOM node by its XPath string.
 * @param {string} xpath - The XPath string to evaluate.
 * @returns {Node|null} The matched node, or null if not found.
 */
export function findNodeByXPath(xpath) {
  try {
    const result = document.evaluate(
      xpath,
      document,
      null,
      XPathResult.FIRST_ORDERED_NODE_TYPE,
      null
    );
    return result.singleNodeValue;
  } catch (err) {
    console.error('[CogniFlow] XPath lookup failed:', xpath, err);
    return null;
  }
}

/**
 * Truncates a string to maxLength chars, appending '...' if truncated.
 * @param {string} str - The string to truncate.
 * @param {number} maxLength - Maximum length before truncation.
 * @returns {string} The (possibly truncated) string.
 */
export function truncate(str, maxLength) {
  if (!str) return '';
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength) + '...';
}

/**
 * Returns a color string based on a score value.
 * @param {number} score - Score between 0 and 100.
 * @returns {string} Hex color string.
 */
export function getScoreColor(score) {
  if (score >= 70) return SCORE_COLORS.good;
  if (score >= 40) return SCORE_COLORS.medium;
  return SCORE_COLORS.poor;
}

/**
 * Returns a debounced version of fn with the given delay.
 * @param {Function} fn - The function to debounce.
 * @param {number} delay - Delay in milliseconds.
 * @returns {Function} The debounced function.
 */
export function debounce(fn, delay) {
  let timer = null;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

/**
 * Deep merges two objects. source values override target values.
 * Arrays are replaced, not concatenated.
 * @param {object} target - The target object.
 * @param {object} source - The source object to merge in.
 * @returns {object} A new merged object.
 */
export function deepMerge(target, source) {
  const output = { ...target };
  for (const key of Object.keys(source)) {
    if (
      source[key] &&
      typeof source[key] === 'object' &&
      !Array.isArray(source[key]) &&
      target[key] &&
      typeof target[key] === 'object' &&
      !Array.isArray(target[key])
    ) {
      output[key] = deepMerge(target[key], source[key]);
    } else {
      output[key] = source[key];
    }
  }
  return output;
}

/**
 * Strips HTML tags from a string, returning plain text.
 * @param {string} html - The HTML string to strip.
 * @returns {string} Plain text content.
 */
export function stripHTML(html) {
  if (!html) return '';
  return html.replace(/<[^>]*>/g, '');
}

/**
 * Chunks an array into sub-arrays of at most size n.
 * @param {Array} arr - The array to chunk.
 * @param {number} n - Maximum chunk size.
 * @returns {Array<Array>} Array of chunks.
 */
export function chunk(arr, n) {
  if (!arr || n <= 0) return [];
  const chunks = [];
  for (let i = 0; i < arr.length; i += n) {
    chunks.push(arr.slice(i, i + n));
  }
  return chunks;
}

/**
 * Returns the current active tab using the chrome.tabs API.
 * @returns {Promise<chrome.tabs.Tab>} The active tab object.
 */
export async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

/**
 * Safely parses a JSON string, returning null on failure instead of throwing.
 * @param {string} str - The JSON string to parse.
 * @returns {*|null} The parsed value, or null if parsing fails.
 */
export function safeParseJSON(str) {
  try {
    return JSON.parse(str);
  } catch {
    return null;
  }
}

/**
 * Sends a message via chrome.runtime.sendMessage and returns a Promise.
 * @param {object} message - The message object to send.
 * @returns {Promise<*>} The response from the message handler.
 */
export function sendMessage(message) {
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
