// Shafts that go in and stay (owner 2026-12-10, "bị ghim / xuyên", docs/h3-death-kinds.md): an arrow, a bolt, a spear,
// a javelin, a stake, a rebar, a pitchfork flies from where it was let go (`launch` → `t`), goes through the head / the
// body / a thigh and stays in — riding on that bone from then on (a body pinned to a wall hangs on it; one pinned to the
// ground keeps it standing out of it). Cartoon, never gory: no blood, no wound — the shaft is the story.
//
// How: track.impales = [{ t, launch, from, item, zone, side, pin, arc }] (motion-track.js `impale` contacts). At mount the
// figure is posed at t: the point it goes in at (the middle of the head / the chest / the thigh), its line from `from`,
// how far the point comes out beyond (into a wall or the ground when it is pinned). The stuck copy is a child of the
// bone (so it follows every move after); the flying copy lives in the scene until t. A pure function of t.
import * as THREE from "../vendor/three.module.js";
import { evalTrack, applyTrackResult } from "./motion-track.js";
import { clamp } from "./motion.js";

// the code-drawn shafts: length, radius, point length, colours (the arrow, the bolt and the pitchfork come from the kit)
const CODE = {
  spear: { len: 1.9, r: 0.018, tip: 0.2, tipR: 0.034, col: 0x6b4a2f, tipCol: 0xb8bcc0 },
  javelin: { len: 2.2, r: 0.014, tip: 0.14, tipR: 0.022, col: 0xc9c2b0, tipCol: 0x9aa0a6 },
  stake: { len: 1.1, r: 0.03, tip: 0.2, tipR: 0.03, col: 0xa07a4c, tipCol: 0xa07a4c },
  rebar: { len: 1.4, r: 0.02, tip: 0.02, tipR: 0.02, col: 0x6e4a36, tipCol: 0x6e4a36 },
};
// (id, params, [x/y, z] scale: the heads are big — a shaft is drawn longer and thicker than life, or the head hides it)
const KIT = { arrow: ["bow", { variant: "arrow" }, [2.2, 1.5]], bolt: ["bow", { variant: "arrow" }, [2.4, 1.35]], pitchfork: ["pole_tool", { variant: "pitchfork" }, [1, 1]] };
const _q = new THREE.Quaternion(), _z = new THREE.Vector3(0, 0, 1), _m = new THREE.Matrix4();

/** A shaft as a group: its point at the origin, pointing +Z (it lies along −Z behind the point). */
function codeShaft(spec, mat) {
  const g = new THREE.Group();
  const shaft = new THREE.CylinderGeometry(spec.r, spec.r, spec.len - spec.tip, 8).rotateX(Math.PI / 2).translate(0, 0, -spec.tip - (spec.len - spec.tip) / 2);
  const tip = new THREE.ConeGeometry(spec.tipR, spec.tip, 8).rotateX(Math.PI / 2).translate(0, 0, -spec.tip / 2);
  for (const [geo, col] of [[shaft, spec.col], [tip, spec.tipCol]]) {
    const m = new THREE.Mesh(geo, mat(col));
    m.castShadow = true;
    g.add(m);
  }
  return g;
}
/** A kit item turned into a shaft: its farthest +Z point at the origin (the item frame points +Z). */
function kitShaft(item, [xy, zScale]) {
  const g = new THREE.Group(), inner = item.group;
  inner.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner);
  inner.position.set(-(box.min.x + box.max.x) / 2, -(box.min.y + box.max.y) / 2, -box.max.z);
  g.add(inner);
  g.scale.set(xy, xy, zScale);
  inner.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

/** createImpales({ scene, figures, tracks, toonGrad }) -> { apply(t) } | null (no track has one: nothing is built) */
export async function createImpales({ scene, figures, tracks, toonGrad = null }) {
  const evs = [];
  for (const [id, track] of tracks) if (figures.get(id) && track.impales && track.impales.length) for (const ev of track.impales) evs.push({ id, track, ev });
  if (!evs.length) return null;
  const mats = new Map();
  const mat = (hex) => {
    if (!mats.has(hex)) mats.set(hex, toonGrad ? new THREE.MeshToonMaterial({ color: hex, gradientMap: toonGrad }) : new THREE.MeshStandardMaterial({ color: hex, roughness: 0.6 }));
    return mats.get(hex);
  };
  let kit = null;
  if (evs.some((e) => KIT[e.ev.item])) {
    const items = await import("./items.js");
    const lib = await items.loadItemKit(new URL("../../atlas/kit/", import.meta.url).href);
    kit = (name) => {
      const [id, params, zs] = KIT[name];
      return kitShaft(items.makeItem(lib, id, { params, toonGrad }), zs);
    };
  }
  const make = (name) => (KIT[name] && kit ? kit(name) : codeShaft(CODE[name] || CODE.spear, mat));

  const list = [];
  for (const { id, track, ev } of evs) {
    const fig = figures.get(id), D = track.dims;
    const res = evalTrack(track, ev.t);
    applyTrackResult(fig, res);
    fig.root.updateMatrixWorld(true);
    const sc = fig.root.getWorldScale(new THREE.Vector3()).x;
    const pos = (b) => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld);
    // where it goes in: the middle of the head / the chest / the thigh, and how thick the body is there
    let bone, mid, half;
    if (ev.zone === "head") {
      bone = fig.head;
      mid = pos(bone); // (the skull sits on the head joint)
      half = (D.headR ?? 0.215) * sc * 0.9;
    } else if (ev.zone === "leg") {
      const hip = ev.side === "L" ? fig.hipL : fig.hipR, knee = ev.side === "L" ? fig.kneeL : fig.kneeR;
      bone = hip;
      mid = pos(hip).lerp(pos(knee), 0.5);
      half = (D.limbR ?? 0.045) * sc * 1.4;
    } else {
      bone = fig.upperChest;
      mid = pos(bone).lerp(pos(fig.neck), 0.45);
      half = (D.chestR ?? 0.13) * sc;
    }
    const from = new THREE.Vector3(...ev.from);
    const dir = mid.clone().sub(from).normalize();
    // how far the point comes out: a little; into the wall; down into the ground
    let out = half + 0.12;
    if (ev.pin === "wall") out = half + 0.06 + 0.07;
    if (ev.pin === "ground" && dir.y < -0.15) out = Math.max(half + 0.12, (mid.y - (res.root?.y || 0)) / -dir.y + 0.1);
    const tip = mid.clone().addScaledVector(dir, out);
    const world = new THREE.Matrix4().compose(tip, _q.setFromUnitVectors(_z, dir).clone(), new THREE.Vector3(1, 1, 1));
    // the stuck one: on the bone (its local transform taken in the pose at t)
    const stuck = make(ev.item);
    stuck.matrixAutoUpdate = false;
    const stuckInner = new THREE.Group();
    stuckInner.add(stuck);
    stuck.updateMatrix();
    stuckInner.matrixAutoUpdate = false;
    stuckInner.matrix.copy(new THREE.Matrix4().copy(bone.matrixWorld).invert().multiply(world));
    stuckInner.visible = false;
    bone.add(stuckInner);
    // the flying one
    const fly = make(ev.item);
    fly.matrixAutoUpdate = false;
    fly.visible = false;
    scene.add(fly);
    list.push({ ev, stuck: stuckInner, fly, from, tip, dir });
  }
  const p = new THREE.Vector3(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  return {
    apply(t) {
      for (const s of list) {
        const { ev } = s;
        s.stuck.visible = t >= ev.t;
        const flying = t >= ev.launch && t < ev.t;
        s.fly.visible = flying;
        if (!flying) continue;
        // a straight line (an arrow, a bolt) or a low arc (a thrown spear): its point leads, it points where it goes
        const u = clamp((t - ev.launch) / Math.max(1e-3, ev.t - ev.launch), 0, 1), L = s.tip.distanceTo(s.from), h = (ev.arc || 0) * L;
        p.copy(s.from).lerp(s.tip, u).addScaledVector(up, h * 4 * u * (1 - u));
        v.copy(s.tip).sub(s.from).addScaledVector(up, h * 4 * (1 - 2 * u)).normalize();
        s.fly.matrix.compose(p, _q.setFromUnitVectors(_z, v), one);
        s.fly.matrixWorldNeedsUpdate = true;
      }
    },
  };
}
