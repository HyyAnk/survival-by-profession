import * as THREE from "../vendor/three.module.js";
import { drawGlass } from "./city-trace-glass.js";
import { drawMarks } from "./city-trace-marks.js";

// Two variations per motif. The same variation is used across fracture states.
const MODES = ["dust", "cracked", "partial", "shattered", "hand", "grime", "scorch", "shards"];
export const traceTile = (mode, variant) => MODES.indexOf(mode) * 2 + (variant & 1);

function makeSheet(seed) {
  if (typeof document === "undefined") return null; // CPU layout and camera gates
  const canvas = document.createElement("canvas");
  const size = 512;
  canvas.width = canvas.height = size * 4;
  const ctx = canvas.getContext("2d");
  for (const [i, mode] of MODES.entries()) for (let j = 0; j < 2; j++) {
    const tile = traceTile(mode, j);
    ctx.save();
    ctx.translate(tile % 4 * size, Math.floor(tile / 4) * size);
    ctx.beginPath();
    ctx.rect(0, 0, size, size);
    ctx.clip();
    (i < 4 ? drawGlass : drawMarks)(ctx, size, mode, seed + j);
    ctx.restore();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.flipY = false;
  return map;
}

const SAMPLE = /* glsl */ `
  uniform sampler2D uTraceSheet;
  vec3 traceMix(vec3 base, vec4 stamp) {
    if (stamp.w <= 0.0 || any(greaterThan(abs(stamp.xy - 0.5), vec2(0.5)))) return base;
    float index = floor(stamp.z + 0.5);
    vec2 tile = vec2(mod(index, 4.0), floor(index * 0.25));
    vec2 uv = (tile + clamp(stamp.xy, 0.008, 0.992)) * 0.25;
    vec4 pigment = texture2D(uTraceSheet, uv);
    return mix(base, pigment.rgb, pigment.a * stamp.w);
  }`;

// Reuse the city's toon pass, upstream weathering and the pavement's UVs.
function patch(material, sheet, key, varyings, attributes, vertex, fragment, uniforms = {}) {
  const previous = material.onBeforeCompile;
  const oldKey = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    Object.assign(shader.uniforms, { uTraceSheet: sheet }, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${varyings}\n${attributes}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${vertex}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${varyings}\n${SAMPLE}`)
      .replace("#include <alphatest_fragment>", `#include <alphatest_fragment>\n${fragment}`);
  };
  material.customProgramCacheKey = () => `city-traces:${key}:${oldKey}`;
  material.needsUpdate = true;
}

export function traceMaterials(seed) {
  let sheet;
  function texture() {
    return sheet ??= { value: makeSheet(seed) };
  }
  function facade(material) {
    patch(material, texture(), "front", "varying vec4 vTraceA, vTraceB;",
      "attribute vec4 traceA, traceB;", "vTraceA = traceA; vTraceB = traceB;",
      "diffuseColor.rgb = traceMix(traceMix(diffuseColor.rgb, vTraceA), vTraceB);");
  }
  function pavement(material, spills) {
    if (!material || !spills.length) return;
    const count = spills.length;
    patch(material, texture(), `spill:${count}`, `varying vec2 vSpillAt; uniform vec3 uSpills[${count}];`,
      "", "vSpillAt = position.xz;", `
        for (int i = 0; i < ${count}; ++i) {
          vec2 uv = (vSpillAt - uSpills[i].xy) / 1.9 + 0.5;
          diffuseColor.rgb = traceMix(diffuseColor.rgb, vec4(uv, uSpills[i].z, 1.0));
        }`, { uSpills: { value: spills.flat() } });
  }
  return { facade, pavement };
}
