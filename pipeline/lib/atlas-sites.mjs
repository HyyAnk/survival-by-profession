// Script places ↔ World Atlas (docs/script-h3-bridge.md Đ2) and the script's `needs` (Đ6), owner go-ahead 2026-12-10.
// Script side (docs/script-agent-places-needs-prompt.md):
//   home_city: BEL                                   (city id or name)
//   building_map:
//     - { place: "the custody suite", bar: "CUSTODY SUITE", site: BEL-police_hq, look: "…" }   site = atlas landmark / reserve / lot id
//     - { place: "the flooded car park", new: { type: "car park", city: BEL, near: BEL-mall }, look: "…" }
//   needs:
//     - { kind: place | item | move | other, what: "…", day?: 33, city?: BEL }
// Checks only bite once a script uses the new keys (any `site` / `new` / `home_city` / `needs`), so older scripts parse as before.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const ATLAS = path.join(ROOT, "channel", "atlas", "atlas.json");
const LOTS = path.join(ROOT, "channel", "atlas", "build", "lots.json");
let atlas = null, lotIndex = null;

export function loadAtlas() {
  if (!atlas) atlas = JSON.parse(fs.readFileSync(ATLAS, "utf8"));
  return atlas;
}
function lots() {
  if (!lotIndex) {
    lotIndex = new Map();
    if (fs.existsSync(LOTS)) for (const l of JSON.parse(fs.readFileSync(LOTS, "utf8")).lots || []) lotIndex.set(l.id, l);
  }
  return lotIndex;
}
export function cityOf(x) {
  const a = loadAtlas(), s = String(x || "").trim().toLowerCase();
  return a.cities.find((c) => c.id.toLowerCase() === s || c.name.toLowerCase() === s) || null;
}
/** An atlas id → { id, kind, name, city, type } or null. Lot ids (ALD-N09-0006) load build/lots.json (31 MB) only when needed. */
export function resolveSite(id) {
  const a = loadAtlas(), s = String(id || "").trim();
  if (!s) return null;
  const lm = a.landmarks.find((x) => x.id === s);
  if (lm) return { id: s, kind: "landmark", name: lm.name, city: lm.city, type: lm.type };
  const rs = (a.reserves || []).find((x) => x.id === s);
  if (rs) return { id: s, kind: "reserve", name: rs.name, city: rs.city, type: rs.filler || (rs.caps || [])[0] };
  if (/^[A-Z]{3}-[A-Z0-9]+-\d+$/.test(s)) {
    const l = lots().get(s);
    if (l) return { id: s, kind: "lot", name: l.name || null, city: l.city, type: l.filler?.kind || l.type || l.kind };
  }
  return null;
}
/** Venue code from the tracker ("V034 · Hypermarket") → the atlas sites the venue maps to. */
export function venueSites(trappedIn) {
  const v = String(trappedIn || "").match(/\bV\d{3}\b/)?.[0];
  return v ? (loadAtlas().venue_sites?.[v] || []) : [];
}

const STOP = new Set(["the", "a", "an", "of", "at", "on", "in", "to", "and", "s"]);
const words = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w && !STOP.has(w));
const NEED_KINDS = ["place", "item", "move", "other"];
/** The place part of a Situation Bar ("DAY 3 · 14:20 · THE CUSTODY SUITE" → "THE CUSTODY SUITE"). */
export const barPlace = (text) => String(text).split("·").slice(2).join(" ").trim();
/** The building_map entry a Situation Bar names (every word of the bar's place is in the entry's place / bar words). */
export function placeOfBar(front, barText) {
  const bw = words(barPlace(barText));
  if (!bw.length) return null;
  return [].concat(front.building_map || []).find((b) => b && typeof b === "object" && bw.every((w) => [...words(b.place), ...words(b.bar)].includes(w))) || null;
}

/** Checks the places and needs of a parsed script. Returns { used, warnings, places, needs }. */
export function checkPlaces(front, lines) {
  const map = [].concat(front.building_map || []).filter((b) => b && typeof b === "object");
  // H3 scripts (the only method since 2026-12-10) always carry places; older scripts only once they use the keys
  const used = /^h3$/i.test(String(front.production_method || "")) || !!(front.home_city || front.needs || map.some((b) => b.site || b.new));
  const out = { used, warnings: [], places: [], needs: [] };
  if (!used) return out;
  const W = (m) => out.warnings.push(m);
  const a = loadAtlas();
  const home = front.home_city ? cityOf(front.home_city) : null;
  if (front.home_city && !home) W(`home_city "${front.home_city}" is no atlas city (${a.cities.map((c) => `${c.id} ${c.name}`).join(", ")})`);
  if (!front.home_city) W("home_city missing (the atlas city the story starts in, e.g. BEL)");
  const typeNames = Object.keys(a.types || {});
  for (const b of map) {
    const p = { place: b.place, bar: b.bar || null };
    if (b.site) {
      const r = resolveSite(b.site);
      if (!r) W(`building_map "${b.place}": site "${b.site}" is not in the atlas (landmark / reserve / lot id; rules/repo/ATLAS_BIBLE.md) — or write new: { type, city, near }`);
      else p.site = r;
    } else if (b.new) {
      const n = typeof b.new === "object" ? b.new : { type: String(b.new) };
      if (!n.type) W(`building_map "${b.place}": new needs a type ("hospital", "car park", …)`);
      if (n.city && !cityOf(n.city)) W(`building_map "${b.place}": new.city "${n.city}" is no atlas city`);
      p.new = n;
      out.needs.push({ kind: "place", what: `${n.type || b.place}${n.city ? ` in ${n.city}` : ""}${n.near ? ` near ${n.near}` : ""}`, from: "building_map", place: b.place, type: n.type, city: n.city || home?.id, near: n.near, known_type: typeNames.includes(String(n.type || "").replace(/\s+/g, "_")) });
    } else if (!/\bflashback\b|^the city from\b|\bview\b/i.test(String(b.place || ""))) {
      W(`building_map "${b.place}" has neither site (atlas id) nor new: { type, city }`);
    }
    out.places.push(p);
  }
  // the venue from the tracker should be one of the story's sites
  const vs = venueSites(front.protagonist?.trapped_in);
  if (vs.length && !map.some((b) => vs.includes(b.site))) W(`trapped_in "${front.protagonist.trapped_in}" maps to atlas site ${vs.join(" / ")} — use it as the site of the main place`);
  // Situation Bars name a building_map place (its `place` or `bar` words)
  const keys = map.map((b) => [...new Set([...words(b.place), ...words(b.bar)])]);
  const seen = new Set();
  for (const l of lines.filter((x) => x.kind === "bar" && x.day != null)) {
    const place = String(l.text).split("·").slice(2).join(" ").trim();
    if (!place || seen.has(place)) continue;
    seen.add(place);
    const bw = words(place);
    if (bw.length && !keys.some((k) => bw.every((w) => k.includes(w)))) W(`Situation Bar place "${place}" (${l.id}) matches no building_map place — add it, or give the matching place \`bar: "${place}"\``);
  }
  // needs
  for (const n of [].concat(front.needs || [])) {
    if (!n || typeof n !== "object" || !n.what) { W(`needs item without what: ${JSON.stringify(n).slice(0, 60)}`); continue; }
    if (!NEED_KINDS.includes(String(n.kind))) W(`needs "${n.what}": kind "${n.kind}" — expected ${NEED_KINDS.join(" | ")}`);
    out.needs.push({ ...n, from: "needs" });
  }
  return out;
}

/** A locked H3 script's map places become canon: channel/atlas/usage.json → episodes[<id>].lots[<site>] = "featured"
 *  (docs/world-atlas.md "Exposure and locking"). Landmarks and lots only (a reserve or a `new` place has no lot yet: atlas-fit
 *  gives it one, then re-ingest). Re-ingest replaces this episode's entry; other episodes are never touched. Returns the ids written. */
export function writeUsage(epId, places) {
  const file = path.join(ROOT, "channel", "atlas", "usage.json");
  const usage = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : { episodes: {} };
  usage.episodes ||= {};
  const prev = usage.episodes[epId]?.lots || {};
  const lots = {};
  for (const p of places || []) if (p.site && ["landmark", "lot"].includes(p.site.kind)) lots[p.site.id] = "featured";
  for (const [id, lvl] of Object.entries(prev)) if (lvl === "background" && !lots[id]) lots[id] = lvl; // keep what the build marked as seen behind
  if (Object.keys(lots).length) usage.episodes[epId] = { ...(usage.episodes[epId] || {}), lots };
  else delete usage.episodes[epId];
  fs.writeFileSync(file, JSON.stringify(usage, null, 2) + "\n");
  return Object.keys(lots).filter((id) => lots[id] === "featured");
}
