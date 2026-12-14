import { Box3, Color, DoubleSide, MathUtils, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Vector3 } from "../vendor/three.module.js";
import { setCutHidden } from "./cutaway.js";
import { skyTimeline, sunDirection } from "./sky.js";
import { apertures } from "./venue-portals.js";
import { isDoor } from "./venue-route.js";

// Fit the one directional shadow map to the occupied rooms, not the whole atlas or
// the moving camera. The enclosing sphere stays valid throughout a time lapse.
function roomBounds(world) {
  const bounds = new Box3();
  for (const room of Object.values(world.rooms ?? {})) {
    if (room.outdoor || !room.box) continue;
    for (const corner of room.box) bounds.expandByPoint(new Vector3(...corner));
  }
  if (bounds.isEmpty()) return null;
  const radius = bounds.getSize(new Vector3()).length() * 0.5 + 0.5;
  return { center: bounds.getCenter(new Vector3()), radius };
}

// The toon ramp has a non-zero back lobe. A sun-facing wall or a thin ceiling
// can show its own shadow texels on the reverse face, especially at grazing angles.
function diffuseSurface(material) {
  if (!material.isMeshToonMaterial) return material;
  return new MeshLambertMaterial({ color: material.color, map: material.map });
}

function castArchitecture(world, instances, scene) {
  world.prefabs.forEach((p, i) => {
    const inst = instances[i];
    if (!inst || p.cast === false) return;
    const solid = p.type === "wall_box" || p.type === "ceiling_plane" || p.blocksSun;
    const frame = p.type === "window_frame";
    if (!solid && !frame && !isDoor(p) && p.type !== "board_up") return;
    inst.sunBlocker = true;
    for (const root of inst.objects) root.traverse(o => {
      if (!o.isMesh) return;
      if (solid) o.castShadow = true;
      if (p.type === "ceiling_plane" || p.type === "wall_box") {
        o.material = Array.isArray(o.material) ? o.material.map(diffuseSurface) : diffuseSurface(o.material);
      }
      // Sash and mullions already cast. Only opaque glazing closes the hole.
      if (frame && o.geometry.type === "PlaneGeometry") o.castShadow = p.clear === false;
    });
  });
  // The S3 studio front is omitted to let a camera in. Close only this virtual
  // opening in the shadow pass, leaving real doors and scripted open sides alone.
  for (const room of Object.values(world.rooms)) {
    if (!room.studioFront || !room.box) continue;
    const [[x, y], [X, Y, Z]] = room.box;
    const panel = new Mesh(new PlaneGeometry(X - x, Y - y + 0.06), new MeshBasicMaterial({ side: DoubleSide }));
    panel.position.set((x + X) / 2, (y + Y) / 2, Z);
    panel.name = "windowSun:studioFront";
    panel.castShadow = true;
    setCutHidden([panel], true, true);
    scene.add(panel);
  }
}

function fitShadow(key, { center, radius }) {
  const shadow = key.shadow;
  if (!key.castShadow) shadow.mapSize.set(2048, 2048);
  key.castShadow = true;
  key.target.position.copy(center);
  key.target.updateMatrixWorld();
  Object.assign(shadow.camera, {
    left: -radius, right: radius, top: radius, bottom: -radius, near: 0.5, far: 2 * radius + 32,
  });
  shadow.camera.updateProjectionMatrix();
  shadow.bias = -0.00008;
  shadow.normalBias = 0.006;
  shadow.radius = 1.4;
}

// Use the same clock and yaw as the sky dome. No actor-following lights, history
// or additional scene render. A static night keeps the existing moon/fill rig.
export function createWindowSun(world, scene, instances, key) {
  if (!key || world.outdoor || world.underground || world.vessel ||
      world.look?.windowSun === false || world.sky?.sun?.shadow === false) return null;
  const time = world.sky?.time ?? world.lighting?.hour;
  if (time == null || !world.prefabs?.length) return null;
  const windows = apertures(world).filter(({ object }) => object?.type === "window_frame");
  const bounds = roomBounds(world);
  if (!windows.length || !bounds) return null;

  const yaw = world.sky?.sun?.yaw ?? MathUtils.radToDeg(world.city?.yaw ?? 0);
  const skySpec = { weather: world.lighting?.weather, ...world.sky, time, sun: { ...world.sky?.sun, yaw } };
  const sample = skyTimeline(skySpec);
  const direction = new Vector3();
  if (!skySpec.keys?.length && sunDirection(sample(0).hour, yaw, direction).elev <= 0) return null;

  fitShadow(key, bounds);
  castArchitecture(world, instances, scene);
  const fills = scene.children.filter(o => o.isPointLight && o.userData.windowId);
  const clear = new Set(windows.filter(w => w.object.clear !== false).map(w => w.object.id));
  function update(t, state = sample(t)) {
    const { elev } = sunDirection(state.hour, yaw, direction);
    const daylight = MathUtils.smoothstep(elev, 0, 9);
    const transmission = (1 - MathUtils.smoothstep(state.dim, 0, 0.62)) * (1 - Math.min(1, state.rain));
    key.position.copy(bounds.center).addScaledVector(direction, bounds.radius + 30);
    key.color.set(0xffbd76).lerp(DAY, MathUtils.smoothstep(elev, 4, 48));
    key.intensity = 5.4 * daylight * transmission;
    // Keep a diffuse sky contribution near the glass without the old hot spots.
    for (const lamp of fills) {
      lamp.intensity = clear.has(lamp.userData.windowId) ? 1.6 * daylight * (1 - 0.6 * Math.min(1, state.dim)) : 0;
    }
  }
  update(0);
  return { skySpec, update };
}

const DAY = new Color(0xfff1d6);
