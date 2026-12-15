// Direction for the locked E047 cut. No noun matching or inference across flashbacks.
import { pathToFileURL } from "node:url";
import { filmPlan } from "../venue/film-sets.mjs";
import { proposal, reviewRefs } from "./catalog.mjs";

export async function prepareProps(ep, props) {
  filmPlan(ep);
  if (ep.episode_id !== "H3-E047") throw new Error("No film prop direction for " + ep.episode_id);
  const inventory = {};
  for (const [prop,id] of [["timer","stopwatch"],["horn","megaphone"]]) {
    const p = props.find(p => p.prop === prop);
    const {file,hash,entry} = proposal(id);
    const {meta,build} = await import(pathToFileURL(file).href);
    if (p?.wanted !== id || p.id || meta.id !== id || meta.status !== "review" || typeof build !== "function" ||
        !entry.anchors.every(a => meta.anchors.includes(a)) ||
        !Object.keys(entry.variants).every(v => meta.params.variant.list.includes(v)) ||
        !entry.states.every(v => meta.params.state.list.includes(v)))
      throw new Error("Review E047 film prop contract for " + id);
    inventory[prop] = { id, sha256:hash, status:meta.status };
  }
  return { inventory, direct:(scene, lines, posAt) => direct(scene, lines, posAt, inventory) };
}

function direct(scene, lines, posAt, inventory) {
  const n = scene.compiled.scene;
  const bindings = [];
  const cues = new Set();
  function at(id, fraction = 0.5) {
    const l = lines.find(l => l.id === id);
    if (!l || !(l.b > l.a && l.a >= -0.001 && l.b <= scene.duration + 0.001))
      throw new Error("Missing or out-of-range film prop cue " + id + " in scene " + n);
    cues.add(id);
    return Math.max(0, +(l.a + (l.b-l.a)*fraction).toFixed(3));
  }
  function add(prop, variant, spec) {
    const ref = inventory[prop === "depot_horn" ? "horn" : prop];
    const transfers = [];
    for (const st of spec.attach) {
      if (st.actor && !scene.actors[st.actor]) throw new Error("Missing actor " + st.actor + " for " + prop);
    }
    for (let i=1; i<spec.attach.length; i++) {
      const prev = spec.attach[i-1], next = spec.attach[i];
      if (!prev.actor || !next.actor || next.actor === prev.actor) continue;
      const [x,z] = posAt(prev.actor,next.t), [u,v] = posAt(next.actor,next.t);
      const distance = Math.hypot(x-u,z-v);
      if (!Number.isFinite(distance)) throw new Error("Invalid handoff positions for " + prop);
      const transfer = {from:prev.actor,to:next.actor,cue:next.t,metres:+distance.toFixed(2)};
      if (distance > 1.35) {
        const cuts = scene.camera.shots.map(s=>s.t0).filter(t=>t>prev.t && Math.abs(t-next.t)<=1.5);
        const cut = cuts.sort((a,b)=>Math.abs(a-next.t)-Math.abs(b-next.t))[0];
        next.t = cut ?? next.t;
        next.blend = 0;
        transfer.rehearsal = cut == null ? "reblock" : "cut";
      }
      transfers.push({...transfer,t:next.t});
    }
    const state = n >= 7 ? "worn" : "new";
    scene.items.push({ id:ref.id, name:prop, params:{variant,state,seed:1}, ...spec });
    bindings.push({ ...ref, prop, variant, cues:[...cues], transfers });
    cues.clear();
  }
  finishExisting(scene);
  if (n === 1 || n >= 4) add("timer","meet",watch(n,at));
  const horn = loudhailer(n, at, posAt);
  if (horn) add(n === 50 ? "depot_horn" : "horn", n === 50 ? "depot" : "portable", horn);
  scene.compiled.filmProps = bindings;
  reviewRefs(scene);
  return bindings;
}

const hand = (t, actor, aim = false) => ({ t, mode:"hand", actor, hand:"L", aim, aimPitch:0, blend:0.3 });
const wrist = t => ({ t, mode:"stow", actor:"you", mount:"wrist_l", mountAnchor:"wrist", blend:0.3 });
const sling = t => ({ t, mode:"stow", actor:"you", mount:"shoulder_r", mountAnchor:"strap",
  offset:[0.22,-0.09,0.18], rot:[0,0,Math.PI], blend:0.4 });
const press = (a,b,d) => [[a,0],[a+0.06,d,"smooth"],[b-0.06,d],[b,0,"smooth"]];

function watch(n,at) {
  const attach = n === 4 ? [hand(at("s1_080",0.35),"nell"),wrist(at("s1_081",0.35))] : [wrist(0)];
  const alarmLine = {5:"s1_101",46:"s9_007",50:"s9_084"}[n];
  const startLine = {4:"s1_081",46:"s9_003",49:"s9_071"}[n];
  const screen = {mode:"stopwatch"};
  const spec = {attach,screen};
  if (startLine) {
    screen.start = at(startLine,0.72);
    screen.seconds = n === 46 ? 600 : 1200;
    spec.joints = {start:press(screen.start-0.1,screen.start+0.12,0.003)};
  }
  if (alarmLine) screen.alarm = at(alarmLine,0.15);
  if (n === 46) screen.jump = at("s9_004",0);
  if (n === 38) for (const id of ["s7_044","s7_056","s7_057"]) at(id);
  if (n === 52) {
    screen.running = at("s10_027");
    at("s10_047");
  }
  return spec;
}

function loudhailer(n,at,posAt) {
  if (n === 4) return {
    attach:[hand(0,"ray"),hand(at("s1_064"),"you",true),sling(at("s1_080",0))],
    joints:{talk:press(at("s1_068",0.05),at("s1_068",0.98),0.005)},
  };
  if ([1,5,6].includes(n)) return {attach:[sling(0)]};
  if (n === 7) {
    const talk = press(at("s1_114",0.05),at("s1_114",0.98),0.005);
    const hang = sling(at("s1_116",0));
    at("s1_120");
    return {attach:[hand(0,"you",true),hang], joints:{talk}};
  }
  if (n === 31) {
    at("s5_051");
    at("s5_064");
    return {attach:[{t:0,mode:"world",pos:[-14.15,0.986,59.49],rot:[0,0,Math.PI/2]}]};
  }
  if (n !== 50) return null;
  const give = at("s9_087"), raise = at("s9_089",0.1), drop = at("s9_094",0.05), end = at("s9_094",0.95);
  const [x,z] = posAt("you",drop);
  const floor = (t,dx,spin,blend) => ({t,mode:"world",pos:[x+dx,0.11,z-0.38],rot:[0,spin,Math.PI/2],blend});
  return {attach:[hand(0,"hale"),hand(give,"you"),hand(raise,"you",true),
    floor(drop,0.26,0,0.28),floor(drop+0.28,0.98,1.25,Math.max(0.1,end-drop-0.28))]};
}

// Do not recolour unrelated stationery, handsets, or the other five coaches.
function finishExisting(scene) {
  const looks = {ink:["paperwork","marker",4], book:["paperwork","notebook",8], depot_set:["radio","walkie",3]};
  for (const item of scene.items) {
    const look = Object.hasOwn(looks,item.name) && looks[item.name];
    if (look && item.id === look[0] && item.params?.variant === look[1]) item.params.seed = look[2];
    if (item.id === "paperwork" && item.name === "ink" && item.params?.variant === "marker")
      item.params.finish = "black-white-cap";
    if (item.kit?.id === "radio" && item.kit.variant === "walkie" && item.at?.actor === "nell")
      item.kit.params = {...item.kit.params,seed:3};
  }
  const n = scene.compiled.scene;
  if (![1,4,5,39,40,43,44,45,49,50,51,52].includes(n)) return;
  const coach = scene.vehicles?.find(v => v.id === (n === 50 || n === 51 ? "bus6" : "bus1"));
  if (coach?.model?.id === "bus" && coach.model.variant === "coach")
    Object.assign(coach.model,{seed:6,routeNumber:6});
}
