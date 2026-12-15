// Authored action holds its own time. Spoken beats use measured audio, never word-count estimates.
const round = (value) => Math.round(value * 1000) / 1000;
const token = (value) => typeof value === "string" && /^[a-z][a-z0-9_]{0,47}$/.test(value);
const positive = (value) => Number.isFinite(value) && value >= 0.01 && value <= 120;

export function checkPreview(input) {
  if (
    input?.format !== "h3-narrated-preview/1" ||
    !Array.isArray(input.beats) ||
    !input.beats.length ||
    input.beats.length > 100 ||
    !token(input.voices?.narrator)
  ) {
    throw new Error("Invalid narrated preview or missing narrator");
  }
  const ids = new Set();
  for (const beat of input.beats) {
    if (!token(beat?.id) || ids.has(beat.id) || typeof beat.visual !== "string" || !beat.visual.trim()) {
      throw new Error("Missing or duplicate beat ID or visual: " + beat?.id);
    }
    ids.add(beat.id);
    if (beat.kind === "action") {
      if (!positive(beat.seconds) || "text" in beat || "actor" in beat || "after" in beat)
        throw new Error("Action requires only a duration and visual: " + beat.id);
      continue;
    }
    const dialogue = beat.kind === "dialogue";
    if (
      dialogue
        ? !token(beat.actor) || !token(input.voices[beat.actor]) || input.voices[beat.actor] === input.voices.narrator
        : beat.kind !== "narration" || "actor" in beat
    ) {
      throw new Error("Invalid role or missing distinct character voice: " + beat.id);
    }
    if (
      "seconds" in beat ||
      typeof beat.text !== "string" ||
      !beat.text.trim() ||
      beat.text.length > 500 ||
      !Number.isFinite(beat.after) ||
      beat.after < 0 ||
      beat.after > 10
    )
      throw new Error("Invalid spoken beat: " + beat.id);
  }
}

export function previewClock(input, lengths) {
  checkPreview(input);
  let cursor = 0;
  const speech = [];
  const beats = input.beats.map((beat) => {
    const spoken = beat.kind !== "action";
    const seconds = spoken ? lengths[beat.id] : beat.seconds;
    if (!positive(seconds)) throw new Error("Missing or invalid recording: " + beat.id);
    const t0 = cursor,
      t1 = round(t0 + seconds);
    cursor = round(t1 + (beat.after ?? 0));
    if (beat.kind === "dialogue") speech.push({ actor: beat.actor, text: beat.text, line: beat.id, t0, t1 });
    return { ...beat, t0, t1 };
  });
  return { beats, speech, duration: Math.ceil(cursor * 30) / 30 };
}

export function checkDay30(input, sourceHash) {
  checkPreview(input);
  const sequence = input.beats.map((b) => b.id + "/" + b.kind).join(" ");
  if (
    input.episode !== "H3-E047" ||
    input.day !== 30 ||
    input.source !== "concept_v01.md" ||
    input.sha256 !== sourceHash ||
    input.beats[5]?.actor !== "evan" ||
    sequence !==
      "promise/narration prints/narration doubt/narration wait/action click/action call/dialogue turn/action rush/action glass/action"
  )
    throw new Error("Source, day, cast or beat order differs from the day 30 study");
}
