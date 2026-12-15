// Evaluated by the local Playwright check on the frame rendered by the normal player.
async ({event:e,time})=>{
  const {Vector3,Raycaster}=await import("./assets/vendor/three.module.js");
  window.dispatchEvent(new CustomEvent("hf-seek",{detail:{time}}));
  const {figures,scene,camera,sceneSpec,t}=window.rehearsalFrame;
  if(Math.abs(t-time)>0.02) throw new Error("Stale frame at "+time);
  const world=(node,offset=[0,0,0])=>node.localToWorld(new Vector3(...offset));
  const actor=id=>figures.get(id);
  const hand=(id,side)=>world(actor(id)["hand"+side],[side==="L"?-0.012:0.012,-0.071,0]);
  const i=sceneSpec.items.findIndex(item=>item.name===e.prop);
  const group=scene.getObjectByName("scene_item:"+e.prop+":"+i);
  if(!group?.visible) throw new Error("Invisible "+e.prop+" at "+time);
  const pos=world(group), focus=group.getObjectByName("anchor:screen")??group.getObjectByName("anchor:speaker")??group;
  const aim=world(focus), ndc=aim.clone().project(camera);
  const inFrame=Math.max(Math.abs(ndc.x),Math.abs(ndc.y),Math.abs(ndc.z))<=1;
  const round=n=>+n.toFixed(4);
  const result={scene:sceneSpec.compiled.scene,kind:e.kind,prop:e.prop,time,inFrame,
    position:pos.toArray().map(round),screen:[ndc.x,ndc.y].map(round)};
  if(e.kind==="pass"){
    result.roots=round(world(actor(e.from).root).distanceTo(world(actor(e.to).root)));
    const other=e.mount?world(actor(e.to).handL,[0,0.03,0]):hand(e.to,"L");
    result.contact=round(hand(e.from,"L").distanceTo(other));
  }
  if(e.kind==="speak") result.mouthGap=round(world(group.getObjectByName("anchor:mouth")).distanceTo(world(actor(e.actor).head,[0,-0.103,0.304])));
  if(e.kind==="reach") result.reachGap=round(hand(e.actor,e.side).distanceTo(pos));
  if(e.kind==="pull") result.loopSpan=round(world(group.getObjectByName("anchor:wrist")).distanceTo(hand(e.other,"R")));
  if(e.kind==="ear") result.earGap=round(pos.distanceTo(world(actor(e.actor).head,[-0.21,-0.06,0.04])));
  if(e.kind==="pull" || e.mount==="wrist_l" && time>=e.t) {
    const mount=world(actor(e.to??e.actor).handL,[0,.03,0]);
    result.mountError=round(mount.distanceTo(world(group.getObjectByName("anchor:wrist"))));
  }
  if(sceneSpec.filmActing?.hands==="grouped" && ["pass","pull","ear"].includes(e.kind)) {
    const participants=e.kind==="pass"?[[e.from,"L"],[e.to,"L"]]:
      e.kind==="pull"?[[e.actor,"L"],[e.other,"R"]]:[[e.actor,"L"]];
    const distances=(id,side)=>{
      const f=actor(id), shape=f.getHands()[side], node=f.handShape(side,shape);
      const q=f["hand"+side].quaternion;
      const parts={}, casing={};
      let depth=Infinity;
      if(!node.visible || !node.parent.visible) throw Error("Hidden hand during contact");
      for(const m of node.children) {
        if(!m.isMesh) continue;
        let gap=Infinity, surface=Infinity;
        const p=new Vector3();
        for(let j=0;j<m.geometry.attributes.position.count;j++) {
          m.getVertexPosition(j,p);
          p.applyMatrix4(m.matrixWorld);
          if(e.kind==="pull") {
            const local=group.worldToLocal(p);
            // The stretched arc is centred at its furthest section.
            gap=Math.min(gap,local.distanceTo(end)-.0036);
          } else if(e.mount) {
            const v=group.worldToLocal(p);
            // Signed clearances against the case, rear disc and upper LCD lip.
            const radial=Math.hypot(v.x,v.y+.006);
            surface=Math.min(surface,Math.max(radial-.042,Math.abs(v.z+.002)-.009),
              Math.max(radial-.017,Math.abs(v.z+.013)-.002),
              Math.max(Math.abs(v.x)-.032,Math.abs(v.y-.016)-.0025,Math.abs(v.z-.0115)-.005));
            v.sub(button);
            gap=Math.min(gap,v.length());
            if(m.name===(e.pressFinger??"index")) {
              if(Math.abs(v.x)<.0046 && Math.abs(v.z)<.0046) depth=Math.min(depth,v.y);
            }
          } else if(e.kind==="pass") {
            const v=group.worldToLocal(p);
            if(Math.abs(v.y)<.048) gap=Math.min(gap,Math.hypot(v.x,v.z-.137*v.y)-(.0183+.036*v.y));
          }
        }
        if(Number.isFinite(gap)) parts[m.name]=round(gap);
        if(Number.isFinite(surface)) casing[m.name]=round(surface);
      }
      return {shape,parts,...(e.mount?{depth:Number.isFinite(depth)?round(depth):null,
        casing,travel:round(.045-button.y)}:{}),
        bend:round(2*Math.acos(Math.min(1,Math.hypot(q.w,q.y)))*180/Math.PI)};
    };
    const button=e.mount && group.worldToLocal(world(group.getObjectByName("contact:start")));
    const end=new Vector3(0,-.09,0);
    if(e.kind==="pull") {
      group.getObjectByName("item:stopwatch").children.forEach(m=>{
        const p=m.geometry?.attributes.position;
        if(!p) return;
        for(let j=0;j<p.count;j++) if(p.getY(j)<-.054 && p.getX(j)>end.x) end.x=p.getX(j);
      });
      end.x-=.0036;
      result.loopSpan=round(end.x);
    }
    result.hands=participants.map(([id,side])=>distances(id,side));
  }
  // First opaque hit along the line of sight to a representative anchor.
  const origin=world(camera), ray=new Raycaster(origin,aim.clone().sub(origin).normalize(),camera.near,origin.distanceTo(aim)-0.01);
  const meshes=[];
  scene.traverseVisible(o=>{if(o.isMesh && !o.isInstancedMesh && !o.material?.transparent && o.material?.visible!==false) meshes.push(o)});
  const hit=ray.intersectObjects(meshes,false)[0];
  let node=hit?.object;
  while(node && node!==group) node=node.parent;
  result.blocked=!!hit && node!==group;
  const canvas=document.createElement("canvas");
  canvas.width=960; canvas.height=540;
  canvas.getContext("2d").drawImage(document.getElementById("h3-canvas"),0,0,960,540);
  return [result,canvas.toDataURL("image/jpeg",0.94).split(",")[1]];
}
