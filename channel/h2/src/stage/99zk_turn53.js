  // ================================================================ TURN — the living turn into the dead INSIDE one shot (motion 53, 2026-12-02)
  // Owner 2026-12-02: a person bitten / dying must become one of the dead ON SCREEN, the same figure — not a hidden `<id>@dead` actor
  // unhidden at the same spot (the H2-E037 sh_s1_007_2 swap = a pop). Gate S.m53 (cast / shot motion ≥ 53); below it a `turn` step /
  // `turned` key is ignored (S._tn53warn → validate). Guide pipeline/h2/guide/turning.md, docs/h2-engine-passes.md "Turn (motion 53)".
  //   · step `{ t, turn: "slow" | "fast" | "wake" | { style, dur?, fall?, fill?, bite?, drop? } }` on a LIVING actor:
  //       slow (≈ 5 s; 4.1 s when it is already down at t): collapse (`down` alive) → convulsions on the floor that grow → a still beat,
  //            eyes shut → the head fill turns to the dead fill (0.8 s) → the eyes snap open (zombie) + one twitch → it gets up into
  //            `z_stand` → a first lurch.
  //       fast (≈ 1.8 s, a bite in a fight): standing convulse (tremble + jolts; a held prop is dropped) → the head snaps back, eyes shut →
  //            fill (0.4 s) → zombie eyes, `z_stand`, lurches forward at once.
  //       wake (≈ 2.6 s): a body on the floor (its `down`, else one is added at t 0) — a hand twitches, the other, the fill turns fast →
  //            eyes open → a stiff sit-up (legs straight, arms out) → up → lurch.
  //     The steps are ordinary steps written at mount (down / rise / pose / expr / jolt / tremble / head / drop); the planner's later steps
  //     (a shamble go, a lunge, grips) follow from `end`. Identity is kept: hair, headwear, garment, accessories never change — only the
  //     head fill, the eyes / default expression, the clawed fingers and from the swap on every engine read of `spec.kind` (gait, z_* poses,
  //     no idle / flinch, smear, thermal). Optional `bite: true | { hand, color }` = a small dark-brown bite mark on that forearm from the bite (never red).
  //   · actor key `turned: true | { bite? }` — starts already turned (the shots after the turn): same actor key, the same dead fill.
  // The dead fill: `turn.fill`, else the cast's `<id>@dead` variant head fill, else the world head_fills picked by hash(<id>@dead:0) — the same
  // for every shot. Per frame (S._pre53, one line at the top of renderShot) A.spec / A.F.spec = the living or the dead spec, the fill lerps,
  // the fingers path is on from the swap. Mount-time passes see the LIVING spec (its own blows before the turn are a fighter's; blows AT it
  // after the turn in the same shot are kept as written — dead-only auto picks skip it). Pure in t (the down cache is pre-warmed live).
  // H2Stage.TURN53: summary(S) → [{ key, style, T, swap, end, rise, turned }] (gates), events(S) → foley, warn(S), isDead(A, t).
  {
    const hidT = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
    const BASE53 = { slow: 5.0, fast: 1.8, wake: 2.6 };
    const LIEBACK53 = /^(back|flat_back|spin|thrown|blast_back|wake53)$/;
    const hex53 = (c) => { const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c || "").trim()); if (!m) return null; let h = m[1]; if (h.length === 3) h = h.split("").map((x) => x + x).join(""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
    const mix53 = (a, b, u) => { if (u <= 0) return a; if (u >= 1) return b; const A = hex53(a), B = hex53(b); if (!A || !B) return u < 0.5 ? a : b; return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, "0")).join(""); };
    // the stiff sit-up of a waking body (legs straight on the floor, back upright, arms out in front) — RISE / DOWN rows of their own
    const STIFF53 = { lean: 2, bob: 42, legs: [{ ik: [44, -1], bend: "up" }, { ik: [40, -1], bend: "up" }], arms: [{ a: 84, e: -4 }, { a: 78, e: -8 }] };
    if (!RISE.wake53) { RISE.wake53 = ["lie_back", STIFF53, "crouch"]; DOWN.wake53 = DOWN.back; }
    function deadFill53(A, live, cfg) {
      if (cfg && typeof cfg.fill === "string") return cfg.fill;
      const D = data(), cast = D.cast || {}, world = D.world || {}, base = String(A.who || "").split("@")[0];
      const ch = cast.characters && cast.characters[base], v = ch && ch.variants && ch.variants.dead;
      if (v && v.head && v.head.fill) return v.head.fill;
      const fills = Array.isArray(world.head_fills) && world.head_fills.length ? world.head_fills : ["#b9c4a3"];
      const r = rng(hash((ch ? base : live.id || A.key) + "@dead:0"));
      return fills[Math.floor(r() * fills.length)];
    }
    function normTurn53(v) {
      const o = typeof v === "string" ? { style: v } : v && typeof v === "object" ? { ...v } : { style: "slow" };
      if (!BASE53[o.style]) o.style = "slow";
      return o;
    }
    // the figure built from the living spec gets what a dead figure has: the claw-finger path (off until the swap), the bite stain
    function prepFig53(A, R, bite) {
      const F = A.F;
      if (!R.fing) { const p = el("path", { fill: "none", stroke: H.INK || "#111", "stroke-width": 1.1, "stroke-linecap": "round" }, null); F.g.insertBefore(p, F.body.nextSibling); R.fing = p; }
      if (bite && !R.biteG) {
        const a = { type: "__bite53", hand: typeof bite === "object" && bite.hand != null ? bite.hand : 1, color: (typeof bite === "object" && bite.color) || "#4a3a2a" }; // plain dark brown, no red hue (2nd review)
        const gg = el("g", {}, null); F.g.insertBefore(gg, F.hands[0]);
        F.acc.push({ a, def: BITE53, o: BITE53.make(F, a, gg), g: gg }); R.biteG = gg;
      }
    }
    // the bite mark (review 2026-12-02: the whole brown sleeve read as a two-tone jacket): a small dark-brown patch on the forearm, two
    // darker tooth arcs across it — never red; drawn in figure units along the forearm of `hand` (1 = the near arm)
    const BITE53 = {
      make(F, a, g) { return { patch: el("path", { fill: a.color, stroke: "#2a2218", "stroke-width": 0.5 }, g), teeth: el("path", { fill: "none", stroke: "#241d15", "stroke-width": 0.7, "stroke-linecap": "round" }, g) }; },
      draw(o, J, a) {
        const i = a.hand === 0 ? 0 : 1, e = J.elbow && J.elbow[i], h = J.hand && J.hand[i];
        if (!e || !h) { o.patch.setAttribute("d", ""); o.teeth.setAttribute("d", ""); return; }
        const c = [e[0] + (h[0] - e[0]) * 0.55, e[1] + (h[1] - e[1]) * 0.55], ang = (Math.atan2(h[1] - e[1], h[0] - e[0]) * 180) / Math.PI;
        const tr = `translate(${c[0].toFixed(2)},${c[1].toFixed(2)}) rotate(${ang.toFixed(1)})`;
        o.patch.setAttribute("d", "M-2.6,0 C-2.4,-1.9 2.2,-2.1 2.7,-0.2 C2.9,1.6 -1.9,2.1 -2.6,0 Z"); o.patch.setAttribute("transform", tr);
        o.teeth.setAttribute("d", "M-1.5,-0.9 Q0,-0.2 1.5,-0.9 M-1.5,0.9 Q0,0.2 1.5,0.9"); o.teeth.setAttribute("transform", tr);
      },
    };
    function setLook53(A, R, dead, fill) {
      const F = A.F, sp = dead ? R.dead : R.live;
      if (A.spec !== sp) { A.spec = sp; F.spec = sp; }
      F.fingers = dead ? R.fing : null;
      if (!dead && R.fing && R._fd !== "") { R.fing.setAttribute("d", ""); R._fd = ""; } else if (dead) R._fd = null;
      if (fill !== R._fill) { R._fill = fill; if (F.headC) F.headC.setAttribute("fill", fill); if (F.mouthBg) F.mouthBg.setAttribute("fill", fill); }
    }
    // steps of each style, at base timing (scaled by dur / base); `lying` = already down at T
    function steps53(A, R, q, cfg, holding, lying) {
      const T = q.t, k = (cfg.dur ?? (R.style === "slow" && lying ? BASE53.slow - 0.9 : BASE53[R.style])) / (R.style === "slow" && lying ? BASE53.slow - 0.9 : BASE53[R.style]);
      const at = (u) => T + u * k, out = [];
      const push = (u, s) => out.push({ t: at(u), ...s, _tn53: 1 });
      if (R.style === "fast" && R.seat) { // motion 54: turns where it sits — the body convulses in the seat, the head snaps back, sits up dead
        const P = R.seat, up = cfg.pose !== undefined ? cfg.pose : P.up;
        push(0, { tremble: 0.7, expr: "terrified", jolt: { lean: 8, dur: 0.22 } });
        push(0.45, { expr: "wince47" });
        if (holding && cfg.drop !== false) push(0.22, { drop: cfg.drop && typeof cfg.drop === "object" ? { ...cfg.drop } : true });
        push(0.34, { jolt: { lean: -10, dur: 0.24 } });
        push(0.58, { jolt: { lean: 12, ht: 4, dur: 0.24 } });
        push(0.8, { jolt: { lean: -8, dur: 0.2 } });
        push(0.95, { jolt: { lean: -18, dur: 0.45 }, head: -30, expr: "eyes_closed", tremble: 0 });
        push(1.3, { head: null, expr: "zombie", jolt: { lean: 16, ht: 3, dur: 0.5 }, snap: { dur: 0.5, amp: 6, rate: 3 }, ...(up ? { pose: up, blend: 0.3 } : {}) });
        R.c0 = at(0.85); R.c1 = at(1.25); R.swap = at(1.3); R.end = at(1.8); R.conv = [at(0), at(0.95)]; R.rise = null;
        R.ev = [{ T: at(0.05), kind: "choke" }, { T: at(1.32), kind: "snarl" }];
        return out;
      }
      if (R.style === "fast") {
        push(0, { pose: "stagger", tremble: 0.7, expr: "terrified", jolt: { lean: 10, dur: 0.22 } });
        push(0.45, { expr: "wince47" });
        if (holding && cfg.drop !== false) push(0.22, { drop: cfg.drop && typeof cfg.drop === "object" ? { ...cfg.drop } : true }); // `drop: { to, ahead, rot }` = the ordinary drop step's fields (where it lands)
        push(0.34, { jolt: { lean: -12, dur: 0.24 } });
        push(0.58, { jolt: { lean: 14, ht: 5, dur: 0.24 } });
        push(0.8, { jolt: { lean: -10, dur: 0.2 } });
        push(0.95, { jolt: { lean: -24, dur: 0.45 }, head: -30, expr: "eyes_closed", tremble: 0 });
        push(1.3, { pose: "z_stand", head: null, expr: "zombie", jolt: { lean: 22, ht: 4, dur: 0.5 }, snap: { dur: 0.5, amp: 6, rate: 3 } });
        R.c0 = at(0.85); R.c1 = at(1.25); R.swap = at(1.3); R.end = at(1.8); R.conv = [at(0), at(0.95)]; R.rise = null;
        R.ev = [{ T: at(0.05), kind: "choke" }, { T: at(1.32), kind: "snarl" }];
        return out;
      }
      if (R.style === "slow") {
        let o = 0;
        if (!lying) { push(0, { down: { style: R.fall, dur: 0.9, alive: true }, expr: "wince47", ...(holding && cfg.drop !== false ? { drop: cfg.drop && typeof cfg.drop === "object" ? { ...cfg.drop } : true } : {}) }); push(0.6, { expr: "eyes_closed" }); o = 0.9; }
        else push(0, { expr: "eyes_closed" });
        const u = (x) => x - 0.9 + o; // base times written for a standing start
        push(u(3.4), { expr: "zombie" });
        push(u(3.8), { pose: "z_stand", rise: { dur: 1.2 * 1 } });
        push(u(5.0), { jolt: { lean: 18, ht: 4, dur: 0.5 } });
        R.c0 = at(u(2.6)); R.c1 = at(u(3.4)); R.swap = at(u(3.4)); R.end = at(u(5.0)); R.conv = [at(u(1.0)), at(u(2.4))]; R.twitch = [at(u(3.45))]; R.rise = [at(u(3.8)), 1.2 * k];
        R.ev = [{ T: at(u(1.05)), kind: "choke" }, { T: at(u(3.8)), kind: "snarl" }];
        // the rise's own length follows the scale
        out.find((s) => s.rise).rise.dur = 1.2 * k;
        return out;
      }
      // wake: a body on the floor
      if (!lying) out.push({ t: 0, down: { style: "wake53", dur: 0, alive: true }, expr: "eyes_closed", _tn53: 1 });
      if (R.stay) { // motion 54: wakes and stays down (hand twitches, the fill, the eyes open, one twitch) — a later `rise` step gets it up
        push(0.8, { expr: "zombie" });
        R.c0 = at(0.2); R.c1 = at(0.7); R.swap = at(0.8); R.end = at(1.3); R.conv = null; R.twitch = [at(0.1), at(0.42), at(0.85)]; R.rise = null;
        R.ev = [{ T: at(0.8), kind: "growl" }];
        return out;
      }
      push(0.8, { expr: "zombie" });
      push(1.1, { pose: "z_stand", rise: { dur: 1.3 * k } });
      push(2.6, { jolt: { lean: 18, ht: 4, dur: 0.5 } });
      R.c0 = at(0.2); R.c1 = at(0.7); R.swap = at(0.8); R.end = at(2.6); R.conv = null; R.twitch = [at(0.1), at(0.42), at(0.85)]; R.rise = [at(1.1), 1.3 * k];
      R.ev = [{ T: at(0.8), kind: "growl" }, { T: at(1.15), kind: "snarl" }];
      return out;
    }
    HOOKS.onMount("turn53", {
      pre(S) {
        const W = (S._tn53warn = S._tn53warn || []);
        const want = S.list.filter((A) => A && A.spec && A.F && A.spec.kind !== "animal" && (A.turned || (A.do || []).some((q) => q && q.turn)));
        if (!want.length) return;
        if (!S.m53) { for (const A of want) W.push(`${A.key}: turn / turned needs motion 53 (cast.json motion or stage.motion) — ignored`); return; }
        const recs = [];
        for (const A of want) {
          if (A.spec.kind === "zombie") { W.push(`${A.key}: already one of the dead (${A.who}) — turn / turned ignored; use the living cast id`); continue; }
          const live = A.spec, L = (A.do || []).filter((q) => q && typeof q.t === "number").slice().sort((a, b) => a.t - b.t);
          const qi = L.findIndex((q) => q.turn), cfg = qi >= 0 ? normTurn53(L[qi].turn) : typeof A.turned === "object" ? { ...A.turned } : {};
          const R = { key: A.key, style: qi >= 0 ? cfg.style : null, live, turned: qi < 0, fall: cfg.fall || "back", bite: cfg.bite || null };
          R.deadFill = deadFill53(A, live, cfg); R.liveFill = (live.head && live.head.fill) || "#ffffff";
          R.dead = { ...live, kind: "zombie", head: { ...(live.head || {}), fill: R.deadFill } };
          if (qi < 0) { // turned from the start
            R.T = R.swap = R.c0 = R.c1 = -1; R.end = 0; R.ev = [];
            prepFig53(A, R, cfg.bite); setLook53(A, R, true, R.deadFill); hidT(A, "_tn53", R); recs.push(R); continue;
          }
          if (L.slice(qi + 1).some((q) => q.turn)) W.push(`${A.key}: more than one turn step — only the first is used`);
          const q = L[qi], T = q.t;
          // what it holds at T, whether it lies at T (a down not followed by a rise)
          let holding = !!A.prop, dn = null;
          for (const s of L) { if (s.t > T) break; if (s.prop !== undefined) holding = !!s.prop; if (s.drop) holding = false; if (s.down !== undefined) dn = s.down ? s : null; if (s.rise) dn = null; }
          const lying = !!dn;
          if (S.m54) { // motion 54 (group B): a fast turn where it sits; a wake that stays down
            let held = A.pose; for (const s of L) { if (s.t > T) break; if (s.pose !== undefined) held = s.pose; }
            let P0 = null; try { P0 = held != null ? poseOf(held) : null; } catch (e) { P0 = null; }
            const auto = !!(P0 && (P0.bob || 0) >= 10 && Array.isArray(P0.legs) && P0.legs.length === 2 && P0.legs.every((lg) => lg && Array.isArray(lg.ik) && lg.ik[0] >= 8 && Math.abs(lg.ik[1]) <= 6));
            if (R.style === "fast" && !lying && (cfg.seated === true || (cfg.seated !== false && auto))) {
              const base = typeof held === "string" ? held : held && typeof held === "object" ? held.base : null, vw = held && typeof held === "object" ? held.view : null;
              R.seat = { up: base === "sit_chair" || base === "sit_belt_grip" ? null : vw ? { base: "sit_chair", view: vw } : "sit_chair" };
            }
            if (R.style === "wake") R.stay = cfg.stay === true || (cfg.stay !== false && L.some((s) => s.t > T && s.rise));
          }
          if (R.style === "fast" && lying) W.push(`${A.key}: turn "fast" on a body lying down — use "wake" (or "slow")`);
          if (R.style === "wake" && !lying && T > 0.05) W.push(`${A.key}: turn "wake" at ${T}s on a figure that is not down — it is laid down from t 0`);
          const add = steps53(A, R, q, cfg, holding, lying);
          // a down already written is kept, made `alive` (its eyes are ours to close / open); a lie-back fall rises stiffly on a wake
          const out = [];
          for (const s of A.do || []) {
            if (s === q) { const n = { ...s }; delete n.turn; if (Object.keys(n).length > 1) out.push(n); continue; }
            if (lying && s === dn) { const D0 = typeof s.down === "string" ? { style: s.down } : { ...s.down }; D0.alive = true; if (R.style === "wake" && LIEBACK53.test(D0.style || "back")) D0.style = "wake53"; out.push({ ...s, down: D0, ...(s.expr === undefined ? { expr: "eyes_closed" } : {}) }); R.fall = D0.style || "back"; continue; }
            out.push(s);
          }
          for (const s of add) out.push(s);
          // stable by t (the planner's own steps at the same t come after ours: they win)
          const ord = out.map((s, i) => [s, i]).sort((a, b) => (a[0].t ?? 0) - (b[0].t ?? 0) || (a[0]._tn53 ? 0 : 1) - (b[0]._tn53 ? 0 : 1) || a[1] - b[1]).map((x) => x[0]);
          A.do = ord;
          R.T = T; R.downT = lying ? dn.t : R.style === "wake" ? 0 : R.style === "slow" ? T : null;
          prepFig53(A, R, cfg.bite); R.biteT = cfg.bite ? T : null;
          if (R.biteG) R.biteG.setAttribute("opacity", 0);
          if (A.pose === undefined) A.pose = "stand"; // the living start pose, whatever the spec says later
          setLook53(A, R, false, R.liveFill);
          hidT(A, "_tn53", R); recs.push(R);
        }
        if (!recs.length) return;
        S._tn53 = recs;
        S._pre53 = (t) => {
          for (const R of recs) {
            const A = S.actors[R.key]; if (!A || !A.F) continue;
            const dead = R.turned || t >= R.swap;
            if (dead && !R.turned && R.downT != null && t >= R.downT && (!R.rise || t < R.rise[0] + R.rise[1]) && (!A._dj || A._dj.t0 !== R.downT)) { // pre-warm the fall's start pose with the LIVING spec (seek-safe)
              setLook53(A, R, false, R._fill || R.liveFill);
              try { const t1 = R.downT + 1e-4, s1 = actorState(A, t1, S.plate); if (s1.down) actorJoints(A, s1, t1); } catch (e) { /* drawn later anyway */ }
            }
            const u = R.turned ? 1 : R.c1 > R.c0 ? clamp((t - R.c0) / (R.c1 - R.c0), 0, 1) : t >= R.c1 ? 1 : 0;
            setLook53(A, R, dead, mix53(R.liveFill, R.deadFill, smooth(u)));
            if (R.biteG) { const on = R.turned || (R.biteT != null && t >= R.biteT); if (on !== R._bOn) { R._bOn = on; R.biteG.setAttribute("opacity", on ? 1 : 0); } }
          }
        };
      },
    });
    // convulsions on the floor (slow), the hand / foot twitches (wake) and the twitch after the eyes open — on the drawn joints
    const kick53 = (tau, d) => (tau < 0 || tau > d ? 0 : tau < 0.05 ? smooth(tau / 0.05) : Math.exp(-7 * (tau - 0.05)) * (1 - smooth(seg(tau, d * 0.8, d))));
    const cp53 = (J) => ({ ...J, head: { ...J.head, c: [...J.head.c] }, sh: [...J.sh], neck: J.neck ? [...J.neck] : J.neck, hip: [...J.hip], elbow: J.elbow.map((p) => [...p]), hand: J.hand.map((p) => [...p]), knee: J.knee.map((p) => [...p]), foot: J.foot.map((p) => [...p]) });
    HOOKS.onJoints("turn53", (A, st, t, depth, J) => {
      const R = A._tn53; if (!R || R.turned || !J || !J.hand || !J.head || t < R.T - 0.01 || t > R.end + 0.6) return J;
      let lift = 0, hd = [0, 0], fl = 0;
      if (R.conv && R.style === "slow" && st.down && t >= R.conv[0] && t <= R.conv[1] + 0.4) { // jolts that grow, irregular
        const n = 7, span = R.conv[1] - R.conv[0];
        for (let i = 0; i < n; i++) { const ti = R.conv[0] + span * Math.pow(i / (n - 1), 0.85) + 0.07 * Math.sin(i * 2.3), a = 2 + 4.2 * (i / (n - 1)); const kk = kick53(t - ti, 0.32); if (kk) { lift += a * kk; fl += (i % 2 ? 1 : -1) * kk; } }
      }
      for (const [i, tw] of (R.twitch || []).entries()) { const kk = kick53(t - tw, 0.28); if (kk) { if (R.style === "wake" && i < 2) { hd[i % 2] += 7 * kk; } else { lift += 3.2 * kk; fl += kk; } } }
      if (!lift && !hd[0] && !hd[1] && !fl) return J;
      const K = cp53(J), up = (p, d) => { p[1] -= d; };
      if (lift) { up(K.head.c, lift * 1.1); up(K.sh, lift); if (K.neck) up(K.neck, lift); up(K.hip, lift * 0.4); K.elbow.forEach((p) => up(p, lift * 0.9)); K.hand.forEach((p) => up(p, lift * 0.9)); K.knee.forEach((p) => up(p, lift * 0.35)); }
      if (fl) { K.hand[0][0] += 2.4 * fl; K.hand[1][0] -= 2.0 * fl; K.hand[0][1] -= 1.6 * Math.abs(fl); K.foot[1][1] -= 1.2 * Math.abs(fl); K.head.ang = (K.head.ang || 0) + 6 * fl; }
      for (const i of [0, 1]) if (hd[i]) { K.hand[i][1] -= hd[i]; K.hand[i][0] += 1.5 * hd[i] * (i ? -1 : 1) * 0.3; K.elbow[i][1] -= hd[i] * 0.45; }
      return K;
    });
    // corpses settle (review 2026-12-02, motion 53 — every dead body, turned or not: the rest shapes rest_curl / rest_back_knee left a
    // forearm standing up off the floor and the knees high — "a stiff arm pointing up"): once a killed body (a `down` not alive) has landed,
    // its elbows / hands sink to within a few units of the torso's floor line and its knees to within 9, eased in over the end of the
    // fall. Only a body lying flat (shoulder and hip about level); sitting against a wall / on a stair slope is left as it is.
    // Second review (2026-12-02): the legs lie out straight from the hip, away from the head (a raised knee drew a triangle, a bent shin a
    // foot in the air), each keeping its thigh / shin lengths, a slight knee bend, the toe offset kept (toes up); an arm whose hand lies
    // beyond the shoulder towards the head (reaching over the head) is laid down along the body.
    HOOKS.onJoints("corpse53", (A, st, t, depth, J) => {
      const D = st && st.down;
      if (!CUR || !CUR.m53 || !D || D.alive || t < D.t0 || !J || !J.hand || !J.elbow || !J.knee || !J.foot || !J.sh || !J.hip || !J.head || !A.spec || A.spec.kind === "animal") return J;
      const dur = D.dur === 0 ? 0 : D.dur || 0.9, k = dur === 0 ? 1 : smooth(clamp((t - D.t0 - 0.55 * dur) / (0.45 * dur), 0, 1));
      if (k <= 0 || Math.abs(J.sh[1] - J.hip[1]) > 0.45 * Math.abs(J.sh[0] - J.hip[0])) return J;
      const floor = Math.max(J.sh[1], J.hip[1]), sink = (p, lim) => { const d = floor - lim - p[1]; if (d > 0) p[1] += k * d; };
      const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), mix = (p, q) => { p[0] += k * (q[0] - p[0]); p[1] += k * (q[1] - p[1]); };
      const dx = J.hip[0] >= J.sh[0] ? 1 : -1; // head → feet along the floor
      const K = cp53(J);
      for (let i = 0; i < K.hand.length; i++) {
        if ((J.hand[i][0] - J.sh[0]) * dx < -2) { // over the head: down along the body
          const lu = len(J.elbow[i], J.sh), lf = len(J.hand[i], J.elbow[i]);
          mix(K.elbow[i], [J.sh[0] + dx * lu * 0.97, floor - 5]); mix(K.hand[i], [J.sh[0] + dx * (lu * 0.97 + lf * 0.95), floor - 3]);
        }
      }
      K.elbow.forEach((p) => sink(p, 6)); K.hand.forEach((p) => sink(p, 5));
      if (J.toe) K.toe = J.toe.map((p) => [...p]);
      for (let i = 0; i < K.knee.length; i++) {
        const lt = len(J.knee[i], J.hip), ls = len(J.foot[i], J.knee[i]), spread = i ? 1 : 0.94;
        const fy = Math.max(floor - 3, J.foot[i][1]); // a foot already on the floor keeps its line (the far leg's depth offset)
        const kn = [J.hip[0] + dx * lt * 0.99 * spread, (J.hip[1] + fy) / 2 - 2], ft = [kn[0] + dx * ls * 0.99 * spread, fy];
        const f0 = [...K.foot[i]];
        mix(K.knee[i], kn); mix(K.foot[i], ft);
        if (K.toe && K.toe[i]) { K.toe[i][0] += K.foot[i][0] - f0[0]; K.toe[i][1] += K.foot[i][1] - f0[1]; }
      }
      return K;
    });
    const isDead53 = (A, t) => { if (!A || !A.spec) return false; const R = A._tn53; if (!R) return A.spec.kind === "zombie"; return R.turned || t >= R.swap; };
    window.H2Stage = window.H2Stage || {};
    window.H2Stage.TURN53 = {
      summary(S) { return ((S && S._tn53) || []).map((R) => ({ key: R.key, style: R.style, T: R.T, swap: R.swap, end: R.end, rise: R.rise, turned: !!R.turned, fill: R.deadFill, bite: R.bite, ...(R.seat ? { seated: true } : {}), ...(R.stay ? { stay: true } : {}) })); },
      events(S) {
        const out = [];
        for (const R of (S && S._tn53) || []) for (const e of R.ev || []) { const A = S.actors[R.key], x = A && A.cur && Number.isFinite(A.cur.x) ? A.cur.x : A ? A.x : NaN; out.push({ T: e.T, kind: e.kind, actor: R.key, x, vol: e.kind === "choke" ? 0.75 : 0.8, why: `turn ${R.style}: ${e.kind}` }); }
        return out.sort((a, b) => a.T - b.T);
      },
      warn(S) { return (S && S._tn53warn) || []; },
      isDead: isDead53,
    };
  }
