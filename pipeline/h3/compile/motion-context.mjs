// Sparse script cues. Only resolve a water movement when the set actually contains the swimmer.
const strokes = [
  [/\b(?:swims? (?:underwater|under water)|dives? beneath the surface)\b/, "deep"],
  [/\b(?:backstroke|swims? on (?:his|her|their|your) back)\b/, "back"],
  [/\b(?:front crawl|freestyle|swims? fast)\b/, "crawl"],
  [/\b(?:sidestroke|side stroke)\b/, "side"],
  [/\bbutterfly stroke\b/, "fly"], [/\bbreaststroke\b/, "breast"],
  [/\btreads? water\b/, "tread"], [/\b(?:swims?|swimming)\b/, "breast"],
];
export const waterVerbs = strokes.map(([re, id]) => ({ re, traversal: "swim_" + id }));

export function swimSegments({ clip, from, to, prefabs, a, b }) {
  const inside = (p, point) => {
    const [x, , z] = p.pos ?? [0, 0, 0];
    return Math.abs(point[0] - x) <= (p.size?.[0] ?? p.width ?? 8) / 2 &&
      Math.abs(point[1] - z) <= (p.size?.[1] ?? p.length ?? 8) / 2;
  };
  const still = clip === "swim_tread";
  const water = prefabs.find(p => ["water", "water_surface"].includes(p.type) && inside(p, from) && (still || inside(p, to)));
  if (!water) return { error: "Swimmer needs a water surface covering the start and destination" };
  if (clip === "swim_deep" && (water.depth ?? 0.6) < 1.65)
    return { error: "Underwater stroke needs a deeper water volume" };
  const level = water.level ?? water.y ?? water.pos?.[1] ?? 0.4;
  const next = { t0: a, clip, water: level, fade: 0.48 };
  if (still) return { segs: [next], dest: from };
  const arrive = Math.max(a + 1.25, b);
  return { dest: to, segs: [{ ...next, to, arrive },
    { t0: arrive, clip: clip === "swim_deep" ? "swim_surface" : "swim_tread", water: level, fade: 0.96 },
    ...(clip === "swim_deep" ? [{ t0: arrive + 1.08, clip: "swim_tread", water: level, fade: 0.32 }] : [])] };
}

export function cabinActions({ lines, brakes, swerves, seat, start, end }) {
  const driver = seat === "seat_driver";
  if (!driver && !["seat_front", "seat_rear_l", "seat_rear_r"].includes(seat)) return [];
  const actions = [];
  const add = (clip, at, duration) => {
    const t0 = Math.max(start, at), t1 = Math.min(end, at + duration);
    if (at < start || t1 - t0 < 0.5 || actions.some(a => a.t1 > t0 && a.t0 < t1)) return;
    actions.push({ clip, t0, t1 });
  };
  for (const { t } of brakes) add(driver ? "drive_brace" : "ride_lurch", t - 0.18, 1.16);
  if (driver) {
    for (const { t, dir } of swerves) add(dir > 0 ? "drive_swerve_l" : "drive_swerve_r", t - 0.12, 1.31);
    for (const { a, text, dialogue } of lines) {
      if (dialogue || /\b(?:never|not|doesn't|don't)\b/i.test(text)) continue;
      if (/\b(?:shift|change)s? (?:the )?gears?\b/i.test(text)) add("drive_shift", a, 1.24);
      const mirror = /\b(?:checks?|glances? (?:in|at)) (?:the |his |her |your )?(left|right|rear[- ]?view)?\s*mirror\b/i.exec(text);
      if (mirror) add("drive_mirror_" + ({ left: "l", right: "r" }[mirror[1]?.toLowerCase()] ?? "center"), a, 1.28);
    }
  }
  return actions.sort((a, b) => a.t0 - b.t0);
}
