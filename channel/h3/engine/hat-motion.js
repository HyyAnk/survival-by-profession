import { Quaternion, Vector3, MathUtils } from "../vendor/three.module.js";
import { solveArm } from "./motion-ik.js";
import { createLooseHat } from "./rig3.js";
import { hatBody, hatFlight } from "./hat-flight.js";
import { REACH, LIFT, RELEASE } from "./hat-cue.js";

const smooth = MathUtils.smoothstep;
const Y = new Vector3(0,1,0);
const sign = side => side === "L" ? 1 : -1;

function headPose(fig, cue, dt) {
  const p = fig.head.getWorldPosition(new Vector3());
  const q = fig.head.getWorldQuaternion(new Quaternion());
  if (cue.mode === "remove" && dt > 0) {
    const lift = smooth(dt,0,.29), forward = smooth(dt,.15,LIFT);
    const offset = new Vector3(sign(cue.side)*.105*forward,.172*lift-.122*forward,.045*lift+.315*forward);
    p.add(offset.applyQuaternion(q).multiplyScalar(fig.root.scale.x));
    q.multiply(new Quaternion().setFromAxisAngle(Y,sign(cue.side)*.22*forward));
  }
  return {p,q};
}

// Solve in chest space using the actor's actual bone lengths. The palm continues
// the forearm to the side of the brim, leaving the face and eyes unobstructed.
function grasp(fig, cue, pose, dt) {
  const side = cue.side, s = sign(side);
  const shoulder = fig["shoulder"+side], elbow = fig["elbow"+side], hand = fig["hand"+side];
  const weight = smooth(dt,-REACH,-.035) * (1-smooth(dt,LIFT,LIFT+RELEASE));
  const radius = cue.key === "hardhat" ? .228 : cue.key === "chefHat" ? .21 : .203;
  const grip = new Vector3(s*radius,.099,.088).applyQuaternion(pose.q)
    .multiplyScalar(fig.root.scale.x).add(pose.p);
  const target = fig.upperChest.worldToLocal(grip);
  const pole = new Vector3(s*.86,-.18,.38);
  const solution = solveArm(shoulder.position,target,pole,elbow.position.length(),hand.position.length()+.064);
  shoulder.quaternion.slerp(solution.q,weight);
  elbow.quaternion.slerp(new Quaternion().setFromAxisAngle(new Vector3(1,0,0),solution.elbow),weight);
  hand.quaternion.slerp(new Quaternion(),weight);
  if (weight > .35) fig.setHandSide(side,dt >= -.07 && dt < LIFT ? "grip" : "cup");
}

// Bake once before the director starts sampling shots. Evaluation is stateless
// across backwards seeks and the dropped model lives outside the actor hierarchy.
export function stageHats({spec, scene, figures, cinematic, evaluate, floorAt}) {
  const tracks = [];
  for (const cue of spec.hatMotions ?? []) {
    const model = createLooseHat(cue.look,cinematic);
    model.name = cue.id;
    const body = hatBody(model,cue,floorAt(cue));
    scene.add(model);
    if (cue.resting) { body.settle(); continue; }
    const fig = figures.get(cue.actor);
    const held = cue.mode === "remove" ? LIFT : 0;
    const release = cue.at+held;
    evaluate(release);
    const flight = hatFlight(body,headPose(fig,cue,held),cue);
    tracks.push(t => {
      const dt = t-cue.at;
      model.visible = dt >= 0;
      if (!model.visible) body.settle();
      if (dt >= held) flight(dt-held);
      if (!held || dt < -REACH || dt >= LIFT+RELEASE || !fig.root.visible) return;
      const pose = headPose(fig,cue,Math.min(dt,LIFT));
      if (dt >= 0 && dt < held) {
        model.position.copy(pose.p);
        model.quaternion.copy(pose.q);
      }
      grasp(fig,cue,pose,dt);
    });
  }
  return t => { for (const apply of tracks) apply(t); };
}
