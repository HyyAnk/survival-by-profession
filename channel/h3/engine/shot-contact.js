import { Raycaster, Vector3 } from "../vendor/three.module.js";
import { actorSurface, prefabSurface } from "./impact-material.js";

// Older stages wrote only XYZ. Recover an actor only from an unambiguous
// reaction on the same beat. A scripted miss must never snap to a bystander.
export function shotCues({ shots = [], contacts = [] }) {
  const falls = contacts.filter(c => c.kind === "fall" && c.cause === "shot");
  const matches = shots.map(s => falls.filter(c =>
    c.t >= s.t - 1e-6 && c.t <= s.t + .080001 &&
    (!c.from?.actor || c.from.actor === (s.actor || "you")) &&
    (!s.on || c.actor === s.on)));
  return shots.map((s, i) => {
    const [candidate] = matches[i];
    const c = matches[i].length === 1 && !matches.some((list,j) => i !== j && list.includes(candidate))
      ? candidate : null;
    return {
      t: s.t, actor: s.actor || "you", item: s.item, on: s.on ?? c?.actor,
      material: s.impactMaterial, crowdId: s.crowdId,
      zone: c?.zone ?? s.zone, side: c?.side ?? s.side, impactT: c?.t ?? s.t,
      target: new Vector3(...s.target), muzzle: s.muzzle ? new Vector3(...s.muzzle) : null,
      ejectRight: s.ejectRight || [.75, 0, .55],
    };
  });
}

function posePoint(fig, ev) {
  const side = ev.side === "L" ? "L" : "R";
  const joint = { head: "head", shoulder: "shoulder"+side, leg: "knee"+side, arm: "elbow"+side,
    torso: "chestAnchor", belly: "chestAnchor" }[ev.zone];
  const point = fig[joint]?.getWorldPosition(new Vector3()) ?? ev.target.clone();
  if (ev.zone === "belly" && fig.pelvis) point.lerp(fig.pelvis.getWorldPosition(new Vector3()), .65);
  return point;
}

// Resolve once at the reaction pose. The stage can then seek in either
// direction without deriving an endpoint from the current playback frame.
export function bindShotContact(ev, fig, piece) {
  if (!fig?.root.visible || !ev.muzzle) return;
  const meshes = [], roots = new Map();
  function collect(root) {
    root.updateMatrixWorld(true);
    root.traverseVisible(m => {
      // Portrait features move with the camera. Only bind the underlying skin.
      if (m.material === fig.faceMat || (fig.alignFace && m.onBeforeRender === fig.alignFace)) return;
      if (!m.isMesh || m === fig.shadow || m.material?.visible === false ||
          m.material?.colorWrite === false || m.material?.opacity === 0) return;
      if (m.isSkinnedMesh) m.computeBoundingSphere();
      meshes.push(m);
      roots.set(m,root);
    });
  }
  collect(fig.root);
  if (piece) collect(piece);
  const center = posePoint(fig, ev);
  const dir = center.clone().sub(ev.muzzle);
  const ray = new Raycaster(ev.muzzle, dir.clone().normalize(), 0, dir.length() + .35);
  const hit = ray.intersectObjects(meshes, false).find(h => h.face && h.barycoord);
  ev.material ??= actorSurface(hit?.object.material, ev.zone);
  if (hit) attach(ev, roots.get(hit.object), hit, dir);
  else ev.target.copy(center);
}

function attach(ev, root, hit, dir) {
  const flip = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).dot(dir) > 0;
  ev.target.copy(hit.point);
  ev.surface = { root, mesh: hit.object, face: hit.face, weights: hit.barycoord, flip };
}

export function sampleRelease(surface) {
  const { root, mesh, face, weights } = surface;
  root.updateMatrixWorld(true);
  const point = new Vector3(), vertex = new Vector3();
  point.addScaledVector(mesh.getVertexPosition(face.a, vertex), weights.x);
  point.addScaledVector(mesh.getVertexPosition(face.b, vertex), weights.y);
  point.addScaledVector(mesh.getVertexPosition(face.c, vertex), weights.z);
  return point.applyMatrix4(mesh.matrixWorld);
}

// An authored environment point may be inside a thin wall. Only inspect a
// small neighbourhood of that endpoint, never redirect a miss to an actor.
export function bindSetContact(ev, instances, specs) {
  if (!ev.muzzle || ev.on) return;
  const dir = ev.target.clone().sub(ev.muzzle);
  const d = dir.length();
  if (d < 1e-5) return;
  const ray = new Raycaster(ev.muzzle, dir.normalize(), Math.max(0, d - .16), d + .16);
  let best;
  instances.forEach((inst, i) => {
    const kind = ev.material ?? prefabSurface(specs[i]);
    if (!kind) return;
    for (const root of inst.objects) {
      root.updateMatrixWorld(true);
      root.traverseVisible(mesh => {
        if (!mesh.isMesh || mesh.isInstancedMesh || mesh.material?.visible === false) return;
        const hit = ray.intersectObject(mesh, false)[0];
        if (!hit?.barycoord || (best && Math.abs(hit.distance-d) >= best.error)) return;
        best = { hit, root, kind, error: Math.abs(hit.distance-d) };
      });
    }
  });
  if (best) {
    ev.material = best.kind;
    attach(ev, best.root, best.hit, dir);
  }
}
