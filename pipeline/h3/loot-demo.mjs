import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, writeJson } from "../lib/common.mjs";
import { compileLoot } from "./compile/loot.mjs";
import { stage, camera, person, box } from "./wave9/stages.mjs";

export function supplyRun() {
  const fixtures = [
    {id:"cab",kit:{id:"furniture",variant:"filing_cabinet"},pos:[0,0,0]},
    {id:"shelf",kit:{id:"furniture",variant:"bookcase"},pos:[-1.18,0,-.43]},
    {id:"desk",kit:{id:"furniture",variant:"desk"},pos:[1.14,0,-.58]},
  ];
  const items = [
    {id:"pack",kit:{id:"bag",params:{color:"#977043"}},at:{actor:"you",mount:"pack"},opening:.32},
    {id:"tin",kit:{id:"food_can",variant:"can"},at:{place:"cab",slot:"drawer_1",offset:[.065,.17,.097],rot:[0,0,Math.PI/2]},fillWeight:.19},
    {id:"water",kit:{id:"bottle",variant:"water"},at:{world:[1.43,0,.68]},fillWeight:.36},
    {id:"paper",kit:{id:"paperwork",variant:"notebook"},at:{place:"desk",slot:1}},
  ];
  const cues = [
    {place:"cab",items:["tin"],search:true,mood:"listen",close:"fast"},
    {op:"stow",item:"tin",pocket:"cargo"},
    {op:"pickup",item:"water",posture:"squat"},
    {op:"react",mood:"examine"},
    {op:"open",bag:"pack"},
    {op:"stow",item:"water",bag:"pack"},
    {op:"draw",item:"tin",pocket:"cargo"},
    {op:"stow",item:"tin",bag:"pack"},
    {op:"close",bag:"pack"},
    {op:"move",bag:"pack",position:"back"},
  ];
  const walls = [
    box([-3.12,1.58,1.8],[.16,3.21,5.71],"#71817d"),
    box([-3.021,.41,1.79],[.04,.83,5.64],"#3d5453"),
    box([-2.992,.877,1.82],[.048,.035,5.65],"#c5aa7e"),
    box([.26,1.559,4.44],[6.52,3.17,.109],"#778881"),
    box([.274,.411,4.359],[6.48,.823,.042],"#304745"),
    ...[-2.16,-.43,1.28].flatMap(x=>[
      box([x,1.886,4.35],[1.46,1.08,.047],"#40515a"),
      ...[-.334,.334].map(dx=>box([x+dx,1.888,4.305],[.606,.938,.033],"#a4bcc0"))]),
    box([0,1.52,-1.15],[9,3.1,.12],"#74837d"),
    box([0,.42,-1.061],[8.88,.82,.052],"#3a5657"),box([0,.85,-1.045],[8.78,.04,.065],"#cfa97d"),
    ...[-2.12,2.45,3.92].map(x=>box([x,1.48,-.951],[.105,3,.11],"#334448"))];
  const data = stage("Inventory • Supply room",40,{you:person([{t0:0,clip:"idle_alert"}])},walls,[]);
  const {scene,cast} = data;
  scene.actors.you.motion.contactBalance = true;
  Object.assign(cast.actors.you,{jacket:"#bd5638",trousers:"#304354",hairColor:"#382b29",expr:"focused"});
  const {end} = compileLoot(scene,{fixtures,items,cues});
  const duration = scene.duration = Math.ceil(end+.65);
  const at = clip => scene.actors.you.motion.segs.find(s=>s.clip===clip).t0;
  const take=at("take_drawer"), walk=at("walk"), pick=at("loot_pick_squat"), examine=at("loot_examine");
  const slip=at("pack_slip"), open=at("pack_open"), wear=at("pack_wear");
  scene.camera.shots = [
    camera(0,take,[2.43,1.75,2.153],[0,1,.44],[2.3,1.72,1.91],[0,1.03,.43]),
    camera(take,walk,[1.94,2.19,.89],[0,1.19,.55],[2.04,1.89,.75],[0,1.15,.55]),
    camera(walk,pick,[3.4,1.56,3.42],[.7,.95,.59]),
    {...camera(pick,examine,[4.01,1.33,.06],[1.34,.83,.96]),beat:"Recover the water bottle"},
    {...camera(examine,slip,[2.66,1.64,-.87],[1.31,1.2,.9]),beat:"Check the seal"},
    camera(slip,open,[3.66,1.57,.22],[1.32,1.14,1]),
    camera(open,wear,[2.84,1.91,-.38],[1.32,1.18,.82],[3.04,1.82,-.36],[1.32,1.19,.82]),
    camera(wear,duration,[3.49,1.61,2.96],[1.36,1.04,1.05]),
  ];
  return data;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = path.join(ROOT,"episodes","_h3_loot");
  const start = performance.now();
  function log(level,step,msg) {
    const color = {INFO:"36",STEP:"1;34",OK:"32",ERROR:"1;31"}[level];
    const line = new Date().toISOString()+" ["+level+"] [STEP:"+step+"] "+msg;
    console.info(process.stdout.isTTY ? "\x1b["+color+"m"+line+"\x1b[0m" : line);
  }
  log("INFO","start","Rig D · local JSON · 1 scene · serial · 0 profiles · no browser");
  try {
    const data = supplyRun();
    for (const [key,value] of Object.entries(data)) writeJson(path.join(dir,key+".json"),value);
    log("STEP","1/1",dir+" · "+data.scene.duration+" s · "+data.scene.camera.shots.length+" shots");
  } catch (error) {
    process.exitCode = 1;
    log("ERROR","scene",error.message+" · check the cue and its source state");
  }
  log(process.exitCode?"ERROR":"OK","summary","total=1 success="+(process.exitCode?0:1)+" failed="+
    (process.exitCode?1:0)+" skipped=0 retries=0 ms="+Math.round(performance.now()-start));
}
