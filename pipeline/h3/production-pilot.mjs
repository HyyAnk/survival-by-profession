// A local screening receipt. Never writes approvals, renderer state or story files.
import fs from "node:fs";
import path from "node:path";
import { episodeDir } from "../lib/common.mjs";
import { inspectBuild } from "./pilot-build.mjs";
import { currentScan } from "./film-output.mjs";
import { fingerprint, readRecord, sameDelivery, saveRecord } from "./production-cache.mjs";
import { event } from "./production-run.mjs";
import { verifyOutputMp4 } from "./verify-render.mjs";
import { pilotCoverage, pilotStatus } from "./pilot-coverage.mjs";

function checkMaster(dir, report, chunks) {
  const out = path.join(dir, "renders");
  const job = readRecord(path.join(out, "production.json"));
  const manifest = readRecord(path.join(out, ".h3blocks", "manifest.json"));
  const file = path.join(out, report.episode + "_final.mp4");
  report.render = { phase: job?.phase ?? "absent", progress: job?.summary };
  if (
    job?.phase !== "complete" ||
    job.episode !== report.episode ||
    manifest?.ep !== report.episode ||
    !sameDelivery(manifest, file, job.delivery, true)
  ) {
    report.missing.push("verified-master");
    return;
  }
  const cuts = manifest.chunks;
  if (
    !chunks.length ||
    cuts.length !== chunks.length ||
    cuts.some(
      (cut, i) =>
        cut.id !== chunks[i].name ||
        !cut.frames ||
        Object.keys(cut.places).join("|") !== chunks[i].edit.places.map((p) => p.id).join("|"),
    ) ||
    cuts.reduce((n, c) => n + c.frames, 0) !== manifest.frames
  )
    report.missing.push("render-order");
  const scan = currentScan(file);
  if (!scan) report.missing.push("current-scan");
  else if (scan.status !== "pass") report.review.push("picture-or-mix");
  const streams = verifyOutputMp4(file, {
    frames: manifest.frames,
    fps: manifest.fps,
    expectAudio: true,
    maxAudioDeltaS: 0.05,
  });
  Object.assign(report.render, { streams, sha256: manifest.final.sha256, issues: scan?.issues });
}

function inspect(dir) {
  const read = (...parts) => readRecord(path.join(dir, ...parts));
  const ep = read("episode.json");
  if (ep?.method !== "H3") throw new Error("Expected an ingested H3 episode");
  const compilation = read("h3", "compile_report.json");
  const chunks = (compilation?.episodes ?? [])
    .map(({ name }) => ({ name, edit: read("h3", name, "h3_episode.json") }))
    .filter((c) => c.edit);
  const stages = (compilation?.stages ?? [])
    .map(({ id }) => ({ id, data: read("h3", "stages", id, "scene.json") }))
    .filter((s) => s.data);
  const timeline = read("timeline.json");
  const report = {
    version: 1,
    episode: ep.episode_id,
    checked: new Date().toISOString(),
    ...pilotCoverage({ ep, timeline, voice: read("voice", "voice.json"), compilation, chunks, stages }),
  };
  const source = path.join(dir, "source", "script_final.md");
  const meta = read("source", "meta.json");
  report.source = fs.existsSync(source) ? fingerprint(source).sha256 : null;
  if (
    !meta?.sha ||
    meta.episode_id !== ep.episode_id ||
    !report.source?.startsWith(meta.sha) ||
    (ep.bridge && report.source !== ep.bridge.source)
  )
    report.missing.push("locked-source");
  if (!fs.existsSync(path.join(dir, "voice", "narration.wav"))) report.missing.push("narration");
  report.build = chunks.map(({ name }) => ({ name, status: inspectBuild(path.join(dir, "h3", name, "video")) }));
  if (report.build.some((c) => c.status !== "passed")) report.missing.push("build");
  try {
    checkMaster(dir, report, chunks);
  } catch (error) {
    report.missing.push("media-verification");
    report.error = error.message;
  }
  report.status = pilotStatus(report);
  return report;
}

const start = Date.now();
try {
  const dir = episodeDir(process.argv[2]);
  event("INFO", "pilot", `config=${path.basename(dir)} profiles=0 mode=local workers=1 method=read-only inspection`);
  const report = inspect(dir);
  const file = path.join(dir, "production-pilot.json");
  saveRecord(file, report);
  const { expected, assembled } = report.scenes;
  event(
    "STEP",
    "coverage",
    `scenes=${assembled}/${expected} voice=${report.voice.recorded}/${report.voice.expected} cards=${report.cards.displayed}/${report.cards.expected} render=${report.render.phase}`,
  );
  event(
    report.missing.length || report.review.length ? "WARN" : "OK",
    "summary",
    `${report.status} total=${expected} success=${report.qa?.pass ?? 0} failed=${report.qa?.blocked ?? 0} skipped=${report.qa?.unchecked ?? expected} review=${report.qa?.review ?? 0} retries=${report.render.progress?.retries ?? 0} elapsed=${Date.now() - start}ms · ${file}`,
  );
  if (report.missing.length) process.exitCode = 2;
} catch (error) {
  event("ERROR", "pilot", error.message);
  process.exitCode = 1;
}
