import { Box3, Group, Vector3 } from "../../channel/h3/vendor/three.module.js";
import { fittedShoe } from "../../channel/h3/engine/shoe-skin.js";
import { terrainRel } from "../../channel/h3/engine/motion-terrain.js";
import { loadShoe } from "./foot-fixture.mjs";

export const limits = Object.freeze({ rimMm: 5, sinkMm: 3, driftMm: 5, popDeg: 14 });
const up = new Vector3(0, 1, 0);

// Use actual GLB vertices, independent of the solver's footprint approximation.
// Only four extrema are needed to locate the centre of the cuff in shin space.
export async function shoeProbe() {
  const parts = await loadShoe();
  const shin = new Group(), ankle = new Group();
  shin.add(ankle);
  const shoe = fittedShoe(parts, ankle);
  ankle.add(shoe);
  const [sole, upper] = shoe.children;
  const p = upper.geometry.attributes.position;
  const rim = [];
  for (let i = 0; i < p.count; i++) if (p.getY(i) >= 0.083) rim.push(i);
  if (!rim.length) throw new Error("shoe.glb has no collar above 83 mm");
  const extrema = ["getX", "getZ"].flatMap(key => {
    rim.sort((a, b) => p[key](a) - p[key](b));
    return [rim[0], rim.at(-1)];
  });
  const box = new Box3(), v = new Vector3();
  return {
    sole: sole.geometry.attributes.position,
    rimOffset(pitch, roll) {
      ankle.rotation.set(pitch, 0, roll);
      shin.updateMatrixWorld(true);
      box.makeEmpty();
      for (const i of extrema) box.expandByPoint(upper.getVertexPosition(i, v).applyQuaternion(ankle.quaternion));
      box.getCenter(v);
      return Math.hypot(v.x, v.z);
    },
  };
}

function penetration(track, res, world, side, sole) {
  const ankle = world["an" + side + "P"], q = world._F["ft" + side + "Q"];
  const scale = track.dims.scale, root = res.root;
  const ladder = track.segs.find(seg => seg.clip.name === res.clip && seg.lad)?.lad;
  const p = new Vector3();
  let depth = 0;
  for (let i = 0; i < sole.count; i++) {
    p.fromBufferAttribute(sole, i).applyQuaternion(q).multiplyScalar(scale);
    if (track.terrain) p.applyAxisAngle(up, root.yaw);
    p.add(ankle);
    const ground = res.pose._rideFloor ?? (track.terrain ? terrainRel(track, root, p.x, p.z) : 0);
    const floor = (root.y ?? 0) + ground * scale;
    // While gripping rungs the root travels vertically above the actual floor.
    const onRung = ladder && (res.reaching?.["foot" + side]?.w > 0 || res.clip.startsWith("climb_"));
    depth = Math.max(depth, (onRung ? ladder.base : floor) - p.y);
  }
  return depth;
}

export function footAudit(track, probe) {
  const peaks = Object.fromEntries(Object.keys(limits).map(k => [k, { value: 0 }]));
  const last = {}, steps = { L: [], R: [] };
  const result = { peaks, samples: 0, lockedPairs: 0, flags: [] };
  function record(key, value, side, t) {
    if (!Number.isFinite(value)) throw new Error(`Invalid ${key} on ${side} at ${t}s`);
    if (value <= peaks[key].value) return;
    peaks[key] = { value, side, t };
    if (value > limits[key] && !result.flags.includes(key)) result.flags.push(key);
  }
  return { result, sample(t, res, world) {
    result.samples++;
    for (const s of ["L", "R"]) {
      const angle = res.pose.n["ankle" + s], roll = res.pose.n["ankleRoll" + s] ?? 0;
      const at = world["an" + s + "P"];
      const held = res.feet[s].w > 0.999 && !res.feet[s].stepping && !(res.reaching?.["foot" + s]?.w > 0);
      record("rimMm", probe.rimOffset(angle, roll) * track.dims.scale * 1000, s, t);
      record("sinkMm", penetration(track, res, world, s, probe.sole) * 1000, s, t);
      const prev = last[s];
      if (prev) {
        if (held && prev.held) {
          result.lockedPairs++;
          record("driftMm", 1000 * Math.hypot(at.x - prev.at.x, at.z - prev.at.z), s, t);
        }
        const history = steps[s];
        history.push({ t, deg: Math.hypot(angle - prev.angle, roll - prev.roll) * 180 / Math.PI });
        if (history.length === 3) {
          const [a, b, c] = history;
          if (b.deg > 2.2 * Math.max(a.deg, c.deg) + 7) record("popDeg", b.deg, s, b.t);
          history.shift();
        }
      }
      last[s] = { angle, roll, at, held };
    }
  } };
}
