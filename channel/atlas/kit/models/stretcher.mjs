// Ground item family (kit v2, docs/item-models.md): stretcher / wheelchair / hand_truck / shopping_cart / kitchen_trolley.
// Frame: ground item — origin = footprint centre on the ground (y = 0), front faces +Z, +X = left (patient/carrier left when facing +Z).
export const meta = {
  id: 'stretcher',
  kit: 2,
  group: 'item',
  title: 'Stretcher / wheelchair / trolley',
  status: 'approved',
  author: 'antigravity',
  params: {
    variant: { list: ['stretcher', 'wheelchair', 'hand_truck', 'shopping_cart', 'kitchen_trolley'] },
    state: { list: ['new', 'worn'] },
  },
  defaults: { variant: 'stretcher', state: 'new', seed: 1 },
  anchors: ['push', 'lay'],
  samples: [
    { name: 'folding stretcher', variant: 'stretcher', state: 'new', seed: 1 },
    { name: 'hospital wheelchair', variant: 'wheelchair', state: 'new', seed: 2 },
    { name: 'hand truck', variant: 'hand_truck', state: 'new', seed: 3 },
    { name: 'shopping cart', variant: 'shopping_cart', state: 'new', seed: 4 },
    { name: 'kitchen trolley', variant: 'kitchen_trolley', state: 'new', seed: 5 },
  ],
};

export function build(k, p) {
  const seg = [12, 8, 4][k.lod];
  const worn = p.state === 'worn';

  // Seeded choices made identically across all variants and LODs
  const stretcherBed = k.pick(['olive', 'canvas', 'tan', 'plastic_orange', 'plastic_blue'], 'stretcher_bed');
  const stretcherStrap = k.pick(['plastic_orange', 'plastic_black', 'tan'], 'stretcher_strap');
  const chairFabric = k.pick(['plastic_black', 'gun_black', 'fabric', 'plastic_blue'], 'chair_fabric');
  const truckPaint = k.pick(['plastic_red', 'plastic_blue', 'plastic_yellow', 'olive', 'metal_dark'], 'truck_paint');
  const cartAccent = k.pick(['plastic_red', 'plastic_blue', 'plastic_green', 'plastic_orange'], 'cart_accent');
  const trolleyHandle = k.pick(['plastic_black', 'plastic_blue', 'plastic_red', 'rubber'], 'trolley_handle');

  const ctx = {
    seg,
    worn,
    near: k.lod === 0,
    mid: k.lod <= 1,
    stretcherBed,
    stretcherStrap,
    chairFabric,
    truckPaint,
    cartAccent,
    trolleyHandle,
  };

  const builders = {
    stretcher: buildStretcher,
    wheelchair: buildWheelchair,
    hand_truck: buildHandTruck,
    shopping_cart: buildShoppingCart,
    kitchen_trolley: buildKitchenTrolley,
  };
  builders[p.variant]?.(k, p, ctx);
}

// Helper: tubular wheel along X-axis with optional hub & tread blocks
function addCaster(k, x, z, r, w, forkTopY, frameMat, { seg, near, worn }) {
  const hw = w / 2;
  const wheelMat = worn ? 'soot' : 'tire';
  // Wheel roller (LOD 1)
  k.limb([x - hw, r, z], [x + hw, r, z], r, wheelMat, { lod: 1, seg: near ? Math.min(seg, 10) : 6 });
  // Swivel fork stem + side yoke arms (LOD 1)
  k.limb([x, r * 1.45, z - 0.012], [x, forkTopY, z], 0.011, frameMat, { lod: 1, seg: 4, caps: false });
  if (near) {
    k.limb([x - hw - 0.006, r, z], [x - hw - 0.006, r * 1.55, z - 0.012], 0.006, frameMat, { lod: 0, seg: 4, caps: false });
    k.limb([x + hw + 0.006, r, z], [x + hw + 0.006, r * 1.55, z - 0.012], 0.006, frameMat, { lod: 0, seg: 4, caps: false });
    k.limb([x - hw - 0.007, r, z], [x + hw + 0.007, r, z], r * 0.42, 'metal', { lod: 0, seg: 6 });
    k.cyl([x, forkTopY - 0.014, z], 0.019, 0.014, frameMat, { lod: 0, seg: 8 });
  }
}

// ---------------------------------------------------------------------------
// 1. STRETCHER [0.56, 0.16, 2.0] — folding aluminum pole-and-canvas litter
// ---------------------------------------------------------------------------
function buildStretcher(k, p, { seg, worn, near, mid, stretcherBed, stretcherStrap }) {
  const poleX = 0.258;
  const poleY = 0.104;
  const poleR = 0.016;
  const poleMat = worn ? 'metal_dark' : 'metal';
  const bedMat = worn ? 'canvas' : stretcherBed;
  const gripMat = 'rubber';

  // LOD 2 silhouette (8 + 8 + 12 + 10 + 10 = 48 tris): two poles, main bed, front/rear runner skids
  const poleSeg = [10, 6, 4][k.lod];
  for (const sx of [-1, 1]) {
    k.limb([sx * poleX, poleY, -1.0], [sx * poleX, poleY, 1.0], poleR, poleMat, {
      lod: 2,
      seg: poleSeg,
      caps: near,
    });
  }
  k.box([0, 0.094, 0], [0.49, 0.022, 1.54], bedMat, { lod: 2 });
  for (const sz of [-1, 1]) {
    k.box([0, 0, sz * 0.56], [0.53, 0.024, 0.032], poleMat, { lod: 2 });
  }

  // LOD 1: four rubber handle grips, canvas pole sleeves, corner foot struts, spreader bars, pillow, straps
  if (mid) {
    for (const sx of [-1, 1]) {
      // Canvas hem sleeves wrapped around poles
      k.limb([sx * poleX, poleY, -0.77], [sx * poleX, poleY, 0.77], 0.019, bedMat, {
        lod: 1,
        seg: Math.min(seg, 8),
        caps: false,
      });
      // Four rubber carry handles at pole ends
      for (const sz of [-1, 1]) {
        const z0 = sz * 0.81;
        const z1 = sz * 1.00;
        k.limb([sx * poleX, poleY, z0], [sx * poleX, poleY, z1], 0.020, gripMat, {
          lod: 1,
          seg: Math.min(seg, 10),
        });
      }
      // Four leg struts connecting bottom runner skids to side poles
      for (const sz of [-1, 1]) {
        k.limb([sx * 0.24, 0.020, sz * 0.56], [sx * poleX, poleY - 0.008, sz * 0.56], 0.011, poleMat, {
          lod: 1,
          seg: 6,
          caps: false,
        });
      }
    }

    // Folding steel spreader crossbars between poles
    for (const sz of [-1, 1]) {
      k.limb([-poleX + 0.02, 0.072, sz * 0.56], [poleX - 0.02, 0.072, sz * 0.56], 0.009, 'gun_metal', {
        lod: 1,
        seg: 6,
        caps: false,
      });
    }

    // Soft contoured headrest bolster at -Z (brings total height to ~0.158 m)
    k.profile(
      [0, 0.116, -0.61],
      [[-0.10, 0], [0.10, 0], [0.08, 0.036], [-0.07, 0.042]],
      0.38,
      worn ? 'tan' : 'plastic_white',
      { lod: 1, rotY: 90 }
    );

    // Two patient restraint webbing straps (sitting cleanly above bed top y = 0.116)
    for (const zPos of [-0.20, 0.30]) {
      k.box([0, 0.116, zPos], [0.47, 0.012, 0.052], stretcherStrap, { lod: 1 });
    }
  }

  // LOD 0: grip flanges & ribs, hinge brackets, strap buckles, stitched seam/grommets, worn scuffs
  if (near) {
    // Rounded neck roll along rear edge of headrest
    k.limb([-0.185, 0.136, -0.69], [0.185, 0.136, -0.69], 0.020, worn ? 'tan' : 'plastic_white', {
      lod: 0,
      seg: 8,
    });
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        // Grip hand-stop collar & ribbed rings
        k.limb([sx * poleX, poleY, sz * 0.802], [sx * poleX, poleY, sz * 0.818], 0.024, gripMat, { lod: 0, seg: 8 });
        for (const rz of [0.85, 0.89, 0.93, 0.97]) {
          k.limb([sx * poleX, poleY, sz * rz], [sx * poleX, poleY, sz * (rz + 0.010)], 0.022, 'gun_black', {
            lod: 0,
            seg: 8,
            caps: false,
          });
        }
        // Spreader hinge knuckle
        k.box([sx * 0.23, 0.064, sz * 0.56], [0.028, 0.028, 0.042], 'gun_metal', { lod: 0 });
      }
      // Canvas edge brass grommets
      for (let i = -3; i <= 3; i++) {
        k.cyl([sx * 0.222, 0.116, i * 0.21], 0.007, 0.006, 'brass', { lod: 0, seg: 6 });
      }
    }
    // Strap center quick-release buckles
    for (const zPos of [-0.20, 0.30]) {
      k.box([0, 0.128, zPos], [0.072, 0.012, 0.062], 'gun_black', { lod: 0 });
    }
    // Worn state scuffs and rust collars
    if (worn) {
      k.box([0.07, 0.116, 0.04], [0.11, 0.009, 0.15], 'soot', { lod: 0 });
      k.box([-0.09, 0.116, 0.50], [0.09, 0.009, 0.12], 'rust', { lod: 0 });
      k.box([0.02, 0.116, -0.36], [0.08, 0.009, 0.10], 'soot', { lod: 0 });
      for (const sz of [-1, 1]) {
        k.box([0, 0.024, sz * 0.56], [0.22, 0.009, 0.024], 'rust', { lod: 0 });
      }
    }
  }

  // Anchors (identical across all LODs): 4 carrier grips + push + lay
  k.grip('grip_fl', [poleX, poleY, 0.91], [0, 0, 1], [-1, 0, 0]);
  k.grip('grip_fr', [-poleX, poleY, 0.91], [0, 0, 1], [1, 0, 0]);
  k.grip('grip_rl', [poleX, poleY, -0.91], [0, 0, -1], [-1, 0, 0]);
  k.grip('grip_rr', [-poleX, poleY, -0.91], [0, 0, -1], [1, 0, 0]);
  k.point('push', [0, poleY, -0.95], [0, 0, 1]);
  k.point('lay', [0, 0.120, 0.02], [0, 1, 0]);
}

// ---------------------------------------------------------------------------
// 2. WHEELCHAIR [0.65, 0.92, 1.05] — folding hospital wheelchair
// ---------------------------------------------------------------------------
function buildWheelchair(k, p, { seg, worn, near, mid, chairFabric }) {
  const frameMat = worn ? 'metal_dark' : 'chrome';
  const fabricMat = worn ? 'soot' : chairFabric;
  const padMat = worn ? 'rubber' : 'plastic_black';
  const tireMat = worn ? 'soot' : 'tire';

  const rwX = 0.295;
  const rwY = 0.295;
  const rwZ = -0.20;
  const rwR = 0.295;

  // LOD 2 silhouette (16 + 16 + 12 + 12 = 56 tris): two wheel rim rings + seat + backrest
  const ringSeg = [16, 10, 8][k.lod];
  for (const [jName, sx] of [['wheel_l', 1], ['wheel_r', -1]]) {
    const wx = sx * rwX;
    k.joint(jName, { pivot: [wx, rwY, rwZ], axis: [1, 0, 0], kind: 'spin' }, () => {
      // Hollow outer tyre rim band (LOD 2) — open center shows spokes at LOD 0
      k.limb([wx - 0.013, rwY, rwZ], [wx + 0.013, rwY, rwZ], rwR - 0.005, tireMat, {
        lod: 2,
        seg: ringSeg,
        caps: false,
      });

      if (mid) {
        // Rounded segmented rubber tyre torus enclosing the LOD 2 band
        const nRing = near ? 12 : 8;
        const tSeg = near ? 5 : 4;
        const rCenter = rwR - 0.015;
        for (let i = 0; i < nRing; i++) {
          const a0 = (i / nRing) * Math.PI * 2;
          const a1 = ((i + 1) / nRing) * Math.PI * 2;
          k.limb(
            [wx, rwY + rCenter * Math.sin(a0), rwZ + rCenter * Math.cos(a0)],
            [wx, rwY + rCenter * Math.sin(a1), rwZ + rCenter * Math.cos(a1)],
            0.016,
            tireMat,
            { lod: 1, seg: tSeg, caps: false }
          );
        }
        // Central wheel hub & axle boss (LOD 1)
        k.limb([wx - 0.022, rwY, rwZ], [wx + 0.022, rwY, rwZ], 0.028, frameMat, {
          lod: 1,
          seg: near ? 8 : 5,
        });
      }

      if (near) {
        // 8 radial steel spokes + chrome hand pushrim (outer width reaches ±0.325 m -> 0.65 m total)
        const rimX = wx + sx * 0.024;
        const nRim = 10;
        const rPush = 0.242;
        for (let i = 0; i < nRim; i++) {
          const a0 = (i / nRim) * Math.PI * 2;
          const a1 = ((i + 1) / nRim) * Math.PI * 2;
          k.limb(
            [rimX, rwY + rPush * Math.sin(a0), rwZ + rPush * Math.cos(a0)],
            [rimX, rwY + rPush * Math.sin(a1), rwZ + rPush * Math.cos(a1)],
            0.008,
            frameMat,
            { lod: 0, seg: 4, caps: false }
          );
        }
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          k.limb(
            [wx, rwY + 0.020 * Math.sin(a), rwZ + 0.020 * Math.cos(a)],
            [wx, rwY + 0.268 * Math.sin(a), rwZ + 0.268 * Math.cos(a)],
            0.004,
            frameMat,
            { lod: 0, seg: 4, caps: false }
          );
        }
        // Pushrim standoffs (4 tabs)
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.4;
          k.limb(
            [wx, rwY + rPush * Math.sin(a), rwZ + rPush * Math.cos(a)],
            [rimX, rwY + rPush * Math.sin(a), rwZ + rPush * Math.cos(a)],
            0.005,
            frameMat,
            { lod: 0, seg: 4, caps: false }
          );
        }
      }
    });
  }

  // Seat & backrest slings (LOD 2)
  k.box([0, 0.465, -0.02], [0.43, 0.028, 0.43], fabricMat, { lod: 2 });
  k.box([0, 0.54, -0.25], [0.43, 0.34, 0.028], fabricMat, { lod: 2 });

  // LOD 1: primary tubular frame, armrests, push handles, front casters, footrests
  const fSeg = near ? 6 : 4;
  if (mid) {
    for (const sx of [-1, 1]) {
      const fx = sx * 0.225;
      // Upright backrest post + rubber push handle
      k.limb([fx, 0.22, -0.255], [fx, 0.89, -0.255], 0.013, frameMat, { lod: 1, seg: fSeg, caps: false });
      k.limb([fx, 0.905, -0.31], [fx, 0.905, -0.43], 0.018, 'rubber', { lod: 1, seg: near ? 8 : 4, caps: near });
      // Front upright post & footrest hanger
      k.limb([fx, 0.44, 0.23], [fx, 0.10, 0.44], 0.012, frameMat, { lod: 1, seg: fSeg, caps: false });
      // Armrest pad & flip-up footplate
      k.box([fx, 0.678, -0.05], [0.052, 0.028, 0.30], padMat, { lod: 1 });
      k.box([sx * 0.12, 0.078, 0.465], [0.18, 0.018, 0.14], padMat, { lod: 1 });
      // Front swivel caster
      addCaster(k, fx, 0.275, 0.085, 0.030, 0.22, frameMat, { seg, near, worn });
    }
    // Folding X-brace under seat
    k.limb([-0.21, 0.22, 0.0], [0.21, 0.46, 0.0], 0.011, 'gun_metal', { lod: 1, seg: 4, caps: false });
    k.limb([0.21, 0.22, 0.0], [-0.21, 0.46, 0.0], 0.011, 'gun_metal', { lod: 1, seg: 4, caps: false });
  }

  // LOD 0: secondary rails, armrest tubes, cushion, side skirt guards, brake levers, heel straps, wear scuffs
  if (near) {
    for (const sx of [-1, 1]) {
      const fx = sx * 0.225;
      k.limb([fx, 0.22, -0.26], [fx, 0.22, 0.28], 0.013, frameMat, { lod: 0, seg: 6, caps: false });
      k.limb([fx, 0.47, -0.26], [fx, 0.47, 0.23], 0.013, frameMat, { lod: 0, seg: 6, caps: false });
      k.limb([fx, 0.89, -0.255], [fx, 0.905, -0.37], 0.013, frameMat, { lod: 0, seg: 6, caps: false });
      k.limb([fx, 0.17, 0.26], [fx, 0.47, 0.23], 0.013, frameMat, { lod: 0, seg: 6 });
      k.limb([fx, 0.67, -0.255], [fx, 0.67, 0.14], 0.011, frameMat, { lod: 0, seg: 6, caps: false });
      k.limb([fx, 0.47, 0.14], [fx, 0.67, 0.14], 0.011, frameMat, { lod: 0, seg: 6 });
    }
    // Contoured seat cushion sitting cleanly on sling top (y = 0.493)
    k.box([0, 0.493, -0.015], [0.39, 0.032, 0.39], padMat, { lod: 0 });
    for (const sx of [-1, 1]) {
      // Side skirt panel (offset 10 mm inside armrest plane)
      k.box([sx * 0.218, 0.49, -0.10], [0.012, 0.16, 0.26], padMat, { lod: 0 });
      // Wheel-lock brake lever + tipper bar at rear bottom
      k.limb([sx * 0.235, 0.47, 0.03], [sx * 0.255, 0.55, 0.08], 0.008, 'gun_black', { lod: 0, seg: 5 });
      k.limb([sx * 0.255, 0.55, 0.08], [sx * 0.260, 0.57, 0.092], 0.010, 'plastic_red', { lod: 0, seg: 5 });
      k.limb([sx * 0.225, 0.15, -0.255], [sx * 0.225, 0.11, -0.39], 0.011, frameMat, { lod: 0, seg: 5 });
      k.limb([sx * 0.225, 0.11, -0.37], [sx * 0.225, 0.11, -0.42], 0.014, 'rubber', { lod: 0, seg: 6 });
      // Footrest heel strap
      k.box([sx * 0.12, 0.098, 0.395], [0.16, 0.028, 0.010], 'gun_black', { lod: 0 });
    }
    // Rear backrest pouch
    k.box([0, 0.60, -0.275], [0.32, 0.18, 0.018], 'gun_black', { lod: 0 });
    if (worn) {
      k.box([0.04, 0.525, -0.02], [0.16, 0.010, 0.20], 'rust', { lod: 0 });
      k.box([-0.05, 0.62, -0.231], [0.18, 0.14, 0.010], 'rust', { lod: 0 });
    }
  }

  k.point('push', [0, 0.905, -0.43], [0, 0, 1]);
  k.point('lay', [0, 0.525, -0.01], [0, 0, 1]);
}

// ---------------------------------------------------------------------------
// 3. HAND_TRUCK [0.5, 1.2, 0.45] — vertical steel sack barrow
// ---------------------------------------------------------------------------
function buildHandTruck(k, p, { seg, worn, near, mid, truckPaint }) {
  const frameMat = worn ? 'metal_dark' : truckPaint;
  const plateMat = worn ? 'rust' : 'gun_metal';
  const tireMat = worn ? 'soot' : 'tire';
  const rimMat = worn ? 'metal_dark' : 'plastic_red';

  const wX = 0.212;
  const wR = 0.115;
  const wZ = -0.105;

  // Two rear pneumatic wheels inside wheel_l / wheel_r spin joints
  const wSeg = [12, 8, 5][k.lod];
  for (const [jName, sx] of [['wheel_l', 1], ['wheel_r', -1]]) {
    const wx = sx * wX;
    k.joint(jName, { pivot: [wx, wR, wZ], axis: [1, 0, 0], kind: 'spin' }, () => {
      // Tyre cylinder (LOD 2): width 0.062 -> outer width 0.486 m
      k.limb([wx - 0.031, wR, wZ], [wx + 0.031, wR, wZ], wR, tireMat, { lod: 2, seg: wSeg });
      if (mid) {
        // Painted steel rim dish (LOD 1)
        k.limb([wx - 0.034, wR, wZ], [wx + 0.034, wR, wZ], wR * 0.56, rimMat, {
          lod: 1,
          seg: near ? 10 : 6,
          caps: near,
        });
      }
      if (near) {
        // Center axle hub & cap nut
        k.limb([wx - 0.039, wR, wZ], [wx + 0.039, wR, wZ], 0.022, 'metal', { lod: 0, seg: 8 });
        // Rim lug bolts
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          k.limb(
            [wx + sx * 0.032, wR + 0.038 * Math.sin(a), wZ + 0.038 * Math.cos(a)],
            [wx + sx * 0.038, wR + 0.038 * Math.sin(a), wZ + 0.038 * Math.cos(a)],
            0.006,
            'chrome',
            { lod: 0, seg: 5 }
          );
        }
      }
    });
  }

  // LOD 2 silhouette (32 wheels + 10 toe plate + 16 upright rails = 58 tris): L-shaped sack truck
  k.box([0, 0, 0.105], [0.38, 0.016, 0.25], plateMat, { lod: 2 });
  const railSeg = [8, 6, 4][k.lod];
  for (const sx of [-1, 1]) {
    k.limb([sx * 0.155, 0.02, -0.02], [sx * 0.155, 1.15, -0.10], 0.016, frameMat, {
      lod: 2,
      seg: railSeg,
      caps: false,
    });
  }

  // LOD 1: curved loop push handle, 4 crossbars, solid axle & wheel brackets
  if (mid) {
    // Curved top loop handle reaching y = 1.20 m
    const hPts = [
      [-0.155, 1.145, -0.10],
      [-0.12, 1.185, -0.145],
      [0, 1.198, -0.16],
      [0.12, 1.185, -0.145],
      [0.155, 1.145, -0.10],
    ];
    for (let i = 0; i < hPts.length - 1; i++) {
      k.limb(hPts[i], hPts[i + 1], 0.016, frameMat, { lod: 1, seg: near ? 8 : 5, caps: near });
    }
    // Molded rubber grip on center of loop handle
    k.limb([-0.10, 1.190, -0.152], [0.10, 1.190, -0.152], 0.020, 'rubber', { lod: 1, seg: near ? 8 : 5, caps: near });

    // 4 horizontal crossbars along vertical frame
    for (const cy of [0.24, 0.48, 0.72, 0.96]) {
      const cz = -0.02 - ((cy - 0.02) / 1.13) * 0.08;
      k.limb([-0.155, cy, cz], [0.155, cy, cz], 0.012, frameMat, { lod: 1, seg: 4, caps: false });
    }

    // Rear wheel axle & support struts
    k.limb([-0.185, wR, wZ], [0.185, wR, wZ], 0.011, 'gun_metal', { lod: 1, seg: 4, caps: false });
    for (const sx of [-1, 1]) {
      k.limb([sx * 0.155, 0.03, -0.02], [sx * 0.155, wR, wZ], 0.013, frameMat, { lod: 1, seg: near ? 6 : 4, caps: false });
      k.limb([sx * 0.155, 0.25, -0.036], [sx * 0.155, wR, wZ], 0.011, frameMat, { lod: 1, seg: near ? 6 : 4, caps: false });
    }
  }

  // LOD 0: center vertical reinforcement strap, curved load cradles, beveled toe gussets, wheel guards
  if (near) {
    // Center spine bar
    k.limb([0, 0.018, -0.02], [0, 0.96, -0.088], 0.010, frameMat, { lod: 0, seg: 6 });
    // Toe plate side gussets & curved fender guards
    for (const sx of [-1, 1]) {
      k.box([sx * 0.165, 0.016, 0.03], [0.022, 0.085, 0.11], plateMat, { lod: 0 });
      k.limb([sx * 0.165, 0.23, -0.04], [sx * 0.165, 0.24, -0.13], 0.012, frameMat, { lod: 0, seg: 5 });
      k.limb([sx * 0.165, 0.24, -0.13], [sx * 0.165, 0.18, -0.19], 0.012, frameMat, { lod: 0, seg: 5 });
    }
    // Front toe-plate skid ribs (sitting cleanly on top of toe plate y = 0.016) + beveled front chisel lip
    k.wedge([0, 0, 0.245], [0.38, 0.016, 0.030], plateMat, { lod: 0, high: '-z' });
    for (const rx of [-0.11, 0, 0.11]) {
      k.box([rx, 0.016, 0.11], [0.022, 0.009, 0.20], worn ? 'metal_dark' : 'metal', { lod: 0 });
    }
  }

  k.point('push', [0, 1.19, -0.16], [0, 0, 1]);
  k.point('lay', [0, 0.025, 0.11], [0, 1, 0]);
}

// ---------------------------------------------------------------------------
// 4. SHOPPING_CART [0.6, 1.05, 0.95] — supermarket wire trolley
// ---------------------------------------------------------------------------
function buildShoppingCart(k, p, { seg, worn, near, mid, cartAccent }) {
  const wireMat = worn ? 'metal_dark' : 'chrome';
  const accentMat = worn ? 'plastic_black' : cartAccent;

  // LOD 2 silhouette (12 + 16 + 8 + 8 + 16 = 60 tris): lower chassis, 2 rear posts, push bar, basket top rim
  k.box([0, 0.145, 0.02], [0.46, 0.026, 0.76], wireMat, { lod: 2 });
  const postSeg = [8, 6, 4][k.lod];
  for (const sx of [-1, 1]) {
    k.limb([sx * 0.255, 0.15, -0.33], [sx * 0.265, 1.02, -0.45], 0.014, wireMat, {
      lod: 2,
      seg: postSeg,
      caps: false,
    });
    // Top side rim rail of tapered wire basket
    k.limb([sx * 0.265, 0.94, -0.33], [sx * 0.23, 0.89, 0.45], 0.011, wireMat, {
      lod: 2,
      seg: postSeg,
      caps: false,
    });
  }
  // Push handle bar & basket front top rail
  k.limb([-0.275, 1.02, -0.45], [0.275, 1.02, -0.45], 0.017, accentMat, { lod: 2, seg: postSeg, caps: false });
  k.limb([-0.23, 0.89, 0.45], [0.23, 0.89, 0.45], 0.011, wireMat, { lod: 2, seg: postSeg, caps: false });

  // Basket geometry interpolation helpers (tapered front-to-back & bottom-to-top)
  const bx = (y, z) => {
    const ty = (y - 0.47) / 0.45;
    const tz = (z + 0.33) / 0.78;
    return 0.22 + ty * 0.045 - tz * 0.032;
  };
  const byBot = (z) => 0.47 + ((z + 0.33) / 0.78) * 0.04;

  // LOD 1: 4 casters, plastic handle grip, basket bottom & mid hoop, corner posts, child-seat flap
  if (mid) {
    // 4 swivel casters
    for (const sx of [-1, 1]) {
      addCaster(k, sx * 0.21, -0.32, 0.055, 0.026, 0.145, wireMat, { seg, near, worn });
      addCaster(k, sx * 0.19, 0.35, 0.055, 0.026, 0.145, wireMat, { seg, near, worn });
    }
    // Thicker outer plastic push grip sleeve + end brackets
    k.limb([-0.25, 1.02, -0.45], [0.25, 1.02, -0.45], 0.021, accentMat, { lod: 1, seg: near ? 8 : 5, caps: near });
    for (const sx of [-1, 1]) {
      k.limb([sx * 0.265, 0.94, -0.33], [sx * 0.265, 1.02, -0.45], 0.014, wireMat, { lod: 1, seg: 4, caps: false });
      // Basket front & rear corner posts
      k.limb([sx * bx(0.51, 0.44), 0.51, 0.44], [sx * 0.23, 0.89, 0.45], 0.008, wireMat, { lod: 1, seg: 4, caps: false });
      k.limb([sx * bx(0.47, -0.33), 0.47, -0.33], [sx * 0.265, 0.94, -0.33], 0.009, wireMat, { lod: 1, seg: 4, caps: false });
      // Sloped basket support struts from chassis up to basket floor
      k.limb([sx * 0.22, 0.17, -0.26], [sx * 0.21, 0.48, -0.18], 0.011, wireMat, { lod: 1, seg: 4, caps: false });
    }
    // Basket bottom perimeter & mid horizontal wire hoop
    for (const frac of [0, 0.52]) {
      const yR = 0.47 + frac * 0.47;
      const yF = 0.51 + frac * 0.38;
      const xR = bx(yR, -0.33);
      const xF = bx(yF, 0.45);
      k.limb([-xR, yR, -0.33], [-xF, yF, 0.45], 0.006, wireMat, { lod: 1, seg: 4, caps: false });
      k.limb([xR, yR, -0.33], [xF, yF, 0.45], 0.006, wireMat, { lod: 1, seg: 4, caps: false });
      k.limb([-xF, yF, 0.45], [xF, yF, 0.45], 0.006, wireMat, { lod: 1, seg: 4, caps: false });
      k.limb([-xR, yR, -0.33], [xR, yR, -0.33], 0.006, wireMat, { lod: 1, seg: 4, caps: false });
    }
    // Folding child-seat gate inside rear of basket
    k.box([0, 0.65, -0.23], [0.40, 0.018, 0.16], accentMat, { lod: 1 });
    k.box([0, 0.65, -0.15], [0.40, 0.25, 0.018], accentMat, { lod: 1 });
    // Front corner plastic nose bumpers
    for (const sx of [-1, 1]) {
      k.box([sx * 0.22, 0.875, 0.45], [0.042, 0.055, 0.045], accentMat, { lod: 1 });
    }
  }

  // LOD 0: dense supermarket wire mesh grid, basket floor wires, plastic corner guards
  if (near) {
    // Upper-mid horizontal hoop (25% & 76%)
    for (const frac of [0.26, 0.76]) {
      const yR = 0.47 + frac * 0.47;
      const yF = 0.51 + frac * 0.38;
      const xR = bx(yR, -0.33);
      const xF = bx(yF, 0.45);
      k.limb([-xR, yR, -0.33], [-xF, yF, 0.45], 0.0035, wireMat, { lod: 0, seg: 4, caps: false });
      k.limb([xR, yR, -0.33], [xF, yF, 0.45], 0.0035, wireMat, { lod: 0, seg: 4, caps: false });
      k.limb([-xF, yF, 0.45], [xF, yF, 0.45], 0.0035, wireMat, { lod: 0, seg: 4, caps: false });
      k.limb([-xR, yR, -0.33], [xR, yR, -0.33], 0.0035, wireMat, { lod: 0, seg: 4, caps: false });
    }
    // Side vertical wire ribs (6 per side)
    for (const sx of [-1, 1]) {
      for (let i = 1; i <= 6; i++) {
        const t = i / 7;
        const z0 = -0.33 + t * 0.77;
        const yBot = byBot(z0);
        const yTop = 0.94 - t * 0.05;
        k.limb([sx * bx(yBot, z0), yBot, z0], [sx * bx(yTop, z0), yTop, z0], 0.0035, wireMat, {
          lod: 0,
          seg: 4,
          caps: false,
        });
      }
    }
    // Front & rear vertical wire ribs (5 each)
    for (let i = -2; i <= 2; i++) {
      const u = i / 2.6;
      k.limb([u * 0.19, 0.51, 0.445], [u * 0.22, 0.89, 0.45], 0.0035, wireMat, { lod: 0, seg: 4, caps: false });
      k.limb([u * 0.21, 0.47, -0.33], [u * 0.25, 0.94, -0.33], 0.0035, wireMat, { lod: 0, seg: 4, caps: false });
    }
    // Basket floor longitudinal & cross wires
    for (let i = -2; i <= 2; i++) {
      const u = i / 2.6;
      k.limb([u * 0.21, 0.47, -0.33], [u * 0.19, 0.51, 0.44], 0.0035, wireMat, { lod: 0, seg: 4, caps: false });
    }
    // Child-seat top fold wire & leg-hole divider bars
    k.limb([-0.20, 0.905, -0.15], [0.20, 0.905, -0.15], 0.005, wireMat, { lod: 0, seg: 4, caps: false });
    for (const lx of [-0.11, 0, 0.11]) {
      k.box([lx, 0.668, -0.15], [0.014, 0.14, 0.028], 'gun_black', { lod: 0 });
    }
    for (let i = 1; i <= 5; i++) {
      const t = i / 6;
      const z0 = -0.33 + t * 0.77;
      const yB = byBot(z0);
      const xB = bx(yB, z0);
      k.limb([-xB, yB, z0], [xB, yB, z0], 0.0035, wireMat, { lod: 0, seg: 4, caps: false });
    }
    // Worn state scuffs on tray & handle
    if (worn) {
      k.box([0.04, 0.172, 0.08], [0.22, 0.010, 0.36], 'rust', { lod: 0 });
      k.box([-0.08, 0.669, -0.23], [0.16, 0.010, 0.12], 'soot', { lod: 0 });
    }
  }

  k.point('push', [0, 1.02, -0.45], [0, 0, 1]);
  k.point('lay', [0, 0.50, 0.08], [0, 1, 0]);
}

// ---------------------------------------------------------------------------
// 5. KITCHEN_TROLLEY [0.5, 0.95, 0.8] — 3-tier stainless steel catering cart
// ---------------------------------------------------------------------------
function buildKitchenTrolley(k, p, { seg, worn, near, mid, trolleyHandle }) {
  const steelMat = worn ? 'metal_dark' : 'metal';
  const postMat = worn ? 'metal_dark' : 'chrome';
  const handleMat = worn ? 'rubber' : trolleyHandle;

  const trayW = 0.48;
  const trayD = 0.72;
  const trayZ = 0.02;
  const postX = 0.235;
  const zBack = -0.34;
  const zFront = 0.38;
  const tiers = [0.14, 0.48, 0.82];

  // LOD 2 silhouette (36 + 16 + 8 = 60 tris): 3 steel trays + 2 rear posts + push bar
  for (const ty of tiers) {
    k.box([0, ty, trayZ], [trayW, 0.032, trayD], steelMat, { lod: 2 });
  }
  const postSeg = [8, 6, 4][k.lod];
  for (const sx of [-1, 1]) {
    k.limb([sx * postX, 0.12, zBack], [sx * postX, 0.94, zBack], 0.014, postMat, {
      lod: 2,
      seg: postSeg,
      caps: false,
    });
  }
  k.limb([-postX, 0.94, -0.40], [postX, 0.94, -0.40], 0.016, handleMat, { lod: 2, seg: postSeg, caps: false });

  // LOD 1: front corner posts, handle side arms, 4 swivel casters, top tray safety rail
  if (mid) {
    for (const sx of [-1, 1]) {
      k.limb([sx * postX, 0.12, zFront], [sx * postX, 0.88, zFront], 0.014, postMat, { lod: 1, seg: 6 });
      k.limb([sx * postX, 0.94, zBack], [sx * postX, 0.94, -0.40], 0.014, postMat, { lod: 1, seg: 6 });
      // Top tray raised guard rail along sides
      k.limb([sx * postX, 0.88, zBack], [sx * postX, 0.88, zFront], 0.008, postMat, { lod: 1, seg: 5, caps: false });
      // 4 swivel casters
      addCaster(k, sx * 0.20, -0.30, 0.055, 0.028, 0.14, postMat, { seg, near, worn });
      addCaster(k, sx * 0.20, 0.34, 0.055, 0.028, 0.14, postMat, { seg, near, worn });
    }
    // Top tray front safety rail
    k.limb([-postX, 0.88, zFront], [postX, 0.88, zFront], 0.008, postMat, { lod: 1, seg: 5, caps: false });
  }

  // LOD 0: rolled raised tray lips on all 3 tiers, corner rubber wall bumpers, grip caps, worn marks
  if (near) {
    for (const ty of tiers) {
      const lipY = ty + 0.032; // clean butt on tray top
      const xEdge = trayW / 2 - 0.007;
      const zMin = trayZ - trayD / 2 + 0.007;
      const zMax = trayZ + trayD / 2 - 0.007;
      k.box([0, lipY, zMax], [trayW, 0.014, 0.014], postMat, { lod: 0 });
      k.box([0, lipY, zMin], [trayW, 0.014, 0.014], postMat, { lod: 0 });
      for (const sx of [-1, 1]) {
        k.box([sx * xEdge, lipY, trayZ], [0.014, 0.014, trayD - 0.028], postMat, { lod: 0 });
      }
    }
    // 4 rubber donut wall-bumper discs just above casters + handle grip end caps
    for (const sx of [-1, 1]) {
      for (const sz of [zBack, zFront]) {
        k.cyl([sx * postX, 0.115, sz], 0.034, 0.018, 'rubber', { lod: 0, seg: 10 });
      }
      k.limb([sx * postX, 0.94, -0.40], [sx * (postX + 0.012), 0.94, -0.40], 0.019, 'rubber', { lod: 0, seg: 8 });
    }
    if (worn) {
      k.box([0.05, 0.852, 0.04], [0.22, 0.010, 0.34], 'rust', { lod: 0 });
      k.box([-0.06, 0.512, -0.05], [0.20, 0.010, 0.30], 'soot', { lod: 0 });
    }
  }

  k.point('push', [0, 0.94, -0.40], [0, 0, 1]);
  k.point('lay', [0, 0.856, trayZ], [0, 1, 0]);
}
