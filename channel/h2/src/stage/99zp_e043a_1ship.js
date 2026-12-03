  // ================================================================ H2-E043 ENGINE PASS A · 1. ship deck kit (stage, no motion level, 2026-12-04)
  // guide/boats.md "H2-E043 pass A — ship + crowd". Every item is OPT-IN (a new object type / a new key): shots without it draw exactly as before.
  //   OBJ rope_coils { from: [x, y], to: [x, y] (the floor line the coils sit on), n? (by length), rows? (1: coils stacked), depth? (1: rows of coils going
  //     back), d? (coil Ø m, 0.75), h? (one coil's height m, 0.2), color? ("#c8b07a"), seed?, shake?: [t | [t, amp]] (jolts under a push), shove?: { at,
  //     dur? (0.45), to: [dx, dy] (px: the whole bed slides), i?: [indices] (only those coils) }, z? } — a LOW BED of heavy mooring-rope coils (flat 3-D
  //     drums: a spiral top, rope wraps on the side), each coil sorted with the actors at its own floor y. Points: H2Stage.E043A.coilsTop(o, t) → the top
  //     line (clamber `obj`), gripPt = the nearest coil's top.
  //   OBJ rope_flake { x, y (the floor point the laid rope centres on), by?: "<actor>" (its hands feed the rope: crouched, hands working at the floor),
  //     grow: [[t, 0..1]] (how much is laid), style?: "eights" | "coil", r? (m, 0.45: the loop size), color?, feed?: true (a line from the hand) } — rope
  //     flaked down in figure-eights / coiled, the laid part growing under the hands.
  //   OBJ davit { x, y (the davit's foot on the deck edge), side? (1 = outboard to the right), h? (px, 1.6 × figure height), reach? (px, 1.1 × figure
  //     height: arm length), out: [[t, 0..1]] (0 inboard → 1 swung out), boat: "<boat id>", lower?: [[t0, t1]] (the falls pay out: the boat goes down
  //     to the water), water?: y (the water line under the boat; default the boat's own y), drop? (px under the davit head to the boat's roof, 18),
  //     pair?: px (the second arm's offset along the deck, default 0.9 × the boat's length on screen), color? ("#e8e6df") } — a pair of davit arms
  //     swinging the named boat out over the side and lowering it on the falls. The boat (3-D kinds / tender, or a 2-D kind) hangs from the heads:
  //     write it at x, y = the water point under the swung-out head; afloat after `lower` ends (it then keeps its own steps: run / moves after).
  //   glass_pane { sheet: true, quad: [tl, tr, br, bl] (the pane as it stands; bottom edge on the floor), fall: { at, dur? (0.7), dir? (1 = toward the
  //     camera) }, floorK? (0.42: how deep a lying pane looks per px of height), color?, cover?: "#hex" (painted over the old pane once it fell), shards?
  //     (16) } — a glass wall that falls inward in ONE sheet about its bottom edge and shatters flat on the floor.
  //   hinge `shear: { at, hinge?: "top", drop? (px, 0.16 × the door height), tilt? (deg, 14), dur? (0.35) }` — the top hinge shears: the leaf (code or
  //     plate door) sags and tips in from the top, a wedge gap opens above it (the opening's dark `under` shows). gap_arms `shear: "<hinge id>"`
  //     (shape car_window over the wedge, arms reaching in / down); clamber `obj: "<hinge id>"` = in through the wedge.
  // Events: H2Stage.E043A.events(S) (rope_coils shove / shake, davit swing / lower, glass sheet fall / smash).
  let E043A = null;
  {
    const hidA = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const fA = (v) => (Math.round(v * 10) / 10).toString();
    const PA = (p) => `${fA(p[0])},${fA(p[1])}`;
    const sidA = (S) => String((S && S.shot && S.shot.id) || "x").replace(/[^a-zA-Z0-9_-]/g, "");
    const pxm = (S, x, y) => (scaleAt(S.plate, y, x) * 100) / 1.75; // px per metre at a floor point (a figure = 1.75 m)
    const keyA = (K, t, d) => (K == null ? d : typeof K === "number" ? K : keyAt(K, t, d));
    const shadeA = (hex, k) => shadeHex(hex, k);
    const guardA = (k) => { if (OBJ[k]) throw new Error("H2 stage: E043A object name taken: " + k); };
    const evA = []; // event makers (S) → [{ T, g, why, x }]

    // ================================================================ rope_coils
    function coilsOf(o) {
      if (o._rc43) return o._rc43;
      const S = o._stage, a = o.from || [o.x - 200, o.y], b = o.to || [o.x + 200, o.y], R0 = rng(hash("rc43" + (o.seed ?? o.id ?? "c")));
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, ppm = pxm(S, mx, my), dPx = (o.d ?? 0.75) * ppm, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = o.n ?? Math.max(1, Math.round(L / (dPx * 0.92))), rows = Math.max(1, o.rows ?? 1), depth = Math.max(1, o.depth ?? 1), list = [];
      for (let k = 0; k < depth; k++) for (let i = 0; i < n; i++) {
        const u = n > 1 ? i / (n - 1) : 0.5, x = lerp(a[0], b[0], u) + (R0() - 0.5) * dPx * 0.18 + (k % 2 ? dPx * 0.45 : 0), y = lerp(a[1], b[1], u) - k * dPx * 0.3 + (R0() - 0.5) * dPx * 0.06;
        const p2 = pxm(S, x, y), R = ((o.d ?? 0.75) * p2 / 2) * (0.9 + R0() * 0.18), st = Math.max(1, rows - (k > 0 && R0() < 0.4 ? 1 : 0));
        list.push({ x, y, R, ry: R * (o.flat ?? 0.34), hp: (o.h ?? 0.2) * p2 * (0.92 + R0() * 0.14), rows: st, ph: R0() * 6.28, j: 0.6 + R0() * 0.8, i: list.length });
      }
      list.sort((p, q) => p.y - q.y);
      return hidA(o, "_rc43", list);
    }
    function coilOff(o, c, t) {
      let dx = 0, dy = 0;
      for (const q of o.shake || []) { const t0 = Array.isArray(q) ? q[0] : q, amp = Array.isArray(q) ? q[1] ?? 1 : 1, u = t - t0; if (u > 0 && u < 0.6) dx += Math.sin(u * 46 + c.ph) * Math.exp(-u * 7) * c.R * 0.08 * amp * c.j; }
      const V = o.shove; if (V && t > (V.at ?? 0) && (!V.i || V.i.includes(c.i))) { const e = smooth(clamp((t - V.at) / (V.dur ?? 0.45), 0, 1)) * (V.i ? 1 : 0.7 + 0.3 * c.j); dx += (V.to || [0, 0])[0] * e; dy += (V.to || [0, 0])[1] * e; }
      return [dx, dy];
    }
    // one coil: a drum of rope — the side band (wraps), the spiral top, a dark core
    function coilD(c, x, y, top) {
      const R = c.R, ry = c.ry, H = c.hp * c.rows, yt = y - H;
      const side = `M${fA(x - R)},${fA(yt)} L${fA(x - R)},${fA(y)} A${fA(R)},${fA(ry)} 0 0,0 ${fA(x + R)},${fA(y)} L${fA(x + R)},${fA(yt)} Z`;
      let wraps = "";
      const nw = Math.max(2, Math.round(H / Math.max(2.2, R * 0.13)));
      for (let k = 1; k < nw; k++) { const yy = y - (H * k) / nw; wraps += `M${fA(x - R)},${fA(yy)} A${fA(R)},${fA(ry)} 0 0,0 ${fA(x + R)},${fA(yy)} `; }
      for (let r = 1; r < c.rows; r++) { const yy = y - c.hp * r; wraps += `M${fA(x - R)},${fA(yy)} A${fA(R)},${fA(ry)} 0 0,0 ${fA(x + R)},${fA(yy)} `; }
      const topE = `M${fA(x - R)},${fA(yt)} A${fA(R)},${fA(ry)} 0 1,0 ${fA(x + R)},${fA(yt)} A${fA(R)},${fA(ry)} 0 1,0 ${fA(x - R)},${fA(yt)} Z`;
      let spiral = "";
      const turns = Math.max(3, Math.min(8, Math.round(R / 4.2)));
      for (let k = 0; k <= turns * 24; k++) { const a = c.ph + (k / 24) * 2 * Math.PI, rr = R * (0.24 + 0.72 * (k / (turns * 24))); spiral += (k ? " L" : "M") + fA(x + rr * Math.cos(a)) + "," + fA(yt + rr * (ry / R) * Math.sin(a)); }
      const core = `M${fA(x - R * 0.22)},${fA(yt)} A${fA(R * 0.22)},${fA(ry * 0.22)} 0 1,0 ${fA(x + R * 0.22)},${fA(yt)} A${fA(R * 0.22)},${fA(ry * 0.22)} 0 1,0 ${fA(x - R * 0.22)},${fA(yt)} Z`;
      return { side, wraps, topE, spiral, core, yt, top };
    }
    guardA("rope_coils");
    OBJ.rope_coils = {
      make(g, o, id) {
        const S = o._stage, list = coilsOf(o), col = o.color || "#c8b07a", sw = Math.max(1.1, 1.9 * scaleAt(S.plate, list.length ? list[0].y : 800));
        const E = { layers: [], parts: [] };
        for (const c of list) {
          const G = el("g", {}, null);
          const p = {
            sh: el("ellipse", { fill: "#000", opacity: 0.22 }, G),
            side: el("path", { fill: shadeA(col, 0.78), stroke: INK, "stroke-width": fA(sw), "stroke-linejoin": "round" }, G),
            wr: el("path", { fill: "none", stroke: shadeA(col, 0.55), "stroke-width": fA(sw * 0.55) }, G),
            top: el("path", { fill: col, stroke: INK, "stroke-width": fA(sw) }, G),
            sp: el("path", { fill: "none", stroke: shadeA(col, 0.62), "stroke-width": fA(sw * 0.5), "stroke-linejoin": "round" }, G),
            core: el("path", { fill: shadeA(col, 0.42), stroke: shadeA(col, 0.35), "stroke-width": fA(sw * 0.4) }, G),
          };
          E.parts.push({ c, G, p });
          E.layers.push({ g: G, z: (o.z ?? c.y) + c.i * 0.001, px: c.x, py: c.y });
        }
        return E;
      },
      draw(E, o, t, on) {
        for (const { c, G, p } of E.parts) {
          G.setAttribute("opacity", on ? 1 : 0); if (!on) continue;
          const [dx, dy] = coilOff(o, c, t), x = c.x + dx, y = c.y + dy, D = coilD(c, x, y);
          p.sh.setAttribute("cx", fA(x)); p.sh.setAttribute("cy", fA(y + c.ry * 0.15)); p.sh.setAttribute("rx", fA(c.R * 1.08)); p.sh.setAttribute("ry", fA(c.ry * 1.1));
          p.side.setAttribute("d", D.side); p.wr.setAttribute("d", D.wraps); p.top.setAttribute("d", D.topE); p.sp.setAttribute("d", D.spiral); p.core.setAttribute("d", D.core);
        }
        for (const L of E.layers) { const P = E.parts.find((q) => q.G === L.g); if (P) { const [dx, dy] = coilOff(o, P.c, t); L.px = P.c.x + dx; L.py = P.c.y + dy; L.z = (o.z ?? P.c.y + dy) + P.c.i * 0.001; } }
      },
      gripPt(o, t, S, near) { const list = coilsOf(o); let best = list[0]; if (near) for (const c of list) if (Math.abs(c.x - near[0]) < Math.abs(best.x - near[0])) best = c; const [dx, dy] = coilOff(o, best, t || 0); return [best.x + dx, best.y + dy - best.hp * best.rows]; },
    };
    // the coils' top line (stage px, sorted by x) at t — the clamber `obj` line
    function coilsTop(o, t) { return coilsOf(o).map((c) => { const [dx, dy] = coilOff(o, c, t || 0); return [c.x + dx, c.y + dy - c.hp * c.rows]; }).sort((a, b) => a[0] - b[0]); }
    evA.push((S) => {
      const out = [];
      for (const ob of S.objs || []) { const o = ob.o; if (o.type !== "rope_coils") continue; const x = o.from ? (o.from[0] + (o.to || o.from)[0]) / 2 : o.x;
        for (const q of o.shake || []) out.push({ T: Array.isArray(q) ? q[0] : q, g: "bale-thud", why: "rope coils jolt", x });
        if (o.shove) out.push({ T: o.shove.at ?? 0, g: "bale-drag-scrape", why: "rope coils shoved", x }); }
      return out;
    });

    // ================================================================ rope_flake
    // the laid rope as a point list (stage px) for the style; u = how much is laid (0..1)
    function flakePts(o, S) {
      if (o._rf43) return o._rf43;
      const ppm = pxm(S, o.x, o.y), r = (o.r ?? 0.45) * ppm, ry = r * (o.flat ?? 0.36), pts = [], st = o.style || "eights", R0 = rng(hash("rf43" + (o.id || o.x)));
      if (st === "coil") { const turns = o.turns ?? 5; for (let k = 0; k <= turns * 40; k++) { const a = (k / 40) * 2 * Math.PI, rr = r * (0.3 + 0.7 * (k / (turns * 40))); pts.push([o.x + rr * Math.cos(a), o.y + rr * (ry / r) * Math.sin(a) - k * 0.004 * ry]); } }
      else { const loops = o.loops ?? 6; for (let k = 0; k <= loops * 60; k++) { const a = (k / 60) * 2 * Math.PI, layer = Math.floor(k / 60), j = 1 + (R0() - 0.5) * 0.02; pts.push([o.x + r * Math.sin(a) * j + layer * 0.6, o.y + ry * 0.5 * Math.sin(2 * a) * j - layer * ry * 0.05]); } }
      return hidA(o, "_rf43", pts);
    }
    guardA("rope_flake");
    OBJ.rope_flake = {
      make(g, o) {
        const S = o._stage, col = o.color || "#d8c08a", sw = Math.max(1, 3.0 * scaleAt(S.plate, o.y));
        return { g, ink: el("path", { fill: "none", stroke: INK, "stroke-width": fA(sw * 1.9), "stroke-linecap": "round", "stroke-linejoin": "round" }, g), rope: el("path", { fill: "none", stroke: col, "stroke-width": fA(sw), "stroke-linecap": "round", "stroke-linejoin": "round" }, g), feedI: el("path", { fill: "none", stroke: INK, "stroke-width": fA(sw * 1.9), "stroke-linecap": "round" }, g), feed: el("path", { fill: "none", stroke: col, "stroke-width": fA(sw), "stroke-linecap": "round" }, g) };
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; const pts = flakePts(o, S), u = clamp(keyA(o.grow, t, 1), 0, 1), n = Math.max(0, Math.round(u * (pts.length - 1)));
        E.g.setAttribute("opacity", on && n > 0 ? 1 : 0); if (!on) return;
        const d = pts.slice(0, n + 1).map((p, i) => (i ? "L" : "M") + PA(p)).join(" ");
        E.ink.setAttribute("d", d); E.rope.setAttribute("d", d);
        const A = o.by && S.actors[o.by], tip = pts[n];
        let fd = "";
        if (A && A.handPx && o.feed !== false && tip) { const h0 = A.handPx[0], h1 = A.handPx[1]; fd = `M${PA(tip)} Q${fA((tip[0] + h1[0]) / 2)},${fA(Math.max(tip[1], h1[1]) + 4)} ${PA(h1)} L${PA(h0)} Q${fA(h0[0] - 8)},${fA(h0[1] + 30)} ${fA(h0[0] - 18)},${fA(h0[1] + 60)}`; }
        E.feedI.setAttribute("d", fd); E.feed.setAttribute("d", fd);
        hidA(o, "_rfTip", tip || null);
      },
    };
    // the flaker's hands: on the floor at the laid rope's end, working round with it (both hands; hand 0 feeding from above)
    HOOKS.onJoints("e043a_flake", (A, st, t, depth, J) => {
      if (!A || !A._rf43by || !J || depth) return J;
      for (const o of A._rf43by) {
        const K = o.grow || [], t0 = K.length ? K[0][0] : 0, t1 = K.length ? K[K.length - 1][0] : 0; if (t < t0 - 0.2 || t > t1 + 0.2) continue;
        const S = o._stage, pts = flakePts(o, S), u = clamp(keyA(o.grow, t, 1), 0, 1), tip = pts[Math.max(0, Math.round(u * (pts.length - 1)))]; if (!tip || !Number.isFinite(st.x)) continue;
        const hs = (st.rideS || st.sNow || 1) * (A.spec.height || 1), f = st.face || 1, w = smooth(clamp((t - t0 + 0.2) / 0.3, 0, 1)) * (1 - smooth(clamp((t - t1) / 0.25, 0, 1)));
        const loc = [((tip[0] - st.x) / hs) * f, (tip[1] - st.y) / hs], o2 = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() };
        const tg1 = [loc[0] + 1.5 * Math.sin(t * 9), Math.min(-2, loc[1] - 2)], tg0 = [loc[0] - 9 + 2 * Math.cos(t * 6), Math.min(-14, loc[1] - 16)];
        [[1, tg1], [0, tg0]].forEach(([i, tg]) => { const q = [lerp(J.hand[i][0], tg[0], w), lerp(J.hand[i][1], tg[1], w)], [e, h] = H.ik(J.sh, q, 15, 14, "down"); o2.elbow[i] = e; o2.hand[i] = h; });
        return o2;
      }
      return J;
    });

    // ================================================================ davit
    // the davit head (stage px) at t: the arm swings about its foot from inboard (u 0) to outboard (u 1) in the screen plane
    function davitGeo(o, S, t) {
      const B = o.boat && S && S.objs.find((x) => x.o && x.o.id === o.boat && x.o.type === "boat"), bo = B && B.o;
      const fh = 100 * scaleAt(S.plate, o.y, o.x), side = o.side ?? 1, h = o.h ?? 1.6 * fh, reach = o.reach ?? 1.1 * fh;
      const u = clamp(keyA(o.out, t, 0), 0, 1), a = lerp(-0.25, 1, u) * (Math.PI / 2); // the arm angle from straight up toward outboard
      const base = [o.x, o.y], post = [o.x, o.y - h * 0.55];
      const head = [post[0] + side * Math.sin(a) * reach, post[1] - Math.cos(a) * reach * 0.62 - h * 0.12];
      return { bo, fh, side, h, reach, u, base, post, head };
    }
    function lowerAt(o, t) { const L = o.lower; if (!L) return 0; const R = Array.isArray(L[0]) ? L : [L]; let v = 0; for (const [a, b] of R) if (t >= a) v = Math.max(v, smooth(clamp((t - a) / Math.max(0.1, b - a), 0, 1))); return v; }
    guardA("davit");
    OBJ.davit = {
      make(g, o) {
        const col = o.color || "#e8e6df", E = { g, arms: [], falls: el("path", { fill: "none", stroke: "#2b2f33", "stroke-width": 1.6 }, g) };
        for (let k = 0; k < 2; k++) E.arms.push({ i: el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), c: el("path", { fill: "none", stroke: col, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), blk: el("path", { fill: "#2b2f33", stroke: INK, "stroke-width": 0.8 }, g) });
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const G = davitGeo(o, S, t), pair = o.pair ?? (G.bo ? 0.6 * G.fh * 4.2 : G.fh * 2), sw = Math.max(2, 0.07 * G.fh);
        let fd = "";
        const heads = [];
        for (let k = 0; k < 2; k++) {
          const dx = (k ? 1 : -1) * pair / 2, A = E.arms[k], b = [G.base[0] + dx, G.base[1] - k * 2], p = [G.post[0] + dx, G.post[1] - k * 2], hd = [G.head[0] + dx, G.head[1] - k * 2];
          const d = `M${PA(b)} L${PA(p)} Q${fA(p[0] + (hd[0] - p[0]) * 0.2)},${fA(hd[1] - G.fh * 0.05)} ${PA(hd)}`;
          A.i.setAttribute("d", d); A.c.setAttribute("d", d); A.i.setAttribute("stroke-width", fA(sw * 1.7)); A.c.setAttribute("stroke-width", fA(sw));
          const bk = G.fh * 0.05; A.blk.setAttribute("d", `M${fA(hd[0] - bk)},${fA(hd[1])} L${fA(hd[0] + bk)},${fA(hd[1])} L${fA(hd[0] + bk)},${fA(hd[1] + 2 * bk)} L${fA(hd[0] - bk)},${fA(hd[1] + 2 * bk)} Z`);
          heads.push([hd[0], hd[1] + 2 * bk]);
        }
        // the falls: from each head block down to the boat's lifting hooks (its roof ends), while it hangs
        const bo = G.bo, D = bo && bo._dv43;
        if (D && D.hanging(t)) { const hk = D.hooks(t); if (hk) heads.forEach((h, k) => { const q = hk[k] || hk[0]; fd += `M${PA(h)} L${PA(q)} `; }); }
        E.falls.setAttribute("d", fd); E.falls.setAttribute("stroke-width", fA(Math.max(1.2, 0.025 * G.fh)));
        o._z = o.z ?? o.y;
      },
    };
    // mount: wire each davit's boat (the hull hangs under the heads; the 3-D boats lift off the water, the 2-D ones hang on `hang`)
    function wireDavits(S) {
      for (const ob of S.objs || []) {
        const o = ob.o; if (o.type !== "davit" || !o.boat) continue;
        if (!ob.sortable && o.front == null) { ob.sortable = true; if (ob.g.parentNode) ob.g.parentNode.removeChild(ob.g); }
        const bob = S.objs.find((x) => x.o && x.o.id === o.boat && x.o.type === "boat"); if (!bob) continue;
        const bo = bob.o, water = o.water ?? bo.y, B49x = typeof B49 !== "undefined" && B49 && B49.isMesh(bo);
        const lowEnd = o.lower ? Math.max(...(Array.isArray(o.lower[0]) ? o.lower : [o.lower]).map((r) => r[1])) : 1e9;
        const roofOf = () => { const K = B49x && B49.KB[bo.kind || "launch"]; return K ? (K.roofY || K.H.fs * 2) : 60; };
        const hullY = (t) => { const G = davitGeo(o, S, t), s0 = bo.s || scaleAt(S.plate, water, bo.x), hang = G.head[1] + (o.drop ?? 18) + roofOf() * s0; return lerp(hang, water, lowerAt(o, t)); };
        const D = {
          hanging: (t) => t < lowEnd,
          water: (t) => { const G = davitGeo(o, S, t); return [G.head[0], water]; },
          lift: (t) => (t >= lowEnd ? 0 : Math.max(0, water - hullY(t))),
          swing: (t) => { const G = davitGeo(o, S, t), v = (G.u > 0.02 && G.u < 0.98) ? Math.sin(t * 3.1) * 2.5 : Math.sin(t * 1.3) * 0.8; return v * (t < lowEnd ? 1 : 0); },
          hull2d: (t) => { const G = davitGeo(o, S, t); return [G.head[0], t >= lowEnd ? water : hullY(t)]; },
          heads: (t) => { const G = davitGeo(o, S, t), pair = o.pair ?? 0.6 * G.fh * 4.2; return [[G.head[0] - pair / 2, G.head[1] + G.fh * 0.1], [G.head[0] + pair / 2, G.head[1] - 2 + G.fh * 0.1]]; },
          hooks: (t) => {
            if (B49x && B49.pose) { try { const P = B49.pose(bo, t), K = B49.KB[bo.kind || "launch"], y = roofOf() + 2; return [P.spt([-K.L * 0.33, y, 0]), P.spt([K.L * 0.33, y, 0])].sort((a, b) => a[0] - b[0]); } catch (e) { return null; } }
            const G = davitGeo(o, S, t), y = hullY(t), s0 = bo.s || scaleAt(S.plate, water, bo.x), Lh = 0.33 * 380 * s0; void G; return [[D.hull2d(t)[0] - Lh, y - 40 * s0], [D.hull2d(t)[0] + Lh, y - 40 * s0]];
          },
        };
        hidA(bo, "_dv43", D);
        if (bo.steer === undefined) hidA(bo, "steer", false);
        if (!B49x && !bo.hang) bo.hang = { until: lowEnd, water };
      }
    }
    evA.push((S) => {
      const out = [];
      for (const ob of S.objs || []) { const o = ob.o; if (o.type !== "davit") continue;
        const K = o.out || []; if (K.length > 1) out.push({ T: K[0][0], g: "cp-creak", why: "davit swings out", x: o.x });
        for (const r of o.lower ? (Array.isArray(o.lower[0]) ? o.lower : [o.lower]) : []) { out.push({ T: r[0], g: "rope-pay", why: "falls pay out", x: o.x }); out.push({ T: r[1], g: "splash-body", why: "boat meets the water", x: o.x }); } }
      return out;
    });

    // ================================================================ glass_pane { sheet: true }
    const GP0 = OBJ.glass_pane;
    function sheetGeo(o, t) {
      const Q = o.quad, [tl, tr, br, bl] = Q, F = o.fall || {}, a = F.at ?? 1e9, d = F.dur ?? 0.7, u = t < a ? 0 : clamp((t - a) / d, 0, 1), th = (u * u) * (Math.PI / 2);
      const k = o.floorK ?? 0.42, dir = F.dir ?? 1, c = Math.cos(th), s = Math.sin(th), gw = 1 + 0.14 * s;
      const mid = [(bl[0] + br[0]) / 2, (bl[1] + br[1]) / 2], top = (p, b) => { const h = b[1] - p[1], dx = p[0] - b[0]; return [b[0] + dx * c + (b[0] - mid[0]) * (gw - 1) + (p[0] - b[0]) * 0, b[1] - h * c + dir * h * k * s]; };
      return { u, th, cur: [top(tl, bl), top(tr, br), br, bl], landed: t >= a + d, a, d };
    }
    function shardsOf(o) {
      if (o._gs43) return o._gs43;
      const R0 = rng(hash("gs43" + (o.id || PA(o.quad[0])))), n = o.shards ?? 26, out = [];
      for (let i = 0; i < n; i++) { const u0 = R0(), v0 = R0(), w = 0.2 + R0() * 0.2; out.push({ tri: [[u0, v0], [clamp(u0 + w * (R0() - 0.2), 0, 1), clamp(v0 + w * (R0() - 0.5), 0, 1)], [clamp(u0 + w * (R0() - 0.8), 0, 1), clamp(v0 + w * R0(), 0, 1)]], sx: (R0() - 0.5) * 0.5, sy: (R0() - 0.2) * 0.4, rot: (R0() - 0.5) * 40 }); }
      return hidA(o, "_gs43", out);
    }
    if (GP0) {
      OBJ.glass_pane = {
        ...GP0,
        make(g, o, id) {
          if (!o.sheet || !Array.isArray(o.quad)) return GP0.make(g, o, id);
          const col = o.color || "#cfe3ea";
          return { sheet: true, g, cover: o.cover ? el("polygon", { fill: o.cover, opacity: 0 }, g) : null, pane: el("polygon", { fill: col, "fill-opacity": 0.42, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, g), sheen: el("polygon", { fill: "#ffffff", opacity: 0.25 }, g), frame: el("path", { fill: "none", stroke: "#5b6166", "stroke-width": 3 }, g), shards: el("path", { fill: "#d8ecf0", "fill-opacity": 0.72, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g), crumbs: el("path", { fill: "none", stroke: "#eef8fb", "stroke-linecap": "round" }, g) };
        },
        draw(E, o, t, on, S) {
          if (!E || !E.sheet) return GP0.draw(E, o, t, on, S);
          E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
          const G = sheetGeo(o, t), cur = G.cur, Q = o.quad, lerp2 = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
          if (E.cover) { E.cover.setAttribute("points", Q.map(PA).join(" ")); E.cover.setAttribute("opacity", G.u > 0 ? 1 : 0); }
          if (!G.landed) {
            E.pane.setAttribute("points", cur.map(PA).join(" ")); E.pane.setAttribute("opacity", 1);
            const at = (u, v) => lerp2(lerp2(cur[0], cur[1], u), lerp2(cur[3], cur[2], u), v);
            E.sheen.setAttribute("points", [at(0.1, 0.1), at(0.28, 0.1), at(0.12, 0.55), at(0.05, 0.55)].map(PA).join(" "));
            E.shards.setAttribute("d", ""); E.crumbs.setAttribute("d", ""); E.frame.setAttribute("d", "");
            return;
          }
          // smashed flat on the floor: shards spread a little from where they landed, crumbs bounce and settle
          E.pane.setAttribute("opacity", 0); E.sheen.setAttribute("points", "0,0");
          const a = t - (G.a + G.d), sp = 1 - Math.exp(-a * 9), at = (u, v) => lerp2(lerp2(cur[0], cur[1], u), lerp2(cur[3], cur[2], u), v), W = Math.hypot(cur[1][0] - cur[0][0], cur[1][1] - cur[0][1]);
          let d = "";
          for (const q of shardsOf(o)) { const c0 = at((q.tri[0][0] + q.tri[1][0] + q.tri[2][0]) / 3, (q.tri[0][1] + q.tri[1][1] + q.tri[2][1]) / 3), off = [q.sx * W * 0.25 * sp, q.sy * W * 0.08 * sp], r = q.rot * sp * D2R; d += "M" + q.tri.map(([u, v]) => { const p = at(u, v), x = p[0] - c0[0], y = p[1] - c0[1]; return PA([c0[0] + x * Math.cos(r) - y * Math.sin(r) * 0.4 + off[0], c0[1] + x * Math.sin(r) * 0.4 + y * Math.cos(r) + off[1]]); }).join(" L") + " Z "; }
          E.shards.setAttribute("d", d);
          E.pane.setAttribute("points", cur.map(PA).join(" ")); E.pane.setAttribute("opacity", 0.3); // the outline of where the sheet lies
          let cd = ""; const R0 = rng(hash("gc43" + (o.id || ""))); if (a < 0.9) for (let i = 0; i < 26; i++) { const p = at(R0(), R0()), vx = (R0() - 0.5) * W * 0.6, vy = -(60 + R0() * 120), x = p[0] + vx * a, y = p[1] + vy * a + 0.5 * 900 * a * a; if (y > p[1]) continue; cd += `M${fA(x)},${fA(y)} l${fA(1.5 + R0() * 2)},${fA(-1 - R0())} `; }
          E.crumbs.setAttribute("d", cd); E.crumbs.setAttribute("stroke-width", 2); E.crumbs.setAttribute("opacity", fA(clamp(1 - a / 0.9, 0, 1)));
          E.frame.setAttribute("d", "");
          o._z = o.z ?? Math.max(cur[0][1], cur[1][1], cur[2][1]);
        },
      };
    }
    evA.push((S) => { const out = []; for (const ob of S.objs || []) { const o = ob.o; if (o.type !== "glass_pane" || !o.sheet || !o.fall) continue; const x = (o.quad[0][0] + o.quad[1][0]) / 2, a = o.fall.at ?? 0, d = o.fall.dur ?? 0.7; out.push({ T: a, g: "cp-glass-crack", why: "glass wall gives", x }); out.push({ T: a + d, g: "glass-smash", why: "glass wall smashes flat", x }); } return out; });

    // ================================================================ hinge `shear`
    function shearCorners(o, cur, t, hingeLeft) { // cur = [tl, tr, br, bl] of the leaf as the plain draw left it
      const Z = o.shear, a = Z.at ?? 0, u = smooth(clamp((t - a) / (Z.dur ?? 0.35), 0, 1)); if (u <= 0) return null;
      const h = Math.max(1, ((cur[3][1] - cur[0][1]) + (cur[2][1] - cur[1][1])) / 2), drop = (Z.drop ?? 0.16 * h) * u, tilt = (Z.tilt ?? 14) * D2R * u;
      const jit = t > a && t < a + 0.5 ? Math.sin((t - a) * 40) * Math.exp(-(t - a) * 8) * 0.012 * h : 0;
      const wid = 0.12 * Math.sin(tilt) * Math.abs(cur[1][0] - cur[0][0]);
      const tl = [cur[0][0] - wid, cur[0][1] + (hingeLeft ? drop : drop * 0.32) + h * (1 - Math.cos(tilt)) + jit], tr = [cur[1][0] + wid, cur[1][1] + (hingeLeft ? drop * 0.32 : drop) + h * (1 - Math.cos(tilt)) - jit];
      return { u, pts: [tl, tr, cur[2], cur[3]], gap: [cur[0], cur[1], tr, tl] };
    }
    const HG0 = OBJ.hinge;
    if (HG0) {
      OBJ.hinge = {
        ...HG0,
        draw(E, o, t, on, S) {
          const r = HG0.draw(E, o, t, on, S);
          if (!o.shear || !E) return r;
          try {
            if (E.plateDoor && E.D && E.D.kind !== "roll" && E.D.kind !== "slide") {
              const D = E.D, Q = D.quad, hl = (D.hinge || "left") !== "right", R = shearCorners(o, Q, t, hl); if (!R) return r;
              hidA(o, "_sh43", R);
              const src = D.painted === "open" ? D.open : Q, tris = [[0, 1, 3], [1, 2, 3]];
              E.pieces.forEach((p, k) => { const T = tris[k]; p.poly.setAttribute("points", grow(T.map((i) => R.pts[i]), 0.7).map(P2).join(" ")); p.img.setAttribute("transform", affine(T.map((i) => src[i]), T.map((i) => R.pts[i]))); p.g.setAttribute("opacity", on ? 1 : 0); });
              if (E.tint) E.tint.setAttribute("points", on ? R.pts.map(P2).join(" ") : "0,0");
              if (E.under) E.under.setAttribute("opacity", on ? 1 : 0);
            } else if (E.panel || E.frame) {
              const side = o.side || 1, w = o.w || 120, h = o.h || 220, x0 = o.x, x1 = o.x + side * w, cur = side > 0 ? [[x0, o.y - h], [x1, o.y - h], [x1, o.y], [x0, o.y]] : [[x1, o.y - h], [x0, o.y - h], [x0, o.y], [x1, o.y]];
              const R = shearCorners(o, cur, t, side > 0); if (!R) return r;
              hidA(o, "_sh43", R);
              if (!E._gap43) E._gap43 = el("polygon", { fill: o.inside || "#16191c" }, (o._stage && o._stage.back) || E.g); // the opening behind every figure: a dead one inside shows through the wedge
              E._gap43.setAttribute("opacity", on ? 1 : 0);
              E._gap43.setAttribute("points", R.gap.map(PA).join(" "));
              const [tl, tr, br, bl] = R.pts, L = (u, a, b) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], At = (u, v) => L(v, L(u, bl, br), L(u, tl, tr));
              if (E.panel) {
                E.panel.setAttribute("d", `M${PA(bl)} L${PA(br)} L${PA(tr)} L${PA(tl)} Z`);
                E.lines.setAttribute("d", `M${PA(At(0.15, 0.1))} L${PA(At(0.85, 0.1))} L${PA(At(0.85, 0.45))} L${PA(At(0.15, 0.45))} Z M${PA(At(0.15, 0.55))} L${PA(At(0.85, 0.55))} L${PA(At(0.85, 0.9))} L${PA(At(0.15, 0.9))} Z`);
              } else { const dd = [`M${PA(bl)} L${PA(tl)}`, `M${PA(br)} L${PA(tr)}`, ...[0.1, 0.5, 0.92].map((v) => `M${PA(At(0, v))} L${PA(At(1, v))}`)].join(" "); E.frame.setAttribute("d", dd); E.fill.setAttribute("d", dd); }
            }
          } catch (e) { /* keep the plain door */ }
          return r;
        },
      };
    }
    // gap_arms `shear: "<hinge id>"` → shape car_window over the wedge at full shear (arms reach in, down over the barricade)
    HOOKS.onMount("e043a_shear", {
      pre(S) {
        for (const ob of S.objs || []) {
          const o = ob.o; if (o.type !== "gap_arms" || !o.shear || o.quad) continue;
          const hob = S.objs.find((x) => x.o && x.o.type === "hinge" && x.o.id === o.shear && x.o.shear); if (!hob) continue;
          const ho = hob.o, Z = ho.shear, T = (Z.at ?? 0) + (Z.dur ?? 0.35) + 0.01;
          let cur, hl = true;
          if (ho.door) { const D = (plateMeta(S.plate).doors || {})[ho.door]; if (!D) continue; cur = D.quad; hl = (D.hinge || "left") !== "right"; }
          else { const side = ho.side || 1, w = ho.w || 120, h = ho.h || 220, x0 = ho.x, x1 = ho.x + side * w; cur = side > 0 ? [[x0, ho.y - h], [x1, ho.y - h], [x1, ho.y], [x0, ho.y]] : [[x1, ho.y - h], [x0, ho.y - h], [x0, ho.y], [x1, ho.y]]; hl = side > 0; }
          const R = shearCorners(ho, cur, T, hl); if (!R) continue;
          o.shape = o.shape || "car_window"; o.quad = R.gap; if (!o.toward) o.toward = [0, 1]; if (o.at == null) o.at = T; if (o.z == null) o.z = (ho.z ?? Math.max(cur[2][1], cur[3][1])) + 1;
        }
      },
    });
    evA.push((S) => { const out = []; for (const ob of S.objs || []) { const o = ob.o; if (o.type !== "hinge" || !o.shear) continue; out.push({ T: o.shear.at ?? 0, g: "door-slam-metal", why: "door hinge shears", x: o.x ?? 960 }); } return out; });

    // ================================================================ sortable + exports
    HOOKS.onMount("e043a_ship", {
      post(S) {
        for (const ob of S.objs || []) { const o = ob.o; if ((o.type === "rope_coils" || o.type === "rope_flake") && !ob.sortable && o.front == null) { ob.sortable = true; if (ob.g.parentNode) ob.g.parentNode.removeChild(ob.g); if (o.type === "rope_flake" && o._z == null) o._z = o.y - 0.5; } }
        for (const ob of S.objs || []) { const o = ob.o; if (o.type !== "rope_flake" || !o.by) continue; const A = S.actors[o.by]; if (!A) continue; const L = A._rf43by || hidA(A, "_rf43by", []); if (!L.includes(o)) L.push(o); }
        wireDavits(S);
      },
    });
    E043A = { coilsTop, coilsOf, davitGeo, sheetGeo, shearCorners, evA, hid: hidA };
    window.H2Stage = window.H2Stage || {};
    window.H2Stage.E043A = {
      coilsTop,
      events(S) { const out = []; for (const fn of evA) { try { out.push(...(fn(S) || [])); } catch (e) { /* skip */ } } return out.sort((a, b) => a.T - b.T); },
    };
  }
