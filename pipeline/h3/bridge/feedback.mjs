import {capabilities} from "./capabilities.mjs";
import {openPacket} from "./packet.mjs";
import {prioritize,featureRequests} from "./requests.mjs";

function level(entry) {
  if (!entry) return "unknown";
  if (!entry.engine) return "missing";
  if (!entry.compiler) return "engine";
  return entry.build ? "demo" : "compiler";
}

export function brief(query) {
  const {entries,proof,matches,compilerRevision} = capabilities(query);
  return {source:"live",scope:"Gợi ý cho người viết. Demo chỉ đo thao tác tại cảnh mẫu. Cần thử riêng cảnh của truyện.",
    levels:{missing:"Thiếu nguồn",engine:"Có nguồn, chưa thấy điểm gọi",compiler:"Có dấu hiệu trong mã biên dịch",
      demo:"Có số liệu ở cảnh mẫu"},
    compilerAvailable:!!compilerRevision,proof,
    entries:entries.map(e=>({id:e.id,level:level(e),...e.writing,
      ...(!e.writing ? {warning:"Thiếu hướng dẫn cho người viết"} : {})})),matches};
}

function changes(before,current) {
  const old = new Map(before.entries.map(e=>[e.id,e]));
  const live = new Map(current.entries.map(e=>[e.id,e]));
  const entries = [];
  for (const id of new Set([...old.keys(),...live.keys()])) {
    const a = old.get(id), b = live.get(id);
    const reasons = [];
    if (!a || !b) reasons.push(a ? "removed" : "added");
    else {
      if (a.revision && a.revision!==b.revision) reasons.push("source-or-guidance");
      if (a.engine!==b.engine || a.compiler?.symbol!==b.compiler?.symbol) reasons.push("integration");
      const engine = proof=>id==="wardrobe" ? proof?.wardrobe?.engine : proof?.engine;
      if (a.build!==b.build || a.build && engine(before.proof)!==engine(current.proof)) reasons.push("demo");
    }
    if (reasons.length) entries.push({id,from:level(a),to:level(b),reasons});
  }
  return {entries,compilerChanged:before.compilerRevision===undefined ? null :
    before.compilerRevision!==current.compilerRevision,
    incompleteBaseline:before.entries.some(e=>!e.revision)};
}

function compilerFeedback(report,packet) {
  const {id,scenes} = packet.data;
  if (report?.episode!==id || report.bridge?.sha256!==packet.sha256 || !Array.isArray(report.gaps) ||
      !Array.isArray(report.stages)) throw new Error("Expected compile report for this exact locked package");
  const rows = [], seen = new Set(), kept = [];
  const add = (gap,scene,stage)=>{
    if (!gap || typeof gap.kind!=="string" || typeof gap.what!=="string") throw new Error("Invalid compiler gap");
    rows.push({origin:"compiler",kind:gap.kind,what:gap.what,scene,stage,...(gap.line?{line:gap.line}:{}),priority:gap.priority==="story"?"story":"production"});
  };
  for (const stage of report.stages) {
    if (!scenes.some(s=>s.n===stage.scene) || seen.has(stage.scene) || typeof stage.id!=="string" ||
        !Array.isArray(stage.gaps)) throw new Error("Unknown, duplicate or invalid report scene");
    seen.add(stage.scene);
    if (stage.kept) kept.push(stage.scene);
    for (const gap of stage.gaps??[]) add(gap,stage.scene,stage.id);
  }
  // Top-level gaps are deduplicated across scenes. Preserve individual occurrences above.
  for (const gap of report.gaps)
    if (!rows.some(r=>r.kind===gap.kind && r.what===gap.what && r.stage===gap.first))
      add(gap,report.stages.find(s=>s.id===gap.first)?.scene,gap.first);
  return {rows,coverage:{compiledAt:report.compiled_at,kept,
    missing:scenes.map(s=>s.n).filter(n=>!seen.has(n))}};
}

export function feedback(packet,report) {
  const data = openPacket(packet);
  if (!Array.isArray(data.registry?.entries) || !Array.isArray(data.requests))
    throw new Error("Missing S5 registry or requests");
  const compiler = report===undefined ? undefined : compilerFeedback(report,packet);
  return compareNeeds(data,capabilities(),packet.sha256,compiler);
}

export function draftNeeds(data) {
  if (data.mode!=="preview") throw new Error("Expected a fresh preview");
  return compareNeeds(data,data.registry);
}

function compareNeeds(data,current,packageHash,compiler) {
  const {id,source,draftHash,scenes,registry} = data;
  const requests = data.requests.map(r=>({...r,origin:"script"}));
  // Legacy S5 omitted explicit requests when another scene had a successful demo.
  const features = featureRequests(scenes,registry);
  for (const feature of features) {
    const prior = requests.find(r=>r.kind==="feature" && r.scene===feature.scene &&
      r.line===feature.line && (r.id===feature.id || !r.id && r.what.startsWith(feature.id+" · ")));
    if (prior) prior.id = feature.id;
    else requests.push({...feature,origin:"script"});
  }
  const rows = prioritize([...requests,...(compiler?.rows??[])]).map(row=>{
    const scene = scenes.find(s=>s.n===row.scene);
    const item = row.kind==="feature" && row.id ? current.entries.find(e=>e.id===row.id) : null;
    return {...row,part:scene?.part,bar:scene?.bar.id,intent:scene?.direction.intent,
      ...(row.kind==="feature" && row.id ? {current:level(item),check:item?.writing?.limit} : {})};
  });
  return {id,mode:data.mode,rev:source.rev,source:source.sha256,draftHash,packageHash,coverage:compiler?.coverage,
    changes:changes(registry,current),proof:current.proof,requests:rows,review:rows.filter(r=>r.priority==="story")};
}
