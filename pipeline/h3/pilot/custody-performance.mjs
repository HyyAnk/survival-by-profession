// Authored blocking for the original 80.964 s E902 recording. Keep live dialogue and cast.
const DUR = 80.964;
const PI = Math.PI, E = PI / 2, W = -PI / 2, N = 0, S = PI;       // yaw: 0 = +z (the camera side), PI/2 = +x (cells)
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const r3 = (v) => Math.round(v * 1000) / 1000;
const SHOT = [38.27, 41.87, 50.826, 58.593, 65.06];
const CORR = [26, 1.5, 0];            // down the cell corridor (the gym is beyond it)
const WALL = [16.5, 1.9, -3.2];       // "through the wall": the gym side
const DOOR4 = [15.2, 1.4, 0];         // the corridor mouth, where cell four's noise comes from

// ---------------------------------------------------------------- places
const D1 = [6.6, -0.08];                      // dead1, back against the front of the booking desk, facing the room
const O_W = [5.9, -0.02], O_E = [7.3, -0.02]; // the two who hold him, one at each shoulder
const O_F = [6.12, 0.6];                      // the third place: in front of his right hip (the one-armed return)
const C0 = [12.0, -0.6], CG = [12.5, -0.9];   // the constable: on guard at the bench end · where he is grabbed
const yawC = yawTo(CG, [11.5, -0.35]);        // he faces the bench end (north-west); he goes down to the south-east
const SEAT2 = [10.9, -0.3], SEAT3 = [9.9, -0.3];

const actors = {}, contacts = [];
const hold = (by, limb, on, point, t0, t1, o = {}) => contacts.push({ kind: "hold", t0, t1, by, limb, on, point, lean: 0, fade: 0.3, fadeOut: 0.3, ...o });
const flinches = (ts, strong = true) => ts.map((t) => ({ t0: t, t1: t + (strong ? 0.75 : 0.25), clip: strong ? "flinch_fire" : "flinch_jolt" }));
const look = (t0, t1, target, weight = 0.8, fade = 0.3) => ({ t0, t1, target: Array.isArray(target) ? target : typeof target === "string" ? { actor: target, point: "head" } : target, weight, fade });
const blink = (t0, t1, expr, seed) => ({ t0, t1, kind: "blink_or", expr, blinkSeed: seed });

// ================================================================ YOU
{
  const P = { in: [2.7, 0], arch0: [3.45, 0], arch1: [4.2, 0.12], in1: [4.95, 0.95], a1: [6.0, 2.1], a2: [7.9, 2.5], a3: [9.3, 2.7],
    a4: [9.6, 2.75], s1: [7.9, 2.3], s1b: [7.7, 2.05], s2: [9.3, 2.5], s3: [10.0, 1.9], s4: [10.2, 2.5], s5: [11.6, 3.2], gate: [13.25, 0.45] };
  actors.you = {
    motion: {
      start: { pos: [-3.21, 0], yaw: E },
      segs: [
        { t0: 0, clip: "walk", to: P.in, arrive: 5.5 },                                   // in from the van dock
        { t0: 5.5, clip: "idle_alert", yaw: E, fade: 0.4 },                               // one look at the room
        { t0: 7.3, clip: "walk", to: P.arch0, arrive: 8.9, fade: 0.4 },                   // the bite: shield up, two steps closer
        { t0: 8.9, clip: "idle_alert", yaw: E, fade: 0.4 },
        { t0: 11.1, clip: "walk", to: P.arch1, arrive: 12.2, through: true, fade: 0.3 },  // "You walk in from the van dock…"
        { t0: 12.2, clip: "walk", to: P.in1, arrive: 13.9, fade: 0.3 },
        { t0: 13.9, clip: "aim_walk", to: P.a1, arrive: 19.9, through: true, fade: 0.4 }, // the slow shield-up advance
        { t0: 19.9, clip: "aim_walk", to: P.a2, arrive: 25.3, through: true, fade: 0.3 },
        { t0: 25.3, clip: "aim_walk", to: P.a3, arrive: 30.0, through: true, fade: 0.3 },
        { t0: 30.0, clip: "aim_walk", to: P.a4, arrive: 34.6, fade: 0.3 },                // the gym booms: he slows, never stops
        { t0: 34.6, clip: "aim_walk", to: P.s1, arrive: 38.1, through: true, fade: 0.4 }, // "You don't run, and you don't stop walking."
        { t0: 38.1, clip: "aim_walk", to: P.s1b, arrive: 38.9, through: true, fade: 0.2 },// shot 1 on the move
        { t0: 38.9, clip: "aim_walk", to: P.s2, arrive: 42.3, fade: 0.35 },               // shot 2 walking at the bench
        { t0: 42.3, clip: "aim_walk", to: P.s3, arrive: 46.9, fade: 0.35 },
        { t0: 46.9, clip: "idle_alert", yaw: yawTo(P.s3, [12.4, -0.6]), fade: 0.45 },     // the third comes: he plants his feet
        { t0: 51.75, clip: "aim_walk", to: P.s4, arrive: 56.6, fade: 0.45 },              // cell four: he turns into it, shield first
        { t0: 56.6, clip: "brace", yaw: yawTo(P.s4, [14.2, 0]), fade: 0.4 },
        { t0: 59.3, clip: "aim_walk", to: P.s5, arrive: 62.6, fade: 0.6 },
        { t0: 62.6, clip: "idle_alert", yaw: yawTo(P.s5, [14.2, 0]), fade: 0.4 },
        { t0: 69.5, clip: "idle_alert", yaw: yawTo(P.s5, [10.45, 3.05]), fade: 0.5 },        // he turns to Pruitt for his one line
        { t0: 71.4, clip: "walk", to: P.gate, arrive: 74.75, fade: 0.4 },                 // magazine change on the way to the corridor
        { t0: 74.75, clip: "idle_alert", yaw: yawTo(P.gate, [14.2, 0]), fade: 0.35 },                            // the boom stops him
        { t0: 77.9, clip: "idle_alert", yaw: yawTo(P.gate, [14.2, 0]), fade: 0.5, offset: 0.4 }, // he turns to the constable with the head only: body and shield stay on the corridor
      ],
      upper: [
        { t0: 12.4, clip: "pistol_draw", fade: 0.15 },
        { t0: 13.3, clip: "pistol_low", fade: 0.2 },
        { t0: 35.2, clip: "pistol_aim", fade: 0.35 },
        { t0: 57.75, clip: "pistol_point_blank", fade: 0.15 },
        { t0: 59.2, clip: "pistol_aim", fade: 0.25 },
        { t0: 65.7, clip: "pistol_low", fade: 0.4 },
        { t0: 71.7, clip: "pistol_reload", fade: 0.15 },
        { t0: 73.3, clip: "pistol_low", fade: 0.3 },
      ],
      layers: [{ mask: "armL", segs: [
        { t0: 0, clip: "shield_carry_horiz" },
        { t0: 7.35, clip: "shield_carry_to_guard", fade: 0.1 },
        { t0: 7.8, clip: "shield_guard", fade: 0.1 },
      ] }],
      look: [
        look(1.0, 5.4, "dead1", 0.6),
        look(5.4, 7.2, "dead1", 0.85),
        look(7.2, 10.9, "officer1", 0.8),
        look(13.6, 19.8, "dead1", 0.8),
        look(19.9, 25.2, "constable", 0.85),
        look(25.3, 30.0, [18, 1.4, -1.5], 0.85),          // the hands at the hatch
        look(30.15, 34.5, WALL, 0.9, 0.2),                // the gym booms through the wall
        look(42.4, 46.6, "dead3", 0.7),
        look(51.5, 57.6, DOOR4, 0.6, 0.15),
        look(60.3, 63.5, [16, 1.4, -0.6], 0.6, 0.15),
        look(65.7, 71.3, "pruitt", 0.85),
        look(74.75, 77.8, CORR, 0.9, 0.15),
        look(77.9, DUR, "constable", 0.85),
      ],
      aim: [
        { t0: 36.4, t1: 38.75, target: { actor: "dead1", point: "head" }, fade: 0.5, fadeOut: 0.3 },
        { t0: 40.3, t1: 42.35, target: { actor: "dead2", point: "head" }, fade: 0.6, fadeOut: 0.3 },
        { t0: 47.3, t1: 51.3, target: { actor: "dead3", point: "head" }, fade: 0.6, fadeOut: 0.3 },
        { t0: 57.9, t1: 59.0, target: { actor: "dead4", point: "head" }, fade: 0.25, fadeOut: 0.2 },
        { t0: 62.2, t1: 65.5, target: { actor: "dead5", point: "head" }, fade: 0.6, fadeOut: 0.3 },
      ],
    },
    exprTracks: [blink(0, 70.0, "focused", 1), blink(70.0, 71.15, "grim", 1), blink(71.15, DUR, "focused", 1)],
    holsterUntil: 12.4,
  };
}

// ================================================================ DEAD1 — pinned against the desk, never still until shot 1
{
  // he throws himself at whoever's hands are nearest his teeth: [t0, yaw, clip, who the face goes for, point]
  const beats = [[0, -0.3, "z_pinned", "officer1", "head"], [2.6, 0.3, "z_held_struggle", "officer2", "haR"], [4.8, -0.35, "z_pinned", "officer1", "haL"],
    [7.7, 0.4, "z_held_struggle", "officer2", "head"], [9.6, 0.25, "z_pinned", "officer2", "haR"], [11.6, -0.3, "z_held_struggle", "officer3", "head"],
    [13.4, 0.4, "z_pinned", "officer2", "head"], [16.0, -0.35, "z_pinned", "officer3", "haR"], [18.3, 0.35, "z_held_struggle", "officer2", "haR"],
    [20.4, -0.3, "z_pinned", "officer3", "head"], [22.7, 0.3, "z_held_struggle", "officer2", "head"], [24.8, -0.2, "z_pinned", "officer1", "head"],
    [27.2, 0.35, "z_pinned", "officer2", "haR"], [29.3, -0.3, "z_held_struggle", "officer1", "haR"], [31.4, 0.3, "z_pinned", "officer2", "head"],
    [33.6, -0.35, "z_held_struggle", "officer3", "haR"], [35.5, 0.25, "z_pinned", "officer2", "head"], [37.0, 0.1, "z_pinned", "you", "head"]];
  const PT = { head: "head", haR: "handR", haL: "handL" };
  actors.dead1 = {
    motion: {
      start: { pos: D1, yaw: -0.3 },
      segs: beats.map(([t0, yaw, clip], i) => ({ t0, clip, yaw, fade: i ? 0.45 : 0, offset: (i * 0.37) % 1 })),
      look: beats.map(([t0, , , who, pt], i) => look(t0 + 0.05, (beats[i + 1]?.[0] ?? 38.3) - 0.05, { actor: who, point: PT[pt] }, 1, 0.3)),
      hits: [[1.5, 1], [3.6, -1], [6.2, 1], [8.9, 1], [11.0, -1], [12.7, 1], [15.2, -1], [17.3, 1], [19.5, -1], [21.7, 1], [23.9, -1], [26.2, 1], [28.4, -1], [30.6, 1], [32.7, -1], [34.6, 1], [36.4, -1]]
        .map(([t, s]) => ({ t, dir: [s, 0.3], strength: 0.32, side: 0.5 })),     // bucking against the hands
    },
    exprTracks: [{ t0: 0, t1: 6.4, expr: "dead_snarl" }, { t0: 6.4, t1: 7.6, expr: "bite_open" }, ...beats.slice(3).flatMap(([t0], i, a) => {
      const t1 = a[i + 1]?.[0] ?? 38.3;                                            // the jaw: open on the way round, snapping when it gets there
      return [{ t0, t1: t0 + 0.9, expr: "bite_open" }, { t0: t0 + 0.9, t1: t0 + 1.2, expr: "bite_snap" }, { t0: t0 + 1.2, t1: t0 + 1.6, expr: "bite_open" }, { t0: t0 + 1.6, t1, expr: "dead_snarl" }];
    }), { t0: 38.3, t1: DUR, expr: "dead_closed" }],
  };
  // the one bite that lands: officer1's left hand, on his shoulder a moment too long
  contacts.push({ kind: "bite", t0: 6.5, t1: 7.32, by: "dead1", on: "officer1", point: "handL", hands: false, crouch: 0, fade: 0.35, fadeOut: 0.3 });
  contacts.push({ kind: "fall", t: 38.3, actor: "dead1", cause: "shot", gun: "pistol", zone: "head", from: { actor: "you" }, clip: "z_wall_slump", then: [] });
}

// ================================================================ THE THREE OFFICERS
{
  // a hand torn away from the teeth: the hold lets go for half a second
  const holdGaps = (by, limb, on, point, t0, t1, gaps, o = {}) => {
    let a = t0;
    for (const g of [...gaps, null]) { const b = g == null ? t1 : g; if (b - a > 0.5) hold(by, limb, on, point, a, b, { fadeOut: g == null ? 0.3 : 0.12, fade: a === t0 ? 0.3 : 0.25, ...o }); a = b + 0.55; }
  };
  // ---- officer1: holds the west shoulder, is bitten on the left hand at 7.3, backs to the desk end, comes back one-armed at 24.3
  const END = [5.0, 0.02], OUT = [5.72, 0.98];
  actors.officer1 = {
    motion: {
      start: { pos: O_W, yaw: E },
      segs: [
        { t0: 0, clip: "pin_hold" },
        { t0: 2.6, clip: "hold_off", yaw: E, fade: 0.3 },                                // the face comes round at him
        { t0: 4.3, clip: "pin_hold", yaw: E, fade: 0.3 },
        { t0: 7.3, clip: "bitten_recoil_arm", fade: 0.1 },                               // the teeth close on his hand
        { t0: 8.55, clip: "bitten_hold_arm", fade: 0.15 },
        { t0: 9.4, clip: "backpedal", to: END, arrive: 10.5, fade: 0.3 },
        { t0: 10.5, clip: "bitten_hold_arm", yaw: 1.2, fade: 0.4 },
        { t0: 15.6, clip: "walk_scared_mocap", to: [5.15, 0.5], arrive: 17.4, fade: 0.5 }, // cannot stand still, cannot go back in
        { t0: 17.4, clip: "bitten_hold_arm", yaw: yawTo([5.15, 0.5], D1), fade: 0.4 },
        { t0: 20.3, clip: "idle_alert", yaw: yawTo([5.15, 0.5], C0), fade: 0.5 },        // the constable screams
        { t0: 22.4, clip: "bitten_hold_arm", yaw: yawTo([5.15, 0.5], D1), fade: 0.5 },
        { t0: 24.3, clip: "walk", to: [O_F[0] - 0.3, O_F[1] + 0.25], arrive: 25.5, fade: 0.35 }, // back in, one-armed
        { t0: 25.5, clip: "pin", to: O_F, fade: 0.2 },
        { t0: 26.3, clip: "pin_hold", yaw: yawTo(O_F, D1), fade: 0.15 },
        { t0: 29.4, clip: "hold_off", yaw: yawTo(O_F, D1), fade: 0.3 },                  // the teeth come round at him again
        { t0: 31.5, clip: "pin_hold", yaw: yawTo(O_F, D1), fade: 0.3 },
        { t0: 36.6, clip: "back_step", to: OUT, arrive: 37.7, fade: 0.25 },              // he sees the pistol come up: out of its way
        { t0: 37.7, clip: "brace", yaw: yawTo(OUT, D1), fade: 0.3 },
        { t0: 38.32, clip: "startle_back", fade: 0.08 },                                 // the shot
        { t0: 38.9, clip: "bitten_hold_arm", fade: 0.3 },
        { t0: 43.0, clip: "walk", to: [6.05, 0.72], arrive: 44.3, fade: 0.4 },           // back to the body…
        { t0: 44.3, clip: "kneel", yaw: yawTo([6.05, 0.72], D1), fade: 0.8 },            // …one hand on it
        { t0: 66.9, clip: "back_step", to: [5.8, 1.15], arrive: 68.0, fade: 0.8 },       // five down: he lets go, gets up off it
        { t0: 68.0, clip: "bitten_hold_arm", fade: 0.5 },                                // …and there is his hand again
        { t0: 74.8, clip: "startle_back", fade: 0.1 },
        { t0: 75.35, clip: "brace", yaw: yawTo([5.8, 1.3], [14.2, 0]), fade: 0.4 },
      ],
      layers: [{ mask: "armL", segs: [{ t0: 24.3, clip: "bitten_hold_arm", fade: 0.3 }, { t0: 38.3, clip: null, fade: 0.2 }, { t0: 43.0, clip: "bitten_hold_arm", fade: 0.5 }, { t0: 66.9, clip: null, fade: 0.5 }] }],
      add: [...flinches([41.87, 50.826, 58.593, 65.06]), { t0: 10.5, t1: 24.3, clip: "breath_hard" }, { t0: 38.9, t1: DUR, clip: "breath_hard" }],
      look: [
        look(0, 7.2, "dead1", 0.6), look(11.0, 12.6, "dead1", 0.7), look(12.9, 15.4, "you", 0.8), look(17.5, 20.2, "dead1", 0.8),
        look(20.3, 22.4, "constable", 0.9), look(26.3, 30.0, "dead1", 0.6), look(30.15, 31.4, WALL, 0.8, 0.2), look(35.6, 38.2, "you", 0.9, 0.25), look(38.5, 41.8, "you", 0.9, 0.2),
        look(41.9, 46.6, "dead2", 0.7, 0.2), look(46.7, 51.4, "dead3", 0.8), look(51.5, 58.5, DOOR4, 0.9, 0.12), look(58.7, 60.2, "you", 0.8),
        look(60.3, 65.0, DOOR4, 0.9, 0.12), look(65.2, 74.6, "you", 0.8), look(74.75, 77.9, CORR, 0.9, 0.15), look(78, DUR, "you", 0.7),
      ],
    },
    exprTracks: [blink(0, 2.6, "grim", 4), { t0: 2.6, t1: 4.3, expr: "shout" }, blink(4.3, 7.3, "grim", 4), { t0: 7.3, t1: 9.4, expr: "shout" }, blink(9.4, 24.3, "panic", 4), blink(24.3, 29.4, "grim", 4),
      { t0: 29.4, t1: 31.5, expr: "shout" }, blink(31.5, 36.6, "grim", 4), blink(36.6, 41, "surprised", 4), blink(41, DUR, "grim", 4)],
  };
  hold("officer1", "handR", "dead1", "chest", 0.1, 7.2, { hand: "flat" });
  hold("officer1", "handL", "dead1", "shoulderR", 0.1, 7.3, { hand: "grip", fadeOut: 0.1 });
  hold("officer1", "handR", "dead1", "chest", 25.95, 36.5, { hand: "flat", fadeOut: 0.2 });
  hold("officer1", "handR", "dead1", "shoulderR", 45.0, 66.8, { hand: "flat", fade: 0.6, fadeOut: 0.5 });

  // ---- officer2: the east shoulder, from the first frame to the last
  const o2 = [[0, "pin_hold"], [7.7, "hold_off"], [9.5, "pin_hold"], [13.4, "hold_off"], [15.6, "pin_hold"], [18.3, "hold_off"], [20.3, "pin_hold"], [22.7, "hold_off"],
    [24.6, "pin_hold"], [31.4, "hold_off"], [33.5, "pin_hold"], [35.5, "hold_off"]];        // 35.5: the face at him — and the pistol coming up beyond it
  actors.officer2 = {
    motion: {
      start: { pos: O_E, yaw: W },
      segs: [...o2.map(([t0, clip], i) => ({ t0, clip, yaw: W, fade: i ? 0.35 : 0, offset: (i * 0.23) % 1 })),
        { t0: 38.9, clip: "kneel", yaw: yawTo(O_E, D1), fade: 0.9 },                     // he goes down with the body, still on it
        { t0: 74.9, clip: "brace_low", yaw: yawTo(O_E, [14.2, 0]), fade: 0.8 }],         // the corridor door: up and round
      add: [...flinches(SHOT), { t0: 10, t1: 38.2, clip: "breath_hard" }, { t0: 39, t1: DUR, clip: "breath_spent" }],
      look: [
        look(0, 7.2, "dead1", 0.5), look(7.35, 8.6, "officer1", 0.9, 0.12), look(10.4, 12.2, "officer3", 0.8), look(12.3, 13.3, "you", 0.7),
        look(16.2, 18.2, "officer3", 0.7), look(21.6, 22.6, "constable", 0.95, 0.2), look(23.4, 24.6, "constable", 0.95, 0.2), look(26.5, 29.0, "officer1", 0.6),
        look(36.3, 38.2, "you", 0.95, 0.2), look(38.4, 41.8, "you", 0.95, 0.15), look(41.9, 45.5, "dead2", 0.8, 0.15), look(45.6, 50.7, "you", 0.9), look(50.85, 51.45, "dead3", 0.8, 0.15),
        look(51.5, 58.5, DOOR4, 0.95, 0.12), look(58.7, 60.2, "you", 0.9), look(60.3, 65.0, DOOR4, 0.95, 0.12), look(65.2, 74.6, "you", 0.95),
        look(74.75, 77.9, CORR, 0.9, 0.15), look(78, DUR, "you", 0.9),
      ],
    },
    exprTracks: [blink(0, 7.35, "grim", 5), { t0: 7.35, t1: 10.3, expr: "shout" }, blink(10.3, 13.4, "grim", 5), { t0: 13.4, t1: 16.2, expr: "shout" }, blink(16.2, 22.7, "grim", 5),
      { t0: 22.7, t1: 24.6, expr: "shout" }, blink(24.6, 36.3, "grim", 5), blink(36.3, 41, "surprised", 5), blink(41, DUR, "grim", 5)],
  };
  holdGaps("officer2", "handL", "dead1", "shoulderL", 0.1, 74.8, [13.45, 31.45], { hand: "grip" });
  holdGaps("officer2", "handR", "dead1", "chest", 0.15, 70.6, [7.75, 22.75], { hand: "flat" });

  // ---- officer3: no grip yet; in and out for one, shouted at; throws his weight on at 15.9 and stays on
  const H0 = [5.45, 1.1], H1 = [5.75, 0.78], H2 = [5.5, 0.45];
  const o3 = [[16.75, "pin_hold"], [20.4, "hold_off"], [22.6, "pin_hold"], [27.2, "pin_hold"], [33.6, "hold_off"], [35.4, "pin_hold"], [36.8, "hold_off"]];
  actors.officer3 = {
    motion: {
      start: { pos: H0, yaw: yawTo(H0, D1) },
      segs: [
        { t0: 0, clip: "brace_low" },
        { t0: 1.3, clip: "walk", to: H1, arrive: 2.3, fade: 0.3 },                       // in for a grip…
        { t0: 2.3, clip: "brace_low", yaw: yawTo(H1, D1), fade: 0.3 },
        { t0: 3.5, clip: "back_step", to: H0, arrive: 4.4, fade: 0.25 },                 // …and out again as he bucks
        { t0: 4.4, clip: "brace", yaw: yawTo(H0, D1), fade: 0.3 },
        { t0: 5.6, clip: "strafe_l", to: [5.7, 1.25], arrive: 6.5, fade: 0.3 },
        { t0: 6.5, clip: "brace_low", yaw: yawTo([5.7, 1.25], D1), fade: 0.3 },
        { t0: 7.4, clip: "startle_back", fade: 0.08 },                                   // the bite
        { t0: 8.0, clip: "brace", fade: 0.3 },
        { t0: 9.3, clip: "back_step", to: [5.95, 1.55], arrive: 10.3, fade: 0.3 },       // officer1 comes backing past him
        { t0: 10.3, clip: "brace_low", yaw: yawTo([5.95, 1.55], D1), fade: 0.3 },
        { t0: 11.7, clip: "walk", to: [5.85, 0.8], arrive: 12.6, fade: 0.3 },            // in again — the face comes round — not yet
        { t0: 12.6, clip: "hold_off", yaw: yawTo([5.85, 0.8], D1), fade: 0.25 },
        { t0: 13.6, clip: "back_step", to: H2, arrive: 14.6, fade: 0.25 },               // round to the free shoulder
        { t0: 14.6, clip: "brace_low", yaw: yawTo(H2, O_W), fade: 0.3 },
        { t0: 15.5, clip: "walk", to: [O_W[0] - 0.34, O_W[1]], arrive: 15.95, through: true, fade: 0.25 },
        { t0: 15.95, clip: "pin", to: O_W, fade: 0.15 },                                 // "Two officers throw their weight on him"
        ...o3.map(([t0, clip], i) => ({ t0, clip, yaw: E, fade: i ? 0.35 : 0.15, offset: (i * 0.31) % 1 })),
        { t0: 38.9, clip: "kneel", yaw: yawTo(O_W, D1), fade: 0.9 },
        { t0: 66.0, clip: "back_step", to: [5.35, 0.3], arrive: 67.2, fade: 0.8 },       // five down: he takes his hands off it and backs away
        { t0: 67.2, clip: "hands_on_knees", fade: 0.5 },
        { t0: 74.85, clip: "brace", yaw: yawTo([5.35, 0.3], [14.2, 0]), fade: 0.45 },
      ],
      upper: [{ t0: 1.4, clip: "reach_forward", fade: 0.3 }, { t0: 3.4, clip: null, fade: 0.3 }, { t0: 11.8, clip: "reach_forward", fade: 0.3 }, { t0: 12.6, clip: null, fade: 0.2 }],
      add: [...flinches(SHOT), { t0: 16, t1: 38.2, clip: "breath_hard" }, { t0: 39, t1: DUR, clip: "breath_spent" }],
      look: [
        look(0, 7.3, "dead1", 0.7), look(7.4, 8.8, "officer1", 0.9, 0.12), look(8.9, 9.9, "pruitt", 0.8), look(10.0, 15.9, "dead1", 0.7), look(17.0, 18.2, "officer2", 0.7),
        look(21.6, 24.4, "constable", 0.95, 0.2), look(25.6, 27.0, "officer1", 0.7), look(36.9, 38.2, "you", 0.95, 0.2), look(38.4, 41.8, "you", 0.95, 0.15), look(41.9, 46.6, "dead2", 0.8, 0.15),
        look(46.7, 51.4, "dead3", 0.9), look(51.5, 58.5, DOOR4, 0.95, 0.12), look(58.7, 60.2, "you", 0.9), look(60.3, 65.0, DOOR4, 0.95, 0.12),
        look(65.2, 67.0, "you", 0.9), look(67.2, 70.5, "dead1", 0.8), look(70.6, 74.6, "you", 0.8), look(74.75, DUR, CORR, 0.9, 0.15),
      ],
    },
    exprTracks: [blink(0, 7.4, "grim", 6), blink(7.4, 11.7, "surprised", 6), blink(11.7, 15.95, "grim", 6), { t0: 15.95, t1: 18.2, expr: "shout" },
      blink(18.2, 24.5, "grim", 6), { t0: 24.5, t1: 26, expr: "shout" }, blink(26, 36.9, "grim", 6), blink(36.9, 41, "surprised", 6), blink(41, DUR, "grim", 6)],
  };
  holdGaps("officer3", "handR", "dead1", "shoulderR", 16.4, 65.9, [20.45], { hand: "grip" });
  holdGaps("officer3", "handL", "dead1", "chest", 16.5, 65.9, [33.65], { hand: "flat" });
}

// ================================================================ PRUITT — a custody sergeant whose room has stopped obeying him
{
  const A = [8.3, 1.0], B = [7.8, 0.85], Cc = [8.6, 1.1], Dd = [7.6, 1.2], F = [8.0, 0.95], G = [11.2, 0.6], H = [10.1, 0.8], I = [8.9, 1.0],
    J = [8.9, 1.45], K = [8.3, 1.6], L = [7.7, 1.9], M = [10.45, 3.05];
  actors.pruitt = {
    motion: {
      start: { pos: A, yaw: yawTo(A, D1) },
      segs: [
        { t0: 0, clip: "walk", to: B, arrive: 1.5 },                                     // at the officers, pointing
        { t0: 1.5, clip: "idle_alert", yaw: yawTo(B, D1), fade: 0.35 },
        { t0: 3.9, clip: "walk", to: Cc, arrive: 5.2, fade: 0.35 },                      // round to the constable: "watch those two!"
        { t0: 5.2, clip: "idle_alert", yaw: yawTo(Cc, C0), fade: 0.4 },
        { t0: 7.35, clip: "startle_back", yaw: yawTo(Cc, D1), fade: 0.1 },               // the bite
        { t0: 7.95, clip: "walk", to: Dd, arrive: 9.3, fade: 0.3 },                      // "get in there!" at officer3
        { t0: 9.3, clip: "idle_alert", yaw: yawTo(Dd, O_W), fade: 0.35 },
        { t0: 10.9, clip: "idle_alert", yaw: yawTo(Dd, [4, 0.3]), fade: 0.5 },           // you are in the arch: he waves you in
        { t0: 16.0, clip: "strafe_l", to: F, arrive: 17.0, fade: 0.3 },
        { t0: 17.0, clip: "idle_alert", yaw: yawTo(F, D1), fade: 0.35 },
        { t0: 19.7, clip: "idle_alert", yaw: yawTo(F, CG), fade: 0.4 },                  // the bench
        { t0: 21.9, clip: "jog", to: G, arrive: 24.0, fade: 0.3 },                       // the constable is down: he starts for him
        { t0: 24.0, clip: "startle_back", fade: 0.1 },                                   // …and stops short of the teeth
        { t0: 24.55, clip: "backpedal", to: H, arrive: 25.9, fade: 0.2 },
        { t0: 25.9, clip: "hold_off", yaw: yawTo(H, CG), fade: 0.4 },
        { t0: 27.6, clip: "idle_alert", yaw: yawTo(H, [8.3, 2.4]), fade: 0.5 },          // to you: "do something!"
        { t0: 30.15, clip: "idle_alert", yaw: yawTo(H, WALL), fade: 0.35 },              // the gym
        { t0: 34.9, clip: "walk", to: I, arrive: 36.9, fade: 0.4 },                      // you are walking at his prisoner with a pistol up
        { t0: 36.9, clip: "idle_alert", yaw: yawTo(I, [7.9, 2.3]), fade: 0.35 },
        { t0: 38.32, clip: "duck_mocap", fade: 0.1 },                                    // shot 1
        { t0: 40.57, clip: "walk", to: J, arrive: 41.6, fade: 0.35 },                    // after you
        { t0: 41.6, clip: "idle_alert", yaw: yawTo(J, [9.3, 2.5]), fade: 0.3 },
        { t0: 41.9, clip: "cower", fade: 0.1 },                                          // shot 2
        { t0: 43.2, clip: "idle_alert", yaw: yawTo(J, [9.8, 2.3]), fade: 0.5 },
        { t0: 46.9, clip: "backpedal", to: K, arrive: 48.0, fade: 0.3 },                 // the third gets up
        { t0: 48.0, clip: "brace", yaw: yawTo(K, [12, 0]), fade: 0.35 },
        { t0: 50.85, clip: "cower", fade: 0.1 },                                         // shot 3
        { t0: 51.6, clip: "backpedal", to: L, arrive: 52.7, fade: 0.25 },                // cell four
        { t0: 52.7, clip: "cover_crouch", yaw: yawTo(L, DOOR4), fade: 0.4 },
        { t0: 58.6, clip: "cower", fade: 0.1 },                                          // shot 4
        { t0: 59.6, clip: "cover_crouch", fade: 0.4 },
        { t0: 65.08, clip: "cower", fade: 0.1 },                                         // shot 5
        { t0: 65.5, clip: "walk", to: M, arrive: 67.6, fade: 0.4 },                      // he marches on you
        { t0: 67.6, clip: "idle_alert", yaw: yawTo(M, [11.6, 3.2]), fade: 0.35 },
        { t0: 69.9, clip: "stand_relaxed", fade: 0.8 },                                  // nothing to say
        { t0: 74.78, clip: "startle_back", fade: 0.1 },                                  // the corridor door booms
        { t0: 75.3, clip: "idle_alert", yaw: yawTo(M, [14.2, 0]), fade: 0.4 },
      ],
      upper: [
        { t0: 0.2, clip: "point", fade: 0.25 }, { t0: 2.0, clip: "talk", fade: 0.3 }, { t0: 3.8, clip: null, fade: 0.3 },
        { t0: 5.2, clip: "point", fade: 0.3 }, { t0: 7.0, clip: null, fade: 0.25 },
        { t0: 8.3, clip: "point", fade: 0.25 }, { t0: 10.6, clip: null, fade: 0.3 },
        { t0: 11.1, clip: "beckon", fade: 0.3 }, { t0: 14.6, clip: "point", fade: 0.3 }, { t0: 16.0, clip: null, fade: 0.3 },
        { t0: 17.1, clip: "talk", fade: 0.3 }, { t0: 19.6, clip: null, fade: 0.3 },
        { t0: 20.0, clip: "point", fade: 0.3 }, { t0: 21.8, clip: null, fade: 0.2 },
        { t0: 27.7, clip: "beckon", fade: 0.3 }, { t0: 29.2, clip: "point", fade: 0.3 }, { t0: 30.1, clip: null, fade: 0.25 },
        { t0: 35.4, clip: "hands_up", fade: 0.4 }, { t0: 38.3, clip: null, fade: 0.1 },
        { t0: 43.3, clip: "talk", fade: 0.3 }, { t0: 45.2, clip: "point", fade: 0.3 }, { t0: 46.8, clip: null, fade: 0.25 },
        { t0: 65.7, clip: "talk", fade: 0.25 }, { t0: 67.5, clip: "point", fade: 0.25 }, { t0: 69.85, clip: null, fade: 0.6 },
      ],
      layers: [{ mask: "head", segs: [{ t0: 72.7, clip: "shake_head", fade: 0.2 }, { t0: 73.9, clip: null, fade: 0.2 }] }],
      add: [...flinches([38.27, 41.87, 50.826, 58.593, 65.06]), { t0: 59.6, t1: 65, clip: "breath_hard" }],
      look: [
        look(0, 3.8, "dead1", 0.8), look(3.9, 7.2, "constable", 0.85), look(7.35, 8.2, "officer1", 0.9, 0.12), look(8.3, 10.6, "officer3", 0.85),
        look(10.9, 14.5, "you", 0.9), look(14.6, 16.0, "dead1", 0.8), look(17.0, 19.6, "officer2", 0.7), look(19.7, 27.5, "constable", 0.9, 0.2),
        look(27.6, 29.1, "you", 0.9), look(29.2, 30.1, "constable", 0.9), look(30.15, 34.6, WALL, 0.9, 0.2), look(34.9, 38.25, "you", 0.9),
        look(40.6, 41.85, "dead1", 0.8), look(43.2, 45.1, "you", 0.9), look(45.2, 46.8, "dead1", 0.8), look(46.9, 50.8, "dead3", 0.9),
        look(51.5, 58.5, DOOR4, 0.95, 0.12), look(59.6, 65.0, DOOR4, 0.9, 0.15), look(65.5, 67.4, "you", 0.95), look(67.5, 68.6, "dead4", 0.8),
        look(68.6, 71.3, "you", 0.95), look(71.4, 72.6, "dead4", 0.7), look(72.6, 74.7, "you", 0.8), look(74.78, 78, CORR, 0.9, 0.15), look(78, DUR, "constable", 0.8),
      ],
    },
    exprTracks: [{ t0: 0, t1: 3.8, expr: "shout" }, blink(3.8, 5.2, "grim", 2), { t0: 5.2, t1: 7.0, expr: "shout" }, blink(7.0, 8.3, "surprised", 2), { t0: 8.3, t1: 10.5, expr: "shout" },
      blink(10.5, 11.3, "grim", 2), { t0: 11.3, t1: 15.8, expr: "shout" }, blink(15.8, 17.1, "grim", 2), { t0: 17.1, t1: 19.4, expr: "shout" }, blink(19.4, 20, "grim", 2),
      { t0: 20, t1: 23.9, expr: "shout" }, blink(23.9, 27.6, "panic", 2), { t0: 27.6, t1: 30.1, expr: "shout" }, blink(30.1, 34.9, "surprised", 2), { t0: 34.9, t1: 38.25, expr: "shout" },
      blink(38.25, 43.2, "panic", 2), { t0: 43.2, t1: 46.8, expr: "shout" }, blink(46.8, 65.59, "panic", 2), { t0: 65.59, t1: 69.85, expr: "shout" }, blink(69.85, 74.78, "grim", 2),
      blink(74.78, DUR, "surprised", 2)],
  };
}

// ================================================================ THE BENCH: the constable and the two who take him
{
  const g = 19.45;                                   // dead2's claws close on his shoulders
  const down = g + 4.5;                              // both on the floor (z_drag_down + pulled_down, bite_living timings)
  // ---- constable
  actors.constable = {
    motion: {
      start: { pos: C0, yaw: yawTo(C0, [9.5, -0.3]) },
      segs: [
        { t0: 0, clip: "wait_shift" },
        { t0: 4.3, clip: "back_step", to: [12.12, -0.68], arrive: 4.9, fade: 0.3 },      // one of them twitches at him
        { t0: 4.9, clip: "wait_shift", fade: 0.4, offset: 0.4 },
        { t0: 7.4, clip: "startle_back", fade: 0.08 },                                   // the bite at the desk
        { t0: 8.0, clip: "walk", to: [11.75, -0.05], arrive: 9.3, fade: 0.3 },           // two steps toward the desk to help…
        { t0: 9.3, clip: "idle_alert", yaw: yawTo([11.75, -0.05], D1), fade: 0.4 },
        { t0: 10.6, clip: "back_step", to: C0, arrive: 11.8, fade: 0.35 },               // …and back to his post
        { t0: 11.8, clip: "wait_shift", yaw: yawTo(C0, [9.5, -0.3]), fade: 0.5, offset: 0.2 },
        { t0: 17.75, clip: "startle_back", yaw: yawTo(C0, SEAT2), fade: 0.1 },           // they are getting up
        { t0: 18.3, clip: "back_step", to: CG, arrive: 19.15, fade: 0.2 },
        { t0: 19.15, clip: "hold_off", yaw: yawC, fade: 0.25 },
        { t0: g + 0.15, clip: "forearm_bar", yaw: yawC, fade: 0.3 },
        { t0: g + 2.9, clip: "pulled_down", fade: 0.4 },
        { t0: down, clip: "pinned_bar", fade: 0.15 },
        { t0: 27.55, clip: "ground_push_off", fade: 0.25 },                              // he gets it off him for a moment
        { t0: 28.5, clip: "ground_kick_back", by: [0.36, -0.36], arrive: 30.4, fade: 0.3 }, // kicks, scrabbles back to the wall
        { t0: 30.4, clip: "ground_guard", fade: 0.35 },
        { t0: 32.3, clip: "pinned_bar", fade: 0.3 },                                     // it is on him again
        { t0: 42.2, clip: "ground_guard", fade: 0.4 },                                   // shot 2: one side free
        { t0: 44.0, clip: "ground_kick_back", by: [0.12, -0.12], arrive: 46.6, fade: 0.4 }, // kicking at the one on his legs
        { t0: 46.9, clip: "ground_guard", fade: 0.4 },
        { t0: 51.2, clip: "sit_wall", fade: 1.3 },                                       // both gone: he drags himself up against the wall
        { t0: 55.2, clip: "hug_knees", fade: 0.6 },                                      // cell four's goes past him at you: he makes himself small
        { t0: 59.3, clip: "sit_wall", fade: 0.8, offset: 0.3 },
        { t0: 62.7, clip: "hug_knees", fade: 0.5 },                                      // and the next one
        { t0: 65.7, clip: "sit_wall", fade: 0.9, offset: 0.6 },
      ],
      upper: [{ t0: 9.4, clip: "reach_forward", fade: 0.3 }, { t0: 10.5, clip: null, fade: 0.3 }, { t0: 18.0, clip: "hands_up", fade: 0.2 }, { t0: 19.1, clip: null, fade: 0.2 },
        { t0: 52.6, clip: "clutch_arm", fade: 0.6 }, { t0: 55.2, clip: null, fade: 0.5 }, { t0: 59.4, clip: "clutch_arm", fade: 0.6 }, { t0: 62.7, clip: null, fade: 0.5 },
        { t0: 65.9, clip: "clutch_arm", fade: 0.6 }, { t0: 77.9, clip: "point", fade: 0.35 }, { t0: 80.75, clip: "clutch_arm", fade: 0.3 }],
      add: [...flinches([38.27], false), ...flinches([41.87, 50.826, 58.593, 65.06]), { t0: 51.3, t1: DUR, clip: "breath_hard" }],
      look: [
        look(0, 2.6, "dead1", 0.8), look(2.7, 5.4, "dead2", 0.85), look(5.5, 7.3, "dead1", 0.8), look(7.4, 10.5, "officer1", 0.9, 0.12),
        look(10.6, 12.1, "dead3", 0.85), look(12.2, 14.6, "you", 0.85), look(14.7, 15.8, "dead2", 0.8), look(15.9, 17.6, "dead1", 0.9),
        look(17.7, g + 2.8, "dead2", 0.9, 0.1), look(46.9, 50.8, "dead3", 0.9), look(50.9, 51.45, "you", 0.8), look(51.5, 55.4, DOOR4, 0.95, 0.12),
        look(55.4, 58.6, "dead4", 0.95), look(58.8, 60.2, "you", 0.8), look(60.3, 62.6, DOOR4, 0.95, 0.12), look(62.6, 65.1, "dead5", 0.95),
        look(65.3, 74.6, "you", 0.8), look(74.75, 77.7, [14.4, 1.2, 0.3], 0.9, 0.15), look(77.8, DUR, "you", 0.9),
      ],
      reach: [{ t0: 78.2, t1: 80.6, limb: "handR", target: [14.6, 1.05, 0.5], fade: 0.4, fadeOut: 0.3, hand: "point" }],
    },
    exprTracks: [blink(0, 7.4, "grim", 3), blink(7.4, 9.3, "surprised", 3), blink(9.3, 17.7, "grim", 3), { t0: 17.7, t1: 19.3, expr: "shout" }, { t0: 19.3, t1: 51.2, expr: "panic" },
      blink(51.2, 78.0, "panic", 3), blink(78.0, DUR, "grim", 3)],
  };

  // ---- dead2 (the nearer seat): rises at 17.0, takes him by the shoulders, drags him down, astride him; thrown off at 27.8, back on at 32
  const flank = [12.55, -1.78];
  actors.dead2 = {
    motion: {
      start: { pos: SEAT2, yaw: S, y: 0.08 },
      segs: [
        { t0: 0, clip: "sit_chair" },
        { t0: 6.1, clip: "sit_chair", fade: 0.6, offset: 0.45 },
        { t0: 12.4, clip: "sit_chair", fade: 0.6, offset: 0.8 },
        { t0: 17.0, clip: "sit_chair_up", fade: 0.3, ramp: { to: 0, over: 0.9 } },
        { t0: 18.55, clip: "z_chase", to: { actor: "constable", gap: 0.86 }, arrive: g, fade: 0.35 },
        { t0: g, clip: "z_grab_front", to: { actor: "constable", gap: 0.8 }, fade: 0.14 },
        { t0: g + 0.6, clip: "z_clinch_bite", fade: 0.3 },
        { t0: g + 2.8, clip: "z_drag_down", fade: 0.5 },
        { t0: down, clip: "z_pin_bite", fade: 0.15 },
        { t0: 27.8, clip: "z_knockoff_crouch", to: flank, fade: 0.12 },                  // kicked off, onto its back beside him
        { t0: 29.0, clip: "z_getup_back", fade: 0.3 },
        { t0: 31.1, clip: "z_pounce_floor", to: { actor: "constable", gap: 0.62 }, fade: 0.25 },
        { t0: 32.0, clip: "z_crouch_over", fade: 0.55 },
        { t0: 40.6, clip: "z_idle", yaw: yawTo(flank, [9.3, 2.5]), fade: 1.2 },          // your footsteps: it comes up off him, round at you
      ],
      look: [look(0, 2.4, [10.7, 0.1, -1.0], 1, 0.6), look(2.5, 5.6, "constable", 0.9, 0.6), look(5.7, 7.3, [11.2, 0.2, -1.2], 1, 0.7), look(7.4, 9.6, "officer1", 0.8, 0.4),
        look(9.7, 11.1, [10.6, 0.1, -1.1], 1, 0.7), look(11.2, 13.0, "constable", 0.9, 0.5), look(13.1, 15.1, [11.3, 2.2, -2.5], 1, 0.8), look(15.2, 18.5, "constable", 0.9, 0.4),
        look(40.4, 41.9, "you", 1, 0.3)],
      hits: [[1.6, 1], [3.4, -1], [6.9, 1], [9.9, -1], [13.9, 1], [15.4, -1], [16.4, 1]].map(([t, s]) => ({ t, dir: [s, 0], strength: 0.4, side: 0.5 })),
    },
    exprTracks: [{ t0: 0, t1: 16.8, expr: "dead_snarl" }, { t0: 16.8, t1: 27.8, expr: "bite_open" }, { t0: 27.8, t1: 31, expr: "dead_snarl" }, { t0: 31, t1: 41.9, expr: "bite_open" }, { t0: 41.9, t1: DUR, expr: "dead_closed" }],
  };
  contacts.push({ kind: "bite", t0: g + 0.3, t1: g + 3.1, by: "dead2", on: "constable", point: "neck", hands: false, fade: 0.3, fadeOut: 0.7 });
  hold("dead2", "handL", "constable", "shoulderR", g + 0.32, g + 3.6, { offset: [0, 0.02, 0.03], hand: "claw", fade: 0.2, fadeOut: 0.5 });
  hold("dead2", "handR", "constable", "shoulderL", g + 0.32, g + 3.6, { offset: [0, 0.02, 0.03], hand: "claw", fade: 0.2, fadeOut: 0.5 });
  hold("constable", "handR", "dead2", "neck", g + 0.2, g + 3.35, { offset: [-0.09, 0, 0.02], strut: 0.6, hand: "fist", fade: 0.5, fadeOut: 0.6 });
  hold("constable", "handL", "dead2", "shoulderR", g + 0.35, g + 3.35, { offset: [0, -0.04, 0.03], strut: 0.72, hand: "flat", fadeOut: 0.6 });
  hold("dead2", "handL", "constable", "shoulderR", g + 4.2, 27.6, { offset: [0, 0.02, 0.03], hand: "claw", fade: 0.4, fadeOut: 0.15 });
  hold("dead2", "handR", "constable", "shoulderL", g + 4.2, 27.6, { offset: [0, 0.02, 0.03], hand: "claw", fade: 0.4, fadeOut: 0.15 });
  hold("constable", "handR", "dead2", "neck", g + 4.15, 27.45, { offset: [-0.09, 0, 0.02], hand: "fist", fade: 0.45, fadeOut: 0.15 });
  hold("constable", "handL", "dead2", "head", g + 4.15, 27.45, { hand: "flat", fade: 0.45, fadeOut: 0.15 });
  contacts.push({ kind: "strike", t: 27.84, by: "constable", limb: "handR", on: "dead2", point: "chest", lean: 0, lead: 0.25, hold: 0.1, strength: 1.1 });
  contacts.push({ kind: "strike", t: 27.84, by: "constable", limb: "handL", on: "dead2", point: "chest", lean: 0, lead: 0.25, hold: 0.1, strength: 0.2 });
  // back on him from the flank: the arms give out, the face comes down
  contacts.push({ kind: "bite", t0: 32.2, t1: 40.5, by: "dead2", on: "constable", point: "nearest", hands: false, crouch: 0, fade: 0.6, fadeOut: 0.4 });
  hold("dead2", "handL", "constable", "shoulderL", 32.3, 40.5, { hand: "claw", fade: 0.4, fadeOut: 0.4 });
  hold("constable", "handR", "dead2", "neck", 32.5, 40.6, { offset: [-0.09, 0, 0.02], hand: "fist", fade: 0.45, fadeOut: 0.4 });
  hold("constable", "handL", "dead2", "head", 32.5, 40.6, { hand: "flat", fade: 0.45, fadeOut: 0.4 });

  // ---- dead3 (the far seat): rises a beat later, comes round the bench end, goes down on his legs; turns on you at 46.7
  const feet = [11.9, -0.4];
  actors.dead3 = {
    motion: {
      start: { pos: SEAT3, yaw: S, y: 0.08 },
      segs: [
        { t0: 0, clip: "sit_chair", offset: 0.5 },
        { t0: 8.2, clip: "sit_chair", fade: 0.6, offset: 0.15 },
        { t0: 14.0, clip: "sit_chair", fade: 0.6, offset: 0.7 },
        { t0: 17.7, clip: "sit_chair_up", fade: 0.3, ramp: { to: 0, over: 0.9 } },
        { t0: 19.3, clip: "z_chase", to: [11.55, -0.78], arrive: 20.6, through: true, fade: 0.4 },
        { t0: 20.6, clip: "z_shamble", to: feet, arrive: 23.3, fade: 0.3 },
        { t0: 23.3, clip: "z_pounce_floor", to: { actor: "constable", gap: 1.15 }, fade: 0.15 },
        { t0: 24.2, clip: "z_floor_claw", fade: 0.3 },
        { t0: 28.7, clip: "z_drag_self", to: { actor: "constable", gap: 1.15 }, arrive: 30.8, fade: 0.4 }, // after him as he scrabbles back
        { t0: 30.8, clip: "z_floor_claw", fade: 0.4, offset: 0.4 },
        { t0: 47.3, clip: "z_getup_front", fade: 0.3 },                                  // turns from the constable…
        { t0: 49.55, clip: "z_chase", to: { actor: "you", gap: 2.1 }, arrive: 50.9, through: true, fade: 0.25 }, // …and comes at you
      ],
      look: [look(0, 1.1, [9.6, 2.3, -2.6], 1, 0.6), look(1.2, 3.0, "dead2", 0.7, 0.6), look(3.1, 6.7, [10.1, 0.1, -1.0], 1, 0.8), look(6.8, 9.4, "officer1", 0.9, 0.5),
        look(9.5, 11.4, [9.4, 0.2, -1.2], 1, 0.7), look(11.5, 13.5, "you", 0.8, 0.6), look(13.6, 17.6, "constable", 0.9, 0.5), look(41.95, 48.9, "you", 1, 0.25)],
      hits: [[2.4, -1], [5.1, 1], [8.4, -1], [10.7, 1], [12.6, -1], [16.0, 1], [17.2, -1]].map(([t, s]) => ({ t, dir: [s, 0], strength: 0.4, side: 0.5 })),
    },
    exprTracks: [{ t0: 0, t1: 17.5, expr: "dead_snarl" }, { t0: 17.5, t1: 41.9, expr: "bite_open" }, { t0: 41.9, t1: 48.9, expr: "dead_snarl" }, { t0: 48.9, t1: 50.85, expr: "bite_open" }, { t0: 50.85, t1: DUR, expr: "dead_closed" }],
  };
  contacts.push({ kind: "bite", t0: 24.3, t1: 28.6, by: "dead3", on: "constable", point: "nearest", hands: "nearest", crouch: 0, fade: 0.5, fadeOut: 0.3 });
  contacts.push({ kind: "bite", t0: 31.0, t1: 41.9, by: "dead3", on: "constable", point: "nearest", hands: "nearest", crouch: 0, fade: 0.5, fadeOut: 0.2 });
  contacts.push({ kind: "bite", t0: 43.0, t1: 46.7, by: "dead3", on: "constable", point: "nearest", hands: "nearest", crouch: 0, fade: 0.6, fadeOut: 0.3 });
  contacts.push({ kind: "fall", t: 41.9, actor: "dead2", cause: "shot", gun: "pistol", zone: "head", from: { actor: "you" }, topple: "back" });
  contacts.push({ kind: "fall", t: 50.856, actor: "dead3", cause: "shot", gun: "pistol", zone: "head", from: { actor: "you" }, topple: "front" });
}

// ================================================================ THE CELLS
{
  // ---- dead4: cell four. Unseen; the door shakes from 44.8, swings out at 51.47, she is on you in a few strides
  actors.dead4 = {
    motion: {
      start: { pos: [20.2, -2.28], yaw: N },
      segs: [
        { t0: 0, clip: "z_bang" },
        { t0: 51.55, clip: "z_chase", to: [19.95, -0.45], arrive: 52.5, through: true, fade: 0.2 },
        { t0: 52.5, clip: "z_chase", to: [14.55, 0.0], arrive: 55.75, through: true, fade: 0.2 },
        { t0: 55.75, clip: "z_chase", to: { actor: "you", gap: 1.95 }, arrive: 57.6, through: true, fade: 0.2 },
        { t0: 57.6, clip: "z_lunge_bite", to: { actor: "you", gap: 0.46 }, fade: 0.1 },
      ],
    },
    exprTracks: [{ t0: 0, t1: 51.5, expr: "dead_snarl" }, { t0: 51.5, t1: 58.62, expr: "bite_open" }, { t0: 58.62, t1: DUR, expr: "dead_closed" }],
  };
  contacts.push({ kind: "bite", t0: 58.2, t1: 58.62, by: "dead4", on: "you", point: "neck", hands: false, fade: 0.2, fadeOut: 0.05 });
  contacts.push({ kind: "fall", t: 58.623, actor: "dead4", cause: "shot", gun: "pistol", zone: "head", from: { actor: "you" }, topple: "back" });

  // ---- dead5: behind `cell_hatches`. Arms through the hatch the whole scene, at anyone who passes; bursts the door at 60.2
  const reachAt = [18, -2.1];                       // z_reach_through barrier 0.6 behind the door leaf (z -1.58)
  actors.dead5 = {
    motion: {
      start: { pos: reachAt, yaw: N },
      segs: [
        { t0: 0, clip: "z_reach_through" },
        { t0: 9.5, clip: "z_bang", fade: 0.4 }, { t0: 12.4, clip: "z_reach_through", fade: 0.4, offset: 0.3 },
        { t0: 21.0, clip: "z_bang", fade: 0.4 }, { t0: 24.2, clip: "z_reach_through", fade: 0.4, offset: 0.6 },
        { t0: 33.0, clip: "z_bang", fade: 0.4 }, { t0: 36.0, clip: "z_reach_through", fade: 0.4 },
        { t0: 44.0, clip: "z_bang", fade: 0.4 }, { t0: 47.0, clip: "z_reach_through", fade: 0.4, offset: 0.5 },
        { t0: 56.8, clip: "z_bang", fade: 0.3 },                                         // the shots drive it wild: it beats the door open
        { t0: 60.5, clip: "z_chase", to: [17.85, -0.35], arrive: 61.4, through: true, fade: 0.2 },
        { t0: 61.4, clip: "z_chase", to: [14.55, 0.02], arrive: 63.4, through: true, fade: 0.2 },
        { t0: 63.4, clip: "z_chase", to: { actor: "you", gap: 1.9 }, arrive: 65.12, through: true, fade: 0.2 },
      ],
      look: [look(50.9, 56.7, [15, 1.4, 0.3], 0.9, 0.3)],
    },
    exprTracks: [{ t0: 0, t1: 60.2, expr: "dead_snarl" }, { t0: 60.2, t1: 65.09, expr: "bite_open" }, { t0: 65.09, t1: DUR, expr: "dead_closed" }],
  };
  contacts.push({ kind: "fall", t: 65.09, actor: "dead5", cause: "shot", gun: "pistol", zone: "head", from: { actor: "you" }, topple: "front" });
}


const performance = {};
performance.camera = { fov: 50, shots: [{ t0: 0, t1: DUR, frame: { on: ["officer3", "dead2"], size: 7.7, from: 0, height: 2.2 }, follow: "still",
  cut: { room: ["dock", "booking", "cells"] }, city: "keep" }] };
performance.actors = actors;
performance.contacts = contacts.sort((a, b) => (a.t ?? a.t0) - (b.t ?? b.t0));
// where the heads are when the rounds leave (the aim tracks follow the bodies; these drive tracer + recoil)
const T = [[6.6, 1.36, -0.05], [13.3, 0.95, -1.2], [10.9, 1.36, 1.6], [11.2, 1.36, 2.3], [12.3, 1.36, 1.2]];
performance.shots = SHOT.map((t, i) => ({ t, actor: "you", target: T[i] }));

export function applyCustodyPerformance(scene) {
  if (scene.compiled.episode !== "H3-E902" || scene.compiled.scene !== 1 || scene.duration !== DUR ||
      Object.keys(actors).some(id => !scene.actors[id])) throw new Error("Review E902 recording or cast before restaging");
  // Retain millisecond precision of the authored tracks without rounding speech or visemes.
  Object.assign(scene, JSON.parse(JSON.stringify(performance, (_, v) => typeof v === "number" ? r3(v) : v)));
  scene.compiled.hand = "custody-performance.mjs";
  scene.todo = scene.todo.map(td => td.kind === "fight" ? { ...td, draft: false, done_by: scene.compiled.hand } : td);
}
