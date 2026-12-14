import * as THREE from '../../../h3/vendor/three.module.js';
import * as itemsApi from '../../../h3/engine/items.js';
import {createWorldColliders} from '../../../h3/engine/colliders.js';
import {createPrefabContext,buildWorldPrefabs} from '../../../h3/engine/prefabs.js';
import {loadTextureMap,makeToonGradient,makeScorchShieldTexture} from '../../../h3/engine/materials.js';
import {createFigure3} from '../../../h3/engine/rig3.js';
import {preloadRigAssets,rigAssetsFor} from '../../../h3/engine/assets.js';
import {applyPoseState} from '../../../h3/engine/rig.js';
import {evalStandAlert} from '../../../h3/engine/anim.js';
import {applyVenueLighting} from '../../../h3/engine/venue-lighting.js';
import {venueRuntime} from '../../../h3/engine/venue-runtime.js';
import {filmSurface} from '../../../h3/engine/film-surfaces.js';
import {installSurfaceLayers} from '../../../h3/engine/surface-layers.js';
import {createWindowSun} from '../../../h3/engine/window-sun.js';
import {setCutHidden} from '../../../h3/engine/cutaway.js';
import {createSky} from '../../../h3/engine/sky.js';
import {movingExterior} from '../../../h3/engine/venue-vessel.js';
import {isDoor} from '../../../h3/engine/venue-route.js';

let kit;
function addLight(scene,light) {
  const {type,color,sky,ground,intensity,pos,distance,target}=light;
  const lamp=type==='hemisphere'?new THREE.HemisphereLight(sky,ground,intensity):
    type==='directional'?new THREE.DirectionalLight(color,intensity):new THREE.PointLight(color,intensity,distance);
  if(pos) lamp.position.set(...pos);
  if(target) {
    lamp.target.position.set(...target);
    scene.add(lamp.target);
  }
  if(light.windowId) lamp.userData.windowId=light.windowId;
  scene.add(lamp);
  return lamp;
}
function addFigure(scene,stage,toonGrad) {
  const inkMat=new THREE.MeshBasicMaterial({color:0x0b0d10});
  const fig=createFigure3({...stage.cast.actors.you,rig:'d'},
    {actorId:'you',toonGrad,inkMat,scorchShieldTex:makeScorchShieldTexture()});
  applyPoseState(fig,evalStandAlert(1));
  const {pos:[x,z],yaw}=stage.scene.actors.you.motion.start;
  // The check-stage cast is already calibrated to 1.83 m in rig coordinates.
  fig.root.position.set(x,0,z);
  fig.root.rotation.y=yaw;
  scene.add(fig.root);
  return fig.root;
}
function dispose(scene) {
  const resources=new Set();
  scene.traverse(obj=>{
    if(obj.isLight && obj.shadow) resources.add(obj.shadow);
    if(obj.geometry) resources.add(obj.geometry);
    for(const mat of [obj.material].flat().filter(Boolean)) {
      resources.add(mat);
      for(const prop of Object.values(mat)) if(prop?.isTexture) resources.add(prop);
    }
    if(obj.skeleton) resources.add(obj.skeleton);
  });
  for (const r of resources) r.dispose();
}
export async function buildScene({stage,room},opts,current) {
  kit ??= itemsApi.loadItemKit(new URL('../',import.meta.url).href).catch(error=>{kit=null;throw error;});
  const [textures,itemKit]=await Promise.all([
    loadTextureMap(stage.world.textures,'/channel/h3/textures'),kit,
    preloadRigAssets(rigAssetsFor(Object.entries(stage.cast.actors),stage.scene))
  ]);
  if(!current()) return;
  // The server already applied the unit's room patch and physical state exactly once.
  const world=structuredClone(stage.world), scene=new THREE.Scene();
  world.venueEnvironment={...opts};
  applyVenueLighting(world,opts);
  scene.background=new THREE.Color(world.background);
  let keyDir;
  for(const light of world.lights) {
    const lamp=addLight(scene,light);
    if(light.id==='keyDir') keyDir=lamp;
  }
  const grad=makeToonGradient(), colliders=createWorldColliders();
  // Match Film finishes without enabling its shot-specific alarm and lamp logic.
  const finish=!world.outdoor && world.look?.surfaceLayers!==false ? filmSurface : null;
  const ctx=createPrefabContext(scene,textures,grad,colliders,[],null,finish);
  Object.assign(ctx,{itemsApi,itemKit,wallCap:world.wallCap});
  const {built,byId}=buildWorldPrefabs(ctx,world.prefabs);
  const sun=createWindowSun(world,scene,built,keyDir);
  const surfaces=installSurfaceLayers(world,built);
  const roof=[], walls=[];
  built.forEach((inst,i)=>{
    inst.update?.(1,null);
    const p=world.prefabs[i];
    if (['ceiling_plane','fluorescent_strip','corridor_lamp'].includes(p.type)) roof.push(...inst.objects);
    if (isDoor(p) || p.on || ['wall_box','window_frame','wall_clock','fire_alarm'].includes(p.type) ||
        /_(boards|damage)$/.test(p.id)) walls.push(...inst.objects);
  });
  venueRuntime({world,scene,events:[],figures:new Map(),prefabsById:byId,colliders})(1);
  const figure=addFigure(scene,stage,grad);
  const shot=structuredClone(stage.scene.camera.shots[room==='lobby'?1:0]);
  if (room==='lobby') shot.pos0=shot.pos0.map((p,i)=>i===1?p:p*.84+shot.look0[i]*.16);
  // Single-frame preview. Explicit room shelter masks keep precipitation outside.
  const sky=world.sky && createSky({scene,spec:{...(sun?.skySpec ?? world.sky),lights:false},excludeFromOutline:[],figureRoots:[figure]});
  if (world.vessel) movingExterior(scene,world.vessel)(1);
  return {scene,shot,world,room,update:camera=>sky?.update(1,camera),dispose:()=>{surfaces?.dispose();dispose(scene);},setVisible(options) {
    if(sun) {
      setCutHidden(walls,!options.walls,true);
      setCutHidden(roof,!options.roof,true);
    } else {
      for(const obj of walls) obj.visible=options.walls;
      for(const obj of roof) obj.visible=options.roof;
    }
    figure.visible=options.figure;
  }};
}
