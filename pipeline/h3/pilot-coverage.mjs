// Check the actual order consumed by the edit, including silent cards and the ending.
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const ids = (lines) => lines.map((l) => l.id);

// A take includes breaths and internal pauses. Measure scheduled voice time,
// not audible syllables, and never count overlapping fight marks twice.
function fightTiming(stages, recorded, dialogue) {
  const windows = [];
  for (const { data } of stages) {
    const from = data.compiled?.from;
    for (const { kind, t0, t1 } of data.todo ?? []) {
      if (kind !== "fight") continue;
      if (![from, t0, t1, data.duration].every(Number.isFinite) || t0 < 0 || t1 <= t0 || t1 > data.duration + 0.001)
        return null;
      windows.push([from + t0, from + t1]);
    }
  }
  const actors = new Set(ids(dialogue));
  let duration = 0,
    narrator = 0,
    characters = 0,
    last = 0;
  for (const [start, end] of windows.sort((a, b) => a[0] - b[0])) {
    const left = Math.max(last, start);
    if (end <= left) continue;
    duration += end - left;
    last = end;
    for (const line of recorded) {
      if (line.start >= end) break;
      const overlap = Math.max(0, Math.min(line.end, end) - Math.max(line.start, left));
      if (actors.has(line.id)) characters += overlap;
      else narrator += overlap;
    }
  }
  const seconds = (n) => +n.toFixed(3);
  return {
    marks: windows.length,
    durationS: seconds(duration),
    narrationS: seconds(narrator),
    dialogueS: seconds(characters),
    withoutVoiceS: seconds(Math.max(0, duration - narrator - characters)),
  };
}

export function pilotCoverage({ ep, timeline, voice, compilation, chunks, stages }) {
  const missing = [],
    review = [];
  const spoken = ep.lines.filter((l) => l.kind === "narration");
  const roles = new Set([ep.roles?.scorecard, ep.roles?.coda].filter(Number.isInteger));
  const story = ep.lines.filter((l) => !roles.has(l.segment));
  const bars = story.filter((l) => l.kind === "bar" && !l.recap);
  const cards = story.filter((l) => ["rule", "status"].includes(l.card?.type));
  const takes = voice?.lines ?? {};
  const unvoiced = spoken.filter((l) => !(takes[l.id]?.duration > 0));
  const flagged = spoken.filter((l) => takes[l.id]?.qc_ok === false);
  const entries = timeline?.entries ?? [];
  const recorded = entries.filter((e) => e.kind === "narration");
  const byId = new Map(entries.map((e) => [e.id, e]));
  if (ep.front?.status !== "locked" || !spoken.length || !bars.length) missing.push("locked-story");
  if (unvoiced.length) missing.push("voice");
  if (flagged.length) review.push("voice-qc");
  if (
    !timeline ||
    timeline.estimated !== false ||
    !same(ids(spoken), ids(recorded)) ||
    recorded.some(
      (entry, i) =>
        entry.text !== spoken[i].text ||
        !Number.isFinite(entry.start) ||
        !Number.isFinite(entry.end) ||
        entry.start < (recorded[i - 1]?.end ?? 0) ||
        entry.end <= entry.start ||
        entry.end > timeline.duration ||
        Math.abs(entry.end - entry.start - takes[entry.id]?.duration) > 0.002,
    ) ||
    !Number.isFinite(timeline.duration)
  )
    missing.push("recorded-timeline");
  if (compilation?.episode !== ep.episode_id || (ep.bridge && compilation?.bridge?.sha256 !== ep.bridge.sha256))
    missing.push("compile-source");
  const parts = compilation?.episodes ?? [];
  if (
    !parts.length ||
    !same(
      parts.map((p) => p.name),
      chunks.map((c) => c.name),
    )
  )
    missing.push("chunks");
  const places = chunks.flatMap((c) => c.edit.places.filter((p) => !p.window).map((p) => p.id));
  if (
    !same(
      places,
      stages.map((s) => s.id),
    ) ||
    !same(
      bars.map((b) => b.scene),
      stages.map((s) => s.data.compiled?.scene),
    )
  )
    missing.push("story-scenes");
  if (stages.some((s, i) => s.data.compiled?.from !== byId.get(bars[i]?.id)?.start)) missing.push("scene-clock");
  const lineIds = stages.flatMap((s) => s.data.compiled?.lines ?? []);
  const lines = story.filter(
    (l) => ["narration", "action"].includes(l.kind) && bars.some((b) => b.scene === l.scene),
  );
  if (!same(ids(lines), lineIds)) missing.push("story-lines");
  const overlays = stages.flatMap((s) => {
    const ov = s.data.overlays ?? {};
    return [...(ov.ruleCards ?? []), ...(ov.statusCards ?? [])].sort((a, b) => a.t - b.t);
  });
  const cardIds = new Set(ids(cards));
  const displayed = ids(overlays).filter((id) => cardIds.has(id));
  if (!same(ids(cards), displayed)) missing.push("silent-cards");
  const dayCount = entries.filter((e) => e.kind === "bar" && e.day_card > 0).length;
  const shownDays = stages.reduce((n, s) => n + (s.data.overlays?.dayCards?.length ?? 0), 0);
  if (dayCount !== shownDays) missing.push("day-cards");
  const end = chunks.at(-1)?.edit.overlays;
  const ending = spoken.filter((l) => roles.has(l.segment));
  const close = ending.at(-1)?.text.match(/file closed\.?$/i);
  if (
    !same(ids(close ? ending.slice(0, -1) : ending), ids(end?.scorecard?.lines ?? [])) ||
    (close && !end?.fileclosed)
  )
    missing.push("ending");
  const qa = compilation?.filmQA;
  if (!qa || qa.unchecked || qa.checked !== bars.length || qa.blocked) missing.push("scene-qa");
  if (qa?.review || qa?.gaps) review.push("scene-review");
  const design = compilation?.productionDesign;
  if (design && (design.status !== "candidate" || design.checked !== bars.length)) review.push("production-design");
  const dialogue = spoken.filter((l) => l.dialogue);
  const fights = missing.includes("recorded-timeline") ? null : fightTiming(stages, recorded, dialogue);
  if (!fights && !missing.includes("recorded-timeline")) missing.push("fight-clock");
  const mouths = new Set(stages.flatMap((s) => (s.data.speech ?? []).map((x) => x.line)));
  const offCamera = ids(dialogue).filter((id) => !mouths.has(id));
  if (offCamera.length) review.push("off-camera-dialogue");
  const notes = stages.map(({ id, data }) => ({
    id,
    from: data.compiled?.from,
    shots: data.camera?.shots?.length ?? 0,
    status: data.compiled?.filmQA?.status ?? "unchecked",
    warnings: data.compiled?.filmQA?.warnings?.length ?? 0,
    pending: (data.todo ?? []).filter((t) => !t.done_by).map((t) => t.kind),
  }));
  if (notes.some((s) => s.pending.length)) review.push("hand-work");
  return {
    missing,
    review,
    scenes: { expected: bars.length, assembled: stages.length },
    cards: { expected: cards.length, displayed: displayed.length, dayCount, shownDays },
    voice: {
      expected: spoken.length,
      recorded: spoken.length - unvoiced.length,
      dialogue: dialogue.length,
      fights,
      offCamera,
      flagged: ids(flagged),
    },
    qa,
    ...(design ? { productionDesign: design } : {}),
    notes,
  };
}

export function pilotStatus({ missing, review }) {
  return missing.length ? "incomplete" : review.length ? "review" : "ready-for-screening";
}
