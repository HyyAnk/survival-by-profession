import { cinematicView } from "./cinematic-view.mjs";
import { project } from "../projection.mjs";
import { axisSide } from "../../../channel/h3/engine/camera-kit.js";

const overlap = (s, a, b) => s.t0 < b && s.t1 > a;
const round = (n) => +n.toFixed(3);
const angle = (a, b) => Math.acos(Math.cos(a - b));

// Approximate an upright extra by head and torso, in the same 16:9 projection as the camera gate.
function body(cam, point, radius, id) {
  const h = project(cam, point);
  return h && { ...h, id, r: radius * h.ky };
}
function visible(h, others) {
  return (
    h &&
    Math.abs(h.x) + (h.r * 9) / 16 <= 0.99 &&
    Math.abs(h.y) + h.r <= 0.99 &&
    !others.some(
      (o) =>
        o &&
        o.id !== h.id &&
        o.z < h.z - 0.12 &&
        (Math.abs(o.x - h.x) * 16) / 9 < o.r * 0.91 &&
        h.y <= o.y + 0.88 * o.r &&
        h.y >= o.y - 3.6 * o.r,
    )
  );
}

export function shotChecks(scene, lines, records, performances) {
  return scene.camera.shots.map((shot, shotIndex) => {
    const checks = [];
    if (shot.frame?.vehicle || shot.emphasis === "detail") return checks;
    const add = (code, s) => {
      const a = Math.max(s.t0, shot.t0),
        b = Math.min(s.t1, shot.t1);
      if (b - a < 0.25) return;
      checks.push({ code, shot: shotIndex, line: s.line, actor: s.actor, t0: a, t1: b });
    };
    for (const s of scene.speech ?? []) if (shot.subjects?.includes(s.actor)) add("SPEAKER", s);
    for (const p of performances)
      if (
        p.status !== "blocked" &&
        shot.subjects?.includes(p.actor) &&
        (p.role === "reaction" || shot.intent === "reaction")
      )
        add("REACTION", p);
    for (const r of records) {
      if (r.status !== "planned" || r.action !== "listen" || !(r.responders < r.count)) continue;
      const l = lines.find((l) => l.id === r.line);
      if (!l || !overlap(shot, l.a, l.b) || !(shot.t0 <= r.ready && r.ready < shot.t1)) continue;
      checks.push({
        code: "LISTENERS",
        shot: shotIndex,
        line: r.line,
        actor: r.actor,
        group: r.id,
        expected: r.responders,
        t0: r.ready,
        t1: Math.min(shot.t1, l.b, r.ready + 2.5),
      });
    }
    return checks;
  });
}

export function filmView(scene, cast, world, sim) {
  const view = cinematicView(scene, cast, world);
  const actors = Object.keys(scene.actors);
  function frame(shot, t) {
    const cam = view.camera(shot, t);
    if (!cam) return null;
    const figures = [];
    for (const id of actors) {
      const p = view.pose(id, t);
      if (p) figures.push(body(cam, p.head, p.radius, id));
    }
    const extras = [];
    for (const m of sim?.members ?? []) {
      if (t < m.t0) continue;
      const q = sim.evalMember(m.idx, t);
      if (!q.visible || !q.alive || q.fallAge >= 0) continue;
      const head = body(cam, [q.x, q.y + 1.5 * m.height, q.z], 0.215 * m.height, m.idx);
      if (head) figures.push(head);
      extras.push({ m, q, head });
    }
    return { figures, extras };
  }
  function measure(shot, c) {
    const turns = c.code === "LISTENERS",
      seen = new Set(),
      changed = new Set(),
      firstSight = new Set();
    let hits = 0;
    const samples = Math.max(3, Math.min(48, Math.ceil((c.t1 - c.t0) * 5)));
    for (let i = 0; i < samples; i++) {
      const t = c.t0 + ((c.t1 - c.t0) * (i + 0.5)) / samples;
      const f = frame(shot, t);
      if (!f) continue;
      if (turns && c.t1 > c.t0) {
        for (const { m, q, head } of f.extras) {
          if (m.crowdId !== c.group || angle(q.yaw, sim.evalMember(m.idx, c.t0).yaw) < Math.PI / 6) continue;
          changed.add(m.idx);
          if (visible(head, f.figures)) {
            if (firstSight.has(m.idx)) seen.add(m.idx);
            firstSight.add(m.idx);
          }
        }
      } else if (
        visible(
          f.figures.find((p) => p?.id === c.actor),
          f.figures,
        )
      )
        hits++;
    }
    const share = turns ? seen.size / c.expected : hits / samples;
    const ok = turns ? seen.size === c.expected && changed.size === c.expected : share >= 0.8;
    return {
      ...c,
      samples,
      visible: turns ? seen.size : hits,
      ...(turns ? { turned: changed.size } : {}),
      share: round(share),
      ok,
    };
  }
  function preservesAxis(a, b) {
    if (a.subjects.length !== 2) return true;
    const t = (a.t0 + a.t1) / 2;
    const side = (s) => axisSide(a.subjects, view.camera(s, t), view.pose, t);
    return !side(a) || side(a) === side(b);
  }
  return { measure, preservesAxis };
}
