// Episode-local, chronological state. Skipped stages must prove the same input chain.
import { rememberShields } from "./shield.mjs";
import { createHash } from "node:crypto";
import { performers } from "../bridge/beats.mjs";
const hash = (data) => createHash("sha256").update(JSON.stringify(data)).digest("hex");
const isolated = (bar) => !!(bar.memory || bar.cold || bar.exhibit || bar.prologue || bar.recap);
const empty = () => ({ expressions: [], props: [] });

function update(opening, performances, spatial, scene) {
  const faces = new Map(opening.expressions.map((s) => [s.actor, s]));
  const items = new Map(opening.props.map((s) => [s.prop, s]));
  for (const { actor, line, pose, intensity, persist, status } of performances) {
    if (!persist || status === "blocked" || spatial.some((r) => r.line === line && r.status !== "planned")) continue;
    if (persist === "clear") faces.delete(actor);
    else faces.set(actor, { actor, line, pose, intensity: intensity ?? 1, persist, scene });
  }
  for (const r of spatial) {
    if (!r.give || r.status !== "planned") continue;
    items.set(r.give, { prop: r.give, actor: r.to, hand: r.toHand, line: r.line, scene });
  }
  return { expressions: [...faces.values()], props: [...items.values()] };
}

// Reconcile named items from confirmed transfers before spatial planning. Never evict another item.
export function restoreHands(people, staged, states, props, issue) {
  for (const state of states) {
    const { actor, prop, hand } = state,
      story = props.find((p) => p.prop === prop);
    const recipient = people.get(actor),
      dest = recipient?.hands;
    const source = [];
    for (const p of people.values())
      for (const side of ["L", "R"]) if (p.hands?.props?.[side] === prop) source.push({ p, side });
    const already = source.length === 1 && source[0].p === recipient && source[0].side === hand;
    if (
      !story ||
      source.length > 1 ||
      (recipient && (!dest || recipient.zombie)) ||
      [...people.values()].some((p) => p.hands?.stowed?.some((s) => s.prop === prop)) ||
      dest?.both ||
      (dest?.[hand] && (!already || dest[hand] !== story.id)) ||
      source.some(
        ({ p, side }) =>
          p.hands.both ||
          p.hands[side] !== story.id ||
          (!already && staged.some((s) => (s.who ?? "you") === p.id && (s.hand === side || s.hand === "both"))),
      )
    ) {
      issue(state, "Check hand or stage conflict for " + prop);
      continue;
    }
    if (already) continue;
    for (const { p, side } of source) {
      p.hands[side] = null;
      delete p.hands.props[side];
      if (p.hands.variants) delete p.hands.variants[side];
    }
    if (!dest) continue; // owner is off screen
    dest[hand] = story.id;
    (dest.props ??= {})[hand] = prop;
    (dest.variants ??= {})[hand] = story.variant;
  }
}

export function performanceMemory(episode) {
  let current = empty(),
    day = null;
  let fingerprint = hash(["performance/1", episode.episode_id, episode.front, episode.h3, episode.bridge?.sha256]);
  let missing = null;
  function begin(scene) {
    const detached = isolated(scene.bar);
    if (!detached && scene.day !== day) {
      current = { expressions: current.expressions.filter((s) => s.persist === "episode"), props: [] };
      day = scene.day;
    }
    const opening = detached ? empty() : current;
    const writes = scene.lines.some(
      ({ direction: d }) => d?.spatial?.give || performers(d).some((p) => p.cue.persist),
    );
    const active =
      writes ||
      opening.expressions.length ||
      opening.shields?.length ||
      opening.props.length ||
      scene.lines.some((l) => performers(l.direction).length);
    if (!detached) fingerprint = hash([fingerprint, scene, opening]);
    const source = fingerprint;
    function resume(old) {
      if (detached || missing || (!active && !old?.compiled?.performance?.closing?.shields?.length)) return;
      const memo = old?.compiled?.performance;
      if (
        !old?.hand &&
        ![].concat(old?.todo ?? []).some((t) => t.done_by) &&
        !memo?.incompleteFrom &&
        memo?.source === source &&
        memo?.signature === hash([source, memo.closing])
      ) {
        current = memo.closing;
      } else if (writes || opening.props.length || opening.expressions.length || opening.shields?.length || memo?.closing?.shields?.length) {
        current = empty();
        missing = scene.n;
      }
    }
    function finish(records, spatial, items) {
      const shields = detached ? [] : rememberShields(opening.shields, items);
      if (!active && !shields.length && (!missing || detached)) return;
      const closing = detached ? empty() : update(opening, records, spatial, scene.n);
      if (shields.length) closing.shields = shields;
      // Respect later automatic releases and transfers on a carried object's real timeline.
      closing.props = closing.props.filter((state) => {
        const item = items?.find((x) => x.name === state.prop);
        if (!item) return true;
        const last = item.attach?.at(-1);
        if (last?.mode !== "hand") return false;
        return last.actor === state.actor && last.hand === state.hand;
      });
      if (!detached) current = closing;
      return {
        source,
        signature: hash([source, closing]),
        opening,
        records,
        closing,
        ...(detached ? { isolated: true } : missing ? { incompleteFrom: missing } : {}),
      };
    }
    return { opening, active, missing: detached ? null : missing, resume, finish };
  }
  return { begin };
}
