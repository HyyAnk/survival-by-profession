  // ================================================================ INJURY PASS — motion 47 (2026-11-24), rig side. Guide: pipeline/h2/guide/injuries.md
  // One body item `inj47` draws every injury dressing in one look (white cloth, ink edge, two wrap lines — cartoon, no blood, no
  // wound ever drawn): kind wrap (shin / forearm / upper arm), splint (wrap + two sticks along the bone), tq (a dark strap high on
  // the thigh / upper arm + its windlass stick), mitt (a wrapped hand), patch (a short strip: stitches, a healing graze), ribs (a
  // wide band round the chest, BEHIND the body line so the spine and arms read over it), head (a band round the brow, drawn in the
  // head group over the hair, under any headwear), sling (Danny's arm_sling look; the stage pins the arm). The stage adds the items
  // (it never goes through cast.json `body`), with shot-time windows `on` read here from F._t47 (the actor clock the stage stores
  // per frame) — so a dressing appears the moment its treatment step ends. Index convention (guide): 0 = left / support side,
  // 1 = right / the prop hand — leg_l = leg 0, arm_r = arm 1.
  // Poses: kneel_hurt47 (down on one knee, bent over the hurt), sit_treat47 (sitting on the floor, the hurt leg out straight, bent
  // over it), treat47_stand (standing, both forearms forward at the chest), clutch_head47, clutch_shoulder47, pill47 (hand 0 at the
  // mouth). Expression wince47 (eyes screwed up, no tear). Nothing here draws unless the stage adds it: older shots are untouched.
  {
    const W47 = "#f2efe6", TQ47 = "#8f5426", STK47 = "#8a6236", STKL47 = "#dcc79c";
    EXPR.wince47 = { eyes: "squint", noBlink: true };
    POSE.kneel_hurt47 = () => ({ lean: 28, bob: 20, ht: 10, legs: [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }], arms: [{ ik: [12, -30], elbow: "down" }, { ik: [8, -36], elbow: "down" }] });
    POSE.sit_treat47 = () => ({ lean: 26, bob: 41, ht: 4, legs: [{ ik: [40, -1] }, { ik: [26, -1], bend: "up" }], arms: [{ ik: [26, -24], elbow: "down" }, { ik: [30, -22], elbow: "down" }] });
    POSE.treat47_stand = () => ({ lean: 10, ht: 10, legs: [{ a: 6, k: 3 }, { a: -6, k: 2 }], arms: [{ ik: [13, -60], elbow: "down" }, { ik: [15, -58], elbow: "down" }] });
    POSE.clutch_head47 = () => ({ lean: 14, ht: 16, legs: [{ a: 5, k: 6 }, { a: -8, k: 3 }], arms: [{ a: 10, e: 18 }, { ik: [7, -86], elbow: "down" }] });
    POSE.clutch_shoulder47 = () => ({ lean: 12, ht: 10, legs: [{ a: 5, k: 5 }, { a: -7, k: 2 }], arms: [{ a: 4, e: 6 }, { ik: [3, -70], elbow: "down" }] });
    POSE.pill47 = () => ({ lean: -2, ht: -10, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ ik: [8, -80], elbow: "down" }, { a: -6, e: 10 }] });

    // the bone an item sits on: [A, B, u0, u1] in figure units
    const bone47 = (J, part, i) => {
      if (part === "shin") return [J.knee[i], J.foot[i], 0.18, 0.7];
      if (part === "thigh") return [J.hip, J.knee[i], 0.42, 0.6];
      if (part === "fore") return [J.elbow[i], J.hand[i], 0.16, 0.8];
      if (part === "upper") return [J.sh, J.elbow[i], 0.2, 0.82];
      if (part === "ribs") return [J.hip, J.neck, 0.32, 0.62];
      return null;
    };
    const partOf47 = (a) => {
      const k = a.kind, p = a.part;
      if (k === "tq") return p === "leg" ? "thigh" : "upper";
      if (k === "ribs" || p === "side") return "ribs";
      if (p === "leg") return "shin";
      if (p === "shoulder") return "upper";
      return "fore"; // arm, hand (patch / wrap on a hand injury sits on the wrist end)
    };
    const onAt47 = (a, F) => { const t = F && F._t47; if (t == null || !a.on) return true; return a.on.some((w) => t >= w[0] && t < w[1]); };
    const cuffD = (p1, p2, ext) => { const d = sub(p2, p1), L = Math.hypot(d[0], d[1]) || 1, u = [d[0] / L, d[1] / L]; return `M${P(add(p1, mul(u, -ext)))} L${P(add(p2, mul(u, ext)))}`; };
    BODY.inj47 = {
      over: true,
      make: (F, a, g) => {
        const o = { g, kind: a.kind };
        if (a.kind === "head") { // a band round the brow in the head group (rotates / turns with the head)
          o.hg = el("g", {}, null);
          // over the hair (a wrap goes round it), under any headwear (a hat / helmet sits on it)
          const ref = [(F.wearBand || [])[0], (F.wear || [])[0]].find((x) => x && x.parentNode === F.head) || null;
          if (ref) F.head.insertBefore(o.hg, ref); else F.head.appendChild(o.hg);
          o.band = el("path", { fill: W47, stroke: INK, "stroke-width": 0.95, "stroke-linejoin": "round" }, o.hg);
          o.knot = el("path", { fill: W47, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, o.hg);
          o.ln = el("path", { fill: "none", stroke: INK, "stroke-width": 0.5, "stroke-linecap": "round", opacity: 0.7 }, o.hg);
          return o;
        }
        if (a.kind === "sling") { o.sl = BODY.arm_sling.make(F, { type: "arm_sling", hand: a.idx }, g); return o; }
        if (a.kind === "mitt") { o.c = el("circle", { r: 2.7, fill: W47, stroke: INK, "stroke-width": 0.95 }, g); o.ln = el("path", { fill: "none", stroke: INK, "stroke-width": 0.5, opacity: 0.75 }, g); return o; }
        if (a.kind === "splint") { o.si = el("path", { fill: "none", stroke: INK, "stroke-width": 2.1, "stroke-linecap": "round" }, g); o.sc = el("path", { fill: "none", stroke: STK47, "stroke-width": 1.15, "stroke-linecap": "round" }, g); }
        o.ink = el("path", { fill: "none", stroke: INK, "stroke-linecap": "butt" }, g);
        o.col = el("path", { fill: "none", stroke: a.kind === "tq" ? TQ47 : a.color || W47, "stroke-linecap": "butt" }, g);
        o.ln = el("path", { fill: "none", stroke: INK, "stroke-width": 0.55, "stroke-linecap": "round", opacity: a.kind === "tq" ? 0 : 0.75 }, g);
        if (a.kind === "tq") { o.wi = el("path", { fill: "none", stroke: INK, "stroke-width": 2.1, "stroke-linecap": "round" }, g); o.wc = el("path", { fill: "none", stroke: STKL47, "stroke-width": 1.1, "stroke-linecap": "round" }, g); }
        return o;
      },
      draw: (o, J, a, st, F) => {
        const vis = onAt47(a, F) && !(a.hideLow && J.head && J.head.c[1] > -24);
        o.g.setAttribute("opacity", vis ? 1 : 0);
        if (o.hg) o.hg.setAttribute("opacity", vis ? 1 : 0);
        if (!vis) return;
        if (o.kind === "head") {
          const v = F.view || "side", r = 10.9, y0 = -7.6, y1 = -3.6, x0 = Math.sqrt(r * r - y0 * y0), x1 = Math.sqrt(r * r - y1 * y1);
          o.band.setAttribute("d", `M${n2(-x0)},${y0} L${n2(x0)},${y0} L${n2(x1)},${y1} L${n2(-x1)},${y1} Z`);
          o.ln.setAttribute("d", v === "back" ? "" : `M${n2(-x0 * 0.35)},${y0 + 0.3} L${n2(-x1 * 0.2)},${y1 - 0.3}`);
          o.knot.setAttribute("d", v === "side" ? `M${n2(-x1 + 0.4)},-5.8 L${n2(-x1 - 3.6)},-2.4 L${n2(-x1 - 2.2)},-1.4 Z M${n2(-x1 + 0.4)},-5.2 L${n2(-x1 - 4)},-5.6 L${n2(-x1 - 3.6)},-4.2 Z`
            : v === "back" ? "M-0.6,-5.6 L-2.8,-1.2 L-1.2,-1 Z M0.6,-5.6 L2.8,-1.2 L1.2,-1 Z" : "");
          return;
        }
        if (o.kind === "sling") { BODY.arm_sling.draw(o.sl, J, { type: "arm_sling", hand: a.idx }, st, F); return; }
        const i = a.idx || 0;
        if (o.kind === "mitt") {
          const h = J.hand[i], e = J.elbow[i], d = sub(h, e), L = Math.hypot(d[0], d[1]) || 1, u = [d[0] / L, d[1] / L], c = add(h, mul(u, 0.6)), nr = [-u[1], u[0]];
          o.c.setAttribute("cx", n2(c[0])); o.c.setAttribute("cy", n2(c[1]));
          o.ln.setAttribute("d", `M${P(add(add(c, mul(nr, -2.4)), mul(u, -0.9)))} L${P(add(add(c, mul(nr, 2.4)), mul(u, 0.9)))}`);
          return;
        }
        const B = bone47(J, partOf47(a), i); if (!B) return;
        let [p, q, u0, u1] = B;
        if (o.kind === "patch") { const m = (u0 + u1) / 2; u0 = m - 0.12; u1 = m + 0.12; }
        if (a.part === "hand" && o.kind !== "patch") { u0 = 0.6; u1 = 0.95; }
        const w = o.kind === "ribs" ? 3.5 : o.kind === "tq" ? 1.55 : o.kind === "patch" ? 1.25 : partOf47(a) === "shin" ? 1.95 : 1.7;
        const p1 = lerpP(p, q, u0), p2 = lerpP(p, q, u1), d = sub(p2, p1), L = Math.hypot(d[0], d[1]) || 1, dir = [d[0] / L, d[1] / L], nr = [-dir[1], dir[0]];
        o.ink.setAttribute("d", cuffD(p1, p2, 0.7)); o.ink.setAttribute("stroke-width", n2(2 * w + 1.5));
        o.col.setAttribute("d", cuffD(p1, p2, 0)); o.col.setAttribute("stroke-width", n2(2 * w));
        if (o.kind !== "tq") o.ln.setAttribute("d", (o.kind === "patch" ? [0.5] : [0.34, 0.7]).map((v) => { const c = lerpP(p1, p2, v); return `M${P(add(add(c, mul(nr, -w)), mul(dir, -0.8)))} L${P(add(add(c, mul(nr, w)), mul(dir, 0.8)))}`; }).join(" "));
        if (o.kind === "splint") {
          const s1 = lerpP(p, q, Math.max(0, u0 - 0.1)), s2 = lerpP(p, q, Math.min(1, u1 + 0.14)), off = w + 0.7;
          const d2 = [-1, 1].map((s) => cuffD(add(s1, mul(nr, s * off)), add(s2, mul(nr, s * off)), 0)).join(" ");
          o.si.setAttribute("d", d2); o.sc.setAttribute("d", d2);
        }
        if (o.kind === "tq") { const c = lerpP(p1, p2, 0.5), dd = `M${P(add(c, mul(nr, -(w + 2.6))))} L${P(add(c, mul(nr, w + 2.6)))}`; o.wi.setAttribute("d", dd); o.wc.setAttribute("d", dd); }
      },
    };
    BODY.inj47_ribs = BODY.inj47; // the same item drawn behind the body line (the stage inserts its group before F.body)
    window.H2.INJ47 = { bone: bone47, part: partOf47, W: W47 };
  }
