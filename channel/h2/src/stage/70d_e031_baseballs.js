  // ---- H2-E031 engine pass B (baseballs, 2026-11-10)
  // Guide: pipeline/h2/guide/baseballs.md. Everything here is new and additive (no change for shots that do not use it):
  //   OBJ ball (alias baseball)  a thrown ball / tin / small prop: flight from a thrower's hand (or a point) to a target under gravity
  //       (path line / arc / lob / down), depth-correct size (smaller as it flies away), trail + speed blur, spin, seams when big.
  //       Ends: hit (head kill / wrist disarm with the gun skidding away / jaw stagger / body jolt), clang (steel: flash, sound rings,
  //       the dead turn, the ball drops, bounces and piles at the foot), glass (thud, rolls down the slope, drops into the gutter),
  //       bounce / land (+ roll to a rest point), catch, none (flies on). No `t` = a ball lying still (piles too).
  //   OBJ note_ball  the note ball in a close: marker words wrapped on the sphere between the seams, turning into view, written
  //       letter by letter under a marker (Day 25), torchlight, an insert-style backdrop.
  //   step throw  { t: release, throw: { style, to, … ball fields } } on the thrower: agent A's wind-up / release poses, recover,
  //       the hand empties at the release and the ball object starts from that hand.
  // Mount: chained on H2_E025.mount (runs before archery, strikes and hits are added).
  let H2_E031B = null;
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const HID = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const MPU = 0.018, GRAV = 9.81, FOCAL = 1500; // metres per rig unit (a person = 100 ≈ 1.8 m), m/s², default focal length (px)
    const R_UNITS = { baseball: 2.0, ball: 2.0, note_ball: 2.0, softball: 2.7, tin: 3.0, pebble: 1.0, stone: 1.5 }; // radius, rig units
    const SPEED = { line: 36, arc: 18, lob: 13, down: 5 }; // m/s (a pro outfielder: 40 m in ≈ 1.1 s on a line)
    const STYLE_PATH = { over: "line", crowhop: "line", hip: "line", turnless: "line", down: "down", lob: "lob" };
    const STYLE_SPEED = { hip: 30, turnless: 26 };
    const THROWABLE = new Set(["baseball", "ball", "note_ball", "softball", "tin", "pebble", "stone"]);
    THROWABLE.add("kunai"); THROWABLE.add("shuriken"); Object.assign(R_UNITS, { kunai: 3.0, shuriken: 3.0 }); const THROW_ARGS = new Set(["kunai", "shuriken"]); // H2-E034 engine pass A: the ninja's blades (their own options fly with them)
    const BALL_W = "#f6f3ea", BALL_SH = "#d8d1c0", SEAM = "#c62f2a", MARK = "#17171b";
    const isBall = (p) => !p || p === "baseball" || p === "ball" || p === "note_ball" || p === "softball";
    const sgn = (v) => (v < 0 ? -1 : 1);
    const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2] || 0) || 1; return v.length > 2 ? [v[0] / l, v[1] / l, v[2] / l] : [v[0] / l, v[1] / l]; };
    const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

    // ---- the baseball's seam on the unit sphere + the panel where notes are written (the point farthest from the seam), as a frame
    // (right, up, front): ball coords x = right, y = up, z = toward the viewer when the note faces the camera.
    const SEAMPTS = (() => {
      const a = 0.69, b = 0.31, c = 2 * Math.sqrt(a * b), P = [];
      for (let i = 0; i < 120; i++) { const t = (i / 120) * 2 * Math.PI; P.push([a * Math.cos(t) + b * Math.cos(3 * t), a * Math.sin(t) - b * Math.sin(3 * t), c * Math.sin(2 * t)]); }
      const far = (v) => { let m = 9; for (const p of P) m = Math.min(m, 1 - dot3(p, v)); return m; };
      let F = [0, 0, 1], bd = -1;
      for (let th = 2; th < 180; th += 4) for (let ph = 0; ph < 360; ph += 4) { const v = [Math.sin(th * D2R) * Math.cos(ph * D2R), Math.sin(th * D2R) * Math.sin(ph * D2R), Math.cos(th * D2R)], d = far(v); if (d > bd) { bd = d; F = v; } }
      // the panel's long axis: the tangent direction that runs farthest before it meets the seam (the note's lines run along it)
      const t0 = nrm(cross3(F, Math.abs(F[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), t1 = cross3(F, t0);
      let R = t0, best = -1;
      for (let al = 0; al < 180; al += 4) {
        const d = [t0[0] * Math.cos(al * D2R) + t1[0] * Math.sin(al * D2R), t0[1] * Math.cos(al * D2R) + t1[1] * Math.sin(al * D2R), t0[2] * Math.cos(al * D2R) + t1[2] * Math.sin(al * D2R)];
        let run = 0;
        for (const sd of [1, -1]) for (let s = 2; s <= 150; s += 2) { const v = [F[0] * Math.cos(s * D2R) + sd * d[0] * Math.sin(s * D2R), F[1] * Math.cos(s * D2R) + sd * d[1] * Math.sin(s * D2R), F[2] * Math.cos(s * D2R) + sd * d[2] * Math.sin(s * D2R)]; if (far(v) < 0.004) { run += s; break; } }
        if (run > best) { best = run; R = d; }
      }
      // the note's lines run ACROSS the lobe (its long axis — lobe, waist, the other lobe — runs up the ball: room for 3–4 lines)
      const Rl = cross3(R, F), U = cross3(F, Rl); R = Rl;
      return P.map((p) => [dot3(p, R), dot3(p, U), dot3(p, F)]);
    })();
    // a ball-coords point / vector → screen offset (unit radius) + depth, for an orientation { lam (spin about up), pit (tilt), rol (roll) }
    function orient(o) { const cl = Math.cos(o.lam), sl = Math.sin(o.lam), cp = Math.cos(o.pit), sp = Math.sin(o.pit), cr = Math.cos(o.rol), sr = Math.sin(o.rol); return { cl, sl, cp, sp, cr, sr }; }
    function proj(R, v) {
      const x1 = v[0] * R.cl + v[2] * R.sl, z1 = -v[0] * R.sl + v[2] * R.cl, y1 = v[1];
      const y2 = y1 * R.cp - z1 * R.sp, z2 = y1 * R.sp + z1 * R.cp, sx = x1, sy = -y2;
      return [sx * R.cr - sy * R.sr, sx * R.sr + sy * R.cr, z2];
    }
    // ---- note text → lines (≤ maxL), breaking after a full stop when it can
    function noteLines(o) {
      if (Array.isArray(o.lines)) return o.lines.map(String);
      const txt = String(o.text || "").trim(); if (!txt) return [];
      if (txt.includes("\n")) return txt.split("\n").map((s) => s.trim()).filter(Boolean);
      const words = txt.split(/\s+/), len = txt.length, maxL = o.maxLines || 4, want = len <= 11 ? 1 : len <= 24 ? 2 : len <= 38 ? 3 : 4;
      const wrap = (lim, force) => { const L = []; let cur = ""; for (const w of words) { if (cur && (cur.length + 1 + w.length > lim)) { L.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; if (force && /[.!?]$/.test(cur) && cur.length >= lim * 0.45) { L.push(cur); cur = ""; } } if (cur) L.push(cur); return L; };
      for (let lim = Math.max(Math.ceil(len / want) + 1, ...words.map((w) => w.length)); lim < 60; lim++) { const a = wrap(lim, true); if (a.length <= maxL) return a; const b = wrap(lim, false); if (b.length <= maxL) return b; }
      return [txt];
    }
    const ADV = (ch) => (ch === " " ? 0.36 : /[.,'!:;]/.test(ch) ? 0.3 : /[MW]/.test(ch) ? 0.86 : /[I1]/.test(ch) ? 0.34 : 0.64);
    // char layout on the sphere: [{ ch, lam, phi, fs }] (unit sphere, fs in radius units)
    function noteLayout(o) {
      const L = noteLines(o); if (!L.length) return [];
      const n = L.length, dphi = Math.min(0.36, 1.3 / n), span = o.span || 1.45;
      let fs = 0.8 * dphi;
      for (const s of L) { const w = [...s].reduce((a, c) => a + ADV(c), 0); fs = Math.min(fs, span / Math.max(1, w)); }
      const out = [];
      L.forEach((s, i) => {
        const phi = ((n - 1) / 2 - i) * dphi + (o.lat ?? 0.06), chars = [...s], w = chars.reduce((a, c) => a + ADV(c), 0) * fs;
        let x = -w / 2;
        chars.forEach((ch) => { const a = ADV(ch) * fs; if (ch !== " ") out.push({ ch, lam: (x + a / 2) / Math.max(0.3, Math.cos(phi)), phi, fs }); x += a; });
      });
      return out;
    }
    // ---- one sphere drawing (the flying ball and the note ball share it): body, shade, scuffs, seams + stitches, marker words
    function mkSphere(g, uid, opts) {
      const E = { g: el("g", { "data-layout-allow-overlap": "" }, g) }, cid = "b31c" + uid; // marker letters wrap the sphere and overlap on purpose (hyperframes check)
      const defs = el("defs", {}, E.g), cp = el("clipPath", { id: cid }, defs); E.clipC = el("circle", { cx: 0, cy: 0, r: 1 }, cp);
      E.body = el("circle", { cx: 0, cy: 0, r: 1, fill: opts.color || BALL_W }, E.g);
      E.inner = el("g", { "clip-path": `url(#${cid})` }, E.g);
      E.shade = el("circle", { cx: 0, cy: 0, r: 1, fill: BALL_SH, opacity: 0.85 }, E.inner);
      E.hi = el("circle", { cx: 0, cy: 0, r: 1, fill: opts.color || BALL_W }, E.inner);
      E.smudge = (opts.scuff || opts.grass) ? Array.from({ length: 7 }, (_, i) => el("ellipse", { fill: i % 2 && opts.grass ? "#7d9a45" : "#9c8a66", opacity: 0 }, E.inner)) : [];
      const r = rng(hash("b31s" + (opts.seed ?? 3)));
      E.smV = E.smudge.map(() => nrm([r() * 2 - 1, r() * 2 - 1, r() * 2 - 1]));
      E.smS = E.smudge.map(() => 0.07 + r() * 0.12);
      E.seam = el("path", { fill: "none", stroke: SEAM, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.inner);
      E.stitch = el("path", { fill: "none", stroke: SEAM, "stroke-linecap": "round" }, E.inner);
      E.lay = opts.layout || [];
      E.chars = E.lay.map((c) => { const t = el("text", { x: 0, y: 0, "font-family": "H2Hand, 'Segoe Print', 'Comic Sans MS', cursive", "font-weight": 700, "font-size": 1, fill: MARK, "text-anchor": "middle", "dominant-baseline": "central", opacity: 0 }, E.inner); t.textContent = c.ch; return t; });
      E.rim = el("circle", { cx: 0, cy: 0, r: 1, fill: "none", stroke: INK }, E.g);
      return E;
    }
    // draw it at (cx, cy) radius rp px; ori = { lam, pit, rol }; stretch = [ang, s] speed blur; reveal(i) → 0..1 per char (write-on)
    function drawSphere(E, cx, cy, rp, ori, opts, stretch, reveal) {
      const show = rp > 0.3; E.g.setAttribute("opacity", show ? (opts.alpha ?? 1) : 0); if (!show) return;
      let tf = `translate(${f1(cx)},${f1(cy)})`;
      if (stretch && stretch[1] > 1.02) tf += ` rotate(${f1(stretch[0])}) scale(${f3(stretch[1])},${f3(1 / Math.sqrt(stretch[1]))}) rotate(${f1(-stretch[0])})`;
      E.g.setAttribute("transform", tf);
      for (const c of [E.clipC, E.body, E.rim]) c.setAttribute("r", f2(rp));
      E.rim.setAttribute("stroke-width", f2(Math.max(0.7, Math.min(rp * 0.2, 1.2 + rp * 0.03))));
      const big = rp >= 5;
      E.shade.setAttribute("r", f2(rp)); E.shade.setAttribute("opacity", big ? 0.85 : 0);
      E.hi.setAttribute("cx", f2(-rp * 0.16)); E.hi.setAttribute("cy", f2(-rp * 0.2)); E.hi.setAttribute("r", f2(rp * 0.93)); E.hi.setAttribute("opacity", big ? 1 : 0);
      const R = orient(ori);
      // scuffs / grass stains: soft blotches fixed on the leather (they turn with it)
      E.smudge.forEach((e, i) => { const p = proj(R, E.smV[i]); if (p[2] < 0.1 || rp < 4) { e.setAttribute("opacity", 0); return; } const s = E.smS[i] * rp; e.setAttribute("cx", f2(p[0] * rp)); e.setAttribute("cy", f2(p[1] * rp)); e.setAttribute("rx", f2(s * 1.5)); e.setAttribute("ry", f2(s * 0.45 * (0.35 + 0.65 * p[2]))); e.setAttribute("transform", `rotate(${f1(Math.atan2(p[1], p[0]) / D2R + 90 + i * 23)} ${f2(p[0] * rp)} ${f2(p[1] * rp)})`); e.setAttribute("opacity", f3((opts.scuff || opts.grass || 0.5) * 0.2 * Math.min(1, p[2] * 2))); });
      // seams (red), stitches when large
      if (rp >= 3.2) {
        let d = "", st = ""; const P = SEAMPTS.map((v) => proj(R, v)), n = P.length;
        for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; if (a[2] > 0.02 && b[2] > 0.02) d += `M${f2(a[0] * rp)},${f2(a[1] * rp)} L${f2(b[0] * rp)},${f2(b[1] * rp)} `; }
        if (rp >= 13) for (let i = 0; i < n; i += 2) { const a = P[i], b = P[(i + 1) % n]; if (a[2] < 0.15) continue; const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l, h = 0.055 * Math.sqrt(a[2]); st += `M${f2((a[0] - nx * h + tx * 0.3) * rp)},${f2((a[1] - ny * h + ty * 0.3) * rp)} L${f2(a[0] * rp)},${f2(a[1] * rp)} L${f2((a[0] + nx * h + tx * 0.3) * rp)},${f2((a[1] + ny * h + ty * 0.3) * rp)} `; }
        E.seam.setAttribute("d", d); E.seam.setAttribute("stroke-width", f2(Math.max(0.6, rp * (rp < 10 ? 0.09 : 0.026))));
        E.stitch.setAttribute("d", st); E.stitch.setAttribute("stroke-width", f2(rp * 0.014));
      } else { E.seam.setAttribute("d", ""); E.stitch.setAttribute("d", ""); }
      // the marker words, letter by letter on the curve
      E.chars.forEach((t, i) => {
        const c = E.lay[i], rv = reveal ? reveal(i) : 1;
        const cph = Math.cos(c.phi), sph = Math.sin(c.phi), cl = Math.cos(c.lam), sl = Math.sin(c.lam);
        const p = proj(R, [cph * sl, sph, cph * cl]);
        if (p[2] < 0.06 || rv <= 0 || rp < 6) { t.setAttribute("opacity", 0); return; }
        const eu = proj(R, [cph * cl, 0, -cph * sl]), ev = proj(R, [-sph * sl, cph, -sph * cl]);
        const fs = c.fs * rp;
        t.setAttribute("font-size", f2(fs));
        t.setAttribute("transform", `matrix(${f3(eu[0])},${f3(eu[1])},${f3(-ev[0])},${f3(-ev[1])},${f2(p[0] * rp)},${f2(p[1] * rp)})`);
        t.setAttribute("opacity", f3(Math.min(1, (p[2] - 0.06) / 0.18) * Math.min(1, rv) * (opts.ink ?? 0.94)));
      });
    }

    // ---- actors, pure in time (their own hit-stop clock)
    function actorAt(A, T) {
      const ta = aClock(A, T), st = actorState(A, ta, CUR ? CUR.plate : null), J = actorJoints(A, st, ta, 1), hs = (st.rideS || st.sNow || 1) * (A.spec.height || 1), f = st.face || 1;
      return { st, J, hs, f, P: (q) => [st.x + f * q[0] * hs, st.y + q[1] * hs] };
    }
    const propObj = (p) => (p ? (typeof p === "string" ? { type: p } : p) : null);
    function propAt(A, T, key) { let p = A[key] || null; for (const s of A.do || []) { if (s.t > T) break; if (s[key] !== undefined) p = s[key]; } return propObj(p); }
    // where on a body: head / temple / face / jaw / wrist / hand / chest …
    function ptOf(J, part, hand) {
      if (part === "jaw") return [J.head.c[0] + 5.5, J.head.c[1] + 6.5];
      if (part === "temple") return [J.head.c[0] + 2, J.head.c[1] - 2];
      if (part === "wrist" || part === "hand") { const h = J.hand[hand ?? 1], e = (J.elbow || [])[hand ?? 1]; return part === "wrist" && e ? [lerp(h[0], e[0], 0.18), lerp(h[1], e[1], 0.18)] : h; }
      return bodyPt(J, part);
    }
    const HEADS = new Set(["head", "temple", "face", "jaw", "neck"]);
    const k2Z = (k, S) => ((plateMeta(S.plate).focal) || FOCAL) * MPU / Math.max(0.05, k); // metres from the camera at a px/unit scale
    // px per rig unit at a floor y; a y above the plate's ground line (a wall, a roof, the sky) falls back to the top of the walk band
    const kAt = (S, y) => { const v = scaleAt(S.plate, y); if (v > 0.45) return v; const w = plateMeta(S.plate).walk; return Math.max(0.45, (w ? scaleAt(S.plate, w[1]) : 1) || 1); };
    function handOf(A, T, o) {
      if (o.hand != null) return o.hand;
      const p2 = propAt(A, T - 0.01, "prop2"), p1 = propAt(A, T - 0.01, "prop");
      if (p2 && THROWABLE.has(p2.type) && !(p1 && THROWABLE.has(p1.type))) return 0;
      return 1;
    }
    // ---- the flight: release P0 (the hand at t), landing P1 (a point / a body part at arrival), gravity bump (apex = g F² / 8 metres
    // at that depth), perspective-correct along depth (size and spacing follow 1 / distance)
    function ballPath(o, S) {
      if (o._bp) return o._bp;
      const T0 = o.t ?? 0, prev = CUR; CUR = S;
      try {
        let P0, k0, A = null, hand = 1, f0 = 1;
        if (typeof o.from === "string" && S.actors[o.from]) { A = S.actors[o.from]; hand = handOf(A, T0, o); const Z = actorAt(A, T0), BA = H.E031A && H.E031A.ballAt; let q = Z.J.hand[hand]; try { if (BA) q = BA(Z.J, hand) || q; } catch (e) { /* older rig */ } P0 = Z.P(q); k0 = Z.hs; f0 = Z.f; }
        else { P0 = Array.isArray(o.from) ? o.from : [o.x ?? 960, o.y ?? 540]; k0 = o.s0 ?? (o.floor0 != null ? kAt(S, o.floor0) : null); } // a point (often off-screen): same depth as the target unless s0 / floor0 say
        const B = o.to && !Array.isArray(o.to) && o.to.actor ? S.actors[o.to.actor] : null, part = B ? o.to.pt || "head" : null;
        const R0 = (R_UNITS[o.prop || "baseball"] ?? 2.05) * (o.size || 1);
        const end = o.end || (B ? (o.catch ? "catch" : "hit") : "bounce"), ground = end === "bounce" || end === "land";
        let P1, k1, floor = o.floor, F = o.flight, pathK = o.path || (o.style && STYLE_PATH[o.style]) || "line";
        const speed = o.speed ?? (o.style && STYLE_SPEED[o.style]) ?? SPEED[pathK] ?? 30;
        const flightFor = (Pa, ka) => {
          const k0e = k0 ?? ka, kk = 2 / (1 / k0e + 1 / ka), lat = (Math.hypot(Pa[0] - P0[0], Pa[1] - P0[1]) / kk) * MPU, dz = o.depth === false ? 0 : k2Z(ka, S) - k2Z(k0e, S), d = o.dist ?? Math.hypot(lat, dz); // metres (dist = the real throw length when the thrower is off-screen)
          return clamp(pathK === "down" ? (-speed + Math.sqrt(speed * speed + 2 * GRAV * d)) / GRAV : d / speed, 0.08, 5);
        };
        if (B) {
          let Tg = T0 + (F ?? 0.5);
          for (let it = 0; it < 3; it++) { const Z = actorAt(B, Tg - 0.004); P1 = Z.P(ptOf(Z.J, part, o.to.hand)); k1 = Z.hs; if (floor == null) floor = Z.st.y; if (o.flight != null) break; F = flightFor(P1, k1); Tg = T0 + F; }
        } else {
          P1 = Array.isArray(o.to) ? o.to.slice() : [P0[0] + f0 * 900, P0[1] + 40];
          k1 = o.s1 ?? o.s ?? kAt(S, floor ?? P1[1]);
          if (ground) P1 = [P1[0], P1[1] - R0 * k1]; // a ground point: the ball's centre sits one radius above it
          if (F == null) F = flightFor(P1, k1);
        }
        if (k0 == null) k0 = k1;
        const persp = o.depth !== false && Math.abs(k1 / k0 - 1) > 0.06;
        const Hpx = o.arc != null ? o.arc * Math.max(Math.abs(P1[0] - P0[0]) * 0.95, 160) : null, apexM = o.apex ?? (GRAV * F * F) / 8;
        return HID(o, "_bp", { T0, T1: T0 + F, F, P0, P1, k0, k1, persp, Hpx, apexM, A, B, part, hand, end, R0, floor, f0, pathK });
      } finally { CUR = prev; }
    }
    function pathAt(Q, u) {
      const w0 = (1 - u) * (Q.persp ? Q.k0 : 1), w1 = u * (Q.persp ? Q.k1 : 1), W = w0 + w1 || 1;
      const k = Q.persp ? 1 / ((1 - u) / Q.k0 + u / Q.k1) : lerp(Q.k0, Q.k1, u);
      const bump = Q.Hpx != null ? 4 * Q.Hpx * u * (1 - u) : ((4 * Q.apexM * u * (1 - u)) / MPU) * k;
      return [(w0 * Q.P0[0] + w1 * Q.P1[0]) / W, (w0 * Q.P0[1] + w1 * Q.P1[1]) / W - bump, k];
    }
    const velAt = (Q, u) => { const a = pathAt(Q, Math.max(0, u - 0.01)), b = pathAt(Q, Math.min(1.6, u + 0.01)), dt = (Math.min(1.6, u + 0.01) - Math.max(0, u - 0.01)) * Q.F; return [(b[0] - a[0]) / dt, (b[1] - a[1]) / dt]; };
    // ---- after the end: a sampled trajectory (gravity, bounces with restitution, rolling friction), warped to stop on its rest point
    function simulate(start, v, cfg) {
      const dt = 1 / 120, out = [], bounces = [];
      let [x, y] = start, [vx, vy] = v, rot = 0, rolling = false, t = 0;
      const r = cfg.r, fl = cfg.floor - r, g = cfg.g;
      for (; t < (cfg.maxT ?? 4); t += dt) {
        out.push([x, y, rot]);
        if (cfg.clipY != null && y > cfg.clipY + 3 * r) break;
        if (!rolling) { vy += g * dt; x += vx * dt; y += vy * dt; if (y >= fl && cfg.clipY == null) { y = fl; if (vy > cfg.vmin) { vy = -vy * cfg.e; vx *= 0.72; bounces.push(t); } else { vy = 0; rolling = true; } } }
        else { vx *= Math.exp(-cfg.mu * dt); x += vx * dt; if (Math.abs(vx) < 4) break; }
        rot += ((vx * dt) / Math.max(1, r)) * (180 / Math.PI);
      }
      out.push([x, y, rot]);
      if (cfg.rest && out.length > 2) { const dx = cfg.rest[0] - x, n = out.length - 1; out.forEach((p, i) => { const w = smooth(i / n); p[0] += dx * w; p[2] += ((dx * w) / Math.max(1, r)) * (180 / Math.PI); }); }
      return { s: out, dt, bounces, dur: out.length * dt };
    }
    function samp(P, tau) { const i = tau / P.dt, a = Math.floor(i); if (a >= P.s.length - 1) return P.s[P.s.length - 1]; if (a < 0) return P.s[0]; const u = i - a, p = P.s[a], q = P.s[a + 1]; return [lerp(p[0], q[0], u), lerp(p[1], q[1], u), lerp(p[2], q[2], u)]; }
    // polyline helpers (glass roll)
    function polyLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
    function polyAt(pts, d) { for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (d <= l || i === pts.length - 1) { const u = l ? clamp(d / l, 0, 1) : 1; return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; } d -= l; } return pts[pts.length - 1]; }
    // everything after the end, built once (lazy, after the strike holds exist): { kind, P (samples) | roll, T1, hideAt, knock }
    function afterPath(o, S) {
      if (o._ap) return o._ap;
      const Q = ballPath(o, S), k = Q.k1, rp = Q.R0 * k, pxm = k / MPU, g = GRAV * pxm, v = velAt(Q, 1), end = Q.end, A = { kind: end, T1: Q.T1 };
      const rest = o.rest ? (Array.isArray(o.rest) ? o.rest : (() => { const B2 = S.actors[o.rest.actor]; if (!B2) return null; const Z = actorAt(B2, Q.T1 + 1.5); return [Z.st.x + Z.f * (o.rest.dx ?? 16) * Z.hs, Z.st.y + (o.rest.dy ?? 4) * Z.hs]; })()) : null;
      if (end === "clang") {
        const floor = rest ? rest[1] : Q.floor ?? Q.P1[1] + 1.1 * pxm;
        const back = -sgn(v[0] || -Q.f0) * Math.min(Math.abs(v[0]) * 0.18, 2.6 * pxm);
        const rx = rest ? rest[0] : (o._pileX ?? Q.P1[0]);
        A.P = simulate(Q.P1, [back, -1.3 * pxm], { r: rp, floor, g, e: 0.42, vmin: 0.9 * pxm, mu: 3.2, rest: [rx, floor] });
      } else if (end === "hit") {
        // off a skull / a wrist: a short pop back toward the thrower and up, then down to the floor at the victim's feet (a little nearer
        // the camera: behind a counter that stands in front of the victim, it drops out of sight)
        const floor = rest ? rest[1] : (Q.floor ?? Q.P1[1] + 1.4 * pxm) + 0.25 * pxm;
        const bx = -sgn(v[0] || -Q.f0) * Math.min(Math.abs(v[0]) * 0.1, 1.1 * pxm) + (o.bounceDx ?? 0) * pxm;
        A.P = simulate(Q.P1, [bx, -2.4 * pxm], { r: rp, floor, g, e: 0.4, vmin: 0.9 * pxm, mu: 4.5, rest, clipY: o.clip });
        if (Q.B && (Q.part === "wrist" || Q.part === "hand") && o.disarm !== false) A.knock = true;
      } else if (end === "glass") {
        const pts = [Q.P1, ...(o.roll || [[Q.P1[0] + 120, Q.P1[1] + 60]])], L = polyLen(pts), Lm = L / pxm;
        const tr = o.rollDur ?? clamp(Math.sqrt((2 * Math.max(0.2, Lm)) / 2.4), 0.45, 2.6);
        A.roll = { pts, L, tr, hop: 0.12, gutter: o.gutter !== false, drop: o.fall };
        const endP = pts[pts.length - 1];
        if (o.fall != null) A.P = simulate([endP[0], endP[1] - rp], [(endP[0] - pts[pts.length - 2][0]) / tr * 0.8, 0], { r: rp, floor: o.fall, g, e: 0.4, vmin: 0.9 * pxm, mu: 3, rest });
        else A.P = { s: [[endP[0], endP[1] - rp, 0], [endP[0] + 0.15 * rp, endP[1] + 2.6 * rp, 40]], dt: 0.14, bounces: [], dur: 0.28 }; // drops into the gutter
        A.clipY = o.fall != null ? null : endP[1] + 0.2 * rp;
      } else if (end === "bounce" || end === "land") {
        const floor = Q.P1[1] + rp, hop = end === "land" ? 1.1 : 3.4;
        A.P = simulate(Q.P1, [v[0] * (end === "land" ? 0.35 : 0.55), -Math.min(Math.abs(v[1]) * 0.45 + 0.3 * pxm, hop * pxm)], { r: rp, floor: rest ? rest[1] : floor, g, e: 0.4, vmin: 0.8 * pxm, mu: end === "land" ? 4.5 : 2.2, rest });
      }
      return HID(o, "_ap", A);
    }

    // ---- OBJ ball
    let UID31 = 0;
    const BALLDEF = {
      make: (g, o, id) => {
        const S = o._stage, uid = String(id || "b" + ++UID31).replace(/[^a-zA-Z0-9_-]/g, "");
        if (o.front !== false && S && S.front && g.parentNode !== S.front) { try { S.front.appendChild(g); } catch (e) { /* validator */ } }
        const E = { g, uid, seed: o.seed ?? hash(`${o.t}|${o.from}|${JSON.stringify(o.to || [o.x, o.y])}`) };
        E.trail = [0, 1, 2].map(() => el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, g));
        E.fx = el("g", {}, g);
        E.flash = el("circle", { r: 1, fill: "#fff6cf", opacity: 0 }, E.fx);
        E.rays = el("path", { fill: "none", stroke: "#fff8dc", "stroke-linecap": "round", opacity: 0 }, E.fx);
        E.rings = Array.from({ length: 6 }, () => el("path", { fill: "none", stroke: o.ringColor || "#fff3c4", "stroke-linecap": "round", opacity: 0 }, E.fx));
        // after the end the ball lies / rolls / bounces on a floor: those parts sort with the actors by depth (a ball at the shutter's foot
        // is behind the dead standing in front of it) — a sortable helper entry whose z the draw sets every frame
        E.ground = el("g", {}, null); E.gz = { type: "ball_ground" };
        if (S && o.layer !== "front") { HID(E.gz, "_z", 0); S.objs.push({ o: E.gz, g: E.ground, E: {}, sortable: true }); } else E.ground = g;
        E.puff = Array.from({ length: 3 }, () => el("ellipse", { fill: "#cfc8b8", opacity: 0 }, E.ground));
        E.shadow = el("ellipse", { fill: "#000", opacity: 0 }, E.ground);
        E.knock = null;
        const pr = o.prop || "baseball";
        if (isBall(pr)) E.sph = mkSphere(g, uid, { seed: E.seed, scuff: o.scuff ?? (o.text ? 0.7 : 0.25), grass: o.grass ?? (o.text ? 0.6 : 0), layout: o.text || o.lines ? noteLayout(o) : [], color: o.color });
        else { E.pg = el("g", {}, g); if (H.PROPS[pr]) H.PROPS[pr](E.pg, { centered: true, ...(o.propArgs || {}) }); else el("circle", { r: 2, fill: "#888", stroke: INK, "stroke-width": 0.6 }, E.pg); }
        return E;
      },
      draw: (E, o, t, on, S) => {
        const hideAll = () => { E.trail.forEach((p) => p.setAttribute("opacity", 0)); if (E.sph) E.sph.g.setAttribute("opacity", 0); if (E.pg) E.pg.setAttribute("opacity", 0); E.shadow.setAttribute("opacity", 0); };
        const fxOff = () => { E.flash.setAttribute("opacity", 0); E.rays.setAttribute("opacity", 0); E.rings.forEach((p) => p.setAttribute("opacity", 0)); E.puff.forEach((p) => p.setAttribute("opacity", 0)); };
        if (!on) { hideAll(); fxOff(); if (E.knock) E.knock.setAttribute("opacity", 0); return; }
        const pr = o.prop || "baseball";
        // a ball lying still (no flight): x, y = the ground point; pile: n balls heaped round it
        if (o.t == null && !o.from) {
          const k = o.s ?? kAt(S, o.y ?? 900), rp = Math.max(o.minR ?? 3.2, (R_UNITS[pr] ?? 2.0) * (o.size || 1) * k);
          const n = o.pile || 1;
          if (n > 1 && !E.pileEls) { E.pileEls = []; for (let i = 1; i < n; i++) E.pileEls.push(mkSphere(E.g, E.uid + "p" + i, { seed: E.seed + i, scuff: 0.4 })); }
          const offs = (i) => { const r = rng(hash("pile" + (o.seed ?? 1) + ":" + i)); const row = i < 4 ? 0 : 1; return [((i % 4) - 1.5 + (row ? 0.5 : 0)) * 2.05 * rp + (r() - 0.5) * rp, -row * 1.6 * rp + (r() - 0.5) * 0.5 * rp]; };
          if (E.sph) drawSphere(E.sph, o.x, (o.y ?? 900) - rp, rp, { lam: o.spin != null ? o.spin * D2R : 0, pit: (o.pitch ?? 12) * D2R, rol: (o.roll ?? 0) * D2R }, o, null, null);
          else if (E.pg) { E.pg.setAttribute("transform", `translate(${f1(o.x)},${f1((o.y ?? 900) - rp)}) rotate(${f1(o.rot || 0)}) scale(${f3(k * (o.size || 1))})`); E.pg.setAttribute("opacity", 1); }
          (E.pileEls || []).forEach((P, i) => { const d = offs(i + 1); drawSphere(P, o.x + d[0], (o.y ?? 900) - rp + d[1], rp, { lam: i * 1.7, pit: 0.3, rol: i * 0.9 }, { alpha: 1 }, null, null); });
          E.shadow.setAttribute("cx", f1(o.x)); E.shadow.setAttribute("cy", f1(o.y ?? 900)); E.shadow.setAttribute("rx", f1(rp * (n > 1 ? 4.5 : 1.1))); E.shadow.setAttribute("ry", f1(rp * 0.3)); E.shadow.setAttribute("opacity", 0.22);
          E.trail.forEach((p) => p.setAttribute("opacity", 0)); fxOff();
          return;
        }
        const Q = ballPath(o, S), tau = t - Q.T0;
        if (tau < 0) { hideAll(); fxOff(); if (E.knock) E.knock.setAttribute("opacity", 0); return; }
        const Aft = afterPath(o, S);
        let x, y, k, rot = 0, stretch = null, vis = true, clipY = null;
        const lam0 = (o.spin0 ?? (E.seed % 360)) * D2R, spinRate = (o.spinRate ?? (Q.pathK === "lob" ? 280 : 900)) * D2R;
        if (tau < Q.F || Q.end === "none") {
          const u = tau / Q.F; if (Q.end === "none" && u > 3) { hideAll(); fxOff(); return; }
          [x, y, k] = pathAt(Q, u);
          const v = velAt(Q, Math.min(u, 1.5)), sp = Math.hypot(v[0], v[1]), rp0 = Q.R0 * k;
          rot = (tau * spinRate) / D2R * -sgn(v[0] || 1);
          stretch = [Math.atan2(v[1], v[0]) / D2R, 1 + Math.min(1.1, (sp / 30) / Math.max(2, rp0 * 3.2))];
          if (o.nose) E.noseAng = stretch[0]; // H2-E034 2026-11-14 (owner): `nose: true` = a blade flies point first, straight, no spin
          // the trail: three overlapping strokes, thinner and fainter toward the tail (≈ the last 0.09 s of flight)
          const back = (s) => pathAt(Q, Math.max(0, u - s / Q.F));
          const segs = [[0.09, 0.06, 0.5, 0.12], [0.06, 0.03, 0.95, 0.2], [0.03, 0.004, 1.5, 0.3]];
          E.trail.forEach((p, i) => { const [s0, s1, w, a] = segs[i]; if (u <= 0.002 || sp < 60) { p.setAttribute("opacity", 0); return; } const a0 = back(s0), a1 = back((s0 + s1) / 2), a2 = back(s1); p.setAttribute("d", `M${f1(a0[0])},${f1(a0[1])} Q${f1(a1[0])},${f1(a1[1])} ${f1(a2[0])},${f1(a2[1])}`); p.setAttribute("stroke-width", f2(Math.max(0.8, w * rp0 * 1.2))); p.setAttribute("opacity", f3(a * Math.min(1, u * Q.F / 0.05))); });
          E.shadow.setAttribute("opacity", 0);
        } else {
          E.trail.forEach((p) => p.setAttribute("opacity", 0));
          const s2 = t - Q.T1; k = Q.k1;
          if (Q.end === "catch") vis = false;
          else if (Aft.roll) {
            const R = Aft.roll, rp0 = Q.R0 * k;
            if (s2 < R.tr) { const u = s2 / R.tr, d = R.L * u * u, p = polyAt(R.pts, d), hop = s2 < 0.18 ? Math.sin((s2 / 0.18) * Math.PI) * R.hop / MPU * k * 0.5 : 0; x = p[0]; y = p[1] - rp0 - hop; rot = (d / Math.max(1, rp0)) * (180 / Math.PI); }
            else { const p = samp(Aft.P, s2 - R.tr); x = p[0]; y = p[1]; rot = (R.L / Math.max(1, rp0)) * (180 / Math.PI) + p[2]; if (s2 - R.tr > Aft.P.dur + 0.05 && Aft.clipY != null) vis = false; }
            clipY = Aft.clipY;
          } else if (Aft.P) { const p = samp(Aft.P, s2); x = p[0]; y = p[1]; rot = p[2]; clipY = o.clip ?? null; }
          else { x = Q.P1[0]; y = Q.P1[1]; }
          // a soft shadow under a ball on the floor
          const fl = Aft.P && !Aft.roll ? Aft.P.s[Aft.P.s.length - 1][1] + Q.R0 * k : null;
          if (vis && fl != null && clipY == null) { const hgt = Math.max(0, fl - (y + Q.R0 * k)); E.shadow.setAttribute("cx", f1(x)); E.shadow.setAttribute("cy", f1(fl)); E.shadow.setAttribute("rx", f1(Q.R0 * k * 1.1)); E.shadow.setAttribute("ry", f1(Q.R0 * k * 0.32)); E.shadow.setAttribute("opacity", f3(0.25 * Math.max(0, 1 - hgt / (Q.R0 * k * 12)))); }
          else E.shadow.setAttribute("opacity", 0);
        }
        // which layer: in flight (and on a roof's glass) over everything; after the end on the floor, sorted by its depth
        const onFloor = tau >= Q.F && E.ground !== E.g && !Aft.roll && Q.end !== "none" && Q.end !== "catch";
        const body = E.sph ? E.sph.g : E.pg, wantP = onFloor ? E.ground : E.g;
        if (body && body.parentNode !== wantP) wantP.appendChild(body);
        if (E.ground !== E.g) { const zf = Aft.P ? Aft.P.s[Aft.P.s.length - 1][1] + Q.R0 * Q.k1 : Q.P1[1]; E.gz._z = (o.z ?? zf) + (Q.end === "hit" ? 2 : 0.5); }
        if (E.knock) E.gz._z = Math.max(E.gz._z, (Q.floor ?? 0) + 2);
        // draw the ball / the prop
        const rp = Q.R0 * k;
        let alpha = vis ? 1 : 0;
        if (vis && clipY != null && y - rp > clipY) alpha = 0; // sunk behind the gutter lip / the counter
        else if (vis && clipY != null && y + rp > clipY) alpha = clamp((clipY - (y - rp)) / (2 * rp), 0, 1) > 0.5 ? 1 : 0.6;
        if (E.sph) drawSphere(E.sph, x, y, Math.max(rp, o.minR ?? 3.2), { lam: lam0, pit: 0.25, rol: rot * D2R }, { ...o, alpha }, stretch, null);
        else if (E.pg) { const ks = k * (o.size || 1) * Math.max(1, (o.minR ?? 3.2) / Math.max(0.1, rp)); const ang = o.nose && E.noseAng != null && tau < Q.F ? E.noseAng - 90 + (o.noseOff || 0) : rot * 0.8 + (o.rot || 0); E.pg.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(ang)}) scale(${f3(ks)})`); E.pg.setAttribute("opacity", alpha); } // nose: the prop's blade axis (+y) along the flight
        // the end effects
        fxOff();
        const s2 = t - Q.T1, P1 = Q.P1, kf = Q.k1;
        if (s2 >= 0 && s2 < 1.2) {
          if (Q.end === "clang" || Q.end === "hit" || Q.end === "glass" || Q.end === "catch") {
            const big = Q.end === "clang" ? 1 : Q.end === "hit" ? 0.65 : 0.4, fl = Q.end === "clang" ? 0.17 : 0.1, rq = Math.max(rp, (Q.end === "clang" ? 4.2 : 3.2) * (o.fxScale || 1));
            if (s2 < fl) { const u = s2 / fl; E.flash.setAttribute("cx", f1(P1[0])); E.flash.setAttribute("cy", f1(P1[1])); E.flash.setAttribute("r", f1(rq * (2 + 5 * big) * (0.6 + 0.6 * u))); E.flash.setAttribute("opacity", f3((Q.end === "glass" ? 0.35 : 0.85) * (1 - u))); E.flash.setAttribute("fill", Q.end === "clang" ? "#fff2b8" : "#ffffff"); }
            if (s2 < fl * 1.4) { const u = s2 / (fl * 1.4), n = Q.end === "clang" ? 8 : Q.end === "glass" ? 5 : 6; let d = ""; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI + 0.3, r0 = rq * (1.4 + 2.5 * u) * (0.8 + big), r1 = r0 + rq * (2.2 + 3 * big) * (1 - u * 0.5); d += `M${f1(P1[0] + Math.cos(a) * r0)},${f1(P1[1] + Math.sin(a) * r0)} L${f1(P1[0] + Math.cos(a) * r1)},${f1(P1[1] + Math.sin(a) * r1)} `; } E.rays.setAttribute("d", d); E.rays.setAttribute("stroke-width", f2(Math.max(1.4, rq * 0.45 * (1 - u)))); E.rays.setAttribute("opacity", f3(1 - u)); E.rays.setAttribute("stroke", Q.end === "clang" ? "#fff3b0" : "#ffffff"); }
          }
          if (Q.end === "clang" && s2 < 1.1) { // sound rings (left + right arcs), three waves
            const sc = Math.max(0.95, kf / 2.2) * (o.ringScale || 1);
            for (let w = 0; w < 3; w++) { const age = (s2 - w * 0.13) / 0.8; [-1, 1].forEach((sd, j) => { const p = E.rings[w * 2 + j]; if (age < 0 || age > 1) { p.setAttribute("opacity", 0); return; } const r = (10 + 52 * age) * sc, a0 = -38 * D2R, a1 = 38 * D2R; p.setAttribute("d", `M${f1(P1[0] + sd * r * Math.cos(a0))},${f1(P1[1] + r * Math.sin(a0))} A${f1(r)},${f1(r)} 0 0 ${sd > 0 ? 1 : 0} ${f1(P1[0] + sd * r * Math.cos(a1))},${f1(P1[1] + r * Math.sin(a1))}`); p.setAttribute("stroke-width", f2(Math.max(2.6, 4 * sc * (1 - age * 0.5)))); p.setAttribute("opacity", f3(0.95 * (1 - age))); }); }
          }
          if (Q.end === "glass" && s2 < 0.35) { const u = s2 / 0.35, p = E.rings[0]; p.setAttribute("d", `M${f1(P1[0] - rp * (2 + 5 * u))},${f1(P1[1] + rp)} A${f1(rp * (2 + 5 * u))},${f1(rp * (0.8 + 1.6 * u))} 0 0 0 ${f1(P1[0] + rp * (2 + 5 * u))},${f1(P1[1] + rp)}`); p.setAttribute("stroke-width", f2(Math.max(1, rp * 0.3))); p.setAttribute("opacity", f3(0.7 * (1 - u))); p.setAttribute("stroke", "#e9f6ff"); }
        }
        // a little dust where it first hits the floor
        const bt = Aft.P && Aft.P.bounces && Aft.P.bounces.length ? Aft.P.bounces[0] : null;
        if (bt != null && !Aft.roll && o.dust !== false) { const tb = s2 - bt; if (tb >= 0 && tb < 0.45) { const p = samp(Aft.P, bt), fl = p[1] + rp; E.puff.forEach((e, i) => { const sd = i - 1, u = tb / 0.45; e.setAttribute("cx", f1(p[0] + sd * rp * (1.2 + 2.6 * u))); e.setAttribute("cy", f1(fl - rp * (0.3 + 0.5 * u))); e.setAttribute("rx", f1(rp * (0.6 + 1.1 * u))); e.setAttribute("ry", f1(rp * (0.35 + 0.5 * u))); e.setAttribute("opacity", f3(0.5 * (1 - u))); }); } }
        // the gun knocked out of the hand: it spins up and away, lands, skids along the floor and stops
        if (Aft.knock) {
          if (!E.knock) { E.knock = el("g", { opacity: 0 }, E.ground); const kp = o._knockProp || "pistol"; if (H.PROPS[kp]) H.PROPS[kp](E.knock, {}); }
          if (s2 < 0) E.knock.setAttribute("opacity", 0);
          else {
            const dir = o._knockDir || 1, pxm = kf / MPU, flY = (Q.floor ?? P1[1] + 1.2 * pxm), up = Math.max(0, flY - P1[1]);
            const tf = Math.max(0.28, Math.sqrt(Math.max(0, (2 * up) / (GRAV * pxm))) * 1.1), sk = o.skid ?? 2.4; // flight to the floor, then the skid (metres)
            let gx, gy, gr;
            if (s2 < tf) { const u = s2 / tf; gx = P1[0] + dir * 0.9 * pxm * u; gy = lerp(P1[1], flY - 2 * kf, u * u) - Math.sin(u * Math.PI) * 0.22 * pxm; gr = dir * 540 * u; }
            else { const s3 = s2 - tf, ts = 0.9, u = Math.min(1, s3 / ts), e = 1 - (1 - u) * (1 - u); gx = P1[0] + dir * (0.9 + sk * e) * pxm; gy = flY - 2 * kf; gr = dir * (540 + 200 * e); }
            E.knock.setAttribute("transform", `translate(${f1(gx)},${f1(gy)}) rotate(${f1(gr)}) scale(${f3(kf)})`); E.knock.setAttribute("opacity", 1);
          }
        }
      },
    };
    OBJ.ball = BALLDEF;
    OBJ.ball_ground = { make: () => ({}), draw: () => {} }; // the floor half of a ball (drawn by its ball)
    OBJ.baseball = BALLDEF;

    // ---- OBJ note_ball: the close / insert of a note ball
    // { x, y, r (px, 230), text | lines, spin?: deg | [[t, deg]…] (0 = the words face you), pitch? (14), roll? (−6) | keys, wobble?
    //   (true), scuff? (0.7), grass? (0.6), write?: { at, dur, marker?: true, arm?: true } (the words appear letter by letter under a
    //   black marker), held?: true | "left" | "right" (a bold stick arm holds it from below), light?: true | { x, y, r, color } (a torch
    //   pool behind), bg?: true | color (a dark backdrop over the whole frame: the insert look), at?, until?, front? }
    OBJ.note_ball = {
      make: (g, o, id) => {
        const S = o._stage, uid = String(id || "n" + ++UID31).replace(/[^a-zA-Z0-9_-]/g, "");
        if (o.front !== false && S && S.front && g.parentNode !== S.front) { try { S.front.appendChild(g); } catch (e) { /* validator */ } }
        const E = { g, uid }; g.setAttribute("data-layout-allow-overlap", ""); // the marker words wrap round the sphere in passes that overlap on purpose (hyperframes check: content_overlap)
        const defs = el("defs", {}, g), gid = "b31n" + uid;
        if (o.bg) E.bg = el("rect", { x: -400, y: -300, width: 2720, height: 1680, fill: o.bg === true ? "#0c0e11" : o.bg }, g);
        if (o.light) { const gr = el("radialGradient", { id: gid + "l" }, defs); const c = (o.light && o.light.color) || "#ffd98a"; el("stop", { offset: 0, "stop-color": c, "stop-opacity": 0.55 }, gr); el("stop", { offset: 0.55, "stop-color": c, "stop-opacity": 0.16 }, gr); el("stop", { offset: 1, "stop-color": c, "stop-opacity": 0 }, gr); E.light = el("circle", { r: 1, fill: `url(#${gid}l)` }, g); }
        E.sph = mkSphere(g, uid, { seed: o.seed ?? 7, scuff: o.scuff ?? 0.7, grass: o.grass ?? 0.6, layout: noteLayout(o) });
        E.arm = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, g); // over the ball: the fingers
        E.pen = el("g", { opacity: 0 }, g);
        E.penArm = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, E.pen);
        E.penBody = el("path", { fill: "#1d1e22", stroke: INK, "stroke-linejoin": "round" }, E.pen);
        E.penTip = el("path", { fill: "#3b3d42", stroke: INK, "stroke-linejoin": "round" }, E.pen);
        E.penBand = el("path", { fill: "none", stroke: "#5a5e66", "stroke-linecap": "round" }, E.pen);
        return E;
      },
      draw: (E, o, t, on) => {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const r = o.r ?? 230, a0 = o.at ?? 0, appear = a0 > 0 || o.fadeIn ? smooth(clamp((t - a0) / (o.fadeIn || 0.25), 0, 1)) : 1;
        const wob = o.wobble === false ? 0 : 1, cx = (o.x ?? 960) + wob * 3 * Math.sin(t * 1.3), cy = (o.y ?? 540) + wob * 2.5 * Math.sin(t * 1.7 + 1);
        const spin = (Array.isArray(o.spin) ? keyAt(o.spin, t, 0) : o.spin ?? 0) + wob * 2.5 * Math.sin(t * 0.9);
        const pit = Array.isArray(o.pitch) ? keyAt(o.pitch, t, 14) : o.pitch ?? 14, rol = (Array.isArray(o.roll) ? keyAt(o.roll, t, -6) : o.roll ?? -6) + wob * 1.5 * Math.sin(t * 1.1);
        if (E.bg) E.bg.setAttribute("opacity", f3(appear));
        if (E.light) { const L = o.light === true ? {} : o.light; E.light.setAttribute("cx", f1(L.x ?? cx - r * 0.2)); E.light.setAttribute("cy", f1(L.y ?? cy - r * 0.25)); E.light.setAttribute("r", f1(L.r ?? r * 2.6)); E.light.setAttribute("opacity", f3(appear * (0.92 + 0.08 * Math.sin(t * 7.3)))); }
        const W = o.write, N = E.sph.lay.length;
        const reveal = W ? (i) => { const ti = (W.at ?? 0) + ((W.dur ?? 3) * i) / Math.max(1, N); return clamp((t - ti) / 0.07, 0, 1); } : null;
        drawSphere(E.sph, cx, cy + (1 - appear) * 30, r, { lam: spin * D2R, pit: pit * D2R, rol: rol * D2R }, { alpha: appear, ink: 0.95 }, null, reveal);
        // the holding arm: a bold stick arm from the frame edge to the ball's underside
        if (o.held) {
          // a bold stick arm from the frame's lower edge, the hand a thick ink line cupped round the ball's lower rim (no drawn palm)
          const side = o.held === "left" ? -1 : 1, w = Math.max(10, r * 0.15), R1 = r * 1.04;
          const aw = (side > 0 ? 50 : 130) * D2R, ae = (side > 0 ? 138 : 42) * D2R, wr = [cx + Math.cos(aw) * R1, cy + Math.sin(aw) * R1], en = [cx + Math.cos(ae) * R1, cy + Math.sin(ae) * R1];
          const sx = cx + side * r * 1.15, sy = 1190;
          const d = `M${f1(sx)},${f1(sy)} Q${f1(wr[0] + side * r * 0.2)},${f1(wr[1] + r * 0.45)} ${f1(wr[0])},${f1(wr[1])} A${f1(R1)},${f1(R1)} 0 0 ${side > 0 ? 1 : 0} ${f1(en[0])},${f1(en[1])}`;
          E.arm.setAttribute("d", d); E.arm.setAttribute("stroke-width", f1(w)); E.arm.setAttribute("opacity", f3(appear));
        }
        else E.arm.setAttribute("opacity", 0);
        // the marker: its felt tip on the letter being written, tilted, the body running up and out to the right
        if (W && W.marker !== false && t >= (W.at ?? 0) - 0.4 && t <= (W.at ?? 0) + (W.dur ?? 3) + 0.6) {
          const dur = W.dur ?? 3, u = clamp((t - (W.at ?? 0)) / dur, 0, 0.9999), i = Math.min(N - 1, Math.floor(u * N)), fr = u * N - i;
          const c = E.sph.lay[i] || { lam: 0, phi: 0, fs: 0.2 }, R = orient({ lam: spin * D2R, pit: pit * D2R, rol: rol * D2R });
          const scr = fr * 0.6 - 0.3, cph = Math.cos(c.phi), lamc = c.lam + scr * c.fs * 0.6, pp = proj(R, [cph * Math.sin(lamc), Math.sin(c.phi) + Math.sin(fr * 12) * c.fs * 0.18, cph * Math.cos(lamc)]);
          const tip = [cx + pp[0] * r, cy + pp[1] * r], ang = -58 * D2R, L = r * 0.95, wdt = r * 0.11, ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
          const lift = t < (W.at ?? 0) || t > (W.at ?? 0) + dur ? 0.35 * r * Math.min(1, Math.abs(t - clamp(t, W.at ?? 0, (W.at ?? 0) + dur)) / 0.3) : (Math.sin(fr * Math.PI) < 0.15 ? 0.02 * r : 0);
          const b = [tip[0] + ux * (wdt * 0.9 + lift * 0.3), tip[1] + uy * (wdt * 0.9 + lift)], e2 = [b[0] + ux * L, b[1] + uy * L];
          E.penTip.setAttribute("d", `M${f1(tip[0] + ux * lift * 0.3)},${f1(tip[1] + uy * lift)} L${f1(b[0] + nx * wdt * 0.32)},${f1(b[1] + ny * wdt * 0.32)} L${f1(b[0] - nx * wdt * 0.32)},${f1(b[1] - ny * wdt * 0.32)} Z`);
          E.penBody.setAttribute("d", `M${f1(b[0] + nx * wdt / 2)},${f1(b[1] + ny * wdt / 2)} L${f1(e2[0] + nx * wdt / 2)},${f1(e2[1] + ny * wdt / 2)} Q${f1(e2[0] + ux * wdt * 0.5)},${f1(e2[1] + uy * wdt * 0.5)} ${f1(e2[0] - nx * wdt / 2)},${f1(e2[1] - ny * wdt / 2)} L${f1(b[0] - nx * wdt / 2)},${f1(b[1] - ny * wdt / 2)} Z`);
          E.penBody.setAttribute("stroke-width", f2(Math.max(1.5, r * 0.012))); E.penTip.setAttribute("stroke-width", f2(Math.max(1.2, r * 0.01)));
          const m = [b[0] + ux * L * 0.18, b[1] + uy * L * 0.18]; E.penBand.setAttribute("d", `M${f1(m[0] + nx * wdt * 0.45)},${f1(m[1] + ny * wdt * 0.45)} L${f1(m[0] - nx * wdt * 0.45)},${f1(m[1] - ny * wdt * 0.45)}`); E.penBand.setAttribute("stroke-width", f2(wdt * 0.22));
          if (W.arm !== false) { const hp = [b[0] + ux * L * 0.32, b[1] + uy * L * 0.32]; E.penArm.setAttribute("d", `M${f1(hp[0])},${f1(hp[1])} Q${f1(hp[0] + r * 0.75)},${f1(hp[1] + r * 0.2)} ${f1(hp[0] + r * 1.0)},${f1(Math.max(1190, hp[1] + r * 2))}`); E.penArm.setAttribute("stroke-width", f1(Math.max(10, r * 0.16))); } else E.penArm.setAttribute("d", "");
          E.pen.setAttribute("opacity", 1);
        } else E.pen.setAttribute("opacity", 0);
      },
    };

    // ---- mount: throw steps → poses + the ball; balls → hits / catches / clang hooks / piles
    // agent A's throw poses (rig.js "H2-E031 pass A"): wind-up keys before the release, the release at t, the follow-through after
    const STY = {
      over: { wind: [["throw_wind", -0.45, 0.28]], rel: "throw_release", recover: 0.55 },
      crowhop: { wind: [["throw_crowhop_skip", -0.55, 0.2], ["throw_crowhop_wind", -0.25, 0.16]], rel: "throw_crowhop", follow: ["throw_crowhop_follow", 0.18, 0.14], recover: 0.7, hop: 22 },
      hip: { wind: [["throw_hip_wind", -0.12, 0.08]], rel: "throw_hip", follow: ["throw_hip_follow", 0.12, 0.1], recover: 0.45 },
      turnless: { wind: [["throw_turnless_wind", -0.15, 0.1]], rel: "throw_turnless", follow: ["throw_turnless_follow", 0.14, 0.1], recover: 0.5 },
      down: { wind: [["throw_down_wind", -0.25, 0.16]], rel: "throw_down", follow: ["throw_down_follow", 0.16, 0.12], recover: 0.6 },
      lob: { wind: [["throw_lob_wind", -0.35, 0.22]], rel: "throw_lob", follow: ["throw_lob_follow", 0.2, 0.16], recover: 0.65 },
    };
    // ---- H2-E034 upright throw (2026-11-13) — guide/baseballs.md "Upright throw". Style "upright": standing straight, feet planted,
    // only the throwing arm moves (slow wind-up beside the head, short straight release). Opt-in: a new style name only.
    STY.upright = { wind: [["throw_upright_wind", -0.5, 0.35]], rel: "throw_upright", follow: ["throw_upright_follow", 0.1, 0.12], recover: 0.9 };
    STYLE_PATH.upright = "line"; STYLE_SPEED.upright = 24;
    // ---- H2-E034 upright throw END
    const poseOk = (p) => typeof p === "string" && !!POSE[p];
    function addBall(S, o) { const g = el("g", {}, S.front); o._stage = S; const ob = { o, g, E: OBJ[o.type].make(g, o, `${S.shot.id}b31_${S.objs.length}`), sortable: false }; S.objs.push(ob); return ob; }
    function b31Mount(S) {
      const prevCur = CUR; CUR = S;
      try {
        // 1) throw steps on the throwers
        for (const A of S.list) {
          if (!(A.do || []).some((s) => s.throw)) continue;
          const extra = [];
          for (const s of A.do) {
            if (!s.throw) continue;
            const K = s.throw === true ? {} : s.throw, T = s.t, styN = K.style || "over", sty = STY[styN] || STY.over;
            const winds = sty.wind.filter((w) => poseOk(w[0])), lead = K.wind ?? (winds.length ? -winds[0][1] : 0.2), sc = K.wind != null && winds.length ? K.wind / -winds[0][1] : 1;
            const relP = K.pose || (poseOk(sty.rel) ? sty.rel : "throw_release"), fol = sty.follow && poseOk(sty.follow[0]) ? sty.follow : null;
            const before = poseBefore(A, T - lead - 0.02), Z0 = actorAt(A, T - lead - 0.02);
            // face the target first (not a turnless throw)
            let tx = null;
            if (Array.isArray(K.to)) tx = K.to[0]; else if (K.to && S.actors[K.to.actor]) tx = actorAt(S.actors[K.to.actor], T).st.x;
            if (tx != null && styN !== "turnless" && K.turn !== false && Math.abs(tx - Z0.st.x) > 40 * Z0.hs && sgn(tx - Z0.st.x) !== Z0.f) extra.push({ t: Math.max(0, T - lead - 0.12), face: sgn(tx - Z0.st.x) });
            if (K.windPose) extra.push({ t: T - lead, pose: K.windPose, blend: Math.min(0.28, lead * 0.6) });
            else if (winds.length) for (const [p, dt, bl] of winds) extra.push({ t: T + dt * sc, pose: p, blend: bl * Math.min(1, sc) });
            else if (styN !== "hip" && styN !== "turnless") extra.push({ t: T - lead, pose: "throw_wind", blend: Math.min(0.28, lead * 0.6) });
            extra.push({ t: T - 0.06, pose: relP, blend: 0.06 });
            if (fol && K.follow !== false) extra.push({ t: T + fol[1], pose: fol[0], blend: fol[2] });
            if (K.recover !== false) extra.push({ t: T + (K.after ?? sty.recover ?? 0.55), pose: K.recover || before, blend: 0.4 });
            // the crow hop: one skip forward during the wind-up (a slide — agent A's skip pose is the airborne look; a go would swap in
            // the jump poses)
            const hop = K.hop ?? sty.hop ?? 0;
            if (hop) { const f = tx != null && styN !== "turnless" ? sgn(tx - Z0.st.x) : Z0.f; extra.push({ t: T - lead, slide: { d: hop, dur: Math.min(0.34, lead * 0.6), dir: f } }); }
            // the hand lets go at the release
            const hand = K.hand ?? null, key = hand === 0 ? "prop2" : hand === 1 ? "prop" : null;
            const p1 = propAt(A, T - 0.01, "prop"), p2 = propAt(A, T - 0.01, "prop2"), want = K.prop || null;
            const holds = (p) => p && (THROWABLE.has(p.type) || (want && p.type === want));
            const k2 = key || (holds(p1) ? "prop" : holds(p2) ? "prop2" : null);
            const thrown = k2 ? (k2 === "prop" ? p1 : p2) : null;
            if (k2) extra.push({ t: T, [k2]: null });
            const o = { ...K, type: "ball", from: A.key, t: T, hand: k2 === "prop2" ? 0 : k2 === "prop" ? 1 : K.hand, prop: want || (thrown ? thrown.type : "baseball"), style: styN };
            if (thrown && thrown.text && o.text == null) o.text = thrown.text;
            if (thrown && THROW_ARGS.has(o.prop) && o.prop === thrown.type && !o.propArgs) o.propArgs = { ...thrown }; // H2-E034 A: a kunai / an 8-point star keeps its look in flight
            delete o.wind; delete o.windPose; delete o.pose; delete o.recover; delete o.after; delete o.hop; delete o.hopArc; delete o.turn; delete o.follow;
            (S._b31 ||= []).push(o);
          }
          if (extra.length) A.do = [...A.do, ...extra].sort((a, b) => a.t - b.t);
        }
        for (const o of S._b31 || []) addBall(S, o);
        S._b31 = null;
        const balls = S.objs.filter((ob) => (ob.o.type === "ball" || ob.o.type === "baseball") && ob.o.t != null).map((ob) => ob.o);
        if (!balls.length) return;
        // 2) piles: clang balls on the same spot come to rest side by side at its foot
        const groups = {};
        for (const o of balls) if ((o.end === "clang" || o.pile) && Array.isArray(o.to) && !o.rest) { const key = o.pile && typeof o.pile === "string" ? o.pile : `${Math.round(o.to[0] / 60)}:${Math.round(o.to[1] / 60)}`; (groups[key] ||= []).push(o); }
        for (const L of Object.values(groups)) { L.sort((a, b) => a.t - b.t); L.forEach((o, i) => { const k = o.s1 ?? o.s ?? kAt(S, o.floor ?? o.to[1]), rp = (R_UNITS[o.prop || "baseball"] ?? 2.05) * k, seq = [0, 1, -1, 2, -2, 1.5, -1.5, 3, -3, 0.5]; HID(o, "_pileX", o.to[0] + seq[i % seq.length] * 2.3 * rp + Math.floor(i / seq.length) * rp); }); }
        // 3) each ball: fix its flight, then what it does to its target
        for (const o of balls) {
          HID(o, "_bp", null); HID(o, "_ap", null);
          const Q = ballPath(o, S); o.flight = Q.F;
          const T1 = Q.T1, v = velAt(Q, 1), dir = Math.abs(v[0]) > 30 ? sgn(v[0]) : Q.B && Q.A ? sgn(actorAt(Q.B, T1).st.x - actorAt(Q.A, Q.T0).st.x) : 1;
          if (Q.B && Q.end === "hit" && o.hit !== false) {
            const B = Q.B, zb = B.spec.kind === "zombie", part = Q.part;
            let h;
            if (HEADS.has(part)) h = zb || o.kill ? { kind: "bullet", pt: "head", weight: "kill", down: o.down ?? "back", fx: false } : { kind: "melee", pt: "head", weight: "heavy", down: o.down ?? false, pose: poseOk("hit_head") ? "hit_head" : undefined, push: part === "jaw" ? 12 : 8 };
            else if (part === "wrist" || part === "hand") h = { kind: "melee", pt: "chest", weight: "light", down: false, stop: false };
            else h = zb ? { kind: "bullet", pt: part, weight: "light", down: false, stop: false, fx: false } : { kind: "melee", pt: part, weight: "heavy", down: false, push: 8 };
            (B.do ||= []).push({ t: T1, hit: { ...h, dir, ...(o.hit || {}) } });
            if ((part === "wrist" || part === "hand") && o.disarm !== false) {
              const p1 = propAt(B, T1, "prop"), p2 = propAt(B, T1, "prop2"), gunK = o.to.hand === 0 ? "prop2" : p1 ? "prop" : p2 ? "prop2" : null, gp = gunK === "prop" ? p1 : gunK === "prop2" ? p2 : null;
              if (gp) { B.do.push({ t: T1, [gunK]: null }); HID(o, "_knockProp", gp.type); HID(o, "_knockDir", dir); }
              const aft = o.after || ["hold_wrist", "hold_chest"].find(poseOk); // he clutches the struck wrist
              if (!zb && o.after !== false && poseOk(aft)) B.do.push({ t: T1 + 0.28, pose: aft, blend: 0.22 });
            }
            B.do.sort((a, b) => a.t - b.t);
          }
          if (Q.B && Q.end === "catch") { (Q.B.do ||= []).push({ t: T1, [o.to.hand === 0 ? "prop2" : "prop"]: { type: o.prop || "baseball", ...(o.text ? { text: o.text } : {}) } }); Q.B.do.sort((a, b) => a.t - b.t); }
          if (Q.end === "clang" && o.turn !== false) {
            // every dead head in range turns to the sound (crowds: look + a jerk; zombie actors: face it and look)
            const P1 = Q.P1, rng2 = o.range ?? 1e9;
            S.crowds.forEach((c) => { const C = c.C; if (C.kind && C.kind !== "zombie") return; const ar = C.area || [0, 0, 1920, 1080], mx = (ar[0] + ar[2]) / 2, my = (ar[1] + ar[3]) / 2; if (Math.hypot(mx - P1[0], my - P1[1]) > rng2) return; C.look = [...(C.look || []), { at: T1 + 0.06, to: [P1[0], P1[1]], dur: 0.3, spread: 0.45 }].sort((a, b) => (a.at || 0) - (b.at || 0)); C.jerk = [...(C.jerk || []), T1 + 0.02]; });
            for (const B of S.list) {
              if (B.spec.kind !== "zombie" || B === Q.A) continue;
              const Zb = actorAt(B, T1); if (Math.hypot(Zb.st.x - P1[0], Zb.st.y - P1[1]) > rng2 || Zb.st.down) continue;
              if ((B.do || []).some((q) => (q.go || q.face != null) && q.t > T1 - 0.2 && q.t < T1 + 0.6)) continue;
              const f = sgn(P1[0] - Zb.st.x), hy = Zb.st.y - 88 * Zb.hs, a = Math.atan2(hy - P1[1], Math.abs(P1[0] - Zb.st.x) + 1) / D2R;
              (B.do ||= []).push({ t: T1 + 0.1 + (hash(B.key) % 20) / 100, face: f, look: [1.4, clamp(-a / 30, -2.3, 1.5)] }); B.do.sort((a2, b) => a2.t - b.t);
            }
            if (o.shake) for (const ob of S.objs) if (ob.o.id === o.shake) ob.o.shake = [...(ob.o.shake || []), [T1, 0.3, o.shakeAmp ?? 1]];
          }
        }
        for (const o of balls) { HID(o, "_bp", null); HID(o, "_ap", null); } // recomputed at draw time with the strike holds in place (flight stays fixed)
      } finally { CUR = prevCur; }
    }
    HOOKS.onMount("e031_baseballs", { post: b31Mount });
    H2_E031B = { mount: b31Mount, ballPath, pathAt, noteLayout, noteLines };
  }
  // ---- H2-E031 engine pass B END