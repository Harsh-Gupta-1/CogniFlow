/**
 * CogniFlow — Mutation Observer
 * Watches for new DOM content in SPAs and triggers re-processing.
 */

import { debounce } from '../shared/utils.js';

/**
 * Starts a MutationObserver that watches for new meaningful content.
 * Uses a WeakSet to avoid re-processing already-seen nodes.
 * @param {function(Node): void} onNewContent - Callback fired when new text content is detected.
 * @returns {MutationObserver} The observer instance (can be disconnected later).
 */
export function startObserver(onNewContent) {
  const processedNodes = new WeakSet();

  /**
   * Checks if a node or its children contain meaningful text.
   * @param {Node} node - The node to check.
   * @returns {boolean} True if node has enough text content.
   */
  function hasMeaningfulText(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent && node.textContent.trim().length > 100;
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      const text = node.innerText || node.textContent || '';
      if (text.trim().length > 100) return true;

      // Check children
      for (const child of node.childNodes) {
        if (hasMeaningfulText(child)) return true;
      }
    }
    return false;
  }

  const debouncedCallback = debounce((nodes) => {
    for (const node of nodes) {
      onNewContent(node);
    }
  }, 500);

  const observer = new MutationObserver((mutations) => {
    const newNodes = [];

    for (const mutation of mutations) {
      for (const addedNode of mutation.addedNodes) {
        // Skip already-processed nodes
        if (processedNodes.has(addedNode)) continue;

        // Skip non-element nodes
        if (addedNode.nodeType !== Node.ELEMENT_NODE) continue;

        // Skip script, style, and noscript elements
        const tagName = addedNode.tagName?.toLowerCase();
        if (['script', 'style', 'noscript'].includes(tagName)) continue;

        // CRITICAL: Prevent infinite loops by ignoring our own DOM updates!
        if (addedNode.closest && addedNode.closest('.cogniflow-rewritten')) continue;

        // Check for meaningful text content
        if (hasMeaningfulText(addedNode)) {
          processedNodes.add(addedNode);
          newNodes.push(addedNode);
        }
      }
    }

    if (newNodes.length > 0) {
      debouncedCallback(newNodes);
    }
  });

  // Start observing
  if (document.body) {
    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  return observer;
}
