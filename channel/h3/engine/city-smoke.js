import * as THREE from "../vendor/three.module.js";
import { hash32, mulberry32 } from "../../atlas/kit/kit.mjs";

// A single tileable turbulence field, sampled twice per fragment. A layer is
// advected along the wind as it rises and recycles only after it has faded out.
function turbulence() {
  const n = 128, data = new Uint8Array(n*n);
  const rnd = mulberry32(31847), field = new Float32Array(n*n);
  for (let size = 4; size <= 64; size *= 2) {
    const grid = Float32Array.from({ length: size*size }, () => rnd()-.5);
    const get = (x,y) => grid[x%size + (y%size)*size];
    const smooth = t => t*t*(3-2*t);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = x*size/n, v = y*size/n, i = Math.floor(u), j = Math.floor(v);
      const a = smooth(u-i), b = smooth(v-j);
      const lo = get(i,j)*(1-a)+get(i+1,j)*a;
      const hi = get(i,j+1)*(1-a)+get(i+1,j+1)*a;
      field[x+n*y] += (lo*(1-b)+hi*b)*(4/size)**.72;
    }
  }
  for (let i = 0; i < data.length; i++) data[i] = THREE.MathUtils.clamp(128+field[i]*187,0,255);
  const texture = new THREE.DataTexture(data,n,n,THREE.RedFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const vertexShader = /* glsl */ `
  #include <common>
  #include <fog_pars_vertex>
  attribute vec4 aSource;
  attribute vec4 aLife;
  uniform float uTime;
  uniform vec2 uWind;
  varying vec4 vSmoke;
  varying vec2 vNoise;
  void main() {
    float age = fract(aLife.x + uTime * aLife.y);
    float w = aSource.w, phase = aLife.z;
    bool veil = aLife.w > 0.0;
    float rise = veil ? 54.0*age : age * (46.0 + 37.0*w);
    float diameter = w * (3.3 + 19.0*age) * (1.0+.16*sin(phase+age*5.0));
    if (veil) diameter = 150.0+118.0*age;
    vec2 drift = uWind * (veil ? 28.0+170.0*age : rise*(0.12+age*.91));
    drift += diameter * vec2(sin(phase+age*6.1),cos(phase+age*4.2))*.115;
    vec3 center = aSource.xyz + vec3(drift.x, rise-1.2, drift.y);
    vec4 mvPosition = modelViewMatrix * vec4(center,1.0);
    float dist = length(mvPosition.xyz);
    float alpha = smoothstep(.0,.068,age) * (1.0-smoothstep(.44,1.0,age));
    alpha *= smoothstep(.36,1.45,dist/diameter) * (1.0-smoothstep(5900.0,10500.0,dist));
    if (veil) alpha *= aLife.w*.21;
    alpha *= 1.0-smoothstep(2000.0,8500.0,dist)*.55;
    // Long, thin tails merge into a veil at altitude, with no extra fullscreen pass.
    vec2 axis = (viewMatrix * vec4(uWind.x,0.,uWind.y,0.)).xy;
    axis = normalize(axis+vec2(.0001));
    vec2 local = position.xy;
    local += axis * dot(local,axis)*age*age*1.25;
    if (veil) {
      local.y *= .43+.57*abs(viewMatrix[1][2]);
      local.x *= 1.45;
    }
    mvPosition.xy += local*diameter;
    vSmoke = vec4(uv*2.0-1.0,veil ? .76 : age,alpha);
    vNoise = vec2(phase,phase*.37) + uv*.73 + vec2(age*.19,-age*.47);
    gl_Position = projectionMatrix*mvPosition;
    #include <fog_vertex>
  }`;

const fragmentShader = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  uniform sampler2D uField;
  uniform float uLight;
  varying vec4 vSmoke;
  varying vec2 vNoise;
  void main() {
    vec2 p = vSmoke.xy;
    float age = vSmoke.z;
    float r = dot(p,p);
    if (r > 1.0 || vSmoke.w < .005) discard;
    float shape = texture2D(uField,vNoise).r;
    float fine = texture2D(uField,vNoise*2.76 + vec2(shape*.18,age*.51)).r;
    float density = clamp(.72*shape + .44*fine + .22 - .76*r,0.,1.);
    float alpha = vSmoke.w * (1.0-smoothstep(.22,1.,r)) * smoothstep(.06,.8,density) * .68;
    if (alpha < .004) discard;
    float rim = smoothstep(.18,.87,1.-density+.18*p.y);
    vec3 smoke = mix(vec3(.022,.019,.018),vec3(.245,.222,.21),.68*age+.34*rim);
    smoke *= (.74+.39*fine)*uLight;
    smoke *= mix(vec3(.37,.43,.56), vec3(1.0), smoothstep(.28,.93,uLight));
    smoke += vec3(.59,.105,.012)*(1.-smoothstep(.0,.18,age))*(1.-uLight*.73);
    gl_FragColor = vec4(smoke,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

export function createSmoke(sources, seed, haze = []) {
  const quad = new THREE.PlaneGeometry(1,1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = quad.index;
  for (const key of ["position","uv"]) geometry.setAttribute(key,quad.getAttribute(key));
  const origins = [], life = [];
  function layers({ x,y,z,w = 2.6 },veil) {
    const rnd = mulberry32(hash32(`plume:${seed}:${x}:${z}`));
    const period = (veil ? 68 : 32)+12*rnd(), offset = rnd();
    const count = veil ? 5 : 22;
    for (let j = 0; j < count; j++) {
      origins.push(x,y,z,w);
      life.push((j+offset)/count,1/period,6.283*rnd(),veil ? w : 0);
    }
  }
  for (const site of haze) layers(site,true);
  for (const site of sources) layers(site,false);
  geometry.setAttribute("aSource",new THREE.InstancedBufferAttribute(new Float32Array(origins),4));
  geometry.setAttribute("aLife",new THREE.InstancedBufferAttribute(new Float32Array(life),4));
  geometry.instanceCount = life.length/4;
  const field = turbulence();
  const uniforms = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uField: { value: field },
    uTime: { value: 0 }, uWind: { value: new THREE.Vector2() }, uLight: { value: 1 } };
  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, fog: true,
    transparent: true, depthWrite: false });
  material.addEventListener("dispose", () => field.dispose());
  const mesh = new THREE.Mesh(geometry,material);
  mesh.name = "city:smoke";
  mesh.frustumCulled = false;
  mesh.renderOrder = 16;
  mesh.userData.fxKind = "smoke";
  return { mesh, update(t,wind,light) {
    uniforms.uTime.value = t;
    uniforms.uWind.value.set(wind[0],wind[1]);
    uniforms.uLight.value = light;
  } };
}

// Ash settles over a wider area downwind. The projection is continuous in wind
// speed, including calm weather. Paper remains a separate street-level effect.
export function ashAt(sources, position, wind) {
  let value = 0;
  for (const { x,z,w = 2.6 } of sources) {
    const dx = position.x-x, dz = position.z-z;
    const travel = THREE.MathUtils.clamp((dx*wind[0]+dz*wind[1])/(.16+wind[0]**2+wind[1]**2),0,330);
    const distance = Math.hypot(dx-travel*wind[0],dz-travel*wind[1]);
    const amount = (1-THREE.MathUtils.smoothstep(distance,15,90+w*25+travel*.2))*(1-travel/430);
    value = Math.max(value,amount*Math.min(1,w));
  }
  return value;
}
