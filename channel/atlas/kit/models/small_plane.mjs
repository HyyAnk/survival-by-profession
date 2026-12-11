// Ground vehicle (kit v2, docs/item-models.md): Small Aircraft family (cessna, twin_prop, bizjet, floatplane).
// Frame: ground vehicle_large — y = 0 at tyres / float keels, centred on X & Z, nose faces +Z, -X = port (left), +X = starboard (right).
export const meta = {
  id: 'small_plane',
  kit: 2,
  group: 'vehicle_large',
  title: 'Light aircraft / bush plane / bizjet',
  status: 'review',
  author: 'antigravity',
  params: {
    variant: { list: ['cessna', 'twin_prop', 'bizjet', 'floatplane'] },
    state: { list: ['clean', 'dirty', 'abandoned', 'wrecked', 'burnt'] },
    lights_on: { bool: true },
  },
  defaults: { variant: 'cessna', state: 'clean', lights_on: true, seed: 1 },
  anchors: ['seat_driver', 'seat_front', 'enter_l', 'enter_r', 'light_head'],
  samples: [
    { name: 'cessna · clean', variant: 'cessna', state: 'clean', lights_on: true, seed: 1 },
    { name: 'twin_prop · clean', variant: 'twin_prop', state: 'clean', lights_on: true, seed: 2 },
    { name: 'bizjet · clean', variant: 'bizjet', state: 'clean', lights_on: true, seed: 3 },
    { name: 'floatplane · clean', variant: 'floatplane', state: 'clean', lights_on: true, seed: 4 },
    { name: 'cessna · wrecked', variant: 'cessna', state: 'wrecked', lights_on: false, seed: 5 },
    { name: 'bizjet · burnt', variant: 'bizjet', state: 'burnt', lights_on: false, seed: 6 },
  ],
};

// Aerodynamic oval cross-section
function ovalSec(rx, ry, n = 10, squashTop = 1.0, squashBot = 1.0) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    pts.push([ca * rx, sa * ry * (sa >= 0 ? squashTop : squashBot)]);
  }
  return pts;
}

// Wing chord cross-section in (u = chordwise, v = thickness) for k.loft
function airfoilSec(chord, thick, camber = 0.16, detail = true) {
  const le = chord * 0.5, te = -chord * 0.5, t = Math.max(0.018, thick * 0.5);
  if (!detail) {
    return [[le, 0], [0, t], [te, 0], [0, -t * 0.7]];
  }
  return [
    [le, 0],
    [le * 0.72, t * (0.76 + camber)],
    [le * 0.30, t * (0.98 + camber)],
    [-le * 0.25, t * (0.86 + camber * 0.7)],
    [te, 0.008],
    [te, -0.008],
    [-le * 0.25, -t * (0.60 - camber * 0.2)],
    [le * 0.30, -t * (0.72 - camber * 0.2)],
    [le * 0.72, -t * (0.58 - camber * 0.2)],
  ];
}

// Leading-edge de-ice / heated trim boot wrapping proud around front 22% of airfoil (no coplanar overlap)
function deiceSec(chord, thick, camber = 0.16) {
  const le = chord * 0.5 + 0.018, back = chord * 0.28, t = Math.max(0.022, thick * 0.5) + 0.014;
  return [
    [le, 0],
    [chord * 0.40, t * (0.84 + camber)],
    [back, t * (0.96 + camber)],
    [back, -t * (0.72 - camber * 0.2)],
    [chord * 0.40, -t * (0.66 - camber * 0.2)],
  ];
}

// Smooth fuselage / nacelle loft: high-seg for LOD0/1, ultra-light 4-seg stand-in for LOD2
function smoothLoft(k, path, secFn, mat, name, segNear = 12, segMid = 8, farIdx = null, skipFar = false) {
  const nNear = k.lod === 0 ? segNear : segMid;
  k.loft(path, (i) => secFn(i, nNear), mat, { smooth: true, lod: 1, name });
  if (!skipFar) {
    const fp = farIdx ? farIdx.map((idx) => path[idx]) : path;
    k.loft(fp, (i) => secFn(farIdx ? farIdx[i] : i, 4), mat, { smooth: false, lodOnly: 2, caps: true, name: `${name} far` });
  }
}

// Detailed wheel + brake disc/caliper + optional aerodynamic wheel pant + oleo/piston/scissor gear strut
function buildWheel(k, c, name, x, yR, z, rTube, matTire, matRim, matStrut, topAttach, seg, opts = {}) {
  const { wheelPant = false, isNose = false, bent = false, retractJoint = null, retractAxis = [1, 0, 0], retractMax = 90 } = opts;
  const drawGearBody = () => {
    const rMid = yR - rTube;
    const wHalf = rTube * 0.72;

    if (topAttach) {
      const [tx, ty, tz] = topAttach;
      const dx = x - tx, dy = yR - ty, dz = z - tz;
      // Upper thick oleo cylinder (top 58%) + lower chrome piston (bottom 48%)
      const jx = tx + dx * 0.54, jy = ty + dy * 0.54, jz = tz + dz * 0.54;
      const ox = tx + dx * 0.48, oy = ty + dy * 0.48, oz = tz + dz * 0.48;
      const rOleo = Math.max(0.032, rTube * 0.62);
      const rPiston = Math.max(0.022, rTube * 0.40);
      const oleoMat = wheelPant && !bent ? c.paint : matStrut;
      k.limb(topAttach, [jx, jy, jz], rOleo, oleoMat, { lod: 1, seg: Math.min(seg, 8), name: `${name} oleo` });
      k.limb([ox, oy, oz], [x, yR, z], rPiston, c.rimMat, { lod: 1, seg: Math.min(seg, 8), name: `${name} piston` });
      k.limb([x, yR, z], topAttach, Math.max(0.025, rTube * 0.42), matStrut, { lodOnly: 2, seg: 4, caps: false });

      if (k.lod === 0) {
        // Collar ring at oleo-piston seal + axle bar
        k.limb([ox - dx * 0.03, oy - dy * 0.03, oz - dz * 0.03], [jx + dx * 0.03, jy + dy * 0.03, jz + dz * 0.03], rOleo * 1.18, c.trimMat, { lod: 0, seg: 8 });
        k.limb([x - wHalf - 0.025, yR, z], [x + wHalf + 0.025, yR, z], Math.max(0.018, rTube * 0.28), matStrut, { lod: 0, seg: 6 });

        // V torque-link scissor arms behind the oleo-piston joint
        const zOff = isNose ? -0.11 : -0.10;
        const pTop = [ox + dx * 0.04, oy + dy * 0.04 + 0.08, oz + dz * 0.04];
        const pKnee = [ox + dx * 0.16, oy + dy * 0.16 - 0.01, oz + dz * 0.16 + zOff];
        const pBot = [x + (x - ox) * 0.0, yR + 0.05, z];
        k.limb(pTop, pKnee, 0.014, matStrut, { lod: 0, seg: 5, name: `${name} scissor top` });
        k.limb(pKnee, pBot, 0.014, matStrut, { lod: 0, seg: 5, name: `${name} scissor bot` });

        // Nose strut taxi light
        if (isNose) {
          const lx = x, ly = yR + (ty - yR) * 0.36, lz = z + rOleo + 0.05;
          k.limb([lx, ly, lz - 0.06], [lx, ly, lz + 0.02], 0.045, c.trimMat, { lod: 0, seg: 8, name: 'taxi light housing' });
          k.limb([lx, ly, lz + 0.015], [lx, ly, lz + 0.03], 0.038, c.headMat, { lod: 0, seg: 8, name: 'taxi light lens' });
        }
      }
    }

    // Stationary aerodynamic wheel pant / fairing on Cessna (wheel spins inside it)
    if (wheelPant && k.lod <= 1 && !(c.wrecked && bent)) {
      const py = yR + rTube * 0.55;
      const pw = wHalf + 0.038;
      const ph = yR * 0.92;
      const pantPath = [
        [x, py - 0.04, z + yR * 1.95],
        [x, py, z + yR * 1.15],
        [x, py + 0.02, z - yR * 0.15],
        [x, py - 0.02, z - yR * 1.55],
        [x, py - 0.06, z - yR * 2.25],
      ];
      const pantSpec = [[0.022, 0.030], [pw * 0.95, ph * 0.92], [pw, ph], [pw * 0.72, ph * 0.72], [0.018, 0.022]];
      k.loft(pantPath, (i) => ovalSec(pantSpec[i][0], pantSpec[i][1], k.lod === 0 ? 10 : 7, 1.0, 0.42), c.paint, {
        smooth: true, lod: 1, caps: true, name: `${name} wheel pant`,
      });
      if (k.lod === 0) {
        // Accent trim stripe along outer cheek of wheel pant
        const sxOut = isNose ? 1 : (x < 0 ? -1 : 1);
        k.limb([x + sxOut * (pw - 0.008), py + 0.01, z + yR * 1.15], [x + sxOut * (pw * 0.68), py - 0.03, z - yR * 1.50], 0.016, c.accentMat, { lod: 0, seg: 5 });
      }
    }

    k.joint(name, { pivot: [x, yR, z], axis: [1, 0, 0], kind: 'spin' }, () => {
      const rotZ = bent ? 16 : 0;
      k.torus([x, yR, z], rMid, rTube, matTire, {
        axis: 'x',
        lod: 1,
        seg: k.lod === 0 ? 16 : 10,
        tubeSeg: k.lod === 0 ? 8 : 5,
        rotZ,
        name: `${name} tyre`,
      });
      k.limb([x - wHalf, yR, z], [x + wHalf, yR, z], yR, matTire, { lodOnly: 2, seg: 5, name: `${name} tyre far` });
      const rRim = Math.max(0.04, rMid - rTube * 0.22);
      k.limb([x - wHalf - 0.005, yR, z], [x + wHalf + 0.005, yR, z], rRim, matRim, {
        lod: 1,
        seg: Math.min(seg, 10),
        name: `${name} hub`,
      });
      if (k.lod === 0) {
        // Brake disc & caliper on inboard face + central axle cap
        const inSgn = isNose ? 1 : (x < 0 ? 1 : -1);
        const bx = x + inSgn * (wHalf + 0.012);
        k.limb([bx, yR, z], [bx + inSgn * 0.018, yR, z], rRim * 0.85, c.trimMat, { lod: 0, seg: 10, name: `${name} brake disc` });
        k.box([bx + inSgn * 0.008, yR - rRim * 0.3, z - rRim * 0.55], [0.032, rRim * 0.55, rRim * 0.45], matStrut, { lod: 0, name: `${name} caliper` });
        const outSgn = -inSgn;
        k.limb([x + outSgn * (wHalf + 0.005), yR, z], [x + outSgn * (wHalf + 0.032), yR, z], rRim * 0.34, c.trimMat, { lod: 0, seg: 8, name: `${name} axle cap` });
        // 4 wheel hub lug bolts
        for (let b = 0; b < 4; b++) {
          const ba = (b * Math.PI) / 2;
          const br = rRim * 0.58;
          const lx = x + outSgn * (wHalf + 0.012);
          k.limb([lx, yR + Math.sin(ba) * br, z + Math.cos(ba) * br], [lx + outSgn * 0.014, yR + Math.sin(ba) * br, z + Math.cos(ba) * br], 0.011, matStrut, { lod: 0, seg: 5 });
        }
      }
    });
  };
  if (retractJoint && topAttach) {
    k.joint(retractJoint, { pivot: topAttach, axis: retractAxis, kind: 'hinge', min: 0, max: retractMax, rest: 0 }, drawGearBody);
  } else {
    drawGearBody();
  }
}

// Swept wing loft helper with optional leading-edge de-ice boots, flaps/ailerons, flap fairings & wingtip nav lights
function buildWingSide(k, sx, ptsXyz, chords, thicks, mat, o = {}) {
  const path = ptsXyz.map(([x, y, z]) => [sx * x, y, z]);
  if (sx < 0) path.reverse();
  const cList = sx < 0 ? [...chords].reverse() : chords;
  const tList = sx < 0 ? [...thicks].reverse() : thicks;
  k.loft(path, (i) => airfoilSec(cList[i], tList[i], o.camber ?? 0.16, true), mat, {
    smooth: true,
    lod: 1,
    caps: true,
    name: o.name || 'wing',
  });
  // Far LOD2: single-span 4-pt airfoil between root and tip
  const farPath = [path[0], path[path.length - 1]];
  const farC = [cList[0], cList[cList.length - 1]];
  const farT = [tList[0], tList[tList.length - 1]];
  k.loft(farPath, (i) => airfoilSec(farC[i], farT[i], 0, false), mat, {
    smooth: false,
    lodOnly: 2,
    caps: true,
    name: `${o.name || 'wing'} far`,
  });

  // Leading-edge de-ice / trim boot (proud by +14 mm thickness & +18 mm forward; stops 5 cm short of root/tip)
  if (o.deiceMat && k.lod <= 1) {
    const p0 = ptsXyz[o.deiceSkipRoot ? 1 : 0];
    const pLast = ptsXyz[ptsXyz.length - 1];
    const i0 = o.deiceSkipRoot ? 1 : 0;
    const dPts = ptsXyz.slice(i0).map((pt) => [...pt]);
    const dC = chords.slice(i0);
    const dT = thicks.slice(i0);
    if (!o.deiceSkipRoot) {
      dPts[0][0] = p0[0] + 0.05;
    }
    dPts[dPts.length - 1][0] = pLast[0] - 0.05;
    const dPath = dPts.map(([x, y, z]) => [sx * x, y, z]);
    if (sx < 0) { dPath.reverse(); dC.reverse(); dT.reverse(); }
    if (dPath.length >= 2) {
      k.loft(dPath, (i) => deiceSec(dC[i], dT[i], o.camber ?? 0.16), o.deiceMat, {
        smooth: true, lod: 1, caps: true, name: `${o.name || 'wing'} deice`,
      });
    }
  }

  // Control surfaces (flaps & ailerons) + underwing flap actuator fairings at LOD0
  if (o.flaps && k.lod === 0) {
    const lerpPt = (t) => {
      const segs = ptsXyz.length - 1;
      const u = Math.max(0, Math.min(segs - 1e-6, t * segs));
      const idx = Math.floor(u), f = u - idx;
      const p0 = ptsXyz[idx], p1 = ptsXyz[idx + 1];
      return {
        x: sx * (p0[0] + (p1[0] - p0[0]) * f),
        y: p0[1] + (p1[1] - p0[1]) * f,
        z: p0[2] + (p1[2] - p0[2]) * f,
        c: chords[idx] + (chords[idx + 1] - chords[idx]) * f,
        th: thicks[idx] + (thicks[idx + 1] - thicks[idx]) * f,
      };
    };
    // Flap panel (inboard 0.12 -> 0.52) and Aileron panel (outboard 0.56 -> 0.92)
    for (const [t0, t1, nm] of [[0.12, 0.52, 'flap'], [0.56, 0.92, 'aileron']]) {
      const a = lerpPt(t0), b = lerpPt(t1);
      const pA = [a.x, a.y - 0.008, a.z - a.c * 0.45];
      const pB = [b.x, b.y - 0.008, b.z - b.c * 0.45];
      const wPath = sx < 0 ? [pB, pA] : [pA, pB];
      const chs = sx < 0 ? [b.c * 0.24, a.c * 0.24] : [a.c * 0.24, b.c * 0.24];
      k.loft(wPath, (i) => {
        const ch = chs[i];
        return [[ch * 0.5, 0.020], [-ch * 0.5, 0.012], [-ch * 0.5, -0.012], [ch * 0.5, -0.020]];
      }, o.trimMat || mat, { smooth: false, lod: 0, caps: true, name: `${o.name || 'wing'} ${nm}` });
    }
    // Underwing flap actuator fairings (2 or 3 streamlined canoe pods)
    const fairTs = o.fairTs || [0.22, 0.46];
    for (const ft of fairTs) {
      const fp = lerpPt(ft);
      const fy = fp.y - fp.th * 0.36 - 0.04;
      const fzFront = fp.z - fp.c * 0.18;
      const fzRear = fp.z - fp.c * 0.62;
      k.limb([fp.x, fy, fzFront], [fp.x, fy - 0.01, fzRear], 0.048, o.fairMat || mat, {
        lod: 0, rEnd: 0.016, seg: 7, name: 'flap fairing',
      });
    }
  }

  // Sculpted wingtip fairing + nav light housing + emissive nav lens + strobe
  if (o.tip && k.lod <= 1) {
    const [tx, ty, tz] = ptsXyz[ptsXyz.length - 1];
    const tc = chords[chords.length - 1];
    const tth = thicks[thicks.length - 1];
    const tipX = sx * (tx + 0.06);
    k.limb([tipX, ty, tz + tc * 0.38], [tipX, ty, tz - tc * 0.36], tth * 0.48, o.tipMat || mat, {
      lod: 1, rEnd: tth * 0.28, seg: 8, name: 'wingtip fairing',
    });
    const navX = sx * (tx + 0.09);
    k.box([navX, ty - 0.01, tz + tc * 0.24], [0.05, 0.045, 0.10], o.trimMat || mat, { lod: 1, name: 'nav light pod' });
    k.ball([navX + sx * 0.025, ty + 0.01, tz + tc * 0.26], 0.036, o.navMat, { lod: 1, detail: 0, name: 'nav lens' });
    if (k.lod === 0) {
      k.ball([navX + sx * 0.02, ty + 0.01, tz - tc * 0.10], 0.024, o.strobeMat || o.navMat, { lod: 0, detail: 0, name: 'tip strobe' });
    }
  }
}

// Cockpit glazing: angled multi-pane V-windshield + A-pillars + center mullion + brow + wipers + wrecked cracks
function buildCockpitGlazing(k, c, g) {
  const { trimMat, glassMat, wrecked } = c;
  const { zBot, zBotSide, zTop, zTopSide, yBot, yTop, wHalf, wTopHalf, multiMullion = false } = g;

  if (k.lod <= 1) {
    // Upper windshield brow header & lower cowl sill bar
    k.limb([-wTopHalf, yTop, zTopSide], [0, yTop, zTop], 0.026, trimMat, { lod: 1, seg: 6, name: 'brow left' });
    k.limb([0, yTop, zTop], [wTopHalf, yTop, zTopSide], 0.026, trimMat, { lod: 1, seg: 6, name: 'brow right' });
    k.limb([-wHalf, yBot, zBotSide], [0, yBot, zBot], 0.028, trimMat, { lod: 1, seg: 6, name: 'sill left' });
    k.limb([0, yBot, zBot], [wHalf, yBot, zBotSide], 0.028, trimMat, { lod: 1, seg: 6, name: 'sill right' });
    // Center mullion & A-pillars
    k.limb([0, yBot - 0.01, zBot], [0, yTop + 0.01, zTop], 0.024, trimMat, { lod: 1, seg: 6, name: 'center mullion' });
    for (const sx of [-1, 1]) {
      k.limb([sx * wHalf, yBot - 0.01, zBotSide], [sx * wTopHalf, yTop + 0.01, zTopSide], 0.030, trimMat, { lod: 1, seg: 6, name: 'A-pillar' });
      if (multiMullion) {
        const mxBot = sx * wHalf * 0.52, mxTop = sx * wTopHalf * 0.54;
        const mzBot = (zBot + zBotSide) * 0.5, mzTop = (zTop + zTopSide) * 0.5;
        k.limb([mxBot, yBot - 0.01, mzBot], [mxTop, yTop + 0.01, mzTop], 0.020, trimMat, { lod: 1, seg: 5, name: 'quarter mullion' });
      }
    }
  }

  // Swept V-windshield glass panes (left & right, offset off center & edges to prevent coplanar overlap)
  if (glassMat && k.lod <= 1) {
    const hPane = yTop - yBot;
    const yMidP = (yTop + yBot) * 0.5;
    const drawPane = (x0, x1, zb0, zb1, zt0, zt1, nm) => {
      const xa = Math.min(x0, x1), xb = Math.max(x0, x1);
      const zba = x0 < x1 ? zb0 : zb1, zbb = x0 < x1 ? zb1 : zb0;
      const zta = x0 < x1 ? zt0 : zt1, ztb = x0 < x1 ? zt1 : zt0;
      const zRef = (zba + zbb + zta + ztb) * 0.25;
      // Path strictly along +X so loft s-axis is always [0, 0, +1] and panes never twist or overlap at X=0
      const path = [[xa, yMidP, zRef], [xb, yMidP, zRef]];
      const dbs = [zba - zRef, zbb - zRef];
      const dts = [zta - zRef, ztb - zRef];
      k.loft(path, (i) => [
        [dbs[i], -hPane * 0.46],
        [dts[i], hPane * 0.46],
        [dts[i] - 0.022, hPane * 0.46],
        [dbs[i] - 0.022, -hPane * 0.46],
      ], glassMat, { smooth: false, lod: 1, caps: true, name: nm });
    };
    if (multiMullion) {
      const mBot = wHalf * 0.52, mzBot = (zBot + zBotSide) * 0.5, mzTop = (zTop + zTopSide) * 0.5;
      drawPane(-0.022, -mBot + 0.02, zBot, mzBot, zTop, mzTop, 'windshield inner L');
      drawPane(-mBot - 0.02, -wHalf + 0.03, mzBot, zBotSide, mzTop, zTopSide, 'windshield outer L');
      drawPane(0.022, mBot - 0.02, zBot, mzBot, zTop, mzTop, 'windshield inner R');
      if (!wrecked) {
        drawPane(mBot + 0.02, wHalf - 0.03, mzBot, zBotSide, mzTop, zTopSide, 'windshield outer R');
      }
    } else {
      drawPane(-0.022, -wHalf + 0.03, zBot, zBotSide, zTop, zTopSide, 'windshield L');
      if (!wrecked) {
        drawPane(0.022, wHalf - 0.03, zBot, zBotSide, zTop, zTopSide, 'windshield R');
      } else {
        // Shattered shard on right side in wrecked state
        drawPane(0.022, wHalf * 0.42, zBot, (zBot + zBotSide) * 0.5, zBot - 0.10, (zBot + zBotSide) * 0.5 - 0.12, 'windshield shard R');
      }
    }

    // Wrecked spiderweb crack lines on glass
    if (wrecked) {
      const cx = -wHalf * 0.45, cy = yBot + hPane * 0.48, cz = (zBot + zTop) * 0.5 - 0.04;
      k.limb([cx - 0.14, cy - 0.12, cz - 0.03], [cx + 0.18, cy + 0.16, cz + 0.04], 0.010, trimMat, { lod: 1, seg: 4, name: 'glass crack 1' });
      k.limb([cx - 0.10, cy + 0.14, cz + 0.04], [cx + 0.14, cy - 0.15, cz - 0.04], 0.010, trimMat, { lod: 1, seg: 4, name: 'glass crack 2' });
    }
  }

  // Windshield wipers at LOD0
  if (k.lod === 0) {
    for (const sx of [-1, 1]) {
      const px = sx * 0.08, py = yBot + 0.025, pz = zBot + 0.015;
      const mx = sx * (wHalf * 0.58), my = yBot + (yTop - yBot) * 0.36, mz = (zBot + zBotSide) * 0.5 - 0.11;
      k.limb([px, py, pz], [mx, my, mz], 0.010, trimMat, { lod: 0, seg: 4, name: 'wiper arm' });
      k.limb([mx - sx * 0.12, my - 0.05, mz + 0.04], [mx + sx * 0.10, my + 0.07, mz - 0.05], 0.011, trimMat, { lod: 0, seg: 4, name: 'wiper blade' });
    }
  }
}

// Detailed hollow cockpit & rear cabin interior (seats + headrests, dual yokes, center console, avionics screen_on, rear seats)
function buildCockpitInterior(k, c, cfg) {
  if (k.lod >= 2) return;
  const { yFloor, zSeat, xSeat, dashW, rearRows = 1, rearPitch = 0.85, clubSeats = false } = cfg;
  const { seatMat, trimMat, metalMat, accentMat, burnt, lightsOn } = c;
  const screenMat = burnt ? 'soot' : lightsOn ? 'screen_on' : 'screen_off';
  const knobRed = burnt ? 'soot' : 'plastic_red';
  const knobBlue = burnt ? 'soot' : 'plastic_blue';

  const drawSeat = (sx, sz, facingDir = 1, withHeadrest = true) => {
    // Pedestal rails
    k.box([sx, yFloor + 0.01, sz], [0.28, 0.07, 0.34], metalMat, { lod: 1, name: 'seat base' });
    // Cushion + front thigh bolster
    k.box([sx, yFloor + 0.08, sz], [0.40, 0.11, 0.42], seatMat, { lod: 1, name: 'seat cushion' });
    if (k.lod === 0) {
      k.box([sx, yFloor + 0.10, sz + facingDir * 0.18], [0.38, 0.11, 0.10], seatMat, { lod: 0, name: 'seat bolster' });
    }
    // Angled backrest
    k.box([sx, yFloor + 0.18, sz - facingDir * 0.18], [0.38, 0.50, 0.10], seatMat, { lod: 1, rotX: -12 * facingDir, name: 'seat back' });
    if (withHeadrest && k.lod === 0) {
      // Twin headrest posts + sculpted headrest
      for (const px of [-0.08, 0.08]) {
        k.limb([sx + px, yFloor + 0.64, sz - facingDir * 0.25], [sx + px, yFloor + 0.72, sz - facingDir * 0.27], 0.012, c.rimMat, { lod: 0, seg: 5 });
      }
      k.box([sx, yFloor + 0.71, sz - facingDir * 0.27], [0.22, 0.14, 0.09], seatMat, { lod: 0, name: 'headrest' });
      // Armrests
      k.box([sx + (sx < 0 ? 0.20 : -0.20), yFloor + 0.26, sz - facingDir * 0.02], [0.05, 0.05, 0.28], trimMat, { lod: 0, name: 'armrest' });
    }
  };

  // Pilot & co-pilot front seats + dual yokes
  for (const sx of [-1, 1]) {
    const x = sx * xSeat;
    drawSeat(x, zSeat, 1, true);
    if (k.lod === 0) {
      // Control column + ram-horn dual yoke
      const yYoke = yFloor + 0.46;
      const zYoke = zSeat + 0.34;
      k.limb([x, yYoke + 0.02, zSeat + 0.50], [x, yYoke, zYoke], 0.018, trimMat, { lod: 0, seg: 6, name: 'yoke shaft' });
      k.box([x, yYoke - 0.03, zYoke - 0.02], [0.16, 0.04, 0.035], trimMat, { lod: 0, name: 'yoke bar' });
      for (const hx of [-0.09, 0.09]) {
        k.limb([x + hx, yYoke - 0.02, zYoke - 0.02], [x + hx * 1.15, yYoke + 0.09, zYoke - 0.03], 0.014, trimMat, { lod: 0, seg: 5, name: 'yoke horn' });
      }
    }
  }

  // Center console & throttle quadrant
  k.box([0, yFloor + 0.02, zSeat + 0.20], [0.18, 0.28, 0.56], trimMat, { lod: 1, name: 'center console' });
  if (k.lod === 0) {
    k.box([0, yFloor + 0.30, zSeat + 0.28], [0.14, 0.06, 0.22], metalMat, { lod: 0, name: 'throttle quadrant' });
    // Throttle (black), Prop (blue), Mixture (red) levers & knobs
    const levers = [[-0.04, trimMat], [0.0, knobBlue], [0.04, knobRed]];
    for (const [lx, kMat] of levers) {
      k.limb([lx, yFloor + 0.34, zSeat + 0.32], [lx, yFloor + 0.44, zSeat + 0.26], 0.010, metalMat, { lod: 0, seg: 4 });
      k.ball([lx, yFloor + 0.45, zSeat + 0.25], 0.018, kMat, { lod: 0, detail: 0 });
    }
  }

  // Instrument panel + overhanging glare shield brow + glowing screen_on avionics
  k.box([0, yFloor + 0.34, zSeat + 0.54], [dashW, 0.34, 0.20], trimMat, { lod: 1, name: 'instrument panel' });
  if (k.lod === 0) {
    // Pedals in cockpit footwell + overhanging glare shield brow + sun visors
    for (const sx of [-1, 1]) {
      for (const px of [-0.07, 0.07]) {
        k.box([sx * xSeat + px, yFloor + 0.06, zSeat + 0.45], [0.07, 0.11, 0.03], metalMat, { lod: 0, rotX: -22, name: 'rudder pedal' });
      }
      if (c.glassMat) {
        k.box([sx * xSeat, yFloor + 0.86, zSeat + 0.30], [0.28, 0.025, 0.13], 'glass_dark', { lod: 0, rotX: 25, name: 'sun visor' });
      }
    }
    k.box([0, yFloor + 0.66, zSeat + 0.49], [dashW + 0.06, 0.045, 0.28], trimMat, { lod: 0, name: 'glare shield brow' });
    // Pilot PFD & MFD avionics screens (proud by 16 mm)
    const pfdW = Math.min(0.24, dashW * 0.22);
    k.box([-xSeat, yFloor + 0.46, zSeat + 0.43], [pfdW, 0.16, 0.03], screenMat, { lod: 0, name: 'pilot PFD' });
    k.box([0, yFloor + 0.46, zSeat + 0.43], [pfdW * 0.95, 0.16, 0.03], screenMat, { lod: 0, name: 'center MFD' });
    // Co-pilot round standby dial bezels
    for (const dx of [-0.07, 0.07]) {
      k.limb([xSeat + dx, yFloor + 0.50, zSeat + 0.44], [xSeat + dx, yFloor + 0.50, zSeat + 0.41], 0.038, metalMat, { lod: 0, seg: 8, name: 'dial bezel' });
      k.limb([xSeat + dx, yFloor + 0.50, zSeat + 0.42], [xSeat + dx, yFloor + 0.50, zSeat + 0.405], 0.028, screenMat, { lod: 0, seg: 8, name: 'dial face' });
    }
  }

  // Rear cabin passenger seats
  for (let r = 0; r < rearRows; r++) {
    const rz = zSeat - (r + 1) * rearPitch;
    const fDir = clubSeats && r % 2 === 0 ? -1 : 1;
    for (const sx of [-1, 1]) {
      drawSeat(sx * (xSeat + 0.02), rz, fDir, true);
    }
    if (clubSeats && k.lod === 0 && r % 2 === 0 && r + 1 < rearRows) {
      // Side executive folding table between facing club seats
      for (const sx of [-1, 1]) {
        k.box([sx * (xSeat + 0.16), yFloor + 0.44, rz - rearPitch * 0.5], [0.20, 0.03, 0.36], accentMat, { lod: 0, name: 'club table' });
      }
    }
  }
}

// 2- or 3-blade propeller + spinner + hub collar + pitch cuffs + tapered blades + yellow tips
function buildProp(k, c, name, pivot, rBlade, blades = 2, rSpin = 0.16, lSpin = 0.40, isPort = true) {
  const { propMat, propTipMat, spinnerMat, metalMat, seg, wrecked } = c;
  const [px, py, pz] = pivot;
  k.joint(name, { pivot: [px, py, pz], axis: [0, 0, 1], kind: 'spin' }, () => {
    // Spinner backplate collar + smooth ogive nose cone
    if (k.lod <= 1) {
      k.limb([px, py, pz - 0.04], [px, py, pz + 0.03], rSpin * 1.06, metalMat, { lod: 1, seg: Math.min(seg, 12), name: `${name} collar` });
    }
    k.limb([px, py, pz - 0.02], [px, py, pz + lSpin], rSpin, spinnerMat, {
      lod: 1,
      rEnd: 0.022,
      seg: Math.min(seg, 12),
      name: `${name} spinner`,
    });
    k.limb([px, py, pz - 0.04], [px, py, pz + lSpin], rSpin, spinnerMat, {
      lodOnly: 2,
      rEnd: 0.025,
      seg: 4,
      caps: false,
    });

    const baseAng = blades === 3 ? 60 : 15; // avoid 90/270 deg and keep bottom 3-blade prop clear of ground
    for (let i = 0; i < blades; i++) {
      const ang = baseAng + (i * 360) / blades;
      const snap = wrecked && isPort && i === 0;
      const kink = wrecked && (!isPort || i === 1);
      const bLen = snap ? rBlade * 0.44 : rBlade;
      const tipLen = 0.13;
      const mainLen = Math.max(0.14, bLen - tipLen - 0.04);
      const rad = (ang * Math.PI) / 180;
      const dx = Math.cos(rad), dy = Math.sin(rad);
      const r0 = rSpin * 0.30;
      const r1 = r0 + mainLen;
      const bz = pz + 0.06;
      const p0 = [px + dx * r0, py + dy * r0, bz];
      const p1 = [px + dx * r1, py + dy * r1, bz];

      // Far LOD2 stand-in
      k.limb(p0, p1, 0.044, propMat, { lodOnly: 2, rEnd: 0.034, seg: 4, caps: false });

      if (k.lod === 0) {
        // Cylindrical blade pitch cuff at root
        const pCuff = [px + dx * (r0 + 0.11), py + dy * (r0 + 0.11), bz];
        k.limb(p0, pCuff, 0.042, metalMat, { lod: 0, rEnd: 0.038, seg: 8, name: `${name} cuff` });

        // Sculpted twisted airfoil blade via 3-station loft
        const rMid = r0 + mainLen * 0.56;
        const pMid = [px + dx * rMid, py + dy * rMid, bz];
        const pEnd = kink ? [px + dx * r1, py + dy * r1, bz - 0.14] : p1;
        const sgn = dx >= 0 ? 1 : -1;
        const bladeSec = (ch, th, pitchDeg) => {
          const pr = (pitchDeg * Math.PI) / 180;
          const cp = Math.cos(pr) * sgn, sp = Math.sin(pr);
          const pts = [[0.5, 0], [0.2, 0.5], [-0.5, 0], [0.2, -0.5]];
          return pts.map(([u, v]) => [u * ch * sp + v * th * cp, u * ch * cp - v * th * sp]);
        };
        k.loft([pCuff, pMid, pEnd], (si) => {
          const chs = [0.095, 0.145, 0.105];
          const ths = [0.032, 0.024, 0.018];
          const pitches = [32, 24, 18];
          return bladeSec(chs[si], ths[si], pitches[si]);
        }, propMat, { smooth: true, lod: 0, caps: true, name: `${name} blade` });

        if (!snap) {
          const r2 = r1 + tipLen;
          const p2 = [px + dx * r2, py + dy * r2, kink ? bz - 0.24 : bz];
          k.loft([pEnd, p2], (si) => bladeSec(si === 0 ? 0.102 : 0.068, si === 0 ? 0.018 : 0.012, 16), propTipMat, {
            smooth: true, lod: 0, caps: true, name: `${name} tip`,
          });
        }
      } else if (k.lod === 1) {
        k.limb(p0, p1, 0.046, propMat, { lod: 1, rEnd: 0.036, seg: 6, name: `${name} blade` });
        if (!snap) {
          const p2 = [px + dx * (r1 + tipLen), py + dy * (r1 + tipLen), bz];
          k.limb(p1, p2, 0.036, propTipMat, { lod: 1, rEnd: 0.026, seg: 6 });
        }
      }
    }
  });
}

// Recessed engine cooling air intakes, lower chin intake scoop, louvers & twin exhaust pipes
function buildCowlingDetails(k, c, cfg) {
  if (k.lod >= 2) return;
  const { zNose, yProp, xIntake, yIntake, zIntake, chinY, chinZ, zFirewall, yBelly, xExh } = cfg;
  const { paint, trimMat, metalMat, rimMat, burnt } = c;
  const darkMat = burnt ? 'soot' : 'gun_black';

  // Dual recessed cooling air intakes flanking nose spinner
  for (const sx of [-1, 1]) {
    const ix = sx * xIntake;
    k.box([ix, yIntake - 0.06, zIntake - 0.04], [0.22, 0.13, 0.10], trimMat, { lod: 1, name: 'cowl intake bezel' });
    k.box([ix, yIntake - 0.045, zIntake - 0.015], [0.16, 0.09, 0.08], darkMat, { lod: 1, name: 'cowl intake recess' });
    if (k.lod === 0) {
      k.box([ix, yIntake - 0.01, zIntake + 0.005], [0.15, 0.015, 0.03], metalMat, { lod: 0, name: 'intake louver' });
    }
  }

  // Lower chin intake scoop + recessed dark throat
  k.box([0, chinY - 0.05, chinZ - 0.08], [0.24, 0.11, 0.34], paint, { lod: 1, name: 'chin scoop shroud' });
  k.box([0, chinY - 0.035, chinZ + 0.05], [0.18, 0.075, 0.10], darkMat, { lod: 1, name: 'chin scoop inlet' });

  // Twin chrome/metal exhaust pipes exiting below cowl + side cooling gill louvers
  if (k.lod === 0) {
    for (const sx of [-1, 1]) {
      k.limb([sx * xExh, yBelly + 0.02, zFirewall + 0.18], [sx * (xExh + 0.03), yBelly - 0.11, zFirewall - 0.24], 0.026, rimMat, {
        lod: 0, rEnd: 0.024, seg: 7, name: 'exhaust pipe',
      });
      k.ball([sx * (xExh + 0.03), yBelly - 0.115, zFirewall - 0.25], 0.018, darkMat, { lod: 0, detail: 0 });
      // Cowl side louver slats
      for (let g = 0; g < 3; g++) {
        k.box([sx * (xIntake + 0.26), yProp - 0.22 + g * 0.055, zFirewall + 0.22], [0.025, 0.022, 0.18], trimMat, { lod: 0, name: 'cowl gill' });
      }
    }
  }
}

// Surface details: VHF blade antenna, transponder stub, tail beacon, pitot tube, boarding step & grab handle
function buildSurfaceDetails(k, c, cfg) {
  const { zAnt, yAnt, zFinTop, yFinTop, xPitot, yPitot, zPitot, steps = [] } = cfg;
  const { trimMat, metalMat, beaconMat, paint, burnt } = c;

  if (k.lod <= 1) {
    // Red anti-collision tail beacon atop vertical fin
    k.box([0, yFinTop - 0.02, zFinTop], [0.07, 0.04, 0.09], trimMat, { lod: 1, name: 'beacon base' });
    k.ball([0, yFinTop + 0.05, zFinTop], 0.048, beaconMat, { lod: 1, detail: 0, name: 'tail beacon' });

    // Dorsal VHF blade antenna
    k.profile([0, yAnt - 0.02, zAnt], [
      [0.14, 0],
      [-0.08, 0],
      [-0.16, 0.24],
      [-0.04, 0.24],
    ], 0.022, burnt ? 'soot' : 'plastic_white', { lod: 1, rotY: -90, name: 'VHF antenna' });
  }

  if (k.lod === 0) {
    // Pitot tube under port wing / forward fuselage
    k.limb([xPitot, yPitot, zPitot], [xPitot, yPitot - 0.09, zPitot + 0.02], 0.012, metalMat, { lod: 0, seg: 5, name: 'pitot mast' });
    k.limb([xPitot, yPitot - 0.09, zPitot + 0.01], [xPitot, yPitot - 0.09, zPitot + 0.24], 0.010, c.rimMat, { lod: 0, seg: 5, name: 'pitot probe' });

    // Ventral transponder stub antenna
    k.limb([0, cfg.yBelly + 0.02, zAnt - 0.35], [0, cfg.yBelly - 0.12, zAnt - 0.38], 0.013, trimMat, { lod: 0, seg: 5, name: 'belly antenna' });

    // Boarding steps & cabin door grab handles
    for (const s of steps) {
      const sx = s.x < 0 ? -1 : 1;
      // Stirrup boarding step
      k.limb([s.x, s.yTop, s.z], [s.x + sx * 0.14, s.yStep, s.z - 0.06], 0.014, metalMat, { lod: 0, seg: 5 });
      k.limb([s.x, s.yTop, s.z + 0.16], [s.x + sx * 0.14, s.yStep, s.z + 0.12], 0.014, metalMat, { lod: 0, seg: 5 });
      k.limb([s.x + sx * 0.14, s.yStep, s.z - 0.08], [s.x + sx * 0.14, s.yStep, s.z + 0.14], 0.018, trimMat, { lod: 0, seg: 5, name: 'boarding step' });
      // Fuselage grab handle beside door
      k.limb([s.x + sx * 0.01, s.yHandleBot, s.zHandle], [s.x + sx * 0.055, s.yHandleBot + 0.04, s.zHandle], 0.012, c.rimMat, { lod: 0, seg: 5 });
      k.limb([s.x + sx * 0.055, s.yHandleBot + 0.04, s.zHandle], [s.x + sx * 0.055, s.yHandleBot + 0.24, s.zHandle], 0.012, c.rimMat, { lod: 0, seg: 5, name: 'grab handle' });
      k.limb([s.x + sx * 0.055, s.yHandleBot + 0.24, s.zHandle], [s.x + sx * 0.01, s.yHandleBot + 0.28, s.zHandle], 0.012, c.rimMat, { lod: 0, seg: 5 });
    }
  }
}

// Stepped amphibious pontoons with keel strakes, water rudders, strut ladder steps & X wire bracing
function buildFloats(k, c, yBelly) {
  const { paint, accentMat, trimMat, metalMat, rimMat, wrecked } = c;

  for (const sx of [-1, 1]) {
    const fx = sx * 1.22;
    const bent = wrecked && sx < 0;
    const fyOff = bent ? 0.08 : 0;
    const rotZ = bent ? -8 : 0;

    // Stepped pontoon: forward V-hull (z = 2.75 -> 0.15) + aft stepped hull (z = 0.16 -> -3.15)
    if (k.lod <= 1) {
      const fwdPath = [[fx, 0.24 + fyOff, 2.75], [fx, 0.24 + fyOff, 1.85], [fx, 0.24 + fyOff, 0.95], [fx, 0.24 + fyOff, 0.15]];
      const fwdSpec = [[0.10, 0.16], [0.30, 0.24], [0.32, 0.24], [0.32, 0.24]];
      k.loft(fwdPath, (i) => ovalSec(fwdSpec[i][0], fwdSpec[i][1], k.lod === 0 ? 16 : 6, 0.82, 1.0), paint, {
        smooth: true, lod: 1, caps: true, rotZ, name: 'pontoon fwd',
      });
      const aftPath = [[fx, 0.28 + fyOff, 0.15], [fx, 0.29 + fyOff, -0.85], [fx, 0.29 + fyOff, -1.95], [fx, 0.34 + fyOff, -3.15]];
      const aftSpec = [[0.30, 0.20], [0.27, 0.19], [0.22, 0.17], [0.09, 0.12]];
      k.loft(aftPath, (i) => ovalSec(aftSpec[i][0], aftSpec[i][1], k.lod === 0 ? 16 : 6, 0.85, 1.0), paint, {
        smooth: true, lod: 1, caps: true, rotZ, name: 'pontoon aft',
      });
      // Non-slip top deck walk strip + bow rubber bumper
      k.box([fx, 0.44 + fyOff, 0.20], [0.24, 0.03, 3.60], trimMat, { lod: 1, rotZ, name: 'float deck strip' });
      k.ball([fx, 0.26 + fyOff, 2.78], 0.10, trimMat, { lod: 1, squash: [0.85, 1.1, 1.2], detail: k.lod === 0 ? 1 : 0, name: 'bow bumper' });

      // Keel strake & chine rails along float bottom
      k.box([fx, 0.0 + fyOff, 1.35], [0.035, 0.04, 2.35], metalMat, { lod: 1, rotZ, name: 'float keel fwd' });
      k.box([fx, 0.09 + fyOff, -1.55], [0.030, 0.035, 2.95], metalMat, { lod: 1, rotZ, name: 'float keel aft' });
      if (k.lod === 0) {
        for (const csx of [-1, 1]) {
          k.limb([fx + csx * 0.22, 0.10 + fyOff, 2.15], [fx + csx * 0.24, 0.10 + fyOff, 0.20], 0.015, trimMat, { lod: 0, seg: 6 });
          k.limb([fx + csx * 0.20, 0.14 + fyOff, 0.15], [fx + csx * 0.14, 0.20 + fyOff, -2.50], 0.013, trimMat, { lod: 0, seg: 6 });
        }
        // Mooring cleats & tie-down rings on float deck
        for (const cz of [2.10, -1.20]) {
          k.limb([fx - 0.06, 0.48 + fyOff, cz], [fx + 0.06, 0.48 + fyOff, cz], 0.013, rimMat, { lod: 0, seg: 6, name: 'float cleat' });
          k.torus([fx, 0.47 + fyOff, cz - 0.14], 0.028, 0.010, metalMat, { axis: 'y', lod: 0, seg: 10, tubeSeg: 5, name: 'tie ring' });
        }
      }

      // Stern water rudder, pintle hinges & steering linkage horn
      k.box([fx, 0.22 + fyOff, -3.22], [0.035, 0.28, 0.12], trimMat, { lod: 1, name: 'rudder post' });
      k.box([fx, 0.10 + fyOff, -3.42], [0.022, 0.34, 0.24], accentMat, { lod: 1, rotY: bent ? 22 : 0, name: 'water rudder' });
      if (k.lod === 0) {
        for (const hy of [0.24, 0.38]) {
          k.limb([fx, hy + fyOff, -3.26], [fx, hy + fyOff, -3.32], 0.013, rimMat, { lod: 0, seg: 5, name: 'rudder hinge' });
        }
        k.limb([fx - 0.08, 0.43 + fyOff, -3.38], [fx + 0.08, 0.43 + fyOff, -3.38], 0.012, metalMat, { lod: 0, seg: 5, name: 'rudder horn' });
        k.limb([fx - 0.07, 0.43 + fyOff, -3.38], [fx - 0.07, 0.46 + fyOff, -1.60], 0.010, rimMat, { lod: 0, seg: 4 });
        k.limb([fx + 0.07, 0.43 + fyOff, -3.38], [fx + 0.07, 0.46 + fyOff, -1.60], 0.010, rimMat, { lod: 0, seg: 4 });
      }
    }

    // Far LOD2 stand-in pontoon
    const farFlPath = [[fx, 0.24, 2.75], [fx, 0.24, -0.10], [fx, 0.32, -3.15]];
    const farFlSpec = [[0.10, 0.16], [0.32, 0.24], [0.09, 0.12]];
    k.loft(farFlPath, (i) => ovalSec(farFlSpec[i][0], farFlSpec[i][1], 4, 0.85, 1.0), paint, {
      smooth: false, lodOnly: 2, caps: true, name: 'pontoon far',
    });

    // Main float struts + diagonal braces
    const yFusAttach = yBelly + 0.12 - (bent ? 0.08 : 0);
    k.limb([fx, 0.42 + fyOff, 1.35], [sx * 0.54, yFusAttach, 1.25], 0.038, metalMat, { lod: 1, seg: 6, name: 'float strut fwd' });
    k.limb([fx, 0.42 + fyOff, -0.35], [sx * 0.54, yFusAttach, -0.25], 0.038, metalMat, { lod: 1, seg: 6, name: 'float strut aft' });
    k.limb([fx, 0.42, 1.35], [sx * 0.54, yBelly + 0.12, 1.25], 0.036, metalMat, { lodOnly: 2, seg: 4, caps: false });

    if (k.lod <= 1) {
      // Boarding ladder steps on forward float strut + parallel ladder rail
      const xTop = sx * 0.54, xBot = fx, yBotS = 0.42 + fyOff, zF = 1.35, zA = 1.15;
      k.limb([fx, yBotS, zA], [xTop, yFusAttach, zA - 0.06], 0.026, metalMat, { lod: 1, seg: 5, name: 'ladder rail' });
      for (let st = 1; st <= 3; st++) {
        const t = st * 0.23;
        const sxPos = xBot + (xTop - xBot) * t;
        const syPos = yBotS + (yFusAttach - yBotS) * t;
        k.limb([sxPos, syPos, zA - 0.02], [sxPos, syPos, zF + 0.02], 0.018, trimMat, { lod: 1, seg: 5, name: 'float ladder step' });
      }
    }

    if (k.lod === 0 && !bent) {
      // Stainless X-wire bracing between struts and opposite fuselage side
      k.limb([fx, 0.44, 1.35], [sx * 0.54, yBelly + 0.12, -0.25], 0.011, rimMat, { lod: 0, seg: 4, name: 'wire brace 1' });
      k.limb([fx, 0.44, -0.35], [sx * 0.54, yBelly + 0.12, 1.25], 0.011, rimMat, { lod: 0, seg: 4, name: 'wire brace 2' });
    }
  }

  // Horizontal spreader bars & X-bracing between port and starboard floats
  k.limb([-1.20, 0.44, 1.35], [1.20, 0.44, 1.35], 0.032, trimMat, { lod: 1, seg: 6 });
  k.limb([-1.20, 0.44, -0.35], [1.20, 0.44, -0.35], 0.032, trimMat, { lod: 1, seg: 6 });
  if (k.lod === 0) {
    k.limb([-1.18, 0.44, 1.35], [1.18, 0.44, -0.35], 0.011, rimMat, { lod: 0, seg: 4, name: 'cross wire 1' });
    k.limb([1.18, 0.44, 1.35], [-1.18, 0.44, -0.35], 0.011, rimMat, { lod: 0, seg: 4, name: 'cross wire 2' });
  }
  // Ventral tail fin under aft fuselage
  k.profile([0, 0, 0], [[-3.55, yBelly + 0.30], [-2.55, yBelly + 0.46], [-3.85, yBelly + 0.55]], 0.05, accentMat, { lod: 1, rotY: -90 });
}

// Variant 1 & 4: High-wing Cessna / Floatplane
function buildSmallHighWing(k, c, isFloat) {
  const { paint, accentMat, trimMat, metalMat, tireMat, rimMat, glassMat, headMat, beaconMat, navGreenMat, wrecked, burnt, seg } = c;
  const yOff = isFloat ? 0.68 : 0;
  const yBelly = 0.60 + yOff;
  const yRoof = 1.92 + yOff;
  const yMid = (yBelly + yRoof) * 0.5;
  const yFloor = yBelly + 0.14;
  const ySill = yBelly + 0.68;
  const zNose = 3.72;
  const zFirewall = 2.02;
  const zWindTop = 1.38;
  const zCabBack = -0.35;
  const zTailEnd = -3.98;
  const propY = yBelly + 0.56;

  // 1. Fuselage: hollow cabin interior at LOD0/1 + ultra-light closed loft at LOD2
  const farPath = [
    [0, propY - 0.02, zNose - 0.02],
    [0, yMid - 0.08, zFirewall],
    [0, yMid - 0.02, zCabBack],
    [0, yMid + 0.28, zTailEnd],
  ];
  const farSpecs = [[0.24, 0.24], [0.62, 0.58], [0.62, 0.62], [0.14, 0.18]];
  k.loft(farPath, (i) => ovalSec(farSpecs[i][0], farSpecs[i][1], 4), paint, {
    smooth: false, lodOnly: 2, caps: true, name: 'fuselage hull far',
  });

  if (k.lod <= 1) {
    // Nose engine cowling loft (spinner backplate -> firewall)
    const nosePath = [
      [0, propY - 0.02, zNose - 0.02],
      [0, propY - 0.04, zNose - 0.68],
      [0, yMid - 0.08, zFirewall],
    ];
    const noseSpecs = [[0.24, 0.24, 1.0, 1.0], [0.48, 0.42, 0.9, 1.05], [0.60, 0.56, 0.85, 1.0]];
    smoothLoft(k, nosePath, (i, n) => ovalSec(...noseSpecs[i], n), paint, 'nose cowling', 16, 9, null, true);

    // Lower cabin belly tub (yBelly up to yFloor) leaving upper cabin hollow
    const tubPath = [[0, yFloor - 0.04, zFirewall + 0.02], [0, yFloor - 0.04, 0.80], [0, yFloor - 0.04, zCabBack - 0.02]];
    smoothLoft(k, tubPath, (i, n) => ovalSec(0.60, 0.13, n, 0.22, 1.0), paint, 'cabin belly tub', 14, 8, null, true);

    // Interior floor deck & aft cabin bulkhead
    k.box([0, yFloor - 0.02, (zFirewall + zCabBack) * 0.5], [1.06, 0.04, zFirewall - zCabBack - 0.08], trimMat, { lod: 1, name: 'cabin floor' });
    k.box([0, yFloor + 0.02, zCabBack + 0.02], [1.02, yRoof - yFloor - 0.16, 0.06], trimMat, { lod: 1, name: 'aft cabin bulkhead' });

    // Lower side walls (front cheek ahead of doors + sill under doors + aft rear side wall)
    for (const sx of [-1, 1]) {
      k.box([sx * 0.57, yFloor, 1.64], [0.06, ySill - yFloor, 0.72], paint, { lod: 1, name: 'fwd side cheek' });
      k.box([sx * 0.54, yFloor, 0.78], [0.05, 0.06, 0.94], paint, { lod: 1, name: 'door sill' });
      k.box([sx * 0.57, yFloor, -0.04], [0.06, ySill - yFloor, 0.62], paint, { lod: 1, name: 'aft lower wall' });
      // C-pillars & rear cabin window frames
      k.limb([sx * 0.57, ySill, zCabBack + 0.06], [sx * 0.53, yRoof - 0.08, zCabBack + 0.02], 0.042, paint, { lod: 1, seg: 6, name: 'C-pillar' });
      k.limb([sx * 0.58, ySill, 0.27], [sx * 0.54, yRoof - 0.08, 0.25], 0.036, paint, { lod: 1, seg: 6, name: 'B-pillar' });
      if (glassMat) {
        k.box([sx * 0.55, ySill + 0.02, -0.04], [0.022, 0.42, 0.52], glassMat, { lod: 1, name: 'rear cabin window' });
        if (k.lod === 0) {
          k.limb([sx * 0.56, ySill + 0.02, 0.22], [sx * 0.56, ySill + 0.02, -0.30], 0.015, trimMat, { lod: 0, seg: 5 });
        }
      }
    }

    // Aft fuselage tailcone (cab back -> tail)
    const aftPath = [[0, yMid - 0.02, zCabBack], [0, yMid + 0.14, -1.95], [0, yMid + 0.28, zTailEnd]];
    const aftSpecs = [[0.62, 0.62, 1.0, 1.0], [0.38, 0.42, 1.0, 1.0], [0.14, 0.18, 1.0, 1.0]];
    smoothLoft(k, aftPath, (i, n) => ovalSec(...aftSpecs[i], n), paint, 'aft tailcone', 12, 8, null, true);

    // Cowling nose details
    buildCowlingDetails(k, c, {
      zNose, yProp: propY, xIntake: 0.19, yIntake: propY + 0.01, zIntake: zNose - 0.08,
      chinY: propY - 0.24, chinZ: zNose - 0.26, zFirewall, yBelly, xExh: 0.15,
    });
  }

  // Roof deck & dorsal spine (shared LOD2)
  k.box([0, yRoof - 0.16, (zWindTop + zCabBack) / 2], [1.14, 0.18, zWindTop - zCabBack + 0.15], paint, { lod: 2, name: 'cabin roof' });
  k.profile([0, 0, 0], [
    [zCabBack + 0.12, yMid + 0.18],
    [zCabBack + 0.12, yRoof - 0.02],
    [-1.95, yMid + 0.48],
    [-1.95, yMid + 0.14],
  ], 0.56, paint, { lod: 2, rotY: -90, name: 'dorsal spine' });

  // Framed multi-pane windshield + wipers
  buildCockpitGlazing(k, c, {
    zBot: zFirewall - 0.02, zBotSide: zFirewall - 0.16,
    zTop: zWindTop + 0.04, zTopSide: zWindTop - 0.04,
    yBot: ySill, yTop: yRoof - 0.06,
    wHalf: 0.56, wTopHalf: 0.52,
  });

  // Accent stripe aft of cabin doors
  k.box([0, yMid - 0.06, -1.20], [0.96, 0.11, 1.50], accentMat, { lod: 1, name: 'aft stripe' });

  // 2. High wing + struts + leading-edge boots + flaps/ailerons + nav lights
  const yWing = yRoof - 0.08;
  for (const sx of [-1, 1]) {
    buildWingSide(k, sx, [
      [0.40, yWing, 0.65],
      [2.65, yWing + 0.07, 0.65],
      [5.48, yWing + 0.16, 0.52],
    ], [1.62, 1.50, 1.05], [0.22, 0.18, 0.11], paint, {
      name: 'high wing',
      deiceMat: trimMat,
      deiceSkipRoot: true,
      flaps: true,
      fairTs: [0.24, 0.46],
      fairMat: paint,
      trimMat,
      tip: true,
      tipMat: accentMat,
      navMat: sx < 0 ? beaconMat : navGreenMat,
      strobeMat: headMat,
    });

    k.limb([sx * 0.58, yBelly + 0.18, 0.68], [sx * 2.55, yWing - 0.02, 0.72], 0.034, trimMat, { lod: 1, seg: 6, name: 'wing strut' });
    k.limb([sx * 0.58, yBelly + 0.18, 0.68], [sx * 2.55, yWing - 0.02, 0.72], 0.032, trimMat, { lodOnly: 2, seg: 4, caps: false });
    if (k.lod === 0) {
      // Streamlined upper & lower strut cuffs
      k.limb([sx * 0.56, yBelly + 0.16, 0.68], [sx * 0.76, yBelly + 0.29, 0.68], 0.048, paint, { lod: 0, seg: 6 });
      k.limb([sx * 2.35, yWing - 0.14, 0.71], [sx * 2.58, yWing - 0.01, 0.72], 0.048, paint, { lod: 0, seg: 6 });
    }
  }
  k.box([0, yWing - 0.06, 0.65], [1.10, 0.18, 1.56], paint, { lod: 2, name: 'wing center' });

  // 3. Empennage
  const finTopY = isFloat ? 3.38 : 2.68;
  k.loft(
    [[0, yMid + 0.20, -2.55], [0, yMid + 0.88, -3.35], [0, finTopY, -3.86]],
    (i) => airfoilSec([1.45, 0.96, 0.64][i], [0.14, 0.10, 0.07][i], 0, true),
    paint,
    { smooth: true, lod: 1, name: 'vertical tail' }
  );
  k.loft(
    [[0, yMid + 0.20, -2.55], [0, finTopY, -3.86]],
    (i) => airfoilSec([1.45, 0.64][i], [0.14, 0.07][i], 0, false),
    paint,
    { smooth: false, lodOnly: 2, name: 'vertical tail far' }
  );
  k.box([0, finTopY - 0.08, -3.86], [0.10, 0.09, 0.64], accentMat, { lod: 1 });
  for (const sx of [-1, 1]) {
    buildWingSide(k, sx, [[0.14, yMid + 0.30, -3.45], [1.78, yMid + 0.30, -3.55]], [0.88, 0.56], [0.10, 0.07], paint, {
      camber: 0, name: 'horiz stabilizer', deiceMat: trimMat, trimMat,
    });
  }

  // 4. Undercarriage (wheels with pants OR stepped floats)
  if (!isFloat) {
    const rF = 0.19, rM = 0.23;
    const wreckedDrop = wrecked ? 0.11 : 0;
    buildWheel(k, c, 'wheel_f', 0, rF, 2.38, 0.07, tireMat, rimMat, metalMat, [0, yBelly + 0.14, 2.24], seg, {
      wheelPant: true, isNose: true,
    });
    buildWheel(k, c, 'wheel_l', wrecked ? -1.32 : -1.20, rM, 0.16, 0.085, tireMat, rimMat, metalMat, [-0.54, yBelly + 0.14 - wreckedDrop, 0.22], seg, {
      wheelPant: true, bent: wrecked,
    });
    buildWheel(k, c, 'wheel_r', 1.20, rM, 0.16, 0.085, tireMat, rimMat, metalMat, [0.54, yBelly + 0.14, 0.22], seg, {
      wheelPant: true,
    });
  } else {
    buildFloats(k, c, yBelly);
  }

  // 5. Cabin interior & doors
  buildCockpitInterior(k, c, { yFloor, zSeat: 0.72, xSeat: 0.28, dashW: 0.96, rearRows: 1, rearPitch: 0.78 });

  const drawCabinDoor = (name, sx, restDeg) => {
    const zF = 1.28, zR = 0.28;
    const xD = sx * 0.58;
    const yBot = yBelly + 0.22;
    const hLow = 0.48;
    const hWin = 0.42;
    const dLen = zF - zR;
    const zMid = (zF + zR) / 2;
    k.joint(name, { pivot: [xD, yBot + hLow * 0.5, zF], axis: [0, -sx, 0], kind: 'hinge', min: 0, max: 78, rest: restDeg }, () => {
      k.box([xD, yBot, zMid], [0.05, hLow, dLen], paint, { lod: 2, name: `${name} lower` });
      k.box([xD, yBot + hLow + hWin, zMid], [0.05, 0.10, dLen], paint, { lod: 1 });
      k.box([xD, yBot + hLow, zF - 0.04], [0.05, hWin, 0.08], paint, { lod: 1 });
      k.box([xD, yBot + hLow, zR + 0.04], [0.05, hWin, 0.08], paint, { lod: 1 });
      if (glassMat && !(wrecked && sx < 0)) {
        k.box([xD, yBot + hLow, zMid], [0.02, hWin, dLen - 0.16], glassMat, { lod: 1 });
      }
      if (k.lod === 0) {
        k.box([xD + sx * 0.032, yBot + hLow - 0.08, zR + 0.18], [0.02, 0.03, 0.14], trimMat, { lod: 0 });
      }
    });
  };
  drawCabinDoor('door_l', -1, c.st === 'abandoned' ? 42 : wrecked ? 28 : 0);
  drawCabinDoor('door_r', 1, 0);

  // 6. Surface details & nose propeller + landing light
  buildSurfaceDetails(k, c, {
    zAnt: -0.95, yAnt: yRoof - 0.05,
    zFinTop: -3.86, yFinTop: finTopY,
    xPitot: -2.25, yPitot: yWing - 0.04, zPitot: 0.72,
    yBelly,
    steps: isFloat ? [] : [
      { x: -0.58, yTop: yFloor, yStep: yFloor - 0.24, z: 0.65, zHandle: 0.16, yHandleBot: ySill - 0.18 },
      { x: 0.58, yTop: yFloor, yStep: yFloor - 0.24, z: 0.65, zHandle: 0.16, yHandleBot: ySill - 0.18 },
    ],
  });

  buildProp(k, c, 'prop_nose', [0, propY, zNose], 0.94, isFloat ? 3 : 2, 0.18, 0.42, true);
  k.box([0, yBelly + 0.34, zNose - 0.04], [0.22, 0.14, 0.06], trimMat, { lod: 1 });
  k.box([0, yBelly + 0.36, zNose - 0.01], [0.14, 0.09, 0.04], headMat, { lod: 1, name: 'landing light' });
  k.point('light_head', [0, yBelly + 0.40, zNose + 0.02], [0, -0.1, 1], { kind: 'light', cone: 24 });

  k.point('seat_driver', [-0.28, yBelly + 0.24, 0.72], [0, 0, 1]);
  k.point('seat_front', [0.28, yBelly + 0.24, 0.72], [0, 0, 1]);
  k.point('enter_l', [-1.45, 0, 0.75], [1, 0, 0]);
  k.point('enter_r', [1.45, 0, 0.75], [-1, 0, 0]);
}

// Variant 2: Twin-engine propeller aircraft (Beech Baron / Cessna 310 style)
function buildTwinProp(k, c) {
  const { paint, accentMat, trimMat, metalMat, tireMat, rimMat, glassMat, headMat, beaconMat, navGreenMat, wrecked, burnt, seg } = c;
  const yBelly = 0.56, yRoof = 2.02, yMid = (yBelly + yRoof) * 0.5;
  const yFloor = yBelly + 0.20;
  const ySill = yMid + 0.04;

  // 1. Sleek twin-engine fuselage: far closed loft at LOD2, hollow cabin at LOD0/1
  const farPath = [
    [0, yBelly + 0.46, 4.86],
    [0, yMid - 0.06, 2.75],
    [0, yMid + 0.04, -1.10],
    [0, yMid + 0.36, -4.85],
  ];
  const farSpec = [[0.14, 0.14], [0.72, 0.64], [0.74, 0.70], [0.14, 0.18]];
  k.loft(farPath, (i) => ovalSec(farSpec[i][0], farSpec[i][1], 4), paint, {
    smooth: false, lodOnly: 2, caps: true, name: 'twin fuselage far',
  });

  if (k.lod <= 1) {
    // Nose cone up to windshield base (z = 4.86 -> 2.86)
    const nosePath = [[0, yBelly + 0.46, 4.86], [0, yBelly + 0.48, 4.10], [0, yMid - 0.06, 2.86]];
    const noseSpec = [[0.14, 0.14], [0.46, 0.38], [0.72, 0.58]];
    smoothLoft(k, nosePath, (i, n) => ovalSec(noseSpec[i][0], noseSpec[i][1], n, 0.92, 0.96), paint, 'twin nose', 14, 9, null, true);

    // Lower cabin belly tub (z = 2.86 -> -1.65)
    const tubPath = [[0, yFloor - 0.04, 2.88], [0, yFloor - 0.04, 0.60], [0, yFloor - 0.04, -1.67]];
    smoothLoft(k, tubPath, (i, n) => ovalSec(0.74, 0.16, n, 0.22, 1.0), paint, 'twin belly tub', 12, 8, null, true);
    k.box([0, yFloor - 0.02, 0.60], [1.34, 0.04, 4.50], trimMat, { lod: 1, name: 'twin cabin floor' });
    k.box([0, yFloor + 0.02, -1.64], [1.28, yRoof - yFloor - 0.18, 0.06], trimMat, { lod: 1, name: 'twin aft bulkhead' });

    // Lower cabin side walls + window pillars + upper roof crown
    for (const sx of [-1, 1]) {
      const xW = sx * 0.72;
      // Lower wall runs from 2.86 to -1.65 with cutouts for door_r (z=1.18, w=0.74) and door_l (z=-1.25, w=0.74)
      const lowerSpans = sx > 0
        ? [[1.56, 2.86], [-1.65, 0.80]]
        : [[-0.87, 2.86], [-1.65, -1.62]];
      for (const [z0, z1] of lowerSpans) {
        if (z1 - z0 > 0.05) {
          k.box([xW, yFloor, (z0 + z1) * 0.5], [0.06, ySill - yFloor, z1 - z0], paint, { lod: 1, name: 'cabin lower wall' });
        }
      }
      // Door sill bar under doors (offset inboard & below door bottom)
      k.box([xW - sx * 0.03, yFloor, sx > 0 ? 1.18 : -1.25], [0.05, 0.07, 0.72], paint, { lod: 1, name: 'door sill' });

      // Window pillars & cockpit side window + 3 cabin side windows
      const winStarts = sx > 0 ? [0.60, -0.25, -1.10] : [1.45, 0.60, -0.20];
      const pillars = sx > 0
        ? [[2.10, 2.22], [0.62, 0.78], [-0.23, -0.02], [-1.08, -0.86], [-1.66, -1.48]]
        : [[2.10, 2.22], [1.47, 1.64], [0.62, 0.80], [-0.18, 0.02], [-1.66, -0.84]];
      for (const [p0, p1] of pillars) {
        if (p1 - p0 > 0.04) {
          k.box([xW - sx * 0.01, ySill, (p0 + p1) * 0.5], [0.06, yRoof - ySill - 0.10, p1 - p0], paint, { lod: 1, name: 'cabin pillar' });
        }
      }
      if (glassMat) {
        // Cockpit side window
        k.box([xW - sx * 0.01, ySill + 0.03, 2.42], [0.022, 0.44, 0.56], glassMat, { lod: 1, name: 'cockpit side glass' });
        for (const wz of winStarts) {
          k.box([xW - sx * 0.01, ySill + 0.04, wz - 0.24], [0.022, 0.34, 0.48], glassMat, { lod: 1, name: 'cabin window' });
          if (k.lod === 0) {
            k.limb([xW + sx * 0.01, ySill + 0.04, wz], [xW + sx * 0.01, ySill + 0.04, wz - 0.48], 0.014, trimMat, { lod: 0, seg: 5 });
          }
        }
      }
    }
    // Twin cabin roof deck
    k.box([0, yRoof - 0.14, 0.25], [1.34, 0.14, 3.85], paint, { lod: 1, name: 'twin cabin roof' });

    // Aft fuselage tailcone (-1.65 -> -4.85)
    const aftPath = [[0, yMid + 0.04, -1.65], [0, yMid + 0.18, -3.20], [0, yMid + 0.36, -4.85]];
    const aftSpec = [[0.74, 0.70], [0.42, 0.46], [0.14, 0.18]];
    smoothLoft(k, aftPath, (i, n) => ovalSec(aftSpec[i][0], aftSpec[i][1], n, 1.0, 0.96), paint, 'twin aft fuselage', 12, 8, null, true);
  }

  // Framed multi-pane windshield + wipers
  buildCockpitGlazing(k, c, {
    zBot: 2.86, zBotSide: 2.68,
    zTop: 2.16, zTopSide: 2.04,
    yBot: ySill, yTop: yRoof - 0.04,
    wHalf: 0.68, wTopHalf: 0.58,
  });

  // Low fuselage cheatline running below door sills
  k.box([0, yBelly + 0.14, -0.10], [1.54, 0.11, 5.10], accentMat, { lod: 1, name: 'cheatline' });

  // 2. Low wing with dihedral + sculpted twin engine nacelles + intakes + exhaust stacks + 3-blade props
  for (const sx of [-1, 1]) {
    buildWingSide(k, sx, [
      [0.58, yBelly + 0.18, 0.45],
      [2.20, yBelly + 0.28, 0.42],
      [6.38, yBelly + 0.62, 0.25],
    ], [2.25, 1.85, 1.05], [0.28, 0.22, 0.12], paint, {
      name: 'low wing',
      deiceMat: trimMat,
      deiceSkipRoot: true,
      flaps: true,
      fairTs: [0.36, 0.54],
      fairMat: paint,
      trimMat,
      tip: true,
      tipMat: accentMat,
      navMat: sx < 0 ? beaconMat : navGreenMat,
      strobeMat: headMat,
    });

    const nx = sx * 2.20, ny = yBelly + 0.36;
    const nacPath = [[nx, ny, 2.28], [nx, ny, 1.75], [nx, ny, 0.45], [nx, ny, -0.75]];
    const nacSpec = [[0.24, 0.24], [0.38, 0.36], [0.40, 0.38], [0.22, 0.20]];
    smoothLoft(k, nacPath, (i, n) => ovalSec(nacSpec[i][0], nacSpec[i][1], n), paint, 'engine nacelle', 12, 8, [0, 2, 3]);

    // Sculpted nacelle intakes + lower oil cooler scoop + twin exhaust stacks
    if (k.lod <= 1) {
      for (const isx of [-1, 1]) {
        k.box([nx + isx * 0.17, ny - 0.04, 2.16], [0.13, 0.10, 0.08], trimMat, { lod: 1, name: 'nacelle intake bezel' });
        k.box([nx + isx * 0.17, ny - 0.03, 2.21], [0.09, 0.07, 0.06], burnt ? 'soot' : 'gun_black', { lod: 1, name: 'nacelle intake' });
      }
      k.box([nx, ny - 0.26, 2.00], [0.22, 0.12, 0.32], paint, { lod: 1, name: 'nacelle chin scoop' });
      k.box([nx, ny - 0.24, 2.14], [0.16, 0.07, 0.08], burnt ? 'soot' : 'gun_black', { lod: 1 });
      if (k.lod === 0) {
        for (const esx of [-1, 1]) {
          k.limb([nx + esx * 0.28, ny - 0.18, 1.45], [nx + esx * 0.32, ny - 0.25, 0.85], 0.025, rimMat, { lod: 0, seg: 6, name: 'nacelle exhaust' });
        }
      }
    }

    buildProp(k, c, sx < 0 ? 'prop_l' : 'prop_r', [nx, ny, 2.30], 0.88, 3, 0.18, 0.42, sx < 0);
  }

  // 3. Tail fin + horizontal stabilizer + de-ice boots
  k.loft(
    [[0, yMid + 0.28, -3.15], [0, yMid + 1.15, -4.05], [0, 3.28, -4.75]],
    (i) => airfoilSec([1.85, 1.20, 0.78][i], [0.16, 0.11, 0.08][i], 0, true),
    paint,
    { smooth: true, lod: 1, name: 'tail fin' }
  );
  k.loft(
    [[0, yMid + 0.28, -3.15], [0, 3.28, -4.75]],
    (i) => airfoilSec([1.85, 0.78][i], [0.16, 0.08][i], 0, false),
    paint,
    { smooth: false, lodOnly: 2, name: 'tail fin far' }
  );
  for (const sx of [-1, 1]) {
    buildWingSide(k, sx, [[0.14, yMid + 0.36, -4.15], [2.25, yMid + 0.42, -4.38]], [1.10, 0.66], [0.12, 0.08], paint, {
      camber: 0, name: 'horiz tail', deiceMat: trimMat, trimMat,
    });
  }

  // 4. Retractable tricycle gear (with wrecked port gear collapse)
  const wreckedDrop = wrecked ? 0.12 : 0;
  buildWheel(k, c, 'wheel_f', 0, 0.22, 3.62, 0.08, tireMat, rimMat, metalMat, [0, yBelly + 0.18, 3.55], seg, {
    isNose: true, retractJoint: 'gear_f', retractAxis: [-1, 0, 0], retractMax: 92,
  });
  buildWheel(k, c, 'wheel_l', wrecked ? -2.30 : -2.20, 0.26, 0.12, 0.095, tireMat, rimMat, metalMat, [-2.20, yBelly + 0.26 - wreckedDrop, 0.18], seg, {
    bent: wrecked, retractJoint: 'gear_l', retractAxis: [-1, 0, 0], retractMax: 88,
  });
  buildWheel(k, c, 'wheel_r', 2.20, 0.26, 0.12, 0.095, tireMat, rimMat, metalMat, [2.20, yBelly + 0.26, 0.18], seg, {
    retractJoint: 'gear_r', retractAxis: [-1, 0, 0], retractMax: 88,
  });

  // 5. Cockpit + 4 rear passenger seats & doors
  buildCockpitInterior(k, c, { yFloor, zSeat: 1.95, xSeat: 0.30, dashW: 1.12, rearRows: 2, rearPitch: 0.95 });

  const drawSideDoor = (name, sx, zPos, restDeg) => {
    const xD = sx * 0.73;
    const yBot = yBelly + 0.28;
    const h = 0.96, w = 0.74;
    k.joint(name, { pivot: [xD, yBot + h * 0.5, zPos + w / 2], axis: [0, -sx, 0], kind: 'hinge', min: 0, max: 80, rest: restDeg }, () => {
      k.box([xD, yBot, zPos], [0.055, h, w], paint, { lod: 2, name });
      if (glassMat && !(wrecked && sx < 0)) k.box([xD + sx * 0.026, yBot + 0.46, zPos], [0.025, 0.34, 0.42], glassMat, { lod: 1 });
      if (k.lod === 0) k.box([xD + sx * 0.044, yBot + 0.38, zPos - w * 0.3], [0.02, 0.035, 0.14], trimMat, { lod: 0 });
    });
  };
  drawSideDoor('door_l', -1, -1.25, c.st === 'abandoned' ? 48 : wrecked ? 28 : 0);
  drawSideDoor('door_r', 1, 1.18, 0);

  // 6. Surface details & nose landing light
  buildSurfaceDetails(k, c, {
    zAnt: -0.35, yAnt: yRoof - 0.04,
    zFinTop: -4.75, yFinTop: 3.28,
    xPitot: -3.20, yPitot: yBelly + 0.24, zPitot: 0.55,
    yBelly,
    steps: [
      { x: -0.72, yTop: yFloor, yStep: yFloor - 0.30, z: -1.32, zHandle: -1.72, yHandleBot: ySill - 0.14 },
      { x: 0.72, yTop: yFloor, yStep: yFloor - 0.30, z: 1.10, zHandle: 0.72, yHandleBot: ySill - 0.14 },
    ],
  });

  k.box([0, yBelly + 0.32, 4.78], [0.20, 0.14, 0.08], headMat, { lod: 1 });
  k.point('light_head', [0, yBelly + 0.38, 4.86], [0, -0.08, 1], { kind: 'light', cone: 24 });

  k.point('seat_driver', [-0.30, yBelly + 0.30, 1.95], [0, 0, 1]);
  k.point('seat_front', [0.30, yBelly + 0.30, 1.95], [0, 0, 1]);
  k.point('enter_l', [-1.55, 0, -1.25], [1, 0, 0]);
  k.point('enter_r', [1.55, 0, 1.18], [-1, 0, 0]);
}

// Hollowed rear turbofan nacelle (outer cowl + chrome intake lip + dark inner ring + spinner & fan blades + exhaust cone)
function buildTurbofanPod(k, c, sx, ex, ey) {
  const { paint, trimMat, metalMat, rimMat, burnt, wrecked, seg } = c;
  const darkMat = burnt ? 'soot' : 'gun_black';

  // Pylon
  k.limb([sx * 0.68, ey - 0.04, -3.90], [ex - sx * 0.20, ey, -3.90], 0.14, paint, { lod: 1, seg: 6, name: 'engine pylon' });

  // Far LOD2 closed nacelle stand-in
  const farNacPath = [[ex, ey, -2.65], [ex, ey, -4.60], [ex, ey, -5.25]];
  const farNacSpec = [[0.36, 0.36], [0.38, 0.38], [0.26, 0.26]];
  k.loft(farNacPath, (i) => ovalSec(farNacSpec[i][0], farNacSpec[i][1], 4), paint, {
    smooth: false, lodOnly: 2, caps: true, name: 'turbofan nacelle far',
  });

  if (k.lod <= 1) {
    // Open-ended outer cowl barrel (caps: false so intake and exhaust remain hollow!)
    const nacPath = [[ex, ey, -2.72], [ex, ey, -3.20], [ex, ey, -4.60], [ex, ey, -5.18]];
    const nacSpec = [[0.37, 0.37], [0.40, 0.40], [0.38, 0.38], [0.28, 0.28]];
    k.loft(nacPath, (i) => ovalSec(nacSpec[i][0], nacSpec[i][1], k.lod === 0 ? 14 : 9), paint, {
      smooth: true, lod: 1, caps: false, name: 'turbofan nacelle',
    });

    // Chrome intake lip ring + dark inner intake ring + recessed fan face backing
    k.torus([ex, ey, -2.70], 0.305, 0.065, rimMat, { axis: 'z', lod: 1, seg: k.lod === 0 ? 16 : 10, tubeSeg: 6, name: 'intake chrome lip' });
    k.torus([ex, ey, -2.86], 0.255, 0.048, darkMat, { axis: 'z', lod: 1, seg: k.lod === 0 ? 14 : 9, tubeSeg: 5, name: 'intake inner ring' });
    k.limb([ex, ey, -3.14], [ex, ey, -3.20], 0.29, darkMat, { lod: 1, seg: Math.min(seg, 12), name: 'fan backing' });

    // Spinner & radial fan blades inside intake
    k.limb([ex, ey, -3.14], [ex, ey, -2.80], 0.088, rimMat, { rEnd: 0.018, lod: 1, seg: 10, name: 'turbofan spinner' });
    const nBlades = k.lod === 0 ? 10 : 6;
    for (let b = 0; b < nBlades; b++) {
      if (wrecked && sx < 0 && (b === 1 || b === 2)) continue;
      const a = (b * Math.PI * 2) / nBlades;
      const dx = Math.cos(a), dy = Math.sin(a);
      k.limb([ex + dx * 0.06, ey + dy * 0.06, -3.02], [ex + dx * 0.25, ey + dy * 0.25, -3.04], 0.016, metalMat, {
        lod: 1, rEnd: 0.022, seg: 4, name: 'fan blade',
      });
    }

    // Aft exhaust nozzle ring + protruding exhaust tailcone
    k.torus([ex, ey, -5.18], 0.225, 0.052, darkMat, { axis: 'z', lod: 1, seg: k.lod === 0 ? 14 : 9, tubeSeg: 5, name: 'exhaust nozzle ring' });
    k.limb([ex, ey, -5.12], [ex, ey, -5.22], 0.21, trimMat, { lod: 1, seg: 10 });
    k.limb([ex, ey, -5.12], [ex, ey, -5.48], 0.135, metalMat, { rEnd: 0.024, lod: 1, seg: 10, name: 'exhaust cone' });
  }
}

// Variant 3: Business Jet (Learjet / Citation style)
function buildBizjet(k, c) {
  const { paint, accentMat, trimMat, metalMat, tireMat, rimMat, glassMat, headMat, beaconMat, navGreenMat, wrecked, burnt, seg } = c;
  const yBelly = 0.62, yRoof = 2.40, yMid = (yBelly + yRoof) * 0.5;
  const yFloor = yBelly + 0.22;
  const ySill = yMid + 0.08;

  // 1. Sleek pressurized fuselage: far closed loft at LOD2, hollow cockpit & executive cabin at LOD0/1
  const farPath = [
    [0, yBelly + 0.44, 7.56],
    [0, yMid - 0.14, 5.20],
    [0, yMid, 3.60],
    [0, yMid, -2.50],
    [0, yMid + 0.34, -7.40],
  ];
  const farSpec = [[0.10, 0.10], [0.80, 0.74], [0.92, 0.90], [0.92, 0.90], [0.16, 0.22]];
  k.loft(farPath, (i) => ovalSec(farSpec[i][0], farSpec[i][1], 4), paint, {
    smooth: false, lodOnly: 2, caps: true, name: 'bizjet fuselage far',
  });

  if (k.lod <= 1) {
    // Pointed radome & forward nose up to windshield base (z = 7.56 -> 5.65)
    const nosePath = [[0, yBelly + 0.44, 7.56], [0, yBelly + 0.58, 6.70], [0, yMid - 0.14, 5.65]];
    const noseSpec = [[0.10, 0.10], [0.44, 0.40], [0.78, 0.66]];
    smoothLoft(k, nosePath, (i, n) => ovalSec(noseSpec[i][0], noseSpec[i][1], n, 0.88, 1.0), paint, 'bizjet nose', 14, 9, null, true);

    // Lower cabin belly tub (z = 5.65 -> -2.45) leaving cockpit + cabin hollow above yFloor
    const tubPath = [[0, yFloor - 0.04, 5.65], [0, yFloor - 0.04, 3.60], [0, yFloor - 0.04, -2.45]];
    const tubRx = [0.78, 0.91, 0.91];
    smoothLoft(k, tubPath, (i, n) => ovalSec(tubRx[i], 0.18, n, 0.22, 1.0), paint, 'bizjet belly tub', 14, 9, null, true);
    k.box([0, yFloor - 0.02, 1.60], [1.62, 0.04, 7.90], trimMat, { lod: 1, name: 'bizjet floor' });
    k.box([0, yFloor + 0.02, -2.44], [1.60, yRoof - yFloor - 0.22, 0.06], trimMat, { lod: 1, name: 'bizjet aft bulkhead' });

    // Cabin side walls + 6 oval/framed windows per side + airstair door cutout
    for (const sx of [-1, 1]) {
      const xW = sx * 0.88;
      // Lower wall below window sills (port side leaves doorway gap z = 3.34..4.10)
      if (sx < 0) {
        k.box([xW, yFloor, 4.86], [0.06, ySill - yFloor, 1.52], paint, { lod: 1, name: 'bizjet lower wall fwd L' });
        k.box([xW + 0.03, yFloor, 3.72], [0.05, 0.035, 0.72], paint, { lod: 1, name: 'airstair sill' });
        k.box([xW, yFloor, 0.44], [0.06, ySill - yFloor, 5.80], paint, { lod: 1, name: 'bizjet lower wall aft L' });
      } else {
        k.box([xW, yFloor, 1.55], [0.06, ySill - yFloor, 8.10], paint, { lod: 1, name: 'bizjet lower wall R' });
      }

      // Upper cabin pillars between the 6 cabin windows (z = 3.0, 2.0, 1.0, 0.0, -1.0, -2.0) + cockpit side window
      const pillars = sx < 0
        ? [[4.10, 4.62], [3.22, 3.34], [2.22, 2.78], [1.22, 1.78], [0.22, 0.78], [-0.78, -0.22], [-1.78, -1.22], [-2.46, -2.22]]
        : [[3.22, 4.62], [2.22, 2.78], [1.22, 1.78], [0.22, 0.78], [-0.78, -0.22], [-1.78, -1.22], [-2.46, -2.22]];
      for (const [p0, p1] of pillars) {
        if (p1 - p0 > 0.04) {
          k.box([xW - sx * 0.01, ySill, (p0 + p1) * 0.5], [0.06, yRoof - ySill - 0.16, p1 - p0], paint, { lod: 1, name: 'bizjet pillar' });
        }
      }
      if (glassMat) {
        // Cockpit side window
        k.box([xW - sx * 0.04, ySill + 0.04, 5.02], [0.022, 0.46, 0.72], glassMat, { lod: 1, name: 'cockpit side glass' });
        for (const wz of [3.0, 2.0, 1.0, 0.0, -1.0, -2.0]) {
          k.box([xW - sx * 0.01, ySill + 0.06, wz], [0.022, 0.34, 0.44], glassMat, { lod: 1, name: 'oval window' });
          if (k.lod === 0) {
            k.limb([xW + sx * 0.015, ySill + 0.06, wz - 0.22], [xW + sx * 0.015, ySill + 0.06, wz + 0.22], 0.014, trimMat, { lod: 0, seg: 5 });
          }
        }
      }
    }
    // Pressurized cabin roof crown (z = 4.68 -> -2.45)
    k.box([0, yRoof - 0.18, 1.12], [1.62, 0.18, 7.12], paint, { lod: 1, name: 'bizjet cabin roof' });

    // Aft fuselage tailcone (-2.45 -> -7.40)
    const aftPath = [[0, yMid, -2.45], [0, yMid + 0.14, -5.20], [0, yMid + 0.34, -7.40]];
    const aftSpec = [[0.92, 0.90], [0.64, 0.66], [0.16, 0.22]];
    smoothLoft(k, aftPath, (i, n) => ovalSec(aftSpec[i][0], aftSpec[i][1], n), paint, 'bizjet aft fuselage', 14, 9, null, true);
  }

  // 4-pane wrap-around cockpit glazing + wipers
  buildCockpitGlazing(k, c, {
    zBot: 5.65, zBotSide: 5.32,
    zTop: 4.68, zTopSide: 4.46,
    yBot: ySill, yTop: yRoof - 0.06,
    wHalf: 0.78, wTopHalf: 0.66,
    multiMullion: true,
  });

  k.box([0, yMid - 0.14, 0.20], [1.86, 0.12, 8.40], accentMat, { lod: 1, name: 'accent cheatline' });

  // 2. Swept low wings + heated metal leading edges + flaps/ailerons/fairings + upturned winglets
  for (const sx of [-1, 1]) {
    buildWingSide(k, sx, [
      [0.65, yBelly + 0.20, 0.60],
      [3.50, yBelly + 0.38, -0.45],
      [7.12, yBelly + 0.62, -1.85],
    ], [3.30, 2.15, 1.10], [0.32, 0.22, 0.12], paint, {
      name: 'swept wing',
      deiceMat: metalMat,
      deiceSkipRoot: true,
      flaps: true,
      fairTs: [0.22, 0.42, 0.62],
      fairMat: paint,
      trimMat,
    });
    k.loft(
      [[sx * 7.05, yBelly + 0.60, -1.85], [sx * 7.24, yBelly + 1.38, -2.25]],
      (i) => airfoilSec([1.08, 0.56][i], [0.10, 0.06][i], 0, true),
      accentMat,
      { smooth: true, lod: 1, name: 'winglet' }
    );
    if (k.lod <= 1) {
      k.ball([sx * 7.22, yBelly + 1.36, -2.20], 0.058, sx < 0 ? beaconMat : navGreenMat, { lod: 1, detail: 0, name: 'winglet nav' });
    }
  }

  // 3. Rear fuselage-mounted hollowed turbofan pods
  for (const sx of [-1, 1]) {
    buildTurbofanPod(k, c, sx, sx * 1.24, yMid + 0.26);
  }

  // 4. Swept T-tail (continuous horizontal stabilizer at top — zero center crossing)
  k.loft(
    [[0, yRoof - 0.10, -4.10], [0, 3.35, -5.40], [0, 4.35, -6.55]],
    (i) => airfoilSec([2.55, 1.85, 1.35][i], [0.22, 0.16, 0.12][i], 0, true),
    paint,
    { smooth: true, lod: 1, name: 'T-tail fin' }
  );
  k.loft(
    [[0, yRoof - 0.10, -4.10], [0, 4.35, -6.55]],
    (i) => airfoilSec([2.55, 1.35][i], [0.22, 0.12][i], 0, false),
    paint,
    { smooth: false, lodOnly: 2, name: 'T-tail fin far' }
  );
  for (const sx of [-1, 1]) {
    buildWingSide(k, sx, [[0.34, 4.26, -6.32], [2.45, 4.22, -6.95]], [1.26, 0.72], [0.13, 0.08], paint, {
      camber: 0, name: 'T-tail stab', deiceMat: metalMat, trimMat,
    });
  }
  k.box([0, 4.20, -6.35], [0.72, 0.14, 1.24], paint, { lod: 2, name: 'T-tail bullet' });

  // 5. Retractable tricycle gear
  const wreckedDrop = wrecked ? 0.14 : 0;
  buildWheel(k, c, 'wheel_f', 0, 0.22, 5.85, 0.08, tireMat, rimMat, metalMat, [0, yBelly + 0.16, 5.75], seg, {
    isNose: true, retractJoint: 'gear_f', retractAxis: [-1, 0, 0], retractMax: 92,
  });
  buildWheel(k, c, 'wheel_l', wrecked ? -1.56 : -1.45, 0.30, -0.35, 0.11, tireMat, rimMat, metalMat, [-1.15, yBelly + 0.24 - wreckedDrop, -0.30], seg, {
    bent: wrecked, retractJoint: 'gear_l', retractAxis: [0, 0, 1], retractMax: 88,
  });
  buildWheel(k, c, 'wheel_r', 1.45, 0.30, -0.35, 0.11, tireMat, rimMat, metalMat, [1.15, yBelly + 0.24, -0.30], seg, {
    retractJoint: 'gear_r', retractAxis: [0, 0, -1], retractMax: 88,
  });

  // 6. Cockpit + 4-seat executive club cabin & port airstair door
  buildCockpitInterior(k, c, { yFloor, zSeat: 4.35, xSeat: 0.34, dashW: 1.24, rearRows: 2, rearPitch: 1.55, clubSeats: true });

  const xD = -0.88, yBot = yBelly + 0.26, zDoor = 3.72, dH = 1.12, dW = 0.76;
  k.joint('door_l', { pivot: [xD, yBot, zDoor], axis: [0, 0, 1], kind: 'hinge', min: 0, max: 115, rest: c.st === 'abandoned' ? 95 : wrecked ? 35 : 0 }, () => {
    k.box([xD, yBot, zDoor], [0.07, dH, dW], paint, { lod: 2, name: 'airstair door' });
    if (k.lod <= 1) {
      for (let s = 0; s < 3; s++) {
        k.box([xD + 0.04, yBot + 0.18 + s * 0.28, zDoor], [0.06, 0.04, dW * 0.72], trimMat, { lod: 1 });
      }
      if (k.lod === 0) {
        // Folding airstair handrails
        k.limb([xD + 0.04, yBot + 0.10, zDoor - dW * 0.38], [xD + 0.04, yBot + dH - 0.10, zDoor - dW * 0.38], 0.015, rimMat, { lod: 0, seg: 5 });
        k.limb([xD + 0.04, yBot + 0.10, zDoor + dW * 0.38], [xD + 0.04, yBot + dH - 0.10, zDoor + dW * 0.38], 0.015, rimMat, { lod: 0, seg: 5 });
      }
    }
  });

  // 7. Surface details & wing-root landing lights
  buildSurfaceDetails(k, c, {
    zAnt: 1.10, yAnt: yRoof - 0.04,
    zFinTop: -6.55, yFinTop: 4.35,
    xPitot: -0.62, yPitot: yBelly + 0.56, zPitot: 5.95,
    yBelly,
    steps: [
      { x: -0.88, yTop: yFloor, yStep: yFloor - 0.34, z: 3.64, zHandle: 3.24, yHandleBot: ySill - 0.16 },
    ],
  });

  for (const sx of [-1, 1]) {
    k.box([sx * 1.10, yBelly + 0.24, 1.55], [0.22, 0.14, 0.08], headMat, { lod: 1 });
  }
  k.point('light_head', [0, yBelly + 0.28, 6.20], [0, -0.08, 1], { kind: 'light', cone: 26 });

  k.point('seat_driver', [-0.34, yBelly + 0.34, 4.35], [0, 0, 1]);
  k.point('seat_front', [0.34, yBelly + 0.34, 4.35], [0, 0, 1]);
  k.point('enter_l', [-1.75, 0, 3.72], [1, 0, 0]);
  k.point('enter_r', [1.75, 0, 3.72], [-1, 0, 0]);
}

// Variant-aware dirt, scorch & rust dress (hugging surface contours with >= 12 mm clearance, never floating)
function buildStateDress(k, c) {
  if (k.lod !== 0) return;
  const { v, dirty, wrecked, burnt } = c;
  const isFloat = v === 'floatplane';
  const yBase = v === 'bizjet' ? 0.62 : v === 'twin_prop' ? 0.56 : 0.60 + (isFloat ? 0.68 : 0);
  if (dirty) {
    if (isFloat) {
      for (const sx of [-1, 1]) k.box([sx * 1.22, 0.43, 0.45], [0.26, 0.03, 1.45], 'soil', { lod: 0 });
    } else {
      k.box([0, yBase - 0.04, 0.40], [0.74, 0.04, 1.50], 'soil', { lod: 0, rotY: 6 });
    }
  }
  if (wrecked) {
    const zEng = v === 'bizjet' ? -3.80 : v === 'twin_prop' ? 1.20 : 2.65;
    const xEng = v === 'bizjet' ? -1.24 : v === 'twin_prop' ? -2.20 : -0.18;
    const yEng = v === 'bizjet' ? 1.88 : v === 'twin_prop' ? 0.96 : yBase + 0.58;
    k.box([xEng, yEng, zEng], [0.42, 0.24, 0.95], 'soot', { lod: 0, rotY: 14 });
    k.box([0.28, yBase + 0.04, 0.85], [0.44, 0.14, 0.90], 'rust', { lod: 0, rotY: -12 });
  }
  if (burnt) {
    const zRust = v === 'bizjet' ? 6.10 : 2.95;
    k.box([0, yBase + 0.34, zRust], [0.42, 0.08, 0.90], 'rust', { lod: 0 });
  }
}

export function build(k, p) {
  const v = ['cessna', 'twin_prop', 'bizjet', 'floatplane'].includes(p.variant) ? p.variant : 'cessna';
  const st = p.state || 'clean';
  const burnt = st === 'burnt';
  const wrecked = st === 'wrecked';
  const dirty = st === 'dirty';
  const seg = [12, 8, 5][k.lod];

  const cleanPaint = k.pick(['plastic_white', 'car_3', 'car_2', 'plastic_yellow', 'car_1', 'tan'], 'aircraft paint');
  const cleanAccent = cleanPaint === 'plastic_white' || cleanPaint === 'car_3'
    ? k.pick(['plastic_red', 'car_2', 'car_11', 'plastic_orange'], 'aircraft accent')
    : 'plastic_white';

  const paint = burnt ? 'soot' : cleanPaint;
  const accentMat = burnt ? 'soot' : cleanAccent;
  const trimMat = burnt ? 'soot' : 'gun_black';
  const metalMat = burnt ? 'soot' : wrecked ? 'rust' : 'metal';
  const tireMat = burnt ? 'soot' : 'tire';
  const rimMat = burnt ? 'soot' : 'chrome';
  const propMat = burnt ? 'soot' : 'gun_black';
  const propTipMat = burnt ? 'soot' : 'plastic_yellow';
  const spinnerMat = burnt ? 'soot' : v === 'twin_prop' ? 'chrome' : accentMat;
  const glassMat = burnt ? null : (dirty || wrecked) ? 'glass_dark' : 'glass_clear';
  const lightsOn = !!p.lights_on && !burnt && !wrecked;
  const headMat = burnt ? 'soot' : lightsOn ? 'lamp_glow' : 'lens';
  const beaconMat = burnt ? 'soot' : lightsOn ? 'light_red' : 'plastic_red';
  const navGreenMat = burnt ? 'soot' : lightsOn ? 'plastic_green' : 'metal_dark';
  const seatMat = burnt ? 'soot' : 'gun_black';

  const c = {
    v, st, burnt, wrecked, dirty, seg, lightsOn,
    paint, accentMat, trimMat, metalMat, tireMat, rimMat,
    propMat, propTipMat, spinnerMat, glassMat, headMat, beaconMat, navGreenMat, seatMat,
  };

  if (v === 'cessna') buildSmallHighWing(k, c, false);
  else if (v === 'floatplane') buildSmallHighWing(k, c, true);
  else if (v === 'twin_prop') buildTwinProp(k, c);
  else if (v === 'bizjet') buildBizjet(k, c);

  buildStateDress(k, c);
}
