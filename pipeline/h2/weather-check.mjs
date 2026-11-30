// H2 — weather gate (2026-11-24, guide/weather.md): does the weather of each scene hold together?
//   node pipeline/h2/weather-check.mjs <ep dir> [--part N | --file h2/parts/pNN.json | --demo <file.json>] [--json out] [--report]
// Mounts every shot with `stage.weather` / `weather_carry` / a `whirlwind` / a hand-written `lightning` through the engine and flags:
//   JUMP     the weather changes between two shots of one scene (kind, or intensity / wind by more than a third) with no ramp from the
//            carried state at the start of the later shot, no time skip in its line and no `weather.change: "<reason>"`
//   INDOOR   rain / snow / hail / sand drawn over a plate that looks like an interior (plates.json prompt) but is not marked indoor
//            (plates_meta indoor / weather.indoor; give `window` boxes to see it through a window)
//   THUNDER  a hand-written `lightning` object: no thunder follows it — write the strike as `weather.strikes` (the thunder comes after its
//            distance, the flash lights the figures)
//   STILL    a strong wind (≥ 12 m/s) with nobody and nothing reacting: no exposed figure, no debris, no swaying plate region, nothing falling
//   PLATE    a wet / stormy / snowy / dusty / foggy state on a plate painted dry and sunny (plates.json prompt) — paint a matching light
//            variant (h2-light / plates.json `base`) or use a milder state
//   WARN     the engine's own notes (S._wxwarn: a whirlwind knocking a figure down inside its own steps, a broken field)
//   SWAY     (note, not a failure) wind ≥ 14 m/s on a plate whose prompt shows trees / grass / reeds but has no `sway` region measured
// Exit 1 on any failure. h2-merge runs it on the whole episode (h2/weather_check.json).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { readJson, writeJson, parseArgs } from "../lib/common.mjs";

const args = parseArgs();
const dir = path.resolve(args._[0] || ".");
const HERE = path.dirname(fileURLToPath(import.meta.url));
const { loadEngine } = await import(pathToFileURL(path.join(HERE, "engine-node.mjs")).href);
const { carryWeather } = await import(pathToFileURL(path.join(HERE, "carry.mjs")).href);
const E = loadEngine(dir);
const WX = E.H2Stage.WX;
if (!WX) { console.log("weather-check: this engine has no weather pass"); process.exit(0); }
const sp = path.join(dir, "shots.json"), plan = fs.existsSync(sp) ? readJson(sp) : { shots: [] };
const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
let shots;
if (args.demo) shots = JSON.parse(JSON.stringify(readJson(path.resolve(String(args.demo))).shots));
else if (args.file) shots = readJson(path.resolve(dir, String(args.file))).shots.map((s) => ({ ...byId[s.id], ...s }));
else if (args.part != null) {
  const f = path.join(dir, "h2", "parts", `p${String(args.part).padStart(2, "0")}.json`);
  shots = fs.existsSync(f) ? readJson(f).shots.map((s) => ({ ...byId[s.id], ...s })) : plan.shots.filter((s) => +s.story_part === +args.part);
} else shots = plan.shots;
shots = JSON.parse(JSON.stringify(shots.filter((s) => s && s.stage && s.stage.plate && s.stage.look !== "recap" && (!s.layout || s.layout === "full"))));
// the carried state, as h2-merge writes it (a part file / a demo is checked with its own carry)
for (const s of shots) if (s.stage.weather_carry && s.stage.weather_carry._auto) delete s.stage.weather_carry;
try { carryWeather(dir, { shots }, E, null); } catch (e) { /* a broken state shows as WARN below */ }
const platesJ = (() => { try { return readJson(path.join(dir, "h2", "plates.json")).plates || {}; } catch (e) { return {}; } })();
const promptOf = (id) => String((platesJ[id] && platesJ[id].prompt) || "").toLowerCase();
const metaOf = (id) => { try { return (readJson(path.join(dir, "h2", "plates_meta.json")) || {})[id] || {}; } catch (e) { return {}; } };
const TIME_SKIP = /^\W*(at (noon|dawn|dusk|sunset|sunrise|nightfall|midnight|first light|daybreak|\d)|later\b|much later|by (noon|dawn|dusk|nightfall|night|evening|morning|midday|afternoon|sunset|the time|then)|(an?|one|two|three|four|five|six|several|some|a few) (hours?|days?|nights?|weeks?|minutes?) (later|on|after)|(that|the next|next) (night|morning|evening|day|afternoon)|overnight|at first light|days? \d+)/i;
const INTERIOR = /\binterior\b|\binside (a|an|the)\b|\bcorridor\b|\batrium\b|\bcafe\b|\bkitchen\b|\bclassroom\b|\bstaff ?room\b|\blab\b|\bstoreroom\b|\bstore room\b|\bwarehouse interior\b|\bhallway\b|\bstairwell\b/;
const SUNNY = /\bsunny\b|\bbright sun|\bclear (blue )?sky|\bblue sky|\bsunlit\b|\bhot sun\b|\bcloudless\b/;
const WETOK = /rain|storm|overcast|grey sky|gray sky|drizzle|wet\b|puddle|downpour|thunder|black sky|dark clouds?|cloud/;
const SNOWOK = /snow|winter|frost|ice\b|icy|blizzard|sleet/;
const SANDOK = /dust|sand|haze|desert|dry wind/;
const FOGOK = /fog|mist|haze|murk|smog/;
const FLORA = /\btrees?\b|\boak\b|\bwillow\b|\bbirch\b|\bpines?\b|\bhedges?\b|\bgrass\b|\breeds?\b|\bbushes\b|\bshrubs?\b|\bcrops?\b|\bwheat\b|\bpalms?\b/;
const mmss = (t) => { const r = Math.max(0, t || 0); return `${Math.floor(r / 60)}:${(r % 60).toFixed(1).padStart(4, "0")}`; };
const issues = [], notes = [];
let n = 0, prev = null;
for (const s of shots) {
  const st = s.stage, hasW = st.weather != null && st.weather !== false, carried = !!st.weather_carry;
  const handLt = (st.objects || []).filter((o) => o && o.type === "lightning");
  const whirl = (st.objects || []).some((o) => o && o.type === "whirlwind");
  if (prev && prev.s.scene !== s.scene) prev = null;
  if (!hasW && !carried && !handLt.length && !whirl) continue;
  const dur = Math.max(0.3, (s.end ?? 0) - (s.start ?? 0) || 4);
  let S; try { S = E.mountShot(s, dur); } catch (e) { issues.push({ code: "WARN", shot: s.id, at: mmss(s.start), msg: `mount failed: ${e.message}` }); continue; }
  n++;
  const at = mmss(s.start), W = WX.state(S), m = WX.summary(S);
  for (const w of WX.warn(S)) issues.push({ code: "WARN", shot: s.id, at, msg: w });
  for (const o of handLt) { const near = W && WX.strikes(S).some((q) => Math.abs(q.t - (o.at ?? 0)) < 0.3); if (!near) issues.push({ code: "THUNDER", shot: s.id, at, msg: `a hand-written lightning at ${o.at ?? 0}s has no thunder after it → write it as stage.weather.strikes [{ t: ${o.at ?? 0}, to: [${(o.to || []).join(", ")}] }] (the thunder follows its distance, the flash lights the figures)` }); }
  if (!W) { prev = null; continue; }
  // JUMP: a shot of the scene with its own weather that differs from what the previous weather shot ended on
  if (hasW && prev && prev.m) {
    const c = W.c, P = prev.m, t0 = W.at(0), skip = TIME_SKIP.test(String(s.narration || s.clause || "")), why = c.change;
    const dk = P.kind !== m.kind && !(["rain", "drizzle", "storm"].includes(P.kind) && ["rain", "drizzle", "storm"].includes(m.kind) && Array.isArray(c.ramp));
    const di = Math.abs(t0.i - P.intensity) > Math.max(0.12, P.intensity / 3), dw = Math.abs(W.w0 * W.lvlW(0) - P.windEnd) > Math.max(3, P.windEnd / 3);
    if (!skip && !why && (dk || di || dw)) issues.push({ code: "JUMP", shot: s.id, at, msg: `the weather jumps at the cut from ${prev.s.id}: ${P.kind} i ${P.intensity} wind ${P.windEnd} m/s → ${m.kind} i ${t0.i.toFixed(2)} wind ${(W.w0 * W.lvlW(0)).toFixed(1)} m/s — start with a ramp from the carried state (ramp: [[0, ${P.intensity && W.i0 ? (P.intensity / W.i0).toFixed(2) : 0}], [2, 1]]), drop the shot's own weather (it carries), or say why (weather.change)` });
  }
  // INDOOR: rain on a plate that looks like an interior and is not marked indoor
  const pm = metaOf(st.plate), pr = promptOf(st.plate);
  if (W.p && !W.indoor && INTERIOR.test(pr) && !/\b(exterior|outside view|outdoor)\b/.test(pr)) issues.push({ code: "INDOOR", shot: s.id, at, msg: `${m.kind} is drawn over "${st.plate}", which looks like an interior — mark it (plates_meta.${st.plate}.indoor: true or weather.indoor) and give window boxes (weather.window) to show it through the glass` });
  // PLATE: a stormy / snowy / dusty state on a sunny dry plate
  if (W.kind !== "clear" && pr && SUNNY.test(pr)) {
    const ok = W.p === "snow" ? SNOWOK.test(pr) : W.p === "sand" ? SANDOK.test(pr) : W.kind === "fog" ? FOGOK.test(pr) : WETOK.test(pr);
    if (!ok) issues.push({ code: "PLATE", shot: s.id, at, msg: `${m.kind} on "${st.plate}", painted ${(pr.match(SUNNY) || ["sunny"])[0]} and dry — paint a matching light variant (node pipeline/run.mjs h2-light, plates.json \`base\`: "${st.plate}") or use a milder state` });
  }
  // STILL: a strong wind and nothing reacting
  let wMax = 0; for (let t = 0; t <= dur; t += 0.25) wMax = Math.max(wMax, W.at(t).w);
  if (wMax >= 12 && !W.indoor) {
    const fig = S.list.some((A) => A._wxS) || (S.crowds || []).some((c) => c.C._wx && c.m.length);
    if (!fig && !m.debris && !m.sway && !W.p && !whirl) issues.push({ code: "STILL", shot: s.id, at, msg: `a ${wMax.toFixed(0)} m/s wind and nothing in the frame reacts (no figure out in it, no debris, no swaying plate region) — add debris (weather.debris), measure the plate's trees / grass (plates_meta.${st.plate}.sway) or drop the wind` });
    if (wMax >= 14 && !m.sway && FLORA.test(pr)) notes.push({ code: "SWAY", shot: s.id, at, msg: `${wMax.toFixed(0)} m/s on "${st.plate}" (its prompt shows ${(pr.match(FLORA) || [""])[0]}) with no sway region — measure them once into plates_meta.${st.plate}.sway so the painted trees / grass move` });
  }
  prev = { s, m };
}
const rows = args.report ? issues.concat(notes) : issues;
for (const i of rows) console.log(`${i.code.padEnd(8)} ${i.shot} (${i.at}) ${i.msg}`);
const sum = !n ? "weather-check: no weather" : issues.length ? `weather-check: ${issues.length} problem(s) in ${n} weather shot(s) (${[...new Set(issues.map((i) => i.code))].join(" / ")})${notes.length ? ` · ${notes.length} note(s)` : ""}` : `weather-check: clean (${n} weather shot(s)${notes.length ? `, ${notes.length} SWAY note(s)` : ""})`;
console.log(sum);
if (args.json) writeJson(path.resolve(String(args.json)), { summary: sum, issues, notes });
process.exit(issues.length && !args.report ? 1 : 0);
