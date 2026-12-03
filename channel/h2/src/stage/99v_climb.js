  // ================================================================ CLIMB / CROSS PASS (2026-11-24, no motion level: new keys / steps only).
  // Guide: pipeline/h2/guide/climbing.md. Before: climbing existed only in pieces (ladder gaits, a few hand-placed poses, haul, the E039
  // boost / drop_down, water climb_out) and nothing measured a fence / wall / car / roof edge — planners placed hands by eye and figures
  // walked straight through painted fences. Now:
  //  · OBSTACLES measured like doors: plates_meta[plate].obstacles[name] = { kind, line: [[x,y],[x,y]] (the foot line), top: [[x,y],[x,y]]
  //    (the painted top edge; line[0] under top[0]), h? (figure units, checked against line / top), see_through?, w? (thickness, units),
  //    gaps?: [[u0, u1]] (open spans: a gate standing open), holds?: [[x, y]…] (hand / foot holds on a wall), color?, cell? }
  //    (+ stage.obstacles per shot, + every `fence` / `barrier` object with an id = an engine-drawn obstacle of its own).
  //    Kinds: fence_chain | fence_bars | gate | barrier | wall | sill | roof_edge | crate | car | pipe | rope | ladder.
  //  · step `cross: { obstacle, at?, how?: auto | vault | step | mantle | scramble | climb_over | pull_up | boost | under | squeeze, to?, dur?,
  //    land?, boost?: "<ally>", pass?: { to, item? }, grab?: { by, at?, free?: "kick" | "pulled", dur? } }` — over / under / through, ONE step;
  //    `auto` picks by the height (in the actor's own figure heights), the combat level (ELITE vaults, ORDINARY scrambles) and the injury
  //    state (motion 47: a bad arm needs a boost, a bad leg never vaults). Hands land ON the painted top edge, feet on its face, the body goes
  //    over, drops on the far side, lands (a roll from high). Occlusion: a solid painted obstacle gets a plate cut-out at its foot line
  //    (unless the plate's fg already has one), a see-through one draws its mesh / bars over the body behind it (masked to the figure).
  //  · step `climb: { obstacle, dir?: "up" | "down", how?: auto | mantle | pull_up | ladder | pipe | rope | holds | jump | hang_drop, at?, to?,
  //    dur?, boost?, help?: "<ally on top>" (a haul), pass? }` — onto / off a wall, roof edge, crate, car; up a drainpipe / rope / ladder /
  //    the holds of a wall; jump down (a roll from high) or lower and drop.
  //  · the dead: step `press: { obstacle | obj, at?, dur?, until? }` — they cannot climb: they lean on it, hands on the mesh (fingers through),
  //    arms through bars (a gap_arms of their own), reaching over a wall; an engine-drawn fence bulges and sways under them; a `grab` at an
  //    ankle during a cross (kicked free, or pulled back down).
  // Hooks: mount pre `climb` (registered after every other pass → runs FIRST: the passes after it see plain go / pose / stow / haul steps),
  // onJoints `climb` (the phase skeleton; the root, depth z and facing of the frame), wrapped OBJ.fence / OBJ.barrier draws (sway, bulge —
  // only for fences with climbers / pressers), OBJ __cl_mesh (mesh / bars over a figure behind), OBJ __cl_fingers. H2Stage.CLIMB:
  // events (foley.mjs, FOLEY_V 12), check (pipeline/h2/cross-check.mjs), obstacles. Nothing here runs unless a shot uses it.
  let CLIMB = null;
  {
    const hidC = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const DC = Math.PI / 180;
    const lerpC = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const addC = (a, b) => [a[0] + b[0], a[1] + b[1]], subC = (a, b) => [a[0] - b[0], a[1] - b[1]], mulC = (a, k) => [a[0] * k, a[1] * k];
    const lenC = (a) => Math.hypot(a[0], a[1]), unitC = (a) => { const l = lenC(a) || 1; return [a[0] / l, a[1] / l]; };
    const crossC = (a, b) => a[0] * b[1] - a[1] * b[0];
    const sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const f2 = (v) => (Math.round(v * 100) / 100).toString();

    // ---- kinds: see = what is drawn over a body behind it (mesh / bars) — undefined = a solid face (plate cut-out); w = thickness (units)
    const KIND_C = {
      fence_chain: { see: "mesh", w: 2, snd: "fence" },
      fence_bars: { see: "bars", w: 3, snd: "metal" },
      gate: { see: "bars", w: 4, snd: "metal" },
      barrier: { see: "bars", w: 4, snd: "metal" },
      wall: { w: 14, stand: true, snd: "wall" },
      sill: { w: 10, stand: true, snd: "wall" },
      roof_edge: { w: 0, stand: true, snd: "wall", edge: true },
      crate: { w: 34, stand: true, snd: "wood" },
      car: { w: 46, stand: true, snd: "car" },
      pipe: { w: 0, vert: "pipe", snd: "metal" },
      rope: { w: 0, vert: "rope", snd: "rope" },
      ladder: { w: 0, vert: "ladder", snd: "metal" },
    };
    const HOWS = ["auto", "vault", "step", "mantle", "scramble", "climb_over", "pull_up", "boost", "under", "squeeze"];
    const CLIMB_HOWS = ["auto", "mantle", "pull_up", "ladder", "pipe", "rope", "holds", "jump", "hang_drop", "boost", "slide"]; // "slide": H2-E043 pass B (down a ladder / pipe / rope, rails gripped)
    // base durations (s, SKILLED) of the crossing itself (the run-in is extra)
    const DUR_C = { step: 0.7, vault: 0.85, mantle: 1.7, scramble: 2.5, climb_over: 2.6, pull_up: 3.0, boost: 3.1, under: 1.5, squeeze: 1.8,
      up_mantle: 1.6, up_pull: 2.6, jump: 1.0, hang_drop: 1.9, ladder: 1.0, pipe: 1.0, rope: 1.0, holds: 1.0 };
    const LVL_K = { ELITE: 0.78, SKILLED: 1, ORDINARY: 1.32 };
    // ground speeds (figure units / s) for the run-in: a distance on the plate measured in units, across AND in depth
    const USPD = { walk: 80, run: 215, sprint: 280, jog: 150, sneak: 45, shamble: 40, limp: 38 };
    const unitsBetween = (S, P, Q, ht) => { const m = [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2], kd = kdC(S, m[0], m[1]), hs = scaleAt(S.plate, m[1], m[0]) * (ht || 1); return Math.hypot((Q[0] - P[0]) / hs, (Q[1] - P[1]) / (hs * kd)); };

    // ---- obstacles of a shot (plates_meta + stage.obstacles + engine-drawn fence / barrier objects with an id)
    function obsOf(S) {
      if (S._clObs) return S._clObs;
      const out = {}, pm = plateMeta(S.plate) || {}, st = S.shot.stage || {};
      const put = (name, o, src) => { const n = normOb(S, name, o, src); if (n) out[name] = n; };
      for (const [k, v] of Object.entries(pm.obstacles || {})) put(k, v, "plate");
      const so = st.obstacles;
      if (Array.isArray(so)) so.forEach((v, i) => v && put(v.name || v.id || "ob" + i, v, "shot")); else if (so && typeof so === "object") for (const [k, v] of Object.entries(so)) put(k, v, "shot");
      for (const ob of S.objs || []) {
        const o = ob.o; if (!o || !o.id || out[o.id]) continue;
        if (o.type !== "site_cabin" && (!Array.isArray(o.from) || !Array.isArray(o.to))) continue;
        if (o.type === "ladder" || o.type === "rope") { // a ladder / a hanging rope object: its foot → its top
          const lo = o.type === "rope" ? (o.from[1] > o.to[1] ? o.from : o.to) : o.from, hi = lo === o.from ? o.to : o.from, sL = o.s || scaleAt(S.plate, lo[1], lo[0]);
          const half = o.type === "ladder" ? ((o.w || 16) * sL) / 2 : 1;
          put(o.id, { kind: o.type, line: [[lo[0] - half, lo[1]], [lo[0] + half, lo[1]]], top: [[hi[0] - half, hi[1]], [hi[0] + half, hi[1]]], _obj: o, onto: o.onto }, "obj");
          continue;
        }
        if (o.type === "site_cabin" && typeof o.x === "number") { // the cabin's front wall: its roof edge
          const k = (scaleAt(S.plate, o.y, o.x) * 100) / 1.75, W = (o.w ?? 6) * k, Hh = (o.h ?? 2.6) * k;
          put(o.id, { kind: "roof_edge", line: [[o.x - W / 2, o.y], [o.x + W / 2, o.y]], top: [[o.x - W / 2, o.y - Hh], [o.x + W / 2, o.y - Hh]], w: 0, _obj: o }, "obj");
          continue;
        }
        if (o.type !== "fence" && o.type !== "barrier") continue;
        const hU = o.h || (o.type === "fence" ? 115 : 63), sA = o.s || scaleAt(S.plate, o.from[1], o.from[0]), sB = o.s || scaleAt(S.plate, o.to[1], o.to[0]);
        put(o.id, { kind: o.type === "fence" ? "fence_chain" : "barrier", line: [o.from, o.to], top: [[o.from[0], o.from[1] - hU * sA], [o.to[0], o.to[1] - hU * sB]], _obj: o, gaps: o.gate && o.gate.at ? [o.gate.at] : undefined }, "obj");
      }
      return hidC(S, "_clObs", out);
    }
    function normOb(S, name, o, src) {
      if (!o || !Array.isArray(o.line) || o.line.length < 2) return null;
      const K = KIND_C[o.kind] || KIND_C.wall, A0 = o.line[0], B0 = o.line[o.line.length - 1];
      let top = Array.isArray(o.top) && o.top.length >= 1 ? o.top : null;
      if (!top && o.h) { const sA = scaleAt(S.plate, A0[1], A0[0]), sB = scaleAt(S.plate, B0[1], B0[0]); top = [[A0[0], A0[1] - o.h * sA], [B0[0], B0[1] - o.h * sB]]; }
      if (!top) return null;
      if (top.length === 1) top = [top[0], [top[0][0] + (B0[0] - A0[0]), top[0][1] + (B0[1] - A0[1])]];
      const see = o.see_through === false ? null : o.see_through === true ? K.see || "mesh" : typeof o.see_through === "string" ? o.see_through : K.see || null;
      return { name, src, kind: KIND_C[o.kind] ? o.kind : "wall", K, line: [A0, B0], top: [top[0], top[top.length - 1]], h: o.h, see, w: o.w ?? K.w, stand: o.stand ?? !!K.stand,
        gaps: o.gaps, holds: o.holds, color: o.color, cell: o.cell, bars: o.bars, occl: o.occl, obj: o._obj || null, onto: o.onto, surface: o.surface };
    }
    // the plate's horizon (y where the ground scale reaches 0): depth per unit for a crossing seen front-on
    function horizonC(S, x) { const y1 = 600, y2 = 1000, a = scaleAt(S.plate, y1, x), b = scaleAt(S.plate, y2, x); if (Math.abs(b - a) < 1e-6) return -2000; return y1 - (a * (y2 - y1)) / (b - a); }
    const kdC = (S, x, y) => clamp((y - horizonC(S, x)) / 1660, 0.08, 0.6);
    // the crossing point on the obstacle: u along line / top, foot point L, top point T, scale (px per unit of a height-1 figure)
    function geomC(S, ob, at, P) {
      const [A0, B0] = ob.line, d = subC(B0, A0), L2 = d[0] * d[0] + d[1] * d[1] || 1;
      // `at`: u (0..1) | a stage x (a line across the screen) or y (a line running into the picture) | [x, y]; default the actor's own
      // x (across) or depth y (into the picture) — a perpendicular on the screen would slide along a receding fence
      const across = Math.abs(d[1]) < 0.58 * Math.abs(d[0]);
      const byXY = (x, y) => (across ? (Math.abs(d[0]) > 1 ? (x - A0[0]) / d[0] : 0.5) : Math.abs(d[1]) > 1 ? (y - A0[1]) / d[1] : 0.5);
      let u;
      if (typeof at === "number") u = at <= 1 ? at : across ? byXY(at, 0) : byXY(0, at);
      else if (Array.isArray(at)) u = ((at[0] - A0[0]) * d[0] + (at[1] - A0[1]) * d[1]) / L2;
      else if (P) u = byXY(P[0], P[1]);
      else u = 0.5;
      u = clamp(u, 0.03, 0.97);
      const L = lerpC(A0, B0, u), T = lerpC(ob.top[0], ob.top[1], u), sc = scaleAt(S.plate, L[1], L[0]);
      return { u, L, T, sc, dirL: unitC(d), topD: subC(T, L), hU: (L[1] - T[1]) / sc };
    }
    const sideOf = (ob, P) => Math.sign(crossC(subC(ob.line[1], ob.line[0]), subC(P, ob.line[0]))) || 0;
    const camSide = (ob) => sideOf(ob, [960, 2600]) || 1;

    // ---- the actor: combat level, injuries (motion 47), loadout
    function levelC(S, A) {
      const c = (window.H2_DATA && window.H2_DATA.cast) || {}, ch = (c.characters || {})[String(A.who || A.key || "").split("@")[0]];
      const ov = ((S.shot.stage || {}).combat || {})[A.key], lv = (typeof ov === "string" ? ov : ov && ov.level) || (ch && ch.combat && (typeof ch.combat === "string" ? ch.combat : ch.combat.level)) || (A.spec && A.spec.combat && (A.spec.combat.level || A.spec.combat));
      return ["ELITE", "SKILLED", "ORDINARY"].includes(lv) ? lv : lv === "SPECIAL" ? "ELITE" : "ORDINARY";
    }
    function injC(S, A) {
      const out = { arm: null, leg: null, legLight: null, ribs: false };
      let L = [];
      try {
        if (typeof INJ47 !== "undefined" && INJ47) {
          if (S.m47) L = INJ47.list(S, A);
          else { const src = A.injury ?? (A.spec && A.spec.injury); L = (Array.isArray(src) ? src : src ? [src] : []).map(INJ47.norm).filter(Boolean); }
        }
      } catch (e) { L = []; }
      for (const e of L) {
        if ((e.part === "arm" || e.part === "shoulder" || e.part === "hand") && (e.sev === "bad" || e.part === "shoulder")) out.arm = e.idx;
        if (e.part === "leg") { if (e.sev === "bad") out.leg = e.idx; else out.legLight = e.idx; }
        if (e.part === "side") out.ribs = true;
      }
      // a hurt step earlier in the shot counts from its time (read the raw steps: a bad leg / arm hurt before the cross)
      return out;
    }
    const propAtC = (A, t, k) => { let p = A[k || "prop"]; for (const q of A.do || []) { if ((q.t ?? 0) > t + 1e-6) break; if (q[k || "prop"] !== undefined) p = q[k || "prop"]; } return p ? (typeof p === "string" ? { type: p } : p) : null; };
    const LONG_C = /rifle|carbine|marksman|shotgun|smg|long|halligan|axe|sledge|pitchfork|spade|shovel|bat|pole|staff|spear|crowbar|pry_bar|hoe|rake|oar|broom|cue|bayonet|lance/;
    const m21C = (S) => { const c = window.H2_DATA && window.H2_DATA.cast, st = S.shot.stage || {}; return !!((c && c.motion >= 21) || st.motion >= 21); };
    const hasLoadout = (A) => ((A.spec && A.spec.body) || []).some((b) => b && b.type === "loadout");

    // ---- choosing how: height in this actor's figure units, level, injuries, help
    function pickHow(ob, hA, lvl, inj, W, warn, key) {
      const K = ob.K;
      if (W.how && W.how !== "auto") return W.how;
      if (W.boost) return "boost";
      if (hA <= 24) return "step";
      const solid = !ob.see, fence = ob.kind === "fence_chain" || ob.kind === "fence_bars" || ob.kind === "gate";
      const armBad = inj.arm != null, legBad = inj.leg != null;
      if (ob.kind === "barrier" && W.under) return "under";
      if (hA <= 58) {
        if (armBad && legBad) return "scramble";
        if (legBad) return "scramble";
        if (lvl === "ORDINARY") return hA <= 40 && !armBad ? "vault" : "scramble";
        return "vault";
      }
      if (hA <= 92) {
        if (fence) return "climb_over";
        if (legBad || lvl === "ORDINARY") return "scramble";
        return armBad ? "scramble" : "mantle";
      }
      if (fence && hA <= 230) { if (armBad) warn.push(`${key}: a bad arm on a ${Math.round(hA)}-unit fence — give a boost (cross.boost) or another way`); return "climb_over"; }
      if (armBad) { warn.push(`${key}: a bad arm cannot pull up ${Math.round(hA)} units — give a boost / help`); return "pull_up"; }
      if (hA > 140) warn.push(`${key}: ${Math.round(hA)} units is too high to climb alone — boost / help / a ladder`);
      else if (lvl === "ORDINARY" && hA > 110) warn.push(`${key}: an ORDINARY climber over ${Math.round(hA)} units alone — a boost reads better`);
      return "pull_up";
    }
    function pickClimbHow(ob, hA, lvl, inj, W, dir, warn, key) {
      if (W.how && W.how !== "auto") return W.how;
      if (ob.K.vert) return ob.K.vert;
      if (dir === "down") return hA > 70 && lvl !== "ELITE" ? "hang_drop" : "jump";
      if (W.help) return "help";
      if (W.boost) return "boost";
      if (ob.holds && ob.holds.length >= 3 && hA > 90) return "holds";
      if (hA <= 70) return "mantle";
      if (inj.arm != null) warn.push(`${key}: a bad arm cannot pull up onto ${ob.name} — give a boost / help`);
      if (hA > 140) warn.push(`${key}: ${Math.round(hA)} units is too high to pull up alone — boost / help / a ladder`);
      return "pull_up";
    }

    // ================================================================ the phase keys
    // A key = { u, hip: [a, up, lat?], lean, hd: [spec, spec], ft: [spec, spec], far?, ex?, ev? }. a = along the crossing (units: 0 =
    // the near face, w = the far face), up = above the ground the actor started on, lat = sideways (front-on crossings only).
    // Limb specs: T(a, lat) the top edge · F(a, v, lat) the face at v × the height · G(a, lat) the ground · B(x, y, lat) from the hip
    // (x forward) · P([x, y]) a stage point · C(k) the booster's cupped hands (0 low, 1 high).
    const T = (a, lat) => ["T", a, lat], Fc = (a, v, lat) => ["F", a, v, lat], G = (a, lat) => ["G", a, lat], B = (x, y, lat) => ["B", x, y, lat], C = (k) => ["C", k];
    const RUN_ARMS = (k) => [B(6 + 3 * k, -52, -10), B(-7, -50, 10)];
    const keysOf = {
      step: (h, w) => [
        { u: 0, hip: [-12, 46], lean: 4, hd: RUN_ARMS(0), ft: [G(-6, -5), G(-14, 5)] },
        { u: 0.45, hip: [w * 0.5 - 2, 48 + h * 0.25], lean: 6, hd: [B(10, -46, -11), B(-8, -48, 11)], ft: [G(-3, -5), B(16, 18 - h * 0.1, 5)], ev: [["foot", 1]] },
        { u: 1, hip: [w + 12, 46], lean: 4, hd: RUN_ARMS(0), ft: [G(w + 16, -5), G(w + 6, 5)] },
      ],
      vault: (h, w, o) => {
        const one = o.armBad != null ? 1 - o.armBad : 0; // the good hand plants
        const hd = (k) => (one === 0 ? [T(w * 0.5, -6), k] : [k, T(w * 0.5, 6)]);
        return [
          { u: 0, hip: [-16, 43], lean: 18, hd: RUN_ARMS(1), ft: [G(-10, -4), G(-24, 4)] },
          { u: 0.22, hip: [-6, h + 4], lean: 34, hd: hd(B(12, -30, 12)), ft: [B(10, 12, -12), B(3, 16, -6)], ex: "determined", ev: [["hand", one]] },
          { u: 0.48, hip: [w * 0.5 + 4, h + 9], lean: 30, hd: hd(B(10, -40, 12)), ft: [B(25, 7, 9), B(19, 12, 13)] },
          { u: 0.74, hip: [w + 13, Math.max(36, h * 0.55)], lean: 12, hd: [B(-6, -40, -10), B(12, -44, 10)], ft: [G(w + 20, -4), B(-8, 30, 6)], far: true, ev: [["land", 0]] },
          { u: 1, hip: [w + 24, 42], lean: 15, hd: RUN_ARMS(0), ft: [G(w + 26, -4), G(w + 13, 4)] },
        ];
      },
      climb_over: (h, w, o) => {
        if (h > 112) return tallFence(h, w, o);
        const hu = Math.max(46, h - 52), hang = h - 50 > 36;
        const K = [
          { u: 0, hip: [-13, 46], lean: 2, hd: [B(4, -40, -9), B(2, -40, 9)], ft: [G(-9, -5), G(-16, 5)] },
          { u: 0.1, hip: [-11, hu], lean: -4, hd: [T(0, -8), T(0, 8)], ft: [G(-8, -5), G(-12, 5)], ex: "determined", ev: [["hand", 0], ["hand", 1]] },
          { u: 0.25, hip: [-11, Math.max(hu, h * 0.3 + 34)], lean: 4, hd: [T(0, -8), T(0, 8)], ft: [Fc(0, 0.3, -5), G(-11, 5)], ev: [["foot", 0]] },
          { u: 0.4, hip: [-9, Math.max(hu, h - 32)], lean: 8, hd: [T(0, -8), T(0, 8)], ft: [Fc(0, 0.3, -5), Fc(0, 0.55, 5)], ev: [["foot", 1], ["grunt"]] },
          { u: 0.52, hip: [-5, h - 12], lean: 16, hd: [T(0, -8), T(w, 8)], ft: [Fc(0, 0.6, -5), Fc(0, 0.75, 5)], ev: [["foot", 0], ["hand", 1]] },
          { u: 0.64, hip: [w * 0.5, h + 6], lean: 6, hd: [T(0, -8), T(w, 8)], ft: [Fc(w, 0.72, -5), Fc(0, 0.7, 5)], ev: [["top"]] },
          { u: 0.76, hip: [w + 7, h - 16], lean: -10, hd: [T(0, -8), T(w, 8)], ft: [Fc(w, 0.55, -5), Fc(w, 0.68, 5)], far: true, ev: [["foot", 1]] },
        ];
        if (hang) K.push({ u: 0.87, hip: [w + 9, h - 50], lean: -6, hd: [T(0, -8), T(w, 8)], ft: [B(4, 40, -5), B(-2, 42, 5)] });
        K.push({ u: 0.94, hip: [w + 13, 31], lean: 18, hd: [B(10, -36, -9), B(6, -40, 9)], ft: [G(w + 16, -5), G(w + 8, 5)], ev: [["land", h > 95 ? 1 : 0]] });
        K.push({ u: 1, hip: [w + 16, 38], lean: 14, hd: [B(10, -40, -9), B(6, -42, 9)], ft: [G(w + 18, -5), G(w + 9, 5)] });
        return K;
      },
      // a solid wall up to about chest height: hands on top, a jump, arms locked, a knee on top, crouched on it, then over and down
      mantle: (h, w, o) => [
        ...upMantle(h, w, o, 0.62),
        { u: 0.76, hip: [w * 0.55, h + 36], lean: 10, hd: [B(10, -40, -12), B(4, -44, 12)], ft: [T(w * 0.45, -5), T(w * 0.65, 5)] },
        { u: 0.86, hip: [w + 6, h + 20], lean: 16, hd: [B(12, -38, -12), B(8, -42, 12)], ft: [T(w, -5), B(15, 24, 5)] },
        ...landKeys(h, w, 0.94),
      ],
      // ORDINARY / a bad leg: hands on top, belly onto it, legs swung over one by one, a slide down
      scramble: (h, w, o) => {
        const lb = o.legBad;
        return [
          { u: 0, hip: [-13, 46], lean: 3, hd: [B(5, -42, -9), B(3, -42, 9)], ft: [G(-9, -5), G(-16, 5)] },
          { u: 0.13, hip: [-9, 44], lean: 10, hd: [T(0, -8), T(0, 8)], ft: [G(-8, -5), G(-13, 5)], ex: "determined", ev: [["hand", 0], ["hand", 1]] },
          { u: 0.3, hip: [-4, Math.max(40, h - 6)], lean: 58, hd: [T(1, -8), T(1, 8)], ft: [lb === 0 ? B(-10, 40, -5) : Fc(0, 0.35, -5), lb === 1 ? B(-12, 40, 5) : Fc(0, 0.2, 5)], ev: [["grunt"], ["foot", 0]] },
          { u: 0.47, hip: [w * 0.5, h + 7], lean: 80, hd: [T(Math.min(w + 4, w * 0.5 + 24), -8), T(Math.min(w + 4, w * 0.5 + 24), 8)], ft: [B(-17, 14, -5), B(-13, 22, 5)], ev: [["top"]] },
          { u: 0.62, hip: [w * 0.5, h + 9], lean: 14, hd: [T(w * 0.3, -11), T(w * 0.3, 11)], ft: [Fc(w, 0.55, -5), Fc(w, lb != null ? 0.3 : 0.4, 5)] },
          { u: 0.8, hip: [w + 8, Math.max(34, h - 22)], lean: 4, hd: [T(w, -8), T(w, 8)], ft: [G(w + 12, -5), G(w + 6, 5)], far: true, ev: [["land", 0]] },
          { u: 0.9, hip: [w + 12, 38], lean: 12, hd: [B(10, -40, -9), B(6, -42, 9)], ft: [G(w + 14, -5), G(w + 6, 5)] },
          { u: 1, hip: [w + 14, 45], lean: 4, hd: [B(8, -44, -9), B(-4, -46, 9)], ft: [G(w + 15, -5), G(w + 8, 5)] },
        ];
      },
      // a high wall: a jump to hang from the top, the pull, the press, a knee on top, then over and down the far side
      pull_up: (h, w, o) => [
        ...upPull(h, w, o, 0.64),
        { u: 0.76, hip: [w * 0.55, h + 34], lean: 12, hd: [B(10, -40, -12), B(4, -44, 12)], ft: [T(w * 0.45, -5), T(w * 0.65, 5)] },
        { u: 0.86, hip: [w + 6, h + 18], lean: 16, hd: [B(12, -38, -12), B(8, -42, 12)], ft: [T(w, -5), B(15, 24, 5)] },
        ...landKeys(h, w, 0.94),
      ],
      // the booster's cupped hands: the foot in, lifted, hands on top — then over like a mantle / scramble
      boost: (h, w, o) => {
        const ord = o.lvl === "ORDINARY" || o.legBad != null;
        const top = h - 4;
        return [
          { u: 0, hip: [-16, 46], lean: 4, hd: [B(8, -44, -9), B(6, -44, 9)], ft: [G(-12, -5), G(-20, 5)] },
          { u: 0.12, hip: [-15, 48], lean: 8, hd: [B(10, -36, -9), B(8, -38, 9)], ft: [C(0), G(-18, 5)], ev: [["foot", 0]] },
          { u: 0.3, hip: [-10, Math.max(60, top - 30)], lean: 6, hd: [T(0, -8), T(0, 8)], ft: [C(1), B(-4, 40, 5)], ex: "determined", ev: [["hand", 0], ["hand", 1], ["boost"]] },
          { u: 0.42, hip: [-4, h - 4], lean: 34, hd: [T(2, -8), T(2, 8)], ft: [C(1), Fc(0, 0.55, 5)] },
          ...(ord ? [
            { u: 0.56, hip: [w * 0.5, h + 7], lean: 78, hd: [T(w * 0.7 + 2, -8), T(w * 0.7 + 2, 8)], ft: [B(-17, 14, -5), B(-13, 22, 5)], ev: [["top"]] },
            { u: 0.7, hip: [w * 0.5, h + 9], lean: 14, hd: [T(w * 0.3, -11), T(w * 0.3, 11)], ft: [Fc(w, 0.55, -5), Fc(w, 0.4, 5)] },
            { u: 0.84, hip: [w + 8, Math.max(34, h - 22)], lean: 2, hd: [T(w, -8), T(w, 8)], ft: [B(4, 40, -5), B(-2, 42, 5)], far: true },
          ] : [
            { u: 0.56, hip: [w * 0.35, h + 22], lean: 34, hd: [T(w * 0.55, -8), T(w * 0.55, 8)], ft: [T(w * 0.25, -5), Fc(0, 0.6, 5)], ev: [["top"]] },
            { u: 0.7, hip: [w * 0.55, h + 34], lean: 12, hd: [B(10, -40, -12), B(4, -44, 12)], ft: [T(w * 0.45, -5), T(w * 0.65, 5)] },
            { u: 0.82, hip: [w + 6, h + 18], lean: 16, hd: [B(12, -38, -12), B(8, -42, 12)], ft: [T(w, -5), B(15, 24, 5)], far: true },
          ]),
          ...landKeys(h, w, 0.93, true),
        ];
      },
      // ducking under the top rail of a barrier (or a half-open shutter): bent double, a hand on the rail
      under: (h, w) => [
        { u: 0, hip: [-16, 46], lean: 6, hd: RUN_ARMS(0), ft: [G(-12, -5), G(-20, 5)] },
        { u: 0.25, hip: [-6, 30], lean: 52, hd: [B(14, -20, -9), T(-2, 8)], ft: [G(-2, -5), G(-12, 5)], ev: [["hand", 1]] },
        { u: 0.5, hip: [w * 0.5, 25], lean: 60, hd: [B(16, -16, -9), B(12, -18, 9)], ft: [G(w * 0.5 + 6, -5), G(w * 0.5 - 6, 5)], far: true },
        { u: 0.75, hip: [w + 8, 30], lean: 44, hd: [B(12, -22, -9), B(10, -24, 9)], ft: [G(w + 12, -5), G(w + 2, 5)] },
        { u: 1, hip: [w + 16, 46], lean: 6, hd: RUN_ARMS(0), ft: [G(w + 18, -5), G(w + 9, 5)] },
      ],
      // sidling through a narrow gap (bars bent apart, a gate ajar): side-on, arms tight, small steps
      squeeze: (h, w) => [
        { u: 0, hip: [-14, 46], lean: 2, hd: [B(4, -44, -6), B(2, -44, 6)], ft: [G(-10, -4), G(-18, 4)] },
        { u: 0.2, hip: [-6, 45], lean: -2, hd: [B(8, -60, -5), B(-6, -36, 5)], ft: [G(-3, -4), G(-9, 4)], ex: "determined" },
        { u: 0.5, hip: [w * 0.5, 44], lean: -4, hd: [B(8, -62, -5), B(-6, -36, 5)], ft: [G(w * 0.5 + 4, -4), G(w * 0.5 - 4, 4)], far: true, ev: [["scrape"]] },
        { u: 0.8, hip: [w + 6, 45], lean: -2, hd: [B(8, -60, -5), B(-6, -36, 5)], ft: [G(w + 9, -4), G(w + 3, 4)] },
        { u: 1, hip: [w + 14, 46], lean: 2, hd: [B(4, -44, -6), B(2, -44, 6)], ft: [G(w + 17, -4), G(w + 10, 4)] },
      ],
    };
    // a tall mesh fence: up the face first (fingers and toes in the mesh, one limb at a time), then over the top as above
    function tallFence(h, w, o) {
      const n = Math.max(2, Math.ceil((h - 92) / 22)), uA = 0.46, K = [];
      K.push({ u: 0, hip: [-13, 46], lean: 2, hd: [B(4, -40, -9), B(2, -40, 9)], ft: [G(-9, -5), G(-16, 5)] });
      let hv = [Math.min(0.62, 72 / h), Math.min(0.68, 80 / h)], fv = [0, 0], hipU = 46;
      K.push({ u: 0.06, hip: [-10, 46], lean: -3, hd: [Fc(0, hv[0], -8), Fc(0, hv[1], 8)], ft: [G(-8, -5), G(-12, 5)], ex: "determined", ev: [["hand", 0], ["hand", 1]] });
      for (let i = 0; i < n; i++) {
        const k = (i + 1) / n, hi = i % 2, fi = 1 - hi;
        const hipNew = 46 + k * (h - 34 - 46);
        if (i === n - 1) hv = null; else hv[hi] = Math.min(0.97, (hipNew + 34 + (hi ? 4 : 0)) / h);
        fv[fi] = Math.max(0.05, (hipNew - 30 - (fi ? 4 : 0)) / h); fv[hi] = Math.max(fv[hi], Math.max(0.03, (hipNew - 38) / h));
        const uu = 0.06 + (uA - 0.06) * k, hd = hv ? [Fc(0, hv[0], -8), Fc(0, hv[1], 8)] : [T(0, -8), T(0, 8)];
        K.push({ u: uu, hip: [-9 + 2 * k, hipNew], lean: 6 + 6 * k, hd, ft: [Fc(0, fv[0], -5), Fc(0, fv[1], 5)], ev: [[hv ? "hand" : "top", hi], ["foot", fi], ...(i === n - 1 ? [["grunt"]] : [])] });
        hipU = hipNew;
      }
      K.push({ u: 0.56, hip: [-4, h - 10], lean: 16, hd: [T(0, -8), T(w, 8)], ft: [Fc(0, Math.max(0.6, 1 - 38 / h), -5), Fc(0, Math.max(0.7, 1 - 30 / h), 5)] });
      K.push({ u: 0.66, hip: [w * 0.5, h + 6], lean: 6, hd: [T(0, -8), T(w, 8)], ft: [Fc(w, 1 - 26 / h, -5), Fc(0, 1 - 28 / h, 5)], ev: [["top"]] });
      K.push({ u: 0.76, hip: [w + 7, h - 16], lean: -10, hd: [T(0, -8), T(w, 8)], ft: [Fc(w, 1 - 42 / h, -5), Fc(w, 1 - 30 / h, 5)], far: true, ev: [["foot", 1]] });
      K.push({ u: 0.85, hip: [w + 8, h - 38], lean: -6, hd: [Fc(w, 1 - 8 / h, -8), T(w, 8)], ft: [Fc(w, 1 - 66 / h, -5), Fc(w, 1 - 56 / h, 5)] });
      K.push({ u: 0.91, hip: [w + 9, Math.max(40, h - 70)], lean: -4, hd: [Fc(w, 1 - 30 / h, -8), Fc(w, 1 - 24 / h, 8)], ft: [B(4, 40, -5), B(-2, 42, 5)] });
      K.push({ u: 0.96, hip: [w + 13, 31], lean: 18, hd: [B(10, -36, -9), B(6, -40, 9)], ft: [G(w + 16, -5), G(w + 8, 5)], ev: [["land", 1]] });
      K.push({ u: 1, hip: [w + 16, 38], lean: 14, hd: [B(10, -40, -9), B(6, -42, 9)], ft: [G(w + 18, -5), G(w + 9, 5)] });
      return K;
    }
    // onto the top (shared by mantle / climb up): ends crouched on top at u1
    function upMantle(h, w, o, u1) {
      const k = u1 / 0.62;
      return [
        { u: 0, hip: [-14, 46], lean: 6, hd: [B(8, -44, -9), B(6, -44, 9)], ft: [G(-9, -5), G(-17, 5)] },
        { u: 0.15 * k, hip: [-12, 40], lean: 16, hd: [T(1, -8), T(1, 8)], ft: [G(-10, -5), G(-14, 5)], ex: "determined", ev: [["hand", 0], ["hand", 1]] },
        { u: 0.31 * k, hip: [-6, Math.max(46, h - 8)], lean: 22, hd: [T(1, -8), T(1, 8)], ft: [Fc(0, 0.25, -5), B(-2, 40, 5)], ev: [["grunt"], ["foot", 0]] },
        { u: 0.45 * k, hip: [-2, h + 4], lean: 42, hd: [T(2, -8), T(2, 8)], ft: [Fc(0, 0.45, -5), Fc(0, 0.25, 5)] },
        { u: 0.54 * k, hip: [Math.max(3, w * 0.3), h + 14], lean: 52, hd: [T(w * 0.55 + 6, -8), T(w * 0.55 + 6, 8)], ft: [T(w * 0.2 + 1, -5), Fc(0, 0.55, 5)], ev: [["top"]] },
        { u: u1, hip: [Math.max(5, w * 0.45), h + 20], lean: 50, hd: [T(w * 0.65 + 8, -8), T(w * 0.65 + 8, 8)], ft: [T(w * 0.35 + 2, -5), T(w * 0.15 + 1, 5)] },
      ];
    }
    function upPull(h, w, o, u1) {
      const k = u1 / 0.64, hang = Math.min(h - 50, h - 6 - 54);
      return [
        { u: 0, hip: [-12, 46], lean: 4, hd: [B(8, -46, -9), B(6, -46, 9)], ft: [G(-8, -5), G(-15, 5)] },
        { u: 0.1 * k, hip: [-11, 36], lean: 12, hd: [B(2, -24, -9), B(0, -26, 9)], ft: [G(-8, -5), G(-13, 5)] },
        { u: 0.2 * k, hip: [-6, hang], lean: 0, hd: [T(0, -8), T(0, 8)], ft: [B(3, 44, -5), B(-2, 44, 5)], ex: "determined", ev: [["hand", 0], ["hand", 1], ["jump"]] },
        { u: 0.28 * k, hip: [-5, hang - 3], lean: -3, hd: [T(0, -8), T(0, 8)], ft: [B(6, 42, -5), B(0, 43, 5)] },
        { u: 0.4 * k, hip: [-5, h - 30], lean: 6, hd: [T(0, -8), T(0, 8)], ft: [Fc(0, 0.32, -5), B(-3, 38, 5)], ev: [["grunt"], ["foot", 0]] },
        { u: 0.5 * k, hip: [-3, h - 12], lean: 20, hd: [T(2, -8), T(2, 8)], ft: [Fc(0, 0.5, -5), Fc(0, 0.32, 5)] },
        { u: 0.58 * k, hip: [0, h + 5], lean: 42, hd: [T(3, -8), T(3, 8)], ft: [Fc(0, 0.62, -5), Fc(0, 0.42, 5)], ev: [["top"]] },
        { u: u1, hip: [Math.max(5, w * 0.4), h + 16], lean: 52, hd: [T(w * 0.6 + 9, -8), T(w * 0.6 + 9, 8)], ft: [T(w * 0.3 + 2, -5), Fc(0, 0.7, 5)] },
      ];
    }
    // down the far side and the landing (a roll from high: the roll itself is a tuck_roll go after the cross)
    function landKeys(h, w, u0, far) {
      return [
        { u: u0, hip: [w + 14, Math.max(30, Math.min(34, h * 0.4))], lean: 20, hd: [B(10, -34, -10), B(6, -38, 10)], ft: [G(w + 17, -5), G(w + 9, 5)], ...(far === true ? {} : { far: true }), ev: [["land", h > 95 ? 1 : 0]] },
        { u: 1, hip: [w + 17, 38], lean: 14, hd: [B(10, -40, -9), B(6, -42, 9)], ft: [G(w + 19, -5), G(w + 10, 5)] },
      ];
    }
    // climbing UP onto a top (ends standing on it) / DOWN off it
    const upKeys = {
      mantle: (h, w, o) => [...upMantle(h, w, o, 0.7), { u: 0.86, hip: [Math.max(6, w * 0.5) + 2, h + 40], lean: 8, hd: [B(8, -42, -9), B(4, -44, 9)], ft: [T(Math.max(6, w * 0.5) + 4, -5), T(Math.max(6, w * 0.5) - 1, 5)] }, { u: 1, hip: [Math.max(8, w * 0.5) + 3, h + 46], lean: 2, hd: [B(5, -44, -9), B(-3, -46, 9)], ft: [T(Math.max(8, w * 0.5) + 5, -5), T(Math.max(8, w * 0.5), 5)] }],
      pull_up: (h, w, o) => [...upPull(h, w, o, 0.72), { u: 0.86, hip: [Math.max(6, w * 0.5) + 3, h + 34], lean: 14, hd: [B(10, -40, -9), B(6, -42, 9)], ft: [T(Math.max(6, w * 0.5) + 6, -5), T(Math.max(6, w * 0.5) - 1, 5)] }, { u: 1, hip: [Math.max(8, w * 0.5) + 4, h + 46], lean: 2, hd: [B(5, -44, -9), B(-3, -46, 9)], ft: [T(Math.max(8, w * 0.5) + 6, -5), T(Math.max(8, w * 0.5), 5)] }],
    };
    // down: from standing on the top edge (the keys' up is measured from the LOW ground; a ≤ 0 = on top, the drop goes to a > 0)
    const downKeys = {
      jump: (h, w, o) => {
        const big = h > 95;
        return [
          { u: 0, hip: [-6, h + 46], lean: 2, hd: [B(5, -44, -9), B(-3, -46, 9)], ft: [T(-4, -5), T(-9, 5)] },
          { u: 0.22, hip: [-4, h + 30], lean: 26, hd: [B(-6, -24, -12), B(-10, -26, 12)], ft: [T(-1, -5), T(-6, 5)], ex: "determined" },
          { u: 0.42, hip: [8, h + 40], lean: 10, hd: [B(14, -60, -12), B(10, -62, 12)], ft: [B(6, 34, -5), B(-4, 40, 5)], ev: [["jump"]] },
          { u: 0.8, hip: [18, big ? 26 : 30], lean: big ? 34 : 22, hd: [B(12, -26, -12), B(8, -30, 12)], ft: [G(21, -5), G(12, 5)], ev: [["land", big ? 1 : 0]] },
          { u: 1, hip: [21, 36], lean: 14, hd: [B(10, -40, -9), B(6, -42, 9)], ft: [G(23, -5), G(13, 5)] },
        ];
      },
      hang_drop: (h, w, o) => [
        { u: 0, hip: [-6, h + 46], lean: 2, hd: [B(5, -44, -9), B(-3, -46, 9)], ft: [T(-4, -5), T(-9, 5)] },
        { u: 0.18, hip: [-6, h + 12], lean: 50, hd: [T(0, -8), T(0, 8)], ft: [T(-3, -5), T(-10, 5)], ex: "determined", ev: [["hand", 0], ["hand", 1]] },
        { u: 0.36, hip: [2, h + 4], lean: -30, hd: [T(0, -8), T(0, 8)], ft: [Fc(0, 0.75, -5), T(-6, 5)], turn: true },
        { u: 0.56, hip: [4, h - 30], lean: -6, hd: [T(0, -8), T(0, 8)], ft: [Fc(0, 0.45, -5), Fc(0, 0.6, 5)], turn: true, ev: [["foot", 0]] },
        { u: 0.72, hip: [5, Math.max(34, h - 52)], lean: -2, hd: [T(0, -8), T(0, 8)], ft: [B(-2, 42, -5), B(2, 42, 5)], turn: true },
        { u: 0.86, hip: [10, 30], lean: 18, hd: [B(10, -34, -10), B(6, -38, 10)], ft: [G(12, -5), G(5, 5)], ev: [["land", 0]] },
        { u: 1, hip: [12, 40], lean: 10, hd: [B(10, -40, -9), B(6, -42, 9)], ft: [G(14, -5), G(6, 5)] },
      ],
    };

    // ================================================================ planning a cross / climb (mount)
    function planC(S, A, q, kind, warn) {
      const W0 = q[kind], W = typeof W0 === "string" ? { obstacle: W0 } : { ...(W0 || {}) };
      const obs = obsOf(S), ob = obs[W.obstacle || W.obj];
      if (!ob) { warn.push(`${A.key}: ${kind} — no obstacle "${W.obstacle || W.obj}" (plates_meta obstacles / stage.obstacles / a fence or barrier object id)`); return null; }
      const t = q.t ?? 0, P = posBefore(A, t), ht = (A.spec && A.spec.height) || 1;
      const lvl = levelC(S, A), inj = injC(S, A);
      const pre = [], post = [], extra = [];
      // ---- the crossing point and the way across
      const Gm = geomC(S, ob, W.at, P), hs = Gm.sc * ht, hA = Gm.hU / ht;
      if (ob.h && Math.abs(ob.h - Gm.hU) > Math.max(8, ob.h * 0.15)) warn.push(`${A.key}: obstacle ${ob.name} h ${ob.h} but its line / top measure ${Math.round(Gm.hU)} units — re-measure`);
      if (ob.gaps && ob.gaps.some(([a, b]) => Gm.u >= a && Gm.u <= b) && kind === "cross") warn.push(`${A.key}: crossing ${ob.name} inside an open gap — just walk through`);
      const dl = ob.line[1][0] - ob.line[0][0], dy = ob.line[1][1] - ob.line[0][1];
      const vert = !!ob.K.vert;
      let dir = kind === "climb" ? (W.dir || (vert ? "up" : P[1] < Gm.L[1] - 0.5 * Gm.hU * Gm.sc ? "down" : "up")) : "over";
      if (kind === "climb" && W.how === "slide") dir = "down"; // H2-E043 pass B: a slide is always down
      const depthMode = !vert && Math.abs(dy) < 0.58 * Math.abs(dl); // the line runs across the screen: a crossing into / out of the picture
      const side0 = sideOf(ob, P) || camSide(ob), cs = camSide(ob);
      const kd = kdC(S, Gm.L[0], Gm.L[1]);
      let mode, f, away;
      if (vert) { mode = (ob.kind === "ladder" && Math.abs(dl) > 0.12 * Gm.hU * Gm.sc) || W.view === "back" ? "back" : "side"; f = W.face || faceBefore(A, t) || 1; away = true; }
      else if (depthMode) {
        // up / over: from the actor's own side (the camera side = away from the camera); down: toward `to`, else toward the camera
        away = kind === "climb" && dir === "down" ? (W.to ? sideOf(ob, W.to) !== cs : false) : side0 === cs;
        mode = W.view === "side" ? "side" : away ? "back" : "front"; f = faceBefore(A, t) || 1;
      }
      else { mode = "side"; f = Math.sign(Gm.L[0] - P[0]) || faceBefore(A, t) || 1; if (kind === "climb" && dir === "down") f = W.face || f; away = side0 === cs; }
      const w = ob.w ?? 0;
      let how = kind === "cross" ? pickHow(ob, hA, lvl, inj, W, warn, A.key) : pickClimbHow(ob, hA, lvl, inj, W, dir, warn, A.key);
      if (kind === "cross" && !HOWS.includes(how)) { warn.push(`${A.key}: cross how "${how}" unknown — auto`); how = pickHow(ob, hA, lvl, inj, { ...W, how: "auto" }, warn, A.key); }
      if (kind === "climb" && !CLIMB_HOWS.includes(how) && how !== "help") { warn.push(`${A.key}: climb how "${how}" unknown — auto`); how = pickClimbHow(ob, hA, lvl, inj, { ...W, how: "auto" }, dir, warn, A.key); }
      // H2-E043 pass B: `how: "slide"` = down the ladder / pipe / rope on the rails (vertical obstacles only)
      const slide43 = kind === "climb" && how === "slide" && vert; if (how === "slide") { if (!vert) warn.push(`${A.key}: climb how "slide" needs a ladder / pipe / rope obstacle — auto`); how = vert ? ob.K.vert : pickClimbHow(ob, hA, lvl, inj, { ...W, how: "auto" }, dir, warn, A.key); }
      // the gate's checks: what the injury forbids, what the level makes slow
      if (inj.leg != null && how === "vault") warn.push(`${A.key}: INJURY — a vault on a bad leg (${["leg_l", "leg_r"][inj.leg]}): scramble / boost`);
      if (inj.arm != null && (how === "pull_up" || how === "climb_over" || how === "rope" || how === "pipe" || how === "holds") && !W.boost && !W.help) warn.push(`${A.key}: INJURY — ${how} with a bad arm (${["arm_l", "arm_r"][inj.arm]}): boost / help`);
      // ---- where it takes off, where it lands (stage px)
      const dirFar = mode === "side" ? [f, 0] : [0, away ? -1 : 1];
      const unitPx = (a) => (mode === "side" ? a * hs : a * hs * kd); // along the crossing, units → px
      const Lw = addC(Gm.L, mulC(dirFar, unitPx(w)));
      const a0 = -16;
      let Pn = addC(Gm.L, mulC(dirFar, unitPx(a0)));
      let a1 = w + 22, P1;
      if (kind === "climb" && dir === "up") { a1 = Math.max(8, w * 0.5) + 6; P1 = W.to || addC(addC(Gm.L, Gm.topD), mulC(dirFar, unitPx(a1))); }
      else if (kind === "climb" && dir === "down") {
        a1 = how === "hang_drop" ? 14 : 23;
        // standing on the top: the take-off is the top edge; the landing on the low ground beyond the face
        Pn = addC(addC(Gm.L, Gm.topD), mulC(dirFar, unitPx(-6)));
        P1 = W.to || addC(Gm.L, mulC(dirFar, unitPx(a1)));
      } else P1 = W.to || addC(Gm.L, mulC(dirFar, unitPx(a1)));
      if (depthMode && !vert) { // a plate occluder over the obstacle drawn nearer than its foot line: the near-side spots stand in front of it
        const pc = plateOccl(S, ob);
        if (pc && pc.z > Gm.L[1]) { const fix = (p) => (p && sideOf(ob, p) === cs && p[1] < pc.z + 3 ? [p[0], pc.z + 3] : p); Pn = fix(Pn); if (!W.to) P1 = fix(P1); }
      }
      if (vert) { // ladder / pipe / rope: from its foot to its top (and off onto what it leads to) — or back down
        if (dir === "up") { Pn = addC(Gm.L, [0, 2]); P1 = W.to || (mode === "side" ? addC(Gm.T, [f * 12 * hs, 0]) : addC(Gm.T, [0, -6 * hs * kd])); }
        else { Pn = P.slice(); P1 = W.to || (mode === "side" ? addC(Gm.L, [-f * 14 * hs, 0]) : addC(Gm.L, [0, 5 * hs * kd])); }
      }
      if (W.to && !vert) { // the landing written: a1 measured from it (the keys' landing spots slide to it)
        const dd = subC(W.to, Gm.L); a1 = mode === "side" ? Math.max(w + 4, Math.abs(dd[0]) / hs) : Math.max(w + 4, Math.abs(dd[1]) / (hs * kd || 1));
      }
      // ---- the run-in (a go to the take-off point when the actor stands away from it)
      const dist = unitsBetween(S, P, Pn, ht);
      let tA = t;
      const onTop = kind === "climb" && dir === "down";
      if (!onTop && dist > 6) {
        const gait = W.gait || (vert ? "walk" : how === "vault" || how === "step" ? (lvl === "ORDINARY" ? "run" : "sprint") : dist > 160 ? "run" : "walk");
        const ad = W.run ?? clamp(dist / (USPD[gait] || 80), 0.3, 6);
        pre.push({ t, go: { to: Pn, dur: +ad.toFixed(3), gait, ...(mode === "side" ? { face: f } : {}) } });
        tA = t + ad;
      }
      // ---- a pass over first (the item up to the top, the ally on the other side takes it), then the crossing
      if (W.pass) {
        const Pw = typeof W.pass === "string" ? { to: W.pass } : W.pass, R = S.actors[Pw.to], k = Pw.item || "prop", it = propAtC(A, tA, k);
        if (!R) warn.push(`${A.key}: pass to "${Pw.to}" — no such actor`);
        else if (!it) warn.push(`${A.key}: pass — nothing in ${k}`);
        else {
          const tp = tA, top = addC(Gm.T, mulC(Gm.dirL, 0));
          extra.push({ who: A, pass: { t0: tp, t1: tp + 1.0, at: top, hand: k === "prop2" ? 0 : 1 } });
          extra.push({ who: R, pass: { t0: tp + 0.15, t1: tp + 1.05, at: top, hand: 1 } });
          pre.push({ t: tp + 0.55, [k]: null });
          R.do = [...(R.do || []), { t: tp + 0.55, prop: { ...it, m21: it.m21 || "free" } }].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
          tA = tp + 1.05;
        }
      }
      // ---- the hands: a long weapon goes onto the back (a loadout slot, motion 21) and comes back after; else it stays in hand
      const held = propAtC(A, tA, "prop");
      let stowed = false;
      if (held && LONG_C.test(held.type || "") && !W.pass) {
        if (m21C(S) && hasLoadout(A)) { pre.push({ t: Math.max(t, tA - 0.72), stow: {} }); stowed = true; if (Math.max(t, tA - 0.72) + 0.7 > tA) tA = Math.max(t, tA - 0.72) + 0.7; }
        else if (how !== "step" && how !== "under" && how !== "squeeze" && how !== "jump") warn.push(`${A.key}: LONGGUN — a ${held.type} in hand over ${ob.name}: a loadout slot (motion 21: it is slung for the climb), pass it over first, or drop it`);
      }
      // ---- durations (level, injuries, height)
      const hk = how === "climb_over" ? clamp(hA / 105, 0.7, 2.1) : how === "pull_up" || how === "boost" ? clamp(hA / 115, 0.85, 1.3) : 1;
      const injK = (inj.arm != null ? 1.4 : 1) * (inj.leg != null ? 1.3 : 1) * (inj.ribs ? 1.15 : 1);
      let base;
      if (kind === "cross") base = DUR_C[how] || 2;
      else if (dir === "up") base = how === "mantle" ? DUR_C.up_mantle : how === "pull_up" || how === "boost" ? DUR_C.up_pull : how === "help" ? 1.5 : 1;
      else base = DUR_C[how] || 1.2;
      let dur = W.dur ?? base * (LVL_K[lvl] || 1) * hk * injK;
      // vertical climbs: by the length (rungs / pipe / rope / holds)
      if (vert || how === "holds" || ["ladder", "pipe", "rope"].includes(how)) {
        const per = { ladder: 0.42, pipe: 0.62, rope: 0.7, holds: 0.75 }[how] || 0.5; // s per figure-third (≈ 33 units)
        if (W.dur == null) dur = Math.max(1, (hA / 33) * per * (LVL_K[lvl] || 1) * injK) + 0.9;
        if (slide43 && W.dur == null) dur = Math.max(0.7, (hA / 33) * 0.12 * injK) + 0.55; // a slide: ≈ 3.5 × faster, a hop off at the foot
      }
      const C0 = { kind, how, ob, Gm, mode, f, away, dir, w, a0, a1, hA, hs, kd, Pn, P1, Lw, dirFar, tA, dur, dur0: dur, t1: tA + dur, lvl, inj, A, key: A.key, stowed, held, ht, ev: [], vert };
      if (slide43) C0.slide = true;
      // the booster: placed at the face beside the take-off, cupped hands low → high
      if (W.boost) {
        const Bt = S.actors[W.boost];
        if (!Bt) warn.push(`${A.key}: boost by "${W.boost}" — no such actor`);
        else {
          const bht = (Bt.spec && Bt.spec.height) || 1, bs = Gm.sc * bht;
          const spot = mode === "side" ? [Gm.L[0] - f * 9 * hs, Gm.L[1] + 1] : [Gm.L[0] + Gm.dirL[0] * 13 * hs, Gm.L[1] + Gm.dirL[1] * 13 * hs + (away ? 2 : -2)];
          const bf = mode === "side" ? -f : Math.sign(Pn[0] - spot[0]) || -1;
          const Pb = posBefore(Bt, tA - 0.5), bd = Math.hypot(Pb[0] - spot[0], Pb[1] - spot[1]);
          const bsteps = [];
          if (bd > 3) bsteps.push({ t: Math.max(0, tA - 0.5 - Math.min(2, bd / ((SPEED.run || 330) * Gm.sc))), go: { to: spot, dur: +Math.min(2, Math.max(0.3, bd / ((SPEED.run || 330) * Gm.sc))).toFixed(3), gait: "run", face: bf } });
          bsteps.push({ t: tA - 0.1, face: bf, pose: "boost_low", blend: 0.25 }, { t: tA + 0.28 * dur, pose: "boost_high", blend: 0.3 }, { t: tA + 0.5 * dur, pose: "stand", blend: 0.45 });
          Bt.do = [...(Bt.do || []), ...bsteps].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
          // the cupped hands (stage px), low and high, from the booster's own poses at the spot
          const cup = (pn) => { const J = joints(poseOf(pn)), h0 = J.hand[0], h1 = J.hand[1], m = [(h0[0] + h1[0]) / 2, (h0[1] + h1[1]) / 2]; return [spot[0] + bf * m[0] * bs, spot[1] + m[1] * bs - 1.5 * bs]; };
          C0.cups = [cup("boost_low"), cup("boost_high")];
          C0.booster = Bt.key;
        }
      }
      // help from above (climb up): the haul does the drawing
      if (how === "help" || (kind === "climb" && W.help)) {
        const Hl = S.actors[W.help];
        if (!Hl) { warn.push(`${A.key}: climb help "${W.help}" — no such actor`); return null; }
        C0.how = "help";
        const hd = W.dur ?? 1.6;
        C0.dur = hd; C0.dur0 = hd; C0.t1 = tA + hd;
 const pc = plateOccl(S, ob), zM = (ob.obj ? ob.obj.z ?? ob.obj.y : pc ? pc.z : null) ?? Math.max(ob.line[0][1], ob.line[1][1]);
        post.push({ t: tA, haul: { by: W.help, to: P1, over: Gm.T[1], dur: hd, land: "crouch", z: zM + 0.5 } }, { t: tA + hd + 0.05, ground: "ob:" + ob.name }, { t: tA + hd + 0.35, pose: "stand", blend: 0.4 });
        C0.ev.push({ t: tA + 0.2, g: "boost-grunt", why: `${A.key} is hauled up onto ${ob.name}` }, { t: tA + hd * 0.8, g: sndOf(ob, "grab"), why: `${A.key} scrambles over the edge` });
        C0.helpOnly = true;
        return { C: C0, pre, post, extra };
      }
      // the ankle grab during a cross / climb up
      if (W.grab) {
        const Gb = typeof W.grab === "string" ? { by: W.grab } : W.grab, Z = S.actors[Gb.by];
        if (!Z) warn.push(`${A.key}: grab by "${Gb.by}" — no such actor`);
        else {
          const ug = Gb.at ?? 0.42, gd = Gb.dur ?? (Gb.free === "pulled" ? 0.9 : 1.25), tg = tA + ug * dur;
          C0.grab = { by: Z.key, u: ug, t0: tg, dur: gd, free: Gb.free === "pulled" ? "pulled" : "kick" };
          { // the dead one comes to the face under the climber (unless it already stands there)
            const zp = posBefore(Z, tg - 0.5), want = depthMode ? [Gm.L[0] + Gm.dirL[0] * 6 * hs, Pn[1] + (away ? 1 : -1) * 4 * hs * kd] : [Gm.L[0] - f * 14 * hs, Gm.L[1]];
            const du = unitsBetween(S, zp, want, (Z.spec && Z.spec.height) || 1);
            if (du > 8) { const gd0 = clamp(du / 60, 0.4, Math.max(0.4, tg - 0.45 - t)); Z.do = [...(Z.do || []), { t: Math.max(0, tg - 0.4 - gd0), go: { to: want, dur: +gd0.toFixed(3), gait: "shamble" } }].sort((a, b) => (a.t ?? 0) - (b.t ?? 0)); }
          }
          if (C0.grab.free === "kick") {
            C0.dur += gd; C0.t1 += gd;
            const kicks = [tg + 0.35, tg + 0.7, tg + gd - 0.15];
            C0.grab.kicks = kicks;
            Z.do = [...(Z.do || []), { t: tg - 0.35, pose: "z_reach_up", blend: 0.25 }, { t: tg + gd - 0.15, hit: { kind: "melee", weight: "heavy", pt: "head", dir: C0.mode === "side" ? f : 1 }, down: "back" }, { t: tg + gd + 1.5, rise: true }].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
            for (const k of kicks) C0.ev.push({ t: k, g: k === kicks[2] ? "hit-blunt" : "swish-light", why: `${A.key} kicks at the dead hand on the ankle` });
          } else {
            // pulled back down: the cross ends at the grab — down the face, flat on the near side
            C0.dur = ug * dur + gd; C0.t1 = tA + C0.dur; C0.pulled = true;
            Z.do = [...(Z.do || []), { t: tg - 0.35, pose: "z_reach_up", blend: 0.25 }, { t: tg + gd, pose: "z_stand", blend: 0.4 }].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
          }
        }
      }
      // the keys
      const o = { lvl, armBad: inj.arm, legBad: inj.leg, w };
      let keys;
      if (kind === "cross") keys = keysOf[how] ? keysOf[how](hA, w, o) : keysOf.mantle(hA, w, o);
      else if (dir === "up" && !vert && how !== "holds") keys = (upKeys[how === "boost" ? "pull_up" : how] || upKeys.pull_up)(hA, w, o);
      else if (dir === "down" && !vert) keys = (downKeys[how] || downKeys.jump)(hA, w, o);
      else keys = null; // ladder / pipe / rope / holds: a cycle (vertJ)
      if (keys && W.to && !(kind === "climb" && dir === "up")) keys = stretchLanding(keys, w, a1, kind, dir);
      C0.keys = keys;
      if (C0.boost === undefined && C0.cups && keys) C0.keys = keys; // (boost keys reference C(k))
      if (kind === "cross" && how === "boost" && !C0.cups) { // no booster: its own jump instead
        C0.keys = keysOf.pull_up(hA, w, o); C0.how = "pull_up";
      }
      // far side: when z switches (the first key marked far)
      if (C0.keys) { const kf = C0.keys.find((k) => k.far); C0.uFar = kf ? kf.u : kind === "climb" ? (dir === "up" ? 0.6 : 0.3) : 0.6; }
      else C0.uFar = dir === "up" ? 0.92 : 0.08;
      // ---- generated steps: the move across (a held pose: the joints hook draws it), the landing, back to the pose
      const endPose = kind === "climb" && dir === "up" ? "stand" : C0.pulled ? "lie_back" : "crouch";
      const nextAfter = (A.do || []).find((r) => r !== q && (r.t ?? 0) > C0.t1 - 0.01 && (r.t ?? 0) < C0.t1 + 0.7 && (r.go || r.pose !== undefined || r.strike || r.cross || r.climb));
      const P1e = C0.pulled ? Pn : P1;
      const topG = ob.surface || "ob:" + (vert && (W.onto || ob.onto) ? W.onto || ob.onto : ob.name);
      const goS = { t: tA, go: { to: P1e, dur: +C0.dur.toFixed(3), gait: "walk", pose: endPose, offWalk: true, ease: "none", ...(mode === "side" ? { face: f } : {}), ...(kind === "climb" && dir === "up" ? { ground: topG } : kind === "climb" && dir === "down" ? { ground: null } : {}) } };
      post.push(goS);
      if (C0.pulled) post.push({ t: C0.t1, down: "back" }, { t: C0.t1 + 1.6, rise: true });
      else if (!nextAfter && endPose !== "stand") post.push({ t: C0.t1 + 0.18, pose: "stand", blend: 0.42 });
      // a landing from high: a roll forward (ELITE / SKILLED) after the drop
      if (!C0.pulled && (kind === "cross" || dir === "down") && hA > 118 && lvl !== "ORDINARY" && W.land !== "crouch" && !nextAfter) {
        const P2 = addC(P1, mulC(dirFar, unitPx(42)));
        post.push({ t: C0.t1 - 0.02, go: { to: P2, dur: 0.62, gait: "tuck_roll", ...(mode === "side" ? { face: f } : {}) } });
        C0.roll = { t: C0.t1 - 0.02, dur: 0.62 };
        C0.ev.push({ t: C0.t1 + 0.25, g: "fall-soft", why: `${A.key} rolls out of the landing` });
      }
      if (stowed) post.push({ t: C0.t1 + (C0.roll ? 0.7 : 0.15), draw: { item: held.type } });
      // depth: the synthetic ground ON the top (the size of its foot line)
      if (kind === "climb" && dir === "up" && !ob.surface) {
        const on = vert && (W.onto || ob.onto) ? obs[W.onto || ob.onto] : null;
        if (on) addTopGround(S, on, geomC(S, on, null, Gm.T)); else addTopGround(S, ob, Gm);
      }
      return { C: C0, pre, post, extra };
    }
    // the landing spot written (or measured further away): the last keys' a slide out to it
    function stretchLanding(keys, w, a1, kind, dir) {
      if (kind === "climb" && dir === "up") return keys;
      const last = keys[keys.length - 1], aE = last.hip[0];
      const want = kind === "climb" ? a1 - 2 : a1 - 6;
      const d = want - aE; if (Math.abs(d) < 1) return keys;
      const lim = kind === "climb" ? 6 : w + 6;
      const shift = (s) => (s && (s[0] === "G") && s[1] > lim - 6 ? [s[0], s[1] + d, s[2]] : s);
      return keys.map((k) => (k.hip[0] > lim ? { ...k, hip: [k.hip[0] + d, k.hip[1], k.hip[2]], ft: k.ft.map(shift) } : k));
    }
    function addTopGround(S, ob, Gm) {
      const st = S.shot.stage || {}, id = "ob:" + ob.name;
      if ((st.grounds || []).some((g) => g.id === id)) return;
      const px = Gm.sc * 100;
      st.grounds = (st.grounds || []).concat([{ id, only: true, ground: [[0, px], [2000, px]] }]); // S.shot.stage is the shot's own copy
      STAGE_GROUNDS = st.grounds;
    }
    const sndOf = (ob, what) => {
      const s = ob.K.snd;
      if (what === "grab") return s === "fence" ? "climb-fence" : s === "metal" || s === "car" ? "climb-metal" : s === "rope" ? "climb-rope" : "climb-wall";
      if (what === "foot") return s === "fence" ? "climb-fence" : s === "metal" || s === "car" ? "climb-metal" : "climb-wall";
      return "climb-wall";
    };

    // ================================================================ evaluating a crossing at time t
    // the crossing's own clock (u 0..1): paused while an ankle is held
    function uOf(C, t) {
      let tt = t - C.tA;
      if (C.grab && C.grab.free === "kick") { const g0 = C.grab.t0 - C.tA; if (tt > g0) tt = tt < g0 + C.grab.dur ? g0 : tt - C.grab.dur; }
      if (C.pulled) tt = Math.min(tt, C.grab.t0 - C.tA);
      return clamp(tt / Math.max(0.05, C.dur0), 0, 1);
    }
    // stage time of a key's u (the grab pause added after it)
    function tOfU(C, u) { let tt = C.tA + u * C.dur0; if (C.grab && C.grab.free === "kick" && tt > C.grab.t0) tt += C.grab.dur; return tt; }
    // ground point at `a` units along the crossing (stage px)
    function gAt(C, a) {
      const { Gm, Pn, P1, Lw, a0, a1, w } = C;
      if (C.kind === "climb" && C.dir === "down") { // a ≤ 0 = on the top (its edge at a = 0), a > 0 = the low ground beyond the face
        if (a <= 0) return addC(Gm.L, mulC(C.dirFar, (C.mode === "side" ? 1 : C.kd) * a * C.hs));
        return lerpC(Gm.L, P1, clamp(a / Math.max(1, C.a1), 0, 1.6));
      }
      if (a <= 0) return lerpC(Pn, Gm.L, clamp(1 - a / a0, -1, 1));
      if (a <= w) return lerpC(Gm.L, Lw, w > 0 ? a / w : 0);
      if (C.kind === "climb" && C.dir === "up") return addC(Lw, mulC(C.dirFar, (C.mode === "side" ? 1 : C.kd) * (a - w) * C.hs));
      return lerpC(Lw, P1, clamp((a - w) / Math.max(1, a1 - w), 0, 1.6));
    }
    const latV = (C, lat) => (C.mode === "side" || !lat ? [0, 0] : mulC(C.Gm.dirL, lat * C.hs * (C.Gm.dirL[0] < 0 ? -1 : 1)));
    // a limb spec → stage px (hipPx = the hip this frame)
    function specPx(C, s, hipPx, face) {
      if (!s) return null;
      const hs = C.hs, sh = C.Gm.topD;
      switch (s[0]) {
        case "T": { const a = s[1]; const base = C.kind === "climb" && C.dir === "down" && a <= 0 ? addC(gAt(C, a), sh) : addC(gAt(C, clamp(a, 0, Math.max(0, C.w + (C.kind === "climb" && C.dir === "up" ? 99 : 0)))), sh); return addC(base, latV(C, s[2])); }
        case "F": return addC(addC(gAt(C, s[1]), mulC(sh, s[2])), latV(C, s[3]));
        case "G": return addC(gAt(C, s[1]), latV(C, s[2]));
        case "B": { if (C.mode === "side") return [hipPx[0] + face * s[1] * hs, hipPx[1] + s[2] * hs]; return [hipPx[0] + (s[3] || 0) * hs, hipPx[1] + s[2] * hs]; }
        case "C": return C.cups ? C.cups[s[1]] : [hipPx[0], hipPx[1] + 44 * hs];
        case "P": return [s[1], s[2]];
      }
      return null;
    }
    // the hip (stage px) for a key's [a, up, lat]
    function hipPx(C, hk) {
      const g = gAt(C, hk[0]), up = hk[1], frac = C.hA > 1 ? clamp(up / C.hA, 0, 1.15) : 0;
      const inZone = hk[0] > -10 && hk[0] < C.w + 10 ? 1 : 0.4;
      return addC(addC([g[0] + C.Gm.topD[0] * frac * inZone, g[1] - up * C.hs], [0, 0]), latV(C, hk[2]));
    }
    // the frame: the hip, torso, limbs (stage px) → the figure's joints relative to the root
    function frameC(A, C, t, face) {
      const u = uOf(C, t), K = C.keys;
      let i = 0; while (i < K.length - 2 && u > K[i + 1].u) i++;
      const k0 = K[i], k1 = K[i + 1] || k0, w = k1 === k0 ? 0 : sm((u - k0.u) / Math.max(1e-6, k1.u - k0.u));
      const hip = [k0.hip[0] + (k1.hip[0] - k0.hip[0]) * w, k0.hip[1] + (k1.hip[1] - k0.hip[1]) * w, (k0.hip[2] || 0) + ((k1.hip[2] || 0) - (k0.hip[2] || 0)) * w];
      const H = hipPx(C, hip), lean = k0.lean + (k1.lean - k0.lean) * w;
      const limb = (j, arr, lift) => {
        const s0 = arr === "hd" ? k0.hd[j] : k0.ft[j], s1 = arr === "hd" ? k1.hd[j] : k1.ft[j];
        const p0 = specPx(C, s0, H, face), p1 = specPx(C, s1, H, face);
        if (!p0 || !p1) return p1 || p0;
        const p = lerpC(p0, p1, w), dd = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / C.hs;
        if (dd > 3 && (s0[0] !== s1[0] || dd > 6)) p[1] -= Math.sin(Math.PI * w) * Math.min(lift, dd * 0.35) * C.hs;
        return p;
      };
      const hd = [limb(0, "hd", 4), limb(1, "hd", 4)], ft = [limb(0, "ft", 9), limb(1, "ft", 9)];
      // over: past the middle of the top (a cross), past the far face (onto a top), or a key that says so
      const far = u >= C.uFar - 1e-6 || (C.kind === "cross" ? hip[0] > C.w * 0.5 + 0.5 : C.dir === "up" ? hip[0] > C.w + 2 : false);
      const turn = !!(k0.turn && (k1.turn || w < 0.5));
      const isA = (s) => !!s && (s[0] === "T" || s[0] === "F" || s[0] === "P");
      const anch = [0, 1].map((j) => (isA(k0.hd[j]) ? 1 - w : 0) + (isA(k1.hd[j]) ? w : 0)); // how much each hand holds (0..1)
      const freeF = [0, 1].map((j) => (k0.ft[j] && k0.ft[j][0] === "B" ? 1 - w : 0) + (k1.ft[j] && k1.ft[j][0] === "B" ? w : 0));
      return { u, i, w, hip, H, lean, hd, ft, far, ex: k0.ex || k1.ex, turn, root: gAt(C, hip[0]), anch, freeF };
    }
    // joints from stage points (root R, figure scale hs, facing f): hip / torso / IK limbs
    // front / back views: a lean into / out of the picture shortens the torso on the screen (away from the camera it also rises with
    // the depth, toward it it drops); free legs (B specs) are drawn straight and foreshortened instead of folding out to the sides
    const torsoK = (view, lean, kd) => { if (view === "side") return 1; const r = lean * DC; return clamp(Math.cos(r) + (view === "back" ? 1 : -1) * (kd || 0.2) * Math.sin(r), 0.14, 1); };
    function buildJ(view, R, hs, f, Hp, lean, hd, ft, sway, kd, freeF) {
      const rel = (p) => [((p[0] - R[0]) / hs) * f, (p[1] - R[1]) / hs];
      const side = view === "side";
      const hip = rel(Hp);
      const a = (side ? lean : sway || 0) * DC, up = [Math.sin(a), -Math.cos(a)];
      const tl = side ? 30 : 30 * torsoK(view, lean, kd);
      const neck = addC(hip, mulC(up, tl)), sh = addC(hip, mulC(up, tl - 3 * (tl / 30)));
      const J = { view, hip, neck, sh, up, knee: [], foot: [], toe: [], elbow: [], hand: [], air: true };
      for (let i = 0; i < 2; i++) {
        const out = i === 0 ? -1 : 1, tg = rel(ft[i]);
        const pref = side ? "fwd" : tg[1] < hip[1] + 36 ? "up" : out < 0 ? "left" : "right";
        let [k, fo] = H.ik(hip, tg, 23, 23, pref);
        const fr = !side && freeF ? freeF[i] : 0;
        if (fr > 0) { const d = subC(tg, hip), L = Math.min(lenC(d), 46), fo2 = addC(hip, mulC(unitC(d), L)), k2 = addC(lerpC(hip, fo2, 0.5), [out * 1.5, 0]); k = lerpC(k, k2, fr); fo = lerpC(fo, fo2, fr); }
        J.knee.push(k); J.foot.push(fo); J.toe.push(side ? [fo[0] + 4.2, fo[1]] : [fo[0] + out * 3, fo[1]]);
      }
      for (let i = 0; i < 2; i++) {
        const out = i === 0 ? -1 : 1, tg = rel(hd[i]);
        const pref = side ? (tg[1] < sh[1] - 6 ? "back" : "down") : out < 0 ? "left" : "right";
        const [e, h] = H.ik(sh, tg, 15, 14, pref);
        J.elbow.push(e); J.hand.push(h);
      }
      J.head = { c: addC(neck, mulC(up, 9.5 * (side ? 1 : Math.max(0.45, tl / 30)))), ang: (a / DC) * 0.5 };
      return J;
    }
    // ladder / pipe / rope / holds: a climbing cycle up (or down) the line — each hand holds its rung / hold while the other moves on,
    // the feet the same three rungs lower; the first / last 14 % = stepping on / off at the top (onto the top surface)
    function vertFrame(A, C, t, face) {
      if (C.slide) return slideFrame(A, C, t, face); // H2-E043 pass B
      const u = clamp((t - C.tA) / C.dur, 0, 1), up = C.dir !== "down", E = 0.14, { Gm, hs } = C, kind = C.how;
      const v = up ? clamp(u / (1 - E), 0, 1) : 1 - clamp((u - E) / (1 - E), 0, 1);
      const hTop = C.hA, rung = kind === "ladder" ? 16 : kind === "holds" ? 21 : 12;
      const hipLo = 40, hipHi = Math.max(hipLo + 8, hTop - 30), hipUp = hipLo + v * (hipHi - hipLo);
      const off = C.mode === "side" ? -face * (kind === "rope" ? 7 : kind === "pipe" ? 11 : 13) : 0;
      const lineAt = (upU, lat) => addC(addC(Gm.L, mulC(Gm.topD, clamp(upU / Math.max(1, hTop), -0.2, 1.05))), latV(C, lat));
      const holds = kind === "holds" && C.ob.holds ? C.ob.holds : null;
      const snap = (p) => { if (!holds) return p; let best = null, bd = 16 * hs; for (const q of holds) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = q; } } return best ? best.slice() : p; };
      const ph = hipUp / rung;
      const grip = (i, base, lat) => { const o = i ? 0.5 : 0, q = ph + o, kk = Math.floor(q), ff = q - kk, a0 = (kk + base) * rung - o * rung, a1 = a0 + rung, w = ff < 0.5 ? 0 : sm((ff - 0.5) * 2); const p0 = snap(lineAt(Math.min(hTop + 1, Math.max(0, a0)), lat)), p1 = snap(lineAt(Math.min(hTop + 1, Math.max(0, a1)), lat)); const p = lerpC(p0, p1, w); if (w > 0 && w < 1) p[1] -= Math.sin(Math.PI * w) * 3 * hs; return p; };
      const latH = (i) => (C.mode === "side" ? 0 : i ? 7 : -7), latF = (i) => (C.mode === "side" ? 0 : i ? 5 : -5);
      let hd = [grip(0, 1.7, latH(0)), grip(1, 1.7, latH(1))];
      let ft = kind === "rope" ? [lineAt(Math.max(0, hipUp - 38), -1.5), lineAt(Math.max(0, hipUp - 42), 1.5)] : [grip(1, -1.3, latF(0)), grip(0, -1.3, latF(1))];
      const base = lineAt(0, 0);
      let Hp = [base[0] + off * hs + (kind === "pipe" || kind === "holds" ? 0 : 0), base[1] - hipUp * hs];
      if (C.mode === "side" && kind !== "rope") ft = ft.map((p) => [p[0] + off * hs * 0.15, p[1]]);
      let root = [Hp[0], base[1]];
      let lean = C.mode === "side" ? (kind === "rope" ? 3 : kind === "pipe" ? 14 : 10) : 4;
      // on / off at the top: from the top of the cycle to standing on the top surface (P1 going up, Pn coming down)
      const e = up ? sm((u - (1 - E)) / E) : sm(1 - u / E);
      if (e > 0) {
        const S0 = up ? C.P1 : C.Pn, Hs = [S0[0], S0[1] - 46 * hs];
        const fs = [addC(S0, [-(C.mode === "side" ? face : 1) * 3 * hs, 0]), addC(S0, [(C.mode === "side" ? face : 1) * 4 * hs, 0])];
        const hs2 = [addC(Hs, [(C.mode === "side" ? face : -1) * 5 * hs, 6 * hs]), addC(Hs, [(C.mode === "side" ? -face : 1) * 4 * hs, 7 * hs])];
        const mid = sm(Math.min(1, e * 1.6)); // the hands go first (onto the top / the rails), the body follows
        Hp = lerpC(Hp, Hs, e); hd = hd.map((p, i) => lerpC(p, hs2[i], e * mid)); ft = ft.map((p, i) => lerpC(p, fs[i], sm(clamp(e * 1.3 - i * 0.25, 0, 1))));
        root = lerpC(root, S0, e); lean = lean * (1 - e) + 2 * e;
      }
      return { u, H: Hp, hd, ft, lean, root, far: up ? e > 0.5 : e < 0.5, ex: "determined", anch: [1 - e, 1 - e] };
    }
    // H2-E043 pass B — `how: "slide"`: from the top onto the rails, both hands and both boots on the rails, the body slides down fast
    // (accelerating, a short brake near the foot), then a hop off the foot onto the ground (P1) into a crouch
    function slideFrame(A, C, t, face) {
      const u = clamp((t - C.tA) / C.dur, 0, 1), E = 0.16, E2 = 0.2, { Gm, hs } = C, kind = C.how, hTop = C.hA;
      const w = clamp((u - E) / (1 - E - E2), 0, 1), v = 1 - (0.72 * w * w + 0.28 * w);
      const hipLo = 40, hipHi = Math.max(hipLo + 8, hTop - 30), hipUp = hipLo + v * (hipHi - hipLo);
      const off = C.mode === "side" ? -face * (kind === "rope" ? 7 : kind === "pipe" ? 11 : 13) : 0;
      const lineAt = (upU, lat) => addC(addC(Gm.L, mulC(Gm.topD, clamp(upU / Math.max(1, hTop), -0.2, 1.05))), latV(C, lat));
      const side = C.mode === "side", lh = side ? [0, 0] : [-8, 8], lf = side ? [0, 0] : [-10, 10];
      let hd = [lineAt(Math.min(hTop + 1, hipUp + 40), lh[0]), lineAt(Math.min(hTop + 1, hipUp + 37), lh[1])];
      let ft = [lineAt(Math.max(0, hipUp - 34), lf[0]), lineAt(Math.max(0, hipUp - 31), lf[1])];
      if (side) ft = ft.map((p, i) => [p[0] + off * hs * (0.2 + 0.1 * i), p[1]]);
      const base = lineAt(0, 0);
      let Hp = [base[0] + off * hs, base[1] - hipUp * hs], root = [Hp[0], base[1]], lean = side ? 8 : 3;
      // on at the top: from standing on the top (Pn) onto the rails
      const e = sm(1 - u / E);
      if (e > 0) {
        const S0 = C.Pn, Hs = [S0[0], S0[1] - 46 * hs], fs = [addC(S0, [-(side ? face : 1) * 3 * hs, 0]), addC(S0, [(side ? face : 1) * 4 * hs, 0])];
        const hs2 = [addC(Hs, [(side ? face : -1) * 5 * hs, 6 * hs]), addC(Hs, [(side ? -face : 1) * 4 * hs, 7 * hs])];
        Hp = lerpC(Hp, Hs, e); hd = hd.map((p, i) => lerpC(p, hs2[i], e)); ft = ft.map((p, i) => lerpC(p, fs[i], sm(clamp(e * 1.3 - i * 0.25, 0, 1)))); root = lerpC(root, S0, e); lean = lean * (1 - e) + 2 * e;
      }
      // the hop off at the foot: hands let go, a small arc out onto the ground, landing in a crouch
      const z = sm((u - (1 - E2)) / E2);
      if (z > 0) {
        const L1 = C.P1, Hc = [L1[0], L1[1] - 36 * hs - 7 * hs * Math.sin(Math.PI * z)];
        const fl = [addC(L1, [-(side ? face : 1) * 6 * hs, 0]), addC(L1, [(side ? face : 1) * 6 * hs, 0])];
        Hp = lerpC(Hp, Hc, z); ft = ft.map((p, i) => lerpC(p, fl[i], z)); root = lerpC(root, L1, z);
        hd = hd.map((p, i) => lerpC(p, addC(Hc, [(i ? 1 : -1) * 10 * hs, -12 * hs * (1 - z)]), z)); lean = lean * (1 - z) + 12 * z;
      }
      return { u, H: Hp, hd, ft, lean, root, far: z > 0.5, ex: "determined", anch: [1 - Math.max(e, z), 1 - Math.max(e, z)] };
    }

    // ================================================================ mount
    function preC(S) {
      const st = S.shot.stage || {};
      const any = S.list.some((A) => (A.do || []).some((q) => q && (q.cross || q.climb || q.press)));
      if (!any) return;
      const warn = hidC(S, "_clwarn", S._clwarn || []);
      const plans = hidC(S, "_clPlans", []);
      const press = hidC(S, "_clPress", []);
      for (const A of S.list) {
        if (!A || !(A.do || []).some((q) => q && (q.cross || q.climb || q.press))) continue;
        if (A.spec && A.spec.kind === "zombie" && (A.do || []).some((q) => q && (q.cross || q.climb))) warn.push(`${A.key}: DEAD — the dead cannot climb (press / pile at it; crowd climb_over over a heap)`);
        const steps = (A.do || []).slice().sort((a, b) => (a.t ?? 0) - (b.t ?? 0)), keep = [], add = [];
        for (const q of steps) {
          if (!q || !(q.cross || q.climb || q.press)) { keep.push(q); continue; }
          // `press: { obj }` naming something that is not an obstacle here (a pushable of the crowd-push pass): left as written, no warning
          if (q.press && !q.cross && !q.climb && typeof q.press === "object" && q.press.obj && !q.press.obstacle && !obsOf(S)[q.press.obj]) { keep.push(q); continue; }
          const { cross, climb, press: pr, ...rest } = q; if (Object.keys(rest).length > 1) keep.push(rest);
          if (pr) { const P = planPress(S, A, q, warn); if (P) { press.push(P); (A._clPress || hidC(A, "_clPress", [])).push(P); add.push(...P.steps); } continue; }
          if (A.spec && A.spec.kind === "zombie") continue;
          const R = planC(S, A, q, cross ? "cross" : "climb", warn);
          if (!R) continue;
          R.C.A = A; plans.push(R.C);
          (A._cl || hidC(A, "_cl", [])).push(R.C);
          add.push(...R.pre, ...R.post);
          for (const X of R.extra) (X.who._clPass || hidC(X.who, "_clPass", [])).push(X.pass);
        }
        A.do = [...keep, ...add].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
      }
      // the dead holding an ankle
      for (const C of plans) if (C.grab) { const Z = S.actors[C.grab.by]; if (Z) (Z._clGrab || hidC(Z, "_clGrab", [])).push(C); }
      // occlusion: a solid painted obstacle crossed into / out of the picture gets a plate cut-out; see-through ones a mesh / bars overlay
      const occl = hidC(S, "_clOccl", {});
      const used = new Set([...plans.filter((C) => C.kind === "cross").map((C) => C.ob.name), ...press.map((P) => P.ob.name)]); // a climb up / down stays in front: no cut-out
      for (const name of new Set([...used, ...plans.map((C) => C.ob.name)])) {
        const ob = obsOf(S)[name]; if (!ob || ob.obj || ob.K.vert) continue;
        const have = plateOccl(S, ob); // the plate's own occluder over the obstacle (fg) wins: its depth, its look
        if (have) occl[name] = { z: have.z, own: false };
        else if (used.has(name) && !ob.see && ob.occl !== false && ob.kind !== "roof_edge") occl[name] = cutOut(S, ob);
      }
      for (const C of plans) if (C.ob.see && !C.ob.obj && !occl[C.ob.name]) addMesh(S, C.ob, C.A);
      for (const P of press) if (P.ob.see && !P.ob.obj && P.ob.see === "mesh" && !occl[P.ob.name]) addMesh(S, P.ob, P.A);
      // fingers through a chain-link mesh / bars, arms through bars (gap_arms), hands over a wall
      for (const P of press) addPressBits(S, P);
      // engine-drawn fences: who climbs / presses them (the wrapped draw sways / bulges them)
      for (const C of plans) if (C.ob.obj) (C.ob.obj._clOn || hidC(C.ob.obj, "_clOn", [])).push({ C });
      for (const P of press) if (P.ob.obj) (P.ob.obj._clOn || hidC(P.ob.obj, "_clOn", [])).push({ P });
      void st;
    }
    HOOKS.onMount("climb", { pre: (S) => { try { preC(S); } catch (e) { (S._clwarn || hidC(S, "_clwarn", [])).push("climb pass: " + (e && e.message)); } } });

    // ---- the dead at an obstacle: walk to its face (their own side), lean on it, hands on it, rocking
    function planPress(S, A, q, warn) {
      const W0 = q.press, W = typeof W0 === "string" ? { obstacle: W0 } : { ...(W0 || {}) };
      const ob = obsOf(S)[W.obstacle || W.obj];
      if (!ob) { warn.push(`${A.key}: press — no obstacle "${W.obstacle || W.obj}"`); return null; }
      const t = q.t ?? 0, P = posBefore(A, t), Gm = geomC(S, ob, W.at, P), ht = (A.spec && A.spec.height) || 1, hs = Gm.sc * ht;
      const side = sideOf(ob, P) || -camSide(ob), cs = camSide(ob), behind = side !== cs;
      const dl = ob.line[1][0] - ob.line[0][0], dy = ob.line[1][1] - ob.line[0][1], depthMode = Math.abs(dy) < 0.58 * Math.abs(dl);
      const kd = kdC(S, Gm.L[0], Gm.L[1]);
      const gap = (ob.w || 2) + (ob.see ? 7 : 9); // units from the face to the feet
      const spot = depthMode ? [Gm.L[0], Gm.L[1] + (behind ? -1 : 1) * gap * hs * kd] : [Gm.L[0] + Math.sign(P[0] - Gm.L[0] || 1) * gap * hs, Gm.L[1]];
      const steps = [], dist = unitsBetween(S, P, spot, ht);
      let ta = t;
      if (dist > 4) { const ad = W.go ?? clamp(dist / (USPD[W.gait || "shamble"] || 40), 0.3, 6); steps.push({ t, go: { to: spot, dur: +ad.toFixed(3), gait: W.gait || "shamble" } }); ta = t + ad; }
      const face = depthMode ? (A.face || 1) : Math.sign(Gm.L[0] - spot[0]) || 1;
      const view = depthMode ? (behind ? "front" : "back") : "side";
      const pose = view === "front" ? "z_front" : view === "back" ? "z_back" : "z_stand";
      steps.push({ t: ta, face, pose: POSE[pose] ? pose : "z_stand", blend: 0.3 });
      let until = W.until ?? (W.dur != null ? ta + W.dur : 1e9);
      // collapse: an engine-drawn fence goes down at t (its `fall` keys, toward the pressers' far side) — they stumble on over it
      const fobj = ob.obj && (ob.obj.type === "fence" || ob.obj.type === "barrier") ? ob.obj : null, ct = W.collapse ?? (fobj && Array.isArray(fobj.fall) && fobj.fall.length ? fobj.fall[0][0] : null);
      if (ct != null && fobj) {
        if (!fobj._clFall && !(Array.isArray(fobj.fall) && fobj.fall.length)) hidC(fobj, "_clFall", [[ct, 0], [ct + 0.7, 1]]);
        until = Math.min(until, ct);
        const fwd = depthMode ? [spot[0], spot[1] + (behind ? 1 : -1) * 44 * hs * kd] : [spot[0] + Math.sign(Gm.L[0] - spot[0] || 1) * 40 * hs, spot[1]];
        steps.push({ t: ct + 0.05, go: { to: fwd, dur: 0.75, gait: "shamble" } });
      }
      return { A, ob, Gm, t0: ta, t1: until, spot, face, depthMode, behind, view, hs, kd, steps, hA: Gm.hU / ht, seed: hash(A.key + ob.name) % 1000 };
    }
    // the press frame: hands on the face (mesh / bars: through them; a wall: over the top when it is low), the body leaning in, rocking
    function pressJ(A, st, t, J, P) {
      const env = sm((t - P.t0) / 0.5) * (P.t1 >= 1e8 ? 1 : sm((P.t1 - t) / 0.4));
      if (env <= 0 || !J || !J.sh) return J;
      const hs = (st.sNow || 1) * ((A.spec && A.spec.height) || 1), f = st.face || 1;
      const ph = t * (1.5 + (P.seed % 7) * 0.08) * 2 * Math.PI + P.seed, push = 0.5 + 0.5 * Math.sin(ph);
      const ob = P.ob, Gm = P.Gm, low = P.hA < 78;
      const pt = (i) => { // where each hand presses (stage px)
        const lat = (i ? 1 : -1) * (7 + (P.seed % 3));
        const latPx = P.depthMode ? mulC(Gm.dirL, lat * hs * (Gm.dirL[0] < 0 ? -1 : 1)) : [0, 0];
        if (low) return addC(addC(Gm.T, latPx), [0, (-2 + 3 * Math.sin(ph + i * 1.7)) * hs]);
        const v = clamp((60 + 6 * i) / Math.max(1, P.hA), 0.3, 0.92);
        return addC(addC(Gm.L, mulC(Gm.topD, v)), addC(latPx, [0, Math.sin(ph + i * 2.1) * 2 * hs]));
      };
      const rel = (p) => [((p[0] - st.x) / hs) * f, (p[1] - st.y) / hs];
      const o = { ...J, hip: J.hip.slice(), neck: J.neck.slice(), sh: J.sh.slice(), head: { ...J.head, c: J.head.c.slice() }, elbow: J.elbow.slice(), hand: J.hand.slice(), knee: J.knee.slice(), foot: J.foot.slice(), toe: J.toe.slice() };
      // the body leans into it with the push (side view: forward; front / back: a nod of the head and shoulders)
      const lean = (P.view === "side" ? 10 + 6 * push : 0) * env, dn = (P.view === "side" ? 0 : 2 + 2 * push) * env;
      if (lean) { const c = o.hip, r = lean * DC, R = (p) => { const x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r)]; }; o.neck = R(o.neck); o.sh = R(o.sh); o.head.c = R(o.head.c); }
      if (dn) { o.neck = [o.neck[0], o.neck[1] + dn]; o.sh = [o.sh[0], o.sh[1] + dn]; o.head.c = [o.head.c[0], o.head.c[1] + dn * 1.2]; }
      for (let i = 0; i < 2; i++) {
        const tg = rel(pt(i)), cur = o.hand[i], g = [cur[0] + (tg[0] - cur[0]) * env, cur[1] + (tg[1] - cur[1]) * env];
        const [e, h] = H.ik(o.sh, g, 15, 14, P.view === "side" ? "down" : i ? "right" : "left"); o.elbow[i] = e; o.hand[i] = h;
      }
      return o;
    }
    function addPressBits(S, P) {
      const ob = P.ob;
      if (ob.see === "bars" && OBJ.gap_arms && !ob.obj) {
        // the dead behind bars: their arms through the bars, the body drawn only in the gaps (gap_arms bars)
        const half = 40 * P.hs, a = addC(P.Gm.L, mulC(P.Gm.dirL, -half)), b = addC(P.Gm.L, mulC(P.Gm.dirL, half));
        if (!P.behind) return;
        const quad = [addC(a, P.Gm.topD), addC(b, P.Gm.topD), b, a].map((p) => [Math.round(p[0]), Math.round(p[1])]);
        const o2 = { type: "gap_arms", id: "__clga_" + P.A.key, shape: "bars", quad, bars: ob.bars || Math.max(4, Math.round((2 * half) / (9 * P.hs))), n: 2, at: P.t0 + 0.3, until: P.t1 < 1e8 ? P.t1 : undefined, actors: [P.A.key], s: P.hs / ((P.A.spec && P.A.spec.height) || 1), floor: P.spot[1] };
        o2._stage = S;
        try { const g = el("g", {}, null); S.objs.push({ o: o2, g, E: OBJ.gap_arms.make(g, o2, `${S.shot.id}clga${S.objs.length}`), sortable: true }); P.gap = o2; } catch (e) { /* the barricade pass missing */ }
        return;
      }
      if (ob.see === "mesh" || (ob.obj && ob.obj.type === "fence")) {
        const o2 = { type: "__cl_fingers", press: P }; o2._stage = S;
        const g = el("g", {}, null); S.objs.push({ o: o2, g, E: OBJ.__cl_fingers.make(g, o2), sortable: true });
      }
    }
    // the plate cut out along the obstacle's face (foot line → top edge): a body behind it is hidden below the top
    // the plate's own occluder (fg, not dropped by fgOff) that already covers the face's middle at about the line's depth
    function plateOccl(S, ob) {
      const mid = lerpC(lerpC(ob.line[0], ob.line[1], 0.5), lerpC(ob.top[0], ob.top[1], 0.5), 0.5), st = S.shot.stage || {}, off = new Set(st.fgOff || []);
      const polys = ((plateMeta(S.plate) || {}).fg || []).filter((f) => !off.has(f.id)).concat(st.fg || []);
      return polys.find((f) => f.poly && inPoly(f.poly, mid[0], mid[1]) && Math.abs((f.z ?? 0) - Math.max(ob.line[0][1], ob.line[1][1])) < 80) || null;
    }
    function cutOut(S, ob) {
      const z = Math.max(ob.line[0][1], ob.line[1][1]) + 0.25;
      const pad = 1.5, poly = [ob.top[0], ob.top[1], ob.line[1], ob.line[0]].map((p, i) => [p[0] + (i === 0 || i === 3 ? -pad : pad) * Math.sign(ob.line[1][0] - ob.line[0][0] || 1), p[1] + (i >= 2 ? 3 : -0.5)]);
      const id = `${S.shot.id.replace(/[^a-zA-Z0-9_-]/g, "")}clfg${ob.name.replace(/[^a-zA-Z0-9_-]/g, "")}`;
      const defs = el("defs", {}, S.svg), cp = el("clipPath", { id }, defs);
      el("polygon", { points: poly.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ") }, cp);
      const g = el("g", { "clip-path": `url(#${id})` }, null);
      const url = (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", S.plate);
      const img = el("image", { href: url, x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, g);
      const st = S.shot.stage || {};
      if (st.tint) S.fgTint.push(el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: st.tint.color || "#06142a", opacity: st.tint.alpha ?? 0.35 }, g));
      S.fg.push({ g, z, img, _cl: ob.name });
      return { z, own: true };
    }
    // the mesh / bars of a see-through painted obstacle, drawn over ONE figure only (masked to its drawing) while it is behind
    function addMesh(S, ob, A) {
      const list = S._clMesh || hidC(S, "_clMesh", []);
      if (list.some((m) => m.ob === ob && m.A === A)) return;
      const o2 = { type: "__cl_mesh", ob, actor: A.key }; o2._stage = S;
      const g = el("g", {}, null);
      const E = OBJ.__cl_mesh.make(g, o2, `${S.shot.id.replace(/[^a-zA-Z0-9_-]/g, "")}clm${list.length}`);
      S.objs.push({ o: o2, g, E, sortable: true }); list.push({ ob, A, o: o2 });
    }

    // ================================================================ joints (per frame)
    HOOKS.onJoints("climb", (A, st, t, depth, J) => {
      if (!A || !st || !J) return J;
      if (A._cl) for (const C of A._cl) if (t >= C.tA - 1e-6 && t <= C.t1 + 1e-6 && !C.helpOnly) return crossJ(A, st, t, depth, J, C);
      // standing on a top it climbed onto (the synthetic ground "ob:<name>"): drawn in front of that obstacle
      if (typeof st.ground === "string" && st.ground.startsWith("ob:") && CUR) { const ob = obsOf(CUR)[st.ground.slice(3)]; if (ob) st.z = zOfOb(ob) + 0.5; }
      if (A._clPress) for (const P of A._clPress) if (t >= P.t0 && t <= P.t1 + 0.4 && !st.down) J = pressJ(A, st, t, J, P);
      if (A._clGrab && !st.down) for (const C of A._clGrab) J = grabJ(A, st, t, depth, J, C);
      if (A._clPass) for (const W of A._clPass) J = passJ(A, st, t, J, W);
      return J;
    });
    function crossJ(A, st, t, depth, Jcore, C) {
      const face = C.mode === "side" ? (C.f || 1) : st.face || 1;
      const Fr = C.vert || !C.keys ? vertFrame(A, C, t, face) : frameC(A, C, t, face);
      let view = C.mode === "side" ? "side" : C.mode;
      let f = face;
      if (Fr.turn) { // lowering off an edge: turned to face the wall (side: the facing flips; front-on: the back to the camera)
        if (C.mode === "side") f = -face; else view = view === "front" ? "back" : view;
      }
      const hs = (st.sNow || C.hs / C.ht) * C.ht;
      const R = Fr.root;
      // the grab: the trailing foot held at the dead's hand, pulled down; the free foot kicks at its head
      let ft = Fr.ft;
      if (C.grab && t >= C.grab.t0 - 0.05 && t <= C.grab.t0 + C.grab.dur) {
        const Z = CUR && CUR.actors[C.grab.by];
        if (Z && depth < 2) {
          const zs = actorState(Z, t, CUR.plate, depth + 1), zJ = actorJoints(Z, zs, t, depth + 1), zh = (zs.sNow || 1) * ((Z.spec && Z.spec.height) || 1);
          const zHand = [zs.x + (zs.face || 1) * zJ.hand[1][0] * zh, zs.y + zJ.hand[1][1] * zh], zHead = [zs.x + (zs.face || 1) * zJ.head.c[0] * zh, zs.y + zJ.head.c[1] * zh];
          const g = sm((t - C.grab.t0 + 0.05) / 0.15);
          ft = ft.slice();
          ft[1] = lerpC(ft[1], [zHand[0], zHand[1] + 2 * hs], g);
          if (C.grab.kicks) { const k = C.grab.kicks.reduce((m, kt) => Math.max(m, Math.exp(-(((t - kt) / 0.09) ** 2))), 0); ft[0] = lerpC(ft[0], zHead, 0.85 * k * g); }
          else ft[0] = lerpC(ft[0], [ft[0][0], ft[0][1] - 6 * hs], g);
        }
      }
      // pulled back down: after the grab the body slides down the face and falls back flat
      let Hh = Fr.H, lean = Fr.lean;
      if (C.pulled && t > C.grab.t0) {
        const v = sm((t - C.grab.t0) / C.grab.dur), Gn = C.Pn;
        Hh = lerpC(Fr.H, [Gn[0], Gn[1] - 24 * hs], v); lean = Fr.lean + (-50 - Fr.lean) * v;
        ft = ft.map((p) => lerpC(p, [Gn[0], Gn[1]], v));
      }
      // a hand holding the top / the face / a rung never floats short of it: the body hangs from the hold (moved within reach)
      if (Fr.anch && (Fr.anch[0] || Fr.anch[1])) Hh = reachHip(view, Hh, lean, f, hs, Fr.hd, Fr.anch, C.kd);
      let J = buildJ(view, R, hs, f, Hh, lean, Fr.hd, ft, 0, C.kd, Fr.freeF);
      // into / out of the crossing: blended from the pose before it and into the landing pose (the held go pose)
      const tIn = 0.14, tOut = 0.2;
      if (t - C.tA < tIn) { const J0 = C._J0 || (C._J0 = jBefore(A, C, depth)); if (J0) J = blendJ(J0, J, sm((t - C.tA) / tIn)); }
      if (C.t1 - t < tOut && !C.pulled) J = blendJ(J, Jcore, sm(1 - (C.t1 - t) / tOut));
      st.x = R[0]; st.y = R[1]; st.face = f;
      // depth: in front of the obstacle until the body is over it, behind it after (a cut-out / the mesh then covers what is below the top)
      const zEdge = zOfOb(C.ob);
      // a climb up / down stays in front of what it climbs (on top of it after); a crossing goes behind it once over
      const front = C.kind === "climb" ? true : C.away ? !Fr.far : Fr.far;
      st.z = front ? Math.max(zEdge + 0.5, R[1]) : zEdge - 0.5;
      st._clBehind = !front; st._clOb = C.ob.name;
      if (!depth && Fr.ex && !(st.expr && /^(zombie|dead|terrified|scared|shout)$/.test(st.expr))) st.expr = Fr.ex;
      st.moving = null; st.cyc = null;
      return J;
    }
    function reachHip(view, Hh, lean, f, hs, hd, anch, kdR) {
      const side = view === "side", a = lean * DC, tl = side ? 30 : 30 * torsoK(view, lean, kdR);
      let out = Hh;
      for (let it = 0; it < 2; it++) {
        const sh = side ? [out[0] + f * Math.sin(a) * (tl - 3) * hs, out[1] - Math.cos(a) * (tl - 3) * hs] : [out[0], out[1] - (tl - 3) * hs];
        let mv = [0, 0], n = 0;
        for (let j = 0; j < 2; j++) {
          if (!anch[j] || !hd[j]) continue;
          const d = subC(hd[j], sh), L = lenC(d) / hs, R = 28.2;
          if (L > R) { const k = (anch[j] * (L - R) * hs) / (lenC(d) || 1); mv = addC(mv, mulC(d, k)); n++; }
        }
        if (!n) break;
        out = addC(out, mulC(mv, 1 / n));
      }
      return out;
    }
    function zOfOb(ob) {
      const oc = CUR && CUR._clOccl && CUR._clOccl[ob.name];
      return ob.obj ? (ob.obj._z ?? ob.obj.z ?? Math.max(ob.line[0][1], ob.line[1][1])) : oc ? oc.z : Math.max(ob.line[0][1], ob.line[1][1]);
    }
    function jBefore(A, C, depth) {
      try { const tb = C.tA - 0.05, sb = actorState(A, tb, CUR.plate, (depth || 0) + 1); return actorJoints(A, sb, tb, (depth || 0) + 1); } catch (e) { return null; }
    }
    // the dead holding an ankle: its arm up to the climber's foot
    function grabJ(Z, st, t, depth, J, C) {
      if (t < C.grab.t0 - 0.35 || t > C.grab.t0 + C.grab.dur || depth > 1 || !J.sh) return J;
      const A = C.A; if (!A || !CUR) return J;
      const as = actorState(A, t, CUR.plate, depth + 1), aJ = actorJoints(A, as, t, depth + 1), ah = (as.sNow || 1) * ((A.spec && A.spec.height) || 1);
      const foot = [as.x + (as.face || 1) * aJ.foot[1][0] * ah, as.y + aJ.foot[1][1] * ah];
      const zh = (st.sNow || 1) * ((Z.spec && Z.spec.height) || 1), f = st.face || 1, tg = [((foot[0] - st.x) / zh) * f, (foot[1] - st.y) / zh];
      const g = sm((t - C.grab.t0 + 0.35) / 0.3);
      const o = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() };
      for (const i of [1, 0]) { const cur = o.hand[i], p = [cur[0] + (tg[0] - cur[0]) * g, cur[1] + (tg[1] + (i ? 0 : 3) - cur[1]) * g]; const [e, h] = H.ik(o.sh, p, 15, 14, "down"); o.elbow[i] = e; o.hand[i] = h; }
      return o;
    }
    // passing a weapon / bag over the top: the hand carries it up to the top edge (the other side's hand comes up to take it)
    function passJ(A, st, t, J, W) {
      if (t < W.t0 || t > W.t1 || !J.sh) return J;
      const hs = (st.sNow || 1) * ((A.spec && A.spec.height) || 1), f = st.face || 1, tg = [((W.at[0] - st.x) / hs) * f, (W.at[1] - st.y) / hs - 4];
      const g = Math.min(sm((t - W.t0) / 0.35), sm((W.t1 - t) / 0.3));
      const o = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() }, i = W.hand ?? 1, cur = o.hand[i], p = [cur[0] + (tg[0] - cur[0]) * g, cur[1] + (tg[1] - cur[1]) * g];
      const [e, h] = H.ik(o.sh, p, 15, 14, "back"); o.elbow[i] = e; o.hand[i] = h;
      return o;
    }

    // ================================================================ objects
    // mesh / bars over one figure behind a painted see-through obstacle (masked to the figure's own drawing)
    OBJ.__cl_mesh = {
      make: (g, o, id) => {
        const E = { g, id }, defs = el("defs", {}, g), ob = o.ob;
        E.fid = id + "w"; const flt = el("filter", { id: E.fid, x: "-0.2", y: "-0.2", width: "1.4", height: "1.4" }, defs);
        el("feColorMatrix", { type: "matrix", values: "0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0" }, flt);
        E.mid = id + "m"; E.mask = el("mask", { id: E.mid, maskUnits: "userSpaceOnUse", x: -2000, y: -2000, width: 6000, height: 6000 }, defs);
        E.use = el("use", { filter: `url(#${E.fid})` }, E.mask);
        E.G = el("g", { mask: `url(#${E.mid})`, opacity: 0 }, g);
        const col = ob.color || (ob.see === "bars" ? "#2b2f33" : "#7c858b");
        E.p = el("path", { fill: "none", stroke: col, "stroke-linecap": "round" }, E.G);
        E.d = meshPath(ob, o._stage);
        E.p.setAttribute("d", E.d.d); E.p.setAttribute("stroke-width", f2(E.d.w));
        return E;
      },
      draw: (E, o, t, on, S) => {
        const A = S.actors[o.actor];
        if (!A || !A.F || !A.cur || A.cur.hidden) { E.G.setAttribute("opacity", 0); return; }
        if (!A.F.g.getAttribute("id")) A.F.g.setAttribute("id", `${E.id}f`);
        E.use.setAttribute("href", "#" + A.F.g.getAttribute("id"));
        const behind = A.cur._clOb === o.ob.name ? !!A.cur._clBehind : pressBehind(S, A, o.ob, t);
        E.G.setAttribute("opacity", on && behind ? 1 : 0);
        o._z = (A.cur.z ?? A.cur.y) + 0.01;
      },
    };
    function pressBehind(S, A, ob, t) { for (const P of S._clPress || []) if (P.A === A && P.ob === ob && t >= P.t0 - 2) return P.behind; const p = A.cur ? [A.cur.x, A.cur.y] : [A.x, A.y]; return sideOf(ob, p) !== camSide(ob); }
    // the obstacle's mesh (chain-link diagonals) or bars over the face quad (stage px)
    function meshPath(ob, S) {
      const [A0, B0] = ob.line, [C0, D0] = ob.top, sc = scaleAt(S.plate, (A0[1] + B0[1]) / 2, (A0[0] + B0[0]) / 2);
      const Q = (u, v) => lerpC(lerpC(A0, B0, u), lerpC(C0, D0, u), v); // u along, v up (0 foot → 1 top)
      const len = lenC(subC(B0, A0)), hpx = lenC(subC(lerpC(C0, D0, 0.5), lerpC(A0, B0, 0.5))) || 1;
      let d = "";
      if (ob.see === "bars") {
        const n = ob.bars || Math.max(4, Math.round(len / (9 * sc)));
        for (let i = 0; i <= n; i++) { const u = i / n; d += `M${Q(u, 0).map((v) => v.toFixed(1)).join(",")} L${Q(u, 1).map((v) => v.toFixed(1)).join(",")} `; }
        d += `M${Q(0, 0.97).map((v) => v.toFixed(1)).join(",")} L${Q(1, 0.97).map((v) => v.toFixed(1)).join(",")} M${Q(0, 0.08).map((v) => v.toFixed(1)).join(",")} L${Q(1, 0.08).map((v) => v.toFixed(1)).join(",")} `;
        return { d, w: Math.max(1.2, 2.4 * sc) };
      }
      const cell = (ob.cell || 7) * sc, nu = Math.max(2, Math.round(len / cell)), nv = Math.max(2, Math.round(hpx / cell));
      for (let i = -nv; i <= nu; i++) {
        // diagonals: (u, v) from (i/nu, 0) rising by one cell per cell
        const pts1 = [], pts2 = [];
        for (const v of [0, 1]) { pts1.push(Q((i + v * nv) / nu, v)); pts2.push(Q((i + nv - v * nv) / nu, v)); }
        d += clipSeg(pts1, Q, i / nu, (i + nv) / nu) + clipSeg(pts2, Q, (i + nv) / nu, i / nu);
      }
      return { d, w: Math.max(0.6, 0.7 * sc) };
    }
    function clipSeg(_p, Q, u0, u1) { // a straight run from (u0, 0) to (u1, 1), clipped to 0 ≤ u ≤ 1
      let a = 0, b = 1; const du = u1 - u0;
      if (Math.abs(du) > 1e-9) { const va = (0 - u0) / du, vb = (1 - u0) / du; a = Math.max(a, Math.min(va, vb)); b = Math.min(b, Math.max(va, vb)); } else if (u0 < 0 || u0 > 1) return "";
      if (b <= a) return "";
      const p = Q(u0 + du * a, a), q = Q(u0 + du * b, b);
      return `M${p[0].toFixed(1)},${p[1].toFixed(1)} L${q[0].toFixed(1)},${q[1].toFixed(1)} `;
    }
    // grey-green fingers hooked through the mesh where a dead one's hands press (in front of the mesh)
    OBJ.__cl_fingers = {
      make: (g) => { const E = { g, G: el("g", { opacity: 0 }, g) }; E.p = el("path", { fill: "none", stroke: "#8fa08a", "stroke-linecap": "round" }, E.G); E.k = el("path", { fill: "none", stroke: "#141414", "stroke-linecap": "round" }, E.G); E.G.insertBefore(E.k, E.p); return E; },
      draw: (E, o, t, on, S) => {
        const P = o.press, A = P.A;
        const live = on && A.cur && !A.cur.hidden && !A.cur.down && t >= P.t0 + 0.35 && t <= P.t1 && A.handPx && P.behind;
        if (!live) { E.G.setAttribute("opacity", 0); return; }
        const hs = A.hsNow || P.hs; let d = "";
        for (const hp of A.handPx) for (let k = -1; k <= 1; k++) { const x = hp[0] + k * 1.1 * hs, y = hp[1] - 0.6 * hs; d += `M${(x).toFixed(1)},${(y).toFixed(1)} q${(0.4 * hs).toFixed(1)},${(-1.1 * hs).toFixed(1)} ${(1.0 * hs).toFixed(1)},${(-0.4 * hs).toFixed(1)} `; }
        E.p.setAttribute("d", d); E.k.setAttribute("d", d);
        E.p.setAttribute("stroke-width", f2(Math.max(0.8, 0.9 * hs))); E.k.setAttribute("stroke-width", f2(Math.max(1.4, 1.5 * hs)));
        E.G.setAttribute("opacity", 1);
        const ob = P.ob, oc = S._clOccl && S._clOccl[ob.name]; o._z = (ob.obj ? (ob.obj._z ?? Math.max(ob.line[0][1], ob.line[1][1])) : oc ? oc.z : Math.max(ob.line[0][1], ob.line[1][1])) + 0.3;
      },
    };
    // ---- THE RESPONSE (reusable: CLIMB.response / CLIMB.fenceState / CLIMB.carryOut): pressure (0..1 over time) → bulge → give → fall.
    // Any pass that pushes on an obstacle calls it with its own pressure instead of copying it (the crowd-push pass drives pushables with it).
    //   response({ pressure: (t) => 0..1 | [[t, v]] | v, dir?: ±1 (1 = falls toward the camera), give?: 0.85 (the pressure it gives way
    //     at; > 1 = never), giveDur?: 0.8 (s held at / over `give`), fallDur?: 0.7, maxLean?: 0.13 (fence `lean` units: 1 = 55°, 0.13 ≈ 7°),
    //     fall?: [[t, v]] (written fall keys win), t0?: 0, t1?: 30 (the span searched for the give), seed? })
    //   → stateAt(t) = { pressure, lean (0..maxLean, juddering), dir, fallT (null = never), fall (0..1), fallen (fall ≥ 0.98),
    //     rest: "flat" | null, fallKeys: [[fallT, 0], [fallT + fallDur, 1]] | the written keys }
    function keyOrFn(v, t) { return typeof v === "function" ? v(t) : Array.isArray(v) ? keyAt(v, t, 0) : typeof v === "number" ? v : 0; }
    function responseC(cfg) {
      const give = cfg.give ?? 0.85, gd = cfg.giveDur ?? 0.8, fd = cfg.fallDur ?? 0.7, mx = cfg.maxLean ?? 0.13, seed = cfg.seed || 0;
      let fallKeys = Array.isArray(cfg.fall) && cfg.fall.length ? cfg.fall : null;
      if (!fallKeys && give <= 1) { // the first moment the pressure has stayed at / over `give` for giveDur (30 fps scan, deterministic)
        let run = 0;
        for (let t = cfg.t0 ?? 0; t <= (cfg.t1 ?? 30); t += 1 / 30) { if (keyOrFn(cfg.pressure, t) >= give) { run += 1 / 30; if (run >= gd) { const ft = +t.toFixed(3); fallKeys = [[ft, 0], [ft + fd, 1]]; break; } } else run = 0; }
      }
      const fallT = fallKeys ? fallKeys[0][0] : null;
      return (t) => {
        const p = clamp(keyOrFn(cfg.pressure, t), 0, 1.5), fall = fallKeys ? clamp(keyAt(fallKeys, t, 0), 0, 1) : 0;
        const lean = p > 0 ? Math.min(mx, mx * p) * (1 + 0.15 * Math.sin(t * 9.1 + seed)) : 0;
        return { pressure: p, lean, dir: cfg.dir ?? 1, fallT, fall, fallen: fall >= 0.98, rest: fall >= 0.98 ? "flat" : null, fallKeys };
      };
    }
    // the pressure on an engine-drawn fence / barrier: its written `pressure` keys (any pass may write them) + the dead pressing on it
    // (each ≈ 0.2, eased in / out); `give` / `giveDur` / `fallDur` on the object (with only pressers it never gives by itself: `give` 2 —
    // a press `collapse` time or the object's own `fall` keys bring it down)
    function fenceResponse(o) {
      if (o._clResp) return o._clResp;
      const ps = (o._clOn || []).filter((r) => r.P).map((r) => r.P);
      const pr = (t) => { let v = keyOrFn(o.pressure, t); for (const P of ps) v += 0.2 * sm((t - P.t0) / 0.6) * (P.t1 >= 1e8 ? 1 : sm((P.t1 - t) / 0.5)); return v; };
      const dirW = ps.reduce((a, P) => a + (P.behind ? 1 : -1), 0);
      const fall = Array.isArray(o.fall) && o.fall.length ? o.fall : o._clFall || null;
      return hidC(o, "_clResp", responseC({ pressure: pr, dir: o.dir ?? (dirW >= 0 ? 1 : -1), give: o.give ?? (o.pressure != null ? 0.85 : 2), giveDur: o.giveDur, fallDur: o.fallDur, fall, seed: hash(String(o.id || "")) % 100 }));
    }
    // engine-drawn fences / barriers: the response above + a sway while climbed — drawn from a copy with the lean / fall added (the
    // object's own data stays as written); fences with no climbers, pressers or `pressure` keys draw exactly as before
    for (const ty of ["fence", "barrier"]) {
      const O0 = OBJ[ty]; if (!O0) continue;
      OBJ[ty] = { ...O0, draw: (E, o, t, on, S) => {
        if ((!o._clOn || !o._clOn.length) && o.pressure == null) return O0.draw(E, o, t, on, S);
        const R = fenceResponse(o)(t);
        hidC(o, "_clState", R);
        if (R.fall > 0 && !(Array.isArray(o.fall) && o.fall.length)) { const o3 = Object.create(o); o3.fall = R.fallKeys; o3.dir = R.dir; O0.draw(E, o3, t, on, S); o._z = o3._z; return; }
        let lean = R.lean, dirW = 0;
        for (const r of o._clOn || []) {
          if (!r.C) continue;
          const C = r.C, u = (t - C.tA) / C.dur; if (u <= 0.05 || u >= 0.98) continue;
          const k = Math.sin(Math.PI * clamp((u - 0.05) / 0.85, 0, 1)); lean += Math.abs(0.03 * k * Math.sin(t * 2 * Math.PI * 6.5 + C.tA * 3) + 0.018 * k); dirW += C.mode === "front" ? 1 : -1;
        }
        if (!lean) return O0.draw(E, o, t, on, S);
        const base = typeof o.lean === "number" ? o.lean : Array.isArray(o.lean) ? keyAt(o.lean, t, 0) : 0;
        const o2 = Object.create(o); o2.lean = clamp(base + lean, 0, 1); if (o.dir === undefined) o2.dir = R.pressure > 0 ? R.dir : dirW >= 0 ? 1 : -1;
        if (ty === "barrier") { const pv = Array.isArray(o.push) ? keyAt(o.push, t, 0) : typeof o.push === "number" ? o.push : 0; o2.push = clamp(pv + lean * 6, 0, 1); }
        O0.draw(E, o2, t, on, S); o._z = o2._z;
      } };
    }
    // the state an engine-drawn fence leaves at the end of a shot, as keys for the same fence in the next shot on that plate
    // (carry: fallen = `fall: [[0, 1]]`, still bulging = `lean: v`)
    function carryOutC(o, tEnd) { const R = fenceResponse(o)(tEnd); return R.fall >= 0.98 ? { fall: [[0, 1]], dir: R.dir } : R.lean > 0.005 ? { lean: +R.lean.toFixed(3), dir: R.dir } : {}; }

    // ================================================================ foley events (pipeline/h2/foley.mjs, FOLEY_V 12) + checks
    function eventsC(S) {
      const ev = [];
      for (const C of S._clPlans || []) {
        const A = C.A, ob = C.ob;
        if (C.helpOnly) { for (const e of C.ev) ev.push({ T: e.t, g: e.g, why: e.why, key: `${A.key}cl${e.t.toFixed(2)}`, actor: A.key, vol: 0.7 }); continue; }
        if (C.keys) {
          for (const k of C.keys) for (const e of k.ev || []) {
            const T0 = tOfU(C, k.u); if (C.pulled && T0 > C.grab.t0) continue;
            const g = e[0] === "hand" ? sndOf(ob, "grab") : e[0] === "foot" ? sndOf(ob, "foot") : e[0] === "top" ? (ob.see === "mesh" ? "climb-fence" : ob.see ? "climb-metal" : "climb-wall") : e[0] === "grunt" || e[0] === "boost" ? "boost-grunt" : e[0] === "land" ? "land-feet" : e[0] === "jump" ? "land-feet" : e[0] === "scrape" ? "climb-wall" : null;
            if (!g) continue;
            ev.push({ T: T0, g, why: `${A.key} ${e[0] === "hand" ? "grabs the top of" : e[0] === "foot" ? "gets a foot on" : e[0] === "top" ? "goes over" : e[0] === "land" ? "lands beyond" : e[0] === "jump" ? "jumps for" : "heaves at"} ${ob.name}`, key: `${A.key}cl${e[0]}${T0.toFixed(2)}`, actor: A.key, vol: e[0] === "grunt" ? 0.55 : e[0] === "land" ? (e[1] ? 1 : 0.8) : 0.7 });
          }
        } else { // vertical: a grip sound per hand move
          const n = Math.max(2, Math.round(C.dur / 0.5));
          for (let i = 0; i < n; i++) { const T0 = C.tA + (i + 0.5) * (C.dur * 0.88) / n; ev.push({ T: T0, g: C.how === "ladder" ? "climb-metal" : C.how === "rope" ? "climb-rope" : C.how === "pipe" ? "climb-metal" : "climb-wall", why: `${A.key} climbs the ${C.how}`, key: `${A.key}clv${i}${T0.toFixed(2)}`, actor: A.key, vol: 0.55 }); }
        }
        if (C.pulled) ev.push({ T: C.t1, g: "fall-concrete", why: `${A.key} is pulled down off ${ob.name}`, key: `${A.key}clpd`, actor: A.key, vol: 0.9 });
        for (const e of C.ev) ev.push({ T: e.t, g: e.g, why: e.why, key: `${A.key}cle${e.t.toFixed(2)}`, actor: A.key, vol: 0.75 });
        // a chain-link fence rattles all through a climb
        if (ob.see === "mesh" && C.keys && C.how !== "step" && C.how !== "under") ev.push({ T: C.tA + 0.2 * C.dur, g: "fence-rattle", why: `${ob.name} rattles under ${A.key}`, key: `${A.key}clr${C.tA.toFixed(2)}`, x: C.Gm.L[0], vol: 0.6 });
      }
      for (const P of S._clPress || []) {
        const ob = P.ob;
        if (ob.see === "mesh" || (ob.obj && ob.obj.type === "fence")) ev.push({ T: P.t0 + 0.1, g: "fence-hit", why: `the dead hit ${ob.name}`, key: `${P.A.key}clph`, x: P.Gm.L[0], vol: 0.8 });
        else if (ob.see) ev.push({ T: P.t0 + 0.1, g: "grate-clang", why: `the dead hit the bars of ${ob.name}`, key: `${P.A.key}clph`, x: P.Gm.L[0], vol: 0.7 });
      }
      // engine-drawn fences: one strain bed while pressed, the crash when it falls
      for (const ob of S.objs || []) {
        const o = ob.o; if (!o || o.type !== "fence" || (!o._clOn && o.pressure == null)) continue;
        const ps = o._clOn.filter((r) => r.P).map((r) => r.P); if (ps.length) { const a = Math.min(...ps.map((p) => p.t0)); ev.push({ T: a + 0.4, g: "fence-strain", why: `${o.id} strains under the dead`, key: `${o.id}clst`, x: (o.from[0] + o.to[0]) / 2, vol: 0.7 }); }
        const fk = Array.isArray(o.fall) && o.fall.length ? o.fall : fenceResponse(o)(1e3).fallKeys;
        if (fk) ev.push({ T: fk[fk.length - 1][0], g: "fence-collapse", why: `${o.id} goes down`, key: `${o.id}clfc`, x: (o.from[0] + o.to[0]) / 2, vol: 1 });
      }
      // one cue per actor and sound within 0.22 s (two hands landing together = one grab)
      const last = {}, out = [];
      for (const e of ev.filter((x) => Number.isFinite(x.T)).sort((a, b) => a.T - b.T)) { const k = (e.actor || e.x || "") + "|" + e.g; if (last[k] != null && e.T - last[k] < 0.22) continue; last[k] = e.T; out.push(e); }
      return out;
    }
    // checks for cross-check.mjs: hands that should be on the top edge and are not (IK out of reach)
    function checkC(S) {
      const out = [];
      for (const C of S._clPlans || []) {
        if (!C.keys || C.helpOnly) continue;
        for (const k of C.keys) {
          if (!k.hd.some((s) => s && s[0] === "T")) continue;
          const t = tOfU(C, k.u);
          if (C.pulled && t > C.grab.t0) continue;
          if (t - C.tA < 0.15 || C.t1 - t < 0.22) continue;
          const A = C.A, st = actorState(A, t, S.plate, 0), J = actorJoints(A, st, t, 0), hs = (st.sNow || 1) * ((A.spec && A.spec.height) || 1);
          k.hd.forEach((s, i) => {
            if (!s || s[0] !== "T") return;
            const want = specPx(C, s, null, st.face || 1), got = [st.x + (st.face || 1) * J.hand[i][0] * hs, st.y + J.hand[i][1] * hs];
            const d = Math.hypot(want[0] - got[0], want[1] - got[1]) / hs;
            if (d > 2.5) out.push({ code: "HANDS", actor: A.key, t: +t.toFixed(2), msg: `${A.key}: hand ${i} ${d.toFixed(1)} units off the top of ${C.ob.name} at ${t.toFixed(2)} s (${C.how}, out of reach: lower the take-off / another how)` });
          });
        }
      }
      return out;
    }
    // an obstacle still stands at t (an engine-drawn fence that has gone down — its `fall` keys or a press `collapse` — no longer blocks)
    const standsC = (ob, t) => { const o = ob.obj; if (!o || (o.type !== "fence" && o.type !== "barrier")) return true; if ((o._clOn && o._clOn.length) || o.pressure != null) return fenceResponse(o)(t).fall <= 0.15; const k = Array.isArray(o.fall) && o.fall.length ? o.fall : null; return !(k && keyAt(k, t, 0) > 0.15); };
    CLIMB = { events: eventsC, check: checkC, obstacles: obsOf, geom: geomC, stands: standsC, response: responseC, fenceState: (o, t) => fenceResponse(o)(t), carryOut: carryOutC, KIND: KIND_C, pickHow, levelC };
    window.H2Stage && (window.H2Stage.CLIMB = CLIMB);
  }
