import { Matrix4, Quaternion, Vector3 } from "../../channel/h3/vendor/three.module.js";
import { fkPose } from "../../channel/h3/engine/motion-ik.js";
import { applyTrackResult } from "../../channel/h3/engine/motion-track.js";

const deg = 180 / Math.PI;
const joints = [
  ["pelvis", "pelvis"], ["lowerSpine", "pelvis", "spine"], ["upperChest", "chest"],
  ["neck", "neck"], ["head", "head"],
  ...["L", "R"].flatMap(s => [
    ["shoulder"+s, "sh"+s], ["elbow"+s, "el"+s], ["hand"+s, "ha"+s],
    ["hip"+s, "hip"+s], ["knee"+s, "kn"+s], ["ankle"+s, "an"+s, "ft"+s],
  ]),
];
// Indices in rig3's A-pose skeleton and their individual local drivers.
// Unlike a world-space speed threshold this distinguishes helper flips
// from an impact, a deliberately fast movement or a cut in the source.
const drivers = [
  [12, "shoulderL"], [13, "shoulderR"], [14, "hipL"], [15, "hipR"],
  [24, "elbowL"], [25, "elbowR"], [26, "handL"], [27, "handR"],
  [28, "kneeL"], [29, "kneeR"], [30, "lowerSpine"], [31, "upperChest"], [32, "head"],
];
export const bodyLimits = Object.freeze({ fkMm: 0.01, fkDeg: 0.01, helperDeg: 30, slowDriverDeg: 5 });

// Select the strongest bound vertex for each helper once per figure.
export function skinProbes(fig) {
  const best = new Map();
  fig.root.traverse(mesh => {
    if (!mesh.isSkinnedMesh || mesh.skeleton.bones.length < 33) return;
    const { skinIndex, skinWeight } = mesh.geometry.attributes;
    for (let i = 0; i < skinIndex.count; i++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) {
        const bone = skinIndex.getComponent(i, k), w = skinWeight.getComponent(i, k);
        if (!mesh.skeleton.bones[bone] || !(w >= 0 && w <= 1)) throw new Error("Invalid skin influence");
        if (w > (best.get(bone)?.weight ?? 0)) best.set(bone, { mesh, i, weight: w });
        sum += w;
      }
      if (Math.abs(sum - 1) > 1e-5) throw new Error("Unnormalized skin weights");
    }
  });
  return drivers.map(([index, driver]) => {
    const probe = best.get(index);
    if (!probe) throw new Error("Unbound helper " + index);
    return { ...probe, helper: probe.mesh.skeleton.bones[index], driver };
  });
}

export function bodyAudit(fig, dims, probes) {
  const inv = new Matrix4(), m = new Matrix4(), p = new Vector3(), q = new Quaternion();
  const previous = probes.map(() => ({ input: new Quaternion(), output: new Quaternion() }));
  const result = { samples: 0, peaks: {}, flags: [] };
  function record(key, value, joint, t) {
    if (!Number.isFinite(value)) throw new Error("Invalid " + key + " on " + joint + " at " + t);
    if (!(key in result.peaks) || value > result.peaks[key].value) result.peaks[key] = { value, joint, t };
    if (value > bodyLimits[key] && !result.flags.includes(key)) result.flags.push(key);
  }
  function sample(t, res) {
    const solved = fkPose(res.pose, dims);
    applyTrackResult(fig, res);
    fig.root.updateMatrixWorld(true);
    inv.copy(fig.root.matrixWorld).invert();
    for (const [joint, position, rotation = position] of joints) {
      m.multiplyMatrices(inv, fig[joint].matrixWorld);
      record("fkMm", 1000 * p.setFromMatrixPosition(m).distanceTo(solved[position + "P"]), joint, t);
      record("fkDeg", deg * q.setFromRotationMatrix(m).angleTo(solved[rotation + "Q"]), joint, t);
    }
    for (let k = 0; k < probes.length; k++) {
      const { mesh, i, helper, driver } = probes[k], prev = previous[k];
      const input = fig[driver].quaternion, output = helper.quaternion;
      mesh.getVertexPosition(i, p);
      if (!Number.isFinite(p.lengthSq()) || !(Math.abs(output.lengthSq() - 1) < 1e-5)) {
        throw new Error("Invalid helper or skin on " + driver + " at " + t);
      }
      if (result.samples && deg * input.angleTo(prev.input) <= bodyLimits.slowDriverDeg) {
        record("helperDeg", deg * output.angleTo(prev.output), driver, t);
      }
      prev.input.copy(input);
      prev.output.copy(output);
    }
    result.samples++;
  }
  return { result, sample };
}
