import { validatePlan } from "./schema.js";

export function parsePrompt(input, state = { focus: "A", decks: { A: {}, B: {} } }) {
  const t = String(input).toLowerCase();
  const active = state.focus === "B" ? "B" : "A";
  const other = active === "A" ? "B" : "A";
  const actions = [];
  const eq = (deck, band, gainDb) => actions.push({ type: "eq", deck, band, gainDb });
  const allEQ = () => { for (const d of ["A", "B"]) for (const b of ["low", "mid", "high"]) eq(d, b, 0); };
  const bpmMatch = t.match(/(?:at\s+|to\s+|slow(?:\s+it)?\s+to\s+)?(\d{2,3})\s*bpm|slow\s+it\s+down\s+to\s+(\d{2,3})|slow\s+it\s+to\s+(\d{2,3})/);
  const requestedBpm = Number(bpmMatch?.[1] || bpmMatch?.[2] || bpmMatch?.[3]);
  const specificDeck = /deck\s*b|\bon\s*b\b/.test(t) ? "B" : /deck\s*a|\bon\s*a\b/.test(t) ? "A" : active;
  const both = /both\s+tracks|both\s+decks|both\s+equalizers/.test(t);

  if (/reset\s+(?:the\s+)?eq|reset\s+(?:both\s+)?equalizers|flat\s+eq|neutral\s+eq/.test(t)) allEQ();
  else {
    if (/late.?night\s+radio/.test(t)) { eq(specificDeck, "low", -2); eq(specificDeck, "mid", 2); eq(specificDeck, "high", -4); }
    else {
      if (/warm|cozy|rainy|lo.?fi|mellow/.test(t)) for (const d of both ? ["A", "B"] : [specificDeck]) { eq(d, "high", -4); eq(d, "low", 2); }
      if (/bright|crisp|airy|sparkle/.test(t)) for (const d of both ? ["A", "B"] : [specificDeck]) { eq(d, "high", 4); eq(d, "mid", /energetic/.test(t) ? 1 : -1); }
      if (/energetic/.test(t) && !/bright|crisp|airy|sparkle/.test(t)) eq(specificDeck, "mid", 1);
      if (/bass|punchy|club|heavy/.test(t) && !/reduce|cut|less/.test(t)) eq(specificDeck, "low", 5);
      if (/cut|reduce|lower|less/.test(t) && /highs|high\s+frequencies|treble/.test(t)) eq(specificDeck, "high", -6);
    }
  }

  if (/match\s+(?:the\s+)?tempos|sync\s+tempo|match\s+bpm/.test(t)) {
    const target = Number(state.decks?.[active]?.bpm);
    if (target) actions.push({ type: "tempo", deck: other, bpm: target });
  } else if (requestedBpm >= 60 && requestedBpm <= 180) actions.push({ type: "tempo", deck: specificDeck, bpm: requestedBpm });

  if (/transition|blend|fade|switch|other\s+track/.test(t) && !/evenly|equally|50\s*%/.test(t)) {
    const explicitA = /to\s+deck\s*a|toward\s+a/.test(t), explicitB = /to\s+deck\s*b|toward\s+b/.test(t);
    const position = explicitA ? 0 : explicitB ? 1 : (active === "A" ? 1 : 0);
    const quick = /quick|fast|sudden/.test(t), smooth = /smooth|slowly|gradual|gradually/.test(t);
    const durationSec = quick ? 2 : smooth ? 10 : 8;
    actions.push({ type: "crossfade", to: position === 0.5 ? "B" : (position < 0.5 ? "A" : "B"), position, durationSec });
  }
  if (/blend\s+both\s+tracks\s+evenly|even\s+blend|crossfade\s+50|50\s*%\s+crossfade/.test(t) && !actions.some(a => a.type === "crossfade")) actions.push({ type: "crossfade", to: "B", position: 0.5, durationSec: 1 });

  const suggestions = actions.length ? [] : ["Make it warmer", "Increase bass on Deck B", "Cut the highs on Deck A", "Blend both tracks evenly"];
  return validatePlan({ summary: actions.length ? `${actions.length} mixing change(s) proposed for your request` : "I need a little more direction to shape this mix.", actions, confidence: actions.length ? 0.78 : 0.25, suggestions, source: "rule-based" });
}
