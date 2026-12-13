// Coordinates are atlas kilometres, never the current layout ID. Neighbouring layouts
// therefore agree on field boundaries, the estuary plume and the eastern headlands.
import { KIND } from "./land-trees.js";

const mix = (a, b, t) => a + (b - a) * t;
const ramp = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const palette = {
  meadow: [0.28, 0.37, 0.125],
  moss: [0.082, 0.21, 0.105],
  heath: [0.265, 0.2, 0.122],
  reed: [0.32, 0.35, 0.11],
  mud: [0.1, 0.18, 0.145],
  dune: [0.63, 0.51, 0.286],
};

export function habitatMask(cls) {
  return [+(cls === "marsh"), +(cls === "farm"), +(cls === "hills"), +(cls === "land" || cls === "forest")];
}
export function surveyTint(cls,x,z,h,field) {
  if ((cls==="land"||cls==="rock") && h>620) {
    const blendRock=ramp(895,1310,h+180*(field(x*2,z*2)-0.5));
    return blend(blend([0.12,0.21,0.075],[0.34,0.38,0.154],field(x*3,z*3)),[0.266,0.246,0.224],blendRock);
  }
  return regionalGround(cls,x,z,h,field);
}

export function regionalGround(cls, x, z, h, field) {
  if (!["land", "marsh", "farm", "hills", "beach", "forest"].includes(cls)) return null;
  const f = field(x, z);
  if (cls === "forest") {
    const east = ramp(132, 151, x);
    return [0.031 + 0.081 * f, 0.085 + 0.146 * f, 0.046 + 0.039 * f + east * 0.022];
  }
  if (cls === "marsh") {
    const channel = Math.abs(Math.sin(z * 4.1 + x * 1.6 + 3.2 * field(x * 0.39, z * 0.39)));
    return blend(palette.mud, palette.reed, ramp(0.08, 0.47, channel) * (0.5 + 0.5 * f));
  }
  if (cls === "farm") {
    const row = Math.floor((x + z * 0.24) / 0.68),
      col = Math.floor((z - x * 0.24) / 0.42);
    return blend([0.16, 0.29, 0.098], [0.55, 0.45, 0.14], field(row, col));
  }
  if (cls === "hills") return blend(palette.heath, palette.moss, f);
  if (cls === "beach") return blend(palette.dune, [0.19, 0.2, 0.17], ramp(134, 149, x));
  const foothill = 1 - ramp(19, 45, z);
  const pasture = blend(palette.meadow, palette.moss, 0.22 * f + foothill * ramp(0.22, 0.88, f) * 0.66);
  return blend(pasture, palette.heath, ramp(360, 950, h) * 0.84);
}

// Break up the highland reservoir's banks with trees in sheltered coves and open clearings.
// Keep away from the spillway, towns, the layout pad and all actual water.
export function lakeWoods({ T, origin, size, field, surface, reach }) {
  const pos = [],
    attr = [],
    used = new Set();
  for (const lake of T.lakes) {
    const xs = lake.poly.map((p) => p[0]),
      zs = lake.poly.map((p) => p[1]);
    const xmin = Math.floor((Math.min(...xs) - 0.64) * 25),
      xmax = Math.ceil((Math.max(...xs) + 0.64) * 25);
    const zmin = Math.floor((Math.min(...zs) - 0.64) * 25),
      zmax = Math.ceil((Math.max(...zs) + 0.64) * 25);
    if (
      xmax / 25 < origin[0] - reach ||
      xmin / 25 > origin[0] + reach ||
      zmax / 25 < origin[1] - reach ||
      zmin / 25 > origin[1] + reach
    )
      continue;
    for (let i = xmin; i <= xmax; i++)
      for (let j = zmin; j <= zmax; j++) {
        const x = (i + field(i, j) * 0.83) / 25,
          z = (j + field(j, i) * 0.83) / 25;
        const lx = (x - origin[0]) * 1000,
          lz = (z - origin[1]) * 1000;
        const d = Math.max(Math.abs(lx) - size[0] / 2, Math.abs(lz) - size[1] / 2);
        if (d < 400 || d > reach * 1000 || used.has(i + "," + j) || field(x, z) < 0.34) continue;
        if ((z > 19 && x > 46 && x < 48) || T.waterAt(x, z) || T.urbanNear(x, z)) continue;
        const h = T.heightAt(x, z);
        if (h < lake.level || h > lake.level + 120 || T.classAt(x, z, h) !== "land") continue;
        if (
          ![
            [0.48, 0],
            [0, 0.48],
            [-0.48, 0],
            [0, -0.48],
          ].some(([u, v]) => T.waterAt(x + u, z + v)?.kind === "lake")
        )
          continue;
        used.add(i + "," + j);
        pos.push(lx, surface(lx, lz, h), lz);
        attr.push(
          field(x * 2, z * 2) > 0.42 ? KIND.groveConifer : KIND.groveBroad,
          52 + Math.floor(field(i + 3, j) * 36),
          Math.floor(field(i, j + 1) * 255),
          Math.floor(field(i - 3, j) * 255),
        );
      }
  }
  return { n: pos.length / 3, pos: new Float32Array(pos), attr: new Uint8Array(attr) };
}

// Mask channels are marsh, farm, ridge and meadow. The bands fade with distance.
export const GROUND_DETAIL = /* glsl */ `
  if (dot(vHabitat,vec4(1.0)) > 0.001) {
    vec2 p = pl.xz + uCloudOrigin;
    float n = lcNoise(p/205.0) * 0.61 + lcNoise(p/63.0) * 0.39;
    float visible = 1.0 - smoothstep(3800.0, 13000.0, length(vViewPosition));
    vec3 ground = diffuseColor.rgb * (0.79 + 0.39 * n);
    if (uTsCity.w > 0.5) {
      float tuft = lcNoise(p*0.58) * 0.5 + lcNoise(p*0.083)*0.5;
      ground *= 1.0 + (tuft-0.5)*0.42*(1.0-smoothstep(55.0,420.0,length(vViewPosition)));
    }
    if (vHabitat.x > 0.01) {
      float tidal = lcNoise(p/643.0 + 0.17*n);
      float channel = abs(tidal - 0.51);
      float reed = smoothstep(0.035,0.09,channel);
      vec3 mud = mix(vec3(0.046,0.128,0.142), vec3(0.14,0.185,0.084), smoothstep(0.018,0.045,channel));
      vec3 rush = mix(vec3(0.112,0.19,0.072),vec3(0.42,0.4,0.113),smoothstep(0.21,0.78,n));
      ground = mix(ground,mix(mud,rush,reed), vHabitat.x);
    }
    if (vHabitat.y > 0.01) {
      vec2 field = mat2(0.97,-0.24,0.24,0.97)*p / vec2(680.0,420.0);
      vec2 uv = min(fract(field),1.0-fract(field));
      float hedge = smoothstep(0.0,0.022,min(uv.x,uv.y));
      vec3 crop = mix(vec3(0.16,0.265,0.063),vec3(0.49,0.394,0.115),lcHash(floor(field)));
      ground = mix(ground,crop*(0.64+0.36*hedge),vHabitat.y*0.85);
    }
    if (vHabitat.z > 0.01) {
      float rock = smoothstep(0.41,0.62,n + (1.0-tsNL.y)*1.8);
      ground = mix(ground, vec3(0.235,0.17,0.112)*(0.72+0.54*n),rock*vHabitat.z);
    }
    diffuseColor.rgb = mix(diffuseColor.rgb,ground,visible*uTsOn*outC);
  }
`;
