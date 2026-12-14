import * as THREE from '../../../h3/vendor/three.module.js';
import {OrbitControls} from '../../../h3/vendor/addons/controls/OrbitControls.js';
import {clearRoute} from '../../../h3/engine/venue-route.js';
import {buildScene} from './scene.js';
import {$} from './ui.js';

export function createViewer() {
  const canvas=document.querySelector('canvas');
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.setPixelRatio(Math.min(1.7,window.devicePixelRatio));
  const camera=new THREE.PerspectiveCamera(65,1,.035,1000);
  const orbit=new OrbitControls(camera,canvas);
  orbit.minDistance=.4;
  orbit.maxDistance=140;
  orbit.maxPolarAngle=Math.PI*.92;
  let active, walking=false, pointer;
  function render() {
    if (!active) return;
    active.update(camera);
    renderer.render(active.scene,camera);
  }
  function resize() {
    const {width,height}=canvas.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width,height,false);
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
    render();
  }
  new ResizeObserver(resize).observe(canvas);
  orbit.addEventListener('change',render);
  function visibility() {
    active?.setVisible({walls:$('walls').checked,roof:$('roof').checked,figure:$('figure').checked && !walking});
    render();
  }
  function reset() {
    if (!active) return;
    const {shot}=active;
    camera.position.set(...shot.pos0);
    camera.fov=shot.fov || 68;
    camera.updateProjectionMatrix();
    orbit.target.set(...shot.look0);
    if (walking) {
      camera.position.y=1.66;
      camera.rotation.order='YXZ';
      camera.lookAt(orbit.target);
    } else {
      orbit.update();
    }
    visibility();
  }
  function mode(walk) {
    walking=walk;
    pointer=null;
    orbit.enabled=!walk;
    $('figure').disabled=walk;
    $('pad').hidden=!walk;
    $('walk').setAttribute('aria-pressed',walk);
    $('orbit').setAttribute('aria-pressed',!walk);
    $('instructions').textContent=walk?'Kéo để nhìn quanh. Dùng WASD hoặc phím mũi tên để di chuyển trong phòng.':
      'Kéo để xoay, cuộn hoặc chụm để thu phóng. Dùng phím mũi tên và +/− khi chọn cảnh.';
    reset();
  }
  function move(key) {
    if(!active) return;
    const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[key];
    if (!delta) return;
    const [u,v]=delta;
    if(!walking) {
      const offset=camera.position.clone().sub(orbit.target);
      const sphere=new THREE.Spherical().setFromVector3(offset);
      sphere.theta+=u*.11;
      sphere.phi+=v*.11;
      sphere.makeSafe();
      camera.position.setFromSpherical(sphere).add(orbit.target);
      orbit.update();
      return;
    }
    const {world,room}=active;
    const [lo,hi]=world.rooms[room].box;
    const {x,z}=camera.position;
    const step=new THREE.Vector3(u,0,v).applyAxisAngle(new THREE.Vector3(0,1,0),camera.rotation.y).multiplyScalar(.23);
    const to=[THREE.MathUtils.clamp(x+step.x,lo[0]+.25,hi[0]-.25),THREE.MathUtils.clamp(z+step.z,lo[2]+.25,hi[2]-.25)];
    try {
      clearRoute(world,{events:new Map(),carried:new Set(),positions:new Map()},[x,z],to,{op:'walk',t0:0,t1:1});
      camera.position.set(to[0],camera.position.y,to[1]);
      render();
    } catch(error) {
      if (!error.message.startsWith('Route ')) throw error;
    }
  }
  canvas.onkeydown=e=>{
    const key={w:'ArrowUp',a:'ArrowLeft',s:'ArrowDown',d:'ArrowRight'}[e.key.toLowerCase()] || e.key;
    if(key.startsWith('Arrow')) {
      e.preventDefault();
      move(key);
    } else if (!walking && ['+','=','-'].includes(key)) {
      e.preventDefault();
      camera.position.sub(orbit.target).multiplyScalar(key==='-'?1.1:1/1.1).add(orbit.target);
      orbit.update();
    }
  };
  canvas.addEventListener('pointerdown',e=>{
    if (!walking) return;
    pointer={x:e.clientX,y:e.clientY,id:e.pointerId};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!walking || pointer?.id!==e.pointerId) return;
    camera.rotation.y-=(e.clientX-pointer.x)*.005;
    camera.rotation.x=THREE.MathUtils.clamp(camera.rotation.x-(e.clientY-pointer.y)*.005,-1.5,1.5);
    pointer.x=e.clientX;
    pointer.y=e.clientY;
    render();
  });
  canvas.onlostpointercapture=()=>{pointer=null;};
  for(const button of $('pad').children) button.onclick=()=>move(button.dataset.key);
  $('orbit').onclick=()=>mode(false);
  $('walk').onclick=()=>mode(true);
  $('reset').onclick=reset;
  for (const id of ['figure','walls','roof']) $(id).onchange=visibility;
  mode(false);
  return {async draw(data,options,resetCamera,current) {
    const next=await buildScene(data,options,current);
    if (!next) return;
    active?.dispose();
    active=next;
    if (resetCamera) reset();
    else visibility();
    resize();
  }};
}
