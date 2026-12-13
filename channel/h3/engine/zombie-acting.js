// Secondary motion is sampled directly, never integrated from the last displayed frame.
// The simulator owns the feet, speed, pelvis, obstacle clearance and contact actions.
const profiles = [
  // Forward pitch, head cant, left and right shoulder offsets, elbow slack.
  [ 0.01,  0.08,  0.12, -0.06, 0.02],
  [ 0.05, -0.12, -0.12,  0.26, 0.16],
  [-0.03,  0.02,  0.24,  0.36, 0.22],
  [-0.06, -0.08,  0.16, -0.10, 0.05],
  [ 0.08,  0.17,  0.24, -0.08, 0.14],
  [-0.02, -0.19, -0.14,  0.22, 0.10],
];
const smooth = x => {
  const k = Math.min(1, Math.max(0,x));
  return k * k * (3 - 2 * k);
};

export function bearingAt(cue, t, yaw) {
  if (!cue || t < cue.start || t >= cue.end + 0.35) return null;
  const rise = smooth((t - cue.start) / 0.18);
  const angle = Math.atan2(Math.sin(cue.yaw - yaw), Math.cos(cue.yaw - yaw));
  const weight = rise * (1 - smooth((t - cue.end) / 0.35));
  return { weight, yaw: weight * Math.max(-0.68, Math.min(0.68, angle)) };
}

// Two kinds of shuffle (35%), still (25%), listening (15%), dragging (15%) and scanning (10%).
export function zombieManner(seed) {
  return seed < 0.18 ? 0 : seed < 0.35 ? 1 : seed < 0.60 ? 2 : seed < 0.75 ? 3 : seed < 0.90 ? 4 : 5;
}

export function actZombie(pose, ev, member, t, chasing) {
  const manner = member.manner ?? zombieManner(member.seed);
  const [pitch, cant, left, right, slack] = profiles[manner];
  const side = member.sidePref ?? 1;
  const step = Math.sin(ev.phase * Math.PI * 2);
  const pulse = Math.sin(t * (1.12 + member.seed) + member.seed * 19);
  const gaze = ev.attention;
  const weight = gaze?.weight ?? 0;
  const scan = !chasing && (manner === 3 || manner === 5) ? pulse * (manner === 3 ? 0.24 : 0.42) : 0;
  const strength = chasing ? 0.64 : 1;
  // Independent weight transfer and arm carriage, without changing the planted stride.
  const sway = Math.sin(t * (1.7 + member.seed) + member.seed * 31);
  const drag = manner === 4 ? .28 : manner === 2 ? .18 : .06;
  pose.spineRot[2] += side * (.025 + .035 * sway) * strength;
  pose.upChestRot[1] += side * (.04 * pulse + drag * .26);
  pose.shL[2] += .05 * sway + (side > 0 ? drag : 0);
  pose.shR[2] -= .05 * sway + (side < 0 ? drag : 0);
  pose.spineRot[0] += pitch * strength;
  pose.upChestRot[2] += cant * side * 0.28 + (manner === 4 ? 0.05 * step : 0);
  pose.headRot[0] += strength * (pitch + 0.036 * pulse) - 0.30 * weight - (chasing ? 0.12 : 0);
  pose.headRot[1] += scan * (1 - weight) + (gaze?.yaw ?? 0);
  pose.headRot[2] += cant * side * strength;
  const reach = chasing ? 0.15 * step : 0.065 * pulse;
  pose.shL[0] += (side > 0 ? left : right) + reach;
  pose.shR[0] += (side > 0 ? right : left) - reach;
  pose.elL += slack * (side > 0 ? 1 : 0.35);
  pose.elR += slack * (side < 0 ? 1 : 0.35);
  return pose;
}
