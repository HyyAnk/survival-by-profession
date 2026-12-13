// Modular Fixed-Wing Aircraft Cabin & Cockpit Interior Prefabs (`aircraft_cabin`, `galley_cart`).
// Registered in prefabs.js via CABIN_PREFABS. Cutaway-compatible (`hideSides: ["right", "ceiling"]`).
// Pure function of t for moving galley carts. No text/logos, zero Z-fighting (>= 10 mm separation).
import * as THREE from "../vendor/three.module.js";

const hex = (c, d) => (c == null ? d : typeof c === "string" ? parseInt(c.replace("#", ""), 16) : c);

function addBox(parent, w, h, d, mat, x, y, z, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function pathAt(path, t) {
  if (t <= path[0][0]) return path[0];
  const n = path.length;
  if (t >= path[n - 1][0]) return path[n - 1];
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (path[m][0] <= t) lo = m;
    else hi = m;
  }
  const a = path[lo], b = path[hi], k = (t - a[0]) / (b[0] - a[0]);
  let dy = b[4] - a[4];
  dy -= 2 * Math.PI * Math.round(dy / (2 * Math.PI));
  return [t, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k, a[4] + dy * k];
}

function addPassengerSeat(parent, x, z, dirZ, mats, { wSeat = 0.46, wideArm = true } = {}) {
  const seatG = new THREE.Group();
  seatG.position.set(x, 0, z);
  if (dirZ < 0) seatG.rotation.y = Math.PI;
  // Base plinth
  addBox(seatG, wSeat * 0.72, 0.34, 0.36, mats.frame, 0, 0.17, 0);
  // Bottom cushion (offset above plinth)
  addBox(seatG, wSeat, 0.10, 0.46, mats.seat, 0, 0.39, 0.03);
  // Contoured backrest + headrest
  const back = addBox(seatG, wSeat * 0.96, 0.62, 0.10, mats.seat, 0, 0.72, -0.17);
  back.rotation.x = -0.14;
  addBox(seatG, wSeat * 0.64, 0.16, 0.11, mats.headrest, 0, 1.07, -0.22);
  // Armrests
  if (wideArm) {
    for (const sx of [-1, 1]) {
      addBox(seatG, 0.045, 0.045, 0.38, mats.frame, sx * (wSeat * 0.5 + 0.025), 0.56, 0.02);
    }
  }
  parent.add(seatG);
  return seatG;
}

export const CABIN_PREFABS = {
  /**
   * Modular passenger cabin & cockpit interior deck (`layout: "narrowbody" | "widebody" | "bizjet"`).
   * +Z is forward toward cockpit; `pos` is cabin center floor origin `(x, y0, z)`.
   */
  aircraft_cabin(ctx, sp) {
    const g = new THREE.Group();
    const [px, py, pz] = sp.pos || [0, 0, 0];
    g.position.set(px, py, pz);
    g.rotation.y = sp.yaw ?? 0;

    const layout = sp.layout || "narrowbody";
    const rows = sp.rows ?? (layout === "widebody" ? 6 : layout === "bizjet" ? 4 : 8);
    const pitch = sp.pitch ?? (layout === "bizjet" ? 1.15 : 0.86);
    const includeCockpit = sp.cockpit !== false;
    const includeGalley = sp.galley !== false;
    const hideArr = Array.isArray(sp.hideSides) ? sp.hideSides : sp.hideSides === true ? ["right", "ceiling"] : [];
    const hideSet = new Set(hideArr);

    const cfg = layout === "widebody"
      ? { cabW: 5.4, wallH: 2.38, groups: [[-2.05, -1.52], [-0.78, -0.26, 0.26, 0.78], [1.52, 2.05]], seatW: 0.45 }
      : layout === "bizjet"
        ? { cabW: 2.25, wallH: 1.92, groups: [[-0.76], [0.76]], seatW: 0.50 }
        : { cabW: 3.68, wallH: 2.22, groups: [[-1.44, -0.95, -0.46], [0.46, 0.95, 1.44]], seatW: 0.44 };

    const halfW = cfg.cabW * 0.5;
    const passengerLen = rows * pitch + 0.8;
    const galleyLen = includeGalley ? 1.65 : 0;
    const cockpitLen = includeCockpit ? 2.45 : 0;
    const zStart = -(passengerLen * 0.5);
    const zPassEnd = zStart + passengerLen;
    const zGalleyEnd = zPassEnd + galleyLen;
    const zFront = zGalleyEnd + cockpitLen;
    const totalLen = zFront - zStart;
    const zMid = (zStart + zFront) * 0.5;

    const mats = {
      floor: ctx.toonMat({ color: hex(sp.floorColor, 0x3b4450) }),
      carpet: ctx.toonMat({ color: hex(sp.carpetColor, 0x26415c) }),
      wall: ctx.toonMat({ color: hex(sp.wallColor, 0xd8dce2) }),
      bulkhead: ctx.toonMat({ color: hex(sp.bulkheadColor, 0xc3c9d1) }),
      seat: ctx.toonMat({ color: hex(sp.seatColor, 0x274c77) }),
      headrest: ctx.toonMat({ color: hex(sp.headrestColor, 0xe7ecf2) }),
      frame: ctx.toonMat({ color: hex(sp.frameColor, 0x2e343b) }),
      bin: ctx.toonMat({ color: hex(sp.binColor, 0xe2e6ec) }),
      galley: ctx.toonMat({ color: hex(sp.galleyColor, 0x8f9aa6) }),
      cockpitDark: ctx.toonMat({ color: hex(sp.cockpitColor, 0x2b323b) }),
      windowGlow: new THREE.MeshBasicMaterial({ color: hex(sp.windowColor, 0xa8d4f0) }),
      lampGlow: new THREE.MeshBasicMaterial({ color: 0xf4f8ff }),
      screenMfd: new THREE.MeshBasicMaterial({ color: 0x164a5e }),
      screenTrace: new THREE.MeshBasicMaterial({ color: 0x2cd4a2 }),
    };

    // 1. Floor deck & aisle carpet runner
    if (!sp.seatsOnly) addBox(g, cfg.cabW + 0.16, 0.12, totalLen, mats.floor, 0, -0.06, zMid, { cast: false, receive: true });
    if (layout === "widebody") {
      for (const ax of [-1.15, 1.15]) {
        addBox(g, 0.56, 0.015, passengerLen + galleyLen, mats.carpet, ax, 0.008, (zStart + zGalleyEnd) * 0.5, { cast: false, receive: true });
      }
    } else {
      addBox(g, 0.54, 0.015, passengerLen + galleyLen, mats.carpet, 0, 0.008, (zStart + zGalleyEnd) * 0.5, { cast: false, receive: true });
    }

    // 2. Sidewalls + illuminated oval/rounded window strips + overhead luggage bins
    const buildSideWall = (sx) => {
      const wg = new THREE.Group();
      const xWall = sx * (halfW + 0.06);
      addBox(wg, 0.12, cfg.wallH, totalLen, mats.wall, xWall, cfg.wallH * 0.5, zMid);
      // Window reveal band & illuminated window panes along passenger rows
      const xWin = sx * (halfW - 0.012);
      for (let r = 0; r < rows; r++) {
        const wz = zStart + 0.55 + r * pitch;
        addBox(wg, 0.024, 0.36, 0.28, mats.windowGlow, xWin, 1.24, wz, { cast: false, receive: false });
      }
      // Overhead luggage bins cantilevered cleanly inside upper sidewall
      addBox(wg, layout === "bizjet" ? 0.34 : 0.62, 0.42, passengerLen, mats.bin, sx * (halfW - (layout === "bizjet" ? 0.18 : 0.32)), cfg.wallH - 0.26, (zStart + zPassEnd) * 0.5);
      // Latch handles on bin doors (10 mm proud)
      for (let r = 0; r < rows; r++) {
        const bz = zStart + 0.55 + r * pitch;
        addBox(wg, 0.025, 0.04, 0.14, mats.frame, sx * (halfW - (layout === "bizjet" ? 0.36 : 0.64)), cfg.wallH - 0.34, bz, { cast: false });
      }
      g.add(wg);
      return wg;
    };

    const leftWall = hideSet.has("left") ? null : buildSideWall(-1);
    const rightWall = hideSet.has("right") ? null : buildSideWall(1);

    // 3. Ceiling canopy + aisle strip lights
    let ceilingGroup = null;
    if (!hideSet.has("ceiling")) {
      ceilingGroup = new THREE.Group();
      addBox(ceilingGroup, cfg.cabW + 0.20, 0.10, totalLen, mats.wall, 0, cfg.wallH + 0.05, zMid, { cast: false });
      addBox(ceilingGroup, 0.28, 0.025, passengerLen + galleyLen - 0.4, mats.lampGlow, 0, cfg.wallH - 0.014, (zStart + zGalleyEnd) * 0.5, { cast: false });
      g.add(ceilingGroup);
    }

    // Cabin interior lighting (always active even with cutaway walls hidden)
    if (sp.lights !== false) {
      for (const lz of [zStart + passengerLen * 0.28, zStart + passengerLen * 0.72, zGalleyEnd + 0.9]) {
        const pt = new THREE.PointLight(0xeef5ff, 0.85, 9.0, 1.4);
        pt.position.set(0, cfg.wallH - 0.22, lz);
        g.add(pt);
      }
    }

    // 4. Aft pressure bulkhead
    if (!sp.seatsOnly) addBox(g, cfg.cabW, cfg.wallH, 0.14, mats.bulkhead, 0, cfg.wallH * 0.5, zStart - 0.07);

    // 5. Passenger seats
    for (let r = 0; r < rows; r++) {
      const sz = zStart + 0.55 + r * pitch;
      const clubFlip = layout === "bizjet" && r % 2 === 1 ? -1 : 1;
      for (const bank of cfg.groups) {
        for (const sxPos of bank) {
          addPassengerSeat(g, sxPos, sz, clubFlip, mats, { wSeat: cfg.seatW });
        }
      }
    }

    // 6. Galley module (coffemaker bays, stowage counters, central passage)
    if (includeGalley) {
      const gz = zPassEnd + galleyLen * 0.5;
      const gx = halfW - 0.42;
      for (const sx of [-1, 1]) {
        if (sx === 1 && hideSet.has("right")) continue;
        if (sx === -1 && hideSet.has("left")) continue;
        addBox(g, 0.72, 0.92, galleyLen - 0.14, mats.galley, sx * gx, 0.46, gz);
        addBox(g, 0.68, 0.82, galleyLen - 0.18, mats.galley, sx * gx, 1.72, gz);
        addBox(g, 0.24, 0.28, 0.22, mats.cockpitDark, sx * (gx - sx * 0.12), 1.06, gz);
      }
    }

    // 7. Forward bulkhead & Cockpit flight deck
    if (includeCockpit) {
      const zBk = zGalleyEnd;
      const doorW = 0.74;
      const sidePanelW = Math.max(0.25, (cfg.cabW - doorW) * 0.5);
      for (const sx of [-1, 1]) {
        addBox(g, sidePanelW, cfg.wallH, 0.10, mats.bulkhead, sx * (doorW * 0.5 + sidePanelW * 0.5), cfg.wallH * 0.5, zBk);
      }
      // Cockpit header lintel
      addBox(g, doorW, 0.34, 0.10, mats.bulkhead, 0, cfg.wallH - 0.17, zBk);
      // Optional cockpit door leaf
      if (sp.cockpitDoorOpen !== true) {
        addBox(g, doorW - 0.04, cfg.wallH - 0.36, 0.05, mats.bulkhead, 0, (cfg.wallH - 0.36) * 0.5, zBk);
      }

      // Twin pilot seats facing +Z
      const zPilot = zBk + 0.98;
      const xPilot = layout === "bizjet" ? 0.38 : 0.56;
      for (const sx of [-1, 1]) {
        addPassengerSeat(g, sx * xPilot, zPilot, 1, {
          ...mats,
          seat: mats.cockpitDark,
          headrest: mats.cockpitDark,
        }, { wSeat: 0.48 });
      }
      // Center throttle pedestal & glare-shield instrument panel + MFD screens
      const zDash = zFront - 0.52;
      addBox(g, 0.42, 0.74, 0.86, mats.cockpitDark, 0, 0.37, zPilot + 0.46);
      addBox(g, Math.min(cfg.cabW * 0.82, 2.35), 0.96, 0.54, mats.cockpitDark, 0, 0.48, zDash);
      // 3 MFD glass avionics displays proud of console by 14 mm
      for (const mx of [-0.56, 0, 0.56]) {
        addBox(g, 0.34, 0.24, 0.025, mats.screenMfd, mx, 0.84, zDash - 0.275, { cast: false });
        addBox(g, 0.22, 0.025, 0.015, mats.screenTrace, mx, 0.86, zDash - 0.290, { cast: false });
      }
      // Twin U-yoke columns
      for (const sx of [-1, 1]) {
        const yx = sx * xPilot;
        addBox(g, 0.05, 0.52, 0.05, mats.frame, yx, 0.44, zDash - 0.36);
        addBox(g, 0.30, 0.045, 0.045, mats.frame, yx, 0.70, zDash - 0.36);
      }
      // Forward cockpit nose bulkhead below windscreen line
      addBox(g, Math.min(cfg.cabW, 2.5), 1.05, 0.14, mats.cockpitDark, 0, 0.525, zFront - 0.07);
    }

    ctx.scene.add(g);

    // Colliders in world coords (walkable cabin deck + seat bank obstacles via WorldColliders.setBox)
    if (ctx.colliders) {
      const cabId = sp.id || "aircraft_cabin";
      const cy = Math.cos(sp.yaw ?? 0), sy = Math.sin(sp.yaw ?? 0);
      const toW = (lx, lz) => [px + lx * cy + lz * sy, pz - lx * sy + lz * cy];
      const [fx, fz] = toW(0, zMid);
      const deckW = Math.abs(cy) * cfg.cabW + Math.abs(sy) * totalLen;
      const deckL = Math.abs(sy) * cfg.cabW + Math.abs(cy) * totalLen;
      if (typeof ctx.colliders.setBox === "function") {
        ctx.colliders.setBox(`${cabId}:floor`, [fx, py - 0.06, fz], [deckW, 0.12, deckL], "surface");
      } else if (Array.isArray(ctx.colliders)) {
        ctx.colliders.push({ kind: "floor", minX: fx - deckW * 0.5, maxX: fx + deckW * 0.5, minZ: fz - deckL * 0.5, maxZ: fz + deckL * 0.5, y: py });
      }
      for (let r = 0; r < rows; r++) {
        const sz = zStart + 0.55 + r * pitch;
        cfg.groups.forEach((bank, bi) => {
          const bMin = Math.min(...bank) - cfg.seatW * 0.45;
          const bMax = Math.max(...bank) + cfg.seatW * 0.45;
          const bx = (bMin + bMax) * 0.5;
          const bw = bMax - bMin;
          const [wx, wz] = toW(bx, sz);
          if (typeof ctx.colliders.setBox === "function") {
            ctx.colliders.setBox(`${cabId}:seat:${r}:${bi}`, [wx, py + 0.55, wz], [bw * 0.88, 1.1, 0.46], "solid");
          } else if (Array.isArray(ctx.colliders)) {
            ctx.colliders.push({ kind: "obstacle", minX: wx - bw * 0.44, maxX: wx + bw * 0.44, minZ: wz - 0.23, maxZ: wz + 0.23, y: py + 1.1 });
          }
        });
      }
    }

    return {
      group: g,
      leftWall,
      rightWall,
      ceilingGroup,
      bounds: { minZ: zStart, maxZ: zFront, halfW, wallH: cfg.wallH },
    };
  },

  /**
   * Wheeled airline service / galley cart (`[0.34, 0.94, 0.82]` m).
   * Supports animated `path: [[t, x, y, z, yaw], ...]` for synchronized flight-attendant cart pushing!
   */
  galley_cart(ctx, sp) {
    const g = new THREE.Group();
    const metal = ctx.toonMat({ color: hex(sp.color, 0xb8c0c8) });
    const trim = ctx.toonMat({ color: hex(sp.trimColor, 0x26415c) });
    const dark = ctx.toonMat({ color: 0x22262b });
    const tray = ctx.toonMat({ color: 0xd8dee6 });
    const pot = ctx.toonMat({ color: 0x3a4046 });

    // 4 swivel castors resting at y = 0
    const wheelGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.035, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wx of [-0.13, 0.13]) {
      for (const wz of [-0.32, 0.32]) {
        const w = new THREE.Mesh(wheelGeo, dark);
        w.position.set(wx, 0.04, wz);
        w.castShadow = true;
        g.add(w);
      }
    }
    // Lower bumper base + main insulated cabinet
    addBox(g, 0.34, 0.05, 0.82, trim, 0, 0.105, 0);
    addBox(g, 0.33, 0.78, 0.78, metal, 0, 0.52, 0);
    // Blue airline stripe trim recessed slightly above panels
    addBox(g, 0.345, 0.10, 0.76, trim, 0, 0.68, 0, { cast: false });
    // Top tray + coffee pot + cups
    addBox(g, 0.30, 0.022, 0.72, tray, 0, 0.922, 0);
    const potMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.16, 10), pot);
    potMesh.position.set(-0.04, 1.015, 0.14);
    potMesh.castShadow = true;
    g.add(potMesh);
    // Push bars front & rear
    for (const hz of [-0.41, 0.41]) {
      addBox(g, 0.32, 0.03, 0.03, dark, 0, 0.90, hz);
    }

    const [x, y, z] = sp.pos || [0, 0, 0];
    g.position.set(x, y, z);
    g.rotation.y = sp.yaw ?? 0;
    ctx.scene.add(g);

    if (!sp.path || !sp.path.length) return { group: g };
    const path = sp.path.slice().sort((a, b) => a[0] - b[0]);
    const update = (t) => {
      if (t < path[0][0]) {
        g.position.set(x, y, z);
        g.rotation.y = sp.yaw ?? 0;
        return;
      }
      const p = pathAt(path, t);
      g.position.set(p[1], p[2], p[3]);
      g.rotation.y = p[4];
    };
    return { group: g, update };
  },
};
