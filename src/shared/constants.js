/**
 * CogniFlow — Shared Constants
 * All prompts, presets, configuration values, and defaults.
 * IMPORTANT: All prompts are kept extremely short to fit within Groq's 6,000 TPM free tier.
 */

// ---------------------------------------------------------------------------
// CSS presets for each neuro-inclusive profile
// ---------------------------------------------------------------------------

/** @type {Record<string, Record<string, string>>} */
export const PROFILE_CSS_PRESETS = {
  ADHD: {
    '--cogni-font-family': 'system-ui, sans-serif',
    '--cogni-font-size': '17px',
    '--cogni-line-height': '1.9',
    '--cogni-letter-spacing': '0',
    '--cogni-bg': '#FFFDF7',
    '--cogni-max-width': '720px',
    '--cogni-animation-state': 'paused',
  },
  Autism: {
    '--cogni-font-family': 'system-ui, sans-serif',
    '--cogni-font-size': '16px',
    '--cogni-line-height': '1.7',
    '--cogni-letter-spacing': '0',
    '--cogni-bg': '#F5F5F5',
    '--cogni-max-width': '800px',
    '--cogni-animation-state': 'paused',
  },
  Dyslexia: {
    '--cogni-font-family': '"OpenDyslexic", "Open Dyslexic", Arial, sans-serif',
    '--cogni-font-size': '18px',
    '--cogni-line-height': '2.0',
    '--cogni-letter-spacing': '0.05em',
    '--cogni-bg': '#FFF8F0',
    '--cogni-max-width': '700px',
    '--cogni-animation-state': 'paused',
  },
  Custom: {
    '--cogni-font-family': 'system-ui, sans-serif',
    '--cogni-font-size': '16px',
    '--cogni-line-height': '1.6',
    '--cogni-letter-spacing': '0',
    '--cogni-bg': '#FFFFFF',
    '--cogni-max-width': '900px',
    '--cogni-animation-state': 'running',
  },
};

// ---------------------------------------------------------------------------
// Simplify prompts — kept SHORT to fit within 6,000 TPM
// ---------------------------------------------------------------------------

/** @type {Record<string, string>} */
export const SIMPLIFY_PROMPTS = {
  ADHD: `Rewrite text for ADHD readers. Rules: max 15 words/sentence, use <ul><li> for lists, <strong> for key phrase, cut filler words. Keep meaning and links.
Return JSON: {"results":[{"id":0,"rewrittenHTML":"..."}]}`,

  Autism: `Rewrite text for autistic readers. Rules: literal language only, no metaphors/idioms, Subject-Verb-Object order, define technical terms inline. Keep meaning and links.
Return JSON: {"results":[{"id":0,"rewrittenHTML":"..."}]}`,

  Dyslexia: `Rewrite text for dyslexic readers. Rules: short common words, max 2 sentences/paragraph, active voice, no double negatives. Keep meaning and links.
Return JSON: {"results":[{"id":0,"rewrittenHTML":"..."}]}`,
};

// ---------------------------------------------------------------------------
// Combined score + layout prompt (merged to save an API call)
// ---------------------------------------------------------------------------

/** @type {string} */
export const SCORE_AND_LAYOUT_PROMPT = `Analyze this webpage for cognitive accessibility. Return JSON with exactly this shape:
{
  "score": {
    "layoutClarity": <0-100>,
    "languageGrade": <0-100>,
    "distractionLoad": <0-100>,
    "sensoryWeight": <0-100>,
    "overallScore": <0-100>,
    "topIssues": ["issue1", "issue2", "issue3"]
  },
  "layout": {
    "blockSelectors": ["selector1"]
  }
}
Score: layoutClarity=visual organization, languageGrade=readability, distractionLoad=100 means minimal distractions, sensoryWeight=100 means calm. overallScore=weighted average.
blockSelectors: CSS selectors for distracting elements to hide (ads, popups, banners). Max 5. Never hide main content.`;

// ---------------------------------------------------------------------------
// Legacy single prompts (kept for backward compatibility)
// ---------------------------------------------------------------------------

export const SCORE_PROMPT = SCORE_AND_LAYOUT_PROMPT;
export const LAYOUT_PROMPT = SCORE_AND_LAYOUT_PROMPT;

// ---------------------------------------------------------------------------
// Cache Time-To-Live
// ---------------------------------------------------------------------------

/** Cache TTL in milliseconds (24 hours) */
export const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------
// Default user settings
// ---------------------------------------------------------------------------

/** @type {object} */
export const DEFAULT_SETTINGS = {
  profile: 'ADHD',
  isActive: false,
  customSettings: {
    fontFamily: 'system-ui, sans-serif',
    fontSize: 16,
    lineHeight: 1.6,
    letterSpacing: 0,
    backgroundColor: '#FFFFFF',
    pauseAnimations: true,
    blockPopups: true,
    simplifyText: true,
    maxWidth: 900,
  },
};

// ---------------------------------------------------------------------------
// Score colors
// ---------------------------------------------------------------------------

/** @type {{ good: string, medium: string, poor: string }} */
export const SCORE_COLORS = {
  good: '#22C55E',   // >= 70
  medium: '#F59E0B', // 40-69
  poor: '#EF4444',   // < 40
};

// ---------------------------------------------------------------------------
// Profile descriptions (shown in mode selector cards)
// ---------------------------------------------------------------------------

/** @type {Record<string, string>} */
export const PROFILE_DESCRIPTIONS = {
  ADHD: 'Short sentences, bold key points, bullet structure',
  Autism: 'Literal language, no idioms, consistent structure',
  Dyslexia: 'Simple words, wide spacing, OpenDyslexic font',
  Custom: 'Your personal accessibility settings',
};
