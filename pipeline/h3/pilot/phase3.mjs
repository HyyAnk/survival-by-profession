// Build both edits from one performance. Only the camera is different.
import { pathToFileURL } from "node:url";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { ROOT, readJson, writeJson } from "../../lib/common.mjs";
import { stageWeight } from "./weight.mjs";
import { closeEdit, wideEdit } from "./edits.mjs";

const base = path.join(ROOT,"episodes"), src = path.join(base,"_h3_phase2/B");
const dir = path.join(base,"_h3_phase3"), started = Date.now();
const log = (level,step,msg) => {
  const color = { INFO:36, STEP:"1;34", OK:32, ERROR:"1;31" }[level];
  const tag = "[" + level + "] [STEP:" + step + "]";
  console.log(new Date().toISOString(),process.stdout.isTTY ? "\x1b[" + color + "m" + tag + "\x1b[0m" : tag,msg);
};

// The core already generates the floor and knee impacts. Add only the missing
// fabric and shoe cues. The shared track keeps the original gym-door timings.
function movementAudio(marks, duration, output) {
  const sounds = [
    ["cloth-grab-struggle",marks.grip,.43,.98],
    ["boots-scuff-concrete",marks.buckle,.37,.56],
    ["cloth-rustle-roll",marks.floor+.13,.26,.82],
    ["cloth-drag-floor",marks.drag,.25,1.12],
  ];
  const inputs = sounds.flatMap(([id]) => ["-i",path.join(ROOT,"channel/audio/sfx/el",id+".mp3")]);
  const graph = sounds.map(([,time,gain,len],i) =>
    "["+i+":a]atrim=duration="+len+",afade=t=out:st="+(len-.14)+":d=0.14,volume="+gain+
    ",adelay="+Math.round(time*1000)+":all=1[s"+i+"]");
  graph.push("[s0][s1][s2][s3]amix=inputs=4:normalize=0,apad");
  execFileSync("ffmpeg",["-nostdin","-v","error","-y",...inputs,"-filter_complex",graph.join(";"),
    "-t",String(duration),"-ar","48000",output]);
  return sounds;
}

export function prepareEdits(src, dir, onEdit = () => {}, completed = () => {}) {
  const scene = readJson(path.join(src,"scene.json"));
  const analysis = readJson(path.join(src,"analysis.json"));
  if (scene.duration !== 80.964 || scene.camera.shots.length !== 27 || !analysis.ensemble)
    throw new Error("Review changes to the phase 2 take");
  const marks = stageWeight(scene);
  const {camera, ...performance} = scene;
  const sha256 = createHash("sha256").update(JSON.stringify(performance)).digest("hex");
  fs.mkdirSync(dir,{recursive:true});
  const sound = path.join(dir,"movement.wav");
  const cues = movementAudio(marks,scene.duration,sound);
  for (const [name,edit] of [["C",closeEdit],["D",wideEdit]]) {
    onEdit(name, sha256);
    const dst = path.join(dir,name);
    fs.mkdirSync(path.join(dst,"audio"),{recursive:true});
    for (const file of ["cast.json","world.json","audio/gym-boom.wav","audio/narration.wav"])
      fs.copyFileSync(path.join(src,file),path.join(dst,file));
    fs.copyFileSync(sound,path.join(dst,"audio/movement.wav"));
    const take = {...performance, audio:{...scene.audio,movement:"movement.wav"}, camera:edit(scene,marks)};
    writeJson(path.join(dst,"scene.json"),take);
    writeJson(path.join(dst,"analysis.json"),{...analysis, edit:name, marks, cues, sha256});
    completed();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let done = 0;
  try {
    log("INFO","start","E902 · 2 edits · local JSON and WAV · concurrency=1");
    prepareEdits(src, dir, (name, sha) => log("STEP",name,(done+1)+"/2 · 80.964 s · performance="+sha.slice(0,12)), () => done++);
  } catch (e) {
    log("ERROR","prepare",e.message+" · Verify the E902 source take and local sound library");
    process.exitCode=1;
  } finally {
    const failed=Number(done<2);
    log(failed?"ERROR":"OK","summary","total=2 success="+done+" failed="+failed+" skipped="+(2-done-failed)+
      " retries=0 elapsed="+(Date.now()-started)+"ms");
  }
}
