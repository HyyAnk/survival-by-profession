// The scene compiler's reader of the Đ3 / Đ4 script data (docs/script-h3-bridge.md, writer rule
// docs/script-agent-layout-continuity-prompt.md). Ingest parses the frontmatter blocks with pipeline/lib/layout.mjs into
// `episode.json → h3 { places, stage, props, loadout, fortify }`; this file turns that into what the set builder (set.mjs) and the
// compiler need. The script names spots, never metres — so the SIZES and POSITIONS are this file's guesses (listed in ASSUME):
//   zone   { id, state, what?, states[] }                      → { id, kind: room|hall|corridor|yard, size [w, d], state, name }
//   mark   { id, zone, what?, item? }                          → { id, zone, kind (desk|bench|chair|cell|lockers|screen_wall|stair|…) }
//   door   { id, kind, zones [a, b], state, prefab }           → an opening (shared wall when a and b stand side by side in the set,
//                                                                 else a wall of the inside zone) + a mark with the door's id
//   zones are set side by side along +x in the order the doors chain them (the first zone listed starts the chain)
//   % STAGE clauses { who, who_id, rel, ref, kind, note, hold } → { at, from, to, exit, hands, raw } (zone refs = the zone's middle)
//   loadout (carryOn by day, slots right / left / both / belt)   → hands { R, L, holster }
//   props[].item / fortify[].item = items.json refs              → model ids
// Without `episode.json → h3` (a script that does not use the blocks) every place is a stand-in room and nobody holds anything.
import { carryOn } from "../../lib/layout.mjs";

export const ASSUME = [
  "zone size from its id + `what` words (corridor 14 × 3.4 m, cells 12 × 3.4, hall / gym 14 × 10, dock / garage 8 × 7, small rooms 6 × 5, lobby / control 10 × 8, yard / roof 18 × 14, else 9 × 7), widened for its marks",
  "zones side by side along +x in door-chain order; a door between zones that do not touch in that row opens on a back wall (gap)",
  "mark kind from its `item` (furniture.desk → desk …) or the words of `what` / its id; a mark with no kind word is a free spot",
  "a mark's wall: things that stand on a wall (doors, cells, lockers, screens, stairs, windows) take the nearest; free spots spread in the zone",
  "doors to `outside`: the free end wall of the first / last zone first, then the back wall; door state open / broken = an open gap",
  "a zone with no marks behind a single door (the gym behind the gym doors) is not built: its door opens on a back wall like a door to `outside`, and `<zone>` / `outside` in % STAGE mean that door",
];
// kept for the report (compile_report.md lists what the reader assumed)
export const ALIGN = ASSUME;

export const placeKey = (s) => String(s || "").toLowerCase().replace(/^\s*(the|a|an)\s+/, "").replace(/[^a-z0-9]+/g, " ").trim();
export const words = (s) => String(s || "").toLowerCase().replace(/['’]s\b/g, "").replace(/[^a-z0-9]+/g, " ").split(" ").filter((w) => w && !STOP.has(w));
const STOP = new Set(["the", "a", "an", "of", "to", "in", "on", "at", "and", "your", "his", "her", "their", "from", "into", "with"]);

let H3 = null; // episode.json → h3 of the episode being compiled
/** Bind the episode (call once, before the other functions). */
export function bindEpisode(ep) { H3 = ep?.h3 || null; return !!H3; }
export const hasData = () => !!H3;

// ---------- Đ3 places → set layouts ----------
const ZONE_GUESS = [
  [/\b(cells?|cell block|cage|kennels?)\b/, "corridor", [12, 3.4]],
  [/\b(corridor|hall ?way|passage|walkway|landing|gangway|tunnel|platform)\b/, "corridor", [14, 3.4]],
  [/\b(gym|hall|warehouse|ward|atrium|concourse|canteen|church|nave|hangar|depot)\b/, "hall", [14, 10]],
  [/\b(dock|garage|bay|loading|workshop|sally ?port)\b/, "room", [8, 7]],
  [/\b(yard|street|car ?park|roof|square|forecourt|court|field|lot|road)\b/, "yard", [18, 14]],
  [/\b(locker|store|storage|closet|toilet|wc|shower|cupboard|office|kitchen|stair ?well|stairs)\b/, "room", [6, 5]],
  [/\b(lobby|foyer|reception|front desk|control|briefing|custody|booking|room)\b/, "room", [10, 8]],
];
const MARK_GUESS = [
  [/\b(desk|counter|table|workbench|booking)\b/, "desk"],
  [/\b(bench|pew)\b/, "bench"],
  [/\b(chair|stool|seat|office chair|sofa)\b/, "chair"],
  [/\b(cells?|hatch(es)?|bars|cage)\b/, "cell"],
  [/\b(lockers?|metal locker|gun locker|safe|filing cabinet|wardrobe|bookcase|shop shelf|shelf|shelves)\b/, "lockers"],
  [/\b(screens?|monitors?|cctv|console|desktop pc|tv|server rack|radio desk|board)\b/, "screen_wall"],
  [/\b(stairs?|steps|stairway|ladder)\b/, "stair"],
  [/\b(window|windows)\b/, "window"],
  [/\b(shutter|roller)\b/, "shutter"],
  [/\b(door|doorway|gate|exit|entrance)\b/, "door"],
];
const SET_DOOR = { roller: "roller", double: "double", bars: "bars", opening: "open" }; // set.mjs kinds; the rest = hinged
const DOOR_MARK = { roller: "shutter", double: "double_door" };

const textOf = (...xs) => xs.filter(Boolean).map((x) => String(x).replace(/[._]/g, " ").toLowerCase()).join(" ");

function zoneShape(z, nMarks) {
  const t = textOf(z.id, z.what);
  let kind = "room", size = [9, 7];
  for (const [re, k, s] of ZONE_GUESS) if (re.test(t)) { kind = k; size = s; break; }
  // a wall needs about 2.4 m per thing standing on it, + a door's width at each end
  const w = Math.max(size[0], Math.min(24, 2.4 * nMarks + 3));
  return { kind, size: [w, size[1]] };
}
function markKind(m) {
  const t = textOf(m.item?.variant, m.item?.item, m.item?.ref, m.what, m.id);
  // "the foot of the main stair", "the end of the corridor": a spot near the thing, not the thing
  if (!m.item?.ok && /^(the )?(foot|bottom|top|head|end|corner|middle|edge|side) of\b/.test(textOf(m.what)) ) return "point";
  for (const [re, k] of MARK_GUESS) if (re.test(t)) return k;
  return "point";
}

/** One h3 place → the set layout { zones, marks, doors, gaps }. */
function layoutOf(P0) {
  let P = P0;
  const gaps = [];
  // a zone nobody stands in, behind one door, stays off the set (the beyond of that door)
  const doorsOf = (zid) => P.doors.filter((d) => d.zones.includes(zid));
  const beyond = new Set(P.zones.length > 1 ? P.zones.filter((z) => !P.marks.some((m) => m.zone === z.id) && doorsOf(z.id).length === 1 && doorsOf(z.id)[0].zones.every((x) => x === z.id || P.zones.some((y) => y.id === x))).map((z) => z.id) : []);
  P = { ...P, zones: P.zones.filter((z) => !beyond.has(z.id)) };
  const alias = {};
  // things on its walls: its marks + its doors to outside / the beyond (a door to a zone beside it is on the shared wall)
  const marksIn = (zid) => P.marks.filter((m) => m.zone === zid).length + P.doors.filter((d) => d.zones.includes(zid) && d.zones.some((x) => x === "outside" || beyond.has(x))).length;
  // order: follow the doors from the first zone (a chain keeps the doors on shared walls)
  const adj = new Map(P.zones.map((z) => [z.id, []]));
  for (const d of P.doors) { const [a, b] = d.zones; if (adj.has(a) && adj.has(b)) { adj.get(a).push(b); adj.get(b).push(a); } }
  const order = [];
  const left = new Set(P.zones.map((z) => z.id));
  const links = (id) => adj.get(id).filter((x) => left.has(x)).length;
  while (left.size) {
    // a chain starts at an end (≤ 1 link) — the first zone listed when it is one — so it runs through, not branching
    const first = P.zones.map((z) => z.id).find((id) => left.has(id));
    let cur = links(first) <= 1 ? first : [...left].find((id) => links(id) <= 1) || first;
    while (cur) {
      order.push(cur); left.delete(cur);
      cur = adj.get(cur).find((x) => left.has(x)) || null;
    }
  }
  const zById = new Map(P.zones.map((z) => [z.id, z]));
  const zones = order.map((id) => {
    const z = zById.get(id);
    const s = zoneShape(z, marksIn(id));
    return { id, kind: s.kind, size: s.size, state: z.state, name: z.what || id.replace(/_/g, " ") };
  });
  const idx = new Map(zones.map((z, i) => [z.id, i]));
  const marks = [];
  for (const m of P.marks) marks.push({ id: m.id, zone: m.zone, kind: markKind(m), name: m.what || m.id.replace(/_/g, " "), item: m.item?.ok ? m.item.ref : null });
  // zone ids are spots too ("you to cells" = into the cells): the middle of the zone
  for (const z of zones) marks.push({ id: z.id, zone: z.id, kind: "zone", at: [0, 0], name: z.name, synthetic: true });
  const doors = [];
  const sideUse = new Map();
  for (const d of P.doors) {
    const shut = !["open", "broken"].includes(d.state);
    const kind = shut ? SET_DOOR[d.kind] || "hinged" : "open";
    const [a, b] = d.zones;
    const inner = idx.has(a) && idx.has(b);
    for (const z of [a, b]) if ((z === "outside" || beyond.has(z)) && !alias[z]) alias[z] = d.id;
    doors.push({ id: d.id, kind, between: [a, b], state: d.state, real: d.kind, prefab: d.prefab });
    if (inner && Math.abs(idx.get(a) - idx.get(b)) === 1) {
      // on the shared wall: a spot just inside the first zone's right wall, so "you to cage_door" has a place to go
      const L = zones[Math.min(idx.get(a), idx.get(b))];
      marks.push({ id: d.id, zone: L.id, kind: "doorway", at: [L.size[0] / 2 - 0.7, 0], name: d.id.replace(/_/g, " "), synthetic: true });
      continue;
    }
    const zin = idx.has(a) ? a : idx.has(b) ? b : zones[0]?.id;
    if (inner) gaps.push({ kind: "layout", what: `door ${d.id} joins ${a} and ${b}, which do not stand side by side in the set — a doorway in a back wall` });
    const i = idx.get(zin);
    const used = sideUse.get(zin) || [];
    const ends = [...(i === 0 ? ["left"] : []), ...(i === zones.length - 1 ? ["right"] : [])];
    // a free end wall first (it reads as the way in), then the back wall — double doors only stand in a back wall today
    const side = d.kind === "double" ? (!used.includes("back") ? "back" : "back") : ends.find((s) => !used.includes(s)) || "back";
    used.push(side); sideUse.set(zin, used);
    marks.push({ id: d.id, zone: zin, kind: DOOR_MARK[d.kind] || "door", side, name: d.id.replace(/_/g, " "), synthetic: true });
  }
  return { zones, marks, doors, gaps, alias, beyond: [...beyond], source: "episode.json → h3" };
}

/** Every place's layout: Map placeKey → layout (keys: the building_map place and its bar). */
export function readLayouts() {
  const out = new Map();
  for (const P of H3?.places || []) {
    const L = layoutOf(P);
    for (const k of [P.place, P.bar]) if (k && !out.has(placeKey(k))) out.set(placeKey(k), L);
  }
  return out;
}

/** The layout for a building_map entry (or a Situation Bar place when no entry matches). */
export function layoutFor(layouts, entry, barPlace) {
  for (const k of [entry?.place, entry?.bar, barPlace].map(placeKey).filter(Boolean)) if (layouts.has(k)) return layouts.get(k);
  return null;
}

/** A zone's state on a day (its `then` changes); null when the place / zone is unknown. */
export function zoneStateOn(place, zid, day) {
  const P = (H3?.places || []).find((p) => placeKey(p.place) === placeKey(place));
  const z = P?.zones.find((x) => x.id === zid);
  let s = z?.state || null;
  for (const t of z?.states || []) if (t.day != null && t.day <= day) s = t.state;
  return s;
}

// ---------- Đ3 % STAGE ----------
const AT = new Set(["at", "by", "behind", "near", "beside", "on", "in", "inside", "under", "over", "across", "along"]);
const FROM = new Set(["from", "through", "via"]);
const TO = new Set(["to", "into", "toward", "towards", "onto", "past"]);

/** A scene's `% STAGE` as { at, from, to, exit, hands, raw } — from the parsed clauses (episode.json → h3.stage). */
export function stageFor(scene) {
  const out = { at: [], from: [], to: [], exit: [], hands: [], raw: [] };
  const S = (H3?.stage || []).find((s) => s.scene === scene.n);
  if (!S) {
    // no parsed clauses: keep the text for the agents
    for (const t of String(scene.cast?.stage || "").split(/\s*[·|]\s*/).filter(Boolean)) out.raw.push(t);
    return out;
  }
  for (const c of S.clauses) {
    if (c.hold) out.hands.push({ who: c.hold.who || "you", item: c.hold.item || c.hold.ref, variant: c.hold.variant || null, hand: c.hold.slot === "left" ? "L" : c.hold.slot === "both" ? "both" : "R" });
    if (!c.rel) { if (!c.hold) out.raw.push(c.text); continue; }
    const who = String(c.who_id || c.who || "").toLowerCase().trim();
    if (c.rel === "exit") { if (c.ref && c.kind) out.exit.push(c.ref); else out.raw.push(c.text); continue; }
    if (!c.ref || !["mark", "door", "zone"].includes(c.kind) || !who) { out.raw.push(c.text); continue; }
    const tok = { who, mark: c.ref, note: c.note || "", rel: c.rel };
    if (FROM.has(c.rel)) out.from.push(tok);
    else if (TO.has(c.rel)) out.to.push(tok);
    else if (AT.has(c.rel)) out.at.push(tok);
    else out.raw.push(c.text);
  }
  return out;
}

// ---------- Đ4 props, loadout, fortify ----------
/** Props of the story: [{ name, prop (its story id), id (items.json model) | null, variant, wanted (the ref), look }]. */
export function propItems() {
  return (H3?.props || []).map((p) => ({ name: p.name, prop: p.id || null, id: p.item?.ok ? p.item.item : null, variant: p.item?.ok ? p.item.variant : null, wanted: p.item?.ref || null, params: null, look: p.look || "" }));
}

/** What a character holds on a day: { R, L, holster?, both?, source } — model ids (pistol, riot_shield, baton …). */
export function handsFor(who, day) {
  const cur = carryOn(H3?.loadout, who, day);
  if (!cur) return { R: null, L: null };
  const id = (h) => (h && h.item) || null;
  const R = id(cur.both) || id(cur.right), L = cur.both ? null : id(cur.left);
  const belt = [...(cur.belt || []), ...(cur.back || [])].map(id).filter(Boolean);
  return { R, L, ...(R !== "pistol" && L !== "pistol" && belt.includes("pistol") ? { holster: "pistol" } : {}), ...(cur.both ? { both: true } : {}), source: "loadout" };
}

/** Fortifications standing in a place on a day: [{ day, zone, at, what, item (ref), broken_day }]. */
export function fortifyFor(place, day) {
  const k = placeKey(place);
  return (H3?.fortify || []).filter((f) => (!f.place || placeKey(f.place) === k) && (f.day ?? 0) <= day && (f.broken_day == null || day < f.broken_day))
    .map((f) => ({ ...f, item: f.item?.ok ? f.item.ref : f.item?.ref || null }));
}
