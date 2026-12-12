// Narration times are local to the stage. Store delays from the map's own
// start so a Part can move the whole card without retiming its contents.
export function timedTracker(map, lines, { requireMention = true } = {}) {
  const dot = map.dots?.find(d => d.offAt != null);
  if (!dot) return map;
  const unit = dot.id;
  const codes = line => (line.text.match(/\b(?:[A-Z]-\d{1,3}|UNIT\s*\d+)\b/gi) || []).map(code => code.toUpperCase());
  const first = lines.findIndex(l => codes(l).includes(unit));
  if (first < 0 && !requireMention) return map;
  if (first < 0) throw new Error("Missing spoken source for tracker " + unit);
  const mention = lines[first];
  const loss = lines.slice(first).find((l, i) => {
    // A pronoun is only safe in the next sentence by the same speaker.
    const ids = codes(l);
    const refers = ids.length === 1 ? ids[0] === unit :
      !ids.length && i === 1 && l.speaker === mention.speaker && /^\s*its tracker\b/i.test(l.text);
    return refers && /\b(?:tracker went off|tracker (?:is )?offline|lost (?:its )?signal|signal (?:was )?lost)\b/i.test(l.text);
  });
  const cue = line => {
    if (!line.id || !Number.isFinite(line.a)) throw new Error("Tracker requires a timed source line");
    return { line: line.id, after: Math.round((line.a - map.t0) * 1000) / 1000 };
  };
  const tracker = { unit, identity: cue(mention), loss: loss ? cue(loss) : null };
  const { offAt, label, ...neutral } = dot;
  return {
    ...map, tracker, footer: "VEHICLE LOCATIONS",
    dots: map.dots.map(d => d === dot ? neutral : d),
    rings: (map.rings || []).filter(r => r.label !== "SIGNAL LOST"),
  };
}
