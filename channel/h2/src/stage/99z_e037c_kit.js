  // ================================================================ H2-E037 ENGINE PASS C · 6–9. STAIRS CHECK, TV PALLETS, SHOCK_STIFF, LIFT KNOCK (2026-11-29)
  // No motion level: new names / keys only (+ a validate warning).
  // 6. A stair flight measured head-on (`grounds[].line` + `steps` with the line running INTO the picture: |dx| < 0.5·|dy|) breaks the
  //    side-on stair model (motion 6 / stairFeet reads the feet height along SCREEN x: off the 6-px-wide line it extrapolates hundreds of px,
  //    and any foot within 60 px of the line takes it — figures in the yard next to the steps drew ~150 px low). The engine now WARNS on it
  //    (validate: "climb: STAIRS …"); the fix is the plate meta: a head-on flight is an `area` / `poly` ground (its own size line), no
  //    `line` / `steps` (guide/climbing.md "Head-on steps").
  // 7. furniture kind "tv_pallet" (the motion-46 box model, H2Stage.B46.FUR): a wooden pallet (deck boards on three runners) piled with
  //    flat-boxed TVs stood on edge, five deep, two tiers (1.6 m), plain cardboard (no print) — pushes / drags / skids / topples / stacks like
  //    every furniture piece (`moves`, `push`, `assault` jolts, `pushable`). `tiers?` is not a key: two tiers; `color` = the cardboard.
  //    "tv_pallet_low" = one tier (0.95 m, the dock pallets with a jack under them).
  // 8. Kill style "shock_stiff" (crowd kill waves — `kill: { …, style: "shock_stiff", fall? }` incl. the water_surge wave `{ shock, style }`
  //    — and an actor's `down: { style: "shock_stiff" }`): the body jerks RIGID (arms out, legs locked, a fast tremble), a small blue crackle
  //    runs over it, then it topples stiff as a plank and lies; a wisp of smoke rises from it for ~2.5 s. In a flooded shot with `wade` the
  //    lying body goes under the water line (the wade cut). Give the wave `fall` ≈ 1.3 (s) so the rigid beat reads.
  //    `dead_sea { …, shock, style: "shock_stiff" }`: each tiny far figure stiffens (arms out) with a blue flicker, then folds under and
  //    smokes, instead of SP01's plain fold.
  // 9. scissor_lift riders hit by a blow: lift `knock: true | { d? (m, 0.3), dur? (0.28) }` — every `strike` on a rider standing on this lift
  //    slides him along the deck away from the striker at the contact (clamped inside the end rails); a rider's own step
  //    `knock: { d?, dir? (+1 along the platform's +x end, −1), dur? }` does it once. Rider step `over_rail: { end?: "end" | "end0" (default:
  //    the end nearer him / he is moving to), dur? (0.45), dead?: true }` — he stumbles along the deck into the end rail and folds over it
  //    (the lift's own `end` seat: hips on the top rail, slump_over), one actor (no seat swap / twin).
  {
    // ---------------------------------------------------------------- 6. head-on stair lines → a warning
    HOOKS.onMount("e037c_stairs", {
      pre(S) {
        const arr = (v) => (Array.isArray(v) ? v : v && typeof v === "object" ? Object.values(v) : []);
        const G = arr(plateMeta(S.plate).grounds).concat(arr(S.shot.stage && S.shot.stage.grounds));
        for (const g of G) {
          if (!g || !(g.steps > 0) || !Array.isArray(g.line) || g.line.length < 2) continue;
          const a = g.line[0], b = g.line[g.line.length - 1], dx = Math.abs(b[0] - a[0]), dy = Math.abs(b[1] - a[1]);
          if (dx < 0.5 * dy) (S._clwarn ||= []).push(`${g.id || "ground"}: STAIRS — the flight's line runs into the picture (dx ${Math.round(dx)} px, dy ${Math.round(dy)} px): the side-on stair model drops figures near it ~100+ px — measure a head-on flight as an area / poly ground without line / steps (guide/climbing.md "Head-on steps")`);
        }
      },
    });
    // ---------------------------------------------------------------- 7. tv_pallet
    const FURg = window.H2Stage && window.H2Stage.B46 && window.H2Stage.B46.FUR;
    if (FURg && !FURg.tv_pallet) {
      const U = 100 / 1.8, pal = (W, D) => { const P = []; for (const x of [-W / 2 + 4, 0, W / 2 - 4]) P.push({ c: [x, 0, 0], s: [7, 5.5, D], col: "#6e5236" }); for (let k = 0; k < 5; k++) P.push({ c: [0, 5.5, -D / 2 + 4 + (k * (D - 8)) / 4], s: [W, 1.8, 7.5], col: "#b48a5a" }); return P; };
      const boxes = (W, D, tiers) => {
        const P = [], bw = W - 3, bh = 0.72 * U, bt = 0.17 * U, n = Math.max(1, Math.floor((D - 2) / (bt + 0.6)));
        const tones = ["body", "#c8a873", "#bf9e68", "body", "#c4a36d"];
        for (let r = 0; r < tiers; r++) for (let k = 0; k < n; k++) P.push({ c: [0, 7.3 + r * (bh + 0.4), -D / 2 + 1 + bt / 2 + k * (bt + 0.6)], s: [bw, bh, bt], col: tones[(k + r * 2) % tones.length] });
        return P;
      };
      const W = 1.2 * U, D = 1.0 * U;
      FURg.tv_pallet = { W, D, H: 7.3 + 2 * (0.72 * U + 0.4), body: "#c9aa74", top: "#d6b985", dark: "#6e5236", parts: [...pal(W, D), ...boxes(W, D, 2)] };
      FURg.tv_pallet_low = { W, D, H: 7.3 + 0.72 * U + 0.4, body: "#c9aa74", top: "#d6b985", dark: "#6e5236", parts: [...pal(W, D), ...boxes(W, D, 1)] };
    }
    // ---------------------------------------------------------------- 8. shock_stiff
    if (typeof DOWN !== "undefined" && !DOWN.shock_stiff) {
      const RIG = (j) => ({ lean: j * 1.5, bob: 0, ht: -10 + j * 3, legs: [{ a: 3, k: 0 }, { a: -3, k: 0 }], arms: [{ a: 92 + j * 6, e: -2 }, { a: 84 - j * 5, e: 3 }] });
      // the rigid beat (≈ 45 % of the fall), the plank topple (straight body, lean grows), lying on the back
      DOWN.shock_stiff = [[RIG(0), 0.03], [RIG(1), 0.08], [RIG(-1), 0.13], [RIG(1), 0.18], [RIG(-1), 0.23], [RIG(1), 0.28], [RIG(-0.6), 0.34], [RIG(0.4), 0.42],
        [{ lean: -38, bob: 2, ht: -12, legs: [{ a: 6, k: 0 }, { a: -2, k: 0 }], arms: [{ a: 110, e: 0 }, { a: 96, e: 4 }] }, 0.62],
        [{ lean: -72, bob: 10, ht: -14, legs: [{ a: 10, k: 4 }, { a: 2, k: 6 }], arms: [{ a: 130, e: 6 }, { a: 118, e: 10 }] }, 0.78], ["lie_back", 0.92]];
    }
    // the crackle + the smoke over every shock_stiff body (crowd members and actors)
    const shk = (seed) => { let s = seed | 0 || 1; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; };
    const F1 = (v) => (Math.round(v * 10) / 10).toString();
    function shockBodies(S) {
      const out = [];
      for (const cw of S.crowds || []) {
        const C = cw.C; if (!C.kill || typeof crowdKills !== "function") continue;
        let K = null; try { K = C._kills || crowdKills(C, cw.m); } catch (e) { K = null; } if (!K) continue;
        cw.m.forEach((m, i) => { const k = K[i]; if (!k || k.style !== "shock_stiff") return; out.push({ F: m.F, t: k.t, dur: k.dur ?? 1.3, at: (tt) => { const p = crowdState(C, m, tt), s = scaleAt(S.plate, p.y, p.x, C.ground) * (C.scale || 1); return { x: p.x, y: p.y, s, f: p.dir || m.face || 1 }; }, seed: i * 7 + 3 }); });
      }
      for (const A of S.list || []) for (const q of A.do || []) {
        const D = q && q.down, sty = D && (typeof D === "string" ? D : D.style); if (sty !== "shock_stiff") continue;
        out.push({ t: q.t ?? 0, dur: (typeof D === "object" && D.dur) || 1.3, at: () => { const c = A.cur; return c && Number.isFinite(c.x) ? { x: c.x, y: c.y, s: c.rideS || c.sNow || 1, f: c.face || 1 } : null; }, seed: String(A.key).length * 13 + 5 });
      }
      return out;
    }
    OBJ.__shk37 = {
      make(g, o) { const E = { G: el("g", {}, g) }; E.glow = el("path", { fill: "none", stroke: "#7fd3ff", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, E.G); E.arc = el("path", { fill: "none", stroke: "#eef9ff", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, E.G); E.sm = Array.from({ length: 48 }, () => el("circle", { fill: "#8d9094", opacity: 0 }, E.G)); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const B = on && S ? (o._B || (o._B = shockBodies(S))) : [];
        let arc = "", sw = 1.2, smI = 0;
        for (const b of B) {
          const a = t - b.t, rig = b.dur * 0.45;
          if (a >= -0.02 && a < rig + 0.06) {
            const P = b.at(b.t + Math.min(a, rig)); if (P) {
              const hs = 100 * P.s, r = shk(b.seed * 31 + Math.floor(t * 24));
              for (let k = 0; k < 2; k++) { let x = P.x + (r() - 0.5) * 0.16 * hs, y = P.y - (0.3 + r() * 0.45) * hs; arc += `M${F1(x)},${F1(y)}`; for (let j = 0; j < 3; j++) { x += (r() - 0.5) * 0.12 * hs; y += (r() - 0.5) * 0.1 * hs; arc += `L${F1(x)},${F1(y)}`; } }
              sw = Math.max(sw, 0.008 * hs);
            }
          }
          if (a > rig * 0.6 && a < rig + 2.8) {
            const P = b.at(b.t + b.dur); if (!P) continue; const hs = 100 * P.s, age = a - rig * 0.6;
            for (let k = 0; k < 4 && smI < E.sm.length; k++, smI++) { const u = ((age / 1.6) + k / 4) % 1, fade = clamp(1 - age / 2.8, 0, 1) * clamp(age / 0.3, 0, 1); const c = E.sm[smI];
              c.setAttribute("cx", F1(P.x + P.f * 0.1 * hs + Math.sin(u * 5 + k + b.seed) * 0.06 * hs)); c.setAttribute("cy", F1(P.y - 0.08 * hs - u * 0.55 * hs)); c.setAttribute("r", F1((0.02 + 0.07 * u) * hs)); c.setAttribute("opacity", (0.42 * (1 - u) * fade).toFixed(3)); }
          }
        }
        for (; smI < E.sm.length; smI++) E.sm[smI].setAttribute("opacity", 0);
        // in a flooded shot the lying body goes under: the wade cut (drawn earlier this frame) is deepened once it has landed
        if (o._wet && typeof applySink === "function") for (const b of B) { if (!b.F) continue; const a = t - b.t - b.dur; if (a < 0) continue; applySink(b.F, { depth: 0.2 + 0.38 * clamp(a / 0.6, 0, 1), edge: "water" }, t, S.sinkDefs, ("shk37" + (b.F.id || b.seed)).replace(/[^a-zA-Z0-9_-]/g, "")); }
        E.arc.setAttribute("d", arc || "M0,0"); E.glow.setAttribute("d", arc || "M0,0");
        E.arc.setAttribute("stroke-width", F1(sw)); E.glow.setAttribute("stroke-width", F1(sw * 2.6)); E.arc.setAttribute("opacity", arc ? 1 : 0); E.glow.setAttribute("opacity", arc ? 0.4 : 0);
      },
    };
    HOOKS.onMount("e037c_shock", {
      post(S) {
        const want = (S.crowds || []).some((cw) => [].concat(cw.C.kill || []).some((W) => W && W.style === "shock_stiff")) || (S.list || []).some((A) => (A.do || []).some((q) => q && q.down && (q.down === "shock_stiff" || q.down.style === "shock_stiff")));
        if (!want || S.objs.some((x) => x.o.type === "__shk37")) return;
        const st = S.shot.stage || {}, wet = !!(st.water || (S.objs || []).some((x) => x.o && (x.o.type === "wade" || x.o.type === "floodwater")));
        const o = { type: "__shk37", id: "__shk37", _stage: S, _wet: wet }, g = el("g", {}, S.front); S.objs.push({ o, g, E: OBJ.__shk37.make(g, o), sortable: false });
      },
    });
    // dead_sea style "shock_stiff"
    const DS = OBJ.dead_sea;
    if (DS && DS.draw) {
      const circ = (x, y, r) => `M${F1(x - r)},${F1(y)}a${F1(r)},${F1(r)} 0 1,0 ${F1(2 * r)},0a${F1(r)},${F1(r)} 0 1,0 ${F1(-2 * r)},0`;
      const surgeT = (so, p) => (inPoly(so.area || [[0, 0], [1920, 0], [1920, 1080], [0, 1080]], p[0], p[1]) ? (so.at ?? 0) + Math.hypot(p[0] - so.from[0], (p[1] - so.from[1]) / (so.flatten ?? 0.45)) / (so.speed ?? 1100) : null);
      const smq = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
      OBJ.dead_sea = {
        ...DS,
        draw(E, o, t, on, S) {
          if (o.style !== "shock_stiff" || !o.shock) return DS.draw(E, o, t, on, S);
          E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
          if (!E.blue) { E.blue = el("path", { fill: "none", stroke: "#bfeaff", "stroke-linecap": "round", opacity: 0 }, E.G); E.smk = el("path", { fill: "#8d9094", stroke: "none", opacity: 0 }, E.G); }
          const so = S && S.objs.find((q) => q.o.type === "water_surge" && q.o.id === o.shock), sO = so && so.o, tw = o.toward, sp = o.speed ?? 14, tt = Math.max(0, t - (o.at ?? 0));
          let b = "", h = "", lp = "", rg = "", bl = "", sk = "", mx = 0;
          for (const P of E.P) {
            const s = P.sz;
            let x = P.x, y = P.y; if (tw) { const dx = tw[0] - x, dy = tw[1] - y, L = Math.hypot(dx, dy) || 1, d = Math.min(L * 0.9, sp * (s / ((o.size && o.size[1]) || s)) * tt * (0.7 + 0.6 * P.w)); x += (dx / L) * d; y += (dy / L) * d * 0.5; }
            let tk = null; if (sO) { if (P._tk37 === undefined) P._tk37 = surgeT(sO, [P.x, P.y]); tk = P._tk37 != null ? P._tk37 + P.w * 0.05 : null; if (tk != null && tw) { const dx = tw[0] - P.x, dy = tw[1] - P.y, L = Math.hypot(dx, dy) || 1, d = Math.min(L * 0.9, sp * (s / ((o.size && o.size[1]) || s)) * Math.max(0, tk - (o.at ?? 0)) * (0.7 + 0.6 * P.w)); if (t >= tk) { x = P.x + (dx / L) * d; y = P.y + (dy / L) * d * 0.5; } } }
            const dead = tk != null && t >= tk, rigid = dead && t < tk + 0.5, fu = dead ? smq((t - tk - 0.5) / 0.45) : 0, dirx = tw ? Math.sign(tw[0] - x) || 1 : 1;
            if (o.water !== false) rg += `M${F1(x - s * 0.13)},${F1(y)}a${F1(s * 0.13)},${F1(s * 0.035)} 0 1,0 ${F1(s * 0.26)},0a${F1(s * 0.13)},${F1(s * 0.035)} 0 1,0 ${F1(-s * 0.26)},0`;
            if (dead && t > tk + 0.7 && t < tk + 3.2) { const a = t - tk - 0.7, u = (a / 1.5) % 1, fade = clamp(1 - a / 2.5, 0, 1); sk += circ(x + dirx * s * 0.12 + Math.sin(u * 6 + P.ph) * s * 0.04, y - s * (0.06 + 0.4 * u), s * (0.03 + 0.06 * u) * fade); }
            if (fu >= 1) { lp += `M${F1(x - dirx * s * 0.2)},${F1(y)}q${F1(dirx * s * 0.12)},${F1(-s * 0.09)} ${F1(dirx * s * 0.3)},${F1(-s * 0.02)}`; h += circ(x + dirx * s * 0.16, y - s * 0.04, s * 0.075); continue; }
            const jit = rigid ? Math.sin(t * 90 + P.ph * 7) * s * 0.012 : 0;
            const sway = dead ? jit : Math.sin(t * 2.4 + P.ph) * s * 0.025, bob = dead ? 0 : Math.abs(Math.sin(t * 2.4 + P.ph)) * s * 0.02;
            const lean = fu * 1.45, hd = s * 0.62 * (1 - fu * 0.5), hr = s * 0.1;
            const top = [x + sway + Math.sin(lean) * hd * dirx * 0.6, y - bob - Math.cos(lean) * hd + fu * s * 0.12];
            b += `M${F1(x)},${F1(y - s * 0.02)}L${F1(top[0])},${F1(top[1] + hr)}`;
            if (rigid || fu > 0) { const yA = top[1] + hr * 2.4, ex = s * (0.24 - 0.08 * fu); b += `M${F1(top[0] - ex)},${F1(yA - s * 0.03)}L${F1(top[0] + ex)},${F1(yA - s * 0.03)}`; } // arms jerked out
            else { const ar = [top[0] + dirx * s * 0.2, top[1] + hr * 2.6]; b += `M${F1(top[0])},${F1(top[1] + hr * 2.2)}L${F1(ar[0])},${F1(ar[1])}M${F1(top[0])},${F1(top[1] + hr * 2.6)}L${F1(ar[0] - dirx * s * 0.02)},${F1(ar[1] + s * 0.04)}`; }
            h += circ(top[0], top[1], hr);
            if (rigid) { const r = shk(P.k * 17 + Math.floor(t * 24)); let cx = x + (r() - 0.5) * s * 0.2, cy = y - s * (0.2 + r() * 0.4); bl += `M${F1(cx)},${F1(cy)}`; for (let j = 0; j < 3; j++) { cx += (r() - 0.5) * s * 0.25; cy += (r() - 0.5) * s * 0.2; bl += `L${F1(cx)},${F1(cy)}`; } }
            mx = Math.max(mx, s);
          }
          const sw = Math.max(0.8, mx * 0.02);
          E.body.setAttribute("d", b); E.body.setAttribute("stroke-width", (sw * 1.5).toFixed(2)); E.heads.setAttribute("d", h); E.heads.setAttribute("stroke-width", (sw * 0.7).toFixed(2)); E.lump.setAttribute("d", lp); E.lump.setAttribute("stroke-width", (sw * 1.5).toFixed(2)); E.ring.setAttribute("d", rg); E.flash.setAttribute("opacity", 0);
          E.blue.setAttribute("d", bl || "M0,0"); E.blue.setAttribute("stroke-width", (sw * 0.9).toFixed(2)); E.blue.setAttribute("opacity", bl ? 0.95 : 0);
          E.smk.setAttribute("d", sk || "M0,0"); E.smk.setAttribute("opacity", sk ? 0.45 : 0);
        },
      };
    }
    // ---------------------------------------------------------------- 9. scissor-lift riders: knock-back along the deck, over the end rail
    const SL = OBJ.scissor_lift;
    if (SL && SL.seat && SL.seatCur) {
      const kvL = (k, t, d0) => (typeof E37A !== "undefined" ? E37A.kv(k, t, d0) : d0);
      const deckUV = (A) => { const nm = String(A.seat || "deck").split("@"); return nm[0] === "deck" ? [nm[1] != null ? +nm[1] : 0.5, nm[2] != null ? +nm[2] : 0.5] : null; };
      HOOKS.onMount("e037c_lift", {
        pre(S) {
          if (S._lk37) return; const lifts = (S.objs || []).filter((x) => x.o.type === "scissor_lift"); if (!lifts.length) return; S._lk37 = true;
          for (const L of lifts) {
            const o = L.o, riders = (S.list || []).filter((A) => A.ride === o.id && deckUV(A)), len = o.len ?? 2.6, span = Math.max(0.5, len - 0.5);
            if (!riders.length) continue;
            const kn = o.knock === true ? {} : o.knock || null, pushes = [];
            for (const A of riders) for (const q of A.do || []) if (q && q.knock) pushes.push({ A, t: q.t ?? 0, d: q.knock.d ?? (kn ? kn.d : null) ?? 0.3, dir: q.knock.dir ?? null, dur: q.knock.dur ?? (kn && kn.dur) ?? 0.28, by: null });
            if (kn) for (const B of S.list || []) for (const q of B.do || []) { const st = q && q.strike; if (!st || !st.target) continue; const A = S.actors[st.target]; if (!A || !riders.includes(A)) continue; pushes.push({ A, t: q.t ?? 0, d: kn.d ?? 0.3, dir: null, dur: kn.dur ?? 0.28, by: B }); }
            pushes.sort((a, b) => a.t - b.t);
            for (const P of pushes) {
              const A = P.A, uv = deckUV(A), u0 = kvL(A.deck, P.t, uv[0]);
              let dir = P.dir;
              if (dir == null && P.by) { const bu = P.by.ride === o.id && deckUV(P.by) ? kvL(P.by.deck, P.t, deckUV(P.by)[0]) : null; if (bu != null) dir = Math.sign(u0 - bu) || 1; else { const bx = (P.by.cur && P.by.cur.x) ?? P.by.x ?? 960, ax = SL.seat(o, A.seat, P.t, S).x; const a = SL.seat(o, "deck@0@0.5", P.t, S).x, b = SL.seat(o, "deck@1@0.5", P.t, S).x; dir = Math.sign((ax - bx) * (b - a)) || 1; } }
              if (dir == null) dir = 1;
              const u1 = clamp(u0 + (dir * P.d) / span, 0.04, 0.96);
              const K = Array.isArray(A.deck) ? A.deck.slice() : [[0, uv[0]]];
              const after = K.filter((k) => k[0] > P.t + P.dur).map((k) => [k[0], k[1] + (u1 - u0)]);
              A.deck = K.filter((k) => k[0] < P.t).concat([[P.t, u0], [+(P.t + P.dur).toFixed(3), u1]], after);
              (S._lk37ev ||= []).push({ t: P.t, key: A.key, kind: "knock" });
            }
            // over_rail: slide to the end rail, fold over it
            for (const A of riders) for (const q of A.do || []) {
              if (!q || !q.over_rail) continue; const R = q.over_rail === true ? {} : q.over_rail, t0 = q.t ?? 0, dur = R.dur ?? 0.45, uv = deckUV(A), u0 = kvL(A.deck, t0, uv[0]);
              const vel = kvL(A.deck, t0, uv[0]) - kvL(A.deck, Math.max(0, t0 - 0.2), uv[0]);
              const end = R.end || (Math.abs(vel) > 0.01 ? (vel > 0 ? "end" : "end0") : u0 >= 0.5 ? "end" : "end0"), uE = end === "end" ? 0.96 : 0.04;
              Object.defineProperty(A, "_ovr37", { value: { t0, t1: t0 + dur, u0, uE, v: uv[1], end }, writable: true, configurable: true, enumerable: false });
              A.do = (A.do || []).concat([{ t: t0, pose: { lean: 24, bob: 6, legs: [{ a: 18, k: 16 }, { a: -14, k: 8 }], arms: [{ a: 60, e: 20 }, { a: 40, e: 30 }] }, blend: Math.min(0.2, dur * 0.4) }, { t: +(t0 + dur * 0.8).toFixed(3), pose: "slump_over", blend: 0.32 }, ...(R.dead ? [{ t: +(t0 + dur + 0.2).toFixed(3), expr: "dead" }] : [])]).sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
              (S._lk37ev ||= []).push({ t: t0 + dur * 0.8, key: A.key, kind: "rail_hit" });
            }
          }
        },
      });
      OBJ.scissor_lift = {
        ...SL,
        ...(Array.isArray(SL.keys) ? { keys: SL.keys.concat(["knock"]) } : {}),
        seatCur(o, A, cur, t, S, p) {
          SL.seatCur(o, A, cur, t, S, p);
          const R = A._ovr37; if (!R || t < R.t0) return;
          const u = clamp((t - R.t0) / Math.max(0.05, R.t1 - R.t0), 0, 1), e = u * u * (3 - 2 * u);
          const D = SL.seat(o, `deck@${lerp(R.u0, R.uE, Math.min(1, e * 1.15)).toFixed(4)}@${R.v}`, t, S), Eo = SL.seat(o, R.end, t, S), w = clamp((u - 0.7) / 0.3, 0, 1), ww = w * w * (3 - 2 * w);
          cur.x = lerp(D.x, Eo.x, ww); cur.y = lerp(D.y, Eo.y, ww); cur.rideS = lerp(D.s, Eo.s, ww); if (u >= 0.7) cur.face = Eo.face;
        },
      };
      window.H2Stage.LIFT37 = { events: (S) => (S._lk37ev || []).slice() };
    }
    // ---------------------------------------------------------------- foley (pipeline/h2/foley.mjs "H2-E037 pass C"): existing kit groups only
    window.H2Stage.E037C = {
      events(S) {
        const out = [];
        for (const e of S._lk37ev || []) { const A = S.actors[e.key], x = A && A.cur ? A.cur.x : 960; out.push({ T: e.t, g: "rail-rattle", x, vol: e.kind === "rail_hit" ? 0.9 : 0.65, why: e.kind === "rail_hit" ? "a body folds over the lift rail" : "knocked back against the lift rail", key: "e37c_" + e.kind + "_" + e.key + "_" + Math.round(e.t * 100) }); }
        let last = -9;
        for (const b of shockBodies(S).sort((a, c) => a.t - c.t)) { if (b.t - last < 0.25) continue; last = b.t; const P = b.at(b.t); out.push({ T: b.t, g: "arc-crackle", x: P ? P.x : 960, vol: 0.6, why: "a body stiffens in the current", key: "e37c_shk_" + Math.round(b.t * 100) }); }
        return out;
      },
    };
  }
  // ---- H2-E037 engine pass C · 6–9 END
