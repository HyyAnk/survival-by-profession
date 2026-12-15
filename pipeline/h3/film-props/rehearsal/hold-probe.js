// Compare the seated performance on the actual cut, including a seek back to the press.
async time=>{
  const {Vector3}=await import("./assets/vendor/three.module.js");
  window.dispatchEvent(new CustomEvent("hf-seek",{detail:{time}}));
  const {t,figures,sceneSpec,camera,scene}=window.rehearsalFrame;
  if(Math.abs(t-time)>.02) throw Error("Stale acting frame");
  const h=sceneSpec.filmActing.hold;
  const a=figures.get(h.actor), b=figures.get(h.other);
  if(!a.root.visible || !b.root.visible) throw Error("Missing seated partner");
  const world=(node,...xyz)=>node.localToWorld(new Vector3(...xyz));
  const round=n=>+n.toFixed(4);
  const screen=p=>p.clone().project(camera).toArray().map(round);
  const wrist=world(a.handL,0,.03,0), palm=world(b.handR,.012,-.071,0);
  const pose=f=>({
    seat:world(f.pelvis).toArray().map(round),head:screen(world(f.head)),
    forward:world(f.head,0,0,1).sub(world(f.head)).normalize().toArray().map(round),
    expression:f.exprNow
  });
  const row={time,wrist:screen(wrist),gap:round(wrist.distanceTo(palm)),actor:pose(a),other:pose(b)};
  const bend=hand=>round(2*Math.acos(Math.min(1,Math.hypot(hand.quaternion.w,hand.quaternion.y)))*180/Math.PI);
  if(h.fingers && [h.t0-.22,h.press+.25,h.t1+.4].some(at=>Math.abs(at-time)<.001)) {
    row.support=[];
    for(const [id,f] of [[h.actor,a],[h.other,b]]) {
      const seat=sceneSpec.actors[id].motion.segs.findLast(s=>s.support?.kind==="seat").support.at;
      const {measureLapGap}=await import("./assets/h3/hand-clearance.js");
      for(const side of ["L","R"]) {
        if(f.getHands()[side]!=="rest") continue;
        const shape=f.handShape(side,"rest"), hand=f["hand"+side];
        if(!shape.visible || !shape.parent.visible) throw Error("Missing resting hand");
        const bench=f===a && side==="R";
        let hit=bench?null:measureLapGap(f,side);
        if(bench) for(const part of ["pad","thumb"]) {
          const mesh=shape.getObjectByName(part), p=new Vector3();
          for(let i=0;i<mesh.geometry.attributes.position.count;i++) {
            mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld);
            const gap=p.y-seat[1];
            if(!hit || gap<hit.gap) hit={gap,part,point:p.toArray()};
          }
        }
        if(!hit) throw Error("No surface below "+id+" "+side);
        row.support.push({id,side,bench,part:hit.part,gap:round(hit.gap),bend:bend(hand),point:hit.point.map(round)});
      }
    }
  }
  if(h.fingers && t>h.t0 && t<h.t1) {
    const mesh=(f,side,name)=>{
      const shape=f.handShape(side,f.getHands()[side]);
      if(!shape.visible || !shape.parent.visible) throw Error("Hidden contact shape");
      return shape.getObjectByName(name);
    };
    const cap=scene.getObjectByName("contact:start"), top=world(cap);
    const finger=h.fingers.pressFinger??"index", tip=mesh(b,"R",finger);
    const attr=tip?.geometry.attributes.position;
    let button=Infinity, depth=Infinity;
    for(let i=0;i<(attr?.count??0);i++) {
      const v=cap.worldToLocal(new Vector3().fromBufferAttribute(attr,i).applyMatrix4(tip.matrixWorld));
      button=Math.min(button,v.length());
      if(Math.abs(v.x)<.0046 && Math.abs(v.z)<.0046) depth=Math.min(depth,v.y);
    }
    // Cross-section centres and radii from the deformed visible meshes.
    // Signed radial clearance detects penetration hidden by a vertex-only gap.
    const rings=m=>Array.from({length:19},(_,i)=>{
      const p=m.geometry.attributes.position;
      const point=j=>new Vector3().fromBufferAttribute(p,i*20+j).applyMatrix4(m.matrixWorld);
      const centre=point(0).lerp(point(10),.5);
      return {centre,radius:centre.distanceTo(point(0))};
    });
    const left=rings(mesh(a,"L","little")), littleMesh=mesh(b,"R","little");
    const right=littleMesh?rings(littleMesh):[];
    let little=Infinity, joint;
    for(const x of left) for(const y of right) {
      const d=x.centre.distanceTo(y.centre)-x.radius-y.radius;
      if(d<little) {little=d;joint=x.centre.clone().lerp(y.centre,.5);}
    }
    const axis=world(b.shoulderR).sub(world(a.shoulderL)).setY(0).normalize();
    const overlap=littleMesh?left.at(-1).centre.clone().sub(right.at(-1).centre).dot(axis):null;
    row.fingers={finger:tip?finger:null,button:tip?round(button):null,depth:Number.isFinite(depth)?round(depth):null,cap:screen(top),
      travel:round(.045-cap.parent.parent.parent.worldToLocal(top.clone()).y),
      little:joint?round(little):null,joint:joint?screen(joint):null,overlap:joint?round(overlap):null,wristDegrees:[bend(a.handL),bend(b.handR)]};
  }
  const canvas=document.createElement("canvas");
  canvas.width=960; canvas.height=540;
  canvas.getContext("2d").drawImage(document.getElementById("h3-canvas"),0,0,960,540);
  return [row,canvas.toDataURL("image/jpeg",.95).split(",")[1]];
}
