  // ---- H2-SP01 engine pass E (set pieces + episode props, 2026-11-19) — guide/set-pieces.md "H2-SP01 set pieces (engine pass E)". OPT-IN:
  // new object names only (phone_ring, beam_fall, dust_plume, mouth_blast, live_line, water_surge, dead_sea, charge_cable, searchlight,
  // machine_hit, frost_seep, arm_laser, sheet_cover, stretcher_carry, seat_coat, notebook_page, painted_sun) + three opt-in hooks: crowd kill
  // `shock` (a water_surge), drone_swarm `into.hole` / `into.behind` (members vanish behind the painted mouth), and a bullet hit on an actor
  // wearing machine_shell / machine_face (Nine) = sparks + white chips (machine_hit) instead of the dry body puff (only SP01 has that body).
  // Every effect is a pure function of the shot time, seeded by the object's id / the shot id (seekable).
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const sidE = (s) => String(s).replace(/[^a-zA-Z0-9_-]/g, "");
    const segE = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a), 0, 1);
    const sm = (u) => u * u * (3 - 2 * u);
    const RE = (s) => rng(hash("sp01E:" + s));
    const INKE = "#141414";
    // a number or smooth time keys [[t, v], …]
    const kE = (v, t, d) => { if (v == null) return d; if (typeof v === "number") return v; if (!Array.isArray(v) || !v.length) return d; if (t <= v[0][0]) return v[0][1]; for (let i = 1; i < v.length; i++) if (t <= v[i][0]) { const [t0, a0] = v[i - 1], [t1, a1] = v[i], u = sm(segE(t, t0, t1)); return a0 + (a1 - a0) * u; } return v[v.length - 1][1]; };
    // point keys [[t, [x, y]], …] | [x, y]
    const kP = (v, t, d) => { if (!v) return d; if (typeof v[0] === "number") return v; if (!v.length) return d; if (t <= v[0][0]) return v[0][1]; for (let i = 1; i < v.length; i++) if (t <= v[i][0]) { const [t0, a0] = v[i - 1], [t1, a1] = v[i], u = sm(segE(t, t0, t1)); return [lerp(a0[0], a1[0], u), lerp(a0[1], a1[1], u)]; } return v[v.length - 1][1]; };
    const winOn = (W, t) => !W || W === true || (Array.isArray(W) && W.some(([a, b]) => t >= a && t < (b ?? 1e9)));
    const circ = (x, y, r) => `M${f1(x - r)},${f1(y)}a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0`;
    const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1] || 1e-9) + a[0]) c = !c; } return c; };
    const polyD = (P) => "M" + P.map((q) => f1(q[0]) + "," + f1(q[1])).join("L") + "Z";
    const soft = (defs, id, c0, c1, a0 = 0.9) => { const g = el("radialGradient", { id }, defs); el("stop", { offset: 0, "stop-color": c0, "stop-opacity": a0 }, g); el("stop", { offset: 0.6, "stop-color": c1 || c0, "stop-opacity": a0 * 0.55 }, g); el("stop", { offset: 1, "stop-color": c1 || c0, "stop-opacity": 0 }, g); return `url(#${id})`; };
    const blurF = (defs, id, sd) => { const f = el("filter", { id, x: "-60%", y: "-60%", width: "220%", height: "220%" }, defs); el("feGaussianBlur", { stdDeviation: sd }, f); return `url(#${id})`; };
    // an actor's figure point (rig units) → stage px, this frame (objects draw after the actors)
    const hsOf = (A) => (A && A.cur ? (A.hsNow || (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1)) : 1);
    const actPt = (S, key, at, dx = 0, dy = 0) => { const A = S && S.actors[key]; if (!A || !A.J || !A.cur) return null; const q = typeof at === "function" ? at(A.J) : bodyPt(A.J, at || "chest"), hs = hsOf(A); return [A.cur.x + A.cur.face * (q[0] + dx) * hs, A.cur.y + (q[1] + dy) * hs, hs]; };
    const ptE = (S, v, t) => { if (!v) return null; if (typeof v[0] === "number") return v; if (Array.isArray(v)) return kP(v, t, null); if (v.actor) { const A = S.actors[v.actor]; if (v.hand != null && A && A.handPx) return A.handPx[v.hand]; return actPt(S, v.actor, v.pt || "chest"); } if (v.obj && OBJ.__point) return OBJ.__point(S, v.obj, v.pt ?? v.at, t); return null; };
    // sparks: n short bright streaks from a point (pure in age)
    const sparkD = (x, y, age, life, n, k, seed, dirA, spread) => { if (age < 0 || age > life) return ""; const r = RE(seed); let d = ""; for (let i = 0; i < n; i++) { const a = (dirA ?? -Math.PI / 2) + (r() - 0.5) * (spread ?? 6.283), v = (140 + 260 * r()) * k, g = 520 * k, u = age, px = x + Math.cos(a) * v * u, py = y + Math.sin(a) * v * u + 0.5 * g * u * u, L = (3 + 6 * r()) * k * (1 - age / life); const vx = Math.cos(a) * v, vy = Math.sin(a) * v + g * u, vl = Math.hypot(vx, vy) || 1; d += `M${f1(px)},${f1(py)}l${f1((-vx / vl) * L)},${f1((-vy / vl) * L)}`; } return d; };

    // ================================================================ phone_ring — every phone ringing (floor phones / windows on a façade)
    // { phones?: [[x, y, s?, rot?], …] (phones lying on a floor), scatter?: { box: [x0, y0, x1, y1] | poly, n, seed? } (phones laid at random),
    //   windows?: [[x0, y0, x1, y1], …] | { quad: [tl, tr, br, bl] (the façade's window grid), cols, rows, w? (0.42), h? (0.55), skip?: [[c, r]],
    //   only?: [[c, r]] }, at? (ringing starts), until?, stagger? (0.5 s: phones join within this), wave?: { from: [x, y], speed (px/s) } (rings
    //   spread street by street), cadence?: "uk" (default: two short rings, a pause) | "steady", period? (3.0), size? (phone px; default from
    //   the plate scale: 8 units), rings? (true: the sound arcs), pool? (true: light on the floor), halo? (true: a soft glow round a ringing
//   window - reads at city distance), color? ("#e6f6ff") }
    const PH = (o, S) => {
      if (o._ph) return o._ph;
      const L = [], r = RE("ph" + (o.seed ?? o.id ?? 0));
      for (const p of o.phones || []) L.push({ kind: "floor", x: p[0], y: p[1], s: p[2], rot: p[3] ?? (r() - 0.5) * 140 });
      if (o.scatter) { const sc = o.scatter, poly = Array.isArray(sc.box) ? (sc.box.length === 4 && typeof sc.box[0] === "number" ? [[sc.box[0], sc.box[1]], [sc.box[2], sc.box[1]], [sc.box[2], sc.box[3]], [sc.box[0], sc.box[3]]] : sc.box) : sc.poly; const xs = poly.map((q) => q[0]), ys = poly.map((q) => q[1]); let k = 0; while (L.filter((q) => q.kind === "floor").length < (o.phones || []).length + (sc.n ?? 20) && k++ < 4000) { const p = [lerp(Math.min(...xs), Math.max(...xs), r()), lerp(Math.min(...ys), Math.max(...ys), r())]; if (inPoly(p, poly)) L.push({ kind: "floor", x: p[0], y: p[1], rot: (r() - 0.5) * 160 }); } }
      const W = o.windows;
      if (Array.isArray(W)) for (const b of W) L.push({ kind: "win", box: b });
      else if (W && W.quad) { const [tl, tr, br, bl] = W.quad, C = W.cols || 6, Rr = W.rows || 6, ww = W.w ?? 0.42, hh = W.h ?? 0.55, skip = new Set((W.skip || []).map((q) => q.join(","))), only = W.only ? new Set(W.only.map((q) => q.join(","))) : null;
        const at = (u, v) => { const a = [lerp(tl[0], tr[0], u), lerp(tl[1], tr[1], u)], b = [lerp(bl[0], br[0], u), lerp(bl[1], br[1], u)]; return [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; };
        for (let c = 0; c < C; c++) for (let q = 0; q < Rr; q++) { if (skip.has(c + "," + q) || (only && !only.has(c + "," + q))) continue; const u0 = (c + 0.5 - ww / 2) / C, u1 = (c + 0.5 + ww / 2) / C, v0 = (q + 0.5 - hh / 2) / Rr, v1 = (q + 0.5 + hh / 2) / Rr; L.push({ kind: "win", quad: [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)] }); } }
      for (const q of L) { if (q.box) q.quad = [[q.box[0], q.box[1]], [q.box[2], q.box[1]], [q.box[2], q.box[3]], [q.box[0], q.box[3]]]; if (q.quad) { q.x = (q.quad[0][0] + q.quad[2][0]) / 2; q.y = (q.quad[0][1] + q.quad[2][1]) / 2; q.h = Math.abs(q.quad[3][1] - q.quad[0][1]); q.w = Math.abs(q.quad[1][0] - q.quad[0][0]); }
        q.ph = r() * (o.period ?? 3.0); q.join = r() * (o.stagger ?? 0.5); q.pos = [r(), r()];
        if (o.wave && o.wave.from) q.join += Math.hypot(q.x - o.wave.from[0], q.y - o.wave.from[1]) / Math.max(1, o.wave.speed ?? 400);
        if (q.kind === "floor") q.sz = q.s ? q.s : (o.size ?? Math.max(4.5, 8.3 * (S ? scaleAt(S.plate, q.y, q.x) : 1))); }
      Object.defineProperty(o, "_ph", { value: L, enumerable: false, writable: true, configurable: true }); return L;
    };
    const ringLvl = (o, q, t) => { const t0 = (o.at ?? 0) + q.join; if (t < t0 || (o.until != null && t >= o.until)) return 0; const P = o.period ?? 3.0, u = ((t - t0 + q.ph * (o.sync ? 0 : 1)) % P + P) % P; if (o.cadence === "steady") return 0.75 + 0.25 * Math.sin(t * 18 + q.ph); return (u < 0.4 || (u >= 0.6 && u < 1.0)) ? 1 : u < 1.6 ? 0.25 * (1 - (u - 1.0) / 0.6) : 0; };
    OBJ.phone_ring = {
      make(g, o, id) {
        const S = o._stage, E = { id: sidE(id) + "pr" }, defs = el("defs", {}, g);
        E.pool = soft(defs, E.id + "pl", o.color || "#e6f6ff", "#9fe6ff", 0.8);
        E.win = soft(defs, E.id + "wn", "#f2fbff", o.color || "#bfe8ff", 0.95);
        E.G = el("g", {}, g); E.L = PH(o, S);
        for (const q of E.L) {
          if (q.kind === "floor") { q.pl = el("ellipse", { fill: E.pool, opacity: 0 }, E.G); q.g = el("g", {}, E.G); const w = q.sz * 0.5, h = q.sz;
            el("rect", { x: f2(-w / 2), y: f2(-h / 2), width: f2(w), height: f2(h), rx: f2(w * 0.18), fill: "#1b1d20", stroke: INKE, "stroke-width": f2(Math.max(0.4, q.sz * 0.06)) }, q.g);
            q.scr = el("rect", { x: f2(-w * 0.36), y: f2(-h * 0.4), width: f2(w * 0.72), height: f2(h * 0.78), rx: f2(w * 0.08), fill: "#20262b" }, q.g);
            q.arcs = el("path", { fill: "none", stroke: o.color || "#e6f6ff", "stroke-width": f2(Math.max(0.7, q.sz * 0.1)), "stroke-linecap": "round", opacity: 0 }, E.G); }
          else { q.halo = o.halo === false ? null : el("ellipse", { cx: f1(q.x), cy: f1(q.y), rx: f1(q.w * 1.6 + 4), ry: f1(q.h * 1.3 + 4), fill: E.pool, opacity: 0 }, E.G); q.glow = el("path", { d: polyD(q.quad), fill: E.win, opacity: 0 }, E.G); q.dot = el("ellipse", { fill: "#ffffff", opacity: 0 }, E.G); q.arcs = el("path", { fill: "none", stroke: "#eaf7ff", "stroke-width": f2(Math.max(0.8, q.w * 0.06)), "stroke-linecap": "round", opacity: 0 }, E.G); }
        }
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        for (const q of E.L) {
          const v = ringLvl(o, q, t);
          if (q.kind === "floor") {
            const jx = v > 0.9 ? Math.sin(t * 190 + q.ph * 9) * q.sz * 0.07 : 0;
            q.g.setAttribute("transform", `translate(${f1(q.x + jx)},${f1(q.y)}) scale(1,0.55) rotate(${f1(q.rot)})`);
            q.scr.setAttribute("fill", v > 0.05 ? "#eaf8ff" : "#20262b"); q.scr.setAttribute("opacity", v > 0.05 ? f2(0.55 + 0.45 * v) : 1);
            if (o.pool !== false) { q.pl.setAttribute("cx", f1(q.x)); q.pl.setAttribute("cy", f1(q.y)); q.pl.setAttribute("rx", f1(q.sz * 3.2)); q.pl.setAttribute("ry", f1(q.sz * 1.3)); q.pl.setAttribute("opacity", f2(0.7 * v)); }
            if (o.rings !== false && v > 0.5) { const u = ((t * 2.4 + q.ph) % 1); let d = ""; for (const k of [0, 1]) { const rr = q.sz * (1.0 + 1.5 * ((u + k * 0.5) % 1)); for (const sgn of [-1, 1]) { const a0 = sgn > 0 ? -0.75 : Math.PI - 0.75 + 1.5 - 1.5, c = [q.x, q.y - q.sz * 0.3]; const A = (sgn > 0 ? -0.7 : Math.PI + 0.7), B = (sgn > 0 ? 0.35 : Math.PI - 0.35); d += `M${f1(c[0] + Math.cos(A) * rr)},${f1(c[1] + Math.sin(A) * rr * 0.8)}A${f1(rr)},${f1(rr * 0.8)} 0 0,${sgn > 0 ? 1 : 0} ${f1(c[0] + Math.cos(B) * rr)},${f1(c[1] + Math.sin(B) * rr * 0.8)}`; void a0; } } q.arcs.setAttribute("d", d); q.arcs.setAttribute("opacity", f2(0.85 * v)); }
            else q.arcs.setAttribute("opacity", 0);
          } else {
            q.glow.setAttribute("opacity", f2(0.72 * v)); if (q.halo) q.halo.setAttribute("opacity", f2(0.5 * v));
            const dx = (q.pos[0] - 0.5) * q.w * 0.5, dy = q.h * (0.15 + q.pos[1] * 0.2);
            q.dot.setAttribute("cx", f1(q.x + dx)); q.dot.setAttribute("cy", f1(q.y + dy)); q.dot.setAttribute("rx", f1(Math.max(1, q.w * 0.12))); q.dot.setAttribute("ry", f1(Math.max(1.2, q.w * 0.18))); q.dot.setAttribute("opacity", f2(v));
            if (o.rings !== false && v > 0.5 && q.w > 10) { const u = ((t * 2.2 + q.ph) % 1), rr = q.w * (0.45 + 0.4 * u), c = [q.x, q.y]; q.arcs.setAttribute("d", `M${f1(c[0] + q.w * 0.55)},${f1(c[1] - rr * 0.6)}a${f1(rr)},${f1(rr)} 0 0,1 0,${f1(rr * 1.2)}M${f1(c[0] - q.w * 0.55)},${f1(c[1] - rr * 0.6)}a${f1(rr)},${f1(rr)} 0 0,0 0,${f1(rr * 1.2)}`); q.arcs.setAttribute("opacity", f2(0.8 * v * (1 - u))); }
            else q.arcs.setAttribute("opacity", 0);
          }
        }
      },
    };
    OBJ.phone_ring.times = (o) => ({ first: o.at ?? 0 });

    // ================================================================ beam_fall — a roof beam crashing down (onto an arm), later prised up
    // { from: [x, y], to: [x, y] (the beam as it LIES, px), w? (px thickness, 6 % of its length), at (it lands), drop? (px it falls, 320),
    //   tilt? (deg it turns while falling, 24), kind?: "timber" (default) | "iron", color?, dust? (true), debris? (n bits with it, 12),
    //   lift?: { at, dur? (0.9), end?: 1 (the `to` end rises; 0 = the `from` end), h? (px, 0.35 × w × 6) }, roll?: { at, dur? (0.7), dx?, dy? }
    //   (shoved off after the lift), shake? (px: the landing jolts the frame — fx.shake is the planner's), layer: "actors", z? }
    OBJ.beam_fall = {
      make(g, o, id) {
        const E = { id: sidE(id) + "bf" }, defs = el("defs", {}, g), r = RE("bf" + (o.seed ?? id));
        E.dust = soft(defs, E.id + "d", "#c9c0b2", "#a39d93", 0.85);
        E.sh = el("ellipse", { fill: "#000", opacity: 0 }, g);
        E.B = el("g", {}, g);
        const [a, b] = [o.from, o.to], L = Math.hypot(b[0] - a[0], b[1] - a[1]), w = o.w ?? Math.max(10, L * 0.06), iron = o.kind === "iron";
        E.L = L; E.w = w; E.ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        const col = o.color || (iron ? "#4a4f54" : "#6e4b2e"), dk = iron ? "#2e3236" : "#4a3019";
        // drawn along +x from 0 to L, centred on y 0
        const jag = (x0, s) => { let d = ""; for (let i = 0; i <= 4; i++) d += `L${f1(x0 + s * (i % 2 ? 6 + r() * 6 : r() * 3))},${f1(-w / 2 + (w * i) / 4)}`; return d; };
        el("path", { d: `M${f1(4)},${f1(-w / 2)}L${f1(L - 4)},${f1(-w / 2)}${jag(L - 4, 1)}L${f1(4)},${f1(w / 2)}${jag(4, -1).replace(/L/g, "L")}Z`, fill: col, stroke: INKE, "stroke-width": f2(Math.max(1.2, w * 0.1)), "stroke-linejoin": "round" }, E.B);
        el("path", { d: `M8,${f1(w * 0.18)}L${f1(L - 8)},${f1(w * 0.18)}`, stroke: dk, "stroke-width": f2(w * 0.32), opacity: 0.55 }, E.B);
        if (iron) { el("path", { d: `M6,${f1(-w * 0.22)}L${f1(L - 6)},${f1(-w * 0.22)}M6,${f1(w * 0.22)}L${f1(L - 6)},${f1(w * 0.22)}`, stroke: "#73797f", "stroke-width": f2(w * 0.08) }, E.B); for (let x = 20; x < L - 10; x += 34) el("circle", { cx: x, cy: 0, r: f2(w * 0.07), fill: "#2b2f33" }, E.B); }
        else { let d = ""; for (let i = 0; i < 5; i++) { const y = -w * 0.3 + (w * 0.6 * i) / 4, x0 = 10 + r() * L * 0.2, x1 = L * (0.55 + r() * 0.4); d += `M${f1(x0)},${f1(y)}C${f1(x0 + 40)},${f1(y + (r() - 0.5) * 3)} ${f1(x1 - 40)},${f1(y + (r() - 0.5) * 3)} ${f1(x1)},${f1(y)}`; } el("path", { d, fill: "none", stroke: dk, "stroke-width": f2(Math.max(0.6, w * 0.06)), opacity: 0.8 }, E.B); for (const u of [0.2, 0.62]) el("ellipse", { cx: f1(L * u), cy: f1((r() - 0.5) * w * 0.3), rx: f1(w * 0.35), ry: f1(w * 0.16), fill: "none", stroke: dk, "stroke-width": f2(w * 0.05) }, E.B); for (const u of [0.08, 0.93]) el("circle", { cx: f1(L * u), cy: f1(-w * 0.2), r: f2(w * 0.06), fill: "#2b2f33" }, E.B); }
        // debris bits + dust puffs at the landing
        E.bits = Array.from({ length: o.debris ?? 12 }, (_, i) => ({ u: r(), vx: (r() - 0.5) * 380, vy: -120 - r() * 260, sp: (r() - 0.5) * 1100, sz: w * (0.18 + r() * 0.35), slate: r() < 0.5, e: el("path", { d: "M-1,-0.6L1,-0.8L0.8,0.7L-0.9,0.5Z", fill: r() < 0.5 ? "#4d5258" : col, stroke: INKE, "stroke-width": 0.1, opacity: 0 }, g) }));
        E.puffs = Array.from({ length: 9 }, () => ({ u: r(), dx: (r() - 0.5), up: r(), e: el("circle", { fill: E.dust, opacity: 0 }, g) }));
        return E;
      },
      draw(E, o, t, on) {
        const [a, b] = [o.from, o.to], at = o.at ?? 0, drop = o.drop ?? 320, T = Math.sqrt((2 * drop) / 2200), u = t < at ? segE(t, at - T, at) : 1;
        E.B.setAttribute("opacity", on && t >= at - T ? 1 : 0); E.sh.setAttribute("opacity", 0);
        let x = a[0], y = a[1], ang = E.ang / D2R;
        if (t < at) { y -= drop * (1 - u * u); ang += (o.tilt ?? 24) * (1 - u); x -= (o.tilt ?? 24) * 0.6 * (1 - u); }
        else { const bt = t - at; if (bt < 0.32) y -= Math.abs(Math.sin((bt / 0.32) * Math.PI)) * E.w * 0.9 * (1 - bt / 0.32); }
        let piv = null, rot = 0, dxy = [0, 0];
        const Lf = o.lift; if (Lf && t >= Lf.at) { const lu = sm(segE(t, Lf.at, Lf.at + (Lf.dur ?? 0.9))), h = Lf.h ?? E.w * 2.2, end1 = (Lf.end ?? 1) === 1; rot = (end1 ? -1 : 1) * Math.atan2(h * lu, E.L) / D2R * (b[0] >= a[0] ? 1 : -1); piv = end1 ? 0 : E.L; }
        const Ro = o.roll; if (Ro && t >= Ro.at) { const ru = sm(segE(t, Ro.at, Ro.at + (Ro.dur ?? 0.7))); dxy = [(Ro.dx ?? E.w * 2.5) * ru, (Ro.dy ?? E.w * 0.6) * ru]; rot *= 1 - ru; }
        E.B.setAttribute("transform", `translate(${f1(x + dxy[0])},${f1(y + dxy[1])}) rotate(${f2(ang)}) ${piv != null ? `rotate(${f2(rot)},${f1(piv)},0)` : ""}`);
        o._z = o.z ?? Math.max(a[1], b[1]) + 3;
        // shadow on the floor while it falls
        if (on && t < at && t >= at - T) { const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2 + E.w * 0.6; E.sh.setAttribute("cx", f1(cx)); E.sh.setAttribute("cy", f1(cy)); E.sh.setAttribute("rx", f1(E.L * 0.5 * (0.6 + 0.4 * u))); E.sh.setAttribute("ry", f1(E.w * 0.6)); E.sh.setAttribute("opacity", f2(0.3 * u)); }
        const age = t - at;
        for (const q of E.bits) { if (!on || age < 0 || age > 2.2) { q.e.setAttribute("opacity", 0); continue; } const px = lerp(a[0], b[0], q.u), floor = lerp(a[1], b[1], q.u) + E.w * 0.6, tl = Math.min(age, 0.9), xx = px + q.vx * tl, yy = Math.min(floor + (q.u - 0.5) * 20, lerp(a[1], b[1], q.u) + q.vy * tl + 0.5 * 1300 * tl * tl); q.e.setAttribute("transform", `translate(${f1(xx)},${f1(yy)}) rotate(${f1(q.sp * tl)}) scale(${f2(q.sz)})`); q.e.setAttribute("opacity", 1); }
        for (const q of E.puffs) { if (!on || o.dust === false || age < 0 || age > 2.6) { q.e.setAttribute("opacity", 0); continue; } const v = age / 2.6, px = lerp(a[0], b[0], q.u) + q.dx * 60 * v, py = lerp(a[1], b[1], q.u) - (10 + 70 * q.up) * Math.sqrt(v); q.e.setAttribute("cx", f1(px)); q.e.setAttribute("cy", f1(py)); q.e.setAttribute("r", f1(E.w * (1.2 + 3.2 * Math.sqrt(v)))); q.e.setAttribute("opacity", f2(0.85 * (1 - v) * Math.min(1, age * 8))); }
      },
    };

    // ================================================================ dust_plume — the dust cloud standing over a ruin "like a flag"
    // { x, y (the base centre), w? (base width px, 300), h? (height px, 520), at? (it starts rising), rise? (s to full height, 4), lean? (px the
    //   top drifts with the wind, 220), flag? (px the top streams out sideways, 0.9 × lean), n? (puffs, 46), speed? (s a puff takes base → top, 10),
    //   color? ("#bdb6aa"), shade? ("#8e877c"), alpha? (0.8), base? (false; true: a lumpy cartoon base with an outline), seed? }
    OBJ.dust_plume = {
      make(g, o, id) {
        const E = { id: sidE(id) + "dp" }, defs = el("defs", {}, g), r = RE("dp" + (o.seed ?? id));
        E.fL = soft(defs, E.id + "l", o.color || "#bdb6aa", o.color || "#bdb6aa", 1); E.fD = soft(defs, E.id + "s", o.shade || "#8e877c", o.shade || "#8e877c", 1);
        E.G = el("g", { opacity: o.alpha ?? 0.8 }, g);
        E.P = Array.from({ length: o.n ?? 46 }, () => ({ ph: r(), off: r() - 0.5, sz: 0.7 + 0.6 * r(), dk: r() < 0.35, e: null }));
        E.P.forEach((p) => { p.e = el("circle", { fill: p.dk ? E.fD : E.fL, opacity: 0 }, E.G); });
        if (o.base) { E.bO = el("path", { fill: "none", stroke: "#5b564f", "stroke-width": 2.4, opacity: 0 }, g); E.bF = el("path", { fill: o.color || "#bdb6aa", opacity: 0 }, g); E.bH = el("path", { fill: "#d6d0c4", opacity: 0 }, g); E.bl = Array.from({ length: 9 }, () => ({ u: r(), s: 0.6 + 0.5 * r(), ph: r() * 6 })); }
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? o.alpha ?? 0.8 : 0);
        const x = o.x ?? 960, y = o.y ?? 700, w = o.w ?? 300, h = o.h ?? 520, tt = t - (o.at ?? 0), grow = clamp(tt / (o.rise ?? 4), 0, 1), lean = o.lean ?? 220, flag = o.flag ?? lean * 0.9, sp = o.speed ?? 10;
        const C = (u) => [x + lean * Math.pow(u, 1.7) + flag * Math.pow(Math.max(0, u - 0.62) / 0.38, 1.4), y - h * u];
        for (const p of E.P) {
          if (!on || tt < 0) { p.e.setAttribute("opacity", 0); continue; }
          const u = ((tt / sp + p.ph) % 1 + 1) % 1, top = Math.max(0.08, grow);
          if (u > top) { p.e.setAttribute("opacity", 0); continue; }
          const c = C(u), wid = w * (0.5 + 0.8 * u) * (u > 0.62 ? 1 + 1.6 * (u - 0.62) : 1), rr = w * 0.32 * p.sz * (0.7 + 1.1 * u);
          const px = c[0] + p.off * wid + Math.sin(t * 0.4 + p.ph * 9) * 8, py = c[1] + (u > 0.62 ? p.off * 40 : 0);
          p.e.setAttribute("cx", f1(px)); p.e.setAttribute("cy", f1(py)); p.e.setAttribute("r", f1(rr));
          p.e.setAttribute("opacity", f2(Math.min(1, u / 0.08) * (1 - Math.pow(u / top, 3) * 0.75) * (u > 0.8 ? 1 - (u - 0.8) / 0.2 * 0.7 : 1)));
        }
        if (E.bO) {
          if (!on || tt < 0) { for (const e of [E.bO, E.bF, E.bH]) e.setAttribute("opacity", 0); return; }
          let d = "", dh = ""; const k = Math.min(1, tt / 1.2);
          for (const b of E.bl) { const bx = x + (b.u - 0.5) * w * 1.1, br = w * 0.17 * b.s * k * (1 + 0.05 * Math.sin(t * 0.8 + b.ph)), by = y - br * 0.6; d += circ(bx, by, br); dh += circ(bx - br * 0.2, by - br * 0.35, br * 0.55); }
          E.bO.setAttribute("d", d); E.bF.setAttribute("d", d); E.bH.setAttribute("d", dh);
          E.bO.setAttribute("opacity", 0.8); E.bF.setAttribute("opacity", 1); E.bH.setAttribute("opacity", 0.55);
        }
      },
    };

    // ================================================================ mouth_blast — fire out of a tunnel mouth ("the tunnel breathes in, and then fire comes out")
    // { mouths: [{ x, y (the opening's floor centre), w, h (the opening), dir?: [dx, dy] (the way out, screen; default [0, 1] = at the camera),
    //   reach? (px the fireball throws out, 1.6 × w), up? (px the smoke climbs, 520), s? }], at (the bang), breathe? (s before at: the dark
    //   draw-in, 0.7), dur? (s of fireball, 2.4), burn? (true: flames keep licking out of the opening), smoke? (true), glow? ("#ffb050"), seed?,
    //   front? (true: drawn in the front layer, over a plate_fade to the burning twin; false = the object layer), puff? (46: the biggest fireball
    //   puff's radius in units at the mouth's s — a wide mouth seen close throws more, not fatter, balls) }
    OBJ.mouth_blast = {
      make(g, o, id) {
        if (o.front !== false && o._stage && o._stage.front && g.parentNode !== o._stage.front) o._stage.front.appendChild(g); // over plate_fade twins (the painted fire) and the occluders
        const E = { id: sidE(id) + "mb", M: [] }, defs = el("defs", {}, g);
        E.gl = soft(defs, E.id + "g", "#ffe7a0", o.glow || "#ffb050", 0.9); E.dk = soft(defs, E.id + "k", "#000000", "#000000", 0.85); E.sk = soft(defs, E.id + "s", "#2b2624", "#2b2624", 0.95);
        (o.mouths || []).forEach((m, k) => {
          const r = RE("mb" + (o.seed ?? id) + k), M = { m, G: el("g", {}, g) };
          M.glow = el("ellipse", { fill: E.gl, opacity: 0 }, M.G); M.dark = el("ellipse", { fill: E.dk, opacity: 0 }, M.G);
          M.specks = el("path", { fill: "none", stroke: "#3a3a30", "stroke-width": 1.4, "stroke-linecap": "round", opacity: 0 }, M.G);
          M.smoke = Array.from({ length: 16 }, () => ({ ph: r(), off: r() - 0.5, sz: 0.7 + 0.6 * r(), e: el("circle", { fill: E.sk, opacity: 0 }, M.G) }));
          M.puffs = Array.from({ length: 34 }, () => ({ a: (r() - 0.5) * 1.4, v: 0.45 + 0.6 * r(), d: r() * 0.4, sz: 0.55 + 0.7 * r(), rise: r(), hi: r() })).sort((p, q) => p.d - q.d);
          M.pe = M.puffs.map(() => ({ b: el("circle", { stroke: "#6e1b0b", opacity: 0 }, M.G), c: el("circle", { opacity: 0 }, M.G) }));
          M.flick = el("path", { fill: "#ff9a2a", stroke: "#7a1d0a", "stroke-width": 1.2, opacity: 0 }, M.G); M.flickC = el("path", { fill: "#ffd34d", opacity: 0 }, M.G);
          M.tongues = Array.from({ length: 6 }, (_, i) => ({ u: (i + 0.5) / 6 + (r() - 0.5) * 0.08, ph: r() * 6, L: 0.6 + 0.6 * r() }));
          M.sp = Array.from({ length: 10 }, () => ({ u: r(), a: r() * 6.283, d: 0.6 + r() * 0.6 }));
          E.M.push(M);
        });
        return E;
      },
      draw(E, o, t, on) {
        const at = o.at ?? 1, br = o.breathe ?? 0.7, dur = o.dur ?? 2.4;
        for (const M of E.M) {
          const m = M.m, w = m.w ?? 120, h = m.h ?? 90, s = m.s ?? w / 120, cx = m.x, cy = m.y - h * 0.45, dir = m.dir || [0, 1], dl = Math.hypot(dir[0], dir[1]) || 1, dv = [dir[0] / dl, dir[1] / dl], reach = m.reach ?? w * 1.6;
          M.G.setAttribute("opacity", on ? 1 : 0); if (!on) continue;
          // the breath in: the opening darkens, specks streak in
          const bu = segE(t, at - br, at), dk = t < at ? bu : Math.max(0, 1 - (t - at) * 8);
          M.dark.setAttribute("cx", f1(cx)); M.dark.setAttribute("cy", f1(cy)); M.dark.setAttribute("rx", f1(w * 0.5)); M.dark.setAttribute("ry", f1(h * 0.5)); M.dark.setAttribute("opacity", f2(0.55 * dk));
          if (t >= at - br && t < at) { let d = ""; const r = RE("spk" + m.x); for (let i = 0; i < 14; i++) { const a = r() * 6.283, d0 = w * (0.9 + r() * 1.6) * (1 - bu * (0.6 + 0.4 * r())), px = cx + Math.cos(a) * d0, py = cy + Math.sin(a) * d0 * 0.6, L = 6 * s + 10 * s * bu; d += `M${f1(px)},${f1(py)}l${f1(-Math.cos(a) * L)},${f1(-Math.sin(a) * L * 0.6)}`; } M.specks.setAttribute("d", d); M.specks.setAttribute("opacity", f2(0.7 * bu)); } else M.specks.setAttribute("opacity", 0);
          // the glow on everything round it
          const age = t - at, flash = age >= 0 ? Math.exp(-age * 1.6) : 0, burnK = o.burn === false ? 0 : age > 0 ? clamp(age / 1.5, 0, 1) : 0;
          M.glow.setAttribute("cx", f1(cx + dv[0] * reach * 0.3)); M.glow.setAttribute("cy", f1(cy + dv[1] * reach * 0.25)); M.glow.setAttribute("rx", f1(w * (2 + 2.5 * flash))); M.glow.setAttribute("ry", f1(h * (1.5 + 1.8 * flash))); M.glow.setAttribute("opacity", f2(age >= 0 ? Math.min(1, 0.9 * flash + 0.35 * burnK * (0.85 + 0.15 * Math.sin(t * 13))) : 0));
          // the fireball: lobed puffs thrown out of the opening along dir — each its own cartoon ball (dark-red outline), white-hot → yellow →
          // orange → red as it ages, then a dark smoke ball rising (older puffs behind)
          const FC = (u) => (u < 0.12 ? "#fff3c4" : u < 0.3 ? "#ffd34d" : u < 0.5 ? "#ffa22e" : u < 0.68 ? "#f06a22" : u < 0.8 ? "#b8401c" : "#3a302c");
          M.puffs.forEach((p, i) => {
            const pe = M.pe[i], lt = age - p.d, life = dur * (0.65 + 0.5 * p.v);
            if (age < 0 || lt < 0 || lt > life) { pe.b.setAttribute("opacity", 0); pe.c.setAttribute("opacity", 0); return; }
            const u = lt / life, ex = 1 - Math.pow(1 - Math.min(1, lt / (life * 0.5)), 2.2), ca = Math.cos(p.a), sa = Math.sin(p.a);
            const ox = (dv[0] * ca - dv[1] * sa) * reach * p.v * ex, oy = (dv[1] * ca + dv[0] * sa) * reach * p.v * ex * 0.7 - u * u * 160 * s * (0.5 + p.rise);
            const Rr = Math.min(w * (0.11 + 0.2 * ex), (o.puff ?? 46) * s * (0.6 + ex)) * p.sz * (u > 0.8 ? 1 + (u - 0.8) * 2 : 1), x = cx + ox, y = cy + oy, smk = u >= 0.8;
            pe.b.setAttribute("cx", f1(x)); pe.b.setAttribute("cy", f1(y)); pe.b.setAttribute("r", f1(Rr)); pe.b.setAttribute("fill", FC(u)); pe.b.setAttribute("stroke", smk ? "#1d1816" : "#6e1b0b"); pe.b.setAttribute("stroke-width", f2(Math.max(1, 2.2 * s)));
            pe.b.setAttribute("opacity", f2(smk ? 0.9 * (1 - (u - 0.8) / 0.2) : 1));
            if (!smk && u < 0.6) { pe.c.setAttribute("cx", f1(x - Rr * 0.18)); pe.c.setAttribute("cy", f1(y - Rr * 0.2)); pe.c.setAttribute("r", f1(Rr * 0.5)); pe.c.setAttribute("fill", u < 0.3 ? "#ffffff" : "#ffe48a"); pe.c.setAttribute("opacity", f2(0.75 * (1 - u / 0.6))); } else pe.c.setAttribute("opacity", 0);
          });
          // flames still licking out of the opening (the top of the arch) + black smoke climbing
          if (burnK > 0) { let d = "", dc = ""; for (const q of M.tongues) { const du = q.u - 0.5, bx = cx + du * w * 0.86, by = m.y - h * (1 - 1.5 * du * du) + h * 0.08, Lq = h * 0.42 * q.L * burnK * (0.8 + 0.25 * Math.sin(t * 9 + q.ph)), sw = w * 0.085; const tip = [bx + du * Lq * 0.9 + dv[0] * Lq * 0.4 + Math.sin(t * 7 + q.ph) * 5 * s, by - Lq * 0.85]; d += `M${f1(bx - sw)},${f1(by)}C${f1(bx - sw * 1.8)},${f1(by - Lq * 0.45)} ${f1(tip[0] - sw * 0.6)},${f1(tip[1] + Lq * 0.3)} ${f1(tip[0])},${f1(tip[1])}C${f1(tip[0] + sw * 0.5)},${f1(tip[1] + Lq * 0.4)} ${f1(bx + sw * 1.8)},${f1(by - Lq * 0.4)} ${f1(bx + sw)},${f1(by)}Z`; dc += `M${f1(bx - sw * 0.5)},${f1(by)}Q${f1(bx)},${f1(by - Lq * 0.4)} ${f1((bx + tip[0]) / 2)},${f1((by + tip[1]) / 2 + Lq * 0.2)}Q${f1(bx + sw * 0.4)},${f1(by - Lq * 0.2)} ${f1(bx + sw * 0.5)},${f1(by)}Z`; } M.flick.setAttribute("d", d); M.flickC.setAttribute("d", dc); M.flick.setAttribute("opacity", 1); M.flickC.setAttribute("opacity", 1); }
          else { M.flick.setAttribute("opacity", 0); M.flickC.setAttribute("opacity", 0); }
          for (const p of M.smoke) { if (o.smoke === false || age < 0.3) { p.e.setAttribute("opacity", 0); continue; } const sp = 4.5, u = (((age - 0.3) / sp + p.ph) % 1), grow = clamp((age - 0.3) / 2.5, 0, 1); if (u > Math.max(0.1, grow)) { p.e.setAttribute("opacity", 0); continue; } const up = m.up ?? 520 * s, px = cx + dv[0] * reach * 0.25 + p.off * w * (0.6 + 1.6 * u) + u * u * 90 * s, py = cy - h * 0.4 - up * u; p.e.setAttribute("cx", f1(px)); p.e.setAttribute("cy", f1(py)); p.e.setAttribute("r", f1(w * 0.3 * p.sz * (0.7 + 1.6 * u))); p.e.setAttribute("opacity", f2(Math.min(1, u * 8) * (1 - u * 0.6))); }
        }
      },
    };
    OBJ.mouth_blast.times = (o) => ({ breathe: (o.at ?? 1) - (o.breathe ?? 0.7), bang: o.at ?? 1 });

    // ================================================================ live_line — a live power line snapping loose and dropping into water
    // { from: [x, y] (the end that tears off the frame), to: [x, y] (the end still fixed), at (the snap), drop: [x, y] (the loose end lands),
    //   dur? (0.85 s fall), sag? (px, 0.08 × span), w? (4), color? ("#1c1f22"), sparks? (true), arc?: true (crackling at the live end once
    //   it lies in the water) , until? }
    OBJ.live_line = {
      make(g, o, id) {
        const E = { id: sidE(id) + "ll" }, defs = el("defs", {}, g);
        E.bl = blurF(defs, E.id + "b", 3); E.gl = soft(defs, E.id + "g", "#ffffff", "#7fd3ff", 0.95);
        E.lg = el("path", { fill: "none", stroke: "#7fd3ff", "stroke-width": (o.w ?? 4) * 3, "stroke-linecap": "round", opacity: 0, filter: E.bl }, g);
        E.ink = el("path", { fill: "none", stroke: INKE, "stroke-width": (o.w ?? 4) + 1.6, "stroke-linecap": "round" }, g);
        E.p = el("path", { fill: "none", stroke: o.color || "#1c1f22", "stroke-width": o.w ?? 4, "stroke-linecap": "round" }, g);
        E.halo = el("circle", { fill: E.gl, opacity: 0 }, g);
        E.sp = el("path", { fill: "none", stroke: "#fff3c4", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, g);
        E.arc = el("path", { fill: "none", stroke: "#e8f8ff", "stroke-width": 2, opacity: 0 }, g); E.arcG = el("path", { fill: "none", stroke: "#7fd3ff", "stroke-width": 6, opacity: 0, filter: E.bl }, g);
        return E;
      },
      draw(E, o, t, on) {
        for (const e of [E.ink, E.p]) e.setAttribute("opacity", on ? 1 : 0);
        if (!on) { for (const e of [E.halo, E.sp, E.arc, E.arcG, E.lg]) e.setAttribute("opacity", 0); return; }
        const A = o.to, F0 = o.from, D = o.drop || [F0[0], F0[1] + 300], at = o.at ?? 1, dur = o.dur ?? 0.85, span = Math.hypot(F0[0] - A[0], F0[1] - A[1]);
        let end = F0, sag = o.sag ?? span * 0.08, wig = 0;
        if (t >= at) { const u = segE(t, at, at + dur), e = u * u; const mid = [lerp(F0[0], D[0], 0.5) + (D[0] - A[0]) * 0.25, Math.min(F0[1], D[1]) - 20]; end = [(1 - e) * (1 - e) * F0[0] + 2 * (1 - e) * e * mid[0] + e * e * D[0], (1 - e) * (1 - e) * F0[1] + 2 * (1 - e) * e * mid[1] + e * e * D[1]]; wig = Math.sin((t - at) * 26) * 40 * Math.exp(-(t - at) * 3); sag = lerp(sag, Math.hypot(D[0] - A[0], D[1] - A[1]) * 0.18, u); }
        const m = [(A[0] + end[0]) / 2 + wig * 0.4, (A[1] + end[1]) / 2 + sag + wig];
        const d = `M${f1(A[0])},${f1(A[1])}Q${f1(m[0])},${f1(m[1])} ${f1(end[0])},${f1(end[1])}`; E.ink.setAttribute("d", d); E.p.setAttribute("d", d); E.lg.setAttribute("d", d); E.lg.setAttribute("opacity", t >= at && (o.until == null || t < o.until) ? f2(0.45 + 0.35 * Math.abs(Math.sin(t * 23))) : 0);
        // sparks: the snap at the frame, a trail while it falls, the landing + spitting in the water
        const age = t - at; let sd = "";
        if (o.sparks !== false && age >= 0) { sd += sparkD(F0[0], F0[1], age, 0.6, 18, 1, "lls", null, null); if (age < dur) sd += sparkD(end[0], end[1], ((age * 20) % 1) * 0.12, 0.3, 4, 0.7, "llt" + Math.floor(age * 20), null, null); const la = age - dur; if (la >= 0) { sd += sparkD(D[0], D[1], la, 0.7, 22, 1.2, "lll", -Math.PI / 2, 2.4); const k = Math.floor(la * 7); sd += sparkD(D[0], D[1], la - k / 7, 0.3, 6, 0.8, "llr" + k, -Math.PI / 2, 2.6); } }
        E.sp.setAttribute("d", sd); E.sp.setAttribute("opacity", sd ? 1 : 0);
        const live = age >= 0 && (o.until == null || t < o.until), fl = live ? 0.6 + 0.4 * Math.abs(Math.sin(t * 37) * Math.sin(t * 11)) : 0;
        E.halo.setAttribute("cx", f1(end[0])); E.halo.setAttribute("cy", f1(end[1])); E.halo.setAttribute("r", f1(28 * (age < 0.1 ? 2.5 : 1))); E.halo.setAttribute("opacity", f2(live ? fl : 0));
        if (o.arc !== false && live) { const r = RE("arc" + Math.floor(t * 24)); let a = `M${f1(end[0])},${f1(end[1])}`; let x = end[0], y = end[1]; for (let i = 0; i < 6; i++) { x += (r() - 0.5) * 36; y += (r() - 0.3) * 14; a += `L${f1(x)},${f1(y)}`; } x = end[0]; y = end[1]; a += `M${f1(x)},${f1(y)}`; for (let i = 0; i < 5; i++) { x += (r() - 0.5) * 30; y -= r() * 16; a += `L${f1(x)},${f1(y)}`; } E.arc.setAttribute("d", a); E.arcG.setAttribute("d", a); E.arc.setAttribute("opacity", f2(fl)); E.arcG.setAttribute("opacity", f2(0.8 * fl)); }
        else { E.arc.setAttribute("opacity", 0); E.arcG.setAttribute("opacity", 0); }
      },
    };
    OBJ.live_line.times = (o) => ({ snap: o.at ?? 1, lands: (o.at ?? 1) + (o.dur ?? 0.85) });

    // ================================================================ water_surge — white light running across flooded ground from a point
    // { id, from: [x, y], area: poly (the water; nothing outside it), at, speed? (px/s, 1100), dur? (s live, 2.6), veins? (14), flatten? (0.45:
    //   veins squashed onto the ground plane), color? ("#eef9ff"), glow? ("#7fd3ff"), sheet? (0.45: the water's glow), seed? }
    //   Crowd kill wave `{ shock: "<surge id>", style? ("fold"), fall? (0.7), jitter? (0.06), frac? }` — each dead one standing IN the area
    //   stops and folds into the water as the light front reaches its feet (the ones on dry ground keep going). `dead_sea { shock }` too.
    //   Actors: `kill?: [actor keys]` on the surge → a `down` (fold) step when the front reaches each one's feet (if in the area).
    const surgeOf = (S, id) => { const ob = S && S.objs.find((q) => q.o.type === "water_surge" && q.o.id === id); return ob ? ob.o : null; };
    const surgeT = (o, p) => (inPoly(p, o.area || [[0, 0], [1920, 0], [1920, 1080], [0, 1080]]) ? (o.at ?? 0) + Math.hypot(p[0] - o.from[0], (p[1] - o.from[1]) / (o.flatten ?? 0.45)) / (o.speed ?? 1100) : null);
    OBJ.water_surge = {
      make(g, o, id) {
        const E = { id: sidE(id) + "ws" }, defs = el("defs", {}, g), r = RE("ws" + (o.seed ?? id)), cp = el("clipPath", { id: E.id + "c" }, defs);
        el("path", { d: polyD(o.area || [[0, 0], [1920, 0], [1920, 1080], [0, 1080]]) }, cp);
        E.bl = blurF(defs, E.id + "b", 5);
        E.rg = el("radialGradient", { id: E.id + "r", gradientUnits: "userSpaceOnUse", cx: o.from[0], cy: o.from[1], r: 10 }, defs);
        el("stop", { offset: 0, "stop-color": "#ffffff", "stop-opacity": 0.95 }, E.rg); el("stop", { offset: 0.7, "stop-color": o.glow || "#7fd3ff", "stop-opacity": 0.55 }, E.rg); el("stop", { offset: 1, "stop-color": o.glow || "#7fd3ff", "stop-opacity": 0 }, E.rg);
        E.G = el("g", { "clip-path": `url(#${E.id}c)` }, g);
        E.sheet = el("path", { d: polyD(o.area || [[0, 0], [1920, 0], [1920, 1080], [0, 1080]]), fill: `url(#${E.id}r)`, opacity: 0 }, E.G);
        // the veins: forked jagged lines out of `from` (points with their distance along)
        const fl = o.flatten ?? 0.45, V = [];
        const grow = (x, y, a, len, d0, depth) => { const pts = [[x, y, d0]]; let cx = x, cy = y, d = d0; const n = Math.max(3, Math.round(len / 34)); for (let i = 0; i < n; i++) { a += (r() - 0.5) * 0.9; const st = len / n; cx += Math.cos(a) * st; cy += Math.sin(a) * st * fl; d += st; pts.push([cx, cy, d]); if (depth < 2 && r() < 0.28) grow(cx, cy, a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), len * (0.35 + r() * 0.3), d, depth + 1); } V.push({ pts, w: depth === 0 ? 2.6 : depth === 1 ? 1.7 : 1.1 }); };
        const nv = o.veins ?? 14; for (let i = 0; i < nv; i++) grow(o.from[0], o.from[1], (i / nv) * 6.283 + (r() - 0.5) * 0.4, 700 + r() * 900, 0, 0);
        E.V = V;
        E.vg = el("path", { fill: "none", stroke: o.glow || "#7fd3ff", "stroke-width": 9, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0, filter: E.bl }, E.G);
        E.v = V.map((q) => el("path", { fill: "none", stroke: o.color || "#eef9ff", "stroke-width": q.w, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, E.G));
        E.cr = el("path", { fill: "none", stroke: "#f2fbff", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, g); // crackles on the bodies
        return E;
      },
      draw(E, o, t, on, S) {
        const at = o.at ?? 0, age = t - at, dur = o.dur ?? 2.6, live = on && age >= 0 && age < dur + 0.5, front = Math.max(0, age) * (o.speed ?? 1100), fade = age > dur ? 1 - (age - dur) / 0.5 : 1;
        E.G.setAttribute("opacity", live ? 1 : 0); if (!live) { E.cr.setAttribute("opacity", 0); return; }
        const fl = (0.55 + 0.45 * Math.abs(Math.sin(t * 31) * Math.sin(t * 7.3 + 1))) * fade;
        E.rg.setAttribute("r", f1(Math.max(10, front * 1.05))); E.sheet.setAttribute("opacity", f2((o.sheet ?? 0.45) * fl));
        let all = "";
        E.V.forEach((q, i) => { let d = ""; for (let j = 0; j < q.pts.length; j++) { const p = q.pts[j]; if (p[2] > front) { if (j > 0) { const a = q.pts[j - 1], u = (front - a[2]) / (p[2] - a[2]); d += `L${f1(lerp(a[0], p[0], u))},${f1(lerp(a[1], p[1], u))}`; } break; } d += (j ? "L" : "M") + f1(p[0]) + "," + f1(p[1]); } E.v[i].setAttribute("d", d); E.v[i].setAttribute("opacity", f2(fl)); all += d; });
        E.vg.setAttribute("d", all); E.vg.setAttribute("opacity", f2(0.85 * fl));
        // crackles on every body the front has reached (crowd members with kill.shock = this surge), 0.35 s each
        let cd = "";
        if (S) for (const c of S.crowds) { const ws = (Array.isArray(c.C.kill) ? c.C.kill : c.C.kill ? [c.C.kill] : []).filter((W) => W.shock === o.id); if (!ws.length || !c.C._kills) continue; c.C._kills.forEach((K, i) => { if (!K || !K._sh || t < K.t - 0.05 || t > K.t + 0.35) return; const p = crowdState(c.C, c.m[i], K.t), r = RE("cr" + i + Math.floor(t * 20)); let x = p.x, y = p.y; cd += `M${f1(x)},${f1(y)}`; for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 16; y -= 8 + r() * 14; cd += `L${f1(x)},${f1(y)}`; } }); }
        E.cr.setAttribute("d", cd); E.cr.setAttribute("opacity", cd ? f2(fl) : 0);
      },
    };
    OBJ.water_surge.times = (o) => ({ start: o.at ?? 0, across: (o.at ?? 0) + 1920 / (o.speed ?? 1100) });
    Object.defineProperty(OBJ, "__sp01Ekills", { enumerable: false, value: (C, members, W, out) => {
      const S = CUR, o = surgeOf(S, W.shock); if (!o) return;
      members.forEach((m, i) => {
        if (out[i] != null || ((m.ph * 613.7) % 1) >= (W.frac ?? 1)) return;
        const p0 = crowdState(C, m, o.at ?? 0); let tk = surgeT(o, [p0.x, p0.y]); if (tk == null) return;
        const p1 = crowdState(C, m, tk), t2 = surgeT(o, [p1.x, p1.y]); if (t2 == null) return; tk = t2 + ((m.ph * 131.7) % 1) * (W.jitter ?? 0.06);
        out[i] = { t: tk, style: W.style || "fold", fx: false, dur: W.fall ?? 0.7, _sh: true };
      });
    } });

    // ================================================================ dead_sea — the far rows of a wading horde (tiny dead, ankle-deep, shocked)
    // { quad: [farL, farR, nearR, nearL], rows? (14), per? (40 at the near edge), size?: [far px, near px] (default the plate scale), toward?:
    //   [x, y] (they shamble toward it), speed? (px/s at the near edge, 14), at?, shock?: "<water_surge id>", water? (true: rings at the feet),
    //   holes?: [[x, y, r]], seed? } — each = a grey-green head + a short dark body + two arms forward; shocked: a white flash, then it folds
    //   into the water and lies there as a low dark lump with a ring.
    OBJ.dead_sea = {
      make(g, o, id) {
        const S = o._stage, E = { G: el("g", {}, g), P: [] }, [fL, fR, nR, nL] = o.quad, rows = o.rows ?? 14, per = o.per ?? 40, r = RE("ds" + (o.seed ?? id));
        const sz0 = o.size ? o.size[0] : 100 * scaleAt(S.plate, (fL[1] + fR[1]) / 2, (fL[0] + fR[0]) / 2), sz1 = o.size ? o.size[1] : 100 * scaleAt(S.plate, (nL[1] + nR[1]) / 2, (nL[0] + nR[0]) / 2);
        for (let q = 0; q < rows; q++) {
          const v = rows > 1 ? q / (rows - 1) : 1, vv = Math.pow(v, 1.4), L = [lerp(fL[0], nL[0], vv), lerp(fL[1], nL[1], vv)], R = [lerp(fR[0], nR[0], vv), lerp(fR[1], nR[1], vv)], sz = lerp(sz0, sz1, vv);
          const n = Math.max(3, Math.round(per * (Math.hypot(R[0] - L[0], R[1] - L[1]) / Math.max(1, Math.hypot(nR[0] - nL[0], nR[1] - nL[1]))) * (sz1 / Math.max(1, sz)) * 0.9));
          for (let i = 0; i < n; i++) { const u = (i + 0.5 + (r() - 0.5) * 0.8) / n, x = lerp(L[0], R[0], u), y = lerp(L[1], R[1], u) + (r() - 0.5) * sz * 0.15; if ((o.holes || []).some(([hx, hy, hr]) => Math.hypot(x - hx, (y - hy) * 2) < hr)) continue; E.P.push({ x, y, sz, ph: r() * 6.283, w: r(), k: E.P.length }); }
        }
        E.P.sort((a, b) => a.y - b.y);
        E.ring = el("path", { fill: "none", stroke: "#cfe4ea", "stroke-width": 0.8, opacity: 0.55 }, E.G);
        E.body = el("path", { fill: "none", stroke: INKE, "stroke-linecap": "round" }, E.G);
        E.heads = el("path", { fill: "#9fb08f", stroke: INKE }, E.G);
        E.lump = el("path", { fill: "none", stroke: INKE, "stroke-linecap": "round" }, E.G);
        E.flash = el("path", { fill: "none", stroke: "#f2fbff", "stroke-width": 1.2, opacity: 0 }, E.G);
        return E;
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const so = o.shock ? surgeOf(S, o.shock) : null, tw = o.toward, sp = o.speed ?? 14, tt = Math.max(0, t - (o.at ?? 0));
        let b = "", h = "", lp = "", rg = "", fl = "", mx = 0;
        for (const P of E.P) {
          const s = P.sz, k = s / 100;
          let x = P.x, y = P.y; if (tw) { const dx = tw[0] - x, dy = tw[1] - y, L = Math.hypot(dx, dy) || 1, d = Math.min(L * 0.9, sp * (s / ((o.size && o.size[1]) || s)) * tt * (0.7 + 0.6 * P.w)); x += (dx / L) * d; y += (dy / L) * d * 0.5; }
          let tk = null; if (so) { if (P._tk === undefined) P._tk = surgeT(so, [P.x, P.y]); tk = P._tk != null ? P._tk + P.w * 0.05 : null; if (tk != null && tw) { const dx = tw[0] - P.x, dy = tw[1] - P.y, L = Math.hypot(dx, dy) || 1, d = Math.min(L * 0.9, sp * (s / ((o.size && o.size[1]) || s)) * Math.max(0, tk - (o.at ?? 0)) * (0.7 + 0.6 * P.w)); if (t >= tk) { x = P.x + (dx / L) * d; y = P.y + (dy / L) * d * 0.5; } } }
          const dead = tk != null && t >= tk, fu = dead ? sm(segE(t, tk + 0.12, tk + 0.8)) : 0;
          if (o.water !== false) rg += `M${f1(x - s * 0.13)},${f1(y)}a${f1(s * 0.13)},${f1(s * 0.035)} 0 1,0 ${f1(s * 0.26)},0a${f1(s * 0.13)},${f1(s * 0.035)} 0 1,0 ${f1(-s * 0.26)},0`;
          if (fu >= 1) { const d0 = tw ? Math.sign(tw[0] - x) || 1 : 1; lp += `M${f1(x - d0 * s * 0.2)},${f1(y)}q${f1(d0 * s * 0.12)},${f1(-s * 0.09)} ${f1(d0 * s * 0.3)},${f1(-s * 0.02)}`; h += circ(x + d0 * s * 0.16, y - s * 0.04, s * 0.075); continue; }
          const sway = dead ? 0 : Math.sin(t * 2.4 + P.ph) * s * 0.025, bob = dead ? 0 : Math.abs(Math.sin(t * 2.4 + P.ph)) * s * 0.02;
          const lean = fu * 1.35, dirx = tw ? Math.sign(tw[0] - x) || 1 : 1, hd = s * 0.62 * (1 - fu * 0.55);
          const top = [x + sway + Math.sin(lean) * hd * dirx * 0.6, y - bob - Math.cos(lean) * hd + fu * s * 0.12], hr = s * 0.1;
          b += `M${f1(x)},${f1(y - s * 0.02)}L${f1(top[0])},${f1(top[1] + hr)}`;
          const ar = [top[0] + dirx * s * 0.2, top[1] + hr * 2.6 + fu * s * 0.1]; b += `M${f1(top[0])},${f1(top[1] + hr * 2.2)}L${f1(ar[0])},${f1(ar[1])}M${f1(top[0])},${f1(top[1] + hr * 2.6)}L${f1(ar[0] - dirx * s * 0.02)},${f1(ar[1] + s * 0.04)}`;
          h += circ(top[0], top[1], hr);
          if (dead && t < tk + 0.14) fl += circ(top[0], top[1], hr * 1.35);
          mx = Math.max(mx, s);
        }
        const sw = Math.max(0.8, mx * 0.02);
        E.body.setAttribute("d", b); E.body.setAttribute("stroke-width", f2(sw * 1.5)); E.heads.setAttribute("d", h); E.heads.setAttribute("stroke-width", f2(sw * 0.7)); E.lump.setAttribute("d", lp); E.lump.setAttribute("stroke-width", f2(sw * 1.5)); E.ring.setAttribute("d", rg); E.flash.setAttribute("d", fl); E.flash.setAttribute("opacity", fl ? 0.8 : 0);
      },
    };

    // ================================================================ charge_cable — Nine's heavy charging cable from the port under his ribs
    // { actor, to: [x, y] | { obj, pt } | { actor, hand } (the clamp / the other end), port?: "rib" (default: under his ribs, left side) |
    //   "hand0" | [ux, uy] (rig units), pair? (true: two cables), sag? (px), w? (px; default 2.4 units at his scale), color? ("#1b1d20"),
    //   clamp? (true: a big copper clamp at `to`), flow?: true | [[t0, t1]] (pale-blue pulses run along it INTO him while it charges), surge?:
    //   t | { at, dur? (0.35) } (a white-hot flash races from `to` up the cable into his chest: sparks at both ends, the cable glows orange and
    //   smokes after), unplug?: t (the plug pops out: the free end drops to the floor where he stood then; unplugDx? px) }
    const portPt = (J, o) => { if (Array.isArray(o.port)) return o.port; if (o.port === "hand0") return J.hand[0]; const c = lerpP2(J.neck, J.hip, 0.7), side = J.view === "front" ? Math.sign(J.hand[0][0] - J.neck[0]) * 3.2 : J.view === "back" ? 0 : 1.6; return [c[0] + side, c[1]]; };
    const lerpP2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    OBJ.charge_cable = {
      make(g, o, id) {
        const E = { id: sidE(id) + "cc" }, defs = el("defs", {}, g);
        E.bl = blurF(defs, E.id + "b", 3); E.gl = soft(defs, E.id + "g", "#ffffff", "#9fe6ff", 0.9);
        const n = o.pair === false ? 1 : 2;
        E.C = Array.from({ length: n }, () => ({ ink: el("path", { fill: "none", stroke: INKE, "stroke-linecap": "round" }, g), p: el("path", { fill: "none", stroke: o.color || "#1b1d20", "stroke-linecap": "round" }, g), hot: el("path", { fill: "none", stroke: "#ff9a3a", "stroke-linecap": "round", opacity: 0 }, g), fl: el("path", { fill: "none", stroke: "#bff0ff", "stroke-linecap": "round", opacity: 0 }, g), sg: el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0, filter: E.bl }, g) }));
        E.plug = el("path", { fill: "#2a2e33", stroke: INKE, "stroke-linejoin": "round" }, g); E.plugG = el("circle", { fill: E.gl, opacity: 0 }, g);
        E.clamp = el("path", { fill: "#b8742f", stroke: INKE, "stroke-linejoin": "round" }, g); E.clampH = el("path", { fill: "#c8322a", stroke: INKE, "stroke-linejoin": "round" }, g);
        E.sp = el("path", { fill: "none", stroke: "#fff3c4", "stroke-width": 1.4, "stroke-linecap": "round", opacity: 0 }, g);
        E.sm = Array.from({ length: 6 }, () => el("circle", { fill: "#9a9a96", opacity: 0 }, g));
        return E;
      },
      draw(E, o, t, on, S) {
        const A = S && S.actors[o.actor], hide = () => { for (const c of E.C) for (const k of ["ink", "p", "hot", "fl", "sg"]) c[k].setAttribute("opacity", 0); for (const e of [E.plug, E.plugG, E.clamp, E.clampH, E.sp]) e.setAttribute("opacity", 0); E.sm.forEach((e) => e.setAttribute("opacity", 0)); };
        if (!on || !A || !A.J || !A.cur || A.cur.hidden) return hide();
        const hs = hsOf(A), J = A.J, q = portPt(J, o), P0 = [A.cur.x + A.cur.face * q[0] * hs, A.cur.y + q[1] * hs], T0 = ptE(S, o.to, t) || [P0[0] + 200, P0[1] + 60];
        const w = o.w ?? Math.max(2.2, 2.4 * hs), sag = o.sag ?? Math.hypot(T0[0] - P0[0], T0[1] - P0[1]) * 0.16;
        const un = o.unplug != null && t >= o.unplug, ud = un ? sm(segE(t, o.unplug, o.unplug + 0.45)) : 0;
        // unplugged: the plug end stays where his port was at `unplug` (his feet then + the port height) and drops to that floor
        let Pp = P0; if (un) { const pf = posBefore(A, o.unplug), hu = (A.s || scaleAt(S.plate, pf[1], pf[0])) * (A.spec.height || 1), q0 = [pf[0] + (o.unplugDx ?? 0), pf[1] - 52 * hu]; Pp = [q0[0], lerp(q0[1], pf[1] - 2 * hu, ud * ud)]; }
        const su = o.surge != null ? (typeof o.surge === "number" ? { at: o.surge } : o.surge) : null, sAge = su ? t - su.at : -1, sDur = su ? su.dur ?? 0.35 : 0;
        E.C.forEach((c, i) => {
          const off = (i - (E.C.length - 1) / 2) * w * 1.5, a = [Pp[0] + off * 0.4, Pp[1] + off * 0.5], b = [T0[0] + off, T0[1] + off * 0.3], m = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + sag * (1 + 0.15 * i)];
          const d = `M${f1(a[0])},${f1(a[1])}Q${f1(m[0])},${f1(m[1])} ${f1(b[0])},${f1(b[1])}`;
          for (const k of ["ink", "p", "hot", "fl", "sg"]) c[k].setAttribute("d", d);
          c.ink.setAttribute("stroke-width", f2(w + 1.8)); c.p.setAttribute("stroke-width", f2(w)); c.ink.setAttribute("opacity", 1); c.p.setAttribute("opacity", 1);
          const flowing = o.flow && winOn(o.flow, t) && !un && !(sAge >= 0);
          if (flowing) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) + sag; c.fl.setAttribute("stroke-width", f2(w * 0.38)); c.fl.setAttribute("stroke-dasharray", `${f1(w * 0.9)} ${f1(w * 11)}`); c.fl.setAttribute("stroke-dashoffset", f1(-((t * 110 + i * 37) % L))); c.fl.setAttribute("opacity", 0.75); } else c.fl.setAttribute("opacity", 0);
          if (sAge >= 0) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) + sag, u = clamp(sAge / sDur, 0, 1), seg0 = L * u; c.sg.setAttribute("stroke-width", f2(w * 2.6)); c.sg.setAttribute("stroke-dasharray", `${f1(L * 0.22)} ${f1(L * 2)}`); c.sg.setAttribute("stroke-dashoffset", f1(-(L - seg0) + L * 0.11)); c.sg.setAttribute("opacity", u < 1 ? 1 : 0); const hot = clamp(1 - (sAge - sDur) / 4, 0, 1) * (sAge > sDur * 0.3 ? 1 : 0); c.hot.setAttribute("stroke-width", f2(w * 0.7)); c.hot.setAttribute("opacity", f2(hot)); }
          else { c.sg.setAttribute("opacity", 0); c.hot.setAttribute("opacity", 0); }
        });
        // the plug at his ribs (a dark connector, a cyan ring while it charges) and the clamp at the far end
        const k = w / 2.4, pa = Pp; E.plug.setAttribute("d", `M${f1(pa[0] - 3 * k)},${f1(pa[1] - 2.4 * k)}h${f1(6 * k)}v${f1(4.8 * k)}h${f1(-6 * k)}Z`); E.plug.setAttribute("stroke-width", f2(Math.max(0.6, 0.6 * k))); E.plug.setAttribute("opacity", 1);
        E.plugG.setAttribute("cx", f1(pa[0])); E.plugG.setAttribute("cy", f1(pa[1])); E.plugG.setAttribute("r", f1(7 * k)); E.plugG.setAttribute("opacity", f2(o.flow && winOn(o.flow, t) && !un ? 0.5 + 0.3 * Math.sin(t * 5) : sAge >= 0 && sAge < 0.6 ? 1 : 0));
        if (o.clamp !== false) { const c = T0; E.clamp.setAttribute("d", `M${f1(c[0] - 7 * k)},${f1(c[1] - 3 * k)}l${f1(9 * k)},${f1(-4 * k)}l${f1(6 * k)},${f1(3 * k)}l${f1(-2 * k)},${f1(5 * k)}l${f1(-6 * k)},${f1(-1 * k)}l${f1(-6 * k)},${f1(4 * k)}Z`); E.clampH.setAttribute("d", `M${f1(c[0] - 7 * k)},${f1(c[1] - 3 * k)}l${f1(-9 * k)},${f1(-2 * k)}l${f1(-1 * k)},${f1(3 * k)}l${f1(9 * k)},${f1(3 * k)}Z`); for (const e of [E.clamp, E.clampH]) { e.setAttribute("stroke-width", f2(Math.max(0.6, 0.7 * k))); e.setAttribute("opacity", 1); } }
        else { E.clamp.setAttribute("opacity", 0); E.clampH.setAttribute("opacity", 0); }
        let sd = ""; if (sAge >= 0) { sd += sparkD(T0[0], T0[1], sAge, 0.5, 16, k, "ccT", null, null); sd += sparkD(pa[0], pa[1], sAge - sDur, 0.6, 20, k * 1.2, "ccP", null, null); }
        E.sp.setAttribute("d", sd); E.sp.setAttribute("opacity", sd ? 1 : 0);
        E.sm.forEach((e, i) => { if (!(sAge > sDur)) { e.setAttribute("opacity", 0); return; } const life = 2.2, u = ((sAge - sDur) / life + i / E.sm.length) % 1, fade = clamp(1 - (sAge - sDur) / 6, 0, 1); e.setAttribute("cx", f1(pa[0] + Math.sin(u * 5 + i) * 6 * k)); e.setAttribute("cy", f1(pa[1] - 40 * k * u)); e.setAttribute("r", f1((3 + 9 * u) * k)); e.setAttribute("opacity", f2(0.5 * (1 - u) * fade)); });
      },
    };

    // ================================================================ searchlight — a tower searchlight sweeping, then locking on someone
    // { x, y (the lamp), aim?: [x, y] | [[t, [x, y]], …] (the pool on the ground), sweep?: { a: [x, y], b: [x, y], period? (5) } (back and
    //   forth), lock?: { actor, at, dur? (0.5: the swing onto him) }, r? (px pool radius, 70), tilt? (0.32: ry / rx), color? ("#fff6dc"),
    //   alpha? (0.3), lamp? (true: a flare at the lamp), front? (false) }
    OBJ.searchlight = {
      make(g, o, id) {
        const E = { id: sidE(id) + "sl" }, defs = el("defs", {}, g);
        E.lg = el("linearGradient", { id: E.id + "l", gradientUnits: "userSpaceOnUse" }, defs); el("stop", { offset: 0, "stop-color": o.color || "#fff6dc", "stop-opacity": 0.9 }, E.lg); el("stop", { offset: 1, "stop-color": o.color || "#fff6dc", "stop-opacity": 0.25 }, E.lg);
        E.pg = soft(defs, E.id + "p", "#ffffff", o.color || "#fff6dc", 0.9); E.fg = soft(defs, E.id + "f", "#ffffff", o.color || "#fff6dc", 1);
        E.cone = el("path", { fill: `url(#${E.id}l)`, opacity: 0 }, g); E.pool = el("ellipse", { fill: E.pg, opacity: 0 }, g); E.flare = el("circle", { fill: E.fg, opacity: 0 }, g);
        E.star = el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, g);
        return E;
      },
      aimAt(o, t, S) {
        let p = o.aim ? kP(o.aim, t, [o.x, o.y + 400]) : [o.x, o.y + 400];
        if (o.sweep) { const P = o.sweep.period ?? 5, u = 0.5 - 0.5 * Math.cos(((t - (o.at ?? 0)) / P) * 6.283); p = [lerp(o.sweep.a[0], o.sweep.b[0], u), lerp(o.sweep.a[1], o.sweep.b[1], u)]; }
        const L = o.lock; if (L && t >= L.at && S) { const A = S.actors[L.actor]; if (A && A.cur) { const q = A.feetPx || [A.cur.x, A.cur.y], u = sm(segE(t, L.at, L.at + (L.dur ?? 0.5))); p = [lerp(p[0], q[0], u), lerp(p[1], q[1], u)]; } }
        return p;
      },
      draw(E, o, t, on, S) {
        for (const e of [E.cone, E.pool, E.flare, E.star]) e.setAttribute("opacity", 0); if (!on) return;
        const p = OBJ.searchlight.aimAt(o, t, S), lk = o.lock && t >= o.lock.at ? sm(segE(t, o.lock.at, o.lock.at + (o.lock.dur ?? 0.5))) : 0;
        const rx = (o.r ?? 70) * (1 - 0.25 * lk) * (S ? clamp(scaleAt(S.plate, p[1], p[0]) / 0.9, 0.35, 2.5) : 1), ry = rx * (o.tilt ?? 0.32), L = [o.x, o.y];
        const dx = p[0] - L[0], dy = p[1] - L[1], ln = Math.hypot(dx, dy) || 1, n = [-dy / ln, dx / ln];
        const e1 = [p[0] + n[0] * rx, p[1] + n[1] * ry * 2.2], e2 = [p[0] - n[0] * rx, p[1] - n[1] * ry * 2.2], w0 = 6;
        E.cone.setAttribute("d", `M${f1(L[0] + n[0] * w0)},${f1(L[1] + n[1] * w0)}L${f1(e1[0])},${f1(e1[1])}A${f1(rx)},${f1(ry)} 0 0,${dy > 0 ? 1 : 0} ${f1(e2[0])},${f1(e2[1])}L${f1(L[0] - n[0] * w0)},${f1(L[1] - n[1] * w0)}Z`);
        E.lg.setAttribute("x1", f1(L[0])); E.lg.setAttribute("y1", f1(L[1])); E.lg.setAttribute("x2", f1(p[0])); E.lg.setAttribute("y2", f1(p[1]));
        const a = (o.alpha ?? 0.3) * (1 + 0.4 * lk);
        E.cone.setAttribute("opacity", f2(a)); E.pool.setAttribute("cx", f1(p[0])); E.pool.setAttribute("cy", f1(p[1])); E.pool.setAttribute("rx", f1(rx * 1.15)); E.pool.setAttribute("ry", f1(ry * 1.15)); E.pool.setAttribute("opacity", f2(Math.min(1, a * 2.2)));
        if (o.lamp !== false) { E.flare.setAttribute("cx", f1(L[0])); E.flare.setAttribute("cy", f1(L[1])); E.flare.setAttribute("r", f1(16 + 6 * lk)); E.flare.setAttribute("opacity", 0.95); const rr = 22 + 8 * lk; E.star.setAttribute("d", `M${f1(L[0] - rr)},${f1(L[1])}L${f1(L[0] + rr)},${f1(L[1])}M${f1(L[0])},${f1(L[1] - rr * 0.7)}L${f1(L[0])},${f1(L[1] + rr * 0.7)}`); E.star.setAttribute("opacity", 0.8); }
      },
    };

    // ================================================================ machine_hit — rounds on Nine's shell: sparks + white chips, no blood
    // { actor, pt? ("chest"), at: t | [t…], dx?, dy? (rig units), size? (1.4), marks? (true: a dark pock stays on the shell, riding the body) }
    // A gunfire round that hits an actor wearing machine_shell / machine_face becomes this automatically (the dry body puff is dropped).
    OBJ.machine_hit = {
      make(g, o, id) {
        const E = { id: sidE(id) + "mh", T: (Array.isArray(o.at) ? o.at : [o.at ?? 0]).slice().sort((a, b) => a - b) }, defs = el("defs", {}, g);
        E.gl = soft(defs, E.id + "g", "#ffffff", "#ffd27a", 1);
        E.flash = el("circle", { fill: E.gl, opacity: 0 }, g); E.sp = el("path", { fill: "none", stroke: "#ffe9a6", "stroke-width": 1.4, "stroke-linecap": "round", opacity: 0 }, g);
        E.ch = el("path", { fill: "#f4f7f9", stroke: INKE, "stroke-width": 0.5, opacity: 0 }, g); E.sm = el("path", { fill: "#c9ced2", opacity: 0 }, g);
        E.pk = el("path", { fill: "#2a2e33", stroke: "#7fd3ff", "stroke-width": 0.5, opacity: 0 }, g);
        E.off = E.T.map((_, i) => { const r = RE("mho" + (o.seed ?? id) + i); return [(r() - 0.5) * 4, (r() - 0.5) * 5]; });
        return E;
      },
      draw(E, o, t, on, S) {
        for (const e of [E.flash, E.sp, E.ch, E.sm, E.pk]) e.setAttribute("opacity", 0); if (!on) return;
        const P = actPt(S, o.actor, o.pt || "chest", o.dx || 0, o.dy || 0); if (!P) return; const hs = P[2], k = hs * (o.size ?? 1.4) * 0.9;
        let sd = "", cd = "", md = "", pk = "", fl = 0, fx = P;
        E.T.forEach((T0, i) => {
          const age = t - T0, off = E.off[i], pp = [P[0] + off[0] * hs, P[1] + off[1] * hs];
          if (age >= 0 && o.marks !== false) pk += circ(pp[0], pp[1], Math.max(0.9, 0.9 * hs));
          if (age < 0 || age > 1.2) return;
          if (age < 0.08) { fl = Math.max(fl, 1 - age / 0.08); fx = pp; }
          sd += sparkD(pp[0], pp[1], age, 0.32, 9, k, "mhs" + i + (o.seed ?? ""), null, null);
          const r = RE("mhc" + i + (o.seed ?? "")), floor = S.actors[o.actor] ? S.actors[o.actor].cur.y : pp[1] + 80 * hs;
          for (let j = 0; j < 5; j++) { const vx = (r() - 0.5) * 180 * k, vy = -(60 + 120 * r()) * k, g2 = 900 * k, tl = Math.min(age, 1.2), x = pp[0] + vx * tl, y = Math.min(floor, pp[1] + vy * tl + 0.5 * g2 * tl * tl), sz = (1 + r() * 1.4) * k, a = r() * 6 + tl * 14; cd += `M${f1(x + Math.cos(a) * sz)},${f1(y + Math.sin(a) * sz)}L${f1(x + Math.cos(a + 2.2) * sz)},${f1(y + Math.sin(a + 2.2) * sz)}L${f1(x + Math.cos(a + 4.1) * sz * 0.8)},${f1(y + Math.sin(a + 4.1) * sz * 0.8)}Z`; }
          if (age < 0.7) { const u = age / 0.7; md += circ(pp[0] + u * 6 * k, pp[1] - u * 14 * k, (2 + 6 * u) * k); }
        });
        if (fl > 0) { E.flash.setAttribute("cx", f1(fx[0])); E.flash.setAttribute("cy", f1(fx[1])); E.flash.setAttribute("r", f1(7 * k)); E.flash.setAttribute("opacity", f2(fl)); }
        E.sp.setAttribute("d", sd); E.sp.setAttribute("opacity", sd ? 1 : 0); E.ch.setAttribute("d", cd); E.ch.setAttribute("opacity", cd ? 1 : 0);
        E.sm.setAttribute("d", md); E.sm.setAttribute("opacity", md ? 0.4 : 0); E.pk.setAttribute("d", pk); E.pk.setAttribute("opacity", pk ? 0.9 : 0);
      },
    };

    // ================================================================ frost_seep — cold mist pouring out of a freezer door's seams
    // { ring?: [cx, cy, rx, ry] (a round vault door) | rect?: [x0, y0, x1, y1] | seams?: [[x0, y0, x1, y1] …] (several doors), at?, rate? (wisps per s
    //   per door, 9), fall? (px the wisps sink, 110), floor?: y (the mist settles and creeps along it), crawl? (px/s toward the camera, 30),
    //   spread? (px the floor mist widens to, 600), burst?: t | [t…] (the door opens: a big cold cloud rolls out of the whole shape),
    //   color? ("#f3fbff"), edge? ("#a9c6d6": the cold blue rim that makes white mist read on a white wall), alpha? (0.85), seed? }
    OBJ.frost_seep = {
      make(g, o, id) {
        const E = { id: sidE(id) + "fs", D: [] }, defs = el("defs", {}, g), r = RE("fs" + (o.seed ?? id));
        E.fw = soft(defs, E.id + "w", o.color || "#f3fbff", o.edge || "#a9c6d6", 1);
        E.G = el("g", { opacity: o.alpha ?? 0.85 }, g);
        const shapes = o.ring ? [{ ring: o.ring }] : o.rect ? [{ rect: o.rect }] : (o.seams || []).map((b) => ({ rect: b }));
        shapes.forEach((sh, k) => {
          const pts = []; const N = 40;
          if (sh.ring) { const [cx, cy, rx, ry] = sh.ring; for (let i = 0; i < N; i++) { const a = (i / N) * 6.283; pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, Math.cos(a), Math.sin(a)]); } sh.c = [cx, cy]; sh.foot = cy + ry; sh.w = rx * 2; }
          else { const [x0, y0, x1, y1] = sh.rect; for (let i = 0; i < N; i++) { const u = i / N, per = 2 * (x1 - x0) + 2 * (y1 - y0), d = u * per; let p; if (d < x1 - x0) p = [x0 + d, y0, 0, -1]; else if (d < x1 - x0 + y1 - y0) p = [x1, y0 + d - (x1 - x0), 1, 0]; else if (d < 2 * (x1 - x0) + y1 - y0) p = [x1 - (d - (x1 - x0) - (y1 - y0)), y1, 0, 1]; else p = [x0, y1 - (d - 2 * (x1 - x0) - (y1 - y0)), -1, 0]; pts.push(p); } sh.c = [(x0 + x1) / 2, (y0 + y1) / 2]; sh.foot = y1; sh.w = x1 - x0; }
          sh.pts = pts;
          sh.W = Array.from({ length: Math.round((o.rate ?? 9) * 2.2) }, () => ({ i: Math.floor(r() * N), ph: r(), sz: 0.6 + 0.6 * r(), e: el("circle", { fill: E.fw, opacity: 0 }, E.G) }));
          sh.F = Array.from({ length: 14 }, () => ({ u: r() - 0.5, ph: r(), sz: 0.7 + 0.6 * r(), e: el("ellipse", { fill: E.fw, opacity: 0 }, E.G) }));
          sh.B = Array.from({ length: 16 }, () => ({ a: (r() - 0.5) * 2.4, v: 0.5 + 0.6 * r(), sz: 0.7 + 0.6 * r(), e: el("circle", { fill: E.fw, opacity: 0 }, E.G) }));
          sh.curl = el("path", { fill: "none", stroke: o.edge || "#9cbccd", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, E.G);
          E.D.push(sh);
        });
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? o.alpha ?? 0.85 : 0); if (!on) return;
        const tt = t - (o.at ?? 0), life = 2.2, fall = o.fall ?? 110, bursts = o.burst == null ? [] : Array.isArray(o.burst) ? o.burst : [o.burst];
        for (const sh of E.D) {
          const k = sh.w / 190, floor = o.floor ?? sh.foot;
          let cd = "";
          for (const w of sh.W) { if (tt < 0) { w.e.setAttribute("opacity", 0); continue; } const u = ((tt / life + w.ph) % 1), p = sh.pts[w.i], out = 10 * k + 22 * k * u, x = p[0] + p[2] * out + Math.sin(u * 5 + w.ph * 9) * 6 * k, y = Math.min(floor, p[1] + p[3] * out * 0.6 + fall * k * u * u); w.e.setAttribute("cx", f1(x)); w.e.setAttribute("cy", f1(y)); w.e.setAttribute("r", f1((6 + 16 * u) * k * w.sz)); w.e.setAttribute("opacity", f2(Math.min(1, u * 6) * (1 - u) * 0.9)); if (u < 0.6 && w.sz > 1) cd += `M${f1(x - 6 * k)},${f1(y)}q${f1(6 * k)},${f1(-8 * k)} ${f1(12 * k)},0`; }
          sh.curl.setAttribute("d", cd); sh.curl.setAttribute("opacity", cd ? 0.7 : 0);
          const grow = clamp(tt / 6, 0, 1);
          for (const f of sh.F) { if (tt < 0) { f.e.setAttribute("opacity", 0); continue; } const u = ((tt / 7 + f.ph) % 1), cr = (o.crawl ?? 30) * (tt * 0.6 + u * 2), sp = (o.spread ?? 600) * k * (0.25 + 0.75 * grow); f.e.setAttribute("cx", f1(sh.c[0] + f.u * sp + Math.sin(t * 0.5 + f.ph * 7) * 10)); f.e.setAttribute("cy", f1(floor + Math.min(cr, 200 * k) * (0.3 + 0.7 * u) * 0.5)); f.e.setAttribute("rx", f1((40 + 50 * u) * k * f.sz * (0.5 + grow))); f.e.setAttribute("ry", f1((10 + 8 * u) * k * f.sz)); f.e.setAttribute("opacity", f2(0.75 * Math.min(1, tt / 1.2) * (1 - 0.6 * u))); }
          for (const b of sh.B) { let best = null; for (const bt of bursts) if (t >= bt && t - bt < 3.5) best = bt; if (best == null) { b.e.setAttribute("opacity", 0); continue; } const age = t - best, u = clamp(age / 3.5, 0, 1), ex = 1 - Math.pow(1 - Math.min(1, age / 1.4), 2), x = sh.c[0] + Math.sin(b.a) * sh.w * 0.9 * ex * b.v, y = Math.min(floor + 20 * k, sh.c[1] + Math.cos(b.a) * 30 * k + 120 * k * ex * b.v); b.e.setAttribute("cx", f1(x)); b.e.setAttribute("cy", f1(y)); b.e.setAttribute("r", f1((20 + 60 * ex) * k * b.sz)); b.e.setAttribute("opacity", f2((1 - u) * 0.95)); }
        }
      },
    };

    // ================================================================ arm_laser — the LEFT-forearm laser (Day 0 memory only)
    // { actor, hand? (0), to: [x, y] | [[t, [x, y]], …] (a sweep) | { actor, pt? ("chest") }, on?: [[t0, t1]] (firing windows; else at → until),
    //   w? (px, 1.6 units at his scale), color? ("#9fe6ff") }
    OBJ.arm_laser = {
      make(g, o, id) {
        const E = { id: sidE(id) + "al" }, defs = el("defs", {}, g);
        E.bl = blurF(defs, E.id + "b", 4); E.gl = soft(defs, E.id + "g", "#ffffff", o.color || "#9fe6ff", 1);
        E.glow = el("path", { fill: "none", stroke: o.color || "#9fe6ff", "stroke-linecap": "round", opacity: 0, filter: E.bl }, g);
        E.mid = el("path", { fill: "none", stroke: "#cdf3ff", "stroke-linecap": "round", opacity: 0 }, g); E.core = el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, g);
        E.muz = el("circle", { fill: E.gl, opacity: 0 }, g); E.hit = el("circle", { fill: E.gl, opacity: 0 }, g);
        E.sp = el("path", { fill: "none", stroke: "#fff3c4", "stroke-width": 1.4, "stroke-linecap": "round", opacity: 0 }, g);
        return E;
      },
      draw(E, o, t, on, S) {
        const live = on && (!o.on || winOn(o.on, t)), A = S && S.actors[o.actor];
        for (const e of [E.glow, E.mid, E.core, E.muz, E.hit, E.sp]) e.setAttribute("opacity", 0);
        if (!live || !A || !A.handPx || !A.J) return;
        const hs = hsOf(A), J = A.J, i = o.hand ?? 0, h = J.hand[i], e0 = J.elbow[i], dir = [h[0] - e0[0], h[1] - e0[1]], dl = Math.hypot(dir[0], dir[1]) || 1;
        const tip = [A.cur.x + A.cur.face * (h[0] + (dir[0] / dl) * 1.5) * hs, A.cur.y + (h[1] + (dir[1] / dl) * 1.5) * hs];
        const T = o.to && !Array.isArray(o.to) ? ptE(S, o.to, t) : kP(o.to, t, null) || [tip[0] + A.cur.face * 1200, tip[1]];
        const d = `M${f1(tip[0])},${f1(tip[1])}L${f1(T[0])},${f1(T[1])}`, w = o.w ?? Math.max(1.6, 1.6 * hs), fl = 0.85 + 0.15 * Math.sin(t * 57);
        E.glow.setAttribute("d", d); E.mid.setAttribute("d", d); E.core.setAttribute("d", d);
        E.glow.setAttribute("stroke-width", f2(w * 5 * fl)); E.mid.setAttribute("stroke-width", f2(w * 1.9)); E.core.setAttribute("stroke-width", f2(w * 0.8));
        E.glow.setAttribute("opacity", 0.8); E.mid.setAttribute("opacity", 1); E.core.setAttribute("opacity", 1);
        E.muz.setAttribute("cx", f1(tip[0])); E.muz.setAttribute("cy", f1(tip[1])); E.muz.setAttribute("r", f1(w * 4 * fl)); E.muz.setAttribute("opacity", 1);
        E.hit.setAttribute("cx", f1(T[0])); E.hit.setAttribute("cy", f1(T[1])); E.hit.setAttribute("r", f1(w * 6 * fl)); E.hit.setAttribute("opacity", 1);
        const k = Math.floor(t * 12); E.sp.setAttribute("d", sparkD(T[0], T[1], t - k / 12, 0.25, 6, hs * 0.8, "als" + k, null, null)); E.sp.setAttribute("opacity", 1);
      },
    };

    // ================================================================ sheet_cover — a white sheet over a body on a steel table (Fort Ashby lab)
    // { x, y (the table top's centre line, where the body lies), len? (px; 108 units at the plate scale), s?, face? (1: the head to the right),
    //   color? ("#f4f6f7"), table? (true: the steel table under it), h? (px the body lifts the sheet; 15 units), drop? (px the sheet hangs over the
    //   edge; 22 units), breathe? (false: he does not breathe), layer: "actors", z? }
    OBJ.sheet_cover = {
      make(g, o, id) { const E = { G: el("g", {}, g) }; E.tab = el("g", {}, E.G); E.sheet = el("path", { fill: o.color || "#f4f6f7", stroke: INKE, "stroke-linejoin": "round" }, E.G); E.fold = el("path", { fill: "none", stroke: "#b9c2c8", "stroke-linecap": "round" }, E.G); E.sh = el("path", { fill: "#d4dbe0", opacity: 0.8 }, E.G); return E; },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const s = o.s ?? (S ? scaleAt(S.plate, o.y + (o.legs ?? 40), o.x) : 1), u = s, f = o.face ?? 1, L = o.len ?? 108 * u, x0 = o.x - L / 2, y = o.y, hh = o.h ?? 15 * u, dr = o.drop ?? 22 * u;
        o._z = o.z ?? y + 30 * u;
        if (o.table !== false && !E._tb) { E._tb = 1; const tl = L * 1.12, tx = o.x - tl / 2, th = 7 * u, leg = 44 * u, lw = 3.2 * u; el("path", { d: `M${f1(tx + 8 * u)},${f1(y + th)}v${f1(leg)}M${f1(tx + tl - 8 * u)},${f1(y + th)}v${f1(leg)}M${f1(tx + 14 * u)},${f1(y + th + leg * 0.7)}h${f1(tl - 28 * u)}`, stroke: INKE, "stroke-width": f2(lw + 1.4), fill: "none" }, E.tab); el("path", { d: `M${f1(tx + 8 * u)},${f1(y + th)}v${f1(leg)}M${f1(tx + tl - 8 * u)},${f1(y + th)}v${f1(leg)}M${f1(tx + 14 * u)},${f1(y + th + leg * 0.7)}h${f1(tl - 28 * u)}`, stroke: "#9aa3a9", "stroke-width": f2(lw), fill: "none" }, E.tab); el("rect", { x: f1(tx), y: f1(y), width: f1(tl), height: f1(th), rx: f1(1.5 * u), fill: "#b8c0c6", stroke: INKE, "stroke-width": f2(Math.max(1, 1.2 * u)) }, E.tab); el("path", { d: `M${f1(tx + 3)},${f1(y + 2 * u)}h${f1(tl - 6)}`, stroke: "#e6ecef", "stroke-width": f2(1.2 * u) }, E.tab); }
        const br = o.breathe ? Math.sin(t * 1.6) * 0.6 * u : 0;
        // the profile along the length (from the feet to the head): toes, shins, knees, thighs, hips, belly, chest, head
        const prof = [[0, 0.55], [0.04, 0.95], [0.08, 0.6], [0.3, 0.45], [0.36, 0.55], [0.55, 0.62], [0.68, 0.66], [0.8, 0.78 + br / hh], [0.86, 0.58], [0.9, 0.85], [0.96, 0.82], [1, 0.2]];
        const P = (q) => [o.x + f * (q[0] - 0.5) * L, y - q[1] * hh];
        let d = `M${f1(P([0, 0])[0] - f * 4 * u)},${f1(y + dr)}`;
        d += `L${f1(P([0, 0])[0] - f * 3 * u)},${f1(y)}`;
        for (let i = 0; i < prof.length; i++) { const a = P(prof[i]); if (i === 0) { d += `L${f1(a[0])},${f1(a[1])}`; continue; } const b = P(prof[i - 1]); d += `Q${f1((a[0] + b[0]) / 2)},${f1(Math.min(a[1], b[1]) - hh * 0.06)} ${f1(a[0])},${f1(a[1])}`; }
        const end = P([1, 0]); d += `L${f1(end[0] + f * 3 * u)},${f1(y)}L${f1(end[0] + f * 4 * u)},${f1(y + dr)}`;
        // the hem (wavy) back along the front edge
        for (let i = 10; i >= 0; i--) { const xx = lerp(P([0, 0])[0] - f * 4 * u, end[0] + f * 4 * u, i / 10); d += `L${f1(xx)},${f1(y + dr + Math.sin(i * 1.7) * 1.5 * u)}`; }
        E.sheet.setAttribute("d", d + "Z"); E.sheet.setAttribute("stroke-width", f2(Math.max(1, 1.3 * u)));
        let fd = ""; for (let i = 1; i < 9; i++) { const xx = lerp(P([0, 0])[0], end[0], i / 9); fd += `M${f1(xx)},${f1(y + 1.5 * u)}l${f1(Math.sin(i) * 1.5 * u)},${f1(dr - 4 * u)}`; }
        for (const q of [[0.36, 0.5], [0.62, 0.6], [0.84, 0.6]]) { const a = P(q); fd += `M${f1(a[0] - 6 * u)},${f1(a[1] + 2 * u)}q${f1(6 * u)},${f1(4 * u)} ${f1(12 * u)},0`; }
        E.fold.setAttribute("d", fd); E.fold.setAttribute("stroke-width", f2(Math.max(0.6, 0.8 * u)));
        E.sh.setAttribute("d", `M${f1(P([0, 0])[0])},${f1(y + 2 * u)}L${f1(end[0])},${f1(y + 2 * u)}L${f1(end[0])},${f1(y + dr * 0.55)}L${f1(P([0, 0])[0])},${f1(y + dr * 0.55)}Z`);
      },
    };

    // ================================================================ stretcher_carry — an army canvas stretcher between two bearers
    // { a: <front bearer key>, b: <back bearer key>, color? ("#5b5f3a" canvas), pole? ("#6b5233"), sag? (px 4) } — the poles run from the back
    //   bearer's hands to the front bearer's hands (both hand 0 / 1 averaged), the canvas between. Rider: actor `ride: "<id>", seat: "bed"`
    //   (pose lie_back, along the canvas, head toward `b` unless `headFront: true`). Bearers: pose `stand` / a walk with `hands` held low
    //   (front bearer behind his hips, back bearer in front): use `strap_carry_top` / `strap_carry_bottom`-like arms or `hands` keys.
    OBJ.stretcher_carry = {
      make(g, o, id) { const E = { G: el("g", {}, g) }; E.can = el("path", { fill: o.color || "#5b5f3a", stroke: INKE, "stroke-linejoin": "round" }, E.G); E.pl = el("path", { fill: "none", stroke: INKE, "stroke-linecap": "round" }, E.G); E.pc = el("path", { fill: "none", stroke: o.pole || "#6b5233", "stroke-linecap": "round" }, E.G); return E; },
      ends(o, t, S) {
        const A = S.actors[o.a], B = S.actors[o.b]; if (!A || !B) return null;
        const pa = posBefore(A, t), pb = posBefore(B, t), sa = (A.s || scaleAt(S.plate, pa[1], pa[0])) * (A.spec.height || 1), sb = (B.s || scaleAt(S.plate, pb[1], pb[0])) * (B.spec.height || 1);
        const ha = A.handPx ? [(A.handPx[0][0] + A.handPx[1][0]) / 2, (A.handPx[0][1] + A.handPx[1][1]) / 2] : [pa[0], pa[1] - 42 * sa], hb = B.handPx ? [(B.handPx[0][0] + B.handPx[1][0]) / 2, (B.handPx[0][1] + B.handPx[1][1]) / 2] : [pb[0], pb[1] - 42 * sb];
        return { ha, hb, sa, sb, pa, pb };
      },
      seat(o, seat, t, S) {
        const A = S.actors[o.a], B = S.actors[o.b]; if (!A || !B) return { x: NaN, y: NaN };
        const pa = posBefore(A, t), pb = posBefore(B, t), sa = (A.s || scaleAt(S.plate, pa[1], pa[0])) * (A.spec.height || 1), sb = (B.s || scaleAt(S.plate, pb[1], pb[0])) * (B.spec.height || 1), s = (sa + sb) / 2;
        const f = Math.sign(pa[0] - pb[0]) || 1, x = (pa[0] + pb[0]) / 2, y = (pa[1] + pb[1]) / 2 - 44 * s;
        return { x, y, s, face: (o.headFront ? 1 : -1) * f, z: Math.max(pa[1], pb[1]) + 0.5, pose: "lie_back" };
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !S) return;
        const Q = OBJ.stretcher_carry.ends(o, t, S); if (!Q) return;
        const s = (Q.sa + Q.sb) / 2, ex = 12 * s, dir = [Q.ha[0] - Q.hb[0], Q.ha[1] - Q.hb[1]], L = Math.hypot(dir[0], dir[1]) || 1, u = [dir[0] / L, dir[1] / L];
        const p0 = [Q.hb[0] - u[0] * ex * 0.3, Q.hb[1] - u[1] * ex * 0.3], p1 = [Q.ha[0] + u[0] * ex * 0.3, Q.ha[1] + u[1] * ex * 0.3], c0 = [Q.hb[0] + u[0] * ex, Q.hb[1] + u[1] * ex], c1 = [Q.ha[0] - u[0] * ex, Q.ha[1] - u[1] * ex], sg = o.sag ?? 4 * s, th = 4 * s;
        E.can.setAttribute("d", `M${f1(c0[0])},${f1(c0[1] - th)}L${f1(c1[0])},${f1(c1[1] - th)}L${f1(c1[0])},${f1(c1[1] + th * 0.4)}Q${f1((c0[0] + c1[0]) / 2)},${f1((c0[1] + c1[1]) / 2 + sg + th)} ${f1(c0[0])},${f1(c0[1] + th * 0.4)}Z`); E.can.setAttribute("stroke-width", f2(Math.max(0.8, s)));
        const pd = `M${f1(p0[0])},${f1(p0[1] - th * 0.6)}L${f1(p1[0])},${f1(p1[1] - th * 0.6)}`; E.pl.setAttribute("d", pd); E.pc.setAttribute("d", pd); E.pl.setAttribute("stroke-width", f2(3.2 * s + 1.4)); E.pc.setAttribute("stroke-width", f2(3.2 * s));
        o._z = o.z ?? Math.max(Q.pa[1], Q.pb[1]) + 0.2;
      },
    };

    // ================================================================ seat_coat — a coat draped over a car seat's headrest (the decoy)
    // { ride: "<vehicle id>", seat? ("driver"), color? ("#5d6b3a"), window?: [[[x, y] …] …] (vehicle units; default the car's two side windows),
    //   at? } — a coat hung on the headrest, seen through the car's window (drawn just above the car, clipped to its windows, glass tint on top).
    OBJ.seat_coat = {
      make(g, o, id) { const cid = sidE(id) + "sc", d0 = el("defs", {}, g), cp = el("clipPath", { id: cid }, d0), E = { G: el("g", { "clip-path": `url(#${cid})` }, g), cpP: el("path", { d: "" }, cp) }; E.c = el("path", { fill: o.color || "#5d6b3a", stroke: INKE, "stroke-width": 1, "stroke-linejoin": "round" }, E.G); E.col = el("path", { fill: "none", stroke: INKE, "stroke-width": 0.8, "stroke-linecap": "round" }, E.G); E.hr = el("path", { fill: "#2b2f33", stroke: INKE, "stroke-width": 0.8 }, E.G); E.gl = el("path", { fill: "#8fb3c4", opacity: 0.3, stroke: INKE, "stroke-width": 1.6 }, g); return E; },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", 0); E.gl.setAttribute("opacity", 0); if (!on || !S) return;
        const ob = S.objs.find((x) => x.o.id === o.ride && (x.o.type === "vehicle" || (OBJ[x.o.type] && OBJ[x.o.type].seat))); if (!ob) return;
        let p;
        let win = null;
        if (ob.o.type === "vehicle") { const V = ob.o, MV = VEH[V.kind || "van"] || VEH.van, [tx, ty] = tractorAt(V, t), ts = V.s || scaleAt(S.plate, ty), f = V.face || 1, sk = o.seat || "driver", st = (MV.seatFor && MV.seatFor(V, sk, t)) || MV.seats[sk] || MV.seats.driver; p = { x: tx + f * st[0] * ts, y: ty + st[1] * ts, s: ts, face: f, z: (V.z ?? ty) + 0.5, pose: (MV.seatPose && MV.seatPose[sk]) || "sit_chair" };
          const W = o.window || ((V.kind || "car") === "car" ? [[[-56, -63], [-36, -84], [-4, -84], [-4, -63]], [[2, -63], [2, -84], [40, -84], [64, -63]]] : null); // the car's two side windows (vehicle units, nose right)
          if (W) win = W.map((P) => P.map(([x, y]) => [tx + f * x * ts, ty + (y - 0.8) * ts])); }
        else p = OBJ[ob.o.type].seat(ob.o, o.seat || "driver", t, S);
        if (!p || !Number.isFinite(p.x)) return;
        const J = joints(poseOf(p.pose || "sit_chair")), s = p.s, f = p.face || 1, X = (q) => f1(p.x + f * q[0] * s), Y = (q) => f1(p.y + q[1] * s);
        const sh = J.sh, hd = J.head.c, hp = J.hip, back = -3;
        // the headrest (a dark pad where the head would be) and the coat hanging from it over the seat back
        E.hr.setAttribute("d", `M${X([hd[0] + back - 4, hd[1] - 5])},${Y([hd[0] + back - 4, hd[1] - 5])}L${X([hd[0] + back + 4, hd[1] - 5])},${Y([0, hd[1] - 5])}L${X([hd[0] + back + 4, hd[1] + 4])},${Y([0, hd[1] + 4])}L${X([hd[0] + back - 4, hd[1] + 4])},${Y([0, hd[1] + 4])}Z`);
        const tp = [hd[0] + back, hd[1] - 2], q1 = [sh[0] + back - 8, sh[1] + 2], q2 = [sh[0] + back + 8, sh[1] + 1], b1 = [hp[0] + back - 9, hp[1] - 6], b2 = [hp[0] + back + 9, hp[1] - 6];
        E.c.setAttribute("d", `M${X(tp)},${Y(tp)}Q${X([q1[0], tp[1] + 2])},${Y([0, tp[1] + 2])} ${X(q1)},${Y(q1)}L${X(b1)},${Y(b1)}Q${X([(b1[0] + b2[0]) / 2, b1[1] + 3])},${Y([0, b1[1] + 3])} ${X(b2)},${Y(b2)}L${X(q2)},${Y(q2)}Q${X([q2[0], tp[1] + 2])},${Y([0, tp[1] + 2])} ${X(tp)},${Y(tp)}Z`);
        E.col.setAttribute("d", `M${X([tp[0] - 4, tp[1] + 4])},${Y([0, tp[1] + 4])}L${X([tp[0], tp[1] + 9])},${Y([0, tp[1] + 9])}L${X([tp[0] + 4, tp[1] + 4])},${Y([0, tp[1] + 4])}M${X([tp[0], tp[1] + 9])},${Y([0, tp[1] + 9])}L${X([tp[0], b1[1]])},${Y([0, b1[1]])}`);
        E.G.setAttribute("opacity", 1); o._z = (p.z ?? p.y) + 0.05;
        const wd = win ? win.map(polyD).join(" ") : "M-9999,-9999H9999V9999H-9999Z"; E.cpP.setAttribute("d", wd); E.gl.setAttribute("d", win ? wd : ""); E.gl.setAttribute("opacity", win ? 0.3 : 0);
      },
    };

    // ================================================================ notebook_page — Sara's notebook: the pencil drawing + her handwriting
    // { full?: true (the readable insert: the page fills the frame) | x, y, w (a page on a bench), art?: "hand" | "arm" | "both" (default "hand"),
    //   draw?: [t0, t1] (the pencil lines go down in order; default already drawn), text?: "Unit Nine. I'll see you in the future.", textAt? (t:
    //   the line is written), cps? (13), pencil? (true: a pencil follows the newest stroke / letter), shade? (true: hatching), paper? ("#f3eedf"),
    //   lines? (true: ruled lines), rot? (deg), at? } — `full` draws in the front layer (over the plate's occluders; front: false = not)
    const NB = { W: 1000, H: 700 };
    function nbArt(kind, r) {
      // strokes = polylines in page units (1000 × 700), drawn in order; each { p: [[x, y] …], w, c }
      const S0 = [], add = (p, w = 2.4, c = "#3c3c3a") => S0.push({ p, w, c });
      const wob = (pts, k = 1.2) => pts.map(([x, y]) => [x + (r() - 0.5) * k, y + (r() - 0.5) * k]);
      const line = (a, b, n = 6) => wob(Array.from({ length: n + 1 }, (_, i) => [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]));
      const arcP = (cx, cy, rx, ry, a0, a1, n = 18) => wob(Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; }));
      const plate = (cx, cy, w, h, ang) => { const c = Math.cos(ang), s = Math.sin(ang), P = (x, y) => [cx + x * c - y * s, cy + x * s + y * c], q = [P(-w / 2 + 6, -h / 2), P(w / 2 - 6, -h / 2), P(w / 2, -h / 2 + 6), P(w / 2, h / 2 - 6), P(w / 2 - 6, h / 2), P(-w / 2 + 6, h / 2), P(-w / 2, h / 2 - 6), P(-w / 2, -h / 2 + 6), P(-w / 2 + 6, -h / 2)]; add(wob(q, 1.4), 2.6); add(line(P(-w / 2 + 8, 0), P(w / 2 - 8, 0), 4), 1.2, "#7a7a76"); return P; };
      if (kind === "hand" || kind === "both") {
        const ox = kind === "both" ? 590 : 430, oy = kind === "both" ? 380 : 360;
        // the back of the hand: wrist ring, the palm plate, five fingers plate by plate with joint rings
        add(arcP(ox, oy + 210, 70, 18, 0, Math.PI * 2, 24), 2.4); add(arcP(ox, oy + 196, 64, 14, Math.PI * 0.1, Math.PI * 0.9, 12), 1.2, "#7a7a76");
        const palm = [[ox - 74, oy + 186], [ox - 86, oy + 40], [ox - 50, oy - 6], [ox + 62, oy - 4], [ox + 84, oy + 50], [ox + 70, oy + 186]]; add(wob([...palm, palm[0]], 1.4), 2.8);
        add(line([ox - 40, oy + 20], [ox - 46, oy + 170], 5), 1.2, "#7a7a76"); add(line([ox + 30, oy + 20], [ox + 36, oy + 170], 5), 1.2, "#7a7a76"); add(line([ox - 70, oy + 100], [ox + 74, oy + 104], 6), 1.2, "#7a7a76");
        const F = [[-62, -10, -0.22, 3], [-22, -18, -0.08, 3], [18, -18, 0.04, 3], [54, -10, 0.16, 3]];
        for (const [fx, fy, a, n] of F) { let x = ox + fx, y = oy + fy; const L = [62, 50, 40]; for (let i = 0; i < n; i++) { const l = L[i] * (fx < -40 || fx > 40 ? 0.86 : 1), cx = x + Math.sin(a) * l / 2, cy = y - Math.cos(a) * l / 2; plate(cx, cy, 30 - i * 3, l - 6, a); add(arcP(x, y, 9, 6, 0, Math.PI * 2, 12), 1.8); x += Math.sin(a) * l; y -= Math.cos(a) * l; } add(arcP(x, y + 3, 11, 8, Math.PI, Math.PI * 2, 10), 2.2); }
        // the thumb: two plates angled out
        { let x = ox - 84, y = oy + 120; const a = -0.95; for (let i = 0; i < 2; i++) { const l = 56 - i * 10, cx = x + Math.sin(a) * l / 2, cy = y - Math.cos(a) * l / 2; plate(cx, cy, 30, l - 6, a); add(arcP(x, y, 10, 7, 0, Math.PI * 2, 12), 1.8); x += Math.sin(a) * l; y -= Math.cos(a) * l; } }
        // hatching on the shadow side
        for (let i = 0; i < 9; i++) add(line([ox + 60 - i * 3, oy + 30 + i * 16], [ox + 80 - i * 2, oy + 22 + i * 16], 2), 1, "#8a8a86");
      }
      if (kind === "arm" || kind === "both") {
        const ox = kind === "both" ? 70 : 150, oy = kind === "both" ? 260 : 300, L = kind === "both" ? 420 : 640, k = L / 640;
        // the forearm shell: a long tapered tube in plates, the seam, the blade slot, the elbow joint, a cross-section
        add(wob([[ox, oy - 52 * k], [ox + L, oy - 34 * k]], 1), 2.8); add(wob([[ox, oy + 52 * k], [ox + L, oy + 34 * k]], 1), 2.8);
        add(arcP(ox, oy, 24 * k, 52 * k, Math.PI * 0.5, Math.PI * 1.5, 14), 2.8); add(arcP(ox + L, oy, 14 * k, 34 * k, -Math.PI * 0.5, Math.PI * 0.5, 12), 2.8);
        for (const u of [0.22, 0.48, 0.74]) add(arcP(ox + L * u, oy, 14 * k, lerp(52, 34, u) * k, -Math.PI * 0.5, Math.PI * 0.5, 10), 1.8);
        add(line([ox + 30 * k, oy - 6 * k], [ox + L - 30 * k, oy - 4 * k], 10), 1.4, "#7a7a76");
        add(wob([[ox + L * 0.3, oy - 20 * k], [ox + L * 0.95, oy - 14 * k], [ox + L * 0.95, oy - 8 * k], [ox + L * 0.3, oy - 12 * k], [ox + L * 0.3, oy - 20 * k]], 1), 2.2);
        add(arcP(ox - 40 * k, oy, 40 * k, 46 * k, 0, Math.PI * 2, 22), 2.4); add(arcP(ox - 40 * k, oy, 18 * k, 20 * k, 0, Math.PI * 2, 14), 1.6);
        // the cross-section sketch below, with a leader line
        const cx = ox + L * 0.55, cy = oy + 170 * k; add(arcP(cx, cy, 70 * k, 46 * k, 0, Math.PI * 2, 24), 2.4); add(arcP(cx, cy, 46 * k, 28 * k, 0, Math.PI * 2, 18), 1.6); add(arcP(cx + 10 * k, cy - 6 * k, 10 * k, 8 * k, 0, Math.PI * 2, 10), 1.6); add(line([cx, cy - 46 * k], [cx - 10 * k, oy + 40 * k], 4), 1, "#7a7a76");
        for (let i = 0; i < 12; i++) add(line([ox + 40 * k + i * 44 * k, oy + 40 * k], [ox + 60 * k + i * 44 * k, oy + 30 * k], 2), 1, "#8a8a86");
      }
      return S0.map((q) => { let len = 0; for (let i = 1; i < q.p.length; i++) len += Math.hypot(q.p[i][0] - q.p[i - 1][0], q.p[i][1] - q.p[i - 1][1]); return { ...q, len }; });
    }
    OBJ.notebook_page = {
      make(g, o, id) {
        const E = { id: sidE(id) + "nb" }, r = RE("nb" + (o.seed ?? id)), W = NB.W, Hh = NB.H;
        if (o.full && o.front !== false && o._stage && o._stage.front && g.parentNode !== o._stage.front) o._stage.front.appendChild(g); // the readable insert sits over the plate's occluders
        E.G = el("g", {}, g); const P = el("g", {}, E.G); E.P = P;
        if (o.full) el("rect", { x: -2000, y: -2000, width: 6000, height: 6000, fill: "#2a2522" }, P);
        el("rect", { x: -18, y: -14, width: W + 36, height: Hh + 30, rx: 10, fill: "#1d1f22", stroke: INKE, "stroke-width": 3 }, P); // the black cover behind the page
        el("rect", { x: 0, y: 0, width: W, height: Hh, rx: 4, fill: o.paper || "#f3eedf", stroke: "#8c8574", "stroke-width": 1.5 }, P);
        if (o.lines !== false) for (let y = 70; y < Hh - 20; y += 34) el("path", { d: `M24,${y}L${W - 24},${y}`, stroke: "#b7c7d6", "stroke-width": 1.1, opacity: 0.7 }, P);
        el("path", { d: `M80,10L80,${Hh - 10}`, stroke: "#d9a0a0", "stroke-width": 1.4, opacity: 0.7 }, P);
        for (let y = 30; y < Hh; y += 52) el("circle", { cx: -6, cy: y, r: 5, fill: "#2a2522", stroke: "#6c6c6c", "stroke-width": 1.4 }, P); // the spiral
        E.S = nbArt(o.art || "hand", r);
        E.paths = E.S.map((q) => { const pd = "M" + q.p.map((p) => f1(p[0]) + "," + f1(p[1])).join("L"); return el("path", { d: pd, fill: "none", stroke: q.c, "stroke-width": q.w, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.88, "stroke-dasharray": `${f1(q.len + 1)} ${f1(q.len + 1)}`, "stroke-dashoffset": 0 }, P); });
        E.total = E.S.reduce((a, q) => a + q.len, 0);
        if (o.text) { E.tx = el("text", { x: 120, y: Hh - 60, "font-family": "H2Hand, 'Segoe Print', 'Comic Sans MS', cursive", "font-size": 44, fill: "#2c2b29" }, P); E.tx.textContent = ""; }
        if (o.pencil !== false) { E.pen = el("g", { opacity: 0 }, P); el("path", { d: "M0,0 L14,-60 L34,-54 L16,4 Z", fill: "#e7b33a", stroke: INKE, "stroke-width": 2, "stroke-linejoin": "round" }, E.pen); el("path", { d: "M0,0 L5,-20 L14,-17 Z", fill: "#e9d2a6", stroke: INKE, "stroke-width": 1.4 }, E.pen); el("path", { d: "M0,0 L2,-7 L5,-6 Z", fill: "#3c3c3a" }, E.pen); el("path", { d: "M14,-60 L34,-54 L37,-66 L17,-72 Z", fill: "#e48a9a", stroke: INKE, "stroke-width": 2 }, E.pen); }
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const W = NB.W, Hh = NB.H;
        if (o.full) { const k = Math.min(1700 / W, 960 / Hh); E.P.setAttribute("transform", `translate(${f1(960 - (W * k) / 2)},${f1(540 - (Hh * k) / 2)}) scale(${f3(k)}) rotate(${f2(o.rot ?? -1.2)},${W / 2},${Hh / 2})`); }
        else { const k = (o.w ?? 300) / W; E.P.setAttribute("transform", `translate(${f1(o.x ?? 800)},${f1(o.y ?? 600)}) scale(${f3(k)}) rotate(${f2(o.rot ?? 0)})`); }
        const dr = o.draw, u = dr ? segE(t, dr[0], dr[1]) : 1; let left = E.total * u, pen = null;
        E.S.forEach((q, i) => { const shown = clamp(left, 0, q.len); left -= q.len; E.paths[i].setAttribute("stroke-dashoffset", f1(q.len + 1 - shown)); if (shown > 0 && shown < q.len) { let acc = 0; for (let j = 1; j < q.p.length; j++) { const l = Math.hypot(q.p[j][0] - q.p[j - 1][0], q.p[j][1] - q.p[j - 1][1]); if (acc + l >= shown) { const v = (shown - acc) / l; pen = [lerp(q.p[j - 1][0], q.p[j][0], v), lerp(q.p[j - 1][1], q.p[j][1], v)]; break; } acc += l; } } });
        if (E.tx) { const ta = o.textAt ?? (dr ? dr[1] + 0.5 : 0), n = Math.floor(Math.max(0, t - ta) * (o.cps ?? 13)), txt = String(o.text); E.tx.textContent = txt.slice(0, n); if (n > 0 && n < txt.length) { const w = n * 22; pen = [120 + w, Hh - 64]; } }
        if (E.pen) { if (pen) { E.pen.setAttribute("transform", `translate(${f1(pen[0])},${f1(pen[1])})`); E.pen.setAttribute("opacity", 1); } else E.pen.setAttribute("opacity", 0); }
      },
    };

    // ================================================================ painted_sun — a child's yellow sun painted on concrete (Nine's 2051 memory)
    // { x, y (centre), r (px, 80), rays? (12), color? ("#f2c230"), drips? (true), wall?: "#7d7a72" (a concrete patch behind it; false = none),
    //   faded? (0: 0..1), full? (true: the concrete fills the frame, drawn in the front layer — the memory insert), at? }
    OBJ.painted_sun = {
      make(g, o, id) {
        if (o.full && o.front !== false && o._stage && o._stage.front && g.parentNode !== o._stage.front) o._stage.front.appendChild(g);
        const E = { G: el("g", {}, g) }, r = RE("sun" + (o.seed ?? id)), R = o.r ?? 80, c = o.color || "#f2c230", n = o.rays ?? 12;
        if (o.wall !== false) { const ww = o.full ? 2400 : R * 5.2, wh = o.full ? 1500 : R * 4.4; el("rect", { x: -ww / 2, y: o.full ? -750 : -R * 2, width: ww, height: wh, fill: o.wall || "#7d7a72" }, E.G); if (o.full) for (let i = 0; i < 9; i++) el("path", { d: `M${f1(-1200 + r() * 2400)},${f1(-500 + r() * 1000)}l${f1(80 + r() * 260)},${f1((r() - 0.5) * 30)}`, stroke: "#66635b", "stroke-width": 3, opacity: 0.5 }, E.G); for (let i = 0; i < 14; i++) el("path", { d: `M${f1((r() - 0.5) * R * 5)},${f1((r() - 0.5) * R * 4)}l${f1(20 + r() * 50)},${f1((r() - 0.5) * 6)}`, stroke: "#6b685f", "stroke-width": 2, opacity: 0.6 }, E.G); }
        const G2 = el("g", { opacity: 1 - (o.faded ?? 0) * 0.6 }, E.G);
        let d = ""; for (let i = 0; i <= 28; i++) { const a = (i / 28) * 6.283, rr = R * (0.96 + (r() - 0.5) * 0.08); d += (i ? "L" : "M") + f1(Math.cos(a) * rr) + "," + f1(Math.sin(a) * rr); }
        el("path", { d: d + "Z", fill: c, stroke: "#c89414", "stroke-width": 3 }, G2);
        for (let i = 0; i < 7; i++) { const a = r() * 6.283, rr = R * (0.2 + r() * 0.6); el("path", { d: `M${f1(Math.cos(a) * rr - 18)},${f1(Math.sin(a) * rr)}q18,-6 36,0`, stroke: "#ffe27a", "stroke-width": 5, fill: "none", "stroke-linecap": "round", opacity: 0.7 }, G2); }
        for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + (r() - 0.5) * 0.15, r0 = R * 1.18, r1 = R * (1.55 + r() * 0.35); el("path", { d: `M${f1(Math.cos(a) * r0)},${f1(Math.sin(a) * r0)}L${f1(Math.cos(a) * r1)},${f1(Math.sin(a) * r1)}`, stroke: c, "stroke-width": f1(R * (0.13 + r() * 0.05)), "stroke-linecap": "round" }, G2); }
        if (o.drips !== false) for (let i = 0; i < 5; i++) { const x = (r() - 0.5) * R * 1.4, y0 = Math.sqrt(Math.max(0, R * R - x * x)) * 0.95, L = R * (0.2 + r() * 0.6); el("path", { d: `M${f1(x)},${f1(y0)}l0,${f1(L)}`, stroke: c, "stroke-width": f1(R * 0.05), "stroke-linecap": "round" }, G2); el("circle", { cx: f1(x), cy: f1(y0 + L), r: f1(R * 0.04), fill: c }, G2); }
        return E;
      },
      draw(E, o, t, on) { E.G.setAttribute("transform", `translate(${f1(o.x ?? 960)},${f1(o.y ?? 540)})`); E.G.setAttribute("opacity", on ? 1 : 0); },
    };

    // ================================================================ drone_swarm `into.hole` / `into.behind` — vanish BEHIND the painted mouth
    // into: { point, r?, at?, hole?: poly (the tunnel opening as painted: a member that has come within `r` of the point is drawn only INSIDE
    //   it — the portal round the arch hides it — and darkens into the tunnel instead of fading in the air), behind?: poly (the hill / portal
    //   face in front of the tunnel, side views: a member within `r` is hidden where it overlaps it), dark? (0.85: how dark at the point) }
    if (OBJ.drone && !OBJ.drone.__e) {
      const d0 = OBJ.drone;
      OBJ.drone = {
        ...d0,
        draw: (E, o, t, on, S) => {
          d0.draw(E, o, t, on, S);
          const IN = o._sw && o._sw.sw && o._sw.sw.into; if (!IN || !(IN.hole || IN.behind) || !E || !E.G) return;
          if (!E._eClip) { const id = sidE((o.id || "dr") + "_" + Math.round((o._sw.ph || 0) * 1e6)) + "ih", defs = el("defs", {}, E.G.parentNode || E.G); const cp = el("clipPath", { id, clipPathUnits: "userSpaceOnUse" }, defs); E._eClipP = el("path", { "clip-rule": "evenodd", d: IN.hole ? polyD(IN.hole) : `M-4000,-4000H6000V6000H-4000Z ${polyD(IN.behind)}` }, cp); E._eClip = id; }
          const st = typeof OBJ.drone.pos === "function" ? OBJ.drone.pos(o, t, S) : null, P = st ? [st.x, st.y] : null;
          const d = P ? Math.hypot(P[0] - IN.point[0], P[1] - IN.point[1]) : 1e9, near = d < (IN.r ?? 320) * (IN.clipK ?? 0.7);
          const tgt = [E.G, E.FX].filter(Boolean);
          for (const g of tgt) { if (near) g.setAttribute("clip-path", `url(#${E._eClip})`); else g.removeAttribute("clip-path"); }
          if (near) { const k = clamp(d / ((IN.r ?? 320) * 0.7), 0, 1), dk = (IN.dark ?? 0.85) * (1 - k); E.G.setAttribute("opacity", 1); E.G.style.filter = dk > 0.02 ? `brightness(${f2(1 - dk)})` : ""; }
          else if (E.G.style) E.G.style.filter = "";
        },
      };
      Object.defineProperty(OBJ.drone, "__e", { value: true, enumerable: false });
    }

    // ================================================================ hooks at the end of mountShot (called from the end of mountShot)
    const isMachineE = (A) => !!(A && A.spec && (A.spec.body || []).some((b) => b && (b.type === "machine_shell" || b.type === "machine_face")) && !(A.spec.body || []).some((b) => b && b.type === "security_robot"));
    let nE = 0;
    Object.defineProperty(OBJ, "__sp01Epost", { enumerable: false, value: (S) => {
      // (1) a bullet hit on Nine: machine_hit (sparks + white chips) instead of the dry body puff
      const mach = new Set(S.list.filter(isMachineE).map((A) => A.key));
      if (mach.size) for (let i = S.objs.length - 1; i >= 0; i--) { const ob = S.objs[i], o = ob.o; if (o.type === "bullet_hit" && o.actor && mach.has(o.actor) && (o.kind || "body") === "body" && !o._e) { if (ob.g && ob.g.parentNode) ob.g.parentNode.removeChild(ob.g); S.objs.splice(i, 1); const n = { type: "machine_hit", actor: o.actor, pt: o.pt || "chest", at: Array.isArray(o.at) ? o.at : [o.at ?? 0], seed: `${S.shot.id}${nE}`, _e: 1 }; n._stage = S; const g = el("g", {}, S.front); S.objs.push({ o: n, g, E: OBJ.machine_hit.make(g, n, `${S.shot.id}mh${nE++}`), sortable: false }); } }
      // (2) water_surge `kill: [actor keys]` → a fold-down step when the light front reaches each one's feet (standing in the water)
      for (const ob of S.objs) { const o = ob.o; if (o.type !== "water_surge" || !Array.isArray(o.kill)) continue; for (const k of o.kill) { const A = S.actors[k]; if (!A) continue; const p = posBefore(A, o.at ?? 0), tk = surgeT(o, p); if (tk == null) continue; (A.do ||= []).push({ t: tk, jolt: { lean: 6, dur: 0.25 } }, { t: tk + 0.14, down: { style: "fold", dur: 0.7 } }); A.do.sort((a, b) => a.t - b.t); } }
    } });
  }
  // ---- H2-SP01 engine pass E END (stage)