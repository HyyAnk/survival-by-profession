import {readScene,visualLine} from "./beats.mjs";
import {barPlace,placeOfBar} from "../../lib/atlas-sites.mjs";
import {VERBS,NEGATED} from "../compile/lexicon.mjs";
import {detectSceneVehicles} from "../compile/vehicles.mjs";
import {clips} from "./capabilities.mjs";

const text = value=>typeof value==="string" && value.trim();
const emotion = /\b(afraid|angry|anxious|panicked|terrified|relieved|furious|calm|ashamed|hopeful|grieving)\b/i;
function readLines(scene) {
  for (const line of scene.lines) {
    const {id,manner,speaker} = line;
    const low = line.text.toLowerCase();
    if (manner) scene.emotions.push({line:id,who:speaker,value:manner});
    if (line.direction?.spatial) {
      const s=line.direction.spatial;
      scene.actions.push({line:id,cues:s.give?["walk","hand_over"]:["walk"],text:line.text,spatial:s});
      continue;
    }
    if (line.dialogue || NEGATED.test(low)) continue;
    const mood = /\byou (?:feel|are|look) (\w+)/.exec(low)?.[1];
    if (mood && emotion.test(mood)) scene.emotions.push({line:id,who:"you",value:mood});
    const cues = [...new Set(VERBS.filter(v=>v.re.test(low)).flatMap(clips))];
    if (cues.length) scene.actions.push({line:id,cues,text:line.text});
  }
}

function direct(scene,part,index,note) {
  const beat = part?.scenes[index];
  const cue = beat?.day===scene.day ? beat.action : null;
  const evidence = new Set([scene.bar.id,scene.castLine?.id,...scene.lines.map(l=>l.id)].filter(Boolean));
  if (note) {
    if (Object.keys(note).some(k=>!["n","intent","events","requirements","features","beats"].includes(k)) ||
        note.intent!==undefined && !text(note.intent)) throw new Error("Invalid direction at scene "+scene.n);
    for (const event of note.events??[]) {
      if (!evidence.has(event.line) || scene.cutaway ||
          Object.keys(event).some(k=>!["line","domain","subject","field","before","value"].includes(k)))
        throw new Error("Invalid event or source line at scene "+scene.n);
      scene.events.push(event);
    }
  }
  return {intent:note?.intent??cue??scene.castLine?.stage??null,
    source:note?.intent?"agent":cue?"plan":scene.castLine?.stage?"stage":"unresolved",
    turn:part?.turn,rhythm:part?.rhythm,setupPayoff:part?.setupPayoff,
    ...(note?.beats?{beats:note.beats}:{}),stage:scene.castLine?.stage,show:scene.castLine?.show};
}

export function sceneMap(ep,plan,notes=[]) {
  const scenes = [], skip = new Set([ep.roles?.scorecard,ep.roles?.coda].filter(n=>n!=null));
  for (const line of ep.lines) {
    if (skip.has(line.segment) || line.kind==="held") continue;
    if (line.kind==="bar" && !line.recap) {
      const entry = placeOfBar(ep.front,line.text);
      scenes.push({n:line.scene,part:line.part,day:line.day??line.memory_day??line.cold_day??line.exhibit_day??null,
        bar:line,place:barPlace(line.text),site:entry?.site??null,
        cutaway:!!(line.memory||line.cold||line.exhibit||line.prologue),cast:[],lines:[],actions:[],emotions:[],events:[]});
    }
    const scene = scenes.at(-1);
    if (!scene || line.scene!==scene.n) continue;
    if (line.kind==="cast") {
      scene.castLine = line;
      scene.cast = line.cast.items;
    }
    if (["narration","action","camera","stage"].includes(line.kind)) scene.lines.push(visualLine(line));
  }
  if (!Array.isArray(notes) || new Set(notes.map(row=>row.n)).size!==notes.length ||
      notes.some(row=>!scenes.some(s=>s.n===row.n))) throw new Error("Orphan or duplicate scene direction");
  const counts = new Map();
  for (const scene of scenes) {
    const part = plan?.parts.find(p=>p.part===scene.part);
    const index = counts.get(scene.part)??0;
    if (!scene.cutaway) counts.set(scene.part,index+1);
    const note = notes.find(row=>row.n===scene.n);
    readLines(scene);
    scene.reading = readScene(scene,ep.front);
    const vehicles = detectSceneVehicles({scene:{...scene,cast:scene.castLine},front:ep.front,
      entry:placeOfBar(ep.front,scene.bar.text),placeName:scene.place});
    scene.vehicles = vehicles.vehicles.map(({castWho,castState,model,role})=>({castWho,castState,model,role}));
    scene.nonRoadNotice = vehicles.nonRoadNotice;
    scene.direction = direct(scene,scene.cutaway?null:part,index,note);
    scene.requirements = note?.requirements??[];
    scene.features = note?.features??[];
  }
  return scenes;
}
