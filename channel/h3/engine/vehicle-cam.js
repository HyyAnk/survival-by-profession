/**
 * H3 In-Vehicle & Vehicle-Tracking Camera Rig (moves-roadmap.md Wave 6e / Transport Engine).
 *
 * Pure function of `t` (100% seek-safe, Node & Browser compatible). Derives cabin, windscreen,
 * backseat over-the-shoulder, dash, cockpit, and exterior chase/wheel/orbit mounts directly from
 * `vehicleGeo(spec)` + `vehicleScale(spec)` + `vehicleFrame(spec, t)`.
 */
import * as THREE from "../vendor/three.module.js";
import { vehicleGeo } from "./vehicle-geo.js";
import {
  vehicleFrame,
  vehicleBox,
  vehicleScale,
  IS_WATERCRAFT,
  IS_AIRCRAFT,
  IS_RAIL,
  TWO_WHEEL,
} from "./motion-vehicle.js";

export const INTERIOR_RIGS = new Set([
  "windscreen",
  "backseat",
  "dash",
  "driver_pov",
  "passenger",
  "cockpit",
  "cabin",
  "helm",
  "aisle",
  "over_shoulder",
]);

export const TRACKING_RIGS = new Set([
  "chase",
  "hood",
  "side",
  "fender",
  "wheel",
  "quarter",
  "orbit",
  "overhead",
]);

const SMOOTH_TAPS = [-1.0, -0.5, 0, 0.5, 1.0];
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, k) => a + (b - a) * k;
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function curve(kind, k) {
  k = clamp01(k);
  if (kind === "linear") return k;
  if (kind === "easeOut") return 1 - (1 - k) ** 3;
  return k * k * (3 - 2 * k);
}

export const isVehicleShot = (shot) => !!(shot?.frame?.vehicle);

export const isInteriorVehicleShot = (shot) => {
  const f = shot?.frame;
  if (!f?.vehicle) return false;
  const rig = f.rig || (f.seat ? "backseat" : "chase");
  return INTERIOR_RIGS.has(rig);
};

export function vehicleShotRig(shot) {
  const f = shot?.frame;
  if (!f?.vehicle) return null;
  return f.rig || (f.seat ? "backseat" : "chase");
}

/**
 * Compute smoothed or rigid vehicle frame `{ pos, quat, scale, at }` at time `t`.
 * `horizon` in [0..1] levels pitch/roll against the world horizon (1 = level, 0 = locked to chassis).
 */
function smoothedVehiclePose(spec, t, damping = 0.10, horizon = 0.72) {
  const raw = vehicleFrame(spec, t);
  let pos = raw.pos.clone();
  let yaw = raw.at.yaw ?? 0;
  let pitch = raw.at.pitch ?? 0;
  let roll = raw.at.roll ?? 0;

  if (damping > 0.005) {
    let sx = 0, sy = 0, sz = 0, syaw = 0, spitch = 0, sroll = 0, n = 0;
    const baseYaw = yaw;
    for (const tap of SMOOTH_TAPS) {
      const tt = Math.max(0, t + tap * damping);
      const F = vehicleFrame(spec, tt);
      sx += F.pos.x;
      sy += F.pos.y;
      sz += F.pos.z;
      syaw += baseYaw + wrapPi((F.at.yaw ?? 0) - baseYaw);
      spitch += F.at.pitch ?? 0;
      sroll += F.at.roll ?? 0;
      n++;
    }
    if (n > 0) {
      pos.set(sx / n, sy / n, sz / n);
      yaw = syaw / n;
      pitch = spitch / n;
      roll = sroll / n;
    }
  }

  // Reconstruct camera mount quaternion with horizon leveling
  const keepTilt = 1 - clamp01(horizon);
  const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  const qTilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch * keepTilt, 0, roll * keepTilt, "YXZ"));
  const quat = qYaw.clone().multiply(qTilt);
  const upVec = new THREE.Vector3(0, 1, 0).applyQuaternion(quat).normalize();

  return {
    pos,
    quat,
    chassisQuat: raw.quat,
    scale: raw.scale,
    up: [upVec.x, upVec.y, upVec.z],
    yaw,
    at: raw.at,
  };
}

/** Derive local cabin coordinates in model metres from `vehicleGeo`. */
function cabinLayout(spec) {
  const g = vehicleGeo(spec);
  const B = vehicleBox(spec);
  const sc = vehicleScale(spec);

  const anchors = g?.anchors || {};
  const seat = (name) => anchors[name]?.pos || null;

  const S_drv = seat("seat_driver") || seat("helm") || seat("aisle_front") || [0.38, 0.49, 0.24];
  const drvSgn = Math.abs(S_drv[0]) > 0.05 ? Math.sign(S_drv[0]) : 1;
  const S_pas = seat("seat_front") || [-S_drv[0], S_drv[1], S_drv[2]];
  const S_rear =
    seat(drvSgn > 0 ? "seat_rear_l" : "seat_rear_r") ||
    seat("seat_rear_l") ||
    seat("seat_rear_r") ||
    (g?.heli ? [0, g.heli.yBench, g.heli.zBench] : null);

  const ws = g?.glass?.windscreen || null;
  const roofMax = g ? g.bbox.max[1] : B.H / sc;
  const ceilY = ws
    ? Math.max(ws.yTop + 0.02, S_drv[1] + 0.86)
    : g?.heli
      ? g.heli.yCabRoof - 0.08
      : g?.plane
        ? S_drv[1] + 0.95
        : roofMax - 0.14;

  const eyeY = Math.min(S_drv[1] + 0.68, ceilY - 0.09);
  const wsMidY = ws ? lerp(ws.yBot, ws.yTop, 0.54) : eyeY - 0.02;
  const wsBotY = ws ? ws.yBot : S_drv[1] + 0.36;
  const wsBotZ = ws ? ws.zBot : S_drv[2] + 0.58;
  const wsTopZ = ws ? ws.zTop : S_drv[2] + 0.12;

  return {
    g,
    B,
    sc,
    S_drv,
    S_pas,
    S_rear,
    drvSgn,
    ws,
    ceilY,
    eyeY,
    wsMidY,
    wsBotY,
    wsBotZ,
    wsTopZ,
    seat,
  };
}

function localToWorld(pose, localArr) {
  const v = new THREE.Vector3(localArr[0], localArr[1], localArr[2])
    .multiplyScalar(pose.scale)
    .applyQuaternion(pose.quat)
    .add(pose.pos);
  return [v.x, v.y, v.z];
}

function resolveLookTarget(f, layout, pose, atActor, t, defaultLocalLook) {
  const lk = f.lookAt;
  let targetW = null;
  if (Array.isArray(lk) && lk.length >= 3) {
    targetW = [lk[0], lk[1], lk[2]];
  } else if (typeof lk === "string") {
    if (lk === "road" || lk === "forward") {
      targetW = localToWorld(pose, [defaultLocalLook[0], defaultLocalLook[1], layout.wsBotZ + 18.0]);
    } else if (lk === "rear" || lk === "back") {
      targetW = localToWorld(pose, [0, layout.eyeY, -16.0]);
    } else if (lk === "driver") {
      targetW = localToWorld(pose, [layout.S_drv[0], layout.eyeY - 0.02, layout.S_drv[2] - 0.04]);
    } else if (lk === "passenger") {
      targetW = localToWorld(pose, [layout.S_pas[0], layout.eyeY - 0.02, layout.S_pas[2] - 0.04]);
    } else if (lk === "vehicle") {
      targetW = localToWorld(pose, [0, layout.eyeY * 0.75, 0]);
    } else if (atActor) {
      const b = atActor(lk, t);
      if (b) targetW = [b.hx, b.hy - 0.05, b.hz];
    }
  }
  if (!targetW) targetW = localToWorld(pose, defaultLocalLook);
  if (f.aimOffset) {
    const offW = localToWorld(pose, f.aimOffset);
    const origW = localToWorld(pose, [0, 0, 0]);
    targetW = [
      targetW[0] + (offW[0] - origW[0]),
      targetW[1] + (offW[1] - origW[1]),
      targetW[2] + (offW[2] - origW[2]),
    ];
  }
  return targetW;
}

/**
 * Resolve an in-vehicle or vehicle-tracking camera shot at time `t`.
 * Returns `{ pos, look, up, fov, near?, interior? }` or `null` if vehicle missing.
 */
export function resolveVehicleCamera(shot, t, vehiclesMap, atActor = null, defaultFov = 52) {
  const f = shot?.frame;
  if (!f?.vehicle || !vehiclesMap) return null;
  const spec = vehiclesMap instanceof Map ? vehiclesMap.get(f.vehicle) : vehiclesMap[f.vehicle];
  if (!spec) return null;

  const rig = vehicleShotRig(shot);
  const interior = INTERIOR_RIGS.has(rig);
  const follow = shot.follow ?? (interior ? "lock" : "track");
  const k = clamp01((t - shot.t0) / Math.max(0.01, shot.t1 - shot.t0));

  const m = shot.move;
  const me = m ? curve(m.ease ?? "smoothstep", k) : 0;

  // Damping & horizon leveling
  const defaultDamp = follow === "lock" ? 0.04 : interior ? 0.09 : 0.12;
  const damping = f.damping ?? (follow === "pan" ? 0.08 : defaultDamp);
  const defaultHorizon = interior ? 0.55 : (IS_AIRCRAFT(spec) || TWO_WHEEL(spec)) ? 0.78 : 0.88;
  const horizon = f.horizon ?? (follow === "lock" ? 0.35 : defaultHorizon);

  const tCamAnchor = follow === "pan" ? shot.t0 : follow === "still" ? shot.t0 : t;
  const tCamLook = follow === "still" ? shot.t0 : t;

  const poseAnchor = smoothedVehiclePose(spec, tCamAnchor, damping, horizon);
  const poseLook = tCamLook === tCamAnchor ? poseAnchor : smoothedVehiclePose(spec, tCamLook, damping, horizon);
  const layout = cabinLayout(spec);

  // Default lenses tailored for cabin vs tracking shots
  const defaultLensDeg = interior ? (rig === "backseat" || rig === "over_shoulder" ? 44 : rig === "dash" ? 42 : 46) : (rig === "wheel" || rig === "fender" ? 46 : 42);
  let fov = defaultLensDeg;
  if (shot.fov != null) fov = shot.fov;
  else if (shot.lens != null) {
    const MAP = { wide: 45, normal: 32, long: 22.8, tele: 13.5 };
    fov = typeof shot.lens === "number" ? (2 * Math.atan(10.125 / shot.lens) * 180) / Math.PI : (MAP[shot.lens] ?? defaultFov);
  }

  let posL = [0, layout.eyeY, 0];
  let defLookL = [0, layout.wsMidY - 0.08, layout.wsBotZ + 16.0];
  let hideActor = null;

  if (interior) {
    const sSeat = f.seat ? layout.seat(f.seat) : null;
    const baseSeat = sSeat || layout.S_drv;
    const sgn = layout.drvSgn;

    if (rig === "windscreen") {
      // Mounted inside cabin just behind dash/A-pillar line, framing A-pillars, dash top, hood & road ahead
      const xCam = f.seat ? baseSeat[0] : sgn * 0.04;
      const yCam = Math.min(lerp(layout.wsBotY, layout.ws?.yTop ?? layout.ceilY, 0.45), layout.ceilY - 0.12);
      const zCam = Math.min(baseSeat[2] - 0.04, layout.wsTopZ - 0.08);
      posL = [xCam, yCam, zCam];
      defLookL = [xCam * 0.5, layout.wsMidY - 0.14, layout.wsBotZ + 16.0];
    } else if (rig === "backseat" || rig === "over_shoulder") {
      // Behind driver's shoulder in the rear cabin: driver head/shoulder on one third, steering wheel & windscreen center-open
      const shSide = f.shoulder === "left" ? 1 : f.shoulder === "right" ? -1 : -sgn;
      const xOff = f.seat === "seat_front" ? layout.S_pas[0] + shSide * 0.34 : baseSeat[0] + shSide * 0.38;
      const zRearLim = layout.S_rear ? layout.S_rear[2] + 0.12 : baseSeat[2] - 0.66;
      const zCam = Math.max(zRearLim, baseSeat[2] - 0.64);
      const yCam = Math.min(layout.eyeY + 0.01, layout.ceilY - 0.11);
      posL = [xOff, yCam, zCam];
      defLookL = [baseSeat[0] * 0.34, layout.wsMidY - 0.08, layout.wsBotZ + 14.0];
    } else if (rig === "dash") {
      // Reverse interior: tucked just behind windscreen base (clears roof brow & A-pillars), looking back at driver / passenger
      const xCam = f.seat === "seat_front" ? layout.S_pas[0] * 0.55 : f.seat === "seat_driver" ? baseSeat[0] * 0.40 : baseSeat[0] * 0.16;
      const yCam = Math.min(layout.wsBotY + 0.10, layout.ceilY - 0.16);
      const zCam = Math.max(baseSeat[2] + 0.34, Math.min(layout.wsBotZ - 0.18, layout.wsTopZ + 0.32));
      posL = [xCam, yCam, zCam];
      const lookX = f.seat ? baseSeat[0] : baseSeat[0] * 0.42;
      defLookL = [lookX, layout.eyeY - 0.04, baseSeat[2] - 0.04];
    } else if (rig === "driver_pov" || rig === "cockpit") {
      // Driver/pilot eye line just forward of forehead (prevents head clipping) or cockpit center
      const isHeli = IS_AIRCRAFT(spec);
      if (rig === "cockpit" && isHeli) {
        posL = [0, layout.eyeY + 0.02, baseSeat[2] - 0.14];
        defLookL = [0, layout.wsMidY - 0.18, layout.wsBotZ + 18.0];
      } else {
        posL = [baseSeat[0], layout.eyeY, baseSeat[2] + 0.16];
        defLookL = [baseSeat[0] * 0.85, layout.wsMidY - 0.10, layout.wsBotZ + 18.0];
        hideActor = f.hideDriver ? "driver" : null;
      }
    } else if (rig === "passenger") {
      const pSeat = sSeat || layout.S_pas;
      posL = [pSeat[0], layout.eyeY, pSeat[2] + 0.12];
      defLookL = [layout.S_drv[0] * 0.3, layout.wsMidY - 0.08, layout.wsBotZ + 16.0];
    } else if (rig === "helm") {
      const hSeat = layout.seat("helm") || baseSeat;
      posL = [hSeat[0] - Math.sign(hSeat[0] || 1) * 0.24, hSeat[1] + 0.42, hSeat[2] - 0.42];
      defLookL = [hSeat[0] * 0.4, hSeat[1] + 0.34, layout.wsBotZ + 16.0];
    } else if (rig === "cabin") {
      if (IS_AIRCRAFT(spec) && layout.g?.heli) {
        const H = layout.g.heli;
        posL = [0, H.yBench + 0.56, H.zBench - 0.12];
        defLookL = [0, layout.eyeY, layout.S_drv[2] + 2.0];
      } else if (IS_AIRCRAFT(spec) && layout.g?.plane) {
        const P = layout.g.plane;
        const cZ = P.cargoPos ? P.cargoPos[2] : P.cockpitSeat[2] - 3.5;
        const cY = P.cargoPos ? P.cargoPos[1] + 0.95 : P.ySill + 1.25;
        posL = [0, cY, cZ];
        defLookL = [0, layout.eyeY, layout.S_drv[2] + 2.0];
      } else {
        const cPos = layout.seat("cargo") || layout.seat("aisle_front") || [0, baseSeat[1] + 0.72, baseSeat[2] - 1.2];
        posL = [cPos[0], cPos[1] + 0.72, cPos[2]];
        defLookL = [0, layout.eyeY, layout.wsBotZ + 10.0];
      }
    } else if (rig === "aisle") {
      const af = layout.seat("aisle_front") || [0, 1.06, 3.2];
      const ab = layout.seat("aisle_back") || [0, 1.06, -3.2];
      posL = [0, af[1] + 1.48, af[2]];
      defLookL = [0, ab[1] + 1.32, ab[2] - 2.0];
    }

    if (f.offset) {
      posL = [posL[0] + f.offset[0], posL[1] + f.offset[1], posL[2] + f.offset[2]];
    }
    const pos = localToWorld(poseAnchor, posL);
    const look = resolveLookTarget(f, layout, poseLook, atActor, tCamLook, defLookL);
    return {
      pos,
      look,
      up: poseAnchor.up,
      fov,
      near: 0.04,
      interior: {
        vehicleId: f.vehicle,
        rig,
        glassOpacity: f.glass === false ? 0 : (f.glassOpacity ?? 0.18),
        hideActor,
      },
    };
  }

  // ---- Exterior Vehicle-Tracking Rigs ----
  const { B, sc } = layout;
  const spanRef = Math.max(B.halfL + B.back, B.halfW * 2, B.H, 3.2);
  let azDeg = f.from ?? (rig === "hood" ? 0 : rig === "side" ? 90 : rig === "quarter" || rig === "orbit" ? 142 : 180);
  if (m?.from != null) azDeg = lerp(azDeg, m.from, me);
  const az = (azDeg * Math.PI) / 180;

  let dist = f.dist ?? (rig === "hood" ? B.halfL * 0.55 / sc : rig === "side" ? Math.max(4.5, spanRef * 1.25) : rig === "overhead" ? 3.5 : Math.max(5.8, spanRef * 1.48));
  if (m?.dist != null) dist = lerp(dist, m.dist, me);

  let hCam = f.height ?? (rig === "overhead" ? Math.max(12, spanRef * 2.4) : rig === "side" ? Math.max(1.25, B.H * 0.85) : Math.max(2.1, B.H * 1.48));
  if (m?.height != null) hCam = lerp(hCam, m.height, me);

  if (rig === "hood") {
    const zHood = (B.halfL * 0.58) / sc;
    const yHood = (B.H * 0.78) / sc;
    posL = [0, yHood, zHood];
    defLookL = f.lookAt === "driver"
      ? [layout.S_drv[0] * 0.5, layout.eyeY, layout.S_drv[2]]
      : [0, yHood * 0.85, zHood + 16.0];
  } else if (rig === "fender" || rig === "wheel") {
    const sgn = f.side === "right" ? -1 : 1;
    const xSide = sgn * (B.halfW / sc + 0.72);
    const yLow = Math.max(0.42, (B.H * 0.34) / sc);
    const zPos = rig === "wheel" ? (B.halfL * 0.15) / sc : -(B.halfL * 0.32) / sc;
    posL = [xSide, yLow, zPos];
    defLookL = [sgn * (B.halfW / sc * 0.35), yLow + 0.18, (B.halfL * 0.75) / sc + 4.0];
  } else {
    // Vehicle-relative orbit/chase: `from = 0` is ahead (+Z), `180` is behind (-Z), `90` is left (+X)
    const cx = Math.sin(az) * (dist / sc);
    const cz = Math.cos(az) * (dist / sc);
    posL = [cx, hCam / sc, cz];
    const lookAhead = f.lookAhead ?? (rig === "chase" ? B.halfL * 0.45 / sc : 0);
    defLookL = [0, (B.H * 0.52) / sc, lookAhead];
  }

  if (f.offset) {
    posL = [posL[0] + f.offset[0], posL[1] + f.offset[1], posL[2] + f.offset[2]];
  }
  const pos = localToWorld(poseAnchor, posL);
  const look = resolveLookTarget(f, layout, poseLook, atActor, tCamLook, defLookL);

  // Apply screen-space shift if requested
  if (f.shift && (f.shift[0] || f.shift[1])) {
    const fx = look[0] - pos[0], fz = look[2] - pos[2];
    const L = Math.hypot(fx, fz) || 1;
    const span = dist * 2 * Math.tan((fov * Math.PI) / 360);
    const halfH = span / 2, halfW = halfH * (16 / 9);
    look[0] -= (-fz / L) * f.shift[0] * halfW;
    look[1] -= f.shift[1] * halfH;
    look[2] -= (fx / L) * f.shift[0] * halfW;
  }

  return {
    pos,
    look,
    up: follow === "pan" ? [0, 1, 0] : poseAnchor.up,
    fov,
    interior: null,
  };
}

/** Classify a vehicle camera shot for the rhythm gate (`cam-gate.mjs`). */
export function vehicleShotKind(shot) {
  const f = shot?.frame;
  const rig = vehicleShotRig(shot);
  const why = [];
  if (INTERIOR_RIGS.has(rig)) {
    if (shot.move) why.push("in-car move");
    if (rig === "driver_pov") why.push("POV");
    if (why.length) return { kind: "accent", why };
    return { kind: shot.follow === "still" ? "still" : "pan", why };
  }
  if (shot.follow === "pan") {
    return { kind: "pan", why };
  }
  why.push(`vehicle ${rig}`);
  if (shot.move?.from != null) why.push("arc");
  if (shot.move?.dist != null) why.push("push");
  return { kind: "accent", why };
}
