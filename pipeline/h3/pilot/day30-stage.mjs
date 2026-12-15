// Day 30 blocking study. The pane and car park establish screen direction, not an Atlas venue.
const box = (id, pos, size, color) => ({ id, type: "wall_box", pos, size, color });
function windowStudy() {
  const posts = [-6, -2, 2, 6].map((x, i) => box("post" + i, [x, 1.65, 0], [0.12, 3.3, 0.15], "#304557"));
  const stalls = Array.from({ length: 8 }, (_, i) => box("line" + i, [-10.5 + i * 3, 0.005, 7], [0.085, 0.008, 5], "#d5be8a"));
  return {
    name: "Bayfront | window study",
    look: { mode: "film", lightingV2: false, exposure: 1.12, vignette: 0.26 },
    background: "#c8d7de",
    fog: { color: "#a9b9c6", density: 0.057 },
    textures: {
      concrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 },
      inside: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 },
    },
    lights: [
      { type: "hemisphere", sky: "#d1e5ff", ground: "#827163", intensity: 1.0 },
      {
        id: "sun",
        type: "directional",
        color: "#ffdda5",
        intensity: 2.1,
        pos: [-7, 8, 10],
        target: [0, 1, 3],
        castShadow: true,
        shadowSize: 2048,
        bounds: [-14, 14, 12, -12],
        far: 42,
      },
      { id: "fill", type: "directional", color: "#a6d4ff", intensity: 0.9, pos: [6, 6, -6], target: [0, 1, 1] },
    ],
    prefabs: [
      { type: "floor_plane", pos: [0, 0, 6], size: [60, 46], tex: "concrete", repeat: [16, 14], color: "#79828b" },
      { ...box("rear", [0, 1.8, -5], [16, 3.6, 0.2], "#91a8ad"), tex: "inside", repeat: [6, 1] },
      box("tile", [0, 1.05, -4.88], [15.8, 0.3, 0.03], "#13677b"),
      box("roof", [0, 3.41, -2.43], [16.1, 0.18, 4.94], "#d7d6cc"),
      box("sill", [0, 0.26, 0], [12.2, 0.52, 0.21], "#436471"),
      box("head", [0, 3.04, 0], [12.2, 0.51, 0.21], "#466171"),
      box("rail", [0, 0.56, 0], [12.2, 0.07, 0.24], "#b8c7cb"),
      box("perimeter", [0, 0.76, 18.5], [50, 1.52, 0.45], "#717f87"),
      ...posts,
      ...stalls,
      ...[-9, 0, 10].flatMap((x, i) => [
        box("lamp" + i, [x, 2.6, 16], [0.1, 5.2, 0.1], "#3d5059"),
        box("canopy" + i, [x, 5.27, 16], [1.72, 0.14, 0.44], "#34464f"),
        box("light" + i, [x, 5.18, 16], [1.57, 0.04, 0.38], "#ebebe4"),
      ]),
      ...Array.from({ length: 12 }, (_, i) =>
        Array.from({ length: Math.floor((4 + ((i * 7) % 9)) / 2) }, (_, j) =>
          box("band" + i + "_" + j, [i * 4 - 23, 1.65 + j, 20.48 + (i % 3)], [3.34, 0.37, 0.03], "#3d5564"),
        ),
      ).flat(),
      ...Array.from({ length: 12 }, (_, i) =>
        box("skyline" + i, [i * 4 - 23, 1, 22 + (i % 3)], [3.8, 4 + ((i * 7) % 9), 3], "#78868b"),
      ),
    ],
  };
}

function people(t, duration) {
  const cast = {
    evan: {
      height: 1.02,
      shirt: "#254569",
      vest: "#1c3046",
      helmet: "#23364b",
      trousers: "#1b2e43",
      shoes: "#22262b",
      expr: "focused",
    },
    stranger: {
      height: 0.99,
      beanie: "#e9201d",
      capThumbprints: "#fffef2",
      jacket: "#54746a",
      trousers: "#363741",
      shoes: "#483829",
      expr: "grim",
    },
  };
  const actors = {
    evan: {
      motion: {
        start: { pos: [-1.7, -3.4], yaw: 0.45 },
        segs: [
          { t0: 0, clip: "walk", to: [-0.55, -1.02], arrive: 2.15 },
          { t0: 2.15, clip: "idle_alert", face: [1.65, 4], fade: 0.28 },
          { t0: t.doubt + 1, clip: "walk", to: [0.35, -0.92], arrive: t.doubt + 2, fade: 0.28 },
          { t0: t.doubt + 2, clip: "idle_alert", face: [1.65, 4], fade: 0.3 },
          { t0: t.rush + 0.7, clip: "jog", to: [-2.45, -3.85], arrive: t.rush + 2.65, fade: 0.24 },
          { t0: t.rush + 2.65, clip: "idle_alert", face: [0, 4], fade: 0.24 },
        ],
        layers: [
          {
            mask: "armL",
            segs: [
              { t0: 0, clip: null },
              { t0: t.click - 0.32, clip: "hold_radio_l", fade: 0.35 },
              { t0: t.call - 0.4, clip: "present_radio_l", fade: 0.38 },
              { t0: t.turn + 0.2, clip: "hold_radio_l", fade: 0.36 },
            ],
          },
        ],
        upper: [
          { t0: 2.5, clip: "look_far", fade: 0.35 },
          { t0: t.prints + 0.3, clip: null, fade: 0.32 },
          { t0: t.click + 0.48, clip: "beckon", fade: 0.25 },
          { t0: t.turn + 0.4, clip: null, fade: 0.28 },
        ],
      },
      exprTracks: [
        { t0: 0, t1: t.call, kind: "blink_or", expr: "focused", blinkSeed: 7 },
        { t0: t.call, t1: t.turn, expr: "shout" },
        { t0: t.turn, t1: duration, expr: "panic" },
      ],
    },
    stranger: {
      motion: {
        start: { pos: [1.65, 4], yaw: 0.06 },
        segs: [
          { t0: 0, clip: "idle_alert" },
          { t0: t.turn + 0.4, clip: "jog", to: [8.8, 6], arrive: t.glass - 0.85, fade: 0.3 },
          { t0: t.glass - 0.85, clip: "idle_alert", face: [11, 6], fade: 0.32 },
        ],
      },
    },
  };
  for (let i = 0; i < 15; i++) {
    const id = "dead" + i,
      row = Math.floor(i / 5),
      col = i % 5;
    const x = (col - 2) * 1.39 + 0.41 * row + 0.24 * Math.sin(i * 17),
      z = 8.4 + row * 1.55 + 0.36 * Math.sin(i * 8);
    const turn = t.turn + 0.09 * col + row * 0.25,
      run = t.rush - 0.12 + row * 0.24 + 0.1 * Math.abs(col - 2);
    cast[id] = {
      zombie: true,
      height: 0.93 + ((i * 3) % 7) * 0.02,
      expr: "dead_snarl",
      shirt: ["#736559", "#42596a", "#817f56", "#765252"][i % 4],
      trousers: "#333741",
      shoes: "#382f2e",
      ...(i % 3 ? { hair: "messy_zombie", hairColor: "#332c28" } : {}),
    };
    actors[id] = {
      motion: {
        start: { pos: [x + 1.95, z], yaw: -1.58 },
        segs: [
          { t0: 0, clip: "z_idle", offset: i * 0.31 },
          { t0: t.wait - 0.55 + row * 0.18, clip: "z_shamble", to: [x, z - 0.7], arrive: turn, fade: 0.3 },
          { t0: turn, clip: "z_idle", offset: i * 0.34, face: [0, -1], fade: 0.28 },
          {
            t0: run,
            clip: "z_run",
            offset: (i % 4) * 0.16,
            to: [(col - 2) * 0.77 + row * 0.1, 0.47 + row * 1.16],
            arrive: t.glass - 0.36 + row * 0.32 + 0.12 * Math.abs(col - 2),
            fade: 0.24,
          },
          { t0: t.glass - 0.36 + row * 0.32 + 0.12 * Math.abs(col - 2), clip: "z_idle", face: [0, -1], fade: 0.22 },
        ],
      },
    };
  }
  return { cast: { rig: "d", actors: cast }, actors };
}

function coverage(t, end) {
  const shots = [];
  function cut(t1, pos0, look0, fov, pos1 = pos0, look1 = look0) {
    shots.push({ t0: shots.at(-1)?.t1 ?? 0, t1, pos0, look0, fov, pos1, look1, ease: "smoothstep" });
  }
  cut(2.55, [1.1, 1.65, -4.4], [-0.45, 1.27, 0.8], 45, [0.83, 1.66, -3.8]);
  cut(t.prints, [-0.12, 1.65, 1.58], [-0.55, 1.41, -1], 35, [-0.05, 1.65, 1.29]);
  cut(t.prints + 2.25, [1.38, 1.73, 2.5], [1.65, 1.61, 4], 29, [1.58, 1.7, 2.88]);
  shots.at(-1).beat = "thumbprints";
  cut(t.doubt, [-0.65, 1.73, -3.35], [1.27, 1.39, 4], 38, [-0.37, 1.71, -3.15]);
  cut(t.doubt + 2.45, [1.12, 1.6, 1.47], [-0.55, 1.47, -1], 34, [1.56, 1.67, 1.1], [0.35, 1.5, -0.92]);
  cut(t.wait, [0.66, 1.4, 1.63], [1.62, 1.38, 4], 34, [1.14, 1.42, 1.74]);
  cut(t.click, [-0.5, 2.16, 0.6], [0.98, 1.27, 7], 41, [-0.4, 2.06, 0.75]);
  cut(t.turn, [1.28, 1.54, 1.44], [0.35, 1.43, -0.92], 34, [1.05, 1.59, 1.15]);
  cut(t.rush, [0.45, 1.63, 1.5], [0.87, 1.38, 7.9], 39, [0.46, 1.56, 2.2]);
  cut(t.rush + 1.36, [-1.23, 1.15, 2.55], [0, 1.22, 7.1], 35, [-1.17, 1.24, 1.98], [0, 1.27, 5]);
  cut(t.glass - 0.62, [1.94, 1.75, -3.9], [-0.35, 1.18, 0.5], 52, [2.1, 1.57, -4.18]);
  cut(end, [0.26, 1.21, -2.46], [0, 1.38, 0.35], 43, [0.23, 1.14, -2.86]);
  const leads = [
    "evan",
    "evan",
    "stranger",
    "stranger",
    "evan",
    "stranger",
    "stranger",
    "evan",
    "dead2",
    "dead2",
    "dead2",
    "dead2",
  ];
  shots.forEach((shot, i) => {
    shot.subjects = [leads[i]];
  });
  return { fov: 40, shots };
}

export function day30Stage(clock, t) {
  const { duration, speech } = clock;
  const { cast, actors } = people(t, duration);
  const vehicles = [
    [-5.2, 5.7],
    [8.1, 10.4],
    [-6.3, 12.4],
    [2.3, 15.2],
  ].map(([x, z], i) => ({
    id: "parked" + i,
    type: "car",
    color: ["#4e666e", "#9a744a", "#4a5458", "#687788"][i],
    path: [
      { t: 0, pos: [x, z], yaw: 0.12 * i },
      { t: duration, pos: [x, z], yaw: 0.12 * i },
    ],
  }));
  const scene = {
    title: "Bayfront | Day 30",
    duration,
    capsuleRadius: 0.2,
    audio: { narration: "narration.wav", fx: "sound.wav" },
    ambience: false,
    bgm: false,
    actors,
    vehicles,
    items: [
      {
        id: "radio",
        params: { variant: "handset" },
        attach: [
          { t: 0, mode: "stow", actor: "evan", mount: "belt_l" },
          { t: t.click - 0.3, mode: "hand", actor: "evan", hand: "L", grip: "grip_r", blend: 0.3 },
        ],
      },
    ],
    speech: speech.map((s) => ({ ...s, acting: false, manner: "shouts" })),
    camera: coverage(t, duration),
    shots: [],
    contacts: [],
    fx: [
      {
        kind: "glass",
        at: [0, 1.69, 0],
        w: 3.88,
        h: 2.18,
        yaw: 0,
        t: t.glass,
        crackAt: t.glass - 0.4,
        hit: [-0.08, -0.16],
        from: [0, 2.2],
        power: 1.15,
      },
    ],
  };
  return { scene, cast, world: windowStudy() };
}

export function day30Times(clock) {
  const times = Object.fromEntries(clock.beats.map((b) => [b.id, b.t0]));
  const minimum = { promise: 2.8, prints: 3.4, doubt: 2.8, wait: 2, click: 1, call: 0.65, turn: 1.8, rush: 3, glass: 1.2 };
  for (const beat of clock.beats) {
    if (beat.t1 - beat.t0 < minimum[beat.id]) throw new Error("Too short for day 30 blocking: " + beat.id);
  }
  return times;
}
