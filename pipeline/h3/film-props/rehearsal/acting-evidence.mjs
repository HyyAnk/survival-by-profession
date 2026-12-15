import { actingErrors } from "../../compile/film-acting/contract.mjs";

const visible=v=>Array.isArray(v) && v.length===3 && v.every(n=>Number.isFinite(n) && Math.abs(n)<=1);
const vector=v=>Array.isArray(v) && v.length===3 && v.every(Number.isFinite);

function verifySupport(h,sample) {
  const rows=[];
  for(const t of [h.t0-.22,h.press+.25,h.t1+.4]) {
    const r=sample(t);
    for(const [id,side,bench] of [[h.actor,"R",true],[h.other,"L",false],[h.actor,"L",false],[h.other,"R",false]]) {
      if(t===h.press+.25 && !(bench || id===h.other && side==="L")) continue;
      const ref=r.support?.find(s=>s.id===id && s.side===side);
      if(ref?.bench!==bench || !vector(ref.point) || !Number.isFinite(ref.gap) ||
        Math.abs(ref.gap)>(bench?.0015:.003) || !Number.isFinite(ref.bend) || ref.bend<0 || ref.bend>60)
        throw Error("Check resting wrist and support at "+t+" for "+id+" "+side);
      rows.push(ref);
    }
  }
  return {count:rows.length,maxGap:Math.max(...rows.map(r=>Math.abs(r.gap))),image:sample(h.t0-.22).image};
}

function verifyFingers(h,sample) {
  const press=sample(h.press).fingers, hook=sample(h.fingers.hook);
  const before=sample(h.press-.3).fingers, end=sample(h.release+.7).fingers;
  if(!(before?.button>.01 && before.travel===0 && end?.little>.08 && end.travel===0))
    throw Error("Missing approach or release");
  for(const time of [h.press,h.press+.25,h.fingers.lift]) {
    const f=sample(time).fingers;
    if(f?.finger!==(h.fingers.pressFinger??"index") || !Number.isFinite(f.depth) || Math.abs(f.depth)>.001 ||
      !Number.isFinite(f.button) || !(f.button>=0 && f.button<=.002) ||
      f.travel!==.003 || time===h.press && !visible(f.cap)) throw Error("Check pressing finger and moving button");
  }
  for(const time of [h.fingers.hook,h.release]) {
    const f=sample(time).fingers;
    if(!visible(f?.joint) || !Number.isFinite(f.little) || Math.abs(f.little)>.0015 ||
      !(f.overlap>.01) || f.travel!==0) throw Error("Check little finger link");
  }
  for(let i=1;i<=9;i++) for(const t of [h.fingers.hook-i/24,h.release+i/24]) {
    const f=sample(t).fingers;
    if(!Number.isFinite(f?.little) || f.little<-.0015 ||
      f.wristDegrees?.length!==2 || !f.wristDegrees.every(n=>n>=0 && n<65))
      throw Error("Check finger penetration and wrist bend");
  }
  return {finger:press.finger,button:press.button,depth:press.depth,travel:press.travel,little:hook.fingers.little,
    overlap:hook.fingers.overlap,release:end.little,image:hook.image};
}

export function verifyHold(plan,record,source,imageExists) {
  const h=plan.hold;
  if(!h || record?.source!==source || record.reverseSeek!==true || !Array.isArray(record.samples))
    throw Error("Missing or stale acting frames");
  const sample=t=>{
    const r=record.samples.find(k=>Math.abs(k.time-t)<.001);
    if(!r || !/^s\d+-hold-\d+\.jpg$/.test(r.image) || !imageExists(r.image) ||
      !vector(r.actor?.forward) || !vector(r.other?.forward) || !vector(r.actor.seat) || !vector(r.other.seat) || !Number.isFinite(r.gap))
      throw Error("Missing performance sample at "+t);
    return r;
  };
  const press=sample(h.press), end=sample(h.t1-.25);
  const fingers=h.fingers && verifyFingers(h,sample);
  const support=fingers && verifySupport(h,sample);
  if(!fingers && (!visible(press.wrist) || press.gap<.015 || press.gap>.1 || end.gap<.18))
    throw Error("Check watch contact and release");
  const replies=[];
  for(const c of plan.cues.filter(k=>k.role==="hear" && k.t0>h.t0 && k.t0<h.t1)) {
    const key=c.actor===h.actor?"actor":"other";
    const start=sample(c.t0), response=sample(c.t0+.62);
    const axis=start.other.seat[2]-start.actor.seat[2];
    const direction=Math.sign(axis)*(key==="actor"?1:-1);
    const change=direction*(response[key].forward[2]-start[key].forward[2]);
    if(!Number.isFinite(change) || change<.12 || direction*response[key].forward[2]<.35)
      throw Error("Missing turn toward seated partner at "+c.line);
    replies.push({line:c.line,actor:c.actor,image:response.image,inFrame:visible(response[key].head)});
  }
  return {gap:press.gap,image:sample(h.press+.25).image,releaseGap:end.gap,replies,fingers,support};
}

export function verifyActing(scene,stage) {
  if(!stage.acting && !scene.filmActing) return;
  const cues=scene.filmActing?.cues??[];
  if(actingErrors(scene).length || stage.acting?.cues!==cues.length ||
    stage.acting.lines!==new Set(cues.map(c=>c.line).filter(Boolean)).size ||
    JSON.stringify(stage.acting.hold)!==JSON.stringify(scene.filmActing?.hold))
    throw Error("Acting plan and stage disagree for "+stage.id);
  return stage.acting;
}

export function actingNotes(scenes) {
  const directed=scenes.filter(s=>s.acting);
  if(!directed.length) return [];
  const sum=key=>directed.reduce((a,s)=>a+s.acting[key],0);
  const lines=["## Diễn xuất nhân vật","",
    directed.filter(s=>s.acting.cues).length+" cảnh có "+sum("cues")+" nhịp diễn, trong đó "+sum("lines")+
    " câu thoại có chỉ dẫn mới. Các số này tính theo dữ liệu biên dịch.",""];
  for(const {hold:h,scene} of directed) if(h) {
    const f=h.fingers, mm=n=>(n*1000).toFixed(1);
    lines.push("### S"+scene+" · Dừng đồng hồ","",f?
      "Đỉnh lưới "+(f.finger==="thumb"?"ngón cái":"ngón trỏ")+" gần tâm nút nhất cách "+mm(f.button)+" mm. Nút đi xuống "+mm(f.travel)+
      " mm. Khoảng hở ước tính giữa hai ngón út là "+mm(f.little)+" mm khi móc và "+mm(f.release)+
      " mm sau khi rời 0,7 giây. Tua ngược khớp mốc bấm.":
      "Tâm bàn tay cách tâm dây đeo "+(100*h.gap).toFixed(1)+" cm khi bấm và "+(100*h.releaseGap).toFixed(1)+
      " cm sau khi rời tay. Tua ngược cho cùng tư thế tại mốc bấm. Chưa đo tiếp xúc từng ngón.","",
      "![Tay và đồng hồ](frames/"+h.image+")","",...(f?["![Móc ngón út](frames/"+f.image+")",""]:[]),
      "Hướng đầu người nghe được đo sau 0,62 giây. Cảnh cận có thể giữ người nghe ngoài khung hình.","");
    if(h.support) lines.push("Đã đo "+h.support.count+" điểm tựa trên ghế và đùi. Độ lệch lớn nhất "+
      mm(h.support.maxGap)+" mm.","","![Tư thế nghỉ](frames/"+h.support.image+")","");
    for(const r of h.replies) lines.push("- "+r.line+" · "+r.actor+" · ["+
      (r.inFrame?"trong hình":"ngoài hình")+"](frames/"+r.image+")");
    lines.push("");
  }
  return lines;
}
