import { prepareVenue, venueWorld } from "./venue-actions.js";
import { venueRuntime } from "./venue-runtime.js";
import { movingChairs } from "./desk-contact.js";
import { handPerformance, usesHumanHands } from "./hand-performance.js";
import { stageHats } from "./hat-motion.js";
import { hatErrors } from "./hat-cue.js";
import * as THREE from "../vendor/three.module.js";
import { loadTextureMap, makeToonGradient, makeScorchShieldTexture } from "./materials.js";
import { createH3Renderer, createOutlineComposer } from "./renderer.js";
import { crowdInstUnregister } from "./crowd-registry.js";
import { presentAt } from "./actor-presence.js";
import { createWorldColliders, separateActorCapsules, enforceFigureColliders } from "./colliders.js";
import {
  setPistolHolstered,
  setPistolSlideKick,
  blendPoseStates,
  applyPoseState,
  getBodyPointWorld,
  solveArmIK,
  lookHeadAt,
} from "./rig.js";
import { finishPortraits } from "./portrait-detail.js";
import { compileActing, actingAt } from "./dialogue-acting.js";
import { createLife } from "./character-life.js";
import { expressionAt } from "./face-performance.js";
import { createFigure3 } from "./rig3.js";
import { setContactStrength, contactStrengthFor } from "./contact-shadow.js";
import { compileSpeech, applySpeech } from "./speech.js";
import { createCineComposer } from "./cine.js";
import { balanceFilmLights, resolveFilmLook } from "./film-look.js";
import { createHeroHighlight } from "./hero.js";
import { preloadRigAssets, rigAssetsFor } from "./assets.js";
import { createPrefabContext, buildWorldPrefabs } from "./prefabs.js";
import { createCutter, shotFov } from "./cutaway.js";
import { isKitShot, resolveKitCamera, cameraSamples, cameraBake, cityBlocker, avoidCity, treesInView } from "./camera-kit.js";
import { createFxSystem } from "./fx.js";
import { shotCues, bindSetContact, bindShotContact, sampleRelease } from "./shot-contact.js";
import { createImpactMarks } from "./impact-marks.js";
import { linkCrowdEvents } from "./crowd-marks.js";
import { createFxScene } from "./fx-scene.js";
import { createLookController, warpStageTime } from "./looks.js";
import {
  clamp,
  lerp,
  smoothstep,
  easeOutCubic,
  springDecay,
  evalEyeBlink,
  evalZombieChomp,
  evalTacticalWalk,
  evalPistolDraw,
  evalTacticalAim,
  evalZombieSprint,
  evalStaggerBack,
  evalDeskThrash,
  evalWrestleHeave,
  evalConstableTakedown,
  evalZombieKneelDrag,
  evalDeskKillCollapse,
  evalStandingKillCollapse,
  evalAirborneLunge,
  evalDoorSlamCollapse,
  evalStandAlert,
} from "./anim.js";
// motion core (opt-in): clips, crossfades, layers, foot locking — docs/h3-architecture.md "Motion core"
// (the clip library itself is loaded only by a scene that uses it: see createDirector)
import { qposeFromPose, blendQPose } from "./motion.js";
import { dimsFromFig } from "./motion-ik.js";
import { compileSceneTracks, compileTrack, evalTrack, applyTrackResult, rootAt, firstEvent } from "./motion-track.js";
import { attachLongGun, attachMelee, attachExtinguisher, attachHoseNozzle, applyProps } from "./motion-props.js";
import { createSevers } from "./sever.js";
import { createSquash } from "./squash.js";
import { createImpales } from "./impale.js";
import { createShocks } from "./shock.js";
import { createHeadSmash } from "./headsmash.js";
import { createCuts } from "./cut.js";
import { createDrowns } from "./drown.js";
import { createParachutes } from "./parachute.js";
import { createSwimFx } from "./swim-fx.js";
import { createMachines } from "./machine.js";
import { createFreezes } from "./freeze.js";
import { createVehicle, applyVehicle, IS_WATERCRAFT, IS_RAIL, attachWatercraftEnv, aircraftDownwashAt } from "./motion-vehicle.js";
import { createBikeDecor } from "./bike-decor.js";
import { createWatercraftFx } from "./watercraft-fx.js";
import { createAircraftDecor, attachAircraftEnv } from "./motion-aircraft.js";
import { createRailTracks, createRailArticulation } from "./rail.js";
import { createPairProps } from "./props-pair.js"; // (wave 4: a stretcher / crate / beam carried by two — scene.pairProps)
import { createTurns } from "./turn.js"; // (2026-12-10: a living figure turns on screen — clips/turn.js events)

function hexOrNum(c, fallback) {
  if (c == null) return fallback;
  return typeof c === "string" ? parseInt(c.replace("#", ""), 16) : c;
}

/**
 * Sample a polyline waypoint schedule `[[t, x, z], ...]` returning `{ x, z, dirX, dirZ, speed, dist }`.
 */
export function samplePath(waypoints, t) {
  if (!waypoints || waypoints.length === 0) {
    return { x: 0, z: 0, dirX: 0, dirZ: 1, speed: 0, dist: 0 };
  }
  const cumDist = [0];
  for (let i = 1; i < waypoints.length; i++) {
    const dx = waypoints[i][1] - waypoints[i - 1][1];
    const dz = waypoints[i][2] - waypoints[i - 1][2];
    cumDist.push(cumDist[i - 1] + Math.hypot(dx, dz));
  }

  const lastForwardDir = (uptoIdx) => {
    for (let j = uptoIdx; j >= 1; j--) {
      const dx = waypoints[j][1] - waypoints[j - 1][1];
      const dz = waypoints[j][2] - waypoints[j - 1][2];
      const L = Math.hypot(dx, dz);
      if (L > 1e-4) return [dx / L, dz / L];
    }
    return [0, 1];
  };

  if (t <= waypoints[0][0]) {
    const [dx, dz] = waypoints.length > 1
      ? [waypoints[1][1] - waypoints[0][1], waypoints[1][2] - waypoints[0][2]]
      : [0, 1];
    const L = Math.hypot(dx, dz) || 1;
    return { x: waypoints[0][1], z: waypoints[0][2], dirX: dx / L, dirZ: dz / L, speed: 0, dist: 0 };
  }
  const n = waypoints.length - 1;
  if (t >= waypoints[n][0]) {
    const [dirX, dirZ] = lastForwardDir(n);
    return { x: waypoints[n][1], z: waypoints[n][2], dirX, dirZ, speed: 0, dist: cumDist[n] };
  }

  for (let i = 0; i < n; i++) {
    const [t0, x0, z0] = waypoints[i];
    const [t1, x1, z1] = waypoints[i + 1];
    if (t >= t0 && t <= t1) {
      const dt = Math.max(1e-4, t1 - t0);
      const u = (t - t0) / dt;
      const dx = x1 - x0;
      const dz = z1 - z0;
      const segLen = Math.hypot(dx, dz);
      let dirX = 0;
      let dirZ = 1;
      if (segLen > 1e-4) {
        dirX = dx / segLen;
        dirZ = dz / segLen;
      } else {
        [dirX, dirZ] = lastForwardDir(i);
      }
      return {
        x: lerp(x0, x1, u),
        z: lerp(z0, z1, u),
        dirX,
        dirZ,
        speed: segLen / dt,
        dist: cumDist[i] + segLen * u,
      };
    }
  }
  return { x: waypoints[0][1], z: waypoints[0][2], dirX: 0, dirZ: 1, speed: 0, dist: 0 };
}

function buildLights(scene, lightSpecs = [], prefabsById) {
  const flickerLights = [];
  let keyDir = null;
  for (const sp of lightSpecs) {
    if (sp.type === "hemisphere") {
      scene.add(new THREE.HemisphereLight(hexOrNum(sp.sky, 0xc8dedd), hexOrNum(sp.ground, 0x3b494c), sp.intensity ?? 0.92));
    } else if (sp.type === "directional") {
      const dl = new THREE.DirectionalLight(hexOrNum(sp.color, 0xf2f7f6), sp.intensity ?? 1.12);
      dl.position.set(...sp.pos);
      if (sp.target) dl.target.position.set(...sp.target);
      if (sp.castShadow) {
        dl.castShadow = true;
        const sz = sp.shadowSize ?? 2048;
        dl.shadow.mapSize.set(sz, sz);
        dl.shadow.camera.near = 1.0;
        dl.shadow.camera.far = sp.far ?? 32;
        const [l, r, top, bot] = sp.bounds ?? [-13, 13, 8, -8];
        dl.shadow.camera.left = l;
        dl.shadow.camera.right = r;
        dl.shadow.camera.top = top;
        dl.shadow.camera.bottom = bot;
        dl.shadow.bias = -0.0004;
        if (sp.normalBias != null) dl.shadow.normalBias = sp.normalBias;   // opt-in: no saw-tooth acne on walls the sun grazes (a bridge parapet)
        if (sp.shadowRadius != null) dl.shadow.radius = sp.shadowRadius;
      }
      if (sp.id === "keyDir") keyDir = dl;
      scene.add(dl, dl.target);
    } else if (sp.type === "point") {
      const pl = new THREE.PointLight(hexOrNum(sp.color, 0xffffff), sp.intensity ?? 1.0, sp.distance ?? 10, sp.decay ?? 2);
      pl.position.set(...sp.pos);
      if (sp.windowId) pl.userData.windowId = sp.windowId;
      scene.add(pl);
      if (sp.flickerOnBoom) {
        flickerLights.push({
          light: pl,
          baseIntensity: sp.intensity ?? 1.0,
          boomInst: prefabsById.get(sp.flickerOnBoom.boomSource),
          speed: sp.flickerOnBoom.speed ?? 19,
          drop: sp.flickerOnBoom.drop ?? 0.55,
        });
      }
    } else if (sp.type === "spot") {
      const sl = new THREE.SpotLight(
        hexOrNum(sp.color, 0xa2d6d0),
        sp.intensity ?? 2.0,
        sp.distance ?? 14,
        sp.angle ?? 0.65,
        sp.penumbra ?? 0.5,
        sp.decay ?? 2
      );
      sl.position.set(...sp.pos);
      if (sp.target) sl.target.position.set(...sp.target);
      if (sp.castShadow) {
        sl.castShadow = true;
        const sz = sp.shadowSize ?? 1024;
        sl.shadow.mapSize.set(sz, sz);
        sl.shadow.bias = -0.0005;
      }
      scene.add(sl, sl.target);
    }
  }
  return { flickerLights, keyDir };
}

function evalCurve(kind, k) {
  if (kind === "linear") return clamp(k, 0, 1);
  if (kind === "easeOut") return easeOutCubic(k);
  return smoothstep(0, 1, k);
}

/**
 * Resolve any world target specification (`[x,y,z]` or `{ actor, yOffset }`).
 */
function resolveTargetVec(spec, actorPosMap, out) {
  if (Array.isArray(spec)) {
    out.set(spec[0], spec[1], spec[2]);
    return out;
  }
  if (spec && spec.actor) {
    const p = actorPosMap.get(spec.actor);
    if (p) {
      out.set(p.x, (p.y ?? 0) + (spec.yOffset ?? 1.38), p.z);
      return out;
    }
  }
  return out.set(0, 1.32, 0);
}

function aimFromPos(posX, posZ, targetVec) {
  const dx = targetVec.x - posX;
  const dz = targetVec.z - posZ;
  const dy = targetVec.y - 1.32;
  const horiz = Math.max(0.25, Math.hypot(dx, dz));
  return { yaw: Math.atan2(dx, dz), pitch: -Math.atan2(dy, horiz) };
}

function inWindows(windows, t) {
  if (!windows) return false;
  for (const w of windows) {
    if (t >= w[0] && t <= w[1]) return true;
  }
  return false;
}

/**
 * Create a pure JSON-driven H3 Scene Director.
 * Zero per-episode JavaScript required.
 */
export async function createDirector({ world, cast, scene: sceneSpec, canvas, textureBase = "./assets/textures", inspectFrame }) {
  if (sceneSpec.venueActions) {
    sceneSpec = prepareVenue(world, sceneSpec);
    world = venueWorld(world,sceneSpec);
  }
  const film = resolveFilmLook(world);
  const renderer = createH3Renderer(canvas);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(world.background ?? "#1c2a2e");
  if (world.fog) {
    const fc = hexOrNum(world.fog.color, 0x1c2a2e);
    scene.fog = world.fog.density != null
      ? new THREE.FogExp2(fc, world.fog.density)
      : new THREE.Fog(fc, world.fog.near ?? 8, world.fog.far ?? 36);
  }

  const defaultFov = sceneSpec.camera?.fov ?? 52;
  const camera = new THREE.PerspectiveCamera(defaultFov, 16 / 9, 0.08, 65);

  const excludeFromOutline = [];
  const colliders = createWorldColliders();
  const toonGrad = makeToonGradient();
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x0b0d10 });
  const scorchShieldTex = makeScorchShieldTexture();

  const textures = await loadTextureMap(world.textures || {}, textureBase);
  const castEntries = Array.isArray(cast.actors)
    ? cast.actors.map((a) => [a.id, a])
    : Object.entries(cast.actors || {});
  const hasKitPrefabs = (world.prefabs || []).some((p) => p?.type === "kit_item" || (p?.type === "tipped_furniture" && (p.item || p.variant)));
  const hasCastItems = castEntries.some(([, cfg]) => cfg.items?.length);
  const hasSceneItems = (sceneSpec.items || []).length > 0;
  const hasWave7 = (sceneSpec.placedItems || []).length > 0 || (sceneSpec.items || []).some((x) => x && (x.kit || x.at)) || Object.values(sceneSpec.actors || {}).some((a) => a?.motion?.items?.length) || (sceneSpec.itemKeys || []).length > 0;
  const hasModelVehicles = (sceneSpec.vehicles || []).some((v) => v.model);
  let itemsApi = null;
  let itemKit = null;
  if (hasKitPrefabs || hasCastItems || hasSceneItems || hasModelVehicles || hasWave7) {
    itemsApi = await import("./items.js");
    itemKit = await itemsApi.loadItemKit(new URL("../../atlas/kit/", import.meta.url).href);
  }
  const prefabCtx = createPrefabContext(scene, textures, toonGrad, colliders, excludeFromOutline, film);
  prefabCtx.wallCap = world.wallCap ?? null; // opt-in: ink caps on full-height walls (prefabs.js wall_box)
  prefabCtx.itemsApi = itemsApi;
  prefabCtx.itemKit = itemKit;
  const { built: prefabInstances, byId: prefabsById } = buildWorldPrefabs(prefabCtx, world.prefabs || []);
  // world.sky (sky.js, opt-in) makes the sun / moon and the sky light: world.lights then keeps only its lamps
  const skyLights = world.sky && world.sky.lights !== false;
  const lightSpecs = balanceFilmLights(world.lights || [], film);
  const { flickerLights, keyDir } = buildLights(scene, lightSpecs.filter((l) => !skyLights || (l.type !== "hemisphere" && l.type !== "directional")), prefabsById);

  const windowSun = keyDir && film && !film.outdoor && world.prefabs?.some(p => p.type === "window_frame")
    ? (await import("./window-sun.js")).createWindowSun(world, scene, prefabInstances, keyDir)
    : null;

  const surfaces = film && !film.outdoor && world.look?.surfaceLayers !== false
    ? (await import("./surface-layers.js")).installSurfaceLayers(world, prefabInstances)
    : null;

  // World Atlas city (W7, docs/world-loader.md, opt-in): world.city = { layout, data, origin: [x, z], fog: { near, far },
  // sky, lodDist, signs } — the layout's point `origin` sits at the scene origin. Its buildings become oriented colliders.
  let city = null;
  let cityToSceneXZ = (lx, lz) => [lx, lz];
  let sceneToCityXZ = (sx, sz) => [sx, sz];
  let cityYaw = 0, cityStageY = 0;
  if (world.city?.data) {
    const [{ createCity, loadCityKit, applyCityAtmosphere }, { resolveDisaster }] = await Promise.all([import("./city.js"), import("./city-disaster.js")]);
    const kitBase = new URL("../../atlas/kit/", import.meta.url).href;
    const [ox, oz] = world.city.origin || [0, 0];
    cityYaw = world.city.yaw || 0;
    const cCos = Math.cos(cityYaw), cSin = Math.sin(cityYaw);
    cityToSceneXZ = (lx, lz) => {
      const dx = lx - ox, dz = lz - oz;
      return cityYaw ? [dx * cCos + dz * cSin, -dx * cSin + dz * cCos] : [dx, dz];
    };
    sceneToCityXZ = (sx, sz) => (
      cityYaw ? [ox + sx * cCos - sz * cSin, oz + sx * cSin + sz * cCos] : [ox + sx, oz + sz]
    );
    const disasterCfg = resolveDisaster(world.city.disaster);
    city = createCity({ layout: world.city.data, aerial: world.city.aerial === true, traffic: world.city.traffic === true, kit: await loadCityKit(kitBase), toonGrad, noInk: excludeFromOutline, lodDist: world.city.lodDist, signs: world.city.signs !== false,
      clear: (world.city.clear || []).map(([x, z, r]) => [...sceneToCityXZ(x, z), r]),   // clear: [[x, z, radius]] in scene metres — street pieces left out (room to stage)
      paving: (world.city.paving || []).map(([x,z,X,Z]) => ({
        center: sceneToCityXZ((x+X)/2,(z+Z)/2), width:X-x, depth:Z-z, yaw:-cityYaw,
      })),
      omit: world.city.omit || null,
      // W6: the land round the scene origin is levelled (stage r0, eased out to r1) and sits at y = 0; the city rises and falls round it
      stage: { at: [ox, oz], r0: world.city.stage?.r0 ?? 60, r1: world.city.stage?.r1 ?? 160 },
      massGlow: !!world.sky && disasterCfg?.blackout !== true,   // sky.js lights the stand-ins' windows at night (suppressed under full blackout)
      terrainShade: world.city.terrainShade !== false, terrainFile: world.city.shade || null, landTrees: world.city.landTrees !== false, landRocks: world.city.landRocks !== false, waterReflect: world.city.waterReflect !== false,   // land shadows + erosion file   // land shadows at any hour + rock (owner 2026-12-10)
      look: world.city.look ?? "painted",   // the painted ground + tree crowns (owner 2026-12-10, docs/world-ground.md "Painted look"); "flat" = the old look
      disaster: world.city.disaster || null,
      farCity: world.city.far !== false ? world.city.farData || null : null,   // the far city to the horizon (city-far.js, 2026-12-10)
      farTraffic: world.city.farTraffic !== false,   // car lights on the far roads at night (city-far-lights.js, 2026-12-11)
      ...(world.city.horizon !== undefined ? { horizon: world.city.horizon } : {}) });
    const cityPivot = new THREE.Group();
    cityPivot.name = "cityPivot";
    if (cityYaw) cityPivot.rotation.y = cityYaw;
    cityStageY = city.stageY + (world.city.floorElevation ?? 0);
    city.group.position.set(-ox, -cityStageY, -oz);
    cityPivot.add(city.group);
    scene.add(cityPivot);
    cityPivot.updateMatrixWorld(true);   // layout-space culling needs the shot yaw on the first frame
    city.prepare();
    await city.preparePopulation({ inkMat, scorchShieldTex, reserveStage: !!(castEntries.length || sceneSpec.crowds?.length) });
    if (!world.fog) applyCityAtmosphere(scene, camera, { sky: world.city.sky ?? world.background ?? "#cfe2ec", near: world.city.fog?.near ?? 330, far: world.city.fog?.far ?? 1450 });
    else { camera.far = Math.max(camera.far, (world.fog.far ?? 36) * 1.1); camera.updateProjectionMatrix(); }
    // vehicles stand on the city ground too (motion-vehicle.js vehicleGroundSeat): a hidden `_ground` on each spec, set before
    // any track is compiled (boarding / riders / fx all read vehicleFrame). `ground: false` = the flat stage y = 0.
    for (const vs of sceneSpec.vehicles || []) {
      if (IS_WATERCRAFT(vs) || IS_RAIL(vs)) continue; // boats float on _water; trains ride rail splines
      const g = vs.ground ?? sceneSpec.ground ?? world.city?.ground ?? "follow";
      if (g !== false) Object.defineProperty(vs, "_ground", { value: (x, z) => groundYAt(g === "under" ? "under" : "follow", x, z), configurable: true, writable: true, enumerable: false });
    }
    for (const c of city.colliders) {
      const [sx, sz] = cityToSceneXZ(c.center[0], c.center[1]);
      colliders.setObb(`city:${c.id}`, [sx, (c.y0 ?? 0) - cityStageY + c.h / 2, sz], [c.half[0], c.h / 2, c.half[1]], c.rot + cityYaw);
    }
  }

  // World Atlas ground (docs/bridges.md step 4, opt-in): `ground: "follow"` on the scene, world.city or one actor lifts the
  // feet onto the city surface under them every frame — a bridge's deck / sidewalk / ramp / stair (its walks), a slope, a
  // kerb; "under" = the land / quay under a bridge (a figure below the span). Deterministic (a pure function of x, z).
  // Default with a city: "follow" (2026-12-10); `ground: false` = the flat stage floor y = 0, as before.
  const groundOffset = new Map();
  // default with a city = "follow" (owner 2026-12-10: feet sank 0.13 m into the pavements); `ground: false` = the flat floor y = 0
  const groundModeOf = (spec) => { if (!city) return null; const g = spec.ground ?? sceneSpec.ground ?? world.city?.ground ?? "follow"; return g === false ? null : g; };
  function groundYAt(mode, x, z) {
    const [lx, lz] = sceneToCityXZ(x, z);
    let y;
    if (mode === "tunnel" && city.tunnelAt) {
      const ti = city.tunnelAt(lx, lz);
      y = ti ? ti.floorY : city.surfaceAt(lx, lz);
    } else {
      y = mode === "under" && city.surfaceUnder ? city.surfaceUnder(lx, lz) : city.surfaceAt(lx, lz);
    }
    return Number.isFinite(y) ? y - cityStageY : 0;
  }

  // Build actors from cast.json (supports either map or array)
  // rig v3 variant D wears sculpted accessories (GLB): load them before the first figure is built
  if (castEntries.length || sceneSpec.crowds?.length || sceneSpec.hatMotions?.length) await preloadRigAssets(rigAssetsFor(castEntries, sceneSpec));   // every figure is D
  const figures = new Map();
  const groupedHands = usesHumanHands(sceneSpec);
  const lives = new Map();
  const applyVenue = (sceneSpec.venueActions || world.components?.some(c => c.open || c.on))
    ? venueRuntime({ world, scene, events: sceneSpec.venueTimeline || [], figures, prefabsById, colliders })
    : null;
  for (const [id, cfg] of castEntries) {
    // every figure is rig3 D (owner 2026-12-10: rig v2 and the look-test variants A / B / C were removed; `rig` is ignored)
    const figShared = { actorId: id, toonGrad, inkMat, scorchShieldTex, cinematic: !!film,
      groupedHands };
    const fig = createFigure3({ ...cfg, rig: "d" }, figShared);
    scene.add(fig.root);
    figures.set(id, fig);
    if (film && !fig.isZombie) lives.set(id, createLife(fig, id, sceneSpec.actors?.[id]?.eyes));
    // the contact shadow tilts with the city ground under a figure that stands on it (contact-shadow.js)
    const gMode = groundModeOf(sceneSpec.actors?.[id] || {});
    if (gMode && fig.shadow) fig.shadow.userData.groundAt = (x, z) => groundYAt(gMode, x, z);
  }

  // motion core: a long / heavy gun from cast.json (`longGun` / `heavyGun`), and a compiled motion track for every actor whose
  // scene entry has a `motion` block. Actors without one run the eval* actions below, untouched.
  for (const [id, cfg] of castEntries) {
    const fig = figures.get(id);
    if (!fig || (!cfg.longGun && !cfg.heavyGun && !cfg.crossbow)) continue;
    const gunCfg = cfg.crossbow ? { kind: "crossbow", ...(cfg.crossbow === true ? {} : cfg.crossbow) }
      : cfg.heavyGun ? { ...(cfg.heavyGun === true ? {} : cfg.heavyGun), kind: "heavy" }
      : cfg.gun === "heavy" && !(typeof cfg.longGun === "object" && cfg.longGun.kind) ? { ...(cfg.longGun === true ? {} : cfg.longGun), kind: "heavy" }
      : cfg.longGun;
    attachLongGun(fig, gunCfg);
  }
  for (const [id, cfg] of castEntries) if (cfg.melee && figures.get(id)) attachMelee(figures.get(id), cfg.melee);
  for (const [id, cfg] of castEntries) {
    const fig = figures.get(id);
    if (!fig) continue;
    const spEv = (sceneSpec.fx || []).find((x) => x && x.kind === "spray" && x.by === id);
    const segSp = (sceneSpec.actors?.[id]?.motion?.segs || []).find((s) => s && s.spray);
    const extAtk = (sceneSpec.contacts || []).some((c) => c && c.by === id && /^ext_/.test(c.move || ""));
    if (cfg.extinguisher || spEv || segSp || extAtk) {
      const k = typeof cfg.extinguisher === "object" ? cfg.extinguisher : cfg.extinguisher ? { kind: cfg.extinguisher } : { kind: spEv?.agent || spEv?.sprayKind || segSp?.spray?.kind || "powder" };
      attachExtinguisher(fig, k);
    }
    if ((sceneSpec.fx || []).some((x) => x && x.kind === "hose" && x.by === id) || (sceneSpec.actors?.[id]?.motion?.segs || []).some((s) => s && s.hose)) {
      attachHoseNozzle(fig);
    }
  }
  // City Kit items (W7, docs/world-loader.md, opt-in):
  //   - cast `items: [{ id, params, pose, hand, grip, roll, hang, aim, light, screen, twoHand, joints }]`
  //   - scene `items: [{ id, name, params, pose, attach: [{ t, mode, ... }], joints, light, screen }]`
  let sceneItems = null;
  const itemScreens = [];
  if (hasCastItems || hasSceneItems) {
    for (const [id, cfg] of castEntries) {
      const fig = figures.get(id); if (!fig) continue;
      (cfg.items || []).forEach((it, idx) => {
        const item = itemsApi.makeItem(itemKit, it.id, { params: it.params || {}, pose: it.pose || {}, toonGrad });
        itemsApi.holdItem(fig, item, {
          hand: it.hand || "R", grip: it.grip || null, roll: it.roll || 0,
          hang: it.hang ?? null, aim: !!it.aim, aimPitch: it.aimPitch ?? 12, shape: it.shape,
          twoHand: it.twoHand, supportGrip: it.supportGrip, supportShape: it.supportShape,
          supportRoll: it.supportRoll ?? 0, respectPalm: it.respectPalm, joints: it.joints,
        });
        if (it.light || it.params?.on) itemsApi.itemLight(item, { noInk: excludeFromOutline, ...(typeof it.light === "object" ? it.light : {}) });
        const sceneScr = (sceneSpec.screens || []).find((s) => s.actor === id && (s.itemIndex == null || s.itemIndex === idx))?.show;
        const scrSpec = it.screen || sceneScr;
        if (scrSpec) {
          const scr = itemsApi.attachItemScreen(item, scrSpec, { excludeFromOutline });
          if (scr) itemScreens.push(scr);
        }
      });
    }
    if (hasSceneItems) {
      sceneItems = itemsApi.createSceneItems({
        sceneSpec, figures, prefabsById,
        heroActorId: world?.hero?.actor || null,
        toonGrad, excludeFromOutline, scene, itemKit,
      });
    }
  }
  const filmActing = sceneSpec.filmActing
    ? (await import("./film-acting.js")).filmActingPass(sceneSpec.filmActing, figures) : null;
  const fingers = sceneSpec.filmActing?.hold?.fingers
    ? (await import("./finger-contact.js")).fingerContactPass(sceneSpec.filmActing.hold, figures, sceneItems) : null;
  const rehearsal = sceneSpec.rehearsal?.length
    ? (await import("./prop-rehearsal.js")).rehearsalPass(sceneSpec.rehearsal, figures, sceneItems,
      {stagger: !!filmActing, grouped: sceneSpec.filmActing?.hands === "grouped"}) : null;
  // the clip library (hand-keyed moves, baked gaits, motion capture) is loaded only when a scene asks for a clip:
  // a scene without one loads exactly what it loaded before the motion core existed
  const usesClips = Object.values(sceneSpec.actors || {}).some((a) => a.motion || (a.tracks || []).some((seg) => seg.action === "clip"));
  if (usesClips) await import("./clips/index.js");
  // wave 6: City Kit vehicles (`scene.vehicles[].model`) — their geometry (seats, wheel, doors) before the tracks are
  // compiled, the kit's item modules to draw them; a scene without a model vehicle loads neither
  let vehicleItems = null;
  if (hasModelVehicles) {
    const kitBase = new URL("../../atlas/kit/", import.meta.url).href;
    await (await import("./vehicle-geo.js")).prepareVehicles(sceneSpec, kitBase);
    vehicleItems = { api: itemsApi, kit: itemKit };
  }
  attachWatercraftEnv(sceneSpec, world, { colliders, city, cityToSceneXZ, sceneToCityXZ, cityYaw });
  attachAircraftEnv(sceneSpec, world, { city, sceneToCityXZ });
  const motionTracks = compileSceneTracks(sceneSpec, castEntries, (id) => dimsFromFig(figures.get(id)), (id, t) => {
    const sp = sceneSpec.actors?.[id];
    if (sp?.path) {
      const p = samplePath(sp.path, t);
      return { x: p.x, z: p.z };
    }
    const seg = sp?.tracks?.[0];
    return seg?.pos ? { x: seg.pos[0], z: seg.pos[1] } : null;
  }, world, (id) => {
    if (!city) return null;
    const mode = groundModeOf(sceneSpec.actors?.[id] || {});
    if (mode !== "follow" && mode !== "under") return null;
    return (x, z) => groundYAt(mode, x, z);
  });
  const applyChairs = movingChairs(motionTracks,prefabsById,colliders);
  for (const tr of motionTracks.values()) {
    tr.unholsterAt = firstEvent(tr, "unholster");
    const actor = sceneSpec.actors[tr.id];
    if (tr.spec.solidContacts && !actor.noWorldCollider)
      tr.solidsAt = t => inWindows(actor.noWorldColliderWindows,t) ? null : colliders;
  }
  const wave7Items = hasWave7 ? (await import("./motion-handoff.js")).createWave7Items({ sceneSpec, world, figures, prefabsById, motionTracks, sceneItems, itemsApi, itemKit, colliders, heroActorId: world?.hero?.actor || null, toonGrad, excludeFromOutline, scene }) : null;
  // dialogue (scene.speech, speech.js, owner 2026-12-10): mouths from the voice + the speaker turns to the listener
  const speech = compileSpeech(sceneSpec, new Set(figures.keys()));
  const acting = compileActing(film ? sceneSpec.speech : []);
  const onScreen = id => figures.get(id)?.root.visible;
  const speechBusy = (id, t) => (sceneSpec.lookAt || []).some((lk) => lk.actor === id && t >= lk.t0 && t < lk.t1)
    || (motionTracks.get(id)?.look || []).some((l) => t >= (l.t0 ?? 0) - 0.3 && t < (l.t1 ?? Infinity) + 0.3);
  // vehicles (scene.vehicles, motion-vehicle.js): simple moving things that can hit — a scene without any builds nothing
  const vehicles = (sceneSpec.vehicles || []).map((v) => createVehicle(v, vehicleItems, toonGrad));
  const vehiclesById = new Map(vehicles.map((v) => [v.spec.id, v.spec]));
  const defaultNear = camera.near;
  for (const v of vehicles) {
    scene.add(v.group);
    if (v.noInk?.length) excludeFromOutline.push(...v.noInk);
  }
  // (two-wheeler stunts: the jump ramps, tyre / scrape marks — bike-decor.js, wave 6c-2)
  const bikeDecor = createBikeDecor(sceneSpec.vehicles, excludeFromOutline);
  if (bikeDecor) scene.add(bikeDecor.group);
  // (watercraft: Kelvin bow V-wake, stern prop wash, mooring ropes — watercraft-fx.js)
  const watercraftFx = createWatercraftFx(sceneSpec.vehicles, excludeFromOutline);
  if (watercraftFx) scene.add(watercraftFx.group);
  // (aircraft / helicopter: 3D hanging rope ladders — motion-aircraft.js, wave 6f)
  const aircraftDecor = createAircraftDecor(sceneSpec.vehicles, vehicleItems, excludeFromOutline, toonGrad);
  if (aircraftDecor) scene.add(aircraftDecor.group);
  // (rail / train: 3D tracks, sleepers, platforms & inter-car articulated bellows — rail.js)
  const railTracks = createRailTracks(sceneSpec, toonGrad);
  if (railTracks) scene.add(railTracks);
  const railArtic = createRailArticulation(sceneSpec.vehicles, toonGrad);
  if (railArtic) scene.add(railArtic.group);
  const castById = new Map(castEntries);
  const clipSegTracks = new Map(); // track action "clip": one small motion track per segment
  const BLINKABLE = new Set(["calm", "focused", "grim"]);

  const fx = createFxSystem(scene, excludeFromOutline, world.fx || {});
  // sky & weather (sky.js, opt-in: world.sky): time of day, weather, precipitation, wet / snowy ground — absent = nothing built
  const venueExterior = world.vessel
    ? (await import("./venue-vessel.js")).movingExterior(scene,world.vessel) : null;
  let sky = null;
  if (world.sky) {
    const { createSky } = await import("./sky.js");
    sky = createSky({ scene, camera, renderer, spec: windowSun?.skySpec ?? world.sky, excludeFromOutline, city, figureRoots: [...figures.values()].map((f) => f.root), duration: sceneSpec.duration ?? 72.25 });
  }
  let cityFx = null;
  if (city && city.disaster?.day > 0) {
    const { createCityFx } = await import("./city-fx.js");
    cityFx = createCityFx({ scene, city, world, sceneSpec, noInk: excludeFromOutline });
  }
  // limbs a heavy round takes off (ballistics.js -> track.severs): null when no track has one — nothing is built
  const shotEvents = shotCues(sceneSpec);
  const severs = createSevers(scene, figures, motionTracks, excludeFromOutline, shotEvents);
  // bodies cut in half at the waist (cut.js -> track.cuts): the lower half a piece of its own, the upper half the figure
  const cuts = createCuts(scene, figures, motionTracks, excludeFromOutline);
  // drowning (drown.js -> track.drowns): the splashes, rings on the water and bubbles
  const drowns = createDrowns(scene, motionTracks, excludeFromOutline);
  const parachutes = createParachutes(scene, motionTracks, figures);
  const swimFx = createSwimFx(scene, motionTracks, figures, excludeFromOutline, new Map(castEntries));
  // machines that catch people (machine.js: sceneSpec.machines, jammed by track.caught)
  const machines = createMachines(scene, sceneSpec, motionTracks, toonGrad, excludeFromOutline);
  // frozen (freeze.js -> track.freeze): the frost, the topple, the shatter (its clock: frozenT, below)
  const freezes = createFreezes(scene, figures, motionTracks, toonGrad, excludeFromOutline);
  // bodies pressed flat (squash.js -> track.flats: crushed by a collapse / run over): null when none is
  const squash = createSquash(figures, motionTracks);
  // heads smashed flat (headsmash.js -> track.heads: a stomp, a sledgehammer, a dropped brick): null when none is
  const headSmash = createHeadSmash(scene, figures, motionTracks, toonGrad);
  // shafts that go in and stay (impale.js -> track.impales: arrows, spears, stakes …): null when none is
  const impales = await createImpales({ scene, figures, tracks: motionTracks, toonGrad });
  // electric arcs on a body (shock.js -> track.shocks): null when nobody is electrocuted
  const shocks = createShocks(scene, figures, motionTracks);
  // turning on screen (turn.js -> clip events turn_pale / turn_dead): null when nobody turns
  const turns = createTurns(scene, figures, motionTracks);
  const performHands = groupedHands ? await handPerformance({
    scene: sceneSpec, figures, turns, sceneItems, wave7Items, itemsApi, motionTracks, castById, world, prefabsById,
  }) : null;
  // things two people carry (props-pair.js, opt-in: scene.pairProps), placed each frame from the bearers' hands — none = nothing built
  const pairProps = createPairProps(THREE, scene, sceneSpec.pairProps, motionTracks);
  // Crowd Engine (crowd-sim.js + crowd.js, opt-in: scene.crowds): LOD0 pooled rig3 + LOD1 instanced zombies, door push, mass burn
  let crowdSim = null, crowdRenderer = null;
  if (sceneSpec.crowds?.length) {
    const { compileCrowds } = await import("./crowd-sim.js");
    const { createCrowdRenderer } = await import("./crowd.js");
    const actorPosAt = (id, tt) => {
      const sp = sceneSpec.actors?.[id];
      if (!presentAt(sp,tt)) return null;
      const mt = motionTracks.get(id);
      if (mt) { const r = rootAt(mt, tt); return { x: r.x, z: r.z, yaw:r.yaw }; }
      if (sp.path) { const p = samplePath(sp.path, tt); return { x: p.x, z: p.z }; }
      const seg = (sp.tracks || []).find((s) => tt >= s.t0 && tt < s.t1) || sp.tracks?.[0];
      return seg?.pos ? { x: seg.pos[0], z: seg.pos[1] } : null;
    };
    crowdSim = compileCrowds({ sceneSpec, world, actorPosFn: actorPosAt, rootOf: actorPosAt, cast, tracks:motionTracks });
    if (crowdSim) crowdRenderer = await createCrowdRenderer({ scene, crowdSim, cast, toonGrad, inkMat, scorchShieldTex, cinematic: !!film });
  }
  // scene.fx (fx-scene.js, opt-in, docs/h3-fx-roadmap.md): fire, smoke, explosions + aftermath, burning bodies — absent = nothing built
  const fxScene = createFxScene({ scene, figures, tracks: motionTracks, severs, noInk: excludeFromOutline, sceneSpec, prefabs: prefabsById, prefabCtx, world, vehicles, crowdSim });
  // Film keeps the ink and shared depth pass. Explicit "cine" retains its separate composer.
  const composer = world.look?.mode === "cine"
    ? createCineComposer(renderer, scene, camera, world.look)
    : createOutlineComposer(renderer, scene, camera, { excludeFromOutline, inkStrength: world.outline ?? 1, film,
        doorOpening: id => prefabsById.get(id)?.opening, aerial: city?.aerial === true });
  if (fxScene && composer.addFxPass) composer.addFxPass(fxScene.overlayPass());   // particles after the AO (fx-scene.js)
  // world.hero = the opt-in hero highlight (hero.js): one figure reads first among the extras and the dead
  const heroFig = world.hero ? figures.get(world.hero.actor || "you") : null;
  const heroFx = heroFig ? createHeroHighlight(renderer, scene, camera, heroFig, world.hero, excludeFromOutline) : null;

  linkCrowdEvents(crowdSim, shotEvents);

  const boomInst = world.fx?.boomSource ? prefabsById.get(world.fx.boomSource) : null;
  const boomSpot = world.fx?.boomSpot ? new THREE.Vector3(...world.fx.boomSpot) : null;
  const floorImpacts = (world.fx?.floorImpacts || []).map((fi) => ({
    t: fi.t,
    pos: new THREE.Vector3(...fi.pos),
  }));

  const _ptA = new THREE.Vector3();
  const _ptB = new THREE.Vector3();
  const _tgtV = new THREE.Vector3();
  const _prevTgtV = new THREE.Vector3();
  const _muzzleWorld = new THREE.Vector3();
  const _posSnapshot = new Map();

  function activeWeaponKinematics(actorId, t) {
    let activeRecoil = 0;
    let slideKick = 0;
    for (const ev of shotEvents) {
      if (ev.actor !== actorId) continue;
      const dt = t - ev.t;
      if (dt >= 0 && dt < 0.35) {
        activeRecoil = Math.max(activeRecoil, Math.max(0, springDecay(dt, 18, 11)));
        slideKick = Math.max(slideKick, Math.exp(-dt * 28));
      }
    }
    return { activeRecoil, slideKick };
  }

  function evalTrackSegment(actorId, actorSpec, seg, t, pathSample, depth = 0) {
    const act = seg.action;
    let px = pathSample ? pathSample.x : (seg.pos?.[0] ?? 0);
    let pz = pathSample ? pathSample.z : (seg.pos?.[1] ?? 0);
    let yaw = pathSample ? Math.atan2(pathSample.dirX, pathSample.dirZ) : (seg.yaw ?? 0);
    const { activeRecoil } = activeWeaponKinematics(actorId, t);

    let state;
    if (act === "walk_tactical") {
      if (seg.yaw != null) yaw = seg.yaw;
      else if (seg.yawOffset != null) yaw += seg.yawOffset;
      const spdDiv = seg.speedDiv ?? 0.9;
      state = evalTacticalWalk(pathSample ? pathSample.dist : 0, t, {
        shieldRaise: seg.shieldRaise ?? 0.25,
        lookYaw: seg.lookYaw ?? 0,
        speedMix: pathSample ? clamp(pathSample.speed / spdDiv, 0, 1) : 0,
      });
      if (seg.loweredPistol) {
        state.shR = seg.loweredPistol.shR || [-0.28, 0.04, -0.06];
        state.elR = seg.loweredPistol.elR ?? -0.42;
      }
    } else if (act === "pistol_draw") {
      const spdDiv = seg.speedDiv ?? 0.9;
      const baseWalk = evalTacticalWalk(pathSample ? pathSample.dist : 0, t, {
        shieldRaise: seg.shieldRaise ?? 0.25,
        speedMix: pathSample ? clamp(pathSample.speed / spdDiv, 0, 1) : 0,
      });
      const drawK = smoothstep(seg.drawT0 ?? seg.t0, seg.drawT1 ?? seg.t1, t);
      state = evalPistolDraw(drawK, baseWalk);
    } else if (act === "tactical_aim") {
      const walkYaw = pathSample ? Math.atan2(pathSample.dirX, pathSample.dirZ) : (seg.yaw ?? 0);
      const baseWalk = evalTacticalWalk(pathSample ? pathSample.dist : 0, t, {
        shieldRaise: seg.shieldRaise ?? 0.25,
        speedMix: pathSample ? clamp(pathSample.speed / (seg.speedDiv ?? 0.9), 0, 1) : 0,
      });
      if (seg.loweredPistol) {
        baseWalk.shR = seg.loweredPistol.shR || [-0.28, 0.04, -0.06];
        baseWalk.elR = seg.loweredPistol.elR ?? -0.42;
      }

      const targetSpec = (seg.trackUntil != null && t < seg.trackUntil && seg.trackTarget)
        ? seg.trackTarget
        : seg.target;
      resolveTargetVec(targetSpec, _posSnapshot, _tgtV);
      const curAim = aimFromPos(px, pz, _tgtV);

      let useYaw = curAim.yaw;
      let usePitch = curAim.pitch;

      if (seg.pivotFrom && seg.pivotDur) {
        resolveTargetVec(seg.pivotFrom, _posSnapshot, _prevTgtV);
        const prevAim = aimFromPos(px, pz, _prevTgtV);
        const pivMix = smoothstep(seg.t0, seg.t0 + seg.pivotDur, t);
        useYaw = lerp(prevAim.yaw, curAim.yaw, pivMix);
        usePitch = lerp(prevAim.pitch, curAim.pitch, pivMix);
      }

      const aimSt = evalTacticalAim(t, {
        pitch: usePitch,
        torsoYaw: seg.torsoYaw ?? 0,
        recoil: activeRecoil,
        walkDist: pathSample ? pathSample.dist : 0,
        walkSpeed: pathSample ? pathSample.speed : 0,
      });

      state = aimSt;
      yaw = useYaw;

      if (seg.blendInDur) {
        const mix = smoothstep(seg.t0, seg.t0 + seg.blendInDur, t);
        const fromYaw = walkYaw + (seg.fromYawOffset ?? 0);
        yaw = lerp(fromYaw, useYaw, mix);
        state = blendPoseStates(baseWalk, aimSt, mix);
      } else if (seg.blendOutStart != null) {
        const mix = smoothstep(seg.blendOutStart, seg.t1, t);
        const toYaw = seg.toYaw != null ? seg.toYaw : walkYaw;
        yaw = lerp(useYaw, toYaw, mix);
        if (seg.fromPoseAtT0) {
          const prevAim = evalTacticalAim(t, { pitch: usePitch });
          state = blendPoseStates(prevAim, baseWalk, mix);
        } else {
          state = blendPoseStates(aimSt, baseWalk, mix);
        }
      }
    } else if (act === "stand_alert") {
      let gestureK = 0;
      if (seg.gestureWindow) {
        const [g0, g1] = seg.gestureWindow;
        gestureK = smoothstep(g0, (g0 + g1) * 0.5, t) * (1 - smoothstep((g0 + g1) * 0.5, g1, t));
      }
      let flinchK = 0;
      if (seg.flinchWindow) {
        const [f0, f1] = seg.flinchWindow;
        flinchK = t >= f0 && t < f1 ? Math.exp(-(t - f0) * 5) : 0;
      }
      state = evalStandAlert(t, { gestureK, flinchK, calmBreath: !!seg.calmBreath });
    } else if (act === "wrestle_heave") {
      const phase = seg.phase ?? 0;
      if (seg.freezeAt != null && t >= seg.freezeAt) {
        const freezeMix = smoothstep(seg.freezeAt, seg.freezeAt + (seg.freezeBlendDur ?? 0.35), t);
        state = blendPoseStates(
          evalWrestleHeave(seg.freezeAt, phase, {}),
          evalWrestleHeave(t, phase, { frozen: true }),
          freezeMix
        );
      } else {
        let flinchK = 0;
        if (seg.flinchWindow && t >= seg.flinchWindow[0] && t < seg.flinchWindow[1]) {
          flinchK = Math.exp(-(t - seg.flinchWindow[0]) * 6);
        }
        state = evalWrestleHeave(t, phase, { flinchK });
      }
    } else if (act === "desk_thrash") {
      let biteK = 0;
      if (seg.biteWindows) {
        for (const [b0, b1] of seg.biteWindows) {
          const mid = (b0 + b1) * 0.5;
          const k = smoothstep(b0, b0 + (mid - b0) * 0.5, t) * (1 - smoothstep(b1 - (b1 - mid) * 0.5, b1, t));
          biteK = Math.max(biteK, k);
        }
      }
      state = evalDeskThrash(t, { biteK, surfaceY: seg.surfaceY ?? 1.13 });
    } else if (act === "desk_kill_collapse") {
      const age = t - seg.t0;
      const slideK = smoothstep(0, seg.slideDur ?? 0.45, age);
      px = lerp(seg.pos0[0], seg.pos1[0], slideK);
      pz = lerp(seg.pos0[1], seg.pos1[1], slideK);
      const col = evalDeskKillCollapse(age, { surfaceY: seg.surfaceY ?? 1.13 });
      const prev = evalDeskThrash(seg.t0, { biteK: 0, surfaceY: seg.surfaceY ?? 1.13 });
      state = blendPoseStates(prev, col, smoothstep(0, seg.blendInDur ?? 0.08, age));
    } else if (act === "constable_takedown") {
      const fallStart = seg.fallStart ?? 21.3;
      const hitFloorT = seg.hitFloorT ?? 22.46;
      const settledT = seg.settledT ?? 49.0;
      const k = t < fallStart ? 0 : t < hitFloorT ? smoothstep(fallStart, hitFloorT, t) : 1;
      px = lerp(seg.pos0[0], seg.pos1[0], k);
      pz = lerp(seg.pos0[1], seg.pos1[1], k);
      yaw = lerp(seg.yaw0, seg.yaw1, k);
      state = evalConstableTakedown(t, { fallStart, hitFloorT, settledT });
    } else if (act === "zombie_kneel_drag") {
      const kneelMix = seg.kneelT0 != null ? smoothstep(seg.kneelT0, seg.kneelT1 ?? seg.kneelT0 + 1.0, t) : 1;
      state = evalZombieKneelDrag(t, seg.phase ?? 0, kneelMix);
    } else if (act === "zombie_stand_up") {
      const standMix = smoothstep(seg.t0, seg.t1, t);
      yaw = lerp(seg.yaw0, seg.yaw1, standMix);
      const kneel = evalZombieKneelDrag(seg.t0, seg.fromPhase ?? 0, 1);
      const sprint0 = evalZombieSprint(0, t, seg.seed ?? 0);
      state = blendPoseStates(kneel, sprint0, standMix);
    } else if (act === "zombie_sprint") {
      const dur = Math.max(0.01, seg.t1 - seg.t0);
      const k = clamp((t - seg.t0) / dur, 0, 1);
      const zk = seg.zSmoothstep ? smoothstep(0, 1, k) : k;
      px = lerp(seg.pos0[0], seg.pos1[0], k);
      pz = lerp(seg.pos0[1], seg.pos1[1], zk);
      const dist = Math.hypot(px - seg.pos0[0], pz - seg.pos0[1]) + (seg.startDist ?? 0);
      if (seg.lookAt) {
        const refX = seg.dynamicLookAt ? px : seg.pos0[0];
        const refZ = seg.dynamicLookAt ? pz : seg.pos0[1];
        yaw = Math.atan2(seg.lookAt[0] - refX, seg.lookAt[1] - refZ);
      }
      state = evalZombieSprint(dist, t, seg.seed ?? 0);
    } else if (act === "airborne_lunge") {
      const k = smoothstep(seg.t0, seg.t1, t);
      px = lerp(seg.pos0[0], seg.pos1[0], k);
      pz = lerp(seg.pos0[1], seg.pos1[1], k);
      if (seg.lookAt) {
        yaw = Math.atan2(seg.lookAt[0] - px, seg.lookAt[1] - pz);
      }
      const lng = evalAirborneLunge(k, t);
      if (seg.blendFromSprintDist != null) {
        const spr = evalZombieSprint(seg.blendFromSprintDist, t, seg.seed ?? 0);
        state = blendPoseStates(spr, lng, smoothstep(0, 0.45, k));
      } else {
        state = lng;
      }
    } else if (act === "standing_kill_collapse") {
      const age = t - seg.t0;
      const moveK = seg.ease === "smoothstep"
        ? smoothstep(0, seg.skidDur ?? 0.55, age)
        : easeOutCubic(age / (seg.skidDur ?? 0.58));
      px = lerp(seg.pos0[0], seg.pos1[0], moveK);
      pz = lerp(seg.pos0[1], seg.pos1[1], moveK);
      const col = evalStandingKillCollapse(age, {
        fallBack: seg.fallBack ?? true,
        roll: seg.roll ?? 0.20,
        bounceAmp: seg.bounceAmp ?? 0.05,
      });
      const prevSeg = findPrevSegment(actorSpec, seg);
      if (prevSeg && depth === 0) {
        const prevEval = evalTrackSegment(actorId, actorSpec, prevSeg, seg.t0, pathSample, 1);
        state = blendPoseStates(prevEval.state, col, smoothstep(0, seg.blendInDur ?? 0.07, age));
        if (seg.yaw == null) yaw = prevEval.yaw;
      } else {
        state = col;
      }
    } else if (act === "door_slam_collapse") {
      const age = t - seg.t0;
      const flyK = easeOutCubic(age / (seg.flyDur ?? 0.45));
      px = lerp(seg.pos0[0], seg.pos1[0], flyK);
      pz = lerp(seg.pos0[1], seg.pos1[1], flyK);
      if (seg.lookAt) yaw = Math.atan2(seg.lookAt[0] - seg.pos0[0], seg.lookAt[1] - seg.pos0[1]);
      const slam = evalDoorSlamCollapse(age);
      const pre = evalAirborneLunge(1, seg.t0);
      state = blendPoseStates(pre, slam, smoothstep(0, seg.blendInDur ?? 0.06, age));
    } else if (act === "pose") {
      // explicit joint angles over the neutral stand (cast sheets, rig tests): seg.pose = { shR: [x, y, z], elR, hipL: […], kneeL, … }
      state = { ...evalStandAlert(t, {}), ...(seg.pose || {}) };
    } else if (act === "stagger_back") {
      const k = smoothstep(seg.t0, seg.t1, t);
      state = evalStaggerBack(k, t);
    } else {
      state = evalStandAlert(t, {});
    }

    return { px, pz, yaw, state };
  }

  /** An actor driven by the motion core: pose, props, hands, face — a pure function of t. */
  function applyMotion(id, spec, fig, track, res, t) {
    if (fig.pistolGroup && !fig._itemManagedPistol) {
      const until = track.unholsterAt ?? spec.holsterUntil;
      if (until != null) setPistolHolstered(fig, t < until);
      if (fig.pistolSlide) setPistolSlideKick(fig, activeWeaponKinematics(id, t).slideKick);
    }
    applyTrackResult(fig, res);
    applyProps(fig, res);
    if (fig.setHands) {
      const shapesOf = (h) => {
        const o = typeof h === "string" ? { L: h, R: h } : { ...(h || {}) };
        if (fig.melee) o.R = "grip";
        return o;
      };
      const now = shapesOf(res.hands);
      // a change of hand shape in the last three frames: the new shape settles in (scene tracks: their results are remembered)
      let settle = null;
      if (track.memoOn) {
        for (let k = 1; k <= 3; k++) {
          const before = shapesOf(evalTrack(track, Math.max(0, t - k / 30)).hands);
          for (const side of ["L", "R"]) if (before[side] !== now[side] && !(settle && settle[side])) (settle ||= {})[side] = 1 - 0.16 * (1 - (k - 1) / 3) ** 2;
        }
      }
      fig.setHands(fig.melee ? { ...(typeof res.hands === "string" ? { L: res.hands } : res.hands || {}), R: "grip" } : res.hands ?? undefined, settle);
    }
    // (frozen, freeze.js: no blink from the frost to the thaw)
    const iced = track.freeze && t > track.freeze.t0 && !(t > (track.freeze.thaw ?? Infinity));
    if (res.expr) {
      let expr = res.expr;
      if (film && expr === "dead_snarl" && (res.clip === "z_idle" || res.clip === "z_shamble")) expr = "dead_idle";
      if (film && expr === "bite_open" && res.clip === "z_chase" && !res.biting) expr = "dead_chase";
      const blink = !fig.isZombie && !iced && BLINKABLE.has(expr) && evalEyeBlink(t, track.seed);
      if (film && !fig.isZombie) fig.setExpr(expr, {});
      else fig.setExpr(blink ? "blink" : expr);
    }
    evalActorExpression(fig, spec, t); // an explicit exprTracks entry still wins
    _posSnapshot.set(id, { x: res.root.x, y: 0, z: res.root.z });
  }

  /** Track action "clip": { action: "clip", clip, pos, yaw, to, fade, upper, hits, aim, look } inside an eval* track. */
  function evalClipSegment(id, spec, fig, seg, t, pathSample) {
    let tr = clipSegTracks.get(seg);
    if (!tr) {
      const cfg = castById.get(id) || {};
      tr = compileTrack(
        { start: { pos: seg.pos ?? [0, 0], yaw: seg.yaw ?? 0 }, segs: [{ t0: seg.t0, clip: seg.clip, to: seg.to, treadmill: seg.treadmill, rate: seg.rate }], upper: seg.upper, hits: seg.hits, aim: seg.aim, look: seg.look },
        {
          dims: dimsFromFig(fig), duration: Math.min(seg.t1, sceneSpec.duration ?? seg.t1),
          shots: shotEvents.filter((e) => e.actor === id).map((e) => e.t),
          weapon: (cfg.longGun || cfg.heavyGun) ? "longgun" : cfg.pistol ? "pistol" : null, zombie: !!cfg.zombie, seed: seg.seed ?? 0,
          actorPos: (other) => _posSnapshot.get(other) || null,
        }
      );
      tr.unholsterAt = firstEvent(tr, "unholster");
      clipSegTracks.set(seg, tr);
    }
    const res = evalTrack(tr, t);
    // crossfade from what the segment before it shows at the cut (any eval* action -> any clip)
    const prev = findPrevSegment(spec, seg);
    const fade = seg.fade ?? 0.25;
    if (prev && prev.action !== "clip" && fade > 0 && t < seg.t0 + fade) {
      const from = evalTrackSegment(id, spec, prev, seg.t0, pathSample, 1);
      res.pose = blendQPose(qposeFromPose(from.state), res.pose, smoothstep(seg.t0, seg.t0 + fade, t));
    }
    applyMotion(id, spec, fig, tr, res, t);
  }

  function findPrevSegment(actorSpec, seg) {
    const idx = actorSpec.tracks.indexOf(seg);
    return idx > 0 ? actorSpec.tracks[idx - 1] : null;
  }

  function evalActorExpression(fig, actorSpec, t) {
    const exprTracks = actorSpec.exprTracks || [];
    for (const [index, et] of exprTracks.entries()) {
      if (t >= et.t0 && t < et.t1) {
        if (et.kind === "chomp") {
          fig.setExpr(evalZombieChomp(t, et.speed ?? 7.5, et.seed ?? 0));
          return;
        }
        if (film && !fig.isZombie && et.kind !== "kill_fade") {
          fig.setExpr(et.expr || "calm", expressionAt(et, exprTracks[index-1], t));
          return;
        }
        if (et.kind === "blink_or") {
          fig.setExpr(evalEyeBlink(t, et.blinkSeed ?? 0) ? "blink" : (et.expr || "calm"));
          return;
        }
        if (et.kind === "kill_fade") {
          const age = t - et.t0;
          fig.setExpr(age > (et.delay ?? 0.14) ? "dead_closed" : (et.preExpr || "bite_open"));
          return;
        }
        fig.setExpr(et.expr || "calm");
        return;
      }
    }
  }

  function evaluateAllActors(t) {
    applyChairs(t);
    const actorSpecs = sceneSpec.actors || {};
    for (const life of lives.values()) life.reset();
    // restore each grounded figure's own height (a pass below that does not set the position leaves it as it was)
    for (const [id, off] of groundOffset) { const fig = figures.get(id); if (fig) fig.root.position.y -= off; }
    groundOffset.clear();

    // First pass: position & base kinematic pose
    for (const [id, spec] of Object.entries(actorSpecs)) {
      const fig = figures.get(id);
      if (!fig) continue;

      const visible = presentAt(spec,t);
      fig.root.visible = visible;
      if (!visible) { _posSnapshot.delete(id); continue; }
      fig.applyWardrobe(t);
      if (lives.has(id)) fig.beginPortrait();

      const pathSample = spec.path ? samplePath(spec.path, t) : null;
      if (pathSample) {
        _posSnapshot.set(id, { x: pathSample.x, y: 0, z: pathSample.z });
      }
      const mt = motionTracks.get(id);
      if (mt) {
        const r = rootAt(mt, t);
        _posSnapshot.set(id, { x: r.x, y: r.y || 0, z: r.z });
      }
    }

    // Evaluate full pose segments (now that path positions are snapshotted for tracking)
    for (const v of vehicles) applyVehicle(v, t);
    if (bikeDecor) bikeDecor.apply(t);
    if (watercraftFx) watercraftFx.apply(t);
    if (aircraftDecor) aircraftDecor.apply(t);
    if (railArtic) railArtic.apply(t);
    for (const [id, spec] of Object.entries(actorSpecs)) {
      const fig = figures.get(id);
      if (!fig || !fig.root.visible) continue;

      const motionTrack = motionTracks.get(id);
      if (motionTrack) {
        // (a frozen actor runs on its own clock — evalTrack reads it so: it slows to a stop and holds; freeze.js)
        applyMotion(id, spec, fig, motionTrack, evalTrack(motionTrack, t), t);
        continue;
      }

      const pathSample = spec.path ? samplePath(spec.path, t) : null;
      const tracks = spec.tracks || [];
      let activeSeg = tracks[tracks.length - 1];
      for (const seg of tracks) {
        if (t >= seg.t0 && t < seg.t1) {
          activeSeg = seg;
          break;
        }
      }

      if (spec.holsterUntil != null) {
        setPistolHolstered(fig, t < spec.holsterUntil);
      }
      const { slideKick } = activeWeaponKinematics(id, t);
      if (fig.pistolSlide) {
        setPistolSlideKick(fig, slideKick);
      }

      if (activeSeg && activeSeg.action === "clip") {
        evalClipSegment(id, spec, fig, activeSeg, t, pathSample);
        continue;
      }
      if (activeSeg) {
        const res = evalTrackSegment(id, spec, activeSeg, t, pathSample);
        fig.root.position.set(res.px, 0, res.pz);
        fig.root.rotation.y = res.yaw;
        applyPoseState(fig, res.state);
        // rig v3 D: hand shape per track segment ("hands": "<shape>" | { L, R }, see rig3.js setHands); none = the cast's default
        if (fig.setHands) fig.setHands(activeSeg.hands);
        // rig v3 D: wrists from the pose ("pose": { wristL: [x, y, z], wristR: [...] }); none = straight
        if (fig.setWrists) fig.setWrists(res.state.wristL, res.state.wristR);
        _posSnapshot.set(id, { x: res.px, y: 0, z: res.pz });
      }

      evalActorExpression(fig, spec, t);
    }

    // Second pass: capsule separation
    const capsuleEntries = [];
    for (const [id, spec] of Object.entries(actorSpecs)) {
      const fig = figures.get(id);
      if (!fig || !fig.root.visible) continue;
      if (spec.capsule === false) continue;
      if (motionTracks.has(id) && !spec.capsule) continue; // motion-core actors keep their own root unless asked
      const c = spec.capsule || {};
      const noSeparate = c.noSeparate || inWindows(c.noSeparateWindows, t) || inWindows(c.onSurfaceWindows, t);
      const pinned = c.pinned || inWindows(c.pinnedWindows, t);
      capsuleEntries.push({ fig, noSeparate, pinned, radius: c.radius });
    }
    separateActorCapsules(capsuleEntries, sceneSpec.capsuleRadius ?? 0.21);

    // Third pass: weighted IK & head lookAt
    for (const ik of sceneSpec.ik || []) {
      if (t < ik.t0 || t >= ik.t1) continue;
      const fig = figures.get(ik.actor);
      const targetFig = figures.get(ik.targetActor);
      if (!fig || !targetFig || !fig.root.visible || !targetFig.root.visible) continue;
      let w = ik.weight ?? 0.92;
      if (ik.fadeIn) w *= smoothstep(ik.t0, ik.t0 + ik.fadeIn, t);
      if (ik.fadeOut) w *= 1 - smoothstep(ik.t1 - ik.fadeOut, ik.t1, t);
      if (w <= 0.01) continue;
      getBodyPointWorld(targetFig, ik.point, _ptA);
      solveArmIK(fig, ik.side, _ptA, null, w, ik.surfaceOffset ?? 0.08);
    }

    for (const lk of sceneSpec.lookAt || []) {
      if (t < lk.t0 || t >= lk.t1) continue;
      const fig = figures.get(lk.actor);
      const targetFig = figures.get(lk.targetActor);
      if (!fig || !targetFig || !fig.root.visible || !targetFig.root.visible) continue;
      getBodyPointWorld(targetFig, lk.point, _ptB);
      lookHeadAt(fig, _ptB, lk.weight ?? 0.75);
    }
    for (const [id, life] of lives) {
      if (!figures.get(id).root.visible) continue;
      const ice = motionTracks.get(id)?.freeze;
      const frozen = ice && t > ice.t0 && t <= (ice.thaw ?? Infinity);
      const cue = actingAt(acting.get(id), t, figures.get(id).exprNow, onScreen);
      life.apply(t, speechBusy(id, t), frozen, cue);
    }
    applySpeech(speech, figures, t, speechBusy);   // after every pose, expression and explicit look (speech.js)

    // Ground pass: feet onto the city surface (ground: "follow" | "under"), before the collider pass so railings hold them
    for (const [id, spec] of Object.entries(actorSpecs)) {
      const fig = figures.get(id), mode = fig && fig.root.visible ? groundModeOf(spec) : null;
      if (mode !== "follow" && mode !== "under") continue;
      if (motionTracks.get(id)?.handlesCityGround) continue;
      const off = groundYAt(mode, fig.root.position.x, fig.root.position.z);
      fig.root.position.y += off; groundOffset.set(id, off);
      const snap = _posSnapshot.get(id); if (snap) snap.y = off;
    }

    // Fourth pass: WorldCollider clamping (walls, doors, desk/bench surfaces, floor)
    for (const [id, spec] of Object.entries(actorSpecs)) {
      const fig = figures.get(id);
      if (!fig || !fig.root.visible) continue;
      if (spec.noWorldCollider || inWindows(spec.noWorldColliderWindows, t)) continue;
      if (motionTracks.has(id) && !spec.worldCollider) continue; // the motion core grounds its own feet and bodies
      const c = spec.capsule || {};
      const isOnSurface = !!c.onSurface || inWindows(c.onSurfaceWindows, t);
      enforceFigureColliders(fig, colliders, {
        isOnSurface,
        bodyRadius: c.bodyRadius ?? 0.24,
      });
    }

    filmActing?.(t);
    turns?.applyHands(t);
    performHands?.(t);
    fingers?.pose(t);
    // Fifth pass: City Kit prop lifecycle, item joints, hanging/aim alignment, and two-hand IK onto grip_l/grip_r
    if (itemsApi) {
      const ikSuppressed = new Map();
      for (const ik of sceneSpec.ik || []) {
        if (t < ik.t0 || t >= ik.t1 || !ik.actor || !ik.side) continue;
        if (!ikSuppressed.has(ik.actor)) ikSuppressed.set(ik.actor, new Set());
        ikSuppressed.get(ik.actor).add(ik.side);
      }
      rehearsal?.pose(t);
      for (const fig of figures.values()) itemsApi.updateHeld(fig, t);
      if (sceneItems) sceneItems.update(t);
      if (wave7Items) wave7Items.update(t);

      const occupiedHands = new Map();
      const markHand = (id, side) => {
        if (!id || !side) return;
        if (!occupiedHands.has(id)) occupiedHands.set(id, new Set());
        occupiedHands.get(id).add(side);
      };
      for (const [id, fig] of figures) {
        if (!fig?.root?.visible) continue;
        if (fig.shieldGroup?.visible) markHand(id, "L");
        if (fig.pistolGroup?.visible && fig.pistolGroup.parent === fig.handR) markHand(id, "R");
        for (const h of fig.heldItems || []) if (h.visible && h.userData.hand) markHand(id, h.userData.hand);
      }
      if (sceneItems) {
        for (const e of sceneItems.entries) {
          if (e.wrapper.visible && e.active?.mode === "hand" && e.active.actor) markHand(e.active.actor, e.active.hand || "R");
        }
      }
      if (wave7Items) wave7Items.markOccupiedHands(occupiedHands);

      for (const [id, fig] of figures) {
        if (!fig?.root?.visible) continue;
        for (const h of fig.heldItems || []) {
          const item = h.userData.item;
          const opts = h.userData.opts || {};
          if (!item || !h.visible) continue;
          const mainHand = h.userData.hand || "R";
          const supportHand = mainHand === "L" ? "R" : "L";
          const thSpec = opts.twoHand;
          const thW = thSpec === false ? 0
            : thSpec === true ? 1
            : (thSpec != null ? itemsApi.evalKeys(thSpec, t, 0) : (opts.stance === "carry" ? 0 : (itemsApi.isAutoTwoHandItem(item, !!h.userData.aim) ? 1 : 0)));
          if (thW <= 0.001) continue;
          if (occupiedHands.get(id)?.has(supportHand)) continue;
          if (ikSuppressed.get(id)?.has(supportHand)) continue;
          itemsApi.solveTwoHandItemIK(fig, item, {
            mainHand,
            weight: thW,
            supportGrip: opts.supportGrip,
            supportShape: opts.supportShape,
            supportRoll: opts.supportRoll ?? 0,
            respectPalm: opts.respectPalm,
          });
        }
      }
      if (sceneItems) sceneItems.applyTwoHandAndHands(t, occupiedHands, ikSuppressed);
      if (wave7Items) wave7Items.applyTwoHandAndHands(t, occupiedHands, ikSuppressed);
      rehearsal?.finish(t);
      fingers?.finish(t);
    }
    applyVenue?.(t);
    performHands?.finish(t);
  }

  const hatProblems = hatErrors(sceneSpec,castById);
  if (hatProblems.length) throw Error(hatProblems.join(", "));
  const hats = sceneSpec.hatMotions?.length ? stageHats({
    spec:sceneSpec, scene, figures, cinematic:!!film, evaluate:evaluateAllActors,
    floorAt(cue) {
      const mode = groundModeOf(sceneSpec.actors?.[cue.actor] ?? {});
      return cue.floor ?? (mode ? groundYAt(mode,...cue.land) : 0);
    },
  }) : null;

  // Bake each gunshot's exact muzzle world position at ev.t so shells/smoke work on arbitrary seeking!
  for (const ev of shotEvents) {
    if (ev.muzzle) continue;
    for (const inst of prefabInstances) inst.update?.(ev.t);
    evaluateAllActors(ev.t);
    const shooter = figures.get(ev.actor);
    const namedKitItem = ev.item && sceneItems ? sceneItems.getItemByName(ev.item) : null;
    const heldKitItem = namedKitItem
      || sceneItems?.getActiveItemForActor(ev.actor, "muzzle")
      || (shooter?.heldItems || []).map((h) => h.userData?.item).find((it) => it?.anchor?.("muzzle"))
      || null;
    if (shooter?.muzzleNode && !shooter._itemManagedPistol && (!shooter.pistolGroup || shooter.pistolGroup.visible)) {
      shooter.root.updateMatrixWorld(true);
      const baked = new THREE.Vector3();
      shooter.muzzleNode.getWorldPosition(baked);
      ev.muzzle = baked;
    } else if (heldKitItem && itemsApi) {
      const baked = new THREE.Vector3();
      itemsApi.getAnchorWorld(heldKitItem, "muzzle", baked);
      ev.muzzle = baked;
    }
  }

  for (const ev of shotEvents) {
    if (!ev.muzzle || ev.crowdId) continue;
    for (const inst of prefabInstances) inst.update?.(ev.impactT);
    if (!ev.on) {
      bindSetContact(ev, prefabInstances, world.prefabs || []);
      continue;
    }
    if (!figures.has(ev.on)) continue;
    evaluateAllActors(ev.impactT);
    const piece = severs?.pieces.find(p => p.contact === ev);
    if (piece) severs.apply(piece.ev.t);
    bindShotContact(ev, figures.get(ev.on), piece?.group);
    if (ev.surface) {
      const releaseT = Math.min(ev.impactT + .024, sceneSpec.duration ?? Infinity);
      for (const inst of prefabInstances) inst.update?.(releaseT);
      evaluateAllActors(releaseT);
      if (piece) severs.apply(releaseT);
      ev.release = sampleRelease(ev.surface);
    }
    if (piece) severs.apply(-1); // restore the rig before baking the next pose
  }
  const applyImpactMarks = createImpactMarks(scene, shotEvents, excludeFromOutline);

  // camera kit (camera-kit.js, opt-in per camera shot: `frame`): set-ups by name, built from where the bodies ARE.
  // Bake the exact 10 Hz samples needed for setup and playback before any seek.
  let kitAt = null, bake = null;
  if ((sceneSpec.camera?.shots || []).some(isKitShot)) {
    const dur = Math.max(sceneSpec.duration ?? 72.25, sceneSpec.time?.dur ?? 0);
    const head = new THREE.Vector3();
    bake = cameraBake(figures.keys(), dur, (tt, rows, i) => {
      for (const inst of prefabInstances) inst.update?.(tt);
      evaluateAllActors(tt);
      for (const [id, fig] of figures) {
        if (!fig.root.visible) { rows[id][i] = null; continue; }
        fig.root.updateMatrixWorld(true);
        if (fig.head) fig.head.getWorldPosition(head);
        else head.set(fig.root.position.x, fig.root.position.y + 1.5, fig.root.position.z);
        rows[id][i] = [fig.root.position.x, fig.root.position.z, head.x, head.y, head.z, groundOffset.get(id) ?? 0];
      }
    });
    kitAt = bake.at;
  }

  // World Atlas city: a kit camera never stands inside a building or films its subject through one — each kit shot is
  // moved to the nearest clear set-up (camera-kit.js avoidCity; the camera gate reports the same moves as [CAM_CITY])
  const cityCam = [];
  if (city && kitAt) {
    const blk = cityBlocker(city.colliders.map((c) => ({ center: cityToSceneXZ(c.center[0], c.center[1]), half: c.half, rot: c.rot + cityYaw, h: c.h, y0: (c.y0 ?? 0) - cityStageY })),
      32, (x, z) => { const [lx, lz] = sceneToCityXZ(x, z); return city.heightAt(lx, lz) - cityStageY; });   // W6: the land itself blocks too (a camera under a hill, a hill between)
    const shots = sceneSpec.camera.shots;
    shots.forEach((cs, i) => {
      if (!isKitShot(cs) || cs.city === "keep") return;
      const r = avoidCity(cs, kitAt, defaultFov, blk, [...figures.keys()]);
      if (r.moved) { shots[i] = r.shot; cityCam.push({ shot: i, clear: r.clear, frame: r.shot.frame }); }
      else if (!r.clear) cityCam.push({ shot: i, clear: false });
    });
    if (cityCam.length && typeof console !== "undefined") console.info("[H3 city camera]", JSON.stringify(cityCam));
  }

  // street trees in the camera's way (camera-kit.js treesInView, docs/world-ground.md "Trees out of the camera's way",
  // 2026-12-10): a tree cutting a sight line to a subject, filling the lens or round the camera is left out for the WHOLE
  // scene (never popping between shots). world.city.clearTrees: false = keep every tree; a shot's `trees: "keep"` = not
  // counted. After the camera moves above, so the final set-ups decide.
  const cityTrees = [];
  if (city && world.city.clearTrees !== false && sceneSpec.camera?.shots?.length) {
    const [ox, oz] = world.city.origin || [0, 0], sy = cityStageY;
    const trees = city.treesNear(ox, oz, world.city.treeReach ?? 450).map((t) => {
      const [sx, sz] = cityToSceneXZ(t.x, t.z);
      const foot = t.foot ? cityToSceneXZ(t.foot[0], t.foot[1]) : null;
      return { ...t, x: sx, z: sz, y: t.y - sy, foot };
    });
    const r = treesInView(sceneSpec.camera.shots, kitAt || (() => null), defaultFov, trees, 7, vehiclesById);
    if (r.ids.size) {
      city.dropItems([...r.ids]);
      for (const id of r.ids) { const t = trees.find((q) => q.id === id); cityTrees.push({ tree: id, why: r.why.get(id), shots: r.shots.get(id), at: [+t.x.toFixed(1), +t.z.toFixed(1)] }); }
      if (typeof console !== "undefined") console.info("[H3 city trees]", JSON.stringify({ left_out: cityTrees.length, of: trees.length, trees: cityTrees }));
    }
  }

  // cutaway (cutaway.js, opt-in per camera shot: `cut`): the walls between the camera and the filmed room are hidden
  // for the whole shot. No shot with a `cut` = no cutter, nothing changes.
  const cutter = (sceneSpec.camera?.shots || []).some((cs) => cs.cut)
    ? createCutter(world, sceneSpec.camera.shots, prefabInstances, kitAt ? (cs) => (isKitShot(cs) ? cameraSamples(cs, kitAt, defaultFov, 5, vehiclesById) : null) : null)
    : null;
  if (bake) kitAt = bake.finish(sceneSpec.camera.shots, defaultFov, vehiclesById);
  let lastKitCam = null;

  const lookCtrl = createLookController(canvas, sceneSpec);

  function updateCamera(t) {
    const camShots = sceneSpec.camera?.shots || [];
    let activeCam = camShots[camShots.length - 1];
    for (const cs of camShots) {
      if (t >= cs.t0 && t < cs.t1) {
        activeCam = cs;
        break;
      }
    }
    if (!activeCam) return null;
    cutter?.apply(camShots.indexOf(activeCam));

    const span = Math.max(0.01, activeCam.t1 - activeCam.t0);
    const rawK = clamp((t - activeCam.t0) / span, 0, 1);
    const k = evalCurve(activeCam.ease ?? "smoothstep", rawK);

    // a kit shot (`frame`): the camera is computed from the bodies (or vehicle); a framed actor off stage keeps the last camera
    const kitCam = kitAt && isKitShot(activeCam) ? (lastKitCam = resolveKitCamera(activeCam, t, kitAt, defaultFov, vehiclesById) || lastKitCam) : null;

    // Reset deterministic per-frame interior camera tweaks before applying active shot's settings
    for (const v of vehicles) {
      if (v.glassMeshes) for (const gm of v.glassMeshes) { gm.mesh.material.opacity = gm.baseOpacity; gm.mesh.visible = true; }
    }
    for (const fig of figures.values()) if (fig.head) fig.head.visible = true;

    const targetFov = kitCam ? kitCam.fov : shotFov(activeCam, defaultFov); // `fov`, else `lens` (cutaway.js presets), else the scene default
    const targetNear = kitCam?.near ?? defaultNear;
    if (Math.abs(camera.fov - targetFov) > 0.01 || Math.abs(camera.near - targetNear) > 0.002) {
      camera.fov = targetFov;
      camera.near = targetNear;
      camera.updateProjectionMatrix();
    }

    if (kitCam) {
      camera.position.set(kitCam.pos[0], kitCam.pos[1], kitCam.pos[2]);
      _ptA.set(kitCam.look[0], kitCam.look[1], kitCam.look[2]);
      if (kitCam.up) camera.up.set(kitCam.up[0], kitCam.up[1], kitCam.up[2]);
      else camera.up.set(0, 1, 0);
      if (kitCam.interior) {
        const iv = vehicles.find((v) => v.spec.id === kitCam.interior.vehicleId);
        if (iv?.glassMeshes) {
          for (const gm of iv.glassMeshes) {
            gm.mesh.material.opacity = kitCam.interior.glassOpacity;
            gm.mesh.visible = kitCam.interior.glassOpacity > 0.005;
          }
        }
        if (kitCam.interior.hideActor && figures.get(kitCam.interior.hideActor)?.head) {
          figures.get(kitCam.interior.hideActor).head.visible = false;
        }
      }
    } else {
      camera.up.set(0, 1, 0);
      camera.position.set(
        lerp(activeCam.pos0[0], activeCam.pos1[0], k),
        lerp(activeCam.pos0[1], activeCam.pos1[1], k),
        lerp(activeCam.pos0[2], activeCam.pos1[2], k)
      );
      _ptA.set(
        lerp(activeCam.look0[0], activeCam.look1[0], k),
        lerp(activeCam.look0[1], activeCam.look1[1], k),
        lerp(activeCam.look0[2], activeCam.look1[2], k)
      );
    }

    if (activeCam.drift) {
      const amp = activeCam.drift.amp ?? 0.008;
      const fxFreq = activeCam.drift.freqX ?? 0.8;
      const fyFreq = activeCam.drift.freqY ?? 1.1;
      camera.position.x += Math.sin(t * fxFreq) * amp;
      camera.position.y += Math.cos(t * fyFreq) * amp * 0.7;
    }
    if (activeCam.boomShakeFrom) {
      const inst = prefabsById.get(activeCam.boomShakeFrom);
      const bk = inst?.getBoomK ? inst.getBoomK(t) : 0;
      if (bk > 0.01) camera.position.y += bk * 0.015;
    }

    fxScene?.shake(t, camera.position, _ptA);   // explosions only (owner rule: never on blows)
    camera.lookAt(_ptA);
    composer.setFocusPoint?.(heroFx && world.hero.focus ? heroFx.focusPoint() : _ptA);
    return activeCam;
  }

  let contactLights = null;   // the scene's lights, collected at the first frame (after the sky made its sun / moon)
  function renderAt(timeSec) {
    const realT = clamp(timeSec, 0, sceneSpec.duration ?? 72.25);
    const t = sceneSpec.time
      ? clamp(warpStageTime(sceneSpec.time, realT), 0, sceneSpec.time.dur ?? sceneSpec.duration ?? 72.25)
      : realT;

    const dwList = sceneSpec.vehicles?.length ? aircraftDownwashAt(sceneSpec.vehicles, t) : [];
    for (const inst of prefabInstances) {
      if (inst.setDownwash) inst.setDownwash(dwList);
      inst.update?.(t, crowdSim?.doorState(inst.id, t) || null);
    }

    for (const fl of flickerLights) {
      const bk = fl.boomInst?.getBoomK ? fl.boomInst.getBoomK(t) : 0;
      fl.light.intensity = bk > 0.05
        ? fl.baseIntensity * (1 - fl.drop + Math.sin(t * fl.speed) * 0.25)
        : fl.baseIntensity;
    }

    evaluateAllActors(t);
    hats?.(t);
    severs?.apply(t);
    cuts?.apply(t);
    drowns?.apply(t);
    parachutes(t);
    swimFx?.(t);
    machines?.apply(t);
    freezes?.apply(t);
    squash?.apply(t);
    headSmash?.apply(t);
    impales?.apply(t);
    shocks?.apply(t);
    turns?.apply(t);
    pairProps?.apply(t);
    if (itemsApi) for (const fig of figures.values()) itemsApi.updateHeld(fig, t);
    for (const scr of itemScreens) scr.update(t);

    const activeGunFig = figures.get(sceneSpec.primaryShooter || "you");
    let activeMuzzle = null;
    if (activeGunFig?.muzzleNode) {
      activeGunFig.root.updateMatrixWorld(true);
      activeGunFig.muzzleNode.getWorldPosition(_muzzleWorld);
      activeMuzzle = _muzzleWorld;
    }

    const shedFig = world.fx?.shedActorId ? figures.get(world.fx.shedActorId) : null;
    const shedActorPos = shedFig ? shedFig.root.position : null;

    const activeCam = updateCamera(t);
    applyImpactMarks(t);
    fxScene?.apply(t);

    if (lives.size) finishPortraits(figures, camera);
    performHands?.present(t,camera);
    if (!contactLights) { contactLights = []; scene.traverse((o) => { if (o.isLight) contactLights.push(o); }); }
    // A wet scene can render its reflection or precipitation map inside sky.update.
    // Otherwise select shadow casters after the sky has positioned this frame's sun.
    const weather = sky?.stateAt(t);
    windowSun?.update(t, weather);
    surfaces?.update(weather);
    const otherView = !!(city?.waterReflect?.enabled || world.sky?.puddleReflect || weather?.rain > .001 || weather?.snow > .001);
    if (otherView) crowdRenderer?.apply(t, camera.position, camera, renderer.domElement.height, { secondaryView: true });
    city?.setTime?.(t);   // the water's streaks / foam move with the timeline (seekable)
    city?.update(camera);   // tiles pick their level for this camera
    if (city?.paint?.setDownwash && (dwList.length || city.paint._hadDw)) {
      city.paint._hadDw = dwList.length > 0;
      city.paint.setDownwash(dwList.map((dw) => {
        const [cx, cz] = sceneToCityXZ(dw.x, dw.z);
        return { ...dw, x: cx, z: cz };
      }));
    }
    city?.paint?.update(camera, t, renderer, { everyFrame: true });   // grass tufts + wind on the timeline (the mask redrawn each frame: seekable)
    // The city mask cannot see the temporary studio floor. update() resets visibility at the next seek.
    if (cutter?.extendedFloor && city?.paint?.tufts) city.paint.tufts.mesh.visible = false;
    venueExterior?.(t);
    if (sky) {   // after the camera: rain / snow wrap round it
      sky.update(t, camera);
      composer.setFog?.(scene.fog.near, scene.fog.far);
      composer.setSky?.(weather);
    }
    if (!otherView) crowdRenderer?.apply(t, camera.position, camera, renderer.domElement.height, {
      lights: renderer.shadowMap.enabled ? contactLights : [],
    });
    fx.update(t, {
      camera, shotEvents, activeMuzzle, shedActorPos,
      shedWindow: world.fx?.shedWindow || null,
      boomHits: boomInst ? (world.prefabs.find((p) => p.id === world.fx.boomSource)?.booms || []) : [],
      boomSpot, floorImpacts,
    });
    cityFx?.update(t, camera, sky?.stateAt?.(t)?.wind || null);   // ambient disaster smoke, ash/paper motes, dying beacons & cable sparks (seekable)
    composer.prepareDepth?.();
    const sharedDepth = composer.depthTexture && !composer.hasWaterMask?.() ? composer.depthTexture : null;
    fxScene?.prepass(renderer, camera, t, sharedDepth);   // the scene's depth for soft smoke / fire (fx-scene.js)
    // contact shadows under the figures: faint under a clear sun, darker at night / indoors / overcast (contact-shadow.js)
    setContactStrength(contactStrengthFor(contactLights, renderer, world.contactShadow ?? null), film?.contact === true);
    composer.render();
    heroFx?.render();
    lookCtrl.apply(realT, activeCam);
    performHands?.audit.inspect(t);
    inspectFrame?.({ t, scene, camera, figures, shotEvents, motionTracks, crowdSim, sceneSpec,
      handReport: performHands?.audit.report, resetHandReport: performHands?.audit.reset });
  }

  return {
    duration: sceneSpec.duration ?? 72.25,
    cityTrees,   // trees left out of the camera's way (gates / reports)
    handReport: performHands?.audit.report,
    renderAt,
    dispose() {
      surfaces?.dispose();
      scene.traverse(crowdInstUnregister);   // release ambient and authored instances from the shared override passes
      lookCtrl.dispose();
      composer.dispose();
      heroFx?.dispose();
      renderer.dispose();
    },
  };
}
