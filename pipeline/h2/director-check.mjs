#!/usr/bin/env node
// H2 — DIRECTOR gate (2026-11-22, owner: "the engine got feelings, slow motion, notice, air — the videos only get better if the plans
// use them"). Reads the part files against the narration and flags the beats that the motion-28 / 29 tools exist for, with the fix:
//   NOTICE  the clause has someone hear / see / spot / turn to the threat (a dead one in the shot or named) and no `notice` step —
//           add `{ t, notice: "<threat key>" }` on the one who sees it (the head turns, the startle, a sting)
//   FEEL    the clause says how someone feels (afraid, grief, relief, holding a breath, anger, stunned …) on a shot with no fight in it
//           and no `feel` on anybody — add `feel: "<fear|grief|relief|tense|anger|shock>"` (actor field or a step at the clause)
//   SLOWMO  a part with no slow motion at all whose biggest kill moment (≥ 3 kills in one shot, or the mass kill) has none —
//           add `stage.slowmo: { at }` at its peak (one or two per part, never on every kill)
//   STILL   a shot ≥ 6 s where nothing moves: a still camera, no step that moves a body, no moving crowd / object / air — give it a
//           drift (`cam` from → to), idle life with a purpose, air (`motes`), or cut it in two
//   TALK    (owner 2026-11-28, E040 18:20) ≥ TALK_S (18) s of one scene on one plate where people only talk: no fight, nobody moving,
//           no visual aid (a `briefing` / `tactical_card` motion graphic, a paper / screen / phone, an insert) and no cutaway plate —
//           break it up with OBJ `briefing` (bars / trend / compare / progress / radar / route / checklist, guide/briefing.md), a cutaway
//           to what they talk about, or real action while they talk
//   MOTES   a scene lit by fire or a night lamp (bonfire / fire / torch / stage.lights) with no air anywhere — `motes` ash near a fire,
//           dust / moths in a lamp (a warm `glow` of r ≥ 30 already has its own dust, so it is not flagged)
//   DARK    (2026-11-29, the darkness kit) a scene whose lines say it is dark / the power is out / a torch or flashlight is on and no shot
//           of it uses `stage.dark` — the dark itself + the light that cuts it (guide/darkness.md)
//   LOOT    (2026-11-29, the scavenge kit) a scene whose lines loot / pack / ration / count supplies and no `stash` in it — the things on a
//           shelf / in a crate and the `rummage` / `unpack` / `count_items` steps (guide/scavenge.md)
//   DAYS    (2026-11-29, the time-lapse) a scene whose lines let days pass at one place ("days pass", "Day 12. 13. 14.", "every morning")
//           and no `stage.timelapse` shot — one still shot of the days going by (guide/timelapse.md)
//   TRAP    (2026-11-29, the trap kit) a scene whose lines set or spring a trap (tripwire, cans on a wire, stakes, a pit, a lure / bait)
//           and no `trap` object (nor an older tripwire / noise_trap) — OBJ `trap` + `set_trap` (guide/traps.md)
// A shot answers a code it should not get with `dirOk: ["NOTICE", …]` (or `dirOk: true`) in the part file, with a reason in `dirWhy`.
// Exit 1 on any open code. Report lines: CODE shot · mm:ss — "clause" — the fix.
//   node pipeline/h2/director-check.mjs <ep dir> [--part N | --file h2/parts/pNN.json] [--json out.json] [--quiet]
// Guide: pipeline/h2/guide/director.md. Planner brief: PLAN_BRIEF.md "Direction"; reviewer: REVIEW_BRIEF.md check G.
import fs from "node:fs";
import path from "node:path";
import { readJson, writeJson, parseArgs } from "../lib/common.mjs";
import { archShot } from "./combat-tiers.mjs"; // archery 2026-11-23: shoot / arrow → rounds

const args = parseArgs();
const dir = path.resolve(args._[0] || "");
if (!args._[0]) { console.error("usage: director-check.mjs <ep dir> [--part N | --file h2/parts/pNN.json] [--json out]"); process.exit(2); }
const plan = readJson(path.join(dir, "shots.json"));
const ep = readJson(path.join(dir, "episode.json"), {});
const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
const pd = path.join(dir, "h2", "parts");
let files = fs.existsSync(pd) ? fs.readdirSync(pd).filter((f) => /^p\d+\.json$/.test(f)).sort() : [];
if (args.part != null) files = files.filter((f) => +f.match(/\d+/)[0] === +args.part);
if (args.file) files = [path.resolve(dir, args.file)]; // 2026-11-22: any file (a demo in h2/_demo too), not only a name inside h2/parts
const mmss = (t) => { const r = Math.max(0, t || 0); return `${Math.floor(r / 60)}:${(r % 60).toFixed(1).padStart(4, "0")}`; };

// ---- what the narration says
const FEELS = [
  ["shock", /\b(stunned|in shock|shock(ed)?|can'?t believe|cannot believe|stares?|staring|stared|realis(e|es|ed|ing)|realiz(e|es|ed|ing)|it hits (you|him|her|them)|goes? cold|blood runs cold|frozen to the spot)\b/],
  ["grief", /\b(cries|crying|cry|tears|sob(s|bing)?|grief|griev(es|ing)|mourn(s|ing)?|weep(s|ing)?|bur(y|ies|ied) (him|her|them)|grave|says? goodbye|never (see|saw) (him|her|them) again|lost (him|her|them)|gone forever)\b/],
  ["fear", /\b(afraid|scared|terrified|terror|fear|frightened|panic(s|king)?|trembl(e|es|ing)|shaking|won'?t stop shaking|heart (pounds|hammers|races)|can'?t breathe|dread)\b/],
  ["anger", /\b(angry|anger|rage|furious|fury|swear(s|ing)?|curs(e|es|ed|ing)|hates?|hated|yell(s|ing)? at|screams? at)\b/],
  ["relief", /\b(relief|relieved|breathes? (out|again)|safe at last|finally safe|made it|lets? out a (long )?breath|exhal(e|es|ing))\b/],
  ["tense", /\b(holds? (your|his|her|their|a) breath|hold your breath|don'?t move|nobody moves|no one moves|wait(s|ing)? in the dark|listen(s|ing)?|creep(s|ing)?|tiptoe(s|ing)?|inch by inch|not a sound|dead silence)\b/],
];
const SEE = /\b(hears?|heard|hearing|a (sound|noise|groan|moan|scrape|thud|bang|click|creak)|footsteps|behind (you|him|her)|notices?|noticed|spots?|spotted|catch(es)? sight|turns? (round|around)|looks? (up|back)|eyes? (lock|meet)|something moves|then you see|you see|(she|he|they) sees?|out of the corner)\b/;
const THREAT_WORD = /\b(dead|corpse|zombie|them|it|something|someone|shape|figure|groan|moan|teeth|hands|bitten|walker|horde|herd)\b/;
const clauseOf = (s) => String(s.clause || s.narration || "");
// who the clause is about: "you / your" = the hero; a cast name (cast.json name / first name / key) = that actor if on stage, else
// someone absent (a story told about them: no beat to stage); nobody named = the hero
const CAST = readJson(path.join(dir, "h2", "cast.json"), { characters: {} }).characters || {};
const NAMES = Object.entries(CAST).filter(([, c]) => c.kind !== "animal").map(([id, c]) => [id, [...new Set([id, ...(c.name ? [c.name, String(c.name).split(/\s+/)[0]] : [])].map((x) => String(x).toLowerCase()).filter((x) => x.length > 2))]]);
function subjectOf(cl, st, idx) {
  // the clause's FIRST named person ("Cass stares …", "Amos drove past …, the grain man says") — the sentence's subject
  const before = cl.slice(0, Math.max(0, idx)) + " ";
  let best = null, bi = 1e9;
  for (const [id, ns] of NAMES) for (const n of ns) { const m = new RegExp(`\\b${n.replace(/[_]/g, "[ _]")}\\b`).exec(before); if (m && m.index < bi) { bi = m.index; best = id; } }
  const ym = /\byour?\b/.exec(before), yi = ym ? ym.index : 1e9;
  const actor = (id) => (st.actors || []).find((a) => String(a.who || "").split("@")[0] === id || a.key === id);
  if (yi < bi || best == null) return { a: (st.actors || []).find(isHero) || null, who: "you" };
  const a = actor(best);
  return a ? { a, who: a.key || best } : { a: null, who: best, absent: true };
}
const quoted = (cl) => /^\s*["“']/.test(cl);

// ---- what the shot does
const PASSIVE = new Set(["t", "look", "expr", "blink", "say", "chat", "talk", "feel", "breath", "head", "eyes", "mouth", "gaze", "z", "hide", "show", "fade", "blend", "dur"]);
const MOVING_OBJ = new Set(["fire", "smoke", "embers", "motes", "precip", "flies", "wind_ripple", "bonfire", "flame_jet", "vehicle", "tractor", "train", "boat",
  "gunfire", "dust_wave", "stampede", "crowd_sea", "dead_sea", "current", "fog_bank", "rain_tarp", "wind_wheel", "path_fire", "bike", "screen", "phone_ui", "tablet_ui",
  "explosion", "rain", "snow", "water", "flag", "drone", "helicopter", "plane", "jet", "cablecar", "trolley", "handcart", "rope", "pour", "tap", "bell_ring", "plunge", "wade",
  "swath", "machine_run", "big_wheel", "glass_slap", "door_hands", "ringwaves", "thuds", "dust_puffs", "bullet_hit", "flame", "sparks", "steam", "under_door", "hinge", "rolldoor", "slidedoor"]);
const isZombieWho = (w) => /^z_|^dead\b|zombie/.test(String(w || ""));
const isHero = (a) => /^you\b|^you@/.test(String(a.who || ""));
function camStill(st) {
  const c = st.cam; if (!c) return true;
  if (c.path || c.keys || c.shake) return false;
  if (!c.from || !c.to) return true;
  return Math.abs(c.from[0] - c.to[0]) < 6 && Math.abs(c.from[1] - c.to[1]) < 6 && Math.abs((c.from[2] || 1) - (c.to[2] || 1)) < 0.03;
}
function moves(s) {
  const st = s.stage, dur = s.dur || (s.end - s.start) || 4;
  if (st.slowmo || st.parallax) return true;
  for (const a of st.actors || []) {
    if (a.cycle || a.go || a.ride) return true;
    for (const q of a.do || []) { if (typeof q.t === "number" && (q.t < 0.3 || q.t > dur - 0.3)) continue; if (Object.keys(q).some((k) => !PASSIVE.has(k))) return true; }
  }
  for (const C of st.crowd || []) if (C.go || C.cycle || (C.behavior && !/^(still|stand|idle|sit|seated)$/.test(C.behavior)) || C.kill || C.rundown || C.plow_crush || C.pour_off) return true;
  for (const o of st.objects || []) if (MOVING_OBJ.has(o.type) || (o.type === "glow" && o.flicker) || jetMoving(o)) return true;
  return false;
}
function threatKey(st) {
  const z = (st.actors || []).find((a) => isZombieWho(a.who));
  if (z) return z.key || String(z.who).split("@")[0];
  if ((st.crowd || []).some((C) => !C.kind || /zombie|dead/.test(C.kind))) return "[x, y] of the dead";
  return null;
}
function hasStep(st, k) { return (st.actors || []).some((a) => a[k] !== undefined || (a.do || []).some((q) => q[k] !== undefined && q[k] !== null && q[k] !== false)); }
// 2026-12-02 (H2-E041 MK1): a moving `bigjet` and the crowd it runs down (`rundown`) are action — the jet run IS the fight / mass kill
const jetMoving = (o) => !!o && o.type === "bigjet" && !!(o.moves || o.cruise || o.land || o.turn || o.slide || o.crash || o.nose_fold != null);
const rundownIn = (st) => ((st.crowd || []).some((C) => C.rundown) && (st.objects || []).some(jetMoving)) || (st.crowd || []).some((C) => C.plow_crush || C.pour_off);
const fightIn = (st0) => { const st = archShot({ stage: st0 }).stage; return hasStep(st, "strike") || hasStep(st, "combo") || (st.objects || []).some((o) => o.type === "gunfire") || rundownIn(st); };
function kills(st0) {
  const st = archShot({ stage: st0 }).stage;
  let n = 0, t = null;
  for (const a of st.actors || []) for (const q of a.do || []) if (q.strike && (q.strike.weight === "kill") && typeof q.t === "number") { n++; if (t == null || q.t < t) t = q.t; }
  for (const o of st.objects || []) if (o.type === "gunfire" && o.kill !== false && (o.target || o.targets)) { const ts = (o.shots || []).filter((x) => typeof x === "number"); n += Math.max(1, (o.targets || []).length || ts.length / 2); if (ts.length && (t == null || ts[0] < t)) t = ts[0]; }
  for (const C of st.crowd || []) for (const w of [].concat(C.kill || [])) if (w && typeof w === "object") { n += w.n || Math.round((w.frac || 0.5) * (C.n || 10)); if (typeof w.at === "number" && (t == null || w.at < t)) t = w.at; }
  if (rundownIn(st)) for (const C of st.crowd || []) { if (C.rundown) n += Math.round((C.n || 10) * (C.rundown.frac ?? 1)); if (C.plow_crush) n += Math.round((C.n || 10) * (C.plow_crush.frac ?? 1)); if (C.pour_off) n += Math.round((C.n || 10) * (C.pour_off.frac ?? 1)); }
  for (const o of st.objects || []) if (/stampede|crowd_sea|dead_sea|explosion/.test(o.type) && (o.kill || o.crush || o.type === "explosion")) { n += 6; if (typeof o.at === "number" && (t == null || o.at < t)) t = o.at; }
  return { n, t };
}
// the kits' cues (2026-11-29): words in a scene's lines that a kit exists for
const KIT_CUES = [
  // DARK: the light itself (a torch, the power gone), or "in the dark" INSIDE a place (stairs, a hold, a basement …) — never the
  // figurative "guessing in the dark" nor a night outside
  { code: "DARK", re: /\b(pitch[- ](black|dark)|total darkness|black ?out|blacked out|power (is |goes |went |has gone )?(out|dead|cut|dies|died)|lights? (go|goes|went|are|cut) out|the lights die|flashlights?|torchlight|by torch\w*|torch (on|beam)|beam of (the |his |her |your )?(torch|flashlight)|head ?torch|(in the dark\w*|darkness)\b[^.;]{0,60}\b(stairs?|stairwell|floors?|hold|basement|cellar|tunnel|corridor|shaft|store ?room|stockroom|bunker|hall|landing|sewer|vault)|(stairs?|stairwell|floors|hold|basement|cellar|tunnel|corridor|shaft|store ?room|stockroom|bunker|hall|landing|sewer|vault)\b[^.;]{0,40}\bin the dark)\b/i,
    has: (st) => darkOn(st.dark) || (st.objects || []).some((o) => o.type === "plate_fade"), fix: "stage.dark { k, pools } on the scene's shots + the light that cuts it: a carried torch / headtorch, a `light_beam`, lamps, fire (guide/darkness.md)" },
  // LOOT: taking / packing / counting things — a verb on the things, never a can or a battery only mentioned
  { code: "LOOT", re: /\b(loot(s|ed|ing)?|scaveng\w*|rummag\w*|ransack\w*|raid(s|ed|ing)? (the )?(pantry|shelves|store|stores|cupboards?|kitchen|pharmacy|supermarket|stockroom)|(fill|fills|filled|stuff|stuffs|stuffed|pack|packs|packed|load|loads|loaded) (the |a |his |her |their |your |my |two |three )?(bags?|backpacks?|packs?|sacks?|duffels?)|(grab|grabs|grabbed|take|takes|took|find|finds|found|dig|digs|dug|pull|pulls|pulled|split|splits|share|shares|shared|count|counts|counted|sort|sorts|sorted|stack|stacks|stacked|haul|hauls|hauled)\b[^.;:]{0,40}\b(tins|cans|canned food|bottled water|water jugs|batteries|medicine|meds|supplies|rations|food(?! lift| court| truck| chain)|ammunition|ammo))\b/i,
    has: (st) => (st.objects || []).some((o) => o.type === "stash"), fix: "OBJ `stash` (painted shelves or a drawn shelf / crate / bag) with the things + `rummage` / `unpack` / `count_items` (guide/scavenge.md)" },
  // DAYS: days going by at one place — "For two days, …" opening the line, "days pass", "every morning you …"
  { code: "DAYS", re: /(\b(days? (pass|passed|go by|went by|blur)|weeks? (pass|passed|go by|went by)|day (after|by) day|the (next|following) (two|three|four|five|six|seven|few) days|every (morning|day|night) (he|she|you|they|we)\b|day \d+[.,!]? (day )?\d+)\b|^\s*for (two|three|four|five|six|seven|ten|\d+) (days|nights)\b)/i,
    has: (st) => !!st.timelapse, fix: "one still shot with stage.timelapse { days, plates: { day, night }, tally } + the cast's `routine` / `night` (guide/timelapse.md)" },
  // TRAP: a trap set / sprung, a wire / pit / stakes, a lure for the dead — never "trap" as a verb ("they trap warm air") nor a line
  // in quotes ("If it's a trap …")
  { code: "TRAP", quoted: false, re: /\b(trip ?wires?|(set|sets|setting|lay|lays|laid|rig|rigs|rigged|build|builds|built|spring|springs|sprang|sprung|bait|baits|baited|check|checks) (a |the |his |her |their |your |two |three )?(traps?|snares?)|snares?\b|booby[- ]trap\w*|cans? (and \w+ )?(on|across) (a |the )?(wire|string|line|road)|string (cans|bells)|alarm (line|wire)|sharpened stakes|spiked? (pit|stakes)|punji|(dig|digs|dug|digging) (a |the )?pit|pit trap|lures? (them|the dead|it|the herd)|lure the dead)\b/i,
    has: (st) => (st.objects || []).some((o) => /^(trap|tripwire|noise_trap)$/.test(o.type)), fix: "OBJ `trap` (wire / stakes / pit / lure) where the line sets or springs it + `set_trap` (guide/traps.md)" },
];
const darkOn = (d) => d != null && d !== false && d !== 0;
const TALK_S = 18;
const AID_OBJ = new Set(["briefing", "tactical_card", "paper", "screen", "phone_ui", "tablet_ui", "notes", "word", "writing", "sign", "map", "chart", "photo"]);
const TALK_PASSIVE = new Set([...PASSIVE, "pose", "face", "notice", "brace", "sit", "lean"]);
// a shot where people only talk (nothing a viewer can watch but faces): no fight, nobody walks / works, no aid on screen, a full-frame layout
function talkOnly(s) {
  const st = s.stage; if ((s.layout && s.layout !== "full") || fightIn(st) || st.slowmo) return false;
  for (const a of st.actors || []) { if (a.cycle || a.go || a.ride) return false; for (const q of a.do || []) if (Object.keys(q).some((k) => !TALK_PASSIVE.has(k))) return false; }
  for (const C of st.crowd || []) if (C.go || C.kill || (C.behavior && !/^(still|stand|idle|sit|seated|mill|listen)$/.test(C.behavior))) return false;
  for (const o of st.objects || []) if (AID_OBJ.has(o.type) || /^(vehicle|train|boat|helicopter|plane|explosion|gunfire|stampede|fire_spread)$/.test(o.type)) return false;
  return true;
}
const LIGHT_OBJ = new Set(["bonfire", "fire", "path_fire", "fire_torch", "lantern", "torch", "flame_jet"]);

const issues = [];
const counts = {};
for (const f of files) {
  const P = readJson(path.isAbsolute(f) ? f : path.join(pd, f));
  const shots = (P.shots || []).filter((s) => s.stage && s.stage.look !== "recap" && s.stage.look !== "memory").map((s) => ({ ...byId[s.id], ...s, dur: byId[s.id] ? byId[s.id].end - byId[s.id].start : s.dur || 4 }));
  const ok = (s, code) => s.dirOk === true || (Array.isArray(s.dirOk) && s.dirOk.includes(code));
  const flag = (code, s, msg, fix) => { if (!ok(s, code)) issues.push({ code, part: f, shot: s.id, at: s.start, clause: clauseOf(s).slice(0, 90), msg, fix }); };
  const c = (counts[f] = { shots: shots.length, feel: 0, notice: 0, slowmo: 0, motes: 0 });
  for (const s of shots) { const st = s.stage; if (hasStep(st, "feel")) c.feel++; if (hasStep(st, "notice")) c.notice++; if (st.slowmo) c.slowmo++; if ((st.objects || []).some((o) => o.type === "motes")) c.motes++; }
  // NOTICE + FEEL per shot
  let lastNotice = -99;
  for (const s of shots) {
    const st = s.stage, cl = clauseOf(s).toLowerCase(), hero = (st.actors || []).find(isHero) || (st.actors || []).find((a) => !isZombieWho(a.who));
    if (hasStep(st, "notice")) lastNotice = s.start;
    const sm = SEE.exec(cl);
    if (hero && sm && !quoted(cl) && !fightIn(st) && !hasStep(st, "notice") && s.start - lastNotice > 6) {
      const tk = threatKey(st), sub = subjectOf(cl, st, sm.index);
      if ((tk || THREAT_WORD.test(cl)) && !sub.absent && sub.a) flag("NOTICE", s, `"${sm[0]}" with no notice`, `add { t: <the clause's moment>, notice: ${tk && !tk.startsWith("[") ? `"${tk}"` : "[x, y] of the threat"} } on ${sub.who}`);
    }
    if (hero && !fightIn(st) && !hasStep(st, "feel")) {
      const m = FEELS.map(([k, re]) => [k, re.exec(cl)]).find(([, mm]) => mm);
      if (m) {
        const sub = subjectOf(cl, st, m[1].index);
        // the feeling of someone on stage (not a story told about someone absent; not a word about the animals: "frightened cattle")
        if (sub.a && !sub.absent && !/^\s*(cattle|cows?|sheep|horses?|animals?|dogs?|birds?|pigs?|hens?|crowd)\b/.test(cl.slice(m[1].index + m[1][0].length)))
          flag("FEEL", s, `"${m[1][0]}" with no feel`, `feel: "${m[0]}" on ${sub.who} (actor field, or a step at the clause)`);
      }
    }
    if (s.dur >= 6 && camStill(st) && !moves(s)) flag("STILL", s, `${s.dur.toFixed(1)} s and nothing moves`, "a slow drift (cam from → to, zoom +4–8 %), idle life with a purpose, motes, or two shots");
  }
  // SLOWMO once per part
  if (!shots.some((s) => s.stage.slowmo)) {
    let best = null;
    for (const s of shots) { const k = kills(s.stage); if (k.n >= 3 && (!best || k.n > best.k.n)) best = { s, k }; }
    const mk = ep.front && ep.front.mass_kill;
    if (mk && mk.day != null) for (const s of shots) { const bar = (plan.scenes[s.scene] || {}).bar || ""; const m = /DAY\s+(\d+)/i.exec(bar); if (m && +m[1] === +mk.day) { const k = kills(s.stage); if (k.n >= 3 && (!best || k.n >= best.k.n)) best = { s, k, mass: true }; } }
    if (best) flag("SLOWMO", best.s, `${best.k.n} kills${best.mass ? " (the mass kill)" : ""} and no slow motion in the part`, `stage.slowmo: { at: ${best.k.t != null ? (best.k.t + 0.05).toFixed(2) : "<the peak>"}, dur: 0.6 } on this shot (guide/camera-depth.md)`);
  }
  // TALK: a run of talk-only shots of one scene on one plate (a cutaway plate, an aid or any action breaks it)
  { let run = [];
    const close = () => { const t = run.reduce((m, x) => m + x.dur, 0); if (run.length && t >= TALK_S && !run.every((x) => ok(x, "TALK"))) flag("TALK", run[0], `${t.toFixed(0)} s of talk only (${run.length} shot${run.length > 1 ? "s" : ""} to ${mmss(run[run.length - 1].start + run[run.length - 1].dur)})`, "a `briefing` motion graphic of what they say (guide/briefing.md), a cutaway to it, or action while they talk"); run = []; };
    for (const s of shots) { const prev = run[run.length - 1]; if (prev && (prev.scene !== s.scene || prev.stage.plate !== s.stage.plate)) close(); if (talkOnly(s)) run.push(s); else close(); }
    close(); }
  // MOTES per scene
  const scenes = {};
  for (const s of shots) (scenes[s.scene] ||= []).push(s);
  for (const L of Object.values(scenes)) {
    const lit = L.filter((s) => (s.stage.objects || []).some((o) => LIGHT_OBJ.has(o.type)) || (Array.isArray(s.stage.lights) && s.stage.lights.length));
    if (!lit.length) continue;
    const air = L.some((s) => s.stage.motes === false || (s.stage.objects || []).some((o) => o.type === "motes" || (o.type === "glow" && (o.r || 0) >= 30)));
    if (air) continue;
    const s = lit.sort((a, b) => b.dur - a.dur)[0];
    const fire = (s.stage.objects || []).some((o) => /fire|bonfire|flame/.test(o.type));
    flag("MOTES", s, `a ${fire ? "fire" : "lamp"}-lit scene with no air`, fire ? '{ type: "motes", kind: "ash", area: [x0, y0, x1, y1] } over the fire side' : '{ type: "motes", kind: "dust", light: { x, y, r } } in the lamp (or "moths")');
  }
  // the kits (DARK / LOOT / DAYS / TRAP): once per scene, on the first shot whose own line asks for the kit (a quoted line counts too: "Get the cans")
  for (const L of Object.values(scenes)) for (const K of KIT_CUES) {
    if (L.some((s) => K.has(s.stage))) continue;
    const s = L.find((x) => K.re.test(clauseOf(x)) && !(K.quoted === false && quoted(clauseOf(x)))); if (!s) continue;
    const m = K.re.exec(clauseOf(s));
    // H2-E045 pass C: "in the dark" that is only a dark room seen through an open door / hatch while the power is on (the painted
    // doorway interior) — the shot opens a door object, and the words are the place-in-the-dark kind (never a torch / the power out);
    // or a scene shot says so: `stage.dark_ok: "<why>"`
    if (K.code === "DARK" && (L.some((x) => x.stage && x.stage.dark_ok) || (/in the dark|darkness/i.test(m[0]) && !/power|black ?out|lights?|torch|flashlight|pitch|total/i.test(m[0]) && (s.stage.objects || []).some((o) => o && /^(hinge|slidedoor|rolldoor|door|hatch|trapdoor)$/.test(o.type) && (o.open == null || (typeof o.open === "number" ? o.open > 0.15 : true)))))) continue;
    flag(K.code, s, `"${m[0]}" and no shot of the scene uses the kit`, K.fix);
  }
}
const open = issues;
for (const q of open) console.log(`${q.code.padEnd(6)} ${q.shot} · ${mmss(q.at)} — "${q.clause}" — ${q.msg} → ${q.fix}`);
if (!args.quiet) for (const [f, c] of Object.entries(counts)) console.log(`  ${f}: ${c.shots} shots · feel ${c.feel} · notice ${c.notice} · slowmo ${c.slowmo} · motes ${c.motes}`);
const by = {}; for (const q of open) by[q.code] = (by[q.code] || 0) + 1;
console.log(`director-check: ${files.length} part(s) · ${open.length ? Object.entries(by).map(([k, v]) => `${k} ${v}`).join(", ") : "clean"}`);
if (args.json) writeJson(path.resolve(args.json), { issues: open, counts });
process.exit(open.length ? 1 : 0);
