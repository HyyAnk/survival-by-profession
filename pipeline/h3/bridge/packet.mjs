import {createHash} from "node:crypto";
import fs from "node:fs";

export const hash = bytes=>createHash("sha256").update(bytes).digest("hex");
export const seal = data=>({schema:"sbp.h3-bridge/2",sha256:hash(JSON.stringify(data)),data});

export function openPacket(packet) {
  const data = packet?.data;
  if (packet?.schema!=="sbp.h3-bridge/2" || !data || packet.sha256!==hash(JSON.stringify(data)) ||
      data.mode!=="locked" || !data.source?.approval || !data.source?.lock ||
      !/^H3-E\d{3}$/.test(data.id) || !Array.isArray(data.scenes) || !data.scenes.length)
    throw new Error("Invalid, changed or unlocked H3 bridge export");
  return data;
}

export function forIngest(file,md,parsed) {
  const packet = JSON.parse(fs.readFileSync(file,"utf8"));
  const data = openPacket(packet);
  const skip = [parsed.roles?.scorecard,parsed.roles?.coda].filter(n=>n!=null);
  const bars = parsed.lines.filter(l=>l.kind==="bar" && !skip.includes(l.segment) && !l.recap);
  if (parsed.method!=="H3" || data.id!==parsed.front.story_id || parsed.front.status!=="locked" ||
      data.source.sha256!==hash(md) || data.scenes.length!==bars.length ||
      bars.some((bar,i)=>bar.scene!==data.scenes[i].n || bar.id!==data.scenes[i].bar.id))
    throw new Error("Stale script or mismatched scene map for H3 bridge");
  const locations = new Map((data.venueInput?.scenes??[]).map(s=>[s.n,s]));
  const scenes = data.scenes.map(({n,part,direction,reading,emotions,actions,vehicles})=>({
    ...(locations.get(n)?.requirements?.length?{requirements:locations.get(n).requirements}:{}),
    ...(locations.get(n)?.timeline?{timeline:locations.get(n).timeline}:{}),
    n,part,direction,...(reading?{reading}:{}),emotions,actions,vehicles,changes:data.continuity.changes.filter(c=>c.scene===n),
    partStart:data.continuity.parts.find(p=>p.scene===n)?.start,
    binding:data.venues.visits.find(v=>v.scene===n)??null
  }));
  return {sha256:packet.sha256,source:data.source.sha256,scenes,start:data.continuity.start,requests:data.requests};
}
