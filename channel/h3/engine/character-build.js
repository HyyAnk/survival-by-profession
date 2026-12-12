// Post-bind offsets in metres. Keep the same rest meshes, foot plane and authored height.
const builds = {
  regular: [0, 0, 0, 0, "open"],
  broad: [0.022, 0.009, 0.005, -0.007, "cup"],
  lean: [-0.009, -0.006, 0.012, 0.011, "open"],
  compact: [-0.016, 0.003, -0.009, -0.012, "cup"],
};

export function characterBuild(cfg, actorId) {
  const name = cfg.build;
  if (Object.hasOwn(builds, name)) return name;
  if (!actorId) return "regular";
  let hash = 2166136261;
  for (const c of actorId) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return Object.keys(builds)[(hash >>> 16) % 4];
}

export function fitBuild(name, stance, chest, sides) {
  const [shoulder, hip, arm, leg, hands] = builds[name];
  // The two-bone solver requires equal leg segments and hips at pelvis height.
  // Offset the stance and torso by opposite amounts to keep eyes and soles fixed.
  stance.position.y += leg;
  chest.position.y -= leg;
  for (const { shoulderJoint, elbow, thigh, knee, ankle } of sides) {
    const sign = Math.sign(shoulderJoint.position.x);
    shoulderJoint.position.x += sign * shoulder;
    elbow.position.y -= arm;
    thigh.position.x += sign * hip;
    knee.position.y -= leg / 2;
    ankle.position.y -= leg / 2;
  }
  return hands;
}
