import fs from "node:fs";
import path from "node:path";
import { readRecord } from "./production-cache.mjs";

// episode.mjs writes index.html before the browser check, including failed runs.
export function inspectBuild(video) {
  const index = path.join(video, "index.html");
  if (!fs.existsSync(index)) return "absent";
  const dir = path.join(video, ".hyperframes", "artifacts", "checks");
  if (!fs.existsSync(dir)) return "unchecked";
  const check = fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => {
      const file = path.join(dir, name);
      return { file, time: fs.statSync(file).mtimeMs };
    })
    .sort((a, b) => b.time - a.time)[0];
  if (!check || check.time < fs.statSync(index).mtimeMs) return "unchecked";
  const result = readRecord(check.file);
  return result?.ok && result.browserSkipped === false && result.runtime?.ok && result.layout?.ok
    ? "passed"
    : "failed";
}
