  // ================================================================ RESTRAINTS PASS (2026-11-24), rig side. Guide: pipeline/h2/guide/restraints.md
  // No motion level: every item / pose / cycle here is new (prefix `rs_`), drawn only when the stage pass (stage 99u_restraints.js) adds
  // the body item `rs_bind` to a bound actor or a plan names a pose — every older shot is untouched.
  // BODY rs_bind (one per bound actor, added by the stage, never through cast.json `body`): reads F._rsNow, the state the stage's joint
  // hook stores every frame — { w: [tied0, tied1] (a wrist ring on that hand), by: rope | cuffs | zip | chain, hideW (both wrists out of
  // sight behind the body), ank: null | rope | chain (ankle shackles + the short chain between them), chair (rope turns round the torso
  // and thighs, to the chair back), gag, blind, hood } — and draws: cuffs = a steel band at each wrist + two short links (one cuff on,
  // the other hanging open while the second wrist is being taken), rope = two turns + a tail, zip = one black loop round both wrists,
  // chain = steel bands + a longer sagging chain; the gag / blindfold = a cloth band round the head (knot at the back), the hood = a plain
  // burlap sack over the head with a drawstring at the neck. Cartoon, plain, never cruel (owner rule: no torture / degrading framing).
  // POSES (facing right): rs_reach (an officer: both hands forward at the other's waist) · rs_wall (palms on a wall ahead, feet back) ·
  // rs_car (bent over a car bonnet, hands on it) · rs_kneel_lock (down on one knee, both hands low: a chain at an ankle / floor ring) ·
  // rs_hammer_wind / rs_hammer (front-tied: the joined fists raised over the head / brought down — the bound two-hand blow) ·
  // rs_headbutt (the head driven forward; wind = headbutt_load) · rs_strain (pulling away against a chain) · rs_through_a / _b / _c
  // (cuffed hands brought from behind to the front: crouch, sit with the knees drawn up, the legs through).
  // CYCLES: rs_shackle (short quick shuffling steps — the gait of chained ankles), rs_strain (leaning on a taut chain, the feet scrabbling),
  // rs_rock (seated, rocking the chair side to side: a chair-tied struggle).
  {
    const RS = { rope: "#b9a27a", steel: "#aeb6bd", zip: "#f1f1ec", cloth: "#ece6d6", blind: "#2d2d34", sack: "#9a8458", sackD: "#6c5a36" };
    POSE.rs_reach = () => ({ lean: 10, ht: 12, legs: [{ a: 9, k: 4 }, { a: -8, k: 2 }], arms: [{ ik: [20, -55], elbow: "down" }, { ik: [22, -57], elbow: "down" }] });
    POSE.rs_wall = () => ({ lean: 15, ht: -4, legs: [{ a: -6, k: 2 }, { a: -15, k: 2 }], arms: [{ ik: [22, -86], elbow: "down" }, { ik: [23, -88], elbow: "down" }] });
    POSE.rs_car = () => ({ lean: 50, bob: 5, ht: 4, legs: [{ a: -8, k: 2 }, { a: -16, k: 3 }], arms: [{ ik: [30, -50], elbow: "down" }, { ik: [31, -52], elbow: "down" }] });
    POSE.rs_kneel_lock = () => ({ lean: 30, bob: 20, ht: 16, legs: [{ ik: [12, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }], arms: [{ ik: [24, -14], elbow: "down" }, { ik: [26, -12], elbow: "down" }] });
    POSE.rs_hammer_wind = () => ({ lean: -8, ht: -10, legs: [{ a: 10, k: 3 }, { a: -10, k: 2 }], arms: [{ ik: [3, -101], elbow: "fwd" }, { ik: [4, -102], elbow: "fwd" }] });
    POSE.rs_hammer = () => ({ lean: 20, ht: 14, legs: [{ a: 17, k: 7 }, { a: -12, k: 2 }], arms: [{ ik: [26, -78], elbow: "down" }, { ik: [27, -79], elbow: "down" }] });
    POSE.rs_headbutt = () => ({ lean: 27, ht: 18, legs: [{ a: 19, k: 9 }, { a: -14, k: 2 }], arms: [{ a: 4, e: 8 }, { a: -4, e: 10 }] });
    POSE.rs_strain = () => ({ lean: 26, ht: 6, legs: [{ a: 24, k: 12 }, { a: -20, k: 4 }], arms: [{ a: -10, e: 6 }, { a: -14, e: 8 }] });
    POSE.rs_through_a = () => ({ lean: 34, bob: 26, ht: 12, legs: [{ ik: [12, 0], bend: "up" }, { ik: [-4, 0], bend: "up" }], arms: [{ ik: [-6, -22], elbow: "back" }, { ik: [-5, -21], elbow: "back" }] });
    POSE.rs_through_b = () => ({ lean: 6, bob: 40, ht: 14, legs: [{ ik: [14, -12], bend: "up" }, { ik: [20, -2], bend: "up" }], arms: [{ ik: [10, -14], elbow: "down" }, { ik: [11, -13], elbow: "down" }] });
    POSE.rs_through_c = () => ({ lean: 10, bob: 40, ht: 10, legs: [{ ik: [20, -2], bend: "up" }, { ik: [14, -12], bend: "up" }], arms: [{ ik: [16, -18], elbow: "down" }, { ik: [17, -17], elbow: "down" }] });
    // kneeling at a man lying face down, both hands at his wrists (the E039 tie_kneel / tie_kneel2 shapes, own names: the E039 foley keys
    // its rope sound on those)
    POSE.rs_kneel_tie = () => (POSE.tie_kneel ? POSE.tie_kneel() : POSE.rs_kneel_lock());
    POSE.rs_kneel_tie2 = () => (POSE.tie_kneel2 ? POSE.tie_kneel2() : POSE.rs_kneel_lock());
    CYCLE.rs_shackle = (ph) => CYCLE.walk(ph, { swing: 7, knee: 12, arm: 6, lean: 6 });
    CYCLE.rs_strain = (ph) => { const th = ph * 2 * Math.PI; return { lean: 24 + 4 * Math.sin(th), ht: 6, bob: 1.5 * Math.abs(Math.sin(th)), legs: [{ a: 22 + 10 * Math.sin(th), k: 10 + 8 * Math.max(0, Math.sin(th)) }, { a: -18 + 8 * Math.sin(th + Math.PI), k: 4 + 6 * Math.max(0, Math.sin(th + Math.PI)) }], arms: [{ a: -10, e: 6 }, { a: -14, e: 8 }] }; };
    CYCLE.rs_rock = (ph) => { const p = POSE.sit_chair ? POSE.sit_chair() : { bob: 22, legs: [{ ik: [20, -1] }, { ik: [18, -1] }] }; const th = ph * 2 * Math.PI; return { ...p, lean: (p.lean || 0) + 7 * Math.sin(th), ht: (p.ht || 0) + 6 * Math.sin(th + 0.6), rot: 3.5 * Math.sin(th), pivot: [0, -24] }; };

    const ln = (g, w, c) => el("path", { fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    const unit = (a, b) => { const d = sub(b, a), L = Math.hypot(d[0], d[1]) || 1; return [d[0] / L, d[1] / L]; };
    const seg2 = (p, u, a, b) => `M${P(add(p, mul(u, a)))} L${P(add(p, mul(u, b)))}`;
    const chordBand = (y0, y1, r) => { const x0 = Math.sqrt(Math.max(0, r * r - y0 * y0)), x1 = Math.sqrt(Math.max(0, r * r - y1 * y1)); return `M${n2(-x0)},${y0} L${n2(x0)},${y0} L${n2(x1)},${y1} L${n2(-x1)},${y1} Z`; };
    BODY.rs_bind = {
      over: true,
      make: (F, a, g) => {
        const o = { g };
        o.ch = { ink: ln(g, 3.2, INK), col: ln(g, 1.7, RS.rope) };
        o.an = { ink: ln(g, 3.4, INK), col: ln(g, 2.1, RS.steel), chI: ln(g, 1.6, INK), ch: ln(g, 0.9, RS.steel) };
        o.wr = { ink: ln(g, 3.4, INK), col: ln(g, 2.1, RS.steel), lkI: ln(g, 1.7, INK), lk: ln(g, 0.95, RS.steel), tail: ln(g, 0.75, RS.rope), tailI: null };
        o.wr.tailI = ln(g, 1.4, INK); g.insertBefore(o.wr.tailI, o.wr.tail);
        // head items in the head group: gag / blindfold over the hair, under any headwear; the hood over everything
        o.hg = el("g", {}, null);
        if (!F.head) { // listed in a cast `body` (not the way it is meant to be used): no head group yet — head items stay off
          o.gag = o.blind = o.knot = o.sack = o.sackL = el("path", {}, o.hg); return o;
        }
        const ref = [(F.wearBand || [])[0], (F.wear || [])[0]].find((x) => x && x.parentNode === F.head) || null;
        if (ref) F.head.insertBefore(o.hg, ref); else F.head.appendChild(o.hg);
        o.gag = el("path", { fill: RS.cloth, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, o.hg);
        o.blind = el("path", { fill: RS.blind, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, o.hg);
        o.knot = el("path", { fill: RS.cloth, stroke: INK, "stroke-width": 0.75, "stroke-linejoin": "round" }, o.hg);
        o.hood = el("g", {}, F.head);
        o.sack = el("path", { fill: RS.sack, stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, o.hood);
        o.sackL = el("path", { fill: "none", stroke: RS.sackD, "stroke-width": 0.7, "stroke-linecap": "round" }, o.hood);
        return o;
      },
      draw: (o, J, a, st, F) => {
        const R = F._rsNow, view = J.view || "side", side = view === "side";
        const off = (...els) => els.forEach((e) => e && e.setAttribute("d", ""));
        if (!R) { off(o.ch.ink, o.ch.col, o.an.ink, o.an.col, o.an.chI, o.an.ch, o.wr.ink, o.wr.col, o.wr.lkI, o.wr.lk, o.wr.tail, o.wr.tailI, o.gag, o.blind, o.knot, o.sack, o.sackL); return; }
        // ---- wrists
        const w = R.w || [false, false], wp = [0, 1].map((i) => { const u = unit(J.elbow[i], J.hand[i]); return { p: add(J.hand[i], mul(u, -1.7)), u }; });
        let dI = "", dC = "", dL = "", dT = "";
        const by = R.by || "rope", col = by === "rope" ? RS.rope : by === "zip" ? RS.zip : RS.steel;
        if (!R.hideW && (w[0] || w[1])) {
          for (const i of [0, 1]) {
            if (!w[i]) continue;
            const { p, u } = wp[i];
            if (by === "rope") { dI += seg2(p, u, -1.7, -0.5) + seg2(p, u, 0.3, 1.5); dC += seg2(p, u, -1.6, -0.6) + seg2(p, u, 0.4, 1.4); }
            else if (by === "zip") { dI += seg2(p, u, -1.0, 0.9); dC += seg2(p, u, -0.9, 0.8); }
            else { dI += seg2(p, u, -0.9, 1.0); dC += seg2(p, u, -0.8, 0.9); }
          }
          const a0 = wp[0].p, a1 = wp[1].p, m = lerpP(a0, a1, 0.5);
          if (w[0] && w[1]) {
            if (by === "cuffs") dL = `M${P(a0)} L${P(add(m, [0, 1.1]))} L${P(a1)}`;
            else if (by === "chain") { const d = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]); dL = `M${P(a0)} Q${P(add(m, [0, 3 + Math.max(0, 6 - d)]))} ${P(a1)}`; }
            else if (by === "zip") { dI += ` M${P(a0)} L${P(a1)}`; dC += ` M${P(a0)} L${P(a1)}`; dL = `M${P(add(m, [0.4, 0.6]))} L${P(add(m, [1.8, 2.6]))}`; } // the tie's tail
            if (by === "rope") { dT = `M${P(m)} C${P(add(m, [0.6, 2.4]))} ${P(add(m, [-0.4, 4]))} ${P(add(m, [0.4, 5.8]))}`; dI += ` M${P(a0)} L${P(a1)}`; dC += ` M${P(a0)} L${P(a1)}`; }
          } else if (by === "cuffs" || by === "chain") { // one wrist taken: the open cuff hangs from it on its short links
            const k = w[0] ? 0 : 1, p = wp[k].p, h = add(p, [0.6, 4.2]);
            dL = `M${P(p)} L${P(add(p, [0.3, 2.2]))} L${P(h)}`; dI += ` M${P(add(h, [-1, 0.4]))} L${P(add(h, [1, 0.9]))}`; dC += ` M${P(add(h, [-0.9, 0.4]))} L${P(add(h, [0.9, 0.9]))}`;
          }
        }
        o.wr.ink.setAttribute("d", dI); o.wr.col.setAttribute("d", dC); o.wr.col.setAttribute("stroke", col);
        o.wr.ink.setAttribute("stroke-width", by === "zip" ? 2.9 : 3.4); o.wr.col.setAttribute("stroke-width", by === "zip" ? 1.5 : 2.1);
        o.wr.lk.setAttribute("stroke", by === "zip" ? RS.zip : RS.steel);
        o.wr.lkI.setAttribute("d", dL); o.wr.lk.setAttribute("d", dL);
        o.wr.tailI.setAttribute("d", dT); o.wr.tail.setAttribute("d", dT);
        // ---- ankles
        if (R.ank) {
          const fp = [0, 1].map((i) => lerpP(J.foot[i], J.knee[i], 0.14)), u = [0, 1].map((i) => unit(J.knee[i], J.foot[i]));
          const c2 = R.ank === "rope" ? RS.rope : RS.steel;
          let a1 = "", c1 = "";
          for (const i of [0, 1]) { a1 += seg2(fp[i], u[i], -1, 1); c1 += seg2(fp[i], u[i], -0.9, 0.9); }
          o.an.ink.setAttribute("d", a1); o.an.col.setAttribute("d", c1); o.an.col.setAttribute("stroke", c2);
          const m = lerpP(fp[0], fp[1], 0.5), d = Math.hypot(fp[1][0] - fp[0][0], fp[1][1] - fp[0][1]), sag = Math.max(0.6, 4.5 - d * 0.35);
          const cd = R.ank === "rope" ? `M${P(fp[0])} L${P(fp[1])}` : `M${P(fp[0])} Q${P(add(m, [0, sag]))} ${P(fp[1])}`;
          o.an.chI.setAttribute("d", cd); o.an.ch.setAttribute("d", cd); o.an.ch.setAttribute("stroke", c2);
        } else off(o.an.ink, o.an.col, o.an.chI, o.an.ch);
        // ---- chair: two turns round the torso and one over the thighs, back to the chair back
        if (R.chair) {
          let d = "";
          if (side) {
            const up = unit(J.hip, J.neck), fw = [-up[1], up[0]];
            for (const uu of [0.32, 0.62]) { const p = lerpP(J.hip, J.neck, uu); d += seg2(p, fw, -10, 3.4); }
            const th = unit(J.hip, J.knee[0]), nn = [-th[1], th[0]], q = lerpP(J.hip, J.knee[0], 0.55); d += seg2(q, nn, -3.2, 3.2);
          } else {
            for (const uu of [0.32, 0.62]) { const p = lerpP(J.hip, J.neck, uu); d += ` M${P(add(p, [-7.5, 0]))} L${P(add(p, [7.5, 0.6]))}`; }
            const q = lerpP(J.hip, lerpP(J.knee[0], J.knee[1], 0.5), 0.55); d += ` M${P(add(q, [-8, 0]))} L${P(add(q, [8, 0.5]))}`;
          }
          o.ch.ink.setAttribute("d", d); o.ch.col.setAttribute("d", d);
        } else off(o.ch.ink, o.ch.col);
        // ---- head: gag / blindfold (bands round the head, knot at the back), hood
        const r = 10.6;
        o.gag.setAttribute("d", R.gag && !R.hood ? chordBand(3.6, 7.2, r) : "");
        o.blind.setAttribute("d", R.blind && !R.hood ? chordBand(-3, 1.9, r) : "");
        const kn = (y) => (side ? `M${n2(-r + 0.6)},${n2(y - 1)} L${n2(-r - 3.4)},${n2(y + 2.6)} L${n2(-r - 2)},${n2(y + 3.4)} Z M${n2(-r + 0.6)},${n2(y)} L${n2(-r - 3.8)},${n2(y - 0.6)} L${n2(-r - 3.4)},${n2(y + 0.8)} Z` : view === "back" ? `M-0.6,${n2(y)} L-2.6,${n2(y + 4)} L-1,${n2(y + 4.2)} Z M0.6,${n2(y)} L2.6,${n2(y + 4)} L1,${n2(y + 4.2)} Z` : "");
        o.knot.setAttribute("d", R.hood ? "" : (R.gag ? kn(5.4) : "") + (R.blind ? " " + kn(-0.6) : ""));
        if (R.hood) {
          o.sack.setAttribute("d", `M-11.4,1 C-12,-8 -6,-12.6 0,-12.4 C6.4,-12.6 12.2,-8 11.6,1.4 C11.2,6.6 7.6,9.6 4.4,10.6 L5.2,13.4 L-5,13.4 L-4.2,10.6 C-7.8,9.4 -11,6.2 -11.4,1 Z`);
          o.sackL.setAttribute("d", "M-4.6,11.2 L4.8,11.2 M-3,13.4 L-3.6,15.6 M2.6,13.4 L3.4,15.4 M-6,-6 C-3,-7.6 1,-7.8 5,-6.4");
        } else off(o.sack, o.sackL);
      },
    };
    window.H2.RST = { RS };
  }
