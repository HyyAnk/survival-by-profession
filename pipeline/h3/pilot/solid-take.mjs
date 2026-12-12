import fs from "node:fs";
import path from "node:path";
import { readJson, writeJson } from "../../lib/common.mjs";

// Keep F as the reproducible comparison. Only the contact policy changes.
export function prepareSolidTake(takes) {
  const src=path.join(takes,"F"), dst=path.join(takes,"G");
  const scene=readJson(path.join(src,"scene.json"));
  const notes=readJson(path.join(src,"analysis.json"));
  if (notes.edit!=="F" || scene.compiled?.episode!=="H3-E902" || scene.compiled.scene!==1)
    throw new Error("Expected the E902 F performance");
  for (const actor of Object.values(scene.actors)) actor.motion.solidContacts=true;
  fs.mkdirSync(dst,{recursive:true});
  for (const name of ["world.json","cast.json","audio"])
    fs.cpSync(path.join(src,name),path.join(dst,name),{recursive:true});
  writeJson(path.join(dst,"scene.json"),scene);
  writeJson(path.join(dst,"analysis.json"),{...notes,edit:"G",previousEdit:"F"});
  return dst;
}
