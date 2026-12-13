// Reconcile the older attach timeline with the hand used for a survival action.
export function reserveHand(items, actor, hand, start, end) {
  const first = Math.max(0,start-.1);
  for (const it of items) {
    if (it.kit || !it.attach?.length) continue;
    const active = it.attach.findLast(s=>s.t<=first);
    if (active?.actor !== actor || active.hand !== hand || active.mode!=="hand") continue;
    const next = it.attach.find(s=>s.t>first);
    const park = {t:first,mode:"stow",actor,mount:hand==="R"?"belt_r":"belt_l"};
    it.attach.push(park);
    if (Number.isFinite(end) && (!next || next.t>end)) it.attach.push({...active,t:end});
    it.attach.sort((a,b)=>a.t-b.t);
  }
}
