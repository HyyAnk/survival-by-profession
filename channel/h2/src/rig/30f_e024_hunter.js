  // ================================================================ H2-E024 (hunter, Wyke Castle, 2026-11-01)
  // THE ARCHERY KIT. Bows are props held in the BOW hand = hand / arm 0 (the front arm, toward the target); the string comes back
  // to the DRAW hand = hand 1. A bow draws itself in the figure frame (g.__place) from the pose's `bow` field (J.bow, blended
  // between poses): { aim: deg (+ = down, the arrow line), draw: 0..1 (1 = string at the draw hand), arrow: true (nocked on the
  // string), hand: deg (an arrow held in the draw hand at that angle — pulled from the quiver), block: 0..1 (held crossways in
  // both hands: the bow's axis runs from hand 0 to hand 1), cant: deg }. Props: compound_bow (the hero's: black riser, short
  // limbs, two cams, cables, a sight; `broken_string: true` = the Day-30 snap), longbow (Ansel's six-foot yew war bow, two-tone
  // stave), fishing_bow (a cheap recurve with a spool reel under the grip; `arrow: "fish"` = the heavy barbed arrow with its line
  // from the reel to the tip). `arrow: "hero"|"ansel"|"fish"` picks the nocked arrow (defaults: compound/fishing hero, longbow
  // ansel). Body: quiver (count, fletch, long), bow_slung. Arrows on the stage: stage.js OBJ arrow, step shoot, stuck arrows.
  // Guide: H2_SHOT_GUIDE "Engine pass (H2-E024 archery)".
  {
    const nrm = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    const rot90 = (v) => [v[1], -v[0]]; // arrow direction d → the bow's axis a ("up" when d points forward)
    const dirOf = (deg) => [Math.cos(deg * D2R), Math.sin(deg * D2R)];
    const angOf = (v) => Math.atan2(v[1], v[0]) / D2R;
    // ---- arrows: hero = black carbon shaft, orange vanes, a grey broadhead; ansel = a long pale wooden shaft, long white goose
    // feathers, a square iron bodkin; fish = a heavy white fibreglass shaft, no vanes, a barbed point (the line ties at the tip)
    const ARROW = {
      hero: { L: 33, shaft: "#1b1b1d", w: 0.95, fletch: "#ff6a13", fl: 5.2, fh: 1.75, head: "broad", headC: "#8e959b" },
      ansel: { L: 41, shaft: "#d8bf86", w: 1.15, fletch: "#f7f5ee", fl: 8.6, fh: 2.15, head: "bodkin", headC: "#4b4e52", outline: true },
      fish: { L: 35, shaft: "#f1efe6", w: 1.25, fletch: null, head: "barb", headC: "#c9ccd1", outline: true },
    };
    // an arrow from its nock N along d (units; k = scale): path strings + its tip
    function arrowD(N, d, sty, k) {
      const A = ARROW[sty] || ARROW.hero; k = k || 1;
      const a = rot90(d), at = (u, v) => [N[0] + (d[0] * u + a[0] * v) * k, N[1] + (d[1] * u + a[1] * v) * k];
      const L = A.L, hl = A.head === "barb" ? 3.6 : 3.2;
      const shaft = `M${P(at(0, 0))} L${P(at(L - hl * 0.6, 0))}`;
      let fl = "";
      if (A.fletch) {
        const f0 = 1.2, f1 = f0 + A.fl, h = A.fh;
        const vane = (s) => `M${P(at(f0, 0.25 * s))} L${P(at(f1, 0.25 * s))} L${P(at(f1 - 1, h * 0.55 * s))} C${P(at(f1 - A.fl * 0.4, h * s))} ${P(at(f0 + 0.6, h * 1.05 * s))} ${P(at(f0 - 0.2, h * 0.8 * s))} Z`;
        fl = vane(1) + " " + vane(-1);
      }
      const hd = A.head === "broad" ? `M${P(at(L - 3.2, 1))} L${P(at(L, 0))} L${P(at(L - 3.2, -1))} L${P(at(L - 2.5, 0))} Z`
        : A.head === "bodkin" ? `M${P(at(L - 3.6, 0.75))} L${P(at(L, 0))} L${P(at(L - 3.6, -0.75))} Z`
        : `M${P(at(L - 3.6, 0.5))} L${P(at(L, 0))} L${P(at(L - 3.6, -0.5))} Z M${P(at(L - 2.3, 0.45))} L${P(at(L - 3.8, 1.7))} L${P(at(L - 3.2, 0.5))} M${P(at(L - 2.3, -0.45))} L${P(at(L - 3.8, -1.7))} L${P(at(L - 3.2, -0.5))}`;
      const nock = `M${P(at(-0.7, 0.6))} L${P(at(0.3, 0))} L${P(at(-0.7, -0.6))}`;
      return { shaft, fl, hd, nock, tip: at(L, 0), A };
    }
    function arrowEls(g, sty) {
      const A = ARROW[sty] || ARROW.hero, o = { sty };
      o.ink = A.outline ? el("path", { fill: "none", stroke: INK, "stroke-width": A.w + 0.75, "stroke-linecap": "round" }, g) : null;
      o.shaft = el("path", { fill: "none", stroke: A.shaft, "stroke-width": A.w, "stroke-linecap": "round" }, g);
      o.fl = el("path", { fill: A.fletch || "none", stroke: INK, "stroke-width": 0.35, "stroke-linejoin": "round" }, g);
      o.hd = el("path", { fill: A.headC, stroke: INK, "stroke-width": 0.35, "stroke-linejoin": "round", "stroke-linecap": "round" }, g);
      o.nk = el("path", { fill: "none", stroke: sty === "ansel" ? "#efe8d4" : INK, "stroke-width": 0.6, "stroke-linecap": "round" }, g);
      return o;
    }
    function setArrow(o, N, d, k, show) {
      const els = [o.ink, o.shaft, o.fl, o.hd, o.nk];
      if (!show) { els.forEach((e) => e && e.setAttribute("d", "")); return null; }
      const D = arrowD(N, d, o.sty, k);
      if (o.ink) o.ink.setAttribute("d", D.shaft); o.shaft.setAttribute("d", D.shaft); o.fl.setAttribute("d", D.fl); o.hd.setAttribute("d", D.hd); o.nk.setAttribute("d", D.nock);
      return D;
    }
    // ---- bows (units: a person = 100; compound ≈ 0.8 m axle to axle, longbow ≈ 1.8 m, bowfishing recurve ≈ 1.1 m)
    const BOWS = {
      compound_bow: { kind: "compound", half: 21, riser: 11, bend0: 4, bendD: 3.2, color: "#1d1e21", string: "#e4dfcf", arrow: "hero" },
      longbow: { kind: "long", half: 50, bend0: 2.4, bendD: 12, color: "#dcb56e", belly: "#8a4f2a", string: "#efe6cc", arrow: "ansel" },
      fishing_bow: { kind: "recurve", half: 30, riser: 9, bend0: 2.2, bendD: 7.5, color: "#22382a", string: "#ece8dc", arrow: "hero", reel: true },
    };
    const MAXDRAW = 27;
    const restOff = (K) => K.bend0 + (K.kind === "compound" ? 1.7 : 0.4); // the string's rest line behind the grip
    // where the bow is now: grip G (hand 0), arrow direction d, axis a, nock N, pull 0..1, tips T1 (top) / T2
    function bowGeo(J, prop) {
      const K = BOWS[prop.type] || BOWS.compound_bow, B = J && J.bow;
      if (!J) { const d = [1, 0], a = rot90(d), G = [0, 0], N = add(G, mul(d, -restOff(K))); return { K, G, d, a, N, rest: N, pull: 0, T1: add(add(G, mul(a, K.half)), mul(d, -K.bend0)), T2: add(add(G, mul(a, -K.half)), mul(d, -K.bend0)), arrow: !!prop.nocked, hand: null, Hd: N }; }
      const G = J.hand[0], Hd = J.hand[1];
      let d;
      if (B && B.aim != null) d = dirOf(B.aim + (B.cant || 0));
      else { const fa = angOf(sub(G, J.elbow[0])); d = dirOf((fa - 90) * 0.35); } // carried: hangs about upright, swinging a little with the arm
      const draw = B ? clamp01(B.draw || 0) : 0, block = B ? clamp01(B.block || 0) : 0;
      if (draw > 0.001) d = nrm(lerpP(d, nrm(sub(G, Hd)), smooth(draw)));
      if (block > 0.001) { const ax = nrm(sub(Hd, G)); let db = [-ax[1], ax[0]]; if (db[0] < 0) db = [-db[0], -db[1]]; d = nrm(lerpP(d, db, smooth(block))); }
      const a = rot90(d), rest = add(G, mul(d, -restOff(K)));
      let N = rest, pull = 0;
      if (draw > 0.001 && !(prop.broken_string || prop.broken)) {
        let tgt = Hd; const v = sub(tgt, G), L0 = Math.hypot(v[0], v[1]), mx = MAXDRAW + restOff(K);
        if (L0 > mx) tgt = add(G, mul(v, mx / L0));
        N = lerpP(rest, tgt, smooth(draw));
        pull = clamp01((-((N[0] - G[0]) * d[0] + (N[1] - G[1]) * d[1]) - restOff(K)) / MAXDRAW);
      }
      const bend = K.bend0 + K.bendD * pull;
      return { K, G, d, a, N, rest, pull, T1: add(add(G, mul(a, K.half)), mul(d, -bend)), T2: add(add(G, mul(a, -K.half)), mul(d, -bend)), arrow: B ? !!B.arrow : !!prop.nocked, hand: B && B.hand != null ? B.hand : null, Hd };
    }
    function bowProp(type) {
      return (g, o) => {
        o = o || {};
        const K = BOWS[type], c = o.color || K.color;
        const ink = (w) => el("path", { fill: "none", stroke: INK, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
        const col = (cc, w) => el("path", { fill: "none", stroke: cc, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
        const E = { arrows: {} };
        E.line = K.reel ? el("path", { fill: "none", stroke: "#f4f2ea", "stroke-width": 0.4, opacity: 0.95 }, g) : null;
        E.string = el("path", { fill: "none", stroke: K.string, "stroke-width": 0.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
        E.halves = el("path", { fill: "none", stroke: K.string, "stroke-width": 0.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
        if (K.kind === "long") {
          E.stave = el("path", { fill: K.belly, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
          E.back = el("path", { fill: c, stroke: "none" }, g);
          E.wrap = el("path", { fill: "#3a2418", stroke: INK, "stroke-width": 0.45, "stroke-linejoin": "round" }, g);
          E.horn = el("path", { fill: "#efe6d0", stroke: INK, "stroke-width": 0.4 }, g);
        } else {
          if (K.kind === "compound") E.cable = el("path", { fill: "none", stroke: "#5e6267", "stroke-width": 0.45 }, g);
          E.limbI = ink(K.kind === "compound" ? 3.6 : 3.3); E.limbC = col(c, K.kind === "compound" ? 2.1 : 1.9);
          E.riserI = ink(4.6); E.riserC = col(c, 3.1);
          if (K.kind === "compound") {
            E.cams = [0, 1].map(() => el("circle", { r: 2.4, fill: "#383b40", stroke: INK, "stroke-width": 0.7 }, g));
            E.axles = [0, 1].map(() => el("circle", { r: 0.6, fill: "#a7adb3" }, g));
            E.stabI = ink(1.9); E.stabC = col("#2c2e32", 1.1);
            E.sight = el("path", { fill: "#2a2c30", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g);
            E.pin = el("circle", { r: 0.55, fill: "#7cf04a" }, g);
          }
          if (K.reel) { E.mount = ink(1.2); E.reel = el("circle", { r: 3.2, fill: "#2b2d30", stroke: INK, "stroke-width": 0.6 }, g); E.spool = el("circle", { r: 2, fill: "#ece9df", stroke: "#9aa1a6", "stroke-width": 0.5 }, g); E.hub = el("circle", { r: 0.6, fill: "#2b2d30" }, g); }
        }
        E.flash = el("path", { fill: "#fff6c8", stroke: "#f0b43a", "stroke-width": 0.5, "stroke-linejoin": "round", opacity: 0 }, g);
        // the string, the nocked arrow, the line and the snap flash live in a front group that the figure moves to its very end
        // (over the head: the string touches the face, the vanes show beside the cheek); setProp removes it with the prop
        E.front = el("g", {}, g); for (const e of [E.line, E.string, E.halves, E.flash]) if (e) E.front.appendChild(e); g.__front = E.front;
        const arrowOf = (sty) => E.arrows[sty] || (E.arrows[sty] = arrowEls(E.front, sty));
        const render = (Gm, st) => {
          const pr = (st && st.prop) || o, t = (st && st.t) || 0, broken = !!(pr.broken_string || pr.broken);
          const { G, d, a, N, T1, T2 } = Gm, at = (p, u, v) => add(add(p, mul(d, u)), mul(a, v));
          let S1 = T1, S2 = T2;
          if (K.kind === "long") {
            const Q = sub(mul(G, 2), lerpP(T1, T2, 0.5)), back = [], belly = [], mid = [];
            for (let i = 0; i <= 20; i++) {
              const u = i / 20, p = add(add(mul(T1, (1 - u) * (1 - u)), mul(Q, 2 * (1 - u) * u)), mul(T2, u * u));
              const tg = nrm(add(mul(sub(Q, T1), 2 * (1 - u)), mul(sub(T2, Q), 2 * u))), nb = [-tg[1], tg[0]], w = 0.75 + 1.75 * Math.pow(Math.sin(Math.PI * u), 0.7);
              back.push(add(p, mul(nb, -w))); belly.push(add(p, mul(nb, w))); mid.push(add(p, mul(nb, w * 0.15)));
            }
            E.stave.setAttribute("d", `M${back.map(P).join(" L")} L${belly.slice().reverse().map(P).join(" L")} Z`);
            E.back.setAttribute("d", `M${back.map(P).join(" L")} L${mid.slice().reverse().map(P).join(" L")} Z`);
            E.wrap.setAttribute("d", `M${P(back[9])} L${P(back[11])} L${P(belly[11])} L${P(belly[9])} Z`);
            E.horn.setAttribute("d", [T1, T2].map((p) => ell(p[0], p[1], 0.9, 0.9)).join(" "));
          } else if (K.kind === "compound") {
            const P1 = at(G, 2.4, K.riser), P2 = at(G, 2.4, -K.riser);
            const rd = `M${P(P1)} L${P(at(G, 0.2, 3.2))} L${P(at(G, -1.1, 0))} L${P(at(G, 0.2, -3.2))} L${P(P2)}`;
            E.riserI.setAttribute("d", rd); E.riserC.setAttribute("d", rd);
            const ld = `M${P(P1)} Q${P(add(lerpP(P1, T1, 0.5), mul(d, 1.1)))} ${P(T1)} M${P(P2)} Q${P(add(lerpP(P2, T2, 0.5), mul(d, 1.1)))} ${P(T2)}`;
            E.limbI.setAttribute("d", ld); E.limbC.setAttribute("d", ld);
            [T1, T2].forEach((p, i) => { E.cams[i].setAttribute("cx", n2(p[0])); E.cams[i].setAttribute("cy", n2(p[1])); E.axles[i].setAttribute("cx", n2(p[0])); E.axles[i].setAttribute("cy", n2(p[1])); });
            S1 = at(T1, -1.7, 0.4); S2 = at(T2, -1.7, -0.4);
            E.cable.setAttribute("d", `M${P(at(T1, 1, -0.6))} Q${P(at(G, -2.6, 0))} ${P(at(T2, 1, 0.6))} M${P(at(T1, 0.4, -1.2))} Q${P(at(G, -3.4, 0))} ${P(at(T2, 0.4, 1.2))}`);
            const sd = `M${P(at(G, 1.2, -2.2))} L${P(at(G, 9.2, -2.2))}`; E.stabI.setAttribute("d", sd); E.stabC.setAttribute("d", sd);
            E.sight.setAttribute("d", `M${P(at(G, 1.4, 3.2))} L${P(at(G, 5.6, 3.2))} L${P(at(G, 5.6, 6.6))} L${P(at(G, 4.2, 6.6))} L${P(at(G, 4.2, 4.2))} L${P(at(G, 1.4, 4.2))} Z`);
            const pp = at(G, 4.9, 5.4); E.pin.setAttribute("cx", n2(pp[0])); E.pin.setAttribute("cy", n2(pp[1]));
          } else {
            const R1 = at(G, 0.8, K.riser), R2 = at(G, 0.8, -K.riser);
            const rd = `M${P(R1)} Q${P(at(G, -1.6, 0))} ${P(R2)}`; E.riserI.setAttribute("d", rd); E.riserC.setAttribute("d", rd);
            const limb = (R, T, s) => { const span = K.half - K.riser, bend = -((T[0] - G[0]) * d[0] + (T[1] - G[1]) * d[1]); return `M${P(R)} C${P(at(R, -bend * 0.55 - 1.2, s * span * 0.45))} ${P(at(T, 3.4, -s * 3.2))} ${P(T)}`; };
            const ld = limb(R1, T1, 1) + " " + limb(R2, T2, -1); E.limbI.setAttribute("d", ld); E.limbC.setAttribute("d", ld);
          }
          // the reel bolted under the grip (bowfishing): exposed for the line (g.__geo.reel)
          let RP = null;
          if (K.reel) { RP = at(G, 3.4, -5.4); E.mount.setAttribute("d", `M${P(at(G, 0.4, -2.4))} L${P(RP)}`); for (const e of [E.reel, E.spool, E.hub]) { e.setAttribute("cx", n2(RP[0])); e.setAttribute("cy", n2(RP[1])); } }
          // the string: tip → nock → tip (straight at rest); broken (Day 30) = two loose halves flicking off the tips, then hanging
          const snapT = pr.snapAt != null ? t - pr.snapAt : 99;
          if (broken) {
            E.string.setAttribute("d", "");
            const hl = K.half * 0.9, from = snapT < 0.3 ? lerpP(Gm.Hd || N, N, 0) : null;
            const half = (S, s) => { const hang = add(S, [s * 1.5 + 1.2 * Math.sin(t * 2.6 + s), hl]); if (snapT < 0.32) { const u = smooth(snapT / 0.32), whip = Math.sin(u * Math.PI) * 6; const e = lerpP(from || N, hang, u); return `M${P(S)} Q${P(add(lerpP(S, e, 0.5), mul(d, -whip)))} ${P(e)}`; } return `M${P(S)} Q${P(add(lerpP(S, hang, 0.5), [s * 1.2, 0]))} ${P(hang)}`; };
            E.halves.setAttribute("d", half(S1, 1) + " " + half(S2, -1));
          } else { E.halves.setAttribute("d", ""); E.string.setAttribute("d", Gm.pull > 0.005 ? `M${P(S1)} L${P(N)} L${P(S2)}` : `M${P(S1)} L${P(S2)}`); }
          if (snapT >= 0 && snapT < 0.12) { const c0 = N, r = 2.4 + 6 * (snapT / 0.12); let fd = ""; for (let i = 0; i < 16; i++) { const th = (i / 16) * Math.PI * 2, rr = i % 2 ? r * 0.38 : r; fd += (i ? " L" : "M") + P(add(c0, [Math.cos(th) * rr, Math.sin(th) * rr])); } E.flash.setAttribute("d", fd + " Z"); E.flash.setAttribute("opacity", n2(1 - snapT / 0.12)); } else E.flash.setAttribute("opacity", 0);
          // the nocked arrow (on the string, over the shelf above the grip) and an arrow held in the draw hand
          const sty = pr.arrow || K.arrow;
          for (const k in E.arrows) if (k !== sty) { setArrow(E.arrows[k], [0, 0], [1, 0], 1, false); }
          const onStr = Gm.arrow && !broken && !pr.empty, shelf = at(G, 0, 0.9), ad = Math.hypot(shelf[0] - N[0], shelf[1] - N[1]) > 3 ? nrm(sub(shelf, N)) : d;
          const AD = setArrow(arrowOf(sty), N, ad, 1, onStr);
          if (Gm.hand != null && !broken) { const hs = pr.handArrow || sty; E.hA = E.hA && E.hA.sty === hs ? E.hA : (E.hA && setArrow(E.hA, [0, 0], [1, 0], 1, false), arrowEls(E.front, hs)); setArrow(E.hA, Gm.Hd, dirOf(Gm.hand), 1, true); }
          else if (E.hA) setArrow(E.hA, [0, 0], [1, 0], 1, false);
          if (E.line) E.line.setAttribute("d", RP && onStr && sty === "fish" ? `M${P(RP)} Q${P(add(lerpP(RP, AD.tip, 0.5), [0, 1.2]))} ${P(AD.tip)}` : "");
          g.__geo = { G, d, a, N, reel: RP, tip: AD ? AD.tip : add(G, mul(d, 8)), pull: Gm.pull };
        };
        render(bowGeo(null, o), { prop: o });
        g.__place = (J, st) => { g.setAttribute("transform", ""); const FG = g.parentNode && g.parentNode.parentNode; if (FG && E.front.parentNode !== FG) FG.appendChild(E.front); render(bowGeo(J, (st && st.prop) || o), st || {}); return true; };
      };
    }
    PROPS.compound_bow = bowProp("compound_bow");
    PROPS.longbow = bowProp("longbow");
    PROPS.fishing_bow = bowProp("fishing_bow");
    // a single arrow held in the fist (forearm frame: nock behind the fist, point on along the forearm); `style`, `note: true` =
    // a white paper wrapped round the shaft and tied (the note on the white arrow, Day 25). As a free prop: origin = its middle.
    PROPS.arrow = (g, o) => {
      const sty = (o && o.style) || "hero", A = ARROW[sty] || ARROW.hero, e = arrowEls(g, sty);
      setArrow(e, [0, -A.L * 0.3], [0, 1], 1, true);
      if (o && o.note) { el("path", { d: `M-1.7,${n2(A.L * 0.18)} L1.7,${n2(A.L * 0.18 - 0.4)} L1.7,${n2(A.L * 0.42)} L-1.7,${n2(A.L * 0.42 + 0.4)} Z`, fill: "#f4f1e6", stroke: INK, "stroke-width": 0.45, "stroke-linejoin": "round" }, g); el("path", { d: `M-1.8,${n2(A.L * 0.3)} L1.8,${n2(A.L * 0.3 - 0.2)}`, stroke: "#8a6a3a", "stroke-width": 0.5 }, g); }
    };
    PROPS.arrow_note = (g, o) => PROPS.arrow(g, { ...(o || {}), style: (o && o.style) || "ansel", note: true });
    // ---- quiver (body): a back quiver (default) or a hip quiver with the arrows' nocks + fletching sticking out. { type: "quiver",
    // count? (6: arrows visible; 0 = empty), fletch? (orange; Ansel "#f7f5ee"), long?: true (long goose feathers, pale shafts),
    // color? (#2a2522), at?: "back"|"hip" }. A stage actor field `quiver: n` (+ steps { t, quiver: n }) overrides the count; a `shoot`
    // step that nocks takes one out.
    BODY.quiver = {
      behind: true,
      // two sets: behind the body (side / front views) and over it (back view: the quiver lies on the back, toward us)
      make: (F, a, g) => {
        const set = (gg) => ({ strap: el("path", { fill: "none", stroke: a.strap || "#3a2f26", "stroke-width": 0.9, "stroke-linecap": "round" }, gg), shafts: el("path", { fill: "none", stroke: a.long ? "#d8bf86" : "#1b1b1d", "stroke-width": a.long ? 0.9 : 0.75, "stroke-linecap": "round" }, gg), fl: el("path", { fill: a.fletch || (a.long ? "#f7f5ee" : "#ff6a13"), stroke: INK, "stroke-width": 0.35, "stroke-linejoin": "round" }, gg), tube: el("path", { fill: a.color || "#2a2522", stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, gg), rim: el("path", { fill: "none", stroke: shadeC(a.color || "#2a2522", 1.8), "stroke-width": 0.6 }, gg) });
        return { A: set(g), B: set(el("g", {}, F.g)) };
      },
      draw: (oo, J, a, st, F) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back", front = J.view === "front";
        const o = back ? oo.B : oo.A, off = back ? oo.A : oo.B;
        for (const k of ["strap", "shafts", "fl", "tube", "rim"]) off[k].setAttribute("d", "");
        let n = a.count ?? 6;
        if (F && F._quiverKeys) for (const [tt, v] of F._quiverKeys) if ((st && st.t != null ? st.t : 0) >= tt) n = v;
        n = Math.max(0, Math.min(9, Math.round(n)));
        const hip = a.at === "hip";
        let top, bot;
        if (hip) { top = add(add(J.hip, mul(u, 5)), mul(perp, side ? -5 : back ? 6 : -6)); bot = add(add(J.hip, mul(u, -15)), mul(perp, side ? -8.5 : back ? 6.5 : -6.5)); }
        else if (side) { top = add(add(J.sh, mul(u, 0.4)), mul(perp, -8)); bot = add(top, add(mul(u, -20), mul(perp, 10))); } // tilted up-back: the arrows rise behind the head
        else if (back) { top = add(add(J.sh, mul(u, 3.4)), mul(perp, 6.4)); bot = add(add(J.hip, mul(u, 3.5)), mul(perp, -4)); } // on the back, over the right shoulder
        else { top = add(add(J.sh, mul(u, 1.4)), mul(perp, -8.2)); bot = add(top, add(mul(u, -14), mul(perp, 6))); } // front: only the fletching over the shoulder
        const ax = nrm(sub(top, bot)), nx = [-ax[1], ax[0]], w = a.long ? 3.0 : 2.7;
        const q = (p, s) => add(p, mul(nx, s * w));
        o.tube.setAttribute("d", front && !hip ? "" : `M${P(q(top, -1))} L${P(q(top, 1))} L${P(q(bot, 1.05))} Q${P(add(bot, mul(ax, -2.6)))} ${P(q(bot, -1.05))} Z`);
        o.rim.setAttribute("d", front && !hip ? "" : `M${P(q(top, -1))} L${P(q(top, 1))}`);
        // the arrows: a small fan of nocks out of the mouth, fletching on top (a back quiver's arrows rise over the shoulder)
        const out = a.long ? 17 : 12.5, flL = a.long ? 7.4 : 4.6, flH = a.long ? 1.8 : 1.5;
        let sd = "", fd = "";
        for (let i = 0; i < n; i++) {
          const s = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, base = add(top, mul(nx, s * w * 0.7)), dir = nrm(add(ax, mul(nx, s * 0.16))), tip = add(base, mul(dir, out + (i % 2) * 1.4));
          sd += `M${P(base)} L${P(tip)} `;
          const dn = [-dir[1], dir[0]], f0 = add(tip, mul(dir, -0.8)), f1 = add(tip, mul(dir, -0.8 - flL));
          fd += `M${P(f0)} L${P(add(f0, mul(dn, flH)))} L${P(add(f1, mul(dn, flH * 0.5)))} L${P(f1)} Z M${P(f0)} L${P(add(f0, mul(dn, -flH)))} L${P(add(f1, mul(dn, -flH * 0.5)))} L${P(f1)} Z `;
        }
        o.shafts.setAttribute("d", sd); o.fl.setAttribute("d", fd);
        const sh0 = add(J.sh, mul(perp, side ? 1.6 : back ? 4 : -4)), hp = add(add(J.hip, mul(u, 4)), mul(perp, side ? 2 : back ? -5 : 5));
        o.strap.setAttribute("d", hip ? `M${P(add(J.hip, mul(perp, side ? -3 : -6)))} L${P(add(J.hip, mul(perp, side ? 3 : 6)))}` : `M${P(sh0)} L${P(hp)}`);
      },
    };
    // a bow carried across the back (Ansel's longbow "on his back"): { type: "bow_slung", bow: "longbow"|"compound_bow"|"fishing_bow" }
    // — hidden while that bow is in hand
    BODY.bow_slung = {
      behind: true,
      make: (F, a, g) => { const gg = el("g", {}, g); PROPS[a.bow || "longbow"](gg, { color: a.color }); return { g: gg, s: el("path", { fill: "none", stroke: "#3a2f26", "stroke-width": 0.8, "stroke-linecap": "round" }, g) }; },
      draw: (o, J, a, st, F) => {
        const held = F && F.prop && F.prop.type === (a.bow || "longbow");
        if (held) { o.g.setAttribute("opacity", 0); o.s.setAttribute("d", ""); return; }
        o.g.setAttribute("opacity", 1);
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", c = add(lerpP(J.sh, J.hip, 0.3), mul(perp, side ? -4.4 : 0));
        const tilt = Math.atan2(u[1], u[0]) / D2R + 90 + (J.view === "back" ? -24 : 24);
        o.g.setAttribute("transform", `translate(${P(c)}) rotate(${n2(tilt)})`);
        o.s.setAttribute("d", `M${P(add(J.sh, mul(perp, side ? 1.4 : 3.6)))} L${P(add(add(J.hip, mul(u, 6)), mul(perp, side ? 1 : -4)))}`);
      },
    };
    // ---- poses. A pose builder reproduces joints()' shoulder / head so the draw hand lands on the jaw (the anchor) and the bow
    // hand sits at arm's length ON the arrow line through it (the T-form). `aim` (deg, + = down) = the arrow line.
    function poseHead(lean, ht, bob) {
      const a = lean * D2R, up = [Math.sin(a), -Math.cos(a)], hip = [0, -(L.thigh + L.shin) + (bob || 0)], neck = add(hip, mul(up, L.torso)), sh = add(hip, mul(up, L.torso - 3)), c = add(neck, mul(up, L.head * 0.95)), ang = lean * 0.5 + (ht || 0);
      return { sh, c, at: (q) => { const r = ang * D2R; return add(c, [q[0] * Math.cos(r) - q[1] * Math.sin(r), q[0] * Math.sin(r) + q[1] * Math.cos(r)]); } };
    }
    const STANCE_BOW = [{ a: 13, k: 3 }, { a: -12, k: 2 }];
    const KNEEL_LEGS = [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }];
    const aimOf = (arg, def) => (typeof arg === "number" ? arg : arg && typeof arg.aim === "number" ? arg.aim : def);
    function drawPose(o) {
      const aim = o.aim ?? 0;
      const lean = o.lean ?? (aim > 0 ? Math.min(30, aim * 0.55) : Math.max(-14, aim * 0.3));
      const ht = o.ht ?? aim * 0.72 - lean * 0.5;
      const H = poseHead(lean, ht, o.bob || 0), A = H.at(o.anchor || [-2.6, 8.8]), d = dirOf(aim), R = o.reach || 28.3;
      const w = sub(A, H.sh), wd = w[0] * d[0] + w[1] * d[1], disc = wd * wd - (w[0] * w[0] + w[1] * w[1]) + R * R;
      const Ld = Math.max(12, -wd + Math.sqrt(Math.max(0, disc))), B = add(A, mul(d, Ld));
      const h1 = o.loose ? H.at([-12.5, 2.4]) : o.half ? lerpP(B, A, o.half) : A;
      return { lean, ht, bob: o.bob || 0, legs: o.legs || STANCE_BOW, arms: [{ ik: B, elbow: "down" }, { ik: h1, elbow: o.elbow1 || "back" }],
        bow: { aim: aim + (o.loose ? 5 : 0), draw: o.loose ? 0 : o.half || 1, arrow: !o.loose }, ...(o.air ? { air: true } : {}) };
    }
    const nockAt = (G, aim) => add(G, mul(dirOf(aim), -4));
    Object.assign(POSE, {
      // the bow held low at the side, string toward the body, no arrow
      bow_rest: () => ({ lean: 2, legs: [{ a: 6, k: 2 }, { a: -5, k: 1 }], arms: [{ ik: [10, -49], elbow: "down" }, { a: -6, e: 12 }], bow: { aim: 0, draw: 0, arrow: false } }),
      // the hunter's ready position: arrow nocked, bow low in front canted forward-down, the draw fingers on the string
      bow_ready: () => { const G = [13, -55], aim = 34; return { lean: 6, ht: 6, legs: STANCE_BOW, arms: [{ ik: G, elbow: "down" }, { ik: nockAt(G, aim), elbow: "down" }], bow: { aim, draw: 0, arrow: true } }; },
      // reaching back over the shoulder to the quiver: an arrow comes out in the draw hand (bow held at the side)
      bow_nock: () => ({ lean: 3, ht: -4, legs: STANCE_BOW, arms: [{ ik: [12, -57], elbow: "down" }, { ik: [-14, -86], elbow: "back" }], bow: { aim: 14, draw: 0, arrow: false, hand: -118 } }),
      // the arrow on the string, bow up in front, ready to draw
      bow_set: (arg) => { const aim = aimOf(arg, 6) * 0.6, G = [19, -67]; return { lean: 4, ht: 4, legs: STANCE_BOW, arms: [{ ik: G, elbow: "down" }, { ik: nockAt(G, aim), elbow: "back" }], bow: { aim, draw: 0, arrow: true } }; },
      // full draw: bow arm straight, draw hand anchored at the jaw, string to the face, elbow high behind. arg = aim (deg)
      bow_draw: (arg) => drawPose({ aim: aimOf(arg, 0) }),
      bow_hold: (arg) => drawPose({ aim: aimOf(arg, 0) }),
      // the release: the string snaps back, the arrow is gone, the draw hand flies back past the ear, the bow arm stays up
      bow_loose: (arg) => drawPose({ aim: aimOf(arg, 0), loose: true }),
      bow_draw_down: (arg) => drawPose({ aim: aimOf(arg, 40) }),
      bow_loose_down: (arg) => drawPose({ aim: aimOf(arg, 40), loose: true }),
      bow_draw_up: (arg) => drawPose({ aim: aimOf(arg, -45) }),
      bow_loose_up: (arg) => drawPose({ aim: aimOf(arg, -45), loose: true }),
      bow_draw_kneel: (arg) => drawPose({ aim: aimOf(arg, 0), bob: 20, legs: KNEEL_LEGS, lean: Math.max(0, aimOf(arg, 0) * 0.5) }),
      bow_loose_kneel: (arg) => drawPose({ aim: aimOf(arg, 0), bob: 20, legs: KNEEL_LEGS, lean: Math.max(0, aimOf(arg, 0) * 0.5), loose: true }),
      bow_set_kneel: (arg) => { const p = POSE.bow_set(arg); return { ...p, bob: 20, legs: KNEEL_LEGS, lean: 6 }; },
      // trying the war bow: the string only halfway, arms shaking (add a step tremble: 0.5)
      bow_half_draw: (arg) => drawPose({ aim: aimOf(arg, -4), half: 0.5 }),
      // Ansel's English longbow draw: to the ear, the body leaned into it, a high clout angle
      longbow_draw: (arg) => drawPose({ aim: aimOf(arg, -35), anchor: [-1.4, 3.4], lean: 7, ht: aimOf(arg, -35) * 0.25 - 3.5, legs: [{ a: 17, k: 4 }, { a: -16, k: 2 }], reach: 28.8 }),
      longbow_loose: (arg) => drawPose({ aim: aimOf(arg, -35), anchor: [-1.4, 3.4], lean: 7, ht: aimOf(arg, -35) * 0.25 - 3.5, legs: [{ a: 17, k: 4 }, { a: -16, k: 2 }], reach: 28.8, loose: true }),
      // the bow held crossways in both hands as a bar against a lunging dead (grip in hand 0, hand 1 on the upper limb)
      bow_block: () => ({ lean: 12, bob: 4, ht: -6, legs: [{ a: 22, k: 22 }, { a: -28, k: 4 }], arms: [{ ik: [21, -63], elbow: "down" }, { ik: [18, -87], elbow: "down" }], bow: { block: 1, draw: 0, arrow: false } }),
      // on his back in the heather, holding one off with the bow (like lie_back the actor's x is the feet end, head ≈ 75 units back)
      bow_draw_back: () => ({ lean: 0, rot: -90, pivot: [0, 0], lift: -2, ht: -10, legs: [{ a: 34, k: 62 }, { a: 8, k: 14 }], arms: [{ ik: [25, -62], elbow: "down" }, { ik: [23, -84], elbow: "down" }], bow: { block: 1, draw: 0, arrow: false } }),
      // the dead pinned to a field gate by arrows: face-on, slumped, head lolled, knees giving (give expr eyes_closed + `arrows`)
      z_pinned: () => ({ view: "front", bob: 6, ht: 24, legs: [{ a: 9, k: 18 }, { a: 4, k: 24 }], arms: [{ a: 16, e: 12 }, { a: 28, e: -4 }] }),
      // a tree seat 8 m up: sitting with the back to the trunk, legs hanging; the actor's y = the SEAT (offWalk + a fixed s)
      tree_sit: () => ({ lean: -5, bob: 46, ht: 6, air: true, legs: [{ a: 82, k: 88 }, { a: 76, k: 92 }], arms: [{ a: 34, e: 52 }, { a: 38, e: 46 }] }),
      // hanging on the harness tether a metre below a slipped seat (the actor's y = the harness point at the waist)
      harness_hang: () => ({ lean: 14, bob: 46, ht: 8, air: true, legs: [{ a: 14, k: 22 }, { a: -2, k: 12 }], arms: [{ a: 74, e: 26 }, { a: 66, e: 32 }] }),
      // Dora under the sloping rope, hanging from her apron looped over it (actor y = the ROPE line; prop apron_loop in hand)
      apron_slide: () => ({ lean: 0, bob: 106, ht: -14, air: true, legs: [{ a: 22, k: 32 }, { a: 8, k: 26 }], arms: [{ ik: [-1.6, 6], elbow: "back" }, { ik: [1.6, 6], elbow: "fwd" }] }),
      // leaning far out over a battlement, reaching down for a wrist (add grip: { actor, at: "hand1" })
      lean_out_grab: () => ({ lean: 58, bob: 6, ht: 20, legs: [{ a: 6, k: 4 }, { a: -16, k: 2 }], arms: [{ a: 36, e: 6 }, { a: 22, e: 2 }] }),
      // abseiling down a wall to the right: feet on the wall, body leaning back, hands on the rope (actor y = the HIP point)
      abseil: () => ({ lean: -48, bob: 46, ht: -10, air: true, legs: [{ a: 84, k: 10 }, { a: 72, k: 22 }], arms: [{ ik: [9, -25], elbow: "down" }, { ik: [-6, 5], elbow: "back" }] }),
    });
    // the dead on the gate etc. look dead: expr eyes_closed works on the zombie face
    // ---- cycles
    // nock → set → draw → hold → loose in one go (cycle: { name: "bow_shoot", rate (cycles/s, ≈ 0.4), aim, kneel?: true }); the
    // release comes at 0.84 of the cycle (t0 + 0.84 / rate) — put the stage `arrow` object there (loose: false on it)
    CYCLE.bow_shoot = (ph, o) => {
      o = o || {}; const p = ((ph % 1) + 1) % 1, aim = o.aim ?? 0, kn = !!o.kneel;
      const K = [[0, kn ? { ...POSE.bow_set_kneel(aim), bow: { aim: 10, draw: 0, arrow: false } } : POSE.bow_rest()], [0.22, POSE.bow_nock()], [0.42, kn ? POSE.bow_set_kneel(aim) : POSE.bow_set(aim)],
        [0.6, kn ? POSE.bow_draw_kneel(aim) : drawPose({ aim })], [0.84, kn ? POSE.bow_draw_kneel(aim) : drawPose({ aim })], [0.9, kn ? POSE.bow_loose_kneel(aim) : drawPose({ aim, loose: true })], [1, kn ? POSE.bow_loose_kneel(aim) : drawPose({ aim, loose: true })]];
      let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++;
      const A = K[i][1], B = K[i + 1][1], u = smooth(clamp01((p - K[i][0]) / (K[i + 1][0] - K[i][0] || 1)));
      const JA = joints(A), JB = joints(B), Jm = blendJ(JA, JB, u);
      return { lean: lerp(A.lean || 0, B.lean || 0, u), ht: lerp(A.ht || 0, B.ht || 0, u), bob: lerp(A.bob || 0, B.bob || 0, u), legs: (u < 0.5 ? A : B).legs,
        arms: [{ ik: Jm.hand[0], elbow: "down" }, { ik: Jm.hand[1], elbow: "back" }], bow: Jm.bow };
    };
    // hanging on the harness, swinging gently (rate ≈ 0.5)
    CYCLE.harness_hang = (ph) => { const th = ph * 2 * Math.PI, p = POSE.harness_hang(); return { ...p, rot: 4 * Math.sin(th), pivot: [-2, 0], lean: p.lean + 2 * Math.sin(th + 0.6) }; };
    // stalking low behind a field wall: a deep crouch walk (gait "stalk")
    CYCLE.stalk = (ph) => { const th = ph * 2 * Math.PI; return { lean: 34, bob: 19 - 1.2 * Math.abs(Math.cos(th)), ht: 14, legs: [0, Math.PI].map((off) => ({ a: 13 * Math.sin(th + off) + 24, k: 50 + 18 * Math.max(0, Math.sin(th + off + 1.3)) })), arms: [{ a: 46, e: 30 }, { a: 34, e: 44 }] }; };
    // walking backwards down a wall on the rope (go down with cycle "abseil")
    CYCLE.abseil = (ph) => { const th = ph * 2 * Math.PI, p = POSE.abseil(), k = Math.max(0, Math.sin(th)); return { ...p, legs: [{ a: 84 - 10 * k, k: 10 + 30 * k }, { a: 72 + 6 * k, k: 22 - 8 * k }], lean: p.lean + 4 * k }; };

    // ---- other props
    // a burning torch (wooden shaft, pitch-wrapped head, a live flame on the figure clock): carried upright; add a glow (follow)
    PROPS.fire_torch = (g, o) => {
      el("path", { d: "M-0.9,7 L0.9,7 L1.2,-12 L-1.2,-12 Z", fill: "#7a4f2c", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1.9,-11.4 L1.9,-11.4 L1.6,-15.6 L-1.6,-15.6 Z", fill: "#3a2a1e", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
      const f1 = el("path", { fill: "#ff8a1e", stroke: "#d2451a", "stroke-width": 0.5, "stroke-linejoin": "round" }, g), f2 = el("path", { fill: "#ffe27a" }, g);
      const flame = (t) => { const w = Math.sin(t * 13) * 0.9 + Math.sin(t * 21 + 1) * 0.5, h = 9 + 1.6 * Math.sin(t * 17); f1.setAttribute("d", `M-2.6,-15.2 C-3.6,-18 -1.6,-20 ${n2(-0.6 + w * 0.4)},${n2(-15.6 - h)} C${n2(1.4 + w)},${n2(-19.6)} 3.6,-17.6 2.6,-15.2 Z`); f2.setAttribute("d", `M-1.2,-15.4 C-1.6,-17 -0.6,-18.4 ${n2(w * 0.3)},${n2(-15.8 - h * 0.55)} C${n2(0.8 + w * 0.5)},-18 1.8,-16.8 1.2,-15.4 Z`); };
      flame(0); g.__tick = flame; g.__tickFree = true;
    };
    PROP_UPRIGHT.add("fire_torch");
    // an iron nail (scratching the days on the wall: pose write_board), an iron poker (along the forearm), a hank of rope
    // hanging from the hand (the flag rope), a roll of white tape, iron keys on a big ring (held), a folding picnic chair
    PROPS.nail = (g) => { el("path", { d: "M-0.5,-2 L0.5,-2 L0.4,6.6 L0,7.8 L-0.4,6.6 Z", fill: "#55595e", stroke: INK, "stroke-width": 0.35 }, g); el("path", { d: "M-1.4,-2.4 L1.4,-2.4", stroke: "#3b3e42", "stroke-width": 0.9 }, g); };
    PROPS.poker = (g) => { el("path", { d: "M0,-3 L0,30 M0,30 L1.6,32.6 M0,27 C2.6,27 3.4,29 2.4,30.6", fill: "none", stroke: INK, "stroke-width": 2.4, "stroke-linecap": "round" }, g); el("path", { d: "M0,-3 L0,30", stroke: "#4a4d50", "stroke-width": 1.2, "stroke-linecap": "round" }, g); el("path", { d: "M-1.6,-4.6 C-1.6,-6.6 1.6,-6.6 1.6,-4.6 L1,-2 L-1,-2 Z", fill: "#55595e", stroke: INK, "stroke-width": 0.6 }, g); };
    PROPS.rope_hank = (g, o) => { const c = (o && o.color) || "#c8b07a"; for (let i = 0; i < 4; i++) el("path", { d: ell(0, 7 + i * 0.6, 4.6 - i * 0.3, 7.4), fill: "none", stroke: INK, "stroke-width": 1.9 }, g); for (let i = 0; i < 4; i++) el("path", { d: ell(0, 7 + i * 0.6, 4.6 - i * 0.3, 7.4), fill: "none", stroke: c, "stroke-width": 1.1 }, g); el("path", { d: "M-1.6,-0.4 L1.6,-0.4 L1.6,1.4 L-1.6,1.4 Z", fill: shadeC(c, 0.7), stroke: INK, "stroke-width": 0.5 }, g); };
    PROPS.tape_roll = (g) => { el("circle", { cx: 0, cy: 2.2, r: 2.4, fill: "#f4f2ea", stroke: INK, "stroke-width": 0.6 }, g); el("circle", { cx: 0, cy: 2.2, r: 1.1, fill: "#c9b48a", stroke: INK, "stroke-width": 0.4 }, g); };
    PROPS.iron_keys = (g) => { el("circle", { cx: 0, cy: 2.4, r: 2.8, fill: "none", stroke: INK, "stroke-width": 1.5 }, g); el("circle", { cx: 0, cy: 2.4, r: 2.8, fill: "none", stroke: "#5a5d60", "stroke-width": 0.7 }, g); [[-1.6, 1], [0.4, 0], [2, -1]].forEach(([x, s]) => { el("path", { d: `M${x},5 L${x + s * 0.8},12.6 M${x + s * 0.8},11 L${x + s * 0.8 + 1.8},11 M${x + s * 0.8},12.6 L${x + s * 0.8 + 1.8},12.6`, fill: "none", stroke: "#3c3e41", "stroke-width": 1, "stroke-linecap": "round" }, g); el("circle", { cx: x, cy: 5.2, r: 0.9, fill: "none", stroke: "#3c3e41", "stroke-width": 0.8 }, g); }); };
    PROPS.picnic_chair = (g, o) => { const c = (o && o.color) || "#2f6a3a"; el("path", { d: "M-6,8 L6,-4 M6,8 L-6,-4 M-7,-4 L7,-4", fill: "none", stroke: "#8e959b", "stroke-width": 1.1, "stroke-linecap": "round" }, g); el("path", { d: "M-6.4,-4 L6.4,-4 L5.4,0.6 L-5.4,0.6 Z M-6,-4 L-5.4,-12 L5.4,-12 L6,-4", fill: c, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g); };
    // a barrel of arrows (Pell's stock): free floor prop, origin = the floor under it, ≈ 0.75 m; `count` arrows standing in it
    // (default 16, orange fletching; `fletch`), `empty: true`; `spill` on its side is not drawn — tip it with rot
    PROPS.arrow_barrel = (g, o) => {
      o = o || {}; const n = o.empty ? 0 : o.count ?? 16, wood = o.color || "#8a5a32";
      for (let i = 0; i < n; i++) { const x = -7 + (14 * (i + 0.5)) / n + Math.sin(i * 2.3) * 0.8, h = 14 + (i % 3) * 1.6, lean = (x / 7) * 2.4; el("path", { d: `M${n2(x)},-25 L${n2(x + lean)},${n2(-25 - h)}`, stroke: "#1b1b1d", "stroke-width": 0.75, "stroke-linecap": "round" }, g); const tx = x + lean, ty = -25 - h; el("path", { d: `M${n2(tx)},${n2(ty + 0.6)} L${n2(tx - 1.5)},${n2(ty + 1.2)} L${n2(tx - 1.2)},${n2(ty + 5.4)} L${n2(tx)},${n2(ty + 5)} L${n2(tx + 1.2)},${n2(ty + 5.4)} L${n2(tx + 1.5)},${n2(ty + 1.2)} Z`, fill: o.fletch || "#ff6a13", stroke: INK, "stroke-width": 0.3, "stroke-linejoin": "round" }, g); }
      el("path", { d: "M-9,0 C-10.6,-8 -10.6,-17 -9,-25 L9,-25 C10.6,-17 10.6,-8 9,0 Z", fill: wood, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-4.6,-25 C-5.2,-17 -5.2,-8 -4.6,0 M0,-25 L0,0 M4.6,-25 C5.2,-17 5.2,-8 4.6,0", fill: "none", stroke: shadeC(wood, 0.7), "stroke-width": 0.6 }, g);
      el("path", { d: "M-9.8,-20 C-3,-21 3,-21 9.8,-20 M-9.8,-5 C-3,-6 3,-6 9.8,-5", fill: "none", stroke: "#3c3e41", "stroke-width": 1.4 }, g);
      el("path", { d: ell(0, -25, 9, 1.6), fill: o.empty ? "#2a2018" : shadeC(wood, 0.55), stroke: INK, "stroke-width": 0.8 }, g);
    };
    // the stalker's kit: a bundle of climbing straps + a harness (held), a folded tree seat (held / free on a hook)
    PROPS.harness_bundle = (g) => { el("path", { d: "M0,0 C-4,4 -5,10 -2,14 C1,17 5,13 3,9 C1,5 -3,8 -2,12 M0,0 C3,5 5,9 4,15", fill: "none", stroke: INK, "stroke-width": 1.9, "stroke-linecap": "round" }, g); el("path", { d: "M0,0 C-4,4 -5,10 -2,14 C1,17 5,13 3,9 C1,5 -3,8 -2,12 M0,0 C3,5 5,9 4,15", fill: "none", stroke: "#2b2f2a", "stroke-width": 1, "stroke-linecap": "round" }, g); el("path", { d: "M-1.4,5.4 L1.4,5.4 L1.4,7.2 L-1.4,7.2 Z M2.6,11 L5,11 L5,12.6 L2.6,12.6 Z", fill: "#9aa1a6", stroke: INK, "stroke-width": 0.4 }, g); };
    PROPS.tree_seat_prop = (g) => { el("path", { d: "M-6,10 L6,10 L6,12 L-6,12 Z", fill: "#2e3230", stroke: INK, "stroke-width": 0.7 }, g); el("path", { d: "M-5,10 L-1,0 M5,10 L1,0 M-1,0 L1,0", fill: "none", stroke: "#55595e", "stroke-width": 0.9 }, g); };
    // Dora's apron taken off and looped over the rope: a white band from hand 0 up over the rope and down to hand 1 (figure frame)
    PROPS.apron_loop = (g, o) => {
      const c = (o && o.color) || "#f6f4ee", i = el("path", { fill: "none", stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), b = el("path", { fill: "none", stroke: c, "stroke-width": 2.3, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
      const put = (h0, h1) => { const top = Math.min(h0[1], h1[1]) - 7.4, m = (h0[0] + h1[0]) / 2, d = `M${P(h0)} C${n2(h0[0] - 2.4)},${n2(top)} ${n2(m - 1)},${n2(top - 1.2)} ${n2(m)},${n2(top - 1.2)} C${n2(m + 1)},${n2(top - 1.2)} ${n2(h1[0] + 2.4)},${n2(top)} ${P(h1)}`; i.setAttribute("d", d); b.setAttribute("d", d); };
      put([-1.6, 6], [1.6, 6]);
      g.__place = (J) => { g.setAttribute("transform", ""); put(J.hand[0], J.hand[1]); return true; };
    };
    ["rope_hank", "tape_roll", "iron_keys", "harness_bundle", "tree_seat_prop"].forEach((k) => PROP_UPRIGHT.add(k));

    // ---- body items
    const thick2 = (g, c, wi, wc) => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": wi, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), col: el("path", { fill: "none", stroke: c, "stroke-width": wc, "stroke-linecap": "round", "stroke-linejoin": "round" }, g) });
    const setD2 = (o, d) => { o.ink.setAttribute("d", d); o.col.setAttribute("d", d); };
    // white tape round the draw-hand fingers (Day 27–30): { type: "finger_tape", hand?: 1 }
    BODY.finger_tape = {
      over: true,
      make: (F, a, g) => ({ t: el("path", { fill: a.color || "#f6f4ee", stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, g), l: el("path", { fill: "none", stroke: "#b9b4a6", "stroke-width": 0.4 }, g) }),
      draw: (o, J, a) => { const i = a.hand ?? 1, h = J.hand[i], e = J.elbow[i], f = nrm(sub(h, e)), n = [-f[1], f[0]], c = add(h, mul(f, 1.4)), q = (u, v) => P(add(add(c, mul(f, u)), mul(n, v))); o.t.setAttribute("d", `M${q(-1.6, -1.5)} L${q(1.8, -1.5)} Q${q(3, 0)} ${q(1.8, 1.5)} L${q(-1.6, 1.5)} Z`); o.l.setAttribute("d", `M${q(-0.2, -1.5)} L${q(-0.2, 1.5)} M${q(1.2, -1.5)} L${q(1.2, 1.5)}`); },
    };
    // a cloth wrap round a hand: { type: "hand_wrap", hand?: 1 | 0 | "both", color?, stain?: "#b0302a" (a red-stained patch: the
    // bleeding hand — cartoon, mild), drip?: true (a couple of small red drops falling from it, on the figure clock) }
    BODY.hand_wrap = {
      over: true,
      make: (F, a, g) => ({ w: [0, 1].map(() => el("path", { fill: a.color || "#efe9dc", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g)), s: [0, 1].map(() => el("path", { fill: a.stain || "none", stroke: "none" }, g)), d: [0, 1, 2, 3].map(() => el("path", { fill: a.stain || "#b0302a", stroke: "none", opacity: 0 }, g)) }),
      draw: (o, J, a, st) => {
        const hs = a.hand === "both" ? [0, 1] : [a.hand ?? 1], t = (st && st.t) || 0;
        [0, 1].forEach((k) => {
          const i = hs[k];
          if (i == null) { o.w[k].setAttribute("d", ""); o.s[k].setAttribute("d", ""); return; }
          const h = J.hand[i], e = J.elbow[i], f = nrm(sub(h, e)), n = [-f[1], f[0]], q = (u, v) => P(add(add(h, mul(f, u)), mul(n, v)));
          o.w[k].setAttribute("d", `M${q(-3.4, -1.9)} L${q(1.6, -2.3)} Q${q(3.4, 0)} ${q(1.6, 2.3)} L${q(-3.4, 1.9)} Z M${q(-1.6, -2.1)} L${q(-1.6, 2.1)}`);
          o.s[k].setAttribute("d", a.stain ? `M${q(0.4, -1.6)} Q${q(2.6, -0.4)} ${q(1.2, 1.8)} Q${q(-0.4, 0.6)} ${q(0.4, -1.6)} Z` : "");
        });
        o.d.forEach((p, j) => {
          if (!a.drip || !a.stain) { p.setAttribute("opacity", 0); return; }
          const i = hs[j % hs.length], h = J.hand[i], ph = (((t * 0.9 + j * 0.47) % 1) + 1) % 1, y = h[1] + 2.6 + ph * 13, x = h[0] + 0.6 + (j % 2) * 0.8;
          if (j >= 2 && hs.length < 2) { p.setAttribute("opacity", 0); return; }
          p.setAttribute("d", `M${n2(x)},${n2(y - 1.1)} C${n2(x + 0.6)},${n2(y - 0.2)} ${n2(x + 0.7)},${n2(y + 0.5)} ${n2(x)},${n2(y + 0.8)} C${n2(x - 0.7)},${n2(y + 0.5)} ${n2(x - 0.6)},${n2(y - 0.2)} ${n2(x)},${n2(y - 1.1)} Z`);
          p.setAttribute("opacity", n2(ph < 0.85 ? 0.95 : (1 - ph) / 0.15 * 0.95));
        });
      },
    };
    // Hugh's chain mail: a mid-grey mail shirt (a hauberk) to the upper thigh with long sleeves, a very fine ring texture (solid at a
    // distance), the red tunic's hem showing below it. { type: "chain_mail", color? (#8d939a), tunic? (#a8302a), broad?: true }
    BODY.chain_mail = {
      make: (F, a, g) => {
        const c = a.color || "#8d939a", id = "cm" + hash(F.id + ":mail").toString(36);
        const defs = el("defs", {}, g), pat = el("pattern", { id, patternUnits: "userSpaceOnUse", width: 1.7, height: 1.3 }, defs);
        el("path", { d: "M0.15,0.35 A0.7,0.55 0 0,0 1.55,0.35 M-0.7,1 A0.7,0.55 0 0,0 0.7,1 M1,1 A0.7,0.55 0 0,0 2.4,1", fill: "none", stroke: shadeC(c, 0.62), "stroke-width": 0.22 }, pat);
        const hem = el("path", { fill: a.tunic || "#a8302a", stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g), torso = el("path", { fill: c, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, g), tex = el("path", { fill: `url(#${id})`, stroke: "none", opacity: 0.85 }, g);
        return { hem, torso, tex, sleeves: [thick2(g, c, 6.6, 4.4), thick2(g, c, 6.6, 4.4)], sTex: [0, 1].map(() => el("path", { fill: "none", stroke: `url(#${id})`, "stroke-width": 4.2, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.85 }, g)) };
      },
      draw: (o, J, a) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", k = a.broad ? 1.12 : 1;
        const w1 = (side ? 4.6 : 7) * k, w2 = (side ? 5.2 : 7.4) * k, top = add(J.sh, mul(u, 1.6)), bot = add(J.hip, mul(u, -6));
        const tl = add(top, mul(perp, -w1)), tr = add(top, mul(perp, w1)), br = add(bot, mul(perp, w2)), bl = add(bot, mul(perp, -w2));
        const td = `M${P(tl)} Q${P(add(top, mul(u, 1.4)))} ${P(tr)} L${P(br)} L${P(bl)} Z`;
        o.torso.setAttribute("d", td); o.tex.setAttribute("d", td);
        // the tunic hem below the mail, following the legs a little
        const s0 = lerpP(J.hip, J.knee[0], 0.62), s1 = lerpP(J.hip, J.knee[1], 0.62), mid = lerpP(s0, s1, 0.5), hw = Math.max(w2 + 0.8, Math.abs((s0[0] - s1[0]) * perp[0] + (s0[1] - s1[1]) * perp[1]) / 2 + 3.4);
        o.hem.setAttribute("d", `M${P(add(bot, mul(perp, -w2 + 0.4)))} L${P(add(bot, mul(perp, w2 - 0.4)))} L${P(add(mid, mul(perp, hw)))} L${P(add(mid, mul(perp, -hw)))} Z`);
        [0, 1].forEach((i) => { const s0q = side ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * w1 * 0.75)), d = `M${P(s0q)} L${P(lerpP(J.sh, J.elbow[i], 0.98))} L${P(lerpP(J.elbow[i], J.hand[i], 0.8))}`; setD2(o.sleeves[i], d); o.sTex[i].setAttribute("d", d); });
      },
    };
    // a falconer's long tan leather gauntlet on hand 0 (the bird hand) to mid-forearm: { type: "falconer_glove", hand?: 0, color? }
    BODY.falconer_glove = {
      over: true,
      make: (F, a, g) => ({ s: thick2(g, a.color || "#b98a52", 5.6, 4.2), cuff: el("path", { fill: a.color || "#b98a52", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g), h: el("circle", { r: 2.5, fill: a.color || "#b98a52", stroke: INK, "stroke-width": 0.8 }, g) }),
      draw: (o, J, a) => { const i = a.hand ?? 0, h = J.hand[i], e = J.elbow[i], p0 = lerpP(e, h, 0.3), f = nrm(sub(h, e)), n = [-f[1], f[0]]; setD2(o.s, `M${P(p0)} L${P(h)}`); const q = (p, u, v) => P(add(add(p, mul(f, u)), mul(n, v))); o.cuff.setAttribute("d", `M${q(p0, -1.4, -3.4)} L${q(p0, 1.6, -2.6)} L${q(p0, 1.6, 2.6)} L${q(p0, -1.4, 3.4)} Z`); o.h.setAttribute("cx", n2(h[0])); o.h.setAttribute("cy", n2(h[1])); },
    };
    // a big old iron key ring on the belt (Bryony, the custodian): { type: "iron_keys", color? }
    BODY.iron_keys = {
      over: true,
      make: (F, a, g) => ({ r: el("circle", { r: 3.3, fill: "none", stroke: INK, "stroke-width": 1.6 }, g), r2: el("circle", { r: 3.3, fill: "none", stroke: a.color || "#5a5d60", "stroke-width": 0.7 }, g), k: el("path", { fill: "none", stroke: "#3c3e41", "stroke-width": 1.05, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", c = add(add(J.hip, mul(u, -2)), mul(perp, side ? 1.4 : 5.8));
        for (const e of [o.r, o.r2]) { e.setAttribute("cx", n2(c[0])); e.setAttribute("cy", n2(c[1])); }
        let d = "";
        [[-1.8, -0.5], [0.2, 0.1], [2, 0.6]].forEach(([x, s]) => { const a0 = add(c, [x, 3]), b0 = add(c, [x + s * 1.6, 11.4]); d += `M${P(add(a0, [0, -0.6]))} a0.9,0.9 0 1,0 0.01,0 M${P(a0)} L${P(b0)} M${P(add(b0, [0, -1.6]))} l1.6,0 M${P(b0)} l1.6,0 `; });
        o.k.setAttribute("d", d);
      },
    };
    // a wedding ring on a thin cord round the neck (Dora): { type: "ring_cord", color? (gold), cord? }
    BODY.ring_cord = {
      over: true,
      make: (F, a, g) => ({ c: el("path", { fill: "none", stroke: a.cord || "#4a3a2a", "stroke-width": 0.5 }, g), r: el("circle", { r: 1.2, fill: "none", stroke: a.color || "#d4a017", "stroke-width": 0.75 }, g) }),
      draw: (o, J) => { const n = J.neck; if (J.view === "back") { o.c.setAttribute("d", `M${P(add(n, [-3.6, 0.4]))} Q${P(add(n, [0, -1.4]))} ${P(add(n, [3.6, 0.4]))}`); o.r.setAttribute("opacity", 0); return; } const tip = add(J.sh, [J.view === "side" ? 2.4 : 0, 8.2]); o.c.setAttribute("d", `M${P(add(n, [-3.2, 0.6]))} L${P(tip)} L${P(add(n, [3.2, 0.6]))}`); o.r.setAttribute("opacity", 1); o.r.setAttribute("cx", n2(tip[0])); o.r.setAttribute("cy", n2(tip[1] + 1.2)); },
    };
    // a plump front (Dora): a round belly over the torso in the dress colour — list it BEFORE the apron (dress, belly, apron): a round
    // lilac middle with the white apron over it (side view: the bulge stays behind the apron front). { type: "belly", color, size? (1) }
    BODY.belly = {
      make: (F, a, g) => ({ b: el("path", { fill: a.color || "#f6f4ee", stroke: INK, "stroke-width": 1.2 }, g) }),
      draw: (o, J, a) => {
        if (J.view === "back") { o.b.setAttribute("d", ""); return; }
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", k = a.size || 1, c = add(lerpP(J.sh, J.hip, 0.62), mul(perp, side ? 1.2 : 0));
        const rx = (side ? 6.4 : 8.4) * k, ry = 9.4 * k, ang = Math.atan2(u[1], u[0]) / D2R + 90, r = ang * D2R, pt = (x, y) => P(add(c, [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)]));
        o.b.setAttribute("d", `M${pt(-rx, 0)} A${n2(rx)},${n2(ry)} ${n2(ang)} 1,0 ${pt(rx, 0)} A${n2(rx)},${n2(ry)} ${n2(ang)} 1,0 ${pt(-rx, 0)} Z`);
      },
    };
    // the demo stalker's ghillie suit: shaggy strips over the whole body (torso, arms, legs) — standing it is a walking bush,
    // lying (lie_front) a heap of grass. { type: "ghillie_suit", color? (#6b7238), tuft? } + headwear ghillie_hood
    BODY.ghillie_suit = {
      over: true,
      make: (F, a, g) => { const c = a.color || "#6b7238"; return { m: thick2(g, c, 12.5, 10.6), t: el("path", { fill: "none", stroke: a.tuft || "#8d8f4c", "stroke-width": 1.1, "stroke-linecap": "round" }, g), t2: el("path", { fill: "none", stroke: shadeC(c, 0.72), "stroke-width": 1.1, "stroke-linecap": "round" }, g) }; },
      draw: (o, J) => {
        const segs = [[J.hip, J.neck], [J.sh, J.elbow[0]], [J.elbow[0], J.hand[0]], [J.sh, J.elbow[1]], [J.elbow[1], J.hand[1]], [J.hip, J.knee[0]], [J.knee[0], J.foot[0]], [J.hip, J.knee[1]], [J.knee[1], J.foot[1]]];
        setD2(o.m, `M${P(J.hip)} L${P(J.neck)} M${P(J.sh)} L${P(J.elbow[0])} L${P(lerpP(J.elbow[0], J.hand[0], 0.8))} M${P(J.sh)} L${P(J.elbow[1])} L${P(lerpP(J.elbow[1], J.hand[1], 0.8))} M${P(J.hip)} L${P(J.knee[0])} L${P(lerpP(J.knee[0], J.foot[0], 0.9))} M${P(J.hip)} L${P(J.knee[1])} L${P(lerpP(J.knee[1], J.foot[1], 0.9))}`);
        let d1 = "", d2 = "";
        segs.forEach(([p, q], si) => { const v = sub(q, p), Lq = Math.hypot(v[0], v[1]) || 1, f = [v[0] / Lq, v[1] / Lq], n = [-f[1], f[0]], m = Math.max(2, Math.round(Lq / 3.4)); for (let k = 0; k <= m; k++) { const c = lerpP(p, q, k / m), s = (k + si) % 2 ? 1 : -1, len = 3 + ((k * 7 + si * 3) % 5) * 0.5, b = add(c, mul(n, s * 4.4)), e = add(add(b, mul(n, s * len)), mul(f, 1.2 * Math.sin(k + si))); const seg2 = `M${P(b)} L${P(e)} `; if ((k + si) % 3) d1 += seg2; else d2 += seg2; } });
        o.t.setAttribute("d", d1); o.t2.setAttribute("d", d2);
      },
    };
    // a full-body safety harness (tree stand): shoulder straps, a waist belt and leg loops in one dark colour; the tether
    // itself is the stage object tree_seat. { type: "harness", color? (#2b2b2b) }
    BODY.harness = {
      over: true,
      make: (F, a, g) => ({ s: el("path", { fill: "none", stroke: a.color || "#262826", "stroke-width": 1.15, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), b: el("path", { fill: "#9aa1a6", stroke: INK, "stroke-width": 0.35 }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", w = side ? 3.4 : 5.6, c = lerpP(J.sh, J.hip, 0.42), wb = add(J.hip, mul(u, 3));
        const lk = (i) => lerpP(J.hip, J.knee[i], 0.28);
        let d = side ? `M${P(add(J.sh, mul(perp, 2.6)))} L${P(add(c, mul(perp, 3.6)))} L${P(add(wb, mul(perp, 4)))} M${P(add(J.sh, mul(perp, -2.2)))} L${P(add(wb, mul(perp, -4)))}` : `M${P(add(J.sh, mul(perp, -2.6)))} L${P(add(c, mul(perp, -1.2)))} L${P(add(wb, mul(perp, -w)))} M${P(add(J.sh, mul(perp, 2.6)))} L${P(add(c, mul(perp, 1.2)))} L${P(add(wb, mul(perp, w)))} M${P(add(c, mul(perp, -1.4)))} L${P(add(c, mul(perp, 1.4)))}`;
        d += ` M${P(add(wb, mul(perp, -w - 0.6)))} L${P(add(wb, mul(perp, w + 0.6)))}`;
        for (const i of [0, 1]) { const p = lk(i); d += ` M${P(add(p, [-2.6, -0.6]))} Q${P(add(p, [0, 2.2]))} ${P(add(p, [2.6, -0.6]))}`; }
        o.s.setAttribute("d", d);
        const bp = add(c, mul(perp, side ? 3.6 : 0)); o.b.setAttribute("d", `M${n2(bp[0] - 0.9)},${n2(bp[1] - 0.7)} l1.8,0 l0,1.4 l-1.8,0 Z`);
      },
    };
    // a gutted red-deer hind carried over the shoulders (Day 23): { type: "deer_shoulders", color? }
    BODY.deer_shoulders = {
      over: true,
      make: (F, a, g) => ({ legs: el("path", { fill: "none", stroke: INK, "stroke-width": 1.4, "stroke-linecap": "round" }, g), b: el("path", { fill: a.color || "#8a5232", stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, g), h: el("path", { fill: a.color || "#8a5232", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", c = add(add(J.sh, mul(u, 0.6)), mul(perp, side ? -1.5 : 0)), L2 = side ? 17 : 9;
        const q = (x, y) => P(add(add(c, mul(perp, x)), mul(u, y)));
        o.b.setAttribute("d", `M${q(-L2, -1)} C${q(-L2, 5.6)} ${q(L2, 5.6)} ${q(L2, 0)} C${q(L2, -6.2)} ${q(-L2, -6.2)} ${q(-L2, -1)} Z`);
        o.legs.setAttribute("d", side ? `M${q(L2 - 3, -1)} L${q(L2 - 1, -15)} M${q(L2 - 5, -1)} L${q(L2 - 4, -14)} M${q(-L2 + 3, -1)} L${q(-L2 + 2, -16)} M${q(-L2 + 5, -1)} L${q(-L2 + 5.6, -15)}` : `M${q(-6, -2)} L${q(-7, -14)} M${q(6, -2)} L${q(7, -14)}`);
        o.h.setAttribute("d", side ? `M${q(L2, -1)} C${q(L2 + 3.4, -2)} ${q(L2 + 4.4, -7)} ${q(L2 + 3.6, -10)} C${q(L2 + 2, -10.4)} ${q(L2 + 1.4, -7)} ${q(L2 - 1, -3)} Z` : "");
      },
    };
    // ---- headwear / facewear / hair
    // the ghillie hood: the plain hood + shaggy tufts (list the same colour as the suit)
    HEADWEAR.ghillie_hood = {
      side: HEADWEAR.hood.side + " M-4,-14 L-2.4,-18.4 L-0.6,-14.4 Z M-9.4,-11.4 L-12.6,-14.6 L-7,-13.6 Z M-13,-6.4 L-17,-7 L-13.8,-2.6 Z M2.8,-14 L5,-17.6 L5.6,-13 Z M-13.2,1 L-16.8,2.6 L-12.6,4.4 Z",
      front: HEADWEAR.hood.front + " M-5.4,-13.6 L-3.6,-17.8 L-1.6,-14.4 Z M-1.8,-14.6 L0,-19 L1.8,-14.6 Z M1.6,-14.4 L3.6,-17.8 L5.4,-13.6 Z M-11.6,-8 L-15.8,-9.4 L-13,-4.6 Z M11.6,-8 L15.8,-9.4 L13,-4.6 Z",
      back: HEADWEAR.hood.back + " M-5.4,-13.6 L-3.6,-17.8 L-1.6,-14.4 Z M-1.8,-14.6 L0,-19 L1.8,-14.6 Z M1.6,-14.4 L3.6,-17.8 L5.4,-13.6 Z M-12,-6 L-16,-7.4 L-13.2,-2.6 Z M12,-6 L16,-7.4 L13.2,-2.6 Z",
      under: HEADWEAR.hood.under,
    };
    // Pell's bushy grey walrus moustache (drooping over the mouth corners): { type: "walrus", color? }
    FACEWEAR.walrus = {
      side: "M-1.2,4.4 C-1,1.8 1.6,0.8 3.8,1.4 C6,0.8 9,1.2 10.8,2.4 C11.6,3.8 11,5.6 10,6.8 C9.6,5.4 8.6,4.8 7.4,5 C6,5.2 4.8,5.6 3.6,6.2 C2.2,7 0.4,7.4 -0.6,6.6 C-1.2,6 -1.4,5.2 -1.2,4.4 Z",
      front: "M-7,5.6 C-7,2.4 -4,1.2 -1.4,1.6 C-0.6,1.7 -0.2,2 0,2.3 C0.2,2 0.6,1.7 1.4,1.6 C4,1.2 7,2.4 7,5.6 C7,7.2 6.4,8.4 5.6,8.8 C5.4,7 4.6,6 3.2,5.8 C2,5.6 0.8,5.8 0,6.2 C-0.8,5.8 -2,5.6 -3.2,5.8 C-4.6,6 -5.4,7 -5.6,8.8 C-6.4,8.4 -7,7.2 -7,5.6 Z",
      back: "",
      under: true, fill: "#bdbdb8", patch: [0.9, 0.9], mouthDy: 1.4,
    };
    // a raider's face in the shadow of the hood (with headwear hood): a translucent dark shade over the upper face
    FACEWEAR.hood_shadow = {
      side: "M-4.6,-8 C0,-9.6 6,-9.2 10.6,-6 C11.2,-3 11,0 10,2.4 C6,1 1.6,1 -3.8,2.2 C-4.8,-1 -5,-4.6 -4.6,-8 Z",
      front: "M-8.8,-7.8 C-4,-9.8 4,-9.8 8.8,-7.8 C9.6,-4 9.6,-0.6 8.6,2.4 C4,1.2 -4,1.2 -8.6,2.4 C-9.6,-0.6 -9.6,-4 -8.8,-7.8 Z",
      back: "", fill: "rgba(16,16,20,0.42)", strokeW: 0,
    };
    // round glasses with a coloured frame (Bryony's red ones): { type: "round_glasses", color? (#c8322a) } — the frame in that
    // colour, a little thicker than the ink-only `glasses`, faint lens glints
    FACEWEAR.round_glasses = {
      side: "M-0.4,-0.4 a2.8,2.8 0 1,0 5.6,0 a2.8,2.8 0 1,0 -5.6,0 Z M5.6,-0.4 a2.5,2.8 0 1,0 5,0 a2.5,2.8 0 1,0 -5,0 Z M5.2,-0.8 L5.6,-0.8 M-0.4,-0.9 L-8,-1.8",
      front: "M-6.6,-0.5 a2.9,2.9 0 1,0 5.8,0 a2.9,2.9 0 1,0 -5.8,0 Z M0.8,-0.5 a2.9,2.9 0 1,0 5.8,0 a2.9,2.9 0 1,0 -5.8,0 Z M-0.8,-0.9 L0.8,-0.9",
      back: "",
      init: (p, w) => { p.setAttribute("stroke", w.color || "#c8322a"); p.setAttribute("stroke-width", 1.15); p.setAttribute("fill", "rgba(255,255,255,0.12)"); },
    };
    // women's set v2 (one outline each): blunt_bob (Bryony — black, chin-length, a straight blunt hem and a straight fringe across
    // the brow) and tight_curls (Dora — short silver tight curls close round the head, a scalloped edge)
    HAIR.blunt_bob = {
      side: "M-11.2,6.8 C-12.8,-5.6 -7,-12.6 0.4,-12.4 C6.6,-12.2 10.8,-8.6 10.6,-3.2 L3.4,-3.4 C1.2,-3.4 -1.4,-2.6 -2.6,-0.4 C-3.4,1.8 -3.4,4.4 -3,7 C-5.8,7.8 -9,7.8 -11.2,6.8 Z",
      front: "M-11.6,7.2 C-13,-6 -7,-12.8 0,-12.8 C7,-12.8 13,-6 11.6,7.2 C10.4,7.8 8.8,7.7 8,7 C8.4,2.4 8.2,-0.8 7.6,-3.2 L-7.6,-3.2 C-8.2,-0.8 -8.4,2.4 -8,7 C-8.8,7.7 -10.4,7.8 -11.6,7.2 Z",
      back: "M-11.8,7.3 C-13,-6 -7,-12.8 0,-12.8 C7,-12.8 13,-6 11.8,7.3 C7.6,8.1 -7.6,8.1 -11.8,7.3 Z",
      lines: {
        side: "M2,-11.8 C-2,-9.8 -4.8,-5 -6.6,2.4 M7,-10.8 C5,-8 4.2,-5.4 4,-3.6 M-3,-11 C-6,-7 -8,-1 -8.8,5.4",
        front: "M0,-12.6 C-0.4,-8 -0.2,-5.4 0,-3.4 M-4.6,-12 C-6.8,-8 -8.6,-2 -9.8,4.6 M4.6,-12 C6.8,-8 8.6,-2 9.8,4.6 M-3.4,-11 L-3,-3.4 M3.4,-11 L3,-3.4",
        back: "M0,-12.6 L0,7.4 M-5,-12 C-7.4,-6 -8.4,0 -8.6,7 M5,-12 C7.4,-6 8.4,0 8.6,7",
      },
    };
    // a scalloped outline: each segment of the polyline bulges outward as a small arc (r = curl size)
    const scallop = (pts, r) => "M" + P(pts[0]) + pts.slice(1).map((p) => ` A${r},${r} 0 0,1 ${P(p)}`).join("") + " Z";
    HAIR.tight_curls = {
      side: scallop([[-9.02, 2.95], [-10.53, 0.32], [-10.9, -2.69], [-10.34, -5.89], [-8.84, -8.52], [-6.58, -10.59], [-3.76, -11.9], [-0.75, -12.28], [2.26, -11.9], [5.08, -10.78], [7.52, -8.9], [9.21, -6.45], [9.96, -3.82], [7.52, -5.14], [5.08, -5.51], [2.82, -4.95], [0.56, -4.38], [-1.5, -2.88], [-2.63, -0.44], [-3.2, 2.01], [-6.02, 3.89]], 1.6),
      front: scallop([[-9.59, 1.26], [-10.72, -1.75], [-10.72, -4.76], [-9.4, -7.58], [-7.14, -10.02], [-4.32, -11.72], [-1.32, -12.47], [1.69, -12.47], [4.7, -11.53], [7.33, -9.84], [9.4, -7.39], [10.72, -4.57], [10.72, -1.56], [9.59, 1.26], [8.08, -1.94], [5.83, -4.38], [3.01, -5.14], [0, -5.32], [-3.01, -5.14], [-5.83, -4.38], [-8.08, -1.94]], 1.6),
      back: scallop([[-9.96, 3.32], [-10.9, 0.13], [-10.9, -3.26], [-9.78, -6.26], [-7.71, -9.08], [-4.89, -11.15], [-1.69, -12.28], [1.69, -12.28], [4.89, -11.15], [7.71, -9.08], [9.78, -6.26], [10.9, -3.26], [10.9, 0.13], [9.96, 3.32], [7.33, 5.2], [3.95, 6.14], [0, 6.52], [-3.95, 6.14], [-7.33, 5.2]], 1.6),
      lines: {
        side: "M-6.4,-8.6 a0.9,0.9 0 1,1 0.2,1.4 M-2,-10.4 a0.9,0.9 0 1,1 0.2,1.4 M3,-9.8 a0.9,0.9 0 1,1 0.2,1.4 M-8.6,-4 a0.9,0.9 0 1,1 0.2,1.4 M-5.2,-5.6 a0.9,0.9 0 1,1 0.2,1.4 M6.4,-8 a0.9,0.9 0 1,1 0.2,1.4",
        front: "M-6.4,-9 a0.9,0.9 0 1,1 0.2,1.4 M-1.6,-11 a0.9,0.9 0 1,1 0.2,1.4 M3.6,-9.6 a0.9,0.9 0 1,1 0.2,1.4 M-9,-4.4 a0.9,0.9 0 1,1 0.2,1.4 M7.8,-5 a0.9,0.9 0 1,1 0.2,1.4",
        back: "M-6.4,-8.6 a0.9,0.9 0 1,1 0.2,1.4 M-1.4,-10.6 a0.9,0.9 0 1,1 0.2,1.4 M4,-9 a0.9,0.9 0 1,1 0.2,1.4 M-8,-2.6 a0.9,0.9 0 1,1 0.2,1.4 M6,-2.2 a0.9,0.9 0 1,1 0.2,1.4 M-2,2 a0.9,0.9 0 1,1 0.2,1.4 M2.6,1.4 a0.9,0.9 0 1,1 0.2,1.4",
      },
    };
    // men: low_ponytail (Jago — black hair slicked back, tied low at the nape, the tail to the shoulders) and long_plait (Ansel —
    // the long_braid outline: hair pulled back into one long plait down the back; men's name so the women's registry skips it)
    HAIR.low_ponytail = {
      side: "M-10.2,1.2 C-11.4,-8.6 -5,-12.8 0.8,-12.4 C6.2,-12.2 10.4,-9 10.4,-4.4 C7.4,-7.2 3.4,-8 -0.2,-7.6 C-3.6,-7.2 -6.6,-4.4 -7.6,-0.6 C-8,1 -8.8,2.4 -9.4,3 A10,10 0 0,1 -10.2,1.2 Z",
      front: "M-10.2,-0.4 C-11,-9.6 -5,-12.8 0,-12.8 C5,-12.8 11,-9.6 10.2,-0.4 C9,-5.6 5,-7.6 0,-7.6 C-5,-7.6 -9,-5.6 -10.2,-0.4 Z",
      back: "M-10.6,1.4 C-11.6,-9 -5,-12.8 0,-12.8 C5,-12.8 11.6,-9 10.6,1.4 C7.6,4.2 3.6,4.8 0,4.8 C-3.6,4.8 -7.6,4.2 -10.6,1.4 Z",
      under: { side: "M-9.6,0.4 C-11.8,2.4 -12.4,7 -11.6,12.6 C-11.2,14.8 -9.4,15.2 -9,13 C-9.4,8 -8.8,4.2 -7.4,2.2 Z", front: "", back: "M-2,3.6 C-2.6,7 -2.4,11 -1,14.6 C-0.4,15.6 0.4,15.6 1,14.6 C2.4,11 2.6,7 2,3.6 Z" },
      lines: { side: "M1,-12 C-3.6,-11 -7,-8 -8.8,-2.6 M5.6,-11.4 C1.4,-10.4 -2,-8.6 -4,-5.4", front: "M0,-12.8 L0,-7.8 M-5,-12 C-3.6,-9.6 -2,-8.2 -0.6,-7.8", back: "M0,-12.6 L0,4 M-5.6,-11.4 C-4.6,-5 -2.4,1 -0.8,4 M5.6,-11.4 C4.6,-5 2.4,1 0.8,4" },
    };
    HAIR.long_plait = { ...HAIR.long_braid };

    // ---- species: hawk (a Harris hawk: dark brown, chestnut wings), falcon (slate back, dark hood, pale cheek), eagle_owl (big,
    // tawny, round face disc, ear tufts, orange eyes) — bird poses / cycles (perch / stand on a glove: stage step perch; thrown
    // into the sky: go { gait: "fly" }); deer_hind (a red-deer hind, no antlers: stand graze alert look_back + gaits walk trot
    // run; pose fall → lie_dead = down in the bracken); spaniel (a liver-and-white springer: every dog pose / gait, floppy ears)
    SPECIES.hawk = { bird: true, legU: 3.6, legL: 5, bl: 18.5, bh: 11.5, lw: 1.3, body: "#5a3a24", headFill: "#4e3220", train: "#3a2618", wing: "#8a5230", wingFar: "#4a2e1c", neckLen: 4.6, neckW: 5.6, trainLen: 14, trainW: 0.8, stride: 8, crest: false, spots: false, facePatch: false,
      beak2: (F, h) => { F.beakUp.setAttribute("d", "M2.3,-1.4 C4.4,-1.6 5.8,-0.4 5.4,1.6 L4.6,0.6 L2.5,1 Z"); F.beakUp.setAttribute("fill", "#2d2e30"); F.beakLo.setAttribute("d", "M2.4,0.8 L4.4,0.9 L2.4,1.7 Z"); F.beakLo.setAttribute("fill", "#2d2e30"); el("path", { d: "M2,-1.6 L3.1,-1.7 L3.2,0.6 L2.2,0.8 Z", fill: "#f0c23a", stroke: "none" }, h); el("circle", { cx: 1, cy: -0.55, r: 1.05, fill: "#d9a43a" }, h); h.appendChild(F.eye.p); } };
    SPECIES.falcon = { bird: true, legU: 3.2, legL: 4.6, bl: 16, bh: 10.4, lw: 1.2, body: "#d9d2c0", headFill: "#3c4654", train: "#4f5a6b", wing: "#59667a", wingFar: "#3f4a5a", neckLen: 4, neckW: 5.2, trainLen: 12, trainW: 0.7, stride: 7.5, crest: false, spots: false, facePatch: false,
      beak2: (F, h) => { F.beakUp.setAttribute("d", "M2.3,-1.3 C4.2,-1.5 5.4,-0.4 5,1.4 L4.3,0.6 L2.5,1 Z"); F.beakUp.setAttribute("fill", "#2d2e30"); F.beakLo.setAttribute("d", "M2.4,0.8 L4.2,0.9 L2.4,1.6 Z"); F.beakLo.setAttribute("fill", "#2d2e30"); el("path", { d: "M-0.6,0.6 C0.4,0.4 1.8,0.8 2.2,2.4 C1,3 -0.2,2.6 -0.6,0.6 Z", fill: "#f2eee2", stroke: "none" }, h); el("circle", { cx: 1, cy: -0.55, r: 1.05, fill: "#f0c23a" }, h); h.appendChild(F.eye.p); } };
    SPECIES.eagle_owl = { bird: true, legU: 3.6, legL: 4.2, bl: 20, bh: 17, lw: 1.6, body: "#a8763e", headFill: "#a8763e", train: "#7a5228", wing: "#8a5e30", wingFar: "#6a4622", neckLen: 2.6, neckW: 9, trainLen: 9, trainW: 0.9, stride: 8, crest: false, spots: false, facePatch: false,
      beak2: (F, h) => { F.beakUp.setAttribute("d", "M3.4,0.6 C4.6,0.8 5,2 4.2,3 L3.2,2 Z"); F.beakUp.setAttribute("fill", "#2d2e30"); F.beakLo.setAttribute("d", ""); el("path", { d: "M-4.2,-2 C-5.6,-4.4 -4.4,-7.6 -3.4,-8.4 C-2.8,-6.6 -1.8,-5.2 -0.8,-4.4 Z M2.6,-4.6 C3.4,-6.2 3.6,-8.4 3,-9.4 C4.8,-8.6 6,-6.2 5.4,-3.6 Z", fill: "#5a3a20", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, h); el("path", { d: ell(1.4, 0.2, 5.6, 4.8), fill: "#a8763e", stroke: INK, "stroke-width": 0.9 }, h); el("path", { d: ell(2.4, 0.4, 3.8, 3.6), fill: "#d8b07a", stroke: "none" }, h); el("circle", { cx: 2.2, cy: -0.4, r: 1.5, fill: "#f08a1a", stroke: INK, "stroke-width": 0.35 }, h); el("circle", { cx: 4.6, cy: -0.2, r: 1.3, fill: "#f08a1a", stroke: INK, "stroke-width": 0.35 }, h); F.eye.p.setAttribute("cx", 2.3); h.appendChild(F.eye.p); el("ellipse", { cx: 4.7, cy: -0.2, rx: 0.55, ry: 0.65, fill: INK }, h); h.appendChild(F.beakUp); } };
    // the red-deer hind: long legs, a long neck, big ears, a pale rump patch, a short tail
    SPECIES.deer_hind = { legU: 20, legL: 22, bl: 50, bh: 19, lw: 2.4, body: "#8a5232", head: "#8a5232", neckLen: 21, neckW: 7.4, stride: 60, waist: -1.4,
      head2: (F, h, col, eye) => {
        const g = el("g", { transform: "scale(1.55)" }, h);
        F.ears.push(el("path", { d: "M-2.2,-2.6 C-4.6,-6.4 -4.2,-9.6 -2.4,-10.4 C-1,-8.6 -0.6,-5.6 -0.8,-2.8 Z", fill: col, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g));
        el("path", { d: "M-3.6,-1.6 C-3.4,-4.4 -0.6,-5 1.6,-4.2 C4,-3.2 7,-0.8 9,1.2 C9.8,2.2 9.2,3.4 8,3.4 L4,3.6 C1.2,3.6 -2.6,2.8 -3.6,0.8 Z", fill: col, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
        el("path", { d: "M7.6,1.2 C8.6,1.4 9.2,2.2 8.6,3 L7.4,3.2 Z", fill: "#2a2220" }, g);
        el("path", { d: "M0.4,-4.4 C-0.6,-7 0.4,-9 1.6,-9.6 C2.2,-7.8 2,-5.6 1.4,-4 Z", fill: shadeC(col, 0.85), stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
        F.eye = eye(); g.appendChild(F.eye.e); F.eye.e.setAttribute("transform", "translate(1.8,-1.4) scale(0.7)");
      },
      tail2: (F, tb) => {
        if (!F._rump) { F._rump = el("path", { fill: "#eadfc6", stroke: "none" }, null); F.g.insertBefore(F._rump, F.nearLegs[0]); }
        F._rump.setAttribute("d", ell(tb[0] + 2.4, tb[1] + 4.4, 3.2, 5.2));
        F.tail.setAttribute("d", `M${P(tb)} L${P(add(tb, [-1.8, 4.2]))}`); F.tailTip.setAttribute("d", "");
      } };
    // a springer spaniel: white with a liver saddle and head, long floppy ears, a short docked tail
    SPECIES.spaniel = { legU: 7.6, legL: 8, bl: 25, bh: 11, lw: 2.1, body: "#f2eee4", head: "#6b3a22", saddle: "#6b3a22", neckLen: 7.6, neckW: 5.6, stride: 32, waist: -1.4,
      head2: (F, h, col, eye) => {
        el("path", { d: "M-4.2,0.4 C-4.8,-3.6 -2,-5.4 1.2,-5 C3.6,-4.6 5,-3.2 6.2,-1.8 L9.6,-0.6 C10.4,0.2 10,1.6 8.8,1.6 L3.6,2.4 C0.6,3.2 -3.4,3.4 -4.2,0.4 Z", fill: col, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, h);
        el("path", { d: "M5.2,-1.4 L9.2,-0.4 C9.8,0.2 9.6,1.2 8.8,1.3 L5,1.8 Z", fill: "#f2eee4", stroke: "none" }, h);
        el("circle", { cx: 9.7, cy: 0.1, r: 0.9, fill: INK }, h);
        F.ears.push(el("path", { d: "M-1.6,-3.6 C-4.4,-3.6 -5.4,-0.2 -4.8,3.6 C-4.4,5.8 -2.4,6 -1.6,4.2 C-1,2 -0.6,-0.8 -1.6,-3.6 Z", fill: col, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, h));
        F.eye = eye(); F.eye.e.setAttribute("transform", "translate(1.8,-2) scale(0.95)");
      },
      tail2: (F, tb, tsw, t) => { const w = 2.4 * Math.sin(t * 9 + hash(F.id) % 5); F.tail.setAttribute("d", `M${P(tb)} L${P(add(tb, [-4.2, -2.4 + w]))}`); F.tailTip.setAttribute("d", ""); } };
    // H2-E033 (2026-11-11): Vale's black Labrador — the spaniel's build a size up, solid black, shorter ears high on the head,
    // a thick "otter" tail that tapers and wags low (no docked stub); muzzle a touch longer. species: "labrador", `color` = coat.
    SPECIES.labrador = { ...SPECIES.spaniel, legU: 8.2, legL: 8.8, bl: 27, bh: 11.6, lw: 2.3, body: "#1f1d1c", head: "#1f1d1c", saddle: "#1f1d1c", neckLen: 7.8, neckW: 6, stride: 34,
      head2: (F, h, col, eye) => {
        el("path", { d: "M-4.4,0.6 C-5,-3.6 -2,-5.6 1.4,-5.2 C3.8,-4.8 5.2,-3.4 6.6,-2 L10.4,-0.8 C11.2,0 10.8,1.8 9.6,1.8 L3.8,2.6 C0.6,3.4 -3.6,3.6 -4.4,0.6 Z", fill: col, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, h);
        el("circle", { cx: 10.5, cy: -0.1, r: 1, fill: "#0c0b0b" }, h);
        F.ears.push(el("path", { d: "M-1.4,-4 C-3.8,-4.2 -4.8,-1.6 -4.4,1.4 C-4.1,3 -2.6,3.2 -1.9,2 C-1.2,0.4 -0.6,-1.8 -1.4,-4 Z", fill: shadeC(col, 1.6), stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, h));
        F.eye = eye(); F.eye.e.setAttribute("transform", "translate(2,-2) scale(0.95)");
      },
      tail2: (F, tb, tsw, t) => {
        const w = 2.8 * Math.sin(t * 8 + hash(F.id) % 5), tip = add(tb, [-7.4, 2.2 + w]), mid = add(tb, [-3.8, -0.6 + w * 0.4]);
        F.tail.setAttribute("d", `M${P(tb)} Q${P(mid)} ${P(tip)}`); F.tail.setAttribute("stroke-width", 2.6); F.tailTip.setAttribute("d", "");
      } };
    // generic animal poses: fall (legs buckling under, head dropping) and lie_dead (on its side in the bracken: legs out stiff,
    // head flat, eye shut)
    APOSE.fall = () => ({ legs: [{ a: 34, k: 86 }, { a: 22, k: 74 }, { a: -12, k: -44 }, { a: -18, k: -52 }], neck: 4, tilt: 9, tail: -0.3 });
    APOSE.lie_dead = () => ({ legs: [{ a: 0, k: 0 }, { a: 0, k: 0 }, { a: 0, k: 0 }, { a: 0, k: 0 }], neck: -4, lie: true, dead: true });
    H2_E024 = { ARROW, BOWS, bowGeo, arrowD, arrowEls, setArrow, drawPose, dirOf, angOf, nrm };
  }

  const H2_E025 = {};