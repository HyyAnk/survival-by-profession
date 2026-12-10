import * as THREE from "../vendor/three.module.js";
import { neutralPoseState } from "./rig.js";

export const clamp = THREE.MathUtils.clamp;
export const lerp = THREE.MathUtils.lerp;

export function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(x) {
  const t = clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

export function easeInCubic(x) {
  const t = clamp(x, 0, 1);
  return t * t * t;
}

export function easeOutBack(x) {
  const t = clamp(x, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export function springDecay(dt, freq = 18, damp = 10) {
  if (dt < 0 || dt > 0.45) return 0;
  return Math.exp(-dt * damp) * Math.cos(dt * freq);
}

export function evalEyeBlink(t, seed = 0) {
  const period = 3.35 + (seed % 5) * 0.27;
  const phase = (t + seed * 1.13) % period;
  return phase > period - 0.12;
}

export function evalZombieChomp(t, speed = 7.5, seed = 0) {
  return Math.sin(t * speed + seed) > -0.15 ? "bite_open" : "bite_snap";
}

export function evalTacticalWalk(distMeters, t, { shieldRaise = 0.2, lookYaw = 0, speedMix = 1 } = {}) {
  const s = neutralPoseState();
  const cycle = (distMeters / 0.78) * Math.PI * 2;
  const sinC = Math.sin(cycle);
  const cosC = Math.cos(cycle);
  const amp = clamp(speedMix, 0, 1);

  const breath = Math.sin(t * 2.4) * 0.015;
  s.pelvisPos = [sinC * 0.024 * amp, 0.855 + Math.abs(cosC) * 0.028 * amp, 0];
  s.pelvisRot = [0.04, sinC * 0.04 * amp, sinC * 0.042 * amp];

  s.lowSpineRot = [0.06, -sinC * 0.05 * amp, -sinC * 0.02 * amp];
  s.upChestRot = [0.05 + breath, -sinC * 0.07 * amp, -sinC * 0.025 * amp];
  s.headRot = [-0.04, sinC * 0.06 * amp + lookYaw, 0];

  const stride = sinC * 0.46 * amp;
  s.hipL = [stride - 0.04, 0, 0.03];
  s.kneeL = (Math.max(0, -sinC) * 0.68 + 0.08) * amp + 0.08 * (1 - amp);
  s.ankleL = (-sinC * 0.22 + (cosC > 0 ? -0.12 : 0.16)) * amp;

  s.hipR = [-stride - 0.04, 0, -0.03];
  s.kneeR = (Math.max(0, sinC) * 0.68 + 0.08) * amp + 0.08 * (1 - amp);
  s.ankleR = (sinC * 0.22 + (cosC < 0 ? -0.12 : 0.16)) * amp;

  const shT = lerp(-0.70, -0.92, shieldRaise);
  const elT = lerp(-0.78, -0.66, shieldRaise);
  s.shL = [shT, 0.24, 0.18];
  s.elL = elT;
  s.shieldPos = [0.17, -0.03, 0.09];
  s.shieldRot = [1.44, -0.26, 0.20];

  s.shR = [-0.95 - sinC * 0.04 * amp, 0.04, -0.05];
  s.elR = -0.34;
  return s;
}

export function evalPistolDraw(drawK, walkState) {
  const s = { ...walkState, shR: [...walkState.shR], upChestRot: [...walkState.upChestRot] };
  const k = clamp(drawK, 0, 1);

  if (k < 0.38) {
    const u = smoothstep(0, 0.38, k);
    s.shR = [lerp(-0.10, 0.28, u), lerp(0, -0.16, u), lerp(-0.08, -0.20, u)];
    s.elR = lerp(-0.26, -0.78, u);
    s.upChestRot[1] -= u * 0.14;
  } else if (k < 0.70) {
    const u = smoothstep(0.38, 0.70, k);
    s.shR = [lerp(0.28, -0.32, u), lerp(-0.16, 0.06, u), lerp(-0.20, -0.14, u)];
    s.elR = lerp(-0.78, -0.96, u);
    s.upChestRot[1] -= (1 - u) * 0.14;
  } else {
    const u = easeOutBack((k - 0.70) / 0.30);
    s.shR = [lerp(-0.32, -0.96, u), lerp(0.06, 0.04, u), lerp(-0.14, -0.05, u)];
    s.elR = lerp(-0.96, -0.34, u);
  }
  return s;
}

export function evalTacticalAim(t, { pitch = 0, torsoYaw = 0, recoil = 0, walkDist = 0, walkSpeed = 0 } = {}) {
  const base = walkSpeed > 0.02
    ? evalTacticalWalk(walkDist, t, { shieldRaise: 0.45, speedMix: clamp(walkSpeed / 1.1, 0, 1) })
    : neutralPoseState();

  const rec = clamp(recoil, 0, 1);
  const breath = Math.sin(t * 2.3) * 0.012;

  if (walkSpeed <= 0.02) {
    base.pelvisPos = [0, 0.855, 0];
    base.pelvisRot = [0.05, 0, 0];
    base.hipL = [-0.20, 0, 0.06];
    base.kneeL = 0.26;
    base.ankleL = -0.08;
    base.hipR = [0.22, 0, -0.06];
    base.kneeR = 0.22;
    base.ankleR = -0.12;
  }

  base.lowSpineRot = [0.06 - rec * 0.025, torsoYaw * 0.35, 0];
  base.upChestRot = [0.06 + breath - rec * 0.035, torsoYaw * 0.65, 0];
  base.headRot = [-0.04, 0, 0];

  base.shL = [-0.84, 0.34, 0.22];
  base.elL = -0.68;
  base.shieldPos = [0.18, -0.04, 0.08];
  base.shieldRot = [1.46, -0.32, 0.22];

  base.shR = [-Math.PI / 2 + pitch - rec * 0.11, 0, 0];
  base.elR = -0.05 - rec * 0.07;
  return base;
}

export function evalZombieSprint(distMeters, t, seed = 0) {
  const s = neutralPoseState();
  const cycle = (distMeters / 0.96) * Math.PI * 2 + seed;
  const sinC = Math.sin(cycle);
  const cosC = Math.cos(cycle);

  s.pelvisPos = [sinC * 0.035, 0.78 + Math.abs(cosC) * 0.055, 0];
  s.pelvisRot = [0.16, sinC * 0.08, sinC * 0.06];
  s.lowSpineRot = [0.22, -sinC * 0.12, 0];
  s.upChestRot = [0.18, -sinC * 0.14, cosC * 0.06];
  s.headRot = [-0.34 + Math.sin(t * 13 + seed) * 0.06, Math.cos(t * 9 + seed) * 0.12, 0];

  s.hipL = [sinC * 0.78 - 0.15, 0, 0.06];
  s.kneeL = Math.max(0.12, -sinC * 0.95) + 0.15;
  s.ankleL = -sinC * 0.25;

  s.hipR = [-sinC * 0.78 - 0.15, 0, -0.06];
  s.kneeR = Math.max(0.12, sinC * 0.95) + 0.15;
  s.ankleR = sinC * 0.25;

  s.shL = [-1.45 + sinC * 0.34, 0.12, 0.18];
  s.elL = -0.35 + cosC * 0.14;
  s.shR = [-1.45 - sinC * 0.34, -0.12, -0.18];
  s.elR = -0.35 - cosC * 0.14;
  return s;
}

export function evalStaggerBack(k, t) {
  const s = neutralPoseState();
  const jolt = Math.sin(t * 9.5) * 0.05;
  const step = Math.sin(clamp(k, 0, 1) * Math.PI * 2);
  s.pelvisPos = [0, 0.81 + Math.abs(step) * 0.03, 0];
  s.pelvisRot = [-0.08, 0.08, step * 0.05];
  s.lowSpineRot = [-0.12 + jolt * 0.5, 0.12, 0];
  s.upChestRot = [-0.14 + jolt, 0.10, -0.06];
  s.headRot = [-0.22, -0.15, 0.08];

  s.hipL = [-0.26 + step * 0.24, 0, 0.08];
  s.kneeL = 0.36;
  s.ankleL = -0.10;
  s.hipR = [0.24 - step * 0.24, 0, -0.08];
  s.kneeR = 0.28;
  s.ankleR = -0.08;

  s.shL = [-0.96, 0.38, 0.18];
  s.elL = -1.08;
  s.shR = [-0.88, -0.52, -0.16];
  s.elR = -1.16;
  return s;
}

/**
 * Supine thrash on top of a surface (booking desk): legs flexed UPWARD so shins/feet stay strictly ON/ABOVE desk!
 */
export function evalDeskThrash(t, { biteK = 0, surfaceY = 1.13 } = {}) {
  const s = neutralPoseState();
  const thrash = Math.sin(t * 9.8);
  const secondary = Math.cos(t * 13.4);
  const surge = clamp(biteK, 0, 1);

  s.pelvisPos = [0, surfaceY + surge * 0.04, 0];
  s.pelvisRot = [-Math.PI / 2 + 0.04 + thrash * 0.04, 0, 0.18 + secondary * 0.05];
  s.lowSpineRot = [0.18 + surge * 0.28 + thrash * 0.10, secondary * 0.12, 0];
  s.upChestRot = [0.24 + surge * 0.34 + thrash * 0.14, thrash * 0.16, 0];
  s.headRot = [0.18 + secondary * 0.20, thrash * 0.26, 0];

  s.shL = [-1.42 + thrash * 0.28, 0.14, 0.08];
  s.elL = -0.52 + secondary * 0.15;
  s.shR = [-1.42 - thrash * 0.28, -0.14, -0.08];
  s.elR = -0.52 - secondary * 0.15;

  // Knees flexed upward above tabletop so boots rest ON desk without ever piercing the wood
  s.hipL = [-0.72 + thrash * 0.16, 0, 0.10];
  s.kneeL = 0.98 + secondary * 0.12;
  s.ankleL = 0.20;
  s.hipR = [-0.58 - thrash * 0.16, 0, -0.10];
  s.kneeR = 0.84 - secondary * 0.12;
  s.ankleR = 0.20;
  s.shadowVisible = false;
  return s;
}

export function evalWrestleHeave(t, phaseOffset = 0, { flinchK = 0, frozen = false } = {}) {
  const s = neutralPoseState();
  const ph = t * 6.8 + phaseOffset;
  const heave = frozen ? Math.sin(t * 2.0 + phaseOffset) * 0.015 : Math.sin(ph);
  const shift = frozen ? 0 : Math.cos(ph * 0.5) * 0.03;

  s.pelvisPos = [shift, 0.79 + heave * 0.022, 0];
  s.pelvisRot = [0.10, heave * 0.04, shift * 0.5];
  s.lowSpineRot = [0.26 + heave * 0.04, 0, 0];
  s.upChestRot = [0.22 + heave * 0.05 - flinchK * 0.14, flinchK * 0.25, 0];
  s.headRot = [-0.10 - flinchK * 0.15, flinchK * 0.45, 0];

  s.hipL = [-0.36 + shift, 0, 0.12];
  s.kneeL = 0.50;
  s.ankleL = -0.14;
  s.hipR = [0.28 - shift, 0, -0.12];
  s.kneeR = 0.34;
  s.ankleR = -0.12;

  s.shL = [-1.22 + heave * 0.08, 0.10, 0.08];
  s.elL = -0.32;
  s.shR = [-1.24 - heave * 0.08, -0.10, -0.08];
  s.elR = -0.32;
  return s;
}

export function evalConstableTakedown(t, { fallStart = 21.3, hitFloorT = 22.46, settledT = 49.0 } = {}) {
  if (t < fallStart) {
    const s = evalWrestleHeave(t, 1.4, {});
    s.upChestRot[0] = -0.05 + Math.sin(t * 8.0) * 0.08;
    s.headRot = [-0.15, Math.sin(t * 6.5) * 0.2, 0];
    return s;
  }

  if (t < hitFloorT) {
    const k = easeInCubic((t - fallStart) / (hitFloorT - fallStart));
    const s = neutralPoseState();
    s.pelvisPos = [0, lerp(0.80, 0.16, k), 0];
    s.pelvisRot = [lerp(0.05, -1.16, k), 0, Math.sin(t * 10) * 0.08];
    s.lowSpineRot = [lerp(0.15, 0.24, k), 0, 0];
    s.upChestRot = [lerp(-0.10, 0.20, k), 0, 0];
    s.headRot = [0.25, Math.sin(t * 9) * 0.15, 0];
    s.hipL = [-0.55 * k - 0.2, 0, 0.14];
    s.kneeL = 0.72;
    s.hipR = [-0.30 * k + 0.1, 0, -0.14];
    s.kneeR = 0.85;
    s.shL = [-1.25, 0.25, 0.38];
    s.elL = -0.45;
    s.shR = [-1.25, -0.25, -0.38];
    s.elR = -0.45;
    s.shadowScale = 1 + 0.5 * k;
    return s;
  }

  const s = neutralPoseState();
  const ageFloor = t - hitFloorT;
  const impactBounce = ageFloor < 0.35 ? Math.sin(ageFloor * 18) * Math.exp(-ageFloor * 8) * 0.05 : 0;
  const settled = t > settledT;
  const squirm = settled ? Math.sin(t * 2.8) * 0.05 : Math.sin(t * 7.6);
  const kick = settled ? 0 : Math.cos(t * 8.4);

  s.pelvisPos = [0, 0.15 + Math.abs(impactBounce), 0];
  s.pelvisRot = [-1.14, 0, squirm * 0.05];
  s.lowSpineRot = [0.22 + squirm * 0.06, 0, 0];
  s.upChestRot = [0.22 + (settled ? Math.sin(t * 3.1) * 0.05 : squirm * 0.08), squirm * 0.10, 0];
  s.headRot = [0.24, settled ? -0.25 : squirm * 0.18, 0];

  s.hipL = [-0.48 + kick * 0.24, 0, 0.15];
  s.kneeL = 0.74 + kick * 0.15;
  s.ankleL = 0.15;
  s.hipR = [-0.22 - kick * 0.24, 0, -0.15];
  s.kneeR = 0.88 - kick * 0.15;
  s.ankleR = 0.18;

  s.shL = settled ? [-0.55, 0.15, 0.25] : [-1.15 + squirm * 0.22, 0.20, 0.32];
  s.elL = settled ? -0.95 : -0.55;
  s.shR = settled ? [-0.55, -0.15, -0.25] : [-1.15 - squirm * 0.22, -0.20, -0.32];
  s.elR = settled ? -0.95 : -0.55;
  s.shadowScale = 1.5;
  return s;
}

export function evalZombieKneelDrag(t, phaseOffset = 0, kneelMix = 1) {
  const s = neutralPoseState();
  const tug = Math.sin(t * 8.4 + phaseOffset);
  const k = clamp(kneelMix, 0, 1);

  s.pelvisPos = [0, lerp(0.72, 0.50, k) + tug * 0.02, 0];
  s.pelvisRot = [lerp(0.18, 0.28, k), tug * 0.08, 0];
  s.lowSpineRot = [0.32 + tug * 0.06, 0, 0];
  s.upChestRot = [0.28 + tug * 0.09, tug * 0.10, 0];
  s.headRot = [-0.24, Math.cos(t * 7.2 + phaseOffset) * 0.14, 0];

  s.hipL = [lerp(-0.65, -0.98, k) + tug * 0.08, 0, 0.14];
  s.kneeL = lerp(0.95, 1.38, k);
  s.ankleL = 0.25;
  s.hipR = [lerp(-0.22, -0.38, k) - tug * 0.08, 0, -0.14];
  s.kneeR = lerp(0.78, 1.15, k);
  s.ankleR = 0.30;

  s.shL = [-1.42 + tug * 0.18, 0.15, 0];
  s.elL = -0.34;
  s.shR = [-1.42 + tug * 0.18, -0.15, 0];
  s.elR = -0.34;
  s.shadowScale = 1.25;
  return s;
}

/**
 * Desk headshot collapse: head drops -> arms slump -> knees settle safely ON tabletop.
 */
export function evalDeskKillCollapse(age, opts = 1.13) {
  const surfaceY = typeof opts === "number" ? opts : opts?.surfaceY ?? 1.13;   // the director passes { surfaceY } (was read as the number: NaN pelvis, NaN arms of everyone holding it)
  const s = neutralPoseState();
  const headDrop = easeOutCubic(age / 0.16);
  const armDrop = easeOutCubic((age - 0.10) / 0.45);
  const bounce = age > 0.15 && age < 0.45 ? Math.sin((age - 0.15) * 20) * Math.exp(-(age - 0.15) * 9) * 0.08 : 0;

  s.pelvisPos = [0, surfaceY, 0];
  s.pelvisRot = [-Math.PI / 2, 0, 0.18];
  s.lowSpineRot = [lerp(0.22, 0.02, headDrop), 0, 0];
  s.upChestRot = [lerp(0.24, 0.02, headDrop) + bounce, 0, 0];
  s.headRot = [lerp(0.18, 0.08, headDrop) + bounce, 0.26, 0];

  s.shL = [lerp(-1.35, -0.82, armDrop), 0.18, 0.16];
  s.elL = lerp(-0.52, -0.68, armDrop);
  s.shR = [lerp(-1.35, -0.85, armDrop), -0.18, -0.16];
  s.elR = lerp(-0.52, -0.68, armDrop);

  // Relaxed bent knees resting ON tabletop (never hanging downward through wood)
  s.hipL = [-0.42, 0, 0.12];
  s.kneeL = 0.56;
  s.ankleL = 0.22;
  s.hipR = [-0.36, 0, -0.12];
  s.kneeR = 0.48;
  s.ankleR = 0.20;
  s.shadowVisible = false;
  return s;
}

export function evalStandingKillCollapse(age, { fallBack = true, roll = 0.20, bounceAmp = 0.05 } = {}) {
  const s = neutralPoseState();
  const dir = fallBack ? -1 : 1;
  const whip = easeOutCubic(age / 0.13);
  const fall = easeInCubic((age - 0.08) / 0.42);
  const settle = easeOutCubic((age - 0.48) / 0.34);

  const impactBounce = age >= 0.48 && age < 0.85
    ? Math.abs(Math.sin((age - 0.48) * 14)) * Math.exp(-(age - 0.48) * 7) * bounceAmp
    : 0;

  s.pelvisPos = [0, lerp(0.84, 0.115, fall) + impactBounce, 0];
  s.pelvisRot = [dir * lerp(0, Math.PI / 2, fall), 0, lerp(0, roll, fall)];
  s.lowSpineRot = [dir * lerp(0.24 * whip, 0.04, settle), 0, 0];
  s.upChestRot = [dir * lerp(0.32 * whip, 0.05, settle), 0, roll * 0.3 * settle];
  s.headRot = [dir * lerp(0.45 * whip, 0.10, settle), 0.28 * settle, 0];

  s.hipL = [lerp(0.18 * whip, 0.12, settle), 0, 0.15 * fall];
  s.kneeL = lerp(0.55 * whip, 0.22, settle);
  s.ankleL = 0.25 * fall;
  s.hipR = [lerp(-0.12 * whip, -0.08, settle), 0, -0.15 * fall];
  s.kneeR = lerp(0.42 * whip, 0.28, settle);
  s.ankleR = 0.20 * fall;

  s.shL = [-0.45 * whip - 0.25 * settle, 0, 0.38 * settle];
  s.elL = -0.38 * settle;
  s.shR = [-0.62 * whip - 0.25 * settle, 0, -0.40 * settle];
  s.elR = -0.48 * settle;
  s.shadowScale = 1 + 0.82 * fall;
  return s;
}

export function evalAirborneLunge(k, t) {
  const s = neutralPoseState();
  const u = clamp(k, 0, 1);
  const arcY = Math.sin(u * Math.PI) * 0.18;
  const snap = Math.sin(t * 15) * 0.08;

  s.pelvisPos = [0, 0.90 + arcY, 0];
  s.pelvisRot = [0.42 + u * 0.16, 0, 0];
  s.lowSpineRot = [0.20, 0, 0];
  s.upChestRot = [0.18, 0, 0];
  s.headRot = [-0.52 + snap, 0, 0];

  s.hipL = [-0.45, 0, 0.14];
  s.kneeL = 0.68;
  s.hipR = [0.58, 0, -0.14];
  s.kneeR = 0.38;

  s.shL = [-1.92, 0.12, 0.24];
  s.elL = -0.20;
  s.shR = [-1.92, -0.12, -0.24];
  s.elR = -0.20;
  s.shadowScale = 1.15 - arcY * 1.2;
  return s;
}

export function evalDoorSlamCollapse(age) {
  const s = neutralPoseState();
  if (age < 0.45) {
    const u = easeOutCubic(age / 0.45);
    s.pelvisPos = [0, lerp(0.95, 0.62, u), 0];
    s.pelvisRot = [lerp(0.25, -1.18, u), 0, lerp(0, 0.22, u)];
    s.lowSpineRot = [-0.28 * u, 0, 0];
    s.upChestRot = [-0.32 * u, 0, 0];
    s.headRot = [-0.35 * u, 0.22 * u, 0];
    s.shL = [-0.95, 0, 0.45 * u];
    s.elL = -0.35;
    s.shR = [-0.95, 0, -0.45 * u];
    s.elR = -0.35;
    s.hipL = [0.22, 0, 0.14];
    s.kneeL = 0.35;
    s.hipR = [-0.15, 0, -0.14];
    s.kneeR = 0.48;
    s.shadowScale = 1.25;
    return s;
  }

  const slide = easeInCubic((age - 0.45) / 0.60);
  const settle = easeOutCubic((age - 0.95) / 0.30);
  s.pelvisPos = [0, lerp(0.62, 0.12, slide), 0];
  s.pelvisRot = [lerp(-1.18, -Math.PI / 2, slide), 0, lerp(0.22, 0.26, slide)];
  s.lowSpineRot = [lerp(-0.22, -0.02, settle), 0, 0];
  s.upChestRot = [lerp(-0.26, -0.04, settle), 0, 0];
  s.headRot = [lerp(-0.28, -0.10, settle), 0.26, 0];
  s.shL = [-0.65, 0, 0.38];
  s.elL = -0.45;
  s.shR = [-0.72, 0, -0.38];
  s.elR = -0.52;
  s.hipL = [0.10, 0, 0.14];
  s.kneeL = lerp(0.35, 0.18, settle);
  s.hipR = [-0.08, 0, -0.14];
  s.kneeR = lerp(0.48, 0.24, settle);
  s.shadowScale = lerp(1.25, 1.80, slide);
  return s;
}

export function evalStandAlert(t, { gestureK = 0, flinchK = 0, calmBreath = false } = {}) {
  const s = neutralPoseState();
  const breath = Math.sin(t * (calmBreath ? 2.1 : 3.6)) * (calmBreath ? 0.015 : 0.025);
  const gest = Math.sin(t * 5.4) * gestureK;

  s.pelvisPos = [0, 0.88 - flinchK * 0.04, 0];
  s.lowSpineRot = [breath * 0.5 - flinchK * 0.06, gest * 0.05, 0];
  s.upChestRot = [breath - flinchK * 0.08, gest * 0.08, 0];
  s.headRot = [-flinchK * 0.12, 0, 0];

  if (gestureK > 0.05) {
    s.shL = [-0.65 + gest * 0.22, 0.18, 0.22];
    s.elL = -0.82 + gest * 0.18;
    s.shR = [-0.65 - gest * 0.22, -0.18, -0.22];
    s.elR = -0.82 - gest * 0.18;
  } else {
    s.shL = [-0.22, 0, 0.10];
    s.elL = -0.55;
    s.shR = [-0.22, 0, -0.10];
    s.elR = -0.55;
  }
  return s;
}
