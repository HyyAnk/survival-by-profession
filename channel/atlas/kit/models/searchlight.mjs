// Ground fixture (kit v2, docs/item-models.md): Site searchlight & floodlight tower family.
// Frame: ground fixture (held: false) — origin = centre of footprint on y = 0, front faces +Z, +X = right seen from front.
// Anchors: use (power switch / control panel / handle), light (beam origin +Z inside tilt).
// Joints: mast (slide Y, tripod & tower), pan (hinge Y inside mast), tilt (hinge X inside pan).
export const meta = {
  id: 'searchlight',
  kit: 2,
  group: 'fixture',
  title: 'Site searchlight & floodlight tower',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['tripod', 'tower', 'hand_spot'] },
    state: { list: ['off', 'on', 'broken'] },
  },
  defaults: { variant: 'tripod', state: 'off', seed: 1 },
  anchors: ['use', 'light'],
  samples: [
    { name: 'tripod · on', variant: 'tripod', state: 'on', seed: 1 },
    { name: 'tower · on', variant: 'tower', state: 'on', seed: 2 },
    { name: 'hand_spot · on', variant: 'hand_spot', state: 'on', seed: 3 },
    { name: 'tripod · off', variant: 'tripod', state: 'off', seed: 4 },
    { name: 'tower · broken', variant: 'tower', state: 'broken', seed: 5 },
    { name: 'hand_spot · broken', variant: 'hand_spot', state: 'broken', seed: 6 },
  ],
};

export function build(k, p) {
  const variant = p.variant || 'tripod';
  const st = p.state || 'off';
  const seg = [12, 8, 4][k.lod];
  const segRound = [12, 8, 6][k.lod];
  const segFine = [8, 6, 4][k.lod];

  // Seeded choices made identically across all LODs before any variant dispatch
  const tripodStandMat = k.pick(['plastic_yellow', 'plastic_orange', 'plastic_red'], 'tripod stand colour');
  const tripodLampMat = k.pick(['plastic_yellow', 'plastic_orange', 'gun_black'], 'tripod lamp colour');
  const towerBodyMat = k.pick(['plastic_yellow', 'plastic_orange', 'olive', 'metal'], 'tower enclosure colour');
  const spotBodyMat = k.pick(['plastic_yellow', 'plastic_red', 'gun_black', 'plastic_blue'], 'hand spot colour');

  const isOn = st === 'on';
  const isBroken = st === 'broken';

  const ctx = {
    seg,
    segRound,
    segFine,
    st,
    isOn,
    isBroken,
    lensMat: isOn ? 'lamp_glow' : (isBroken ? 'glass_dark' : 'lens'),
    indMat: isOn ? 'plastic_green' : (isBroken ? 'soot' : 'metal_dark'),
    tripodStandMat: isBroken ? 'metal_dark' : tripodStandMat,
    tripodLampMat: isBroken ? 'metal_dark' : tripodLampMat,
    towerBodyMat: isBroken ? 'metal_dark' : towerBodyMat,
    spotBodyMat: isBroken ? 'metal_dark' : spotBodyMat,
  };

  ({ tripod: buildTripod, tower: buildTower, hand_spot: buildHandSpot })[variant]?.(k, ctx);
}

// -----------------------------------------------------------------------------
// Helper: halogen work-light pod with recessed lens, cooling fins & wire cage
// Centered at [cx, cy, cz]; depth faces +Z; lens + cowl + optional cage
// -----------------------------------------------------------------------------
function drawHalogenPod(k, c, cx, cy, cz, opts = {}) {
  const { segFine, isBroken, lensMat, tripodLampMat } = c;
  const w = opts.w ?? 0.21;
  const h = opts.h ?? 0.17;
  const d = opts.d ?? 0.12;
  const rotZ = opts.rotZ ?? 0;
  const bodyMat = opts.bodyMat ?? tripodLampMat;
  const lensSlot = opts.lensMat ?? lensMat;

  // Rear housing box (LOD2 when primary pod)
  k.box([cx, cy - h / 2, cz - 0.01], [w, h, d - 0.02], bodyMat, { lod: opts.lod ?? 1, rotZ });

  // Black front bezel collar projecting forward from housing
  const bzD = 0.032;
  const bzZ = cz + d / 2 - 0.008;
  k.box([cx, cy + h / 2 - 0.016, bzZ], [w + 0.014, 0.018, bzD], 'gun_black', { lod: 1, rotZ });
  k.box([cx, cy - h / 2 - 0.002, bzZ], [w + 0.014, 0.018, bzD], 'gun_black', { lod: 1, rotZ });
  k.box([cx - w / 2 + 0.002, cy - h / 2 + 0.014, bzZ], [0.018, h - 0.028, bzD], 'gun_black', { lod: 1, rotZ });
  k.box([cx + w / 2 - 0.002, cy - h / 2 + 0.014, bzZ], [0.018, h - 0.028, bzD], 'gun_black', { lod: 1, rotZ });

  // Emissive / glass lens recessed inside bezel (0.014 m proud of housing front face)
  k.box([cx, cy - (h - 0.038) / 2, cz + d / 2 - 0.012], [w - 0.036, h - 0.038, 0.014], lensSlot, { lod: 1, rotZ, skip: ['-z'] });

  // Broken state: jagged dark crack bar & soot scorch across housing
  if (isBroken) {
    k.limb([cx - w * 0.34, cy - h * 0.28, cz + d / 2 + 0.002], [cx + w * 0.30, cy + h * 0.24, cz + d / 2 + 0.002], 0.007, 'gun_black', { lod: 0, seg: 4 });
    k.box([cx, cy + h * 0.12, cz - d / 2 - 0.008], [w * 0.72, h * 0.45, 0.014], 'soot', { lod: 0, rotZ });
  }

  // LOD0 details: rear cooling fins, protective wire cage over +Z face, rear handle
  if (k.lod === 0) {
    for (let i = -2; i <= 2; i++) {
      k.box([cx + i * (w * 0.17), cy - h * 0.36, cz - d / 2 - 0.006], [0.010, h * 0.72, 0.018], 'gun_metal', { lod: 0, rotZ, skip: ['+z'] });
    }
    // Protective wire cage grid in front of lens
    const cgZ = cz + d / 2 + 0.016;
    const gx0 = cx - w * 0.43, gx1 = cx + w * 0.43;
    const gy0 = cy - h * 0.34, gy1 = cy + h * 0.34;
    if (!isBroken || !opts.skipBrokenCage) {
      for (const gy of [gy0, cy, gy1]) {
        k.limb([gx0, gy, cgZ], [gx1, gy, cgZ], 0.006, 'gun_metal', { lod: 0, seg: segFine, caps: false });
      }
      for (const gx of [gx0, cx, gx1]) {
        k.limb([gx, gy0, cgZ], [gx, gy1, cgZ], 0.006, 'gun_metal', { lod: 0, seg: segFine, caps: false });
      }
    }
    // Top carry handle arch on pod
    k.limb([cx - 0.045, cy + h / 2, cz - 0.01], [cx - 0.045, cy + h / 2 + 0.038, cz - 0.01], 0.007, 'rubber', { lod: 0, seg: 6 });
    k.limb([cx + 0.045, cy + h / 2, cz - 0.01], [cx + 0.045, cy + h / 2 + 0.038, cz - 0.01], 0.007, 'rubber', { lod: 0, seg: 6 });
    k.limb([cx - 0.045, cy + h / 2 + 0.038, cz - 0.01], [cx + 0.045, cy + h / 2 + 0.038, cz - 0.01], 0.008, 'rubber', { lod: 0, seg: 6 });
  }
}

// -----------------------------------------------------------------------------
// 1. TRIPOD WORK LIGHT — [0.95, 1.85, 0.95]
// 3 splayed tubular legs, locking collar, telescoping mast, T-bar twin work lights
// -----------------------------------------------------------------------------
function buildTripod(k, c) {
  const { seg, segFine, isOn, isBroken, tripodStandMat, indMat } = c;

  // Three splayed tripod feet arranged symmetrically around [0, 0]
  // Front leg at +Z (0.44), rear-left & rear-right at [±0.43, -0.39] -> ~0.90 x 0.88 footprint
  const feet = [
    { top: [0, 0.78, 0.034], mid: [0, 0.40, 0.237], foot: [0, 0.018, 0.440], kink: false },
    { top: [-0.030, 0.78, -0.022], mid: [-0.230, 0.40, -0.206], foot: [-0.430, 0.018, -0.390], kink: isBroken },
    { top: [0.030, 0.78, -0.022], mid: [0.230, 0.40, -0.206], foot: [0.430, 0.018, -0.390], kink: false },
  ];

  for (const leg of feet) {
    if (leg.kink) {
      // Bent/buckled tripod leg in broken state
      const knee = [leg.mid[0] + 0.075, leg.mid[1] - 0.06, leg.mid[2] + 0.04];
      const brokenFoot = [leg.foot[0] + 0.11, 0.022, leg.foot[2] + 0.05];
      k.limb(leg.top, knee, 0.015, 'rust', { lod: 2, seg: segFine, caps: false });
      k.limb(knee, brokenFoot, 0.014, tripodStandMat, { lod: 1, seg: segFine, caps: false });
      k.cyl([brokenFoot[0], 0, brokenFoot[2]], 0.024, 0.028, 'rubber', { lod: 1, seg: segFine });
    } else {
      // Main tubular tripod leg (LOD2 silhouette: 3 x 8 = 24 tris)
      k.limb(leg.top, leg.foot, 0.016, tripodStandMat, { lod: 2, seg: segFine, rEnd: 0.014, caps: false });
      // Non-slip rubber foot resting at y = 0
      k.cyl([leg.foot[0], 0, leg.foot[2]], 0.025, 0.032, 'rubber', { lod: 1, seg: Math.min(seg, 8) });
      // Spreader brace strut from lower slider collar (y = 0.28) to leg midpoint
      k.limb([0, 0.28, 0], leg.mid, 0.009, 'gun_metal', { lod: 1, seg: segFine, caps: false });
    }

    if (k.lod === 0) {
      // Upper clevis bracket & leg clamp collar
      k.limb([0, 0.78, 0], leg.top, 0.018, 'gun_black', { lod: 0, seg: 6 });
      k.limb(leg.mid, [leg.mid[0], leg.mid[1] - 0.03, leg.mid[2]], 0.020, 'gun_black', { lod: 0, seg: 6 });
    }
  }

  // Central lower outer mast column (y = 0.26..1.28, LOD1 outer sleeve wrapping the LOD2 inner mast)
  k.limb([0, 0.26, 0], [0, 1.28, 0], 0.025, tripodStandMat, { lod: 1, seg: segFine, caps: false });

  // Spreader slider collar + upper leg hub collar + twist lock clamp
  k.cyl([0, 0.25, 0], 0.036, 0.06, 'gun_black', { lod: 1, seg: Math.min(seg, 8) });
  k.cyl([0, 0.75, 0], 0.038, 0.065, 'gun_black', { lod: 1, seg: Math.min(seg, 8) });
  k.cyl([0, 1.23, 0], 0.035, 0.065, 'gun_black', { lod: 1, seg: Math.min(seg, 8) });
  if (k.lod === 0) {
    // Wing clamp knobs on collars
    k.limb([0.032, 1.26, 0], [0.065, 1.26, 0], 0.008, 'plastic_black', { lod: 0, seg: 6 });
    k.limb([0.065, 1.24, 0], [0.065, 1.28, 0], 0.010, 'plastic_black', { lod: 0, seg: 6 });
    if (isBroken) k.cyl([0, 0.76, 0], 0.040, 0.04, 'rust', { lod: 0, seg: 6 });
  }

  // Power junction / switch box on lower mast (waist height, y = 0.96, facing +Z)
  k.box([0, 0.92, 0.038], [0.065, 0.11, 0.042], 'gun_black', { lod: 1 });
  // Green power indicator & rocker switch on front of box
  k.box([0.015, 0.99, 0.061], [0.014, 0.014, 0.010], indMat, { lod: 1, skip: ['-z'] });
  k.box([-0.014, 0.97, 0.061], [0.016, 0.026, 0.012], isOn ? 'plastic_red' : 'plastic_black', { lod: 1, skip: ['-z'] });
  if (k.lod === 0) {
    // Coiled power cord hanging neatly down mast
    for (let i = 0; i < 4; i++) {
      const cy = 0.86 - i * 0.045;
      k.torus([0.022, cy, 0.028], 0.026, 0.006, 'rubber', { axis: 'x', lod: 0, seg: 8, tubeSeg: 4 });
    }
  }
  k.point('use', [0, 0.98, 0.075], [0, 0, -1]);

  // Telescoping mast joint (slides +Y up to 0.65 m; inner rod starts at y = 0.18 so it stays inside hub/sleeve at full extension and anchors LOD2)
  k.joint('mast', { pivot: [0, 1.28, 0], axis: [0, 1, 0], kind: 'slide', min: 0, max: 0.65, rest: 0 }, () => {
    k.limb([0, 0.18, 0], [0, 1.62, 0], 0.017, isBroken ? 'rust' : 'chrome', { lod: 2, seg: segFine, caps: false });
    k.cyl([0, 1.53, 0], 0.026, 0.045, 'gun_black', { lod: 1, seg: Math.min(seg, 8) });

    // Pan swivel joint at top of telescoping mast
    k.joint('pan', { pivot: [0, 1.57, 0], axis: [0, 1, 0], kind: 'hinge', min: -180, max: 180, rest: isBroken ? -18 : 0 }, () => {
      // Horizontal T-bar crossbar carrying twin work lights
      k.box([0, 1.575, 0], [0.56, 0.036, 0.042], tripodStandMat, { lod: 1 });
      // Central foam carry grip above crossbar
      k.limb([0, 1.61, 0], [0, 1.66, 0], 0.012, 'gun_black', { lod: 0, seg: 6 });
      k.limb([-0.06, 1.66, 0], [0.06, 1.66, 0], 0.014, 'rubber', { lod: 0, seg: 6 });

      // Side U-yoke brackets rising to tilt pivot at y = 1.72 (clear of 0.20 m pod width)
      for (const sx of [-0.22, 0.22]) {
        k.box([sx, 1.61, 0], [0.244, 0.016, 0.032], 'gun_metal', { lod: 1 });
        k.box([sx - 0.114, 1.626, 0], [0.016, 0.110, 0.030], 'gun_metal', { lod: 1 });
        k.box([sx + 0.114, 1.626, 0], [0.016, 0.110, 0.030], 'gun_metal', { lod: 1 });
      }

      // Tilt hinge joint aiming twin lamp heads (+Z)
      k.joint('tilt', { pivot: [0, 1.72, 0], axis: [1, 0, 0], kind: 'hinge', min: -45, max: 45, rest: isBroken ? 22 : 0 }, () => {
        // Left pod (primary LOD2 box = 12 tris)
        drawHalogenPod(k, c, -0.22, 1.72, 0.0, { lod: 2, w: 0.20, h: 0.17, d: 0.12 });
        // Right pod (slightly crooked when broken; LOD2 box = 12 tris -> total LOD2 = 24+8+24 = 56 tris <= 60)
        drawHalogenPod(k, c, 0.22, isBroken ? 1.695 : 1.72, 0.0, {
          lod: 2,
          w: 0.20,
          h: 0.17,
          d: 0.12,
          rotZ: isBroken ? 16 : 0,
          skipBrokenCage: true,
        });

        if (k.lod === 0) {
          // Yoke pivot knobs & power splitter cable into both pods
          for (const sx of [-0.22, 0.22]) {
            k.limb([sx - 0.105, 1.72, 0], [sx - 0.085, 1.72, 0], 0.014, 'plastic_black', { lod: 0, seg: 6 });
            k.limb([sx + 0.085, 1.72, 0], [sx + 0.105, 1.72, 0], 0.014, 'plastic_black', { lod: 0, seg: 6 });
            k.limb([0, 1.61, -0.025], [sx, 1.66, -0.055], 0.006, 'rubber', { lod: 0, seg: 4 });
          }
        }

        // Light beam anchor facing +Z out of the twin lamp heads
        k.point('light', [0, 1.72, 0.085], [0, 0, 1], { kind: 'light', cone: 35 });
      });
    });
  });
}

// -----------------------------------------------------------------------------
// 2. TOWABLE DIESEL LIGHT TOWER — [1.4, 3.6, 2.2]
// Single-axle trailer, tow hitch, stabilizer jacks, diesel enclosure, tall mast, 4-lamp floodlight bank
// -----------------------------------------------------------------------------
function buildTower(k, c) {
  const { seg, segFine, isOn, isBroken, towerBodyMat, lensMat, indMat } = c;
  const trimMat = isBroken ? 'rust' : 'gun_black';
  const tiltDrop = isBroken ? -0.045 : 0; // slight chassis lean when left tire is flat

  // Chassis rails & crossmembers (y = 0.24..0.32; rails butt cleanly at rear bumper z = -0.805)
  k.box([-0.36, 0.25 + tiltDrop, -0.145], [0.06, 0.07, 1.32], trimMat, { lod: 1 });
  k.box([0.36, 0.25, -0.145], [0.06, 0.07, 1.32], trimMat, { lod: 1 });
  k.box([0, 0.25 + tiltDrop * 0.5, -0.84], [0.88, 0.08, 0.07], trimMat, { lod: 1 });

  // Tow tongue A-frame extending forward to +Z = +1.08 (LOD2 central tongue limb = 8 tris)
  k.limb([0, 0.285, 0.45], [0, 0.285, 1.08], 0.034, trimMat, { lod: 2, seg: segFine, caps: false });
  k.limb([-0.36, 0.285 + tiltDrop, 0.45], [0, 0.285, 1.04], 0.028, trimMat, { lod: 1, seg: segFine, caps: false });
  k.limb([0.36, 0.285, 0.45], [0, 0.285, 1.04], 0.028, trimMat, { lod: 1, seg: segFine, caps: false });
  // Ball hitch coupler nose
  k.box([0, 0.265, 1.06], [0.085, 0.07, 0.13], 'metal_dark', { lod: 1 });
  if (k.lod === 0) {
    k.cyl([0, 0.335, 1.05], 0.024, 0.032, 'chrome', { lod: 0, seg: 6 });
    // Safety chains hanging under tongue
    k.limb([-0.04, 0.26, 0.94], [-0.04, 0.14, 0.99], 0.008, 'metal', { lod: 0, seg: 4 });
    k.limb([0.04, 0.26, 0.94], [0.04, 0.14, 0.99], 0.008, 'metal', { lod: 0, seg: 4 });
  }

  // Front tongue jack at z = +0.76 reaching y = 0
  k.box([0, 0.0, 0.76], [0.12, 0.022, 0.12], 'gun_black', { lod: 1 });
  k.limb([0, 0.022, 0.76], [0, 0.56, 0.76], 0.024, 'metal_dark', { lod: 1, seg: segFine, caps: k.lod === 0 });
  if (k.lod === 0) {
    k.limb([0, 0.55, 0.76], [0.08, 0.55, 0.76], 0.009, 'chrome', { lod: 0, seg: 4 });
    k.limb([0.08, 0.55, 0.76], [0.08, 0.50, 0.76], 0.011, 'rubber', { lod: 0, seg: 6 });
  }

  // Rear outrigger stabilizer jacks at [±0.52, 0, -0.82]
  for (const sx of [-0.52, 0.52]) {
    k.box([sx, 0, -0.82], [0.12, 0.020, 0.12], 'gun_black', { lod: 0 });
    k.limb([sx, 0.020, -0.82], [sx, 0.30, -0.82], 0.018, 'metal_dark', { lod: 1, seg: segFine, caps: k.lod === 0 });
    k.limb([sx * 0.70, 0.28, -0.82], [sx, 0.28, -0.82], 0.024, trimMat, { lod: 0, seg: segFine });
  }

  // Axle & 2 trailer wheels at z = -0.16, x = ±0.61 (outer span ~1.37 m)
  k.limb([-0.56, 0.25 + tiltDrop, -0.16], [0.56, 0.25, -0.16], 0.030, 'gun_metal', { lod: 1, seg: segFine, caps: false });
  for (const [wx, flat] of [[-0.61, isBroken], [0.61, false]]) {
    const wy = flat ? 0.222 : 0.258;
    const wR = flat ? 0.150 : 0.185;
    const wr = flat ? 0.068 : 0.072;
    if (flat) {
      // Flat tire puddle pad resting cleanly on y = 0
      k.box([wx, 0, -0.16], [0.16, 0.040, 0.36], 'tire', { lod: 1 });
    }
    k.torus([wx, wy, -0.16], wR, wr, 'tire', { axis: 'x', lod: 1, seg, tubeSeg: k.lod === 0 ? 8 : 4 });
    k.limb([wx - 0.05, wy, -0.16], [wx + 0.05, wy, -0.16], 0.132, isBroken ? 'rust' : 'metal', { lod: 1, seg: Math.min(seg, 8), caps: k.lod === 0 });
    if (k.lod === 0) {
      k.limb([wx - 0.068, wy, -0.16], [wx + 0.068, wy, -0.16], 0.045, 'gun_black', { lod: 0, seg: 6 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const lx = wx < 0 ? wx - 0.058 : wx + 0.058;
        k.limb([wx, wy + 0.075 * Math.sin(a), -0.16 + 0.075 * Math.cos(a)], [lx, wy + 0.075 * Math.sin(a), -0.16 + 0.075 * Math.cos(a)], 0.008, 'chrome', { lod: 0, seg: 4 });
      }
      // Angled fender skirts (LOD0)
      k.box([wx, 0.42 + (wx < 0 ? tiltDrop * 0.5 : 0), -0.42], [0.18, 0.14, 0.025], trimMat, { lod: 0, rotX: -28 });
      k.box([wx, 0.42 + (wx < 0 ? tiltDrop * 0.5 : 0), 0.10], [0.18, 0.14, 0.025], trimMat, { lod: 0, rotX: 28 });
    }
    // Top fender arch above wheel
    k.box([wx, 0.55 + (wx < 0 ? tiltDrop * 0.5 : 0), -0.16], [0.18, 0.025, 0.56], trimMat, { lod: 1 });
  }

  // Main diesel generator enclosure (LOD2 silhouette box = 12 tris)
  const genBox = k.box([0, 0.31, -0.18], [0.84, 0.78, 1.30], towerBodyMat, { lod: 2 });
  // Beveled top canopy & base plinth skirt
  k.frustum([0, 1.09, -0.18], [0.84, 0.07, 1.30], [0.74, 1.20], trimMat, { lod: 1 });
  // Rear corner tail/brake light lenses
  for (const tx of [-0.34, 0.34]) {
    k.box([tx, 0.27, -0.875], [0.11, 0.05, 0.020], isBroken ? 'glass_dark' : 'tail', { lod: 0 });
  }

  // Side engine bay doors, cooling louver grilles, and control panel (use anchor on +X side)
  for (const side of ['+x', '-x']) {
    k.panel(genBox, side, { x: -0.22, y: 0.10, w: 0.56, h: 0.56 }, 'metal_dark', { lod: 1, proud: 0.012, flat: k.lod >= 1 });
    if (k.lod === 0) {
      for (let i = 0; i < 6; i++) {
        k.panel(genBox, side, { x: -0.22, y: 0.16 + i * 0.068, w: 0.44, h: 0.024 }, 'gun_black', { lod: 0, proud: 0.024 });
      }
    }
  }
  // Control panel bay on +X forward half (waist height ~0.82 m)
  k.panel(genBox, '+x', { x: 0.34, y: 0.18, w: 0.36, h: 0.44 }, 'gun_black', { lod: 1, proud: 0.014, flat: k.lod >= 1 });
  k.panel(genBox, '+x', { x: 0.34, y: 0.48, w: 0.10, h: 0.06 }, indMat, { lod: 1, proud: 0.026, flat: k.lod >= 1 });
  k.panel(genBox, '+x', { x: 0.24, y: 0.30, w: 0.08, h: 0.12 }, isOn ? 'plastic_red' : 'plastic_black', { lod: 1, proud: 0.026, flat: k.lod >= 1 });
  if (k.lod === 0) {
    k.panel(genBox, '+x', { x: 0.41, y: 0.32, w: 0.09, h: 0.09 }, isOn ? 'lamp_glow' : 'paper', { lod: 0, proud: 0.026 });
  }
  k.point('use', [0.46, 0.72, 0.16], [-1, 0, 0]);

  // Diesel roof details: fuel filler cap & exhaust stack
  k.cyl([0.18, 1.15, 0.22], 0.042, 0.045, 'plastic_red', { lod: 0, seg: 8 });
  k.cyl([-0.20, 1.15, 0.12], 0.036, 0.28, isBroken ? 'soot' : 'gun_metal', { lod: 1, seg: 6, caps: k.lod === 0 });
  if (k.lod === 0) {
    k.limb([-0.20, 1.43, 0.12], [-0.24, 1.49, 0.06], 0.032, isBroken ? 'soot' : 'gun_metal', { lod: 0, seg: 6 });
  }
  if (isBroken) {
    k.panel(genBox, '+x', { x: -0.22, y: 0.24, w: 0.36, h: 0.24 }, 'soot', { lod: 1, proud: 0.034, flat: k.lod >= 1 });
    k.panel(genBox, '-x', { x: -0.10, y: 0.18, w: 0.42, h: 0.26 }, 'rust', { lod: 0, proud: 0.034 });
  }

  // Mast winch drum & bracket on rear of generator cabinet
  k.box([0, 0.90, -0.84], [0.16, 0.16, 0.08], 'gun_metal', { lod: 1 });
  k.limb([-0.06, 0.98, -0.88], [0.06, 0.98, -0.88], 0.048, 'metal_dark', { lod: 0, seg: 8 });
  if (k.lod === 0) {
    k.limb([0.08, 0.98, -0.88], [0.15, 0.98, -0.88], 0.010, 'chrome', { lod: 0, seg: 6 });
    k.limb([0.15, 0.98, -0.88], [0.15, 1.09, -0.88], 0.010, 'rubber', { lod: 0, seg: 6 });
  }

  // Lower fixed outer mast tower at z = -0.52 (LOD2: 8 tris)
  k.limb([0, 0.45, -0.52], [0, 2.25, -0.52], 0.054, trimMat, { lod: 2, seg: segFine, caps: false });
  k.box([0, 2.20, -0.52], [0.14, 0.09, 0.14], 'gun_metal', { lod: 1 });

  // Telescoping mast slide joint (raises lamp tree up +1.45 m; inner section extends down to y = 0.70)
  k.joint('mast', { pivot: [0, 2.25, -0.52], axis: [0, 1, 0], kind: 'slide', min: 0, max: 1.45, rest: 0 }, () => {
    k.limb([0, 0.70, -0.52], [0, 3.16, -0.52], 0.036, isBroken ? 'rust' : 'metal', { lod: 1, seg: segFine, caps: false });
    k.cyl([0, 3.12, -0.52], 0.052, 0.06, 'gun_black', { lod: 0, seg: 8 });

    // Pan swivel joint at top of telescoping mast
    k.joint('pan', { pivot: [0, 3.18, -0.52], axis: [0, 1, 0], kind: 'hinge', min: -180, max: 180, rest: isBroken ? 22 : 0 }, () => {
      // Swivel collar + vertical yoke stem
      k.cyl([0, 3.18, -0.52], 0.050, 0.09, 'gun_metal', { lod: 1, seg: 6, caps: k.lod === 0 });

      // Tilt hinge joint aiming the 4-lamp floodlight bank (+Z)
      k.joint('tilt', { pivot: [0, 3.36, -0.52], axis: [1, 0, 0], kind: 'hinge', min: -45, max: 45, rest: isBroken ? 24 : 0 }, () => {
        // Galvanized steel lamp-tree backing frame (LOD2 silhouette head = 12 tris -> total LOD2 = 12+8+8+12 = 40 tris <= 60)
        k.box([0, 3.24, -0.52], [0.76, 0.34, 0.075], isBroken ? 'rust' : 'metal', { lod: 2 });

        // 4 individual floodlight pods arranged 2x2 on front (+Z) of the backing frame
        const pods = [
          { x: -0.22, y: 3.49, rotY: 6, rotZ: 0 },
          { x: 0.22, y: 3.49, rotY: -6, rotZ: isBroken ? -14 : 0 },
          { x: -0.22, y: 3.22, rotY: 6, rotZ: isBroken ? 12 : 0 },
          { x: 0.22, y: 3.22, rotY: -6, rotZ: 0 },
        ];
        const segPod = k.lod === 0 ? 10 : 6;
        for (let i = 0; i < pods.length; i++) {
          const pd = pods[i];
          const podZ = -0.39;
          const brokenDark = isBroken && i === 1;
          // Cylindrical/flared floodlight reflector drum + front lens
          k.limb([pd.x, pd.y, podZ - 0.07], [pd.x, pd.y, podZ + 0.06], 0.086, brokenDark ? 'soot' : 'gun_black', { lod: 1, seg: segPod, rEnd: 0.118, caps: k.lod === 0 });
          k.limb([pd.x, pd.y, podZ + 0.056], [pd.x, pd.y, podZ + 0.068], 0.104, brokenDark ? 'glass_dark' : lensMat, { lod: 1, seg: segPod });
          // Steel mounting bracket connecting pod rear to frame
          k.box([pd.x, pd.y - 0.025, -0.465], [0.05, 0.05, 0.08], 'gun_metal', { lod: 0, rotY: pd.rotY, rotZ: pd.rotZ });

          if (k.lod === 0) {
            // Protective rim ring & cooling fins on each pod
            k.torus([pd.x, pd.y, podZ + 0.065], 0.112, 0.011, 'metal_dark', { axis: 'z', lod: 0, seg: 10, tubeSeg: 4 });
            k.limb([pd.x, pd.y, podZ - 0.09], [pd.x, pd.y, podZ - 0.065], 0.055, 'gun_metal', { lod: 0, seg: 8 });
            if (isBroken && i === 2) {
              k.limb([pd.x - 0.07, pd.y - 0.06, podZ + 0.072], [pd.x + 0.06, pd.y + 0.07, podZ + 0.072], 0.007, 'gun_black', { lod: 0, seg: 4 });
            }
          }
        }

        // Light beam anchor centered at the 4-lamp cluster facing +Z
        k.point('light', [0, 3.35, -0.31], [0, 0, 1], { kind: 'light', cone: 35 });
      });
    });
  });
}

// -----------------------------------------------------------------------------
// 3. PORTABLE MARINE / CRADLE SPOTLIGHT — [0.24, 0.28, 0.34]
// U-frame wire cradle base (y = 0), pan & tilt yoke, deep parabolic reflector drum, rear handle
// -----------------------------------------------------------------------------
function buildHandSpot(k, c) {
  const { seg, segRound, segFine, isOn, isBroken, spotBodyMat, lensMat, indMat } = c;
  const trimMat = isBroken ? 'rust' : 'gun_black';

  // Wire cradle base skids along Z at y = 0.010 (LOD2: 2 x 8 = 16 tris)
  k.limb([-0.105, 0.010, -0.115], [-0.105, 0.010, 0.115], 0.010, trimMat, { lod: 2, seg: segFine, caps: false });
  k.limb([0.105, 0.010, -0.115], [0.105, 0.010, 0.115], 0.010, trimMat, { lod: 2, seg: segFine, caps: false });
  // Front & rear crossbars + central swivel bridge
  k.limb([-0.105, 0.010, -0.115], [0.105, 0.010, -0.115], 0.010, trimMat, { lod: 1, seg: segFine });
  k.limb([-0.105, 0.010, 0.115], [0.105, 0.010, 0.115], 0.010, trimMat, { lod: 1, seg: segFine });
  k.box([0, 0.008, 0], [0.21, 0.018, 0.06], 'gun_metal', { lod: 1 });
  if (k.lod === 0) {
    for (const fx of [-0.105, 0.105]) for (const fz of [-0.095, 0.095]) {
      k.cyl([fx, 0, fz], 0.015, 0.014, 'rubber', { lod: 0, seg: 6 });
    }
  }

  // Pan joint around Y on central base turntable
  k.joint('pan', { pivot: [0, 0.032, 0], axis: [0, 1, 0], kind: 'hinge', min: -180, max: 180, rest: isBroken ? -18 : 0 }, () => {
    k.cyl([0, 0.022, 0], 0.056, 0.024, 'gun_black', { lod: 1, seg: Math.min(seg, 10) });
    // U-shaped trunnion yoke arms rising to tilt axis y = 0.165
    k.box([0, 0.044, 0], [0.23, 0.018, 0.038], 'gun_metal', { lod: 1 });
    k.box([-0.112, 0.044, 0], [0.018, 0.135, 0.036], 'gun_metal', { lod: 1 });
    k.box([0.112, 0.044, 0], [0.018, 0.135, 0.036], 'gun_metal', { lod: 1 });

    // Tilt joint around X at trunnion center y = 0.165
    k.joint('tilt', { pivot: [0, 0.165, 0], axis: [1, 0, 0], kind: 'hinge', min: -45, max: 45, rest: isBroken ? 20 : 0 }, () => {
      // Rear motor/battery housing (LOD2: segRound = 6 -> 12+4 = 16 tris)
      k.limb([0, 0.165, -0.125], [0, 0.165, -0.020], 0.054, spotBodyMat, { lod: 2, seg: segRound, rEnd: 0.080, caps: k.lod < 2 });
      // Deep parabolic flared reflector cowl (LOD2: segRound = 6 -> 12 tris; total LOD2 = 16+16+12 = 44 tris <= 60)
      k.limb([0, 0.165, -0.020], [0, 0.165, 0.135], 0.080, spotBodyMat, { lod: 2, seg: segRound, rEnd: 0.105, caps: false });

      // Protective front rubber bezel ring & recessed lens
      k.torus([0, 0.165, 0.138], 0.105, 0.013, isBroken ? 'rust' : 'rubber', { axis: 'z', lod: 1, seg: Math.max(8, seg), tubeSeg: k.lod === 0 ? 6 : 4 });
      k.limb([0, 0.165, 0.126], [0, 0.165, 0.136], 0.094, lensMat, { lod: 1, seg: Math.max(8, seg) });

      // Rear D-carry handle + power switch + green LED indicator (use anchor)
      const hSkew = isBroken ? 0.022 : 0;
      k.limb([0, 0.210, -0.095], [hSkew, 0.268, -0.115], 0.012, 'gun_black', { lod: 1, seg: segFine });
      k.limb([hSkew, 0.268, -0.115], [hSkew, 0.258, -0.175], 0.013, 'rubber', { lod: 1, seg: segFine });
      k.limb([hSkew, 0.258, -0.175], [0, 0.165, -0.165], 0.012, 'gun_black', { lod: 1, seg: segFine });
      k.limb([0, 0.165, -0.165], [0, 0.165, -0.120], 0.018, 'gun_black', { lod: 1, seg: segFine });

      // Top switch & green power indicator
      k.box([0, 0.215, -0.065], [0.022, 0.016, 0.028], isOn ? 'plastic_red' : 'plastic_black', { lod: 1 });
      k.box([0, 0.215, -0.040], [0.014, 0.014, 0.014], indMat, { lod: 1 });

      if (k.lod === 0) {
        // Radial cooling fins around rear drum
        for (const fz of [-0.095, -0.070, -0.045]) {
          k.torus([0, 0.165, fz], 0.072, 0.008, 'gun_metal', { axis: 'z', lod: 0, seg: 10, tubeSeg: 4 });
        }
        // Yoke side locking knobs
        k.limb([-0.130, 0.165, 0], [-0.108, 0.165, 0], 0.016, 'plastic_black', { lod: 0, seg: 6 });
        k.limb([0.108, 0.165, 0], [0.130, 0.165, 0], 0.016, 'plastic_black', { lod: 0, seg: 6 });
        if (isBroken) {
          // Shattered lens crack & soot scorch on housing
          k.limb([-0.065, 0.110, 0.140], [0.070, 0.220, 0.140], 0.007, 'gun_black', { lod: 0, seg: 4 });
          k.limb([-0.055, 0.215, 0.140], [0.060, 0.125, 0.140], 0.007, 'gun_black', { lod: 0, seg: 4 });
          k.limb([0.04, 0.20, -0.06], [0.04, 0.20, 0.06], 0.036, 'soot', { lod: 0, seg: 6 });
        }
      }

      // Anchors inside tilt so use/light follow the lamp head
      k.point('use', [0, 0.235, -0.145], [0, 0, 1]);
      k.point('light', [0, 0.165, 0.142], [0, 0, 1], { kind: 'light', cone: 35 });
    });
  });
}
