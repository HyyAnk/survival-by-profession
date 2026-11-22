// Image QA gate (owner 2026-10-17: three-armed / stretched-arm figures reached the render twice). Every picture must be
// checked (anatomy: exactly 2 arms + 2 legs per figure, normal-length limbs, right cast, no stray objects) before a render.
//
//   node pipeline/qa-gate.mjs <EP> --pass id,id,…   mark pictures as checked (stores each file's size+mtime)
//   node pipeline/qa-gate.mjs <EP> --pass-all        mark every current picture as checked (after a full QA pass)
//   node pipeline/qa-gate.mjs <EP>                   list pictures not checked since they were (re)drawn; exit 3 if any
// render.mjs runs the check and STOPs unless --skip-qa.
import fs from "node:fs";
import path from "node:path";
import { episodeDir, readJson, writeJson, parseArgs, log } from "./lib/common.mjs";

export function qaPending(dir) {
  const plan = readJson(path.join(dir, "shots.json"), { shots: [] });
  const qa = readJson(path.join(dir, "images", "_qa", "passed.json"), {});
  const ids = plan.shots.filter((s) => (s.layout || "full") === "full" && !s.image && !s.stage).map((s) => s.id);
  const sig = (id) => {
    const f = path.join(dir, "images", `${id}.jpg`);
    if (!fs.existsSync(f)) return null;
    const st = fs.statSync(f);
    return `${st.size}:${Math.round(st.mtimeMs)}`;
  };
  return { ids, pending: ids.filter((id) => sig(id) && qa[id] !== sig(id)), sig, qa };
}

if (process.argv[1] && path.basename(process.argv[1]) === "qa-gate.mjs") {
  const args = parseArgs();
  const dir = episodeDir(args._[0]);
  const { ids, pending, sig, qa } = qaPending(dir);
  const mark = args["pass-all"] ? ids : args.pass ? String(args.pass).split(",") : null;
  if (mark) {
    for (const id of mark) if (sig(id)) qa[id] = sig(id);
    writeJson(path.join(dir, "images", "_qa", "passed.json"), qa);
    log(`QA passed: ${mark.length} picture(s)`);
  } else {
    log(pending.length ? `QA pending: ${pending.length} picture(s) not checked since drawn → ${pending.join(", ")}` : "QA: every picture checked");
    if (pending.length) process.exit(3);
  }
}
