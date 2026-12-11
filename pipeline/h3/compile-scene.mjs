// S3 scene compiler (docs/script-h3-bridge.md §3 S3, docs/h3-architecture.md "Scene compiler"): a locked, voiced H3 script →
// one H3 stage per Situation Bar (one place = one continuous take) + h3_episode.json files joining them, so agents only
// hand-build what the compiler marks `todo` (fights, mass kills, % SHOW pictures) and fill the gaps it lists.
//
//   node pipeline/h3/compile-scene.mjs <ep> [--parts 1,2] [--scenes 1-4] [--out <dir>] [--estimated-ok] [--no-draft]
//
// Reads  <ep>/episode.json (ingest), <ep>/timeline.json + voice/voice.json + voice/narration.wav (voice FIRST — an estimated
//        timeline STOPs unless --estimated-ok), episode.json → h3 (Đ3 / Đ4 layout, % STAGE clauses, loadout, props, fortify — read by pipeline/h3/compile/layout.mjs).
// Writes <out> (default <ep>/h3/):
//   stages/sNN_<place>/  world.json (the set: zones, marks, doors, furniture, lamps by the hour, fortify of the day)
//                        cast.json  (rig D from the script looks, hands from hands / loadout)
//                        scene.json (entrances, positions at marks, walks between marks, dialogue: facing + talk + `speech`,
//                                    calm camera from the camera kit, accents only on [BEAT] lines, `todo` stubs)
//                        audio/narration.wav (the stage's own cut, so a stage builds / snapshots alone)
//   pNN[a-z]/h3_episode.json + audio/narration.wav   (one composition per part, ≤ 12 places each)
//   compile_report.json / compile_report.md / gaps.json   (todo stubs, gaps like Đ6 needs, seconds auto vs hand)
// Never touches a stage folder that has `"hand": true` or a todo with `done_by` in its scene.json (hand work): it is kept and
// still listed in its part's episode file; so is every stage of the part left out of --scenes. Delete a folder to recompile it.
import { generateFight } from "./compile/fight.mjs";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { readJson, writeJson, ensureDir, parseArgs, episodeDir, loadConfig, ROOT as ROOT_DIR } from "../lib/common.mjs";
import { castIds } from "../lib/script.mjs";
import { seriesOf } from "../lib/sequel.mjs";
import { placeOfBar, barPlace } from "../lib/atlas-sites.mjs";
import { bindEpisode, readLayouts, layoutFor, stageFor, propItems, handsFor, fortifyFor, zoneStateOn, words, placeKey, ALIGN } from "./compile/layout.mjs";
import { buildSet } from "./compile/set.mjs";
import { dressStage } from "./compile/dressing.mjs";
import { hash32 } from "../../channel/atlas/kit/kit.mjs";
import { compileShowForScene } from "./compile/show.mjs";
import { resolveStageAmbience, planSceneMusicCues, planEpisodeMusicCues } from "./audio-score.mjs";
import { camGate } from "./cam-gate.mjs";
import { castFromLook, groupCount, VERBS, COMBAT, NEGATED, STATE_CLIPS, ZOMBIE_STATE } from "./compile/lexicon.mjs";

const CROWD_MAX = 12; // foreground rig3 actors kept for one group; excess dead go into scene.crowds[] (crowd-sim.js / crowd.js)
const WALK = 1.35, RUN = 3.2; // m/s (pace scale: walk = 100 %)
const r2 = (n) => Math.round(n * 100) / 100, r3 = (n) => Math.round(n * 1000) / 1000;
const yawTo = (a, b) => r3(Math.atan2(b[0] - a[0], b[1] - a[1]));
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

const args = parseArgs();
const epArg = args._[0];
if (!epArg) { console.error("usage: node pipeline/h3/compile-scene.mjs <ep> [--parts 1,2] [--scenes 1-4] [--out dir] [--estimated-ok] [--no-draft]"); process.exit(1); }
const epDir = episodeDir(epArg);
const ep = readJson(path.join(epDir, "episode.json"), null);
if (!ep) { console.error(`STOP: no episode.json in ${epDir} — ingest first`); process.exit(2); }
if (ep.method !== "H3") { console.error(`STOP: ${ep.episode_id} is ${ep.method}; the scene compiler builds H3 scripts only`); process.exit(2); }
const tl = readJson(path.join(epDir, "timeline.json"), null);
if (!tl) { console.error("STOP: no timeline.json — run the voice first (node pipeline/run.mjs voice <ep>; voice first, owner 2026-12-03)"); process.exit(2); }
if (tl.estimated && !args["estimated-ok"]) { console.error("STOP: timeline.json is estimated — voice first (owner 2026-12-03); --estimated-ok only for a deliberate test"); process.exit(2); }
const voice = readJson(path.join(epDir, "voice", "voice.json"), { lines: {} });
const OUT = path.resolve(args.out || path.join(epDir, "h3"));
const front = ep.front || {};
const T = new Map(tl.entries.map((e) => [e.id, e]));
const roster = castIds(front);
// Đ3 / Đ4 data (ingest → episode.json → h3, pipeline/lib/layout.mjs); without it every place is a stand-in room
if (!bindEpisode(ep)) console.log("[S3] no episode.json → h3 (the script uses no layout / loadout blocks): stand-in rooms, empty hands");
const layouts = readLayouts();
const props = propItems();
const draftFights = !args["no-draft"];
const NARR = path.join(epDir, "voice", "narration.wav");

const pick = (spec) => {
  if (!spec) return null;
  const set = new Set();
  for (const part of String(spec).split(",")) {
    const m = part.match(/^(\d+)(?:-(\d+))?$/);
    if (m) for (let i = Number(m[1]); i <= Number(m[2] ?? m[1]); i++) set.add(i);
  }
  return set;
};
const wantParts = pick(args.parts), wantScenes = pick(args.scenes);
const skipSeg = new Set([ep.roles?.scorecard, ep.roles?.coda].filter((x) => x != null));
const cfg = loadConfig();

// ---------- the scenes (one per Situation Bar) ----------
const scenes = [];
for (const l of ep.lines) {
  if (skipSeg.has(l.segment)) continue;
  if (l.kind === "bar") scenes.push({ n: l.scene, part: l.part, bar: l, cast: null, lines: [], cards: [] });
  const sc = scenes[scenes.length - 1];
  if (!sc || sc.n !== l.scene) continue;
  if (l.kind === "cast") sc.cast = l;
  if (l.kind === "card") {
    const t = T.get(l.id);
    if (t && t.start != null) sc.cards.push({ ...l, t0: t.start, t1: t.end ?? t.start + 3.2 });
  }
  if (l.kind === "narration") {
    const t = T.get(l.id);
    if (!t || t.start == null) continue;
    sc.lines.push({ ...l, t0: t.start, t1: t.end ?? t.start + 2 });
  }
}

// Ending lines (Scorecard + "The <job> file closed.")
const scoreNar = ep.lines
  .filter((l) => skipSeg.has(l.segment) && l.kind === "narration")
  .map((l) => {
    const t = T.get(l.id);
    return t && t.start != null ? { ...l, start: t.start, end: t.end ?? t.start + 2 } : null;
  })
  .filter(Boolean);
const closingLine = [...scoreNar].reverse().find((l) => /(^|\s)file closed\.?$/i.test(String(l.text || "").trim())) || null;
const scoreLines = closingLine ? scoreNar.filter((l) => l.id !== closingLine.id) : scoreNar;
const scoreStart = scoreLines.length ? scoreLines[0].start : null;
const fileClosedStart = closingLine ? Math.max(scoreStart ?? 0, closingLine.start - Number(cfg.edit?.file_card_lead_s ?? 2.2)) : null;
const endingStart = scoreStart ?? fileClosedStart;

for (let i = 0; i < scenes.length; i++) {
  const s = scenes[i];
  s.start = T.get(s.bar.id)?.start ?? s.lines[0]?.t0 ?? s.cards[0]?.t0 ?? 0;
  const next = scenes[i + 1];
  const nextStart = next ? T.get(next.bar.id)?.start : null;
  const lastNarrEnd = s.lines.length ? s.lines[s.lines.length - 1].t1 : s.start + 2;
  const lastCardEnd = s.cards.length ? s.cards[s.cards.length - 1].t1 : 0;
  const lastEnd = Math.max(lastNarrEnd, lastCardEnd);
  if (i === scenes.length - 1 && endingStart != null && endingStart > lastEnd - 0.1) {
    s.end = endingStart;
  } else {
    s.end = nextStart != null && (next.part === s.part || next.bar?.recap || s.bar?.recap) ? nextStart : lastEnd + 0.8;
  }
}
const recapScene = scenes.find((s) => s.bar?.recap) || null;
const storyScenes = scenes.filter((s) => !s.bar?.recap);
const chosen = storyScenes.filter((s) => (!wantParts || wantParts.has(s.part)) && (!wantScenes || wantScenes.has(s.n)) && (s.lines.length || s.cards.length));
if (!chosen.length && !recapScene) { console.error("STOP: no scene with voiced lines in the selection"); process.exit(2); }

const report = { episode: ep.episode_id, compiled_at: new Date().toISOString(), align: ALIGN, stages: [], gaps: [], totals: {} };
const gapSeen = new Set();
const gap = (stage, g) => {
  const key = `${g.kind}|${g.what}`;
  (stage.gaps ||= []).push(g);
  if (!gapSeen.has(key)) { gapSeen.add(key); report.gaps.push({ ...g, first: stage.id }); }
};
for (const p of props) if (!p.id) report.gaps.push({ kind: "item", what: `prop "${p.name}" has no items.json model${p.wanted ? ` (asked for "${p.wanted}")` : ""}${p.look ? ` — ${p.look}` : ""}`, first: "frontmatter" });

// ---------- people ----------
const roleOf = (c) => c?.role || "";
const femaleOf = (c) => /^f/i.test(String(c?.voice?.sex || c?.sex || c?.track || "")) || c?.role === "heroine";
/** Match a % CAST / % STAGE / sentence name to a roster id ("the custody sergeant" → pruitt, "Rhona" → rhona). */
function rosterMatch(name) {
  const w = words(name);
  if (!w.length) return null;
  if (w.length === 1 && w[0] === "you") return "you";
  for (const [id, c] of roster) {
    if (id === "you") continue;
    const pool = new Set([...words(id.replace(/_/g, " ")), ...words(c.name), ...words(c.who)]);
    if (w.every((x) => pool.has(x))) return c.id || id;
  }
  return null;
}
const isDeadState = (s) => /\b(dead|infected|turned|zombies?|undead|biters?)\b/i.test(s);

function peopleOf(scene, stage, crowdsOut = null) {
  const items = scene.cast?.cast?.items || [{ who: "You", state: "" }];
  const people = [];
  const counters = {};
  for (const it of items) {
    const state = it.state || "";
    if (/voice only|\bgone\b|off[- ]?screen|on the radio/i.test(state)) continue;
    const g = groupCount(it.who);
    const dead = isDeadState(state) || isDeadState(it.who);
    if (g) {
      const noun = g.noun.toLowerCase();
      const extra = [...roster.values()].find((c) => c.role === "extras" && words(c.who).some((x) => words(noun).includes(x)));
      const n = Math.min(g.n, CROWD_MAX);
      const prefix = dead ? "dead" : noun.replace(/s$/, "").replace(/[^a-z]+/g, "_");
      if (g.n > CROWD_MAX) {
        if (dead && crowdsOut) {
          counters[`${prefix}_crowd`] = (counters[`${prefix}_crowd`] || 0) + 1;
          crowdsOut.push({
            id: `${prefix}_crowd${counters[`${prefix}_crowd`]}`,
            count: g.n - n,
            total: g.n,
            fgCount: n,
            who: it.who,
            noun,
            groupWords: words(noun),
            state,
            look: extra?.look || "",
          });
        } else {
          gap(stage, { kind: "other", what: `living crowd: "${it.who}" drawn as ${n} bodies (crowd instancer handles the dead only)` });
        }
      }
      for (let k = 0; k < n; k++) {
        counters[prefix] = (counters[prefix] || 0) + 1;
        people.push({ id: `${prefix}${counters[prefix]}`, group: dead ? "dead" : noun, groupWords: words(noun), zombie: dead, state, look: extra?.look || "", note: state });
      }
      continue;
    }
    const id = /^you\b/i.test(it.who.trim()) ? "you" : rosterMatch(it.who);
    if (id) {
      const c = roster.get(id) || [...roster.values()].find((x) => x.id === id) || {};
      people.push({ id, char: c, zombie: dead, state, look: c.look || (id === "you" ? front.protagonist?.look : "") || "", female: femaleOf(c), protagonist: id === "you" });
    } else {
      const prefix = (words(it.who).pop() || "extra").replace(/[^a-z]+/g, "_");
      counters[prefix] = (counters[prefix] || 0) + 1;
      people.push({ id: `${prefix}${counters[prefix] > 1 ? counters[prefix] : ""}`, extraName: it.who, zombie: dead, state, look: "", groupWords: words(it.who) });
      gap(stage, { kind: "other", what: `% CAST "${it.who}" is no character in the frontmatter — drawn as an extra` });
    }
  }
  if (!people.some((p) => p.id === "you")) people.unshift({ id: "you", char: roster.get("you"), protagonist: true, look: front.protagonist?.look || "", state: "" });
  return people;
}

// who does a % STAGE / sentence word mean → list of people
function resolveWho(who, people) {
  const w = String(who).toLowerCase().trim();
  if (w === "you") return people.filter((p) => p.id === "you");
  if (/^(dead|zombies?|infected|prisoners?|biters?|the dead)$/.test(w)) return people.filter((p) => p.zombie);
  const byId = people.filter((p) => p.id === w || p.char?.id === w);
  if (byId.length) return byId;
  const rid = rosterMatch(w);
  const byRoster = rid ? people.filter((p) => p.id === rid) : [];
  if (byRoster.length) return byRoster;
  const ww = words(w).map((x) => x.replace(/s$/, ""));
  return people.filter((p) => (p.groupWords || []).some((g) => ww.includes(g.replace(/s$/, ""))));
}

/** The subject of a sentence: dialogue speaker, "You …", a named character, a group noun, or the dead. */
function subjectOf(line, people) {
  if (line.dialogue) return people.find((p) => p.id === line.speaker) || null;
  const t = line.text.trim();
  if (/^you\b/i.test(t)) return people.find((p) => p.id === "you");
  const head = t.split(/[,:;]/)[0];
  for (const p of people) {
    if (p.id === "you" || p.zombie) continue;
    const c = p.char;
    const names = [c?.id, ...(c?.name ? String(c.name).split(/\s+/) : []), c?.who].filter(Boolean);
    if (names.some((n) => new RegExp(`^(the\\s+)?${String(n).replace(/[^a-z0-9 ]/gi, "")}\\b`, "i").test(head.replace(/['’]s\b/, "")))) return p;
  }
  if (/^(he|she)\b/i.test(t)) return null;
  return null;
}

// ---------- one stage ----------
async function compileStage(scene, idx, keepOnly = false) {
  const entry = placeOfBar(front, scene.bar.text);
  const bp = barPlace(scene.bar.text);
  const placeName = entry?.place || bp || `scene ${scene.n}`;
  const id = `s${String(scene.n).padStart(2, "0")}_${placeKey(placeName).replace(/\s+/g, "_").slice(0, 24)}`;
  const stage = { id, scene: scene.n, part: scene.part, place: placeName, bar: scene.bar.text, start: r3(scene.start), end: r3(scene.end), gaps: [], todo: [] };
  const dir = path.join(OUT, "stages", id);
  const old = readJson(path.join(dir, "scene.json"), null);
  // hand work is never overwritten: "hand": true, or a todo someone finished (done_by) — delete the stage folder to recompile it
  // a scene left out of --scenes keeps what it has (the part's episode file still lists it)
  const keep = (why) => {
    const todo = [].concat(old.todo || []);
    Object.assign(stage, { kept: why, duration: old.duration, todo, fight_s: r3(todo.filter((t) => t.kind === "fight").reduce((s, t) => s + (t.t1 - t.t0), 0)), people: Object.keys(old.actors || {}).length, shots: old.camera?.shots?.length ?? 0, speech: (old.speech || []).length });
    console.log(`  ${id}: kept (${why})`);
    return { stage, dir, duration: old.duration };
  };
  if (keepOnly && old) return keep("not in --scenes");
  if (old?.hand || [].concat(old?.todo || []).some((t) => t.done_by)) return keep(old.hand ? 'hand-finished, "hand": true' : "hand-finished, a todo done_by");
  const day = scene.bar.day ?? scene.bar.cold_day ?? 0;
  const hm = scene.bar.text.match(/\b(\d{1,2}):(\d{2})\b/);
  const hour = hm ? Number(hm[1]) + Number(hm[2]) / 60 : 12;
  const layout0 = layoutFor(layouts, entry, bp);
  // zone states of the day (`then` changes): lost / held decide where the dead wander
  const layout = layout0 && { ...layout0, zones: layout0.zones.map((z) => ({ ...z, state: zoneStateOn(placeName, z.id, day) || z.state })) };
  for (const g of layout0?.gaps || []) gap(stage, g);
  if (!entry) gap(stage, { kind: "place", what: `bar "${bp}" matches no building_map entry` });
  // fortify: built on day D shows from the NEXT visit of the place (it is built during the scene that tells it)
  const fortify = fortifyFor(placeName, day).filter((f) => f.day < day || visited.has(placeKey(placeName)));
  visited.add(placeKey(placeName));
  const set = buildSet(layout, {
    name: `${placeName} · ${scene.bar.text.split("·")[1]?.trim() || ""}`,
    hour,
    fortify,
    site: entry?.site || null,
    place: placeName,
    look: entry?.look || "",
    bar: scene.bar.text,
    homeCity: front.home_city || null,
  });
  for (const g of set.gaps) gap(stage, g);
  const D = r3(scene.end - scene.start);
  const L = scene.lines.map((l) => ({ ...l, a: r3(l.t0 - scene.start), b: r3(l.t1 - scene.start) }));
  const st = stageFor(scene);
  const crowdSpecs = [];
  const people = withHands(peopleOf(scene, stage, crowdSpecs), day, st.hands);
  const P = new Map(people.map((p) => [p.id, p]));
  for (const raw of st.raw) gap(stage, { kind: "layout", what: `% STAGE part not by marks: "${raw}" (kept for the fight agent)` });
  const markOf = (mid) => {
    const m = set.marks.get(mid) || set.marks.get(layout?.alias?.[mid]); // a zone off the set / outside = its door
    if (!m) gap(stage, { kind: "layout", what: `% STAGE mark "${mid}" is not in the layout` });
    return m;
  };

  // --- start positions ---
  const ringOff = (k) => (k === 0 ? [0, 0] : [Math.cos(k * 2.4) * 0.85 * Math.ceil(k / 6), Math.sin(k * 2.4) * 0.85 * Math.ceil(k / 6)]);
  const used = new Map(); // mark → count
  const place = (p, m, how, note) => {
    const k = used.get(m.id) || 0;
    used.set(m.id, k + 1);
    const o = ringOff(k);
    let pos = [m.stand[0] + o[0], m.stand[1] + o[1]];
    if (how === "from" && p.zombie && !/^(door|double_door|shutter|cell|stair)$/.test(m.kind)) how = "at";
    if (how === "from" && p.zombie && m.wall) {
      // the dead come from behind a door: they wait outside the set until their line
      const out = { back: [0, -1], front: [0, 1], left: [-1, 0], right: [1, 0] }[m.wall];
      pos = [m.x + out[0] * (1.4 + 0.5 * Math.floor(k / 3)) + (out[0] ? 0 : ((k % 3) - 1) * 0.7), m.z + out[1] * (1.4 + 0.5 * Math.floor(k / 3)) + (out[1] ? 0 : ((k % 3) - 1) * 0.7)];
      p.behind = m.id;
      p.behindOrig = m.id;
    }
    p.pos = pos.map(r3);
    p.how = how; p.mark = m.id; p.note = note || p.note || "";
  };
  const assign = (list, how) => {
    for (const tok of list) {
      const m = markOf(tok.mark);
      if (!m) continue;
      const who = resolveWho(tok.who, people).filter((p) => !p.pos);
      if (!who.length) { gap(stage, { kind: "layout", what: `% STAGE "${tok.who} ${how} ${tok.mark}": nobody in % CAST by that name` }); continue; }
      // "dead at X" takes ONE body per token (the next tokens place the others); a group noun takes the whole group
      const take = /^(dead|zombies?|infected|prisoners?|the dead)$/.test(tok.who) && !/from/.test(how) ? who.slice(0, 1) : who;
      for (const p of take) { place(p, m, how, tok.note); if (how === "from") p.from = m.id; }
    }
  };
  assign(st.at, "at");
  assign(st.from, "from");
  // dead without a token: share the at-tokens of the dead round-robin (from the second), else the lost zone
  const deadTok = st.at.filter((t) => /^(dead|zombies?|prisoners?|infected)$/.test(t.who));
  let rr = 1;
  for (const p of people.filter((x) => !x.pos)) {
    if (p.zombie && deadTok.length) { const t = deadTok[rr++ % deadTok.length]; const m = set.marks.get(t.mark); if (m) { place(p, m, "at", t.note); continue; } }
    const zones = [...set.zones.values()];
    const Z = (p.zombie && zones.find((z) => z.state === "lost")) || zones.reduce((a, b) => ((b.x1 - b.x0) * (b.z1 - b.z0) > (a.x1 - a.x0) * (a.z1 - a.z0) ? b : a));
    const k = used.get(`zone:${Z.id}`) || 0;
    used.set(`zone:${Z.id}`, k + 1);
    const o = ringOff(k + 1);
    p.pos = [r3((Z.x0 + Z.x1) / 2 + o[0]), r3((Z.z0 + Z.z1) / 2 + o[1] + 0.8)];
    p.how = "auto";
  }

  // --- tracks ---
  const tr = new Map(people.map((p) => [p.id, { segs: [], upper: [], look: [], aim: [], expr: [], showAt: null, hideAt: null }]));
  const at = new Map(people.map((p) => [p.id, [...p.pos]])); // where each one stands as the lines play
  const busy = new Map(people.map((p) => [p.id, []])); // [t0, t1] windows of upper-body work
  const stateClip = (p) => {
    const n = `${p.note || ""} ${p.state || ""}`.toLowerCase();
    if (p.zombie && p.behind) return "z_idle";
    if (p.zombie && set.marks.get(p.mark)?.kind === "cell") return "z_reach_through";
    for (const s of p.zombie ? ZOMBIE_STATE : STATE_CLIPS) if (s.re.test(n)) return s.full;
    return p.zombie ? (set.zones.get(set.marks.get(p.mark)?.zone)?.state === "lost" ? "z_wander" : "z_idle") : "idle_alert";
  };
  const you = P.get("you");
  const zombies = people.filter((p) => p.zombie);
  const centroid = (list) => (list.length ? [list.reduce((s, p) => s + p.pos[0], 0) / list.length, list.reduce((s, p) => s + p.pos[1], 0) / list.length] : [0, 0]);
  for (const p of people) {
    const target = p.zombie ? you.pos : p.id === "you" ? (zombies.length ? centroid(zombies.filter((z) => !z.behind).length ? zombies.filter((z) => !z.behind) : zombies) : centroid(people.filter((x) => x !== p))) : you.pos;
    const m = set.marks.get(p.mark);
    const sitting = /sit_chair/.test(stateClip(p)) && m;
    p.yaw = sitting ? m.face : (dist(p.pos, target) > 0.1 ? yawTo(p.pos, target) : 0);
    p.base = stateClip(p);
  }

  // --- seats, floor-sitters, elbow room (snapshot review 2026-12-10: people sat in the air / through benches, heads stacked) ---
  const seated = new Set();
  for (const p of people) {
    const m = set.marks.get(p.mark);
    if (p.base === "sit_chair") {
      seated.add(p);
      if (m && m.kind === "bench") p.pos = [p.pos[0], r3(m.wall === "front" ? m.z - 0.45 : m.wall === "back" ? m.z + 0.45 : m.z)];
      else if (m && m.kind === "chair") p.pos = [m.x, m.z];
      else set.world.prefabs.push({ id: `${p.id}_seat`, type: "chair", pos: [p.pos[0], 0, p.pos[1]], yaw: r3(p.yaw) });
      if (m) p.yaw = m.face;
    } else if (/^sit_floor|^pin_hold|^kneel/.test(p.base)) {
      seated.add(p);
      if (m && /^(bench|desk|chair|lockers|cell|screen_wall)$/.test(m.kind)) {
        // sit clear of the furniture, back to it
        const d = [m.stand[0] - m.x, m.stand[1] - m.z], n = Math.hypot(d[0], d[1]) || 1;
        p.pos = [r3(p.pos[0] + (d[0] / n) * 0.55), r3(p.pos[1] + (d[1] / n) * 0.55)];
        if (p.base === "sit_floor") p.yaw = m.face;
      }
    }
  }
  {
    const zoneBox = (pos) => [...set.zones.values()].find((Z) => pos[0] >= Z.x0 && pos[0] <= Z.x1 && pos[1] >= Z.z0 && pos[1] <= Z.z1);
    const free = people.filter((p) => !p.behind && !/pin_hold|z_pinned|z_reach_|z_bang|z_strain|z_glass_slap/.test(p.base)); // a pinning group and the dead at barriers stay as placed
    for (let it = 0; it < 16; it++) {
      let moved = false;
      for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) {
        const A = free[i], B = free[j];
        const need = seated.has(A) || seated.has(B) ? 0.95 : 0.8;
        const dx = B.pos[0] - A.pos[0], dz = B.pos[1] - A.pos[1], d = Math.hypot(dx, dz);
        if (d >= need) continue;
        const ux = d > 1e-3 ? dx / d : Math.cos(i + j), uz = d > 1e-3 ? dz / d : Math.sin(i + j), push = (need - d) / 2 + 0.01;
        const mA = seated.has(A) && !seated.has(B) ? 0 : seated.has(B) && !seated.has(A) ? 2 : 1, mB = 2 - mA;
        for (const [X, sg, k] of [[A, -1, mA], [B, 1, mB]]) {
          if (!k) continue;
          const Z = zoneBox(X.pos);
          let nx = X.pos[0] + sg * ux * push * k, nz = X.pos[1] + sg * uz * push * k;
          if (Z) { nx = Math.min(Z.x1 - 0.35, Math.max(Z.x0 + 0.35, nx)); nz = Math.min(Z.z1 - 0.35, Math.max(Z.z0 + 0.35, nz)); }
          X.pos = [r3(nx), r3(nz)];
        }
        moved = true;
      }
      if (!moved) break;
    }
  }
  for (const p of people) {
    at.set(p.id, [...p.pos]);
    tr.get(p.id).segs.push({ t0: 0, clip: p.base, ...(p.base === "z_wander" ? { to: [r3(p.pos[0] + 0.6), r3(p.pos[1] + 0.4)] } : {}) });
  }

  // --- fight blocks: a [FIGHT] line + the combat lines after it (dialogue inside is kept) ---
  const fights = [];
  for (let i = 0; i < L.length; i++) {
    if (!(L[i].tags || []).includes("FIGHT")) continue;
    let j = i;
    while (j + 1 < L.length) {
      const nx = L[j + 1];
      if (nx.dialogue && j + 2 < L.length && COMBAT.test(L[j + 2].text)) { j++; continue; }
      if (!nx.dialogue && COMBAT.test(nx.text) && !(nx.tags || []).includes("FIGHT")) { j++; continue; }
      break;
    }
    fights.push({ i0: i, i1: j, t0: L[i].a, t1: L[j].b });
    i = j;
  }
  const inFight = (i) => fights.find((f) => i >= f.i0 && i <= f.i1);
  // the line before a fight that brings the dead in (DANGER / [BEAT] with lunge, bow, shear…) belongs to the fight agent too
  for (const f of fights) if (f.i0 > 0 && /\b(lunges?|bows?|shears?|bursts?|charges?|rising|swings? out)\b/i.test(L[f.i0 - 1].text) && !inFight(f.i0 - 1)) { f.i0--; f.t0 = L[f.i0].a; }

  // --- lines: entrances, walks, actions, dialogue ---
  const entered = new Set();
  const doorGap = new Set();
  // a walk ends with elbow room: ≥ 0.8 m from where the others stand then (0.95 m from someone seated / pinning)
  const clearSpot = (p, dest) => {
    if (p.zombie) return dest;
    let d = [...dest];
    for (let it = 0; it < 8; it++) {
      let moved = false;
      for (const q of people) {
        if (q === p || q.behind) continue;
        const o = at.get(q.id), need = seated.has(q) ? 0.95 : 0.8;
        const dx = d[0] - o[0], dz = d[1] - o[1], r = Math.hypot(dx, dz);
        if (r >= need) continue;
        const ux = r > 1e-3 ? dx / r : 1, uz = r > 1e-3 ? dz / r : 0;
        d = [o[0] + ux * (need + 0.02), o[1] + uz * (need + 0.02)];
        moved = true;
      }
      if (!moved) break;
    }
    const Z = [...set.zones.values()].find((Z) => dest[0] >= Z.x0 && dest[0] <= Z.x1 && dest[1] >= Z.z0 && dest[1] <= Z.z1);
    if (Z) d = [Math.min(Z.x1 - 0.35, Math.max(Z.x0 + 0.35, d[0])), Math.min(Z.z1 - 0.35, Math.max(Z.z0 + 0.35, d[1]))];
    return d.map(r3);
  };
  const moveTo = (p, t0, dest, kind = "walk", tEnd = null) => {
    dest = clearSpot(p, dest);
    const from = at.get(p.id);
    const d = dist(from, dest);
    if (d < 0.25) return t0;
    const speed = kind === "run" ? RUN : WALK;
    const arrive = r3(t0 + Math.max(0.8, d / speed));
    tr.get(p.id).segs.push({ t0: r3(t0), clip: kind, to: dest.map(r3), arrive, fade: 0.35 });
    tr.get(p.id).segs.push({ t0: arrive, clip: p.base === "z_wander" ? "z_idle" : (p.zombie ? "z_idle" : "idle_alert"), yaw: yawTo(from, dest), fade: 0.4 });
    at.set(p.id, dest);
    if (tEnd != null && arrive > tEnd + 3) gap(stage, { kind: "other", what: `${p.id} walks ${d.toFixed(1)} m in a ${(tEnd - t0).toFixed(1)} s line (arrives ${(arrive - tEnd).toFixed(1)} s after it) — line timing vs distance` });
    return arrive;
  };
  const findMark = (text, from = null) => {
    const tw = new Set(words(text));
    let best = null, bestN = 0;
    for (const m of set.marks.values()) {
      const mw = [...new Set([...words(m.id.replace(/_/g, " ")), ...words(m.name)])].filter((w) => !/^\d+$/.test(w));
      const ok = words(m.id.replace(/_/g, " ")).every((w) => tw.has(w)) || words(m.name).every((w) => tw.has(w));
      if (ok && mw.length > bestN) { best = m; bestN = mw.length; }
    }
    if (best) return { pos: best.stand, label: best.id, face: best.face, kind: best.kind };
    for (const Z of set.zones.values()) {
      const zw = words(Z.name);
      if (!zw.length || !zw.every((w) => tw.has(w))) continue;
      // into a zone = to its nearest point, 1.2 m inside (the mouth of a corridor, not its far end)
      const c = [(Z.x0 + Z.x1) / 2, (Z.z0 + Z.z1) / 2];
      if (!from) return { pos: c.map(r3), label: Z.id };
      const nx = Math.min(Z.x1 - 1.2, Math.max(Z.x0 + 1.2, from[0])), nz = Math.min(Z.z1 - 0.8, Math.max(Z.z0 + 0.8, from[1]));
      return { pos: [r3(nx), r3(nz)], label: Z.id };
    }
    return null;
  };
  const speech = [];
  const accentLines = new Set();
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    const f = inFight(i);
    const subj = subjectOf(l, people);
    l.subject = subj?.id || null;
    if ((l.tags || []).includes("BEAT")) accentLines.add(i);
    // entrances: a "from" person walks in on the first line they act in (move verb), or the first line
    for (const p of people.filter((x) => x.from && !x.zombie && !entered.has(x.id))) {
      const acts = subj === p && VERBS.some((v) => v.move && v.re.test(l.text.toLowerCase()));
      if (!acts && !(i === 0 && p.id === "you" && !L.some((x) => subjectOf(x, people) === p && VERBS.some((v) => v.move && v.re.test(x.text.toLowerCase()))))) continue;
      entered.add(p.id);
      p.enterLine = i;
      const target = findMark(l.text.replace(/\bfrom\b.*$/i, ""), at.get(p.id)) || null;
      const others = people.filter((x) => x !== p && !x.zombie && !x.behind);
      let dest = target?.pos;
      if (!dest) {
        const c = others.length ? centroid(others) : [0, 0];
        const v = [p.pos[0] - c[0], p.pos[1] - c[1]], n = Math.hypot(...v) || 1;
        dest = [r3(c[0] + (v[0] / n) * 2.4), r3(c[1] + (v[1] / n) * 2.4)];
      }
      moveTo(p, Math.max(0, l.a + 0.2), dest, /\bruns?\b/i.test(l.text) ? "run" : "walk", l.b);
    }
    const low = l.text.toLowerCase();
    if (!f && subj && !l.dialogue) { // fight lines: the fight agent (or the draft below) owns the moves
      for (const v of VERBS) {
        if (!v.re.test(low)) continue;
        if (v.traversal) {
          const kind = v.traversal;
          if (subj.zombie && kind !== "stairs_up" && kind !== "stairs_down" && kind !== "wade") continue;
          const posNow = at.get(subj.id);
          const nearOf = (type) => (set.world.prefabs || [])
            .filter((x) => x && (Array.isArray(type) ? type.includes(x.type) : x.type === type))
            .map((x) => { const p = x.from || x.at || x.pos || [0, 0, 0]; return { x: x, d: Math.hypot(p[0] - posNow[0], p[2] - posNow[1]), p }; })
            .sort((a, b) => a.d - b.d)[0]?.x || null;
          if (kind === "stairs_up" || kind === "stairs_down") {
            const st = nearOf(["stairs", "stair_flight"]);
            const clip = subj.zombie ? `z_${kind}` : kind;
            if (st) {
              const down = kind === "stairs_down";
              const ux = st.dir?.[0] ?? 0, uz = st.dir?.[1] ?? 1;
              const dest = down ? [st.from[0], st.from[2]] : [r3(st.from[0] + ux * (st.run ?? 2.8)), r3(st.from[2] + uz * (st.run ?? 2.8))];
              const arrive = r3(l.a + Math.max(1.2, (st.run ?? 2.8) / 0.55));
              tr.get(subj.id).segs.push({ t0: r3(l.a + 0.15), clip, to: dest, arrive, stairs: st.id, fade: 0.3 });
              tr.get(subj.id).segs.push({ t0: arrive, clip: subj.zombie ? "z_idle" : "idle_alert", fade: 0.35 });
              at.set(subj.id, dest);
            } else {
              tr.get(subj.id).segs.push({ t0: r3(l.a + 0.15), clip, to: [r3(posNow[0]), r3(posNow[1] + 2)], arrive: r3(l.b), fade: 0.3 });
            }
          } else if (kind === "ladder_up" || kind === "ladder_down") {
            const ld = nearOf("ladder");
            const tStart = r3(l.a + 0.15);
            if (kind === "ladder_up") {
              tr.get(subj.id).segs.push(
                { t0: tStart, clip: "ladder_on", fade: 0.25, ...(ld ? { ladder: ld.id } : {}) },
                { t0: r3(tStart + 1.3), clip: "climb_ladder", fade: 0.12 },
                { t0: r3(Math.max(tStart + 2.8, l.b - 2.6)), clip: "ladder_off", fade: 0.12 },
                { t0: r3(Math.max(tStart + 5.4, l.b)), clip: "idle_alert", fade: 0.3 },
              );
            } else {
              tr.get(subj.id).segs.push(
                { t0: tStart, clip: "ladder_down_on", fade: 0.25, ...(ld ? { ladder: ld.id } : {}) },
                { t0: r3(tStart + 2.5), clip: "climb_ladder_down", fade: 0.12 },
                { t0: r3(Math.max(tStart + 4.1, l.b - 1.3)), clip: "ladder_down_off", fade: 0.12 },
                { t0: r3(Math.max(tStart + 5.4, l.b)), clip: "idle_alert", fade: 0.3 },
              );
            }
          } else if (kind === "rope_up" || kind === "rope_down") {
            const rp = nearOf("rope");
            const tStart = r3(l.a + 0.15);
            const midClip = kind === "rope_up" ? "climb_rope" : "climb_rope_down";
            const offClip = kind === "rope_up" ? "rope_off" : "rope_down_off";
            tr.get(subj.id).segs.push(
              { t0: tStart, clip: "rope_on", fade: 0.25, ...(rp ? { rope: rp.id } : {}) },
              { t0: r3(tStart + 1.15), clip: midClip, fade: 0.12 },
              { t0: r3(Math.max(tStart + 2.6, l.b - 1.5)), clip: offClip, fade: 0.12 },
              { t0: r3(Math.max(tStart + 4.2, l.b)), clip: "idle_alert", fade: 0.3 },
            );
          } else if (/^(climb_fence|vault|wall_climb|mantle|jump_across|jump_up|jump_down)$/.test(kind)) {
            const durMap = { climb_fence: 3.4, vault: 1.1, wall_climb: 2.35, mantle: 1.55, jump_across: 1.0, jump_up: 1.2, jump_down: 1.3 };
            const tStart = r3(l.a + 0.15);
            tr.get(subj.id).segs.push({ t0: tStart, clip: kind, fade: 0.2 });
            tr.get(subj.id).segs.push({ t0: r3(tStart + durMap[kind]), clip: "idle_alert", fade: 0.3 });
          } else {
            const target = findMark(l.text, posNow);
            const dest = target?.pos || [r3(posNow[0]), r3(posNow[1] + 2)];
            tr.get(subj.id).segs.push({ t0: r3(l.a + 0.15), clip: kind, to: dest, arrive: r3(Math.max(l.a + 1.5, l.b)), fade: 0.35 });
            tr.get(subj.id).segs.push({ t0: r3(Math.max(l.a + 1.5, l.b)), clip: "idle_alert", fade: 0.35 });
            at.set(subj.id, dest);
          }
          break;
        }
        if (v.move && (i === subj.enterLine || NEGATED.test(low))) continue;
        if (v.move) {
          const target = findMark(l.text, at.get(subj.id));
          if (target) { moveTo(subj, l.a + 0.2, target.pos, v.move, l.b); continue; }
          if (/\b(walks? in|comes? in|enters?)\b/.test(low)) continue;
          gap(stage, { kind: "layout", what: `"${l.text.slice(0, 60)}" — a move to a place the layout has no mark for` });
          continue;
        }
        if (v.needItem && !(subj.hands?.R === v.needItem || subj.hands?.L === v.needItem || (v.needItem === "pistol" && subj.id === "you"))) continue;
        if (v.upper) {
          let t = l.a + 0.3;
          for (const c of v.upper) { tr.get(subj.id).upper.push({ t0: r3(t), clip: c, fade: 0.15 }); t += c === "pistol_draw" ? 0.6 : 0.9; }
          const keep = v.upper.includes("pistol_aim") || v.upper.includes("pistol_draw");
          if (!keep) tr.get(subj.id).upper.push({ t0: r3(Math.min(l.b + 0.6, D)), clip: null, fade: 0.45 });
          busy.get(subj.id).push([l.a, keep ? D : l.b + 0.6]);
          if (v.upper.includes("pistol_draw")) subj.drawAt = l.a + 0.3;
        }
        if (v.full) tr.get(subj.id).segs.push({ t0: r3(l.a + 0.2), clip: v.full, fade: 0.35 });
        if (v.needs) gap(stage, { ...v.needs, at: `${stage.id} ${l.id}` });
        break;
      }
    }
    if (l.dialogue) {
      const sp = P.get(l.speaker);
      if (!sp) { gap(stage, { kind: "other", what: `${l.id}: speaker "${l.speaker}" is not in this scene's % CAST — no mouth / facing` }); continue; }
      const to = P.get(l.to) || (sp.id !== "you" ? you : people.find((x) => x !== sp && !x.zombie));
      if (to) {
        const yaw = yawTo(at.get(sp.id), at.get(to.id));
        if (!/sit_|sit_floor|pin_hold|z_/.test(sp.base)) tr.get(sp.id).segs.push({ t0: r3(Math.max(0, l.a - 0.25)), clip: sp.base, yaw, fade: 0.45 });
        if (!/sit_|sit_floor|pin_hold|z_/.test(to.base) && to.id !== "you") tr.get(to.id).segs.push({ t0: r3(Math.max(0, l.a - 0.1)), clip: to.base, yaw: yawTo(at.get(to.id), at.get(sp.id)), fade: 0.5 });
        tr.get(sp.id).look.push({ t0: r3(l.a - 0.2), t1: r3(l.b + 0.3), target: { actor: to.id, point: "head" }, weight: 0.8 });
        tr.get(to.id).look.push({ t0: r3(l.a), t1: r3(l.b + 0.5), target: { actor: sp.id, point: "head" }, weight: 0.7 });
      }
      const armed = busy.get(sp.id).some(([a, b]) => l.a < b && l.b > a);
      if (!armed) {
        tr.get(sp.id).upper.push({ t0: r3(Math.max(0, l.a - 0.05)), clip: "talk", fade: 0.25 }, { t0: r3(l.b + 0.1), clip: null, fade: 0.45 });
      }
      if (/shout|yell|scream|bark/i.test(l.manner || "")) tr.get(sp.id).expr.push({ t0: r3(l.a - 0.05), t1: r3(l.b + 0.2), expr: "shout" });
      speech.push({ actor: sp.id, t0: r2(l.a), t1: r2(l.b), ...(to ? { to: to.id } : {}), auto: true, line: l.id });
    }
  }

  // --- fights: a stub for the fight agent (+ a gun draft so the stub reads) ---
  const shots = [];
  const contacts = [];
  const fightFocus = new Map(); // line index → who the camera keeps in the picture (fight generator)
  for (const f of fights) {
    const fl = L.slice(f.i0, f.i1 + 1);
    const actorsIn = people.filter((p) => p.zombie || /pistol|shotgun|carbine|baton|bat|axe|sword|knife|riot_shield/.test(`${p.hands?.R} ${p.hands?.L}`));
    const todo = {
      kind: "fight", t0: f.t0, t1: f.t1, draft: draftFights,
      lines: fl.map((l) => ({ id: l.id, t0: l.a, t1: l.b, text: l.text, tags: l.tags })),
      stage: scene.cast?.stage || "", marks: Object.fromEntries([...set.marks.values()].map((m) => [m.id, { pos: [r3(m.x), r3(m.z)], stand: m.stand, kind: m.kind }])),
      actors: actorsIn.map((p) => ({ id: p.id, pos: at.get(p.id), zombie: !!p.zombie, hands: p.hands || null, mark: p.mark || null })),
      brief: "Hand-build: replace the draft tracks of these actors inside [t0, t1] (docs/fight-rules.md, owner H3 fight rules); keep positions at t0 / t1 continuous with the compiled scene.",
    };
    stage.todo.push(todo);
    if (!draftFights) continue;
    // the fight generator (compile/fight.mjs): arrivals, rounds by distance, blows, falls by ballistics, camera focus
    const g = generateFight({ L, people, zombies, you, at, tr, busy, set, D, subjectOf, findMark, gap, stage, dist, yawTo, r3, WALK, doorGap, stageNote: scene.cast?.stage || "" }, f);
    shots.push(...g.shots);
    contacts.push(...g.contacts);
    for (const [k, v] of g.focus) fightFocus.set(k, v);
    Object.assign(todo, {
      generated: { by: "pipeline/h3/compile/fight.mjs", arrivals: g.arrivals, rounds: g.rounds, kills: g.kills, blows: g.blows, ...(g.notes.length ? { notes: g.notes } : {}) },
      brief: "Generated (compile/fight.mjs): look at it first and tune only what reads wrong (docs/fight-rules.md, owner H3 fight rules); keep positions at t0 / t1 continuous with the compiled scene. Set done_by when you touch it.",
    });
    for (const n of g.notes) gap(stage, { kind: "move", what: `fight ${f.t0.toFixed(1)}–${f.t1.toFixed(1)} s: ${n}`, at: stage.id });
  }
  // doors the dead push on rattle on the lines that say so (gym_double_doors `booms`)
  const dd = set.world.prefabs.find((x) => x.type === "gym_double_doors");
  if (dd) dd.booms = L.filter((l) => /\b(boom|booms|bow|bows|bang|bangs|shudder|shake|push on)\b/i.test(l.text)).map((l) => r2(l.a + 0.4));
  if (fights.length) gap(stage, { kind: "move", what: `fight(s) ${fights.map((f) => `${f.t0.toFixed(1)}–${f.t1.toFixed(1)} s`).join(", ")}: ${draftFights ? "generated — review / tune (fight agent only where it reads wrong)" : "hand choreography (fight agent)"}`, at: stage.id });

  // --- crowds: package any excess dead group (> CROWD_MAX) into scene.crowds[] for crowd-sim.js / crowd.js ---
  const crowds = [];
  for (let ci = 0; ci < crowdSpecs.length; ci++) {
    const cr = crowdSpecs[ci];
    const lk = castFromLook(cr.id, cr.look, { zombie: true });
    const shirt = lk.keys.shirt || lk.keys.overalls || lk.keys.coat || lk.keys.jacket || lk.keys.hoodie;
    const trousers = lk.keys.trousers || lk.keys.overalls;
    const palette = {};
    if (shirt) palette.shirts = [shirt];
    if (trousers) palette.trousers = [trousers];
    if (lk.keys.skin) palette.skins = [lk.keys.skin];

    // Prefer a `% STAGE from <door>` mark matching this crowd, else any door a foreground zombie came from
    const fromTok = st.from.find((tok) => {
      const tw = words(tok.who).map((x) => x.replace(/s$/, ""));
      return /^(dead|zombies?|infected|prisoners?|biters?)$/.test(tok.who.toLowerCase()) || cr.groupWords.some((g) => tw.includes(g.replace(/s$/, "")));
    });
    const behindId = (fromTok && (set.marks.get(fromTok.mark) || set.marks.get(layout?.alias?.[fromTok.mark]))?.id)
      || zombies.find((z) => z.behindOrig)?.behindOrig
      || zombies.find((z) => z.from)?.from
      || null;
    const behindMark = behindId ? set.marks.get(behindId) : null;
    const doorPrefab = behindMark
      ? set.world.prefabs.find((x) => x.id === behindMark.id && (x.type === "gym_double_doors" || x.type === "hinged_door" || (x.type === "cell_door" && x.hinged)))
      : null;

    let spawnBox;
    if (behindMark && behindMark.wall) {
      const out = { back: [0, -1], front: [0, 1], left: [-1, 0], right: [1, 0] }[behindMark.wall] || [0, -1];
      const wSpan = r2(Math.max(2.6, Math.min(5.6, Math.sqrt(cr.count) * 0.68)));
      const dSpan = r2(Math.max(2.6, Math.ceil((cr.count * 0.48) / wSpan) + 0.8));
      const padFront = 0.85;
      if (Math.abs(out[1]) > 0.5) {
        const zA = behindMark.z + out[1] * padFront;
        const zB = behindMark.z + out[1] * (padFront + dSpan);
        spawnBox = [r2(behindMark.x - wSpan * 0.5), r2(Math.min(zA, zB)), r2(behindMark.x + wSpan * 0.5), r2(Math.max(zA, zB))];
      } else {
        const xA = behindMark.x + out[0] * padFront;
        const xB = behindMark.x + out[0] * (padFront + dSpan);
        spawnBox = [r2(Math.min(xA, xB)), r2(behindMark.z - wSpan * 0.5), r2(Math.max(xA, xB)), r2(behindMark.z + wSpan * 0.5)];
      }
    } else {
      const zones = [...set.zones.values()];
      const Z = zones.find((z) => z.state === "lost") || zones.reduce((a, b) => ((b.x1 - b.x0) * (b.z1 - b.z0) > (a.x1 - a.x0) * (a.z1 - a.z0) ? b : a));
      const x0 = r2(Z.x0 + 0.55), x1 = r2(Math.max(Z.x0 + 1.4, Z.x1 - 0.55));
      const z0 = r2(Z.z0 + 0.55), z1 = r2(Math.max(Z.z0 + 1.4, Z.z1 - 0.55));
      spawnBox = [x0, z0, x1, z1];
    }

    const pace = (fights.length || /\bchase|charge|rush|pour|surge\b/i.test(cr.state)) ? "z_chase" : "z_wander";
    const breakLine = L.find((l) => /\b(bursts?\s+open|shears?|gives?\s+way|breaks?\s+open|rips?\s+off|buckles?)\b/i.test(l.text));
    const entry = {
      id: cr.id,
      count: cr.count,
      seed: 100 + stage.scene * 31 + ci * 17,
      rig: "d",
      maxNear: 8,
      lodDist: [9, 55],
      pace,
      fleeFire: true,
      burnable: true,
      ...(Object.keys(palette).length ? { palette } : {}),
      spawn: { box: spawnBox, spacing: 0.56 },
    };
    // a HELD door (owner fight rule: one at a time through a gap): a [FIGHT] here sends the foreground dead through this door
    // line by line (compile/fight.mjs opens it on their line) — the crowd behind only presses on it from outside and never
    // breaks it, unless the narration lets them flood in ("pour in", "flood through", "swarm in")
    const floodLine = L.find((l) => /\b(pours?|floods?|swarms?|surges?|spills?)\b[^.]*\b(in|into|through)\b/i.test(l.text));
    const held = doorPrefab && fights.length && zombies.some((z) => z.behindOrig === doorPrefab.id) && !floodLine;
    if (held) {
      const out = { back: [0, -1], front: [0, 1], left: [-1, 0], right: [1, 0] }[behindMark.wall] || [0, -1];
      delete doorPrefab.crowdBreak;
      delete doorPrefab.breakAt;
      entry.pace = "z_chase";
      entry.target = [r2(behindMark.x + out[0] * 0.9), r2(behindMark.z + out[1] * 0.9)];
      entry.held = doorPrefab.id;
      // the wall the door stands in becomes solid round the doorway (the crowd and the bodies cannot leak through the plaster
      // beside the door: snapshot review 2026-12-10), a hole cut where the door is; the crowd is no wider than that wall
      const dp = doorPrefab.pos, dw = doorPrefab.width ?? 2.4;
      const wall = set.world.prefabs.find((w) => w.type === "wall_box" && Array.isArray(w.size) && Math.abs(w.pos[0] - dp[0]) <= w.size[0] / 2 + 0.05 && Math.abs(w.pos[2] - dp[2]) <= w.size[2] / 2 + 0.05 && Math.min(w.size[0], w.size[2]) < 0.6);
      if (wall) {
        const alongX = wall.size[0] >= wall.size[2], len = alongX ? wall.size[0] : wall.size[2];
        const ox = alongX ? dp[0] - wall.pos[0] : wall.pos[2] - dp[2];
        wall.collider = true;
        if (!(wall.openings || []).some((o) => Math.abs(o.x - ox) < dw / 2)) wall.openings = [...(wall.openings || []), { x: r3(ox), y: 0, w: r3(Math.min(dw, len - 0.2)), h: r3(Math.min(2.5, wall.size[1] - 0.3)) }];
        const half = Math.max(0.9, len / 2 - 0.3), c = alongX ? dp[0] : dp[2];
        if (alongX) { spawnBox[0] = r2(Math.max(spawnBox[0], c - half)); spawnBox[2] = r2(Math.min(spawnBox[2], c + half)); }
        else { spawnBox[1] = r2(Math.max(spawnBox[1], c - half)); spawnBox[3] = r2(Math.min(spawnBox[3], c + half)); }
      }
      // the bolt goes on its line: from then the doors stand a body's width open (a shield in the gap), not wide
      if (breakLine && (!doorPrefab.openAnim || doorPrefab.openAnim.openStart > breakLine.a)) doorPrefab.openAnim = { openStart: r2(breakLine.a + 0.3), openDur: 0.6, openAngle: 0.55 };
    } else if (doorPrefab) {
      if (breakLine || floodLine) {
        const bt = r2(Math.max(0.2, (breakLine || floodLine).a));
        doorPrefab.crowdBreak = { threshold: Math.min(8, cr.count), hold: 2.0 };
        doorPrefab.breakAt = bt;
        entry.doorBreak = { [doorPrefab.id]: { threshold: Math.min(8, cr.count), hold: 2.0, breakAt: bt } };
        entry.targets = [
          { t: 0, door: doorPrefab.id, pace: "z_chase" },
          { t: bt, target: { actor: "you" }, pace: "z_chase" },
        ];
      } else {
        doorPrefab.crowdBreak = doorPrefab.crowdBreak || { threshold: Math.min(8, cr.count), hold: 3.0 };
        entry.target = { door: doorPrefab.id };
      }
    } else {
      entry.target = { actor: "you" };
    }
    crowds.push(entry);
  }

  // --- camera: calm coverage, accents only on [BEAT] ---
  const FROMS = [0, -28, 24, -42, 36, 12, -16];
  let fromI = 0;
  const nextFrom = () => FROMS[fromI++ % FROMS.length];
  // a fight shot keeps the camera on the set's side of its walls: the next angle of the round whose camera (≈ 6 m off the
  // subjects' middle) stands inside the set's x-range and in front of its back wall — never out behind a wall in the horde
  // (snapshot review 2026-12-10, s02: the doorway fight filmed from behind the crowd)
  const ZB = [...set.zones.values()].reduce((b, Z) => [Math.min(b[0], Z.x0), Math.max(b[1], Z.x1), Math.min(b[2], Z.z0)], [Infinity, -Infinity, Infinity]);
  const fromInside = (ids, t) => {
    const ps = ids.map((id) => posAt(id, t)).filter(Boolean);
    const c = ps.length ? [ps.reduce((a, p) => a + p[0], 0) / ps.length, ps.reduce((a, p) => a + p[1], 0) / ps.length] : [0, 0];
    for (let k = 0; k < FROMS.length; k++) {
      const f = FROMS[(fromI + k) % FROMS.length], az = (f * Math.PI) / 180, cx = c[0] + Math.sin(az) * 6, cz = c[1] + Math.cos(az) * 6;
      if (cx >= ZB[0] + 0.3 && cx <= ZB[1] - 0.3 && cz >= ZB[2] + 0.3) { fromI += k + 1; return f; }
    }
    return nextFrom();
  };
  const units = L.map((l, i) => ({ a: l.a, b: l.b, i, l, fight: inFight(i) }));
  const shotsCam = [];
  // where someone stands at time t (walk segments: start → `to` between t0 and `arrive`)
  const posAt = (id, t) => {
    let pos = P.get(id)?.pos;
    if (!pos) return null;
    for (const sg of tr.get(id).segs) {
      if (!Array.isArray(sg.to) || sg.t0 > t) continue; // (a `to: { actor }` lunge stays where it is)
      const arr = sg.arrive ?? sg.t0 + 1;
      if (t >= arr) pos = sg.to;
      else { const k = (t - sg.t0) / Math.max(0.01, arr - sg.t0); pos = [pos[0] + (sg.to[0] - pos[0]) * k, pos[1] + (sg.to[1] - pos[1]) * k]; }
    }
    return pos;
  };
  const roomsOf = (ids, t0 = 0, t1 = t0) => {
    const rs = new Set();
    for (const id of ids) for (const t of [t0, (t0 + t1) / 2, t1]) {
      const p = posAt(id, t);
      for (const Z of set.zones.values()) if (p && p[0] >= Z.x0 - 0.3 && p[0] <= Z.x1 + 0.3 && p[1] >= Z.z0 - 0.3 && p[1] <= Z.z1 + 0.3) rs.add(Z.id);
    }
    return rs.size ? [...rs] : [...set.zones.keys()];
  };
  const seenAt = (p, t) => !p.behindOrig || (p.cameAt != null && t >= p.cameAt);
  const visibleIds = people.filter((p) => seenAt(p, 0)).map((p) => p.id);
  // who a line without a subject is about: the people at the mark / zone it names, the characters it names, else the dead it names
  const focusOf = (l) => {
    const ids = new Set();
    const mk = findMark(l.text);
    if (mk && set.marks.has(mk.label)) for (const p of people) if (p.mark === mk.label && seenAt(p, l.a)) ids.add(p.id);
    const Z = mk && set.zones.get(mk.label);
    if (Z) for (const p of people) if (seenAt(p, l.a) && p.pos[0] >= Z.x0 && p.pos[0] <= Z.x1) ids.add(p.id);
    const tw = new Set(words(l.text));
    for (const p of people) {
      if (p.zombie || p.id === "you") continue;
      const nm = [p.char?.who, p.char?.name, p.extraName].filter(Boolean).map(words).filter((w) => w.length);
      if (nm.some((w) => w.every((x) => tw.has(x))) || (p.groupWords || []).some((g) => tw.has(g))) ids.add(p.id);
    }
    if (!ids.size && /\b(dead|prisoners?|hands|they|them)\b/i.test(l.text)) for (const z of zombies) if (seenAt(z, l.a)) ids.add(z.id);
    return [...ids];
  };
  let lastKey = null;
  for (let u = 0; u < units.length; u++) {
    const U = units[u];
    let shot, key;
    const l = U.l;
    const sid = l.subject && P.get(l.subject) ? l.subject : null;
    if (U.fight && U.i === U.fight.i0) {
      // a fight opens wide on everyone in it (the dead that will come through included)
      const ids = people.filter((p) => seenAt(p, U.a)).map((p) => p.id);
      shot = { frame: { on: ids.length ? ids : ["you"], size: "wide", from: 0, angle: "high" }, lens: "wide", follow: "still" };
      key = `fight:${U.i}`;
    } else if (accentLines.has(U.i) && U.fight && (fightFocus.get(U.i) || []).length > 1) {
      // a fight beat: the shooter and what it shoots, together (no push-in on a pair)
      shot = { frame: { on: fightFocus.get(U.i), size: "medium", from: fromInside(fightFocus.get(U.i), U.a) }, follow: "pan", beat: l.text.slice(0, 80) };
      key = `beat${U.i}`;
    } else if (accentLines.has(U.i)) {
      shot = { frame: { on: sid || "you", size: "medium", from: nextFrom() }, move: { size: "close" }, beat: l.text.slice(0, 80) };
      key = `beat${U.i}`;
    } else if (U.fight) {
      // inside a fight (draft): the one who acts + the nearest dead, full size, a new angle per line
      const who = sid || "you";
      const wp = posAt(who, U.a) || P.get(who).pos;
      const gf = fightFocus.get(U.i);
      if (gf && gf.length) {
        // the generator's focus: who acts, who they hit, every dead body on the move — the camera turns with them (pan)
        shot = { frame: { on: gf, size: "full", from: fromInside(gf, U.a) }, follow: "pan" };
        key = `fl:${U.i}`;
      } else {
      const near = zombies.filter((z) => seenAt(z, U.a) && dist(posAt(z.id, U.a) || z.pos, wp) < 5).sort((a, b) => dist(posAt(a.id, U.a) || a.pos, wp) - dist(posAt(b.id, U.a) || b.pos, wp)).slice(0, 2).map((z) => z.id);
      shot = { frame: { on: [who, ...near], size: "full", from: nextFrom() }, follow: "pan" };
      key = `fl:${U.i}`;
      }
    } else if (u === 0 || (l.tags || []).includes("WIDE")) {
      shot = { frame: { on: visibleIds, size: "wide", from: 0, angle: "high" }, lens: "wide", follow: "still" };
      key = "wide";
    } else if (l.dialogue && P.get(l.speaker)) {
      const sp = l.speaker, to = speech.find((x) => x.line === l.id)?.to;
      if (to && P.get(to)) { shot = { frame: { ots: [to, sp], size: "medium" } }; key = `ots:${to}>${sp}`; }
      else { shot = { frame: { on: sp, size: "medium", from: nextFrom() } }; key = `med:${sp}`; }
    } else if (sid) {
      const moving = tr.get(sid).segs.some((x) => x.to && x.t0 >= l.a - 0.3 && x.t0 < l.b);
      shot = { frame: { on: sid, size: "full", from: nextFrom() }, follow: moving ? "pan" : "still" };
      key = `full:${sid}`;
    } else {
      const ids = focusOf(l);
      if (ids.length) { shot = { frame: { on: ids, size: ids.length > 3 ? "wide" : "full", from: nextFrom() }, follow: "still" }; key = `focus:${ids.join(",")}`; }
      else { shot = { frame: { on: "you", size: "full", from: nextFrom() }, follow: "still" }; key = "full:you"; }
    }
    const subjects = [].concat(shot.frame.on || shot.frame.ots || shot.frame.two || []);
    const isMemoryLine = (l.tags || []).includes("MEMORY");
    if (isMemoryLine) { shot.look = "memory"; key = `mem:${key}`; }
    const prev = shotsCam[shotsCam.length - 1];
    const short = U.b - U.a < 2.2 && !accentLines.has(U.i);
    if (prev && (key === lastKey || (short && !prev.beat && Boolean(prev.look === "memory") === isMemoryLine))) { prev.t1 = U.b; continue; }
    shotsCam.push({ t0: U.a, t1: U.b, ...shot, subjects });
    lastKey = key;
  }
  // cover the whole stage: first shot from 0, each shot until the next, the last to the end
  shotsCam.forEach((s, k) => { s.t0 = k === 0 ? 0 : shotsCam[k - 1].t1; s.t1 = k === shotsCam.length - 1 ? D : shotsCam[k + 1].t0; });
  for (let k = shotsCam.length - 1; k > 0; k--) if (shotsCam[k].t1 - shotsCam[k].t0 < 0.9) { shotsCam[k - 1].t1 = shotsCam[k].t1; shotsCam.splice(k, 1); }
  // doors the story plays on stay in every picture (round-3 review: a cutaway took the gym doors out with their wall)
  const doorIds = set.world.prefabs.filter((x) => /^(gym_double_doors|roller_shutter)$/.test(x.type)).map((x) => x.id);
  const camShots = shotsCam.map(({ subjects, ...s }) => ({ ...s, t0: r3(s.t0), t1: r3(s.t1), cut: { room: roomsOf(subjects, s.t0, s.t1), ...(doorIds.length ? { keep: doorIds } : {}) }, subjects }));
  const accentS = camShots.filter((s) => s.move || s.beat).reduce((a, s) => a + s.t1 - s.t0, 0);

  // --- % SHOW motion graphics & live 3D screens ---
  const showOut = compileShowForScene({ scene, L, front, entry, placeName, set, people, at, fortify, camShots });
  const compiledShows = showOut.shows || [];
  for (const sh of compiledShows) {
    stage.todo.push({
      kind: "show", t0: sh.t0, t1: sh.t1, mode: sh.mode, draft: true, what: sh.title,
      brief: `Compiled into scene.overlays.shows (${sh.mode}, layout ${sh.layout}). Tune JSON or set done_by to lock.`,
    });
  }
  for (const u of showOut.unresolved || []) {
    stage.todo.push({ kind: "show", t0: u.t0, t1: u.t1, what: u.what, brief: u.why });
    gap(stage, { kind: "other", what: `% SHOW "${u.what}": ${u.why}`, at: stage.id });
  }

  // --- cast.json ---
  const actorsCast = {};
  const missedLook = [];
  for (const p of people) {
    const lk = castFromLook(p.id, p.look, { female: p.female, protagonist: p.protagonist, zombie: p.zombie });
    if (lk.missed.length) missedLook.push(`${p.id}: ${lk.missed.join(", ")}`);
    const c = { ...lk.keys, ...(p.zombie ? { zombie: true, expr: "dead_snarl" } : { expr: p.id === "you" ? "focused" : "grim" }) };
    if (p.zombie) delete c.helmet;
    const h = p.hands || {};
    const items = [];
    if (h.holster === "pistol") c.pistol = true; // on the belt: drawn on the first shot (holsterUntil)
    for (const [hand, itemId] of [["R", h.R], ["L", h.L]]) {
      if (!itemId) continue;
      if (itemId === "pistol") { c.pistol = true; continue; }
      // a hand weapon the fight generator strikes with: the engine's melee weapon (blow family, reach, hit-stop)
      if (p.fightMelee && itemId === p.fightMelee.item) { c.melee = p.fightMelee.melee; continue; }
      if (itemId === "riot_shield") { c.shield = true; gap(stage, { kind: "move", what: `${p.id}: riot shield on the motion-core clips hangs flat from the fist (no shield-carry upper clip yet)` }); continue; }
      const pr = props.find((x) => x.id === itemId);
      items.push({ id: itemId, hand, ...(pr?.params ? { params: pr.params } : {}) });
    }
    if (items.length) c.items = items;
    actorsCast[p.id] = c;
  }
  for (const m of missedLook) gap(stage, { kind: "item", what: `look words with no rig item — ${m}` });

  // --- scene.json ---
  const actors = {};
  for (const p of people) {
    const t = tr.get(p.id);
    const segs = t.segs.sort((a, b) => a.t0 - b.t0);
    const upper = t.upper.sort((a, b) => a.t0 - b.t0).filter((s, k, arr) => !(k > 0 && arr[k - 1].clip === s.clip && s.clip === null));
    const a = { motion: { start: { pos: p.pos, yaw: p.yaw }, segs, ...(upper.length ? { upper } : {}), ...(t.look.length ? { look: t.look } : {}), ...(t.aim.length ? { aim: t.aim } : {}) } };
    const blink = { kind: "blink_or", expr: actorsCast[p.id].expr, blinkSeed: 1 + (people.indexOf(p) % 9) };
    a.exprTracks = p.zombie ? [{ t0: 0, t1: D, expr: "dead_snarl" }] : splitExpr(t.expr, D, blink);
    if (p.id === "you" || /pistol/.test(`${p.hands?.R} ${p.hands?.holster}`)) {
      const armedScene = zombies.length > 0;
      a.holsterUntil = !armedScene ? 9999 : (p.drawAt != null ? r3(p.drawAt) : 0);
    }
    actors[p.id] = a;
  }
  // the fight agent's actor list: where each one stands when the window opens and when it closes
  for (const t of stage.todo) if (t.kind === "fight") for (const a of t.actors) { a.pos = posAt(a.id, t.t0 - 0.01)?.map(r3) || a.pos; a.pos_end = posAt(a.id, t.t1)?.map(r3) || null; }
  const ruleCards = [
    ...(scene.cards || []).filter((c) => c.card?.type === "rule").map((c) => ({
      id: c.id, n: c.card.n, text: c.card.text, label: c.card.label,
      t: r3(c.t0 - scene.start), end: r3(c.t1 - scene.start),
    })),
    ...L.filter((l) => (l.tags || []).includes("RULE")).map((l) => ({
      id: l.id, text: l.text, kind: "rule", t: r3(l.a), end: r3(l.b),
    })),
  ];
  const dayCards = scene.bar.day_card ? [{
    day: scene.bar.day, t: 0, end: r3(scene.bar.day_card),
    ...(scene.bar.day_card_earlier ? { earlier: scene.bar.day_card_earlier } : {}),
  }] : [];
  const barT = scene.bar.day_card ? r3(scene.bar.day_card + 0.1) : 0.4;
  const situationBars = scene.bar.hide ? [] : [{ t: barT, end: Math.min(D - 0.2, barT + 5.4), label: scene.bar.text }];
  const ambSpec = resolveStageAmbience({ world: set.world, scene: { title: `${placeName} · ${scene.bar.text}`, audio: { narration: "narration.wav" }, actors, crowds, todo: stage.todo } });
  const musicCues = planSceneMusicCues({ lines: L, fights, duration: D, sceneStart: stage.start });

  const scenePlay = {
    title: `${placeName} · ${scene.bar.text}`,
    compiled: { by: "pipeline/h3/compile-scene.mjs", episode: ep.episode_id, scene: scene.n, from: stage.start, lines: L.map((l) => l.id) },
    duration: D,
    primaryShooter: "you",
    capsuleRadius: 0.21,
    ...(scene.bar.memory ? { look: "memory" } : {}),
    audio: { narration: "narration.wav" },
    ...(ambSpec ? { ambience: { id: ambSpec.id, ...(ambSpec.secondary ? { secondary: ambSpec.secondary } : {}), space: ambSpec.space, reason: ambSpec.reason } } : {}),
    ...(musicCues.length ? { music_cues: musicCues } : {}),
    overlays: {
      situationBars,
      ...(dayCards.length ? { dayCards } : {}),
      ...(ruleCards.length ? { ruleCards } : {}),
      ...(compiledShows.length ? { shows: compiledShows } : {}),
    },
    camera: { fov: 50, accentMax: 0.15, shots: camShots },
    actors,
    ...(shots.length ? { shots } : {}),
    ...(contacts.length ? { contacts } : {}),
    ...(speech.length ? { speech } : {}),
    ...(crowds.length ? { crowds } : {}),
    todo: stage.todo,
  };

  // the camera gate on the compiled cameras: a wall it names (camera inside it / a subject behind it) is taken out of that
  // shot (cut.hide — the invisible cutaway); up to 3 rounds, what is left is reported
  const castFile = { rig: "d", actors: actorsCast };
  for (let round = 0; round < 3; round++) {
    const g = await camGate({ world: set.world, cast: castFile, scene: scenePlay });
    const errs = (g.errors || []).filter((e) => /CAM_IN_WALL|CAM_BLOCKED/.test(e));
    if (!errs.length) break;
    let fixed = 0;
    for (const e of errs) {
      const m = e.match(/camera shot (\d+) .*?(?:inside|behind) ([A-Za-z0-9_]+)/);
      if (!m) continue;
      const sh = scenePlay.camera.shots[Number(m[1])];
      if (!sh) continue;
      sh.cut ||= {};
      sh.cut.hide ||= [];
      if (!sh.cut.hide.includes(m[2])) { sh.cut.hide.push(m[2]); fixed++; }
    }
    if (!fixed) break;
  }
  {
    const g = await camGate({ world: set.world, cast: castFile, scene: scenePlay });
    for (const e of g.errors || []) gap(stage, { kind: "other", what: `camera gate after the compiler's fixes: ${e}` });
    stage.cam_errors = (g.errors || []).length;
    // hero set: the place's near detail (canon pool, saved) drawn where this scene's cameras look (docs/h3-hero-sets.md)
    if (!args["no-dressing"]) {
      const views = (g.report || []).flatMap((r) => r.views || []);
      const avoid = [];
      for (const m of set.marks.values()) if (m?.stand) avoid.push([m.stand[0], m.stand[1], 0.6]);
      for (const a of Object.values(scenePlay.actors || {})) {
        const st = a?.motion?.start?.pos;
        if (st) avoid.push([st[0], st[1], 0.6]);
        for (const sg of a?.motion?.segs || []) if (Array.isArray(sg.to)) avoid.push([sg.to[0], sg.to[1], 0.6]);
      }
      const pk = placeKey(placeName).replace(/[^a-z0-9]+/gi, "_").toLowerCase();
      const siteId = entry?.site || null;
      const canon = siteId && /^H3-E0\d\d$/.test(String(ep.episode_id)) && !args["sets-local"];
      const file = canon ? path.join(ROOT_DIR, "channel", "atlas", "sets", siteId, `${pk}.json`) : path.join(OUT, "sets", `${siteId || "place"}__${pk}.json`);
      const stateFile = path.join(OUT, "sets", `${siteId || "place"}__${pk}.state.json`);
      const dr = dressStage({ world: set.world, views, avoid, file, stateFile, seed: hash32(`${siteId || ep.episode_id}:${pk}`) });
      stage.dressing = { ...dr, file: path.relative(ROOT_DIR, file).replace(/\\/g, "/") };
    }
  }
  ensureDir(path.join(dir, "audio"));
  writeJson(path.join(dir, "world.json"), set.world);
  writeJson(path.join(dir, "cast.json"), { rig: "d", actors: actorsCast });
  writeJson(path.join(dir, "scene.json"), scenePlay);
  cutAudio(NARR, scene.start, D, path.join(dir, "audio", "narration.wav"));

  const stubS = stage.todo.filter((t) => t.kind === "fight").reduce((s, t) => s + (t.t1 - t.t0), 0);
  const showS = compiledShows.reduce((s, x) => s + (x.t1 - x.t0), 0);
  const crowdN = crowds.reduce((s, c) => s + (c.count || 0), 0);
  Object.assign(stage, { duration: D, people: people.length, ...(crowdN ? { crowd: crowdN } : {}), shots: camShots.length, accent_share: r3(accentS / D), fight_s: r3(stubS), show: compiledShows.length, show_stubs: (showOut.unresolved || []).length, show_s: r3(showS), speech: speech.length, ambience: ambSpec?.id || null, music_cues: musicCues.length });
  console.log(`  ${id}: ${D.toFixed(1)} s · ${people.length} people${crowdN ? ` (+${crowdN} crowd)` : ""} · ${camShots.length} shots (accent ${(accentS / D * 100).toFixed(0)} %) · ${speech.length} spoken · ${compiledShows.length} show(s) · fight stub ${stubS.toFixed(1)} s · ${ambSpec?.id || "no-amb"} · ${musicCues.length} cue(s) · ${stage.gaps.length} gap(s)${stage.dressing?.pool ? ` · dressing ${stage.dressing.base}+${stage.dressing.near} of ${stage.dressing.pool} (${stage.dressing.reused ? "saved set" : "new set"})` : ""}`);
  return { stage, dir, duration: D };
}
function splitExpr(list, D, base) {
  const out = [];
  let t = 0;
  for (const e of list.sort((a, b) => a.t0 - b.t0)) {
    const a = Math.max(t, e.t0), b = Math.min(D, e.t1);
    if (b <= a) continue;
    if (a > t) out.push({ t0: r3(t), t1: r3(a), ...base });
    out.push({ t0: r3(a), t1: r3(b), expr: e.expr });
    t = b;
  }
  if (t < D) out.push({ t0: r3(t), t1: r3(D), ...base });
  return out;
}
function cutAudio(src, start, dur, out) {
  if (!fs.existsSync(src)) return false;
  const r = spawnSync("ffmpeg", ["-y", "-v", "error", "-ss", start.toFixed(3), "-t", dur.toFixed(3), "-i", src, "-ac", "1", "-ar", "48000", out], { encoding: "utf8" });
  if (r.status) console.warn(`  ! ffmpeg cut failed: ${r.stderr}`);
  return !r.status;
}

// ---------- run ----------
const visited = new Set();
console.log(`[S3] ${ep.episode_id}: ${chosen.length} scene(s) → ${OUT}`);
// hands of the day per character (provisional Đ4 `hands` / loadout words), and % STAGE "<item> right hand" for you
const results = [];
{
  const inParts = storyScenes.filter((s) => (!wantParts || wantParts.has(s.part)) && (s.lines.length || s.cards.length));
  for (const [k, s] of inParts.entries()) {
    const r = await compileStage(s, k, !chosen.includes(s));
    if (r) results.push(r);
  }
}
/** What each living person holds that day: Đ4 hands / loadout, then the scene's `% STAGE · <item> right hand` (for you). */
function withHands(list, day, stageHands) {
  for (const p of list) {
    if (p.zombie) continue;
    const h = handsFor(p.id, day);
    // `% STAGE · <item> right hand` wins for that scene (the loadout check already warned when it disagrees)
    for (const x of stageHands.filter((x) => (x.who || "you") === p.id)) {
      if (x.hand === "both") { h.R = x.item; h.L = null; h.both = true; } else h[x.hand] = x.item;
      if (h.holster && (h.R === h.holster || h.L === h.holster)) delete h.holster;
    }
    p.hands = h;
  }
  return list;
}

// ---------- sequel recap resolution (docs/series-sequel-h3.md) ----------
function resolveSequelRecap(recapSc, firstStoryResult) {
  const ser = seriesOf(ep);
  if (!recapSc || !ser) return null;
  const rLines = recapSc.lines || [];
  if (!rLines.length) return null;
  const openLine = rLines[0];
  const picLines = rLines.slice(1);
  const openStart = recapSc.start;
  const openEnd = picLines.length ? picLines[0].t0 : recapSc.end;
  const seriesOpen = {
    prev: ser.prev,
    start: 0,
    duration: r3(Math.max(2.6, openEnd - openStart)),
    typeAt: r3(Math.max(0.2, openLine.t0 - openStart)),
    tag: "PREVIOUSLY",
  };

  let prevStages = [];
  let prevDir = null;
  try {
    prevDir = episodeDir(ser.prev);
    const rep = readJson(path.join(prevDir, "h3", "compile_report.json"), null);
    const stDir = path.join(prevDir, "h3", "stages");
    if (rep?.stages?.length) {
      prevStages = rep.stages.map((s) => ({ ...s, dir: path.join(stDir, s.id) })).filter((s) => fs.existsSync(path.join(s.dir, "scene.json")));
    } else if (fs.existsSync(stDir)) {
      prevStages = fs.readdirSync(stDir)
        .filter((d) => fs.existsSync(path.join(stDir, d, "scene.json")))
        .sort()
        .map((id) => {
          const sc = readJson(path.join(stDir, id, "scene.json"));
          return { id, place: sc.title?.split("·")[0]?.trim() || id, bar: sc.title?.split("·").slice(1).join("·").trim() || "", duration: sc.duration, dir: path.join(stDir, id) };
        });
    }
  } catch {}

  const recapPlaces = [];
  const firstSite = firstStoryResult ? placeOfBar(front, firstStoryResult.stage.bar)?.site : null;
  const firstPlaceName = firstStoryResult?.stage?.place || "";

  if (!prevStages.length && picLines.length) {
    report.gaps.push({ kind: "place", what: `sequel recap (${ser.prev}): no compiled h3/stages/ found in ${ser.prev} — compile ${ser.prev} first to re-film [RECAP] lines`, first: "recap" });
  } else {
    picLines.forEach((rl, idx) => {
      const isLast = idx === picLines.length - 1;
      const lineWords = new Set(words(rl.text));
      let best = prevStages[Math.min(prevStages.length - 1, idx)];
      let bestScore = -1;
      for (const ps of prevStages) {
        let sc = 0;
        if (isLast && firstPlaceName && placeKey(ps.place) === placeKey(firstPlaceName)) sc += 20;
        if (isLast && firstSite && ps.bar && new RegExp(placeKey(firstPlaceName), "i").test(ps.bar)) sc += 10;
        const pWords = new Set([...words(ps.place), ...words(ps.bar)]);
        for (const w of lineWords) if (pWords.has(w)) sc += 2;
        if (sc > bestScore) { bestScore = sc; best = ps; }
      }
      const nextT = idx + 1 < picLines.length ? picLines[idx + 1].t0 : recapSc.end;
      const dur = r3(Math.max(1.3, nextT - rl.t0));
      const srcDur = Number(best.duration || 6);
      const winLen = Math.min(srcDur, dur);
      const cap = (best.bar || best.place || "").split("·").map((x) => x.trim()).filter((x) => x && !/^\d{1,2}:\d{2}$/.test(x)).join(" · ");
      recapPlaces.push({
        recap: true,
        id: `recap_${idx + 1}`,
        dir: best.dir,
        start: rl.t0,
        duration: dur,
        window: [0, r3(winLen)],
        ...(idx === 0 ? { hold: 0.25 } : {}),
        look: "recap",
        caption: cap || best.place?.toUpperCase() || "PREVIOUSLY",
        tag: "PREVIOUSLY",
        audio: ["foley", "sky", "ambience"],
        stage: { id: `recap_${idx + 1}`, part: 1, place: best.place, bar: cap, start: rl.t0, duration: dur },
      });
    });
  }
  return { openStart, seriesOpen, recapPlaces, firstSite };
}

// ---------- episode files: one per part, ≤ 12 places ----------
const byPart = new Map();
for (const r of results) { if (!byPart.has(r.stage.part)) byPart.set(r.stage.part, []); byPart.get(r.stage.part).push(r); }
const sequelRecap = (!wantParts || wantParts.has(1)) ? resolveSequelRecap(recapScene, (byPart.get(1) || [])[0]) : null;
if (sequelRecap && sequelRecap.recapPlaces.length && byPart.has(1)) {
  const p1 = byPart.get(1);
  if (p1[0]) p1[0].recapWipeFrom = sequelRecap.recapPlaces[sequelRecap.recapPlaces.length - 1].caption;
  byPart.set(1, [...sequelRecap.recapPlaces, ...p1]);
}

const episodes = [];
const partKeys = [...byPart.keys()].sort((a, b) => a - b);
const maxStoryPart = Math.max(...storyScenes.map((s) => s.part || 1), 1);

for (const part of partKeys) {
  const list = byPart.get(part);
  for (let c = 0; c * 12 < list.length; c++) {
    const chunk = list.slice(c * 12, c * 12 + 12);
    const isFirstP1Chunk = part === 1 && c === 0 && sequelRecap;
    const isLastChunk = part === maxStoryPart && (c + 1) * 12 >= list.length;
    const name = `p${String(part).padStart(2, "0")}${list.length > 12 ? String.fromCharCode(97 + c) : ""}`;
    const edir = path.join(OUT, name);
    ensureDir(path.join(edir, "audio"));
    const t0 = isFirstP1Chunk ? sequelRecap.openStart : chunk[0].stage.start;

    const places = chunk.map((r, k) => {
      if (r.recap) {
        return {
          id: r.id,
          dir: path.relative(edir, r.dir).replace(/\\/g, "/"),
          start: r3(r.start - t0),
          duration: r.duration,
          window: r.window,
          ...(r.hold ? { hold: r.hold } : {}),
          look: "recap",
          caption: r.caption,
          tag: r.tag,
          stripBar: true,
          audio: r.audio,
        };
      }
      return {
        id: r.stage.id,
        dir: path.relative(edir, r.dir).replace(/\\/g, "/"),
        start: r3(r.stage.start - t0),
        audio: ["fx", "foley", "sky", "ambience"],
        ...(r.recapWipeFrom ? { transition: "recap_wipe", recap: { caption: r.recapWipeFrom, tag: "PREVIOUSLY" } } : {}),
        ...(k > 0 && !r.recapWipeFrom && !chunk[k - 1]?.recap ? { fadeIn: 0.3 } : {}),
        ...(k < chunk.length - 1 && !chunk[k + 1]?.recap ? { fadeOut: 0.3 } : {}),
      };
    });

    const ov = {};
    if (isFirstP1Chunk) {
      ov.seriesOpen = {
        ...sequelRecap.seriesOpen,
        ...(sequelRecap.recapPlaces.length ? { divePlace: sequelRecap.recapPlaces[0].id } : {}),
      };
    }

    let dur = chunk[chunk.length - 1].stage.start + chunk[chunk.length - 1].duration - t0;
    if (isLastChunk && (scoreLines.length || closingLine)) {
      if (scoreLines.length) {
        const scEnd = fileClosedStart ?? tl.duration;
        ov.scorecard = {
          start: r3(scoreStart - t0),
          end: r3(scEnd - t0),
          duration: r3(scEnd - scoreStart),
          job: front.profession?.name || "",
          worldName: front.world?.name || "",
          scores: front.scores || null,
          ...(ep.roles?.text_scorecard ? { text_scorecard: true } : {}),
          lines: scoreLines.map((l) => ({ id: l.id, text: l.text, start: r3(l.start - t0), end: r3(l.end - t0) })),
        };
      }
      if (closingLine) {
        ov.fileclosed = {
          start: r3(fileClosedStart - t0),
          end: r3(tl.duration - t0),
          duration: r3(tl.duration - fileClosedStart),
          lineEnd: r3(closingLine.end - t0),
          job: front.profession?.name || "",
          worldName: front.world?.name || "",
          days: front.days || "",
          scores: front.scores || null,
        };
      }
      dur = r3(tl.duration - t0);
    }

    cutAudio(NARR, t0, dur, path.join(edir, "audio", "narration.wav"));
    const epPlacesForScore = chunk.map((r, k) => {
      const scPath = path.join(r.dir, "scene.json");
      const scJson = fs.existsSync(scPath) ? readJson(scPath, {}) : {};
      return {
        id: r.recap ? r.id : r.stage.id,
        start: places[k].start,
        duration: r.duration ?? scJson.duration ?? 0,
        look: r.recap ? "recap" : scJson.look || null,
        scene: scJson,
      };
    });
    const epMusicCues = planEpisodeMusicCues({ places: epPlacesForScore, overlays: ov, duration: dur });
    writeJson(path.join(edir, "h3_episode.json"), {
      title: `${front.title || ep.episode_id} · Part ${part}`,
      compiled: { from: r3(t0), by: "pipeline/h3/compile-scene.mjs" },
      audio: { narration: "narration.wav" },
      ...(epMusicCues.length ? { music_cues: epMusicCues } : {}),
      ...(Object.keys(ov).length ? { overlays: ov } : {}),
      places,
    });
    episodes.push({ name, dir: edir, from: r3(t0), duration: r3(dur), places: places.length });
  }
}

// ---------- report ----------
const stages = results.map((r) => r.stage);
const film = stages.reduce((s, x) => s + (x.duration || 0), 0);
const fightS = stages.reduce((s, x) => s + (x.fight_s || 0), 0);
report.stages = stages;
report.episodes = episodes;
report.totals = { stages: stages.length, film_s: r3(film), fight_stub_s: r3(fightS), auto_s: r3(film - fightS), auto_share: r3((film - fightS) / film), shows_compiled: stages.reduce((s, x) => s + (x.show || 0), 0), show_stubs: stages.reduce((s, x) => s + (x.show_stubs || 0), 0), gaps: report.gaps.length };
writeJson(path.join(OUT, "compile_report.json"), report);
writeJson(path.join(OUT, "gaps.json"), report.gaps);
const md = [
  `# S3 compile report · ${ep.episode_id}`, "",
  `${stages.length} stage(s), ${film.toFixed(1)} s of film: ${(film - fightS).toFixed(1)} s compiled (calm coverage, dialogue, walks, ${report.totals.shows_compiled} % SHOW graphic(s)), ${fightS.toFixed(1)} s in fight stubs (\`todo: fight\`${draftFights ? ", with a gun / blow draft" : ""}), ${report.totals.show_stubs} unresolved % SHOW stub(s).`, "",
  "| stage | place | s | people | shots | accent | spoken | fight stub | gaps |", "|---|---|---|---|---|---|---|---|---|",
  ...stages.map((s) => `| ${s.id}${s.kept ? ` (kept: ${s.kept})` : ""} | ${s.place} | ${s.duration?.toFixed(1)} | ${s.people} | ${s.shots} | ${s.kept ? "–" : `${((s.accent_share || 0) * 100).toFixed(0)} %`} | ${s.speech} | ${(s.fight_s || 0).toFixed(1)} s | ${s.kept ? "–" : s.gaps.length} |`),
  "", "## Hand work (todo)", "",
  ...stages.flatMap((s) => s.todo.map((t) => `- ${s.id} ${t.t0.toFixed(1)}–${t.t1.toFixed(1)} s · **${t.kind}**${t.done_by ? ` (done by ${t.done_by})` : ""} · ${t.kind === "fight" ? t.lines.map((l) => l.id).join(", ") : t.what}`)),
  "", "## Gaps (like Đ6 needs: make these before or while building)", "",
  ...report.gaps.map((g) => `- [${g.kind}] ${g.what}${g.first ? ` (${g.first})` : ""}`),
  "", "## What the layout reader assumed (Đ3 / Đ4 name spots, never metres — pipeline/h3/compile/layout.mjs)", "", ...ALIGN.map((a) => `- ${a}`), "",
  "## Next", "", ...episodes.map((e) => `- \`node pipeline/run.mjs build ${ep.episode_id}\` → ${path.relative(epDir, e.dir)} (${e.places} place(s), ${e.duration.toFixed(1)} s)`),
].join("\n");
fs.writeFileSync(path.join(OUT, "compile_report.md"), md + "\n");
console.log(`[S3] ${film.toFixed(1)} s compiled: ${(film - fightS).toFixed(1)} s auto, ${fightS.toFixed(1)} s fight stubs, ${report.gaps.length} gap(s) → ${path.join(OUT, "compile_report.md")}`);
for (const e of episodes) console.log(`[S3] episode file ${e.dir} (${e.places} place(s), ${e.duration.toFixed(1)} s)`);
