import { Euler, MathUtils, Quaternion } from "../vendor/three.module.js";

// Breathing frequency, amplitude, inclination, glance, asymmetry, face.
const styles = {
  relaxed: [1.42, 0.015, -0.026, 0.066, 0.014, "calm"],
  alert: [1.85, 0.009, 0.035, 0.118, 0.008, "focused"],
  tense: [2.54, 0.012, 0.063, 0.036, 0.005, "grim"],
  startled: [2.91, 0.015, -0.05, 0.095, 0.02, "surprised"],
  exhausted: [2.14, 0.038, 0.138, 0.033, 0.038, "sad"],
  injured: [2.37, 0.017, 0.085, 0.046, 0.095, "grim"],
};
export const PROP_MOODS = Object.keys(styles);

export function propPerformance(seg, mood) {
  const name = seg.clip?.name;
  const transition = name === "shield_carry_to_guard" || name === "shield_guard_to_carry";
  if (seg.clip?.kind !== "pose" && !transition) return null;
  // A restricted arm layer still owns its local performance. Other authored
  // upper-body poses require their full mask to animate shared channels.
  if (seg.clipMask === false && !/^(hold_|present_|shield_)/.test(name)) return null;
  if (seg.clipMask == null && !["pistol_low", "longgun_ready", "melee_ready", "knife_ready"].includes(name)) return null;
  if (
    !/^(hold_|present_|melee_|blade_|knife_|pole_|shield_|pistol_low$|pistol_carry|longgun_ready$|longgun_carry|carry_box$)/.test(
      name,
    )
  )
    return null;
  const fallback = /carry|^hold_/.test(name) && name !== "shield_carry_to_guard" ? "relaxed" : "alert";
  const key = mood ?? fallback;
  if (!Object.hasOwn(styles, key)) throw new RangeError("Unknown prop mood " + key);
  const heavy = /carry_box|longgun|pole_|_bag_|fuel_can|shield_|melee_/.test(name);
  return {
    name,
    style: styles[key],
    load: heavy ? 1 : 0.28,
    startle: key === "startled",
    priority: name.startsWith("shield_") ? 2 : 1,
  };
}

const turn = (q, x, y, z) => q.multiply(new Quaternion().setFromEuler(new Euler(x, y, z)));

// Correct the fresh sample before masking and fading it into the arm layer.
// Both one-shots must meet the corrected carry pose at their carry endpoint.
export function stagePropArm(pose, acting, u, base) {
  const name = acting?.name;
  if (!name) return pose;
  // Blend with the height of the underlying pose, including sit/stand crossfades.
  const seated = 1 - MathUtils.smoothstep(base.pos.pelvisPos.y, 0.6, 0.76);
  if (/^(hold_|present_)/.test(name)) {
    const left = name.endsWith("_l");
    const shoulder = pose.q[left ? "shL" : "shR"];
    const outward = (left ? 1 : -1) * (0.2 * seated + (name.includes("_bag_") ? 0.09 : 0));
    shoulder.premultiply(new Quaternion().setFromEuler(new Euler(0, 0.6 * outward, outward)));
  }
  if (name.endsWith("_carry_low") || name.endsWith("_carry_onehand")) {
    const sweep = name === "melee_carry_low" ? -0.86 : -0.12;
    const offset = name.endsWith("_onehand") ? [0, 0, -0.36 * seated] : [-0.23 * seated, sweep, -0.26 - 0.16 * seated];
    pose.q.shR.premultiply(new Quaternion().setFromEuler(new Euler(...offset)));
  }
  if (name === "melee_ready" && seated) {
    pose.q.shR.premultiply(new Quaternion().setFromEuler(new Euler(-0.23 * seated, 0, 0)));
  }
  let w;
  if (name === "shield_carry_horiz") w = 1;
  else if (name === "shield_guard") w = 0;
  else if (name === "shield_carry_to_guard") w = 1 - MathUtils.smoothstep(u, 0, 1);
  else if (name === "shield_guard_to_carry") w = MathUtils.smoothstep(u, 0, 1);
  else return pose;
  turn(pose.q.shL, -0.13 * w, 0, 0.36 * w);
  turn(pose.q.wristL, 0, 0.56 * w, 0.57 * w);
  // Keep the lower edge clear of the advancing knee and the seated thigh.
  const arc = 4 * w * (1 - w);
  pose.q.shL.premultiply(new Quaternion().setFromEuler(new Euler(-0.22 - 0.21 * seated - 0.2 * arc, 0, 0.13 + 0.05 * arc)));
  return pose;
}

// Analytic and seek-safe. The torso carries the lag before contact IK.
// Keep the feet, authored reach targets and local grip transforms unchanged.
export function actWithProp(pose, performance, weight, time, seed, speed, phase) {
  const {
    style: [rate, depth, lean, scan, side],
    load,
    startle,
  } = performance;
  const w = weight * (1 - Math.min(1, pose.n.groundK));
  const breath = depth * Math.sin(rate * time + seed + 0.21 * Math.sin(time * 1.3));
  const shift = Math.sin(time * 0.93 + seed * 1.73);
  const gaze = Math.sin(1.24 * time + seed) * Math.sin(0.71 * time + seed);
  const flinch = startle ? Math.sin(Math.min(Math.PI, 6 * time)) * 0.12 : 0;
  const sway = 0.018 * Math.min(1, speed / 1.5) * Math.sin(phase * 2 * Math.PI - 0.64 * load);
  const tilt = side * (0.75 + 0.25 * shift);
  // Staging for the large head and short forearms of rig D. Keep changes
  // inside the prop pose fade and upstream of the shared contact solver.
  if (performance.name === "knife_ready") turn(pose.q.wristR, -0.38 * w, 0, 0);
  if (performance.name === "melee_ready") turn(pose.q.wristR, 0.68 * w, -0.56 * w, 0);
  if (performance.name === "pistol_low") {
    pose.pos.wpnPos.z += 0.104 * w;
    pose.pos.wpnPos.y -= 0.018 * w;
    turn(pose.q.wpnRot, -0.35 * w, 0, 0);
  }
  if (performance.name === "longgun_ready") {
    pose.pos.wpnPos.z += 0.036 * w;
    pose.pos.wpnPos.y += 0.04 * w;
    turn(pose.q.wpnRot, -0.18 * w, 0.14 * w, 0);
  }
  turn(pose.q.lowSpineRot, w * lean * 0.4, 0, w * (tilt + 0.018 * shift + sway));
  turn(
    pose.q.upChestRot,
    w * (lean * 0.6 + breath - flinch + 0.023 * load),
    w * (scan * 0.25 * gaze + sway),
    -w * (0.36 * tilt + load * sway),
  );
  turn(pose.q.headRot, w * (-0.4 * lean - 0.55 * breath + flinch), w * scan * gaze, -0.5 * w * tilt);
}
