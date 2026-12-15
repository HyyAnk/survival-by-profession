import * as THREE from "../vendor/three.module.js";
import "../engine/clips/index.js";
import { createFigure3 } from "../engine/rig3.js";
import { setPistolHolstered } from "../engine/rig.js";
import { dimsFromFig } from "../engine/motion-ik.js";
import { applyTrackResult, compileTrack, evalTrack } from "../engine/motion-track.js";
import { applyProps, attachLongGun } from "../engine/motion-props.js";
import { createSceneItems, FIST } from "../engine/items.js";
import { reviewTimeline } from "./prop-timeline.js";
import { bodyProbes, checkPropFrame, handOwners, propHull } from "../engine/prop-audit.js";

const outfits = {
  survivor: { hoodie: "#526373", cap: "#273744", backpack: "#77563b" },
  uniform: { shirt: "#36566c", vest: "#202e3a", helmet: "#2c3d45" },
  coat: { coat: "#815c46", hair: "crop", hairColor: "#302821" },
};

function addSeat(stage) {
  const material = new THREE.MeshStandardMaterial({ color: 0x555e63, roughness: 0.86 });
  const box = (w, h, d, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    stage.add(mesh);
  };
  box(0.48, 0.055, 0.44, 0, 0.393, -0.36);
  for (const x of [-0.195, 0.195]) for (const z of [-0.54, -0.18]) box(0.037, 0.37, 0.037, x, 0.185, z);
}

function motion(config, timeline, fig, weapon, rawProps) {
  return compileTrack(
    {
      segs: [{ t0: 0, clip: config.base, treadmill: true }],
      rawProps,
      carry: false,
      propMood: config.mood || undefined,
      layers: timeline.layers(rawProps),
    },
    { dims: dimsFromFig(fig), duration: 6, weapon, seed: 1.3 },
  );
}

function hullsOf(group) {
  const boxes = [];
  group.traverseVisible((node) => {
    if (!node.isMesh) return;
    boxes.push(propHull(node));
  });
  return boxes;
}

function inspect(fig, entry, state, group, time, previous, result, layers, otherHand) {
  const points = [];
  const anchors = entry?.item.anchorNodes;
  const sides = entry?.spec.id === "riot_shield" ? (entry.active?.hand ? ["L"] : []) : state.twoHand || result.pose.n.suppK > 0.5 ? ["R", "L"] : [state.hand];
  for (const side of sides) {
    const joint = fig["hand" + side];
    const palm = joint.localToWorld(new THREE.Vector3(...FIST[side]));
    const key =
      (side === state.hand && anchors?.[state.grip] ? state.grip : null) ||
      (anchors?.lift_l ? (side === "R" ? "lift_l" : "lift_r") : side === "L" && anchors?.grip_l ? "grip_l" : "grip_r");
    const anchor = anchors?.[key]?.getWorldPosition(new THREE.Vector3());
    points.push({ palm, anchor, side, wrist: joint.quaternion.clone(), settled: time >= state.t + state.blend });
  }
  const center = group.getWorldPosition(new THREE.Vector3());
  const flags = checkPropFrame({
    owners: handOwners(layers, time),
    contacts: points,
    hulls: hullsOf(group),
    probes: bodyProbes(fig, otherHand && fig["hand" + otherHand].localToWorld(new THREE.Vector3(...FIST[otherHand]))),
    center,
    time,
    previous,
  });
  if (anchors?.arm_l && state.mode === "hand" && time >= state.t + state.blend) {
    const pad = anchors.arm_l.getWorldPosition(new THREE.Vector3());
    const arm = new THREE.Line3(fig.elbowL.getWorldPosition(new THREE.Vector3()), fig.handL.getWorldPosition(new THREE.Vector3()));
    const gap = arm.closestPointToPoint(pad, true, new THREE.Vector3()).distanceTo(pad);
    if (gap > 0.044 || gap < 0.02) flags.push("cuff");
  }
  return { points, flags, center, time };
}

export function makeReviewScene(config, shared, kit) {
  const { item, outfit } = config;
  const stage = new THREE.Group();
  const pistol = item === "pistol",
    long = item === "carbine";
  const weapon = pistol ? "pistol" : long ? "longgun" : null;
  const fig = createFigure3({ ...outfits[outfit], trousers: "#263440", shoes: "#392e2a", pistol }, shared);
  stage.add(fig.root);
  if (config.base === "sit_chair") addSeat(stage);
  if (long) attachLongGun(fig, true);
  if (pistol) setPistolHolstered(fig, false);
  const timeline = reviewTimeline(config);
  const items = weapon
    ? null
    : createSceneItems({
        sceneSpec: { items: timeline.items },
        figures: new Map([["actor", fig]]),
        scene: stage,
        itemKit: kit,
        toonGrad: shared.toonGrad,
      });
  const current = motion(config, timeline, fig, weapon, false);
  const previous = [];
  let original;
  function sample(time, before = false) {
    if (before) original ??= motion(config, timeline, fig, weapon, true);
    const track = before ? original : current;
    const result = evalTrack(track, time);
    applyTrackResult(fig, result);
    applyProps(fig, result);
    fig.setHands(result.hands);
    fig.setExpr(result.expr || "calm");
    stage.updateMatrixWorld(true);
    items?.update(time);
    items?.applyTwoHandAndHands(time, new Map(), new Map());
    stage.updateMatrixWorld(true);
    const reports = timeline.items.map(({ attach }, i) => {
      const entry = items?.entries[i];
      const group = entry?.wrapper || fig.pistolGroup || fig.longGun;
      const state = attach.findLast((s) => s.t <= time);
      const otherHand = timeline.items[1 - i]?.attach.findLast((s) => s.t <= time)?.hand;
      const report = inspect(fig, entry, state, group, time, before ? null : previous[i], result, track.layers, otherHand);
      if (!before) previous[i] = { time, center: report.center };
      return report;
    });
    if (reports.length === 1) return reports[0];
    return {
      time,
      center: reports[0].center,
      points: reports.flatMap((r) => r.points),
      flags: [...new Set(reports.flatMap((r) => r.flags))],
    };
  }
  return { stage, sample };
}
