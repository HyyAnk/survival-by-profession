// Ground vehicle (kit v2, docs/item-models.md): Military Transport & Fighter Jet (turboprop_cargo, jet_cargo, fighter).
// Frame: ground vehicle_large — y = 0 at tyres, centred on X & Z, nose faces +Z, -X = port, +X = starboard.
export const meta = {
  id: 'cargo_plane',
  kit: 2,
  group: 'vehicle_large',
  title: 'Military transport & fighter jet',
  status: 'review',
  author: 'antigravity',
  params: {
    variant: { list: ['turboprop_cargo', 'jet_cargo', 'fighter'] },
    state: { list: ['clean', 'dirty', 'abandoned', 'wrecked', 'burnt'] },
    lights_on: { bool: true },
  },
  defaults: { variant: 'turboprop_cargo', state: 'clean', lights_on: true, seed: 1 },
  anchors: ['seat_driver', 'cargo', 'enter_l', 'light_head'],
  samples: [
    { name: 'turboprop_cargo · clean', variant: 'turboprop_cargo', state: 'clean', lights_on: true, seed: 1 },
    { name: 'jet_cargo · clean', variant: 'jet_cargo', state: 'clean', lights_on: true, seed: 2 },
    { name: 'fighter · clean', variant: 'fighter', state: 'clean', lights_on: true, seed: 3 },
    { name: 'turboprop_cargo · abandoned', variant: 'turboprop_cargo', state: 'abandoned', lights_on: false, seed: 4 },
    { name: 'fighter · wrecked', variant: 'fighter', state: 'wrecked', lights_on: false, seed: 5 },
    { name: 'jet_cargo · burnt', variant: 'jet_cargo', state: 'burnt', lights_on: false, seed: 6 },
  ],
};

function ovalSec(rx, ry, n = 12, squashTop = 1.0, squashBot = 1.0) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    pts.push([ca * rx, sa * ry * (sa >= 0 ? squashTop : squashBot)]);
  }
  return pts;
}

function chineSec(rx, ry, n = 14, squashTop = 0.98, squashBot = 0.84) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const xWiden = sa < -0.15 ? 1.0 + Math.min(0.08, -sa * 0.08) : 1.0;
    const yScale = sa >= 0 ? squashTop : squashBot * (1.0 - 0.12 * (1.0 - Math.abs(ca)));
    pts.push([ca * rx * xWiden, sa * ry * yScale]);
  }
  return pts;
}

function airfoilSec(chord, thick, camber = 0.14, detail = true) {
  const le = chord * 0.5, te = -chord * 0.5, t = Math.max(0.025, thick * 0.5);
  if (!detail) return [[le, 0], [0, t], [te, 0], [0, -t * 0.65]];
  return [
    [le, 0],
    [le * 0.56, t * (0.92 + camber)],
    [-le * 0.14, t * (0.94 + camber)],
    [te, 0.015],
    [te, -0.015],
    [-le * 0.14, -t * (0.64 - camber * 0.2)],
    [le * 0.56, -t * (0.72 - camber * 0.2)],
  ];
}

function smoothLoft(k, path, secFn, mat, name, segNear = 16, segMid = 9, farIdx = null, caps = true) {
  const nNear = k.lod === 0 ? segNear : segMid;
  k.loft(path, (i) => secFn(i, nNear), mat, { smooth: true, lod: 1, caps, name });
  const fp = farIdx ? farIdx.map((idx) => path[idx]) : path;
  k.loft(fp, (i) => secFn(farIdx ? farIdx[i] : i, 4), mat, { smooth: false, lodOnly: 2, caps: true, name: `${name} far` });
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

// Wing leading-edge de-ice boots / slats, flap-track canoe fairings, control surface seams & nav lights
function buildWingControlDetails(k, c, sx, cfg) {
  const { trimMat, metalMat, paint, accentMat, beaconMat, navGreenMat } = c;
  const { spans, leBoots, canoeXs, tipPos, yAt, zLeAt, zTeAt, chordAt, slatMode = false } = cfg;

  if (k.lod <= 1) {
    // Wingtip navigation light
    k.ball(tipPos, 0.13, sx < 0 ? beaconMat : navGreenMat, { lod: 1, detail: 0, name: 'nav light' });

    // Flap-track canoe fairings under trailing edge
    for (const cx of canoeXs) {
      const cy = yAt(cx) - 0.16;
      const zTe = zTeAt(cx);
      const len = Math.max(1.2, chordAt(cx) * 0.42);
      k.limb([sx * cx, cy, zTe + len * 0.48], [sx * cx, cy - 0.04, zTe - len * 0.52], 0.13, paint, {
        lod: 1, rEnd: 0.035, seg: k.lod === 0 ? 8 : 5, name: 'flap track fairing',
      });
    }

    // Leading-edge de-ice boots or deployed/stepped slats (rounded leading tube proud of wing edge)
    for (const [x0, x1] of leBoots) {
      const rBoot = slatMode ? 0.11 : 0.09;
      const mat = slatMode ? metalMat : trimMat;
      const offZ = slatMode ? 0.14 : 0.07;
      const offY = slatMode ? -0.03 : 0.0;
      k.limb(
        [sx * x0, yAt(x0) + offY, zLeAt(x0) + offZ],
        [sx * x1, yAt(x1) + offY, zLeAt(x1) + offZ],
        rBoot,
        mat,
        { lod: 0, rEnd: rBoot * 0.78, seg: 7, name: slatMode ? 'leading edge slat' : 'de-ice boot' }
      );
    }
  }

  if (k.lod === 0) {
    // Distinct flap & aileron trailing-edge panels + actuator hinges (offset below/aft so zero coplanar)
    for (const segInfo of spans) {
      const [x0, x1, kind] = segInfo;
      const xm = (x0 + x1) * 0.5;
      const ym = yAt(xm);
      const zm = zTeAt(xm);
      const mat = kind === 'aileron' ? accentMat : metalMat;
      const pA = [sx * x0, ym - 0.03, zTeAt(x0) - 0.18];
      const pB = [sx * x1, ym - 0.03, zTeAt(x1) - 0.18];
      k.limb(pA, pB, 0.065, mat, { lod: 0, seg: 6, name: kind });
      // Actuator hinge rib on inboard & outboard end
      for (const hx of [x0 + 0.25, x1 - 0.25]) {
        const hy = yAt(hx);
        const hz = zTeAt(hx);
        k.limb([sx * hx, hy - 0.08, hz + 0.22], [sx * hx, hy - 0.06, hz - 0.24], 0.032, trimMat, { lod: 0, seg: 5, name: 'flap hinge' });
      }
    }
  }
}

// Heavy aircraft landing gear with wheel well bays, open doors, oleo struts, chrome pistons, V torque links, and multi-wheel bogies
function buildLandingGear(k, c, cfg) {
  const { name, x, yR, z, rTube, topAttach, seg, cols = 1, tandem = false, axles = 1, nose = false, well = null, bayDoors = null, cant = 0 } = cfg;
  const { tireMat, rimMat, metalMat, trimMat, paint, headMat, burnt, wrecked } = c;
  const rMid = yR - rTube;
  const wHalf = rTube * 0.74;
  const xSpan = cols > 1 ? rTube * 2.25 : 0;

  // Wrecked state: nose gear collapses/folds back under nose or main gear cants outward while keeping tyres >= y=0
  const isNoseCollapse = wrecked && nose;
  const isMainCant = wrecked && !nose && cant !== 0;
  const effAttach = topAttach;
  const wheelY = isNoseCollapse ? Math.min(topAttach[1] - 0.16, yR + 0.24) : isMainCant && cant < 0 ? yR + 0.06 : yR;
  const wheelX = isMainCant ? x + cant * 0.24 : x;
  const wheelZ = isNoseCollapse ? z - 0.32 : z;

  const doorSuffix = name === 'wheel_f' ? 'f' : name === 'wheel_l' ? 'l' : 'r';
  const gearName = `gear_${doorSuffix}`;
  const gearAxis = nose ? [1, 0, 0] : x < 0 ? [0, 0, 1] : [0, 0, -1];
  const gearMax = nose ? 92 : 88;

  // Open wheel well cavity + hinged bay doors
  if (well && k.lod <= 1) {
    k.box(well.at, well.size, 'gun_black', { lod: 1, name: `${name} well` });
  }
  if (bayDoors && bayDoors.length) {
    bayDoors.forEach((d, di) => {
      const doorJoint = bayDoors.length === 1
        ? `gear_door_${doorSuffix}`
        : `gear_door_${doorSuffix}${di === 0 ? 'l' : 'r'}`;
      const doorAxis = d.at[0] <= 0 ? [0, 0, 1] : [0, 0, -1];
      const doorPivot = [d.at[0], d.at[1] + d.size[1] * 0.5, d.at[2]];
      k.joint(doorJoint, { pivot: doorPivot, axis: doorAxis, kind: 'hinge', min: 0, max: 88, rest: 0 }, () => {
        if (k.lod <= 1) {
          k.box(d.at, d.size, paint, { lod: 1, rotY: d.rotY || 0, name: `${name} bay door` });
          if (k.lod === 0) {
            k.box([d.at[0] + (d.inOff || 0), d.at[1] + 0.03, d.at[2]], [Math.max(0.025, d.size[0] * 0.65), Math.max(0.025, d.size[1] * 0.76), Math.max(0.025, d.size[2] * 0.84)], metalMat, {
              lod: 0, rotY: d.rotY || 0, name: `${name} door inner`,
            });
            k.limb(d.at, effAttach, 0.028, trimMat, { lod: 0, seg: 5, name: `${name} door stay` });
          }
        }
      });
    });
  }

  k.joint(gearName, { pivot: effAttach, axis: gearAxis, kind: 'hinge', min: 0, max: gearMax, rest: 0 }, () => {
    // Main oleo strut (upper barrel + chrome lower piston)
    const midPt = [
      (wheelX + effAttach[0]) * 0.5,
      wheelY + (effAttach[1] - wheelY) * 0.46,
      (wheelZ + effAttach[2]) * 0.5,
    ];
    const strutR = Math.max(0.045, rTube * 0.44);
    k.limb(midPt, effAttach, strutR, trimMat, { lod: 1, seg: k.lod === 0 ? 8 : 6, name: `${name} oleo upper` });
    k.limb([wheelX, wheelY, wheelZ], midPt, strutR * 0.72, burnt ? 'soot' : 'chrome', { lod: 1, seg: k.lod === 0 ? 8 : 6, name: `${name} oleo piston` });
    k.limb([wheelX, wheelY, wheelZ], effAttach, strutR * 0.88, metalMat, { lodOnly: 2, seg: 4, caps: false, name: `${name} strut far` });

    // Drag brace + V torque links + steering fork / taxi lamp at LOD0
    if (k.lod === 0) {
      const braceTop = [effAttach[0] * 0.88, effAttach[1] - 0.12, effAttach[2] + (nose ? -0.45 : 0.45)];
      k.limb(midPt, braceTop, strutR * 0.48, metalMat, { lod: 0, seg: 6, name: `${name} drag brace` });
      if (cfg.retractStrutFrom) {
        k.limb(cfg.retractStrutFrom, [wheelX - (x < 0 ? -0.10 : 0.10), wheelY + 0.14, wheelZ], 0.022, metalMat, { lod: 0, seg: 6, name: 'main retraction strut' });
      }
      const kZ = nose ? -strutR * 2.2 : strutR * 2.2;
      const knee = [wheelX, wheelY + (effAttach[1] - wheelY) * 0.36, wheelZ + kZ];
      k.limb([wheelX, wheelY + strutR * 1.4, wheelZ], knee, 0.026, metalMat, { lod: 0, seg: 5, name: `${name} torque link lower` });
      k.limb(midPt, knee, 0.026, metalMat, { lod: 0, seg: 5, name: `${name} torque link upper` });
      if (nose) {
        // Steering yoke collar + taxi lamp
        const axHalf = Math.max(wHalf * 0.9, xSpan * 0.65);
        k.limb([wheelX - axHalf, wheelY, wheelZ], [wheelX + axHalf, wheelY, wheelZ], strutR * 0.55, trimMat, { lod: 0, seg: 6, name: 'nose axle' });
        k.limb([wheelX, wheelY + strutR * 1.8, wheelZ + strutR * 1.2], [wheelX, wheelY + strutR * 1.8, wheelZ + strutR * 1.85], 0.075, headMat, { lod: 0, seg: 8, name: 'taxi lamp' });
      }
    }

    // Spinning wheel assembly
    k.joint(name, { pivot: [wheelX, wheelY, wheelZ], axis: [1, 0, 0], kind: 'spin' }, () => {
      const nAx = axles > 1 ? axles : (tandem ? 2 : 1);
      const zOffs = nAx === 3 ? [-yR * 2.15, 0, yR * 2.15] : nAx === 2 ? [-yR * 1.15, yR * 1.15] : [0];
      const xOffs = cols === 2 ? [-xSpan * 0.5, xSpan * 0.5] : [0];
      // Far LOD2 single wheel cylinder
      k.limb([wheelX - Math.max(wHalf, xSpan * 0.6), wheelY, wheelZ], [wheelX + Math.max(wHalf, xSpan * 0.6), wheelY, wheelZ], yR, tireMat, {
        lodOnly: 2, seg: 5, caps: false, name: `${name} far`,
      });

      for (const dz of zOffs) {
        for (const dx of xOffs) {
          const wx = wheelX + dx, wz = wheelZ + dz;
          const tSeg = k.lod === 0 ? (nAx === 1 && cols === 1 ? 20 : 16) : 8;
          const tTube = k.lod === 0 ? (nAx === 1 && cols === 1 ? 8 : 7) : 4;
          if (!burnt || !wrecked) {
            k.torus([wx, wheelY, wz], rMid, rTube, tireMat, {
              axis: 'x', lod: 1, seg: tSeg, tubeSeg: tTube, name: `${name} tyre`,
            });
          } else {
            k.torus([wx, wheelY, wz], rMid * 0.85, rTube * 0.65, 'soot', {
              axis: 'x', lod: 1, seg: 8, tubeSeg: 4, name: `${name} burnt rim`,
            });
          }
          const hubR = Math.max(0.06, rMid - rTube * 0.22);
          k.limb([wx - wHalf * 0.65, wheelY, wz], [wx + wHalf * 0.65, wheelY, wz], hubR, rimMat, {
            lod: 1, seg: k.lod === 0 ? 10 : 6, name: `${name} hub`,
          });
          if (k.lod === 0) {
            k.limb([wx - wHalf * 0.72, wheelY, wz], [wx + wHalf * 0.72, wheelY, wz], hubR * 0.56, trimMat, {
              lod: 0, seg: 8, name: `${name} brake drum`,
            });
            if (nAx === 1 && cols === 1) {
              for (let si = 0; si < 5; si++) {
                const sa = (si / 5) * Math.PI * 2;
                k.limb(
                  [wx + wHalf * 0.58, wheelY, wz],
                  [wx + wHalf * 0.58, wheelY + Math.sin(sa) * hubR * 0.88, wz + Math.cos(sa) * hubR * 0.88],
                  0.014,
                  metalMat,
                  { lod: 0, seg: 4, name: `${name} spoke` }
                );
              }
            }
          }
        }
      }
      if (nAx > 1 && k.lod <= 1) {
        k.box([wheelX, wheelY - 0.08, wheelZ], [Math.max(0.14, xSpan * 0.36), 0.16, zOffs[zOffs.length - 1] - zOffs[0]], trimMat, {
          lod: 1, name: `${name} bogie beam`,
        });
      }
    });
  });
}

// Multi-pane framed greenhouse cockpit for transport aircraft (turboprop_cargo & jet_cargo)
function buildTransportCockpit(k, c, cfg) {
  const { trimMat, metalMat, seatMat, glassMat, lightsOn, burnt, wrecked } = c;
  const { zDeck, yDeck, wDeck, zWindBot, yWindBot, zWindTop, yWindTop, wTop, zSideBack } = cfg;
  const screenMat = burnt ? 'soot' : (lightsOn && !wrecked) ? 'screen_on' : 'screen_off';

  // Cockpit interior (LOD0/1 visible through clear greenhouse glazing)
  if (k.lod <= 1) {
    // Flight deck floor, rear bulkhead & instrument glare shield
    k.box([0, yDeck - 0.14, (zSideBack + zWindBot) * 0.5], [wDeck, 0.14, zWindBot - zSideBack], trimMat, { lod: 1, name: 'cockpit floor' });
    k.box([0, yDeck, zSideBack + 0.06], [wDeck * 0.92, 1.35, 0.12], metalMat, { lod: 1, name: 'cockpit bulkhead' });
    k.box([0, yDeck + 0.44, zWindBot - 0.34], [wDeck * 0.84, 0.24, 0.52], trimMat, { lod: 1, name: 'glare shield' });

    // Dual pilot seats with angled backs & headrests
    const xPilot = wDeck * 0.27;
    for (const sx of [-1, 1]) {
      const px = sx * xPilot;
      const zs = zSideBack + 0.62;
      k.box([px, yDeck + 0.04, zs], [0.54, 0.14, 0.50], seatMat, { lod: 1, name: 'pilot seat cushion' });
      k.profile([px, 0, 0], [
        [zs - 0.26, yDeck + 0.14],
        [zs - 0.18, yDeck + 0.14],
        [zs - 0.32, yDeck + 0.88],
        [zs - 0.40, yDeck + 0.88],
      ], 0.48, seatMat, { lod: 1, rotY: -90, name: 'pilot seat back' });
      k.box([px, yDeck + 0.86, zs - 0.35], [0.28, 0.22, 0.12], seatMat, { lod: 1, name: 'pilot headrest' });

      if (k.lod === 0) {
        // Control yoke column & horn
        k.limb([px, yDeck + 0.05, zs + 0.42], [px, yDeck + 0.54, zs + 0.32], 0.032, metalMat, { lod: 0, seg: 6, name: 'yoke column' });
        k.limb([px - 0.16, yDeck + 0.55, zs + 0.31], [px + 0.16, yDeck + 0.55, zs + 0.31], 0.024, trimMat, { lod: 0, seg: 6, name: 'yoke grip' });
      }
    }

    // Center pedestal & glowing avionics MFDs
    k.box([0, yDeck + 0.04, zSideBack + 0.82], [0.34, 0.46, 0.72], trimMat, { lod: 1, name: 'center pedestal' });
    if (k.lod === 0) {
      for (const mx of [-0.62, -0.26, 0.26, 0.62]) {
        k.box([mx * (wDeck / 2.3), yDeck + 0.44, zWindBot - 0.64], [0.24, 0.18, 0.04], screenMat, { lod: 0, name: 'avionics MFD' });
      }
      // Throttle levers
      for (const tx of [-0.08, -0.02, 0.04, 0.10]) {
        k.limb([tx, yDeck + 0.50, zSideBack + 0.82], [tx, yDeck + 0.64, zSideBack + 0.86], 0.015, metalMat, { lod: 0, seg: 5, name: 'throttle lever' });
      }
    }
  }

  // Greenhouse roof crown above cockpit
  k.loft(
    [[0, yWindTop + 0.16, zWindTop - 0.04], [0, yWindTop + 0.22, zSideBack]],
    (i) => ovalSec(i === 0 ? wTop * 0.52 : wDeck * 0.56, i === 0 ? 0.24 : 0.28, k.lod === 0 ? 8 : 6, 1.0, 0.35),
    c.paint,
    { smooth: true, lod: 1, name: 'cockpit roof' }
  );

  // Multi-pane curved greenhouse glass & mullions
  if (glassMat) {
    k.loft(
      [[0, yWindBot + 0.04, zWindBot], [0, yWindTop + 0.02, zWindTop], [0, yWindTop + 0.04, zSideBack + 0.08]],
      (i) => ovalSec([wDeck * 0.50, wTop * 0.50, wDeck * 0.54][i], [0.34, 0.32, 0.48][i], k.lod === 2 ? 4 : 10, 1.0, 0.45),
      glassMat,
      { smooth: k.lod < 2, lod: 1, caps: false, name: 'cockpit greenhouse glass' }
    );
  }

  // Windshield mullions, eyebrow window frames & wipers (using k.limb for crisp round zero-coplanar frames)
  if (k.lod <= 1) {
    const mullR = 0.042;
    const zMid = (zWindBot + zWindTop) * 0.5;
    const yMid = (yWindBot + yWindTop) * 0.5 + 0.12;
    // Center post + left/right A & B pillars
    k.limb([0, yWindBot + 0.16, zWindBot + 0.06], [0, yWindTop + 0.24, zWindTop + 0.02], mullR, trimMat, { lod: 1, seg: 6, name: 'center mullion' });
    for (const sx of [-1, 1]) {
      k.limb([sx * wDeck * 0.34, yWindBot + 0.12, zWindBot - 0.08], [sx * wTop * 0.36, yWindTop + 0.20, zWindTop - 0.04], mullR, trimMat, { lod: 1, seg: 6, name: 'A-pillar' });
      k.limb([sx * wDeck * 0.49, yWindBot + 0.06, zWindBot - 0.55], [sx * wTop * 0.49, yWindTop + 0.14, zWindTop - 0.32], mullR, trimMat, { lod: 1, seg: 6, name: 'B-pillar' });
      k.limb([sx * wDeck * 0.52, yWindBot + 0.04, zSideBack + 0.12], [sx * wDeck * 0.52, yWindTop + 0.14, zSideBack + 0.12], mullR, trimMat, { lod: 1, seg: 6, name: 'C-pillar' });
      // Eyebrow window lower rail & lower windshield sill
      k.limb([0, yWindTop + 0.08, zWindTop + 0.10], [sx * wTop * 0.46, yWindTop + 0.04, zWindTop - 0.22], mullR * 0.85, trimMat, { lod: 1, seg: 6, name: 'eyebrow frame' });
      k.limb([0, yWindBot + 0.16, zWindBot + 0.06], [sx * wDeck * 0.50, yWindBot + 0.04, zSideBack + 0.12], mullR * 0.95, trimMat, { lod: 1, seg: 6, name: 'windshield sill' });
    }
    if (k.lod === 0) {
      // Windshield wipers + cracked glass lines in wrecked state
      for (const sx of [-1, 1]) {
        k.limb([sx * wDeck * 0.20, yWindBot + 0.16, zWindBot + 0.05], [sx * wDeck * 0.30, yMid + 0.14, zMid + 0.05], 0.018, trimMat, { lod: 0, seg: 5, name: 'wiper' });
        if (wrecked) {
          k.limb([sx * wDeck * 0.12, yWindBot + 0.24, zWindBot + 0.04], [sx * wDeck * 0.32, yWindTop + 0.06, zWindTop + 0.02], 0.015, trimMat, { lod: 0, seg: 4, name: 'glass crack' });
          k.limb([sx * wDeck * 0.28, yWindBot + 0.22, zWindBot - 0.04], [sx * wDeck * 0.10, yMid + 0.16, zMid + 0.04], 0.014, trimMat, { lod: 0, seg: 4, name: 'glass crack' });
        }
      }
    }
  }
}

// Hollow rear cargo bay with structural ring ribs, paratroop benches, roller tracks, actuator rams, and exterior jump doors
function buildCargoRampAndBay(k, c, cfg) {
  const { yFloor, zBayF, zBayR, wBay, hBay, rampLen, paint, trimMat, metalMat, seg } = cfg;
  const { lightsOn, burnt, wrecked, st } = c;
  const restRamp = st === 'abandoned' ? 21 : wrecked ? 12 : 0;
  const restDoor = st === 'abandoned' ? 46 : wrecked ? 24 : 0;
  const bayLen = zBayF - zBayR;
  const zMid = (zBayF + zBayR) * 0.5;
  const benchMat = burnt ? 'soot' : 'olive';
  const lampMat = burnt ? 'soot' : (lightsOn && !wrecked) ? 'lamp_glow' : 'lens';

  // Hollow rear cargo floor, walls & ceiling (connecting forward fuselage & tailcone cleanly)
  if (k.lod <= 1) {
    k.box([0, yFloor - 0.16, zMid], [wBay - 0.28, 0.16, bayLen - 0.04], trimMat, { lod: 1, name: 'cargo floor' });
    for (const sx of [-1, 1]) {
      k.box([sx * (wBay * 0.5 - 0.02), yFloor, zMid], [0.24, hBay, bayLen - 0.04], paint, { lod: 1, name: 'cargo outer hull' });
      k.box([sx * (wBay * 0.5 - 0.15), yFloor + 0.04, zMid], [0.06, hBay - 0.12, bayLen - 0.12], metalMat, { lod: 1, name: 'cargo inner wall' });
    }
    k.box([0, yFloor + hBay, zMid], [wBay + 0.18, 0.22, bayLen], paint, { lod: 1, name: 'cargo ceiling' });

    // Structural fuselage ring ribs inside the hollow cargo bay (lod: 1)
    const nRibs = 6;
    for (let i = 0; i < nRibs; i++) {
      const rz = zBayF - 0.35 - (i / (nRibs - 1)) * (bayLen - 0.70);
      for (const sx of [-1, 1]) {
        k.box([sx * (wBay * 0.5 - 0.21), yFloor + 0.04, rz], [0.08, hBay - 0.14, 0.10], trimMat, { lod: 1, name: 'bay ring rib' });
      }
      k.box([0, yFloor + hBay - 0.10, rz], [wBay - 0.44, 0.10, 0.10], trimMat, { lod: 1, name: 'bay ceiling rib' });
    }

    // Fold-down paratroop side benches along both bay walls
    for (const sx of [-1, 1]) {
      const bx = sx * (wBay * 0.5 - 0.42);
      k.box([bx, yFloor + 0.46, zMid], [0.40, 0.07, bayLen - 0.85], benchMat, { lod: 1, name: 'paratroop bench' });
      if (k.lod === 0) {
        for (let i = 0; i < 4; i++) {
          const lz = zBayF - 0.6 - (i / 3) * (bayLen - 1.2);
          k.limb([bx - sx * 0.12, yFloor + 0.02, lz], [bx - sx * 0.12, yFloor + 0.46, lz], 0.024, trimMat, { lod: 0, seg: 5, name: 'bench leg' });
        }
      }
    }

    // Cargo floor roller tracks
    for (const rx of [-0.62, 0.62]) {
      k.box([rx, yFloor + 0.005, zMid], [0.16, 0.035, bayLen - 0.25], metalMat, { lod: 1, name: 'roller track' });
      if (k.lod === 0) {
        const nRoll = 9;
        for (let i = 0; i < nRoll; i++) {
          const rz = zBayF - 0.3 - (i / (nRoll - 1)) * (bayLen - 0.6);
          k.limb([rx - 0.06, yFloor + 0.045, rz], [rx + 0.06, yFloor + 0.045, rz], 0.022, 'chrome', { lod: 0, seg: 5, name: 'floor roller' });
        }
      }
    }

    // Hydraulic ramp actuator rams along aft bay walls
    for (const sx of [-1, 1]) {
      const ax = sx * (wBay * 0.5 - 0.26);
      k.limb([ax, yFloor + 1.45, zBayR + 0.95], [ax, yFloor + 0.72, zBayR + 0.24], 0.055, trimMat, { lod: 1, seg: 6, name: 'ramp actuator barrel' });
      k.limb([ax, yFloor + 0.72, zBayR + 0.24], [ax, yFloor + 0.16, zBayR - 0.28], 0.032, burnt ? 'soot' : 'chrome', { lod: 1, seg: 6, name: 'ramp actuator rod' });
    }

    // Interior ceiling cargo lights (placed between ribs, offset cleanly below ceiling rib)
    for (const lz of [zBayF - 0.75, zBayR + 0.75]) {
      k.box([0, yFloor + hBay - 0.16, lz], [0.32, 0.05, 0.16], lampMat, { lod: 1, name: 'bay dome lamp' });
    }

    // Exterior port & starboard paratroop jump doors with wind deflectors & steps
    const zJump = zBayR + 1.45;
    for (const sx of [-1, 1]) {
      const jx = sx * (wBay * 0.5 + 0.12);
      k.box([jx, yFloor + 0.18, zJump], [0.05, 1.82, 0.96], trimMat, { lod: 0, name: 'jump door frame' });
      k.box([jx + sx * 0.015, yFloor + 0.24, zJump], [0.04, 1.70, 0.84], paint, { lod: 0, name: 'jump door leaf' });
      if (c.glassMat) {
        k.limb([jx + sx * 0.025, yFloor + 1.38, zJump], [jx + sx * 0.045, yFloor + 1.38, zJump], 0.14, c.glassMat, { lod: 0, seg: 8, name: 'jump door porthole' });
      }
      if (k.lod === 0) {
        // Angled wind deflector vane ahead of jump door + boarding step below
        k.box([jx + sx * 0.12, yFloor + 0.24, zJump + 0.54], [0.22, 1.56, 0.04], metalMat, { lod: 0, rotY: sx * 24, name: 'wind deflector' });
        k.box([jx + sx * 0.14, yFloor - 0.06, zJump], [0.22, 0.04, 0.62], trimMat, { lod: 0, name: 'paratroop step' });
      }
    }
  }

  // Far LOD2 stand-in shell for cargo bay section so fuselage reads continuous from afar
  k.box([0, yFloor, zMid], [wBay + 0.14, hBay + 0.12, bayLen], paint, { lodOnly: 2, skip: ['-y'], name: 'cargo bay far' });

  // Lowering rear cargo ramp (axis [-1, 0, 0]: +theta lowers -Z rear edge toward y=0 tarmac)
  k.joint('ramp', { pivot: [0, yFloor, zBayR], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 22, rest: restRamp }, () => {
    k.box([0, yFloor - 0.16, zBayR - rampLen * 0.5], [wBay - 0.22, 0.16, rampLen], paint, { lod: 2, name: 'cargo ramp' });
    if (k.lod <= 1) {
      k.box([0, yFloor + 0.01, zBayR - rampLen * 0.5], [wBay - 0.42, 0.03, rampLen - 0.18], metalMat, { lod: 1, name: 'ramp deck' });
      for (const sx of [-1, 1]) {
        k.box([sx * (wBay * 0.5 - 0.18), yFloor + 0.02, zBayR - rampLen * 0.5], [0.09, 0.26, rampLen - 0.2], trimMat, { lod: 1, name: 'ramp side rail' });
      }
      if (k.lod === 0) {
        for (const rx of [-0.62, 0.62]) {
          k.box([rx, yFloor + 0.045, zBayR - rampLen * 0.48], [0.14, 0.025, rampLen - 0.35], 'chrome', { lod: 0, name: 'ramp roller track' });
        }
        // Ramp traction cleats (center strip between roller tracks, zero Y/X overlap)
        for (let i = 0; i < 6; i++) {
          const cz = zBayR - 0.4 - (i / 5) * (rampLen - 0.8);
          k.box([0, yFloor + 0.042, cz], [0.95, 0.02, 0.05], trimMat, { lod: 0, name: 'ramp cleat' });
        }
      }
    }
  });

  // Upper tail clamshell cargo door (axis [-1, 0, 0]: +theta swings forward edge UP into aft bay)
  k.joint('cargo_door', { pivot: [0, yFloor + hBay, zBayR - rampLen * 0.72], axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 52, rest: restDoor }, () => {
    k.box([0, yFloor + hBay - 0.16, zBayR - rampLen * 0.36], [wBay - 0.24, 0.16, rampLen * 0.72], paint, { lod: 1, name: 'upper cargo door' });
    k.box([0, yFloor + hBay - 0.16, zBayR - rampLen * 0.36], [wBay - 0.24, 0.16, rampLen * 0.72], paint, { lodOnly: 2, skip: ['-y', '+y'], name: 'upper cargo door far' });
    if (k.lod === 0) {
      for (const sx of [-0.8, 0, 0.8]) {
        k.box([sx, yFloor + hBay - 0.20, zBayR - rampLen * 0.36], [0.07, 0.04, rampLen * 0.64], trimMat, { lod: 0, name: 'cargo door rib' });
      }
    }
  });
}

function buildTurboprop(k, c, name, pivot, rBlade, seg) {
  const { propMat, propTipMat, spinnerMat, metalMat, wrecked } = c;
  const [px, py, pz] = pivot;
  k.joint(name, { pivot: [px, py, pz], axis: [0, 0, 1], kind: 'spin' }, () => {
    k.limb([px, py, pz - 0.10], [px, py, pz + 0.68], 0.35, spinnerMat, { lod: 1, rEnd: 0.045, seg: Math.min(seg, 10), name: `${name} spinner` });
    if (k.lod === 0) {
      k.limb([px, py, pz - 0.04], [px, py, pz + 0.24], 0.37, metalMat, { lod: 0, rEnd: 0.34, seg: 10, name: `${name} hub collar` });
    }
    // Far LOD2: crossed blades + spinner cone
    k.limb([px - rBlade, py, pz + 0.12], [px + rBlade, py, pz + 0.12], 0.11, propMat, { lodOnly: 2, seg: 4, caps: false });
    k.limb([px, py - rBlade, pz + 0.12], [px, py + rBlade, pz + 0.12], 0.11, propMat, { lodOnly: 2, seg: 4, caps: false });

    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      const dx = Math.cos(ang), dy = Math.sin(ang);
      const sx = -dy, sy = dx; // tangential scimitar sweep
      const broken = wrecked && i === 0;
      const bent = wrecked && i === 2;
      const bLen = broken ? rBlade * 0.42 : rBlade;
      const tipLen = 0.26;
      const r0 = 0.15, rMid = bLen * 0.56, r1 = bLen - tipLen;
      const p0 = [px + dx * r0, py + dy * r0, pz + 0.12];
      const pMid = [px + dx * rMid + sx * 0.04, py + dy * rMid + sy * 0.04, pz + 0.12];
      const p1 = [px + dx * r1 + sx * (bent ? 0.22 : 0.10), py + dy * r1 + sy * (bent ? 0.22 : 0.10), pz + (bent ? -0.18 : 0.11)];

      if (k.lod === 0) {
        // Blade root pitch cuff + wide paddle mid-section + swept outer blade
        k.limb(p0, [px + dx * 0.42, py + dy * 0.42, pz + 0.12], 0.085, metalMat, { lod: 0, rEnd: 0.105, seg: 6, name: `${name} cuff` });
        k.limb([px + dx * 0.40, py + dy * 0.40, pz + 0.12], pMid, 0.125, propMat, { lod: 0, rEnd: 0.135, seg: 6, name: `${name} paddle` });
        k.limb(pMid, p1, 0.132, propMat, { lod: 0, rEnd: 0.095, seg: 6, name: `${name} blade` });
        if (!broken) {
          const p2 = [px + dx * bLen + sx * (bent ? 0.34 : 0.15), py + dy * bLen + sy * (bent ? 0.34 : 0.15), pz + (bent ? -0.34 : 0.09)];
          k.limb(p1, p2, 0.095, propTipMat, { lod: 0, rEnd: 0.068, seg: 6, name: `${name} tip` });
        }
      } else {
        k.limb(p0, p1, 0.11, propMat, { lod: 1, rEnd: 0.085, seg: 5, name: `${name} blade` });
      }
    }
  });
}

function buildTurbopropCargo(k, c) {
  const { paint, accentMat, trimMat, metalMat, tireMat, rimMat, glassMat, headMat, beaconMat, navGreenMat, wrecked, burnt, seg } = c;
  const yFloor = 1.24, yMid = 3.25, yWing = 4.92;

  // 1. Tactical transport fuselage: sloped nose brow so cockpit glazing stays completely open/visible
  const fwdPath = [
    [0, yMid - 0.72, 14.85],
    [0, yMid - 0.56, 14.15],
    [0, yMid - 0.34, 12.95],
    [0, yMid + 0.06, 10.65],
    [0, yMid + 0.08, 4.50],
    [0, yMid + 0.08, -2.42],
  ];
  const fwdSpecs = [[0.42, 0.38], [0.98, 0.88], [1.62, 1.38], [2.15, 2.18], [2.16, 2.20], [2.15, 2.20]];
  smoothLoft(k, fwdPath, (i, n) => chineSec(fwdSpecs[i][0], fwdSpecs[i][1], n, 0.96, 0.88), paint, 'cargo fuselage', 16, 9, [0, 5]);

  // Upswept aft tailcone above cargo bay
  const aftPath = [[0, 4.42, -2.40], [0, 4.48, -7.80], [0, 4.58, -14.70]];
  const aftSpecs = [[2.08, 1.12], [1.56, 0.96], [0.42, 0.54]];
  smoothLoft(k, aftPath, (i, n) => ovalSec(aftSpecs[i][0], aftSpecs[i][1], n, 1.0, 0.78), paint, 'aft tailcone', 12, 7, [0, 2]);

  // Black weather radome tip, chin FLIR sensor ball turret & dorsal aerial refueling probe
  k.loft(
    [[0, yMid - 0.74, 14.92], [0, yMid - 0.62, 14.40]],
    (i) => ovalSec([0.24, 0.74][i], [0.22, 0.68][i], k.lod === 0 ? 12 : 8),
    trimMat,
    { smooth: true, lod: 1, name: 'nose radome' }
  );
  if (k.lod <= 1) {
    // Chin FLIR sensor ball turret
    k.limb([0, yFloor + 0.72, 13.55], [0, yFloor + 0.48, 13.55], 0.14, trimMat, { lod: 1, seg: 6, name: 'FLIR pylon' });
    k.ball([0, yFloor + 0.38, 13.55], 0.22, trimMat, { lod: 1, detail: k.lod === 0 ? 1 : 0, name: 'FLIR turret' });
    k.ball([0, yFloor + 0.38, 13.73], 0.08, burnt ? 'soot' : 'lens', { lod: 0, detail: 0, name: 'FLIR optic' });

    // Dorsal aerial refueling probe above cockpit roof
    k.box([0, yMid + 1.98, 11.75], [0.22, 0.20, 1.45], paint, { lod: 1, name: 'refuel probe pylon' });
    k.limb([0, yMid + 2.08, 12.25], [0, yMid + 2.18, 14.95], 0.055, metalMat, { lod: 1, rEnd: 0.036, seg: 6, name: 'refuel probe boom' });
    k.limb([0, yMid + 2.18, 14.95], [0, yMid + 2.18, 15.18], 0.042, burnt ? 'soot' : 'chrome', { lod: 0, rEnd: 0.025, seg: 6, name: 'refuel nozzle' });
  }

  // Multi-pane framed greenhouse cockpit
  buildTransportCockpit(k, c, {
    zDeck: 11.80, yDeck: yMid + 0.50, wDeck: 2.38,
    zWindBot: 12.82, yWindBot: yMid + 0.62,
    zWindTop: 11.96, yWindTop: yMid + 1.48, wTop: 1.96, zSideBack: 10.65,
  });

  // Side landing gear sponsons (fore & aft fairings at LOD1/0; single clean box at LOD2)
  for (const sx of [-1, 1]) {
    k.box([sx * 2.18, yFloor - 0.12, 0.25], [0.96, 1.52, 8.60], paint, { lodOnly: 2, skip: ['-y'], name: 'gear sponson far' });
    k.box([sx * 2.18, yFloor - 0.12, 2.85], [0.96, 1.48, 3.30], paint, { lod: 1, name: 'sponson fwd' });
    k.box([sx * 2.18, yFloor - 0.12, -2.15], [0.96, 1.48, 3.40], paint, { lod: 1, name: 'sponson aft' });
    k.box([sx * 2.18, yFloor + 0.85, 0.38], [0.92, 0.56, 1.65], paint, { lod: 1, name: 'sponson upper bridge' });
  }

  // Port crew entry door (near enter_l), fuselage portholes, SATCOM dome & antennas
  if (k.lod <= 1) {
    k.box([-2.16, yFloor + 0.18, 7.60], [0.06, 1.65, 0.88], trimMat, { lod: 1, name: 'crew door' });
    if (k.lod === 0) {
      for (const sx of [-1, 1]) {
        for (const pz of [5.8, 3.8, 1.8, -0.4]) {
          if (glassMat) {
            k.limb([sx * 2.14, yMid + 0.12, pz], [sx * 2.18, yMid + 0.12, pz], 0.15, glassMat, { lod: 0, seg: 8, name: 'fuselage porthole' });
          }
        }
      }
    }
    // Dorsal SATCOM dome, blade antennas & red beacons
    k.ball([0, yWing + 0.44, 6.80], 0.48, burnt ? 'soot' : 'plastic_white', { lod: 1, squash: [0.8, 0.48, 1.35], detail: k.lod === 0 ? 1 : 0, name: 'SATCOM dome' });
    k.box([0, yWing + 0.34, 8.85], [0.05, 0.42, 0.36], trimMat, { lod: 1, name: 'dorsal antenna' });
    k.box([0, yWing + 0.34, -0.80], [0.05, 0.38, 0.32], trimMat, { lod: 1, name: 'aft blade antenna' });
    k.ball([0, yWing + 0.36, 4.80], 0.12, beaconMat, { lod: 1, detail: 0, name: 'top beacon' });
    k.ball([0, yFloor - 0.18, 5.20], 0.11, beaconMat, { lod: 1, detail: 0, name: 'belly beacon' });
  }

  // 2. High straight-tapered wing (40.4 m span) + wing details + 2 underwing fuel tanks
  const wingY = (x) => yWing + (x - 1.80) * (0.18 / 18.35);
  const wingZLe = (x) => (x < 6.4 ? 4.65 - (x - 1.8) * 0.10 : x < 12.4 ? 4.20 - (x - 6.4) * 0.125 : 3.45 - (x - 12.4) * 0.145);
  const wingZTe = (x) => (x < 6.4 ? -0.25 + (x - 1.8) * 0.03 : x < 12.4 ? -0.10 + (x - 6.4) * 0.04 : 0.15 + (x - 12.4) * 0.03);
  const wingC = (x) => (x < 6.4 ? 4.90 - (x - 1.8) * 0.13 : x < 12.4 ? 4.30 - (x - 6.4) * 0.166 : 3.30 - (x - 12.4) * 0.174);

  for (const sx of [-1, 1]) {
    buildWingSide(k, sx, [
      [1.80, yWing, 2.20],
      [6.40, yWing + 0.05, 2.05],
      [12.40, yWing + 0.10, 1.80],
      [20.15, yWing + 0.18, 1.35],
    ], [4.90, 4.30, 3.30, 1.95], [0.68, 0.56, 0.40, 0.24], paint, { name: 'cargo wing' });

    buildWingControlDetails(k, c, sx, {
      tipPos: [sx * 20.15, yWing + 0.18, 1.80],
      yAt: wingY, zLeAt: wingZLe, zTeAt: wingZTe, chordAt: wingC,
      leBoots: [[2.5, 4.4], [6.2, 9.7], [11.5, 19.6]],
      canoeXs: [3.6, 7.2, 12.2, 16.0],
      spans: [[2.4, 4.6, 'flap'], [6.0, 9.8, 'flap'], [11.4, 15.6, 'flap'], [15.8, 19.8, 'aileron']],
    });

    // Underwing external fuel tank on pylon between inboard & outboard nacelles (x = +-8.0)
    if (k.lod <= 1) {
      const tx = sx * 8.0, ty = yWing - 0.92;
      k.box([tx, yWing - 0.42, 2.15], [0.16, 0.62, 2.20], trimMat, { lod: 1, name: 'tank pylon' });
      k.loft(
        [[tx, ty, 4.65], [tx, ty, 3.85], [tx, ty, 0.65], [tx, ty, -0.55]],
        (i) => ovalSec([0.06, 0.36, 0.36, 0.05][i], [0.06, 0.36, 0.36, 0.05][i], k.lod === 0 ? 10 : 7),
        paint,
        { smooth: true, lod: 1, name: 'external fuel tank' }
      );
      if (k.lod === 0) {
        k.box([tx, ty, -0.25], [0.76, 0.04, 0.48], accentMat, { lod: 0, name: 'tank fin H' });
        k.box([tx, ty - 0.38, -0.25], [0.04, 0.76, 0.44], accentMat, { lod: 0, name: 'tank fin V' });
      }
    }
  }
  k.box([0, yWing - 0.30, 2.15], [3.90, 0.62, 4.70], paint, { lod: 2, name: 'wing carrythrough' });

  // 4 Detailed turboprop nacelles & 4-blade scimitar/paddle props (x = +-5.3, +-10.6)
  const engXs = [-10.6, -5.3, 5.3, 10.6];
  engXs.forEach((ex, idx) => {
    const ny = yWing - 0.18;
    const nzF = Math.abs(ex) > 8 ? 4.45 : 4.75;
    const nacPath = [[ex, ny, nzF], [ex, ny, 2.50], [ex, ny, 0.20]];
    const nacSp = [[0.46, 0.46], [0.62, 0.66], [0.34, 0.36]];
    k.loft(nacPath, (i) => ovalSec(nacSp[i][0], nacSp[i][1], k.lod === 0 ? 12 : 7), paint, { smooth: true, lod: 1, name: 'turboprop nacelle' });
    k.box([ex, ny - 0.48, (nzF + 0.20) / 2], [0.98, 0.96, nzF - 0.20], paint, { lodOnly: 2, skip: ['-y', '-z'], name: 'nacelle far' });
    if (k.lod <= 1) {
      // Lower chin air intake scoop + dark intake throat + side exhaust shroud
      k.box([ex, ny - 0.56, nzF - 0.55], [0.50, 0.28, 0.85], paint, { lod: 1, name: 'intake scoop' });
      k.box([ex, ny - 0.53, nzF - 0.12], [0.40, 0.20, 0.08], 'gun_black', { lod: 1, name: 'intake throat' });
      k.limb([ex + Math.sign(ex) * 0.48, ny + 0.06, 2.40], [ex + Math.sign(ex) * 0.58, ny - 0.12, 1.35], 0.12, burnt ? 'soot' : 'gun_metal', {
        lod: 1, rEnd: 0.10, seg: 6, name: 'exhaust shroud',
      });
    }
    buildTurboprop(k, c, `prop_${idx + 1}`, [ex, ny, nzF + 0.04], 1.95, seg);
  });

  // 3. Tall swept vertical fin (to y = 11.78 m) + dorsal fillet + rudder + horizontal tailplane
  k.loft(
    [[0, 4.90, -7.80], [0, 8.60, -10.80], [0, 11.75, -13.20]],
    (i) => airfoilSec([5.40, 3.80, 2.40][i], [0.44, 0.32, 0.22][i], 0, true),
    paint,
    { smooth: true, lod: 1, name: 'vertical tail' }
  );
  k.loft(
    [[0, 4.90, -7.80], [0, 11.75, -13.20]],
    (i) => airfoilSec([5.40, 2.40][i], [0.44, 0.22][i], 0, false),
    paint,
    { smooth: false, lodOnly: 2, name: 'vertical tail far' }
  );
  k.box([0, 11.55, -13.20], [0.26, 0.28, 2.40], accentMat, { lod: 1, name: 'tail cap' });
  if (k.lod <= 1) {
    k.ball([0, 11.86, -14.10], 0.10, beaconMat, { lod: 1, detail: 0, name: 'tail beacon' });
    if (k.lod === 0) {
      k.limb([0, 5.20, -10.75], [0, 11.40, -14.35], 0.075, metalMat, { lod: 0, seg: 6, name: 'rudder hinge' });
    }
  }
  for (const sx of [-1, 1]) {
    buildWingSide(k, sx, [[0.55, 4.85, -11.55], [7.80, 4.95, -12.60]], [2.75, 1.40], [0.30, 0.16], paint, { camber: 0, name: 'horiz tail' });
    if (k.lod <= 1) {
      k.limb([sx * 0.90, 4.86, -10.25], [sx * 7.50, 4.95, -11.95], 0.06, trimMat, { lod: 1, seg: 5, name: 'tail de-ice' });
    }
  }

  // 4. Heavy landing gear (open wheel wells, bay doors, oleos, chrome pistons, V torque links, tandem mains & dual nose)
  buildLandingGear(k, c, {
    name: 'wheel_f', x: 0, yR: 0.48, z: 11.40, rTube: 0.16, topAttach: [0, yFloor + 0.35, 11.35],
    seg, cols: 2, nose: true,
    well: { at: [0, yFloor + 0.08, 11.30], size: [0.85, 0.55, 1.65] },
    bayDoors: [
      { at: [-0.52, yFloor - 0.56, 11.30], size: [0.06, 0.72, 1.40], inOff: 0.04 },
      { at: [0.52, yFloor - 0.56, 11.30], size: [0.06, 0.72, 1.40], inOff: -0.04 },
    ],
  });
  for (const [sx, nm] of [[-1, 'wheel_l'], [1, 'wheel_r']]) {
    buildLandingGear(k, c, {
      name: nm, x: sx * 2.18, yR: 0.56, z: 0.40, rTube: 0.20, topAttach: [sx * 2.18, yFloor + 0.45, 0.40],
      seg, tandem: true, cant: sx,
      well: { at: [sx * 2.18, yFloor + 0.15, 0.38], size: [0.76, 0.65, 2.25] },
      bayDoors: [
        { at: [sx * 2.72, yFloor - 0.52, 0.38], size: [0.06, 0.95, 2.05], inOff: -sx * 0.04 },
      ],
    });
  }

  // 5. Rear cargo ramp + hollow bay
  buildCargoRampAndBay(k, c, { yFloor, zBayF: -2.4, zBayR: -6.8, wBay: 3.1, hBay: 2.55, rampLen: 3.4, paint, trimMat, metalMat, seg });

  // Landing light & anchors
  k.box([0, yFloor + 0.28, 14.55], [0.44, 0.22, 0.12], headMat, { lod: 1, name: 'landing light' });
  k.point('light_head', [0, yFloor + 0.38, 14.75], [0, -0.08, 1], { kind: 'light', cone: 28 });
  k.point('seat_driver', [-0.64, yMid + 0.56, 11.27], [0, 0, 1]);
  k.point('seat_front', [0.64, yMid + 0.56, 11.27], [0, 0, 1]);
  k.point('cargo', [0, yFloor + 0.10, -3.50], [0, 0, -1]);
  k.point('enter_l', [-2.65, 0, 7.60], [1, 0, 0]);
  k.point('enter_back', [0, 0, -11.40], [0, 0, 1]);
}

function buildJetCargo(k, c) {
  const { paint, accentMat, trimMat, metalMat, tireMat, rimMat, glassMat, headMat, beaconMat, navGreenMat, burnt, seg } = c;
  const yFloor = 1.48, yMid = 3.85, yWing = 6.05;

  // 1. Widebody strategic airlifter fuselage with sloped nose brow
  const fwdPath = [
    [0, yMid - 0.80, 18.95],
    [0, yMid - 0.58, 17.95],
    [0, yMid - 0.32, 16.00],
    [0, yMid + 0.10, 13.00],
    [0, yMid + 0.10, 4.50],
    [0, yMid + 0.10, -4.22],
  ];
  const fwdSp = [[0.48, 0.44], [1.32, 1.15], [2.25, 1.72], [2.72, 2.68], [2.74, 2.70], [2.72, 2.70]];
  smoothLoft(k, fwdPath, (i, n) => chineSec(fwdSp[i][0], fwdSp[i][1], n, 0.98, 0.90), paint, 'jet cargo fuselage', 16, 9, [0, 2, 5]);

  const aftPath = [[0, 5.20, -4.20], [0, 5.36, -10.80], [0, 5.60, -18.80]];
  const aftSp = [[2.55, 1.32], [1.90, 1.10], [0.52, 0.65]];
  smoothLoft(k, aftPath, (i, n) => ovalSec(aftSp[i][0], aftSp[i][1], n, 1.0, 0.8), paint, 'jet cargo tailcone', 12, 7, [0, 2]);

  // Weather radome tip & chin FLIR sensor ball
  k.loft(
    [[0, yMid - 0.82, 19.02], [0, yMid - 0.66, 18.30]],
    (i) => ovalSec([0.28, 0.95][i], [0.25, 0.85][i], k.lod === 0 ? 12 : 8),
    trimMat,
    { smooth: true, lod: 1, name: 'jet radome' }
  );
  if (k.lod <= 1) {
    k.limb([0, yFloor + 0.92, 17.25], [0, yFloor + 0.64, 17.25], 0.16, trimMat, { lod: 1, seg: 6, name: 'FLIR pylon' });
    k.ball([0, yFloor + 0.54, 17.25], 0.25, trimMat, { lod: 1, detail: k.lod === 0 ? 1 : 0, name: 'FLIR turret' });
    k.ball([0, yFloor + 0.54, 17.46], 0.09, burnt ? 'soot' : 'lens', { lod: 0, detail: 0, name: 'FLIR optic' });
  }

  // Multi-pane greenhouse flight deck
  buildTransportCockpit(k, c, {
    zDeck: 14.50, yDeck: yMid + 0.78, wDeck: 2.86,
    zWindBot: 15.85, yWindBot: yMid + 0.84,
    zWindTop: 14.68, yWindTop: yMid + 1.88, wTop: 2.30, zSideBack: 13.00,
  });

  // Main gear sponsons (fore & aft fairings at LOD1/0; single box at LOD2)
  for (const sx of [-1, 1]) {
    k.box([sx * 2.65, yFloor - 0.14, 0.40], [1.05, 1.85, 10.8], paint, { lodOnly: 2, name: 'main gear pod far' });
    k.box([sx * 2.65, yFloor - 0.14, 3.60], [1.08, 1.80, 4.30], paint, { lod: 1, name: 'sponson fwd' });
    k.box([sx * 2.65, yFloor - 0.14, -2.85], [1.08, 1.80, 4.30], paint, { lod: 1, name: 'sponson aft' });
    k.box([sx * 2.65, yFloor + 1.05, 0.38], [1.04, 0.62, 2.25], paint, { lod: 1, name: 'sponson bridge' });
  }

  // Crew door, portholes, SATCOM dome, antennas & beacons
  if (k.lod <= 1) {
    k.box([-2.72, yFloor + 0.24, 9.80], [0.06, 1.85, 0.96], trimMat, { lod: 1, name: 'crew door' });
    if (k.lod === 0) {
      for (const sx of [-1, 1]) {
        for (const pz of [7.6, 5.2, 2.8, 0.4, -2.0]) {
          if (glassMat) {
            k.limb([sx * 2.70, yMid + 0.18, pz], [sx * 2.75, yMid + 0.18, pz], 0.16, glassMat, { lod: 0, seg: 8, name: 'fuselage porthole' });
          }
        }
      }
    }
    k.ball([0, yWing + 0.56, 8.80], 0.58, burnt ? 'soot' : 'plastic_white', { lod: 1, squash: [0.85, 0.46, 1.4], detail: k.lod === 0 ? 1 : 0, name: 'SATCOM dome' });
    k.box([0, yWing + 0.42, 11.40], [0.06, 0.46, 0.40], trimMat, { lod: 1, name: 'dorsal antenna' });
    k.box([0, yWing + 0.42, -1.20], [0.06, 0.42, 0.36], trimMat, { lod: 1, name: 'aft antenna' });
    k.ball([0, yWing + 0.44, 6.40], 0.13, beaconMat, { lod: 1, detail: 0, name: 'top beacon' });
    k.ball([0, yFloor - 0.18, 6.20], 0.12, beaconMat, { lod: 1, detail: 0, name: 'belly beacon' });
  }

  // 2. High swept wings (42 m span) + upturned winglets + slats + flap fairings + 4 hollowed high-bypass turbofan pods
  const jWingY = (x) => (x < 10.2 ? yWing - (x - 2.1) * (0.15 / 8.1) : yWing - 0.15 - (x - 10.2) * (0.30 / 10.2));
  const jWingZLe = (x) => (x < 10.2 ? 7.40 - (x - 2.1) * (4.50 / 8.1) : 2.90 - (x - 10.2) * (5.72 / 10.2));
  const jWingZTe = (x) => (x < 10.2 ? 1.00 - (x - 2.1) * (2.30 / 8.1) : -1.30 - (x - 10.2) * (3.68 / 10.2));
  const jWingC = (x) => (x < 10.2 ? 6.40 - (x - 2.1) * (2.20 / 8.1) : 4.20 - (x - 10.2) * (2.05 / 10.2));

  for (const sx of [-1, 1]) {
    buildWingSide(k, sx, [
      [2.10, yWing, 4.20],
      [10.20, yWing - 0.15, 0.80],
      [20.40, yWing - 0.45, -3.90],
    ], [6.40, 4.20, 2.15], [0.78, 0.50, 0.26], paint, { name: 'swept cargo wing' });

    buildWingControlDetails(k, c, sx, {
      tipPos: [sx * 20.90, yWing + 1.40, -4.90],
      yAt: jWingY, zLeAt: jWingZLe, zTeAt: jWingZTe, chordAt: jWingC,
      slatMode: true,
      leBoots: [[3.2, 6.2], [8.2, 11.7], [13.5, 19.8]],
      canoeXs: [4.2, 8.8, 12.2, 15.6, 18.4],
      spans: [[3.0, 6.4, 'flap'], [8.4, 14.4, 'flap'], [14.8, 19.6, 'aileron']],
    });

    // Winglet
    k.loft(
      [[sx * 20.30, yWing - 0.45, -3.90], [sx * 20.95, yWing + 1.45, -5.05]],
      (i) => airfoilSec([2.10, 1.05][i], [0.24, 0.12][i], 0, true),
      accentMat,
      { smooth: true, lod: 1, name: 'winglet' }
    );

    // Twin hollowed high-bypass turbofan pods per side
    for (const [bx, bz] of [[7.2, 2.55], [12.6, 0.25]]) {
      const ex = sx * bx, ey = yWing - 1.38;
      k.box([ex, ey + 0.58, bz - 0.40], [0.46, 0.92, 2.10], paint, { lod: 1, name: 'pylon' });
      // Open-front nacelle cowling (caps: false so hollow intake throat shows inside!)
      const nacPath = [[ex, ey, bz + 1.72], [ex, ey, bz + 0.58], [ex, ey, bz - 1.55]];
      const nacSp = [[0.78, 0.78], [0.89, 0.89], [0.58, 0.58]];
      k.loft(nacPath, (i) => ovalSec(nacSp[i][0], nacSp[i][1], k.lod === 0 ? 14 : 8), paint, {
        smooth: true, lod: 1, caps: false, name: 'turbofan cowl',
      });
      k.box([ex, ey - 0.72, bz], [1.45, 1.45, 3.25], paint, { lodOnly: 2, skip: ['-y'], name: 'turbofan far' });

      if (k.lod <= 1) {
        // Chrome intake lip torus + dark hollow intake throat backing + spinner + multi-blade fan + core exhaust cone
        k.torus([ex, ey, bz + 1.72], 0.75, 0.09, burnt ? 'soot' : 'chrome', {
          axis: 'z', lod: 0, seg: 14, tubeSeg: 6, name: 'intake lip',
        });
        k.limb([ex, ey, bz + 1.75], [ex, ey, bz + 1.62], 0.78, burnt ? 'soot' : 'chrome', { lodOnly: 1, seg: 8, caps: false, name: 'intake lip mid' });
        k.limb([ex, ey, bz + 1.25], [ex, ey, bz + 1.15], 0.70, 'gun_black', { lod: 1, seg: 8, name: 'intake throat' });
        k.limb([ex, ey, bz + 1.24], [ex, ey, bz + 1.68], 0.22, trimMat, { lod: 1, rEnd: 0.04, seg: 7, name: 'fan spinner' });
        const nFan = k.lod === 0 ? 12 : 4;
        for (let fi = 0; fi < nFan; fi++) {
          const fa = (fi / nFan) * Math.PI * 2;
          const fx = Math.cos(fa), fy = Math.sin(fa);
          k.limb(
            [ex + fx * 0.16, ey + fy * 0.16, bz + 1.32],
            [ex + fx * 0.68, ey + fy * 0.68, bz + 1.34],
            0.055,
            metalMat,
            { lod: 1, rEnd: 0.045, seg: 4, caps: k.lod === 0, name: 'fan blade' }
          );
        }
        // Dark exhaust shroud & core exhaust cone
        k.limb([ex, ey, bz - 1.40], [ex, ey, bz - 1.75], 0.50, burnt ? 'soot' : 'gun_black', { lod: 1, rEnd: 0.44, seg: 7, name: 'exhaust shroud' });
        k.limb([ex, ey, bz - 1.55], [ex, ey, bz - 2.15], 0.28, burnt ? 'soot' : 'gun_metal', { lod: 1, rEnd: 0.06, seg: 6, name: 'core exhaust cone' });
      }
    }
  }
  k.box([0, yWing - 0.38, 3.80], [4.60, 0.78, 6.40], paint, { lod: 2, name: 'wing carrythrough' });

  // 3. Tall swept T-tail (to y = 13.45 m) + bullet fairing + antennas
  k.loft(
    [[0, 6.20, -10.40], [0, 10.20, -14.20], [0, 13.40, -17.20]],
    (i) => airfoilSec([6.20, 4.40, 3.10][i], [0.54, 0.38, 0.26][i], 0, true),
    paint,
    { smooth: true, lod: 1, name: 'T-tail fin' }
  );
  k.loft(
    [[0, 6.20, -10.40], [0, 13.40, -17.20]],
    (i) => airfoilSec([6.20, 3.10][i], [0.54, 0.26][i], 0, false),
    paint,
    { smooth: false, lodOnly: 2, name: 'T-tail fin far' }
  );
  // T-tail aerodynamic bullet fairing
  k.loft(
    [[0, 13.22, -14.20], [0, 13.22, -16.40], [0, 13.22, -18.70]],
    (i) => ovalSec([0.10, 0.56, 0.14][i], [0.10, 0.46, 0.12][i], k.lod === 0 ? 10 : 6),
    accentMat,
    { smooth: true, lod: 1, name: 'T-tail bullet fairing' }
  );
  if (k.lod <= 1) {
    k.ball([0, 13.56, -17.40], 0.11, beaconMat, { lod: 1, detail: 0, name: 'tail beacon' });
    k.box([0, 13.46, -15.60], [0.05, 0.32, 0.28], trimMat, { lod: 1, name: 'tail antenna' });
  }
  for (const sx of [-1, 1]) {
    buildWingSide(k, sx, [[0.65, 13.15, -16.40], [8.80, 12.90, -18.80]], [3.10, 1.45], [0.34, 0.16], paint, { camber: 0, name: 'T-tail stab' });
    if (k.lod <= 1) {
      k.limb([sx * 0.90, 13.15, -14.90], [sx * 8.40, 12.90, -18.08], 0.06, trimMat, { lod: 1, seg: 5, name: 'T-tail de-ice' });
    }
  }
  k.box([0, 12.98, -16.50], [1.35, 0.40, 3.10], paint, { lod: 2, name: 'T-tail root' });

  // 4. Heavy landing gear (open bays, oleo struts, pistons, V torque links, 3-axle main bogies, dual nose gear)
  buildLandingGear(k, c, {
    name: 'wheel_f', x: 0, yR: 0.54, z: 15.10, rTube: 0.18, topAttach: [0, yFloor + 0.45, 15.05],
    seg, cols: 2, nose: true,
    well: { at: [0, yFloor + 0.14, 15.00], size: [0.95, 0.65, 1.85] },
    bayDoors: [
      { at: [-0.58, yFloor - 0.60, 15.00], size: [0.07, 0.80, 1.55], inOff: 0.04 },
      { at: [0.58, yFloor - 0.60, 15.00], size: [0.07, 0.80, 1.55], inOff: -0.04 },
    ],
  });
  for (const [sx, nm] of [[-1, 'wheel_l'], [1, 'wheel_r']]) {
    buildLandingGear(k, c, {
      name: nm, x: sx * 2.65, yR: 0.62, z: 0.40, rTube: 0.22, topAttach: [sx * 2.65, yFloor + 0.55, 0.40],
      seg, axles: 3, cant: sx,
      well: { at: [sx * 2.65, yFloor + 0.22, 0.38], size: [0.88, 0.78, 3.05] },
      bayDoors: [
        { at: [sx * 3.22, yFloor - 0.56, 0.38], size: [0.07, 1.05, 2.75], inOff: -sx * 0.04 },
      ],
    });
  }

  // 5. Rear cargo ramp + hollow bay
  buildCargoRampAndBay(k, c, { yFloor, zBayF: -4.2, zBayR: -9.6, wBay: 3.8, hBay: 3.0, rampLen: 4.1, paint, trimMat, metalMat, seg });

  k.box([0, yFloor + 0.40, 18.60], [0.48, 0.24, 0.14], headMat, { lod: 1, name: 'landing light' });
  k.point('light_head', [0, yFloor + 0.50, 18.85], [0, -0.08, 1], { kind: 'light', cone: 28 });
  k.point('seat_driver', [-0.77, yMid + 0.84, 13.62], [0, 0, 1]);
  k.point('seat_front', [0.77, yMid + 0.84, 13.62], [0, 0, 1]);
  k.point('cargo', [0, yFloor + 0.12, -5.80], [0, 0, -1]);
  k.point('enter_l', [-3.25, 0, 9.80], [1, 0, 0]);
  k.point('enter_back', [0, 0, -14.80], [0, 0, 1]);
}

function buildFighter(k, c) {
  const { paint, accentMat, trimMat, metalMat, tireMat, rimMat, glassMat, headMat, beaconMat, navGreenMat, burnt, wrecked, seg } = c;
  const ySpine = 1.48;

  // 1. Sleek supersonic fuselage + nose pitot needle + pointed radome
  const fusePath = [
    [0, ySpine - 0.14, 7.92],
    [0, ySpine - 0.08, 6.45],
    [0, ySpine - 0.02, 4.70],
    [0, ySpine + 0.02, 2.10],
    [0, ySpine + 0.04, -1.60],
    [0, ySpine + 0.04, -5.00],
    [0, ySpine + 0.04, -7.15],
  ];
  const fuseSp = [[0.07, 0.07], [0.44, 0.40], [0.68, 0.58], [0.84, 0.66], [0.90, 0.70], [0.78, 0.64], [0.54, 0.54]];
  smoothLoft(k, fusePath, (i, n) => chineSec(fuseSp[i][0], fuseSp[i][1], n, 0.92, 0.94), paint, 'fighter fuselage', 22, 10, [0, 2, 4, 6]);

  // Pointed nose radome collar & pitot needle
  k.loft(
    [[0, ySpine - 0.14, 7.96], [0, ySpine - 0.09, 6.80]],
    (i) => ovalSec([0.05, 0.36][i], [0.05, 0.34][i], k.lod === 0 ? 14 : 7),
    trimMat,
    { smooth: true, lod: 1, name: 'radome tip' }
  );
  if (k.lod <= 1) {
    k.limb([0, ySpine - 0.14, 7.94], [0, ySpine - 0.15, 8.56], 0.014, metalMat, { lod: 1, rEnd: 0.010, seg: 6, name: 'nose pitot' });
    if (k.lod === 0) {
      // Radome seam collar & AoA probes
      k.torus([0, ySpine - 0.08, 6.75], 0.35, 0.016, metalMat, { axis: 'z', lod: 0, seg: 12, tubeSeg: 4, name: 'radome ring' });
      for (const sx of [-1, 1]) {
        k.limb([sx * 0.44, ySpine - 0.08, 6.10], [sx * 0.52, ySpine - 0.08, 5.95], 0.012, metalMat, { lod: 0, seg: 4, name: 'AoA probe' });
      }
    }
  }

  // Blended LERX strakes + dorsal spine + antennas + beacons
  for (const sx of [-1, 1]) {
    k.loft(
      [[sx * 0.54, ySpine + 0.06, 4.70], [sx * 0.86, ySpine + 0.02, 2.60], [sx * 1.12, ySpine - 0.03, 0.45]],
      (i) => airfoilSec([0.45, 0.95, 1.35][i], [0.09, 0.14, 0.18][i], 0.06, k.lod < 2),
      paint,
      { smooth: k.lod < 2, lod: 1, name: 'LERX strake' }
    );
    if (k.lod === 0) {
      // LERX leading-edge fillet rib + aft fuselage chaff/flare fairing + ventral strakes
      k.limb([sx * 0.58, ySpine + 0.06, 4.75], [sx * 1.16, ySpine - 0.02, 1.10], 0.038, metalMat, { lod: 0, seg: 8, name: 'LERX edge' });
      k.box([sx * 0.72, ySpine - 0.20, -4.60], [0.16, 0.14, 0.68], trimMat, { lod: 0, name: 'flare dispenser' });
      k.box([sx * 0.48, ySpine - 0.56, -5.20], [0.035, 0.24, 1.25], paint, { lod: 0, rotY: sx * 8, name: 'ventral strake' });
      k.limb([sx * 0.68, ySpine + 0.20, -2.0], [sx * 0.60, ySpine + 0.18, -6.6], 0.024, metalMat, { lod: 0, seg: 6, name: 'engine fairing rib' });
    }
  }
  k.loft(
    [[0, ySpine + 0.48, 2.25], [0, ySpine + 0.56, 0.40], [0, ySpine + 0.52, -3.20]],
    (i) => ovalSec([0.34, 0.32, 0.24][i], [0.24, 0.24, 0.22][i], k.lod === 0 ? 12 : 6, 1.0, 0.4),
    paint,
    { smooth: true, lod: 1, name: 'dorsal spine' }
  );
  if (k.lod <= 1) {
    k.box([0, ySpine + 0.72, 0.55], [0.04, 0.28, 0.24], trimMat, { lod: 1, name: 'spine antenna' });
    k.box([0, ySpine - 0.58, -3.20], [0.04, 0.24, 0.28], trimMat, { lod: 1, name: 'ventral fin' });
    k.ball([0, ySpine + 0.74, -0.40], 0.07, beaconMat, { lod: 1, detail: 0, name: 'spine beacon' });
    if (k.lod === 0) {
      k.limb([-0.68, ySpine + 0.12, 3.60], [-0.72, ySpine + 0.12, 4.10], 0.045, 'gun_metal', { lod: 0, seg: 8, name: 'cannon muzzle' });
      k.box([0, ySpine + 0.72, -1.65], [0.04, 0.18, 0.20], metalMat, { lod: 0, name: 'IFF blade' });
      k.box([0, ySpine + 0.68, -2.55], [0.36, 0.05, 0.65], trimMat, { lod: 0, name: 'speedbrake panel' });
    }
  }

  // Chin/twin air intake duct with sculpted cowl, hollow dark mouth & central vertical splitter plate
  k.box([0, ySpine - 0.66, 2.30], [0.98, 0.54, 4.10], paint, { lodOnly: 2, name: 'ventral intake far' });
  k.loft(
    [[0, ySpine - 0.42, 4.38], [0, ySpine - 0.44, 2.40], [0, ySpine - 0.36, -0.60]],
    (i) => chineSec([0.50, 0.56, 0.62][i], [0.28, 0.32, 0.34][i], k.lod === 0 ? 14 : 8, 0.9, 1.0),
    paint,
    { smooth: true, lod: 1, caps: true, name: 'ventral intake cowl' }
  );
  k.box([0, ySpine - 0.64, 4.40], [0.84, 0.42, 0.08], 'gun_black', { lod: 1, name: 'intake mouth' });
  if (k.lod <= 1) {
    k.box([0, ySpine - 0.63, 4.38], [0.06, 0.42, 0.38], trimMat, { lod: 1, name: 'intake splitter plate' });
    k.limb([0, ySpine - 0.18, 4.44], [-0.48, ySpine - 0.42, 4.38], 0.036, metalMat, { lod: 1, seg: 6, name: 'intake lip L' });
    k.limb([0, ySpine - 0.18, 4.44], [0.48, ySpine - 0.42, 4.38], 0.036, metalMat, { lod: 1, seg: 6, name: 'intake lip R' });
    if (k.lod === 0) {
      k.limb([-0.48, ySpine - 0.42, 4.38], [0.48, ySpine - 0.42, 4.38], 0.038, paint, { lod: 0, seg: 6, name: 'intake lower lip' });
      for (const sx of [-1, 1]) {
        k.limb([sx * 0.35, ySpine - 0.22, 4.35], [sx * 0.35, ySpine - 0.12, 4.10], 0.025, trimMat, { lod: 0, seg: 5, name: 'diverter vane' });
      }
    }
  }

  // 12-petal variable afterburner nozzle + inner turkey feathers + actuator links + arresting tailhook
  k.limb([0, ySpine + 0.04, -7.08], [0, ySpine + 0.04, -7.35], 0.54, trimMat, {
    lod: 1, rEnd: 0.50, seg: k.lod === 0 ? 14 : 10, name: 'nozzle collar',
  });
  k.limb([0, ySpine + 0.04, -7.25], [0, ySpine + 0.04, -7.90], 0.48, burnt ? 'soot' : 'gun_metal', {
    lodOnly: 2, rEnd: 0.40, seg: 5, name: 'nozzle far',
  });
  if (k.lod <= 1) {
    k.limb([0, ySpine + 0.04, -7.22], [0, ySpine + 0.04, -7.52], 0.39, 'soot', { lod: 1, seg: 10, name: 'flameholder' });
    const nPetals = 12;
    for (let i = 0; i < nPetals; i++) {
      const a = (i / nPetals) * Math.PI * 2;
      const dx = Math.cos(a), dy = Math.sin(a);
      const pMat = burnt ? 'soot' : i % 2 === 0 ? 'gun_metal' : 'metal_dark';
      k.limb(
        [dx * 0.47, ySpine + 0.04 + dy * 0.47, -7.28],
        [dx * 0.38, ySpine + 0.04 + dy * 0.38, -7.94],
        0.075,
        pMat,
        { lod: 1, rEnd: 0.052, seg: k.lod === 0 ? 6 : 4, name: 'afterburner petal' }
      );
      if (k.lod === 0) {
        // Inner convergent nozzle flap + actuator rod
        k.limb(
          [dx * 0.38, ySpine + 0.04 + dy * 0.38, -7.26],
          [dx * 0.32, ySpine + 0.04 + dy * 0.32, -7.82],
          0.042,
          'soot',
          { lod: 0, rEnd: 0.032, seg: 6, name: 'inner nozzle flap' }
        );
        k.limb(
          [dx * 0.51, ySpine + 0.04 + dy * 0.51, -7.08],
          [dx * 0.44, ySpine + 0.04 + dy * 0.44, -7.48],
          0.018,
          metalMat,
          { lod: 0, seg: 6, name: 'nozzle actuator' }
        );
      }
    }
    // Arresting tailhook stowed under aft belly
    k.limb([0, ySpine - 0.42, -5.00], [0, ySpine - 0.58, -6.95], 0.032, metalMat, { lod: 1, seg: 6, name: 'tailhook shaft' });
    k.box([0, ySpine - 0.64, -7.02], [0.14, 0.08, 0.22], trimMat, { lod: 1, name: 'tailhook shoe' });
  }

  // 2. Swept main wings + wingtip missile rails + missiles + pylons + drop tanks + outboard stores
  const fWingY = () => ySpine - 0.06;
  const fWingZLe = (x) => 2.80 - (x - 0.68) * (5.77 / 4.52);
  const fWingZTe = (x) => -1.60 - (x - 0.68) * (2.52 / 4.52);
  const fWingC = (x) => 4.40 - (x - 0.68) * (3.25 / 4.52);

  for (const sx of [-1, 1]) {
    buildWingSide(k, sx, [
      [0.68, ySpine - 0.06, 0.60],
      [2.80, ySpine - 0.06, -1.60],
      [5.20, ySpine - 0.06, -3.55],
    ], [4.40, 2.45, 1.15], [0.24, 0.14, 0.08], paint, { camber: 0.04, name: 'delta wing' });

    buildWingControlDetails(k, c, sx, {
      tipPos: [sx * 5.30, ySpine - 0.04, -2.50],
      yAt: fWingY, zLeAt: fWingZLe, zTeAt: fWingZTe, chordAt: fWingC,
      slatMode: false,
      leBoots: [[0.9, 4.9]],
      canoeXs: [1.85, 3.25, 4.45],
      spans: [[1.1, 3.0, 'flap'], [3.1, 4.9, 'aileron']],
    });

    // Wingtip missile rail + sleek air-to-air missile (zero text)
    k.limb([sx * 5.26, ySpine - 0.04, -2.55], [sx * 5.26, ySpine - 0.04, -4.45], 0.075, accentMat, { lod: 1, seg: 6, name: 'missile rail' });
    if (k.lod <= 1) {
      const mx = sx * 5.38, my = ySpine - 0.04;
      k.limb([mx, my, -1.95], [mx, my, -4.55], 0.068, burnt ? 'soot' : 'plastic_white', { lod: 1, seg: k.lod === 0 ? 10 : 7, name: 'wingtip missile' });
      k.limb([mx, my, -1.95], [mx, my, -1.70], 0.068, burnt ? 'soot' : 'lens', { lod: 1, rEnd: 0.015, seg: 6, name: 'missile seeker' });
      if (k.lod === 0) {
        k.box([mx, my - 0.14, -4.35], [0.025, 0.28, 0.24], trimMat, { lod: 0, name: 'missile fin V' });
        k.box([mx, my - 0.012, -4.35], [0.28, 0.025, 0.22], trimMat, { lod: 0, name: 'missile fin H' });
        k.box([mx, my - 0.10, -2.28], [0.022, 0.20, 0.16], trimMat, { lod: 0, name: 'missile canard V' });
        k.box([mx, my - 0.011, -2.28], [0.20, 0.022, 0.14], trimMat, { lod: 0, name: 'missile canard H' });
        k.limb([mx, my, -4.55], [mx, my, -4.64], 0.048, 'gun_metal', { lod: 0, seg: 8, name: 'missile exhaust' });
      }
    }

    // Inboard pylon + supersonic drop tank + midboard missile + outboard missile
    if (k.lod <= 1) {
      // Inboard drop tank (x = +-2.05)
      k.box([sx * 2.05, ySpine - 0.26, -1.10], [0.09, 0.24, 1.60], metalMat, { lod: 1, name: 'inboard pylon' });
      k.loft(
        [[sx * 2.05, ySpine - 0.42, 0.55], [sx * 2.05, ySpine - 0.42, -0.35], [sx * 2.05, ySpine - 0.42, -2.35], [sx * 2.05, ySpine - 0.42, -3.15]],
        (i) => ovalSec([0.04, 0.24, 0.24, 0.04][i], [0.04, 0.24, 0.24, 0.04][i], k.lod === 0 ? 18 : 6),
        paint,
        { smooth: true, lod: 1, name: 'drop tank' }
      );
      if (k.lod === 0) {
        k.box([sx * 2.05, ySpine - 0.44, -2.85], [0.56, 0.03, 0.34], accentMat, { lod: 0, name: 'drop tank fin H' });
        k.box([sx * 2.05, ySpine - 0.70, -2.85], [0.03, 0.56, 0.30], accentMat, { lod: 0, name: 'drop tank fin V' });
        k.limb([sx * 2.05 - 0.10, ySpine - 0.26, -0.65], [sx * 2.05 + 0.10, ySpine - 0.26, -0.65], 0.020, trimMat, { lod: 0, seg: 6, name: 'sway brace F' });
        k.limb([sx * 2.05 - 0.10, ySpine - 0.26, -1.55], [sx * 2.05 + 0.10, ySpine - 0.26, -1.55], 0.020, trimMat, { lod: 0, seg: 6, name: 'sway brace R' });
      }
      // Midboard pylon + underwing missile (x = +-3.35)
      k.box([sx * 3.35, ySpine - 0.24, -2.15], [0.07, 0.20, 1.15], metalMat, { lod: 1, name: 'outboard pylon' });
      k.limb([sx * 3.35, ySpine - 0.36, -1.35], [sx * 3.35, ySpine - 0.36, -3.55], 0.085, burnt ? 'soot' : 'plastic_white', { lod: 1, seg: k.lod === 0 ? 14 : 7, name: 'underwing missile' });
      k.limb([sx * 3.35, ySpine - 0.36, -1.35], [sx * 3.35, ySpine - 0.36, -1.08], 0.085, burnt ? 'soot' : 'lens', { lod: 1, rEnd: 0.018, seg: k.lod === 0 ? 10 : 6, name: 'store nose' });
      if (k.lod === 0) {
        k.box([sx * 3.35, ySpine - 0.48, -3.35], [0.025, 0.28, 0.26], trimMat, { lod: 0, name: 'store fin V' });
        k.box([sx * 3.35, ySpine - 0.372, -3.35], [0.28, 0.025, 0.22], trimMat, { lod: 0, name: 'store fin H' });
        k.box([sx * 3.35, ySpine - 0.45, -2.15], [0.022, 0.20, 0.18], trimMat, { lod: 0, name: 'store mid V' });
        k.box([sx * 3.35, ySpine - 0.371, -2.15], [0.20, 0.022, 0.16], trimMat, { lod: 0, name: 'store mid H' });
        // Outboard pylon + light AAM (x = +-4.28)
        k.box([sx * 4.28, ySpine - 0.21, -2.85], [0.055, 0.16, 0.88], metalMat, { lod: 0, name: 'outer pylon' });
        k.limb([sx * 4.28, ySpine - 0.31, -2.10], [sx * 4.28, ySpine - 0.31, -4.05], 0.062, burnt ? 'soot' : 'plastic_white', { lod: 0, seg: 12, name: 'outer missile' });
        k.limb([sx * 4.28, ySpine - 0.31, -2.10], [sx * 4.28, ySpine - 0.31, -1.88], 0.062, burnt ? 'soot' : 'lens', { lod: 0, rEnd: 0.014, seg: 8, name: 'outer missile nose' });
        k.box([sx * 4.28, ySpine - 0.40, -3.88], [0.020, 0.20, 0.20], trimMat, { lod: 0, name: 'outer fin V' });
        k.box([sx * 4.28, ySpine - 0.32, -3.88], [0.20, 0.020, 0.18], trimMat, { lod: 0, name: 'outer fin H' });
      }
    }
  }

  // 3. Swept vertical tail fin (up to 4.58 m) + RWR pod + horizontal stabilators
  k.loft(
    [[0, ySpine + 0.55, -3.20], [0, 3.05, -5.50], [0, 4.56, -7.05]],
    (i) => airfoilSec([3.30, 1.95, 1.05][i], [0.18, 0.12, 0.08][i], 0, true),
    paint,
    { smooth: true, lod: 1, name: 'fighter tail fin' }
  );
  k.loft(
    [[0, ySpine + 0.55, -3.20], [0, 4.56, -7.05]],
    (i) => airfoilSec([3.30, 1.05][i], [0.18, 0.08][i], 0, false),
    paint,
    { smooth: false, lodOnly: 2, name: 'fighter tail fin far' }
  );
  k.box([0, 4.44, -7.05], [0.10, 0.14, 1.05], accentMat, { lod: 1, name: 'fin cap' });
  if (k.lod <= 1) {
    k.limb([0, 4.48, -6.55], [0, 4.48, -7.65], 0.075, trimMat, { lod: 1, rEnd: 0.055, seg: 8, name: 'RWR pod' });
    k.ball([0, 4.62, -7.35], 0.065, beaconMat, { lod: 1, detail: 0, name: 'fin beacon' });
    if (k.lod === 0) {
      k.limb([0, ySpine + 0.65, -4.85], [0, 4.35, -7.52], 0.042, metalMat, { lod: 0, seg: 6, name: 'rudder hinge' });
    }
  }
  for (const sx of [-1, 1]) {
    buildWingSide(k, sx, [[0.62, ySpine - 0.04, -5.45], [2.85, ySpine - 0.06, -6.70]], [2.10, 0.85], [0.14, 0.07], paint, { camber: 0, name: 'stabilator' });
    if (k.lod === 0) {
      k.limb([sx * 0.68, ySpine - 0.05, -4.80], [sx * 2.75, ySpine - 0.06, -6.30], 0.032, trimMat, { lod: 0, seg: 5, name: 'stabilator edge' });
    }
  }

  // 4. Cockpit + detailed ejection seat + glowing HUD + hinged framed bubble canopy (`canopy` joint)
  const yCockpit = ySpine + 0.42;
  const screenMat = burnt ? 'soot' : (c.lightsOn && !wrecked) ? 'screen_on' : 'screen_off';
  if (k.lod <= 1) {
    k.box([0, yCockpit - 0.10, 3.65], [0.68, 0.26, 1.85], trimMat, { lod: 1, name: 'cockpit tub' });
    // Angled ejection seat using k.profile (clean world coords) + headrest + side rails + yellow/black pull loop
    k.box([0, yCockpit + 0.02, 3.35], [0.46, 0.12, 0.42], c.seatMat, { lod: 1, name: 'seat pan' });
    k.profile([0, 0, 0], [
      [3.16, yCockpit + 0.10],
      [3.26, yCockpit + 0.10],
      [3.12, yCockpit + 0.72],
      [3.02, yCockpit + 0.72],
    ], 0.44, c.seatMat, { lod: 1, rotY: -90, name: 'ejection seat back' });
    k.box([0, yCockpit + 0.70, 3.08], [0.26, 0.22, 0.14], burnt ? 'soot' : 'olive', { lod: 1, name: 'ejection headrest' });
    // Instrument coaming + glowing HUD + MFDs
    k.box([0, yCockpit + 0.14, 4.35], [0.54, 0.22, 0.36], trimMat, { lod: 1, name: 'instrument coaming' });
    if (k.lod === 0) {
      for (const sx of [-1, 1]) {
        k.limb([sx * 0.22, yCockpit + 0.08, 3.16], [sx * 0.22, yCockpit + 0.90, 3.04], 0.022, metalMat, { lod: 0, seg: 6, name: 'ejection rail' });
        k.limb([sx * 0.12, yCockpit + 0.24, 3.22], [sx * 0.12, yCockpit + 0.68, 3.16], 0.025, burnt ? 'soot' : 'tan', { lod: 0, seg: 5, name: 'seat harness' });
        k.box([sx * 0.28, yCockpit + 0.06, 3.70], [0.10, 0.16, 0.72], metalMat, { lod: 0, name: 'side console' });
      }
      // Yellow/black ejection pull loop between pilot knees + overhead drogue pack
      k.torus([0, yCockpit + 0.18, 3.55], 0.055, 0.015, burnt ? 'soot' : 'plastic_yellow', {
        axis: 'z', lod: 0, seg: 10, tubeSeg: 5, name: 'ejection pull loop',
      });
      k.box([0, yCockpit + 0.72, 2.96], [0.22, 0.20, 0.09], trimMat, { lod: 0, name: 'drogue pack' });
      // HUD combiner glass + projector + 3 MFDs + throttle + side stick
      k.box([0, yCockpit + 0.36, 4.32], [0.24, 0.18, 0.03], screenMat, { lod: 0, name: 'HUD glass' });
      k.limb([-0.13, yCockpit + 0.34, 4.32], [-0.13, yCockpit + 0.54, 4.30], 0.014, trimMat, { lod: 0, seg: 4, name: 'HUD frame L' });
      k.limb([0.13, yCockpit + 0.34, 4.32], [0.13, yCockpit + 0.54, 4.30], 0.014, trimMat, { lod: 0, seg: 4, name: 'HUD frame R' });
      k.box([-0.16, yCockpit + 0.22, 4.13], [0.14, 0.12, 0.03], screenMat, { lod: 0, name: 'MFD L' });
      k.box([0, yCockpit + 0.22, 4.13], [0.14, 0.12, 0.03], screenMat, { lod: 0, name: 'MFD C' });
      k.box([0.16, yCockpit + 0.22, 4.13], [0.14, 0.12, 0.03], screenMat, { lod: 0, name: 'MFD R' });
      k.limb([0.26, yCockpit + 0.20, 3.56], [0.26, yCockpit + 0.34, 3.60], 0.018, trimMat, { lod: 0, seg: 5, name: 'side stick' });
      k.limb([-0.26, yCockpit + 0.20, 3.62], [-0.26, yCockpit + 0.32, 3.68], 0.020, trimMat, { lod: 0, seg: 5, name: 'throttle grip' });
    }
  }

  const canPivot = [0, ySpine + 0.52, 2.25];
  const canRest = c.st === 'abandoned' ? 42 : wrecked ? 28 : 0;
  k.joint('canopy', { pivot: canPivot, axis: [-1, 0, 0], kind: 'hinge', min: 0, max: 54, rest: canRest }, () => {
    const cPath = [[0, ySpine + 0.48, 4.92], [0, ySpine + 0.60, 4.10], [0, ySpine + 0.58, 3.25], [0, ySpine + 0.54, 2.32]];
    const cSp = [[0.24, 0.20], [0.44, 0.48], [0.44, 0.46], [0.36, 0.34]];
    if (glassMat) {
      k.loft(cPath, (i) => ovalSec(cSp[i][0], cSp[i][1], k.lod === 0 ? 16 : 8, 1.0, 0.35), glassMat, {
        smooth: true, lod: 1, name: 'bubble canopy',
      });
    }
    k.loft([cPath[0], cPath[1], cPath[3]], (i) => ovalSec(cSp[i === 2 ? 3 : i][0], cSp[i === 2 ? 3 : i][1], 4, 1.0, 0.35), glassMat || trimMat, {
      smooth: false, lodOnly: 2, name: 'canopy far',
    });
    // Canopy bow, sill rails & latch
    k.box([0, ySpine + 0.44, 2.36], [0.76, 0.14, 0.26], trimMat, { lod: 1, name: 'canopy bow' });
    if (k.lod <= 1) {
      for (const sx of [-1, 1]) {
        k.limb([sx * 0.24, ySpine + 0.48, 4.90], [sx * 0.44, ySpine + 0.54, 3.92], 0.032, trimMat, { lod: 1, seg: 6, name: 'canopy sill fwd' });
        k.limb([sx * 0.44, ySpine + 0.54, 3.92], [sx * 0.36, ySpine + 0.52, 2.36], 0.032, trimMat, { lod: 1, seg: 6, name: 'canopy sill aft' });
        if (k.lod === 0 && wrecked) {
          k.limb([sx * 0.18, ySpine + 0.72, 4.40], [sx * 0.34, ySpine + 0.94, 3.75], 0.014, trimMat, { lod: 0, seg: 4, name: 'canopy crack' });
        }
      }
      if (k.lod === 0) {
        // Front windscreen arch bow + rearview mirror + canopy latch
        k.limb([-0.34, ySpine + 0.52, 4.30], [0, ySpine + 0.96, 4.18], 0.028, trimMat, { lod: 0, seg: 6, name: 'windscreen bow L' });
        k.limb([0.34, ySpine + 0.52, 4.30], [0, ySpine + 0.96, 4.18], 0.028, trimMat, { lod: 0, seg: 6, name: 'windscreen bow R' });
        k.box([0, ySpine + 0.90, 4.16], [0.12, 0.04, 0.04], metalMat, { lod: 0, name: 'canopy mirror' });
        k.box([-0.38, ySpine + 0.50, 4.12], [0.06, 0.05, 0.14], metalMat, { lod: 0, name: 'canopy latch' });
      }
    }
  });

  // Detailed tricycle oleo gear with open bay doors & torque links
  buildLandingGear(k, c, {
    name: 'wheel_f', x: 0, yR: 0.26, z: 4.45, rTube: 0.09, topAttach: [0, ySpine - 0.55, 4.35],
    seg, nose: true,
    well: { at: [0, ySpine - 0.65, 4.35], size: [0.34, 0.26, 0.92] },
    bayDoors: [
      { at: [-0.22, ySpine - 1.05, 4.35], size: [0.04, 0.42, 0.82], inOff: 0.025 },
    ],
  });
  for (const [sx, nm] of [[-1, 'wheel_l'], [1, 'wheel_r']]) {
    buildLandingGear(k, c, {
      name: nm, x: sx * 1.28, yR: 0.34, z: -0.65, rTube: 0.12, topAttach: [sx * 0.72, ySpine - 0.28, -0.65],
      seg, cant: sx,
      retractStrutFrom: [sx * 0.78, ySpine - 0.30, -0.35],
      well: { at: [sx * 0.72, ySpine - 0.45, -0.65], size: [0.42, 0.30, 1.05] },
      bayDoors: [
        { at: [sx * 1.02, ySpine - 0.95, -0.65], size: [0.04, 0.52, 0.92], inOff: -sx * 0.025 },
      ],
    });
  }

  // Nose landing light & anchors
  k.box([0, ySpine - 0.58, 4.65], [0.20, 0.12, 0.08], headMat, { lod: 1, name: 'landing light' });
  k.point('light_head', [0, ySpine - 0.52, 4.75], [0, -0.08, 1], { kind: 'light', cone: 24 });
  k.point('seat_driver', [0, yCockpit + 0.12, 3.35], [0, 0, 1]);
  k.point('cargo', [0, ySpine - 0.35, -1.20], [0, 0, -1]);
  k.point('enter_l', [-1.45, 0, 3.40], [1, 0, 0]);
}

function buildStateDress(k, c) {
  if (k.lod !== 0) return;
  const { dirty, wrecked, burnt, v } = c;
  const isFighter = v === 'fighter';
  const yHull = isFighter ? 1.56 : v === 'jet_cargo' ? 4.45 : 3.75;
  if (dirty) {
    k.ball([0, yHull - 1.2, 0.4], isFighter ? 0.35 : 0.85, 'soil', { lod: 0, squash: [1.8, 0.12, 3.2], detail: 0, name: 'mud streak' });
  }
  if (wrecked) {
    k.ball([-0.5, yHull + (isFighter ? 0.55 : 2.15), 1.4], isFighter ? 0.35 : 0.95, 'soot', { lod: 0, squash: [1.3, 0.12, 2.4], detail: 0, name: 'scorch patch' });
    k.ball([0.6, yHull - 0.85, 2.2], isFighter ? 0.28 : 0.65, 'rust', { lod: 0, squash: [1.1, 0.18, 2.1], detail: 0, name: 'rust streak' });
  }
  if (burnt) {
    k.ball([0.2, yHull + (isFighter ? 0.55 : 2.10), -0.6], isFighter ? 0.40 : 1.10, 'rust', { lod: 0, squash: [1.5, 0.12, 2.6], detail: 0, name: 'burnt rust' });
  }
}

export function build(k, p) {
  const v = ['turboprop_cargo', 'jet_cargo', 'fighter'].includes(p.variant) ? p.variant : 'turboprop_cargo';
  const st = p.state || 'clean';
  const burnt = st === 'burnt';
  const wrecked = st === 'wrecked';
  const dirty = st === 'dirty';
  const seg = [12, 8, 5][k.lod];

  const cleanPaint = v === 'fighter'
    ? k.pick(['car_7', 'metal', 'car_4', 'tan'], 'fighter paint')
    : k.pick(['car_7', 'olive', 'tan', 'metal_dark'], 'cargo paint');
  const cleanAccent = v === 'fighter' ? 'plastic_red' : 'car_4';

  const paint = burnt ? 'soot' : cleanPaint;
  const accentMat = burnt ? 'soot' : cleanAccent;
  const trimMat = burnt ? 'soot' : 'gun_black';
  const metalMat = burnt ? 'soot' : wrecked ? 'rust' : 'metal';
  const tireMat = burnt ? 'soot' : 'tire';
  const rimMat = burnt ? 'soot' : 'metal';
  const propMat = burnt ? 'soot' : 'gun_black';
  const propTipMat = burnt ? 'soot' : 'plastic_yellow';
  const spinnerMat = burnt ? 'soot' : 'gun_black';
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

  if (v === 'turboprop_cargo') buildTurbopropCargo(k, c);
  else if (v === 'jet_cargo') buildJetCargo(k, c);
  else buildFighter(k, c);

  buildStateDress(k, c);
}
