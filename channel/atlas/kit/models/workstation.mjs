// Ground fixture (kit v2, docs/item-models.md): Desktop PC, flatscreen TV, 42U server rack & radio dispatch desk.
// Frame: ground fixture — origin = centre of footprint on y = 0, front faces +Z, +X = right seen from front.
// Anchors: front (+0.9 m), screen (+Z display point on all variants); radio_desk adds speaker.
// Joints: door (hinge, server_rack only).
export const meta = {
  id: 'workstation',
  kit: 2,
  group: 'fixture',
  title: 'Desktop PC, TV, server rack & radio desk',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['desktop_pc', 'tv', 'server_rack', 'radio_desk'] },
    state: { list: ['off', 'on', 'broken'] },
  },
  defaults: { variant: 'desktop_pc', state: 'off', seed: 1 },
  anchors: ['front', 'screen'],
  samples: [
    { name: 'desktop pc, on', variant: 'desktop_pc', state: 'on', seed: 1 },
    { name: 'tv, on', variant: 'tv', state: 'on', seed: 2 },
    { name: 'server rack, on', variant: 'server_rack', state: 'on', seed: 3 },
    { name: 'radio desk, on', variant: 'radio_desk', state: 'on', seed: 4 },
    { name: 'desktop pc, broken', variant: 'desktop_pc', state: 'broken', seed: 5 },
    { name: 'server rack, broken', variant: 'server_rack', state: 'broken', seed: 6 },
  ],
};

export function build(k, p) {
  const seg = [12, 8, 4][k.lod];
  const variant = p.variant || 'desktop_pc';
  const st = p.state || 'off';

  // Seeded choices made identically across all LODs before variant dispatch
  const pcTowerMat = k.pick(['gun_black', 'plastic_black', 'metal_dark'], 'pc tower finish');
  const pcAccentMat = k.pick(['light_blue', 'light_amber', 'lamp_glow'], 'pc status colour');
  const tvStandStyle = k.pick(['y_legs', 'pedestal'], 'tv stand style');
  const rackCabinetMat = k.pick(['gun_black', 'metal_dark'], 'rack cabinet steel');
  const radioBodyMat = k.pick(['gun_black', 'metal_dark', 'olive'], 'radio console body');

  const ctx = {
    seg,
    st,
    isOn: st === 'on',
    isOff: st === 'off',
    isBroken: st === 'broken',
    screenMat: st === 'on' ? 'screen_on' : 'screen_off',
    pcTowerMat,
    pcAccentMat,
    tvStandStyle,
    rackCabinetMat,
    radioBodyMat,
  };

  k.point('front', [0, 0, 0.9], [0, 0, -1]);

  ({
    desktop_pc: buildDesktopPc,
    tv: buildTv,
    server_rack: buildServerRack,
    radio_desk: buildRadioDesk,
  })[variant]?.(k, ctx);
}

// Helper: rotate an [x, z] offset around [cx, cz] by rotY degrees (matching kit.mjs rotY convention)
function rotXZ(lx, lz, cx, cz, deg) {
  if (!deg) return [cx + lx, cz + lz];
  const t = (deg * Math.PI) / 180;
  const cs = Math.cos(t), sn = Math.sin(t);
  return [cx + lx * cs + lz * sn, cz - lx * sn + lz * cs];
}

// Helper: add broken screen glass shards + soot damage on a vertical +Z display face (flush with rotY around panel center)
function brokenScreenOverlay(k, cx, cy, panelCz, scrDz, w, h, { rotY = 0 } = {}) {
  const [sx1, sz1] = rotXZ(-w * 0.14, scrDz + 0.0045, cx, panelCz, rotY);
  const [sx2, sz2] = rotXZ(w * 0.18, scrDz + 0.0045, cx, panelCz, rotY);
  if (k.lod <= 1) {
    k.box([sx1, cy - h * 0.10, sz1], [w * 0.34, h * 0.28, 0.009], 'glass_dark', { lod: 1, skip: ['-z'], rotY });
    k.box([sx2, cy + h * 0.08, sz2], [w * 0.24, h * 0.22, 0.009], 'soot', { lod: 1, skip: ['-z'], rotY });
  }
  if (k.lod === 0) {
    const [a1x, a1z] = rotXZ(-w * 0.32, scrDz + 0.006, cx, panelCz, rotY);
    const [b1x, b1z] = rotXZ(w * 0.08, scrDz + 0.006, cx, panelCz, rotY);
    const [c1x, c1z] = rotXZ(w * 0.34, scrDz + 0.006, cx, panelCz, rotY);
    const [d1x, d1z] = rotXZ(-w * 0.16, scrDz + 0.006, cx, panelCz, rotY);
    k.limb([a1x, cy + h * 0.28, a1z], [b1x, cy - h * 0.14, b1z], 0.004, 'gun_black', { lod: 0, seg: 4 });
    k.limb([b1x, cy - h * 0.14, b1z], [c1x, cy - h * 0.32, c1z], 0.0035, 'gun_black', { lod: 0, seg: 4 });
    k.limb([b1x, cy - h * 0.14, b1z], [d1x, cy - h * 0.36, d1z], 0.0035, 'gun_black', { lod: 0, seg: 4 });
  }
}

// -----------------------------------------------------------------------------
// 1. DESKTOP PC — widescreen monitor + mid-tower + keyboard + mouse [0.62, 0.48, 0.46]
// -----------------------------------------------------------------------------
function buildDesktopPc(k, c) {
  const { seg, isOn, isBroken, screenMat, pcTowerMat, pcAccentMat } = c;
  const mx = -0.105;
  const mz = -0.075;
  const monYaw = isBroken ? -10 : 0;
  const towerBody = isBroken ? 'metal_dark' : pcTowerMat;
  const powerLed = isOn ? pcAccentMat : (isBroken ? 'soot' : 'metal_dark');

  // --- Monitor stand base & neck (LOD2 silhouette) ---
  k.box([mx, 0, mz - 0.015], [0.20, 0.012, 0.14], 'gun_black', { lod: 2, skip: ['-y'] });
  k.box([mx, 0.012, mz - 0.045], [0.054, 0.175, 0.032], 'gun_metal', { lod: 2 });

  // --- Widescreen monitor panel backing (LOD2 silhouette) ---
  k.box([mx, 0.135, mz], [0.41, 0.26, 0.024], 'gun_black', { lod: 2, rotY: monYaw });

  // Screen display standing 9 mm proud of backing +Z face (no z-fighting)
  const scrW = 0.376, scrH = 0.222;
  const scrDz = 0.0165; // backing +Z is 0.012; screen spans 0.012..0.021
  const [scrX, scrZ] = rotXZ(0, scrDz, mx, mz, monYaw);
  const [ptX, ptZ] = rotXZ(0, scrDz + 0.005, mx, mz, monYaw);
  const monDir = monYaw ? [Math.sin((monYaw * Math.PI) / 180), 0, Math.cos((monYaw * Math.PI) / 180)] : [0, 0, 1];
  k.box([scrX, 0.153, scrZ], [scrW, scrH, 0.009], screenMat, { lod: 1, skip: ['-z'], rotY: monYaw });
  k.point('screen', [ptX, 0.264, ptZ], monDir, { kind: 'screen', size: [scrW, scrH], up: [0, 1, 0] });

  if (k.lod === 0 && !isBroken) {
    // 4-sided raised bezel frame outside [scrW, scrH] so zero overlap with screen
    k.box([mx, 0.375, mz + 0.0175], [0.41, 0.020, 0.011], 'plastic_black', { lod: 0, skip: ['-z'] });
    k.box([mx, 0.135, mz + 0.0175], [0.41, 0.018, 0.011], 'gun_metal', { lod: 0, skip: ['-z'] });
    k.box([mx - 0.1965, 0.153, mz + 0.0175], [0.017, scrH, 0.011], 'plastic_black', { lod: 0, skip: ['-z'] });
    k.box([mx + 0.1965, 0.153, mz + 0.0175], [0.017, scrH, 0.011], 'plastic_black', { lod: 0, skip: ['-z'] });
    // Tiny power indicator LED on lower right chin
    k.limb([mx + 0.165, 0.144, mz + 0.017], [mx + 0.165, 0.144, mz + 0.025], 0.0035, isOn ? 'light_blue' : 'metal_dark', { lod: 0, seg: 6 });
    // Rear VESA electronics bulge & vents
    k.box([mx, 0.18, mz - 0.017], [0.16, 0.12, 0.012], 'plastic_black', { lod: 0, skip: ['+z'] });
  }
  if (isBroken) {
    brokenScreenOverlay(k, mx, 0.264, mz, 0.021, scrW, scrH, { rotY: monYaw });
  }

  // --- Slim Desktop PC Mid-Tower on right (+X) (LOD2 silhouette) ---
  const tx = 0.215, tz = -0.035;
  k.box([tx, 0, tz], [0.172, 0.455, 0.38], towerBody, { lod: 2, skip: ['-y'] });

  // Front intake bezel & controls on +Z face (tower front is at tz + 0.19 = 0.155)
  k.box([tx, 0.035, tz + 0.195], [0.142, 0.29, 0.010], 'rubber', { lod: 1, skip: ['-z'] });
  k.limb([tx - 0.048, 0.405, tz + 0.188], [tx - 0.048, 0.405, tz + 0.200], 0.005, powerLed, { lod: 1, seg: Math.min(seg, 6) });
  // Power button ring
  k.limb([tx, 0.405, tz + 0.188], [tx, 0.405, tz + 0.200], 0.0085, 'chrome', { lod: 0, seg: 8 });

  if (k.lod === 0) {
    // Front mesh horizontal louver ribs (clear of intake backing, 9 mm proud)
    for (let i = 0; i < 6; i++) {
      k.box([tx, 0.060 + i * 0.044, tz + 0.204], [0.124, 0.010, 0.008], 'metal_dark', { lod: 0, skip: ['-z'] });
    }
    // Slim optical/IO bay trim + twin USB ports
    k.box([tx, 0.355, tz + 0.195], [0.142, 0.024, 0.010], 'gun_metal', { lod: 0, skip: ['-z'] });
    k.box([tx + 0.042, 0.400, tz + 0.195], [0.028, 0.012, 0.010], 'plastic_black', { lod: 0, skip: ['-z'] });
    // Left side service panel window/vent facing the monitor (-X face at tx - 0.086)
    k.box([tx - 0.0905, 0.08, tz - 0.02], [0.009, 0.28, 0.25], isBroken ? 'soot' : 'glass_dark', { lod: 0, skip: ['+x'], rotY: isBroken ? 6 : 0 });
    // Rear PSU grille & fan outlet (-Z face at tz - 0.19)
    k.box([tx, 0.025, tz - 0.195], [0.13, 0.085, 0.010], 'gun_metal', { lod: 0, skip: ['+z'] });
    k.limb([tx, 0.32, tz - 0.188], [tx, 0.32, tz - 0.198], 0.045, 'gun_metal', { lod: 0, seg: 10 });
  }
  if (isBroken) {
    k.box([tx - 0.02, 0.39, tz + 0.196], [0.09, 0.055, 0.012], 'soot', { lod: 1, skip: ['-z'] });
  }

  // --- Slim Keyboard in front of monitor (LOD2 silhouette) ---
  const kbYaw = isBroken ? 14 : 0;
  k.box([mx - 0.005, 0, 0.145], [0.33, 0.015, 0.118], 'plastic_black', { lod: 2, skip: ['-y'], rotY: kbYaw });
  if (k.lod <= 1) {
    k.box([mx - 0.005, 0.015, 0.145], [0.30, 0.009, 0.090], 'gun_metal', { lod: 1, skip: ['-y'], rotY: kbYaw });
  }
  if (k.lod === 0 && !isBroken) {
    for (const kz of [0.116, 0.144, 0.172]) {
      k.box([mx - 0.040, 0.024, kz], [0.21, 0.009, 0.016], 'gun_black', { lod: 0, skip: ['-y'] });
    }
    k.box([mx + 0.110, 0.024, 0.144], [0.055, 0.009, 0.072], 'gun_black', { lod: 0, skip: ['-y'] });
  }

  // --- Ergonomic Mouse beside keyboard (LOD1/0) ---
  const msX = isBroken ? 0.095 : 0.105;
  const msZ = isBroken ? 0.180 : 0.145;
  k.ball([msX, 0.015, msZ], 0.028, 'plastic_black', { lod: 1, squash: [0.95, 0.52, 1.65] });
  if (k.lod === 0) {
    k.limb([msX, 0.024, msZ + 0.020], [msX, 0.028, msZ + 0.028], 0.005, 'chrome', { lod: 0, seg: 6 });
    k.limb([msX, 0.012, msZ - 0.042], [tx - 0.04, 0.012, tz - 0.08], 0.0035, 'rubber', { lod: 0, seg: 4 });
  }
}

// -----------------------------------------------------------------------------
// 2. TV — modern thin-bezel 50" flatscreen LED TV [1.15, 0.72, 0.24]
// -----------------------------------------------------------------------------
function buildTv(k, c) {
  const { seg, isOn, isBroken, screenMat, tvStandStyle } = c;
  const tvYaw = isBroken ? -7 : 0;
  const panelZ = -0.012;
  const panelW = 1.14, panelH = 0.63;

  // --- Flatscreen panel chassis (LOD2 silhouette) ---
  k.box([0, 0.080, panelZ], [panelW, panelH, 0.026], 'gun_black', { lod: 2, rotY: tvYaw });

  // --- Stand (splayed Y-legs or center pedestal, keeping LOD2 <= 60 tris) ---
  if (tvStandStyle === 'y_legs') {
    for (const sx of [-1, 1]) {
      const lx = sx * 0.39;
      const footYaw = sx * 18;
      k.box([lx, 0, 0.005], [0.042, 0.014, 0.22], 'metal_dark', { lod: 2, skip: ['-y'], rotY: footYaw });
      const postH = isBroken && sx > 0 ? 0.045 : 0.068;
      k.box([lx, 0.014, panelZ], [0.032, postH, 0.030], 'metal_dark', { lod: 2, skip: ['-y', '+y'] });
    }
    if (k.lod === 0) {
      for (const sx of [-1, 1]) {
        k.limb([sx * 0.39, 0.014, -0.06], [sx * 0.39, 0.080, panelZ], 0.012, 'metal', { lod: 0, seg: 6 });
      }
    }
  } else {
    // Center weighted pedestal base + neck
    k.box([0, 0, 0.005], [0.46, 0.016, 0.23], 'gun_black', { lod: 2, skip: ['-y'] });
    k.box([0, 0.016, panelZ - 0.01], [0.13, 0.068, 0.045], 'metal_dark', { lod: 2, skip: ['-y', '+y'] });
    if (k.lod === 0) {
      k.box([0, 0.016, 0.015], [0.42, 0.008, 0.19], 'metal_dark', { lod: 0, skip: ['-y'] });
    }
  }

  // --- Screen display face (9 mm proud of panel +Z face) ---
  const scrW = 1.106, scrH = 0.594;
  const scrDz = 0.0175;
  const [scrX, scrZ] = rotXZ(0, scrDz, 0, panelZ, tvYaw);
  const [ptX, ptZ] = rotXZ(0, scrDz + 0.005, 0, panelZ, tvYaw);
  const tvDir = tvYaw ? [Math.sin((tvYaw * Math.PI) / 180), 0, Math.cos((tvYaw * Math.PI) / 180)] : [0, 0, 1];
  k.box([scrX, 0.102, scrZ], [scrW, scrH, 0.009], screenMat, { lod: 1, skip: ['-z'], rotY: tvYaw });
  k.point('screen', [ptX, 0.399, ptZ], tvDir, { kind: 'screen', size: [scrW, scrH], up: [0, 1, 0] });

  // Outer ultra-thin bezel strips around screen (non-overlapping, 11 mm proud of panel)
  if (k.lod === 0 && !isBroken) {
    k.box([0, 0.696, panelZ + 0.0185], [panelW, 0.014, 0.011], 'plastic_black', { lod: 0, skip: ['-z'] });
    k.box([0, 0.080, panelZ + 0.0185], [panelW, 0.022, 0.011], 'gun_metal', { lod: 0, skip: ['-z'] });
    k.box([-0.5615, 0.102, panelZ + 0.0185], [0.017, scrH, 0.011], 'plastic_black', { lod: 0, skip: ['-z'] });
    k.box([0.5615, 0.102, panelZ + 0.0185], [0.017, scrH, 0.011], 'plastic_black', { lod: 0, skip: ['-z'] });
    // Center lower IR receiver & power indicator LED
    k.box([0, 0.070, panelZ + 0.010], [0.055, 0.012, 0.016], 'plastic_black', { lod: 0 });
    k.limb([0.015, 0.075, panelZ + 0.014], [0.015, 0.075, panelZ + 0.022], 0.004, isOn ? 'light_blue' : 'light_red', { lod: 0, seg: 6 });
  } else if (k.lod === 1) {
    k.limb([0.015, 0.075, panelZ + 0.012], [0.015, 0.075, panelZ + 0.020], 0.004, isOn ? 'light_blue' : (isBroken ? 'soot' : 'light_red'), { lod: 1, seg: 6 });
  }

  // --- Rear VESA electronics enclosure & cooling slots (LOD1/0) ---
  const [vesaX, vesaZ] = rotXZ(0, -0.028, 0, panelZ, tvYaw);
  k.box([vesaX, 0.145, vesaZ], [0.58, 0.34, 0.030], 'plastic_black', { lod: 1, skip: ['+z'], rotY: tvYaw });
  if (k.lod === 0 && !isBroken) {
    for (const vx of [-0.15, 0.15]) {
      for (const vy of [0.22, 0.42]) {
        k.limb([vx, vy, panelZ - 0.041], [vx, vy, panelZ - 0.050], 0.009, 'metal', { lod: 0, seg: 8 });
      }
    }
    k.box([0.295, 0.18, panelZ - 0.028], [0.010, 0.18, 0.022], 'gun_metal', { lod: 0, skip: ['-x'] });
    k.box([0, 0.45, panelZ - 0.047], [0.46, 0.016, 0.009], 'gun_metal', { lod: 0, skip: ['+z'] });
  }

  if (isBroken) {
    brokenScreenOverlay(k, 0, 0.399, panelZ, 0.022, scrW, scrH, { rotY: tvYaw });
    const [sootX, sootZ] = rotXZ(-0.28, 0.027, 0, panelZ, tvYaw);
    k.box([sootX, 0.56, sootZ], [0.26, 0.12, 0.010], 'soot', { lod: 1, skip: ['-z'], rotY: tvYaw });
  }
}

// -----------------------------------------------------------------------------
// 3. SERVER RACK — 42U hollow steel equipment rack [0.65, 2.0, 0.9]
// -----------------------------------------------------------------------------
function buildServerRack(k, c) {
  const { seg, isOn, isBroken, screenMat, rackCabinetMat } = c;
  const rackMat = isBroken ? 'metal_dark' : rackCabinetMat;

  // --- Hollow 5-piece 42U steel cabinet (40 tris at LOD2) ---
  k.box([-0.305, 0.07, -0.01], [0.030, 1.89, 0.80], rackMat, { lod: 2, skip: ['-y', '+y', '-z'] });
  k.box([0.305, 0.07, -0.01], [0.030, 1.89, 0.80], rackMat, { lod: 2, skip: ['-y', '+y', '-z'] });
  k.box([0, 1.96, -0.01], [0.64, 0.04, 0.84], rackMat, { lod: 2 });
  k.box([0, 0.03, -0.01], [0.64, 0.04, 0.84], rackMat, { lod: 2 });
  k.box([0, 0.07, -0.415], [0.58, 1.89, 0.030], rackMat, { lod: 2, skip: ['-y', '+y', '+x', '-x'] });

  // 4 rubber leveling feet (y = 0..0.03)
  for (const fx of [-0.27, 0.27]) {
    for (const fz of [-0.37, 0.35]) {
      k.cyl([fx, 0, fz], 0.025, 0.030, 'rubber', { lod: 1, seg: Math.min(seg, 6) });
    }
  }

  // Top roof exhaust fan tray & cable entry gland
  k.box([0, 2.00, -0.06], [0.42, 0.014, 0.38], 'gun_metal', { lod: 1, skip: ['-y'] });
  if (k.lod === 0) {
    k.box([0, 2.00, 0.24], [0.28, 0.010, 0.10], 'rubber', { lod: 0, skip: ['-y'] });
    k.box([0, 0.14, -0.435], [0.48, 1.72, 0.010], 'gun_black', { lod: 0, skip: ['+z'] });
  }

  // Interior 19-inch steel mounting rails (LOD1)
  for (const rx of [-0.258, 0.258]) {
    k.box([rx, 0.07, 0.32], [0.024, 1.88, 0.024], 'metal', { lod: 1, skip: ['-y', '+y'] });
  }

  // --- Populated Interior Rack Equipment (UPS, Server Blades, Switch, Rack LCD) ---
  // Bottom 4U UPS battery unit
  k.box([0, 0.09, 0.00], [0.49, 0.20, 0.62], 'gun_black', { lod: 1 });
  k.box([-0.19, 0.232, 0.315], [0.018, 0.012, 0.010], isOn ? 'lamp_glow' : 'metal_dark', { lod: 1, skip: ['-z'] });

  // Stacked 2U/4U server blades (y = 0.32 .. 1.44)
  const units = [
    { y: 0.32, h: 0.16, mat: 'metal_dark' },
    { y: 0.50, h: 0.12, mat: 'gun_metal' },
    { y: 0.64, h: 0.12, mat: 'gun_black' },
    { y: 0.78, h: 0.15, mat: 'metal_dark' },
    { y: 0.95, h: 0.12, mat: 'gun_black' },
    { y: 1.09, h: 0.12, mat: 'gun_metal', knocked: isBroken },
    { y: 1.23, h: 0.16, mat: 'metal_dark' },
    { y: 1.41, h: 0.10, mat: 'gun_black' },
  ];
  for (let idx = 0; idx < units.length; idx++) {
    const u = units[idx];
    const zOff = u.knocked ? 0.09 : 0;
    const yaw = u.knocked ? 11 : 0;
    k.box([0, u.y, 0.01 + zOff], [0.49, u.h, 0.60], u.mat, { lod: 1, rotY: yaw });

    // Glowing blade LEDs on front face (emissive slots in 'on' state)
    const ledY = u.y + u.h * 0.52;
    const ledMatA = isOn && !u.knocked
      ? (idx % 2 === 0 ? 'light_blue' : 'light_amber')
      : (isBroken && idx % 3 === 0 ? 'light_red' : 'metal_dark');
    const ledMatB = isOn && !u.knocked
      ? (idx % 3 === 0 ? 'lamp_glow' : 'light_blue')
      : 'metal_dark';
    k.box([-0.20, ledY, 0.315 + zOff], [0.015, 0.010, 0.010], ledMatA, { lod: 1, skip: ['-z'], rotY: yaw });
    if (k.lod === 0) {
      k.limb([-0.17, ledY + 0.005, 0.308 + zOff], [-0.17, ledY + 0.005, 0.322 + zOff], 0.005, ledMatB, { lod: 0, seg: 6 });
      for (const dx of [-0.07, 0.04, 0.15]) {
        k.box([dx, u.y + 0.016, 0.315 + zOff], [0.090, u.h - 0.032, 0.010], 'gun_black', { lod: 0, skip: ['-z'], rotY: yaw });
      }
      for (const hx of [-0.228, 0.228]) {
        k.box([hx, u.y + 0.015, 0.326 + zOff], [0.012, u.h - 0.030, 0.022], 'metal', { lod: 0, rotY: yaw });
      }
      if (isOn && !u.knocked) {
        for (const lx of [-0.14, -0.115]) {
          k.limb([lx, ledY + 0.005, 0.308], [lx, ledY + 0.005, 0.322], 0.0045, idx % 4 === 1 ? 'light_amber' : 'plastic_green', { lod: 0, seg: 6 });
        }
      }
    }
  }

  // Network core switch unit (y = 1.54) with patch cables
  k.box([0, 1.54, 0.04], [0.49, 0.085, 0.54], 'metal', { lod: 1 });
  if (k.lod === 0) {
    for (let p = 0; p < 6; p++) {
      const px = -0.14 + p * 0.048;
      k.box([px, 1.56, 0.315], [0.026, 0.024, 0.010], 'plastic_black', { lod: 0, skip: ['-z'] });
      if (isOn) {
        k.limb([px, 1.596, 0.308], [px, 1.596, 0.320], 0.004, p % 2 === 0 ? 'light_blue' : 'light_amber', { lod: 0, seg: 4 });
      }
    }
    k.limb([-0.14, 1.57, 0.325], [-0.21, 1.48, 0.345], 0.0045, 'plastic_blue', { lod: 0, seg: 6 });
    k.limb([-0.044, 1.57, 0.325], [-0.19, 1.42, 0.345], 0.0045, 'plastic_yellow', { lod: 0, seg: 6 });
  }

  // Top rack console / LCD monitoring drawer (y = 1.67..1.86)
  k.box([0, 1.67, 0.04], [0.49, 0.19, 0.54], 'gun_black', { lod: 1 });
  const scrW = 0.24, scrH = 0.125;
  k.box([0, 1.702, 0.315], [scrW, scrH, 0.010], screenMat, { lod: 1, skip: ['-z'] });
  k.point('screen', [0, 1.765, 0.322], [0, 0, 1], { kind: 'screen', size: [scrW, scrH], up: [0, 1, 0] });
  if (k.lod === 0) {
    k.limb([0.16, 1.765, 0.308], [0.16, 1.765, 0.322], 0.006, isOn ? 'light_blue' : 'metal_dark', { lod: 0, seg: 6 });
    k.limb([0.19, 1.765, 0.308], [0.19, 1.765, 0.322], 0.006, isBroken ? 'light_red' : (isOn ? 'light_amber' : 'metal_dark'), { lod: 0, seg: 6 });
  }
  if (isBroken) {
    k.box([-0.04, 1.70, 0.324], [0.16, 0.12, 0.010], 'soot', { lod: 1, skip: ['-z'] });
  }

  // --- Hinged Perforated/Glazed Front Door (pivots on left edge toward +Z, 0..115°) ---
  k.joint('door', { pivot: [-0.315, 1.015, 0.422], axis: [0, -1, 0], kind: 'hinge', min: 0, max: 115, rest: isBroken ? 28 : 0 }, () => {
    const glassH = isBroken ? 0.92 : 1.48;
    k.box([0, 0.32, 0.422], [0.48, glassH, 0.014], 'glass_clear', { lod: 2 });

    // 4-sided steel door frame outside glass pane (LOD1)
    k.box([-0.278, 0.07, 0.422], [0.076, 1.89, 0.022], rackMat, { lod: 1, skip: ['-y', '+y'] });
    k.box([0.278, 0.07, 0.422], [0.076, 1.89, 0.022], rackMat, { lod: 1, skip: ['-y', '+y'] });
    k.box([0, 1.80, 0.422], [0.48, 0.16, 0.022], rackMat, { lod: 1, skip: ['+x', '-x'] });
    k.box([0, 0.07, 0.422], [0.48, 0.25, 0.022], rackMat, { lod: 1, skip: ['+x', '-x'] });

    // Swing handle latch on right stile (+X)
    k.box([0.278, 0.96, 0.440], [0.028, 0.13, 0.016], 'chrome', { lod: 1, skip: ['-z'] });

    if (k.lod === 0) {
      for (let s = 0; s < 5; s++) {
        k.box([0, 0.105 + s * 0.036, 0.438], [0.38, 0.014, 0.010], 'gun_black', { lod: 0, skip: ['-z'] });
      }
      for (const hy of [0.22, 1.78]) {
        k.cyl([-0.315, hy, 0.422], 0.010, 0.045, 'chrome', { lod: 0, seg: 8 });
      }
    }
    if (isBroken) {
      k.box([-0.14, 1.24, 0.422], [0.20, 0.34, 0.014], 'glass_dark', { lod: 1 });
      k.box([0.16, 1.56, 0.422], [0.16, 0.24, 0.014], 'glass_dark', { lod: 1 });
      k.box([0.04, 1.81, 0.438], [0.24, 0.13, 0.010], 'soot', { lod: 1, skip: ['-z'] });
    }
  });
}

// -----------------------------------------------------------------------------
// 4. RADIO DESK — ruggedized dispatch / ham transceiver console [0.48, 0.34, 0.32]
// -----------------------------------------------------------------------------
function buildRadioDesk(k, c) {
  const { seg, isOn, isBroken, screenMat, radioBodyMat } = c;
  const bodyMat = isBroken ? 'metal_dark' : radioBodyMat;

  // --- Main sloped transceiver chassis via k.profile (LOD2 silhouette, 12 tris) ---
  const pts = [
    [-0.14, 0.014],
    [0.13, 0.014],
    [0.10, 0.195],
    [-0.14, 0.195],
  ];
  k.profile([0, 0, 0], pts, 0.46, bodyMat, { lod: 2, rotY: -90 });

  // Top meter / cooling pod (LOD2, 12 tris)
  k.box([0, 0.195, -0.04], [0.42, 0.036, 0.18], 'gun_metal', { lod: 2, skip: ['-y'] });

  // Rear-right whip antenna stub (LOD2, <= 0.34 m total height, 12 tris)
  const antTip = isBroken ? [0.245, 0.275, -0.065] : [0.19, 0.335, -0.10];
  k.limb([0.19, 0.228, -0.095], antTip, 0.007, 'rubber', { lod: 2, rEnd: 0.004, seg: Math.min(seg, 6) });

  // Desk microphone stand & curved gooseneck stalk on front-left (LOD2, 12 tris -> total 48 tris)
  const micX = -0.17, micZ = 0.142;
  const micElbow = isBroken ? [-0.19, 0.060, 0.165] : [-0.172, 0.118, 0.150];
  const micHead = isBroken ? [-0.21, 0.085, 0.185] : [-0.145, 0.165, 0.125];
  k.limb([micX, 0.014, micZ], micElbow, 0.006, 'gun_black', { lod: 2, seg: Math.min(seg, 6) });
  k.limb(micElbow, micHead, 0.0055, 'metal_dark', { lod: 1, seg: Math.min(seg, 6) });

  // --- 4 Rubber Feet (y = 0..0.015) ---
  for (const fx of [-0.19, 0.19]) {
    for (const fz of [-0.11, 0.10]) {
      k.cyl([fx, 0, fz], 0.016, 0.015, 'rubber', { lod: 1, seg: Math.min(seg, 6) });
    }
  }

  const zSurf = (y) => 0.13 - (y - 0.014) * (0.03 / 0.181);

  // --- Front Raised Speaker Grille on left (speaker point) ---
  const spkX = -0.12, spkY = 0.115;
  const spkZ = zSurf(spkY);
  k.box([spkX, 0.072, spkZ], [0.13, 0.088, 0.012], 'gun_black', { lod: 1 });
  for (let i = 0; i < 6; i++) {
    const sy = 0.078 + i * 0.0135;
    k.box([spkX, sy, zSurf(sy) + 0.011], [0.116, 0.0068, 0.008], 'metal', { lod: i % 2 === 0 ? 1 : 0, skip: ['-z'] });
  }
  k.point('speaker', [spkX, spkY, spkZ + 0.016], [0, 0, 1]);

  // --- Backlit LCD Display on center-right (screen point facing +Z) ---
  const scrX = 0.045, scrY = 0.128;
  const scrZ = zSurf(scrY);
  const scrW = 0.148, scrH = 0.048;
  k.box([scrX, 0.098, scrZ], [0.166, 0.060, 0.012], 'gun_black', { lod: 1 });
  k.box([scrX, 0.104, scrZ + 0.011], [scrW, scrH, 0.009], screenMat, { lod: 1, skip: ['-z'] });
  k.point('screen', [scrX, 0.128, scrZ + 0.016], [0, 0, 1], { kind: 'screen', size: [scrW, scrH], up: [0, 1, 0] });

  // --- Frequency Dial (chrome/metal) & Rotary Squelch Knobs ---
  const dialZ = zSurf(0.065);
  k.limb([0.172, 0.068, dialZ - 0.004], [0.172, 0.068, dialZ + 0.026], 0.025, 'chrome', { lod: 1, seg: Math.min(seg, 12) });
  if (k.lod === 0) {
    k.limb([0.172, 0.068, dialZ + 0.018], [0.172, 0.068, dialZ + 0.028], 0.021, 'gun_black', { lod: 0, seg: 10 });
    k.box([0.172, 0.074, dialZ + 0.029], [0.007, 0.014, 0.007], 'plastic_orange', { lod: 0 });
  }

  for (const kx of [0.005, 0.052, 0.099]) {
    const kz = zSurf(0.055);
    k.limb([kx, 0.055, kz - 0.004], [kx, 0.055, kz + 0.018], 0.012, 'metal', { lod: 1, seg: Math.min(seg, 8) });
    if (k.lod === 0) {
      k.box([kx, 0.058, kz + 0.019], [0.0065, 0.009, 0.0065], 'plastic_white', { lod: 0 });
    }
  }

  // --- Desk Microphone Weighted Base, Windscreen Capsule & Coiled Cord ---
  k.box([micX, 0, micZ], [0.076, 0.018, 0.088], 'gun_black', { lod: 1, skip: ['-y'] });
  k.ball(micHead, 0.016, 'rubber', { lod: 1, squash: [0.9, 0.9, 1.35] });
  if (k.lod === 0) {
    k.limb(micElbow, [micHead[0] - 0.006, micHead[1] - 0.010, micHead[2] + 0.006], 0.009, 'chrome', { lod: 0, seg: 8 });
    k.box([micX, 0.018, micZ + 0.018], [0.044, 0.009, 0.022], 'plastic_red', { lod: 0, skip: ['-y'] });
    k.limb([micX + 0.032, 0.012, micZ - 0.038], [-0.075, 0.038, 0.130], 0.004, 'rubber', { lod: 0, seg: 6 });

    k.cyl([0.19, 0.230, -0.095], 0.013, 0.016, 'brass', { lod: 0, seg: 8 });

    const ledZ = zSurf(0.168);
    k.limb([-0.01, 0.168, ledZ - 0.002], [-0.01, 0.168, ledZ + 0.010], 0.004, isOn ? 'lamp_glow' : 'metal_dark', { lod: 0, seg: 6 });
    k.limb([0.025, 0.168, ledZ - 0.002], [0.025, 0.168, ledZ + 0.010], 0.004, isOn ? 'light_amber' : 'metal_dark', { lod: 0, seg: 6 });
    k.limb([0.060, 0.168, ledZ - 0.002], [0.060, 0.168, ledZ + 0.010], 0.004, isBroken ? 'light_red' : (isOn ? 'light_red' : 'metal_dark'), { lod: 0, seg: 6 });

    for (let b = 0; b < 4; b++) {
      const bx = -0.155 + b * 0.024;
      k.box([bx, 0.036, zSurf(0.040) + 0.005], [0.015, 0.010, 0.010], b === 0 ? 'plastic_red' : 'plastic_white', { lod: 0, skip: ['-z'] });
    }

    for (let f = 0; f < 7; f++) {
      const fx = -0.15 + f * 0.050;
      k.box([fx, 0.035, -0.148], [0.008, 0.135, 0.016], 'metal_dark', { lod: 0, skip: ['+z'] });
    }
  }

  if (isBroken) {
    brokenScreenOverlay(k, scrX, scrY, scrZ, 0.016, scrW, scrH);
    k.box([0.14, 0.195, 0.01], [0.12, 0.045, 0.11], 'soot', { lod: 1, skip: ['-y'] });
  }
}
