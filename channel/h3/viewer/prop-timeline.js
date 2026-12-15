import { itemStanceSpec, shieldTransition } from "../engine/prop-catalog.js";

function reviewItem(item, hand, stance, variant, paired) {
  const spec = itemStanceSpec(item, variant, paired, hand);
  const attach = [],
    segs = [];
  function key(t, state) {
    if (item === "riot_shield") {
      const change = shieldTransition(t, state, "actor");
      attach.push(change.attach);
      segs.push(...change.segs);
      return;
    }
    const carry = state === "carry";
    const blend = t ? 0.38 : 0;
    segs.push({ t0: t, clip: carry ? spec.carryClip : spec.readyClip, fade: blend });
    attach.push({
      t,
      mode: "hand",
      actor: "actor",
      hand,
      stance: state,
      blend,
      grip: carry ? spec.gripCarry : undefined,
      twoHand: carry ? spec.twoHandCarry : spec.twoHandReady,
      hang: ["bag", "keys", "fuel_can"].includes(item),
      aim: !carry && ["flashlight", "phone", "carbine"].includes(item),
      aimPitch: 8,
    });
  }
  key(0, stance === "cycle" ? "carry" : stance);
  if (stance === "cycle" && (item === "riot_shield" || spec.carryClip !== spec.readyClip)) {
    key(1.5, "ready");
    key(4.3, "carry");
  }
  const params = variant ? { variant } : {};
  const mask = paired ? "arm" + hand : spec.mask;
  const rawMask = stance === "ready" ? spec.readyMask || mask : mask;
  return { item: { id: item, attach, params }, mask, rawMask, segs };
}

export function reviewTimeline({ item, hand, stance, variant, right }) {
  const shield = item === "riot_shield";
  const paired = shield && !!right;
  const model = shield ? variant : item === "bag" ? "tote" : null;
  const parts = [reviewItem(item, hand, stance, model, paired)];
  if (paired) parts.push(reviewItem(right, "R", "carry", null, true));
  return {
    items: parts.map((p) => p.item),
    layers: (raw) =>
      parts.filter((p) => p.segs.length).map((p) => ({
        mask: raw ? p.rawMask : p.mask,
        segs: p.segs.map((s) => ({ ...s, clipMask: !raw && !paired })),
      })),
  };
}
