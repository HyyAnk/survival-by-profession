// Ground vehicle (kit v2, docs/item-models.md): Commercial Airliner family (narrowbody, widebody).
// Frame: ground ship_large — y = 0 at tyres, centred on X & Z, nose faces +Z, -X = port, +X = starboard.
// Note: for exterior / apron / takeoff / landing / boarding; interior cabin combat uses a separate set.
export const meta = {
  id: 'airliner',
  kit: 2,
  group: 'ship_large',
  title: 'Commercial airliner (narrowbody & widebody)',
  status: 'review',
  author: 'antigravity',
  params: {
    variant: { list: ['narrowbody', 'widebody'] },
    state: { list: ['clean', 'dirty', 'abandoned', 'wrecked', 'burnt'] },
    lights_on: { bool: true },
  },
  defaults: { variant: 'narrowbody', state: 'clean', lights_on: true, seed: 1 },
  anchors: ['seat_driver', 'seat_front', 'enter_fl', 'enter_rl', 'light_head'],
  samples: [
    { name: 'narrowbody · clean', variant: 'narrowbody', state: 'clean', lights_on: true, seed: 1 },
    { name: 'widebody · clean', variant: 'widebody', state: 'clean', lights_on: true, seed: 2 },
    { name: 'narrowbody · abandoned', variant: 'narrowbody', state: 'abandoned', lights_on: false, seed: 3 },
    { name: 'narrowbody · wrecked', variant: 'narrowbody', state: 'wrecked', lights_on: false, seed: 4 },
    { name: 'widebody · burnt', variant: 'widebody', state: 'burnt', lights_on: false, seed: 5 },
  ],
};

function ovalSec(rx, ry, n = 20, squashTop = 1.0, squashBot = 1.0) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    pts.push([ca * rx, sa * ry * (sa >= 0 ? squashTop : squashBot)]);
  }
  return pts;
}

function domeRoofSec(rx, hTop, yBase, n = 12) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI;
    pts.push([Math.cos(a) * rx, yBase + Math.sin(a) * hTop]);
  }
  return pts;
}

function airfoilSec(chord, thick, camber = 0.14, detail = true) {
  const le = chord * 0.5, te = -chord * 0.5, t = Math.max(0.03, thick * 0.5);
  if (!detail) return [[le, 0], [0, t], [te, 0], [0, -t * 0.65]];
  return [
    [le, 0],
    [le * 0.72, t * (0.68 + camber * 0.6)],
    [le * 0.25, t * (0.98 + camber)],
    [-le * 0.25, t * (0.86 + camber * 0.7)],
    [te, 0.022],
    [te, -0.022],
    [-le * 0.25, -t * (0.58 - camber * 0.15)],
    [le * 0.35, -t * (0.72 - camber * 0.2)],
    [le * 0.75, -t * (0.50 - camber * 0.1)],
  ];
}

function rectSec(w, h) {
  return [[-w * 0.5, -h * 0.5], [w * 0.5, -h * 0.5], [w * 0.5, h * 0.5], [-w * 0.5, h * 0.5]];
}

function buildWingSide(k, sx, ptsXyz, chords, thicks, mat, o = {}) {
  const path = ptsXyz.map(([x, y, z]) => [sx * x, y, z]);
  if (sx < 0) path.reverse();
  const cList = sx < 0 ? [...chords].reverse() : chords;
  const tList = sx < 0 ? [...thicks].reverse() : thicks;
  k.loft(path, (i) => airfoilSec(cList[i], tList[i], o.camber ?? 0.14, true), mat, {
    smooth: true, lod: 1, caps: true, name: o.name || 'wing',
  });
  k.loft([path[0], path[path.length - 1]], (i) => airfoilSec(i === 0 ? cList[0] : cList[cList.length - 1], i === 0 ? tList[0] : tList[tList.length - 1], 0, false), mat, {
    smooth: false, lodOnly: 2, caps: false, name: `${o.name || 'wing'} far`,
  });
}

// Open annular ring barrel along Z (built from N thick convex wall staves so viewer sees inside)
function buildAnnularBarrel(k, cx, cy, zStations, rInList, rOutList, mat, nStaves, name, o = {}) {
  const path = zStations.map((z) => [cx, cy, z]);
  for (let s = 0; s < nStaves; s++) {
    const a0 = (s / nStaves) * Math.PI * 2;
    const a1 = ((s + 1) / nStaves) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    k.loft(path, (i) => [
      [rInList[i] * c0, rInList[i] * s0],
      [rOutList[i] * c0, rOutList[i] * s0],
      [rOutList[i] * c1, rOutList[i] * s1],
      [rInList[i] * c1, rInList[i] * s1],
    ], mat, { smooth: false, caps: o.caps ?? true, lod: o.lod ?? 1, name: `${name} stave` });
  }
}

// Crisp perimeter door outline frame (4 thin border rails oversized by 0.04 m around the door perimeter)
function drawDoorOutline(k, xFrame, yBot, zPos, dH, dW, mat, lod = 0, name = 'door outline') {
  const t = 0.032, b = 0.042;
  const y0 = yBot - 0.042, h = dH + 0.084, w = dW + 0.084;
  k.box([xFrame, y0, zPos], [t, b, w], mat, { lod, name: `${name} bot` });
  k.box([xFrame, y0 + h - b, zPos], [t, b, w], mat, { lod, name: `${name} top` });
  k.box([xFrame, y0 + b, zPos + w * 0.5 - b * 0.5], [t, h - 2 * b, b], mat, { lod, name: `${name} fwd` });
  k.box([xFrame, y0 + b, zPos - w * 0.5 + b * 0.5], [t, h - 2 * b, b], mat, { lod, name: `${name} aft` });
}

// Detailed multi-wheel landing gear bogie inside wheel_<name> spin joint
function buildGearBogie(k, name, x, yR, z, rTube, matTire, matRim, matStrut, matDark, topAttach, axles, cols, seg, cfg = {}) {
  const rMid = yR - rTube;
  const wHalf = rTube * 0.74;
  const xSpan = cols > 1 ? rTube * 2.35 : 0;
  const collapsed = !!cfg.collapsed;
  const canted = !!cfg.canted;
  const strutR = Math.max(0.06, rTube * 0.44);

  const doorSuffix = name === 'wheel_f' ? 'f' : name === 'wheel_l' ? 'l' : 'r';
  const gearName = `gear_${doorSuffix}`;
  const isNose = name === 'wheel_f';
  const gearAxis = isNose ? [1, 0, 0] : x < 0 ? [0, 0, 1] : [0, 0, -1];
  const gearMax = isNose ? 92 : 88;
  const pivotY = collapsed ? rTube : yR;
  const pivotZ = collapsed ? z - 0.55 : z;

  // Open gear bay doors & dark wheel well recess around topAttach
  if (cfg.bayDoorW) {
    const dw = cfg.bayDoorW, dh = cfg.bayDoorH, dl = cfg.bayDoorL;
    const byTop = topAttach[1] - 0.05;
    if (k.lod <= 1) {
      k.box([topAttach[0], byTop, topAttach[2]], [dw * 1.4, 0.12, dl * 0.95], 'gun_black', { lod: 1, name: `${name} wheel well` });
    }
    for (const ds of [-1, 1]) {
      const dxPos = topAttach[0] + ds * dw * 0.72;
      const doorJoint = `gear_door_${doorSuffix}${ds < 0 ? 'l' : 'r'}`;
      const doorAxis = ds < 0 ? [0, 0, 1] : [0, 0, -1];
      k.joint(doorJoint, { pivot: [dxPos, byTop, topAttach[2]], axis: doorAxis, kind: 'hinge', min: 0, max: 88, rest: 0 }, () => {
        if (k.lod <= 1) {
          k.box([dxPos, byTop - dh, topAttach[2]], [0.06, dh, dl], cfg.bayMat || matDark, {
            lod: 1, rotZ: ds * (cfg.doorOutDeg ?? 10), name: `${name} bay door`,
          });
        }
      });
    }
  }

  k.joint(gearName, { pivot: topAttach, axis: gearAxis, kind: 'hinge', min: 0, max: gearMax, rest: 0 }, () => {
    // Main oleo upper barrel + lower chrome piston + V torque links + drag brace (LOD0/1)
    if (!collapsed) {
      const yMidStrut = yR + (topAttach[1] - yR) * 0.42;
      const topX = topAttach[0], topY = topAttach[1], topZ = topAttach[2];
      k.limb([x, yMidStrut, z], [topX, topY, topZ], strutR, matRim, { lod: 1, seg: Math.min(seg, 12), name: `${name} oleo` });
      k.limb([x, yR + 0.04, z], [x, yMidStrut + 0.12, z], strutR * 0.72, matStrut, { lod: 1, seg: Math.min(seg, 12), name: `${name} piston` });
      k.limb([x, yR, z], [topX, topY, topZ], strutR * 0.85, matStrut, { lodOnly: 2, seg: 4, caps: false });

      if (k.lod <= 1) {
        const braceZ = z + (cfg.dragSign ?? 1) * (yR * 1.45);
        const braceX = x + (cfg.sideBraceX ?? 0);
        k.limb([x, yMidStrut * 0.96, z], [braceX, topY - 0.08, braceZ], strutR * 0.42, matDark, { lod: 1, seg: 6, name: `${name} drag brace` });
      }
      if (k.lod === 0) {
        // V torque links (scissor arms) behind strut + collar ring + steering/retract actuator + hydraulic lines
        const yScisTop = yMidStrut + 0.08;
        const yScisBot = yR + rTube * 0.55;
        const yScisMid = (yScisTop + yScisBot) * 0.5;
        const zKnee = z - strutR * 2.6;
        k.limb([x, yScisTop, z - strutR * 0.6], [x, yScisMid, zKnee], Math.max(0.025, strutR * 0.24), matRim, { lod: 0, seg: 6 });
        k.limb([x, yScisMid, zKnee], [x, yScisBot, z - strutR * 0.6], Math.max(0.025, strutR * 0.24), matRim, { lod: 0, seg: 6 });
        k.limb([x, yMidStrut, z], [x, yMidStrut + 0.14, z], strutR * 1.22, matDark, { lod: 0, seg: 10 });
        k.limb([x + strutR * 0.92, yR + 0.18, z - 0.04], [x + strutR * 0.92, topY - 0.15, z - 0.04], 0.024, matDark, { lod: 0, seg: 6 });
        k.limb([x - strutR * 0.92, yR + 0.22, z + 0.04], [x - strutR * 0.92, topY - 0.25, z + 0.04], 0.022, matStrut, { lod: 0, seg: 6 });
      }
    } else {
      // Collapsed wrecked nose strut bent backward near tarmac (never dips below y = 0)
      const yBend = rTube * 2.4;
      k.limb([x, yBend, z - 0.35], topAttach, strutR * 0.9, matDark, { lod: 2, seg: 5, name: `${name} snapped strut` });
      k.limb([x, rTube * 1.1, z - 0.55], [x, yBend, z - 0.35], strutR * 0.7, matStrut, { lod: 1, seg: 6 });
    }
    if (cfg.taxiLightY != null) {
      k.box([x, cfg.taxiLightY, z + 0.16], [cfg.taxiLightW || 0.42, 0.18, 0.16], matDark, { lod: 1, name: 'taxi light housing' });
      for (const lx of [-0.12, 0.12]) {
        k.box([x + lx, cfg.taxiLightY + 0.03, z + 0.25], [0.14, 0.12, 0.04], cfg.headMat, { lod: 1, name: 'taxi light lens' });
      }
    }

    k.joint(name, { pivot: [x, pivotY, pivotZ], axis: [1, 0, 0], kind: 'spin' }, () => {
      // Far LOD2 stand-in wheel
      k.limb([x - wHalf * 1.4, pivotY, pivotZ], [x + wHalf * 1.4, pivotY, pivotZ], collapsed ? rTube * 1.1 : yR, matTire, { lodOnly: 2, seg: 6, caps: false, name: `${name} far` });

      const zOffs = axles === 3 ? [-yR * 2.25, 0, yR * 2.25] : axles === 2 ? [-yR * 1.15, yR * 1.15] : [0];
      const xOffs = cols === 2 ? [-xSpan * 0.5, xSpan * 0.5] : [0];

      zOffs.forEach((dz, aIdx) => {
        const dyCant = canted ? aIdx * (yR * 0.32) : 0;
        const wy = pivotY + dyCant;
        const wz = pivotZ + dz;
        const colOffs = collapsed && cols === 2 ? [-yR * 1.15, yR * 1.15] : xOffs;

        if (cols === 2 && k.lod <= 1) {
          k.limb([x - xSpan * 0.65, wy, wz], [x + xSpan * 0.65, wy, wz], Math.max(0.05, rTube * 0.36), matStrut, { lod: 1, seg: 8, name: `${name} axle` });
        }
        colOffs.forEach((dx, cIdx) => {
          const wx = x + dx;
          const cy = collapsed ? wy + cIdx * 0.025 : wy;
          k.torus([wx, cy, wz], rMid, rTube, matTire, {
            axis: collapsed ? 'y' : 'x',
            lod: 1,
            seg: k.lod === 0 ? 24 : 10,
            tubeSeg: k.lod === 0 ? 10 : 5,
            name: `${name} tyre`,
          });
          if (collapsed) {
            k.cyl([wx, 0.02 + cIdx * 0.025, wz], Math.max(0.08, rMid - rTube * 0.2), rTube * 1.4, matRim, { lod: 1, seg: 12, name: `${name} hub` });
          } else {
            k.limb([wx - wHalf * 0.68, wy, wz], [wx + wHalf * 0.68, wy, wz], Math.max(0.08, rMid - rTube * 0.24), matRim, {
              lod: 1, seg: k.lod === 0 ? 14 : 7, name: `${name} hub`,
            });
            if (k.lod === 0) {
              // Brake disc housing, outer dust cap & 6 wheel rim lug bolts
              k.limb([wx - wHalf * 0.78, wy, wz], [wx + wHalf * 0.78, wy, wz], Math.max(0.05, rMid * 0.45), matDark, { lod: 0, seg: 10 });
              const rLug = Math.max(0.06, (rMid - rTube * 0.24) * 0.68);
              const sideSign = dx < 0 ? -1 : 1;
              for (let b = 0; b < 6; b++) {
                const ba = (b / 6) * Math.PI * 2;
                const by = wy + Math.sin(ba) * rLug;
                const bz = wz + Math.cos(ba) * rLug;
                k.limb([wx + sideSign * wHalf * 0.62, by, bz], [wx + sideSign * wHalf * 0.75, by, bz], 0.022, matDark, { lod: 0, seg: 5 });
              }
            }
          }
        });
      });

      if (axles > 1 && k.lod <= 1) {
        const beamLen = zOffs[zOffs.length - 1] - zOffs[0] + yR * 0.5;
        if (canted) {
          k.limb([x, pivotY, pivotZ + zOffs[0]], [x, pivotY + (zOffs.length - 1) * yR * 0.32, pivotZ + zOffs[zOffs.length - 1]], Math.max(0.08, xSpan * 0.18), matStrut, { lod: 1, seg: 6, name: `${name} bogie beam` });
        } else {
          k.box([x, pivotY - 0.09, pivotZ], [Math.max(0.16, xSpan * 0.38), 0.18, beamLen], matStrut, { lod: 1, name: `${name} bogie beam` });
          if (k.lod === 0) {
            // Hydraulic brake manifold lines along bogie beam
            for (const bs of [-1, 1]) {
              k.limb([x + bs * xSpan * 0.24, pivotY + 0.02, pivotZ + zOffs[0]], [x + bs * xSpan * 0.24, pivotY + 0.02, pivotZ + zOffs[zOffs.length - 1]], 0.022, matDark, { lod: 0, seg: 5 });
            }
          }
        }
      }
    });
  });
}

// Hollowed high-bypass underwing turbofan pod (open dark throat + 16 angled fan blades + rear core nozzle)
function buildTurbofanPod(k, c, jointName, sx, ex, ey, ez, rNac, lenNac, seg) {
  const { paint, metalMat, trimMat, burnt, wrecked } = c;
  const isDamaged = wrecked && sx < 0;
  const zIn = ez + lenNac * 0.54;
  const zMid = ez + lenNac * 0.06;
  const zEx = ez - lenNac * 0.44;
  const zFan = zIn - lenNac * 0.17;
  const rFan = rNac * 0.79;
  const nWall = k.lod === 0 ? 24 : 12;

  // Sculpted aerodynamic pylon loft sweeping into wing underside
  const pyTop = ey + rNac * 1.48;
  const pyBot = ey + rNac * 0.78;
  k.loft(
    [[ex, pyBot, ez + lenNac * 0.12], [ex, pyTop, ez - lenNac * 0.06]],
    (i) => airfoilSec(i === 0 ? lenNac * 0.88 : lenNac * 0.96, i === 0 ? rNac * 0.34 : rNac * 0.42, 0.04, true),
    paint,
    { smooth: true, lod: 1, caps: true, name: `${jointName} pylon` }
  );
  k.box([ex, pyBot, ez - lenNac * 0.05], [rNac * 0.34, pyTop - pyBot, lenNac * 0.82], paint, { lodOnly: 2, name: `${jointName} pylon far` });

  // Outer nacelle cowling (OPEN ends at LOD0/1 so viewer sees straight inside intake & exhaust)
  const nacPath = [
    [ex, ey, zIn],
    [ex, ey, zIn - lenNac * 0.14],
    [ex, ey, zMid],
    [ex, ey, zEx + lenNac * 0.16],
    [ex, ey, zEx],
  ];
  const nacSp = [
    [rNac * 0.88, rNac * 0.88],
    [rNac * 1.00, rNac * 1.02],
    [rNac * 1.04, rNac * 1.06],
    [rNac * 0.94, rNac * 0.95],
    [rNac * 0.76, rNac * 0.76],
  ];
  k.loft(nacPath, (i) => ovalSec(nacSp[i][0], nacSp[i][1], nWall), paint, {
    smooth: true, caps: false, lod: 1, name: `${jointName} cowl`,
  });
  k.loft([nacPath[0], nacPath[2], nacPath[4]], (i) => ovalSec(nacSp[i * 2][0], nacSp[i * 2][1], 6), paint, {
    smooth: false, caps: true, lodOnly: 2, name: `${jointName} cowl far`,
  });

  // Chrome intake lip torus ring (smooth rounded entry lip)
  k.torus([ex, ey, zIn], rNac * 0.85, rNac * 0.075, metalMat, {
    axis: 'z', lod: 1, seg: k.lod === 0 ? 24 : 12, tubeSeg: k.lod === 0 ? 10 : 5, name: `${jointName} lip`,
  });

  // Open dark inner intake throat barrel (20/10 annular staves -> visible dark acoustic duct down to fan blades)
  const nStaves = k.lod === 0 ? 20 : 10;
  buildAnnularBarrel(
    k, ex, ey,
    [zIn - 0.02, zFan + 0.06, zFan - 0.42],
    [rNac * 0.79, rNac * 0.785, rNac * 0.765],
    [rNac * 0.86, rNac * 0.92, rNac * 0.92],
    burnt ? 'soot' : 'gun_black',
    nStaves,
    `${jointName} throat`,
    { lod: 1, caps: true }
  );

  // Internal fan-case backplate bulkhead + 16 bypass stator vanes behind the blades (LOD0)
  if (k.lod <= 1) {
    k.loft(
      [[ex, ey, zFan - 0.40], [ex, ey, zFan - 0.56]],
      () => ovalSec(rNac * 0.86, rNac * 0.86, k.lod === 0 ? 16 : 8),
      burnt ? 'soot' : 'gun_black',
      { smooth: false, caps: true, lod: 1, name: `${jointName} fan backplate` }
    );
  }
  if (k.lod === 0) {
    for (let v = 0; v < 16; v++) {
      const a = (v / 16) * Math.PI * 2;
      const dx = Math.cos(a), dy = Math.sin(a);
      k.limb(
        [ex + dx * rNac * 0.25, ey + dy * rNac * 0.25, zFan - 0.28],
        [ex + dx * rNac * 0.76, ey + dy * rNac * 0.76, zFan - 0.28],
        Math.max(0.02, rNac * 0.025),
        'metal_dark',
        { lod: 0, seg: 4 }
      );
    }
  }

  // Rear bypass cuff + open core exhaust nozzle + tapered metal exhaust cone
  if (k.lod <= 1) {
    const zCoreStart = zEx + 0.12;
    const zCoreEnd = zEx - lenNac * 0.24;
    buildAnnularBarrel(
      k, ex, ey,
      [zCoreStart, zEx - lenNac * 0.12, zCoreEnd],
      [rNac * 0.40, rNac * 0.36, rNac * 0.30],
      [rNac * 0.56, rNac * 0.48, rNac * 0.39],
      burnt ? 'soot' : 'metal_dark',
      k.lod === 0 ? 16 : 8,
      `${jointName} core nozzle`,
      { lod: 1, caps: true }
    );
    k.limb([ex, ey, zCoreStart], [ex, ey, zCoreEnd - lenNac * 0.14], rNac * 0.25, burnt ? 'soot' : 'gun_metal', {
      lod: 1, rEnd: 0.035, seg: k.lod === 0 ? 14 : 7, name: `${jointName} exhaust cone`,
    });
  }

  // Torn/ajar cowling panel + exposed core piping in wrecked state (port engine)
  if (isDamaged && k.lod <= 1) {
    k.box([ex - rNac * 1.12, ey - rNac * 0.18, zMid], [0.06, rNac * 0.88, lenNac * 0.46], 'rust', {
      lod: 1, rotZ: 28, rotY: -18, name: `${jointName} torn cowl`,
    });
    k.box([ex - rNac * 0.72, ey - rNac * 0.05, zMid], [rNac * 0.38, rNac * 0.72, lenNac * 0.44], 'gun_black', { lod: 1, name: `${jointName} exposed core` });
    k.limb([ex - rNac * 0.88, ey - rNac * 0.24, zMid + lenNac * 0.18], [ex - rNac * 0.88, ey + rNac * 0.18, zMid - lenNac * 0.16], 0.045, 'metal_dark', { lod: 1, seg: 6 });
  }

  // Spinning fan assembly: conical spinner + 16 curved/angled fan blades (LOD0), 10 (LOD1), far cross (LOD2)
  k.joint(jointName, { pivot: [ex, ey, zFan], axis: [0, 0, 1], kind: 'spin' }, () => {
    k.limb([ex, ey, zFan - 0.14], [ex, ey, zFan + rNac * 0.44], rNac * 0.24, trimMat, {
      lod: 2, rEnd: 0.032, seg: k.lod === 0 ? 16 : k.lod === 1 ? 10 : 6, name: `${jointName} spinner`,
    });
    if (k.lod === 0) {
      k.limb([ex, ey, zFan + rNac * 0.34], [ex, ey, zFan + rNac * 0.46], rNac * 0.065, metalMat, { lod: 0, rEnd: 0.025, seg: 10 });
    }
    k.limb([ex - rFan, ey, zFan], [ex + rFan, ey, zFan], Math.max(0.035, rNac * 0.08), metalMat, { lodOnly: 2, seg: 4, caps: false });

    const nBlades = k.lod === 0 ? 16 : 10;
    const chord = Math.max(0.09, rNac * 0.19);
    const thick = Math.max(0.024, rNac * 0.028);
    const bladeSec = (s, tilt) => {
      const c = chord * s, t = thick, cT = Math.cos(tilt), sT = Math.sin(tilt);
      return [
        [c * 0.5 * cT - t * 0.5 * sT, c * 0.5 * sT + t * 0.5 * cT],
        [-c * 0.5 * cT - t * 0.5 * sT, -c * 0.5 * sT + t * 0.5 * cT],
        [-c * 0.5 * cT + t * 0.5 * sT, -c * 0.5 * sT - t * 0.5 * cT],
        [c * 0.5 * cT + t * 0.5 * sT, c * 0.5 * sT - t * 0.5 * cT],
      ];
    };
    for (let i = 0; i < nBlades; i++) {
      if (isDamaged && (i === 2 || i === 3 || i === 11)) continue;
      const a = (i / nBlades) * Math.PI * 2;
      const dx = Math.cos(a), dy = Math.sin(a);
      const r0 = rNac * 0.19;
      const r1 = rFan * (isDamaged && i % 4 === 0 ? 0.65 : 0.99);
      const rM = (r0 + r1) * 0.5;
      const path = k.lod === 0
        ? [[ex + dx * r0, ey + dy * r0, zFan], [ex + dx * rM, ey + dy * rM, zFan + 0.02], [ex + dx * r1, ey + dy * r1, zFan]]
        : [[ex + dx * r0, ey + dy * r0, zFan], [ex + dx * r1, ey + dy * r1, zFan]];
      k.loft(
        path,
        (idx) => bladeSec(idx === 0 ? 0.72 : idx === 1 && k.lod === 0 ? 1.12 : 0.96, idx === 0 ? 0.42 : 0.68),
        metalMat,
        { smooth: false, caps: true, side: [1, 0, 0], lod: 1, name: `${jointName} blade` }
      );
    }
  });
}

function buildAirliner(k, c) {
  const { v, paint, accentMat, trimMat, metalMat, tireMat, rimMat, glassMat, avMat, headMat, beaconMat, navGreenMat, wrecked, burnt, seg } = c;
  const wide = v === 'widebody';

  // Dimension profile matching items.json:
  // narrowbody: [35.8, 11.8, 37.6] · widebody: [60.0, 18.5, 64.0]
  const L2 = wide ? 31.95 : 18.78;
  const R_fus = wide ? 3.05 : 1.96;
  const yBelly = wide ? 2.25 : 1.48;
  const yMid = yBelly + R_fus;
  const yTop = yMid + R_fus;
  const spanHalf = wide ? 29.95 : 17.85;
  const finTopY = wide ? 18.45 : 11.78;
  const yWing = yBelly + (wide ? 1.10 : 0.72);

  // 1. Two-part seamless sculpted fuselage (24-sided LOD0, 12-sided LOD1) + 6-sided LOD2 unified fuselage
  const nosePath = [
    [0, yMid - R_fus * 0.24, L2],
    [0, yMid - R_fus * 0.20, L2 * 0.965],
    [0, yMid - R_fus * 0.16, L2 * 0.915],
    [0, yMid - R_fus * 0.17, L2 * 0.855], // windshield sill front
    [0, yMid - R_fus * 0.14, L2 * 0.745], // flight-deck floor rear
    [0, yMid - R_fus * 0.08, L2 * 0.715], // overlaps cleanly inside cabin
  ];
  const noseSpecs = [
    [R_fus * 0.09, R_fus * 0.09, 1.0, 1.0],
    [R_fus * 0.42, R_fus * 0.36, 0.92, 1.0],
    [R_fus * 0.68, R_fus * 0.56, 0.68, 1.0],
    [R_fus * 0.86, R_fus * 0.72, 0.46, 1.12],
    [R_fus * 0.96, R_fus * 0.80, 0.36, 1.08],
    [R_fus * 0.94, R_fus * 0.82, 0.36, 1.02],
  ];
  const cabinPath = [
    [0, yMid, L2 * 0.730],
    [0, yMid, L2 * 0.675],
    [0, yMid, L2 * 0.58],
    [0, yMid, L2 * 0.44],
    [0, yMid, -L2 * 0.36],
    [0, yMid + R_fus * 0.08, -L2 * 0.58],
    [0, yMid + R_fus * 0.22, -L2 * 0.78],
    [0, yMid + R_fus * 0.36, -L2 * 0.97],
  ];
  const cabinSpecs = [
    [R_fus * 0.93, R_fus * 0.96, 1.02, 1.02],
    [R_fus * 0.99, R_fus * 1.02, 1.01, 1.01],
    [R_fus, R_fus * 1.03, 1.0, 1.0],
    [R_fus, R_fus * 1.03, 1.0, 1.0],
    [R_fus, R_fus * 1.03, 1.0, 1.0],
    [R_fus * 0.84, R_fus * 0.86, 1.02, 0.98],
    [R_fus * 0.56, R_fus * 0.60, 1.02, 0.96],
    [R_fus * 0.20, R_fus * 0.24, 1.0, 1.0],
  ];

  const nFuse = k.lod === 0 ? 24 : 12;
  k.loft(nosePath, (i) => ovalSec(noseSpecs[i][0], noseSpecs[i][1], nFuse, noseSpecs[i][2], noseSpecs[i][3]), paint, {
    smooth: true, caps: true, lod: 1, name: 'airliner nose',
  });
  k.loft(cabinPath, (i) => ovalSec(cabinSpecs[i][0], cabinSpecs[i][1], nFuse, cabinSpecs[i][2], cabinSpecs[i][3]), paint, {
    smooth: true, caps: true, lod: 1, name: 'airliner fuselage',
  });
  // Unified LOD2 fuselage stand-in
  k.loft(
    [nosePath[0], nosePath[2], cabinPath[1], cabinPath[4], cabinPath[7]],
    (i) => {
      const sp = [noseSpecs[0], noseSpecs[2], cabinSpecs[1], cabinSpecs[4], cabinSpecs[7]][i];
      return ovalSec(sp[0], sp[1], 6, sp[2], sp[3]);
    },
    paint,
    { smooth: false, caps: true, lodOnly: 2, name: 'airliner fuselage far' }
  );

  // Sculpted cockpit roof cap sweeping smoothly from center windshield brow into cabin crown
  const ySill = yMid + R_fus * 0.15;
  const yBrow = yMid + R_fus * 0.68;
  const zSillC = L2 * 0.855;
  const zBrowC = L2 * 0.785;
  k.loft(
    [[0, 0, zBrowC], [0, 0, L2 * 0.758], [0, 0, L2 * 0.728], [0, 0, L2 * 0.685]],
    (i) => domeRoofSec(
      R_fus * [0.46, 0.78, 0.97, 1.00][i],
      R_fus * [0.22, 0.36, 0.56, 0.62][i],
      [yBrow, yBrow - R_fus * 0.04, yMid + R_fus * 0.45, yMid + R_fus * 0.41][i],
      k.lod === 0 ? 14 : 7
    ),
    paint,
    { smooth: true, caps: true, lod: 1, name: 'cockpit roof cap' }
  );

  // Cheek shoulder fairings under side cockpit windows bridging nose & cabin seamlessly
  if (k.lod <= 1) {
    for (const sx of [-1, 1]) {
      k.loft(
        [
          [sx * R_fus * 0.83, yMid - R_fus * 0.02, L2 * 0.845],
          [sx * R_fus * 0.92, yMid + R_fus * 0.12, L2 * 0.755],
          [sx * R_fus * 0.97, yMid + R_fus * 0.22, L2 * 0.685],
        ],
        (i) => rectSec(0.22, R_fus * [0.34, 0.58, 0.74][i]),
        paint,
        { smooth: false, caps: true, lod: 1, name: 'cockpit cheek' }
      );
    }
  }

  // 6-pane framed flight-deck windshield + wipers + visible interior (glare shield, avionics, pedestal, seats)
  const angles = [-70, -45, -22, 0, 22, 45, 70];
  const rxBot = R_fus * 0.86, rxTop = R_fus * 0.76;
  const ptB = (deg) => {
    const r = (deg * Math.PI) / 180;
    return [rxBot * Math.sin(r), ySill, zSillC - rxBot * (1 - Math.cos(r)) * 0.62];
  };
  const ptT = (deg) => {
    const r = (deg * Math.PI) / 180;
    return [rxTop * Math.sin(r), yBrow, zBrowC - rxTop * (1 - Math.cos(r)) * 0.58];
  };
  const botPts = angles.map(ptB);
  const topPts = angles.map(ptT);

  k.loft(botPts, () => rectSec(0.075, 0.075), trimMat, { smooth: false, caps: true, lod: 1, name: 'windshield sill' });
  k.loft(topPts, () => rectSec(0.075, 0.075), trimMat, { smooth: false, caps: true, lod: 1, name: 'windshield eyebrow' });

  for (let i = 0; i < 6; i++) {
    const B0 = botPts[i], B1 = botPts[i + 1], T0 = topPts[i], T1 = topPts[i + 1];
    const P0 = [(B0[0] + B1[0]) * 0.5, B0[1], (B0[2] + B1[2]) * 0.5];
    const P1 = [(T0[0] + T1[0]) * 0.5, T0[1], (T0[2] + T1[2]) * 0.5];
    const wBot = Math.max(0.10, Math.hypot(B1[0] - B0[0], B1[2] - B0[2]) - 0.03);
    const wTop = Math.max(0.10, Math.hypot(T1[0] - T0[0], T1[2] - T0[2]) - 0.03);
    if (glassMat) {
      k.loft([P0, P1], (idx) => rectSec(idx === 0 ? wBot : wTop, 0.032), glassMat, {
        smooth: false, caps: true, lod: 1, name: `windshield pane ${i + 1}`,
      });
    }
    if (wrecked && k.lod === 0 && (i === 2 || i === 3)) {
      k.limb(B0, T1, 0.016, trimMat, { lod: 0, seg: 4 });
      k.limb(B1, T0, 0.014, trimMat, { lod: 0, seg: 4 });
    }
  }
  if (k.lod === 0) {
    for (let i = 0; i < 7; i++) {
      k.limb(botPts[i], topPts[i], i === 3 ? 0.048 : 0.036, trimMat, { lod: 0, seg: 6, name: 'windshield mullion' });
    }
    for (const sx of [-1, 1]) {
      const pBase = [sx * (wide ? 0.14 : 0.09), ySill + 0.05, zSillC + 0.03];
      const pTip = [sx * (wide ? 0.74 : 0.48), ySill + 0.38, zSillC - 0.18];
      k.limb(pBase, pTip, 0.018, trimMat, { lod: 0, seg: 5, name: 'wiper' });
    }
  }

  // Visible flight-deck interior
  const yDeck = yMid + R_fus * 0.12;
  const zDeck = L2 * 0.805;
  if (k.lod <= 1) {
    const xPilot = wide ? 0.66 : 0.46;
    k.box([0, yDeck + 0.06, zDeck + R_fus * 0.24], [R_fus * 1.18, 0.44, 0.48], trimMat, { lod: 1, name: 'glare shield' });
    for (const sx of [-1, 1]) {
      const px = sx * xPilot, pz = zDeck - 0.32;
      k.box([px, yDeck + 0.06, pz], [0.54, 0.22, 0.50], c.seatMat, { lod: 1, name: 'pilot seat pan' });
      k.box([px, yDeck + 0.28, pz - 0.20], [0.50, 0.56, 0.14], c.seatMat, { lod: 1, name: 'pilot seat back' });
      if (k.lod === 0) {
        k.box([px, yDeck + 0.84, pz - 0.20], [0.30, 0.20, 0.14], c.seatMat, { lod: 0, name: 'pilot headrest' });
        for (const as of [-1, 1]) {
          k.box([px + as * 0.28, yDeck + 0.38, pz - 0.02], [0.06, 0.07, 0.36], trimMat, { lod: 0, name: 'pilot armrest' });
        }
        k.limb([px, yDeck + 0.06, pz + 0.32], [px, yDeck + 0.44, pz + 0.28], 0.032, trimMat, { lod: 0, seg: 6 });
        k.box([px, yDeck + 0.42, pz + 0.26], [0.28, 0.05, 0.05], trimMat, { lod: 0 });
      }
    }
    if (k.lod === 0) {
      // Center pedestal, overhead switch console & glowing PFD/ND/EICAS avionics
      k.box([0, yDeck + 0.08, zDeck - 0.14], [0.34, 0.30, 0.56], trimMat, { lod: 0, name: 'center pedestal' });
      k.box([0, yBrow - 0.12, zDeck - 0.10], [0.52, 0.08, 0.58], trimMat, { lod: 0, name: 'overhead console' });
      for (const tx of [-0.05, 0.05]) {
        k.limb([tx, yDeck + 0.38, zDeck - 0.12], [tx, yDeck + 0.52, zDeck - 0.04], 0.02, metalMat, { lod: 0, seg: 5 });
      }
      for (const ax of [-(wide ? 0.62 : 0.44), 0, wide ? 0.62 : 0.44]) {
        k.box([ax, yDeck + 0.28, zDeck + R_fus * 0.24 - 0.255], [wide ? 0.36 : 0.24, wide ? 0.22 : 0.16, 0.03], avMat, { lod: 0, name: 'avionics PFD' });
      }
    }
  }

  // APU exhaust tailcone collar & dark pipe at tail tip
  if (k.lod <= 1) {
    const zApu = -L2 * 0.968;
    const yApu = yMid + R_fus * 0.36;
    buildAnnularBarrel(
      k, 0, yApu,
      [zApu + 0.12, zApu - 0.35],
      [R_fus * 0.13, R_fus * 0.09],
      [R_fus * 0.20, R_fus * 0.14],
      metalMat,
      k.lod === 0 ? 12 : 8,
      'APU exhaust',
      { lod: 1, caps: true }
    );
    k.limb([0, yApu, zApu + 0.10], [0, yApu, zApu - 0.28], R_fus * 0.09, burnt ? 'soot' : 'gun_black', { lod: 1, seg: 8 });
  }

  // Dorsal SATCOM dome + VHF blade antennas + red beacons (light_red) + pitot probes
  if (k.lod <= 1) {
    k.ball([0, yTop + (wide ? 0.14 : 0.08), L2 * 0.12], wide ? 0.55 : 0.36, paint, {
      squash: [0.9, 0.48, 2.2], lod: 1, detail: k.lod === 0 ? 1 : 0, name: 'SATCOM radome',
    });
    k.ball([0, yTop + 0.09, L2 * 0.28], wide ? 0.12 : 0.09, beaconMat, { lod: 1, detail: 0, name: 'dorsal beacon' });
    k.ball([0, yBelly - (wide ? 0.28 : 0.18), -L2 * 0.12], wide ? 0.12 : 0.09, beaconMat, { lod: 1, detail: 0, name: 'ventral beacon' });
  }
  if (k.lod === 0) {
    for (const [ay, az, dir] of [[yTop + 0.04, L2 * 0.55, 1], [yTop + 0.04, -L2 * 0.22, 1], [yBelly - 0.02, L2 * 0.38, -1]]) {
      k.profile([0, ay, az], [[0, 0], [0.22, 0], [-0.08, dir * 0.34], [-0.24, dir * 0.34]], 0.032, paint, { lod: 0, rotY: -90, name: 'VHF antenna' });
    }
    for (const sx of [-1, 1]) {
      k.limb([sx * R_fus * 0.56, yMid - R_fus * 0.22, L2 * 0.92], [sx * R_fus * 0.56, yMid - R_fus * 0.22, L2 * 0.92 + 0.24], 0.018, metalMat, { lod: 0, seg: 5 });
    }
  }

  // Sculpted wing-to-body belly fairing + belly ram-air cooling scoops
  const zFairF = wide ? 8.8 : 5.2;
  const zFairR = wide ? -6.4 : -4.4;
  k.loft(
    [[0, yBelly + 0.14, zFairF], [0, yBelly + 0.14, (zFairF + zFairR) * 0.5], [0, yBelly + 0.14, zFairR]],
    (i) => ovalSec(R_fus * [0.76, 1.06, 0.72][i], R_fus * [0.24, 0.36, 0.20][i], k.lod === 0 ? 14 : 8, 0.6, 1.0),
    accentMat,
    { smooth: true, caps: true, lod: 1, name: 'belly fairing' }
  );
  k.box([0, yBelly - 0.16, wide ? 1.2 : 0.4], [R_fus * 2.04, R_fus * 0.38, wide ? 14.8 : 9.2], accentMat, { lodOnly: 2, name: 'belly fairing far' });
  if (k.lod === 0) {
    for (const sx of [-1, 1]) {
      k.box([sx * R_fus * 0.42, yBelly - R_fus * 0.22, zFairF - (wide ? 2.4 : 1.4)], [0.28, 0.16, 0.68], trimMat, { lod: 0, name: 'ram-air scoop' });
      k.box([sx * R_fus * 0.72, yBelly - R_fus * 0.04, zFairF - (wide ? 1.8 : 1.0)], [0.10, 0.18, 0.52], 'metal_dark', { lod: 0, name: 'pack grille' });
    }
  }

  // Cabin door positions & crisp framed passenger window band
  const zDoorF = L2 * 0.44;
  const zDoorR = -L2 * 0.36;
  const dH = wide ? 2.05 : 1.85;
  const dW = wide ? 1.12 : 0.94;
  const yDoorBot = yMid - R_fus * 0.34;

  // Fine-rhythm passenger cabin windows (4-rail/bezel frame at LOD0 + glass pane at LOD1/0)
  if (glassMat && k.lod <= 1) {
    const step = wide ? 0.72 : 0.64;
    const winW = wide ? 0.30 : 0.24;
    const winH = wide ? 0.38 : 0.30;
    const midDoorZ = wide ? L2 * 0.04 : null;
    for (const sx of [-1, 1]) {
      for (let wz = zDoorF - 1.50; wz >= zDoorR + 1.50; wz -= step) {
        if (midDoorZ !== null && Math.abs(wz - midDoorZ) < 1.25) continue;
        if (k.lod === 0) {
          k.box([sx * (R_fus + 0.016), yMid + R_fus * 0.18, wz], [0.026, winH + 0.07, winW + 0.07], 'metal_dark', {
            lod: 0, skip: [sx > 0 ? '-x' : '+x'], name: 'pax window bezel',
          });
        }
        k.box([sx * (R_fus + 0.036), yMid + R_fus * 0.20, wz], [0.026, winH, winW], glassMat, {
          lod: 1, faces: k.lod === 1 ? [sx > 0 ? '+x' : '-x'] : null, skip: k.lod === 0 ? [sx > 0 ? '-x' : '+x'] : [], name: 'pax window',
        });
      }
    }
  }

  // Static cabin door outlines (starboard F/R + widebody mid-doors) + forward/aft belly cargo door frames
  if (k.lod <= 1) {
    const staticDoors = [
      [1, zDoorF],
      [1, zDoorR],
      ...(wide ? [[-1, L2 * 0.04], [1, L2 * 0.04]] : []),
    ];
    for (const [sx, zd] of staticDoors) {
      k.box([sx * (R_fus - 0.02), yDoorBot, zd], [0.11, dH, dW], paint, { lod: 1, name: 'door plug' });
      if (k.lod === 0) {
        drawDoorOutline(k, sx * (R_fus - 0.004), yDoorBot, zd, dH, dW, 'metal_dark', 0, 'static door outline');
        k.box([sx * (R_fus + 0.048), yDoorBot + dH * 0.44, zd - dW * 0.25], [0.024, 0.06, 0.18], metalMat, { lod: 0 });
      }
      if (glassMat) {
        k.box([sx * (R_fus + 0.048), yDoorBot + dH * 0.56, zd], [0.025, 0.34, 0.24], glassMat, { lod: 1 });
      }
    }
    if (!wide && k.lod === 0) {
      for (const sx of [-1, 1]) {
        for (const ezOff of [-0.55, 0.65]) {
          drawDoorOutline(k, sx * (R_fus - 0.004), yMid - R_fus * 0.06, ezOff, 1.05, 0.56, 'metal_dark', 0, 'overwing exit');
        }
      }
    }
    if (k.lod === 0) {
      for (const cz of [L2 * 0.25, -L2 * 0.22]) {
        const cw = wide ? 2.10 : 1.35, ch = wide ? 1.45 : 0.98;
        k.box([R_fus * 0.85, yMid - R_fus * 0.64, cz], [0.16, ch, cw], 'metal_dark', { lod: 0, rotZ: -32, name: 'cargo door frame' });
        k.box([R_fus * 0.868, yMid - R_fus * 0.64, cz], [0.14, ch - 0.10, cw - 0.10], paint, { lod: 0, rotZ: -32, name: 'cargo door panel' });
      }
    }
  }

  // 2. Swept wings with leading-edge metal slats, painted flap/aileron reliefs, flap-track fairings & winglets/raked tips
  const wingPts = wide
    ? [[R_fus * 0.82, yWing, 6.2], [11.5, yWing + 0.75, 0.5], [22.0, yWing + 1.50, -6.2], [spanHalf - 3.0, yWing + 2.05, -10.8], [spanHalf, yWing + 2.38, -13.9]]
    : [[R_fus * 0.82, yWing, 3.6], [7.2, yWing + 0.48, 0.2], [13.2, yWing + 0.95, -3.2], [spanHalf - 0.18, yWing + 1.35, -6.4]];
  const wingChords = wide ? [11.8, 7.6, 4.6, 2.55, 1.35] : [6.4, 4.3, 2.7, 1.45];
  const wingThicks = wide ? [1.35, 0.86, 0.52, 0.28, 0.16] : [0.76, 0.50, 0.32, 0.16];

  for (const sx of [-1, 1]) {
    buildWingSide(k, sx, wingPts, wingChords, wingThicks, paint, { name: 'main wing' });

    if (!wide) {
      // Narrowbody blended upturned winglet + leading metal edge
      k.loft(
        [[sx * (spanHalf - 0.22), yWing + 1.34, -6.4], [sx * (spanHalf - 0.08), yWing + 1.75, -6.65], [sx * spanHalf, yWing + 3.08, -7.45]],
        (i) => airfoilSec([1.42, 1.05, 0.62][i], [0.16, 0.12, 0.08][i], 0, true),
        accentMat,
        { smooth: true, lod: 1, name: 'winglet' }
      );
      if (k.lod === 0) {
        k.limb([sx * (spanHalf - 0.08), yWing + 1.75, -6.12], [sx * spanHalf, yWing + 3.05, -7.12], 0.032, metalMat, { lod: 0, seg: 6 });
      }
    }

    // Leading-edge bright metal slat strips (LOD1/0)
    if (k.lod <= 1) {
      const slPts = wide
        ? [[R_fus * 0.95, yWing + 0.06, 11.4], [8.2, yWing + 0.52, 6.2], [11.6, yWing + 0.76, 4.2], [26.6, yWing + 2.02, -9.5]]
        : [[R_fus * 0.95, yWing + 0.04, 6.4], [4.6, yWing + 0.30, 3.6], [7.0, yWing + 0.46, 2.1], [spanHalf - 0.35, yWing + 1.32, -5.85]];
      for (const [a, b] of [[slPts[0], slPts[1]], [slPts[2], slPts[3]]]) {
        k.limb([sx * a[0], a[1], a[2]], [sx * b[0], b[1], b[2]], wide ? 0.11 : 0.075, metalMat, { lod: 1, seg: 8, name: 'leading slat' });
      }
    }

    // Separate trailing-edge flap & aileron panel reliefs (painted wing colour + subtle metal hinge brackets at LOD0)
    if (k.lod <= 1) {
      const teSegs = wide
        ? [
            [[3.6, yWing + 0.18, -0.35], [11.2, yWing + 0.72, -3.45], 0.92],
            [[11.8, yWing + 0.76, -3.65], [20.5, yWing + 1.38, -7.85], 0.70],
            [[21.2, yWing + 1.44, -8.15], [26.5, yWing + 1.98, -11.45], 0.46],
          ]
        : [
            [[2.2, yWing + 0.12, 0.22], [6.8, yWing + 0.44, -1.94], 0.60],
            [[7.4, yWing + 0.48, -2.18], [12.5, yWing + 0.88, -4.48], 0.44],
            [[13.0, yWing + 0.92, -4.72], [spanHalf - 0.7, yWing + 1.30, -6.72], 0.30],
          ];
      for (const [pa, pb, cw] of teSegs) {
        const path = sx < 0
          ? [[sx * pb[0], pb[1], pb[2]], [sx * pa[0], pa[1], pa[2]]]
          : [[sx * pa[0], pa[1], pa[2]], [sx * pb[0], pb[1], pb[2]]];
        k.loft(path, () => rectSec(cw, wide ? 0.09 : 0.055), paint, { smooth: false, caps: true, lod: 1, name: 'flap relief' });
      }
    }
    if (k.lod === 0) {
      // Wingtip nav/strobe pod + spoiler actuator brackets
      const tipX = sx * (spanHalf - 0.1);
      const tipY = yWing + (wide ? 2.38 : 1.40);
      const tipZ = wide ? -13.8 : -6.3;
      k.ball([tipX, tipY, tipZ - 0.28], wide ? 0.12 : 0.09, headMat, { lod: 0, detail: 0, name: 'wingtip strobe' });
    }
    if (k.lod <= 1) {
      const tipX = sx * (spanHalf - 0.1);
      const tipY = yWing + (wide ? 2.38 : 1.40);
      const tipZ = wide ? -13.8 : -6.3;
      k.ball([tipX, tipY, tipZ], wide ? 0.16 : 0.13, sx < 0 ? beaconMat : navGreenMat, { lod: 1, detail: 0, name: 'wingtip nav' });

      // Sculpted underwing flap-track canoe fairings (3 narrowbody, 4 widebody)
      const fxs = wide ? [6.2, 11.4, 16.8, 22.0] : [4.6, 8.8, 13.0];
      fxs.forEach((fx, idx) => {
        const fz = wide ? 0.3 - idx * 3.1 : -0.4 - idx * 1.9;
        const fy = yWing + (wide ? 0.18 + idx * 0.40 : 0.16 + idx * 0.32);
        const fLen = wide ? 3.1 - idx * 0.35 : 1.85 - idx * 0.22;
        const rCanoe = wide ? 0.24 - idx * 0.025 : 0.15 - idx * 0.015;
        k.limb([sx * fx, fy, fz + 0.7], [sx * fx, fy - 0.12, fz - fLen], rCanoe, paint, {
          lod: 1, rEnd: 0.045, seg: k.lod === 0 ? 10 : 5, name: 'flap track canoe',
        });
        if (k.lod === 0) {
          k.limb([sx * fx, fy - 0.12, fz - fLen], [sx * fx, fy - 0.14, fz - fLen - 0.24], 0.042, trimMat, { lod: 0, rEnd: 0.02, seg: 5 });
        }
      });
    }
  }

  // 3. Underwing turbofans (fan_l, fan_r)
  const engX = wide ? 9.8 : 5.75;
  const engY = yWing - (wide ? 1.25 : 0.72);
  const engZ = wide ? 3.8 : 2.35;
  const engR = wide ? 1.82 : 1.14;
  const engL = wide ? 5.8 : 3.9;
  buildTurbofanPod(k, c, 'fan_l', -1, -engX, engY, engZ, engR, engL, seg);
  buildTurbofanPod(k, c, 'fan_r', 1, engX, engY, engZ, engR, engL, seg);

  // 4. Swept vertical tail fin + rudder relief + dorsal fin fillet + horizontal stabilizers
  const zFinBot = -L2 * 0.62;
  const zFinTop = -L2 * 0.96;
  k.loft(
    [[0, yTop - 0.35, zFinBot], [0, (yTop + finTopY) * 0.5, (zFinBot + zFinTop) * 0.52], [0, finTopY, zFinTop]],
    (i) => airfoilSec((wide ? [10.4, 6.8, 3.9] : [6.2, 4.1, 2.3])[i], (wide ? [0.86, 0.54, 0.32] : [0.52, 0.34, 0.20])[i], 0, true),
    accentMat,
    { smooth: true, lod: 1, name: 'tail fin' }
  );
  k.loft(
    [[0, yTop - 0.35, zFinBot], [0, finTopY, zFinTop]],
    (i) => airfoilSec((wide ? [10.4, 3.9] : [6.2, 2.3])[i], (wide ? [0.86, 0.32] : [0.52, 0.20])[i], 0, false),
    accentMat,
    { smooth: false, lodOnly: 2, name: 'tail fin far' }
  );
  if (k.lod <= 1) {
    k.loft(
      [[0, yTop - 0.15, zFinBot + (wide ? 5.0 : 3.2)], [0, yTop + (wide ? 1.2 : 0.75), zFinBot + (wide ? 2.2 : 1.4)]],
      (i) => airfoilSec(i === 0 ? 1.8 : 2.8, i === 0 ? 0.24 : 0.42, 0, false),
      accentMat,
      { smooth: true, lod: 1, name: 'dorsal fillet' }
    );
  }
  if (k.lod === 0) {
    const rBotZ = zFinBot - (wide ? 4.8 : 2.9);
    const rTopZ = zFinTop - (wide ? 1.8 : 1.05);
    k.loft(
      [[0, yTop + 0.15, rBotZ], [0, finTopY - 0.25, rTopZ]],
      (i) => rectSec(wide ? [1.65, 0.85][i] : [1.05, 0.55][i], wide ? 0.16 : 0.10),
      accentMat,
      { smooth: false, caps: true, lod: 0, name: 'rudder relief' }
    );
    // Tail fin leading-edge de-ice strip + top strobe
    k.limb([0, yTop - 0.1, zFinBot + (wide ? 4.9 : 2.9)], [0, finTopY - 0.05, zFinTop + (wide ? 1.85 : 1.05)], wide ? 0.09 : 0.06, metalMat, { lod: 0, seg: 6 });
    k.ball([0, finTopY + 0.04, zFinTop - 0.5], wide ? 0.12 : 0.09, headMat, { lod: 0, detail: 0 });
  }

  for (const sx of [-1, 1]) {
    buildWingSide(k, sx, [
      [R_fus * 0.32, yMid + R_fus * 0.25, -L2 * 0.78],
      [wide ? 10.8 : 6.4, yMid + R_fus * 0.55, -L2 * 0.94],
    ], wide ? [5.4, 2.2] : [3.2, 1.35], wide ? [0.46, 0.20] : [0.28, 0.12], paint, { camber: 0, name: 'horiz tail' });
    if (k.lod === 0) {
      const ep0 = [sx * R_fus * 0.55, yMid + R_fus * 0.27, -L2 * 0.84];
      const ep1 = [sx * (wide ? 10.2 : 6.0), yMid + R_fus * 0.53, -L2 * 0.97];
      const path = sx < 0 ? [ep1, ep0] : [ep0, ep1];
      k.loft(path, () => rectSec(wide ? 0.65 : 0.42, wide ? 0.08 : 0.055), paint, { smooth: false, caps: true, lod: 0, name: 'elevator relief' });
      k.limb([sx * R_fus * 0.42, yMid + R_fus * 0.26, -L2 * 0.70], [sx * (wide ? 10.6 : 6.3), yMid + R_fus * 0.55, -L2 * 0.905], wide ? 0.06 : 0.04, metalMat, { lod: 0, seg: 6 });
    }
  }

  // 5. Detailed multi-wheel landing gear + open bay doors + nose taxi lights
  const rNose = wide ? 0.52 : 0.38;
  const rMain = wide ? 0.66 : 0.50;
  const zNose = L2 * 0.74;
  const zMain = wide ? -1.4 : -0.8;
  const xMain = wide ? 5.4 : 3.8;

  const yLight = wrecked ? rNose * 1.6 : rNose + (yBelly - rNose) * 0.45;
  buildGearBogie(k, 'wheel_f', 0, rNose, zNose, wide ? 0.17 : 0.13, tireMat, rimMat, metalMat, trimMat, [0, yBelly + 0.28, zNose - 0.1], 1, 2, seg, {
    collapsed: wrecked,
    dragSign: -1,
    bayDoorW: wide ? 0.72 : 0.52,
    bayDoorH: wide ? 1.10 : 0.76,
    bayDoorL: wide ? 2.6 : 1.75,
    bayMat: paint,
    doorOutDeg: 8,
    taxiLightY: yLight,
    taxiLightW: wide ? 0.56 : 0.42,
    headMat,
  });
  buildGearBogie(k, 'wheel_l', -xMain, rMain, zMain, wide ? 0.22 : 0.17, tireMat, rimMat, metalMat, trimMat, [-xMain + 0.25, yWing - 0.1, zMain], wide ? 3 : 1, 2, seg, {
    canted: wrecked,
    dragSign: 1,
    sideBraceX: wide ? 1.35 : 0.95,
    bayDoorW: wide ? 1.10 : 0.78,
    bayDoorH: wide ? 1.45 : 1.05,
    bayDoorL: wide ? 3.8 : 2.1,
    bayMat: paint,
    doorOutDeg: 10,
  });
  buildGearBogie(k, 'wheel_r', xMain, rMain, zMain, wide ? 0.22 : 0.17, tireMat, rimMat, metalMat, trimMat, [xMain - 0.25, yWing - 0.1, zMain], wide ? 3 : 1, 2, seg, {
    dragSign: 1,
    sideBraceX: wide ? -1.35 : -0.95,
    bayDoorW: wide ? 1.10 : 0.78,
    bayDoorH: wide ? 1.45 : 1.05,
    bayDoorL: wide ? 3.8 : 2.1,
    bayMat: paint,
    doorOutDeg: 10,
  });
  k.point('light_head', [0, yLight + 0.09, zNose + 0.28], [0, -0.08, 1], { kind: 'light', cone: 28 });

  // 6. Hinged port boarding doors (door_fl, door_rl) with perimeter frame, escape-slide bustle & handles
  const drawAirlinerDoor = (name, zPos, restDeg) => {
    const xD = -(R_fus - 0.02);
    if (k.lod === 0) {
      drawDoorOutline(k, -(R_fus - 0.004), yDoorBot, zPos, dH, dW, 'metal_dark', 0, `${name} outline`);
    }
    k.joint(name, { pivot: [xD, yDoorBot + dH * 0.5, zPos + dW * 0.5], axis: [0, 1, 0], kind: 'hinge', min: 0, max: 95, rest: restDeg }, () => {
      k.box([xD, yDoorBot, zPos], [0.11, dH, dW], paint, { lod: 2, name });
      if (glassMat) k.box([xD - 0.052, yDoorBot + dH * 0.56, zPos], [0.032, 0.36, 0.26], glassMat, { lod: 1 });
      if (k.lod === 0) {
        k.box([xD - 0.068, yDoorBot + dH * 0.44, zPos - dW * 0.28], [0.032, 0.08, 0.22], metalMat, { lod: 0, name: `${name} handle` });
        k.box([xD + 0.085, yDoorBot + 0.10, zPos], [0.12, 0.44, dW * 0.78], trimMat, { lod: 0, name: `${name} bustle` });
      }
    });
  };
  drawAirlinerDoor('door_fl', zDoorF, c.st === 'abandoned' ? 68 : wrecked ? 42 : 0);
  drawAirlinerDoor('door_rl', zDoorR, 0);

  // Required anchors
  const xSeat = wide ? 0.66 : 0.46;
  k.point('seat_driver', [-xSeat, yDeck + 0.30, zDeck - 0.32], [0, 0, 1]);
  k.point('seat_front', [xSeat, yDeck + 0.30, zDeck - 0.32], [0, 0, 1]);
  k.point('enter_fl', [-(R_fus + 1.15), 0, zDoorF], [1, 0, 0]);
  k.point('enter_rl', [-(R_fus + 1.15), 0, zDoorR], [1, 0, 0]);
}

function buildStateDress(k, c) {
  if (k.lod !== 0) return;
  const { v, dirty, wrecked, burnt } = c;
  const s = v === 'widebody' ? 1.56 : 1.0;
  const yBelly = v === 'widebody' ? 2.25 : 1.48;
  const R_fus = v === 'widebody' ? 3.05 : 1.96;
  const yTop = yBelly + R_fus * 2;
  if (dirty) {
    k.box([0, yBelly - 0.18, 0.5], [3.4 * s, 0.22, 7.2 * s], 'soil', { lod: 0, rotY: 5 });
  }
  if (wrecked) {
    k.box([-0.8 * s, yTop + 0.03, 2.2 * s], [1.4 * s, 0.10, 3.8 * s], 'soot', { lod: 0, rotY: 14 });
    k.box([0.75 * s, yBelly + 0.35, 3.8 * s], [0.9 * s, 0.24, 2.5 * s], 'rust', { lod: 0, rotY: -10 });
    k.box([-R_fus - 0.07, yBelly + R_fus * 0.72, 4.2 * s], [0.06, 0.75 * s, 2.6 * s], 'soot', { lod: 0, rotX: 6 });
  }
  if (burnt) {
    k.box([0.2 * s, yTop + 0.03, -2.0 * s], [2.0 * s, 0.10, 5.0 * s], 'rust', { lod: 0 });
  }
}

export function build(k, p) {
  const v = p.variant === 'widebody' ? 'widebody' : 'narrowbody';
  const st = p.state || 'clean';
  const burnt = st === 'burnt';
  const wrecked = st === 'wrecked';
  const dirty = st === 'dirty';
  const seg = [16, 10, 6][k.lod];

  const cleanPaint = k.pick(['plastic_white', 'car_3', 'car_7'], 'airliner body');
  const cleanAccent = k.pick(['car_2', 'plastic_red', 'car_11', 'plastic_orange', 'car_9'], 'airliner tail');

  const paint = burnt ? 'soot' : cleanPaint;
  const accentMat = burnt ? 'soot' : cleanAccent;
  const trimMat = burnt ? 'soot' : 'gun_black';
  const metalMat = burnt ? 'soot' : wrecked ? 'rust' : 'chrome';
  const tireMat = burnt ? 'soot' : 'tire';
  const rimMat = burnt ? 'soot' : 'metal';
  const glassMat = burnt ? null : (dirty || wrecked) ? 'glass_dark' : 'glass_clear';
  const lightsOn = !!p.lights_on && !burnt && !wrecked;
  const avMat = burnt || wrecked ? 'screen_off' : 'screen_on';
  const headMat = burnt ? 'soot' : lightsOn ? 'lamp_glow' : 'lens';
  const beaconMat = burnt ? 'soot' : lightsOn ? 'light_red' : 'plastic_red';
  const navGreenMat = burnt ? 'soot' : lightsOn ? 'plastic_green' : 'metal_dark';
  const seatMat = burnt ? 'soot' : 'gun_black';

  const c = {
    v, st, burnt, wrecked, dirty, seg, lightsOn,
    paint, accentMat, trimMat, metalMat, tireMat, rimMat,
    glassMat, avMat, headMat, beaconMat, navGreenMat, seatMat,
  };

  buildAirliner(k, c);
  buildStateDress(k, c);
}
