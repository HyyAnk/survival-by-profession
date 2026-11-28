  // ================================================================ BARRICADE PASS 2026-11-23 (motion 46) — stage side (rig: src/rig/99f_barricade46.js)
  // Guide: pipeline/h2/guide/barricades.md. Barricade scenes in every zombie story were built from one-off pieces (door_hands E030, the
  // stair barricade E032, door_rack / porthole E035). This pass adds the generic kit:
  //  1. OBJ `gap_arms` — the dead's arms (and faces / whole actors) through ANY gap: a door slit (door_hands' superset), the gaps between
  //     boards over a window (`boards: "<boards id>"`), between bars / fence rails, a broken window or a hole in a wall, under a door (hands flat,
  //     fingers scrabbling), a car window, over the top of a wall / fence (a forest of arms). Arms are rooted IN the gap and reach out of it;
  //     faces / actors behind are drawn only inside the openings (strike an actor there: reach-check and the fight matrix see a normal target).
  //     Interaction: `grab` (wrist / collar / pack, pulled toward the gap, struggles free or an ally pulls him), `hits` (an arm jerks back),
  //     chop (cartoon: a dry dust puff, the forearm drops, the stump pulls back), an owner actor killed → its arms go limp and slide back.
  //  2. OBJ `boards` — planks over a window / doorway in the plate's perspective, put up one by one (`by`: the actor holds each board and
  //     hammers its nails: hammer poses + board grip written for him), crack and spring off under the assault.
  //  3. OBJ `furniture` — desk, table, wardrobe, fridge, sofa, bookshelf, cabinet, chair, mattress drawn in 3-D in the plate's perspective
  //     (any yaw, laid on a side / back / front / on end, tilted, stacked `stack`), pushed by an actor (`moves[].by`: push_walk + both hands on it),
  //     carried by two (pair_carry `load: "<kind>"`), a chair wedged under a handle (`tilt`), shaking / skidding / toppling.
  //  4. OBJ `assault` — the conductor of a barricade under attack: per hit the door gives a finger's width and settles, every piece named in
  //     `pieces` shakes and skids back, boards crack, bracers jolt; `breach` opens a gap (arms + faces through it), `collapse` topples it all.
  //  5. Actor steps: `hit_arm { obj, arm?, chop? }` (a blow at an arm in a gap — pose by the tool in hand).
  // Gate S.m46 (cast.json → motion 46, or a shot's stage.motion 46; its own line in 30_shot_runtime.js) for the automatic parts: an arm
  // near a written blow (any strike whose contact lands by its hand) jerks back; the arms nearest a gap actor that is killed go limp;
  // actors in a brace pose by an assault door jolt with every hit without being named. Everything else is opt-in (new types / keys / names).
  {
    const q1 = (v) => (Math.round(v * 10) / 10).toString(), q2 = (v) => (Math.round(v * 100) / 100).toString(), q3 = (v) => (Math.round(v * 1000) / 1000).toString();
    const P46 = (p) => `${q1(p[0])},${q1(p[1])}`;
    const polyD46 = (pts) => (pts && pts.length ? pts.map((p, i) => (i ? "L" : "M") + P46(p)).join("") + "Z" : "M0,0");
    const L2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    const hid46 = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const sid46 = (s) => String(s).replace(/[^a-zA-Z0-9_-]/g, "");
    // seed salts "h45" / "ga45" / "bd45" / "bk45" keep their motion-45 spelling (renumbered to 46 on 2026-11-24): the same random draws, the same look
    const kv46 = (k, t, d0) => (k == null ? d0 : keyAt(k, t, d0));
    const list46 = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);
    const quadOf = (o) => (o.quad && o.quad.length === 4 ? o.quad : o.box ? [[o.box[0], o.box[1]], [o.box[2], o.box[1]], [o.box[2], o.box[3]], [o.box[0], o.box[3]]] : null);
    const QP = (Q, u, v) => { const a = L2(Q[0], Q[1], u), b = L2(Q[3], Q[2], u); return L2(a, b, v); }; // bilinear (TL, TR, BR, BL); u / v may run outside 0..1
    const inPoly46 = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi) c = !c; } return c; };
    const S46 = (S) => !!(S && S.m46);
    const warn46 = (S, m) => { (S._b46warn ||= []).push(m); };
    const objById = (S, id) => S.objs.find((x) => x.o.id === id);

    // ---------------------------------------------------------------- 0. 3-D helpers (the pair_carry projection: one figure unit at the ground point = its plate scale)
    const F46 = 1700, CX46 = 960;
    function hz46(S) {
      if (S._hz46 != null) return S._hz46;
      const m = plateMeta(S.plate); let h = -2500;
      if (m.horizon != null) h = m.horizon;
      else { const g = m.ground; if (Array.isArray(g) && g.length >= 2 && Array.isArray(g[0])) { const [[y1, p1], [y2, p2]] = g; if (Math.abs(p2 - p1) > 0.5) h = y1 - (p1 * (y2 - y1)) / (p2 - p1); } }
      return hid46(S, "_hz46", h);
    }
    const g3 = (S, x, y, s) => { const k = s || scaleAt(S.plate, y, x); return [(x - CX46) / k, (y - hz46(S)) / k, F46 / k]; };
    const pj46 = (S, p) => { const k = F46 / Math.max(1, p[2]); return [CX46 + p[0] * k, hz46(S) + p[1] * k]; };
    const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
    const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const vnorm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
    const shade46 = (hex, k) => { const c = parseInt(String(hex).slice(1), 16), r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, f = (v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)); return "#" + [f(r), f(g), f(b)].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join(""); };
    // a pool of paths drawn back to front (cmds: { d, fill, stroke?, sw?, z (bigger = farther), op? })
    function pool46(E, G, cmds) {
      cmds.sort((a, b) => b.z - a.z);
      while (E.P.length < cmds.length) E.P.push(el("path", { "stroke-linejoin": "round", "stroke-linecap": "round" }, G));
      E.P.forEach((p, i) => {
        const c = cmds[i]; if (!c) { p.setAttribute("d", "M0,0"); p.setAttribute("opacity", 0); return; }
        p.setAttribute("d", c.d); p.setAttribute("fill", c.fill || "none"); p.setAttribute("stroke", c.stroke || INK); p.setAttribute("stroke-width", q2(c.sw ?? 1.4)); p.setAttribute("opacity", c.op ?? 1);
      });
    }
    // dust puffs (a dry grey puff: a chop, a board springing off, a piece landing) — pooled circles, a pure function of t
    function puffs46(E, G, list, t) {
      const live = [];
      for (const P of list) { const a = t - P.t; if (a < 0 || a > (P.dur ?? 0.7)) continue; live.push([P, a]); }
      const need = live.length * 5;
      while (E.D.length < need) E.D.push(el("circle", { r: 1, fill: "#bdb6a8", stroke: "none", opacity: 0 }, G));
      E.D.forEach((c, i) => {
        const L = live[Math.floor(i / 5)]; if (!L) { c.setAttribute("opacity", 0); return; }
        const [P, a] = L, j = i % 5, u = a / (P.dur ?? 0.7), an = (j / 5) * 6.283 + (P.seed || 0), r = (P.r || 8) * (0.5 + 0.9 * Math.sqrt(u));
        c.setAttribute("cx", q1(P.x + Math.cos(an) * r * 0.9)); c.setAttribute("cy", q1(P.y + Math.sin(an) * r * 0.5 - u * (P.r || 8) * 0.8)); c.setAttribute("r", q1(r * 0.7));
        c.setAttribute("fill", P.color || "#bdb6a8"); c.setAttribute("opacity", q3(0.75 * (1 - u)));
      });
    }

    // ---------------------------------------------------------------- 1. openings: what a gap is, per shape
    // an opening = { pts (polygon, stage px), a, b (the root line: arms come out along it), dir (default reach, unit screen vector), w (px across) }
    function leafEdge46(S, name, t, vFix) { // a measured door leaf's moving edge (the door_hands rule): [top, bottom, side]
      const D = (plateMeta(S.plate).doors || {})[name]; if (!D) return null;
      const ob = vFix == null ? S.objs.find((x) => x.o.door === name && (x.o.type === "slidedoor" || x.o.type === "hinge")) : null, v = vFix != null ? vFix : ob ? clamp(keyAt(ob.o.open, t, 0), 0, 1) : 0, Q = D.quad;
      if (D.kind === "slide") { const k = (D.dir || 1) * (D.travel ?? 0.96) * v, u = (D.dir || 1) > 0 ? k : 1 + k; return [[lerp(Q[0][0], Q[1][0], u), lerp(Q[0][1], Q[1][1], u)], [lerp(Q[3][0], Q[2][0], u), lerp(Q[3][1], Q[2][1], u)], (D.dir || 1) > 0 ? -1 : 1]; }
      if (D.kind === "leaf") { const hi = HINGE_OF[D.hinge || "left"], fr = [0, 1, 2, 3].filter((i) => hi[i] !== i), ph = (v * Math.PI) / 2; const P = fr.map((i) => { const Hh = Q[hi[i]], C = Q[i], Op = D.open[i]; return [Hh[0] + (C[0] - Hh[0]) * Math.cos(ph) + (Op[0] - Hh[0]) * Math.sin(ph), Hh[1] + (C[1] - Hh[1]) * Math.cos(ph) + (Op[1] - Hh[1]) * Math.sin(ph)]; }).sort((a, b) => a[1] - b[1]); return [P[0], P[1], D.hinge === "right" ? -1 : 1]; }
      return null;
    }
    function openings46(S, o, t) {
      const sh = o.shape || (o.boards ? "boards" : o.doors ? "slit" : o.line ? "over" : o.r || o.rx ? "hole" : "slit"), side0 = o.side ?? 1;
      if (sh === "slit") {
        let top, bot, gw;
        if (o.doors && o.doors.length) {
          const a = leafEdge46(S, o.doors[0], t), b = o.doors[1] ? leafEdge46(S, o.doors[1], t) : leafEdge46(S, o.doors[0], t, 0); if (!a || !b) return [];
          top = [(a[0][0] + b[0][0]) / 2, (a[0][1] + b[0][1]) / 2]; bot = [(a[1][0] + b[1][0]) / 2, (a[1][1] + b[1][1]) / 2]; gw = Math.abs((a[0][0] + a[1][0] - (b[0][0] + b[1][0])) / 2);
        } else { const G = o.gap || o; top = [G.x, G.y - G.h]; bot = [G.x, G.y]; gw = kv46(G.w, t, 40); }
        const hw = gw / 2;
        return [{ pts: [[top[0] - hw, top[1]], [top[0] + hw, top[1]], [bot[0] + hw, bot[1]], [bot[0] - hw, bot[1]]], a: L2(top, bot, 0.18), b: L2(top, bot, 0.86), dir: [side0, 0], w: gw, floor: bot[1] }];
      }
      if (sh === "bars") {
        const Q = quadOf(o); if (!Q) return [];
        const n = Math.max(2, o.bars ?? 8), us = o.xs ? o.xs.map((x) => clamp((x - Q[0][0]) / Math.max(1, Q[1][0] - Q[0][0]), 0, 1)) : Array.from({ length: n }, (_, i) => i / (n - 1));
        const W = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), bw = (o.bw ?? 7) / 2 / Math.max(1, W), out = [];
        for (let i = 0; i < us.length - 1; i++) {
          const u0 = us[i] + bw, u1 = us[i + 1] - bw; if (u1 - u0 <= 0.002) continue;
          const um = (u0 + u1) / 2;
          // the arms come through at the dead's shoulder height (≈ 55–82 units over the floor behind) unless v0 / v1 name it on the bars
          const fl = o.floor ?? QP(Q, um, 1)[1], sF = (typeof o.s === "number" && o.s) || scaleAt(S.plate, fl, QP(Q, um, 1)[0]);
          const ra = o.v0 != null ? QP(Q, um, o.v0) : [QP(Q, um, 0.5)[0], Math.max(QP(Q, um, 0)[1], fl - 82 * sF)], rb = o.v1 != null ? QP(Q, um, o.v1) : [ra[0], Math.max(ra[1] + 4, fl - 52 * sF)];
          out.push({ pts: [QP(Q, u0, 0), QP(Q, u1, 0), QP(Q, u1, 1), QP(Q, u0, 1)], a: ra, b: rb, dir: [side0 * 0.9, 0.3], w: (u1 - u0) * W, floor: fl, u: um });
        }
        return out;
      }
      if (sh === "boards") {
        const ob = objById(S, o.boards); if (!ob || ob.o.type !== "boards") return [];
        return boardGaps46(S, ob.o, t).map((g) => ({ ...g, dir: [side0 * 0.85, 0.4] }));
      }
      if (sh === "hole") {
        const rx = o.rx ?? o.r ?? 40, ry = o.ry ?? o.r ?? rx, n = 22, r = rng(hash("h45" + (o.id || "") + (o.seed ?? 0))), jag = o.jag ? 0.22 : 0;
        const pts = Array.from({ length: n }, (_, i) => { const an = (i / n) * 6.283, k = 1 - jag * r(); return [o.x + Math.cos(an) * rx * k, o.y + Math.sin(an) * ry * k]; });
        return [{ pts, a: [o.x, o.y - ry * 0.35], b: [o.x, o.y + ry * 0.35], dir: [side0, 0.2], w: 2 * rx, floor: o.floor ?? o.y + ry + 120 }];
      }
      if (sh === "car_window") {
        const Q = quadOf(o); if (!Q) return [];
        return [{ pts: Q.slice(), a: QP(Q, 0.18, 0.7), b: QP(Q, 0.82, 0.7), dir: [side0 * 0.7, 0.7], w: Math.abs(Q[1][0] - Q[0][0]), floor: o.floor ?? Math.max(Q[2][1], Q[3][1]) + 90 }];
      }
      if (sh === "under") {
        const h = o.h ?? 10, x0 = o.x0 ?? (o.x != null ? o.x - (o.w ?? 120) / 2 : 0), x1 = o.x1 ?? (o.x != null ? o.x + (o.w ?? 120) / 2 : 100), y0 = o.y0 ?? o.y, y1 = o.y1 ?? o.y;
        return [{ pts: [[x0, y0 - h], [x1, y1 - h], [x1, y1], [x0, y0]], a: [lerp(x0, x1, 0.12), lerp(y0, y1, 0.12) - h * 0.3], b: [lerp(x0, x1, 0.88), lerp(y0, y1, 0.88) - h * 0.3], dir: [0, 1], w: h, floor: Math.max(y0, y1), under: true }];
      }
      if (sh === "over") {
        const L = o.line || (quadOf(o) ? [quadOf(o)[0], quadOf(o)[1]] : null); if (!L) return [];
        const [p, q] = L;
        return [{ pts: [[p[0], p[1] - 3000], [q[0], q[1] - 3000], q, p], a: p, b: q, dir: [0, -1], w: 999, floor: o.floor ?? Math.max(p[1], q[1]) + 150, over: true }];
      }
      return [];
    }

    // ---------------------------------------------------------------- 2. the arms (door_hands' two-bone arm + clutching hand, generalised)
    function armCfg46(o, nOp) {
      const sh = o.shape || (o.boards ? "boards" : o.line ? "over" : "slit"), n = o.n ?? (sh === "over" ? 10 : sh === "bars" || sh === "boards" ? 5 : sh === "under" ? 4 : 3);
      const r0 = rng(hash("ga45" + (o.id || "") + n + (o.seed ?? 0))), list = [];
      for (let i = 0; i < n; i++) {
        const ov = (o.arms && o.arms[i]) || {};
        list.push({
          op: ov.gap ?? (nOp > 1 ? Math.min(nOp - 1, Math.floor(((i + 0.5) / n) * nOp + (r0() - 0.5) * 0.6)) : 0),
          u: ov.u ?? (n > 1 ? 0.12 + (0.76 * i) / (n - 1) : 0.5) + (r0() - 0.5) * 0.12,
          ph: r0() * 6.28, len: ov.len ?? 0.78 + r0() * 0.4, ang: ov.ang ?? (r0() - 0.5) * 50, lag: ov.lag ?? r0() * 0.3, bend: r0() < 0.75 ? 1 : -1,
          gr: 0.8 + r0() * 0.5, up: 0.42 + r0() * 0.14, side: ov.side ?? (r0() < 0.5 ? -1 : 1), of: ov.of, flop: false, at: ov.at, until: ov.until,
        });
      }
      return list;
    }
    // the hits on each arm (written `hits`, hit_arm steps, motion-46 automatic hits), sorted: [{ at, chop }]
    const hitsOn = (o, i) => (o._h46 && o._h46[i]) || [];
    // ext multiplier of a jerk back at a hit: 0.2 in 0.08 s, held 0.2 s, back out over 0.55 s
    const jerk46 = (t, H) => { const a = t - H.at; if (a < 0) return 1; if (a < 0.08) return lerp(1, 0.2, a / 0.08); if (a < 0.28) return 0.2; return lerp(0.2, 1, smooth(clamp((a - 0.28) / 0.55, 0, 1))); };
    // one arm's free pose at t (no chop split): { root, e, w, fa, gc, ext, s, side }
    // the figure scale at an arm's root: `s` = one number, or [s_a, s_b] along the root line (a wall top running into the distance)
    const sAt46 = (o, s0, u) => (Array.isArray(o.s) ? lerp(o.s[0], o.s[1], clamp(u, 0, 1)) : s0);
    function armAt46(S, o, A, OPs, i, t, s, reach) {
      const op = OPs[Math.min(A.op, OPs.length - 1)]; if (!op) return null;
      if (Array.isArray(o.s)) { s = sAt46(o, s, A.u); reach = (o.reach ?? 34) * s; }
      const t0 = A.at ?? o.out ?? o.at ?? 0;
      let ext = clamp((t - t0 - A.lag) / 0.35, 0, 1);
      if (A.until != null) ext *= 1 - clamp((t - A.until) / 0.3, 0, 1);
      const fit = op.under || op.over ? 1 : clamp((op.w - 3.2 * s) / (8 * s), 0, 1); ext *= fit;
      if (o.pull != null) ext *= 1 - clamp((t - o.pull) / 0.2, 0, 1); // yanked back through for good (door_hands' pull)
      for (const [p0, p1] of o.pulls || []) if (t >= p0) ext *= t < p1 ? 1 - clamp((t - p0) / 0.15, 0, 1) : clamp((t - p1) / 0.45, 0, 1); // driven back in, out again after
      let hk = 1, gcOpen = false;
      for (const H of hitsOn(o, i)) { if (H.chop) continue; const j = jerk46(t, H); if (j < 1) { hk = Math.min(hk, j); gcOpen = true; } }
      ext *= hk;
      let root = L2(op.a, op.b, clamp(A.u, 0, 1));
      if (op.over) root = [root[0], root[1] + (o.sink ?? 16) * s]; // behind the wall: the shoulder under its top edge (the arms are cut at it)
      const wig = Math.sin(t * 7 + A.ph) * 6;
      let dx, dy;
      const hsg = o.side ?? A.side; // which way it reaches across the screen
      if (op.over) { const an = (-90 + A.ang * 0.55 + wig) * D2R; dx = Math.cos(an); dy = Math.sin(an); }
      else if (op.under) { dx = hsg * 0.45 + Math.sin(t * 2.3 + A.ph) * 0.15; dy = 0.9; }
      else { const a = (A.ang + wig) * D2R, base = op.dir; dx = hsg * Math.max(0.35, Math.abs(base[0])) * Math.cos(a); dy = base[1] * 0.9 + Math.sin(a) * 0.55 + 0.12; }
      if (o.toward && !op.over) { const tw = o.toward, a0 = Math.atan2(tw[1], tw[0]) + (A.ang * 0.45 + wig) * D2R; dx = Math.cos(a0); dy = Math.sin(a0); } // written reach direction (screen)
      const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      const Lf = reach * A.len * 1.12 * (op.under ? 0.6 : 1), la = Lf * A.up * ext, lb = Lf * (1 - A.up) * ext, r = (la + lb) * (0.74 + 0.2 * (0.5 + 0.5 * Math.sin(t * 2.6 * A.gr + A.ph)));
      const w = [root[0] + dx * r, root[1] + dy * r];
      return { root, w, la, lb, ext, s, side: dx >= 0 ? 1 : -1, gc: gcOpen ? 0 : null, op };
    }
    // two-bone solve: root → elbow → wrist (bend side), the forearm angle
    function solve46(G, A) {
      const { root, w, la, lb } = G, d = [w[0] - root[0], w[1] - root[1]], r = Math.hypot(d[0], d[1]) || 1e-6;
      const th = Math.acos(clamp((la * la + r * r - lb * lb) / Math.max(1e-6, 2 * la * r), -1, 1)), sg = A.bend * G.side * (A.flop ? -1 : 1);
      const ea = Math.atan2(d[1], d[0]) + sg * th, e = [root[0] + Math.cos(ea) * la, root[1] + Math.sin(ea) * la];
      return { e, fa: Math.atan2(w[1] - e[1], w[0] - e[0]) };
    }
    // the hand (palm along the forearm, four two-joint fingers + a thumb): door_hands' hand; `flat` = palm down on the floor, fingers scrabbling
    function handD46(w, fa, gc, s, cs, t, ph, flat) {
      const hc = [w[0] + Math.cos(fa) * 2.4 * s, w[1] + Math.sin(fa) * 2.4 * s];
      let d = "";
      for (let j = 0; j < 4; j++) {
        const scr = flat ? 0.5 + 0.5 * Math.sin(t * 16 + ph + j * 1.7) : 0, g = flat ? scr * 0.8 : gc;
        const spread = lerp(flat ? 0.5 : 0.34, 0.09, g) * (j - 1.5), b0 = fa + spread + Math.sin(t * 9 + ph + j) * 0.06, k1 = lerp(0.15, 1.25, g) * cs, l1 = (4.6 + (j === 1 || j === 2 ? 1 : 0)) * s, l2 = 3.8 * s;
        const base = [hc[0] + Math.cos(fa) * 2.6 * s + Math.cos(fa + Math.PI / 2) * (j - 1.5) * 1.2 * s, hc[1] + Math.sin(fa) * 2.6 * s + Math.sin(fa + Math.PI / 2) * (j - 1.5) * 1.2 * s];
        const m = [base[0] + Math.cos(b0 + k1 * 0.5) * l1, base[1] + Math.sin(b0 + k1 * 0.5) * l1], tip = [m[0] + Math.cos(b0 + k1 * 1.6) * l2, m[1] + Math.sin(b0 + k1 * 1.6) * l2];
        d += `M${P46(base)} L${P46(m)} L${P46(tip)} `;
      }
      { const tb = fa - cs * lerp(1.0, 0.45, gc), tb2 = tb + cs * lerp(0.2, 0.9, gc), b = [hc[0] - Math.cos(fa) * 0.5 * s, hc[1] - Math.sin(fa) * 0.5 * s], m = [b[0] + Math.cos(tb) * 4 * s, b[1] + Math.sin(tb) * 4 * s], tip = [m[0] + Math.cos(tb2) * 3 * s, m[1] + Math.sin(tb2) * 3 * s]; d += `M${P46(b)} L${P46(m)} L${P46(tip)}`; }
      return { hc, d };
    }
    // the point a grab holds on the victim now (stage px): wrist = hand 0, collar = the neck, pack = the back
    function grabPt46(S, key, part) {
      const A = S.actors[key]; if (!A || !A.cur || !A.J || A.cur.hidden) return null;
      const c = A.cur, hs = (c.rideS || c.sNow || 1) * (A.spec.height || 1), f = c.face || 1, q = bodyPt(A.J, part === "collar" ? "neck" : part === "pack" ? "back" : "hand0");
      return [c.x + f * q[0] * hs, c.y + q[1] * hs];
    }
    const grabsOf = (o, i) => list46(o.grab).filter((G) => (G.arm ?? 0) === i);
    function grabFree46(o, G, i) { // the release time: `free`, else the first hit / chop on that arm after the grab, else the end
      let f = G.free ?? 1e9; for (const H of hitsOn(o, i)) if (H.at > G.at && H.at < f) f = H.at; return f;
    }

    OBJ.gap_arms = {
      make(g, o, id) {
        const E = { g: el("g", {}, g), id: sid46(id || "ga"), A: [], P: [], D: [] };
        const col = o.color || "#a9b8a3";
        E.dark = el("path", { d: "M0,0", fill: "#15181b", stroke: "none", opacity: 0 }, E.g); // the dark beyond a hole / a broken pane (`dark`)
        E.rim = el("path", { d: "M0,0", fill: "none", stroke: INK, "stroke-linejoin": "round", opacity: 0 }, E.g);
        E.facesG = el("g", {}, E.g);
        const cid = E.id + "c46"; E.clip = el("path", { d: "M0,0" }, el("clipPath", { id: cid }, el("defs", {}, E.g))); E.cid = cid;
        E.faceClipG = el("g", { "clip-path": `url(#${cid})` }, E.facesG);
        E.F = (Array.isArray(o.faces) ? o.faces : Array.from({ length: o.faces || 0 }, (_, i) => ({ u: (i + 0.5) / (o.faces || 1) }))).map((f, i) => {
          const G = el("g", { opacity: 0 }, E.faceClipG);
          el("path", { d: "M-10,0 A10,10 0 1,0 10,0 A10,10 0 1,0 -10,0 Z", fill: f.color || "#9aa596", stroke: INK, "stroke-width": 2.2 }, G);
          el("path", { d: "M-5,-1 m-1.5,0 a1.5,1.5 0 1,0 3,0 a1.5,1.5 0 1,0 -3,0 M5,-1 m-1.5,0 a1.5,1.5 0 1,0 3,0 a1.5,1.5 0 1,0 -3,0", fill: INK }, G);
          el("path", { d: "M-3.4,5.2 Q0,3.6 3.4,5.2", fill: "none", stroke: INK, "stroke-width": 1.6, "stroke-linecap": "round" }, G);
          return { G, ph: (i * 1.9 + 0.7) % 6.28 };
        });
        E.armsG = el("g", {}, E.g);
        E.piecesG = el("g", {}, E.g);
        E.dustG = el("g", {}, E.g);
        const n = o.n ?? 12; // the pool grows to the configured arms in draw
        for (let i = 0; i < Math.max(1, Math.min(n, 40)); i++) {
          const G = el("g", { opacity: 0 }, E.armsG);
          const arm = el("path", { fill: "none", stroke: INK, "stroke-width": 3.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, G);
          const hand = el("ellipse", { rx: 3, ry: 2.4, fill: col, stroke: INK, "stroke-width": 1.4 }, G);
          const fing = el("path", { fill: "none", stroke: INK, "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, G);
          const cap = el("circle", { r: 1, fill: col, stroke: INK, "stroke-width": 1, opacity: 0 }, G); // the stump end
          const PG = el("g", { opacity: 0 }, E.piecesG); // a chopped-off forearm + hand
          const parm = el("path", { fill: "none", stroke: INK, "stroke-width": 3.2, "stroke-linecap": "round" }, PG);
          const pcap = el("circle", { r: 1, fill: col, stroke: INK, "stroke-width": 1 }, PG);
          const phand = el("ellipse", { rx: 3, ry: 2.4, fill: col, stroke: INK, "stroke-width": 1.4 }, PG);
          const pfing = el("path", { fill: "none", stroke: INK, "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, PG);
          E.A.push({ G, arm, hand, fing, cap, PG, parm, pcap, phand, pfing });
        }
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage;
        if (!S) return;
        if (!E._ad) { E._ad = true; if (o.layer !== "back" && !o.front) { const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; } }
        const OPs = openings46(S, o, t);
        const floorY = OPs.length ? Math.max(...OPs.map((p) => p.floor ?? p.pts[2][1])) : 0;
        const s = (typeof o.s === "number" && o.s) || scaleAt(S.plate, o.floor ?? floorY, OPs.length ? (OPs[0].a[0] + OPs[0].b[0]) / 2 : 960), reach = (o.reach ?? 34) * s;
        let z = o.z ?? floorY + 1.5;
        // the actors behind: drawn only inside the openings (porthole's clip, in each figure's own units) — every frame the gap exists
        for (const k of o.actors || []) {
          const B = S.actors[k]; if (!B || !B.F || !B.cur) continue; const F = B.F, c = B.cur;
          if (!F._b46) { const id = E.id + "a" + sid46(k); F._b46 = el("path", {}, el("clipPath", { id }, el("defs", {}, S.svg))); F._b46Id = id; }
          const hs = (c.rideS || c.sNow || 1) * (B.spec.height || 1), fc = c.face === -1 ? -1 : 1, loc = (p) => [(p[0] - c.x) / (fc * hs), (p[1] - c.y) / hs];
          F._b46.setAttribute("d", OPs.map((op) => polyD46(op.pts.map(loc))).join(" ") || "M0,0");
          F.g.setAttribute("clip-path", `url(#${F._b46Id})`);
        }
        E.g.setAttribute("opacity", on ? 1 : 0);
        if (!on) { o._z = z; return; }
        E.clip.setAttribute("d", OPs.map((op) => polyD46(op.pts)).join(" ") || "M0,0");
        { const ov = OPs.some((op) => op.over); if (ov !== !!E._armClip) { if (ov) E.armsG.setAttribute("clip-path", `url(#${E.cid})`); else E.armsG.removeAttribute("clip-path"); E._armClip = ov; } } // over a wall: only what rises over its top shows
        { const dk = o.dark ?? ((o.shape || "") === "hole" ? true : null), dc = typeof dk === "string" ? dk : "#15181b"; // a hole / pane: its dark inside + a ragged rim
          E.dark.setAttribute("opacity", dk ? 1 : 0); E.rim.setAttribute("opacity", dk ? 1 : 0);
          if (dk) { const d = OPs.map((op) => polyD46(op.pts)).join(" "); E.dark.setAttribute("d", d); E.dark.setAttribute("fill", dc); E.rim.setAttribute("d", d); E.rim.setAttribute("stroke-width", q2(clamp(1.6 * s, 1.2, 5))); E.rim.setAttribute("stroke", o.rim || "#3a2a22"); } }
        // code faces pressed into the gap (inside the openings only)
        (Array.isArray(o.faces) ? o.faces : Array.from({ length: o.faces || 0 }, (_, i) => ({ u: (i + 0.5) / (o.faces || 1) }))).forEach((f, i) => {
          const F = E.F[i]; if (!F) return;
          const vis = t >= (f.at ?? -1e9) && t < (f.until ?? 1e9) && OPs.length; F.G.setAttribute("opacity", vis ? 1 : 0); if (!vis) return;
          const op = OPs[Math.min(OPs.length - 1, f.gap ?? Math.floor((f.u ?? 0.5) * OPs.length))], c = L2(op.a, op.b, f.v ?? 0.5), pr = (f.press || []).some(([a, b]) => t >= a && t < b);
          const hs = sAt46(o, s, f.v ?? 0.5) * (f.s ?? 1), x = c[0] + (f.dx ?? 0) * s + Math.sin(t * 1.3 + F.ph) * 1.5 * s, y = c[1] + (f.dy ?? (op.over ? 4 : 0)) * s + Math.sin(t * 1.7 + F.ph) * 1.2 * s;
          F.G.setAttribute("transform", `translate(${q1(x)},${q1(y)}) scale(${q3(hs * (pr ? 1.12 : 1))},${q3(hs * (pr ? 0.9 : 1))})`);
        });
        // arms
        const cfg = o._cfg46 || hid46(o, "_cfg46", armCfg46(o, Math.max(1, OPs.length)));
        const col = o.color || "#a9b8a3", rate = o.grab_rate ?? 1.6, puffs = [];
        while (E.A.length < cfg.length) { const G = el("g", { opacity: 0 }, E.armsG); E.A.push({ G, arm: el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", "stroke-linejoin": "round" }, G), hand: el("ellipse", { fill: col, stroke: INK }, G), fing: el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", "stroke-linejoin": "round" }, G), cap: el("circle", { r: 1, fill: col, stroke: INK, opacity: 0 }, G), PG: el("g", { opacity: 0 }, E.piecesG), parm: null }); const L = E.A[E.A.length - 1]; L.parm = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, L.PG); L.pcap = el("circle", { r: 1, fill: col, stroke: INK }, L.PG); L.phand = el("ellipse", { fill: col, stroke: INK }, L.PG); L.pfing = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", "stroke-linejoin": "round" }, L.PG); }
        E.A.forEach((V, i) => { if (i >= cfg.length) { V.G.setAttribute("opacity", 0); V.PG.setAttribute("opacity", 0); } });
        cfg.forEach((A, i) => {
          const V = E.A[i];
          let G = armAt46(S, o, A, OPs, i, t, s, reach);
          if (!G || G.ext <= 0.02) { V.G.setAttribute("opacity", 0); V.PG.setAttribute("opacity", 0); }
          // a grab: the wrist on the victim's point while held, yanked back at the release
          let held = false;
          if (G) for (const R of grabsOf(o, i)) {
            const fr = grabFree46(o, R, i), p = grabPt46(S, R.actor, R.part || "wrist"); if (!p || t < R.at - 0.3 || t > fr + 0.25) continue;
            const k = t < R.at ? smooth((t - (R.at - 0.3)) / 0.3) : t <= fr ? 1 : 1 - smooth((t - fr) / 0.25), Lmax = (G.la + G.lb) / Math.max(0.05, G.ext) * 1.3;
            let w = p; const dv = [w[0] - G.root[0], w[1] - G.root[1]], dl = Math.hypot(dv[0], dv[1]); if (dl > Lmax) w = [G.root[0] + (dv[0] * Lmax) / dl, G.root[1] + (dv[1] * Lmax) / dl];
            const lfull = Lmax / 1.3; G = { ...G, w: L2(G.w, w, k), la: lfull * A.up, lb: lfull * (1 - A.up), ext: Math.max(G.ext, k), side: w[0] >= G.root[0] ? 1 : -1 };
            if (t >= R.at && t <= fr) { held = true; const vz = S.actors[R.actor] && S.actors[R.actor].cur; if (vz) z = Math.max(z, (vz.z ?? vz.y) + 0.6); }
          }
          if (!G || G.ext <= 0.02) return;
          // the owner killed: the arm drops limp and slides back through the gap
          const own = A.of || (o._of46 && o._of46[i]), B = own && S.actors[own], dn = B && B.cur && B.cur.down && B.cur.down.t0 != null ? B.cur.down.t0 : null;
          if (dn != null && t >= dn) { const u = smooth(clamp((t - dn) / 0.5, 0, 1)), back = smooth(clamp((t - dn - 0.45) / 0.9, 0, 1)), r = Math.hypot(G.w[0] - G.root[0], G.w[1] - G.root[1]) * (1 - back);
            G = { ...G, w: L2(G.w, [G.root[0] + G.side * r * 0.15, G.root[1] + r], u), ext: G.ext * (1 - back), gc: 0 }; if (G.ext <= 0.02) { V.G.setAttribute("opacity", 0); return; } }
          const { e, fa } = solve46(G, A), sA = G.s, sw = 3.2 * sA;
          const gc = G.gc != null ? G.gc : held ? 1 : smooth(clamp(0.5 + 0.75 * Math.sin(t * rate * 2 * Math.PI * A.gr + A.ph), 0, 1));
          const flat = !!(G.op && G.op.under), r0 = [G.root[0] - (G.op && G.op.over ? 0 : G.side * 4 * sA), G.root[1]];
          // a chop on this arm: the forearm is cut at 45 %, the piece drops and lies, the stump pulls back to 35 %
          const CH = hitsOn(o, i).find((H) => H.chop && t >= H.at);
          V.G.setAttribute("opacity", 1);
          V.arm.setAttribute("stroke-width", q2(sw)); V.hand.setAttribute("stroke-width", q2(1.3 * sA)); V.fing.setAttribute("stroke-width", q2(1.4 * sA));
          if (!CH) {
            V.arm.setAttribute("d", `M${P46(r0)} L${P46(e)} L${P46(G.w)}`);
            const { hc, d } = handD46(G.w, fa, gc, sA, G.side, t, A.ph, flat);
            V.hand.setAttribute("opacity", 1); V.hand.setAttribute("cx", q1(hc[0])); V.hand.setAttribute("cy", q1(hc[1])); V.hand.setAttribute("rx", q2((flat ? 4.2 : 3.6) * sA)); V.hand.setAttribute("ry", q2((flat ? 2.2 : 2.7) * sA));
            V.hand.setAttribute("transform", `rotate(${q1(fa / D2R)},${q1(hc[0])},${q1(hc[1])})`); V.fing.setAttribute("d", d); V.cap.setAttribute("opacity", 0); V.PG.setAttribute("opacity", 0);
            return;
          }
          // the stump: frozen at the chop, then pulled back in
          const G0 = armAt46(S, o, A, OPs, i, CH.at, sA, reach) || G, S0 = solve46(G0, A), cut = L2(S0.e, G0.w, 0.45);
          const pb = smooth(clamp((t - CH.at - 0.12) / 0.4, 0, 1)), k2 = 1 - 0.65 * pb, eNow = L2(G0.root, S0.e, k2 < 0.6 ? k2 / 0.6 : 1), cNow = k2 < 0.6 ? eNow : L2(S0.e, cut, (k2 - 0.6) / 0.4);
          V.arm.setAttribute("d", `M${P46(r0)} L${P46(eNow)} L${P46(cNow)}`); V.hand.setAttribute("opacity", 0); V.fing.setAttribute("d", "M0,0");
          V.cap.setAttribute("opacity", 1); V.cap.setAttribute("cx", q1(cNow[0])); V.cap.setAttribute("cy", q1(cNow[1])); V.cap.setAttribute("r", q2(1.9 * sA)); V.cap.setAttribute("stroke-width", q2(1 * sA));
          // the piece: forearm end + hand, falling under gravity with a spin, lying on the floor under the gap
          const a = t - CH.at, fy = (G0.op && G0.op.floor) ?? floorY, gpx = 980 * sA / 1.8, spin = (A.side * (CH.spin ?? 260)) * D2R;
          const c0 = L2(cut, G0.w, 0.5), drop = Math.max(0, fy - 3 * sA - c0[1]), tl = Math.sqrt((2 * drop) / Math.max(1, gpx)), aa = Math.min(a, tl);
          const off = [G0.side * 18 * sA * aa, 0.5 * gpx * aa * aa], rot = a < tl ? spin * a : Math.round((spin * tl) / Math.PI) * Math.PI + (CH.lie ?? 0.12);
          const cc = [c0[0] + off[0], c0[1] + off[1]];
          V.PG.setAttribute("opacity", 1); V.PG.setAttribute("transform", `translate(${q1(cc[0])},${q1(cc[1])}) rotate(${q1(rot / D2R)}) translate(${q1(-c0[0])},${q1(-c0[1])})`);
          V.parm.setAttribute("d", `M${P46(cut)} L${P46(G0.w)}`); V.parm.setAttribute("stroke-width", q2(sw));
          V.pcap.setAttribute("cx", q1(cut[0])); V.pcap.setAttribute("cy", q1(cut[1])); V.pcap.setAttribute("r", q2(1.9 * sA)); V.pcap.setAttribute("stroke-width", q2(1 * sA));
          const hd = handD46(G0.w, S0.fa, 0.15, sA, G0.side, CH.at, A.ph, false);
          V.phand.setAttribute("cx", q1(hd.hc[0])); V.phand.setAttribute("cy", q1(hd.hc[1])); V.phand.setAttribute("rx", q2(3.6 * sA)); V.phand.setAttribute("ry", q2(2.7 * sA)); V.phand.setAttribute("stroke-width", q2(1.3 * sA));
          V.phand.setAttribute("transform", `rotate(${q1(S0.fa / D2R)},${q1(hd.hc[0])},${q1(hd.hc[1])})`); V.pfing.setAttribute("d", hd.d); V.pfing.setAttribute("stroke-width", q2(1.4 * sA));
          puffs.push({ t: CH.at, x: cut[0], y: cut[1], r: 7 * sA, dur: 0.6, seed: i }); if (a >= tl) puffs.push({ t: CH.at + tl, x: cc[0], y: fy - 2 * sA, r: 5 * sA, dur: 0.5, seed: i + 2 });
        });
        puffs46(E, E.dustG, puffs, t);
        o._z = z;
      },
    };
    // ---------------------------------------------------------------- 3. boards nailed over a window / doorway
    // board k: { v (centre down the opening, 0..1), th (thickness, share of the opening's height), tilt (v difference between the ends),
    //   over (past the frame each side, share of the width), at (put up), nails [t…] (hammered in), crack t, off t }
    function boardsCfg46(o) {
      if (o._bc46) return o._bc46;
      const src = Array.isArray(o.boards) ? o.boards : Array.from({ length: o.boards ?? 4 }, () => ({})), n = src.length, TILT = [-0.07, 0.05, -0.04, 0.08, -0.06, 0.03];
      const r = rng(hash("bd45" + (o.id || "") + (o.seed ?? 0)));
      const B = src.map((b, k) => {
        const th = b.th ?? o.th ?? Math.min(0.2, 0.62 / n), v = b.v ?? (n === 1 ? 0.5 : th / 2 + 0.04 + ((1 - th - 0.08) * k) / (n - 1));
        let nails = b.nails;
        if (nails == null) nails = b.at != null && o.by ? [0.55, 1.0, 1.45, 1.9].map((d) => b.at + d) : null; // hammered in after it is held up (by): ≈ 0.45 s a nail
        return { v, th, tilt: b.tilt ?? TILT[k % TILT.length], over: b.over ?? 0.07, at: b.at, nails, crack: b.crack, off: b.off, dir: b.dir ?? (r() < 0.5 ? -1 : 1), spin: 120 + r() * 200, grain: r(), color: b.color };
      });
      return hid46(o, "_bc46", B);
    }
    function boardEdges46(Q, B, t, o) { // the board's polygon now (stage px) + its two ends' centres; null = not up
      if (B.at != null && t < B.at) return null;
      const put = B.at != null ? smooth(clamp((t - B.at) / 0.3, 0, 1)) : 1;
      const vL = B.v - B.tilt / 2, vR = B.v + B.tilt / 2, h = B.th / 2, u0 = -B.over, u1 = 1 + B.over;
      let pts = [QP(Q, u0, vL - h), QP(Q, u1, vR - h), QP(Q, u1, vR + h), QP(Q, u0, vL + h)];
      if (put < 1) { const dy = (1 - put) * 34, dx = (1 - put) * -10; pts = pts.map((p) => [p[0] + dx, p[1] + dy]); }
      // the hits of the assault: the boards jolt out toward the camera (a small swell about the opening's middle)
      let jo = 0; for (const T of o._hits46 || []) { const a = t - T; if (a >= 0 && a < 0.3) jo = Math.max(jo, (1 - a / 0.3) * Math.sin(a * 40)); }
      if (jo) { const c = QP(Q, 0.5, 0.5); pts = pts.map((p) => [c[0] + (p[0] - c[0]) * (1 + 0.012 * jo), c[1] + (p[1] - c[1]) * (1 + 0.012 * jo) + 2 * jo]); }
      return { pts, L: L2(pts[0], pts[3], 0.5), R: L2(pts[1], pts[2], 0.5) };
    }
    // the gaps between the boards that are up (inside the frame), top to bottom — the openings the arms come through
    function boardGaps46(S, o, t) {
      const Q = quadOf(o); if (!Q) return [];
      const Bs = boardsCfg46(o).filter((B) => (B.at == null || t >= B.at + 0.15) && (B.off == null || t < B.off + 0.12)).sort((a, b) => a.v - b.v);
      const edges = [[0, 0, 0, 0]]; // [vL top, vR top, …] per band: start with the frame top
      const out = [], H = Math.hypot(Q[3][0] - Q[0][0], Q[3][1] - Q[0][1]), W = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]);
      let prev = { l: 0, r: 0 };
      const push = (a, b) => { // a = upper edge {l, r}, b = lower edge
        const gl = b.l - a.l, gr = b.r - a.r; if (Math.max(gl, gr) * H < 6) return;
        const pts = [QP(Q, 0, a.l), QP(Q, 1, a.r), QP(Q, 1, b.r), QP(Q, 0, b.l)], vm = (a.l + a.r + b.l + b.r) / 4;
        out.push({ pts, a: QP(Q, 0.14, vm), b: QP(Q, 0.86, vm), w: Math.min(gl, gr) * H, floor: o.floor ?? Math.max(Q[2][1], Q[3][1]) + H * 0.9, W });
      };
      for (const B of Bs) { const h = B.th / 2, top = { l: B.v - B.tilt / 2 - h, r: B.v + B.tilt / 2 - h }; push(prev, top); prev = { l: B.v - B.tilt / 2 + h, r: B.v + B.tilt / 2 + h }; }
      push(prev, { l: 1, r: 1 });
      void edges; return out;
    }
    OBJ.boards = {
      make(g, o, id) { return { G: el("g", {}, g), P: [], D: [], DG: null, id: sid46(id || "bd") }; },
      gripPt(o, t, S) { // the board being held up now (by its middle, toward the near end)
        const Q = quadOf(o); if (!Q) return [0, 0];
        const Bs = boardsCfg46(o); let cur = null;
        for (const B of Bs) if (B.at != null && t >= B.at - 0.5 && (!B.nails || !B.nails.length || t <= B.nails[B.nails.length - 1] + 0.2)) cur = B;
        if (!cur) cur = Bs[Bs.length - 1];
        const e = boardEdges46(Q, cur, Math.max(t, (cur.at ?? 0) + 0.3), o) || boardEdges46(Q, { ...cur, at: null }, t, o);
        return L2(e.L, e.R, o.hold ?? 0.38);
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; if (!S) return;
        if (!E._ad) { E._ad = true; if (o.layer !== "back") { const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; } }
        if (!E.DG) { E.BG = el("g", {}, E.G); E.DG = el("g", {}, E.G); }
        const Q = quadOf(o); E.G.setAttribute("opacity", on && Q ? 1 : 0); if (!on || !Q) return;
        const H = Math.hypot(Q[3][0] - Q[0][0], Q[3][1] - Q[0][1]), fy = o.floor ?? Math.max(Q[2][1], Q[3][1]) + H * 0.9;
        o._z = o.z ?? fy + 0.5;
        const s = o.s || scaleAt(S.plate, fy, (Q[0][0] + Q[1][0]) / 2), sw = clamp(1.0 * s, 1.1, 3.4), cmds = [], puffs = [];
        boardsCfg46(o).forEach((B, k) => {
          let e = boardEdges46(Q, B, t, o); if (!e) return;
          const col = B.color || o.color || ["#a7825a", "#9b774f", "#b18b61", "#94704a"][k % 4];
          let pts = e.pts;
          // springing off: the nails pop at one end, it swings out about the other, then drops to the floor and lies there
          if (B.off != null && t >= B.off) {
            const a = t - B.off, piv = B.dir > 0 ? e.L : e.R, sw1 = smooth(clamp(a / 0.16, 0, 1)) * 32 * B.dir;
            const rotAbout = (p, c, deg) => { const r = deg * D2R, cs = Math.cos(r), sn = Math.sin(r), d = [p[0] - c[0], p[1] - c[1]]; return [c[0] + d[0] * cs - d[1] * sn, c[1] + d[0] * sn + d[1] * cs]; };
            pts = pts.map((p) => rotAbout(p, piv, sw1));
            if (a > 0.16) {
              const b = a - 0.16, c0 = pts.reduce((m, p) => [m[0] + p[0] / 4, m[1] + p[1] / 4], [0, 0]), g = 1200 * s / 1.8, drop = Math.max(0, fy - c0[1] - 2 * s), tl = Math.sqrt((2 * drop) / g), bb = Math.min(b, tl);
              const dy = 0.5 * g * bb * bb, dx = B.dir * 30 * s * bb, rot = b < tl ? B.dir * B.spin * b : 0;
              const W = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]), th = Math.max(3, B.th * H * 0.35);
              if (b < tl) pts = pts.map((p) => rotAbout([p[0] + dx, p[1] + dy], [c0[0] + dx, c0[1] + dy], rot));
              else { const cx = c0[0] + dx, cy = fy - th / 2; pts = [[cx - W / 2, cy - th / 2], [cx + W / 2, cy - th / 2 + 2], [cx + W / 2, cy + th / 2 + 2], [cx - W / 2, cy + th / 2]]; if (b - tl < 0.6) puffs.push({ t: B.off + 0.16 + tl, x: cx, y: fy, r: 9 * s, dur: 0.6, seed: k }); }
            }
            if (a < 0.6) puffs.push({ t: B.off, x: piv[0] + (B.dir > 0 ? 1 : -1) * 0, y: piv[1], r: 4 * s, dur: 0.45, seed: k + 3, color: "#cbbfa8" });
          }
          const z0 = 100 - k * 0.01;
          cmds.push({ d: polyD46(pts), fill: col, sw, z: z0 });
          // grain + edge shadow
          const gr = [0.32, 0.6].map((f) => `M${P46(L2(pts[0], pts[3], f + (B.grain - 0.5) * 0.08))} L${P46(L2(pts[1], pts[2], f))}`).join(" ");
          cmds.push({ d: gr, fill: "none", stroke: shade46(col, -0.28), sw: sw * 0.6, z: z0 - 0.001 });
          cmds.push({ d: `M${P46(pts[3])} L${P46(pts[2])}`, fill: "none", stroke: shade46(col, -0.42), sw: sw * 1.4, z: z0 - 0.002 });
          // the crack: a jagged split along the middle that opens a little
          if (B.crack != null && t >= B.crack) {
            const u = smooth(clamp((t - B.crack) / 0.18, 0, 1)), m0 = L2(pts[0], pts[3], 0.5), m1 = L2(pts[1], pts[2], 0.5); let d = `M${P46(L2(m0, m1, 0.5 - 0.42 * u))}`;
            for (let j = 1; j <= 8; j++) { const f = 0.5 - 0.42 * u + (0.84 * u * j) / 8, p = L2(m0, m1, f), w = (j % 2 ? 1 : -1) * B.th * H * 0.18; d += ` L${P46([p[0], p[1] + w])}`; }
            cmds.push({ d, fill: "none", stroke: INK, sw: sw * 1.1, z: z0 - 0.003 });
          }
          // nails: two each end (a dark head, a light glint); a hit = a spark + the board judders
          const NP = [[0.03, 0.28], [0.03, 0.72], [0.97, 0.28], [0.97, 0.72]].map(([u, v]) => L2(L2(pts[0], pts[1], u), L2(pts[3], pts[2], u), v));
          const nails = B.nails, out = B.off != null && t >= B.off;
          NP.forEach((p, j) => {
            const nt = nails ? nails[j] ?? nails[nails.length - 1] : null; if (out || (nt != null && t < nt)) return;
            cmds.push({ d: `M${q1(p[0] - 1.3 * s)},${q1(p[1])} a${q2(1.3 * s)},${q2(1.3 * s)} 0 1,0 ${q2(2.6 * s)},0 a${q2(1.3 * s)},${q2(1.3 * s)} 0 1,0 ${q2(-2.6 * s)},0 Z`, fill: "#3b3d40", sw: sw * 0.5, z: z0 - 0.004 });
            if (nt != null && t - nt < 0.09) cmds.push({ d: `M${q1(p[0] - 5 * s)},${q1(p[1])} L${q1(p[0] + 5 * s)},${q1(p[1])} M${q1(p[0])},${q1(p[1] - 5 * s)} L${q1(p[0])},${q1(p[1] + 5 * s)}`, fill: "none", stroke: "#fff3c8", sw: sw * 0.8, z: z0 - 0.005 });
          });
        });
        pool46(E, E.BG, cmds);
        puffs46(E, E.DG, puffs, t);
      },
    };
    // ---------------------------------------------------------------- 4. furniture in 3-D (box model)
    // a part = { c: [x, y (bottom), z], s: [w, h, d], col: "body" | "top" | "dark" | "#hex", det? } in figure units (100 = a figure ≈ 1.8 m):
    // x across its front, y up, z back (the front face is z − d/2 of the outer box). Origin = the middle of its footprint on the floor.
    const FUR = {
      desk: { W: 78, D: 40, H: 42, body: "#cfc6b4", top: "#d9cfba", dark: "#5d646b", parts: [
        { c: [0, 39, 0], s: [78, 3, 40], col: "top" }, { c: [-36.5, 0, 0], s: [3, 39, 36], col: "dark" }, { c: [26, 0, 0], s: [24, 39, 36], col: "body", det: "drawers3" }, { c: [-6, 20, 14], s: [56, 15, 2], col: "body" }] },
      table: { W: 90, D: 50, H: 42, body: "#b48a5e", top: "#c29a6c", dark: "#7a5a3a", parts: [
        { c: [0, 39, 0], s: [90, 3, 50], col: "top" }, { c: [-42, 0, -22], s: [3, 39, 3], col: "dark" }, { c: [42, 0, -22], s: [3, 39, 3], col: "dark" }, { c: [-42, 0, 22], s: [3, 39, 3], col: "dark" }, { c: [42, 0, 22], s: [3, 39, 3], col: "dark" },
        { c: [0, 34, -23], s: [82, 5, 1.5], col: "body" }] },
      wardrobe: { W: 56, D: 33, H: 110, body: "#9c7a55", top: "#a9865f", dark: "#5e4630", parts: [
        { c: [0, 0, 0], s: [54, 3, 31], col: "dark" }, { c: [0, 3, 0], s: [56, 104, 33], col: "body", det: "doors2" }, { c: [0, 107, 0], s: [59, 3, 35], col: "top" }] },
      fridge: { W: 33, D: 36, H: 100, body: "#e6e9e5", top: "#f2f4f1", dark: "#8d9399", parts: [{ c: [0, 0, 0], s: [33, 100, 36], col: "body", det: "fridge" }] },
      sofa: { W: 105, D: 50, H: 47, body: "#6f7f8f", top: "#7f8fa0", dark: "#2f3337", parts: [
        { c: [0, 3, 0], s: [105, 17, 50], col: "body" }, { c: [0, 20, 19], s: [105, 27, 12], col: "body" }, { c: [-48, 20, 0], s: [9, 13, 50], col: "body" }, { c: [48, 20, 0], s: [9, 13, 50], col: "body" },
        { c: [-21.5, 20, -6], s: [42, 7, 38], col: "top" }, { c: [21.5, 20, -6], s: [42, 7, 38], col: "top" },
        { c: [-46, 0, -20], s: [4, 3, 4], col: "dark" }, { c: [46, 0, -20], s: [4, 3, 4], col: "dark" }, { c: [-46, 0, 20], s: [4, 3, 4], col: "dark" }, { c: [46, 0, 20], s: [4, 3, 4], col: "dark" }] },
      bookshelf: { W: 50, D: 17, H: 105, body: "#8b6b48", top: "#9a7a55", dark: "#4b3a28", parts: [
        { c: [0, 4, 8], s: [44, 98, 1], col: "dark" }, { c: [-23.5, 0, 0], s: [3, 105, 17], col: "body" }, { c: [23.5, 0, 0], s: [3, 105, 17], col: "body" }, { c: [0, 102, 0], s: [50, 3, 17], col: "top" },
        { c: [0, 0, 0], s: [44, 4, 17], col: "body" }, { c: [0, 28, 0], s: [44, 2, 17], col: "top", det: "books" }, { c: [0, 53, 0], s: [44, 2, 17], col: "top", det: "books" }, { c: [0, 78, 0], s: [44, 2, 17], col: "top", det: "books" }, { c: [0, 4, 0], s: [44, 0.01, 17], col: "top", det: "books" }] },
      cabinet: { W: 26, D: 36, H: 74, body: "#a9b0b5", top: "#b8bec2", dark: "#5d646b", parts: [{ c: [0, 0, 0], s: [26, 74, 36], col: "body", det: "drawers4" }] },
      chair: { W: 25, D: 25, H: 50, body: "#7a5a3a", top: "#8a6a48", dark: "#5c4029", parts: [
        { c: [0, 22, 0], s: [25, 3, 25], col: "top" }, { c: [-10.5, 0, -10.5], s: [2.4, 22, 2.4], col: "body" }, { c: [10.5, 0, -10.5], s: [2.4, 22, 2.4], col: "body" },
        { c: [-10.5, 0, 10.5], s: [2.4, 50, 2.4], col: "body" }, { c: [10.5, 0, 10.5], s: [2.4, 50, 2.4], col: "body" }, { c: [0, 38, 10.8], s: [21, 11, 2], col: "body" }] },
      mattress: { W: 75, D: 106, H: 12, body: "#e8e2d6", top: "#f1ece2", dark: "#b9b2a4", parts: [{ c: [0, 0, 0], s: [75, 12, 106], col: "body", det: "quilt" }] },
    };
    const furSpec = (o) => { const K = FUR[o.kind] || FUR.table, k = { ...K }; if (o.color) k.body = o.color; if (o.top) k.top = o.top; return k; };
    // the yaw / lay / tilt / topple of a piece: a local point (x, y up, z back) → its offset in the floor frame (x, y up, z back), on the floor
    function orient46(o, K, t, extra) {
      const lay = o.lay, Rs = [];
      if (lay === "side") Rs.push(["z", 90]); else if (lay === "side_r") Rs.push(["z", -90]); else if (lay === "back") Rs.push(["x", 90]); else if (lay === "front") Rs.push(["x", -90]); else if (lay === "stand") Rs.push(["x", -90]);
      const rot = (p, ax, deg) => { const r = deg * D2R, c = Math.cos(r), s = Math.sin(r); if (ax === "z") return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; if (ax === "x") return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
      // bounding box after lay (re-floored)
      const corners = [];
      for (const P of K.parts) for (const dx of [-0.5, 0.5]) for (const dy of [0, 1]) for (const dz of [-0.5, 0.5]) corners.push([P.c[0] + dx * P.s[0], P.c[1] + dy * P.s[1], P.c[2] + dz * P.s[2]]);
      const laid = corners.map((p) => Rs.reduce((q, [ax, d]) => rot(q, ax, d), p));
      const minY = Math.min(...laid.map((p) => p[1])), bx = [Math.min(...laid.map((p) => p[0])), Math.max(...laid.map((p) => p[0]))], bz = [Math.min(...laid.map((p) => p[2])), Math.max(...laid.map((p) => p[2]))];
      const tilt = kv46(o.tilt, t, 0), TP = extra && extra.topple;
      return {
        bx, bz, H: Math.max(...laid.map((p) => p[1])) - minY,
        f: (p) => {
          let q = Rs.reduce((r, [ax, d]) => rot(r, ax, d), p); q = [q[0], q[1] - minY, q[2]];
          if (tilt) { const c = [0, 0, bz[1]], d = [q[0] - c[0], q[1] - c[1], q[2] - c[2]], r = rot(d, "x", tilt); q = [r[0] + c[0], r[1] + c[1], r[2] + c[2]]; } // leaning back about the rear-bottom edge
          if (TP && TP.a) { const e = TP.edge, c = e === "front" ? [0, 0, bz[0]] : e === "back" ? [0, 0, bz[1]] : e === "left" ? [bx[0], 0, 0] : [bx[1], 0, 0], d = [q[0] - c[0], q[1] - c[1], q[2] - c[2]];
            const fb50 = FIX50.on(o) ? -1 : 1; /* motion 50: front / back turned the wrong way (sank ~60 px through the floor) */ const r = e === "front" ? rot(d, "x", fb50 * TP.a) : e === "back" ? rot(d, "x", -fb50 * TP.a) : e === "left" ? rot(d, "z", TP.a) : rot(d, "z", -TP.a); q = [r[0] + c[0], r[1] + c[1], r[2] + c[2]]; }
          return q;
        },
      };
    }
    // where a piece stands now: { x, y (its floor point, screen), yaw, lift (units off the floor: stacked), shake / skid applied }
    function furPos46(S, o, t, depth) {
      let x = o.x, y = o.y, yaw = o.yaw ?? 0, mv = 0;
      for (const m of o.moves || []) {
        if (t < m.at) break;
        const u = EASE[m.ease || "inOut"](clamp((t - m.at) / Math.max(0.01, m.dur ?? 1.5), 0, 1));
        if (u > 0 && u < 1) mv = Math.sin(u * Math.PI);
        x = lerp(x, m.to[0], u); y = lerp(y, m.to[1], u); if (m.yaw != null) yaw = lerp(yaw, m.yaw, u);
        if (u < 1) break;
      }
      let lift = 0;
      if (o.stack && (depth || 0) < 4) { const B = objById(S, o.stack); if (B && B.o.type === "furniture") { const P = furPos46(S, B.o, t, (depth || 0) + 1), KB = furSpec(B.o), OB = orient46(B.o, KB, t); x = P.x + (o.dx ?? 0); y = P.y + (o.dy ?? 0); lift = P.lift + OB.H - (o.sink ?? furSpec(o).sink ?? 0); const tp = topAt46(B.o, t);
        // motion 50: a piece stacked on one that is already DOWN when the shot starts (topple.at ≤ 0) sits on its toppled shape
        const down50 = tp && FIX50.on(o) && tp.at + (tp.dur ?? 0.7) <= 0;
        if (down50) { const L50 = topH50(B.o, KB, tp), cy = Math.cos((P.yaw ?? 0) * D2R), sy = Math.sin((P.yaw ?? 0) * D2R), G0 = g3(S, P.x, P.y), Q = pj46(S, [G0[0] + L50.cx * cy + L50.cz * sy, G0[1], G0[2] - L50.cx * sy + L50.cz * cy]);
          x = Q[0] + (o.dx ?? 0); y = Q[1] + (o.dy ?? 0); lift = P.lift + L50.h - (o.sink ?? furSpec(o).sink ?? 0); } // on top of the lying body, not over its old footprint
        if (tp && !o.topple && !down50) { const fall = smooth(clamp((t - tp.at - 0.1) / 0.45, 0, 1)); lift *= 1 - fall; x += (tp.sx || 0) * 40 * fall; y += (tp.sy || 18) * fall; } } }
      // skid (pushed by the hits) along `push` (screen px per px of skid; default toward the camera) + shake
      const sk = kv46(o.skid, t, 0) + (o._sk46 ? kv46(o._sk46, t, 0) : 0), pd = o.push || [0, 1], pl = Math.hypot(pd[0], pd[1]) || 1;
      x += (sk * pd[0]) / pl; y += (sk * pd[1]) / pl;
      let jx = 0, jy = 0; for (const [a, d, amp] of [...(o.shake || []), ...(o._sh46 || [])]) if (t >= a && t < a + d) { const k = 1 - (t - a) / d; jx += Math.sin((t - a) * 63) * (amp ?? 3) * k; jy += Math.cos((t - a) * 47) * (amp ?? 3) * 0.3 * k; }
      return { x, y, yaw, lift, jx, jy, rock: mv * Math.sin(t * 11) * 1.2 };
    }
    // motion 50: a piece lying where its topple left it — its height and the middle of its body in its own floor frame (x across, z back)
    function topH50(o, K, T) { const OR = orient46(o, K, 0, { topple: { a: 90, edge: T.dir || "front" } }), Q = []; for (const P of K.parts) for (const dx of [-0.5, 0.5]) for (const dy of [0, 1]) for (const dz of [-0.5, 0.5]) Q.push(OR.f([P.c[0] + dx * P.s[0], P.c[1] + dy * P.s[1], P.c[2] + dz * P.s[2]]));
      const mx = (i, f) => f(...Q.map((q) => q[i])); return { h: mx(1, Math.max) - Math.max(0, -mx(1, Math.min)), cx: (mx(0, Math.min) + mx(0, Math.max)) / 2, cz: (mx(2, Math.min) + mx(2, Math.max)) / 2 }; }
    function topAt46(o, t) { const T = o.topple || o._top46; if (!T || t < T.at) return null; return T; }
    function furGeom46(S, o, t) {
      const K = furSpec(o), P = furPos46(S, o, t), T = topAt46(o, t);
      let ta = 0; if (T) { const u = clamp((t - T.at) / (T.dur ?? 0.7), 0, 1); ta = u < 1 ? 90 * u * u : 90; if (u >= 1) { const b = t - T.at - (T.dur ?? 0.7); ta = 90 - 6 * Math.exp(-b * 9) * Math.abs(Math.sin(b * 22)); } }
      const OR = orient46(o, K, t, T ? { topple: { a: ta + P.rock, edge: T.dir || "front" } } : P.rock ? { topple: { a: P.rock, edge: "left" } } : null);
      const G0 = g3(S, P.x + P.jx, P.y + P.jy), cy = Math.cos((P.yaw ?? 0) * D2R), sy = Math.sin((P.yaw ?? 0) * D2R);
      const W3 = (p) => { const q = OR.f(p); return [G0[0] + q[0] * cy + q[2] * sy, G0[1] - q[1] - P.lift, G0[2] - q[0] * sy + q[2] * cy]; };
      return { K, P, OR, W3, G0, cy, sy, T, ta };
    }
    // the box model's faces → cmds (3-D points through W3; details on the front / top faces)
    function boxCmds46(S, K, W3, sw, cmds, zBias) {
      const colOf = (c) => (c === "body" ? K.body : c === "top" ? K.top : c === "dark" ? K.dark : c || K.body);
      const FACES = [["front", [0, 1, 2, 3]], ["back", [5, 4, 7, 6]], ["left", [4, 0, 3, 7]], ["right", [1, 5, 6, 2]], ["top", [3, 2, 6, 7]], ["bottom", [4, 5, 1, 0]]];
      for (const P of K.parts) {
        const [cx, cy, cz] = P.c, [w, h, d] = P.s, x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, y0 = cy, y1 = cy + h;
        const L = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], V = L.map(W3);
        const ctr = V.reduce((m, p) => vadd(m, vmul(p, 1 / 8)), [0, 0, 0]), base = colOf(P.col);
        for (const [name, ix] of FACES) {
          const F = ix.map((k) => V[k]), fc = F.reduce((m, p) => vadd(m, vmul(p, 0.25)), [0, 0, 0]);
          let n = vnorm(vcross(vsub(F[1], F[0]), vsub(F[3], F[0])));
          if (vdot(n, vsub(fc, ctr)) < 0) n = vmul(n, -1);
          if (vdot(n, fc) >= -1e-6) continue; // facing away from the camera
          const sc = pj46.bind(null, S), Q = F.map(sc), lightK = n[1] < -0.5 ? 0.16 : n[1] > 0.5 ? -0.35 : n[0] > 0.3 ? -0.14 : n[0] < -0.3 ? -0.06 : 0;
          const z = Math.hypot(fc[0], fc[1], fc[2]) + (zBias || 0);
          cmds.push({ d: polyD46(Q), fill: shade46(base, lightK), sw, z });
          // details on the face the detail names (front = the local front, top = the top): a bilinear map over the projected face
          if (!P.det || !((name === "front" && P.det !== "quilt") || (name === "top" && P.det === "quilt") || (name === "top" && P.det === "books"))) continue;
          const B = (u, v) => QP([Q[3], Q[2], Q[1], Q[0]], u, v); // u across, v down the face (front: TL = top-left)
          const ln = (a, b, c, w) => cmds.push({ d: `M${P46(a)} L${P46(b)}`, fill: "none", stroke: c || INK, sw: (w ?? 0.8) * sw, z: z - 0.01 });
          const rect = (u0, v0, u1, v1, fill, w) => cmds.push({ d: polyD46([B(u0, v0), B(u1, v0), B(u1, v1), B(u0, v1)]), fill, sw: (w ?? 0.6) * sw, z: z - 0.01 });
          if (P.det === "drawers3" || P.det === "drawers4") { const n2 = P.det === "drawers3" ? 3 : 4; for (let j = 1; j < n2; j++) ln(B(0.04, j / n2), B(0.96, j / n2)); for (let j = 0; j < n2; j++) rect(0.38, (j + 0.42) / n2, 0.62, (j + 0.58) / n2, K.dark); }
          else if (P.det === "doors2") { ln(B(0.5, 0.02), B(0.5, 0.98)); rect(0.43, 0.42, 0.46, 0.58, K.dark); rect(0.54, 0.42, 0.57, 0.58, K.dark); ln(B(0.06, 0.06), B(0.44, 0.06), shade46(K.body, -0.25), 0.6); ln(B(0.56, 0.06), B(0.94, 0.06), shade46(K.body, -0.25), 0.6); }
          else if (P.det === "fridge") { ln(B(0.02, 0.36), B(0.98, 0.36)); rect(0.82, 0.12, 0.88, 0.3, K.dark); rect(0.82, 0.42, 0.88, 0.7, K.dark); }
          else if (P.det === "quilt") { for (let a = 1; a < 5; a++) for (let b = 1; b < 7; b++) { const p = B(a / 5, b / 7); cmds.push({ d: `M${q1(p[0] - 0.7 * sw)},${q1(p[1])} l${q2(1.4 * sw)},0`, fill: "none", stroke: shade46(K.body, -0.3), sw: 0.9 * sw, z: z - 0.01 }); } }
          else if (P.det === "books" && name === "top") { // a row of books standing on this shelf board, flush with its front edge (front plane = the board's front edge)
            const bc = ["#8c3b32", "#2f5a7a", "#c9a24a", "#3f6b45", "#6b4a7a", "#b0563a", "#2c3e50", "#a8894a"], r = rng(hash("bk45" + cx + cy));
            let u = 0.02; while (u < 0.94) { const bw = 0.05 + r() * 0.05, bh = 14 + r() * 8, u1 = Math.min(0.97, u + bw); const p0 = lerp(x0, x1, u), p1 = lerp(x0, x1, u1);
              const BQ = [[p0, y1 + bh, z0 + 0.6], [p1, y1 + bh, z0 + 0.6], [p1, y1, z0 + 0.6], [p0, y1, z0 + 0.6]].map(W3); const bfc = BQ.reduce((m, p) => vadd(m, vmul(p, 0.25)), [0, 0, 0]);
              cmds.push({ d: polyD46(BQ.map(sc)), fill: bc[Math.floor(r() * bc.length)], sw: 0.7 * sw, z: Math.hypot(bfc[0], bfc[1], bfc[2]) - 0.02 }); u = u1 + 0.004; }
          }
        }
      }
    }
    OBJ.furniture = {
      make(g, o, id) { return { G: el("g", {}, g), P: [], D: [], id: sid46(id || "fu") }; },
      gripPt(o, t, S) { // the pusher's hands: the middle of the face opposite the move it is in (else its front), at hand height
        S = S || o._stage; if (!S) return [o.x, o.y];
        const Gm = furGeom46(S, o, t), mv = (o.moves || []).find((m) => t >= m.at - 0.8 && t <= m.at + (m.dur ?? 1.5) + 0.2) || (o.moves || [])[0];
        let dir = [0, 0, -1];
        if (mv) { const a = g3(S, mv._from ? mv._from[0] : Gm.P.x, mv._from ? mv._from[1] : Gm.P.y), b = g3(S, mv.to[0], mv.to[1]); const d = vsub(b, a); d[1] = 0; if (Math.hypot(d[0], d[2]) > 1) dir = vnorm(d); }
        const hx = Math.abs(dir[0] * Gm.cy - dir[2] * Gm.sy) * (Gm.OR.bx[1] - Gm.OR.bx[0]) / 2 + Math.abs(dir[0] * Gm.sy + dir[2] * Gm.cy) * (Gm.OR.bz[1] - Gm.OR.bz[0]) / 2;
        if (mv && mv.drag) dir = vmul(dir, -1); // dragged (moves[].drag, 2026-11-25 gun_rack pass): his hands on the face toward the move — he walks backward ahead of it
        const h = Math.min(Gm.OR.H * 0.78, 52), p = vsub(vadd(Gm.G0, [0, -h - Gm.P.lift, 0]), vmul(dir, hx));
        return pj46(S, p);
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; if (!S) return;
        if (!E._ad) { E._ad = true; if (o.layer !== "back") { const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; } }
        E.G.setAttribute("opacity", on ? 1 : 0);
        const Gm = furGeom46(S, o, t);
        o._z = o.z ?? Gm.P.y + (o.zb ?? 0) + (o.stack ? 0.3 : 0);
        // pushed: the pusher at its side stays in front of it (same depth: his hands are on its near face)
        for (const m of o.moves || []) { if (!m.by || t < m.at - 0.6 || t > m.at + (m.dur ?? 1.5) + 0.4) continue; for (const k of list46(m.by)) { const B = S.actors[k], c = B && B.cur; if (c && !c.hidden) o._z = Math.min(o._z, (c.z ?? c.y) - 0.5); } }
        if (!on) return;
        if (!E.BG) { E.BG = el("g", {}, E.G); E.DG = el("g", {}, E.G); }
        const s = scaleAt(S.plate, Gm.P.y, Gm.P.x), sw = clamp(0.9 * s, 1.1, 3.2), cmds = [];
        boxCmds46(S, Gm.K, Gm.W3, sw, cmds, 0);
        pool46(E, E.BG, cmds);
        const puffs = []; const T = Gm.T; if (T) { const land = T.at + (T.dur ?? 0.7); if (t >= land && t < land + 0.8) puffs.push({ t: land, x: Gm.P.x, y: Gm.P.y, r: 15 * s, dur: 0.7, seed: 1 }, { t: land + 0.04, x: Gm.P.x + 24 * s, y: Gm.P.y, r: 11 * s, dur: 0.6, seed: 2 }); }
        puffs46(E, E.DG, puffs, t);
      },
    };
    // pair_carry loads: the furniture kinds carried by two (the box model in pair_carry's 3-D frame: along the carry = the longer side)
    if (PC25 && PC25.LOAD) for (const kind of Object.keys(FUR)) {
      const name = kind === "cabinet" ? "filing_cabinet" : kind; if (PC25.LOAD[name]) continue;
      const K = FUR[kind], long = Math.max(K.W, K.D), swap = K.D > K.W;
      PC25.LOAD[name] = { kind: "box", span: Math.max(20, long - 10), over: 5, w: swap ? K.W : K.D, h: K.H, color: K.body, draw: (X) => {
        const { p0, p1, sd, up, sw, P3, cmds } = X, Lw = swap ? K.D : K.W;
        const W3 = (p) => { const lx = swap ? p[2] : p[0], lz = swap ? -p[0] : p[2], u = (lx + Lw / 2) / Lw; return P3(X.v3.lerp(p0, p1, u), lz, p[1] - (K.H - 3)); };
        const local = []; boxCmds46(X.S, K, W3, sw * 0.9, local, 0); for (const c of local) cmds.push(c);
      } };
    }

    // ---------------------------------------------------------------- 5. assault: the conductor of a barricade under attack (draws dust off the door)
    // { type: "assault", door?: "<plates_meta door>", hits: [t…] | { from, to, every }, give? (0.035: the door opens this much per hit and
    //   settles back to `hold`), hold? (the door's open value between hits; default its value at the first hit), creep? (0: added to hold per hit
    //   — "a finger's width more each time"), pieces?: ["<id>"] (furniture / boards / door_rack / barricade taking the hits), skid? (px per hit, 3),
    //   brace?: ["<actor>"], breach?: t | { at, open? (0.16), arms? (4), faces?, actors?, side? }, collapse?: t | { at, open? (1), dir? },
    //   amp? (shake px, 3), dust?: false }
    const hitList46 = (h) => { if (!h) return []; if (Array.isArray(h)) return h.map((x) => (typeof x === "number" ? x : x.at)).filter((x) => typeof x === "number"); const out = []; for (let t = h.from ?? 0; t <= (h.to ?? (h.from ?? 0) + 4) + 1e-6; t += Math.max(0.2, h.every ?? 0.8)) out.push(Math.round(t * 1000) / 1000); return out; };
    OBJ.assault = {
      make(g, o, id) { return { G: el("g", {}, g), P: [], D: [], id: sid46(id || "as") }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; if (!S) return;
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on || o.dust === false) return;
        const D = o.door && (plateMeta(S.plate).doors || {})[o.door]; if (!D) return;
        const Q = D.quad, s = scaleAt(S.plate, Math.max(Q[2][1], Q[3][1]), (Q[0][0] + Q[1][0]) / 2), puffs = [];
        // dust sifting down off the door's top edge on each hit
        for (const T of o._hl46 || []) { if (t < T || t > T + 0.9) continue; for (let j = 0; j < 3; j++) { const p = L2(Q[0], Q[1], 0.2 + 0.3 * j), a = t - T; puffs.push({ t: T + j * 0.03, x: p[0], y: p[1] + 40 * a * a * 9, r: 4 * s, dur: 0.8, seed: j, color: "#c8c1b2" }); } }
        puffs46(E, E.G, puffs, t);
        o._z = o.z ?? Math.max(Q[2][1], Q[3][1]) + 0.2;
      },
    };

    // ---------------------------------------------------------------- 6. mount: steps → the engine's own steps; assault → keys on the pieces
    // shot data is mounted again after an LRU eviction: keys this pass writes onto other objects are rebuilt from their written values
    const orig46 = (q, keys) => { if (!q._orig46) hid46(q, "_orig46", Object.fromEntries(keys.map((k) => [k, q[k]]))); else for (const k of keys) { if (q._orig46[k] === undefined) delete q[k]; else q[k] = q._orig46[k]; } };
    const sortDo = (A) => { A.do = (A.do || []).sort((a, b) => a.t - b.t); };
    const hsAt = (S, A, x, y) => (A.s || scaleAt(S.plate, y, x) * (A.scale || 1)) * (A.spec.height || 1);
    const toolOf = (A) => { const p = A.prop, ty = p && (typeof p === "string" ? p : p.type); return ty || ""; };
    const TWO_HAND = /axe|sledge|bat|halligan|pry_bar|crowbar|shovel|spade|pick|pitchfork|bar$|club|rake|hoe|steel_bar|fire_axe/;
    const STAB = /knife|screwdriver|dagger|kunai|scissors|shears|bayonet|spike|chisel|skewer|awl/;
    function armWristAt(S, o, i, t) { // an arm's free wrist at t (mount time: the openings from the keys)
      const OPs = openings46(S, o, t); if (!OPs.length) return null;
      const fl = Math.max(...OPs.map((p) => p.floor ?? p.pts[2][1])), s = (typeof o.s === "number" && o.s) || scaleAt(S.plate, o.floor ?? fl, (OPs[0].a[0] + OPs[0].b[0]) / 2), cfg = o._cfg46 || hid46(o, "_cfg46", armCfg46(o, Math.max(1, OPs.length)));
      const A = cfg[i]; if (!A) return null; const G = armAt46(S, o, { ...A }, OPs, i, Math.max(t, (A.at ?? o.out ?? o.at ?? 0) + A.lag + 0.4), s, (o.reach ?? 34) * s); return G ? { w: G.w, root: G.root, s: G.s } : null;
    }
    // poses built for the height they work at (figure units above the feet): the board hand on the board, the hammer onto it / the blow onto the arm
    function legsFor46(h) {
      if (h >= 60) return { lean: 4, bob: 2, legs: [{ a: 12, k: 6 }, { a: -10, k: 2 }] };
      if (h >= 38) return { lean: 20, bob: 9, legs: [{ a: 26, k: 30 }, { a: -18, k: 10 }] };
      const K = POSE.kneel ? POSE.kneel() : null; return { lean: 10, bob: K ? K.bob || 0 : 30, legs: K ? K.legs : [{ a: 80, k: 100 }, { a: -10, k: 100 }] };
    }
    function nailPose46(kind, h) {
      const L = legsFor46(h), y = -Math.max(10, h);
      if (kind === "hold") return { ...L, ht: h >= 60 ? -4 : 6, arms: [{ ik: [20, y - 3], elbow: "down" }, { ik: [21, y + 5], elbow: "down" }] };
      if (kind === "up") return { ...L, lean: L.lean - 4, ht: h >= 60 ? -4 : 6, arms: [{ ik: [20, y - 1], elbow: "down" }, { a: 160, e: 96 }] };
      return { ...L, lean: L.lean + 3, ht: h >= 60 ? 0 : 8, arms: [{ ik: [20, y - 1], elbow: "down" }, { ik: [20, y + 3], elbow: "down" }] };
    }
    function blowPose46(kind, h, dx, two, stab) {
      const x = clamp(dx, 14, 30);
      if (h < 16) { // at the floor (hands under a door): a stomp
        if (kind === "wind") return { lean: -4, bob: 2, ht: 6, legs: [{ a: 66, k: 98 }, { a: -6, k: 4 }], arms: [{ a: 32, e: 30 }, { a: -22, e: 40 }] };
        return { lean: 10, bob: 5, ht: 12, legs: [{ ik: [clamp(dx, 10, 28), -1] }, { a: -14, k: 10 }], arms: [{ a: 30, e: 34 }, { a: -26, e: 36 }] };
      }
      const L = legsFor46(h + 22), y = -h;
      if (kind === "wind") return two ? { ...L, lean: L.lean - 12, ht: -4, arms: [{ a: 166, e: 30 }, { a: 172, e: 24 }] } : { ...L, lean: L.lean - 8, ht: -2, arms: [{ a: 48, e: 30 }, stab ? { a: 40, e: 120 } : { a: 168, e: 44 }] };
      if (two) return { ...L, lean: L.lean + 16, ht: 8, arms: [{ ik: [x - 4, y + 2], elbow: "down" }, { ik: [x - 2, y], elbow: "down" }] };
      return { ...L, lean: L.lean + (stab ? 10 : 14), ht: 6, arms: [{ a: 30, e: 34 }, { ik: [x, y], elbow: "down" }] };
    }
    function pre46(S) {
      const st = S.shot.stage;
      const gaps = S.objs.filter((ob) => ob.o.type === "gap_arms"), furn = S.objs.filter((ob) => ob.o.type === "furniture"), boards = S.objs.filter((ob) => ob.o.type === "boards"), asl = S.objs.filter((ob) => ob.o.type === "assault");
      const anyStep = S.list.some((A) => (A.do || []).some((q) => q.hit_arm));
      if (!gaps.length && !furn.length && !boards.length && !asl.length && !anyStep) return;
      S._b46 = { ev: [] };
      for (const ob of gaps) { const o = ob.o; hid46(o, "_h46", {}); for (const H of list46(o.hits)) { const h = typeof H === "number" ? { at: H, arm: 0 } : H; (o._h46[h.arm ?? 0] ||= []).push({ at: h.at, chop: !!h.chop, spin: h.spin }); } }
      // 6a. assault: the hits → the door's open keys + shake, the pieces' skid / shake, boards crack / off, bracers jolt; breach / collapse
      for (const ob of asl) {
        const o = ob.o, HL = hitList46(o.hits); hid46(o, "_hl46", HL);
        const amp = o.amp ?? 3, give = o.give ?? 0.035, creep = o.creep ?? 0;
        const br = o.breach == null ? null : typeof o.breach === "number" ? { at: o.breach } : o.breach, co = o.collapse == null ? null : typeof o.collapse === "number" ? { at: o.collapse } : o.collapse;
        const D = o.door && (plateMeta(S.plate).doors || {})[o.door];
        let door = o.door ? S.objs.find((x) => x.o.door === o.door && (x.o.type === "hinge" || x.o.type === "slidedoor")) : null;
        if (o.door && !D) warn46(S, `assault: door "${o.door}" is not measured on plate ${S.plate}`);
        if (o.door && D && !door) { const no = { type: D.kind === "slide" ? "slidedoor" : "hinge", door: o.door, open: 0, _stage: S }; const g = el("g", {}, null); door = { o: no, g, E: OBJ[no.type].make(g, no, sid46(S.shot.id) + "as46d"), sortable: true }; S.objs.push(door); }
        if (door) {
          orig46(door.o, ["open", "shake"]);
          const d0 = door.o, base = kv46(d0.open, HL.length ? HL[0] - 0.01 : 0, 0), K = Array.isArray(d0.open) ? d0.open.filter((k) => k[0] < (HL[0] ?? 1e9)) : [[0, base]];
          let hold = o.hold ?? base;
          for (const T of HL) { if ((br && T >= br.at) || (co && T >= co.at)) break; K.push([T, hold], [T + 0.07, hold + give], [T + 0.42, hold + creep]); hold += creep; }
          if (br) { K.push([br.at, hold], [br.at + 0.12, br.open ?? 0.16]); hold = br.open ?? 0.16; for (const T of HL) if (T > br.at + 0.15 && (!co || T < co.at)) K.push([T, hold], [T + 0.07, hold + give * 1.4], [T + 0.4, hold]); }
          if (co) K.push([co.at, hold], [co.at + 0.3, co.open ?? 1]);
          d0.open = K.sort((a, b) => a[0] - b[0]);
          d0.shake = [...(d0.shake || []), ...HL.map((T) => [T, 0.28, amp])];
          o._doorObj = d0;
        }
        for (const id of list46(o.pieces)) {
          const tg = objById(S, id); if (!tg) { warn46(S, `assault: no object "${id}" to take the hits`); continue; }
          const q = tg.o, HB = HL.filter((T) => !co || T < co.at);
          if (q.type === "furniture") {
            hid46(q, "_sh46", HB.map((T) => [T, 0.3, amp * 0.8]));
            const sk = []; let v = 0; for (const T of HB) { sk.push([T, v], [T + 0.09, v + (o.skid ?? 3)]); v += o.skid ?? 3; } if (co) { sk.push([co.at, v], [co.at + 0.5, v + (co.skid ?? 40)]); }
            hid46(q, "_sk46", sk);
            if (co && !q.topple && (co.topple ?? true) && !q.stack) hid46(q, "_top46", { at: co.at + 0.08, dur: 0.6, dir: co.dir || "front" });
          } else if (q.type === "boards") {
            hid46(q, "_hits46", HB);
            const Bs = boardsCfg46(q), nb = Bs.length;
            HB.forEach((T, k) => { if (k % 2 === 1) { const B = Bs[Math.floor(k / 2) % nb]; if (B && B.crack == null) B.crack = T + 0.02; } });
            if (br) { const B = Bs.slice().sort((a, b) => Math.abs(a.v - 0.5) - Math.abs(b.v - 0.5))[0]; if (B && B.off == null) B.off = br.at + 0.02; }
            if (co) Bs.forEach((B, k) => { if (B.off == null) B.off = co.at + 0.05 * k; });
          } else if (q.type === "door_rack") {
            orig46(q, ["shake", "skid"]);
            q.shake = [...(q.shake || []), ...HB.map((T) => [T, 0.3, amp])];
            const sk = Array.isArray(q.skid) ? q.skid.slice() : []; let v = sk.length ? sk[sk.length - 1][1] : 0; for (const T of HB) { sk.push([T, v], [T + 0.09, v + (o.skid ?? 3)]); v += o.skid ?? 3; } q.skid = sk;
          } else if (q.type === "barricade") { orig46(q, ["topple"]); if (co && q.topple == null) q.topple = co.at; }
        }
        // bracers: each hit jolts them back off the door a little, then they shove back in
        const bracers = list46(o.brace).map((k) => S.actors[k]).filter(Boolean);
        if (S.m46 && D) for (const A of S.list) { if (bracers.includes(A) || A.spec.kind === "animal") continue; const p = poseBefore(A, HL[0] ?? 0); if (!/^brace_(shoulder|back|low)46$/.test(p)) continue; const [x, y] = posBefore(A, HL[0] ?? 0), cx = (D.quad[0][0] + D.quad[1][0] + D.quad[2][0] + D.quad[3][0]) / 4; if (Math.abs(x - cx) < 220 * hsAt(S, A, x, y) / 100 * 1.0 + 120) bracers.push(A); }
        if (D) for (const A of bracers) {
          const cx = (D.quad[0][0] + D.quad[1][0] + D.quad[2][0] + D.quad[3][0]) / 4;
          for (const T of HL) { if (co && T >= co.at) break; const [x] = posBefore(A, T), dir = Math.sign(x - cx) || 1; A.do = [...(A.do || []), { t: T, slide: { d: 3.2, dir, dur: 0.08 }, _b46: 1 }, { t: T + 0.12, slide: { d: 3.2, dir: -dir, dur: 0.32 }, _b46: 1 }]; }
          if (co) { const [x] = posBefore(A, co.at), dir = Math.sign(x - cx) || 1; A.do = [...A.do, { t: co.at, slide: { d: 26, dir, dur: 0.35 }, _b46: 1 }, { t: co.at + 0.05, pose: "brace_low46", blend: 0.3, _b46: 1 }]; }
          sortDo(A);
        }
        // breach: a gap opens — arms (+ faces / actors) through it (a gap_arms on the door's slit)
        if (br && D && (br.arms ?? 4) > 0) {
          const go = { type: "gap_arms", id: (o.id || "as") + "_breach", shape: "slit", doors: [o.door], n: br.arms ?? 4, at: br.at + 0.08, faces: br.faces, actors: br.actors, side: br.side, _stage: S };
          const g = el("g", {}, null); S.objs.push({ o: go, g, E: OBJ.gap_arms.make(g, go, sid46(S.shot.id) + "as46g"), sortable: true }); hid46(go, "_h46", {});
        }
        for (const T of HL) S._b46.ev.push({ t: T, kind: "bang", metal: !!(D && /steel|metal|iron|fire/i.test(String(o.door) + (D.note || ""))), x: D ? (D.quad[0][0] + D.quad[1][0]) / 2 : 960, y: D ? D.quad[2][1] : 900 });
        if (co) S._b46.ev.push({ t: co.at + 0.3, kind: "crash", x: D ? D.quad[2][0] : 960, y: D ? D.quad[2][1] : 900 });
      }
      // 6b. boards put up by an actor: hold each board up, hammer its nails (hammer in hand 1 unless he holds a tool there)
      for (const ob of boards) {
        const o = ob.o; if (!o.by) continue; const A = S.actors[o.by]; if (!A) { warn46(S, `boards ${o.id || ""}: no actor "${o.by}"`); continue; }
        const Bs = boardsCfg46(o).filter((B) => B.at != null).sort((a, b) => a.at - b.at); if (!Bs.length) continue;
        if (!o.id) warn46(S, "boards with `by` need an `id` (the hand grips it)");
        const add = [];
        if (!toolOf(A)) add.push({ t: Bs[0].at - 0.6, prop: { type: "hammer" }, _b46: 1 });
        const Q = quadOf(o);
        for (const B of Bs) {
          const [ax, ay] = posBefore(A, B.at), hsA = hsAt(S, A, ax, ay), e = Q && boardEdges46(Q, { ...B, at: null }, B.at + 0.5, o), mid = e ? L2(e.L, e.R, 0.5) : [ax, ay - 80 * hsA], h = (ay - mid[1]) / hsA;
          add.push({ t: B.at - 0.45, pose: nailPose46("hold", h), blend: 0.3, _b46: 1 }, { t: B.at - 0.3, grip: { obj: o.id, hand: 0 }, _b46: 1 });
          for (const N of B.nails || []) add.push({ t: N - 0.3, pose: nailPose46("up", h), blend: 0.2, _b46: 1 }, { t: N - 0.07, pose: nailPose46("hit", h), blend: 0.07, _b46: 1 }), S._b46.ev.push({ t: N, kind: "nail", x: mid[0], y: mid[1], by: A.key });
          const end = (B.nails && B.nails.length ? B.nails[B.nails.length - 1] : B.at + 0.4) + 0.2;
          add.push({ t: end, pose: nailPose46("hold", h), blend: 0.2, _b46: 1 });
        }
        const last = Bs[Bs.length - 1], tEnd = (last.nails && last.nails.length ? last.nails[last.nails.length - 1] : last.at + 0.4) + 0.3;
        add.push({ t: tEnd, grip: null, _b46: 1 }, { t: tEnd + 0.05, pose: o.after || "stand", blend: 0.35, _b46: 1 });
        A.do = [...(A.do || []), ...add]; sortDo(A);
        for (const B of boardsCfg46(o)) { if (B.crack != null) S._b46.ev.push({ t: B.crack, kind: "crack", x: 960, y: 500 }); if (B.off != null) S._b46.ev.push({ t: B.off, kind: "board_off", x: 960, y: 500 }); }
      }
      for (const ob of boards) { const o = ob.o; if (o.by) continue; for (const B of boardsCfg46(o)) { if (B.crack != null) S._b46.ev.push({ t: B.crack, kind: "crack" }); if (B.off != null) S._b46.ev.push({ t: B.off, kind: "board_off" }); } }
      // 6c. furniture pushed by an actor: he walks to the far side of it, both hands on it, push_walk along with it
      for (const ob of furn) {
        const o = ob.o;
        let cur = [o.x, o.y];
        for (const m of o.moves || []) {
          const from = cur.slice(); cur = m.to.slice(); hid46(m, "_from", from);
          const by = list46(m.by); if (!by.length) continue;
          if (!o.id) { warn46(S, "furniture pushed with `by` needs an `id`"); continue; }
          const a3 = g3(S, from[0], from[1]), b3 = g3(S, m.to[0], m.to[1]), d = vsub(b3, a3); d[1] = 0; const dl = Math.hypot(d[0], d[2]); if (dl < 1) continue;
          const dir = vnorm(d), Gm = furGeom46(S, o, m.at - 0.01), hx = Math.abs(dir[0] * Gm.cy - dir[2] * Gm.sy) * (Gm.OR.bx[1] - Gm.OR.bx[0]) / 2 + Math.abs(dir[0] * Gm.sy + dir[2] * Gm.cy) * (Gm.OR.bz[1] - Gm.OR.bz[0]) / 2;
          by.forEach((key, j) => {
            const A = S.actors[key]; if (!A) { warn46(S, `furniture ${o.id}: no pusher "${key}"`); return; }
            const side = by.length > 1 ? (j ? 1 : -1) * (Gm.OR.bx[1] - Gm.OR.bx[0]) * 0.22 : 0, perp = [-dir[2], 0, dir[0]];
            const dr = m.drag ? -1 : 1; // dragged: he stands on the side it moves toward, facing it, and walks backward (pose drag_back, cycle cqb_drag)
            const back = (hx + 21) * dr, s0 = pj46(S, vadd(vsub(a3, vmul(dir, back)), vmul(perp, side))), s1 = pj46(S, vadd(vsub(b3, vmul(dir, back)), vmul(perp, side)));
            const fc = (Math.abs(m.to[0] - from[0]) > 4 ? Math.sign(m.to[0] - from[0]) : (A.face || 1)) * dr, dur = m.dur ?? 1.5, here = posBefore(A, m.at - 0.5);
            const add = [];
            if (m.drag) {
              if (Math.hypot(here[0] - s0[0], here[1] - s0[1]) > 3) add.push({ t: m.at - 0.5, go: { to: [Math.round(s0[0] * 10) / 10, Math.round(s0[1] * 10) / 10], dur: 0.42, gait: "walk" }, _b46: 1 });
              add.push({ t: m.at - 0.08, face: fc, _b46: 1 }, { t: m.at - 0.06, pose: "drag_back", blend: 0.15, _b46: 1 });
              if (j === 0) add.push({ t: m.at - 0.06, grip: { obj: o.id, hand: "both" }, _b46: 1 });
              add.push({ t: m.at, go: { to: [Math.round(s1[0] * 10) / 10, Math.round(s1[1] * 10) / 10], dur, cycle: "cqb_drag", rate: m.rate ?? 1.1, face: fc }, _b46: 1 });
              if (j === 0) add.push({ t: m.at + dur + 0.05, grip: null, _b46: 1 });
              add.push({ t: m.at + dur + 0.06, pose: m.after || "stand", blend: 0.3, _b46: 1 });
              A.do = [...(A.do || []), ...add]; sortDo(A); return;
            }
            if (Math.hypot(here[0] - s0[0], here[1] - s0[1]) > 3) add.push({ t: m.at - 0.5, go: { to: [Math.round(s0[0] * 10) / 10, Math.round(s0[1] * 10) / 10], dur: 0.42, gait: "walk" }, _b46: 1 });
            add.push({ t: m.at - 0.08, face: fc, _b46: 1 }, { t: m.at - 0.06, pose: "push_hold46", blend: 0.15, _b46: 1 });
            if (j === 0) add.push({ t: m.at - 0.06, grip: { obj: o.id, hand: "both" }, _b46: 1 });
            add.push({ t: m.at, go: { to: [Math.round(s1[0] * 10) / 10, Math.round(s1[1] * 10) / 10], dur, cycle: "push_walk", rate: m.rate ?? 1.1 }, _b46: 1 });
            if (j === 0) add.push({ t: m.at + dur + 0.05, grip: null, _b46: 1 });
            add.push({ t: m.at + dur + 0.06, pose: m.after || "stand", blend: 0.3, _b46: 1 });
            A.do = [...(A.do || []), ...add]; sortDo(A);
          });
          S._b46.ev.push({ t: m.at, kind: "scrape", dur: m.dur ?? 1.5, x: from[0], y: from[1] });
        }
        if (o.topple) S._b46.ev.push({ t: o.topple.at + (o.topple.dur ?? 0.7), kind: "topple", x: o.x, y: o.y, ...(FUR[o.kind] && FUR[o.kind].metal ? { metal: true } : {}) }); // metal: a steel kind (gun_rack) lands with a clang
      }
      // 6d. grabs: the victim is pulled toward the gap (struggling), then breaks free (or an ally pulls him back)
      for (const ob of gaps) {
        const o = ob.o;
        list46(o.grab).forEach((G) => {
          const A = S.actors[G.actor]; if (!A) { warn46(S, `gap_arms ${o.id || ""}: grab of unknown actor "${G.actor}"`); return; }
          if (G.steps === false || A.ride) { S._b46.ev.push({ t: G.at, kind: "grab" }); return; } // a rider / written by hand: the arm only holds the point
          const i = G.arm ?? 0, W = armWristAt(S, o, i, G.at); if (!W) return;
          const [vx, vy] = posBefore(A, G.at - 0.05), sx = Math.sign(W.root[0] - vx) || 1, part = G.part || "wrist", hs = hsAt(S, A, vx, vy);
          const fr = (() => { let f = G.free ?? G.at + 1.6; for (const H of hitsOn(o, i)) if (H.at > G.at && H.at < f) f = H.at; return f; })();
          const pull = G.pull ?? Math.min(Math.abs(W.root[0] - vx) * 0.35, 16 * hs), wrist = part === "wrist", pose = wrist ? "pulled46" : "pulled_back46";
          const px = vx + sx * pull, add = [{ t: G.at - 0.12, face: wrist ? sx : -sx, _b46: 1 }, { t: G.at - 0.1, pose, blend: 0.12, expr: "terrified", _b46: 1 },
            { t: G.at + 0.08, go: { to: [Math.round(px * 10) / 10, vy], dur: Math.max(0.3, fr - G.at - 0.15), pose, ease: "out" }, _b46: 1 },
            { t: G.at + 0.1, struggle: { dur: Math.max(0.3, fr - G.at - 0.1), amp: 4 * hs, rate: 2.4, lean: 6, dir: [1, 0] }, _b46: 1 },
            { t: fr + 0.02, go: { to: [Math.round((px - sx * (pull + 8 * hs)) * 10) / 10, vy], dur: 0.38, pose, ease: "out" }, _b46: 1 },
            { t: fr + 0.42, pose: G.after || "alert", blend: 0.3, _b46: 1 }];
          A.do = [...(A.do || []), ...add]; sortDo(A);
          if (G.by) { // the ally: behind him, both hands on his back, heaving at the release
            const B = S.actors[G.by]; if (!B) { warn46(S, `gap_arms grab: no ally "${G.by}"`); return; }
            const spot = [px - sx * 15 * hs, vy + 2], hb = posBefore(B, fr - 0.7), bAdd = [];
            if (Math.hypot(hb[0] - spot[0], hb[1] - spot[1]) > 4) bAdd.push({ t: Math.max(0, fr - 1.05), go: { to: [Math.round(spot[0] * 10) / 10, Math.round(spot[1] * 10) / 10], dur: 0.45, gait: "run" }, _b46: 1 });
            bAdd.push({ t: fr - 0.55, face: sx, _b46: 1 }, { t: fr - 0.55, pose: "help_pull46", blend: 0.15, grip: { actor: A.key, at: "back", hand: "both" }, _b46: 1 },
              { t: fr + 0.02, go: { to: [Math.round((spot[0] - sx * (pull + 8 * hs)) * 10) / 10, spot[1]], dur: 0.38, pose: "help_pull46", ease: "out" }, _b46: 1 },
              { t: fr + 0.42, grip: null, pose: "alert", blend: 0.3, _b46: 1 });
            B.do = [...(B.do || []), ...bAdd]; sortDo(B);
          }
          S._b46.ev.push({ t: G.at, kind: "grab", x: W.w[0], y: W.w[1] });
        });
      }
      // 6e. hit_arm steps: the blow (pose by the tool in hand), the arm's jerk / chop
      for (const A of S.list) {
        const add = [];
        for (const q of A.do || []) {
          if (!q.hit_arm) continue;
          const K = q.hit_arm, ob = objById(S, K.obj); if (!ob || ob.o.type !== "gap_arms") { warn46(S, `hit_arm: no gap_arms "${K.obj}"`); continue; }
          const o = ob.o, T = q.t, [ax, ay] = posBefore(A, T), n = (o._cfg46 || armWristAt(S, o, 0, T) && o._cfg46 || []).length;
          let i = K.arm; if (i == null) { let best = 1e9; for (let j = 0; j < n; j++) { const W = armWristAt(S, o, j, T); if (W) { const d = Math.hypot(W.w[0] - ax, W.w[1] - (ay - 60 * hsAt(S, A, ax, ay))); if (d < best) { best = d; i = j; } } } }
          i = i ?? 0; const W = armWristAt(S, o, i, T), ty = toolOf(A), two = TWO_HAND.test(ty), stab = !K.chop && STAB.test(ty);
          const hsA = hsAt(S, A, ax, ay), hU = W ? (ay - W.w[1]) / hsA : 55, dU = W ? Math.abs(W.w[0] - ax) / hsA : 28;
          const wind = K.wind || blowPose46("wind", hU, dU, two, stab), blow = K.pose || blowPose46("hit", hU, dU, two, stab), back = poseBefore(A, T - 0.4);
          if (W) add.push({ t: T - 0.4, face: Math.sign(W.w[0] - ax) || A.face || 1, _b46: 1 });
          if (W && dU > 30 && K.step !== false) { const sd = Math.sign(W.w[0] - ax) || 1, nx = W.w[0] - sd * 24 * hsA; add.push({ t: T - 0.62, go: { to: [Math.round(nx * 10) / 10, ay], dur: 0.3, gait: "walk" }, _b46: 1 }); }
          add.push({ t: T - 0.3, pose: wind, blend: 0.16, _b46: 1 }, { t: T - 0.07, pose: blow, blend: 0.07, _b46: 1 }, { t: T + 0.3, pose: back || "stand", blend: 0.28, _b46: 1 });
          (o._h46[i] ||= []).push({ at: T, chop: !!K.chop, by: A.key });
          S._b46.ev.push({ t: T, kind: K.chop ? "chop" : "hit_arm", x: W ? W.w[0] : ax, y: W ? W.w[1] : ay, by: A.key });
        }
        if (add.length) { A.do = [...(A.do || []), ...add]; sortDo(A); }
      }
      for (const ob of gaps) for (const [i, L] of Object.entries(ob.o._h46 || {})) L.sort((a, b) => a.at - b.at);
      // 6f. motion 46 automatic: an arm by a written blow jerks back; the arms nearest a gap actor that is killed go limp
      if (S.m46) for (const ob of gaps) {
        const o = ob.o, n = ((o._cfg46 || (armWristAt(S, o, 0, 0), o._cfg46)) || []).length; if (!n) continue;
        for (const A of S.list) for (const q of A.do || []) {
          if (!q.strike || typeof q.t !== "number" || A.spec.kind === "animal") continue;
          const T = q.t, [ax, ay] = posBefore(A, T), hs = hsAt(S, A, ax, ay), f = faceBefore(A, T) || 1, pt = [ax + f * 34 * hs, ay - 62 * hs];
          for (let i = 0; i < n; i++) { const W = armWristAt(S, o, i, T); if (!W) continue; if (Math.hypot(W.w[0] - pt[0], W.w[1] - pt[1]) > 22 * hs) continue; const L = (o._h46[i] ||= []); if (!L.some((H) => Math.abs(H.at - T) < 0.3)) L.push({ at: T, chop: false, auto: true }); L.sort((a, b) => a.at - b.at); }
        }
        if (!o._of46 && (o.actors || []).length) { // each actor behind owns the arms whose roots are nearest it
          const own = {}; for (let i = 0; i < n; i++) { const W = armWristAt(S, o, i, 0); if (!W) continue; let best = 1e9, k0 = null; for (const k of o.actors) { const B = S.actors[k]; if (!B) continue; const [bx] = posBefore(B, 0), d = Math.abs(bx - W.root[0]); if (d < best) { best = d; k0 = k; } } if (k0 && best < 60 * W.s) own[i] = k0; }
          hid46(o, "_of46", own);
        }
      }
    }
    HOOKS.onMount("barricade46", { pre: pre46 });
    // the per-shot events foley.mjs turns into sounds (H2Stage.B46.events(S)): nail, bang (+ metal), crack, board_off, topple, crash, chop, hit_arm, grab, scrape
    window.H2Stage = window.H2Stage || {};
    window.H2Stage.B46 = { events: (S) => (S && S._b46 ? S._b46.ev.slice().sort((a, b) => a.t - b.t) : []), openings: openings46, FUR, geom: furGeom46, g3, pj: pj46 }; // geom / g3 / pj: the gun_rack obstacle (99x_gunrack.js)
  }
  // ---- barricade pass (motion 46) END (stage)
