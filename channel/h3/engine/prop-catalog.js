// Shared by the scene compiler, motion library and review surface.
// Name, carrying pose and presentation pose (upper arm pitch, elbow, outward swing, palm roll).
export const HANDHELD = {
  flashlight: ["Đèn pin", [-0.1, -0.42, 0.2, 0.12], [-0.5, -1.0, 0.16, 0.28]],
  radio: ["Bộ đàm", [-0.18, -0.65, 0.16, 0.28], [-0.29, -1.79, 0.13, 0.41]],
  phone: ["Điện thoại", [-0.06, -0.67, 0.17, 0.45], [-0.49, -1.55, 0.1, 0.78]],
  bottle: ["Chai nước", [-0.08, -0.28, 0.21, 0.1], [-0.3, -1.29, 0.17, 0.12]],
  keys: ["Chìa khóa", [-0.06, -0.32, 0.18, 0.18], [-0.59, -1.08, 0.17, 0.5]],
  bag: ["Túi xách", [0.03, -0.17, 0.39, 0.04], [-0.13, -0.46, 0.42, 0.09]],
  fuel_can: ["Can", [-0.01, -0.19, 0.41, 0.04], [-0.27, -0.52, 0.43, 0.08]],
  wrench: ["Cờ lê", [-0.12, -0.23, 0.22, 0.19], [-0.4, -1.18, 0.16, 0.3]],
};

// The legacy "carry" key was a low hand hold. Read it as the back mount.
// Explicit placements on a surface or in the world remain untouched.
export function shieldAttachment(state) {
  const stow = state.mode === "stow" || state.mode === "holster";
  if (!stow && state.mode !== "hand" && (state.mode || !state.actor)) return state;
  if (stow || state.stance === "carry" || state.stance === "stowed") {
    const { hand, grip, stance, twoHand, ...rest } = state;
    return { ...rest, mode: "stow", mount: "back" };
  }
  const stance = state.stance === "rest" ? "rest" : "ready";
  return { ...state, mode: "hand", hand: "L", grip: "grip_l", stance, twoHand: false };
}

// Hand and mount change together in Film and the review viewer.
export const SHIELD_SECONDS = 1.15;
export const SHIELD_TURN_SECONDS = 0.7;
export function shieldTransition(t0, stance, actor, duration = SHIELD_SECONDS, previous) {
  const held = stance === "ready" || stance === "engage" || stance === "rest";
  const turn = held && (previous === "ready" || previous === "rest");
  const t = Math.round(t0 * 1000) / 1000;
  const blend = t === 0 ? 0 : turn ? Math.min(duration, SHIELD_TURN_SECONDS) : duration;
  const attach = held
    ? shieldAttachment({ t, mode: "hand", actor, stance, blend })
    : { t, mode: "stow", actor, mount: "back", blend };
  const segs = [];
  if (blend && !turn) segs.push({ t0: t, clip: held ? "shield_carry_to_guard" : "shield_guard_to_carry", fade: 0.14 });
  const clip = stance === "rest" ? "shield_rest" : "shield_guard";
  if (held || blend) segs.push({ t0: turn ? t : t + blend, clip: held ? clip : null, fade: turn ? blend : blend ? 0.15 : 0 });
  return { attach, segs };
}

/** Stance clip & grip descriptor for weapon/tool items in H3 (carry / ready / draw-stow). */
export function itemStanceSpec(itemId, variant = null, otherBusy = false, hand = "R") {
  if (itemId === "crate" && !otherBusy) {
    return { mask: "upper", carryClip: "carry_box", readyClip: "carry_box", twoHandCarry: true, twoHandReady: true };
  }
  if (itemId === "flashlight" && variant === "headlamp") return null;
  if (itemId === "phone" && variant === "laptop") return null;
  if (Object.hasOwn(HANDHELD, itemId)) {
    const suffix = hand.toLowerCase();
    return {
      mask: "arm" + hand,
      carryClip: "hold_" + itemId + "_" + suffix,
      readyClip: "present_" + itemId + "_" + suffix,
      twoHandCarry: false,
      twoHandReady: false,
    };
  }
  if (itemId === "riot_shield") {
    return {
      mask: "armL",
      carryClip: "shield_guard",
      readyClip: "shield_guard",
      toReadyClip: "shield_carry_to_guard",
      toCarryClip: "shield_guard_to_carry",
      twoHandCarry: false,
      twoHandReady: false,
    };
  }
  if (itemId === "pistol" || itemId === "flare_pistol") {
    return { mask: "armR", carryClip: "pistol_carry_low", readyClip: "pistol_low", twoHandCarry: false, twoHandReady: false };
  }
  if (/^(carbine|shotgun|hunting_rifle)$/.test(itemId || "") || (itemId === "bow" && variant === "crossbow")) {
    if (variant === "sawn_off") {
      return {
        mask: "armR",
        carryClip: "pistol_carry_low",
        readyClip: "melee_ready_1h",
        gripCarry: "grip_carry",
        twoHandCarry: false,
        twoHandReady: false,
      };
    }
    return {
      mask: "armR",
      readyMask: otherBusy ? "armR" : "upper",
      carryClip: "longgun_carry_onehand",
      readyClip: "longgun_ready",
      gripCarry: "grip_carry",
      twoHandCarry: false,
      twoHandReady: !otherBusy,
    };
  }
  if (itemId === "pole_tool") {
    return {
      mask: otherBusy ? "armR" : "upper",
      carryClip: otherBusy ? "melee_carry_shoulder" : "pole_carry_horiz",
      readyClip: otherBusy ? "melee_ready_1h" : "melee_ready",
      gripCarry: "grip_carry",
      twoHandCarry: !otherBusy,
      twoHandReady: !otherBusy,
    };
  }
  if (itemId === "knife" || itemId === "sword") {
    const longBlade = variant === "machete" || variant === "katana";
    return {
      mask: "armR",
      carryClip: "knife_carry_low",
      readyClip: otherBusy ? "melee_ready_1h" : longBlade ? "blade_ready" : "knife_ready",
      gripCarry: "grip_carry",
      twoHandCarry: false,
      twoHandReady: !otherBusy && variant === "katana",
    };
  }
  if (itemId === "baton") {
    const staff = variant === "staff" || variant === "pipe_staff";
    return {
      mask: staff && !otherBusy ? "upper" : "armR",
      carryClip: staff ? "melee_carry_shoulder" : "melee_carry_low",
      readyClip: otherBusy || !staff ? "melee_ready_1h" : "melee_ready",
      gripCarry: "grip_carry",
      twoHandCarry: false,
      twoHandReady: staff && !otherBusy,
    };
  }
  if (/^(axe|pry_bar|bat|hammer|cutters_lock|burner_wand)$/.test(itemId || "")) {
    const compact =
      (itemId === "hammer" && !variant) ||
      /^(hatchet|crash_axe|short_bar|claw|mallet|cuffs|padlock|welding_torch|blowtorch)$/.test(variant || "");
    return {
      mask: "armR",
      carryClip: "melee_carry_low",
      readyClip: otherBusy || compact ? "melee_ready_1h" : "melee_ready",
      gripCarry: "grip_carry",
      twoHandCarry: false,
      twoHandReady: !otherBusy && !compact,
    };
  }
  return null;
}
