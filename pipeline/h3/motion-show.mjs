// Writes the H3 % SHOW & Animated Screens demo stage `episodes/_h3_show_test/`:
//   - 3D `screen_wall` (city dispatch center + CCTV feeds that go grey one by one)
//   - 3D `display_screen` (floorplan monitor on side wall) + `booking_desk` live monitors
//   - City Kit v2 `phone.tablet` in actor's hand with live `radar` screen via `attachItemScreen`
//   - 2D HUD motion graphics cycling `route` (card), `floorplan` (split), `cctv_grid` (card), `compare` (full cutaway)
//
//   node pipeline/h3/motion-show.mjs
//   node pipeline/h3/build.mjs episodes/_h3_show_test
//   node pipeline/h3/snapshot.mjs episodes/_h3_show_test --at "2.5,4.2,9.5,15.5,21.0"
//   node pipeline/h3/fx-seek-check.mjs episodes/_h3_show_test --at 4.2 --others "9.5,21.0"
import fs from "node:fs";
import path from "node:path";
import { ROOT, ensureDir, readJson, writeJson } from "../lib/common.mjs";

const OUT = path.join(ROOT, "episodes", "_h3_show_test");
const DURATION = 24;

// Pull compact Bellhaven arterial roads from atlas streets if available
function sampleBelRoads() {
  const p = path.join(ROOT, "channel", "atlas", "build", "streets", "BEL.json");
  if (!fs.existsSync(p)) {
    return [
      { cls: "freeway", pts: [[0.1, 0.25], [0.45, 0.42], [0.9, 0.58]] },
      { cls: "arterial", pts: [[0.2, 0.78], [0.45, 0.42], [0.78, 0.18]] },
      { cls: "arterial", pts: [[0.14, 0.52], [0.84, 0.48]] },
    ];
  }
  const st = readJson(p);
  const main = (st.roads || []).filter((r) => !r.closed && (r.cls === "freeway" || r.cls === "arterial") && r.line?.length > 1);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const r of main) for (const [x, y] of r.line) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  const span = Math.max(2, maxX - minX, maxY - minY);
  const cx = (minX + maxX) * 0.5, cy = (minY + maxY) * 0.5;
  const proj = ([x, y]) => [+(0.5 + ((x - cx) / span) * 0.84).toFixed(3), +(0.5 + ((y - cy) / span) * 0.84).toFixed(3)];
  const step = Math.max(1, Math.floor(main.length / 50));
  const out = [];
  for (let i = 0; i < main.length; i++) {
    if (main[i].cls !== "freeway" && i % step !== 0) continue;
    const line = main[i].line;
    const pts = [];
    for (let k = 0; k < 8; k++) pts.push(proj(line[Math.round((k / 7) * (line.length - 1))]));
    out.push({ cls: main[i].cls, pts });
  }
  return out;
}

const belRoads = sampleBelRoads();

const cast = {
  rig: "d",
  actors: {
    you: {
      height: 1.0,
      overalls: "#22304a",
      vest: "#1a2026",
      hair: "crop",
      hairColor: "#231e1b",
      expr: "focused",
      items: [
        {
          id: "phone",
          hand: "L",
          params: { variant: "tablet", state: "on" },
          screen: {
            mode: "radar",
            title: "SECTOR PING",
            center: "HQ",
            groups: [
              { n: 14, label: "DEAD", color: "bad", dir: "in", at: 0 },
              { n: 4, label: "VANS", color: "info", dir: "orbit", at: 0 },
            ],
          },
        },
      ],
    },
    teo: {
      height: 0.98,
      coat: "#5a4030",
      trousers: "#2a2d33",
      hair: "curly_bun",
      hairColor: "#231e1b",
      expr: "grim",
    },
  },
};

const routeMapMain = {
  mode: "route",
  title: "BELLHAVEN VAN TRACKER",
  map: {
    roads: belRoads,
    landmarks: [
      { at: [0.46, 0.45], label: "PRECINCT" },
      { at: [0.68, 0.34], label: "BAY BRIDGE" },
      { at: [0.28, 0.64], label: "HOSPITAL" },
    ],
  },
  dots: [
    { id: "U-9", label: "U-9", at: [0.62, 0.37], color: "blue", offAt: 3.2 },
    { id: "U-2", path: [[0.24, 0.32], [0.48, 0.44], [0.72, 0.56]], color: "blue", speed: 0.04 },
    { id: "U-5", path: [[0.76, 0.24], [0.54, 0.48], [0.32, 0.72]], color: "blue", speed: 0.035 },
  ],
  rings: [{ at: [0.62, 0.37], r: 22, label: "SIGNAL LOST", color: "bad", atT: 3.2 }],
  footer: "U-9 TRACKER LOST · 2 ACTIVE",
};

const world = {
  name: "H3 % SHOW & Animated Screens Showcase",
  background: "#11181c",
  fog: { color: "#11181c", density: 0.012 },
  wallCap: "#12161a",
  textures: {
    wallCorridor: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 },
    floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 3, repeatY: 3 },
    woodPanel: { file: "common/wood_panel.jpg", repeatX: 1, repeatY: 1 },
  },
  rooms: { control: { box: [[-5, 0, -4], [5, 3, 4]] } },
  lights: [
    { type: "hemisphere", sky: "#a9c4c8", ground: "#343f44", intensity: 0.85 },
    { id: "keyDir", type: "directional", color: "#e8f2f2", intensity: 1.0, pos: [-1.5, 9, 8], target: [0, 0, 0], castShadow: true, shadowSize: 2048, bounds: [-6, 6, 5, -5], far: 35 },
    { type: "point", color: "#dff0ee", intensity: 1.4, distance: 10, decay: 1.5, pos: [0, 2.7, 0] },
  ],
  prefabs: [
    { id: "floor", type: "floor_plane", pos: [0, 0, 0], size: [12, 10], tex: "floorConcrete", repeat: [4, 3] },
    { id: "ground_out", type: "floor_plane", pos: [0, -0.03, 0], size: [60, 60], color: "#2a3033" },
    { id: "wall_back", type: "wall_box", pos: [0, 1.5, -4.1], size: [10.2, 3, 0.2], tex: "wallCorridor", repeat: [3, 1], collider: "solid" },
    { id: "wall_front", type: "wall_box", pos: [0, 1.5, 4.1], size: [10.2, 3, 0.2], tex: "wallCorridor", repeat: [3, 1], collider: "solid" },
    { id: "wall_left", type: "wall_box", pos: [-5.1, 1.5, 0], size: [0.2, 3, 8], tex: "wallCorridor", repeat: [3, 1], collider: "solid" },
    { id: "wall_right", type: "wall_box", pos: [5.1, 1.5, 0], size: [0.2, 3, 8], tex: "wallCorridor", repeat: [3, 1], collider: "solid" },
    { id: "ceil", type: "ceiling_plane", pos: [0, 3, 0], size: [10, 8], color: "#4f5a5e" },
    { id: "screen_wall", type: "screen_wall", cut: "mount", pos: [-0.8, 1.68, -3.98], rotY: 0, width: 4.4, height: 1.85, cols: 5, rows: 3, main: routeMapMain, camOffAt: [null, 14.0, 15.2, 16.4] },
    {
      id: "side_board",
      type: "display_screen",
      cut: "mount",
      pos: [3.4, 1.65, -3.96],
      rotY: 0,
      size: [1.6, 1.0],
      show: {
        mode: "floorplan",
        theme: "blueprint",
        title: "STATION FLOORPLAN",
        zones: [
          { id: "dock", label: "VAN DOCK", rect: [0.05, 0.15, 0.32, 0.85], state: "contested" },
          { id: "booking", label: "CONTROL", rect: [0.34, 0.15, 0.68, 0.85], state: "held" },
          { id: "cells", label: "CELLS", rect: [0.7, 0.15, 0.95, 0.85], state: "lost" },
        ],
        doors: [
          { id: "d1", label: "SHUTTER", at: [0.05, 0.5], dir: "v", state: "closed" },
          { id: "d2", label: "CELL GATE", at: [0.7, 0.5], dir: "v", state: "barricaded" },
        ],
        arrows: [{ from: [0.5, 0.5], to: [0.1, 0.5], color: "warn", t0: 1.0 }],
      },
    },
    { id: "radio_desk", type: "booking_desk", pos: [0, 0, -1.6], tex: "woodPanel", screens: [routeMapMain, { mode: "terminal", title: "RADIO CH-4", lines: ["U-9 NO RESPONSE", "BRIDGE CLOSED", "REROUTE VIA WEST"] }] },
    { id: "teo_seat", type: "chair", pos: [0.2, 0, -0.6], yaw: Math.PI },
  ],
};

const scene = {
  title: "H3 % SHOW & Animated Screens Showcase",
  duration: DURATION,
  primaryShooter: "you",
  capsuleRadius: 0.21,
  audio: {},
  overlays: {
    situationBars: [{ t: 0.4, end: 5.0, label: "DAY 0 · 23:20 · THE CONTROL ROOM" }],
    shows: [
      { ...routeMapMain, layout: "card", t0: 0.6, t1: 6.5 },
      {
        mode: "floorplan",
        theme: "blueprint",
        layout: "split",
        t0: 6.8,
        t1: 12.5,
        title: "EVACUATION ROUTE · PRECINCT",
        zones: [
          { id: "dock", label: "VAN DOCK", rect: [0.06, 0.18, 0.34, 0.82], state: "contested" },
          { id: "control", label: "CONTROL", rect: [0.36, 0.18, 0.66, 0.82], state: "held" },
          { id: "cells", label: "CELL BLOCK", rect: [0.68, 0.18, 0.94, 0.82], state: "lost" },
        ],
        doors: [
          { id: "shutter", label: "SHUTTER", at: [0.06, 0.5], dir: "v", state: "closed" },
          { id: "cell_gate", label: "BARRICADE", at: [0.68, 0.5], dir: "v", state: "barricaded" },
        ],
        actors: [
          { id: "you", label: "YOU", at: [0.46, 0.55] },
          { id: "teo", label: "TEO", at: [0.54, 0.42] },
          { id: "z1", at: [0.80, 0.45], zombie: true },
          { id: "z2", at: [0.84, 0.62], zombie: true },
        ],
        arrows: [{ from: [0.46, 0.55], to: [0.08, 0.5], color: "good", t0: 0.6 }],
        footer: "EXIT THROUGH VAN DOCK SHUTTER",
      },
      {
        mode: "cctv_grid",
        layout: "card",
        t0: 12.8,
        t1: 17.5,
        title: "PERIMETER CAMERAS",
        feeds: [
          { id: "CAM-01", label: "BRIDGE", status: "ok", alertAt: 13.5 },
          { id: "CAM-02", label: "GATE N", status: "ok", offAt: 14.2 },
          { id: "CAM-03", label: "YARD", status: "ok", offAt: 15.1 },
          { id: "CAM-04", label: "ALLEY", status: "ok", offAt: 16.0 },
        ],
        footer: "CAMERAS GOING DARK",
      },
      {
        mode: "compare",
        layout: "full",
        t0: 17.8,
        t1: 23.5,
        title: "ESCAPE PLAN · ROUTE CHOICE",
        left: { title: "BAY BRIDGE", tone: "bad", lines: ["Gridlocked traffic", "U-9 lost near span", "Exposed to open street"] },
        right: { title: "SHORE CAUSEWAY", tone: "good", lines: ["Clear arterial access", "4.9 km to Hospital", "Low zombie density"] },
        rightAt: 0.7,
        pick: "right",
        pickAt: 2.4,
        footer: "TAKE SHORE CAUSEWAY",
      },
    ],
  },
  camera: {
    fov: 50,
    shots: [
      { t0: 0, t1: 12.6, frame: { ots: ["you", "teo"], size: "medium" }, follow: "still", cut: { room: ["control"] }, subjects: ["you", "teo"] },
      { t0: 12.6, t1: 24, frame: { on: ["you", "teo"], size: "wide", from: 0 }, follow: "still", cut: { room: ["control"] }, subjects: ["you", "teo"] },
    ],
  },
  actors: {
    you: {
      motion: {
        start: { pos: [-1.4, 0.2], yaw: 2.3 },
        segs: [{ t0: 0, clip: "idle_alert" }],
        upper: [{ t0: 0, clip: "talk" }],
      },
      exprTracks: [{ t0: 0, t1: DURATION, kind: "blink_or", expr: "focused", blinkSeed: 1 }],
    },
    teo: {
      motion: {
        start: { pos: [0.2, -0.6], yaw: Math.PI },
        segs: [{ t0: 0, clip: "sit_chair" }],
        upper: [{ t0: 0.5, clip: "reach_forward" }],
      },
      exprTracks: [{ t0: 0, t1: DURATION, kind: "blink_or", expr: "grim", blinkSeed: 2 }],
    },
  },
};

ensureDir(OUT);
ensureDir(path.join(OUT, "audio"));
writeJson(path.join(OUT, "cast.json"), cast);
writeJson(path.join(OUT, "world.json"), world);
writeJson(path.join(OUT, "scene.json"), scene);
console.log(`[SHOW TEST] Wrote ${OUT} (${DURATION}s)`);
