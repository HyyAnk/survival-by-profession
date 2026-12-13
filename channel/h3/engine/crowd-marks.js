import { InstancedMesh, Matrix4, MeshLambertMaterial, Vector3 } from "../vendor/three.module.js";
import { scuffGeometry } from "./impact-marks.js";

// Address a member by its stable simulation index. Near-rig pool slots and
// instanced draw rows both change when a cut changes the visible population.
export function createCrowdMarks(scene, sim, dims) {
  if (!sim.impacts?.length) return null;
  const mesh = new InstancedMesh(scuffGeometry("cloth", 3),
    new MeshLambertMaterial({ transparent: true, depthWrite: false, vertexColors: true,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), sim.impacts.length);
  mesh.name = "crowd scuffs";
  mesh.count = 0;
  mesh.frustumCulled = false;
  scene.add(mesh);
  const slots = new Map();
  for (const hit of sim.impacts) {
    const head = hit.zone === "head", leg = hit.zone === "leg";
    const seed = sim.members[hit.i].seed;
    const y = head ? .044 : leg ? -.22 : .10;
    const z = head ? Math.sqrt(dims.headR ** 2 - y*y) + .003 : leg ? .055 : dims.chestR + .023;
    const r = head ? .018 : .026;
    const local = new Matrix4().makeTranslation(0, y, z)
      .multiply(new Matrix4().makeRotationX(head ? -.21 : 0))
      .multiply(new Matrix4().makeRotationZ(seed * 21))
      .scale(new Vector3(r, r * (.68 + .32 * seed), r));
    slots.set(hit.i, { hit, local, joint: head ? "head" : leg ? "hipL" : "upperChest" });
  }
  const world = new Matrix4(), transform = new Matrix4();
  let time = 0;
  function begin(t) {
    time = t;
    mesh.count = 0;
    for (const {hit} of slots.values()) if (hit.event) hit.event.crowdPoint = null;
  }
  function write(slot, bone, size) {
    transform.multiplyMatrices(bone, slot.local);
    const { hit } = slot;
    if (hit.event && time >= hit.shotT && time <= hit.t + .3) {
      hit.point ??= new Vector3();
      hit.event.crowdPoint = hit.point.setFromMatrixPosition(transform);
    }
    if (time >= hit.t && (size < 0 ? size > -32 : size >= 48)) mesh.setMatrixAt(mesh.count++, transform);
  }
  function rig(i, fig, size, instance) {
    const slot = slots.get(i);
    if (!slot || time < (slot.hit.shotT ?? slot.hit.t)) return;
    if (!instance) fig.root.updateMatrixWorld(true);
    const bone = fig[slot.joint].matrixWorld;
    if (instance) world.copy(fig.root.matrixWorld).invert().premultiply(instance).multiply(bone);
    write(slot, instance ? world : bone, size);
  }
  function far(i, head, chest, hip, size) {
    const slot = slots.get(i);
    if (slot) write(slot, slot.joint === "head" ? head : slot.joint === "hipL" ? hip : chest, size);
  }
  function end() {
    mesh.visible = mesh.count > 0;
    if (mesh.visible) mesh.instanceMatrix.needsUpdate = true;
  }
  return { begin, rig, far, end, mesh };
}

export function linkCrowdEvents(sim, events) {
  for (const hit of sim?.impacts ?? []) {
    if (!hit.primary || hit.shotT == null) continue;
    const ev = events.find(e => e.crowdId === hit.crowdId && e.actor === hit.actor && Math.abs(e.t-hit.shotT) < .001);
    if (!ev) continue;
    hit.event = ev;
    ev.impactT = hit.t;
    ev.material = hit.zone === "head" ? "skin" : "cloth";
    const body = sim.evalMember(hit.i, hit.t);
    ev.target.set(body.x, body.y + (hit.zone === "head" ? 1.45 : hit.zone === "leg" ? .5 : 1.07) * sim.members[hit.i].height, body.z);
  }
}
