  // ================================================================ ANIMALS PACKAGES 2 + 3, 2026-11-23 (owner's backlog "Animals pass 1" OPEN item)
  // Rig side. Guide: pipeline/h2/guide/animals-farm-site.md "Animals packages 2 + 3 (motion 41)". Additive: a new species / pose nobody
  // names draws nothing new; the life / three-quarter / gait layers run only when the stage hands st.life41 / st.q41 / st.g41 (motion 41,
  // or an animal's own `life` / `view` keys). Hooks (one line each): drawAnimal (20_creatures_figure.js) → H2_A41.pre / post,
  // fbDraw (98_animals39.js) → H2_A41.fbGait and the per-species fbKind / fbHead / fbWide / fbScale / fbTail / mouthPt keys.
  //  1. species cat (ginger), goat (white, horns, beard), pig (pink, snout, curly tail), wolf (grey) / feral_dog (lean brown), chicken (a bird:
  //     white hen, red comb + wattle, tail up). Dogs' fight poses / steps (bite, bark_at, knocked) work for wolf / feral_dog / cat.
  //  2. poses `held` (curled up in someone's arms), `hiss` (cat: arched, ears flat, jaws open), `howl` (sitting, muzzle up), `butt` (goat:
  //     head down, driving in), `strain` (a dog pulling on its lead).
  //  3. life (st.life41 = { look: [dx, dy] animal units, + dx = ahead | null, alarm 0..1, friend, calm }): the head turns to who is near
  //     (looks back over the shoulder when it is behind), ears flick, a dog wags at a friend / tucks its tail at the dead, hoofed tails swish at
  //     flies, a grazing head comes up now and then, alarm = head up, ears back.
  //  4. three-quarter view (st.q41 = { dir: "front" | "back", k: 0..1, skew?, kx? }): the side drawing foreshortened and turned into the depth
  //     (the near end lower and bigger), the far legs a little higher — between the side and the head-on / from-behind drawings.
  //  5. st.g41 (front / back views on the move): the body rolls and bobs with the gait, each haunch rises over its own leg.
  {
    const I = (w) => ({ stroke: INK, "stroke-width": w ?? 1.1, "stroke-linejoin": "round" }), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const taken = (T, k, what) => { if (T[k]) throw new Error("H2 rig: animals 41 " + what + " name taken: " + k); };
    // ---- heads (head-local units: origin = the head centre, the muzzle toward +x; F.eye = eye() for the blink)
    function catHead(F, h, col, eye) {
      F.ears.push(el("path", { d: "M-2.6,-2.6 L-2.2,-8 L0.6,-3.8 Z", fill: shadeC(col, 0.85), ...I(1) }, h));
      el("path", { d: ell(0.2, -0.3, 4.1, 3.5), fill: col, ...I(1.1) }, h);
      F.ears.push(el("path", { d: "M0.2,-3.2 L1.8,-8.4 L3.6,-2.6 Z", fill: col, ...I(1) }, h));
      el("path", { d: "M1.1,-3.6 L1.9,-6.6 L2.8,-3.4 Z", fill: "#e8a9a0", stroke: "none" }, h);
      F.mouthIn = el("path", { d: "M2.6,1.4 L5,1.6 L4.4,3.2 L2.8,3 Z", fill: "#7a2a2a", stroke: "none", opacity: 0 }, h);
      F.jaw = el("path", { d: "M2.6,1.8 L5,2 C5.2,2.6 4.6,3 4,3 L2.8,2.8 Z", fill: col, ...I(0.6) }, h); F.jawPv = "2.6 1.8"; F.jawMax = 34;
      el("path", { d: "M2.2,0.2 C3.4,-0.8 5.2,-0.4 5.3,0.9 C5.3,2 3.8,2.4 2.4,2 Z", fill: shadeC(col, 1.25), ...I(0.6) }, h);
      el("path", { d: "M4.7,0.1 L5.6,0.1 L5.1,0.8 Z", fill: "#d77a7a", stroke: INK, "stroke-width": 0.3 }, h);
      el("path", { d: "M4.4,1.1 L8.4,0.2 M4.4,1.4 L8.6,1.6 M4.2,1.7 L8,2.8", fill: "none", stroke: INK, "stroke-width": 0.25, "stroke-linecap": "round" }, h);
      F.eye = eye(); F.eye.e.setAttribute("transform", "translate(1.6,-1) scale(0.82)");
    }
    function wolfHead(F, h, col, eye) {
      const pale = F.spec.species === "wolf" ? "#d9d4cb" : shadeC(col, 1.3);
      F.ears.push(el("path", { d: "M-2.2,-4 L-1.6,-11 L1.8,-5.2 Z", fill: shadeC(col, 0.8), ...I(1) }, h));
      F.mouthIn = el("path", { d: "M4,1.2 L11,1.4 L10.4,3.6 L4.4,3.4 Z", fill: "#7a2a2a", stroke: "none", opacity: 0 }, h);
      F.jaw = el("path", { d: "M4,1.6 L10.6,1.8 C11,2.6 10.4,3.2 9.6,3.2 L4.6,3.4 Z", fill: col, ...I(0.8) }, h); F.jawPv = "4 1.6"; F.jawMax = 30;
      el("path", { d: "M-4.6,0.8 C-5.2,-3.8 -2,-5.8 1.4,-5.2 C3.8,-4.8 5.4,-3.2 6.8,-1.8 L11.6,-0.6 C12.4,0.2 11.8,1.4 10.6,1.4 L4,2.6 C0.8,3.6 -3.8,3.8 -4.6,0.8 Z", fill: col, ...I(1.2) }, h);
      el("path", { d: "M-2.6,1.2 C0,2.4 3.6,2 6.4,0.6 L10.6,0.8 C10.4,1.2 10,1.4 9.6,1.4 L4,2.4 C1,3.2 -1.6,2.8 -2.6,1.2 Z", fill: pale, stroke: "none" }, h);
      F.ears.push(el("path", { d: "M0.2,-4.8 L1.8,-11.2 L3.8,-4.4 Z", fill: col, ...I(1) }, h));
      el("circle", { cx: 11.7, cy: -0.3, r: 0.95, fill: INK }, h);
      F.eye = eye(); F.eye.e.setAttribute("transform", "translate(2.4,-2.2) scale(0.9)");
      if (F.spec.species === "feral_dog") el("path", { d: "M-3.4,-2.6 L-2,-1.2 M-3.8,-0.6 L-2.2,0.4", fill: "none", stroke: shadeC(col, 0.6), "stroke-width": 0.5, "stroke-linecap": "round" }, h); // a scar
    }
    function goatHead(F, h, col, eye) {
      const horn = F.spec.horn || "#b9ab8a";
      el("path", { d: "M-1,-4.6 C-2.6,-8.6 -6,-10 -8.6,-8.6", fill: "none", stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round" }, h);
      el("path", { d: "M-1,-4.6 C-2.6,-8.6 -6,-10 -8.6,-8.6", fill: "none", stroke: horn, "stroke-width": 1.4, "stroke-linecap": "round" }, h);
      el("path", { d: "M-3.4,-3.2 C-2,-5.6 1.8,-5.6 3.6,-3.6 C5.6,-1.4 8.4,2.6 9.2,5 C9.6,6.8 8,7.8 6.4,7.2 C3.4,6 -0.8,3 -3,0.4 C-3.8,-0.8 -4,-2 -3.4,-3.2 Z", fill: col, ...I(1.2) }, h);
      el("path", { d: "M6,7 C5.6,9.4 6.2,11.2 7.2,12.2 C7.6,10.6 7.8,8.8 7.6,7.2 Z", fill: shadeC(col, 0.8), ...I(0.6) }, h); // the beard (an animal's)
      F.ears.push(el("path", { d: "M-1.4,-2.2 C-5.2,-2.6 -7.8,-0.6 -7.6,0.8 C-6,1.4 -3.6,0.6 -1.2,-0.6 Z", fill: col, ...I(0.9) }, h));
      el("circle", { cx: 8.3, cy: 5.5, r: 0.55, fill: INK }, h);
      F.eye = eye(); F.eye.e.setAttribute("transform", "translate(1.4,-2.2) scale(0.9)");
    }
    function pigHead(F, h, col, eye) {
      const dk = shadeC(col, 0.82);
      el("path", { d: "M-4,-3.6 C-1.6,-6.6 4,-6 6.6,-2.8 C7.6,-1.4 7.8,1.4 6.8,2.8 C4.4,5.4 -1.6,5 -3.8,2.6 C-5.2,0.8 -5.4,-1.8 -4,-3.6 Z", fill: col, ...I(1.2) }, h);
      el("path", { d: ell(7.4, 0, 1.7, 2.7), fill: dk, ...I(0.9) }, h);
      el("path", { d: ell(7.7, -0.9, 0.35, 0.55) + " " + ell(7.7, 0.9, 0.35, 0.55), fill: INK, stroke: "none" }, h);
      el("path", { d: "M3.6,3 C4.8,3.6 6,3.4 6.6,2.6", fill: "none", stroke: INK, "stroke-width": 0.5, "stroke-linecap": "round" }, h);
      F.ears.push(el("path", { d: "M-1.6,-4.6 C0.4,-8.2 4,-8.2 4.8,-5.4 C3.4,-4.4 1,-3.8 -1,-3.4 Z", fill: dk, ...I(0.9) }, h));
      F.eye = eye(); F.eye.e.setAttribute("transform", "translate(2.2,-1.8) scale(0.75)");
    }
    // ---- tails (F.tail = an ink stroke, F.tailTip; a filled tail goes in its own path behind)
    const filledTail = (F) => { if (!F._tail41) { F._tail41 = el("path", { fill: F.spec.color || F.sp.body, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, null); F.g.insertBefore(F._tail41, F.tail); } return F._tail41; };
    function catTail(F, tb, tsw, t) {
      const sw = 2.2 * Math.sin(t * 1.4 + (hash(F.id) % 5)) + tsw * 4, T = filledTail(F);
      const m = add(tb, [-5, -3 - tsw * 3]), e = add(tb, [-6.5 - sw * 0.5, -11 - tsw * 3]), tip = add(e, [2.2 + sw * 0.3, -1.6]);
      for (const p of [m, e, tip]) p[1] = Math.min(p[1], -1); // never through the floor (sitting)
      T.setAttribute("d", `M${P(add(tb, [0.4, -0.8]))} Q${P(add(m, [0.9, -0.9]))} ${P(add(e, [0.9, 0]))} Q${P(add(tip, [0.4, -0.3]))} ${P(tip)} Q${P(add(e, [-0.6, -1.2]))} ${P(add(e, [-0.9, 0]))} Q${P(add(m, [-0.9, 0.9]))} ${P(add(tb, [-0.4, 0.8]))} Z`);
      F.tail.setAttribute("d", ""); F.tailTip.setAttribute("d", "");
    }
    function wolfTail(F, tb, tsw, t) {
      const sw = 1.4 * Math.sin(t * 1.8 + (hash(F.id) % 5)) + tsw * 5, T = filledTail(F), bushy = F.spec.species === "wolf" ? 1 : 0.55;
      const a = add(tb, [0.4, -0.4]), m = add(tb, [-5 - sw * 0.3, 5 - tsw * 5]), e = add(tb, [-6 - sw, 13 - tsw * 11]);
      if (e[1] > -1.6) { e[0] -= (e[1] + 1.6) * 0.8; e[1] = -1.6; } if (m[1] > -2) m[1] = -2; // sitting: the brush lies along the floor
      T.setAttribute("d", `M${P(a)} C${P(add(m, [2.6 * bushy, -3]))} ${P(add(e, [2.8 * bushy, -2]))} ${P(add(e, [0.8, 1.4]))} C${P(add(e, [-2.2 * bushy, 0.4]))} ${P(add(m, [-3 * bushy, 1.6]))} ${P(add(a, [-1.8, 1.2]))} Z`);
      F.tail.setAttribute("d", ""); F.tailTip.setAttribute("d", "");
    }
    function goatTail(F, tb, tsw, t) {
      const fl = 0.6 * Math.sin(t * 7 + (hash(F.id) % 5)) * (Math.sin(t * 0.9 + (hash(F.id) % 3)) > 0.6 ? 1 : 0.15);
      F.tail.setAttribute("stroke-width", 2.4); F.tail.setAttribute("d", `M${P(add(tb, [0.6, 0.4]))} L${P(add(tb, [-1.6 - fl, -4.4 - tsw * 1.6]))}`); F.tailTip.setAttribute("d", "");
    }
    function pigTail(F, tb, tsw, t) {
      const w = 0.4 * Math.sin(t * 2.2 + (hash(F.id) % 5));
      F.tail.setAttribute("stroke-width", 0.9); F.tail.setAttribute("d", `M${P(tb)} C${P(add(tb, [-2.4, -1.6 + w]))} ${P(add(tb, [-4, 1.2]))} ${P(add(tb, [-2.6, 1.6]))} C${P(add(tb, [-1.4, 2]))} ${P(add(tb, [-1.6, 0]))} ${P(add(tb, [-2.8, 0.2 + w]))}`); F.tailTip.setAttribute("d", "");
    }
    // ---- head-on / from behind (fbHead: { E, F, col, body, eye, ink, hF, hB }) — same frame as 98_animals39 fbHeads
    const sym = (d, hx, a) => [1, -1].forEach((sx) => el("path", { d, ...a, transform: `scale(${sx},1)` }, hx));
    function catFB(o) {
      const { E, col, eye, ink, hF, hB } = o;
      for (const hx of [hF, hB]) sym("M-1.4,-2.8 L-3.6,-7.4 L-3.8,-1.6 Z", hx, { fill: col, ...ink });
      el("path", { d: ell(0, 0, 4, 3.6), fill: col, ...ink }, hF);
      el("path", { d: ell(0, 1.8, 2, 1.3), fill: shadeC(col, 1.25), stroke: INK, "stroke-width": 0.5 }, hF);
      el("path", { d: "M-0.6,1 L0.6,1 L0,1.7 Z", fill: "#d77a7a", stroke: "none" }, hF);
      E.mouthF = el("path", { d: "M-1.2,2.6 C-0.4,3.6 0.4,3.6 1.2,2.6", fill: "#5a2424", stroke: INK, "stroke-width": 0.4, opacity: 0 }, hF);
      eye(-1.7, -0.6); eye(1.7, -0.6);
      el("path", { d: ell(0, 0, 4, 3.6), fill: col, ...ink }, hB);
    }
    function goatFB(o) {
      const { F, col, eye, ink, hF, hB } = o, horn = F.spec.horn || "#b9ab8a";
      for (const hx of [hF, hB]) { sym("M-1.6,-3.6 C-2.6,-7 -4.2,-8.6 -5.4,-8.4", hx, { fill: "none", stroke: INK, "stroke-width": 2.2, "stroke-linecap": "round" }); sym("M-1.6,-3.6 C-2.6,-7 -4.2,-8.6 -5.4,-8.4", hx, { fill: "none", stroke: horn, "stroke-width": 1.1, "stroke-linecap": "round" }); sym("M-2.6,-1.4 C-6,-1.8 -7.4,0 -7,1.2 C-5.6,1.4 -3.8,0.6 -2.4,0 Z", hx, { fill: col, ...ink }); }
      el("path", { d: "M-3,-2 C-3,-5 3,-5 3,-2 L2.2,7 C1.8,9 -1.8,9 -2.2,7 Z", fill: col, ...ink }, hF);
      el("path", { d: "M-1,8.4 C-0.8,11.4 0.8,11.4 1,8.4 Z", fill: shadeC(col, 0.8), stroke: INK, "stroke-width": 0.5 }, hF);
      eye(-2, 0.4); eye(2, 0.4);
      el("path", { d: "M-3,-2 C-3,-5 3,-5 3,-2 L2.4,4 C1,5 -1,5 -2.4,4 Z", fill: col, ...ink }, hB);
    }
    function pigFB(o) {
      const { col, eye, ink, hF, hB } = o, dk = shadeC(col, 0.82);
      for (const hx of [hF, hB]) sym("M-2.6,-3.4 C-6,-4.6 -7,-1.6 -5.8,0.2 C-4.6,-0.6 -3.4,-1.6 -2.4,-2 Z", hx, { fill: dk, ...ink });
      el("path", { d: ell(0, 0, 5, 4.6), fill: col, ...ink }, hF);
      el("path", { d: ell(0, 2, 2.4, 1.9), fill: dk, stroke: INK, "stroke-width": 0.8 }, hF);
      el("path", { d: ell(-0.9, 2, 0.4, 0.6) + " " + ell(0.9, 2, 0.4, 0.6), fill: INK, stroke: "none" }, hF);
      eye(-2.4, -1.4); eye(2.4, -1.4);
      el("path", { d: ell(0, 0, 5, 4.6), fill: col, ...ink }, hB);
    }
    const ADD = {
      cat: { legU: 5.6, legL: 6, bl: 19, bh: 8.4, lw: 1.6, body: "#d98b3a", head: "#d98b3a", neckLen: 4.2, neckW: 4.4, stride: 22, waist: -1.2, lieStretch: true, cat: true,
        head2: catHead, tail2: catTail, mouthPt: [5.2, 2.2], fbHead: catFB, fbKind: "cat", fbTail: "dog", fbWide: 0.5, fbScale: 0.85 },
      goat: { legU: 11, legL: 11.5, bl: 32, bh: 15, lw: 2.2, body: "#ebe6d8", head: "#ebe6d8", neckLen: 9, neckW: 6.4, stride: 36, waist: -0.8, goat: true,
        head2: goatHead, tail2: goatTail, mouthPt: [8.8, 6.8], fbHead: goatFB, fbKind: "goat", fbTail: "dog", fbWide: 0.5, fbScale: 1.15 },
      pig: { legU: 6.6, legL: 6, bl: 36, bh: 19, lw: 2.6, body: "#efb6a6", head: "#efb6a6", neckLen: 4, neckW: 11, stride: 26, waist: 2.2, pig: true,
        head2: pigHead, tail2: pigTail, mouthPt: [7.4, 2.8], fbHead: pigFB, fbKind: "pig", fbTail: "dog", fbWide: 0.6, fbScale: 1.3 },
      wolf: { legU: 10.4, legL: 11, bl: 31, bh: 12.4, lw: 2.3, body: "#8a8783", head: "#8a8783", neckLen: 8.4, neckW: 6.4, stride: 42, waist: -2, wolf: true, lieStretch: true,
        head2: wolfHead, tail2: wolfTail, mouthPt: [11, 2.2], fbKind: "dog", fbScale: 1.1 },
      feral_dog: { legU: 9.6, legL: 10.4, bl: 28, bh: 10.6, lw: 2.1, body: "#8b6a48", head: "#8b6a48", neckLen: 7.6, neckW: 5.6, stride: 38, waist: -2.4, wolf: true, lieStretch: true,
        head2: wolfHead, tail2: wolfTail, mouthPt: [11, 2.2], fbKind: "dog", fbScale: 1 },
      chicken: { bird: true, legU: 3.6, legL: 4.6, bl: 13, bh: 10.5, lw: 1.2, body: "#f4f1e8", headFill: "#f4f1e8", train: "#ece7da", wing: "#e4dfd0", wingFar: "#d4cdbb", neckLen: 5.2, neckW: 4.8,
        trainLen: 7.5, trainW: 0.9, stride: 6, crest: false, spots: false, facePatch: false, tailAng: -44, chicken: true,
        beak2: (F, h) => { el("path", { d: "M-1.8,-2.4 C-2.2,-4.4 -0.8,-5 -0.3,-3.6 C0.1,-5.2 1.5,-5.2 1.5,-3.4 C2.2,-4.6 3.3,-4 2.7,-2.2 Z", fill: "#d23a2a", stroke: INK, "stroke-width": 0.45, "stroke-linejoin": "round" }, h); el("path", { d: "M2.8,1.2 C2.9,3.2 4.4,3.4 4.4,1.5 Z", fill: "#d23a2a", stroke: INK, "stroke-width": 0.4 }, h); } },
    };
    for (const [k, v] of Object.entries(ADD)) { taken(SPECIES, k, "species"); SPECIES[k] = v; }
    // ---- poses
    for (const [k, f] of Object.entries({
      // curled up in someone's arms (the stage sets it while carried): legs folded under, head up, tail tucked — the belly is the root
      held: () => ({ legs: [{ a: 96, k: 150 }, { a: 90, k: 150 }, { a: 84, k: 160 }, { a: 76, k: 160 }], neck: 26, lie: true, tail: -0.3 }),
      // a cat's hiss: legs straight and drawn in (the back up), head low, ears flat, jaws open, tail up
      hiss: () => ({ legs: [{ a: -10, k: 0 }, { a: -14, k: 0 }, { a: 12, k: 0 }, { a: 16, k: 0 }], neck: 4, tilt: -2, tail: 0.9, mouth: 0.8, earsBack: true }),
      // sitting, the muzzle up at the sky, jaws open (a wolf / dog howling)
      howl: () => ({ legs: [{ a: 0, k: 0 }, { a: 0, k: 0 }, { a: 0, k: 0 }, { a: 0, k: 0 }], neck: 80, tilt: -26, sit: true, mouth: 0.55, tail: -0.2 }),
      // a goat driving in head-first: low on bent hind legs, head down, horns forward
      butt: () => ({ legs: [{ a: 30, k: 30 }, { a: 22, k: 24 }, { a: -34, k: -20 }, { a: -40, k: -26 }], neck: -26, tilt: 8, tail: 0.6 }),
      // a dog straining at its lead: leaning into the collar, forelegs reaching, hind legs pushing
      strain: () => ({ legs: [{ a: 30, k: 14 }, { a: 22, k: 8 }, { a: -30, k: -18 }, { a: -36, k: -24 }], neck: 16, tilt: 6, tail: 0.3, mouth: 0.3 }),
    })) { taken(APOSE, k, "animal pose"); APOSE[k] = f; }
    // ---- life, three-quarter view, gait (called from drawAnimal / fbDraw)
    const DOGS = new Set(["collie", "terrier", "spaniel", "labrador", "wolf", "feral_dog"]), SWISH = new Set(["horse", "cow", "bullock", "calf", "goat", "deer_hind", "pig"]);
    const win = (t, P, len, off) => { const w = (((t + off) % P) + P) % P; return w < len ? Math.sin(Math.PI * w / len) : 0; };
    const pivotOf = (e) => { const m = /M\s*(-?[\d.]+)[ ,](-?[\d.]+)/.exec(e.getAttribute("d") || ""); return m ? [+m[1], +m[2]] : [0, -3]; };
    H2_A41 = {
      pre(F, st, ap0) {
        const ap = { ...ap0 }, L = st.life41, t = st.t || 0, id = hash(F.id), sk = F.spec.species || "", sp = F.sp;
        if (!L || !L.calm || ap.dead || ap.lie || ap.sit && !L.alarm) return ap; // only a standing / sitting animal: never a head turned off a bite, a run, a carry
        const dog = DOGS.has(sk) || !!sp.terrier, base = ap.neck ?? 34, graze = base < -30;
        let neck = base;
        if (L.calm) { // the life of a standing animal: a glance up now and then (a grazing head comes up, chewing), a tail swish, a wag
          const gl = win(t, 5.2 + (id % 40) / 10, 1.7, (id % 17) * 0.37);
          neck = graze ? base + (82 * gl) : base + 9 * gl;
          if (SWISH.has(sk)) ap.tail = (ap.tail || 0) + 0.9 * win(t, 3.8 + (id % 30) / 10, 0.9, (id % 11) * 0.41) * Math.sin(t * 9);
          if (sk === "cat") ap.tail = (ap.tail || 0) + 0.35 * Math.sin(t * 1.1 + id % 7);
        }
        if (L.look && !graze) { // the head toward who is near: up / down to its head, over the shoulder when it is behind
          const [lx, ly] = L.look;
          if (lx < -12 && L.calm) ap.turn = true;
          else neck += clamp(Math.atan2(-ly, Math.max(8, Math.abs(lx))) / D2R * 0.5, -16, 22);
        }
        if (L.alarm) { neck = lerp(neck, Math.max(neck, 54), clamp01(L.alarm)); ap.tail = dog ? lerp(ap.tail || 0, -0.5, L.alarm) : SWISH.has(sk) ? lerp(ap.tail || 0, 0.6, L.alarm) : ap.tail; ap.earsBack = ap.earsBack || L.alarm > 0.5; }
        else if (L.friend && dog && L.calm) ap.tail = 0.45 + 0.55 * Math.sin(t * 14 + id % 5);
        ap.neck = clamp(neck, -72, 84);
        return ap;
      },
      post(F, st, ap, nb, hc) {
        F.nb41 = nb; F.hc41 = hc; // the neck line (state only): a lead's collar point
        if (st.life41 && F.ears && F.ears.length) {
          const t = st.t || 0, id = hash(F.id), back = ap.earsBack ? 28 : 0;
          F.ears.forEach((e, i) => {
            const fl = win(t, 3.1 + ((id >> (i + 2)) % 30) / 10, 0.28, (id % 13) * 0.23 + i * 1.7), deg = back - 24 * fl;
            if (!e._pv41) e._pv41 = pivotOf(e);
            e.setAttribute("transform", Math.abs(deg) > 0.05 ? `rotate(${n2(deg)} ${n2(e._pv41[0])} ${n2(e._pv41[1])})` : "");
          });
        }
        const q = st.q41, k = q ? clamp01(q.k ?? 1) : 0;
        if (k > 0.001) {
          const f = st.face === -1 ? -1 : 1, s = (st.s || 1) * (F.spec.height || 1), fr = q.dir !== "back", sk = (fr ? 1 : -1) * k * (q.skew ?? 20), kx = 1 - k * (1 - (q.kx ?? 0.7));
          F.g.setAttribute("transform", `translate(${n2(st.x)},${n2(st.y)}) scale(${n2(f * s * kx)},${n2(s)}) skewY(${n2(sk)})`);
          F.head.setAttribute("transform", `${F.head.getAttribute("transform")} scale(${n2(1 + (fr ? 0.14 : -0.12) * k)})`);
          const up = -F.sp.bh * 0.16 * k; for (const e of F.farLegs || []) e.setAttribute("transform", `translate(${n2(-1.5 * k)},${n2(up)})`);
          F._q41 = true; F.q41 = { kx, sk, fr };
        } else if (F._q41) { for (const e of F.farLegs || []) e.setAttribute("transform", ""); F._q41 = false; F.q41 = null; }
      },
      fbGait(F, E, st, ap, o) {
        const L = ap.legs || [{}, {}, {}, {}], lift = (l) => clamp01((Math.abs((l && l.k) || 0) - 4) / 80), t = o.t;
        const roll = clamp(((L[2].a || 0) - (L[3].a || 0)) * 0.14 + ((L[0].a || 0) - (L[1].a || 0)) * 0.06, -8, 8) * (o.front ? -1 : 1);
        const bob = -1.6 * Math.max(lift(L[0]), lift(L[1]), lift(L[2]), lift(L[3])) - 0.6 * Math.sin(t * 9);
        E.g.setAttribute("transform", `translate(0,${n2(bob)}) rotate(${n2(roll)} 0 ${n2(o.cy)})`);
        if (o.front || F.sp.fluffy || ap.lie) return;
        const { cy, ry, W } = o, dR = -ry * 0.16 * lift(L[2]), dL = -ry * 0.16 * lift(L[3]), q = (x, y) => `${n2(x)},${n2(y)}`;
        E.body.setAttribute("d", `M${q(0, cy - ry * 0.95)} C${q(W * 0.9, cy - ry * 1.1 + dR)} ${q(W * 1.15, cy + ry * 0.2 + dR)} ${q(W * 0.85, cy + ry * 0.85 + dR)} C${q(W * 0.5, cy + ry * 1.05 + dR)} ${q(W * 0.08, cy + ry * 0.7)} ${q(0, cy + ry * 0.3)} C${q(-W * 0.08, cy + ry * 0.7)} ${q(-W * 0.5, cy + ry * 1.05 + dL)} ${q(-W * 0.85, cy + ry * 0.85 + dL)} C${q(-W * 1.15, cy + ry * 0.2 + dL)} ${q(-W * 0.9, cy - ry * 1.1 + dL)} ${q(0, cy - ry * 0.95)} Z`);
      },
    };
  }
