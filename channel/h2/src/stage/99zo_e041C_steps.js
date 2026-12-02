  // ================================================================ H2-E041 ENGINE PASS C (stage, motion 54, 2026-12-02)
  // guide/cast-items.md "H2-E041 pass C — inhaler, radio talk, standing brace, child on the hip (motion 54)". Rig side: rig/99zo_e041C_props.js.
  // Steps (on the actor; new keys draw at any motion level, the changed `brace` only at motion ≥ 54):
  //   puff: true | <s> | { dur? (1.6), exhale? (true) } — the inhaler (hand 1, `prop: "inhaler"` given if it holds none) raised to the lips
  //     (pose inhaler_puff), a press at +0.5 s = a small mist puff at the mouthpiece, the breath held, back to the pose held before at the end
  //     (+ a faint exhale from the mouth). The puffer must hold no other prop in hand 1 at t (a held weapon is swapped for the inhaler).
  //   radio_talk: true | <s> | { dur? (2), say? (true) } — the walkie-talkie (hand 1; `prop: "walkie"` given when it holds no radio) keyed at
  //     the mouth (pose radio_talk): its red TX light on while the mouth talks (`say` for the dur, unless a say is already written), released,
  //     back to the pose held before.
  //   brace (motion ≥ 54): a `brace` step with no pose of its own on a STANDING figure (held pose `stand` / none) takes the standing ready
  //     stance — pose `brace` (a gun in hand: `ready`) — instead of holding the plain stand. Below 54 a brace holds the pose it had, as before.
  // Frame hook `e41c_fx` (order 60): the mist / exhale puffs (on top of the figure, in its frame) and the radio light. H2Stage.E041C.events(S)
  // → [{ T, kind: "inhaler-puff" | "radio-key" | "radio-unkey", actor, x }] for foley.
  {
    const hid41c = (o, k, v) => { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); return v; };
    const RADIOS41C = new Set(["walkie", "handset", "radio"]);
    const GUN41C = (type) => !!(H.GUN && H.GUN[type]);
    const propType41c = (p) => (typeof p === "string" ? p : p && p.type) || null;
    // the prop in hand 1 just before t (actor field, then its prop steps)
    const propBefore41c = (A, t) => { let p = A.prop ?? null; for (const s of A.do || []) { if (s.t >= t) break; if (s.prop !== undefined) p = s.prop; } return propType41c(p); };
    const durOf = (v, d) => (typeof v === "number" && v > 0 ? v : v && typeof v === "object" && v.dur > 0 ? v.dur : d);
    const STAND41C = new Set(["stand", "idle"]);
    const propObjBefore41c = (A, t) => { let p = A.prop ?? null; for (const s of A.do || []) { if (s.t >= t) break; if (s.prop !== undefined) p = s.prop; } return p; };
    // the arms of `arms` on the pose held (seated, kneeling …: { base: held, arms }); a standing figure takes the whole pose
    //   (the hand targets move with the head: a seated / kneeling head is lower; seen from behind the hand comes up beside the head)
    function armsOn41c(held, arms) {
      if (held == null || (typeof held === "string" && STAND41C.has(held))) return arms;
      try {
        const P = poseOf(held), J = joints(P), A0 = POSE[arms](), J0 = joints(A0), side = !P.view || P.view === "side";
        const d = [J.head.c[0] - J0.head.c[0], J.head.c[1] - J0.head.c[1]];
        const out = A0.arms.map((ar) => (ar.ik ? { ...ar, ik: side ? [ar.ik[0] + d[0], ar.ik[1] + d[1]] : [J.head.c[0] + Math.sign(ar.ik[0] - J0.head.c[0]) * 7, J.head.c[1] + 6] } : ar));
        return { ...P, arms: out };
      } catch (e) { return arms; }
    }
    function pre41c(S) {
      for (const A of S.list) {
        if (!A || !A.spec || !Array.isArray(A.do) || A.spec.kind === "animal") continue;
        const has = A.do.some((q) => q && (q.puff || q.radio_talk || (S.m54 && q.brace !== undefined && q.brace !== false && q.brace !== null)));
        if (!has) continue;
        const add = [], fx = [];
        const src = A.do.slice().sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
        const poseWritten = (t0, t1) => src.some((q) => q && q.t > t0 + 1e-6 && q.t <= t1 && (q.pose !== undefined || q.cycle !== undefined || q.go));
        A.do = A.do.map((q) => {
          if (!q) return q;
          const t = q.t ?? 0;
          if (q.puff) {
            const P = q.puff, dur = Math.max(1, durOf(P, 1.6)), { puff, ...rest } = q, back = poseBefore(A, t);
            if (rest.pose === undefined) { rest.pose = armsOn41c(back, "inhaler_puff"); if (rest.blend === undefined) rest.blend = 0.35; }
            if (rest.prop === undefined && propBefore41c(A, t) !== "inhaler") rest.prop = "inhaler";
            fx.push({ kind: "puff", t0: t + 0.5, dur: 0.75 });
            if (!(P && P.exhale === false)) fx.push({ kind: "exhale", t0: t + dur - 0.15, dur: 0.7 });
            if (!poseWritten(t, t + dur)) add.push({ t: +(t + dur - 0.4).toFixed(3), pose: back || "stand", blend: 0.4 });
            return rest;
          }
          if (q.radio_talk) {
            const R = q.radio_talk, dur = Math.max(0.4, durOf(R, 2)), { radio_talk, ...rest } = q, back = poseBefore(A, t);
            const pr0 = propObjBefore41c(A, t), h0 = !!(pr0 && typeof pr0 === "object" && pr0.hand === 0 && RADIOS41C.has(pr0.type)); // a radio held in hand 0
            if (rest.pose === undefined) { rest.pose = armsOn41c(back, h0 ? "radio_talk0" : "radio_talk"); if (rest.blend === undefined) rest.blend = 0.3; }
            if (rest.prop === undefined && !RADIOS41C.has(propType41c(pr0))) rest.prop = "walkie";
            const said = rest.say !== undefined || src.some((r) => r && r !== q && r.say && r.t >= t - 0.1 && r.t < t + dur);
            if (!(R && R.say === false) && !said) add.push({ t: +(t + 0.25).toFixed(3), say: dur });
            fx.push({ kind: "key", t0: t + 0.2, dur: dur + 0.1 });
            if (!poseWritten(t, t + dur + 0.6)) add.push({ t: +(t + dur + 0.45).toFixed(3), pose: back || "stand", blend: 0.35 });
            return rest;
          }
          if (S.m54 && q.brace !== undefined && q.brace !== false && q.brace !== null && q.pose === undefined && !(q.brace && typeof q.brace === "object" && q.brace.pose)) {
            if (A.spec.kind === "zombie" || A.seat || A.ride || q.go) return q;
            const p0 = poseBefore(A, t), pn = typeof p0 === "string" ? p0 : null;
            if (!(pn == null || STAND41C.has(pn))) return q;
            const b = q.brace && typeof q.brace === "object" ? q.brace : { ...(typeof q.brace === "number" ? { dur: q.brace } : {}) };
            return { ...q, brace: { ...b, pose: GUN41C(propBefore41c(A, t + 1e-4) || propType41c(q.prop)) ? "ready" : "brace" } };
          }
          return q;
        });
        if (add.length) A.do = [...A.do, ...add].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
        if (fx.length) hid41c(A, "_e41c", fx);
      }
    }
    HOOKS.onMount("e41c_steps", { pre: pre41c });

    // ---- the puffs and the radio light (drawn after the figures, in each figure's own frame)
    const MIST41C = [[0, 0, 1], [-1.6, -1.2, 0.8], [-1.2, 1.4, 0.75], [1.4, -1.6, 0.7], [-2.8, 0.2, 0.6], [0.8, 1.8, 0.55]];
    const f2 = (v) => (Math.round(v * 100) / 100).toString();
    function mistD(c, u, k, out) { // cloud of circles about c growing with u (k = size)
      let d = "";
      MIST41C.forEach(([dx, dy, w], i) => {
        const r = k * (0.9 + 2.6 * u) * w, x = c[0] + dx * (0.6 + 1.6 * u) * k + out[0] * u * 3 * k, y = c[1] + dy * (0.6 + 1.6 * u) * k + out[1] * u * 3 * k - 0.6 * u * k * i * 0.3;
        d += `M${f2(x - r)},${f2(y)} a${f2(r)},${f2(r)} 0 1,0 ${f2(2 * r)},0 a${f2(r)},${f2(r)} 0 1,0 ${f2(-2 * r)},0 `;
      });
      return d;
    }
    HOOKS.onFrame("e41c_fx", (S, t) => {
      for (const A of S.list) {
        const FX = A && A._e41c; if (!FX || !A.F || !A.F.g || !A.J) continue;
        const ta = aClock(A, t), J = A.J;
        let E = A.F._e41cG;
        if (!E) { const g = el("g", {}, A.F.g); E = A.F._e41cG = { g, puff: el("path", { fill: "#f4f8fb", stroke: "#a9b6bf", "stroke-width": 0.35, opacity: 0 }, g) }; }
        else if (E.g.parentNode === A.F.g && A.F.g.lastChild !== E.g) A.F.g.appendChild(E.g); // stay on top of the figure
        let d = "", op = 0;
        for (const P of FX) {
          if (P.kind === "key") continue;
          const u = (ta - P.t0) / P.dur; if (!(u >= 0 && u < 1)) continue;
          if (P.kind === "puff") {
            const h = J.hand[1]; if (!h) continue;
            d += mistD([h[0] - 4.6, h[1] + 0.4], u, 1, [-0.4, -0.5]); op = Math.max(op, 0.9 * Math.pow(1 - u, 1.3));
          } else if (J.view !== "back" && J.head) {
            const a = (J.head.ang || 0) * Math.PI / 180, mo = J.view === "front" ? [0, 5.6] : [9.4, 5], m = [J.head.c[0] + mo[0] * Math.cos(a) - mo[1] * Math.sin(a), J.head.c[1] + mo[0] * Math.sin(a) + mo[1] * Math.cos(a)];
            d += mistD([m[0] + (J.view === "front" ? 0 : 2.5 + 5 * u), m[1] - 1 - 2 * u], u, 0.7, [J.view === "front" ? 0 : 1, -0.4]); op = Math.max(op, 0.55 * (1 - u));
          }
        }
        E.puff.setAttribute("d", d); E.puff.setAttribute("opacity", d ? f2(op) : 0);
        // the radio's red TX light while keyed
        const pr = A.F.prop, keyed = FX.some((P) => P.kind === "key" && ta >= P.t0 && ta < P.t0 + P.dur);
        if (pr && pr.g && (pr.type === "walkie" || pr.type === "radio")) {
          if (!pr.g.__led41c) { if (!keyed) continue; pr.g.__led41c = el("circle", { cx: pr.type === "walkie" ? 0.1 : 0.2, cy: pr.type === "walkie" ? -8 : -7.6, r: 1, fill: "#ff3b30", stroke: "#111", "stroke-width": 0.3, opacity: 0 }, pr.g); }
          pr.g.__led41c.setAttribute("opacity", keyed ? 1 : 0);
        }
      }
    }, 60);

    window.H2Stage = window.H2Stage || {};
    window.H2Stage.E041C = {
      events(S) {
        const out = [];
        for (const A of (S && S.list) || []) for (const P of A._e41c || []) {
          const x = A.cur && Number.isFinite(A.cur.x) ? A.cur.x : A.x;
          if (P.kind === "puff") out.push({ T: P.t0, kind: "inhaler-puff", actor: A.key, x });
          else if (P.kind === "key") { out.push({ T: P.t0, kind: "radio-key", actor: A.key, x }); out.push({ T: P.t0 + P.dur, kind: "radio-unkey", actor: A.key, x }); }
        }
        return out.sort((a, b) => a.T - b.T);
      },
    };
  }
