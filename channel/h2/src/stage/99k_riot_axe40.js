
  // ================================================================ MOTION 40 — RIOT KIT + SPLITTING AXE (2026-11-23, owner: "Bổ sung engine dùi
  // cui, khiên chống bạo động và rìu bổ củi") — stage side. Rig side: src/rig/99_riot_axe40.js. Guide: pipeline/h2/guide/riot-axe.md.
  //  · (motion ≥ 40: cast or stage.motion) SHIELD GUARD — an actor with a riot_shield in hand 0 (`prop2`) keeps the shield up in front
  //    (from the eyes to the knee) whatever hand 1 does: blows, aims, walks. Poses named shield_* own arm 0 (shield_bash, shield_aim …);
  //    a planner's `arm0` layer wins; `prop2: { type: "riot_shield", guard: false }` = as before.
  //  · (motion ≥ 40) SHIELD BASH — a written `shove` by a shielded actor = shield_bash; his body blows reach to the shield's face.
  //  · (motion ≥ 40) OVER THE RIM — a shielded actor's `pose: "auto"` blow at a standing head with a bar-family weapon (riot_baton, baton,
  //    pry bar …) alternates shield_rim (the baton chopped down over the shield's top edge) with the matrix's own pick.
  //  · steps (any level): `shield_take` (a charge taken on the shield: brace, the shield punched into it, it reels back, he gives a
  //    step), `shield_pin` (the shield drives it into a wall / door frame, held there, then the baton over the rim), `split_wood`
  //    (the splitting axe overhead, down through a log on a `chop_block` — the halves fly).
  //  · objects (any level): `chop_block` (a chopping stump + a log on it; splits at the `split_wood` times), `woodpile` (stacked logs).
  {
    const hid40 = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const ty40 = (p) => (p ? (typeof p === "string" ? p : p.type) : null);
    const OWN40 = /^shield_|^robot_shield/;
    const hs40 = (S, A, x, y) => (A.s || scaleAt(S.plate, y, x)) * ((A.spec && A.spec.height) || 1);
    const sm40 = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const LYING40 = /lie|lying|down|crawl|floor|sit|kneel|slump|dead|prone|supine|toward|crouch|emerge|wall/;
    const lowTarget40 = (B, t) => LYING40.test(String(poseBefore(B, t) || "")) || !!B.state || !!B.emerge || (B.do || []).some((r) => r.emerge && typeof r.t === "number" && r.t <= t + 0.6);
    // a prop held in hand `h` at time t (the actor's start + its prop / prop2 steps)
    function heldAt40(A, t, h) {
      let p = h === 0 ? A.prop2 : A.prop;
      for (const q of A.do || []) { if (typeof q.t !== "number" || q.t > t) continue; const v = h === 0 ? q.prop2 : q.prop; if (v !== undefined) p = v; }
      return p;
    }
    const shieldAt40 = (A, t) => ty40(heldAt40(A, t, 0)) === "riot_shield";

    // ---------------- mount (pre hook): the gate, the guard flag, the steps, the over-the-rim blows
    function pre40(S) {
      const c = window.H2_DATA && window.H2_DATA.cast, st = S.shot.stage || {};
      const m40 = S.m40 ?? !!((c && c.motion >= 40) || (st && st.motion >= 40)); // S.m40: set with m37..m39 in 30_shot_runtime.js
      const M = H.MATRIX;
      for (const ob of S.objs) if (ob.o.type === "chop_block") hid40(ob.o, "_sp40", []); // this mount's split_wood times (the shot's own object: never written to)
      for (const A of S.list) {
        if (!A || !A.spec || A.spec.kind === "zombie" || A.spec.kind === "animal") continue;
        const L = A.do || [];
        const hasShield = ty40(A.prop2) === "riot_shield" || L.some((q) => ty40(q.prop2) === "riot_shield");
        if (m40 && hasShield) hid40(A, "_g40", true);
        const add = [];
        for (const q of L) {
          if (typeof q.t !== "number") continue;
          if (q.shield_take) take40(S, A, q, add);
          if (q.shield_pin) pin40(S, A, q, add);
          if (q.split_wood) split40(S, A, q, add);
        }
        // a shield bash: a written shove by a shielded fighter is the shield punched out (shield_bash), and every body blow of his reaches
        // to the shield's face (`_sh40`: the step-in stops there instead of the fist — the body never ends up inside the shield)
        if (m40 && hasShield) for (const q of L) {
          const K = q.strike; if (!K || !shieldAt40(A, q.t)) continue;
          if (K.pose === "shove") q.strike = { ...K, pose: "shield_bash", wind: K.wind || "shield_bash_wind", vary: false, _sh40: 12 };
          else if (K.pose === "shield_bash" || K.pose === "shield_take") q.strike = { ...K, _sh40: K._sh40 ?? 12 };
        }
        // over the rim: every other auto blow at a standing head by a shielded bar-family fighter (the first one over the rim)
        if (m40 && hasShield && M) {
          let n = 0;
          for (const q of L) {
            const K = q.strike; if (!K || K.pose !== "auto" || !K.target || (K.pt && K.pt !== "head")) continue;
            if (!shieldAt40(A, q.t)) continue;
            const w = M.WEAPON[ty40(heldAt40(A, q.t, 1))]; if (!w || w.fam !== "bar") continue;
            const B = S.actors[K.target]; if (!B || lowTarget40(B, q.t)) continue;
            if (n++ % 2 === 0) q.strike = { ...K, pose: "shield_rim", wind: "shield_rim_wind", tool: w.len };
          }
        }
        if (add.length) A.do = [...L, ...add].sort((a, b) => a.t - b.t);
      }
      // (motion ≥ 40) a dead one pressed onto a raised shield draws BEHIND it: an invisible helper object, drawn after the figures and before
      // the depth sort, moves its sort depth a hair up the screen while it stands on the shield's line within its reach (2026-11-23 debt pass)
      if (m40 && S.list.some((A) => A._g40)) { const o = { type: "riot40_z", _stage: S }; S.objs.push({ o, g: el("g", {}, S.front), E: {}, sortable: false }); }
    }
    OBJ.riot40_z = {
      make: () => ({}),
      draw(E, o, t, on, S) {
        S = S || o._stage; if (!S) return;
        for (const A of S.list) {
          const c = A.cur; if (!A._g40 || !c || ty40(c.prop2) !== "riot_shield" || (c.down && t >= c.down.t0)) continue;
          const f = c.face || 1, s = (c.rideS || c.sNow || 1) * ((A.spec && A.spec.height) || 1), za = c.z ?? c.y;
          for (const B of S.list) {
            const d = B.cur; if (B === A || !d || !B.spec || B.spec.kind !== "zombie") continue;
            const dx = (d.x - c.x) * f;
            if (dx > -1 * s && dx < 56 * s && Math.abs(d.y - c.y) < 4) d.z = Math.min(d.z ?? d.y, za - 0.5);
          }
        }
      },
    };

    // `shield_take: true | { target?, push? (12 units), slide? (5), close?: true, guard?: true }` — the charge taken on the shield at t
    function take40(S, A, q, add) {
      const K = q.shield_take === true ? {} : q.shield_take, T = q.t, B = K.target && S.actors[K.target];
      const [ax, ay] = posBefore(A, T), sA = hs40(S, A, ax, ay);
      let f = faceBefore(A, T) || 1;
      if (B) {
        let [bx, by] = posBefore(B, T); const sB = hs40(S, B, bx, by);
        f = Math.sign(bx - ax) || f;
        add.push({ t: T - 0.5, face: f });
        // it comes onto the shield: the face of the shield ≈ 39 units ahead (+ its chest), 42 — a body still further off charges in at a run (close: false = as planned)
        const want = ax + f * 42 * sA, d = Math.abs(bx - want);
        // … a hair further up the screen than him (by − 3 px): drawn BEHIND his shield, its reaching arms hidden by it
        if (K.close !== false && (d > 8 * sA || by >= ay - 1)) { const dur = clamp(Math.max(d, 10 * sA) / (260 * sB), 0.22, 0.9); (B.do ||= []).push({ t: T - dur, go: { to: [want, ay - 3], dur, gait: "run", face: -f } }); bx = want; by = ay - 3; }
        add.push({ t: T, strike: { target: K.target, pose: "shield_take", wind: "shield_brace", weight: "light", pt: "chest", down: false, vary: false, finisher: false, _sh40: 12, hit: { push: 0, pose: "stagger" } } });
        const back = (K.push ?? 12) * sB, zb = B.spec && B.spec.kind === "zombie";
        (B.do ||= []).push({ t: T + 0.03, go: { to: [bx + f * back, by], dur: 0.3, gait: "walk", pose: "stagger", face: -f } }, { t: T + 0.36, pose: zb ? "z_stand" : "stand", blend: 0.3 });
        B.do.sort((a, b) => a.t - b.t);
      } else add.push({ t: T - 0.12, pose: "shield_brace", blend: 0.1 }, { t: T, pose: "shield_take", blend: 0.05 });
      if ((K.slide ?? 5) > 0) add.push({ t: T + 0.02, slide: { d: K.slide ?? 5, dir: -f, dur: 0.25 } });
      if (K.guard !== false) add.push({ t: T + 0.42, pose: "shield_guard", blend: 0.22 });
    }

    // `shield_pin: { target, to?: [x, y] | into?: x (the wall / frame's x), hold? (0.7), kill?: true | "<ally key>" | false, close?: true }` — the shield
    // drives it back against the wall / frame (`z_pin_wall`, struggling), he leans on it; then the baton over the rim (his) or an ally's blow
    function pin40(S, A, q, add) {
      const K = q.shield_pin, T = q.t, B = K && S.actors[K.target]; if (!B) return;
      const [ax, ay] = posBefore(A, T), sA = hs40(S, A, ax, ay); let [tx, ty] = posBefore(B, T); const sB = hs40(S, B, tx, ty), f = Math.sign(tx - ax) || faceBefore(A, T) || 1;
      // on the shield first: a body further off than its face comes in at a run (close: false = as planned)
      { const want = ax + f * 38 * sA, d = Math.abs(tx - want); if (K.close !== false && (d > 8 * sA || ty >= ay - 1)) { const dur = clamp(Math.max(d, 10 * sA) / (260 * sB), 0.22, 0.9); (B.do ||= []).push({ t: T - dur, go: { to: [want, ay - 3], dur, gait: "run", face: -f } }); tx = want; ty = ay - 3; } } // behind his shield (by − 3 px)
      const to = Array.isArray(K.to) ? K.to : [K.into != null ? K.into - f * 6 * sB : tx + f * 34 * sB, ty], hold = K.hold ?? 0.7;
      add.push({ t: T - 0.5, face: f });
      add.push({ t: T, strike: { target: K.target, pose: "shield_take", wind: "shield_brace", weight: "heavy", pt: "chest", down: false, vary: false, finisher: false, recover: false, _sh40: 9 /* a drive: the shield goes INTO the body */, hit: { push: 0, pose: "z_pin_wall" } } });
      add.push({ t: T + 0.04, go: { to: [ax + (to[0] - tx), ay + (to[1] - ty)], dur: 0.24, gait: "walk", pose: "shield_brace" } }, { t: T + 0.29, pose: "shield_brace", blend: 0.06 });
      (B.do ||= []).push({ t: T + 0.02, go: { to, dur: 0.24, pose: "z_pin_wall" } }, { t: T + 0.27, pose: "z_pin_wall", blend: 0.05, tremble: 0.6 });
      B.do.sort((a, b) => a.t - b.t);
      const kill = K.kill ?? true, M = H.MATRIX, w = M && M.WEAPON[ty40(heldAt40(A, T, 1))];
      if (kill === true) add.push({ t: T + hold, strike: { target: K.target, ...(w && w.fam === "bar" ? { pose: "shield_rim", wind: "shield_rim_wind", tool: w.len } : { pose: "auto" }), weight: "kill", pt: "head", finisher: false, vary: false } });
      else if (typeof kill === "string" && S.actors[kill]) { const C = S.actors[kill]; (C.do ||= []).push({ t: T + hold, strike: { target: K.target, pose: "auto", weight: "kill", pt: "head", finisher: false } }); C.do.sort((a, b) => a.t - b.t); }
    }

    // `split_wood: true | { block?: "<chop_block id>", n? (1), gap? (1.6), place?: true }` — the axe up overhead, down through the log at t
    // (n logs, one every `gap` s; the block shows a fresh log ≈ 0.9 s after each split). place: the splitter stands where the axe head meets the log.
    function split40(S, A, q, add) {
      const K = q.split_wood === true ? {} : q.split_wood, T = q.t, n = Math.max(1, K.n ?? 1), gap = K.gap ?? 1.6;
      const blocks = S.objs.filter((ob) => ob.o.type === "chop_block");
      const [ax, ay] = posBefore(A, T - 0.6), s = hs40(S, A, ax, ay);
      let ob = K.block ? blocks.find((b) => b.o.id === K.block) : null;
      if (!ob && blocks.length) ob = blocks.slice().sort((a, b) => Math.abs(a.o.x - ax) + Math.abs(a.o.y - ay) - (Math.abs(b.o.x - ax) + Math.abs(b.o.y - ay)))[0];
      if (ob) {
        const o = ob.o, f = Math.sign(o.x - ax) || faceBefore(A, T) || 1, want = [o.x - f * 75 * s, o.y + 0.5];
        if (K.place !== false && Math.hypot(want[0] - ax, want[1] - ay) > 5 * s) add.push({ t: T - 1.25, go: { to: want, dur: 0.5, gait: "walk", face: f } });
        else add.push({ t: T - 0.9, face: f });
        for (let i = 0; i < n; i++) o._sp40.push(T + i * gap);
      }
      for (let i = 0; i < n; i++) {
        const t = T + i * gap;
        add.push({ t: t - 0.62, pose: "axe_split_wind", blend: 0.42 }, { t: t - 0.08, pose: "axe_split", blend: 0.08 }, { t: t + 0.04, pose: "axe_split_low", blend: 0.06 });
        add.push({ t: t + 0.5, pose: i < n - 1 ? "axe_rest" : K.after || "axe_rest", blend: 0.35 });
      }
    }
    HOOKS.onMount("riot40", { pre: pre40 });

    // ---------------- joints: the shield guard (motion ≥ 40)
    HOOKS.onJoints("riot40_guard", (A, st, t, depth, J) => {
      if (!A || !A._g40 || !st || !J || !J.sh || !J.hand || !J.elbow || (st.down && t >= st.down.t0)) return J;
      const p2 = st.prop2; if (ty40(p2) !== "riot_shield" || (typeof p2 === "object" && p2.guard === false)) return J;
      if (st.cqbArm && st.cqbArm[0] && !st.cqbArm[0].off) return J; // the planner's arm-0 layer wins
      if (J.view && J.view !== "side") return J;
      const own = (n) => typeof n === "string" && OWN40.test(n);
      const wCur = own(st.pose) ? 0 : 1, wPrev = own(st.prevPose) ? 0 : 1, bl = st.blend || 0;
      const u = bl > 0 ? sm40((t - (st.poseT ?? -9)) / bl) : 1, w = wPrev + (wCur - wPrev) * u;
      if (w <= 0.001) return J;
      const up = J.up || [0, -1], fw = [-up[1], up[0]], dn = [-up[0], -up[1]];
      const G = [J.sh[0] + fw[0] * 12.5 + dn[0] * 15.5, J.sh[1] + fw[1] * 12.5 + dn[1] * 15.5];
      const [e, h] = H.ik(J.sh, G, H.L.upper, H.L.lower, "down");
      const L2 = (p, q2) => [p[0] + (q2[0] - p[0]) * w, p[1] + (q2[1] - p[1]) * w];
      const out = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() };
      out.elbow[0] = L2(J.elbow[0], e); out.hand[0] = L2(J.hand[0], h);
      return out;
    });

    // ---------------- OBJ chop_block { x, y (the floor under it), s? (figure scale), id?, log?: false (no log on it), splits? [t] (written
    // by split_wood), chips?: true, bark? (#6b4a2f), z? } — a chopping stump 24 units tall, a log 17 tall standing on it (its top 41 up = the
    // axe_split contact). At each split the log falls in two halves to either side (they lie there), chips fly; a fresh log stands ≈ 0.9 s later.
    const BARK40 = "#6b4a2f", WOOD40 = "#d8b47a";
    OBJ.chop_block = {
      make(g, o) {
        const E = { G: el("g", {}, g) };
        const ink = (d, fill, w) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 1, "stroke-linejoin": "round", "stroke-linecap": "round" }, E.G);
        E.stump = el("g", {}, E.G); E.log = el("g", {}, E.G); E.halves = el("g", {}, E.G); E.chips = el("g", {}, E.G);
        const bark = o.bark || BARK40;
        // the stump (units, origin = floor centre): sides, the cut top with rings
        el("path", { d: "M-11,-24 L-11,-1 C-11,1.6 11,1.6 11,-1 L11,-24 Z", fill: bark, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, E.stump);
        el("path", { d: "M-7,-21 L-7.4,-4 M-1.5,-22 L-1.2,-2 M5,-21 L5.4,-3", fill: "none", stroke: "#4a3220", "stroke-width": 0.6, "stroke-linecap": "round" }, E.stump);
        el("ellipse", { cx: 0, cy: -24, rx: 11, ry: 3.2, fill: "#c9a26b", stroke: INK, "stroke-width": 1 }, E.stump);
        el("ellipse", { cx: 0.4, cy: -24, rx: 6, ry: 1.6, fill: "none", stroke: "#9c7646", "stroke-width": 0.5 }, E.stump);
        el("path", { d: "M2,-24.6 L6.8,-23.4", fill: "none", stroke: "#5a3d25", "stroke-width": 0.6, "stroke-linecap": "round" }, E.stump); // an old axe cut
        // the log standing on it
        el("path", { d: "M-6.5,-41 L-6.5,-24.6 C-6.5,-23 6.5,-23 6.5,-24.6 L6.5,-41 Z", fill: "#7a5636", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, E.log);
        el("path", { d: "M-3.4,-39 L-3.6,-26 M2.4,-38.6 L2.2,-25.4", fill: "none", stroke: "#4a3220", "stroke-width": 0.5 }, E.log);
        el("ellipse", { cx: 0, cy: -41, rx: 6.5, ry: 2, fill: WOOD40, stroke: INK, "stroke-width": 0.9 }, E.log);
        el("ellipse", { cx: 0, cy: -41, rx: 2.6, ry: 0.8, fill: "none", stroke: "#a9824c", "stroke-width": 0.45 }, E.log);
        E.half = (side) => { // one half-log upright about its own bottom centre: the bark side out, the pale split face toward the middle
          const G = el("g", { opacity: 0 }, E.halves), x0 = side < 0 ? -6.5 : 0;
          el("path", { d: `M${x0},-16.4 L${x0 + 6.5},-16.4 L${x0 + 6.5},0 L${x0},0 Z`, fill: "#7a5636", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, G);
          el("path", { d: "M0,-15.6 L0,-0.8", fill: "none", stroke: WOOD40, "stroke-width": 1.5, "stroke-linecap": "round" }, G);
          return G;
        };
        E.pairs = [];
        E.chipEls = Array.from({ length: 7 }, (_, i) => el("path", { d: "M-1.2,-0.5 L1.2,-0.7 L1,0.6 L-1.1,0.5 Z", fill: i % 2 ? WOOD40 : "#a9824c", stroke: INK, "stroke-width": 0.35, opacity: 0 }, E.chips));
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage;
        const s = o.s ?? (S ? scaleAt(S.plate, o.y, o.x) : 1);
        o._z = o.z ?? o.y;
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        E.G.setAttribute("transform", `translate(${o.x.toFixed(1)},${o.y.toFixed(1)}) scale(${s.toFixed(3)})`);
        const sp = [...(o.splits || []), ...(o._sp40 || [])].sort((a, b) => a - b);
        // the log: before the first split, and ≈ 0.9 s after each split until the next one
        let showLog = o.log !== false;
        if (sp.length) { const last = sp.filter((x) => x <= t).pop(); if (last != null) { const next = sp.find((x) => x > last); showLog = o.log !== false && t >= last + 0.9 && next != null; } }
        E.log.setAttribute("opacity", showLog ? 1 : 0);
        // the halves: one pair per split that has happened (the earlier ones lie a little further out, alternating)
        while (E.pairs.length < sp.length) E.pairs.push([E.half(-1), E.half(1)]);
        sp.forEach((T0, i) => {
          const pr = E.pairs[i], tau = t - T0;
          for (const [k, side] of [[0, -1], [1, 1]]) {
            const G = pr[k]; if (tau < 0) { G.setAttribute("opacity", 0); continue; }
            const u = clamp(tau / 0.42, 0, 1), e = 1 - (1 - u) * (1 - u), out = 13 + (i % 3) * 5, arc = 9;
            const x = side * (1.6 + e * out), y = -24.6 * (1 - u) + 0 * u - Math.sin(u * Math.PI) * arc, rot = side * 90 * sm40(u * 1.15);
            G.setAttribute("opacity", 1); G.setAttribute("transform", `translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${rot.toFixed(1)})`);
          }
        });
        // chips at the newest split within 0.5 s
        const cur = sp.filter((x) => x <= t).pop(), tc = cur != null ? t - cur : -1;
        E.chipEls.forEach((p, i) => {
          if (o.chips === false || tc < 0 || tc > 0.5) { p.setAttribute("opacity", 0); return; }
          const a = (-150 + i * 22) * Math.PI / 180, v = 22 + (i * 7) % 13, x = Math.cos(a) * v * tc * 2.2, y = -41 + Math.sin(a) * v * tc * 2.2 + 60 * tc * tc;
          p.setAttribute("opacity", (1 - tc / 0.5).toFixed(2)); p.setAttribute("transform", `translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${(i * 57 + tc * 700).toFixed(0)})`);
        });
      },
    };

    // ---------------- OBJ woodpile { x, y (floor under its middle), s?, w? (units, 64), rows? (4), z? } — split logs stacked ends-out
    OBJ.woodpile = {
      make(g, o) {
        const E = { G: el("g", {}, g) }, w = o.w ?? 64, rows = o.rows ?? 4, R = 3.6;
        const r = rng(hash("woodpile" + (o.id || "") + o.x + o.y));
        el("path", { d: `M${-w / 2 - 2},0 L${w / 2 + 2},0 L${w / 2 + 2},1.4 L${-w / 2 - 2},1.4 Z`, fill: "#4a3a2c", stroke: INK, "stroke-width": 0.8 }, E.G); // the bearers
        for (let j = 0; j < rows; j++) {
          const n = Math.floor(w / (R * 2)) - (j % 2), x0 = -((n - 1) * R * 2) / 2;
          for (let i = 0; i < n; i++) {
            const cx = x0 + i * R * 2 + (r() - 0.5) * 0.8, cy = -R - j * R * 1.75 + (r() - 0.5) * 0.5, half = r() < 0.55;
            if (half) el("path", { d: `M${(cx - R).toFixed(2)},${cy.toFixed(2)} A${R},${R} 0 0 1 ${(cx + R).toFixed(2)},${cy.toFixed(2)} Z`, fill: WOOD40, stroke: INK, "stroke-width": 0.7 }, E.G);
            else el("circle", { cx: cx.toFixed(2), cy: cy.toFixed(2), r: R, fill: WOOD40, stroke: INK, "stroke-width": 0.7 }, E.G);
            el("circle", { cx: cx.toFixed(2), cy: (cy - (half ? R * 0.35 : 0)).toFixed(2), r: (R * 0.38).toFixed(2), fill: "none", stroke: "#a9824c", "stroke-width": 0.4 }, E.G);
          }
        }
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage;
        const s = o.s ?? (S ? scaleAt(S.plate, o.y, o.x) : 1);
        o._z = o.z ?? o.y;
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        E.G.setAttribute("transform", `translate(${o.x.toFixed(1)},${o.y.toFixed(1)}) scale(${s.toFixed(3)})`);
      },
    };
  }
  // ---- motion 40 END (stage)
