/**
 * CogniFlow — Score + Layout Agent (Combined)
 * Uses a single API call to score the page AND recommend layout fixes.
 */

import { SCORE_AND_LAYOUT_PROMPT } from '../shared/constants.js';
import { truncate } from '../shared/utils.js';

/**
 * Scores a webpage and analyzes its layout in a SINGLE API call.
 * @param {import('../background/gemini-client.js').GroqClient} client - The Groq client.
 * @param {string} domSnapshot - Truncated HTML of the page body.
 * @param {string} cssSnapshot - Truncated CSS content from the page.
 * @returns {Promise<{ score: object, layout: { cssVars: object, blockSelectors: string[] } }>}
 */
export async function scoreAndAnalyze(client, domSnapshot, cssSnapshot) {
  const fallbackScore = {
    layoutClarity: 50,
    languageGrade: 50,
    distractionLoad: 50,
    sensoryWeight: 50,
    overallScore: 50,
    topIssues: [
      'Could not analyze this page',
      'Check your API key in settings',
      'Try refreshing and re-activating',
    ],
  };

  const fallbackLayout = { cssVars: {}, blockSelectors: [] };

  try {
    // Keep short to fit within Groq 6,000 TPM alongside the simplify call
    const dom = truncate(domSnapshot, 1200);
    const css = truncate(cssSnapshot, 1200);
    const combined = `DOM:\n${dom}\n\nCSS:\n${css}`;

    const result = await client.generateJSON(SCORE_AND_LAYOUT_PROMPT, combined);

    // Extract score
    const scoreData = result.score || result;
    const numFields = ['layoutClarity', 'languageGrade', 'distractionLoad', 'sensoryWeight', 'overallScore'];

    let score = { ...fallbackScore };
    let validScore = true;

    for (const field of numFields) {
      if (typeof scoreData[field] !== 'number' || scoreData[field] < 0 || scoreData[field] > 100) {
        validScore = false;
        break;
      }
    }

    if (validScore) {
      score = {
        layoutClarity: Math.round(scoreData.layoutClarity),
        languageGrade: Math.round(scoreData.languageGrade),
        distractionLoad: Math.round(scoreData.distractionLoad),
        sensoryWeight: Math.round(scoreData.sensoryWeight),
        overallScore: Math.round(scoreData.overallScore),
        topIssues: Array.isArray(scoreData.topIssues)
          ? scoreData.topIssues.filter(i => typeof i === 'string').slice(0, 3)
          : fallbackScore.topIssues,
      };
      while (score.topIssues.length < 3) {
        score.topIssues.push('No additional issues detected');
      }
    }

    // Extract layout
    const layoutData = result.layout || {};
    const layout = {
      cssVars: layoutData.cssVars || {},
      blockSelectors: Array.isArray(layoutData.blockSelectors)
        ? layoutData.blockSelectors.slice(0, 5)
        : [],
    };

    return { score, layout };
  } catch (err) {
    console.error('[CogniFlow] scoreAndAnalyze error:', err);
    return { score: fallbackScore, layout: fallbackLayout };
  }
}
