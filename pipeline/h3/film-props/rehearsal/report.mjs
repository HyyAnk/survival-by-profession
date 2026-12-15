import fs from "node:fs";
import path from "node:path";
import {episodeDir,writeJson} from "../../../lib/common.mjs";
import {reviewOutput} from "../../venue/film-sets.mjs";
import {collect,markdown} from "./evidence.mjs";

const started=Date.now();
function log(level,message) {
  const color={INFO:36,STEP:"1;34",OK:32,WARN:33,ERROR:"1;31"}[level];
  const line=new Date().toTimeString().slice(0,8)+" ["+level+"] [T:main] [STEP:rehearsal] "+message;
  process.stderr.write((process.stderr.isTTY?"\x1b["+color+"m"+line+"\x1b[0m":line)+"\n");
}
try {
  const root=fs.realpathSync(process.argv[2]);
  reviewOutput(fs.realpathSync(episodeDir("H3-E047")),root,true);
  log("INFO","H3-E047 | local | workers=1 profiles=0 | "+root);
  log("STEP","1/2 Verify stage, model and frame evidence");
  const report=collect(root), t=report.totals;
  log("STEP","2/2 Write rehearsal.json and rehearsal.md");
  writeJson(path.join(root,"rehearsal.json"),report);
  fs.writeFileSync(path.join(root,"rehearsal.md"),markdown(report));
  const failed=t.frames-t.confirmed+t.blocked+t.cameraErrors;
  log(failed?"WARN":"OK","scenes="+t.scenes+" total="+(t.frames+t.routes)+" success="+(t.confirmed+t.routes-t.blocked)+
    " failed="+(t.frames-t.confirmed+t.blocked)+" cameraErrors="+t.cameraErrors+" skipped=0 retries=0 elapsed="+(Date.now()-started)+"ms");
  if(failed) process.exitCode=1;
} catch(error) {
  log("ERROR",error.message+" | Check the compiled review directory and rerun frame inspection.");
  process.exitCode=2;
}
