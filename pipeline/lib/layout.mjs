// Layout data per place, % STAGE by marks, props / loadout / fortify (docs/script-h3-bridge.md Đ3 + Đ4, 2026-12-10).
// Writer rule: docs/script-agent-layout-continuity-prompt.md. Everything lives in the script's frontmatter (one locked file):
//   building_map:
//     - place: "the custody suite"
//       site: BEL-police
//       layout:
//         zones: [ { id: lobby, state: held }, { id: cells, state: lost, then: [ { day: 12, state: held } ] } ]
//         marks: [ { id: desk, zone: lobby, item: furniture.desk }, { id: stairs_up, zone: lobby } ]
//         doors: [ { id: front_shutter, kind: roller, zones: [lobby, outside], state: closed } ]
//   % STAGE · dead from front_shutter · you at desk (cover) · baton right hand · exit stairs_up
//   props:   [ { id: long_shield, name: "the long shield", item: riot_shield.clear, look: "…" } ]
//   loadout: [ { day: 0, right: pistol.service, left: long_shield, belt: baton.police, source: "…" }, { day: 30, lost: [pistol], why: "…" } ]
//   fortify: [ { day: 2, zone: lobby, at: front_shutter, what: "lockers welded across the shutter", item: locker_safe, broken_day: 23 } ]
// Checks bite only for H3 scripts that use one of these blocks; H2 scripts are never touched (parseScript is unchanged).
// Unknown item ids are warnings that also become `needs` (kind item) — never a stop.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { placeOfBar } from "./atlas-sites.mjs";
import { castIds } from "./script.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const ITEMS_FILE = path.join(ROOT, "channel", "atlas", "kit", "items.json");

export const ID = /^[a-z][a-z0-9_]*$/;
const REF = /^[a-z][a-z0-9_]*(\.[a-z0-9_]+)?$/;
export const ZONE_STATES = ["held", "contested", "lost", "open", "sealed"];
export const DOOR_STATES = ["open", "closed", "locked", "broken", "barricaded"];
/** Door kinds: the variants of items.json `door` and `fence_gate`, plus `hatch` and `opening` (a gap with nothing to shut).
 *  `prefab` = the H3 builder in channel/h3/engine/prefabs.js that draws it today (null = none yet: the item model). */
const DOOR_PREFAB = { roller: "roller_shutter", wood: "hinged_door", steel: "hinged_door", glass: "hinged_door", bars: "cell_door", double: "gym_double_doors", hatch: "hatch_claw" };
const DOOR_EXTRA = ["hatch", "opening"];
export const SLOTS = ["right", "left", "both", "back", "chest", "belt"];
export const OUTSIDE = "outside"; // a zone every layout has: the street / open ground beyond its doors
// % STAGE grammar: "<who> <relation> <ref> (<note>)"; a ref is written bare right after the relation word
const RELS = new Set(["from", "at", "to", "by", "behind", "into", "through", "on", "near", "past", "toward", "towards", "via", "under", "over", "onto", "inside", "beside", "exit", "across", "along", "in"]);
const SCREEN = /^(left|right|centre|center|far|near|front|back|middle|foreground|background)$/i;
const PROSE = new Set(["the", "a", "an", "his", "her", "their", "its", "my", "your", "our", "this", "that", "these", "those", "one", "two", "three", "four", "five", "six", "each", "all", "both", "them", "him", "me", "us", "it", "you", "foot", "cover", "guard", "watch", "once", "last", "first", "top", "bottom", "end", "front", "back", "side", "turn", "time", "line"]);
const idOf = (s) => String(s || "").toLowerCase().replace(/^(the|a|an)\s+/, "").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

let ITEMS = null;
function items() {
  if (ITEMS) return ITEMS;
  const models = fs.existsSync(ITEMS_FILE) ? JSON.parse(fs.readFileSync(ITEMS_FILE, "utf8")).models || [] : [];
  const byId = new Map(), byVar = new Map(), byAlias = new Map();
  const push = (m, k, id) => { const a = m.get(k) || []; if (!a.includes(id)) a.push(id); m.set(k, a); };
  for (const m of models) {
    byId.set(m.id, m);
    for (const v of Object.keys(m.variants || {})) push(byVar, v, m.id);
    for (const a of m.h2 || []) push(byAlias, String(a).replace(/\s+/g, "_"), m.id);
  }
  return (ITEMS = { byId, byVar, byAlias, doorKinds: [...new Set([...Object.keys(byId.get("door")?.variants || {}), ...Object.keys(byId.get("fence_gate")?.variants || {}), ...DOOR_EXTRA])] });
}
export const doorKinds = () => items().doorKinds;

/** An item ref → { ok, item, variant, group, held } or { ok: false, why }. Accepts `id`, `id.variant`, a variant name that only one
 *  model has (`machete` → knife.machete) or an H2 name only one model has (`sledgehammer` → hammer). */
export function resolveItem(ref) {
  const s = String(ref ?? "").trim().toLowerCase();
  if (!REF.test(s)) return { ok: false, why: `"${ref}" is not an item id (lower_case, optionally id.variant)` };
  const I = items();
  const [id, v] = s.split(".");
  const out = (mid, variant, extra = {}) => { const m = I.byId.get(mid); return { ok: true, ref: s, item: mid, variant: variant || null, group: m.group, held: !!m.held, ...extra }; };
  if (I.byId.has(id)) {
    const vars = Object.keys(I.byId.get(id).variants || {});
    if (v && !vars.includes(v)) return { ok: false, why: `items.json "${id}" has no variant "${v}" (${vars.join(", ") || "none"})` };
    return out(id, v);
  }
  if (v) return { ok: false, why: `no item "${id}" in channel/atlas/kit/items.json` };
  const vs = I.byVar.get(id) || [];
  if (vs.length === 1) return out(vs[0], id);
  if (vs.length > 1) return { ok: false, why: `"${id}" is a variant of ${vs.join(" and ")} — write ${vs.map((x) => `${x}.${id}`).join(" or ")}` };
  const as = I.byAlias.get(id) || [];
  if (as.length === 1) return out(as[0], null, { alias: id });
  if (as.length > 1) return { ok: false, why: `"${id}" could be ${as.join(" or ")} — write the items.json id` };
  return { ok: false, why: `"${s}" is not in channel/atlas/kit/items.json` };
}

/** The story's day range: frontmatter `days: "0-60"` (a sequel "60-120"), else the Situation Bars' days. */
export function storyDays(front, lines = []) {
  const m = String(front.days ?? "").match(/(\d+)\s*[-–—]\s*(\d+)/);
  if (m) return [Number(m[1]), Number(m[2])];
  const ds = lines.filter((l) => l.kind === "bar" && l.day != null).map((l) => l.day);
  return ds.length ? [Math.min(...ds), Math.max(...ds)] : [0, 60];
}
const isDay = (d) => Number.isInteger(d) && d >= 0;
const list = (x) => (x == null ? [] : [].concat(x)).filter((v) => v != null && v !== "");

/** Who carries what on a day: the last loadout state on or before `day` (null before the first entry). */
export function carryOn(loadout, who, day) {
  let cur = null;
  for (const s of loadout?.[who] || []) if (s.day <= day) cur = s;
  return cur;
}

/** Checks Đ3 + Đ4 on a parsed script. Returns { used, warnings, advice, needs, places, stage, props, loadout, fortify }. */
export function checkLayout(front, lines = []) {
  const out = { used: false, warnings: [], advice: [], needs: [], places: [], stage: [], props: [], loadout: {}, fortify: [] };
  if (!/^h3$/i.test(String(front.production_method || ""))) return out;
  const map = [].concat(front.building_map || []).filter((b) => b && typeof b === "object");
  const propsIn = [].concat(front.props || []).filter((p) => p && typeof p === "object");
  const people = [["you", front.protagonist ? { ...front.protagonist, loadout: front.loadout ?? front.protagonist.loadout } : { loadout: front.loadout }]];
  for (const k of ["heroine", "companions", "supporting", "extras"]) for (const c of [].concat(front[k] || [])) if (c && typeof c === "object") people.push([idOf(c.id || String(c.name || "").trim().split(/\s+/)[0] || c.who), c]);
  const structured = (e) => e && typeof e === "object" && (SLOTS.some((k) => k in e) || Array.isArray(e.lost) || REF.test(String(e.lost ?? "")));
  out.used = map.some((b) => b.layout) || !!front.fortify || propsIn.some((p) => REF.test(String(p.item ?? ""))) || people.some(([, c]) => [].concat(c.loadout || []).some(structured));
  if (!out.used) return out;
  const W = (m) => out.warnings.push(m), A = (m) => out.advice.push(m);
  const [d0, d1] = storyDays(front, lines);
  const inStory = (d) => isDay(d) && d >= d0 && d <= d1;
  const needSeen = new Set();
  const needItem = (ref, what, from, day) => {
    const key = String(ref || what).toLowerCase();
    if (needSeen.has(key)) return;
    needSeen.add(key);
    out.needs.push({ kind: "item", what: what || String(ref), ref: ref || null, from, ...(day != null ? { day } : {}) });
  };
  const ids = castIds(front);

  // ---- Đ3 layouts
  const byPlace = new Map(); // place name → resolved layout
  for (const b of map) {
    if (!b.layout) continue;
    const L = b.layout, P = b.place || b.bar || "?";
    const where = `building_map "${P}" layout`;
    const r = { place: b.place, bar: b.bar || null, site: b.site || null, zones: [], marks: [], doors: [] };
    const taken = new Map([[OUTSIDE, "zone"]]);
    const own = (id, kind) => {
      if (!ID.test(String(id ?? ""))) { W(`${where}: ${kind} id "${id}" — lower_case_with_underscores`); return false; }
      if (taken.has(id)) { W(`${where}: id "${id}" used twice (${taken.get(id)} and ${kind}) — zone, mark and door ids share one name list per place`); return false; }
      taken.set(id, kind);
      return true;
    };
    for (const z of [].concat(L.zones || [])) {
      if (!z || !own(z.id, "zone")) continue;
      const states = [{ day: d0, state: z.state }];
      if (!ZONE_STATES.includes(z.state)) W(`${where}: zone ${z.id} state "${z.state}" — expected ${ZONE_STATES.join(" | ")}`);
      for (const t of [].concat(z.then || [])) {
        if (!inStory(t?.day)) W(`${where}: zone ${z.id} then.day ${t?.day} is outside the story (Day ${d0}–${d1})`);
        if (!ZONE_STATES.includes(t?.state)) W(`${where}: zone ${z.id} then.state "${t?.state}" — expected ${ZONE_STATES.join(" | ")}`);
        states.push({ day: t?.day, state: t?.state });
      }
      r.zones.push({ id: z.id, state: z.state, ...(z.what ? { what: z.what } : {}), states });
    }
    const zoneIds = new Set([OUTSIDE, ...r.zones.map((z) => z.id)]);
    if (!r.zones.length) W(`${where}: no zones`);
    for (const m of [].concat(L.marks || [])) {
      if (!m || !own(m.id, "mark")) continue;
      if (!zoneIds.has(m.zone)) W(`${where}: mark ${m.id} is in zone "${m.zone}", which this layout does not have (${[...zoneIds].join(", ")})`);
      const e = { id: m.id, zone: m.zone, ...(m.what ? { what: m.what } : {}) };
      if (m.item != null) {
        const it = resolveItem(m.item);
        if (it.ok) e.item = it; else { W(`${where}: mark ${m.id} item — ${it.why}`); needItem(m.item, m.what || `${m.item} (${P}, mark ${m.id})`, "layout"); e.item = { ok: false, ref: m.item }; }
      }
      r.marks.push(e);
    }
    const kinds = doorKinds();
    for (const d of [].concat(L.doors || [])) {
      if (!d || !own(d.id, "door")) continue;
      const kind = String(d.kind || "").toLowerCase();
      if (!kinds.includes(kind)) W(`${where}: door ${d.id} kind "${d.kind}" — expected ${kinds.join(" | ")}`);
      const zs = list(d.zones);
      if (zs.length !== 2) W(`${where}: door ${d.id} needs zones: [a, b] (the two sides it joins; "${OUTSIDE}" for the street)`);
      for (const z of zs) if (!zoneIds.has(z)) W(`${where}: door ${d.id} opens on zone "${z}", which this layout does not have (${[...zoneIds].join(", ")})`);
      if (d.state != null && !DOOR_STATES.includes(d.state)) W(`${where}: door ${d.id} state "${d.state}" — expected ${DOOR_STATES.join(" | ")}`);
      const item = Object.keys(items().byId.get("door")?.variants || {}).includes(kind) ? "door" : Object.keys(items().byId.get("fence_gate")?.variants || {}).includes(kind) ? "fence_gate" : null;
      r.doors.push({ id: d.id, kind, zones: zs, state: d.state || "closed", item, variant: item ? kind : null, prefab: DOOR_PREFAB[kind] || null, ...(d.what ? { what: d.what } : {}) });
    }
    out.places.push(r);
    byPlace.set(b, r);
  }
  const layoutOf = (b) => (b ? byPlace.get(b) : null);
  const refIn = (L, id) => (id === OUTSIDE ? "zone" : L.zones.some((z) => z.id === id) ? "zone" : L.marks.some((m) => m.id === id) ? "mark" : L.doors.some((d) => d.id === id) ? "door" : null);

  // ---- Đ4 props
  const propById = new Map();
  for (const p of propsIn) {
    const legacy = p.item != null && !REF.test(String(p.item));
    const name = p.name || (legacy ? p.item : null) || p.id || p.item;
    const e = { ...(p.id ? { id: p.id } : {}), name, ...(p.look ? { look: p.look } : {}) };
    if (p.id != null) {
      if (!ID.test(String(p.id))) W(`props "${name}": id "${p.id}" — lower_case_with_underscores`);
      else if (propById.has(p.id)) W(`props: id "${p.id}" used twice`);
      else propById.set(p.id, e);
    }
    if (legacy || p.item == null) {
      W(`props "${name}": no items.json id — write \`name: "${name}"\` + \`item: <id>\` (node pipeline/script-needs.mjs suggests close ones); until then it is a need`);
      needItem(null, `${name}${p.look ? ` — ${p.look}` : ""}`, "props");
      e.item = null;
    } else {
      const it = resolveItem(p.item);
      if (it.ok) e.item = it;
      else { W(`props "${name}": ${it.why} — it becomes a need`); needItem(p.item, `${name}${p.look ? ` — ${p.look}` : ""}`, "props"); e.item = { ok: false, ref: p.item }; }
    }
    out.props.push(e);
  }
  const resolveHeld = (ref, who, day) => {
    const s = String(ref).trim();
    if (propById.has(s)) return { prop: s, ...(propById.get(s).item || {}) };
    const it = resolveItem(s);
    if (it.ok) return it;
    W(`loadout of ${who}, Day ${day}: ${it.why} — it becomes a need`);
    needItem(s, s.replace(/[._]/g, " "), "loadout", day);
    return { ok: false, ref: s };
  };

  // ---- Đ4 loadout: who holds what, by day and hand (slots merge; `lost` removes)
  for (const [who, c] of people) {
    const entries = [].concat(c.loadout || []).filter((e) => e && typeof e === "object");
    if (!entries.some(structured)) {
      if (entries.length) A(`loadout of ${who} has no hands yet (right / left / both / back / chest / belt): H3 will guess from the words`);
      continue;
    }
    if (who !== "you" && !ids.has(who)) W(`loadout for "${who}", who is no character id`);
    const carry = { right: null, left: null, both: null, back: [], chest: [], belt: [] };
    const states = [];
    entries.map((e, i) => [e, i]).sort((a, b) => (a[0].day - b[0].day) || (a[1] - b[1])).forEach(([e]) => {
      const day = e.day;
      if (!inStory(day)) W(`loadout of ${who}: day ${day} is outside the story (Day ${d0}–${d1})`);
      if (!structured(e)) { if (e.weapon || e.lost) A(`loadout of ${who}, Day ${day}: "${String(e.weapon || e.lost).slice(0, 50)}" has no hands — add right / left / both / back / chest / belt`); states.push({ day, ...JSON.parse(JSON.stringify(carry)), text: e.weapon || e.lost, ...(e.source ? { source: e.source } : {}), ...(e.why ? { why: e.why } : {}) }); return; }
      if (e.both != null && (e.right != null || e.left != null)) W(`loadout of ${who}, Day ${day}: both and right / left in one entry — a two-handed hold leaves no hand free`);
      for (const k of ["right", "left", "both"]) if (e[k] != null) {
        if (list(e[k]).length > 1) W(`loadout of ${who}, Day ${day}: ${k} holds ${list(e[k]).length} things — one per hand (the rest go on back / chest / belt)`);
        carry[k] = list(e[k]).length ? resolveHeld(list(e[k])[0], who, day) : null;
      }
      if (e.both != null && carry.both) carry.right = carry.left = null;
      if ((e.right != null || e.left != null) && carry.both) carry.both = null;
      for (const k of ["back", "chest", "belt"]) if (e[k] != null) carry[k] = list(e[k]).map((x) => resolveHeld(x, who, day));
      if (e.lost != null) {
        const gone = list(e.lost).map((x) => String(x).trim().toLowerCase());
        const hit = (h) => h && (gone.includes("all") || gone.includes(h.prop) || gone.includes(h.ref) || gone.includes(h.item));
        let any = false;
        for (const k of ["right", "left", "both"]) if (hit(carry[k])) { carry[k] = null; any = true; }
        for (const k of ["back", "chest", "belt"]) { const n = carry[k].length; carry[k] = carry[k].filter((h) => !hit(h)); any ||= carry[k].length !== n; }
        if (!any && !gone.includes("all")) W(`loadout of ${who}, Day ${day}: lost ${gone.join(", ")} — nothing like it is carried then`);
      }
      states.push({ day, right: carry.right, left: carry.left, both: carry.both, back: [...carry.back], chest: [...carry.chest], belt: [...carry.belt], ...(e.weapon ? { text: e.weapon } : {}), ...(e.source ? { source: e.source } : {}), ...(e.why ? { why: e.why } : {}) });
    });
    out.loadout[who] = states;
  }

  // ---- Đ4 fortify: { day, zone, what, place?, at?, item?, broken_day? }
  const withLayout = map.filter((b) => byPlace.has(b));
  const placeByName = (s) => { const k = String(s).toLowerCase().trim(); return map.find((b) => [b.place, b.bar, b.site].some((x) => x && String(x).toLowerCase().trim() === k)) || null; };
  for (const f of [].concat(front.fortify || [])) {
    if (!f || typeof f !== "object") continue;
    const tag = `fortify "${String(f.what || f.zone || "?").slice(0, 40)}"`;
    if (!f.what) W(`${tag}: what missing (plain words: "lockers welded across the shutter")`);
    if (!inStory(f.day)) W(`${tag}: day ${f.day} is outside the story (Day ${d0}–${d1})`);
    if (f.broken_day != null && (!inStory(f.broken_day) || f.broken_day < f.day)) W(`${tag}: broken_day ${f.broken_day} must fall between its day ${f.day} and Day ${d1}`);
    let b = null;
    if (f.place) { b = placeByName(f.place); if (!b) W(`${tag}: place "${f.place}" is no building_map place`); }
    else {
      const hits = withLayout.filter((x) => byPlace.get(x).zones.some((z) => z.id === f.zone));
      if (hits.length === 1) b = hits[0];
      else if (hits.length > 1) W(`${tag}: zone "${f.zone}" is in ${hits.length} places — add place: "<building_map place>"`);
    }
    const L = layoutOf(b);
    if (b && !L) W(`${tag}: place "${b.place}" has no layout`);
    if (L && !L.zones.some((z) => z.id === f.zone)) W(`${tag}: zone "${f.zone}" is not in the layout of "${b.place}" (${L.zones.map((z) => z.id).join(", ")})`);
    if (!b && !f.place && !withLayout.some((x) => byPlace.get(x).zones.some((z) => z.id === f.zone))) W(`${tag}: zone "${f.zone}" is in no layout`);
    if (L && f.at != null && !["mark", "door"].includes(refIn(L, f.at))) W(`${tag}: at "${f.at}" is no mark or door of "${b.place}"`);
    const e = { day: f.day, place: b?.place || f.place || null, zone: f.zone, what: f.what, ...(f.at ? { at: f.at } : {}), ...(f.broken_day != null ? { broken_day: f.broken_day } : {}) };
    if (f.item != null) {
      const it = resolveItem(f.item);
      if (it.ok) e.item = it; else { W(`${tag}: item — ${it.why} — it becomes a need`); needItem(f.item, f.what || String(f.item), "fortify", f.day); e.item = { ok: false, ref: f.item }; }
    }
    out.fortify.push(e);
  }

  // ---- Đ3 % STAGE by marks (on the scene's % CAST line, `stage` joined with " | ")
  const bars = new Map(lines.filter((l) => l.kind === "bar").map((l) => [l.scene, l]));
  for (const c of lines.filter((l) => l.kind === "cast" && l.stage)) {
    const bar = bars.get(c.scene);
    const b = bar ? placeOfBar(front, bar.text) : null;
    const L = layoutOf(b);
    const where = `% STAGE in scene ${c.scene}${bar ? ` (${bar.text.slice(0, 40)})` : ""}`;
    const clauses = [];
    for (const raw of c.stage.split(/\s*[·|]\s*/).filter(Boolean)) {
      const note = [...raw.matchAll(/\(([^)]*)\)/g)].map((m) => m[1].trim()).join("; ");
      const toks = raw.replace(/\([^)]*\)/g, " ").split(/\s+/).map((t) => t.replace(/[:;,.!?]+$/, "")).filter(Boolean);
      const cl = { text: raw };
      if (note) cl.note = note;
      const bare = raw.replace(/\([^)]*\)/g, " ");
      const hold = bare.match(/\b([a-z][a-z0-9_.]*)\s+(right|left|both)\s+hands?\b/);
      const i = toks.findIndex((t) => RELS.has(t.toLowerCase()));
      let whoTxt = i >= 0 ? toks.slice(0, i).join(" ").trim() : hold ? bare.slice(0, hold.index).trim() : toks.join(" ").trim();
      // a screen word (LEFT / RIGHT / FAR …, H2 style, still accepted) in the who part is a position, not a name
      const scr = whoTxt.split(/\s+/).find((t) => SCREEN.test(t) && t === t.toUpperCase());
      if (scr) { cl.screen = scr.toUpperCase(); whoTxt = whoTxt.split(/\s+/).filter((t) => t !== scr).join(" "); }
      if (whoTxt) { cl.who = whoTxt; const wid = idOf(whoTxt); if (wid === "you" || ids.has(wid)) cl.who_id = wid; }
      if (i >= 0) {
        cl.rel = toks[i].toLowerCase();
        const nx = toks[i + 1];
        if (nx && SCREEN.test(nx) && nx === nx.toUpperCase()) cl.screen = nx.toUpperCase();
        else if (nx && !PROSE.has(nx.toLowerCase()) && !RELS.has(nx.toLowerCase()) && !/^\d/.test(nx) && /^[a-z][a-z0-9_]*$/i.test(nx) && nx === nx.toLowerCase()) {
          const kind = L ? refIn(L, nx) : null;
          if (kind) { cl.ref = nx; cl.kind = kind; }
          else if (ids.has(nx)) { cl.ref = nx; cl.kind = "person"; }
          else if (L) {
            const other = out.places.find((p) => p !== L && refIn(p, nx));
            W(`${where}: "${nx}" is no zone, mark or door of "${b.place}"${other ? ` (it is in "${other.place}")` : ` (${[...L.zones, ...L.marks, ...L.doors].map((x) => x.id).join(", ")})`} — fix the id, add it to the layout, or write prose with "the"`);
            cl.ref = nx; cl.kind = null;
          } else if (nx.includes("_")) A(`${where}: "${nx}" looks like a mark, but "${b?.place || barPlaceText(bar)}" has no layout`);
        }
      } else if (!hold) { const s = toks.find((t) => SCREEN.test(t) && t === t.toUpperCase()); if (s) cl.screen = s.toUpperCase(); }
      if (hold) {
        const who = cl.who_id || "you";
        const it = propById.has(hold[1]) ? { prop: hold[1], ...(propById.get(hold[1]).item || {}) } : resolveItem(hold[1]);
        const stanceM = note.match(/\b(stowed|carry|ready|engage)\b/i);
        cl.hold = {
          who,
          slot: hold[2].toLowerCase(),
          ref: hold[1],
          ...(stanceM ? { stance: stanceM[1].toLowerCase() } : {}),
          ...(it.ok || it.prop ? { item: it.item, variant: it.variant ?? null, ...(it.prop ? { prop: it.prop } : {}) } : {}),
        };
        const day = bar?.day;
        const cur = day != null ? carryOn(out.loadout, who, day) : null;
        if (!it.ok && !it.prop) W(`${where}: held "${hold[1]}" — ${it.why}`);
        else if (cur) {
          const carried = [cur.right, cur.left, cur.both, ...(cur.back || []), ...(cur.chest || []), ...(cur.belt || [])].filter(Boolean);
          if (!carried.some((h) => (it.prop && h.prop === it.prop) || h.item === it.item)) W(`${where}: ${who} holds ${hold[1]}, but the loadout on Day ${day} has ${carried.map((h) => h.prop || h.ref || h.item).join(", ") || "nothing"} (Writing Rules v6.2: % STAGE weapons match the loadout)`);
        }
      }
      clauses.push(cl);
    }
    out.stage.push({ scene: c.scene, part: c.part, day: bar?.day ?? null, place: b?.place || null, clauses });
  }
  return out;
}
const barPlaceText = (bar) => (bar ? String(bar.text).split("·").slice(2).join(" ").trim() : "?");
