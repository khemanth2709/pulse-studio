export const PLAN_SCHEMA = {
  type: "object",
  properties: {
    summary: { type: "string" },
    actions: { type: "array", items: { type: "object", properties: {
      type: { type: "string", enum: ["eq", "gain", "crossfade", "tempo"] },
      deck: { type: "string", enum: ["A", "B"] },
      band: { type: "string", enum: ["low", "mid", "high"] },
      gainDb: { type: "number" }, value: { type: "number" },
      to: { type: "string", enum: ["A", "B"] },
      position: { type: "number" }, durationSec: { type: "number" }, bpm: { type: "number" }
    }, required: ["type"] } },
    confidence: { type: "number" }, suggestions: { type: "array", items: { type: "string" } }
  }, required: ["summary", "actions", "confidence"]
};

const clamp = (n, lo, hi, fallback = lo) => { const value = Number(n); return Number.isFinite(value) ? Math.max(lo, Math.min(hi, value)) : fallback; };
export function validatePlan(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.actions)) throw new TypeError("Invalid mix plan");
  const actions = [];
  for (const a of raw.actions) {
    if (!a || !["eq", "gain", "crossfade", "tempo"].includes(a.type)) continue;
    if (a.type === "eq" && ["A", "B"].includes(a.deck) && ["low", "mid", "high"].includes(a.band)) actions.push({ type: "eq", deck: a.deck, band: a.band, gainDb: clamp(a.gainDb, -12, 12, 0) });
    if (a.type === "gain" && ["A", "B"].includes(a.deck)) actions.push({ type: "gain", deck: a.deck, value: clamp(a.value, 0, 1.5, 0.85) });
    if (a.type === "tempo" && ["A", "B"].includes(a.deck)) actions.push({ type: "tempo", deck: a.deck, bpm: clamp(a.bpm, 60, 180, 120) });
    if (a.type === "crossfade") actions.push({ type: "crossfade", to: a.to === "A" ? "A" : "B", position: clamp(a.position ?? (a.to === "A" ? 0 : 1), 0, 1), durationSec: clamp(a.durationSec ?? 8, 0.5, 32) });
  }
  return { summary: String(raw.summary || "Proposed mix changes"), actions, confidence: clamp(raw.confidence ?? 0.5, 0, 1, 0.5), suggestions: Array.isArray(raw.suggestions) ? raw.suggestions.slice(0, 4).map(String) : [], source: raw.source || "validated" };
}
