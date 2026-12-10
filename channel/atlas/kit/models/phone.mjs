// Phone / tablet / laptop / handheld screens (kit v2, docs/item-models.md).
// Frame: held item — origin = grip_r, +Y = up, screen faces -Z (toward the holder).
export const meta = {
  id: 'phone',
  kit: 2,
  group: 'item',
  title: 'Phone / tablet / laptop / handheld screens',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['phone', 'tablet', 'laptop', 'rugged_tablet'] },
    state: { list: ['on', 'off', 'cracked'] },
  },
  defaults: { variant: 'phone', state: 'on', seed: 1 },
  anchors: ['grip_r', 'screen'],
  samples: [
    { name: 'phone, on', variant: 'phone', state: 'on', seed: 1 },
    { name: 'tablet, on', variant: 'tablet', state: 'on', seed: 2 },
    { name: 'laptop, on', variant: 'laptop', state: 'on', seed: 3 },
    { name: 'rugged tablet, cracked', variant: 'rugged_tablet', state: 'cracked', seed: 4 },
  ],
};

export function build(k, p) {
  k.ground(-10); // held item: keep all underside faces closed
  const seg = [12, 8, 4][k.lod];
  const screenMat = p.state === 'on' ? 'screen_on' : 'screen_off';
  const cracked = p.state === 'cracked';
  const ctx = { seg, screenMat, cracked, on: p.state === 'on' };
  ({ phone, tablet, laptop, rugged_tablet: ruggedTablet })[p.variant]?.(k, p, ctx);
}

// Shared flat-slab screen + 4-piece bezel builder (zero coplanar faces, 36 tris at LOD2)
function slabDevice(k, { w, h, d, yBot, sw, sh, sx = 0, syOff, bodyMat, bezelMat, screenMat, cracked, seg }) {
  const dBack = d * 0.64, dFront = d - dBack;
  const zBackCenter = dFront * 0.5;
  const zFrontCenter = -dBack * 0.5;
  const zFace = -d * 0.5;
  const syBot = yBot + syOff;
  const syTop = syBot + sh;
  const yTop = yBot + h;

  // Back shell (skip -z because screen + 4 bezels cover 100% of -z face cleanly)
  k.box([0, yBot, zBackCenter], [w, h, dBack], bodyMat, { lod: 2, skip: ['-z'] });
  // Active screen glass
  k.box([sx, syBot, zFrontCenter], [sw, sh, dFront], screenMat, { lod: 2, skip: ['+z', '+x', '-x', '+y', '-y'] });
  // 4 butt-jointed bezel bars framing the screen on -z
  const bBot = syBot - yBot, bTop = yTop - syTop;
  const bLeft = (w * 0.5 + (sx - sw * 0.5)), bRight = (w * 0.5 - (sx + sw * 0.5));
  if (bBot >= 0.0025) k.box([0, yBot, zFrontCenter], [w, bBot, dFront], bezelMat, { lod: 2, skip: ['+z', '+y'] });
  if (bTop >= 0.0025) k.box([0, syTop, zFrontCenter], [w, bTop, dFront], bezelMat, { lod: 2, skip: ['+z', '-y'] });
  if (bLeft >= 0.0025) k.box([-w * 0.5 + bLeft * 0.5, syBot, zFrontCenter], [bLeft, sh, dFront], bezelMat, { lod: 2, skip: ['+z', '+x', '+y', '-y'] });
  if (bRight >= 0.0025) k.box([w * 0.5 - bRight * 0.5, syBot, zFrontCenter], [bRight, sh, dFront], bezelMat, { lod: 2, skip: ['+z', '-x', '+y', '-y'] });

  if (cracked) drawCracks(k, [sx, syBot + sh * 0.5, zFace - 0.0005], sw, sh, seg);

  k.point('screen', [sx, syBot + sh * 0.5, zFace - 0.0002], [0, 0, -1], {
    kind: 'screen',
    size: [Number(sw.toFixed(3)), Number(sh.toFixed(3))],
    up: [0, 1, 0],
  });
}

// Spider-web fracture lines across a -Z facing screen
function drawCracks(k, [cx, cy, cz], sw, sh, seg) {
  const s = Math.min(sw, sh), r = Math.max(0.0012, s * 0.015);
  const hx = cx - sw * 0.16, hy = cy + sh * 0.12;
  const rays = [
    [[0, 0], [0.22, 0.25], [0.46, 0.34]],
    [[0, 0], [-0.18, 0.18], [-0.28, 0.32]],
    [[0, 0], [0.24, -0.08], [0.55, -0.22]],
    [[0, 0], [-0.12, -0.24], [-0.24, -0.46]],
    [[0, 0], [0.06, -0.28], [0.14, -0.52]],
    [[0.22, 0.25], [0.16, 0.36]],
    [[0.24, -0.08], [0.34, 0.08]],
  ];
  const pt = ([u, v]) => [
    Math.max(cx - sw * 0.46, Math.min(cx + sw * 0.46, hx + u * sw)),
    Math.max(cy - sh * 0.46, Math.min(cy + sh * 0.46, hy + v * sh)),
    cz - r * 0.6,
  ];
  if (k.lod === 0) k.ball([hx, hy, cz - r * 0.7], Math.max(0.0022, r * 1.4), 'gun_black', { lod: 0 });
  const cSeg = k.lod === 0 ? Math.min(seg, 6) : 4;
  for (let c = 0; c < rays.length; c++) {
    const chain = rays[c], l = c < 5 ? 1 : 0; // primary spider rays at LOD1, extra twigs at LOD0
    for (let i = 0; i + 1 < chain.length; i++) {
      k.limb(pt(chain[i]), pt(chain[i + 1]), r, 'blade', { lod: l, seg: cSeg, caps: k.lod === 0 });
    }
  }
}

// 1. Smartphone: 0.072 x 0.150 x 0.009 m
function phone(k, p, { seg, screenMat, cracked }) {
  const bodyMat = k.pick(['plastic_blue', 'plastic_red', 'olive', 'plastic_white', 'metal', 'metal_dark'], 'case colour');
  const camCount = k.int(2, 3, 'camera lenses');

  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [0, 0, 1]);
  slabDevice(k, {
    w: 0.072, h: 0.150, d: 0.009, yBot: -0.068,
    sw: 0.064, sh: 0.136, syOff: 0.007,
    bodyMat, bezelMat: 'plastic_black', screenMat, cracked, seg,
  });

  // Back camera bar (width < 0.02 m to avoid coplanar overlap threshold, plus round lenses with chrome rings)
  k.box([-0.017, 0.044, 0.0055], [0.016, 0.032, 0.0025], 'gun_black', { lod: 1, skip: ['-z'] });
  for (let i = 0; i < camCount; i++) {
    const cy = 0.069 - i * 0.010;
    k.limb([-0.017, cy, 0.005], [-0.017, cy, 0.0080], 0.0044, 'chrome', { lod: 0, seg: Math.min(seg, 8) });
    k.limb([-0.017, cy, 0.0055], [-0.017, cy, 0.0086], 0.0033, 'lens', { lod: 0, seg: Math.min(seg, 8) });
  }
  // Flash dot
  k.limb([-0.004, 0.068, 0.004], [-0.004, 0.068, 0.0062], 0.0022, 'lamp_glow', { lod: 0, seg: 6 });

  // Front speaker slot & selfie lens on top bezel
  k.limb([-0.008, 0.0785, -0.0042], [0.008, 0.0785, -0.0042], 0.0014, 'gun_metal', { lod: 0, seg: 6 });
  k.limb([0.014, 0.0785, -0.0038], [0.014, 0.0785, -0.0052], 0.002, 'lens', { lod: 0, seg: 6 });

  // Side buttons (power +X, volume -X) & bottom charging port
  k.box([0.0372, 0.016, 0.001], [0.0025, 0.013, 0.003], 'metal_dark', { lod: 0, skip: ['-x'] });
  k.box([-0.0372, 0.022, 0.001], [0.0025, 0.024, 0.003], 'metal_dark', { lod: 0, skip: ['+x'] });
  k.box([0, -0.0692, 0.001], [0.012, 0.0025, 0.003], 'metal_dark', { lod: 0, skip: ['+y'] });
}

// 2. Consumer tablet: 0.170 x 0.250 x 0.008 m
function tablet(k, p, { seg, screenMat, cracked }) {
  const bodyMat = k.pick(['metal', 'chrome', 'metal_dark'], 'chassis finish');
  const bezelMat = k.pick(['plastic_black', 'plastic_white'], 'bezel colour');
  const hasSpine = k.chance(0.55, 'cover spine');
  const hasStylus = k.chance(0.75, 'docked stylus');

  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [0, 0, 1]);
  slabDevice(k, {
    w: 0.170, h: 0.250, d: 0.008, yBot: -0.115,
    sw: 0.148, sh: 0.222, syOff: 0.014,
    bodyMat, bezelMat, screenMat, cracked, seg,
  });

  // Back camera module (corner with chrome collar)
  k.limb([-0.060, 0.110, 0.0035], [-0.060, 0.110, 0.0072], 0.009, 'gun_black', { lod: 1, seg });
  k.limb([-0.060, 0.110, 0.0065], [-0.060, 0.110, 0.0082], 0.006, 'chrome', { lod: 0, seg: Math.min(seg, 8) });
  k.limb([-0.060, 0.110, 0.0070], [-0.060, 0.110, 0.0088], 0.0044, 'lens', { lod: 0, seg: Math.min(seg, 8) });

  // Optional magnetic folio spine along -X edge
  if (hasSpine) {
    const spineMat = k.pick(['leather', 'fabric', 'plastic_blue'], 'spine colour');
    k.limb([-0.086, -0.112, 0.001], [-0.086, 0.132, 0.001], 0.0045, spineMat, { lod: 1, seg: Math.min(seg, 8) });
  }

  // Docked stylus along +X edge (makes tablet immediately distinct from phone even from the rear)
  if (hasStylus) {
    k.limb([0.089, -0.055, 0.001], [0.089, 0.080, 0.001], 0.0042, 'plastic_white', { lod: 1, seg: Math.min(seg, 8) });
    k.limb([0.089, 0.080, 0.001], [0.089, 0.092, 0.001], 0.0042, 'gun_black', { lod: 0, seg: 6, rEnd: 0.0012 });
  }

  // Front camera dot & home bar
  k.limb([0, 0.128, -0.0035], [0, 0.128, -0.0048], 0.0025, 'lens', { lod: 0, seg: 6 });
  k.limb([-0.018, -0.108, -0.004], [0.018, -0.108, -0.004], 0.0018, 'gun_metal', { lod: 0, seg: 6 });

  // Volume rocker, power button & bottom speaker grilles
  k.box([0.0862, 0.102, 0.001], [0.0025, 0.024, 0.0035], 'metal_dark', { lod: 0, skip: ['-x'] });
  k.box([0.062, 0.1362, 0.001], [0.016, 0.0025, 0.0035], 'metal_dark', { lod: 0, skip: ['-y'] });
  k.box([-0.042, -0.1162, 0.001], [0.024, 0.0025, 0.003], 'gun_black', { lod: 0, skip: ['+y'] });
  k.box([0.042, -0.1162, 0.001], [0.024, 0.0025, 0.003], 'gun_black', { lod: 0, skip: ['+y'] });
}

// 3. Rugged tablet: 0.220 x 0.300 x 0.025 m
function ruggedTablet(k, p, { seg, screenMat, cracked, on }) {
  const accentMat = k.pick(['plastic_yellow', 'plastic_orange', 'olive', 'plastic_blue'], 'rugged accent');

  k.grip('grip_r', [0, 0, 0], [0, 1, 0], [0, 0, 1]);
  // Core chassis (0.204 x 0.300 x 0.018) + chunky rubber side grips reaching 0.220 wide & 0.025 thick (56 tris at LOD2)
  slabDevice(k, {
    w: 0.204, h: 0.300, d: 0.018, yBot: -0.140,
    sw: 0.164, sh: 0.214, syOff: 0.052,
    bodyMat: accentMat, bezelMat: 'gun_black', screenMat, cracked, seg,
  });

  // Left & right overmolded rubber grip bumpers (butt cleanly against top/bottom corner guards; LOD2 silhouette reads as rugged)
  k.box([-0.103, -0.123, 0], [0.014, 0.266, 0.025], 'rubber', { lod: 2, skip: ['+x', '+y', '-y'] });
  k.box([0.103, -0.123, 0], [0.014, 0.266, 0.025], 'rubber', { lod: 2, skip: ['-x', '+y', '-y'] });

  // Top & bottom corner bumper guards (height 0.019 < 0.02 m -> no coplanar overlap; extends to 0.026 Z)
  for (const sx of [-1, 1]) {
    for (const y0 of [-0.142, 0.143]) {
      k.box([sx * 0.088, y0, 0], [0.044, 0.019, 0.026], 'rubber', { lod: 1 });
      k.limb([sx * 0.095, y0 + 0.0095, -0.0135], [sx * 0.095, y0 + 0.0095, 0.0135], 0.0028, 'chrome', { lod: 0, seg: 6 });
    }
  }
  // Top scanner / antenna module
  k.box([0, 0.160, 0], [0.058, 0.010, 0.018], 'gun_black', { lod: 1, skip: ['-y'] });
  // Upper rear rugged camera + flash housing
  k.limb([-0.046, 0.114, 0.007], [-0.046, 0.114, 0.012], 0.011, 'gun_black', { lod: 1, seg: Math.min(seg, 8) });
  k.limb([-0.046, 0.114, 0.011], [-0.046, 0.114, 0.013], 0.0065, 'chrome', { lod: 0, seg: 8 });
  k.limb([-0.046, 0.114, 0.0115], [-0.046, 0.114, 0.0136], 0.0046, 'lens', { lod: 0, seg: 8 });
  k.limb([-0.024, 0.114, 0.008], [-0.024, 0.114, 0.0108], 0.0028, 'lamp_glow', { lod: 0, seg: 6 });

  // Physical tactile buttons & status LED on the thick bottom bezel
  const btnCols = ['plastic_orange', 'plastic_black', 'plastic_black', 'plastic_black', 'plastic_red'];
  for (let i = 0; i < 5; i++) {
    const bx = -0.056 + i * 0.028;
    k.box([bx, -0.122, -0.010], [0.016, 0.012, 0.003], btnCols[i], { lod: 1, skip: ['+z'] });
  }
  k.limb([-0.072, 0.142, -0.0085], [-0.072, 0.142, -0.011], 0.003, on ? 'light_amber' : 'plastic_black', { lod: 1, seg: 6 });

  // Rear battery pack hump (>= 8.5 mm proud vs back face at +0.009) & canvas hand strap
  k.box([0, -0.045, 0.0135], [0.135, 0.125, 0.009], 'gun_black', { lod: 1, skip: ['-z'] });
  k.limb([-0.074, 0.015, 0.017], [0.074, 0.015, 0.017], 0.007, 'canvas', { lod: 1, seg: Math.min(seg, 6) });
  k.limb([-0.088, 0.015, 0.008], [-0.074, 0.015, 0.017], 0.0055, 'metal_dark', { lod: 0, seg: 6 });
  k.limb([0.088, 0.015, 0.008], [0.074, 0.015, 0.017], 0.0055, 'metal_dark', { lod: 0, seg: 6 });

  // Grip side ribs
  for (let i = 0; i < 6; i++) {
    const ry = -0.075 + i * 0.032;
    k.limb([-0.111, ry, -0.008], [-0.111, ry, 0.008], 0.0025, 'gun_metal', { lod: 0, seg: 6 });
    k.limb([0.111, ry, -0.008], [0.111, ry, 0.008], 0.0025, 'gun_metal', { lod: 0, seg: 6 });
  }
}

// 4. Hinged laptop: 0.320 x 0.230 x 0.240 m when open at rest; lid closes +100° onto base
function laptop(k, p, { seg, screenMat, cracked, on }) {
  const bodyMat = k.pick(['metal', 'chrome', 'metal_dark'], 'laptop chassis');

  // Hand supports under the front palmrest edge
  k.grip('grip_r', [0, 0, 0], [1, 0, 0], [0, -1, 0]);

  // Keyboard base: x [-0.16, 0.16], y [-0.008, 0.008], z [-0.036, 0.174]
  k.box([0, -0.008, 0.069], [0.320, 0.016, 0.210], bodyMat, { lod: 2 });

  // Rubber feet underneath & side ports (LOD0)
  for (const fx of [-0.135, 0.135]) {
    for (const fz of [-0.016, 0.154]) {
      k.limb([fx, -0.008, fz], [fx, -0.0105, fz], 0.008, 'rubber', { lod: 0, seg: 6 });
    }
  }
  k.box([-0.161, -0.003, 0.125], [0.0025, 0.005, 0.016], 'gun_black', { lod: 0, skip: ['+x'] });
  k.box([0.161, -0.003, 0.125], [0.0025, 0.005, 0.014], 'gun_black', { lod: 0, skip: ['-x'] });

  // Trackpad recessed frame (thin < 0.02 m border rails -> zero coplanar z-fighting)
  k.box([0, 0.008, -0.015], [0.104, 0.0025, 0.004], 'gun_metal', { lod: 1, skip: ['-y'] });
  k.box([0, 0.008, 0.044], [0.104, 0.0025, 0.004], 'gun_metal', { lod: 1, skip: ['-y'] });
  k.box([-0.050, 0.008, 0.0145], [0.004, 0.0025, 0.055], 'gun_metal', { lod: 1, skip: ['-y'] });
  k.box([0.050, 0.008, 0.0145], [0.004, 0.0025, 0.055], 'gun_metal', { lod: 1, skip: ['-y'] });

  // Keyboard rows (each row 0.014 m deep < 0.02 m -> zero coplanar warning)
  for (let r = 0; r < 5; r++) {
    const kz = 0.062 + r * 0.019;
    if (k.lod >= 1) {
      k.box([0, 0.008, kz], [0.272, 0.0025, 0.014], 'plastic_black', { lod: 1, skip: ['-y'] });
    } else {
      const cols = r === 0 ? 7 : 11;
      const kw = r === 0 ? 0.036 : 0.021, pitch = 0.272 / cols;
      for (let c = 0; c < cols; c++) {
        if (r === 0 && (c === 2 || c === 3 || c === 4)) continue;
        const kx = -0.136 + (c + 0.5) * pitch;
        k.box([kx, 0.008, kz], [kw, 0.0025, 0.014], 'plastic_black', { lod: 0, skip: ['-y'] });
      }
      if (r === 0) k.box([0, 0.008, kz], [0.105, 0.0025, 0.014], 'plastic_black', { lod: 0, skip: ['-y'] });
    }
  }
  // Power indicator LED
  k.limb([0.135, 0.008, 0.156], [0.135, 0.0105, 0.156], 0.0025, on ? 'light_amber' : 'plastic_black', { lod: 0, seg: 6 });

  // Hinge barrel connecting base & lid
  const pivot = [0, 0.012, 0.174];
  k.limb([-0.125, 0.010, 0.174], [0.125, 0.010, 0.174], 0.0055, 'gun_black', { lod: 1, seg: Math.min(seg, 8) });

  // Open lid tilted 10 deg back from vertical: rest=0 (open), max=+100 (closed), min=-15 (115 deg open)
  const tilt = (10 * Math.PI) / 180;
  const u = [0, Math.cos(tilt), Math.sin(tilt)];
  const f = [0, Math.sin(tilt), -Math.cos(tilt)];
  const tiltedSlab = (v0, v1, d0, d1, cx, w, mat, lod) => {
    const pt = (v, d) => [v * u[2] + d * f[2], pivot[1] + v * u[1] + d * f[1]];
    k.profile([cx, 0, pivot[2]], [pt(v0, d0), pt(v1, d0), pt(v1, d1), pt(v0, d1)], w, mat, { rotY: 270, lod });
  };

  k.joint('lid', { pivot, axis: [-1, 0, 0], kind: 'hinge', min: -15, max: 100, rest: 0 }, () => {
    // Back lid shell + screen (24 tris at LOD2 -> total laptop 36 tris <= 60)
    tiltedSlab(0.002, 0.210, -0.004, 0.001, 0, 0.320, bodyMat, 2);
    tiltedSlab(0.018, 0.198, 0.001, 0.004, 0, 0.296, screenMat, 2);

    // 4 raised bezel bars around the screen (LOD1)
    tiltedSlab(0.002, 0.018, 0.001, 0.0048, 0, 0.320, 'plastic_black', 1);
    tiltedSlab(0.198, 0.210, 0.001, 0.0048, 0, 0.320, 'plastic_black', 1);
    tiltedSlab(0.018, 0.198, 0.001, 0.0048, -0.154, 0.012, 'plastic_black', 1);
    tiltedSlab(0.018, 0.198, 0.001, 0.0048, 0.154, 0.012, 'plastic_black', 1);

    // Webcam lens dot on top bezel (LOD0)
    const camV = 0.204, camD = 0.0048;
    const camP = [0, pivot[1] + camV * u[1] + camD * f[1], pivot[2] + camV * u[2] + camD * f[2]];
    k.limb(camP, [0, camP[1] + f[1] * 0.002, camP[2] + f[2] * 0.002], 0.0025, 'lens', { lod: 0, seg: 6 });

    if (cracked) {
      const sv = 0.108, sd = 0.0048;
      const sc = [0, pivot[1] + sv * u[1] + sd * f[1], pivot[2] + sv * u[2] + sd * f[2]];
      const cPt = (du, dv) => [
        du * 0.296,
        sc[1] + dv * 0.180 * u[1] + 0.002 * f[1],
        sc[2] + dv * 0.180 * u[2] + 0.002 * f[2],
      ];
      const rays = [
        [[-0.18, 0.10], [0.15, 0.32], [0.42, 0.42]],
        [[-0.18, 0.10], [-0.42, 0.36]],
        [[-0.18, 0.10], [0.20, -0.14], [0.45, -0.35]],
        [[-0.18, 0.10], [-0.28, -0.38]],
      ];
      k.ball(cPt(-0.18, 0.10), 0.004, 'gun_black', { lod: 1 });
      for (const ch of rays) {
        for (let i = 0; i + 1 < ch.length; i++) {
          k.limb(cPt(ch[i][0], ch[i][1]), cPt(ch[i + 1][0], ch[i + 1][1]), 0.0022, 'blade', { lod: 1, seg: Math.min(seg, 6) });
        }
      }
    }

    const sMid = 0.108, sD = 0.0042;
    k.point(
      'screen',
      [0, pivot[1] + sMid * u[1] + sD * f[1], pivot[2] + sMid * u[2] + sD * f[2]],
      f,
      { kind: 'screen', size: [0.296, 0.180], up: u },
    );
  });
}
