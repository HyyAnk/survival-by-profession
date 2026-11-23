  // ---- H2-E019 engine pass B (CEO set pieces, 2026-11-18) — guides: set-pieces.md "Set pieces (H2-E019 CEO)" (balloons, crush_rail,
  // sprinkler, machine_run, alarm_panel, bell_swing, lit_window, tent, binocular_view, crowd `contagion` / `pour_in`, crowd `ledge.dead`),
  // vehicles.md "Bulldozer (H2-E019)" (VEH dozer), cast-items.md "H2-E019 pass B props" (envelope_stack). Everything is OPT-IN: new names
  // or a new field; a shot without them is built and drawn exactly as before. One one-word hook outside this block: drawLedge's landing
  // expression reads `L.dead` (eyes closed once it lands).
  {
    const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), r2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString(), r3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const pp = (p) => r1(p[0]) + "," + r1(p[1]);
    const sid = (id, s) => "e19" + String(id || "b").replace(/[^a-zA-Z0-9_-]/g, "") + s;
    const kv = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : typeof k === "boolean" ? (k ? 1 : 0) : keyAt(k, t, d0));
    const inWin = (W, t) => Array.isArray(W) && W.some((w) => Array.isArray(w) && t >= w[0] && t < (w[1] ?? 1e9));
    const hid = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
    const adopt = (E, o, S) => { if (!S || o.layer === "back" || o.front || E._ad) return; const ob = S.objs.find((x) => x.E === E); if (ob) { ob.sortable = true; E._ad = true; } };
    const PXM = (s) => (s * 100) / 1.8; // stage px per metre at figure scale s
    const sAt = (S, o, x, y) => (o.s || (S && S.plate ? scaleAt(S.plate, y, x) : 1)) * (o.scale || 1);
    const fr = (v) => v - Math.floor(v);
    const rnd = (k) => fr(Math.sin(k * 127.1 + 311.7) * 43758.5453);
    const mat3 = (tl, tr, bl, W, H) => `matrix(${r3((tr[0] - tl[0]) / W)},${r3((tr[1] - tl[1]) / W)},${r3((bl[0] - tl[0]) / H)},${r3((bl[1] - tl[1]) / H)},${r1(tl[0])},${r1(tl[1])})`;
    const ringsOf = (g, o) => (OBJ.ringwaves ? { E: OBJ.ringwaves.make(g, o), o } : null);
    const drawRings = (R, t, on, x, y, notes, scale) => { if (!R) return; R.o.x = x; R.o.y = y; R.o.notes = notes; R.o.scale = scale; OBJ.ringwaves.draw(R.E, R.o, t, on); };

    // ================================================================ (1) balloons — gold balloons on strings: a bunch tied to a rail / a fist,
    // tearing loose and climbing with a sway; a field of them over a square; shrivelled ones hanging on a tram wire.
    // { type: "balloons", x, y (the tie point) | follow?: { actor, hand? (1) }, n? (7), color? ("#d9a520"), size? (px radius; default 0.11 of a
    //   figure height at y), len? (string, figure heights, 0.5), loose?: t (the strings tear: they climb), spread? (s, 0.7: one after another),
    //   rise? (px/s, 130), wind? (px/s sideways, 26), sway? (1), area?: [x0, y0, x1, y1] (a FIELD: n single balloons tied at points in the area —
    //   each tie point is a hand at y − 0.9 figure height —, each lets go at its own time in [loose, loose + spread]), shrivelled?: true (limp,
    //   wrinkled, half-flat balloons hanging under the tie point), wire?: [[x, y], [x, y]] (shrivelled ones spaced along that wire), seed? }
    // Give `front: true` so they draw over the crowd. Climbing balloons shrink a little with height (they go away from us).
    const GOLD = "#d9a520";
    OBJ.balloons = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), B: [] }, n = o.n ?? (o.wire ? 4 : 7), col = o.color || GOLD, seed = hash(String(id) + ":" + (o.seed ?? 0));
        for (let i = 0; i < n; i++) {
          const q = rnd(seed % 997 + i * 13.7), w = rnd(seed % 991 + i * 7.3);
          const B = { q, w, i, g: el("g", {}, E.G) };
          B.str = el("path", { fill: "none", stroke: "#3b3a36", "stroke-width": 1.1, opacity: 0.8 }, E.G);
          const c = i % 3 === 1 ? shadeHex(col, 1.12) : i % 3 === 2 ? shadeHex(col, 0.9) : col;
          if (o.shrivelled) {
            B.body = el("path", { d: "M0,0 C-5,-3 -7,-12 -4,-18 C-2,-22 3,-23 5,-18 C7,-13 6,-6 2,-1 Z", fill: shadeHex(c, 0.78), stroke: INK, "stroke-width": 1.4, "stroke-linejoin": "round" }, B.g);
            el("path", { d: "M-3,-14 C-1,-12 1,-15 3,-12 M-2,-8 C0,-6 2,-9 3,-6", fill: "none", stroke: shadeHex(c, 0.55), "stroke-width": 0.9 }, B.g);
          } else {
            B.body = el("path", { d: "M0,0 C-11,-4 -13,-22 -11,-30 C-8,-41 8,-41 11,-30 C13,-22 11,-4 0,0 Z", fill: c, stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, B.g);
            el("path", { d: "M-6,-31 C-5,-36 -1,-38 2,-37", fill: "none", stroke: "#fff6d6", "stroke-width": 2.4, "stroke-linecap": "round", opacity: 0.85 }, B.g);
            el("path", { d: "M-2,2.6 L2,2.6 L0,-0.4 Z", fill: shadeHex(c, 0.8), stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, B.g);
          }
          E.B.push(B);
        }
        return E;
      },
      draw(E, o, t, on, S0) {
        const S = o._stage || S0;
        if (!on) { E.G.setAttribute("opacity", 0); E.B.forEach((B) => B.str.setAttribute("opacity", 0)); return; }
        E.G.setAttribute("opacity", 1);
        let tx = o.x, ty = o.y;
        if (o.follow && S && S.actors) { const A = S.actors[o.follow.actor]; const hp = A && A.handPx && A.handPx[o.follow.hand ?? 1]; if (hp) { tx = hp[0]; ty = hp[1]; } }
        const n = E.B.length;
        E.B.forEach((B) => {
          let bx, by, kx, ky, sc0;
          if (o.wire) { const u = (B.i + 0.5) / n, a = o.wire[0], b = o.wire[1]; kx = lerp(a[0], b[0], u) + (B.q - 0.5) * 18; ky = lerp(a[1], b[1], u); }
          else if (o.area) { const [x0, y0, x1, y1] = o.area; const fx = lerp(x0, x1, B.q), fy = lerp(y0, y1, B.w), fs = sAt(S, o, fx, fy); kx = fx; ky = fy - 90 * fs; B.fs = fs; }
          else { kx = tx; ky = ty; }
          const s = o.area ? B.fs : sAt(S, o, kx, o.area ? ky : (o.y ?? ky) + 90), R = o.size ?? 11 * s, k = R / 11;
          if (o.shrivelled) {
            const sw = Math.sin(t * 1.6 + B.i * 1.9) * 8 * (o.sway ?? 1), L = (o.len ?? 0.18) * 100 * s;
            bx = kx + Math.sin(sw * D2R) * L; by = ky + Math.cos(sw * D2R) * L;
            B.g.setAttribute("transform", `translate(${pp([bx, by])}) rotate(${r1(180 + sw)}) scale(${r3(k)})`);
            B.str.setAttribute("d", `M${pp([kx, ky])} L${pp([bx, by])}`); B.str.setAttribute("opacity", 0.8); return;
          }
          const L = (o.len ?? 0.5) * 100 * s, fan = o.area ? (B.q - 0.5) * 12 : (B.i - (n - 1) / 2) * (44 / Math.max(1, n - 1)) + (B.q - 0.5) * 8;
          const bob = Math.sin(t * 1.3 + B.i * 2.1) * 4 * (o.sway ?? 1), ang = (fan + bob) * D2R;
          const tie0x = kx, tie0y = ky;
          bx = tie0x + Math.sin(ang) * L; by = tie0y - Math.cos(ang) * L;
          let rot = fan + bob, endx = tie0x, endy = tie0y, shrink = 1;
          const tl = o.loose == null ? null : o.loose + (o.area ? B.w * (o.spread ?? 3) : (n > 1 ? (B.i / (n - 1)) * (o.spread ?? 0.7) : 0) + B.q * 0.12);
          if (tl != null && t >= tl) {
            const dt = t - tl, climb = (o.rise ?? 130) * (dt - (1 - Math.exp(-2.4 * dt)) / 2.4) * (0.85 + 0.3 * B.w);
            const dx = (o.wind ?? 26) * dt + Math.sin(dt * 1.7 + B.i) * 14 * (o.sway ?? 1);
            shrink = 1 / (1 + climb / 1400);
            bx += dx; by -= climb; rot = Math.sin(dt * 2.1 + B.i) * 10;
            endx = bx - Math.sin(rot * D2R) * L * 0.9 * shrink - Math.sin(dt * 3 + B.i) * 6; endy = by + L * 0.9 * shrink;
          }
          B.g.setAttribute("transform", `translate(${pp([bx, by])}) rotate(${r1(rot)}) scale(${r3(k * shrink)})`);
          const mx = (bx + endx) / 2 + Math.sin(t * 2 + B.i) * 5, my = (by + endy) / 2;
          B.str.setAttribute("d", `M${pp([bx, by + 2 * k * shrink])} Q${pp([mx, my])} ${pp([endx, endy])}`); B.str.setAttribute("opacity", 0.8);
          B.str.setAttribute("stroke-width", r2(Math.max(0.6, 1.1 * k * shrink)));
        });
      },
    };

    // ================================================================ (2) crush_rail — the steel crush barrier along a stage front whose rails
    // BUCKLE under the press of a crowd (galvanised posts, a top rail, a mid rail, flat feet)
    // { type: "crush_rail", from: [x, y], to: [x, y] (the feet line), h? (m, 1.15), s?, post? (m between posts, 1.6), color? ("#a7b0b5"),
    //   buckle?: [[t, 0..1]] (the rails bend toward the camera round `at`), at? (0..1 along the line, 0.5), width? (0.18 of the line), sag? (0..1 of
    //   the rail height the top drops at full buckle, 0.45), dir? (1 toward the camera, −1 away), push?: [[t, 0..1]] (judder: a crowd pressing),
    //   cover?: { plate: "<twin painted without the rail>" | from: [dx, dy], pad? (px, 12) } (hide a rail PAINTED on the plate first: its box filled
//   from a pixel-locked twin — best — or with the plate copied from an offset, which only works when plain ground lies behind the rail),
    //   z? } — sorted with the actors at its nearest foot (layer "back" = behind them).
    OBJ.crush_rail = {
      make(g, o, id) {
        const S = o._stage, E = { G: el("g", {}, g) };
        if (o.cover && S) {
          const P = o.cover.pad ?? 12, [a, b] = [o.from, o.to], s0 = sAt(S, o, a[0], a[1]), s1 = sAt(S, o, b[0], b[1]), h0 = (o.h ?? 1.15) * PXM(s0), h1 = (o.h ?? 1.15) * PXM(s1);
          const poly = [[a[0] - P, a[1] - h0 - P], [b[0] + P, b[1] - h1 - P], [b[0] + P, b[1] + P], [a[0] - P, a[1] + P]], cid = sid(id, "cv");
          el("polygon", { points: poly.map(pp).join(" ") }, el("clipPath", { id: cid }, el("defs", {}, E.G)));
          const f = o.cover.from || [0, -40], cg = el("g", { "clip-path": `url(#${cid})` }, E.G);
          if (o.cover.plate) plateImage(S, cg, {}, o.cover.plate); else plateImage(S, cg, { transform: `translate(${r1(-f[0])},${r1(-f[1])})` });
        }
        E.ink = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G);
        E.col = el("path", { fill: "none", stroke: o.color || "#a7b0b5", "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G);
        E.hi = el("path", { fill: "none", stroke: "#e9eef0", "stroke-linecap": "round", opacity: 0.6 }, E.G);
        return E;
      },
      draw(E, o, t, on, S0) {
        const S = o._stage || S0; if (S && !o.front) { if (o._z == null) hid(o, "_z", o.z ?? Math.max(o.from[1], o.to[1])); adopt(E, o, S); }
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const [a, b] = [o.from, o.to], bk = clamp(kv(o.buckle, t, 0), 0, 1), push = clamp(kv(o.push, t, 0), 0, 1), at = o.at ?? 0.5, wd = o.width ?? 0.18, dir = o.dir ?? 1;
        const N = 28, P = (u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
        const sm = sAt(S, o, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), Hm = (o.h ?? 1.15) * PXM(sm);
        const top = (u, f) => { // the rail at height fraction f (1 = top) at u
          const F = P(u), s = sAt(S, o, F[0], F[1]), H = (o.h ?? 1.15) * PXM(s), bell = Math.exp(-Math.pow((u - at) / wd, 2) * 2.2) * bk;
          const jd = push * Math.sin(t * 41 + u * 9) * 1.4 * s;
          return [F[0] + jd + bell * (u - at) * -0.2 * H, F[1] - H * f + bell * (o.sag ?? 0.45) * H * f * f + bell * dir * 0.16 * H * f]; // it crumples DOWN; dir = the lean toward (+) / away from (−) the camera
        };
        let d = "", hi = "";
        for (const f of [1, 0.52]) { let s = ""; for (let i = 0; i <= N; i++) s += (i ? " L" : "M") + pp(top(i / N, f)); d += s + " "; if (f === 1) hi = s; }
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]), np = Math.max(2, Math.round(len / Math.max(20, (o.post ?? 1.6) * PXM(sm))));
        for (let k = 0; k <= np; k++) { const u = k / np, F = P(u), T = top(u, 1); d += `M${pp([F[0], F[1]])} L${pp(T)} M${pp([F[0] - 0.12 * Hm, F[1]])} L${pp([F[0] + 0.12 * Hm, F[1]])} `; }
        const w = Math.max(1.6, 0.045 * Hm);
        E.ink.setAttribute("d", d); E.ink.setAttribute("stroke-width", r2(w * 1.9));
        E.col.setAttribute("d", d); E.col.setAttribute("stroke-width", r2(w));
        E.hi.setAttribute("d", hi); E.hi.setAttribute("stroke-width", r2(w * 0.35));
      },
    };

    // ================================================================ (3) sprinkler — ceiling sprinkler heads spraying (the food hall drowned)
    // { type: "sprinkler", heads: [[x, y], …] (the ceiling heads), spray?: [[t0, t1]] (spraying; default the whole shot; not `on` — that hides the object), floor?: y (where the spray
    //   lands; default the head y + 0.55 × (1080 − y)), spread? (deg half-angle, 40), n? (streaks per head, 22), color? ("#d3e6f2"), mist? (0.22, a soft blurred cone),
    //   size? (head px, 8), splash?: true (rings where it lands) } — pair with `wet_sheen` on the floor (fading in), `smoke { fade }` thinning
    //   and the hiss of water. Drawn in front of the actors unless `layer` says otherwise.
    OBJ.sprinkler = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), H: [] }, col = o.color || "#d3e6f2", n = o.n ?? 22, gid = sid(id, "mg");
        const defs = el("defs", {}, E.G), rg = el("radialGradient", { id: gid, cx: "50%", cy: "0%", r: "100%" }, defs);
        el("stop", { offset: "0%", "stop-color": col, "stop-opacity": 0.85 }, rg); el("stop", { offset: "100%", "stop-color": col, "stop-opacity": 0 }, rg);
        const bf = el("filter", { id: gid + "b", x: "-30%", y: "-30%", width: "160%", height: "160%" }, defs); el("feGaussianBlur", { stdDeviation: 14 }, bf);
        for (const h of o.heads || []) {
          const H = { h, mist: el("path", { fill: `url(#${gid})`, filter: `url(#${gid}b)`, opacity: 0 }, E.G), S: [], R: [] };
          for (let i = 0; i < n; i++) H.S.push(el("path", { fill: "none", stroke: col, "stroke-linecap": "round", opacity: 0 }, E.G));
          if (o.splash !== false) for (let i = 0; i < 6; i++) H.R.push(el("ellipse", { fill: "none", stroke: col, "stroke-width": 1.2, opacity: 0 }, E.G));
          const sz = o.size ?? 8;
          H.head = el("g", { transform: `translate(${pp(h)})` }, E.G);
          el("path", { d: `M-1.4,${-sz * 0.9} L1.4,${-sz * 0.9} L1.4,0 L-1.4,0 Z`, fill: "#b9c0c4", stroke: INK, "stroke-width": 0.8 }, H.head);
          el("ellipse", { cx: 0, cy: 1, rx: sz * 0.62, ry: sz * 0.18, fill: "#d5dade", stroke: INK, "stroke-width": 0.8 }, H.head);
          E.H.push(H);
        }
        return E;
      },
      draw(E, o, t, on) {
        const win = o.spray || [[-1e9, 1e9]], W = win.find((w) => t >= w[0] - 0.01 && t < (w[1] ?? 1e9) + 2.5);
        const k = !on || !W ? 0 : clamp((t - W[0]) / 0.35, 0, 1) * (t > (W[1] ?? 1e9) ? clamp(1 - (t - W[1]) / 0.6, 0, 1) : 1);
        const drip = W && t > (W[1] ?? 1e9) ? clamp(1 - (t - W[1]) / 2.5, 0, 1) : 0, sp = (o.spread ?? 40) * D2R;
        E.H.forEach((H, hi) => {
          const [hx, hy] = H.h, fy = o.floor ?? hy + 0.55 * (1080 - hy), D = Math.max(40, fy - hy), T = 0.62, g = (2 * D) / (T * T) * 0.55, v0 = (D - 0.5 * g * T * T) / T;
          H.mist.setAttribute("d", `M${pp([hx, hy])} L${pp([hx - Math.tan(sp) * D * 1.05, fy])} Q${pp([hx, fy + 12])} ${pp([hx + Math.tan(sp) * D * 1.05, fy])} Z`);
          H.mist.setAttribute("opacity", r3(k * (o.mist ?? 0.22) * 1.4));
          H.S.forEach((P, i) => {
            const q = rnd(hi * 31 + i * 7.7), th = (q * 2 - 1) * sp, ph = fr((t - (W ? W[0] : 0)) / T * (0.9 + 0.2 * rnd(i * 3.1 + hi)) + rnd(i * 1.3 + hi * 5));
            const kk = k > 0 ? k : drip > 0 && i % 4 === 0 ? drip : 0;
            if (kk <= 0) { P.setAttribute("opacity", 0); return; }
            const a = ph * T, a0 = Math.max(0, a - 0.05), spd = kk === k ? 1 : 0.18;
            const pos = (aa) => [hx + Math.sin(th) * (v0 * spd + 220) * aa * (kk === k ? 1 : 0.1), hy + Math.cos(th) * v0 * aa + 0.5 * g * aa * aa];
            P.setAttribute("d", `M${pp(pos(a0))} L${pp(pos(a))}`); P.setAttribute("stroke-width", r2(1.6 + 1.6 * ph)); P.setAttribute("opacity", r3(0.9 * kk * (ph < 0.1 ? ph / 0.1 : 1)));
          });
          H.R.forEach((R, i) => {
            const ph = fr(t * 1.6 + i / H.R.length), x = hx + (rnd(i * 9.1 + hi + Math.floor(t * 1.6 + i / H.R.length)) * 2 - 1) * Math.tan(sp) * D, rr = 4 + 22 * ph;
            R.setAttribute("cx", r1(x)); R.setAttribute("cy", r1(fy)); R.setAttribute("rx", r1(rr)); R.setAttribute("ry", r1(rr * 0.28)); R.setAttribute("opacity", r3(k * 0.7 * (1 - ph)));
          });
        });
      },
    };

    // ================================================================ (4) machine_run — a PAINTED machine running: the generator in the basement,
    // the bulldozer grumbling in the yard, a van idling. Cut from the plate, it shudders; exhaust puffs from its stack; sound arcs; a lamp.
    // { type: "machine_run", box?: [x0, y0, x1, y1] | poly?: [[x, y], …] (the painted machine; omit = nothing shudders, only the puffs), stack?: [x, y]
    //   (the exhaust mouth), dir? (deg, −90 = straight up; −130 = up-left), run: [[t0, t1]] (running), start?: t (it cranks: three coughs with black
    //   puffs over 1.3 s, then catches — the run should begin at start + 1.3), stop?: t (it coughs dry: sputters for 1.6 s, a last black puff, still),
    //   amp? (px shudder, 1.4), rate? (puffs/s, 5), puff? (size factor, 1), color? ("#a3aaad" pale exhaust; cough puffs are black), rings?: [x, y] | false (sound arcs; default above the
    //   box), ringScale? (1), lamp?: [x, y] (a small lamp: green running, amber cranking, dark off), seed? }
    OBJ.machine_run = {
      make(g, o, id) {
        const S = o._stage, E = { G: el("g", {}, g), P: [] };
        const poly = o.poly || (o.box ? [[o.box[0], o.box[1]], [o.box[2], o.box[1]], [o.box[2], o.box[3]], [o.box[0], o.box[3]]] : null);
        if (poly && S) {
          const cid = sid(id, "mc"); el("polygon", { points: poly.map(pp).join(" ") }, el("clipPath", { id: cid }, el("defs", {}, E.G)));
          E.cut = el("g", {}, el("g", { "clip-path": `url(#${cid})` }, E.G)); plateImage(S, E.cut, {});
          E.bb = poly.reduce((B, p) => [Math.min(B[0], p[0]), Math.min(B[1], p[1]), Math.max(B[2], p[0]), Math.max(B[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
        }
        for (let i = 0; i < 16; i++) E.P.push(el("circle", { fill: o.color || "#a3aaad", opacity: 0 }, E.G));
        const rp = o.rings === false ? null : Array.isArray(o.rings) ? o.rings : E.bb ? [(E.bb[0] + E.bb[2]) / 2, E.bb[1] - 10] : o.stack;
        if (rp) { E.rp = rp; E.R = ringsOf(E.G, { x: rp[0], y: rp[1], scale: o.ringScale ?? 1, color: "#fff3c4" }); }
        if (o.lamp) { E.lh = el("circle", { cx: o.lamp[0], cy: o.lamp[1], r: 14, fill: "#7dff8a", opacity: 0 }, E.G); E.l = el("circle", { cx: o.lamp[0], cy: o.lamp[1], r: 4, fill: "#2a2f2b", stroke: INK, "stroke-width": 1 }, E.G); }
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const run = inWin(o.run, t), st = o.start, sp = o.stop;
        const cranking = st != null && t >= st && t < st + 1.3, dying = sp != null && t >= sp && t < sp + 1.6, stopped = sp != null && t >= sp + 1.6;
        const live = (run || cranking || dying) && !stopped;
        // the cough pulses: cranking at st + 0.15 / 0.6 / 1.05; dying = an irregular sputter
        const coughs = cranking ? [0.15, 0.6, 1.05].map((c) => st + c) : dying ? [0.1, 0.45, 0.7, 1.1, 1.5].map((c) => sp + c) : [];
        let pulse = 0; for (const c of coughs) if (t >= c && t < c + 0.25) pulse = Math.max(pulse, 1 - (t - c) / 0.25);
        const amp = (o.amp ?? 1.4) * (cranking || dying ? pulse * 2.2 : run && !stopped ? 1 : 0);
        if (E.cut) E.cut.setAttribute("transform", `translate(${r2(Math.sin(t * 71) * amp)},${r2(Math.cos(t * 53) * amp * 0.6)})`);
        if (o.stack) {
          const [sx, sy] = o.stack, dir = (o.dir ?? -90) * D2R, rate = o.rate ?? 5, life = 1.5, pz = o.puff ?? 1;
          E.P.forEach((C, i) => {
            let born, dark = 0;
            if (coughs.length && (cranking || dying)) { const c = coughs[i % coughs.length]; born = c; dark = 1; if (i >= coughs.length * 2) born = null; }
            else if (run && !stopped) { const per = 1 / rate, k = Math.floor(t / per) - (i % Math.ceil(life * rate)); born = k * per; if (!inWin(o.run, born)) born = null; }
            if (born == null || t < born || t > born + life) { C.setAttribute("opacity", 0); return; }
            const a = (t - born) / life, jit = rnd(i * 3.3 + Math.floor(born * 10)) - 0.5, dist = (30 + 140 * a) * pz;
            C.setAttribute("cx", r1(sx + Math.cos(dir + jit * 0.5) * dist + a * 30)); C.setAttribute("cy", r1(sy + Math.sin(dir + jit * 0.5) * dist));
            C.setAttribute("r", r1((9 + 40 * a) * pz * (dark ? 1.4 : 1))); C.setAttribute("fill", dark ? "#2a2b2c" : o.color || "#a3aaad");
            C.setAttribute("opacity", r3((dark ? 0.8 : 0.5) * (1 - a) * (a < 0.08 ? a / 0.08 : 1)));
          });
        }
        if (E.R) drawRings(E.R, t, live, E.rp[0], E.rp[1], [[-1e9, 1e9]], o.ringScale ?? 1);
        if (E.l) { const c = run && !stopped && !dying ? "#5dff7a" : cranking || dying ? "#ffb02e" : null; E.l.setAttribute("fill", c || "#2a2f2b"); E.lh.setAttribute("fill", c || "#000"); E.lh.setAttribute("opacity", c ? r3(0.35 + 0.1 * Math.sin(t * 9)) : 0); }
      },
    };

    // ================================================================ (5) alarm_panel — the voice-alarm panel: a row of zone switches with lamps,
    // a LIVE lamp and a gooseneck mic. Fitted over the painted panel (quad) or drawn as a close insert.
    // { type: "alarm_panel", quad?: [tl, tr, br, bl] (the panel face) | x, y (centre), w (px), zones? (6), labels? (["CAR PARK", "MARKET", "COURT",
    //   "GALLERY", "BASEMENT", "ALL"]), state?: [[t, i | "all", 0 | 1]] (zone i switched on / off at t — the lever flips, its lamp goes green),
    //   lit?: [i…] (already on at the start; not `on` — that is every object's visibility windows), live?: [[t0, t1]] (the red LIVE lamp: the mic is open), title? ("VOICE ALARM · ZONES"), mic?: true,
    //   front? } (a close insert: a big `w` with a still camera) — points `sw<i>` (switch i's lever tip, rope ends `{ obj, pt }`) and `mic`;
    //   an actor's `grip: { obj: "<id>" }` puts the hand on the switch being flipped (it moves from switch to switch with `state`).
    const PANW = 300, PANH = 190;
    OBJ.alarm_panel = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, n = o.zones ?? 6, L = o.labels || ["CAR PARK", "MARKET", "COURT", "GALLERY", "BASEMENT", "ALL"];
        E.in = el("g", {}, E.G);
        const I = E.in, T = (x, y, fs, c, txt, w8) => { const e = el("text", { x, y, "font-size": fs, fill: c, "font-family": "IBM Plex Mono, monospace", "font-weight": w8 || 700, "text-anchor": "middle" }, I); e.textContent = txt; return e; };
        el("rect", { x: 0, y: 0, width: PANW, height: PANH, rx: 6, fill: "#c9ccc8", stroke: INK, "stroke-width": 3 }, I);
        el("rect", { x: 10, y: 10, width: PANW - 20, height: 26, rx: 3, fill: "#2b2f33" }, I);
        T(PANW / 2 - 18, 28, 12, "#e6e2d6", o.title || "VOICE ALARM · ZONES");
        for (const [x, y] of [[8, 8], [PANW - 8, 8], [8, PANH - 8], [PANW - 8, PANH - 8]]) el("circle", { cx: x, cy: y, r: 2.2, fill: "#8a8e90", stroke: INK, "stroke-width": 0.6 }, I);
        E.live = el("circle", { cx: PANW - 26, cy: 23, r: 6, fill: "#4a1512", stroke: INK, "stroke-width": 1 }, I);
        E.liveH = el("circle", { cx: PANW - 26, cy: 23, r: 13, fill: "#ff3b30", opacity: 0 }, I);
        E.S = [];
        const x0 = 28, dx = (PANW - 56) / Math.max(1, n - 1);
        for (let i = 0; i < n; i++) {
          const x = n === 1 ? PANW / 2 : x0 + i * dx, Z = { x };
          Z.lampH = el("circle", { cx: x, cy: 58, r: 12, fill: "#5dff7a", opacity: 0 }, I);
          Z.lamp = el("circle", { cx: x, cy: 58, r: 6, fill: "#22352a", stroke: INK, "stroke-width": 1 }, I);
          el("rect", { x: x - 11, y: 82, width: 22, height: 40, rx: 3, fill: "#9da2a3", stroke: INK, "stroke-width": 1.2 }, I);
          el("circle", { cx: x, cy: 102, r: 4.5, fill: "#3a3d40", stroke: INK, "stroke-width": 0.8 }, I);
          Z.lev = el("path", { fill: "none", stroke: INK, "stroke-width": 6, "stroke-linecap": "round" }, I);
          Z.levC = el("path", { fill: "none", stroke: "#e7e9ea", "stroke-width": 3.4, "stroke-linecap": "round" }, I);
          T(x, 140, 7.5, "#262a2d", L[i] || `ZONE ${i + 1}`, 600);
          E.S.push(Z);
        }
        if (o.mic !== false) {
          el("path", { d: `M${PANW - 40},${PANH - 18} C${PANW - 40},${PANH - 60} ${PANW - 80},${PANH - 40} ${PANW - 92},${PANH - 70}`, fill: "none", stroke: INK, "stroke-width": 4.5, "stroke-linecap": "round" }, I);
          el("path", { d: `M${PANW - 40},${PANH - 18} C${PANW - 40},${PANH - 60} ${PANW - 80},${PANH - 40} ${PANW - 92},${PANH - 70}`, fill: "none", stroke: "#4c5054", "stroke-width": 2.4, "stroke-linecap": "round" }, I);
          el("ellipse", { cx: PANW - 94, cy: PANH - 74, rx: 7, ry: 9, transform: `rotate(-35 ${PANW - 94} ${PANH - 74})`, fill: "#232527", stroke: INK, "stroke-width": 1.2 }, I);
          el("rect", { x: PANW - 52, y: PANH - 22, width: 24, height: 10, rx: 2, fill: "#3a3d40", stroke: INK, "stroke-width": 1 }, I);
        }
        return E;
      },
      _xf(o) { // local → stage: [a, b, c, d, e, f]
        if (o.quad) { const [tl, tr, , bl] = o.quad; return [(tr[0] - tl[0]) / PANW, (tr[1] - tl[1]) / PANW, (bl[0] - tl[0]) / PANH, (bl[1] - tl[1]) / PANH, tl[0], tl[1]]; }
        const k = (o.w ?? 300) / PANW; return [k, 0, 0, k, (o.x ?? 960) - (PANW * k) / 2, (o.y ?? 540) - (PANH * k) / 2];
      },
      _sw(o, i, t) { const n = o.zones ?? 6; let v = (o.lit || []).includes(i) ? 1 : 0; for (const [ts, z, val] of o.state || []) if (t >= ts && (z === i || z === "all")) v = val ? 1 : 0; let since = -1e9; for (const [ts, z] of o.state || []) if (t >= ts && (z === i || z === "all")) since = ts; return { v, u: clamp((t - since) / 0.12, 0, 1), n }; },
      point(E, o, name, t) {
        const m = OBJ.alarm_panel._xf(o), X = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]], n = o.zones ?? 6;
        if (name === "mic") return X(PANW - 94, PANH - 74);
        const mm = /^sw(\d+)$/.exec(String(name || "")); if (!mm) return null;
        const i = +mm[1], x = n === 1 ? PANW / 2 : 28 + i * ((PANW - 56) / Math.max(1, n - 1)), sw = OBJ.alarm_panel._sw(o, i, t), up = sw.v ? sw.u : 1 - sw.u;
        return X(x, 102 - 18 * (up * 2 - 1));
      },
      gripPt(o, t) { // the switch being flipped now: the latest state change up to 0.25 s ahead (the hand gets there first)
        let z = (o.state && o.state[0] && o.state[0][1]) ?? 0; for (const [ts, i] of o.state || []) if (ts <= t + 0.25) z = i;
        return OBJ.alarm_panel.point(null, o, "sw" + (z === "all" ? 0 : z), t);
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const m = OBJ.alarm_panel._xf(o);
        E.in.setAttribute("transform", `matrix(${m.map((v, i) => (i < 4 ? r3(v) : r1(v))).join(",")})`);
        E.S.forEach((Z, i) => {
          const sw = OBJ.alarm_panel._sw(o, i, t), up = sw.v ? sw.u : 1 - sw.u, ty = 102 - 18 * (2 * up - 1);
          const d = `M${r1(Z.x)},102 L${r1(Z.x + (up - 0.5) * 4)},${r1(ty)}`;
          Z.lev.setAttribute("d", d); Z.levC.setAttribute("d", d);
          const lit = sw.v && sw.u > 0.5; Z.lamp.setAttribute("fill", lit ? "#5dff7a" : "#22352a"); Z.lampH.setAttribute("opacity", lit ? r3(0.3 + 0.08 * Math.sin(t * 6 + i)) : 0);
        });
        const lv = inWin(o.live, t); E.live.setAttribute("fill", lv ? "#ff3b30" : "#4a1512"); E.liveH.setAttribute("opacity", lv ? r3(0.3 + 0.1 * Math.sin(t * 8)) : 0);
      },
    };

    // ================================================================ (6) bell_swing — the brass hand bell rung high in a dark gallery
    // { type: "bell_swing", x, y (the hand on the handle — the pivot), size? (px across the bell mouth; default 0.2 of a figure height at y), swing?:
    //   [[t0, t1]] (ringing), rate? (swings/s, 2), amp? (deg, 40), stop?: t (it stops DEAD mid-swing: held tilted, the rings die), hand?: true (a dim
    //   hand + forearm from above — the ringer unseen in the dark), arm? (deg of the forearm from straight up, 25), glint?: true (a gold glint at each
    //   swing end), rings?: true, halo? (0.35: a faint warm glow round it in the dark) }
    OBJ.bell_swing = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, gid = sid(id, "bh");
        const rg = el("radialGradient", { id: gid }, el("defs", {}, E.G)); el("stop", { offset: "0%", "stop-color": "#ffcf73", "stop-opacity": 0.8 }, rg); el("stop", { offset: "100%", "stop-color": "#ffcf73", "stop-opacity": 0 }, rg);
        E.halo = el("circle", { r: 60, fill: `url(#${gid})`, opacity: 0 }, E.G);
        E.R = o.rings === false ? null : ringsOf(E.G, { x: o.x, y: o.y, scale: 1, color: "#fff3c4" });
        E.sw = el("g", {}, E.G);
        if (o.hand !== false) {
          E.arm = el("g", {}, E.sw);
          el("path", { d: "M0,0 L-5,-60 L5,-62 L6,0 Z", fill: "#2a2c30", stroke: INK, "stroke-width": 1.5, "stroke-linejoin": "round" }, E.arm);
          el("ellipse", { cx: 0, cy: 0, rx: 6.5, ry: 5.5, fill: "#3a3c40", stroke: INK, "stroke-width": 1.4 }, E.arm);
        }
        const B = el("g", {}, E.sw); E.bell = B;
        el("path", { d: "M-2.6,-2 L2.6,-2 L3,14 L-3,14 Z", fill: "#7a4a24", stroke: INK, "stroke-width": 1.4, "stroke-linejoin": "round" }, B); // wooden handle
        el("path", { d: "M-3.6,14 L3.6,14 L3,17 L-3,17 Z", fill: "#b8862c", stroke: INK, "stroke-width": 1 }, B);
        el("path", { d: "M-5,17 C-9,18 -10,24 -11,30 C-12,36 -15,40 -17,42 L17,42 C15,40 12,36 11,30 C10,24 9,18 5,17 Z", fill: "#d8a338", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, B);
        el("path", { d: "M-4,21 C-7,26 -8,32 -10,37", fill: "none", stroke: "#ffe7a6", "stroke-width": 2, "stroke-linecap": "round", opacity: 0.85 }, B);
        el("path", { d: "M-17,42 L17,42", stroke: "#8c6118", "stroke-width": 2.4 }, B);
        E.clap = el("circle", { cx: 0, cy: 44, r: 3, fill: "#6b4c1c", stroke: INK, "stroke-width": 1 }, B);
        E.gl = el("path", { d: "M0,-7 L1.6,-1.6 L7,0 L1.6,1.6 L0,7 L-1.6,1.6 L-7,0 L-1.6,-1.6 Z", fill: "#fffbe6", opacity: 0 }, E.G);
        return E;
      },
      draw(E, o, t, on, S0) {
        const S = o._stage || S0;
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const k = (o.size ?? 0.2 * 100 * sAt(S, o, o.x, o.y + 300)) / 34;
        let ang = 0, ringing = false;
        const sw = (o.swing || []).filter((w) => t >= w[0]).pop();
        if (sw) {
          const tEnd = o.stop != null && o.stop >= sw[0] && o.stop < (sw[1] ?? 1e9) ? o.stop : sw[1] ?? 1e9, tt = Math.min(t, tEnd) - sw[0];
          const env = clamp(tt / 0.3, 0, 1);
          ang = (o.amp ?? 40) * env * Math.sin(tt * (o.rate ?? 2) * Math.PI);
          if (t > tEnd && tEnd === (sw[1] ?? 1e9) && o.stop == null) ang *= Math.exp(-(t - tEnd) * 3);
          ringing = t < tEnd;
        }
        const arm = (o.arm ?? 25);
        E.sw.setAttribute("transform", `translate(${pp([o.x, o.y])}) scale(${r3(k)})`);
        if (E.arm) E.arm.setAttribute("transform", `rotate(${r1(180 + arm + ang * 0.25)})`);
        E.bell.setAttribute("transform", `rotate(${r1(ang)})`);
        E.clap.setAttribute("cx", r1(ringing ? -Math.sin(t * (o.rate ?? 2) * Math.PI) * 9 : ang * -0.15));
        const bx = o.x + Math.sin(-ang * D2R) * 30 * k, by = o.y + Math.cos(ang * D2R) * 30 * k;
        E.halo.setAttribute("cx", r1(bx)); E.halo.setAttribute("cy", r1(by)); E.halo.setAttribute("r", r1(70 * k)); E.halo.setAttribute("opacity", r3((o.halo ?? 0.35) * (ringing ? 1 : 0.7)));
        if (E.R) drawRings(E.R, t, ringing, bx, by, [[-1e9, 1e9]], k * 1.1);
        const peak = ringing && Math.abs(Math.cos(((Math.min(t, 1e9) - (sw ? sw[0] : 0)) * (o.rate ?? 2)) * Math.PI)) < 0.25;
        E.gl.setAttribute("transform", `translate(${pp([bx - 12 * k, by + 6 * k])}) scale(${r3(k * 1.2)})`);
        E.gl.setAttribute("opacity", o.glint === false ? 0 : peak ? 0.95 : 0);
      },
    };

    // ================================================================ (7) lit_window — a glowing window (the one in the Parade at nine): light level
    // keys, a stooped shadow crossing behind the glass, a card sign in it, and riding on a falling plate_drop piece ("the last thing to fall,
    // still lit").
    // { type: "lit_window", quad: [tl, tr, br, bl] (the glass) | x, y, w, h (box), color? ("#ffc56a"), dark? ("#1b2029": the glass unlit), level?: [[t, 0..1]]
    //   (light level; default 1), fill? (0.3: how much the lit colour covers the glass — keep low over a window PAINTED lit, 0.9 for a dark
    //   window lighting up), flicker? (0.04), halo? (1), shadow?: { at, dur? (2.6), dir? (1: left → right), h? (0.75 of the glass height), stoop?:
    //   true } | [{ … }], sign?: { text ("OPEN 9 TO 9"), v? (0.7: its middle, down the glass), w? (0.5 of the glass width) }, ride?: { obj, pt } (moves
    //   with that object's point — a plate_drop piece corner "tl" / "p2:tl": the window keeps its offset from where the point was at the start) }
    OBJ.lit_window = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, gid = sid(id, "lw"), cid = sid(id, "lc"), defs = el("defs", {}, E.G);
        const rg = el("radialGradient", { id: gid }, defs); el("stop", { offset: "0%", "stop-color": o.color || "#ffc56a", "stop-opacity": 0.55 }, rg); el("stop", { offset: "100%", "stop-color": o.color || "#ffc56a", "stop-opacity": 0 }, rg);
        const Q = o.quad || [[o.x, o.y], [o.x + o.w, o.y], [o.x + o.w, o.y + o.h], [o.x, o.y + o.h]]; E.Q = Q;
        E.mv = el("g", {}, E.G);
        E.halo = el("ellipse", { fill: `url(#${gid})`, opacity: 0 }, E.mv);
        E.glass = el("polygon", { points: Q.map(pp).join(" "), fill: o.dark || "#1b2029", opacity: 0 }, E.mv);
        E.lit = el("polygon", { points: Q.map(pp).join(" "), fill: o.color || "#ffc56a", opacity: 0 }, E.mv);
        el("polygon", { points: Q.map(pp).join(" ") }, el("clipPath", { id: cid }, defs));
        const inner = el("g", { "clip-path": `url(#${cid})` }, E.mv);
        const cx = (Q[0][0] + Q[1][0] + Q[2][0] + Q[3][0]) / 4, cy = (Q[0][1] + Q[1][1] + Q[2][1] + Q[3][1]) / 4, Wd = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), Hd = Math.hypot(Q[3][0] - Q[0][0], Q[3][1] - Q[0][1]);
        Object.assign(E, { cx, cy, Wd, Hd });
        E.core = el("ellipse", { cx, cy, rx: Wd * 0.42, ry: Hd * 0.38, fill: "#fff3d0", opacity: 0, style: "filter:blur(6px)" }, inner);
        E.sh = el("path", { fill: "#2a1c10", opacity: 0 }, inner);
        if (o.sign) {
          const sw = (o.sign.w ?? 0.5) * Wd, sh = sw * 0.42, sy = Q[0][1] + (o.sign.v ?? 0.7) * Hd;
          E.sign = el("g", {}, E.mv);
          el("rect", { x: cx - sw / 2, y: sy - sh / 2, width: sw, height: sh, fill: "#efe6cf", stroke: INK, "stroke-width": Math.max(0.8, sw * 0.012), transform: `rotate(-3 ${cx} ${sy})` }, E.sign);
          const tx = el("text", { x: cx, y: sy + sh * 0.14, "font-size": sh * 0.42, fill: "#2a2622", "font-family": "League Gothic, Impact, sans-serif", "text-anchor": "middle", transform: `rotate(-3 ${cx} ${sy})` }, E.sign);
          tx.textContent = o.sign.text || "OPEN 9 TO 9";
        }
        return E;
      },
      draw(E, o, t, on, S0) {
        const S = o._stage || S0;
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        let dx = 0, dy = 0;
        if (o.ride && S && OBJ.__point) { const p = OBJ.__point(S, o.ride.obj, o.ride.pt, t); if (p) { if (!E.p0) E.p0 = OBJ.__point(S, o.ride.obj, o.ride.pt, -1e6) || p; dx = p[0] - E.p0[0]; dy = p[1] - E.p0[1]; } }
        E.mv.setAttribute("transform", `translate(${r1(dx)},${r1(dy)})`);
        const lv = clamp(kv(o.level, t, 1), 0, 1); E.glass.setAttribute("opacity", o.level != null ? r3(1 - lv) : 0); const fl = 1 + (o.flicker ?? 0.04) * (Math.sin(t * 17.3) * 0.6 + Math.sin(t * 41.1) * 0.4), L = clamp(lv * fl, 0, 1.1);
        E.lit.setAttribute("opacity", r3(Math.min(1, L * (o.fill ?? 0.3))));
        E.core.setAttribute("opacity", r3(L * 0.18 * (o.fill ?? 0.3) / 0.3));
        E.halo.setAttribute("cx", r1(E.cx)); E.halo.setAttribute("cy", r1(E.cy)); E.halo.setAttribute("rx", r1(E.Wd * 1.9)); E.halo.setAttribute("ry", r1(E.Hd * 1.7)); E.halo.setAttribute("opacity", r3(L * (o.halo ?? 1)));
        if (E.sign) E.sign.setAttribute("opacity", 1);
        const SH = o.shadow ? (Array.isArray(o.shadow) ? o.shadow : [o.shadow]) : [];
        let d = "", op = 0;
        for (const sh of SH) {
          const u = (t - sh.at) / (sh.dur ?? 2.6); if (u < 0 || u > 1) continue;
          const dir = sh.dir ?? 1, hh = (sh.h ?? 0.75) * E.Hd, x = E.cx + dir * (u - 0.5) * (E.Wd * 1.6), base = E.cy + E.Hd / 2 + 4, k = hh / 100, bob = Math.sin(u * 22) * 2 * k, lean = sh.stoop === false ? 0 : 16 * dir;
          const hx = x + lean * k, hy = base - 86 * k + bob;
          d = `M${pp([x - 20 * k, base])} C${pp([x - 22 * k, base - 50 * k])} ${pp([x - 8 * k + lean * k * 0.5, base - 70 * k + bob])} ${pp([hx - 6 * k, hy + 14 * k])} L${pp([hx + 8 * k, hy + 16 * k])} C${pp([x + 22 * k + lean * k * 0.6, base - 60 * k + bob])} ${pp([x + 24 * k, base - 30 * k])} ${pp([x + 22 * k, base])} Z ` +
            `M${pp([hx - 11 * k, hy])} A${r1(11 * k)},${r1(12 * k)} 0 1,0 ${pp([hx + 11 * k, hy])} A${r1(11 * k)},${r1(12 * k)} 0 1,0 ${pp([hx - 11 * k, hy])} Z`;
          op = 0.62 * L * clamp(Math.min(u, 1 - u) / 0.06, 0, 1);
        }
        E.sh.setAttribute("d", d); E.sh.setAttribute("opacity", r3(op));
      },
    };

    // ================================================================ (8) tent — a pitched dome tent on a shop floor; rips torn open by a wild swing
    // { type: "tent", x, y (the middle of its front foot), w? (m, 2.2), h? (m, 1.25), color? ("#3f8a4f"; orange "#e07b2a", grey "#9aa3a8"), s?, door?: true
    //   (the zip door panel), rip?: [{ at, u? (−1..1 across, 0), v? (0..1 up, 0.5), len? (0.45 of h), angle? (deg, −60) }] (a slash tears open: a dark
    //   gap opens, a flap of cloth drops and flutters), sag?: [[t, 0..1]] (a pole snapped: it slumps), shake?: [[t, dur]] (knocked), paint?: false (only
    //   the rips — over a tent painted on the plate: give its x, y, w, h to match), z?, layer? } — sorted with the actors at its foot.
    OBJ.tent = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), col: o.color || "#3f8a4f" };
        E.body = el("g", {}, E.G);
        if (o.paint !== false) {
          E.sh = el("ellipse", { fill: "#000", opacity: 0.2 }, E.body);
          E.dome = el("path", { fill: E.col, stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.body);
          E.seam = el("path", { fill: "none", stroke: shadeHex(E.col, 0.65), "stroke-width": 1.4 }, E.body);
          E.door = o.door === false ? null : el("path", { fill: shadeHex(E.col, 0.72), stroke: INK, "stroke-width": 1.4, "stroke-linejoin": "round" }, E.body);
          E.zip = o.door === false ? null : el("path", { fill: "none", stroke: shadeHex(E.col, 0.45), "stroke-width": 1, "stroke-dasharray": "2 2" }, E.body);
        }
        E.R = (o.rip || []).map(() => ({ gap: el("path", { fill: "#141210", opacity: 0 }, E.body), flap: el("path", { fill: shadeHex(E.col, 0.85), stroke: INK, "stroke-width": 1.4, "stroke-linejoin": "round", opacity: 0 }, E.body) }));
        return E;
      },
      draw(E, o, t, on, S0) {
        const S = o._stage || S0; if (S && !o.front) { if (o._z == null) hid(o, "_z", o.z ?? o.y); adopt(E, o, S); }
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const s = sAt(S, o, o.x, o.y), m = PXM(s), W = (o.w ?? 2.2) * m, H0 = (o.h ?? 1.25) * m, sag = clamp(kv(o.sag, t, 0), 0, 1);
        let jx = 0; for (const [a, d] of o.shake || []) if (t >= a && t < a + (d ?? 0.6)) jx += Math.sin((t - a) * 40) * 3 * s * (1 - (t - a) / (d ?? 0.6));
        const H = H0 * (1 - 0.55 * sag), x = o.x + jx, y = o.y, bulge = 1 + 0.12 * sag;
        const dome = (u) => { const a = Math.acos(clamp(u, -1, 1)); return [x + u * W / 2 * bulge * (1 - 0.15 * (1 - Math.abs(u))), y - Math.sin(a) * H]; };
        if (E.dome) {
          let d = `M${pp([x - W / 2 * bulge, y])}`; for (let i = 0; i <= 20; i++) { const u = -1 + (2 * i) / 20; d += ` L${pp(dome(u))}`; } d += " Z";
          E.dome.setAttribute("d", d);
          E.sh.setAttribute("cx", r1(x)); E.sh.setAttribute("cy", r1(y + 2)); E.sh.setAttribute("rx", r1(W * 0.58)); E.sh.setAttribute("ry", r1(W * 0.07));
          E.seam.setAttribute("d", `M${pp([x - W * 0.36, y])} Q${pp([x - W * 0.08, y - H * 1.25])} ${pp([x + W * 0.3, y - H * 0.2])} M${pp([x + W * 0.36, y])} Q${pp([x + W * 0.08, y - H * 1.25])} ${pp([x - W * 0.3, y - H * 0.2])}`);
          if (E.door) { const dw = W * 0.2, dh = H * 0.72; E.door.setAttribute("d", `M${pp([x - dw, y])} Q${pp([x - dw, y - dh])} ${pp([x, y - dh])} Q${pp([x + dw, y - dh])} ${pp([x + dw, y])} Z`); E.zip.setAttribute("d", `M${pp([x, y - dh])} L${pp([x, y])}`); }
        }
        (o.rip || []).forEach((R, i) => {
          const P = E.R[i], u = clamp((t - R.at) / 0.12, 0, 1);
          if (t < R.at) { P.gap.setAttribute("opacity", 0); P.flap.setAttribute("opacity", 0); return; }
          const cx = x + (R.u ?? 0) * W * 0.35, cy = y - (R.v ?? 0.5) * H, L = (R.len ?? 0.45) * H0 * u, an = (R.angle ?? -60) * D2R, ex = Math.cos(an) * L / 2, ey = Math.sin(an) * L / 2, op = L * 0.16;
          const nx = -Math.sin(an) * op, ny = Math.cos(an) * op;
          P.gap.setAttribute("d", `M${pp([cx - ex, cy - ey])} Q${pp([cx + nx, cy + ny])} ${pp([cx + ex, cy + ey])} Q${pp([cx - nx * 0.4, cy - ny * 0.4])} ${pp([cx - ex, cy - ey])} Z`);
          P.gap.setAttribute("opacity", 0.92);
          const fl = Math.sin((t - R.at) * 9) * 0.15 * Math.exp(-(t - R.at) * 0.6), drop = L * 0.55 * u;
          P.flap.setAttribute("d", `M${pp([cx - ex * 0.2, cy - ey * 0.2])} L${pp([cx + ex, cy + ey])} L${pp([cx + ex * 0.6 + nx + drop * fl, cy + ey * 0.6 + drop])} Z`);
          P.flap.setAttribute("opacity", 1);
        });
      },
    };

    // ================================================================ (9) binocular_view — the round double-tube POV through binoculars, natural colour
    // { type: "binocular_view", at?, until?, r? (520), gap? (560), tubes? (2), rim? ("#d9d2bf"), sway? (px, 6: the hands' drift) } — nvg_view's
    // tube mask without the green: the picture keeps its colours; a slow hand-held drift of the mask.
    if (OBJ.nvg_view && !OBJ.binocular_view) {
      const nv = OBJ.nvg_view;
      OBJ.binocular_view = {
        make: (g, o, id) => { const o2 = { ...o, grain: 0, bloom: false, flip: false, tint: o.rim || "#d9d2bf", r: o.r ?? 520, gap: o.gap ?? 560 }; const E = nv.make(g, o2, id); E._o2 = o2; return E; },
        draw: (E, o, t, on, S) => {
          nv.draw(E, E._o2, t, on, S);
          try { const cam = E.S && E.S.cam; if (cam && cam.style) cam.style.filter = E.f0 || ""; } catch (e) { /* validator DOM */ }
          const sw = o.sway ?? 6; try { E.svg.setAttribute("transform", `translate(${r1(Math.sin(t * 0.9) * sw)},${r1(Math.cos(t * 0.7) * sw * 0.6)})`); } catch (e) { /* */ }
          if (E.fall) E.fall.setAttribute("opacity", 0.35);
        },
      };
    }

    // ================================================================ (10) crowds: `contagion` (the run spreads from member to member) and `pour_in`
    // (the dead come OUT through a door / gap toward us, one after another)
    // crowd `contagion: { at, from: [x, y] (where the first runner is at `at`), react? (s, 0.3: each one's reaction lag), speed? (px/s the run travels
    //   across the gap between two of them, 1400), sight? (px, 560: one only catches it from a runner, or the first point, this close), jitter? (s, 0.12) }`
    //   — every `move` phase of the crowd starts for each member when the run reaches it (its own delay): write the run as a phase `{ at, behavior:
    //   "move", go: { to, dur, gait: "run" } }` with the same `at`. Members the run never reaches (none within `sight`) never start it.
    // crowd `pour_in: { from: [x, y] (the floor point in the door / gap), at? (0), gap? (s between two, 0.2), speed? (px/s, 360), gait? ("run"),
    //   fade? (s, 0.35), order? ("near": the spot nearest the door first | "far" | "random") }` — each member waits unseen behind the door, comes
    //   out at its turn (fading in), runs to its own spot in the crowd's `area` and then does the crowd's behaviour / phases (keep `move` phases
    //   for after the last one is out).
    function contagionDelays(C, members) {
      const K = C.contagion, at = K.at ?? 0, P = members.map((m) => { const s = crowdState(C, m, at - 0.001); return [s.x, s.y]; });
      const n = P.length, T = new Array(n).fill(Infinity), sight = K.sight ?? 560, sp = K.speed ?? 1400, rc = K.react ?? 0.3, done = new Array(n).fill(false);
      const jit = (i) => (K.jitter ?? 0.12) * rnd(i * 7.31 + (C.seed ?? 0));
      const f = K.from || P[0];
      for (let i = 0; i < n; i++) { const d = Math.hypot(P[i][0] - f[0], P[i][1] - f[1]); if (d <= sight) T[i] = rc + d / sp + jit(i); }
      for (let it = 0; it < n; it++) {
        let b = -1; for (let i = 0; i < n; i++) if (!done[i] && T[i] < Infinity && (b < 0 || T[i] < T[b])) b = i;
        if (b < 0) break; done[b] = true;
        for (let i = 0; i < n; i++) if (!done[i]) { const d = Math.hypot(P[i][0] - P[b][0], P[i][1] - P[b][1]); if (d <= sight) T[i] = Math.min(T[i], T[b] + rc + d / sp + jit(i)); }
      }
      return T;
    }
    function pourTimes(C, members) {
      const Pi = C.pour_in, f = Pi.from, at = Pi.at ?? 0, gap = Pi.gap ?? 0.2, sp = Pi.speed ?? 360;
      const key = members.map((m, i) => { const d = Math.hypot(m.x - f[0], m.y - f[1]); return Pi.order === "far" ? -d : Pi.order === "random" ? rnd(i * 3.7 + 1) : d; });
      const idx = key.map((k, i) => [k, i]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), out = new Array(members.length);
      idx.forEach((i, r) => { const m = members[i], d = Math.hypot(m.x - f[0], m.y - f[1]); out[i] = { t0: at + r * gap + rnd(i * 5.1) * gap * 0.3, dur: Math.max(0.2, d / sp) }; });
      return out;
    }
    function drawPourIn(C, m, mi, tz, plate, z) {
      const Pi = C.pour_in, q = C._pi19 && C._pi19[mi]; if (!q) return null;
      const a = tz - q.t0;
      if (a >= q.dur) { if (m._piH) { m.F.g.setAttribute("opacity", 1); m._piH = false; } return null; }
      if (a < 0) { m.F.g.setAttribute("opacity", 0); m._piH = true; m.cy = Pi.from[1]; return true; }
      const u = a / q.dur, x = lerp(Pi.from[0], m.x, u), y = lerp(Pi.from[1], m.y, u), ms = scaleAt(plate, y, x, C.ground) * (C.scale || 1);
      const gait = Pi.gait || "run", G = GAIT[gait] || GAIT.run, pose = CYCLE[G.cyc](Math.hypot(x - Pi.from[0], y - Pi.from[1]) / strideAt(gait, ms) + m.ph);
      const fd = Pi.fade ?? 0.35; m.F.g.setAttribute("opacity", r3(clamp(a / fd, 0, 1))); m._piH = true;
      m.cy = y;
      draw(m.F, { x, y, s: ms, face: m.x >= Pi.from[0] ? 1 : -1, pose, expr: z ? "zombie" : "scared", t: tz, noShadow: false });
      return true;
    }
    function mount19(S) {
      for (const cw of S.crowds || []) {
        const C = cw.C; if (C.kind === "animal" || (!C.contagion && !C.pour_in)) continue;
        if (C.contagion) { const T = contagionDelays(C, cw.m); cw.m.forEach((m, i) => { m.delay = (m.delay || 0) + (Number.isFinite(T[i]) ? T[i] : 1e6); }); }
        if (C.pour_in) {
          hid(C, "_pi19", pourTimes(C, cw.m));
          const prev = C._e25;
          C._e25 = (C2, m, mi, tz, plate, z) => { const r = drawPourIn(C2, m, mi, tz, plate, z); if (r === true) return true; return prev ? prev(C2, m, mi, tz, plate, z) : null; };
        }
      }
    }
    HOOKS.onMount("e019_b", { post: mount19 });

    // ================================================================ (11) VEH dozer — the yellow crawler bulldozer (side view): steel tracks, a front
    // blade on push arms, the engine hood with its exhaust stack, the cab with a roll cage at the back, a ripper on the rear.
    // { type: "vehicle", kind: "dozer", color? ("#e8b324"), … every vehicle key (moves, run,
    //   face, lights, s) } — ≈ 5 m long over the blade (290 units), 3.1 m to the cab roof. Seat `driver` (in the cab), `step` (standing on the track
    //   by the cab door). Points (rope / cable ends `{ obj, pt }`): `hitch` (the ripper's drawbar at the back — the steel ropes), `blade`, `stack`.
    if (!VEH.dozer) {
      VEH.dozer = { L: 290, color: "#e8b324", wheels: [], seats: { driver: [-58, -96], step: [-30, -38] }, front: ["step"], seatPose: { step: "stand" },
        body: "M-108,-36 L114,-36 L116,-78 L104,-86 L-14,-88 L-18,-170 L-104,-170 L-108,-36 Z",
        glass: "M-96,-160 L-28,-160 L-26,-98 L-96,-98 Z",
        extra: [
          ["M-116,0 L110,0 Q126,0 126,-17 Q126,-36 106,-36 L-114,-36 Q-132,-36 -132,-17 Q-132,0 -116,0 Z", "#2b2d2f"],
          ["M-112,-8 L106,-8 M-112,-28 L106,-28", "none"],
          ["M-98,-14 a8,8 0 1,0 16,0 a8,8 0 1,0 -16,0 M-62,-14 a8,8 0 1,0 16,0 a8,8 0 1,0 -16,0 M-26,-14 a8,8 0 1,0 16,0 a8,8 0 1,0 -16,0 M10,-14 a8,8 0 1,0 16,0 a8,8 0 1,0 -16,0 M46,-14 a8,8 0 1,0 16,0 a8,8 0 1,0 -16,0 M84,-17 a12,12 0 1,0 24,0 a12,12 0 1,0 -24,0 M-128,-20 a13,13 0 1,0 26,0 a13,13 0 1,0 -26,0", "#5a5e62"],
          ["M-108,-36 L114,-36 L115,-48 L-108,-48 Z", "shade"],
          ["M126,-2 L152,-2 Q140,-46 154,-90 L136,-92 Q122,-46 126,-2 Z", "#d39a16"],
          ["M124,-2 L154,-2 L154,4 L124,4 Z", "#3a3d40"],
          ["M-12,-96 L100,-90", "none"],
          ["M-120,-176 L-10,-176 L-10,-168 L-120,-168 Z", "#e8b324"],
          ["M-104,-170 L-100,-170 L-100,-90 L-104,-90 Z M-22,-170 L-18,-170 L-18,-90 L-22,-90 Z", "#3a3d40"],
          ["M58,-86 L58,-122 L66,-122 L66,-86 Z", "#2b2d2f"],
          ["M78,-80 L78,-42 M90,-80 L90,-42 M102,-80 L102,-42", "none"],
          ["M30,-40 L128,-24 L128,-14 L30,-30 Z", "#3a3d40"],
          ["M-108,-56 L-142,-52 L-146,-6 L-138,-6 L-134,-42 L-108,-44 Z", "#4a4e52"],
          ["M-8,-88 L-8,-60 L-14,-60", "none"],
        ],
        light: [112, -70], exhaust: [62, -124],
        points: { hitch: [-142, -44], blade: [140, -40], stack: [62, -124] } };
      VEH.dozer.__e19 = true;
    }

    // ================================================================ (13) crowd_sea — a huge far crowd (fifty thousand on the square) as rows of
    // tiny bare figures to the horizon: one white round head + a short black body each (cheap: a few paths for thousands), bobbing; a surge
    // toward a point; arms up in panic; the dead (grey-green heads) spreading from the back and people going down under them (a head drops
    // out of sight — cartoon, no bite shown); gold balloon dots.
    // { type: "crowd_sea", quad: [farL, farR, nearR, nearL] (the ground it covers: far edge first), rows? (24), per? (people per row at the near
    //   edge, 70; the far rows hold more, thinner), size?: [far px, near px] (head-to-foot figure height; default from the plate's scale at the two
    //   edges), surge?: { at, to: [x, y], dist? (px at the near edge, 60), dur? (2.5) } (the mass leans and flows toward `to`, the far rows later),
    //   panic?: 0..1 | [[t, v]] (share with arms up, 0.25), bob? (1), dead?: { at, from: "far" | "near" | [x, y], speed? (rows/s, 1.5), share? (0.3 of
    //   the reached people turn grey-green), down? (0.25 of the reached go down: their head sinks into the crowd) }, balloons? (n gold dots above
    //   heads, 0), seed?, holes?: [[x, y, r]…] (no one there: a gap round the stage) } — drawn behind the actors (layer "back" default; `front`
    //   = over them). Use real crowds for the near rows (figures ≥ 30 px tall); crowd_sea for everything smaller.
    // M17 (owner 2026-11-19, H2-E038 0:40 "far too many white circles with black sticks, not people"; guide/set-pieces.md "crowd_sea, motion
    // 17"): the old sea packs `per` people per row whatever the figure size and draws every head outlined on one path, so a sea whose
    // figures are big (or many rows on a shallow quad) becomes a carpet of overlapping white rings over black stalks. At motion 17
    // (o._stage.m17) the sea is laid out by the figure size — rows ≥ 0.17 of a figure height apart (perspective: near rows further apart),
    // people ≥ 0.3 of a figure height apart, odd rows staggered — and drawn row by row, far to near, each member a person of the channel
    // look: head ≈ 1/5 of the height, a solid-colour garment (shirt / coat / dress), hair (short / long) or a cap on most, legs and arms; the
    // filled garments of a row hide the bodies of the rows behind (only heads + shoulders show). Depth: lines thin with the size, colours
    // fade toward a haze (night / dusk / day by the plate id, or `haze: "#rrggbb" | false`); figures under ~6 px become a soft mass band
    // with colour flecks (no outlined circles). Same fields, same motion (bob, panic arms, surge, the dead spreading, people going down,
    // balloons; the dead also get dirty, muted clothes). New optional fields: colors (garment palette), hair (hair palette), caps (cap
    // palette), haze, rowGap (0.17), space (0.3), facing: "away" (backs of heads: all hair) | "toward" (dot eyes on members ≥ 24 px).
    const SEA17 = (() => {
      const GARM = ["#3b6fb6", "#c8572e", "#e58a7a", "#7a4a2e", "#2f7a46", "#e9e4d6", "#d9a43a", "#8a3d6e", "#2c3442", "#6aa3d8", "#b8322c", "#5d6b3a"];
      const HAIR = ["#2a1d16", "#4a2f1e", "#6b4426", "#c9a45a", "#8c8a86", "#1b1b1d", "#8a3f1e"];
      const CAPS = ["#b8322c", "#2f5d8a", "#e0b13a", "#3c7a4f", "#f2f0ea"];
      const hx = (c) => /^#[0-9a-f]{6}$/i.test(String(c)) ? [1, 3, 5].map((i) => parseInt(String(c).slice(i, i + 2), 16)) : null;
      const mix = (a, b, k) => { const A = hx(a), B = hx(b); if (!A || !B || k <= 0.001) return a; return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * Math.min(1, k)).toString(16).padStart(2, "0")).join(""); };
      const hazeOf = (o, S) => (typeof o.haze === "string" ? o.haze : /night/i.test(String((S && S.plate) || "")) ? "#333c4a" : /dusk|dawn|sunset|evening/i.test(String((S && S.plate) || "")) ? "#6c6a78" : "#7c8590"); // lower contrast + cooler, never a light veil
      const circ = (x, y, r) => `M${r1(x - r)},${r1(y)}a${r1(r)},${r1(r)} 0 1,0 ${r1(2 * r)},0a${r1(r)},${r1(r)} 0 1,0 ${r1(-2 * r)},0`;
      const deadOf = (o, P, t) => { // the old sea's rule, unchanged: [dead, down 0..1]
        const D = o.dead; if (!D || t < D.at) return [false, 0];
        const R = o.rows ?? 24, reach = D.from === "near" ? 1 - P.v : Array.isArray(D.from) ? Math.hypot(P.x - D.from[0], P.y - D.from[1]) / 400 : P.v, rows = (t - D.at) * (D.speed ?? 1.5) / R;
        if (reach > rows) return [false, 0];
        const since = (rows - reach) * R / (D.speed ?? 1.5);
        if (P.w < (D.share ?? 0.3)) return [true, 0];
        if (P.w < (D.share ?? 0.3) + (D.down ?? 0.25)) return [false, clamp(since / 0.6, 0, 1)];
        return [false, 0];
      };
      function make(g, o, id) {
        const S = o._stage, [fL, fR, nR, nL] = o.quad, seed = hash(String(id) + ":" + (o.seed ?? 0));
        const sz0 = o.size ? o.size[0] : 100 * sAt(S, {}, (fL[0] + fR[0]) / 2, (fL[1] + fR[1]) / 2), sz1 = o.size ? o.size[1] : 100 * sAt(S, {}, (nL[0] + nR[0]) / 2, (nL[1] + nR[1]) / 2);
        const GA = o.colors || GARM, HA = o.hair || HAIR, CA = o.caps || CAPS, HZ = hazeOf(o, S), noHaze = o.haze === false;
        const depth = Math.max(1, Math.abs((nL[1] + nR[1]) / 2 - (fL[1] + fR[1]) / 2)), nearW = Math.max(1, Math.hypot(nR[0] - nL[0], nR[1] - nL[1]));
        const rowsQ = o.rows ?? 24, perQ = o.per ?? 70, sAv = Math.max(1, (sz0 + sz1) / 2);
        const gapU = Math.max(o.rowGap ?? 0.17, depth / rowsQ / sAv), dxU = Math.max(o.space ?? 0.3, nearW / (0.9 * perQ * Math.max(1, sz1)));
        const vs = []; for (let v = 1, k = 0; v >= -1e-6 && k < 300; k++) { vs.push(v); v -= gapU * Math.max(1, lerp(sz0, sz1, v)) / depth; }
        vs.reverse(); // far → near
        const E = { m17: true, G: el("g", {}, g), L: [], all: [], dense: gapU < 0.6 };
        let cur = null;
        vs.forEach((v, ri) => {
          const L = [lerp(fL[0], nL[0], v), lerp(fL[1], nL[1], v)], R = [lerp(fR[0], nR[0], v), lerp(fR[1], nR[1], v)], s = Math.max(1, lerp(sz0, sz1, v));
          const tier = s >= 14 ? 2 : s >= 6 ? 1 : 0, n = Math.max(3, Math.round(Math.hypot(R[0] - L[0], R[1] - L[1]) / (dxU * s))), stag = ((vs.length - 1 - ri) % 2) * 0.5;
          if (!cur || cur.tier !== tier || tier === 2 || cur.rows.length >= (tier === 1 ? 2 : 3)) { cur = { tier, rows: [], sSum: 0, sN: 0 }; E.L.push(cur); }
          const row = [];
          for (let i = 0; i < n; i++) {
            const q = rnd(seed % 1000 + ri * 131.7 + i * 7.31), u = (i + 0.25 + stag + (q - 0.5) * 0.7) / n;
            if (u < 0 || u > 1) continue;
            const x = lerp(L[0], R[0], u), y = lerp(L[1], R[1], u) + (rnd(q * 91) - 0.5) * s * Math.min(0.9 * gapU, 0.3); // loose rows, never past the next row
            if ((o.holes || []).some(([hx0, hy, hr]) => Math.hypot(x - hx0, (y - hy) * 2) < hr)) continue;
            const hk = rnd(q * 41.7), gk = rnd(q * 61.1);
            const P = { x, y, sz: s, v, q, w: rnd(q * 17.3), k: E.all.length, g: Math.floor(rnd(q * 29.1) * GA.length) % GA.length,
              hair: hk < 0.12 ? 0 : hk < 0.6 ? 1 : hk < 0.8 ? 2 : 3, hc: Math.floor(rnd(q * 53.3) * HA.length) % HA.length, cc: Math.floor(rnd(q * 71.9) * CA.length) % CA.length,
              coat: gk < 0.58 ? 0 : gk < 0.84 ? 1 : 2, side: rnd(q * 83.3) < 0.5 ? -1 : 1, gap: dxU * s };
            row.push(P); E.all.push(P);
          }
          cur.rows.push(row); cur.sSum += s; cur.sN++;
        });
        const INKC = INK, HEAD = "#fbfaf6", ZH = "#9fb08f";
        for (const Ly of E.L) {
          const s = Ly.sSum / Math.max(1, Ly.sN), hz = noHaze ? 0 : 0.62 * clamp(1 - s / 26, 0, 1), ink = mix(INKC, HZ, hz * 0.75), t = Ly.tier;
          const lw = Math.max(t === 2 ? 0.55 : 0.4, s * 0.026), ow = Math.max(0.35, s * 0.015);
          Ly.G = el("g", {}, E.G);
          Ly.mass = t === 0 && E.dense ? el("path", { fill: mix(mix("#3a3434", HZ, 0.15), HZ, hz * 0.8), stroke: "none" }, Ly.G) : null;
          Ly.legs = el("path", { fill: "none", stroke: ink, "stroke-width": r2(t ? lw : Math.max(0.45, s * 0.07)), "stroke-linecap": "round" }, Ly.G);
          const used = (f) => [...new Set(Ly.rows.flat().map(f))];
          Ly.gar = {}; const gA = (c) => (t ? { fill: c, stroke: ink, "stroke-width": r2(ow), "stroke-linejoin": "round" } : { fill: c });
          for (const gi of used((P) => P.g)) { Ly.gar[gi] = el("path", gA(mix(GA[gi], HZ, hz)), Ly.G); if (o.dead) Ly.gar["d" + gi] = el("path", gA(mix(mix(GA[gi], "#4a4d45", 0.5), HZ, hz)), Ly.G); } // the dead: dirty, muted clothes
          Ly.arms = el("path", { fill: "none", stroke: ink, "stroke-width": r2(Math.max(0.4, lw * 0.85)), "stroke-linecap": "round" }, Ly.G);
          Ly.lh = {}; if (t === 2) for (const c of used((P) => (P.hair === 2 ? P.hc : -1)).filter((c) => c >= 0)) Ly.lh[c] = el("path", { fill: mix(HA[c], HZ, hz), stroke: ink, "stroke-width": r2(ow) }, Ly.G);
          Ly.head = el("path", t ? { fill: mix(HEAD, HZ, hz), stroke: ink, "stroke-width": r2(ow) } : { fill: mix(HEAD, HZ, hz * 1.1) }, Ly.G);
          Ly.zh = el("path", t ? { fill: mix(ZH, HZ, hz * 0.6), stroke: ink, "stroke-width": r2(ow) } : { fill: mix(ZH, HZ, hz * 0.7) }, Ly.G); // the grey-green heads stay the read of a herd
          Ly.top = {};
          for (const c of used((P) => (P.hair === 1 || P.hair === 2 ? "h" + P.hc : P.hair === 3 ? "c" + P.cc : ""))) if (c) { const col = c[0] === "h" ? HA[+c.slice(1)] : CA[+c.slice(1)]; Ly.top[c] = el("path", t === 2 ? { fill: mix(col, HZ, hz), stroke: ink, "stroke-width": r2(ow * 0.8), "stroke-linejoin": "round" } : { fill: mix(col, HZ, hz) }, Ly.G); }
          Ly.eyes = o.facing === "toward" && t === 2 ? el("path", { fill: ink }, Ly.G) : null; // dot eyes on the big near rows
        }
        E.bal = el("path", { fill: GOLD, stroke: INK, "stroke-width": 0.6 }, E.G);
        E.str = el("path", { fill: "none", stroke: INK, "stroke-width": 0.5, opacity: 0.7 }, E.G);
        return E;
      }
      function draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const pan = clamp(kv(o.panic, t, 0.25), 0, 1), su = o.surge, nB = o.balloons ?? 0, every = Math.max(1, Math.round(E.all.length / Math.max(1, nB)));
        let bl = "", st = "";
        for (const Ly of E.L) {
          const T = Ly.tier, D = { legs: "", arms: "", head: "", zh: "", mass: "", eyes: "", gar: {}, lh: {}, top: {} };
          const add = (m, k, s) => { m[k] = (m[k] || "") + s; };
          for (const row of Ly.rows) {
            let band = [], last = null;
            const flush = () => { if (band.length > 1) { const a = band, b = a.map((p) => p).reverse(); D.mass += "M" + a.map((p) => `${r1(p[0])},${r1(p[1])}`).join("L") + "L" + b.map((p) => `${r1(p[0])},${r1(p[2])}`).join("L") + "Z"; } band = []; };
            for (const P of row) {
              let x = P.x, y = P.y; const s = P.sz;
              if (su) { const lag = (1 - P.v) * 0.9 + P.w * 0.3, u = smooth(clamp((t - su.at - lag) / (su.dur ?? 2.5), 0, 1)), dx = su.to[0] - x, dy = su.to[1] - y, L = Math.hypot(dx, dy) || 1, d = (su.dist ?? 60) * (s / 60) * u; x += (dx / L) * d; y += (dy / L) * d * 0.5; }
              const bob = Math.sin(t * (3 + P.w * 2) + P.k) * s * 0.025 * (o.bob ?? 1) * (1 + pan);
              const [dead, down] = deadOf(o, P, t);
              if (down >= 1) { if (T === 0) flush(); continue; }
              const yy = y + down * s * 0.6 + bob, top = yy - s, hr = s * 0.1, hc = top + hr, ys = top + 0.235 * s, hip = top + 0.56 * s;
              const up = dead ? 0.6 : P.q < pan ? 1 : 0;
              const sw2 = 0.085 * s, [ye, w2] = P.coat === 0 ? [top + 0.58 * s, 0.08 * s] : P.coat === 1 ? [top + 0.74 * s, 0.095 * s] : [top + 0.8 * s, 0.13 * s];
              if (T === 0) {
                if (last && Math.abs(x - last) > P.gap * 2.2) flush();
                if (Ly.mass) { band.push([x - P.gap * 0.5, ys + 0.02 * s, top + 0.62 * s], [x + P.gap * 0.5, ys + 0.02 * s, top + 0.62 * s]); last = x; }
                D.legs += `M${r1(x)},${r1(top + 0.56 * s)}L${r1(x)},${r1(yy)}`;
                add(D.gar, (dead && o.dead ? "d" : "") + P.g,`M${r1(x - sw2)},${r1(ys)}L${r1(x + sw2)},${r1(ys)}L${r1(x + w2)},${r1(ye)}L${r1(x - w2)},${r1(ye)}Z`);
              } else {
                D.legs += T === 2 ? `M${r1(x - 0.025 * s)},${r1(hip)}L${r1(x - 0.055 * s)},${r1(yy)}M${r1(x + 0.025 * s)},${r1(hip)}L${r1(x + 0.055 * s)},${r1(yy)}M${r1(x)},${r1(top + 0.19 * s)}L${r1(x)},${r1(ys + 0.02 * s)}` : `M${r1(x)},${r1(hip)}L${r1(x)},${r1(yy)}`;
                add(D.gar, (dead && o.dead ? "d" : "") + P.g,T === 2
                  ? `M${r1(x - sw2)},${r1(ys + 0.035 * s)}Q${r1(x - sw2)},${r1(ys)} ${r1(x - 0.04 * s)},${r1(ys)}L${r1(x + 0.04 * s)},${r1(ys)}Q${r1(x + sw2)},${r1(ys)} ${r1(x + sw2)},${r1(ys + 0.035 * s)}L${r1(x + w2)},${r1(ye)}L${r1(x - w2)},${r1(ye)}Z`
                  : `M${r1(x - sw2)},${r1(ys)}L${r1(x + sw2)},${r1(ys)}L${r1(x + w2)},${r1(ye)}L${r1(x - w2)},${r1(ye)}Z`);
                if (!up && T === 2) D.arms += `M${r1(x - sw2 * 0.9)},${r1(ys + 0.04 * s)}L${r1(x - 0.12 * s)},${r1(ys + 0.3 * s)}M${r1(x + sw2 * 0.9)},${r1(ys + 0.04 * s)}L${r1(x + 0.12 * s)},${r1(ys + 0.3 * s)}`;
              }
              if (up) { const a = Math.sin(t * 9 + P.k) * s * 0.05; D.arms += `M${r1(x - 0.06 * s)},${r1(ys + 0.03 * s)}l${r1(-0.12 * s + a)},${r1(-0.27 * s * up)}M${r1(x + 0.06 * s)},${r1(ys + 0.03 * s)}l${r1(0.12 * s - a)},${r1(-0.27 * s * up)}`; }
              if (T === 2 && P.hair === 2 && !dead) add(D.lh, P.hc, `M${r1(x - 1.12 * hr)},${r1(hc)}L${r1(x - 1.12 * hr)},${r1(ys + 0.09 * s)}L${r1(x + 1.12 * hr)},${r1(ys + 0.09 * s)}L${r1(x + 1.12 * hr)},${r1(hc)}Z`);
              if (dead) D.zh += circ(x, hc, hr); else D.head += circ(x, hc, hr);
              if (P.hair && !dead) {
                const R = hr * 1.07, key = P.hair === 3 ? "c" + P.cc : "h" + P.hc, lo = P.hair === 3 ? hc - 0.05 * hr : hc + 0.12 * hr;
                let d = o.facing === "away" && P.hair !== 3 ? circ(x, hc, R * 0.97) // the back of the head: all hair
                  : `M${r1(x - R)},${r1(lo)}A${r1(R)},${r1(R)} 0 0,1 ${r1(x + R)},${r1(lo)}Q${r1(x)},${r1(hc - 0.4 * hr)} ${r1(x - R)},${r1(lo)}Z`;
                if (P.hair === 3 && T > 0) d += `M${r1(x - P.side * R)},${r1(lo)}L${r1(x + P.side * 1.75 * hr)},${r1(lo)}L${r1(x + P.side * 1.75 * hr)},${r1(lo - 0.25 * hr)}L${r1(x - P.side * R)},${r1(lo - 0.25 * hr)}Z`;
                add(D.top, key, d);
              }
              if (Ly.eyes && s >= 24) { const er = Math.max(0.5, 0.012 * s); D.eyes += circ(x - 0.032 * s, hc + 0.2 * hr, er) + circ(x + 0.032 * s, hc + 0.2 * hr, er); }
              if (nB && P.k % every === 0) { const bx = x + s * 0.12, by = top - s * 0.32 + Math.sin(t * 1.3 + P.k) * s * 0.03; bl += circ(bx, by, s * 0.09); st += `M${r1(bx)},${r1(by + s * 0.09)}L${r1(x + 0.1 * s)},${r1(ys + 0.02 * s)}`; }
            }
            if (T === 0) flush();
          }
          if (Ly.mass) Ly.mass.setAttribute("d", D.mass);
          if (Ly.legs) Ly.legs.setAttribute("d", D.legs);
          for (const k in Ly.gar) Ly.gar[k].setAttribute("d", D.gar[k] || "");
          Ly.arms.setAttribute("d", D.arms);
          for (const k in Ly.lh) Ly.lh[k].setAttribute("d", D.lh[k] || "");
          Ly.head.setAttribute("d", D.head); Ly.zh.setAttribute("d", D.zh);
          for (const k in Ly.top) Ly.top[k].setAttribute("d", D.top[k] || "");
          if (Ly.eyes) Ly.eyes.setAttribute("d", D.eyes);
        }
        E.bal.setAttribute("d", bl); E.str.setAttribute("d", st);
      }
      return { make, draw };
    })();
    OBJ.crowd_sea = {
      make(g, o, id) {
        if (o._stage && o._stage.m17) return SEA17.make(g, o, id); // M17: people, not rings (above)
        const E = { G: el("g", {}, g), P: [] }, S = o._stage, [fL, fR, nR, nL] = o.quad, rows = o.rows ?? 24, per = o.per ?? 70, seed = hash(String(id) + ":" + (o.seed ?? 0));
        const sz0 = o.size ? o.size[0] : 100 * sAt(S, {}, (fL[0] + fR[0]) / 2, (fL[1] + fR[1]) / 2), sz1 = o.size ? o.size[1] : 100 * sAt(S, {}, (nL[0] + nR[0]) / 2, (nL[1] + nR[1]) / 2);
        for (let r = 0; r < rows; r++) {
          const v = rows > 1 ? r / (rows - 1) : 1, vv = Math.pow(v, 1.6), L = [lerp(fL[0], nL[0], vv), lerp(fL[1], nL[1], vv)], R = [lerp(fR[0], nR[0], vv), lerp(fR[1], nR[1], vv)];
          const sz = lerp(sz0, sz1, vv), n = Math.max(4, Math.round(per * (Math.hypot(R[0] - L[0], R[1] - L[1]) / Math.max(1, Math.hypot(nR[0] - nL[0], nR[1] - nL[1]))) * (sz1 / Math.max(1, sz)) * 0.9));
          for (let i = 0; i < n; i++) {
            const q = rnd(seed % 1000 + r * 131.7 + i * 7.31), u = (i + 0.5 + (q - 0.5) * 0.8) / n, x = lerp(L[0], R[0], u), y = lerp(L[1], R[1], u) + (rnd(q * 91) - 0.5) * sz * 0.12;
            if ((o.holes || []).some(([hx, hy, hr]) => Math.hypot(x - hx, (y - hy) * 2) < hr)) continue;
            E.P.push({ x, y, sz, v, q, r, w: rnd(q * 17.3), k: E.P.length });
          }
        }
        E.P.sort((a, b) => a.y - b.y);
        E.body = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, E.G);
        E.heads = el("path", { fill: "#fbfaf6", stroke: INK }, E.G);
        E.zh = el("path", { fill: "#9fb08f", stroke: INK }, E.G);
        E.bal = el("path", { fill: GOLD, stroke: INK, "stroke-width": 0.6 }, E.G);
        return E;
      },
      draw(E, o, t, on) {
        if (E.m17) return SEA17.draw(E, o, t, on); // M17
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const pan = clamp(kv(o.panic, t, 0.25), 0, 1), su = o.surge, D = o.dead, nB = o.balloons ?? 0;
        let b = "", h = "", zh = "", bl = "", wMax = 0;
        const circ = (x, y, r) => `M${r1(x - r)},${r1(y)}a${r1(r)},${r1(r)} 0 1,0 ${r1(2 * r)},0a${r1(r)},${r1(r)} 0 1,0 ${r1(-2 * r)},0`;
        for (const P of E.P) {
          let x = P.x, y = P.y; const s = P.sz, hr = s * 0.11;
          if (su) { const lag = (1 - P.v) * 0.9 + P.w * 0.3, u = smooth(clamp((t - su.at - lag) / (su.dur ?? 2.5), 0, 1)), dx = su.to[0] - x, dy = su.to[1] - y, L = Math.hypot(dx, dy) || 1, d = (su.dist ?? 60) * (s / 60) * u; x += (dx / L) * d; y += (dy / L) * d * 0.5; }
          const bob = Math.sin(t * (3 + P.w * 2) + P.k) * s * 0.025 * (o.bob ?? 1) * (1 + pan);
          let dead = false, down = 0;
          if (D && t >= D.at) {
            const reach = D.from === "near" ? 1 - P.v : Array.isArray(D.from) ? Math.hypot(P.x - D.from[0], P.y - D.from[1]) / 400 : P.v, rows = (t - D.at) * (D.speed ?? 1.5) / (o.rows ?? 24);
            if (reach <= rows) { const since = (rows - reach) * (o.rows ?? 24) / (D.speed ?? 1.5); if (P.w < (D.share ?? 0.3)) dead = true; else if (P.w < (D.share ?? 0.3) + (D.down ?? 0.25)) down = clamp(since / 0.6, 0, 1); }
          }
          if (down >= 1) continue;
          const yy = y + down * s * 0.6 + bob, top = yy - s * 0.78;
          b += `M${r1(x)},${r1(yy - s * 0.12)}L${r1(x)},${r1(top + hr)}`;
          const up = dead ? 0.6 : P.q < pan ? 1 : 0;
          if (up) { const a = Math.sin(t * 9 + P.k) * s * 0.05; b += `M${r1(x)},${r1(top + hr * 2.2)}l${r1(-s * 0.14 + a)},${r1(-s * 0.22 * up)}M${r1(x)},${r1(top + hr * 2.2)}l${r1(s * 0.14 - a)},${r1(-s * 0.22 * up)}`; }
          if (dead) zh += circ(x, top, hr); else h += circ(x, top, hr);
          if (nB && P.k % Math.max(1, Math.round(E.P.length / nB)) === 0) bl += circ(x + s * 0.1, top - s * 0.42 + Math.sin(t * 1.3 + P.k) * s * 0.03, s * 0.09);
          wMax = Math.max(wMax, s);
        }
        const sw = Math.max(0.8, wMax * 0.02);
        E.body.setAttribute("d", b); E.body.setAttribute("stroke-width", r2(sw * 1.6));
        E.heads.setAttribute("d", h); E.heads.setAttribute("stroke-width", r2(sw * 0.7));
        E.zh.setAttribute("d", zh); E.zh.setAttribute("stroke-width", r2(sw * 0.7));
        E.bal.setAttribute("d", bl);
      },
    };

    // ================================================================ (12) props
    // envelope_stack { n? (12 edges), open?: true (torn flaps), band?: false (a rubber band round it) } — forty opened letters in one hand, in a stack.
    const PR = H.PROPS;
    if (PR && !PR.envelope_stack) {
      PR.envelope_stack = (g, o) => {
        const n = (o && o.n) || 12;
        for (let i = 0; i < n; i++) { const y = -i * 0.75, dx = ((i * 37) % 7) * 0.25 - 0.8; el("path", { d: `M${-9 + dx},${y} L${9 + dx},${y} L${9 + dx},${y - 1.1} L${-9 + dx},${y - 1.1} Z`, fill: i % 2 ? "#f4efe2" : "#e9e1cf", stroke: INK, "stroke-width": 0.35 }, g); }
        const top = -n * 0.75;
        el("path", { d: `M-9,${top} L9,${top} L9,${top - 11} L-9,${top - 11} Z`, fill: "#f6f1e4", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
        el("path", { d: `M-9,${top - 11} L0,${top - 4.5} L9,${top - 11}`, fill: "none", stroke: INK, "stroke-width": 0.7 }, g);
        if (!(o && o.open === false)) el("path", { d: `M-9,${top - 11} L-6,${top - 15} L-2,${top - 13} L1,${top - 16} L5,${top - 13} L9,${top - 11}`, fill: "#ece4d2", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
        el("path", { d: `M-5,${top - 7.5} L3,${top - 7.5} M-5,${top - 5.6} L1,${top - 5.6}`, stroke: "#3a5a8a", "stroke-width": 0.6 }, g);
        if (!(o && o.band === false)) el("path", { d: `M-2,${top - 11} L-2,0 M2,${top - 11} L2,0`, stroke: "#b5452e", "stroke-width": 0.8 }, g);
      };
    }
  }
  // ---- H2-E019 engine pass B END (stage)