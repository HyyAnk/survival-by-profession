  // ================================================================ H2-E045 ENGINE PASS H · stage (2026-12-07; motion 56 only for the hip-carry default)
  // Guides: cast-items.md "H2-E045 pass H — skidding drop, loupe fist, bandage roll, hip-carry free arm", writing-text.md (loupe fist),
  // foley.md "H2-E045 pass H". Shots without these keys draw exactly as before.
  //   1. `drop { …, skid: true | { dx?, dy?, to?, dur?, spin? } }` (any held weapon the motion-21 drop takes): the gun lands at the drop's
  //      `to` / `ahead` point, then slides along the floor line with friction (constant deceleration), turning a little (`spin` turns about
  //      the vertical axis, ending in its rest facing), and stops. The m21_gun object lies at the REST point, so a later `pick_up` of its
  //      `id` takes it there. Foley: the clatter at the landing + a scrape (H2Stage.E045H.events, chained into H2Stage.E039B.events).
  //      Mount pre hook `e045h_skid` (registered last → runs first: rewrites the step's `to` = rest on a copy of the actor's steps) +
  //      wrapped `OBJ.m21_gun.draw` (only objects listed in `S._skid45h`).
  //   2. OBJ `fist` — a big code-drawn hand closed round an object, for loupe `object` content (or any stage close-up): skin = the owner's
  //      head colour (`of: "<actor key>"`, living white / dead grey-green) or `skin`; `hold` = a cloth `strip` or any rig prop between
  //      the palm and the fingers; `open` uncurls the fingers.
  //   3. Hip carry (`lift { carry: "hip" }`): rider actor key `tuck: "chest" | "around" | "free"` sets the free arm (arm 0): her hand on
  //      her own chest, or round the carrier's neck beside the other hand. Default at motion ≥ 56: "chest"; below it: "free" (as before).
  //      onJoints hook `e045h_tuck` (side view only; the front / back depth ride already tucks it).
  {
    if (OBJ.fist) throw new Error("H2 stage: E045H object name taken: fist");
    const hidH = (o, k, v) => { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); return v; };
    const smH = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const wrapH = (a) => { a = ((a + 180) % 360 + 360) % 360 - 180; return a; };
    const r2 = (v) => Math.round(v * 100) / 100;
    const E45H = (window.H2Stage && window.H2Stage.E045H) || {};

    // ---------------------------------------------------------------- 1. skidding drop
    HOOKS.onMount("e045h_skid", { pre: (S) => {
      const M = new Map();
      for (const A of S.list || []) {
        if (!A || !Array.isArray(A.do) || !A.do.some((q) => q && q.drop && typeof q.drop === "object" && q.drop.skid)) continue;
        let k = 0;
        A.do = A.do.map((q) => {
          if (!q || !q.drop || typeof q.drop !== "object" || !q.drop.skid) return q;
          const D = q.drop, K = D.skid === true ? {} : D.skid, t = q.t;
          const [x, y] = posBefore(A, t), f = faceBefore(A, t) === -1 ? -1 : 1, hs = (A.s || scaleAt(S.plate, y, x)) * (A.scale || 1) * (A.spec.height || 1);
          const land = Array.isArray(D.to) ? D.to.slice(0, 2) : [Math.round(x + f * (D.ahead ?? 16) * hs), Math.round(y + 2)];
          const dx = K.dx ?? f * 40 * hs, dy = K.dy ?? 0;
          const rest = Array.isArray(K.to) ? K.to.slice(0, 2) : [Math.round(land[0] + dx), Math.round(land[1] + dy)];
          const id = D.id || `${A.key}_skid${k++}`;
          const units = Math.hypot(rest[0] - land[0], rest[1] - land[1]) / Math.max(0.05, hs);
          M.set(id, { land, rest, dur: K.dur ?? clamp(0.3 + units / 110, 0.35, 1.1), spin: K.spin ?? 0.5, rock: K.rock ?? 6, by: A.key });
          return { ...q, drop: { ...D, to: rest, id } };
        });
      }
      if (M.size) hidH(S, "_skid45h", M);
    } });
    { const d0 = OBJ.m21_gun.draw;
      OBJ.m21_gun.draw = (E, o, t, on, S) => {
        const S2 = S || o._stage, K = S2 && S2._skid45h && o.id != null ? S2._skid45h.get(o.id) : null;
        d0(E, o, t, on, S);
        if (!K || o.m22arc != null || !on || t < o.at || !E.k || !E.k.b || !E.k.b.floor) return;
        const { a, b } = E.k, dur = o.dur || 0.45, tau = t - o.at, lift = b.y - b.p[1];
        const L = [K.land[0], K.land[1] - lift], s = b.s;
        let x, y, ang, sx = a.f;
        if (tau < dur) { // the fall to the landing point (gravity), turning onto its side
          const u = clamp(tau / dur, 0, 1);
          x = a.p[0] + (L[0] - a.p[0]) * u; y = a.p[1] + (L[1] - a.p[1]) * u * u; ang = a.a + wrapH(b.a - a.a) * u;
        } else { // the slide: constant deceleration from the landing to the rest point, a low hop at the impact, a yaw spin
          const ts = tau - dur, v = clamp(ts / K.dur, 0, 1), e = 1 - (1 - v) * (1 - v);
          x = L[0] + (b.p[0] - L[0]) * e; y = L[1] + (b.p[1] - L[1]) * e;
          if (ts < 0.18) y -= 1.6 * s * Math.sin(Math.PI * ts / 0.18) * (1 - ts / 0.18);
          const flip = a.f !== b.f; let n = Math.max(0, Math.round(2 * K.spin)); if ((n % 2 === 1) !== flip) n += 1;
          const ph = Math.PI * n * e;
          sx = a.f * Math.cos(ph);
          ang = b.a + K.rock * Math.sin(ph) * (1 - e) + (ts < 0.12 ? 7 * (1 - ts / 0.12) : 0);
        }
        E.P.setAttribute("transform", `translate(${x.toFixed(2)},${y.toFixed(2)}) scale(${(sx * s).toFixed(4)},${s.toFixed(4)}) rotate(${ang.toFixed(2)})`);
      };
    }
    function skidEvents(S) {
      const ev = [], M = S && S._skid45h; if (!M) return ev;
      for (const ob of S.objs || []) {
        const o = ob.o; if (!o || o.type !== "m21_gun" || !M.has(o.id)) continue;
        const K = M.get(o.id), tl = (o.at || 0) + (o.dur || 0.42), dist = Math.hypot(K.rest[0] - K.land[0], K.rest[1] - K.land[1]);
        ev.push({ T: tl, g: "sl-clatter-stone", why: `${o.id}: the dropped gun lands`, key: `e45h_land_${o.id}`, x: K.land[0], vol: 0.7 });
        if (dist > 6) ev.push({ T: tl + 0.03, g: "cp-scrape-metal", why: `${o.id}: the gun skids along the floor`, key: `e45h_skid_${o.id}`, x: (K.land[0] + K.rest[0]) / 2, vol: clamp(0.4 + dist / 400, 0.45, 0.8) });
      }
      return ev;
    }

    // ---------------------------------------------------------------- 2. OBJ fist
    // Local frame: 100 units across the knuckles, (0, 0) = the middle of the fist, knuckles up, the curled fingers facing the camera,
    // the thumb across them at the lower left (`side: -1` mirrors). `size` = px across the knuckles; `rot` turns it (deg).
    const SKIN = { living: "#ffffff", dead: "#a9b8a3" };
    const skinOf = (o, S) => {
      if (o.skin && SKIN[o.skin]) return SKIN[o.skin];
      if (typeof o.skin === "string" && /^#/.test(o.skin)) return o.skin;
      const A = o.of && S && S.actors ? S.actors[o.of] : null;
      if (A) { const c = A.F && A.F.headC && A.F.headC.getAttribute && A.F.headC.getAttribute("fill"); return c || (A.spec && A.spec.head && A.spec.head.fill) || "#ffffff"; }
      return "#ffffff";
    };
    const openAt = (o, t) => {
      const v = o.open; if (v == null || v === false) return 0;
      if (v === true) return 1;
      if (typeof v === "number") return smH((t - v) / 0.5);
      if (Array.isArray(v) && v.length) { const w = Array.isArray(v[0]) ? v[0] : v; return smH((t - w[0]) / Math.max(0.05, (w[1] ?? w[0] + 0.5) - w[0])); }
      return 0;
    };
    const INKH = "#111";
    OBJ.fist = {
      make(g, o) {
        const E = { R: el("g", { opacity: 0 }, g) }, lw = o.lw ?? 4.2, pa = { stroke: INKH, "stroke-width": lw, "stroke-linejoin": "round", "stroke-linecap": "round" };
        E.M = el("g", {}, E.R); // mirror (side) + rotation + scale
        if (o.arm !== false) E.arm = el("path", { d: "M-27,26 L-31,150 L31,150 L27,26 Z", ...pa }, E.M);
        E.palm = el("path", { d: "M-44,-18 Q-46,44 -16,46 L18,46 Q46,44 44,-18 Z", ...pa }, E.M);
        E.HOLD = el("g", {}, E.M);
        const HD = o.hold;
        if (HD && (HD.kind === "strip" || HD.strip)) { // a torn cloth strip through the fist: a long tail hanging out under it, a short one above
          const c = HD.color || (typeof HD.strip === "string" ? HD.strip : null) || "#6a2c8a", len = HD.len ?? 120, w = HD.w ?? 26, top = -(HD.top ?? 66), tilt = HD.tilt ?? -8, b = 30 + len;
          const sg = el("g", { transform: `rotate(${tilt})` }, E.HOLD);
          el("path", { d: `M${-w / 2},${top} L${-w / 4},${top - 8} L0,${top + 1} L${w / 4},${top - 9} L${w / 2},${top} L${w / 2 + 3},${b} L${w / 4},${b - 8} L0,${b + 2} L${-w / 4},${b - 8} L${-w / 2 - 2},${b} Z`, fill: c, ...pa }, sg);
          el("path", { d: `M${w / 2 - 6},${top + 8} L${w / 2 - 4},${b - 12}`, fill: "none", stroke: "#000", "stroke-opacity": 0.22, "stroke-width": lw * 1.2 }, sg);
        } else if (HD && HD.prop && H.PROPS && H.PROPS[HD.prop]) {
          const pg = el("g", { transform: `translate(${HD.dx ?? 0},${HD.dy ?? 0}) rotate(${HD.rot ?? 0}) scale(${HD.scale ?? 8})` }, E.HOLD);
          const args = { ...HD }; delete args.prop; delete args.dx; delete args.dy; delete args.rot; delete args.scale;
          H.PROPS[HD.prop](pg, args);
        }
        E.fing = [0, 1, 2, 3].map((i) => {
          const fg = el("g", {}, E.M);
          return { g: fg, body: el("path", { ...pa }, fg), crease: el("path", { fill: "none", ...pa, "stroke-width": lw * 0.6 }, fg), x: -39 + i * 19.6, h: [30, 34, 33, 28][i] };
        });
        E.thumb = el("g", {}, E.M);
        E.thumbP = el("path", { d: "M-50,2 Q-54,24 -34,28 L4,22 Q16,18 12,6 Q8,-2 -4,0 L-36,4 Z", ...pa }, E.thumb);
        el("path", { d: "M-6,4 Q2,12 -4,20", fill: "none", ...pa, "stroke-width": lw * 0.6 }, E.thumb);
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage;
        if (!on || t < (o.at ?? -1e9) || (o.until != null && t >= o.until)) { E.R.setAttribute("opacity", 0); return; }
        if (!E.col) { E.col = skinOf(o, S); for (const p of [E.arm, E.palm, E.thumbP, ...E.fing.map((q) => q.body)]) if (p) p.setAttribute("fill", E.col); }
        else if (o.of) { const c = skinOf(o, S); if (c !== E.col) { E.col = c; for (const p of [E.arm, E.palm, E.thumbP, ...E.fing.map((q) => q.body)]) if (p) p.setAttribute("fill", c); } } // a fist that turns mid-shot
        const u = openAt(o, t), sz = (o.size ?? 40) / 100, side = o.side === -1 ? -1 : 1;
        let rot = o.rot ?? 0;
        if (o.tremble) rot += (typeof o.tremble === "number" ? o.tremble : 1.6) * Math.sin(t * 2 * Math.PI * 7.3) * Math.cos(t * 2 * Math.PI * 2.1);
        E.M.setAttribute("transform", `translate(${r2(o.x ?? 0)},${r2(o.y ?? 0)}) rotate(${r2(rot)}) scale(${r2(sz * side * 1000) / 1000},${r2(sz * 1000) / 1000})`);
        // fingers: curled = short rounded tabs over the strip (tips tucked in); open = they straighten up off the palm (the object shows)
        for (const F of E.fing) {
          const top = -40 - (F.h - 30) * 0.5 - 62 * u, bot = 8 - 34 * u, w = 18.6, x0 = F.x - w / 2 + 0.5, rx = 9;
          F.body.setAttribute("d", `M${r2(x0)},${r2(bot - rx)} L${r2(x0)},${r2(top + rx)} Q${r2(x0)},${r2(top)} ${r2(x0 + rx)},${r2(top)} Q${r2(x0 + w)},${r2(top)} ${r2(x0 + w)},${r2(top + rx)} L${r2(x0 + w)},${r2(bot - rx)} Q${r2(x0 + w)},${r2(bot)} ${r2(x0 + rx)},${r2(bot)} Q${r2(x0)},${r2(bot)} ${r2(x0)},${r2(bot - rx)} Z`);
          const cy = lerp(top, bot, u > 0.5 ? 0.42 : 0.5);
          F.crease.setAttribute("d", u > 0.85 ? "M0,0" : `M${r2(x0 + 4)},${r2(cy)} L${r2(x0 + w - 4)},${r2(cy)}`);
        }
        E.thumb.setAttribute("transform", `rotate(${r2(-62 * u)},-44,22) translate(${r2(-10 * u)},0)`);
        E.R.setAttribute("opacity", 1);
      },
    };

    // ---------------------------------------------------------------- 3. hip carry: the rider's free arm
    const ikH = (S0, T, l1, l2, low) => {
      const dx = T[0] - S0[0], dy = T[1] - S0[1], dist = Math.hypot(dx, dy) || 0.001, d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, dist));
      const base = Math.atan2(dy, dx), al = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
      const e1 = [S0[0] + l1 * Math.cos(base + al), S0[1] + l1 * Math.sin(base + al)], e2 = [S0[0] + l1 * Math.cos(base - al), S0[1] + l1 * Math.sin(base - al)];
      return [low ? (e1[1] >= e2[1] ? e1 : e2) : e1, [S0[0] + d * Math.cos(base), S0[1] + d * Math.sin(base)]];
    };
    HOOKS.onJoints("e045h_tuck", (A, st, t, depth, J) => {
      if (!A || !st || !st._m20J || !J || !J.elbow || !A._m20 || J.view === "front" || J.view === "back") return J;
      const mode = A.tuck != null ? A.tuck : CUR && CUR.m56 ? "chest" : null;
      if (!mode || mode === "free") return J;
      const R = (A._m20.rides || []).find((r) => r.kind === "hip" && t >= r.tg && !(r.sd && t >= r.sd.te)); if (!R) return J;
      let w = 1;
      if (t < R.tr) w = smH((t - R.tg) / Math.max(0.01, R.tr - R.tg));
      else if (R.sd && t >= R.sd.tm) w = 1 - smH((t - R.sd.tm) / Math.max(0.01, R.sd.te - R.sd.tm));
      if (w <= 0) return J;
      const sh = J.sh, l1 = Math.hypot(J.elbow[0][0] - sh[0], J.elbow[0][1] - sh[1]) || 15, l2 = Math.hypot(J.hand[0][0] - J.elbow[0][0], J.hand[0][1] - J.elbow[0][1]) || 14;
      const T0 = mode === "around" ? [J.hand[1][0] - 3, J.hand[1][1] + 5] : [sh[0] + 4.5, sh[1] + 11];
      const T = [lerp(J.hand[0][0], T0[0], w), lerp(J.hand[0][1], T0[1], w)];
      const [e, h] = ikH(sh, T, l1, l2, true);
      const elbow = J.elbow.slice(), hand = J.hand.slice(); elbow[0] = e; hand[0] = h;
      return { ...J, elbow, hand };
    });

    // ---------------------------------------------------------------- foley + export
    E45H.events = (S) => skidEvents(S);
    E45H.skids = (S) => (S && S._skid45h ? [...S._skid45h.entries()].map(([id, K]) => ({ id, ...K })) : []);
    if (window.H2Stage) {
      window.H2Stage.E045H = E45H;
      if (window.H2Stage.E039B && !window.H2Stage.E039B._e45h) {
        const ev0 = window.H2Stage.E039B.events;
        window.H2Stage.E039B = { ...window.H2Stage.E039B, events: (S) => (ev0 ? ev0(S) : []).concat(skidEvents(S)), _e45h: true };
      }
    }
  }
