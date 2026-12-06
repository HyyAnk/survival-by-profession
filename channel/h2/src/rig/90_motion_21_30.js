  // ===== motion 26 melee pass (2026-11-21, owner: "are the long / short weapon fights varied enough in methods and stances?") =====
  // Additive poses + data; stage.js uses them only at motion 26 (guide/fight-variety.md "Motion 26: melee methods").
  // (a) blows whose CONTACT silhouette differs inside a family (the old bar blows all ended arm-straight, bar level; the knife ones
  //     all overhead): bar two-hand overhead chop, flat whip with the free arm flung back, rising blow from below, deep lunge jab;
  //     knife reverse-grip (icepick) stab down onto the skull, stab up under the chin, backhand slash. Each with its own wind-up.
  // (b) guard stepping between blows (a shuffle: the front foot steps, the rear one slides up) under the family's guard.
  // (c) fend poses (the weapon used to shove the dead off), (d) pin to a wall / trip, (e) stealth hold, (f) pull a stuck weapon out.
  const M26 = {};
  {
    const LUNGE = () => [{ ik: [24, 0] }, { ik: [-24, 0] }];
    const P26 = {
      // (a) bar family — contact poses (head height ≈ −80 at ~70 units) and their wind-ups
      bar_overhead2: () => ({ lean: 30, bob: 12, ht: 14, legs: LUNGE(), arms: [{ ik: [33.7, -66.1], elbow: "down" }, { a: 114, e: -2 }] }),
      bar_overhead2_wind: () => ({ lean: -8, bob: 4, ht: -10, legs: [{ ik: [16, 0] }, { ik: [-20, 0] }], arms: [{ a: 178, e: 8 }, { a: 172, e: 14 }] }),
      bar_whip: () => ({ lean: 2, bob: 5, ht: -2, legs: [{ ik: [18, 0] }, { ik: [-22, -3] }], arms: [{ a: -62, e: 40 }, { a: 104, e: -4 }] }),
      bar_whip_wind: () => ({ lean: -6, bob: 6, ht: 4, legs: [{ ik: [14, 0] }, { ik: [-20, 0] }], arms: [{ a: 70, e: 40 }, { a: -64, e: 104 }] }),
      bar_upper: () => ({ lean: -10, bob: 6, ht: -12, legs: [{ ik: [20, 0] }, { ik: [-18, 0] }], arms: [{ a: -30, e: 30 }, { a: 122, e: -18 }] }),
      bar_upper_wind: () => ({ lean: 20, bob: 14, ht: 12, legs: [{ ik: [18, 0] }, { ik: [-18, 0] }], arms: [{ a: 50, e: 50 }, { a: -40, e: 16 }] }),
      bar_lunge: () => ({ lean: 20, bob: 14, ht: 4, legs: [{ ik: [34, 0] }, { ik: [-30, 0] }], arms: [{ a: -50, e: 10 }, { a: 106, e: -2 }] }),
      bar_lunge_wind: () => ({ lean: 4, bob: 6, ht: 2, legs: [{ ik: [14, 0] }, { ik: [-18, 0] }], arms: [{ a: 50, e: 70 }, { a: -30, e: 150 }] }),
      // (a) knife — reverse grip down onto the skull, up under the chin, backhand slash
      blade_icepick_r: () => ({ lean: 16, bob: 6, ht: 10, legs: [{ ik: [20, 0] }, { ik: [-18, 0] }], arms: [{ a: 40, e: 80 }, { a: 165, e: -30 }], cqb: { blade: [null, 105], hand: 1 }, reachTip: 12.6 }),
      blade_icepick_r_wind: () => ({ lean: -6, bob: 4, ht: -8, legs: [{ ik: [16, 0] }, { ik: [-18, 0] }], arms: [{ a: 50, e: 70 }, { a: 176, e: 8 }], cqb: { blade: [null, 172], hand: 1 }, reachTip: 12.6 }),
      blade_under_r: () => ({ lean: 12, bob: 12, ht: -8, legs: [{ ik: [22, 0] }, { ik: [-16, 0] }], arms: [{ a: 60, e: 90 }, { a: 78, e: 46 }], cqb: { blade: [null, 0], hand: 1 }, reachTip: 12.6 }),
      blade_under_r_wind: () => ({ lean: 22, bob: 16, ht: 10, legs: [{ ik: [16, 0] }, { ik: [-18, 0] }], arms: [{ a: 70, e: 70 }, { a: -22, e: 60 }], cqb: { blade: [null, 10], hand: 1 }, reachTip: 12.6 }),
      blade_chin_r: () => ({ lean: 4, bob: 8, ht: -14, legs: [{ ik: [18, 0] }, { ik: [-16, 0] }], arms: [{ a: 60, e: 90 }, { a: 50, e: 96 }], cqb: { blade: [null, -15], hand: 1 }, reachTip: 12.6 }), // clinch: up under the chin, close
      blade_backslash_r: () => ({ lean: 6, bob: 6, ht: 2, legs: [{ ik: [16, 0] }, { ik: [-22, 0] }], arms: [{ a: -40, e: 60 }, { a: 110, e: -30 }], cqb: { blade: [null, -60], hand: 1 }, reachTip: 12.6 }),
      blade_backslash_r_wind: () => ({ lean: 10, bob: 8, ht: 6, legs: [{ ik: [14, 0] }, { ik: [-18, 0] }], arms: [{ a: 70, e: 40 }, { a: 40, e: 128 }], cqb: { blade: [null, 100], hand: 1 }, reachTip: 12.6 }),
      // (c) fend: the weapon shoves the dead off at the chest (no kill, no knock-down) — bar / bat / sledge cross-check, knife palm-shove
      bar_fend: () => ({ lean: 18, bob: 10, ht: 4, legs: [{ ik: [26, 0] }, { ik: [-24, 0] }], arms: [{ ik: [30, -58], elbow: "down" }, { a: 66, e: 58 }] }),
      bar_fend_wind: () => ({ lean: 2, bob: 6, ht: 0, legs: [{ ik: [14, 0] }, { ik: [-20, 0] }], arms: [{ ik: [18, -58], elbow: "down" }, { a: 40, e: 90 }] }),
      knife_fend: () => ({ lean: 16, bob: 8, ht: 4, legs: [{ ik: [24, 0] }, { ik: [-22, 0] }], arms: [{ a: 86, e: 6 }, { a: 30, e: 100 }], cqb: { blade: [null, 0], hand: 1 }, reachTip: 12.6 }),
      knife_fend_wind: () => ({ lean: 4, bob: 6, ht: 2, legs: [{ ik: [14, 0] }, { ik: [-20, 0] }], arms: [{ a: 40, e: 90 }, { a: 20, e: 110 }], cqb: { blade: [null, 0], hand: 1 }, reachTip: 12.6 }),
      // (d) a dead one pinned back against a wall (side view): arched back, head against it, arms clawing forward
      z_pin_wall: () => ({ lean: -16, bob: 4, ht: -14, legs: [{ ik: [14, 0] }, { ik: [4, 0] }], arms: [{ a: 84, e: 22 }, { a: 96, e: 14 }] }),
      // (e) the stealth hold: from behind, the free hand over the mouth / on the head, the knife hand cocked
      stealth_hold: () => ({ lean: 14, bob: 8, ht: 6, legs: [{ ik: [16, 0] }, { ik: [-18, 0] }], arms: [{ ik: [24, -84], elbow: "down" }, { a: 40, e: 110 }], cqb: { blade: [null, 172], hand: 1 }, reachTip: 12.6 }),
      lower_body: () => ({ lean: 28, bob: 22, ht: 14, legs: [{ ik: [14, 0], bend: "up" }, { ik: [-16, 0], bend: "down" }], arms: [{ ik: [26, -26], elbow: "down" }, { ik: [22, -30], elbow: "down" }] }),
      // (f) a stuck weapon: bent over hauling at it, then the yank (a foot braced forward on the body, leaning back)
      pull_stuck: () => ({ lean: 34, bob: 16, ht: 16, legs: [{ ik: [20, 0] }, { ik: [-20, 0] }], arms: [{ ik: [34, -40], elbow: "down" }, { ik: [36, -38], elbow: "down" }] }),
      pull_free: () => ({ lean: -16, bob: 10, ht: -10, legs: [{ ik: [26, -12], bend: "fwd" }, { ik: [-18, 0] }], arms: [{ a: -20, e: 30 }, { a: 40, e: 40 }] }),
    };
    for (const k in P26) { if (POSE[k]) throw new Error("H2 rig: motion 26 pose name taken: " + k); POSE[k] = P26[k]; }
    // the extra variants per family at motion 26 (stage adds them to the candidates of the variety engine)
    M26.V = {
      bar: [["bar_overhead2", "bar_overhead2_wind", "down"], ["bar_whip", "bar_whip_wind", "side"], ["bar_upper", "bar_upper_wind", "up"], ["bar_lunge", "bar_lunge_wind", "thrust"]],
      knife: [["blade_icepick_r", "blade_icepick_r_wind", "down"], ["blade_under_r", "blade_under_r_wind", "up"], ["blade_backslash_r", "blade_backslash_r_wind", "back"]],
    };
    // the left-hand knife (hand 0: `knife_l`, a CQB `prop2` blade): every new knife pose mirrored onto hand 0 (arms + blade angles swapped)
    for (const n of ["blade_icepick_r", "blade_icepick_r_wind", "blade_under_r", "blade_under_r_wind", "blade_backslash_r", "blade_backslash_r_wind", "blade_chin_r", "knife_fend", "knife_fend_wind", "stealth_hold"]) {
      const nl = /_r(_wind)?$/.test(n) ? n.replace(/_r(_wind)?$/, "_l$1") : n + "_l"; if (POSE[nl]) throw new Error("H2 rig: motion 26 pose name taken: " + nl);
      POSE[nl] = () => { const p = POSE[n](), c = p.cqb || {}, bl = c.blade || [null, null]; return { ...p, arms: [p.arms[1], p.arms[0]], cqb: { ...c, blade: [bl[1], bl[0]], hand: 0 } }; };
    }
    M26.V.knife_l = [["blade_icepick_l", "blade_icepick_l_wind", "down"], ["blade_under_l", "blade_under_l_wind", "up"], ["blade_backslash_l", "blade_backslash_l_wind", "back"]];
    M26.V.bat = M26.V.bar; M26.V.clamp = M26.V.bar;
    if (H2_MATRIX) for (const f in M26.V) for (const [pz] of M26.V[f]) if (!H2_MATRIX.FAMILY_OF[pz]) H2_MATRIX.FAMILY_OF[pz] = f === "bat" || f === "clamp" ? "bar" : f;
    // (b) the guard each family steps in, and the fend pose
    M26.READY = { knife: "knife_ready", knife_l: "knife_ready", bar: "bar_ready", bat: "bat_stance", clamp: "bar_ready", spike: "knife_ready", sledge: "sledge_ready", staff: "staff_ready", pole: "pole_ready", sword: "sword_ready", point: "staff_ready", stand: "bar_ready", boot: "guard", longgun: null, wand: null };
    M26.FEND = { knife: ["knife_fend", "knife_fend_wind"], knife_l: ["knife_fend", "knife_fend_wind"], spike: ["knife_fend", "knife_fend_wind"], bar: ["bar_fend", "bar_fend_wind"], bat: ["bar_fend", "bar_fend_wind"], clamp: ["bar_fend", "bar_fend_wind"], sledge: ["bar_fend", "bar_fend_wind"], stand: ["bar_fend", "bar_fend_wind"],
      staff: ["staff_thrust", "staff_ready"], pole: ["pole_mid", "pole_thrust_wind"], point: ["point_mid", "point_wind"], sword: ["sword_thrust", "sword_thrust_wind"], longgun: ["butt_strike", "butt_wind"], boot: ["front_kick", "front_kick_load"] };
    // guard stepping: a shuffle in the side view — the front foot steps out (swing 0–0.35), the rear foot slides up (0.5–0.85); the
    // planted feet travel back STRIDE units per cycle (the body covers STRIDE). Upper body = the guard pose (its kit fields kept).
    M26.STRIDE = 16;
    M26.guardStep = (ph, ready) => {
      const S = M26.STRIDE, u = ((ph % 1) + 1) % 1, base = POSE[ready] ? POSE[ready]() : POSE.guard();
      const foot = (x0, s0, s1, lift) => { // swing [s0, s1): x0 − S → x0 forward, lifted; else planted, sliding back from x0 to x0 − S
        if (u >= s0 && u < s1) { const v = (u - s0) / (s1 - s0); return { ik: [x0 - S + S * smooth(v), -lift * Math.sin(Math.PI * v)] }; }
        const v = ((u - s1 + 1) % 1) / (1 - (s1 - s0)); return { ik: [x0 - S * v, 0] };
      };
      const sw = (u < 0.35 ? Math.sin(Math.PI * u / 0.35) : 0) + (u >= 0.5 && u < 0.85 ? 0.6 * Math.sin(Math.PI * (u - 0.5) / 0.35) : 0);
      return { ...base, bob: (base.bob || 4) + 2.2 - 1.6 * sw, legs: [foot(20, 0, 0.35, 4), foot(-8, 0.5, 0.85, 1.5)] };
    };
    CYCLE.guard_step = (ph, o) => M26.guardStep(ph, (o && o.ready) || "bar_ready");
  }
  window.H2 = { F2: H2_E033F, ARCH: H2_E024, GUN, GUN_HOLD, isGun, gunMuzzle, resolve, generic, version: "0.1", INK, L, el, P, add, sub, mul, lerp, lerpP, seg, smooth, clamp01, rng, hash, ik, joints, blendJ, blendJ2, PROP_HANG, depthWalk, depthWalk3, ik3: ik3leg, M26, MATRIX: H2_MATRIX, figure, draw, setProp, POSE, CYCLE, EXPR, HAIR, HEADWEAR, FACEWEAR, BODY, PROPS, blink, tremble, breathe, PROP_UPRIGHT, SPECIES, APOSE, ANIMAL_CYCLE, animalPose, BIRD_POSE, BIRD_CYCLE, birdPose, animalKit };
  // ONE list of the held melee weapons the loadout / drop kits handle (motion 21 isW21, the v13b drop — 2026-11-23 debt pass: was copied in
  // two stage modules). Pipeline mirror + check: pipeline/h2/weapon-kinds.mjs, node pipeline/h2/weapon-check.mjs.
  window.H2.WEAP_RE = /knife|dagger|sword|katana|hatchet|machete|cleaver|crowbar|pry_bar|axe|hammer|halligan|_bar\b|^bar$|bat\b|club|baton|blade/;
  // debt pass 3 (2026-11-23): a held melee weapon = the list above OR any fight-matrix weapon (staff, pitchfork, mace, light_pole …), except
  // the improvised things the kits treat as props (the extinguisher keeps its own drop / lying) and the burner wand
  window.H2.isMelee = (ty) => !!ty && (window.H2.WEAP_RE.test(ty) || (() => { const W = H2_MATRIX && H2_MATRIX.WEAPON && H2_MATRIX.WEAPON[ty]; return !!W && !["longgun", "ext", "wand"].includes(W.fam); })());
  window.H2.morseOn = H2_E025.morseOn; window.H2.morseSeq = H2_E025.morseSeq; // H2-E025: Morse timing for lamps
  window.H2.LASER = H2_E027.LASER; // H2-E027: the laser measure's lens = H2.toolTip(J, H2.LASER.tip) (hand 1)
  window.H2.toolTip = toolTip; window.H2.SWORD = H2_E026SW; // H2-E026 sword kit: the striking point of a held tool, the sword helpers
  window.H2.toolTip = cqbToolTip; window.H2.CQB = H2_E029CQB; // H2-E029 CQB kit: the striking point of either hand (knife blades, the club) + the kit's helpers
  window.H2.POLE = H2_E020P; // H2-E020 v05: light_pole / light_clamp (POLE.drawClamp for stage objects)
  window.H2.E032A = H2_E032A; // H2-E032 engine pass A: step state (nvg / mags / grenades / watch), NVG geometry, ROPE_X, GRENADE_HAND
  window.H2.E030 = H2_E030; window.H2.strapLine = H2_E030.strapLine; // H2-E030 engine pass A: the two-person strap carry geometry (stage strap_load)
  window.H2.E031A = H2_E031A; // H2-E031 engine pass A: THROW_HAND / THROW_STYLES / ballAt / ballArt / batAngle (agent B's throw step + ball)
  window.H2.E031A2 = H2_E031A2; // H2-E031 engine pass 2A: BACK_AIM constants (back-view gun aim)
  window.H2.E016A = H2_E016A; // H2-E016 engine pass A: TWO (the two-hand props), pre (the hold)
  window.H2.E038 = H2_E038; // H2-E038 engine pass A: cattle coats / crowd behaviours (stage drawAnimalCrowd), wandPick via H2.MATRIX
  window.H2.SP01 = H2_SP01; // H2-SP01 engine pass A: the machine hero's shell colours (SH), keyAt (time keys)
  window.H2.SP01B = H2_SP01B; // H2-SP01 engine pass B: security robots (mkSlot / drawBot / eyeAt / hotCol / CUT_S / isRobotSpec)
  window.H2.SP01V = H2_SP01V; // H2-SP01 engine pass v13: lockShield / shieldQuad (the mirror shields)
  // ---- motion 21 pass: loadout START (rig, 2026-11-20, owner: "characters wear / hold / carry many guns") — guide/cast-items.md
  // "Loadout, slings, swaps (motion 21)". Additive: body item `loadout` (several weapons, each in its slot), props hatchet / machete, the
  // gun holds low_ready / patrol / shoulder_carry / one_hand_carry / overhead (GUN_HOLD keys + poses of the same names) and m21_pick; at
  // motion 21 (F._m21, set by stage.js at mount) a rifle_slung hides only while ITS gun is held. Old figures draw exactly as before.
  // Steps (stow / draw / swap / sling_front / pick_up / drop / toss / gun_hold) and the arm paths: stage.js "motion 21 pass: loadout".
  {
    const LONG21 = (ty) => !!ty && !!GUN[ty] && !/pistol/.test(ty) && GUN[ty].kind !== "pistol" && ty !== "catch_pole" && ty !== "belt_mg";
    // H2-E041 fix pass (2026-12-02, guide/cast-items.md "Loadout slots for the E041 tools"): the two-hand cabin poles are LONG (a back /
    // shoulder slot; value = the point on the pole, from the rear fist, that sits at the slot's centre: the butt by the calves, the head
    // high over the shoulder); the fire axe also rides in a long slot (its old drawing and centre); the crash axe also takes the hip; a
    // stow with no slot named and none free goes to the item's HOME (a slot the loadout gains for it; fire_axe only at motion ≥ 52).
    const LONG_TOOL21 = { pike_pole: 36, knife_pole: 36 }, BACK_TOOL21 = new Set(["fire_axe"]), HIP_TOOL21 = new Set(["crash_axe"]);
    const M52b21 = () => { const c = typeof window !== "undefined" && window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 52); };
    const HOME21 = { crash_axe: ["belt", "belt2"], bike_chain: ["belt", "belt2"], pike_pole: ["back", "back2"], knife_pole: ["back", "back2"], fire_axe: ["back", "back2"] };
    const kindOf21 = (ty) => (!ty ? null : /^pistol|revolver/.test(ty) ? "pistol" : LONG21(ty) ? "long" : LONG_TOOL21[ty] != null ? "long" : /knife|dagger|kunai/.test(ty) ? "knife" : /sword|katana|laser_blade/.test(ty) ? "sword" : "tool");
    // slot id → what it takes (deco = drawn gear, no weapon); any other id draws as `back`
    const SLOT21 = { back: "long", back2: "long", chest: "long", shoulder: "long", hip: "pistol", thigh: "pistol", chest_knife: "knife", back_sword: "sword", belt: "tool", belt2: "tool", bandolier: "deco", pouches: "deco" };
    const slotKind21 = (id) => SLOT21[id] || "long";
    // strict = the rule before the E041 fix pass (freeFor tries it first, so an older loadout picks the same slot as before)
    const accepts21 = (id, ty, strict) => { const k = slotKind21(id), w = kindOf21(ty); return k === w || ((k === "tool") && (w === "knife" || w === "pistol")) || (!strict && ((k === "long" && BACK_TOOL21.has(ty)) || (k === "pistol" && HIP_TOOL21.has(ty)))); };
    const NOPROP21 = new Set(["slot", "item", "empty", "muzzle", "strap", "side", "scale", "hand", "m21", "hold", "rot", "upright", "swing", "g", "halo"]);
    const propOf21 = (s) => { if (!s || !s.item) return null; const p = { type: s.item }; for (const k in s) if (!NOPROP21.has(k)) p[k] = s[k]; return p; };
    const R21 = (p, a) => { const r = a * D2R, c = Math.cos(r), s = Math.sin(r); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
    const gunMid21 = (ty) => { const G = GUN[ty] || GUN.carbine; return (G.muzzle[0] - (ty === "marksman" ? 15.5 : 12.5)) / 2; };
    const TOOL_UP21 = new Set(["hatchet", "fire_axe", "hammer", "hammer_wrapped", "sledgehammer", "halligan", "crash_axe", "ice_axe"]); // hung head up (the head on the belt) — ice_axe: H2-E045 pass C
    const TOOL_LEN21 = { hatchet: 16, fire_axe: 30, hammer: 15, hammer_wrapped: 15, sledgehammer: 40, halligan: 34, crash_axe: 20, bike_chain: 18, ice_axe: 30 };
    // where slot s puts its weapon on joints J (figure frame): c / ang / sc (gun: translate(c) rotate(ang) scale(sc) translate(−mid, 3)),
    // grip (the point a hand takes it by) + gripAng (a held gun's angle that matches the slot drawing: the stage blends J.aim from it),
    // layer: "b" behind the body, "bc" behind with the torso cut out (front / back view: only the ends show), "o" over the body
    function geo21(J, s, ty) {
      const v = J.view || "side", u = J.up, pp = [-u[1], u[0]], dn = [-u[0], -u[1]], upA = Math.atan2(u[1], u[0]) / D2R, dnA = upA + 180;
      const at = (B, x, y) => add(add(B, mul(pp, x)), mul(dn, y));
      const side = v === "side", front = v === "front", id = s.slot, two = id === "back2" || id === "belt2", sc = s.scale || 1;
      let k = slotKind21(id); if (k === "tool" && ty) { const w = kindOf21(ty); if (w === "knife" || w === "pistol") k = w; } // a knife / pistol on the belt
      if (k === "pistol" && HIP_TOOL21.has(ty)) k = "tool"; // E041 fix pass: the crash axe on the hip hangs like a belt tool
      const g = { slot: id, v, kind: k, layer: "o", sc };
      if (k === "long") {
        let c, ang;
        if (id === "chest") { c = side ? at(lerpP(J.sh, J.hip, 0.5), 5.2, 0) : lerpP(J.sh, J.hip, 0.52); ang = side ? dnA - 28 : front ? 128 : 52; g.layer = side || front ? "o" : "bc"; }
        else if (id === "shoulder") { c = side ? at(lerpP(J.sh, J.hip, 0.38), -3.6, 0) : at(J.sh, front ? 7.5 : -7.5, 12); ang = side ? upA - 6 : front ? -96 : -84; g.layer = side || front ? "b" : "o"; }
        else {
          const mu = s.muzzle ? s.muzzle === "up" : LONG_TOOL21[ty] != null || (BACK_TOOL21.has(ty) && M52b21()); // E041 fix pass: a pole (a fire axe at motion ≥ 52) rides head up unless the slot says down
          c = side ? at(lerpP(J.sh, J.hip, 0.44), two ? -5.8 : -4.2, 0) : lerpP(J.sh, J.hip, 0.42);
          if (side) ang = mu ? upA + (two ? 12 : -14) : dnA + (two ? 16 : -14);
          else { const d0 = (front ? 1 : -1) * (two ? -1 : 1); ang = mu ? (d0 > 0 ? -125 : -55) : d0 > 0 ? 55 : 125; }
          g.layer = side ? "b" : front ? "bc" : "o";
          if (s.low && mu && LONG_TOOL21[ty] == null) { // E043 pass E (opt-in `low: true`): hung LOW and diagonal — the head at the shoulder blade (not beside the
            // ear, where it read as horns), the handle down across the back past the opposite hip; c is solved so the haft under the head lands there
            // E043 pass E2: the head lies FLAT on the back, so its blade is drawn foreshortened (g.ys = the local-y scale) — edge-on in the
            // side view (a short red nub behind the shoulder blade, not a blade sticking out sideways at shoulder height), hidden behind the
            // torso in the front view (only the handle shows, diagonal past the opposite hip), a touch lower and inside the silhouette from the back
            // E043 pass E3: the red head still showed as a wing / collar past the shoulder — side view: the head sits low on the spine inside the
            // torso cut-out (layer "bc": hidden behind the body), the haft nearly along the spine so only the handle end trails below the hip at the
            // back; back view: the axe lies across the back at 20° off vertical, the blade turned down toward the spine (ys < 0), the head shape
            // centred on the spine a third down the torso (inside the body outline, never above the shoulder line)
            if (side) { ang = upA + (two ? 16 : 8); g.hd = at(lerpP(J.sh, J.hip, 0.34), two ? -2.6 : -1.4, 0); g.ys = 0.3; g.layer = "bc"; }
            else if (front) { const d0 = two ? -1 : 1; ang = d0 > 0 ? -128 : -52; g.hd = at(lerpP(J.sh, J.hip, 0.3), 0, 0); g.ys = 0.3; }
            else { const d0 = two ? 1 : -1; ang = d0 > 0 ? -110 : -70; g.ys = -0.3; g.hd = sub(at(lerpP(J.sh, J.hip, 0.36), 0, 0), mul(R21([0, -3.4 * g.ys], ang), sc)); }
            g.low = true;
          }
        }
        const mid = LONG_TOOL21[ty] ?? gunMid21(ty || "carbine");
        if (g.low) c = sub(g.hd, mul(R21([36 - mid, 3 * g.ys], ang), sc)); // local x 36 = the haft under the axe head (y foreshortened, pass E2)
        Object.assign(g, { c, ang, mid, grip: add(c, mul(R21([-mid, g.low ? 3 * g.ys : 3], ang), sc)), gripAng: ang });
        g.s1 = add(c, mul(R21([18 - mid, 1.4], ang), sc)); g.s0 = add(c, mul(R21([-10.5 - mid, 0.6], ang), sc));
        if (g.low) { g.s1 = add(c, mul(R21([28 - mid, 0], ang), sc)); g.s0 = add(c, mul(R21([4 - mid, 0], ang), sc)); } // E043 pass E3: the strap ends ON the haft (gun's sling points hung in the air past the handle end)
        const stock = add(c, mul(R21([-12 - mid, 0], ang), sc)), sg = Math.sign(stock[0] - c[0]) || 1;
        if (side) g.strap = `M${P(g.s0)} L${P(at(J.sh, 1.4, 0.6))} L${P(g.s1)}`;
        else if (front && g.layer === "bc") g.strap = `M${P(at(J.sh, sg * 6.4, 0.8))} L${P(at(J.hip, -sg * 6.6, -1.5))}`;
        else g.strap = `M${P(g.s0)} L${P(at(J.sh, (id === "shoulder" ? -1 : 1) * sg * 6, 0.8))} L${P(g.s1)}`;
        return g;
      }
      if (k === "pistol") {
        if (id === "thigh") {
          const li = v === "back" ? 1 : 0, q = sub(J.knee[li], J.hip), l = Math.hypot(q[0], q[1]) || 1, d = [q[0] / l, q[1] / l], n = mul([-d[1], d[0]], side ? 1 : v === "front" ? 1 : -1);
          const M = lerpP(J.hip, J.knee[li], 0.4), Q = (x, y) => add(add(M, mul(n, x)), mul(d, y)), poly = (pts) => "M" + pts.map((p) => P(Q(p[0], p[1]))).join(" L") + " Z";
          Object.assign(g, { pouch: poly([[-1.9, 0], [1.9, 0], [1.6, 9], [-1.5, 9]]), clip: `M${P(Q(-2.7, 1.6))} L${P(Q(2.7, 1.6))} M${P(Q(-2.6, 6.4))} L${P(Q(2.6, 6.4))}`,
            gripD: poly([[-1.3, 0.2], [1.5, 0.2], [3.2, -4.4], [0.4, -5]]), grip: Q(1, -2.4), gripAng: Math.atan2(d[1], d[0]) / D2R });
        } else { const G = H2_E029CQB.holsterGeo(J, id === "belt2" ? { ...s, side: "left" } : s); Object.assign(g, { pouch: G.pouch, clip: G.clip, gripD: G.grip, grip: G.hand, gripAng: side ? dnA - 6 : dnA }); }
        return g;
      }
      if (k === "knife") {
        const fr = v === "front", c = id === "chest_knife" ? add(lerpP(J.sh, J.hip, 0.24), mul(pp, fr ? -3.4 : 2.2)) : side ? at(J.hip, two ? 3 : -3.2, -1) : at(J.hip, (fr ? 1 : -1) * (two ? -8.4 : 8.4), -1);
        const q = (pts) => "M" + pts.map(([x, y]) => P(add(add(c, mul(pp, x)), mul(u, -y)))).join(" L") + " Z";
        Object.assign(g, { hide: v === "back" && id === "chest_knife", sheath: q([[-1.4, -1.6], [1.4, -1.6], [1.2, 6.4], [0, 7.6], [-1.2, 6.4]]), handle: q([[-1.2, -1.6], [1.2, -1.6], [1, -5.6], [-1, -5.6]]), grip: add(c, mul(u, 3.6)), gripAng: null });
        return g;
      }
      if (k === "sword") {
        const c = side ? at(lerpP(J.sh, J.hip, 0.42), -4.4, 0) : lerpP(J.sh, J.hip, 0.45), ang = side ? dnA - 10 : front ? 62 : 118, d = R21([1, 0], ang), n = [-d[1], d[0]];
        const top = add(c, mul(d, -20)), Q = (B, x, y) => add(add(B, mul(d, x)), mul(n, y)), poly = (pts) => "M" + pts.map((p) => P(Q(top, p[0], p[1]))).join(" L") + " Z";
        Object.assign(g, { layer: side ? "b" : front ? "bc" : "o", scab: poly([[0, -1.5], [40, -1.3], [42, 0], [40, 1.3], [0, 1.5]]), guard: poly([[-0.8, -2.9], [0.8, -2.9], [0.8, 2.9], [-0.8, 2.9]]), hilt: poly([[-0.8, -0.95], [-9.5, -0.85], [-9.5, 0.85], [-0.8, 0.95]]), grip: Q(top, -4.6, 0), gripAng: ang + 180 });
        return g;
      }
      if (k === "tool") {
        const c = side ? at(J.hip, two ? 2.8 : -3.4, 1.2) : at(J.hip, (front ? 1 : -1) * (two ? -8.6 : 8.6), 1), up = TOOL_UP21.has(ty), rot = (up ? dnA + 90 : dnA - 90) + (side ? (two ? -12 : 12) : 0);
        const o = up ? add(c, mul(dn, (TOOL_LEN21[ty] || 14) - 2)) : c;
        Object.assign(g, { c: o, rot, grip: up ? add(o, mul(dn, -3)) : add(o, mul(dn, -1)), gripAng: null });
        return g;
      }
      // deco: bandolier (a band across the body, a few pouches on it), pouches (on the belt)
      if (id === "bandolier") { const a0 = side ? at(J.sh, 2, 0.5) : at(J.sh, front ? -6.5 : 6.5, 1), a1 = side ? at(J.hip, 4.4, -2.5) : at(J.hip, front ? 7 : -7, -1.5); g.band = [a0, a1]; }
      else { const xs = side ? [3.4, -2.8] : front ? [-5, 0, 5] : [-4, 4]; g.pouch = xs.map((x) => at(J.hip, x, -2.6)); }
      return g;
    }
    // the slot's content at t: the slot entry (empty: true = starts empty), then stage events F._m21.ev[slot] = [[t, prop | null], …]
    const contentAt21 = (F, s, t) => { let c = s.empty ? null : propOf21(s); const ev = F && F._m21 && F._m21.ev && F._m21.ev[s.slot]; if (ev) for (const e of ev) { if (e[0] > t + 1e-6) break; c = e[1]; } return c; };
    BODY.loadout = {
      make: (F, a, g) => {
        const gB = el("g", {}); F.g.insertBefore(gB, F.halo || F.body);
        const n = (F._m21n = (F._m21n || 0) + 1), cid = "m21c" + String(F.id || "f").replace(/[^A-Za-z0-9_-]/g, "_") + "_" + n;
        const cp = el("clipPath", { id: cid }, el("defs", {}, gB)), cpath = el("path", { "clip-rule": "evenodd", d: "M0,0" }, cp);
        return { gB, gBc: el("g", { "clip-path": `url(#${cid})` }, gB), gO: g, cpath, E: null };
      },
      draw: (o, J, a, st, F) => {
        const t = ((st && st.t) || 0) - ((F && F._m21bo) || 0), M = F && F._m21;
        if (!o.E) { // every slot this figure will ever use: the cast's, then the stage's dynamic ones (made once, in a fixed order: seek-safe)
          const list = [...(a.slots || [])], seen = new Set(list.map((s) => s.slot));
          for (const s of (M && M.extra) || []) if (!seen.has(s.slot)) { seen.add(s.slot); list.push(s); }
          o.E = list.map((s) => { const gs = el("g", {}), E = { s, gs, gw: el("g", {}, gs), strap: el("path", { fill: "none", stroke: s.strap || "#2a2a24", "stroke-width": 0.9, "stroke-linecap": "round", "stroke-linejoin": "round" }, o.gO), sig: null, par: null }; return E; });
        }
        const held = [F && F.prop, F && F.prop2].filter((p) => p && p.type), claim = new Set();
        for (const p of held) if (typeof p.m21 === "string" && p.m21 !== "free") claim.add(p.m21);
        const cont = o.E.map((E) => contentAt21(F, E.s, t));
        for (const p of held) { if (p.m21) continue; const k = o.E.findIndex((E, i) => !claim.has(E.s.slot) && cont[i] && cont[i].type === p.type); if (k >= 0) claim.add(o.E[k].s.slot); } // a hand that took it without a step
        let clipOn = false, move = false;
        const G = o.E.map((E, i) => {
          const it = cont[i], show = !!it && !claim.has(E.s.slot), ty = it ? it.type : E.s.item;
          const gg = geo21(J, E.s, ty), k = gg.kind, par = gg.layer === "b" ? o.gB : gg.layer === "bc" ? o.gBc : o.gO;
          if (E.par !== par) move = true;
          return { E, it, k, show, gg, par };
        });
        if (move) G.forEach((x) => { x.par.appendChild(x.E.gs); x.E.par = x.par; }); // re-append all in slot order: one fixed DOM order
        for (const x of G) {
          const { E, it, k, show, gg } = x, gw = E.gw;
          const sig = k + "|" + (it ? JSON.stringify(it) : "-");
          if (E.sig !== sig) { // (re)build the art: a new item in the slot (seek-safe: the same t gives the same art)
            E.sig = sig; while (gw.firstChild) gw.removeChild(gw.firstChild); E.p = {};
            if (k === "long" && it) { const ig = el("g", {}, gw); (PROPS[it.type] || PROPS.carbine)(LONG_TOOL21[it.type] != null ? el("g", { transform: "rotate(-90)" }, ig) : ig, it); E.p.ig = ig; } // a pole (drawn along +y) turned onto the gun's +x
            else if (k === "tool" && it) { const ig = el("g", {}, gw); (PROPS[it.type] || PROPS.crowbar)(ig, it); E.p.ig = ig; }
            else if (k === "pistol") { const c = E.s.color || "#17181b"; E.p.grip = el("path", { fill: "#2c2e30", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, gw); E.p.pouch = el("path", { fill: c, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, gw); E.p.clip = el("path", { fill: "none", stroke: INK, "stroke-width": 0.7, "stroke-linecap": "round" }, gw); }
            else if (k === "knife") { E.p.sh = el("path", { fill: E.s.color || "#1b1c1e", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, gw); E.p.hd = el("path", { fill: "#2a2c2e", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, gw); }
            else if (k === "sword") { E.p.scab = el("path", { fill: E.s.color || "#1c1c1f", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, gw); E.p.hilt = el("path", { fill: (it && it.wrap) || "#2b2522", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, gw); E.p.guard = el("path", { fill: "#6d6a60", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, gw); }
            else if (E.s.slot === "bandolier") { E.p.bo = el("path", { fill: "none", stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round" }, gw); E.p.bi = el("path", { fill: "none", stroke: E.s.color || "#5c4a32", "stroke-width": 2.2, "stroke-linecap": "round" }, gw); E.p.bp = el("path", { fill: E.s.pouch || "#3e3222", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, gw); }
            else if (E.s.slot === "pouches") E.p.pp = el("path", { fill: E.s.color || "#6b5a3a", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, gw);
          }
          const p = E.p, sd = (e, d) => { if (e) e.setAttribute("d", d); };
          gw.setAttribute("opacity", 1); E.strap.setAttribute("d", "");
          if (k === "long" || (k === "tool" && p.ig)) {
            if (p.ig) p.ig.setAttribute("transform", k === "long" ? `translate(${P(gg.c)}) rotate(${n2(gg.ang)}) scale(${n2(gg.sc)}${gg.low ? "," + n2(gg.sc * gg.ys) : ""}) translate(${n2(-gg.mid)},3)` : `translate(${P(gg.c)}) rotate(${n2(gg.rot)}) scale(${n2(gg.sc)})`); // set even when hidden: one DOM per t (seek-safe)
            if (!show || !p.ig) { gw.setAttribute("opacity", 0); continue; }
            if (k === "long") { E.strap.setAttribute("d", gg.strap || ""); if (gg.layer === "bc") clipOn = true; }
          } else if (p.pouch) { sd(p.pouch, gg.pouch || ""); sd(p.clip, gg.clip || ""); sd(p.grip, show && gg.gripD ? gg.gripD : ""); }
          else if (p.sh) { sd(p.sh, gg.hide ? "" : gg.sheath || ""); sd(p.hd, show && !gg.hide ? gg.handle || "" : ""); }
          else if (p.scab) { sd(p.scab, gg.scab || ""); sd(p.hilt, show ? gg.hilt : ""); sd(p.guard, show ? gg.guard : ""); if (gg.layer === "bc") clipOn = true; }
          else if (p.bo) { const [a0, a1] = gg.band, d = `M${P(a0)} L${P(a1)}`; sd(p.bo, d); sd(p.bi, d); let pd = ""; for (const f of [0.3, 0.5, 0.7]) { const c = lerpP(a0, a1, f), r = R21([1, 0], Math.atan2(a1[1] - a0[1], a1[0] - a0[0]) / D2R), nn = [-r[1], r[0]], q = (x, y) => P(add(add(c, mul(r, x)), mul(nn, y))); pd += `M${q(-1.3, -1.6)} L${q(1.3, -1.6)} L${q(1.3, 1.6)} L${q(-1.3, 1.6)} Z `; } sd(p.bp, pd); }
          else if (p.pp) { let pd = ""; for (const c of gg.pouch) pd += `M${P(add(c, [-1.5, -1.2]))} L${P(add(c, [1.5, -1.2]))} L${P(add(c, [1.4, 2.4]))} L${P(add(c, [-1.4, 2.4]))} Z `; sd(p.pp, pd); }
        }
        { const x0 = Math.min(J.sh[0], J.hip[0]) - 8.2, x1 = Math.max(J.sh[0], J.hip[0]) + 8.2, y0 = Math.min(J.sh[1], J.hip[1]) - 1.5, y1 = Math.max(J.sh[1], J.hip[1]) + 4; o.cpath.setAttribute("d", `M-400,-400 L400,-400 L400,400 L-400,400 Z M${n2(x0)},${n2(y0)} L${n2(x1)},${n2(y0)} L${n2(x1)},${n2(y1)} L${n2(x0)},${n2(y1)} Z`); }
      },
    };
    // motion 21: a rifle_slung hides only while ITS gun (default carbine) is in a hand — a pistol in hand leaves the rifle on the back
    { const rs0 = BODY.rifle_slung; BODY.rifle_slung = { ...rs0, draw: (o, J, a, st, F) => { if (!(F && F._m21)) return rs0.draw(o, J, a, st, F); const g0 = a.gun || "carbine", mine = [F.prop, F.prop2].some((p) => p && p.type === g0 && (!p.m21 || p.m21 === "rifle_slung")); return rs0.draw(o, J, a, st, mine ? F : { ...F, prop: null }); } }; }
    // props: hatchet (head up the +y end, edge +x), machete (blade down the +y end) — solid shapes; the fight matrix swings them as bars
    if (!PROPS.hatchet) PROPS.hatchet = (g, o) => { el("path", { d: "M-1.1,-2.6 L1.1,-2.6 L1.3,15.6 L-1.3,15.6 Z", fill: (o && o.color) || "#6b4a2f", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g); el("path", { d: "M-1.8,11.6 L5.4,10.2 C7.4,12.2 7.4,17 5.4,19 L-1.8,17.6 Z", fill: "#9aa3aa", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g); };
    if (!PROPS.machete) PROPS.machete = (g, o) => { el("path", { d: "M-1.25,-3 L1.25,-3 L1.25,5 L-1.25,5 Z", fill: (o && o.color) || "#232323", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g); el("path", { d: "M-1.5,5 L1.7,5 L2.7,22 C2.9,27 1.7,30.4 -0.4,31.4 L-1.5,28 Z", fill: "#c3c8cc", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g); };
    if (H2_MATRIX && H2_MATRIX.WEAPON) for (const [k, v] of [["hatchet", { fam: "bar", len: 18 }], ["machete", { fam: "bar", len: 30 }]]) if (!Object.getOwnPropertyDescriptor(H2_MATRIX.WEAPON, k)) Object.defineProperty(H2_MATRIX.WEAPON, k, { value: v, enumerable: false, configurable: true, writable: true });
    // gun holds (how a held long gun is carried when not aiming): `prop: { type, hold }` (walks, runs and plain poses keep it, arms
    // steady) or the poses of the same names. grip2: where the support hand sits on the gun (false = the arm stays the pose's own)
    const HOLD21 = { low_ready: { h: [7, 12.5], aim: 44 }, patrol: { h: [5, 16], aim: 66, grip2: [9, -2] }, shoulder_carry: { h: [5.4, 4.9], aim: -138, grip2: false },
      one_hand_carry: { h: [3, 26], aim: 74, grip2: false }, overhead: { h: [-3, -24], aim: -4, grip2: [15, -2], elbow2: "up" } };
    for (const k in HOLD21) if (!GUN_HOLD[k]) GUN_HOLD[k] = { h: HOLD21[k].h, aim: HOLD21[k].aim };
    const joints0 = joints; // the hold's grip2 / elbow2 (a pass-through for every other pose: identical joints)
    joints = function (p) { const Hd = p && p.gunHold && HOLD21[p.gunHold]; if (!Hd || (Hd.grip2 === undefined && !Hd.elbow2)) return joints0(p); return joints0({ ...p, ...(p.grip2 === undefined && Hd.grip2 !== undefined ? { grip2: Hd.grip2 } : {}), ...(Hd.elbow2 && !p.elbow2 ? { elbow2: Hd.elbow2 } : {}) }); };
    const ST21 = [{ a: 6, k: 2 }, { a: -5, k: 1 }];
    const POSE21 = {
      low_ready: () => ({ lean: 5, ht: 6, legs: [{ a: 9, k: 4 }, { a: -8, k: 2 }], arms: [{ a: 30, e: 20 }, { a: 20, e: 60 }], gunHold: "low_ready", aim: 44 }),
      patrol: () => ({ lean: 3, ht: 3, legs: ST21, arms: [{ a: 30, e: 20 }, { a: 20, e: 60 }], gunHold: "patrol", aim: 66 }),
      shoulder_carry: () => ({ lean: 1, ht: -1, legs: ST21, arms: [{ a: 6, e: 8 }, { a: 20, e: 60 }], gunHold: "shoulder_carry", aim: -138 }),
      one_hand_carry: () => ({ lean: 2, legs: ST21, arms: [{ a: 8, e: 8 }, { a: 4, e: 4 }], gunHold: "one_hand_carry", aim: 74 }),
      overhead: () => ({ lean: 0, ht: -4, legs: [{ a: 7, k: 3 }, { a: -6, k: 2 }], arms: [{ a: 150, e: 10 }, { a: 160, e: 10 }], gunHold: "overhead", aim: -4 }),
      // kneeling low over a thing on the floor ≈ 24 units ahead of the feet (pick_up): the hands are placed by the step's arm path
      m21_pick: () => ({ lean: 50, bob: 30, ht: 18, legs: [{ ik: [14, 0], bend: "up" }, { ik: [-12, 0], bend: "down" }], arms: [{ ik: [20, -22], elbow: "down" }, { ik: [24, -12], elbow: "down" }] }),
    };
    for (const k in POSE21) if (!POSE[k]) POSE[k] = POSE21[k];
    window.H2.M21 = { LONG: LONG21, kindOf: kindOf21, SLOT: SLOT21, slotKind: slotKind21, accepts: accepts21, HOME: HOME21, propOf: propOf21, geo: geo21, contentAt: contentAt21, HOLD: HOLD21, gunMid: gunMid21 };
    window.H2.joints = joints; // the wrapper (stage.js destructures H.joints when it loads, after this file)
  }
  // ---- motion 21 pass: loadout END (rig)
  // ---- motion 22 pass: guns on the move + hand-overs START (rig, 2026-11-20) — guide/close-quarters.md "Guns on the move, hand-overs
  // (motion 22)". Additive: NEW poses only (nothing old changes). m22_shove_wind → m22_shove: a long gun held upright across the chest
  // in both hands, pulled in, then driven into the dead one (the muzzle shove, a knockdown); m22_aim_close: the retention aim (the gun
  // pulled in, stock tucked — point blank); m22_lower_table / m22_lay_table: standing, bent over a table, laying a carried body ON it.
  // The moving aim, the arm paths of give / grab_item / the pouch draw and lean_on are stage.js "motion 22 pass".
  {
    const P22 = {
      m22_shove_wind: () => ({ lean: -4, ht: 2, legs: [{ a: 16, k: 12 }, { a: -20, k: 6 }], arms: [{ a: 60, e: -10 }, { ik: [5, -52], elbow: "down" }], aim: -72 }),
      m22_shove: () => ({ lean: 18, bob: 4, ht: 6, legs: [{ a: 32, k: 26 }, { a: -30, k: 4 }], arms: [{ a: 60, e: -10 }, { ik: [21, -55], elbow: "down" }], aim: -68 }),
      m22_aim_close: () => ({ lean: 10, bob: 2, ht: 9, legs: [{ a: 16, k: 14 }, { a: -18, k: 5 }], arms: [{ a: 60, e: -10 }, { ik: [5, -68], elbow: "down" }], aim: 0 }),
      m22_lower_table: () => ({ lean: 20, ht: 6, legs: [{ a: 10, k: 6 }, { a: -10, k: 4 }], arms: [{ ik: [20, -52], elbow: "down" }, { ik: [24, -50], elbow: "down" }] }),
      m22_lay_table: () => ({ lean: 40, bob: 3, ht: 10, legs: [{ a: 12, k: 10 }, { a: -14, k: 6 }], arms: [{ ik: [26, -44], elbow: "down" }, { ik: [30, -42], elbow: "down" }] }),
    };
    for (const k in P22) if (!POSE[k]) POSE[k] = P22[k];
  }
  // ---- motion 22 pass: guns on the move + hand-overs END (rig)
  // ---- motion 23 pass: tired / winded START (rig, 2026-11-20, owner: "the tired pose is one single bend-over-and-pant for every
  // case") — guide/everyday-acting.md "Tired, winded, hurt (motion 23)". Additive: NEW poses only (any motion level) + the table
  // H2.TIRED23 (which hands rest on something while the body breathes, the pose's group) that stage.js "motion 23 pass" (the
  // breath layer, step `tired`) and pipeline/h2/tired-check.mjs read. Side view, facing right; places are in figure units from the
  // root (the floor under the hip; a standing figure is ≈ 96 tall): a wall AHEAD at x ≈ 30, a desk / counter / sink edge at
  // x ≈ 22, top y ≈ −44 (the `scrub` counter).
  {
    const KN23 = () => [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }];
    // a point on the spine at fraction u from the hip, `off` units out to the FRONT of the body (+) or the back (−)
    const spine23 = (J, u, off = 0) => { const d = [J.neck[0] - J.hip[0], J.neck[1] - J.hip[1]], n = Math.hypot(d[0], d[1]) || 1; return [J.hip[0] + d[0] * u - (d[1] / n) * off, J.hip[1] + d[1] * u + (d[0] / n) * off]; };
    const on23 = (p, f) => { const J = joints({ ...p, arms: undefined }); return { ...p, arms: f(J) }; };
    const knee23 = (J, i, dx = 1, dy = -2.5) => ({ ik: [J.knee[i][0] + dx, J.knee[i][1] + dy], elbow: "down" });
    const P23 = {
      // ---- standing, braced on something
      // one hand flat on a wall AHEAD (x ≈ 30), the body leaning into it, the head hanging; the other arm hangs
      brace_wall: () => on23({ lean: 22, ht: 16, legs: [{ a: 4, k: 5 }, { a: -16, k: 2 }] }, (J) => [{ ik: [J.sh[0] + 1, J.sh[1] + 28], elbow: "back" }, { ik: [29, -84], elbow: "down" }]),
      // more spent: the forearm flat up the wall (x ≈ 27), the brow against it
      brace_wall_arm: () => on23({ lean: 28, ht: 16, legs: [{ a: 3, k: 6 }, { a: -18, k: 3 }] }, (J) => [{ ik: [J.sh[0] + 1, J.sh[1] + 28], elbow: "back" }, { ik: [26, -93.5], elbow: "fwd" }]), // the forearm up the wall at x ≈ 27; armFront set below
      // both hands on a desk / counter / sink / cart edge ahead (x ≈ 22, y ≈ −44), arms locked, the head down between them
      brace_low: () => ({ lean: 44, bob: 2, ht: 14, legs: [{ a: 3, k: 5 }, { a: -12, k: 3 }], arms: [{ ik: [21, -45], elbow: "back" }, { ik: [24, -44], elbow: "back" }] }),
      // both hands stacked on the top of a long tool planted upright ahead (fork, staff, sledge, bat …: hand 1 at y −48, the foot of
      // a 45–48 long tool on the floor) — stage.js stands the held prop upright under the hands
      lean_tool: () => ({ lean: 24, ht: 14, legs: [{ a: 8, k: 4 }, { a: -12, k: 2 }], arms: [{ ik: [17, -53], elbow: "down" }, { ik: [17, -48], elbow: "down" }] }),
      // the same on a short bar (crowbar, pry bar, axe ≈ 33 long: hand 1 at y −34), bent lower over it
      lean_tool_low: () => ({ lean: 40, bob: 3, ht: 14, legs: [{ a: 8, k: 6 }, { a: -12, k: 3 }], arms: [{ ik: [17, -38], elbow: "down" }, { ik: [17, -34], elbow: "down" }] }),
      // ---- standing, nothing to lean on
      // hands on the hips, chest out, the head tipped back gulping air (a fit body getting its breath back)
      head_back: () => on23({ lean: -5, ht: -17, legs: [{ a: 9, k: 2 }, { a: -8, k: 1 }] }, (J) => { const w = spine23(J, 0.22); return [{ ik: [w[0] - 2.5, w[1]], elbow: "back" }, { ik: [w[0] + 3, w[1]], elbow: "fwd" }]; }),
      // hands on the hips, bent a little forward, the head down (walking it off)
      hips_bent: () => on23({ lean: 24, ht: 12, legs: [{ a: 9, k: 4 }, { a: -8, k: 2 }] }, (J) => { const w = spine23(J, 0.2); return [{ ik: [w[0] - 3, w[1] + 1], elbow: "back" }, { ik: [w[0] + 1.5, w[1] + 1], elbow: "up" }]; }),
      // bent forward, one hand on the front knee, the other arm hanging with what it holds (a gun, a knife, a pan: the hand 1 prop)
      bent_hold: () => on23({ lean: 42, bob: 5, ht: 14, legs: [{ a: 10, k: 8 }, { a: -10, k: 3 }] }, (J) => [knee23(J, 0), { ik: [J.sh[0] + 6, J.sh[1] + 26], elbow: "fwd" }]),
      // ---- low
      // down on one knee, both hands on the up knee / thigh, the head hanging
      kneel_spent: () => on23({ lean: 36, bob: 20, ht: 20, legs: KN23() }, (J) => [knee23(J, 0, 2, -3), { ik: [(J.knee[0][0] + J.hip[0]) / 2 + 3, (J.knee[0][1] + J.hip[1]) / 2 - 2], elbow: "down" }]),
      // on hands and knees, the head hanging (spent, or sick)
      all_fours: () => ({ lean: 78, bob: 23, ht: 22, legs: [{ ik: [-21, -1], bend: "down" }, { ik: [-23, 0], bend: "down" }], arms: [{ ik: [27, 0], elbow: "back" }, { ik: [31, 0], elbow: "back" }] }),
      // part-way down a wall behind (lean_wall → slide_wall_mid → sit_wall; stage step `slide_down`)
      slide_wall_mid: () => ({ lean: -9, bob: 21, ht: 6, legs: [{ ik: [15, 0], bend: "up" }, { ik: [11, 0], bend: "up" }], arms: [{ ik: [-7, -28], elbow: "back" }, { ik: [-5, -27], elbow: "back" }] }),
      // on the floor, legs out straight, leaning back on both hands, the head back
      sit_legs_out: () => ({ lean: -28, bob: 40, ht: -8, legs: [{ ik: [45, -1] }, { ik: [43, 0] }], arms: [{ ik: [-21, -1], elbow: "back" }, { ik: [-18, -1], elbow: "back" }] }),
      // flat on the back, one knee up, one hand on the chest, the other arm flung out (the breath layer lifts the chest)
      lie_gasp: () => ({ lean: 0, rot: -90, pivot: [0, 0], lift: -2, ht: -6, legs: [{ a: 38, k: 78 }, { a: -2, k: 0 }], arms: [{ a: 150, e: 10 }, { ik: [9, -66], elbow: "fwd" }] }),
      // ---- sick
      // doubled over to throw up: one hand braced on the front knee, the other on the stomach, the head thrust down and forward
      retch: () => on23({ lean: 58, bob: 6, ht: 22, legs: [{ ik: [13, 0] }, { ik: [-9, 0] }] }, (J) => { const b = spine23(J, 0.32, 4); return [knee23(J, 0, 2, -3), { ik: b, elbow: "down" }]; }),
      // the same with the hand on a support ahead (sink, cart, rail: x ≈ 24, y ≈ −44)
      retch_brace: () => on23({ lean: 52, bob: 4, ht: 24, legs: [{ ik: [11, 0] }, { ik: [-10, 0] }] }, (J) => { const b = spine23(J, 0.32, 4); return [{ ik: [25, -44], elbow: "back" }, { ik: b, elbow: "down" }]; }),
      // ---- hurt
      // the hurt arm (1) held bent across the stomach, the other hand gripping it above the elbow, hunched over it
      clutch_arm: () => { const p = { lean: 12, ht: 12, legs: [{ a: 6, k: 4 }, { a: -7, k: 2 }] }; let J = joints({ ...p, arms: undefined }); const a1 = { ik: spine23(J, 0.3, 4.5), elbow: "down" }; J = joints({ ...p, arms: [{ a: 6, e: 10 }, a1] }); return { ...p, arms: [{ ik: [J.elbow[1][0] + 2, J.elbow[1][1] - 1.5], elbow: "down" }, a1], armFront: 0 }; },
      // a hand pressed to the ribs, bent toward it, the other arm hanging
      clutch_side: () => on23({ lean: 16, ht: 12, legs: [{ a: 4, k: 7 }, { a: -7, k: 3 }] }, (J) => { const r = spine23(J, 0.58, 2.2); return [{ a: 8, e: 22 }, { ik: r, elbow: "down" }]; }),
      // the weight on the back leg, the hurt front leg out with the foot barely down, a hand on that knee
      clutch_knee: () => on23({ lean: 30, bob: 4, ht: 14, legs: [{ ik: [14, -1] }, { ik: [-3, 0] }] }, (J) => [{ ik: [(J.knee[0][0] + J.hip[0]) / 2 + 2, (J.knee[0][1] + J.hip[1]) / 2 - 2], elbow: "down" }, knee23(J, 0, 2, -3)]),
    };
    { const f0 = P23.brace_wall_arm; P23.brace_wall_arm = () => ({ ...f0(), armFront: 1 }); } // the forearm between the brow and the wall
    for (const k in P23) { if (POSE[k]) throw new Error("H2 rig: motion 23 pose name taken: " + k); POSE[k] = P23[k]; }
    // plant = the hands resting ON something (they stay put while the breath layer moves the chest); group = what kind of rest;
    // lie = the body lies (the breath lifts the chest instead of rocking the back). Old poses listed too (they get the layer as well).
    const TIRED23 = {
      hands_on_knees: { plant: [0, 1], group: "bent" }, bent_hold: { plant: [0], group: "bent" }, hips_bent: { plant: [0, 1], group: "stand" },
      head_back: { plant: [0, 1], group: "stand" }, hands_on_head: { plant: [], group: "stand" }, wipe_brow: { plant: [], group: "stand" },
      brace_wall: { plant: [1], group: "wall" }, brace_wall_arm: { plant: [1], group: "wall" }, lean_wall: { plant: [], group: "wall_back" },
      brace_low: { plant: [0, 1], group: "low" }, lean_tool: { plant: [0, 1], group: "tool", tool: 48 }, lean_tool_low: { plant: [0, 1], group: "tool", tool: 34 },
      kneel_spent: { plant: [0, 1], group: "floor" }, all_fours: { plant: [0, 1], group: "floor" }, sit_legs_out: { plant: [0, 1], group: "floor" },
      slide_wall_mid: { plant: [0, 1], group: "wall_back" }, sit_wall: { plant: [0, 1], group: "wall_back" }, sit_slump: { plant: [], group: "seat" },
      sit_elbows_knees: { plant: [0, 1], group: "seat" }, lie_gasp: { plant: [], group: "lie", lie: true }, lie_back: { plant: [], group: "lie", lie: true },
      retch: { plant: [0], group: "sick" }, retch_brace: { plant: [0], group: "sick" },
      clutch_arm: { plant: [], group: "hurt", wound: "arm" }, clutch_side: { plant: [], group: "hurt", wound: "side" }, clutch_knee: { plant: [0, 1], group: "hurt", wound: "knee" },
    };
    window.H2.TIRED23 = TIRED23;
  }
  // ---- motion 23 pass: tired / winded END (rig)
  // ---- motion 30 E5 (rig, 2026-11-22, H2-E018 v12 E5: sleeping Leo in a navy puffer showed a coat / arm segment sticking straight up,
  // p02 sh_s2_036_1). Not a garment bug: the side-lying poses are a standing figure turned -90° about the feet, so its FRONT faces the
  // sky — an arm written "forward" (sleep_curl's front arm a 58, lie_side's a 60 / a 40) rose straight up into the air against gravity;
  // as a bare stick it was a thin line, in a jacket / coat sleeve (6 units wide) it read as a coloured post on the body. Gated (h2/cast.json
  // motion ≥ 30, an older episode keeps its drawing): the arms REST — the back arm along the floor under the head (the pillow arm), the
  // front arm laid along the body with the hand on the hip / thigh. Legs unchanged (the curl still reads). guide/everyday-acting.md.
  {
    const M30r = () => { const c = typeof window !== "undefined" && window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 30); };
    const REST30 = {
      sleep_curl: (p) => ({ ...p, arms: [p.arms[0], { a: 12, e: 26 }] }), // the back arm already lies under the head
      lie_side: (p) => ({ ...p, arms: [{ a: 152, e: 14 }, { a: 10, e: 22 }] }),
    };
    for (const k in REST30) { const f0 = POSE[k]; if (!f0) continue; POSE[k] = (...args) => { const p = f0(...args); return M30r() && p && Array.isArray(p.arms) ? REST30[k](p) : p; }; }
    // fuel_can (motion 30, 2026-11-22, H2-E018 p10 sh_s10_039–050): the plain red square read as a box — a real red plastic petrol
    // jerrycan: rounded body, the X pressing on the side, a three-bar top handle, a black screw spout; same box (x −4.5…4.5, y −2.6…9)
    // and the same grip point, so every placement stays where it was. Older episodes keep the square.
    const fc0 = PROPS.fuel_can;
    if (fc0) PROPS.fuel_can = (g, o) => {
      if (!M30r()) return fc0(g, o);
      const c = (o && o.color) || "#c8102e", dk = "#8e0b20";
      el("path", { d: "M-4.1,0 L3.4,0 C4.1,0 4.5,0.4 4.5,1.1 L4.5,8.1 C4.5,8.6 4.1,9 3.6,9 L-3.6,9 C-4.1,9 -4.5,8.6 -4.5,8.1 L-4.5,0.4 C-4.5,0.2 -4.3,0 -4.1,0 Z", fill: c, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-3.2,1.6 L3.2,7.6 M3.2,1.6 L-3.2,7.6", stroke: dk, "stroke-width": 0.7, "stroke-linecap": "round" }, g); // the X pressing
      el("path", { d: "M-3.9,1 L-3.9,8.2", stroke: "#e8505f", "stroke-width": 0.5, "stroke-linecap": "round", opacity: 0.8 }, g); // a light edge
      el("path", { d: "M-3.4,0 L-3.4,-2.3 L1.4,-2.3 L1.4,0 M-1.8,-2.3 L-1.8,0 M-0.2,-2.3 L-0.2,0", fill: "none", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g); // three-bar handle
      el("path", { d: "M2.4,0 L3.1,-1.8 L4.6,-1.8 L4.4,0 Z", fill: "#1c1c1c", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g); // screw spout
    };
  }
  // ---- motion 30 E5 END (rig)