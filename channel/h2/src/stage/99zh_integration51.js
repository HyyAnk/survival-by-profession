  // ================================================================ INTEGRATION PASS = motion 51 (2026-11-29) — guide/set-pieces.md "Motion 51"
  // Fixes found while building H2-E039 / H2-E040 (H2_BACKLOG "2026-11-25"), all through wrapped OBJ draws + mount hooks:
  //   1. plate doors (hinge / slidedoor / rolldoor with `door`, kinds leaf + slide painted CLOSED), gate S.m51:
  //      a. a door that is shut (open ≈ 0, not shaking) draws nothing — the plate already shows it. Before, the leaf's copy of the plate
  //         (opaque: the painted bars AND what is painted behind them) sorted at the door's z and hid anyone standing behind a barred gate.
  //      b. while the door is open, the plate occluders that hold the painted leaf (an fg cut-out in the door's plane: |f.z − door z| ≤
  //         `cutZ` (40 px), overlapping the closed quad; or named in the door's / object's `cuts: [fg id…]`) get the closed quad masked
  //         out — people walking through the open gate no longer vanish behind the painted bars of a leaf that has swung away.
  //         `cuts: false` on the object (or the door) keeps the occluders whole.
  //   2. a slide door painted OPEN (`painted: "open"` on a `kind: "slide"` door) used to throw in makePlateDoor; now it works at any
  //      level: the leaf is cut from where it stands painted (the quad moved `dir × travel` along the wall), slides back over the opening
  //      as `open` goes 1 → 0 (default 1 = as painted), and the wall it uncovers is the plate one leaf further along (or `patch.from`).
  //   3. a 2-D vehicle (one without a 3-D mesh: bus, ob_truck, lorry …) with `path` / `legs`, gate S.m51: the path is laid out as a
  //      smooth curve in stage px and written as `moves` (a 2-D drawing has one `face` per shot: the first leg's direction unless set).
  //      Before, the path was ignored and the vehicle stood still (H2-E039: "the 2-D bus has no path").
  {
    const hid51 = (o, k, v) => { Object.defineProperty(o, k, { value: v, configurable: true, enumerable: false, writable: true }); return v; };
    const P51 = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
    const shake51 = (o, t) => (o.shake || []).some(([a, d]) => t >= a && t < a + d);
    const m51 = (o) => { const S = o && o._stage; return !!(S && S.m51); };

    // ---------------------------------------------------------------- 2. slide door painted open (any level: it threw before)
    function makeSlideOpen51(g, o, id, D) {
      const S = o._stage; id = String(id).replace(/[^a-zA-Z0-9_-]/g, "");
      const E = { plateDoor: true, po51: true, D, G: el("g", {}, g), pieces: [] }, defs = el("defs", {}, E.G), tint = S.shot.stage.tint;
      const shade = (parent, pts) => { if (!tint) return null; const r = el("polygon", { points: pts || "0,0", fill: tint.color || "#06142a", opacity: tint.alpha ?? 0.35 }, parent); S.fgTint.push(r); return r; };
      const Q = D.quad, dir = D.dir || 1, tr = D.travel ?? 0.96;
      const top = (u) => [lerp(Q[0][0], Q[1][0], u), lerp(Q[0][1], Q[1][1], u)], bot = (u) => [lerp(Q[3][0], Q[2][0], u), lerp(Q[3][1], Q[2][1], u)];
      const at = (k) => [top(k), top(1 + k), bot(1 + k), bot(k)], k1 = dir * tr, O = at(k1);
      Object.assign(E, { top, bot, at, k1, O });
      E.under = el("g", {}, S.back || E.G);
      const ud = el("defs", {}, E.under), cp = el("clipPath", { id: `${id}po51` }, ud);
      el("polygon", { points: grow(O, 1).map(P51).join(" ") }, cp);
      const pg = el("g", { "clip-path": `url(#${id}po51)` }, E.under);
      if (D.patch && D.patch.from) { const f = D.patch.from; plateImage(S, pg, { transform: `translate(${-f[0]},${-f[1]})` }); }
      else { const W = at(k1 + dir), im = plateImage(S, pg, {}); im.setAttribute("transform", affine([W[0], W[1], W[3]], [O[0], O[1], O[3]])); } // the wall one leaf further along
      shade(pg);
      E.under.setAttribute("opacity", 0);
      E.pieces.push(texPiece(S, E.G, defs, `${id}a`, false), texPiece(S, E.G, defs, `${id}b`, false));
      E.tint = shade(E.G);
      return E;
    }
    function drawSlideOpen51(E, o, t, on) {
      const D = E.D;
      let dx = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) dx += Math.sin((t - a) * 58) * (amp ?? 2) * (1 - (t - a) / d);
      const v = clamp(keyAt(o.open, t, 1), 0, 1), cur = E.at(E.k1 * v).map((p) => [p[0] + dx, p[1]]), tris = [[0, 1, 3], [1, 2, 3]];
      const show = on && (v < 0.999 || shake51(o, t));
      E.pieces.forEach((p, i) => { const T = tris[i]; p.poly.setAttribute("points", grow(T.map((j) => cur[j]), 0.7).map(P51).join(" ")); p.img.setAttribute("transform", affine(T.map((j) => E.O[j]), T.map((j) => cur[j]))); p.g.setAttribute("opacity", show ? 1 : 0); });
      if (E.tint) E.tint.setAttribute("points", show ? cur.map(P51).join(" ") : "0,0");
      E.under.setAttribute("opacity", show ? 1 : 0);
      o._z = o.z ?? D.z ?? Math.max(D.quad[2][1], D.quad[3][1]);
    }

    // ---------------------------------------------------------------- 1. plate doors: shut = nothing drawn, open = occluder cut
    const doorZ51 = (E, o) => { const D = E.D, Q = D.quad; if (o.z != null) return o.z; if (D.z != null) return D.z; if (D.kind === "slide") return Math.max(Q[2][1], Q[3][1]); const hc = HINGE_OF[D.hinge || "left"]; return Math.max(...[0, 1, 2, 3].filter((i) => hc[i] === i).map((i) => Q[i][1])); };
    const fixable51 = (E) => !!(E && E.plateDoor && !E.po51 && E.D && (E.D.kind === "leaf" || E.D.kind === "slide") && E.D.painted !== "open");
    function wrapDoor51(type) {
      const O0 = OBJ[type]; if (!O0) return;
      const mk = O0.make, dr = O0.draw;
      OBJ[type] = { ...O0,
        // only where the older make throws (a painted-open slide without `patch.poly` / an episode pass of its own, e.g. E035's hatch `strip`)
        make: (g, o, id) => { try { return mk(g, o, id); } catch (e) { const D = o.door && o._stage ? (plateMeta(o._stage.plate).doors || {})[o.door] : null; if (D && D.kind === "slide" && D.painted === "open" && D.quad) return makeSlideOpen51(g, o, id, D); throw e; } },
        draw: (E, o, t, on, S) => {
          if (E && E.po51) return drawSlideOpen51(E, o, t, on);
          const r = dr(E, o, t, on, S);
          if (!fixable51(E) || !m51(o)) return r;
          const v = clamp(keyAt(o.open, t, 0), 0, 1), shut = v <= 0.001 && !shake51(o, t);
          if (shut) { E.pieces.forEach((p) => p.g.setAttribute("opacity", 0)); if (E.tint) E.tint.setAttribute("points", "0,0"); }
          for (const h of E._cut51 || []) h.setAttribute("opacity", on && v > 0.001 ? 1 : 0);
          // a door painted on its occluder (E.cover, 20d) lifts its opening above the occluder — over anyone standing just inside. With the
          // occluder cut open, the opening goes back under the actors (the back layer).
          if (E._cut51 && E.under && E.under.parentNode === E.G && o._stage && o._stage.back) o._stage.back.appendChild(E.under);
          return r;
        },
      };
    }
    ["hinge", "slidedoor", "rolldoor"].forEach(wrapDoor51);
    HOOKS.onMount("doors51", {
      post(S) {
        if (!S.m51 || !S.fg || !S.fg.length) return;
        const svg = S.back && S.back.parentNode; if (!svg) return;
        let defs = null, n = 0; const masks = new Map(); // fg → its mask element
        for (const ob of S.objs) {
          const o = ob.o, E = ob.E; if (!fixable51(E) || E.seeThrough || o.cuts === false || E.D.cuts === false) continue;
          const Q = E.D.quad, dz = doorZ51(E, o), named = new Set([].concat(o.cuts || [], E.D.cuts || [])), cz = o.cutZ ?? E.D.cutZ ?? 40;
          const ctr = Q.reduce((m, p) => [m[0] + p[0] / 4, m[1] + p[1] / 4], [0, 0]);
          for (const f of S.fg) {
            if (!f.poly || !f.g) continue;
            const byName = f.id != null && named.has(f.id), inPlane = f.z != null && Math.abs(f.z - dz) <= cz;
            if (!byName && !(named.size === 0 && inPlane)) continue;
            if (!byName && !(inPoly(f.poly, ctr[0], ctr[1]) || Q.some((p) => inPoly(f.poly, p[0], p[1])))) continue;
            let M = masks.get(f);
            if (!M) {
              if (!defs) defs = el("defs", {}, svg);
              const mid = `${String(S.shot.id).replace(/[^a-zA-Z0-9_-]/g, "")}cut51_${n++}`;
              M = el("mask", { id: mid, maskUnits: "userSpaceOnUse", x: -400, y: -400, width: 2720, height: 1880 }, defs);
              el("rect", { x: -400, y: -400, width: 2720, height: 1880, fill: "#fff" }, M);
              f.g.setAttribute("mask", `url(#${mid})`); masks.set(f, M);
            }
            const hole = el("polygon", { points: grow(Q, 1.5).map(P51).join(" "), fill: "#000", opacity: 0 }, M);
            hid51(E, "_cut51", (E._cut51 || []).concat([hole]));
          }
        }
      },
    });

    // ---------------------------------------------------------------- 3. a 2-D vehicle's path / legs → moves
    function cr51(p0, p1, p2, p3, u) { // centripetal Catmull-Rom (as motion 24's, in stage px)
      const tj = (a, b) => Math.max(1e-3, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1]))), t1 = tj(p0, p1), t2 = t1 + tj(p1, p2), t3 = t2 + tj(p2, p3), t = t1 + (t2 - t1) * u;
      const L = (a, b, ta, tb) => { const k = (t - ta) / (tb - ta || 1e-6); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
      const A1 = L(p0, p1, 0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3), B1 = L(A1, A2, 0, t2), B2 = L(A2, A3, t1, t3);
      return L(B1, B2, t1, t2);
    }
    function curve51(pts) {
      const n = pts.length, P = (i) => pts[Math.max(0, Math.min(n - 1, i))], Sx = [];
      for (let i = 0; i < n - 1; i++) { const a = P(i), b = P(i + 1), p0 = i === 0 ? [2 * a[0] - b[0], 2 * a[1] - b[1]] : P(i - 1), p3 = i === n - 2 ? [2 * b[0] - a[0], 2 * b[1] - a[1]] : P(i + 2); for (let k = 0; k < 20; k++) Sx.push(cr51(p0, a, b, p3, k / 20)); }
      Sx.push(P(n - 1));
      const cum = [0]; for (let i = 1; i < Sx.length; i++) cum.push(cum[i - 1] + Math.hypot(Sx[i][0] - Sx[i - 1][0], Sx[i][1] - Sx[i - 1][1]));
      return { Sx, cum, total: cum[cum.length - 1] || 1 };
    }
    function along51(B, L) { let lo = 0, hi = B.cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (B.cum[m] <= L) lo = m; else hi = m; } const k = (L - B.cum[lo]) / Math.max(1e-6, B.cum[hi] - B.cum[lo]); return [lerp(B.Sx[lo][0], B.Sx[hi][0], k), lerp(B.Sx[lo][1], B.Sx[hi][1], k)]; }
    HOOKS.onMount("path2d51", {
      pre(S) {
        if (!S.m51) return;
        for (const ob of S.objs) {
          const o = ob.o;
          if (!(o.type === "vehicle" || o.type === "tractor") || o._v24 || o._p2d51) continue;
          const legs = o.legs && o.legs.length ? o.legs : o.path && o.path.points ? [o.path] : null;
          if (!legs || !legs.some((g) => g && g.points && g.points.length >= 2)) continue;
          hid51(o, "_p2d51", true);
          if (o.moves && o.moves.length) { (S._p2dwarn = S._p2dwarn || []).push(`${o.id || o.kind}: 2-D vehicle has both moves and path — path ignored`); continue; }
          const mv = [], dt = 0.1; let face0 = null;
          for (const g of legs) {
            if (!g || !g.points || g.points.length < 2) continue;
            const B = curve51(g.points), a0 = g.at ?? 0, ease = EASE[g.ease || "inOut"] || EASE.inOut;
            const sMid = scaleAt(S.plate, g.points[0][1], g.points[0][0]) || 1, v = (g.speed ?? 200) * sMid, r = g.ramp ?? 0.8;
            const dur = g.dur ?? (B.total / v + r / 2);
            const Lt = (u) => (g.dur ? B.total * ease(seg(u, a0, a0 + g.dur)) : Math.min(B.total, v * (Math.max(0, u - a0) < r ? (Math.max(0, u - a0) ** 2) / (2 * r) : Math.max(0, u - a0) - r / 2)));
            if (face0 == null) { const d = g.points[g.points.length - 1][0] - g.points[0][0]; face0 = (Math.sign(d) || 1) * (g.back ? -1 : 1); }
            if (!mv.length) { o.x = g.points[0][0]; o.y = g.points[0][1]; }
            for (let u = a0; u < a0 + dur - 1e-6; u += dt) { const p = along51(B, Lt(Math.min(a0 + dur, u + dt))); mv.push({ at: +u.toFixed(3), dur: dt, to: [+p[0].toFixed(1), +p[1].toFixed(1)], ease: "none" }); }
          }
          if (mv.length) { o.moves = mv; if (o.face == null && face0 != null) o.face = face0; }
        }
      },
    });
  }
