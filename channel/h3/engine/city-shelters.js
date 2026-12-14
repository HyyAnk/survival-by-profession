import * as THREE from "../vendor/three.module.js";
import { buildModel, hash32, mulberry32 } from "../../atlas/kit/kit.mjs";
import { buildingSeed } from "./city-disaster-buildings.js";
import { applyFrontage } from "./city-frontage.js";

const hosts = new Set(["shopfront_walkup","apartment_block","office_midrise","rowhouse"]);
function upperPane(p,depth) {
  if (p.mat !== "glass" || !["box","shape"].includes(p.prim) || p.rotY) return false;
  const [w,h,d] = p.size, [,y,z] = p.at;
  return w >= 1 && w <= 3 && h >= 1.15 && h <= 2.6 && d < .2 &&
    y >= 3 && y <= 15 && Math.abs(z-depth/2) < .22;
}

export function shelterSites(places,{layout,disaster:d,regionAt,baseY,buildingDamage,LIB,clear}) {
  const sites = [];
  if (!d?.day || d.world !== "W01" || !d.density.shelters) return sites;
  for (const p of places) {
    const base = baseY.get(p.idx);
    const damage = buildingDamage.get(p.idx) ?? 0;
    if (!hosts.has(p.m) || !LIB[p.m] || !Number.isFinite(base) || damage > 1) continue;
    // A few groups return to mildly damaged blocks after the first two months.
    // They can reinforce remaining panes, never a fire shell or a missing window.
    if (damage) {
      if (!d.aging || d.elapsedHours < 60*24) continue;
      const rebuild = mulberry32(hash32("resettle:"+buildingSeed(p,d,layout.city)));
      if (rebuild() > .46 || regionAt(p.at).hours < (60+120*rebuild())*24) continue;
    }
    const rnd = mulberry32(hash32("refuge:"+buildingSeed(p,d,layout.city)));
    if (rnd() >= .14*d.density.shelters || regionAt(p.at).hours < 12+60*rnd()) continue;
    const mod = LIB[p.m], params = { ...mod.defaults, ...p.p, city:layout.city };
    if (damage) params.damage = {level:damage,seed:hash32("damage:"+buildingSeed(p,d,layout.city))};
    const model = buildModel(mod,params,0,LIB);
    if (p.frontage && !damage) applyFrontage(model,p);
    const panes = model.parts.filter(part => upperPane(part,params.d));
    if (!panes.length) continue;
    const pane = panes[Math.floor(rnd()*panes.length)];
    const [u,v,z0] = pane.at, [w,h,depth] = pane.size, yaw = (p.rot ?? 0)*Math.PI/180;
    const c = Math.cos(yaw), s = Math.sin(yaw), distance = z0+depth/2+.025;
    const x = p.at[0]+c*u+s*distance, z = p.at[1]-s*u+c*distance;
    if (clear.some(([a,b,r]) => Math.hypot(x-a,z-b) < r+w/2)) continue;
    sites.push({ x,y:base+v+h/2,z,yaw,w,h,arched:pane.prim==="shape",occupied:rnd()<(damage ? .67 : .33),seed:rnd(),reinforced:!!damage });
  }
  return sites;
}

// One batched pane overlay. A passing shadow interrupts the dim curtain light
// independently of mains power. Blank gaps between planks reveal the host glass.
function curtain(clock) {
  return new THREE.ShaderMaterial({
    uniforms:{ clock },
    vertexShader:`
      attribute vec3 detail;
      varying vec3 data;
      varying vec2 p;
      void main(){
        data=detail; p=uv-.5;
        vec4 view=modelViewMatrix*instanceMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*view;
        if(length(view.xyz)>145.) gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:`
      uniform float clock;
      varying vec3 data;
      varying vec2 p;
      void main(){
        float seed=data.x;
        if(data.y>.5 && p.y>-.05 && length(vec2(p.x,(p.y+.05)*.91))>.49) discard;
        float tilt=(seed<.5 ? -1. : 1.)*(.8+.4*seed);
        float a=p.y-.22*tilt*p.x+.14, b=p.y+.31*tilt*p.x-.18;
        float plank=abs(a)<.065 ? a : b;
        if(data.z>1.5 && abs(p.y+.345)<.05) plank=p.y+.345;
        vec3 col;
        if(abs(plank)<.065){
          float grain=sin(301.*plank+sin(7.*p.x+seed*42.));
          col=vec3(.26,.145,.069)*(.74+.34*seed+.09*grain);
          if(abs(plank)>.054) col*=.55;
          if(length(vec2(abs(p.x)-.43,plank))<.013) col=vec3(.046);
        }else{
          if(mod(data.z,2.)<.5) discard;
          float phase=fract(clock/(16.+seed*11.)+seed);
          float x=p.x-clamp(phase*5.-.8,-.8,.8);
          float y=p.y-.014*sin(phase*98.);
          float head=length(vec2(1.16*x,y-.086))-.084;
          float body=length(vec2(x,(y+.31)*.57))-.185;
          float neck=length(vec2(x, .42*(y+.012)))-.045;
          float shade=smoothstep(-.018,.018,min(neck,min(head,body)));
          col=mix(vec3(.031,.021,.017),vec3(.54,.293,.101),shade);
          col*=.82+.12*cos(42.*p.x)+.06*sin(78.*p.x);
        }
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

export function createShelters(root,places,env) {
  const sites = shelterSites(places,env);
  if (sites.length) {
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(),curtain(env.fireTime),sites.length);
    mesh.name = "city:refuges";
    const detail = new THREE.InstancedBufferAttribute(new Float32Array(3*sites.length),3);
    mesh.geometry.setAttribute("detail",detail);
    const m = new THREE.Matrix4(), size = new THREE.Vector3();
    sites.forEach(({x,y,z,yaw,w,h,arched,occupied,seed,reinforced},i) => {
      mesh.setMatrixAt(i,m.makeRotationY(yaw).scale(size.set(w,h,1)).setPosition(x,y,z));
      detail.setXYZ(i,seed,+arched,+occupied+(reinforced ? 2 : 0));
    });
    root.add(mesh);
  }
  return { shelters:sites.length, occupiedWindows:sites.filter(s => s.occupied).length };
}
