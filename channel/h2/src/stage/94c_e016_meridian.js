  // ---- H2-E016 engine pass A START (stage, 2026-11-20) — guide/fights-combat.md "Missed blows that ring (H2-E016)", guide/set-pieces.md
  // "glass_case contents" (H2-E016). Additive: one hook in mountShot (`OBJ.__e16pre`, after `__e38pre`) that only acts on a strike with
  // `miss` that the robot kit has not taken (no `_miss` yet) — no existing human strike has `miss`; glass_case `contents: "mace"` (new).
  {
    // ================= a written miss on a human strike =================
    // strike { …, miss: true | "ring" | { ring?: true, along?, size?, short? (14) } } — the blow is swung and misses: no hit, no hit-stop, the ORDINARY
    // body carried on past it (motion 10's `_miss`), never varied, never set up by a finisher, the attacker keeps his planned spot
    // (`step: false` unless written) and swings from `short` units (14) too far back — he slides back 0.34 s before the contact and in
    // again after it, so the end stops short of the head. "ring" (or `{ ring: true }`) = the blow rings
    // off stone / a rail / a door frame: a short spark burst (a `clash` object) at the weapon's end at the contact time.
    const heldE16 = (A, T) => { let p = A.prop; for (const r of (A.do || []).slice().sort((a, b) => a.t - b.t)) { if (r.t > T) break; if (r.prop !== undefined) p = r.prop; } return typeof p === "string" ? p : p && p.type; };
    Object.defineProperty(OBJ, "__e16pre", { enumerable: false, value: (S) => {
      const add16 = [];
      for (const A of S.list) {
        if (A.spec && (A.spec.kind === "zombie" || A.spec.kind === "animal")) continue;
        for (const q of A.do || []) {
          const K = q.strike; if (!K || typeof K !== "object" || !K.miss || K._miss) continue;
          const ring = K.miss === "ring" || (typeof K.miss === "object" && K.miss.ring !== false);
          q.strike = { weight: "heavy", ...K, _miss: true, vary: false, finisher: false, step: K.step ?? false };
          const m = typeof K.miss === "object" ? K.miss : {}, B = K.target && S.actors[K.target];
          // swung too early: he is `short` units (14) back from where the blow would land during the swing, and steps in again after it
          const sh = m.short ?? 14;
          if (sh > 0 && B) { const sd = Math.sign(posBefore(B, q.t)[0] - posBefore(A, q.t)[0]) || faceBefore(A, q.t); add16.push([A, { t: Math.max(0, q.t - 0.34), slide: { d: sh, dir: -sd, dur: 0.3 } }, { t: q.t + 0.42, slide: { d: sh, dir: sd, dur: 0.32 } }]); }
          if (!ring) continue;
          const ty = heldE16(A, q.t), W = H.MATRIX && ty ? H.MATRIX.WEAPON[ty] : null;
          const o = { type: "clash", actor: A.key, at: q.t, along: m.along ?? K.tool ?? (W && W.len) ?? 26, size: m.size ?? 0.8, dur: 0.3, _e16: true };
          const g = el("g", {}, S.front); o._stage = S; S.objs.push({ o, g, E: OBJ.clash.make(g, o), sortable: false });
        }
      }
      for (const [A, ...steps] of add16) { A.do.push(...steps); A.do.sort((p, q) => p.t - q.t); }
    } });

    // ================= glass_case contents: the city mace =================
    // glass_case { …, contents: "mace" } — the case holds the flanged city mace lying diagonally on two small brass rests (no sword);
    // `taken: t` = the mace leaves the case (give the actor `prop: { type: "mace", look: "flanged" }` at the same t); `smash` as before.
    // Points: `grip` = the middle of the staff (`pane`, `top` unchanged).
    if (OBJ.glass_case) {
      const gc0 = OBJ.glass_case, MG = [6, -78.5];
      OBJ.glass_case = { ...gc0,
        make: (g, o) => {
          if (o.contents !== "mace") return gc0.make(g, o);
          o.sword = false;
          const E = gc0.make(g, o), G = el("g", {}, E.G);
          if (E.glass && E.glass.parentNode === E.G) E.G.insertBefore(G, E.glass);
          [[-9, -58.5], [12, -83.5]].forEach(([x, y]) => { el("path", { d: `M${x - 0.9},-48 L${x + 0.9},-48 L${x + 0.9},${y + 2} L${x - 0.9},${y + 2} Z`, fill: "#8a6a2a", stroke: "#1a1a1a", "stroke-width": 0.6 }, G); el("path", { d: `M${x - 2.6},${y - 1} Q${x},${y + 3.2} ${x + 2.6},${y - 1}`, fill: "none", stroke: "#c9a64a", "stroke-width": 1.1 }, G); });
          E.mace16 = el("g", { transform: "translate(-8.2,-61.9) rotate(-139.6)" }, G);
          H.PROPS.mace(E.mace16, { type: "mace", look: "flanged" });
          return E;
        },
        draw: (E, o, t, on, S) => { gc0.draw(E, o, t, on, S); if (E && E.mace16) E.mace16.setAttribute("opacity", o.taken != null && t >= o.taken ? 0 : 1); },
        point(E, o, name, t, S) { return o.contents === "mace" && name !== "pane" && name !== "top" ? OBJ.glass_case.gripPt(o, t, S) : gc0.point(E, o, name, t, S); },
        gripPt: (o, t, S) => { if (o.contents !== "mace") return gc0.gripPt(o, t, S); const p0 = gc0.gripPt(o, t, S), f = o.face || 1, sw = gc0.gripPt({ ...o, x: 0, y: 0, face: 1 }, t, S), s = sw[0] / 7 || 1; return [o.x + f * s * MG[0], o.y + s * MG[1]].map((v, i) => (Number.isFinite(v) ? v : p0[i])); },
      };
    }
  }
  // ---- H2-E016 engine pass A END (stage)
  // ---- H2-E016 engine pass B START (stage, 2026-11-20) — Meridian set pieces: guide/set-pieces.md "H2-E016 Meridian set pieces", guide/
  // trains.md "H2-E016 Line Four (metro, handcar, horn)". Everything is OPT-IN: new object types (whisper_arc, ring_burst, oak_doors,
  // fire_door, fire_chain, ceiling_smoke, heat_haze, metro_fx, horn_blast, chain_gate, sash, blanket_pair, chalk_mark, bubbles, bar_gate),
  // new fields on cradle (moves, stall), trolley (kneel seats, derail, lift), rope_drop (top on an actor, seat "rider2"), new steps (board,
  // haul_aboard, tear_free, fumble, squeeze), crowd phase "fill", train kind "metro". Absent = the old paths, untouched. Mount: chained on
  // H2_E025.mount (pre: the steps → go / pose / slide / ride, fill → paths, fire_chain → fire objects, metro_fx slap → glass_slap).
  {
    const UM16 = 57; // rig units per metre
    const n1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const n2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString();
    const n3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const pp = (p) => n1(p[0]) + "," + n1(p[1]);
    const lineD = (P) => (P && P.length ? "M" + P.map(pp).join(" L") : "M0,0");
    const polyD16 = (P) => (P && P.length ? "M" + P.map(pp).join(" L") + " Z" : "M0,0");
    const hid = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
    const Pth = (par, d, fill, w, extra) => el("path", { d: d || "M0,0", fill: fill || "none", stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 2, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, par);
    const tl = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
    const kv = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : typeof k === "boolean" ? (k ? 1 : 0) : keyAt(k, t, d0));
    const sid = (id, s) => String(id || "e16b").replace(/[^a-zA-Z0-9_-]/g, "") + s;
    const vis = (G, on) => G.setAttribute("opacity", on ? 1 : 0);
    const adopt16 = (E, o, S) => { if (E._ad || !S) return; E._ad = true; if (o.layer === "back" || o.front) return; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; };
    const toFront16 = (g, o) => { const S = o._stage; try { if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g); } catch (e) { /* validator */ } };
    const rotV = (v, deg) => { const r = deg * D2R, c = Math.cos(r), s = Math.sin(r); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
    const mix = (a, b, u) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), c = (k) => Math.round(lerp((A >> k) & 255, (B >> k) & 255, clamp(u, 0, 1))).toString(16).padStart(2, "0"); return `#${c(16)}${c(8)}${c(0)}`; };
    const frac = (v) => v - Math.floor(v);
    const ramp = (stops, u) => { u = clamp(u, 0, 1); for (let i = 0; i < stops.length - 1; i++) if (u <= stops[i + 1][0]) return mix(stops[i][1], stops[i + 1][1], (u - stops[i][0]) / ((stops[i + 1][0] - stops[i][0]) || 1)); return stops[stops.length - 1][1]; };
    // a point on an actor NOW (objects are drawn after the actors every frame: A.cur / A.J are this frame's); [x, y, px per unit]
    function actPt(S, key, at) {
      const A = S && S.actors[key]; if (!A || !A.cur || !A.J || A.cur.hidden || !Number.isFinite(A.cur.x)) return null;
      const cur = A.cur, J = A.J, hs = (cur.rideS || cur.sNow || 1) * (A.spec.height || 1), f = cur.face || 1;
      const q = at === "mouth" ? [J.head.c[0] + (J.view === "front" ? 0 : 7.2), J.head.c[1] + (J.view === "front" ? 5.4 : 4.6)] : bodyPt(J, at || "chest");
      let v = [f * q[0] * hs, q[1] * hs]; if (cur.rideRot) v = rotV(v, cur.rideRot);
      return [cur.x + v[0], cur.y + v[1], hs];
    }
    // [x, y] | { actor, at? } | { obj, pt? }
    function ptOf(S, v, t) {
      if (v == null) return null;
      if (Array.isArray(v) && typeof v[0] === "number") return v;
      if (v.actor) return actPt(S, v.actor, v.at || "chest");
      if (v.obj && OBJ.__point) return OBJ.__point(S, v.obj, v.pt ?? "top", t);
      return null;
    }
    // a wrapper that keeps every own property of the old object (non-enumerable ones too: rope_drop.run29 …) and replaces only `over`
    const wrap16 = (base, over) => Object.assign(Object.defineProperties({}, Object.getOwnPropertyDescriptors(base)), over);
    const lastPose16 = (A, t) => { let p = A.pose; for (const q of (A.do || []).slice().sort((a, b) => a.t - b.t)) { if (q.t >= t) break; if (q.pose !== undefined) p = q.pose; } return p || "stand"; };
    const propAt16 = (A, t) => { let p = A.prop; for (const q of (A.do || []).slice().sort((a, b) => a.t - b.t)) { if (q.t > t) break; if (q.prop !== undefined) p = q.prop; } return p; };

    // ================================================================ (1) cradle: moves + stall (Day 0 / Day 13)
    // cradle { …, moves?: [[t, y], …] (the platform floor's stage y: it rises / sinks along the facade, smooth between keys; the two
    //   cables lengthen / shorten from the fixed `top`), stall?: t | { at, jolt? (px at s 1, 9) } (the motor dies: it stops dead where
    //   it is, dips and bounces once, and swings ≈ 12 px, dying out) }. With either field the size is fixed at the first key's plate
    //   scale (or `s`) and `top` (give it: the davit sheaves) stays put. Riders ride as before (seat p:u / left / mid / right).
    if (OBJ.cradle) {
      const c0 = OBJ.cradle;
      const want = (o) => !!(o && (o.moves || o.stall != null));
      const stallOf = (o) => (o.stall == null ? null : typeof o.stall === "number" ? { at: o.stall } : o.stall);
      const px16 = (o, t, S) => {
        if (!want(o) || !S) return o;
        const y0 = o.moves && o.moves.length ? o.moves[0][1] : o.y, C = o._c16 || hid(o, "_c16", {});
        if (C.s == null) { C.s = o.s || scaleAt(S.plate, y0) * (o.scale || 1); const D = ((o.len ?? 4) * UM16 - 12) * C.s; C.top = o.top || [[o.x - D / 2, y0 - 100 * C.s - 320], [o.x + D / 2, y0 - 100 * C.s - 320]]; }
        const st = stallOf(o), tm = st && t >= st.at ? st.at : t;
        let y = o.moves && o.moves.length ? keyAt(o.moves, tm, y0) : o.y, drop = o.drop;
        if (st && t >= st.at) { const tau = t - st.at; y += (st.jolt ?? 9) * C.s * Math.exp(-3.4 * tau) * Math.sin(Math.min(tau, 3) * 12); if (!drop) drop = { at: st.at, dur: 0.01, by: 0 }; }
        return { ...o, y, s: C.s, scale: 1, top: C.top, drop };
      };
      OBJ.cradle = wrap16(c0, {
        make: (g, o, id) => c0.make(g, px16(o, 0, o._stage), id),
        draw: (E, o, t, on, S) => { if (!want(o)) return c0.draw(E, o, t, on, S); const q = px16(o, t, S || o._stage), r = c0.draw(E, q, t, on, S); if (q._z != null) o._z = q._z; return r; },
        seat: (o, sk, t, S) => c0.seat(px16(o, t, S), sk, t, S),
        point: (E, o, name, t, S) => c0.point(E, px16(o, t, S), name, t, S),
      });
    }

    // ================================================================ (2) trolley: kneeling pumpers, the derail onto its side, the heave
    // trolley (hand-pumped, no kind) { …, kneel?: true (every rider on his knees) — or per rider seat "rear_kneel" / "front_kneel" (both
    //   hands still on the see-saw handle, pumping), derail?: t | { at, slide? (units, 22), lift?: [[t, units]] } — at `at` it stops (the
    //   travel and the pump freeze there), the front wheel jumps the rail (nose up, a hop), it tips over TOWARD the camera and slams down on
    //   its side: the frame flattens away and its underside faces the lens (deck planks, the four wheels, axles, the gear); dust at the
    //   slam. `lift` keys raise the whole lying trolley (a bar heaved under a wheel: "a hand's width" ≈ 6 units). End the riders' `rideOn`
    //   at `at` (they are thrown: their own steps). Points: `wheel` (the low front wheel, on the ground), `wheel_far` (the high one), `deck`.
    if (OBJ.trolley) {
      const T0 = OBJ.trolley;
      const drOf = (o) => (o.derail == null || o.kind === "diesel" ? null : typeof o.derail === "number" ? { at: o.derail } : o.derail);
      const kneelSk = (sk) => /_kneel$/.test(sk || "");
      const drState = (o, t, S) => {
        const d = drOf(o), tau = t - d.at, q = troState(o, d.at, S), sl = (d.slide ?? 22) * smooth(clamp(tau / 0.5, 0, 1));
        const hop = tau > 0 && tau < 0.2 ? Math.sin(Math.PI * clamp(tau / 0.2, 0, 1)) : 0, tu = clamp((tau - 0.12) / 0.42, 0, 1), th = 90 * tu * tu;
        const land = tau - 0.54, bnc = land > 0 ? 5 * Math.exp(-9 * land) * Math.abs(Math.sin(land * 16)) : 0;
        return { q, tau, x: q.x + q.f * sl * q.s, y: q.y - 7 * hop * q.s, pitch: -14 * hop, th: Math.min(90, th) - bnc, lift: kv(d.lift, t, 0), land };
      };
      const lyingPt = (o, t, S, lx, ly) => { const D = drState(o, t, S); return [D.x + D.q.f * lx * D.q.s, D.y + (ly - D.lift) * D.q.s]; };
      OBJ.trolley = wrap16(T0, {
        draw(E, o, t, on, S) {
          const d = drOf(o);
          if (!d || !E || !E.G || !E.C) return T0.draw(E, o, t, on, S);
          const r = T0.draw(E, o, Math.min(t, d.at), on, S);
          if (!E.u16) { // the underside, seen when it lies on its side (made lazily: shots without derail never get it)
            const U = (E.u16 = { G: el("g", { opacity: 0 }, E.G) }), wood = shadeHex(o.color || "#a8784a", 0.62);
            Pth(U.G, "M-62,-6 L62,-6 L62,-76 L-62,-76 Z", wood, 2.4);
            let pl = ""; for (let x = -50; x <= 50; x += 12.5) pl += `M${x},-8 L${x},-74 `; Pth(U.G, pl, null, 0, { stroke: shadeHex(wood, 0.7), "stroke-width": 1.4 });
            Pth(U.G, "M-60,-18 L60,-18 M-60,-64 L60,-64", null, 0, { stroke: INK, "stroke-width": 6 }); Pth(U.G, "M-60,-18 L60,-18 M-60,-64 L60,-64", null, 0, { stroke: "#3b3f44", "stroke-width": 3.6 });
            Pth(U.G, "M-46,-8 L-46,-74 M46,-8 L46,-74", null, 0, { stroke: INK, "stroke-width": 5 }); Pth(U.G, "M-46,-8 L-46,-74 M46,-8 L46,-74", null, 0, { stroke: "#6b7278", "stroke-width": 2.6 });
            for (const [x, y] of [[-46, -8], [46, -8], [-46, -74], [46, -74]]) { el("circle", { cx: x, cy: y, r: 13, fill: "#2a2d30", stroke: INK, "stroke-width": 2.2 }, U.G); el("circle", { cx: x, cy: y, r: 9, fill: "#5b6166", stroke: INK, "stroke-width": 1.2 }, U.G); el("circle", { cx: x, cy: y, r: 3, fill: "#9aa1a7" }, U.G); }
            el("circle", { cx: 0, cy: -41, r: 13, fill: "#4a4f55", stroke: INK, "stroke-width": 1.8 }, U.G); el("circle", { cx: 0, cy: -41, r: 4, fill: "#9aa1a7", stroke: INK, "stroke-width": 1 }, U.G);
            U.dust = Array.from({ length: 7 }, () => el("circle", { fill: "#cfc6b4", stroke: "#8e8676", "stroke-width": 1, opacity: 0 }, E.G));
          }
          const U = E.u16, live = t >= d.at && on;
          if (!live) { U.G.setAttribute("opacity", 0); U.dust.forEach((c) => c.setAttribute("opacity", 0)); return r; }
          const D = drState(o, t, S), c = Math.cos(D.th * D2R), sn = Math.sin(D.th * D2R);
          E.G.setAttribute("transform", `translate(${n1(D.x)},${n1(D.y)}) scale(${n3(D.q.f * D.q.s)},${n3(D.q.s)})`);
          E.C.setAttribute("transform", `translate(0,${n2(-D.lift)}) ` + e16Mat(D.pitch, -TRO.wx, 0, 0, 0, Math.max(0.001, c)));
          U.G.setAttribute("opacity", sn > 0.02 ? 1 : 0); U.G.setAttribute("transform", `translate(0,${n2(-D.lift)}) matrix(1 0 0 ${n3(Math.max(0.001, sn))} 0 0)`);
          U.dust.forEach((p, k) => { const a = D.land - k * 0.04; if (a < 0 || a > 1.4) { p.setAttribute("opacity", 0); return; } const sd = k % 2 ? 1 : -1, u = a / 1.4; p.setAttribute("cx", n1(sd * (40 + k * 6 + 60 * u))); p.setAttribute("cy", n1(-6 - 20 * u - k * 2)); p.setAttribute("r", n1(6 + 18 * u)); p.setAttribute("opacity", n2(0.75 * (1 - u))); });
          return r;
        },
        seat(o, sk, t, S) {
          if (o.kind === "diesel" || !(kneelSk(sk) || o.kneel)) return T0.seat(o, sk, t, S);
          const d = drOf(o), r = T0.seat(o, kneelSk(sk) ? sk.replace(/_kneel$/, "") : sk, d ? Math.min(t, d.at) : t, S);
          if (r && r.pose && typeof r.pose === "object") r.pose = { ...r.pose, lean: (r.pose.lean || 0) + 4, bob: (r.pose.bob || 0) + 22, legs: [{ ik: [16, 0], bend: "up" }, { ik: [-14, 0], bend: "down" }] };
          return r;
        },
        point(E, o, name, t, S) {
          if (drOf(o)) { if (name === "wheel") return lyingPt(o, t, S, 46, -8); if (name === "wheel_far") return lyingPt(o, t, S, 46, -74); if (name === "deck") return lyingPt(o, t, S, 0, -41); }
          return T0.point ? T0.point(E, o, name, t, S) : null;
        },
      });
    }

    // ================================================================ (3) rope_drop: a second rider, a rope worked from above
    // rope_drop { …, top: { actor, dx? (units ahead of him, 18), dy? (units above his feet, 72) } (the rope runs from that figure's hands —
    //   Tess lowering / hauling you from a window or a roof edge; give her `haul_line` / `hand_over_hand` while the `y` keys move) } and a
    //   SECOND rider: an actor `ride: "<id>", seat: "rider2"` hangs beside the first in a harness (pose harness_hang, his own pose steps
    //   win) — two on one line. List the first rider (`seat: "rider"`) before the second among the actors.
    if (OBJ.rope_drop) {
      const R0 = OBJ.rope_drop;
      const prox = (o, t, S) => {
        const T = o.top; if (!T || Array.isArray(T) || !T.actor || !S) return o;
        const A = S.actors[T.actor]; if (!A) return { ...o, top: [960, -40] };
        const p = posBefore(A, t), f = faceBefore(A, t) || 1, s = (A.s || scaleAt(S.plate, p[1])) * (A.spec.height || 1);
        return { ...o, top: [p[0] + f * (T.dx ?? 18) * s, p[1] - (T.dy ?? 72) * s] };
      };
      OBJ.rope_drop = wrap16(R0, {
        draw: (E, o, t, on, S) => R0.draw(E, prox(o, t, S || o._stage), t, on, S),
        seat(o, sk, t, S) {
          const q = prox(o, t, S); if (sk !== "rider2") return R0.seat(q, sk, t, S);
          const r = R0.seat(q, "rider", t, S); if (!r || !Number.isFinite(r.x)) return r;
          const f = r.face || 1, off = rotV([-f * 15 * r.s, 6 * r.s], r.rot || 0);
          return { ...r, x: r.x + off[0], y: r.y + off[1], face: f, pose: o.pose2 || "harness_hang", z: (r.z ?? r.y) + 0.5 };
        },
        point: (E, o, name, t, S) => R0.point(E, prox(o, t, S), name, t, S),
      });
    }

    // ================================================================ (4) steps: board, haul_aboard, tear_free, fumble, squeeze
    // { t, board: "<obj id>" | { obj, seat?, dur? (0.7), arc? (22 px), gait? ("jump"), pose?, end?, until? } } — from where he stands he
    //   jumps / climbs onto an object's seat (cradle p:u / mid, trolley rear / front, lift_car in, train door / cab …) and rides it from
    //   t + dur: writes the `go` to the seat's spot at that time + `ride` / `seat` / `rideOn` (unless he already rides something else).
    //   Out of a window onto the cradle: `climb_sill` pose first, then `board`. A rider with no pose steps takes the seat's own pose; with
    //   pose steps, `end` (default the seat's pose name or "stand") is set at the landing.
    // { t, haul_aboard: { target, obj, seat? ("door"), dur? (0.9) } } on the hauler (in the cab door, on the cradle): reach down, grab the
    //   collar, haul back (haul_collar_reach → haul_collar); the target is lifted aboard by a `board` (pose climb_sill on the way).
    // { t, tear_free: "<dead key>" | { by, dur? (0.7), d? (16 units) } } — the dead one's hand closes on his near sleeve (it reaches,
    //   he leans back in tear_pull), at 0.7 × dur he rips free (a jerk away + white rip marks at the sleeve), the dead one staggers.
    // { t, fumble: true | { dur? (0.6) } } — the held prop twists and nearly drops (rot keys), both hands snatch it (fumble_catch), then
    //   back to the pose before.
    // { t, squeeze: { to: [x, y], dur? (1.4), end? } } — side-on through a narrow gap (pose squeeze, a slow slide) to `to`.
    function seatAt16(S, id, seat, t) {
      const ob = S.objs.find((x) => x.o.id === id); if (!ob) return null;
      try {
        if (ob.o.type === "train") return trainSeat(ob.E, ob.o, seat || "door", t, S);
        const F = OBJ[ob.o.type]; if (F && F.seat) return F.seat(ob.o, seat, t, S);
      } catch (e) { return null; }
      return null;
    }
    function steps16(S) {
      const sortDo = (A) => A.do.sort((a, b) => a.t - b.t);
      // haul_aboard first: it writes a board on the target
      for (const A of S.list) for (const q of A.do || []) {
        if (!q.haul_aboard || q._h16) continue; hid(q, "_h16", true);
        const H = q.haul_aboard, B = H.target && S.actors[H.target]; if (!B) continue;
        const du = H.dur ?? 0.9, prev = lastPose16(A, q.t);
        A.do.push({ t: q.t, pose: "haul_collar_reach" }, { t: q.t + du * 0.45, pose: "haul_collar" }, { t: q.t + du + 0.3, pose: H.end || prev });
        (B.do ||= []).push({ t: q.t + 0.08, pose: "climb_sill" }, { t: q.t + 0.12, board: { obj: H.obj, seat: H.seat || "door", dur: du, gait: "jump", arc: 10, end: H.targetEnd || "stand" } });
        sortDo(A); sortDo(B);
      }
      for (const A of S.list) {
        if (!A.do || !A.do.length) continue;
        const add = [];
        for (const q of A.do) {
          if (q.board && !q._b16) {
            hid(q, "_b16", true);
            const B = typeof q.board === "string" ? { obj: q.board } : q.board, id = B.obj || B.ride, du = B.dur ?? 0.7, t1 = q.t + du;
            const ob = S.objs.find((x) => x.o.id === id), seat = B.seat || A.seat || (ob && ob.o.type === "train" ? "door" : ob && ob.o.type === "trolley" ? "rear" : "mid");
            const p = seatAt16(S, id, seat, t1); if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
            add.push({ t: q.t, go: { to: [p.x, p.y], gait: B.gait || "jump", dur: du, arc: B.arc ?? 22, land: false, ...(B.pose ? { pose: B.pose } : {}) } });
            if (!A.ride) { A.ride = id; A.seat = seat; }
            if (A.ride === id) A.rideOn = [...(A.rideOn || []).filter(([a, b]) => b <= q.t), [t1, B.until ?? 1e9]];
            if (A.do.some((r) => r.pose !== undefined && r.t <= t1) || B.end) add.push({ t: t1 + 0.02, pose: B.end || (typeof p.pose === "string" ? p.pose : "stand") });
          }
          if (q.tear_free && !q._t16) {
            hid(q, "_t16", true);
            const T = typeof q.tear_free === "string" ? { by: q.tear_free } : q.tear_free, du = T.dur ?? 0.7, Z = T.by && S.actors[T.by], prev = lastPose16(A, q.t);
            const f0 = faceBefore(A, q.t) || 1, away = Z ? -(Math.sign(posBefore(Z, q.t)[0] - posBefore(A, q.t)[0]) || f0) : -f0, tr = q.t + du * 0.7;
            add.push({ t: q.t, pose: "tear_pull" }, { t: tr, slide: { d: T.d ?? 16, dir: away, dur: 0.18 } }, { t: q.t + du, pose: prev });
            if (Z) { (Z.do ||= []).push({ t: Math.max(0, q.t - 0.25), pose: Z.spec && Z.spec.kind === "zombie" ? "z_reach_up" : "reach_forward" }, { t: Math.max(0, q.t - 0.05), pose: "reach_forward" }, { t: tr, pose: "stagger" }, { t: tr, slide: { d: 8, dir: -away, dur: 0.2 } }, { t: tr + 0.7, pose: Z.spec && Z.spec.kind === "zombie" ? "z_stand" : "stand" }); sortDo(Z); }
            const ro = { type: "__rip16", actor: A.key, rips: [tr], _stage: S }, g = el("g", {}, S.front); S.objs.push({ o: ro, g, E: OBJ.__rip16.make(g, ro), sortable: false });
          }
          if (q.fumble && !q._f16) {
            hid(q, "_f16", true);
            const F = q.fumble === true ? {} : q.fumble, du = F.dur ?? 0.6, pr = propAt16(A, q.t), prev = lastPose16(A, q.t);
            add.push({ t: q.t + 0.08, pose: "fumble_catch" }, { t: q.t + du, pose: prev });
            if (pr) { const P0 = typeof pr === "string" ? { type: pr } : pr, r0 = P0.rot || 0; [[0, 38], [0.12, -24], [0.26, 58], [0.42, 12], [du, 0]].forEach(([dt, r]) => add.push({ t: q.t + dt, prop: { ...P0, rot: r0 + r } })); }
          }
          if (q.squeeze && !q._s16) {
            hid(q, "_s16", true);
            const Q = q.squeeze, du = Q.dur ?? 1.4, prev = lastPose16(A, q.t);
            if (Q.to) add.push({ t: q.t, pose: "squeeze" }, { t: q.t + 0.05, go: { to: Q.to, gait: "slide", dur: du, ease: "inOut" } }, { t: q.t + du + 0.15, pose: Q.end || prev });
          }
        }
        if (add.length) { A.do.push(...add); sortDo(A); }
      }
    }
    // the rip marks at the sleeve (tear_free)
    OBJ.__rip16 = {
      make(g, o) { return { G: g, L: Array.from({ length: 6 }, () => el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 2.4, "stroke-linecap": "round", opacity: 0 }, g)), scrap: el("path", { fill: "#d9d4c8", stroke: INK, "stroke-width": 1, opacity: 0 }, g) }; },
      draw(E, o, t, on, S) {
        const hp = S && actPt(S, o.actor, "hand1"); let best = null;
        for (const r of o.rips || []) if (t >= r && t < r + 0.9) best = t - r;
        if (!hp || best == null || !on) { E.L.forEach((p) => p.setAttribute("opacity", 0)); E.scrap.setAttribute("opacity", 0); return; }
        const s = hp[2] || 1, u = best / 0.3;
        E.L.forEach((p, k) => { if (best > 0.3) { p.setAttribute("opacity", 0); return; } const a = -1.2 + k * 0.5, r0 = (6 + 10 * u) * s, r1 = (12 + 16 * u) * s; p.setAttribute("d", `M${n1(hp[0] + Math.cos(a) * r0)},${n1(hp[1] + Math.sin(a) * r0)} L${n1(hp[0] + Math.cos(a) * r1)},${n1(hp[1] + Math.sin(a) * r1)}`); p.setAttribute("stroke-width", n2(Math.max(1, 1.6 * s))); p.setAttribute("opacity", n2(1 - u)); });
        const fy = best * best * 260 * s, sx = best * 30 * s;
        E.scrap.setAttribute("d", `M${n1(hp[0] + sx)},${n1(hp[1] + fy)} l${n1(5 * s)},${n1(-2 * s)} l${n1(2 * s)},${n1(4 * s)} l${n1(-6 * s)},${n1(2 * s)} Z`); E.scrap.setAttribute("opacity", n2(1 - best / 0.9));
      },
    };
    Object.defineProperty(OBJ, "__rip16", { enumerable: false });

    // ================================================================ (5) crowd phase "fill" — the dead fill a room's seats / spots
    // phases: [{ at, behavior: "fill", spots: [[x, y], …] (one per member: bench places, the jury box, the aisle, the bench steps), from?:
    //   [[x, y], …] (the shared way in: the door, the aisle — every member walks it first, single file), speed? (m/s, 0.9 | 3 with gait
    //   "run"), gait?, gap? (s between members, 0.7), spread? }] — a `paths` phase with one line per member (from … + its spot): member i
    //   takes spot i. They stop at their spots (paths is the crowd's last movement phase); crowd `look` turns them to the gavel.
    function fill16(S) {
      for (const cw of S.crowds) for (const ph of cw.C.phases || []) {
        if (!ph || ph.behavior !== "fill" || ph._f16) continue;
        hid(ph, "_f16", true);
        const from = ph.from || [];
        ph.behavior = "paths"; ph.lines = (ph.spots || []).map((s) => [...from, s]);
        if (!ph.lines.length) ph.lines = [[[960, 900], [960, 900]]];
      }
    }

    // ================================================================ (6) fire_chain — fires catching one after another along a line
    // { type: "fire_chain", points: [[x, y, w?, h?], …] (each fire's base: shelf after shelf, in the order they catch), at? (0), gap? (s,
    //   0.6), w? (px, 70), h? (px, 110), grow? (0.8), glow?: true, die?: [t, dur] } → one `fire` per point with at = at + i × gap (a fire
    //   ROW where they stand side by side). "He backs away with the torch, the shelves go up behind him" = points from him outward.
    OBJ.fire_chain = { make: () => ({}), draw: () => {} };
    function fireChain16(S) {
      for (const ob of S.objs.slice()) {
        const o = ob.o; if (o.type !== "fire_chain" || o._fc16) continue; hid(o, "_fc16", true);
        (o.points || []).forEach((p, i) => {
          const fo = { type: "fire", x: p[0], y: p[1], w: p[2] ?? o.w ?? 70, h: p[3] ?? o.h ?? 110, at: (o.at ?? 0) + i * (o.gap ?? 0.6), grow: o.grow ?? 0.8, glow: o.glow ?? true, ...(o.die ? { die: o.die } : {}), ...(o.until != null ? { until: o.until } : {}) };
          fo._stage = S; const g = el("g", {}, S.back); S.objs.push({ o: fo, g, E: OBJ.fire.make(g, fo, sid(S.shot.id, "fc" + i + String(o.id || ""))), sortable: false });
        });
      }
    }

    // ================================================================ (7) whisper_arc — a whisper / two knocks running round the dome wall
    // { type: "whisper_arc", from, to ([x, y] | { actor, at: "mouth" | "head" }), along?: [[x, y], …] (the curve the sound runs on — the
    //   dome's wall seen in perspective; from / to are prepended / appended when given), curve? (px: the bow of a plain from → to line, +
    //   = up; default 0.22 × the distance), at? (0: the time the sound leaves; `start` = the same, keeping the object on before it), dur? (2.4 s:
    //   its travel), gap? (px between dots, 15), r? (dot px, 2.5), color? ("#e8f1ff"), alpha? (0.72), tail? (0.5 of the line lit behind
    //   the head), fade? (1.1 s after it arrives), knock?: true (two small ring marks travel the line 0.28 s apart, instead of the
    //   whisper's sound marks), size? (1) } — small, pale, thin: no text. The receiver's head turn = his own `head` / `face` step at
    //   start + dur.
    const crPts = (P, n) => { // Catmull-Rom through P, n samples per span
      if (P.length < 3) return P.slice();
      const out = [];
      for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
        for (let k = 0; k < n; k++) { const u = k / n, u2 = u * u, u3 = u2 * u; out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u3))); } }
      out.push(P[P.length - 1]); return out;
    };
    const arcLen = (P) => { const c = [0]; for (let i = 1; i < P.length; i++) c.push(c[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return c; };
    const atLen = (P, c, d) => { let i = 1; while (i < P.length - 1 && c[i] < d) i++; const L = (c[i] - c[i - 1]) || 1e-6, u = clamp((d - c[i - 1]) / L, 0, 1); return { p: [lerp(P[i - 1][0], P[i][0], u), lerp(P[i - 1][1], P[i][1], u)], dir: [(P[i][0] - P[i - 1][0]) / L, (P[i][1] - P[i - 1][1]) / L] }; };
    OBJ.whisper_arc = {
      make(g, o) { toFront16(g, o); const E = { G: el("g", {}, g), col: o.color || "#e8f1ff" }; E.dots = el("path", { fill: E.col, stroke: "none" }, E.G); E.mk = el("path", { fill: "none", stroke: E.col, "stroke-linecap": "round" }, E.G); E.ring = el("path", { fill: "none", stroke: E.col }, E.G); return E; },
      draw(E, o, t, on, S) {
        vis(E.G, on); if (!on) return;
        const a = ptOf(S, o.from, t), b = ptOf(S, o.to, t), base = (o.along || []).map((p) => [p[0], p[1]]);
        let P = [...(a ? [a.slice(0, 2)] : []), ...base, ...(b ? [b.slice(0, 2)] : [])];
        if (P.length < 2) { E.G.setAttribute("opacity", 0); return; }
        if (P.length === 2) { const d = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), bow = o.curve ?? 0.22 * d, m = [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2 - bow]; P = [P[0], m, P[1]]; }
        P = crPts(P, 14); const c = arcLen(P), L = c[c.length - 1], t0 = o.start ?? o.at ?? 0, du = o.dur ?? 2.4, u = clamp((t - t0) / du, 0, 1);
        const fade = t - t0 - du > 0 ? 1 - clamp((t - t0 - du) / (o.fade ?? 1.1), 0, 1) : 1, A0 = (o.alpha ?? 0.72) * fade, sz = o.size ?? 1;
        if (t < t0 || A0 <= 0.003) { E.dots.setAttribute("d", "M0,0"); E.mk.setAttribute("d", "M0,0"); E.ring.setAttribute("d", "M0,0"); return; }
        const gap = o.gap ?? 15, r = (o.r ?? 2.5) * sz, head = u * L, tail = (o.tail ?? 0.5) * L;
        let d = ""; for (let s = 0; s <= head; s += gap) { const k = 1 - clamp((head - s) / Math.max(1, tail), 0, 1); if (k <= 0.02) continue; const q = atLen(P, c, s).p, rr = r * (0.45 + 0.55 * k); d += `M${n1(q[0] - rr)},${n1(q[1])} a${n2(rr)},${n2(rr)} 0 1,0 ${n2(2 * rr)},0 a${n2(rr)},${n2(rr)} 0 1,0 ${n2(-2 * rr)},0 Z `; }
        E.dots.setAttribute("d", d || "M0,0"); E.dots.setAttribute("opacity", n3(A0 * (o.knock ? 0.45 : 1)));
        if (o.knock) {
          let rd = ""; for (const dk of [0, 0.28]) { const uk = clamp((t - t0 - dk) / du, 0, 1); if (t - t0 - dk < 0 || t - t0 - dk > du + 0.35) continue; const q = atLen(P, c, uk * L).p, pop = uk >= 1 ? clamp((t - t0 - dk - du) / 0.35, 0, 1) : 0;
            for (const rr of [5, 9.5]) { const R = rr * sz * (1 + 0.8 * pop) * (0.9 + 0.1 * Math.sin((t - dk) * 18)); rd += `M${n1(q[0] - R)},${n1(q[1])} a${n2(R)},${n2(R * 0.8)} 0 1,0 ${n2(2 * R)},0 a${n2(R)},${n2(R * 0.8)} 0 1,0 ${n2(-2 * R)},0 Z `; } }
          E.ring.setAttribute("d", rd || "M0,0"); E.ring.setAttribute("stroke-width", n2(1.6 * sz)); E.ring.setAttribute("opacity", n3(A0 * 1.4)); E.mk.setAttribute("d", "M0,0");
        } else {
          E.ring.setAttribute("d", "M0,0");
          if (u < 1) { const H = atLen(P, c, head), nx = -H.dir[1], ny = H.dir[0]; let md = ""; for (const k of [1, 2]) { const R = (5 + 5 * k) * sz, cx = H.p[0] - H.dir[0] * R * 0.6, cy = H.p[1] - H.dir[1] * R * 0.6; md += `M${n1(cx + nx * R * 0.7 + H.dir[0] * R * 0.2)},${n1(cy + ny * R * 0.7 + H.dir[1] * R * 0.2)} Q${n1(cx + H.dir[0] * R)},${n1(cy + H.dir[1] * R)} ${n1(cx - nx * R * 0.7 + H.dir[0] * R * 0.2)},${n1(cy - ny * R * 0.7 + H.dir[1] * R * 0.2)} `; }
            E.mk.setAttribute("d", md); E.mk.setAttribute("stroke-width", n2(1.5 * sz)); E.mk.setAttribute("opacity", n3(A0)); } else E.mk.setAttribute("d", "M0,0");
        }
      },
    };

    // ================================================================ (8) ring_burst — a hit that RINGS (a gavel blow, a bolt, a bell)
    // { type: "ring_burst", x, y | pt: [x, y] | { actor, at } | { obj, pt }, rings: [t, …] (each blow), size? (px, 34), color?
    //   ("#fff3cf"), n? (2 rings), spokes? (8), dur? (0.5) } — two rings + short spokes bursting out from the point, fading in `dur`.
    //   Crowds turn to it with crowd `look: [{ at, to: [x, y] }]` (the gavel call: the dead turn toward each blow).
    const ringD = (x, y, R, k) => `M${n1(x - R)},${n1(y)} a${n2(R)},${n2(R * k)} 0 1,0 ${n2(2 * R)},0 a${n2(R)},${n2(R * k)} 0 1,0 ${n2(-2 * R)},0 Z `;
    const ringBurst = (E, x, y, ts, t, o) => {
      const du = o.dur ?? 0.5, sz = o.size ?? 34, n = o.n ?? 2, ns = o.spokes ?? 8; let rd = "", sd = "", best = 0;
      for (const t0 of ts) { const tau = t - t0; if (tau < 0 || tau > du) continue; const u = tau / du; best = Math.max(best, 1 - u);
        for (let i = 0; i < n; i++) { const R = sz * (0.35 + u * (0.9 + 0.55 * i)); rd += ringD(x, y, R, 0.86); }
        for (let i = 0; i < ns; i++) { const a = (i / ns) * Math.PI * 2 + 0.3, r0 = sz * (0.45 + 0.9 * u), r1 = r0 + sz * 0.35 * (1 - u); sd += `M${n1(x + Math.cos(a) * r0)},${n1(y + Math.sin(a) * r0 * 0.86)} L${n1(x + Math.cos(a) * r1)},${n1(y + Math.sin(a) * r1 * 0.86)} `; } }
      E.rg.setAttribute("d", rd || "M0,0"); E.sp.setAttribute("d", sd || "M0,0");
      E.rg.setAttribute("opacity", n3(best)); E.sp.setAttribute("opacity", n3(best)); E.rg.setAttribute("stroke-width", n2(Math.max(1.2, sz * 0.07))); E.sp.setAttribute("stroke-width", n2(Math.max(1.2, sz * 0.08)));
    };
    const ringEls = (g, col) => ({ rg: el("path", { fill: "none", stroke: col, opacity: 0 }, g), sp: el("path", { fill: "none", stroke: col, "stroke-linecap": "round", opacity: 0 }, g) });
    OBJ.ring_burst = {
      make(g, o) { toFront16(g, o); return ringEls(el("g", {}, g), o.color || "#fff3cf"); },
      draw(E, o, t, on, S) { const p = on ? (o.pt ? ptOf(S, o.pt, t) : [o.x, o.y]) : null; if (!p) { E.rg.setAttribute("opacity", 0); E.sp.setAttribute("opacity", 0); return; } ringBurst(E, p[0], p[1], tl(o.rings), t, o); },
    };

    // ================================================================ (9) oak_doors — the courtroom's oak double doors, seen from the front
    // { type: "oak_doors", id, x (the seam, stage px), y (the floor), w (both leaves, px), h (px), color? ("#5e3a1f"), frame?: true (a
    //   dark architrave), eye? (0.55: the camera height as a fraction of h — the perspective of a leaf swinging toward the lens),
    //   open?: [[t, 0..1]] (both leaves swing TOWARD the camera, 1 ≈ 85°; keys 1 → 0 = slammed shut), bow?: [[t, 0..1]] (the leaves
    //   bulge out under the weight behind: the seam bows open into a dark slit at mid height, panels curve), thump?: [t…] | [[t, amp]]
    //   (a jump under fists / shoulders, ≈ 0.25 s), crack?: [{ at, leaf?: 0 | 1 (0 left), line?: [[u, v], …] (leaf units: u 0 hinge … 1
    //   seam, v 0 floor … 1 top), dur? (0.5) }] (a white crack runs down a panel), burst?: t | { at } (both leaves fly open toward the
    //   camera and slam the walls, splinters + dust — the dead pour through: crowd `pour_in` / `move` from the dark opening), lock?: t
    //   (a key turned: a small click star at the keyhole), brace?: { from: [x, y] (the tube's foot on the floor), to?: [u, v] (on the
    //   leaf, default [0.92, 0.45] of leaf 1), ring?: [t…] (its clamp bolt rings: ring_burst), color? } (the scaffold tube jammed against
    //   them), splinters?: true, z? } — two raised-panel oak leaves (three panels each), brass ring pulls, the dark opening behind. Cover
    //   the PAINTED doors exactly (measure them). Points: seam, lock, leaf0 / leaf1 (leaf centres), brace (the tube's door end).
    const OAK_PANELS = [[0.15, 0.06, 0.85, 0.3], [0.15, 0.36, 0.85, 0.63], [0.15, 0.69, 0.85, 0.93]];
    function oakState(o, t) {
      const bst = o.burst == null ? null : typeof o.burst === "number" ? o.burst : o.burst.at;
      let th = clamp(kv(o.open, t, 0), 0, 1) * 1.48;
      if (bst != null && t >= bst) { const tau = t - bst; th = Math.max(th, 1.5 * EASE.out(clamp(tau / 0.2, 0, 1)) - (tau > 0.2 ? 0.12 * Math.exp(-6 * (tau - 0.2)) * Math.abs(Math.sin((tau - 0.2) * 14)) : 0)); }
      let j = 0; for (const k of tl(o.thump)) { const t0 = Array.isArray(k) ? k[0] : k, A = Array.isArray(k) ? k[1] ?? 1 : 1, tau = t - t0; if (tau >= 0 && tau < 0.5) j += A * Math.exp(-10 * tau) * Math.sin(tau * 38 + 0.6) * 0.9; }
      const b = clamp(kv(o.bow, t, 0), 0, 1.4) + j * 0.5;
      return { th, b, bst };
    }
    function oakMap(o, side, u, v, st) {
      // side -1 = left leaf (hinge at x − w/2), +1 = right leaf; u 0 hinge … 1 seam, v 0 floor … 1 top
      const w = o.w || 200, h = o.h || 400, lw = w / 2, hx = o.x + side * lw, dir = -side, yh = o.y - (o.eye ?? 0.55) * h;
      const th = st.th, k = 1 + 0.38 * u * Math.sin(th), bw = st.b * Math.sin(Math.PI * clamp(v, 0, 1)) * Math.pow(u, 1.4);
      const x = hx + dir * u * lw * Math.cos(th) - dir * bw * 0.06 * w, kk = k * (1 + 0.07 * bw), yv = o.y - v * h;
      return [x, yh + (yv - yh) * kk];
    }
    OBJ.oak_doors = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), col: o.color || "#5e3a1f" }, col = E.col, dk = shadeHex(col, 0.72), lt = shadeHex(col, 1.18);
        E.hole = Pth(E.G, "M0,0", "#0b0c0f", 0);
        if (o.frame) E.frame = Pth(E.G, "M0,0", shadeHex(col, 0.55), 2.6);
        E.leaves = [-1, 1].map((side) => {
          const L = { side, G: el("g", {}, E.G) };
          L.body = Pth(L.G, "M0,0", col, 2.6); L.edge = Pth(L.G, "M0,0", dk, 2);
          L.pan = OAK_PANELS.map(() => ({ o: Pth(L.G, "M0,0", lt, 1.6), i: Pth(L.G, "M0,0", null, 0, { stroke: dk, "stroke-width": 1.4 }) }));
          L.grain = Pth(L.G, "M0,0", null, 0, { stroke: dk, "stroke-width": 1, opacity: 0.6 });
          L.pull = Pth(L.G, "M0,0", null, 0, { stroke: "#c9a64a", "stroke-width": 2.4 });
          L.crk = [Pth(L.G, "M0,0", null, 0, { stroke: "#2a1a10", "stroke-width": 3.6 }), Pth(L.G, "M0,0", null, 0, { stroke: "#fbf6ea", "stroke-width": 1.6 })];
          return L;
        });
        E.key = Pth(E.G, "M0,0", "#1a1a1a", 0);
        E.click = Pth(E.G, "M0,0", null, 0, { stroke: "#fff1b0", "stroke-width": 1.6, opacity: 0 });
        if (o.brace) { E.tube = [Pth(E.G, "M0,0", null, 0, { stroke: INK, "stroke-width": 9 }), Pth(E.G, "M0,0", null, 0, { stroke: o.brace.color || "#aab2b8", "stroke-width": 5.4 }), Pth(E.G, "M0,0", null, 0, { stroke: "#e6ebee", "stroke-width": 1.4 })]; E.clampB = Pth(E.G, "M0,0", "#5b646b", 1.8); E.ring = ringEls(el("g", {}, E.G), "#fff3cf"); }
        const r = rng(hash("oak" + (id || "") + (o.seed ?? 0)));
        E.spl = Array.from({ length: o.splinters === false ? 0 : 16 }, (_, i) => ({ e: Pth(E.G, "M0,0", i % 3 ? lt : col, 1.2, { opacity: 0 }), a: -Math.PI * (0.15 + 0.7 * r()), v: 260 + 420 * r(), sp: (r() - 0.5) * 14, L: 8 + 14 * r(), side: i % 2 ? 1 : -1, y0: 0.25 + 0.55 * r() }));
        E.dust = Array.from({ length: 6 }, () => el("circle", { fill: "#cfc6b4", stroke: "#8e8676", "stroke-width": 1, opacity: 0 }, E.G));
        return E;
      },
      draw(E, o, t, on, S) {
        adopt16(E, o, S); vis(E.G, on); if (!on) return;
        o._z = o.z ?? o.y;
        const st = oakState(o, t), w = o.w || 200, h = o.h || 400;
        E.hole.setAttribute("d", polyD16([[o.x - w / 2, o.y], [o.x - w / 2, o.y - h], [o.x + w / 2, o.y - h], [o.x + w / 2, o.y]]));
        if (E.frame) { const f = w * 0.06; E.frame.setAttribute("d", polyD16([[o.x - w / 2 - f, o.y], [o.x - w / 2 - f, o.y - h - f], [o.x + w / 2 + f, o.y - h - f], [o.x + w / 2 + f, o.y], [o.x + w / 2, o.y], [o.x + w / 2, o.y - h], [o.x - w / 2, o.y - h], [o.x - w / 2, o.y]])); }
        for (const L of E.leaves) {
          const M = (u, v) => oakMap(o, L.side, u, v, st), N = 8;
          const out = []; for (let i = 0; i <= N; i++) out.push(M(0, i / N)); for (let i = 0; i <= N; i++) out.push(M(1, 1 - i / N));
          L.body.setAttribute("d", polyD16(out));
          L.edge.setAttribute("d", polyD16([M(0.97, 0), M(0.97, 1), M(1, 1), M(1, 0)]));
          L.pan.forEach((Q, i) => { const [u0, v0, u1, v1] = OAK_PANELS[i], ring = []; for (let k = 0; k <= 4; k++) ring.push(M(u0, v0 + (v1 - v0) * k / 4)); for (let k = 0; k <= 4; k++) ring.push(M(u1, v1 - (v1 - v0) * k / 4));
            Q.o.setAttribute("d", polyD16(ring)); const a = 0.06, b = 0.03; Q.i.setAttribute("d", lineD([M(u0 + a, v0 + b), M(u0 + a, v1 - b), M(u1 - a, v1 - b)])); });
          let gd = ""; for (const gu of [0.08, 0.5, 0.92]) gd += lineD([M(gu, 0.03), M(gu, 0.5), M(gu, 0.97)]) + " ";
          L.grain.setAttribute("d", gd);
          const pc = M(0.9, 0.5), rr = Math.max(2, w * 0.022) * (1 + 0.3 * Math.sin(st.th));
          L.pull.setAttribute("d", ringD(pc[0], pc[1] + rr, rr, 1.15));
          const cr = (o.crack || []).filter((c) => (c.leaf ?? 1) === (L.side < 0 ? 0 : 1) && t >= c.at);
          let cd = ""; for (const c of cr) { const line = c.line || [[0.55, 0.98], [0.48, 0.82], [0.6, 0.66], [0.5, 0.5], [0.58, 0.36], [0.46, 0.18]], p = clamp((t - c.at) / (c.dur ?? 0.5), 0, 1), n = line.length - 1, upto = p * n; const pts = [];
            for (let k = 0; k <= Math.floor(upto); k++) pts.push(M(line[k][0], line[k][1])); if (upto < n) { const k = Math.floor(upto), f = upto - k; pts.push(M(lerp(line[k][0], line[k + 1][0], f), lerp(line[k][1], line[k + 1][1], f))); }
            cd += lineD(pts) + " "; }
          L.crk.forEach((p) => p.setAttribute("d", cd || "M0,0"));
        }
        const kp = oakMap(o, 1, 0.93, 0.45, st); E.key.setAttribute("d", `M${n1(kp[0] - 1.6)},${n1(kp[1] - 3)} a1.6,1.6 0 1,1 3.2,0 L${n1(kp[0] + 1)},${n1(kp[1] + 4)} L${n1(kp[0] - 1)},${n1(kp[1] + 4)} Z`);
        const lk = o.lock != null ? t - o.lock : -1;
        if (lk >= 0 && lk < 0.3) { const R = 4 + lk * 40; let d = ""; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; d += `M${n1(kp[0] + Math.cos(a) * R * 0.4)},${n1(kp[1] + Math.sin(a) * R * 0.4)} L${n1(kp[0] + Math.cos(a) * R)},${n1(kp[1] + Math.sin(a) * R)} `; } E.click.setAttribute("d", d); E.click.setAttribute("opacity", n2(1 - lk / 0.3)); } else E.click.setAttribute("opacity", 0);
        if (E.tube) {
          const B = o.brace, uv = B.to || [0.92, 0.45], dp = oakMap(o, 1, uv[0], uv[1], st), fp = B.from || [o.x + w * 0.35, o.y + h * 0.12], d = `M${pp(fp)} L${pp(dp)}`;
          E.tube.forEach((p) => p.setAttribute("d", d)); const cx = lerp(fp[0], dp[0], 0.82), cy = lerp(fp[1], dp[1], 0.82), cs = Math.max(4, w * 0.03);
          E.clampB.setAttribute("d", `M${n1(cx - cs)},${n1(cy - cs * 0.7)} L${n1(cx + cs)},${n1(cy - cs * 0.7)} L${n1(cx + cs)},${n1(cy + cs * 0.7)} L${n1(cx - cs)},${n1(cy + cs * 0.7)} Z`);
          ringBurst(E.ring, cx, cy, tl(B.ring), t, { size: Math.max(18, w * 0.16) });
        }
        // the burst: splinters off the seam / lock, dust at the foot
        const bt = st.bst == null ? -1 : t - st.bst;
        E.spl.forEach((P) => { if (bt < 0 || bt > 1.1) { P.e.setAttribute("opacity", 0); return; } const x0 = o.x + P.side * 4, y0 = o.y - P.y0 * h, sc = w / 220, x = x0 + Math.cos(P.a) * P.v * bt * sc * P.side * -1, y = y0 + Math.sin(P.a) * P.v * bt * sc + 0.5 * 1400 * sc * bt * bt, an = P.sp * bt;
          const L2 = P.L * sc; P.e.setAttribute("d", `M${n1(x - Math.cos(an) * L2)},${n1(y - Math.sin(an) * L2)} L${n1(x + Math.cos(an) * L2)},${n1(y + Math.sin(an) * L2)} L${n1(x + Math.cos(an) * L2 + 2)},${n1(y + Math.sin(an) * L2 + 2)} Z`); P.e.setAttribute("opacity", n2(1 - bt / 1.1)); });
        E.dust.forEach((p, k) => { const a = bt - k * 0.03; if (a < 0 || a > 1.3) { p.setAttribute("opacity", 0); return; } const u = a / 1.3, sd = k % 2 ? 1 : -1; p.setAttribute("cx", n1(o.x + sd * w * (0.1 + 0.5 * u + k * 0.04))); p.setAttribute("cy", n1(o.y - h * (0.03 + 0.08 * u))); p.setAttribute("r", n1(w * (0.03 + 0.09 * u))); p.setAttribute("opacity", n2(0.7 * (1 - u))); });
      },
      point(E, o, name, t) {
        const st = oakState(o, t), w = o.w || 200, h = o.h || 400;
        if (name === "lock") return oakMap(o, 1, 0.93, 0.45, st); if (name === "leaf0") return oakMap(o, -1, 0.5, 0.5, st); if (name === "leaf1") return oakMap(o, 1, 0.5, 0.5, st);
        if (name === "brace" && o.brace) { const uv = o.brace.to || [0.92, 0.45]; return oakMap(o, 1, uv[0], uv[1], st); }
        return [o.x, o.y - h * 0.5 + 0 * w];
      },
    };

    // ================================================================ (10) fire_door — the steel fire door on ONE link (the Hall of Records)
    // { type: "fire_door", x (the opening's centre), y (its floor), w, h (the opening, px), at_glow? (at_drop − 3: the link starts to
    //   heat), at_drop (the link lets go), dur? (0.24: the drop — fast, heavy, no bounce), window?: true (a small wired-glass pane),
    //   color? ("#6c7378"), paint?: true (false = the door is PAINTED on the plate: only the link, its glow, the dust and the slam are
    //   drawn — drop the painted door with a `plate_drop` piece at the same at_drop + dur, `floor` = y), link?: [x, y] (default above the
    //   hanging door's top centre), dust?: true, z? } — hanging open over the opening in its two guide channels, held on a small chain
    //   link under a hook: the link goes dull red → orange → white (a halo grows, sparks drip), then snaps; the door drops straight down
    //   and seals the opening with a slam (white line along the floor, dust out both sides). Pair: `fx.shake` 0.4 s at the slam, sfx
    //   steel boom; the cold open cuts on the white link (before at_drop). Points: link, bottom, top.
    function fdGeo(o) {
      const w = o.w || 120, h = o.h || 210, wd = w * 1.08, hd = h * 1.03, top0 = o.y - h - 3 - hd;
      return { w, h, wd, hd, top0, link: o.link || [o.x, top0 - Math.max(6, w * 0.07)] };
    }
    const fdDrop = (o, t) => { const du = o.dur ?? 0.24, a = o.at_drop ?? 1e9; return t < a ? 0 : Math.min(1, Math.pow((t - a) / du, 2)); };
    OBJ.fire_door = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, G0 = fdGeo(o), col = o.color || "#6c7378";
        E.guides = Pth(E.G, "M0,0", "#4a5157", 2);
        E.door = el("g", {}, E.G);
        if (o.paint !== false) {
          Pth(E.door, `M${-G0.wd / 2},0 L${G0.wd / 2},0 L${G0.wd / 2},${G0.hd} L${-G0.wd / 2},${G0.hd} Z`, col, 2.6);
          let rib = ""; for (let k = 1; k < 6; k++) { const x = -G0.wd / 2 + (G0.wd * k) / 6; rib += `M${n1(x)},${n1(G0.hd * 0.04)} L${n1(x)},${n1(G0.hd * 0.9)} `; }
          Pth(E.door, rib, null, 0, { stroke: shadeHex(col, 0.78), "stroke-width": Math.max(1, G0.w * 0.012) });
          Pth(E.door, `M${-G0.wd / 2},${n1(G0.hd * 0.9)} L${G0.wd / 2},${n1(G0.hd * 0.9)} L${G0.wd / 2},${G0.hd} L${-G0.wd / 2},${G0.hd} Z`, shadeHex(col, 0.7), 1.6);
          Pth(E.door, `M${n1(-G0.wd / 2 + 3)},3 L${n1(G0.wd / 2 - 3)},3`, null, 0, { stroke: shadeHex(col, 1.3), "stroke-width": 1.4 });
          if (o.window !== false) { const pw = G0.wd * 0.22, ph = G0.hd * 0.16, px = -pw / 2, py = G0.hd * 0.18; Pth(E.door, `M${n1(px)},${n1(py)} L${n1(px + pw)},${n1(py)} L${n1(px + pw)},${n1(py + ph)} L${n1(px)},${n1(py + ph)} Z`, "#93aab0", 1.8, { "fill-opacity": 0.85 }); let m = ""; for (let k = -6; k <= 6; k++) { const a = px + (pw * (k + 6)) / 6; m += `M${n1(a)},${n1(py)} L${n1(a - pw / 2)},${n1(py + ph)} M${n1(a - pw)},${n1(py)} L${n1(a - pw / 2)},${n1(py + ph)} `; } const cid = sid(id || o.id || "fd", "fdwc"), cp = el("clipPath", { id: cid }, el("defs", {}, E.door)); el("rect", { x: px, y: py, width: pw, height: ph }, cp); Pth(E.door, m, null, 0, { stroke: "#55666b", "stroke-width": 0.8, "clip-path": `url(#${cid})` }); }
          el("circle", { cx: 0, cy: -2, r: Math.max(2, G0.w * 0.025), fill: "none", stroke: INK, "stroke-width": 1.6 }, E.door); // the eye on top
        }
        E.hook = Pth(E.G, "M0,0", "#3e4449", 1.6);
        E.halo = el("circle", { fill: "#ff9a3a", opacity: 0 }, E.G);
        E.link = [Pth(E.G, "M0,0", null, 0, { stroke: INK, "stroke-width": 3.6 }), Pth(E.G, "M0,0", null, 0, { stroke: "#5e6266", "stroke-width": 2 })];
        E.bits = [Pth(E.G, "M0,0", null, 0, { stroke: "#ffcf7a", "stroke-width": 2, opacity: 0 }), Pth(E.G, "M0,0", null, 0, { stroke: "#ffcf7a", "stroke-width": 2, opacity: 0 })];
        E.drip = Array.from({ length: 6 }, () => el("circle", { fill: "#ffd27a", opacity: 0 }, E.G));
        E.slam = Pth(E.G, "M0,0", null, 0, { stroke: "#fffbe8", "stroke-width": 3, opacity: 0 });
        E.dust = Array.from({ length: 10 }, () => el("circle", { fill: "#bdb6a8", stroke: "#7d776c", "stroke-width": 1, opacity: 0 }, E.G));
        return E;
      },
      draw(E, o, t, on, S) {
        adopt16(E, o, S); vis(E.G, on); if (!on) return;
        o._z = o.z ?? o.y;
        const G0 = fdGeo(o), a = o.at_drop ?? 1e9, ag = o.at_glow ?? a - 3, du = o.dur ?? 0.24, k = fdDrop(o, t), dy = k * (G0.hd + 3), s = G0.w / 120;
        const gx = G0.wd / 2 + 3, top = G0.top0 - 8;
        E.guides.setAttribute("d", `M${n1(o.x - gx - 4)},${n1(o.y)} L${n1(o.x - gx - 4)},${n1(top)} L${n1(o.x - gx + 2)},${n1(top)} L${n1(o.x - gx + 2)},${n1(o.y)} Z M${n1(o.x + gx - 2)},${n1(o.y)} L${n1(o.x + gx - 2)},${n1(top)} L${n1(o.x + gx + 4)},${n1(top)} L${n1(o.x + gx + 4)},${n1(o.y)} Z`);
        E.door.setAttribute("transform", `translate(${n1(o.x)},${n1(G0.top0 + dy)})`);
        const L = G0.link, eye = [o.x, G0.top0 - 2], gl = clamp((t - ag) / Math.max(0.1, a - ag), 0, 1), col = ramp([[0, "#5e6266"], [0.35, "#8a2a12"], [0.7, "#ff7a1a"], [1, "#fff2c0"]], gl);
        E.hook.setAttribute("d", `M${n1(L[0] - 10 * s)},${n1(L[1] - 12 * s)} L${n1(L[0] + 10 * s)},${n1(L[1] - 12 * s)} L${n1(L[0] + 10 * s)},${n1(L[1] - 7 * s)} L${n1(L[0] + 2 * s)},${n1(L[1] - 7 * s)} L${n1(L[0] + 2 * s)},${n1(L[1] - 3 * s)} L${n1(L[0] - 2 * s)},${n1(L[1] - 3 * s)} L${n1(L[0] - 2 * s)},${n1(L[1] - 7 * s)} L${n1(L[0] - 10 * s)},${n1(L[1] - 7 * s)} Z`);
        const lk = `M${n1(L[0] - 2.4 * s)},${n1(L[1] - 4 * s)} L${n1(L[0] - 2.4 * s)},${n1(eye[1] + 1 * s)} Q${n1(L[0])},${n1(eye[1] + 4 * s)} ${n1(L[0] + 2.4 * s)},${n1(eye[1] + 1 * s)} L${n1(L[0] + 2.4 * s)},${n1(L[1] - 4 * s)} Q${n1(L[0])},${n1(L[1] - 7 * s)} ${n1(L[0] - 2.4 * s)},${n1(L[1] - 4 * s)} Z`;
        const intact = t < a;
        E.link.forEach((p) => p.setAttribute("d", intact ? lk : "M0,0")); E.link[1].setAttribute("stroke", col); E.link[0].setAttribute("stroke-width", n2(3.6 * Math.max(0.6, s))); E.link[1].setAttribute("stroke-width", n2(2 * Math.max(0.6, s)));
        const hr = (6 + 26 * gl) * s * (1 + 0.08 * Math.sin(t * 23)); E.halo.setAttribute("cx", n1(L[0])); E.halo.setAttribute("cy", n1((L[1] + eye[1]) / 2)); E.halo.setAttribute("r", n1(hr)); E.halo.setAttribute("fill", gl > 0.8 ? "#ffd27a" : "#ff8a3a"); E.halo.setAttribute("opacity", n3(intact ? 0.55 * gl : Math.max(0, 0.55 * (1 - (t - a) / 0.25))));
        E.drip.forEach((p, i) => { const per = 0.55, ph = ((t * 1.0 + i * 0.37) % per) / per, live = intact && gl > 0.75; if (!live) { p.setAttribute("opacity", 0); return; } p.setAttribute("cx", n1(L[0] + (i % 3 - 1) * 2 * s)); p.setAttribute("cy", n1(eye[1] + ph * 70 * s)); p.setAttribute("r", n1(1.3 * Math.max(0.7, s))); p.setAttribute("opacity", n2(1 - ph)); });
        // the snapped halves fly
        const bt = t - a; E.bits.forEach((p, i) => { if (bt < 0 || bt > 0.7) { p.setAttribute("opacity", 0); return; } const sd = i ? 1 : -1, x = L[0] + sd * (10 + 60 * bt) * s, y = L[1] - 2 * s + (-30 * bt + 400 * bt * bt) * s; p.setAttribute("d", `M${n1(x - 2 * s)},${n1(y)} Q${n1(x)},${n1(y - 3 * s)} ${n1(x + 2 * s)},${n1(y)}`); p.setAttribute("opacity", n2(1 - bt / 0.7)); });
        // the slam: a white line along the floor + dust out both sides
        const st = t - a - du;
        if (st >= 0 && st < 0.12) { E.slam.setAttribute("d", `M${n1(o.x - G0.wd / 2 - 8)},${n1(o.y)} L${n1(o.x + G0.wd / 2 + 8)},${n1(o.y)}`); E.slam.setAttribute("opacity", n2(1 - st / 0.12)); } else E.slam.setAttribute("opacity", 0);
        E.dust.forEach((p, i) => { const q = st - (i >> 1) * 0.03; if (o.dust === false || q < 0 || q > 1.5) { p.setAttribute("opacity", 0); return; } const u = q / 1.5, sd = i % 2 ? 1 : -1; p.setAttribute("cx", n1(o.x + sd * (G0.wd / 2 + (10 + (i >> 1) * 14) * s + 90 * s * Math.sqrt(u)))); p.setAttribute("cy", n1(o.y - (6 + 24 * u + (i >> 1) * 5) * s)); p.setAttribute("r", n1((7 + 22 * u) * s)); p.setAttribute("opacity", n2(0.8 * (1 - u))); });
      },
      point(E, o, name, t) { const G0 = fdGeo(o), dy = fdDrop(o, t) * (G0.hd + 3); return name === "link" ? G0.link : name === "top" ? [o.x, G0.top0 + dy] : [o.x, G0.top0 + G0.hd + dy]; },
    };

    // ================================================================ (11) ceiling_smoke + heat_haze
    // { type: "ceiling_smoke", line: [[x, y, thick?], …] (the ceiling: the smoke's top runs along it; thick = the band's depth px there,
    //   default 60), from? (0: rolls from the line's start | 1: from its end), at? (0), speed? (px/s, 140), color? ("#2e2c2e"), alpha?
    //   (0.72), puff? (px between puffs, 34), until? } — dark smoke rolling along under the ceiling, its front billowing, thickening
    //   behind. { type: "heat_haze", area: [x0, y0, x1, y1], n? (14), alpha? (0.12), color? ("#fff1d6"), at?, until? } — pale wavy
    //   strands rising and wobbling over a fire (the heat shimmer), drawn in front.
    OBJ.ceiling_smoke = {
      make(g, o) { const E = { G: el("g", { opacity: o.alpha ?? 0.72 }, g) }; const n = 80; E.p = Array.from({ length: n }, () => el("circle", { fill: o.color || "#2e2c2e", opacity: 0 }, E.G)); E.hi = Array.from({ length: n }, () => el("path", { fill: "none", stroke: shadeHex(o.color || "#2e2c2e", 1.5), "stroke-width": 1.4, opacity: 0 }, E.G)); return E; },
      draw(E, o, t, on, S) {
        vis(E.G, on); if (!on) return;
        let P = (o.line || [[0, 120], [1920, 120]]).map((q) => [q[0], q[1], q[2] ?? 60]); if (o.from === 1) P = P.slice().reverse();
        const c = arcLen(P), Lt = c[c.length - 1], front = (o.speed ?? 140) * Math.max(0, t - (o.at ?? 0)), gap = o.puff ?? 34;
        E.p.forEach((e, i) => {
          const s0 = i * gap; if (s0 > Math.min(front, Lt) || s0 > Lt) { e.setAttribute("opacity", 0); E.hi[i].setAttribute("opacity", 0); return; }
          const q = atLen(P, c, s0).p; let j = 1; while (j < P.length - 1 && c[j] < s0) j++; const th = lerp(P[j - 1][2], P[j][2], clamp((s0 - c[j - 1]) / ((c[j] - c[j - 1]) || 1), 0, 1));
          const age = (front - s0) / Math.max(1, o.speed ?? 140), grow = clamp(age / 1.2, 0.25, 1), r = th * 0.66 * grow * (0.85 + 0.15 * Math.sin(t * 0.9 + i * 1.7)), roll = (front - s0 < gap * 2) ? Math.sin(t * 3 + i) * 0.15 : 0;
          e.setAttribute("cx", n1(q[0] + Math.sin(i * 2.3) * gap * 0.3)); e.setAttribute("cy", n1(q[1] + r * (0.62 + roll + 0.18 * Math.sin(i * 1.9)))); e.setAttribute("r", n1(r)); e.setAttribute("opacity", 1);
          const h = E.hi[i]; h.setAttribute("d", `M${n1(q[0] - r * 0.6)},${n1(q[1] + r * 0.5)} Q${n1(q[0])},${n1(q[1] + r * 0.1)} ${n1(q[0] + r * 0.6)},${n1(q[1] + r * 0.5)}`); h.setAttribute("opacity", 0.35);
        });
      },
    };
    OBJ.heat_haze = {
      make(g, o) { toFront16(g, o); const E = { G: el("g", { opacity: o.alpha ?? 0.12 }, g) }; E.L = Array.from({ length: o.n ?? 14 }, () => el("path", { fill: "none", stroke: o.color || "#fff1d6", "stroke-width": 2, "stroke-linecap": "round" }, E.G)); return E; },
      draw(E, o, t, on) {
        vis(E.G, on); if (!on) return;
        const [x0, y0, x1, y1] = o.area || [800, 500, 1100, 900], H = y1 - y0;
        E.L.forEach((p, i) => { const fx = (i + 0.5) / E.L.length, x = lerp(x0, x1, fx), ph = ((t * 0.5 + i * 0.37) % 1), yb = y1 - ph * H * 0.6, len = H * 0.35; let d = `M${n1(x)},${n1(yb)}`; for (let k = 1; k <= 8; k++) { const u = k / 8; d += ` L${n1(x + Math.sin(t * 6 + i * 2.1 + u * 7) * 4 * (0.5 + u))},${n1(yb - u * len)}`; } p.setAttribute("d", d); p.setAttribute("opacity", n2(Math.sin(Math.PI * ph))); });
      },
    };

    // ================================================================ (12) train kind "metro" + metro_fx (Line Four's silver cars)
    // train { kind: "metro" } — the silver Line Four metro: the commuter drawing (two sliding doors a side, a window row, a cab at both
    //   ends) in brushed silver with grey doors, 6 cars; side, front and perspective `track` views, doors, dead, lights, riders as any train.
    // { type: "metro_fx", id, train: "<train id>" (SIDE view only: in front / track views it draws nothing), chocks?: true | [i, …]
    //   (yellow steel wheel chocks on the rail, i = wheel index from the front, 0-based; true = every wheel), chockSide? (1: the chock sits
    //   on the wheel's FRONT side — the downhill side when the front faces down the slope; −1 behind), chock_out?: [{ i, at, dir? (+1 =
    //   forward) }] (the track bar knocks it out: a clank star, it skids off and lands upside down), runners?: [{ at, from (car, 1-based),
    //   to (car), speed? (m/s, 4), n? (1), gap? (s, 0.45), kind?: "zombie" | "human", color? }] (figures running INSIDE the train, seen
    //   only through the windows and the door glass: the hero running car to car, the dead pouring after him), slap?: [{ car, win? (index
    //   in that car's window row) | door? (0 | 1: the door glass), at: t | [t…] }] (→ glass_slap hands on that pane: faces hammering the
    //   glass of a standing train), ladder?: { end?: "front" | "rear", color? } (a steel ladder hooked over the roof at the cab end),
    //   fall?: { edge: x (stage px where the bridge deck ends), water: y (the river's surface), splash? (3) } (cars that roll past the
    //   edge droop, tip over it one after another and drop into the river nose first — a big splash each — and sink; the dead inside stay
    //   inside; pass B2: `style: "pitch"` + `from` — see mtPitch below), chock_out[].fly (pass B2: mtChockFly), z? } — riders: `ride: "<metro_fx id>", seat: "roof:u"` (lying flat on the roof, u 0 = the front … 1 = the rear) or
    //   "ladder:v" (on the ladder, v 0 = foot … 1 = top). Points: ladder_foot, ladder_top, roof:u, wheel:i, chock:i.
    if (typeof TRAIN !== "undefined" && TRAIN.commuter && !TRAIN.metro) TRAIN.metro = { ...TRAIN.commuter, color: "#d3d7da", roof: "#99a0a5", door: "#bcc3c7", panel: "#c9ced2", cars: 6 };
    const MT = { Bo: 205, ax: 72, wr: 21, roof: -213, top: -205, wy: [-158, -102], dwy: [-156, -110] };
    function mtTrain(S, o) { const ob = S && S.objs.find((x) => x.o.type === "train" && x.o.id === o.train); return ob && !ob.o.track && ob.o.view !== "front" ? ob : null; }
    function mtCars(tob) { return tob.o._mt16 || hid(tob.o, "_mt16", trainCars(tob.o)); }
    function mtWheels(cars) { const W = []; for (const c of cars) { if (c.loco) continue; for (const bc of [c.xa - MT.Bo, c.xb + MT.Bo]) for (const a of [MT.ax, -MT.ax]) W.push(bc + a); } return W.sort((a, b) => b - a); }
    const mtAt = (S, tob, t) => { const [X, Y, s] = trainAt(tob.o, t, S), f = tob.o.face || 1; return { X, Y, s, f, P: (lx, ly) => [X + f * lx * s, Y + ly * s] }; };
    const mtLadder = (cars, end) => { const last = cars[cars.length - 1]; return end === "rear" ? { foot: [last.xb - 34, 0], top: [last.xb - 2, MT.roof + 1], hook: [last.xb + 12, MT.roof], dir: -1 } : { foot: [34, 0], top: [2, MT.roof + 1], hook: [-12, MT.roof], dir: 1 }; };
    // the dead one / the hero inside, upper body (local train units, facing dir)
    function mtRunner(dir, kind, fill, bob, ph) {
      const hy = -141 + bob, hx = dir * 2, sw = Math.sin(ph) * 14;
      const body = `M${n1(hx)},${n1(hy + 10)} L${n1(hx - dir * 3)},${n1(hy + 50)}`;
      const arms = kind === "zombie" ? `M${n1(hx)},${n1(hy + 18)} L${n1(hx + dir * 22)},${n1(hy + 16 + sw * 0.2)} M${n1(hx)},${n1(hy + 20)} L${n1(hx + dir * 20)},${n1(hy + 24 - sw * 0.2)}` : `M${n1(hx)},${n1(hy + 18)} L${n1(hx + dir * sw * 0.6)},${n1(hy + 38)} M${n1(hx)},${n1(hy + 18)} L${n1(hx - dir * sw * 0.6)},${n1(hy + 38)}`;
      const coat = `M${n1(hx - 11)},${n1(hy + 52)} L${n1(hx - 10)},${n1(hy + 17)} Q${n1(hx)},${n1(hy + 11)} ${n1(hx + 10)},${n1(hy + 17)} L${n1(hx + 11)},${n1(hy + 52)} Z`;
      return { hx, hy, body, arms, coat, fill };
    }
    function mtCarD(c) { // a simplified silver car for the fall (local units)
      const r = 10; let d = `M${n1(c.xb + r)},${MT.top} L${n1(c.xa - r)},${MT.top} Q${n1(c.xa)},${MT.top} ${n1(c.xa)},${MT.top + r} L${n1(c.xa)},-40 L${n1(c.xb)},-40 L${n1(c.xb)},${MT.top + r} Q${n1(c.xb)},${MT.top} ${n1(c.xb + r)},${MT.top} Z`;
      let win = ""; for (const [a, b] of c.wins) win += `M${n1(a)},${MT.wy[0]} L${n1(b)},${MT.wy[0]} L${n1(b)},${MT.wy[1]} L${n1(a)},${MT.wy[1]} Z `;
      let door = "", dwin = ""; for (const dc of c.doors) { door += `M${n1(dc - 37)},-166 L${n1(dc + 37)},-166 L${n1(dc + 37)},-52 L${n1(dc - 37)},-52 Z M${n1(dc)},-166 L${n1(dc)},-52 `; dwin += `M${n1(dc - 31)},${MT.dwy[0]} L${n1(dc - 7)},${MT.dwy[0]} L${n1(dc - 7)},${MT.dwy[1]} L${n1(dc - 31)},${MT.dwy[1]} Z M${n1(dc + 7)},${MT.dwy[0]} L${n1(dc + 31)},${MT.dwy[0]} L${n1(dc + 31)},${MT.dwy[1]} L${n1(dc + 7)},${MT.dwy[1]} Z `; }
      let wh = "", bog = ""; for (const bc of [c.xa - MT.Bo, c.xb + MT.Bo]) { bog += `M${n1(bc - 108)},-42 L${n1(bc + 108)},-42 L${n1(bc + 100)},-24 L${n1(bc - 100)},-24 Z `; for (const a of [-MT.ax, MT.ax]) wh += `M${n1(bc + a - 21)},-21 a21,21 0 1,0 42,0 a21,21 0 1,0 -42,0 Z `; }
      return { body: d, win, door, dwin, wh, bog, roof: `M${n1(c.xb + 8)},${MT.roof} L${n1(c.xa - 8)},${MT.roof} L${n1(c.xa - 8)},${MT.top} L${n1(c.xb + 8)},${MT.top} Z` };
    }
    function mtFall(S, o, tob, cars) { // per car: the time its front passes the edge (d = 0) and the time it tips (d = L / 2)
      if (o._mtf16 && o._mtf16.S === S) return o._mtf16;
      const F = o.fall, f = tob.o.face || 1, T = Math.max(4, (S.shotDur || 8) + 6), dt = 1 / 60, out = cars.map(() => ({ t0: null, tip: null, v: 0, a0: 10 }));
      const dOf = (c, t) => { const [X, , s] = trainAt(tob.o, t, S); return (f * (X - F.edge)) / s + c.xa; };
      for (let t = 0; t <= T; t += dt) cars.forEach((c, k) => { const R = out[k], d = dOf(c, t); if (R.t0 == null && d > 0) R.t0 = t; if (R.tip == null && d >= (c.xa - c.xb) / 2) { R.tip = t; const [x1] = trainAt(tob.o, t + 0.02, S), [x0] = trainAt(tob.o, Math.max(0, t - 0.02), S); R.v = Math.abs(x1 - x0) / 0.04; } });
      return hid(o, "_mtf16", { S, out, dOf });
    }
    // ---- E016 pass B2 (2026-11-21, opt-in): chock_out[].fly + fall.style "pitch" (+ fall.from). Absent = the pass B paths above.
    // chock_out.fly: true | { dist? (m, 1.0), drop? (m toward the lens, 0.35), height? (m, 0.55), dur? (s, 0.5), spin? (turns, 1.5) } —
    // the clank, then the chock tumbles clear of the wheel on a short arc off the rail and lands upside down on the ballast (a dust puff).
    function mtChockFly(C, out, tau, s, d, dd) {
      const fl = out.fly === true ? {} : out.fly, um = UM16 * s, dist = (fl.dist ?? 1.0) * um, drop = (fl.drop ?? 0.35) * um, hg = (fl.height ?? 0.55) * um, T1 = fl.dur ?? 0.5, spin = fl.spin ?? 1.5;
      const c0 = [C.p[0] + d * 15 * s, C.p[1] - 8 * s]; let x = c0[0], y = c0[1], rot = 0;
      if (tau >= 0 && tau < T1) { const u = tau / T1; x += dd * dist * 0.85 * u; y += drop * u - 4 * hg * u * (1 - u); rot = dd * 360 * spin * u; }
      else if (tau >= T1) { const u = clamp((tau - T1) / 0.22, 0, 1); x += dd * dist * (0.85 + 0.15 * smooth(u)); y += drop - 4 * hg * 0.16 * u * (1 - u); rot = dd * 360 * spin; }
      C.G.setAttribute("transform", `translate(${n1(x)},${n1(y)}) rotate(${n1(rot)}) scale(${n3(d * s)},${n3(s)}) translate(-15,8)`);
      if (tau >= 0 && tau < 0.16) { const R = (6 + tau * 120) * s; let sd = ""; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; sd += `M${n1(C.p[0] + Math.cos(a) * R * 0.35)},${n1(C.p[1] - 8 * s + Math.sin(a) * R * 0.35)} L${n1(C.p[0] + Math.cos(a) * R)},${n1(C.p[1] - 8 * s + Math.sin(a) * R)} `; } C.star.setAttribute("d", sd); C.star.setAttribute("opacity", n2(1 - tau / 0.16)); } else C.star.setAttribute("opacity", 0);
      const lt = tau - T1, gx = c0[0] + dd * dist * 0.85, gy = c0[1] + drop + 8 * s;
      C.dust.forEach((e, i) => { const q = lt - i * 0.03; if (q < 0 || q > 0.7) { e.setAttribute("opacity", 0); return; } const u = q / 0.7, sd = i % 2 ? 1 : -1; e.setAttribute("cx", n1(gx + sd * (6 + 26 * Math.sqrt(u) + i * 4) * s)); e.setAttribute("cy", n1(gy - (3 + 12 * u + i * 2) * s)); e.setAttribute("r", n1((4 + 10 * u) * s)); e.setAttribute("opacity", n2(0.75 * (1 - u))); });
    }
    // fall.style "pitch": per car a small 2-D rigid-body run (fixed 1/120 s steps, deterministic). The front passes the edge (rides over
    // the corner, a slight sag) → once its middle is past the corner it PITCHES nose-down about the corner (gravity torque × `tip`)
    // while it slides on (pushed by the train, pulled by gravity) — the car behind, coupled, has its nose lifted by the rising tail →
    // the rear clears the corner and the car flies free (spin kept) → the nose knifes into the river (big spray + plunge), the water
    // brakes it, it turns toward `settle` degrees nose-down and sinks below the surface within `sink` s of its nose hitting the water.
    // fall.from: n = n cars of this train already went over in an earlier shot: n virtual cars ahead of the first one (same motion,
    // extrapolated back before t 0), so the shot opens with the last of them still going in, coupled to the first car on screen.
    function mtPitch(S, o, tob, cars) {
      if (o._mtp16 && o._mtp16.S === S) return o._mtp16;
      const F = o.fall, f = tob.o.face || 1, nV = Math.max(0, Math.round(F.from ?? 0)), dt = 1 / 120, T = Math.max(4, (S.shotDur || 8) + 4);
      const [X0, Y0, s] = trainAt(tob.o, 0, S), um = UM16 * s, gU = 9.8 * UM16, gP = 9.8 * um, wy = F.water ?? 1080;
      let v0 = (trainAt(tob.o, 0.05, S)[0] - X0) / 0.05; const m0 = (tob.o.moves || [])[0];
      if (Math.abs(v0) < 1 && m0 && m0.to) v0 = (m0.to[0] - X0) / Math.max(0.1, m0.dur || 2);
      const Xof = (t) => (t >= 0 ? trainAt(tob.o, t, S)[0] : X0 + v0 * t), Yof = (t) => (t >= 0 ? trainAt(tob.o, t, S)[1] : Y0);
      const vloc = (t) => Math.abs(Xof(t + 0.01) - Xof(t - 0.01)) / 0.02 / s;
      const gap = cars.length > 1 ? cars[0].xb - cars[1].xa : TR_GAP, tpl = cars[0], Lt = tpl.xa - tpl.xb;
      const all = [];
      for (let j = 0; j < nV; j++) { const sh = (nV - j) * (Lt + gap); all.push({ xa: tpl.xa + sh, xb: tpl.xb + sh, wins: tpl.wins.map(([a, b]) => [a + sh, b + sh]), doors: tpl.doors.map((x) => x + sh), virt: true }); }
      for (const c of cars) all.push({ ...c, virt: false });
      const dOf = (c, t) => (f * (Xof(t) - F.edge)) / s + c.xa;
      // start early enough that every virtual car is simulated from the moment its front reached the edge
      let t0 = 0; for (const c of all) { const d0 = dOf(c, 0), vl = Math.abs(v0) / s; if (d0 > 0 && vl > 1) t0 = Math.min(t0, -d0 / vl - 0.1); }
      t0 = Math.max(-60, t0);
      const E0 = [F.edge, F.deck ?? Yof(Math.max(0, t0))], sag = (F.sag ?? 2.5) * D2R, gain = F.tip ?? 3, thS = (F.settle ?? 55) * D2R, sinkT = F.sink ?? 2.0;
      // world point of a car's local point (lx, ly) when its local anchor A sits at world P, nose-down angle th (rad)
      const W = (P, A, th, lx, ly) => { const v = [f * s * (lx - A[0]), s * (ly - A[1])], a = f * th, c = Math.cos(a), sn = Math.sin(a); return [P[0] + v[0] * c - v[1] * sn, P[1] + v[0] * sn + v[1] * c]; };
      const N = Math.ceil((T - t0) / dt) + 1, CY = -100;
      const st = all.map((c) => ({ c, L: c.xa - c.xb, xm: (c.xa + c.xb) / 2, mode: 0, p: 0, u: 0, th: 0, om: 0, P: null, Pp: null, v: [0, 0], tw: null, wx: 0, tr: null, rx: 0, rec: new Float32Array(N * 5), cx: null }));
      const cutOf = (P, A, th, c) => { const Q = [[c.xa, -213], [c.xb, -213], [c.xb, 0], [c.xa, 0]].map((v) => W(P, A, th, v[0], v[1])), xs = []; for (let i = 0; i < 4; i++) { const a = Q[i], b = Q[(i + 1) % 4]; if ((a[1] - wy) * (b[1] - wy) < 0) xs.push(lerp(a[0], b[0], (wy - a[1]) / (b[1] - a[1]))); } return xs.length >= 2 ? [Math.min(...xs), Math.max(...xs)] : null; };
      for (let i = 0; i < N; i++) {
        const t = t0 + i * dt;
        st.forEach((R, k) => {
          const c = R.c, A = [R.xm, CY];
          if (R.mode === 0) { // on the deck: the train draws it — unless the tail of the car ahead, pitching, lifts its coupled nose
            const d = dOf(c, t); R.th = 0;
            if (d > 0) { R.mode = 2; R.p = d; R.u = vloc(t); }
            else {
              const ah = k > 0 ? st[k - 1] : null; let lift = 0, Pv = null;
              if (ah && ah.mode === 2) { const rc = W(E0, [ah.c.xa - ah.p, 0], ah.th, ah.c.xb, -60), Y = Yof(t), xr = Xof(t) + f * s * (c.xb + 205), arm = s * (c.xa - c.xb - 205); lift = Math.asin(clamp((Y - 60 * s - rc[1]) / arm, 0, Math.sin(14 * D2R))); Pv = [xr, Y]; }
              if (lift > 0.002) { R.th = -lift; R.P = W(Pv, [c.xb + 205, 0], -lift, R.xm, CY); R.rec.set([1, R.P[0], R.P[1], -lift, 0], i * 5); return; }
              R.rec.set([0, 0, 0, 0, 0], i * 5); return;
            }
          }
          if (R.mode === 2) { // over the corner: sag, then pitch about it while sliding on
            const vt = vloc(t), noseW = W(E0, [c.xa - R.p, 0], R.th, c.xa, 0)[1] >= wy;
            R.u = Math.max(vt, R.u + gU * Math.sin(R.th) * (F.slide ?? 1.2) * dt - (noseW ? 0.9 * R.u * dt : 0)); R.p += R.u * dt;
            const r = R.p - R.L / 2;
            if (r < 0) { R.th = sag * smooth(clamp(R.p / (R.L / 2), 0, 1)); R.om = 0; }
            else { let al = gain * gU * r * Math.cos(R.th) / (R.L * R.L / 12 + r * r); if (noseW) { al *= 0.45; R.om *= Math.exp(-1.5 * dt); } R.om += al * dt; R.th = Math.min(80 * D2R, R.th + R.om * dt); }
            const Ac = [c.xa - R.p, 0]; R.P = W(E0, Ac, R.th, R.xm, CY);
            const nz = W(E0, Ac, R.th, c.xa, 0); if (R.tw == null && nz[1] >= wy) { R.tw = t; R.wx = nz[0]; }
            if (R.p >= R.L) { R.mode = 3; R.v = R.Pp ? [(R.P[0] - R.Pp[0]) / dt, (R.P[1] - R.Pp[1]) / dt] : [f * R.u * s, 0]; }
          } else if (R.mode === 3) { // free: flies on, knifes in, the water brakes it, it turns to `settle` and sinks
            const nz = W(R.P, A, R.th, c.xa, 0); if (R.tw == null && nz[1] >= wy) { R.tw = t; R.wx = nz[0]; }
            const rz = W(R.P, A, R.th, c.xb, 0); if (R.tr == null && rz[1] >= wy) { R.tr = t; R.rx = rz[0]; }
            R.v[1] += gP * dt;
            if (R.tw != null) {
              const top = Math.min(...[[c.xa, -213], [c.xb, -213], [c.xa, 0], [c.xb, 0]].map((q) => W(R.P, A, R.th, q[0], q[1])[1]));
              const need = Math.max(0, wy + 10 - top) / Math.max(0.15, R.tw + sinkT - t), tv = Math.max(2.2 * um, need);
              R.v[0] *= Math.exp(-2.4 * dt); R.v[1] += (tv - R.v[1]) * (1 - Math.exp(-5 * dt));
              R.om += (7 * (thS - R.th) - 6 * R.om) * dt;
              if (top > wy + 8) R.mode = 4;
            }
            R.th += R.om * dt; R.P = [R.P[0] + R.v[0] * dt, R.P[1] + R.v[1] * dt];
          }
          if (R.mode === 2 || R.mode === 3) { const ct = cutOf(R.P, A, R.th, c); if (ct) R.cx = (ct[0] + ct[1]) / 2; else if (R.tw != null && R.cx == null) R.cx = R.wx; }
          R.Pp = R.P; R.rec.set(R.mode === 4 ? [4, 0, 0, 0, R.cx ?? 0] : [R.mode, R.P[0], R.P[1], R.th, R.cx ?? 0], i * 5);
        });
      }
      return hid(o, "_mtp16", { S, t0, dt, N, st, all, nV, s, f, E0, wy, W, cutOf });
    }
    // sample car k at t: { m (0 deck · 1 lifted · 2 corner · 3 free · 4 gone), P, th }
    function mtPitchAt(FP, k, t) {
      const R = FP.st[k], x = (t - FP.t0) / FP.dt, i = clamp(Math.floor(x), 0, FP.N - 1), j = Math.min(FP.N - 1, i + 1), u = clamp(x - i, 0, 1), a = R.rec, m = a[i * 5], I = i * 5, J = j * 5;
      const cx = a[I + 4] && a[J + 4] ? lerp(a[I + 4], a[J + 4], u) : a[I + 4];
      if (a[J] !== m || m === 0 || m === 4) return { m, P: [a[I + 1], a[I + 2]], th: a[I + 3], cx };
      return { m, P: [lerp(a[I + 1], a[J + 1], u), lerp(a[I + 2], a[J + 2], u)], th: lerp(a[I + 3], a[J + 3], u), cx };
    }
    // the sheet of spray a car's nose throws up: two curved white walls (forward + back), mist puffs; drawn in front
    function mtSprayMake(par) { const G = el("g", { opacity: 0 }, par); return { G, sh: [0, 1].map(() => Pth(G, "M0,0", "#f3fbff", 2.2, { stroke: "#9fbcc4" })), mist: Array.from({ length: 9 }, () => el("circle", { fill: "#eef7f8", opacity: 0 }, G)), foam: el("ellipse", { fill: "#e6f4f6", stroke: "#a9c4c9", "stroke-width": 1.4 }, G) }; }
    function mtSprayDraw(Sp, x, y, tau, k, dir) {
      if (!(tau >= 0 && tau < 2.2)) { Sp.G.setAttribute("opacity", 0); return; } Sp.G.setAttribute("opacity", 1);
      const up = Math.sin(Math.PI * clamp(tau / 1.1, 0, 1)), H = 190 * k * up, Wd = (50 + 120 * clamp(tau / 0.9, 0, 1)) * k;
      Sp.sh.forEach((p, i) => { const sd = i ? -dir : dir, w = Wd * (i ? 0.7 : 1), h = H * (i ? 0.75 : 1); if (tau > 1.15 || h < 2) { p.setAttribute("d", "M0,0"); return; }
        const b = [x + sd * 6 * k, y], tip = [x + sd * w, y - h], mid = [x + sd * w * 0.35, y - h * 0.95];
        p.setAttribute("d", `M${pp(b)} Q${pp(mid)} ${pp(tip)} L${n1(tip[0] + sd * 10 * k)},${n1(tip[1] + 14 * k)} Q${n1(x + sd * w * 0.55)},${n1(y - h * 0.45)} ${n1(x + sd * (w * 0.7 + 18 * k))},${n1(y)} Z`); });
      Sp.mist.forEach((e, i) => { const q = tau - 0.15 - i * 0.04; if (q < 0 || q > 1.6) { e.setAttribute("opacity", 0); return; } const u = q / 1.6, sd = i % 2 ? 1 : -1; e.setAttribute("cx", n1(x + sd * (10 + 18 * i) * k * (0.4 + u))); e.setAttribute("cy", n1(y - (40 + 9 * i) * k * Math.sin(Math.PI * Math.min(1, 0.3 + u * 0.8)))); e.setAttribute("r", n1((8 + 16 * u) * k)); e.setAttribute("opacity", n2(0.7 * (1 - u))); });
      const fu = clamp(tau / 0.8, 0, 1); Sp.foam.setAttribute("cx", n1(x)); Sp.foam.setAttribute("cy", n1(y + 3 * k)); Sp.foam.setAttribute("rx", n1((50 + 70 * fu) * k)); Sp.foam.setAttribute("ry", n1((7 + 7 * fu) * k)); Sp.foam.setAttribute("opacity", n2(0.9 * (1 - smooth(clamp((tau - 1.0) / 1.2, 0, 1)))));
    }
    OBJ.metro_fx = {
      make(g, o, id) {
        const S = o._stage, E = { G: el("g", {}, g), id: sid(id, "mt") };
        E.loc = el("g", {}, E.G); // in the train's own units (side view)
        E.in = el("g", {}, E.loc); E.runG = el("g", {}, E.in); E.inGlass = el("path", { fill: "#a9c3d0", opacity: 0.16 }, E.in);
        E.lad = el("g", {}, E.loc); E.chk = el("g", {}, E.G); E.fallG = el("g", {}, E.G); E.spl = [];
        const tob = mtTrain(S, o); E.ok = !!tob;
        if (!tob) return E;
        const cars = mtCars(tob);
        // the windows of every car + the door glass = where the runners can be seen
        let wd = ""; for (const c of cars) { for (const [a, b] of c.wins) wd += `M${n1(a)},${MT.wy[0]} L${n1(b)},${MT.wy[0]} L${n1(b)},${MT.wy[1]} L${n1(a)},${MT.wy[1]} Z `; for (const dc of c.doors) wd += `M${n1(dc - 31)},${MT.dwy[0]} L${n1(dc - 7)},${MT.dwy[0]} L${n1(dc - 7)},${MT.dwy[1]} L${n1(dc - 31)},${MT.dwy[1]} Z M${n1(dc + 7)},${MT.dwy[0]} L${n1(dc + 31)},${MT.dwy[0]} L${n1(dc + 31)},${MT.dwy[1]} L${n1(dc + 7)},${MT.dwy[1]} Z `; }
        if (o.runners && o.runners.length) { const cp = el("clipPath", { id: E.id + "w" }, el("defs", {}, E.G)); el("path", { d: wd || "M0,0" }, cp); E.in.setAttribute("clip-path", `url(#${E.id}w)`); E.inGlass.setAttribute("d", wd || "M0,0"); }
        else E.in.setAttribute("opacity", 0);
        E.R = []; (o.runners || []).forEach((R, ri) => { for (let k = 0; k < (R.n ?? 1); k++) { const zb = (R.kind || "zombie") === "zombie", fill = zb ? zHeads()[(ri + k) % zHeads().length] : "#ffffff"; E.R.push({ R, k, zb, fill, coat: el("path", { fill: R.color || (zb ? "#2b302c" : "#b9bdc3"), stroke: INK, "stroke-width": 2 }, E.runG), line: el("path", { fill: "none", stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round" }, E.runG), head: el("circle", { r: 10, fill, stroke: INK, "stroke-width": 2.4 }, E.runG), eyes: el("path", { fill: zb ? "#f4f6f2" : INK }, E.runG) }); } });
        // ladder
        if (o.ladder) { const Ld = mtLadder(cars, o.ladder.end), col = o.ladder.color || "#9aa3aa"; let rr = ""; for (let v = 0.08; v < 0.98; v += 0.105) { const p = [lerp(Ld.foot[0], Ld.top[0], v), lerp(Ld.foot[1], Ld.top[1], v)]; rr += `M${n1(p[0] - 9)},${n1(p[1])} L${n1(p[0] + 9)},${n1(p[1])} `; }
          const rail = (dx) => `M${n1(Ld.foot[0] + dx)},${n1(Ld.foot[1])} L${n1(Ld.top[0] + dx)},${n1(Ld.top[1])} L${n1(Ld.hook[0] + dx)},${n1(Ld.hook[1])} L${n1(Ld.hook[0] + dx)},${n1(Ld.hook[1] + 8)}`;
          Pth(E.lad, rail(-8), null, 0, { stroke: INK, "stroke-width": 5.4 }); Pth(E.lad, rail(-8), null, 0, { stroke: shadeHex(col, 0.75), "stroke-width": 3 }); Pth(E.lad, rr, null, 0, { stroke: INK, "stroke-width": 4 }); Pth(E.lad, rr, null, 0, { stroke: col, "stroke-width": 2 }); Pth(E.lad, rail(8), null, 0, { stroke: INK, "stroke-width": 5.4 }); Pth(E.lad, rail(8), null, 0, { stroke: col, "stroke-width": 3 }); }
        // chocks (stage px, placed at t 0 where the wheels stand)
        const W = mtWheels(cars), want = o.chocks === true ? W.map((_, i) => i) : Array.isArray(o.chocks) ? o.chocks : [];
        const q0 = mtAt(S, tob, 0), cs = o.chockSide ?? 1;
        E.C = want.filter((i) => W[i] != null).map((i) => { const lx = W[i] + cs * (MT.wr + 2), p = q0.P(lx, 0), out = (o.chock_out || []).find((c) => c.i === i); const G = el("g", {}, E.chk); Pth(G, "M0,0 L30,0 L0,-16 Z", "#f2c418", 2); Pth(G, "M2,-2 L22,-2", null, 0, { stroke: "#b8921a", "stroke-width": 2 }); const R0 = { i, G, p, s: q0.s, d: q0.f * cs, out, star: Pth(E.chk, "M0,0", null, 0, { stroke: "#fff6c8", "stroke-width": 2, opacity: 0 }) }; if (out && out.fly) R0.dust = Array.from({ length: 4 }, () => el("circle", { fill: "#cfc7b4", stroke: "#8f8775", "stroke-width": 1, opacity: 0 }, E.chk)); return R0; });
        // E016 pass B2: fall.style "pitch" (opt-in) — its own car drawings, couplers, spray (in front) + two plunges per car
        if (o.fall && o.fall.style === "pitch") {
          E.fallClip = sid(id, "mtfc"); const d0 = el("defs", {}, E.G), cp = el("clipPath", { id: E.fallClip }, d0); E.fallRect = el("rect", { x: -6000, y: -6000, width: 14000, height: 6000 + (o.fall.water ?? 1080) }, cp);
          E.fallG.setAttribute("clip-path", `url(#${E.fallClip})`);
          E.trClip = sid(id, "mttc"); const cp2 = el("clipPath", { id: E.trClip }, d0); E.trRect = el("rect", { x: -6000, y: -6000, width: 14000, height: 14000 }, cp2);
          const col = tob.o.color || TRAIN.metro.color, dcol = tob.o.doorColor || TRAIN.metro.door, dead = !!tob.o.dead, nV = Math.max(0, Math.round(o.fall.from ?? 0));
          const tpl = cars[0], gp = cars.length > 1 ? cars[0].xb - cars[1].xa : TR_GAP, Lt = tpl.xa - tpl.xb, all = [];
          for (let j = 0; j < nV; j++) { const sh = (nV - j) * (Lt + gp); all.push({ xa: tpl.xa + sh, xb: tpl.xb + sh, wins: tpl.wins.map(([a, b]) => [a + sh, b + sh]), doors: tpl.doors.map((x) => x + sh) }); }
          for (const c of cars) all.push(c);
          E.cpl = Pth(E.fallG, "M0,0", null, 0, { stroke: INK, "stroke-width": 5 });
          E.FP = all.map((c, k) => { const D = mtCarD(c), G = el("g", { opacity: 0 }, E.fallG); Pth(G, D.bog, "#2a2d30", 2); Pth(G, D.wh, "#1c1e20", 2); Pth(G, D.body, col, 3); Pth(G, D.roof, TRAIN.metro.roof, 2); Pth(G, D.door, dcol, 2); Pth(G, D.win, "#1a2530", 2); Pth(G, D.dwin, "#1a2530", 1.6);
            if (dead) { let hd = ""; for (const [a, b] of c.wins) for (let x = a + 10; x < b - 6; x += 21) hd += `M${n1(x - 9)},-128 a9,9 0 1,0 18,0 a9,9 0 1,0 -18,0 Z `; Pth(G, hd, zHeads()[k % 4], 1.6); }
            return { G, c }; });
          const fr = el("g", {}, g); toFront16(fr, o); E.frontG = fr;
          E.wake = all.map(() => el("path", { fill: "#e9f6f7", stroke: "#a9c4c9", "stroke-width": 1.4, opacity: 0 }, fr));
          E.pl = all.map((_, k) => [0, 1].map((h) => { const po = { at: [0], seed: k * 2 + h, _stage: S }, pg = el("g", {}, fr); return { o: po, E: OBJ.plunge.make(pg, po) }; }));
          E.spr = all.map(() => { const sg = el("g", {}, fr); toFront16(sg, o); return mtSprayMake(sg); }); // over the plunge crowns
        } else if (o.fall) {
          E.fallClip = sid(id, "mtfc"); const d0 = el("defs", {}, E.G), cp = el("clipPath", { id: E.fallClip }, d0); E.fallRect = el("rect", { x: -6000, y: -6000, width: 14000, height: 6000 + (o.fall.water ?? 1080) }, cp);
          E.fallG.setAttribute("clip-path", `url(#${E.fallClip})`);
          E.trClip = sid(id, "mttc"); const cp2 = el("clipPath", { id: E.trClip }, d0); E.trRect = el("rect", { x: -6000, y: -6000, width: 14000, height: 14000 }, cp2);
          const col = tob.o.color || TRAIN.metro.color, dcol = tob.o.doorColor || TRAIN.metro.door, dead = !!tob.o.dead;
          E.F = cars.map((c, k) => { const D = mtCarD(c), G = el("g", { opacity: 0 }, E.fallG); Pth(G, D.bog, "#2a2d30", 2); Pth(G, D.wh, "#1c1e20", 2); Pth(G, D.body, col, 3); Pth(G, D.roof, TRAIN.metro.roof, 2); Pth(G, D.door, dcol, 2); Pth(G, D.win, "#1a2530", 2); Pth(G, D.dwin, "#1a2530", 1.6);
            if (dead) { let hd = ""; for (const [a, b] of c.wins) for (let x = a + 10; x < b - 6; x += 21) hd += `M${n1(x - 9)},-128 a9,9 0 1,0 18,0 a9,9 0 1,0 -18,0 Z `; Pth(G, hd, zHeads()[k % 4], 1.6); }
            return { G, c }; });
          E.pl = cars.map((_, k) => { const po = { at: [0], _stage: S }, pg = el("g", {}, g); return { o: po, E: OBJ.plunge.make(pg, po) }; });
        }
        return E;
      },
      draw(E, o, t, on, S) {
        vis(E.G, on); const tob = E.ok ? mtTrain(S, o) : null; if (!on || !tob) return;
        const q = mtAt(S, tob, t), cars = mtCars(tob), f = q.f;
        o._z = (o.z ?? (tob.o.z ?? q.Y)) + 0.5; adopt16(E, o, S);
        E.loc.setAttribute("transform", `translate(${n1(q.X)},${n1(q.Y)}) scale(${n3(f * q.s)},${n3(q.s)})`);
        // runners inside
        for (const M of E.R) {
          const R = M.R, ca = cars[clamp((R.from ?? 1) - 1, 0, cars.length - 1)], cb = cars[clamp((R.to ?? cars.length) - 1, 0, cars.length - 1)], xs = (ca.xa + ca.xb) / 2, xt = (cb.xa + cb.xb) / 2, dir = Math.sign(xt - xs) || 1;
          const tau = t - (R.at ?? 0) - M.k * (R.gap ?? 0.45), v = (R.speed ?? 4) * UM16, x = tau < 0 ? xs : xs + dir * Math.min(Math.abs(xt - xs), v * tau), moving = tau >= 0 && Math.abs(x - xt) > 1;
          const show = tau >= -0.05; [M.coat, M.line, M.head, M.eyes].forEach((e) => e.setAttribute("opacity", show ? 1 : 0)); if (!show) continue;
          const ph = moving ? tau * 13 : 0, bob = moving ? -Math.abs(Math.sin(ph)) * 4 : 0, B = mtRunner(dir, M.zb ? "zombie" : "human", M.fill, bob, ph), X0 = x;
          M.coat.setAttribute("d", B.coat); M.line.setAttribute("d", B.body + " " + B.arms); M.head.setAttribute("cx", n1(B.hx)); M.head.setAttribute("cy", n1(B.hy));
          M.eyes.setAttribute("d", `M${n1(B.hx + dir * 3 - 5.6)},${n1(B.hy - 1.4)} a2,2 0 1,0 4,0 a2,2 0 1,0 -4,0 Z M${n1(B.hx + dir * 3 + 1.2)},${n1(B.hy - 1.4)} a2,2 0 1,0 4,0 a2,2 0 1,0 -4,0 Z`);
          for (const e of [M.coat, M.line, M.head, M.eyes]) e.setAttribute("transform", `translate(${n1(X0)},0)`);
        }
        // chocks: in place, or knocked out (a clank star, a skid, upside down)
        for (const C of E.C || []) {
          const out = C.out, tau = out ? t - out.at : -1, s = C.s, d = C.d, dd = (out && out.dir) || d;
          let x = C.p[0], y = C.p[1], rot = 0;
          if (out && out.fly && C.dust) { mtChockFly(C, out, tau, s, d, dd); continue; } // E016 pass B2: chock_out.fly (opt-in)
          if (tau >= 0) { x += dd * 70 * s * (1 - Math.exp(-4.5 * tau)); y -= 12 * s * Math.sin(Math.PI * clamp(tau / 0.4, 0, 1)); rot = dd * 180 * smooth(clamp(tau / 0.45, 0, 1)); }
          C.G.setAttribute("transform", `translate(${n1(x)},${n1(y)}) rotate(${n1(rot)}) scale(${n3(d * s)},${n3(rot && Math.abs(rot) > 90 ? -s : s)})`);
          if (tau >= 0 && tau < 0.16) { const R = (6 + tau * 120) * s; let sd = ""; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; sd += `M${n1(C.p[0] + Math.cos(a) * R * 0.35)},${n1(C.p[1] - 8 * s + Math.sin(a) * R * 0.35)} L${n1(C.p[0] + Math.cos(a) * R)},${n1(C.p[1] - 8 * s + Math.sin(a) * R)} `; } C.star.setAttribute("d", sd); C.star.setAttribute("opacity", n2(1 - tau / 0.16)); } else C.star.setAttribute("opacity", 0);
        }
        // E016 pass B2: fall.style "pitch"
        if (o.fall && E.FP) {
          const FP = mtPitch(S, o, tob, cars), wy = FP.wy, s = FP.s, F = o.fall, nV = FP.nV; let firstPlain = null, cpl = "";
          const Sm = FP.st.map((R, k) => mtPitchAt(FP, k, t));
          FP.st.forEach((R, k) => {
            const C = E.FP[k], sm = Sm[k], c = R.c, A = [R.xm, -100];
            let P = sm.P, th = sm.th, show = sm.m === 1 || sm.m === 2 || sm.m === 3;
            if (sm.m === 0 && k >= nV && firstPlain == null) firstPlain = k - nV;
            if (sm.m === 0 && k < nV) { P = [q.X + f * s * R.xm, q.Y - 100 * s]; th = 0; show = true; } // a virtual car not yet at the edge
            C.G.setAttribute("opacity", show ? 1 : 0);
            if (show) C.G.setAttribute("transform", `translate(${n1(P[0])},${n1(P[1])}) rotate(${n2(f * th / D2R)}) scale(${n3(f * s)},${n3(s)}) translate(${n1(-R.xm)},100)`);
            // the coupler between a pitching car's tail and the nose it lifts
            if (k > 0 && Sm[k - 1].m === 2 && (sm.m === 0 || sm.m === 1)) { const ah = FP.st[k - 1], a0 = FP.W(Sm[k - 1].P, [ah.xm, -100], Sm[k - 1].th, ah.c.xb, -60), b0 = sm.m === 1 ? FP.W(sm.P, A, sm.th, c.xa, -60) : [q.X + f * s * c.xa, q.Y - 60 * s]; cpl += `M${pp(a0)} L${pp(b0)} `; }
            // foam where the body cuts the water line
            let wk = null;
            if (sm.m === 2 || sm.m === 3) wk = FP.cutOf(sm.P, A, sm.th, c);
            const kk = 2.2 * s * (F.spray ?? 1);
            if (wk) { const x0 = wk[0] - 10 * kk, x1 = wk[1] + 10 * kk, h = 9 * kk; let d = `M${n1(x0)},${n1(wy + 2)}`; const nb = 6; for (let i = 0; i < nb; i++) { const xa = lerp(x0, x1, i / nb), xb = lerp(x0, x1, (i + 1) / nb), hh = h * (0.7 + 0.3 * Math.sin(t * 9 + i * 1.7 + k)); d += ` Q${n1((xa + xb) / 2)},${n1(wy - hh)} ${n1(xb)},${n1(wy + 2)}`; } d += ` Q${n1((x0 + x1) / 2)},${n1(wy + h * 1.2)} ${n1(x0)},${n1(wy + 2)} Z`; E.wake[k].setAttribute("d", d); E.wake[k].setAttribute("opacity", 0.95); } else E.wake[k].setAttribute("opacity", 0);
            const sx = sm.cx || R.wx; // the spray rides the place where the body cuts the water
            mtSprayDraw(E.spr[k], sx, wy, R.tw == null ? -1 : t - R.tw, kk, f);
            const sz = F.splash ?? 3, [P0, P1] = E.pl[k];
            if (R.tw != null) OBJ.plunge.draw(P0.E, { ...P0.o, x: sx, y: wy, at: [R.tw], size: sz, s: s * 1.8 }, t, true, S); else OBJ.plunge.draw(P0.E, { ...P0.o, x: 0, y: 0, at: [1e9] }, t, false, S);
            if (R.tr != null) OBJ.plunge.draw(P1.E, { ...P1.o, x: R.rx, y: wy, at: [R.tr], size: sz * 0.55, s: s * 1.8 }, t, true, S); else OBJ.plunge.draw(P1.E, { ...P1.o, x: 0, y: 0, at: [1e9] }, t, false, S);
          });
          E.cpl.setAttribute("d", cpl || "M0,0"); E.cpl.setAttribute("stroke-width", n1(Math.max(2, 14 * s)));
          const clipOn = firstPlain !== 0;
          if (clipOn !== !!E.trOn) { E.trOn = clipOn; if (clipOn) tob.g.setAttribute("clip-path", `url(#${E.trClip})`); else tob.g.removeAttribute("clip-path"); }
          if (firstPlain == null) E.trRect.setAttribute("width", 0);
          else if (clipOn) { const B = q.X + f * (cars[firstPlain].xa + 6) * q.s; if (f > 0) { E.trRect.setAttribute("x", -6000); E.trRect.setAttribute("width", n1(B + 6000)); } else { E.trRect.setAttribute("x", n1(B)); E.trRect.setAttribute("width", 14000); } }
          E.fallRect.setAttribute("height", n1(6000 + wy));
        }
        // the fall off the broken bridge
        if (o.fall && E.F) {
          const FL = mtFall(S, o, tob, cars), F = o.fall, g = 9.8 * UM16 * q.s, wy = F.water ?? 1080; let firstNotMine = null;
          E.F.forEach((C, k) => {
            const R = FL.out[k], c = C.c, d = FL.dOf(c, t);
            if (!(d > 0)) { C.G.setAttribute("opacity", 0); if (firstNotMine == null) firstNotMine = k; OBJ.plunge.draw(E.pl[k].E, { ...E.pl[k].o, x: 0, y: 0, at: [1e9] }, t, false, S); return; }
            const L = c.xa - c.xb, piv = [F.edge, q.Y];
            let tr, under = false, wx = 0, tw = null, gone = false;
            if (R.tip == null || t < R.tip) { const a = 10 * Math.pow(clamp(d / (L / 2), 0, 1), 2), lxp = (f * (F.edge - q.X)) / q.s; tr = `translate(${n1(piv[0])},${n1(piv[1])}) rotate(${n2(f * a)}) scale(${n3(f * q.s)},${n3(q.s)}) translate(${n1(-lxp)},0)`; }
            else {
              const q0 = mtAt(S, tob, R.tip), lxp = (f * (F.edge - q0.X)) / q0.s, cx = (c.xa + c.xb) / 2, off = rotV([f * q0.s * (cx - lxp), q0.s * -120], f * R.a0), C0 = [F.edge + off[0], q0.Y + off[1]], tau = t - R.tip;
              let yC = C0[1] + 0.5 * g * tau * tau; const xC = C0[0] + f * R.v * 0.8 * tau;
              const tEntry = Math.sqrt(Math.max(0, 2 * (wy - C0[1]) / g)); if (tau > tEntry) { under = true; tw = R.tip + tEntry; wx = C0[0] + f * R.v * 0.8 * tEntry; const ts = tau - tEntry; yC = wy + (ts < 1.2 ? 5 * ts - 1.2 * ts * ts : 4.27 + 2.2 * (ts - 1.2)) * UM16 * q.s; }
              const a = R.a0 + 78 * smooth(clamp(tau / 0.75, 0, 1)) + (under ? 14 * smooth(clamp((tau - tEntry) / 2, 0, 1)) : 0);
              tr = `translate(${n1(xC)},${n1(yC)}) rotate(${n2(f * a)}) scale(${n3(f * q.s)},${n3(q.s)}) translate(${n1(-cx)},120)`;
              if (under && tau - tEntry > 9) gone = true;
            }
            C.G.setAttribute("transform", tr); C.G.setAttribute("opacity", gone ? 0 : 1);
            const P = E.pl[k]; if (tw != null) OBJ.plunge.draw(P.E, { ...P.o, x: wx, y: wy, at: [tw], size: F.splash ?? 3, s: q.s * 1.8 }, t, true, S); else OBJ.plunge.draw(P.E, { ...P.o, x: 0, y: 0, at: [1e9] }, t, false, S);
          });
          // clip the train beyond the front of the first car still on the deck
          const clipOn = firstNotMine !== 0;
          if (clipOn !== !!E.trOn) { E.trOn = clipOn; if (clipOn) tob.g.setAttribute("clip-path", `url(#${E.trClip})`); else tob.g.removeAttribute("clip-path"); }
          if (firstNotMine == null) E.trRect.setAttribute("width", 0);
          else if (clipOn) { const B = q.X + f * (cars[firstNotMine].xa + 6) * q.s; if (f > 0) { E.trRect.setAttribute("x", -6000); E.trRect.setAttribute("width", n1(B + 6000)); } else { E.trRect.setAttribute("x", n1(B)); E.trRect.setAttribute("width", 14000); } }
          E.fallRect.setAttribute("height", n1(6000 + wy));
        }
      },
      seat(o, sk, t, S) {
        const tob = mtTrain(S, o); if (!tob) return { x: NaN, y: NaN, s: 1 };
        const q = mtAt(S, tob, t), cars = mtCars(tob), z = (o.z ?? (tob.o.z ?? q.Y));
        const m = /^(roof|ladder):([\d.]+)/.exec(sk || "roof:0.3") || ["", "roof", "0.3"], u = clamp(parseFloat(m[2]), 0, 1);
        if (m[1] === "ladder") { const Ld = mtLadder(cars, (o.ladder && o.ladder.end) || "front"), p = q.P(lerp(Ld.foot[0], Ld.top[0], u) + 14 * Ld.dir, lerp(Ld.foot[1], Ld.top[1], u)); return { x: p[0], y: p[1], s: q.s, face: -q.f * Ld.dir, z: z + 1, pose: "climb_hold" }; }
        const last = cars[cars.length - 1], p = q.P(lerp(-70, last.xb + 70, u), MT.roof - 3); return { x: p[0], y: p[1], s: q.s, face: q.f, z: z + 1, pose: "lie_front" };
      },
      point(E, o, name, t, S) {
        const tob = mtTrain(S, o); if (!tob) return null;
        const q = mtAt(S, tob, t), cars = mtCars(tob), Ld = mtLadder(cars, (o.ladder && o.ladder.end) || "front");
        if (name === "ladder_foot") return q.P(...Ld.foot); if (name === "ladder_top") return q.P(...Ld.top);
        const m = /^(roof|wheel|chock):([\d.]+)/.exec(name || ""); if (!m) return q.P(0, -100);
        if (m[1] === "roof") { const last = cars[cars.length - 1]; return q.P(lerp(-70, last.xb + 70, parseFloat(m[2])), MT.roof); }
        const W = mtWheels(cars), i = parseInt(m[2], 10); if (W[i] == null) return null;
        if (m[1] === "wheel") return q.P(W[i], -MT.wr);
        const C = (E.C || []).find((c) => c.i === i); return C ? C.p : q.P(W[i] + (o.chockSide ?? 1) * (MT.wr + 14), 0);
      },
    };
    function metroSlaps16(S) {
      for (const ob of S.objs.slice()) {
        const o = ob.o; if (o.type !== "metro_fx" || !o.slap || o._sl16) continue; hid(o, "_sl16", true);
        const tob = mtTrain(S, o); if (!tob) continue; const cars = mtCars(tob);
        o.slap.forEach((L, k) => {
          const c = cars[clamp((L.car ?? 1) - 1, 0, cars.length - 1)], ts = tl(L.at), t0 = ts.length ? Math.min(...ts) : 0, q = mtAt(S, tob, t0);
          let a, b, y0 = MT.wy[0], y1 = MT.wy[1];
          if (L.door != null && c.doors.length) { const dc = c.doors[clamp(L.door, 0, c.doors.length - 1)]; a = dc - 31; b = dc + 31; y0 = MT.dwy[0]; y1 = MT.dwy[1]; } else { const w = c.wins[clamp(L.win ?? 0, 0, Math.max(0, c.wins.length - 1))]; if (!w) return; [a, b] = w; }
          const p0 = q.P(a, y0), p1 = q.P(b, y1), area = [Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1])];
          const so = { type: "glass_slap", area, slaps: ts, size: L.size ?? Math.max(10, 24 * q.s), front: false, z: (tob.o.z ?? q.Y) + 0.6, _stage: S }, g = el("g", {}, null);
          S.objs.push({ o: so, g, E: OBJ.glass_slap.make(g, so, sid(S.shot.id, "mts" + k)), sortable: true });
        });
      }
    }

    // ================================================================ (13) horn_blast — Otis's three long blasts
    // { type: "horn_blast", x, y | train: "<train id>" + pt?: [lx, ly] (train units from the nose, side view; default [-150, -170] on a
    //   shunter's bonnet, [-40, -205] on others) | follow: "<actor>", blasts: [[t0, t1], …] (each blast's start / end), dir? (+1 = the
    //   sound fans forward / to the right; default the train's face; `obj: "<object id>"` + `pt` (a point name or [dx, dy] units — a bus,
    //   a van) also works), steam?: true (a white puff jets up at each blast), color? ("#ffffff"),
    //   size? (1) } — sound arcs fanning out from the horn while it blows + a jet of steam / vapour, lingering a moment after.
    OBJ.horn_blast = {
      make(g, o) { toFront16(g, o); const E = { G: el("g", {}, g) }; E.arcs = el("path", { fill: "none", stroke: o.color || "#ffffff", "stroke-linecap": "round" }, E.G); E.puff = Array.from({ length: 10 }, () => el("circle", { fill: "#f4f4f2", stroke: "#b9bcbe", "stroke-width": 1, opacity: 0 }, E.G)); return E; },
      draw(E, o, t, on, S) {
        vis(E.G, on); if (!on) return;
        let p = null, s = 1, dir = o.dir ?? 1;
        if (o.train) { const ob = S.objs.find((x) => x.o.type === "train" && x.o.id === o.train); if (ob) { const [X, Y, ss] = trainAt(ob.o, t, S), f = ob.o.face || 1, lp = o.pt || (ob.o.kind === "shunter" ? [-150, -170] : [-40, -205]); p = ob.o.track || ob.o.view === "front" ? (OBJ.__point && OBJ.__point(S, o.train, lp, t)) : [X + f * lp[0] * ss, Y + lp[1] * ss]; s = ss; if (o.dir == null) dir = f; } }
        else if (o.follow) { const a = actPt(S, o.follow, "head"); if (a) { p = a; s = a[2]; } } else if (o.obj && OBJ.__point) { p = OBJ.__point(S, o.obj, o.pt || [0, -100], t); } else p = [o.x, o.y];
        if (!p) { E.G.setAttribute("opacity", 0); return; }
        s *= o.size ?? 1;
        let ad = "", amax = 0;
        for (const [a, b] of o.blasts || []) {
          if (t < a || t > b + 0.5) continue; const fade = t > b ? 1 - (t - b) / 0.5 : 1; amax = Math.max(amax, fade);
          for (let k = 0; k < 3; k++) { const ph = ((t - a) * 2.2 + k / 3) % 1, R = (30 + 160 * ph) * s, half = 0.5; ad += `M${n1(p[0] + dir * R * Math.cos(half))},${n1(p[1] - R * Math.sin(half))} A${n1(R)},${n1(R)} 0 0,${dir > 0 ? 1 : 0} ${n1(p[0] + dir * R * Math.cos(half))},${n1(p[1] + R * Math.sin(half))} `; }
        }
        E.arcs.setAttribute("d", ad || "M0,0"); E.arcs.setAttribute("stroke-width", n2(Math.max(1.4, 5 * s))); E.arcs.setAttribute("opacity", n3(0.8 * amax));
        E.puff.forEach((c, i) => { let best = -1; for (const [a, b] of o.blasts || []) { const tt = t - a - i * 0.06; if (tt >= 0 && tt < (b - a) + 1.2) best = tt; } if (o.steam === false || best < 0) { c.setAttribute("opacity", 0); return; } const u = clamp(best / 1.6, 0, 1); c.setAttribute("cx", n1(p[0] + dir * (6 + 40 * u) * s + (i % 3 - 1) * 6 * s)); c.setAttribute("cy", n1(p[1] - (10 + 110 * u) * s)); c.setAttribute("r", n1((5 + 22 * u) * s)); c.setAttribute("opacity", n2(0.85 * (1 - u))); });
      },
    };

    // ================================================================ (14) chain_gate — the depot's chain-link gate pressed by the herd
    // { type: "chain_gate", from: [x, y], to: [x, y] (its foot line, left → right), h? (m, 2.1), posts? (3), cell? (units per mesh diamond,
    //   9), bend?: [[t, 0..1]] (the mesh bows toward the camera under the weight: 1 ≈ `m` at the top of the pressed stretch), u? (0.5: the
    //   middle of the press), w? (0.5 of the length), m? (m, 0.7), gap?: { u?, w? (m, 0.75), h? (m, 1.1), at?, dur? (0.6) } (the mesh tears
    //   open at the foot: a hole with curled-back wire — the dead squeeze through it: step `squeeze`), hands?: n (grey fingers hooked
    //   through the mesh in the pressed stretch, clutching), barbed?: true, color? ("#9aa3a8"), s?, z? } — posts, a top rail, the
    //   diamond mesh; sorted with the figures at its foot line.
    OBJ.chain_gate = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, col = o.color || "#9aa3a8";
        E.mesh = [Pth(E.G, "M0,0", null, 0, { stroke: INK, "stroke-width": 2.2, opacity: 0.55 }), Pth(E.G, "M0,0", null, 0, { stroke: col, "stroke-width": 1.2 })];
        E.post = [Pth(E.G, "M0,0", null, 0, { stroke: INK, "stroke-width": 8 }), Pth(E.G, "M0,0", null, 0, { stroke: shadeHex(col, 0.8), "stroke-width": 5 })];
        E.rail = [Pth(E.G, "M0,0", null, 0, { stroke: INK, "stroke-width": 6 }), Pth(E.G, "M0,0", null, 0, { stroke: col, "stroke-width": 3.4 })];
        E.barb = Pth(E.G, "M0,0", null, 0, { stroke: "#4a4f55", "stroke-width": 1.4 });
        E.curl = Pth(E.G, "M0,0", null, 0, { stroke: col, "stroke-width": 1.6 });
        const r = rng(hash("cg" + (id || "") + (o.seed ?? 0)));
        E.H = Array.from({ length: o.hands ?? 0 }, () => ({ u: (r() - 0.5), v: 0.35 + 0.45 * r(), ph: r() * 6, e: Pth(E.G, "M0,0", "#a7b09a", 1.4), f: Pth(E.G, "M0,0", null, 0, { stroke: INK, "stroke-width": 1.2 }) }));
        return E;
      },
      draw(E, o, t, on, S) {
        adopt16(E, o, S); vis(E.G, on); if (!on) return;
        const A = o.from || [600, 800], B = o.to || [1300, 800]; o._z = o.z ?? Math.max(A[1], B[1]);
        const sA = o.s || scaleAt(S.plate, A[1], A[0]), sB = o.s || scaleAt(S.plate, B[1], B[0]), Hm = (o.h ?? 2.1) * UM16, bend = clamp(kv(o.bend, t, 0), 0, 1.5), uc = o.u ?? 0.5, hw = (o.w ?? 0.5) / 2, mm = (o.m ?? 0.7) * UM16;
        const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
        const M = (u, v) => { const s = lerp(sA, sB, u), bx = lerp(A[0], B[0], u), by = lerp(A[1], B[1], u), dz = Math.abs(u - uc) < hw ? Math.pow(Math.cos((Math.PI / 2) * (u - uc) / hw), 2) : 0, disp = mm * s * bend * dz * Math.pow(clamp(v, 0, 1), 1.2);
          return [bx + (u - uc) * disp * 0.35, by - v * Hm * s + disp * 0.55]; };
        const gp = o.gap ? clamp((t - (o.gap.at ?? 0)) / (o.gap.dur ?? 0.6), 0, 1) * (t >= (o.gap.at ?? 0) ? 1 : 0) : 0, gu = o.gap ? o.gap.u ?? uc : 0, gwu = o.gap ? ((o.gap.w ?? 0.75) * UM16 * lerp(sA, sB, gu)) / Math.max(1, len) / 2 * gp : 0, ghv = o.gap ? (o.gap.h ?? 1.1) / (o.h ?? 2.1) * gp : 0;
        const inGap = (u, v) => gp > 0 && Math.pow((u - gu) / Math.max(1e-4, gwu), 2) + Math.pow(v / Math.max(1e-4, ghv), 2) < 1;
        const cellU = ((o.cell ?? 9) * lerp(sA, sB, 0.5)) / Math.max(1, len), cellV = (o.cell ?? 9) / Hm;
        let d = ""; const nU = Math.ceil(1 / cellU) + Math.ceil(1 / cellV) + 2;
        for (const sg of [1, -1]) for (let k = -Math.ceil(1 / cellV) - 1; k <= nU; k++) {
          let run = []; const flush = () => { if (run.length > 1) d += lineD(run) + " "; run = []; };
          for (let j = 0; j <= 14; j++) { const v = j / 14, u = sg > 0 ? (k * cellU + v / cellV * cellU) : (k * cellU - v / cellV * cellU + 1); if (u < 0 || u > 1) { flush(); continue; } if (inGap(u, v)) { flush(); continue; } run.push(M(u, v)); }
          flush();
        }
        E.mesh.forEach((p) => p.setAttribute("d", d || "M0,0"));
        let pd = ""; const np = Math.max(2, o.posts ?? 3); for (let i = 0; i < np; i++) { const u = i / (np - 1); pd += lineD([M(u, 0), M(u, 0.5), M(u, 1.04)]) + " "; } E.post.forEach((p) => p.setAttribute("d", pd));
        const top = []; for (let i = 0; i <= 16; i++) top.push(M(i / 16, 1)); E.rail.forEach((p) => p.setAttribute("d", lineD(top)));
        if (o.barbed !== false) { const bw = []; for (let i = 0; i <= 24; i++) { const q = M(i / 24, 1.08); bw.push([q[0], q[1] + Math.sin(i * 1.7) * 1.2]); } let bd = lineD(bw); for (let i = 1; i < 24; i += 2) { const q = M(i / 24, 1.08); bd += ` M${n1(q[0] - 3)},${n1(q[1] - 3)} L${n1(q[0] + 3)},${n1(q[1] + 3)} M${n1(q[0] + 3)},${n1(q[1] - 3)} L${n1(q[0] - 3)},${n1(q[1] + 3)}`; } E.barb.setAttribute("d", bd); } else E.barb.setAttribute("d", "M0,0");
        if (gp > 0) { let cd = ""; for (let i = 0; i < 9; i++) { const a = Math.PI * (i / 8), u = gu + Math.cos(a) * gwu, v = Math.sin(a) * ghv, q = M(u, v), r = 4 + 3 * (i % 3); cd += `M${pp(q)} q${n1(Math.cos(a) * r)},${n1(-r)} ${n1(Math.cos(a) * r * 1.6)},${n1(-r * 0.3)} `; } E.curl.setAttribute("d", cd); } else E.curl.setAttribute("d", "M0,0");
        E.H.forEach((Hh) => { const u = clamp(uc + Hh.u * hw * 1.6, 0.02, 0.98), q = M(u, Hh.v), s = lerp(sA, sB, u), c = 0.5 + 0.5 * Math.sin(t * 2.4 + Hh.ph), w = 3.2 * s;
          Hh.e.setAttribute("d", `M${n1(q[0] - w)},${n1(q[1])} a${n2(w)},${n2(w * 1.1)} 0 1,0 ${n2(2 * w)},0 a${n2(w)},${n2(w * 1.1)} 0 1,0 ${n2(-2 * w)},0 Z`);
          let fd = ""; for (let i = 0; i < 4; i++) { const x = q[0] - w * 0.75 + i * w * 0.5; fd += `M${n1(x)},${n1(q[1] - w * 0.6)} l${n1(c * 0.8)},${n1(-w * (0.9 + 0.3 * c))} `; } Hh.f.setAttribute("d", fd); });
      },
    };

    // ================================================================ (15) sash — a sash window slid up
    // { type: "sash", box: [x0, y0, x1, y1] (the window opening), up?: [[t, 0..1]] (the lower sash slides up in front of the upper one:
    //   1 = fully up, the bottom half open), color? ("#ece6d6" frames), glass? ("#93b3c6"), open? ("#14181d": what the open half shows —
    //   a dark room / night), bars? (1 glazing bar per sash), z? } — drawn over the painted window (measure its box).
    OBJ.sash = {
      make(g, o) { const E = { G: el("g", {}, g) }, fc = o.color || "#ece6d6", gc = o.glass || "#93b3c6"; E.open = Pth(E.G, "M0,0", o.open || "#14181d", 0); const sashEl = () => { const G = el("g", {}, E.G); return { G, fr: Pth(G, "M0,0", fc, 2, { "fill-rule": "evenodd" }), gl: Pth(G, "M0,0", gc, 0, { "fill-opacity": 0.55 }), bar: Pth(G, "M0,0", null, 0, { stroke: INK, "stroke-width": 1.6 }), hi: Pth(G, "M0,0", null, 0, { stroke: "#ffffff", "stroke-width": 1.4, opacity: 0.5 }) }; }; E.up = sashEl(); E.lo = sashEl(); return E; },
      draw(E, o, t, on, S) {
        adopt16(E, o, S); vis(E.G, on); if (!on) return;
        const [x0, y0, x1, y1] = o.box || [800, 300, 1000, 600], h2 = (y1 - y0) / 2, u = clamp(kv(o.up, t, 0), 0, 1), fw = Math.max(3, (x1 - x0) * 0.06); o._z = o.z ?? y1;
        const sashD = (Q, ya) => { const yb = ya + h2, outer = `M${n1(x0)},${n1(ya)} L${n1(x1)},${n1(ya)} L${n1(x1)},${n1(yb)} L${n1(x0)},${n1(yb)} Z`, inner = `M${n1(x0 + fw)},${n1(ya + fw)} L${n1(x0 + fw)},${n1(yb - fw)} L${n1(x1 - fw)},${n1(yb - fw)} L${n1(x1 - fw)},${n1(ya + fw)} Z`;
          Q.fr.setAttribute("d", outer + " " + inner); Q.gl.setAttribute("d", inner); const nb = o.bars ?? 1; let bd = ""; for (let i = 1; i <= nb; i++) { const x = lerp(x0, x1, i / (nb + 1)); bd += `M${n1(x)},${n1(ya + fw)} L${n1(x)},${n1(yb - fw)} `; } Q.bar.setAttribute("d", bd || "M0,0"); Q.hi.setAttribute("d", `M${n1(x0 + fw * 1.6)},${n1(yb - fw * 1.6)} L${n1(x0 + (x1 - x0) * 0.35)},${n1(ya + fw * 1.6)}`); };
        sashD(E.up, y0); sashD(E.lo, y1 - h2 - u * h2);
        E.open.setAttribute("d", u > 0.01 ? `M${n1(x0)},${n1(y1 - u * h2)} L${n1(x1)},${n1(y1 - u * h2)} L${n1(x1)},${n1(y1)} L${n1(x0)},${n1(y1)} Z` : "M0,0");
      },
    };

    // ================================================================ (16) blanket_pair — one fire blanket round two people
    // { type: "blanket_pair", actors: ["a", "b"] (side by side), color? ("#a94a3a"), stripe?: true (a darker band near the hem), drop?
    //   (units below the shoulders, 40), at?, until? } — one blanket over both backs and shoulders, hanging to the hips, the heads free.
    OBJ.blanket_pair = {
      make(g, o) { const E = { G: el("g", {}, g) }, c = o.color || "#a94a3a"; E.b = Pth(E.G, "M0,0", c, 2.4); E.st = Pth(E.G, "M0,0", null, 0, { stroke: shadeHex(c, 0.72), "stroke-width": 3 }); E.fold = Pth(E.G, "M0,0", null, 0, { stroke: shadeHex(c, 0.75), "stroke-width": 1.4 }); return E; },
      draw(E, o, t, on, S) {
        vis(E.G, on); if (!on) return;
        const [ka, kb] = o.actors || []; let a = actPt(S, ka, "shoulders"), b = actPt(S, kb, "shoulders");
        if (!a || !b) { E.G.setAttribute("opacity", 0); return; }
        if (a[0] > b[0]) [a, b] = [b, a];
        const s = (a[2] + b[2]) / 2, dr = (o.drop ?? 40) * s, ow = 9 * s, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 6 * s];
        o._z = Math.max(S.actors[ka] && S.actors[ka].cur ? S.actors[ka].cur.y : 0, S.actors[kb] && S.actors[kb].cur ? S.actors[kb].cur.y : 0) + 1; adopt16(E, o, S);
        const L0 = [a[0] - ow, a[1] + 4 * s], R0 = [b[0] + ow, b[1] + 4 * s], wob = Math.sin(t * 1.3) * 1.5 * s;
        let d = `M${pp(L0)} Q${n1(a[0] - ow * 0.4)},${n1(a[1] - 7 * s)} ${n1(a[0] + 2 * s)},${n1(a[1] - 4 * s)} Q${pp(mid)} ${n1(b[0] - 2 * s)},${n1(b[1] - 4 * s)} Q${n1(b[0] + ow * 0.4)},${n1(b[1] - 7 * s)} ${pp(R0)}`;
        d += ` Q${n1(R0[0] + 3 * s)},${n1(b[1] + dr * 0.5)} ${n1(R0[0] - 1 * s)},${n1(b[1] + dr)} L${n1(R0[0] - 7 * s)},${n1(b[1] + dr - 3 * s)} Q${n1((a[0] + b[0]) / 2)},${n1(Math.max(a[1], b[1]) + dr + 4 * s + wob)} ${n1(L0[0] + 7 * s)},${n1(a[1] + dr - 3 * s)} L${n1(L0[0] + 1 * s)},${n1(a[1] + dr)} Q${n1(L0[0] - 3 * s)},${n1(a[1] + dr * 0.5)} ${pp(L0)} Z`;
        E.b.setAttribute("d", d); E.b.setAttribute("stroke-width", n2(Math.max(1.2, 2.2 * s)));
        E.st.setAttribute("d", o.stripe === false ? "M0,0" : `M${n1(L0[0] - 2 * s)},${n1(a[1] + dr * 0.8)} Q${n1((a[0] + b[0]) / 2)},${n1(Math.max(a[1], b[1]) + dr * 0.84 + 5 * s)} ${n1(R0[0] + 2 * s)},${n1(b[1] + dr * 0.8)}`);
        E.fold.setAttribute("d", `M${n1(a[0])},${n1(a[1] + 8 * s)} L${n1(a[0] - 2 * s)},${n1(a[1] + dr * 0.7)} M${n1(b[0])},${n1(b[1] + 8 * s)} L${n1(b[0] + 2 * s)},${n1(b[1] + dr * 0.7)} M${pp(mid)} L${n1(mid[0])},${n1(mid[1] + dr * 0.75)}`);
      },
    };

    // ================================================================ (17) chalk_mark — a chalk cross on a door
    // { type: "chalk_mark", x, y (centre), size? (px, 60), kind? ("cross" | "x" | "tick" | "circle" | "line"), at? (0), dur? (0.5: drawn
    //   stroke by stroke; 0 = already there), color? ("#f4f1e8"), alpha? (0.9), rot? (deg) } — a grainy chalk stroke (broken edge, a
    //   faint second pass). Write the arcade's marked doors as several marks with `dur: 0`.
    OBJ.chalk_mark = {
      make(g, o) { const E = { G: el("g", {}, g), c: o.color || "#f4f1e8" }; E.a = Pth(E.G, "M0,0", null, 0, { stroke: E.c, "stroke-width": 4, "stroke-dasharray": "7 2 3 1.5", opacity: o.alpha ?? 0.9 }); E.b = Pth(E.G, "M0,0", null, 0, { stroke: E.c, "stroke-width": 2, opacity: (o.alpha ?? 0.9) * 0.45 }); return E; },
      draw(E, o, t, on) {
        vis(E.G, on); if (!on) return;
        const sz = o.size ?? 60, h = sz / 2, du = o.dur ?? 0.5, p = du <= 0 ? 1 : clamp((t - (o.at ?? 0)) / du, 0, 1), k = o.kind || "cross";
        const strokes = k === "x" ? [[[-h, -h], [h, h]], [[h, -h], [-h, h]]] : k === "tick" ? [[[-h, 0], [-h * 0.2, h * 0.7], [h, -h]]] : k === "line" ? [[[-h, 0], [h, 0]]] : k === "circle" ? [Array.from({ length: 17 }, (_, i) => [Math.cos(i / 16 * 6.283) * h, Math.sin(i / 16 * 6.283) * h])] : [[[0, -h], [0, h]], [[-h * 0.8, -h * 0.1], [h * 0.8, -h * 0.15]]];
        let d = "", d2 = ""; const n = strokes.length;
        strokes.forEach((sk, i) => { const q = clamp(p * n - i, 0, 1); if (q <= 0) return; const segs = sk.length - 1, upto = q * segs, pts = []; for (let j = 0; j <= Math.floor(upto); j++) pts.push(sk[j]); if (upto < segs) { const j = Math.floor(upto), f = upto - j; pts.push([lerp(sk[j][0], sk[j + 1][0], f), lerp(sk[j][1], sk[j + 1][1], f)]); }
          const T = pts.map((q2) => { const r = rotV(q2, o.rot ?? 0); return [o.x + r[0], o.y + r[1]]; }); d += lineD(T) + " "; d2 += lineD(T.map((q2, j) => [q2[0] + 1.5 + (j % 2), q2[1] - 1.2])) + " "; });
        E.a.setAttribute("d", d || "M0,0"); E.b.setAttribute("d", d2 || "M0,0"); E.a.setAttribute("stroke-width", n2(Math.max(1.6, sz * 0.07))); E.b.setAttribute("stroke-width", n2(Math.max(1, sz * 0.035)));
      },
    };

    // ================================================================ (18) bubbles — someone taken under the black water
    // { type: "bubbles", x, y (the water surface), at? (0), dur? (2.6), n? (16), w? (px, 40), size? (1), color? } — bubbles breaking the
    //   surface (small domes that pop into rings), fewer and fewer. Pair: the actor `sink { depth: 1.1, edge: "water", dur: 0.5 }` +
    //   a `plunge` at the same spot; nobody is seen after.
    OBJ.bubbles = {
      make(g, o) { toFront16(g, o); const E = { G: el("g", {}, g) }; E.d = el("path", { fill: "#dfeef2", stroke: "#8fb0b8", "stroke-width": 1.2, opacity: 0.9 }, E.G); E.r = el("path", { fill: "none", stroke: o.color || "#cfe3e8", "stroke-width": 1.4, opacity: 0.8 }, E.G); return E; },
      draw(E, o, t, on) {
        vis(E.G, on); if (!on) return;
        const du = o.dur ?? 2.6, n = o.n ?? 16, w = o.w ?? 40, sz = o.size ?? 1, t0 = o.at ?? 0; let dd = "", rd = "";
        for (let i = 0; i < n; i++) { const tb = t0 + du * Math.pow(i / n, 1.6), tau = t - tb; if (tau < 0 || tau > 0.6) continue; const x = o.x + (frac(Math.sin(i * 12.9898) * 43758.5) - 0.5) * w, r = (2 + 3 * frac(i * 0.618)) * sz;
          if (tau < 0.3) { const rr = r * (0.4 + tau / 0.3 * 0.6); dd += `M${n1(x - rr)},${n1(o.y)} A${n2(rr)},${n2(rr)} 0 0,1 ${n1(x + rr)},${n1(o.y)} Z `; } else { const u = (tau - 0.3) / 0.3, R = r * (1 + 2.5 * u); rd += `M${n1(x - R)},${n1(o.y)} a${n2(R)},${n2(R * 0.3)} 0 1,0 ${n2(2 * R)},0 a${n2(R)},${n2(R * 0.3)} 0 1,0 ${n2(-2 * R)},0 Z `; } }
        E.d.setAttribute("d", dd || "M0,0"); E.r.setAttribute("d", rd || "M0,0");
      },
    };

    // ================================================================ (19) bar_gate — the steel bar gate sliding open, the dead's arms through it
    // { type: "bar_gate", box: [x0, y0, x1, y1], bars? (12), rails? (2), open?: [[t, 0..1]] (it slides `dir`ward into the wall: 1 = gone),
    //   dir? (1 = to the right), arms?: n (grey arms reaching through between the bars toward the camera, clutching; they are pulled
    //   back as it opens), rattle?: [[t0, t1]] (it shakes in its track), color? ("#4f565c"), z? } — round bars with a highlight, rails,
    //   a dark track at the foot. Sorted at y1.
    OBJ.bar_gate = {
      make(g, o, id) { const E = { G: el("g", {}, g) }, col = o.color || "#4f565c"; E.trk = Pth(E.G, "M0,0", "#1d2023", 0); E.inner = el("g", {}, E.G); E.bars = [Pth(E.inner, "M0,0", null, 0, { stroke: INK, "stroke-width": 7 }), Pth(E.inner, "M0,0", null, 0, { stroke: col, "stroke-width": 4.4 }), Pth(E.inner, "M0,0", null, 0, { stroke: shadeHex(col, 1.6), "stroke-width": 1.2 })]; E.rails = [Pth(E.inner, "M0,0", null, 0, { stroke: INK, "stroke-width": 8 }), Pth(E.inner, "M0,0", null, 0, { stroke: shadeHex(col, 0.85), "stroke-width": 5 })];
        const r = rng(hash("bg" + (id || "") + (o.seed ?? 0))); E.A = Array.from({ length: o.arms ?? 0 }, (_, i) => ({ k: i, fx: (i + 0.5 + (r() - 0.5) * 0.6) / Math.max(1, o.arms ?? 1), fy: 0.3 + 0.3 * r(), ph: r() * 6, arm: [Pth(E.G, "M0,0", null, 0, { stroke: INK, "stroke-width": 7 }), Pth(E.G, "M0,0", null, 0, { stroke: "#9aa58f", "stroke-width": 4 })], hand: Pth(E.G, "M0,0", "#a7b09a", 1.4) })); return E; },
      draw(E, o, t, on, S) {
        adopt16(E, o, S); vis(E.G, on); if (!on) return;
        const [x0, y0, x1, y1] = o.box || [700, 400, 1200, 900], W = x1 - x0, H = y1 - y0, u = clamp(kv(o.open, t, 0), 0, 1), dir = o.dir ?? 1, rat = inRanges(o.rattle, t) ? Math.sin(t * 47) * 2 + Math.sin(t * 29) : 0; o._z = o.z ?? y1;
        const off = dir * u * W + rat, nb = o.bars ?? 12, bw = W / nb; let bd = "", rd = "";
        for (let i = 0; i <= nb; i++) { const x = x0 + i * bw + off; if ((dir > 0 && x > x1 + 2) || (dir < 0 && x < x0 - 2)) continue; bd += `M${n1(x)},${n1(y0)} L${n1(x)},${n1(y1)} `; }
        const xa = clamp(x0 + off, x0, x1), xb = clamp(x1 + off, x0, x1); for (let k = 0; k < (o.rails ?? 2); k++) { const y = lerp(y0 + H * 0.06, y1 - H * 0.08, k / Math.max(1, (o.rails ?? 2) - 1)); if (xb - xa > 1) rd += `M${n1(xa)},${n1(y)} L${n1(xb)},${n1(y)} `; }
        E.bars.forEach((p) => p.setAttribute("d", bd || "M0,0")); E.rails.forEach((p) => p.setAttribute("d", rd || "M0,0")); E.trk.setAttribute("d", `M${n1(x0 - 6)},${n1(y1)} L${n1(x1 + 6)},${n1(y1)} L${n1(x1 + 6)},${n1(y1 + 6)} L${n1(x0 - 6)},${n1(y1 + 6)} Z`);
        const back = clamp((u - 0.1) / 0.2, 0, 1), sc = H / 300;
        E.A.forEach((A) => { const x = x0 + (Math.floor(A.fx * nb) + 0.5) * bw, y = y0 + A.fy * H, c = 0.5 + 0.5 * Math.sin(t * 2.2 + A.ph), L = (40 + 12 * c) * sc * (1 - back), sd = A.k % 2 ? 1 : -1, el2 = [x + sd * L * 0.45, y + L * 0.32], tip = [x + sd * L * 0.8 + Math.sin(t * 1.3 + A.ph) * 4 * sc, y + L * 0.62 + Math.cos(t * 1.7 + A.ph) * 3 * sc];
          if (L < 2) { A.arm.forEach((p) => p.setAttribute("d", "M0,0")); A.hand.setAttribute("d", "M0,0"); return; } const d = `M${n1(x)},${n1(y)} L${pp(el2)} L${pp(tip)}`; A.arm.forEach((p) => p.setAttribute("d", d)); A.arm[0].setAttribute("stroke-width", n2(Math.max(3, 8 * sc))); A.arm[1].setAttribute("stroke-width", n2(Math.max(1.8, 5 * sc))); const hr = 8 * sc; A.hand.setAttribute("d", `M${n1(tip[0] - hr)},${n1(tip[1])} q${n1(hr)},${n1(hr * (1.6 - c))} ${n1(2 * hr)},0 q${n1(-hr)},${n1(-hr * 0.8)} ${n1(-2 * hr)},0 Z`); });
      },
    };

    // ================================================================ mount: chained on H2_E025.mount (pre: before every other kit's mount)
    HOOKS.onMount("e016_b", { pre: (S) => { try { fill16(S); fireChain16(S); metroSlaps16(S); steps16(S); } catch (e) { /* a broken opt-in field must not stop the shot */ } } });
  }
  // ---- H2-E016 engine pass B END (stage)