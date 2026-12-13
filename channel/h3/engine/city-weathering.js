// The kit's opaque shell only. Concrete and stone can also be paving, with their own paint shader.
import { hash32 } from "../../atlas/kit/kit.mjs";

const SHELL = new Set(["wall_a", "wall_b", "wall_c", "roof_flat", "roof_pitch", "chimney"]);
export const weatheringSlot = slot => SHELL.has(slot);

// The tile batch is already in layout metres. Height above the model foot survives merging
// in weatherHeight, so a hillside street and a port both get the tide mark at the plinth.
const VERTEX = /* glsl */ `
  vAgeSite = vec3(position.xz, weatherHeight);
  float across = abs(normal.x) > abs(normal.z) ? position.z : position.x;
  vAgeFace = abs(normal.y) > 0.65 ? position.xz : vec2(across, weatherHeight);
`;

const COMMON = /* glsl */ `
varying vec3 vAgeSite;
varying vec2 vAgeFace;
uniform vec4 uCityAge; // site offset xy, exposure, growth

// Smooth value noise. Evaluate the four corners together, without a texture or frame history.
float ageNoise(vec2 p) {
  vec2 cell = mod(floor(p), 289.0);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec4 x = mod(cell.x + vec4(0.0, 1.0, 0.0, 1.0), 289.0);
  vec4 y = mod(cell.y + vec4(0.0, 0.0, 1.0, 1.0), 289.0);
  vec4 h = mod((34.0 * x + 1.0) * x, 289.0) + y;
  h = fract(mod((34.0 * h + 1.0) * h, 289.0) / 41.0);
  vec2 row = mix(h.xz, h.yw, f.x);
  return mix(row.x, row.y, f.y);
}
`;

const FRAGMENT = /* glsl */ `{
  // A shared, slow field groups damp patches along a block. Runoff is vertical on
  // walls, laid along the deck on roofs. Fade fine features before they alias.
  vec2 site = vAgeSite.xy + uCityAge.xy;
  vec2 face = vAgeFace + uCityAge.yx;
  float height = max(0.0, vAgeSite.z);
  float pixelM = max(fwidth(vAgeFace.x), fwidth(vAgeFace.y));
  float damp = ageNoise(site * 0.093);
  float wash = ageNoise(face * vec2(0.94, 0.38) + damp);
  float streak = ageNoise(face * vec2(5.6, 0.63) + wash * 0.74);
  float detail = 1.0 - smoothstep(0.025, 0.135, pixelM);
  float soak = smoothstep(0.26, 0.69, wash * 0.72 + damp * 0.28);
  float runoff = smoothstep(0.46, 0.77, mix(wash, streak, 0.6 * detail)) * (0.25 + 0.85 * soak);
  float splash = 1.0 - smoothstep(0.08, 0.35 + 1.1 * damp + 0.4 * wash, height);
  float grime = uCityAge.z * (0.07 + 0.11 * damp + 0.24 * runoff + 0.35 * splash);
  diffuseColor.rgb *= 1.0 - grime * vec3(0.95, 1.0, 1.09);

  // Rooted, ragged colonies follow the wettest patches. The age only raises the
  // growth front, leaving the original cluster positions intact on every revisit.
  if (height < 3.3 && uCityAge.w > 0.0) {
    // Tall broken clumps and a second, oblique layer of small leaves. Each fades
    // at its own pixel footprint so distant growth keeps its broad silhouette.
    float clump = mix(0.5, ageNoise(face * vec2(7.3, 4.6) + streak * 0.67), detail);
    float closeUp = 1.0 - smoothstep(0.012, 0.052, pixelM);
    float leaf = mix(0.5, ageNoise(mat2(13.0, -4.0, 6.0, 18.0) * face + clump), closeUp);
    float wet = 0.46 * damp + 0.32 * wash + 0.22 * mix(0.5, streak, detail);
    float ragged = 0.62 * (clump - 0.5) + 0.43 * (leaf - 0.5);
    float reach = uCityAge.w * max(0.0, 0.10 + 2.45 * smoothstep(0.39, 0.82, wet) + ragged);
    float edge = 0.018 + min(1.3 * pixelM, 0.18);
    float cover = 1.0 - smoothstep(reach - edge, reach + edge, height);
    float gaps = smoothstep(0.15, 0.38, mix(clump, leaf, 0.34));
    float moss = cover * gaps * smoothstep(0.27, 0.58, wet) * smoothstep(0.0, 0.55, uCityAge.w);
    float tips = smoothstep(0.32, 0.73, mix(clump, leaf, 0.72));
    vec3 olive = mix(vec3(0.052, 0.084, 0.042), vec3(0.19, 0.24, 0.089), tips);
    diffuseColor.rgb = mix(diffuseColor.rgb, olive, moss * 0.83);
  }
}`;

/** Install once per eligible city material before the terrain lighting hook. */
export function patchWeathering(material, disaster, city) {
  if (!disaster?.aging || !(disaster.day > 0) || !(disaster.decay > 0 || disaster.weeds > 0)) return;
  const seed = hash32(`weather:${city}:${disaster.seed}`);
  const age = Math.min(1, disaster.day / 60);
  const exposure = disaster.decay * (0.45 + 0.55 * age);
  const growth = disaster.weeds * (0.28 + 0.72 * age);
  const values = [(seed & 65535) / 64, (seed >>> 16) / 64, exposure, growth];
  const previous = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    shader.uniforms.uCityAge = { value: values };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float weatherHeight; varying vec3 vAgeSite; varying vec2 vAgeFace;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${VERTEX}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${COMMON}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${FRAGMENT}`);
  };
  material.customProgramCacheKey = () => `city-weather:1:${key}`;
  material.needsUpdate = true;
}
