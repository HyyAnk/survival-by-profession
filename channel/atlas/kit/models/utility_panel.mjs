// Ground fixture (kit v2, docs/item-models.md): Utility panels, valves, keypads, generators, and CCTV.
// Frame: ground fixture — origin = centre of footprint on y = 0, front faces +Z, +X = right seen from front.
// Anchors: front (+0.9 m), use (where the hand acts); keypad adds screen, generator adds exhaust.
export const meta = {
  id: 'utility_panel',
  kit: 2,
  group: 'fixture',
  title: 'Breaker box, valve wheel, keypad, generator, CCTV',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['breaker_box', 'valve_wheel', 'keypad', 'generator', 'cctv'] },
    state: { list: ['off', 'on', 'broken'] },
  },
  defaults: { variant: 'breaker_box', state: 'off', seed: 1 },
  anchors: ['front', 'use'],
  samples: [
    { name: 'breaker box, on', variant: 'breaker_box', state: 'on', seed: 1 },
    { name: 'valve wheel, off', variant: 'valve_wheel', state: 'off', seed: 2 },
    { name: 'keypad, on', variant: 'keypad', state: 'on', seed: 3 },
    { name: 'generator, on', variant: 'generator', state: 'on', seed: 4 },
    { name: 'cctv, on', variant: 'cctv', state: 'on', seed: 5 },
    { name: 'generator, broken', variant: 'generator', state: 'broken', seed: 6 },
  ],
};

export function build(k, p) {
  const seg = [12, 8, 4][k.lod];
  const variant = p.variant || 'breaker_box';
  const st = p.state || 'off';

  // Seeded choices made identically across all LODs before any variant dispatch
  const cabMat = k.pick(['metal', 'metal_dark'], 'cabinet steel');
  const cabAccent = k.pick(['plastic_red', 'plastic_yellow', 'plastic_orange'], 'breaker accent');
  const valveWheelMat = k.pick(['plastic_red', 'plastic_yellow', 'plastic_blue'], 'valve wheel colour');
  const valvePipeMat = k.pick(['metal_dark', 'gun_metal', 'metal'], 'valve pipe finish');
  const keypadBodyMat = k.pick(['gun_black', 'plastic_black', 'metal_dark'], 'keypad body');
  const genTankMat = k.pick(['plastic_red', 'plastic_yellow', 'plastic_orange'], 'generator tank');
  const genFrameMat = k.pick(['gun_black', 'metal_dark', 'plastic_black'], 'generator frame');
  const cctvBodyMat = k.pick(['plastic_white', 'metal', 'plastic_black'], 'cctv housing');

  const ctx = {
    seg,
    st,
    isOn: st === 'on',
    isOff: st === 'off',
    isBroken: st === 'broken',
    cabMat,
    cabAccent,
    valveWheelMat,
    valvePipeMat,
    keypadBodyMat,
    genTankMat,
    genFrameMat,
    cctvBodyMat,
  };

  k.point('front', [0, 0, 0.9], [0, 0, -1]);

  ({
    breaker_box: buildBreakerBox,
    valve_wheel: buildValveWheel,
    keypad: buildKeypad,
    generator: buildGenerator,
    cctv: buildCctv,
  })[variant]?.(k, ctx);
}

// -----------------------------------------------------------------------------
// 1. BREAKER BOX — industrial steel distribution cabinet [0.60, 0.80, 0.20]
// -----------------------------------------------------------------------------
function buildBreakerBox(k, c) {
  const { seg, isOn, isBroken, cabMat, cabAccent } = c;
  const body = isBroken ? 'metal_dark' : cabMat;
  const ledRed = isOn ? 'light_red' : (isBroken ? 'soot' : 'metal_dark');
  const ledRun = isOn ? 'plastic_green' : (isBroken ? 'soot' : 'metal_dark');

  // Hollow 5-piece steel enclosure at LOD2 (36 tris)
  k.box([0, 0, -0.075], [0.58, 0.78, 0.030], body, { lod: 2, skip: ['-y'] });
  k.box([-0.275, 0, -0.002], [0.030, 0.78, 0.116], body, { lod: 2, skip: ['-y', '-z'] });
  k.box([0.275, 0, -0.002], [0.030, 0.78, 0.116], body, { lod: 2, skip: ['-y', '-z'] });
  k.box([0, 0.75, -0.002], [0.52, 0.030, 0.116], body, { lod: 2, skip: ['-z', '+x', '-x'] });
  k.box([0, 0, -0.002], [0.52, 0.030, 0.116], body, { lod: 2, skip: ['-y', '-z', '+x', '-x'] });

  // Top conduit knockout glands
  for (const cx of [-0.17, 0.17]) {
    k.cyl([cx, 0.78, -0.01], 0.020, 0.030, 'metal_dark', { lod: 1, seg: Math.min(seg, 8) });
    if (k.lod === 0) k.cyl([cx, 0.805, -0.01], 0.026, 0.010, 'brass', { lod: 0, seg: 8 });
  }

  // Interior distribution panel, copper busbars, and MCB breaker toggles
  k.box([0, 0.06, -0.051], [0.47, 0.65, 0.018], 'gun_black', { lod: 1, skip: ['-z'] });
  for (const bx of [-0.07, 0.07]) {
    k.box([bx, 0.11, -0.036], [0.022, 0.56, 0.010], 'brass', { lod: 1, skip: ['-z'] });
  }
  if (k.lod === 0) {
    for (const ry of [0.22, 0.44]) {
      k.box([0, ry - 0.012, -0.024], [0.42, 0.022, 0.010], 'metal', { lod: 0, skip: ['-z'] });
      for (let i = 0; i < 6; i++) {
        const mx = -0.175 + i * 0.070;
        const tripped = isBroken && (i === 2 || i === 4);
        k.box([mx, ry, -0.016], [0.052, 0.088, 0.016], 'plastic_black', { lod: 0, skip: ['-z'] });
        k.box([mx, ry + (tripped ? 0.018 : 0.038), 0.000], [0.032, 0.016, 0.014], i === 0 ? 'plastic_red' : 'plastic_white', { lod: 0, skip: ['-z'] });
      }
    }
    // Internal riser cables
    k.limb([-0.19, 0.04, -0.025], [-0.14, 0.22, -0.025], 0.008, 'plastic_red', { lod: 0, seg: 6 });
    k.limb([0.19, 0.04, -0.025], [0.14, 0.22, -0.025], 0.008, 'plastic_blue', { lod: 0, seg: 6 });
  }

  // Hinged front door (pivots outward from left edge toward +Z)
  k.joint('door', { pivot: [-0.285, 0.39, 0.072], axis: [0, -1, 0], kind: 'hinge', min: 0, max: 115, rest: isBroken ? 18 : 0 }, () => {
    const doorBox = k.box([0, 0.012, 0.072], [0.58, 0.756, 0.022], body, { lod: 2 });

    // Solid colour hazard/ID band (no text/stripes) + recessed perimeter trim
    k.panel(doorBox, '+z', { x: 0, y: 0.62, w: 0.44, h: 0.045 }, cabAccent, { lod: 1, proud: 0.010 });
    k.panel(doorBox, '+z', { x: 0, y: 0.05, w: 0.48, h: 0.022 }, 'metal_dark', { lod: 1, proud: 0.010 });

    // Status LED indicators on upper right of door
    k.limb([0.16, 0.56, 0.080], [0.16, 0.56, 0.094], 0.014, ledRed, { lod: 1, seg: Math.min(seg, 8) });
    k.limb([0.10, 0.56, 0.080], [0.10, 0.56, 0.094], 0.014, ledRun, { lod: 1, seg: Math.min(seg, 8) });
    if (k.lod === 0) {
      k.limb([0.16, 0.56, 0.080], [0.16, 0.56, 0.089], 0.019, 'gun_black', { lod: 0, seg: 8 });
      k.limb([0.10, 0.56, 0.080], [0.10, 0.56, 0.089], 0.019, 'gun_black', { lod: 0, seg: 8 });
      // Louver cooling ribs near bottom
      for (let i = 0; i < 4; i++) {
        k.box([0, 0.11 + i * 0.028, 0.088], [0.36, 0.012, 0.010], 'metal_dark', { lod: 0, skip: ['-z'] });
      }
      // 3 hinge barrel knuckles on left edge
      for (const hy of [0.12, 0.39, 0.66]) {
        if (isBroken && hy > 0.60) continue;
        k.limb([-0.285, hy - 0.028, 0.082], [-0.285, hy + 0.028, 0.082], 0.008, 'gun_metal', { lod: 0, seg: 6 });
      }
    }

    // Rotary latch handle on right edge of door
    k.box([0.235, 0.35, 0.088], [0.036, 0.090, 0.012], 'gun_black', { lod: 1, skip: ['-z'] });
    k.limb([0.235, 0.395, 0.094], [0.235, 0.395, 0.108], 0.011, 'chrome', { lod: 1, seg: Math.min(seg, 6) });
    if (!isBroken) {
      k.limb([0.235, 0.395, 0.108], [0.235, 0.345, 0.108], 0.008, 'chrome', { lod: 0, seg: 6 });
    }

    // Soot scorch damage when broken
    if (isBroken) {
      k.panel(doorBox, '+z', { x: 0.08, y: 0.42, w: 0.20, h: 0.16 }, 'soot', { lod: 1, proud: 0.011 });
      k.panel(doorBox, '+z', { x: -0.10, y: 0.20, w: 0.14, h: 0.12 }, 'rust', { lod: 0, proud: 0.011 });
    }
  });

  // Main exterior isolator lever on +X side
  k.box([0.294, 0.45, -0.025], [0.012, 0.10, 0.080], 'gun_black', { lod: 1, skip: ['-x'] });
  k.joint('lever', { pivot: [0.30, 0.50, 0.015], axis: [1, 0, 0], kind: 'hinge', min: -60, max: 60, rest: isOn ? -42 : 42 }, () => {
    k.limb([0.290, 0.50, 0.015], [0.314, 0.50, 0.015], 0.018, 'metal_dark', { lod: 1, seg: Math.min(seg, 8) });
    const armLen = isBroken ? 0.055 : 0.105;
    k.limb([0.310, 0.50, 0.015], [0.310, 0.50, 0.015 + armLen], 0.009, isBroken ? 'rust' : 'metal', { lod: 1, seg: Math.min(seg, 6) });
    if (!isBroken) {
      k.limb([0.296, 0.50, 0.120], [0.336, 0.50, 0.120], 0.014, cabAccent, { lod: 1, seg: Math.min(seg, 8) });
    }
  });

  k.point('use', [0.32, 0.50, 0.10], [-1, 0, 0]);
}

// -----------------------------------------------------------------------------
// 2. VALVE WHEEL — industrial pipeline gate valve [0.50, 0.50, 0.40]
// -----------------------------------------------------------------------------
function buildValveWheel(k, c) {
  const { seg, isOn, isBroken, valveWheelMat, valvePipeMat } = c;
  const pipeMat = isBroken ? 'rust' : valvePipeMat;
  const wheelMat = isBroken ? 'rust' : valveWheelMat;
  const segPipe = [12, 8, 4][k.lod];

  // Pedestal base block resting on y = 0 (10 tris at LOD2)
  k.box([0, 0, -0.06], [0.22, 0.15, 0.18], pipeMat, { lod: 2, skip: ['-y'] });
  if (k.lod === 0) {
    k.box([0, 0, -0.06], [0.26, 0.022, 0.22], 'gun_metal', { lod: 0, skip: ['-y'] });
  }

  // Horizontal pipe run along X (12 tris at LOD2)
  k.limb([-0.24, 0.23, -0.06], [0.24, 0.23, -0.06], 0.085, pipeMat, { lod: 2, seg: segPipe });

  // End pipe flanges + bonnet neck (LOD1/0 detail)
  for (const fx of [-0.215, 0.215]) {
    k.limb([fx - 0.018, 0.23, -0.06], [fx + 0.018, 0.23, -0.06], 0.135, 'gun_metal', { lod: 1, seg: Math.max(6, seg) });
    if (k.lod === 0) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const bx = fx < 0 ? fx - 0.022 : fx + 0.022;
        k.limb([fx, 0.23 + 0.11 * Math.sin(a), -0.06 + 0.11 * Math.cos(a)], [bx, 0.23 + 0.11 * Math.sin(a), -0.06 + 0.11 * Math.cos(a)], 0.008, 'brass', { lod: 0, seg: 4 });
      }
    }
  }

  // Valve bonnet neck projecting forward toward +Z (8 tris at LOD2)
  k.limb([0, 0.23, -0.06], [0, 0.26, 0.12], 0.052, 'gun_metal', { lod: 2, seg: segPipe, caps: false });
  k.limb([0, 0.245, 0.01], [0, 0.252, 0.045], 0.088, 'metal_dark', { lod: 1, seg: Math.max(6, seg) });
  // Rising threaded brass stem (extends when valve is ON/open)
  const stemExt = isOn ? 0.195 : 0.165;
  k.limb([0, 0.26, 0.08], [0, 0.26, stemExt], 0.016, 'brass', { lod: 1, seg: Math.min(seg, 8) });

  // Top status pressure gauge (front-facing round dial on vertical riser)
  k.cyl([0, 0.30, -0.06], 0.024, 0.11, 'metal_dark', { lod: 1, seg: Math.min(seg, 8) });
  k.limb([0, 0.435, -0.085], [0, 0.435, -0.035], 0.044, 'brass', { lod: 1, seg: Math.min(seg, 10) });
  k.limb([0, 0.435, -0.035], [0, 0.435, -0.028], 0.036, isOn ? 'lamp_glow' : (isBroken ? 'soot' : 'paper'), { lod: 1, seg: Math.min(seg, 10) });
  if (k.lod === 0 && !isBroken) {
    k.limb([0, 0.435, -0.025], [0.022, 0.452, -0.025], 0.004, 'plastic_red', { lod: 0, seg: 4 });
  }
  if (isBroken) {
    k.box([0.02, 0.28, 0.02], [0.09, 0.08, 0.08], 'soot', { lod: 1 });
  }

  // Spinning spoked handwheel around Z (pivot [0, 0.26, 0.14])
  k.joint('wheel', { pivot: [0, 0.26, 0.14], axis: [0, 0, 1], kind: 'spin' }, () => {
    const wy = 0.26, wz = 0.14, rRim = 0.195;
    // Two crossing spokes at LOD2 (24 tris) so full wheel diameter stays at LOD2 <= 60 tris
    k.limb([-rRim, wy, wz], [rRim, wy, wz], 0.013, wheelMat, { lod: 2, seg: Math.min(seg, 6) });
    const topEnd = isBroken ? wy + 0.08 : wy + rRim;
    k.limb([0, wy - rRim, wz], [0, topEnd, wz], 0.013, wheelMat, { lod: 2, seg: Math.min(seg, 6) });

    // Central wheel hub + retaining nut
    k.limb([0, wy, wz - 0.020], [0, wy, wz + 0.024], 0.036, 'metal_dark', { lod: 1, seg: Math.max(6, seg) });
    if (k.lod === 0) {
      k.limb([0, wy, wz + 0.022], [0, wy, wz + 0.038], 0.020, 'brass', { lod: 0, seg: 6 });
    }

    // Circular torus rim at LOD1 / LOD0 (broken state drops upper-right arc)
    const rimN = k.lod === 0 ? 14 : 10;
    const tubeSeg = k.lod === 0 ? 8 : 4;
    for (let i = 0; i < rimN; i++) {
      if (isBroken && (i === 0 || i === 1 || i === rimN - 1)) continue;
      const a0 = (i / rimN) * Math.PI * 2;
      const a1 = ((i + 1) / rimN) * Math.PI * 2;
      k.limb(
        [rRim * Math.sin(a0), wy + rRim * Math.cos(a0), wz],
        [rRim * Math.sin(a1), wy + rRim * Math.cos(a1), wz],
        0.017,
        wheelMat,
        { lod: 1, seg: tubeSeg, caps: isBroken }
      );
    }

    // Extra diagonal spoke + crank grip knob at LOD0
    if (k.lod === 0) {
      if (!isBroken) {
        k.limb([rRim * 0.71, wy + rRim * 0.71, wz], [rRim * 0.71, wy + rRim * 0.71, wz + 0.055], 0.013, 'rubber', { lod: 0, seg: 6 });
      }
    }
  });

  k.point('use', [0.19, 0.26, 0.14], [0, 0, -1]);
}

// -----------------------------------------------------------------------------
// 3. KEYPAD — access-control security keypad [0.10, 0.16, 0.04]
// -----------------------------------------------------------------------------
function buildKeypad(k, c) {
  const { seg, isOn, isBroken, keypadBodyMat } = c;
  const body = isBroken ? 'soot' : keypadBodyMat;
  const screenMat = isOn ? 'screen_on' : 'screen_off';
  const ledMain = isOn ? 'plastic_green' : (isBroken ? 'soot' : 'metal_dark');
  const ledArm = isOn ? 'light_red' : (isBroken ? 'soot' : 'metal_dark');

  // Main rear housing box resting on y = 0 (10 tris at LOD2)
  k.box([0, 0, -0.006], [0.084, 0.148, 0.024], body, { lod: 2, skip: ['-y'] });

  // Top rain-hood shroud overhanging front (12 tris at LOD2 -> total 22 tris)
  k.box([0, 0.148, 0.002], [0.102, 0.012, 0.038], 'metal_dark', { lod: 2 });

  // Side protective hood wings (LOD1)
  for (const sx of [-1, 1]) {
    k.box([sx * 0.0465, 0.088, 0.001], [0.009, 0.060, 0.034], 'metal_dark', { lod: 1 });
  }

  // Recessed/proud LCD screen on upper front (+Z) — stands 9 mm proud of housing +Z (0.006)
  k.box([0, 0.102, 0.0105], [0.055, 0.032, 0.009], screenMat, { lod: 1, skip: ['-z'] });
  k.point('screen', [0, 0.118, 0.015], [0, 0, 1], { kind: 'screen', size: [0.055, 0.032], up: [0, 1, 0] });

  // Status LEDs above LCD
  k.limb([-0.022, 0.141, 0.006], [-0.022, 0.141, 0.015], 0.004, ledMain, { lod: 1, seg: Math.min(seg, 6) });
  k.limb([0.022, 0.141, 0.006], [0.022, 0.141, 0.015], 0.004, ledArm, { lod: 1, seg: Math.min(seg, 6) });

  // Tactile 3x4 keypad buttons (LOD0) / single keypad block proxy (LOD1)
  if (k.lod === 1) {
    k.box([0, 0.016, 0.0105], [0.068, 0.074, 0.009], 'rubber', { lod: 1, skip: ['-z'] });
  } else if (k.lod === 0) {
    for (let r = 0; r < 4; r++) {
      for (let col = -1; col <= 1; col++) {
        if (isBroken && r === 2 && col === 1) continue;
        if (isBroken && r === 0 && col === -1) continue;
        const keyMat = (r === 0 && col === -1) ? 'plastic_red' : (r === 0 && col === 1) ? 'plastic_green' : 'plastic_white';
        const ky = 0.018 + r * 0.019;
        const kx = col * 0.022;
        const rotY = isBroken && r === 1 && col === 0 ? 18 : 0;
        k.box([kx, ky, 0.0105], [0.015, 0.012, 0.009], keyMat, { lod: 0, skip: ['-z'], rotY });
      }
    }
    // Screen bezel frame ribs (clear of LCD face)
    k.box([0, 0.134, 0.011], [0.068, 0.007, 0.010], 'metal', { lod: 0, skip: ['-z'] });
    k.box([0, 0.095, 0.011], [0.068, 0.007, 0.010], 'metal', { lod: 0, skip: ['-z'] });
  }

  // Broken crack / scorch patch
  if (isBroken) {
    k.box([-0.010, 0.106, 0.015], [0.026, 0.018, 0.008], 'soot', { lod: 0, rotY: 22 });
  }

  k.point('use', [0, 0.055, 0.016], [0, 0, -1]);
}

// -----------------------------------------------------------------------------
// 4. GENERATOR — portable open-frame petrol generator [0.70, 0.60, 0.55]
// -----------------------------------------------------------------------------
function buildGenerator(k, c) {
  const { seg, isOn, isBroken, genTankMat, genFrameMat } = c;
  const tankMat = isBroken ? 'soot' : genTankMat;
  const frameMat = isBroken ? 'rust' : genFrameMat;
  const ledRun = isOn ? 'light_amber' : (isBroken ? 'soot' : 'metal_dark');

  // Bottom steel skid rails resting on y = 0 (20 tris at LOD2)
  for (const sz of [-0.23, 0.23]) {
    k.box([0, 0, sz], [0.68, 0.040, 0.060], frameMat, { lod: 2, skip: ['-y'] });
  }

  // Central engine & alternator powerhead block (12 tris at LOD2)
  k.box([0.04, 0.05, 0], [0.46, 0.32, 0.36], 'gun_metal', { lod: 2 });

  // Top contoured saddle fuel tank (12 tris at LOD2)
  k.frustum([0, 0.43, 0], [0.58, 0.14, 0.44], [0.50, 0.36], tankMat, { lod: 2 });

  // Hinged front maintenance / control panel door on +Z (12 tris at LOD2 -> total 56 tris)
  k.joint('door', { pivot: [-0.25, 0.22, 0.215], axis: [0, -1, 0], kind: 'hinge', min: 0, max: 95, rest: isBroken ? 28 : 0 }, () => {
    const panelBox = k.box([-0.08, 0.07, 0.215], [0.34, 0.30, 0.024], 'metal_dark', { lod: 2 });

    // Voltmeter & breaker panel face details (LOD1/0)
    k.panel(panelBox, '+z', { x: -0.07, y: 0.19, w: 0.085, h: 0.075 }, isOn ? 'screen_on' : 'screen_off', { lod: 1, proud: 0.010 });
    k.limb([-0.02, 0.29, 0.224], [-0.02, 0.29, 0.236], 0.010, ledRun, { lod: 1, seg: Math.min(seg, 6) });
    if (k.lod === 0) {
      // Two AC outlet sockets + rocker switch
      for (const ox of [0.02, -0.04]) {
        k.box([ox, 0.12, 0.231], [0.044, 0.048, 0.010], 'plastic_black', { lod: 0, skip: ['-z'] });
      }
      k.box([-0.20, 0.21, 0.231], [0.024, 0.036, 0.010], 'plastic_red', { lod: 0, skip: ['-z'] });
    }
    if (isBroken) {
      k.panel(panelBox, '+z', { x: 0.08, y: 0.19, w: 0.14, h: 0.09 }, 'soot', { lod: 1, proud: 0.012 });
    }
  });

  // Interior battery / terminal block behind hinged door (visible when open, LOD0/1)
  if (k.lod <= 1) {
    k.box([-0.10, 0.09, 0.190], [0.22, 0.18, 0.020], 'plastic_black', { lod: 1 });
    if (k.lod === 0) {
      k.box([-0.14, 0.27, 0.190], [0.030, 0.024, 0.020], 'plastic_red', { lod: 0 });
      k.box([-0.06, 0.27, 0.190], [0.030, 0.024, 0.020], 'brass', { lod: 0 });
    }
  }

  // Tubular steel roll-cage frame (LOD1 & LOD0)
  const cageSeg = k.lod === 0 ? 8 : 5;
  const rx = 0.325, rz = 0.25, yLo = 0.03, yHi = 0.58;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      k.limb([sx * rx, yLo, sz * rz], [sx * rx, yHi, sz * rz], 0.015, frameMat, { lod: 1, seg: cageSeg });
    }
  }
  // Top perimeter frame bars
  k.limb([-rx, yHi, -rz], [rx, yHi, -rz], 0.015, frameMat, { lod: 1, seg: cageSeg });
  k.limb([-rx, yHi, rz], [rx, yHi, rz], 0.015, frameMat, { lod: 1, seg: cageSeg });
  k.limb([-rx, yHi, -rz], [-rx, yHi, rz], 0.015, frameMat, { lod: 1, seg: cageSeg });
  k.limb([rx, yHi, -rz], [rx, yHi, rz], 0.015, frameMat, { lod: 1, seg: cageSeg });
  // End cross-bars + rubber vibration feet
  for (const sx of [-1, 1]) {
    k.limb([sx * rx, yLo, -rz], [sx * rx, yLo, rz], 0.015, frameMat, { lod: 1, seg: cageSeg });
    for (const sz of [-1, 1]) {
      k.cyl([sx * 0.28, 0, sz * 0.23], 0.028, 0.016, 'rubber', { lod: 0, seg: 6 });
    }
  }

  // Cylindrical alternator head (-X side) + fuel filler cap on tank
  k.limb([-0.24, 0.22, 0], [-0.04, 0.22, 0], 0.115, 'metal', { lod: 1, seg: Math.max(6, seg) });
  k.cyl([-0.14, 0.57, 0.08], 0.036, 0.028, isBroken ? 'rust' : 'gun_black', { lod: 1, seg: Math.min(seg, 8) });

  // Recoil starter drum + pull-start T-handle on +X / +Z side
  k.limb([0.23, 0.23, 0.04], [0.29, 0.23, 0.04], 0.095, 'plastic_red', { lod: 1, seg: Math.max(6, seg) });
  if (isBroken) {
    // Dangling snapped pull-start handle
    k.limb([0.29, 0.20, 0.08], [0.29, 0.11, 0.10], 0.008, 'rope', { lod: 1, seg: 4 });
    k.limb([0.28, 0.11, 0.07], [0.28, 0.11, 0.14], 0.014, 'rubber', { lod: 1, seg: 6 });
  } else {
    k.limb([0.30, 0.25, 0.08], [0.30, 0.25, 0.19], 0.015, 'plastic_black', { lod: 1, seg: Math.min(seg, 6) });
    k.limb([0.28, 0.25, 0.135], [0.315, 0.25, 0.135], 0.010, 'plastic_white', { lod: 0, seg: 6 });
  }

  // Exhaust muffler + tailpipe on rear -Z corner
  k.box([0.16, 0.25, -0.215], [0.16, 0.11, 0.085], isBroken ? 'soot' : 'metal_dark', { lod: 1 });
  k.limb([0.18, 0.30, -0.22], [0.25, 0.33, -0.28], 0.018, 'gun_metal', { lod: 1, seg: Math.min(seg, 8) });
  if (isBroken) {
    k.box([0.16, 0.34, -0.18], [0.18, 0.09, 0.10], 'soot', { lod: 0 });
  }

  k.point('use', [0.29, 0.25, 0.13], [-1, 0, 0]);
  k.point('exhaust', [0.25, 0.33, -0.28], [0.4, 0.2, -0.9]);
}

// -----------------------------------------------------------------------------
// 5. CCTV — bullet security camera on articulated bracket [0.12, 0.15, 0.35]
// -----------------------------------------------------------------------------
function buildCctv(k, c) {
  const { seg, isOn, isBroken, cctvBodyMat } = c;
  const body = isBroken ? 'metal_dark' : cctvBodyMat;
  const hoodMat = isBroken ? 'soot' : 'metal_dark';
  const irMat = isOn ? 'light_red' : (isBroken ? 'soot' : 'metal_dark');
  const lensMat = isBroken ? 'soot' : 'lens';

  // Rear wall mounting plate resting cleanly on y = 0 (10 tris at LOD2)
  k.box([0, 0, -0.165], [0.096, 0.115, 0.020], 'metal_dark', { lod: 2, skip: ['-y'] });
  if (k.lod === 0) {
    // 4 corner mounting bolt heads
    for (const sx of [-0.036, 0.036]) {
      for (const sy of [0.018, 0.098]) {
        k.cyl([sx, sy, -0.155], 0.005, 0.008, 'chrome', { lod: 0, seg: 6 });
      }
    }
  }

  // Articulated mounting arm from wall plate forward to pan pivot (12 tris at LOD2)
  k.limb([0, 0.058, -0.155], [0, 0.085, -0.025], 0.015, 'gun_metal', { lod: 2, seg: Math.min(seg, 6), caps: false });
  k.cyl([0, 0.068, -0.025], 0.020, 0.034, 'metal_dark', { lod: 1, seg: Math.min(seg, 8) });

  // Panning camera head (hinge about Y at [0, 0.085, -0.025])
  k.joint('pan', { pivot: [0, 0.085, -0.025], axis: [0, 1, 0], kind: 'hinge', min: -45, max: 45, rest: isBroken ? 28 : 0 }, () => {
    const frontY = isBroken ? 0.062 : 0.095;
    const frontZ = isBroken ? 0.138 : 0.146;

    // Bullet camera barrel (20 tris at LOD2 -> total 42 tris)
    k.limb([0, 0.095, -0.048], [0, frontY, frontZ], 0.044, body, { lod: 2, seg: [12, 8, 6][k.lod] });

    // Top sunshield visor hood + side cheek fins
    k.box([0, isBroken ? 0.118 : 0.136, 0.065], [0.104, 0.014, 0.220], hoodMat, { lod: 1, rotY: isBroken ? 8 : 0 });
    if (k.lod === 0) {
      k.box([-0.050, 0.105, 0.065], [0.008, 0.036, 0.190], hoodMat, { lod: 0 });
      if (!isBroken) k.box([0.050, 0.105, 0.065], [0.008, 0.036, 0.190], hoodMat, { lod: 0 });
    }

    // Front glass lens + bezel ring + glowing IR ring
    k.limb([0, frontY, frontZ - 0.006], [0, frontY, frontZ + 0.008], 0.032, 'gun_black', { lod: 1, seg: Math.min(seg, 10) });
    k.limb([0, frontY, frontZ + 0.004], [0, frontY, frontZ + 0.014], 0.024, lensMat, { lod: 1, seg: Math.min(seg, 10) });
    if (k.lod === 0) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        k.ball([0.033 * Math.sin(a), frontY + 0.033 * Math.cos(a), frontZ + 0.007], 0.0045, irMat, { lod: 0 });
      }
      // Coiled power/video feed cable back toward bracket
      if (isBroken) {
        k.limb([0, 0.058, -0.035], [0.025, 0.015, -0.075], 0.006, 'rubber', { lod: 0, seg: 6 });
      } else {
        k.limb([0, 0.065, -0.038], [0, 0.042, -0.150], 0.006, 'rubber', { lod: 0, seg: 6 });
      }
    }
  });

  k.point('use', [0, 0.095, 0.05], [0, 0, -1]);
}
