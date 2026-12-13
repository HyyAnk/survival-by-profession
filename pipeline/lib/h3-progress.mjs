import fs from "node:fs";
import path from "node:path";
import { readJson } from "./common.mjs";

export function h3Chunks(dir) {
  const root = path.join(dir, "h3");
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root).filter((name) =>
    fs.existsSync(path.join(root, name, "h3_episode.json"))
  ).sort();
}

export function h3Progress(dir) {
  const report = readJson(path.join(dir, "h3", "compile_report.json"), null);
  const chunks = h3Chunks(dir);
  const pages = chunks.map((name) => path.join(dir, "h3", name, "video", "index.html"));
  const times = pages.map((file) => fs.statSync(file, { throwIfNoEntry: false })?.mtimeMs).filter(Number.isFinite);
  return {
    stages: report?.totals?.stages ?? 0,
    duration: report?.totals?.film_s,
    chunks: chunks.length,
    built: times.length,
    lastBuild: times.length ? Math.max(...times) : 0,
  };
}
