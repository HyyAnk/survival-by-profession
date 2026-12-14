// Night lighting for the detailed layout when kit windows and lamp heads become subpixel.
import * as THREE from "../vendor/three.module.js";
import { addLampSprites } from "./city-far-lights.js";

const WALLS = new Set(["wall_a", "wall_b", "wall_c"]);
export function isWindowWall(slot, model) {
  return WALLS.has(slot) || (slot === "concrete" && model === "office_midrise");
}

// Use the posts that survived the layout's omit/clear/road checks. A single batch survives
// tile switches. At this distance one point at the centre of a post also covers twin arms.
export function createLayoutLamps(tiles, surfaceAt, powerAt) {
  const posts = [], offsets = new Map();
  const warm = new THREE.Color("#ffbc70"), pale = new THREE.Color("#ffd69a");
  for (const tile of tiles.values()) for (const pl of tile.items) {
    if (pl.m !== "street_kit" || pl.p?.piece !== "lamp") continue;
    if (powerAt && !powerAt(pl.at)) continue;
    const [x, z] = pl.at, seed = pl.p.seed ?? pl.idx, color = seed % 3 ? warm : pale;
    // The detailed streets have closer posts, often in pairs across a narrow road.
    const power = 0.4 + (Math.abs(seed) % 17) * 0.015;
    offsets.set(pl.idx, posts.length / 8);
    posts.push(x, surfaceAt(x, z), z, 0, color.r * power, color.g * power, color.b * power, 2.4);
  }
  if (!posts.length) return null;
  const group = new THREE.Group();
  group.name = "city:layout:lights";
  group.visible = false;
  const U = { uNight: { value: 0 }, uPx: { value: 500 } };
  const { lamps, pools } = addLampSprites(group, U, posts, {
    prefix: "layout", arm: 0, height: 5.2, fadeNear: true,
  });
  function setNight(k) {
    U.uNight.value = k;
    group.visible = k > 0.01;
  }
  function drop(gone) {
    // The point colours and instanced pool colours share the same typed array.
    for (const idx of gone) {
      const i = offsets.get(idx);
      if (i === undefined) continue;
      lamps.geometry.attributes.color.setXYZ(i, 0, 0, 0);
      lamps.geometry.attributes.color.needsUpdate = pools.geometry.attributes.ic.needsUpdate = true;
      offsets.delete(idx);
    }
  }
  return { group, setNight, drop };
}
