/**
 * CogniFlow — Simplify Agent
 * Uses Groq to rewrite page text segments for cognitive accessibility.
 *
 * KEY FIX: We send numeric IDs (not XPaths) to the AI, then map results
 * back to real XPaths. LLMs can't reliably echo back complex XPath strings.
 */

import { SIMPLIFY_PROMPTS } from '../shared/constants.js';

/**
 * Simplifies page text segments using Groq for the given profile.
 * @param {import('../background/groq-client.js').GroqClient} client - The Groq client.
 * @param {Array<{ xpath: string, text: string }>} segments - Text segments extracted from the page.
 * @param {string} profile - The active profile (ADHD, Autism, Dyslexia).
 * @returns {Promise<Array<{ xpath: string, originalHTML: string, rewrittenHTML: string }>>} Simplified segments.
 */
export async function simplifyPage(client, segments, profile) {
  try {
    // Groq free-tier: 6,000 TPM — two calls must fit in that budget.
    const MAX_SEGMENTS = 5;
    const MAX_TEXT_LENGTH = 300;
    const filtered = segments
      .filter((seg) => seg.text && seg.text.length > 30)
      .slice(0, MAX_SEGMENTS)
      .map((seg) => ({ ...seg, text: seg.text.slice(0, MAX_TEXT_LENGTH) }));

    if (filtered.length === 0) {
      console.log('[CogniFlow] No segments to simplify');
      return [];
    }

    const prompt = SIMPLIFY_PROMPTS[profile];
    if (!prompt) {
      console.warn(`[CogniFlow] No simplify prompt for profile: ${profile}`);
      return [];
    }

    const allResults = [];

    try {
      // Use simple numeric IDs instead of XPaths — LLMs can't echo XPaths accurately
      const idToXPath = {};
      const formattedSegments = filtered.map((seg, index) => {
        idToXPath[index] = seg.xpath;
        return {
          id: index,
          text: seg.text,
        };
      });

      const batchInput = `Rewrite these ${formattedSegments.length} content segments. For each, return the same "id" number and the rewritten HTML in "rewrittenHTML". Return JSON: {"results":[{"id":0,"rewrittenHTML":"..."},...]}\n\n${JSON.stringify(formattedSegments)}`;

      const parsed = await client.generateJSON(prompt, batchInput);

      const resultsArray = parsed.results || [];

      if (!Array.isArray(resultsArray)) {
        console.warn('[CogniFlow] Simplify returned no results array');
        return [];
      }

      // Map results back to real XPaths using the numeric ID
      for (const item of resultsArray) {
        const id = typeof item.id === 'number' ? item.id : parseInt(item.id, 10);
        const xpath = idToXPath[id];

        if (xpath && item.rewrittenHTML) {
          allResults.push({
            xpath,
            originalHTML: filtered[id] ? filtered[id].text : '',
            rewrittenHTML: item.rewrittenHTML,
          });
        } else {
          console.warn('[CogniFlow] Skipping result — no xpath match for id:', item.id);
        }
      }
    } catch (batchErr) {
      console.warn('[CogniFlow] Simplify batch error:', batchErr);
    }

    console.log(`[CogniFlow] Mapped ${allResults.length} rewrites to DOM XPaths`);
    return allResults;
  } catch (err) {
    console.error('[CogniFlow] simplifyPage error:', err);
    return [];
  }
}
