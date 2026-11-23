  // ---- H2-E038 engine pass v08 START (stage, 2026-11-20 — the v08 script: the co-op's combine harvester, mass kill 2) — guides:
  // vehicles.md "Combine harvester, cattle trailer (H2-E038 v08)" (VEH combine: side / front / rear views, header, reel, engine run /
  // choke / die, turns, slapping hands, the cab driver, step `climb_cab`; VEH cattle_trailer + `tow` behind a `tractor`), set-pieces.md
  // "Harvest (H2-E038 v08)" (crowd kill `harvest`, OBJ `swath` = the stubble twin revealed along the header's track), animals-farm-site.md
  // "Hurdles wired / bowing (H2-E038 v08)" (hurdles `wired`, `stakes`, `bow`). Everything is OPT-IN (new kinds / types / fields): a shot
  // without them is mounted and drawn exactly as before. Hook outside this block (one line, inert without the field): crowdKills
  // (`W.harvest` → OBJ.__hvKills). Mount: wraps H2_E025.mount (pre: combine run clipped by `die` / `choke`, `climb_cab` steps;
  // post: harvest contact events + the members' draw hook). Demo: episodes/H2-E038_farmer_zombie/h2/_demo/v08_engine_demo.json.
  {
    const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), r3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const pp = (p) => r1(p[0]) + "," + r1(p[1]);
    const polyD = (P) => (P && P.length ? "M" + P.map(pp).join(" L") + " Z" : "");
    const hid = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
    const UM = 100 / 1.75, FOC = 1800; // figure units per metre; focal length (px) of the ground model
    const fr8 = (s) => (hash(String(s)) % 10007) / 10007;
    const SHUT8 = { eyes: "closed", mouth: "none", noBlink: true };
    const isComb = (o) => !!o && o.type === "vehicle" && o.kind === "combine";
    const objOf = (S, id) => { const ob = S && S.objs && S.objs.find((q) => q.o.id === id); return ob ? ob.o : null; };
    const sid8 = (id, s) => String(id || "v08").replace(/[^a-zA-Z0-9_-]/g, "") + s;
    const rmEl = (e) => { if (e && e.parentNode) e.parentNode.removeChild(e); };
    const P8 = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 2.4, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const L8 = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);

    // ---- the ground model at a stage point: figure height h(y) on the plate's ground line; Z (m from the camera) = FOC · 1.75 / h
    function gm(S, x, y) {
      const pg = plateMeta(S.plate).ground, [a, b] = Array.isArray(pg) && pg.length === 2 ? pg : groundFor(S.plate, clamp(x, 0, 1919), clamp(y, 0, 1079)), k = (b[1] - a[1]) / ((b[0] - a[0]) || 1);
      const hAt = (yy) => Math.max(2, a[1] + k * (yy - a[0]));
      return Math.abs(k) < 0.02 ? { flat: true, hAt, k } : { flat: false, hAt, k, yh: a[0] - a[1] / k };
    }
    // a ground point d metres NEARER the camera (− = farther) than (x, y): stage point, figure px there, size ratio
    function nearer(S, x, y, d, G, vx) {
      G = G || gm(S, x, y); const h0 = G.hAt(y), cx = vx ?? 960;
      if (G.flat) return { x, y: y + d * 0.3 * h0 / 1.75, h: h0, r: 1 };
      const Z0 = FOC * 1.75 / h0, Z1 = Math.max(0.8, Z0 - d), h1 = FOC * 1.75 / Z1;
      return { x: cx + (x - cx) * (Z0 / Z1), y: G.yh + h1 / G.k, h: h1, r: h1 / h0 };
    }
    // the vanishing x of a head-on / tail-on drive: `vx`, else where the line of its moves meets the horizon, else the frame's middle
    function vx8(S, o) {
      if (o.vx != null) return o.vx; if (o._vx != null) return o._vx;
      let v = 960; const L = (o.moves || []).length ? o.moves[o.moves.length - 1].to : null;
      if (L && S) { const G = gm(S, o.x, o.y), dy = L[1] - o.y; if (!G.flat && Math.abs(dy) > 4) v = clamp(o.x + (G.yh - o.y) * (L[0] - o.x) / dy, -2000, 3920); }
      return hid(o, "_vx", v);
    }
    const depthM = (S, x, y, G) => { G = G || gm(S, x, y); const h = G.hAt(y); return G.flat ? -y / (0.3 * h / 1.75) : FOC * 1.75 / h; };

    // ================================================================ (1) VEH combine — the combine harvester
    // { type: "vehicle", kind: "combine", id, x, y (the ground under the machine's middle), s?, face? (1 = header to the right),
    //   view?: "side" | "front" (coming AT the camera) | "rear" (going away), livery?: "red" (default: red body / header / reel, black cab —
    //   the E038 plates' machine) | "green" (green, pale roof, yellow reel), color? (body), cab? (cab frame), roof?, rims?, reel_color?,
    //   moves, run: [[t0, t1]] (engine on: shake, exhaust; a black puff as it starts), header?: 0..1 | [[t, 0..1]] (1 = raised, default;
    //   0 = dropped to the stubble: cutting), reel?: rev/s | [[t, rev/s]] (0.75 with the header down, × 0.45 raised), choke?: t (the header
    //   chokes: the reel jams, a burst of straw, the machine shudders; the engine dies 1.3 s later unless `die` says when), die?: t (engine
    //   off: a last black puff, the reel runs down), turns?: [{ at, dur? (2.4) }] (side view: the U-turn at the field's end — the drawing
    //   narrows edge-on and opens out facing the other way; riders turn with it), slap?: [t | { t, u? (0..1 along the glass), dur? (1.6) }]
    //   (dead hands slap the cab glass, slide off), lights?, beacon?, hazard?, cut?: false (no straw / chaff fx), z? }
    // ≈ 10.9 m from the stubble spreader to the header's points (620 units), cab roof 4.6 m, a 9 m header (front / rear views).
    // Seats: `driver` (in the cab behind the glass), `platform` (standing at the cab door, in front), `ladder` (on the ladder, in front).
    // Points: ladder_foot, ladder_top, platform, cab, header, reel, stack.
    const CB = { half: 1.75, tail: -284, front: 340, hback: 186, wF: [92, 57], wR: [-212, 38], ladFoot: [-6, 0], ladTop: [12, -176], plat: [40, -176], frontM: 340 / UM, hbackM: 186 / UM, rearM: 284 / UM };
    const hdr8 = (o, t) => clamp(o.header == null ? 1 : keyAt(o.header, t, 1), 0, 1);
    const run8 = (o, t) => inRanges(o.run, t);
    // posAt: turns flip the facing (a pure function of t) and leave the turn's narrowing in o._tk
    function face8(o, t) {
      if (o._f0 === undefined) hid(o, "_f0", o.face || 1);
      let f = o._f0, k = 1;
      for (const T of o.turns || []) { const a = T.at ?? 0, du = T.dur ?? 2.4; if (t >= a + du / 2) f = -f; if (t > a && t < a + du) { const c = Math.cos(Math.PI * (t - a) / du); k = Math.max(T.min ?? 0.14, Math.abs(c)); } }
      return { f, k };
    }
    // the reel's angle (deg): its speed eases up / runs down, jams at a choke (grid-integrated so any frame order gives the same value)
    function reelAng(o, t) {
      const dt = 1 / 30, n = Math.max(0, Math.floor(t / dt));
      if (!o._rA) hid(o, "_rA", { a: [0], w: [0] });
      const R = o._rA;
      for (let i = R.a.length; i <= n + 1; i++) {
        const tt = (i - 1) * dt, ch = o.choke != null && tt >= o.choke, on = run8(o, tt) && !ch;
        const base = o.reel == null ? 0.75 : typeof o.reel === "number" ? o.reel : keyAt(o.reel, tt, 0.75), tgt = on ? base * (hdr8(o, tt) < 0.5 ? 1 : 0.45) : 0;
        const w0 = R.w[i - 1], tau = tgt > w0 ? 0.6 : ch && tt < o.choke + 0.3 ? 0.05 : 0.9, w = w0 + (tgt - w0) * Math.min(1, dt / tau);
        R.w.push(w); R.a.push(R.a[i - 1] + w * 360 * dt);
      }
      const u = t / dt - n; return lerp(R.a[n], R.a[Math.min(n + 1, R.a.length - 1)], u);
    }
    const cutting8 = (o, t) => run8(o, t) && hdr8(o, t) < 0.35 && !(o.choke != null && t >= o.choke);
    function speed8(o, t, S) { const a = tractorAt(o, t - 0.1), b = tractorAt(o, t + 0.1), s = o.s || scaleAt(S.plate, b[1], b[0]); return Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2 / Math.max(0.01, s * UM); }

    if (!VEH.combine) {
      const M = (VEH.combine = { L: 620, color: "#a8352e", wheels: [], seats: { driver: [94, -190], platform: [40, -176], ladder: [4, -90] }, front: ["platform", "ladder"],
        seatPose: { driver: "drive", platform: "stand", ladder: "climb_hold" }, body: "M0,0", glass: "M0,0", light: [156, -258], exhaust: [-215, -266], beaconAt: [40, -268], vib: 0.55, pivot: [0, 0],
        points: { ladder_foot: CB.ladFoot, ladder_top: CB.ladTop, platform: CB.plat, cab: [90, -214], header: [CB.front, -6], reel: [282, -104], stack: [-215, -268] }, e38v8: true });
      M.posAt = (o, t, x, y) => { const F = face8(o, t); o.face = F.f; hid(o, "_tk", F.k); return [x, y]; };
      M.rock = (o, t) => {
        let a = 0; for (const b of o._hvB || []) { const u = t - b.t; if (u >= 0 && u < 0.7) a += b.amp * (u < 0.22 ? Math.sin((Math.PI * u) / 0.22) : -0.3 * Math.exp(-(u - 0.22) * 7) * Math.sin(((u - 0.22) * Math.PI) / 0.18)); }
        const ch = o.choke; if (ch != null && t >= ch && t < ch + 1.3) a += 0.7 * Math.sin((t - ch) * 47) * (1 - (t - ch) / 1.3);
        return clamp(a, -1.6, 1.6);
      };
      M.pivotFor = (o) => ((o.view || "side") === "side" ? [CB.wF[0], 0] : [0, 0]);
      const viewOf = (o) => o.view || "side";
      M.seatFor = (o, sk, t) => {
        const v = viewOf(o), k = o._tk ?? 1;
        if (v === "front" || v === "rear") { // the cab is drawn 1.55 m toward the header: its seat sits there too (place + size by the ground model)
          const loc = ({ driver: [0, -192], platform: [v === "front" ? 70 : -70, -176] })[sk]; if (!loc) return null;
          const S = o._stage; if (!S) return loc;
          const [x, y] = tractorAt(o, t), s = o.s || scaleAt(S.plate, y, M13() ? x : undefined), f = o.face || 1, n = nearer(S, x, y, (v === "front" ? 1 : -1) * 1.55, null, vx8(S, o));
          return [(n.x - x) / (f * s) + n.r * loc[0], (n.y - y) / s + n.r * loc[1]];
        }
        const st = M.seats[sk]; return st ? [st[0] * k, st[1]] : null;
      };
      M.riderView = (o, sk, t) => {
        const v = viewOf(o), k = o._tk ?? 1; let view = v === "front" ? "front" : v === "rear" ? "back" : k < 0.45 ? "front" : null;
        if (!view || sk !== "driver") return view && sk === "platform" ? { view, legs: [{ ik: [-7, 0] }, { ik: [7, 0] }], arms: [{ ik: [-14, -40] }, { ik: [14, -40] }] } : null;
        return { view, bob: 34, ht: 2, legs: [{ ik: [-8, -24], bend: "up" }, { ik: [8, -24], bend: "up" }], arms: [{ ik: [-12, -40] }, { ik: [12, -40] }] };
      };
      M.make = (V, o) => {
        const LV = ({ red: { color: "#a8352e", roof: "#232427", cab: "#232427", reel: "#b8402f" }, green: { color: "#4f8a3c", roof: "#e9ebe6", reel: "#d9a83a" } })[o.livery || "red"] || {};
        const col = o.color || LV.color || M.color, dk = shadeHex(col, 0.74), dk2 = shadeHex(col, 0.6), lt = shadeHex(col, 1.18), roof = o.roof || LV.roof || "#e9ebe6", rim = o.rims || "#c9ccc6", reelC = o.reel_color || LV.reel || "#d9a83a", steel = "#5b6066", tyre = "#2b2d2f", cabC = o.cab || LV.cab || col;
        const C = (V.cb = { view: viewOf(o), col, dk, dk2, lt, roof, rim, reelC });
        const G = (C.G = el("g", {}, V.body));
        const wheel = (g, cx, cy, r) => { const w = el("g", { transform: `translate(${cx},${cy})` }, g); el("circle", { r, fill: tyre, stroke: INK, "stroke-width": 2.6 }, w); const sp = el("g", {}, w);
          let d = ""; for (let k = 0; k < 18; k++) { const a = (k / 18) * 2 * Math.PI, c = Math.cos(a), s2 = Math.sin(a), q = (rr, aa) => `${r1(Math.cos(a + aa) * rr)},${r1(Math.sin(a + aa) * rr)}`; d += `M${q(r - 1.5, -0.06)} L${q(r - 7, 0.02)} L${q(r - 1.5, 0.1)} `; void c; void s2; }
          el("path", { d, fill: "none", stroke: "#45484c", "stroke-width": 2.2, "stroke-linejoin": "round" }, sp);
          el("circle", { r: r * 0.56, fill: rim, stroke: INK, "stroke-width": 1.8 }, w); let dh = ""; for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * Math.PI; dh += `M${r1(Math.cos(a) * r * 0.2)},${r1(Math.sin(a) * r * 0.2)} L${r1(Math.cos(a) * r * 0.46)},${r1(Math.sin(a) * r * 0.46)} `; }
          el("path", { d: dh, fill: "none", stroke: shadeHex(rim, 0.7), "stroke-width": 1.4 }, sp); el("circle", { r: r * 0.17, fill: shadeHex(rim, 0.8), stroke: INK, "stroke-width": 1.2 }, w);
          return { sp, r, cx }; };
        C.puffs = []; C.debris = []; C.chaff = []; C.hands = [];
        if (C.view === "side") {
          // the far wheels (behind the body, a little up and back), the under-frame, the body, the tank, auger, stack, cab
          const far = el("g", { transform: "translate(-10,-6)", opacity: 0.9 }, G); C.wfFar = wheel(far, CB.wF[0], -CB.wF[1], CB.wF[1] * 0.96); C.wrFar = wheel(far, CB.wR[0], -CB.wR[1], CB.wR[1] * 0.96);
          P8(G, "M-262,-74 L60,-74 L60,-56 L-262,-56 Z", "#3a3d40", 2);
          P8(G, "M-282,-74 L-282,-176 Q-282,-190 -268,-190 L44,-190 L60,-174 L60,-74 Z", col, 3);
          P8(G, "M-282,-74 L60,-74 L60,-90 L-282,-90 Z", dk, 0);
          L8(G, "M-176,-186 L-176,-92 M-96,-186 L-96,-92 M-16,-186 L-16,-92", dk, 2.2);
          L8(G, "M-274,-170 L-274,-110 M-266,-170 L-266,-110 M-258,-170 L-258,-110 M-250,-170 L-250,-110 M-242,-170 L-242,-110 M-234,-170 L-234,-110 M-226,-170 L-226,-110 M-218,-170 L-218,-110", dk2, 2);
          P8(G, "M-150,-120 L-112,-120 L-112,-110 L-150,-110 Z", dk2, 1.4); // a step
          C.screen = el("g", { transform: "translate(-246,-140)" }, G); el("circle", { r: 15, fill: "#3b3f44", stroke: INK, "stroke-width": 2 }, C.screen);
          C.screenSp = L8(C.screen, "M-12,0 L12,0 M0,-12 L0,12 M-8.5,-8.5 L8.5,8.5 M-8.5,8.5 L8.5,-8.5", "#8a9096", 1.6);
          P8(G, "M-176,-190 L-188,-234 L28,-234 L16,-190 Z", lt, 3); L8(G, "M-182,-214 L22,-214", dk, 1.6); L8(G, "M-190,-236 L30,-236", INK, 3.6); // grain tank + its rail
          P8(G, "M-206,-196 L-214,-198 L-214,-262 L-206,-262 Z", "#2f3236", 2); P8(G, "M-220,-262 L-200,-262 L-204,-270 L-218,-268 Z", "#2f3236", 1.6); // exhaust stack + cap
          el("path", { d: "M-194,-206 L14,-218", fill: "none", stroke: INK, "stroke-width": 11, "stroke-linecap": "round" }, G); el("path", { d: "M-194,-206 L14,-218", fill: "none", stroke: lt, "stroke-width": 6.6, "stroke-linecap": "round" }, G); // unloading auger, folded
          P8(G, "M12,-222 L26,-212 L22,-206 L10,-214 Z", dk, 1.6);
          // feeder house + header + reel: one group turning about the feeder pivot (the header raise)
          C.hdr = el("g", {}, G);
          P8(C.hdr, "M56,-150 L192,-114 L198,-44 L60,-74 Z", dk, 2.6); L8(C.hdr, "M80,-140 L84,-70 M120,-128 L126,-62 M160,-118 L164,-52", dk2, 1.6);
          C.reelArm = P8(C.hdr, "M190,-90 L282,-108 L282,-98 L190,-80 Z", col, 2);
          C.reelBack = el("g", {}, C.hdr);
          P8(C.hdr, "M186,-92 L196,-92 L196,-6 L186,-6 Z", dk2, 1.6);
          C.auger = el("g", { transform: "translate(222,-42)" }, C.hdr); el("circle", { r: 15, fill: "#3b3f44", stroke: INK, "stroke-width": 1.8 }, C.auger); C.augerSp = L8(C.auger, "M-11,-6 L11,6 M-11,6 L11,-6 M0,-13 L0,13", "#9aa1a7", 1.6);
          P8(C.hdr, "M184,-94 L222,-94 L262,-62 L306,-28 L346,-6 L340,-1 L186,-1 Z", col, 2.8); // the end plate (crop divider point at the front)
          L8(C.hdr, "M200,-80 L250,-52 L298,-22", dk, 1.6);
          C.knife = L8(C.hdr, "", "#c9ced3", 2.2); el("path", { d: "M292,-3 L344,-4", fill: "none", stroke: INK, "stroke-width": 1.2 }, C.hdr);
          C.reel = el("g", { transform: "translate(282,-104)" }, C.hdr); C.reelSpk = L8(C.reel, "", "#3a3d40", 2); C.bats = el("g", {}, C.reel);
          el("circle", { r: 6, fill: "#3a3d40", stroke: INK, "stroke-width": 1.4 }, C.reel);
          C.debG = el("g", {}, C.hdr); for (let k = 0; k < 14; k++) C.debris.push(L8(C.debG, "", k % 3 ? "#d8bd6a" : "#b99a4a", 1.8));
          // wheels (near side), the cab platform, ladder, cab
          C.wF = wheel(G, CB.wF[0], -CB.wF[1], CB.wF[1]); C.wR = wheel(G, CB.wR[0], -CB.wR[1], CB.wR[1]);
          P8(G, "M30,-104 Q92,-136 156,-104 L156,-98 Q92,-128 30,-98 Z", dk, 1.6); // front mudguard
          P8(G, "M-252,-84 Q-212,-104 -172,-84 L-172,-80 Q-212,-98 -252,-80 Z", dk, 1.4);
          P8(G, "M-2,-176 L172,-176 L172,-170 L-2,-170 Z", "#3a3d40", 1.6); // platform deck
          L8(G, "M4,-176 L4,-208 L168,-208 L168,-176 M86,-176 L86,-208", INK, 3); L8(G, "M4,-176 L4,-208 L168,-208 L168,-176 M86,-176 L86,-208", "#d9dcd6", 1.4);
          { let d = `M${CB.ladFoot[0] - 8},0 L${CB.ladTop[0] - 8},${CB.ladTop[1]} M${CB.ladFoot[0] + 8},0 L${CB.ladTop[0] + 8},${CB.ladTop[1]}`; for (let k = 1; k < 9; k++) { const u = k / 9, xx = lerp(CB.ladFoot[0], CB.ladTop[0], u), yy = lerp(0, CB.ladTop[1], u); d += ` M${r1(xx - 8)},${r1(yy)} L${r1(xx + 8)},${r1(yy)}`; }
            L8(G, d, INK, 3.8); L8(G, d, "#cfd3d6", 1.8); }
          P8(G, "M26,-176 L26,-250 L146,-250 L160,-176 Z M32,-244 L140,-244 L153,-184 L32,-184 Z", cabC, 2.6, { "fill-rule": "evenodd" }); // the cab frame (the glass is a hole)
          el("path", { d: "M32,-244 L140,-244 L153,-184 L32,-184 Z", fill: "#a9c9d6", "fill-opacity": o.glass ?? 0.26, stroke: INK, "stroke-width": 1.6 }, G);
          L8(G, "M118,-244 L120,-184", INK, 3); L8(G, "M48,-238 L70,-238 M128,-238 L136,-228", "#ffffff", 1.6, { opacity: 0.55 });
          C.handG = el("g", {}, G);
          P8(G, "M12,-262 L162,-262 L166,-250 L8,-250 Z", roof, 2.4); P8(G, "M150,-270 L164,-270 L164,-262 L150,-262 Z M126,-270 L140,-270 L140,-262 L126,-262 Z", "#cfd3d6", 1.4);
          L8(G, "M152,-236 L178,-226", INK, 2.4); P8(G, "M174,-242 L182,-242 L184,-218 L176,-218 Z", "#2e3134", 1.4); // mirror
          C.lamp = [[157, -266], [133, -266]].map(([lx, ly]) => el("ellipse", { cx: lx + 60, cy: ly + 40, rx: 70, ry: 20, fill: "#fff2b0", opacity: 0 }, G));
        } else if (C.view === "front") {
          C.gp = {}; const gp = (k) => (C.gp[k] = el("g", {}, G));
          const RW = gp("rw"); for (const sx of [-1, 1]) P8(RW, `M${sx * 72 - 16},-76 L${sx * 72 + 16},-76 L${sx * 72 + 16},0 L${sx * 72 - 16},0 Z`, tyre, 2);
          const B = gp("body"); P8(B, "M-98,-72 L98,-72 L98,-182 L-98,-182 Z", dk, 2.6); P8(B, "M-104,-182 L-116,-236 L-60,-236 L-60,-182 Z M104,-182 L116,-236 L60,-236 L60,-182 Z", lt, 2.6); L8(B, "M-118,-238 L-60,-238 M60,-238 L118,-238", INK, 3.4);
          P8(B, "M-84,-236 L-76,-236 L-76,-266 L-84,-266 Z", "#2f3236", 1.6); P8(B, "M-88,-266 L-72,-266 L-76,-272 L-86,-272 Z", "#2f3236", 1.4);
          const FW = gp("fw"); C.lugs = [];
          for (const sx of [-1, 1]) { P8(FW, `M${sx * 128 - 26},-108 Q${sx * 128},-118 ${sx * 128 + 26},-108 L${sx * 128 + 26},-6 Q${sx * 128},4 ${sx * 128 - 26},-6 Z`, tyre, 2.6); C.lugs.push(L8(FW, "", "#45484c", 2.4)); P8(FW, `M${sx * 128 - 30},-122 Q${sx * 128},-132 ${sx * 128 + 30},-122 L${sx * 128 + 30},-114 Q${sx * 128},-124 ${sx * 128 - 30},-114 Z`, dk, 1.4); }
          const CAB = gp("cab");
          P8(CAB, "M-62,-176 L-62,-252 L62,-252 L62,-176 Z M-54,-244 L54,-244 L54,-184 L-54,-184 Z", cabC, 2.6, { "fill-rule": "evenodd" });
          el("path", { d: "M-54,-244 L54,-244 L54,-184 L-54,-184 Z", fill: "#a9c9d6", "fill-opacity": o.glass ?? 0.26, stroke: INK, "stroke-width": 1.6 }, CAB);
          L8(CAB, "M-44,-238 L-20,-238 M30,-238 L44,-226", "#ffffff", 1.6, { opacity: 0.55 });
          C.handG = el("g", {}, CAB);
          P8(CAB, "M-76,-264 L76,-264 L74,-252 L-74,-252 Z", roof, 2.4); C.lamp = [-50, 50].map((lx) => { P8(CAB, `M${lx - 7},-272 L${lx + 7},-272 L${lx + 7},-264 L${lx - 7},-264 Z`, "#cfd3d6", 1.2); return el("ellipse", { cx: lx, cy: -268, rx: 26, ry: 18, fill: "#fff2b0", opacity: 0 }, CAB); });
          P8(CAB, "M-100,-176 L100,-176 L100,-170 L-100,-170 Z", "#3a3d40", 1.4); L8(CAB, "M-98,-176 L-98,-206 L98,-206 L98,-176", INK, 3); L8(CAB, "M-98,-176 L-98,-206 L98,-206 L98,-176", "#d9dcd6", 1.4);
          { let d = "M102,0 L102,-176 M118,0 L118,-176"; for (let k = 1; k < 9; k++) d += ` M102,${r1(-k * 19.5)} L118,${r1(-k * 19.5)}`; L8(CAB, d, INK, 3.6); L8(CAB, d, "#cfd3d6", 1.7); }
          for (const sx of [-1, 1]) { L8(CAB, `M${sx * 62},-236 L${sx * 92},-226`, INK, 2.4); P8(CAB, `M${sx * 92 - 4},-242 L${sx * 92 + 4},-242 L${sx * 92 + 4},-216 L${sx * 92 - 4},-216 Z`, "#2e3134", 1.2); }
          const FD = gp("fd"); P8(FD, "M-62,-150 L62,-150 L62,-50 L-62,-50 Z", dk2, 2.4);
          const H = gp("hdr"); C.reelBack = el("g", {}, H);
          P8(H, "M-252,-72 L252,-72 L252,-14 L-252,-14 Z", dk, 2.4); P8(H, "M-258,-14 L258,-14 L264,0 L-264,0 Z", col, 2.2);
          C.augF = L8(H, "", "#9aa1a7", 2); P8(H, "M-240,-46 L240,-46 L240,-22 L-240,-22 Z", "#3b3f44", 1.6, { "fill-opacity": 0.55 });
          for (const sx of [-1, 1]) P8(H, `M${sx * 252},-84 L${sx * 266},-80 L${sx * 266},-6 L${sx * 259},2 L${sx * 252},-6 Z`, col, 2.2);
          C.knife = L8(H, "", "#c9ced3", 2);
          C.reelFront = el("g", {}, H);
          C.debG = el("g", {}, H); for (let k = 0; k < 16; k++) C.debris.push(L8(C.debG, "", k % 3 ? "#d8bd6a" : "#b99a4a", 1.8));
        } else {
          C.gp = {}; const gp = (k) => (C.gp[k] = el("g", {}, G));
          const H = gp("hdr"); P8(H, "M-252,-74 L252,-74 L252,-8 L-252,-8 Z", dk, 2.4); for (const sx of [-1, 1]) P8(H, `M${sx * 252},-86 L${sx * 266},-82 L${sx * 266},-4 L${sx * 252},-4 Z`, col, 2);
          C.reelFront = el("g", {}, H);
          C.debG = el("g", {}, H); for (let k = 0; k < 12; k++) C.debris.push(L8(C.debG, "", k % 3 ? "#d8bd6a" : "#b99a4a", 1.8));
          const FW = gp("fw"); C.lugs = [];
          for (const sx of [-1, 1]) { P8(FW, `M${sx * 128 - 26},-108 Q${sx * 128},-118 ${sx * 128 + 26},-108 L${sx * 128 + 26},-6 Q${sx * 128},4 ${sx * 128 - 26},-6 Z`, tyre, 2.6); C.lugs.push(L8(FW, "", "#45484c", 2.4)); }
          const CAB = gp("cab"); P8(CAB, "M-62,-176 L-62,-252 L62,-252 L62,-176 Z M-50,-244 L50,-244 L50,-190 L-50,-190 Z", cabC, 2.6, { "fill-rule": "evenodd" });
          el("path", { d: "M-50,-244 L50,-244 L50,-190 L-50,-190 Z", fill: "#a9c9d6", "fill-opacity": o.glass ?? 0.26, stroke: INK, "stroke-width": 1.6 }, CAB);
          P8(CAB, "M-76,-264 L76,-264 L74,-252 L-74,-252 Z", roof, 2.4);
          const T = gp("tank"); P8(T, "M-104,-176 L-116,-232 L116,-232 L104,-176 Z", lt, 2.6); L8(T, "M-118,-234 L118,-234", INK, 3.4);
          const R = gp("rear"); P8(R, "M-98,-62 L98,-62 L98,-196 L-98,-196 Z", col, 2.8); P8(R, "M-98,-62 L98,-62 L98,-78 L-98,-78 Z", dk, 0);
          L8(R, "M-80,-178 L80,-178 M-80,-168 L80,-168 M-80,-158 L80,-158 M-80,-148 L80,-148 M-80,-138 L80,-138 M-80,-128 L80,-128 M-80,-118 L80,-118", dk2, 2.2);
          P8(R, "M74,-196 L82,-196 L82,-268 L74,-268 Z", "#2f3236", 1.6); P8(R, "M70,-268 L86,-268 L84,-276 L72,-274 Z", "#2f3236", 1.4);
          for (const sx of [-1, 1]) P8(R, `M${sx * 90 - 5},-100 L${sx * 90 + 5},-100 L${sx * 90 + 5},-86 L${sx * 90 - 5},-86 Z`, "#c43a2e", 1.2);
          C.spread = [-34, 34].map((cx) => { const g = el("g", { transform: `translate(${cx},-50)` }, R); el("ellipse", { rx: 22, ry: 9, fill: "#3b3f44", stroke: INK, "stroke-width": 1.8 }, g); return L8(g, "", "#9aa1a7", 2); });
          const RW = gp("rw"); for (const sx of [-1, 1]) P8(RW, `M${sx * 72 - 17},-76 Q${sx * 72},-82 ${sx * 72 + 17},-76 L${sx * 72 + 17},-4 Q${sx * 72},2 ${sx * 72 - 17},-4 Z`, tyre, 2.4); L8(RW, "M-56,-38 L56,-38", INK, 6);
        }
        // reel bats (side: end-on dots + tines; front / rear: bars across)
        C.batEls = []; const host = C.view === "side" ? C.bats : C.reelFront;
        for (let k = 0; k < 6; k++) C.batEls.push({ ink: L8(host, "", INK, C.view === "side" ? 6 : 5.2), c: L8(host, "", reelC, C.view === "side" ? 3.2 : 2.8), tine: L8(host, "", "#2c2f33", 1.2), back: C.view === "front" ? { ink: L8(C.reelBack, "", INK, 4), c: L8(C.reelBack, "", shadeHex(reelC, 0.7), 2.2) } : null });
        if (C.view !== "side") { C.reelEnds = L8(C.reelFront, "", "#3a3d40", 2); const host2 = C.view === "front" ? C.reelBack : C.reelFront, sh = L8(host2, "M-250,-112 L250,-112", INK, 7), sh2 = L8(host2, "M-250,-112 L250,-112", "#6b7076", 3.6); host2.insertBefore(sh2, host2.firstChild); host2.insertBefore(sh, host2.firstChild);
          for (const sx of [-1, 1]) { el("ellipse", { cx: sx * 250, cy: -112, rx: 7, ry: 46, fill: "none", stroke: INK, "stroke-width": 2 }, C.reelFront); el("circle", { cx: sx * 250, cy: -112, r: 6, fill: "#3a3d40", stroke: INK, "stroke-width": 1.4 }, C.reelFront); } }
        // exhaust puffs + chaff (in front of everything)
        const fx = el("g", {}, G);
        for (let k = 0; k < 7; k++) C.puffs.push(el("circle", { r: 4, fill: "#5d6064", opacity: 0 }, fx));
        for (let k = 0; k < 16; k++) C.chaff.push(el("ellipse", { rx: 3, ry: 1.4, fill: "#d9c690", opacity: 0 }, fx));
        C.dust = [0, 1, 2, 3].map(() => el("ellipse", { fill: "#d6c79c", opacity: 0 }, fx));
        C.choke = el("g", {}, fx); C.chokeS = []; for (let k = 0; k < 12; k++) C.chokeS.push(L8(C.choke, "", k % 2 ? "#d8bd6a" : "#a8893e", 2));
        // the slapping hands (made per slap)
        const SL = (o.slap || []).map((q) => (typeof q === "number" ? { t: q } : q));
        const hand8 = () => ({ arm: L8(C.handG, "", INK, 8.4), armC: L8(C.handG, "", "#a3b496", 5.4), palm: P8(C.handG, "", "#a3b496", 1.7), fing: L8(C.handG, "", INK, 4.4), fingC: L8(C.handG, "", "#a3b496", 2.4) });
        C.slaps = SL.map((q, i) => ({ q, u: q.u ?? fr8(`${o.id}|sl${i}`) * 0.8 + 0.1, smear: L8(C.handG, "", "#cfd6d2", 5, { opacity: 0 }), H: q.pair === false ? [hand8()] : [hand8(), hand8()] }));
      };
      M.makeTop = (V) => { if (V.light) V.light.setAttribute("r", 0); if (V.glow) V.glow.setAttribute("rx", 0); V.puffs.forEach(rmEl); V.puffs.length = 0; };
      // ---- draw (after the base: body transform, vib, tilt are set)
      M.draw = (V, o, t, k) => {
        const C = V.cb; if (!C) return;
        const S = o._stage, run = run8(o, t), hk = hdr8(o, t), ra = reelAng(o, t), dieT = o.die != null && o.die !== false ? o.die : o.choke != null ? o.choke + 1.3 : null;
        const cut = cutting8(o, t) && o.cut !== false && S ? speed8(o, t, S) > 0.25 : false;
        // the turn: narrow the drawing about its middle
        if ((o._tk ?? 1) < 0.999) { const tr = V.g.getAttribute("transform") || ""; V.g.setAttribute("transform", tr.replace(/scale\(([-\d.]+),([-\d.]+)\)/, (m, sx, sy) => `scale(${(+sx * o._tk).toFixed(3)},${sy})`)); }
        const seed = hash(String(o.id || "cb")) % 97;
        // knife (oscillates while running)
        const kn = run && !(o.choke != null && t >= o.choke) ? Math.sin(t * 70) * 1.6 : 0;
        if (C.view === "side") {
          C.hdr.setAttribute("transform", hk > 0.001 ? `rotate(${r1(-hk * 10)},60,-130)` : "");
          const rot = () => (k.x - o.x) / Math.max(0.01, k.s) / D2R;
          for (const [W, r] of [[C.wF, CB.wF[1]], [C.wR, CB.wR[1]], [C.wfFar, CB.wF[1]], [C.wrFar, CB.wR[1]]]) W.sp.setAttribute("transform", `rotate(${r1(rot() / r)})`);
          let dk = ""; for (let x = 292; x < 344; x += 5) dk += `M${r1(x + kn)},-3 L${r1(x + 2.5 + kn)},-7 L${r1(x + 5 + kn)},-3 `; C.knife.setAttribute("d", dk);
          C.augerSp.setAttribute("transform", `rotate(${r1(ra * 1.6)})`); C.screenSp.setAttribute("transform", `rotate(${r1(run ? t * 400 : 0)})`);
          // the reel: 6 spokes + bats with tines hanging down (the cam keeps them pointing down-back)
          let ds = ""; C.batEls.forEach((B, i) => { const a = (ra + i * 60) * D2R, bx = Math.cos(a) * 44, by = Math.sin(a) * 44; ds += `M0,0 L${r1(bx)},${r1(by)} `;
            const d = `M${r1(bx - 0.5)},${r1(by - 0.5)} L${r1(bx + 0.5)},${r1(by + 0.5)}`; B.ink.setAttribute("d", d); B.c.setAttribute("d", d); B.tine.setAttribute("d", `M${r1(bx)},${r1(by)} l-3,14 M${r1(bx + 2)},${r1(by)} l-1,13`); });
          C.reelSpk.setAttribute("d", ds);
        } else {
          // depth groups: a part `d` metres nearer the camera is drawn at its own place and size (perspective from the plate's ground line)
          const sgn = C.view === "front" ? 1 : -1, Gv = S ? gm(S, k.x, k.y) : null;
          const place = (g, dm, dy) => { if (!g) return; if (!Gv) { g.setAttribute("transform", dy ? `translate(0,${r1(dy)})` : ""); return; } const n = nearer(S, k.x, k.y, sgn * dm, Gv, vx8(S, o)); g.setAttribute("transform", `translate(${r1((n.x - k.x) / (k.f * k.s))},${r1((n.y - k.y) / k.s + (dy || 0) * n.r)}) scale(${r3(n.r)})`); return n; };
          const hd = place(C.gp.hdr, CB.frontM - 0.9, -hk * 46); place(C.gp.fd, 3.2, -hk * 20); place(C.gp.fw, CB.wF[0] / UM); place(C.gp.cab, 1.55); place(C.gp.body, -1.4); place(C.gp.tank, -1.4); place(C.gp.rw, CB.wR[0] / UM); place(C.gp.rear, -CB.rearM + 0.2);
          if (o.z == null && hd && C.view === "front") o._z = hd.y + 2; // sorted at the header's front (the nearest part)
          if (o.z == null && C.view === "rear" && C.gp.rw) { const n = nearer(S, k.x, k.y, CB.rearM, Gv, vx8(S, o)); o._z = n.y + 2; }
          const tread = ((k.x - o.x) * 0 + Math.hypot(k.x - o.x, k.y - o.y) / Math.max(0.01, k.s)) % 20;
          (C.lugs || []).forEach((Lg, i) => { const cx = (i ? 1 : -1) * 128; let d = ""; for (let yy = -104 + (sgn > 0 ? tread : 20 - tread); yy < -6; yy += 20) d += `M${cx - 22},${r1(yy)} L${cx},${r1(yy + 6)} L${cx + 22},${r1(yy)} `; Lg.setAttribute("d", d); });
          if (C.knife) { let d = ""; for (let x = -252; x < 252; x += 8) d += `M${r1(x + kn)},-2 L${r1(x + 4 + kn)},-7 L${r1(x + 8 + kn)},-2 `; C.knife.setAttribute("d", d); }
          if (C.augF) { let d = ""; const off = (ra * 0.6) % 24; for (let x = -240 + off; x < 240; x += 24) d += `M${r1(x)},-44 L${r1(x + 10)},-24 `; C.augF.setAttribute("d", d); }
          (C.spread || []).forEach((sp, i) => { const a = (run ? t * 900 : 0) * (i ? 1 : -1) * D2R; sp.setAttribute("d", `M${r1(-20 * Math.cos(a))},${r1(-8 * Math.sin(a))} L${r1(20 * Math.cos(a))},${r1(8 * Math.sin(a))}`); });
          // reel: bats as bars across the header; y = cy − r cos φ, front half (sin φ > 0) in front of the trough, back half behind
          const cy = -112, R = 44; let de = ""; C.batEls.forEach((B, i) => { const a = (ra + i * 60) * D2R, y = cy - R * Math.cos(a), zf = Math.sin(a) * sgn, d = `M-246,${r1(y)} L246,${r1(y)}`;
            let tn = ""; for (let x = -236; x <= 236; x += 26) tn += `M${x},${r1(y)} l0,${r1(10 + 3 * zf)} `;
            if (zf >= 0 || !B.back) { B.ink.setAttribute("d", d); B.c.setAttribute("d", d); B.tine.setAttribute("d", tn); if (B.back) { B.back.ink.setAttribute("d", ""); B.back.c.setAttribute("d", ""); } }
            else { B.ink.setAttribute("d", ""); B.c.setAttribute("d", ""); B.tine.setAttribute("d", ""); B.back.ink.setAttribute("d", d); B.back.c.setAttribute("d", d); }
            de += `M-248,${cy} L-248,${r1(y)} M248,${cy} L248,${r1(y)} `; });
          C.reelEnds.setAttribute("d", de);
        }
        // header debris: wheat ears / stalks tumbling over the cutter bar into the header while it cuts
        C.debris.forEach((p, i) => {
          if (!cut) { p.setAttribute("d", ""); return; }
          const ph = ((t * 1.7 + fr8(`${seed}|d${i}`)) % 1), r = fr8(`${seed}|e${i}`);
          let x0, y0, x1, y1;
          if (C.view === "side") { x0 = 344 - ph * 120 + r * 6; y0 = -8 - 54 * Math.sin(Math.PI * ph) * (0.5 + 0.6 * r); }
          else { x0 = (r * 2 - 1) * 240; y0 = -6 - 50 * ph * (0.6 + 0.6 * r) + (C.view === "rear" ? -20 : 0); }
          const a = ph * 9 + r * 6; x1 = x0 + Math.cos(a) * 9; y1 = y0 + Math.sin(a) * 9;
          p.setAttribute("d", `M${r1(x0)},${r1(y0)} L${r1(x1)},${r1(y1)}`);
        });
        // chaff: a fan of straw thrown out of the back (side: behind the tail; rear: at the spreader) + dust round the header
        C.chaff.forEach((e, i) => {
          if (!cut) { e.setAttribute("opacity", 0); return; }
          const ph = ((t * 1.3 + i / C.chaff.length) % 1), r = fr8(`${seed}|c${i}`);
          let x, y; if (C.view === "side") { x = CB.tail - 10 - ph * (90 + 70 * r); y = -70 + ph * 40 + (r - 0.5) * 50 * ph - 30 * Math.sin(Math.PI * ph); }
          else if (C.view === "rear") { x = (r * 2 - 1) * (40 + 220 * ph); y = -50 + 30 * ph - 20 * Math.sin(Math.PI * ph); } else { x = (r * 2 - 1) * 200; y = -150 - 60 * ph; }
          e.setAttribute("cx", r1(x)); e.setAttribute("cy", r1(y)); e.setAttribute("rx", r1(2.5 + 3 * ph)); e.setAttribute("ry", r1(1.2 + 1.2 * ph)); e.setAttribute("opacity", r3(0.75 * (1 - ph)));
        });
        C.dust.forEach((e, i) => {
          if (!cut) { e.setAttribute("opacity", 0); return; }
          const ph = ((t * 0.7 + i / 4) % 1), hx = C.view === "side" ? 300 - 40 * i : (i - 1.5) * 150, hy = C.view === "side" ? -30 : -30;
          e.setAttribute("cx", r1(hx - (C.view === "side" ? ph * 60 : 0))); e.setAttribute("cy", r1(hy - ph * 40)); e.setAttribute("rx", r1(30 + 50 * ph)); e.setAttribute("ry", r1(12 + 18 * ph)); e.setAttribute("opacity", r3(0.28 * (1 - ph)));
        });
        // the choke: a burst of straw out of the header and the reel stopped dead
        { const ct = o.choke != null ? t - o.choke : -1; C.chokeS.forEach((p, i) => { if (ct < 0 || ct > 1.4) { p.setAttribute("d", ""); return; } const r = fr8(`${seed}|k${i}`), a = -Math.PI * (0.15 + 0.7 * r), v = 60 + 90 * fr8(`${seed}|kv${i}`), cx = C.view === "side" ? 300 : (r - 0.5) * 300, cy = -40;
          const x = cx + Math.cos(a) * v * ct * (C.view === "side" ? 1 : 0.6), y = cy + Math.sin(a) * v * ct + 140 * ct * ct, an = ct * 12 + i; p.setAttribute("d", `M${r1(x)},${r1(y)} l${r1(Math.cos(an) * 8)},${r1(Math.sin(an) * 8)}`); }); }
        // exhaust: grey while it runs; black at the start, at the choke and the last puff when it dies
        { const st = (o.run || []).find((w) => t >= w[0] && t < w[0] + 1.6), sx = C.view === "side" ? -210 : C.view === "front" ? -80 : 78, sy = -272, black = st || (o.choke != null && t >= o.choke && t < o.choke + 1.6), lastT = dieT != null ? t - dieT : -1;
          C.puffs.forEach((p, i) => {
            let age, on2 = false, blk = black, big = 1;
            if (run) { age = ((t * (st ? 2.2 : 1.1) + i / C.puffs.length) % 1); on2 = true; }
            else if (lastT >= 0 && lastT < 2.2 && i < 3) { age = clamp((lastT - i * 0.12) / 2, 0, 1); on2 = lastT >= i * 0.12; blk = true; big = 1.7; }
            if (!on2) { p.setAttribute("opacity", 0); return; }
            p.setAttribute("cx", r1(sx - age * (C.view === "side" ? 70 : 20) + (C.view === "side" ? 0 : (i % 2 ? 10 : -10) * age))); p.setAttribute("cy", r1(sy - age * 70)); p.setAttribute("r", r1((5 + age * 18) * big));
            p.setAttribute("fill", blk ? "#1e1f21" : "#6b6e72"); p.setAttribute("opacity", r3((blk ? 0.8 : 0.5) * (1 - age)));
          }); }
        if (C.lamp) { const lit = inRanges(o.lights, t); C.lamp.forEach((e) => e.setAttribute("opacity", lit ? 0.5 : 0)); }
        // slapping hands on the cab glass: up from below the glass edge, slap flat, drag down and drop away (a dusty smear fades)
        if (C.slaps.length) {
          const gb = C.view === "side" ? -184 : -184, xs = C.view === "side" ? (u) => 38 + u * 104 : (u) => -50 + u * 100;
          C.slaps.forEach((SLp) => {
            const q = SLp.q, du = q.dur ?? 1.6, tau = t - q.t, x0 = xs(SLp.u);
            const off = (Hn) => { for (const e of [Hn.arm, Hn.armC, Hn.palm, Hn.fing, Hn.fingC]) e.setAttribute("d", ""); };
            if (tau < 0 || tau > du + 1.6) { SLp.H.forEach(off); SLp.smear.setAttribute("opacity", 0); return; }
            SLp.H.forEach((Hn, j) => {
              const lag = j * 0.12, tj = tau - lag, x = x0 + (j ? 17 : 0), lean = j ? 5 : -4;
              if (tj < 0 || tj > du) { off(Hn); return; }
              const up = EASE.out(clamp(tj / 0.2, 0, 1)), down = EASE.in(clamp((tj - du * 0.5) / (du * 0.5), 0, 1)), py = gb + 10 - up * (32 + 4 * j) + down * 44, sq = tj > 0.18 && tj < 0.3 ? 0.84 : 1;
              const d = `M${r1(x - lean * 2)},${r1(gb + 26)} L${r1(x)},${r1(py + 9)}`; Hn.arm.setAttribute("d", d); Hn.armC.setAttribute("d", d);
              const w = 7.4 / sq, h = 8.6 * sq; Hn.palm.setAttribute("d", `M${r1(x - w)},${r1(py + 8)} C${r1(x - w - 1.5)},${r1(py - 2)} ${r1(x - w + 1)},${r1(py - h)} ${r1(x)},${r1(py - h)} C${r1(x + w - 1)},${r1(py - h)} ${r1(x + w + 1.5)},${r1(py - 2)} ${r1(x + w)},${r1(py + 8)} Z`);
              let df = ""; for (const [fx, fl] of [[-5.4, 6.5], [-1.8, 8.5], [1.8, 8], [5.4, 6]]) df += `M${r1(x + fx)},${r1(py - h + 2)} l${r1(fx * 0.25)},${r1(-fl * sq)} `; df += `M${r1(x - w + 0.5)},${r1(py + 1)} l-5,-3`;
              Hn.fing.setAttribute("d", df); Hn.fingC.setAttribute("d", df);
            });
            const sm = clamp(tau - du * 0.5, 0, du * 0.5); SLp.smear.setAttribute("d", sm > 0 ? `M${r1(x0)},${r1(gb - 24)} L${r1(x0 + 1)},${r1(gb - 24 + sm * 34)} M${r1(x0 + 17)},${r1(gb - 26)} L${r1(x0 + 18)},${r1(gb - 26 + sm * 30)}` : ""); SLp.smear.setAttribute("opacity", r3(sm > 0 ? 0.42 * clamp(1 - (tau - du) / 1.6, 0, 1) : 0));
          });
        }
      };
    }

    // ================================================================ (2) step `climb_cab` — up the combine's ladder into the cab (and down)
    // actor step `{ t, climb_cab: { vehicle: "<combine id>", dur? (2.2 s up the ladder), seat? ("driver"), down?: true } }` — UP: from the
    // ladder foot (put the actor there first) it climbs the ladder (gait `climb_back`, drawn in front of the machine), steps along the
    // platform to the cab door and from then on rides the seat (`ride` / `seat` / `rideOn` written for you unless the actor has its own).
    // DOWN: off the seat at t (end your `rideOn` there), out on the platform, down the ladder to the foot. Fixed `s` = the machine's size
    // (written when the actor has none). The machine must stand still while it is climbed.
    function preClimb(S) {
      for (const A of Object.values(S.actors || {})) {
        if (!A || !Array.isArray(A.do)) continue; let ch = false;
        for (const st of A.do.slice()) {
          const K = st && st.climb_cab; if (!K || st._cc8) continue; hid(st, "_cc8", true);
          const vo = objOf(S, K.vehicle || K); if (!isComb(vo)) continue;
          const t0 = st.t ?? 0, du = K.dur ?? 2.2, [vx, vy] = tractorAt(vo, t0), cp = V24 && V24.isMesh(vo) ? V24.climbPts(vo, t0) : null, f = cp ? cp.f : face8(vo, t0).f, vs = vo.s || scaleAt(S.plate, vy, vx), P = (q) => [vx + f * q[0] * vs, vy + q[1] * vs]; // motion 24: cp = the ladder in 3-D
          const foot = cp ? cp.foot : P(CB.ladFoot), top = cp ? cp.top : P(CB.ladTop), plat = cp ? cp.plat : P(CB.plat), add = (q) => { hid(q, "_cc8", true); A.do.push(q); };
          if (A.s == null) A.s = vs;
          if (!K.down) {
            add({ t: t0, z: vy + 4 }); add({ t: t0, go: { to: top, gait: "climb_back", dur: du } }); add({ t: t0 + du, go: { to: plat, gait: "walk", dur: 0.6 } }); add({ t: t0 + du, face: f });
            if (!A.ride) { A.ride = vo.id; A.seat = K.seat || "driver"; A.rideOn = [[t0 + du + 0.62, 1e9]]; }
          } else {
            add({ t: t0, go: { to: plat, dur: 0.001 } }); add({ t: t0, z: vy + 4 }); add({ t: t0 + 0.05, go: { to: top, gait: "walk", dur: 0.5 } });
            add({ t: t0 + 0.6, go: { to: foot, gait: "climb_back", dur: du } }); add({ t: t0 + 0.6 + du, z: null });
          }
          ch = true;
        }
        if (ch) A.do.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
      }
    }

    // ================================================================ (3) crowd kill `harvest` — the header takes the dead down
    // crowd `kill: { harvest: "<combine id>" | "<reel_pov id>" (the cab POV: swept down under the painted header as they reach its top), at? (0), frac? (1), band? (m, 4.5: half the header's width), body? (m, 1.9: half the wheel
    //   track — these are run over by the wheels too, and lie flattened), falls?: { swept, knocked, crumple, over, back, spun } (weights,
    //   default .3 / .2 / .15 / .12 / .13 / .1), wade?: depth (0.45: the living stand waist-deep in the uncut wheat — off where the swath is
    //   cut and once they fall), jitter? }` — each member is struck the moment the lowered header (on a RUNNING combine) reaches it:
    //   swept (a reel bat across the head: folds toward the machine), knocked (the cutter bar takes the shins: folds over the header),
    //   crumple (straight down into the header), over (tossed up over the reel onto the table), back (thrown ahead, flat, then the
    //   header runs over it), spun (caught by the header's end: spun out of the swath, lies beside it). A dry puff on the body, eyes shut;
    //   side view: it goes under the header (hidden while the machine passes over it) and shows again flattened in the stubble with a dust
    //   puff once the tail (the wheels' track) or the header (outside the track) has passed; the wheels bump over it. Front / rear view:
    //   the machine covers it by depth. Members the header never reaches live.
    const HV_W = { swept: 0.3, knocked: 0.2, crumple: 0.15, over: 0.12, back: 0.13, spun: 0.1 }, HV_DUR = { swept: 0.5, knocked: 0.45, crumple: 0.6, over: 0.75, back: 0.65, spun: 0.6 };
    function hvEvents(S, C, members, W) {
      const out = members.map(() => null), vo = objOf(S, W.harvest);
      if (vo && vo.type === "reel_pov") { // POV: each member that walks into the reel's top edge (box y0) while it turns is swept down under the header
        const [, y0, , y1] = vo.box, J0 = joints(C.kind === "zombie" ? POSE.z_stand() : POSE.stand()), reach = W.reach ?? 12, T1 = (S.shotDur || 8) + 0.5;
        members.forEach((m, i) => { if (((m.ph * 613.7) % 1) >= (W.frac ?? 1)) return;
          for (let t = Math.max(0, W.at ?? 0); t <= T1; t += 1 / 30) { if (reelSpeed(vo, t) < 0.2) continue; const p = crowdState(C, m, crowdClock(C, t)); if (p.y < y0 - reach) continue;
            const ms = scaleAt(S.plate, p.y, p.x, C.ground) * (C.scale || 1), r = fr8(`${C.seed ?? 0}|hp|${i}`);
            out[i] = { kind: "hv", t: crowdClock(C, t), tc: t, rs: "swept", style: r < 0.6 ? "fwd" : "crumple", face: p.dir || m.face || 1, dur: 0.5, lift: 0, p0: [p.x, p.y], p1: [p.x, lerp(y0, y1, 0.75)], s0: ms, s1: ms * 1.15, vo, view: "pov", inner: false, J0, vy: y1 };
            break; } });
        return out;
      }
      if (!isComb(vo)) return out;
      if (V24 && V24.isMesh(vo)) return V24.hv(S, C, members, W, vo, { HV_W, HV_DUR }); // motion 24: the header edge in 3-D
      const view = vo.view || "side", band = W.band ?? 4.5, inner = W.body ?? 1.9, T1 = (S.shotDur || 8) + 0.5, frac = W.frac ?? 1, Wt = W.falls || HV_W;
      const keys = Object.keys(HV_W).filter((q) => (Wt[q] || 0) > 0), tot = keys.reduce((a, q) => a + Wt[q], 0) || 1;
      const done = members.map((m) => ((m.ph * 613.7) % 1) >= frac), J0 = joints(C.kind === "zombie" ? POSE.z_stand() : POSE.stand());
      const bumps = [];
      for (let t = Math.max(0, W.at ?? 0); t <= T1; t += 1 / 30) {
        if (!cutting8(vo, t)) continue;
        const [vx, vy] = tractorAt(vo, t), f = face8(vo, t).f, vs = vo.s || scaleAt(S.plate, vy, vx), Gv = gm(S, vx, vy), Zv = depthM(S, vx, vy, Gv);
        const H = view === "side" ? { x: vx + f * CB.front * vs, xb: vx + f * CB.hback * vs } : (() => { const sg = view === "front" ? 1 : -1, a = nearer(S, vx, vy, sg * CB.frontM, Gv, vx8(S, vo)), b = nearer(S, vx, vy, sg * CB.hbackM, Gv, vx8(S, vo)); return { Zf: depthM(S, a.x, a.y, Gv), Zb: depthM(S, b.x, b.y, Gv) }; })();
        members.forEach((m, i) => {
          if (done[i]) return;
          const tz = crowdClock(C, t), p = crowdState(C, m, tz), Zm = depthM(S, p.x, p.y, Gv), hm = Gv.hAt(p.y), ms = scaleAt(S.plate, p.y, p.x, C.ground) * (C.scale || 1);
          let lat, hit = false;
          if (view === "side") { lat = Zv + CB.half - Zm; hit = Math.abs(lat) <= band && (H.x - (p.x - f * 6 * ms)) * f >= 0 && (p.x - H.xb) * f >= 0; }
          else { const VX = vx8(S, vo), xc = VX + (vx - VX) * (Zv / Zm); lat = (p.x - xc) / (hm / 1.75); hit = Math.abs(lat) <= band && (view === "front" ? H.Zf <= Zm + 0.25 && Zm <= H.Zb + 0.3 : H.Zf >= Zm - 0.25 && Zm >= H.Zb - 0.3); }
          if (!hit) return;
          done[i] = true;
          const r = fr8(`${C.seed ?? 0}|hv|${i}|${m.ph}`), r2 = fr8(`${C.seed ?? 0}|hv2|${i}`), r3_ = fr8(`${C.seed ?? 0}|hv3|${i}`);
          const outer = Math.abs(lat) > band * 0.66;
          let acc = 0, rs = keys[keys.length - 1]; for (const q of keys) { acc += Wt[q] / tot; if (r < acc) { rs = q; break; } }
          if (rs === "spun" && !outer) rs = keys.includes("swept") ? "swept" : keys.find((q) => q !== "spun") || "spun";
          const fm = p.mv && p.mv.u < 1 ? (p.mv.tx > p.mv.sx ? 1 : -1) : p.dir || m.face || 1, kp = hm / 1.75;
          const ft = view === "side" ? f : 0, towardM = view === "side" ? -f : fm; // the screen way to the machine
          let style, face = fm, lift = 0;
          if (rs === "swept") style = r2 < 0.45 ? "knees" : fm === towardM ? "fwd" : "back"; // the bat across the head: onto its knees and over, or straight over
          else if (rs === "knocked") style = "fold";
          else if (rs === "crumple") style = "crumple";
          else if (rs === "over") { style = "thrown"; face = view === "side" ? f : fm; lift = (0.7 + 0.4 * r2) * kp; }
          else if (rs === "back") style = fm === towardM ? "back" : "fwd";
          else style = "spin";
          let p1;
          const along = rs === "back" ? 1.1 + 0.5 * r2 : rs === "over" ? -0.5 : 0.25 + 0.45 * r2;
          if (view === "side") { const side = rs === "spun" ? Math.sign(lat || 1) * (0.8 + 0.6 * r3_) : (r3_ - 0.5) * 0.4, n = nearer(S, p.x + ft * along * kp, p.y, side, Gv); p1 = [n.x, n.y]; }
          else { const sg = view === "front" ? 1 : -1, lx = rs === "spun" ? Math.sign(lat || 1) * (0.8 + 0.6 * r3_) * kp : (r3_ - 0.5) * 0.4 * kp, n = nearer(S, p.x + lx, p.y, sg * along, Gv, vx8(S, vo)); p1 = [n.x, n.y]; }
          if (!p1.every(Number.isFinite)) p1 = [p.x, p.y];
          const s1 = scaleAt(S.plate, p1[1], p1[0], C.ground) * (C.scale || 1), dur = HV_DUR[rs], isIn = Math.abs(lat) <= inner && rs !== "spun";
          const e = { kind: "hv", t: crowdClock(C, t), tc: t, rs, style, face, dur, lift, p0: [p.x, p.y], p1, s0: ms, s1, vo, view, inner: isIn, J0, vy };
          if (view === "side") {
            const len = 0.5 * kp, xF = (tt) => tractorAt(vo, tt)[0];
            const tH = firstT8((tt) => { const q = tractorAt(vo, tt), ss = vo.s || scaleAt(S.plate, q[1], q[0]), ff = face8(vo, tt).f; return (q[0] + ff * CB.front * ss - (p1[0] + ff * len)) * ff >= 0; }, t + dur * 0.7, T1);
            e.tHide = tH ?? null;
            const lim = isIn ? CB.tail : CB.hback;
            e.tShow = e.tHide == null ? null : firstT8((tt) => { const q = tractorAt(vo, tt), ss = vo.s || scaleAt(S.plate, q[1], q[0]), ff = face8(vo, tt).f; return (p1[0] - ff * len - (q[0] + ff * lim * ss)) * ff >= 0 || ff !== f; }, e.tHide, T1);
            if (isIn) for (const w of [CB.wF[0], CB.wR[0]]) { const tw = firstT8((tt) => { const q = tractorAt(vo, tt), ss = vo.s || scaleAt(S.plate, q[1], q[0]); return (q[0] + f * w * ss - p1[0]) * f >= 0; }, t, T1); if (tw != null) bumps.push({ t: tw, amp: (w === CB.wF[0] ? -0.55 : 0.4) * (0.7 + 0.6 * r2) }); }
            void xF;
          } else e.tFlat = isIn ? t + 0.9 : null;
          out[i] = e;
        });
        if (done.every(Boolean)) break;
      }
      if (bumps.length) hid(vo, "_hvB", (vo._hvB || []).concat(bumps.filter((b) => !(vo._hvB || []).some((q) => Math.abs(q.t - b.t) < 1e-6))));
      return out;
    }
    function firstT8(fn, t0, t1) { for (let t = t0; t <= t1 + 1e-6; t += 1 / 30) if (fn(t)) return t; return null; }
    Object.defineProperty(OBJ, "__hvKills", { enumerable: false, configurable: true, value: (C, members, W, out) => {
      const ev = C._hv8 && C._hv8.get(W); if (!ev) return;
      ev.forEach((e, i) => { if (e && out[i] == null) out[i] = { t: e.t, style: e.style, fx: true, dur: e.dur, _hv: e }; });
    } });
    // the member: falls (a dry puff, a dust burst at the header), under the machine (hidden), shown flattened with a dust puff
    function drawHv(C, m, e, tau, z) {
      const u = clamp(tau / e.dur, 0, 1), eu = EASE.out(u), x = lerp(e.p0[0], e.p1[0], eu), y = lerp(e.p0[1], e.p1[1], eu), s = lerp(e.s0, e.s1, eu);
      const lift = e.lift ? e.lift * 4 * u * (1 - u) : 0, J = downJ(e.style, tau, e.J0, e.dur), tS = e.tc + tau;
      const hidden = e.tHide != null && tS >= e.tHide && (e.tShow == null || tS < e.tShow), shown = e.tShow != null && tS >= e.tShow;
      m.cy = e.view === "side" && !shown ? Math.min(y, e.vy - 1) : y;
      draw(m.F, { x, y: y - lift, s, face: e.face, joints: J, expr: z ? "zombie" : "worried", exprOver: tau > 0.12 ? SHUT8 : null, t: tau, noShadow: !!lift || hidden });
      const flat = e.inner && ((shown && e.view === "side") || (e.tFlat != null && tS >= e.tFlat));
      if (flat) { const k2 = 1, tr = m.F.g.getAttribute("transform") || ""; m.F.g.setAttribute("transform", tr + ` scale(${r3(1 + 0.05 * k2)},${r3(1 - 0.3 * k2)})`); }
      m.F.g.setAttribute("opacity", hidden ? 0 : 1); m._hv8op = true;
      bodyPuff(m.F, J, tau, !hidden);
      if (!m.F._dhv) m.F._dhv = [0, 1, 2].map(() => el("ellipse", { fill: "#cdbf9e", opacity: 0 }, m.F.g));
      const ua = shown ? tS - e.tShow : tau < 0.5 ? tau : -1;
      m.F._dhv.forEach((E2, i) => { if (ua < 0 || ua > 0.8 || hidden) { E2.setAttribute("opacity", 0); return; } const w = EASE.out(ua / 0.8); E2.setAttribute("cx", r1((i - 1) * (10 + 18 * w))); E2.setAttribute("cy", r1(-3 - 6 * w - (shown ? 0 : 30))); E2.setAttribute("rx", r1(10 + 16 * w)); E2.setAttribute("ry", r1(3 + 5 * w)); E2.setAttribute("opacity", r3(0.5 * (1 - ua / 0.8))); });
    }
    const unHv = (m) => { if (m._hv8op) { m.F.g.setAttribute("opacity", 1); m._hv8op = false; } if (m.F._dhv) m.F._dhv.forEach((E2) => E2.setAttribute("opacity", 0)); };

    // ================================================================ (4) OBJ swath — the stubble revealed along the header's track
    // { type: "swath", vehicle: "<combine id>", reveal_plate?: "<twin plate id: the same view harvested to stubble>", band? (m, 4.5),
    //   lift? (m, 0: the whole ground strip shows; ≈ 1 = physically — the near part of the cut strip stays hidden behind the uncut wheat
    //   nearer the camera, which on a low camera hides most of it), wheat? (m, 1.0: the cut crop's height — the plate's cut-outs are removed
    //   up to it over the strip, so the machine and the bodies behind the swath's far edge are not covered by wheat that is gone), feather? (px, 5), cut?: [[[x, y]…]…] (strips already cut before the shot, stage px), occluders?: false
    //   (keep the plate's cut-outs inside the cut strip: by default the standing-wheat cut-outs are removed there so the dead lying in the
    //   stubble show), lead?: false (a machine cutting from the shot's first frame has its own footprint — tail to header — already cut;
    //   false = only from the header on), region?: [x0, y0, x1, y1] | [[x, y]…] (only there: the row band — wheat_harvest_day regions.rowN), stubble?: "code" (TEST ONLY, no twin painted yet: a flat code stubble fill) } — drawn over the plate, behind the
    //   figures; it grows while the combine cuts (header down, engine running, moving). Owner rule: a changed state = the painted twin.
    const swGeo = (S, o, vo) => {
      if (o._swQ) return o._swQ;
      if (V24 && V24.isMesh(vo)) return hid(o, "_swQ", V24.swGeo(S, o, vo)); // motion 24: the header edge in 3-D
      const Q = [], band = o.band ?? 4.5, lift = o.lift ?? 0, wh = o.wheat ?? 1.0, T1 = (S.shotDur || 8) + 0.5, view = vo.view || "side";
      let prev = null;
      for (let t = 0; t <= T1 + 1e-6; t += 0.08) {
        if (!cutting8(vo, t)) { prev = null; continue; }
        const [vx, vy] = tractorAt(vo, t), f = face8(vo, t).f, vs = vo.s || scaleAt(S.plate, vy, vx), Gv = gm(S, vx, vy);
        let cur;
        if (view === "side") { const hx = vx + f * CB.front * vs, a = nearer(S, hx, vy, -band - CB.half, Gv), b = nearer(S, hx, vy, band - CB.half, Gv); cur = { far: [a.x, a.y], farUp: [a.x, a.y - wh * a.h / 1.75], near: [b.x, Math.max(a.y, b.y - lift * b.h / 1.75)] }; }
        else { const sg = view === "front" ? 1 : -1, n = nearer(S, vx, vy, sg * CB.frontM, Gv, vx8(S, vo)), w = band * n.h / 1.75; cur = { l: [n.x - w, n.y], r: [n.x + w, n.y], up: wh * n.h / 1.75 }; }
        if (!prev && t < 0.05 && o.lead !== false) { // already cutting at the shot's start: the strip under the machine (tail → header) is cut
          if (view === "side") { const tx = vx + f * CB.tail * vs, a = nearer(S, tx, vy, -band - CB.half, Gv), b = nearer(S, tx, vy, band - CB.half, Gv), P0 = { far: [a.x, a.y], farUp: [a.x, a.y - wh * a.h / 1.75], near: [b.x, Math.max(a.y, b.y - lift * b.h / 1.75)] }; Q.push({ t: -1, q: [P0.far, cur.far, cur.near, P0.near], k: [P0.farUp, cur.farUp, cur.near, P0.near] }); }
          else { const sg = view === "front" ? 1 : -1, n = nearer(S, vx, vy, -sg * CB.rearM, Gv, vx8(S, vo)), w = band * n.h / 1.75, P0 = { l: [n.x - w, n.y], r: [n.x + w, n.y], up: wh * n.h / 1.75 }, fr = P0.l[1] < cur.l[1] ? P0 : cur, nr = fr === P0 ? cur : P0; Q.push({ t: -1, q: [P0.l, P0.r, cur.r, cur.l], k: [[fr.l[0], fr.l[1] - fr.up], [fr.r[0], fr.r[1] - fr.up], nr.r, nr.l] }); }
        }
        if (prev) {
          if (view === "side") Q.push({ t, q: [prev.far, cur.far, cur.near, prev.near], k: [prev.farUp, cur.farUp, cur.near, prev.near] });
          else { const fr = prev.l[1] < cur.l[1] ? prev : cur, nr = fr === prev ? cur : prev; Q.push({ t, q: [prev.l, prev.r, cur.r, cur.l], k: [[fr.l[0], fr.l[1] - fr.up], [fr.r[0], fr.r[1] - fr.up], nr.r, nr.l] }); }
        }
        prev = cur;
      }
      return hid(o, "_swQ", Q);
    };
    OBJ.swath = {
      make(g, o, id) {
        const uid = sid8(id, "sw"), defs = el("defs", {}, g), fl = el("filter", { id: uid + "b", x: "-5%", y: "-5%", width: "110%", height: "110%" }, defs); el("feGaussianBlur", { stdDeviation: o.feather ?? 5 }, fl);
        let rg = null; if (o.region) { const R = o.region, cp = el("clipPath", { id: uid + "c" }, defs); if (Array.isArray(R[0])) el("polygon", { points: R.map((p) => p.join(",")).join(" ") }, cp); else el("rect", { x: R[0], y: R[1], width: R[2] - R[0], height: R[3] - R[1] }, cp); rg = `url(#${uid}c)`; }
        const mk = el("mask", { id: uid + "m", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 1920, height: 1080 }, defs), mkG = el("g", rg ? { "clip-path": rg } : {}, mk), mp = el("path", { fill: "#fff", filter: `url(#${uid}b)` }, mkG);
        const ok = el("mask", { id: uid + "k", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 1920, height: 1080 }, defs); el("rect", { x: -100, y: -100, width: 2120, height: 1280, fill: "#fff" }, ok); const okG = el("g", rg ? { "clip-path": rg } : {}, ok), kp = el("path", { fill: "#000", filter: `url(#${uid}b)` }, okG);
        let img = null;
        if (o.reveal_plate) img = el("image", { href: (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", o.reveal_plate), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none", mask: `url(#${uid}m)` }, g);
        else if (o.stubble === "code") {
          const pt = el("pattern", { id: uid + "p", patternUnits: "userSpaceOnUse", width: 16, height: 10 }, defs); el("rect", { width: 16, height: 10, fill: "#cdb878" }, pt);
          el("path", { d: "M2,9 L3,4 M7,10 L7.6,5 M12,9 L13,3.6", stroke: "#9a8248", "stroke-width": 1.1, fill: "none", "stroke-linecap": "round" }, pt);
          img = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: `url(#${uid}p)`, mask: `url(#${uid}m)` }, g);
        }
        return { mp, kp, img, uid, fgDone: false };
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; const vo = objOf(S, o.vehicle);
        if (!vo || !isComb(vo) || !on) { E.mp.setAttribute("d", "M0,0"); E.kp.setAttribute("d", "M0,0"); return; }
        if (!E.fgDone && S.fg && o.occluders !== false) { S.fg.forEach((f) => { if (!f.g.getAttribute("mask")) f.g.setAttribute("mask", `url(#${E.uid}k)`); }); E.fgDone = true; }
        let d = (o.cut || []).map(polyD).join(" "), dk = d;
        for (const it of swGeo(S, o, vo)) { if (it.t > t) break; d += " " + polyD(it.q); dk += " " + polyD(it.k); }
        E.mp.setAttribute("d", d.trim() || "M0,0"); E.kp.setAttribute("d", dk.trim() || "M0,0");
      },
    };
    // ================================================================ (4b) OBJ reel_pov — a code reel turning over a PAINTED one (the cab POV)
    // { type: "reel_pov", box: [x0, y0, x1, y1] (the painted reel's front: its two ends and its top / bottom on screen), rate? (rev/s, 0.75)
    //   | keys?: [[t, rev/s]], run?: [[t0, t1]] (turning; default the whole shot), choke?: t (jams at once), die?: t (runs down over 2 s),
    //   bats? (6), color? ("#b8402f"), blur? (0.6: a soft band of the reel's colour over the still painted bats while it turns — gone when
    //   it stops, so a stopped reel is the painting), tines? (true), clip?: [[x, y]…] (only inside: the glass), dir? (1: the front bats
    //   move DOWN — the sweep) } — drawn in front of the plate's cut-outs (the painted header fg) unless `front: false`.
    const reelSpeed = (o, t) => { const on = !o.run || inRanges(o.run, t), base = o.keys ? keyAt(o.keys, t, 0.75) : o.rate ?? 0.75; let w = on ? base : 0;
      if (o.choke != null && t >= o.choke) w = 0; if (o.die != null && t >= o.die) w *= Math.exp(-(t - o.die) * 1.6); if (o.run && o.run.length) { const w0 = o.run[0][0]; if (t < w0 + 0.8 && t >= w0) w *= (t - w0) / 0.8; } return w; };
    OBJ.reel_pov = {
      make(g, o, id) {
        const S = o._stage; if (S && S.front && o.front !== false && g.parentNode !== S.front) S.front.appendChild(g);
        const uid = sid8(id, "rp"), defs = el("defs", {}, g), G = el("g", {}, g); let cp = null;
        if (o.clip) { const c = el("clipPath", { id: uid + "c" }, defs); el("polygon", { points: o.clip.map((p) => p.join(",")).join(" ") }, c); G.setAttribute("clip-path", `url(#${uid}c)`); cp = true; }
        const fl = el("filter", { id: uid + "f", x: "-5%", y: "-30%", width: "110%", height: "160%" }, defs); el("feGaussianBlur", { stdDeviation: 6 }, fl);
        const col = o.color || "#b8402f", [x0, y0, x1, y1] = o.box;
        const band = el("rect", { x: x0, y: y0, width: x1 - x0, height: y1 - y0, rx: (y1 - y0) / 2, fill: col, filter: `url(#${uid}f)`, opacity: 0 }, G);
        const bats = Array.from({ length: o.bats ?? 6 }, () => ({ ink: L8(G, "", INK, 7), c: L8(G, "", col, 4), tn: L8(G, "", shadeHex(col, 0.7), 2) }));
        return { G, band, bats, cp };
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        if (!o._ra || o._ra.t0 > t) hid(o, "_ra", { t0: 0, a: 0 }); // integrate the angle from 0 (grid)
        let a = 0; for (let tt = 0; tt < t; tt += 1 / 30) a += reelSpeed(o, tt) * 360 / 30;
        const w = reelSpeed(o, t), [x0, y0, x1, y1] = o.box, cy = (y0 + y1) / 2, R = (y1 - y0) / 2, sp = clamp(w / 0.5, 0, 1), dir = o.dir ?? 1;
        E.band.setAttribute("opacity", r3((o.blur ?? 0.6) * sp));
        E.bats.forEach((B, i) => {
          if (sp < 0.02) { B.ink.setAttribute("d", ""); B.c.setAttribute("d", ""); B.tn.setAttribute("d", ""); return; }
          const ph = (dir * a + (i * 360) / E.bats.length) * D2R, y = cy - R * Math.cos(ph), zf = Math.sin(ph), ins = 0.02 * (x1 - x0) * (1 - zf);
          const d = `M${r1(x0 + ins)},${r1(y)} L${r1(x1 - ins)},${r1(y)}`; B.ink.setAttribute("d", d); B.c.setAttribute("d", d);
          let tn = ""; if (o.tines !== false) for (let x = x0 + 20; x < x1 - 10; x += 26) tn += `M${r1(x)},${r1(y)} l0,${r1((14 + 6 * zf) * (R / 60))} `; B.tn.setAttribute("d", tn);
          const op = r3(sp * (zf >= 0 ? 1 : 0.45)); B.ink.setAttribute("opacity", op); B.c.setAttribute("opacity", op); B.tn.setAttribute("opacity", op);
        });
      },
    };
    // ================================================================ (4c) OBJ glass_slap — dead hands slapping a PAINTED cab glass (cab / POV plates)
    // { type: "glass_slap", area: [x0, y0, x1, y1] (the pane on screen: the hands rise from its lower edge y1), slaps: [t | { t, u? (0..1
    //   across), dur? (1.6), pair?: false }], size? (px: a palm's width, 34), smear?: true } — a grey-green forearm up from below the pane's
    //   edge, the palm slapped flat with spread fingers (a short squash), held, dragged down and gone, a dusty smear fading on the glass (no
    //   blood). Drawn in front of the plate's cut-outs (the painted pane / frame) unless `front: false`. The combine's own `slap` does the
    //   same on the code cab.
    OBJ.glass_slap = {
      make(g, o, id) {
        const S = o._stage; if (S && S.front && o.front !== false && g.parentNode !== S.front) S.front.appendChild(g);
        const G = el("g", {}, g), hand8 = () => ({ arm: L8(G, "", INK, 1), armC: L8(G, "", "#a3b496", 1), palm: P8(G, "", "#a3b496", 1.6), fing: L8(G, "", INK, 1), fingC: L8(G, "", "#a3b496", 1) });
        const SL = (o.slaps || []).map((q) => (typeof q === "number" ? { t: q } : q));
        return { G, slaps: SL.map((q, i) => ({ q, u: q.u ?? fr8(`${id}|gs${i}`) * 0.8 + 0.1, smear: L8(G, "", "#d4dad6", 1, { opacity: 0 }), H: q.pair === false ? [hand8()] : [hand8(), hand8()] })) };
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const [x0, , x1, y1] = o.area, k = (o.size ?? 34) / 15, gb = y1;
        const off = (Hn) => { for (const e of [Hn.arm, Hn.armC, Hn.palm, Hn.fing, Hn.fingC]) e.setAttribute("d", ""); };
        E.slaps.forEach((SLp) => {
          const q = SLp.q, du = q.dur ?? 1.6, tau = t - q.t, xa = lerp(x0, x1, SLp.u);
          if (tau < 0 || tau > du + 1.6) { SLp.H.forEach(off); SLp.smear.setAttribute("opacity", 0); return; }
          SLp.H.forEach((Hn, j) => {
            const tj = tau - j * 0.12, x = xa + (j ? 17 * k : 0), lean = (j ? 5 : -4) * k;
            if (tj < 0 || tj > du) { off(Hn); return; }
            const up = EASE.out(clamp(tj / 0.2, 0, 1)), down = EASE.in(clamp((tj - du * 0.5) / (du * 0.5), 0, 1)), py = gb + 10 * k - up * (32 + 4 * j) * k + down * 44 * k, sq = tj > 0.18 && tj < 0.3 ? 0.84 : 1;
            Hn.arm.setAttribute("stroke-width", r1(8.4 * k)); Hn.armC.setAttribute("stroke-width", r1(5.4 * k)); Hn.fing.setAttribute("stroke-width", r1(4.4 * k)); Hn.fingC.setAttribute("stroke-width", r1(2.4 * k));
            const d = `M${r1(x - lean * 2)},${r1(gb + 40 * k)} L${r1(x)},${r1(py + 9 * k)}`; Hn.arm.setAttribute("d", d); Hn.armC.setAttribute("d", d);
            const w = (7.4 / sq) * k, h = 8.6 * sq * k; Hn.palm.setAttribute("d", `M${r1(x - w)},${r1(py + 8 * k)} C${r1(x - w - 1.5 * k)},${r1(py - 2 * k)} ${r1(x - w + k)},${r1(py - h)} ${r1(x)},${r1(py - h)} C${r1(x + w - k)},${r1(py - h)} ${r1(x + w + 1.5 * k)},${r1(py - 2 * k)} ${r1(x + w)},${r1(py + 8 * k)} Z`);
            let df = ""; for (const [fx, fl] of [[-5.4, 6.5], [-1.8, 8.5], [1.8, 8], [5.4, 6]]) df += `M${r1(x + fx * k)},${r1(py - h + 2 * k)} l${r1(fx * 0.25 * k)},${r1(-fl * sq * k)} `; df += `M${r1(x - w + 0.5 * k)},${r1(py + k)} l${r1(-5 * k)},${r1(-3 * k)}`;
            Hn.fing.setAttribute("d", df); Hn.fingC.setAttribute("d", df);
          });
          const sm = clamp(tau - du * 0.5, 0, du * 0.5); SLp.smear.setAttribute("stroke-width", r1(5 * k));
          SLp.smear.setAttribute("d", sm > 0 && o.smear !== false ? `M${r1(xa)},${r1(gb - 24 * k)} L${r1(xa + k)},${r1(gb - 24 * k + sm * 34 * k)} M${r1(xa + 17 * k)},${r1(gb - 26 * k)} L${r1(xa + 18 * k)},${r1(gb - 26 * k + sm * 30 * k)}` : ""); SLp.smear.setAttribute("opacity", r3(sm > 0 ? 0.42 * clamp(1 - (tau - du) / 1.6, 0, 1) : 0));
        });
      },
    };
    // is a ground point already cut at t (a swath of the same combine)?
    const inQuad = (q, x, y) => { let s = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); if (Math.abs(c) < 1e-9) continue; if (s === 0) s = Math.sign(c); else if (Math.sign(c) !== s) return false; } return true; };
    function cutAt(S, vo, x, y, t) {
      const sw = S.objs.find((q) => q.o.type === "swath" && q.o.vehicle === vo.id); if (!sw) return false;
      for (const it of swGeo(S, sw.o, vo)) { if (it.t > t) break; if (inQuad(it.q, x, y)) return true; }
      return (sw.o.cut || []).some((P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; });
    }

    // ================================================================ (5) VEH cattle_trailer + `tow` behind a `tractor`
    // { type: "vehicle", kind: "cattle_trailer", id, x, y, s?, face? (1 = tongue to the right), color? ("#c9ced2" silver), ramp?: [[t,
    //   0..1]] (the back ramp: 1 = down on the ground), straw?: true, tow?: "<tractor id | vehicle id>", arm? (m, 4.6: coupler → axle) }
    //   — the long silver stock trailer, side view: slatted sides, rounded front, tandem axle, A-frame tongue + jack. With `tow` it rides
    //   on the tug's drawbar (a `tractor`: its hitch behind the rear wheel; a vehicle kind with `hitch`; else the tug's rear end) and its
    //   wheels follow the drawbar's own track (a tug swinging into the depth pulls it round behind); it faces the way it is pulled.
    //   Without `tow` it is a parked trailer (every vehicle key).
    const TR_HITCH = [-56, -20];
    if (!VEH.cattle_trailer) {
      const M = (VEH.cattle_trailer = { L: 420, color: "#c9ced2", wheels: [[-30, 17], [10, 17]], seats: { driver: [0, -40], in1: [-80, -30], in2: [60, -30] }, front: [],
        body: "M-176,-28 L-176,-140 Q-176,-150 -166,-150 L146,-150 Q178,-148 182,-118 L182,-28 Z",
        glass: "M-164,-136 L162,-136 L162,-131 L-164,-131 Z M-164,-122 L168,-122 L168,-117 L-164,-117 Z M-164,-108 L172,-108 L172,-103 L-164,-103 Z M-164,-94 L174,-94 L174,-89 L-164,-89 Z",
        detail: "M-120,-148 L-120,-38 M-62,-148 L-62,-38 M-4,-148 L-4,-38 M54,-148 L54,-38 M112,-148 L112,-38 M-176,-60 L182,-60",
        glassFill: "#1f2428", glassAlpha: 0.85, light: [-174, -44], exhaust: [-174, -22], rampHinge: [-176, -28], rampLen: 104, towPt: [252, 0], vib: 0.2,
        extra: [["M-176,-36 L182,-36 L182,-28 L-176,-28 Z", "shade"], ["M-60,-28 Q-10,-56 40,-28 Z", "#3a3d40"], ["M-176,-150 L182,-150 L182,-146 L-176,-146 Z", "shade"],
          ["M182,-38 L246,-26 L246,-20 L182,-30 Z", "#4a4f55"], ["M240,-30 L254,-30 L254,-20 L240,-20 Z", "#2e3134"], ["M214,-30 L218,-30 L218,-4 L214,-4 Z M208,-4 L224,-4 L224,0 L208,0 Z", "#4a4f55"],
          ["M-170,-80 L-162,-80 L-162,-40 L-170,-40 Z", "#c43a2e"]], e38v8: true });
      M.makeTop = (V) => { if (V.glow) V.glow.setAttribute("rx", 0); if (V.light) V.light.setAttribute("fill", "#c43a2e"); V.puffs.forEach(rmEl); V.puffs.length = 0; };
      M.make = (V, o) => { if (o.straw !== false) { const g = el("g", {}, V.body); L8(g, "M-150,-34 l8,-4 M-120,-33 l9,-3 M-80,-34 l7,-5 M-40,-33 l10,-3 M10,-34 l8,-4 M60,-33 l9,-4 M110,-34 l7,-3", "#d8bd6a", 1.6); } };
      M.posAt = (o, t, x, y) => {
        if (!o.tow) return [x, y];
        const S = o._stage, tug = objOf(S, o.tow); if (!tug || tug === o) return [x, y];
        const HT = tug.type === "tractor" ? TR_HITCH : (VEH[tug.kind] && VEH[tug.kind].hitch) || [-((VEH[tug.kind] || { L: 300 }).L) / 2, -20];
        const hp = (tt) => { const [tx, ty] = tractorAt(tug, tt), ts = tug.s || scaleAt(S.plate, ty, tx), tf = tug.face || 1; return [tx + tf * HT[0] * ts, ty, ts, tf]; };
        const h = hp(t), sT = o.s || scaleAt(S.plate, h[1], h[0]), arm = (o.arm ?? 4.6) * UM * sT;
        // walk back along the drawbar's own track until `arm` px of it lie behind the hitch; else straight behind the tug
        let acc = 0, a = null, q0 = h;
        for (let tt = t - 0.05; tt > t - 60; tt -= 0.05) { const q = hp(tt), dd = Math.hypot(q[0] - q0[0], q[1] - q0[1]); if (acc + dd >= arm) { const u = (arm - acc) / (dd || 1); a = [lerp(q0[0], q[0], u), lerp(q0[1], q[1], u)]; break; } acc += dd; q0 = q; if (tt < 0 && dd < 1e-6) break; }
        if (!a) { const rest = arm - acc; a = [q0[0] - h[3] * rest, q0[1]]; }
        const f = Math.sign(h[0] - a[0]) || h[3]; o.face = f;
        return [h[0] - f * M.towPt[0] * sT, a[1]];
      };
    }

    // ================================================================ (6) hurdles: wired into a gap, staked, bowing in under a press
    // OBJ hurdles + `wired?: true` (wire twists at every joint, top and bottom: "wired into the gaps"), `stakes?: true` (a stake driven at
    //   every joint), `bow?: { keys: [[t, 0..1]] | at + dur + to, u? (0.5: where along the row), w? (0.3 of its length), deg? (48: the lean
    //   at 1), dir? (1 toward the camera), shake? (true: creaking while it rises) }` ("the hurdles behind its wire bow inward" — pair it
    //   with a `wire_fence` `bulge` at the same u). A `fall` still topples them (the panel takes the larger of the two angles).
    if (OBJ.hurdles && !OBJ.hurdles.__v08) {
      const H0 = OBJ.hurdles;
      OBJ.hurdles = { ...H0, __v08: true,
        make(g, o, id) { const E = H0.make(g, o, id); if (o.wired || o.stakes || o.bow) { E.tie = el("path", { fill: "none", stroke: "#3a3d40", "stroke-width": 2.2, "stroke-linecap": "round" }, E.G); E.stk = el("path", { fill: "#6b5a44", stroke: INK, "stroke-width": 1.4, "stroke-linejoin": "round" }, E.G); } return E; },
        draw(E, o, t, on, S) {
          if (!o.wired && !o.stakes && !o.bow) return H0.draw(E, o, t, on, S);
          S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !S) return;
          const n = o.n ?? 10, A = o.from, B = o.to, F = o.fall, Bw = o.bow; let di = "", dt = "", dS = "";
          const Kb = Bw ? clamp(Bw.keys ? keyAt(Bw.keys, t, 0) : Bw.at != null ? (Bw.to ?? 1) * smooth(seg(t, Bw.at, Bw.at + (Bw.dur ?? 2))) : 0, 0, 1.4) : 0, ub = Bw ? Bw.u ?? 0.5 : 0.5, wb = Bw ? Bw.w ?? 0.3 : 0.3;
          const shk = Bw && Bw.shake !== false && Kb > 0.05 ? 0.035 * Math.sin(t * 23) * Math.min(1, Kb) : 0;
          for (let i = 0; i < n; i++) {
            const a = [lerp(A[0], B[0], i / n), lerp(A[1], B[1], i / n)], b = [lerp(A[0], B[0], (i + 0.94) / n), lerp(A[1], B[1], (i + 0.94) / n)], kp = scaleAt(S.plate, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2) * UM, Hh = (o.h ?? 0.9) * kp;
            let th = 0, land = null;
            if (F) { const rank = F.from === "right" ? n - 1 - i : Array.isArray(F.from) ? Math.hypot((a[0] + b[0]) / 2 - F.from[0], (a[1] + b[1]) / 2 - F.from[1]) / (Math.hypot(B[0] - A[0], B[1] - A[1]) / n || 1) : i, ti = (F.at ?? 0) + rank * (F.gap ?? 0.07), du = F.dur ?? 0.32, u = clamp((t - ti) / du, 0, 1); th = (Math.PI / 2) * EASE.in(u); if (u >= 1) { const q = t - ti - du; th -= 0.12 * Math.exp(-q * 7) * Math.abs(Math.sin(q * 16)); land = q; } }
            if (Kb) { const um = (i + 0.47) / n, bth = (Bw.deg ?? 48) * D2R * Kb * Math.exp(-((um - ub) * (um - ub)) / (wb * wb)) + shk * (i % 2 ? 1 : -1); th = Math.max(th, bth); }
            const dz = (F && F.dir) ?? (Bw && Bw.dir) ?? 1, top = (p) => [p[0], p[1] - Hh * Math.cos(th) + dz * Hh * 0.35 * Math.sin(th)];
            const Q = (u, v) => { const p = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], q = top(p); return [lerp(p[0], q[0], v), lerp(p[1], q[1], v)]; };
            di += `M${pp(Q(0, 0))} L${pp(Q(0, 1))} M${pp(Q(1, 0))} L${pp(Q(1, 1))} M${pp(Q(0, 0.25))} L${pp(Q(1, 0.25))} M${pp(Q(0, 0.6))} L${pp(Q(1, 0.6))} M${pp(Q(0, 0.95))} L${pp(Q(1, 0.95))} M${pp(Q(0, 0.25))} L${pp(Q(1, 0.95))} `;
            if (o.wired) for (const v of [0.2, 0.85]) { const c = Q(1, v), r = 0.035 * kp; dt += `M${r1(c[0] - r)},${r1(c[1] - r)} l${r1(2 * r)},${r1(2 * r)} M${r1(c[0] + r)},${r1(c[1] - r)} l${r1(-2 * r)},${r1(2 * r)} `; }
            if (o.stakes) { const c = b, w = 0.03 * kp, hS = Hh * 1.05; dS += polyD([[c[0] - w, c[1] + 0.06 * kp], [c[0] + w, c[1] + 0.06 * kp], [c[0] + w, c[1] - hS], [c[0], c[1] - hS - w * 2], [c[0] - w, c[1] - hS]]) + " "; }
            const D = E.dust[i]; if (D) { if (land == null || land > 0.9 || o.dust === false) D.setAttribute("opacity", 0); else { const c = Q(0.5, 0.5); D.setAttribute("cx", r1(c[0])); D.setAttribute("cy", r1(c[1])); D.setAttribute("rx", r1((0.5 + land * 1.4) * Hh)); D.setAttribute("ry", r1((0.15 + land * 0.3) * Hh)); D.setAttribute("opacity", r3(0.5 * (1 - land / 0.9))); } }
          }
          E.ink.setAttribute("d", di); E.col.setAttribute("d", di); if (E.tie) E.tie.setAttribute("d", dt); if (E.stk) E.stk.setAttribute("d", dS);
        } };
    }

    // ---- mount: combine run clipped by `die` / `choke`; climb_cab; (after every other kit) harvest events + the member hooks
    function pre8(S) {
      for (const ob of S.objs) { const o = ob.o; if (!isComb(o)) continue;
        if (o._f0 === undefined) hid(o, "_f0", o.face || 1);
        if (o._run0 === undefined) hid(o, "_run0", o.run || null);
        const dieT = o.die != null && o.die !== false ? o.die : o.choke != null && o.die !== false ? o.choke + 1.3 : null;
        if (dieT != null && o._run0) o.run = o._run0.map(([a, b]) => [a, Math.min(b ?? 1e9, dieT)]).filter(([a, b]) => b > a);
        hid(o, "_rA", null); hid(o, "_swQ", null); hid(o, "_hvB", null);
      }
      for (const ob of S.objs) if (ob.o.type === "swath") hid(ob.o, "_swQ", null);
      preClimb(S);
    }
    function post8(S) {
      for (const [ci, cw] of S.crowds.entries()) {
        const C = cw.C; if (C.kind === "animal" || !C.kill) continue;
        const ws = (Array.isArray(C.kill) ? C.kill : [C.kill]).filter((W) => W && W.harvest); if (!ws.length) continue;
        const Mp = new Map(); ws.forEach((W) => Mp.set(W, hvEvents(S, C, cw.m, W))); hid(C, "_hv8", Mp); C._kills = null;
        const wade = ws.map((W) => W.wade).find((v) => v != null), wadeSpec = wade == null || wade === false ? null : typeof wade === "object" ? { edge: "grass", ...wade } : { depth: wade === true ? 0.45 : wade, edge: "grass" };
        const vo = objOf(S, ws[0].harvest), prev = C._e25, members = cw.m, idb = `${String(S.shot.id).replace(/[^a-zA-Z0-9_-]/g, "")}hv${ci}m`;
        C._e25 = (C2, m, mi, tz, plate, z) => {
          const K = crowdKills(C2, members)[mi];
          if (K && K._hv && tz >= K.t) { if (wadeSpec && m._hvW) { applySink(m.F, null); m._hvW = false; } drawHv(C2, m, K._hv, tz - K.t, z); return true; }
          unHv(m);
          if (wadeSpec) { if (!S.sinkDefs) S.sinkDefs = el("defs", {}, S.svg); const cs = crowdState(C2, m, tz), tS = tz; const w = !(vo && cutAt(S, vo, cs.x, cs.y, tS)); if (w) { applySink(m.F, wadeSpec, tS, S.sinkDefs, idb + mi); m._hvW = true; } else if (m._hvW) { applySink(m.F, null); m._hvW = false; } }
          return prev ? prev(C2, m, mi, tz, plate, z) : null;
        };
      }
    }
    HOOKS.onMount("e038_v08", { pre: pre8, post: post8 });
  }
  // ---- H2-E038 engine pass v08 END (stage)