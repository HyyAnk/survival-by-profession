import {createHash} from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {reviewRefs} from "../catalog.mjs";
import {rehearsalErrors} from "./contract.mjs";
import {verifyActing,verifyHold,actingNotes} from "./acting-evidence.mjs";
import {motionPeaks,motionNotes,auditNotes,auditTable} from "./hand-motion.mjs";

const read=file=>JSON.parse(fs.readFileSync(file,"utf8"));
const digest=file=>createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const gap={pass:["contact",0.12],speak:["mouthGap",0.05],reach:["reachGap",0.1],ear:["earGap",0.14],pull:["loopSpan",0.2]};
const labels={pass:"Trao đồ",speak:"Nâng loa",reach:"Với tay",land:"Vật rơi",ear:"Đồng hồ sát tai",pull:"Kéo dây"};
const props={horn:"loa của Ray",timer:"đồng hồ",depot_horn:"loa bến xe",evan_radio:"bộ đàm"};

export function evaluateFrame(event,row,source,model) {
  if(!row || row.source!==source || row.kind!==event.kind || row.prop!==event.prop || row.time!==event.t)
    return "Thiếu ảnh hoặc cảnh đã thay đổi";
  if(row.inFrame!==true || row.blocked!==false) return "Kiểm tra đường nhìn";
  if(model==="grouped" && ["pass","pull","ear"].includes(event.kind)) {
    const h=row.hands;
    if(h?.length!==(event.kind==="ear"?1:2) || h.some(x=>!Number.isFinite(x.bend) || x.bend<0 || x.bend>65))
      return "Kiểm tra cổ tay";
    const near=(n,tol)=>Number.isFinite(n) && Math.abs(n)<=tol;
    if((event.kind==="pull" || event.mount==="wrist_l") &&
      (!near(row.mountError,.001) || row.mountErrors?.length!==(event.kind==="pull"?4:2) ||
       !row.mountErrors.every(n=>near(n,.001)))) return "Kiểm tra dây đeo khi nâng và hạ tay";
    if(event.kind==="pass") {
      if(event.mount) {
        const finger=event.pressFinger??"index", path=row.buttonPath;
        const gap=sample=>sample?.parts?.[finger];
        const contact=sample=>near(gap(sample),.002) && near(sample.depth,.001) &&
          sample.travel===.003 && sample.bend<65 && sample.parts.pad>.004;
        const pinched=hand=>near(hand?.casing?.index,.002) && near(hand.casing?.thumb,.002) && hand.casing.pad>-.002;
        if(row.leadIn!==undefined && (!Array.isArray(row.leadIn) || row.leadIn.length!==3 ||
          !row.leadIn.every((x,i)=>pinched(x) && near(x.time-event.t0-(i-1)*.04,.0001))))
          return "Kiểm tra thế kẹp khi bắt đầu nâng đồng hồ";
        if(finger==="index" && (!pinched(h[0]) || row.carry?.length!==6 ||
          !row.carry.every(x=>x?.bend>=0 && x.bend<65 && x.casing) ||
          !row.carry.slice(0,4).every(pinched) || row.carry.slice(4).some(x=>Object.values(x.casing).some(v=>v<-.002))))
          return "Kiểm tra hai mặt vỏ đồng hồ khi trao";
        return path?.length===4 && gap(h[0])>.006 && gap(path[0])>.01 && gap(path[1])<gap(path[0]) &&
          contact(row.press) && contact(path[2]) && gap(path[3])>.01 && path[3].travel===0
          ?null:"Kiểm tra ngón bấm và hành trình nút";
      }
      return h[0].shape==="cup" && h[1].shape==="grip" && near(h[1].parts?.pad,.003) &&
        near(h[1].parts?.thumb,.005)?null:"Kiểm tra tay cầm loa";
    }
    if(event.kind==="pull" && (h[1].shape!=="pinch" || !near(h[1].parts?.thumb,.003) ||
      !near(h[1].parts?.pad,.003))) return "Kiểm tra tay kẹp dây";
  }
  if(gap[event.kind]) {
    const [field,limit]=gap[event.kind];
    if(!Number.isFinite(row[field]) || row[field]<0 || row[field]>limit || (event.kind==="pull" && row[field]<0.08))
      return "Kiểm tra khoảng cách";
  }
  return null;
}

function measure(root,dir,stage) {
  if(!/^s\d+_[a-z0-9_]+$/.test(stage.id) || !stage.rehearsal || stage.kept)
    throw new Error("Expected a newly rehearsed stage "+stage.id);
  const file=path.join(dir,"stages",stage.id,"scene.json");
  const scene=read(file), source=digest(file);
  if(scene.compiled.scene!==stage.scene || scene.compiled.episode!=="H3-E047" ||
     JSON.stringify(scene.rehearsal??[])!==JSON.stringify(stage.rehearsal.events) || rehearsalErrors(scene).length)
    throw new Error("Stage / report mismatch "+stage.id);
  reviewRefs(scene);
  const acting=verifyActing(scene,stage);
  const hold=acting?.hold && verifyHold(scene.filmActing,
    read(path.join(root,"frames","s"+String(stage.scene).padStart(2,"0")+"-hold.json")),source,
    image=>fs.existsSync(path.join(root,"frames",image)));
  const probe=path.join(root,"frames",stage.id+".json");
  const rows=fs.existsSync(probe)?read(probe):[];
  const frames=stage.rehearsal.events.map((event,i)=>{
    const row=rows[i];
    const reason=evaluateFrame(event,row,source,scene.filmActing?.hands);
    if(!row || row.source!==source || row.scene!==stage.scene || !/^s\d+-[a-z]+-[a-z_]+\.jpg$/.test(row.image) ||
        !fs.existsSync(path.join(root,"frames",row.image))) return {event,reason:"Cần chụp lại cảnh"};
    return {event,row,reason};
  });
  const transfers=scene.compiled.filmProps.flatMap(b=>b.transfers.map(r=>({...r,prop:b.prop})));
  const motionFile=path.join(root,"frames",stage.id+"-motion.json");
  const record=fs.existsSync(motionFile)?read(motionFile):undefined;
  const motion=record===undefined?undefined:motionPeaks(record,source);
  const audit=record===undefined?undefined:auditNotes(record,source,scene.duration);
  return {scene:stage.scene,id:stage.id,source,frames,transfers,acting,hold,motion,audit,camErrors:stage.cam_errors,
    routes:stage.rehearsal.routes,replaced:stage.rehearsal.replaced??[]};
}

export function collect(root) {
  const dirs=fs.existsSync(path.join(root,"compile_report.json"))?[root]:
    fs.readdirSync(root).filter(d=>/^part-\d+$/.test(d)).map(d=>path.join(root,d));
  const scenes=[], checks=[];
  let source;
  for(const dir of dirs) {
    const report=read(path.join(dir,"compile_report.json")), design=read(path.join(dir,"production-design.json"));
    if(report.episode!=="H3-E047" || !report.filmProps || !design.source || design.source!==report.productionDesign?.source ||
       (source && source!==design.source)) throw new Error("Different or missing source in "+dir);
    source=design.source;
    const selected=new Set(report.stages.map(s=>s.scene));
    for(const place of design.locations) for(const visit of place.visits) if(selected.has(visit.scene))
      for(const requirement of visit.rehearsal) checks.push({scene:visit.scene,place:place.place,...requirement});
    for(const s of report.stages) scenes.push(measure(root,dir,s));
  }
  scenes.sort((a,b)=>a.scene-b.scene);
  if(!scenes.length || new Set(scenes.map(s=>s.scene)).size!==scenes.length) throw new Error("Empty or duplicate scene selection");
  const frames=scenes.flatMap(s=>s.frames), routes=scenes.flatMap(s=>s.routes);
  const totals={scenes:scenes.length,frames:frames.length,confirmed:frames.filter(f=>!f.reason).length,
    routes:routes.length,blocked:routes.filter(r=>r.blockers.length).length,
    cameraErrors:scenes.reduce((a,s)=>a+s.camErrors,0),designChecks:checks.length};
  return {source,totals,scenes,checks};
}

export function markdown({totals:t,scenes,checks}) {
  const lines=["# H3-E047 · Diễn tập không gian","",
    t.scenes+" cảnh · "+t.confirmed+"/"+t.frames+" mốc đạt ngưỡng đo · "+t.blocked+"/"+t.routes+
      " chặng đi bộ hoặc chạy gặp vật cản · "+t.cameraErrors+" lỗi máy quay trong báo cáo biên dịch","",
    "Ảnh lấy từ góc máy của cảnh. Khoảng cách giữa hai người dùng vị trí gốc của nhân vật. Cột cuối chỉ đo khoảng cách giữa các tâm, không xác nhận ngón tay chạm vật.","",
    "## Trao đạo cụ","","| Cảnh | Vật | Người trao | Trước | Sau | Hai tâm |",
    "| --- | --- | --- | ---: | ---: | ---: |"];
  for(const s of scenes) for(const r of s.transfers) {
    const row=s.frames.find(f=>f.event.kind==="pass" && f.event.prop===r.prop)?.row;
    lines.push("| "+s.scene+" | "+props[r.prop]+" | "+r.from+" | "+r.beforeMetres+" m | "+(row?.roots??r.metres)+
      " m | "+(row?.contact!=null?(100*row.contact).toFixed(1)+" cm":"chưa đo")+" |");
  }
  lines.push("",...actingNotes(scenes),...motionNotes(scenes),...auditTable(scenes),"## Đường đi","");
  for(const s of scenes) {
    for(const r of s.replaced) lines.push("- S"+s.scene+" · Đã đổi đường đi quanh "+r.blockers.join(", ")+". Giữ thời điểm đến.");
    for(const r of s.routes) if(r.blockers.length) lines.push("- S"+s.scene+" · Cần xem lại "+r.actor+" · "+r.blockers.join(", "));
  }
  lines.push("","## Khung hình kiểm tra","");
  for(const s of scenes) for(const {event:e,row,reason} of s.frames) {
    const title="S"+s.scene+" · "+labels[e.kind]+" · "+props[e.prop]+" · "+e.t.toFixed(2)+" s";
    lines.push("### "+title,"");
    if(reason) lines.push("**"+reason+"**","");
    if(row?.hands) {
      const mm=n=>Number.isFinite(n)?(1000*n).toFixed(1):'?', [,b]=row.hands;
      lines.push("Góc gập cổ tay "+row.hands.map(h=>Math.round(h.bend)+"°").join(" và ")+".","");
      if(e.kind==="pass" && e.mount && row.press)
        lines.push(...(row.hands[0].casing?.index!=null?["Khoảng hở với vỏ khi trao là "+mm(row.hands[0].casing.index)+
          " mm ở ngón trỏ và "+mm(row.hands[0].casing.thumb)+" mm ở ngón cái.",""]:[]),
          (e.pressFinger==="thumb"?"Ngón cái":"Ngón trỏ")+" cách tâm nút "+
          mm(row.press.parts[e.pressFinger??"index"])+" mm khi khởi động. Hành trình nút "+mm(row.press.travel)+" mm.","",
          "![Bấm nút](frames/s"+String(s.scene).padStart(2,"0")+"-start.jpg)","");
      if(b && !e.mount) lines.push("Khoảng cách ước tính tới "+(e.kind==="pull"?"dây":"cán loa")+
        " ở khối ngón và ngón cái lần lượt là "+mm(b.parts.pad)+" và "+mm(b.parts.thumb)+" mm.","");
    }
    if(row) lines.push("!["+title+"](frames/"+row.image+")","");
  }
  lines.push("## Phạm vi còn phải xem","",
    "Phép đo tại từng mốc chưa xác nhận liên tục cả cảnh. Đường đi chỉ xét các khối hộp tĩnh theo trục và ranh phòng. Tia nhìn kiểm tra một điểm, bỏ qua vật trong suốt và các nhóm vật thể vẽ bằng instancing.","",
    "Các yêu cầu khảo sát từ hồ sơ phim trường vẫn cần đối chiếu riêng, gồm chuyển động xe, lối đi và tầm nhìn.","");
  for(const q of checks) lines.push("- S"+q.scene+" · "+q.place+" · "+q.line+" · "+q.test);
  return lines.join("\n")+"\n";
}
