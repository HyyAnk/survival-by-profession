import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readWav } from "../lib/pauses.mjs";
import { alignVisemes } from "./viseme-align.mjs";

const script=fileURLToPath(new URL("./viseme-reference.ps1",import.meta.url));

export function addVisemes(lines,wav,warn) {
  const pending=lines.filter(s=>!s.visemesHand && !s.envHand && typeof s.text==="string" &&
    s.text.trim() && s.text.length<=1000 && /[123]/.test(s.env) && s.t1-s.t0<=45);
  if(!pending.length) return;
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"h3-voice-"));
  try {
    fs.writeFileSync(path.join(dir,"lines.json"),JSON.stringify(pending.map(s=>s.text)));
    const run=spawnSync("powershell.exe",["-NoProfile","-NonInteractive","-File",script,"-Directory",dir],
      {timeout:30000+pending.length*2000,windowsHide:true,encoding:"utf8"});
    if(run.status!==0) {
      warn("English speech guide unavailable. Using audio envelope. "+(run.error?.message || run.stderr?.split("\n")[0]));
      return;
    }
    for(const [i,line] of pending.entries()) {
      const guide=readWav(path.join(dir,i+".wav"));
      const events=JSON.parse(fs.readFileSync(path.join(dir,i+".json"),"utf8"));
      const track=guide && alignVisemes(guide,events,wav,line);
      if(track) line.visemes=track;
      else warn("No usable mouth guide for "+(line.line || line.actor)+". Using audio envelope.");
    }
  } finally {
    fs.rmSync(dir,{recursive:true,force:true});
  }
}
