#!/usr/bin/env node
// H2 — Pre-render QA Gate (2026-11-30 P0).
// Summarizes every h2/*_check.json + build_report.json before burning GPU render time:
//   - Tier 1 (BLOCK): high-confidence mechanical / visual defects (text crop, skate/flip/slow, pose pop, seat pop,
//     mid-frame pop-in/vanish, missing assets, dark unlit contact, broken locks/restraints/fire/boat/injury, armed
//     ally idle, crashed gate). Must be fixed, or explicitly waived ONE SHOT AT A TIME (`--waive gate:code:shot_id
//     --reason "..."`; wildcards `*` and `--waive-gate` are forbidden for BLOCK codes; `CRASH` is unwaivable).
//   - Tier 2 (REVIEW): heuristic / context-sensitive checks (cross-check, push-check, threat-check, fight-read RUSH,
//     action-detail non-ARMED, fight-tempo/level/variety, tired-check, stealth, weather, framing).
//     Must be fixed OR acknowledged with a recorded reason in h2/qa_waivers.json (per shot, code, or gate).
//   - Freshness: stale reports (any report older than shots.json, `--no-gates`, or plan/plates_meta/fg/cast/engine
//     changed since last `h2-merge`) ALWAYS block render (`ok: false`).
//   - Waivers bind to each shot's hash (stage + duration + plate meta/fg) so editing a shot or re-measuring its plate
//     expires its waiver. Engine / cast changes do NOT expire waivers (the engine is rebundled almost daily): they make
//     the reports stale instead, so h2-merge must re-run the gates, which re-report anything still wrong.
//   - Enforcement in render.mjs / render-chunks.mjs / render-patch.mjs is opt-in via `cast.json` `gate: 1` (written by
//     h2-init for new episodes) or `--gate`, so already-rendered legacy episodes remain patchable.
//   - INFO: soft advisories (SWAY, SLOWBLOW, NOBREATH, framing openers, uniform ext warnings, dropped loop cues).
//
// Usage:
//   node pipeline/h2/h2-gate.mjs <EP | dir> [--json] [--verbose]
//   node pipeline/h2/h2-gate.mjs <EP | dir> --waive <gate>:<code|*>:<shot|*> --reason "<why>"
//   node pipeline/h2/h2-gate.mjs <EP | dir> --waive-gate <gate> --reason "<why>"
//   node pipeline/h2/h2-gate.mjs <EP | dir> --clear-waivers
// Exit 0 when clean (fresh reports, all blockers & review items resolved or waived), exit 3 otherwise.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { CHANNEL_DIR, episodeDir, readJson, writeJson, parseArgs, log } from "../lib/common.mjs";
import { loadPlatesMeta } from "./data.mjs";

// Tier 1 (reliable, near-zero false-positive codes) — map of gate -> Set of codes ("*" = all codes of that gate)
const BLOCK_CODES = {
  build: new Set(["MISSING", "FAIL", "FOLEY", "STACK", "CLIP"]), // STACK / CLIP (2026-11-30, H2-E040 32:09): stacked SFX cues, a segment stem past 0 dBFS
  "ext-check": new Set(["EXT_BAD"]),
  "text-fit": new Set(["CROP", "LATE", "SQUEEZE"]),
  "pose-pops": new Set(["POSEPOP", "ERR"]),
  "fight-read": new Set(["SKATE", "FLIP", "OVERLAP", "FIRE", "JITTER", "SLOW"]),
  "board-check": new Set(["SEATPOP", "TWIN", "SEAT", "NODOOR", "MOVING", "WARN"]),
  "boat-check": new Set(["OFFBOARD", "LAND"]),
  "saddle-check": new Set(["REACH", "BORE", "MISS", "M52"]), // saddle combat (motion 52): a blow / round from a two-wheeler's seat that does not land
  "dark-check": new Set(["NOLIGHT", "UNSEEN", "HERO", "PLATE"]),
  "bound-check": new Set(["PROP", "CHAIN", "BLOW", "ERROR"]),
  "lock-check": new Set(["OPEN", "STATE", "THRU"]),
  "fire-check": new Set(["LIGHT_NOSRC", "LIT_NOSTEP", "STATE"]),
  "injury-check": new Set(["SIDE", "RUN", "TWOHAND", "KICK", "POP"]),
  "action-detail": new Set(["ARMED"]),
  "pop-check": new Set(["POPIN", "VANISH"]),
};

// Soft info codes (never block, shown in summary only)
const INFO_CODES = {
  build: new Set(["LOOP_DROP", "ANOMALY"]),
  "ext-check": new Set(["EXT_WARN"]),
  "weather-check": new Set(["SWAY"]),
  "fight-tempo": new Set(["SLOWBLOW"]),
  "tired-check": new Set(["NOBREATH"]),
  framing: new Set(["OPENER", "CLOSERUN"]),
  "text-fit": new Set(["SMALL", "PUSH"]), // engine pass G: proposals — a ready `loupe` line for writing too small to read / a camera pushed past ×2.5 on it
};

function tierOf(gate, code) {
  if (code === "CRASH") return "block";
  if (INFO_CODES[gate]?.has(code)) return "info";
  if (BLOCK_CODES[gate]?.has("*") || BLOCK_CODES[gate]?.has(code)) return "block";
  return "review";
}

const fmtMmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
function fmtVt(x) {
  if (typeof x.vt === "number" && Number.isFinite(x.vt)) return fmtMmss(x.vt);
  if (typeof x.vt === "string" && x.vt) return x.vt;
  if (typeof x.t === "number" && Number.isFinite(x.t)) return fmtMmss(x.t);
  return "";
}

function normArray(gate, data) {
  const arr = Array.isArray(data) ? data : [];
  return arr.map((x) => ({
    gate,
    code: String(x.code || x.k || x.kind || "ISSUE").toUpperCase(),
    id: String(x.id || x.shot || "-"),
    vt: fmtVt(x),
    msg: String(x.msg || x.why || JSON.stringify(x).slice(0, 120)),
  }));
}

function loadGateItems(dir) {
  const h2 = path.join(dir, "h2");
  const j = (f) => path.join(h2, f);
  const items = [];
  const presentReports = [];
  const reportMtimes = [];

  const track = (f) => {
    const p = j(f);
    if (!fs.existsSync(p)) return false;
    presentReports.push(f);
    reportMtimes.push([f, fs.statSync(p).mtimeMs]);
    return true;
  };

  // Array-shaped standard gates
  const ARRAY_GATES = [
    ["threat-check", "threat_check.json"],
    ["fight-read", "fight_read.json"],
    ["pose-pops", "pose_pops.json"],
    ["injury-check", "injury_check.json"],
    ["cross-check", "cross_check.json"],
    ["push-check", "push_check.json"],
    ["stealth-check", "stealth_check.json"],
    ["dark-check", "dark_check.json"],
    ["boat-check", "boat_check.json"],
    ["board-check", "board_check.json"],
    ["saddle-check", "saddle_check.json"],
    ["text-fit", "text_fit.json"],
    ["bound-check", "bound_check.json"],
    ["pop-check", "pop_check.json"],
  ];
  for (const [gate, file] of ARRAY_GATES) {
    if (!track(file)) continue;
    try { items.push(...normArray(gate, readJson(j(file), []))); } catch {}
  }

  // Object-shaped gates
  if (track("weather_check.json")) {
    const d = readJson(j("weather_check.json"), {});
    for (const x of d.issues || []) items.push({ gate: "weather-check", code: String(x.code || x.k || "WARN").toUpperCase(), id: String(x.id || "-"), vt: x.vt || "", msg: String(x.msg || "") });
    for (const x of d.notes || []) items.push({ gate: "weather-check", code: String(x.code || "SWAY").toUpperCase(), id: String(x.id || "-"), vt: x.vt || "", msg: String(x.msg || "") });
  }
  if (track("lock_check.json")) {
    const d = readJson(j("lock_check.json"), {});
    items.push(...normArray("lock-check", d.issues || []));
  }
  if (track("fire_check.json")) {
    const d = readJson(j("fire_check.json"), {});
    items.push(...normArray("fire-check", d.issues || []));
  }
  if (track("action_detail.json")) {
    const d = readJson(j("action_detail.json"), {});
    items.push(...normArray("action-detail", d.problems || []));
  }
  if (track("fight_tempo.json")) {
    const arr = readJson(j("fight_tempo.json"), []);
    for (const r of Array.isArray(arr) ? arr : []) {
      for (const x of r.issues || []) {
        items.push({ gate: "fight-tempo", code: String(x.k || x.code || "ISSUE").toUpperCase(), id: String(r.id || "-"), vt: r.vt || "", msg: String(x.msg || "") });
      }
    }
  }
  if (track("fight_level.json")) {
    const arr = readJson(j("fight_level.json"), []);
    for (const r of Array.isArray(arr) ? arr : []) {
      for (const x of r.issues || []) {
        items.push({ gate: "fight-level", code: String(x.k || x.code || "ISSUE").toUpperCase(), id: String(r.id || "-"), vt: r.vt || "", msg: String(x.msg || "") });
      }
    }
  }
  if (track("fight_variety.json")) {
    const d = readJson(j("fight_variety.json"), {});
    for (const f of d.fails || []) {
      const m = /^([A-Z]+)(?::|\s)\s*(.*)$/.exec(String(f));
      items.push({ gate: "fight-variety", code: m ? m[1] : "VARIETY", id: "-", vt: "", msg: m ? m[2] : String(f) });
    }
  }
  if (track("tired_check.json")) {
    const d = readJson(j("tired_check.json"), {});
    for (const x of d.issues || []) {
      items.push({ gate: "tired-check", code: String(x.kind || x.code || "TIRED").toUpperCase(), id: String(x.shot || x.id || "-"), vt: x.at || "", msg: String(x.msg || "") });
    }
  }
  if (track("framing_check.json")) {
    const d = readJson(j("framing_check.json"), {});
    if (d.closeShare > 0.12) items.push({ gate: "framing", code: "CLOSE_BUDGET", id: "-", vt: "", msg: `close shots ${Math.round(d.closeShare * 100)} % (> 12 % budget)` });
    for (const x of d.composition || []) items.push({ gate: "framing", code: "COMPO", id: String(x.id || "-"), vt: "", msg: String(x.msg || "") });
    for (const x of d.openers || []) items.push({ gate: "framing", code: "OPENER", id: String(x.id || "-"), vt: "", msg: `new place opened at ${Math.round((x.h || 0) * 100)} % (> 25 %)` });
    for (const x of d.closeRuns || []) items.push({ gate: "framing", code: "CLOSERUN", id: String(x.id || "-"), vt: "", msg: "two close shots in a row" });
  }
  if (track("ext_check.json")) {
    const d = readJson(j("ext_check.json"), {});
    for (const x of d.bad || []) items.push({ gate: "ext-check", code: "EXT_BAD", id: String(x.id || "-"), vt: "", msg: String(x.msg || "") });
    for (const x of d.warn || []) items.push({ gate: "ext-check", code: "EXT_WARN", id: String(x.id || "-"), vt: "", msg: String(x.msg || "") });
  }

  // Gate crash records written by merge.mjs when a gate throws or fails to emit valid JSON
  let crashCount = 0;
  const crashPath = j("gate_crashes.json");
  if (fs.existsSync(crashPath)) {
    try {
      const crashes = readJson(crashPath, []);
      for (const c of Array.isArray(crashes) ? crashes : []) {
        crashCount++;
        items.push({
          gate: String(c.gate || "gate"),
          code: "CRASH",
          id: "-",
          vt: "",
          msg: String(c.msg || "gate crashed during h2-merge"),
        });
      }
    } catch (e) {
      crashCount++;
      items.push({ gate: "merge", code: "CRASH", id: "-", vt: "", msg: `invalid gate_crashes.json: ${e.message}` });
    }
  }

  // build_report.json anomalies
  const brPath = path.join(dir, "build_report.json");
  if (fs.existsSync(brPath)) {
    const br = readJson(brPath, {});
    for (const a of br.anomalies || []) {
      const s = String(a);
      let code = "ANOMALY";
      if (/^missing (image|h2 plate|h2 insert|diagram art)/i.test(s)) code = "MISSING";
      else if (/^sfx stacked:/.test(s)) code = "STACK";
      else if (/^premix: seg\d+_fx peaks/.test(s)) code = "CLIP";
      else if (/failed/i.test(s)) code = "FAIL";
      else if (/^foley:.*(stale|missing)/i.test(s)) code = "FOLEY";
      else if (/^loop ".+" cued again/i.test(s)) code = "LOOP_DROP";
      items.push({ gate: "build", code, id: "-", vt: "", msg: s });
    }
  }

  // Freshness check vs shots.json: compare EVERY present report (oldest first) + h2/gates_meta.json
  const shotsPath = path.join(dir, "shots.json");
  const shotsMs = fs.existsSync(shotsPath) ? fs.statSync(shotsPath).mtimeMs : 0;
  const staleReports = shotsMs
    ? reportMtimes.filter(([, mt]) => mt < shotsMs - 1000).sort((a, b) => a[1] - b[1]).map(([f]) => f)
    : [];
  const gatesMeta = fs.existsSync(j("gates_meta.json")) ? readJson(j("gates_meta.json"), null) : null;
  const hasGateReports = presentReports.some((f) => f !== "ext_check.json") || crashCount > 0;

  return { items, presentReports, hasGateReports, staleReports, gatesMeta };
}

function canon(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
  const keys = Object.keys(v).sort();
  return "{" + keys.map((k) => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}";
}
const sha12 = (s) => crypto.createHash("sha256").update(s).digest("hex").slice(0, 12);

let _engineHashCache = null;
function currentEngineHash() {
  const files = [path.join(CHANNEL_DIR, "h2", "rig.js"), path.join(CHANNEL_DIR, "h2", "stage.js")];
  const statKey = files.map((f) => {
    try { const st = fs.statSync(f); return `${st.size}:${Math.floor(st.mtimeMs)}`; } catch { return "0:0"; }
  }).join("|");
  if (_engineHashCache && _engineHashCache.key === statKey) return _engineHashCache.hash;
  const h = crypto.createHash("sha256");
  for (const f of files) {
    try { h.update(fs.readFileSync(f)); } catch {}
    h.update("\0");
  }
  const hash = h.digest("hex").slice(0, 12);
  _engineHashCache = { key: statKey, hash };
  return hash;
}

/** Two kinds of hash (2026-11-30 review fix):
 *  - shotHashes (waivers): stage + layout + duration + the shot's plate meta/fg — what decides whether an inspected issue is
 *    still the same issue. Engine and cast are left out on purpose: the engine is rebundled almost daily, and a waiver that
 *    expired on every rebundle would have to be re-entered one shot at a time (BLOCK codes allow no wildcard).
 *  - waiverPlanHash (plan-level waivers, id "-"): the shot hashes only, same reasoning.
 *  - planHash (staleness, h2/gates_meta.json): shot hashes + cast + engine — any of these changing since the last h2-merge
 *    means the gate reports may be out of date, so h2-gate blocks until h2-merge re-runs the gates; the re-run then
 *    re-reports whatever is still wrong, and unchanged shots keep their waivers. */
export function computeShotHashes(dir) {
  const plan = readJson(path.join(dir, "shots.json"), { shots: [] });
  const castRaw = readJson(path.join(dir, "h2", "cast.json"), null);
  let castForHash = null;
  if (castRaw && typeof castRaw === "object") {
    const { gate: _ignoredGateFlag, ...rest } = castRaw;
    castForHash = rest;
  }
  const castHash = sha12(canon(castForHash));
  const engineHash = currentEngineHash();
  let platesMeta = {};
  try { platesMeta = loadPlatesMeta(dir); } catch {}
  const plateHashCache = new Map();
  const plateHashOf = (p) => {
    if (!p) return null;
    if (!plateHashCache.has(p)) {
      const { depth: _derivedDepth, ...pm } = platesMeta[p] || {}; // depth.json is derived (plate-depth.mjs runs after merge.mjs), never a hand measurement
      plateHashCache.set(p, sha12(canon(platesMeta[p] ? pm : null)));
    }
    return plateHashCache.get(p);
  };

  const shotHashes = new Map();
  for (const s of plan.shots || []) {
    if (!s || !s.id) continue;
    const durCs = Math.round(((s.end ?? 0) - (s.start ?? 0)) * 100);
    const pHash = plateHashOf(s.stage?.plate);
    shotHashes.set(s.id, sha12(canon({ stage: s.stage ?? null, layout: s.layout ?? null, dur: durCs, plate: pHash })));
  }
  const shotLines = [...shotHashes.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `${k}:${v}`);
  const waiverPlanHash = sha12(shotLines.join("\n"));
  const planHash = sha12([`cast:${castHash}`, `engine:${engineHash}`, ...shotLines].join("\n"));
  return { shotHashes, planHash, waiverPlanHash };
}

function loadWaivers(dir) {
  const f = path.join(dir, "h2", "qa_waivers.json");
  const data = readJson(f, { waivers: [] });
  return Array.isArray(data.waivers) ? data.waivers : [];
}

function matchWaiver(item, waivers, shotHashes, waiverPlanHash) {
  if (item.code === "CRASH") return null; // crashed gates are never waivable
  let expired = null;
  for (const w of waivers) {
    if (!w || !w.reason || !String(w.reason).trim()) continue;
    // Tier 1 BLOCK items forbid wildcard waivers (* in gate, code, or id) — must match one exact item
    if (item.tier === "block") {
      if (w.gate === "*" || !w.code || w.code === "*" || !w.id || w.id === "*") continue;
    }
    const gOk = w.gate === "*" || w.gate === item.gate;
    const cOk = !w.code || w.code === "*" || String(w.code).toUpperCase() === item.code;
    const idOk = !w.id || w.id === "*" || w.id === item.id;
    if (!gOk || !cOk || !idOk) continue;

    if (item.id && item.id !== "-") {
      const cur = shotHashes.get(item.id);
      if (w.shot_hash) {
        if (cur && w.shot_hash === cur) return { ok: true, waiver: w };
        expired = { ok: false, expired: true, waiver: w, expected: w.shot_hash, actual: cur || "missing" };
        continue;
      }
      if (w.shots_hashes && typeof w.shots_hashes === "object") {
        if (!Object.prototype.hasOwnProperty.call(w.shots_hashes, item.id)) continue; // new failing shot not covered by older snapshot
        if (cur && w.shots_hashes[item.id] === cur) return { ok: true, waiver: w };
        expired = { ok: false, expired: true, waiver: w, expected: w.shots_hashes[item.id], actual: cur || "missing" };
        continue;
      }
      expired = { ok: false, expired: true, waiver: w, expected: "(unhashed)", actual: cur || "missing" };
    } else {
      if (w.plan_hash && w.plan_hash === waiverPlanHash) return { ok: true, waiver: w };
      expired = { ok: false, expired: true, waiver: w, expected: w.plan_hash || "(unhashed)", actual: waiverPlanHash };
    }
  }
  return expired;
}

export function evaluateH2Gate(dir, { onlyShots = null } = {}) {
  const { items, presentReports, hasGateReports, staleReports, gatesMeta } = loadGateItems(dir);
  const { shotHashes, planHash, waiverPlanHash } = computeShotHashes(dir);
  const waivers = loadWaivers(dir);
  const scope = onlyShots ? new Set(onlyShots) : null;

  const staleReasons = [];
  if (gatesMeta?.skipped === true) staleReasons.push("last h2-merge ran with --no-gates — re-run h2-merge without --no-gates");
  else if (gatesMeta?.plan_hash && gatesMeta.plan_hash !== planHash) staleReasons.push(`shots.json / plates_meta / cast / engine changed since last h2-merge (${gatesMeta.plan_hash} → ${planHash})`);
  if (staleReports.length) staleReasons.push(`${staleReports.length} report(s) older than shots.json (${staleReports.slice(0, 4).join(", ")}${staleReports.length > 4 ? "…" : ""})`);
  const stale = staleReasons.length > 0;
  const noReports = !hasGateReports;

  const blockers = [], review = [], info = [], waived = [], expiredWaivers = [];
  for (const raw of items) {
    const tier = tierOf(raw.gate, raw.code);
    const it = { ...raw, tier };
    if (scope) {
      const alwaysKeep = it.code === "CRASH" || (tier === "block" && (it.gate === "build" || it.gate === "ext-check"));
      if (!alwaysKeep) {
        if (it.id && it.id !== "-") {
          if (!scope.has(it.id)) continue;
        } else {
          if (tier !== "block") continue; // skip unrelated episode-wide review advisories during a targeted patch
        }
      }
    }
    if (tier === "info") { info.push(it); continue; }
    const m = matchWaiver(it, waivers, shotHashes, waiverPlanHash);
    if (m && m.ok) { waived.push({ ...it, waiver: m.waiver.reason }); continue; }
    if (m && m.expired) expiredWaivers.push({ ...it, waiver: m.waiver.reason, expected: m.expected, actual: m.actual });
    if (tier === "block") blockers.push(it);
    else review.push(it);
  }
  return {
    ok: !noReports && !stale && blockers.length === 0 && review.length === 0,
    noReports,
    stale,
    staleReasons,
    staleReports,
    scopedShots: scope ? scope.size : null,
    presentReports,
    blockers,
    review,
    waived,
    expiredWaivers,
    info,
  };
}

export function formatH2GateSummary(epId, res, { verbose = false } = {}) {
  const lines = [];
  if (res.noReports) {
    lines.push(`h2-gate ${epId}: no QA report files in h2/ — run \`node pipeline/run.mjs h2-merge ${epId}\` first (or pass --skip-qa for a legacy/test render)`);
    return lines;
  }
  const groupCounts = (arr) => {
    const map = new Map();
    for (const x of arr) {
      const k = `${x.gate}:${x.code}`;
      const e = map.get(k) || { gate: x.gate, code: x.code, n: 0, sample: [] };
      e.n++;
      if (e.sample.length < (verbose ? 15 : 4)) e.sample.push(x);
      map.set(k, e);
    }
    return [...map.values()].sort((a, b) => b.n - a.n);
  };

  const scopeNote = res.scopedShots != null ? `, patch scope: ${res.scopedShots} shot(s)` : "";
  const expNote = res.expiredWaivers?.length ? ` · ${res.expiredWaivers.length} expired waiver(s)` : "";
  lines.push(`h2-gate ${epId} (${res.presentReports.length} reports${scopeNote}${res.stale ? ", STALE — BLOCKED" : ""}): ${res.blockers.length} blocker(s) · ${res.review.length} review item(s) · ${res.waived.length} waived${expNote} · ${res.info.length} info`);
  if (res.stale) {
    lines.push("  [STALE — reports out of date; re-run `node pipeline/run.mjs h2-merge " + epId + "` before render]:");
    for (const r of res.staleReasons || []) lines.push(`    ✗ ${r}`);
  }
  if (res.expiredWaivers?.length) {
    lines.push("  [EXPIRED WAIVERS — shot/plate/cast/engine changed since waiver was recorded; re-inspect or fix]:");
    for (const g of groupCounts(res.expiredWaivers)) {
      lines.push(`    ↻ ${g.gate} ${g.code} (${g.n})`);
      for (const s of g.sample.slice(0, verbose ? 10 : 3)) lines.push(`        ${s.id}: hash ${s.expected} → ${s.actual} (was: "${s.waiver}")`);
    }
  }
  if (res.blockers.length) {
    lines.push("  [BLOCK — reliable defects; fix before render, or waive ONE shot at a time with --waive <gate>:<code>:<shot_id> --reason \"<why>\" (wildcards forbidden)]:");
    for (const g of groupCounts(res.blockers)) {
      lines.push(`    ✗ ${g.gate} ${g.code} (${g.n})`);
      for (const s of g.sample) lines.push(`        ${s.id}${s.vt ? " · " + s.vt : ""}: ${s.msg.slice(0, 140)}`);
    }
  }
  if (res.review.length) {
    lines.push("  [REVIEW — fix, or inspect & acknowledge with a recorded reason in h2/qa_waivers.json]:");
    for (const g of groupCounts(res.review)) {
      lines.push(`    ! ${g.gate} ${g.code} (${g.n})  → waive if inspected: node pipeline/h2/h2-gate.mjs ${epId} --waive ${g.gate}:${g.code}:* --reason "<why>"`);
      for (const s of g.sample.slice(0, verbose ? 10 : 2)) lines.push(`        ${s.id}${s.vt ? " · " + s.vt : ""}: ${s.msg.slice(0, 140)}`);
    }
  }
  if (res.waived.length) {
    const byG = groupCounts(res.waived).map((g) => `${g.gate}:${g.code}(${g.n})`).join(", ");
    lines.push(`  [WAIVED]: ${res.waived.length} item(s) (${byG})`);
  }
  if (res.info.length && verbose) {
    lines.push(`  [INFO]: ${res.info.length} soft note(s)`);
    for (const g of groupCounts(res.info)) lines.push(`    · ${g.gate} ${g.code} (${g.n})`);
  }
  return lines;
}

if (process.argv[1] && path.basename(process.argv[1]) === "h2-gate.mjs") {
  const args = parseArgs();
  if (!args._[0]) {
    console.error("usage: h2-gate.mjs <EP | dir> [--json] [--verbose] [--waive gate:code:shot --reason '...'] [--waive-gate gate --reason '...'] [--clear-waivers]");
    process.exit(2);
  }
  const dir = episodeDir(args._[0]);
  const ep = readJson(path.join(dir, "episode.json"), { episode_id: path.basename(dir) });
  const EP = ep.episode_id;
  const wFile = path.join(dir, "h2", "qa_waivers.json");

  if (args["clear-waivers"]) {
    if (fs.existsSync(wFile)) fs.unlinkSync(wFile);
    log(`h2-gate ${EP}: cleared h2/qa_waivers.json`);
    process.exit(0);
  }
  if (args.waive || args["waive-gate"]) {
    const reason = String(args.reason || "").trim();
    if (!reason || reason.length < 4) {
      console.error("STOP: --waive / --waive-gate requires --reason \"<clear reason why this was inspected and accepted>\"");
      process.exit(2);
    }
    const spec = args["waive-gate"] ? `${args["waive-gate"]}:*:*` : String(args.waive);
    const [gate, code = "*", id = "*"] = spec.split(":");
    if (!gate) { console.error("STOP: invalid waiver spec (expected gate:code:shot)"); process.exit(2); }
    const normCode = code === "*" ? "*" : code.toUpperCase();
    if (normCode === "CRASH") {
      console.error("STOP: CRASH items cannot be waived — fix the crashing gate and re-run h2-merge");
      process.exit(2);
    }
    const isWildcard = Boolean(args["waive-gate"] || gate === "*" || normCode === "*" || id === "*");
    if (isWildcard && normCode !== "*" && tierOf(gate, normCode) === "block") {
      console.error(`STOP: wildcard waiver (* / --waive-gate) is forbidden for Tier 1 BLOCK code ${gate}:${normCode} — fix each issue or waive individually per shot: --waive ${gate}:${normCode}:<shot_id> --reason "<why>"`);
      process.exit(2);
    }

    const { shotHashes, waiverPlanHash } = computeShotHashes(dir);
    const entry = { gate, code: normCode, id, reason, at: new Date().toISOString() };
    let pinNote = "";
    if (id !== "*" && id !== "-") {
      if (isWildcard) {
        // e.g. gate:*:sh_s1_001 — make sure it doesn't cover a BLOCK item on that shot
        const { items } = loadGateItems(dir);
        const hitBlock = items.filter((it) => it.id === id && (gate === "*" || it.gate === gate) && tierOf(it.gate, it.code) === "block");
        if (hitBlock.length) {
          console.error(`STOP: wildcard code/gate is forbidden for Tier 1 BLOCK item(s) on ${id} (${[...new Set(hitBlock.map((x) => `${x.gate}:${x.code}`))].join(", ")}) — specify exact gate:code:${id}`);
          process.exit(2);
        }
      }
      const h = shotHashes.get(id);
      if (!h) {
        console.error(`STOP: shot "${id}" not found in shots.json — cannot bind shot_hash`);
        process.exit(2);
      }
      entry.shot_hash = h;
      pinNote = `shot_hash=${h}`;
    } else if (id === "-") {
      if (isWildcard) {
        console.error(`STOP: wildcard code/gate is forbidden on plan-level waiver — specify exact gate:code:-`);
        process.exit(2);
      }
      entry.plan_hash = waiverPlanHash;
      pinNote = `plan_hash=${waiverPlanHash}`;
    } else {
      const { items } = loadGateItems(dir);
      const matched = items.filter((it) =>
        tierOf(it.gate, it.code) !== "info"
        && (gate === "*" || it.gate === gate)
        && (normCode === "*" || it.code === normCode));
      const matchedBlocks = matched.filter((it) => tierOf(it.gate, it.code) === "block");
      if (matchedBlocks.length) {
        const list = [...new Set(matchedBlocks.map((x) => `${x.gate}:${x.code}`))].join(", ");
        console.error(`STOP: wildcard waiver (* / --waive-gate) is forbidden for Tier 1 BLOCK code(s): ${list} (${matchedBlocks.length} item(s)) — fix them or waive individually per shot: --waive <gate>:<code>:<shot_id> --reason "<why>"`);
        process.exit(2);
      }
      if (!matched.length) {
        console.error(`STOP: no active issues match ${gate}:${normCode}:* — cannot pre-waive future issues`);
        process.exit(2);
      }
      const shotsHashes = {};
      let hasPlanLevel = false;
      for (const it of matched) {
        if (it.id && it.id !== "-") {
          const h = shotHashes.get(it.id);
          if (h) shotsHashes[it.id] = h;
        } else {
          hasPlanLevel = true;
        }
      }
      const nShots = Object.keys(shotsHashes).length;
      if (nShots) entry.shots_hashes = shotsHashes;
      if (hasPlanLevel) entry.plan_hash = waiverPlanHash;
      pinNote = [nShots ? `${nShots} shot hash(es)` : "", hasPlanLevel ? `plan_hash=${waiverPlanHash}` : ""].filter(Boolean).join(" + ");
    }
    const cur = readJson(wFile, { waivers: [] });
    cur.waivers = Array.isArray(cur.waivers) ? cur.waivers : [];
    cur.waivers = cur.waivers.filter((w) => !(w.gate === entry.gate && w.code === entry.code && w.id === entry.id));
    cur.waivers.push(entry);
    writeJson(wFile, cur);
    log(`h2-gate ${EP}: recorded waiver ${entry.gate}:${entry.code}:${entry.id} (${pinNote}) — "${entry.reason}" → h2/qa_waivers.json`);
    process.exit(0);
  }

  const res = evaluateH2Gate(dir);
  if (args.json) {
    console.log(JSON.stringify(res, null, 2));
  } else {
    for (const l of formatH2GateSummary(EP, res, { verbose: !!args.verbose })) console.log(l);
  }
  process.exit(res.ok ? 0 : 3);
}
