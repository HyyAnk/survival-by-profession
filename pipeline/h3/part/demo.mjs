import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { ROOT,readJson,writeJson } from "../../lib/common.mjs";
import { buildH3MultiEpisode } from "../episode.mjs";
import { verifyDemoEngine } from "../demo-source.mjs";
import { prepareCustody } from "../pilot/prepare-custody.mjs";
import { preparePart } from "./prepare.mjs";

const run = (name,args) => execFileSync(process.execPath,[path.join(ROOT,"pipeline/h3",name),...args],{stdio:"inherit"});

export async function compilePartDemo(input,id,part,output) {
  if (fs.readdirSync(output).length) throw new Error("Part demo needs an empty folder");
  const compiled = path.join(output,"source");
  run("compile-scene.mjs",[input,"--out",compiled,"--parts",String(part),"--sets-local"]);
  const meta = readJson(path.join(compiled,"compile_report.json"));
  if (meta.episodes.length !== 1 || meta.episodes[0].places > 12)
    throw new Error("Select one recorded Part of 1–12 places");
  let custody;
  if (id === "H3-E902" && part === 1) {
    const first = meta.stages.find(s => s.scene === 1);
    custody = await prepareCustody(path.join(compiled,"stages",first.id),input,compiled);
  }
  return preparePart(input,compiled,output,part,custody);
}

export async function buildPartDemo(stage,output,id,part) {
  const {videoDir,duration,places} = await buildH3MultiEpisode(stage);
  const engine = verifyDemoEngine(path.join(ROOT,"channel/h3/engine"),path.join(videoDir,"assets/h3"));
  const {direction,handoff} = readJson(path.join(stage,"continuity.json"));
  const report = {episode:id,part,duration,places,engine,direction,continuedFrames:handoff.reduce((n,x) => n+x.frames,0)};
  writeJson(path.join(output,"demo.json"),report);
  return report;
}

export function renderPartDemo(output,id,workers) {
  run("render-blocks.mjs",[output,"render","--workers",String(workers)]);
  return path.join(output,"renders",id+"_final.mp4");
}
