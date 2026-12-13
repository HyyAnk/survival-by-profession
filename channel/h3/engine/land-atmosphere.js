import * as THREE from "../vendor/three.module.js";

// Both projections use the same atlas-space cloud field and clock. No frame-to-frame accumulation.
export function cloudUniforms(origin = [0, 0]) {
  return {
    uCloudOrigin: { value: new THREE.Vector2(origin[0] * 1000, origin[1] * 1000) },
    uCloudShift: { value: new THREE.Vector2() },
    uCloudLight: { value: new THREE.Vector3() },
    uCloudState: { value: new THREE.Vector3() },
  };
}

export function setClouds(U, time, weather, sun, day, mist) {
  U.uCloudShift.value.set(...weather.wind).multiplyScalar(-time * 3.5);
  U.uCloudLight.value.copy(sun);
  U.uCloudState.value.set(weather.cloud, day * (1 - weather.grey), mist);
}

export const CLOUD_FIELD = /* glsl */ `
uniform vec2 uCloudOrigin, uCloudShift;
uniform vec3 uCloudLight, uCloudState;
float lcHash(vec2 p) {
  p = fract(p * vec2(0.1031,0.11369));
  p += dot(p,p.yx + 19.19);
  return fract((p.x + p.y) * p.x);
}
float lcNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  return mix(mix(lcHash(i),lcHash(i+vec2(1,0)),f.x),
             mix(lcHash(i+vec2(0,1)),lcHash(i+vec2(1,1)),f.x),f.y);
}
float lcDeck(vec3 point, vec3 ray) {
  vec2 p = point.xz + uCloudOrigin + uCloudShift;
  p += ray.xz * max(0.0, 3400.0 - point.y) / max(0.065, ray.y);
  p *= 0.00043;
  return 0.69 * lcNoise(p) + 0.31 * lcNoise(p * 2.13 + 13.1);
}
float lcCover(float field) {
  float edge = 0.7 - 0.61 * uCloudState.x;
  return smoothstep(edge - 0.06, edge + 0.12, field);
}
`;

export const CLOUD_LIGHT = /* glsl */ `
if (uCloudState.y > 0.001 && uTsOn > 0.0) {
  vec3 place = (uTsL * vec4(vTsW,1.0)).xyz;
  float shade = lcCover(lcDeck(place, uCloudLight));
  float weight = smoothstep(0.0, 0.22, uCloudLight.y) * uCloudState.y * uTsOn;
  outgoingLight *= 1.0 - vec3(0.32,0.29,0.22) * shade * weight;
}
`;

export const VALLEY_MIST = /* glsl */ `
#ifdef USE_FOG
if (uCloudState.z > 0.001 && uTsOn > 0.0) {
  vec3 place = (uTsL * vec4(vTsW,1.0)).xyz;
  float fold = lcNoise((place.xz + uCloudOrigin + uCloudShift * 0.27) / 1370.0);
  float low = 1.0 - smoothstep(65.0, 460.0 + fold * 270.0, place.y);
  float bank = smoothstep(600.0, 6200.0, length(vViewPosition)) * (0.24 + 0.76 * fold);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, low * bank * uCloudState.z * uTsOn);
}
#endif
`;
