  // ================================================================ H2-E043 ENGINE PASS C · 2. objects (stage, no motion level, 2026-12-05)
  // guide/boats.md + set-pieces.md "H2-E043 pass C". OPT-IN: new object types and new keys only; shots without them draw as before, except
  // the crowd `sweep` with `under: false` (a pass-B key used only by H2-E043): the swept dead no longer fade out in front of the hull.
  //   OBJ lead_rope { from: { actor, at? ("neck" | "hand0" | "hand1" | a body point) }, lenM? (2.5 m) | len? (px), color? ("#c9c2a8"), collar?
  //     (true when at the neck: a loop round it), k? } — a rope tied round a neck / held in a hand, its free end dragging on the floor behind the
  //     walker: it drops from the tie to the floor and lies along the path the walker came (slides after him; standing, it lies straight back).
  //   hand_pump keys `pivot: [x, y]`, `tip: [x, y]` (the PAINTED lever: its pivot and its end at rest, from plates_meta `pump`) + `swing?` (50°
  //     down on a stroke), `grip?` (0.8: where along the lever the hands hold), `cover?: "#hex"` (a strip in the wall colour over the painted
  //     lever, under the code one), `w?` (px) — the code lever lies exactly on the painted one at rest and strokes down from it; `grip: { obj,
  //     hand: "both" }` puts both hands on it. Without `pivot` + `tip` the pump draws as before.
  //   rope_ladder keys `sway: [[t, amp], …]` (keyed: "swings once, then hangs still" = [[0, 1.4], [1.4, 0.4], [2.4, 0]]) and `foam: false` (no
  //     foam ring at its foot).
  //   OBJ bed_frame { quad: [[x, y] ×4] (TL, TR, BR, BL where it ends up), up?: { at, dur? (0.8), from?: [dx, dy] (px; default [0, 40 % of its
  //     height]), rot? (deg) }, wire?: [[x, y, t], …] (twisted wire ties appearing and twisting at t), color? ("#7b8389"), mesh?: true, shake?:
  //     [[t, dur, amp]] } — a steel bed frame (tube rim, spring mesh) wired across a doorway.
  //   crowd sweep `under: false` → the swept fold flat and stay opaque (`bury: true` on the wave = the old fade).
  //   drag_chain key `cover: { poly: [[x, y], …], plate?: "<plate id>" (a heap-free twin) | color?: "#hex", at? (0 | "rip" | t), dur? (0.12),
  //     soft? (px 0) }` — the painted heap under the code one is hidden by that piece of the twin plate (drawn under every figure and object).
  {
    const hidC = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const fC = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const f3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const PC = (p) => `${fC(p[0])},${fC(p[1])}`;
    const sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const L2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const P1 = (g, a) => el("path", Object.assign({ fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, a || {}), g);
    const keyAt = (K, t) => { // [[t, v], …] → v at t (smooth between keys)
      if (!Array.isArray(K) || !K.length) return 0; if (t <= K[0][0]) return K[0][1];
      for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1][0]) return lerp(K[i][1], K[i + 1][1], sm((t - K[i][0]) / Math.max(1e-3, K[i + 1][0] - K[i][0])));
      return K[K.length - 1][1];
    };

    // ================================================================ lead_rope
    if (OBJ.lead_rope || OBJ.bed_frame) throw new Error("H2 stage: E043C object name taken");
    OBJ.lead_rope = {
      make: (g) => ({ G: g, i: P1(g, { stroke: INK }), s: P1(g, {}), ci: P1(g, { stroke: INK }), c: P1(g, {}) }),
      draw(E, o, t, on, S) {
        S = S || o._stage; const A = S && o.from && S.actors[o.from.actor];
        if (!on || !A || !A.J || !A.cur || !A.hsNow) { E.G.setAttribute("opacity", 0); return; }
        E.G.setAttribute("opacity", 1);
        const c = A.cur, hs = A.hsNow, f = c.face || 1, J = A.J, at = o.from.at || "neck", W = (p) => [c.x + f * p[0] * hs, c.y + p[1] * hs];
        const start = /^hand[01]$/.test(at) && A.handPx ? A.handPx[+at.slice(4)] : W(at === "neck" ? L2(J.neck, J.sh, 0.4) : bodyPt(J, at));
        const k = o.k ?? hs, len = o.len ?? (o.lenM ?? 2.5) * 57 * hs;
        // the floor point the rope comes down to: just behind the feet
        const fb = [c.x - f * 7 * hs, c.y - 0.5 * hs];
        const drop = Math.hypot(fb[0] - start[0], fb[1] - start[1]) * 1.08;
        // the path the walker came: his root at earlier times (aligned to where he is now)
        const pNow = posBefore(A, t), dx = c.x - pNow[0], dy = c.y - pNow[1], pts = [fb];
        let rem = Math.max(0, len - drop), last = fb, dir = [-f, 0];
        for (let tau = t - 0.04; rem > 0 && tau > t - 8; tau -= 0.04) {
          const p0 = posBefore(A, Math.max(0, tau)), p = [p0[0] + dx - f * 7 * hs, p0[1] + dy - 0.5 * hs], d = Math.hypot(p[0] - last[0], p[1] - last[1]);
          if (d < 1.5) { if (tau <= 0) break; continue; }
          if (d >= rem) { pts.push(L2(last, p, rem / d)); rem = 0; break; }
          dir = [(p[0] - last[0]) / d, (p[1] - last[1]) / d]; pts.push(p); rem -= d; last = p;
          if (tau <= 0) break;
        }
        if (rem > 0) { // standing / the path used up: the rest lies straight on, a lazy S
          const n = Math.max(2, Math.ceil(rem / (6 * hs))), nrm = [-dir[1], dir[0]];
          for (let i = 1; i <= n; i++) { const u = i / n, w = Math.sin(u * Math.PI * 1.5) * 2.2 * hs; pts.push([last[0] + dir[0] * rem * u + nrm[0] * w * 0.4, last[1] + dir[1] * rem * u * 0.35 + nrm[1] * w * 0.15]); }
        }
        // the hanging part: a slack curve from the tie to the floor
        const mid = [lerp(start[0], fb[0], 0.5) + f * 2 * hs, lerp(start[1], fb[1], 0.6)];
        let d = `M${PC(start)} Q${PC(mid)} ${PC(fb)}`; for (let i = 1; i < pts.length; i++) d += ` L${PC(pts[i])}`;
        const lw = Math.max(1, 1.1 * k), col = o.color || "#c9c2a8";
        E.i.setAttribute("d", d); E.i.setAttribute("stroke-width", fC(lw + 1.6)); E.s.setAttribute("d", d); E.s.setAttribute("stroke", col); E.s.setAttribute("stroke-width", fC(lw));
        if (at === "neck" && o.collar !== false) { const n = W(L2(J.neck, J.sh, 0.4)), rx = 3.6 * hs, ry = 1.4 * hs, cd = `M${fC(n[0] - rx)},${fC(n[1])} a${fC(rx)},${fC(ry)} 0 1,0 ${fC(2 * rx)},0 a${fC(rx)},${fC(ry)} 0 1,0 ${fC(-2 * rx)},0`; E.ci.setAttribute("d", cd); E.ci.setAttribute("stroke-width", fC(lw + 1.6)); E.c.setAttribute("d", cd); E.c.setAttribute("stroke", col); E.c.setAttribute("stroke-width", fC(lw)); }
        else { E.ci.setAttribute("d", ""); E.c.setAttribute("d", ""); }
        o._z = c.y + 0.5;
      },
    };

    // ================================================================ hand_pump over a PAINTED lever
    const HP0 = OBJ.hand_pump;
    if (HP0) {
      const hpGeo = (o, t) => {
        const V = pv(o), piv = V.pivot, tip = V.tip, L = Math.hypot(tip[0] - piv[0], tip[1] - piv[1]) || 1, a0 = Math.atan2(tip[1] - piv[1], tip[0] - piv[0]), dir = Math.sign(tip[0] - piv[0]) || 1;
        let u = 0, ph = 0, active = false; for (const [a, b] of o.strokes || []) if (t >= a && t < (b ?? 1e9)) { ph = (t - a) * (o.rate ?? 0.9); u = (1 - Math.cos(ph * 2 * Math.PI)) / 2; active = true; }
        const ang = a0 + dir * (o.swing ?? 50) * D2R * u, end = [piv[0] + Math.cos(ang) * L, piv[1] + Math.sin(ang) * L], gf = typeof o.grip === "number" ? o.grip : 0.8;
        return { piv, tip, end, L, ph, active, rising: active && Math.sin(ph * 2 * Math.PI) < 0, grip: [piv[0] + Math.cos(ang) * L * gf, piv[1] + Math.sin(ang) * L * gf] };
      };
      // the painted lever: `pivot` + `tip`, or `painted: "<plates_meta key>"` (e.g. "pump": the shot plate's { pivot, tip })
      const pv = (o) => { if (o._pv43 !== undefined) return o._pv43; let r = null; if (Array.isArray(o.pivot) && Array.isArray(o.tip)) r = { pivot: o.pivot, tip: o.tip }; else if (typeof o.painted === "string" && o._stage) { const q = (plateMeta(o._stage.plate) || {})[o.painted]; if (q && Array.isArray(q.pivot) && Array.isArray(q.tip)) r = { pivot: q.pivot, tip: q.tip }; } return hidC(o, "_pv43", r); };
      const own = (o) => !!pv(o);
      OBJ.hand_pump = {
        ...HP0,
        make(g, o, id) {
          if (!own(o)) return HP0.make(g, o, id);
          const G = el("g", {}, g), st = (o._stage && o._stage.shot && o._stage.shot.stage) || {}, tc = st.tint && o.cover ? st.tint.color || "#06142a" : "none", ta = st.tint ? st.tint.alpha ?? 0.35 : 0;
          // the cover strip over the painted lever; the stage tint is an HTML layer UNDER the svg, so it is repeated on the cover
          return { _hp43: true, G, cov: P1(G, { stroke: o.cover || "none" }), covB: el("circle", { fill: o.cover || "none" }, G), covT: P1(G, { stroke: tc, opacity: ta }), covTB: el("circle", { fill: tc, opacity: ta }, G), hdl: P1(G, { stroke: INK }), hdlC: P1(G, { stroke: o.color || "#3a4a44" }), pv: el("circle", { fill: "#2a2f2c", stroke: INK, "stroke-width": 1.2 }, G), sq: P1(G, { stroke: "#f4f1e8", "stroke-width": 1.8, opacity: 0 }) };
        },
        draw(E, o, t, on, S) {
          if (!E || !E._hp43) return HP0.draw(E, o, t, on, S);
          E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
          const Q = hpGeo(o, t), w = o.w ?? Math.max(3, 0.06 * Q.L);
          if (o.cover) { const cd = `M${PC(Q.piv)} L${PC(Q.tip)}`; for (const e of [E.cov, E.covT]) { e.setAttribute("d", cd); e.setAttribute("stroke-width", fC(w * 2.4)); } for (const e of [E.covB, E.covTB]) { e.setAttribute("cx", fC(Q.tip[0])); e.setAttribute("cy", fC(Q.tip[1])); e.setAttribute("r", fC(w * 1.9)); } }
          const d = `M${PC(Q.piv)} L${PC(Q.end)}`; E.hdl.setAttribute("d", d); E.hdl.setAttribute("stroke-width", fC(w + 2.4)); E.hdlC.setAttribute("d", d); E.hdlC.setAttribute("stroke-width", fC(w));
          E.pv.setAttribute("cx", fC(Q.piv[0])); E.pv.setAttribute("cy", fC(Q.piv[1])); E.pv.setAttribute("r", fC(w * 0.75));
          if (o.squeal !== false && Q.rising) { const ph = (t * 6) % 1, c = Q.piv, R = 0.12 * Q.L * (1 + ph); E.sq.setAttribute("d", `M${fC(c[0] + R * 0.4)},${fC(c[1] - R)} l${fC(R * 0.3)},${fC(-R * 0.5)} l${fC(R * 0.2)},${fC(R * 0.4)} l${fC(R * 0.3)},${fC(-R * 0.5)}`); E.sq.setAttribute("opacity", f3(0.9 * (1 - ph))); } else E.sq.setAttribute("opacity", 0);
        },
        gripPt: (o, t, S) => (own(o) ? hpGeo(o, t).grip : HP0.gripPt(o, t, S)),
        point: (E, o, name, t) => (own(o) ? (name === "pivot" ? pv(o).pivot : hpGeo(o, t ?? 0).grip) : HP0.point(E, o, name, t)),
      };
    }

    // ================================================================ rope_ladder: keyed sway, no foam ring
    const RL0 = OBJ.rope_ladder;
    if (RL0) OBJ.rope_ladder = {
      ...RL0,
      draw(E, o, t, on, S) {
        const keyed = Array.isArray(o.sway);
        if (!keyed && o.foam !== false) return RL0.draw(E, o, t, on, S);
        let oo = o; if (keyed) { oo = Object.create(o); oo.sway = keyAt(o.sway, t); }
        const r = RL0.draw(E, oo, t, on, S);
        if (oo !== o && Object.prototype.hasOwnProperty.call(oo, "_z")) o._z = oo._z;
        if (o.foam === false && E && E.f) E.f.setAttribute("opacity", "0");
        return r;
      },
    };

    // ================================================================ bed_frame
    const bil = (Q, u, v) => { const a = L2(Q[0], Q[1], u), b = L2(Q[3], Q[2], u); return L2(a, b, v); };
    OBJ.bed_frame = {
      make(g, o) { const G = el("g", {}, g); return { G, mi: P1(G, { stroke: INK }), m: P1(G, {}), ri: P1(G, { stroke: INK }), r: P1(G, {}), hi: P1(G, { stroke: "#c3c9ce", opacity: 0.8 }), wi: P1(G, { stroke: INK }), w: P1(G, { stroke: "#cfd2d4" }) }; },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on && Array.isArray(o.quad) && o.quad.length === 4 ? 1 : 0); if (!on || !Array.isArray(o.quad) || o.quad.length !== 4) return;
        const Q0 = o.quad, cx = Q0.reduce((s, p) => s + p[0], 0) / 4, cy = Q0.reduce((s, p) => s + p[1], 0) / 4, hgt = Math.hypot(Q0[3][0] - Q0[0][0], Q0[3][1] - Q0[0][1]), wid = Math.hypot(Q0[1][0] - Q0[0][0], Q0[1][1] - Q0[0][1]);
        let off = [0, 0], rot = 0;
        if (o.up) { const U = o.up, e = sm((t - (U.at ?? 0)) / (U.dur ?? 0.8)), fr = U.from || [0, 0.4 * hgt]; off = [fr[0] * (1 - e), fr[1] * (1 - e)]; rot = (U.rot ?? 0) * (1 - e); }
        let sh = [0, 0]; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + (d ?? 0.3)) { const k = (1 - (t - a) / (d ?? 0.3)) * (amp ?? 3); sh = [Math.sin(t * 61) * k, Math.cos(t * 47) * k * 0.6]; }
        const ca = Math.cos(rot * D2R), sa = Math.sin(rot * D2R), X = (p) => [cx + (p[0] - cx) * ca - (p[1] - cy) * sa + off[0] + sh[0], cy + (p[0] - cx) * sa + (p[1] - cy) * ca + off[1] + sh[1]], Q = Q0.map(X);
        const tw = Math.max(3, 0.045 * Math.min(hgt, wid)), col = o.color || "#7b8389";
        const rim = `M${PC(Q[0])} L${PC(Q[1])} L${PC(Q[2])} L${PC(Q[3])} Z`;
        let mesh = "";
        if (o.mesh !== false) { // the spring mesh: a diamond lattice inside the rim, a little sag in the middle
          const n = Math.max(4, Math.round(wid / Math.max(10, tw * 4))), m = Math.max(4, Math.round(hgt / Math.max(10, tw * 4))), ins = 0.06;
          const Pm = (u, v) => { const p = bil(Q, ins + (1 - 2 * ins) * u, ins + (1 - 2 * ins) * v); return [p[0], p[1] + Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * tw * 0.6]; };
          for (let i = -m; i <= n; i++) { let s = ""; for (let j = 0; j <= m; j++) { const u = (i + j) / n, v = j / m; if (u < 0 || u > 1) continue; s += `${s ? "L" : "M"}${PC(Pm(u, v))}`; } mesh += s + " "; }
          for (let i = 0; i <= n + m; i++) { let s = ""; for (let j = 0; j <= m; j++) { const u = (i - j) / n, v = j / m; if (u < 0 || u > 1) continue; s += `${s ? "L" : "M"}${PC(Pm(u, v))}`; } mesh += s + " "; }
        }
        E.mi.setAttribute("d", mesh); E.mi.setAttribute("stroke-width", fC(tw * 0.35 + 1)); E.m.setAttribute("d", mesh); E.m.setAttribute("stroke", "#9aa2a8"); E.m.setAttribute("stroke-width", fC(tw * 0.35));
        E.ri.setAttribute("d", rim); E.ri.setAttribute("stroke-width", fC(tw + 2.4)); E.r.setAttribute("d", rim); E.r.setAttribute("stroke", col); E.r.setAttribute("stroke-width", fC(tw));
        E.hi.setAttribute("d", `M${PC(L2(Q[0], Q[1], 0.04))} L${PC(L2(Q[0], Q[1], 0.96))}`); E.hi.setAttribute("stroke-width", fC(tw * 0.3));
        let wd = ""; for (const wq of o.wire || []) { if (!Array.isArray(wq) || t < (wq[2] ?? 0)) continue; const u = sm((t - (wq[2] ?? 0)) / 0.6), r = tw * 0.9, c = [wq[0] + sh[0], wq[1] + sh[1]]; let s = `M${fC(c[0] - r * 1.6)},${fC(c[1] - r * 1.2)}`; const turns = 1 + 2 * u; for (let k = 0; k <= 18; k++) { const a = (k / 18) * turns * 2 * Math.PI, rr = r * (0.5 + 0.5 * k / 18); s += ` L${fC(c[0] + Math.cos(a) * rr)},${fC(c[1] + Math.sin(a) * rr * 0.6)}`; } s += ` l${fC(r * 1.4 * u)},${fC(r * 1.6 * u)} m${fC(-r * 0.4)},${fC(-r * 1.2 * u)} l${fC(r * 1.2 * u)},${fC(r * 1.1 * u)}`; wd += s + " "; }
        E.wi.setAttribute("d", wd); E.wi.setAttribute("stroke-width", fC(Math.max(1.4, tw * 0.25 + 1))); E.w.setAttribute("d", wd); E.w.setAttribute("stroke-width", fC(Math.max(0.8, tw * 0.25)));
      },
    };

    // ================================================================ crowd sweep under: false → no fade in front of the hull
    const SW0 = OBJ.__e43sweep;
    if (SW0) OBJ.__e43sweep = function (C, members, W, out) {
      SW0(C, members, W, out);
      if (W && W.under === false && W.bury !== true) for (const k of out) if (k && k._sw43) k._sw43.bury = false;
    };

    // ================================================================ drag_chain cover: a heap-free piece of a twin plate under the code heap
    const DC0 = OBJ.drag_chain;
    if (DC0) OBJ.drag_chain = {
      ...DC0,
      draw(E, o, t, on, S) {
        const r = DC0.draw(E, o, t, on, S); const cv = o._cv43;
        if (cv) { const C = cv.C, at = C.at === "rip" ? (cv.tr ?? 1e9) : C.at ?? 0, du = C.dur ?? 0.12; cv.g.setAttribute("opacity", on && t >= at ? f3(du > 0 ? clamp((t - at) / du, 0, 1) : 1) : 0); }
        return r;
      },
    };
    function postCover(S) {
      const st = (S.shot && S.shot.stage) || {};
      for (const ob of S.objs || []) {
        const o = ob.o; if (o.type !== "drag_chain" || !o.cover || !S.back) continue;
        // `cover: "<heap>"` | { heap, at?, dur? } = the plate's measured heap (plates_meta[plate].kit.heaps[heap] = { poly, cover: "<heap-free twin>" })
        let C = typeof o.cover === "string" ? { heap: o.cover } : o.cover;
        if (C.heap && !Array.isArray(C.poly)) { const kh = ((plateMeta(S.plate) || {}).kit || {}).heaps || {}, hp = kh[C.heap]; if (hp && Array.isArray(hp.poly)) C = { ...C, poly: hp.poly, plate: C.plate || hp.cover }; else { (S._e43warn || hidC(S, "_e43warn", [])).push(`drag_chain ${o.id}: cover heap "${C.heap}" not in plates_meta ${S.plate} kit.heaps`); continue; } }
        if (!Array.isArray(C.poly) || C.poly.length < 3) continue;
        const uid = `${String((S.shot && S.shot.id) || "s").replace(/[^a-zA-Z0-9_-]/g, "")}dc43${String(o.id || "").replace(/[^a-zA-Z0-9_-]/g, "")}`;
        const g = el("g", { opacity: 0 }, null); S.back.insertBefore(g, S.back.firstChild);
        const defs = el("defs", {}, g), cp = el("clipPath", { id: uid }, defs); el("polygon", { points: C.poly.map((p) => p.join(",")).join(" ") }, cp);
        let mask = null; if (C.soft) { const f = el("filter", { id: uid + "f", x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs); el("feGaussianBlur", { stdDeviation: C.soft }, f); const m = el("mask", { id: uid + "m", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 1920, height: 1080 }, defs); el("polygon", { points: C.poly.map((p) => p.join(",")).join(" "), fill: "#fff", filter: `url(#${uid}f)` }, m); mask = `url(#${uid}m)`; }
        const inner = el("g", mask ? { mask } : { "clip-path": `url(#${uid})` }, g);
        if (C.plate) el("image", { href: (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", C.plate), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, inner);
        else el("polygon", { points: C.poly.map((p) => p.join(",")).join(" "), fill: C.color || "#6b6156" }, inner);
        if (st.tint) el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: st.tint.color || "#06142a", opacity: st.tint.alpha ?? 0.35 }, inner);
        let tr = null; try { const R = window.H2Stage && window.H2Stage.E043B && window.H2Stage.E043B.ripTimes ? window.H2Stage.E043B.ripTimes(S) : {}; tr = R[o.id || "drag_chain"] ?? null; } catch (e) { tr = null; }
        hidC(o, "_cv43", { g, tr, C });
      }
    }
    HOOKS.onMount("e043c_objs", { post: (S) => { try { postCover(S); } catch (e) { /* keep safe */ } for (const ob of S.objs || []) if (ob.o.type === "lead_rope" && ob.o.layer !== "back") ob.sortable = true; } }); // a lead rope sorts with the figures (just in front of its walker)
    if (E043A && E043A.evA) E043A.evA.push((S) => { // foley: chained into H2Stage.E043A.events (existing kit groups only)
      const out = [];
      for (const ob of S.objs || []) {
        const o = ob.o;
        if (o.type === "hand_pump" && o._pv43) for (const [a, b] of o.strokes || []) { const end = Math.min(b ?? 1e9, (S.shotDur || 30) + 0.5); for (let s = a + 0.5 / (o.rate ?? 0.9); s < end; s += 1 / (o.rate ?? 0.9)) out.push({ T: s, g: "lift-jolt-clank", why: "the pump lever clanks at the bottom of the stroke", x: o._pv43.pivot[0], vol: 0.7 }); }
        if (o.type === "bed_frame") { if (o.up) out.push({ T: o.up.at ?? 0, g: "cp-scrape-metal", why: "the steel bed frame lifted up into the doorway", x: o.quad && o.quad[0][0], vol: 0.7 }); for (const w of o.wire || []) if (Array.isArray(w)) out.push({ T: w[2] ?? 0, g: "wire-twist", why: "wire twisted tight round the frame", x: w[0], vol: 0.5 }); }
      }
      return out;
    });
  }
