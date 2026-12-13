// Writes & probes the H3 Wave 7 survival life kit test stage `episodes/_h3_wave7_survival/`:
// Demonstrates ALL rows 50–58 sequentially on an indoor apartment survival stage:
//   00:00–00:09  Row 50 (search furniture): open_drawer_high (cab1 drawer_1 by hand), open_fridge (fridge1 door by hand), search_shelf (take can1)
//   00:09–00:16  Row 51 (search things):    stuff_bag (stow can1 -> bag1 fill rises), put bag1, rummage_bag, take can2 + read_label
//   00:16–00:27  Row 52 (fortify):          hold_board (plank1 two-hand IK grip2), draw hammer1 from belt, hammer_nail + hammer_nail_high (board_up nails), peek_gap
//   00:27–00:32  Row 53 (chains & ties):    draw chain1, chain_handles on front door, put chain1 onto door handle
//   00:32–00:40  Row 54 (food & fire):      light_lantern (flame fx + light), put lantern1 on table1, eat_can (can2 + spoon1), drink_bottle (bottle1)
//   00:40–00:49  Row 55 (rest & watch):     tally_wall (at wall tally decal), look_out_window, walk to watch chair, keep_watch_sit
//   00:49–00:54  Row 56 (care & tools):     read_map_table (over table1), bandage_self (bandage1)
//   00:54–00:61  Row 57 (fine hands):       sit_chair at pc1 desk -> type_keyboard + mouse_click + additive hand_tremble -> radio_talk (speech)
//   00:61–00:70  Row 58 (restraint+getup):  stranger sit_wall_up -> zip_tie_wrists + zip_tied (pair, exact gap) -> bound_stand -> bound_walk -> bound_sit
//
//   node pipeline/h3/motion-wave7-survival.mjs [--probe]
//   node pipeline/h3/validate.mjs episodes/_h3_wave7_survival
//   node pipeline/h3/motion-check.mjs episodes/_h3_wave7_survival
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir, writeJson } from "../lib/common.mjs";
import { validateH3Episode } from "./validate.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const KIT_DIR = path.join(ROOT, "channel", "atlas", "kit");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);

const OUT = path.join(ROOT, "episodes", "_h3_wave7_survival");
const DURATION = 79.0;
const RIG = "d";
const DD_SCALE = 1.0379; // Rig D world scale (dimsForRig("d").scale)
const ZT_GAP_M = 0.85 * DD_SCALE; // zip_tie_wrists / zip_tied pair spacing (~0.882 m)

export const ROW_TIMESTAMPS = [
  { row: 50, name: "search furniture", t0: 0.0, t1: 9.0, mmss: "00:00–00:09", clips: ["open_drawer_high", "open_fridge", "search_shelf"] },
  { row: 51, name: "search things", t0: 9.0, t1: 16.0, mmss: "00:09–00:16", clips: ["stuff_bag", "rummage_bag", "read_label"] },
  { row: 52, name: "fortify", t0: 16.0, t1: 28.0, mmss: "00:16-00:28", clips: ["hold_board", "hammer_nail", "hammer_nail_high", "peek_gap"] },
  { row: 53, name: "chains & ties", t0: 28.0, t1: 35.0, mmss: "00:28-00:35", clips: ["chain_handles"] },
  { row: 54, name: "food & fire", t0: 35.0, t1: 45.0, mmss: "00:35-00:45", clips: ["light_lantern", "eat_can", "drink_bottle"] },
  { row: 55, name: "rest & watch", t0: 45.0, t1: 56.0, mmss: "00:45-00:56", clips: ["tally_wall", "look_out_window", "keep_watch_sit"] },
  { row: 56, name: "care & tools", t0: 56.0, t1: 61.5, mmss: "00:56-01:01", clips: ["read_map_table", "bandage_self"] },
  { row: 57, name: "fine hands", t0: 61.5, t1: 69.0, mmss: "01:01-01:09", clips: ["type_keyboard", "mouse_click", "hand_tremble", "radio_talk"] },
  { row: 58, name: "restraint + get-ups", t0: 69.0, t1: 79.0, mmss: "01:09-01:19", clips: ["sit_wall_up", "zip_tie_wrists", "zip_tied", "bound_stand", "bound_walk", "bound_sit"] },
];

const cast = {
  actors: {
    you: {
      height: 1.0,
      expr: "focused",
      jacket: "#2c4654",
      trousers: "#232830",
      shoes: "#1e1e1e",
      hair: "crop",
      hairColor: "#1d1815",
    },
    stranger: {
      height: 1.0,
      expr: "grim",
      hoodie: "#5c4a3e",
      trousers: "#252930",
      shoes: "#1f1d1c",
      hair: "shaggy",
      hairColor: "#332820",
    },
  },
};

const placedItems = [
  { id: "cab1", kit: { id: "furniture", variant: "filing_cabinet" }, pos: [-4.8, 0, -1.9], rotY: 0 },
  { id: "fridge1", kit: { id: "appliances", variant: "fridge" }, pos: [-3.55, 0, -1.9], rotY: 0 },
  { id: "shelf1", kit: { id: "furniture", variant: "shop_shelf" }, pos: [-2.2, 0, -1.9], rotY: 0 },
  { id: "table1", kit: { id: "furniture", variant: "table" }, pos: [2.0, 0, 0.85], rotY: 0 },
  { id: "chair_watch", kit: { id: "furniture", variant: "chair" }, pos: [3.2, 0, -0.35], rotY: 0 },
  {
    id: "desk1",
    kit: { id: "furniture", variant: "desk" },
    pos: [4.4, 0, -1.85],
    rotY: 0,
  },
  {
    id: "pc1",
    kit: { id: "workstation", variant: "desktop_pc" },
    pos: [4.4, 0.75, -1.85],
    rotY: 0,
    collider: false,
    screen: {
      preset: "alert",
      title: "EMERGENCY NET",
      lines: ["CHANNEL 09 ACTIVE", "BRIDGE CLOSED", "STAY INDOORS"],
    },
  },
  { id: "chair_desk", kit: { id: "furniture", variant: "office_chair" }, pos: [4.4, 0, -1.13], rotY: Math.PI },
  { id: "chair_bound", kit: { id: "furniture", variant: "chair" }, pos: [5.5, 0, 1.8], rotY: -Math.PI / 2 },
];

const items = [
  { id: "can1", kit: { id: "food_can", variant: "can", params: { state: "closed" } }, at: { place: "shelf1", slot: 3 } },
  { id: "can2", kit: { id: "food_can", variant: "can", params: { state: "closed" } }, at: { world: [-1.45, 0, -0.75, 0] } },
  { id: "bag1", kit: { id: "bag", variant: "duffel", params: { state: "empty", fill: 0 } }, at: { actor: "you", hand: "L" } },
  { id: "plank1", kit: { id: "plank", variant: "plank" }, at: { world: [-0.85, 0, -1.85, 0] } },
  { id: "hammer1", kit: { id: "hammer", variant: "claw" }, at: { actor: "you", mount: "belt_r" } },
  { id: "chain1", kit: { id: "cutters_lock", variant: "chain", params: { length: 0.5 } }, at: { actor: "you", mount: "belt_l" } },
  { id: "lantern1", kit: { id: "camp_cook", variant: "lantern" }, at: { place: "table1", slot: 2 } },
  { id: "spoon1", kit: { id: "cutlery", variant: "spoon" }, at: { place: "table1", slot: 0 } },
  { id: "bottle1", kit: { id: "bottle", variant: "water", params: { state: "closed", level: 0.75 } }, at: { place: "table1", slot: 1 } },
  { id: "bandage1", kit: { id: "first_aid", variant: "bandage" }, at: { actor: "you", mount: "belt_l" } },
  { id: "radio1", kit: { id: "radio", variant: "walkie" }, at: { actor: "you", mount: "belt_l" } },
  { id: "ziptie1", kit: { id: "zip_tie", variant: "standard", params: { state: "open" } }, at: { actor: "you", mount: "belt_r" } },
];

const itemKeys = [
  { target: "cab1", joint: "drawer_1", by: { actor: "you", clip: "open_drawer_high", hand: "R" } },
  { target: "fridge1", joint: "door", by: { actor: "you", clip: "open_fridge", hand: "L" } },
];

// Window board_up spec: outer board surface sits at z = -2.5 + 0.06 + 0.03 + 0.003 = -2.407
// Nails at lx = 0 on board 0 (y = 1.223) and board 1 (y = 1.700) match hammer_nail / hammer_nail_high strikes!
const WIN_BOARDS = {
  id: "win_boards",
  type: "board_up",
  at: [0.0, 0, -2.5],
  w: 1.2,
  h: 2.0,
  yaw: 0,
  side: 1,
  boards: [
    { atT: 0.0, y: 0.99, tilt: 0.02, side: 1, nails: [0.0] },
    { atT: 18.0, y: 1.235, tilt: 0.0, side: 1, nails: [19.45] },
    { atT: 22.0, y: 1.712, tilt: 0.0, side: 1, nails: [23.48] },
  ],
};

const actors = {
  you: {
    motion: {
      start: { pos: [-4.8, -1.12], yaw: Math.PI },
      segs: [
        // Row 50: Search furniture (0.0 – 9.0)
        { t0: 0.0, clip: "idle_alert", yaw: Math.PI },
        { t0: 0.4, clip: "open_drawer_high", yaw: Math.PI, fade: 0.15 },
        { t0: 2.0, clip: "walk", to: [-3.55, -1.01], arrive: 2.85, fade: 0.2 },
        { t0: 2.85, clip: "open_fridge", yaw: Math.PI, fade: 0.15 },
        { t0: 5.15, clip: "walk", to: [-2.2, -0.94], arrive: 6.0, fade: 0.2 },
        { t0: 6.0, clip: "idle_alert", yaw: Math.PI, fade: 0.15 },

        // Row 51: Search things (9.0 – 16.0)
        { t0: 8.85, clip: "stuff_bag", yaw: Math.PI, fade: 0.15 },
        { t0: 10.55, clip: "walk", to: [-1.7, -1.18], arrive: 11.0, fade: 0.2 },
        { t0: 11.0, clip: "rummage_bag", yaw: 0, fade: 0.2 },
        { t0: 13.0, clip: "pick_floor", yaw: 0.35, fade: 0.2 },
        { t0: 14.2, clip: "read_label", yaw: 0.35, fade: 0.2 },

        // Row 52: Fortify (16.0 – 28.0)
        { t0: 15.9, clip: "walk", to: [-0.85, -1.42], arrive: 16.5, fade: 0.2 },
        { t0: 16.5, clip: "pick_floor", yaw: Math.PI, fade: 0.2 },
        { t0: 17.5, clip: "walk", to: [0.021, -1.929], arrive: 18.7, fade: 0.25 },
        { t0: 18.7, clip: "hold_board", yaw: Math.PI, fade: 0.15 },
        { t0: 18.9, clip: "hammer_nail", yaw: Math.PI, fade: 0.15 },
        { t0: 21.4, clip: "walk", to: [0.0, -1.978], arrive: 22.0, fade: 0.2 },
        { t0: 22.0, clip: "hold_board", yaw: Math.PI, fade: 0.15 },
        { t0: 22.9, clip: "hammer_nail_high", yaw: Math.PI, fade: 0.15 },
        { t0: 25.5, clip: "peek_gap", yaw: Math.PI, fade: 0.2 },

        // Row 53: Chains & ties (28.0 – 35.0)
        { t0: 27.9, clip: "idle_alert", yaw: Math.PI / 2, fade: 0.25 },
        { t0: 28.2, clip: "walk", to: [5.88, 0.0], arrive: 31.4, fade: 0.25 },
        { t0: 31.4, clip: "chain_handles", yaw: Math.PI / 2, fade: 0.2 },

        // Row 54: Food & fire (35.0 – 45.0)
        { t0: 34.5, clip: "idle_alert", yaw: -Math.PI / 2, fade: 0.25 },
        { t0: 34.7, clip: "walk", to: [2.0, 0.08], arrive: 37.2, fade: 0.25 },
        { t0: 37.3, clip: "idle_alert", yaw: 0, fade: 0.2 },
        { t0: 40.0, clip: "idle_alert", yaw: 0, fade: 0.15 },
        { t0: 42.3, clip: "idle_alert", yaw: 0, fade: 0.15 },

        // Row 55: Rest & watch (45.0 - 56.0)
        { t0: 44.8, clip: "walk", to: [1.6, -2.02], arrive: 46.2, fade: 0.25 },
        { t0: 46.2, clip: "tally_wall", yaw: Math.PI, fade: 0.15 },
        { t0: 48.0, clip: "idle_alert", yaw: Math.PI, fade: 0.2 },
        { t0: 48.25, clip: "walk", to: [0.42, -1.96], arrive: 49.35, fade: 0.25 },
        { t0: 49.35, clip: "look_out_window", yaw: Math.PI, fade: 0.25 },
        { t0: 51.4, clip: "walk", to: [3.2, -0.35], arrive: 53.8, fade: 0.25 },
        { t0: 53.8, clip: "keep_watch_sit", yaw: 0, fade: 0.25 },

        // Row 56: Care & tools (56.0 – 61.5)
        { t0: 55.9, clip: "walk", to: [2.0, 0.02], arrive: 56.9, fade: 0.25 },
        { t0: 56.9, clip: "read_map_table", yaw: 0, fade: 0.2 },
        { t0: 59.1, clip: "idle_alert", yaw: 0.3, fade: 0.2 },

        // Row 57: Fine hands (61.5 – 69.0)
        { t0: 61.2, clip: "walk", to: [4.4, -1.13], arrive: 63.3, fade: 0.25 },
        { t0: 63.3, clip: "sit_chair", yaw: Math.PI, fade: 0.25 },

        // Row 58: Restraint + get-ups (69.0 – 79.0)
        { t0: 69.2, clip: "walk", to: [4.8, 1.8 - ZT_GAP_M], arrive: 71.5, fade: 0.25 },
        { t0: 71.5, clip: "idle_alert", yaw: 0, fade: 0.15 },
        { t0: 71.8, clip: "zip_tie_wrists", yaw: 0, fade: 0.15 },
        { t0: 74.6, clip: "idle_alert", yaw: 0.25, fade: 0.2 },
      ],
      upper: [
        { t0: 6.05, clip: "search_shelf", fade: 0.15 },
        { t0: 8.85, clip: null, fade: 0.15 },
        { t0: 37.4, clip: "light_lantern", fade: 0.15 },
        { t0: 40.05, clip: "eat_can", fade: 0.15 },
        { t0: 42.25, clip: "drink_bottle", fade: 0.15 },
        { t0: 45.7, clip: null, fade: 0.15 },
        { t0: 59.2, clip: "bandage_self", fade: 0.15 },
        { t0: 61.2, clip: null, fade: 0.15 },
        { t0: 63.5, clip: "type_keyboard", fade: 0.15 },
        { t0: 65.1, clip: "mouse_click", fade: 0.15 },
        { t0: 66.4, clip: "radio_talk", fade: 0.15 },
        { t0: 69.2, clip: null, fade: 0.15 },
      ],
      add: [
        { t0: 63.9, until: 66.2, clip: "hand_tremble", weight: 0.7, fade: 0.2 },
      ],
      items: [
        // Row 50 & 51
        { t: "clip", clip: "search_shelf", clipStart: 6.05, act: "take", item: "can1", hand: "R", from: { place: "shelf1", slot: 3 } },
        { t: "clip", clip: "stuff_bag", clipStart: 8.85, act: "stow", item: "can1", hand: "R", to: { item: "bag1" } },
        { t: 10.4, act: "put", item: "bag1", hand: "L", to: { world: [-1.7, 0, -0.72, 0] } },
        { t: "clip", clip: "pick_floor", clipStart: 13, act: "take", item: "can2", hand: "R", from: { world: [-1.45, 0, -0.75, 0] } },
        { t: 15.85, act: "put", item: "can2", hand: "R", to: { place: "table1", slot: 1 } },

        // Row 52: plank + hammer + nails (no overlapping R-hand items; hold_board with both hands, then hammer)
        { t: 17.0, act: "take", item: "plank1", hand: "R", from: { world: [-0.85, 0, -1.85, 0] } },
        { t: 18.85, act: "put", item: "plank1", hand: "R", to: { world: [-0.85, 0, -1.85, 0] } },
        { t: 18.88, act: "draw", item: "hammer1", hand: "R", from: { mount: "belt_r" } },
        { t: 21.4, act: "stow", item: "hammer1", hand: "R", to: { mount: "belt_r" } },
        { t: 21.6, act: "take", item: "plank1", hand: "R", from: { world: [-0.85, 0, -1.85, 0] } },
        { t: 22.1, act: "grip2", item: "plank1", hand: "L", anchor: "grip_l", until: 22.85 },
        { t: 22.85, act: "put", item: "plank1", hand: "R", to: { world: [-0.85, 0, -1.85, 0] } },
        { t: 22.88, act: "draw", item: "hammer1", hand: "R", from: { mount: "belt_r" } },
        { t: 25.4, act: "stow", item: "hammer1", hand: "R", to: { mount: "belt_r" } },

        // Row 53: chain on door handles (hangs naturally while carried, drapes down from handle when put)
        { t: 31.0, act: "draw", item: "chain1", hand: "R", from: { mount: "belt_l" }, hang: true },
        { t: "clip", act: "put", item: "chain1", hand: "R", to: { world: [6.48, 0.96, 0.0, Math.PI / 2], rot: [Math.PI / 2, 0, 0], rest: false } },

        // Row 54: lantern + can2 + spoon1 + bottle1
        { t: 37.4, act: "take", item: "lantern1", hand: "L", from: { place: "table1", slot: 2 } },
        { t: 39.95, act: "put", item: "lantern1", hand: "L", to: { place: "table1", slot: 2 } },
        { t: 40.05, act: "take", item: "can2", hand: "L", from: { place: "table1", slot: 1 } },
        { t: 40.05, act: "take", item: "spoon1", hand: "R", from: { place: "table1", slot: 0 } },
        { t: 42.15, act: "put", item: "can2", hand: "L", to: { place: "table1", slot: 1 } },
        { t: 42.15, act: "put", item: "spoon1", hand: "R", to: { place: "table1", slot: 0 } },
        { t: 42.25, act: "take", item: "bottle1", hand: "R", from: { place: "table1", slot: 1 } },
        { t: 44.7, act: "put", item: "bottle1", hand: "R", to: { place: "table1", slot: 1 } },

        // Row 56: bandage
        { t: 59.2, act: "draw", item: "bandage1", hand: "R", from: { mount: "belt_l" } },
        { t: 61.0, act: "stow", item: "bandage1", hand: "R", to: { mount: "belt_l" } },

        // Row 57: walkie radio
        { t: 66.35, act: "draw", item: "radio1", hand: "R", from: { mount: "belt_l" } },
        { t: 69.0, act: "stow", item: "radio1", hand: "R", to: { mount: "belt_l" } },

        // Row 58: zip tie
        { t: 71.5, act: "draw", item: "ziptie1", hand: "R", from: { mount: "belt_r" } },
        { t: "clip", act: "bind", item: "ziptie1", to: { actor: "stranger" } },
      ],
    },
  },
  stranger: {
    motion: {
      start: { pos: [4.8, 1.8], yaw: Math.PI },
      segs: [
        { t0: 0.0, clip: "sit_wall", yaw: Math.PI },
        { t0: 69.4, clip: "sit_wall_up", yaw: Math.PI, fade: 0.15 },
        { t0: 71.8, clip: "zip_tied", yaw: Math.PI, fade: 0.15 },
        { t0: 74.4, clip: "bound_stand", yaw: Math.PI, fade: 0.15 },
        { t0: 75.4, clip: "bound_walk", to: [5.5, 1.8], arrive: 76.6, fade: 0.2 },
        { t0: 76.6, clip: "bound_sit", yaw: -Math.PI / 2, fade: 0.25 },
      ],
    },
  },
};

const world = {
  name: "Wave 7 Survival Life Kit",
  background: "#0d1218",
  look: { mode: "cine", tone: "aces", exposure: 1.75 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#9bb3d4", ground: "#2c3138", intensity: 1.15 },
    { id: "key", type: "directional", color: "#fff1de", intensity: 2.1, pos: [2, 8, 7], target: [0.5, 1.0, 0.0], castShadow: true },
    { id: "fill", type: "point", color: "#ffd8a8", intensity: 1.2, pos: [2.0, 2.5, 0.8], distance: 12 },
  ],
  prefabs: [
    { type: "floor_plane", pos: [0.5, 0, 0.5], size: [16, 10], tex: "floorConcrete", repeat: [6, 4], color: "#5f666f" },
    { id: "wall_back_l", type: "wall_box", pos: [-3.75, 1.4, -2.5], size: [6.0, 2.8, 0.16], color: "#767d84" },
    { id: "wall_back_r", type: "wall_box", pos: [3.75, 1.4, -2.5], size: [6.0, 2.8, 0.16], color: "#767d84" },
    { id: "wall_back_low", type: "wall_box", pos: [0.0, 0.475, -2.5], size: [1.5, 0.95, 0.16], color: "#767d84" },
    { id: "wall_back_top", type: "wall_box", pos: [0.0, 2.55, -2.5], size: [1.5, 0.50, 0.16], color: "#767d84" },
    { id: "wall_left", type: "wall_box", pos: [-6.67, 1.4, 0.5], size: [0.16, 2.8, 5.8], color: "#6c737a" },
    { id: "wall_right_a", type: "wall_box", pos: [6.67, 1.4, -1.48], size: [0.16, 2.8, 1.84], color: "#6c737a" },
    { id: "wall_right_b", type: "wall_box", pos: [6.67, 1.4, 1.98], size: [0.16, 2.8, 2.84], color: "#6c737a" },
    { id: "wall_right_top", type: "wall_box", pos: [6.67, 2.52, 0.0], size: [0.16, 0.56, 1.12], color: "#6c737a" },
    { id: "win1", type: "window_frame", pos: [0.0, 1.625, -2.5], width: 1.5, height: 1.35, depth: 0.18, rotY: 0 },
    WIN_BOARDS,
    { id: "front_door", type: "hinged_door", pos: [6.59, 0, 0.0], rotY: -Math.PI / 2, width: 1.12, height: 2.24, state: "closed" },
    {
      id: "dress_tally",
      type: "dressing",
      on: "wall_back_r",
      cut: "mount",
      parts: [
        { k: "decal", p: [1.6, 1.38, -2.405], s: [0.45, 0.24], n: "+z", t: "tally", v: 3 },
      ],
    },
  ],
};

const stage = {
  id: "s01",
  title: "Wave 7 Survival Life Kit (Rows 50-58)",
  duration: DURATION,
  capsuleRadius: 0.2,
  placedItems,
  items,
  itemKeys,
  actors,
  speech: [
    { actor: "you", t0: 66.5, t1: 68.8, text: "Northbank third floor. Two days of rations left." },
  ],
  fx: [
    { kind: "fire", at: [2.35, 0.91, 1.05], t: 38.7, until: 50.0, w: 0.04, h: 0.08, rate: 10, core: false, embers: false, smoke: false, light: false },
  ],
  camera: {
    fov: 42,
    shots: [
      { t0: 0.0, t1: 9.0, pos0: [-4.6, 1.65, 1.5], pos1: [-2.2, 1.65, 1.5], look0: [-4.4, 1.0, -1.8], look1: [-2.2, 1.0, -1.8], ease: "smoothstep" },
      { t0: 9.0, t1: 16.0, pos0: [-2.6, 1.5, 1.3], pos1: [-0.8, 1.5, 1.4], look0: [-1.8, 0.7, -1.0], look1: [-1.5, 0.9, -0.8], ease: "smoothstep" },
      { t0: 16.0, t1: 28.0, pos0: [-1.2, 1.6, 0.8], pos1: [0.9, 1.6, 0.7], look0: [-0.2, 1.2, -2.3], look1: [0.0, 1.3, -2.4], ease: "smoothstep" },
      { t0: 28.0, t1: 35.0, pos0: [3.6, 1.55, 1.6], pos1: [4.2, 1.55, 1.2], look0: [6.2, 1.05, 0.0], look1: [6.4, 1.05, 0.0], ease: "smoothstep" },
      { t0: 35.0, t1: 45.0, pos0: [0.4, 1.5, 2.4], pos1: [1.0, 1.5, 2.4], look0: [2.0, 1.0, 0.6], look1: [2.0, 1.0, 0.6], ease: "smoothstep" },
      { t0: 45.0, t1: 56.0, pos0: [2.4, 1.6, 0.9], pos1: [1.8, 1.6, 1.9], look0: [1.0, 1.15, -2.1], look1: [3.1, 0.95, -0.4], ease: "smoothstep" },
      { t0: 56.0, t1: 61.5, pos0: [0.5, 1.55, 2.2], pos1: [1.2, 1.55, 2.2], look0: [2.0, 0.95, 0.5], look1: [2.0, 1.0, 0.5], ease: "smoothstep" },
      { t0: 61.5, t1: 66.2, pos0: [3.2, 1.45, 0.6], pos1: [3.4, 1.45, 0.4], look0: [4.4, 1.0, -1.6], look1: [4.4, 1.05, -1.5], ease: "smoothstep" },
      { t0: 66.2, t1: 69.0, pos0: [3.25, 1.42, -2.22], pos1: [3.45, 1.42, -2.18], look0: [4.4, 1.15, -1.13], look1: [4.4, 1.15, -1.13], ease: "smoothstep" },
      { t0: 69.0, t1: DURATION, pos0: [3.0, 1.55, 2.7], pos1: [3.8, 1.55, 2.9], look0: [4.8, 0.95, 1.4], look1: [5.3, 0.9, 1.7], ease: "smoothstep" },
    ],
  },
};

ensureDir(OUT);
writeJson(path.join(OUT, "cast.json"), cast);
writeJson(path.join(OUT, "world.json"), world);
writeJson(path.join(OUT, "scene.json"), stage);
writeJson(path.join(OUT, "h3", "s01.json"), stage);
writeJson(path.join(OUT, "episode.json"), {
  id: "wave7_survival",
  method: "H3",
  h3: true,
  title: "Wave 7 Survival Life Kit",
  parts: [{ n: 1, title: "Wave 7 Survival Life Kit", scenes: ["s01"] }],
});
console.log(`wrote ${OUT}`);

if (process.argv.includes("--probe")) {
  if (typeof globalThis.document === "undefined") {
    const noop = () => {};
    const grad = { addColorStop: noop };
    const ctx2d = new Proxy({}, {
      get(_, prop) {
        if (prop === "createRadialGradient" || prop === "createLinearGradient") return () => grad;
        if (prop === "measureText") return (s) => ({ width: String(s || "").length * 8 });
        return noop;
      },
    });
    globalThis.document = {
      createElement() {
        return { width: 256, height: 256, getContext: () => ctx2d };
      },
    };
  }

  const THREE = await import(pathToFileURL(path.join(ROOT, "channel", "h3", "vendor", "three.module.js")).href);
  await imp("clips/index.js");
  const { createFigure3 } = await imp("rig3.js");
  const { compileSceneTracks, evalTrack, applyTrackResult, worldJoints, trackEvents } = await imp("motion-track.js");
  const { dimsFromFig } = await imp("motion-ik.js");
  const itemsApi = await imp("items.js");
  const { createWave7Items } = await imp("motion-handoff.js");
  const { resolveBoardUpLayout } = await imp("board-up.js");

  const itemsCatalog = JSON.parse(fs.readFileSync(path.join(KIT_DIR, "items.json"), "utf8"));
  const palette = JSON.parse(fs.readFileSync(path.join(KIT_DIR, "palette.json"), "utf8"));
  const wanted = JSON.parse(fs.readFileSync(path.join(KIT_DIR, "wanted.json"), "utf8"));
  const LIB = {};
  for (const m of [...itemsCatalog.models, ...wanted.models]) {
    const mp = path.join(KIT_DIR, "models", `${m.id}.mjs`);
    if (fs.existsSync(mp)) LIB[m.id] = await import(pathToFileURL(mp).href);
  }
  const itemKit = { LIB, palette, catalog: Object.fromEntries(itemsCatalog.models.map((m) => [m.id, m])) };

  const threeScene = new THREE.Scene();
  const figShared = { toonGrad: null, inkMat: new THREE.MeshBasicMaterial({ color: 0x0b0d10 }), scorchShieldTex: null };
  const figures = new Map();
  for (const [id, cfg] of Object.entries(cast.actors)) {
    const fig = createFigure3({ ...cfg, rig: RIG }, figShared);
    threeScene.add(fig.root);
    figures.set(id, fig);
  }

  const sc = JSON.parse(fs.readFileSync(path.join(OUT, "scene.json"), "utf8"));
  const castEntries = Object.entries(cast.actors);
  const motionTracks = compileSceneTracks(sc, castEntries, (id) => dimsFromFig(figures.get(id)));
  const prefabsById = new Map();

  const wave7 = createWave7Items({
    sceneSpec: sc,
    world,
    figures,
    prefabsById,
    motionTracks,
    sceneItems: null,
    itemsApi,
    itemKit,
    scene: threeScene,
  });

  // Build world-space solid boxes for placed furniture (surface items like table/desk check solid core below tabletop)
  const furnBoxes = [];
  const FURNITURE_SURFACE = new Set(["table", "desk", "chair", "office_chair", "sofa", "bed"]);
  const SURFACE_MARGIN = 0.025; // 2.5 cm surface-contact tolerance
  for (const [pid, pObj] of wave7.placesById) {
    const b = pObj.item?.result?.r?.bbox || pObj.item?.result?.bbox;
    if (!b) continue;
    const sp = pObj.spec;
    const varName = sp.kit?.variant || "";
    if (/^(chair|office_chair|sofa)$/.test(varName)) continue; // actors sit in chairs
    const pos = sp.pos || [0, 0, 0];
    const rotY = sp.rotY || 0;
    const minY = b.min[1] + SURFACE_MARGIN;
    const maxY = (FURNITURE_SURFACE.has(varName) ? b.max[1] - 0.02 : b.max[1] - SURFACE_MARGIN);
    furnBoxes.push({
      id: pid,
      pos,
      rotY,
      min: [b.min[0] + SURFACE_MARGIN, minY, b.min[2] + SURFACE_MARGIN],
      max: [b.max[0] - SURFACE_MARGIN, maxY, b.max[2] - SURFACE_MARGIN],
    });
  }
  const pointInFurnitureBox = (pt, box) => {
    const dx = pt.x - box.pos[0];
    const dz = pt.z - box.pos[2];
    const cy = Math.cos(box.rotY), sy = Math.sin(box.rotY);
    const lx = dx * cy - dz * sy;
    const lz = dx * sy + dz * cy;
    const ly = pt.y - box.pos[1];
    return lx >= box.min[0] && lx <= box.max[0]
      && ly >= box.min[1] && ly <= box.max[1]
      && lz >= box.min[2] && lz <= box.max[2];
  };

  // Precompute all board_up nail world positions
  const boardLayout = resolveBoardUpLayout(WIN_BOARDS);
  const nailTargets = [];
  for (const b of boardLayout.boards) {
    const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), boardLayout.yaw);
    const qTilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), b.tilt);
    const qb = qYaw.multiply(qTilt);
    const bc = new THREE.Vector3(...b.center);
    for (const ns of b.nails) {
      const nLocal = new THREE.Vector3(ns.lx, ns.ly, ns.dirSign * (b.bt * 0.5 + 0.003));
      const nWorld = nLocal.applyQuaternion(qb).add(bc);
      nailTargets.push({ board: b.index, t: ns.t, pos: nWorld });
    }
  }

  const FIST = { R: [0.012, -0.071, 0], L: [-0.012, -0.071, 0] };
  const fistWorld = (fig, hand) => {
    fig.root.updateMatrixWorld(true);
    const hn = hand === "L" ? fig.handL : fig.handR;
    hn.updateWorldMatrix(true, false);
    return new THREE.Vector3(...FIST[hand]).applyMatrix4(hn.matrixWorld);
  };

  function evaluateAt(t) {
    const trackRes = new Map();
    for (const [id, tr] of motionTracks) {
      const fig = figures.get(id);
      const res = evalTrack(tr, t);
      applyTrackResult(fig, res);
      if (fig.setHands) fig.setHands(res.hands ?? undefined);
      trackRes.set(id, res);
    }
    wave7.update(t);
    const occupied = new Map();
    wave7.applyTwoHandAndHands(t, occupied, new Map());
    threeScene.updateMatrixWorld(true);
    return trackRes;
  }

  const fails = [];
  let maxHeldErr = 0, worstHeld = "";
  let maxGrip2Err = 0, worstGrip2 = "";
  let maxUnheldPop = 0, worstPop = "";
  let furnHits = 0, worstFurn = "";
  let headHits = 0, minHeadMargin = Infinity, worstHead = "";
  let maxHammerErr = 0, worstHammer = "";
  let wornFrames = 0, maxWristError = 0;
  const prevUnheld = new Map();

  const FPS = 30;
  const totalF = Math.round(DURATION * FPS);
  for (let f = 0; f <= totalF; f++) {
    const t = f / FPS;
    const trackRes = evaluateAt(t);
    const tie = wave7.itemsById.get("ziptie1");
    if (tie.active?.mode === "wrists" && tie.wrapper.visible && !tie.item.group.visible) {
      wornFrames++;
      const fig = figures.get("stranger");
      for (const side of ["L", "R"]) {
        const wrist = fig["hand" + side].getWorldPosition(new THREE.Vector3());
        const elbow = fig["elbow" + side].getWorldPosition(new THREE.Vector3());
        const axis = elbow.sub(wrist).normalize();
        const ring = tie.wrapper.getObjectByName("wrist:" + side);
        const delta = ring.getWorldPosition(new THREE.Vector3()).sub(wrist);
        maxWristError = Math.max(maxWristError, delta.clone().cross(axis).length(),
          Math.max(0, delta.length() - 0.025), 1 - ring.getWorldDirection(new THREE.Vector3()).dot(axis));
      }
    }

    // 1. HAND_OFF_PROP + 2. PROP_POP
    for (const entry of wave7.entries) {
      const act = entry.active;
      if (!entry.wrapper.visible || !act) {
        prevUnheld.delete(entry.id);
        continue;
      }
      if (act.mode === "hand" && act.actor) {
        prevUnheld.delete(entry.id);
        const fig = figures.get(act.actor);
        const fw = fistWorld(fig, act.hand);
        const gw = new THREE.Vector3();
        itemsApi.getAnchorWorld(entry.item, act.grip || "grip_r", gw);
        const err = fw.distanceTo(gw);
        if (err > maxHeldErr) {
          maxHeldErr = err;
          worstHeld = `${entry.id}@${t.toFixed(2)}s`;
        }
      } else if (act.mode === "world" || act.mode === "place") {
        const prev = prevUnheld.get(entry.id);
        const stateKey = `${act.mode}:${act.state.t}`;
        if (prev && prev.key === stateKey) {
          const jump = prev.pos.distanceTo(entry.wrapper.position);
          if (jump > maxUnheldPop) {
            maxUnheldPop = jump;
            worstPop = `${entry.id}@${t.toFixed(2)}s`;
          }
        }
        prevUnheld.set(entry.id, { key: stateKey, pos: entry.wrapper.position.clone() });
      } else {
        prevUnheld.delete(entry.id);
      }
    }
    for (const w of wave7.grip2Windows) {
      if (t >= w.t0 && t < w.t1) {
        const fig = figures.get(w.actor);
        const entry = wave7.itemsById.get(w.itemId);
        const fw = fistWorld(fig, w.hand);
        const gw = new THREE.Vector3();
        itemsApi.getAnchorWorld(entry.item, w.anchor, gw);
        const err = fw.distanceTo(gw);
        if (err > maxGrip2Err) {
          maxGrip2Err = err;
          worstGrip2 = `${w.itemId}@${t.toFixed(2)}s`;
        }
      }
    }

    // 3. THROUGH_FURNITURE + 4. HAND_IN_HEAD
    for (const [id, tr] of motionTracks) {
      const res = trackRes.get(id);
      const W = worldJoints(tr, res);
      const fig = figures.get(id);
      const headR = 0.215 * tr.dims.scale;
      for (const side of ["L", "R"]) {
        const wrist = W[`ha${side}P`];
        const elbow = W[`el${side}P`];
        const forearmMid = wrist.clone().add(elbow).multiplyScalar(0.5);
        const fist = fistWorld(fig, side);

        // THROUGH_FURNITURE: hand or forearm center inside placed furniture solid box
        for (const box of furnBoxes) {
          if (pointInFurnitureBox(wrist, box) || pointInFurnitureBox(forearmMid, box)) {
            furnHits++;
            if (!worstFurn) worstFurn = `${id}.${side} inside ${box.id} @${t.toFixed(2)}s`;
          }
        }

        // HAND_IN_HEAD: wrist or fist inside Rig D head sphere (headR = 0.215 * scale)
        const dWrist = wrist.distanceTo(W.headP);
        const dFist = fist.distanceTo(W.headP);
        const minD = Math.min(dWrist, dFist);
        const margin = minD - headR;
        if (margin < minHeadMargin) {
          minHeadMargin = margin;
          worstHead = `${id}.${side}@${t.toFixed(2)}s (d=${minD.toFixed(3)}m, headR=${headR.toFixed(3)}m)`;
        }
        if (minD < headR) {
          headHits++;
        }
      }
    }
  }

  // 5. HAMMER_MISS: at every `hammer_nail` event, hammer strike anchor <= 2 cm from target nail point
  const youEvents = trackEvents(motionTracks.get("you"));
  const blowEvents = youEvents.filter((e) => e.name === "hammer_nail");
  for (const ev of blowEvents) {
    evaluateAt(ev.t);
    const strikePos = new THREE.Vector3();
    itemsApi.getAnchorWorld(wave7.itemsById.get("hammer1").item, "strike", strikePos);
    let bestD = Infinity;
    for (const nt of nailTargets) {
      const d = strikePos.distanceTo(nt.pos);
      if (d < bestD) bestD = d;
    }
    if (bestD > maxHammerErr) {
      maxHammerErr = bestD;
      worstHammer = `@${ev.t.toFixed(3)}s strike=${strikePos.toArray().map((v) => v.toFixed(3)).join(",")}`;
    }
  }

  // Seek-safe determinism check across multiple timestamps
  const snapAt = (t) => {
    evaluateAt(t);
    const out = {};
    for (const entry of wave7.entries) {
      out[entry.id] = {
        vis: entry.wrapper.visible,
        pos: entry.wrapper.position.toArray(),
        quat: entry.wrapper.quaternion.toArray(),
        fill: entry.fill,
      };
    }
    out._youR = fistWorld(figures.get("you"), "R").toArray();
    return out;
  };
  const sA1 = snapAt(18.6);
  snapAt(3.2);
  snapAt(64.1);
  const sA2 = snapAt(18.6);
  let seekDiff = 0;
  for (const k of Object.keys(sA1)) {
    const a = sA1[k], b = sA2[k];
    if (Array.isArray(a)) {
      for (let i = 0; i < a.length; i++) seekDiff = Math.max(seekDiff, Math.abs(a[i] - b[i]));
    } else {
      if (a.vis !== b.vis) seekDiff = Math.max(seekDiff, 1);
      if (a.fill !== b.fill) seekDiff = Math.max(seekDiff, Math.abs(a.fill - b.fill));
      if (a.vis && b.vis) {
        for (let i = 0; i < 3; i++) seekDiff = Math.max(seekDiff, Math.abs(a.pos[i] - b.pos[i]));
        let dp = 0, dn = 0;
        for (let i = 0; i < 4; i++) {
          dp = Math.max(dp, Math.abs(a.quat[i] - b.quat[i]));
          dn = Math.max(dn, Math.abs(a.quat[i] + b.quat[i]));
        }
        seekDiff = Math.max(seekDiff, Math.min(dp, dn));
      }
    }
  }

  const gate = (code, ok, detail) => {
    console.log(`[${ok ? "PASS" : "FAIL"}] ${code}: ${detail}`);
    if (!ok) fails.push(`${code}: ${detail}`);
  };

  const [, take, store] = wave7.itemsById.get("can1").states;
  gate("SHELF_TO_BAG_TIMING", take.mode === "hand" && store.mode === "in_bag" &&
    Math.abs(take.t - 7.562) < 0.001 && Math.abs(store.t - 9.807) < 0.001, `take=${take.t}, store=${store.t}`);
  gate("HAND_OFF_PROP", Math.max(maxHeldErr, maxGrip2Err) <= 0.02, `heldMax=${(maxHeldErr * 1000).toFixed(2)}mm (${worstHeld || "-"}), grip2Max=${(maxGrip2Err * 1000).toFixed(2)}mm (${worstGrip2 || "-"})`);
  gate("PROP_POP", maxUnheldPop <= 0.001, `maxJump=${(maxUnheldPop * 1000).toFixed(3)}mm (${worstPop || "-"})`);
  gate("THROUGH_FURNITURE", furnHits === 0, `hits=${furnHits}${worstFurn ? " (" + worstFurn + ")" : ""}`);
  gate("HAND_IN_HEAD", headHits === 0, `hits=${headHits}, minMargin=${(minHeadMargin * 1000).toFixed(1)}mm (${worstHead})`);
  gate("HAMMER_MISS", blowEvents.length >= 6 && maxHammerErr <= 0.02, `blows=${blowEvents.length}, maxErr=${(maxHammerErr * 1000).toFixed(2)}mm (${worstHammer || "-"})`);
  gate("SEEK_DETERMINISTIC", seekDiff < 1e-6, `maxDiff=${seekDiff.toExponential(2)}`);

  const expected = totalF - Math.ceil((71.8 + 0.65 * 2.6) * FPS) + 1;
  gate("WRIST_FIT", wornFrames === expected && maxWristError < 1e-5,
    `frames=${wornFrames}/${expected}, maxError=${maxWristError.toExponential(2)}`);

  // Run validate.mjs
  const val = await validateH3Episode(OUT);
  gate("VALIDATE", val.ok, val.ok ? "0 errors" : val.errors.join("; "));
  if (val.warnings.length) for (const w of val.warnings) console.warn(`  [WARN] ${w}`);

  // Run motion-check.mjs and verify 0 pops
  const mcJson = path.join(OUT, "_motion_check.json");
  const mc = spawnSync("node", [path.join(ROOT, "pipeline", "h3", "motion-check.mjs"), OUT, "--json", mcJson], { cwd: ROOT, encoding: "utf8" });
  const mcReport = fs.existsSync(mcJson) ? JSON.parse(fs.readFileSync(mcJson, "utf8")) : null;
  const totalPops = mcReport ? Object.values(mcReport.actors || {}).reduce((n, a) => n + (a.pops?.length || 0), 0) : -1;
  gate("MOTION_CHECK", mc.status === 0 && totalPops === 0, `exit=${mc.status}, pops=${totalPops}`);

  console.log("\n=== Row 50-58 Timestamp Map ===");
  for (const r of ROW_TIMESTAMPS) {
    console.log(`  Row ${r.row} (${r.name}): ${r.mmss} [${r.clips.join(", ")}]`);
  }

  if (fails.length) {
    console.error(`\n[H3 WAVE7 SURVIVAL PROBE] FAILED (${fails.length})`);
    process.exit(1);
  }
  console.log("\n[H3 WAVE7 SURVIVAL PROBE] ALL PASS");
}
