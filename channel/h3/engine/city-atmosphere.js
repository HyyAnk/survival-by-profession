import { Color, MathUtils } from "../vendor/three.module.js";
const { smoothstep } = MathUtils;
const duskSky = new Color("#5353a4"), twilight = new Color("#e6869e");
const fill = new Color("#7386d4"), shadow = new Color("#514975");

export function aerialLight(elevation, cover) {
  const clear = 1 - Math.min(1, Math.max(0, cover));
  const dusk = (1 - smoothstep(Math.abs(elevation - 2), 1, 19)) * clear;
  const night = 1 - smoothstep(elevation, -10, 5);
  return { dusk, night, windows: (1 - smoothstep(elevation, -5, 12)) * 0.64 };
}

// Work on the fresh timeline sample, never the colour of the preceding frame.
export function tintCitySky(light, { dusk, night }) {
  light.zen.lerp(duskSky, 0.82 * dusk);
  light.hor.lerp(twilight, 0.54 * dusk);
  light.hs.lerp(fill, 0.65 * dusk);
  light.hg.lerp(shadow, 0.62 * dusk);
  light.hI *= 1 + 0.22 * dusk + 0.08 * night;
}

export const aerialComposite = /* glsl */ `
  ink *= 1.0 - 0.83 * smoothstep(90.0, 1050.0, centerDist);
  // Restrict the soft halo to bright surfaces, leave the sky and dark ink intact.
  vec3 halo = vec3(0.0);
  for (int j = 0; j < 6; j++) {
    float angle = float(j) * 1.04719755;
    vec2 uv = vUv + vec2(cos(angle),sin(angle)) * 3.2 / uResolution;
    vec3 c = texture2D(tColor, uv).rgb;
    halo += c * smoothstep(0.40, 0.92, max(c.r, max(c.g,c.b)));
  }
  baseCol.rgb += 0.022 * halo * (1.0 - sky);
  baseCol.rgb = mix(baseCol.rgb, baseCol.rgb * vec3(0.88,0.98,1.17), 0.65 * (1.0 - smoothstep(0.06,0.35,baseCol.r)));
`;

export const aerialHaze = /* glsl */ `
  {
    float pathM = distance(cameraPosition, vSbpWPos);
    float air = (1.0 - exp(-max(pathM - 90.0, 0.0) * 0.00029)) * 0.62;
    vec3 scatter = mix(uSbpSky, vec3(0.22,0.31,0.62) * length(uSbpSky), 0.56);
    outgoingLight = mix(outgoingLight, scatter, air);
  }
`;
