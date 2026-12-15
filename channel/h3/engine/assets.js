import * as THREE from "../vendor/three.module.js";
import { crowdOutfits } from "./wardrobe-context.js";
import { outfitLook } from "./wardrobe.js";
import { GLTFLoader } from "../vendor/addons/loaders/GLTFLoader.js";

/**
 * Sculpted parts for rig v3 variant D (cap, shoe, fist, open hand shapes, claw, backpack, hood, the skinned hoodie, tee, long-sleeved shirt, coat, jacket, robe, coverall and trousers): GLB files written by
 * `pipeline/h3/blender/build_assets.py`, authored in rig coordinates in the local frame of the joint each
 * part hangs on. Loading is async, figures are built sync: call `await preloadRigAssets(names)` before the
 * first `createFigure3` (the director loads `rigAssetsFor(cast, scene)`, the viewer everything); a part that is not loaded falls back to the
 * procedural shape in rig3.js.
 */
// always loaded for a rig-D cast
export const RIG_BASE_ASSETS = ["cap", "shoe", "fist", "claw", "backpack"];
// hand shapes of the living ("fist" is the base asset) and of the dead ("claw" is the base asset): shape name -> asset
export const HAND_SHAPE_ASSETS = {
  open: "hand", flat: "hand_flat", spread: "hand_spread", point: "hand_point", thumb: "hand_thumb", two: "hand_two",
  grip: "hand_grip", pinch: "hand_pinch", trigger: "hand_trigger", cup: "hand_cup", grab: "hand_grab",
};
export const CLAW_SHAPE_ASSETS = { reach: "claw_reach", limp: "claw_limp" };
// garments, only for a cast that wears one (cast key -> assets): one-piece garments with their cloth folds (skinned by
// the engine, skinmesh.js skinAssetGeometry) + the rigid hood that the field-made hoodie falls back to. The dead wear
// the engine's torn tee / coat / trousers, so those three are loaded for the living only.
export const GARMENT_ASSETS = { hoodie: ["hoodie", "hood"], shirt: ["tee"], overalls: ["tee", "trousers"], coat: ["coat"], jacket: ["jacket"], robe: ["robe"], dress: ["dress"], suit: ["suit"], trousers: ["trousers"] };
// things on the back other than the backpack (cast `pack`), and the scarf (cast `scarf`)
export const PACK_ASSETS = { cube: "pack_cube", tank: "pack_tank", tube: "pack_tube" };
// cloth worn over a garment (cast key = asset name), for the living and the dead
export const WORN_ASSETS = ["scarf", "lanyard", "towel", "stole", "apron"];
// cast `sleeves: "long"`: the shirt becomes the long-sleeved one, overalls become the one-piece coverall
export const LONG_SLEEVE_ASSETS = { shirt: ["shirtlong"], overalls: ["coverall"] };
export const RIG_ASSET_NAMES = [...new Set([...RIG_BASE_ASSETS, ...Object.values(HAND_SHAPE_ASSETS), ...Object.values(CLAW_SHAPE_ASSETS), ...Object.values(GARMENT_ASSETS).flat(), ...Object.values(LONG_SLEEVE_ASSETS).flat(), ...Object.values(PACK_ASSETS), ...WORN_ASSETS, "scarf_hoodie"])];

const ASSETS = new Map(); // name -> { part name -> BufferGeometry }
const LOADING = new Map(); // name -> promise

const AXIS = ["getX", "getY", "getZ", "getW"];
function floatAttribute(a, unit = false) {
  if (a.array instanceof Float32Array && !a.isInterleavedBufferAttribute && !a.normalized) return a;
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) {
    let len = 0;
    for (let c = 0; c < a.itemSize; c++) {
      const v = a[AXIS[c]](i);
      out[i * a.itemSize + c] = v;
      len += v * v;
    }
    if (unit && len > 0) {
      len = Math.sqrt(len);
      for (let c = 0; c < a.itemSize; c++) out[i * a.itemSize + c] /= len;
    }
  }
  return new THREE.BufferAttribute(out, a.itemSize);
}

function loadRigAsset(name) {
  if (LOADING.has(name)) return LOADING.get(name);
  const job = (async () => {
    try {
      const gltf = await new GLTFLoader().loadAsync(new URL(`../models/${name}.glb`, import.meta.url).href);
      const parts = {};
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        const g = o.geometry.clone();
        // the models are stored compact (build_assets.py pack_glb: 16-bit positions with the scale on the node,
        // 8-bit normals and shading); the engine works on plain floats in the part's own space
        for (const key of Object.keys(g.attributes)) g.setAttribute(key, floatAttribute(g.attributes[key], key === "normal"));
        g.applyMatrix4(o.matrixWorld);
        // keep only what the engine shades with: position + normal (+ the baked crease shading, when the part has it)
        // (_rigid: the share of a skinned garment's vertex that follows the chest only)
        for (const key of Object.keys(g.attributes)) if (key !== "position" && key !== "normal" && key !== "color" && key !== "_rigid" && key !== "_skirt") g.deleteAttribute(key);
        parts[o.name] = g;
      });
      ASSETS.set(name, parts);
    } catch (err) {
      console.warn(`[H3] rig asset "${name}" not loaded, using the procedural part`, err);
    }
  })();
  LOADING.set(name, job);
  return job;
}

/** load the named assets (default: all of them); already requested ones are not fetched twice */
export function preloadRigAssets(names = RIG_ASSET_NAMES) {
  return Promise.all(names.map(loadRigAsset));
}

/**
 * The assets a production needs: the base set + only the hand shapes its cast and scene name
 * (cast `hands`, track `hands`; all of them for a motion actor), the pistol hand for an armed actor, the slack claw for the dead.
 */
export function rigAssetsFor(castEntries, sceneSpec = null) {
  const names = new Set(RIG_BASE_ASSETS);
  const zombies = new Set();
  const want = (h, zombie = false) => {
    for (const shape of typeof h === "string" ? [h] : h ? [h.L, h.R] : []) {
      if (zombie && (shape === "flat" || shape === "spread")) names.add(CLAW_SHAPE_ASSETS.reach);
      const asset = HAND_SHAPE_ASSETS[shape] || CLAW_SHAPE_ASSETS[shape];
      if (asset) names.add(asset);
    }
  };
  for (const [id, actor] of [...castEntries,...crowdOutfits(sceneSpec?.crowds)]) {
    const cfg = outfitLook(actor);
    if (cfg.zombie) zombies.add(id);
    want(cfg.hands, cfg.zombie);
    if (!cfg.zombie && !cfg.hands) {
      want("open");
      want("cup");
    }
    if (cfg.pistol) names.add(HAND_SHAPE_ASSETS.trigger);
    if (cfg.zombie) names.add(CLAW_SHAPE_ASSETS.limp);
    if (cfg.backpack && PACK_ASSETS[cfg.pack]) names.add(PACK_ASSETS[cfg.pack]);
    for (const asset of WORN_ASSETS) if (cfg[asset]) names.add(asset);
    if (cfg.scarf && cfg.hoodie) names.add("scarf_hoodie"); // the wider winding that goes over the hood's collar
    const torn = cfg.zombie && cfg.clothingDamage == null && !cfg.wardrobeEvents?.length;
    const long = cfg.sleeves === "long" && !torn;
    for (const [key, assets] of Object.entries(GARMENT_ASSETS)) {
      if (!cfg[key] || (torn && key !== "hoodie")) continue;
      for (const asset of (long && LONG_SLEEVE_ASSETS[key]) || assets) names.add(asset);
    }
  }
  for (const [id,spec] of Object.entries(sceneSpec?.actors || {})) {
    const zombie = zombies.has(id);
    for (const seg of spec.tracks || []) want(seg.hands, zombie);
    // a motion actor: its clips name hand shapes as they go (point, cup, flat …), so every shape is loaded
    const motion = spec.motion;
    if (!motion) continue;
    for (const asset of Object.values(HAND_SHAPE_ASSETS)) names.add(asset);
    // A turning actor is still living in cast.json. Both the build and runtime
    // must include the zombie variants before the motion track is compiled.
    const turns = segs => segs?.some(s => /^turn_(fast|slow|wake)$/.test(s.clip));
    if (zombie || turns(motion.segs) || turns(motion.upper) || motion.layers?.some(layer => turns(layer.segs)))
      for (const asset of Object.values(CLAW_SHAPE_ASSETS)) names.add(asset);
  }
  return [...names];
}

/** → { part name: BufferGeometry } or null when the asset is not loaded */
export function rigAsset(name) {
  return ASSETS.get(name) || null;
}

/** one mesh per part, material chosen by part name; materialFor(part, hasColor) — hasColor = the part carries baked crease shading */
export function rigAssetMeshes(name, materialFor) {
  const parts = rigAsset(name);
  if (!parts) return null;
  const g = new THREE.Group();
  for (const [part, geo] of Object.entries(parts)) {
    const m = new THREE.Mesh(geo, materialFor(part, !!geo.attributes.color));
    m.castShadow = true;
    g.add(m);
  }
  return g;
}
