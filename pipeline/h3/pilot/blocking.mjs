// H3 floor coordinates [x,z], yaw 0 faces +z. Keep the actor's offset in
// furniture space, so a replacement set can move and turn the fixture.
function anchor(world, id, type) {
  const matches = world.prefabs.filter(p => p.id === id);
  const prop = matches[0];
  if (matches.length !== 1 || prop.type !== type || prop.pos?.length !== 3 ||
      !prop.pos.every(Number.isFinite)) throw new Error("Missing or invalid anchor " + id);
  const [x, y, z] = prop.pos;
  const yaw = prop.yaw ?? prop.rotY ?? 0;
  if (!Number.isFinite(yaw)) throw new Error("Invalid yaw " + id);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const point = (across, forward) => [x + across * c + forward * s, z - across * s + forward * c];
  return { prop, point, yaw, y };
}

export function seatPair(world, id) {
  const { prop, point, yaw, y } = anchor(world, id, "chair");
  if (!(prop.width >= 1.4 && prop.depth >= 0.4 && prop.seatH >= 0.35 && prop.seatH <= 0.55))
    throw new Error("Two rig D seats do not fit " + id);
  // sit_chair puts rig D hips 0.39 m behind the motion origin.
  return [1, -1].map(side => ({
    pos: point(side * prop.width / 4, 0.41), yaw, y: y + prop.seatH - 0.42,
  }));
}

export function hatchReach(world, id) {
  const { prop, point, yaw, y } = anchor(world, id, "hinged_door");
  if (!prop.glass || !prop.clearGlass || !(prop.glassWidth >= 0.4 && prop.glassHeight >= 0.22 &&
      prop.glassWidth <= prop.width - 0.18 && Number.isFinite(prop.glassY) && prop.height > 0))
    throw new Error("Missing or narrow hatch " + id);
  const height = y + prop.height / 2 + prop.glassY;
  if (!(height - y >= 1.15 && height - y <= 1.45)) throw new Error("Unreachable hatch " + id);
  const start = { pos: point(0, -0.485), yaw };
  const hands = ["handR", "handL"].map((limb, i) => {
    const [x, z] = point(i ? 0.115 : -0.115, 0.13);
    return { limb, target: [x, height + (i ? -0.025 : 0.025), z], hand: "claw", lean: 0 };
  });
  return { start, hands };
}
