import fs from "node:fs";
import path from "node:path";
import {verifyDemoEngine} from "../demo-source.mjs";

export function readSource(file) {
  try {
    return fs.readFileSync(file,"utf8").trim();
  } catch (error) {
    if (error.code==="ENOENT") return "";
    throw error;
  }
}

// Static call-site hints only. A declaration or a comment is not a compiler path.
export function compilerCode(source) {
  return source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\x60(?:\\.|[^\x60\\])*\x60/g," ");
}

export function compilerUses(code,symbol) {
  if (!code || !symbol) return false;
  if (symbol==="set.disaster") return /\bset\.disaster\b/.test(code);
  if (!/^[a-zA-Z_]\w*$/.test(symbol) ||
      !new RegExp("\\bimport\\s*\\{[^}]*\\b"+symbol+"\\b[^}]*\\}\\s*from\\b").test(code)) return false;
  return symbol==="VERBS" ? /\bof\s+VERBS\s*\)/.test(code) : new RegExp("\\b"+symbol+"\\s*\\(").test(code);
}

const positive = value=>Number.isSafeInteger(value) && value>0;
const json = file=>JSON.parse(fs.readFileSync(file,"utf8"));

function latest(base) {
  if (!fs.existsSync(base)) return;
  const demos = fs.readdirSync(base,{withFileTypes:true})
    .filter(d=>d.isDirectory() && /^_h3_demo_s\d+-/.test(d.name))
    .map(d=>path.join(base,d.name,"demo.json")).filter(f=>fs.existsSync(f));
  return demos.sort((a,b)=>fs.statSync(b).mtimeMs-fs.statSync(a).mtimeMs || a.localeCompare(b))[0];
}

export function demoEvidence(root) {
  let source;
  try {
    const file = latest(path.join(root,"episodes"));
    if (!file) return {reason:"No local demo"};
    source = path.relative(root,file);
    const folder = path.dirname(file), d = json(file);
    const video = path.resolve(folder,d.stage,"video");
    if (!video.startsWith(folder+path.sep) || !fs.statSync(path.join(video,"index.html")).size ||
        verifyDemoEngine(path.join(root,"channel/h3/engine"),path.join(video,"assets/h3"))!==d.engine)
      return {source,reason:"Demo engine mismatch or missing build"};
    // compileFresh writes beside demo.json. Scenes built through
    // compilePartDemo keep their source report under source/.
    const reports = [folder,path.join(folder,"source")]
      .map(base=>path.join(base,"compile_report.json")).filter(file=>fs.existsSync(file));
    if (reports.length!==1) return {source,reason:"Missing or ambiguous compilation report"};
    const report = json(reports[0]);
    const stages = report.stages.filter(s=>s.scene===d.scene);
    const [s] = stages;
    if (!/^H3-E\d{3}$/.test(d.episode) || !positive(d.scene) || report.episode!==d.episode ||
        stages.length!==1 || s.kept || s.id!==path.basename(d.stage) || !Number.isFinite(d.duration) ||
        !(d.duration>0) || !Number.isFinite(s.start) || !Number.isFinite(s.end) ||
        Math.abs(s.end-s.start-d.duration)>0.01) return {source,reason:"Unmatched compilation"};
    const dialogue = positive(d.dialogue) && s.speech===d.dialogue;
    return {source,episode:d.episode,scene:d.scene,engine:d.engine,verified:{
      shots:positive(d.shots) && s.shots===d.shots && s.cam_errors===0,
      dialogue,visemes:dialogue && d.dialogue===d.visemes}};
  } catch {
    return {source,reason:"Demo or engine evidence unavailable. Check the latest local build."};
  }
}
