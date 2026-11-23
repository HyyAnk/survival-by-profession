  // ===== H2-E029 set pieces ===== (assassin × zombie, 2026-11-06, engine agent B). Guide: pipeline/h2/guide/set-pieces.md "H2-E029".
  // All additive: only shots that name these objects change. Shared hooks (tiny): renderShot calls `S.camMod(c, t)` when a shot has
  // one (B5 scope sway); the mount hook is chained on H2_E025.mount (no-op for shots without these objects). Objects:
  //   rope_drop (B1: the rope + its rider's seat — free drop, spin, brake bounce, swing, kick-in through a window), tower_face (B1: a
  //   code glass facade scrolling past), facade_blast (B1: a storey blowing out above: fire, glass shards, smoke), wade / floodwater /
  //   float_debris / underwater / grille (B2), stair_core (+ crowds bound to its flights) + door_dust (B3), slide_prop (B4),
  //   sight_hud style "rifle" + sway / beats / hold / fire (B5), fountain (B6), chain_ankle (B7: the chain from the cuff to a ring).
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const P29 = (p) => `${f1(p[0])},${f1(p[1])}`;
    const uid29 = (id, s) => `${String(id || "e29").replace(/[^a-zA-Z0-9_-]/g, "")}_${s}`;
    const kv29 = (v, t, d0) => (v == null ? d0 : typeof v === "number" ? v : keyAt(v, t, d0));
    // keyed with an ease per segment: [[t, v, ease?], …] — ease of the move that STARTS at that key ("in" | "out" | "inOut" | "none")
    function keyE29(K, t, d0) {
      if (K == null) return d0; if (typeof K === "number") return K; if (!K.length) return d0;
      if (t <= K[0][0]) return K[0][1];
      for (let i = 0; i < K.length - 1; i++) { const a = K[i], b = K[i + 1]; if (t < b[0]) { const u = clamp((t - a[0]) / Math.max(1e-4, b[0] - a[0]), 0, 1); return lerp(a[1], b[1], (EASE[a[2] || "inOut"] || EASE.inOut)(u)); } }
      return K[K.length - 1][1];
    }
    const grad29 = (defs, id, kind, stops, attrs) => { const g = el(kind, { id, ...(attrs || {}) }, defs); for (const [of, c, a] of stops) el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, g); return `url(#${id})`; };
    function adopt29(E, o, S) { if (E._ad29 || !S) return; E._ad29 = true; if (o.layer === "back" || o.front) return; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
    const toFront29 = (g, o) => { const S = o._stage; if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g); };
    const pth29 = (par, a) => el("path", { d: "M0,0", fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", ...a }, par);
    const setD29 = (p, d) => p.setAttribute("d", d || "M0,0");
    const rot29 = (v, deg) => { const r = deg * D2R, c = Math.cos(r), s = Math.sin(r); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
    const shade29 = (hex, k) => { const n = parseInt(String(hex).replace("#", ""), 16), c = (v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, "0"); return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`; };
    const hidden29 = {}; // invisible helper object types (sortable layers of a set piece), not listed in OBJ keys
    const defHidden29 = (name) => { if (!OBJ[name]) Object.defineProperty(OBJ, name, { value: { make: () => ({}), draw: () => {} }, enumerable: false }); hidden29[name] = true; };
    defHidden29("__layer29");
    // push an extra sortable layer (a group in the actors layer, sorted by its own z) for a set piece: returns { g, o }
    function layer29(S, z) { const o = { type: "__layer29", z }, g = el("g", {}, null); S.objs.push({ o, g, E: {}, sortable: true }); return { g, o }; }
    // an actor's body point in stage px — at "hand0" / "hand1" / "head" / "hip" / "ankle" / "ankle2" / "chest" / "back" / "mouth"
    // / [x, y] units — from the frame just drawn, or (tt given) computed at time tt (a non-riding actor: seek-safe)
    function bodyPx29(S, key, at, tt) {
      const A = S && S.actors[key]; if (!A) return null;
      let cur = A.cur, J = A.J;
      if (tt != null && !A.ride) { cur = actorState(A, tt, S.plate); J = actorJoints(A, cur, tt); }
      if (!cur || !J || !J.hand || !Number.isFinite(cur.x) || (tt == null && cur.hidden)) return null;
      const hs = (cur.rideS || cur.sNow || 1) * (A.spec.height || 1), f = cur.face || 1;
      let q;
      if (at === "mouth") { const off = rot29(J.view === "front" ? [0, 5.4] : [7.2, 4.6], J.head.ang || 0); q = [J.head.c[0] + off[0], J.head.c[1] + off[1]]; }
      else if (at === "ankle") q = J.foot[0]; else if (at === "ankle2") q = J.foot[1];
      else q = bodyPt(J, at || "chest");
      let v = [f * q[0] * hs, q[1] * hs];
      if (cur.rideRot && tt == null) v = rot29(v, cur.rideRot);
      return [cur.x + v[0], cur.y + v[1]];
    }
    // a point: [x, y] | { actor, at? | hand?, time? } | { obj, pt }
    function pt29(S, v, t) {
      if (v == null) return null;
      if (Array.isArray(v) && typeof v[0] === "number") return v;
      if (v.actor) return bodyPx29(S, v.actor, v.at || (v.hand != null ? "hand" + v.hand : "hand1"), v.time);
      if (v.obj && OBJ.__point) return OBJ.__point(S, v.obj, v.pt ?? v.at, t);
      return null;
    }
    const MU29 = 57; // rig units per metre (a figure 100 units ≈ 1.75 m)

    // ================================================================ rope_drop (B1)
    // { type: "rope_drop", id, top: [x, y] (the anchor: the rail the rope is clipped to; may be above the frame), x? (the hanging line
    //   x; default top x), y: [[t, hipY, ease?], …] | number (the rider's HIP y on the stage — a free drop = a big change in a short time;
    //   ease of each move: "in" falls faster and faster, "out" slows into the stop, "inOut" default), s? (rider scale px/unit; default
    //   the plate scale at the first hip y), face? (1: the rider faces +x at spin 0), spin?: turns/s | [[t, turns]] (slow turn round
    //   the rope: side → front → side (other way) → back; key it to a whole number by a brake), brake?: [t, …] (stop with a bounce:
    //   the rope stretches `bounce` px (0.35 m) and settles in two damped bounces; the rider plays rope_brake 0.7 s), bounce?,
    //   swing?: [{ at, dur? (1.6), out? (px away from the wall, 170), kick?: { win?: [x0, y0, x1, y1] (the pane: a glass_burst at
    //   at + dur from the feet), in? (px past the glass, 150), hide?: true, fall?, ground? } }] (pendulum out from the glass and
    //   back; with kick the feet go through the window at at + dur and the rider follows in and hides 0.3 s later), wall? (1: the
    //   glass is on the +x side of the rope), tail? (px of free rope below the brake hand, 240), color? (#1c1d20), w?, streaks?: true
    //   (speed lines while dropping faster than ~300 px/s), run?: [[t, px]] (distance dropped "off screen" — tower_face.scroll
    //   { rope: id } follows it), until }. Rider: an actor with `ride: "<id>", seat: "rider"` (fixed by the seat: no x / y / go
    //   needed while riding; poses come from the rope unless the actor has its own pose steps); rideOn to hand it back.
    const rdScale29 = (o, S) => o.s || (S ? scaleAt(S.plate, keyE29(o.y, 0, 600)) : 1);
    const rdRider29 = (o, S) => S && S.list.find((A) => A.ride === o.id);
    function rdState29(o, t, S) {
      const T = o.top || [960, -40], x0 = o.x ?? T[0], wall = o.wall ?? 1, s = rdScale29(o, S);
      const hyAt = (tt) => keyE29(o.y, tt, T[1] + 300);
      let hy = hyAt(t), bounce = 0, braking = false;
      for (const b of [].concat(o.brake || [])) { const tau = t - b; if (tau > 0 && tau < 2) bounce += (o.bounce ?? 20 * s) * Math.exp(-4.2 * tau) * Math.sin(9.5 * tau); if (tau >= -0.05 && tau < 0.7) braking = true; }
      const vy = (hyAt(t + 0.03) - hyAt(t - 0.03) + keyE29(o.run, t + 0.03, 0) - keyE29(o.run, t - 0.03, 0)) / 0.06;
      let dx = 0, phase = "hang", through = -1, kickW = null;
      for (const w of o.swing || []) {
        const a = w.at ?? 0, dur = w.dur ?? 1.6, out = w.out ?? 170, end = a + dur;
        if (t >= a && t <= end) { const u = (t - a) / dur; dx = -wall * out * Math.sin(Math.PI * u); phase = u < 0.45 ? "tuck" : u < 0.74 || !w.kick ? "back" : "kick"; }
        else if (w.kick && t > end) { const tau = t - end; through = tau; kickW = w; dx = wall * (w.kick.in ?? 150) * EASE.out(clamp(tau / 0.35, 0, 1)); phase = "kick"; }
      }
      const L = Math.max(40, hy - T[1]), th = Math.asin(clamp(dx / L, -0.95, 0.95));
      const H = [x0 + dx, T[1] + L * Math.cos(th) + bounce];
      const ang = Math.atan2(T[0] - H[0], H[1] - T[1]) / D2R; // the body hangs along the rope
      const spin = phase !== "hang" || braking ? 0 : typeof o.spin === "number" ? o.spin * t : kv29(o.spin, t, 0);
      return { T, H, s, wall, vy, phase, through, kickW, braking, ang, spin };
    }
    OBJ.rope_drop = {
      make(g, o, id) {
        toFront29(g, o);
        const E = { G: el("g", {}, g) };
        E.ink = pth29(E.G, { stroke: "#0c0c0d", "stroke-width": 1 }); E.core = pth29(E.G, { stroke: o.color || "#1c1d20", "stroke-width": 1 }); E.hi = pth29(E.G, { stroke: "#6c737b", "stroke-width": 1, opacity: 0.85 });
        E.dev = el("path", { d: "M0,0", fill: "#c9ced3", stroke: INK, "stroke-width": 1, "fill-rule": "evenodd" }, E.G);
        E.streaks = pth29(g, { stroke: "#eaf4ff", "stroke-width": 2, opacity: 0 });
        E.gb = [];
        for (const w of o.swing || []) if (w.kick && w.kick.win) {
          const b = w.kick.win, sub = { type: "glass_burst", box: b, at: (w.at ?? 0) + (w.dur ?? 1.6), from: w.kick.from || [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], n: w.kick.n ?? 90, craze: 0.04, fall: w.kick.fall ?? 520, ground: w.kick.ground, seed: hash(String(id)) % 997 };
          E.gb.push({ o: sub, E: OBJ.glass_burst.make(el("g", {}, g), sub) });
        }
        return E;
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); E.streaks.setAttribute("opacity", 0);
        for (const B of E.gb) OBJ.glass_burst.draw(B.E, B.o, t, on);
        if (!on) return;
        const st = rdState29(o, t, S), s = st.s, A = rdRider29(o, S), vis = A && A.cur && !A.cur.hidden && A.J && A.handPx && (A.rideOn || [[0, 1e9]]).some(([a, b]) => t >= a && t < b);
        const w = o.w ?? Math.max(2.2, 2.4 * s), T = st.T;
        let d;
        if (vis) {
          const J = A.J, cur = A.cur, hs = (cur.rideS || s) * (A.spec.height || 1), f = cur.face || 1, side = J.view === "side";
          const px = (q) => { let v = [f * q[0] * hs, q[1] * hs]; if (cur.rideRot) v = rot29(v, cur.rideRot); return [cur.x + v[0], cur.y + v[1]]; };
          const pp = [-J.up[1], J.up[0]], dv = side ? [J.hip[0] + pp[0] * 3.8, J.hip[1] + pp[1] * 3.8 - 1] : [J.hip[0] + J.up[0] * 2, J.hip[1] + J.up[1] * 2];
          const G0 = A.handPx[0], D0 = px(dv), B0 = A.handPx[1], sway = Math.sin(t * 2.1) * 10 * s - clamp(st.vy * 0.02, -30, 30), tl = o.tail ?? 240;
          const Ee = [B0[0] + sway * 1.6, B0[1] + tl], Mq = [B0[0] + sway, B0[1] + tl * 0.55];
          d = `M${P29(T)} L${P29(G0)} L${P29(D0)} Q${P29([(D0[0] + B0[0]) / 2, Math.max(D0[1], B0[1]) + 3 * s])} ${P29(B0)} Q${P29(Mq)} ${P29(Ee)}`;
          // the descender: a small steel figure-8 along the rope at the front of the hip
          const a = Math.atan2(D0[1] - G0[1], D0[0] - G0[0]), r1 = 2.6 * hs, r2 = 1.6 * hs, c1 = [D0[0] - Math.cos(a) * r1 * 0.9, D0[1] - Math.sin(a) * r1 * 0.9];
          const ring = (c, r, k) => `M${f1(c[0] - r)},${f1(c[1])} a${f1(r)},${f1(r * k)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r * k)} 0 1,0 ${f1(-2 * r)},0 Z`;
          E.dev.setAttribute("d", `${ring(c1, r1, 1)} ${ring(c1, r1 * 0.5, 1)} ${ring(D0, r2, 1)} ${ring(D0, r2 * 0.45, 1)}`); E.dev.setAttribute("stroke-width", f2(Math.max(0.8, 0.6 * hs)));
          E.dev.setAttribute("opacity", 1);
        } else {
          // no rider (gone through the window, or none): the rope hangs free from the anchor, swaying
          const sw = Math.sin(t * 1.6) * 12, end = [st.H[0] + sw, st.H[1] + (o.tail ?? 240)];
          d = `M${P29(T)} Q${P29([(T[0] + end[0]) / 2 + sw * 0.6, (T[1] + end[1]) / 2])} ${P29(end)}`;
          E.dev.setAttribute("opacity", 0);
        }
        setD29(E.ink, d); setD29(E.core, d); setD29(E.hi, d);
        E.ink.setAttribute("stroke-width", f2(w + 1.6)); E.core.setAttribute("stroke-width", f2(w)); E.hi.setAttribute("stroke-width", f2(Math.max(0.8, w * 0.32)));
        // speed lines: the world rushing up past a fast drop
        const sp = Math.abs(st.vy), k = o.streaks === false ? 0 : clamp((sp - 280) / 900, 0, 1), span = 520 * Math.max(0.6, s);
        if (k > 0) {
          let sd = ""; const n = 12;
          for (let i = 0; i < n; i++) { const r = ((i * 0.618) % 1), x = st.H[0] + (r - 0.5) * 260 * Math.max(0.7, s) + (i % 2 ? 1 : -1) * 34 * s, ph = ((r * 7.3 + t * sp / span) % 1), y = st.H[1] + 140 * s - ph * span, len = (50 + sp * 0.1) * (0.6 + 0.4 * r) * Math.max(0.7, s); sd += `M${f1(x)},${f1(y)} L${f1(x)},${f1(y + len)} `; }
          E.streaks.setAttribute("d", sd); E.streaks.setAttribute("opacity", f3(0.55 * k)); E.streaks.setAttribute("stroke-width", f2(1.4 + 1.6 * k));
        }
      },
      seat(o, sk, t, S) {
        const st = rdState29(o, t, S), A = rdRider29(o, S), h = (A && A.spec.height) || 1, s = st.s, hs = s * h, f0 = o.face ?? (st.wall || 1);
        if (st.through > 0.3 && st.kickW && st.kickW.kick.hide !== false) return { x: NaN, y: NaN, s };
        let face = f0, pose;
        if (st.phase === "tuck") { pose = "rope_tuck"; face = st.wall; }
        else if (st.phase === "kick") { pose = "rope_kick"; face = st.wall; }
        else if (st.phase === "back") { pose = "rope_drop"; face = st.wall; }
        else if (st.braking) pose = "rope_brake";
        else {
          const q = (((st.spin % 1) + 1) % 1);
          if (q < 0.125 || q >= 0.875) pose = "rope_drop"; else if (q < 0.375) pose = "rope_drop_front"; else if (q < 0.625) { pose = "rope_drop"; face = -f0; } else pose = "rope_drop_back";
        }
        // hang along the rope (+ a small idle sway): rotate about the HIP, so the feet origin moves round it
        const r = st.ang + (st.phase === "hang" ? 2.2 * Math.sin(t * 1.7) : 0), off = rot29([0, 46 * hs], r);
        return { x: st.H[0] + off[0], y: st.H[1] + off[1], s, face, pose, rot: r, z: (o.z ?? st.H[1] + 60 * hs) };
      },
      point(E, o, name, t, S) { const st = rdState29(o, t, S); return name === "top" ? st.T : st.H; },
    };
    Object.defineProperty(OBJ.rope_drop, "run29", { value: (o, t) => keyE29(o.run, t, 0), enumerable: false });

    // ================================================================ tower_face (B1)
    // A code glass facade (the tower's glass side), drawn over the plate: { type: "tower_face", x0, x1, y0? (0), y1? (1080), view?:
    //   "front" (the face toward the camera: storeys of glass panes, the balcony fronts as bands) | "side" (edge-on: the face line at
    //   x0, the building to the right, balcony slabs + glass balustrades jutting out to the left), floor? (storey px, 150), bay? (pane
    //   px, front view, floor × 0.9), depth? (balcony depth px, side view, floor × 0.55), scroll?: [[t, px]] | { rope: "<rope_drop
    //   id>", k?: 1 } (how far the facade has slid UP: you are dropping past it), lit? (0.3 of the panes lit warm), color? (frame
    //   #2c3540), glass? (#1d3a55), slab? (#b9b8b2), balcony?: true, blown?: { floor: n (storey index counted from the top row at
    //   scroll 0), at? } (that storey black and burnt), smash?: [{ box: [x0, y0, x1, y1], at }] (panes in the box gone: a dark hole),
    //   seed? } — drawn in the back layer (behind the actors), clipped to its box.
    function tfScroll29(o, t, S) {
      const sc = o.scroll; if (sc == null) return 0;
      if (typeof sc === "number" || Array.isArray(sc)) return kv29(sc, t, 0);
      const ob = S && S.objs.find((x) => x.o.type === "rope_drop" && x.o.id === sc.rope);
      return ob ? OBJ.rope_drop.run29(ob.o, t) * (sc.k ?? 1) : 0;
    }
    OBJ.tower_face = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, x0 = o.x0 ?? 0, x1 = o.x1 ?? 1920, y0 = o.y0 ?? 0, y1 = o.y1 ?? 1080, fl = o.floor ?? 150, side = o.view === "side", dp = o.depth ?? fl * 0.55;
        const defs = el("defs", {}, E.G), cid = uid29(id, "tfc"), cx0 = side ? x0 - dp - 40 : x0;
        el("clipPath", { id: cid }, defs).appendChild(el("rect", { x: cx0, y: y0, width: x1 - cx0, height: y1 - y0 }, null));
        E.C = el("g", { "clip-path": `url(#${cid})` }, E.G);
        const col = o.color || "#2c3540", glass = side ? shade29(o.glass || "#1d3a55", 0.85) : o.glass || "#1d3a55", slab = o.slab || "#b9b8b2";
        E.gr = grad29(defs, uid29(id, "tfg"), "linearGradient", [[0, shade29(glass, 1.35), 1], [0.55, glass, 1], [1, shade29(glass, 0.7), 1]], { x1: 0, y1: 0, x2: 1, y2: 1 });
        E.litC = grad29(defs, uid29(id, "tfl"), "linearGradient", side ? [[0, "#e2b56a", 1], [0.7, "#c98f45", 1], [1, "#8f5f2e", 1]] : [[0, "#ffe2a0", 1], [0.65, "#efb45e", 1], [1, "#b9783a", 1]], { x1: 0, y1: 0, x2: 0.25, y2: 1 });
        const nR = Math.ceil((y1 - y0) / fl) + 3, bay = o.bay ?? fl * 0.9, nB = Math.ceil((x1 - x0) / bay) + 1;
        E.rows = Array.from({ length: nR }, () => {
          const R = { g: el("g", {}, E.C), panes: [] }, sh = Math.max(7, fl * 0.075), rh = side || o.balcony === false ? 0 : fl * 0.2, ph = fl - sh - rh;
          // the glass face: panes (lit warm or reflecting the night), mullions, the slab band at each floor
          for (let j = 0; j < nB; j++) {
            const x = x0 + j * bay;
            const p = el("rect", { x: x + 3, y: 3, width: bay - 6, height: ph - 4, fill: `url(#${uid29(id, "tfg")})` }, R.g);
            const rf = el("path", { d: `M${f1(x + bay * 0.18)},${f1(ph - 6)} L${f1(x + bay * 0.5)},${f1(5)} M${f1(x + bay * 0.34)},${f1(ph - 6)} L${f1(x + bay * 0.6)},${f1(ph * 0.3)}`, stroke: "#ffffff", "stroke-width": 2, opacity: 0.12 }, R.g);
            R.panes.push({ p, rf, x });
          }
          let mu = ""; for (let j = 0; j <= nB; j++) mu += `M${f1(x0 + j * bay)},0 L${f1(x0 + j * bay)},${f1(ph)} `;
          el("path", { d: mu + `M${f1(x0)},${f1(ph)} L${f1(x1)},${f1(ph)}`, stroke: col, "stroke-width": 5, fill: "none" }, R.g);
          if (rh) {
            el("rect", { x: x0, y: ph, width: x1 - x0, height: rh, fill: "#bfe0ee", opacity: 0.32 }, R.g); // glass balustrade (face on)
            el("path", { d: `M${f1(x0)},${f1(ph + 1)} L${f1(x1)},${f1(ph + 1)}`, stroke: INK, "stroke-width": 4.4 }, R.g);
            el("path", { d: `M${f1(x0)},${f1(ph + 1)} L${f1(x1)},${f1(ph + 1)}`, stroke: "#d4dadf", "stroke-width": 2.2 }, R.g);
            let po = ""; for (let j = 0; j <= nB; j++) po += `M${f1(x0 + j * bay)},${f1(ph)} L${f1(x0 + j * bay)},${f1(ph + rh)} `;
            el("path", { d: po, stroke: "#8e979e", "stroke-width": 2 }, R.g);
          }
          el("rect", { x: x0, y: fl - sh, width: x1 - x0, height: sh, fill: side ? shade29(slab, 0.82) : slab, stroke: INK, "stroke-width": 2 }, R.g);
          if (side && o.balcony !== false) { // the balconies on the face we see edge-on: slab + glass side panel + rail, jutting out past x0
            const rh2 = fl * 0.32;
            R.bal = el("g", {}, R.g);
            el("rect", { x: x0 - dp, y: fl - sh - rh2, width: dp, height: rh2, fill: "#bfe0ee", opacity: 0.38 }, R.bal);
            el("path", { d: `M${f1(x0 - dp)},${f1(fl - sh)} L${f1(x0)},${f1(fl - sh)} L${f1(x0)},${f1(fl)} L${f1(x0 - dp + 4)},${f1(fl)} Z`, fill: slab, stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, R.bal);
            const rl = `M${f1(x0 - dp + 2)},${f1(fl - sh - rh2)} L${f1(x0)},${f1(fl - sh - rh2)} M${f1(x0 - dp + 3)},${f1(fl - sh - rh2)} L${f1(x0 - dp + 3)},${f1(fl - sh)}`;
            el("path", { d: rl, stroke: INK, "stroke-width": 4.6, "stroke-linecap": "round", fill: "none" }, R.bal);
            el("path", { d: rl, stroke: "#cfd5da", "stroke-width": 2.2, "stroke-linecap": "round", fill: "none" }, R.bal);
          }
          R.burn = el("path", { d: "M0,0", fill: "#0c0b0b", opacity: 0 }, R.g);
          return R;
        });
        if (side) el("path", { d: `M${f1(x0)},${f1(y0)} L${f1(x0)},${f1(y1)}`, stroke: INK, "stroke-width": 4 }, E.C); // the corner
        E.holes = (o.smash || []).map(() => el("rect", { fill: "#0b0d10", opacity: 0 }, E.C));
        return E;
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const x0 = o.x0 ?? 0, x1 = o.x1 ?? 1920, y0 = o.y0 ?? 0, fl = o.floor ?? 150, sc = tfScroll29(o, t, S), base = Math.floor(sc / fl), frac = sc - base * fl;
        const lit = o.lit ?? 0.3, seed = o.seed ?? 7, side = o.view === "side";
        E.rows.forEach((R, k) => {
          const gi = base + k - 1, y = y0 + (k - 1) * fl - frac;
          R.g.setAttribute("transform", `translate(0,${f1(y)})`);
          R.panes.forEach((P, j) => { const on2 = (hash(`${seed}:${gi}:${j}`) % 1000) / 1000 < lit; P.p.setAttribute("fill", on2 ? E.litC : E.gr); P.rf.setAttribute("opacity", on2 ? 0.05 : 0.12); });
          if (R.bal && o.skip) R.bal.setAttribute("opacity", o.skip.includes(gi) ? 0 : 1);
          const B = o.blown, burnt = B && B.floor === gi && t >= (B.at ?? 0);
          if (burnt) { const sh = Math.max(7, fl * 0.075), ph = fl - sh - (side ? 0 : fl * 0.2); let d = `M${f1(side ? x0 : x0)},2`; for (let x = x0; x <= x1; x += 26) d += ` L${f1(x)},${f1(2 + (hash(`b${x}`) % 7))}`; d += ` L${f1(x1)},${f1(ph)}`; for (let x = x1; x >= x0; x -= 22) d += ` L${f1(x)},${f1(ph - (hash(`c${x}`) % 9))}`; R.burn.setAttribute("d", d + " Z"); R.burn.setAttribute("opacity", 0.96); }
          else R.burn.setAttribute("opacity", 0);
        });
        (o.smash || []).forEach((m, i) => { const b = m.box, r = E.holes[i]; r.setAttribute("x", b[0]); r.setAttribute("y", b[1]); r.setAttribute("width", b[2] - b[0]); r.setAttribute("height", b[3] - b[1]); r.setAttribute("opacity", t >= (m.at ?? 0) ? 0.94 : 0); });
      },
    };

    // ================================================================ facade_blast (B1)
    // A storey of a glass tower blowing out (the suite blast seen from the rope): { type: "facade_blast", box: [x0, y0, x1, y1] (the
    //   storey's window band on screen), at, n? (glass shards, 70), fall? (px the shards fall before they fade, 900), spread? (px/s
    //   sideways, 260), toward?: false (seen from below: the shards grow as they fall toward the camera), fire?: true (flames keep
    //   burning along the band), smoke?: true, char?: true (the band stays black and burnt), size? (fireball scale, 1), seed? } —
    //   white flash along the band, fireballs bursting out of the windows, tumbling glinting shards, lingering fire + smoke. Front.
    OBJ.facade_blast = {
      make(g, o, id) {
        toFront29(g, o);
        const b = o.box || [700, 200, 1220, 300], W = b[2] - b[0], Hb = b[3] - b[1], r = rng(hash("fb29" + (o.seed ?? 0) + id)), sz = o.size ?? 1;
        const E = { G: el("g", {}, g), b, W, Hb };
        E.char = el("path", { d: "M0,0", fill: "#0d0c0c", opacity: 0 }, E.G);
        E.fires = []; E.smokes = [];
        const nf = Math.max(1, Math.round(W / 170));
        if (o.fire !== false) for (let i = 0; i < nf; i++) { const so = { x: b[0] + (i + 0.5) * W / nf, y: b[3] - 2, w: W / nf * 0.8, h: Hb * 0.95, n: 4, grow: 0.6 }; E.fires.push({ o: so, E: OBJ.fire.make(el("g", {}, E.G), so, uid29(id, "fi" + i)), d: 0.25 + r() * 0.3 }); }
        if (o.smoke !== false) for (let i = 0; i < nf; i++) { const so = { x: b[0] + (i + 0.5) * W / nf, y: b[1] + Hb * 0.3, w: Math.min(110, W / nf * 0.55), h: Hb * 3.2, n: 6, period: 3.6, drift: 60, alpha: 0.42, color: "#34302f" }; E.smokes.push({ o: so, E: OBJ.smoke.make(el("g", {}, E.G), so, uid29(id, "sm" + i)) }); }
        E.flash = el("rect", { x: b[0] - 20, y: b[1] - 10, width: W + 40, height: Hb + 20, fill: "#fff6d8", opacity: 0 }, E.G);
        const lob = (n, col, k) => Array.from({ length: n }, () => ({ c: el("circle", { r: 1, fill: col, stroke: k === 0 ? "#6e180c" : "none", "stroke-width": 2.4, opacity: 0 }, E.G), x: b[0] + r() * W, a: -Math.PI / 2 + (r() - 0.5) * 2.4, d: (0.35 + r() * 0.7) * Hb * sz, s: (0.22 + r() * 0.36) * Hb * sz * (1 - 0.15 * k), dl: r() * 0.18, k }));
        E.lobes = [...lob(Math.round(nf * 2.2), "#b8361a", 0), ...lob(Math.round(nf * 2), "#ff8a2a", 1), ...lob(Math.round(nf * 1.4), "#ffd34a", 2), ...lob(Math.round(nf * 0.8), "#fff3c8", 3)];
        E.shards = Array.from({ length: o.n ?? 70 }, () => {
          const w = (8 + r() * 26) * sz, h = w * (0.5 + r() * 0.8), k = r();
          const d = `M${f1(-w / 2)},${f1(-h / 2)} L${f1(w * (0.2 + 0.3 * r()))},${f1(-h / 2 - h * 0.2 * r())} L${f1(w / 2)},${f1(h * (0.1 + 0.4 * r()))} L${f1(-w * 0.2)},${f1(h / 2)} Z`;
          return { p: el("path", { d, fill: "#cfe8f2", stroke: "#4f7f90", "stroke-width": 1, opacity: 0 }, E.G), x: b[0] + r() * W, y: b[1] + r() * Hb, vx: (r() - 0.5) * 2 * (o.spread ?? 260), vy: -40 - r() * 300, sp: (r() - 0.5) * 1100, dl: 0.02 + r() * 0.25, k };
        });
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const a = t - (o.at ?? 0), b = E.b, W = E.W, Hb = E.Hb;
        E.fires.forEach((F) => { F.o.at = (o.at ?? 0) + F.d; OBJ.fire.draw(F.E, F.o, t, a > F.d); });
        E.smokes.forEach((F) => { F.o.at = (o.at ?? 0) + 0.35; OBJ.smoke.draw(F.E, F.o, t, a > 0.35); });
        if (o.char !== false && a >= 0) { let d = `M${f1(b[0])},${f1(b[1] + 4)}`; for (let x = b[0]; x <= b[2]; x += 24) d += ` L${f1(x)},${f1(b[1] + (hash("u" + x) % 9))}`; d += ` L${f1(b[2])},${f1(b[3])}`; for (let x = b[2]; x >= b[0]; x -= 20) d += ` L${f1(x)},${f1(b[3] - (hash("v" + x) % 8))}`; E.char.setAttribute("d", d + " Z"); E.char.setAttribute("opacity", f3(0.96 * clamp(a / 0.08, 0, 1))); }
        else E.char.setAttribute("opacity", 0);
        E.flash.setAttribute("opacity", a >= 0 && a < 0.16 ? f3(0.9 * (1 - a / 0.16)) : 0);
        E.lobes.forEach((L, i) => {
          const u = a - L.dl; if (u < 0 || u > 1.6) { L.c.setAttribute("opacity", 0); return; }
          const grow = 1 - Math.exp(-u * 8), cool = clamp((u - 0.3) / 0.8, 0, 1), cx = L.x + Math.cos(L.a) * L.d * grow * 0.7, cy = (b[1] + b[3]) / 2 + Math.sin(L.a) * L.d * grow - Hb * 0.5 * u;
          if (L.k === 0) L.c.setAttribute("fill", cool > 0.35 ? "#4a3530" : "#b8361a");
          L.c.setAttribute("cx", f1(cx)); L.c.setAttribute("cy", f1(cy)); L.c.setAttribute("r", f1(Math.max(0.5, L.s * grow * (1 + 0.4 * u))));
          L.c.setAttribute("opacity", f3(clamp(1 - cool * (1.2 + 0.4 * L.k), 0, 1)));
        });
        const G = 1500, fall = o.fall ?? 900;
        E.shards.forEach((K) => {
          const u = a - K.dl; if (u < 0) { K.p.setAttribute("opacity", 0); return; }
          const x = K.x + K.vx * u, y = K.y + K.vy * u + 0.5 * G * u * u, ang = K.sp * u, gl = Math.abs(Math.cos(ang * D2R * 1.7 + K.k * 6));
          const sc = o.toward ? 1 + 1.6 * clamp((y - K.y) / fall, 0, 1) : 1, fade = clamp(1 - (y - K.y - fall * 0.75) / (fall * 0.25), 0, 1);
          K.p.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(ang)}) scale(${f2(sc)},${f2(sc * (0.25 + 0.75 * gl))})`);
          K.p.setAttribute("fill", gl > 0.85 ? "#ffffff" : "#bfe2ee"); K.p.setAttribute("opacity", f3(fade));
        });
      },
    };

    // ================================================================ wade (B2): one water line for everybody + the ring where each body meets it
    // { type: "wade", water?: y (THE WATER LINE in stage px: every actor / crowd member whose feet are below it is cut exactly there —
    //   no per-actor sink keys; a body climbing out rises out of it, one slipping back sinks into it, a swimmer treads with the line at
    //   the neck; an actor / crowd field `water: y` overrides the line for that one, e.g. a body nearer the camera), who?: [actor
    //   keys] (default: every actor; without `water`: every actor whose own sink has edge "water"), crowds?: true | false | [crowd
    //   indices], color? (#e9e2cf foam on brown water; clear water "#f2fbff"), alpha? (0.8), wake?: true (a V of ripples when the
    //   body moves), rings?: true (slow rings spreading out) } — a foam ellipse round the body at the line, rings spreading, a wake;
    //   each ring sorts just in front of its own body. Pair with `floodwater` (the opaque water in front of a half-sunk bus) and
    //   `plunge` (the splash when a body drops in).
    function wadeList29(o, S) {
      const L = [], wm = o.water != null;
      for (const A of S.list) { const sk = A.sink || (A.do || []).map((q) => q.sink).find((q) => q && typeof q === "object"); const ok = o.who ? o.who.includes(A.key) || o.who.includes(A.who) : wm || A.water != null || (sk && typeof sk === "object" && sk.edge === "water"); if (ok) L.push({ A, wl: A.water ?? o.water }); }
      if (o.crowds !== false) S.crowds.forEach((c, ci) => { const sk = c.C.sink; if (Array.isArray(o.crowds) ? o.crowds.includes(ci) : wm || c.C.water != null || (sk && typeof sk === "object" && sk.edge === "water")) c.m.forEach((m, mi) => L.push({ c, m, ci, mi, wl: c.C.water ?? o.water })); });
      return L;
    }
    const sinkDepth29 = (sk, t) => { if (!sk) return 0; const q = typeof sk === "number" ? { depth: sk } : sk; return q.to != null ? lerp(q.depth ?? 0, q.to, smooth(seg(t, q.at || 0, (q.at || 0) + (q.dur ?? 1)))) : q.depth ?? 0.5; };
    OBJ.wade = {
      make(g, o) { return { G: el("g", {}, g), R: null }; },
      draw(E, o, t, on, S) {
        if (!E.R) return;
        const sid = S.shot.id.replace(/[^a-zA-Z0-9_-]/g, "");
        E.R.forEach((R) => {
          const it = R.it, F = it.A ? it.A.F : it.m.F, cur = it.A && it.A.cur;
          const tr = F.g.getAttribute("transform") || "", m = /translate\(([-\d.]+),([-\d.]+)\)(?:\s*rotate\([^)]*\))?\s*scale\(([-\d.]+),([-\d.]+)\)/.exec(tr);
          const hidden = (it.A && (!cur || cur.hidden)) || F.g.getAttribute("opacity") === "0" || !m;
          if (!on || hidden) { R.g.setAttribute("opacity", 0); return; }
          const x = +m[1], y = +m[2], s = Math.abs(+m[4]), f = Math.sign(+m[3]) || 1, h = F.spec.height || 1;
          let wy;
          if (it.wlFn) it.wl = it.wlFn(x, y, s, h, t); // water pass (motion 43 module 99n): a level over time / a depth over the floor / a swimmer cut at its own y
          if (it.wl != null) { // the shared water line: cut the body exactly there
            const dep = (y - it.wl) / (100 * h * s);
            applySink(F, dep > 0 ? { depth: Math.min(dep, 1.05), edge: "water" } : null, t, S.sinkDefs, it.A ? `${sid}a${it.A.key}`.replace(/[^a-zA-Z0-9_-]/g, "") : `${sid}c${it.ci}m${it.mi}`);
            if (dep <= 0.02 || dep >= 1) { R.g.setAttribute("opacity", 0); return; }
            wy = it.wl;
          } else { const sk = it.A ? cur && cur.sink : it.c.C.sink; if (!sk) { R.g.setAttribute("opacity", 0); return; } wy = y - sinkDepth29(sk, t) * 100 * h * s; }
          let vx = 0;
          if (it.A) { if (!it.A.ride) { const p = actorState(it.A, Math.max(0, t - 0.12), S.plate); if (Number.isFinite(p.x)) vx = (cur.x - p.x) / 0.12; } }
          else { const C = it.c.C, q = crowdState(C, it.m, crowdClock(C, Math.max(0, t - 0.12))); vx = (crowdState(C, it.m, crowdClock(C, t)).x - q.x) / 0.12; }
          const rx = 13 * s * h, ry = rx * 0.26, cx = x + f * 1.2 * s;
          let wk30 = 1; if (M30E(S)) for (const q of S.objs) if (q.o.type === "fuel_sheet" && q.E && q.E.rows30) for (const dy of [0, 24, 48]) { const ti = OBJ.fuel_sheet.ignAt(q.o, cx, wy + dy); if (ti != null && t > ti) wk30 = Math.min(wk30, 1 - smooth(clamp((t - ti) / 0.35, 0, 1))); } // motion 30: no foam / ripple rings on burning water
          if (wk30 <= 0.01) { R.g.setAttribute("opacity", 0); return; }
          R.g.setAttribute("opacity", f3((o.alpha ?? 0.8) * wk30)); R.o.z =(it.A && cur && cur.z != null ? cur.z : y) + 0.6;
          R.ring.setAttribute("d", `M${f1(cx - rx)},${f1(wy)} a${f1(rx)},${f1(ry)} 0 1,0 ${f1(2 * rx)},0 a${f1(rx)},${f1(ry)} 0 1,0 ${f1(-2 * rx)},0 Z`);
          R.ring.setAttribute("stroke-width", f2(Math.max(1.4, 2.2 * s)));
          R.rr.forEach((p, k) => { if (o.rings === false) { p.setAttribute("opacity", 0); return; } const u = ((t * 0.55 + k * 0.5 + R.ph) % 1), r2 = rx * (1.15 + 1.6 * u); setD29(p, `M${f1(cx - r2)},${f1(wy)} a${f1(r2)},${f1(r2 * 0.26)} 0 1,0 ${f1(2 * r2)},0 a${f1(r2)},${f1(r2 * 0.26)} 0 1,0 ${f1(-2 * r2)},0 Z`); p.setAttribute("opacity", f3((1 - u) * 0.7)); });
          if (o.wake !== false && Math.abs(vx) > 18) { const d = Math.sign(vx), k = clamp(Math.abs(vx) / 140, 0, 1), L0 = rx * (1.4 + 2.2 * k); setD29(R.wake, `M${f1(cx + d * rx * 0.9)},${f1(wy)} L${f1(cx - d * L0)},${f1(wy - ry * 1.5 * k)} M${f1(cx + d * rx * 0.9)},${f1(wy)} L${f1(cx - d * L0)},${f1(wy + ry * 2.2 * k)}`); R.wake.setAttribute("opacity", f3(0.75 * k)); R.wake.setAttribute("stroke-width", f2(Math.max(1.2, 1.8 * s))); }
          else R.wake.setAttribute("opacity", 0);
        });
      },
    };
    function wadeMount29(S, ob) {
      const o = ob.o, col = o.color || "#e9e2cf";
      ob.E.R = wadeList29(o, S).map((it, i) => {
        const Lr = layer29(S, 0), g = el("g", { opacity: 0 }, Lr.g);
        return { it, g, o: Lr.o, ph: ((i * 0.618) % 1), ring: el("path", { d: "M0,0", fill: "none", stroke: col }, g), rr: [0, 1].map(() => el("path", { d: "M0,0", fill: "none", stroke: col, "stroke-width": 1.3 }, g)), wake: pth29(g, { stroke: col, opacity: 0 }) };
      });
    }

    // ================================================================ floodwater (B2): an opaque water band in front of things
    // { type: "floodwater", y (the surface), x0? (0), x1? (1920), y1? (1080: the bottom), color? (#6b5233 brown flood; "#2c3a3a"
    //   black water), alpha? (1), z? (its draw depth: things whose feet / ground y is above z are hidden below the surface — a
    //   half-sunk bus; default y1), ripples?: true, sheen?: true } — hides the lower part of code objects behind it (a bus, a car,
    //   a shop front); people IN the water use `sink: { depth, edge: "water" }` + `wade` instead.
    OBJ.floodwater = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, defs = el("defs", {}, E.G), c = o.color || "#6b5233";
        const gid = uid29(id, "fw"); E.fill = grad29(defs, gid, "linearGradient", [[0, shade29(c, 1.22), 1], [0.08, c, 1], [1, shade29(c, 0.72), 1]], { x1: 0, y1: 0, x2: 0, y2: 1 });
        E.body = el("rect", { fill: E.fill, opacity: o.alpha ?? 1 }, E.G);
        E.edge = pth29(E.G, { stroke: shade29(c, 1.55), "stroke-width": 2.4, opacity: 0.9 });
        E.rip = pth29(E.G, { stroke: shade29(c, 1.35), "stroke-width": 1.6, opacity: 0.6 });
        return E;
      },
      draw(E, o, t, on, S) {
        adopt29(E, o, S);
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const x0 = o.x0 ?? 0, x1 = o.x1 ?? 1920, y = o.y ?? 760, y1 = o.y1 ?? 1080;
        o._z = o.z ?? y1;
        E.body.setAttribute("x", x0); E.body.setAttribute("y", f1(y)); E.body.setAttribute("width", x1 - x0); E.body.setAttribute("height", f1(y1 - y));
        let d = `M${f1(x0)},${f1(y)}`; for (let x = x0; x <= x1; x += 24) d += ` L${f1(x)},${f1(y + 1.6 * Math.sin(x * 0.05 + t * 2.2))}`; setD29(E.edge, d);
        if (o.ripples !== false) { let r = ""; for (let i = 0; i < 26; i++) { const yy = y + 8 + ((i * 0.37) % 1) * (y1 - y - 10), w = 30 + ((i * 0.61) % 1) * 90, xx = x0 + (((i * 0.713) + t * 0.02 * (1 + (i % 3))) % 1) * (x1 - x0); r += `M${f1(xx)},${f1(yy)} q${f1(w / 4)},-3 ${f1(w / 2)},0 q${f1(w / 4)},3 ${f1(w / 2)},0 `; } setD29(E.rip, r); }
      },
    };

    // ================================================================ float_debris (B2): things floating on flood water
    // { type: "float_debris", items: [{ kind: "bin"|"suitcase"|"sign"|"crate"|"tyre"|"bag"|"plank"|"ball", x, y (the water line),
    //   s? (scale, 1 ≈ a figure's units at the plate scale), color?, drift? (px/s, + = right), rot? (deg), spin? (deg/s), at? }],
    //   s? (scale for all), drift? (px/s for all, 12), bob? (px, 4), color? } — each bobs, rocks and drifts, the part below the water
    //   line hidden, a ring round it. Shop signs are plain coloured boards (NO text).
    const DEBRIS29 = {
      bin: (g, c) => { el("path", { d: "M-9,-30 L9,-30 L7.5,0 L-7.5,0 Z", fill: c || "#2f5a3a", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, g); el("path", { d: "M-10.5,-30 L10.5,-30 L10.5,-34 L-10.5,-34 Z", fill: shade29(c || "#2f5a3a", 0.8), stroke: INK, "stroke-width": 1.6 }, g); },
      suitcase: (g, c) => { el("rect", { x: -16, y: -22, width: 32, height: 22, rx: 3, fill: c || "#8a2f3a", stroke: INK, "stroke-width": 1.6 }, g); el("path", { d: "M-5,-22 L-5,-26 L5,-26 L5,-22", fill: "none", stroke: INK, "stroke-width": 1.8 }, g); el("path", { d: "M-8,-20 L-8,-2 M8,-20 L8,-2", stroke: shade29(c || "#8a2f3a", 0.7), "stroke-width": 1.4 }, g); },
      sign: (g, c) => { el("rect", { x: -34, y: -14, width: 68, height: 14, rx: 1.5, fill: c || "#d8a23a", stroke: INK, "stroke-width": 1.6 }, g); el("rect", { x: -30, y: -11, width: 60, height: 8, fill: "none", stroke: shade29(c || "#d8a23a", 0.7), "stroke-width": 1.2 }, g); },
      crate: (g, c) => { el("rect", { x: -14, y: -16, width: 28, height: 16, fill: c || "#a8794a", stroke: INK, "stroke-width": 1.6 }, g); el("path", { d: "M-14,-8 L14,-8 M-5,-16 L-5,0 M5,-16 L5,0", stroke: shade29(c || "#a8794a", 0.7), "stroke-width": 1.2 }, g); },
      tyre: (g) => { el("ellipse", { cx: 0, cy: -2, rx: 16, ry: 5, fill: "#1d1e20", stroke: INK, "stroke-width": 1.6 }, g); el("ellipse", { cx: 0, cy: -2.6, rx: 8, ry: 2.4, fill: "#5b4a35" }, g); },
      bag: (g, c) => { el("path", { d: "M-12,0 C-14,-10 -8,-16 0,-16 C8,-16 14,-10 12,0 Z M-3,-16 L-1,-21 L3,-20 L2,-16", fill: c || "#1e1f22", stroke: INK, "stroke-width": 1.4, "stroke-linejoin": "round" }, g); el("path", { d: "M-6,-11 C-4,-13 -1,-13.6 2,-13", stroke: "#5a5e66", "stroke-width": 1, fill: "none" }, g); },
      plank: (g, c) => { el("rect", { x: -38, y: -5, width: 76, height: 5, fill: c || "#9a7a52", stroke: INK, "stroke-width": 1.4 }, g); },
      ball: (g, c) => { el("circle", { cx: 0, cy: -6, r: 8, fill: c || "#e8e2d4", stroke: INK, "stroke-width": 1.4 }, g); el("path", { d: "M-8,-6 C-3,-3 3,-3 8,-6", stroke: "#c9463a", "stroke-width": 1.4, fill: "none" }, g); },
    };
    OBJ.float_debris = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), it: [] }, defs = el("defs", {}, E.G);
        (o.items || []).forEach((it, i) => {
          const cid = uid29(id, "fd" + i), cr = el("rect", { x: -4000, y: -4000, width: 8000, height: 4000 }, el("clipPath", { id: cid, clipPathUnits: "userSpaceOnUse" }, defs));
          const C = el("g", { "clip-path": `url(#${cid})` }, E.G), body = el("g", {}, C);
          (DEBRIS29[it.kind] || DEBRIS29.crate)(body, it.color || o.color);
          E.it.push({ it, cr, body, ring: el("ellipse", { fill: "none", stroke: o.foam || "#e3dac6", "stroke-width": 1.6, opacity: 0.7 }, E.G), ph: (i * 1.37) % 6.28 });
        });
        return E;
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        E.it.forEach((I) => {
          const it = I.it, s = (it.s ?? o.s ?? (S ? scaleAt(S.plate, it.y) : 1)), dr = it.drift ?? o.drift ?? 12, tt = Math.max(0, t - (it.at ?? 0));
          const x = it.x + dr * tt, bob = (o.bob ?? 4) * Math.sin(t * 1.9 + I.ph), y = it.y + bob * 0.5, rk = (it.rot ?? 0) + 6 * Math.sin(t * 1.3 + I.ph) + (it.spin ?? 0) * tt, sink = 4 * s;
          I.body.setAttribute("transform", `translate(${f1(x)},${f1(y + sink)}) rotate(${f1(rk)}) scale(${f3(s)})`);
          I.cr.setAttribute("y", f1(it.y - 4000)); I.cr.setAttribute("height", 4000 + bob * 0.3);
          I.ring.setAttribute("cx", f1(x)); I.ring.setAttribute("cy", f1(it.y)); I.ring.setAttribute("rx", f1(22 * s + 3 * Math.sin(t * 2 + I.ph))); I.ring.setAttribute("ry", f1(5 * s));
        });
      },
    };

    // ================================================================ underwater (B2)
    // { type: "underwater", color? (#123228), alpha? (0.55: the murk over the plate), haze? (0.16: a little murk over the figures),
    //   surface?: y (the bright rippling underside of the surface; omit when it is off frame), shafts? (5 light shafts from the
    //   surface, swaying), particles? (60 drifting specks), bubbles?: true | [actor keys] (a wobbling stream from each mouth),
    //   rate? (bubbles/s, 2.2), burst?: [[actor, t], …] (a big cough of bubbles: "your lungs burn"), at, until } — dark, murky, green
    //   brown; light from above; no gore.
    OBJ.underwater = {
      make(g, o, id) {
        const S = o._stage, E = { B: el("g", {}, g) }, defs = el("defs", {}, E.B), c = o.color || "#123228";
        E.F = el("g", {}, S && S.front ? S.front : g);
        E.tint = el("rect", { x: -400, y: -400, width: 2720, height: 1880, fill: c, opacity: o.alpha ?? 0.55 }, E.B);
        const sg = grad29(defs, uid29(id, "sh"), "linearGradient", [[0, "#cfe8c8", 0.42], [1, "#cfe8c8", 0]], { x1: 0, y1: 0, x2: 0, y2: 1 });
        E.shafts = Array.from({ length: o.shafts ?? 5 }, (_, i) => ({ p: el("path", { d: "M0,0", fill: sg, opacity: 0.5 }, E.B), x: 120 + ((i * 0.618) % 1) * 1680, w: 70 + ((i * 0.37) % 1) * 120, ph: i * 1.7 }));
        E.surf = pth29(E.B, { stroke: "#d8efd6", "stroke-width": 3, opacity: 0 }); E.surf2 = pth29(E.B, { stroke: "#9fcfb0", "stroke-width": 6, opacity: 0 });
        E.haze = el("rect", { x: -400, y: -400, width: 2720, height: 1880, fill: c, opacity: o.haze ?? 0.16 }, E.F);
        E.parts = pth29(E.F, { stroke: "#b9cdb0", "stroke-width": 2.6, opacity: 0.55 });
        E.bub = el("path", { d: "M0,0", fill: "none", stroke: "#e6f6ee", "stroke-width": 1.6, opacity: 0.9 }, E.F);
        E.bubHi = el("path", { d: "M0,0", fill: "#ffffff", opacity: 0.8 }, E.F);
        return E;
      },
      draw(E, o, t, on, S) {
        [E.B, E.F].forEach((x) => x.setAttribute("opacity", on ? 1 : 0)); if (!on) return;
        E.shafts.forEach((Sh) => { const top = o.surface ?? -40, sw = Math.sin(t * 0.35 + Sh.ph) * 60, x = Sh.x + sw, w = Sh.w * (0.85 + 0.15 * Math.sin(t * 0.8 + Sh.ph)), L = 1100; setD29(Sh.p, `M${f1(x - w / 2)},${f1(top)} L${f1(x + w / 2)},${f1(top)} L${f1(x + w * 1.4 + 160)},${f1(top + L)} L${f1(x + 160 - w * 0.6)},${f1(top + L)} Z`); Sh.p.setAttribute("opacity", f3(0.35 + 0.15 * Math.sin(t * 0.9 + Sh.ph * 2))); });
        if (o.surface != null) { let d = `M-200,${f1(o.surface)}`; for (let x = -200; x <= 2120; x += 30) d += ` L${x},${f1(o.surface + 5 * Math.sin(x * 0.02 + t * 1.6) + 3 * Math.sin(x * 0.051 - t * 2.3))}`; setD29(E.surf, d); setD29(E.surf2, d); E.surf.setAttribute("opacity", 0.85); E.surf2.setAttribute("opacity", 0.4); }
        let pd = ""; const np = o.particles ?? 60;
        for (let i = 0; i < np; i++) { const r1 = (i * 0.618) % 1, r2 = (i * 0.377) % 1, x = ((r1 * 1920 + t * (6 + 10 * r2)) % 2000) - 40, y = ((r2 * 1080 - t * (3 + 6 * r1) + 2000) % 1120) - 20; pd += `M${f1(x)},${f1(y)} l0.1,0.1 `; }
        setD29(E.parts, pd);
        const who = o.bubbles === false ? [] : Array.isArray(o.bubbles) ? o.bubbles : S.list.filter((A) => A.spec.kind !== "zombie").map((A) => A.key);
        let bd = "", hd = ""; const rate = o.rate ?? 2.2, life = 2.4;
        const addB = (m, tb, i, big) => { const age = t - tb; if (age < 0 || age > life) return; const r = (big ? 4 + (i % 3) * 2 : 1.6 + (i % 4) * 0.9) * (1 + age * 0.35), x = m[0] + Math.sin(age * 7 + i * 1.3) * (3 + age * 4) + (i % 2 ? 2 : -2) * age * 3, y = m[1] - age * (90 + 30 * (i % 3)) - age * age * 40; if (o.surface != null && y < o.surface) return; bd += `M${f1(x - r)},${f1(y)} a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0 Z `; hd += `M${f1(x - r * 0.35)},${f1(y - r * 0.45)} a${f1(r * 0.25)},${f1(r * 0.25)} 0 1,0 0.1,0 Z `; };
        for (const k of who) {
          const m = bodyPx29(S, k, "mouth"); if (!m) continue;
          const n = Math.ceil(life * rate) + 1, c0 = Math.floor(t * rate);
          for (let j = 0; j < n; j++) { const c = c0 - j, tb = c / rate + ((hash(k + c) % 100) / 100) * 0.3 / rate; addB(m, tb, c & 7, false); }
        }
        for (const [k, tb0] of o.burst || []) { const m = bodyPx29(S, k, "mouth"); if (!m) continue; for (let i = 0; i < 14; i++) addB([m[0] + (i % 5 - 2) * 3, m[1]], tb0 + i * 0.04, i, true); }
        setD29(E.bub, bd); setD29(E.bubHi, hd);
      },
    };

    // ================================================================ grille (B2): a steel grille across the underpass (+ cloth caught on it)
    // { type: "grille", box: [x0, y0, x1, y1], bars? (9 vertical), rails? (3 horizontal), color? (#59606a), rust? (#7a4a2a),
    //   snag?: { actor, at (caught), cut? (t: the cloth is cut — the jacket stays on the bar), bar? (x of the bar it hooks), point?
    //   ("back"), color? (the cloth; default the actor's jacket colour) } } — the bars (round, highlighted), rails, bolts, a little
    //   rust; the snag = a stretched twist of cloth from the bar to the actor's back, after `cut` a limp jacket hanging on the bar,
    //   swaying. Swap the actor to a no-jacket variant at `cut` (two actor copies: hide / show).
    OBJ.grille = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, b = o.box || [1300, 120, 1700, 960], nb = o.bars ?? 9, nr = o.rails ?? 3, col = o.color || "#59606a";
        let bars = "", rails = "", bolts = "";
        for (let i = 0; i < nb; i++) { const x = lerp(b[0], b[2], (i + 0.5) / nb); bars += `M${f1(x)},${f1(b[1])} L${f1(x)},${f1(b[3])} `; }
        for (let j = 0; j < nr; j++) { const y = lerp(b[1], b[3], (j + 0.5) / nr); rails += `M${f1(b[0])},${f1(y)} L${f1(b[2])},${f1(y)} `; for (let i = 0; i < nb; i++) { const x = lerp(b[0], b[2], (i + 0.5) / nb); bolts += `M${f1(x - 3)},${f1(y)} a3,3 0 1,0 6,0 a3,3 0 1,0 -6,0 Z `; } }
        const frame = `M${f1(b[0])},${f1(b[1])} L${f1(b[2])},${f1(b[1])} L${f1(b[2])},${f1(b[3])} L${f1(b[0])},${f1(b[3])} Z`;
        el("path", { d: rails + frame, fill: "none", stroke: INK, "stroke-width": 14, "stroke-linejoin": "round" }, E.G);
        el("path", { d: rails + frame, fill: "none", stroke: col, "stroke-width": 9, "stroke-linejoin": "round" }, E.G);
        el("path", { d: bars, fill: "none", stroke: INK, "stroke-width": 11, "stroke-linecap": "butt" }, E.G);
        el("path", { d: bars, fill: "none", stroke: col, "stroke-width": 6.5 }, E.G);
        el("path", { d: bars, fill: "none", stroke: shade29(col, 1.6), "stroke-width": 1.6, transform: "translate(-1.6,0)", opacity: 0.8 }, E.G);
        el("path", { d: bolts, fill: shade29(col, 0.8), stroke: INK, "stroke-width": 1.2 }, E.G);
        if (o.rust !== false) { let rd = ""; const r = rng(hash("gr29" + id)); for (let i = 0; i < 18; i++) { const x = lerp(b[0], b[2], r()), y = lerp(b[1], b[3], r()); rd += `M${f1(x)},${f1(y)} l${f1(2 + r() * 3)},${f1(6 + r() * 14)} `; } el("path", { d: rd, stroke: o.rust || "#7a4a2a", "stroke-width": 2.4, opacity: 0.65, fill: "none" }, E.G); }
        if (o.snag) { const S = o._stage; E.sn = el("g", {}, S && S.front ? S.front : g); E.cloth = el("path", { d: "M0,0", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, E.sn); E.fold = pth29(E.sn, { stroke: "#c9d6ea", "stroke-width": 1.6, opacity: 0.55 }); }
        return E;
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (E.sn) E.sn.setAttribute("opacity", 0);
        if (!on || !o.snag) return;
        const N = o.snag, A = S.actors[N.actor]; if (!A || t < (N.at ?? 0)) return;
        const b = o.box || [1300, 120, 1700, 960], nb = o.bars ?? 9, jc = ((A.spec.body || []).find((q) => q.type === "jacket") || {}).color, col = N.color || jc || "#1d2740";
        let bx = N.bar; if (bx == null) { const p0 = bodyPx29(S, N.actor, N.point || "back", N.at) || [b[0], (b[1] + b[3]) / 2]; let best = b[0], bd = 1e9; for (let i = 0; i < nb; i++) { const x = lerp(b[0], b[2], (i + 0.5) / nb); if (Math.abs(x - p0[0]) < bd) { bd = Math.abs(x - p0[0]); best = x; } } bx = best; }
        const hookY = (bodyPx29(S, N.actor, N.point || "back", N.at) || [0, (b[1] + b[3]) / 2])[1];
        E.sn.setAttribute("opacity", 1); E.cloth.setAttribute("fill", col);
        if (N.cut == null || t < N.cut) {
          const p = bodyPx29(S, N.actor, N.point || "back"); if (!p) { E.sn.setAttribute("opacity", 0); return; }
          const s = (A.cur.rideS || A.cur.sNow || 1), w = 12 * s, k = [bx, hookY], dx = p[0] - k[0], dy = p[1] - k[1], L = Math.hypot(dx, dy) || 1, n = [-dy / L * w, dx / L * w], m = [(k[0] + p[0]) / 2 + Math.sin(t * 9) * 2, (k[1] + p[1]) / 2];
          setD29(E.cloth, `M${P29([k[0] - 4, k[1] - 6])} Q${P29([m[0] + n[0] * 0.3, m[1] + n[1] * 0.3])} ${P29([p[0] + n[0], p[1] + n[1]])} L${P29([p[0] - n[0], p[1] - n[1]])} Q${P29([m[0] - n[0] * 0.3, m[1] - n[1] * 0.3])} ${P29([k[0] + 4, k[1] + 6])} Z`);
          setD29(E.fold, `M${P29(k)} Q${P29(m)} ${P29(p)}`);
        } else {
          // the jacket left on the bar: limp, two sleeves hanging, swaying in the murk
          const s = (A.cur && (A.cur.rideS || A.cur.sNow)) || 1, sw = Math.sin((t - N.cut) * 1.3) * 6 * s, x = bx, y = hookY, W = 13 * s, Hh = 30 * s;
          setD29(E.cloth, `M${f1(x - 3)},${f1(y - 4)} L${f1(x + 3)},${f1(y - 4)} L${f1(x + W + sw)},${f1(y + 4)} L${f1(x + W * 0.9 + sw * 1.4)},${f1(y + Hh)} L${f1(x + W * 0.3 + sw * 1.5)},${f1(y + Hh * 0.92)} L${f1(x - W * 0.3 + sw * 1.5)},${f1(y + Hh)} L${f1(x - W * 0.9 + sw * 1.3)},${f1(y + Hh * 0.95)} L${f1(x - W + sw)},${f1(y + 4)} Z`);
          setD29(E.fold, `M${f1(x)},${f1(y)} L${f1(x + sw * 1.4)},${f1(y + Hh * 0.9)}`);
        }
      },
    };

    // ================================================================ stair_core (B3): the service stair cut open — the Day 30 mass kill
    // { type: "stair_core", id, x0, x1 (the shaft's inner walls), y0 (the floor line of landing 0, the lowest shown), storey? (px floor
    //   to floor, 220), levels? (5: landings 0 … levels, one flight per storey, zig-zagging), start? ("left": the side of landing 0),
    //   landing? (px, 0.2 × the width), slab? (px, storey × 0.075), risers? (16), wall? (px, 46), s? (figure scale px/unit; default
    //   storey ÷ 171: a 3 m storey), color? (#a29d95 concrete), back? (#5d5a56), rail? (#3b4046), door? (#6c7177), doors?: true,
    //   lamps?: true, below?: true (one more flight going down out of the frame), above?: true,
    //   drop?: { at, from (the landing that stays below), to (the landing that stays above): flights from … to−1 and the landings
    //   between break into slabs and fall, slabs? (3 per flight), blast?: [x, y] (the charge: an explosion there at `at`), pile? (y
    //   the rubble comes to rest on; default landing `from`'s floor), dust? (s the cloud hangs, 7), size? (dust scale, 1) }, seed? }
    //   The dead ON the stair: a crowd with `on: "<core id>"` + `flights?: [i, …]` (default all) + `u?: [0.04, 0.72]` (the part of
    //   each flight they stand on) + `climb?` (px/s up the stair: they shamble up and turn at each landing) — the core places and
    //   draws them (the crowd's own area / go are ignored). On a falling flight they fall with their slab, tumble off and vanish into
    //   the dust. Actors: `ride: "<id>", seat: "f<i>:<u>"` (flight i at u, facing up it; rideFace -1 = down) or "l<i>:<u>" (landing i,
    //   u 0 = the wall … 1 = the stair edge). Layers: the core is drawn behind the figures; the dust in front.
    function scGeo29(o) {
      const x0 = o.x0 ?? 560, x1 = o.x1 ?? 1360, W = x1 - x0, H = o.storey ?? 220, lv = o.levels ?? 5, lw = o.landing ?? W * 0.2, sl = o.slab ?? H * 0.075;
      const y0 = o.y0 ?? 1000, nR = o.risers ?? 16, s = o.s ?? H / 171, st0 = o.start === "right" ? 1 : 0;
      const sideOf = (i) => (((i + st0) % 2) + 2) % 2 === 0 ? -1 : 1; // -1 = the landing is on the left wall
      const yL = (i) => y0 - i * H, edge = (i) => (sideOf(i) < 0 ? x0 + lw : x1 - lw);
      const fl = (i) => ({ xa: edge(i), ya: yL(i), xb: edge(i + 1), yb: yL(i + 1) });
      return { x0, x1, W, H, lv, lw, sl, y0, nR, s, sideOf, yL, edge, fl };
    }
    // the feet on flight i at u (snapped to a tread), facing up it
    function scFeet29(G, i, u) {
      const F = G.fl(i), k = clamp(Math.floor(u * G.nR), 0, G.nR - 1), run = (F.xb - F.xa) / G.nR, rise = G.H / G.nR;
      return { x: F.xa + (k + 0.5) * run, y: F.ya - (k + 1) * rise + 0.5, face: F.xb > F.xa ? 1 : -1 };
    }
    // the pieces that fall (flights from … to−1 cut into `slabs`, landings between): polygon points + centroid + timing
    function scPieces29(o, G) {
      if (o._pc29) return o._pc29;
      const D = o.drop; if (!D) return (o._pc29 = []);
      const r = rng(hash("sc29" + (o.seed ?? 0) + (o.id || ""))), np = D.slabs ?? 3, pc = [], rise = G.H / G.nR, th = G.sl * 1.25, s = G.s;
      const blastY = D.blast ? D.blast[1] : G.yL(Math.round((D.from + D.to) / 2));
      const g = 9.8 * MU29 * s, pileY = D.pile ?? G.yL(D.from);
      for (let i = D.from; i < D.to; i++) {
        const F = G.fl(i), dir = Math.sign(F.xb - F.xa);
        for (let j = 0; j < np; j++) {
          const k0 = Math.round(j * G.nR / np), k1 = Math.round((j + 1) * G.nR / np), run = (F.xb - F.xa) / G.nR, pts = [];
          pts.push([F.xa + k0 * run, F.ya - k0 * rise + th + 3 * (r() - 0.5)]);
          for (let k = k0; k < k1; k++) { pts.push([F.xa + k * run, F.ya - (k + 1) * rise]); pts.push([F.xa + (k + 1) * run, F.ya - (k + 1) * rise]); }
          pts.push([F.xa + k1 * run + dir * 2, F.ya - k1 * rise + th * 0.4]);
          for (let q = 3; q >= 1; q--) { const u = q / 4; pts.push([lerp(F.xa + k0 * run, F.xa + k1 * run, u) + (r() - 0.5) * 3, lerp(F.ya - k0 * rise, F.ya - k1 * rise, u) + th + (r() - 0.5) * 6]); }
          const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
          pc.push({ kind: "f", i, u0: k0 / G.nR, u1: k1 / G.nR, pts, c, rail: true });
        }
      }
      for (let i = D.from + 1; i < D.to; i++) {
        const sd = G.sideOf(i), xw = sd < 0 ? G.x0 : G.x1, xe = G.edge(i), y = G.yL(i), pts = [[xw, y], [xe, y], [xe + sd * 3, y + G.sl], [xw, y + G.sl + 2]];
        pc.push({ kind: "l", i, pts, c: [(xw + xe) / 2, y + G.sl / 2] });
      }
      // release order: the slabs nearest the charge go first; then fall with gravity, turning, onto the rubble pile
      const order = pc.map((p, k) => k).sort((a, b) => Math.abs(pc[a].c[1] - blastY) - Math.abs(pc[b].c[1] - blastY));
      order.forEach((k, n) => { const p = pc[k]; p.d = 0.06 + Math.abs(p.c[1] - blastY) / G.H * 0.16 + r() * 0.08; p.vx = ((G.x0 + G.x1) / 2 - p.c[0]) * 0.12 + (r() - 0.5) * 50; p.w = (r() - 0.5) * 260; p.g = g; });
      const byLand = pc.map((p, k) => ({ k, tl: p.d + Math.sqrt(Math.max(0, 2 * (pileY - p.c[1])) / g) })).sort((a, b) => a.tl - b.tl);
      byLand.forEach((q, n) => { const p = pc[q.k]; p.restY = pileY - G.sl * 0.6 - n * G.sl * 0.42 - (r() * G.sl * 0.5); p.restR = (r() - 0.5) * 50; p.tl = p.d + Math.sqrt(Math.max(1, 2 * (p.restY - p.c[1])) / g); });
      return (o._pc29 = pc);
    }
    // a piece's rigid motion at shot time t: { c (centre now), r (deg) }
    function scPieceAt29(o, p, t) {
      const D = o.drop, tau = t - (D.at ?? 0) - p.d;
      if (tau < 0) { const sh = t >= (D.at ?? 0) ? 1.6 * Math.sin(t * 61 + p.c[0]) : 0; return { c: [p.c[0] + sh, p.c[1]], r: 0, tau }; }
      const tl = p.tl - p.d;
      if (tau < tl) return { c: [p.c[0] + p.vx * tau, Math.min(p.restY, p.c[1] + 0.5 * p.g * tau * tau)], r: lerp(0, p.restR, tau / tl) + p.w * 0.05 * Math.sin(tau * 3), tau };
      const q = tau - tl;
      return { c: [p.c[0] + p.vx * tl, p.restY - 12 * Math.exp(-7 * q) * Math.abs(Math.sin(11 * q))], r: p.restR + 4 * Math.exp(-6 * q) * Math.sin(14 * q), tau };
    }
    const scMove29 = (pc, P, q) => { const v = rot29([q[0] - pc.c[0], q[1] - pc.c[1]], P.r); return [P.c[0] + v[0], P.c[1] + v[1]]; };
    // which piece carries a point on flight i at u / on landing i (null = it stays)
    function scCarrier29(o, G, kind, i, u) {
      const pc = scPieces29(o, G);
      return pc.find((p) => p.kind === kind && p.i === i && (kind === "l" || (u >= p.u0 - 1e-6 && u <= p.u1 + 1e-6))) || null;
    }
    // bound crowd: the members' path parameter v (flight index + u) at time t
    function scMember29(o, G, C, j, n, t) {
      const fls = C.flights || Array.from({ length: G.lv }, (_, i) => i), nf = fls.length, [ua, ub] = C.u || [0.04, 0.72];
      const per = Math.ceil(n / nf), q = Math.floor(j / nf), fi = fls[j % nf], jit = ((hash(`${C.seed ?? 0}:${j}`) % 1000) / 1000 - 0.5) * 0.5;
      let v = fi + ua + (ub - ua) * clamp((q + 0.5 + jit) / per, 0, 1);
      if (C.climb) { const F = G.fl(fi), v0 = v; v += (C.climb * Math.max(0, t - (C.climbAt ?? 0))) / Math.abs(F.xb - F.xa); v = Math.min(v, G.lv - 0.02);
        const D = o.drop; if (D && v0 < D.from && v >= D.from - 0.04) { const tA = (D.at ?? 0) + 0.1, vA = Math.min(v0 + (C.climb * Math.max(0, tA - (C.climbAt ?? 0))) / Math.abs(F.xb - F.xa), G.lv - 0.02); if (t >= tA && vA < D.from) v = Math.min(v, D.from - 0.05 - ((hash(`b${j}`) % 100) / 100) * 0.25); } }
      return v;
    }
    OBJ.stair_core = {
      make(g, o, id) {
        const G = scGeo29(o), E = { G: el("g", {}, g), id }, defs = el("defs", {}, E.G), r = rng(hash("scm" + (o.seed ?? 0)));
        const conc = o.color || "#a29d95", back = o.back || "#5d5a56", rail = o.rail || "#3b4046", door = o.door || "#6c7177";
        const yTop = G.yL(G.lv) - G.H * 1.2, yBot = G.y0 + G.H * 1.3;
        // back wall (formwork lines) + the cut side walls with the floor slabs through them
        el("rect", { x: G.x0, y: yTop, width: G.W, height: yBot - yTop, fill: back }, E.G);
        let fw = ""; for (let y = yTop; y < yBot; y += G.H / 5) fw += `M${f1(G.x0)},${f1(y)} L${f1(G.x1)},${f1(y)} `; for (let x = G.x0 + G.W / 7; x < G.x1; x += G.W / 7) fw += `M${f1(x)},${f1(yTop)} L${f1(x)},${f1(yBot)} `;
        el("path", { d: fw, stroke: shade29(back, 0.82), "stroke-width": 1.4, fill: "none", opacity: 0.6 }, E.G);
        const wl = o.wall ?? 46;
        for (const xw of [G.x0 - wl, G.x1]) { el("rect", { x: xw, y: yTop, width: wl, height: yBot - yTop, fill: shade29(conc, 0.86), stroke: INK, "stroke-width": 3 }, E.G); let h = ""; for (let y = yTop + 10; y < yBot; y += 26) h += `M${f1(xw + 4)},${f1(y + 14)} L${f1(xw + wl - 4)},${f1(y)} `; el("path", { d: h, stroke: shade29(conc, 0.68), "stroke-width": 1.4, fill: "none" }, E.G); }
        const lvMin = o.below === false ? 0 : -1, lvMax = o.above === false ? G.lv : G.lv + 1;
        for (let i = lvMin; i <= lvMax; i++) for (const xw of [G.x0 - wl, G.x1]) el("rect", { x: xw - 2, y: G.yL(i), width: wl + 4, height: G.sl, fill: conc, stroke: INK, "stroke-width": 2 }, E.G);
        // doors + lamps on the back wall over each landing (plain steel doors: no numbers)
        const lamp = grad29(defs, uid29(id, "lp"), "radialGradient", [[0, "#ffe9b0", 0.8], [1, "#ffe9b0", 0]]);
        for (let i = lvMin; i <= lvMax; i++) {
          const sd = G.sideOf(i), xc = sd < 0 ? G.x0 + G.lw * 0.5 : G.x1 - G.lw * 0.5, dw = Math.min(G.lw * 0.66, 64 * G.s), dh = 120 * G.s, y = G.yL(i);
          if (o.doors !== false) { el("rect", { x: xc - dw / 2 - 4, y: y - dh - 4, width: dw + 8, height: dh + 4, fill: shade29(door, 0.6), stroke: INK, "stroke-width": 2.2 }, E.G); el("rect", { x: xc - dw / 2, y: y - dh, width: dw, height: dh, fill: door, stroke: INK, "stroke-width": 1.6 }, E.G); el("path", { d: `M${f1(xc - dw * 0.38)},${f1(y - dh * 0.48)} L${f1(xc + dw * 0.3)},${f1(y - dh * 0.48)}`, stroke: "#c3c7cb", "stroke-width": 3, "stroke-linecap": "round" }, E.G); }
          if (o.lamps !== false) { el("ellipse", { cx: xc, cy: y - dh - 22 * G.s, rx: 34 * G.s, ry: 22 * G.s, fill: lamp }, E.G); el("rect", { x: xc - 7 * G.s, y: y - dh - 26 * G.s, width: 14 * G.s, height: 8 * G.s, rx: 3, fill: "#f5e7bd", stroke: INK, "stroke-width": 1.4 }, E.G); }
        }
        // the stair: landings + flights (+ the far-side rail), each element its own group so a falling one can move
        const pcs = scPieces29(o, G), falls = (kind, i) => pcs.some((p) => p.kind === kind && p.i === i);
        const D = o.drop, rise = G.H / G.nR, th = G.sl * 1.25;
        const flightD = (F, k0, k1) => { const run = (F.xb - F.xa) / G.nR; let d = `M${f1(F.xa + k0 * run)},${f1(F.ya - k0 * rise)}`; for (let k = k0; k < k1; k++) d += ` L${f1(F.xa + k * run)},${f1(F.ya - (k + 1) * rise)} L${f1(F.xa + (k + 1) * run)},${f1(F.ya - (k + 1) * rise)}`; return d + ` L${f1(F.xa + k1 * run)},${f1(F.ya - k1 * rise + th)} L${f1(F.xa + k0 * run)},${f1(F.ya - k0 * rise + th)} Z`; };
        const railD = (F, k0, k1) => { const run = (F.xb - F.xa) / G.nR, hR = 52 * G.s; let d = `M${f1(F.xa + (k0 + 0.5) * run)},${f1(F.ya - (k0 + 0.5) * rise - hR)} L${f1(F.xa + (k1 - 0.5) * run)},${f1(F.ya - (k1 - 0.5) * rise - hR)} `; for (let k = k0; k < k1; k += 3) d += `M${f1(F.xa + (k + 0.5) * run)},${f1(F.ya - (k + 1) * rise)} L${f1(F.xa + (k + 0.5) * run)},${f1(F.ya - (k + 0.5) * rise - hR)} `; return d; };
        const drawRail = (par, d) => { el("path", { d, stroke: INK, "stroke-width": Math.max(3, 4.6 * G.s), fill: "none", "stroke-linecap": "round" }, par); el("path", { d, stroke: rail === "#3b4046" ? "#9aa2a8" : rail, "stroke-width": Math.max(1.4, 2.2 * G.s), fill: "none", "stroke-linecap": "round" }, par); };
        E.fixed = el("g", {}, E.G);
        for (let i = lvMin; i <= lvMax; i++) {
          const sd = G.sideOf(i), xw = sd < 0 ? G.x0 : G.x1, xe = G.edge(i), y = G.yL(i);
          const broken = D && (i === D.from || i === D.to);
          if (!falls("l", i)) el("path", { d: `M${f1(xw)},${f1(y)} L${f1(xe)},${f1(y)} L${f1(xe + sd * 3)},${f1(y + G.sl)} L${f1(xw)},${f1(y + G.sl + 2)} Z`, fill: conc, stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, E.fixed);
          if (i < lvMax && !falls("f", i)) { const F = G.fl(i); drawRail(E.fixed, railD(F, 0, G.nR)); el("path", { d: flightD(F, 0, G.nR), fill: conc, stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, E.fixed); }
          if (broken) { const e = G.edge(i), sd2 = G.sideOf(i); E.stubs = E.stubs || []; E.stubs.push(el("path", { d: `M${f1(e)},${f1(y)} l${f1(-sd2 * 6)},${f1(G.sl * 0.4)} l${f1(sd2 * 8)},${f1(G.sl * 0.3)} l${f1(-sd2 * 5)},${f1(G.sl * 0.5)}`, stroke: INK, "stroke-width": 2.4, fill: "none", opacity: 0 }, E.fixed)); }
        }
        // the whole flights / landings that will fall, shown until they break (no seams before the drop)
        E.whole = el("g", {}, E.G);
        for (const p of pcs) if (p.kind === "f" && p.u0 === 0) { const F = G.fl(p.i); drawRail(E.whole, railD(F, 0, G.nR)); el("path", { d: flightD(F, 0, G.nR), fill: conc, stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, E.whole); }
        for (const p of pcs) if (p.kind === "l") el("path", { d: polyD(p.pts), fill: conc, stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, E.whole);
        E.pieces = pcs.map((p) => {
          const gp = el("g", { opacity: 0 }, E.G);
          if (p.kind === "f") { const F = G.fl(p.i), k0 = Math.round(p.u0 * G.nR), k1 = Math.round(p.u1 * G.nR); drawRail(gp, railD(F, k0, k1)); }
          el("path", { d: polyD(p.pts), fill: conc, stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, gp);
          el("path", { d: `M${P29(p.pts[0])} L${P29(p.c)}`, stroke: shade29(conc, 0.7), "stroke-width": 1.4, fill: "none" }, gp);
          return { p, g: gp };
        });
        E.rubble = el("path", { d: "M0,0", fill: shade29(conc, 0.78), stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round", opacity: 0 }, E.G);
        // dust (front): the charge's burst + the huge cloud billowing up from the pile; chips flying
        const S = o._stage; E.F = el("g", {}, S && S.front ? S.front : g);
        const du = grad29(defs, uid29(id, "du"), "radialGradient", [[0, "#bdb3a4", 0.95], [0.55, "#b0a698", 0.7], [1, "#a89e90", 0]]);
        const dcid = uid29(id, "dc"); el("clipPath", { id: dcid }, defs).appendChild(el("rect", { x: G.x0 - wl * 0.6, y: yTop, width: G.W + wl * 1.2, height: yBot - yTop }, null));
        const Fd = el("g", { "clip-path": `url(#${dcid})` }, E.F);
        E.chips = Array.from({ length: 26 }, () => { const w = (4 + r() * 9) * G.s; return { p: el("path", { d: `M${f1(-w)},${f1(-w * 0.5)} L${f1(w * 0.8)},${f1(-w * 0.7)} L${f1(w)},${f1(w * 0.4)} L${f1(-w * 0.6)},${f1(w * 0.6)} Z`, fill: r() < 0.5 ? conc : shade29(conc, 0.6), stroke: INK, "stroke-width": 1.2, opacity: 0 }, Fd), vx: (r() - 0.5) * 700, vy: -120 - r() * 420, sp: (r() - 0.5) * 900 }; });
        E.puffs = Array.from({ length: 44 }, (_, i) => ({ c: el("circle", { r: 1, fill: du, opacity: 0 }, Fd), i, a: r(), b: r(), cc: r() }));
        if (D && D.blast) { const xo = { x: D.blast[0], y: D.blast[1], at: D.at ?? 0, size: D.blastSize ?? G.H * 0.55, debris: 10, smoke: 2.5, seed: o.seed ?? 3, front: false }; E.xp = { o: xo, E: OBJ.explosion.make(el("g", {}, Fd), xo) }; }
        return E;
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); E.F.setAttribute("opacity", on ? 1 : 0);
        if (E.xp) OBJ.explosion.draw(E.xp.E, E.xp.o, t, on);
        if (!on) return;
        const G = scGeo29(o), D = o.drop, pcs = scPieces29(o, G), at = D ? D.at ?? 0 : 1e9;
        const broke = D && t >= at + Math.min(...pcs.map((p) => p.d), 9);
        E.whole.setAttribute("opacity", broke ? 0 : 1);
        (E.stubs || []).forEach((p) => p.setAttribute("opacity", broke ? 1 : 0));
        E.pieces.forEach((Pc) => { if (!broke) { Pc.g.setAttribute("opacity", 0); return; } const P = scPieceAt29(o, Pc.p, t); Pc.g.setAttribute("opacity", 1); Pc.g.setAttribute("transform", `translate(${f1(P.c[0])},${f1(P.c[1])}) rotate(${f1(P.r)}) translate(${f1(-Pc.p.c[0])},${f1(-Pc.p.c[1])})`); });
        // the rubble mound grows under the landed slabs
        const pileY = D ? D.pile ?? G.yL(D.from) : 0;
        if (D && broke) { const tau = t - at, landed = pcs.filter((p) => tau > p.tl).length, hh = landed * G.sl * 0.42 * clamp(tau - Math.min(...pcs.map((p) => p.tl)), 0, 1); if (hh > 1) { let d = `M${f1(G.x0)},${f1(pileY + 2)}`; for (let k = 0; k <= 12; k++) { const x = lerp(G.x0, G.x1, k / 12), bump = Math.sin(k * 1.9 + 1) * 0.25 + 0.75 * Math.sin(Math.PI * k / 12); d += ` L${f1(x)},${f1(pileY - hh * bump - (hash("rb" + k) % 7))}`; } E.rubble.setAttribute("d", d + ` L${f1(G.x1)},${f1(pileY + 2)} Z`); E.rubble.setAttribute("opacity", 1); } else E.rubble.setAttribute("opacity", 0); }
        else E.rubble.setAttribute("opacity", 0);
        // the dead bound to the stair: placed, posed, carried down by their slab and lost in the dust
        for (const c of S.crowds) {
          const C = c.C; if (C.on !== o.id) continue;
          const z = C.kind === "zombie", n = c.m.length, sB = G.s * (C.scale || 1);
          c.m.forEach((m, j) => {
            const tz = crowdClock(C, t), v = scMember29(o, G, C, j, n, tz), fi = Math.min(G.lv - 1, Math.floor(v)), u = v - fi, ft = scFeet29(G, fi, u), face = C.face === "down" ? -ft.face : ft.face;
            let pose, x = ft.x, y = ft.y, rot = 0, alpha = 1;
            const moving = C.climb && v - scMember29(o, G, C, j, n, crowdClock(C, Math.max(0, t - 0.1))) > 1e-4;
            if (moving) { const F = G.fl(fi); pose = CYCLE.shamble(v * Math.abs(F.xb - F.xa) / strideAt("shamble", sB) + m.ph); }
            else { const sw = Math.sin((tz / m.per) * 2 * Math.PI + m.ph); pose = POSE.z_stand(); pose.sway = 2.4 * sw; pose.ht = 6; pose.arms = [{ a: 70 + 6 * sw, e: -8 }, { a: 64 - 6 * sw, e: -12 }]; if (!z) pose = POSE.stand(); }
            const pc = D && scCarrier29(o, G, "f", fi, u);
            if (pc && broke) {
              const tRel = at + pc.d, vR = scMember29(o, G, C, j, n, crowdClock(C, tRel)), fR = Math.min(G.lv - 1, Math.floor(vR)), q = scFeet29(G, fR, vR - fR), P = scPieceAt29(o, pc, t), tau = P.tau;
              if (tau >= 0) {
                const sep = Math.max(0, tau - 0.12), sd = (m.ph * 7) % 1 < 0.5 ? -1 : 1, p0 = scMove29(pc, P, [q.x, q.y]);
                x = p0[0] + sd * 40 * sB * sep; y = Math.min(p0[1] + 0.5 * pc.g * 0.25 * sep * sep, pileY + 30); rot = P.r + sd * 160 * sep * sep;
                pose = POSE.z_slip(); alpha = clamp(1 - (tau - (pc.tl - pc.d) + 0.3) / 0.35, 0, 1);
              }
            }
            m.cy = y + 0.5;
            draw(m.F, { x, y, s: sB, face, pose, expr: z ? "zombie" : "scared", t: tz, alpha, noShadow: !!rot });
            if (rot) m.F.g.setAttribute("transform", m.F.g.getAttribute("transform").replace(" scale(", ` rotate(${f1(rot)}) scale(`));
            m.F.g.setAttribute("opacity", f3(alpha));
          });
        }
        // dust + chips
        const tau = t - at, life = D ? D.dust ?? 4.5 : 0, sz = D ? D.size ?? 1 : 1, bp = D && D.blast ? D.blast : [(G.x0 + G.x1) / 2, D ? G.yL(Math.round((D.from + D.to) / 2)) : 0];
        const land0 = D ? Math.min(...pcs.map((p) => p.tl)) : 0;
        E.chips.forEach((K) => { if (!D || tau < 0 || tau > 2.4) { K.p.setAttribute("opacity", 0); return; } const x = bp[0] + K.vx * tau * G.s, y = Math.min(bp[1] + (K.vy * tau + 0.5 * 9.8 * MU29 * G.s * tau * tau) * G.s, pileY); K.p.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(K.sp * tau)})`); K.p.setAttribute("opacity", y >= pileY ? f3(clamp(1 - (tau - 1.6) / 0.8, 0, 1)) : 1); });
        E.puffs.forEach((Pf) => {
          if (!D || tau < 0) { Pf.c.setAttribute("opacity", 0); return; }
          let x, y, rr, al;
          if (Pf.i < 10) { const u = tau - Pf.i * 0.015, ang = Pf.a * 6.283; if (u < 0) { Pf.c.setAttribute("opacity", 0); return; } const k = 1 - Math.exp(-3 * u); x = bp[0] + Math.cos(ang) * G.H * 0.9 * k * sz; y = bp[1] + Math.sin(ang) * G.H * 0.5 * k - G.H * 0.15 * u; rr = G.H * (0.18 + 0.5 * Math.sqrt(u)) * sz; al = 0.85 * clamp(u / 0.1, 0, 1) * clamp(1 - (u - life * 0.3) / 1.6, 0, 1); }
          else { const u = tau - land0 - (Pf.i - 10) * 0.035; if (u < 0) { Pf.c.setAttribute("opacity", 0); return; } const k = 1 - Math.exp(-0.9 * u), lift = (0.6 + 3.2 * Pf.b) * G.H * k * sz; x = lerp(G.x0 + G.W * 0.06, G.x1 - G.W * 0.06, Pf.a) + Math.sin(u * 0.7 + Pf.cc * 6) * 20 + (Pf.cc - 0.5) * 80 * k; y = pileY - G.H * 0.1 - lift; rr = G.H * (0.25 + 0.75 * Math.sqrt(k)) * (0.7 + 0.5 * Pf.cc) * sz; al = 0.8 * clamp(u / 0.25, 0, 1) * clamp(1 - (u - life * 0.55) / (life * 0.45), 0, 1); y += G.H * 0.35 * smooth(clamp((u - life * 0.5) / (life * 0.5), 0, 1)); }
          Pf.c.setAttribute("cx", f1(x)); Pf.c.setAttribute("cy", f1(y)); Pf.c.setAttribute("r", f1(rr)); Pf.c.setAttribute("opacity", f3(al));
        });
      },
      seat(o, sk, t, S) {
        const G = scGeo29(o), m = /^([fl])(-?\d+)(?::([\d.]+))?$/.exec(String(sk || "f0:0.3")) || [0, "f", "0", "0.3"], kind = m[1], i = +m[2], u = m[3] != null ? +m[3] : 0.4;
        let x, y, face = 1;
        if (kind === "f") { const ft = scFeet29(G, i, u); x = ft.x; y = ft.y; face = ft.face; }
        else { const sd = G.sideOf(i), xw = sd < 0 ? G.x0 : G.x1, xe = G.edge(i); x = lerp(xw + sd * 0.0, xe, clamp(u, 0.05, 0.95)); y = G.yL(i); face = -sd; }
        let rot = 0;
        const pc = o.drop && scCarrier29(o, G, kind, i, u);
        if (pc) { const P = scPieceAt29(o, pc, t); if (P.tau >= 0) { const q = scMove29(pc, P, [x, y]); x = q[0]; y = q[1]; rot = P.r; } }
        return { x, y, s: G.s, face, z: y + 0.5, rot, pose: "stand" };
      },
      point(E, o, name) { const G = scGeo29(o), m = /^l(-?\d+)$/.exec(String(name || "")); if (m) { const i = +m[1], sd = G.sideOf(i); return [sd < 0 ? G.x0 + G.lw * 0.5 : G.x1 - G.lw * 0.5, G.yL(i)]; } return [(G.x0 + G.x1) / 2, G.y0]; },
    };

    // ================================================================ door_dust (B3): dust jetting out under the doors along a corridor
    // { type: "door_dust", doors: [[x, y, w], …] (each door's gap: centre x, floor y, door width), at, dur? (3: how long it pours),
    //   reach? (px it rolls out across the floor, 240), dir? (1 = toward the camera / down the screen; [dx, dy] a direction),
    //   stagger? (s between doors, 0.08), color? (#b9ae9e), n? (puffs per door, 12), height? (px, low: 60) } — low flat puffs
    //   shooting out of each gap, rolling and spreading over the carpet, a bright line of dust in the gap; settles after dur.
    OBJ.door_dust = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), D: [] }, defs = el("defs", {}, E.G), du = grad29(defs, uid29(id, "dd"), "radialGradient", [[0, o.color || "#b9ae9e", 0.9], [0.6, o.color || "#b9ae9e", 0.55], [1, o.color || "#b9ae9e", 0]]);
        (o.doors || []).forEach((d, k) => E.D.push({ d, k, gap: el("path", { d: "M0,0", stroke: "#d8cdbb", "stroke-width": 4, "stroke-linecap": "round", opacity: 0 }, E.G), P: Array.from({ length: o.n ?? 12 }, (_, i) => ({ c: el("ellipse", { rx: 1, ry: 1, fill: du, opacity: 0 }, E.G), i, a: ((i * 0.618 + k * 0.33) % 1) })) }));
        return E;
      },
      draw(E, o, t, on, S) {
        adopt29(E, o, S);
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const dur = o.dur ?? 3, reach = o.reach ?? 240, hgt = o.height ?? 60, dr = Array.isArray(o.dir) ? o.dir : [0, o.dir ?? 1], dl = Math.hypot(dr[0], dr[1]) || 1;
        o._z = Math.max(...(o.doors || [[0, 0]]).map((d) => d[1])) + reach * 0.5;
        E.D.forEach((Dd) => {
          const [x, y, w] = Dd.d, a = (o.at ?? 0) + Dd.k * (o.stagger ?? 0.08), tau = t - a;
          Dd.gap.setAttribute("d", `M${f1(x - w / 2)},${f1(y)} L${f1(x + w / 2)},${f1(y)}`); Dd.gap.setAttribute("opacity", tau > 0 && tau < dur + 0.4 ? f3(0.8 * clamp(tau / 0.08, 0, 1) * clamp(1 - (tau - dur) / 0.4, 0, 1)) : 0);
          const life = 2.2, per = dur / Dd.P.length;
          Dd.P.forEach((P) => {
            let best = null;
            for (let c = 0; c < 3; c++) { const tb = P.i * per + c * dur; if (tb > dur) break; const age = tau - tb; if (age >= 0 && age <= life) best = age; }
            if (best == null || tau < 0) { P.c.setAttribute("opacity", 0); return; }
            const age = best, k = 1 - Math.exp(-2.6 * age), sx = (P.a - 0.5) * w * 1.6 * k, dist = reach * k * (0.7 + 0.5 * P.a);
            const cx = x + (P.a - 0.5) * w * 0.8 + dr[0] / dl * dist + sx, cy = y + dr[1] / dl * dist * 0.5 - hgt * 0.3 * k;
            const rx = w * (0.12 + 0.42 * k) * (0.8 + 0.4 * P.a), ry = Math.min(hgt * (0.3 + 0.7 * k), rx * 0.55);
            P.c.setAttribute("cx", f1(cx)); P.c.setAttribute("cy", f1(cy)); P.c.setAttribute("rx", f1(rx)); P.c.setAttribute("ry", f1(ry));
            P.c.setAttribute("opacity", f3(0.85 * clamp(age / 0.12, 0, 1) * clamp(1 - (age - life * 0.55) / (life * 0.45), 0, 1)));
          });
        });
      },
    };

    // ================================================================ slide_prop (B4): a prop sent skidding across the floor from the hand
    // { type: "slide_prop", prop? ("charge"), from: { actor, hand? (1) } | [x, y] (where it leaves the hand at `at`), to: [x, y] (where
    //   it stops, on the floor), at, dur? (0.9), spin? (deg it turns flat on the floor while sliding — seen side-on as the block
    //   narrowing and widening, 200), scale? (1: × the actor's figure scale),
    //   s? (px per prop unit when `from` is a point), light? / blink? (passed to the prop), until } — drops to the floor, skids
    //   (fast, slowing: ease out), wobbles and turns a little, a scuff of carpet dust at the start, then lies there. Hide the held one
    //   at `at` (actor step `prop: null`).
    OBJ.slide_prop = {
      make(g, o) { const E = { G: el("g", {}, g) }; E.P = el("g", {}, E.G); (H.PROPS[o.prop || "charge"] || H.PROPS.charge)(E.P, o); E.dust = el("path", { d: "M0,0", fill: "#c9bfae", opacity: 0 }, E.G); return E; },
      draw(E, o, t, on, S) {
        adopt29(E, o, S);
        const a = o.at ?? 0;
        if (!on || t < a) { E.G.setAttribute("opacity", 0); return; }
        if (!E.from) {
          const v = o.from || [960, 900], A = v.actor && S.actors[v.actor], p = Array.isArray(v) ? v : bodyPx29(S, v.actor, "hand" + (v.hand ?? 1), a);
          const sc = A ? actorState(A, a, S.plate).sNow * (A.spec.height || 1) : o.s || scaleAt(S.plate, o.to[1]);
          E.from = p || o.to; E.sc = sc * (o.scale ?? 1);
        }
        E.G.setAttribute("opacity", 1);
        const dur = o.dur ?? 0.9, u = clamp((t - a) / dur, 0, 1), drop = clamp((t - a) / 0.12, 0, 1), e = 1 - Math.pow(1 - u, 2.6), f0 = E.from, to = o.to;
        const x = lerp(f0[0], to[0], e), y = lerp(lerp(f0[1], to[1], drop * drop), to[1], e) - 1.2 * E.sc, wob = (1 - u) * 5 * Math.sin((t - a) * 34), rot = (o.rot ?? 0) + wob, sx = 0.45 + 0.55 * Math.abs(Math.cos((o.spin ?? 200) * e * D2R));
        E.P.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(rot)}) scale(${f3(E.sc * sx)},${f3(E.sc)})`);
        if (E.P.__tick) E.P.__tick(t);
        o._z = to[1] + 1;
        const da = t - a - 0.1; if (da > 0 && da < 0.8) { let d = ""; for (let i = 0; i < 5; i++) { const px = lerp(f0[0], to[0], 0.15 + i * 0.08) + Math.sin(i * 2.3) * 6, r = (3 + da * 14) * (0.7 + 0.1 * i) * E.sc / 2; d += `M${f1(px - r)},${f1(to[1])} a${f1(r)},${f1(r * 0.5)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r * 0.5)} 0 1,0 ${f1(-2 * r)},0 Z `; } setD29(E.dust, d); E.dust.setAttribute("opacity", f3(0.6 * (1 - da / 0.8))); } else E.dust.setAttribute("opacity", 0);
      },
    };

    // ================================================================ chain_ankle (B7): the chain from an ankle to a ring in the floor
    // { type: "chain_ankle", actor, foot? (the cast body chain_ankle's foot, else 0), to: [x, y] (the ring bolt / the radiator pipe),
    //   len? (px of chain; default 1.4 × the distance at t = 0), link? (px, from the figure scale), anchor? ("ring" | "pipe" | "none"),
    //   color? (#8f969c), floor? (y the slack lies on; default the ring y) } — links along a hanging curve, the slack lying on the floor
    //   and swinging after a lunge; pulled taut (straight, off the floor) when the actor reaches the end — keep the actor's moves
    //   within len of the ring.
    OBJ.chain_ankle = {
      make(g, o) { const E = { G: el("g", {}, g), L: [] }; E.anc = el("g", {}, E.G); const c = o.color || "#8f969c";
        if ((o.anchor || "ring") === "ring") { el("ellipse", { cx: 0, cy: 0, rx: 9, ry: 3.4, fill: "#3a3d40", stroke: INK, "stroke-width": 1.4 }, E.anc); el("ellipse", { cx: 0, cy: -1.5, rx: 6, ry: 6.5, fill: "none", stroke: INK, "stroke-width": 3.6 }, E.anc); el("ellipse", { cx: 0, cy: -1.5, rx: 6, ry: 6.5, fill: "none", stroke: c, "stroke-width": 1.8 }, E.anc); }
        else if (o.anchor === "pipe") { el("rect", { x: -5, y: -60, width: 10, height: 62, fill: "#c7c3ba", stroke: INK, "stroke-width": 1.6 }, E.anc); el("rect", { x: -8, y: -4, width: 16, height: 5, fill: "#9a968d", stroke: INK, "stroke-width": 1.2 }, E.anc); }
        E.links = el("path", { d: "M0,0", fill: "none", stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round" }, E.G); E.links2 = el("path", { d: "M0,0", fill: "none", stroke: c, "stroke-width": 1.6, "stroke-linecap": "round" }, E.G);
        return E; },
      draw(E, o, t, on, S) {
        adopt29(E, o, S);
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const A = S.actors[o.actor], B = o.to || [960, 980]; if (!A) return;
        const foot = o.foot ?? (((A.spec.body || []).find((q) => q.type === "chain_ankle") || {}).foot ?? 0), at = foot ? "ankle2" : "ankle";
        const P = bodyPx29(S, o.actor, at); if (!P) { E.G.setAttribute("opacity", 0); return; }
        const s = (A.cur.rideS || A.cur.sNow || 1), fy = o.floor ?? B[1];
        if (E.len == null) { const P0 = bodyPx29(S, o.actor, at, 0) || P; E.len = o.len ?? 1.4 * Math.hypot(P0[0] - B[0], P0[1] - B[1]) + 20 * s; }
        E.anc.setAttribute("transform", `translate(${f1(B[0])},${f1(B[1])}) scale(${f3(Math.max(0.6, s))})`);
        const dx = P[0] - B[0], dy = P[1] - B[1], d = Math.hypot(dx, dy) || 1, slack = Math.max(0, E.len - d), sag = Math.sqrt(3 * d * slack / 8);
        // swing: the slack lags the ankle's motion
        const Pp = A.ride ? P : bodyPx29(S, o.actor, at, Math.max(0, t - 0.18)) || P, swing = clamp((P[0] - Pp[0]) * 0.9, -60, 60);
        const n = Math.max(6, Math.round(E.len / Math.max(5, 7 * s))), lk = Math.max(2.4, 3.2 * s);
        let dd = "", prev = null;
        for (let i = 0; i <= n; i++) {
          const u = i / n, bx = lerp(B[0], P[0], u) - swing * Math.sin(Math.PI * u) * 0.6, by = lerp(B[1] - 2, P[1], u) + sag * 4 * u * (1 - u), y = Math.min(by, fy);
          if (prev) { const a = Math.atan2(y - prev[1], bx - prev[0]), mx = (bx + prev[0]) / 2, my = (y + prev[1]) / 2;
            dd += i % 2 ? `M${f1(mx - Math.cos(a) * lk)},${f1(my - Math.sin(a) * lk)} L${f1(mx + Math.cos(a) * lk)},${f1(my + Math.sin(a) * lk)} ` : `M${f1(mx - Math.cos(a) * lk)},${f1(my - Math.sin(a) * lk)} Q${f1(mx - Math.sin(a) * lk * 0.9)},${f1(my + Math.cos(a) * lk * 0.9)} ${f1(mx + Math.cos(a) * lk)},${f1(my + Math.sin(a) * lk)} Q${f1(mx + Math.sin(a) * lk * 0.9)},${f1(my - Math.cos(a) * lk * 0.9)} ${f1(mx - Math.cos(a) * lk)},${f1(my - Math.sin(a) * lk)} `; }
          prev = [bx, y];
        }
        setD29(E.links, dd); setD29(E.links2, dd); E.links.setAttribute("stroke-width", f2(Math.max(2, 2.8 * s))); E.links2.setAttribute("stroke-width", f2(Math.max(1, 1.3 * s)));
        o._z = Math.max(B[1], P[1]) + 0.3;
      },
    };

    // ================================================================ fountain (B6): the plaza's dancing fountain
    // { type: "fountain", x, y (the pool centre on the water), rx (pool radius px), ry? (rx × 0.3: the view's squash; seen from high
    //   above ≈ 0.6), rim? (stone lip px, rx × 0.07), jets? (12 round the ring), centre?: true (one tall jet in the middle), h? (px, the
    //   tallest jet, rx × 0.9), bpm? (118), show?: [[t, "wave" | "chase" | "pulse" | "burst" | "rise"]] (default: changes every 8
    //   beats), lights?: true, colors? (["#ff4fa0", "#4fc3ff", "#ffd34a", "#7cff7a", "#b06bff"]), off?: t (the show stops: jets fall
    //   in 0.6 s, lights out, the water settles — Day 15 blackout), still?: true (no show at all: flat water), green?: true (still
    //   green water with scum: Day 31), water? (colour), stone? (#cfc8bb), z?, seed? } — sorts as two layers: the back rim + water +
    //   far jets behind people standing in the pool, the front lip + near jets in front of them.
    const FT_COLS29 = ["#ff4fa0", "#4fc3ff", "#ffd34a", "#7cff7a", "#b06bff"];
    function ftHeight29(o, k, n, t, H) {
      if (o.still || o.green) return 0;
      const bpm = o.bpm ?? 118, beat = 60 / bpm, b = t / beat, ang = (k / n) * Math.PI * 2;
      let pat = "wave"; if (o.show) { for (const [tt, p] of o.show) if (t >= tt) pat = p; } else pat = ["wave", "chase", "pulse", "burst"][Math.floor(b / 8) % 4];
      let h;
      if (pat === "chase") { const c = (b * 1.5) % n, dd = Math.min(Math.abs(k - c), n - Math.abs(k - c)); h = 0.22 + 0.78 * Math.exp(-dd * dd / 1.4); }
      else if (pat === "pulse") h = 0.3 + 0.7 * Math.exp(-4 * (b % 1));
      else if (pat === "burst") h = k < 0 ? 1.15 : 0.25 + 0.2 * Math.sin(b * Math.PI);
      else if (pat === "rise") h = 0.2 + 0.8 * ((b / 4) % 1);
      else h = 0.55 + 0.45 * Math.sin(b * Math.PI * 0.5 - ang * 2);
      if (k < 0 && pat !== "burst") h = 0.75 + 0.25 * Math.sin(b * Math.PI * 0.5);
      let kill = 1; if (o.off != null) kill = 1 - smooth(clamp((t - o.off) / 0.6, 0, 1));
      return h * H * kill;
    }
    OBJ.fountain = {
      make(g, o, id) {
        const E = { id, made: false, B: el("g", {}, null), Fr: el("g", {}, null) }, rx = o.rx ?? 260, ry = o.ry ?? rx * 0.3, rim = o.rim ?? rx * 0.07, x = o.x ?? 960, y = o.y ?? 800, stone = o.stone || "#cfc8bb";
        const defs = el("defs", {}, E.B), wc = o.water || (o.green ? "#4f6a34" : "#2f5f7a");
        E.glowF = FT_COLS29.map((c, i) => grad29(defs, uid29(id, "fg" + i), "radialGradient", [[0, c, 0.75], [1, c, 0]]));
        // back: the outer rim's far half (top face), the water, the inner wall
        el("ellipse", { cx: x, cy: y, rx: rx * 1.08, ry: ry * 1.08 + rim * 0.2, fill: stone, stroke: INK, "stroke-width": 2.6 }, E.B);
        E.water = el("ellipse", { cx: x, cy: y + rim * 0.15, rx, ry, fill: wc, stroke: shade29(stone, 0.7), "stroke-width": 2 }, E.B);
        E.wglow = el("ellipse", { cx: x, cy: y, rx: rx * 0.9, ry: ry * 0.85, fill: E.glowF[1], opacity: 0 }, E.B);
        E.rip = pth29(E.B, { stroke: o.green ? "#7e9a52" : "#cfeaf5", "stroke-width": 1.6, opacity: 0.6 });
        if (o.green) { let sc = ""; const r = rng(hash("ft" + id)); for (let i = 0; i < 40; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * 0.9; sc += `M${f1(x + Math.cos(a) * rx * q)},${f1(y + Math.sin(a) * ry * q)} l2,0.5 `; } el("path", { d: sc, stroke: "#93ad5e", "stroke-width": 3, "stroke-linecap": "round", opacity: 0.7 }, E.B); }
        const n = o.jets ?? 12;
        const mkJet = (par) => ({ glow: el("ellipse", { rx: 1, ry: 1, opacity: 0 }, par), col: el("path", { d: "M0,0", fill: "#eaf7ff", stroke: "#9fd1ea", "stroke-width": 1.2, opacity: 0.92 }, par), core: el("path", { d: "M0,0", fill: "#ffffff", opacity: 0.85 }, par), drops: el("path", { d: "M0,0", fill: "#eaf7ff", opacity: 0.85 }, par) });
        E.jets = Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2, nx = x + Math.cos(a) * rx * 0.72, ny = y + Math.sin(a) * ry * 0.72; return { k, a, nx, ny, J: mkJet(Math.sin(a) > 0.05 ? E.Fr : E.B) }; });
        if (o.centre !== false) E.jets.push({ k: -1, a: 0, nx: x, ny: y, J: mkJet(E.B) });
        // front: the near lip of the rim (its side face) in front of whoever stands in the pool
        el("path", { d: `M${f1(x - rx * 1.08)},${f1(y)} A${f1(rx * 1.08)},${f1(ry * 1.08 + rim * 0.2)} 0 0,0 ${f1(x + rx * 1.08)},${f1(y)} L${f1(x + rx * 1.08)},${f1(y + rim)} A${f1(rx * 1.08)},${f1(ry * 1.08 + rim * 0.2)} 0 0,1 ${f1(x - rx * 1.08)},${f1(y + rim)} Z`, fill: shade29(stone, 0.82), stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, E.Fr);
        el("path", { d: `M${f1(x - rx)},${f1(y + rim * 0.15)} A${f1(rx)},${f1(ry)} 0 0,0 ${f1(x + rx)},${f1(y + rim * 0.15)}`, fill: "none", stroke: shade29(stone, 1.08), "stroke-width": Math.max(3, rim * 0.5) }, E.Fr);
        return E;
      },
      draw(E, o, t, on, S) {
        E.B.setAttribute("opacity", on ? 1 : 0); E.Fr.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const rx = o.rx ?? 260, ry = o.ry ?? rx * 0.3, H = o.h ?? rx * 0.9, cols = o.colors || FT_COLS29, n = o.jets ?? 12, bpm = o.bpm ?? 118, b = t / (60 / bpm);
        const lightK = o.lights === false || o.still || o.green ? 0 : o.off != null ? 1 - smooth(clamp((t - o.off) / 0.4, 0, 1)) : 1;
        const ci = (k) => Math.floor(b / 4 + (k < 0 ? 0 : k / 3)) % cols.length;
        E.wglow.setAttribute("fill", E.glowF[(FT_COLS29.indexOf(cols[ci(-1)]) + 5) % 5]); E.wglow.setAttribute("opacity", f3(0.45 * lightK));
        // ripples (the show stirs the pool; when it stops, the water settles)
        const stir = o.green ? 0.15 : o.still ? 0.3 : o.off != null ? lerp(1, 0.25, smooth(clamp((t - o.off) / 2.5, 0, 1))) : 1;
        let rd = ""; for (let i = 0; i < 9; i++) { const u = ((t * 0.4 * stir + i / 9) % 1), q = 0.2 + 0.75 * ((i * 0.618) % 1), a = i * 2.4; rd += `M${f1(o.x + Math.cos(a) * rx * q - 18 * u)},${f1(o.y + Math.sin(a) * ry * q)} q${f1(9 + 9 * u)},${f1(-2)} ${f1(18 + 18 * u)},0 `; }
        setD29(E.rip, rd); E.rip.setAttribute("opacity", f3(0.55 * stir));
        E.jets.forEach((Q) => {
          const h = ftHeight29(o, Q.k, n, t, Q.k < 0 ? H * 1.25 : H * 0.7), J = Q.J, col = cols[ci(Q.k) % cols.length], gi = FT_COLS29.indexOf(col);
          J.glow.setAttribute("cx", f1(Q.nx)); J.glow.setAttribute("cy", f1(Q.ny)); J.glow.setAttribute("rx", f1(rx * 0.16)); J.glow.setAttribute("ry", f1(ry * 0.3 + h * 0.15)); J.glow.setAttribute("fill", gi >= 0 ? E.glowF[gi] : E.glowF[0]); J.glow.setAttribute("opacity", f3(lightK * 0.8));
          if (h < 2) { ["col", "core", "drops"].forEach((k) => J[k].setAttribute("opacity", 0)); return; }
          const lean = Math.cos(Q.a) * h * 0.1 * (Q.k < 0 ? 0 : 1), w = Math.max(2.4, rx * 0.03) * (Q.k < 0 ? 1.5 : 1), tip = [Q.nx + lean, Q.ny - h], fl = Math.sin(t * 13 + Q.k) * w * 0.3;
          setD29(J.col, `M${f1(Q.nx - w)},${f1(Q.ny)} C${f1(Q.nx - w * 0.6 + lean * 0.4)},${f1(Q.ny - h * 0.6)} ${f1(tip[0] - w * 1.4 + fl)},${f1(tip[1] + w * 2)} ${f1(tip[0])},${f1(tip[1] - w * 0.6)} C${f1(tip[0] + w * 1.4 + fl)},${f1(tip[1] + w * 2)} ${f1(Q.nx + w * 0.6 + lean * 0.4)},${f1(Q.ny - h * 0.6)} ${f1(Q.nx + w)},${f1(Q.ny)} Z`);
          setD29(J.core, `M${f1(Q.nx - w * 0.3)},${f1(Q.ny)} L${f1(tip[0] - w * 0.2)},${f1(tip[1] + w)} L${f1(tip[0] + w * 0.2)},${f1(tip[1] + w)} L${f1(Q.nx + w * 0.3)},${f1(Q.ny)} Z`);
          let dd = ""; for (let i = 0; i < 6; i++) { const u = ((t * 1.6 + i / 6 + Q.k * 0.13) % 1), sx = (i % 2 ? 1 : -1) * (w * 1.2 + h * 0.18 * u), r = Math.max(1, w * 0.4); dd += `M${f1(tip[0] + sx - r)},${f1(tip[1] + h * 0.55 * u * u)} a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0 Z `; }
          setD29(J.drops, dd);
          const lit = lightK > 0.05 ? col : "#eaf7ff"; J.col.setAttribute("fill", lightK > 0.05 ? shade29(lit, 1.1) : "#eaf7ff"); J.col.setAttribute("fill-opacity", f3(lightK > 0.05 ? 0.55 + 0.35 * (1 - lightK) : 0.85));
          ["col", "core", "drops"].forEach((k) => J[k].setAttribute("opacity", 0.92));
        });
      },
    };

    // ================================================================ sight_hud: style "rifle" + sway / beats / hold / fire (B5)
    // New fields on the old object (old shots unchanged): style?: "rifle" (a rifle scope: black outside the circle, a soft dark edge
    //   inside it, a thin black duplex crosshair with mil dots, no scales, no glow), r? (circle radius px, 470), sway?: px (breathing:
    //   a slow figure-8 of the view, 4.2 s; 0 = still), beats?: [t, …] | bpm? (heartbeat nudges: a quick double bump, lub-dub),
    //   beat? (px, 7), hold?: [[t0, t1]] (breath held out: the sway dies to 15 % in 0.8 s — "the still moment after breathing out"),
    //   fire?: t (the shot: a white flash, the view kicks up and settles; the reticle jolts) — sway / beats / fire move the CAMERA
    //   under the fixed scope (works with either style).
    {
      const sh0 = OBJ.sight_hud, mk0 = sh0.make, dr0 = sh0.draw;
      sh0.make = (g, o, id) => {
        if (o.style !== "rifle") return mk0(g, o, id);
        const S = o._stage, host = S && S.cam && S.cam.parentNode, R = o.r ?? 470, cx = 960, cy = 540;
        const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null);
        try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden"); (host || g).appendChild(svg); } catch (e) { g.appendChild(svg); }
        const defs = el("defs", {}, svg), vg = grad29(defs, uid29(id, "vg"), "radialGradient", [[0.78, "#000", 0], [0.93, "#000", 0.55], [1, "#000", 0.95]], { cx: 0.5, cy: 0.5, r: 0.5 });
        const hole = `M${cx - R},${cy} A${R},${R} 0 1,0 ${cx + R},${cy} A${R},${R} 0 1,0 ${cx - R},${cy} Z`;
        el("circle", { cx, cy, r: R + 1, fill: vg }, svg);
        el("path", { d: `M-20,-20 L1940,-20 L1940,1100 L-20,1100 Z ${hole}`, fill: "#000", "fill-rule": "evenodd" }, svg);
        const rg = el("g", {}, svg), col = o.color === "white" ? "#f2f2ee" : "#0a0a0a";
        const post = `M${cx - R},${cy} L${cx - R * 0.34},${cy} M${cx + R * 0.34},${cy} L${cx + R},${cy} M${cx},${cy + R} L${cx},${cy + R * 0.34}`;
        el("path", { d: post, stroke: col, "stroke-width": 9, fill: "none" }, rg);
        el("path", { d: `M${cx - R * 0.34},${cy} L${cx + R * 0.34},${cy} M${cx},${cy - R} L${cx},${cy + R * 0.34}`, stroke: col, "stroke-width": 1.8, fill: "none" }, rg);
        let md = ""; for (let i = 1; i <= 4; i++) for (const sg of [-1, 1]) { const d = i * R * 0.075; md += `M${cx + sg * d - 2.6},${cy} a2.6,2.6 0 1,0 5.2,0 a2.6,2.6 0 1,0 -5.2,0 Z M${cx - 2.6},${cy + sg * d} a2.6,2.6 0 1,0 5.2,0 a2.6,2.6 0 1,0 -5.2,0 Z `; }
        el("path", { d: md, fill: col }, rg);
        const flash = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#fffdf0", opacity: 0 }, svg);
        return { svg, rg, flash, rifle: true };
      };
      sh0.draw = (E, o, t, on) => {
        if (!E.rifle) return dr0(E, o, t, on);
        E.svg.setAttribute("opacity", on ? 1 : 0); try { E.svg.style.opacity = on ? "1" : "0"; } catch (e) { /* validator */ }
        if (!on) return;
        const f = o.fire, fa = f != null ? t - f : -1;
        E.flash.setAttribute("opacity", fa >= 0 && fa < 0.12 ? f3(0.85 * (1 - fa / 0.12)) : 0);
        E.rg.setAttribute("transform", fa >= 0 && fa < 0.5 ? `translate(${f1(3 * Math.sin(fa * 70) * (1 - fa / 0.5))},${f1(-6 * Math.exp(-8 * fa))})` : "");
      };
    }
    // the scope's camera motion (screen px, turned into stage px by the zoom): breathing figure-8, heartbeat nudges, the shot's kick
    function scopeSway29(o, t) {
      let k = 1; for (const [a, b] of o.hold || []) { if (t >= a) k = Math.min(k, lerp(1, 0.15, smooth(clamp((t - a) / 0.8, 0, 1)))); if (b != null && t >= b) k = Math.max(k, lerp(0.15, 1, smooth(clamp((t - b) / 0.8, 0, 1)))); }
      const A = (o.sway ?? 0) * k, ph = (t / 4.2) * 2 * Math.PI;
      let dx = A * Math.sin(ph), dy = A * 0.55 * Math.sin(2 * ph);
      const beats = o.beats || (o.bpm ? Array.from({ length: Math.ceil(30 * o.bpm / 60) }, (_, i) => i * 60 / o.bpm + 0.2) : []), B = o.beat ?? 7;
      for (const bt of beats) { const u = t - bt; if (u >= 0 && u < 0.5) dy += -B * (Math.exp(-((u - 0.03) ** 2) / 0.0012) + 0.6 * Math.exp(-((u - 0.2) ** 2) / 0.0012)); }
      if (o.fire != null) { const u = t - o.fire; if (u >= 0) { dy += -120 * Math.exp(-5 * u) * Math.cos(Math.min(u, 0.6) * 4); dx += 24 * Math.exp(-6 * u) * Math.sin(u * 18); } }
      return [dx, dy];
    }

    // ================================================================ mount hook: per-shot setup for these objects (no-op otherwise)
    function mount29(S) {
      for (const ob of [...S.objs]) {
        const o = ob.o;
        if (o.type === "wade") wadeMount29(S, ob);
        if (o.type === "fountain" && ob.E && ob.E.B) { const ry = o.ry ?? (o.rx ?? 260) * 0.3, y = o.z ?? o.y ?? 800; if (o.layer === "back") { ob.g.appendChild(ob.E.B); ob.g.appendChild(ob.E.Fr); } else { layer29(S, y - ry).g.appendChild(ob.E.B); layer29(S, y + ry + (o.rim ?? (o.rx ?? 260) * 0.07)).g.appendChild(ob.E.Fr); } }
        if (o.type === "sight_hud" && (o.sway || o.beats || o.bpm || o.fire != null)) { const m0 = S.camMod; S.camMod = (c, t) => { if (m0) m0(c, t); const on = t >= (o.at ?? 0) && (o.until == null || t < o.until); if (!on) return; const [dx, dy] = scopeSway29(o, t); c.x += dx / (c.z || 1); c.y += dy / (c.z || 1); }; }
      }
    }
    HOOKS.onMount("e029_set", { post: mount29 });
  }
  // ===== H2-E029 set pieces END =====