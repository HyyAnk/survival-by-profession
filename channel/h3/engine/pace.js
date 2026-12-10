// How fast things move (owner 2026-12-09): ONE scale for the whole engine. 100 % = a person walking normally.
//
//   walk       100 %   a person walking                      z_wander      20 %   one of the dead that drifts about, nothing to go at
//   jog        200 %   a person running lightly              z_chase      160 %   the dead going at what stirred them (they have no run:
//   sprint     280 %   flat out (the old `run` clip;                              a fast lurch, slower than a person who runs)
//                      my addition — not in the owner's list)  z_crawl      60 %   the dead crawling on purpose, legs sound
//                                                            z_crawl_hurt  40 %   crawling by the arms alone, a leg shot (legs dragged)
//
// Multipliers for the moment (`mods` on a segment, multiplied in):
//   carry 0.9 (something in the arms)   heavy 0.7 (a heavy load: jog x heavy = 140 %, the owner's "running with a heavy thing")
//   hurt 0.7   tired 0.85   hurry 1.2 (in haste: carrying things to block a door)   chased 1.15 (something is after it)
// (carry / heavy / jog 140 % are the owner's; the other numbers are first values to tune.)
//
// A gait segment says `pace: "<name>"` (+ `mods: ["heavy", …]` or a number `paceK`): the clip is the pace's own gait unless the
// segment names one, and the body travels at that speed instead of being timed by `arrive`. Every pace has a gait whose
// natural speed IS the pace, so the feet neither skate nor patter; the multipliers stretch the cadence a little.
// Speeds are in clip units per second (the reference skeleton); x dims.k x dims.scale = metres per second for a figure.

/** 100 %: the standard human walk (clips/human.js `walk`: stride 1.32 in 1.02 s). */
export const WALK = 1.32 / 1.02;

export const PACE = {
  walk: { pct: 1.0, clip: "walk" },
  limp: { pct: 0.65, clip: "limp" },
  jog: { pct: 2.0, clip: "jog" },
  sprint: { pct: 2.8, clip: "run" },
  z_wander: { pct: 0.2, clip: "z_wander" },
  z_limp: { pct: 0.72, clip: "z_limp" },
  z_chase: { pct: 1.6, clip: "z_chase" },
  z_crawl: { pct: 0.6, clip: "z_crawl_active" },
  z_crawl_hurt: { pct: 0.4, clip: "z_crawl" },
  // wave 5 (clips/moving.js, 2026-12-10): each gait's own natural speed. Stairs: the stride follows the tread (`stairs.run`),
  // so on a flight the speed is run x 2 / period — these are for a 0.28 m tread.
  crawl: { pct: 0.336, clip: "crawl_hands_knees" },
  crawl_belly: { pct: 0.2173, clip: "crawl_belly" },
  balance: { pct: 0.2984, clip: "balance_walk" },
  wade: { pct: 0.4636, clip: "wade" },
  swim: { pct: 0.4894, clip: "swim" },
  stairs_up: { pct: 0.3864, clip: "stairs_up" },
  stairs_down: { pct: 0.4416, clip: "stairs_down" },
  z_stairs_up: { pct: 0.3864, clip: "z_stairs_up" },
  z_stairs_down: { pct: 0.4416, clip: "z_stairs_down" },
};

export const PACE_MODS = { carry: 0.9, heavy: 0.7, hurt: 0.7, tired: 0.85, hurry: 1.2, chased: 1.15 };

/** The multiplier of a segment: its `mods` (names or numbers) times `paceK`. */
export function paceFactor(mods, k = 1) {
  let f = k ?? 1;
  for (const m of [].concat(mods ?? [])) {
    const v = typeof m === "number" ? m : PACE_MODS[m];
    if (v == null) throw new Error(`[H3 pace] unknown modifier "${m}" (have: ${Object.keys(PACE_MODS).join(", ")})`);
    f *= v;
  }
  return f;
}

/** Speed of a pace in clip units / s (x dims.k x dims.scale = m/s). `pace` may be a name or a share of the walk (1.6). */
export function paceSpeed(pace, mods, k) {
  const pct = typeof pace === "number" ? pace : (PACE[pace] || {}).pct;
  if (pct == null) throw new Error(`[H3 pace] unknown pace "${pace}" (have: ${Object.keys(PACE).join(", ")})`);
  return WALK * pct * paceFactor(mods, k);
}

/** Metres per second of a pace for a figure with these skeleton dimensions. */
export const paceMps = (pace, dims, mods, k) => paceSpeed(pace, mods, k) * dims.k * dims.scale;

/** Segments with a `pace` and no `clip` get the pace's own gait (the scene compiler looks clips up by name). */
export function withPaceClips(segs) {
  return (segs || []).map((s) => {
    if (!s.pace || s.clip) return s;
    const p = PACE[s.pace];
    if (!p) throw new Error(`[H3 pace] unknown pace "${s.pace}" (have: ${Object.keys(PACE).join(", ")})`);
    return { ...s, clip: p.clip };
  });
}
