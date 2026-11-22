  // ===== natural-motion pass: everyday acting (2026-11-06) ===== Guide: pipeline/h2/guide/everyday-acting.md
  // The library was rich in combat and thin in daily life (planners hand-built ~930 inline poses and mixed kneel + reach_forward
  // 583 times). Side view, facing right; figure units: ground y = 0, hip −46, shoulder ≈ −73, mouth ≈ (7, −80), forehead ≈ (8, −92),
  // ear ≈ (0, −86). Poses that put the hands on the body's own joints (knees) compute them with joints().
  {
    const ST = () => [{ a: 5, k: 2 }, { a: -4, k: 1 }];
    const SIT = () => [{ ik: [21, 0], bend: "up" }, { ik: [19, 0], bend: "up" }];
    const KNEEL = () => [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }];
    const onKnees = (p, dx = [1, 3], dy = [-2, -3]) => { const J = joints(p); return { ...p, arms: [{ ik: [J.knee[0][0] + dx[0], J.knee[0][1] + dy[0]], elbow: "down" }, { ik: [J.knee[1][0] + dx[1], J.knee[1][1] + dy[1]], elbow: "down" }] }; };
    const NEW_POSE = {
      // ---- standing attitudes
      hands_on_hips: () => ({ lean: 1, ht: -2, legs: [{ a: 8, k: 1 }, { a: -7, k: 1 }], arms: [{ ik: [-3, -50], elbow: "back" }, { ik: [4, -50], elbow: "fwd" }] }),
      shrug: () => ({ lean: -2, ht: -4, legs: ST(), arms: [{ a: 16, e: 80 }, { a: 24, e: 76 }] }),
      think_chin: () => ({ lean: 3, ht: 8, legs: ST(), arms: [{ ik: [7, -57], elbow: "down" }, { ik: [8, -79], elbow: "down" }] }),
      hand_to_ear: () => ({ lean: 6, ht: -3, legs: [{ a: 9, k: 3 }, { a: -6, k: 1 }], arms: [{ a: 4, e: 8 }, { ik: [1, -86], elbow: "fwd" }] }),
      look_far: () => ({ lean: 3, ht: -6, legs: [{ a: 9, k: 2 }, { a: -7, k: 1 }], arms: [{ a: 4, e: 8 }, { ik: [10, -91], elbow: "fwd" }] }),
      wipe_brow: () => ({ lean: 7, ht: 8, legs: ST(), arms: [{ a: 6, e: 8 }, { ik: [7, -93], elbow: "fwd" }] }),
      hands_up: () => ({ lean: -4, ht: -2, legs: [{ a: 6, k: 2 }, { a: -6, k: 1 }], arms: [{ a: 78, e: 98 }, { a: 122, e: 58 }] }), // "don't shoot": two L-shaped arms, both visible
      hands_clasped: () => ({ lean: 4, ht: 10, legs: ST(), arms: [{ ik: [11, -63], elbow: "down" }, { ik: [12, -64], elbow: "down" }] }),
      hands_in_back: () => ({ lean: 1, ht: -1, legs: ST(), arms: [{ ik: [-7, -50], elbow: "down" }, { ik: [-6, -51], elbow: "down" }] }),
      wait_shift: () => ({ lean: 0, legs: [{ a: 3, k: 0 }, { a: -10, k: 13 }], arms: [{ a: 4, e: 6 }, { a: -8, e: 8 }] }),
      lean_wall: () => ({ lean: -7, bob: 0.5, ht: 3, legs: [{ ik: [9, 0] }, { ik: [4, 0] }], arms: [{ a: -14, e: 6 }, { a: -6, e: 10 }] }), // a wall BEHIND (face away from it)
      peek: () => ({ lean: 16, ht: -2, legs: [{ a: 2, k: 5 }, { a: -15, k: 4 }], arms: [{ a: 6, e: 10 }, { ik: [12, -66], elbow: "down" }] }), // round a corner AHEAD (the hand on its edge)
      reach_up_high: () => ({ lean: -5, ht: -14, legs: [{ a: 4, k: 0 }, { a: -4, k: 0 }], arms: [{ a: 160, e: 6 }, { a: 170, e: 2 }] }), // a top shelf
      hands_on_knees: () => onKnees({ lean: 64, bob: 9, ht: -16, legs: [{ ik: [9, 0] }, { ik: [-3, 0] }] }), // out of breath (CYCLE.pant = the heaving version)
      // ---- with other people
      hug: () => ({ lean: 8, ht: 4, legs: [{ a: 10, k: 3 }, { a: -8, k: 1 }], arms: [{ ik: [14, -74], elbow: "down" }, { ik: [16, -65], elbow: "down" }] }), // two huggers ≈ 16 units apart, facing
      comfort: () => ({ lean: 5, ht: 6, legs: ST(), arms: [{ a: 6, e: 8 }, { ik: [20, -72], elbow: "down" }] }), // the hand on the shoulder of someone ≈ 20 units ahead
      // ---- eating, drinking, the phone
      drink: () => ({ lean: -3, ht: -16, legs: ST(), arms: [{ a: 6, e: 8 }, { ik: [9, -82], elbow: "down" }] }),
      eat: () => ({ lean: 5, ht: 8, legs: ST(), arms: [{ ik: [11, -61], elbow: "down" }, { ik: [8, -80], elbow: "down" }] }), // bowl in the back hand
      // ---- low work
      pick_floor: () => { const p = { lean: 78, bob: 22, ht: 2, legs: [{ ik: [10, 0] }, { ik: [-6, 0] }] }, J = joints(p); return { ...p, arms: [{ ik: [J.knee[0][0] + 2, J.knee[0][1] - 2], elbow: "down" }, { ik: [31, -2], elbow: "down" }] }; }, // the back hand on the knee // squat, one hand on the floor ahead
      kneel_reach: () => ({ lean: 14, bob: 20, legs: KNEEL(), arms: [{ a: 74, e: 0 }, { a: 82, e: 0 }] }),
      kneel_tend: () => ({ lean: 66, bob: 22, ht: 6, legs: KNEEL(), arms: [{ ik: [27, -6], elbow: "down" }, { ik: [31, -7], elbow: "down" }] }), // hands on someone lying ahead (first aid)
      kneel_phone: () => ({ lean: 10, bob: 20, ht: 16, legs: KNEEL(), arms: [{ a: 6, e: 10 }, { a: 18, e: 112 }] }),
      // ---- sitting
      sit_phone: () => ({ lean: 2, bob: 20, ht: 16, legs: SIT(), arms: [{ a: 30, e: 36 }, { a: 18, e: 112 }] }),
      sit_type: () => ({ lean: 6, bob: 20, ht: 6, legs: SIT(), arms: [{ ik: [20, -43], elbow: "down" }, { ik: [23, -44], elbow: "down" }] }), // at a desk (CYCLE.type)
      sit_slump: () => ({ lean: 16, bob: 20, ht: 22, legs: SIT(), arms: [{ a: 26, e: 18 }, { a: 20, e: 14 }] }),
      sit_elbows_knees: () => { const p = { lean: 36, bob: 20, ht: -2, legs: SIT() }, J = joints(p); return { ...p, arms: [{ ik: [J.knee[0][0] + 5, J.knee[0][1] - 9], elbow: "down" }, { ik: [J.knee[1][0] + 6, J.knee[1][1] - 9], elbow: "down" }] }; },
      sit_wall: () => onKnees({ lean: -8, bob: 40, ht: 4, legs: [{ ik: [22, -1], bend: "up" }, { ik: [17, -1], bend: "up" }] }, [0, 2], [-1, -2]), // floor, back to a wall behind
      // ---- lying
      sleep_curl: () => ({ lean: 10, rot: -90, pivot: [0, 0], lift: -2, ht: 6, legs: [{ a: 36, k: 70 }, { a: 28, k: 76 }], arms: [{ a: 162, e: -24 }, { a: 58, e: 48 }] }), // the back arm under the head // with expr "sleeping"
    };
    for (const k in NEW_POSE) { if (POSE[k]) throw new Error("H2 rig: everyday pose name taken: " + k); POSE[k] = NEW_POSE[k]; }
    const TAU = 2 * Math.PI, w = (ph) => ((ph % 1) + 1) % 1;
    const NEW_CYCLE = {
      // come here: the front forearm flicks in toward the face twice per cycle (rate ≈ 1)
      beckon: (ph) => { const s = Math.pow(Math.abs(Math.sin(TAU * w(ph))), 1.2); return { lean: 2, ht: -2, legs: ST(), arms: [{ a: 4, e: 8 }, { a: 64, e: 48 + 58 * s }] }; },
      // typing at a desk: the hands peck alternately (rate ≈ 2.5)
      type: (ph) => { const p = w(ph), a = Math.max(0, Math.sin(TAU * p)), b = Math.max(0, -Math.sin(TAU * p)); return { ...NEW_POSE.sit_type(), arms: [{ ik: [20 + 0.6 * a, -43 + 1.6 * a], elbow: "down" }, { ik: [23 + 0.6 * b, -44 + 1.6 * b], elbow: "down" }] }; },
      // out of breath, hands on the knees, the back heaving (rate ≈ 1.3)
      pant: (ph) => { const s = Math.sin(TAU * w(ph)); return onKnees({ lean: 67 + 3 * s, bob: 9 + 0.8 * s, ht: -16 - 3 * s, legs: [{ ik: [9, 0] }, { ik: [-3, 0] }] }); },
      // a nod (yes): the head dips and comes back (rate ≈ 1.6; 2–3 cycles)
      nod: (ph) => { const s = Math.pow(Math.max(0, Math.sin(TAU * w(ph))), 1.5); return { lean: 2, ht: -1 + 12 * s, legs: ST(), arms: [{ a: 8, e: 8 }, { a: -6, e: 10 }] }; },
      // sobbing: hands to the face, the shoulders shaking (rate ≈ 2.2)
      sob: (ph) => { const s = Math.sin(TAU * w(ph)), j = Math.sin(TAU * 2 * w(ph)); return { lean: 10 + 3 * s, ht: 16 + 3 * j, bob: 0.6 * s, legs: [{ a: 4, k: 2 }, { a: -3, k: 1 }], arms: [{ ik: [9, -82 + 1.2 * s] }, { ik: [11, -80 + 1.2 * s] }] }; },
      // wiping / scrubbing / stirring: the front hand circles. o: { y (hand height, default −44 = a counter; −8 = the floor:
      // then the actor kneels), x (default 22), r (radius, default 4) }; rate ≈ 1.5
      scrub: (ph, o = {}) => { const p = TAU * w(ph), low = (o.y ?? -44) > -20, r = o.r ?? 4, x = (o.x ?? (low ? 29 : 22)) + r * Math.cos(p), y = (o.y ?? -44) + r * 0.45 * Math.sin(p);
        return low ? { lean: 62 + 3 * Math.cos(p), bob: 22, ht: 4, legs: KNEEL(), arms: [{ ik: [24, -4], elbow: "down" }, { ik: [x, y], elbow: "down" }] }
          : { lean: 10 + 1.5 * Math.cos(p), ht: 10, legs: ST(), arms: [{ ik: [16, -48], elbow: "down" }, { ik: [x, y], elbow: "down" }] }; },
      // shifting weight from foot to foot while waiting (rate ≈ 0.25: one shift each way in 4 s)
      fidget: (ph) => { const s = Math.sin(TAU * w(ph)), u = (s + 1) / 2; return { lean: 0.5 * s, legs: [{ a: 3 + 3 * (1 - u), k: 12 * (1 - u) }, { a: -4 - 5 * u, k: 12 * u }], arms: [{ a: 4, e: 6 }, { a: -8, e: 8 }] }; },
    };
    for (const k in NEW_CYCLE) { if (CYCLE[k]) throw new Error("H2 rig: everyday cycle name taken: " + k); CYCLE[k] = NEW_CYCLE[k]; }
  }
  // ===== GROUND FIGHT KIT (2026-11-07, owner: "fights must be thought through — zombies on the floor, coming up through the
  // floor, long / short weapons, guns, a one-hand weapon with a pistol in the other hand") ===== Guide: guide/ground-fights.md
  // Every blow here puts its striking point (blade / tool end / foot) on a head lying ON THE FLOOR (figure y ≈ −2 … −12) at a
  // fixed stand-off ahead of the attacker; the stage places the attacker by that point (strike `ground`, stage.js).
  {
    const KNEEL = () => [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }];
    const WIDE = () => [{ ik: [24, 0] }, { ik: [-22, 0] }];
    const GK = {
      // ---- two-hand bar family (crowbar, pipe, bat, axe, golf club…: the tool along the hand-1 forearm): overhead → down to the floor
      bar_ground_wind: () => ({ lean: -4, bob: 6, ht: -6, legs: [{ ik: [16, 0] }, { ik: [-20, 0] }], arms: [{ a: 168, e: 14 }, { a: 176, e: 8 }] }),
      bar_ground_chop: () => ({ lean: 28, bob: 16, ht: 18, legs: WIDE(), arms: [{ a: 70, e: -28 }, { a: 66, e: -26 }], reachTip: 34, ground: true }), // the end at head height (−11), ≈ 57 ahead
      // ---- staff / spear / pitchfork (aim + grip2): raised, then driven point-down into the floor ahead
      staff_ground_wind: () => ({ lean: 4, bob: 6, ht: 2, legs: [{ ik: [18, 0] }, { ik: [-20, 0] }], arms: [{ a: 120, e: 30 }, { a: 150, e: -40 }], aim: -35, grip2: [13, 0], elbow2: "down", reachTip: 68 }),
      staff_ground_thrust: () => ({ lean: 10, bob: 10, ht: 16, legs: WIDE(), arms: [{ a: 52, e: 0 }, { a: 86, e: -34 }], aim: 38, grip2: [13, 0], elbow2: "down", reachTip: 68, ground: true }),
      // ---- sledge / maul / two-hand axe (aim + grip2 at the shaft end): sledge_lift → down onto the floor
      sledge_ground_smash: () => ({ lean: 32, bob: 14, ht: 16, legs: WIDE(), arms: [{ a: 68, e: -12 }, { a: 64, e: -14 }], aim: 58, grip2: [-5, 0], elbow2: "down", reachTip: 44, ground: true }), // head ≈ 72 ahead
      // ---- a knife held along the forearm (combat_knife without the CQB kit): kneel, pin with the free hand, plunge
      knife_ground_wind: () => ({ lean: 24, bob: 20, ht: 12, legs: KNEEL(), arms: [{ ik: [22, -8], elbow: "down" }, { a: 160, e: 10 }] }),
      knife_ground_stab: () => ({ lean: 48, bob: 22, ht: 20, legs: KNEEL(), arms: [{ ik: [24, -6], elbow: "down" }, { ik: [24, -20], elbow: "back" }], reachTip: 12, ground: true }),
      // ---- CQB knives (the E029 kit: blade angle per hand, relative to the forearm): kneel and drive the blade down (_r = hand 1,
      // _l = hand 0); the other hand pins the body (its knife held back)
      blade_ground_r_wind: () => ({ lean: 22, bob: 20, ht: 12, legs: KNEEL(), arms: [{ ik: [22, -10], elbow: "down" }, { a: 158, e: 12 }], cqb: { blade: [-40, 175], hand: 1 }, reachTip: 12.6 }),
      blade_ground_r: () => ({ lean: 46, bob: 22, ht: 20, legs: KNEEL(), arms: [{ ik: [22, -8], elbow: "down" }, { ik: [25, -22], elbow: "back" }], cqb: { blade: [-40, 50], hand: 1 }, reachTip: 12.6, ground: true }),
      blade_ground_l_wind: () => ({ lean: 22, bob: 20, ht: 12, legs: KNEEL(), arms: [{ a: 158, e: 12 }, { ik: [20, -12], elbow: "down" }], cqb: { blade: [175, -40], hand: 0 }, reachTip: 12.6 }),
      blade_ground_l: () => ({ lean: 46, bob: 22, ht: 20, legs: KNEEL(), arms: [{ ik: [25, -22], elbow: "back" }, { ik: [21, -9], elbow: "down" }], cqb: { blade: [50, -40], hand: 0 }, reachTip: 12.6, ground: true }),
      // ---- a knife in hand 0 + a pistol in hand 1 (the knife_pistol hands): stab down while the pistol covers the next one
      kp_ground_wind: () => ({ lean: 18, bob: 20, ht: 8, legs: KNEEL(), arms: [{ a: 158, e: 12 }, { a: 84, e: 6 }], cqb: { blade: [175, null], hand: 0 }, reachTip: 12.6 }),
      kp_ground_stab: () => ({ lean: 40, bob: 22, ht: 14, legs: KNEEL(), arms: [{ ik: [25, -22], elbow: "back" }, { a: 80, e: 8 }], cqb: { blade: [50, null], hand: 0 }, reachTip: 12.6, ground: true }),
      // the pistol aimed down at a body on the floor, the knife held high in guard (gunfire `turn: false` aims the pistol arm)
      kp_shoot_down: () => ({ lean: 12, bob: 4, ht: 18, legs: [{ ik: [12, 0] }, { ik: [-14, 0] }], arms: [{ a: 40, e: 86 }, { a: 48, e: 2 }], cqb: { blade: [-70, null] } }),
      // ---- guns at the floor: a long gun aimed down, leaning in (aimGunfire sets the exact angle); a one-hand pistol pointed down
      aim_ground: () => ({ lean: 20, bob: 6, ht: 24, legs: [{ ik: [18, 0] }, { ik: [-20, 0] }], arms: [{ a: 60, e: -10 }, { ik: [14, -62], elbow: "down" }], aim: 48 }),
      pistol_ground: () => ({ lean: 12, bob: 4, ht: 18, legs: [{ ik: [12, 0] }, { ik: [-14, 0] }], arms: [{ a: 22, e: 46 }, { a: 48, e: 2 }], cqb: { blade: [null, null] } }),
      // ---- the hero when a dead one on the floor catches the rear ankle: pitched forward, the held leg out behind, arms flung out
      // stamping ON a head on the floor (the foot lands on top of it, ≈ 16 ahead, 12 up): wind `stamp_up` → `stomp_head`
      stomp_head: () => ({ lean: 6, bob: 4, ht: 18, legs: [{ ik: [16, -12] }, { ik: [-8, 0] }], arms: [{ a: -20, e: 20 }, { a: 30, e: 30 }], ground: true }),
      caught_ankle: () => ({ lean: 22, ht: -4, legs: [{ ik: [12, 0] }, { a: -40, k: 4 }], arms: [{ a: 118, e: 24 }, { a: 64, e: 30 }] }),
      // ---- the dead on the floor: face down, head up, one arm reaching up at a leg ahead, the other pushing off the floor
      z_prone: () => ({ lean: -14, rot: 90, pivot: [0, 0], lift: 1, ht: -76, legs: [{ a: 4, k: 6 }, { a: -6, k: 10 }], arms: [{ ik: [-3, -92], elbow: "fwd" }, { ik: [-1, -82], elbow: "fwd" }] }), // the chest propped up: the head clear of the floor
      z_prone_reach: () => ({ lean: -16, rot: 90, pivot: [0, 0], lift: 1, ht: -78, legs: [{ a: 6, k: 8 }, { a: -4, k: 12 }], arms: [{ ik: [-22, -98], elbow: "back" }, { ik: [-1, -84], elbow: "fwd" }] }),
      // on its back, arms clawing up (a body that is not dead yet)
      // lying ALONG the depth (front view, foreshortened): head toward the camera (low on the screen, the body running up into the
      // distance) — arms along the body, or reaching out toward the camera (_reach); feet toward the camera, the head far (_away)
      z_lie_toward: () => ({ view: "front", rot: 180, pivot: [0, -46], squashY: 0.38, squashAt: [0, -7], legs: [{ a: 1.5, k: 0 }, { a: 1.5, k: 2 }], arms: [{ a: 12, e: 4 }, { a: 14, e: 2 }] }),
      z_lie_toward_reach: () => ({ view: "front", rot: 180, pivot: [0, -46], squashY: 0.38, squashAt: [0, -7], legs: [{ a: 1.5, k: 0 }, { a: 1.5, k: 2 }], arms: [{ a: 158, e: 8 }, { a: 150, e: 14 }] }),
      z_lie_away: () => ({ view: "front", squashY: 0.36, squashAt: [0, 0], legs: [{ a: 14, k: 0 }, { a: 12, k: 2 }], arms: [{ a: 74, e: 6 }, { a: 70, e: 10 }] }), // spread out on the floor (reads as lying, not a short figure standing)
      // a standing dead one whose legs were cut from under it, dropping onto its hands (the `legs` fall of stage.js ends in z_prone_reach)
      z_legs_buckle: () => ({ lean: 30, bob: 22, ht: -8, legs: [{ ik: [10, 0], bend: "fwd" }, { ik: [-10, 0], bend: "fwd" }], arms: [{ a: 60, e: 10 }, { a: 50, e: 20 }] }),
      // killed face down: flat out, the head down on the floor, arms limp ahead (the `flat` fall of stage.js)
      z_prone_dead: () => ({ lean: -3, rot: 90, pivot: [0, 0], lift: 0, ht: -46, legs: [{ a: 2, k: 2 }, { a: -3, k: 4 }], arms: [{ ik: [-1, -90], elbow: "fwd" }, { ik: [-1, -76], elbow: "fwd" }] }),
      z_supine_claw: () => ({ lean: 10, rot: -90, pivot: [0, 0], lift: 0, ht: 8, legs: [{ a: 10, k: 30 }, { a: 4, k: 12 }], arms: [{ a: 120, e: -20 }, { a: 100, e: -30 }] }),
    };
    for (const k in GK) { if (POSE[k]) throw new Error("H2 rig: ground-fight pose name taken: " + k); POSE[k] = GK[k]; }
    // the dead crawling on the belly: arms reaching far ahead in turn and dragging the body, head up, legs trailing
    // (gait / go.cycle "z_crawl"; rate ≈ 0.7; a body without legs crawls the same)
    CYCLE.z_crawl = (ph) => {
      const th = ph * 2 * Math.PI, s = Math.sin(th), c = Math.cos(th);
      return { lean: -13, rot: 90, pivot: [0, 0], lift: 1 + 1.2 * Math.abs(s), ht: -78 + 4 * s, legs: [{ a: 4 + 3 * s, k: 8 }, { a: 2 - 3 * s, k: 12 }],
        arms: [{ ik: [-2 - 2 * Math.max(0, s), -86 - 12 * Math.max(0, s) + 4 * c], elbow: "fwd" }, { ik: [-2 - 2 * Math.max(0, -s), -86 - 12 * Math.max(0, -s) - 4 * c], elbow: "fwd" }] };
    };
    POSE.z_crawl = () => CYCLE.z_crawl(0.25);
    // crawling along the depth (motion 7: a z_crawl go mostly up / down the screen): toward the camera = the depth-lying body
    // head first (z_lie_toward), the arms reaching out and pulling in turn, the shoulders lifting with each pull; away = seen from
    // the feet (z_lie_away), the arms reaching up the screen in turn
    CYCLE.z_crawl_toward = (ph) => {
      const th = ph * 2 * Math.PI, s = Math.sin(th), P = POSE.z_lie_toward_reach();
      return { ...P, squashY: 0.38 + 0.04 * Math.abs(s), arms: [{ a: 150 + 26 * s, e: 10 + 34 * Math.max(0, -s) }, { a: 150 - 26 * s, e: 10 + 34 * Math.max(0, s) }], legs: [{ a: 1.5 + 2 * s, k: 4 }, { a: 1.5 - 2 * s, k: 6 }] };
    };
    CYCLE.z_crawl_away = (ph) => {
      const th = ph * 2 * Math.PI, s = Math.sin(th), P = POSE.z_lie_away();
      return { ...P, squashY: 0.36 + 0.03 * Math.abs(s), arms: [{ a: 120 + 40 * s, e: 8 + 30 * Math.max(0, -s) }, { a: 120 - 40 * s, e: 8 + 30 * Math.max(0, s) }], legs: [{ a: 14 + 3 * s, k: 4 }, { a: 12 - 3 * s, k: 6 }] };
    };
    // clawing at the floor where it lies, reaching on and on (a cycle in place: `cycle: { name: "z_floor_claw", rate: 1.2 }`)
    CYCLE.z_floor_claw = (ph) => {
      const th = ph * 2 * Math.PI, s = Math.sin(th);
      return { lean: -14, rot: 90, pivot: [0, 0], lift: 1, ht: -78 + 3 * s, legs: [{ a: 4, k: 6 }, { a: -6, k: 10 }],
        arms: [{ ik: [-10 - 6 * Math.max(0, s), -92 - 4 * Math.max(0, s)], elbow: "back" }, { ik: [2 - 4 * Math.max(0, -s), -86 - 6 * Math.max(0, -s)], elbow: "fwd" }] };
    };
  }

  let H2_MATRIX = null;
  let H2_E020P = null; // H2-E020 v05: light_pole / light_clamp constants + drawClamp (window.H2.POLE)
  // ===== FIGHT MATRIX — the blow chosen by the weapon in hand and the height of the head it must hit (2026-11-07) =====
  // Guide: guide/fight-matrix.md. WEAPON: prop → family + how far its striking end is past the fist (rig units); BLOWS: each
  // family's head blows (pose, wind-up, ground?) from high to the floor; pickBlow(family, headY, { lying, hand }) → the blow whose
  // striking point is nearest that height (a lying body: the family's floor blow). stage.js strike `pose: "auto"`, fight-gen `hit`.
  {
    const W26 = () => [{ ik: [26, 0] }, { ik: [-24, 0] }];
    const MID = {
      // a thrust angled down at a head ≈ half height (a crouching / sitting one, one a stair below): CQB knife, hand 1 / hand 0
      blade_mid_r: () => ({ lean: 24, bob: 10, ht: 10, legs: W26(), arms: [{ a: -40, e: 165 }, { a: 100, e: -20 }], cqb: { blade: [-14.5, 50], hand: 1 }, reachTip: 12.6 }),
      blade_mid_l: () => ({ lean: 24, bob: 10, ht: 10, legs: W26(), arms: [{ a: 100, e: -20 }, { a: -40, e: 165 }], cqb: { blade: [50, -14.5], hand: 0 }, reachTip: 12.6 }),
      knife_mid: () => ({ lean: 36, bob: 16, ht: 8, legs: [{ ik: [24, 0] }, { ik: [-22, 0] }], arms: [{ ik: [20, -70], elbow: "down" }, { ik: [32, -44], elbow: "down" }] }),
      sledge_mid: () => ({ lean: 18, bob: 16, ht: 10, legs: W26(), arms: [{ a: 94, e: 0 }, { a: 90, e: -6 }], aim: 0, grip2: [-5, 0], elbow2: "down", reachTip: 44 }),
      sword_mid: () => ({ lean: 14, bob: 16, ht: 8, legs: [{ ik: [24, 0] }, { ik: [-24, 0] }], arms: [{ a: 10, e: 20 }, { a: 55, e: 95 }], sword: { aim: 18, hand: 1, grip2: -5.5, out: 1, bend: 0, len: 1 }, reachTip: 38 }),
      // up at a head a step ABOVE (on a stair, a ledge, a car roof): the sledge swung up, the staff / spear and the sword driven up
      sledge_high: () => ({ lean: 10, bob: 4, ht: -10, legs: [{ ik: [22, 0] }, { ik: [-22, 0] }], arms: [{ a: 119, e: 0 }, { a: 115, e: -6 }], aim: -40, grip2: [-5, 0], elbow2: "down", reachTip: 44 }),
      staff_up: () => ({ lean: -10, bob: 4, ht: -10, legs: [{ ik: [22, 0] }, { ik: [-22, 0] }], arms: [{ a: 52, e: 30 }, { a: 135, e: -30 }], aim: -24, grip2: [13, 0], elbow2: "down", reachTip: 68 }),
      sword_up: () => ({ lean: -8, bob: 4, ht: -10, legs: [{ ik: [24, 0] }, { ik: [-24, 0] }], arms: [{ a: 10, e: 20 }, { a: 145, e: -55 }], sword: { aim: -20, hand: 1, grip2: -5.5, out: 1, bend: 0, len: 1 }, reachTip: 50 }),
      // a long gun's butt driven straight down onto a head on the floor
      butt_ground: () => ({ lean: 44, bob: 24, ht: 18, legs: [{ ik: [20, 0] }, { ik: [-20, 0] }], arms: [{ a: 60, e: -10 }, { ik: [24, -14], elbow: "down" }], aim: 262, ground: true }),
      // the `point` family (2026-11-07, H2-E018 lab_point ≈ 56.5 units along the forearm): ONE-HAND thrusts with hand 1; hand 0 keeps
      // the screen grip of `cross` (a: 34, e: 120 → a prop2 shield / safety screen held up in front of the chest, never on the rod).
      // Tips (rig units): up −94 · thrust −84 · mid −67 (knees bent) · low −52 (deep lunge) · floor [84, −10] (bent over, driven down)
      point_wind: () => ({ lean: 4, bob: 6, ht: 2, legs: [{ ik: [22, 0] }, { ik: [-22, 0] }], arms: [{ a: 34, e: 120 }, { a: -30, e: 122 }], reachTip: 56.5 }),
      point_up: () => ({ lean: 2, bob: 2, ht: -8, legs: [{ a: 34, k: 26 }, { a: -30, k: 0 }], arms: [{ a: 34, e: 120 }, { a: 104, e: 2 }], reachTip: 56.5 }),
      point_thrust: () => ({ lean: 16, bob: 5, ht: 4, legs: [{ a: 38, k: 30 }, { a: -30, k: 0 }], arms: [{ a: 34, e: 120 }, { a: 100, e: 2 }], reachTip: 56.5 }),
      point_mid: () => ({ lean: 20, bob: 8, ht: 8, legs: [{ ik: [28, 0] }, { ik: [-26, 0] }], arms: [{ a: 34, e: 120 }, { a: 94, e: -2 }], reachTip: 56.5 }),
      point_low: () => ({ lean: 32, bob: 20, ht: 12, legs: [{ ik: [30, 0] }, { ik: [-26, 0] }], arms: [{ a: 34, e: 120 }, { a: 94, e: -2 }], reachTip: 56.5 }),
      point_floor_wind: () => ({ lean: 24, bob: 6, ht: 6, legs: [{ ik: [22, 0] }, { ik: [-22, 0] }], arms: [{ a: 34, e: 120 }, { a: 150, e: -104 }], reachTip: 56.5 }),
      point_floor: () => ({ lean: 38, bob: 8, ht: 12, legs: [{ ik: [22, 0] }, { ik: [-22, 0] }], arms: [{ a: 34, e: 120 }, { a: 80, e: -32 }], reachTip: 56.5, ground: true }),
    };
    for (const k in MID) { if (POSE[k]) throw new Error("H2 rig: fight-matrix pose name taken: " + k); POSE[k] = MID[k]; }
    const WEAPON = {
      combat_knife: { fam: "knife", len: 12.6 },
      pry_bar: { fam: "bar", len: 33 }, steel_bar: { fam: "bar", len: 36 }, fire_axe: { fam: "bar", len: 34 }, hammer: { fam: "bar", len: 18 }, hammer_wrapped: { fam: "bar", len: 18 }, baton: { fam: "bar", len: 24 },
      bat: { fam: "bat", len: 44 }, cricket_bat: { fam: "bat", len: 42 }, golf_club: { fam: "bat", len: 46 },
      sledgehammer: { fam: "sledge", len: 44 }, staff: { fam: "staff", len: 68 }, pitchfork: { fam: "staff", len: 66 }, sword: { fam: "sword", len: 50 },
      lab_point: { fam: "point", len: 56 },
      carbine: { fam: "longgun", len: 0 }, rifle: { fam: "longgun", len: 0 }, marksman: { fam: "longgun", len: 0 }, shotgun: { fam: "longgun", len: 0 },
    };
    // [pose, wind, floor?] high → low → the floor
    const BLOWS = {
      knife: [["blade_thrust_r", "blade_thrust_r_wind"], ["blade_hook_r", "blade_hook_r_wind"], ["blade_mid_r", "blade_thrust_r_wind"], ["blade_low_r", "blade_low_r_wind"], ["blade_ground_r", "blade_ground_r_wind", 1]],
      knife_l: [["blade_thrust_l", "blade_thrust_l_wind"], ["blade_hook_l", "blade_hook_l_wind"], ["blade_mid_l", "blade_thrust_l_wind"], ["blade_low_l", "blade_low_l_wind"], ["blade_ground_l", "blade_ground_l_wind", 1]],
      bar: [["swing_high", "swing_wind"], ["bar_chop", "bar_chop_wind"], ["swing_low", "swing_wind"], ["bar_low", "bar_low_wind"], ["bar_ground_chop", "bar_ground_wind", 1]],
      bat: [["swing_high", "swing_wind"], ["bar_swing", "bar_swing_wind"], ["swing_low", "swing_wind"], ["bar_low", "bar_low_wind"], ["bar_ground_chop", "bar_ground_wind", 1]],
      sledge: [["sledge_high", "sledge_lift"], ["sledge_chop", "sledge_swing_wind"], ["sledge_mid", "sledge_swing_wind"], ["sledge_smash", "sledge_lift"], ["sledge_ground_smash", "sledge_lift", 1]],
      staff: [["staff_up", "staff_ready"], ["staff_chop", "staff_chop_wind"], ["staff_thrust", "staff_ready"], ["staff_sweep", "staff_sweep_wind"], ["staff_ground_thrust", "staff_ground_wind", 1]],
      sword: [["sword_up", "sword_low"], ["sword_cut_down", "sword_high"], ["sword_thrust", "sword_thrust_wind"], ["sword_mid", "sword_side_wind"], ["sword_cut_low", "sword_high", 1], ["sword_cut_follow", "sword_high", 1]],
      point: [["point_up", "point_wind"], ["point_thrust", "point_wind"], ["point_mid", "point_wind"], ["point_low", "point_wind"], ["point_floor", "point_floor_wind", 1]],
      longgun: [["gun_club", "gun_club_wind"], ["butt_strike", "butt_wind"], ["butt_down", "butt_wind"], ["butt_ground", "butt_wind", 1]],
      boot: [["high_kick", "roundhouse_load"], ["roundhouse", "roundhouse_load"], ["front_kick", "front_kick_load"], ["stomp_head", "stamp_up", 1]],
    };
    const SP = {};
    // the striking point of a blow (rig units, facing right): the tool's end, a CQB blade's point, a long gun's butt (the trigger hand),
    // a boot (the forward foot)
    const strikePoint = (pose, fam, len) => {
      const key = pose + "|" + fam + "|" + len; if (SP[key]) return SP[key];
      const P = POSE[pose](), J = joints(P), hand = P.cqb && P.cqb.hand != null ? P.cqb.hand : 1;
      let sp;
      if (fam === "boot") sp = J.foot.slice().sort((a, b) => b[0] - a[0])[0];
      else if (fam === "body") sp = [...J.hand, ...J.foot].sort((a, b) => b[0] - a[0])[0]; // motion 9: the hand / foot that leads
      else if (fam === "longgun") sp = /^butt/.test(pose) ? J.hand[1] : cqbToolTip(J, P.reachTip ?? 40, 1);
      else sp = cqbToolTip(J, P.reachTip ?? len, hand); // the CQB-aware tip (a knife blade per hand), as stage / reach-check use
      return (SP[key] = sp);
    };
    function pickBlow(type, headY, o = {}) {
      // H2-E033 pass 2F (crash fix): a pistol / any non-fighting prop in the striking hand = the boots (it used to return null and
      // leave the strike's pose "auto": "unknown pose auto"); `o.strict` keeps the old null
      const W = WEAPON[type] || (type && o.strict ? null : { fam: "boot", len: 0 });
      if (!W) return null;
      const fam = W.fam === "knife" && o.hand === 0 ? "knife_l" : W.fam, list = BLOWS[fam];
      const pool = list.filter((b) => !!b[2] === !!o.lying);
      let best = null;
      for (const [pose, wind] of pool) { const sp = strikePoint(pose, W.fam, W.len); const d = Math.abs(sp[1] - headY); if (!best || d < best.d) best = { pose, wind, sp, d }; }
      return best && { pose: best.pose, wind: best.wind, sp: best.sp, tool: W.len || null, fam: W.fam, ground: !!o.lying, off: best.d };
    }
    // ---- FIGHT VARIETY (2026-11-07, motion 8, guide/fight-variety.md): every family's head blows with their KIND (down = from
    // above, side = a horizontal swing / hook, back = backhand, thrust = straight in, up = rising) — the engine picks among those
    // at the head's height so a fight never repeats one blow, and the kill's fall follows the kind
    const VB = {
      // the bar / bat family: a backhand (the bar cocked upright in front of the face like a batter, then swung across) and a
      // two-hand jab of the bar's end into the face (pulled back to the chest first)
      bar_backhand_wind: () => ({ lean: -6, bob: 4, ht: -6, legs: [{ ik: [20, 0] }, { ik: [-18, 0] }], arms: [{ ik: [12, -74], elbow: "down" }, { a: 70, e: 120 }] }),
      bar_backhand: () => ({ lean: 12, bob: 8, ht: 2, legs: [{ ik: [24, 0] }, { ik: [-22, 0] }], arms: [{ ik: [38, -70], elbow: "down" }, { a: 120, e: -26 }] }),
      bar_jab_wind: () => ({ lean: -10, bob: 8, ht: -2, legs: [{ ik: [16, 0] }, { ik: [-22, 0] }], arms: [{ ik: [8, -60], elbow: "down" }, { a: -70, e: 160 }] }), // the bar drawn right back to the hip, level
      // a kick lifted as high as the leg goes (leaning well back): a head a stair above (with the toes: ~u6)
      high_kick: () => ({ lean: -30, bob: 0, ht: 16, legs: [{ a: 4, k: 4 }, { a: 150, k: 2 }], arms: [{ a: 50, e: 70 }, { a: -12, e: 92 }] }),
      // a long gun swung sideways, the stock leading, into the head
      butt_hook: () => ({ lean: 18, bob: 6, ht: 8, legs: [{ ik: [26, 0] }, { ik: [-22, 0] }], arms: [{ ik: [22, -84], elbow: "down" }, { ik: [32, -82], elbow: "down" }], aim: 186 }),
      bar_jab: () => ({ lean: 16, bob: 8, ht: 4, legs: [{ ik: [26, 0] }, { ik: [-20, 0] }], arms: [{ ik: [42, -76], elbow: "down" }, { a: 136, e: -44 }] }),
      // the point family (lab_point, one hand; hand 0 keeps the screen grip a 34 / e 120) at a standing head — every tip within 7 of
      // point_thrust / a written `cross` (≈ [92, −82]): a chop from a rod raised to the sky (elbow high, the tip driven down onto the
      // head), a side swipe from a rod held back behind, a backhand whipped out from across the chest, a rising stab from low
      point_high_wind: () => ({ lean: -8, bob: 2, ht: -4, legs: [{ ik: [20, 0] }, { ik: [-22, 0] }], arms: [{ a: 34, e: 120 }, { a: 160, e: 20 }], reachTip: 56.5 }),
      point_chop: () => ({ lean: 32, bob: 2, ht: -4, legs: [{ a: 42, k: 30 }, { a: -32, k: 0 }], arms: [{ a: 34, e: 120 }, { a: 160, e: -74 }], reachTip: 56.5 }),
      point_swipe_wind: () => ({ lean: -12, bob: 4, ht: 0, legs: [{ a: 30, k: 30 }, { a: -24, k: 6 }], arms: [{ a: 34, e: 120 }, { a: -70, e: -10 }], reachTip: 56.5 }),
      point_swipe: () => ({ lean: 10, bob: 4, ht: 2, legs: [{ ik: [26, 0] }, { ik: [-24, 0] }], arms: [{ a: 34, e: 120 }, { a: 92, e: 10 }], reachTip: 56.5 }),
      point_back_wind: () => ({ lean: -6, bob: 4, ht: -2, legs: [{ ik: [20, 0] }, { ik: [-18, 0] }], arms: [{ a: 34, e: 120 }, { a: 60, e: 200 }], reachTip: 56.5 }), // 2026-11-08: the rod back across the neck, under the head (a 80 / e 160 raised it over the face)
      point_backhand: () => ({ lean: 20, bob: 6, ht: 6, legs: [{ ik: [24, 0] }, { ik: [-22, 0] }], arms: [{ a: 34, e: 120 }, { a: 122, e: -24 }], reachTip: 56.5 }),
      point_low_wind: () => ({ lean: 22, bob: 14, ht: 10, legs: [{ ik: [24, 0] }, { ik: [-24, 0] }], arms: [{ a: 34, e: 120 }, { a: 10, e: 40 }], reachTip: 56.5 }),
      point_rise: () => ({ lean: 14, bob: 12, ht: 6, legs: [{ ik: [28, 0] }, { ik: [-24, 0] }], arms: [{ a: 34, e: 120 }, { a: 90, e: 16 }], reachTip: 56.5 }),
      // motion 9 (2026-11-07): the body blows that vary a written `shove` (no kill: a dead one driven back) — each lands its hand /
      // foot where the shove's hands land (≈ [41, −66]): the near arm (a shield / screen in hand 0) punched out with the weapon arm
      // cocked high behind for the kill, the shoulder dropped and driven in (elbows tucked), a push kick to the chest
      shield_bash_wind: () => ({ lean: -6, bob: 2, ht: 0, legs: [{ ik: [18, 0] }, { ik: [-22, 0] }], arms: [{ a: 40, e: 110 }, { a: 160, e: -30 }] }),
      shield_bash: () => ({ lean: 22, bob: 4, ht: 4, legs: [{ a: 38, k: 30 }, { a: -30, k: 0 }], arms: [{ a: 90, e: -4 }, { a: 150, e: 50 }] }), // the weapon upright, tip back over his own head
      shoulder_ram_wind: () => ({ lean: 10, bob: 10, ht: 2, legs: [{ ik: [20, 0] }, { ik: [-24, 0] }], arms: [{ a: 40, e: 100 }, { a: 36, e: 110 }] }),
      shoulder_ram: () => ({ lean: 30, bob: 6, ht: 4, legs: [{ ik: [30, 0] }, { ik: [-28, 0] }], arms: [{ a: 76, e: 34 }, { a: 150, e: 50 }] }), // the weapon arm cocked high, tip back over his own head (never over / through the dead)
      push_kick: () => ({ lean: -20, bob: 0, ht: 8, legs: [{ a: 4, k: 10 }, { a: 122, k: 4 }], arms: [{ a: 46, e: 96 }, { a: 22, e: 134 }] }),
    };
    for (const k in VB) { if (POSE[k]) throw new Error("H2 rig: fight-variety pose name taken: " + k); POSE[k] = VB[k]; }
    const VARIANTS = {
      knife: [["blade_thrust_r", "blade_thrust_r_wind", "thrust"], ["blade_hook_r", "blade_hook_r_wind", "side"], ["blade_slash_r", "blade_slash_r_wind", "side"], ["blade_up_r", "blade_up_r_wind", "up"], ["blade_mid_r", "blade_thrust_r_wind", "thrust"], ["blade_low_r", "blade_low_r_wind", "down"]],
      knife_l: [["blade_thrust_l", "blade_thrust_l_wind", "thrust"], ["blade_hook_l", "blade_hook_l_wind", "side"], ["blade_slash_l", "blade_slash_l_wind", "side"], ["blade_up_l", "blade_up_l_wind", "up"], ["blade_mid_l", "blade_thrust_l_wind", "thrust"], ["blade_low_l", "blade_low_l_wind", "down"]],
      bar: [["bar_chop", "bar_chop_wind", "down"], ["bar_swing", "bar_swing_wind", "side"], ["swing_high", "swing_wind", "side"], ["bar_backhand", "bar_backhand_wind", "back"], ["bar_jab", "bar_jab_wind", "thrust"], ["swing_low", "swing_wind", "side"], ["bar_thrust", "bar_jab_wind", "thrust"], ["bar_low", "bar_low_wind", "down"]],
      sledge: [["sledge_chop", "sledge_swing_wind", "side"], ["sledge_high", "sledge_swing_wind", "up"], ["sledge_mid", "sledge_swing_wind", "side"], ["sledge_smash", "sledge_lift", "down"]],
      staff: [["staff_chop", "staff_chop_wind", "down"], ["staff_thrust", "staff_ready", "thrust"], ["staff_up", "staff_ready", "up"], ["staff_butt", "staff_ready", "back"], ["staff_sweep", "staff_sweep_wind", "side"]],
      sword: [["sword_cut_down", "sword_high", "down"], ["sword_cut_side", "sword_side_wind", "side"], ["sword_thrust", "sword_thrust_wind", "thrust"], ["sword_up", "sword_high", "up"], ["sword_mid", "sword_side_wind", "side"]],
      longgun: [["gun_club", "gun_club_wind", "side"], ["gun_club_down", "gun_club_down_wind", "down"], ["gun_club_up", "gun_club_up_wind", "up"], ["butt_strike", "butt_wind", "thrust"], ["butt_hook", "butt_wind", "back"], ["butt_down", "butt_wind", "down"]],
      boot: [["high_kick", "roundhouse_load", "up"], ["roundhouse", "roundhouse_load", "side"], ["front_kick", "front_kick_load", "thrust"], ["side_kick", "side_kick_load", "thrust"]],
      point: [["point_thrust", "point_wind", "thrust"], ["point_chop", "point_high_wind", "down"], ["point_swipe", "point_swipe_wind", "side"], ["point_backhand", "point_back_wind", "back"], ["point_rise", "point_low_wind", "up"], ["point_up", "point_wind", "up"], ["point_mid", "point_wind", "thrust"]],
      // motion 9: body blows (a written shove at a dead one; striking point = the forward-most hand / foot)
      body: [["shove", null, "thrust"], ["shield_bash", "shield_bash_wind", "side"], ["shoulder_ram", "shoulder_ram_wind", "down"], ["push_kick", "front_kick_load", "up"]],
    };
    VARIANTS.bat = VARIANTS.bar;
    const FAMILY_OF = {};
    for (const f in VARIANTS) for (const [pz] of VARIANTS[f]) if (!FAMILY_OF[pz]) FAMILY_OF[pz] = f === "bat" ? "bar" : f;
    const FLEN = { knife: 12.6, knife_l: 12.6, bar: 33, bat: 44, sledge: 44, staff: 68, sword: 50, point: 56, longgun: 0, boot: 0, body: 0 };
    const famKind = (f) => (f === "knife_l" ? "knife" : f === "bat" ? "bar" : f);
    // the kind of any blow pose (a table entry, else by its name)
    const blowKind = (pose) => {
      const b = String(pose || "").split("~")[0].replace(/__short$/, "").replace(/_l$/, "");
      for (const f in VARIANTS) for (const [pz, , k] of VARIANTS[f]) if (pz === b || pz === b + "_r") return k;
      return /chop|smash|cut_down|ground|stomp|down/.test(b) ? "down" : /up|upper|rise/.test(b) ? "up" : /back|elbow/.test(b) ? "back" : /swing|hook|slash|club|cut_side|round|sweep/.test(b) ? "side" : "thrust";
    };
    // every blow of the family whose striking point is within `tol` units of the head height (standing targets; not the floor)
    function candidates(fam, headY, tol = 13, len) {
      const L = VARIANTS[fam]; if (!L) return [];
      const out = [];
      for (const [pz, w, k] of L) { if (!POSE[pz]) continue; const sp = strikePoint(pz, famKind(fam), len ?? FLEN[fam]); const d = Math.abs(sp[1] - headY); if (d <= tol) out.push({ pose: pz, wind: w, kind: k, sp, d }); }
      return out;
    }
    H2_MATRIX = { WEAPON, BLOWS, pickBlow, strikePoint, VARIANTS, FAMILY_OF, FLEN, blowKind, candidates, famKind };
  }

  // ===== H2-E020 v05 engine pass (2026-11-07, intern) — additive only. Guides: guide/fight-matrix.md (families `pole`, `clamp`),
  // guide/cast-items.md "H2-E020 v05 (pole + clamp)", guide/ground-fights.md "Below a rail". Props light_pole / light_clamp, their poses.
  {
    // ---- PROP light_pole { color? (#c9d0d6 aluminium), lead?: "steel" (default) | "hook", carry?: "upright" (default) | "shoulder" |
    // "trail", hand? (1), scale? } — a four-metre aluminium lighting pole (228 units), a steel J-hook at the top end, a plain steel end
    // at the other. In the pole poses (pole_*: `aim` = the rear forearm, hand 0 on the pole `grip2` 16 ahead) it runs on along the rear
    // forearm: the LEAD end PT (150) past the rear fist, the other end 78 behind. Pose fields: `pend` (+1 = the hook end leads: hook
    // catches, aiming a lamp; −1 = the steel end leads: the drops; absent = the prop's `lead`) — a change turns the pole end over end
    // (foreshortened through the depth, about its middle); `pslide` (units: the pole slid through the hands, − = choked: the lead end
    // only PT + pslide past the fist, the rest towering behind — the rammer drops). reachTip = PT + pslide (step-in, reach-check).
    // Carried (any other pose): upright beside the body, hook up, steel end on the floor (`tilt` deg, 6), or on the shoulder / trailed
    // (prop `carry` or the pose's `pcarry`).
    const PT = 150, PB = -78, PC = (PT + PB) / 2, PG2 = 16;
    PROPS.light_pole = (g, o) => {
      const col = (o && o.color) || "#c9d0d6";
      const R = el("g", {}, g), S = el("g", {}, R);
      pole(S, `M0,${PB + 1} L0,${PT - 6}`, col, 3.3, 1.9);
      el("path", { d: `M0.55,${PB + 6} L0.55,${PT - 9}`, stroke: "#f4f7f9", "stroke-width": 0.5, "stroke-linecap": "round", opacity: 0.85 }, S);
      // the plain steel end: a darker steel cap, a little thicker
      pole(S, `M0,${PT - 7} L0,${PT}`, "#6d757c", 3.9, 2.5);
      // the hook end: a collar, then the J-hook bent back toward the pole (opens toward the shaft)
      pole(S, `M0,${PB + 6} L0,${PB + 2}`, "#6d757c", 3.9, 2.5);
      const hk = `M0,${PB + 2} L0,${PB - 5} C0,${PB - 10.5} 6.4,${PB - 10.5} 6.4,${PB - 5} L6.4,${PB - 1.6}`;
      el("path", { d: hk, fill: "none", stroke: INK, "stroke-width": 2.9, "stroke-linecap": "round", "stroke-linejoin": "round" }, S);
      el("path", { d: hk, fill: "none", stroke: "#8a9299", "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, S);
      const dot = el("g", { opacity: 0 }, R); // seen end-on mid-turn
      el("circle", { cx: 0, cy: 0, r: 2.6, fill: col, stroke: INK, "stroke-width": 1.2 }, dot);
      g.__place = (J, st, pr) => {
        const cur = (st && st.prop && typeof st.prop === "object" && st.prop.type === "light_pole" ? st.prop : pr || o) || {}, i = cur.hand ?? 1, h = J.hand[i], e = J.elbow[i], sc = cur.scale || 1;
        const lead = cur.lead === "hook" ? 1 : 0;
        let tr, k = lead;
        if (J.aim != null && i === 1) { // a pole technique: along the rear forearm
          const pe = J.pend || 0; k = lead ? 1 + Math.min(0, pe) : Math.max(0, pe);
          const ang = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90 + (cur.rot || 0);
          tr = `translate(${P(h)}) rotate(${n2(ang)}) scale(${n2(sc)}) translate(0,${n2(J.pslide || 0)})`;
        } else {
          const mode = J.pcarry || cur.carry || "upright";
          if (mode === "shoulder") { // resting on the near shoulder, front end a little down, the tail rising behind the head
            const q = add(J.sh, [1, -3.5]);
            tr = `translate(${P(q)}) rotate(${n2(-78 + (cur.rot || 0))}) scale(${n2(sc)}) translate(0,${n2(56 - PT)})`;
          } else if (mode === "trail") { // trailed: the back end on the floor behind, the lead end a little past the hand
            const back = PT - PB - 22, th = Math.asin(Math.max(0, Math.min(0.9, -h[1] / back))) / D2R;
            tr = `translate(${P(h)}) rotate(${n2(-th - 90 + (cur.rot || 0))}) scale(${n2(sc)}) translate(0,${n2(22 - PT)})`;
          } else { // upright beside the body: hook up, the steel end on the floor, the top leaning forward clear of the face
            k = 0;
            const tl = cur.tilt ?? 6, foot = -h[1] / Math.cos(tl * D2R) / sc;
            tr = `translate(${P(h)}) rotate(${n2(tl + (cur.rot || 0))}) scale(${n2(sc)}) translate(0,${n2(Math.min(0, foot - PT))})`;
          }
        }
        // end over end about the middle (through the depth): scale along the pole by cos(πk)
        const c = Math.cos(Math.PI * clamp01(k)), cs = Math.abs(c) < 0.03 ? (c < 0 ? -0.03 : 0.03) : c;
        g.setAttribute("transform", tr);
        S.setAttribute("transform", Math.abs(cs - 1) < 1e-6 ? "" : `translate(0,${PC}) scale(1,${n2(cs)}) translate(0,${-PC})`);
        dot.setAttribute("transform", `translate(0,${PC})`); dot.setAttribute("opacity", Math.abs(c) < 0.35 ? n2(1 - Math.abs(c) / 0.35) : 0);
        return true;
      };
    };
    // ---- PROP light_clamp { color? (#4f555b steel), hang?: true (the chain straight down from the fist, whatever the arm does),
    // hand? (1) } — a heavy steel lighting clamp (a C-clamp, its T-bolt through the jaw) on a short safety chain held by its end: a
    // one-hand club, the clamp CLAMP_TIP (26) past the fist on along the forearm (family `clamp` = the bar blows + clamp_over).
    // H2.drawClamp(g, o) draws the same clamp + chain (origin = the chain's top link, +y = down the chain) for stage objects
    // (follow_spot `clamp`: hanging on its chain from the spot's stand).
    const CLAMP_TIP = 26;
    const drawClamp = (g, o) => {
      const c = (o && o.color) || "#4f555b";
      for (let k = 0; k < 4; k++) el("ellipse", { cx: 0, cy: 1.4 + k * 2.6, rx: k % 2 ? 0.75 : 1.5, ry: 1.5, fill: "none", stroke: INK, "stroke-width": 1.1 }, g);
      for (let k = 0; k < 4; k++) el("ellipse", { cx: 0, cy: 1.4 + k * 2.6, rx: k % 2 ? 0.75 : 1.5, ry: 1.5, fill: "none", stroke: "#a9b0b6", "stroke-width": 0.45 }, g);
      // the C: a thick steel C opening forward (+x), the T-bolt through its lower jaw, a hanging eye at the back
      el("path", { d: "M-1.3,11.6 L1.3,11.6 L1.3,13.4 L-1.3,13.4 Z", fill: c, stroke: INK, "stroke-width": 0.8 }, g);
      el("path", { d: "M-5.2,13.2 L4.6,13.2 L4.6,16.4 L-1.6,16.4 L-1.6,21.6 L4.6,21.6 L4.6,24.8 L-5.2,24.8 Z", fill: c, stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-4.2,14.4 L-4.2,23.6", stroke: shadeOf(c, 1.7), "stroke-width": 0.6, "stroke-linecap": "round", opacity: 0.8 }, g);
      el("path", { d: "M2.6,26.4 L2.6,18.8", stroke: INK, "stroke-width": 2.2, "stroke-linecap": "round" }, g);
      el("path", { d: "M2.6,26.4 L2.6,18.8", stroke: "#c9cfd4", "stroke-width": 1, "stroke-linecap": "round" }, g);
      el("path", { d: "M0.2,26.6 L5,26.6", stroke: INK, "stroke-width": 1.8, "stroke-linecap": "round" }, g);
    };
    PROPS.light_clamp = (g, o) => {
      const R = el("g", {}, g); drawClamp(R, o);
      g.__place = (J, st, pr) => {
        const cur = (st && st.prop && typeof st.prop === "object" && st.prop.type === "light_clamp" ? st.prop : pr || o) || {};
        if (!cur.hang) return false; // along the forearm like any hand tool
        const h = J.hand[cur.hand ?? 1]; g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(cur.rot || 0)}) scale(${n2(cur.scale || 1)})`); return true;
      };
    };
    // ---- the `pole` family poses. pp(body, a1, aim, o): the rear (prop) arm's upper-arm angle a1 + the pole's screen angle `aim`
    // (0 level forward, + down); o.slide = pslide, o.end "hook" | "steel" = pend, o.g2 = the front hand's place on the pole.
    // Contact heights of the lead end (rig units above the feet, standing): pole_up ≈ −98, thrust / chop / jab / rise ≈ −84, mid ≈ −62
    // (chest, a crouching head), low ≈ −42 (kneeling), drop ≈ −16 (a head below a rail, ~1 m down), drop_deep ≈ +24 (≈ 1.7 m down),
    // ground = a head on the floor ahead (the steel end rammed down). Hook catches (pend +1): hook ≈ −70 (collar), hook_low ≈ −8 (legs).
    const PSTANCE = () => [{ ik: [22, 0] }, { ik: [-22, 0] }];
    // hand 0 lands on the pole PG2 ahead of the rear fist, or PG2 behind it when that is out of its reach (an extended thrust: the
    // back hand drives from behind) — worked out from the shoulder here, so a pose is plain data
    const g2Of = (body, a1, aim, g2) => {
      const lb = (body.lean || 0) * D2R, sh = [Math.sin(lb) * (L.torso - 3), -(L.thigh + L.shin) + (body.bob || 0) - Math.cos(lb) * (L.torso - 3)];
      const ar = aim * D2R, h = [sh[0] + L.upper * Math.sin(a1 * D2R) + L.lower * Math.cos(ar), sh[1] + L.upper * Math.cos(a1 * D2R) + L.lower * Math.sin(ar)];
      const d = (k) => Math.hypot(h[0] + k * Math.cos(ar) - sh[0], h[1] + k * Math.sin(ar) - sh[1]);
      return d(g2) <= L.upper + L.lower - 0.6 || d(g2) <= d(-g2) ? g2 : -g2;
    };
    const pp = (body, a1, aim, o = {}) => {
      const p = { ...body, arms: [body.arms ? body.arms[0] : { a: 30, e: 50 }, { a: a1, e: 90 - aim - a1 }], aim, grip2: [g2Of(body, a1, aim, o.g2 ?? PG2), 0], elbow2: o.el2 || "down", reachTip: PT + (o.slide || 0) };
      if (o.slide) p.pslide = o.slide;
      if (o.end) p.pend = o.end === "hook" ? 1 : -1;
      if (o.ground) p.ground = true;
      return p;
    };
    const POLE = {
      pole_ready: () => pp({ lean: 6, bob: 4, ht: 4, legs: [{ a: 24, k: 18 }, { a: -20, k: 6 }] }, -14, -7),
      pole_thrust_wind: () => pp({ lean: -6, bob: 5, ht: 0, legs: [{ ik: [18, 0] }, { ik: [-24, 0] }] }, -40, -8, { slide: -42 }),
      pole_thrust: () => pp({ lean: 20, bob: 8, ht: 6, legs: FRONT_STANCE }, 24, -12.5),
      pole_up: () => pp({ lean: 8, bob: 4, ht: -6, legs: PSTANCE() }, 30, -15),
      pole_mid: () => pp({ lean: 22, bob: 10, ht: 8, legs: FRONT_STANCE }, 20, -6),
      pole_low_wind: () => pp({ lean: 10, bob: 12, ht: 6, legs: [{ ik: [22, 0] }, { ik: [-24, 0] }] }, -30, 12, { slide: -36 }),
      pole_low: () => pp({ lean: 30, bob: 16, ht: 12, legs: [{ a: 50, k: 62 }, { a: -30, k: 6 }] }, 30, -1.5),
      // the overhead chop: the pole raised steep (lead end high) → brought down level onto the head, hands at the brow
      pole_chop_wind: () => pp({ lean: -8, bob: 3, ht: -8, legs: [{ ik: [18, 0] }, { ik: [-22, 0] }] }, 150, -62, { slide: -20 }),
      pole_chop: () => pp({ lean: 16, bob: 8, ht: 6, legs: [{ a: 40, k: 40 }, { a: -32, k: 0 }] }, 132, -4),
      // the short jab: choked up (slid back 40), driven out from the chest
      pole_jab_wind: () => pp({ lean: -4, bob: 5, ht: 0, legs: PSTANCE() }, -30, -10, { slide: -70 }),
      pole_jab: () => pp({ lean: 18, bob: 6, ht: 4, legs: [{ ik: [28, 0] }, { ik: [-22, 0] }] }, 40, -14, { slide: -40 }),
      // the rising thrust: from the hip, the pole angled up into the head
      pole_rise_wind: () => pp({ lean: 14, bob: 12, ht: 6, legs: [{ ik: [22, 0] }, { ik: [-24, 0] }] }, -24, 10, { slide: -30 }),
      pole_rise: () => pp({ lean: 10, bob: 10, ht: 2, legs: [{ ik: [28, 0] }, { ik: [-24, 0] }] }, -12, -13),
      // the sweep (no kill: drives one back — a set-up, hit.getup): low, swung across into the body
      pole_sweep_wind: () => pp({ lean: -8, bob: 8, ht: 2, legs: [{ a: 30, k: 30 }, { a: -24, k: 8 }] }, -40, 16, { slide: -30 }),
      pole_sweep: () => pp({ lean: 18, bob: 10, ht: 6, legs: [{ ik: [28, 0] }, { ik: [-26, 0] }] }, 20, -4, { slide: -20 }),
      // the drops: the pole near upright, steel end DOWN, choked so the hands are near the bottom — raised, then rammed down onto a
      // head below (over a rail, off a platform, a stair flight down) or on the floor ahead
      pole_drop_wind: () => pp({ lean: 4, bob: 2, ht: 10, legs: PSTANCE() }, 170, 72, { slide: -104, end: "steel" }),
      pole_drop: () => pp({ lean: 20, bob: 6, ht: 22, legs: PSTANCE() }, 90, 62, { slide: -104, end: "steel" }),
      pole_drop_deep: () => pp({ lean: 24, bob: 8, ht: 26, legs: PSTANCE() }, 90, 74, { slide: -73, end: "steel" }),
      pole_ground_wind: () => pp({ lean: 6, bob: 4, ht: 10, legs: PSTANCE() }, 170, 56, { slide: -104, end: "steel" }),
      pole_ground: () => pp({ lean: 24, bob: 10, ht: 18, legs: [{ ik: [20, 0] }, { ik: [-22, 0] }] }, 80, 52, { slide: -104, end: "steel", ground: true }),
      // hook catches (the hook end leads): a collar / the legs, then pulled back (the recover)
      pole_hook_wind: () => pp({ lean: -4, bob: 4, ht: -2, legs: PSTANCE() }, -10, -16, { slide: -24, end: "hook" }),
      pole_hook: () => pp({ lean: 18, bob: 8, ht: 6, legs: FRONT_STANCE }, 24, -7.5, { end: "hook" }),
      pole_hook_low: () => pp({ lean: 24, bob: 12, ht: 14, legs: FRONT_STANCE }, 10, 12, { end: "hook" }),
      pole_pull: () => pp({ lean: -14, bob: 8, ht: -4, legs: [{ ik: [26, 0] }, { ik: [-18, 0] }] }, -44, -2, { slide: -40, end: "hook" }),
      pole_pull_low: () => pp({ lean: -12, bob: 10, ht: 4, legs: [{ ik: [26, 0] }, { ik: [-18, 0] }] }, -40, 16, { slide: -40, end: "hook" }),
      // hooking down from above (clipped to a lamp bar: the shrink-wrap / a crate on a pallet below him), then the pull up
      pole_hook_down: () => pp({ lean: 26, bob: 6, ht: 20, legs: PSTANCE() }, 40, 52, { slide: -20, end: "hook" }),
      pole_pull_down: () => pp({ lean: -6, bob: 6, ht: 10, legs: PSTANCE() }, -20, 40, { slide: -60, end: "hook" }),
      // the lighting crew's memory: aiming a lamp in the grid by pole — arms up, head back, the pole raised high, hook leading
      pole_aim_lamp: () => pp({ lean: -10, bob: 2, ht: -26, legs: [{ a: 10, k: 4 }, { a: -10, k: 2 }] }, 150, -70, { end: "hook", g2: 14, slide: 20 }),
      // carried: upright beside the body (hook up), on the shoulder, trailed
      pole_carry: () => ({ lean: 2, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 8, e: 8 }, { a: 20, e: 30 }] }),
      pole_shoulder: () => ({ lean: 4, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 8, e: 8 }, { ik: [20, -71], elbow: "down" }], pcarry: "shoulder" }),
      pole_trail: () => ({ lean: 4, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 8, e: 8 }, { a: 6, e: 6 }], pcarry: "trail" }),
    };
    // ---- the `clamp` family's own blow: one overhead swing down over a rail at a head below (the Day 0 ladder) — leaning out over
    // the rail, the clamp whipped from high behind down past the rail's top
    const CLAMP = {
      clamp_over_wind: () => ({ lean: -8, bob: 2, ht: -4, legs: [{ ik: [16, 0] }, { ik: [-20, 0] }], arms: [{ a: 40, e: 40 }, { a: 196, e: 10 }] }),
      clamp_over: () => ({ lean: 48, bob: 10, ht: 26, legs: [{ ik: [22, 0] }, { ik: [-24, 0] }], arms: [{ a: 50, e: 30 }, { a: 30, e: 4 }] }),
    };
    for (const T of [POLE, CLAMP]) for (const k in T) { if (POSE[k]) throw new Error("H2 rig: H2-E020 v05 pose name taken: " + k); POSE[k] = T[k]; }
    if (H2_MATRIX) {
      const M = H2_MATRIX;
      M.WEAPON.light_pole = { fam: "pole", len: PT };
      M.BLOWS.pole = [["pole_up", "pole_ready"], ["pole_thrust", "pole_thrust_wind"], ["pole_mid", "pole_thrust_wind"], ["pole_low", "pole_low_wind"], ["pole_drop", "pole_drop_wind"], ["pole_drop_deep", "pole_drop_wind"], ["pole_ground", "pole_ground_wind", 1]];
      M.VARIANTS.pole = [["pole_thrust", "pole_thrust_wind", "thrust"], ["pole_chop", "pole_chop_wind", "down"], ["pole_jab", "pole_jab_wind", "thrust"], ["pole_rise", "pole_rise_wind", "up"], ["pole_up", "pole_ready", "up"], ["pole_mid", "pole_thrust_wind", "thrust"], ["pole_low", "pole_low_wind", "down"]];
      M.FLEN.pole = PT;
      for (const [pz] of M.VARIANTS.pole) if (!M.FAMILY_OF[pz]) M.FAMILY_OF[pz] = "pole";
      for (const pz of ["pole_drop", "pole_drop_deep", "pole_ground", "pole_sweep", "pole_hook", "pole_hook_low"]) if (!M.FAMILY_OF[pz]) M.FAMILY_OF[pz] = "pole";
      M.WEAPON.light_clamp = { fam: "clamp", len: CLAMP_TIP };
      // the bar blows minus the low flat swing (the clamp's 26 falls ~14 short of a crouching head with it: fight-matrix)
      M.BLOWS.clamp = [...M.BLOWS.bar.filter((b) => !b[2] && b[0] !== "swing_low"), ["clamp_over", "clamp_over_wind"], ["bar_ground_chop", "bar_ground_wind", 1]];
      M.VARIANTS.clamp = [...M.VARIANTS.bar.filter((v) => v[0] !== "swing_low"), ["clamp_over", "clamp_over_wind", "down"]];
      M.FLEN.clamp = CLAMP_TIP;
      if (!M.FAMILY_OF.clamp_over) M.FAMILY_OF.clamp_over = "clamp";
      // H2-E028 (2026-11-08): the sling (a steel shackle on a short lifting sling, one hand, hand 1) whips like the clamp on its
      // chain — same blows (bar blows + clamp_over, floor bar_ground_chop), its shackle 33 past the fist
      M.WEAPON.sling_shackle = { fam: "clamp", len: 33 };
      // the set-up blows a long weapon gives itself before a kill (stage finBlow; motion 8): the pole's chest jab / the sweep
      M.SETUP = Object.assign(M.SETUP || {}, { pole: [["pole_mid", "pole_thrust_wind"], ["pole_sweep", "pole_sweep_wind"]] });
      M.FAR = Object.assign(M.FAR || {}, { pole: true }); // a varied written pole blow lands by the pole's end (like staff / sword)
    }
    H2_E020P = { PT, PB, PG2, CLAMP_TIP, drawClamp, pp }; // pp: H2-E033 O (boat_hook pose pole_hold_off)
  }

  // ===== HERO DOWN KIT (2026-11-07): knocked onto the back and fighting from the floor ===== Guide: guide/ground-fights.md "Down"
  // On the back (lie_back frame, head behind, feet toward the dead): a pose's arm angle 0 points along the floor at the feet, 90 straight
  // up; `lean` props the upper body up. stage: step `fall`, `rise` (existing) to get up, gait `tuck_roll`; fight-gen beats knocked /
  // kick_off / stab_up / push_off / roll / getup.
  {
    const SUP = { rot: -90, pivot: [0, 0], lift: -2 };
    const DK = {
      supine_guard: () => ({ ...SUP, lean: 24, ht: 12, legs: [{ a: 62, k: 84 }, { a: 50, k: 70 }], arms: [{ a: 72, e: 62 }, { a: 82, e: 52 }] }),
      supine_push: () => ({ ...SUP, lean: 20, ht: 8, legs: [{ a: 60, k: 80 }, { a: 48, k: 66 }], arms: [{ a: 52, e: 0 }, { a: 58, e: -2 }] }),
      supine_stab_wind: () => ({ ...SUP, lean: 26, ht: 10, legs: [{ a: 62, k: 84 }, { a: 50, k: 70 }], arms: [{ a: 70, e: 56 }, { a: 100, e: 70 }] }),
      supine_stab: () => ({ ...SUP, lean: 30, ht: 8, legs: [{ a: 62, k: 84 }, { a: 50, k: 70 }], arms: [{ a: 70, e: 56 }, { a: 50, e: -6 }], reachTip: 12.6 }),
      supine_aim: () => ({ ...SUP, lean: 30, ht: 6, legs: [{ a: 58, k: 80 }, { a: 44, k: 64 }], arms: [{ a: -34, e: 60 }, { a: 52, e: 0 }] }),
      // the dead on top of a fallen one: kneeling over its legs, bent down, hands clawing at it, the teeth snapping (give it `snap`)
      z_on_top: () => ({ lean: 62, bob: 24, ht: 18, legs: [{ ik: [12, 0], bend: "up" }, { ik: [-12, 0], bend: "down" }], arms: [{ ik: [30, -14], elbow: "down" }, { ik: [26, -10], elbow: "down" }] }),
      // curled up tight for a roll (the tuck_roll cycle turns it over)
      tuck: () => ({ lean: 70, bob: 30, ht: 30, legs: [{ ik: [10, -14], bend: "up" }, { ik: [6, -12], bend: "up" }], arms: [{ ik: [12, -24], elbow: "down" }, { ik: [10, -22], elbow: "down" }] }),
    };
    for (const k in DK) { if (POSE[k]) throw new Error("H2 rig: hero-down pose name taken: " + k); POSE[k] = DK[k]; }
    // a forward roll along the floor: the tucked body turns over once per cycle (gait `tuck_roll`), centred on its middle
    CYCLE.tuck_roll = (ph) => {
      const base = { ...DK.tuck(), rot: 360 * (((ph % 1) + 1) % 1), pivot: [6, -22] }, J = joints(base);
      const low = Math.max(J.head.c[1] + 10, ...J.foot.map((q) => q[1]), ...J.knee.map((q) => q[1]), ...J.hand.map((q) => q[1]), J.hip[1] + 3, J.sh[1] + 3);
      return { ...base, lift: low }; // always resting on the floor at its lowest point
    };
    POSE.tuck_roll = () => CYCLE.tuck_roll(0);
  }
  // ===== GRAB KIT (2026-11-07): grabbed from behind and breaking free ===== Guide: guide/ground-fights.md "Grabbed"
  // The dead one stands ~35 units behind, facing the same way (z_grab_back + grip on the hero's chest); the hero is pulled
  // back (grabbed_back) and breaks out with the elbow driven back (elbow_back), the head snapped back (rear_headbutt), a blade
  // stabbed back past the hip (knife_back_r / _l, reachTip) or by ducking out (duck_slip). Facing right: behind = −x.
  {
    const ST = () => [{ ik: [16, 0] }, { ik: [-18, 0] }];
    const GK = {
      z_grab_back: () => ({ lean: 16, bob: 4, ht: 6, legs: ST(), arms: [{ ik: [26, -62], elbow: "down" }, { ik: [28, -56], elbow: "down" }] }),
      grabbed_back: () => ({ lean: -14, bob: 6, ht: -10, legs: [{ ik: [20, 0] }, { ik: [-10, 0] }], arms: [{ ik: [10, -60], elbow: "down" }, { ik: [14, -56], elbow: "down" }] }),
      elbow_back_load: () => ({ lean: 14, bob: 6, ht: 8, legs: [{ ik: [18, 0] }, { ik: [-14, 0] }], arms: [{ a: 40, e: 40 }, { a: 70, e: 90 }] }),
      elbow_back: () => ({ lean: -20, bob: 8, ht: -12, legs: [{ ik: [12, 0] }, { ik: [-22, 0] }], arms: [{ a: 40, e: 40 }, { a: -120, e: -150 }] }),
      headbutt_load: () => ({ lean: 12, bob: 8, ht: 10, legs: [{ ik: [18, 0] }, { ik: [-14, 0] }], arms: [{ ik: [10, -58], elbow: "down" }, { ik: [14, -54], elbow: "down" }] }),
      rear_headbutt: () => ({ lean: -26, bob: 8, ht: -18, legs: [{ ik: [18, 0] }, { ik: [-14, 0] }], arms: [{ ik: [10, -58], elbow: "down" }, { ik: [14, -54], elbow: "down" }] }),
      knife_back_wind_r: () => ({ lean: 12, bob: 6, ht: 6, legs: ST(), arms: [{ a: 40, e: 40 }, { a: 60, e: 70 }] }),
      knife_back_r: () => ({ lean: 10, bob: 6, ht: -6, legs: ST(), arms: [{ a: 40, e: 40 }, { a: -100, e: -10 }], reachTip: 12.6 }),
      knife_back_wind_l: () => ({ lean: 12, bob: 6, ht: 6, legs: ST(), arms: [{ a: 60, e: 70 }, { a: 40, e: 40 }] }),
      knife_back_l: () => ({ lean: 10, bob: 6, ht: -6, legs: ST(), arms: [{ a: -100, e: -10 }, { a: 40, e: 40 }], reachTip: 12.6 }),
      duck_slip: () => ({ lean: 38, bob: 30, ht: 16, legs: [{ ik: [22, 0], bend: "up" }, { ik: [-14, 0], bend: "up" }], arms: [{ a: 120, e: 30 }, { a: 100, e: 40 }] }),
    };
    for (const k in GK) { if (POSE[k]) throw new Error("H2 rig: grab-kit pose name taken: " + k); POSE[k] = GK[k]; }
  }
  // ===== WALL KIT (2026-11-07): out of a hole in the wall / a vent, toward the camera (front view) ===== guide/ground-fights.md "Wall"
  {
    const WK = {
      wo_pull: () => ({ view: "front", ht: -8, legs: [{ a: 7, k: 0 }, { a: 6, k: 2 }], arms: [{ a: 112, e: -42 }, { a: 120, e: -36 }] }), // hands on the hole's edges, pulling
      wo_claw: () => ({ view: "front", ht: -14, legs: [{ a: 7, k: 0 }, { a: 6, k: 2 }], arms: [{ a: 150, e: -18 }, { a: 98, e: 40 }] }), // one arm out, clawing
      wo_fall: () => ({ view: "front", bob: 4, legs: [{ a: 18, k: 44 }, { a: 20, k: 40 }], arms: [{ a: 150, e: -12 }, { a: 140, e: -20 }] }),
      wo_land: () => ({ view: "front", bob: 26, legs: [{ a: 36, k: 84 }, { a: 38, k: 88 }], arms: [{ a: 62, e: 30 }, { a: 66, e: 26 }] }),
      wo_crouch: () => ({ view: "front", bob: 40, legs: [{ a: 46, k: 112 }, { a: 48, k: 114 }], arms: [{ a: 104, e: -30 }, { a: 110, e: -26 }] }), // a low vent: crawling out on its haunches
    };
    for (const k in WK) { if (POSE[k]) throw new Error("H2 rig: wall-kit pose name taken: " + k); POSE[k] = WK[k]; }
  }
  // ===== motion 4 (2026-11-07): walking toward / away from the camera =====
  // A walk seen from the front (toward the camera) or the back (away): the feet stay under the hips (IK), the stepping foot
  // lifts, the hips shift over the standing foot, the body bobs; arms swing small (a run pumps bent arms; the dead reach / hang).
  // o: { run?: 0..1, zombie?: true }. Cycles walk_front / walk_back / run_front / run_back / shamble_front / shamble_back
  // (rate = steps: walk ≈ 0.95, run ≈ 1.45, shamble ≈ 0.7). stage.js picks them by itself for a `go` mostly up / down the
  // screen (motion 4); a planner may also use them as a `go.cycle` with `rate`.
  function depthWalk(ph, view, o = {}) {
    const th = 2 * Math.PI * ph, run = o.run || 0, z = !!o.zombie, lift = z ? 2.4 : 3.6 + 3.6 * run;
    const l0 = Math.max(0, Math.sin(th)), l1 = Math.max(0, Math.sin(th + Math.PI)), fx = 3.6 + 0.6 * run;
    const p = { view, hipX: (z ? 1.6 : 1.1 - 0.5 * run) * (l0 - l1), bob: 0.15 + (1.0 + 1.2 * run) * Math.abs(Math.cos(th)), // lowest on both feet, highest over the standing leg sway: (z ? 3 : 1.4 - 0.8 * run) * (l0 - l1), ht: z ? 7 + 3 * Math.sin(th * 0.5) : 0,
      legs: [{ ik: [-fx, -lift * l0] }, { ik: [fx, -lift * l1] }] };
    if (z) p.arms = view === "back" ? [{ a: 24 + 4 * l1, e: -14 }, { a: 24 + 4 * l0, e: -14 }] : [{ a: 40 + 6 * l1, e: 30 - 6 * l1 }, { a: 44 + 6 * l0, e: 26 - 6 * l0 }];
    else if (run) p.arms = [{ a: 14 + 10 * l1, e: 64 + 26 * l1 }, { a: 14 + 10 * l0, e: 64 + 26 * l0 }];
    else p.arms = [{ a: 7 + 5 * l1, e: 6 + 12 * l1 }, { a: 7 + 5 * l0, e: 6 + 12 * l0 }];
    return p;
  }
  // motion 25 (2026-11-21, owner: "a run toward / away from the camera splays the arms and legs"): the same walk / run / shamble
  // seen from the front or the back, solved in 3-D (joints: leg ik3, arm fk3) — the feet stride along the depth (the near foot a
  // little lower on the screen), the knee of the swinging leg drives forward (toward / away from the camera, foreshortened, never
  // out to the side), the stance knee gives under the weight; a run has a heel kick, a flight phase (lowest at mid-stance) and arms
  // bent ~90° pumping forward / back close to the body (the hand comes up to the chest, back down past the hip); a walk swings
  // nearly straight arms; the dead reach toward the camera (front) / hang forward (back), lurching over the standing leg.
  // o: { run?: 0..1, zombie?: true }. Phase as depthWalk (ph 0 = both feet down, leg 0 starts its swing).
  const z0 = (v) => (v ? Math.max(0, Math.min(1, +v || 0)) : 0);
  function depthWalk3(ph, view, o = {}) {
    const th = 2 * Math.PI * ph, ld = z0(o.load), run = (o.run || 0) * (1 - 0.6 * ld), z = !!o.zombie;
    const sw = (i) => Math.max(0, Math.sin(th + i * Math.PI)); // 0..1 while leg i swings
    // o.load 0..1 (a heavy / big thing carried): shorter steps, feet wider, knees bent under it, a waddle over the standing leg
    const S = (z ? 4.5 : 6.5 + 3.5 * run) * (1 - 0.3 * ld), fx = (z ? 6 : 5.2 - 0.8 * run) + 1.6 * ld; // half stride along the depth, feet apart (stand_front: 5.6)
    const legs = [0, 1].map((i) => {
      const phi = th + i * Math.PI, s = sw(i), zf = -S * Math.cos(phi), out = i ? 1 : -1; // swing: from behind (-S) to in front (+S)
      const lift = (z ? 2.4 * s : (3.6 + 9.5 * run) * Math.pow(s, 0.8) * (1 + 0.45 * run * Math.cos(phi))) * (1 - 0.35 * ld); // run: the heel kicks up early
      return { ik3: [out * fx, -lift, zf], pole: [out * 0.3, 0, 1], toe: view === "back" ? [1.2, -0.6] : [1.6, 1.1] };
    });
    const sh = sw(0) - sw(1); // + = leg 0 swinging (standing on leg 1, screen right)
    const p = { view, legs, hipX: (z ? 1.7 : 1.0 - 0.45 * run + 1.2 * ld) * sh, sway: (z ? 2.6 : -0.9 + 0.4 * run + 2.4 * ld) * sh,
      bob: (run ? -0.7 + 3.2 * Math.abs(Math.sin(th)) : z ? 0.6 + 1.6 * Math.abs(Math.cos(th)) : 0.2 + 1.1 * Math.abs(Math.cos(th))) + ld * (2.2 + 0.8 * Math.abs(Math.sin(th))) };
    // arms: opposite to the legs (arm 0 forward while leg 0 is behind)
    const c = Math.cos(th);
    if (z) { const r = view === "back" ? 46 : 54; p.arms = [{ fk3: [r + 8 * sw(1), 32, 10 - 8 * sw(1), 4] }, { fk3: [r + 4 + 8 * sw(0), 34, 8 - 8 * sw(0), 4] }]; p.ht = 6 + 3 * Math.sin(th * 0.5); }
    else if (run) p.arms = [0, 1].map((i) => { const a = (i ? -1 : 1) * 34 * c + 4, f = Math.max(0, a) / 38; return { fk3: [a, 27, 82 + 10 * f, 10 + 34 * f] }; });
    else p.arms = [0, 1].map((i) => { const a = (i ? -1 : 1) * 19 * c, f = Math.max(0, a) / 19; return { fk3: [a, 13, 10 + 16 * f, 4 * f] }; });
    return p;
  }
  for (const [k, fn] of Object.entries({
    walk_front: (ph) => depthWalk(ph, "front"), walk_back: (ph) => depthWalk(ph, "back"),
    run_front: (ph) => depthWalk(ph, "front", { run: 1 }), run_back: (ph) => depthWalk(ph, "back", { run: 1 }),
    shamble_front: (ph) => depthWalk(ph, "front", { zombie: true }), shamble_back: (ph) => depthWalk(ph, "back", { zombie: true }),
  })) { if (CYCLE[k]) throw new Error("H2 rig: depth cycle name taken: " + k); CYCLE[k] = fn; }
