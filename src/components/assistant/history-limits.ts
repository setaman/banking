/**
 * Limits for the assistant chat history. Kept out of `page.tsx`: a Next page
 * module may only export the page itself and route config.
 */

/**
 * How many of the most recent assistant messages keep ALL their parts —
 * text AND tool parts, `input`/`output`/`state`/`toolCallId` and (critically
 * for Gemini 3 tool-call replay) `callProviderMetadata` — verbatim when
 * building the outgoing request. Every older assistant message is stripped
 * to text only (see `stripToTextParts` below).
 *
 * This is a payload-size-vs-fidelity tradeoff, not a correctness knob: tool
 * parts can carry dozens of transaction rows each, so replaying every past
 * tool call on every turn would make the request body grow without bound
 * over a long conversation. Two turns is enough for the common "and how
 * much of that was X?" follow-up (the model still has the exact rows/
 * aggregate it just fetched) while keeping the body bounded. Older evidence
 * is dropped outright rather than replaced with a summary string —
 * describing data in a slot where the model expects actual data is exactly
 * the kind of gap that produces fabricated numbers (see the grounding rules
 * in `system-prompt.ts`). Dropping is honest: it just forces a re-query.
 */
export const RECENT_ASSISTANT_MESSAGES_WITH_TOOLS = 2;
