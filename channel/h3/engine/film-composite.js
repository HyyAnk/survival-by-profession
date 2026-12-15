import { Vector3 } from "../vendor/three.module.js";
import { createFilmProbes } from "./film-probes.js";
import { bounceGLSL, createFilmBounce } from "./film-bounce.js";
import { scatterGLSL, createFilmScatter } from "./film-scatter.js";

// Compiled into the ink pass only for Film. All inputs are linear radiance or view-space metres.
// Paired depth differences cancel a sloping plane. Reject large jumps at distant silhouettes.
export const filmFunctions = /* glsl */ `
  uniform vec4 uFilm;
  uniform vec2 uAtmosphere;

  float crease(vec2 stepUV, float z, float scale) {
    vec2 delta = z - vec2(readDist(vUv + stepUV), readDist(vUv - stepUV));
    vec2 weight = 1.0 - smoothstep(vec2(scale), vec2(scale * 3.0), abs(delta));
    return smoothstep(0.04, 0.95, dot(delta, weight) / scale);
  }

  vec3 lampSample(vec2 offset) {
    vec3 c = texture2D(tColor, vUv + offset / uResolution).rgb;
    float peak = max(c.r, max(c.g, c.b));
    return min(c, vec3(2.1)) * smoothstep(0.70, 1.4, peak);
  }

  vec3 filmGrade(vec3 c, float z, float solidMask) {
    if (uFilm.y > 0.0 && solidMask > 0.0 && z < 24.0) {
      float scale = clamp(z * 0.027, 0.055, 0.28);
      vec2 r = vec2(clamp(39.0 / max(z, 1.0), 3.0, 14.0)) / uResolution;
      float ao = crease(vec2(r.x, 0.0), z, scale) + crease(vec2(0.0, r.y), z, scale)
               + crease(0.65 * r, z, scale) + crease(0.65 * vec2(r.x, -r.y), z, scale);
      c *= 1.0 - 0.25 * ao * uFilm.y * (1.0 - smoothstep(12.0, 24.0, z));
    }
    if (uFilm.z > 0.0) {
      vec3 glow = lampSample(vec2(2.5, 1.5)) + lampSample(vec2(-1.5, 2.5))
                + lampSample(vec2(-2.5, -1.5)) + lampSample(vec2(1.5, -2.5))
                + lampSample(vec2(7.5, -2.5)) + lampSample(vec2(-7.5, 2.5))
                + lampSample(vec2(2.5, 7.5)) + lampSample(vec2(-2.5, -7.5));
      c += glow * (uFilm.z * 0.125);
    }
    c = max(vec3(0.0), c * uFilm.x);
    float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
    float shadow = 1.0 - smoothstep(0.02, 0.38, lum);
    c *= 1.0 + vec3(-0.17, 0.035, 0.23) * uAtmosphere.x * shadow;
    c += vec3(0.0014, 0.0022, 0.0038) * shadow * uAtmosphere.x;
    c *= 1.0 + vec3(0.8, 0.1, -0.65) * uAtmosphere.y * (1.0 - shadow);
    // Preserve chroma above the shoulder, even on red beacons and emissive screens.
    float peak = max(c.r, max(c.g, c.b));
    float hot = max(peak - 0.67, 0.0);
    c *= (min(0.67, peak) + hot / (1.0 + 3.0 * hot)) / max(0.00001, peak);
    vec2 d = vUv - 0.5;
    return c * (1.0 - uFilm.w * dot(d, d));
  }
`;

export function filmUniforms(film) {
  if (!film) return {};
  return {
    uFilm: { value: [film.exposure, film.occlusion, film.bloom, film.vignette] },
    uAtmosphere: { value: [film.cool, film.warmth] },
  };
}

// Sample the same interpolated state as sky.js, never the previous frame.
export function updateFilmSky(uniforms, film, state) {
  const daylight = Math.cos((state.hour - 12) * Math.PI / 12);
  const night = Math.min(1, Math.max(0, (0.03 - daylight) * 2.5));
  const twilight = Math.max(0, 1 - Math.abs(daylight) * 2.5);
  const wet = Math.min(1, Math.max(state.wet, state.snow, state.grey));
  const [grade, tint] = [uniforms.uFilm.value, uniforms.uAtmosphere.value];
  if (film.autoExposure) grade[0] = 1 + 0.12 * night;
  tint[0] = film.blackout ? 0.9 : 0.17 + 0.57 * night + 0.39 * wet * (1 - night);
  tint[1] = 0.035 + 0.105 * twilight * (1 - wet);
}

// Return from the ground onto lower-facing planes. Sample the scene's live
// hemisphere colours, including weather interpolation and sky intensity.
const skyGLSL = /* glsl */ `
  uniform vec3 uGroundFlux, uGroundUp;
  vec3 groundBounce(vec3 color, vec3 n, float z) {
    float lower = 1.0 - smoothstep(-0.85, 0.7, dot(n, uGroundUp));
    // The dark toon ramp can be almost black. A small diffuse floor keeps
    // downward-facing cloth readable in rain without lifting the road or sky.
    vec3 diffuse = sqrt(clamp(color, 0.0, 0.4) + vec3(0.004));
    return color + diffuse * uGroundFlux * lower * (1.0 - smoothstep(18.0, 42.0, z));
  }
`;

function groundReturn(lights, film) {
  if (!film.outdoor || !film.bounce || film.blackout) return null;
  const sky = lights.find(light => light.isHemisphereLight);
  if (!sky) return null;
  const flux = new Vector3(), up = new Vector3();
  const uniforms = { uGroundFlux: { value: flux }, uGroundUp: { value: up } };
  let wet = 0;
  function update(camera) {
    up.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
    flux.set(0, 0, 0);
    if (!(sky.intensity > 0) || !sky.layers.test(camera.layers)) return;
    for (let node = sky; node; node = node.parent) if (!node.visible) return;
    const gain = sky.intensity * (0.32 + 1.55 * wet);
    const reflect = key => Math.min(0.11, gain * (sky.groundColor[key] + 0.52 * sky.color[key]));
    flux.set(reflect("r"), reflect("g"), reflect("b"));
  }
  return { uniforms, update, setSky: state => { wet = Math.max(0, Math.min(1, state.wet)); } };
}

// Bind a fixed shader variant at mount. A disabled effect consumes no taps,
// uniforms or fragment work. View transforms are current after the colour draw.
export function createFilmLighting(scene, camera, film, doorOpening) {
  const probes = createFilmProbes(camera, film, doorOpening);
  if (!film?.bounce && !film?.shafts && !probes) return null;
  const lights = [];
  scene.traverse(node => { if (node.isLight) lights.push(node); });
  const bounce = createFilmBounce(lights, film);
  const scatter = createFilmScatter(lights, film);
  const ground = groundReturn(lights, film);
  if (!bounce && !scatter && !ground && !probes) return null;
  const uniforms = { ...bounce?.uniforms, ...scatter?.uniforms, ...ground?.uniforms, ...probes?.uniforms,
    uInvLens: { value: camera.projectionMatrixInverse } };
  const glsl = /* glsl */ `
    uniform mat4 uInvLens;
    ${bounce ? bounceGLSL : ""}
    ${scatter ? scatterGLSL : ""}
    ${ground ? skyGLSL : ""}
    ${probes?.glsl ?? ""}
    vec3 lightSurfaces(vec3 c, vec3 packedN, float z) {
      // A centre sample must be solid. Neighbouring geometry must never turn
      // an ink mask, the sky or the sea into a diffuse receiver.
      if (packedN.b < 0.45 || distance(packedN, uClearN) < 0.03) return c;
      vec3 n = normalize(packedN * 2.0 - 1.0);
      vec3 ray = (uInvLens * vec4(vUv * 2.0 - 1.0, 0.0, 1.0)).xyz;
      vec3 p = ray * (z / max(0.00001, -ray.z));
      ${bounce ? "c = filmBounce(c, p, n);" : ""}
      ${probes ? "c = indirectLight(c, p, n);" : ""}
      ${ground ? "c = groundBounce(c, n, z);" : ""}
      ${scatter ? "c += filmScatter(p);" : ""}
      return c;
    }
  `;
  return {
    uniforms, glsl,
    update() { bounce?.update(camera); scatter?.update(camera); ground?.update(camera); probes?.update?.(); },
    setSky(state) {
      // Interior shafts have their own density, independent of outdoor fog.
      if (film.outdoor) scatter?.setSky(state);
      ground?.setSky(state);
      probes?.setSky(state);
    },
    dispose() { probes?.dispose(); },
  };
}
