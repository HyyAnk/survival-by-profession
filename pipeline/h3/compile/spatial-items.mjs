// Reserve named, single-hand props for authored exchanges. The day ledger may
// already describe the end of the scene, so an explicit opening hand wins locally.
const portable = new Set(["radio", "phone", "keys", "paperwork", "bottle", "flashlight"]);
const slot = (actor, hand) => actor + "|" + hand;

function opening(people, story, giver, s) {
  const { give, fromHand, toHand, to } = s;
  if (!story || !portable.has(story.id) || story.variant === "field_radio")
    return "No supported one-hand model for " + give;
  const from = people.get(giver),
    dest = people.get(to);
  if (!from?.hands || !dest?.hands || from.zombie || dest.zombie) return "Missing living participant for " + give;
  const holders = [];
  for (const p of people.values()) {
    const h = p.hands;
    if (!h) continue;
    for (const hand of ["L", "R"]) if (h.props?.[hand] === give) holders.push({ p, hand });
    if (h.stowed?.some((item) => item.prop === give)) return give + " is stowed. Stage it in hand first";
  }
  const src = from.hands,
    h = dest.hands;
  if (holders.length !== 1) return "Expected one opening holder of " + give;
  const holder = holders[0];
  if (holder.p === from && holder.hand === fromHand && src[fromHand] === story.id && !src.both) return null;
  if (s.start !== "giver" || holder.p !== dest || holder.hand !== toHand || h[toHand] !== story.id)
    return "Opening owner or hand disagrees with " + give;
  if (src.both || h.both || src[fromHand]) return "Opening hand occupied for " + give;
  src[fromHand] = story.id;
  (src.props ??= {})[fromHand] = give;
  (src.variants ??= {})[fromHand] = story.variant;
  h[toHand] = null;
  delete h.props[toHand];
  if (h.variants) delete h.variants[toHand];
  return null;
}

export function stageInventory(lines, people, props) {
  const reservations = new Map(),
    errors = new Map();
  for (const l of lines) {
    const d = l.direction,
      s = d?.spatial;
    if (!s?.give || reservations.has(s.give) || errors.has(s.give)) continue;
    const story = props.find((p) => p.prop === s.give);
    const error = opening(people, story, d.actor, s);
    if (error) errors.set(s.give, error);
    else reservations.set(s.give, { giver: d.actor, hand: s.fromHand, events: [] });
  }
  const hands = new Map();
  for (const p of people.values())
    for (const h of ["L", "R"]) {
      if (p.hands?.[h] || p.hands?.both) hands.set(slot(p.id, h), p.hands.props?.[h] ?? true);
    }
  function check(actor, s) {
    if (errors.has(s.give)) return errors.get(s.give);
    if (hands.get(slot(actor, s.fromHand)) !== s.give)
      return actor + " does not hold " + s.give + " in " + s.fromHand;
    if (hands.has(slot(s.to, s.toHand))) return s.to + " has no free " + s.toHand + " hand";
    return null;
  }
  function transfer(actor, s, time) {
    hands.delete(slot(actor, s.fromHand));
    hands.set(slot(s.to, s.toHand), s.give);
    reservations
      .get(s.give)
      .events.push({ t: time, mode: "hand", actor: s.to, hand: s.toHand, twoHand: false, blend: 0.1 });
  }
  return { reservations, check, transfer };
}
