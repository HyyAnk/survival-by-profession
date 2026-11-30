  // ================================================================ H2-E037 ENGINE PASS D1 · HANGING FROM THE SCISSOR LIFT'S EDGE (2026-11-30)
  // No motion level: new step names only — a shot that uses none of them draws exactly as before. Guide: set-pieces.md "H2-E037 pass D".
  // The Day-0 opening (05:59, 9 m up on the yellow `scissor_lift`): the jolt throws you both against the end rail (pass C `knock` steps),
  // your boots skid off the edge and you hang by your fingers, he leans over the rail snapping at your knuckles, you grab his vest and pull,
  // he goes over your head and falls the nine metres, you haul yourself back over the rail. Riders (`ride: "<lift id>"`, a deck seat) only;
  // every point is an EDGE-LOCAL point of the lift (a = metres outward from the end edge of the platform, h = metres above the deck, w =
  // metres across), mapped through the lift's own geometry each frame — the hands stay locked on the edge through the rise / sink, sway,
  // shake and jolt. Side view: the two END edges of a lift at |yaw| ≲ 40° (the platform's long side to the camera).
  //  · hero step `hang: true | { side?: "end" | "end0" (default the end nearer to him), from?: "slip" (default: boots skid out under the end
  //    rail, falls onto the deck, slides out feet first, the fingers catch the edge) | "already" (hanging from t), dur? (slip 0.85), lat? (m
  //    across, default his seat's v), kick? (true: legs kicking; false = dangling), swing? (1: the catch swing ×), expr? ("terrified") }` — he
  //    hangs below the deck: arms up, the body a pendulum under the hands (the catch swing, the lift's sway, the kicks), the lift sways
  //    with the weight (a sway impulse added at the catch). One actor throughout.
  //  · `hang_regrip: { hand? (1), dur? (0.8) }` — one hand slips off, flails, slaps back onto the edge a little further along.
  //  · `hang_grab: { target, hand? (1), dur? (0.3) }` — a one-arm chin-up, the free hand closes on the target's vest (his chest) and holds.
  //  · `pull_over: { target? (the grabbed one), dur? (0.9), drop_to?: [x, y] (the floor point under the lying body's hip, stage px; default 1.1 m out from the
  //    edge, 0.45 m nearer the camera), puff? (true) }` — the yank: the target slides out head-first over the mid rail past your head, falls with gravity
  //    the full height (≈ 1.4 s from 9 m), turning, arms and legs flailing, lands on its back with a dust puff and lies still, eyes closed.
  //    The hero ducks aside, the lift lurches with the weight gone, his hand comes back to the edge.
  //  · `mantle: { dur? (2.2), expr? ("determined") }` — back over the end rail: a hand to the top rail, the pull, a boot onto the deck lip,
  //    standing outside the rail, hips over the top rail, a leg over, down onto the deck inside (his deck place after = the end, 0.35 m in;
  //    his facing held toward the platform until his next `face` step).
  //  · attacker step `lean_over_rail: true | { side? (the hanger's end), dur? (0.45), snap? (true: the jaw snapping at the knuckles),
  //    hip? (0.88 m), lean? (128°), lat? }` — he lunges to the end rail and leans out over the mid rail (under the top rail), head down at your
  //    knuckles, hands clawing at your fingers, jaw snapping. His fall is written by the hero's `pull_over` (no step of his own).
  // Foley (H2Stage.E037C.events chains H2Stage.HANG37.events, existing kit groups): climb-metal (boots skid / grip / regrip / mantle),
  // lift-jolt-clank (the hands slap onto the edge, the body over the rail), sl-snarl (the snaps), boost-grunt (the chin-up, the yank),
  // swish-heavy (the body going past), fall-<surface> (the landing); the lift's own rail-rattle comes from the sway impulses.
  {
    const X = E37A, LIFT = X.LIFT, f1 = X.f1;
    const sm = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
    const lerp2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const STEPS = ["hang", "hang_regrip", "hang_grab", "pull_over", "mantle", "lean_over_rail"];
    const hidD = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const warnD = (S, m) => { (S._clwarn || hidD(S, "_clwarn", [])).push("hang (E037 pass D): " + m); };
    const optOf = (v) => (v === true ? {} : v && typeof v === "object" ? v : {});
    const uvOf = (A) => { const nm = String(A.seat || "deck").split("@"); return nm[0] === "deck" ? [nm[1] != null ? +nm[1] : 0.5, nm[2] != null ? +nm[2] : 0.5] : [0.5, 0.5]; };
    // ---------------------------------------------------------------- the edge frame
    // EP: an edge-local point (a out from the end edge, h above the deck, w across in metres) → { p: stage px, s: figure scale there }
    function EP(S, o, t, e, a, h, w, G) { G = G || LIFT.geo(S, o, t); const P3 = G.W([e * (G.len / 2 + a), G.H + h, w]); return { p: X.pj(S, P3), s: X.sAt(P3) }; }
    // the screen-x sign of "toward the platform" (−a) at that end
    function faceIn(S, o, e) { const G = LIFT.geo(S, o, 0); return Math.sign(EP(S, o, 0, e, -1, 0, 0, G).p[0] - EP(S, o, 0, e, 0, 0, 0, G).p[0]) || -e; }
    // ---------------------------------------------------------------- a side-view skeleton from stage points (the climb pass's model)
    function bJ(R, hs, f, Hp, lean, hd, ft, o) {
      o = o || {};
      const rel = (p) => [((p[0] - R[0]) / hs) * f, (p[1] - R[1]) / hs];
      const hip = rel(Hp), a = lean * D2R, up = [Math.sin(a), -Math.cos(a)];
      const neck = [hip[0] + up[0] * 30, hip[1] + up[1] * 30], sh = [hip[0] + up[0] * 27, hip[1] + up[1] * 27];
      const J = { view: "side", hip, neck, sh, up, knee: [], foot: [], toe: [], elbow: [], hand: [], air: o.air !== false };
      for (let i = 0; i < 2; i++) {
        const tg = rel(ft[i]); const [k, fo] = H.ik(hip, tg, 23, 23, (o.legPref && o.legPref[i]) || "fwd");
        const d = [fo[0] - k[0], fo[1] - k[1]], L = Math.hypot(d[0], d[1]) || 1, dn = [d[0] / L, d[1] / L], pk = o.point ? o.point[i] || 0 : 0;
        let td = [dn[1] * (1 - pk) + dn[0] * pk, -dn[0] * (1 - pk) + dn[1] * pk]; const tl = Math.hypot(td[0], td[1]) || 1; td = [td[0] / tl, td[1] / tl];
        J.knee.push(k); J.foot.push(fo); J.toe.push([fo[0] + td[0] * 4.2, fo[1] + td[1] * 4.2]);
      }
      for (let i = 0; i < 2; i++) { const tg = rel(hd[i]); const [e, h] = H.ik(sh, tg, 15, 14, (o.armPref && o.armPref[i]) || (tg[1] < sh[1] - 6 ? "back" : "down")); J.elbow.push(e); J.hand.push(h); }
      J.head = { c: [neck[0] + up[0] * 9.5 - (o.headBack || 0), neck[1] + up[1] * 9.5], ang: lean * 0.5 + (o.headAng || 0) };
      return J;
    }
    // an airborne body (figure units, hip at hipU): torso at lean b (deg), arms / legs flung by phase ph
    function airJ(hipU, b, ph, k) {
      const a = b * D2R, up = [Math.sin(a), -Math.cos(a)], rot = (v, d) => { const r = d * D2R, c = Math.cos(r), s = Math.sin(r); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
      const add = (p, v, m) => [p[0] + v[0] * m, p[1] + v[1] * m];
      const hip = hipU, neck = add(hip, up, 30), sh = add(hip, up, 27), dn = [-up[0], -up[1]];
      const J = { view: "side", hip, neck, sh, up, knee: [], foot: [], toe: [], elbow: [], hand: [], air: true };
      for (let i = 0; i < 2; i++) {
        const sg = i ? 1 : -1, th = rot(dn, sg * (12 + 22 * k * Math.sin(ph * 1.3 + i * 2.1)) - 6), kn = add(hip, th, 23);
        const sn = rot(th, -(18 + 40 * k * (0.5 + 0.5 * Math.sin(ph * 1.7 + i * 1.4)))), fo = add(kn, sn, 23), tdir = rot(sn, -60);
        J.knee.push(kn); J.foot.push(fo); J.toe.push(add(fo, tdir, 4.2));
      }
      for (let i = 0; i < 2; i++) {
        const sg = i ? 1 : -1, ua = rot(up, sg * (70 + 55 * k * Math.sin(ph * 2.2 + i * 1.9)) + 15), el = add(sh, ua, 15), fa = rot(ua, sg * (25 + 30 * k * Math.sin(ph * 2.9 + i))), hd = add(el, fa, 14);
        J.elbow.push(el); J.hand.push(hd);
      }
      J.head = { c: add(neck, up, 9.5), ang: b * 0.5 };
      return J;
    }
    const keyAt = (K, u) => { let i = 0; while (i < K.length - 2 && u > K[i + 1].u) i++; const k0 = K[i], k1 = K[i + 1] || k0; return { k0, k1, w: k1 === k0 ? 0 : sm((u - k0.u) / Math.max(1e-6, k1.u - k0.u)) }; };
    // ---------------------------------------------------------------- mount: the steps → plans
    HOOKS.onMount("e037d_hang", {
      pre(S) {
        if (S._hg37d) return;
        const uses = (S.list || []).some((A) => (A.do || []).some((q) => q && STEPS.some((k) => q[k] != null)));
        if (!uses) return; hidD(S, "_hg37d", true);
        const lifts = (S.objs || []).filter((x) => x.o.type === "scissor_lift").map((x) => x.o);
        const liftOf = (A) => lifts.find((o) => o.id === A.ride) || null;
        const swayAdd = new Map(), heroes = [], leaners = [];
        const addSway = (o, k) => { if (!swayAdd.has(o)) swayAdd.set(o, []); swayAdd.get(o).push(k); };
        for (const A of S.list || []) {
          const steps = (A.do || []).filter((q) => q && STEPS.some((k) => q[k] != null)); if (!steps.length) continue;
          const o = liftOf(A); if (!o) { warnD(S, `${A.key}: ${STEPS.filter((k) => steps.some((q) => q[k] != null)).join(" / ")} needs the actor riding a scissor_lift (ride: "<lift id>", seat "deck@u@v")`); continue; }
          if (Math.abs((((o.yaw ?? 0) % 180) + 180) % 180 - 0) > 40 && Math.abs((((o.yaw ?? 0) % 180) + 180) % 180 - 180) > 40) warnD(S, `${A.key}: lift ${o.id} yaw ${o.yaw}: the end edges are seen end-on — the hang is built side-on (|yaw| ≲ 40°)`);
          const uv = uvOf(A), len = o.len ?? 2.6, wide = o.wide ?? 1.15, span = Math.max(0.5, len - 0.5);
          const hq = steps.find((q) => q.hang != null), lq = steps.find((q) => q.lean_over_rail != null);
          if (hq && lq) { warnD(S, `${A.key}: both hang and lean_over_rail — one actor is either the hanger or the leaner`); }
          if (hq) {
            const Hh = optOf(hq.hang), t0 = hq.t ?? 0, u0 = X.kv(A.deck, t0, uv[0]);
            const e = Hh.side === "end" ? 1 : Hh.side === "end0" ? -1 : u0 >= 0.5 ? 1 : -1;
            const lx = (u0 - 0.5) * span, aS = Math.min(-0.2, e * lx - len / 2), from = Hh.from === "already" ? "already" : "slip", dur = from === "slip" ? Hh.dur ?? 0.85 : 0;
            const P = { A, o, e, w: Hh.lat ?? (uv[1] - 0.5) * (wide - 0.35), t0, from, dur, aS, tCatch: from === "slip" ? t0 + 0.72 * dur : t0, kick: Hh.kick !== false, swing: Hh.swing ?? 1, expr: Hh.expr ?? "terrified", imp: [], regrips: [], grab: null, pull: null, mantle: null, tEnd: 1e9, f: faceIn(S, o, e) };
            if (from === "slip") { P.imp.push([P.tCatch, 0.24 * P.swing]); addSway(o, [+P.tCatch.toFixed(3), 0.16, 2.4]); }
            for (const q of steps) {
              const t = q.t ?? 0;
              if (q.hang_regrip != null) { const R = optOf(q.hang_regrip); P.regrips.push({ t0: t, hand: R.hand ?? 1, dur: R.dur ?? 0.8 }); P.imp.push([t + 0.1, 0.12]); addSway(o, [+t.toFixed(3), 0.07, 1.6]); }
              if (q.hang_grab != null) { const R = optOf(q.hang_grab); P.grab = { t0: t, hand: R.hand ?? 1, dur: R.dur ?? 0.3, target: R.target }; P.imp.push([t, -0.08]); }
              if (q.pull_over != null) { const R = optOf(q.pull_over); P.pull = { tp: t, dur: R.dur ?? 0.9, target: R.target || (P.grab && P.grab.target), drop: Array.isArray(R.drop_to) ? R.drop_to : null, puff: R.puff !== false }; P.pull.tr = t + 0.45 * P.pull.dur; }
              if (q.mantle != null) { const R = optOf(q.mantle); P.mantle = { t0: t, dur: R.dur ?? 2.2, expr: R.expr ?? "determined" }; P.tEnd = t + P.mantle.dur; addSway(o, [+(t + 0.45 * P.mantle.dur).toFixed(3), 0.07, 1.6]); }
            }
            if (P.pull && !P.grab) { P.grab = { t0: P.pull.tp - 0.3, hand: 1, dur: 0.25, target: P.pull.target }; }
            if (P.pull) { P.imp.push([P.pull.tr, -0.26]); addSway(o, [+P.pull.tr.toFixed(3), 0.2, 2.6]); }
            if (P.mantle) {
              const uE = clamp(((e * (len / 2 - 0.35)) / span) + 0.5, 0.04, 0.96);
              const K = Array.isArray(A.deck) ? A.deck.filter((k) => k[0] < t0) : [[0, u0]];
              const after = Array.isArray(A.deck) ? A.deck.filter((k) => k[0] > P.tEnd) : [];
              const tS = Math.max(P.mantle.t0 + 0.05, P.tEnd - 0.4); // the rider's own place + pose already there while the mantle blends out into it
              A.deck = K.concat([[+tS.toFixed(3), uE], [+P.tEnd.toFixed(3), uE]], after);
              if (!(A.do || []).some((q) => q && q.pose != null && (q.t ?? 0) >= tS - 1e-6)) A.do = (A.do || []).concat([{ t: +tS.toFixed(3), pose: "stand", blend: 0.01 }]).sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
              const nf = (A.do || []).find((q) => q && q.face != null && (q.t ?? 0) > P.tEnd); P.faceUntil = nf ? nf.t : 1e9;
            }
            if (steps.some((q) => (q.hang_regrip != null || q.hang_grab != null || q.pull_over != null || q.mantle != null) && (q.t ?? 0) < t0)) warnD(S, `${A.key}: a hang_* / pull_over / mantle step before its hang`);
            hidD(A, "_hg37", P); heroes.push(P);
          } else if (steps.some((q) => q.hang_regrip != null || q.hang_grab != null || q.pull_over != null || q.mantle != null)) warnD(S, `${A.key}: hang_regrip / hang_grab / pull_over / mantle without a hang step`);
          if (lq) {
            const L = optOf(lq.lean_over_rail), t0 = lq.t ?? 0;
            hidD(A, "_ln37", { A, o, side: L.side, t0, dur: L.dur ?? 0.45, snap: L.snap !== false, hip: L.hip ?? 0.88, lean: L.lean ?? 128, lat: L.lat, uv, u0: X.kv(A.deck, t0, uv[0]) });
            leaners.push(A._ln37);
          }
        }
        // link: a leaner takes the hanger's end + place across; the pull writes his fall
        for (const N of leaners) {
          const P = heroes.find((h) => h.o === N.o && ((h.grab && h.grab.target === N.A.key) || (h.pull && h.pull.target === N.A.key))) || heroes.find((h) => h.o === N.o) || null;
          N.hero = P; N.e = N.side === "end" ? 1 : N.side === "end0" ? -1 : P ? P.e : N.u0 >= 0.5 ? 1 : -1;
          N.w = N.lat ?? (P ? P.w : (N.uv[1] - 0.5) * ((N.o.wide ?? 1.15) - 0.35)); N.f = -faceIn(S, N.o, N.e);
          const len = N.o.len ?? 2.6; N.aS = Math.min(-0.2, N.e * (N.u0 - 0.5) * Math.max(0.5, len - 0.5) - len / 2);
          if (P && P.pull && P.pull.target === N.A.key) N.pull = P.pull;
          if (P && P.grab && P.grab.target === N.A.key) N.grab = P.grab;
          if (P && P.e !== N.e) warnD(S, `${N.A.key}: lean_over_rail at the other end from ${P.A.key}'s hang`);
        }
        for (const P of heroes) {
          for (const k of ["grab", "pull"]) if (P[k] && P[k].target && !leaners.some((N) => N.A.key === P[k].target)) warnD(S, `${P.A.key}: ${k === "grab" ? "hang_grab" : "pull_over"} target "${P[k].target}" has no lean_over_rail step (it must lean over the same rail)`);
          if (P.pull && P.mantle && P.mantle.t0 < P.pull.tr + 0.6) warnD(S, `${P.A.key}: mantle at ${P.mantle.t0} starts before his hand is back on the edge (pull_over release ${P.pull.tr.toFixed(2)} + 0.6 s)`);
        }
        for (const [o, add] of swayAdd) { if (!Object.prototype.hasOwnProperty.call(o, "_sw37d")) hidD(o, "_sw37d", o.sway || null); o.sway = (o._sw37d || []).concat(add); }
        hidD(S, "_hg37plan", { heroes, leaners });
      },
      post(S) {
        if (!S._hg37plan || S.objs.some((x) => x.o.type === "__hang37d")) return;
        const o = { type: "__hang37d", id: "__hang37d", _stage: S }, g = el("g", {}, S.front);
        S.objs.push({ o, g, E: OBJ.__hang37d.make(g, o), sortable: false });
      },
    });
    // ---------------------------------------------------------------- the hanger
    function theta(P, t, G) {
      let th = 0; const Tp = 1.85;
      for (const [a0, amp] of P.imp) { const a = t - a0; if (a > 0) th += amp * Math.exp(-a * 0.5) * Math.sin((2 * Math.PI * a) / Tp); }
      th += -P.e * (G.sx || 0) * 0.85; // the deck sways, the body lags
      if (P.kick) th += 0.05 * Math.sin((t * 2 * Math.PI) / Tp + 0.7);
      return th;
    }
    // the plain hang at t (px): hands on the edge, the pendulum, the kicking legs
    function hangFrame(S, P, t, G, opt) {
      opt = opt || {};
      const { o, e, w } = P, ht = (P.A.spec && P.A.spec.height) || 1, f = P.f, ax = -f;
      const gp = [0, 1].map((j) => EP(S, o, t, e, 0.03, 0.0, w + (j ? 0.15 : -0.15), G));
      const s = (gp[0].s + gp[1].s) / 2, hs = s * ht, mpx = X.UPM * s;
      const th = theta(P, t, G) + (opt.dth || 0), thA = th + (opt.armOut ?? 0.3), th2 = th * 1.2 + 0.1, th3 = th * 1.35 + 0.06; // the arms angled up in front of the face (the hands over the edge, the body just out from it)
      const M = lerp2(gp[0].p, gp[1].p, 0.5), La = (opt.La ?? 27.6) * hs;
      const dir = (a) => [ax * Math.sin(a), Math.cos(a)];
      let sh = [M[0] + dir(thA)[0] * La, M[1] + dir(thA)[1] * La];
      // the catch: arms stretch and spring back
      const tc = t - P.tCatch; if (P.from === "slip" && tc > 0 && tc < 1.2) sh[1] += 0.07 * mpx * Math.exp(-tc * 6) * Math.cos(tc * 14);
      const hip = [sh[0] + dir(th2)[0] * 27 * hs, sh[1] + dir(th2)[1] * 27 * hs];
      const kk = P.kick ? (t - P.tCatch < 2.2 ? 1 : 0.55) : 0.12, ph = t * 2 * Math.PI * 1.55;
      const ft = [0, 1].map((i) => { const s2 = Math.sin(ph + i * Math.PI), a = th3 + kk * 0.42 * s2 + (i ? 0.04 : -0.04), L = (45.5 - kk * 13 * Math.max(0, Math.sin(ph + i * Math.PI + 0.9))) * hs; return [hip[0] + dir(a)[0] * L, hip[1] + dir(a)[1] * L]; });
      return { s, hs, f, hip, lean: th2 / D2R, hd: [gp[0].p, gp[1].p], ft, gp, mpx, legPref: ["fwd", "fwd"], point: [0.55, 0.55], armPref: ["back", "back"] };
    }
    // the slip: off the deck, out under the end rail, onto the fingers (edge-local keys)
    function slipKeys(P) {
      const a = P.aS;
      return [
        { u: 0, hip: [a, 0.8], lean: 0, hd: [[a - 0.12, 0.42], [a - 0.08, 0.44]], ft: [[a + 0.06, 0], [a - 0.06, 0]] },
        { u: 0.22, hip: [a + 0.16, 0.6], lean: 30, hd: [[a - 0.34, 0.75], [a - 0.24, 0.9]], ft: [[a + 0.42, 0.06], [a + 0.3, 0.12]] },
        { u: 0.45, hip: [-0.02, 0.12], lean: 74, hd: [[a - 0.55, 0.02], [a - 0.45, 0.02]], ft: [[0.42, -0.22], [0.36, -0.08]] },
        { u: 0.62, hip: [0.18, -0.2], lean: 40, hd: [[-0.16, 0.01], [-0.1, 0.01]], ft: [[0.36, -0.95], [0.3, -0.85]] },
        { u: 0.72, hip: [0.12, -0.7], lean: 10, hd: [[0.03, 0], [0.03, 0]], ft: [[0.2, -1.5], [0.12, -1.45]] },
      ];
    }
    function mantleKeys() {
      const deckE = (w) => ["E", w]; // a hand on the deck edge, w metres along it
      return [
        { u: 0, hang: true },
        { u: 0.18, hip: [0.16, -0.62], lean: 6, hd: [deckE(-0.15), [-0.04, 1.1]], ft: [[0.22, -1.35], [0.12, -1.3]], ex: 1 },
        { u: 0.38, hip: [0.18, 0.1], lean: 12, hd: [[-0.04, 1.1], [-0.04, 1.1]], ft: [[0.02, 0.0], [0.14, -0.62]] },
        { u: 0.55, hip: [0.12, 0.8], lean: 14, hd: [[-0.04, 1.1], [-0.04, 1.1]], ft: [[0.03, 0.0], [0.06, 0.0]] },
        { u: 0.72, hip: [-0.04, 1.12], lean: 62, hd: [[-0.2, 1.06], [-0.12, 1.1]], ft: [[-0.2, 1.3], [0.06, 0.25]], inside: true },
        { u: 0.86, hip: [-0.26, 0.78], lean: 22, hd: [[-0.36, 0.7], [-0.06, 1.1]], ft: [[-0.3, 0.0], [-0.06, 1.24]], inside: true },
        { u: 1, hip: [-0.35, 0.8], lean: 0, hd: [[-0.42, 0.42], [-0.3, 0.44]], ft: [[-0.29, 0.0], [-0.41, 0.0]], inside: true },
      ];
    }
    // edge-local [a, h] → px (["E", dw] = on the edge at w + dw)
    const spec2px = (S, P, t, G, q) => (q[0] === "E" ? EP(S, P.o, t, P.e, 0.03, 0, P.w + q[1], G).p : EP(S, P.o, t, P.e, q[0], q[1], P.w, G).p);
    function keyFrame(S, P, t, G, K, u) {
      const { k0, k1, w } = keyAt(K, u);
      const hip = lerp2(EP(S, P.o, t, P.e, k0.hip[0], k0.hip[1], P.w, G).p, EP(S, P.o, t, P.e, k1.hip[0], k1.hip[1], P.w, G).p, w);
      const hd = [0, 1].map((j) => lerp2(spec2px(S, P, t, G, k0.hd[j]), spec2px(S, P, t, G, k1.hd[j]), w));
      const ft = [0, 1].map((j) => lerp2(spec2px(S, P, t, G, k0.ft[j]), spec2px(S, P, t, G, k1.ft[j]), w));
      return { hip, lean: k0.lean + (k1.lean - k0.lean) * w, hd, ft, inside: w < 0.5 ? !!k0.inside : !!k1.inside };
    }
    function heroState(S, P, t) {
      const G = LIFT.geo(S, P.o, t);
      if (t < P.t0 - 1e-6 || t > P.tEnd + 1e-6) return null;
      const ht = (P.A.spec && P.A.spec.height) || 1;
      let Fr = null, ex = P.expr, kind = "hang";
      // the slip
      if (P.from === "slip" && t < P.t0 + P.dur) {
        const u = (t - P.t0) / Math.max(0.05, P.dur), K = slipKeys(P), H0 = hangFrame(S, P, t, G);
        if (u < 0.72) { const k = keyFrame(S, P, t, G, K, u), s = EP(S, P.o, t, P.e, 0, 0, P.w, G).s; Fr = { ...H0, ...k, s, hs: s * ht, legPref: ["fwd", "fwd"], armPref: ["down", "down"], point: [0.3, 0.3] }; }
        else { const k = keyFrame(S, P, t, G, K, 0.7199), w = sm((u - 0.72) / 0.28); Fr = { ...H0, hip: lerp2(k.hip, H0.hip, w), lean: k.lean + (H0.lean - k.lean) * w, ft: [lerp2(k.ft[0], H0.ft[0], w), lerp2(k.ft[1], H0.ft[1], w)] }; }
        kind = "slip";
      }
      // the mantle
      else if (P.mantle && t >= P.mantle.t0) {
        const u = clamp((t - P.mantle.t0) / P.mantle.dur, 0, 1), K = mantleKeys(), H0 = hangFrame(S, P, P.mantle.t0, LIFT.geo(S, P.o, P.mantle.t0));
        // key 0 = the live hang (blended out over the first key), the rest edge-local
        const s = EP(S, P.o, t, P.e, 0, 0, P.w, G).s, hs = s * ht;
        if (u < K[1].u) {
          const Hn = hangFrame(S, P, t, G, { La: 27.6 }), k = keyFrame(S, P, t, G, K.slice(1), 0), w = sm(u / K[1].u);
          Fr = { ...Hn, hip: lerp2(Hn.hip, k.hip, w), lean: Hn.lean + (k.lean - Hn.lean) * w, hd: [Hn.hd[0], lerp2(Hn.hd[1], k.hd[1], w)], ft: [lerp2(Hn.ft[0], k.ft[0], w), lerp2(Hn.ft[1], k.ft[1], w)] };
        } else { const k = keyFrame(S, P, t, G, K.slice(1), u); Fr = { ...H0, ...k, s, hs, legPref: ["fwd", "fwd"], armPref: ["down", "down"], point: [0.25, 0.25] }; }
        ex = P.mantle.expr; kind = u > K[4].u - 0.08 ? "mantle_in" : "mantle";
      }
      // hanging (+ regrip / grab / pull)
      else {
        let La = 27.6, dth = 0;
        const g = P.grab, pl = P.pull;
        const gu = g ? sm((t - g.t0) / g.dur) : 0, rel = pl ? sm((t - pl.tr) / 0.25) : 0, back = pl ? sm((t - pl.tr - 0.25) / 0.45) : 0;
        const cu = g && t >= g.t0 ? gu * (1 - back) : 0; La -= 12 * cu; dth -= 0.3 * cu; // the one-arm chin-up, the body swung in under the edge (his head clear of the leaner's)
        if (pl && t > pl.tr - 0.1 && t < pl.tr + 0.6) dth -= 0.22 * Math.sin(Math.PI * clamp((t - pl.tr + 0.1) / 0.7, 0, 1)); // ducks in toward the edge as he goes past
        Fr = hangFrame(S, P, t, G, { La, dth });
        if (cu > 0 || (pl && t < pl.tr + 0.7)) Fr.armPref = ["back", "down"];
        // regrip: one hand off, a flail, back on the edge further along
        for (const R of P.regrips) {
          const a = (t - R.t0) / R.dur; if (a < 0 || a > 1) continue;
          const j = R.hand ? 1 : 0, gp = Fr.hd[j], fl = [Fr.hip[0] - P.f * 18 * Fr.hs, Fr.hip[1] - 50 * Fr.hs + Math.sin(a * 22) * 4 * Fr.hs], ng = EP(S, P.o, t, P.e, 0.03, 0, P.w + (j ? 0.24 : -0.24), G).p;
          Fr.hd = Fr.hd.slice(); Fr.hd[j] = a < 0.4 ? lerp2(gp, fl, sm(a / 0.4)) : lerp2(fl, ng, sm((a - 0.4) / 0.6));
          if (a < 0.85) ex = "terrified";
        }
        // the grab: the free hand to his vest, held; the yank pulls it down past the hip; then back to the edge
        if (g && t >= g.t0) {
          const j = g.hand ? 1 : 0, N = S._hg37plan.leaners.find((n) => n.A.key === g.target), L = N ? leanerState(S, N, t) : null;
          let p = Fr.hd[j];
          const vest = L && L.vest ? L.vest : [Fr.hd[j][0], Fr.hd[j][1] - 30 * Fr.hs];
          if (!pl || t < pl.tp) p = lerp2(Fr.hd[j], vest, gu);
          else if (t < pl.tr) p = vest;
          else { const low = [Fr.hip[0] - P.f * 10 * Fr.hs, Fr.hip[1] - 6 * Fr.hs]; p = back <= 0 ? lerp2(vest, low, rel) : lerp2(low, Fr.gp[j].p, back); }
          Fr.hd = Fr.hd.slice(); Fr.hd[j] = p;
          if (t < (pl ? pl.tr + 0.4 : 1e9)) ex = pl && t >= pl.tp - 0.15 ? "kiai" : "shout";
        }
      }
      // the free hand of a grab / yank must not be pulled to the edge by the IK: done above; the root under the hip
      const hs = Fr.hs || Fr.s * ht, R = [Fr.hip[0], Fr.hip[1] + 46 * hs];
      return { ...Fr, R, hs, ex, kind, G };
    }
    // ---------------------------------------------------------------- the leaner (+ his fall)
    function leanerState(S, N, t) {
      if (t < N.t0 - 1e-6) return null;
      const o = N.o, G = LIFT.geo(S, o, t), ht = (N.A.spec && N.A.spec.height) || 1, f = N.f, ax = f; // he faces OUT (+a)
      const P = N.hero, s = EP(S, o, t, N.e, 0, 0, N.w, G).s, hs = s * ht;
      const u = sm((t - N.t0) / N.dur);
      // snapping: the head darting down at the knuckles
      const sn = N.snap ? Math.max(0, Math.sin((t - N.t0) * 2 * Math.PI / 0.36)) : 0, snapOn = N.snap && t > N.t0 + N.dur;
      const pl = N.pull, gr = N.grab;
      const pulled = gr && t > gr.t0 ? sm((t - gr.t0) / 0.4) : 0;
      let hipA = lerp2([N.aS, 0.8], [-0.08, N.hip], u), lean = N.lean * u + (snapOn ? 12 * sn : 0) + 8 * pulled;
      hipA = [hipA[0] + 0.24 * pulled, hipA[1] - 0.02 * pulled];
      const ftA = [lerp2([N.aS + 0.06, 0], [-0.4, 0], u), lerp2([N.aS - 0.06, 0], [-0.3, 0.06], u)];
      const hpx = EP(S, o, t, N.e, hipA[0], hipA[1], N.w, G).p;
      const up = [ax * Math.sin(lean * D2R), -Math.cos(lean * D2R)];
      // hands: clawing at the hanger's fingers (or straight down)
      let hd;
      const shPx = [hpx[0] + up[0] * 27 * hs, hpx[1] + up[1] * 27 * hs];
      if (P && t >= P.t0) { const H0 = heroGrip(S, P, t, G); hd = [0, 1].map((j) => { const c = Math.sin((t - N.t0) * 9 + j * 2.2); return [H0[j][0] + ax * (3 + 3 * c) * hs, H0[j][1] - (4 + 5 * Math.max(0, c)) * hs]; }); }
      else hd = [0, 1].map((j) => [shPx[0] + ax * (6 + 3 * j) * hs, shPx[1] + 28 * hs]);
      hd = [0, 1].map((j) => lerp2([shPx[0] + ax * 4 * hs, shPx[1] + 26 * hs], hd[j], u));
      const out = { s, hs, f, G, ex: "zombie", mouth: snapOn ? (sn > 0.45 ? "open" : "zombie") : null, z: null };
      // the yank: out head first over the mid rail, then the fall
      if (pl && t >= pl.tp) {
        const tr = pl.tr, a = clamp((t - pl.tp) / (tr - pl.tp), 0, 1), e2 = a * a;
        const dirA = [Math.sin(lean * D2R), Math.cos(lean * D2R)]; // edge-local (a out, h up) of the torso up vector
        const slide = 0.55 * e2, hip2 = [hipA[0] + dirA[0] * slide + 0.12 * e2, hipA[1] + dirA[1] * slide];
        const lean2 = lean + 28 * e2;
        if (t < tr) {
          const hp = EP(S, o, t, N.e, hip2[0], hip2[1], N.w, G).p, R = [hp[0], hp[1] + 46 * hs];
          const trail = [0, 1].map((j) => { const u2 = lean2 * D2R; return [hp[0] - ax * Math.sin(u2) * 44 * hs, hp[1] + Math.cos(u2) * 44 * hs]; });
          const ftp = [0, 1].map((j) => lerp2(EP(S, o, t, N.e, ftA[j][0], ftA[j][1] + 0.05 * e2, N.w, G).p, trail[j], sm((a - 0.25) / 0.75)));
          const hdp = [0, 1].map((j) => lerp2(hd[j], [hp[0] + ax * (20 + 8 * j) * hs, hp[1] + (30 - 8 * j) * hs], a));
          return { ...out, phase: "over", R, hip: hp, lean: lean2, hd: hdp, ft: ftp, vest: vestOf(hp, lean2, ax, hs), mouth: "open", ex: "zombie" };
        }
        // the fall: gravity from the release to the floor, turning to lie on the back
        const Fl = N._fall || (N._fall = fallPlan(S, N, tr, hip2, lean2, hs));
        const tau = t - tr;
        if (tau < Fl.T) {
          const k = tau / Fl.T, y = Fl.p0[1] + Fl.v0y * tau + 0.5 * Fl.g * tau * tau, x = Fl.p0[0] + (Fl.land[0] - Fl.p0[0]) * (1 - (1 - k) * (1 - k) * 0.35 - 0.65 * (1 - k)), sN = Fl.s0 + (Fl.s1 - Fl.s0) * k;
          const b = lean2 + (Fl.bEnd - lean2) * (1 - Math.pow(1 - k, 1.4)), hsN = sN * ht;
          return { ...out, phase: "fall", air: true, hipPx: [x, y], b, hs: hsN, s: sN, ph: tau * 9, k: 1 - k * 0.6, mouth: "open", z: (o.z ?? o.y) + 1.6 };
        }
        const a2 = tau - Fl.T, hs1 = Fl.s1 * ht, bnc = a2 < 0.4 ? Math.sin(Math.PI * a2 / 0.4) * 5 * hs1 * Math.exp(-a2 * 3) : 0;
        return { ...out, phase: "lie", R: [Fl.land[0] + f * 46 * hs1, Fl.land[1] - 2 * hs1 - bnc], s: Fl.s1, hs: hs1, a2, Fl, z: Fl.land[1], ex: "zombie", dead: true };
      }
      const R = [hpx[0], hpx[1] + 46 * hs];
      const ftp = ftA.map((q) => EP(S, o, t, N.e, q[0], q[1], N.w, G).p);
      return { ...out, phase: u < 1 ? "in" : "lean", u, R, hip: hpx, lean, hd, ft: ftp, vest: vestOf(hpx, lean, ax, hs) };
    }
    const vestOf = (hp, lean, ax, hs) => [hp[0] + ax * Math.sin(lean * D2R) * 22 * hs, hp[1] - Math.cos(lean * D2R) * 22 * hs];
    function heroGrip(S, P, t, G) { return [0, 1].map((j) => EP(S, P.o, t, P.e, 0.03, 0, P.w + (j ? 0.15 : -0.15), G).p); }
    function fallPlan(S, N, tr, hip2, lean2, hs) {
      const o = N.o, G = LIFT.geo(S, o, tr), p0 = EP(S, o, tr, N.e, hip2[0], hip2[1], N.w, G);
      const pl = N.pull, landP = pl.drop ? pl.drop : EP(S, o, tr, N.e, 1.1, -G.H, N.w - 0.45, G).p; // the hip lands 1.1 m out, a little toward the camera (the head toward the lift, clear of its base)
      const s1 = scaleAt(S.plate, landP[1], landP[0]) * (N.A.scale || 1), ht = (N.A.spec && N.A.spec.height) || 1, mpx = X.UPM * p0.s;
      const g = 9.8 * mpx, v0y = 0.9 * mpx, dy = Math.max(10, landP[1] - 2 * s1 * ht - p0.p[1]);
      const T = (-v0y + Math.sqrt(v0y * v0y + 2 * g * dy)) / g;
      let bEnd = 270; while (bEnd < lean2 + 40) bEnd += 360;
      return { p0: p0.p, s0: p0.s, s1, land: [landP[0], landP[1]], g, v0y, T, bEnd, puff: pl.puff };
    }
    // ---------------------------------------------------------------- joints
    HOOKS.onJoints("e037d_hang", (A, st, t, depth, J) => {
      if (!A || !st || !J) return J;
      const P = A._hg37, N = A._ln37; if (!P && !N) return J;
      const S = CUR; if (!S || !S._hg37plan) return J;
      const exprStep = (t0) => (A.do || []).some((q) => q && q.expr != null && (q.t ?? 0) > t0 + 1e-6 && (q.t ?? 0) <= t);
      if (P) {
        if (P.mantle && t > P.tEnd && t < (P.faceUntil ?? 1e9)) st.face = P.f;
        const Fr = heroState(S, P, t); if (!Fr) return J;
        let Jn = bJ(Fr.R, Fr.hs, Fr.f, Fr.hip, Fr.lean, Fr.hd, Fr.ft, { legPref: Fr.legPref, armPref: Fr.armPref, point: Fr.point, headAng: Fr.kind === "slip" ? 0 : -10, headBack: Fr.kind === "hang" ? 3 : 0 });
        Jn.front = "both"; // the arms over the head (the hands on the edge / the rail in front of the face)
        // into the slip from the rider's own pose, out of the mantle into it (joints AND root blended: the two have different roots)
        let wB = 0; if (Fr.kind === "slip" && t - P.t0 < 0.12) wB = 1 - sm((t - P.t0) / 0.12); else if (P.mantle && P.tEnd - t < 0.18) wB = sm(1 - (P.tEnd - t) / 0.18);
        const cx = st.x, cy = st.y, cs = st.rideS || st.sNow;
        if (wB > 0) { Jn = blendJ(Jn, J, wB); if (wB < 0.5) Jn.front = "both"; }
        st.x = lerp(Fr.R[0], cx, wB); st.y = lerp(Fr.R[1], cy, wB); st.face = Fr.f; st.rideS = lerp(Fr.s, cs, wB); st.sNow = st.rideS;
        const lz = (P.o.z ?? P.o.y);
        st.z = Fr.kind === "mantle_in" ? lz - 0.1 : lz + 1.5;
        st.moving = null; st.cyc = null; st.down = null;
        if (!exprStep(P.t0) && Fr.ex) st.expr = Fr.ex;
        return Jn;
      }
      const L = leanerState(S, N, t); if (!L) return J;
      if (L.phase === "fall") {
        const R = L.hipPx, Ju = airJ([0, 0], L.b, L.ph, L.k);
        st.x = R[0]; st.y = R[1]; st.face = L.f; st.rideS = L.s; st.sNow = L.s; st.z = L.z;
        st.moving = null; st.cyc = null; st.down = null; st.expr = "zombie"; st.exprDown = { mouth: "open" };
        return Ju;
      }
      if (L.phase === "lie") {
        const Jl = joints(POSE.lie_back());
        st.x = L.R[0]; st.y = L.R[1]; st.face = L.f; st.rideS = L.s; st.sNow = L.s; st.z = L.z;
        st.moving = null; st.cyc = null; st.down = null; st.expr = "zombie"; st.exprDown = { eyes: "closed", mouth: "none", noBlink: true };
        if (L.a2 < 0.1) { const Fl = L.Fl, hsF = L.hs, Ja = airJ([((Fl.land[0] - L.R[0]) / hsF) * L.f, (Fl.land[1] - 2 * hsF - L.R[1]) / hsF], Fl.bEnd, (Fl.T) * 9, 0.4); return blendJ(Ja, Jl, sm(L.a2 / 0.1)); }
        return Jl;
      }
      let Jn = bJ(L.R, L.hs, L.f, L.hip, L.lean, L.hd, L.ft, { legPref: ["fwd", "fwd"], armPref: ["down", "down"], point: L.phase === "over" ? [0.6, 0.6] : [0, 0], air: L.phase === "over", headAng: 10 });
      Jn.front = "both";
      if (L.phase === "in") { Jn = blendJ(J, Jn, L.u); Jn.front = L.u > 0.5 ? "both" : undefined; st.x = lerp(st.x, L.R[0], L.u); st.y = lerp(st.y, L.R[1], L.u); }
      else { st.x = L.R[0]; st.y = L.R[1]; }
      st.face = L.f; st.rideS = L.s; st.sNow = L.s; if (L.phase === "over") st.z = (N.o.z ?? N.o.y) + 1.6;
      st.moving = null; st.cyc = null; st.down = null;
      if (!exprStep(N.t0)) st.expr = "zombie";
      if (L.mouth) st.exprDown = { ...(st.exprDown || {}), mouth: L.mouth };
      return Jn;
    });
    // ---------------------------------------------------------------- dust: the landing puff, grit off the edge at the catch
    OBJ.__hang37d = {
      make(g, o) { return { G: el("g", {}, g) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const PL = S && S._hg37plan; if (!on || !PL) { X.puffs(E, E.G, [], t); return; }
        const fx = [];
        for (const P of PL.heroes) if (P.from === "slip") { const G = LIFT.geo(S, P.o, P.tCatch), q = EP(S, P.o, P.tCatch, P.e, 0.03, 0, P.w, G); fx.push({ t: P.tCatch, x: q.p[0], y: q.p[1], r: 9 * q.s, dur: 0.5, rise: -0.6, op: 0.55 }); }
        for (const N of PL.leaners) if (N.pull) {
          const tr = N.pull.tr; if (t < tr) continue; if (!N._fall) leanerState(S, N, tr + 0.001);
          const Fl = N._fall; if (!Fl || Fl.puff === false) continue;
          const T = tr + Fl.T;
          fx.push({ t: T, x: Fl.land[0] - 30 * Fl.s1, y: Fl.land[1], r: 26 * Fl.s1, dur: 1.0 }, { t: T + 0.02, x: Fl.land[0] + 30 * Fl.s1, y: Fl.land[1], r: 22 * Fl.s1, dur: 0.95, seed: 2 }, { t: T + 0.04, x: Fl.land[0], y: Fl.land[1] + 2, r: 30 * Fl.s1, dur: 1.1, seed: 4 });
        }
        X.puffs(E, E.G, fx, t);
      },
    };
    // ---------------------------------------------------------------- foley (existing kit groups; chained into H2Stage.E037C.events)
    function hangEvents(S) {
      const PL = S && S._hg37plan, ev = []; if (!PL) return ev;
      const surf = String((plateMeta(S.plate) || {}).surface || "concrete"), fall = { concrete: "fall-concrete", road: "fall-road", wood: "fall-wood", grass: "fall-grass", dirt: "fall-dirt", tile: "fall-tile", carpet: "fall-carpet", metal: "fall-metal" }[surf] || "fall-concrete";
      const add = (T, g, why, vol, x, k) => ev.push({ T: +T.toFixed(3), g, why, vol, x, key: "e37d_" + k + "_" + Math.round(T * 100) });
      for (const P of PL.heroes) {
        const x = P.o.x;
        if (P.from === "slip") { add(P.t0 + 0.2 * P.dur, "climb-metal", "boots skid off the platform edge", 0.75, x, "skid"); add(P.tCatch, "lift-jolt-clank", "fingers slap onto the deck edge, the platform jerks with the weight", 0.8, x, "catch"); }
        for (const R of P.regrips) { add(R.t0, "climb-metal", "a hand slips off the edge", 0.6, x, "slip"); add(R.t0 + 0.7 * R.dur, "climb-metal", "the hand slaps back onto the edge", 0.65, x, "regrab"); }
        if (P.grab) add(P.grab.t0, "boost-grunt", "a one-arm pull-up, the hand on his vest", 0.7, x, "grab");
        if (P.pull) { add(P.pull.tp, "boost-grunt", "the yank", 0.9, x, "yank"); add(P.pull.tr - 0.1, "lift-jolt-clank", "the body scrapes over the rail", 0.6, x, "over"); add(P.pull.tr + 0.05, "swish-heavy", "a body falls past", 0.85, x, "past"); }
        if (P.mantle) { const m = P.mantle; for (const [k, u] of [["m1", 0.16], ["m2", 0.36], ["m3", 0.55], ["m4", 0.74]]) add(m.t0 + u * m.dur, "climb-metal", "hauling back over the rail", 0.55, x, k); }
      }
      for (const N of PL.leaners) {
        const x = N.o.x;
        add(N.t0 + N.dur * 0.8, "lift-jolt-clank", "he slams into the end rail and leans over", 0.55, x, "lean");
        if (N.snap) { const t1 = N.pull ? N.pull.tp : N.t0 + 6; for (let t = N.t0 + N.dur + 0.1; t < t1 - 0.2; t += 1.5) add(t, "sl-snarl", "teeth snapping at the knuckles", 0.75, x, "snap"); }
        if (N.pull) { if (!N._fall) leanerState(S, N, N.pull.tr + 0.001); const Fl = N._fall; if (Fl) add(N.pull.tr + Fl.T, fall, "the body hits the floor nine metres down", 1.0, Fl.land[0], "land"); }
      }
      return ev;
    }
    const prevC = window.H2Stage.E037C;
    if (prevC && prevC.events) { const f0 = prevC.events; prevC.events = (S) => { const a = f0(S) || []; let b = []; try { b = hangEvents(S); } catch (e) { b = []; } return a.concat(b); }; }
    // quiet(S, A, t): this actor's limbs are driven here (hanging, mantling, leaning, going over, falling, lying) — foley.mjs reads no footfalls / falls off them
    const quiet = (S, A, t) => { if (!S || !S._hg37plan || !A) return false; const P = A._hg37, N = A._ln37; return !!((P && t >= P.t0 - 0.05 && t <= P.tEnd + 0.05) || (N && t >= N.t0 - 0.05)); };
    window.H2Stage.HANG37 = { events: hangEvents, quiet, plan: (S) => S && S._hg37plan, STEPS };
  }
  // ---- H2-E037 engine pass D1 END
