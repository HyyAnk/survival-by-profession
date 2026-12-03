  // ================================================================ H2-E041 ENGINE PASS A · 3. THE CABIN KIT (2026-12-01, no motion level)
  // Guide: pipeline/h2/guide/aircraft.md "H2-E041 items — the cabin (engine pass A)". Opt-in: only these new object types / steps draw or
  // write anything; a shot that names none of them draws exactly as before. Side-on cut-aways, NOSE LEFT (forward = −x).
  //  OBJECTS
  //   cabin_lights { plate (the twin: dim / dark), at, rows?: [[x0, x1], …] | n? (8) + span? ([0, 1920]), band? ([y0, y1]: one deck only),
  //     every? (0.35 s a row), dir? (1 = nose → tail; −1), fade? (0.12), flicker? (true), out? (t: back on, last out first on) }
  //     — the cabin lights switched off ROW BY ROW: the twin plate comes in band by band with hard row edges (a short flicker first).
  //   blinds { windows? ([[x0, y0, x1, y1], …]; default plates_meta `windows`), at, every? (0.12), dir? (1), close? (1 = all the way),
  //     up? (t: raised again), color? ("#e8e2d2") } — the window blinds pulled down along a row, one after another.
  //   interphone { x, y (the wall cradle), by? (the actor who takes it), color? ("#dcd8cf"), coil? (14), chime?: [t…] } — the crew
  //     handset in its wall cradle; while `by` holds prop `handset` (write `prop` + pose `handset_talk`) a curled cord runs to the hand.
  //   defib { x, y (floor point of the case), body? (the actor on the floor), chest? ([x, y]), open? (t), pads? (t), shock?: [t…],
  //     side? (1: the lid falls toward +x), color? ("#f0c21c"), s? } — the AED open on the floor: lid, screen with a pulse trace, two
  //     cables to two pads on the chest; each shock = a flash on the chest + the body jolts (written on `body`).
  //   ext_bracket { x, y (the bottom of the bottle on the wall), by?, rip? (t: torn off — `by` gets prop fire_extinguisher), after?
  //     ("ext_guard"), color? ("#c8302a"), s? } — the extinguisher in its wall bracket, ripped off and the strap left hanging.
  //   floor_hatch { x, y (the deck line), w? (0.62 m), open?: [[t, 0..1]], hinge? (−1 = the lid hinges at its left edge), depth? (px of
  //     the dark shaft, 0.45 m), panel? (t: a steel panel laid over), bolts?: [t…] (bolt heads driven in), straps? (t: two cargo straps),
  //     s? } — the square floor hatch in a side-on deck. STEP { t, drop_through: { hatch, to: [x, y] (landing), dur? (0.42), after? } }.
  //   bunk_curtain { x0, x1, y0 (the rail), y1 (the hem), open?: [[t, 0..1]] (drawn aside to x1), rip? (t: torn off its hooks from the
  //     x0 end), color? ("#4d5f82"), folds? } — the crew-rest bunk curtain.
  //   cockpit_levers { x, y (the top of the pedestal), throttle?: [[t, 0..1]] (idle → full forward), brake?: [[t, 0 | 1]] (the parking
  //     brake: 1 = set, handle up), face? (−1: forward = the nose, left), n? (2), s? } — throttles + the parking-brake handle, side-on.
  //   slide_window { quad: [tl, tr, br, bl] (the painted side window), open?: [[t, 0..1]], dir? (1: slides toward the tail), sky?
  //     ("#26303d", what shows through the opening), color? } — the cockpit's sliding side window.
  //   rope_reel { x, y (the reel under the ceiling), to: [x, y] | "<actor>" (the rope's end; an actor = his hand 1), pay?: [[t, 0..1]]
  //     (how much is out), color? ("#d9c79c"), s? } — the escape-rope reel above the window and its rope.
  //  H2Stage.E041A.events → cabin-lights-off, cabin-lights-on, blind-pull, handset-lift, handset-hang, pa-chime, defib-open, defib-charge,
  //    defib-shock, ext-rip, hatch-open, hatch-slam, panel-drop, bolt-drive, strap-ratchet, curtain-slide, curtain-rip, throttle-push,
  //    park-brake, window-slide, rope-pay.
  {
    const X = E37A, { f1, f2, sm, kv, shade } = X, hidK = X.hid;
    for (const k of ["cabin_lights", "blinds", "interphone", "defib", "ext_bracket", "floor_hatch", "bunk_curtain", "cockpit_levers", "slide_window", "rope_reel"]) X.guard(k);
    const E41 = (window.H2Stage.__E41A = window.H2Stage.__E41A || { fns: [] });
    const U = 100 / 1.8;
    const evK = (S) => (S._e41k || hidK(S, "_e41k", []));
    const actorOf = (S, k) => (S && k && S.actors ? S.actors[k] : null);
    const propName = (p) => (typeof p === "string" ? p : p && p.type) || null;
    const sOf = (S, o, y, x) => o.s ?? (S ? scaleAt(S.plate, y ?? o.y, x ?? o.x) : 2.4);
    const rectD = (x0, y0, x1, y1) => `M${f1(x0)},${f1(y0)} L${f1(x1)},${f1(y0)} L${f1(x1)},${f1(y1)} L${f1(x0)},${f1(y1)} Z`;
    const polyD = (P) => P.map((p, i) => (i ? "L" : "M") + f1(p[0]) + "," + f1(p[1])).join(" ") + " Z";
    const rot = (p, c, a) => { const ca = Math.cos(a), sa = Math.sin(a), dx = p[0] - c[0], dy = p[1] - c[1]; return [c[0] + dx * ca - dy * sa, c[1] + dx * sa + dy * ca]; };
    // keyframe edges of a [[t, v]] list: rising past `th` / falling back under it
    const edges = (k, th) => { const up = [], dn = []; if (!Array.isArray(k)) return { up, dn }; for (let i = 1; i < k.length; i++) { if (k[i - 1][1] <= th && k[i][1] > th) up.push(k[i - 1][0]); if (k[i - 1][1] > th && k[i][1] <= th) dn.push(k[i - 1][0]); } if (k.length && k[0][1] > th) up.unshift(k[0][0]); return { up, dn }; };
    // a curled cord from a to b (sagging), `n` loops
    const coilD = (a, b, n, r, sag) => {
      const N = Math.max(24, n * 8), m = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + sag]; let d = "";
      for (let i = 0; i <= N; i++) {
        const u = i / N, q = [(1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * m[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * m[1] + u * u * b[1]];
        const w = Math.sin(Math.PI * Math.min(1, u * 6)) * Math.sin(Math.PI * Math.min(1, (1 - u) * 6)), ph = u * n * 2 * Math.PI;
        d += (i ? " L" : "M") + f1(q[0] + Math.cos(ph) * r * w) + "," + f1(q[1] + Math.sin(ph) * r * w);
      }
      return d;
    };

    // ---------------------------------------------------------------- cabin_lights
    const rowsOf = (o) => {
      if (Array.isArray(o.rows) && o.rows.length) return o.rows.map((r) => [Math.min(r[0], r[1]), Math.max(r[0], r[1])]);
      const sp = o.span || [0, 1920], n = Math.max(1, o.n ?? 8), w = (sp[1] - sp[0]) / n; return Array.from({ length: n }, (_, k) => [sp[0] + k * w, sp[0] + (k + 1) * w]);
    };
    OBJ.cabin_lights = {
      keys: X.keys("plate", "rows", "n", "span", "band", "every", "dir", "fade", "flicker", "out"),
      make(g, o, id) {
        const uid = String(id).replace(/[^a-zA-Z0-9_-]/g, "") + "cl", defs = el("defs", {}, g);
        const mask = el("mask", { id: uid + "m", maskUnits: "userSpaceOnUse", x: -400, y: -400, width: 2720, height: 1880 }, defs);
        const R = rowsOf(o), B = o.band || [-400, 1480];
        const rects = R.map((r, k) => el("rect", { x: f1(r[0] - (k === 0 ? 0 : 0.5)), y: f1(B[0]), width: f1(r[1] - r[0] + 1), height: f1(B[1] - B[0]), fill: "#fff", "fill-opacity": 0 }, mask));
        const url = (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", o.plate);
        const img = el("image", { href: url, x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none", mask: `url(#${uid}m)` }, g);
        return { img, rects, uid, url, fgDone: false };
      },
      draw(E, o, t, on, S) {
        if (!E.fgDone && S && S.fg) { E.fg = S.fg.map((f) => el("image", { href: E.url, x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none", mask: `url(#${E.uid}m)` }, f.g)); E.fgDone = true; }
        E.img.setAttribute("opacity", on ? 1 : 0); (E.fg || []).forEach((im) => im.setAttribute("opacity", on ? 1 : 0));
        if (!on) return;
        const n = E.rects.length, ev = o.every ?? 0.35, fd = Math.max(0.01, o.fade ?? 0.12), a = o.at ?? 0;
        for (let k = 0; k < n; k++) {
          const ord = (o.dir ?? 1) < 0 ? n - 1 - k : k, tk = a + ord * ev;
          let v = clamp((t - tk) / fd, 0, 1);
          if (o.flicker !== false && t >= tk - 0.24 && t < tk) { const q = Math.floor((t - tk + 0.24) * 25 + ord * 0.37); v = q % 3 === 1 ? 0.75 : 0; }
          if (o.out != null) { const tb = o.out + (n - 1 - ord) * ev; if (t >= tb) v *= 1 - clamp((t - tb) / fd, 0, 1); }
          E.rects[k].setAttribute("fill-opacity", f2(v));
        }
      },
    };
    // ---------------------------------------------------------------- blinds
    const winsOf = (S, o) => ((o.windows || (S ? (plateMeta(S.plate) || {}).windows : null) || []).map((w) => [Math.min(w[0], w[2]), Math.min(w[1], w[3]), Math.max(w[0], w[2]), Math.max(w[1], w[3])])).sort((p, q) => p[0] - q[0]);
    OBJ.blinds = {
      keys: X.keys("windows", "every", "dir", "close", "up", "color"),
      make(g) { return { G: el("g", {}, g), P: [] }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const W = winsOf(S, o), n = W.length, ev = o.every ?? 0.12, a = o.at ?? 0, col = o.color || "#e8e2d2", cmds = [];
        W.forEach((w, k) => {
          const ord = (o.dir ?? 1) < 0 ? n - 1 - k : k, tk = a + ord * ev;
          let u = sm(clamp((t - tk) / 0.22, 0, 1)) * (o.close ?? 1);
          if (o.up != null) u *= 1 - sm(clamp((t - (o.up + ord * ev)) / 0.22, 0, 1));
          if (u <= 0.01) return;
          const pad = (w[2] - w[0]) * 0.06, x0 = w[0] - pad, x1 = w[2] + pad, y0 = w[1] - pad, h = (w[3] - w[1] + 2 * pad) * u, sw = clamp((w[2] - w[0]) / 30, 0.8, 2.2);
          cmds.push({ d: rectD(x0, y0, x1, y0 + h), fill: col, stroke: INK, sw, z: 3 });
          let rib = ""; for (let y = y0 + 6 * sw; y < y0 + h - 3 * sw; y += 6 * sw) rib += `M${f1(x0 + sw)},${f1(y)} L${f1(x1 - sw)},${f1(y)} `;
          if (rib) cmds.push({ d: rib, fill: "none", stroke: shade(col, -0.12), sw: sw * 0.6, z: 2 });
          cmds.push({ d: rectD(x0, y0 + h - 2.2 * sw, x1, y0 + h), fill: shade(col, -0.25), stroke: INK, sw: sw * 0.7, z: 1 });
          const cx = (x0 + x1) / 2; cmds.push({ d: rectD(cx - 2.2 * sw, y0 + h, cx + 2.2 * sw, y0 + h + 2.4 * sw), fill: shade(col, -0.3), stroke: INK, sw: sw * 0.6, z: 0.5 });
        });
        X.pool(E, E.G, cmds);
      },
    };
    // ---------------------------------------------------------------- interphone
    OBJ.interphone = {
      keys: X.keys("x", "y", "by", "color", "coil", "chime", "hand", "s"),
      make(g) { return { G: el("g", {}, g), P: [] }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const A = actorOf(S, o.by), s = A && A.hsNow ? A.hsNow : sOf(S, o, (o.y ?? 0) + 62 * 2.4), col = o.color || "#dcd8cf", cmds = [];
        const held = !!(A && A.cur && propName(A.cur.prop) === "handset" && A.handPx);
        const x = o.x, y = o.y, w = 6 * s, h = 13 * s;
        cmds.push({ d: rectD(x - w / 2, y - h / 2, x + w / 2, y + h / 2), fill: shade(col, -0.18), stroke: INK, sw: 1.1 * s, z: 6 }); // the cradle
        cmds.push({ d: rectD(x - w * 0.3, y - h * 0.32, x + w * 0.3, y - h * 0.12), fill: "#2b3036", stroke: null, sw: 0, z: 5.5 });
        const plug = [x, y + h / 2];
        if (!held) {
          cmds.push({ d: `M${f1(x - w * 0.18)},${f1(y - h * 0.62)} L${f1(x + w * 0.18)},${f1(y - h * 0.62)} L${f1(x + w * 0.3)},${f1(y + h * 0.58)} L${f1(x - w * 0.3)},${f1(y + h * 0.58)} Z`, fill: col, stroke: INK, sw: 1.1 * s, z: 4 });
          const dd = coilD(plug, [x + w * 0.05, y + h * 0.62], 4, 1.4 * s, 9 * s);
          cmds.push({ d: dd, fill: "none", stroke: INK, sw: 1.9 * s, z: 3 }, { d: dd, fill: "none", stroke: shade(col, -0.35), sw: 0.9 * s, z: 2.9 });
        } else {
          const hp = A.handPx[o.hand ?? 1], dist = Math.hypot(hp[0] - plug[0], hp[1] - plug[1]), dd = coilD(plug, [hp[0], hp[1] + 2 * s], o.coil ?? 14, 1.5 * s, Math.max(4 * s, 40 * s - dist * 0.3));
          cmds.push({ d: dd, fill: "none", stroke: INK, sw: 1.9 * s, z: 3 }, { d: dd, fill: "none", stroke: shade(col, -0.35), sw: 0.9 * s, z: 2.9 });
        }
        X.pool(E, E.G, cmds);
      },
    };
    // ---------------------------------------------------------------- defib
    const chestOf = (S, o) => {
      if (o.chest) return o.chest;
      const A = actorOf(S, o.body); if (!A || !A.J || !A.cur || !A.hsNow) return [o.x + 40, o.y - 6];
      const J = A.J, c = A.cur, hs = A.hsNow, map = (p) => [c.x + (c.face || 1) * p[0] * hs, c.y + p[1] * hs];
      const sh = J.sh || J.neck || (J.head && J.head.c), hip = J.hip || [0, 0];
      return sh ? map([lerp(sh[0], hip[0], 0.3), lerp(sh[1], hip[1], 0.3)]) : A.headPx;
    };
    OBJ.defib = {
      keys: X.keys("x", "y", "body", "chest", "open", "pads", "shock", "side", "color", "s"),
      make(g) { return { G: el("g", {}, g), P: [] }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const s = sOf(S, o), col = o.color || "#f0c21c", sd = o.side ?? 1, x = o.x, y = o.y, W = 20 * s, H = 6 * s, cmds = [];
        const op = o.open == null ? 1 : sm(clamp((t - o.open) / 0.35, 0, 1));
        cmds.push({ d: rectD(x - W / 2, y - H, x + W / 2, y), fill: col, stroke: INK, sw: 1.1 * s, z: 6 }); // the base
        cmds.push({ d: rectD(x - W / 2, y - H * 0.35, x + W / 2, y - H * 0.25), fill: shade(col, -0.3), stroke: null, sw: 0, z: 5.9 });
        // the lid: hinged at the far edge (−sd end), swung open and lying back on the floor
        const hg = [x - sd * W / 2, y - H], L = [[0, 0], [sd * W, 0], [sd * W, -H * 0.55], [0, -H * 0.55]].map((p) => [hg[0] + p[0], hg[1] + p[1]]), ang = -sd * op * 170 * D2R;
        const Lr = L.map((p) => rot(p, hg, ang));
        cmds.push({ d: polyD(Lr), fill: shade(col, -0.08), stroke: INK, sw: 1.1 * s, z: op > 0.5 ? 6.5 : 7 });
        if (op > 0.5) { // the screen inside the lid + its pulse trace
          const q = (u, v) => { const a = Lr[0], b = Lr[1], c = Lr[3]; return [a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v, a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v]; };
          cmds.push({ d: polyD([q(0.2, 0.2), q(0.8, 0.2), q(0.8, 0.85), q(0.2, 0.85)]), fill: "#1c2a26", stroke: INK, sw: 0.7 * s, z: 6.4 });
          const ph = (t * 1.4) % 1; let tr = ""; for (let i = 0; i <= 12; i++) { const u = i / 12, bl = Math.abs(u - ph) < 0.06 ? (u < ph ? -0.25 : 0.2) : 0; const p = q(0.24 + 0.52 * u, 0.55 + bl); tr += (i ? " L" : "M") + f1(p[0]) + "," + f1(p[1]); }
          cmds.push({ d: tr, fill: "none", stroke: "#5fe39a", sw: 0.8 * s, z: 6.3 });
        }
        // the shock button (blinks while charged, before each shock)
        const btn = [x + sd * W * 0.18, y - H * 0.62], charged = (o.shock || []).some((T) => t >= T - 1.2 && t < T);
        cmds.push({ d: `M${f1(btn[0] - 1.8 * s)},${f1(btn[1])} a${f1(1.8 * s)},${f1(1.8 * s)} 0 1,0 ${f1(3.6 * s)},0 a${f1(1.8 * s)},${f1(1.8 * s)} 0 1,0 ${f1(-3.6 * s)},0`, fill: charged && Math.floor(t * 6) % 2 ? "#ff5a3c" : "#b8322a", stroke: INK, sw: 0.7 * s, z: 5 });
        // cables + pads
        const pu = o.pads == null ? (o.open == null ? 1 : 0) : sm(clamp((t - o.pads) / 0.5, 0, 1));
        if (pu > 0) {
          const ch = chestOf(S, o), A0 = [x + sd * W * 0.38, y - H * 0.9];
          const P1 = [ch[0] - 5 * s, ch[1] - 1 * s], P2 = [ch[0] + 6 * s, ch[1] + 1.5 * s];
          for (const [k, P] of [[0, P1], [1, P2]]) {
            const e = [lerp(A0[0], P[0], pu), lerp(A0[1], P[1], pu)], m = [(A0[0] + e[0]) / 2, Math.max(A0[1], e[1]) + 5 * s + k * 2 * s], dd = `M${f1(A0[0])},${f1(A0[1])} Q${f1(m[0])},${f1(m[1])} ${f1(e[0])},${f1(e[1])}`;
            cmds.push({ d: dd, fill: "none", stroke: INK, sw: 1.6 * s, z: 4 }, { d: dd, fill: "none", stroke: k ? "#e04a3a" : "#3c74c8", sw: 0.8 * s, z: 3.9 });
            cmds.push({ d: rectD(e[0] - 2.6 * s, e[1] - 1.6 * s, e[0] + 2.6 * s, e[1] + 1.6 * s), fill: "#f6f4ee", stroke: INK, sw: 0.8 * s, z: 3.5 });
          }
          for (const T of o.shock || []) { const a = t - T; if (a < 0 || a > 0.2) continue; const ch2 = ch, r = (5 + 30 * a) * s; let z = ""; for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4 + 0.3; z += `M${f1(ch2[0] + Math.cos(an) * r * 0.35)},${f1(ch2[1] + Math.sin(an) * r * 0.35)} L${f1(ch2[0] + Math.cos(an + 0.2) * r * 0.7)},${f1(ch2[1] + Math.sin(an + 0.2) * r * 0.7)} L${f1(ch2[0] + Math.cos(an) * r)},${f1(ch2[1] + Math.sin(an) * r)} `; } cmds.push({ d: z, fill: "none", stroke: "#fff3a6", sw: 1.4 * s * (1 - a / 0.2), z: 1 }); }
        }
        X.pool(E, E.G, cmds);
      },
    };
    // ---------------------------------------------------------------- ext_bracket
    OBJ.ext_bracket = {
      keys: X.keys("x", "y", "by", "rip", "after", "color", "s"),
      make(g) { return { G: el("g", {}, g), P: [] }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const s = sOf(S, o, (o.y ?? 0) + 70 * 2.4), x = o.x, y = o.y, col = o.color || "#c8302a", cmds = [], gone = o.rip != null && t >= o.rip;
        cmds.push({ d: rectD(x - 2.4 * s, y - 20 * s, x + 2.4 * s, y + 1.5 * s), fill: "#8e969d", stroke: INK, sw: 1 * s, z: 9 }); // the back plate
        if (!gone) {
          cmds.push({ d: `M${f1(x - 3.3 * s)},${f1(y)} L${f1(x - 3.3 * s)},${f1(y - 13 * s)} C${f1(x - 3.3 * s)},${f1(y - 16.5 * s)} ${f1(x + 3.3 * s)},${f1(y - 16.5 * s)} ${f1(x + 3.3 * s)},${f1(y - 13 * s)} L${f1(x + 3.3 * s)},${f1(y)} Z`, fill: col, stroke: INK, sw: 1.1 * s, z: 6 });
          cmds.push({ d: rectD(x - 1.2 * s, y - 18.6 * s, x + 1.2 * s, y - 15.6 * s), fill: "#2a2e33", stroke: INK, sw: 0.7 * s, z: 5.5 });
          cmds.push({ d: `M${f1(x - 1.2 * s)},${f1(y - 18 * s)} L${f1(x + 3.6 * s)},${f1(y - 19.4 * s)}`, fill: "none", stroke: INK, sw: 1.2 * s, z: 5.4 });
          for (const yy of [y - 11 * s, y - 4 * s]) cmds.push({ d: rectD(x - 3.8 * s, yy - 0.9 * s, x + 3.8 * s, yy + 0.9 * s), fill: "#5a6168", stroke: INK, sw: 0.7 * s, z: 4 });
        } else {
          const a = t - o.rip, sw = Math.max(0, 1 - a / 0.8) * Math.sin(a * 22) * 14;
          for (const [k, yy] of [[0, y - 11 * s], [1, y - 4 * s]]) { const c = [x + 2.4 * s, yy], p = rot([x + 2.4 * s, yy + 7.6 * s], c, (sw + 8 + 6 * k) * D2R); cmds.push({ d: `M${f1(c[0])},${f1(c[1])} L${f1(p[0])},${f1(p[1])}`, fill: "none", stroke: INK, sw: 2.4 * s, z: 4 }, { d: `M${f1(c[0])},${f1(c[1])} L${f1(p[0])},${f1(p[1])}`, fill: "none", stroke: "#5a6168", sw: 1.3 * s, z: 3.9 }); }
          if (a < 0.4) { let d = ""; for (let i = 0; i < 5; i++) { const an = -Math.PI / 2 + (i - 2) * 0.5, r0 = 3 * s + a * 30 * s; d += `M${f1(x + Math.cos(an) * r0)},${f1(y - 9 * s + Math.sin(an) * r0)} l${f1(Math.cos(an) * 3 * s)},${f1(Math.sin(an) * 3 * s)} `; } cmds.push({ d, fill: "none", stroke: "#fff", sw: 1 * s * (1 - a / 0.4), z: 1 }); }
        }
        X.pool(E, E.G, cmds);
      },
    };
    // ---------------------------------------------------------------- floor_hatch
    OBJ.floor_hatch = {
      keys: X.keys("x", "y", "w", "open", "hinge", "depth", "panel", "bolts", "straps", "color", "s"),
      make(g) { return { G: el("g", {}, g), P: [] }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const s = sOf(S, o), w = o.w ?? 0.62 * U * s, x = o.x, y = o.y, th = 0.07 * U * s, dep = o.depth ?? 0.45 * U * s, hg = o.hinge ?? -1, col = o.color || "#7d858c", cmds = [];
        const u = kv(o.open, t, 0);
        cmds.push({ d: rectD(x - w / 2, y - 1, x + w / 2, y + dep), fill: u > 0.02 ? "#14171b" : "none", stroke: null, sw: 0, z: 9 });
        cmds.push({ d: `M${f1(x - w / 2 - 2 * s)},${f1(y)} L${f1(x + w / 2 + 2 * s)},${f1(y)}`, fill: "none", stroke: "#3f454b", sw: 1.4 * s, z: 8.5 }); // the frame's lip
        // the lid: a slab hinged at one edge, swung up (and over, past 90°)
        const H0 = [x + hg * w / 2, y], ang = hg * u * 105 * D2R, slab = [[0, 0], [-hg * w, 0], [-hg * w, th], [0, th]].map((p) => rot([H0[0] + p[0], H0[1] + p[1] - th], H0, ang));
        cmds.push({ d: polyD(slab), fill: col, stroke: INK, sw: 1.1 * s, z: 6 });
        const g0 = rot([H0[0] - hg * w * 0.5, H0[1] - th], H0, ang), g1 = rot([H0[0] - hg * w * 0.5, H0[1] - th - 2.4 * s], H0, ang);
        cmds.push({ d: `M${f1(g0[0])},${f1(g0[1])} L${f1(g1[0])},${f1(g1[1])}`, fill: "none", stroke: INK, sw: 1.4 * s, z: 5.9 }); // the pull ring
        if (o.panel != null && t >= o.panel) {
          const a = t - o.panel, dy = a < 0.25 ? -(1 - a / 0.25) * 8 * s : 0, pw = w * 1.3;
          cmds.push({ d: rectD(x - pw / 2, y - th * 0.9 + dy, x + pw / 2, y + dy), fill: "#9aa2a8", stroke: INK, sw: 1.1 * s, z: 4 });
          const B = o.bolts || [o.panel + 0.5, o.panel + 0.9, o.panel + 1.3, o.panel + 1.7];
          B.forEach((T, k) => { if (t < T) return; const bx = x + (k / Math.max(1, B.length - 1) - 0.5) * pw * 0.86; cmds.push({ d: rectD(bx - 1.1 * s, y - th * 0.9 - 1.2 * s, bx + 1.1 * s, y - th * 0.9), fill: "#3a4047", stroke: INK, sw: 0.6 * s, z: 3.8 }); });
        }
        if (o.straps != null && t >= o.straps) {
          const k = sm(clamp((t - o.straps) / 0.4, 0, 1)), pw = w * 1.3;
          for (const dx of [-0.28, 0.28]) { const a = [x - pw * 0.75, y], b = [x + pw * 0.75, y], m = [x + dx * pw, y - th * 0.9 - 0.6 * s]; const d = `M${f1(a[0])},${f1(a[1])} L${f1(lerp(a[0], m[0], 1))},${f1(m[1])} L${f1(lerp(m[0], b[0], k))},${f1(lerp(m[1], b[1], k))}`; cmds.push({ d, fill: "none", stroke: INK, sw: 2.6 * s, z: 3 }, { d, fill: "none", stroke: "#e7b928", sw: 1.4 * s, z: 2.9 }); }
          cmds.push({ d: rectD(x - 2.2 * s, y - th * 0.9 - 2.6 * s, x + 2.2 * s, y - th * 0.9 - 0.4 * s), fill: "#4a4f55", stroke: INK, sw: 0.7 * s, z: 2.5 }); // the ratchet
        }
        X.pool(E, E.G, cmds);
      },
    };
    // ---------------------------------------------------------------- bunk_curtain
    OBJ.bunk_curtain = {
      keys: X.keys("x0", "x1", "y0", "y1", "open", "rip", "color", "folds"),
      make(g) { return { G: el("g", {}, g), P: [] }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const x0 = o.x0, x1 = o.x1, y0 = o.y0, y1 = o.y1, W = x1 - x0, col = o.color || "#4d5f82", n = o.folds ?? Math.max(4, Math.round(W / 16)), cmds = [];
        cmds.push({ d: `M${f1(x0 - 3)},${f1(y0)} L${f1(x1 + 3)},${f1(y0)}`, fill: "none", stroke: INK, sw: 3.4, z: 9 }, { d: `M${f1(x0 - 3)},${f1(y0)} L${f1(x1 + 3)},${f1(y0)}`, fill: "none", stroke: "#a9b0b6", sw: 1.6, z: 8.9 });
        const op = kv(o.open, t, 0), rp = o.rip == null ? 0 : sm(clamp((t - o.rip) / 0.55, 0, 1)), L = W * (1 - 0.78 * op);
        const top = [], bot = [];
        for (let i = 0; i <= n; i++) {
          const f = i / n, xa = x1 - L + f * L, fall = rp * Math.max(0, 1 - f / 0.62);
          const yt = y0 + (y1 - y0) * 0.86 * fall, wob = (i % 2 ? 1 : -1) * (2 + 3 * op);
          top.push([xa + wob * 0.3 + fall * 10, yt]); bot.push([xa + wob + fall * 18, y1 + fall * 6 + (i % 2 ? 0 : 3)]);
        }
        const body = top.concat(bot.slice().reverse());
        cmds.push({ d: polyD(body), fill: col, stroke: INK, sw: 1.6, z: 6 });
        let fl = ""; for (let i = 1; i < n; i++) fl += `M${f1(top[i][0])},${f1(top[i][1] + 3)} L${f1(bot[i][0])},${f1(bot[i][1] - 2)} `;
        cmds.push({ d: fl, fill: "none", stroke: shade(col, -0.3), sw: 1.2, z: 5 });
        let hk = ""; for (let i = 0; i <= n; i++) { const f = i / n; if (rp > 0 && f < 0.62) continue; const p = [x1 - L + f * L, y0]; hk += `M${f1(p[0] - 2)},${f1(p[1])} a2,2 0 1,0 4,0 a2,2 0 1,0 -4,0 `; }
        if (hk) cmds.push({ d: hk, fill: "#6c747b", stroke: INK, sw: 0.8, z: 4 });
        X.pool(E, E.G, cmds);
      },
    };
    // ---------------------------------------------------------------- cockpit_levers
    OBJ.cockpit_levers = {
      keys: X.keys("x", "y", "throttle", "brake", "face", "n", "color", "s"),
      make(g) { return { G: el("g", {}, g), P: [] }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const s = sOf(S, o, (o.y ?? 0) + 40 * 2.4), x = o.x, y = o.y, fc = o.face ?? -1, cmds = [], th = kv(o.throttle, t, 0), br = kv(o.brake, t, 1);
        cmds.push({ d: rectD(x - 9 * s, y, x + 9 * s, y + 12 * s), fill: o.color || "#3b4148", stroke: INK, sw: 1.1 * s, z: 9 });
        cmds.push({ d: `M${f1(x - 7 * s)},${f1(y + 0.8 * s)} L${f1(x + 7 * s)},${f1(y + 0.8 * s)}`, fill: "none", stroke: "#1b1e22", sw: 1.4 * s, z: 8.8 }); // the slot
        const n = o.n ?? 2, piv = [x, y + 6 * s];
        for (let k = n - 1; k >= 0; k--) {
          const a = (-38 + 76 * th) * D2R * fc, L = 15 * s, tip = [piv[0] + Math.sin(a) * L + k * 1.4 * s, piv[1] - Math.cos(a) * L - k * 0.6 * s], d = `M${f1(piv[0] + k * 1.4 * s)},${f1(piv[1])} L${f1(tip[0])},${f1(tip[1])}`;
          cmds.push({ d, fill: "none", stroke: INK, sw: 2.8 * s, z: 7 - k }, { d, fill: "none", stroke: k ? "#9aa1a8" : "#c4cad0", sw: 1.4 * s, z: 6.9 - k });
          cmds.push({ d: rectD(tip[0] - 2.6 * s, tip[1] - 1.5 * s, tip[0] + 2.6 * s, tip[1] + 1.5 * s), fill: "#1d2024", stroke: INK, sw: 0.7 * s, z: 6.5 - k });
        }
        const bp = [x - fc * 6.5 * s, y], up = br * 5 * s; // the parking-brake handle: up = set
        cmds.push({ d: `M${f1(bp[0])},${f1(bp[1])} L${f1(bp[0])},${f1(bp[1] - 1.5 * s - up)}`, fill: "none", stroke: INK, sw: 2.2 * s, z: 5 });
        cmds.push({ d: rectD(bp[0] - 2.6 * s, bp[1] - 2.6 * s - up, bp[0] + 2.6 * s, bp[1] - 1.2 * s - up), fill: "#d6362b", stroke: INK, sw: 0.7 * s, z: 4.9 });
        X.pool(E, E.G, cmds);
      },
    };
    // ---------------------------------------------------------------- slide_window
    OBJ.slide_window = {
      keys: X.keys("quad", "open", "dir", "sky", "color"),
      make(g) { return { G: el("g", {}, g), P: [] }; },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !o.quad) return;
        const Q = o.quad, u = kv(o.open, t, 0), dir = o.dir ?? 1, wv = [Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]], cmds = [], sw = clamp(Math.hypot(wv[0], wv[1]) / 50, 1, 3);
        const off = (p, k) => [p[0] + dir * wv[0] * k, p[1] + dir * wv[1] * k];
        if (u > 0.01) { // the opening (what the pane uncovered)
          const lead = dir > 0 ? [Q[0], off(Q[0], u), off(Q[3], u), Q[3]] : [off(Q[1], -u), Q[1], Q[2], off(Q[2], -u)];
          cmds.push({ d: polyD(lead), fill: o.sky || "#26303d", stroke: null, sw: 0, z: 5 });
        }
        // H2-E041 fix (2026-12-03, 30:02 "empty grey box right of the window"): the pane slides INTO the wall's pocket — only the part still
        // inside the window frame is drawn (the slid-out part used to float over the painted wall as a blank grey box); its leading edge
        // (frame bar + handle) travels with it, a fully open window shows only the opening.
        const P = dir > 0 ? [off(Q[0], u), Q[1], Q[2], off(Q[3], u)] : [Q[0], off(Q[1], -u), off(Q[2], -u), Q[3]];
        if (u < 0.985) {
          cmds.push({ d: polyD(P), fill: o.color || "#bcd3e2", stroke: INK, sw, z: 4, op: 0.45 });
          cmds.push({ d: polyD(P), fill: "none", stroke: "#59636c", sw: sw * 2.2, z: 3.9 });
          const e0 = dir > 0 ? P[0] : P[1], e1 = dir > 0 ? P[3] : P[2], h0 = [(e0[0] + e1[0]) / 2 + dir * 3 * sw, (e0[1] + e1[1]) / 2], hh = 6 * sw;
          cmds.push({ d: `M${f1(h0[0])},${f1(h0[1] - hh)} L${f1(h0[0])},${f1(h0[1] + hh)}`, fill: "none", stroke: INK, sw: sw * 2, z: 3.8 });
        }
        X.pool(E, E.G, cmds);
        // the pane's glass alpha
        const L = E.P || []; for (const p of L) p.setAttribute("fill-opacity", p.getAttribute("fill") === (o.color || "#bcd3e2") ? 0.45 : 1); // (reset: a pooled path that was the glass must not leave the sky see-through)
      },
    };
    // ---------------------------------------------------------------- rope_reel
    OBJ.rope_reel = {
      keys: X.keys("x", "y", "to", "pay", "color", "s"),
      make(g) { return { G: el("g", {}, g), P: [] }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const s = sOf(S, o, (o.y ?? 0) + 110 * 2.4), x = o.x, y = o.y, r = 4.2 * s, col = o.color || "#d9c79c", cmds = [], u = kv(o.pay, t, 1);
        cmds.push({ d: `M${f1(x - r - 1.5 * s)},${f1(y - r - 3 * s)} L${f1(x - r - 1.5 * s)},${f1(y)} M${f1(x + r + 1.5 * s)},${f1(y - r - 3 * s)} L${f1(x + r + 1.5 * s)},${f1(y)}`, fill: "none", stroke: INK, sw: 1.6 * s, z: 9 });
        cmds.push({ d: `M${f1(x - r)},${f1(y)} a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0`, fill: shade(col, -0.2), stroke: INK, sw: 1.1 * s, z: 8 });
        const sp = u * 4 * Math.PI; let sd = ""; for (let k = 0; k < 3; k++) { const a = sp + k * 2.1; sd += `M${f1(x)},${f1(y)} L${f1(x + Math.cos(a) * r * 0.8)},${f1(y + Math.sin(a) * r * 0.8)} `; }
        cmds.push({ d: sd, fill: "none", stroke: shade(col, -0.45), sw: 0.8 * s, z: 7.9 });
        let end = null; if (Array.isArray(o.to)) end = o.to; else { const A = actorOf(S, o.to); if (A && A.handPx) end = A.handPx[0]; }
        if (end && u > 0) {
          const a = [x + r, y], e = [lerp(a[0], end[0], u), lerp(a[1], end[1], u)], m = [(a[0] + e[0]) / 2 + 6 * s, (a[1] + e[1]) / 2], d = `M${f1(a[0])},${f1(a[1])} Q${f1(m[0])},${f1(m[1])} ${f1(e[0])},${f1(e[1])}`;
          cmds.push({ d, fill: "none", stroke: INK, sw: 2.6 * s, z: 6 }, { d, fill: "none", stroke: col, sw: 1.3 * s, z: 5.9 });
        }
        X.pool(E, E.G, cmds);
      },
    };

    // ---------------------------------------------------------------- mount: steps written for the objects + the events
    const cloneDoK = (A) => { A.do = (A.do || []).map((q) => (q && typeof q === "object" ? Object.defineProperties({}, Object.getOwnPropertyDescriptors(q)) : q)); };
    const addDoK = (A, add) => { for (const q of add) hidK(q, "_e41k", true); A.do = (A.do || []).concat(add).sort((a, b) => (a.t ?? 0) - (b.t ?? 0)); };
    const KIT = new Set(["cabin_lights", "blinds", "interphone", "defib", "ext_bracket", "floor_hatch", "bunk_curtain", "cockpit_levers", "slide_window", "rope_reel"]);
    HOOKS.onMount("e041a_kit", {
      pre(S) {
        const objs = (S.objs || []).filter((x) => KIT.has(x.o.type)), drop = (S.list || []).some((A) => (A.do || []).some((q) => q && q.drop_through));
        if (!objs.length && !drop) return;
        if (S._e41kDone) return; hidK(S, "_e41kDone", true);
        const ev = evK(S), push = (T, g, x, vol, why, key) => { if (Number.isFinite(T) && T >= 0) ev.push({ T, g, x, vol, why, ...(key ? { key } : {}) }); };
        for (const ob of objs) {
          const o = ob.o; o._stage = o._stage || S;
          if (o.type === "cabin_lights") { const R = rowsOf(o), n = R.length, ev0 = o.every ?? 0.35; for (let k = 0; k < n; k++) { const ord = (o.dir ?? 1) < 0 ? n - 1 - k : k; push((o.at ?? 0) + ord * ev0, "cabin-lights-off", (R[k][0] + R[k][1]) / 2, 0.5, "cabin lights row off"); if (o.out != null) push(o.out + (n - 1 - ord) * ev0, "cabin-lights-on", (R[k][0] + R[k][1]) / 2, 0.45, "cabin lights row on"); } }
          if (o.type === "blinds") { const W = winsOf(S, o), n = W.length, ev0 = o.every ?? 0.12; W.forEach((w, k) => { const ord = (o.dir ?? 1) < 0 ? n - 1 - k : k; if (ord % 2 === 0) push((o.at ?? 0) + ord * ev0, "blind-pull", (w[0] + w[2]) / 2, 0.45, "window blind pulled down"); }); }
          if (o.type === "interphone") {
            for (const T of o.chime || []) push(T, "pa-chime", o.x, 0.6, "PA chime");
            const A = actorOf(S, o.by); if (A) { let was = false; for (const q of (A.do || []).filter((r) => r && r.prop !== undefined).sort((a, b) => a.t - b.t)) { const h = propName(q.prop) === "handset"; if (h && !was) push(q.t, "handset-lift", o.x, 0.6, "handset off the cradle", o.by); if (!h && was) push(q.t, "handset-hang", o.x, 0.6, "handset hung up", o.by); was = h; } }
          }
          if (o.type === "defib") {
            if (o.open != null) push(o.open, "defib-open", o.x, 0.6, "AED case opened");
            const A = actorOf(S, o.body);
            for (const T of o.shock || []) { push(T - 1.2, "defib-charge", o.x, 0.55, "AED charging"); push(T, "defib-shock", o.x, 0.8, "AED shock"); }
            if (A && (o.shock || []).length && !o._jk41) { hidK(o, "_jk41", true); cloneDoK(A); addDoK(A, (o.shock || []).map((T) => ({ t: T, jolt: { lean: -9 } }))); }
          }
          if (o.type === "ext_bracket" && o.rip != null) {
            push(o.rip, "ext-rip", o.x, 0.85, "extinguisher ripped off its bracket", o.by);
            const A = actorOf(S, o.by);
            if (A && !o._st41k) { hidK(o, "_st41k", true); cloneDoK(A); addDoK(A, [{ t: Math.max(0, o.rip - 0.4), face: Math.sign(o.x - (A.x ?? o.x)) || A.face || 1 }, { t: Math.max(0, o.rip - 0.38), pose: "raise_hand", blend: 0.18 }, { t: o.rip, prop: "fire_extinguisher", pose: "ext_lift", blend: 0.12 }, { t: o.rip + 0.42, pose: o.after || "ext_guard", blend: 0.22 }]); }
          }
          if (o.type === "floor_hatch") {
            const E0 = edges(o.open, 0.05); E0.up.forEach((T) => push(T, "hatch-open", o.x, 0.75, "floor hatch heaved open")); E0.dn.forEach((T) => push(T, "hatch-slam", o.x, 0.85, "floor hatch slammed shut"));
            if (o.panel != null) { push(o.panel, "panel-drop", o.x, 0.8, "steel panel dropped over the hatch"); for (const T of o.bolts || [o.panel + 0.5, o.panel + 0.9, o.panel + 1.3, o.panel + 1.7]) push(T, "bolt-drive", o.x, 0.55, "bolt driven home"); }
            if (o.straps != null) push(o.straps, "strap-ratchet", o.x, 0.6, "cargo straps ratcheted tight");
          }
          if (o.type === "bunk_curtain") { const E0 = edges(o.open, 0.1); E0.up.concat(E0.dn).forEach((T) => push(T, "curtain-slide", (o.x0 + o.x1) / 2, 0.45, "curtain slid on its rail")); if (o.rip != null) push(o.rip, "curtain-rip", (o.x0 + o.x1) / 2, 0.8, "curtain torn off its hooks"); }
          if (o.type === "cockpit_levers") { edges(o.throttle, 0.25).up.forEach((T) => push(T, "throttle-push", o.x, 0.6, "throttles pushed forward")); const B = edges(o.brake, 0.5); B.up.concat(B.dn).forEach((T) => push(T, "park-brake", o.x, 0.7, "parking brake")); }
          if (o.type === "slide_window") edges(o.open, 0.05).up.forEach((T) => push(T, "window-slide", o.quad ? o.quad[0][0] : 960, 0.6, "side window slid open"));
          if (o.type === "rope_reel") edges(o.pay, 0.05).up.forEach((T) => push(T, "rope-pay", o.x, 0.6, "rope paid out from the reel"));
        }
        // drop_through: down through a floor hatch to the deck below
        for (const A of S.list || []) {
          if (!(A.do || []).some((q) => q && q.drop_through && !q._e41d)) continue;
          cloneDoK(A); const add = [];
          for (const q of A.do) {
            if (!q || !q.drop_through || q._e41d) continue; hidK(q, "_e41d", true);
            const D = q.drop_through, h = (S.objs || []).find((x) => x.o.type === "floor_hatch" && (x.o.id === D.hatch || !D.hatch)), T = q.t ?? 0;
            if (!h || !Array.isArray(D.to)) continue;
            const o = h.o, dur = D.dur ?? 0.42;
            add.push({ t: T, go: { to: [o.x, o.y], dur: 0.35, gait: "walk" } }, { t: T + 0.36, pose: "wo_crouch", blend: 0.14 }, { t: T + 0.62, go: { to: [D.to[0], D.to[1]], dur, pose: "slide_drop" } }, { t: T + 0.62 + dur, pose: "wo_land", blend: 0.06 }, { t: T + 0.62 + dur + 0.4, pose: D.after || "stand", blend: 0.3 });
            push(T + 0.62 + dur, "body-drop-floor", D.to[0], 0.7, "drops through the hatch and lands", A.key);
          }
          addDoK(A, add);
        }
      },
    });
    E41.fns.push((S) => (S._e41k || []).slice());
  }
  // ---- H2-E041 pass A · the cabin kit END
