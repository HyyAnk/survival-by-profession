// New cameras stay on the same side of the actor axis as the incoming two-shot.
import { lensFov } from "../../../channel/h3/engine/cutaway.js";
const round = (n) => +n.toFixed(3);
const rad = (n) => (n * Math.PI) / 180;
const angle = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]);
export function insert(view, base, r, window) {
  const t = r.contact,
    a = view.pose(r.actor, t),
    b = view.pose(r.to, t);
  if (!a || !b) return null;
  const cam = view.camera(base, t);
  if (!cam) return null;
  const wrists = [a[r.fromHand], b[r.toHand]];
  if (Math.hypot(...wrists[0].map((v, i) => v - wrists[1][i])) > 0.18) return null;
  const look = wrists[0].map((v, i) => round((v + wrists[1][i]) / 2 - (i === 1 ? 0.165 : 0)));
  const axis = angle(b.head, a.head);
  const side = Math.sign(Math.sin(angle(look, cam.pos) - axis));
  if (!side) return null;
  for (const turn of [90, 76, 104, 62, 118])
    for (const lens of [50, 35, 28]) {
      const az = axis + side * rad(turn),
        distance = 0.98 / (2 * Math.tan(rad(lensFov(lens)) / 2));
      const pos = [look[0] + Math.sin(az) * distance, look[1] + 0.25, look[2] + Math.cos(az) * distance].map(round);
      const shot = {
        t0: window.t0,
        t1: window.t1,
        pos0: pos,
        pos1: pos,
        look0: look,
        look1: look,
        lens,
        subjects: [r.actor, r.to],
        intent: "detail",
        emphasis: "detail",
        beat: "Transfer " + r.give,
        cinematic: { line: r.line, role: "detail", prop: r.give },
      };
      const span = view.hands(shot, r);
      if (span) return { shot, axis, side, span };
    }
  return null;
}

export function receiver(view, scene, base, r, detail) {
  const t0 = detail.shot.t1,
    t1 = base.t1;
  if (scene.speech?.some((s) => s.t0 < t1 && s.t1 > t0 && s.actor !== r.to) || t1 - t0 > 3.5) return null;
  for (const turn of [45, 58, 70])
    for (const lens of [40, 35, 28]) {
      const from = (detail.axis * 180) / Math.PI + detail.side * turn;
      const frame = {
        on: r.to,
        from: round(from),
        axis: [r.actor, r.to],
        size: 1.52,
        shift: [detail.side * 0.18, -0.49],
      };
      const shot = {
        t0,
        t1,
        frame,
        lens,
        follow: "still",
        subjects: [r.to],
        intent: "reaction",
        cinematic: { line: r.line, role: "reaction", focus: r.to },
      };
      if (view.readable(shot, r.to)) return shot;
    }
  return null;
}
