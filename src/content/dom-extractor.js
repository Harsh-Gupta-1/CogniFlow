/**
 * CogniFlow — DOM Extractor
 * Extracts text segments, CSS snapshots, and DOM snapshots from the current page.
 */

/**
 * Generates a full XPath for a given DOM node.
 * @param {Node} node - The DOM node.
 * @returns {string} The XPath string (e.g., "/html[1]/body[1]/main[1]/p[2]").
 */
function getXPath(node) {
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
 * Extracts readable text segments, CSS snapshot, and DOM snapshot from the current page.
 * Uses Mozilla Readability for clean article extraction when possible.
 * @returns {{ segments: Array<{ xpath: string, text: string }>, cssSnapshot: string, domSnapshot: string, title: string }}
 */
export function extractPageContent() {
  const segments = [];

  try {
    // Walk the actual document body for text nodes
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_ELEMENT,
      {
        acceptNode(node) {
          const tag = node.tagName.toLowerCase();
          // Skip scripts, styles, noscript, svg, canvas
          if (['script', 'style', 'noscript', 'svg', 'canvas', 'iframe'].includes(tag)) {
            return NodeFilter.FILTER_REJECT;
          }
          // Skip hidden elements
          const style = window.getComputedStyle(node);
          if (style.display === 'none' || style.visibility === 'hidden') {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      }
    );

    const capturedXPaths = new Set();

    while (walker.nextNode()) {
      const node = walker.currentNode;
      const tag = node.tagName.toLowerCase();
      const text = (node.innerText || node.textContent || '').trim();

      // Skip if no meaningful text
      if (text.length < 30) continue;

      // Target paragraph-level elements (these carry readable content)
      const isParagraphLevel = [
        'p', 'li', 'td', 'th', 'blockquote', 'dd', 'dt', 'figcaption',
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      ].includes(tag);

      // Also capture leaf-text elements (no children = pure text node)
      const isLeafText = node.children.length === 0 && text.length > 20;

      if (isParagraphLevel || isLeafText) {
        const xpath = getXPath(node);
        if (!capturedXPaths.has(xpath)) {
          capturedXPaths.add(xpath);
          segments.push({ xpath, text });
        }
      }
    }
  } catch (err) {
    console.error('[CogniFlow] Segment extraction error:', err);
  }

  // CSS Snapshot: collect inline <style> contents and stylesheet hrefs
  let cssSnapshot = '';
  try {
    const styleElements = document.querySelectorAll('style');
    const cssChunks = [];
    styleElements.forEach((el) => {
      if (el.textContent) {
        cssChunks.push(el.textContent);
      }
    });

    const linkElements = document.querySelectorAll('link[rel="stylesheet"]');
    linkElements.forEach((el) => {
      cssChunks.push(`/* Stylesheet: ${el.href} */`);
    });

    cssSnapshot = cssChunks.join('\n').slice(0, 8000);
  } catch (err) {
    console.error('[CogniFlow] CSS snapshot error:', err);
  }

  // DOM Snapshot
  let domSnapshot = '';
  try {
    domSnapshot = document.body.innerHTML.slice(0, 8000);
  } catch (err) {
    console.error('[CogniFlow] DOM snapshot error:', err);
  }

  return {
    segments,
    cssSnapshot,
    domSnapshot,
    title: document.title || '',
  };
}

/**
 * Extracts text segments from a specific DOM node (for SPA observer).
 * @param {Node} rootNode - The root node to extract from.
 * @returns {Array<{ xpath: string, text: string }>} Array of text segments.
 */
export function extractSegmentsFromNode(rootNode) {
  const segments = [];

  try {
    if (!rootNode || !rootNode.querySelectorAll) return segments;

    const textElements = rootNode.querySelectorAll(
      'p, li, td, th, blockquote, h1, h2, h3, h4, h5, h6, span, div'
    );

    textElements.forEach((el) => {
      const text = (el.innerText || el.textContent || '').trim();
      if (text.length > 30 && el.children.length === 0) {
        segments.push({
          xpath: getXPath(el),
          text,
        });
      }
    });
  } catch (err) {
    console.error('[CogniFlow] Node segment extraction error:', err);
  }

  return segments;
}
