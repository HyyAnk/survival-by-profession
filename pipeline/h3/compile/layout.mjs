// PROVISIONAL reader for the script format Đ3 (layout data: zones / marks / doors, `% STAGE` by marks) and Đ4 (props → items.json
// ids, hands / loadout, fortify) of docs/script-h3-bridge.md, for the S3 scene compiler (pipeline/h3/compile-scene.mjs).
//
// The real format is being written by the script-format session (Đ3/Đ4, 2026-12-10). Until it lands this module reads the shape
// the bridge doc describes, and EVERY field it reads is listed in ALIGN below — when the real format lands, change only this file
// (the compiler asks it for zones, marks, doors, stage tokens, hands, props and fortify, never the frontmatter directly).
//
// Where the data may come from (first hit wins, per place):
//   1. frontmatter `building_map[].layout: { zones, marks, doors }`
//   2. a fenced ```yaml block with `places: { "<place>": { zones, marks, doors } }` in the episode's `source/*_layout.md`
//      (Đ3: "the layout sheet stays markdown but has a data block"). Place keys match the building_map place without "the".
//   zone  { id, kind: room|hall|corridor|yard|street, size: [w, d] (m), name?, state?: held|lost|penned, height? }
//   mark  { id, zone, kind: point|desk|bench|chair|cell|door|double_door|shutter|stair|screen_wall|lockers|window,
//           side?: back|front|left|right, at?: [x, z] (m from the zone centre), name? }
//   door  { id, kind: open|hinged|roller|double|bars, between: [zoneA, zoneB | "outside"] }
//   % STAGE · `<who> at|from|to <mark> (note)` · `exit <mark>` · `<item> right|left hand` (tokens joined by " · " or " | ")
//   hands    [{ day, who, R?, L? }]               (Đ4 provisional: item ids per hand from that day on)
//   props    [{ item: "<name in the story>", id: "<items.json id>", params? }]
//   fortify  [{ day, place, zone, at?, what, item?, broken_day? }]
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { ROOT, readJson } from "../../lib/common.mjs";

export const ALIGN = [
  "layout source: building_map[].layout (inline) or a ```yaml places: block in source/*_layout.md — Đ3 may choose one",
  "place key = building_map place without its article (\"custody suite\")",
  "zone fields id / kind / size [w,d] / state / name / height",
  "mark fields id / zone / kind (vocabulary above) / side / at [x,z] / name",
  "door fields id / kind (open|hinged|roller|double|bars) / between [a, b|outside]",
  "% STAGE grammar: '<who> at|from|to <mark> (note)', 'exit <mark>', '<item> right|left hand'",
  "frontmatter `hands: [{day, who, R, L}]` (Đ4 may fold it into loadout)",
  "frontmatter `props[].id` (Đ4 calls it `item:` — the old free-text `item` is the story name here)",
  "frontmatter `fortify[]` with `place` (Đ4 example has only zone)",
];

export const placeKey = (s) => String(s || "").toLowerCase().replace(/^\s*(the|a|an)\s+/, "").replace(/[^a-z0-9]+/g, " ").trim();
export const words = (s) => String(s || "").toLowerCase().replace(/['’]s\b/g, "").replace(/[^a-z0-9]+/g, " ").split(" ").filter((w) => w && !STOP.has(w));
const STOP = new Set(["the", "a", "an", "of", "to", "in", "on", "at", "and", "your", "his", "her", "their", "from", "into", "with"]);

/** Every place's layout: Map placeKey → { zones, marks, doors, source }. */
export function readLayouts(epDir, front) {
  const out = new Map();
  const add = (key, data, source) => {
    const k = placeKey(key);
    if (!k || out.has(k) || !data) return;
    out.set(k, { zones: [].concat(data.zones || []), marks: [].concat(data.marks || []), doors: [].concat(data.doors || []), source });
  };
  for (const b of [].concat(front.building_map || [])) if (b && b.layout) add(b.place, b.layout, "frontmatter building_map.layout");
  const src = path.join(epDir, "source");
  if (fs.existsSync(src)) {
    for (const f of fs.readdirSync(src).filter((x) => /_layout\.md$/i.test(x))) {
      const md = fs.readFileSync(path.join(src, f), "utf8");
      for (const m of md.matchAll(/```ya?ml\s*\n([\s\S]*?)```/g)) {
        let y;
        try { y = YAML.parse(m[1]); } catch { continue; }
        for (const [k, v] of Object.entries(y?.places || {})) add(k, v, `source/${f}`);
      }
    }
  }
  return out;
}

/** The layout for a building_map entry (or a Situation Bar place when no entry matches). */
export function layoutFor(layouts, entry, barPlace) {
  for (const k of [entry?.place, entry?.bar, barPlace].map(placeKey).filter(Boolean)) if (layouts.has(k)) return layouts.get(k);
  return null;
}

/** `% STAGE` tokens by marks. Unknown tokens (old LEFT / RIGHT screen blocking) come back in `raw`. */
export function parseStage(text) {
  const out = { at: [], from: [], to: [], exit: [], hands: [], raw: [] };
  for (let tok of String(text || "").split(/\s*[·|]\s*/).map((s) => s.trim()).filter(Boolean)) {
    const note = tok.match(/\(([^)]*)\)\s*$/)?.[1] || "";
    tok = tok.replace(/\s*\([^)]*\)\s*$/, "").trim();
    let m;
    if ((m = tok.match(/^exit\s*:?\s*([a-z0-9_]+)$/i))) { out.exit.push(m[1].toLowerCase()); continue; }
    if ((m = tok.match(/^([a-z0-9_ ]+?)\s+(at|from|to)\s+([a-z0-9_]+)$/i))) {
      out[m[2].toLowerCase()].push({ who: m[1].trim().toLowerCase(), mark: m[3].toLowerCase(), note });
      continue;
    }
    if ((m = tok.match(/^([a-z0-9_ ]+?)\s+(right|left)\s+hand$/i))) { out.hands.push({ item: m[1].trim().toLowerCase().replace(/\s+/g, "_"), hand: m[2][0].toUpperCase() }); continue; }
    out.raw.push(tok + (note ? ` (${note})` : ""));
  }
  return out;
}

let ITEMS = null;
export function itemIds() {
  if (!ITEMS) {
    const j = readJson(path.join(ROOT, "channel", "atlas", "kit", "items.json"), { models: {} });
    ITEMS = new Set(Array.isArray(j.models) ? j.models.map((m) => m.id) : Object.keys(j.models || {}));
  }
  return ITEMS;
}

/** Props of the story: [{ name, id|null, params }] — `id` only when it is an items.json model. */
export function propItems(front) {
  return [].concat(front.props || []).filter(Boolean).map((p) => {
    const id = p.id || (itemIds().has(p.item) ? p.item : null);
    return { name: p.item || p.name || p.id, id: id && itemIds().has(id) ? id : null, wanted: id || null, params: p.params || null, look: p.look || "" };
  });
}

/** What a character holds on a day: { R, L } item ids (provisional `hands`, else the protagonist's loadout words). */
export function handsFor(front, who, day) {
  const rows = [].concat(front.hands || []).filter((h) => h && String(h.who).toLowerCase() === who && (h.day ?? 0) <= day);
  if (rows.length) {
    const last = rows.sort((a, b) => (a.day ?? 0) - (b.day ?? 0)).pop();
    return { R: last.R || null, L: last.L || null, source: "hands" };
  }
  if (who !== "you") return { R: null, L: null };
  const lo = [].concat(front.loadout || []).filter((l) => l && l.weapon && (l.day ?? 0) <= day).pop();
  if (!lo) return { R: null, L: null };
  const w = String(lo.weapon).toLowerCase();
  const pick = (re, id) => (re.test(w) ? id : null);
  const R = pick(/pistol/, "pistol") || pick(/shotgun/, "shotgun") || pick(/rifle|carbine/, "carbine") || pick(/axe/, "axe") || pick(/machete|sword/, "sword") || pick(/baton/, "baton") || pick(/knife/, "knife") || pick(/bat\b/, "bat");
  const L = pick(/shield/, "riot_shield");
  return { R, L, source: "loadout words" };
}

/** Fortifications standing in a place on a day. */
export function fortifyFor(front, place, day) {
  const k = placeKey(place);
  return [].concat(front.fortify || []).filter((f) => f && (!f.place || placeKey(f.place) === k) && (f.day ?? 0) <= day && (f.broken_day == null || day < f.broken_day));
}
