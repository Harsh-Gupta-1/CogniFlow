/**
 * CogniFlow — DOM Patcher
 * Applies and reverts text rewrites and element blocking on the page.
 */

import { findNodeByXPath } from '../shared/utils.js';

/** @type {Map<string, string>} Map of xpath -> original innerHTML for revert */
const patchedNodes = new Map();

/** @type {Map<string, Array<{ element: HTMLElement, originalDisplay: string }>>} */
const blockedElements = new Map();

/**
 * Applies simplified text rewrites to the page DOM.
 * @param {Array<{ xpath: string, rewrittenHTML: string }>} results - Array of rewrite results.
 */
export function applySimplifications(results) {
  if (!results || !Array.isArray(results)) return;

  for (const result of results) {
    try {
      if (!result.xpath || !result.rewrittenHTML) continue;

      const node = findNodeByXPath(result.xpath);
      if (!node) {
        console.warn('[CogniFlow] Node not found for xpath:', result.xpath);
        continue;
      }

      // Store original before patching
      if (!patchedNodes.has(result.xpath)) {
        patchedNodes.set(result.xpath, node.innerHTML);
      }

      // Apply rewrite
      node.innerHTML = result.rewrittenHTML;
      node.classList.add('cogniflow-rewritten');
    } catch (err) {
      console.error('[CogniFlow] Patch error for', result.xpath, err);
    }
  }
}

/**
 * Reverts all text simplifications to their original content.
 */
export function revertAll() {
  for (const [xpath, originalHTML] of patchedNodes) {
    try {
      const node = findNodeByXPath(xpath);
      if (node) {
        node.innerHTML = originalHTML;
        node.classList.remove('cogniflow-rewritten');
      }
    } catch (err) {
      console.error('[CogniFlow] Revert error for', xpath, err);
    }
  }
  patchedNodes.clear();
}

/**
 * Hides elements matching the given CSS selectors.
 * @param {string[]} selectors - Array of CSS selectors for elements to hide.
 */
export function blockElements(selectors) {
  if (!selectors || !Array.isArray(selectors)) return;

  for (const selector of selectors) {
    try {
      const elements = document.querySelectorAll(selector);
      if (elements.length === 0) continue;

      const entries = [];
      elements.forEach((element) => {
        entries.push({
          element,
          originalDisplay: element.style.display,
        });
        element.style.display = 'none';
      });

      blockedElements.set(selector, entries);
    } catch (err) {
      console.error('[CogniFlow] Block error for selector:', selector, err);
    }
  }
}

/**
 * Reverts all blocked elements to their original display state.
 */
export function revertBlocked() {
  for (const [, entries] of blockedElements) {
    for (const { element, originalDisplay } of entries) {
      try {
        element.style.display = originalDisplay;
      } catch (err) {
        console.error('[CogniFlow] Revert blocked error:', err);
      }
    }
  }
  blockedElements.clear();
}
