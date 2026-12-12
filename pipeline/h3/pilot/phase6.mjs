import fs from "node:fs";
import path from "node:path";
import { readJson, writeJson } from "../../lib/common.mjs";
import { checkInserts } from "../compile/emphasis.mjs";
import { lensFor } from "../compile/optics.mjs";

// The recorded E902 blocking has known marks. Tripods are locked, only the aim pans.
// span is the minimum vertical field in metres at the nearer end of the pan.
export function custodyCoverage(duration) {
  const shots = [];
  const rooms = ["booking","cells"];
  function take(t0,intent,subjects,pos,look,span,end=look,room="booking",beat) {
    const range = p => Math.hypot(...p.map((v,i)=>v-pos[i]));
    const lens = lensFor(intent,span,Math.min(range(look),range(end)));
    shots.push({t0,t1:duration,intent,subjects,pos0:pos,pos1:pos,look0:look,look1:end,
      city:"keep",lens,cut:{room},...(beat ? {beat,emphasis:"detail"} : {})});
    if (shots.length>1) shots.at(-2).t1 = t0;
  }
  take(0,"travel",["you"],[1.65,1.85,3.17],[-2.7,1.02,0],2.45,[.44,1.04,0],"dock");
  take(3.25,"observe",["dead2","dead3"],[10.48,1.55,.55],[11.87,.99,-3.2],2.1);
  take(6.52,"action",["officer1","dead1","officer2"],[6.8,1.91,3.58],[6.4,1.09,.05],2.23);
  take(10.86,"geography",["you","pruitt","dead1"],[8.38,2.24,6.09],[5.15,1,.25],4.1,[7.04,1.03,.52],["dock","booking"]);
  take(18.3,"action",["constable","dead2","dead3"],[10.4,2.02,3.08],[12.01,.97,-1.97],3.1,[12.83,.62,-.64]);
  take(25.2,"geography",[],[15.51,1.64,1.21],[18.71,1.22,-1.72],2.98,undefined,"cells");
  take(27.51,"detail",[],[17.63,1.43,.41],[18,1.32,-1.79],.82,undefined,"cells","Hands through the open hatch");
  take(29.35,"observe",["pruitt","you"],[13.08,1.77,3.71],[9.86,1.14,1.65],2.15);
  take(34.7,"travel",["pruitt","you"],[6.86,1.86,5.14],[9.36,1.04,1.87],2.42,[8.07,1.02,1.56]);
  take(38.05,"action",["dead1","you"],[4.42,2.31,3.31],[7.14,1.04,.92],2.98);
  take(41.26,"action",["constable","dead2"],[9.39,2.15,-.56],[12.73,.83,-1.46],2.38,[12.87,.61,-1.83]);
  take(46.72,"action",["you","dead3"],[13.96,2.35,4.6],[11.77,.97,.68],3.03,[10.94,.96,1.17]);
  take(51.4,"travel",["dead4"],[15.04,1.73,1.22],[20.18,1.15,-1.55],2.64,[17.36,1.12,-.21],"cells");
  take(53.78,"travel",["dead4"],[10.58,1.55,.37],[17.94,1.02,-.12],3.99,[13.48,1.07,.56],rooms);
  take(56.24,"action",["dead4","you"],[12.27,1.8,5.48],[11.61,1.04,1.52],2.55,[10.53,1.04,2.33]);
  take(59.66,"observe",["officer1","officer2","dead1"],[8.31,1.81,3.21],[6.42,1.06,.02],2.25);
  take(62.88,"action",["you","dead5"],[10.48,1.96,-1.54],[13.12,1.04,1.34],3.39,[12.25,1,2.4],rooms);
  take(65.61,"dialogue",["pruitt","you"],[10.17,1.72,-1.89],[9.85,1.12,2.61],2.76,[11.06,1.16,3.1]);
  take(71.39,"travel",["you","pruitt"],[12.59,2.2,-3.09],[11.02,1.07,2.86],3.52,[12.73,.98,1.16]);
  take(77.94,"dialogue",["constable","you"],[10.46,1.41,-.9],[13.34,.92,-.62],2.09);
  checkInserts(shots,duration);
  return {fov:47,shots};
}

export function prepareSixth(takes) {
  const src = path.join(takes,"G"), dst = path.join(takes,"H");
  const scene = readJson(path.join(src,"scene.json"));
  const notes = readJson(path.join(src,"analysis.json"));
  if (notes.edit !== "G" || scene.compiled?.episode !== "H3-E902" ||
      scene.compiled.scene !== 1 || scene.duration !== 80.964)
    throw new Error("Review the E902 recording and G performance before applying camera marks");
  scene.camera = custodyCoverage(scene.duration);
  fs.mkdirSync(dst,{recursive:true});
  for (const name of ["world.json","cast.json","audio"])
    fs.cpSync(path.join(src,name),path.join(dst,name),{recursive:true});
  writeJson(path.join(dst,"scene.json"),scene);
  writeJson(path.join(dst,"analysis.json"),{...notes,edit:"H",previousEdit:"G"});
  return dst;
}
