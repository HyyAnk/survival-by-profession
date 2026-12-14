import * as THREE from "../vendor/three.module.js";
import { buildModel, meshBySlotN, resolvePalette } from "../../atlas/kit/kit.mjs";

// Remove occupied stretches before choosing a route. Do this once per scene,
// so a vehicle never passes through a crash or disappears in its middle.
function openSpans(x, z, dx, dz, length, width, obstacles) {
  const cuts = [];
  for (const pl of obstacles) {
    if (!pl.solid) continue;
    const a = pl.at[0] - x, b = pl.at[1] - z;
    if (Math.abs(a * dz - b * dx) > width / 2 + 3) continue;
    const s = a * dx + b * dz;
    if (s >= -12 && s <= length + 12) cuts.push(s);
  }
  const spans = [];
  let start = 0;
  for (const stop of cuts.sort((a, b) => a - b)) {
    if (stop - 12 - start >= 160) spans.push([start, stop - 12]);
    start = Math.max(start, stop + 12);
  }
  if (length - start >= 160) spans.push([start, length]);
  return spans;
}

// One principal avenue per view. Both lanes use equal headways so a faster vehicle
// cannot catch another. Omit closed corridors and roads occupied by disaster staging.
export function trafficLanes(roads, disaster, clear = [], inRoad = () => true, obstacles = []) {
  if (disaster?.blackout === true || disaster?.density?.traffic === 0) return [];
  if (disaster?.day > 0 && !(disaster.elapsedHours < 36)) return [];
  const flow = disaster?.day ? Math.max(.12, 1 - 1.12 * disaster.disruption) : 1;
  const candidates = [];
  for (const road of roads) {
    if (road.closed || road.bridge || road.tunnel || road.oneway || road.cls !== "arterial" || road.w < 12) continue;
    for (let i = 1; i < road.line.length; ++i) {
      const [x,z] = road.line[i-1], [u,v] = road.line[i];
      const length = Math.hypot(u-x,v-z);
      if (length < 180) continue;
      const dx = (u-x)/length, dz = (v-z)/length;
      if (clear.some(([a,b,r]) => {
        const along = Math.max(0,Math.min(length,(a-x)*dx+(b-z)*dz));
        return Math.hypot(x+dx*along-a,z+dz*along-b) < r + road.w/2;
      })) continue;
      // Atlas lines extend past the detailed road mesh. Rank the usable length.
      for (const [start, end] of openSpans(x, z, dx, dz, length, road.w, obstacles)) {
        let score = 0;
        for (let s = start; s < end; s += 20) if (inRoad(x+dx*s,z+dz*s)) score += 20;
        if (score < 160) continue;
        candidates.push({x:x+dx*start,z:z+dz*start,dx,dz,length:end-start,score,id:road.id,
          offset:(road.section?.median ?? 0)/2+1.75});
      }
    }
  }
  const best = candidates.sort((a,b) => b.score-a.score)[0];
  if (!best) return [];
  return [1,-1].map(dir => ({...best,dir,count:Math.max(1,Math.floor(Math.min(42,best.length/43)*flow)), speed:(dir === 1 ? 10.5 : 12)*flow}));
}

export function vehiclePose(lane,i,t) {
  const phase = (i + (lane.dir > 0 ? 0.3 : 0.75))/lane.count + t * lane.speed / lane.length;
  const distance = (phase - Math.floor(phase))*lane.length;
  const s = lane.dir > 0 ? distance : lane.length-distance;
  return {
    x: lane.x + lane.dx*s - lane.dz*lane.offset*lane.dir,
    z: lane.z + lane.dz*s + lane.dx*lane.offset*lane.dir,
    yaw: Math.atan2(lane.dx*lane.dir,lane.dz*lane.dir),
  };
}

function carGeometry(model, palette, variant, bake) {
  const built = buildModel(model, {...model.meta.defaults,variant},1);
  bake(built);
  const pos = [], nrm = [], colors = [], lamps = [];
  for (const [key,slot] of Object.entries(meshBySlotN(built))) {
    const color = new THREE.Color(key === "glass_clear" ? "#405060" : palette[key] ?? "#66717f");
    pos.push(...slot.pos);
    nrm.push(...slot.nrm);
    for (let j=0;j<slot.pos.length;j+=3) {
      colors.push(color.r,color.g,color.b);
      lamps.push(key === "lamp_glow" ? 1 : key === "tail" ? -1 : 0);
    }
  }
  const geo = new THREE.BufferGeometry();
  for (const [key,data] of Object.entries({position:pos,normal:nrm,color:colors,vehicleLamp:lamps}))
    geo.setAttribute(key,new THREE.Float32BufferAttribute(data,key === "vehicleLamp" ? 1 : 3));
  return geo;
}

export function createTraffic({ roads, kit, city, disaster, surfaceAt, waterAt, inRoad, clear, obstacles, bake }) {
  const lanes = trafficLanes(roads, disaster, clear, inRoad, obstacles);
  if (!lanes.length || !kit.LIB.car || !inRoad) return null;
  const group = new THREE.Group(), night = {value:0};
  group.name = "city:traffic";
  const material = new THREE.MeshLambertMaterial({vertexColors:true});
  material.onBeforeCompile = sh => {
    sh.uniforms.uTrafficNight = night;
    sh.vertexShader = "attribute float vehicleLamp; varying float vLamp;\n" + sh.vertexShader
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLamp=vehicleLamp;");
    sh.fragmentShader = "varying float vLamp; uniform float uTrafficNight;\n" + sh.fragmentShader
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance += uTrafficNight * (max(vLamp,0.0)*vec3(1.35,1.14,0.79)+max(-vLamp,0.0)*vec3(0.95,0.025,0.012));`);
  };
  const max = lanes.reduce((n,l)=>n+l.count,0);
  const meshes = ["sedan","suv","hatchback"].map((variant,i) => {
    const geo = carGeometry(kit.LIB.car,resolvePalette(kit.palette,city,20+i),variant,bake);
    const mesh = new THREE.InstancedMesh(geo,material,max);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.receiveShadow = mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  });
  const pose = new THREE.Object3D();
  function setTime(t) {
    for (const m of meshes) m.count = 0;
    for (const lane of lanes) for (let i=0;i<lane.count;i++) {
      const {x,z,yaw} = vehiclePose(lane,i,t);
      if (!inRoad(x,z)) continue;
      const y = surfaceAt(x,z);
      if (!Number.isFinite(y) || (waterAt(x,z)?.level ?? -Infinity) > y) continue;
      const m = meshes[(i + (lane.dir > 0 ? 0 : 1)) % meshes.length];
      pose.position.set(x,y,z);
      pose.rotation.y = yaw;
      pose.updateMatrix();
      m.setMatrixAt(m.count++,pose.matrix);
    }
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;
  }
  setTime(0);
  return {group,setTime,setNight(k) { night.value=k; },road:lanes[0].id,count:max};
}
