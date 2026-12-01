  // ================================================================ H2-E041 ENGINE PASS A · 1. MEAL CARTS (2026-12-01, no motion level)
  // Guide: pipeline/h2/guide/aircraft.md "H2-E041 items — the cabin (engine pass A)". Additive: new furniture kinds, new keys on them, new
  // steps / objects; a shot that names none of them draws exactly as before. (File name: sorts after 99zi so it sees E37A / B46 / CLIMB.)
  //  FURNITURE KINDS (the motion-46 box model, H2Stage.B46.FUR — every furniture key works on them: yaw / lay / tilt / stack / moves[].by
  //  push or `drag` / skid / shake / topple (steel clang) / assault `pieces` / crowd push `pushable` / `obstacle: true` = climbed over):
  //   meal_cart      the steel galley cart, 0.8 × 0.3 × 1.03 m: brushed-steel body with ribs, three drawer fronts + a latch on each END,
  //                  a rimmed top, four casters, a RED brake pedal + a green release pedal at the foot of each end
  //   meal_cart_half the half-length cart (0.4 m)
  //   overhead_bin   an overhead bin torn off its rail (1.1 × 0.42 × 0.36 m, pale shell, the lid's latch, two torn brackets)
  //  CART KEYS (on a furniture of a meal_cart kind)
  //   brake?: true | false | [[t, 0 | 1]]   the brake (default ON: a parked cart is braked; OFF by itself while a `moves` entry runs).
  //     Shown on the pedals (red down / green up) — and it HOLDS: an `assault` hit skids a braked cart about a third (a squeal), a free
  //     cart three times as far (a rattle).
  //  STEPS
  //   { t, brake_cart: { obj, on? (true), stop? (true), walk? (true), after? ("stand") } } — the heel stamps the pedal at t (a clack, a
  //     small flash at the pedal). `stop`: a cart rolling loose (a `moves` entry without `by`, give it `ease: "none"`) stops dead there.
  //   { t, roll_cart: { obj, to: [x, y], dur?, drag?, with? ("<second pusher>"), brake? (true), after? } } — he lets the brake off, rolls
  //     the cart to `to` (the furniture kit's push / drag) and stamps the brake back on: the GATE cart of a cart wall.
  //   { t, pinned: { between: ["<cart>", "<cart>"], free: t, by? ("<helper>"), out? ([x, y]) } } — on the victim: squeezed upright
  //     between two carts, struggling, until they are dragged apart (write the carts' `moves`); at `free` the helper hauls her out.
  //  OBJECTS
  //   cart_chain { cart, to: [x, y] (the seat leg at the floor), at?, by? (kneels and wraps it), slack? (px, 8), lock? (true), color? }
  //     — a chain from the cart's frame to a seat leg: sagging, taut when the cart is shoved; it caps the cart's assault skid at `slack`.
  //   cargo_net { quad: [tl, tr, br, bl], at? (unrolled from the top from then), dur? (0.9), mesh? (px 30), sag? (0.05), color?, hooks? (4 a
  //     side), hits?: [t…] (shoved from behind: a bulge pulse), bulge?: px | [[t, px]], push? ([dx, dy] screen dir, [-1, 0]), floor? }
  //     — webbing lashed across a barricade (the Day 21 wall).
  //  H2Stage.E041A.events → cart-brake-clack, cart-brake-squeal, cart-roll, cart-rattle, chain-rattle, net-strain.
  {
    const X = E37A, { f1, f2, f3, kv, shade, sm } = X;
    for (const k of ["cart_chain", "cargo_net"]) X.guard(k);
    const B46c = window.H2Stage && window.H2Stage.B46, FURc = B46c && B46c.FUR;
    const U = 100 / 1.8; // figure units per metre (the furniture kit's scale)
    const hidC = X.hid;
    const E41 = (window.H2Stage.__E41A = window.H2Stage.__E41A || { fns: [] }); // the pass's event collectors (the export module reads it)
    const ev41 = (S) => (S._e41ev || hidC(S, "_e41ev", []));
    const warn41 = (S, m) => { (S._b46warn || hidC(S, "_b46warn", [])).push("E041 carts: " + m); };
    const isCart = (o) => !!(o && o.type === "furniture" && FURc && FURc[o.kind] && FURc[o.kind].cart41);
    // ---------------------------------------------------------------- the kinds
    if (FURc && !FURc.meal_cart) {
      const cart = (L) => {
        const D = 0.3 * U, H = 1.03 * U, hx = L / 2, hz = D / 2, parts = [];
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) { // casters: a fat wheel under a fork
          parts.push({ c: [sx * (hx - 4.6), 0, sz * (hz - 2.4)], s: [4.8, 4.8, 2], col: "#1e2125", nb: 1 });
          parts.push({ c: [sx * (hx - 4.6), 3.4, sz * (hz - 2.4)], s: [2.2, 1.8, 3], col: "#565d65", nb: 1 });
        }
        parts.push({ c: [0, 5, 0], s: [L + 0.8, 2.6, D + 0.6], col: "#33415f" }); // the bumper round the foot (navy rubber)
        parts.push({ c: [0, 7.6, 0], s: [L, H - 7.6 - 4.8, D], col: "body" }); // the body
        parts.push({ c: [0, H - 4.8, 0], s: [L + 1, 1.8, D + 0.8], col: "top" }); // the top
        for (const sz of [-1, 1]) parts.push({ c: [0, H - 3, sz * (hz - 0.5)], s: [L - 1, 2.6, 1], col: "top", nb: 1 }); // the top's rim rails
        for (const sx of [-1, 1]) { // a push bar across each end, on two stubs
          parts.push({ c: [sx * (hx + 2.2), H - 3.2, 0], s: [1.5, 1.7, D - 1], col: "#30353b", nb: 1 });
          for (const sz of [-1, 1]) parts.push({ c: [sx * (hx + 0.9), H - 3.2, sz * (hz - 1.2)], s: [3, 1.5, 1.3], col: "#30353b", nb: 1 });
        }
        const ped = [];
        for (const sx of [-1, 1]) { // the pedals at the foot of each end: red = brake, green = release
          const r = { c: [sx * (hx + 3.4), 1, -3.3], s: [6, 2, 5.8], col: "#dc2f27", nb: 1 }, g = { c: [sx * (hx + 3), 2.8, 3.5], s: [5.2, 1.7, 4.4], col: "#3d9950", nb: 1 };
          parts.push(r, g); ped.push([r, g]);
        }
        return { W: L, D, H, body: "#aab4be", top: "#d3d8dc", dark: "#5d6670", metal: true, parts, cart41: true, ped, y0: 7.6, y1: H - 4.8 };
      };
      FURc.meal_cart = cart(0.8 * U);
      FURc.meal_cart_half = cart(0.42 * U);
      FURc.overhead_bin = { W: 1.1 * U, D: 0.42 * U, H: 0.36 * U, body: "#dfe2e3", top: "#eceeef", dark: "#6c747c", metal: true, parts: [
        { c: [0, 0, 0], s: [1.1 * U, 0.36 * U, 0.42 * U], col: "body" },
        { c: [0, 1.6, -0.21 * U - 0.2], s: [1.1 * U - 5, 0.36 * U - 5.4, 0.5], col: "top", nb: 1 }, // the lid
        { c: [0, 2.6, -0.21 * U - 0.6], s: [6, 2, 0.5], col: "#3a3f45", nb: 1 }, // its latch
        { c: [-22, 0.36 * U, 5], s: [3.4, 2.6, 3], col: "dark", nb: 1 }, { c: [22, 0.36 * U, 5], s: [3.4, 2.6, 3], col: "dark", nb: 1 }] }; // the torn brackets
    }
    // ---------------------------------------------------------------- the brake
    const brakeKeys = (o) => {
      if (o._bk41) return o._bk41;
      const K = [];
      if (Array.isArray(o.brake)) for (const k of o.brake) K.push([k[0], k[1] ? 1 : 0]); else K.push([-1e9, o.brake === false ? 0 : 1]);
      for (const k of o._br41 || []) K.push(k);
      K.sort((a, b) => a[0] - b[0]); return hidC(o, "_bk41", K);
    };
    const moving = (o, t) => (o.moves || []).some((m) => t >= m.at && t < m.at + (m.dur ?? 1.5));
    const brakeAt = (o, t) => { let v = 1; const K = brakeKeys(o); if (K.length && t < K[0][0]) v = K[0][1]; for (const k of K) if (t >= k[0]) v = k[1]; return v && !moving(o, t) ? 1 : 0; };
    const cartEnd = (S, o, t, toward) => { // the cart's two ends on the floor (screen) + the one nearer `toward`
      const Gm = B46c.geom(S, o, t), hw = Gm.K.W / 2, a = B46c.pj(S, Gm.W3([-hw, 0, 0])), b = B46c.pj(S, Gm.W3([hw, 0, 0]));
      const near = !toward || Math.hypot(a[0] - toward[0], a[1] - toward[1]) <= Math.hypot(b[0] - toward[0], b[1] - toward[1]) ? -1 : 1;
      return { Gm, a, b, sx: near, p: near < 0 ? a : b, pedal: B46c.pj(S, Gm.W3([near * (hw + 3.4), 2, -3.3])) };
    };
    // the fine detail of a cart, drawn over its box in thin lines on the faces that look at the camera: each long side = an inset panel,
    // a navy bumper strip, vent slots, a white card holder, a latch; each end = the door, three drawer fronts with pulls, a red latch
    function cartDetail(S, o, Gm, K, s, cmds) {
      const hx = K.W / 2, hz = K.D / 2, y0 = K.y0, y1 = K.y1, e = 0.06, body = o.color || K.body;
      const FACES = [
        { end: 0, n: [0, 0, -1], P: (u, v) => [lerp(-hx, hx, u), lerp(y1, y0, v), -hz - e] },
        { end: 0, n: [0, 0, 1], P: (u, v) => [lerp(hx, -hx, u), lerp(y1, y0, v), hz + e] },
        { end: 1, n: [-1, 0, 0], P: (u, v) => [-hx - e, lerp(y1, y0, v), lerp(hz, -hz, u)] },
        { end: 1, n: [1, 0, 0], P: (u, v) => [hx + e, lerp(y1, y0, v), lerp(-hz, hz, u)] },
      ];
      const O3 = Gm.W3([0, 0, 0]), sw = clamp(0.5 * s, 0.7, 1.9);
      for (const Fc of FACES) {
        const c3 = Gm.W3(Fc.P(0.5, 0.5)), n3 = X.vsub(Gm.W3(Fc.n), O3);
        if (X.vdot(n3, c3) >= -1e-6) continue; // looks away
        const Q = (u, v) => B46c.pj(S, Gm.W3(Fc.P(u, v))), pt = (u, v) => { const q = Q(u, v); return f1(q[0]) + "," + f1(q[1]); };
        const rect = (u0, v0, u1, v1) => `M${pt(u0, v0)} L${pt(u1, v0)} L${pt(u1, v1)} L${pt(u0, v1)} Z`, line = (u0, v0, u1, v1) => `M${pt(u0, v0)} L${pt(u1, v1)} `;
        if (!Fc.end) {
          const half = K.W < 30, c0 = half ? 0.14 : 0.11, c1 = half ? 0.5 : 0.33;
          cmds.push({ d: rect(0.05, 0.06, 0.95, 0.94), fill: shade(body, 0.1), sw, z: 9 });
          cmds.push({ d: rect(0.05, 0.06, 0.95, 0.2), fill: shade(body, 0.24), stroke: null, z: 8.9 }); // the light catching the top of the panel
          cmds.push({ d: rect(0, 0.5, 1, 0.56), fill: "#33415f", sw: sw * 0.9, z: 8 }); // the bumper strip
          let v = ""; const nv = half ? 3 : 6; for (let k = 0; k < nv; k++) v += line(0.5 - (nv - 1) * 0.03 + k * 0.06, 0.8, 0.5 - (nv - 1) * 0.03 + k * 0.06, 0.88);
          cmds.push({ d: v, fill: "none", stroke: shade(body, -0.5), sw: sw * 1.1, z: 7 }); // vent slots
          cmds.push({ d: rect(c0, 0.26, c1, 0.41), fill: "#f1f2f0", sw: sw * 0.8, z: 7 }); // the card holder
          cmds.push({ d: line(c0 + 0.03, 0.31, c1 - 0.03, 0.31) + line(c0 + 0.03, 0.36, c1 - 0.08, 0.36), fill: "none", stroke: "#a9aeb2", sw: sw * 0.7, z: 6.9 });
          cmds.push({ d: rect(0.8, 0.28, 0.89, 0.4), fill: "#3a4047", sw: sw * 0.8, z: 7 }); // the latch
          cmds.push({ d: line(0.62, 0.64, 0.9, 0.64), fill: "none", stroke: shade(body, 0.4), sw: sw * 0.9, z: 7 });
        } else {
          cmds.push({ d: rect(0.07, 0.03, 0.93, 0.97), fill: shade(body, 0.16), sw, z: 9 }); // the door
          for (let k = 0; k < 3; k++) { const a = 0.06 + k * 0.305, b = a + 0.275; cmds.push({ d: rect(0.13, a, 0.87, b), fill: shade(body, 0.3), sw: sw * 0.9, z: 8 }, { d: rect(0.36, a + 0.03, 0.64, a + 0.075), fill: "#3a4047", sw: sw * 0.6, z: 7 }); }
          cmds.push({ d: rect(0.78, 0.44, 0.9, 0.56), fill: "#c9372c", sw: sw * 0.7, z: 6 }); // the door latch (a red paddle)
        }
      }
    }
    if (OBJ.furniture && !OBJ.furniture.__e41) {
      const fd = OBJ.furniture.draw;
      OBJ.furniture.draw = (E, o, t, on, S) => {
        const K = FURc && FURc[o.kind];
        if (!K || !K.cart41) return fd(E, o, t, on, S);
        const b = brakeAt(o, t);
        for (const [r, g] of K.ped) { r.c[1] = b ? 0.2 : 2.9; g.c[1] = b ? 2.9 : 0.4; } // red down = braked
        fd(E, o, t, on, S);
        S = S || o._stage; if (!S || !on) { if (E.T41) E.T41.setAttribute("opacity", 0); return; }
        if (!E.X41) E.X41 = el("g", {}, E.G);
        { const Gd = B46c.geom(S, o, t), sd = scaleAt(S.plate, Gd.P.y, Gd.P.x), cm = []; cartDetail(S, o, Gd, K, sd, cm); X.pool(E, E.X41, cm, "XP41"); }
        // the clack: a small flash at the stamped pedal
        const st = (o._st41 || []).find((k) => t >= k[0] && t < k[0] + 0.16);
        if (!st) { if (E.T41) E.T41.setAttribute("opacity", 0); return; }
        if (!E.T41) E.T41 = el("path", { fill: "none", stroke: "#fff6cf", "stroke-width": 2, "stroke-linecap": "round" }, E.G);
        const Gm = B46c.geom(S, o, t), p = B46c.pj(S, Gm.W3([st[1] * (K.W / 2 + 3.4), 2.4, -3.3])), s = scaleAt(S.plate, Gm.P.y, Gm.P.x), u = (t - st[0]) / 0.16, r0 = (4 + 5 * u) * s, r1 = (8 + 9 * u) * s;
        let d = ""; for (const a of [-150, -110, -70, -30]) { const c = Math.cos(a * D2R), q = Math.sin(a * D2R); d += `M${f1(p[0] + c * r0)},${f1(p[1] + q * r0)} L${f1(p[0] + c * r1)},${f1(p[1] + q * r1)} `; }
        E.T41.setAttribute("d", d); E.T41.setAttribute("stroke-width", f2(1.1 * s)); E.T41.setAttribute("opacity", f2(1 - u));
      };
      OBJ.furniture.__e41 = true; Object.defineProperty(OBJ.furniture, "__e41", { enumerable: false });
    }
    // ---------------------------------------------------------------- mount: the steps
    const cloneDo = (A) => { A.do = (A.do || []).map((q) => (q && typeof q === "object" ? Object.defineProperties({}, Object.getOwnPropertyDescriptors(q)) : q)); };
    const addDo = (A, add) => { for (const s of add) hidC(s, "_e41", true); A.do = (A.do || []).concat(add).sort((a, b) => (a.t ?? 0) - (b.t ?? 0)); };
    const r1 = (v) => Math.round(v * 10) / 10;
    HOOKS.onMount("e041a_carts", {
      pre(S) {
        if (!FURc) return;
        const objs = S.objs || [], carts = objs.filter((x) => isCart(x.o));
        const stepped = (S.list || []).some((A) => (A.do || []).some((q) => q && (q.brake_cart || q.roll_cart || q.pinned)));
        if (!carts.length && !stepped && !objs.some((x) => x.o.type === "cart_chain" || x.o.type === "cargo_net")) return;
        const byId = (id) => { const ob = objs.find((x) => x.o.id === id && x.o.type === "furniture"); return ob ? ob.o : null; };
        for (const x of carts) { const o = x.o; hidC(o, "_bk41", null); if (!o._br41) hidC(o, "_br41", []); if (!o._st41) hidC(o, "_st41", []); }
        for (const A of S.list || []) {
          if (!(A.do || []).some((q) => q && (q.brake_cart || q.roll_cart || q.pinned))) continue;
          cloneDo(A); const add = [];
          for (const q of A.do) {
            if (!q || q._e41c) continue;
            // ---- roll_cart: brake off, the push (the furniture kit writes the pusher), brake on
            if (q.roll_cart) {
              hidC(q, "_e41c", true); const R = q.roll_cart, o = byId(R.obj);
              if (!o || !Array.isArray(R.to)) { warn41(S, `${A.key}: roll_cart — no furniture "${R.obj}" / no to`); continue; }
              if (!o._br41) { hidC(o, "_br41", []); hidC(o, "_st41", []); }
              const T = q.t ?? 0, at = T + 0.6, here = B46c.geom(S, o, T).P, s = scaleAt(S.plate, here.y, here.x), dist = Math.hypot(R.to[0] - here.x, R.to[1] - here.y);
              const dur = R.dur ?? Math.max(0.7, dist / (125 * s));
              const mv = { at, dur: +dur.toFixed(3), to: [R.to[0], R.to[1]], by: R.with ? [A.key, R.with] : A.key, ...(R.drag ? { drag: true } : {}), ...(R.ease ? { ease: R.ease } : {}), ...(R.yaw != null ? { yaw: R.yaw } : {}) };
              hidC(mv, "_e41", true);
              o.moves = [...(o.moves || []).filter((m) => !(m._e41 && m.at === at)), mv].sort((a, b) => a.at - b.at);
              const sx = Math.sign(R.to[0] - here.x) || 1, pe = R.drag ? sx : -sx; // the end he stands at
              o._br41.push([at - 0.1, 0]); o._st41.push([at - 0.1, pe]);
              ev41(S).push({ T: at - 0.1, g: "cart-brake-clack", x: here.x, vol: 0.55, why: "cart brake off", key: A.key }, { T: at, g: "cart-roll", x: here.x, dur, vol: 0.6, why: "cart rolled", key: A.key });
              if (R.brake !== false) {
                const te = at + dur + 0.34;
                o._br41.push([te, 1]); o._st41.push([te, pe]);
                add.push({ t: te - 0.24, pose: "cart_stamp_up", blend: 0.13 }, { t: te - 0.06, pose: "cart_stamp", blend: 0.06 }, { t: te + 0.32, pose: R.after || "stand", blend: 0.25 });
                ev41(S).push({ T: te, g: "cart-brake-clack", x: R.to[0], vol: 0.8, why: "cart brake on", key: A.key });
              }
              hidC(o, "_bk41", null);
            }
            // ---- brake_cart: the heel on the pedal
            if (q.brake_cart) {
              hidC(q, "_e41c", true); const Bk = typeof q.brake_cart === "string" ? { obj: q.brake_cart } : q.brake_cart, o = byId(Bk.obj);
              if (!o) { warn41(S, `${A.key}: brake_cart — no furniture "${Bk.obj}"`); continue; }
              if (!o._br41) { hidC(o, "_br41", []); hidC(o, "_st41", []); }
              const T = q.t ?? 0, on = Bk.on !== false;
              // a loose roll stopped: cut the running move there (exact for ease "none")
              if (on && Bk.stop !== false) for (const m of o.moves || []) {
                if (m.by || T <= m.at || T >= m.at + (m.dur ?? 1.5)) continue;
                const P = B46c.geom(S, o, T).P; if (m.ease && m.ease !== "none") warn41(S, `${o.id}: a loose roll stopped by brake_cart should be ease "none" (it jumps a little)`);
                if (m._to41 == null) hidC(m, "_to41", m.to.slice()), hidC(m, "_dur41", m.dur ?? 1.5);
                m.to = [r1(P.x), r1(P.y)]; m.dur = +(T - m.at).toFixed(3);
                o.shake = [...(o.shake || []).filter((k) => !(k[0] === T && k[3] === 41)), [T, 0.22, 2.2, 41]];
              }
              const E0 = cartEnd(S, o, T, posBefore(A, Math.max(0, T - 0.4))), here = posBefore(A, Math.max(0, T - 0.4)), s = scaleAt(S.plate, E0.p[1], E0.p[0]);
              const out = Math.sign(E0.p[0] - (E0.sx < 0 ? E0.b[0] : E0.a[0])) || E0.sx, stand = [E0.p[0] + out * 15 * s, E0.p[1] + (E0.p[1] - (E0.sx < 0 ? E0.b[1] : E0.a[1])) * 0.0];
              const d = Math.hypot(here[0] - stand[0], here[1] - stand[1]);
              if (Bk.walk !== false && d > 5 * s) { const dg = Math.min(1.4, Math.max(0.25, d / (300 * s))); add.push({ t: +Math.max(0, T - 0.3 - dg).toFixed(3), go: { to: [r1(stand[0]), r1(stand[1])], dur: +dg.toFixed(3), gait: d > 90 * s ? "run" : "walk" } }); }
              add.push({ t: T - 0.3, face: -out }, { t: T - 0.27, pose: "cart_stamp_up", blend: 0.14 }, { t: T - 0.06, pose: "cart_stamp", blend: 0.06 }, { t: T + 0.34, pose: Bk.after || "stand", blend: 0.25 });
              o._br41.push([T, on ? 1 : 0]); o._st41.push([T, E0.sx]); hidC(o, "_bk41", null);
              ev41(S).push({ T, g: "cart-brake-clack", x: E0.p[0], vol: on ? 0.85 : 0.6, why: on ? "cart brake stamped on" : "cart brake kicked off", key: A.key });
            }
            // ---- pinned between two carts
            if (q.pinned) {
              hidC(q, "_e41c", true); const Pn = q.pinned, T = q.t ?? 0, fr = Pn.free ?? T + 2, [vx, vy] = posBefore(A, T), H = Pn.by ? S.actors[Pn.by] : null;
              add.push({ t: T, pose: "cart_pinned", blend: 0.15, expr: "terrified", tremble: 0.5 });
              const hx = H ? posBefore(H, fr)[0] : vx + (A.face || 1) * 60, dir = Math.sign(hx - vx) || 1, s = scaleAt(S.plate, vy, vx), out = Pn.out || [vx + dir * 34 * s, vy];
              add.push({ t: fr, face: dir, tremble: 0 }, { t: fr + 0.02, pose: "stagger", blend: 0.15, expr: "scared" }, { t: fr + 0.05, go: { to: [r1(out[0]), r1(out[1])], dur: 0.55, gait: "walk", face: dir } }, { t: fr + 0.7, pose: Pn.after || "hips_bent", blend: 0.3 });
              if (H) { cloneDo(H); addDo(H, [{ t: fr - 0.4, face: -dir }, { t: fr - 0.36, pose: "m29_reach_low", blend: 0.2 }, { t: fr, pose: "m29_pull", blend: 0.18 }, { t: fr + 0.75, pose: "stand", blend: 0.3 }]); }
            }
          }
          addDo(A, add);
        }
        // a cart wall climbed over in PROFILE (the aisle of a side-on cut-away): a cart / bin with `obstacle: true | "side"` named by a
        // cross / climb step = the whole heap it stands in (what is stacked on it + the pieces standing against it) as ONE obstacle whose
        // foot line runs into the picture at the heap's middle; `obstacle: "front"` = the gun-rack way (crossed into / out of the picture)
        const CL = window.H2Stage.CLIMB;
        if (CL && CL.obstacles) {
          const first = {};
          for (const A of S.list || []) for (const q of A.do || []) for (const k of ["cross", "climb", "press"]) { const W = q && q[k], id = W && typeof W === "object" ? W.obstacle || W.obj : null; if (typeof id === "string" && typeof q.t === "number" && (first[id] == null || q.t < first[id])) first[id] = q.t; }
          const F = objs.filter((x) => x.o.type === "furniture" && x.o.id).map((x) => x.o);
          for (const o of F) {
            if (first[o.id] == null || !o.obstacle || !(isCart(o) || o.kind === "overhead_bin")) continue;
            try {
              const obs = CL.obstacles(S), T = first[o.id];
              if (!CL.KIND.meal_cart) CL.KIND.meal_cart = { w: 17, stand: true, snd: "metal" };
              if (o.obstacle === "front") { const G = window.H2Stage.GUNRACK; const ob = G && G.obAt ? G.obAt(S, o, T) : null; if (ob) obs[o.id] = { ...ob, src: "e41", kind: "meal_cart", K: CL.KIND.meal_cart }; continue; }
              const box = (m) => { const Gm = B46c.geom(S, m, T), xs = [], ys = []; for (const P of Gm.K.parts) { if (P.nb) continue; for (const dx of [-0.5, 0.5]) for (const dy of [0, 1]) for (const dz of [-0.5, 0.5]) { const p = B46c.pj(S, Gm.W3([P.c[0] + dx * P.s[0], P.c[1] + dy * P.s[1], P.c[2] + dz * P.s[2]])); xs.push(p[0]); ys.push(p[1]); } } return { m, x0: Math.min(...xs), x1: Math.max(...xs), top: Math.min(...ys), fy: Gm.P.y, fx: Gm.P.x }; };
              const B = F.map(box), me = B.find((b) => b.m === o), s0 = scaleAt(S.plate, me.fy, me.fx), heap = new Set([me]);
              for (let grew = true; grew; ) { grew = false; for (const b of B) { if (heap.has(b)) continue; for (const h of heap) if ((b.m.stack === h.m.id || h.m.stack === b.m.id) || (Math.abs(b.fy - h.fy) < 18 * s0 && b.x0 < h.x1 + 10 * s0 && b.x1 > h.x0 - 10 * s0)) { heap.add(b); grew = true; break; } } }
              const H = [...heap], x0 = Math.min(...H.map((b) => b.x0)), x1 = Math.max(...H.map((b) => b.x1)), top = Math.min(...H.map((b) => b.top)), xc = (x0 + x1) / 2, dz = 34 * s0;
              obs[o.id] = { name: o.id, src: "e41", kind: "meal_cart", K: CL.KIND.meal_cart, line: [[xc, me.fy - dz], [xc, me.fy + dz]], top: [[xc, top - dz], [xc, top + dz]], h: (me.fy - top) / s0, see: null, w: Math.max(8, (x1 - x0) / s0), stand: true, obj: o, onto: o.onto, surface: o.surface };
            } catch (e) { warn41(S, `${o.id}: cart obstacle — ${e && e.message}`); }
          }
        }
        // the chain's wrapper kneels at the seat leg
        for (const x of objs) {
          const o = x.o; if (o.type !== "cart_chain") continue; o._stage = o._stage || S;
          if (o.at != null && !o._ev41) { hidC(o, "_ev41", true); ev41(S).push({ T: Math.max(0, o.at - 0.8), g: "chain-rattle", x: o.to[0], vol: 0.6, why: "cart chained" }); }
          const A = o.by && S.actors[o.by]; if (!A || o.at == null || o._by41) continue; hidC(o, "_by41", true);
          cloneDo(A); addDo(A, [{ t: Math.max(0, o.at - 1.3), pose: "tie_kneel", blend: 0.3 }, { t: Math.max(0, o.at - 0.6), pose: "tie_kneel2", blend: 0.25 }, { t: o.at + 0.15, pose: o.after || "stand", blend: 0.35 }]);
        }
        for (const x of objs) if (x.o.type === "cargo_net") { const o = x.o; o._stage = o._stage || S; if (!o._ev41) { hidC(o, "_ev41", true); for (const T of o.hits || []) ev41(S).push({ T, g: "net-strain", x: (o.quad[0][0] + o.quad[1][0]) / 2, vol: 0.6, why: "cargo net shoved" }); } }
      },
      post(S) {
        if (!FURc) return;
        const objs = S.objs || [];
        for (const x of objs) {
          const o = x.o; if (!isCart(o)) continue;
          for (const m of o.moves || []) if (!m.by && !m._ev41) { hidC(m, "_ev41", true); ev41(S).push({ T: m.at, g: "cart-roll", x: o.x, dur: m.dur ?? 1.5, vol: 0.55, why: "cart rolling loose" }); }
          const sk = o._sk46; if (!sk || sk._e41) continue;
          // an assault's skid by the brake: a braked cart gives about a third, a free one rolls three times as far; a chain caps it
          const chain = objs.find((c) => c.o.type === "cart_chain" && c.o.cart === o.id), cap = chain ? chain.o.slack ?? 8 : null, out = []; let v = 0;
          for (let i = 0; i + 1 < sk.length; i += 2) {
            const a = sk[i], b = sk[i + 1], d = b[1] - a[1], big = d > 15, br = brakeAt(o, a[0]), held = chain && (chain.o.at == null || a[0] >= chain.o.at);
            let dd = d * (br ? (big ? 0.6 : 0.34) : big ? 1 : 3);
            if (held) dd = Math.max(0, Math.min(dd, cap - v));
            out.push([a[0], v], [b[0], v + dd]); v += dd;
            if (!big) ev41(S).push({ T: a[0], g: br ? "cart-brake-squeal" : "cart-rattle", x: o.x, vol: br ? 0.6 : 0.5, why: br ? "braked cart shoved" : "cart shoved" });
            if (held && dd < d * 0.2 && !big) ev41(S).push({ T: a[0] + 0.05, g: "chain-rattle", x: chain.o.to[0], vol: 0.5, why: "chain snaps taut" });
          }
          hidC(out, "_e41", true); hidC(o, "_sk46", out);
        }
      },
    });
    E41.fns.push((S) => (S._e41ev || []).slice());
    // `stage.horizon: y` (opt-in, this shot): the eye line of the 3-D kits (furniture / carts, the E037 frame, crowd-push pieces) — a
    // cut-away plate has no perspective in its ground line (figures the same size on every deck), so those kits fell back to a far horizon
    // (a steep look down onto every box). Give the deck's eye line (≈ the deck floor − 0.75 × a figure): boxes stand side-on on that deck.
    // plates_meta `horizon` does the same for a whole plate.
    HOOKS.onMount("e041a_horizon", { pre(S) { const h = S.shot && S.shot.stage && S.shot.stage.horizon; if (typeof h === "number") for (const k of ["_hz46", "_hz37a", "_hz48"]) hidC(S, k, h); } });
    // ---------------------------------------------------------------- cart_chain
    OBJ.cart_chain = {
      keys: X.keys("cart", "to", "by", "slack", "lock", "color", "after", "end"),
      make(g, o, id) { return { G: el("g", {}, g), P: [] }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const vis = on && S && (o.at == null || t >= o.at - 0.5);
        E.G.setAttribute("opacity", vis ? 1 : 0); if (!vis) return;
        X.sortWith(S, o, E);
        const c = X.objById(S, o.cart); if (!c || !B46c) return;
        const Gm = B46c.geom(S, c, t), hw = Gm.K.W / 2, hz = Gm.K.D / 2, s = scaleAt(S.plate, Gm.P.y, Gm.P.x);
        const ends = [-1, 1].map((sx) => B46c.pj(S, Gm.W3([sx * (hw - 4), 5.2, -hz - 0.4])));
        const ei = o.end != null ? (o.end > 0 ? 1 : 0) : Math.hypot(ends[0][0] - o.to[0], ends[0][1] - o.to[1]) <= Math.hypot(ends[1][0] - o.to[0], ends[1][1] - o.to[1]) ? 0 : 1;
        const a = ends[ei], b = o.to;
        // its length = the distance when it was put on + the slack; what is left over hangs as a sag
        if (E.len == null) { const G0 = B46c.geom(S, c, o.at ?? 0), a0 = B46c.pj(S, G0.W3([(ei ? 1 : -1) * (G0.K.W / 2 - 4), 5.2, -G0.K.D / 2 - 0.4])); E.len = Math.hypot(a0[0] - b[0], a0[1] - b[1]) + (o.slack ?? 8) * 1.6; }
        const u = o.at == null ? 1 : sm(clamp((t - (o.at - 0.5)) / 0.5, 0, 1)), d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const sag = Math.min(Math.sqrt(Math.max(0, E.len * E.len - d * d)) * 0.5, Math.max(a[1], b[1]) + 3 * s - (a[1] + b[1]) / 2 + 4 * s);
        const e = [lerp(b[0], a[0], u), lerp(b[1], a[1], u)], m = [(e[0] + b[0]) / 2, (e[1] + b[1]) / 2 + sag * 2 * u], dd = `M${f1(b[0])},${f1(b[1])} Q${f1(m[0])},${f1(m[1])} ${f1(e[0])},${f1(e[1])}`;
        const col = o.color || "#8d949b", cmds = [
          { d: dd, fill: "none", stroke: INK, sw: 3.6 * s, z: 3 },
          { d: dd, fill: "none", stroke: col, sw: 2 * s, z: 2 },
        ];
        // the wraps: a loop round the seat leg, a loop round the cart's frame
        const loop = (p, r) => `M${f1(p[0] - r)},${f1(p[1])} a${f1(r)},${f1(r * 0.55)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r * 0.55)} 0 1,0 ${f1(-2 * r)},0`;
        cmds.push({ d: loop([b[0], b[1] - 2.5 * s], 3.4 * s), fill: "none", stroke: INK, sw: 3.2 * s, z: 1.6 }, { d: loop([b[0], b[1] - 2.5 * s], 3.4 * s), fill: "none", stroke: col, sw: 1.7 * s, z: 1.5 });
        if (u >= 1) cmds.push({ d: loop(a, 2.8 * s), fill: "none", stroke: INK, sw: 3 * s, z: 1.6 }, { d: loop(a, 2.8 * s), fill: "none", stroke: col, sw: 1.6 * s, z: 1.5 });
        if (o.lock !== false && u >= 1) { const p = [b[0] + 4.2 * s, b[1] - 1.5 * s], w = 3.4 * s; cmds.push({ d: `M${f1(p[0] - w / 2)},${f1(p[1])} L${f1(p[0] + w / 2)},${f1(p[1])} L${f1(p[0] + w / 2)},${f1(p[1] + w)} L${f1(p[0] - w / 2)},${f1(p[1] + w)} Z`, fill: "#c9a53a", sw: 0.8 * s, z: 1 }, { d: `M${f1(p[0] - w * 0.3)},${f1(p[1])} a${f1(w * 0.3)},${f1(w * 0.42)} 0 0,1 ${f1(w * 0.6)},0`, fill: "none", stroke: INK, sw: 1 * s, z: 0.9 }); }
        X.pool(E, E.G, cmds);
        // dashes = the links
        const L = E.P; if (L[1]) L.forEach((p) => { if (p.getAttribute("stroke") === col && p.getAttribute("d") === dd) p.setAttribute("stroke-dasharray", `${f1(3 * s)} ${f1(2.2 * s)}`); else p.removeAttribute && p.removeAttribute("stroke-dasharray"); });
        o._z = o.z ?? Math.max(Gm.P.y, b[1]) + 0.6;
      },
    };
    // ---------------------------------------------------------------- cargo_net
    OBJ.cargo_net = {
      keys: X.keys("quad", "dur", "mesh", "sag", "color", "hooks", "hits", "bulge", "push", "floor", "edge"),
      make(g, o, id) { return { G: el("g", {}, g), P: [] }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !o.quad) return;
        if (S) X.sortWith(S, o, E);
        const Q = o.quad, un = o.at != null ? sm(clamp((t - o.at) / Math.max(0.05, o.dur ?? 0.9), 0, 1)) : 1;
        o._z = o.z ?? (o.floor ?? Math.max(Q[2][1], Q[3][1])) + 0.4;
        if (un <= 0) { X.pool(E, E.G, []); return; }
        const wd = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), hg = Math.hypot(Q[3][0] - Q[0][0], Q[3][1] - Q[0][1]), mesh = o.mesh ?? 30, nu = Math.max(3, Math.round(wd / mesh)), nv = Math.max(3, Math.round(hg / mesh));
        let bulge = kv(o.bulge, t, 0); for (const T of o.hits || []) { const a = t - T; if (a >= 0 && a < 0.7) bulge += 16 * Math.exp(-a * 5) * Math.abs(Math.cos(a * 16)); }
        const pd = o.push || [-1, 0], pl = Math.hypot(pd[0], pd[1]) || 1, sag = (o.sag ?? 0.05) * hg;
        const PT = (u, v) => { // bilinear in the quad, cut at the unrolled edge, sagging between the hooks, bulging where it is shoved
          const vv = v * un, a = [lerp(Q[0][0], Q[1][0], u), lerp(Q[0][1], Q[1][1], u)], b = [lerp(Q[3][0], Q[2][0], u), lerp(Q[3][1], Q[2][1], u)], k = Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, vv));
          return [lerp(a[0], b[0], vv) + (pd[0] / pl) * bulge * k, lerp(a[1], b[1], vv) + (pd[1] / pl) * bulge * k + sag * Math.sin(Math.PI * u) * vv * (1 - 0.6 * vv)];
        };
        const col = o.color || "#c7a548", cmds = []; let d = "";
        // the diamond mesh: lines u + v = c and u − v = c in cell units
        const N = nu + nv, seg = (u0, v0, u1, v1) => { const n = 8; for (let k = 0; k <= n; k++) { const p = PT(lerp(u0, u1, k / n), lerp(v0, v1, k / n)); d += (k ? " L" : "M") + f1(p[0]) + "," + f1(p[1]); } d += " "; };
        for (let c = 1; c < N; c++) { // down-right diagonals: from the top (or left) edge to the bottom (or right) edge
          const a0 = c <= nu ? [c / nu, 0] : [1, (c - nu) / nv], a1 = c <= nv ? [0, c / nv] : [(c - nv) / nu, 1];
          seg(a0[0], a0[1], a1[0], a1[1]);
          const b0 = c <= nu ? [1 - c / nu, 0] : [0, (c - nu) / nv], b1 = c <= nv ? [1, c / nv] : [1 - (c - nv) / nu, 1];
          seg(b0[0], b0[1], b1[0], b1[1]);
        }
        const sw = clamp(mesh / 12, 1.6, 3.4);
        cmds.push({ d, fill: "none", stroke: INK, sw: sw + 1.5, z: 5 }, { d, fill: "none", stroke: col, sw, z: 4 });
        // the edge webbing + the hooks
        let e = ""; const edge = (u0, v0, u1, v1, n) => { for (let k = 0; k <= n; k++) { const p = PT(lerp(u0, u1, k / n), lerp(v0, v1, k / n)); e += (e && k ? " L" : e ? " L" : "M") + f1(p[0]) + "," + f1(p[1]); } };
        edge(0, 0, 1, 0, 10); edge(1, 0, 1, 1, 10); edge(1, 1, 0, 1, 10); edge(0, 1, 0, 0, 10); e += " Z";
        cmds.push({ d: e, fill: "none", stroke: INK, sw: sw * 1.7 + 1.6, z: 3 }, { d: e, fill: "none", stroke: shade(col, -0.18), sw: sw * 1.7, z: 2 });
        const nh = o.hooks ?? 4; let h = "";
        for (let k = 0; k <= nh; k++) for (const [u, v] of [[0, k / nh], [1, k / nh], [k / nh, 0]]) { const p = PT(u, v), r = sw * 1.1; h += `M${f1(p[0] - r)},${f1(p[1])} a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0 `; }
        cmds.push({ d: h, fill: "#4a4f55", sw: 0.9, z: 1 });
        X.pool(E, E.G, cmds);
      },
    };
    // for the tools (validate-free): the brake state of a cart
    window.H2Stage.__E41A.cart = { brakeAt, isCart };
  }
  // ---- H2-E041 pass A · meal carts END
