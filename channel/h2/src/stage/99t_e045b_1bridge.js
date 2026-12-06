  // ================================================================ H2-E045 ENGINE PASS B · 1 · SUSPENSION BRIDGE (stage, 2026-12-05, no motion level)
  // Guide: pipeline/h2/guide/set-pieces.md "suspension_bridge (H2-E045 pass B)". OPT-IN: a new object type; nothing else changes.
  //   OBJ suspension_bridge { id, near: [[xL, yL], [xR, yR]] (deck edges at the near anchor, stage px), far: [[xL, yL], [xR, yR]] (at the far
  //     anchor), len? (m, 80), width? (m, 2), mpx? (px per metre at the near end: default the plate scale there, else near width / width),
  //     depth? (far / near distance ratio: default near width / far width), towers?: true | false | { h (m above the deck, 4.5) }, low? (m:
  //     the main cables' height above the deck mid-span, 1.1), hang? (m between hangers, 2.5), planks? (m between plank lines, 0.6),
  //     sag? (m: the deck's sag mid-span at rest, 1.2), loadSag? (m more when full, 2.4), load?: 0..1 | [[t, v]] (default 0.5 with riders
  //     on it, else 0), sway?: m | [[t, m]] (side sway mid-span, 0.25 + 0.2 × load), period? (s, 3.2), snap?: [{ at, side: "L" | "R", u? (0.02:
  //     where along the cable it parts, 0 = near tower … 1 = far) }], roll? (deg the deck rolls toward a snapped side, 70), fall?: t (the
  //     deck drops with everything on it; the other cable goes too — default = the second snap), gorge? (y: riders / deck vanish below,
  //     1180), cover?: "<plate>" | { plate, poly? } (the twin plate with the gorge empty, drawn under everything in the back layer: the
  //     painted bridge is replaced by the code one), color? (deck "#7d6143"), steel? ("#2b3236"), railsFront?: true (the near cable +
  //     hangers drawn over the figures), seed? }
  //   Riders: a crowd with `on: "<bridge id>"` (members stand / walk where placed on the deck; they sway / sag / roll with it, slide off the
  //   low side past ~20° of roll and fall into the gorge, tumbling), a `crowd_sea` with `ride: "<bridge id>"` (its quad = the deck; the packed far dead go
  //   with it), an actor `ride: "<bridge id>", seat: u | "deck:u" | { u, w (m across, 0 = centre) } | [[t, u], …] (moved along the deck)`.
  //   H2Stage.E045B.bridge = { state(o, t, S), move(o, S, [x, y], t, key) → { p, rot, gone }, snaps(o), fallAt(o) } for the sea / events.
  {
    const E45 = (window.H2Stage && window.H2Stage.E045B) || {};
    if (window.H2Stage) window.H2Stage.E045B = E45;
    const f1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), f3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const hid = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const kv = (k, t, d0) => { if (k == null) return d0; if (typeof k === "number") return k; if (!Array.isArray(k) || !k.length) return d0; if (t <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], (t - k[i][0]) / Math.max(1e-6, k[i + 1][0] - k[i][0])); return k[k.length - 1][1]; };
    const P2 = (p) => `${f1(p[0])},${f1(p[1])}`;
    const hz = (s) => (hash(String(s)) % 100003) / 100003;
    const G0 = 9.8;

    // ---------------------------------------------------------------- geometry (perspective-correct along the span)
    function geo(o, S) {
      if (o._g45 && o._g45.S === S) return o._g45;
      const [nL, nR] = o.near, [fL, fR] = o.far, W = o.width ?? 2, Lm = o.len ?? 80;
      const wN = Math.max(1, Math.hypot(nR[0] - nL[0], nR[1] - nL[1])), wF = Math.max(1, Math.hypot(fR[0] - fL[0], fR[1] - fL[1]));
      const r = Math.max(1, o.depth ?? wN / wF), nM = [(nL[0] + nR[0]) / 2, (nL[1] + nR[1]) / 2];
      let mpx = o.mpx;
      if (!(mpx > 0)) { const pm = S && S.plate ? plateMeta(S.plate) : {}; if (pm && (pm.ground || pm.grounds)) { try { mpx = 100 * scaleAt(S.plate, nM[1], nM[0]) / 1.75; } catch (e) { mpx = 0; } } if (!(mpx > 0)) mpx = wN / W; }
      return hid(o, "_g45", { S, nL, nR, fL, fR, W, Lm, r, mpx, Ht: (o.towers && o.towers.h) || 4.5, low: o.low ?? 1.1 });
    }
    const kU = (G, u) => 1 / (1 + u * (G.r - 1)); // size at u relative to the near end
    const sU = (G, u) => u * G.r * kU(G, u); // world fraction → screen fraction
    const uS = (G, s) => s / Math.max(1e-6, G.r - s * (G.r - 1)); // screen fraction → world fraction
    function frame(G, u) { const s = sU(G, u), L = [lerp(G.nL[0], G.fL[0], s), lerp(G.nL[1], G.fL[1], s)], R = [lerp(G.nR[0], G.fR[0], s), lerp(G.nR[1], G.fR[1], s)]; return { M: [(L[0] + R[0]) / 2, (L[1] + R[1]) / 2], A: [(R[0] - L[0]) / G.W, (R[1] - L[1]) / G.W], V: G.mpx * kU(G, u) }; }

    // ---------------------------------------------------------------- the state at t (all seek-safe, pure functions of t)
    function snaps(o) { const L = (Array.isArray(o.snap) ? o.snap : o.snap ? [o.snap] : []).filter((q) => q && Number.isFinite(q.at)).map((q) => ({ at: q.at, side: q.side === "R" ? "R" : "L", u: clamp(q.u ?? 0.02, 0, 0.98) })).sort((a, b) => a.at - b.at); const out = []; for (const q of L) if (!out.some((x) => x.side === q.side)) out.push(q); return out; }
    function fallAt(o) { if (Number.isFinite(o.fall)) return o.fall; const L = snaps(o); return L.length >= 2 ? L[1].at : null; }
    function riders(o, S) { if (o._rd45 != null) return o._rd45; const id = o.id; const n = id && S ? (S.crowds || []).some((c) => c.C.on === id) || (S.objs || []).some((q) => q.o.type === "crowd_sea" && q.o.ride === id) || (S.list || []).some((A) => A.ride === id) : false; return hid(o, "_rd45", !!n); }
    const ROLL_D = 0.95;
    function state(o, t, S) {
      const G = geo(o, S), sn = snaps(o), tf = fallAt(o), first = sn[0] || null;
      const load = clamp(kv(o.load, t, riders(o, S) ? 0.5 : 0), 0, 1), amp = kv(o.sway, t, 0.25 + 0.2 * load), per = o.period ?? 3.2;
      const sag = (o.sag ?? 1.2) + load * (o.loadSag ?? 2.4);
      let th = 0, side = first ? first.side : "L"; const thMax = o.roll ?? 70;
      if (first && t >= first.at) { const tau = t - first.at, x = Math.min(1, tau / ROLL_D); th = thMax * (1 - Math.pow(1 - x, 3)) + (tau > ROLL_D ? thMax * 0.06 * Math.exp(-3 * (tau - ROLL_D)) * Math.sin(9 * (tau - ROLL_D)) : 0); }
      const tauF = tf != null && t >= tf ? t - tf : -1;
      if (tauF > 0) th = Math.min(thMax + 40, th + tauF * 50);
      // after the first snap the sway dies into the roll; while falling there is no sway
      const swayK = first && t >= first.at ? Math.exp(-2 * (t - first.at)) : 1;
      return { G, t, load, amp: amp * swayK, per, sag, th, side, first, tf, tauF, sn };
    }
    const REST = (o, S) => ({ G: geo(o, S), t: 0, load: 0, amp: 0, per: 3.2, sag: o.sag ?? 1.2, th: 0, side: "L", first: null, tf: null, tauF: -1, sn: [] });
    const prof = (u) => Math.min(1, 1.6 * Math.sin(Math.PI * clamp(u, 0, 1)));
    const dropM = (St, u) => { if (St.tauF <= 0) return 0; const f = lerp(0.08 + 0.92 * Math.pow(Math.sin(Math.PI * clamp(u, 0, 1)), 0.6), 1, sm((St.tauF - 1.1) / 1.4)); return 0.5 * G0 * St.tauF * St.tauF * f; };
    // a deck point (u along, w across in m from the centre, h above the deck in m) → stage px
    function deckPt(St, u, w, h) {
      const G = St.G, F = frame(G, u), pr = prof(u), th = St.th * pr * D2R, sg = St.side === "L" ? 1 : -1, wp = sg * G.W / 2;
      const dw = w - wp, up = h * Math.cos(th) + sg * dw * Math.sin(th), ac = dw * Math.cos(th) - sg * h * Math.sin(th);
      const sw = St.amp ? St.amp * Math.sin(Math.PI * u) * (Math.sin((2 * Math.PI * St.t) / St.per) + 0.25 * Math.sin((4.3 * Math.PI * St.t) / St.per + 1.3)) : 0;
      const bob = St.amp ? 0.12 * St.amp * Math.sin(Math.PI * u) * Math.sin(2 * Math.PI * St.t / 1.7 + u * 3) : 0;
      const across = wp + ac + sw, upTot = up - St.sag * 4 * u * (1 - u) + bob - dropM(St, u);
      return [F.M[0] + F.A[0] * across, F.M[1] + F.A[1] * across - F.V * upTot];
    }
    // the main cable of one side (u in 0..1) — intact, or snapped: whipping and dropping with the deck edge
    function cablePt(St, sideK, u) {
      const G = St.G, w = sideK === "L" ? -G.W / 2 : G.W / 2, hC = G.low + (G.Ht - G.low) * Math.pow(2 * u - 1, 2);
      const sn = St.sn.find((q) => q.side === sideK), tSn = sn ? sn.at : St.tf != null && (!St.first || St.side !== sideK) ? St.tf : null;
      const intact = deckPtCable(St, u, w, hC);
      if (tSn == null || St.t < tSn) return intact;
      const us = sn ? sn.u : 0.02, tau = St.t - tSn;
      if (u < us) { // the stub on the near tower: hangs down from the tower top, swinging
        const top = deckPtCable(REST0(St), 0, w, G.Ht), F = frame(G, 0), len = Math.max(1.5, us * G.Lm) * (u / Math.max(1e-3, us)), sw = Math.sin(tau * 5) * Math.exp(-tau * 0.8);
        return [top[0] + F.A[0] * len * 0.5 * sw, top[1] + F.V * len * sm(tau / 0.4)];
      }
      const v = (u - us) / Math.max(1e-3, 1 - us), edge = deckPt(St, u, w, 0), k = sm(tau / 0.55);
      const slack = [edge[0], edge[1] + frame(G, u).V * (1.2 + 4 * Math.sin(Math.PI * v))];
      const whip = 2.8 * Math.exp(-2.4 * tau) * Math.sin(15 * tau - 9 * v) * (1 - v) * frame(G, u).V;
      return [lerp(intact[0], slack[0], k), lerp(intact[1], slack[1], k) - whip];
    }
    function REST0(St) { return { ...St, amp: 0, th: 0, tauF: -1, sag: 0 }; }
    // the cable rides the deck's sag / sway / drop, but not its roll (it carries the deck)
    function deckPtCable(St, u, w, h) { const S2 = { ...St, th: 0 }; return deckPt(S2, u, w, h); }

    // ---------------------------------------------------------------- riders: a stage point on the deck now
    function invert(G, p) { // bilinear inverse of the rest quad (near L, near R, far R, far L) → [screen fraction s, across fraction b]
      const X = (aa, bb) => [lerp(lerp(G.nL[0], G.nR[0], bb), lerp(G.fL[0], G.fR[0], bb), aa), lerp(lerp(G.nL[1], G.nR[1], bb), lerp(G.fL[1], G.fR[1], bb), aa)];
      // pass C (2026-12-06): start from the nearest grid point — from (0.5, 0.5) Newton left a long thin deck seen end-on (MK2) and the rider
      // fell as NaN (gone off screen mid-fall / a crowd rider drawn at 0,0)
      let a = 0.5, b = 0.5, best = Infinity;
      for (let ia = 0; ia <= 20; ia++) for (let ib = -5; ib <= 15; ib++) { const q = X(ia / 20, ib / 10), d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; if (d < best) { best = d; a = ia / 20; b = ib / 10; } }
      for (let i = 0; i < 12; i++) {
        const q = X(a, b), qa = X(a + 1e-3, b), qb = X(a, b + 1e-3), J = [(qa[0] - q[0]) / 1e-3, (qa[1] - q[1]) / 1e-3, (qb[0] - q[0]) / 1e-3, (qb[1] - q[1]) / 1e-3];
        const det = J[0] * J[3] - J[2] * J[1]; if (Math.abs(det) < 1e-9) break;
        const ex = p[0] - q[0], ey = p[1] - q[1]; a += (J[3] * ex - J[2] * ey) / det; b += (-J[1] * ex + J[0] * ey) / det;
      }
      return [clamp(a, 0, 1), clamp(b, -0.5, 1.5)];
    }
    function move(o, S, p, t, key, cache) {
      const St = state(o, t, S), G = St.G, R0 = REST(o, S), [s, b] = (cache && cache._inv45) || (cache ? hid(cache, "_inv45", invert(G, p)) : invert(G, p)), u = uS(G, s), w = (b - 0.5) * G.W;
      const base0 = deckPt(R0, u, w, 0), off = [p[0] - base0[0], p[1] - base0[1]], h1 = hz(key), thMax = o.roll ?? 70, sg = St.side === "L" ? 1 : -1;
      const upV = (S2, ww) => { const a0 = deckPt(S2, u, ww, 0), a1 = deckPt(S2, u, ww, 1); return Math.atan2(a1[0] - a0[0], -(a1[1] - a0[1])) / D2R; };
      const rot0 = upV(R0, w);
      let ww = w, tumble = 0, free = null;
      if (St.first && t >= St.first.at) {
        const deg = 18 + h1 * 14, y = deg / Math.max(1e-6, thMax * prof(u));
        if (y < 1) {
          const tc = St.first.at + (1 - Math.cbrt(1 - y)) * ROLL_D, dt = t - tc;
          if (dt > 0) {
            const acc = 3.2 + h1 * 2, d = 0.5 * acc * dt * dt, edgeD = Math.max(0.02, G.W / 2 + sg * w + 0.15); // metres to the low edge (pass C: never < 0 → no NaN fall)
            if (d < edgeD) ww = w - sg * d;
            else { const te = tc + Math.sqrt((2 * edgeD) / acc); free = { te, v: acc * (te - tc) }; ww = -sg * (G.W / 2 + 0.15); }
          }
        }
      }
      let q;
      if (free) { // off the deck: from the low edge where it left, falling, drifting out
        const Se = state(o, free.te, S), e = deckPt(Se, u, ww, 0), F = frame(G, u), dt = t - free.te, out = -sg * free.v * dt * 0.6, dn = 0.5 * G0 * dt * dt;
        q = [e[0] + F.A[0] * out, e[1] + F.A[1] * out + F.V * dn]; tumble = (h1 < 0.5 ? -1 : 1) * Math.min(220, dt * 300);
      } else { q = deckPt(St, u, ww, 0); if (St.tauF > 0.35) tumble = (h1 < 0.5 ? -1 : 1) * Math.min(160, (St.tauF - 0.35) * 160 * (0.5 + h1)); }
      const rot = (free ? upV(state(o, free.te, S), ww) : upV(St, ww)) - rot0 + tumble, P = [q[0] + off[0], q[1] + off[1]], gorge = o.gorge ?? 1180;
      return { p: P, rot, gone: P[1] > gorge, fading: P[1] > gorge - 40 ? clamp((gorge - P[1]) / 40, 0, 1) : 1, u, w: ww, s: (G.mpx * kU(G, u) * 1.75) / 100 };
    }
    E45.bridge = { geo, state, move, snaps, fallAt, deckPt, cablePt };

    // ---------------------------------------------------------------- draw
    const P = (parent, attrs) => el("path", Object.assign({ fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round" }, attrs || {}), parent);
    // H2-E045 pass F (look3 45:26–45:51, motion ≥ 55): the towers were flat grey code boxes. Now weathered timber: each post a lit front face +
    // a darker side face, a cap block, two grain lines and an iron band under the top; the cross beam with its shadowed underside.
    const tw55Make = (parent) => { const g = el("g", {}, parent); return { side: P(g, { fill: "#3f2d1f", stroke: INK }), face: P(g, { fill: "#6e5238", stroke: INK }), grain: P(g, { stroke: "#3a2a1c", opacity: 0.75 }), band: P(g, { stroke: "#23262a" }), cap: P(g, { fill: "#4f3a28", stroke: INK }) }; };
    const tw55Draw = (T, R0, G, u, W2, lw) => {
      const F = frame(G, u), pw = 0.14 * F.V, sd = 0.75 * pw, sk = -0.3 * pw, Q = (pts) => "M" + pts.map(P2).join(" L") + " Z ";
      let face = "", side = "", grain = "", band = "", cap = "";
      for (const w of [-W2, W2]) {
        const a = deckPt(R0, u, w, -0.6), b = deckPt(R0, u, w, G.Ht + 0.3);
        face += Q([[a[0] - pw, a[1]], [b[0] - pw, b[1]], [b[0] + pw, b[1]], [a[0] + pw, a[1]]]);
        side += Q([[a[0] + pw, a[1]], [b[0] + pw, b[1]], [b[0] + pw + sd, b[1] + sk], [a[0] + pw + sd, a[1] + sk]]);
        for (const fx of [-0.42, 0.3]) { const x0 = a[0] + fx * pw, x1 = b[0] + fx * pw, my = (a[1] + b[1]) / 2; grain += `M${P2([x0, a[1] - 0.15 * (a[1] - b[1])])} Q${P2([(x0 + x1) / 2 + 0.18 * pw * Math.sign(fx), my])} ${P2([x1, b[1] + 0.25 * (a[1] - b[1])])} `; }
        const by = b[1] + 1.6 * pw; band += `M${P2([b[0] - pw, by])} L${P2([b[0] + pw + sd, by + sk])} `;
        cap += Q([[b[0] - 1.3 * pw, b[1]], [b[0] - 1.1 * pw, b[1] - 0.7 * pw], [b[0] + 1.1 * pw + sd, b[1] - 0.7 * pw + sk], [b[0] + 1.3 * pw + sd, b[1] + sk]]);
      }
      const c0 = deckPt(R0, u, -W2, G.Ht), c1 = deckPt(R0, u, W2, G.Ht), bw = 0.8 * pw;
      side += Q([[c0[0], c0[1] + bw], [c1[0], c1[1] + bw], [c1[0], c1[1] + 1.7 * bw], [c0[0], c0[1] + 1.7 * bw]]);
      face += Q([[c0[0], c0[1] - bw], [c1[0], c1[1] - bw], [c1[0], c1[1] + bw], [c0[0], c0[1] + bw]]);
      grain += `M${P2([c0[0], c0[1] - 0.1 * bw])} L${P2([c1[0], c1[1] - 0.1 * bw])} `;
      T.face.setAttribute("d", face); T.side.setAttribute("d", side); T.grain.setAttribute("d", grain); T.band.setAttribute("d", band); T.cap.setAttribute("d", cap);
      const k = lw(1.3); T.face.setAttribute("stroke-width", k); T.side.setAttribute("stroke-width", k); T.cap.setAttribute("stroke-width", k); T.grain.setAttribute("stroke-width", lw(0.6)); T.band.setAttribute("stroke-width", lw(1.6));
    };
    OBJ.suspension_bridge = {
      make(g, o, id) {
        const S = o._stage, E = { G: el("g", {}, g), uid: String(id).replace(/[^a-zA-Z0-9_-]/g, "") + "sb" }, steel = o.steel || "#2b3236", wood = o.color || "#7d6143";
        if (o.cover && S && S.back) {
          const C = typeof o.cover === "string" ? { plate: o.cover } : o.cover, cg = el("g", {}, null);
          if (C.poly && C.poly.length > 2) { const d = el("defs", {}, cg), cp = el("clipPath", { id: E.uid + "cv" }, d); el("path", { d: polyD(C.poly) }, cp); cg.setAttribute("clip-path", `url(#${E.uid}cv)`); }
          plateImage(S, cg, {}, C.plate); S.back.insertBefore(cg, S.back.firstChild); E.cov = cg;
        }
        const defs = el("defs", {}, E.G), cr = el("clipPath", { id: E.uid + "gz" }, defs); el("rect", { x: -4000, y: -4000, width: 10000, height: 4000 + (o.gorge ?? 1180) }, cr);
        E.W = el("g", { "clip-path": `url(#${E.uid}gz)` }, E.G);
        E.towF = P(E.W, { fill: "#4b5257", stroke: INK, "stroke-width": 1.4 });
        if (S && S.m55) E.t55F = tw55Make(E.W); // H2-E045 pass F: drawn timber towers (motion ≥ 55)
        E.cabF = P(E.W, { stroke: steel, "stroke-width": 1.6 }); E.hanF = P(E.W, { stroke: steel, "stroke-width": 0.9, opacity: 0.85 });
        E.side = P(E.W, { fill: "#3a2d22", stroke: INK, "stroke-width": 1.1 });
        E.deck = P(E.W, { fill: wood, stroke: INK, "stroke-width": 1.4 });
        E.plank = P(E.W, { stroke: "#4f3b29", "stroke-width": 0.8 });
        E.edge = P(E.W, { stroke: steel, "stroke-width": 1.4 });
        E.nearG = el("g", {}, E.W);
        if (o.railsFront && S && S.front) { E.nearG = el("g", { "clip-path": `url(#${E.uid}gz)` }, null); S.front.appendChild(E.nearG); }
        E.cabN = P(E.nearG, { stroke: steel, "stroke-width": 2.2 }); E.hanN = P(E.nearG, { stroke: steel, "stroke-width": 1.1 });
        E.towN = P(E.nearG, { fill: "#4b5257", stroke: INK, "stroke-width": 1.6 });
        if (S && S.m55) E.t55N = tw55Make(E.nearG);
        E.spark = P(E.G, { stroke: "#ffe27a", "stroke-width": 2.2 }); E.flash = P(E.G, { fill: "#fff8dc", stroke: "none", opacity: 0.85 });
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; const vis = on ? 1 : 0; E.G.setAttribute("opacity", vis); if (E.nearG && E.nearG.parentNode !== E.W) E.nearG.setAttribute("opacity", vis); if (E.cov) E.cov.setAttribute("opacity", vis);
        if (!on || !S) return;
        const St = state(o, t, S), G = St.G, N = 64, W2 = G.W / 2;
        // which side is nearer the camera: the one lower on screen mid-span
        const nearK = deckPt(REST(o, S), 0.5, -W2, 0)[1] > deckPt(REST(o, S), 0.5, W2, 0)[1] ? "L" : "R", farK = nearK === "L" ? "R" : "L", wN = nearK === "L" ? -W2 : W2;
        const us = Array.from({ length: N + 1 }, (_, i) => uS(G, i / N)); // even on screen
        // deck top (one quad per segment: it twists when it rolls) + the near side face
        let dk = "", sd = "", ed = "";
        for (let i = 0; i < N; i++) {
          const a = us[i], b = us[i + 1], aL = deckPt(St, a, -W2, 0), aR = deckPt(St, a, W2, 0), bL = deckPt(St, b, -W2, 0), bR = deckPt(St, b, W2, 0);
          dk += `M${P2(aL)} L${P2(bL)} L${P2(bR)} L${P2(aR)} Z `;
          const aN = deckPt(St, a, wN, 0), bN = deckPt(St, b, wN, 0), aD = deckPt(St, a, wN, -0.3), bD = deckPt(St, b, wN, -0.3);
          sd += `M${P2(aN)} L${P2(bN)} L${P2(bD)} L${P2(aD)} Z `;
        }
        ed = "M" + us.map((u) => P2(deckPt(St, u, -W2, 0))).join(" L") + " M" + us.map((u) => P2(deckPt(St, u, W2, 0))).join(" L");
        E.deck.setAttribute("d", dk); E.side.setAttribute("d", sd); E.edge.setAttribute("d", ed);
        let pl = ""; const pm = o.planks ?? 0.6; let lastY = null;
        for (let m = pm; m < G.Lm - pm * 0.5; m += pm) { const u = m / G.Lm, a = deckPt(St, u, -W2, 0), b = deckPt(St, u, W2, 0), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (lastY && Math.hypot(c[0] - lastY[0], c[1] - lastY[1]) < 2.4) continue; lastY = c; pl += `M${P2(a)} L${P2(b)} `; }
        E.plank.setAttribute("d", pl);
        const lw = (base) => f1(Math.max(0.6, base * G.mpx / 40));
        E.deck.setAttribute("stroke-width", lw(1.4)); E.plank.setAttribute("stroke-width", lw(0.7)); E.edge.setAttribute("stroke-width", lw(1.4));
        // main cables + hangers per side (sampled finer near the snapped end so the whip reads)
        const cab = (k) => { let d = ""; const sn = St.sn.find((q) => q.side === k), cut = sn && t >= sn.at ? sn.u : null; const U = us; if (cut == null) d = "M" + U.map((u) => P2(cablePt(St, k, u))).join(" L"); else { const A = U.filter((u) => u < cut).concat([cut - 1e-4]), B = [cut + 1e-4].concat(U.filter((u) => u > cut)); if (A.length > 1) d += "M" + A.map((u) => P2(cablePt(St, k, u))).join(" L") + " "; d += "M" + B.map((u) => P2(cablePt(St, k, u))).join(" L"); } return d; };
        const han = (k) => { let d = ""; const w = k === "L" ? -W2 : W2, hs = o.hang ?? 2.5; let last = null; for (let m = hs; m < G.Lm - hs * 0.5; m += hs) { const u = m / G.Lm, c = cablePt(St, k, u), e = deckPt(St, u, w, 0); if (last && Math.hypot(e[0] - last[0], e[1] - last[1]) < 3) continue; last = e; d += `M${P2(c)} L${P2(e)} `; } return d; };
        E.cabF.setAttribute("d", cab(farK)); E.hanF.setAttribute("d", han(farK)); E.cabN.setAttribute("d", cab(nearK)); E.hanN.setAttribute("d", han(nearK));
        E.cabF.setAttribute("stroke-width", lw(1.6)); E.cabN.setAttribute("stroke-width", lw(2.2)); E.hanF.setAttribute("stroke-width", lw(0.8)); E.hanN.setAttribute("stroke-width", lw(1));
        // towers: two posts + a cross beam at each end (fixed)
        if (o.towers !== false) {
          const R0 = REST0({ ...St, sn: [] }), tw = (u) => { const F = frame(G, u), pw = 0.14 * F.V; let d = ""; for (const w of [-W2, W2]) { const a = deckPt(R0, u, w, -0.6), b = deckPt(R0, u, w, G.Ht + 0.3); d += `M${f1(a[0] - pw)},${f1(a[1])} L${f1(b[0] - pw)},${f1(b[1])} L${f1(b[0] + pw)},${f1(b[1])} L${f1(a[0] + pw)},${f1(a[1])} Z `; } const c0 = deckPt(R0, u, -W2, G.Ht), c1 = deckPt(R0, u, W2, G.Ht); d += `M${f1(c0[0])},${f1(c0[1] - pw)} L${f1(c1[0])},${f1(c1[1] - pw)} L${f1(c1[0])},${f1(c1[1] + pw)} L${f1(c0[0])},${f1(c0[1] + pw)} Z`; return d; };
          if (E.t55F) { tw55Draw(E.t55F, R0, G, 1, W2, lw); tw55Draw(E.t55N, R0, G, 0, W2, lw); E.towF.setAttribute("d", ""); E.towN.setAttribute("d", ""); }
          else { E.towF.setAttribute("d", tw(1)); E.towN.setAttribute("d", tw(0)); }
        }
        // sparks + a white flash where a cable parts (0.35 s)
        let sp = "", fl = "";
        const evs = St.sn.slice(); if (St.tf != null && St.sn.length < 2) for (const k of ["L", "R"]) if (!St.sn.some((q) => q.side === k)) evs.push({ at: St.tf, side: k, u: 0.02 });
        for (const q of evs) { const a = t - q.at; if (a < 0 || a > 0.35) continue; const c = cablePt({ ...St, t: q.at - 1e-3, sn: [] }, q.side, q.u), R = frame(G, q.u).V; for (let i = 0; i < 10; i++) { const an = i * 0.63 + hz(o.id + q.side) * 6, r0 = R * (0.2 + a * 4), r1 = r0 + R * (0.6 + 0.5 * ((i * 0.37) % 1)) * (1 - a / 0.35); sp += `M${f1(c[0] + Math.cos(an) * r0)},${f1(c[1] + Math.sin(an) * r0)} L${f1(c[0] + Math.cos(an) * r1)},${f1(c[1] + Math.sin(an) * r1)} `; } if (a < 0.12) { const rr = R * (0.25 + a * 2.5); fl += `M${f1(c[0] - rr)},${f1(c[1])} a${f1(rr)},${f1(rr)} 0 1,0 ${f1(2 * rr)},0 a${f1(rr)},${f1(rr)} 0 1,0 ${f1(-2 * rr)},0 Z `; } }
        E.spark.setAttribute("d", sp); E.flash.setAttribute("d", fl); E.spark.setAttribute("stroke-width", lw(2));
        // crowd riders (`on: id`): read where each member stands now, put it on the moving deck (bridge_span's way)
        for (const c of S.crowds || []) {
          if (c.C.on !== o.id) continue;
          c.m.forEach((m, i) => {
            const tr = m.F.g.getAttribute("transform") || "", mm = /translate\(([-\d.]+),([-\d.]+)\)/.exec(tr); if (!mm) return;
            const R = move(o, S, [+mm[1], +mm[2]], t, `${o.id}c${i}`);
            m.F.g.setAttribute("transform", tr.replace(/translate\([^)]+\)/, `translate(${f1(R.p[0])},${f1(R.p[1])}) rotate(${f1(R.rot)})`));
            if (R.fading < 1) m.F.g.setAttribute("opacity", f3(R.gone ? 0 : R.fading));
            m.cy45 = R.p[1];
          });
        }
      },
      // actor `ride: "<bridge id>"`, seat: u | "deck:u" | { u, w } | [[t, u], …]
      seat(o, seat, t, S) {
        S = S || o._stage; const G = geo(o, S), R0 = REST(o, S);
        let u = 0.5, w = 0;
        if (Array.isArray(seat)) u = kv(seat, t, 0.5); else if (seat && typeof seat === "object") { u = seat.u ?? 0.5; w = seat.w ?? 0; } else if (seat != null) u = +String(seat).replace(/^deck:/, "") || 0.5;
        u = clamp(u, 0, 1);
        const p0 = deckPt(R0, u, w, 0), R = move(o, S, p0, t, `${o.id}a${String(JSON.stringify(seat)).length}${u.toFixed(2)}`);
        if (R.gone) return { x: NaN, y: NaN };
        return { x: R.p[0], y: R.p[1], s: R.s, face: 1, z: R.p[1], rot: R.rot || 0 };
      },
      point(E, o, name, t) { const S = o._stage, St = state(o, t, S), nm = String(name || "mid"); const u = nm === "near" ? 0 : nm === "far" ? 1 : /^deck:/.test(nm) ? +nm.slice(5) || 0.5 : 0.5; return deckPt(St, u, 0, 0); },
    };
  }
