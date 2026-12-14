import { createDirector, samplePath } from "./director.js";

export * from "./materials.js";
export * from "./renderer.js";
export * from "./colliders.js";
export * from "./rig.js";
export * from "./anim.js";
export * from "./prefabs.js";
export * from "./fx.js";
export * from "./show-draw.js";
export * from "./show-overlay.js";
export * from "./screens3d.js";
export { createDirector, samplePath };

/**
 * High-level browser entrypoint: loads world.json, cast.json, scene.json
 * and mounts a deterministic seekable 3D director onto the target canvas.
 */
export async function mountH3Scene(canvas, { world, cast, scene, baseUrl = "./assets", textureBase = "./assets/textures", inspectFrame } = {}) {
  const fetchJson = async (url) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
    return res.json();
  };

  const [worldData, castData, sceneData] = await Promise.all([
    world ?? fetchJson(`${baseUrl}/world.json`),
    cast ?? fetchJson(`${baseUrl}/cast.json`),
    scene ?? fetchJson(`${baseUrl}/scene.json`),
  ]);

  // World Atlas city (docs/world-loader.md): the layout file the build staged under assets/city/
  if (worldData.city?.layout && !worldData.city.data) worldData.city.data = await fetchJson(`${baseUrl}/city/${worldData.city.layout}.json`);
  // its terrain shade (docs/world-ground.md "Terrain shade"), staged beside it by the build; missing → baked at load (no fine normals)
  if (worldData.city?.layout && !worldData.city.shade && worldData.city.terrainShade !== false) {
    try {
      const b = `${baseUrl}/city/${worldData.city.layout}.shade`, [m, d] = await Promise.all([fetch(`${b}.json`), fetch(`${b}.bin`)]);
      if (m.ok && d.ok) worldData.city.shade = { meta: await m.json(), bytes: new Uint8Array(await d.arrayBuffer()) };
    } catch { /* no file: city-ground bakes the horizon */ }
  }
  // the far city (city-far.js): every lot round the layout out to the horizon, staged beside it by the build; missing → none
  if (worldData.city?.layout && !worldData.city.farData && worldData.city.far !== false) {
    try {
      const b = `${baseUrl}/city/${worldData.city.layout}.far`, [m, d] = await Promise.all([fetch(`${b}.json`), fetch(`${b}.bin`)]);
      if (m.ok && d.ok) worldData.city.farData = { meta: await m.json(), bytes: new Uint8Array(await d.arrayBuffer()) };
    } catch { /* no file: the layout alone */ }
  }

  return createDirector({
    world: worldData,
    cast: castData,
    scene: sceneData,
    canvas,
    inspectFrame,
    textureBase,
  });
}
