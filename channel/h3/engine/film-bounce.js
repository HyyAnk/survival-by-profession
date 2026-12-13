import { Vector3, Vector4 } from "../vendor/three.module.js";

// Approximate the first diffuse return from a broad patch below each practical.
// The patch is world-anchored, including for a fixture just outside the frame.
// No scene colour history, extra texture fetches or new Three.js lights.
const MAX_SOURCES = 4;

export const bounceGLSL = /* glsl */ `
  uniform vec4 uBouncePatch[${MAX_SOURCES}];
  uniform vec4 uBounceFlux[${MAX_SOURCES}];
  uniform vec3 uBounceUp;

  vec3 filmBounce(vec3 color, vec3 viewPos, vec3 viewNormal) {
    vec3 indirect = vec3(0.0);
    vec3 glint = vec3(0.0);
    float grazing = 1.0 - smoothstep(0.04, 0.62, dot(viewNormal, normalize(-viewPos)));
    for (int i = 0; i < ${MAX_SOURCES}; i++) {
      vec3 lamp = uBouncePatch[i].xyz - viewPos;
      float lamp2 = dot(lamp, lamp);
      vec3 flux = uBounceFlux[i].rgb;
      float red = smoothstep(0.0, 0.095, flux.r - max(flux.g, flux.b));
      float range2 = lamp2 * uBouncePatch[i].w * (1.0 + 0.68 * red);
      float edge = max(0.0, 1.0 - range2 * range2);
      vec3 patchDir = lamp - uBounceUp * uBounceFlux[i].w;
      float d2 = dot(patchDir, patchDir);
      float wrap = 0.62 + 0.38 * dot(viewNormal, patchDir) * inversesqrt(d2 + 0.5);
      indirect += flux * (edge * edge * wrap / (1.0 + 0.18 * d2));
      // At grazing angles, only the side facing the actual fixture catches it.
      float facing = max(0.0, dot(viewNormal, lamp)) * inversesqrt(lamp2 + 0.04);
      glint += flux * (edge * edge * facing * (0.035 + 0.64 * red) / (1.0 + 0.3 * lamp2));
    }
    // The colour buffer is already lit. Estimate diffuse reflectance, protecting
    // deep inks, emissive screens and the lit side of light-coloured faces.
    float peak = max(color.r, max(color.g, color.b));
    vec3 diffuse = max(color, vec3(0.0));
    diffuse = mix(diffuse, vec3(dot(diffuse, vec3(0.2126, 0.7152, 0.0722))), 0.32);
    diffuse *= inversesqrt(diffuse + vec3(0.035));
    vec3 returned = diffuse * min(indirect, vec3(0.18)) + grazing * min(glint, vec3(0.055));
    return color + returned * (1.0 - smoothstep(0.28, 0.8, peak));
  }
`;

function priority(light) {
  const { r, g, b } = light.color;
  const chroma = Math.max(r, g, b) - Math.min(r, g, b);
  return Math.min(4, light.intensity) * (0.25 + chroma);
}

function active(light, camera) {
  if (!(light.intensity > 0) || !light.layers.test(camera.layers)) return false;
  for (let node = light; node; node = node.parent) if (!node.visible) return false;
  return true;
}

export function createFilmBounce(lights, film) {
  if (!film?.bounce || film.blackout) return null;
  // Reserve stable slots at mount, before the first seek. Exclude transient FX
  // pools initialised at zero. A pulsing source cannot evict its neighbours.
  const sources = lights.filter(light => light.isPointLight && light.intensity > 0)
    .sort((a, b) => priority(b) - priority(a)).slice(0, MAX_SOURCES);
  if (!sources.length) return null;
  const patches = Array.from({ length: MAX_SOURCES }, () => new Vector4(0, 0, 0, 0));
  const flux = patches.map(p => p.clone());
  const up = new Vector3();
  const pos = new Vector3();
  const uniforms = { uBouncePatch: { value: patches }, uBounceFlux: { value: flux }, uBounceUp: { value: up } };

  function update(camera) {
    up.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
    for (let i = 0; i < sources.length; i++) {
      const light = sources[i];
      if (!active(light, camera)) {
        flux[i].set(0, 0, 0, 0);
        patches[i].set(0, 0, 0, 0);
        continue;
      }
      light.getWorldPosition(pos).applyMatrix4(camera.matrixWorldInverse);
      const { r, g, b } = light.color;
      const red = Math.max(0, Math.min(1, (r - Math.max(g, b) - 0.4) * 2));
      const blue = Math.max(0, Math.min(1, (b - r - 0.15) * 2));
      const range = light.distance > 0 ? Math.min(light.distance, 7) : 7;
      patches[i].set(pos.x, pos.y, pos.z, 1 / (range * range));
      const gain = (film.outdoor ? 0.21 : 0.34) * (1 - 0.35 * red - 0.2 * blue) * light.intensity / (2.1 + light.intensity);
      flux[i].set(r * gain, g * gain, b * gain, Math.min(1.35, 0.22 * range));
    }
  }
  return { uniforms, update };
}
