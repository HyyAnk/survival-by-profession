// Prop Lifecycle Compiler for H3 (`scene.items[]` consumed by `channel/h3/engine/items.js` `createSceneItems()`).
// Connects Đ4 `props[]`, `loadout` (`handsFor`), `% STAGE` holds, and narration verbs (pick up, put down,
// hand over, stow/draw, attach to door/desk, toggle light, open/pump joints, live screen) into seek-safe timelines.
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "../../lib/common.mjs";
import { words, defaultStowMount } from "./layout.mjs";
import { collectHardStowWindows, propWindows } from "./prop-windows.mjs";
import { leftShield, planShield } from "./shield.mjs";
import { itemStanceSpec, shieldAttachment } from "../../../channel/h3/engine/prop-catalog.js";

export { itemStanceSpec };

const r3 = (x) => Math.round(x * 1000) / 1000;
const MODELS_DIR = path.join(ROOT, "channel", "atlas", "kit", "models");
const BUILT_CACHE = new Map();

function hasBuiltModel(id) {
  if (!id) return false;
  if (!BUILT_CACHE.has(id)) {
    BUILT_CACHE.set(id, fs.existsSync(path.join(MODELS_DIR, `${id}.mjs`)));
  }
  return BUILT_CACHE.get(id);
}

// Weapons handled natively by rig3 `createGear` / `fight.mjs` (`c.pistol`, `c.melee`).
// Note: `riot_shield` is now managed through `scene.items[]` (`createSceneItems` hides native `fig.shieldGroup`)
// The hand and back mounts use separate anchors.
function isNativeRigWeapon(p, itemId, variant = null) {
  if (itemId === "pistol") return true;
  if (p?.fightMelee && itemId === p.fightMelee.item) return true;
  if (p?.fightGun && (/^(carbine|shotgun|hunting_rifle|rifle|smg|longgun|long_gun)$/i.test(itemId) || itemId === "crossbow" || (itemId === "bow" && variant === "crossbow"))) return true;
  return false;
}

const PROP_NOUN_FALLBACK = [
  { re: /\b(flashlight|torch|headlamp)\b/i, id: "flashlight", variant: "handheld" },
  { re: /\b(walkie[- ]?talkie|radio)\b/i, id: "radio", variant: "walkie" },
  { re: /\b(phone|smartphone|tablet|laptop)\b/i, id: "phone", variant: "phone" },
  { re: /\b(first[- ]?aid|medkit|medical kit|bandage)\b/i, id: "first_aid", variant: "box" },
  { re: /\b(jerrycan|fuel can|gas can)\b/i, id: "fuel_can", variant: "jerrycan" },
  { re: /\b(crowbar|pry ?bar|halligan)\b/i, id: "pry_bar", variant: "crowbar" },
  { re: /\b(fire axe|hatchet|axe)\b/i, id: "axe", variant: "fire_axe" },
  { re: /\b(bolt cutters)\b/i, id: "cutters_lock", variant: "bolt_cutters" },
  { re: /\b(padlock)\b/i, id: "cutters_lock", variant: "padlock" },
  { re: /\b(chain)\b/i, id: "cutters_lock", variant: "chain" },
  { re: /\b(key ring|keys)\b/i, id: "keys", variant: "key_ring" },
  { re: /\b(binoculars)\b/i, id: "binoculars", variant: "binoculars" },
  { re: /\b(clipboard|notebook|map|logbook)\b/i, id: "paperwork", variant: "clipboard" },
  { re: /\b(lantern)\b/i, id: "camp_cook", variant: "lantern" },
  { re: /\b(water bottle|bottle)\b/i, id: "bottle", variant: "water" },
  { re: /\b(duffel|satchel|tote|canvas bag)\b/i, id: "bag", variant: "duffel" },
];

const RE_PICK = /\b(picks?\s+up|grabs?|snatches?|takes?|fetches?|collects?|retrieves?|comes?\s+back\s+(?:up|in|with)\b.*\bwith|brings?\b)\b/i;
const RE_PUT = /\b(puts?\s+down|sets?\s+down|lays?\s+down|drops?\s+(?:the\s+|your\s+|his\s+|her\s+)?(?:bag|can|crate|box|keys|bottle|torch|flashlight|phone|radio|shield|rifle|carbine|baton|pistol|gun|weapon|bow|crossbow|chain)|leaves?|places?)\b/i;
const RE_WRAP = /\b(wraps?|threads?|loops?|locks?|fastens?)\b/i;
const RE_HANDOVER = /\b(hands?|gives?|passes?|tosses?|throws?|slides?)\s+(?:him|her|you|them|the\s+\w+\s+to)\b|\b(?:hands?|gives?|passes?)\b.*\bto\s+(you|him|her|\w+)\b/i;
const RE_STOW = /\b(slings?|holsters?|sheathes?|puts?\s+away|tucks?\s+away|lowers?\s+(?:the\s+|his\s+|her\s+|your\s+)?(?:riot\s+)?(?:shield|rifle|shotgun|carbine|baton|pistol|gun|weapon))\b/i;
const RE_DRAW = /\b(pulls?\s+out|takes?\s+out|unslings?|draws?|raises?\s+(?:the\s+|his\s+|her\s+|your\s+)?(?:riot\s+)?(?:shield|rifle|shotgun|carbine|baton|pistol|gun|weapon))\b/i;
const RE_LIGHT_ON = /\b(switches?\s+on|turns?\s+on|clicks?\s+on|flicks?\s+on|shines?|lights?)\b/i;
const RE_LIGHT_OFF = /\b(switches?\s+off|turns?\s+off|clicks?\s+off|flicks?\s+off|kills?\s+the\s+(?:light|torch|beam))\b/i;
const RE_OPEN = /\b(opens?|pries?\s+open|flips?\s+open|uncaps?)\b/i;
const RE_CLOSE = /\b(closes?|shuts?|snaps?\s+shut)\b/i;

function isTwoHandItemId(id) {
  return /^(carbine|shotgun|hunting_rifle|bow|axe|pry_bar|hammer|pole_tool|bat|sword|crate)$/.test(id || "");
}

function isAimItemId(id) {
  return /^(flashlight|carbine|shotgun|hunting_rifle|bow|binoculars|phone)$/.test(id || "");
}

function isHangItemId(id) {
  return /^(bag|container|fuel_can|keys)$/.test(id || "");
}

function drawStowSpec(mount, itemId, hand = "R") {
  if (mount === "holster" && itemId === "pistol" && hand === "R") return { draw: "pistol_draw", stow: "pistol_holster", dur: 0.65, switchAt: 0.35 };
  if (hand === "L") return { draw: "belt_draw_l", stow: "belt_stow_l", dur: 0.55, switchAt: 0.21 };
  if (mount === "back") return { draw: "back_draw", stow: "back_stow", dur: 0.72, switchAt: 0.30 };
  return { draw: "belt_draw", stow: "belt_stow", dur: 0.55, switchAt: 0.21 };
}

function pushLayerSeg(trActor, mask, seg) {
  if (!trActor) return;
  trActor.layers ||= [];
  let layer = trActor.layers.find((l) => l.mask === mask);
  if (!layer) {
    layer = { mask, segs: [] };
    trActor.layers.push(layer);
  }
  layer.segs.push({ clipMask: true, ...seg, t0: r3(Math.max(0, seg.t0)) });
}

function dedupLayerSegs(segs) {
  const sorted = [...(segs || [])].sort((a, b) => a.t0 - b.t0);
  const out = [];
  for (const s of sorted) {
    const prev = out[out.length - 1];
    if (prev && Math.abs(prev.t0 - s.t0) < 0.02) { out[out.length - 1] = s; continue; }
    if (prev && prev.clip === null && s.clip === null) continue;
    out.push(s);
  }
  return out;
}

function matchPropInText(text, registry) {
  const low = String(text || "").toLowerCase();
  const tw = new Set(words(low));
  const GENERIC_KW = /^(ring|with|from|long|heavy|service|iron|clear|police|custody|hand|small|large|metal|steel|old|new|standard|default|stow|prop|line|you|rhona|kit|pruitt|teo)$/;
  let best = null;
  let bestScore = 0;
  for (const r of registry) {
    let score = 0;
    const kwList = [
      ...(r.prop ? words(r.prop.replace(/_/g, " ")) : []),
      ...words(r.label || r.name),
      ...words(r.id.replace(/_/g, " ")),
    ].filter((w) => w.length >= 3 && !GENERIC_KW.test(w));
    for (const kw of new Set(kwList)) {
      if (tw.has(kw) || low.includes(kw)) score += 2;
    }
    if (r.prop && low.includes(r.prop.replace(/_/g, " ")) && !GENERIC_KW.test(r.prop)) score += 4;
    if (r.variant && r.variant.includes("_") && low.includes(r.variant.replace(/_/g, " "))) score += 3;
    if (score > bestScore) { bestScore = score; best = r; }
  }
  return bestScore > 0 ? best : null;
}

function findSurfacePrefab(set, mark = null) {
  const prefabs = set?.world?.prefabs || [];
  const surfaces = prefabs.filter((p) =>
    p.type === "booking_desk"
    || p.type === "holding_bench"
    || (p.type === "kit_item" && p.item === "furniture" && /^(desk|table)$/.test(p.params?.variant || ""))
  );
  if (!surfaces.length) return null;
  if (!mark) return surfaces[0];
  return surfaces.sort((a, b) => Math.hypot((a.pos?.[0] ?? 0) - mark.x, (a.pos?.[2] ?? 0) - mark.z) - Math.hypot((b.pos?.[0] ?? 0) - mark.x, (b.pos?.[2] ?? 0) - mark.z))[0];
}

function findNamedPerson(text, people, excludeId = null) {
  const low = String(text || "").toLowerCase();
  if (excludeId !== "you" && /\b(you|your)\b/.test(low)) return people.find((p) => p.id === "you") || null;
  for (const p of people) {
    if (p.zombie || p.id === excludeId || p.id === "you") continue;
    const names = [p.id, p.char?.name, p.char?.who].filter(Boolean);
    if (names.some((n) => new RegExp(`\\b${String(n).toLowerCase().replace(/[^a-z0-9 ]/g, "")}\\b`).test(low))) return p;
  }
  return null;
}

/**
 * Compile `scene.items[]` for `createSceneItems()` and report which `(actor, hand, id)` entries are owned by timeline items.
 */
export function compileSceneProps({ shieldOpening, speech = [], props, people, L, reservations = new Map(), set, tr, busy, subjectOf, findMark, D, shows = [], hour = 12, isBlackout = false, fights = [], vehCompiled = null }) {
  people = people.map(p => p.hands?.R === "riot_shield" ? { ...p, hands: leftShield(p.hands) } : p);
  const registry = [];
  const handledCastKeys = new Set(); // `${actorId}|${hand}|${itemId}`
  const markPropKey = (actorId, hand, itemId) => handledCastKeys.add(`${actorId}|${hand}|${itemId}`);

  const ensureEntry = ({ key, name, prop, id, variant, params, actor = null, hand = "R", stowedMount = null }) => {
    if (!id || !hasBuiltModel(id)) return null;
    // Skip architectural fixtures (those belong in world.prefabs, not handheld scene.items)
    if (/^(furniture|appliances|workstation|locker_safe|utility_panel|barrier|fence_gate|door)$/.test(id)) return null;
    const existing = registry.find((r) => (prop && r.prop === prop) || r.key === key);
    if (existing) return existing;
    const entry = {
      key: key || prop || `${id}_${registry.length + 1}`,
      name: prop || `${id}_${registry.length + 1}`,
      label: name || id.replace(/_/g, " "),
      prop: prop || null,
      id,
      variant: variant || null,
      params: { ...(variant ? { variant } : {}), ...(params || {}) },
      initActor: actor,
      initHand: hand,
      initStow: stowedMount,
      attach: [],
      joints: {},
      lightWindows: [],
      screen: null,
      usedInTimeline: false,
    };
    registry.push(entry);
    return entry;
  };

  // 1) Register items currently held or stowed by living actors (loadout + % STAGE)
  for (const p of people) {
    if (p.zombie) continue;
    const h = p.hands || {};
    for (const [hand, itemId] of [["R", h.R], ["L", h.L]]) {
      if (!itemId) continue;
      if (!hasBuiltModel(itemId)) continue;
      const pr = props.find(x => x.id === itemId && (h.props?.[hand] ? x.prop === h.props[hand] : !reservations.has(x.prop)))
        || props.find(x => x.id === itemId && !reservations.has(x.prop));
      const variant = h.variants?.[hand] || pr?.variant || null;
      if (isNativeRigWeapon(p, itemId, variant)) continue;
      const e = ensureEntry({
        key: `${p.id}_${hand}_${itemId}`,
        name: pr?.name || itemId,
        prop: h.props?.[hand] || pr?.prop || `${p.id}_${itemId}`,
        id: itemId,
        variant,
        params: pr?.params,
        actor: p.id,
        hand,
      });
      if (e) {
        e.attach.push({
          t: 0,
          mode: "hand",
          actor: p.id,
          hand,
          ...(isAimItemId(itemId) ? { aim: true, aimPitch: 8 } : {}),
          ...(isHangItemId(itemId) ? { hang: true } : {}),
          ...(isTwoHandItemId(itemId) && !h[hand === "R" ? "L" : "R"] ? { twoHand: true } : { twoHand: false }),
        });
        const transfer = reservations.get(e.prop);
        if (transfer && transfer.giver === p.id && transfer.hand === hand) {
          e.directed = true;
          e.attach.push(...transfer.events);
        }
        markPropKey(p.id, hand, itemId);
      }
    }
    for (const st of h.stowed || []) {
      if (!st?.id || isNativeRigWeapon(p, st.id) || !hasBuiltModel(st.id)) continue;
      // Only create stowed entry if not already held in hand
      if (h.R === st.id || h.L === st.id) continue;
      const pr = props.find((x) => x.id === st.id && (st.prop ? x.prop === st.prop : !reservations.has(x.prop)));
      const e = ensureEntry({
        key: `${p.id}_stow_${st.id}`,
        name: pr?.name || st.id,
        prop: st.prop || pr?.prop || `${p.id}_${st.id}_stow`,
        id: st.id,
        variant: st.variant || pr?.variant || null,
        params: pr?.params,
        actor: p.id,
        hand: "R",
        stowedMount: st.mount || "holster",
      });
      if (e) {
        e.attach.push({ t: 0, mode: "stow", actor: p.id, mount: st.mount || "holster" });
        e.usedInTimeline = true;
      }
    }
  }

  // 2) Register Đ4 props[] that are not yet carried at t=0 (may sit on a desk or be brought in mid-scene)
  for (const pr of props) {
    if (!pr?.id || !hasBuiltModel(pr.id)) continue;
    // Film sets own all parked coaches. Never infer a second bus from a narration verb.
    if (pr.id === "bus" && (set?.world?.filmSet || vehCompiled?.vehicles?.some(v =>
        v.model?.id === pr.id && (!pr.variant || v.model.variant === pr.variant)))) continue;
    if (/^(pistol|furniture|appliances|workstation|locker_safe|utility_panel|barrier|fence_gate|door)$/.test(pr.id)) continue;
    const already = registry.some((r) => (pr.prop && r.prop === pr.prop) || r.id === pr.id);
    if (!already) {
      ensureEntry({
        key: pr.prop || pr.id,
        name: pr.name,
        prop: pr.prop || pr.id,
        id: pr.id,
        variant: pr.variant || null,
        params: pr.params,
      });
    }
  }

  // 3) Discover additional interactive props mentioned in narration lines
  const implicit = L.filter(l => !l.direction?.spatial);
  for (const l of implicit) {
    if (l.dialogue) continue;
    if (!RE_PICK.test(l.text) && !RE_PUT.test(l.text) && !RE_HANDOVER.test(l.text) && !RE_LIGHT_ON.test(l.text) && !RE_WRAP.test(l.text)) continue;
    if (matchPropInText(l.text, registry)) continue;
    for (const fn of PROP_NOUN_FALLBACK) {
      if (fn.re.test(l.text) && hasBuiltModel(fn.id)) {
        ensureEntry({ key: `line_${fn.id}`, name: fn.id.replace(/_/g, " "), prop: `prop_${fn.id}`, id: fn.id, variant: fn.variant });
        break;
      }
    }
  }

  const freeHandOf = (actorId, t, prefer = "R") => {
    const busyHands = new Set();
    const p = people.find((x) => x.id === actorId);
    if (p?.hands?.R === "pistol" || (p?.fightMelee && p.hands?.R === p.fightMelee.item)) busyHands.add("R");
    if (p?.hands?.L === "pistol" || (p?.fightMelee && p.hands?.L === p.fightMelee.item)) busyHands.add("L");
    for (const r of registry) {
      const last = [...r.attach].reverse().find((s) => s.t <= t);
      if (last && last.mode === "hand" && last.actor === actorId) busyHands.add(last.hand || "R");
    }
    if (!busyHands.has(prefer)) return prefer;
    const alt = prefer === "R" ? "L" : "R";
    return !busyHands.has(alt) ? alt : prefer;
  };

  let lastTouchedProp = null;

  // 4) Compile prop events across narration lines L
  for (const l of implicit) {
    if (l.dialogue) continue;
    const txt = l.text;
    let targetProp = matchPropInText(txt, registry);
    if (!targetProp && /\b(it|them)\b/i.test(txt) && lastTouchedProp && (RE_PUT.test(txt) || RE_HANDOVER.test(txt) || RE_WRAP.test(txt) || RE_STOW.test(txt))) {
      targetProp = lastTouchedProp;
    }
    if (!targetProp || targetProp.directed) continue;
    lastTouchedProp = targetProp;

    const subj = subjectOf(l, people) || people.find((p) => p.id === "you");
    const actor = subj && !subj.zombie ? subj : people.find((p) => p.id === "you");
    if (!actor) continue;

    if (targetProp.id === "riot_shield" && (RE_STOW.test(txt) || RE_DRAW.test(txt))) {
      const shield = registry.find(r => r.id === "riot_shield" && r.initActor === actor.id && !r.directed);
      if (shield) {
        const stance = RE_STOW.test(txt) ? "stowed" : "ready";
        (shield.shieldCues ??= []).push({ t: l.a + 0.15, stance });
        continue;
      }
    }

    // A) Light toggle (flashlight / lantern / weapon light)
    if ((targetProp.id === "flashlight" || targetProp.id === "camp_cook" || targetProp.id === "carbine") && (RE_LIGHT_ON.test(txt) || RE_LIGHT_OFF.test(txt))) {
      targetProp.usedInTimeline = true;
      if (RE_LIGHT_OFF.test(txt)) {
        const lastW = targetProp.lightWindows[targetProp.lightWindows.length - 1];
        if (lastW && lastW[1] >= D - 0.1) lastW[1] = r3(l.a + 0.3);
      } else {
        targetProp.lightWindows.push([r3(l.a + 0.2), D]);
      }
    }

    // B) Open / close lid / cap / cover joints (only on items that actually have hinged/capped joints)
    if ((RE_OPEN.test(txt) || RE_CLOSE.test(txt)) && /^(paperwork|bottle|fuel_can|first_aid|crate|flashlight)$/.test(targetProp.id)) {
      const openVal = RE_CLOSE.test(txt) ? 0 : 95;
      const jointName = targetProp.id === "paperwork" ? "cover" : targetProp.id === "bottle" || targetProp.id === "fuel_can" ? "cap" : "lid";
      targetProp.joints[jointName] ||= [[0, RE_CLOSE.test(txt) ? 95 : 0]];
      targetProp.joints[jointName].push([r3(l.a + 0.25), openVal, "smooth"]);
      targetProp.usedInTimeline = true;
    }

    // C) Handover to another character
    if (RE_HANDOVER.test(txt)) {
      const recip = findNamedPerson(txt, people, actor.id) || (actor.id !== "you" ? people.find((p) => p.id === "you") : null);
      if (recip) {
        const tEv = r3(l.a + 0.35);
        const h = targetProp.id === "riot_shield" ? "L" : freeHandOf(recip.id, tEv, "R");
        targetProp.attach.push({
          t: tEv,
          mode: "hand",
          actor: recip.id,
          hand: h,
          blend: 0.35,
          ...(isAimItemId(targetProp.id) ? { aim: true, aimPitch: 8 } : {}),
          ...(isHangItemId(targetProp.id) ? { hang: true } : {}),
          twoHand: isTwoHandItemId(targetProp.id) && freeHandOf(recip.id, tEv, "L") === "L",
        });
        targetProp.usedInTimeline = true;
        if (!busy.get(actor.id)?.some(([a, b]) => l.a < b && l.b > a)) {
          tr.get(actor.id)?.upper.push({ t0: r3(l.a + 0.1), clip: "hand_over", fade: 0.2 }, { t0: r3(Math.min(D, l.b + 0.2)), clip: null, fade: 0.35 });
          busy.get(actor.id)?.push([l.a, l.b]);
        }
        continue;
      }
    }

    // D) Pick up / Grab / Bring in
    if (RE_PICK.test(txt)) {
      const tEv = r3(l.a + 0.35);
      const h = freeHandOf(actor.id, tEv, "R");
      // Check all props mentioned in this line (e.g. "with a heavy ring of keys and a chain")
      const mentioned = registry.filter((r) => matchPropInText(txt, [r]));
      const list = mentioned.length ? mentioned : [targetProp];
      list.forEach((pr, idx) => {
        const handSlot = pr.id === "riot_shield" ? "L" : idx === 0 ? h : freeHandOf(actor.id, tEv, h === "R" ? "L" : "R");
        const alreadyHeld = pr.attach.some((s) => s.mode === "hand" && s.actor === actor.id && s.t <= tEv);
        if (!alreadyHeld) {
          // If it wasn't on stage at t=0 and was brought in from outside/stairs, start hidden until arrival
          if (!pr.attach.length) {
            const broughtIn = /\b(comes?\s+back|returns?|brings?|fetches?)\b/i.test(txt);
            if (broughtIn) {
              pr.attach.push({ t: 0, mode: "hidden" });
            } else {
              const mk = findMark(txt);
              const surf = findSurfacePrefab(set, mk ? set.marks.get(mk.label) : null);
              if (surf) pr.attach.push({ t: 0, mode: "prefab", parent: surf.id, anchor: "top", offset: [0.15 * idx, 0, 0] });
              else pr.attach.push({ t: 0, mode: "world", pos: [r3(actor.pos[0] + 0.45), 0.04, r3(actor.pos[1] + 0.3)], rot: [0, 0, 1.57] });
            }
          }
          pr.attach.push({
            t: tEv,
            mode: "hand",
            actor: actor.id,
            hand: handSlot,
            blend: 0.3,
            ...(isAimItemId(pr.id) ? { aim: true, aimPitch: 8 } : {}),
            ...(isHangItemId(pr.id) ? { hang: true } : {}),
            twoHand: isTwoHandItemId(pr.id) && handSlot === "R" && freeHandOf(actor.id, tEv, "L") === "L",
          });
          pr.usedInTimeline = true;
        }
      });
      continue;
    }

    // E) Put down / Set down / Wrap onto door or surface
    if (RE_PUT.test(txt) || RE_WRAP.test(txt)) {
      const tEv = r3(l.a + 0.45);
      const mk = findMark(txt);
      const mObj = mk ? set.marks.get(mk.label) : null;
      const surf = findSurfacePrefab(set, mObj);
      if (RE_WRAP.test(txt) || (mObj && /door|double_door|shutter/.test(mObj.kind))) {
        const doorM = mObj && /door|double_door|shutter/.test(mObj.kind)
          ? mObj
          : [...set.marks.values()].find((m) => /door|double_door|shutter/.test(m.kind));
        if (doorM) {
          targetProp.attach.push({
            t: tEv,
            mode: "world",
            pos: [r3(doorM.x), 1.04, r3(doorM.z + (doorM.wall === "back" ? 0.14 : doorM.wall === "front" ? -0.14 : 0))],
            rot: [0, r3(doorM.facing ?? 0), 0],
            blend: 0.35,
          });
          targetProp.usedInTimeline = true;
        }
      } else if (surf && /\b(desk|table|counter|bench|shelf)\b/i.test(txt)) {
        targetProp.attach.push({ t: tEv, mode: "prefab", parent: surf.id, anchor: "top", offset: [0, 0, 0], blend: 0.3 });
        targetProp.usedInTimeline = true;
      } else {
        targetProp.attach.push({
          t: tEv,
          mode: "world",
          pos: [r3(actor.pos[0] + Math.sin(actor.yaw || 0) * 0.45), 0.04, r3(actor.pos[1] + Math.cos(actor.yaw || 0) * 0.45)],
          rot: [0, r3(actor.yaw || 0), 1.57],
          blend: 0.3,
        });
        targetProp.usedInTimeline = true;
      }
      continue;
    }

    // F) Stow / Draw / Raise / Lower
    if (RE_STOW.test(txt)) {
      const tStow = r3(l.a + 0.15);
      const mount = defaultStowMount(targetProp.id, targetProp.variant);
      const lastHand = [...targetProp.attach].reverse().find((s) => s.actor === actor.id && s.mode === "hand")?.hand || "R";
      const ds = drawStowSpec(mount, targetProp.id, lastHand);
      const mask = lastHand === "L" ? "armL" : "armR";
      targetProp.attach.push({ t: r3(tStow + ds.switchAt), mode: "stow", actor: actor.id, mount, blend: 0.28 });
      pushLayerSeg(tr.get(actor.id), mask, { t0: tStow, clip: ds.stow, fade: 0.15 });
      pushLayerSeg(tr.get(actor.id), mask, { t0: r3(tStow + ds.dur), clip: null, fade: 0.25 });
      targetProp.usedInTimeline = true;
    } else if (RE_DRAW.test(txt)) {
      const tEv = r3(l.a + 0.15);
      const h = freeHandOf(actor.id, tEv, "R");
      const spec = itemStanceSpec(targetProp.id, targetProp.variant, false, h);
      const mount = targetProp.initStow || defaultStowMount(targetProp.id, targetProp.variant);
      const ds = drawStowSpec(mount, targetProp.id, h);
      const mask = h === "L" ? "armL" : "armR";
      pushLayerSeg(tr.get(actor.id), mask, { t0: tEv, clip: ds.draw, fade: 0.12 });
      if (spec?.readyClip) pushLayerSeg(tr.get(actor.id), spec.mask || mask, { t0: r3(tEv + ds.dur), clip: spec.readyClip, fade: 0.2 });
      else pushLayerSeg(tr.get(actor.id), mask, { t0: r3(tEv + ds.dur), clip: null, fade: 0.25 });
      targetProp.attach.push({
        t: r3(tEv + ds.switchAt),
        mode: "hand",
        actor: actor.id,
        hand: h,
        stance: "ready",
        blend: 0.25,
        ...(isAimItemId(targetProp.id) ? { aim: true, aimPitch: 8 } : {}),
        ...(isHangItemId(targetProp.id) ? { hang: true } : {}),
        twoHand: isTwoHandItemId(targetProp.id) && freeHandOf(actor.id, tEv, "L") === "L",
      });
      targetProp.usedInTimeline = true;
    }
  }

  // 4b) Stance & Carry Resolver (patrol carry / ready / auto-stow for climb, drive, or busy hands)
  resolveActorStances({ people, fights, tr, vehCompiled, registry, D, shieldOpening, speech });

  // 5) Default flashlight light if scene is night/blackout and actor holds flashlight
  const isNight = hour >= 20 || hour < 5 || isBlackout;
  for (const r of registry) {
    if (r.id === "flashlight") {
      if (!r.lightWindows.length && (isNight || r.params.on)) {
        r.lightWindows.push([0, D]);
      }
      if (r.lightWindows.length) r.params.on = true;
    }
    if ((r.id === "phone" || r.id === "paperwork") && shows.length && !r.screen) {
      r.screen = { ...shows[0], t0: 0 };
    }
  }

  // 6) Emit `scene.items[]` specs for every prop that either starts in timeline or has lifecycle events
  const items = [];
  for (const r of registry) {
    if (!r.attach.length) continue; // unreferenced off-stage Đ4 prop not used in this scene
    // Sort and deduplicate attach states by timestamp
    const attach = r.attach
      .sort((a, b) => a.t - b.t)
      .filter((st, idx, arr) => !(idx > 0 && Math.abs(st.t - arr[idx - 1].t) < 0.05 && st.mode === arr[idx - 1].mode && st.actor === arr[idx - 1].actor && st.stance === arr[idx - 1].stance));

    items.push({
      name: r.name,
      id: r.id,
      ...(Object.keys(r.params).length ? { params: r.params } : {}),
      ...(Object.keys(r.joints).length ? { joints: r.joints } : {}),
      ...(r.lightWindows.length ? { light: { color: "#fff1d0", intensity: 14, distance: 16, cone: isNight, on: r.lightWindows } } : {}),
      ...(r.screen ? { screen: r.screen } : {}),
      attach: r.id === "riot_shield" ? attach.map(shieldAttachment) : attach,
    });
  }

  return { items, handledCastKeys, reservations };
}

function resolveActorStances({ people, fights, tr, vehCompiled, registry, D, shieldOpening, speech }) {
  for (const p of people) {
    if (p.zombie) continue;
    const h = p.hands || {};
    const tActor = tr?.get?.(p.id);
    if (!tActor) continue;
    const hardWins = collectHardStowWindows(p, tActor, vehCompiled, D);
    for (const entry of registry) {
      if (entry.id !== "riot_shield" || entry.initActor !== p.id || entry.directed) continue;
      planShield(entry, p, shieldOpening, hardWins, fights, speech, D,
        seg => pushLayerSeg(tActor, "armL", { ...seg, clipMask: !h.R }));
    }
    const noteMatch = String(p.note || "").match(/\b(stowed|carry|ready|guard|engage)\b/i);
    const noteStance = noteMatch ? (noteMatch[1].toLowerCase() === "guard" ? "ready" : noteMatch[1].toLowerCase()) : null;

    for (const [hand, itemId] of [["L", h.L], ["R", h.R]]) {
      if (!itemId || itemId === "riot_shield") continue;
      const otherBusy = !!(hand === "R" ? h.L : h.R);
      const entry = registry.find((r) => r.initActor === p.id && r.initHand === hand && r.id === itemId);
      if (entry?.directed) continue;
      const variant = h.variants?.[hand] || entry?.variant || null;
      const spec = itemStanceSpec(itemId, variant, otherBusy, hand);

      // Even non-weapon hand items (e.g. flashlight, keys) should stow on hard two-handed climb/drive/carry_box windows
      if (!spec) {
        for (const w of hardWins) {
          if (w.kind !== "both" || (itemId === "flashlight" && w.reason === "climb_ladder")) continue;
          if (!entry) continue;
          const mount = defaultStowMount(itemId, variant);
          const ds = drawStowSpec(mount, itemId, hand);
          const tStow = r3(Math.max(0, w.a - 0.5));
          entry.attach.push({ t: r3(tStow + ds.switchAt), mode: "stow", actor: p.id, mount, blend: 0.25 });
          const tBack = r3(w.b + 0.15);
          if (tBack < D - 0.6) {
            entry.attach.push({
              t: r3(tBack + ds.switchAt),
              mode: "hand",
              actor: p.id,
              hand,
              ...(isAimItemId(itemId) ? { aim: true, aimPitch: 8 } : {}),
              ...(isHangItemId(itemId) ? { hang: true } : {}),
              blend: 0.25,
            });
          }
        }
        continue;
      }

      const explicit = h.stances?.[hand] || noteStance;
      const baseStance = explicit || (fights.length && fights[0].t0 <= 1.0 ? "ready" : "carry");
      const mask = otherBusy ? "arm" + hand : spec.mask || "arm" + hand;
      const pose = (seg) => pushLayerSeg(tActor, mask, { ...seg, clipMask: !otherBusy });
      const st0 = entry?.attach?.find((a) => a.t === 0 && a.mode === "hand");

      if (baseStance === "stowed") {
        if (st0) {
          delete st0.hand; delete st0.stance; delete st0.grip; delete st0.aim; delete st0.aimPitch; delete st0.twoHand;
          st0.mode = "stow";
          st0.mount = defaultStowMount(itemId, variant);
        }
        continue;
      }

      const windows = propWindows(hardWins, hand, itemId, fights);
      const startsBusy = windows[0]?.a <= 0.35;
      const raised = baseStance === "ready" || baseStance === "engage";
      const resumeClip = raised ? spec.readyClip : spec.carryClip;
      // An item already attached at the cut must not fade in from a free arm.
      // A later narrated change replaces the initial pose only when it starts.
      if (!startsBusy && (baseStance === "carry" || raised)) {
        if (st0) {
          st0.stance = baseStance;
          st0.twoHand = raised ? spec.twoHandReady : spec.twoHandCarry;
          if (!raised && spec.gripCarry) st0.grip = spec.gripCarry;
          if (!raised && st0.aim) st0.aim = false;
        }
        if (!(fights.length && fights[0].t0 <= 0.6)) {
          pose({ t0: 0, clip: resumeClip, fade: st0 ? 0 : 0.15 });
        }
      }

      for (const w of windows) {
        if (w.keep) {
          pose({ t0: Math.max(0, w.a - 0.15), clip: null, fade: 0.15 });
          if (w.b < D) pose({ t0: w.b, clip: resumeClip, fade: 0.24 });
          continue;
        }
        const mount = defaultStowMount(itemId, variant);
        const ds = drawStowSpec(mount, itemId, hand);
        if (w.a <= 0.35) {
          if (st0) {
            entry.attach[entry.attach.indexOf(st0)] = { t: 0, mode: "stow", actor: p.id, mount };
          }
        } else {
          const start = Math.max(0, w.a - ds.dur - 0.15);
          pose({ t0: start, clip: ds.stow, fade: 0.15 });
          pose({ t0: w.a - 0.15, clip: null, fade: 0.15 });
          entry?.attach.push({ t: r3(Math.min(w.a - 0.25, start + ds.switchAt)), mode: "stow", actor: p.id, mount, blend: 0.25 });
        }
        const tBack = r3(w.b + 0.15);
        const nextFight = fights.find(f => f.t0 >= tBack);
        if (tBack + ds.dur >= D || (nextFight && nextFight.t0 - tBack <= 1.0)) continue;
        pose({ t0: tBack, clip: ds.draw, fade: 0.12 });
        pose({ t0: tBack + ds.dur, clip: resumeClip, fade: 0.24 });
        entry?.attach.push({
          t: r3(tBack + ds.switchAt), mode: "hand", actor: p.id, hand, stance: baseStance,
          ...(!raised && spec.gripCarry ? { grip: spec.gripCarry } : {}),
          ...(isAimItemId(itemId) ? { aim: raised, aimPitch: 8 } : {}),
          ...(isHangItemId(itemId) ? { hang: true } : {}),
          twoHand: raised ? spec.twoHandReady : spec.twoHandCarry, blend: 0.25,
        });
      }

      // Fight windows: raise / draw to ready before first blow, then hand off armR to fight.mjs, and restore carry afterward
      if (fights.length) {
        for (let fi = 0; fi < fights.length; fi++) {
          const f = fights[fi];
          const tPre = r3(Math.max(0, f.t0 - 0.65));
          if (baseStance === "carry") {
            if (spec.toReadyClip) {
              pose({ t0: tPre, clip: spec.toReadyClip, fade: 0.12 });
              pose({ t0: r3(tPre + 0.45), clip: spec.readyClip, fade: 0.15 });
            } else {
              pose({ t0: tPre, clip: spec.readyClip, fade: 0.15 });
            }
            if (entry) {
              entry.attach.push({
                t: r3(tPre + 0.15),
                mode: "hand",
                actor: p.id,
                hand,
                stance: "ready",
                ...(isAimItemId(itemId) ? { aim: true, aimPitch: 8 } : {}),
                twoHand: spec.twoHandReady,
                blend: 0.25,
              });
            }
          }
          // Release armR / upper right as the fight starts so fight.mjs blows & aims own the weapon
          if (mask !== "armL") {
            pose({ t0: r3(Math.max(0, f.t0 - 0.12)), clip: null, fade: 0.15 });
          }

          const tPost = r3(Math.min(D - 0.4, f.t1 + 0.8));
          const hasSoonFight = fights.some((nf, nIdx) => nIdx > fi && nf.t0 - f.t1 < 3.0);
          if (raised && mask !== "armL" && !hasSoonFight && tPost < D - 0.6) {
            pose({ t0: tPost, clip: resumeClip, fade: 0.3 });
          }
          if (baseStance === "carry" && !hasSoonFight && tPost < D - 0.6) {
            if (spec.toCarryClip) {
              pose({ t0: tPost, clip: spec.toCarryClip, fade: 0.15 });
              pose({ t0: r3(tPost + 0.45), clip: spec.carryClip, fade: 0.2 });
            } else {
              pose({ t0: tPost, clip: spec.carryClip, fade: 0.3 });
            }
            if (entry) {
              entry.attach.push({
                t: r3(tPost + 0.15),
                mode: "hand",
                actor: p.id,
                hand,
                stance: "carry",
                ...(spec.gripCarry ? { grip: spec.gripCarry } : {}),
                ...(isAimItemId(itemId) ? { aim: false } : {}),
                twoHand: spec.twoHandCarry,
                blend: 0.25,
              });
            }
          }
        }
      }
    }

    if (tActor.layers?.length) {
      tActor.layers = tActor.layers
        .map((l) => ({ ...l, segs: dedupLayerSegs(l.segs) }))
        .filter((l) => l.segs.length);
    }
  }
}
