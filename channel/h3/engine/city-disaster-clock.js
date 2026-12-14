// Day 1 starts at outbreak hour zero. A day-only snapshot closes that story day.
export function storyHours(day, hour) {
  if (!(day > 0)) return 0;
  if (hour == null || !Number.isInteger(day)) return day * 24 - (Number.isInteger(day) ? 1 / 60 : 0);
  return (day - 1) * 24 + hour;
}

export function siteHour(site) {
  return ((site.startDay ?? 1) - 1) * 24 + (site.startHour ?? 0);
}

// W01 art direction, in local hours. The two columns are independent:
// loss of ordinary activity, then accumulated physical damage.
const keys = [
  [0, 0, 0], [3, .09, .035], [6, .24, .10], [12, .42, .21], [24, .60, .37],
  [48, .73, .50], [72, .80, .59], [168, .92, .73], [288, .97, .85], [720, 1, 1],
];

function interpolate(value, input, output) {
  if (value <= 0) return 0;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (value <= b[input]) return a[output] + (b[output] - a[output]) * (value - a[input]) / (b[input] - a[input]);
  }
  return keys.at(-1)[output];
}

export const disruptionAt = hours => interpolate(hours, 0, 1);
export const damageAt = hours => interpolate(hours, 0, 2);
export const disruptionHour = value => interpolate(value, 1, 0);
export const damageHour = value => interpolate(value, 2, 0);

// Material ageing follows calendar time even if the local outbreak starts late.
export function decayAt(day) {
  if (day <= 0) return 0;
  if (day < 1) return day * (0.12 + 0.33 / 7);
  if (day <= 7) return 0.12 + (day / 7) * 0.33;
  if (day <= 20) return 0.45 + ((day - 7) / 13) * 0.30;
  return 0.75 + Math.min(1, (day - 20) / 25) * 0.25;
}
