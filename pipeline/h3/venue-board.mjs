// Venue sets board (docs/h3-venue-sets.md): every unit of channel/atlas/venue_sets.json with its sites, wave and
// status. A unit is claimed by its file pipeline/h3/compile/venues/<id>.mjs (meta.status / meta.author).
//
//   node pipeline/h3/venue-board.mjs                 the board (problems + per-wave status)
//   node pipeline/h3/venue-board.mjs --wave 1        one wave
//   node pipeline/h3/venue-board.mjs --next          the first free unit that is not blocked (the one to take)
//   node pipeline/h3/venue-board.mjs --unit <id>     one unit in full (what to build)
//   node pipeline/h3/venue-board.mjs --md            writes docs/h3-venue-list.md (the readable list)

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const SETS = JSON.parse(fs.readFileSync(path.join(ROOT, "channel/atlas/venue_sets.json"), "utf8"));
const ATLAS = JSON.parse(fs.readFileSync(path.join(ROOT, "channel/atlas/atlas.json"), "utf8"));
const VENUES = JSON.parse(fs.readFileSync(path.join(ROOT, "channel/atlas/venues.json"), "utf8"));
const CLAIM_DIR = path.join(ROOT, "pipeline/h3/compile/venues");

// which platform pass gives a need
const NEED_PASS = { floors: "P0b", hall: "P0b", atrium: "P0b", wings: "P0b", yard: "P0b", site: "P0c", vessel: "P0c", underground: "P0c" };

const args = process.argv.slice(2);
const arg = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };

function claimOf(id) {
  const f = path.join(CLAIM_DIR, `${id}.mjs`);
  if (!fs.existsSync(f)) return null;
  const src = fs.readFileSync(f, "utf8");
  const status = /status\s*:\s*["'](\w+)["']/.exec(src)?.[1] || "wip";
  const author = /author\s*:\s*["']([^"']+)["']/.exec(src)?.[1] || "?";
  return { status, author, file: path.relative(ROOT, f).replace(/\\/g, "/") };
}

// sites: explicit ones, else every landmark / POI of the unit's types not taken by a bespoke unit
const bespoke = new Set(SETS.units.flatMap((u) => u.sites || []));
const places = [...ATLAS.landmarks.map((l) => ({ id: l.id, type: l.type, name: l.name })), ...(ATLAS.pois || []).map((p) => ({ id: p.id, type: p.type, name: p.name }))];
function sitesOf(u) {
  if (u.sites?.length) return u.sites;
  const t = new Set(u.types || []);
  return places.filter((p) => t.has(p.type) && !bespoke.has(p.id)).map((p) => p.id);
}
const coreTypes = new Set(ATLAS.core_program.sites.flatMap((s) => s.types));
const fillerTypes = new Set(Object.values(ATLAS.fillers).flatMap((z) => Object.values(z).flatMap((l) => l.map(([t]) => t))));
function autoNote(u) {
  const t = u.types || [];
  const notes = [];
  if (t.some((x) => coreTypes.has(x))) notes.push("+ core lots in every city");
  if (t.some((x) => fillerTypes.has(x))) notes.push("+ filler lots");
  return notes.join(" ");
}

function blockedBy(u) {
  const passes = new Set(["P0a", ...(u.needs || []).map((n) => NEED_PASS[n]).filter(Boolean)]);
  return [...passes].filter((p) => SETS.platform[p]?.state !== "done").sort();
}
function statusOf(u) {
  const c = claimOf(u.id);
  if (c) return { s: c.status, who: c.author, c };
  const b = blockedBy(u);
  return { s: b.length ? "blocked" : "free", who: b.join("+") };
}

const venueName = Object.fromEntries(VENUES.venues.map((v) => [v[0], v[1]]));
const problems = [];
const ids = new Set();
for (const u of SETS.units) {
  if (ids.has(u.id)) problems.push(`duplicate id ${u.id}`);
  ids.add(u.id);
  for (const s of u.sites || []) if (!places.some((p) => p.id === s) && !/^F-/.test(s)) problems.push(`${u.id}: site ${s} is not on the atlas`);
  for (const v of u.venues || []) if (!venueName[v]) problems.push(`${u.id}: venue ${v} is not on the tracker`);
}
const covered = new Set(SETS.units.flatMap((u) => u.venues || []));
for (const v of VENUES.venues) if (!covered.has(v[0])) problems.push(`tracker venue ${v[0]} ${v[1]} has no unit`);
const claimedFiles = fs.existsSync(CLAIM_DIR) ? fs.readdirSync(CLAIM_DIR).filter((f) => f.endsWith(".mjs") && !f.startsWith("_")) : [];
for (const f of claimedFiles) if (!ids.has(f.replace(/\.mjs$/, ""))) problems.push(`venues/${f} is not a unit of venue_sets.json`);

if (args.includes("--unit")) {
  const u = SETS.units.find((x) => x.id === arg("--unit"));
  if (!u) { console.error(`no unit ${arg("--unit")}`); process.exit(1); }
  const st = statusOf(u);
  console.log(`${u.id} — ${u.name}  [wave ${u.wave}, ${u.kind}, ${st.s}${st.who ? " " + st.who : ""}]`);
  console.log(`sites: ${sitesOf(u).join(", ") || "-"} ${autoNote(u)}`);
  if (u.venues?.length) console.log(`tracker: ${u.venues.map((v) => `${v} ${venueName[v]}`).join(" · ")}`);
  console.log(`floors: ${u.floors ?? 1} · needs: ${(u.needs || []).join(", ") || "-"} · jobs: ${(u.jobs || []).join(", ") || "-"}`);
  console.log("must:\n  - " + u.must.join("\n  - "));
  if (u.pieces?.length) console.log("set pieces:\n  - " + u.pieces.join("\n  - "));
  process.exit(0);
}

if (args.includes("--next")) {
  const w = arg("--wave");
  const u = SETS.units.find((x) => (!w || String(x.wave) === w) && statusOf(x).s === "free");
  if (!u) { console.log("no free unblocked unit" + (w ? ` in wave ${w}` : "") + " — see the board for blocked ones (platform passes)"); process.exit(0); }
  console.log(u.id);
  process.exit(0);
}

if (args.includes("--md")) {
  const L = [];
  L.push("# H3 venue sets — the full build list", "");
  L.push("Generated by `node pipeline/h3/venue-board.mjs --md` from `channel/atlas/venue_sets.json` — edit the JSON, not this file.");
  L.push("Rules, waves and claiming: `docs/h3-venue-sets.md`. ONE subagent per unit (owner 2026-12-11).", "");
  const byWave = {};
  for (const u of SETS.units) (byWave[u.wave] ||= []).push(u);
  const waveName = { 1: "Wave 1 — small / medium places every story uses", 2: "Wave 2 — big civic types, homes, shop tenants", 3: "Wave 3 — bespoke landmark venues (Content Tracker)", 4: "Wave 4 — roadside and countryside" };
  L.push(`Platform first: ${Object.entries(SETS.platform).map(([k, p]) => `**${k}** (${p.state}) ${p.what}`).join(" · ")}`, "");
  for (const [w, list] of Object.entries(byWave)) {
    L.push(`## ${waveName[w] || "Wave " + w} (${list.length})`, "");
    L.push("| # | Unit | Kind | Sites | Floors | Must have | Set pieces | Status |", "|---|---|---|---|---|---|---|---|");
    list.forEach((u, i) => {
      const st = statusOf(u);
      const sites = (sitesOf(u).join(", ") || "-") + (autoNote(u) ? ` ${autoNote(u)}` : "");
      const tr = u.venues?.length ? `<br>${u.venues.join(", ")}` : "";
      L.push(`| ${i + 1} | **${u.id}**<br>${u.name}${tr} | ${u.kind} | ${sites} | ${u.floors ?? 1} | ${u.must.join("; ")} | ${(u.pieces || []).join("; ") || "-"} | ${st.s}${st.who ? " (" + st.who + ")" : ""} |`);
    });
    L.push("");
  }
  const out = path.join(ROOT, "docs/h3-venue-list.md");
  fs.writeFileSync(out, L.join("\n") + "\n");
  console.log(`wrote ${out} (${SETS.units.length} units)`);
  if (problems.length) console.log("PROBLEMS:\n  " + problems.join("\n  "));
  process.exit(problems.length ? 1 : 0);
}

// the board
const w = arg("--wave");
const count = {};
for (const u of SETS.units) {
  if (w && String(u.wave) !== w) continue;
  const st = statusOf(u);
  count[st.s] = (count[st.s] || 0) + 1;
  console.log(`${String(u.wave).padEnd(2)} ${u.id.padEnd(26)} ${st.s.padEnd(8)} ${(st.who || "").padEnd(14)} ${u.name}`);
}
console.log(`\n${Object.entries(count).map(([k, n]) => `${k} ${n}`).join(" · ")} · platform ${Object.entries(SETS.platform).map(([k, p]) => `${k} ${p.state}`).join(", ")}`);
if (problems.length) { console.log("PROBLEMS:\n  " + problems.join("\n  ")); process.exit(1); }
