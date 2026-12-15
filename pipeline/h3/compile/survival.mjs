// S3 Wave 7 Survival Life Kit Compiler (`pipeline/h3/compile/survival.mjs`):
// Compiles rows 50–58 (`lexicon.mjs` `VERBS` entries with `v.survival`):
//   - Picks target furniture / opening / item from `world.prefabs`, `set.marks`, or the place's dressing pool
//   - Stands / seats actors at exact working spots (drawer front ~0.45 m, window side ~0.55 m, desk chair, etc.)
//   - Emits `scene.placedItems`, Wave 7 `scene.items` (`{ id, kit, at }`), `actors[id].motion.items`,
//     `scene.itemKeys` (`by: { actor, clip }` + cap/lid curves), `world.prefabs` (`board_up` / `tipped_furniture`),
//     and `scene.fx` (`fire` at flame events)
//   - Loops cyclic/pose clips cleanly over `[l.a, l.b]`, adds `hand_tremble` additive layers (`motion.add`),
//     pairs `zip_tie_wrists` + `zip_tied` / `bandage_other` / `drink_share` / `untie` at fixed spacing,
//     respects `p.hands` from `compile/props.mjs`, and reports missing targets/items via `gap()`.
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "../../lib/common.mjs";
import { reserveHand } from "./loot-hands.mjs";
import { VERBS, NEGATED } from "./lexicon.mjs";
import { isWorn, wornState } from "../../../channel/h3/engine/restraint-state.js";
import { scheduleReaction, zombieCue } from "./zombie-restraints.mjs";
import { createRestraintPlan, restraintRequest } from "./restraints.mjs";
import { getItemSize } from "./building-prefabs.mjs";
import { placeKey, words, defaultStowMount } from "./layout.mjs";

const r3 = (x) => Math.round(x * 1000) / 1000;
const dist2 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const yawTo = (a, b) => r3(Math.atan2(b[0] - a[0], b[1] - a[1]));
const normRad = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const PAIR_GAP_M = 0.85;
const SHARE_GAP_M = 0.90;

const NEGATED_SURVIVAL = /\b(don't|doesn't|do not|does not|never|won't|can't|cannot|refuses?\s+to)\s+(\w+\s+)?(open|opens|shut|shuts|close|closes|board|boards|hammer|hammers|nail|nails|chain|chains|tie|ties|tape|tapes|eat|eats|drink|drinks|cook|cooks|light|lights|sleep|sleeps|wake|wakes|watch|watches|look|looks|tally|tallies|bandage|bandages|wash|washes|sharpen|sharpens|clean|cleans|write|writes|read|reads|type|types|click|clicks|scroll|scrolls|radio|radios|load|loads|count|counts|zip[- ]?tie|zip[- ]?ties|untie|unties|check|checks|rummage|rummages|stuff|stuffs|wedge|wedges|tip|tips|stack|stacks)\b/i;

/** Clip specs for all 69 Wave 7 survival moves (rows 50–58). */
export const SURVIVAL_CLIP_META = {
  // Row 50 — search furniture
  take_drawer: { row: 50, mode: "full", dur: 1.65, stand: true, hands: ["R"], furniture: ["filing_cabinet","desk"], standDist: .46, mayTake:true },
  take_braced: { row: 50, mode: "full", dur: 1.65, stand: true, hands: ["R"], furniture: ["wardrobe","metal_locker","fridge"], standDist: .4, mayTake:true },
  open_drawer_low:  { row: 50, mode: "full", dur: 1.85, loop: false, stand: true, hands: ["R"], furniture: ["filing_cabinet", "desk"], joint: "drawer_1", standDist: 0.45 },
  open_drawer_mid:  { row: 50, mode: "full", dur: 1.50, loop: false, stand: true, hands: ["R"], furniture: ["desk", "filing_cabinet"], joint: "drawer_1", standDist: 0.45 },
  open_drawer_high: { row: 50, mode: "full", dur: 1.45, loop: false, stand: true, hands: ["R"], furniture: ["filing_cabinet", "desk"], joint: "drawer_1", standDist: 0.47 },
  shut_drawer:      { row: 50, mode: "full", dur: 1.15, loop: false, stand: true, hands: ["R"], furniture: ["filing_cabinet", "desk"], joint: "drawer_1", standDist: 0.47, closeJoint: true },
  shut_drawer_hip:  { row: 50, mode: "full", dur: 1.00, loop: false, stand: true, hands: ["R"], furniture: ["filing_cabinet", "desk"], joint: "drawer_1", standDist: 0.45, closeJoint: true },
  rummage_drawer:   { row: 50, mode: "full", dur: 2.20, loop: true,  stand: true, hands: ["R", "L"], furniture: ["filing_cabinet", "desk"], standDist: 0.46 },
  open_cabinet:     { row: 50, mode: "full", dur: 2.30, loop: false, stand: true, hands: ["R", "L"], furniture: ["wardrobe", "bookcase", "filing_cabinet"], joint: "doors", standDist: 0.45 },
  open_fridge:      { row: 50, mode: "full", dur: 2.20, loop: false, stand: true, hands: ["L"], furniture: ["fridge"], joint: "door", standDist: 0.48 },
  open_locker:      { row: 50, mode: "full", dur: 2.00, loop: false, stand: true, hands: ["R"], furniture: ["metal_locker", "gun_locker", "safe", "display_case"], joint: "door", standDist: 0.49 },
  search_shelf:     { row: 50, mode: "upper", dur: 2.80, loop: false, stand: true, hands: ["R"], furniture: ["shop_shelf", "bookcase"], standDist: 0.43, mayTake: true },
  check_under:      { row: 50, mode: "full", dur: 3.20, loop: false, stand: true, hands: ["R", "L"], furniture: ["bed", "desk", "table", "sofa"], standDist: 0.55 },

  // Row 51 — search things
  rummage_bag:      { row: 51, mode: "full", dur: 2.20, loop: true,  stand: false, hands: ["R", "L"], needBag: true },
  stuff_bag:        { row: 51, mode: "full", dur: 1.65, loop: false, stand: true,  hands: ["R", "L"], needBag: true },
  bag_on:           { row: 51, mode: "full", dur: 1.85, loop: false, stand: true,  hands: ["R", "L"], needBag: true },
  bag_off:          { row: 51, mode: "full", dur: 1.75, loop: false, stand: true,  hands: ["R", "L"], needBag: true },
  read_label:       { row: 51, mode: "full", dur: 2.30, loop: false, stand: true,  hands: ["R"], reqItem: { ids: ["food_can", "bottle", "first_aid"], label: "can or bottle" } },
  search_body:      { row: 51, mode: "full", dur: 3.40, loop: false, stand: true,  hands: ["R", "L"], needBody: true },
  count_supplies:   { row: 51, mode: "full", dur: 2.60, loop: false, stand: true,  hands: ["R"], furniture: ["table", "desk", "shop_shelf", "crate"], standDist: 0.42 },

  // Row 52 — fortify
  hold_board:       { row: 52, mode: "full", dur: 2.80, loop: true,  stand: true,  hands: ["R", "L"], opening: "window|door", reqItem: { ids: ["plank"], label: "plank / board" } },
  hammer_nail:      { row: 52, mode: "full", dur: 2.30, loop: false, stand: true,  hands: ["R", "L"], opening: "window|door", reqItem: { ids: ["hammer"], label: "hammer" }, boardY: 1.223 },
  hammer_nail_high: { row: 52, mode: "full", dur: 2.40, loop: false, stand: true,  hands: ["R", "L"], opening: "window|door", reqItem: { ids: ["hammer"], label: "hammer" }, boardY: 1.700 },
  wedge_chair:      { row: 52, mode: "full", dur: 2.20, loop: false, stand: true,  hands: ["R", "L"], opening: "door", furniture: ["chair", "office_chair"] },
  tip_furniture:    { row: 52, mode: "full", dur: 2.00, loop: false, stand: true,  hands: ["R", "L"], furniture: ["filing_cabinet", "bookcase", "shop_shelf", "wardrobe", "table", "desk"], standDist: 0.45 },
  stack_lift:       { row: 52, mode: "full", dur: 2.20, loop: false, stand: true,  hands: ["R", "L"], furniture: ["chair", "table", "desk", "crate"] },
  test_barricade:   { row: 52, mode: "full", dur: 1.60, loop: false, stand: true,  hands: ["R", "L"], opening: "door|window" },
  peek_gap:         { row: 52, mode: "full", dur: 3.40, loop: true,  stand: true,  hands: ["R", "L"], opening: "window|door" },

  // Row 53 — chains & ties
  chain_handles:    { row: 53, mode: "full", dur: 3.00, loop: false, stand: true,  hands: ["R", "L"], opening: "door", reqItem: { ids: ["cutters_lock"], variants: ["chain"], label: "chain" } },
  tie_rope:         { row: 53, mode: "full", dur: 2.20, loop: false, stand: true,  hands: ["R", "L"], reqItem: { ids: ["rope"], label: "rope" } },
  tape_wrap:        { row: 53, mode: "full", dur: 2.40, loop: false, stand: true,  hands: ["R", "L"], reqItem: { ids: ["duct_tape"], label: "duct tape" } },

  // Row 54 — food & fire
  eat_can:          { row: 54, mode: "upper", dur: 2.20, loop: true, stand: true,  hands: ["L", "R"], reqItem: { ids: ["food_can"], label: "food can" } },
  eat_hands:        { row: 54, mode: "upper", dur: 2.40, loop: true, stand: true,  hands: ["R"] },
  drink_bottle:     { row: 54, mode: "upper", dur: 3.40, loop: false, stand: true, hands: ["R"], reqItem: { ids: ["bottle"], label: "bottle" } },
  drink_share:      { row: 54, mode: "upper", dur: 2.60, loop: false, stand: true, hands: ["R"], reqItem: { ids: ["bottle"], label: "bottle" }, pair: "take_from", pairGap: SHARE_GAP_M },
  cook_stir:        { row: 54, mode: "full", dur: 1.60, loop: true,  stand: false, hands: ["R", "L"], furniture: ["stove", "camp_stove"], standDist: 0.43 },
  light_match:      { row: 54, mode: "upper", dur: 2.20, loop: false, stand: true, hands: ["R", "L"], reqItem: { ids: ["fire_starter"], variants: ["match", "matchbox"], label: "matches" }, fxAtU: 0.34, fxDur: 4.0 },
  light_lighter:    { row: 54, mode: "upper", dur: 1.60, loop: false, stand: true, hands: ["R", "L"], reqItem: { ids: ["fire_starter"], variants: ["lighter"], label: "lighter" }, fxAtU: 0.46, fxDur: 4.0 },
  light_lantern:    { row: 54, mode: "upper", dur: 2.60, loop: false, stand: true, hands: ["L", "R"], reqItem: { ids: ["camp_cook"], variants: ["lantern"], label: "lantern" }, fxAtU: 0.62, fxDur: 12.0 },

  // Row 55 — rest & watch
  bedroll_lay:      { row: 55, mode: "full", dur: 2.60, loop: false, stand: false, hands: ["R", "L"], reqItem: { ids: ["blanket"], variants: ["sleeping_bag", "blanket"], label: "sleeping bag / bedroll" } },
  sleep_side:       { row: 55, mode: "full", dur: 7.20, loop: true,  stand: false, hands: [] },
  sleep_back:       { row: 55, mode: "full", dur: 7.20, loop: true,  stand: false, hands: [] },
  wake_start:       { row: 55, mode: "full", dur: 1.10, loop: false, stand: false, hands: [] },
  wake_slow:        { row: 55, mode: "full", dur: 2.60, loop: false, stand: false, hands: [] },
  keep_watch_sit:   { row: 55, mode: "full", dur: 5.60, loop: true,  stand: false, hands: ["R", "L"], furniture: ["chair", "office_chair", "sofa", "bed"], seat: true },
  look_out_window:  { row: 55, mode: "full", dur: 4.40, loop: true,  stand: true,  hands: ["R", "L"], opening: "window" },
  rest_head_hands:  { row: 55, mode: "full", dur: 4.80, loop: true,  stand: false, hands: ["R", "L"], furniture: ["chair", "office_chair", "sofa", "bed"], optionalSeat: true },
  tally_wall:       { row: 55, mode: "full", dur: 1.80, loop: false, stand: true,  hands: ["R"], wallTarget: true },

  // Row 56 — care & tools
  bandage_self:     { row: 56, mode: "upper", dur: 2.00, loop: true, stand: true, hands: ["R", "L"], reqItem: { ids: ["first_aid"], variants: ["bandage", "box", "doctor_bag"], label: "bandage" } },
  bandage_other:    { row: 56, mode: "upper", dur: 2.00, loop: true, stand: true, hands: ["R", "L"], reqItem: { ids: ["first_aid"], variants: ["bandage", "box", "doctor_bag"], label: "bandage" }, pair: "reach_forward", pairGap: PAIR_GAP_M },
  wash_face:        { row: 56, mode: "upper", dur: 3.20, loop: false, stand: true, hands: ["R", "L"], reqItem: { ids: ["bottle"], label: "water bottle" } },
  sharpen_blade:    { row: 56, mode: "upper", dur: 1.30, loop: true, stand: true, hands: ["R", "L"], reqItem: { ids: ["knife", "axe", "sword"], label: "blade" } },
  clean_gun:        { row: 56, mode: "full", dur: 2.80, loop: true,  stand: false, hands: ["R", "L"], reqItem: { ids: ["pistol", "carbine", "shotgun", "hunting_rifle"], label: "firearm" }, furniture: ["chair", "office_chair", "sofa"], optionalSeat: true },
  write_notebook:   { row: 56, mode: "upper", dur: 2.20, loop: true, stand: true, hands: ["L", "R"], reqItem: { ids: ["paperwork"], variants: ["notebook", "logbook", "clipboard"], label: "notebook" } },
  read_map_table:   { row: 56, mode: "full", dur: 3.60, loop: true,  stand: true, hands: ["R", "L"], furniture: ["table", "desk"], standDist: 0.42 },

  // Row 57 — fine hands
  type_keyboard:    { row: 57, mode: "upper", dur: 1.60, loop: true, stand: false, hands: ["R", "L"], furniture: ["desktop_pc", "desk"], deskSit: true },
  mouse_click:      { row: 57, mode: "upper", dur: 1.80, loop: true, stand: false, hands: ["R", "L"], furniture: ["desktop_pc", "desk"], deskSit: true },
  scroll_phone:     { row: 57, mode: "upper", dur: 1.80, loop: true, stand: true,  hands: ["L", "R"], reqItem: { ids: ["phone"], label: "phone" } },
  radio_talk:       { row: 57, mode: "upper", dur: 2.80, loop: true, stand: true,  hands: ["R"], reqItem: { ids: ["radio"], label: "radio" } },
  load_magazine:    { row: 57, mode: "upper", dur: 1.50, loop: true, stand: true,  hands: ["L", "R"], reqItem: { ids: ["ammo_kit", "pistol", "carbine", "shotgun", "hunting_rifle"], label: "magazine / ammo" } },
  hand_tremble:     { row: 57, mode: "add",   dur: 0.80, loop: true, stand: false, hands: [] },
  count_rounds:     { row: 57, mode: "upper", dur: 2.20, loop: true, stand: true,  hands: ["L", "R"], reqItem: { ids: ["ammo_kit", "pistol", "carbine", "shotgun", "hunting_rifle"], label: "ammo / rounds" } },

  // Row 58 — restraint + get-ups
  zip_tie_wrists:   { row: 58, mode: "full", dur: 2.60, loop: false, stand: true, hands: ["R", "L"], reqItem: { ids: ["zip_tie", "rope"], label: "zip tie" }, pair: "zip_tied", pairGap: PAIR_GAP_M },
  zip_tied:         { row: 58, mode: "full", dur: 2.60, loop: false, stand: true, hands: ["R", "L"] },
  bound_stand:      { row: 58, mode: "full", dur: 4.40, loop: true,  stand: true, hands: ["R", "L"] },
  bound_sit:        { row: 58, mode: "full", dur: 4.80, loop: true,  stand: false, hands: ["R", "L"], furniture: ["chair", "office_chair", "sofa"], optionalSeat: true },
  bound_walk:       { row: 58, mode: "full", dur: 1.15, loop: true,  stand: false, hands: ["R", "L"] },
  cuff_to_rail:     { row: 58, mode: "full", dur: 4.20, loop: true,  stand: true,  hands: ["R", "L"], opening: "door|cell" },
  untie:            { row: 58, mode: "full", dur: 2.20, loop: false, stand: true,  hands: ["R", "L"], pair: "idle_alert", pairGap: PAIR_GAP_M },
  hug_knees_up:     { row: 58, mode: "full", dur: 1.75, loop: false, stand: false, hands: [] },
  sit_wall_up:      { row: 58, mode: "full", dur: 1.85, loop: false, stand: false, hands: [] },
};

const KIT_DEFAULT_VARIANTS = {
  food_can: "can",
  bottle: "water",
  bag: "duffel",
  plank: "plank",
  hammer: "claw",
  cutters_lock: "chain",
  rope: "coil",
  duct_tape: "roll",
  camp_cook: "lantern",
  fire_starter: "lighter",
  blanket: "sleeping_bag",
  first_aid: "bandage",
  paperwork: "notebook",
  phone: "phone",
  radio: "walkie",
  ammo_kit: "mag_pistol",
  zip_tie: "standard",
  cutlery: "spoon",
};

function readPoolCandidates({ placeName, entry, outDir, ep, setsLocal = false }) {
  const candidates = [];
  if (!placeName) return candidates;
  const pk = placeKey(placeName).replace(/[^a-z0-9]+/gi, "_").toLowerCase();
  const siteId = entry?.site || null;
  const canon = siteId && /^H3-E0\d\d$/.test(String(ep?.episode_id || "")) && !setsLocal;
  const files = [];
  if (siteId && canon) {
    files.push(path.join(ROOT, "channel", "atlas", "sets", siteId, `${pk}.json`));
    const rDir = path.join(ROOT, "channel", "atlas", "sets", siteId, "rooms");
    if (fs.existsSync(rDir)) {
      for (const f of fs.readdirSync(rDir)) if (f.endsWith(".json")) files.push(path.join(rDir, f));
    }
  }
  if (outDir) {
    files.push(path.join(outDir, "sets", `${siteId || "place"}__${pk}.json`));
    const sDir = path.join(outDir, "sets");
    if (fs.existsSync(sDir)) {
      for (const f of fs.readdirSync(sDir)) if (f.startsWith(`${siteId || "place"}__room__`) && f.endsWith(".json")) files.push(path.join(sDir, f));
    }
  }
  for (const fp of files) {
    if (!fs.existsSync(fp)) continue;
    try {
      const data = JSON.parse(fs.readFileSync(fp, "utf8"));
      for (const c of data?.pool || []) candidates.push(c);
    } catch { /* ignore */ }
  }
  return candidates;
}

function recordStateRemove({ stateFile, poolId }) {
  if (!stateFile || !poolId) return;
  let state = {};
  if (fs.existsSync(stateFile)) {
    try { state = JSON.parse(fs.readFileSync(stateFile, "utf8")); } catch { state = {}; }
  }
  state.remove = Array.isArray(state.remove) ? state.remove : [];
  if (!state.remove.includes(poolId)) state.remove.push(poolId);
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));
}

function isZoneContains(Z, pt, pad = 0.35) {
  return pt[0] >= Z.x0 + pad && pt[0] <= Z.x1 - pad && pt[1] >= Z.z0 + pad && pt[1] <= Z.z1 - pad;
}

function clampToZones(pt, zones, pad = 0.35) {
  const list = [...(zones?.values?.() || [])];
  if (!list.length) return [r3(pt[0]), r3(pt[1])];
  const inside = list.find((Z) => isZoneContains(Z, pt, 0.05));
  const Z = inside || list.reduce((best, z) => {
    const cx = (z.x0 + z.x1) * 0.5, cz = (z.z0 + z.z1) * 0.5;
    const d = Math.hypot(pt[0] - cx, pt[1] - cz);
    return !best || d < best.d ? { z, d } : best;
  }, null)?.z;
  if (!Z) return [r3(pt[0]), r3(pt[1])];
  return [
    r3(Math.min(Z.x1 - pad, Math.max(Z.x0 + pad, pt[0]))),
    r3(Math.min(Z.z1 - pad, Math.max(Z.z0 + pad, pt[1]))),
  ];
}

function findNamedActor(text, people, excludeId = null) {
  const low = String(text || "").toLowerCase();
  for (const p of people) {
    if (p.id === excludeId) continue;
    const names = [p.id, p.char?.name, p.char?.who, p.extraName].filter(Boolean);
    if (names.some((n) => new RegExp(`\\b${String(n).toLowerCase().replace(/[^a-z0-9 ]/g, "")}\\b`).test(low))) return p;
  }
  return null;
}

function fixtureKindMatch(sp, wantVariants) {
  if (!sp) return false;
  if (sp.type === "kit_item") {
    const v = sp.params?.variant || sp.item;
    return wantVariants.includes(v) || wantVariants.includes(sp.item);
  }
  if (sp.type === "booking_desk") return wantVariants.includes("desk") || wantVariants.includes("table");
  if (sp.type === "holding_bench") return wantVariants.includes("chair") || wantVariants.includes("sofa");
  return false;
}

function markMatchesVariants(m, wantVariants) {
  const txt = `${m.id} ${m.name || ""} ${m.kind || ""} ${m.itemSpec?.id || ""} ${m.itemSpec?.variant || ""}`.toLowerCase().replace(/[._]/g, " ");
  for (const v of wantVariants) {
    const vw = v.replace(/_/g, " ");
    if (txt.includes(vw)) return v;
    if (v === "filing_cabinet" && /\b(cabinet|drawers?|filing)\b/.test(txt)) return v;
    if (v === "fridge" && /\b(fridge|refrigerator|freezer)\b/.test(txt)) return v;
    if (v === "shop_shelf" && /\b(shelf|shelves|rack)\b/.test(txt)) return v;
    if (v === "metal_locker" && /\b(locker|lockers|safe)\b/.test(txt)) return v;
    if (v === "wardrobe" && /\b(wardrobe|cabinet|cupboard|closet)\b/.test(txt)) return v;
    if (v === "desktop_pc" && /\b(pc|computer|desktop|workstation|monitor)\b/.test(txt)) return v;
    if (v === "stove" && /\b(stove|oven|kitchen)\b/.test(txt)) return v;
    if (v === "bed" && /\b(bed|bunk)\b/.test(txt)) return v;
    if (v === "chair" && /\b(chair|seat|stool)\b/.test(txt)) return v;
    if (v === "table" && /\b(table|counter)\b/.test(txt)) return v;
    if (v === "desk" && /\b(desk)\b/.test(txt)) return v;
  }
  return null;
}

function kitIdForVariant(v) {
  if (/^(fridge|stove|vending|atm)$/.test(v)) return "appliances";
  if (/^(metal_locker|gun_locker|safe|display_case)$/.test(v)) return "locker_safe";
  if (/^(desktop_pc|tv|server_rack|radio_desk)$/.test(v)) return "workstation";
  if (/^(camp_stove|lantern)$/.test(v)) return "camp_cook";
  if (/^(wood|plastic_crate|cardboard)$/.test(v)) return "crate";
  return "furniture";
}

function defaultPosAt(motion, t) {
  let pos = [...(motion?.start?.pos || [0, 0])];
  const segs = [...(motion?.segs || [])].sort((a, b) => a.t0 - b.t0);
  for (const s of segs) {
    if (s.t0 > t) break;
    if (!Array.isArray(s.to)) continue;
    const arr = s.arrive ?? s.t0 + 1;
    if (t >= arr) pos = [...s.to];
    else {
      const k = (t - s.t0) / Math.max(0.01, arr - s.t0);
      pos = [pos[0] + (s.to[0] - pos[0]) * k, pos[1] + (s.to[1] - pos[1]) * k];
      break;
    }
  }
  return pos;
}

function pushUniqueSeg(segs, seg) {
  const t0 = r3(Math.max(0, seg.t0));
  const idx = segs.findIndex((s) => Math.abs(s.t0 - t0) < 0.025);
  const entry = { ...seg, t0 };
  if (idx >= 0) segs[idx] = entry;
  else segs.push(entry);
  segs.sort((a, b) => a.t0 - b.t0);
}

function clearSegsInWindow(segs, a, b) {
  for (let i = segs.length - 1; i >= 0; i--) {
    const s = segs[i];
    if (s.t0 > a + 0.01 && s.t0 < b - 0.01 && !s.to) segs.splice(i, 1);
  }
}

/**
 * Compile Wave 7 survival actions across one stage.
 */
export function compileSurvival({
  scene,
  world,
  cast = null,
  people = [],
  L = [],
  D = 0,
  set = null,
  tr = null,
  at = null,
  busy = null,
  props = [],
  propOut = null,
  subjectOf = null,
  findMark = null,
  gap = null,
  stage = null,
  posAt: posAtFn = null,
  isVehBusyAt = () => false,
  inFight = () => null,
  day = 0,
  placeName = "",
  entry = null,
  outDir = null,
  ep = null,
  setsLocal = false,
} = {}) {
  if (!scene || !world || !L.length) return { count: 0, placedItems: 0, items: 0, itemKeys: 0, boards: 0, tipped: 0, fx: 0 };

  scene.placedItems ||= [];
  scene.items ||= [];
  scene.itemKeys ||= [];
  scene.fx ||= [];
  world.prefabs ||= [];

  const reportGap = (kind, what, line) => {
    if (typeof gap === "function" && stage) gap(stage, { kind, what, at: `${stage.id} ${line?.id || ""}`.trim() });
  };

  const getPosAt = (id, t) => {
    if (typeof posAtFn === "function") {
      const p = posAtFn(id, t);
      if (p) return p;
    }
    return defaultPosAt(scene.actors?.[id]?.motion, t);
  };

  const getSubject = (line) => {
    if (typeof subjectOf === "function") return subjectOf(line, people);
    if (line.dialogue) return people.find((p) => p.id === line.speaker) || null;
    if (/^you\b/i.test(String(line.text || "").trim())) return people.find((p) => p.id === "you") || null;
    return findNamedActor(line.text, people) || null;
  };

  const findMarkLocal = (text, from) => {
    if (typeof findMark === "function") return findMark(text, from);
    if (!set?.marks) return null;
    const tw = new Set(words(text));
    for (const m of set.marks.values()) {
      const mw = words(`${m.id.replace(/_/g, " ")} ${m.name || ""}`);
      if (mw.length && mw.some((w) => tw.has(w))) return { pos: m.stand || [m.x, m.z], label: m.id, face: m.face, kind: m.kind };
    }
    return null;
  };

  const pk = placeName ? placeKey(placeName).replace(/[^a-z0-9]+/gi, "_").toLowerCase() : "";
  const siteId = entry?.site || null;
  const stateFile = outDir && pk ? path.join(outDir, "sets", `${siteId || "place"}__${pk}.state.json`) : null;
  const poolItems = readPoolCandidates({ placeName, entry, outDir, ep, setsLocal });

  // Index existing Wave 7 items & legacy items
  const ensureW7Id = (base) => {
    let idx = 1;
    while (scene.items.some((it) => it.id === `${base}${idx}`) || scene.placedItems.some((it) => it.id === `${base}${idx}`)) idx++;
    return `${base}${idx}`;
  };

  const findOrUpgradeItem = ({ ids, variants = null, holderId = null, preferPlace = null, exactSource = false }) => {
    // 1) Already Wave 7 in scene.items
    for (const it of scene.items) {
      if (!it?.kit) continue;
      if (!ids.includes(it.kit.id)) continue;
      if (isWorn(itemState.get(it.id))) continue;
      if (exactSource && itemState.get(it.id)?.place !== preferPlace.id) continue;
      if (holderId && it.kit.id === "bag" && it.at?.actor && it.at.actor !== holderId) continue;
      if (variants && !variants.includes(it.params?.variant ?? it.kit.params?.variant ?? it.kit.variant ?? KIT_DEFAULT_VARIANTS[it.kit.id])) continue;
      return it;
    }
    // 2) Legacy item in scene.items (from compile/props.mjs) -> upgrade in place to Wave 7 `{ id, kit, at }`
    for (let i = 0; i < scene.items.length; i++) {
      const it = scene.items[i];
      if (it?.kit || propOut?.reservations?.has(it?.name)) continue;
      if (!ids.includes(it?.id)) continue;
      const v = it.params?.variant || KIT_DEFAULT_VARIANTS[it.id] || null;
      if (variants && v && !variants.includes(v)) continue;
      const att0 = (it.attach || [])[0];
      let atSpec = { world: [0, 0, 0, 0] };
      if (att0?.mode === "hand" && att0.actor) atSpec = { actor: att0.actor, hand: att0.hand || "R" };
      else if (att0?.mode === "stow" && att0.actor) atSpec = { actor: att0.actor, mount: att0.mount || "belt_l" };
      else if (att0?.mode === "prefab" && att0.parent) atSpec = { place: att0.parent, slot: att0.anchor === "top" ? "top" : 0 };
      else if (att0?.mode === "world" && Array.isArray(att0.pos)) atSpec = { world: [att0.pos[0], att0.pos[1], att0.pos[2], att0.yaw ?? 0] };
      if (exactSource) {
        if (att0?.actor) continue;
        atSpec = { place:preferPlace.id, slot:preferPlace.slot };
      }
      const w7 = {
        id: ensureW7Id(v || it.id),
        kit: { id: it.id, ...(v ? { variant: v } : {}), ...(it.params ? { params: it.params } : {}) },
        at: atSpec,
      };
      scene.items[i] = w7;
      return w7;
    }
    // 3) Actor loadout (`p.hands`: R, L, stowed, holster)
    const searchOrder = holderId ? [people.find((p) => p.id === holderId), ...people.filter((p) => p.id !== holderId)] : people;
    for (const p of exactSource ? [] : searchOrder.filter(Boolean)) {
      if (p.zombie) continue;
      const h = p.hands || {};
      for (const side of ["R", "L"]) {
        if (!ids.includes(h[side]) || propOut?.reservations?.has(h.props?.[side])) continue;
        const v = h.variants?.[side] || KIT_DEFAULT_VARIANTS[h[side]] || null;
        if (variants && v && !variants.includes(v)) continue;
        const w7 = {
          id: ensureW7Id(v || h[side]),
          kit: { id: h[side], ...(v ? { variant: v } : {}) },
          at: { actor: p.id, hand: side },
        };
        scene.items.push(w7);
        if (cast?.[p.id]?.items) {
          cast[p.id].items = cast[p.id].items.filter((ci) => !(ci.id === h[side] && ci.hand === side));
          if (!cast[p.id].items.length) delete cast[p.id].items;
        }
        return w7;
      }
      for (const st of h.stowed || []) {
        if (!ids.includes(st?.id)) continue;
        const v = st.variant || KIT_DEFAULT_VARIANTS[st.id] || null;
        if (variants && v && !variants.includes(v)) continue;
        const w7 = {
          id: ensureW7Id(v || st.id),
          kit: { id: st.id, ...(v ? { variant: v } : {}) },
          at: { actor: p.id, mount: st.mount || defaultStowMount(st.id, v) },
        };
        scene.items.push(w7);
        return w7;
      }
      if (h.holster && ids.includes(h.holster)) {
        return { _nativeWeapon: true, id: h.holster, actor: p.id, mount: "holster" };
      }
    }
    // 4) Đ4 `props[]`
    for (const pr of props || []) {
      if (!ids.includes(pr?.id) || propOut?.reservations?.has(pr.prop)) continue;
      const v = pr.variant || KIT_DEFAULT_VARIANTS[pr.id] || null;
      if (variants && v && !variants.includes(v)) continue;
      if (exactSource && scene.items.some(it => it.kit?.id === pr.id && it.at?.place === preferPlace.id)) continue;
      const atSpec = preferPlace
        ? { place: preferPlace.id, slot: preferPlace.slot ?? 0 }
        : { world: [r3((getPosAt(holderId || "you", 0)[0] || 0) + 0.4), 0, r3((getPosAt(holderId || "you", 0)[1] || 0) + 0.3), 0] };
      const w7 = {
        id: ensureW7Id(v || pr.id),
        kit: { id: pr.id, ...(v ? { variant: v } : {}), ...(pr.params ? { params: pr.params } : {}) },
        at: atSpec,
      };
      scene.items.push(w7);
      return w7;
    }
    // 5) Dressing pool `kit` items
    for (const c of poolItems) {
      const k = c?.kit;
      if (!k || !ids.includes(k.item)) continue;
      const v = k.params?.variant || KIT_DEFAULT_VARIANTS[k.item] || null;
      if (variants && v && !variants.includes(v)) continue;
      recordStateRemove({ stateFile, poolId: c.id });
      const pos = k.pos || c.at || [0, 0, 0];
      const w7 = {
        id: ensureW7Id(v || k.item),
        kit: { id: k.item, ...(v ? { variant: v } : {}), ...(k.params ? { params: k.params } : {}) },
        at: exactSource ? {place:preferPlace.id,slot:preferPlace.slot} : { world: [r3(pos[0]), r3(pos[1] ?? 0), r3(pos[2]), r3(k.rotY ?? 0)] },
      };
      scene.items.push(w7);
      return w7;
    }
    return null;
  };

  // Track item ownership state in our timeline
  const itemState = new Map(); // itemId -> { mode, actor, hand, mount, place, slot, world }
  const seedItemState = (it) => {
    if (!it?.id || itemState.has(it.id)) return;
    const atSpec = it.at || {};
    if (atSpec.wrists || atSpec.restraint) itemState.set(it.id, wornState(atSpec, 0));
    else if (atSpec.actor && atSpec.hand) itemState.set(it.id, { mode: "hand", actor: atSpec.actor, hand: atSpec.hand });
    else if (atSpec.actor && atSpec.mount) itemState.set(it.id, { mode: "stow", actor: atSpec.actor, mount: atSpec.mount });
    else if (atSpec.item) itemState.set(it.id,{mode:"in_bag",bag:atSpec.item});
    else if (atSpec.place != null) itemState.set(it.id, { mode: "place", place: atSpec.place, slot: atSpec.slot ?? 0 });
    else if (atSpec.world) itemState.set(it.id, { mode: "world", world: atSpec.world });
    else itemState.set(it.id, { mode: "hidden" });
  };
  for (const it of scene.items) if (it?.kit) seedItemState(it);

  const pushActorItemEv = (actorId, ev) => {
    const mot = scene.actors?.[actorId]?.motion;
    if (!mot) return;
    mot.items ||= [];
    mot.items.push(ev);
  };

  const ensureHeldByActor = (actorId, w7Item, hand, tEv) => {
    if (!w7Item || w7Item._nativeWeapon) return;
    seedItemState(w7Item);
    const st = itemState.get(w7Item.id);
    if (st?.mode === "hand" && st.actor === actorId && st.hand === hand) return;
    const timing = typeof tEv === "number" ? { t: r3(tEv) } : tEv;
    if (st?.mode === "stow" && st.actor === actorId) {
      pushActorItemEv(actorId, { ...timing, act: "draw", item: w7Item.id, hand, from: { mount: st.mount } });
    } else if (st?.mode === "in_bag") {
      pushActorItemEv(actorId, { ...timing, act:"draw", item:w7Item.id, hand, from:{item:st.bag} });
    } else if (st?.mode === "place") {
      pushActorItemEv(actorId, { ...timing, act: "take", item: w7Item.id, hand, from: { ...w7Item.at, place: st.place, slot: st.slot ?? 0 } });
    } else if (st?.mode === "world") {
      pushActorItemEv(actorId, { ...timing, act: "take", item: w7Item.id, hand, from: { world: st.world } });
    } else {
      pushActorItemEv(actorId, { ...timing, act: "take", item: w7Item.id, hand, from: w7Item.at || { world: [0, 0, 0, 0] } });
    }
    itemState.set(w7Item.id, { mode: "hand", actor: actorId, hand });
  };

  const releaseItemToRest = (actorId, w7Item, hand, tEv) => {
    if (!w7Item || w7Item._nativeWeapon) return;
    const init = w7Item.at || {};
    if (init.mount) {
      pushActorItemEv(actorId, { t: r3(tEv), act: "stow", item: w7Item.id, hand, to: { mount: init.mount } });
      itemState.set(w7Item.id, { mode: "stow", actor: actorId, mount: init.mount });
    } else if (init.place != null) {
      pushActorItemEv(actorId, { t: r3(tEv), act: "put", item: w7Item.id, hand, to: { place: init.place, slot: init.slot ?? 0 } });
      itemState.set(w7Item.id, { mode: "place", place: init.place, slot: init.slot ?? 0 });
    } else if (init.world) {
      pushActorItemEv(actorId, { t: r3(tEv), act: "put", item: w7Item.id, hand, to: { world: init.world } });
      itemState.set(w7Item.id, { mode: "world", world: init.world });
    }
  };

  // Suspend `resolveActorStances()` armR/armL layers during [tStart, tEnd] so weapon carry poses don't fight survival clips
  const suspendConflictingHands = (actorId, handsNeeded, tStart, tEnd) => {
    const mot = scene.actors?.[actorId]?.motion;
    if (!mot?.layers?.length) return;
    const tOff = r3(Math.max(0, tStart - 0.14));
    const tBack = r3(Math.min(D, tEnd + 0.14));
    const masksToPause = new Set(["upper"]);
    if (handsNeeded.includes("R")) masksToPause.add("armR");
    if (handsNeeded.includes("L")) masksToPause.add("armL");
    for (const layer of mot.layers) {
      if (!masksToPause.has(layer.mask)) continue;
      const sorted = [...layer.segs].sort((a, b) => a.t0 - b.t0);
      const prev = [...sorted].reverse().find((s) => s.t0 <= tOff);
      if (!prev || !prev.clip) continue;
      const next = sorted.find((s) => s.t0 > tOff);
      if (next && next.t0 < tBack) continue;
      layer.segs.push({ t0: tOff, clip: null, fade: 0.12 });
      if (tBack < D - 0.25) layer.segs.push({ t0: tBack, clip: prev.clip, fade: 0.18 });
      layer.segs.sort((a, b) => a.t0 - b.t0);
    }
  };

  // Resolve fixture in world.prefabs / placedItems / set.marks / dressing pool
  const findFixture = (wantVariants, refPos, hintText = "") => {
    const nearMark = findMarkLocal(hintText, refPos);
    const anchorPos = nearMark?.pos || refPos;

    // 1) world.prefabs & scene.placedItems
    const allPlaced = [
      ...world.prefabs.filter((p) => fixtureKindMatch(p, wantVariants)).map((p) => ({
        id: p.id,
        item: p.item || (p.type === "booking_desk" ? "furniture" : "furniture"),
        variant: p.params?.variant || (p.type === "booking_desk" ? "desk" : "chair"),
        pos: p.pos || [0, 0, 0],
        rotY: p.rotY ?? p.yaw ?? 0,
        size: p.size || getItemSize(p.item || "furniture", p.params?.variant || "desk"),
        source: "world",
      })),
      ...scene.placedItems.filter((p) => wantVariants.includes(p.kit?.variant) || wantVariants.includes(p.kit?.id)).map((p) => ({
        id: p.id,
        item: p.kit.id,
        variant: p.kit.variant || p.kit.id,
        pos: p.pos || [0, 0, 0],
        rotY: p.rotY ?? 0,
        size: getItemSize(p.kit.id, p.kit.variant),
        source: "placedItems",
      })),
    ];
    if (allPlaced.length) {
      allPlaced.sort((a, b) => dist2([a.pos[0], a.pos[2]], anchorPos) - dist2([b.pos[0], b.pos[2]], anchorPos));
      return allPlaced[0];
    }

    // 2) set.marks -> promote to scene.placedItems
    if (set?.marks) {
      const candidates = [];
      for (const m of set.marks.values()) {
        const matchedV = markMatchesVariants(m, wantVariants);
        if (!matchedV) continue;
        candidates.push({ m, variant: matchedV, d: dist2([m.x, m.z], anchorPos) });
      }
      if (candidates.length) {
        candidates.sort((a, b) => a.d - b.d);
        const pick = candidates[0];
        const kitId = kitIdForVariant(pick.variant);
        const pid = `${pick.m.id}_${pick.variant}`;
        const rotY = pick.m.facing ?? 0;
        const spec = { id: pid, kit: { id: kitId, variant: pick.variant }, pos: [r3(pick.m.x), 0, r3(pick.m.z)], rotY: r3(rotY) };
        scene.placedItems.push(spec);
        return { id: pid, item: kitId, variant: pick.variant, pos: spec.pos, rotY, size: getItemSize(kitId, pick.variant), source: "placedItems" };
      }
    }

    // 3) Dressing pool -> promote to scene.placedItems & remove from pool state
    for (const c of poolItems) {
      const list = c.kits ? c.kits.map((k, idx) => ({ k, id: `${c.id}_${idx}`, poolId: c.id })) : (c.kit ? [{ k: c.kit, id: `dress_${c.id}`, poolId: c.id }] : []);
      for (const it of list) {
        if (!wantVariants.includes(it.k.params?.variant) && !wantVariants.includes(it.k.item)) continue;
        recordStateRemove({ stateFile, poolId: it.poolId });
        const v = it.k.params?.variant || it.k.item;
        const spec = { id: it.id, kit: { id: it.k.item, variant: v, ...(it.k.params ? { params: it.k.params } : {}) }, pos: it.k.pos, rotY: it.k.rotY ?? 0 };
        scene.placedItems.push(spec);
        return { id: it.id, item: it.k.item, variant: v, pos: spec.pos, rotY: spec.rotY, size: getItemSize(it.k.item, v), source: "placedItems" };
      }
    }

    return null;
  };

  // Resolve window / door / cell opening
  const findOpening = (kindSpec, refPos, hintText = "") => {
    const wantWindow = /window/.test(kindSpec);
    const wantDoor = /door/.test(kindSpec);
    const nearMark = findMarkLocal(hintText, refPos);
    const anchorPos = nearMark?.pos || refPos;

    const list = [];
    for (const p of world.prefabs) {
      if (!p?.pos) continue;
      if (wantWindow && p.type === "window_frame") {
        list.push({ id: p.id, kind: "window", pos: p.pos, rotY: p.rotY ?? 0, wall: p.wall, width: p.width ?? 1.5, height: p.height ?? 1.35 });
      }
      if (wantDoor && /^(hinged_door|gym_double_doors|cell_door|roller_shutter)$/.test(p.type || "")) {
        list.push({ id: p.id, kind: "door", pos: p.pos, rotY: p.rotY ?? 0, wall: p.wall, width: p.width ?? 1.15, height: p.height ?? 2.24 });
      }
    }
    if (!list.length && set?.marks) {
      for (const m of set.marks.values()) {
        if (wantWindow && m.kind === "window") list.push({ id: m.id, kind: "window", pos: [m.x, 0, m.z], rotY: m.facing ?? 0, wall: m.wall, width: 1.5, height: 1.35 });
        if (wantDoor && /^(door|double_door|shutter|cell)$/.test(m.kind || "")) list.push({ id: m.id, kind: "door", pos: [m.x, 0, m.z], rotY: m.facing ?? 0, wall: m.wall, width: 1.15, height: 2.24 });
      }
    }
    if (!list.length) return null;
    list.sort((a, b) => dist2([a.pos[0], a.pos[2]], anchorPos) - dist2([b.pos[0], b.pos[2]], anchorPos));
    const op = list[0];
    // Orient normal toward the actor's side of the opening
    let inDir = [Math.sin(op.rotY), Math.cos(op.rotY)];
    const toActor = [refPos[0] - op.pos[0], refPos[1] - op.pos[2]];
    if (toActor[0] * inDir[0] + toActor[1] * inDir[1] < 0) inDir = [-inDir[0], -inDir[1]];
    const tanDir = [-inDir[1], inDir[0]];
    const faceYaw = yawTo([0, 0], [-inDir[0], -inDir[1]]);
    return { ...op, inDir, tanDir, faceYaw };
  };

  // Compute working spot in front of a fixture
  const fixtureWorkingSpot = (fix, standDist = 0.45, clipName = "") => {
    const fx = fix.pos[0], fz = fix.pos[2];
    const ry = fix.rotY ?? 0;
    const frontDir = [Math.sin(ry), Math.cos(ry)];
    const rightDir = [Math.cos(ry), -Math.sin(ry)];
    const depth = fix.size?.[2] ?? 0.6;
    const width = fix.size?.[0] ?? 0.8;
    // Desk top drawer sits at local +0.44 along X
    const lat = (fix.variant === "desk" && /drawer/.test(clipName)) ? 0.44 : 0;
    if (clipName === "check_under" && fix.variant === "bed") {
      // Check under from the side of the bed
      const pt = clampToZones([fx + rightDir[0] * (width * 0.5 + standDist), fz + rightDir[1] * (width * 0.5 + standDist)], set?.zones);
      return { pos: pt, yaw: yawTo(pt, [fx, fz]) };
    }
    const raw = [fx + frontDir[0] * (depth * 0.5 + standDist) + rightDir[0] * lat, fz + frontDir[1] * (depth * 0.5 + standDist) + rightDir[1] * lat];
    const pt = clampToZones(raw, set?.zones);
    return { pos: pt, yaw: normRad(ry + Math.PI) };
  };

  // Walk actor to working spot if not already busy/moving there
  const moveActorToSpot = (actorId, spotPos, spotYaw, tLineA, tLineB, preferSit = false) => {
    const mot = scene.actors?.[actorId]?.motion;
    if (!mot) return { tStart: r3(tLineA + 0.15), arrived: false };
    const curPos = getPosAt(actorId, tLineA);
    const d = dist2(curPos, spotPos);

    // Check if actor already has a walk ending near spotPos around tLineA
    const existingWalk = (mot.segs || []).find((s) => Array.isArray(s.to) && s.arrive != null && s.arrive >= tLineA - 1.5 && s.arrive <= tLineB - 0.3 && dist2(s.to, spotPos) < 0.75);
    if (existingWalk) {
      return { tStart: r3(Math.max(tLineA + 0.1, existingWalk.arrive)), arrived: true };
    }
    if (d <= 0.32) {
      return { tStart: r3(tLineA + 0.12), arrived: false };
    }

    const prevEnd = (mot.segs || []).reduce((m, s) => {
      if (s.t0 >= tLineA) return m;
      return Math.max(m, s.t0 + 0.25, s.arrive != null ? s.arrive + 0.1 : 0);
    }, 0);

    const walkDur = Math.max(0.5, d / 1.37);
    let tWalk0, tArr;
    const ready = boundActors.get(actorId)?.ready ?? 0;
    if (tLineA - Math.max(prevEnd, ready) >= walkDur + 0.08) {
      tWalk0 = r3(Math.max(prevEnd, tLineA - walkDur));
      tArr = r3(tLineA);
    } else {
      tWalk0 = r3(Math.max(prevEnd, tLineA));
      const avail = Math.max(0.45, tLineB - tWalk0 - 0.5);
      tArr = r3(tWalk0 + Math.min(walkDur, Math.max(avail, d / 2.2)));
    }
    const paceClip = d / Math.max(0.4, tArr - tWalk0) > 1.85 ? "jog" : "walk";
    const wasSeated = (mot.segs || []).some((s) => s.t0 < tWalk0 && /^(sit_chair|keep_watch_sit|bound_sit)$/.test(s.clip || ""));
    pushUniqueSeg(mot.segs, { t0: tWalk0, clip: paceClip, to: [r3(spotPos[0]), r3(spotPos[1])], arrive: tArr, fade: wasSeated ? 0.45 : 0.32 });
    pushUniqueSeg(mot.segs, { t0: tArr, clip: preferSit ? "sit_chair" : "idle_alert", yaw: r3(spotYaw), fade: preferSit ? 0.45 : 0.32 });
    if (typeof at?.set === "function") at.set(actorId, [r3(spotPos[0]), r3(spotPos[1])]);
    return { tStart: tArr, arrived: true };
  };

  // Track board_up prefabs per opening so hold_board + multiple hammer_nail calls merge into one board_up
  const boardUpByOpening = new Map();
  const ensureBoardUp = (op, boardY, atT, nailTs = []) => {
    let bp = boardUpByOpening.get(op.id) || world.prefabs.find((p) => p.type === "board_up" && Math.hypot((p.at?.[0] ?? 0) - op.pos[0], (p.at?.[2] ?? 0) - op.pos[2]) < 0.8);
    if (!bp) {
      const yawDeg = Math.round((op.rotY * 180) / Math.PI);
      const rawDir = [Math.sin(op.rotY), Math.cos(op.rotY)];
      const side = (rawDir[0] * op.inDir[0] + rawDir[1] * op.inDir[1]) >= 0 ? 1 : -1;
      bp = {
        id: `board_up_${op.id}`,
        type: "board_up",
        at: [r3(op.pos[0]), 0, r3(op.pos[2])],
        w: r3(Math.min(1.6, op.width || 1.2)),
        h: r3(op.height || 1.8),
        yaw: yawDeg,
        side,
        cut: "keep",
        boards: [],
      };
      world.prefabs.push(bp);
      boardUpByOpening.set(op.id, bp);
    }
    if (boardY != null) {
      const existing = bp.boards.find((b) => Math.abs(b.y - boardY) < 0.12);
      if (existing) {
        if (nailTs.length) existing.nails = [...new Set([...(existing.nails || []), ...nailTs])].sort((a, b) => a - b);
      } else {
        bp.boards.push({ atT: r3(atT), y: r3(boardY), tilt: 0, side: bp.side, nails: nailTs.length ? nailTs : [r3(atT + 0.5)] });
      }
    }
    return bp;
  };

  let count = 0;
  const lastBag = new Map();
  const lastTaken = new Map();
  const zombies = people.filter(p => p.zombie);
  const stats = { placedBefore: scene.placedItems.length, itemsBefore: scene.items.length, keysBefore: scene.itemKeys.length, fxBefore: scene.fx.length, boards: 0, tipped: 0 };
  const restraints = createRestraintPlan(scene, itemState, pushActorItemEv, ensureW7Id, zombies);
  const boundActors = restraints.worn;

  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    if (l.dialogue || l.direction?.spatial) continue;
    if (inFight(i)) continue;
    const text = String(l.text || "");
    const low = text.toLowerCase();
    if (NEGATED.test(low) || NEGATED_SURVIVAL.test(low)) continue;

    const cue = zombieCue(text, zombies, boundActors);
    if (cue?.unsupportedSite) {
      reportGap("other", "Specify the ankle or furniture attachment in scene.items", l);
      continue;
    }
    if (cue?.ambiguous) {
      reportGap("other", "Name the zombie for this restraint cue", l);
      continue;
    }
    if (cue?.skip || (cue?.partner && isVehBusyAt(cue.partner.id, l.a))) continue;
    if (cue?.clip) {
      if (!isVehBusyAt(cue.actor.id, l.a) && scheduleReaction(cue, l, {
        scene, restraints, getPosAt, findMarkLocal, clamp: pt => clampToZones(pt, set?.zones),
        clearSegsInWindow, pushUniqueSeg,
      })) count++;
      continue;
    }

    // Layer additive `hand_tremble` onto any line mentioning shaking/trembling hands (even when another verb is primary).
    const matched = VERBS.find((v) => v.re.test(low));
    const hasTremble = /\b(hands?|fingers?) (?:shakes?|shaking|trembles?|trembling)\b|\bshake too hard\b/i.test(low);
    if (hasTremble && matched?.survival !== "hand_tremble") {
      const tSubj = getSubject(l) || people.find((p) => p.id === "you");
      const tMot = tSubj && !tSubj.zombie ? scene.actors?.[tSubj.id]?.motion : null;
      if (tMot) {
        tMot.add ||= [];
        tMot.add.push({ t0: r3(l.a), t1: r3(Math.min(D, l.b)), clip: "hand_tremble", mask: "arms", fade: 0.15, fadeOut: 0.2, weight: 0.85 });
        count++;
      }
    }
    const clipName = cue?.action ?? matched?.survival;
    if (!clipName) continue;
    if (/^(zip_tie_wrists|zip_tied|cuff_to_rail|bound_|untie)/.test(clipName) &&
        /\b(?:never|not|don't|doesn't|won't|can't|cannot)\s+(?:\w+\s+)?(?:un)?(?:hand)?cuff(?:ed|s)?\b/i.test(text)) continue;
    const meta = SURVIVAL_CLIP_META[clipName];
    if (!meta) continue;

    let subj = cue?.actor ?? getSubject(l) ?? people.find((p) => p.id === "you");
    if (!subj || (subj.zombie && !cue?.actor)) continue;
    if (!cue?.actor && (clipName.startsWith("bound_") || clipName === "cuff_to_rail")) {
      const named = findNamedActor(text, people, subj.id);
      if (named && boundActors.has(named.id)) subj = named;
      else if (/\b(?:sit|lead|walk|stand|cuff|handcuff)s?\s+(?:him|her|them|the)\b/i.test(text)) {
        subj = named ?? people.find(p => boundActors.has(p.id)) ?? people.find(p => p.id !== subj.id && !p.zombie) ?? subj;
      }
    }
    if (meta.mode === "full" && isVehBusyAt(subj.id, l.a)) continue;

    const mot = scene.actors?.[subj.id]?.motion;
    if (!mot) continue;
    const curPos = getPosAt(subj.id, l.a);

    // 1) Resolve target furniture / opening / wall / body / partner
    let spot = null;
    let targetFix = null;
    let targetOpening = null;
    let targetBody = null;
    let partner = null;

    if (meta.deskSit) {
      const pc = findFixture(["desktop_pc", "radio_desk", "desk"], curPos, text);
      if (!pc) {
        reportGap("layout", `"${text.slice(0, 60)}" — no desktop_pc / desk in this place for ${clipName}`, l);
        continue;
      }
      targetFix = pc;
      const chair = findFixture(["office_chair", "chair"], [pc.pos[0], pc.pos[2]], text);
      if (chair) {
        spot = { pos: [r3(chair.pos[0]), r3(chair.pos[2])], yaw: yawTo([chair.pos[0], chair.pos[2]], [pc.pos[0], pc.pos[2]]) };
      } else {
        spot = fixtureWorkingSpot(pc, 0.52, clipName);
      }
    } else if (meta.opening) {
      targetOpening = findOpening(meta.opening, curPos, text);
      if (!targetOpening) {
        reportGap("layout", `"${text.slice(0, 60)}" — no ${meta.opening.replace("|", " or ")} in this place for ${clipName}`, l);
        continue;
      }
      if (clipName === "look_out_window") {
        const sideOff = Math.min(0.45, (targetOpening.width || 1.4) * 0.3);
        const raw = [
          targetOpening.pos[0] + targetOpening.inDir[0] * 0.55 + targetOpening.tanDir[0] * sideOff,
          targetOpening.pos[2] + targetOpening.inDir[1] * 0.55 + targetOpening.tanDir[1] * sideOff,
        ];
        spot = { pos: clampToZones(raw, set?.zones), yaw: targetOpening.faceYaw };
      } else if (clipName === "cuff_to_rail") {
        const pos = [targetOpening.pos[0] + targetOpening.inDir[0] * 0.28,
          targetOpening.pos[2] + targetOpening.inDir[1] * 0.28];
        spot = { pos, yaw: targetOpening.faceYaw };
      } else if (clipName === "hammer_nail") {
        const raw = [
          targetOpening.pos[0] + targetOpening.inDir[0] * 0.571 + targetOpening.tanDir[0] * 0.021,
          targetOpening.pos[2] + targetOpening.inDir[1] * 0.571 + targetOpening.tanDir[1] * 0.021,
        ];
        spot = { pos: clampToZones(raw, set?.zones), yaw: targetOpening.faceYaw };
      } else if (clipName === "hammer_nail_high") {
        const raw = [
          targetOpening.pos[0] + targetOpening.inDir[0] * 0.533,
          targetOpening.pos[2] + targetOpening.inDir[1] * 0.533,
        ];
        spot = { pos: clampToZones(raw, set?.zones), yaw: targetOpening.faceYaw };
      } else {
        const distWall = clipName === "chain_handles" ? 0.65 : 0.54;
        const raw = [
          targetOpening.pos[0] + targetOpening.inDir[0] * distWall,
          targetOpening.pos[2] + targetOpening.inDir[1] * distWall,
        ];
        spot = { pos: clampToZones(raw, set?.zones), yaw: targetOpening.faceYaw };
      }
    } else if (meta.furniture) {
      targetFix = findFixture(meta.furniture, curPos, text);
      if (!targetFix && !meta.optionalSeat) {
        reportGap("layout", `"${text.slice(0, 60)}" — no ${meta.furniture[0].replace(/_/g, " ")} in this place for ${clipName}`, l);
        continue;
      }
      if (targetFix) {
        if (meta.seat || meta.optionalSeat) {
          spot = { pos: [r3(targetFix.pos[0]), r3(targetFix.pos[2])], yaw: r3(targetFix.rotY ?? 0) };
        } else {
          spot = fixtureWorkingSpot(targetFix, meta.standDist ?? 0.45, clipName);
        }
      }
    } else if (meta.wallTarget) {
      const walls = world.prefabs.filter((p) => p.type === "wall_box" && Array.isArray(p.size) && p.size[1] >= 1.5);
      if (!walls.length) {
        reportGap("layout", `"${text.slice(0, 60)}" — no wall in this place for ${clipName}`, l);
        continue;
      }
      // Nearest wall face on the actor's side
      let bestW = null;
      for (const w of walls) {
        const alongX = w.size[0] >= w.size[2];
        const halfT = (alongX ? w.size[2] : w.size[0]) * 0.5;
        const wx = alongX ? Math.min(w.pos[0] + w.size[0] * 0.4, Math.max(w.pos[0] - w.size[0] * 0.4, curPos[0])) : w.pos[0];
        const wz = alongX ? w.pos[2] : Math.min(w.pos[2] + w.size[2] * 0.4, Math.max(w.pos[2] - w.size[2] * 0.4, curPos[1]));
        const nx = alongX ? 0 : (curPos[0] >= w.pos[0] ? 1 : -1);
        const nz = alongX ? (curPos[1] >= w.pos[2] ? 1 : -1) : 0;
        const pt = [wx + nx * (halfT + 0.40), wz + nz * (halfT + 0.40)];
        const d = dist2(curPos, pt);
        if (!bestW || d < bestW.d) bestW = { w, pt, wx, wz, nx, nz, halfT, d };
      }
      spot = { pos: clampToZones(bestW.pt, set?.zones), yaw: yawTo(bestW.pt, [bestW.wx, bestW.wz]), _wall: bestW };
    } else if (meta.needBody) {
      targetBody = people.find((p) => p.zombie && (p.down || /sit_floor|lie_|z_pinned/.test(p.base || ""))) || people.find((p) => p.zombie);
      if (!targetBody) {
        reportGap("other", `"${text.slice(0, 60)}" — no body/corpse in scene for search_body`, l);
        continue;
      }
      const bPos = getPosAt(targetBody.id, l.a);
      const dx = curPos[0] - bPos[0], dz = curPos[1] - bPos[1], len = Math.hypot(dx, dz) || 1;
      const pt = clampToZones([bPos[0] + (dx / len) * 0.62, bPos[1] + (dz / len) * 0.62], set?.zones);
      spot = { pos: pt, yaw: yawTo(pt, bPos) };
    }

    // Pair target resolution (`zip_tie_wrists`, `bandage_other`, `drink_share`, `untie`)
    if (meta.pair) {
      partner = cue?.partner || findNamedActor(text, people, subj.id)
        || (clipName === "untie" ? people.find((p) => p.id !== subj.id && boundActors.has(p.id)) : null)
        || people.find((p) => p.id !== subj.id && !p.zombie)
        || (clipName === "zip_tie_wrists" ? people.find((p) => p.id !== subj.id) : null);
      if (!partner) {
        reportGap("other", `"${text.slice(0, 60)}" — no partner actor in % CAST for ${clipName}`, l);
        continue;
      }
      const pPos = getPosAt(partner.id, l.a);
      const dx = curPos[0] - pPos[0], dz = curPos[1] - pPos[1], len = Math.hypot(dx, dz) || 1;
      const ux = len > 1e-3 ? dx / len : 0, uz = len > 1e-3 ? dz / len : -1;
      // With solid contacts the two pairs of palms need room between the actors.
      const wristPair = clipName === "zip_tie_wrists" || clipName === "untie";
      const gapM = wristPair && mot.solidContacts ? 1.0 : meta.pairGap ?? PAIR_GAP_M;
      const pt = clampToZones([pPos[0] + ux * gapM, pPos[1] + uz * gapM], set?.zones);
      const rear = cue?.rear || (clipName === "untie" && boundActors.get(partner.id)?.rear);
      spot = { pos: pt, yaw: yawTo(pt, pPos), partnerYaw: rear ? yawTo(pt, pPos) : yawTo(pPos, pt) };
    }

    // 2) Resolve required movable items (or report gap)
    let mainItem = null;
    let bagItem = null;
    let secondaryItem = null;

    if (meta.reqItem) {
      if (clipName === "zip_tie_wrists" && boundActors.has(partner.id)) continue;
      const request = clipName === "zip_tie_wrists" ? restraintRequest(text, clipName) : meta.reqItem;
      mainItem = findOrUpgradeItem({
        ids: request.ids,
        variants: request.variants || null,
        holderId: subj.id,
        preferPlace: targetFix ? { id: targetFix.id, slot: 0 } : null,
      });
      if (!mainItem) {
        reportGap("item", `"${text.slice(0, 60)}" — missing ${request.label} in place/loadout for ${clipName}`, l);
        continue;
      }
    }
    if (meta.needBag) {
      bagItem = findOrUpgradeItem({ ids: ["bag"], holderId: subj.id }) || lastBag.get(subj.id);
      if (!bagItem) {
        reportGap("item", `"${text.slice(0, 60)}" — missing bag/backpack in place/loadout for ${clipName}`, l);
        continue;
      }
      lastBag.set(subj.id,bagItem);
      seedItemState(bagItem);
    }
    if (meta.mayTake && targetFix) {
      const wantTake = clipName.startsWith("take_") || /\b(grabs?|takes?|pulls?|finds?|picks?|can|tin|bottle|jar|box)\b/i.test(text);
      if (wantTake) {
        const ids = /\bbottle\b/i.test(text) ? ["bottle"] : /\b(?:tin|can)\b/i.test(text) ? ["food_can"]
          : /\b(?:bandage|medical|first aid)\b/i.test(text) ? ["first_aid"] : ["food_can","bottle","first_aid"];
        const slot = clipName === "take_drawer" ? "drawer_1" : clipName === "take_braced" ? 1 : 3;
        secondaryItem = scene.items.find(it => ids.includes(it.kit?.id) && itemState.get(it.id)?.place === targetFix.id)
          ?? findOrUpgradeItem({ ids, holderId: subj.id, preferPlace: {id:targetFix.id,slot}, exactSource:true });
        if (!secondaryItem || secondaryItem.at?.place !== targetFix.id || (itemState.has(secondaryItem.id) && itemState.get(secondaryItem.id).mode !== "place")) {
          reportGap("item", "No matching item in " + targetFix.id, l);
          continue;
        }
      }
    }

    // 3) Move actor to working spot (unless additive / spot null)
    const ready = boundActors.get(clipName === "untie" ? partner.id : subj.id)?.ready ?? 0;
    const earliest = Math.max(l.a, ready);
    let tStart = r3(earliest + 0.12);
    if (spot && meta.mode !== "add") {
      const mv = moveActorToSpot(subj.id, spot.pos, spot.yaw, earliest, l.b, !!(meta.deskSit || meta.seat || meta.optionalSeat));
      tStart = r3(Math.max(earliest, mv.tStart));
    }

    const paired = clipName === "zip_tie_wrists" || clipName === "untie";
    const action = paired ? restraints.performance(clipName, mainItem, partner.id, cue?.rear) : null;
    const dur = meta.dur;
    const tEnd = meta.loop
      ? r3(Math.min(D, Math.max(tStart + 0.6, l.b)))
      : r3(Math.min(D, Math.max(l.b, tStart + dur)));

    // 4) Suspend conflicting carried-weapon stance layers on needed hands
    if (meta.hands?.length) {
      suspendConflictingHands(subj.id, meta.hands, tStart, tEnd);
      if ((meta.row === 50 || meta.row === 51) && meta.hands.includes("R"))
        reserveHand(scene.items, subj.id, "R", tStart, secondaryItem ? Infinity : tEnd);
    }

    // 5) Schedule clip on `segs`, `upper`, or `add`
    if (meta.mode === "add") {
      mot.add ||= [];
      mot.add.push({ t0: r3(l.a), t1: r3(Math.min(D, l.b)), clip: clipName, mask: "arms", fade: 0.15, fadeOut: 0.2, weight: 0.85 });
    } else if (meta.mode === "upper") {
      if (meta.deskSit) {
        pushUniqueSeg(mot.segs, { t0: tStart, clip: "sit_chair", ...(spot ? { yaw: r3(spot.yaw) } : {}), fade: 0.45 });
      }
      mot.upper ||= [];
      // Clear any conflicting legacy upper clip (e.g. hand_over / phone_to_ear) inside [l.a, tEnd]
      mot.upper = mot.upper.filter((u) => !(u.t0 >= l.a - 0.05 && u.t0 <= tEnd + 0.05 && u.clip !== clipName));
      mot.upper.push({ t0: tStart, clip: clipName, fade: 0.15 });
      mot.upper.push({ t0: r3(Math.min(D, tEnd)), clip: null, fade: 0.25 });
      mot.upper.sort((a, b) => a.t0 - b.t0);
      if (busy?.get(subj.id)) busy.get(subj.id).push([tStart, tEnd]);
    } else {
      // mode === "full"
      clearSegsInWindow(mot.segs, tStart, tEnd);
      if (clipName === "bound_walk") {
        const destMark = findMarkLocal(text, curPos);
        const dest = destMark?.pos || spot?.pos || clampToZones([curPos[0] + 1.4, curPos[1]], set?.zones);
        const arr = r3(Math.min(D, Math.max(tStart + 1.0, l.b)));
        pushUniqueSeg(mot.segs, { t0: tStart, clip: "bound_walk", to: [r3(dest[0]), r3(dest[1])], arrive: arr, fade: 0.2 });
        pushUniqueSeg(mot.segs, { t0: arr, clip: "bound_stand", yaw: yawTo(curPos, dest), fade: 0.2 });
      } else {
        if (clipName === "sit_wall_up" && mot.segs[0]?.clip === "sit_chair" && tStart > 0.5) mot.segs[0].clip = "sit_wall";
        if (clipName === "hug_knees_up" && mot.segs[0]?.clip === "sit_chair" && tStart > 0.5) mot.segs[0].clip = "hug_knees";
        pushUniqueSeg(mot.segs, { t0: tStart, clip: action?.giver ?? clipName, ...(spot ? { yaw: r3(spot.yaw) } : {}), fade: (meta.seat || clipName === "bound_sit") ? 0.45 : 0.25 });
        // Restore after clause unless chained into a matching state
        const nextLine = L[i + 1];
        const nextVerb = nextLine ? VERBS.find((v) => v.re.test(String(nextLine.text || "").toLowerCase()))?.survival : null;
        const keepPose = (
          ((clipName === "sleep_side" || clipName === "sleep_back") && (nextVerb === "wake_start" || nextVerb === "wake_slow"))
          || (clipName === "hold_board" && (nextVerb === "hammer_nail" || nextVerb === "hammer_nail_high"))
          || clipName === "cuff_to_rail"
          || (clipName === "zip_tied" && /^bound_/.test(nextVerb || ""))
          || (/^bound_/.test(clipName) && (/^bound_/.test(nextVerb || "") || nextVerb === "untie"))
        );
        if (!keepPose && tEnd < D - 0.15) {
          const restore = clipName === "zip_tied" || clipName === "bound_stand" || clipName === "bound_sit"
            ? (clipName === "bound_sit" ? "bound_sit" : "bound_stand")
            : (meta.seat ? "sit_chair" : "idle_alert");
          pushUniqueSeg(mot.segs, { t0: tEnd, clip: restore, fade: 0.25 });
        }
      }
    }

    // 6) Partner pairing (`zip_tie_wrists`, `bandage_other`, `drink_share`, `untie`)
    if (partner && meta.pair) {
      const pMot = scene.actors?.[partner.id]?.motion;
      if (pMot) {
        if (meta.pair === "zip_tied") {
          clearSegsInWindow(pMot.segs, tStart, tEnd);
          pushUniqueSeg(pMot.segs, { t0: tStart, clip: action.receiver, yaw: r3(spot.partnerYaw), fade: 0.15 });
          pushUniqueSeg(pMot.segs, { t0: r3(Math.min(D, tStart + dur)), clip: cue?.rear ? "z_bound_back_stand" : partner.zombie ? "z_bound_stand" : "bound_stand", yaw: r3(spot.partnerYaw), fade: 0.2 });
        } else if (meta.pair === "idle_alert") {
          restraints.release(subj.id, partner.id, tStart, dur);
          clearSegsInWindow(pMot.segs, tStart, tEnd);
          pushUniqueSeg(pMot.segs, { t0: tStart, clip: action.receiver, yaw: r3(spot.partnerYaw), fade: 0.15 });
          pushUniqueSeg(pMot.segs, { t0: r3(Math.min(D, tStart + dur)), clip: partner.zombie ? "z_idle" : "idle_alert", yaw: r3(spot.partnerYaw), fade: 0.25 });
        } else if (meta.pair === "take_from") {
          pushUniqueSeg(pMot.segs, { t0: tStart, clip: "take_from", yaw: r3(spot.partnerYaw), fade: 0.15 });
          pushUniqueSeg(pMot.segs, { t0: r3(Math.min(D, tStart + dur)), clip: "idle_alert", yaw: r3(spot.partnerYaw), fade: 0.25 });
        } else if (meta.pair === "reach_forward") {
          pMot.upper ||= [];
          pushUniqueSeg(pMot.segs, { t0: tStart, clip: "idle_alert", yaw: r3(spot.partnerYaw), fade: 0.2 });
          pMot.upper.push({ t0: tStart, clip: "reach_forward", fade: 0.2 });
          pMot.upper.push({ t0: r3(Math.min(D, tEnd)), clip: null, fade: 0.25 });
          pMot.upper.sort((a, b) => a.t0 - b.t0);
        }
      }
    }

    // 7) Item hand-offs (`motion.items[]`), `scene.itemKeys[]`, `board_up`, `tipped_furniture`, `tally` decal, and `fx`
    if (meta.joint && targetFix && targetFix.source !== "world" && targetFix.id) {
      // placedItems or kit_item in world.prefabs
    }
    if (meta.joint && targetFix) {
      if (meta.joint === "doors") {
        scene.itemKeys.push({ target: targetFix.id, joint: "door_l", by: { actor: subj.id, clip: clipName, hand: "L", after: r3(tStart - 0.05) } });
        scene.itemKeys.push({ target: targetFix.id, joint: "door_r", by: { actor: subj.id, clip: clipName, hand: "R", after: r3(tStart - 0.05) } });
      } else if (meta.closeJoint) {
        scene.itemKeys.push({ target: targetFix.id, joint: meta.joint, keys: [[r3(tStart + 0.25 * dur), 0.3, "smooth"], [r3(tStart + 0.65 * dur), 0, "smooth"]] });
      } else {
        scene.itemKeys.push({ target: targetFix.id, joint: meta.joint, by: { actor: subj.id, clip: clipName, hand: meta.hands[0] || "R", after: r3(tStart - 0.05) } });
      }
    }

    if (meta.mayTake && secondaryItem) {
      ensureHeldByActor(subj.id, secondaryItem, "R", { t: "clip", clip: clipName, clipStart: tStart, contact: true });
      lastTaken.set(subj.id, secondaryItem);
    } else if (clipName === "stuff_bag" && bagItem) {
      const toStow = mainItem || lastTaken.get(subj.id) || findOrUpgradeItem({ ids: ["food_can", "bottle", "first_aid", "ammo_kit"], holderId: subj.id });
      if (toStow) {
        ensureHeldByActor(subj.id, toStow, "R", Math.max(0, tStart - 0.05));
        pushActorItemEv(subj.id, { t: "clip", clip: clipName, clipStart: tStart, contact: true, act: "stow", item: toStow.id, hand: "R", to: { item: bagItem.id } });
        lastTaken.delete(subj.id);
        itemState.set(toStow.id, { mode: "in_bag", bag: bagItem.id });
      }
    } else if (clipName === "rummage_bag" && bagItem) {
      const st = itemState.get(bagItem.id);
      if (st?.mode === "hand") {
        const bPos = getPosAt(subj.id, tStart);
        const byaw = spot?.yaw ?? 0;
        const dropW = [r3(bPos[0] + Math.sin(byaw) * 0.42), 0, r3(bPos[1] + Math.cos(byaw) * 0.42), r3(byaw)];
        pushActorItemEv(subj.id, { t: r3(Math.max(0, tStart - 0.05)), act: "put", item: bagItem.id, hand: st.hand || "L", to: { world: dropW } });
        itemState.set(bagItem.id, { mode: "world", world: dropW });
      }
    } else if (clipName === "bag_on" && bagItem) {
      ensureHeldByActor(subj.id, bagItem, "R", Math.max(0, tStart - 0.05));
      pushActorItemEv(subj.id, { t: "clip", clip: clipName, clipStart: tStart, act: "stow", item: bagItem.id, hand: "R", to: { mount: "back" } });
      itemState.set(bagItem.id, { mode: "stow", actor: subj.id, mount: "back" });
    } else if (clipName === "bag_off" && bagItem) {
      pushActorItemEv(subj.id, { t: "clip", clip: clipName, clipStart: tStart, act: "draw", item: bagItem.id, hand: "R", from: { mount: "back" } });
      itemState.set(bagItem.id, { mode: "hand", actor: subj.id, hand: "R" });
    } else if (clipName === "hold_board" && mainItem && targetOpening) {
      ensureHeldByActor(subj.id, mainItem, "R", Math.max(0, tStart - 0.05));
      pushActorItemEv(subj.id, { t: r3(tStart + 0.08 * dur), act: "grip2", item: mainItem.id, hand: "L", anchor: "grip_l", until: tEnd });
      ensureBoardUp(targetOpening, null, tStart);
    } else if ((clipName === "hammer_nail" || clipName === "hammer_nail_high") && mainItem && targetOpening) {
      ensureHeldByActor(subj.id, mainItem, "R", Math.max(0, tStart - 0.15));
      const nailT = r3(tStart + 0.24 * dur);
      ensureBoardUp(targetOpening, meta.boardY, tStart, [nailT]);
      stats.boards++;
      // Put down plank if actor was holding one
      const heldPlank = scene.items.find((it) => it.kit?.id === "plank" && itemState.get(it.id)?.mode === "hand" && itemState.get(it.id)?.actor === subj.id);
      if (heldPlank) {
        pushActorItemEv(subj.id, { t: r3(tStart + 0.84 * dur), act: "put", item: heldPlank.id, hand: "L", to: { world: [targetOpening.pos[0], meta.boardY, targetOpening.pos[2], targetOpening.rotY] } });
        itemState.set(heldPlank.id, { mode: "hidden" });
      }
      releaseItemToRest(subj.id, mainItem, "R", tEnd);
    } else if (clipName === "tip_furniture" && targetFix) {
      const idxW = world.prefabs.findIndex((p) => p.id === targetFix.id);
      const orig = idxW >= 0 ? world.prefabs[idxW] : null;
      const tipSpec = {
        id: targetFix.id,
        type: "tipped_furniture",
        item: targetFix.item,
        variant: targetFix.variant,
        pos: targetFix.pos,
        rotY: targetFix.rotY,
        size: targetFix.size,
        tip: { t0: r3(tStart + 0.42 * dur), t1: r3(tStart + 0.72 * dur), dir: "+z" },
      };
      if (idxW >= 0) world.prefabs[idxW] = tipSpec;
      else world.prefabs.push(tipSpec);
      stats.tipped++;
    } else if (clipName === "chain_handles" && mainItem && targetOpening) {
      mainItem.kit.params = { length: 0.5, hang: true, ...(mainItem.kit.params || {}) };
      ensureHeldByActor(subj.id, mainItem, "R", Math.max(0, tStart - 0.1));
      const cPos = [
        r3(targetOpening.pos[0] + targetOpening.inDir[0] * 0.11),
        0.96,
        r3(targetOpening.pos[2] + targetOpening.inDir[1] * 0.11),
        r3(targetOpening.rotY ?? 0),
      ];
      pushActorItemEv(subj.id, { t: "clip", act: "put", item: mainItem.id, hand: "R", to: { world: cPos, rot: [Math.PI / 2, 0, 0], rest: false } });
      itemState.set(mainItem.id, { mode: "world", world: cPos });
    } else if (clipName === "drink_share" && mainItem && partner) {
      ensureHeldByActor(subj.id, mainItem, "R", tStart);
      pushActorItemEv(subj.id, { t: "clip", act: "give", item: mainItem.id, hand: "R", to: { actor: partner.id, hand: "R" } });
      itemState.set(mainItem.id, { mode: "hand", actor: partner.id, hand: "R" });
    } else if (clipName === "drink_bottle" && mainItem) {
      ensureHeldByActor(subj.id, mainItem, "R", tStart);
      scene.itemKeys.push({
        target: mainItem.id,
        joint: "cap",
        keys: [[tStart, 0], [r3(tStart + 0.22 * dur), 0.04, "smooth"], [r3(tStart + 0.80 * dur), 0, "smooth"]],
      });
      releaseItemToRest(subj.id, mainItem, "R", tEnd);
    } else if (clipName === "eat_can" && mainItem) {
      ensureHeldByActor(subj.id, mainItem, "L", tStart);
      const spoon = findOrUpgradeItem({ ids: ["cutlery"], variants: ["spoon"], holderId: subj.id });
      if (spoon) ensureHeldByActor(subj.id, spoon, "R", tStart);
      releaseItemToRest(subj.id, mainItem, "L", tEnd);
      if (spoon) releaseItemToRest(subj.id, spoon, "R", tEnd);
    } else if (clipName === "light_lantern" && mainItem) {
      ensureHeldByActor(subj.id, mainItem, "L", tStart);
      const tFire = r3(tStart + meta.fxAtU * dur);
      const ap = getPosAt(subj.id, tFire);
      const fyaw = spot?.yaw ?? 0;
      scene.fx.push({
        kind: "fire",
        at: [r3(ap[0] + Math.sin(fyaw) * 0.31), 1.02, r3(ap[1] + Math.cos(fyaw) * 0.31)],
        t: tFire,
        until: r3(Math.min(D, tFire + meta.fxDur)),
        w: 0.04,
        h: 0.08,
        rate: 10,
        grow: 0.08,
        die: 0.25,
        core: false,
        smoke: false,
        embers: false,
        light: false,
      });
      releaseItemToRest(subj.id, mainItem, "L", tEnd);
    } else if ((clipName === "light_match" || clipName === "light_lighter") && mainItem) {
      ensureHeldByActor(subj.id, mainItem, "R", tStart);
      if (clipName === "light_lighter") {
        scene.itemKeys.push({
          target: mainItem.id,
          joint: "lid",
          keys: [[tStart, 0], [r3(tStart + 0.22 * dur), 110, "smooth"], [tEnd, 0, "smooth"]],
        });
      }
      const tFire = r3(tStart + meta.fxAtU * dur);
      const ap = getPosAt(subj.id, tFire);
      const fyaw = spot?.yaw ?? 0;
      scene.fx.push({
        kind: "fire",
        at: [r3(ap[0] + Math.sin(fyaw) * 0.31), 1.18, r3(ap[1] + Math.cos(fyaw) * 0.31)],
        t: tFire,
        until: r3(Math.min(D, tFire + meta.fxDur)),
        w: 0.035,
        h: 0.06,
        rate: 10,
        grow: 0.05,
        die: 0.2,
        core: false,
        smoke: false,
        embers: false,
        light: false,
      });
      releaseItemToRest(subj.id, mainItem, "R", tEnd);
    } else if (clipName === "bedroll_lay" && mainItem) {
      ensureHeldByActor(subj.id, mainItem, "R", tStart);
      const ap = getPosAt(subj.id, tStart);
      const byaw = spot?.yaw ?? 0;
      const bedW = [r3(ap[0] + Math.sin(byaw) * 0.55), 0, r3(ap[1] + Math.cos(byaw) * 0.55), r3(byaw)];
      pushActorItemEv(subj.id, { t: "clip", act: "put", item: mainItem.id, hand: "R", to: { world: bedW } });
      itemState.set(mainItem.id, { mode: "world", world: bedW });
    } else if (clipName === "tally_wall" && spot?._wall) {
      const wb = spot._wall;
      const nStr = wb.nx > 0.5 ? "+x" : wb.nx < -0.5 ? "-x" : wb.nz > 0.5 ? "+z" : "-z";
      const px = r3(wb.wx + wb.nx * (wb.halfT + 0.014));
      const pz = r3(wb.wz + wb.nz * (wb.halfT + 0.014));
      world.prefabs.push({
        id: `dress_tally_${l.id}`,
        type: "dressing",
        on: wb.w.id,
        cut: "mount",
        parts: [{ k: "decal", p: [px, 1.38, pz], s: [0.45, 0.24], n: nStr, t: "tally", v: 3, days: Math.max(1, Number(day) || 1) }],
      });
    } else if (clipName === "write_notebook" && mainItem) {
      ensureHeldByActor(subj.id, mainItem, "L", tStart);
      scene.itemKeys.push({
        target: mainItem.id,
        joint: "cover",
        keys: [[tStart, 0], [r3(tStart + 0.2), 110, "smooth"], [tEnd, 0, "smooth"]],
      });
      releaseItemToRest(subj.id, mainItem, "L", tEnd);
    } else if (clipName === "zip_tie_wrists" && mainItem && partner) {
      ensureHeldByActor(subj.id, mainItem, "R", Math.max(0, tStart - 0.1));
      restraints.pair(subj.id, partner.id, mainItem.id, tStart, dur, cue?.rear);
    } else if (clipName === "zip_tied" || clipName === "cuff_to_rail" || clipName.startsWith("bound_")) {
      restraints.passive(subj.id, clipName, text, tStart, spot, dur);
    } else if (mainItem && !mainItem._nativeWeapon) {
      const useHand = meta.hands[0] || "R";
      const before = itemState.get(mainItem.id);
      ensureHeldByActor(subj.id, mainItem, useHand, tStart);
      if (before?.mode !== "in_bag") releaseItemToRest(subj.id, mainItem, useHand, tEnd);
    }

    count++;
  }

  restraints.finish();
  return {
    count,
    placedItems: scene.placedItems.length - stats.placedBefore,
    items: scene.items.length - stats.itemsBefore,
    itemKeys: scene.itemKeys.length - stats.keysBefore,
    boards: stats.boards,
    tipped: stats.tipped,
    fx: scene.fx.length - stats.fxBefore,
  };
}
