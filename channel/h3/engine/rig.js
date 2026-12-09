import * as THREE from "../vendor/three.module.js";
import { makeScorchShieldTexture } from "./materials.js";

const FACE_CACHE = new Map();
const GEO_CACHE = new Map();
const L1_ARM = 0.28;
const L2_ARM = 0.26;
const L1_SPINE = 0.26;

function cachedGeo(key, factory) {
  if (!GEO_CACHE.has(key)) GEO_CACHE.set(key, factory());
  return GEO_CACHE.get(key);
}

/**
 * Render an expressive high-DPI (512x512) Style v4.1 face onto a CanvasTexture.
 */
export function getFaceTexture(expr = "calm", isZombie = false) {
  const key = `${isZombie ? "z" : "h"}_${expr}`;
  if (FACE_CACHE.has(key)) return FACE_CACHE.get(key);

  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 512, 512);

  const ink = "#0b0d10";
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const drawZombieHollows = () => {
    if (!isZombie) return;
    ctx.save();
    ctx.fillStyle = "rgba(42, 56, 38, 0.28)";
    ctx.beginPath();
    ctx.ellipse(184, 240, 36, 26, -0.08, 0, Math.PI * 2);
    ctx.ellipse(328, 240, 36, 26, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const drawDotEyes = (r = 20, dy = 0) => {
    ctx.beginPath();
    ctx.arc(184, 236 + dy, r, 0, Math.PI * 2);
    ctx.arc(328, 236 + dy, r, 0, Math.PI * 2);
    ctx.fill();
  };

  if (expr === "dead_closed") {
    drawZombieHollows();
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(152, 240);
    ctx.lineTo(216, 248);
    ctx.moveTo(296, 248);
    ctx.lineTo(360, 240);
    ctx.stroke();
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(210, 348);
    ctx.lineTo(302, 348);
    ctx.stroke();
  } else if (expr === "blink") {
    drawZombieHollows();
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(156, 240);
    ctx.quadraticCurveTo(184, 250, 212, 240);
    ctx.moveTo(300, 240);
    ctx.quadraticCurveTo(328, 250, 356, 240);
    ctx.stroke();
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(220, 336);
    ctx.lineTo(292, 332);
    ctx.stroke();
  } else if (isZombie || expr === "bite" || expr === "bite_open" || expr === "bite_snap" || expr === "dead_snarl") {
    drawZombieHollows();
    drawDotEyes(21, -4);
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(142, 182);
    ctx.lineTo(220, 208);
    ctx.moveTo(370, 182);
    ctx.lineTo(292, 208);
    ctx.stroke();

    const open = expr === "bite_open" ? 96 : expr === "bite" ? 80 : expr === "bite_snap" ? 32 : 56;
    ctx.fillStyle = "#161012";
    ctx.beginPath();
    ctx.ellipse(256, 352, 74, open * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 12;
    ctx.strokeStyle = ink;
    ctx.stroke();

    ctx.fillStyle = "#f2efe6";
    const toothXs = [208, 240, 272, 300];
    const th = open < 44 ? 14 : 20;
    for (const tx of toothXs) {
      ctx.fillRect(tx - 10, 352 - open * 0.46, 18, th);
      ctx.fillRect(tx - 10, 352 + open * 0.46 - th, 18, th);
    }
  } else if (expr === "focused" || expr === "grim") {
    drawDotEyes(21, 0);
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(148, 192);
    ctx.lineTo(220, 208);
    ctx.moveTo(364, 192);
    ctx.lineTo(292, 208);
    ctx.stroke();
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(216, 336);
    ctx.quadraticCurveTo(256, 326, 296, 330);
    ctx.stroke();
  } else if (expr === "panic" || expr === "shout") {
    drawDotEyes(22, -8);
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(148, 196);
    ctx.lineTo(216, 176);
    ctx.moveTo(364, 196);
    ctx.lineTo(296, 176);
    ctx.stroke();
    ctx.fillStyle = "#181315";
    ctx.beginPath();
    ctx.ellipse(256, 344, 44, expr === "shout" ? 36 : 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    drawDotEyes(20, 0);
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(220, 332);
    ctx.quadraticCurveTo(256, 344, 292, 332);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  FACE_CACHE.set(key, tex);
  return tex;
}

/**
 * Tapered organic limb segment (rounded joint caps + natural silhouette, zero cylindrical seams).
 */
function makeStickLimb(radiusTop, radiusBot, len, mat) {
  const geo = cachedGeo(`limb_${radiusTop}_${radiusBot}_${len}`, () => {
    const pts = [];
    const capSteps = 5;
    for (let i = 0; i <= capSteps; i++) {
      const a = (i / capSteps) * (Math.PI * 0.5);
      pts.push(new THREE.Vector2(Math.sin(a) * radiusTop, Math.cos(a) * radiusTop));
    }
    const midY = -len * 0.38;
    const midR = radiusTop * 0.96 + radiusBot * 0.08;
    pts.push(new THREE.Vector2(midR, midY));
    pts.push(new THREE.Vector2(radiusBot * 1.03, -len * 0.82));
    for (let i = 0; i <= capSteps; i++) {
      const a = (i / capSteps) * (Math.PI * 0.5);
      pts.push(new THREE.Vector2(Math.cos(a) * radiusBot, -len - Math.sin(a) * radiusBot));
    }
    return new THREE.LatheGeometry(pts, 12);
  });
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  return m;
}

function makeHumanHand(inkMat, side = "L") {
  const dirX = side === "L" ? 1 : -1;
  const g = new THREE.Group();
  const palm = new THREE.Mesh(
    cachedGeo("human_palm", () => new THREE.SphereGeometry(0.032, 10, 8)),
    inkMat
  );
  palm.scale.set(0.82, 1.18, 0.72);
  palm.position.set(0, -0.022, 0.006);
  palm.castShadow = true;
  g.add(palm);

  const thumb = new THREE.Mesh(
    cachedGeo("human_thumb", () => new THREE.CapsuleGeometry(0.011, 0.022, 4, 6)),
    inkMat
  );
  thumb.position.set(-dirX * 0.020, -0.016, 0.022);
  thumb.rotation.set(0.45, 0, dirX * 0.42);
  thumb.castShadow = true;
  g.add(thumb);
  return g;
}

function makeZombieClawHand(zSkinMat, side = "L") {
  const dirX = side === "L" ? 1 : -1;
  const g = new THREE.Group();
  const palm = new THREE.Mesh(
    cachedGeo("z_palm", () => new THREE.SphereGeometry(0.035, 10, 8)),
    zSkinMat
  );
  palm.scale.set(0.95, 1.12, 0.66);
  palm.position.set(0, -0.022, 0.010);
  palm.castShadow = true;
  g.add(palm);

  const clawGeo = cachedGeo("z_claw_finger", () => new THREE.ConeGeometry(0.0085, 0.056, 6));
  for (let i = -1; i <= 1; i++) {
    const f = new THREE.Mesh(clawGeo, zSkinMat);
    f.position.set(i * 0.016, -0.052, 0.022);
    f.rotation.x = Math.PI - 0.55;
    f.rotation.z = -i * 0.14 * dirX;
    f.castShadow = true;
    g.add(f);
  }
  return g;
}

function makeSculptedBoot(inkMat) {
  const g = new THREE.Group();
  const bootGeo = cachedGeo("sculpted_boot", () => {
    const s = new THREE.Shape();
    s.moveTo(-0.042, 0.0);
    s.lineTo(0.118, 0.0);
    s.quadraticCurveTo(0.136, 0.004, 0.132, 0.026);
    s.quadraticCurveTo(0.112, 0.048, 0.045, 0.052);
    s.lineTo(0.022, 0.064);
    s.lineTo(-0.032, 0.064);
    s.quadraticCurveTo(-0.046, 0.038, -0.042, 0.0);

    const ext = new THREE.ExtrudeGeometry(s, {
      depth: 0.054,
      bevelEnabled: true,
      bevelThickness: 0.013,
      bevelSize: 0.011,
      bevelSegments: 3,
      curveSegments: 8,
    });
    ext.translate(0, 0, -0.027);
    ext.rotateY(-Math.PI / 2);
    ext.computeVertexNormals();
    return ext;
  });
  const mesh = new THREE.Mesh(bootGeo, inkMat);
  mesh.position.set(0, -0.036, 0);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

/**
 * Contoured LatheGeometry torso segment (supports subtle zombie hem raggedness, solid color).
 */
function makeContouredTorso(rBot, rMid, rTop, height, { ragged = false } = {}) {
  const key = `torso_${rBot}_${rMid}_${rTop}_${height}_${ragged ? 1 : 0}`;
  return cachedGeo(key, () => {
    const pts = [
      new THREE.Vector2(rBot, 0),
      new THREE.Vector2((rBot + rMid) * 0.5, height * 0.25),
      new THREE.Vector2(rMid, height * 0.55),
      new THREE.Vector2(rTop, height * 0.92),
      new THREE.Vector2(rTop * 0.72, height),
    ];
    const geo = new THREE.LatheGeometry(pts, 20);
    if (ragged) {
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        if (y < height * 0.22) {
          const ang = Math.atan2(pos.getZ(i), pos.getX(i));
          const wave = Math.sin(ang * 5.0 + 0.6) * 0.022 + Math.cos(ang * 3.0) * 0.014;
          const k = 1 - y / (height * 0.22);
          pos.setY(i, y + wave * k);
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    }
    return geo;
  });
}

function makeContouredVestGeometry() {
  return cachedGeo("tactical_vest_v2", () => {
    const s = new THREE.Shape();
    s.moveTo(-0.098, -0.078);
    s.quadraticCurveTo(0, -0.088, 0.098, -0.078);
    s.lineTo(0.118, 0.06);
    s.quadraticCurveTo(0.122, 0.175, 0.112, 0.245);
    s.lineTo(0.056, 0.245);
    s.quadraticCurveTo(0.042, 0.165, 0, 0.160);
    s.quadraticCurveTo(-0.042, 0.165, -0.056, 0.245);
    s.lineTo(-0.112, 0.245);
    s.quadraticCurveTo(-0.122, 0.175, -0.118, 0.06);
    s.closePath();

    const ext = new THREE.ExtrudeGeometry(s, {
      depth: 0.140,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.020,
      bevelSegments: 3,
      curveSegments: 10,
    });
    ext.translate(0, 0, -0.070);
    ext.computeVertexNormals();
    return ext;
  });
}

function makeTieGeometry() {
  return cachedGeo("tie_v2", () => {
    const s = new THREE.Shape();
    s.moveTo(-0.019, 0.165);
    s.lineTo(0.019, 0.165);
    s.lineTo(0.012, 0.128);
    s.lineTo(0.024, -0.058);
    s.lineTo(0, -0.092);
    s.lineTo(-0.024, -0.058);
    s.lineTo(-0.012, 0.128);
    s.closePath();
    const ext = new THREE.ExtrudeGeometry(s, {
      depth: 0.010,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 2,
    });
    ext.translate(0, 0, -0.005);
    ext.computeVertexNormals();
    return ext;
  });
}

function makePistolParts(toon) {
  const gunMat = toon(0x1f2329);
  const slideMat = toon(0x2b313a);

  const gripFrameGeo = cachedGeo("pistol_frame_v2", () => {
    // 2D side silhouette (x = Z forward, y = Y up) -> rotated -PI/2 around Y
    const s = new THREE.Shape();
    s.moveTo(-0.025, 0.0);
    s.lineTo(0.175, 0.0);
    s.quadraticCurveTo(0.184, 0.0, 0.182, -0.022);
    s.lineTo(0.072, -0.024);
    s.lineTo(0.064, -0.056);
    s.lineTo(0.028, -0.056);
    s.lineTo(0.008, -0.116);
    s.quadraticCurveTo(-0.016, -0.124, -0.032, -0.110);
    s.lineTo(-0.020, -0.032);
    s.quadraticCurveTo(-0.035, -0.012, -0.025, 0.0);

    const hole = new THREE.Path();
    hole.moveTo(0.024, -0.016);
    hole.lineTo(0.056, -0.016);
    hole.lineTo(0.052, -0.045);
    hole.lineTo(0.026, -0.045);
    hole.closePath();
    s.holes.push(hole);

    const ext = new THREE.ExtrudeGeometry(s, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 6,
    });
    ext.translate(0, 0, -0.012);
    ext.rotateY(-Math.PI / 2);
    ext.computeVertexNormals();
    return ext;
  });

  const slideGeo = cachedGeo("pistol_slide_v2", () => {
    const s = new THREE.Shape();
    s.moveTo(-0.105, -0.016);
    s.lineTo(0.095, -0.016);
    s.lineTo(0.102, 0.016);
    s.lineTo(0.088, 0.024);
    s.lineTo(0.080, 0.018);
    s.lineTo(-0.092, 0.018);
    s.lineTo(-0.096, 0.025);
    s.lineTo(-0.106, 0.018);
    s.closePath();

    const ext = new THREE.ExtrudeGeometry(s, {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 2,
    });
    ext.translate(0, 0, -0.013);
    ext.rotateY(-Math.PI / 2);
    ext.computeVertexNormals();
    return ext;
  });

  const g = new THREE.Group();
  const frame = new THREE.Mesh(gripFrameGeo, gunMat);
  frame.castShadow = true;
  g.add(frame);

  const pistolSlide = new THREE.Mesh(slideGeo, slideMat);
  pistolSlide.position.set(0, 0.018, 0.08);
  pistolSlide.castShadow = true;
  g.add(pistolSlide);

  const muzzleNode = new THREE.Object3D();
  muzzleNode.position.set(0, 0.02, 0.21);
  g.add(muzzleNode);

  return { pistolGroup: g, pistolSlide, muzzleNode };
}

function makeCurvedShield(shared, inkMat, toon) {
  const shieldGroup = new THREE.Group();
  const R = 0.92;
  const arc = 0.56;
  const h = 1.16;

  // Main curved ballistic shield sheet (+0.088 Z forward clearance so handL grips cleanly behind)
  const zOff = -R + 0.088;
  const shTex = shared.scorchShieldTex || makeScorchShieldTexture();
  const shMat = new THREE.MeshBasicMaterial({
    map: shTex,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
  });
  const frontArc = new THREE.Mesh(
    cachedGeo("shield_front_arc", () => new THREE.CylinderGeometry(R, R, h, 18, 1, true, -arc * 0.5, arc)),
    shMat
  );
  frontArc.position.z = zOff;
  frontArc.castShadow = true;
  shieldGroup.add(frontArc);

  // Inner lower ballistic backing separated cleanly 15 mm inside main arc (zero Z-fighting)
  const lowerBack = new THREE.Mesh(
    cachedGeo("shield_lower_back", () => new THREE.CylinderGeometry(R - 0.015, R - 0.015, h * 0.48, 16, 1, true, -arc * 0.46, arc * 0.92)),
    toon(0x161c20, { side: THREE.DoubleSide })
  );
  lowerBack.position.set(0, -h * 0.24, zOff);
  shieldGroup.add(lowerBack);

  // Curved rubber border rails (+8 mm proud on outer radius, separated cleanly)
  const frameMat = toon(0x1b2126);
  const topRail = new THREE.Mesh(
    cachedGeo("shield_rail_h", () => new THREE.TorusGeometry(R + 0.008, 0.016, 6, 16, arc)),
    frameMat
  );
  topRail.rotation.x = Math.PI / 2;
  topRail.rotation.z = Math.PI * 0.5 - arc * 0.5;
  topRail.position.set(0, h * 0.5, zOff);

  const botRail = topRail.clone();
  botRail.position.y = -h * 0.5;

  const midRail = topRail.clone();
  midRail.position.y = 0.02;

  const sideGeo = cachedGeo("shield_rail_v", () => new THREE.CylinderGeometry(0.016, 0.016, h + 0.02, 8));
  const leftRail = new THREE.Mesh(sideGeo, frameMat);
  leftRail.position.set(Math.sin(-arc * 0.5) * (R + 0.008), 0, zOff + Math.cos(-arc * 0.5) * (R + 0.008));
  const rightRail = new THREE.Mesh(sideGeo, frameMat);
  rightRail.position.set(Math.sin(arc * 0.5) * (R + 0.008), 0, zOff + Math.cos(arc * 0.5) * (R + 0.008));
  shieldGroup.add(topRail, botRail, midRail, leftRail, rightRail);

  // Rear (-Z) grip handle & forearm brace strap cleanly behind the ballistic shell
  const handleMat = toon(0x3a4348);
  const gripBar = new THREE.Mesh(
    cachedGeo("shield_grip", () => new THREE.CylinderGeometry(0.016, 0.016, 0.24, 8)),
    handleMat
  );
  gripBar.position.set(-0.08, 0.02, 0.025);
  const armStrap = new THREE.Mesh(
    cachedGeo("shield_strap", () => new THREE.TorusGeometry(0.052, 0.011, 6, 12, Math.PI)),
    inkMat
  );
  armStrap.rotation.set(Math.PI / 2, 0, Math.PI);
  armStrap.position.set(0.04, -0.08, 0.042);
  shieldGroup.add(gripBar, armStrap);

  return shieldGroup;
}

/**
 * Create an articulated Style v4.1 3D stick figure (Rig v2 contoured silhouette).
 */
// A cast written for rig v3 D, drawn by this older rig: every item it does not know becomes the nearest one it
// has, so the figure keeps its colours and its outline instead of losing the item. A cast of this rig's own
// items comes back untouched (the same object).
//   jacket / suit -> coat · robe / dress -> coat + a long skirt (`v2skirt`) · hoodie -> shirt · shaggy -> swept_crop …
//   Headwear is drawn as itself, in this rig's simple shapes (internal keys v2hat / v2cap / v2beanie / v2hardhat /
//   v2hijab / v2veil, which no cast of this rig sets): straw hat, flat cap, beret, baseball cap, beanie, hard hat,
//   hijab, veil. Accessories the same way (v2glasses, v2pack, v2scarf, v2lanyard, v2apron, v2towel, v2stole): glasses,
//   a backpack (or the cube / tank / tube on the back), scarf, lanyard + badge, apron, side towel, stole.
const V2_HAIR = new Set(["crop", "swept_crop", "curly_bun", "bob", "ponytail", "messy_zombie"]);
const V2_NEAREST_HAIR = {
  braid: "ponytail", twin_braids: "ponytail", long: "bob", long_wavy: "bob", lob: "bob", curly_cloud: "curly_bun", pixie: "swept_crop",
  top_bun: "curly_bun", man_bun: "crop", shaggy: "swept_crop", buzz: "crop", side_part: "swept_crop", slick_back: "crop", curly_top: "crop", receding: "crop",
};
export function castForV2(cfg) {
  const foreign = ["robe", "jacket", "suit", "dress", "hoodie", "hardhat", "cap", "hat", "beanie", "hijab", "veil", "glasses", "backpack", "scarf", "lanyard", "apron", "towel", "stole"].some((k) => cfg[k]);
  if (!foreign && (!cfg.hair || V2_HAIR.has(cfg.hair))) return cfg;
  const c = { ...cfg };
  c.coat = c.coat || c.robe || c.jacket || c.suit || c.dress;
  if (c.robe || c.dress) c.v2skirt = { hex: c.robe || c.dress, robe: !!c.robe };
  if (!c.coat && !c.shirt && !c.overalls && c.hoodie) c.shirt = c.hoodie;
  if (!c.helmet && !c.peakedCap) {
    if (c.hardhat) c.v2hardhat = c.hardhat;
    else if (c.hat) c.v2hat = { hex: c.hat, kind: c.hatKind || "straw" };
    else if (c.beanie) c.v2beanie = { hex: c.beanie, bobble: c.bobble || null };
    else if (c.cap) c.v2cap = c.cap;
  }
  if (c.hijab) {
    c.v2hijab = c.hijab;
    c.hair = null;
  } else if (c.veil) {
    c.v2veil = c.veil;
    c.hair = null;
  } else if (c.hair && !V2_HAIR.has(c.hair)) c.hair = V2_NEAREST_HAIR[c.hair] || "crop";
  if (c.glasses) c.v2glasses = c.glasses;
  if (c.backpack) c.v2pack = { hex: c.backpack, kind: c.pack || null };
  if (c.scarf) c.v2scarf = c.scarf;
  if (c.lanyard) c.v2lanyard = { hex: c.lanyard, badge: c.badge || "#f2f2ee" };
  if (c.apron) c.v2apron = c.apron;
  if (c.towel) c.v2towel = c.towel;
  if (c.stole) c.v2stole = c.stole;
  return c;
}

export function createFigure(cfg, shared) {
  cfg = castForV2(cfg);
  const isZombie = !!cfg.zombie;
  const height = cfg.height ?? 1.0;
  const inkMat = shared.inkMat;
  const grad = shared.toonGrad;

  const toon = (hex, extra = {}) =>
    new THREE.MeshToonMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.14,
      gradientMap: grad,
      ...extra,
    });

  const headColor = isZombie ? 0x8fa387 : 0xf7f5ef;
  const headMat = new THREE.MeshToonMaterial({
    color: headColor,
    emissive: headColor,
    emissiveIntensity: 0.24,
    gradientMap: grad,
  });
  const zSkinMat = toon(0x82967c);

  const root = new THREE.Group();
  root.scale.setScalar(height);

  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x0b1214,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(
    cachedGeo("actor_shadow", () => new THREE.CircleGeometry(0.27, 20)),
    shadowMat
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.008;
  root.add(shadow);

  const pelvis = new THREE.Group();
  pelvis.position.y = 0.88;
  root.add(pelvis);

  const hipBar = new THREE.Mesh(
    cachedGeo("hip_bar", () => new THREE.CapsuleGeometry(0.030, 0.17, 4, 8)),
    inkMat
  );
  hipBar.rotation.z = Math.PI / 2;
  hipBar.castShadow = true;
  pelvis.add(hipBar);

  const lowerSpine = new THREE.Group();
  pelvis.add(lowerSpine);

  const lowCyl = new THREE.Mesh(
    cachedGeo("low_spine_v2", () => new THREE.CylinderGeometry(0.036, 0.034, L1_SPINE, 10)),
    inkMat
  );
  lowCyl.position.y = L1_SPINE * 0.5;
  lowCyl.castShadow = true;
  lowerSpine.add(lowCyl);

  const upperChest = new THREE.Group();
  upperChest.position.y = L1_SPINE;
  lowerSpine.add(upperChest);

  const upCyl = new THREE.Mesh(
    cachedGeo("up_chest_v2", () => new THREE.CylinderGeometry(0.037, 0.035, 0.28, 10)),
    inkMat
  );
  upCyl.position.y = 0.14;
  upCyl.castShadow = true;
  upperChest.add(upCyl);

  const waistJoint = new THREE.Mesh(
    cachedGeo("waist_joint", () => new THREE.SphereGeometry(0.037, 10, 8)),
    inkMat
  );
  upperChest.add(waistJoint);

  const shoulderBar = new THREE.Mesh(
    cachedGeo("shoulder_bar", () => new THREE.CapsuleGeometry(0.023, 0.22, 4, 8)),
    inkMat
  );
  shoulderBar.rotation.z = Math.PI / 2;
  shoulderBar.position.y = 0.22;
  shoulderBar.castShadow = true;
  upperChest.add(shoulderBar);

  const chestAnchor = new THREE.Object3D();
  chestAnchor.position.set(0, 0.08, 0);
  upperChest.add(chestAnchor);

  const neck = new THREE.Group();
  neck.position.y = 0.28;
  upperChest.add(neck);

  const neckPin = new THREE.Mesh(
    cachedGeo("neck_pin", () => new THREE.CylinderGeometry(0.025, 0.029, 0.085, 8)),
    inkMat
  );
  neckPin.position.y = 0.03;
  neckPin.castShadow = true;
  neck.add(neckPin);

  const head = new THREE.Group();
  head.position.y = 0.22;
  neck.add(head);

  const headR = 0.175;
  const skullGroup = new THREE.Group();
  if (isZombie) {
    skullGroup.scale.set(0.95, 1.03, 0.96);
  }
  head.add(skullGroup);

  const headSphere = new THREE.Mesh(
    cachedGeo("head_sphere", () => new THREE.SphereGeometry(headR, 24, 18)),
    headMat
  );
  headSphere.castShadow = true;
  skullGroup.add(headSphere);

  const hullMat = new THREE.MeshBasicMaterial({ color: 0x0b0d10, side: THREE.BackSide });
  const headHull = new THREE.Mesh(
    cachedGeo("head_hull", () => new THREE.SphereGeometry(headR * 1.11, 24, 18)),
    hullMat
  );
  headHull.castShadow = false;
  skullGroup.add(headHull);

  const faceMat = new THREE.MeshBasicMaterial({
    map: getFaceTexture(cfg.expr || (isZombie ? "dead_snarl" : "calm"), isZombie),
    transparent: true,
    depthWrite: false,
  });
  const faceGeo = cachedGeo("face_decal_sphere", () =>
    new THREE.SphereGeometry(headR * 1.022, 20, 14, Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.24, Math.PI * 0.52)
  );
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.castShadow = false;
  skullGroup.add(faceMesh);

  // Arms & hands
  const shoulderL = new THREE.Group();
  shoulderL.position.set(0.15, 0.22, 0);
  upperChest.add(shoulderL);
  shoulderL.add(makeStickLimb(0.032, 0.026, L1_ARM, inkMat));

  const elbowL = new THREE.Group();
  elbowL.position.y = -L1_ARM;
  shoulderL.add(elbowL);
  elbowL.add(makeStickLimb(0.027, 0.022, L2_ARM, inkMat));

  const handL = new THREE.Group();
  handL.position.y = -L2_ARM;
  elbowL.add(handL);
  handL.add(isZombie ? makeZombieClawHand(zSkinMat, "L") : makeHumanHand(inkMat, "L"));

  const shoulderR = new THREE.Group();
  shoulderR.position.set(-0.15, 0.22, 0);
  upperChest.add(shoulderR);
  shoulderR.add(makeStickLimb(0.032, 0.026, L1_ARM, inkMat));

  const elbowR = new THREE.Group();
  elbowR.position.y = -L1_ARM;
  shoulderR.add(elbowR);
  elbowR.add(makeStickLimb(0.027, 0.022, L2_ARM, inkMat));

  const handR = new THREE.Group();
  handR.position.y = -L2_ARM;
  elbowR.add(handR);
  handR.add(isZombie ? makeZombieClawHand(zSkinMat, "R") : makeHumanHand(inkMat, "R"));

  // Legs & sculpted boots
  const hipL = new THREE.Group();
  hipL.position.set(0.095, 0, 0);
  pelvis.add(hipL);
  hipL.add(makeStickLimb(0.036, 0.028, 0.44, inkMat));

  const kneeL = new THREE.Group();
  kneeL.position.y = -0.44;
  hipL.add(kneeL);
  kneeL.add(makeStickLimb(0.031, 0.024, 0.44, inkMat));

  const ankleL = new THREE.Group();
  ankleL.position.y = -0.44;
  kneeL.add(ankleL);
  ankleL.add(makeSculptedBoot(inkMat));

  const hipR = new THREE.Group();
  hipR.position.set(-0.095, 0, 0);
  pelvis.add(hipR);
  hipR.add(makeStickLimb(0.036, 0.028, 0.44, inkMat));

  const kneeR = new THREE.Group();
  kneeR.position.y = -0.44;
  hipR.add(kneeR);
  kneeR.add(makeStickLimb(0.031, 0.024, 0.44, inkMat));

  const ankleR = new THREE.Group();
  ankleR.position.y = -0.44;
  kneeR.add(ankleR);
  ankleR.add(makeSculptedBoot(inkMat));

  // Helper: contoured sleeve cap on upper arms for shirt/coat/overalls (covers shoulder joint cleanly)
  const addShortSleeves = (gMat) => {
    const sleeveGeo = cachedGeo("sleeve_cap_v2", () => makeContouredTorso(0.039, 0.046, 0.046, 0.155));
    for (const sh of [shoulderL, shoulderR]) {
      const sl = new THREE.Mesh(sleeveGeo, gMat);
      sl.position.y = -0.115;
      sl.castShadow = true;
      sh.add(sl);
    }
  };

  // Helper: neck collar ring
  const addCollar = (gMat) => {
    const collar = new THREE.Mesh(
      cachedGeo("shirt_collar", () => new THREE.TorusGeometry(0.056, 0.015, 8, 16)),
      gMat
    );
    collar.rotation.x = Math.PI / 2 + 0.12;
    collar.position.set(0, 0.258, 0.005);
    collar.castShadow = true;
    upperChest.add(collar);
  };

  // Garments (strictly single solid color per item, zero pockets/zips/logos — Rule 5.9)
  if (cfg.overalls) {
    const ovMat = toon(cfg.overalls);
    const lowGar = new THREE.Mesh(makeContouredTorso(0.106, 0.100, 0.098, 0.290, { ragged: isZombie }), ovMat);
    lowGar.scale.set(1.22, 1, 0.72);
    lowGar.castShadow = true;
    lowerSpine.add(lowGar);

    const upGar = new THREE.Mesh(makeContouredTorso(0.108, 0.118, 0.112, 0.285), ovMat);
    upGar.scale.set(1.22, 1, 0.72);
    upGar.position.y = -0.015;
    upGar.castShadow = true;
    upperChest.add(upGar);
    addCollar(ovMat);
    addShortSleeves(ovMat);

    const thighGeo = cachedGeo("overalls_thigh", () => makeContouredTorso(0.042, 0.046, 0.048, 0.26, { ragged: isZombie }));
    for (const h of [hipL, hipR]) {
      const sl = new THREE.Mesh(thighGeo, ovMat);
      sl.position.y = -0.26;
      sl.castShadow = true;
      h.add(sl);
    }
  }

  if (cfg.shirt) {
    const shMat = toon(cfg.shirt);
    const lowSh = new THREE.Mesh(makeContouredTorso(0.102, 0.096, 0.094, 0.285, { ragged: isZombie }), shMat);
    lowSh.scale.set(1.20, 1, 0.70);
    lowSh.castShadow = true;
    lowerSpine.add(lowSh);

    const upSh = new THREE.Mesh(makeContouredTorso(0.104, 0.114, 0.110, 0.280), shMat);
    upSh.scale.set(1.20, 1, 0.70);
    upSh.position.y = -0.015;
    upSh.castShadow = true;
    upperChest.add(upSh);
    addCollar(shMat);
    addShortSleeves(shMat);
  }

  if (cfg.vest) {
    const vestMat = toon(cfg.vest);
    const vest = new THREE.Mesh(makeContouredVestGeometry(), vestMat);
    vest.castShadow = true;
    vest.receiveShadow = true;
    upperChest.add(vest);

    // Smooth curved shoulder straps bridging front/back over shoulder line
    const strapGeo = cachedGeo("vest_strap_arch", () => new THREE.TorusGeometry(0.068, 0.017, 6, 10, Math.PI));
    for (const sx of [-0.084, 0.084]) {
      const arch = new THREE.Mesh(strapGeo, vestMat);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(sx, 0.215, 0);
      arch.castShadow = true;
      upperChest.add(arch);
    }
  }

  if (cfg.tie) {
    const tieMat = toon(cfg.tie);
    const tie = new THREE.Mesh(makeTieGeometry(), tieMat);
    tie.position.set(0, 0.06, 0.095); // >= 14 mm proud of shirt chest (no Z-fighting)
    tie.castShadow = true;
    upperChest.add(tie);
  }

  if (cfg.coat) {
    const cMat = toon(cfg.coat);
    const lowCoat = new THREE.Mesh(makeContouredTorso(0.146, 0.130, 0.118, 0.36, { ragged: isZombie }), cMat);
    lowCoat.scale.set(1.18, 1, 0.76);
    lowCoat.position.y = -0.07;
    lowCoat.castShadow = true;
    lowerSpine.add(lowCoat);

    const upCoat = new THREE.Mesh(makeContouredTorso(0.126, 0.130, 0.115, 0.285), cMat);
    upCoat.scale.set(1.18, 1, 0.76);
    upCoat.position.y = -0.015;
    upCoat.castShadow = true;
    upperChest.add(upCoat);
    addCollar(cMat);
    addShortSleeves(cMat);
  }

  // Sculpted headgear & hair
  if (cfg.helmet) {
    const hMat = toon(cfg.helmet);
    const dome = new THREE.Mesh(
      cachedGeo("riot_helmet_dome_v2", () => new THREE.SphereGeometry(headR * 1.155, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      hMat
    );
    dome.rotation.x = -0.14;
    dome.castShadow = true;
    head.add(dome);

    const browRim = new THREE.Mesh(
      cachedGeo("riot_brow_rim", () => new THREE.TorusGeometry(headR * 1.17, 0.013, 6, 18, Math.PI * 0.70)),
      inkMat
    );
    browRim.rotation.x = Math.PI / 2 - 0.14;
    browRim.rotation.z = Math.PI * 0.15;
    browRim.position.set(0, 0.072, 0.01);
    head.add(browRim);

    const visorMat = new THREE.MeshBasicMaterial({
      color: 0xd0e9f5,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    });
    const visor = new THREE.Mesh(
      cachedGeo("riot_visor", () => new THREE.CylinderGeometry(headR * 1.24, headR * 1.26, 0.175, 18, 1, true, -0.78, 1.56)),
      visorMat
    );
    visor.position.set(0, 0.008, 0.012); // >= 17 mm clear of head & face decal
    head.add(visor);

    const pivotGeo = cachedGeo("riot_visor_piv", () => new THREE.CylinderGeometry(0.022, 0.022, 0.024, 10));
    for (const sideX of [-1, 1]) {
      const piv = new THREE.Mesh(pivotGeo, inkMat);
      piv.rotation.z = Math.PI / 2;
      piv.position.set(sideX * (headR * 1.15), 0.015, 0.01);
      head.add(piv);
    }
  }

  if (cfg.hair === "crop" || cfg.hair === "swept_crop") {
    const hairMat = toon(cfg.hairColor || "#1c1c1e");
    const cap = new THREE.Mesh(
      cachedGeo("hair_crop_cap_v2", () => new THREE.SphereGeometry(headR * 1.078, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48)),
      hairMat
    );
    cap.rotation.x = -0.24;
    cap.castShadow = true;
    head.add(cap);

    const backWrap = new THREE.Mesh(
      cachedGeo("hair_crop_back_v2", () => new THREE.SphereGeometry(headR * 1.068, 18, 12, Math.PI * 0.65, Math.PI * 1.70, 0.18, Math.PI * 0.50)),
      hairMat
    );
    head.add(backWrap);

    if (cfg.hair === "swept_crop") {
      const fringe = new THREE.Mesh(
        cachedGeo("hair_swept_fringe", () => new THREE.CapsuleGeometry(0.032, 0.11, 5, 8)),
        hairMat
      );
      fringe.rotation.set(0.18, 0.25, Math.PI / 2 - 0.18);
      fringe.position.set(0.02, headR * 0.72, headR * 0.68);
      head.add(fringe);
    }
  } else if (cfg.hair === "curly_bun") {
    const hairMat = toon(cfg.hairColor || "#241c18");
    const crownCap = new THREE.Mesh(
      cachedGeo("hair_cb_crown", () => new THREE.SphereGeometry(headR * 1.08, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.44)),
      hairMat
    );
    crownCap.rotation.x = -0.18;
    head.add(crownCap);

    const backCap = new THREE.Mesh(
      cachedGeo("hair_cb_back", () => new THREE.SphereGeometry(headR * 1.11, 18, 12, Math.PI * 0.75, Math.PI * 1.50, 0.12, Math.PI * 0.74)),
      hairMat
    );
    head.add(backCap);

    const curlOffsets = [
      [0, 0.085, -headR * 1.12, 0.078],
      [-0.048, 0.045, -headR * 1.06, 0.056],
      [0.048, 0.045, -headR * 1.06, 0.056],
    ];
    for (const [bx, by, bz, br] of curlOffsets) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(br, 12, 10), hairMat);
      puff.position.set(bx, by, bz);
      puff.castShadow = true;
      head.add(puff);
      const hull = new THREE.Mesh(new THREE.SphereGeometry(br + 0.013, 12, 10), hullMat);
      hull.position.set(bx, by, bz);
      head.add(hull);
    }

    for (const sx of [-1, 1]) {
      const strand = new THREE.Mesh(
        cachedGeo("hair_side_curl", () => new THREE.CapsuleGeometry(0.018, 0.09, 4, 8)),
        hairMat
      );
      strand.position.set(sx * (headR * 0.92), -0.02, headR * 0.34);
      strand.rotation.set(0.18, 0, -sx * 0.15);
      head.add(strand);
    }
  } else if (cfg.hair === "bob") {
    const hairMat = toon(cfg.hairColor || "#241c18");
    const bobMesh = new THREE.Mesh(
      cachedGeo("hair_bob", () => new THREE.SphereGeometry(headR * 1.14, 18, 14, Math.PI * 0.65, Math.PI * 1.70, 0, Math.PI * 0.84)),
      hairMat
    );
    bobMesh.rotation.x = -0.10;
    bobMesh.castShadow = true;
    head.add(bobMesh);
  } else if (cfg.hair === "ponytail") {
    const hairMat = toon(cfg.hairColor || "#241c18");
    const cap = new THREE.Mesh(
      cachedGeo("hair_pt_cap", () => new THREE.SphereGeometry(headR * 1.08, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48)),
      hairMat
    );
    cap.rotation.x = -0.20;
    head.add(cap);
    const tail = new THREE.Mesh(
      cachedGeo("hair_pt_tail", () => new THREE.CapsuleGeometry(0.036, 0.16, 6, 10)),
      hairMat
    );
    tail.position.set(0, -0.04, -headR * 1.08);
    tail.rotation.x = 0.36;
    tail.castShadow = true;
    head.add(tail);
  } else if (cfg.hair === "messy_zombie") {
    const hairMat = toon(cfg.hairColor || "#2c2f2a");
    const baseCap = new THREE.Mesh(
      cachedGeo("hair_mz_cap", () => new THREE.SphereGeometry(headR * 1.06, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.40)),
      hairMat
    );
    baseCap.rotation.x = -0.25;
    head.add(baseCap);

    const tuftGeo = cachedGeo("hair_mz_tuft", () => new THREE.ConeGeometry(0.028, 0.11, 6));
    const tufts = [
      [-0.06, headR * 0.96, 0.02, -0.3, 0, 0.55],
      [0.05, headR * 0.98, -0.03, 0.25, 0, -0.45],
      [0.01, headR * 0.95, 0.06, 0.48, 0, 0.15],
      [-0.08, headR * 0.65, -0.10, -0.75, 0, 0.55],
      [0.08, headR * 0.62, -0.11, -0.82, 0, -0.50],
    ];
    for (const [tx, ty, tz, rx, ry, rz] of tufts) {
      const tf = new THREE.Mesh(tuftGeo, hairMat);
      tf.position.set(tx, ty, tz);
      tf.rotation.set(rx, ry, rz);
      tf.castShadow = true;
      head.add(tf);
    }
  }

  if (cfg.peakedCap) {
    const capMat = toon(cfg.peakedCap);
    const crown = new THREE.Mesh(
      cachedGeo("peaked_cap_crown", () => new THREE.CylinderGeometry(headR * 1.15, headR * 1.04, 0.09, 18)),
      capMat
    );
    crown.position.set(0, headR * 0.72, -0.01);
    crown.rotation.x = -0.14;
    head.add(crown);
    const peak = new THREE.Mesh(
      cachedGeo("peaked_cap_brim", () => new THREE.CylinderGeometry(headR * 1.08, headR * 1.08, 0.016, 16, 1, false, -0.75, 1.5)),
      inkMat
    );
    peak.position.set(0, headR * 0.42, 0.06);
    peak.rotation.x = 0.18;
    head.add(peak);
  }

  // headwear and long skirts of rig v3 casts (castForV2): simple shapes in this rig's own style
  if (cfg.v2hat) {
    const m = toon(cfg.v2hat.hex, { side: THREE.DoubleSide });
    if (cfg.v2hat.kind === "beret") {
      const disc = new THREE.Mesh(cachedGeo("v2_beret", () => new THREE.SphereGeometry(headR * 1.1, 20, 12)), m);
      disc.scale.set(1.08, 0.4, 1.08);
      disc.position.set(headR * 0.14, headR * 0.8, -headR * 0.04);
      disc.rotation.z = -0.28;
      disc.castShadow = true;
      head.add(disc);
    } else if (cfg.v2hat.kind === "flat") {
      const crown = new THREE.Mesh(cachedGeo("v2_flatcap", () => new THREE.SphereGeometry(headR * 1.13, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.4)), m);
      crown.scale.set(1.06, 0.95, 1.12); // (its top clears the short hair, a cap of radius 1.078 R)
      crown.position.set(0, headR * 0.04, headR * 0.03);
      crown.rotation.x = 0.1;
      crown.castShadow = true;
      const peak = new THREE.Mesh(cachedGeo("v2_flatpeak", () => new THREE.CylinderGeometry(headR * 0.92, headR * 0.92, 0.014, 16, 1, false, -0.8, 1.6)), toon(new THREE.Color(cfg.v2hat.hex).multiplyScalar(0.7).getHex()));
      peak.position.set(0, headR * 0.5, headR * 0.3);
      peak.rotation.x = 0.22;
      head.add(crown, peak);
    } else {
      const crown = new THREE.Mesh(cachedGeo("v2_strawcrown", () => new THREE.CylinderGeometry(headR * 0.86, headR * 1.0, 0.085, 20)), m);
      crown.position.y = headR * 0.86;
      crown.castShadow = true;
      const brim = new THREE.Mesh(cachedGeo("v2_strawbrim", () => new THREE.CylinderGeometry(headR * 1.75, headR * 1.85, 0.012, 28)), m);
      brim.position.y = headR * 0.6;
      brim.castShadow = true;
      head.add(crown, brim);
    }
  }
  if (cfg.v2cap) {
    const m = toon(cfg.v2cap);
    const dome = new THREE.Mesh(cachedGeo("v2_capdome", () => new THREE.SphereGeometry(headR * 1.1, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.44)), m);
    dome.position.y = headR * 0.04;
    dome.castShadow = true;
    const bill = new THREE.Mesh(cachedGeo("v2_capbill", () => new THREE.CylinderGeometry(headR * 1.3, headR * 1.3, 0.014, 18, 1, false, -0.7, 1.4)), m);
    bill.position.set(0, headR * 0.42, headR * 0.12);
    bill.rotation.x = 0.12;
    head.add(dome, bill);
  }
  if (cfg.v2beanie) {
    const m = toon(cfg.v2beanie.hex);
    const dome = new THREE.Mesh(cachedGeo("v2_beanie", () => new THREE.SphereGeometry(headR * 1.12, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.46)), m);
    dome.scale.y = 1.08;
    dome.castShadow = true;
    const band = new THREE.Mesh(cachedGeo("v2_beanieband", () => new THREE.TorusGeometry(headR * 1.11 * Math.sin(Math.PI * 0.46), 0.018, 6, 24)), m);
    band.rotation.x = Math.PI / 2;
    band.position.y = headR * 1.12 * 1.08 * Math.cos(Math.PI * 0.46);
    head.add(dome, band);
    if (cfg.v2beanie.bobble) {
      const ball = new THREE.Mesh(cachedGeo("v2_bobble", () => new THREE.SphereGeometry(headR * 0.22, 12, 8)), toon(cfg.v2beanie.bobble));
      ball.position.y = headR * 1.24;
      head.add(ball);
    }
  }
  if (cfg.v2hardhat) {
    const m = toon(cfg.v2hardhat);
    const dome = new THREE.Mesh(cachedGeo("v2_hardhat", () => new THREE.SphereGeometry(headR * 1.17, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42)), m);
    dome.position.y = headR * 0.06;
    dome.castShadow = true;
    const brim = new THREE.Mesh(cachedGeo("v2_hardbrim", () => new THREE.CylinderGeometry(headR * 1.32, headR * 1.32, 0.014, 24)), m);
    brim.scale.z = 1.1;
    brim.position.set(0, headR * 0.06 + headR * 1.17 * Math.cos(Math.PI * 0.42), headR * 0.06);
    head.add(dome, brim);
  }
  if (cfg.v2hijab || cfg.v2veil) {
    // the head covered all round but for the face (the face decal spans phi 0.25π..0.75π)
    const hijab = !!cfg.v2hijab;
    const m = toon(cfg.v2hijab || cfg.v2veil, { side: THREE.DoubleSide });
    const top = new THREE.Mesh(cachedGeo("v2_wraptop", () => new THREE.SphereGeometry(headR * 1.14, 22, 8, 0, Math.PI * 2, 0, Math.PI * 0.27)), m);
    const wrap = new THREE.Mesh(
      cachedGeo(hijab ? "v2_hijabwrap" : "v2_veilwrap", () => new THREE.SphereGeometry(headR * 1.14, 22, 12, Math.PI * 0.79, Math.PI * 1.42, Math.PI * 0.25, Math.PI * (hijab ? 0.7 : 0.4))),
      m
    );
    top.castShadow = true;
    wrap.castShadow = true;
    head.add(top, wrap);
    if (hijab) {
      // round the neck onto the shoulders
      const drape = new THREE.Mesh(cachedGeo("v2_hijabdrape", () => new THREE.CylinderGeometry(headR * 0.62, headR * 0.98, 0.12, 22, 1, true)), m);
      drape.position.y = -headR * 1.08;
      head.add(drape);
    } else {
      // down the back, clear of it
      const fall = new THREE.Mesh(cachedGeo("v2_veilfall", () => new THREE.CylinderGeometry(headR * 1.13, headR * 1.28, 0.34, 22, 1, true, Math.PI * 0.5, Math.PI)), m);
      fall.position.y = -0.11;
      fall.castShadow = true;
      head.add(fall);
    }
  }
  if (cfg.v2skirt) {
    // robe / dress: an A-line skirt from the hips (the coat above it is this rig's coat), ONE smooth surface that
    // a leg never passes through. It is reshaped every frame (updateMatrix — a pure function of the pose) by two
    // turns, one for its FRONT and one for its BACK: each folds at knee depth DK — above it the cloth turns over
    // the thigh by t, below it it hangs from that ring, turned by tl only as far as the shin needs, down to one
    // level hem — and each turn is the least that keeps both legs inside (bisection over points along the
    // thighs and shins). A vertex takes the front turn, the back turn or a blend by where it lies round the
    // body, so the flanks run smoothly from one to the other with no gap.
    const robe = cfg.v2skirt.robe;
    const len = robe ? 0.7 : 0.52;
    const r1 = robe ? 0.26 : 0.23;
    const m = toon(cfg.v2skirt.hex, { side: THREE.DoubleSide });
    const _q = new THREE.Quaternion();
    const _a = new THREE.Vector3();
    const _b = new THREE.Vector3();
    const pts = [];
    for (let i = 0; i < 16; i++) pts.push(new THREE.Vector3());
    const legPoints = () => {
      let n = 0;
      for (const [hip, knee] of [[hipL, kneeL], [hipR, kneeR]]) {
        _a.set(0, -0.44, 0).applyQuaternion(hip.quaternion);
        _q.multiplyQuaternions(hip.quaternion, knee.quaternion);
        _b.set(0, -0.44, 0).applyQuaternion(_q);
        for (let k = 1; k <= 4; k++) pts[n++].copy(hip.position).addScaledVector(_a, k / 4).y -= 0.02;
        for (let k = 1; k <= 4; k++) pts[n++].copy(hip.position).add(_a).addScaledVector(_b, k / 4).y -= 0.02;
      }
    };
    const DK = 0.42;
    const radAt = (d) => 0.15 + ((r1 - 0.15) * d) / len;
    const rad = (d) => 0.82 * radAt(d);
    // p (pivot frame) inside the half `sign` (1 front, −1 back) under turns t / tl?
    const inside = (p, sign, t, tl, lowerOnly) => {
      const th = -sign * t;
      let c = Math.cos(-th);
      let sn = Math.sin(-th);
      const y = p.y * c - p.z * sn;
      const z = p.y * sn + p.z * c;
      if (-y <= 0) return true;
      if (-y < DK) return lowerOnly || sign * z <= rad(-y) - 0.032;
      if (tl == null) return true;
      const cy = -DK * Math.cos(th);
      const cz = -DK * Math.sin(th);
      const tl2 = -sign * tl;
      c = Math.cos(-tl2);
      sn = Math.sin(-tl2);
      const uy = (p.y - cy) * c - (p.z - cz) * sn;
      const uz = (p.y - cy) * sn + (p.z - cz) * c;
      const depth = DK - uy;
      if (depth >= len) return true;
      return sign * uz <= rad(depth) - 0.032;
    };
    const search = (ok, max) => {
      if (ok(0)) return 0;
      let lo = 0;
      let hi = max;
      for (let i = 0; i < 12; i++) {
        const mid = (lo + hi) / 2;
        if (ok(mid)) hi = mid;
        else lo = mid;
      }
      return hi;
    };
    // where rest point (x, y, z) goes under turns th / tl2 (signed, about x): out → [y, z]
    const place = (y, z, th, tl2, out) => {
      const c1 = Math.cos(th);
      const s1 = Math.sin(th);
      const d = -y;
      if (d <= DK + 1e-6) {
        out[0] = y * c1 - z * s1;
        out[1] = y * s1 + z * c1;
        return;
      }
      const c2 = Math.cos(tl2);
      const s2 = Math.sin(tl2);
      const kz = z * (radAt(DK) / radAt(d)); // its point on the knee ring, the same way round the axis
      const dz = z - kz;
      const pY = -DK * c1 - kz * s1;
      const pZ = -DK * s1 + kz * c1;
      // strips reach down to ONE level hem in the lower turn's frame (a ring stood up by a raised thigh does
      // not leave a slanted hem)
      const proj = (pY + DK * c1) * -c2 + (pZ + DK * s1) * -s2;
      const lr = len - DK;
      const dy = (y + DK) * (Math.max(0.04, lr - proj) / lr);
      out[0] = pY + (dy * c2 - dz * s2);
      out[1] = pZ + (dy * s2 + dz * c2);
    };
    const geo = new THREE.CylinderGeometry(0.15, r1, len, 32, 20, true).translate(0, -len / 2, 0).scale(1, 1, 0.82);
    const rest = geo.attributes.position.array.slice();
    const pos = geo.attributes.position;
    // front share of each vertex by its direction round the axis (1 = front, 0 = back)
    const wF = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const x = rest[i * 3];
      const z = rest[i * 3 + 2];
      const c = z / Math.max(1e-6, Math.hypot(x, z / 0.82));
      const u = Math.min(1, Math.max(0, (c + 0.55) / 1.1));
      wF[i] = u * u * (3 - 2 * u);
    }
    const g = new THREE.Group();
    g.position.y = 0.02;
    const mesh = new THREE.Mesh(geo, m);
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    g.add(mesh);
    pelvis.add(g);
    let last = "";
    const pf = [0, 0];
    const pb = [0, 0];
    g.updateMatrix = function () {
      legPoints();
      const tF = search((v) => pts.every((p) => inside(p, 1, v, null, false)), 1.5);
      const lF = search((v) => pts.every((p) => inside(p, 1, tF, v, true)), 1.5);
      const tB = search((v) => pts.every((p) => inside(p, -1, v, null, false)), 1.4);
      const lB = search((v) => pts.every((p) => inside(p, -1, tB, v, true)), 1.4);
      const keyNow = `${tF.toFixed(4)}_${lF.toFixed(4)}_${tB.toFixed(4)}_${lB.toFixed(4)}`;
      if (keyNow !== last) {
        last = keyNow;
        const a = pos.array;
        for (let i = 0, v = 0; i < a.length; i += 3, v++) {
          const y = rest[i + 1];
          const z = rest[i + 2];
          place(y, z, -tF, -lF, pf);
          place(y, z, tB, lB, pb);
          const w = wF[v];
          a[i] = rest[i];
          a[i + 1] = pb[0] + (pf[0] - pb[0]) * w;
          a[i + 2] = pb[1] + (pf[1] - pb[1]) * w;
        }
        pos.needsUpdate = true;
        geo.computeVertexNormals();
      }
      this.matrix.compose(this.position, this.quaternion, this.scale);
      this.matrixWorldNeedsUpdate = true;
    };
  }

  // accessories of rig v3 casts (castForV2), in this rig's simple shapes; on the dead they are dulled
  const accMat = (hex, extra = {}) => toon(isZombie ? new THREE.Color(hex).multiplyScalar(0.7).getHex() : hex, extra);
  const front = cfg.vest ? 0.106 : cfg.coat ? 0.097 : 0.09; // in front of the torso (upper chest frame)
  const box = (key, w, h, d) => cachedGeo(key, () => new THREE.BoxGeometry(w, h, d));
  if (cfg.v2glasses) {
    // two rims and a bridge in front of the eyes of the face decal (eyes at phi 0.43π / 0.57π, theta 0.48π)
    const m = accMat(cfg.v2glasses);
    const rim = cachedGeo("v2_glassrim", () => new THREE.TorusGeometry(0.03, 0.0045, 6, 20));
    const r = headR * 1.07;
    const th = 0.48 * Math.PI;
    const g = new THREE.Group();
    for (const ph of [0.43 * Math.PI, 0.57 * Math.PI]) {
      const o = new THREE.Mesh(rim, m);
      o.position.set(-r * Math.cos(ph) * Math.sin(th), r * Math.cos(th), r * Math.sin(ph) * Math.sin(th));
      o.rotation.y = Math.PI / 2 - ph;
      g.add(o);
    }
    const bridge = new THREE.Mesh(box("v2_glassbridge", 0.03, 0.006, 0.006), m);
    bridge.position.set(0, r * Math.cos(th) + 0.006, r * 0.995);
    g.add(bridge);
    if (isZombie) g.rotation.z = 0.18; // knocked askew
    skullGroup.add(g);
  }
  if (cfg.v2pack) {
    const packM = accMat(cfg.v2pack.hex);
    const strapM = accMat(new THREE.Color(cfg.v2pack.hex).multiplyScalar(0.62).getHex());
    const kind = cfg.v2pack.kind;
    const back = -0.088;
    let pack;
    if (kind === "tank") {
      pack = new THREE.Mesh(cachedGeo("v2_packtank", () => new THREE.CylinderGeometry(0.075, 0.075, 0.3, 18)), packM);
      pack.position.set(0, 0.12, back - 0.075);
    } else if (kind === "tube") {
      pack = new THREE.Mesh(cachedGeo("v2_packtube", () => new THREE.CylinderGeometry(0.04, 0.04, 0.62, 14)), packM);
      pack.position.set(0, 0.12, back - 0.045);
      pack.rotation.z = 0.75;
    } else if (kind === "cube") {
      pack = new THREE.Mesh(box("v2_packcube", 0.27, 0.27, 0.22), packM);
      pack.position.set(0, 0.11, back - 0.11);
    } else {
      pack = new THREE.Mesh(box("v2_packbag", 0.2, 0.25, 0.09), packM);
      pack.position.set(0, 0.11, back - 0.045);
      const flap = new THREE.Mesh(box("v2_packflap", 0.205, 0.08, 0.095), strapM);
      flap.position.set(0, 0.2, back - 0.046);
      upperChest.add(flap);
    }
    pack.castShadow = true;
    upperChest.add(pack);
    if (kind !== "tube") {
      // two straps: down the front of the chest and over the top of each shoulder
      for (const sx of [-1, 1]) {
        const down = new THREE.Mesh(box("v2_strapfront", 0.03, 0.2, 0.008), strapM);
        down.position.set(sx * 0.065, 0.13, front);
        const over = new THREE.Mesh(box("v2_strapover", 0.03, 0.008, 0.2), strapM);
        over.position.set(sx * 0.065, 0.236, 0.0);
        upperChest.add(down, over);
      }
    } else {
      const sling = new THREE.Mesh(box("v2_sling", 0.026, 0.4, 0.008), strapM);
      sling.position.set(0, 0.12, front);
      sling.rotation.z = -0.75;
      upperChest.add(sling);
    }
  }
  // what hangs (scarf end, lanyard, stole strips, apron, towel): a group at its hinge that turns its "down"
  // toward the real down every frame — never into the body (opts.out: the side it may swing to: +z in front,
  // ±x at a hip) — and, for the apron, at least as far as the thighs push it (opts.push → least forward angle)
  const _hp = new THREE.Vector3();
  const _hs = new THREE.Vector3();
  const _hq = new THREE.Quaternion();
  const _hd = new THREE.Vector3();
  const _down = new THREE.Vector3(0, -1, 0);
  const hang = (parent, hinge, parts, opts = {}) => {
    const g = new THREE.Group();
    g.position.copy(hinge);
    for (const part of parts) g.add(part);
    parent.add(g);
    g.updateMatrix = function () {
      parent.matrixWorld.decompose(_hp, _hq, _hs);
      _hd.copy(_down).applyQuaternion(_hq.invert()); // the real down, in the parent's frame
      if (opts.out === "front") {
        _hd.z = Math.max(_hd.z, 0);
        _hd.x *= 0.5;
      } else if (opts.out === "left") _hd.x = Math.max(_hd.x, 0);
      else if (opts.out === "right") _hd.x = Math.min(_hd.x, 0);
      if (opts.push) {
        const least = opts.push();
        if (Math.atan2(_hd.z, -_hd.y) < least) _hd.set(_hd.x, -Math.cos(least), Math.sin(least));
      }
      if (_hd.lengthSq() < 1e-8) _hd.copy(_down);
      this.quaternion.setFromUnitVectors(_down, _hd.normalize());
      this.matrix.compose(this.position, this.quaternion, this.scale);
      this.matrixWorldNeedsUpdate = true;
    };
    return g;
  };
  if (cfg.v2scarf) {
    const m = accMat(cfg.v2scarf);
    const ring = new THREE.Mesh(cachedGeo("v2_scarfring", () => new THREE.TorusGeometry(0.068, 0.026, 8, 22)), m);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.262, 0.005);
    ring.castShadow = true;
    upperChest.add(ring);
    const end = new THREE.Mesh(box("v2_scarfend", 0.05, 0.17, 0.016), m);
    end.position.set(0, -0.085, 0);
    end.castShadow = true;
    hang(upperChest, new THREE.Vector3(0.04, 0.255, front + 0.006), [end], { out: "front" });
  }
  if (cfg.v2lanyard) {
    const m = accMat(cfg.v2lanyard.hex);
    const parts = [];
    for (const sx of [-1, 1]) {
      const cord = new THREE.Mesh(cachedGeo("v2_cord", () => new THREE.CylinderGeometry(0.004, 0.004, 0.17, 6)), m);
      cord.position.set(sx * 0.026, -0.08, 0.002);
      cord.rotation.z = sx * 0.3;
      parts.push(cord);
    }
    const badge = new THREE.Mesh(box("v2_badge", 0.05, 0.068, 0.006), accMat(cfg.v2lanyard.badge));
    badge.position.set(0, -0.195, 0.004);
    parts.push(badge);
    hang(upperChest, new THREE.Vector3(0, 0.27, front), parts, { out: "front" });
  }
  if (cfg.v2apron) {
    const m = accMat(cfg.v2apron, { side: THREE.DoubleSide });
    const bib = new THREE.Mesh(box("v2_apronbib", 0.15, 0.15, 0.008), m);
    bib.position.set(0, 0.13, front + 0.004);
    upperChest.add(bib);
    const skirt = new THREE.Mesh(box("v2_apronskirt", 0.25, 0.42, 0.008), m);
    skirt.position.set(0, -0.21, 0);
    skirt.castShadow = true;
    // the thighs push it out: the least forward angle that keeps each thigh / shin point behind the panel
    const hz = front + 0.012;
    const top = 0.06;
    const _a = new THREE.Vector3();
    const _b = new THREE.Vector3();
    const _q = new THREE.Quaternion();
    const push = () => {
      let least = 0;
      for (const [hip, knee] of [[hipL, kneeL], [hipR, kneeR]]) {
        _a.set(0, -0.44, 0).applyQuaternion(hip.quaternion);
        _q.multiplyQuaternions(hip.quaternion, knee.quaternion);
        _b.set(0, -0.44, 0).applyQuaternion(_q);
        for (let k = 1; k <= 6; k++) {
          const p = k <= 4 ? _hp.copy(hip.position).addScaledVector(_a, k / 4) : _hp.copy(hip.position).add(_a).addScaledVector(_b, (k - 4) / 4);
          const below = top - p.y;
          if (below <= 0.01 || Math.hypot(below, p.z - hz) > 0.42) continue;
          least = Math.max(least, Math.atan2(p.z + 0.04 - hz, below));
        }
      }
      return Math.min(1.45, least);
    };
    hang(pelvis, new THREE.Vector3(0, top, hz), [skirt], { out: "front", push });
  }
  if (cfg.v2towel) {
    const t = new THREE.Mesh(box("v2_towel", 0.085, 0.22, 0.012), accMat(cfg.v2towel));
    t.position.set(0, -0.11, 0);
    t.rotation.y = -0.9;
    t.castShadow = true;
    hang(pelvis, new THREE.Vector3(-0.14, 0.03, 0.04), [t], { out: "right" });
  }
  if (cfg.v2stole) {
    const m = accMat(cfg.v2stole);
    const band = new THREE.Mesh(cachedGeo("v2_stoleband", () => new THREE.TorusGeometry(0.075, 0.012, 6, 22, Math.PI)), m);
    band.rotation.x = Math.PI / 2;
    band.rotation.z = Math.PI;
    band.position.set(0, 0.258, 0.005);
    upperChest.add(band);
    for (const sx of [-1, 1]) {
      const strip = new THREE.Mesh(box("v2_stolestrip", 0.045, 0.4, 0.008), m);
      strip.position.set(0, -0.18, 0);
      strip.castShadow = true;
      hang(upperChest, new THREE.Vector3(sx * 0.06, 0.24, front + 0.006), [strip], { out: "front" });
    }
  }

  if (cfg.beard) {
    const bMat = toon(cfg.beardColor || "#221c18");
    const jawBeard = new THREE.Mesh(
      cachedGeo("jaw_beard", () => new THREE.SphereGeometry(headR * 1.06, 16, 10, -0.95, 1.9, Math.PI * 0.56, Math.PI * 0.42)),
      bMat
    );
    head.add(jawBeard);
  }

  // Curved Riot Shield on handL
  let shieldGroup = null;
  if (cfg.shield) {
    shieldGroup = makeCurvedShield(shared, inkMat, toon);
    shieldGroup.position.set(0.16, -0.04, 0.08);
    shieldGroup.rotation.set(1.42, -0.25, 0.18);
    handL.add(shieldGroup);
  }

  // Sculpted Pistol & contoured Holster on pelvis
  let pistolGroup = null;
  let pistolSlide = null;
  let muzzleNode = null;
  let holsterAnchor = null;
  if (cfg.pistol) {
    holsterAnchor = new THREE.Group();
    holsterAnchor.position.set(-0.155, -0.02, 0.03);
    pelvis.add(holsterAnchor);

    const pouchGeo = cachedGeo("holster_pouch_v2", () => {
      const s = new THREE.Shape();
      s.moveTo(-0.036, 0.065);
      s.lineTo(0.038, 0.065);
      s.lineTo(0.028, -0.085);
      s.quadraticCurveTo(0, -0.098, -0.022, -0.085);
      s.closePath();
      const ext = new THREE.ExtrudeGeometry(s, {
        depth: 0.044,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.006,
        bevelSegments: 2,
      });
      ext.translate(0, 0, -0.022);
      ext.rotateY(Math.PI / 2);
      return ext;
    });
    const pouch = new THREE.Mesh(pouchGeo, toon(0x14171a));
    pouch.position.set(0, -0.05, 0);
    pouch.castShadow = true;
    holsterAnchor.add(pouch);

    const builtPistol = makePistolParts(toon);
    pistolGroup = builtPistol.pistolGroup;
    pistolSlide = builtPistol.pistolSlide;
    muzzleNode = builtPistol.muzzleNode;

    pistolGroup.rotation.x = Math.PI / 2;
    pistolGroup.position.set(0, -0.03, 0.02);
    handR.add(pistolGroup);
  }

  if (cfg.cuffs || cfg.zipTie) {
    const tieMat = new THREE.MeshBasicMaterial({ color: cfg.zipTie ? 0xf2f0e8 : 0xaab4bc });
    const link = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), tieMat);
    link.rotation.z = Math.PI / 2;
    link.position.set(-0.12, -0.02, 0.02);
    handL.add(link);
  }

  if (cfg.keys) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 12), toon(0xd4b656));
    ring.position.set(-0.14, 0.02, 0.08);
    pelvis.add(ring);
  }

  return {
    root,
    shadow,
    pelvis,
    lowerSpine,
    upperChest,
    torso: upperChest,
    chestAnchor,
    neck,
    head,
    faceMat,
    isZombie,
    shoulderL,
    elbowL,
    handL,
    shoulderR,
    elbowR,
    handR,
    hipL,
    kneeL,
    ankleL,
    hipR,
    kneeR,
    ankleR,
    shieldGroup,
    pistolGroup,
    pistolSlide,
    holsterAnchor,
    muzzleNode,
    setExpr(expr) {
      const tex = getFaceTexture(expr, isZombie);
      if (faceMat.map !== tex) {
        faceMat.map = tex;
        faceMat.needsUpdate = true;
      }
    },
  };
}

export function setPistolHolstered(fig, holstered) {
  if (!fig.pistolGroup || !fig.holsterAnchor) return;
  if (holstered) {
    if (fig.pistolGroup.parent !== fig.holsterAnchor) fig.holsterAnchor.add(fig.pistolGroup);
    fig.pistolGroup.position.set(0, -0.01, 0.03);
    fig.pistolGroup.rotation.set(Math.PI * 0.58, 0, 0);
  } else {
    if (fig.pistolGroup.parent !== fig.handR) fig.handR.add(fig.pistolGroup);
    if (fig.pistolGrip) fig.pistolGroup.position.set(fig.pistolGrip[0], fig.pistolGrip[1], fig.pistolGrip[2]); // rig v3 D: seated in the trigger hand
    else fig.pistolGroup.position.set(0, -0.03, 0.02);
    fig.pistolGroup.rotation.set(Math.PI / 2, 0, 0);
  }
}

export function setPistolSlideKick(fig, kick01) {
  if (!fig.pistolSlide) return;
  fig.pistolSlide.position.z = 0.08 - THREE.MathUtils.clamp(kick01, 0, 1) * 0.045;
}

export function neutralPoseState() {
  return {
    pelvisPos: [0, 0.88, 0],
    pelvisRot: [0, 0, 0],
    lowSpineRot: [0, 0, 0],
    upChestRot: [0, 0, 0],
    headRot: [0, 0, 0],
    shL: [0, 0, 0],
    elL: 0,
    shR: [0, 0, 0],
    elR: 0,
    hipL: [0, 0, 0],
    kneeL: 0,
    ankleL: 0,
    hipR: [0, 0, 0],
    kneeR: 0,
    ankleR: 0,
    shieldPos: [0.16, -0.04, 0.08],
    shieldRot: [1.42, -0.25, 0.18],
    shadowVisible: true,
    shadowScale: 1.0,
  };
}

function lerp3(a, b, k) {
  return [
    THREE.MathUtils.lerp(a[0], b[0], k),
    THREE.MathUtils.lerp(a[1], b[1], k),
    THREE.MathUtils.lerp(a[2], b[2], k),
  ];
}

export function blendPoseStates(a, b, alpha) {
  const k = THREE.MathUtils.clamp(alpha, 0, 1);
  if (k <= 0) return a;
  if (k >= 1) return b;
  return {
    pelvisPos: lerp3(a.pelvisPos, b.pelvisPos, k),
    pelvisRot: lerp3(a.pelvisRot, b.pelvisRot, k),
    lowSpineRot: lerp3(a.lowSpineRot, b.lowSpineRot, k),
    upChestRot: lerp3(a.upChestRot, b.upChestRot, k),
    headRot: lerp3(a.headRot, b.headRot, k),
    shL: lerp3(a.shL, b.shL, k),
    elL: THREE.MathUtils.lerp(a.elL, b.elL, k),
    shR: lerp3(a.shR, b.shR, k),
    elR: THREE.MathUtils.lerp(a.elR, b.elR, k),
    hipL: lerp3(a.hipL, b.hipL, k),
    kneeL: THREE.MathUtils.lerp(a.kneeL, b.kneeL, k),
    ankleL: THREE.MathUtils.lerp(a.ankleL, b.ankleL, k),
    hipR: lerp3(a.hipR, b.hipR, k),
    kneeR: THREE.MathUtils.lerp(a.kneeR, b.kneeR, k),
    ankleR: THREE.MathUtils.lerp(a.ankleR, b.ankleR, k),
    shieldPos: lerp3(a.shieldPos, b.shieldPos, k),
    shieldRot: lerp3(a.shieldRot, b.shieldRot, k),
    shadowVisible: k < 0.5 ? a.shadowVisible : b.shadowVisible,
    shadowScale: THREE.MathUtils.lerp(a.shadowScale, b.shadowScale, k),
  };
}

export function applyPoseState(fig, s) {
  fig.pelvis.position.set(s.pelvisPos[0], s.pelvisPos[1], s.pelvisPos[2]);
  fig.pelvis.rotation.set(s.pelvisRot[0], s.pelvisRot[1], s.pelvisRot[2]);
  fig.lowerSpine.rotation.set(s.lowSpineRot[0], s.lowSpineRot[1], s.lowSpineRot[2]);
  fig.upperChest.rotation.set(s.upChestRot[0], s.upChestRot[1], s.upChestRot[2]);
  fig.neck.rotation.set(0, 0, 0);
  fig.head.rotation.set(s.headRot[0], s.headRot[1], s.headRot[2]);

  fig.shoulderL.rotation.set(s.shL[0], s.shL[1], s.shL[2]);
  fig.elbowL.rotation.set(s.elL, 0, 0);
  fig.shoulderR.rotation.set(s.shR[0], s.shR[1], s.shR[2]);
  fig.elbowR.rotation.set(s.elR, 0, 0);

  fig.hipL.rotation.set(s.hipL[0], s.hipL[1], s.hipL[2]);
  fig.kneeL.rotation.set(s.kneeL, 0, 0);
  fig.ankleL.rotation.set(s.ankleL, 0, 0);

  fig.hipR.rotation.set(s.hipR[0], s.hipR[1], s.hipR[2]);
  fig.kneeR.rotation.set(s.kneeR, 0, 0);
  fig.ankleR.rotation.set(s.ankleR, 0, 0);

  fig.shadow.visible = s.shadowVisible;
  fig.shadow.scale.set(s.shadowScale, s.shadowScale, 1);

  if (fig.shieldGroup) {
    fig.shieldGroup.position.set(s.shieldPos[0], s.shieldPos[1], s.shieldPos[2]);
    fig.shieldGroup.rotation.set(s.shieldRot[0], s.shieldRot[1], s.shieldRot[2]);
  }
}

const _tmpV = new THREE.Vector3();
export function getBodyPointWorld(fig, pointName, out = new THREE.Vector3()) {
  fig.root.updateMatrixWorld(true);
  if (pointName === "head") return fig.head.getWorldPosition(out);
  if (pointName === "chest") return fig.chestAnchor.getWorldPosition(out);
  if (pointName === "shoulderL") return fig.shoulderL.getWorldPosition(out);
  if (pointName === "shoulderR") return fig.shoulderR.getWorldPosition(out);
  if (pointName === "wristL") return fig.handL.getWorldPosition(out);
  if (pointName === "wristR") return fig.handR.getWorldPosition(out);
  if (pointName === "forearmL") {
    fig.elbowL.getWorldPosition(_tmpV);
    fig.handL.getWorldPosition(out);
    return out.lerp(_tmpV, 0.45);
  }
  if (pointName === "hipL") return fig.hipL.getWorldPosition(out);
  if (pointName === "hipR") return fig.hipR.getWorldPosition(out);
  if (pointName === "kneeL") return fig.kneeL.getWorldPosition(out);
  if (pointName === "kneeR") return fig.kneeR.getWorldPosition(out);
  return fig.root.getWorldPosition(out);
}

const _ikBasis = new THREE.Matrix4();
const _ikTargetLocal = new THREE.Vector3();
const _ikShoulderWorld = new THREE.Vector3();
const _ikSurfaceTarget = new THREE.Vector3();
const _ikPoleLocal = new THREE.Vector3();
const _ikDir = new THREE.Vector3();
const _ikPerp = new THREE.Vector3();
const _ikUArm = new THREE.Vector3();
const _ikZAxis = new THREE.Vector3();
const _ikYAxis = new THREE.Vector3();
const _ikXAxis = new THREE.Vector3();
const _ikGoalQuat = new THREE.Quaternion();
const _ikPrevQuat = new THREE.Quaternion();

/**
 * Surface-Offset Analytic 3D 2-Bone Arm IK:
 * Offsets target outward toward the reaching shoulder by surfaceOffset so hands grip outer clothing cleanly.
 */
export function solveArmIK(fig, side, targetWorldPos, poleHintWorld = null, weight = 1.0, surfaceOffset = 0.08) {
  if (weight <= 0.001) return;
  const w = THREE.MathUtils.clamp(weight, 0, 1);
  fig.root.updateMatrixWorld(true);

  const isLeft = side === "L";
  const shoulder = isLeft ? fig.shoulderL : fig.shoulderR;
  const elbow = isLeft ? fig.elbowL : fig.elbowR;

  _ikPrevQuat.copy(shoulder.quaternion);
  const prevElbowX = elbow.rotation.x;

  shoulder.getWorldPosition(_ikShoulderWorld);
  _ikSurfaceTarget.copy(targetWorldPos);
  if (surfaceOffset > 0) {
    const away = _ikShoulderWorld.sub(_ikSurfaceTarget);
    if (away.length() > surfaceOffset + 0.04) {
      away.normalize().multiplyScalar(surfaceOffset);
      _ikSurfaceTarget.add(away);
    }
  }

  _ikTargetLocal.copy(_ikSurfaceTarget);
  fig.upperChest.worldToLocal(_ikTargetLocal);
  const vec = _ikTargetLocal.sub(shoulder.position);

  const maxReach = L1_ARM + L2_ARM - 0.004;
  const d = THREE.MathUtils.clamp(vec.length(), 0.08, maxReach);
  if (vec.lengthSq() < 1e-6) vec.set(0, -1, 0);
  _ikDir.copy(vec).normalize();

  if (poleHintWorld) {
    _ikPoleLocal.copy(poleHintWorld);
    fig.upperChest.worldToLocal(_ikPoleLocal);
    _ikPoleLocal.sub(shoulder.position);
  } else {
    _ikPoleLocal.set(isLeft ? 0.65 : -0.65, -0.35, -0.65);
  }

  _ikPerp.copy(_ikPoleLocal).addScaledVector(_ikDir, -_ikPoleLocal.dot(_ikDir));
  if (_ikPerp.lengthSq() < 1e-5) {
    _ikPerp.set(isLeft ? 1 : -1, -0.4, -0.5).addScaledVector(_ikDir, -_ikDir.x * (isLeft ? 1 : -1));
  }
  _ikPerp.normalize();

  const cosAlpha = THREE.MathUtils.clamp(
    (L1_ARM * L1_ARM + d * d - L2_ARM * L2_ARM) / (2 * L1_ARM * d),
    -1,
    1
  );
  const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));

  _ikUArm.copy(_ikDir).multiplyScalar(cosAlpha).addScaledVector(_ikPerp, sinAlpha).normalize();

  _ikZAxis.copy(_ikDir).addScaledVector(_ikUArm, -_ikDir.dot(_ikUArm));
  if (_ikZAxis.lengthSq() < 1e-6) _ikZAxis.copy(_ikPerp).negate();
  _ikZAxis.normalize();

  _ikYAxis.copy(_ikUArm).negate();
  _ikXAxis.crossVectors(_ikYAxis, _ikZAxis).normalize();
  _ikZAxis.crossVectors(_ikXAxis, _ikYAxis).normalize();

  _ikBasis.makeBasis(_ikXAxis, _ikYAxis, _ikZAxis);
  _ikGoalQuat.setFromRotationMatrix(_ikBasis);

  const cosInterior = THREE.MathUtils.clamp(
    (L1_ARM * L1_ARM + L2_ARM * L2_ARM - d * d) / (2 * L1_ARM * L2_ARM),
    -1,
    1
  );
  const goalElbowX = -(Math.PI - Math.acos(cosInterior));

  if (w >= 0.999) {
    shoulder.quaternion.copy(_ikGoalQuat);
    elbow.rotation.set(goalElbowX, 0, 0);
  } else {
    shoulder.quaternion.copy(_ikPrevQuat).slerp(_ikGoalQuat, w);
    elbow.rotation.set(THREE.MathUtils.lerp(prevElbowX, goalElbowX, w), 0, 0);
  }
}

const _headTarget = new THREE.Vector3();
export function lookHeadAt(fig, targetWorldPos, weight = 0.75) {
  fig.root.updateMatrixWorld(true);
  _headTarget.copy(targetWorldPos);
  fig.neck.worldToLocal(_headTarget);
  const dx = _headTarget.x;
  const dy = _headTarget.y - 0.22;
  const dz = _headTarget.z;
  const horiz = Math.max(0.25, Math.hypot(dx, dz));
  const yaw = THREE.MathUtils.clamp(Math.atan2(dx, dz), -0.85, 0.85) * weight;
  const pitch = THREE.MathUtils.clamp(-Math.atan2(dy, horiz), -0.42, 0.42) * weight;
  fig.head.rotation.y = yaw;
  fig.head.rotation.x = pitch;
}
