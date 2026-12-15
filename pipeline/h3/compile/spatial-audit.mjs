// Inspect the final animation after automatic prop, blocking and camera passes.
import { evalTrack, worldJoints } from "../../../channel/h3/engine/motion-track.js";
import { posedTracks } from "./cinematic-view.mjs";

function checkOwner(scene, r) {
  const items = (scene.items ?? []).filter((item) => item.name === r.give);
  if (items.length !== 1) return false;
  const timeline = items[0].attach ?? [];
  const before = timeline.findLast((step) => step.t < r.contact);
  const after = timeline.findLast((step) => step.t <= r.contact);
  return (
    before?.mode === "hand" &&
    before.actor === r.actor &&
    before.hand === r.fromHand &&
    after?.mode === "hand" &&
    after.actor === r.to &&
    after.hand === r.toHand &&
    after.t === r.contact
  );
}

export function auditTransfers(scene, cast, world, records) {
  const transfers = records.filter((r) => r.status === "planned" && r.give);
  if (!transfers.length) return;
  const tracks = posedTracks(scene, cast, world);
  function wrist(id, hand, t) {
    const track = tracks.get(id);
    if (track) return worldJoints(track, evalTrack(track, t))["ha" + hand + "P"];
  }
  for (const r of transfers) {
    const issues = [];
    if (!checkOwner(scene, r)) issues.push("Check object ownership at contact");
    if (
      !scene.camera.shots.some(
        (s) => s.t0 <= r.contact && s.t1 > r.contact && [r.actor, r.to].every((id) => s.subjects?.includes(id)),
      )
    )
      issues.push("Check both actors in the contact shot");
    const a = wrist(r.actor, r.fromHand, r.contact),
      b = wrist(r.to, r.toHand, r.contact);
    // The reference points are wrist joints, not the surfaces of the hands.
    const d = a && b ? a.distanceTo(b) : NaN;
    if (Number.isFinite(d)) r.wristMetres = +d.toFixed(3);
    if (!(d <= 0.18)) issues.push("Check hand reach at contact");
    if (issues.length) {
      r.status = "review";
      r.reason = issues.join(" · ");
    }
  }
}
