import * as THREE from "../vendor/three.module.js";
import { attachTraces } from "./city-trace-facade.js";

const surfaces = new Set(["wall_a", "wall_b", "wall_c", "trim", "glass", "glass_shop", "glass_dark",
  "roof_flat", "roof_pitch", "concrete", "stone", "brick", "metal", "screen_off", "soot"]);
const panes = new Set(["glass", "glass_shop", "glass_dark", "screen_off"]);

// Local coordinates survive tile merging. The same burn pattern follows a facade through
// all three LODs, even when the distant kit model no longer draws individual windows.
export function burnBatch(lod, climbing = false) {
  const batches = new Map();
  function append(slot, mesh, hex, at, c, s, profile, marks) {
    if (!hex || !surfaces.has(slot)) return false;
    const key = marks?.length ?? 0;
    if (!batches.has(key)) batches.set(key, surfaceBatch(lod, climbing));
    batches.get(key).append(slot, mesh, hex, at, c, s, profile, marks);
    return true;
  }
  function finish(group, toon) {
    for (const [layers, batch] of batches) {
      const key = layers ? "#ffffff~trace" + layers + "~fire" : "#ffffff~fire";
      batch.finish(group, toon(key, true));
    }
  }
  return { append, finish };
}

function surfaceBatch(lod, climbing) {
  const pos = [], nrm = [], colors = [], data = [];
  const tint = new THREE.Color(), stamps = [], feet = climbing ? [] : null;
  function append(slot, mesh, hex, at, c, s, profile, marks) {
    if (marks) stamps.push(marks);
    const { width, depth, height, seed, active, severe } = profile;
    const pane = panes.has(slot), offset = (seed % 8191)/8191;
    const { pos: v, nrm: n } = mesh;
    tint.set(hex);
    for (let i = 0; i < v.length; i += 3) {
      const x = v[i], y = v[i+1], z = v[i+2], nx = n[i], nz = n[i+2];
      pos.push(at.at[0]+x*c+z*s, at.y+y, at.at[1]+z*c-x*s);
      nrm.push(nx*c+nz*s,n[i+1],nz*c-nx*s);
      colors.push(tint.r,tint.g,tint.b);
      const roof = Math.abs(n[i+1]) > .65;
      const side = Math.abs(nx) > Math.abs(nz);
      const u = side ? z/depth : x/width;
      const shift = side ? (nx > 0 ? .38 : .71) : (nz > 0 ? 0 : .19);
      const flags = (lod === 2 ? 16 : 0) + (active ? 8 : 0) + (severe ? 4 : 0) + (roof ? 2 : pane ? 1 : 0);
      // Negative for active fires, above climbing height for roof surfaces.
      feet?.push(active ? -1 : roof ? 16 : y);
      data.push(u, roof ? .5+z/depth : y/height, offset+shift, flags);
    }
  }
  function finish(group, material) {
    if (!pos.length) return;
    const geo = new THREE.BufferGeometry();
    for (const [name, array, size] of [["position",pos,3],["normal",nrm,3],["color",colors,3],["burnData",data,4]]) {
      geo.setAttribute(name,new THREE.Float32BufferAttribute(array,size));
    }
    if (feet) geo.setAttribute("patinaHeight",new THREE.Float32BufferAttribute(feet,1));
    if (stamps.length) attachTraces(geo, stamps);
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo,material);
    mesh.castShadow = lod < 2;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return { append, finish };
}

const fragment = /* glsl */ `
varying vec4 vBurn;
varying vec3 vBurnWorld;
uniform float uFireSeconds;
float cinder(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float ash(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(cinder(i),cinder(i+vec2(1,0)),f.x),
             mix(cinder(i+vec2(0,1)),cinder(i+1.),f.x),f.y);
}
`;

const finish = /* glsl */ `{
  float flags = floor(vBurn.w+.5);
  bool distant = flags >= 16.;
  bool activeFire = mod(flags,16.) >= 8.;
  float severe = mod(floor(flags/4.),2.);
  bool roof = mod(flags,4.) >= 2.;
  bool pane = mod(flags,4.) == 1.;
  float id = fract(vBurn.z);
  vec2 uv = vBurn.xy;
  vec2 metre = roof ? vBurnWorld.xz : vec2(vBurnWorld.x+vBurnWorld.z,vBurnWorld.y);
  vec2 grid = metre / vec2(2.35,3.4);
  float bay = cinder(floor(grid)+floor(id*400.));
  vec2 mullion = abs(fract(grid)-.5);
  float opening = 1.-smoothstep(.36,.49,max(mullion.x,mullion.y));
  if (distant && !roof) pane = true;
  float plume = ash(metre*vec2(.42,.145)+id*90.);
  float grain = ash(metre*1.48);
  float source = .09 + fract(id*7.81)*.38;
  float rise = uv.y-source;
  float axis = (id-.5)*.52 + .085*sin(7.*uv.y+id*23.);
  float edge = abs(uv.x-axis) - .155 - .13*severe - .10*max(rise,0.);
  float ragged = (plume-.5)*.32 + (grain-.5)*.096 + (bay-.5)*.07;
  float mark = 1.-smoothstep(-.07,.09,edge-ragged);
  mark *= smoothstep(-.14,.04,rise+ragged*.53);
  if (roof) mark = .83*smoothstep(.2,.83,plume+.12*severe+.18*grain);
  float heat = smoothstep(.16,.85,mark);
  vec3 charred = vec3(.017,.013,.012) * (.36+plume*.98+grain*.51);
  if (pane) charred *= .34+.48*bay;
  if (distant) charred *= 1.25-.69*opening;
  outgoingLight = mix(outgoingLight, charred + outgoingLight*.04, mark*.96);
  if (activeFire && !roof && pane && heat>.01) {
    float t = uFireSeconds;
    float flame = ash(metre*vec2(1.15,.66)-vec2(0.,t*1.32));
    float flameBand = 1.-smoothstep(.035,.195,abs(rise-.06)+.07*grain-.095*flame);
    float light = heat * flameBand * smoothstep(.26,.83,bay*.72+flame*.63) * (.17+.83*opening);
    outgoingLight += mix(vec3(.76,.048,.003),vec3(1.55,.51,.038),flame*flame)*light;
  }
}`;

export function patchFireSkin(material, time) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (sh,renderer) => {
    before.call(material,sh,renderer);
    sh.uniforms.uFireSeconds = time;
    sh.vertexShader = sh.vertexShader.replace("#include <common>",
      "#include <common>\nattribute vec4 burnData; varying vec4 vBurn; varying vec3 vBurnWorld;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBurn=burnData; vBurnWorld=position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n"+fragment)
      .replace("#include <opaque_fragment>",finish+"\n#include <opaque_fragment>");
  };
  material.customProgramCacheKey = () => "city-fire-1:" + key;
}
