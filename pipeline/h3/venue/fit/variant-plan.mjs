import {encloses} from "../lot-geometry.mjs";
import {validateNeed} from "./contract.mjs";

const max=(values,min)=>Math.max(min,...values);
const metres=n=>Math.ceil(n*100)/100;

function dimensions(group, setback) {
  const needs=group.requirements.filter(n=>n.priority==="required");
  for (const {kind,value,priority,id} of needs) validateNeed({kind,value,priority},id);
  const values=kind=>needs.filter(n=>n.kind===kind).map(n=>n.value);
  const has=kind=>values(kind).includes(true);
  const basement=has("hiddenBasement"), pool=has("rooftopPool"), transfer=has("interchange");
  const glass=has("glazedGallery");
  const atrium=has("atrium") || glass || values("sightline").length>0 || values("span").some(n=>n>1);
  const levels=max([...values("floors"),...values("span"),...values("sightline").flatMap(s=>[s.from,s.to])],
    atrium || transfer || pool || has("visibleStairs") ? 2 : 1);
  const models=values("display");
  if (models.length>1 && models.some(m=>JSON.stringify(m)!==JSON.stringify(models[0])))
    throw new Error("Several display sizes require separate visit layouts");
  const display=models[0], gap=max(values("clearance"),0);
  if (display && !display.height) throw new Error("Missing display height");
  if (pool && atrium) throw new Error("A combined pool and open atrium needs a dedicated plan");
  if (display && (levels>1 || basement)) throw new Error("A combined display and stair volume needs a dedicated plan");
  const sizes=values("roomSize");
  // Sphere framing keeps every corner in shot throughout a 360-degree orbit at a 60° vertical lens.
  const orbit=display ? metres(Math.hypot(display.width,display.depth,display.height)/(2*Math.sin(28*Math.PI/180))) : 0;
  const span=display ? 2*(orbit+setback) : 0;
  const height=metres(max([...values("clearHeight"),...sizes.map(r=>r.height||0),display?display.height+.8:0],3.4)+.2);
  // Two 160 mm perimeter walls plus 80 mm tolerance outside the clear dimensions.
  const width=metres(.4+max(sizes.map(s=>s.width),Math.max(pool?18:transfer?20:14,span,display?display.width+2*gap:0)));
  const depth=metres(.4+max(sizes.map(s=>s.depth),Math.max(transfer?18:14,span,display?display.depth+2*gap:0,
    levels>1 || basement ? 5.2+Math.ceil(height/.18)*.29 : 0)));
  if (levels>32 || width>300 || depth>300 || height>24) throw new Error("Requested volume exceeds blockout limits");
  return {levels,width,depth,height,basement,pool,transfer,glass,atrium,display,gap,orbit};
}

// The street door stays fixed while the plan slides laterally along its frontage.
function fitShell(shell,{width,depth,levels,height}) {
  if (!Array.isArray(shell.poly) || shell.poly.length<3 ||
      shell.poly.some(p=>!Array.isArray(p) || p.length!==2 || !p.every(Number.isFinite)))
    throw new Error("A finite shell polygon is required");
  if (levels>shell.floors || levels*height>shell.height) throw new Error("Requested levels or height exceed the shell");
  const door=shell.door??[0,0,0];
  if (door.length!==3 || !door.every(Number.isFinite) || door[1]!==0) throw new Error("Expected a ground-level street door");
  const [x,,z]=door;
  for (let i=0;i<=Math.ceil(width*5);i++) for (const sign of [-1,1]) {
    const a=x-width/2+sign*i/10;
    if (a>x-1.6 || a+width<x+1.6) continue;
    const rect=[a,z,a+width,z+depth];
    if (encloses(shell.poly,rect)) return rect;
  }
  throw new Error("No footprint fits the shell at its street entrance");
}

export function variantPlan(group, {basePlan,shell=basePlan?.shell,fixture=false,setback=1.5}={}) {
  if (basePlan && (basePlan.site!==group.site || basePlan.timeline && basePlan.timeline!==group.timeline || basePlan.venueId && group.venueId && basePlan.venueId!==group.venueId))
    throw new Error("Base plan identity mismatch");
  if (basePlan && shell!==basePlan.shell) throw new Error("Cannot replace an existing site's shell");
  if (!Number.isFinite(setback) || setback<.75) throw new Error("Invalid camera setback");
  const spec=dimensions(group,setback);
  if (!shell && (fixture || group.site.startsWith("test-"))) {
    if (basePlan) throw new Error("Missing shell on supplied base plan");
    shell={source:"fixture",lot:group.site,door:[0,0,0],poly:[[-24,0],[24,0],[24,48],[-24,48]],height:48,floors:12};
  }
  if (!shell || (shell.site && shell.site!==group.site)) throw new Error("Provide a matching shell for "+group.site);
  const rect=fitShell(shell,spec);
  const {levels,basement,pool,atrium,height,width,depth}=spec;
  const floors=[],verticalLinks=[];
  const main=group.scenes.find(s=>s.roomId)?.roomId ?? (pool?"entry":group.requirements.find(n=>n.kind==="room")?.value || "lobby");
  if (!/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(main)) throw new Error("A stable room id is required");
  for (let level=basement?-1:0;level<levels;level++) {
    const outdoor=pool && level===levels-1;
    const kind=level<0?"basement":outdoor?"deck":atrium?(level?"gallery":"atrium"):spec.transfer?"concourse":"hall";
    const id=level<0?"basement":level===0?main:outdoor?"roof":(atrium?"gallery_":"level_")+level;
    const room={id,kind,floor:level,rect:[...rect],name:id,words:[id,id+" entrance",id+" landing",id+" interior"],marks:[],furnish:false,outdoor,
      ...(kind==="gallery"?{atrium:main}:{}),...(kind==="atrium"?{span:levels}: {})};
    if (floors.length) verticalLinks.push({id:"stairs_to_"+id,kind:"stairs",rise:height,width:1.8,
      between:[floors.at(-1).rooms[0].id,id]});
    floors.push({level,elevation:level*height,rooms:[room],planBox:[...rect]});
  }
  const doors=[{id:"street",kind:"passage",wall:"back",state:"open",between:[main,"outside"],
    width:2.4,height:2.5,at:shell.door?.[0]??0}];
  const plan={site:group.site,category:basePlan?.category || group.venueId || "venue",venueId:group.venueId,
    shell:structuredClone(shell),floors,verticalLinks,doors,storeyHeight:height,size:[width,depth],windows:[],notes:[]};
  const sceneRooms=Object.fromEntries(group.scenes.map(s=>[s.scene,s.roomId ??
    (group.requirements.some(n=>n.source.scene===s.scene && n.kind==="rooftopPool" && n.value)?"roof":main)]));
  return {plan,sceneRooms,spec};
}
