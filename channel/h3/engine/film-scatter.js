import { Vector3, Vector4 } from "../vendor/three.module.js";

// A single soft cone under a ceiling fixture. Integrate three overlapping
// Gaussian slices along the eye ray, truncated at the first opaque surface.
// No screen-space march, jitter, history or sampling of the previous camera.
export const scatterGLSL = /* glsl */ `
  uniform vec4 uShaftSource;
  uniform vec3 uShaftDown, uShaftFlux;

  vec3 filmScatter(vec3 viewPos) {
    float stopAt = length(viewPos);
    vec3 ray = viewPos / max(0.001, stopAt);
    float haze = 0.0;
    for (int i = 0; i < 3; i++) {
      float h = (0.13 + float(i) * 0.28) * uShaftSource.w;
      float rad = 0.13 + h * 0.29;
      vec3 p = uShaftSource.xyz + h * uShaftDown;
      // Stretch along the vertical axis so adjacent lobes overlap smoothly.
      vec3 d = ray - 0.58 * dot(ray, uShaftDown) * uShaftDown;
      p -= 0.58 * dot(p, uShaftDown) * uShaftDown;
      float t = dot(p, d) / dot(d, d);
      vec3 offset = p - t * d;
      float width = rad * inversesqrt(dot(d, d));
      float visible = smoothstep(-width, width, stopAt - t) - smoothstep(-width, width, -t);
      haze += visible * exp(-dot(offset, offset) / (rad * rad)) / (1.0 + h * h);
    }
    return uShaftFlux * haze;
  }
`;

export function createFilmScatter(lights, film) {
  if (!film?.shafts || film.blackout) return null;
  const point = new Vector3();
  // Stable choice across cuts. Ignore handheld props, transient FX and low
  // desk lights. Grouped sources use their actual world transform.
  const lamp = lights.find(light => light.isPointLight && light.intensity > 0 &&
    light.getWorldPosition(point).y >= 2.5 && (light.distance === 0 || light.distance >= 3));
  if (!lamp) return null;
  const source = new Vector4(), down = new Vector3(), flux = new Vector3();
  const uniforms = { uShaftSource: { value: source }, uShaftDown: { value: down }, uShaftFlux: { value: flux } };
  let density = film.outdoor ? 0 : 1;
  function setSky(state) {
    // Only suspended moisture, never an already wet street on a clear night.
    density = Math.min(1, Math.max(state.rain, state.snow, 1 - (state.vis ?? 200) / 100, 0));
  }
  function update(camera) {
    flux.set(0, 0, 0);
    if (!density || !(lamp.intensity > 0) || !lamp.layers.test(camera.layers)) return;
    for (let node = lamp; node; node = node.parent) if (!node.visible) return;
    lamp.getWorldPosition(point);
    const reach = Math.min(point.y, 3.2, (lamp.distance || 10) * 0.52);
    if (reach < 0.1) return;
    point.applyMatrix4(camera.matrixWorldInverse);
    source.set(point.x, point.y, point.z, reach);
    down.set(0, -1, 0).transformDirection(camera.matrixWorldInverse);
    const { r, g, b } = lamp.color;
    flux.set(r, g, b).multiplyScalar(0.055 * density * lamp.intensity / (lamp.intensity + 2));
  }
  return { uniforms, update, setSky };
}
