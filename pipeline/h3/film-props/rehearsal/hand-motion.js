// Run in the built player. Measure in world space, independent of shot cuts.
async ({events,hold,duration})=>{
  const {Vector3,Quaternion}=await import("./assets/vendor/three.module.js");
  const fps=24, windows=[];
  function windowAt(kind,t0,t1,hands) {
    const start=Math.max(0,Math.floor(t0*fps)-2);
    const end=Math.min(Math.floor(duration*fps),Math.ceil(t1*fps)+2);
    windows.push({kind,start,end,hands});
  }
  for(const e of events) {
    const side=e.side??"L";
    if(e.kind==="pass") windowAt(e.kind+"-"+e.prop,e.t0,e.t1,[[e.from,side],[e.to,side]]);
    if(e.kind==="pull") windowAt(e.kind,e.t0,e.t1,[[e.actor,side],[e.other,"R"]]);
    if(e.kind==="ear") windowAt(e.kind,e.t0,e.t1,[[e.actor,side]]);
  }
  if(hold?.fingers) {
    const {actor,other,t0,t1}=hold;
    windowAt("seat",t0-2.6,t1+.5,[[actor,"L"],[actor,"R"],[other,"L"],[other,"R"]]);
  }
  function sample(frame,hands) {
    const time=frame/fps;
    window.dispatchEvent(new CustomEvent("hf-seek",{detail:{time}}));
    const {t,figures}=window.rehearsalFrame;
    if(Math.abs(t-time)>.001) throw Error("Stale hand sample at "+time);
    return hands.map(([id,side])=>{
      const f=figures.get(id), joint=f["hand"+side], shape=f.getHands()[side];
      const group=f.handShape(side,shape);
      if(!f.root.visible || !group?.visible || !group.parent.visible)
        throw Error("Missing hand "+id+side+" at "+time);
      const pos=joint.getWorldPosition(new Vector3()),q=joint.getWorldQuaternion(new Quaternion());
      const bend=2*Math.acos(Math.min(1,Math.hypot(joint.quaternion.w,joint.quaternion.y)))*180/Math.PI;
      if(!Number.isFinite(bend+pos.lengthSq()+q.lengthSq())) throw Error("Invalid wrist at "+time);
      return {pos,q,bend,shape};
    });
  }
  for(const w of windows) {
    let previous;
    w.samples=[];
    for(let frame=w.start;frame<=w.end;frame++) {
      const current=sample(frame,w.hands);
      w.samples.push(current.map(({pos,q,bend,shape},i)=>{
        const before=previous?.[i];
        const mm=before?pos.distanceTo(before.pos)*1000:0;
        const angle=before?q.angleTo(before.q)*180/Math.PI:0;
        return [shape,...[mm,angle,bend].map(x=>+x.toFixed(3))];
      }));
      previous=current;
    }
  }
  return {fps,windows};
}
