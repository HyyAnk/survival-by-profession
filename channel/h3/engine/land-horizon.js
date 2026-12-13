import * as THREE from "../vendor/three.module.js";
import { WATER_LOOK } from "./land-water.js";
import { shoreline } from "./land-shore.js";
import { FAR_STEP, mountainRelief, ringSurface } from "./land-relief.js";
import { regionalGround, lakeWoods } from "./land-regions.js";
import { coastalCliffs } from "./land-cliffs.js";
import { woodland } from "./land-woodland.js";
import { buildLandTrees } from "./land-trees.js";

export const FAR_CLASS = {
  sea: "#6f93a6",
  river: "#6f93a6",
  lake: "#6f93a6",
  beach: "#d9c9a0",
  marsh: "#7d8a5a",
  farm: "#b5b878",
  forest: "#5f7f55",
  hills: "#9aa36f",
  rock: "#8f8a84",
  snow: "#eef1f4",
  land: "#a4ae7c",
  urban: "#a9a69c",
};

export function gridMesh(pos, col, idx, mat, name) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true;
  m.name = name;
  return m;
}

export function buildHorizon({
  T,
  layout,
  inner,
  horizon,
  raw,
  waterAt,
  colors,
  toon,
  group,
  waterMesh,
  rmatW,
  refl,
  noInk,
  stats,
  landRocks,
  landTrees,
}) {
  const terr = layout.terrain,
    O = layout.frame?.origin_km || [0, 0];
  const [W, D] = layout.size_m;
  const km = (x, z) => [O[0] + x / 1000, O[1] + z / 1000];
  // ---------- the land round the city, out to the horizon (two rings, coarser further out) ----------
  const field = woodland(terr?.seed);
  const grids = [],
    surface = ringSurface(grids);
  if (T && horizon) {
    const relief = mountainRelief(terr.seed, terr.layers.peaks);
    const rings = [
      [horizon.near ?? 3000, 30, -0.5],
      [horizon.far ?? 24000, FAR_STEP, -1.5],
    ];
    const ringWaterR = rmatW({ look: WATER_LOOK.sea, ocean: true }); // both rings' water reflects (see seaMat)
    let hole = inner;
    for (const [R, step, drop] of rings) {
      const x0 = -W / 2 - R,
        z0 = -D / 2 - R,
        nx = Math.ceil((W + 2 * R) / step),
        nz = Math.ceil((D + 2 * R) / step);
      const masks = [],
        pos = [],
        col = [],
        idx = [],
        wet = [],
        c = new THREE.Color(),
        isW = [],
        bed = [],
        surf = [];
      for (let j = 0; j <= nz; j++)
        for (let i = 0; i <= nx; i++) {
          // Only sea needs a ring surface. Inland water has dedicated continuous meshes.
          const x = x0 + i * step,
            z = z0 + j * step,
            h = raw(x, z),
            w = waterAt(x, z),
            sea = w?.kind === "sea" && h < 0.2;
          const inland = !sea && w && h < w.level && step === FAR_STEP;
          const margin = Math.max(Math.abs(x) - W / 2, Math.abs(z) - D / 2);
          const y = h > 620 && !w && !T.isUrban(...km(x, z)) ? relief(...km(x, z), h, margin) : h;
          isW.push(sea ? 2 : w?.kind === "lake" ? 3 : inland ? 1 : 0);
          bed.push(sea ? Math.max(0, -h) : 0);
          surf.push(Math.abs(h) < 5 && !T.urbanNear(...km(x, z)) ? 1 : 0);
          pos.push(x, sea ? 0 : inland ? w.level - 1.5 : Math.max(y + drop, 1), z);
          const cls = sea || inland ? null : T.classAt(...km(x, z), h);
          c.set(cls ? FAR_CLASS[cls] || FAR_CLASS.land : colors.water);
          masks.push(+(cls === "marsh"), +(cls === "farm"), +(cls === "hills"), +(cls === "land" || cls === "forest"));
          const tint = cls && (landTrees || cls !== "forest") ? regionalGround(cls, ...km(x, z), h, field) : null;
          if (tint) c.setRGB(...tint);
          col.push(c.r, c.g, c.b);
        }
      const clip = shoreline({ pos, col, bed, surf, isW, waterAt, natural: (x, z) => !T.urbanNear(...km(x, z)) });
      const keep = (x, z) =>
        !(x > hole[0] + step && x + step < hole[2] - step && z > hole[1] + step && z + step < hole[3] - step);
      for (let j = 0; j < nz; j++)
        for (let i = 0; i < nx; i++) {
          if (!keep(x0 + i * step, z0 + j * step)) continue;
          const a2 = j * (nx + 1) + i,
            b2 = a2 + 1,
            d2 = a2 + nx + 1,
            e2 = d2 + 1;
          clip([a2, d2, b2], idx, wet);
          clip([b2, d2, e2], idx, wet);
        }
      const rmat = toon("#ffffff~land", true);
      // an ink mask like the sea: land and water of the rings meet with no depth step (no line along a far coast), and the
      // frame beyond them reaches past the camera's far plane (no line along the horizon)
      const hm = gridMesh(pos, col, idx, rmat, `ground:horizon${step}`);
      group.add(hm);
      hm.userData.inkMask = "land";
      noInk.push(hm);
      const habitat = new Uint8Array((pos.length / 3) * 4);
      habitat.set(masks);
      hm.geometry.setAttribute("habitat", new THREE.BufferAttribute(habitat, 4));
      grids.push({ x0, z0, step, nx, nz, pos: hm.geometry.attributes.position.array, hole });
      if (wet.length) {
        const out = [],
          depth = [],
          foam = [];
        for (const v of wet) {
          out.push(pos[v * 3], 0, pos[v * 3 + 2]);
          depth.push(bed[v]);
          foam.push(surf[v]);
        }
        const g = waterMesh(out, ringWaterR, `water:horizon${step}`, { depth, foam });
        g.userData.inkMask = true;
        noInk.push(g);
        refl?.hook(g);
      }
      hole = [-W / 2 - R, -D / 2 - R, W / 2 + R, D / 2 + R];
    }
    const region = { T, origin: O, size: [W, D], field, surface, reach: (horizon.far ?? 24000) / 1000 };
    if (landRocks) {
      const { pos, col, idx } = coastalCliffs(region);
      if (idx.length) {
        const cliff = gridMesh(pos, col, idx, toon("#ffffff~headland", true), "ground:landRocks:cliff");
        cliff.userData.inkMask = "land";
        group.add(cliff);
        noInk.push(cliff);
        stats.cliffTriangles = idx.length / 3;
      }
    }
    if (landTrees) {
      const woods = buildLandTrees({ trees: lakeWoods(region), toon, habitat: { origin: O, field } });
      if (woods.stats.trees) {
        group.add(woods.group);
        noInk.push(...woods.group.children);
        stats.lakeTrees = woods.stats;
      }
    }
  }
  return { field, surface };
}
