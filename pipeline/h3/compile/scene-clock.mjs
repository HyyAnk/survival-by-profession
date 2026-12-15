// Timing belongs to the voice cut. The script owns the day, location and cast.
export function timedStatusCards(scene) {
  const relative = (time) => Math.round((time - scene.start) * 1000) / 1000;
  return scene.cards
    .filter((line) => line.card?.type === "status")
    .map(({ id, card, t0, t1 }) => ({
      id,
      label: card.label,
      rows: card.items,
      t: relative(t0),
      end: relative(t1),
    }));
}

function clockMinutes(text) {
  const times = String(text ?? "").match(/\b(?:[01]?\d|2[0-3]):[0-5]\d\b/g);
  if (times?.length !== 1) return null;
  const [h, m] = times[0].split(":").map(Number);
  return h * 60 + m;
}

export function situationLabel(bar, opening) {
  if (!bar.cold || opening?.day !== bar.cold_day || clockMinutes(opening?.from) == null) return bar.text;
  const label = bar.text.replace(/^COLD OPEN\s*·\s*/i, "");
  if (/\b\d{1,2}:\d{2}\b/.test(label)) return label;
  const time = opening.from.match(/\b\d{1,2}:\d{2}\b/)[0];
  return label.replace(/^(DAY \d+)\b/i, `$1 · ${time}`);
}

export function timedBar(bar, timing, previous, opening) {
  if (!timing?.day_card || timing.kind !== "bar" || timing.id !== bar.id) return bar;
  const result = { ...bar, day_card: timing.day_card };
  if (timing.day_card_earlier) return { ...result, day_card_earlier: timing.day_card_earlier };
  if (!previous?.cold || previous.cold_day == null || previous.cold_day !== bar.day || opening?.day !== bar.day)
    return result;
  const from = clockMinutes(opening.from);
  const to = clockMinutes(bar.text);
  if (from == null || to == null || from <= to) return result;
  const minutes = from - to;
  return { ...result, day_card_earlier: `${minutes} MINUTE${minutes === 1 ? "" : "S"} EARLIER` };
}
