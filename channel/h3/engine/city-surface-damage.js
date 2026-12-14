import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, RGBAFormat } from "../vendor/three.module.js";
import { streetSurfaces } from "./city-trace-road.js";

// One layout-space field for the existing street meshes. Limit the longest axis
// and total texels even for regional maps. Each stamp touches only its own bounds.
function surfaceField(items, clear, [spanX,spanZ], channels = 4) {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const item of items) {
    const [x,z] = item.at ?? [item.x,item.z];
    left = Math.min(left,x-24); right = Math.max(right,x+24);
    top = Math.min(top,z-24); bottom = Math.max(bottom,z+24);
  }
  // Anchor the grid to the layout, so later incidents do not shift earlier marks.
  const w = Math.max(spanX,right-left)+2, h = Math.max(spanZ,bottom-top)+2;
  const scale = Math.min(3, 4096/Math.max(w,h), Math.sqrt(6000000/(w*h)));
  left = Math.floor(left*scale)/scale;
  top = Math.floor(top*scale)/scale;
  const width = Math.ceil((right-left)*scale), height = Math.ceil((bottom-top)*scale);
  const data = new Uint8Array(width*height*channels);
  const map = new DataTexture(data,width,height,channels === 1 ? RedFormat : RGBAFormat);
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  const uv = [left,top,scale/width,scale/height];

  function stamp([x,z], degrees, channel, u, v, a, b, strength) {
    const angle = degrees*Math.PI/180, c = Math.cos(angle), s = Math.sin(angle);
    const cx = (x+u*c+v*s-left)*scale-.5, cz = (z-u*s+v*c-top)*scale-.5;
    const rx = Math.ceil((a*Math.abs(c)+b*Math.abs(s))*scale);
    const rz = Math.ceil((a*Math.abs(s)+b*Math.abs(c))*scale);
    for (let j = Math.max(0,Math.floor(cz-rz)); j <= cz+rz && j < height; j++) {
      for (let i = Math.max(0,Math.floor(cx-rx)); i <= cx+rx && i < width; i++) {
        const dx = (i-cx)/scale, dz = (j-cz)/scale;
        const d = ((dx*c-dz*s)/a)**2 + ((dx*s+dz*c)/b)**2;
        if (d >= 1) continue;
        if (clear.some(([px,pz,r]) => Math.hypot(left+(i+.5)/scale-px,top+(j+.5)/scale-pz) < r+1/scale)) continue;
        const idx = (j*width+i)*channels+channel;
        data[idx] = Math.max(data[idx], Math.round(255*strength*(1-d)));
      }
    }
  }
  return { map, uv, stamp };
}

// R soot/oil, G dusty disturbance, B leaking water, A braking rubber.
// Vehicle forward is +Z. Keep tracks behind the rear axle, including on turns.
function vehicle(pl, stamp) {
  const burn = pl.p.state === "burnt";
  const impact = pl.incidentRole === "impact" || pl.p.state === "overturned";
  const heavy = pl.m === "bus" || pl.m === "truck";
  const length = pl.m === "bus" ? 5.8 : heavy ? 4.1 : 2.4;
  const side = (pl.p.seed & 1) ? 1 : -1;
  if (pl.p.state === "abandoned" && !impact) {
    if (pl.p.seed % 4 === 0) stamp(0,.27,1.6,1.35,1.87,.66);
    return;
  }
  const queue = pl.incidentRole === "queue";
  const spread = queue ? .73 : 1;
  stamp(0,0,0,(burn ? 4.5 : 2.3)*spread,length+(burn ? 3.2 : 1.6)*spread,burn ? .94 : .63);
  stamp(0,side*1.35,length*.7,2.1*spread,2.5,burn ? .82 : .57);
  stamp(1,-side*.85,.85,impact ? 6.5 : 3.3,length+2.3,impact ? .95 : .49);
  if (queue || pl.eventId?.includes(":parked:")) return;
  const tail = 3.4+(pl.p.seed%47)/10;
  for (const edge of [-1,1]) stamp(3,edge*(heavy ? 1.07 : .77),-length-tail+.9,.48,tail+.9,.98);
}

const deposits = {
  broken_hydrant: [2,2.3,4.6,.95], fallen_pole: [1,1.75,3.5,.91],
  rubble_mound: [1,3.5,3.2,1], glass_spill: [1,2.6,1.95,.68],
  looted_shelf: [1,2.75,2.6,.89], cart_tipped: [1,2.2,1.8,.67],
  trash_pile: [0,1.9,1.7,.64], skid_scorch: [0,2.75,4,.91],
};

const SHADING = /* glsl */ `{
  vec2 p = vDamageXZ;
  vec4 stain = texture2D(uDamageMap, (p-uDamageUV.xy)*uDamageUV.zw);
  float px = max(fwidth(p.x),fwidth(p.y));
  vec2 q = floor(p*8.0);
  vec3 h = fract(q.xyx * vec3(.1031,.1030,.0973));
  h += dot(h,h.yzx+33.33);
  float fleck = mix(fract((h.x+h.y)*h.z), .5, smoothstep(.035,.19,px));
  float wav = sin(p.x*3.4+p.y*2.1+sin(p.y*5.2)) * sin(p.y*3.7-p.x*1.7);
  float edge = .21*wav + .48*(fleck-.5);
  float ash = smoothstep(.04,.85,stain.r*(1.1+edge));
  float dust = smoothstep(.04,.84,stain.g*(1.0+edge));
  float wet = smoothstep(.2,.52,stain.b*(1.0+edge*.53));
  float tyre = smoothstep(.12,.66,stain.a*(1.0+edge*.72));
  outgoingLight *= 1.0 - vec3(.42,.55,.64)*dust;
  outgoingLight *= 1.0 - vec3(.56,.47,.39)*wet;
  outgoingLight *= (1.0-.76*ash)*(1.0-.56*tyre);
  #ifdef DAMAGED_PAINT
    float wear = max(max(ash,dust),tyre);
    outgoingLight *= 1.0 - .88*smoothstep(.06,.56,wear+edge*wear);
  #endif
}`;

function patch(material, field, paint) {
  const previous = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material,shader,renderer);
    shader.uniforms.uDamageMap = { value: field.map };
    shader.uniforms.uDamageUV = { value: field.uv };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vDamageXZ;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvDamageXZ = position.xz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        ${paint ? "#define DAMAGED_PAINT" : ""}
        varying vec2 vDamageXZ; uniform sampler2D uDamageMap; uniform vec4 uDamageUV;`)
      .replace("#include <opaque_fragment>", SHADING+"\n#include <opaque_fragment>");
  };
  material.customProgramCacheKey = () => `street-damage:1:${paint}:${key}`;
  material.needsUpdate = true;
}

export function patchSurfaceDamage(ground, disaster, items, clear = [], size = [0,0]) {
  if (!disaster?.day || !disaster.aging || !disaster.traces || !disaster.decay) return;
  const { asphalt, pavement } = streetSurfaces(ground);
  if (!asphalt) return;
  const sources = items.filter(pl => !pl.prop || Object.hasOwn(deposits,pl.p.piece));
  if (!sources.length) return;
  const field = surfaceField(sources,clear,size);
  for (const pl of sources) {
    const stamp = field.stamp.bind(null,pl.at,pl.rot ?? 0);
    if (!pl.prop) vehicle(pl,stamp);
    else {
      const [channel,w,h,power] = deposits[pl.p.piece];
      stamp(channel,0,0,w,h,power);
    }
  }
  patch(asphalt.material,field,false);
  patch(pavement.material,field,false);
  const marks = asphalt.parent.getObjectByName("ground:marks");
  if (marks) patch(isolateMarkings(marks),field,true);
  asphalt.material.addEventListener("dispose", () => field.map.dispose());
}

// Road lines can share a palette colour with facades. Both road passes
// decorate the same isolated copy, including scenes with traces disabled.
function isolateMarkings(marks) {
  if (!marks.userData.streetOnly) {
    const original = marks.material;
    marks.material = original.clone();
    marks.material.onBeforeCompile = original.onBeforeCompile;
    marks.material.customProgramCacheKey = original.customProgramCacheKey.bind(original);
    marks.userData.streetOnly = true;
  }
  return marks.material;
}

const ROOTS = /* glsl */ `{
  vec2 p = vRootXZ;
  float bed = texture2D(uRootMap,(p-uRootUV.xy)*uRootUV.zw).r;
  float detail = 1.-smoothstep(.045,.22,max(fwidth(p.x),fwidth(p.y)));
  vec2 cell = floor(15.*p);
  vec3 h = fract(cell.xyx * vec3(.1031,.1030,.0973));
  h += dot(h,h.yzx+33.33);
  float fleck = mix(.5,fract((h.x+h.y)*h.z),detail);
  float edge = .14*sin(p.x*6.+p.y*5.)*sin(p.y*7.-p.x*3.)+.4*(fleck-.5);
  float cover = smoothstep(.12,.79,bed*(1.+edge));
  vec3 soil = mix(vec3(.104,.069,.033),vec3(.073,.111,.024),smoothstep(.24,.86,fleck+edge));
  #ifdef ROOT_MARKINGS
    diffuseColor.rgb *= 1.-uGrowth*(.35+.4*fleck);
  #endif
  diffuseColor.rgb = mix(diffuseColor.rgb,soil,cover*.92);
}`;

function rootsOn(material,field,growth,markings) {
  const previous = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader,renderer) => {
    previous.call(material,shader,renderer);
    shader.uniforms.uRootMap = {value:field.map};
    shader.uniforms.uRootUV = {value:field.uv};
    shader.uniforms.uGrowth = {value:growth};
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vRootXZ;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRootXZ=position.xz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        ${markings ? "#define ROOT_MARKINGS" : ""}
        varying vec2 vRootXZ; uniform sampler2D uRootMap; uniform vec4 uRootUV; uniform float uGrowth;`)
      .replace("#include <alphamap_fragment>",ROOTS+"\n#include <alphamap_fragment>");
  };
  material.customProgramCacheKey = () => `roots:${markings}:${key}`;
  material.needsUpdate = true;
}

// The single-channel map persists beyond the 3D foliage cutoff. Bare ground
// remains visible between colonies even at the highest growth setting.
export function patchRootBeds(ground,plants,clear,size,growth) {
  const {asphalt,pavement} = streetSurfaces(ground);
  if (!asphalt || !plants.length || !growth) return;
  const field = surfaceField(plants,clear,size,1);
  for (const p of plants) {
    const r = .53+p.scale*(p.woody ? 1.23 : .86);
    field.stamp([p.x,p.z],p.angle*180/Math.PI,0,0,0,r*.84,r*1.31,.45+.55*growth);
  }
  rootsOn(asphalt.material,field,growth,false);
  rootsOn(pavement.material,field,growth,false);
  const marks = asphalt.parent.getObjectByName("ground:marks");
  if (marks) rootsOn(isolateMarkings(marks),field,growth,true);
  asphalt.material.addEventListener("dispose", () => field.map.dispose());
}
