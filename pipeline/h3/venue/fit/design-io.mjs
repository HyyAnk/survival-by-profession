import fs from "node:fs";
import path from "node:path";
import {createHash,randomUUID} from "node:crypto";
import {ROOT,writeJson} from "../../../lib/common.mjs";
import {resolveItem} from "../../../lib/layout.mjs";
import {currentAtlas} from "../../../atlas/current/catalogue.mjs";
import {createCatalog} from "../catalog.mjs";
import {readScenes} from "./requirements.mjs";
import {productionDesign} from "./design.mjs";
import {designMarkdown} from "./design-report.mjs";

const digest=data=>createHash("sha256").update(JSON.stringify(data)).digest("hex");
const load=file=>JSON.parse(fs.readFileSync(file,"utf8").replace(/^\uFEFF/,""));
const atlas=path.join(ROOT,"channel/atlas");

function inventoryFor(ep) {
  const {units}=load(path.join(atlas,"venue_sets.json"));
  const catalog=createCatalog(units,currentAtlas());
  const inventory=new Map();
  const entries=[].concat(ep.front?.building_map??ep.building_map??[],ep.scenes??[]);
  for (const site of new Set(entries.map(e=>e.site).filter(Boolean))) {
    if (typeof site!=="string" || /[\\/:]/.test(site) || /^\.+$/.test(site))
      throw new Error("Invalid site identifier "+site);
    const options=units.filter(u=>catalog.sitesOf(u).includes(site)).map(u=>({
      id:u.id,name:u.name,must:u.must,
      module:fs.existsSync(path.join(ROOT,"pipeline/h3/compile/venues",u.id+".mjs")),
    }));
    const file=path.join(atlas,"sets",site,"_plan.json");
    const saved=fs.existsSync(file)?load(file):null;
    inventory.set(site,{units:options,plan:saved?{...saved,id:"canon-"+site,plan:saved.plan??saved}:null});
  }
  return inventory;
}

function assetInventory(ep) {
  return [].concat(ep.front?.props??[]).filter(p=>p && typeof p==="object").map(({id,item,name,look},i)=>{
    const model=resolveItem(item);
    const available=model.ok && fs.existsSync(path.join(atlas,"kit/models",model.item+".mjs"));
    return {id,name,look,item,source:"props["+i+"]",available,
      reason:available?null:model.why??"Missing model module",action:available?"verify-placement":"source-model"};
  });
}

function compiledStages(ep,dir,report,hash,fresh) {
  if (!report || report.episode!==ep.episode_id || !Array.isArray(report.stages))
    throw new Error("Expected a matching H3 compile report");
  const prior=report.productionDesign?.source;
  const bridge=ep.bridge?.sha256;
  if (!fresh && (prior?prior!==hash:!bridge || report.bridge?.sha256!==bridge))
    throw new Error("Stale or unverified compilation. Compile this episode before checking the sets.");
  const stages=new Map();
  const bars=new Map(readScenes(ep).map(s=>[s.n,s.bar?.text]));
  for (const stage of report.stages) {
    if (!Number.isSafeInteger(stage.scene) || stages.has(stage.scene) || !/^s\d+_[a-z0-9_]*$/.test(stage.id) ||
        Number(stage.id.split("_")[0].slice(1))!==stage.scene)
      throw new Error("Invalid or duplicate stage "+stage.id);
    const file=path.join(dir,"stages",stage.id,"world.json");
    const evidence=stage.kept?"kept":!bars.has(stage.scene) || stage.bar!==bars.get(stage.scene)?"unmatched":
      !fs.existsSync(file)?"missing-world":"compiled";
    const world=evidence==="compiled"?load(file):null;
    if (world && !Array.isArray(world.prefabs)) throw new Error("Invalid prefab inventory in "+stage.id);
    stages.set(stage.scene,{world,evidence,room:stage.plan?.room,gaps:(stage.gaps??[]).filter(g=>g.kind==="layout").map(g=>g.what)});
  }
  return stages;
}

export function planSets(ep,{stages=null,comparison}={}) {
  const directions=new Map((ep.bridge?.scenes??[]).map(s=>[s.n,s]));
  const scenes=readScenes(ep).map(s=>{
    const d=directions.get(s.n);
    return {...s,requirements:d?.requirements??s.requirements,timeline:d?.timeline??s.timeline};
  });
  return productionDesign({...ep,scenes},{inventory:inventoryFor(ep),assets:assetInventory(ep),stages,comparison});
}

export function writeDesign(ep,dir,{compilation,inspect=false}={}) {
  if (ep.method!=="H3" || !ep.episode_id) throw new Error("Expected an ingested H3 episode");
  const source=digest(ep);
  const report=inspect?load(path.join(dir,"compile_report.json")):compilation;
  const stages=inspect || compilation!==undefined ? compiledStages(ep,dir,report,source,!inspect) : null;
  const design=planSets(ep,{stages});
  for (const asset of design.assets) {
    const ref=report?.filmProps?.[asset.id];
    if (!asset.available && ref?.id===asset.item && ref.status==="review" && /^[a-f0-9]{64}$/.test(ref.sha256)) {
      const uses=report.stages.flatMap(s=>(s.filmProps??[]).filter(b=>b.id===ref.id && b.sha256===ref.sha256)
        .map(b=>({scene:s.scene,prop:b.prop,variant:b.variant})));
      asset.localReview={...ref,scenes:uses.filter(b=>b.prop===asset.id).map(b=>b.scene),uses};
      asset.action="review-local-model";
    }
  }
  const summary={source,phase:design.phase,status:design.status,...design.totals};
  const base=path.join(dir,"production-design");
  const tmp=base+"."+randomUUID()+".tmp";
  const md=designMarkdown(design,source);
  fs.mkdirSync(dir,{recursive:true});
  try {
    fs.writeFileSync(tmp,md,{flag:"wx"});
    writeJson(base+".json",{...design,source});
    fs.renameSync(tmp,base+".md");
  } finally {
    fs.rmSync(tmp,{force:true});
  }
  return summary;
}
