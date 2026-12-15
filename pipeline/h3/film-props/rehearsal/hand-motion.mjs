// Peaks are editorial review points. A fast intentional gesture alone is not a failed shot.
export function motionPeaks(record,source) {
  if(!record || record.source!==source || record.fps!==24 || !Array.isArray(record.windows))
    throw Error("Missing or stale hand motion");
  return record.windows.flatMap(({kind,start,end,hands,samples})=>{
    if(!kind || !Number.isInteger(start) || !Number.isInteger(end) || start<0 || end<=start ||
       !Array.isArray(hands) || !hands.length || !Array.isArray(samples) || samples.length!==end-start+1)
      throw Error("Incomplete hand motion window");
    return hands.map(([actor,side],i)=>{
      if(!actor || !["L","R"].includes(side)) throw Error("Invalid hand identity");
      const peaks={kind,actor,side,frames:samples.length};
      for(const [j,row] of samples.entries()) {
        const data=row?.[i];
        if(!Array.isArray(row) || row.length!==hands.length || !Array.isArray(data) || data.length!==4 ||
           !data[0] || !data.slice(1).every(v=>Number.isFinite(v) && v>=0) ||
           data[2]>180 || data[3]>180 || !j && (data[1] || data[2]))
          throw Error("Invalid hand sample at frame "+(start+j));
        for(const [k,key] of ["mm","angle","bend"].entries()) {
          const value=data[k+1];
          if(!peaks[key] || peaks[key].value<value)
            peaks[key]={value,time:+((start+j)/record.fps).toFixed(3),shape:data[0]};
        }
      }
      return peaks;
    });
  });
}

const label={seat:"Ngồi và móc ngón",pull:"Kéo dây",ear:"Đưa lên tai",
  "pass-horn":"Trao loa","pass-timer":"Trao đồng hồ"};

// Older motion evidence predates per-frame diagnostics. Never count it as a clean audit.
export function auditNotes(record,source,duration) {
  if(!record || record.source!==source) throw Error("Missing or stale hand motion");
  const a=record.audit;
  if(a===undefined) return;
  if(!Number.isSafeInteger(a?.frames) || a.frames<1 || !Number.isSafeInteger(a.hands) || a.hands<0 ||
     typeof a.overflow!=="boolean" || !Array.isArray(a.findings) || a.findings.length>64)
    throw Error("Invalid hand audit");
  for(const row of a.findings) {
    if(!row || ![row.actor,row.code].every(x=>typeof x==="string" && x.length) ||
       typeof row.target!=="string" || !["L","R"].includes(row.side) ||
       !Number.isFinite(row.value) || !Number.isFinite(row.time) || row.time<0 || row.time>duration+.001)
      throw Error("Invalid hand finding");
  }
  return a;
}

export function auditTable(scenes) {
  const checked=scenes.filter(s=>s.audit);
  if(!checked.length) return [];
  const text=x=>String(x).replace(/[|\r\n]/g," ");
  const lines=["## Cảnh báo bàn tay","",
    "Chỉ tính các hình đã phát trong lượt kiểm tra, kể cả khi tua lại. Mỗi loại cảnh báo giữ mốc lệch nhiều nhất cho từng tay và mục tiêu.",""];
  for(const {scene,audit:a} of checked) {
    lines.push("- S"+scene+" · "+a.frames+" lượt vẽ · "+a.hands+" lượt kiểm tra tay · "+
      (a.hands?a.findings.length+" cảnh báo":"chưa thấy tay người")+(a.overflow?" · đã giới hạn danh sách":""));
    for(const f of a.findings)
      lines.push("  - "+[f.time.toFixed(3)+" s",f.actor,f.side,f.code,f.value,f.target].filter(x=>x!=="").map(text).join(" · "));
  }
  return [...lines,""];
}
export function motionNotes(scenes) {
  const rows=scenes.flatMap(s=>(s.motion??[]).map(p=>{
    const kind=label[p.kind]??"Trao "+p.kind.replace(/^pass-/,"");
    const cell=x=>x.value.toFixed(1)+" ("+x.time.toFixed(2)+" s)";
    return "| S"+s.scene+" · "+kind+" | "+p.actor+" · "+p.side+" | "+p.frames+" | "+
      [p.mm,p.angle,p.bend].map(cell).join(" | ")+" |";
  }));
  if(!rows.length) return [];
  return ["## Chuyển động cổ tay","",
    "Mỗi ô ghi giá trị lớn nhất và thời điểm trong cảnh. Dịch chuyển và góc xoay đo giữa hai hình liên tiếp ở 24 hình/giây trong không gian 3D. Góc gập đo so với cẳng tay. Xem lại các mốc lớn cùng chuyển động của thân người.","",
    "| Cảnh và động tác | Tay | Số hình | Dịch chuyển (mm) | Xoay (°) | Gập (°) |",
    "| --- | --- | ---: | ---: | ---: | ---: |",...rows,""];
}
