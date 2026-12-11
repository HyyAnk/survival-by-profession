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
  [/\b(radio_desk|radio desk|dispatch_desk|desktop_pc|server_rack|screen_wall|screens?|monitors?|tv|console)\b/, "workstation"],
  [/\b(fridge|stove|vending_machine|vending|atm|appliances)\b/, "appliance"],
  [/\b(breaker_box|breaker|fuse_box|valve_wheel|sluice_wheel|keypad|generator|cctv|utility_panel)\b/, "utility"],
  [/\b(bench|pew)\b/, "bench"],
  [/\b(gun_locker|metal_locker|lockers?|safe|display_case|locker_safe)\b/, "lockers"],
  [/\b(desk|counter|table|workbench|booking)\b/, "desk"],
  [/\b(chair|stool|seat|office chair|office_chair)\b/, "chair"],
  [/\b(cells?|hatch(es)?|bars|cage)\b/, "cell"],
  [/\b(stairs?|steps|stairway)\b/, "stair"],
  [/\b(ladder|rung|hatchway)\b/, "ladder"],
  [/\b(ropes?|climbing rope|cable)\b/, "rope"],
  [/\b(ramps?|slopes?|incline)\b/, "ramp"],
  [/\b(water|canal|pool|pond|river|dock|basin|flooded)\b/, "water"],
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
  for (const m of P.marks) marks.push({
    id: m.id,
    zone: m.zone,
    kind: markKind(m),
    name: m.what || m.id.replace(/_/g, " "),
    item: m.item?.ok ? m.item.ref : null,
    itemSpec: m.item?.ok ? { id: m.item.item, variant: m.item.variant || null, ref: m.item.ref } : null,
  });
  // zone ids are spots too ("you to cells" = into the cells): the middle of the zone
  for (const z of zones) marks.push({ id: z.id, zone: z.id, kind: "zone", at: [0, 0], name: z.name, synthetic: true });
  const doors = [];
  const sideUse = new Map();
  for (const d of P.doors) {
    const kind = d.kind === "opening" ? "open" : SET_DOOR[d.kind] || "hinged";
    const [a, b] = d.zones;
    const inner = idx.has(a) && idx.has(b);
    for (const z of [a, b]) if ((z === "outside" || beyond.has(z)) && !alias[z]) alias[z] = d.id;
    const hasGlass = d.glass ?? (d.kind === "double" || /glass|window|office|dispatch|front|lobby/i.test(`${d.id} ${d.what || ""}`));
    doors.push({ id: d.id, kind, between: [a, b], state: d.state, real: d.kind, prefab: d.prefab, glass: hasGlass, wall: d.wall });
    if (inner && Math.abs(idx.get(a) - idx.get(b)) === 1) {
      // on the shared wall: a spot just inside the first zone's right wall, so "you to cage_door" has a place to go
      const L = zones[Math.min(idx.get(a), idx.get(b))];
      marks.push({ id: d.id, zone: L.id, kind: "doorway", at: [L.size[0] / 2 - 0.7, 0], name: d.id.replace(/_/g, " "), synthetic: true });
      continue;
    }
    const zin = idx.has(a) ? a : idx.has(b) ? b : zones[0]?.id;
    const i = idx.get(zin);
    const used = sideUse.get(zin) || [];
    const ends = [...(i === 0 ? ["left"] : []), ...(i === zones.length - 1 ? ["right"] : [])];
    const side = ends.find((s) => !used.includes(s)) || "back";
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
    if (c.hold) out.hands.push({ who: c.hold.who || "you", item: c.hold.item || c.hold.ref, variant: c.hold.variant || null, hand: c.hold.slot === "left" ? "L" : c.hold.slot === "both" ? "both" : "R", ...(c.hold.stance ? { stance: c.hold.stance } : {}), ...(c.hold.prop ? { prop: c.hold.prop } : {}) });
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

/** Default body mount for an item when stowed (single source of truth for layout.mjs & props.mjs). */
export function defaultStowMount(itemId, variant = null, slot = null) {
  if (slot === "back") return "back";
  if (slot === "chest") return "chest";
  if (/^(pistol|flare_pistol)$/.test(itemId || "")) return "holster";
  if (itemId === "shotgun" && variant === "sawn_off") return "holster";
  if (itemId === "binoculars" || (itemId === "first_aid" && variant === "stethoscope") || (itemId === "radio" && variant === "handset")) return "chest";
  if (itemId === "bag" && variant === "satchel") return "shoulder_r";
  if (itemId === "flashlight" && variant === "headlamp") return "head";
  if ((itemId === "axe" && /^(hatchet|crash_axe)$/.test(variant || ""))
    || (itemId === "pry_bar" && variant === "short_bar")
    || (itemId === "rope" && variant === "hank")) return "pelvis_back";
  if ((itemId === "baton" && !/^(staff|pipe_staff)$/.test(variant || ""))
    || itemId === "knife"
    || itemId === "flashlight"
    || (itemId === "radio" && variant !== "field_radio")
    || itemId === "keys"
    || itemId === "throwable"
    || itemId === "wrench"
    || (itemId === "ammo_kit" && variant !== "ammo_can")
    || (itemId === "sword" && variant !== "katana")
    || (itemId === "burner_wand" && /^(welding_torch|blowtorch)$/.test(variant || ""))
    || (itemId === "hammer" && /^(claw|mallet)$/.test(variant || ""))
    || (itemId === "cutters_lock" && /^(cuffs|padlock)$/.test(variant || ""))) return "belt_l";
  if (slot === "belt") return "holster";
  return "back";
}

/** What a character holds on a day: { R, L, variants?, props?, holster?, both?, stowed?, source } — model ids. */
export function handsFor(who, day) {
  const cur = carryOn(H3?.loadout, who, day);
  if (!cur) return { R: null, L: null };
  const id = (h) => (h && h.item) || null;
  const R = id(cur.both) || id(cur.right), L = cur.both ? null : id(cur.left);
  const variants = {};
  const props = {};
  if (cur.both || cur.right) {
    const h = cur.both || cur.right;
    if (h.variant) variants.R = h.variant;
    if (h.prop) props.R = h.prop;
  }
  if (!cur.both && cur.left) {
    if (cur.left.variant) variants.L = cur.left.variant;
    if (cur.left.prop) props.L = cur.left.prop;
  }
  const stowed = [
    ...(cur.back || []).filter((h) => h && h.item).map((h) => ({ id: h.item, variant: h.variant || null, prop: h.prop || null, mount: "back" })),
    ...(cur.chest || []).filter((h) => h && h.item).map((h) => ({ id: h.item, variant: h.variant || null, prop: h.prop || null, mount: "chest" })),
    ...(cur.belt || []).filter((h) => h && h.item).map((h) => ({ id: h.item, variant: h.variant || null, prop: h.prop || null, mount: defaultStowMount(h.item, h.variant, "belt") })),
  ];
  const beltIds = stowed.map((s) => s.id);
  return {
    R, L,
    ...(Object.keys(variants).length ? { variants } : {}),
    ...(Object.keys(props).length ? { props } : {}),
    ...(stowed.length ? { stowed } : {}),
    ...(R !== "pistol" && L !== "pistol" && beltIds.includes("pistol") ? { holster: "pistol" } : {}),
    ...(cur.both ? { both: true } : {}),
    source: "loadout",
  };
}

/** Fortifications standing in a place on a day: [{ day, zone, at, what, item (ref), itemSpec?, broken_day }]. */
export function fortifyFor(place, day) {
  const k = placeKey(place);
  return (H3?.fortify || []).filter((f) => (!f.place || placeKey(f.place) === k) && (f.day ?? 0) <= day && (f.broken_day == null || day < f.broken_day))
    .map((f) => ({
      ...f,
      item: f.item?.ok ? f.item.ref : f.item?.ref || null,
      itemSpec: f.item?.ok ? { id: f.item.item, variant: f.item.variant || null, ref: f.item.ref } : null,
    }));
}
