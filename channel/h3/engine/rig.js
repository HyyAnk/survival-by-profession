import * as THREE from "../vendor/three.module.js";
import { makeScorchShieldTexture } from "./materials.js";

const GEO_CACHE = new Map();
const L1_ARM = 0.28;
const L2_ARM = 0.26;
const L1_SPINE = 0.26;

function cachedGeo(key, factory) {
  if (!GEO_CACHE.has(key)) GEO_CACHE.set(key, factory());
  return GEO_CACHE.get(key);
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
 * The gear a figure carries (rig3 createFigure3 hangs it on its own joints): a curved riot shield (for handL), a pistol
 * (for handR) and its holster (for the pelvis), with the slide and muzzle nodes. The figure of this file (rig v2) was
 * removed 2026-12-10 (owner: rig3 D is the only H3 figure); its poses, IK and look-at below work on every rig3 figure.
 */
export function createGear(cfg, shared) {
  const grad = shared.toonGrad, inkMat = shared.inkMat;
  const toon = (hex, extra = {}) => new THREE.MeshToonMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.14, gradientMap: grad, ...extra });
  const out = { shieldGroup: null, pistolGroup: null, pistolSlide: null, muzzleNode: null, holsterAnchor: null };
  if (cfg.shield) {
    const g = makeCurvedShield(shared, inkMat, toon);
    g.position.set(0.16, -0.04, 0.08);
    g.rotation.set(1.42, -0.25, 0.18);
    out.shieldGroup = g;
  }
  if (cfg.pistol) {
    const holsterAnchor = new THREE.Group();
    holsterAnchor.position.set(-0.155, -0.02, 0.03);
    const pouchGeo = cachedGeo("holster_pouch_v2", () => {
      const sh = new THREE.Shape();
      sh.moveTo(-0.036, 0.065);
      sh.lineTo(0.038, 0.065);
      sh.lineTo(0.028, -0.085);
      sh.quadraticCurveTo(0, -0.098, -0.022, -0.085);
      sh.closePath();
      const ext = new THREE.ExtrudeGeometry(sh, { depth: 0.044, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2 });
      ext.translate(0, 0, -0.022);
      ext.rotateY(Math.PI / 2);
      return ext;
    });
    const pouch = new THREE.Mesh(pouchGeo, toon(0x14171a));
    pouch.position.set(0, -0.05, 0);
    pouch.castShadow = true;
    holsterAnchor.add(pouch);
    const built = makePistolParts(toon);
    built.pistolGroup.rotation.x = Math.PI / 2;
    built.pistolGroup.position.set(0, -0.03, 0.02);
    Object.assign(out, built, { holsterAnchor });
  }
  return out;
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
  fig.ankleL.rotation.set(s.ankleL, 0, s.ankleRollL ?? 0);

  fig.hipR.rotation.set(s.hipR[0], s.hipR[1], s.hipR[2]);
  fig.kneeR.rotation.set(s.kneeR, 0, 0);
  fig.ankleR.rotation.set(s.ankleR, 0, s.ankleRollR ?? 0);

  // rig3 contact shadow (contact-shadow.js): shaped by the pose itself; a state may still switch it off
  if (fig.shadow && s.shadowVisible != null) fig.shadow.visible = s.shadowVisible;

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
