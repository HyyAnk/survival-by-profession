import { fraction, initialDoor } from "./venue-route.js";
import { fitVenueItem, venueItemKit } from "./venue-item-fit.js";
import * as THREE from "../vendor/three.module.js";
import {
  cloneTex,
  makeShutterTexture,
  makeCorkboardTexture,
  makeWiredGlassTexture,
  makeClockFaceTexture,
  makeWetPuddleTexture,
} from "./materials.js";
import { makeCan } from "./motion-props.js";
import { ACTING_PREFABS } from "./props-acting.js";
import { DRESSING_PREFABS } from "./prefabs-dressing.js";
import { CABIN_PREFABS } from "./cabin-interior.js";
import { BOARD_UP_PREFABS } from "./board-up.js";
import { createScreenSurface } from "./screens3d.js";
import { filmSurface, alarmLens } from "./film-surfaces.js";
import { waterMaterial, waterAttrs, setWaterTime, SEA_STATES } from "./water.js";

// Read the final pose, including shutter travel, crowd pressure and legacy
// opening tracks. Never infer physical openness from camera cutaway visibility.
function leafOpening(angle) {
  return 1 - Math.cos(Math.min(Math.abs(angle), Math.PI/2));
}

function hexOrNum(c, fallback) {
  if (c == null) return fallback;
  return typeof c === "string" ? parseInt(c.replace("#", ""), 16) : c;
}

function addBox(parent, w, h, d, mat, x, y, z, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

export function createPrefabContext(scene, textures, toonGrad, colliders, excludeFromOutline, film = null, surface = film ? filmSurface : null) {
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x0e1013 });
  const darkMetalMat = surface ? surface("steel", { color: 0x475861 }) : new THREE.MeshToonMaterial({ color: 0x3b484c, gradientMap: toonGrad });
  const darkInteriorMat = new THREE.MeshBasicMaterial({ color: 0x0e1518 });
  const glassMat = surface ? surface("glass", { map: makeWiredGlassTexture(), opacity: 0.64 }) : new THREE.MeshBasicMaterial({
    map: makeWiredGlassTexture(),
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const clearGlassMat = surface ? surface("glass", { color: 0xd4eaf2, opacity: 0.19 }) : new THREE.MeshBasicMaterial({
    color: 0xd4eaf2,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const toonMat = (opts) => new THREE.MeshToonMaterial({ gradientMap: toonGrad, ...opts });

  const getTex = (key, rx = 1, ry = 1) => {
    const base = textures[key];
    if (!base) return null;
    if (rx === 1 && ry === 1) return base;
    return cloneTex(base, rx, ry);
  };

  return {
    film,
    scene,
    textures,
    toonGrad,
    colliders,
    excludeFromOutline,
    inkMat,
    darkMetalMat,
    darkInteriorMat,
    glassMat,
    clearGlassMat,
    toonMat,
    surface: surface ?? ((kind, opts) => toonMat(opts)),
    getTex,
  };
}

const PREFAB_BUILDERS = {
  floor_plane(ctx, sp) {
    const map = sp.tex ? ctx.getTex(sp.tex, sp.repeat?.[0] ?? 1, sp.repeat?.[1] ?? 1) : null;
    const mat = ctx.surface(sp.tex === "woodFloor" ? "wood" : "floor", { map, color: hexOrNum(sp.color, 0xffffff) });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sp.size[0], sp.size[1]), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(...sp.pos);
    mesh.receiveShadow = true;
    mesh.userData.sbpFloor = true;
    ctx.scene.add(mesh);
    return { mesh };
  },

  ceiling_plane(ctx, sp) {
    const mat = ctx.toonMat({ color: hexOrNum(sp.color, 0x627375) });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sp.size[0], sp.size[1]), mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(...sp.pos);
    mesh.receiveShadow = true;
    ctx.scene.add(mesh);
    return { mesh };
  },

  wall_box(ctx, sp) {
    let map = sp.tex ? ctx.getTex(sp.tex, sp.repeat?.[0] ?? 1, sp.repeat?.[1] ?? 1) : null;
    // `tile: [u, v]` (metres of wall per texture tile, opt-in): repeat AND offset from the wall's place in the world, so
    // the courses of neighbouring walls line up (bricks). u follows the +x / +z face (fx-break.js holes use the same).
    if (sp.tex && sp.tile && ctx.textures[sp.tex]) {
      const alongX = sp.size[0] >= sp.size[2], L = alongX ? sp.size[0] : sp.size[2], H = sp.size[1];
      const u0 = alongX ? sp.pos[0] - L / 2 : -(sp.pos[2] + L / 2), y0 = sp.pos[1] - H / 2;
      const frac = (v) => v - Math.floor(v);
      map = ctx.textures[sp.tex].clone();
      map.repeat.set(L / sp.tile[0], H / sp.tile[1]);
      map.offset.set(frac(u0 / sp.tile[0]), frac(y0 / sp.tile[1]));
      map.needsUpdate = true;
    }
    const mat = sp.unlit
      ? new THREE.MeshBasicMaterial({ color: hexOrNum(sp.color, 0x0e1518) })
      : ctx.film && !ctx.film.outdoor && sp.tex
        ? new THREE.MeshLambertMaterial({ map, color: hexOrNum(sp.color, 0xffffff) })
        : ctx.toonMat({ map, color: hexOrNum(sp.color, 0xffffff) });
    if (ctx.film?.hasAlarm && !sp.unlit && sp.tex) mat.color.multiply(new THREE.Color(0x95b1c5));
    // opt-in cap (`cap` on the prefab, or world.wallCap for full-height walls): the TOP face in flat ink, so a wall seen
    // from above (cutaway crane shots) reads as a cut wall instead of a stretched wall texture
    const capCol = sp.cap ?? (sp.size[1] >= 2 ? ctx.wallCap : null);
    const capMat = capCol != null ? new THREE.MeshBasicMaterial({ color: hexOrNum(capCol, 0x0e1013) }) : null;
    // opt-in `openings: [{ x, y, w, h }]` (2026-12-10): window / door holes cut in ONE wall (x = the hole's centre along the
    // wall from the wall's centre, y = its bottom above the wall's base). Box pieces round an opening leave a seam line
    // (AO / ink) at every joint; one holed wall has none. uv runs 0..1 over the wall like a box face (the `tile` map fits).
    if (Array.isArray(sp.openings) && sp.openings.length) {
      const alongX = sp.size[0] >= sp.size[2], L = alongX ? sp.size[0] : sp.size[2], H = sp.size[1], D = alongX ? sp.size[2] : sp.size[0];
      const shape = new THREE.Shape([new THREE.Vector2(-L / 2, -H / 2), new THREE.Vector2(L / 2, -H / 2), new THREE.Vector2(L / 2, H / 2), new THREE.Vector2(-L / 2, H / 2)]);
      for (const o of sp.openings) {
        const x0 = o.x - o.w / 2, x1 = o.x + o.w / 2, y0 = -H / 2 + o.y, y1 = y0 + o.h;
        shape.holes.push(new THREE.Path([new THREE.Vector2(x0, y0), new THREE.Vector2(x0, y1), new THREE.Vector2(x1, y1), new THREE.Vector2(x1, y0)]));
      }
      const g = new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: false, steps: 1 });
      g.translate(0, 0, -D / 2);
      const pa = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < pa.count; i++) uv.setXY(i, (pa.getX(i) + L / 2) / L, (pa.getY(i) + H / 2) / H);
      if (!alongX) g.rotateY(Math.PI / 2);
      g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, mat);
      mesh.position.set(sp.pos[0], sp.pos[1], sp.pos[2]);
      mesh.castShadow = sp.cast ?? false;
      mesh.receiveShadow = sp.receive ?? true;
      ctx.scene.add(mesh);
      if (sp.collider && sp.id) {
        // the solid parts round each opening (left of the first, between, right of the last, under and over each)
        const ops = [...sp.openings].sort((a, b) => a.x - b.x), part = (k, c, len, y0, h) => {
          if (len <= 0.01 || h <= 0.01) return;
          const pos = alongX ? [sp.pos[0] + c, sp.pos[1] - H / 2 + y0 + h / 2, sp.pos[2]] : [sp.pos[0], sp.pos[1] - H / 2 + y0 + h / 2, sp.pos[2] - c];
          ctx.colliders.setBox(`${sp.id}:${k}`, pos, alongX ? [len, h, D] : [D, h, len], sp.collider);
        };
        let left = -L / 2;
        ops.forEach((o, i) => {
          const a = o.x - o.w / 2, b = o.x + o.w / 2;
          part(`p${i}`, (left + a) / 2, a - left, 0, H);
          part(`s${i}`, o.x, o.w, 0, o.y);
          part(`h${i}`, o.x, o.w, o.y + o.h, H - o.y - o.h);
          left = b;
        });
        part(`p${ops.length}`, (left + L / 2) / 2, L / 2 - left, 0, H);
      }
      return { mesh };
    }
    const mesh = addBox(
      ctx.scene,
      sp.size[0],
      sp.size[1],
      sp.size[2],
      capMat ? [mat, mat, capMat, mat, mat, mat] : mat,
      sp.pos[0],
      sp.pos[1],
      sp.pos[2],
      { cast: sp.cast ?? false, receive: sp.receive ?? true }
    );
    if (sp.collider && sp.id) {
      ctx.colliders.setBox(sp.id, sp.pos, sp.size, sp.collider);
    }
    return { mesh };
  },

  roller_shutter(ctx, sp) {
    const mat = ctx.toonMat({ map: makeShutterTexture(sp.color || "#78858a") });
    const g = new THREE.Group();
    const [sx, sy, sz] = sp.size;
    const alongX = sx >= sz;
    const openFrac = THREE.MathUtils.clamp(sp.open ?? 0, 0, 1);
    const leaf = addBox(g,sx,sy,sz,mat,...sp.pos);
    // Both static and animated shutters run in guides at the two jambs.
    // Project the guides 20 mm beyond the wall face and sit them on the floor.
    for (const sign of [-1,1]) addBox(g,alongX ? .1 : sx+.04,sy+.06,alongX ? sz+.04 : .1,ctx.darkMetalMat,
      sp.pos[0]+(alongX ? sign*(sx+.1)/2 : 0),sp.pos[1]+.03,sp.pos[2]+(alongX ? 0 : sign*(sz+.1)/2));
    ctx.scene.add(g);
    const position = open => {
      leaf.scale.y = Math.max(.18/sy, 1-.94*open);
      leaf.position.y = sp.pos[1]+sy*(1-leaf.scale.y)/2;
    };
    position(openFrac);
    const opening = () => 1 - leaf.scale.y;
    if (!sp.venueDoors) return { group:g, opening };
    return {group:g,opening,update(t){
      position(fraction(sp.venueDoors,t,openFrac));
      ctx.colliders.setBox(sp.id,leaf.position.toArray(),[sx,sy*leaf.scale.y,sz]);
    }};
  },

  hinged_door(ctx, sp) {
    const WALL_ROTY = { back: 0, front: Math.PI, left: Math.PI * 0.5, right: -Math.PI * 0.5 };
    const w = sp.width ?? 1.15;
    const h = sp.height ?? 2.24;
    const th = sp.thickness ?? 0.08;
    const oriented = Boolean(sp.pos || sp.rotY != null || sp.wall);
    const alignX = sp.alignX ?? (sp.hinge === "right" ? -1 : 1);
    const rotY = oriented ? (sp.rotY ?? WALL_ROTY[sp.wall] ?? 0) : 0;
    const mat = ctx.surface("steel", {
      map: ctx.getTex(sp.tex || "steelDoor"),
      ...(sp.color != null ? { color: hexOrNum(sp.color, 0xffffff) } : {}),
    });

    const root = new THREE.Group();
    let gx = 0, gy = 0, gz = 0, localPx = 0, localPz = 0;
    if (oriented) {
      if (sp.pos) {
        [gx, gy, gz] = sp.pos;
      } else {
        const [px0, py0, pz0] = sp.pivot;
        gx = px0 + alignX * w * 0.5 * Math.cos(rotY);
        gy = py0;
        gz = pz0 - alignX * w * 0.5 * Math.sin(rotY);
      }
      root.position.set(gx, gy, gz);
      root.rotation.y = rotY;
      ctx.scene.add(root);

      // Frame in the local XY doorway plane (door normal along +Z)
      const frame = new THREE.Group();
      addBox(frame, 0.12, h, 0.18, ctx.darkMetalMat, -w * 0.5 - 0.06, h * 0.5, 0);
      addBox(frame, 0.12, h, 0.18, ctx.darkMetalMat, w * 0.5 + 0.06, h * 0.5, 0);
      addBox(frame, w + 0.24, 0.12, 0.18, ctx.darkMetalMat, 0, h + 0.06, 0);
      if (sp.interiorBacking && !sp.openInterior) {
        addBox(frame, w + 0.3, h + 0.2, 0.06, ctx.darkInteriorMat, 0, h * 0.5, -0.35, { cast: false, receive: false });
      }
      root.add(frame);
      localPx = -alignX * w * 0.5;
    } else {
      // Legacy Z-aligned doorway with leaf pivoting from sp.pivot along +X
      const [px, py, pz] = sp.pivot;
      gx = px; gy = py; gz = pz;
      const frame = new THREE.Group();
      frame.position.set(px, py, pz + alignX * w * 0.5);
      addBox(frame, 0.18, h, 0.12, ctx.darkMetalMat, 0, h * 0.5, -w * 0.5 - 0.06);
      addBox(frame, 0.18, h, 0.12, ctx.darkMetalMat, 0, h * 0.5, w * 0.5 + 0.06);
      addBox(frame, 0.18, 0.12, w + 0.24, ctx.darkMetalMat, 0, h + 0.06, 0);
      ctx.scene.add(frame);
      root.position.set(px, py, pz);
      ctx.scene.add(root);
    }

    const piv = new THREE.Group();
    piv.position.set(localPx, 0, localPz);
    root.add(piv);

    // Door leaf: real cutout window when glass is true so interiors/zombies are visible through glass
    let leaf;
    const leafCx = alignX * w * 0.5;
    if (sp.glass) {
      const fullGlass = sp.glass === "full";
      leaf = new THREE.Group();
      leaf.position.set(leafCx, h * 0.5, 0);
      leaf.userData.doorLeaf = { width: w, height: h, depth: th };
      const winW = Math.min(w - 0.16, sp.glassWidth ?? (fullGlass ? w - 0.22 : 0.52));
      const winH = Math.min(h - 0.24, sp.glassHeight ?? (fullGlass ? h - 0.36 : 0.72));
      const winYc = sp.glassY ?? (fullGlass ? 0.04 : 0.36); // relative to h*0.5
      const winTop = winYc + winH * 0.5;
      const winBot = winYc - winH * 0.5;
      const railBotH = h * 0.5 + winBot;
      const railTopH = h * 0.5 - winTop;
      const stileW = Math.max(0.09, (w - winW) * 0.5);
      if (railBotH > 0.04) addBox(leaf, w, railBotH, th, mat, 0, -h * 0.5 + railBotH * 0.5, 0);
      if (railTopH > 0.04) addBox(leaf, w, railTopH, th, mat, 0, h * 0.5 - railTopH * 0.5, 0);
      addBox(leaf, stileW, winH, th, mat, -w * 0.5 + stileW * 0.5, winYc, 0);
      addBox(leaf, stileW, winH, th, mat, w * 0.5 - stileW * 0.5, winYc, 0);
      const paneMat = sp.clearGlass || fullGlass ? ctx.clearGlassMat : ctx.glassMat;
      const win = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), paneMat);
      win.position.set(0, winYc, 0);
      win.userData.excludeFromOutline = true;
      win.renderOrder = 16;
      if (!sp.openHatch) leaf.add(win);
      // Lever handle / push bar
      const handleX = alignX * (w * 0.5 - 0.14);
      addBox(leaf, 0.14, 0.04, th + 0.07, ctx.darkMetalMat, handleX, -0.06, 0);
      piv.add(leaf);
    } else {
      leaf = addBox(piv, w, h, th, mat, leafCx, h * 0.5, 0);
      leaf.userData.doorLeaf = { width: w, height: h, depth: th };
      const handleX = alignX * (w * 0.5 - 0.14);
      addBox(leaf, 0.14, 0.04, th + 0.07, ctx.darkMetalMat, handleX, -0.06, 0);
    }

    const easeInOut = (u) => {
      const k = THREE.MathUtils.clamp(u, 0, 1);
      return k * k * (3 - 2 * k);
    };

    // Only an unglazed cutout is passable. Reuse the actual rails, stiles
    // and handle in leaf coordinates, including the clamped window sizes.
    const solids = sp.glass && sp.openHatch ? leaf.children.map(part => {
      const { width, height, depth } = part.geometry.parameters;
      return { offset:part.position.toArray(), half:[width/2,height/2,depth/2] };
    }) : undefined;
    const swingSign = (sp.swing === "out" ? 1 : -1) * alignX;
    const defaultRest = oriented ? 0 : -0.28;
    const stateAngle = (st) => {
      if (st === "broken") return swingSign * (sp.openAngle ?? 1.48);
      if (st === "open") return swingSign * (sp.openAngle ?? 1.40);
      if (st === "ajar") return swingSign * (sp.ajarAngle ?? (sp.gap != null ? Math.min(1.2, Math.max(0.08, sp.gap / Math.max(0.5, w))) : 0.30));
      if (st === "closed" || st === "locked") return 0;
      return sp.baseAngle ?? defaultRest;
    };

    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const worldPivot = oriented
      ? [gx + localPx * cosR + localPz * sinR, gy, gz - localPx * sinR + localPz * cosR]
      : [gx, gy, gz];

    const update = (t, crowd = null) => {
      let ang = sp.venueDoors ? swingSign * 1.52 * fraction(sp.venueDoors,t,initialDoor(sp)) : stateAngle(sp.state);
      if (sp.openAnim) {
        const a = sp.openAnim;
        const ok = easeInOut((t - a.openStart) / Math.max(0.01, a.openDur ?? 0.8));
        const ck = a.closeStart != null ? easeInOut((t - a.closeStart) / Math.max(0.01, a.closeDur ?? 0.8)) : 0;
        const b0 = a.baseAngle ?? ang;
        const o0 = a.openAngle != null
          ? (oriented && !a.signed && a.openAngle >= 0 ? swingSign * a.openAngle : a.openAngle)
          : (oriented ? swingSign * 1.38 : -1.32);
        const r0 = a.restAngle != null
          ? (oriented && !a.signed && a.restAngle >= 0 ? swingSign * a.restAngle : a.restAngle)
          : (oriented ? b0 : -0.64);
        ang = b0 + ok * (o0 - b0) + ck * (r0 - o0);
      }
      if (crowd) {
        if (crowd.broken) {
          const swing = Math.min(1, crowd.openAge / 0.48);
          const breakSign = oriented ? swingSign : -alignX;
          ang = (sp.baseAngle ?? (oriented ? 0 : 0)) + breakSign * (1 - Math.pow(1 - swing, 3)) * 1.48;
        } else {
          const pushSign = oriented ? -swingSign : alignX;
          ang += pushSign * (crowd.bow + crowd.rattle);
        }
      }
      piv.rotation.y = ang;
      if (sp.collider !== false && (oriented || sp.collider || sp.crowdBreak || sp.state === "locked" || sp.state === "closed" || sp.state === "ajar" || sp.openAnim)) {
        ctx.colliders.setDoor(sp.id || "hinged_door", worldPivot, w, h, th, rotY + ang, alignX, solids);
      }
    };

    return { group: piv, root, leaf, update, opening: () => leafOpening(piv.rotation.y) };
  },

  storm_backdrop(ctx, sp) {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(sp.size[0], sp.size[1]),
      new THREE.MeshBasicMaterial({ color: hexOrNum(sp.color, 0x0d1820) })
    );
    plane.rotation.y = Math.PI / 2;
    plane.position.set(...sp.pos);
    ctx.scene.add(plane);

    let beacon = null;
    if (sp.beacon) {
      beacon = new THREE.PointLight(hexOrNum(sp.beaconColor, 0x3a88ff), 1.5, 7);
      beacon.position.set(...sp.beacon);
      ctx.scene.add(beacon);
    }
    const update = (t) => {
      if (beacon) beacon.intensity = 1.1 + Math.max(0, Math.sin(t * 7.5)) * 2.4;
    };
    return { group: plane, update };
  },

  booking_desk(ctx, sp) {
    const [dx, dy, dz] = sp.pos;
    const w = sp.width ?? 4.6;
    const h = sp.height ?? 1.07;
    const d = sp.depth ?? 0.96;

    const g = new THREE.Group();
    g.position.set(dx, dy, dz);
    ctx.scene.add(g);

    const woodMat = ctx.surface("wood", { map: ctx.getTex(sp.tex || "woodPanel", 2, 1) });
    const topMat = ctx.toonMat({ color: hexOrNum(sp.topColor, 0xe3dccb) });

    addBox(g, w - 0.1, 0.12, d - 0.18, ctx.darkMetalMat, 0, 0.06, 0);
    addBox(g, w, h - 0.19, d - 0.14, woodMat, 0, 0.55, 0);
    addBox(g, w + 0.14, 0.08, d, topMat, 0, h - 0.04, 0);

    // Auto-register horizontal surface collider so legs/bodies never clip into the desk!
    ctx.colliders.setBox(sp.id || "booking_desk", [dx, dy + h * 0.5, dz], [w + 0.14, h, d], "surface");

    // Desk monitors, keyboards, folders, ledger, phone, mug, pen cup
    const deskScreens = [];
    const defaultMonSpecs = [
      { mode: "terminal", title: "DISPATCH LOG", lines: ["NET: ACTIVE", "UNITS: TRACKING", "SIGNAL: OK"] },
      { mode: "radar", title: "SECTOR SCAN", center: "HQ", groups: [{ n: 8, label: "UNITS", color: "info", dir: "orbit" }] },
    ];
    const makeMon = (mx, mz, ry, idx) => {
      const mg = new THREE.Group();
      mg.position.set(mx, h, mz);
      mg.rotation.y = ry;
      addBox(mg, 0.18, 0.03, 0.14, ctx.darkMetalMat, 0, 0.015, 0);
      addBox(mg, 0.06, 0.14, 0.06, ctx.darkMetalMat, 0, 0.09, -0.02);
      addBox(mg, 0.48, 0.32, 0.05, ctx.darkMetalMat, 0, 0.28, 0);
      let scrMat;
      if (sp.staticMonitors) {
        scrMat = new THREE.MeshBasicMaterial({ color: 0x76b8be });
      } else {
        const sSpec = (Array.isArray(sp.screens) && sp.screens[idx]) || defaultMonSpecs[idx] || defaultMonSpecs[0];
        const surf = createScreenSurface(sSpec, { w: 384, h: 240, frameChrome: false, boost: 1.05 });
        scrMat = surf.material;
        deskScreens.push(surf);
      }
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), scrMat);
      scr.position.set(0, 0.28, -0.034);
      scr.rotation.y = Math.PI;
      mg.add(scr);
      ctx.excludeFromOutline?.push(scr);
      addBox(mg, 0.34, 0.02, 0.12, ctx.toonMat({ color: 0x2b3236 }), 0, 0.01, -0.18);
      addBox(mg, 0.06, 0.02, 0.09, ctx.toonMat({ color: 0x2b3236 }), -0.24, 0.01, -0.18);
      g.add(mg);
    };
    makeMon(-1.55, -0.16, 0.18, 0);
    makeMon(-0.95, -0.16, -0.15, 1);

    addBox(g, 0.34, 0.04, 0.25, ctx.toonMat({ color: 0xd9c28c }), -1.95, h + 0.02, 0.12);
    addBox(g, 0.32, 0.04, 0.24, ctx.toonMat({ color: 0xe3cf9d }), -1.93, h + 0.06, 0.10);
    addBox(g, 0.44, 0.03, 0.32, ctx.toonMat({ color: 0xf0eadb }), 1.45, h + 0.015, 0.08);
    addBox(g, 0.20, 0.07, 0.22, ctx.darkMetalMat, -0.52, h + 0.035, -0.26);

    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.042, 0.11, 10), ctx.toonMat({ color: 0xd9d2c5 }));
    mug.position.set(1.85, h + 0.055, -0.15);
    mug.castShadow = true;
    g.add(mug);

    const penCup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.036, 0.10, 10), ctx.darkMetalMat);
    penCup.position.set(-1.92, h + 0.05, -0.22);
    penCup.castShadow = true;
    g.add(penCup);

    const deskPapers = [];
    const paperMat = ctx.toonMat({ color: 0xf4efe2, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.30), paperMat);
      p.rotation.x = -Math.PI / 2;
      const base = {
        x: -0.4 + i * 0.28,
        y: h + 0.012 + i * 0.006,
        z: 0.18 + ((i % 2) - 0.5) * 0.12,
        rz: (i - 2.5) * 0.18,
      };
      p.position.set(base.x, base.y, base.z);
      p.rotation.z = base.rz;
      g.add(p);
      deskPapers.push({ mesh: p, base, idx: i });
    }

    const update = (t) => {
      for (const s of deskScreens) s.update(t);
      let flutter = 0;
      if (sp.flutter && t >= sp.flutter[0] && t <= sp.flutter[1]) {
        const u = (t - sp.flutter[0]) / Math.max(0.1, sp.flutter[1] - sp.flutter[0]);
        flutter = Math.sin(THREE.MathUtils.clamp(u, 0, 1) * Math.PI);
      }
      for (const p of deskPapers) {
        const f = flutter > 0 ? Math.sin(t * 14 + p.idx * 1.3) * flutter : 0;
        p.mesh.position.set(
          p.base.x + f * 0.18,
          p.base.y + Math.abs(f) * 0.16,
          p.base.z + Math.cos(t * 11 + p.idx) * flutter * 0.15
        );
        p.mesh.rotation.z = p.base.rz + f * 0.45;
        p.mesh.rotation.x = -Math.PI / 2 + f * 0.35;
      }
    };

    return { group: g, topY: h, update };
  },

  holding_bench(ctx, sp) {
    const [bx, by, bz] = sp.pos;
    const w = sp.width ?? 2.05;
    const seatH = sp.seatH ?? 0.50;
    const d = sp.depth ?? 0.52;

    const g = new THREE.Group();
    g.position.set(bx, by, bz);
    ctx.scene.add(g);

    const benchMat = ctx.toonMat({ map: ctx.getTex(sp.tex || "woodPanel", 1.2, 1), color: 0xe6d6c2 });
    addBox(g, w, 0.08, d, benchMat, 0, seatH - 0.04, 0);
    addBox(g, w, 0.44, 0.07, benchMat, 0, seatH + 0.24, d * 0.5 - 0.03);
    for (const lx of [-w * 0.44, w * 0.44]) {
      addBox(g, 0.08, seatH - 0.04, 0.08, ctx.darkMetalMat, lx, (seatH - 0.04) * 0.5, -d * 0.38);
      addBox(g, 0.08, seatH + 0.42, 0.08, ctx.darkMetalMat, lx, (seatH + 0.42) * 0.5, d * 0.42);
    }

    // Auto-register bench seat collider!
    ctx.colliders.setBox(sp.id || "holding_bench", [bx, by + seatH * 0.5, bz], [w, seatH, d], "surface");
    return { group: g, topY: seatH };
  },

  gym_double_doors(ctx, sp) {
    const [gx, gy, gz] = sp.pos;
    const g = new THREE.Group();
    g.position.set(gx, gy, gz);
    if (sp.rotY) g.rotation.y = sp.rotY;
    ctx.scene.add(g);

    // Jamb
    addBox(g, 0.14, 2.40, 0.34, ctx.darkMetalMat, -1.15, 1.20, 0);
    addBox(g, 0.14, 2.40, 0.34, ctx.darkMetalMat, 1.15, 1.20, 0);
    addBox(g, 2.44, 0.14, 0.34, ctx.darkMetalMat, 0, 2.47, 0);

    // Dark chamber behind doors (skipped when openInterior: true reveals a real room behind)
    if (!sp.openInterior) {
      addBox(g, 3.2, 3.2, 0.2, ctx.darkInteriorMat, 0, 1.6, -1.3, { cast: false, receive: false });
      addBox(g, 0.2, 3.2, 1.3, ctx.darkInteriorMat, -1.5, 1.6, -0.65, { cast: false, receive: false });
      addBox(g, 0.2, 3.2, 1.3, ctx.darkInteriorMat, 1.5, 1.6, -0.65, { cast: false, receive: false });
    }

    const glow = new THREE.PointLight(ctx.film ? 0x61c2d6 : 0x88b4b8, ctx.film ? 2.8 : 2.2, 4.5);
    if (ctx.film?.unpowered) glow.intensity = 0;
    glow.position.set(0, 1.75, -0.65);
    g.add(glow);

    const silGroup = new THREE.Group();
    if (!sp.hideSilhouettes) {
      const silMat = new THREE.MeshBasicMaterial({ color: 0x1b2426 });
      for (let i = 0; i < 6; i++) {
        const sg = new THREE.Group();
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), silMat);
        head.position.y = 1.62;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.72, 8), silMat);
        body.position.y = 1.15;
        sg.add(head, body);
        sg.position.set(-0.8 + i * 0.32, 0, -0.35 - (i % 2) * 0.22);
        silGroup.add(sg);
      }
      g.add(silGroup);
    }

    const leafMat = ctx.surface("steel", { color: 0x62787c });
    const makeLeaf = (hingeX, dir) => {
      const piv = new THREE.Group();
      piv.position.set(hingeX, 0, 0.02);
      const panel = new THREE.Group();
      addBox(panel, 1.04, 1.32, 0.08, leafMat, dir * 0.52, 0.66, 0);
      addBox(panel, 0.18, 0.88, 0.08, leafMat, dir * 0.09, 1.76, 0);
      addBox(panel, 0.18, 0.88, 0.08, leafMat, dir * 0.95, 1.76, 0);
      addBox(panel, 1.04, 0.22, 0.08, leafMat, dir * 0.52, 2.31, 0);
      const gp = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.84), ctx.glassMat);
      gp.position.set(dir * 0.52, 1.78, 0);
      gp.userData.excludeFromOutline = true;
      gp.renderOrder = 16;
      panel.add(gp);
      addBox(panel, 0.72, 0.07, 0.08, ctx.darkMetalMat, dir * 0.52, 1.04, 0.07);
      piv.add(panel);
      g.add(piv);
      return piv;
    };
    const leftPivot = makeLeaf(-1.06, 1);
    const rightPivot = makeLeaf(1.06, -1);

    const bolt = addBox(g, 0.48, 0.08, 0.06, ctx.toonMat({ color: 0x242c30 }), 0, 1.18, 0.09);
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xd93a2b });
    if (ctx.film) lampMat.map = (ctx.alarmLens ??= alarmLens(ctx.film));
    const alarmLamp = addBox(g, 0.36, 0.18, 0.14, lampMat, 0, 2.74, 0.15, { cast: false });
    const alarmLight = new THREE.PointLight(0xff3824, 1.2, 5.5);
    alarmLight.position.set(0, 2.65, 0.5);
    g.add(alarmLight);
    const alarmOff = sp.alarm === false || ctx.film?.unpowered;
    if (alarmOff) {
      alarmLamp.visible = false;
      alarmLight.intensity = 0;
    }

    const doorId = sp.id || "gym_doors";
    const rot = sp.rotY ?? 0;
    const cosR = Math.cos(rot);
    const sinR = Math.sin(rot);
    const toWorld = (lx, lz) => [gx + lx * cosR + lz * sinR, gy, gz - lx * sinR + lz * cosR];
    const pL = toWorld(-1.06, 0.02);
    const pR = toWorld(1.06, 0.02);
    const swingDir = sp.swing === "out" ? -1 : 1; // +1 = swings into local +Z (hallway), -1 = into -Z
    const easeInOut = (u) => {
      const k = THREE.MathUtils.clamp(u, 0, 1);
      return k * k * (3 - 2 * k);
    };
    const stateAngle = () => {
      if (sp.state === "broken") return sp.openAngle ?? 1.48;
      if (sp.state === "open") return sp.openAngle ?? 1.38;
      if (sp.state === "ajar") return sp.ajarAngle ?? (sp.gap != null ? Math.min(1.2, Math.max(0.08, sp.gap / 1.04)) : 0.28);
      if (sp.state === "closed" || sp.state === "locked") return 0;
      return sp.baseAngle ?? 0;
    };

    const booms = sp.booms || [];
    const update = (t, crowd = null) => {
      let boomK = 0;
      for (const bt of booms) {
        const age = t - bt;
        if (age >= 0 && age < 0.75) {
          boomK = Math.max(boomK, Math.exp(-age * 6.5) * Math.abs(Math.cos(age * 24)));
        }
      }
      let baseA = sp.venueDoors ? 1.52 * fraction(sp.venueDoors,t,initialDoor(sp)) : stateAngle();
      if (sp.openAnim) {
        const a = sp.openAnim;
        const ok = easeInOut((t - a.openStart) / Math.max(0.01, a.openDur ?? 0.8));
        const ck = a.closeStart != null ? easeInOut((t - a.closeStart) / Math.max(0.01, a.closeDur ?? 0.8)) : 0;
        const b0 = a.baseAngle ?? baseA;
        const o0 = a.openAngle ?? 1.38;
        const r0 = a.restAngle ?? b0;
        const surge = a.surge;
        const extra = surge ? (surge.angle-o0)*easeInOut((t-surge.start)/surge.duration) : 0;
        baseA = b0 + ok * (o0 - b0) + ck * (r0 - o0) + extra*(1-ck);
      }
      let la = -swingDir * baseA;
      let ra = swingDir * baseA;
      if (crowd?.broken) {
        const swing = Math.min(1, crowd.openAge / 0.45);
        const openA = (1 - Math.pow(1 - swing, 3)) * 1.48;
        la = -swingDir * openA;
        ra = swingDir * openA;
        bolt.visible = sp.bolt !== false && crowd.openAge < 0.35 && baseA < 0.15;
        bolt.position.y = 1.18 - Math.pow(Math.max(0, crowd.openAge), 2) * 4.9;
        bolt.position.z = 0.09 + crowd.openAge * 1.4;
      } else {
        const cBow = crowd ? crowd.bow + crowd.rattle : 0;
        const k = Math.max(boomK * 0.14, cBow);
        la -= swingDir * k;
        ra += swingDir * k;
        bolt.visible = sp.bolt !== false && baseA < 0.08;
        bolt.position.y = 1.18;
        bolt.position.z = 0.09 + Math.max(boomK * 0.04, cBow * 0.32);
      }
      leftPivot.rotation.y = la;
      rightPivot.rotation.y = ra;

      if (sp.collider !== false) {
        ctx.colliders.setDoor(`${doorId}__L`, pL, 1.06, 2.4, 0.09, rot + la, 1);
        ctx.colliders.setDoor(`${doorId}__R`, pR, 1.06, 2.4, 0.09, rot + ra, -1);
      }

      const pressPulse = crowd?.pressure > 0 && !crowd?.broken ? Math.min(1, crowd.pressure / 5) : 0;
      const pulse = (Math.sin(t * 9.0) * 0.5 + 0.5) * (boomK > 0.05 || pressPulse > 0.3 ? 4.2 : 1.5);
      alarmLight.intensity = alarmOff ? 0 : ctx.film ? 2.9 + pulse * 1.15 : 0.8 + pulse;
      lampMat.color.setHex(boomK > 0.1 || pressPulse > 0.4 ? 0xff5a42 : 0xc63224);
      if (ctx.film) lampMat.color.multiplyScalar(2.2 + pulse * 0.45);

      silGroup.children.forEach((sg, idx) => {
        sg.position.z = -0.35 - (idx % 2) * 0.18 + Math.sin(t * 4.5 + idx * 1.4) * 0.09 + boomK * 0.12;
        sg.position.y = Math.abs(Math.sin(t * 6 + idx)) * 0.04;
      });
    };

    const opening = () => (leafOpening(leftPivot.rotation.y) + leafOpening(rightPivot.rotation.y)) / 2;
    return { group: g, update, opening, getBoomK: (t) => {
      let bk = 0;
      for (const bt of booms) {
        const age = t - bt;
        if (age >= 0 && age < 0.75) bk = Math.max(bk, Math.exp(-age * 6.5) * Math.abs(Math.cos(age * 24)));
      }
      return bk;
    } };
  },

  cell_door(ctx, sp) {
    const WALL_ROTY = { back: 0, front: Math.PI, left: Math.PI * 0.5, right: -Math.PI * 0.5 };
    const [cx, cy, cz] = sp.pos;
    const oriented = sp.rotY != null || sp.wall != null;
    const rotY = oriented ? (sp.rotY ?? WALL_ROTY[sp.wall] ?? 0) : (sp.dir === -1 ? Math.PI : 0);
    const dir = oriented ? 1 : (sp.dir ?? 1); // local +Z faces into the corridor
    const doorMat = ctx.toonMat({ map: ctx.getTex(sp.tex || "steelDoor") });
    const easeInOut = (u) => {
      const k = THREE.MathUtils.clamp(u, 0, 1);
      return k * k * (3 - 2 * k);
    };

    if (sp.hinged) {
      const root = new THREE.Group();
      root.position.set(cx, cy, cz);
      if (oriented) root.rotation.y = rotY;
      ctx.scene.add(root);

      // Dark interior cell behind wall (skipped when openInterior reveals a real room/street)
      if (!sp.openInterior) {
        const chZ = dir < 0 ? 1.1 : -1.1;
        addBox(root, 2.2, 2.8, 0.16, ctx.darkInteriorMat, 0, 1.4, dir < 0 ? 2.15 : -2.15, { cast: false, receive: false });
        addBox(root, 0.16, 2.8, 2.1, ctx.darkInteriorMat, -1.05, 1.4, chZ, { cast: false, receive: false });
        addBox(root, 0.16, 2.8, 2.1, ctx.darkInteriorMat, 1.05, 1.4, chZ, { cast: false, receive: false });
        const cellFloor = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.1), ctx.darkInteriorMat);
        cellFloor.rotation.x = -Math.PI / 2;
        cellFloor.position.set(0, 0.005, chZ);
        root.add(cellFloor);
      }

      const localPx = 0.52;
      const localPz = -(dir < 0 ? 0.06 : -0.06);
      const piv = new THREE.Group();
      piv.position.set(localPx, 0, localPz);
      root.add(piv);

      const leaf = addBox(piv, 1.04, 2.24, 0.08, doorMat, -0.52, 1.12, 0);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), ctx.glassMat);
      win.position.set(0, 0.45, dir * 0.052);
      if (dir < 0) win.rotation.y = Math.PI;
      leaf.add(win);
      addBox(leaf, 0.06, 0.22, 0.09, ctx.darkMetalMat, -0.36, -0.05, dir * 0.05);

      const swingSign = sp.swingDir === "in" ? 1 : -1; // -1 = swings outward into corridor (+Z) from hinge at +0.52
      const stateAngle = (st) => {
        if (st === "broken") return swingSign * (sp.openAngle ?? 1.70);
        if (st === "open") return swingSign * (sp.openAngle ?? 1.50);
        if (st === "ajar") return swingSign * (sp.ajarAngle ?? 0.35);
        return 0;
      };
      const cosR = Math.cos(oriented ? rotY : 0);
      const sinR = Math.sin(oriented ? rotY : 0);
      const worldPivot = [cx + localPx * cosR + localPz * sinR, cy, cz - localPx * sinR + localPz * cosR];

      const update = (t, crowd = null) => {
        let ang = stateAngle(sp.state);
        if (sp.openAnim) {
          const a = sp.openAnim;
          const ok = easeInOut((t - a.openStart) / Math.max(0.01, a.openDur ?? 0.8));
          const ck = a.closeStart != null ? easeInOut((t - a.closeStart) / Math.max(0.01, a.closeDur ?? 0.8)) : 0;
          const b0 = a.baseAngle ?? ang;
          const o0 = a.openAngle != null ? (!a.signed && a.openAngle >= 0 ? swingSign * a.openAngle : a.openAngle) : swingSign * 1.55;
          const r0 = a.restAngle != null ? (!a.signed && a.restAngle >= 0 ? swingSign * a.restAngle : a.restAngle) : b0;
          ang = b0 + ok * (o0 - b0) + ck * (r0 - o0);
        }
        const sw = sp.swing && typeof sp.swing === "object" ? sp.swing : null;
        if (sw) {
          if (sw.rattle && t >= sw.rattle[0] && t < sw.rattle[1]) {
            ang = Math.sin(t * 28) * 0.015;
          } else if (sw.openAt != null && t >= sw.openAt) {
            const openAge = t - sw.openAt;
            const swing = Math.min(1, openAge / 0.55);
            const easeOut = 1 - Math.pow(1 - swing, 3);
            const rebound = openAge > 0.55 && openAge < 1.5
              ? Math.sin((openAge - 0.55) * 16) * Math.exp(-(openAge - 0.55) * 4.5) * 0.14
              : 0;
            const slamAge = sw.slamAt != null ? t - sw.slamAt : -1;
            const slamJolt = slamAge >= 0 && slamAge < 0.7
              ? Math.sin(slamAge * 24) * Math.exp(-slamAge * 6.5) * 0.11
              : 0;
            ang = -(easeOut * 1.80 + rebound - slamJolt);
          }
        }
        if (crowd) {
          if (crowd.broken) ang = -(1 - Math.pow(1 - Math.min(1, crowd.openAge / 0.45), 3)) * 1.7;
          else ang -= (crowd.bow + crowd.rattle);
        }
        piv.rotation.y = ang;
        ctx.colliders.setDoor(sp.id || "cell_door", worldPivot, 1.04, 2.24, 0.10, (oriented ? rotY : 0) + ang, -1);
      };
      return { group: piv, root, update };
    }

    const g = new THREE.Group();
    g.position.set(cx, cy, cz);
    if (oriented) g.rotation.y = rotY;
    addBox(g, 1.04, 2.24, 0.07, doorMat, 0, 1.12, 0);
    addBox(g, 0.34, 0.34, 0.09, ctx.darkMetalMat, 0, 1.56, dir * 0.02);
    if (sp.openHatch) {
      addBox(g, 0.25, 0.25, 0.06, ctx.darkInteriorMat, 0, 1.56, dir * 0.05, { cast: false, receive: false });
    } else {
      const hg = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), ctx.glassMat);
      hg.position.set(0, 1.56, dir * 0.076);
      if (dir < 0) hg.rotation.y = Math.PI;
      g.add(hg);
    }
    addBox(g, 0.06, 0.22, 0.09, ctx.darkMetalMat, 0.34, 1.05, dir * 0.04);
    addBox(g, 0.14, 0.10, 0.03, ctx.darkMetalMat, -0.68, 1.72, dir * 0.01, { cast: false });
    ctx.scene.add(g);
    return { group: g };
  },

  window_frame(ctx, sp) {
    const WALL_ROTY = { back: 0, front: Math.PI, left: Math.PI * 0.5, right: -Math.PI * 0.5 };
    const w = sp.width ?? 1.6;
    const h = sp.height ?? 1.25;
    const d = sp.depth ?? 0.24;
    const rotY = sp.rotY ?? WALL_ROTY[sp.wall] ?? 0;
    const [wx, wy, wz] = sp.pos || [0, 1.625, 0];

    const g = new THREE.Group();
    g.position.set(wx, wy, wz);
    g.rotation.y = rotY;
    ctx.scene.add(g);

    const frameMat = sp.color != null ? ctx.toonMat({ color: hexOrNum(sp.color, 0x3b484c) }) : ctx.darkMetalMat;
    addBox(g, w + 0.12, 0.07, d + 0.06, frameMat, 0, -h * 0.5 + 0.035, 0); // sill
    addBox(g, w + 0.08, 0.06, d + 0.02, frameMat, 0, h * 0.5 - 0.03, 0);  // head
    addBox(g, 0.06, h - 0.06, d + 0.02, frameMat, -w * 0.5 + 0.03, 0, 0);
    addBox(g, 0.06, h - 0.06, d + 0.02, frameMat, w * 0.5 - 0.03, 0, 0);
    const mullions = sp.mullions ?? (w >= 1.4 ? 1 : 0);
    for (let i = 1; i <= mullions; i++) {
      const mx = -w * 0.5 + (w * i) / (mullions + 1);
      addBox(g, 0.045, h - 0.10, d * 0.5, frameMat, mx, 0, 0);
    }
    if (sp.glass !== false) {
      const paneMat = sp.clear !== false ? ctx.clearGlassMat : ctx.glassMat;
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(0.2, w - 0.10), Math.max(0.2, h - 0.10)), paneMat);
      pane.userData.excludeFromOutline = true;
      pane.renderOrder = 16;
      g.add(pane);
    }
    return { group: g };
  },

  hatch_claw(ctx, sp) {
    const g = new THREE.Group();
    g.position.set(...sp.pos);
    const zSkin = ctx.toonMat({ color: 0x8a9e84, emissive: 0x8a9e84, emissiveIntensity: 0.2 });
    const makeArm = (ox) => {
      const arm = new THREE.Group();
      arm.position.set(ox, 0, 0);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.025, 0.20, 8), ctx.inkMat);
      upper.rotation.x = Math.PI / 2;
      upper.position.z = 0.10;
      upper.castShadow = true;
      arm.add(upper);

      const wrist = new THREE.Group();
      wrist.position.z = 0.20;
      const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.16, 8), ctx.inkMat);
      fore.rotation.x = Math.PI / 2;
      fore.position.z = 0.08;
      fore.castShadow = true;
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), zSkin);
      palm.position.z = 0.16;
      palm.castShadow = true;
      wrist.add(fore, palm);
      for (let f = -1; f <= 1; f++) {
        const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.007, 0.075, 6), zSkin);
        finger.rotation.x = Math.PI / 2 + 0.42;
        finger.position.set(f * 0.018, 0.01, 0.21);
        wrist.add(finger);
      }
      arm.add(wrist);
      g.add(arm);
      return { arm, wrist };
    };

    const armA = makeArm(-0.065);
    const armB = makeArm(0.065);
    let head = null;
    if (sp.withHead) {
      head = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 14, 12),
        ctx.toonMat({ color: 0x6f846b, emissive: 0x3b4938, emissiveIntensity: 0.2 })
      );
      head.position.set(0, 0.02, -0.04);
      g.add(head);
    }
    ctx.scene.add(g);

    const speed = sp.speed ?? 6.8;
    const phase = sp.phase ?? 0;
    const baseZ = sp.pos[2];
    const baseY = sp.pos[1];

    const update = (t) => {
      const alive = sp.killAt == null || t < sp.killAt;
      if (alive) {
        const w1 = Math.sin(t * speed + phase);
        const w2 = Math.cos(t * (speed * 1.15) + phase);
        armA.arm.rotation.x = w1 * 0.24;
        armA.arm.rotation.y = w2 * 0.18;
        armA.wrist.rotation.x = 0.28 + w2 * 0.30;
        armB.arm.rotation.x = -w1 * 0.24;
        armB.arm.rotation.y = -w2 * 0.18;
        armB.wrist.rotation.x = 0.28 - w2 * 0.30;
        g.position.set(sp.pos[0], baseY, baseZ);
        if (head) {
          head.position.z = -0.03 + Math.max(0, w1) * 0.06;
          head.rotation.y = w2 * 0.22;
        }
      } else {
        const dropAge = t - sp.killAt;
        const flop = THREE.MathUtils.clamp(dropAge / 0.35, 0, 1);
        const slip = THREE.MathUtils.clamp((dropAge - 0.70) / 0.50, 0, 1);
        armA.arm.rotation.x = 0.65 * flop;
        armA.wrist.rotation.x = 0.85 * flop;
        armB.arm.rotation.x = 0.72 * flop;
        armB.wrist.rotation.x = 0.80 * flop;
        g.position.set(sp.pos[0], baseY - flop * 0.08 - slip * 0.20, baseZ - slip * 0.38);
        if (head) head.position.z = -0.03 - flop * 0.25;
      }
    };

    return { group: g, topY: h, update };
  },

  corkboard(ctx, sp) {
    const g = new THREE.Group();
    g.position.set(...sp.pos);
    if (sp.rotY) g.rotation.y = sp.rotY;
    // Non-overlapping depth layers (25 mm proud cork face, 1 mm rear gap — zero Z-fighting)
    addBox(g, 0.04, 1.04, 1.43, ctx.toonMat({ color: 0x5c4632 }), 0.005, 0, 0);
    addBox(g, 0.024, 0.96, 1.35, ctx.toonMat({ map: makeCorkboardTexture() }), -0.028, 0, 0);
    addBox(g, 0.14, 0.18, 0.32, new THREE.MeshBasicMaterial({ color: 0xd94832 }), -0.01, 0.86, 0, { cast: false });
    ctx.scene.add(g);
    return { group: g };
  },

  wall_clock(ctx, sp) {
    const g = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 20), ctx.darkMetalMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(...sp.pos);
    rim.castShadow = true;
    const face = new THREE.Mesh(
      new THREE.CircleGeometry(0.21, 20),
      new THREE.MeshBasicMaterial({ map: makeClockFaceTexture() })
    );
    face.position.set(sp.pos[0], sp.pos[1], sp.pos[2] + 0.04);
    g.add(rim, face);
    ctx.scene.add(g);
    return { group: g };
  },

  cctv_dome(ctx, sp) {
    const cctv = new THREE.Group();
    cctv.position.set(...sp.pos);
    addBox(cctv, 0.14, 0.14, 0.24, ctx.darkMetalMat, 0, 0.06, 0);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), ctx.toonMat({ color: 0x1b2024 }));
    dome.position.y = -0.04;
    cctv.add(dome);
    ctx.scene.add(cctv);
    return { group: cctv };
  },

  // a plain chair (everyday acting: `sit_chair`, `sit_chair_down`, `sit_chair_up` sit on its seat — seatH 0.42 fits rig D).
  // `yaw` (rad) turns it; the backrest is on its -z side, so an actor facing +z with the same yaw sits on it.
  chair(ctx, sp) {
    const [cx, cy, cz] = sp.pos;
    const seatH = sp.seatH ?? 0.42;
    const w = sp.width ?? 0.46;
    const d = sp.depth ?? 0.44;
    const g = new THREE.Group();
    g.position.set(cx, cy, cz);
    g.rotation.y = sp.yaw ?? 0;
    ctx.scene.add(g);
    const wood = ctx.toonMat({ color: hexOrNum(sp.color, 0x8a6a4a) });
    addBox(g, w, 0.04, d, wood, 0, seatH - 0.02, 0);
    addBox(g, w, 0.34, 0.035, wood, 0, seatH + 0.25, -d * 0.5 + 0.02);
    for (const lx of [-w * 0.42, w * 0.42]) {
      for (const lz of [-d * 0.42, d * 0.42]) addBox(g, 0.035, seatH - 0.04, 0.035, wood, lx, (seatH - 0.04) * 0.5, lz);
      addBox(g, 0.035, 0.36, 0.035, wood, lx, seatH + 0.16, -d * 0.5 + 0.02);
    }
    if (sp.id) ctx.colliders.setBox(sp.id, [cx, cy + seatH * 0.5, cz], [w, seatH, d], "surface");
    return { group: g, topY: seatH };
  },

  // a drink can standing on the floor (or a table: pos y); with `hideAt` it is the one somebody picks up (clip
  // `pick_floor` + `prop: "can:R"` from the grab on — the same can, from the floor into the hand)
  can(ctx, sp) {
    const [cx, cy, cz] = sp.pos;
    const g = makeCan(sp.color);
    g.position.set(cx, cy + 0.07, cz);
    g.rotation.y = sp.yaw ?? 0;
    ctx.scene.add(g);
    return { group: g };
  },

  trash_bin(ctx, sp) {
    const bin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.20, 0.16, 0.56, 14),
      ctx.toonMat({ color: hexOrNum(sp.color, 0x627074) })
    );
    bin.position.set(sp.pos[0], 0.28, sp.pos[2]);
    bin.castShadow = true;
    bin.receiveShadow = true;
    ctx.scene.add(bin);
    if (sp.id) ctx.colliders.setBox(sp.id, [sp.pos[0], 0.28, sp.pos[2]], [0.40, 0.56, 0.40], "solid");
    return { mesh: bin };
  },

  wet_puddle(ctx, sp) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(sp.size[0], sp.size[1]),
      new THREE.MeshBasicMaterial({ map: makeWetPuddleTexture(), transparent: true, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(...sp.pos);
    ctx.scene.add(m);
    ctx.excludeFromOutline.push(m);
    return { mesh: m };
  },

  rubber_mat(ctx, sp) {
    const m = addBox(ctx.scene, sp.size[0], 0.018, sp.size[1], ctx.toonMat({ color: 0x262d30 }), sp.pos[0], 0.009, sp.pos[2], { cast: false, receive: true });
    return { mesh: m };
  },

  fluorescent_strip(ctx, sp) {
    const mat = sp.off
      ? ctx.toonMat({ color: sp.color ?? 0x2c3337 })
      : new THREE.MeshBasicMaterial({ color: sp.color ?? 0xeaf6f4 });
    const m = addBox(ctx.scene, sp.size?.[0] ?? 1.45, 0.07, sp.size?.[1] ?? 0.34, mat, sp.pos[0], sp.pos[1], sp.pos[2], { cast: false });
    return { mesh: m };
  },

  // generic glowing lamp / far light: { pos, r, color, power } — power > 1 blooms in the cine look
  glow_orb(ctx, sp) {
    const col = new THREE.Color(sp.color ?? "#ffb46a").multiplyScalar(sp.power ?? 1);
    const m = new THREE.Mesh(new THREE.SphereGeometry(sp.r ?? 0.12, 16, 12), new THREE.MeshBasicMaterial({ color: col, fog: sp.fog ?? false }));
    m.position.set(...sp.pos);
    ctx.scene.add(m);
    return { mesh: m };
  },

  corridor_lamp(ctx, sp) {
    const mat = sp.off
      ? ctx.toonMat({ color: sp.color ?? 0x252c30 })
      : new THREE.MeshBasicMaterial({ color: sp.color ?? 0x9cf4ec });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 14), mat);
    m.position.set(...sp.pos);
    ctx.scene.add(m);
    return { mesh: m };
  },

  fire_alarm(ctx, sp) {
    const m = addBox(ctx.scene, 0.12, 0.22, 0.16, ctx.toonMat({ color: 0xc22c24 }), sp.pos[0], sp.pos[1], sp.pos[2]);
    return { mesh: m };
  },

  conduit_pipe(ctx, sp) {
    const m = addBox(ctx.scene, sp.size[0], sp.size[1], sp.size[2], ctx.toonMat({ color: 0x526166 }), sp.pos[0], sp.pos[1], sp.pos[2], { cast: false });
    return { mesh: m };
  },

  /**
   * Animated wall of control-room / security monitors (`screen_wall`).
   * Supports an optional large central `main` display + flanking CCTV/telemetry panels,
   * or a uniform grid of monitors (`cols` x `rows`), each backed by a deterministic CanvasTexture.
   */
  screen_wall(ctx, sp) {
    const g = new THREE.Group();
    g.position.set(...(sp.pos || [0, 1.5, 0]));
    if (sp.rotY) g.rotation.y = sp.rotY;
    ctx.scene.add(g);

    const W = sp.width ?? 4.6;
    const H = sp.height ?? 1.9;
    const cols = sp.cols ?? 5;
    const rows = sp.rows ?? 3;
    const gap = 0.06;
    const cellW = (W - gap * (cols - 1)) / cols;
    const cellH = (H - gap * (rows - 1)) / rows;
    const surfaces = [];

    // Mounting rack bar behind panels (clear of wall at z=0, panels sit +0.02..+0.07)
    addBox(g, W + 0.1, 0.08, 0.025, ctx.darkMetalMat, 0, H * 0.22, 0.015, { cast: false });
    addBox(g, W + 0.1, 0.08, 0.025, ctx.darkMetalMat, 0, -H * 0.22, 0.015, { cast: false });

    const addMonitor = (cx, cy, mw, mh, scrSpec, resW = 384, resH = 256) => {
      // Bezel housing (+0.03..+0.07)
      addBox(g, mw, mh, 0.04, ctx.darkMetalMat, cx, cy, 0.05, { cast: false });
      const surf = createScreenSurface(scrSpec, { w: resW, h: resH, frameChrome: false, boost: 1.05 });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(mw - 0.05, mh - 0.05), surf.material);
      plane.position.set(cx, cy, 0.082); // 12 mm proud of housing front (+0.070) — zero Z-fighting
      g.add(plane);
      ctx.excludeFromOutline?.push(plane);
      surfaces.push(surf);
    };

    const occupied = new Set();
    const screens = Array.isArray(sp.screens) ? sp.screens : [];
    let sIdx = 0;

    // Optional large central map/overview monitor (`main`) spanning center cells
    if (sp.main || (cols >= 4 && rows >= 2 && sp.main !== false)) {
      const spanC = sp.mainSpan?.[0] ?? Math.min(2, cols - 2);
      const spanR = sp.mainSpan?.[1] ?? Math.min(2, rows);
      const c0 = Math.floor((cols - spanC) * 0.5);
      const r0 = Math.floor((rows - spanR) * 0.5);
      let sx = 0, sy = 0;
      for (let r = r0; r < r0 + spanR; r++) {
        for (let c = c0; c < c0 + spanC; c++) {
          occupied.add(`${r},${c}`);
          sx += -W * 0.5 + cellW * 0.5 + c * (cellW + gap);
          sy += H * 0.5 - cellH * 0.5 - r * (cellH + gap);
        }
      }
      const n = spanC * spanR;
      const mw = spanC * cellW + (spanC - 1) * gap;
      const mh = spanR * cellH + (spanR - 1) * gap;
      const mainSpec = sp.main || {
        mode: "route",
        title: "SECTOR DISPATCH",
        dots: [
          { label: "U-1", path: [[0.2, 0.3], [0.75, 0.35]], color: "blue" },
          { label: "U-4", path: [[0.7, 0.75], [0.3, 0.7]], color: "blue" },
        ],
      };
      addMonitor(sx / n, sy / n, mw, mh, mainSpec, 640, 400);
    }

    const defaultFeedSpec = (idx) => {
      if (idx % 4 === 0) return { mode: "terminal", title: `SYS-${idx + 1}`, lines: ["FEED ACTIVE", "LINK: 98%"] };
      return {
        mode: "cctv_grid",
        title: `CAM-${String(idx + 1).padStart(2, "0")}`,
        cols: 1,
        feeds: [{ id: `C-${idx + 1}`, label: ["GATE", "STREET", "BRIDGE", "DOCK", "YARD", "CORRIDOR"][idx % 6], status: "ok", offAt: sp.camOffAt?.[idx] ?? null }],
      };
    };

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (occupied.has(`${r},${c}`)) continue;
        const cx = -W * 0.5 + cellW * 0.5 + c * (cellW + gap);
        const cy = H * 0.5 - cellH * 0.5 - r * (cellH + gap);
        const spec = screens[sIdx] || defaultFeedSpec(sIdx);
        sIdx++;
        addMonitor(cx, cy, cellW, cellH, spec, 320, 220);
      }
    }

    if (sp.glow !== false && !ctx.film?.unpowered) {
      const pl = new THREE.PointLight(hexOrNum(sp.glowColor, 0x6ec6e8), sp.glowIntensity ?? 0.9, sp.glowDist ?? 5.5, 1.5);
      pl.position.set(0, 0, 0.55);
      g.add(pl);
    }

    return { group: g, update: (t) => { for (const s of surfaces) s.update(t); } };
  },

  /**
   * Standalone animated 3D display (`display_screen`) — wall TV, standing kiosk, or briefing screen.
   */
  display_screen(ctx, sp) {
    const g = new THREE.Group();
    g.position.set(...(sp.pos || [0, 1.5, 0]));
    if (sp.rotY) g.rotation.y = sp.rotY;
    ctx.scene.add(g);

    const w = sp.size?.[0] ?? 1.2;
    const h = sp.size?.[1] ?? 0.72;
    const body = new THREE.Group();
    if (sp.tiltX) body.rotation.x = sp.tiltX;
    g.add(body);

    addBox(body, w + 0.06, h + 0.06, 0.04, ctx.darkMetalMat, 0, 0, 0, { cast: false });
    const resW = Math.round(512 * Math.max(1, w / Math.max(0.4, h)));
    const surf = createScreenSurface(sp.show || sp.screen || { mode: "terminal", title: "DISPLAY" }, {
      w: Math.min(1024, resW),
      h: 512,
      frameChrome: false,
      boost: sp.boost ?? 1.05,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), surf.material);
    plane.position.set(0, 0, 0.032); // 12 mm proud of housing front (+0.020)
    body.add(plane);
    ctx.excludeFromOutline?.push(plane);

    if (sp.stand === "desk") {
      addBox(g, 0.10, h * 0.45, 0.06, ctx.darkMetalMat, 0, -h * 0.5 - 0.12, -0.02, { cast: false });
      addBox(g, 0.34, 0.03, 0.24, ctx.darkMetalMat, 0, -h * 0.5 - 0.34, 0, { cast: false });
    } else if (sp.stand === "floor") {
      const legH = Math.max(0.4, (sp.pos?.[1] ?? 1.5) - h * 0.5);
      addBox(g, 0.12, legH, 0.12, ctx.darkMetalMat, 0, -h * 0.5 - legH * 0.5, -0.02, { cast: true });
      addBox(g, 0.55, 0.04, 0.42, ctx.darkMetalMat, 0, -h * 0.5 - legH + 0.02, 0, { cast: false });
    }

    return { group: g, update: (t) => surf.update(t) };
  },

  stairs(ctx, sp) {
    const from = sp.from ? [...sp.from] : [...(sp.pos || [0, 0, 0])];
    const [fx, fy, fz] = from;
    let ux = 0, uz = -1, totalRun, totalRise;
    if (sp.to) {
      const dx = sp.to[0] - fx, dz = sp.to[2] - fz;
      const d = Math.hypot(dx, dz) || 1;
      ux = dx / d; uz = dz / d;
      totalRun = sp.run ?? d;
      totalRise = sp.rise ?? (sp.to[1] - fy);
    } else {
      if (typeof sp.dir === "number") { ux = Math.sin(sp.dir); uz = Math.cos(sp.dir); }
      else if (Array.isArray(sp.dir)) {
        const dx = sp.dir[0] ?? 0, dz = sp.dir.length >= 3 ? sp.dir[2] : (sp.dir[1] ?? -1);
        const d = Math.hypot(dx, dz) || 1;
        ux = dx / d; uz = dz / d;
      } else if (sp.rotY != null) {
        ux = Math.sin(sp.rotY); uz = Math.cos(sp.rotY);
      }
      const steps0 = sp.steps ?? 12;
      totalRun = sp.run ?? steps0 * (sp.stepRun ?? 0.28);
      totalRise = sp.rise ?? steps0 * (sp.stepRise ?? 0.18);
    }
    const steps = Math.max(1, sp.steps ?? Math.round(Math.abs(totalRise) / (sp.stepRise ?? 0.18)));
    const stepRun = totalRun / steps;
    const stepRise = totalRise / steps;
    const width = sp.width ?? 1.4;
    const yaw = Math.atan2(ux, uz);

    const g = new THREE.Group();
    g.position.set(fx, fy, fz);
    g.rotation.y = yaw;
    ctx.scene.add(g);

    const treadMat = ctx.toonMat({ color: sp.treadColor ?? (sp.style === "steel" ? 0x5c6870 : 0x767c80) });
    const riserMat = ctx.toonMat({ color: sp.riserColor ?? 0x4b5358 });
    const railMat = ctx.darkMetalMat;

    for (let k = 0; k < steps; k++) {
      const syTop = (k + 1) * stepRise;
      const sz = (k + 0.5) * stepRun;
      addBox(g, width, 0.055, stepRun + 0.025, treadMat, 0, syTop - 0.0275, sz, { receive: true });
      addBox(g, width, 0.014, 0.024, railMat, 0, syTop - 0.004, k * stepRun + 0.012, { cast: false });
      if (!sp.openRisers) {
        addBox(g, width - 0.04, Math.abs(stepRise), 0.03, riserMat, 0, k * stepRise + stepRise * 0.5, k * stepRun + 0.015, { receive: true });
      }
    }

    // Stringer beams & handrails along both sides
    const spanLen = Math.hypot(totalRun, totalRise);
    const pitch = -Math.atan2(totalRise, totalRun);
    for (const side of [-1, 1]) {
      const sx = side * (width * 0.5 - 0.03);
      const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, spanLen), railMat);
      stringer.position.set(sx, totalRise * 0.5 - 0.06, totalRun * 0.5);
      stringer.rotation.x = pitch;
      stringer.castShadow = true;
      stringer.receiveShadow = true;
      g.add(stringer);
      if (sp.rails !== false) {
        for (const pFrac of [0.04, 0.5, 0.96]) {
          addBox(g, 0.04, 0.92, 0.04, railMat, sx, pFrac * totalRise + 0.46, pFrac * totalRun);
        }
        const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, spanLen + 0.08), railMat);
        handrail.position.set(sx, totalRise * 0.5 + 0.92, totalRun * 0.5);
        handrail.rotation.x = pitch;
        handrail.castShadow = true;
        g.add(handrail);
      }
    }

    ctx.colliders.setStairs(sp.id || "stairs", {
      from: [fx, fy, fz],
      dir: [ux, uz],
      run: totalRun,
      rise: totalRise,
      steps,
      width,
      stepRun,
      stepRise,
    });
    return { group: g };
  },

  stair_flight(ctx, sp) {
    return PREFAB_BUILDERS.stairs(ctx, sp);
  },

  ladder(ctx, sp) {
    const WALL_ROTY = { back: 0, front: Math.PI, left: Math.PI * 0.5, right: -Math.PI * 0.5 };
    const at = sp.at ? [...sp.at] : [...(sp.pos || [0, 0, 0])];
    const base = sp.base ?? at[1] ?? 0;
    const top = sp.top ?? (base + (sp.height ?? 3.2));
    const gap = sp.gap ?? 0.30;
    const width = sp.width ?? 0.48;
    const rotY = sp.rotY ?? WALL_ROTY[sp.wall] ?? 0;
    const H = Math.max(0.6, top - base);

    const g = new THREE.Group();
    g.position.set(at[0], base, at[2]);
    g.rotation.y = rotY;
    ctx.scene.add(g);

    const railMat = ctx.toonMat({ color: sp.color ?? 0xd8a82e });
    const rungMat = ctx.toonMat({ color: 0x2c3438 });
    const extraTop = sp.topLoop === false ? 0 : 0.92;
    const railH = H + extraTop;

    addBox(g, 0.036, railH, 0.046, railMat, -width * 0.5, railH * 0.5, 0);
    addBox(g, 0.036, railH, 0.046, railMat, width * 0.5, railH * 0.5, 0);
    if (extraTop > 0) {
      addBox(g, width + 0.04, 0.036, 0.046, railMat, 0, railH, 0);
    }
    const count = Math.max(2, Math.floor((H - 0.08) / gap));
    const rungGeo = new THREE.CylinderGeometry(0.016, 0.016, width, 8);
    rungGeo.rotateZ(Math.PI * 0.5);
    for (let i = 0; i < count; i++) {
      const y = (i + 0.85) * gap;
      if (y > H + 0.05) break;
      const rung = new THREE.Mesh(rungGeo, rungMat);
      rung.position.set(0, y, 0);
      rung.castShadow = true;
      g.add(rung);
    }
    if (sp.standoff !== false) {
      const bCount = Math.max(2, Math.round(H / 1.2) + 1);
      for (let i = 0; i < bCount; i++) {
        const y = Math.min(H - 0.15, 0.25 + (i / Math.max(1, bCount - 1)) * (H - 0.45));
        addBox(g, 0.03, 0.03, 0.18, railMat, -width * 0.5, y, -0.09);
        addBox(g, 0.03, 0.03, 0.18, railMat, width * 0.5, y, -0.09);
      }
    }

    ctx.colliders.setLadder(sp.id || "ladder", {
      at: [at[0], base, at[2]],
      base,
      top,
      gap,
      width,
      fx: Math.sin(rotY),
      fz: Math.cos(rotY),
    });
    return { group: g };
  },

  rope(ctx, sp) {
    const at = sp.at ? [...sp.at] : [...(sp.pos || [0, 0, 0])];
    const base = sp.base ?? at[1] ?? 0;
    const top = sp.top ?? (base + (sp.height ?? 3.6));
    const H = Math.max(0.6, top - base);
    const radius = sp.radius ?? 0.022;

    const g = new THREE.Group();
    g.position.set(at[0], base, at[2]);
    ctx.scene.add(g);

    const ropeMat = ctx.toonMat({ color: sp.color ?? 0x9b8256 });
    const knotMat = ctx.toonMat({ color: 0x735e3b });
    const ropeGeo = new THREE.CylinderGeometry(radius, radius, H, 8);
    const ropeMesh = new THREE.Mesh(ropeGeo, ropeMat);
    ropeMesh.position.set(0, H * 0.5, 0);
    ropeMesh.castShadow = true;
    g.add(ropeMesh);

    // Knots every ~0.55 m + top anchor ring
    const knotCount = Math.floor(H / 0.55);
    const knotGeo = new THREE.SphereGeometry(radius * 1.45, 8, 6);
    for (let i = 1; i <= knotCount; i++) {
      const k = new THREE.Mesh(knotGeo, knotMat);
      k.position.set(0, i * 0.55, 0);
      k.castShadow = true;
      g.add(k);
    }
    if (sp.anchor !== false) {
      addBox(g, 0.14, 0.06, 0.14, ctx.darkMetalMat, 0, H + 0.02, 0.04);
    }
    return { group: g };
  },

  ramp(ctx, sp) {
    const from = sp.from ? [...sp.from] : [...(sp.pos || [0, 0, 0])];
    const [fx, fy, fz] = from;
    let ux = 0, uz = 1, totalRun = sp.run ?? 4.0, totalRise = sp.rise ?? 1.2;
    if (sp.to) {
      const dx = sp.to[0] - fx, dz = sp.to[2] - fz;
      const d = Math.hypot(dx, dz) || 1;
      ux = dx / d; uz = dz / d;
      totalRun = sp.run ?? d;
      totalRise = sp.rise ?? (sp.to[1] - fy);
    } else if (typeof sp.dir === "number") {
      ux = Math.sin(sp.dir); uz = Math.cos(sp.dir);
    } else if (Array.isArray(sp.dir)) {
      const dx = sp.dir[0] ?? 0, dz = sp.dir.length >= 3 ? sp.dir[2] : (sp.dir[1] ?? 1);
      const d = Math.hypot(dx, dz) || 1;
      ux = dx / d; uz = dz / d;
    } else if (sp.rotY != null) {
      ux = Math.sin(sp.rotY); uz = Math.cos(sp.rotY);
    }
    const width = sp.width ?? 1.6;
    const yaw = Math.atan2(ux, uz);
    const g = new THREE.Group();
    g.position.set(fx, fy, fz);
    g.rotation.y = yaw;
    ctx.scene.add(g);

    const deckMat = ctx.toonMat({ color: sp.color ?? 0x737980 });
    const sideMat = ctx.toonMat({ color: sp.sideColor ?? 0x52585e });
    const len = Math.hypot(totalRun, totalRise);
    const pitch = -Math.atan2(totalRise, totalRun);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, len), deckMat);
    slab.position.set(0, totalRise * 0.5 - 0.04, totalRun * 0.5);
    slab.rotation.x = pitch;
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);

    if (sp.curbs !== false) {
      for (const s of [-1, 1]) {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, len), sideMat);
        curb.position.set(s * (width * 0.5 - 0.03), totalRise * 0.5 + 0.02, totalRun * 0.5);
        curb.rotation.x = pitch;
        curb.castShadow = true;
        g.add(curb);
      }
    }
    // Support wedge/post at high end
    if (Math.abs(totalRise) > 0.15) {
      const hEnd = Math.max(0.1, Math.abs(totalRise));
      addBox(g, width - 0.06, hEnd, 0.16, sideMat, 0, Math.min(0, totalRise) + hEnd * 0.5, totalRise >= 0 ? totalRun - 0.08 : 0.08);
    }

    ctx.colliders.setSlope(sp.id || "ramp", {
      from: [fx, fy, fz],
      dir: [ux, uz],
      run: totalRun,
      rise: totalRise,
      width,
    });
    return { group: g };
  },

  slope(ctx, sp) {
    return PREFAB_BUILDERS.ramp(ctx, sp);
  },

  water(ctx, sp) {
    const pos = sp.pos || [0, 0, 0];
    const sx = sp.size?.[0] ?? sp.width ?? 8;
    const sz = sp.size?.[1] ?? sp.length ?? 8;
    const level = sp.level ?? sp.y ?? pos[1] ?? 0.4;
    const depth = sp.depth ?? 0.6;
    const bedY = level - depth;
    const flow = sp.flow || [0.06, 0.02];

    const g = new THREE.Group();
    g.position.set(pos[0], 0, pos[2]);
    ctx.scene.add(g);

    // Dark submerged bed floor underneath water (well separated below water plane)
    const bedMat = ctx.toonMat({ color: sp.bedColor ?? 0x2a3336 });
    const bed = addBox(g, sx, 0.06, sz, bedMat, 0, bedY - 0.03, 0, { cast: false, receive: true });
    bed.userData.receiveLight = true;

    if (sp.rim) {
      const rw = sp.rimWidth ?? 0.28;
      const rh = level - bedY + 0.16;
      const ry = bedY + rh * 0.5;
      const rimMat = ctx.toonMat({ color: sp.rimColor ?? 0x626b6e });
      addBox(g, sx + rw * 2, rh, rw, rimMat, 0, ry, -sz * 0.5 - rw * 0.5);
      addBox(g, sx + rw * 2, rh, rw, rimMat, 0, ry, sz * 0.5 + rw * 0.5);
      addBox(g, rw, rh, sz, rimMat, -sx * 0.5 - rw * 0.5, ry, 0);
      addBox(g, rw, rh, sz, rimMat, sx * 0.5 + rw * 0.5, ry, 0);
    }

    const useToonWater = sp.style === "toon" || sp.waveAmp != null || sp.sea != null;
    const sea = sp.sea || "chop";
    const waveAmp = sp.waveAmp ?? (useToonWater ? (SEA_STATES[sea]?.amp ?? 0.085) : 0);
    if (useToonWater) {
      const segX = Math.max(4, Math.min(96, Math.round(sx / (sp.gridStep ?? 1.5))));
      const segZ = Math.max(4, Math.min(96, Math.round(sz / (sp.gridStep ?? 1.5))));
      const geo = new THREE.PlaneGeometry(sx, sz, segX, segZ);
      geo.rotateX(-Math.PI * 0.5);
      waterAttrs(geo, { depth, foam: sp.foam ?? 0, flow: sp.waterFlow || null });
      const surfMat = waterMaterial({
        color: sp.color || "#4f8194",
        toonGrad: ctx.toonGrad,
        sky: sp.sky || "#cddde4",
        deepAt: sp.deepAt ?? 3.5,
        wind: sp.wind || [0.8, 0.6],
        streaks: sp.streaks ?? 1,
        sea,
        waveAmp,
      });
      const surf = new THREE.Mesh(geo, surfMat);
      surf.position.set(0, level, 0);
      surf.userData.excludeFromOutline = true;
      surf.userData.inkMask = true;
      ctx.excludeFromOutline.push(surf);
      g.add(surf);

      ctx.colliders.setWater(sp.id || "water", {
        center: [pos[0], level, pos[2]],
        size: [sx, sz],
        level,
        bedY,
        depth,
        flow: sp.waterFlow || null,
        sea,
        waveAmp,
      });

      return {
        group: g,
        update: (t) => setWaterTime([surfMat], t),
      };
    }

    // Procedural seek-safe ripple texture (DataTexture fallback when evaluated headless in Node)
    let tex;
    if (typeof document !== "undefined") {
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 256;
      const c2 = canvas.getContext("2d");
      c2.fillStyle = sp.surfaceCss || "rgba(44, 102, 114, 0.68)";
      c2.fillRect(0, 0, 256, 256);
      c2.strokeStyle = "rgba(186, 232, 240, 0.34)";
      c2.lineWidth = 2;
      for (let y = 12; y < 256; y += 28) {
        c2.beginPath();
        for (let x = 0; x <= 256; x += 16) {
          const yy = y + Math.sin((x / 256) * Math.PI * 4 + y) * 3.5;
          if (x === 0) c2.moveTo(x, yy);
          else c2.lineTo(x, yy);
        }
        c2.stroke();
      }
      tex = new THREE.CanvasTexture(canvas);
    } else {
      tex = new THREE.DataTexture(new Uint8Array([44, 102, 114, 180]), 1, 1);
      tex.needsUpdate = true;
    }
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(Math.max(1, sx / 2.4), Math.max(1, sz / 2.4));

    const surfMat = new THREE.MeshBasicMaterial({
      map: tex,
      color: sp.color ?? 0xffffff,
      transparent: true,
      opacity: sp.opacity ?? 0.74,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const surf = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), surfMat);
    surf.rotation.x = -Math.PI * 0.5;
    surf.position.set(0, level, 0);
    surf.userData.excludeFromOutline = true;
    surf.renderOrder = 14;
    g.add(surf);

    ctx.colliders.setWater(sp.id || "water", {
      center: [pos[0], level, pos[2]],
      size: [sx, sz],
      level,
      bedY,
      depth,
      flow: sp.waterFlow || null,
      sea: sp.sea || "calm",
      waveAmp: 0,
    });

    return {
      group: g,
      update: (t) => {
        tex.offset.set((t * flow[0]) % 1, (t * flow[1]) % 1);
      },
    };
  },

  water_surface(ctx, sp) {
    return PREFAB_BUILDERS.water(ctx, sp);
  },

  quay(ctx, sp) {
    const pos = sp.pos || [0, 0, 0];
    const [sx, sy, sz] = sp.size || [24, 2.6, 6];
    const topY = sp.topY ?? pos[1];
    const botY = sp.botY ?? (topY - sy);
    const h = Math.max(0.4, topY - botY);
    const side = sp.waterSide || "+z";
    const g = new THREE.Group();
    g.position.set(pos[0], 0, pos[2]);
    ctx.scene.add(g);

    const wallMat = ctx.toonMat({ color: sp.wallColor ?? 0x7b8085 });
    const deckMat = ctx.toonMat({ color: sp.color ?? 0x8e9397 });
    const kerbMat = ctx.toonMat({ color: sp.kerbColor ?? 0xb8bdc0 });
    const bolMat = ctx.toonMat({ color: sp.bollardColor ?? 0x2d3136 });

    // Concrete quay body + slightly inset deck top so kerb stands proud
    addBox(g, sx, h - 0.08, sz, wallMat, 0, botY + (h - 0.08) * 0.5, 0);
    addBox(g, sx, 0.08, sz, deckMat, 0, topY - 0.04, 0);

    const alongX = side === "+z" || side === "-z";
    const sgn = side === "+z" || side === "+x" ? 1 : -1;
    const edgeLen = alongX ? sx : sz;
    const edgeOffset = sgn * ((alongX ? sz : sx) * 0.5);
    const kerbW = 0.36;
    const kerbH = sp.kerb === false ? 0 : (sp.kerbH ?? 0.14);
    if (kerbH > 0) {
      if (alongX) addBox(g, sx, kerbH, kerbW, kerbMat, 0, topY + kerbH * 0.5, edgeOffset - sgn * kerbW * 0.5);
      else addBox(g, kerbW, kerbH, sz, kerbMat, edgeOffset - sgn * kerbW * 0.5, topY + kerbH * 0.5, 0);
    }

    const bollards = [];
    const step = sp.bollardEvery ?? 7.5;
    const nBol = Math.max(2, Math.floor((edgeLen - 1.6) / step) + 1);
    for (let i = 0; i < nBol; i++) {
      const u = nBol === 1 ? 0 : -edgeLen * 0.5 + 1.2 + (i / (nBol - 1)) * (edgeLen - 2.4);
      const lx = alongX ? u : edgeOffset - sgn * 0.65;
      const lz = alongX ? edgeOffset - sgn * 0.65 : u;
      if (sp.bollards !== false) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.42, 10), bolMat);
        post.position.set(lx, topY + 0.21, lz);
        post.castShadow = true;
        g.add(post);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.08, 10), bolMat);
        cap.position.set(lx, topY + 0.44, lz);
        g.add(cap);
      }
      bollards.push([pos[0] + lx, topY + 0.36, pos[2] + lz]);
    }

    const cid = sp.id || `quay_${Math.round(pos[0])}_${Math.round(pos[2])}`;
    ctx.colliders.setBox(cid, [pos[0], botY + h * 0.5, pos[2]], [sx, h, sz], "surface");
    const a = alongX ? [pos[0] - sx * 0.5, pos[2] + edgeOffset] : [pos[0] + edgeOffset, pos[2] - sz * 0.5];
    const b = alongX ? [pos[0] + sx * 0.5, pos[2] + edgeOffset] : [pos[0] + edgeOffset, pos[2] + sz * 0.5];
    const waterNormal = alongX ? [0, sgn] : [sgn, 0];
    ctx.colliders.setBerth(cid, {
      berthKind: "quay",
      topY,
      waterLvl: sp.waterLevel ?? sp.level ?? 0,
      edges: [{ a, b, yA: topY, yB: topY, waterNormal, lvl: sp.waterLevel ?? sp.level ?? 0 }],
      bollards,
    });
    return { group: g, topY, bollards };
  },

  pier(ctx, sp) {
    const pos = sp.pos || [0, 0, 0];
    const [sx, sy, sz] = sp.size || [3.6, 0.26, 12];
    const topY = sp.topY ?? pos[1];
    const botY = sp.waterBedY ?? (topY - 3.2);
    const yaw = sp.yaw ?? sp.rotY ?? 0;
    const g = new THREE.Group();
    g.position.set(pos[0], 0, pos[2]);
    g.rotation.y = yaw;
    ctx.scene.add(g);

    const deckMat = ctx.toonMat({ color: sp.color ?? 0x8b6a4b });
    const trimMat = ctx.toonMat({ color: sp.trimColor ?? 0x5c4734 });
    const pileMat = ctx.toonMat({ color: sp.pileColor ?? 0x3f3730 });
    const bolMat = ctx.toonMat({ color: sp.bollardColor ?? 0x2b2e33 });

    // Deck slab + side fascia stringers
    addBox(g, sx, sy, sz, deckMat, 0, topY - sy * 0.5, 0);
    for (const s of [-1, 1]) {
      addBox(g, 0.14, sy + 0.12, sz + 0.04, trimMat, s * (sx * 0.5 - 0.05), topY - sy * 0.5 - 0.02, 0);
    }
    // Support piles into water bed
    const nRows = Math.max(2, Math.round(sz / 3.8) + 1);
    const pileH = Math.max(0.6, topY - sy - botY);
    const bollards = [];
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const toWorld = (lx, ly, lz) => [pos[0] + lx * c + lz * s, ly, pos[2] - lx * s + lz * c];

    for (let i = 0; i < nRows; i++) {
      const lz = -sz * 0.5 + 0.65 + (i / Math.max(1, nRows - 1)) * (sz - 1.3);
      for (const side of [-1, 1]) {
        const lx = side * (sx * 0.5 - 0.24);
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, pileH, 8), pileMat);
        pile.position.set(lx, botY + pileH * 0.5, lz);
        pile.castShadow = true;
        g.add(pile);
        if (sp.bollards !== false && i % 2 === 0) {
          const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.34, 8), bolMat);
          bol.position.set(lx, topY + 0.17, lz);
          bol.castShadow = true;
          g.add(bol);
          bollards.push(toWorld(lx, topY + 0.30, lz));
        }
      }
    }

    const cid = sp.id || `pier_${Math.round(pos[0])}_${Math.round(pos[2])}`;
    const rw = Math.abs(c) * sx + Math.abs(s) * sz;
    const rd = Math.abs(s) * sx + Math.abs(c) * sz;
    ctx.colliders.setBox(cid, [pos[0], topY - sy * 0.5, pos[2]], [rw, sy + 0.4, rd], "surface");
    const pt2 = (lx, lz) => [pos[0] + lx * c + lz * s, pos[2] - lx * s + lz * c];
    const dir2 = (lx, lz) => [lx * c + lz * s, -lx * s + lz * c];
    const edges = [
      { a: pt2(sx * 0.5, -sz * 0.5), b: pt2(sx * 0.5, sz * 0.5), yA: topY, yB: topY, waterNormal: dir2(1, 0), lvl: sp.waterLevel ?? sp.level ?? 0 },
      { a: pt2(-sx * 0.5, sz * 0.5), b: pt2(-sx * 0.5, -sz * 0.5), yA: topY, yB: topY, waterNormal: dir2(-1, 0), lvl: sp.waterLevel ?? sp.level ?? 0 },
      { a: pt2(-sx * 0.5, sz * 0.5), b: pt2(sx * 0.5, sz * 0.5), yA: topY, yB: topY, waterNormal: dir2(0, 1), lvl: sp.waterLevel ?? sp.level ?? 0 },
    ];
    ctx.colliders.setBerth(cid, {
      berthKind: "pier",
      topY,
      waterLvl: sp.waterLevel ?? sp.level ?? 0,
      edges,
      bollards,
    });
    return { group: g, topY, bollards };
  },

  kit_item(ctx, sp) {
    if (!ctx.itemsApi || !ctx.itemKit) {
      throw new Error(`kit_item "${sp.id || sp.item}" requires itemKit in prefabCtx`);
    }
    const kit = sp.venueFit ? venueItemKit(ctx.itemKit,sp.venueFit.color) : ctx.itemKit;
    const item = ctx.itemsApi.makeItem(kit, sp.item, {
      params: sp.params || {},
      pose: sp.pose || {},
      lod: sp.lod ?? 0,
      toonGrad: ctx.toonGrad,
    });
    const pos = sp.pos || [0, 0, 0];
    const rotY = sp.rotY ?? (sp.yaw != null ? (sp.deg ? (sp.yaw * Math.PI) / 180 : sp.yaw) : 0);
    const scale = sp.scale ?? 1;
    const fitted = sp.venueFit ? fitVenueItem(item,sp) : null;
    const group = fitted?.group ?? item.group;
    group.position.set(...pos);
    if (rotY) group.rotation.y = rotY;
    if (scale !== 1) group.scale.setScalar(scale);
    ctx.scene.add(group);

    let scr = null;
    const scrSpec = sp.screen || sp.show || null;
    if (scrSpec) {
      scr = ctx.itemsApi.attachItemScreen(item, scrSpec, { excludeFromOutline: ctx.excludeFromOutline });
    }
    if (sp.light || sp.params?.on) {
      ctx.itemsApi.itemLight(item, { noInk: ctx.excludeFromOutline, ...(typeof sp.light === "object" ? sp.light : {}) });
    }

    const b = fitted?.bbox ?? item.result?.r?.bbox;
    const topY = b ? b.max[1] * scale : (sp.size?.[1] ?? 0.75);
    if (sp.collider !== false && b) {
      const sx = (b.max[0] - b.min[0]) * scale;
      const sy = (b.max[1] - b.min[1]) * scale;
      const sz = (b.max[2] - b.min[2]) * scale;
      const lx = (b.min[0] + b.max[0]) * 0.5 * scale;
      const ly = (b.min[1] + b.max[1]) * 0.5 * scale;
      const lz = (b.min[2] + b.max[2]) * 0.5 * scale;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const wx = pos[0] + lx * cosR + lz * sinR;
      const wy = pos[1] + ly;
      const wz = pos[2] - lx * sinR + lz * cosR;
      const variant = sp.params?.variant || "";
      const defaultKind = (sp.item === "furniture" && /^(table|desk|chair|office_chair|sofa|bed)$/.test(variant))
        || (sp.item === "barrier" && variant === "pallet")
        ? "surface"
        : "solid";
      const colKind = typeof sp.collider === "string" ? sp.collider : defaultKind;
      const cid = sp.id || `kit_${sp.item}`;
      if (sx > 0.02 && sy > 0.02 && sz > 0.02) {
        if (colKind === "surface") {
          const rw = Math.abs(cosR) * sx + Math.abs(sinR) * sz;
          const rd = Math.abs(sinR) * sx + Math.abs(cosR) * sz;
          ctx.colliders.setBox(cid, [wx, wy, wz], [rw, sy, rd], "surface");
        } else if (Math.abs(rotY) > 0.01) {
          ctx.colliders.setObb(cid, [wx, wy, wz], [sx * 0.5, sy * 0.5, sz * 0.5], rotY);
        } else {
          ctx.colliders.setBox(cid, [wx, wy, wz], [sx, sy, sz], "solid");
        }
      }
    }

    const update = (sp.joints || scr)
      ? (t) => {
          if (sp.joints) ctx.itemsApi.evalItemJoints(item, sp.joints, t);
          if (scr) scr.update(t);
        }
      : undefined;

    return { group, item, topY, update };
  },

  /** Instanced grass tufts / field for stages without world.city — sways in wind & helicopter downwash (`setDownwash(list)`). */
  grass_patch(ctx, sp) {
    const pos = sp.pos || [0, 0, 0];
    const w = Array.isArray(sp.size) ? (sp.size[0] ?? 12) : (sp.w ?? 12);
    const d = Array.isArray(sp.size) ? (sp.size[1] ?? sp.size[2] ?? w) : (sp.d ?? 12);
    const h = sp.height ?? 0.42;
    const count = Math.max(40, Math.min(2400, Math.round(sp.count ?? Math.min(1400, w * d * 12))));
    const baseCol = hexOrNum(sp.color ?? sp.grass, 0x4f7c3a);
    const tipCol = hexOrNum(sp.tipColor, 0x85b04b);
    const wind = sp.wind || [0.45, 0.12];
    const seed = sp.seed ?? 137;

    // 4-segment tapered crossed twin-blade cluster so blades catch light & bend smoothly without flat ribbons
    const segs = 4;
    const bw = 0.055;
    const posArr = [], normArr = [], tipArr = [], idxArr = [];
    for (const ang of [0, Math.PI * 0.52]) {
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const baseV = posArr.length / 3;
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const hw = bw * (1 - u * 0.88);
        const y = u * h;
        posArr.push(-hw * ca, y, -hw * sa, hw * ca, y, hw * sa);
        normArr.push(-sa, 0.25, ca, -sa, 0.25, ca);
        tipArr.push(u, u);
      }
      for (let i = 0; i < segs; i++) {
        const a0 = baseV + i * 2, b0 = a0 + 1, a1 = a0 + 2, b1 = a0 + 3;
        idxArr.push(a0, b0, a1, b0, b1, a1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(posArr, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(normArr, 3));
    geo.setAttribute("aTip", new THREE.Float32BufferAttribute(tipArr, 1));
    geo.setIndex(idxArr);

    const U = {
      uTime: { value: 0 },
      uWind: { value: new THREE.Vector2(wind[0], wind[1]) },
      uBaseCol: { value: new THREE.Color(baseCol) },
      uTipCol: { value: new THREE.Color(tipCol) },
      uDownwashCount: { value: 0 },
      uDownwash: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
    };

    const mat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      gradientMap: ctx.toonGrad,
      side: THREE.DoubleSide,
    });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", `#include <common>
          attribute float aTip;
          varying float vTip;
          uniform float uTime;
          uniform vec2 uWind;
          uniform int uDownwashCount;
          uniform vec4 uDownwash[4];`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vTip = aTip;
          vec4 dwRoot = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          vec2 xz = dwRoot.xz;
          float gust = sin(uTime * 1.8 + xz.x * 0.45 + xz.y * 0.28) * 0.65 + sin(uTime * 3.3 + xz.x * 1.15 - xz.y * 0.7) * 0.35;
          transformed.xz += uWind * (0.08 + 0.08 * gust) * aTip * aTip;
          for (int dw_i = 0; dw_i < 4; dw_i++) {
            if (dw_i >= uDownwashCount) break;
            vec4 dw = uDownwash[dw_i];
            vec2 dvec = xz - dw.xy;
            float dlen = length(dvec);
            float fall = 1.0 - smoothstep(0.5, dw.z, dlen);
            if (fall > 0.001) {
              vec2 rdir = dlen > 0.05 ? (dvec / dlen) : normalize(vec2(sin(xz.x * 3.1), cos(xz.y * 3.1)) + vec2(0.01));
              float flutter = sin(uTime * 19.0 + dlen * 2.4 + xz.x * 2.1) * 0.35 + sin(uTime * 31.0 - dlen * 4.1) * 0.2;
              float blow = dw.w * fall * (0.72 + 0.38 * flutter);
              transformed.xz += rdir * blow * 0.42 * aTip * aTip;
              transformed.y *= mix(1.0, 0.42, clamp(dw.w * fall, 0.0, 1.0) * aTip);
            }
          }`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          varying float vTip;
          uniform vec3 uBaseCol, uTipCol;`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          diffuseColor.rgb *= mix(uBaseCol, uTipCol, smoothstep(0.05, 0.95, vTip));`);
    };
    mat.customProgramCacheKey = () => "prefab:grass_patch";

    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.name = sp.id || "grass_patch";
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;

    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler();
    const rnd = (i, k) => {
      const s = Math.sin((i * 12.9898 + k * 78.233 + seed * 37.719)) * 43758.5453;
      return s - Math.floor(s);
    };
    for (let i = 0; i < count; i++) {
      const rx = (rnd(i, 1) - 0.5) * w;
      const rz = (rnd(i, 2) - 0.5) * d;
      const ry = rnd(i, 3) * Math.PI * 2;
      const sc = 0.65 + rnd(i, 4) * 0.75;
      P.set(pos[0] + rx, pos[1] + 0.008, pos[2] + rz);
      E.set(0, ry, 0);
      Q.setFromEuler(E);
      S.set(sc, sc * (0.85 + rnd(i, 5) * 0.35), sc);
      M.compose(P, Q, S);
      mesh.setMatrixAt(i, M);
    }
    mesh.instanceMatrix.needsUpdate = true;

    ctx.scene.add(mesh);
    ctx.excludeFromOutline?.push(mesh);

    return {
      group: mesh,
      setDownwash(list = []) {
        const n = Math.min(4, list?.length || 0);
        U.uDownwashCount.value = n;
        for (let i = 0; i < 4; i++) {
          const dw = list?.[i];
          if (dw && i < n) U.uDownwash.value[i].set(dw.x, dw.z, Math.max(1, dw.radius || 10), dw.strength || 0);
          else U.uDownwash.value[i].set(0, 0, 1, 0);
        }
      },
      update(t) {
        U.uTime.value = t;
      },
    };
  },
};
// everyday-acting props (prop_box: picked up / carried / pushed, a path baked from the hands) — engine/props-acting.js
Object.assign(PREFAB_BUILDERS, ACTING_PREFABS);
Object.assign(PREFAB_BUILDERS, DRESSING_PREFABS);
Object.assign(PREFAB_BUILDERS, CABIN_PREFABS);
Object.assign(PREFAB_BUILDERS, BOARD_UP_PREFABS);

export function hasPrefab(type) {
  return Object.prototype.hasOwnProperty.call(PREFAB_BUILDERS, type);
}

export const PREFAB_TYPES = Object.keys(PREFAB_BUILDERS);

export function buildWorldPrefabs(ctx, prefabs = []) {
  const built = [];
  const byId = new Map();
  for (const sp of prefabs) {
    const fn = PREFAB_BUILDERS[sp.type];
    if (!fn) throw new Error(`Unknown H3 prefab type: ${sp.type}`);
    const n0 = ctx.scene.children.length;
    const inst = fn(ctx, sp) || {};
    inst.id = sp.id || sp.type;
    // what this prefab put into the scene (meshes, groups, its lights) — the cutaway hides / shows a prefab by it
    inst.objects = ctx.scene.children.slice(n0);
    // `showAt` / `hideAt` (seconds): the prefab is there only in that window (an object picked up, one put down)
    if (sp.showAt != null || sp.hideAt != null) {
      const own = inst.update;
      inst.update = (t, crowd) => {
        const on = (sp.showAt == null || t >= sp.showAt) && (sp.hideAt == null || t < sp.hideAt);
        for (const o of inst.objects) o.visible = on;
        own?.(t, crowd);
      };
    }
    built.push(inst);
    if (sp.id) byId.set(sp.id, inst);
  }
  return { built, byId };
}
