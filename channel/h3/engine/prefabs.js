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
import { createScreenSurface } from "./screens3d.js";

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

export function createPrefabContext(scene, textures, toonGrad, colliders, excludeFromOutline) {
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x0e1013 });
  const darkMetalMat = new THREE.MeshToonMaterial({ color: 0x3b484c, gradientMap: toonGrad });
  const darkInteriorMat = new THREE.MeshBasicMaterial({ color: 0x0e1518 });
  const glassMat = new THREE.MeshBasicMaterial({
    map: makeWiredGlassTexture(),
    transparent: true,
    opacity: 0.56,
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
    scene,
    textures,
    toonGrad,
    colliders,
    excludeFromOutline,
    inkMat,
    darkMetalMat,
    darkInteriorMat,
    glassMat,
    toonMat,
    getTex,
  };
}

const PREFAB_BUILDERS = {
  floor_plane(ctx, sp) {
    const map = sp.tex ? ctx.getTex(sp.tex, sp.repeat?.[0] ?? 1, sp.repeat?.[1] ?? 1) : null;
    const mat = ctx.toonMat({ map, color: hexOrNum(sp.color, 0xffffff) });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sp.size[0], sp.size[1]), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(...sp.pos);
    mesh.receiveShadow = true;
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
      : ctx.toonMat({ map, color: hexOrNum(sp.color, 0xffffff) });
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
    const openFrac = THREE.MathUtils.clamp(sp.open ?? 0, 0, 0.92);
    const curtainH = Math.max(0.18, sy * (1 - openFrac));
    const curtainCy = sp.pos[1] + (sy - curtainH) * 0.5;
    addBox(g, sx, curtainH, sz, mat, sp.pos[0], curtainCy, sp.pos[2]);
    // Side guide rails
    if (alongX) {
      const dz = sz * 0.5 + 0.08;
      addBox(g, sx + 0.08, sy + 0.1, 0.18, ctx.darkMetalMat, sp.pos[0], sp.pos[1], sp.pos[2] - dz);
      addBox(g, sx + 0.08, sy + 0.1, 0.18, ctx.darkMetalMat, sp.pos[0], sp.pos[1], sp.pos[2] + dz);
    } else {
      const dx = sx * 0.5 + 0.08;
      addBox(g, 0.18, sy + 0.1, sz + 0.08, ctx.darkMetalMat, sp.pos[0] - dx, sp.pos[1], sp.pos[2]);
      addBox(g, 0.18, sy + 0.1, sz + 0.08, ctx.darkMetalMat, sp.pos[0] + dx, sp.pos[1], sp.pos[2]);
    }
    ctx.scene.add(g);
    return { group: g };
  },

  hinged_door(ctx, sp) {
    const WALL_ROTY = { back: 0, front: Math.PI, left: Math.PI * 0.5, right: -Math.PI * 0.5 };
    const w = sp.width ?? 1.15;
    const h = sp.height ?? 2.24;
    const th = sp.thickness ?? 0.08;
    const oriented = Boolean(sp.pos || sp.rotY != null || sp.wall);
    const alignX = sp.alignX ?? (sp.hinge === "right" ? -1 : 1);
    const rotY = oriented ? (sp.rotY ?? WALL_ROTY[sp.wall] ?? 0) : 0;
    const mat = ctx.toonMat({ map: ctx.getTex(sp.tex || "steelDoor") });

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
      leaf = new THREE.Group();
      leaf.position.set(leafCx, h * 0.5, 0);
      leaf.userData.doorLeaf = { width: w, height: h, depth: th };
      const winW = Math.min(w * 0.58, sp.glassWidth ?? 0.52);
      const winH = Math.min(h * 0.38, sp.glassHeight ?? 0.72);
      const winYc = sp.glassY ?? 0.36; // relative to h*0.5
      const winTop = winYc + winH * 0.5;
      const winBot = winYc - winH * 0.5;
      const railBotH = h * 0.5 + winBot;
      const railTopH = h * 0.5 - winTop;
      const stileW = Math.max(0.10, (w - winW) * 0.5);
      if (railBotH > 0.04) addBox(leaf, w, railBotH, th, mat, 0, -h * 0.5 + railBotH * 0.5, 0);
      if (railTopH > 0.04) addBox(leaf, w, railTopH, th, mat, 0, h * 0.5 - railTopH * 0.5, 0);
      addBox(leaf, stileW, winH, th, mat, -w * 0.5 + stileW * 0.5, winYc, 0);
      addBox(leaf, stileW, winH, th, mat, w * 0.5 - stileW * 0.5, winYc, 0);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), ctx.glassMat);
      win.position.set(0, winYc, 0);
      win.userData.excludeFromOutline = true;
      win.renderOrder = 16;
      leaf.add(win);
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
      let ang = stateAngle(sp.state);
      if (sp.openAnim) {
        const a = sp.openAnim;
        const ok = easeInOut((t - a.openStart) / Math.max(0.01, a.openDur ?? 0.8));
        const ck = a.closeStart != null ? easeInOut((t - a.closeStart) / Math.max(0.01, a.closeDur ?? 0.8)) : 0;
        const b0 = a.baseAngle ?? ang;
        const o0 = a.openAngle ?? (oriented ? swingSign * 1.38 : -1.32);
        const r0 = a.restAngle ?? (oriented ? b0 : -0.64);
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
        ctx.colliders.setDoor(sp.id || "hinged_door", worldPivot, w, h, th, rotY + ang, alignX);
      }
    };

    return { group: piv, root, leaf, update };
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

    const woodMat = ctx.toonMat({ map: ctx.getTex(sp.tex || "woodPanel", 2, 1) });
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

    return { group: g, update };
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
    return { group: g };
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

    const glow = new THREE.PointLight(0x88b4b8, 2.2, 4.5);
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

    const leafMat = ctx.toonMat({ color: 0x62787c });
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
    const alarmLamp = addBox(g, 0.36, 0.18, 0.14, lampMat, 0, 2.74, 0.15, { cast: false });
    const alarmLight = new THREE.PointLight(0xff3824, 1.2, 5.5);
    alarmLight.position.set(0, 2.65, 0.5);
    g.add(alarmLight);
    if (sp.alarm === false) {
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
      let baseA = stateAngle();
      if (sp.openAnim) {
        const a = sp.openAnim;
        const ok = easeInOut((t - a.openStart) / Math.max(0.01, a.openDur ?? 0.8));
        const ck = a.closeStart != null ? easeInOut((t - a.closeStart) / Math.max(0.01, a.closeDur ?? 0.8)) : 0;
        const b0 = a.baseAngle ?? baseA;
        const o0 = a.openAngle ?? 1.38;
        const r0 = a.restAngle ?? b0;
        baseA = b0 + ok * (o0 - b0) + ck * (r0 - o0);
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
      alarmLight.intensity = 0.8 + (Math.sin(t * 9.0) * 0.5 + 0.5) * (boomK > 0.05 || pressPulse > 0.3 ? 4.2 : 1.5);
      lampMat.color.setHex(boomK > 0.1 || pressPulse > 0.4 ? 0xff5a42 : 0xc63224);

      silGroup.children.forEach((sg, idx) => {
        sg.position.z = -0.35 - (idx % 2) * 0.18 + Math.sin(t * 4.5 + idx * 1.4) * 0.09 + boomK * 0.12;
        sg.position.y = Math.abs(Math.sin(t * 6 + idx)) * 0.04;
      });
    };

    return { group: g, update, getBoomK: (t) => {
      let bk = 0;
      for (const bt of booms) {
        const age = t - bt;
        if (age >= 0 && age < 0.75) bk = Math.max(bk, Math.exp(-age * 6.5) * Math.abs(Math.cos(age * 24)));
      }
      return bk;
    } };
  },

  cell_door(ctx, sp) {
    const [cx, cy, cz] = sp.pos;
    const dir = sp.dir ?? 1; // +1 = North wall facing +Z; -1 = South wall facing -Z
    const doorMat = ctx.toonMat({ map: ctx.getTex(sp.tex || "steelDoor") });

    if (sp.hinged) {
      // Dark interior cell behind wall
      const chZ = cz + (dir < 0 ? 1.1 : -1.1);
      addBox(ctx.scene, 2.2, 2.8, 0.16, ctx.darkInteriorMat, cx, 1.4, cz + (dir < 0 ? 2.15 : -2.15), { cast: false, receive: false });
      addBox(ctx.scene, 0.16, 2.8, 2.1, ctx.darkInteriorMat, cx - 1.05, 1.4, chZ, { cast: false, receive: false });
      addBox(ctx.scene, 0.16, 2.8, 2.1, ctx.darkInteriorMat, cx + 1.05, 1.4, chZ, { cast: false, receive: false });
      const cellFloor = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.1), ctx.darkInteriorMat);
      cellFloor.rotation.x = -Math.PI / 2;
      cellFloor.position.set(cx, 0.005, chZ);
      ctx.scene.add(cellFloor);

      const piv = new THREE.Group();
      piv.position.set(cx + 0.52, cy, cz - (dir < 0 ? 0.06 : -0.06));
      ctx.scene.add(piv);

      const leaf = addBox(piv, 1.04, 2.24, 0.08, doorMat, -0.52, 1.12, 0);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), ctx.glassMat);
      win.position.set(0, 0.45, dir * 0.052);
      if (dir < 0) win.rotation.y = Math.PI;
      leaf.add(win);
      addBox(leaf, 0.06, 0.22, 0.09, ctx.darkMetalMat, -0.36, -0.05, dir * 0.05);

      const update = (t, crowd = null) => {
        let ang = 0;
        const sw = sp.swing;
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
        ctx.colliders.setDoor(sp.id || "cell_door", [piv.position.x, piv.position.y, piv.position.z], 1.04, 2.24, 0.10, ang, -1);
      };
      return { group: piv, update };
    }

    const g = new THREE.Group();
    g.position.set(cx, cy, cz);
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

    return { group: g, update };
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
    return { group: g };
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
    const m = addBox(ctx.scene, sp.size?.[0] ?? 1.45, 0.07, sp.size?.[1] ?? 0.34, new THREE.MeshBasicMaterial({ color: 0xeaf6f4 }), sp.pos[0], sp.pos[1], sp.pos[2], { cast: false });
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
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 14), new THREE.MeshBasicMaterial({ color: 0x9cf4ec }));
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

    if (sp.glow !== false) {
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
};
// everyday-acting props (prop_box: picked up / carried / pushed, a path baked from the hands) — engine/props-acting.js
Object.assign(PREFAB_BUILDERS, ACTING_PREFABS);
Object.assign(PREFAB_BUILDERS, DRESSING_PREFABS);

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
