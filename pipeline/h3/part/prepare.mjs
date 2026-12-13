import fs from "node:fs";
import path from "node:path";
import { readJson,writeJson } from "../../lib/common.mjs";
import { carryCharacters } from "./characters.mjs";
import { carryRooms } from "./rooms.mjs";
import { verifyHandoff } from "./handoff.mjs";
import { custodyContinuity } from "../pilot/e902-continuity.mjs";
import { dressRooms,directCustodyPart } from "../pilot/e902-direction.mjs";

function readStage(base,place,source,metadata) {
  const dir = source ?? path.resolve(base,place.dir);
  const load = name => readJson(path.join(dir,name+".json"));
  const scene = load("scene"),world = load("world"),cast = load("cast");
  const info = metadata.stages.find(m => m.id === place.id);
  if (!info || info.kept || scene.compiled?.scene !== info.scene || scene.compiled.episode !== metadata.episode)
    throw new Error("Expected freshly compiled stage " + place.id);
  const room = world.city?.layout && info.place ?
    JSON.stringify([world.city.layout,world.city.origin,info.place,Object.keys(world.rooms ?? {}).sort()]) : place.id;
  return { id:place.id,dir,scene,world,cast,room };
}

function writeStage(base,stage,place) {
  const dest = path.join(base,"directed",stage.id);
  fs.mkdirSync(dest,{recursive:true});
  for (const folder of ["audio","textures"]) {
    const source = path.join(stage.dir,folder);
    if (fs.existsSync(source)) fs.cpSync(source,path.join(dest,folder),{recursive:true});
  }
  for (const key of ["scene","cast","world"]) writeJson(path.join(dest,key+".json"),stage[key]);
  place.dir = "./directed/"+stage.id;
}

export async function preparePart(input,compiled,target,part,custody) {
  const episode = readJson(path.join(input,"episode.json"));
  const timeline = readJson(path.join(input,"timeline.json"));
  const meta = readJson(path.join(compiled,"compile_report.json"));
  if (timeline.estimated || episode.episode_id !== meta.episode) throw new Error("Recorded episode required");
  const name = "p"+String(part).padStart(2,"0");
  const base = path.join(compiled,name), dest = path.join(target,"h3",name);
  const manifest = readJson(path.join(base,"h3_episode.json"));
  const pilot = meta.episode === "H3-E902" && part === 1;
  if (pilot && !custody) throw new Error("Missing current custody take");
  const stages = manifest.places.map((p,i) => readStage(base,p,i === 0 ? custody : null,meta));
  const roster = ["you",...(episode.front?.supporting ?? []).map(p => p.id)];
  for (const stage of stages) {
    const number = stage.scene.compiled.scene;
    const entry = episode.front?.continuityChanges?.[number];
    stage.changes = {...entry?.actors};
    stage.transfers = entry?.items;
    if (entry?.room) stage.room = entry.room;
    for (const person of [episode.front?.protagonist,...(episode.front?.supporting ?? [])]) {
      if (!person) continue;
      const id = person.id ?? "you";
      const lost = (person.wardrobeEvents ?? []).filter(e => e.scene === number && !e.at).flatMap(e => e.lose ?? []);
      if (lost.length) stage.changes[id] = {...stage.changes[id],lost};
    }
  }
  const cues = pilot ? custodyContinuity(stages) : episode.front?.continuity?.[part] ?? [];
  const characters = carryCharacters(stages,roster,timeline.entries,cues);
  if (pilot) dressRooms(stages);
  const rooms = carryRooms(stages);
  const handoff = pilot ? await verifyHandoff(stages[0],[{actor:"you",frame:48},{actor:"officer1",frame:96}]) : [];
  const direction = pilot ? directCustodyPart(stages,manifest,characters) : [];
  fs.mkdirSync(dest,{recursive:true});
  fs.cpSync(path.join(base,"audio"),path.join(dest,"audio"),{recursive:true});
  stages.forEach((s,i) => writeStage(dest,s,manifest.places[i]));
  writeJson(path.join(target,"episode.json"),episode);
  writeJson(path.join(dest,"h3_episode.json"),manifest);
  writeJson(path.join(dest,"continuity.json"),{ episode:meta.episode,part,characters,rooms,handoff,direction });
  return dest;
}
