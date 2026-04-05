/**
 * CogniFlow — CSS Injector
 * Injects and removes CogniFlow accessibility styles on the page.
 */

/** @type {string} ID of the injected style element */
const STYLE_ID = 'cogniflow-injected-styles';

/**
 * Injects CogniFlow accessibility styles into the page.
 * @param {Record<string, string>} cssVars - CSS custom properties to set on :root.
 * @param {string} profile - The active profile name (used for font imports).
 */
export function injectStyles(cssVars, profile) {
  // Remove any existing CogniFlow styles
  removeStyles();

  // Build CSS string
  let css = '';

  // Font import for Dyslexia profile
  if (profile === 'Dyslexia') {
    css += `@import url('https://fonts.googleapis.com/css2?family=Open+Dyslexic&display=swap');\n\n`;
  }

  // :root custom properties
  if (cssVars && typeof cssVars === 'object') {
    const varEntries = Object.entries(cssVars)
      .filter(([, value]) => value && value !== '')
      .map(([key, value]) => `  ${key}: ${value};`)
      .join('\n');

    if (varEntries) {
      css += `:root {\n${varEntries}\n}\n\n`;
    }
  }

  // Global rules
  css += `*, *::before, *::after {
  animation-play-state: var(--cogni-animation-state, running) !important;
}

html, body, main, article, section, [role="main"], div#root, div#__next {
  background-color: var(--cogni-bg, initial) !important;
}

div, p, li, td, th, blockquote, dd, dt, figcaption, caption,
h1, h2, h3, h4, h5, h6,
span, a, em, strong, b, i, u, small, label {
  font-family: var(--cogni-font-family, inherit) !important;
  font-size: var(--cogni-font-size, inherit) !important;
  line-height: var(--cogni-line-height, inherit) !important;
  letter-spacing: var(--cogni-letter-spacing, inherit) !important;
}

article > *,
main > *,
[role="main"] > *,
.mw-parser-output > *,
.post-content > *,
.entry-content > *,
.article-body > * {
  max-width: var(--cogni-max-width, none) !important;
}

.cogniflow-rewritten {
  border-left: 3px solid #6C63FF44;
  padding-left: 0.5rem;
  transition: border-color 0.3s ease;
}
`;

  // Create and inject the style element
  const styleEl = document.createElement('style');
  styleEl.id = STYLE_ID;
  styleEl.textContent = css;
  document.head.appendChild(styleEl);
}

/**
 * Removes all CogniFlow injected styles from the page.
 */
export function removeStyles() {
  const existing = document.getElementById(STYLE_ID);
  if (existing) {
    existing.remove();
  }
}

/**
 * Builds a cssVars object from a customSettings object.
 * @param {object} settings - The customSettings object.
 * @returns {Record<string, string>} CSS custom property map.
 */
export function buildCssVarsFromSettings(settings) {
  if (!settings) return {};

  return {
    '--cogni-font-family': settings.fontFamily || 'system-ui, sans-serif',
    '--cogni-font-size': (settings.fontSize || 16) + 'px',
    '--cogni-line-height': String(settings.lineHeight || 1.6),
    '--cogni-letter-spacing': (settings.letterSpacing || 0) + 'em',
    '--cogni-bg': settings.backgroundColor || '#FFFFFF',
    '--cogni-max-width': (settings.maxWidth || 900) + 'px',
    '--cogni-animation-state': settings.pauseAnimations ? 'paused' : 'running',
  };
}
