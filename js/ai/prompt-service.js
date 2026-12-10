import { PLAN_SCHEMA, validatePlan } from "./schema.js";
import { parsePrompt } from "./fallback-parser.js";

const SYSTEM_PROMPT = `You are a local DJ mix assistant for Pulse Studio. Return only a JSON object matching the supplied response schema. Use only eq, gain, crossfade, and tempo actions. EQ is -12..12 dB, gain is 0..1.5, BPM is 60..180, crossfade position is 0..1, duration is 0.5..32 seconds. If the request is vague or cannot be represented safely, return no actions and useful suggestions. Never request or describe external services.`;

/** Uses the browser's on-device model only when it is already available. No remote AI fallback. */
export async function interpretPrompt(text, state) {
  if ("LanguageModel" in globalThis) {
    let session;
    try {
      const availability = await LanguageModel.availability();
      // A downloadable model is not silently fetched; the local parser stays available offline.
      if (availability === "available") {
        session = await LanguageModel.create({
          initialPrompts: [{ role: "system", content: SYSTEM_PROMPT }],
          expectedInputs: [{ type: "text", languages: ["en"] }],
          expectedOutputs: [{ type: "text", languages: ["en"] }]
        });
        const context = {
          focus: state.focus,
          decks: Object.fromEntries(["A", "B"].map(deck => [deck, {
            name: state.decks[deck].name,
            bpm: state.decks[deck].bpm,
            eq: state.decks[deck].eq
          }]))
        };
        const result = await session.prompt(`Current mix context: ${JSON.stringify(context)}\nUser request: ${text}`, { responseConstraint: PLAN_SCHEMA });
        return { ...validatePlan(JSON.parse(result)), source: "on-device" };
      }
    } catch (error) {
      console.info("On-device model unavailable; using the local fallback parser", error);
    } finally {
      session?.destroy?.();
    }
  }
  return validatePlan(parsePrompt(text, state));
}
