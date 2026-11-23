  // ================================================================ ANIMALS PASS 1, 2026-11-23 (owner: "Engine về động vật … làm gói 1 trước")
  // Rig side. Guide: pipeline/h2/guide/animals-farm-site.md "Animals pass 1 (2026-11-23)". Additive: a species / pose nobody names
  // draws nothing new; the horse's extras (mane, tack, reins) hook in through H2_E038.make / draw, only for `sp.horse`.
  //  1. species `horse` (bay by default, `color` / `headColor` / `mane`): long legs, a deep barrel, a long neck with a mane, a long head
  //     with pricked ears and a forelock, a long tail; `tack: false` = no saddle / bridle. Poses `rear` (up on the hind legs), `buck`
  //     (hind legs kicked up, head down), `spook` (head flung up, braced back); every animal gait (walk / trot / run = the gallop).
  //  2. dog fight poses (any dog: collie / terrier / spaniel / labrador): `bite_pull` (jaws shut on a leg, braced back, tugging),
  //     `bite_high` (reared on the hind legs, jaws on an arm), `lunge` (a leap, legs stretched, jaws open), `snarl` (head low, teeth).
  //  3. rider poses (people): `ride_horse` (astride, the actor's y = the HIP on the saddle), `ride_gallop` (up in the stirrups, crouched
  //     forward), `horse_mount` (a leg swinging over).
  //  4. H2.animalPts(spec, pose) → { saddle, head, mouth (figure units), tilt (deg) } — the stage seats riders and aims bites with it.
  {
    const sh3 = (c, k) => shadeC(c, k);
    SPECIES.horse = { legU: 21, legL: 24, bl: 66, bh: 31, lw: 3.5, body: "#7a4a2a", head: "#7a4a2a", neckLen: 28, neckW: 12, stride: 92, waist: -1, horse: true, headScale: 1,
      head2: (F, h, col, eye) => {
        const ink = { stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, mane = F.spec.mane || "#1e1611";
        F.ears.push(el("path", { d: "M-1.6,-3.6 L-0.4,-12 L2.6,-4.6 Z", fill: col, ...ink }, h));
        el("path", { d: "M-5,-3.4 C-1,-7.4 5,-6.2 9,-1.8 L18.4,6.6 C20.6,8.8 19.8,12.6 16.6,12.8 L12.4,12.6 C8.6,12.2 2.4,9 -2,5.2 C-5.4,2.4 -6.8,-1 -5,-3.4 Z", fill: col, ...ink }, h);
        el("path", { d: "M14.8,8.2 C16.6,7.6 18.8,8.8 18.8,10.6 C18.6,12.2 16.8,12.8 15.2,12.4 Z", fill: sh3(col, 0.62), stroke: "none" }, h); // the dark muzzle
        el("circle", { cx: 17.2, cy: 9.6, r: 0.75, fill: INK }, h);
        el("path", { d: "M-1.8,-5.4 C0.4,-7 2.6,-6.4 3.8,-4.6 C2.6,-4.4 1.6,-3.2 1.2,-1.8 C0.2,-3 -0.8,-4.2 -1.8,-5.4 Z", fill: mane, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, h); // forelock
        if (F.spec.blaze) el("path", { d: "M4.2,-3.6 C7.6,-0.8 11.6,3 15.2,7.4 C13,6.8 9.6,4 6.4,0.6 C5.2,-0.8 4.4,-2.2 4.2,-3.6 Z", fill: "#f2efe6", stroke: "none" }, h);
        F.eye = eye(); F.eye.e.setAttribute("transform", "translate(3.2,-1.2) scale(1.05)");
        if (F.spec.tack !== false) { // the bridle: browband, cheekpiece, noseband, the bit ring
          el("path", { d: "M-0.6,-5.2 L2.2,-1.8 L5.6,4.4 M11.2,5.4 C13.6,3.6 16.4,4.2 18,6.4 M5.6,4.4 L12.6,9", fill: "none", stroke: "#3a2416", "stroke-width": 1.1, "stroke-linecap": "round" }, h);
          el("circle", { cx: 13.4, cy: 10.4, r: 1, fill: "none", stroke: "#b8bfc5", "stroke-width": 0.6 }, h);
        }
      },
      tail2: (F, tb, tsw, t) => {
        const sway = 1.6 * Math.sin(t * 1.9 + hash(F.id) % 5) + tsw * 6, mane = F.spec.mane || "#1e1611";
        if (!F._tail39) { F._tail39 = el("path", { fill: mane, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, null); F.g.insertBefore(F._tail39, F.tail); }
        const a = add(tb, [0.4, -0.6]), m = add(tb, [-6 - sway * 0.4, 10]), e = add(tb, [-5 - sway, 28 - Math.abs(tsw) * 8]);
        F._tail39.setAttribute("d", `M${P(a)} C${P(add(m, [3, -4]))} ${P(add(e, [3.4, -2]))} ${P(add(e, [1.6, 1]))} C${P(add(e, [-1.6, 1.2]))} ${P(add(m, [-3.2, 2]))} ${P(add(a, [-2.6, 1.2]))} Z`);
        F.tail.setAttribute("d", ""); F.tailTip.setAttribute("d", "");
      } };
    // poses for the horse (any four-legged animal can use them)
    Object.assign(APOSE, {
      // leg angles turn with the body: a rear (body tilted 46° nose-up) stands the hind legs straight with a ≈ +46, folds the forelegs up
      rear: () => ({ legs: [{ a: 128, k: 118 }, { a: 140, k: 128 }, { a: 40, k: -18 }, { a: 52, k: -10 }], neck: 54, tilt: -46, tail: -0.4, mouth: 0.4 }),
      buck: () => ({ legs: [{ a: -26, k: 0 }, { a: -16, k: 4 }, { a: -92, k: -40 }, { a: -80, k: -30 }], neck: -22, tilt: 26, tail: 0.8 }),
      spook: () => ({ legs: [{ a: 22, k: 10 }, { a: 14, k: 4 }, { a: -2, k: -30 }, { a: -10, k: -40 }], neck: 70, tilt: -8, tail: 0.7, mouth: 0.3 }),
      // dogs
      bite_pull: () => ({ legs: [{ a: 26, k: 8 }, { a: 18, k: 4 }, { a: -14, k: -50 }, { a: -22, k: -56 }], neck: 4, tilt: 8, tail: -0.2, mouth: 0.18 }),
      bite_high: () => ({ legs: [{ a: 54, k: 96 }, { a: 64, k: 110 }, { a: 4, k: -24 }, { a: 12, k: -14 }], neck: 34, tilt: -50, tail: 0.3, mouth: 0.18 }),
      lunge: () => ({ legs: [{ a: 64, k: 20 }, { a: 54, k: 14 }, { a: -58, k: -10 }, { a: -66, k: -14 }], neck: 22, tilt: -6, tail: 0.5, mouth: 0.9 }),
      // a small dog hanging off an arm by its jaws: the body hangs below the head, legs dangling (attached to the target)
      bite_hang: () => ({ legs: [{ a: 20, k: 30 }, { a: 10, k: 20 }, { a: -4, k: -30 }, { a: -14, k: -40 }], neck: 30, tilt: -64, tail: -0.5, mouth: 0.18 }),
      // alive, lying on its side (legs out, eye open): the dog spent / the horse down
      lie_side: () => ({ legs: [{ a: 0, k: 0 }, { a: 0, k: 0 }, { a: 0, k: 0 }, { a: 0, k: 0 }], neck: -4, lie: true, dead: true, open: true }),
      snarl: () => ({ legs: [{ a: 22, k: 40 }, { a: 16, k: 34 }, { a: -8, k: -30 }, { a: -12, k: -34 }], neck: 8, tilt: 6, tail: -0.4, mouth: 0.42 }),
    });
    // a dog holding its ground after a bite / at a dead one: head pumping forward, jaws snapping, a half step in and back
    ANIMAL_CYCLE.snarl = (ph) => { const th = ph * 2 * Math.PI, p = APOSE.snarl(), u = Math.max(0, Math.sin(th)); p.neck = 6 + 12 * u; p.mouth = 0.2 + 0.6 * u; p.tilt = 6 - 5 * u; p.legs = p.legs.map((L, i) => ({ a: L.a + (i < 2 ? 10 : -6) * u, k: L.k })); return p; };
    // ---- the rider (people). Root = the HIP on the saddle (bob 46: the hip at the actor's y), legs down the flank, hands at the reins.
    // (2026-11-23 regress review: Object.assign overwrote the old piggyback `ride_back` — the horse views are ride_horse_front / _back, and a
    // name already taken now throws like every other pass)
    for (const [k, f] of Object.entries({
      // both legs on one line: the far leg hangs on the far side of the horse, hidden behind it (weak-spot pass 2026-11-23)
      ride_horse: () => ({ bob: 46, lean: 4, ht: 2, air: true, legs: [{ a: 32, k: 64 }, { a: 32, k: 64 }], arms: [{ ik: [15, -15], elbow: "down" }, { ik: [17, -13], elbow: "down" }] }),
      ride_gallop: () => ({ bob: 40, lean: 26, ht: 10, air: true, legs: [{ a: 44, k: 90 }, { a: 44, k: 90 }], arms: [{ ik: [22, -16], elbow: "down" }, { ik: [24, -14], elbow: "down" }] }),
      // seen from the front / from behind: astride, a leg down each side of the barrel
      ride_horse_front: () => ({ view: "front", bob: 46, ht: 2, air: true, legs: [{ ik: [-14, 34] }, { ik: [14, 34] }], arms: [{ ik: [-4, -12] }, { ik: [4, -12] }] }),
      ride_horse_back: () => ({ view: "back", bob: 46, ht: 2, air: true, legs: [{ ik: [-14, 34] }, { ik: [14, 34] }], arms: [{ ik: [-4, -12] }, { ik: [4, -12] }] }),
      horse_mount: () => ({ bob: 30, lean: 18, ht: 4, air: true, legs: [{ a: -70, k: 20 }, { a: 10, k: 50 }], arms: [{ ik: [16, -30], elbow: "down" }, { ik: [10, -34], elbow: "down" }] }),
       })) { if (POSE[k]) throw new Error("H2 rig: animals pose name taken: " + k); POSE[k] = f; }
    // ---- FRONT / BACK VIEWS (weak-spot pass 2026-11-23): any four-legged animal seen head-on (coming at the camera) or from behind
    // (going away). drawAnimal hands over when st.view is "front" / "back" (the stage sets it: an animal's `view` / steps / motion 39 auto
    // on a walk along the depth). Same units / root as the side view (the root = the ground under the middle); the gait cycles drive the legs
    // (a bent knee in the side pose = that foot lifted); the head per kind (horse, dog, cattle, sheep, deer); the tail from behind.
    const FBK = (sp, spec) => { const sk = spec.species || ""; return sp.fbKind ? sp.fbKind : sp.horse ? "horse" : ["cow", "bullock", "calf"].includes(sk) ? "cattle" : sk === "sheep" ? "sheep" : sk === "deer_hind" ? "deer" : "dog"; };
    const FBS = { horse: 1.6, cattle: 2.0, sheep: 1.3, deer: 1.4 };
    function fbHeads(E, F, kind, col, body) {
      const ink = { stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, hF = E.headF, hB = E.headB, mane = F.spec.mane || "#1e1611";
      const eyes = []; const eye = (x, y) => { const e = el("g", { transform: `translate(${x},${y})` }, hF); el("circle", { r: 1.1, fill: "#f4f1e8", stroke: INK, "stroke-width": 0.45 }, e); eyes.push(el("ellipse", { rx: 0.6, ry: 0.8, fill: INK }, e)); };
      if (F.sp.fbHead) { F.sp.fbHead({ E, F, col, body, eye, ink, hF, hB, mane }); E.eyes = eyes; return; } // animals 41: a species' own head-on / from-behind head
      if (kind === "horse" || kind === "deer") {
        const ear = kind === "deer" ? "M-2.6,-2 C-6.4,-6 -7.4,-9 -6,-10 C-4,-8.6 -2.8,-6 -1.6,-3 Z" : "M-2.8,-2.6 L-4,-9.6 L-1.2,-3.6 Z";
        for (const sx of [1, -1]) { el("path", { d: ear, fill: col, ...ink, transform: `scale(${sx},1)` }, hF); el("path", { d: ear, fill: col, ...ink, transform: `scale(${sx},1)` }, hB); }
        el("path", { d: "M-4.2,-1.4 C-4.4,-4.8 4.4,-4.8 4.2,-1.4 L2.9,14.6 C2.7,17.8 -2.7,17.8 -2.9,14.6 Z", fill: col, ...ink }, hF);
        el("path", { d: "M-2.8,13 C-2.6,17.4 2.6,17.4 2.8,13 Z", fill: shadeC(col, 0.62), stroke: "none" }, hF);
        el("circle", { cx: -1.3, cy: 15.6, r: 0.6, fill: INK }, hF); el("circle", { cx: 1.3, cy: 15.6, r: 0.6, fill: INK }, hF);
        if (F.spec.blaze) el("path", { d: "M-1,-3.6 L1,-3.6 L1.3,12 L-1.3,12 Z", fill: "#f2efe6", stroke: "none" }, hF);
        if (kind === "horse") { el("path", { d: "M-2.2,-4.6 C-1,-6.2 1,-6.2 2.2,-4.6 C1.2,-3.6 0.6,-2.2 0,-0.6 C-0.6,-2.2 -1.2,-3.6 -2.2,-4.6 Z", fill: mane, stroke: INK, "stroke-width": 0.5 }, hF); if (F.spec.tack !== false) el("path", { d: "M-3.9,1 L3.9,1 M-3.4,10.4 L3.4,10.4", fill: "none", stroke: "#3a2416", "stroke-width": 1 }, hF); }
        eye(-3.6, 2.4); eye(3.6, 2.4);
        el("path", { d: "M-4.2,-1 C-4.4,-4.8 4.4,-4.8 4.2,-1 L3.4,8 C1.6,9.4 -1.6,9.4 -3.4,8 Z", fill: col, ...ink }, hB); // the back of the head
        if (kind === "horse") el("path", { d: "M-1.4,-3.6 L1.4,-3.6 L1,9 L-1,9 Z", fill: mane, stroke: "none" }, hB);
      } else if (kind === "cattle") {
        for (const sx of [1, -1]) { el("path", { d: "M-5.4,-0.6 C-9,-2.4 -11,-1 -10.6,0.6 C-9,1.6 -6.8,1 -5,0.6 Z", fill: col, ...ink, transform: `scale(${sx},1)` }, hF); el("path", { d: "M-5.4,-0.6 C-9,-2.4 -11,-1 -10.6,0.6 C-9,1.6 -6.8,1 -5,0.6 Z", fill: col, ...ink, transform: `scale(${sx},1)` }, hB); }
        if (F.spec.species === "bullock") for (const sx of [1, -1]) el("path", { d: "M-4,-3.4 C-6,-6 -8.6,-6.4 -9.4,-4.6", fill: "none", stroke: "#e8e0c8", "stroke-width": 1.4, "stroke-linecap": "round", transform: `scale(${sx},1)` }, hF);
        el("path", { d: "M-5.8,-2.2 C-5.8,-6 5.8,-6 5.8,-2.2 L4.4,10 C4.2,13.6 -4.2,13.6 -4.4,10 Z", fill: col, ...ink }, hF);
        el("path", { d: "M-4.2,9 C-4,13.4 4,13.4 4.2,9 Z", fill: F.spec.species === "cow" ? "#e8b9b0" : "#6b6b6b", stroke: INK, "stroke-width": 0.7 }, hF);
        eye(-3.8, 1.4); eye(3.8, 1.4);
        el("path", { d: "M-5.8,-2.2 C-5.8,-6 5.8,-6 5.8,-2.2 L4.6,6 C2,8 -2,8 -4.6,6 Z", fill: col, ...ink }, hB);
      } else if (kind === "sheep") {
        for (const sx of [1, -1]) el("path", { d: "M-2.6,0 C-6,-1.4 -8,-0.2 -7.6,1 C-6.2,1.8 -4,1.4 -2.4,1.2 Z", fill: col, ...ink, transform: `scale(${sx},1)` }, hF);
        el("path", { d: "M-3,-1 C-3,-4.6 3,-4.6 3,-1 L2,6.4 C1.6,8.4 -1.6,8.4 -2,6.4 Z", fill: col, ...ink }, hF);
        el("path", { d: "M-4,-3.4 C-3,-6.2 3,-6.2 4,-3.4 C2.6,-2.6 -2.6,-2.6 -4,-3.4 Z", fill: body, stroke: INK, "stroke-width": 0.8 }, hF);
        eye(-1.6, 0.6); eye(1.6, 0.6);
        el("path", { d: ell(0, 0, 3.4, 3.6), fill: body, stroke: INK, "stroke-width": 1 }, hB);
      } else { // dogs
        const floppy = ["labrador", "spaniel"].includes(F.spec.species), earC = shadeC(col, floppy ? 1.4 : 1);
        for (const sx of [1, -1]) { const d = floppy ? "M-3.6,-2.6 C-6.4,-2 -6.8,2.4 -5.4,4.6 C-4.6,5.6 -3.4,4.8 -3.2,3.4 Z" : "M-3,-3 L-4.6,-8.4 L-0.8,-4.4 Z"; el("path", { d, fill: earC, ...ink, transform: `scale(${sx},1)` }, hF); el("path", { d, fill: earC, ...ink, transform: `scale(${sx},1)` }, hB); }
        el("path", { d: ell(0, 0, 4.6, 4.4), fill: col, ...ink }, hF);
        el("path", { d: ell(0, 3.6, 2.8, 2.2), fill: shadeC(col, F.spec.species === "collie" ? 1 : 1.18), stroke: INK, "stroke-width": 0.8 }, hF);
        if (F.spec.species === "collie") el("path", { d: "M-0.9,-4.2 L0.9,-4.2 L1.4,5 L-1.4,5 Z", fill: "#f4f1e8", stroke: "none" }, hF);
        el("path", { d: ell(0, 2.6, 1.1, 0.8), fill: INK, stroke: "none" }, hF);
        E.mouthF = el("path", { d: "M-1.6,5 C-0.6,6.4 0.6,6.4 1.6,5", fill: "#5a2424", stroke: INK, "stroke-width": 0.5, opacity: 0 }, hF);
        eye(-2, -0.6); eye(2, -0.6);
        el("path", { d: ell(0, 0, 4.6, 4.4), fill: col, ...ink }, hB);
      }
      E.eyes = eyes;
    }
    function fbMake(F) {
      const sp = F.sp, kind = FBK(sp, F.spec), body = F.spec.color || sp.body, headC = F.spec.headColor || sp.head, lw = sp.lw, g = el("g", {}, F.g);
      const leg = (w) => el("path", { fill: "none", stroke: INK, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
      const E = { g, kind, shadow: el("ellipse", { cx: 0, cy: 0.5, fill: "#000", opacity: 0.2 }, g) };
      E.farLegs = [leg(lw * 0.85), leg(lw * 0.85)];
      E.neck = el("path", { fill: "none", stroke: INK, "stroke-width": sp.neckW + 2.4, "stroke-linecap": "round" }, g); E.neckC = el("path", { fill: "none", stroke: body, "stroke-width": sp.neckW, "stroke-linecap": "round" }, g);
      E.headB = el("g", {}, g);
      E.body = el("path", { fill: body, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, g);
      E.tack = sp.horse && F.spec.tack !== false ? el("path", { fill: F.spec.saddleCloth || "#2f4a6a", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g) : null;
      E.tail = el("path", { fill: "none", stroke: INK, "stroke-width": lw * 0.9, "stroke-linecap": "round" }, g);
      E.tailHair = el("path", { fill: F.spec.mane || "#1e1611", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
      E.nearLegs = [leg(lw), leg(lw)];
      E.headF = el("g", {}, g);
      fbHeads(E, F, kind, headC, body);
      return E;
    }
    function fbDraw(F, st) {
      const sp = F.sp, ap = animalPose(st.pose), t = st.t || 0, s = (st.s || 1) * (F.spec.height || 1), front = st.view === "front";
      if (!F._fb39on) { F._fb39hid = [...F.g.children].filter((c) => !F.fb39 || c !== F.fb39.g); for (const c of F._fb39hid) c.setAttribute("opacity", 0); F._fb39on = true; }
      const E = F.fb39 || (F.fb39 = fbMake(F)); E.g.setAttribute("opacity", 1);
      F.g.setAttribute("transform", `translate(${n2(st.x)},${n2(st.y)}) scale(${n2(s)},${n2(s)})`);
      if (st.alpha != null) F.g.setAttribute("opacity", n2(st.alpha));
      // draw order: from the front the chest hides the hind legs and the head is in front; from behind the head is beyond the rump
      if (E._front !== front) { const ord = front ? [E.shadow, ...E.farLegs, E.tail, E.tailHair, E.neck, E.neckC, E.headB, E.body, E.tack, ...E.nearLegs, E.headF] : [E.shadow, ...E.farLegs, E.neck, E.neckC, E.headB, E.headF, E.body, E.tack, E.tail, E.tailHair, ...E.nearLegs]; for (const e of ord) if (e) E.g.appendChild(e); E._front = front; }
      E.headF.setAttribute("opacity", front ? 1 : 0); E.headB.setAttribute("opacity", front ? 0 : 1);
      const legLen = sp.legU + sp.legL, wide = sp.fbWide || (E.kind === "sheep" ? 0.62 : E.kind === "cattle" ? 0.58 : 0.46), W = sp.bh * wide, rear = Math.min(0, ap.tilt || 0), lift0 = -rear * 0.5;
      const cy = (ap.lie ? -sp.bh * 0.45 : -(legLen + sp.bh * 0.5)) - (ap.bob || 0) - lift0, far = sp.bl * 0.07;
      const legD = (L, x, top, foot, outward) => { const lift = clamp01((Math.abs(L.k || 0) - 4) / 80), fy = foot - lift * legLen * 0.32, ky = (top + fy) / 2, kx = x + outward * lift * 2.4; return `M${n2(x)},${n2(top)} L${n2(kx)},${n2(ky)} L${n2(x)},${n2(fy)}`; };
      const legs = ap.legs || [{}, {}, {}, {}], fore = [legs[0], legs[1]], hind = [legs[2], legs[3]];
      if (ap.lie) { [...E.farLegs, ...E.nearLegs].forEach((e) => e.setAttribute("d", "")); }
      else {
        const nearL = front ? fore : hind, farL = front ? hind : fore, nx = W * (front ? 0.56 : 0.6), fx2 = W * 0.24; // the far pair inside the near one: four legs read
        const rearUp = rear < -20 && front; // a rear seen head-on: the forelegs fold up in front of the chest
        E.nearLegs.forEach((e, i) => { const sx = i ? -1 : 1; if (rearUp) { e.setAttribute("d", `M${n2(sx * nx)},${n2(cy + sp.bh * 0.2)} L${n2(sx * nx * 1.3)},${n2(cy + sp.bh * 0.55)} L${n2(sx * nx * 0.7)},${n2(cy + sp.bh * 0.7)}`); return; } e.setAttribute("d", legD(nearL[i] || {}, sx * nx, cy + sp.bh * 0.25, 0, sx)); });
        E.farLegs.forEach((e, i) => { const sx = i ? -1 : 1; e.setAttribute("d", legD(farL[i] || {}, sx * fx2, cy + sp.bh * 0.15, -far, sx)); });
      }
      // body: the chest (front) / the haunches (behind); sheep: a fleece cloud
      const ry = sp.bh * 0.6;
      let bd;
      if (sp.fluffy) { const n = 12; bd = ""; for (let i = 0; i <= n; i++) { const an = (i / n) * 2 * Math.PI, p = [Math.cos(an) * (W + 1), cy + Math.sin(an) * (ry + 0.6)]; bd += i === 0 ? `M${n2(p[0])},${n2(p[1])}` : ` A2.4,2.4 0 0 1 ${n2(p[0])},${n2(p[1])}`; } bd += " Z"; }
      else if (front) bd = `M${n2(-W)},${n2(cy - ry * 0.2)} C${n2(-W)},${n2(cy - ry * 1.05)} ${n2(W)},${n2(cy - ry * 1.05)} ${n2(W)},${n2(cy - ry * 0.2)} C${n2(W * 1.02)},${n2(cy + ry * 0.7)} ${n2(W * 0.5)},${n2(cy + ry)} 0,${n2(cy + ry)} C${n2(-W * 0.5)},${n2(cy + ry)} ${n2(-W * 1.02)},${n2(cy + ry * 0.7)} ${n2(-W)},${n2(cy - ry * 0.2)} Z`;
      else bd = `M0,${n2(cy - ry * 0.95)} C${n2(W * 0.9)},${n2(cy - ry * 1.1)} ${n2(W * 1.15)},${n2(cy + ry * 0.2)} ${n2(W * 0.85)},${n2(cy + ry * 0.85)} C${n2(W * 0.5)},${n2(cy + ry * 1.05)} ${n2(W * 0.08)},${n2(cy + ry * 0.7)} 0,${n2(cy + ry * 0.3)} C${n2(-W * 0.08)},${n2(cy + ry * 0.7)} ${n2(-W * 0.5)},${n2(cy + ry * 1.05)} ${n2(-W * 0.85)},${n2(cy + ry * 0.85)} C${n2(-W * 1.15)},${n2(cy + ry * 0.2)} ${n2(-W * 0.9)},${n2(cy - ry * 1.1)} 0,${n2(cy - ry * 0.95)} Z`;
      E.body.setAttribute("d", bd);
      if (E.tack) E.tack.setAttribute("d", `M${n2(-W * 1.06)},${n2(cy - ry * 0.75)} L${n2(-W * 0.5)},${n2(cy - ry * 1.02)} L${n2(W * 0.5)},${n2(cy - ry * 1.02)} L${n2(W * 1.06)},${n2(cy - ry * 0.75)} L${n2(W * 1.02)},${n2(cy - ry * 0.2)} L${n2(-W * 1.02)},${n2(cy - ry * 0.2)} Z`);
      // neck + head: the poll above (or, grazing, below) the chest top; the head hangs from the poll, facing the camera / away
      const k = sp.fbScale || FBS[E.kind] || Math.min(1.6, Math.max(0.7, sp.bh / 11.6)), na = (ap.neck ?? 34) * D2R, top = cy - ry * 0.9, nl = sp.neckLen * (front ? 0.75 : 0.6);
      const poll = [0, top - nl * Math.sin(na) - (front ? 0 : 2)], headY = poll[1] + (front ? 0 : -1);
      E.neck.setAttribute("d", `M0,${n2(top + 2)} L0,${n2(poll[1])}`); E.neckC.setAttribute("d", `M0,${n2(top + 2)} L0,${n2(poll[1])}`);
      const nod = 1 + 0.03 * Math.sin(t * 1.7 + hash(F.id) % 5), hk = (ap.neck ?? 34) < 0 ? 0.8 : 1;
      E.headF.setAttribute("transform", `translate(0,${n2(headY)}) scale(${n2(k * nod)},${n2(k * hk)})`); E.headB.setAttribute("transform", `translate(0,${n2(headY)}) scale(${n2(k)},${n2(k)})`);
      if (E.mouthF) E.mouthF.setAttribute("opacity", (ap.mouth || 0) > 0.15 ? 1 : 0);
      const bl = blink(F.id, t); for (const e of E.eyes) e.setAttribute("ry", n2(0.8 * (1 - (ap.dead && !ap.open ? 1 : bl) * 0.9)));
      // the tail from behind: the horse's long tail, a dog's tail up (wagging), a cow's switch; none from the front (hidden)
      const tk = sp.fbTail || E.kind, tb = [0, cy - ry * 0.55], sw = Math.sin(t * (tk === "dog" ? 9 : 2) + hash(F.id) % 5);
      if (front || tk === "sheep" || tk === "none") { E.tail.setAttribute("d", ""); E.tailHair.setAttribute("d", ""); }
      else if (tk === "horse") { E.tail.setAttribute("d", ""); E.tailHair.setAttribute("d", `M-1.6,${n2(tb[1])} C${n2(-3 + sw)},${n2(tb[1] + 12)} ${n2(-2 + sw * 2)},${n2(tb[1] + 24)} ${n2(sw * 2.4)},${n2(tb[1] + 30)} C${n2(2 + sw * 2)},${n2(tb[1] + 24)} ${n2(3 + sw)},${n2(tb[1] + 12)} 1.6,${n2(tb[1])} Z`); }
      else if (tk === "dog") { E.tailHair.setAttribute("d", ""); E.tail.setAttribute("d", `M0,${n2(tb[1])} Q${n2(sw * 2)},${n2(tb[1] - 5)} ${n2(sw * 4)},${n2(tb[1] - 9)}`); }
      else { E.tailHair.setAttribute("d", ""); E.tail.setAttribute("d", `M0,${n2(tb[1])} Q${n2(sw)},${n2(tb[1] + sp.legU)} ${n2(sw * 1.6)},${n2(tb[1] + sp.legU + 6)}`); }
      E.shadow.setAttribute("rx", n2(W * 1.7)); E.shadow.setAttribute("ry", 2.4); E.shadow.setAttribute("opacity", st.noShadow ? 0 : 0.2);
      F.headPt = [0, headY + 6 * k]; F.fbCy = cy;
      if (st.g41 && H2_A41) H2_A41.fbGait(F, E, st, ap, { cy, ry, W, front, t }); // animals 41: the body rolls / bobs / the haunches work with the gait
      return null;
    }
    function fbOff(F) { for (const c of F._fb39hid || []) c.setAttribute("opacity", 1); if (F.fb39) F.fb39.g.setAttribute("opacity", 0); F._fb39on = false; }
    H2_FB39 = { draw: fbDraw, off: fbOff };
    // ---- points on an animal for a pose (figure units, the animal facing right; × the actor's s · height in the stage):
    // the saddle (the top of the back over the girth), the head (neck end), the mouth (the muzzle), the body tilt (deg)
    function animalPts(spec, pose, view) {
      const sp = Object.assign({}, SPECIES[spec.species] || SPECIES.sheep, spec.look || {});
      const ap = typeof pose === "string" || !pose ? (APOSE[pose] || APOSE.stand)() : pose;
      if (view === "front" || view === "back") { // the front / back drawing: the back's top over the middle, the head straight above
        const legLen = sp.legU + sp.legL, rear = Math.min(0, ap.tilt || 0), cy = (ap.lie ? -sp.bh * 0.45 : -(legLen + sp.bh * 0.5)) - (ap.bob || 0) + rear * 0.5, top = cy - sp.bh * 0.6 * 0.95;
        return { saddle: [0, top], head: [0, top - sp.neckLen * 0.6], mouth: [0, top - sp.neckLen * 0.4], tilt: 0, withers: [0, top], view };
      }
      const legLen = sp.legU + sp.legL, tilt = (ap.tilt || 0) * D2R, cy = ap.lie ? -sp.bh / 2 + 0.8 : -legLen - sp.bh * 0.2, C = [0, cy];
      const R = (p) => rotP(p, C, tilt), jx = { f: sp.bl / 2 - sp.bl * 0.15, h: -sp.bl / 2 + sp.bl * 0.15 };
      const jt = { fn: R([jx.f, cy + sp.bh * 0.2]), ff: R([jx.f - 1.6, cy + sp.bh * 0.2]), hn: R([jx.h, cy + sp.bh * 0.2]), hf: R([jx.h - 1.6, cy + sp.bh * 0.2]) };
      let low = -1e9;
      (ap.legs || []).forEach((L, i) => { const k = ["fn", "ff", "hn", "hf"][i], hind = k[0] === "h", a = ((L.a || 0) + (hind ? 9 : 0)) * D2R, b = ((L.a || 0) - (L.k || 0) * (hind ? -0.55 : 1) + (hind ? -10 : 0)) * D2R; const kn = add(jt[k], polar(sp.legU, a + tilt)), ft = add(kn, polar(sp.legL, b + tilt)); low = Math.max(low, ft[1]); });
      const dy = ap.lie ? 0 : -low, S = (p) => [p[0], p[1] + dy], w = sp.bl / 2, hh = sp.bh / 2;
      const saddle = S(R([C[0] - w * 0.06, C[1] - hh]));
      const nb = S(R([C[0] + w * 0.72, C[1] - hh * 0.35])), na = (ap.neck ?? 34) * D2R - tilt, nl = sp.neckLen * (ap.lie ? 0.85 : 1);
      const hc = [nb[0] + nl * Math.cos(na), nb[1] - nl * Math.sin(na)], hr = Math.max(-70, Math.min(40, -((ap.neck ?? 34) - 20) * 0.75)) * D2R;
      const mq = sp.mouthPt || (sp.horse ? [17, 10] : [9.6, 1.2]), mouth = [hc[0] + mq[0] * Math.cos(hr) - mq[1] * Math.sin(hr), hc[1] + mq[0] * Math.sin(hr) + mq[1] * Math.cos(hr)];
      return { saddle, head: hc, mouth, tilt: ap.tilt || 0, withers: S(R([C[0] + w * 0.55, C[1] - hh * 1.02])) };
    }
    window.H2.animalPts = animalPts;
    // ---- the horse's mane, saddle, girth, stirrup and reins (through the H2_E038 extras hook: only for sp.horse)
    const e38 = H2_E038;
    H2_E038 = { ...e38,
      make(F, spec, sp) {
        e38.make(F, spec, sp);
        if (!sp.horse) return;
        const E = { mane: el("path", { fill: spec.mane || "#1e1611", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, null) };
        F.g.insertBefore(E.mane, F.head);
        if (spec.tack !== false) {
          E.cloth = el("path", { fill: spec.saddleCloth || "#2f4a6a", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, F.g);
          E.saddle = el("path", { fill: spec.saddleColor || "#5a341c", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, F.g);
          E.girth = el("path", { fill: "none", stroke: "#3a2416", "stroke-width": 2, "stroke-linecap": "round" }, F.g);
          E.stir = el("path", { fill: "none", stroke: "#3a2416", "stroke-width": 1, "stroke-linecap": "round" }, F.g);
          E.iron = el("path", { fill: "none", stroke: "#9aa1a6", "stroke-width": 1.1, "stroke-linejoin": "round" }, F.g);
          E.reins = el("path", { fill: "none", stroke: "#3a2416", "stroke-width": 0.9, "stroke-linecap": "round" }, F.g);
        }
        F.h39 = E; if (!F.e38) F.e38 = { _h39: true };
      },
      draw(F, ap, nb, hc, knees, feet, S, t) {
        if (F.e38 && !F.e38._h39) e38.draw(F, ap, nb, hc, knees, feet, S, t);
        const E = F.h39; if (!E) return;
        const sp = F.sp, tilt = (ap.tilt || 0) * D2R, rot = (v) => [v[0] * Math.cos(tilt) - v[1] * Math.sin(tilt), v[0] * Math.sin(tilt) + v[1] * Math.cos(tilt)];
        const w = sp.bl / 2, hh = sp.bh / 2, at = (u, v) => add(nb, rot([u * w - 0.72 * w, v * hh + 0.35 * hh])); // body frame from the neck base
        // mane: a ragged band on the top edge of the neck, base → poll
        const d = sub(hc, nb), L0 = Math.hypot(d[0], d[1]) || 1, nn = [d[1] / L0, -d[0] / L0], up = nn[1] < 0 ? nn : [-nn[0], -nn[1]], nw = sp.neckW / 2;
        let m = `M${P(add(nb, mul(up, nw - 1)))}`;
        for (let i = 1; i <= 7; i++) { const u = i / 7, p = lerpP(nb, hc, u), out = nw + 3.4 - 1.2 * u + (i % 2 ? 1.4 : 0) + 0.6 * Math.sin(t * 3 + i); m += ` L${P(add(add(p, mul(up, out)), mul(d, -0.012)))}`; }
        m += ` L${P(add(hc, mul(up, nw * 0.6)))} L${P(add(lerpP(nb, hc, 0.5), mul(up, nw - 1.2)))} Z`;
        E.mane.setAttribute("d", m);
        if (!E.saddle) return;
        const s0 = at(0.42, -1.02), s1 = at(-0.18, -1.02);
        E.cloth.setAttribute("d", `M${P(at(0.5, -1))} L${P(at(-0.3, -1))} L${P(at(-0.32, -0.25))} L${P(at(0.52, -0.25))} Z`);
        E.saddle.setAttribute("d", `M${P(add(s1, rot([-3, -4])))} C${P(add(s1, rot([2, 1])))} ${P(add(s0, rot([-3, 1])))} ${P(add(s0, rot([1.4, -3.2])))} L${P(add(s0, rot([2.6, 0.6])))} L${P(add(s1, rot([-2.6, 0.8])))} Z`);
        E.girth.setAttribute("d", `M${P(at(0.22, -0.95))} L${P(at(0.26, 1))}`);
        const st0 = at(0.12, -0.8), st1 = at(0.12, 0.35);
        E.stir.setAttribute("d", `M${P(st0)} L${P(st1)}`); E.iron.setAttribute("d", `M${P(add(st1, [-1.6, 0]))} L${P(add(st1, [1.6, 0]))} L${P(add(st1, [0.8, 1.6]))} L${P(add(st1, [-0.8, 1.6]))} Z`);
        // reins: from the bit (the head's mouth corner) back to the pommel — a rider's hands sit there
        const hr = Math.max(-70, Math.min(40, -((ap.neck ?? 34) - 20) * 0.75)) * D2R, bit = add(hc, [13.4 * Math.cos(hr) - 10.4 * Math.sin(hr), 13.4 * Math.sin(hr) + 10.4 * Math.cos(hr)]);
        const pm = add(s0, rot([3, -3])), mid = add(lerpP(bit, pm, 0.5), [0, 4]);
        E.reins.setAttribute("d", `M${P(bit)} Q${P(mid)} ${P(pm)}`);
      },
    };
  }
