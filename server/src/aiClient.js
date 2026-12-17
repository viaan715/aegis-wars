import Anthropic from '@anthropic-ai/sdk';

// Constructing without an API key throws immediately, and a deployment
// without ANTHROPIC_API_KEY set should still boot (just with AI features
// disabled) rather than crashing the whole server.
function createClient() {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  try {
    return new Anthropic();
  } catch {
    return null;
  }
}

export const anthropic = createClient();
// Override with ANTHROPIC_MODEL to switch models (e.g. a cheaper one) without a code change.
export const AI_MODEL = process.env.ANTHROPIC_MODEL || 'claude-opus-5-5';
