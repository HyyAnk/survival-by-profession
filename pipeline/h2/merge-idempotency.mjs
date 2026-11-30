#!/usr/bin/env node
// H2 — Merge idempotency test (2026-11-30 P2-1):
// Verifies that running `merge.mjs --no-gates` twice in a row on an isolated temp copy of an episode
// produces an IDENTICAL `shots.json` (and `h2/filenotes.json` when pre-v5) across EVERY SINGLE FIELD —
// not just SFX, catching any silent accumulation/drift in merge.mjs, auto-sfx.mjs, carry.mjs,
// fuse-takes.mjs, feeds.mjs, music_cues, combat arcs, or stage metadata.
// Also optionally checks partial single-part re-merge idempotency (--partial, on by default for --fixture).
//
// Strictly read-only on `episodes/`: copies only JSON metadata + part files into a fresh temp directory
// (never creates junctions/symlinks; deletes temp copy on exit).
//
// Usage:
//   node pipeline/h2/merge-idempotency.mjs <ep1> [ep2 ...] [--partial] [--keep]
//   node pipeline/h2/merge-idempotency.mjs --fixture [--keep]     self-contained synthetic multi-part test (used by h2-smoke)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { episodeDir, readJson, writeJson } from "../lib/common.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MERGE_SCRIPT = path.join(HERE, "merge.mjs");

function fmtVal(v) {
  if (v === undefined) return "<missing>";
  const s = JSON.stringify(v);
  return s.length > 140 ? s.slice(0, 137) + "..." : s;
}

/**
 * Full structural deep-diff of two JSON trees. Any difference in key set, array length,
 * element order, type, or value is recorded with an exact path (annotating shots[i] with its shot id).
 */
export function deepDiff(a, b, p = "$", out = [], limit = 60) {
  if (out.length >= limit) return out;
  if (Object.is(a, b)) return out;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") {
    out.push({ path: p, run1: a, run2: b });
    return out;
  }
  const aArr = Array.isArray(a), bArr = Array.isArray(b);
  if (aArr !== bArr) {
    out.push({ path: p, run1: a, run2: b });
    return out;
  }
  if (aArr) {
    if (a.length !== b.length) {
      out.push({ path: `${p}.length`, run1: a.length, run2: b.length });
      if (out.length >= limit) return out;
    }
    const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) {
      const label = p === "$.shots" && a[i] && a[i].id ? `${p}[${i}](${a[i].id})` : `${p}[${i}]`;
      deepDiff(a[i], b[i], label, out, limit);
      if (out.length >= limit) return out;
    }
    return out;
  }
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of [...keys].sort()) {
    const hasA = Object.prototype.hasOwnProperty.call(a, k);
    const hasB = Object.prototype.hasOwnProperty.call(b, k);
    const nextP = `${p}.${k}`;
    if (!hasA || !hasB) {
      out.push({ path: nextP, run1: hasA ? a[k] : undefined, run2: hasB ? b[k] : undefined });
    } else {
      deepDiff(a[k], b[k], nextP, out, limit);
    }
    if (out.length >= limit) return out;
  }
  return out;
}

function copyJsonDir(srcDir, dstDir) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(dstDir, { recursive: true });
  for (const e of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (!e.isFile() || !e.name.endsWith(".json")) continue;
    fs.copyFileSync(path.join(srcDir, e.name), path.join(dstDir, e.name));
  }
}

/** Copy only merge inputs (real file copies, zero junctions/symlinks, no heavy plates/renders). */
function stageEpisodeCopy(srcDir, dstDir) {
  fs.mkdirSync(path.join(dstDir, "h2", "plates"), { recursive: true });
  for (const rel of [
    "episode.json",
    "shots.json",
    "timeline.json",
    path.join("h2", "cast.json"),
    path.join("h2", "plates.json"),
    path.join("h2", "plates_meta.json"),
    path.join("h2", "env.json"),
    path.join("h2", "filenotes.json"),
    path.join("h2", "plates", "depth.json"),
  ]) {
    const src = path.join(srcDir, rel);
    if (fs.existsSync(src)) {
      const dst = path.join(dstDir, rel);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(src, dst);
    }
  }
  copyJsonDir(path.join(srcDir, "h2", "parts"), path.join(dstDir, "h2", "parts"));
  copyJsonDir(path.join(srcDir, "h2", "fg"), path.join(dstDir, "h2", "fg"));
  copyJsonDir(path.join(srcDir, "h2", "filenotes.d"), path.join(dstDir, "h2", "filenotes.d"));
}

function runMerge(copyDir, partFiles = []) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [MERGE_SCRIPT, copyDir, ...partFiles, "--no-gates"], {
    encoding: "utf8",
    maxBuffer: 1 << 25,
  });
  return { status: r.status ?? 1, ms: Date.now() - t0, stdout: r.stdout || "", stderr: r.stderr || "" };
}

export function testEpisodeIdempotency(srcDir, { label, checkPartial = false, keep = false } = {}) {
  const name = label || path.basename(srcDir);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sbp-merge-idem-"));
  try {
    stageEpisodeCopy(srcDir, tmp);
    const r1 = runMerge(tmp);
    if (r1.status !== 0) {
      return { name, ok: false, error: `merge #1 failed (exit ${r1.status}): ${(r1.stderr || r1.stdout).slice(-400)}` };
    }
    const shots1 = readJson(path.join(tmp, "shots.json"));
    const fnPath = path.join(tmp, "h2", "filenotes.json");
    const fn1 = fs.existsSync(fnPath) ? readJson(fnPath) : null;

    const r2 = runMerge(tmp);
    if (r2.status !== 0) {
      return { name, ok: false, error: `merge #2 failed (exit ${r2.status}): ${(r2.stderr || r2.stdout).slice(-400)}` };
    }
    const shots2 = readJson(path.join(tmp, "shots.json"));
    const fn2 = fs.existsSync(fnPath) ? readJson(fnPath) : null;

    const diffs = deepDiff(shots1, shots2, "$", [], 60);
    const fnDiffs = fn1 || fn2 ? deepDiff(fn1, fn2, "$filenotes", [], 20) : [];

    let partialDiffs = [];
    let partialPart = null;
    let partialMs = 0;
    if (checkPartial) {
      const pdir = path.join(tmp, "h2", "parts");
      const parts = fs.existsSync(pdir) ? fs.readdirSync(pdir).filter((f) => /^p\d+\.json$/.test(f)).sort() : [];
      if (parts.length > 1) {
        partialPart = parts[0];
        const r3 = runMerge(tmp, [partialPart]);
        partialMs = r3.ms;
        if (r3.status !== 0) {
          return { name, ok: false, error: `partial merge (${partialPart}) failed (exit ${r3.status}): ${(r3.stderr || r3.stdout).slice(-400)}` };
        }
        const shots3 = readJson(path.join(tmp, "shots.json"));
        partialDiffs = deepDiff(shots2, shots3, "$", [], 60);
      }
    }

    const ok = diffs.length === 0 && fnDiffs.length === 0 && partialDiffs.length === 0;
    return {
      name,
      ok,
      shots: (shots2.shots || []).length,
      ms1: r1.ms,
      ms2: r2.ms,
      partialPart,
      partialMs,
      diffs,
      fnDiffs,
      partialDiffs,
      tmpDir: keep ? tmp : null,
    };
  } finally {
    if (!keep) fs.rmSync(tmp, { recursive: true, force: true });
  }
}

/**
 * Self-contained synthetic multi-part fixture exercising all merge.mjs mutating passes:
 *   - % times on sfx / marks / motion + motion 28 slowmo clock re-timing + auto-SFX (m28 + m29 notice)
 *   - music_cues authored by shot ID & line ID across 2 parts
 *   - combat.arc (motion >= 10), injury stage.day (motion >= 47), camera feeds (resolveFeeds)
 *   - fuse_takes: 1 (Master Take fusion) + carry: 1 (same-plate camera/actor/weather/lock/smallfire/aftermath/stealth carry)
 *   - full double-merge AND partial single-part re-merge
 */
export function testFixtureIdempotency({ keep = false } = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sbp-merge-idem-fix-"));
  try {
    fs.mkdirSync(path.join(tmp, "h2", "parts"), { recursive: true });
    fs.mkdirSync(path.join(tmp, "h2", "plates"), { recursive: true });

    writeJson(path.join(tmp, "episode.json"), {
      episode_id: "H2-IDEM",
      method: "H2",
      format: "v5",
      front: { world: { id: "W01" } },
      lines: [
        { id: "s1_001", part: 1, text: "You check the yard gate." },
        { id: "s1_002", part: 1, text: "A shadow moves by the fence." },
        { id: "s1_003", part: 1, text: "You brace and swing hard." },
        { id: "s1_004", part: 1, text: "The monitor shows the yard." },
        { id: "s2_001", part: 2, text: "Day 15. Rain hammers the roof." },
        { id: "s2_002", part: 2, text: "You light the camp stove and watch the lock." },
      ],
    });

    writeJson(path.join(tmp, "h2", "cast.json"), {
      episode: "H2-IDEM",
      method: "H2",
      motion: 51,
      carry: 1,
      fuse_takes: 1,
      fuse_action: 1,
      characters: {
        you: {
          name: "You",
          role: "protagonist",
          kind: "human",
          height: 1,
          hair: { style: "messy_short", color: "#2b2b2b" },
          body: [{ type: "jacket", color: "#2d5a7b", length: "jacket" }],
          combat: { level: "ORDINARY", arc: [{ day: 15, level: "SKILLED" }] },
          injury: [{ part: "arm", sev: "light", from: 10, heal: 20 }],
        },
        dead: {
          name: "Dead",
          role: "extra",
          kind: "zombie",
          height: 1,
          hair: { style: "bald", color: "" },
        },
      },
    });

    writeJson(path.join(tmp, "h2", "plates_meta.json"), {
      yard_day: {
        ground: [[700, 120], [1040, 220]],
        walk: [0, 700, 1920, 1080],
        surface: "concrete",
        indoor: false,
        doors: { gate: { kind: "hinge", quad: [[1500, 620], [1680, 620], [1680, 920], [1500, 920]], lock: { kind: "padlock", state: "locked" } } },
      },
      room_night: {
        ground: [[720, 140], [1040, 240]],
        walk: [0, 720, 1920, 1080],
        surface: "wood",
        indoor: true,
      },
    });

    writeJson(path.join(tmp, "shots.json"), {
      episode_id: "H2-IDEM",
      scenes: {
        "1": { bar: "DAY 1 · THE YARD", location: "yard" },
        "2": { bar: "DAY 15 · SHELTER", location: "room" },
      },
      shots: [
        { id: "sh_s1_001", scene: "1", bar: "DAY 1 · THE YARD", start: 0, end: 4.0, lines: ["s1_001"], narration: "You check the yard gate." },
        { id: "sh_s1_002", scene: "1", bar: "DAY 1 · THE YARD", start: 4.0, end: 8.0, lines: ["s1_002"], narration: "A shadow moves by the fence." },
        { id: "sh_s1_003", scene: "1", bar: "DAY 1 · THE YARD", start: 8.0, end: 13.0, lines: ["s1_003"], narration: "You brace and swing hard." },
        { id: "sh_s1_004", scene: "1", bar: "DAY 1 · THE YARD", start: 13.0, end: 17.0, lines: ["s1_004"], narration: "The monitor shows the yard." },
        { id: "sh_s2_001", scene: "2", bar: "DAY 15 · SHELTER", start: 17.0, end: 21.0, lines: ["s2_001"], narration: "Day 15. Rain hammers the roof." },
        { id: "sh_s2_002", scene: "2", bar: "DAY 15 · SHELTER", start: 21.0, end: 25.0, lines: ["s2_002"], narration: "You light the camp stove and watch the lock." },
      ],
      music_cues: [],
    });

    writeJson(path.join(tmp, "h2", "parts", "p01.json"), {
      part: 1,
      scenes: { "1": { ambience: "amb-wind-low", ambience_vol: 0.2 } },
      music_cues: [{ from: "sh_s1_001", to: "sh_s1_003", mood: "tension", vol: 0.25 }],
      diagram_art: { rule_sh_s1_001: "iron gate diagram" },
      shots: [
        {
          id: "sh_s1_001",
          sfx: [{ name: "metal-clank", at: "25%", dur: "50%", vol: 0.6 }],
          marks: [{ type: "circle", x: 900, y: 800, at: "20%", dur: "40%" }],
          stage: {
            plate: "yard_day",
            weather: { kind: "rain", intensity: 0.6 },
            actors: [
              { who: "you", key: "you", x: 500, y: 920, face: 1, do: [{ t: 0.2, go: { to: [720, 920], gait: "walk", dur: 2.5 } }] },
              { who: "dead", key: "z1", x: 1480, y: 920, face: -1, pose: "z_stand" },
            ],
            objects: [
              { type: "hinge", door: "gate", open: [[0, 0], [3.5, 0]] },
              { type: "campfire", id: "cf1", x: 350, y: 900, state: "flame" },
            ],
          },
        },
        {
          // Deliberately omits `sfx` so auto-sfx (notice sting) lives on shots.json across re-merges
          id: "sh_s1_002",
          stage: {
            plate: "yard_day",
            actors: [
              { who: "you", key: "you", x: 720, y: 920, face: 1, do: [{ t: 0.6, notice: { target: "z1" } }] },
              { who: "dead", key: "z1", x: 1460, y: 920, face: -1, do: [{ t: 0.3, go: { to: [1100, 920], gait: "run", dur: 3.0 } }] },
            ],
            objects: [{ type: "campfire", id: "cf1", x: 350, y: 900 }],
          },
        },
        {
          // Slowmo + planned SFX + notice sting (tests stageToShot clock:"shot" idempotency!)
          id: "sh_s1_003",
          sfx: [{ name: "pipe-clang", at: 1.5, vol: 0.8 }],
          cut: "slowmo impact beat",
          stage: {
            plate: "yard_day",
            slowmo: [{ at: 1.0, dur: 1.2, rate: 0.35 }],
            actors: [
              { who: "you", key: "you", x: 820, y: 920, face: 1, prop: "crowbar", do: [{ t: 0.2, notice: { target: "z1" } }, { t: 1.4, strike: { target: "z1", kill: true } }] },
              { who: "dead", key: "z1", x: 1020, y: 920, face: -1, do: [{ t: 0.1, go: { to: [900, 920], gait: "run", dur: 1.2 } }] },
            ],
            objects: [{ type: "explosion", x: 1120, y: 900, at: 2.0, size: 60 }],
          },
        },
        {
          // Camera feed pointing to sh_s1_001 (tests resolveFeeds idempotency!)
          id: "sh_s1_004",
          stage: {
            plate: "room_night",
            actors: [{ who: "you", key: "you", x: 640, y: 940, face: 1, pose: "stand" }],
            objects: [{ type: "screen", x: 1050, y: 360, w: 420, h: 240, app: "cams", feeds: [{ label: "CAM 1", shot: "sh_s1_001" }] }],
          },
        },
      ],
    });

    writeJson(path.join(tmp, "h2", "parts", "p02.json"), {
      part: 2,
      scenes: { "2": { ambience: "amb-room-rain", ambience_vol: 0.18 } },
      music_cues: [{ from: "s2_001", to: "s2_002", mood: "somber", vol: 0.2 }],
      shots: [
        {
          id: "sh_s2_001",
          stage: {
            plate: "room_night",
            actors: [{ who: "you", key: "you", x: 520, y: 940, face: 1, do: [{ t: 0.2, go: { to: [820, 940], gait: "walk", dur: 3.0 } }] }],
          },
        },
        {
          id: "sh_s2_002",
          stage: {
            plate: "room_night",
            actors: [{ who: "you", key: "you", x: 820, y: 940, face: 1, pose: "crouch" }],
          },
        },
      ],
    });

    return testEpisodeIdempotency(tmp, { label: "fixture(H2-IDEM)", checkPartial: true, keep });
  } finally {
    if (!keep) fs.rmSync(tmp, { recursive: true, force: true });
  }
}

function printResult(res) {
  if (res.error) {
    console.error(`  [FAIL] ${res.name} — ${res.error}`);
    return;
  }
  const tag = res.ok ? "[PASS]" : "[FAIL]";
  const partialInfo = res.partialPart ? `, partial(${res.partialPart}) ${(res.partialMs / 1000).toFixed(1)}s` : "";
  console.log(`  ${tag} ${res.name.padEnd(34)} ${res.shots} shots · merge#1 ${(res.ms1 / 1000).toFixed(1)}s · merge#2 ${(res.ms2 / 1000).toFixed(1)}s${partialInfo} · diffs=${res.diffs.length}${res.fnDiffs.length ? ` fnDiffs=${res.fnDiffs.length}` : ""}${res.partialPart ? ` partialDiffs=${res.partialDiffs.length}` : ""}`);
  for (const d of res.diffs.slice(0, 20)) {
    console.log(`         DIFF ${d.path}: run1=${fmtVal(d.run1)}  vs  run2=${fmtVal(d.run2)}`);
  }
  if (res.diffs.length > 20) console.log(`         … ${res.diffs.length - 20} more diff(s)`);
  for (const d of res.fnDiffs.slice(0, 10)) {
    console.log(`         FN-DIFF ${d.path}: run1=${fmtVal(d.run1)}  vs  run2=${fmtVal(d.run2)}`);
  }
  for (const d of res.partialDiffs.slice(0, 20)) {
    console.log(`         PARTIAL-DIFF(${res.partialPart}) ${d.path}: full=${fmtVal(d.run1)}  vs  partial=${fmtVal(d.run2)}`);
  }
  if (res.partialDiffs.length > 20) console.log(`         … ${res.partialDiffs.length - 20} more partial diff(s)`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const raw = process.argv.slice(2);
  const flagFixture = raw.includes("--fixture");
  const keep = raw.includes("--keep");
  const checkPartial = raw.includes("--partial");
  const targets = raw.filter((a) => !a.startsWith("--"));
  if (!flagFixture && !targets.length) {
    console.error("usage: node pipeline/h2/merge-idempotency.mjs [--fixture] [<ep1> <ep2> ...] [--partial] [--keep]");
    process.exit(2);
  }
  const results = [];
  if (flagFixture) results.push(testFixtureIdempotency({ keep }));
  for (const ep of targets) {
    const dir = fs.existsSync(path.resolve(ep)) ? path.resolve(ep) : episodeDir(ep);
    results.push(testEpisodeIdempotency(dir, { checkPartial, keep }));
  }
  const passed = results.filter((r) => r.ok).length;
  console.log(`H2 Merge Idempotency — ${passed}/${results.length} passed`);
  for (const r of results) printResult(r);
  process.exit(passed === results.length ? 0 : 1);
}
