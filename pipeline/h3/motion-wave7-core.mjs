// Writes & probes the H3 Wave 7 hand-off core test stage `episodes/_h3_wave7_core/`:
//   0.0–3.2  can1 on shelf1 (slot 2) -> you takes in R -> stows into bag1 (L) -> bag1 fill rises, can1 hidden -> bag1 put on floor
//   4.2–6.8  cab1 drawer_1 follows you's hand during `door_pull` (`scene.itemKeys` with `by: { actor, clip }`)
//   7.8–12.0 bottle1 on table1 (slot 1) -> you takes -> walks to rhona -> `give` (`t: "clip"` on `hand_over`) -> rhona `put`s onto table1 (slot 2)
//  11.0–13.5 plank1 (or pry_bar) on floor -> you `pick_floor` (`t: "clip"`) -> `grip2` onto `grip_l` via two-hand IK; rhona `draw`s hammer1 from `belt`
//
//   node pipeline/h3/motion-wave7-core.mjs [--probe]
//   node pipeline/h3/motion-check.mjs episodes/_h3_wave7_core
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir, writeJson } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const KIT_DIR = path.join(ROOT, "channel", "atlas", "kit");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);

const OUT = path.join(ROOT, "episodes", "_h3_wave7_core");
const DURATION = 14;
const RIG = "d";

const hasPlank = fs.existsSync(path.join(KIT_DIR, "models", "plank.mjs"));
const twoHandKit = hasPlank ? { id: "plank", variant: "plank" } : { id: "pry_bar", variant: "crowbar" };

const cast = {
  rig: RIG,
  actors: {
    you: { height: 1, expr: "focused", jacket: "#2c4654", trousers: "#232830", shoes: "#1e1e1e", hair: "crop", hairColor: "#1d1815" },
    rhona: { height: 0.96, expr: "calm", shirt: "#6b4d3e", trousers: "#22252c", shoes: "#241d1a", hair: "sleek_bob", hairColor: "#241914" },
  },
};

const placedItems = [
  { id: "shelf1", kit: { id: "furniture", variant: "shop_shelf" }, pos: [-2.2, 0, 1.4], rotY: 0 },
  { id: "cab1", kit: { id: "furniture", variant: "filing_cabinet" }, pos: [0.0, 0, 1.4], rotY: 0 },
  { id: "table1", kit: { id: "furniture", variant: "table" }, pos: [2.4, 0, 1.4], rotY: 0 },
];

const items = [
  { id: "can1", kit: { id: "food_can", variant: "can", params: { state: "closed" } }, at: { place: "shelf1", slot: 2 } },
  { id: "bag1", kit: { id: "bag", variant: "duffel", params: { state: "empty", fill: 0 } }, at: { actor: "you", hand: "L" } },
  { id: "bottle1", kit: { id: "bottle", variant: "water", params: { state: "closed", level: 0.75 } }, at: { place: "table1", slot: 1 } },
  { id: "plank1", kit: twoHandKit, at: { world: [2.6, 0, -0.5, 0] } },
  { id: "hammer1", kit: { id: "hammer", variant: "claw" }, at: { actor: "rhona", mount: "belt" } },
];

const itemKeys = [
  { target: "cab1", joint: "drawer_1", by: { actor: "you", clip: "door_pull" } },
];

const actors = {
  you: {
    motion: {
      start: { pos: [-2.2, 2.25], yaw: Math.PI },
      segs: [
        { t0: 0, clip: "idle_alert" },
        { t0: 0.4, clip: "reach_forward", fade: 0.2 },
        { t0: 2.0, clip: "idle_alert", fade: 0.25 },
        { t0: 3.1, clip: "walk", to: [0.0, 2.35], arrive: 4.1, fade: 0.25 },
        { t0: 4.1, clip: "idle_alert", yaw: Math.PI, fade: 0.2 },
        { t0: 4.2, clip: "door_pull", yaw: Math.PI, fade: 0.15 },
        { t0: 6.9, clip: "walk", to: [1.7, 1.55], arrive: 7.7, fade: 0.25 },
        { t0: 7.7, clip: "reach_forward", yaw: Math.PI / 2, fade: 0.2 },
        { t0: 8.1, clip: "walk", to: [1.8, 0.2], arrive: 8.55, fade: 0.2 },
        { t0: 8.6, clip: "hand_over", yaw: 0, fade: 0.15 },
        { t0: 10.8, clip: "walk", to: [2.6, -0.1], arrive: 11.15, fade: 0.2 },
        { t0: 11.2, clip: "pick_floor", yaw: Math.PI, fade: 0.2 },
        { t0: 13.0, clip: "reach_forward", yaw: Math.PI, fade: 0.2 },
      ],
      items: [
        { t: 1.0, act: "take", item: "can1", hand: "R", from: { place: "shelf1", slot: 2 } },
        { t: 2.3, act: "stow", item: "can1", hand: "R", to: { item: "bag1" } },
        { t: 3.0, act: "put", item: "bag1", hand: "L", to: { world: [-1.5, 0, 2.25, 0] } },
        { t: 7.9, act: "take", item: "bottle1", hand: "R", from: { place: "table1", slot: 1 } },
        { t: "clip", act: "give", item: "bottle1", hand: "R", to: { actor: "rhona", hand: "R" } },
        { t: "clip", act: "take", item: "plank1", hand: "R", from: { world: [2.6, 0, -0.5, 0] } },
        { t: 13.15, act: "grip2", item: "plank1", hand: "L", anchor: "grip_l" },
      ],
    },
  },
  rhona: {
    motion: {
      start: { pos: [1.8, 1.1], yaw: Math.PI },
      segs: [
        { t0: 0, clip: "idle_alert" },
        { t0: 8.6, clip: "take_from", yaw: Math.PI, fade: 0.15 },
        { t0: 10.9, clip: "walk", to: [2.75, 0.85], arrive: 11.6, fade: 0.2 },
        { t0: 11.6, clip: "reach_forward", yaw: 0, fade: 0.2 },
        { t0: 12.2, clip: "idle_alert", yaw: 0, fade: 0.2 },
        { t0: 12.4, clip: "belt_draw_l", yaw: 0, fade: 0.15 },
        { t0: 13.0, clip: "idle_alert", yaw: 0, fade: 0.2 },
      ],
      items: [
        { t: 11.9, act: "put", item: "bottle1", hand: "R", to: { place: "table1", slot: 2 } },
        { t: 12.65, act: "draw", item: "hammer1", hand: "L", from: { mount: "belt" } },
      ],
    },
  },
};

const world = {
  name: "Wave 7 Core Hand-off",
  background: "#0f151b",
  look: { mode: "cine", tone: "aces", exposure: 1.8 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#9bb3d4", ground: "#2c3138", intensity: 1.2 },
    { id: "key", type: "directional", color: "#fff1de", intensity: 2.3, pos: [4, 9, 6], target: [0.5, 1.0, 1.0], castShadow: true },
  ],
  prefabs: [
    { type: "floor_plane", pos: [0.5, 0, 1.0], size: [24, 24], tex: "floorConcrete", repeat: [6, 6], color: "#68707a" },
  ],
};

const stage = {
  id: "s01",
  title: "Wave 7 Core Item Hand-off & Joint Keys",
  duration: DURATION,
  capsuleRadius: 0.2,
  placedItems,
  items,
  itemKeys,
  actors,
  camera: {
    fov: 42,
    shots: [
      { t0: 0, t1: 3.5, pos0: [-2.2, 1.7, 4.3], pos1: [-2.0, 1.7, 4.3], look0: [-2.1, 1.0, 1.6], look1: [-2.0, 1.0, 1.6], ease: "smoothstep" },
      { t0: 3.5, t1: 7.2, pos0: [0.9, 1.6, 4.0], pos1: [0.6, 1.6, 4.0], look0: [0.0, 1.0, 1.6], look1: [0.0, 1.0, 1.6], ease: "smoothstep" },
      { t0: 7.2, t1: 11.0, pos0: [0.2, 1.6, 1.9], pos1: [0.4, 1.6, 1.9], look0: [1.9, 1.0, 0.8], look1: [1.9, 1.0, 0.8], ease: "smoothstep" },
      { t0: 11.0, t1: DURATION, pos0: [1.2, 1.6, 2.6], pos1: [1.4, 1.6, 2.6], look0: [2.5, 0.9, 0.4], look1: [2.5, 0.9, 0.4], ease: "smoothstep" },
    ],
  },
};

ensureDir(OUT);
writeJson(path.join(OUT, "cast.json"), cast);
writeJson(path.join(OUT, "world.json"), world);
writeJson(path.join(OUT, "scene.json"), stage);
writeJson(path.join(OUT, "h3", "s01.json"), stage);
writeJson(path.join(OUT, "episode.json"), {
  id: "wave7_core",
  method: "H3",
  h3: true,
  title: "Wave 7 Core",
  parts: [{ n: 1, title: "Wave 7 Core", scenes: ["s01"] }],
});
console.log(`wrote ${OUT}`);

if (process.argv.includes("--probe")) {
  // Minimal DOM canvas stub so rig3.js runs identically in Node without a browser
  if (typeof globalThis.document === "undefined") {
    const noop = () => {};
    const grad = { addColorStop: noop };
    const ctx2d = new Proxy({}, {
      get(_, prop) {
        if (prop === "createRadialGradient" || prop === "createLinearGradient") return () => grad;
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
  const { compileSceneTracks, evalTrack, applyTrackResult } = await imp("motion-track.js");
  const { dimsFromFig } = await imp("motion-ik.js");
  const itemsApi = await imp("items.js");
  const { createWave7Items, surfaceRestOffset } = await imp("motion-handoff.js");

  // Load City Kit items directly from filesystem in Node
  const itemsCatalog = JSON.parse(fs.readFileSync(path.join(KIT_DIR, "items.json"), "utf8"));
  const palette = JSON.parse(fs.readFileSync(path.join(KIT_DIR, "palette.json"), "utf8"));
  const wanted = JSON.parse(fs.readFileSync(path.join(KIT_DIR, "wanted.json"), "utf8"));
  const LIB = {};
  for (const m of [...itemsCatalog.models, ...wanted.models]) {
    const mp = path.join(KIT_DIR, "models", `${m.id}.mjs`);
    if (fs.existsSync(mp)) LIB[m.id] = await import(pathToFileURL(mp).href);
  }
  const itemKit = { LIB, palette, catalog: Object.fromEntries(itemsCatalog.models.map((m) => [m.id, m])) };

  const scene = new THREE.Scene();
  const figShared = { toonGrad: null, inkMat: new THREE.MeshBasicMaterial({ color: 0x0b0d10 }), scorchShieldTex: null };
  const figures = new Map();
  for (const [id, cfg] of Object.entries(cast.actors)) {
    const fig = createFigure3({ ...cfg, rig: "d" }, figShared);
    scene.add(fig.root);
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
    scene,
  });

  const FIST = { R: [0.012, -0.071, 0], L: [-0.012, -0.071, 0] };
  const fistWorld = (fig, hand) => {
    fig.root.updateMatrixWorld(true);
    const hn = hand === "L" ? fig.handL : fig.handR;
    hn.updateWorldMatrix(true, false);
    return new THREE.Vector3(...FIST[hand]).applyMatrix4(hn.matrixWorld);
  };

  function evaluateAt(t) {
    for (const [id, tr] of motionTracks) {
      const fig = figures.get(id);
      const res = evalTrack(tr, t);
      applyTrackResult(fig, res);
      if (fig.setHands) fig.setHands(res.hands ?? undefined);
    }
    wave7.update(t);
    const occupied = new Map();
    wave7.applyTwoHandAndHands(t, occupied, new Map());
    scene.updateMatrixWorld(true);
  }

  const checks = [];
  let bad = 0;
  const check = (name, ok, detail) => {
    checks.push({ name, ok, detail });
    if (!ok) bad++;
  };

  // Sample across 30 fps for continuous invariants:
  // 1) Held grip error <= 2 cm
  // 2) No unheld movement (> 1 mm when stationary on surface)
  // 3) Surface resting error <= 5 mm
  // 4) Two-hand grip2 IK error <= 2 cm
  let maxHeldErr = 0;
  let maxGrip2Err = 0;
  let maxUnheldPop = 0;
  let maxSurfErr = 0;
  const prevUnheld = new Map();

  const FPS = 30;
  const totalF = Math.round(DURATION * FPS);
  for (let f = 0; f <= totalF; f++) {
    const t = f / FPS;
    evaluateAt(t);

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
        if (err > maxHeldErr) maxHeldErr = err;
      } else if (act.mode === "world" || act.mode === "place") {
        // Check resting bottom vs surface height
        const restOff = surfaceRestOffset(entry.item, null);
        const bottomY = entry.wrapper.position.y - restOff;
        const targetY = act.mode === "place"
          ? (act.state.place === "shelf1" ? 0.975 : 0.75)
          : (act.state.world?.[1] || 0);
        const surfErr = Math.abs(bottomY - targetY);
        if (surfErr > maxSurfErr) maxSurfErr = surfErr;

        // Check no jump when not held (keyed to mode + t state)
        const prev = prevUnheld.get(entry.id);
        const stateKey = `${act.mode}:${act.state.t}`;
        if (prev && prev.key === stateKey) {
          const jump = prev.pos.distanceTo(entry.wrapper.position);
          if (jump > maxUnheldPop) maxUnheldPop = jump;
        }
        prevUnheld.set(entry.id, { key: stateKey, pos: entry.wrapper.position.clone() });
      } else {
        prevUnheld.delete(entry.id);
      }
    }

    // Check active grip2 two-hand IK
    for (const w of wave7.grip2Windows) {
      if (t >= w.t0 && t < w.t1) {
        const fig = figures.get(w.actor);
        const entry = wave7.itemsById.get(w.itemId);
        const fw = fistWorld(fig, w.hand);
        const gw = new THREE.Vector3();
        itemsApi.getAnchorWorld(entry.item, w.anchor, gw);
        const err = fw.distanceTo(gw);
        if (err > maxGrip2Err) maxGrip2Err = err;
      }
    }
  }

  check("held_grip_<=_2cm", maxHeldErr <= 0.02, `max=${(maxHeldErr * 1000).toFixed(3)} mm`);
  check("unheld_no_jump", maxUnheldPop <= 0.001, `max=${(maxUnheldPop * 1000).toFixed(3)} mm`);
  check("surface_rest_<=_5mm", maxSurfErr <= 0.005, `max=${(maxSurfErr * 1000).toFixed(3)} mm`);
  check("grip2_ik_<=_2cm", maxGrip2Err <= 0.02, `max=${(maxGrip2Err * 1000).toFixed(3)} mm`);

  // Specific milestone checks:
  // A) can1 stowed -> hidden & bag1 fill rises
  evaluateAt(0.5);
  const bagFill0 = wave7.itemsById.get("bag1").fill;
  const canVis0 = wave7.itemsById.get("can1").wrapper.visible;
  evaluateAt(2.6);
  const bagFill26 = wave7.itemsById.get("bag1").fill;
  const canVis26 = wave7.itemsById.get("can1").wrapper.visible;
  check("can_shelf_to_bag", canVis0 === true && !canVis26 && bagFill26 > bagFill0, `vis@0.5=${canVis0} vis@2.6=${canVis26} fill:${bagFill0}->${bagFill26}`);

  // B) cab1 drawer_1 follows hand during door_pull (`by: { actor, clip }`)
  const cab = wave7.placesById.get("cab1");
  const drawerNode = cab.item.innerNode("drawer_1");
  const drawerKeys = wave7.itemKeys.getKeys("cab1", "drawer_1") || [];
  evaluateAt(4.3);
  const drw0 = new THREE.Vector3();
  drawerNode.getWorldPosition(drw0);
  evaluateAt(5.5);
  const drw1 = new THREE.Vector3();
  drawerNode.getWorldPosition(drw1);
  const slideDist = drw1.z - drw0.z;
  check("drawer_follows_hand", drawerKeys.length >= 4 && slideDist > 0.15, `keys=${drawerKeys.length} slideZ=${slideDist.toFixed(3)} m`);

  // C) bottle1 handed over (`give` actor A -> actor B via `t: "clip"`)
  evaluateAt(9.2);
  const bHolderBefore = wave7.itemsById.get("bottle1").active?.actor;
  evaluateAt(10.0);
  const bHolderAfter = wave7.itemsById.get("bottle1").active?.actor;
  evaluateAt(12.2);
  const bStateEnd = wave7.itemsById.get("bottle1").active?.mode;
  check("bottle_give_and_put", bHolderBefore === "you" && bHolderAfter === "rhona" && bStateEnd === "place", `${bHolderBefore}->${bHolderAfter}->${bStateEnd}`);

  // D) hammer1 drawn from belt
  evaluateAt(12.2);
  const hMode0 = wave7.itemsById.get("hammer1").active?.mode;
  evaluateAt(13.0);
  const hMode1 = wave7.itemsById.get("hammer1").active?.mode;
  check("hammer_draw_belt", hMode0 === "stow" && hMode1 === "hand", `${hMode0}->${hMode1}`);

  // E) Seek-safe determinism: evaluate A -> B -> C -> A and diff exact transforms
  const snapshotState = () => {
    const out = {};
    for (const entry of wave7.entries) {
      out[entry.id] = {
        vis: entry.wrapper.visible,
        pos: entry.wrapper.position.toArray(),
        quat: entry.wrapper.quaternion.toArray(),
        fill: entry.fill,
      };
    }
    const dw = new THREE.Vector3();
    drawerNode.getWorldPosition(dw);
    out._drawer = dw.toArray();
    out._youL = fistWorld(figures.get("you"), "L").toArray();
    return out;
  };
  evaluateAt(5.2);
  const snapA1 = snapshotState();
  evaluateAt(1.1);
  evaluateAt(13.2);
  evaluateAt(5.2);
  const snapA2 = snapshotState();

  let seekDiff = 0;
  for (const id of Object.keys(snapA1)) {
    const a = snapA1[id], b = snapA2[id];
    if (Array.isArray(a)) {
      for (let i = 0; i < a.length; i++) seekDiff = Math.max(seekDiff, Math.abs(a[i] - b[i]));
    } else {
      if (a.vis !== b.vis) seekDiff = Math.max(seekDiff, 1);
      if (a.fill !== b.fill) seekDiff = Math.max(seekDiff, Math.abs(a.fill - b.fill));
      if (a.vis && b.vis) {
        for (let i = 0; i < 3; i++) seekDiff = Math.max(seekDiff, Math.abs(a.pos[i] - b.pos[i]));
        let dPos = 0, dNeg = 0;
        for (let i = 0; i < 4; i++) {
          dPos = Math.max(dPos, Math.abs(a.quat[i] - b.quat[i]));
          dNeg = Math.max(dNeg, Math.abs(a.quat[i] + b.quat[i]));
        }
        seekDiff = Math.max(seekDiff, Math.min(dPos, dNeg));
      }
    }
  }
  check("seek_deterministic", seekDiff < 1e-6, `maxDiff=${seekDiff.toExponential(2)}`);

  for (const c of checks) {
    console.log(`[${c.ok ? "PASS" : "FAIL"}] ${c.name}: ${c.detail}`);
  }
  if (bad) process.exit(1);
  console.log("[H3 WAVE7 CORE PROBE] ALL PASS");
}
