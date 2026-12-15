// Offline contact sheets. Run from the checkout with a new review directory.
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { installRigAssets } from "../../headless-rig.mjs";
import { HAND_SHAPE_ASSETS, CLAW_SHAPE_ASSETS } from "../../../../channel/h3/engine/assets.js";
import { clipCatalog, getClip } from "../../../../channel/h3/engine/clips/index.js";
import { sampleClip, clipTag } from "../../../../channel/h3/engine/motion.js";
import { applyTrackResult } from "../../../../channel/h3/engine/motion-track.js";
import { createFigure3 } from "../../../../channel/h3/engine/rig3.js";
import { views, handRaster } from "./hand-raster.mjs";

const started=performance.now();
function log(level,message) {
  const color={INFO:36,STEP:"1;34",OK:32,ERROR:"1;31"}[level];
  const line=new Date().toISOString()+" ["+level+"] [T:main] [STEP:hand-sheets] "+message;
  process.stderr.write((process.stderr.isTTY?"\x1b["+color+"m"+line+"\x1b[0m":line)+"\n");
}
const size=156, perPage=24;
const sides=["L","R"];
const builds=[{height:.91,build:"compact"},{height:1.09,build:"broad"}];
const root={x:0,y:0,z:0,yaw:0};
const bend=q=>2*Math.acos(Math.min(1,Math.hypot(q.w,q.y)))*180/Math.PI;

function choosePhase(clip) {
  const phases=new Set([.5,.15,.3,.7,.85]);
  if(Array.isArray(clip.hands)) clip.hands.forEach(([u],i)=>{
    const next=clip.hands[i+1]?.[0]??1;
    if(u<next) phases.add((u+next)/2);
  });
  let best;
  for(const u of phases) {
    const pose=sampleClip(clip,u), hands=clipTag(clip.hands,u);
    const angles=sides.map(s=>bend(pose.q["wrist"+s]));
    const focus=sides.some(s=>{
      const shape=typeof hands==="string"?hands:hands?.[s];
      return shape && !["open","fist","claw"].includes(shape);
    });
    const score=Math.max(...angles)+(focus?25:0);
    if(!best || score>best.score) best={u,pose,hands,score};
  }
  return best;
}

function sample(entry,figures,images) {
  const {u,pose,hands}=choosePhase(getClip(entry.name));
  const row={name:entry.name,phase:+u.toFixed(4),zombie:entry.zombie,shared:entry.shared,rigs:[]};
  for(const fig of figures) {
    applyTrackResult(fig,{root,pose});
    fig.setHands(fig.isZombie && entry.shared?"claw":hands??undefined);
    fig.root.updateMatrixWorld(true);
    const shapes=fig.getHands(), projections=[];
    const bends=sides.map(s=>+bend(fig["hand"+s].quaternion).toFixed(2));
    for(const camera of views) for(const s of sides) {
      const joint=fig["hand"+s],shape=fig.handShape(s,shapes[s]);
      if(!shape?.parent.visible || !shape.visible || !Number.isFinite(joint.matrixWorld.determinant()))
        throw Error(entry.name+" missing visible hand "+s);
      const {shade,...metrics}=handRaster(shape,joint,fig["elbow"+s],camera,size);
      images.push(shade);
      projections.push(metrics);
    }
    row.rigs.push({shapes,bends,projections});
  }
  return row;
}

async function run(output) {
  if(!output) throw Error("Supply a new output directory");
  const catalog=clipCatalog(), pages=Math.ceil(catalog.length/perPage);
  log("INFO","profiles=0 local CPU, workers=1, two views, two heights, "+catalog.length+" clips");
  mkdirSync(output);
  const restore=await installRigAssets(["fist","claw",...Object.values(HAND_SHAPE_ASSETS),...Object.values(CLAW_SHAPE_ASSETS)]);
  const temp=mkdtempSync(path.join(tmpdir(),"h3-hands-"));
  try {
    const rigs=[false,true].map(zombie=>builds.map(cfg=>createFigure3({...cfg,zombie},{cinematic:true,groupedHands:true})));
    const rows=[];
    for(let page=1;page<=pages;page++) {
      const images=[];
      for(const entry of catalog.slice((page-1)*perPage,page*perPage)) {
        const row=sample(entry,rigs[Number(entry.zombie)],images);
        row.page=page;
        rows.push(row);
      }
      writeFileSync(path.join(temp,page+".raw"),Buffer.concat(images));
      if(page===1 || !(page%5) || page===pages) log("STEP","Projected "+page+"/"+pages+" pages");
    }
    const index={size,perPage,builds,rows};
    writeFileSync(path.join(temp,"index.json"),JSON.stringify(index));
    const check=spawnSync("python",[path.join(import.meta.dirname,"hand-pages.py"),temp,output],{encoding:"utf8",windowsHide:true});
    if(check.error || check.status!==0) throw check.error??Error(check.stderr);
    const result=JSON.parse(readFileSync(path.join(output,"index.json"),"utf8"));
    if(result.rows.length!==catalog.length || result.images!==catalog.length*8) throw Error("Missing hand previews");
    log("OK","total="+catalog.length+" success="+rows.length+" failed=0 skipped=0 retries=0 images="+
      result.images+" elapsed="+((performance.now()-started)/1000).toFixed(1)+"s");
  } finally {
    restore();
    for(let i=1;i<=pages;i++) rmSync(path.join(temp,i+".raw"),{force:true});
    rmSync(path.join(temp,"index.json"),{force:true});
    rmdirSync(temp);
  }
}
run(process.argv[2]).catch(err=>{
  log("ERROR",err.message+" · Check rig assets, Python/Pillow and the new output path.");
  process.exitCode=1;
});
