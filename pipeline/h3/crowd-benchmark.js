async ({count,wardrobe,maxNear})=>{
  const T=await import("/vendor/three.module.js");
  const {compileCrowds}=await import("/engine/crowd-sim.js");
  const {createCrowdRenderer}=await import("/engine/crowd.js");
  const {preloadRigAssets,rigAssetsFor}=await import("/engine/assets.js");
  const cols=count===12?6:count===96?12:count<=384?16:24;
  const members=Array.from({length:count},(_,i)=>({pos:[(i%cols-(cols-1)/2)*.95+.14*Math.sin(i*5.374),-Math.floor(i/cols)*1.25+.25*Math.sin(i*3.579)],yaw:Math.sin(i*13.7)*.38}));
  const spec={duration:5,crowds:[{id:"avenue",members,target:[1.4,12],maxNear,lodDist:[8,80],...(wardrobe?{wardrobe}:{})}]};
  await preloadRigAssets([...new Set([...rigAssetsFor([],spec),"claw_limp","claw_reach"])]);
  const sim=compileCrowds({sceneSpec:spec,world:{}});
  const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  r.setSize(1280,720);
  const gl=r.getContext(),px=new Uint8Array(4);
  const debug=gl.getExtension("WEBGL_debug_renderer_info");
  const gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
  const camera=new T.PerspectiveCamera(34,16/9,.03,150);
  const scene=new T.Scene();
  scene.background=new T.Color(0x899ca7);
  scene.fog=new T.FogExp2(0x899ca7,.026);
  const key=new T.DirectionalLight(0xffe6cf,2.8),rim=new T.DirectionalLight(0xffc693,2.4);
  key.position.set(-4,5,3);rim.position.set(2,4,-4);
  const floor=new T.Mesh(new T.PlaneGeometry(160,180),new T.MeshStandardMaterial({color:0x435363}));
  floor.rotation.x=-Math.PI/2;
  scene.add(key,rim,new T.HemisphereLight(0xd6eeff,0xa38a79,1.4),floor);
  const group=await createCrowdRenderer({scene,crowdSim:sim,cinematic:true});
  const render=(k,t)=>{
    const wide=k==="wide",tele=k==="tele",moving=k==="movie";
    const u=moving?t/2:0;
    camera.fov=k==="tiny"?58:tele?14:34;
    camera.position.set(wide?2.1:moving?-3+6*u:.88,wide?6.4:moving?3.1:1.42,k==="tiny"?35:wide?13:tele?26:moving?10+10*u:6.55);
    camera.lookAt(0,wide?.85:1.01,wide?-count/cols*.42:moving?-3:0);
    if(k==="rear") {camera.position.set(-2,4,-count/cols*1.25-9);camera.lookAt(0,1,-count/cols*1.25);}
    if(k==="edge") camera.lookAt(15,1.1,0);
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    const a=performance.now();
    group.apply(t,camera.position,camera,720);
    const cpu=performance.now()-a;
    r.render(scene,camera);
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
    return [performance.now()-a,cpu];
  };
  window.movie=i=>{render("movie",i/30);return r.domElement.toDataURL("image/jpeg",.95).split(",")[1]};
  window.measure=(k)=>{
    const times=[],cpu=[];
    for(let i=-12;i<35;i++){
      const [dt,c]=render(k,1.2+(i+12)%33/30);
      if(i>=0){times.push(dt);cpu.push(c)}
    }
    render(k,1.72);
    const peak=a=>a.sort((x,y)=>x-y).map(x=>Math.round(x*100)/100);
    const near=group.nearPool.length,far=group.instMeshes.torso.count;
    const mid=scene.children.filter(m=>m.userData.crowdUni && m.material.isMeshLambertMaterial).reduce((a,m)=>a+m.count,0);
    return {k,gpu,maxNear,near,mid,far,...group.stats,calls:r.info.render.calls,triangles:r.info.render.triangles,median:peak(times)[17],p95:Math.round(times[33]*100)/100,cpu:peak(cpu)[17],png:r.domElement.toDataURL().split(",")[1]};
  };
}
