  // ---- H2-E040 engine pass B: the flooded-underpass rescue (2026-11-25) START — guide/water.md "H2-E040 items (pass B)".
  // New names only (no motion level): OBJ `oar_float` (two oars lashed into a float: bobbing at the water line, pushed / towed / riding along a
  // rope, seats `sit` / `sit2` / `hold` / `push`), step `rope_walk` (hand over hand along a rope while wading: the hands ON the rope, re-gripping
  // ahead), OBJ `wash_line` (foam where water meets a solid: a bus side, a wall, a gate), OBJ `sink_bubbles` + step `go_under` (a body going under:
  // a ring and bubbles at its spot). Rig: cycles swim_push / rope_wade, poses float_sit / float_hold (src/rig/99y_e040b_water.js).
  {
    const X = window.H2Stage && window.H2Stage.E040B; if (!X) throw new Error("e040b rescue: the tide module must load first");
    const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0), kv = X.kv, fr = X.fr, hid = X.hid, objOf = X.objOf;
    const ell = (x, y, rx, ry) => `M${r1(x - rx)},${r1(y)}a${r1(rx)},${r1(ry)} 0 1,0 ${r1(2 * rx)},0a${r1(rx)},${r1(ry)} 0 1,0 ${r1(-2 * rx)},0Z`;

    // ================================================================ rope geometry (as the rope object draws it: a quadratic with its sag)
    function ropeGeo40(o, t) {
      const A0 = Array.isArray(o.from) ? o.from : null, B = Array.isArray(o.to) ? o.to : null; if (!A0 || !B) return null;
      const len = Math.hypot(B[0] - A0[0], B[1] - A0[1]), sw = o.sway ? Math.sin((t / (o.sway.period || 2.2)) * 6.283) * (o.sway.amp || 14) : 0;
      let sag = o.sag ?? len * 0.12;
      if (o.taut != null) { const v = clamp(kv(o.taut, t, 1), 0, 1), tight = typeof o.sag === "number" ? o.sag : len * 0.02, loose = o.slack ?? len * 0.25; sag = lerp(loose, tight, smooth(v)); }
      const mid = [(A0[0] + B[0]) / 2 + sw * 0.5, (A0[1] + B[1]) / 2 + sag + sw];
      const at = (u) => [(1 - u) * (1 - u) * A0[0] + 2 * (1 - u) * u * mid[0] + u * u * B[0], (1 - u) * (1 - u) * A0[1] + 2 * (1 - u) * u * mid[1] + u * u * B[1]];
      const atX = (x) => { let lo = 0, hi = 1; const inc = B[0] >= A0[0]; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2, px = at(m)[0]; if ((px < x) === inc) lo = m; else hi = m; } return at((lo + hi) / 2); };
      return { A0, B, mid, at, atX };
    }

    // ================================================================ OBJ oar_float
    // { type: "oar_float", id, x, y (the water line under its middle), s?, face? (1 = blades to the right), len? (m, 2.8), gap? (m, 0.42),
    //   color? ("#c99a5c"), blade? ("#e4dccb"), lash? ("#d9caa0"), bob? (1), moves?: [{ at, dur, to: [x, y], ease? }], along?: { rope: "<rope id>",
    //   u: [[t, u]] (0..1 from the rope's `from` end), water?: y (the water line it floats on) | drop? (px under the rope; 24) }, z? } — riders: `ride: "<id>"` + seat
    //   `sit` (sitting on it, pose float_sit) / `sit2` (behind) / `hold` (in the water at the back end, forearms over it) / `push` (swimming
    //   behind it, swim_push: the swimmer moves with it).
    const U40 = X.U;
    function floatAt(o, t, S) {
      let x = o.x ?? 960, y = o.y ?? 800;
      for (const mv of o.moves || []) { if (t <= (mv.at ?? 0)) break; const u = clamp((t - (mv.at ?? 0)) / (mv.dur || 1), 0, 1), e = (EASE[mv.ease || "inOut"] || smooth)(u); x = lerp(x, mv.to[0], e); y = lerp(y, mv.to[1], e); if (u < 1) break; }
      if (o.along) { const ro = objOf(S, o.along.rope), G = ro && ropeGeo40(ro, t); if (G) { const p = G.at(clamp(kv(o.along.u, t, 0), 0, 1)); x = p[0]; y = o.along.water ?? p[1] + (o.along.drop ?? 24); } }
      const s = o.s || scaleAt(S.plate, y, M13() ? x : undefined), b = (o.bob ?? 1);
      return { x, y: y + Math.sin(t * 2.1 + (o.x || 0)) * 1.6 * s * b, s, rot: Math.sin(t * 1.3) * 2.2 * b, f: o.face || 1 };
    }
    OBJ.oar_float = {
      make(g, o) { const E = { G: el("g", {}, g) }; E.foam = el("path", { fill: "none", stroke: "#eef4f2", "stroke-linecap": "round", opacity: 0.8 }, E.G); E.B = el("g", {}, E.G); E.ink = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.B); E.wood = el("path", { fill: "none", stroke: o.color || "#c99a5c", "stroke-linecap": "round" }, E.B); E.bl = el("path", { fill: o.blade || "#e4dccb", stroke: INK, "stroke-linejoin": "round" }, E.B); E.lash = el("path", { fill: "none", stroke: o.lash || "#d9caa0", "stroke-linecap": "round" }, E.B); E.wet = el("path", { fill: "none", stroke: "#3c4a52", opacity: 0.45 }, E.G); return E; },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const P = floatAt(o, t, S), k = P.s * U40 / 100 * 100 / 55.6 * 0.556, L = (o.len ?? 2.8) * U40 * P.s, gp = (o.gap ?? 0.42) * U40 * P.s * 0.4, f = P.f;
        void k;
        const sh = (dy) => `M${r1(-L / 2)},${r1(dy)}L${r1(L / 2)},${r1(dy)}`;
        const shafts = sh(-gp) + sh(0), bw = 0.16 * U40 * P.s, bl = 0.55 * U40 * P.s;
        const blade = (dy) => `M${r1(L / 2 - bl)},${r1(dy - bw * 0.35)}Q${r1(L / 2 + bl * 0.1)},${r1(dy - bw)} ${r1(L / 2 + bl * 0.25)},${r1(dy)}Q${r1(L / 2 + bl * 0.1)},${r1(dy + bw)} ${r1(L / 2 - bl)},${r1(dy + bw * 0.35)}Z`;
        let lash = ""; for (const u of [-0.32, 0, 0.3]) { const x = u * L; lash += `M${r1(x - 3 * P.s)},${r1(-gp - 2 * P.s)}L${r1(x + 3 * P.s)},${r1(2 * P.s)}M${r1(x + 3 * P.s)},${r1(-gp - 2 * P.s)}L${r1(x - 3 * P.s)},${r1(2 * P.s)}`; }
        E.B.setAttribute("transform", `translate(${r1(P.x)},${r1(P.y - 3 * P.s)}) rotate(${r1(P.rot)}) scale(${f},1)`);
        const w = Math.max(1.4, 3.4 * P.s);
        E.ink.setAttribute("d", shafts); E.ink.setAttribute("stroke-width", r1(w + 2.2));
        E.wood.setAttribute("d", shafts); E.wood.setAttribute("stroke-width", r1(w));
        E.bl.setAttribute("d", blade(-gp) + blade(0)); E.bl.setAttribute("stroke-width", r1(Math.max(1, 1.4 * P.s)));
        E.lash.setAttribute("d", lash); E.lash.setAttribute("stroke-width", r1(Math.max(1, 1.6 * P.s)));
        E.wet.setAttribute("d", `M${r1(P.x - L * 0.52)},${r1(P.y + 1.5 * P.s)}L${r1(P.x + L * 0.52)},${r1(P.y + 1.5 * P.s)}`); E.wet.setAttribute("stroke-width", r1(w * 0.8));
        E.foam.setAttribute("d", ell(P.x, P.y, L * 0.56, 5 * P.s) + ell(P.x + f * L * 0.6, P.y, 5 * P.s * (1 + ((t * 1.3) % 1) * 2), 1.6 * P.s * (1 + ((t * 1.3) % 1) * 2)));
        E.foam.setAttribute("stroke-width", r1(Math.max(1, 1.8 * P.s)));
      },
      seat(o, seat, t, S) {
        const P = floatAt(o, t, S), L = (o.len ?? 2.8) * U40 * P.s, f = P.f;
        if (seat === "hold") return { x: P.x - f * L * 0.48, y: P.y, s: P.s, z: P.y + 0.6, face: f, pose: "float_hold" };
        if (seat === "push") return { x: P.x - f * L * 0.62, y: P.y, s: P.s, z: P.y + 0.6, face: f, pose: "swim_push" };
        const dx = seat === "sit2" ? -0.22 : 0.06;
        return { x: P.x + f * dx * L, y: P.y - 4 * P.s, s: P.s, z: P.y - 0.4, face: f, pose: "float_sit", rot: P.rot * f };
      },
    };

    // ================================================================ step `rope_walk` — hand over hand along a rope, wading
    // { t, rope_walk: { rope: "<rope id>", to: [x, y] (the feet's target on the bottom), dur? | speed? (px/s at the scale 1, 45), rate? (0.7),
    //   hands?: "both" } } — a go along the bottom in the cycle rope_wade; the joints hook lays both hands on the rope (each hand grips a rope
    //   point and holds it while the body passes, then re-grips ahead). The rope must have array ends (`from` / `to` points).
    function mountRope(S) {
      for (const A of S.list || []) {
        const W = (A.do || []).filter((q) => q && q.rope_walk && typeof q.t === "number"); if (!W.length) continue;
        const L = [], add = [];
        for (const q of W) {
          const c = q.rope_walk, ro = objOf(S, c.rope); if (!ro || !Array.isArray(c.to)) continue;
          const p0 = posBefore(A, q.t), s = A.s || scaleAt(S.plate, p0[1]) * (A.scale || 1), d = Math.hypot(c.to[0] - p0[0], c.to[1] - p0[1]);
          const dur = c.dur ?? Math.max(0.6, d / ((c.speed ?? 45) * Math.max(0.3, s)));
          add.push({ t: q.t, go: { to: c.to, dur, cycle: "rope_wade", rate: c.rate ?? 0.7, ease: "none", face: Math.sign(c.to[0] - p0[0]) || 1 } });
          L.push({ ro, t0: q.t, t1: q.t + dur, x0: p0[0] });
        }
        if (!L.length) continue;
        hid(A, "_rw40", L);
        A.do = (A.do || []).concat(add).sort((a, b) => a.t - b.t);
      }
    }
    HOOKS.onJoints("e040b_rope", (A, st, t, depth, J) => {
      if (!A || !A._rw40 || depth || !st || !J || !J.sh || !J.hand) return J;
      const w = A._rw40.find((q) => t >= q.t0 - 0.2 && t < q.t1 + 0.3); if (!w) return J;
      const G = ropeGeo40(w.ro, t); if (!G) return J;
      const k = (st.rideS || st.sNow || 1) * (A.spec.height || 1), f = st.face || 1, P = 24 * k, d = Math.abs(st.x - w.x0);
      const ent = smooth(clamp((t - w.t0 + 0.2) / 0.25, 0, 1));
      const out = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() };
      for (const i of [0, 1]) {
        const off = d + (i ? P / 2 : 0), n = Math.floor(off / P), fr2 = off / P - n;
        const gx = w.x0 + f * ((n + 1) * P - (i ? P / 2 : 0)) + f * (fr2 > 0.85 ? (fr2 - 0.85) / 0.15 * P : 0) * 0; // the grip point holds while the body passes
        const gp = G.atX(gx), T = [((gp[0] - st.x) * f) / k, (gp[1] - st.y) / k];
        const H2r = [lerp(J.hand[i][0], T[0], ent), lerp(J.hand[i][1], T[1], ent)], [e, hh] = H.ik(J.sh, H2r, 15, 14, "down");
        out.elbow[i] = e; out.hand[i] = hh;
      }
      return out;
    });

    // ================================================================ OBJ wash_line — foam where the water meets a solid
    // { type: "wash_line", from: [x, y], to: [x, y] (the line on the water), amp? (px 3), w? (px 2.6), color? ("#eef4f2"), slosh? (1: blobs that
    //   swell and drain), flow? (px/s: the foam runs along the line; 0), alpha? (0.85), seed? }
    OBJ.wash_line = {
      make(g, o) { const E = { G: el("g", {}, g) }; E.l = el("path", { fill: "none", stroke: o.color || "#eef4f2", "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G); E.b = el("path", { fill: o.color || "#eef4f2", stroke: "none" }, E.G); return E; },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? (o.alpha ?? 0.85) : 0); if (!on) return;
        const a = o.from, b = o.to, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.max(6, Math.round(L / 14)), amp = o.amp ?? 3, fl = o.flow || 0;
        let d = "", bd = "";
        for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u) + amp * Math.sin(u * L * 0.08 - t * 4 + fl * t * 0.02) * Math.sin(t * 1.7 + u * 9); d += `${i ? "L" : "M"}${r1(x)},${r1(y)}`; }
        const nb = Math.round(L / 40);
        for (let i = 0; i < nb; i++) { const ph = fr(`${o.seed ?? ""}wl${i}`), v = ((t * 0.9 + ph) % 1), u = (((i + 0.5) / nb + (fl * t) / L) % 1 + 1) % 1, x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u), r = (o.slosh ?? 1) * 5 * Math.sin(Math.PI * v); if (r > 0.4) bd += ell(x, y, r * 1.8, r * 0.6); }
        E.l.setAttribute("d", d); E.l.setAttribute("stroke-width", r1(o.w ?? 2.6)); E.b.setAttribute("d", bd);
      },
    };

    // ================================================================ OBJ sink_bubbles + step go_under
    // { type: "sink_bubbles", x, y (the water line), at, dur? (2.2), n? (7), r? (px 4), ring?: true } — a body gone under: a ring spreading and
    //   bubbles breaking the surface. Step `go_under: true | { dur?, r? }` on an actor (the one knifed / shot / shoved in the water) adds one at
    //   its spot (the water line from stage.water / its own sink) at t + 0.25 — pair it with the kill (the fall takes the body under the cut).
    OBJ.sink_bubbles = {
      make(g, o) { const E = { G: el("g", {}, g) }; E.r = el("path", { fill: "none", stroke: "#eef4f2" }, E.G); E.b = el("path", { fill: "#dfeaea", stroke: "#eef4f2", "stroke-width": 0.8 }, E.G); return E; },
      draw(E, o, t, on, S) {
        const a = o.at ?? 0, du = o.dur ?? 2.2, u = (t - a) / du; if (!on || u < 0 || u > 1) { E.G.setAttribute("opacity", 0); return; }
        E.G.setAttribute("opacity", 1);
        const s = o.s || scaleAt(S.plate, o.y), R = (o.r ?? 4) * s * 2.2;
        E.r.setAttribute("d", ell(o.x, o.y, R * (1 + 3 * u), R * (1 + 3 * u) * 0.28)); E.r.setAttribute("stroke-width", r1(Math.max(1, 2 * s))); E.r.setAttribute("opacity", r1(0.85 * (1 - u)));
        let bd = ""; for (let i = 0; i < (o.n ?? 7); i++) { const v = ((t - a) * 1.7 + fr(`bb${i}${o.x}`)) % 1; if (u > 0.85 && v > 0.5) continue; const bx = o.x + (fr(`bx${i}${o.x}`) - 0.5) * R * 2.4, by = o.y - v * 6 * s, br = (1 + 1.8 * fr(`br${i}`)) * s * (o.r ?? 4) / 4 * (1 - v * 0.4); bd += ell(bx, by, br, br); }
        E.b.setAttribute("d", bd);
      },
    };
    function waterLineAt(S, A, t, x, y) {
      const W = window.H2Stage && window.H2Stage.W43, sm = S.shot.stage.water;
      if (sm && sm.level != null) return kv(sm.level, t, y);
      const h = 100 * (A.s || scaleAt(S.plate, y) * (A.scale || 1)) * (A.spec.height || 1);
      if (sm && sm.depth != null) return y - kv(sm.depth, t, 0.6) * h;
      const sk = A.sink; if (sk && typeof sk === "object") return y - (sk.depth ?? 0.6) * h;
      void W; return y - 0.6 * h;
    }
    function mountUnder(S) {
      for (const A of S.list || []) for (const q of A.do || []) {
        if (!q || !q.go_under || typeof q.t !== "number") continue;
        const c = q.go_under === true ? {} : q.go_under, p = posBefore(A, q.t + 0.25), wl = waterLineAt(S, A, q.t, p[0], p[1]);
        const o = { type: "sink_bubbles", x: p[0], y: wl, at: q.t + 0.25, dur: c.dur ?? 2.2, r: c.r ?? 4, _stage: S, _e40u: A.key }, g = el("g", {}, S.front);
        S.objs.push({ o, g, E: OBJ.sink_bubbles.make(g, o), sortable: false });
      }
    }
    HOOKS.onMount("e040b_rescue", { pre: (S) => { mountRope(S); mountUnder(S); } });

    X.EVF.push((S) => {
      const ev = [];
      for (const A of S.list || []) for (const w of A._rw40 || []) for (let T = w.t0 + 0.4; T < w.t1; T += 1.1) ev.push({ T, g: "rs-rope-creak", vol: 0.4, why: `${A.key} hand over hand along the rope`, key: `${A.key}rw${T.toFixed(2)}`, actor: A.key });
      for (const ob of S.objs || []) {
        const o = ob.o;
        if (o.type === "sink_bubbles") ev.push({ T: o.at, g: "splash-body", vol: 0.55, why: `${o._e40u || "a body"} goes under`, key: `bub${o.x}${o.at}`, x: o.x });
        if (o.type === "oar_float") { const mv = (o.moves || []).concat(o.along ? [{ at: (o.along.u || [[0]])[0][0], dur: 1 }] : []); for (const m of mv) ev.push({ T: (m.at ?? 0) + 0.2, g: "e40-oar-knock", vol: 0.4, why: `${o.id || "the float"} knocks in the water`, key: `of${o.id}${m.at}`, x: o.x }); }
      }
      return ev;
    });
    X.rope = ropeGeo40;
  }
  // ---- H2-E040 engine pass B: the flooded-underpass rescue END
