// framing.mjs --fix on Master Takes (H2-E045 pass C, 2026-12-06).
// A shot fused by fuse-takes (shots.json `stage.take` with `auto: true`) carries the WHOLE take's stage in shots.json: its camera
// keys run on the take clock (e.g. the last key at 32.45 s for a 3 s member). The fixer must never write that camera back into
// the member's part file (the next h2-merge would re-fuse a 30 s camera into a 3 s shot → the cameras jump; E045 P1: 55 cams).
// So a fused member is measured and fixed from its OWN part-file stage + camera (its own clock), which h2-merge fuses again.
// A hand-authored take (`take: [ids]` in the part file, no `auto`) keeps the old path: its master's part-file camera IS the take camera.
//   fixBase(shot, src, orig) → { shot, cam, take }   shot = what to measure, cam = the camera to scale, take = "auto" | "hand" | null
//   camFits(cam, dur)        → false when a camera has keys past the shot's own length (+ 0.05 s): never write such a camera
//   node pipeline/h2/framing-take.mjs   self-test (exit 1 on a failure)
export function fixBase(shot, src, orig) {
  const tk = shot && shot.stage && shot.stage.take;
  const auto = !!(tk && !Array.isArray(tk) && tk.auto);
  if (auto && src && src.stage) {
    return { shot: { ...shot, stage: src.stage }, cam: orig || src.stage.cam || { from: [960, 540, 1] }, take: "auto" };
  }
  return { shot, cam: orig || (shot.stage && shot.stage.cam) || { from: [960, 540, 1] }, take: tk ? "hand" : null };
}

export function camFits(cam, dur) {
  if (!cam || !Array.isArray(cam.keys)) return true;
  return cam.keys.every((k) => Array.isArray(k) && !(+k[0] > dur + 0.05));
}

if (process.argv[1] && /framing-take\.mjs$/.test(process.argv[1])) {
  const assert = (await import("node:assert/strict")).default;
  let n = 0; const ok = (name, fn) => { fn(); n++; console.log(`  ok ${name}`); };
  const takeCam = { keys: [[0, [900, 500, 1.2]], [14.2, [950, 520, 1.3]], [32.45, [1000, 540, 1.1]]] };
  const ownCam = { from: [980, 530, 1.25], to: [990, 530, 1.3] };
  const member = { id: "b", start: 14, end: 17, stage: { plate: "p", cam: takeCam, time: { offset: 14, dur: 32.45 }, take: { master: "a", idx: 1, count: 6, offset: 14, dur: 32.45, ids: ["a", "b"], auto: true }, actors: [{ key: "x" }] } };
  const src = { id: "b", stage: { plate: "p", cam: ownCam, actors: [{ key: "x" }] } };
  ok("fused member: measured + fixed from its own part-file stage and camera", () => {
    const r = fixBase(member, src, null);
    assert.equal(r.take, "auto"); assert.equal(r.cam, ownCam); assert.equal(r.shot.stage, src.stage); assert.equal(r.shot.end, 17);
  });
  ok("fused member: the _preframe camera wins (re-runs start from the plan)", () => {
    const pre = { from: [970, 530, 1.4] }; assert.equal(fixBase(member, src, pre).cam, pre);
  });
  ok("hand-authored take + plain shot: the shots.json camera as before", () => {
    const hand = { ...member, stage: { ...member.stage, take: { master: "a", idx: 0, offset: 0, dur: 32.45 } } };
    assert.equal(fixBase(hand, src, null).cam, takeCam); assert.equal(fixBase(hand, src, null).take, "hand");
    const plain = { id: "c", start: 0, end: 3, stage: { plate: "p", cam: ownCam } };
    assert.equal(fixBase(plain, { stage: plain.stage }, null).take, null);
  });
  ok("a take-clock camera never fits a 3 s member; its own camera does", () => {
    assert.equal(camFits(takeCam, 3), false); assert.equal(camFits(ownCam, 3), true); assert.equal(camFits({ keys: [[0, [1, 1, 1]], [3.02, [1, 1, 1]]] }, 3), true);
  });
  console.log(`framing-take self-test: ${n} ok`);
}
