import { BufferAttribute } from "../vendor/three.module.js";
import { segIndex } from "../../atlas/ground/terrain.mjs";
import { hash32 } from "../../atlas/kit/kit.mjs";

// buildStreets emits carriageway, pavement, then bridge decks (same asphalt material).
// Both base meshes have the same name. Check the road's world-space 12 m UV mapping
// as well as the order so a changed street builder cannot paint the walk by mistake.
export function streetSurfaces(ground) {
  const [asphalt, pavement] = ground.getObjectByName("streets")?.children || [];
  if (asphalt?.name !== "ground:streets" || pavement?.name !== "ground:streets"
      || asphalt.material === pavement.material || asphalt.material.userData.paintKind === "pave") return {};
  const { position, uv } = asphalt.geometry.attributes;
  if (!uv || uv.count !== position.count) return {};
  for (let i = 0; i < Math.min(6, uv.count); i++) {
    if (Math.abs(position.getX(i) - 12 * uv.getX(i)) > 0.01
        || Math.abs(position.getZ(i) - 12 * uv.getY(i)) > 0.01) return {};
  }
  return { asphalt, pavement };
}

// As in city-streets' paving UVs, pick one road segment per unindexed triangle.
// A signed distance to one lane is enough for both tyres. No change to the mesh footprint.
function laneProjector(roads, seed) {
  const segments = [], lanes = [];
  for (const road of roads) {
    if (!(road.line?.length >= 2 && road.w > 0)) continue;
    const half = Math.max(1.5, road.w / 2 - (road.walk || 0));
    const key = hash32(`lane:${seed}:${road.id}`);
    // Match the marked carriageways in city-streets; choose a lane, not the dashed divider.
    const width = road.cls === "freeway" ? 3.6 : road.cls === "arterial" ? 3.3 : half;
    const lane = (key >>> 1) % Math.max(1, Math.floor((half + 0.25) / width));
    const offset = (key & 1 ? 1 : -1) * Math.min(half - 1.15, (lane + 0.5) * width);
    for (let i = 1; i < road.line.length; i++) {
      const a = road.line[i - 1], b = road.line[i];
      const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
      if (length < 0.001) continue;
      segments.push([a, b]);
      lanes.push({ a, nx: -dz / length, nz: dx / length, offset });
    }
  }
  const nearest = segIndex(segments, 30);
  return geometry => {
    const pos = geometry.getAttribute("position"), lane = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i += 3) {
      const x = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
      const z = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
      const part = lanes[nearest(x, z, 35).n];
      if (!part) continue;
      const { a, nx, nz, offset } = part;
      for (let j = i; j < i + 3; j++) lane[j] = (pos.getX(j) - a[0]) * nx + (pos.getZ(j) - a[1]) * nz - offset;
    }
    geometry.setAttribute("traceLane", new BufferAttribute(lane, 1));
  };
}

const MAX_BURNS = 6;
function burnSites(hotspots, [ox, oz]) {
  const sites = new Float32Array(MAX_BURNS * 3);
  let count = 0;
  for (const h of hotspots) {
    if (h.kind !== "burn") continue;
    const radius = Number.isFinite(h.radius) && h.radius > 0 ? h.radius : 20;
    sites.set([h.at[0] + ox, h.at[1] + oz, Math.min(8, radius * 0.24)], count * 3);
    if (++count === MAX_BURNS) break;
  }
  return { sites, count };
}

const COMMON = /* glsl */ `
varying vec3 vRoadTrace;
uniform vec3 uRoadTrace;
uniform vec3 uRoadBurns[${MAX_BURNS}];
uniform int uRoadBurnCount;

float roadNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec4 x = mod(i.x + vec4(0.0, 1.0, 0.0, 1.0), 289.0);
  vec4 y = mod(i.y + vec4(0.0, 0.0, 1.0, 1.0), 289.0);
  vec4 h = mod((34.0 * x + 1.0) * x, 289.0) + y;
  h = fract(mod((34.0 * h + 1.0) * h, 289.0) / 41.0);
  vec2 sides = mix(h.xz, h.yw, f.x);
  return mix(sides.x, sides.y, f.y);
}
`;

const TRACES = /* glsl */ `{
  vec2 p = vRoadTrace.xy + uRoadTrace.xy;
  float age = uRoadTrace.z;
  float pixel = max(fwidth(p.x), fwidth(p.y));
  float detail = 1.0 - smoothstep(0.04, 0.24, pixel);
  float field = roadNoise(p * 0.19);
  float blot = roadNoise(p * 0.72 + field);
  float grain = roadNoise(p * 3.1 + blot);
  float spill = smoothstep(0.66, 0.79, 0.37 * field + 0.48 * blot + 0.15 * grain);
  diffuseColor.rgb *= 1.0 - age * spill * vec3(0.61, 0.58, 0.51);

  // A broken pair on the same bend, 1.54 m apart. Fade fine marks before they alias.
  float track = abs(abs(vRoadTrace.z + 0.52 * (field - 0.5)) - 0.77);
  float rubber = (1.0 - smoothstep(0.065, 0.14 + pixel, track))
                 * smoothstep(0.43, 0.67, field + 0.22 * (blot - 0.5)) * (0.68 + 0.32 * grain);
  diffuseColor.rgb *= 1.0 - age * detail * rubber * 0.53;

  // Rotate and jitter the droplet centres. A slanted band of mud breaks into small flecks.
  vec2 q = mat2(0.8, 0.6, -0.6, 0.8) * p * 3.8;
  vec3 h = fract(floor(q).xyx * vec3(0.1031, 0.1030, 0.0973));
  h += dot(h, h.yzx + 33.33);
  h = fract((h.xxy + h.yzz) * h.zyx);
  float d = length(fract(q) - 0.5 - (h.xy - 0.5) * 0.46);
  float drops = 1.0 - smoothstep(0.03 + 0.14 * h.z, 0.10 + 0.14 * h.z + pixel, d);
  float dirt = smoothstep(0.55, 0.74, 0.63 * grain + 0.37 * (1.0 - blot));
  diffuseColor.rgb *= 1.0 - age * dirt * (0.23 + 0.58 * detail * drops) * vec3(0.61, 0.83, 0.98);

  float charred = 0.0;
  for (int b = 0; b < ${MAX_BURNS}; b++) {
    if (b >= uRoadBurnCount) break;
    vec3 site = uRoadBurns[b];
    float rangeM = distance(vRoadTrace.xy, site.xy);
    charred = max(charred, 1.0 - smoothstep(0.24, 1.0, rangeM / max(0.01, site.z)
                  + 0.38 * (grain - 0.5) + 0.26 * (blot - 0.5)));
  }
  diffuseColor.rgb *= 1.0 - charred * (0.48 + 0.35 * age);
}`;

/** One patch per loaded city, on its existing asphalt material only. */
export function patchRoadTraces(ground, disaster, city, origin = [0, 0], roads = []) {
  if (!disaster?.aging || !disaster.traces || !(disaster.day > 0 && disaster.decay > 0)) return;
  const { asphalt } = streetSurfaces(ground);
  if (!asphalt || asphalt.geometry.hasAttribute("traceLane")) return;
  const mat = asphalt.material, seed = hash32(`road:${city}:${disaster.seed}`);
  const project = laneProjector(roads, seed);
  for (const mesh of asphalt.parent.children) {
    if (mesh.name === "ground:streets" && mesh.material === mat) project(mesh.geometry);
  }
  const age = disaster.decay * (0.72 + 0.28 * Math.min(1, disaster.day / 60));
  const field = [(seed & 65535) / 128, (seed >>> 16) / 128, age];
  const { sites, count } = burnSites(disaster.hotspots || [], origin);
  const previous = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (shader, renderer) => {
    previous.call(mat, shader, renderer);
    shader.uniforms.uRoadTrace = { value: field };
    shader.uniforms.uRoadBurnCount = { value: count };
    shader.uniforms.uRoadBurns = { value: sites };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float traceLane; varying vec3 vRoadTrace;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRoadTrace = vec3(position.xz, traceLane);");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${COMMON}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${TRACES}`);
  };
  mat.customProgramCacheKey = () => `road-traces:1:${key}`;
  mat.needsUpdate = true;
}
