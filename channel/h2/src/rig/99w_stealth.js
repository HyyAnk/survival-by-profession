  // ================================================================ STEALTH PASS (2026-11-24, no motion level), rig side. Guide: pipeline/h2/guide/stealth.md
  // Poses for hiding / sneaking / playing dead, the searching dead's sniff and look-about, the cover-to-cover low run, and the
  // held-breath face. Nothing here draws unless a stage step names it (the stage side: src/stage/99w_stealth.js): older shots are untouched.
  // Side view, facing right, figure 100 tall, feet at 0 (y − = up).
  {
    // held breath: lips pressed (no mouth), eyes screwed half shut, no blink (the stage adds the puffed cheeks in the head group)
    EXPR.held_breath = { eyes: "squint", noBlink: true };
    // playing dead: eyes shut, no blink, slack (the dead sniff and pass)
    EXPR.play_dead = { eyes: "closed", noBlink: true };
    // a searching dead one: the blank eyes look hard to one side (gaze set per frame by the stage)
    EXPR.z_search = { eyes: "blank", mouth: "zombie" };

    // ---- the living
    // behind cover: down low on the heels, head under the cover line, one hand on the floor, the other by the knee
    POSE.st_crouch = () => ({ lean: 52, bob: 30, ht: 22, legs: [{ ik: [9, 0] }, { ik: [-5, 0] }], arms: [{ ik: [21, -2], elbow: "down" }, { ik: [17, -16], elbow: "down" }] });
    // pressed back against the cover (a wall / a counter at the back): sitting on the heels, back upright, hands on the knees, head turned
    POSE.st_back_cover = () => ({ lean: -4, bob: 42, ht: -2, legs: [{ ik: [20, -1], bend: "up" }, { ik: [16, -1], bend: "up" }], arms: [{ ik: [14, -20], elbow: "down" }, { ik: [17, -22], elbow: "down" }] });
    // the sneak frozen mid-step (a head turned this way): low, weight back, both hands out a little for balance, dead still
    POSE.st_freeze = () => ({ lean: 22, bob: 17, ht: 8, legs: [{ ik: [14, 0] }, { ik: [-12, 0] }], arms: [{ a: 38, e: 46 }, { a: 22, e: 54 }] });
    // rising just enough to look over the cover: knees still bent, both hands on the cover top ahead, the eyes above it
    POSE.st_peek_over = () => ({ lean: 8, bob: 16, ht: -4, legs: [{ ik: [9, 0] }, { ik: [-6, 0] }], arms: [{ ik: [18, -50], elbow: "down" }, { ik: [21, -51], elbow: "down" }] });
    // looking under a gap (a door, a car): flat on the belly, chin on the floor
    POSE.st_peek_under = () => ({ ...CYCLE.low_crawl(0.25), ht: -6 });
    // flat on the belly, still (under a bed / a car / a table, prone in tall grass)
    POSE.st_prone = () => ({ ...CYCLE.low_crawl(0.25) });
    // tucked small under a table: sitting, knees up to the chin, arms round the shins, head down
    POSE.st_tuck = () => ({ lean: 46, bob: 44, ht: 30, legs: [{ ik: [14, -1], bend: "up" }, { ik: [12, -1], bend: "up" }], arms: [{ ik: [17, -12] }, { ik: [19, -13] }] });
    // standing inside a closet / locker: pressed to the back, arms in close, a hand at the chest, chin down
    POSE.st_closet = () => ({ lean: -3, ht: 8, legs: [{ a: 3, k: 2 }, { a: -2, k: 1 }], arms: [{ ik: [4, -60], elbow: "down" }, { ik: [6, -64], elbow: "down" }] });
    // ducked down inside a vehicle (below the windows): folded over the knees
    POSE.st_duck = () => ({ lean: 46, bob: 34, ht: 20, legs: [{ ik: [12, 0], bend: "up" }, { ik: [9, 0], bend: "up" }], arms: [{ ik: [20, -14], elbow: "down" }, { ik: [22, -18], elbow: "down" }] });
    // playing dead among bodies: flat on the back, limbs slack and splayed (lie_back is a neat lie; this one has fallen)
    POSE.st_play_dead = () => ({ lean: 0, rot: -90, pivot: [0, 0], lift: -2, ht: 10, legs: [{ a: 14, k: 22 }, { a: -6, k: 4 }], arms: [{ a: 40, e: 30 }, { a: -24, e: 12 }] });
    // the misstep: the foot came down on it — the body jerks up and back, the arms fly out, the weight on the back foot
    POSE.st_misstep = () => ({ lean: -8, bob: 6, ht: 4, legs: [{ a: 24, k: 22 }, { a: -12, k: 8 }], arms: [{ a: 58, e: -14 }, { a: 44, e: -8 }] });
    // crouched throw (distract): wound up low (a stone / bottle / can in hand 1) and the release, still low
    POSE.st_throw_wind = () => ({ lean: 14, bob: 20, ht: 2, legs: [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }], arms: [{ ik: [16, -32], elbow: "down" }, { a: -122, e: 40 }] });
    POSE.st_throw_release = () => ({ lean: 26, bob: 20, ht: 0, legs: [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }], arms: [{ ik: [14, -30], elbow: "down" }, { a: 112, e: -4 }] });
    // the low run between covers (gait st_lowrun: a run bent double, the arms in)
    // the creep: a crouched walk, knees deep, the head down at a counter's height, short careful steps (gait st_creep; sneak_to's default)
    CYCLE.st_creep = (ph) => { const th = ph * 2 * Math.PI; return { lean: 34, bob: 24 - 1.5 * Math.abs(Math.cos(th)), ht: 14, legs: [0, Math.PI].map((off) => ({ a: 16 * Math.sin(th + off) + 26, k: 66 + 18 * Math.max(0, Math.sin(th + off + 1.3)) })), arms: [{ a: 46, e: 52 }, { a: 34, e: 60 }] }; };
    POSE.st_creep = () => CYCLE.st_creep(0.25);
    CYCLE.st_lowrun = (ph) => { const p = CYCLE.run(ph, { lean: 34 }); return { ...p, bob: (p.bob || 0) + 12, ht: 6, arms: p.arms.map((a, i) => ({ a: a.a * 0.55 + 18, e: 96 + 6 * i })) }; };

    // a stone in the hand (distract): a small grey lump held in the fist
    PROPS.st_stone = (g) => { el("path", { d: "M-2.2,0 Q-2,-2 0,-2.3 Q2.1,-2 2.3,0 Q2,2 0,2.1 Q-2,2 -2.2,0 Z", fill: "#8d8a82", stroke: INK, "stroke-width": 0.7 }, g); };
    // ---- the dead
    // sniffing the air: the head tipped up and forward, the arms half down (the reach dropped), weight forward
    POSE.z_sniff = () => ({ lean: 12, ht: -20, legs: [{ a: 9, k: 6 }, { a: -7, k: 3 }], arms: [{ a: 50, e: -6 }, { a: 42, e: -10 }] });
    // sniffing low (at a hiding place, a body on the floor): bent over, head down toward it
    POSE.z_sniff_low = () => ({ lean: 40, ht: 24, bob: 4, legs: [{ a: 14, k: 12 }, { a: -10, k: 6 }], arms: [{ a: 40, e: -4 }, { a: 30, e: -8 }] });
    // listening: frozen mid-sway, head cocked, arms hanging lower
    POSE.z_listen = () => ({ lean: 10, ht: -8, legs: [{ a: 7, k: 4 }, { a: -6, k: 3 }], arms: [{ a: 36, e: -4 }, { a: 30, e: -8 }] });
  }
