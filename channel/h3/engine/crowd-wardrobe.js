import { outfitLook, TOPS, withGarmentCut } from "./wardrobe.js";
import { extraHair } from "./wardrobe-context.js";
import { crowdIdentity, variantIndex } from "./crowd-identity.js";
import { STREET_CUTS, ZOMBIE_STYLES } from "./zombie-looks.js";
import { mouthIndex } from "./zombie-mouth.js";

function styleSlot(member) {
  if (member.outfitSlot != null) return member.outfitSlot;
  const n=member.localIdx??0;
  // Break the parity shared by a grid's columns and the role distribution.
  return (n ^ (n>>>2) ^ (n>>>4)) & 1;
}

// Resolve ties once at spawn. Moving neighbours never change an established identity.
// Keep the authored palette, uniform, damage and promotion data intact.
export function separateLooks(members) {
  const cells = new Map(), width = 1.65;
  for (const m of members) {
    if (m.actorLook || (m.living && !m.outfit)) continue;
    const x = Math.floor(m.x0/width), z = Math.floor(m.z0/width);
    const count = m.outfit ? 2 : STREET_CUTS;
    const start = m.outfit ? styleSlot(m) : variantIndex(m,count);
    const costs = new Float32Array(count);
    for (let a=x-1; a<=x+1; a++) for (let b=z-1; b<=z+1; b++) {
      for (const other of cells.get(a+"/"+b) ?? []) {
        if (m.outfit !== other.outfit) continue;
        const d2 = (m.x0-other.x0)**2 + (m.z0-other.z0)**2;
        if (d2 < width*width) costs[other.outfitSlot ?? other.streetCut] +=
          (m.shirt === other.shirt ? 3 : 1) / (.05+d2);
      }
    }
    let pick = start;
    for (let i=1; i<count; i++) {
      const next = (start+i)%count;
      if (costs[next] < costs[pick]) pick = next;
    }
    if (m.outfit) m.outfitSlot = pick;
    else m.streetCut = pick;
    const key = x+"/"+z;
    if (!cells.has(key)) cells.set(key,[]);
    cells.get(key).push(m);
  }
}

// Both rig tiers share the same cut. Keep instance colours out of the batching key.
export function memberLook(member, markers=false) {
  const base=outfitLook({outfit:member.outfit});
  const top=TOPS.find(k=>base[k]);
  const slot=styleSlot(member);
  const id=member.outfit;
  let hash=2166136261;
  for (const c of id) hash=Math.imul(hash ^ c.charCodeAt(0),16777619);
  const index=((hash>>>8)+5*slot)%ZOMBIE_STYLES.length;
  const [hair,,hairColor]=ZOMBIE_STYLES[index];
  return withGarmentCut({
    ...base, ...(member.living ? extraHair(id, slot) : { hair, hairColor }),
    zMouth:(mouthIndex(null,id)+3*slot)%8, zTone:index%4, zCrack:index%6, zTear:index%6,
    clothingDamage:member.clothingDamage??0,
    [top]:markers?"#5e676d":member.shirt,
    ...(base.trousers && {trousers:markers?"#2d3548":member.trousers}),
    ...(!markers && {height:member.height}),
  }, member.wardrobeCut);
}

export function crowdWardrobe(members, base, cinematic) {
  const variants={living:[...base.living],dead:[...base.dead]};
  const slots=new Map();
  const identities=members.map(member=>{
    if (member.actorLook || (!member.wardrobeCut && (!cinematic || !member.outfit))) return crowdIdentity(member,base);
    const kind=member.living?"living":"dead";
    const original = member.outfit ? null : crowdIdentity(member, base);
    const shape = original?.key ?? [kind,member.outfit,styleSlot(member),member.clothingDamage??0].join("/");
    const key = member.wardrobeCut ? shape + "/" + member.wardrobeCut : shape;
    if(!slots.has(key)) {
      slots.set(key,variants[kind].length);
      variants[kind].push(original ? withGarmentCut(original.look, member.wardrobeCut) : memberLook(member,true));
    }
    const vi=slots.get(key);
    return {key,vi,look:variants[kind][vi]};
  });
  return {variants,identities};
}

export function farTailoring(material) {
  const previous=material.onBeforeCompile, key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+"|farWardrobe";
  material.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>\nattribute vec2 aCoat; varying vec3 vCoat;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\nvCoat=vec3(aCoat,position.y);");
    shader.fragmentShader=shader.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vCoat;")
      .replace("#include <color_fragment>",`#include <color_fragment>
        if(vCoat.x>0.5 && abs(abs(vCoat.z)-0.112)<0.034) diffuseColor.rgb=vec3(0.94,0.82,0.18);
        diffuseColor.rgb *= 1.0 - 0.052*vCoat.y;
      `);
  };
  return material;
}
