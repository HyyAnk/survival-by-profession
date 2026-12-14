import { hash32 } from "../../atlas/kit/kit.mjs";

// Calendar exposure continues after D1 damage has saturated. A broken street
// does not instantly become a mature garden when decay is overridden.
export function reclamation(d) {
  if (!d?.aging || d.world !== "W01" || !d.day || d.elapsedHours <= 14*24) return null;
  const days = d.elapsedHours / 24;
  const ramp = (start,end) => Math.max(0,Math.min(1,(days-start)/(end-start)));
  const rust = d.decay * (.35*ramp(14,55)+.4*ramp(55,155)+.25*ramp(155,365));
  const growth = d.weeds * (.32*ramp(14,60)+.34*ramp(60,165)+.34*ramp(165,365));
  const vines = d.weeds * (.38*ramp(35,110)+.62*ramp(110,365));
  if (!(rust || growth)) return null;
  return { rust, growth, vines };
}

export function weedField(disaster, city) {
  if (!disaster?.aging || !(disaster.day > 0 && disaster.weeds > 0)) return null;
  const key = hash32(`verge:${city}:${disaster.seed}`);
  // Keep the patch centres fixed. The existing D1 density reaches its maximum on Day 40,
  // while height and the extent of individual colonies keep changing through Day 60.
  return [(key & 65535) / 128, (key >>> 16) / 128, Math.min(1, disaster.day / 60) * disaster.weeds];
}

// Injected inside the existing tuft vertex shader after the road/kerb mask test.
// Interpolate the four neighbours so that clumps do not follow square mask cells.
export const WEED_GROWTH = /* glsl */ `
  vPWeed = 0.0;
  if (weedK > 0.0) {
    vec2 patchAt = xz * 0.23 + uWeedField.xy;
    vec2 cell = floor(patchAt), f = smoothstep(vec2(0.0), vec2(1.0), fract(patchAt));
    float moisture = mix(mix(tH(cell), tH(cell + vec2(1, 0)), f.x),
                         mix(tH(cell + vec2(0, 1)), tH(cell + vec2(1)), f.x), f.y);
    float growth = uWeedField.z;
    float colony = smoothstep(0.43, 0.78, moisture + 0.24 * growth + 0.1 * (h3 - 0.5));
    float height = mix(0.34, 1.0, uWeeds) + growth * (m.b > 0.75 ? 0.95 : 0.32);
    weedK *= colony * height;
    vPWeed = clamp(0.18 + 0.68 * moisture + 0.18 * (aBlade - 0.5), 0.0, 1.0);
  }`;

// Fresh shoots stay green beside dry lawns. Keep a dark foot and a sunlit, warmer tip.
export const WEED_COLOR = /* glsl */ `
  vec3 shoot = mix(vec3(0.049, 0.074, 0.030), vec3(0.32, 0.39, 0.115), vPTip);
  c = mix(c, shoot, vPWeed);`;
