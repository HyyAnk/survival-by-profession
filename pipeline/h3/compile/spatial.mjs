import { approaches, distance, floorPlan, setBarriers, shortestRoute } from "./spatial-route.mjs";
import { stageInventory } from "./spatial-items.mjs";

const round = (n) => +n.toFixed(3);
const yaw = (a, b) => round(Math.atan2(b[0] - a[0], b[1] - a[1]));
const overlap = (a, b, l) => a < l.b && b > l.a;

function unavailable(ctx, id, l) {
  const p = ctx.people.get(id),
    t = ctx.tr.get(id);
  if (!p || !t || !ctx.at.has(id) || p.zombie || p.behind || p.posture || /^(sit|kneel|pin_|lie_)/.test(p.base))
    return true;
  if (p.showAt > l.a || (p.hideAt != null && p.hideAt < l.b)) return true;
  return (
    ctx.isVehBusyAt(id, l.a) ||
    ctx.isVehBusyAt(id, l.b) ||
    t.segs.some((s) => s.arrive > l.a && s.t0 < l.b) ||
    ctx.busy.get(id).some(([a, b]) => overlap(a, b, l)) ||
    t.reach.some((r) => overlap(r.t0, r.t1, l))
  );
}

function movement(ctx, l, barriers) {
  const { actor, spatial: s } = l.direction;
  const start = ctx.at.get(actor),
    target = ctx.at.get(s.to);
  const mark = s.mark && ctx.set.marks.get(s.mark);
  const elevated = (m) => ctx.set.zones.get(m?.zone)?.y0;
  if (elevated(mark) || [actor, s.to].some((id) => elevated(ctx.set.marks.get(ctx.people.get(id)?.mark))))
    return { error: "Only ground-floor routes are supported" };
  if (!target && !mark?.stand) return { error: "Missing floor mark " + s.mark };
  const others = [...ctx.at]
    .filter(([id]) => {
      const p = ctx.people.get(id);
      return (
        id !== actor && id !== s.to && !p?.behind && !(p?.hideAt <= l.a && p?.hideAt != null) && !(p?.showAt > l.b)
      );
    })
    .map(([, point]) => point);
  const floor = floorPlan([...ctx.set.zones.values()], barriers, others, target);
  const goals = target ? approaches(start, target, floor, !!s.give) : [mark.stand.map(round)];
  const path = shortestRoute(start, goals, floor);
  if (!path) return { error: "No clear route to " + (s.to ?? s.mark) };
  if (path.slice(1).some((p, i) => ctx.vehicleBlock(path[i], p, l.a, l.b))) return { error: "Vehicle blocks route" };
  const length = path.slice(1).reduce((sum, p, i) => sum + distance(path[i], p), 0);
  const travel = length < 0.005 ? 0 : Math.max(0.36, length / ctx.speed);
  const hold = s.give ? 1.18 : s.to ? 0.45 : 0.18;
  if (l.b - l.a < travel + hold)
    return { error: "Allow at least " + Math.ceil((travel + hold) * 100) / 100 + " s for approach and contact" };
  return { path, length, travel, mark, target };
}

function walk(ctx, l, move) {
  const id = l.direction.actor,
    { path, length, travel, target, mark } = move;
  const t = ctx.tr.get(id),
    last = path.at(-1);
  let elapsed = 0;
  if (travel)
    for (let i = 1; i < path.length; i++) {
      const t0 = round(l.a + elapsed);
      elapsed += (distance(path[i - 1], path[i]) * travel) / length;
      const end = round(l.a + elapsed);
      if (end > t0) t.segs.push({ t0, clip: "walk", to: path[i], arrive: end, fade: Math.min(0.15, (end - t0) / 2) });
    }
  const arrive = round(l.a + travel);
  t.segs.push({
    t0: arrive,
    clip: "idle_alert",
    yaw: target ? yaw(last, target) : (mark.face ?? yaw(path.at(-2), last)),
    fade: 0.18,
  });
  ctx.at.set(id, last);
  return arrive;
}

function facePair(ctx, l, arrive) {
  const {
    actor,
    spatial: { to },
  } = l.direction;
  const a = ctx.at.get(actor),
    b = ctx.at.get(to);
  const turn = round(Math.max(l.a, arrive - 0.35));
  ctx.tr.get(to).segs.push({ t0: turn, clip: "idle_alert", yaw: yaw(b, a), fade: 0.25 });
  for (const [id, other] of [
    [actor, to],
    [to, actor],
  ]) {
    const look = ctx.tr.get(id).look;
    const start = Math.max(turn, ...look.filter((c) => c.t0 < l.b && c.t1 > turn).map((c) => c.t1));
    if (start < l.b) look.push({ t0: start, t1: l.b, target: { actor: other, point: "head" }, weight: 0.8 });
  }
}

function exchange(ctx, l, arrive, inventory) {
  const { actor, spatial: s } = l.direction;
  const a = ctx.at.get(actor),
    b = ctx.at.get(s.to);
  const unit = [(b[0] - a[0]) / distance(a, b), (b[1] - a[1]) / distance(a, b)];
  const meet = round(arrive + 0.66 * (l.b - arrive));
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  for (const [id, hand, sign] of [
    [actor, s.fromHand, -1],
    [s.to, s.toHand, 1],
  ]) {
    const offset = sign * 0.046;
    const target = [round(mid[0] + unit[0] * offset), 1.21, round(mid[1] + unit[1] * offset)];
    const track = ctx.tr.get(id);
    track.reach.push({
      t0: round(meet - 0.59),
      t1: round(meet + 0.38),
      limb: "hand" + hand,
      target,
      hand: "grip",
      fade: 0.42,
      fadeOut: 0.24,
      lean: 0.18,
    });
    ctx.busy.get(id).push([arrive, l.b]);
  }
  inventory.transfer(actor, s, meet);
  return meet;
}

export function spatialDirector(ctx, lines, props) {
  const inventory = stageInventory(lines, ctx.people, props);
  const barriers = setBarriers(ctx.set.world, ctx.solids);
  const records = [];
  function direct(l, inFight) {
    const { actor, spatial: s } = l.direction;
    const record = { line: l.id, actor, ...s, t0: l.a, t1: l.b };
    records.push(record);
    const reject = (reason) => {
      Object.assign(record, { status: "blocked", reason });
      ctx.gap(ctx.stage, {
        kind: "interaction",
        priority: "story",
        scene: ctx.stage.scene,
        line: l.id,
        what: l.id + " · " + reason,
      });
    };
    if (inFight) return reject("Choreography owns this interval");
    for (const id of [actor, s.to].filter(Boolean))
      if (unavailable(ctx, id, l)) return reject("Missing or unavailable participant " + id);
    const error = s.give && inventory.check(actor, s);
    if (error) return reject(error);
    const move = movement(ctx, l, barriers);
    if (move.error) return reject(move.error);
    const arrive = walk(ctx, l, move);
    if (s.to) facePair(ctx, l, arrive);
    if (s.give) record.contact = exchange(ctx, l, arrive, inventory);
    Object.assign(record, { status: "planned", path: move.path, metres: round(move.length), arrive });
    l.spatialPlan = record;
  }
  return { direct, records, reservations: inventory.reservations };
}
