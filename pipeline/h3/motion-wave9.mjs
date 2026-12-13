import path from "node:path";
import { ROOT, ensureDir, writeJson } from "../lib/common.mjs";
import { groups } from "./wave9/stages.mjs";
import { demo } from "./wave9/demos.mjs";

const start=performance.now();
function log(level,step,message) {
  const color={INFO:"36",STEP:"1;34",OK:"32",ERROR:"1;31"}[level];
  const line=new Date().toISOString()+" ["+level+"] [STEP:"+step+"] "+message;
  console.info(process.stdout.isTTY?"\x1b["+color+"m"+line+"\x1b[0m":line);
}
let done=0;
log("INFO","start","H3 Wave 9 · "+groups.length+" local JSON stages · serial · 0 profiles · no browser");
for(const [id] of groups) {
  try {
    const dir=path.join(ROOT,"episodes","_h3_wave9_"+id);
    const data=demo(id);
    ensureDir(dir);
    for(const [key,value] of Object.entries(data)) writeJson(path.join(dir,key+".json"),value);
    log("STEP",id,++done+"/"+groups.length+" stages");
  } catch(error) {
    process.exitCode=1;
    log("ERROR",id,error.message+" · check stage definition and episode directory");
  }
}
log(done===groups.length?"OK":"ERROR","summary","total="+groups.length+" success="+done+
  " failed="+(groups.length-done)+" skipped=0 retries=0 ms="+Math.round(performance.now()-start));
