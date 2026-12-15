// Run the unchanged Atlas gate against a disposable kit, never the shared catalog.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT } from "../../lib/common.mjs";
import { proposal, stageProps } from "./catalog.mjs";

const start = Date.now();
function log(level, message) {
  const color = { INFO:36, STEP:"1;34", OK:32, ERROR:"1;31" }[level];
  const line = new Date().toTimeString().slice(0,8) + " [" + level + "] [T:main] [STEP:prop-check] " + message;
  process.stderr.write((process.stderr.isTTY ? "\x1b[" + color + "m" + line + "\x1b[0m" : line) + "\n");
}

function check(id) {
  const { hash } = proposal(id);
  const root = path.join(ROOT, "episodes", "_prop_" + id);
  const kit = path.join(root, "channel/atlas/kit");
  log("INFO", id + " · local kit · 1 worker · headless Chrome");
  fs.mkdirSync(path.join(kit, "models"), {recursive:true});
  fs.mkdirSync(path.join(root, "pipeline/atlas"), {recursive:true});
  for (const file of ["lib.mjs","model-check.mjs","model-preview.mjs"]) {
    const rel = "pipeline/atlas/" + file;
    fs.copyFileSync(path.join(ROOT,rel),path.join(root,rel));
  }
  for (const file of ["kit.mjs","palette.json","item-three.js","preview.html","preview.js","item-preview.js"])
    fs.copyFileSync(path.join(ROOT,"channel/atlas/kit",file), path.join(kit,file));
  for (const file of ["wanted.json","items.json"]) fs.writeFileSync(path.join(kit,file), '{"models":[]}');
  stageProps(kit, new Map([[id,hash]]));
  for (const folder of ["h3/engine","h3/vendor","atlas/vendor"])
    fs.cpSync(path.join(ROOT,"channel",folder),path.join(root,"channel",folder),{recursive:true});
  for (const [i,tool] of ["model-check","model-preview"].entries()) {
    log("STEP", id + " " + (i+1) + "/2 " + tool);
    execFileSync(process.execPath, ["pipeline/atlas/" + tool + ".mjs", id, ...(i ? [] : ["--stress=100"])],
      {cwd:root,windowsHide:true,stdio:"inherit",timeout:240000});
  }
  log("OK", id + " total=2 success=2 failed=0 skipped=0 retries=0 elapsed=" + (Date.now()-start) + "ms");
}

try { check(process.argv[2]); }
catch (error) { log("ERROR", error.message); process.exitCode=1; }
