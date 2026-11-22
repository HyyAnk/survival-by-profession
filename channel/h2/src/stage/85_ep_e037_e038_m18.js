  // ---- H2-E037 engine pass B (theme-park set pieces, 2026-11-18) — guides: set-pieces.md "Set pieces (H2-E037 electrician)" (airbag,
  // breaker, wall_speaker, hatch_fx, tremor, crowd `ledge`, rope `taut`, screen `lineColors`, coins `kind: "berries"`, tablet app
  // `show_button`, fuel_gauge `chalk`, props power_pack / wristband / recorder / lockout_tag / berry_bowl), trains.md "Coaster train +
  // dark-ride cars (H2-E037)" (coaster_train, crowd kill `train`), vehicles.md "Park utility buggy (H2-E037)" (VEH buggy).
  // Everything is OPT-IN: new names or a new field; a shot without them is built and drawn exactly as before. Two one-line hooks outside
  // this block: crowdKills (`if (W.train …)` → OBJ.__trainKills) and the generic object-seat ride (`if (p.sink != null) cur.sink = p.sink`).
  {
    const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), r2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString(), r3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const pp = (p) => r1(p[0]) + "," + r1(p[1]);
    const polyD = (P) => "M" + P.map(pp).join(" L") + " Z";
    const sid = (id, s) => String(id || "e37b").replace(/[^a-zA-Z0-9_-]/g, "") + s;
    const kv = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : typeof k === "boolean" ? (k ? 1 : 0) : keyAt(k, t, d0));
    const onR = (k, t) => k === true || (Array.isArray(k) && k.length && Array.isArray(k[0]) && k.some(([a, b]) => t >= a && t < (b ?? 1e9)));
    const hid = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
    const adopt = (E, o) => { const S = o._stage; if (!S || o.layer === "back" || o.front || E._ad) return; const ob = S.objs.find((x) => x.E === E); if (ob) { ob.sortable = true; E._ad = true; } };
    const PXM = (s) => (s * 100) / 1.8; // stage px per metre at figure scale s (a 1.8 m person = 100 units)
    if (!OBJ.__layer37) Object.defineProperty(OBJ, "__layer37", { value: { make: () => ({}), draw: () => {} }, enumerable: false });
    const layer37 = (S, z) => { const o = { type: "__layer37", z }, g = el("g", {}, null); S.objs.push({ o, g, E: {}, sortable: true }); return { g, o }; };
    const sOf = (S, o, x, y) => (o.s || (S && S.plate ? scaleAt(S.plate, y, x) : 1)) * (o.scale || 1);
    const ringPath = (cx, cy, r, a0, a1) => { const p0 = [cx + Math.cos(a0) * r, cy + Math.sin(a0) * r], p1 = [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r]; return `M${pp(p0)} A${r1(r)},${r1(r)} 0 0,1 ${pp(p1)}`; };

    // ================================================================ (1) airbag — the big blue stunt airbag (Gulch Town, Day 0)
    // { type: "airbag", id, x, y (the ground under the middle of its FRONT bottom edge), w? (m, 8), d? (m, 6: depth, drawn as the top
    //   seen from a little above), h? (m, 1.8 full), s? (figure scale at y; else the plate's), persp? (0.06: how much of the top shows —
    //   screen rise per metre of depth ÷ px per metre; 0.06 = a camera at head height, 0.25 = from a balcony), skew? (px per metre of depth sideways, 0), inflate?: [[t, 0..1]] (0 = flat on the dirt, 1 = full;
    //   default 1 — the blower roars → `[[t, 0], [t + 2, 1]]`), color? ("#2f6fd0"), blower?: { x, y (its foot), run: [[t0, t1]], s? }
    //   (the small blower box with a fan blur, a fat hose to the bag's side), dents?: [{ at, u (−1..1 across), k? (1) }] (an extra knock:
    //   a dead clambering, a blow), land? (1: the bounce when a rider arrives), z?, layer? }
    // Riders (`ride: "<airbag id>"`, `seat`): "top@u" (lying on it, default pose lie_back: sinks deep, dents, bounces), "stand@u" (standing
    // on the soft top: sinks a little, wobbles), "sit@u", "climb@u" (clambering up the front face over its rideOn window: pose
    // z_climb_side, wobbly), "edge@u" (crouched on the front top edge). u = −1 (left end) … 1 (right end); "top@u,v" adds v = 0 (front
    // edge) … 1 (back edge). A rider's arrival (its rideOn start) dents the bag and it bounces back (`land`). The bag dents under every
    // rider; the rider sinks into it (`sink`). Seat point for hand-placed steps (front top edge): [x + u·w/2·pxm, y − h·pxm], pxm = s·55.6.
    const ABAG = { blue: "#2f6fd0" };
    function bagGeo(o, t, S) {
      const s = sOf(S, o, o.x, o.y), k = PXM(s), W = (o.w ?? 8) * k, D = (o.d ?? 6) * k, Hf = (o.h ?? 1.8) * k, v = clamp(kv(o.inflate, t, 1), 0, 1);
      const ve = v < 1 ? 1 - Math.pow(1 - v, 2.2) : 1, H = Hf * (0.05 + 0.95 * ve);
      return { s, k, W, D, H, Hf, v, ve };
    }
    const bagRiders = (o, S) => (S && S.list ? S.list.filter((A) => A.ride === o.id && typeof A.seat === "string") : []);
    const parseSeat = (seat) => { const m = /^(\w+)(?:@(-?[\d.]+)(?:,(-?[\d.]+))?)?$/.exec(seat || "top"); return { kind: m ? m[1] : "top", u: m && m[2] != null ? clamp(+m[2], -1, 1) : 0, v: m && m[3] != null ? clamp(+m[3], 0, 1) : 0.35 }; };
    // the dents at time t: [{ x (px from the centre), depth (px), width (px) }]
    function bagDents(o, t, S, G) {
      const out = [], land = o.land ?? 1;
      for (const A of bagRiders(o, S)) {
        const win = (A.rideOn || [[0, 1e9]]).find(([a, b]) => t >= a - 0.001 && t < b); if (!win) continue;
        const q = parseSeat(A.seat), tau = t - win[0], lying = q.kind === "top" || q.kind === "sit";
        let dep = (lying ? 0.32 : q.kind === "climb" ? 0.12 : 0.22) * G.k * G.ve, w = (lying ? 1.5 : 0.7) * G.k;
        if (q.kind !== "climb" && win[0] > 0.02) dep += land * 0.55 * G.k * Math.exp(-tau * 3.2) * Math.cos(tau * 9) * (tau < 0.06 ? tau / 0.06 : 1); // arrival: deep, then it springs back
        out.push({ x: q.u * G.W * 0.46, depth: Math.max(0, dep), width: w });
      }
      for (const d of o.dents || []) { const tau = t - (d.at ?? 0); if (tau < 0 || tau > 2) continue; out.push({ x: (d.u ?? 0) * G.W * 0.46, depth: Math.max(0, (d.k ?? 1) * 0.35 * G.k * Math.exp(-tau * 3.6) * Math.cos(tau * 10)), width: 0.9 * G.k }); }
      return out;
    }
    const dentAt = (dents, x) => dents.reduce((a, d) => a + d.depth * Math.exp(-((x - d.x) * (x - d.x)) / (2 * d.width * d.width)), 0);
    OBJ.airbag = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, col = o.color || ABAG.blue;
        E.sh = el("ellipse", { fill: "#000", opacity: 0.22 }, E.G);
        E.top = el("path", { fill: shadeHex(col, 1.22), stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.G);
        E.front = el("path", { fill: col, stroke: INK, "stroke-width": 2.8, "stroke-linejoin": "round" }, E.G);
        E.low = el("path", { fill: shadeHex(col, 0.7), opacity: 0 }, E.G);
        E.seams = el("path", { fill: "none", stroke: shadeHex(col, 0.72), "stroke-width": 1.6 }, E.G);
        E.hi = el("path", { fill: "none", stroke: shadeHex(col, 1.5), "stroke-width": 2, opacity: 0.7, "stroke-linecap": "round" }, E.G);
        E.wr = el("path", { fill: "none", stroke: shadeHex(col, 0.6), "stroke-width": 1.4, opacity: 0 }, E.G);
        if (o.blower) {
          E.bl = el("g", {}, E.G);
          E.hose = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, E.bl); E.hose2 = el("path", { fill: "none", stroke: shadeHex(col, 0.85), "stroke-linecap": "round" }, E.bl);
          E.box = el("path", { fill: "#c9cdd0", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, E.bl);
          E.fan = el("circle", { fill: "#2a2e33", stroke: INK, "stroke-width": 1.6 }, E.bl);
          E.blades = el("path", { fill: "none", stroke: "#9aa2a8", "stroke-linecap": "round" }, E.bl);
          E.blur = el("circle", { fill: "#cfd6db", opacity: 0 }, E.bl);
          E.rings = [0, 1, 2].map(() => el("path", { fill: "none", stroke: "#e8eef2", "stroke-width": 2, opacity: 0 }, E.bl));
        }
        o._z = o.z ?? o.y;
        return E;
      },
      draw(E, o, t, on, S0) {
        const S = S0 || o._stage; adopt(E, o); E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const G = bagGeo(o, t, S), x = o.x, y = o.y, W = G.W, H = G.H, k = G.k, dents = bagDents(o, t, S, G), run = o.blower ? onR(o.blower.run, t) : false;
        const dTop = (o.d ?? 6) * (o.persp ?? 0.06) * k * (0.25 + 0.75 * G.ve), skew = (o.skew ?? 0) * (o.d ?? 6);
        const n = 28, wob = run && G.v < 1 ? 1 : 0.25, flat = 1 - G.ve;
        // the top edge of the front face (dents, puffy waves while it fills, wrinkles when flat)
        const rc = Math.min(H * 0.32, 0.45 * k); // rounded top corners (a puffy bag)
        const edge = (u) => { const xx = (u - 0.5) * (W - 2 * rc), wav = Math.sin(u * 18 + t * 7) * (2 + 10 * flat) * wob * (G.v < 1 ? 1 : 0.2) + Math.sin(u * 37) * 5 * flat; return [x + xx, y - H + dentAt(dents, xx) + wav]; };
        const F = [], T = [];
        for (let i = 0; i <= n; i++) F.push(edge(i / n));
        const cr = Math.min(H * 0.45, 0.35 * k); // rounded bottom corners
        const bulge = 0.12 * k * G.ve; // the ends bow out a little
        let fd = `M${pp([x - W / 2, y - cr])} Q${pp([x - W / 2 - bulge, (y + F[0][1]) / 2])} ${pp([x - W / 2, F[0][1] + rc])} Q${pp([x - W / 2, F[0][1]])} ${pp(F[0])}`; for (let i = 1; i <= n; i++) fd += ` L${pp(F[i])}`;
        fd += ` Q${pp([x + W / 2, F[n][1]])} ${pp([x + W / 2, F[n][1] + rc])} Q${pp([x + W / 2 + bulge, (y + F[n][1]) / 2])} ${pp([x + W / 2, y - cr])} Q${pp([x + W / 2, y])} ${pp([x + W / 2 - cr, y])} L${pp([x - W / 2 + cr, y])} Q${pp([x - W / 2, y])} ${pp([x - W / 2, y - cr])} Z`;
        E.front.setAttribute("d", fd);
        E.low.setAttribute("d", `M${pp([x - W / 2 + cr * 0.6, y - H * 0.22])} L${pp([x + W / 2 - cr * 0.6, y - H * 0.22])} L${pp([x + W / 2 - cr, y])} L${pp([x - W / 2 + cr, y])} Z`); E.low.setAttribute("opacity", r2(0.35 * G.ve));
        // the top face: the front edge + the back edge (dTop up, skewed), dents shallower toward the back
        const nar = 0.03; // the far edge a touch narrower (perspective), its own soft waves, rounded ends
        for (let i = n; i >= 0; i--) { const u = i / n, p = F[i]; T.push([x + (p[0] - x) * (1 - nar) + skew, p[1] - dTop + dentAt(dents, (u - 0.5) * W) * -0.5 + Math.sin(u * 11 + 1.3) * 1.2 * G.ve]); }
        const Lc = [x - W / 2 + rc * 0.15, (F[0][1] + T[n][1]) / 2 + rc * 0.2], Rc = [x + W / 2 - rc * 0.15, (F[n][1] + T[0][1]) / 2 + rc * 0.2];
        E.top.setAttribute("d", `M${pp(F[0])} ` + F.slice(1).map((p) => "L" + pp(p)).join(" ") + ` Q${pp(Rc)} ${pp(T[0])} ` + T.slice(1).map((p) => "L" + pp(p)).join(" ") + ` Q${pp(Lc)} ${pp(F[0])} Z`);
        // panel seams down the front, the highlight along the top edge
        let sd = ""; for (let j = 1; j < 6; j++) { const u = j / 6, p = F[Math.round(u * n)]; sd += `M${pp([p[0], p[1] + 4])} L${pp([p[0], y - 4])} `; }
        if (H > 0.4 * k) sd += `M${pp([x - W / 2 + 6, y - H * 0.45])} L${pp([x + W / 2 - 6, y - H * 0.45])} `;
        E.seams.setAttribute("d", sd); E.seams.setAttribute("opacity", r2(0.3 + 0.7 * G.ve));
        let hd = ""; for (let i = 1; i < n; i++) hd += (i === 1 ? "M" : " L") + pp([F[i][0], F[i][1] + 5]);
        E.hi.setAttribute("d", hd); E.hi.setAttribute("opacity", r2(0.65 * G.ve));
        // wrinkles while it is soft
        if (flat > 0.08) { let wd = ""; for (let j = 0; j < 9; j++) { const u = 0.08 + j * 0.105, p = F[Math.round(u * n)]; wd += `M${pp([p[0] - 6, p[1] + 3])} Q${pp([p[0] + 8, (p[1] + y) / 2])} ${pp([p[0] - 4, y - 3])} `; } E.wr.setAttribute("d", wd); E.wr.setAttribute("opacity", r2(0.8 * flat)); }
        else E.wr.setAttribute("opacity", 0);
        E.sh.setAttribute("cx", r1(x + skew * 0.5)); E.sh.setAttribute("cy", r1(y - dTop * 0.35)); E.sh.setAttribute("rx", r1(W * 0.56)); E.sh.setAttribute("ry", r1(dTop * 0.6 + 6));
        if (E.bl) {
          const B = o.blower, bs = B.s || sOf(S, o, B.x, B.y), bk = PXM(bs), bw = 0.7 * bk, bh = 0.6 * bk, vib = run ? Math.sin(t * 90) * 0.9 : 0, bx = B.x + vib, by = B.y;
          E.box.setAttribute("d", `M${pp([bx - bw / 2, by])} L${pp([bx - bw / 2, by - bh])} L${pp([bx + bw / 2, by - bh])} L${pp([bx + bw / 2, by])} Z`);
          const fc = [bx, by - bh * 0.5], fr = bh * 0.36; E.fan.setAttribute("cx", r1(fc[0])); E.fan.setAttribute("cy", r1(fc[1])); E.fan.setAttribute("r", r1(fr));
          const ang = run ? t * 40 : 0.4; let bd = ""; for (let i = 0; i < 4; i++) { const a = ang + (i * Math.PI) / 2; bd += `M${pp(fc)} L${pp([fc[0] + Math.cos(a) * fr * 0.9, fc[1] + Math.sin(a) * fr * 0.9])} `; }
          E.blades.setAttribute("d", bd); E.blades.setAttribute("stroke-width", r1(Math.max(1.5, fr * 0.22))); E.blades.setAttribute("opacity", run ? 0.25 : 1);
          E.blur.setAttribute("cx", r1(fc[0])); E.blur.setAttribute("cy", r1(fc[1])); E.blur.setAttribute("r", r1(fr * 0.86)); E.blur.setAttribute("opacity", run ? 0.45 : 0);
          // hose: from the box side to the bag's nearest end, fat when it blows
          const side = B.x < x ? -1 : 1, he = [x + side * W * 0.5, y - Math.max(H * 0.4, 0.2 * k)], hs = [bx + side * bw * 0.5, by - bh * 0.4], hm = [(hs[0] + he[0]) / 2, Math.max(hs[1], he[1]) + 0.2 * k];
          const hw = 0.28 * bk * (run ? 1 + 0.05 * Math.sin(t * 22) : 0.55);
          E.hose.setAttribute("d", `M${pp(hs)} Q${pp(hm)} ${pp(he)}`); E.hose.setAttribute("stroke-width", r1(hw + 3)); E.hose2.setAttribute("d", `M${pp(hs)} Q${pp(hm)} ${pp(he)}`); E.hose2.setAttribute("stroke-width", r1(hw));
          E.rings.forEach((R, i) => { const ph = (t * 1.6 + i / 3) % 1; if (!run) { R.setAttribute("opacity", 0); return; } R.setAttribute("d", ringPath(fc[0], fc[1], fr * (1.3 + ph * 1.6), -2.4, -0.7)); R.setAttribute("opacity", r2(0.7 * (1 - ph))); });
        }
        o._z = o.z ?? y;
      },
      // riders: on top (lying / standing / sitting / crouched on the edge) or climbing the front face
      seat(o, seat, t, S) {
        const G = bagGeo(o, t, S), q = parseSeat(seat), dents = bagDents(o, t, S, G), xx = q.u * G.W * 0.46, k = G.k;
        const dTop = (o.d ?? 6) * (o.persp ?? 0.06) * k * (0.25 + 0.75 * G.ve), skew = (o.skew ?? 0) * (o.d ?? 6);
        const topY = o.y - G.H + dentAt(dents, xx), sw = Math.sin(t * 2.3 + q.u * 3);
        const base = { x: o.x + xx + skew * q.v, y: topY - dTop * q.v + (q.kind === "top" ? 0.12 * k : 0.05 * k), s: G.s, z: (o.z ?? o.y) + 1 + q.v * -0.2, face: 1 };
        if (q.kind === "top") return { ...base, y: base.y - 0.15 * k, pose: "lie_back", sink: 0.02 };
        if (q.kind === "sit") return { ...base, pose: "sit_floor", sink: 0.05 };
        if (q.kind === "edge") return { ...base, y: topY + 0.06 * k, pose: "crouch", rot: 3 * sw, sink: 0.03 };
        if (q.kind === "climb") {
          const A = bagRiders(o, S).find((B) => B.seat === seat), w = A && (A.rideOn || []).find(([a, b]) => t >= a - 0.001 && t < b), u = w ? smooth(clamp((t - w[0]) / Math.max(0.3, (w[1] - w[0]) * 0.75), 0, 1)) : 1;
          return { ...base, y: lerp(o.y, topY + 0.04 * k, u), z: (o.z ?? o.y) + 1.5, pose: u < 0.98 ? "z_climb_side" : "z_stand", rot: (6 * Math.sin(t * 5.1) + 3 * sw) * (1 - 0.5 * u), sink: 0 };
        }
        return { ...base, pose: "stand", rot: 4 * sw + 2 * Math.sin(t * 6.7), sink: 0.03 }; // stand: wobbly on the soft top
      },
      point(E, o, name, t) { const S = o._stage, G = bagGeo(o, t, S), u = typeof name === "string" && /^u:/.test(name) ? clamp(+name.slice(2), -1, 1) : 0; return [o.x + u * G.W * 0.46, o.y - G.H]; },
    };

    // ================================================================ (2) breaker — a big breaker / disconnect handle thrown by a hand
    // { type: "breaker", id, x, y (the handle's pivot), s?, len? (units, 30: the handle from the pivot to the grip), face? (1: sticks out to
    //   the right of the pivot), up? (deg, −62: the handle when ON, 0 = straight out sideways, − = up), down? (deg, 62: OFF), state?: 0 | 1 |
    //   [[t, 0|1]] (each change SNAPS over 0.14 s with a small overshoot; [[t, 0.5]] = held half way), box?: "post" | "board" | "panel" |
    //   false (the housing drawn round it: a grey steel box on a wooden post (Gulch Town), a tall grey switchboard cabinet, a small panel;
    //   false / omitted = the plate paints it), boxW?, boxH? (units), color? ("#9aa3aa" box), handle? ("#c8322a"), grip? ("#1c1d1f"), cover?:
    //   [[x, y], …] (a stage polygon filled with `coverColor` over a PAINTED handle that must not show), coverColor?, lamp?: [x, y] | true (a
    //   pilot lamp, green while on, red off), hum?: true (sound arcs while on), spark?: true (a white-blue spark at every throw), lever?:
    //   "<name>" (plates_meta[plate].levers[name] = { pivot: [x, y], len (px), up, down, face } — measured like a door), z?, layer? }
    // `grip: { obj: "<breaker id>", hand? }` on the actor's step puts the hand on the grip (it rides the handle as it is thrown); the
    // handle snaps on the breaker's own `state` keys (NOT `on`: every object's visibility windows) — time the actor's push (pose raise_hand / push) to them.
    const BRK = { len: 30 };
    function brkMeta(o, S) { if (!o.lever || !S) return o; const m = data().plates && data().plates[S.plate], L = m && m.levers && m.levers[o.lever]; return L ? { ...L, ...o, x: o.x ?? L.pivot[0], y: o.y ?? L.pivot[1], lenPx: L.len } : o; }
    function brkVal(o, t) {
      const K = o.state; if (K == null) return 0; if (typeof K === "number" || typeof K === "boolean") return +K;
      let v = K[0][1], from = v, t0 = -1e9;
      for (let i = 0; i < K.length; i++) if (t >= K[i][0]) { from = i ? K[i - 1][1] : K[i][1]; v = K[i][1]; t0 = K[i][0]; }
      const u = (t - t0) / 0.14; if (u >= 0 && u < 1 && from !== v) { const e = 1 - Math.pow(1 - u, 3), os = Math.sin(u * Math.PI) * 0.08; return from + (v - from) * (e + os); }
      if (u >= 1 && u < 2.2 && from !== v) return v + (v - from) * 0.05 * Math.exp(-(u - 1) * 4) * Math.sin((u - 1) * 14);
      return v;
    }
    function brkGeo(o, t, S) {
      const m = brkMeta(o, S), s = sOf(S, m, m.x, m.y), f = m.face ?? 1, L = m.lenPx ?? (m.len ?? BRK.len) * s, v = brkVal(m, t), a = lerp(m.down ?? 62, m.up ?? -62, v) * D2R;
      const tip = [m.x + f * Math.cos(a) * L, m.y + Math.sin(a) * L];
      return { m, s, f, L, v, a, tip, grip: [m.x + f * Math.cos(a) * L * 0.92, m.y + Math.sin(a) * L * 0.92] };
    }
    OBJ.breaker = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) };
        if (o.cover) E.cov = el("path", { d: polyD(o.cover), fill: o.coverColor || "#7d878e" }, E.G);
        E.box = el("g", {}, E.G);
        E.lamp = el("circle", { stroke: INK, "stroke-width": 1.4 }, E.G); E.lampG = el("circle", { opacity: 0 }, E.G);
        E.rod = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, E.G); E.rod2 = el("path", { fill: "none", stroke: o.handle || "#c8322a", "stroke-linecap": "round" }, E.G);
        E.hub = el("circle", { fill: "#4b5258", stroke: INK, "stroke-width": 1.6 }, E.G);
        E.knob = el("path", { fill: o.grip || "#1c1d1f", stroke: INK, "stroke-width": 1.4, "stroke-linejoin": "round" }, E.G);
        E.sp = el("path", { fill: "#eaf6ff", stroke: "#7fc8ff", "stroke-width": 1.2, opacity: 0 }, E.G);
        E.rings = [0, 1].map(() => el("path", { fill: "none", stroke: "#e9f3ff", "stroke-width": 2, opacity: 0 }, E.G));
        E.made = false; o._z = o.z ?? o.y;
        return E;
      },
      draw(E, o, t, on, S0) {
        const S = S0 || o._stage; if (o.layer === "actors") adopt(E, o); E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const Q = brkGeo(o, t, S), m = Q.m, s = Q.s, f = Q.f;
        if (!E.made) { // the housing (once: it does not move)
          E.made = true; const B = E.box, col = m.color || "#9aa3aa", dk = shadeHex(col, 0.7), x = m.x, y = m.y;
          if (m.box === "post") { const bw = (m.boxW ?? 22) * s, bh = (m.boxH ?? 30) * s, bx = x - f * bw * 0.55;
            el("path", { d: `M${pp([bx - 3.2 * s, y - bh * 0.3])} L${pp([bx + 3.2 * s, y - bh * 0.3])} L${pp([bx + 3.8 * s, y + 70 * s])} L${pp([bx - 3.8 * s, y + 70 * s])} Z`, fill: "#7a5434", stroke: INK, "stroke-width": 2 }, B);
            el("path", { d: `M${pp([bx - bw / 2, y - bh * 0.62])} L${pp([bx + bw / 2, y - bh * 0.62])} L${pp([bx + bw / 2, y + bh * 0.38])} L${pp([bx - bw / 2, y + bh * 0.38])} Z`, fill: col, stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, B);
            el("path", { d: `M${pp([bx - bw / 2 + 2 * s, y - bh * 0.5])} L${pp([bx + bw / 2 - 2 * s, y - bh * 0.5])} M${pp([bx - bw * 0.3, y + bh * 0.2])} L${pp([bx + bw * 0.1, y + bh * 0.2])}`, stroke: dk, "stroke-width": 1.6 }, B);
            el("path", { d: `M${pp([bx - bw / 2 - 1.5 * s, y - bh * 0.7])} L${pp([bx + bw / 2 + 1.5 * s, y - bh * 0.7])} L${pp([bx + bw / 2, y - bh * 0.62])} L${pp([bx - bw / 2, y - bh * 0.62])} Z`, fill: dk, stroke: INK, "stroke-width": 1.6 }, B); }
          else if (m.box === "board") { const bw = (m.boxW ?? 46) * s, bh = (m.boxH ?? 120) * s, bx = x - f * bw * 0.25, top = y - bh * 0.45;
            el("path", { d: `M${pp([bx - bw / 2, top])} L${pp([bx + bw / 2, top])} L${pp([bx + bw / 2, top + bh])} L${pp([bx - bw / 2, top + bh])} Z`, fill: col, stroke: INK, "stroke-width": 2.4 }, B);
            let dd = ""; for (let i = 1; i < 4; i++) dd += `M${pp([bx - bw / 2 + 3 * s, top + (bh * i) / 4])} L${pp([bx + bw / 2 - 3 * s, top + (bh * i) / 4])} `;
            el("path", { d: dd + `M${pp([bx, top + 3 * s])} L${pp([bx, top + bh - 3 * s])}`, stroke: dk, "stroke-width": 1.5 }, B);
            for (const [u, v] of [[-0.3, 0.12], [0.3, 0.12], [-0.3, 0.86], [0.3, 0.86]]) el("circle", { cx: r1(bx + u * bw), cy: r1(top + v * bh), r: r1(2.4 * s), fill: "#30353a", stroke: INK, "stroke-width": 0.8 }, B); }
          else if (m.box === "panel") { const bw = (m.boxW ?? 16) * s, bh = (m.boxH ?? 22) * s, bx = x - f * bw * 0.4;
            el("path", { d: `M${pp([bx - bw / 2, y - bh / 2])} L${pp([bx + bw / 2, y - bh / 2])} L${pp([bx + bw / 2, y + bh / 2])} L${pp([bx - bw / 2, y + bh / 2])} Z`, fill: col, stroke: INK, "stroke-width": 2 }, B); }
        }
        const sw = Math.max(1.5, 3.2 * s);
        E.rod.setAttribute("d", `M${pp([m.x, m.y])} L${pp(Q.tip)}`); E.rod.setAttribute("stroke-width", r1(sw + 2.4));
        E.rod2.setAttribute("d", `M${pp([m.x, m.y])} L${pp(Q.tip)}`); E.rod2.setAttribute("stroke-width", r1(sw));
        E.hub.setAttribute("cx", r1(m.x)); E.hub.setAttribute("cy", r1(m.y)); E.hub.setAttribute("r", r1(3.2 * s));
        const ux = f * Math.cos(Q.a), uy = Math.sin(Q.a), nx = -uy, ny = ux, gl = 7 * s, gw = 2.6 * s, g0 = [Q.tip[0] - ux * gl, Q.tip[1] - uy * gl];
        E.knob.setAttribute("d", `M${pp([g0[0] + nx * gw, g0[1] + ny * gw])} L${pp([Q.tip[0] + nx * gw, Q.tip[1] + ny * gw])} Q${pp([Q.tip[0] + ux * gw * 1.6, Q.tip[1] + uy * gw * 1.6])} ${pp([Q.tip[0] - nx * gw, Q.tip[1] - ny * gw])} L${pp([g0[0] - nx * gw, g0[1] - ny * gw])} Z`);
        const lit = Q.v > 0.5;
        if (m.lamp) { const lp = Array.isArray(m.lamp) ? m.lamp : [m.x - f * 10 * s, m.y - 10 * s], c = lit ? "#5dff7a" : "#ff4a3a";
          E.lamp.setAttribute("cx", r1(lp[0])); E.lamp.setAttribute("cy", r1(lp[1])); E.lamp.setAttribute("r", r1(2.4 * s)); E.lamp.setAttribute("fill", c);
          E.lampG.setAttribute("cx", r1(lp[0])); E.lampG.setAttribute("cy", r1(lp[1])); E.lampG.setAttribute("r", r1(7 * s)); E.lampG.setAttribute("fill", c); E.lampG.setAttribute("opacity", 0.35); }
        else { E.lamp.setAttribute("r", 0); E.lampG.setAttribute("opacity", 0); }
        // a spark at each throw (the moment the handle passes half way)
        let su = -1; if (m.spark && Array.isArray(m.state)) for (let i = 1; i < m.state.length; i++) if (m.state[i][1] !== m.state[i - 1][1]) { const a = t - m.state[i][0] - 0.07; if (a >= 0 && a < 0.22) su = a / 0.22; }
        if (su >= 0) { const c = [m.x + f * 4 * s, m.y], r = (4 + 10 * su) * s; let d = ""; for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, r0 = r * 0.4, rr = r * (i % 2 ? 1 : 0.7); d += `M${pp([c[0] + Math.cos(a) * r0, c[1] + Math.sin(a) * r0])} L${pp([c[0] + Math.cos(a + 0.12) * rr, c[1] + Math.sin(a + 0.12) * rr])} L${pp([c[0] + Math.cos(a - 0.12) * rr, c[1] + Math.sin(a - 0.12) * rr])} Z `; }
          E.sp.setAttribute("d", d); E.sp.setAttribute("opacity", r2(1 - su)); } else E.sp.setAttribute("opacity", 0);
        E.rings.forEach((R, i) => { const ph = (t * 1.2 + i * 0.5) % 1; if (!(m.hum && lit)) { R.setAttribute("opacity", 0); return; } R.setAttribute("d", ringPath(m.x - f * 6 * s, m.y - 8 * s, (10 + 18 * ph) * s, f > 0 ? -2.6 : -0.6, f > 0 ? -1.6 : 0.4)); R.setAttribute("opacity", r2(0.6 * (1 - ph))); });
      },
      gripPt: (o, t, S) => brkGeo(o, t, S || o._stage).grip,
      point: (E, o, name, t) => { const Q = brkGeo(o, t, o._stage); return name === "pivot" ? [Q.m.x, Q.m.y] : Q.grip; },
    };

    // ================================================================ (3) fuel_gauge `chalk` — the chalk line drawn beside the needle each day
    // fuel_gauge { …, chalk?: [v | [v, t_drawn], …] (a chalk stroke on the glass beside the needle at each level 0..1 — older days stay;
    //   with a time it is drawn stroke by stroke over 0.5 s at t), chalkColor? ("#f2efe2") }
    if (OBJ.fuel_gauge) {
      const fg0 = OBJ.fuel_gauge;
      OBJ.fuel_gauge = { ...fg0,
        make: (g, o, id) => { const E = fg0.make(g, o, id); if (o.chalk && E && E.G) { E.ch = (o.chalk || []).map((c) => { const v = Array.isArray(c) ? c[0] : c, a = E.ang(clamp(v, 0, 1)), off = 0.09, p0 = [Math.cos(a + off) * 30, Math.sin(a + off) * 30], p1 = [Math.cos(a + off * 0.6) * 84, Math.sin(a + off * 0.6) * 84];
          const P = el("path", { d: `M${p0[0].toFixed(1)},${p0[1].toFixed(1)} L${p1[0].toFixed(1)},${p1[1].toFixed(1)}`, stroke: o.chalkColor || "#f2efe2", "stroke-width": 4.2, "stroke-linecap": "round", "stroke-dasharray": "9 2.5 6 2", fill: "none", opacity: 0.85, pathLength: 100 }, E.G);
          return { P, at: Array.isArray(c) ? c[1] : null }; }); } return E; },
        draw: (E, o, t, on, S) => { fg0.draw(E, o, t, on, S); if (!E.ch) return; E.ch.forEach((C, i) => { if (C.at == null) { C.P.setAttribute("opacity", i === E.ch.length - 1 ? 0.95 : 0.62); return; } const u = clamp((t - C.at) / 0.5, 0, 1); C.P.setAttribute("opacity", u > 0 ? 0.95 : 0); C.P.setAttribute("stroke-dasharray", u >= 1 ? "9 2.5 6 2" : `${r1(100 * u)} 200`); }); },
      };
    }

    // ================================================================ (5) wall_speaker — a speaker set in the rock wall, pulsing on each word
    // { type: "wall_speaker", x, y (centre of the grille), s?, size? (1 ≈ 0.6 m), face? (0 = square on; ±1 = turned 30° to that side),
    //   beats?: [t…] (one pulse per word) | loop?: { at? (0), period? (s, 3.0), words? (3: "Three. Two. One."), gap? (s between words, 0.8),
    //   until? }, rings?: true (sound arcs out of it on each word), color? ("#3c4146"), rock?: true (a rough rock surround), glow?: true
    //   (a faint warm status lamp) } — the cone kicks forward on each beat, the grille shakes, rings race out. Back layer (on the wall).
    function spkBeats(o) { if (o.beats) return o.beats; const L = o.loop; if (!L) return []; const out = [], per = L.period ?? 3, n = L.words ?? 3, gp = L.gap ?? 0.8, t0 = L.at ?? 0, t1 = L.until ?? o.until ?? 60; for (let a = t0; a < t1; a += per) for (let i = 0; i < n; i++) if (a + i * gp < t1) out.push(a + i * gp); return out; }
    OBJ.wall_speaker = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), I: null }, col = o.color || "#3c4146";
        E.I = el("g", {}, E.G);
        if (o.rock !== false) el("path", { d: "M-34,-30 L-12,-37 L14,-34 L36,-26 L38,4 L33,30 L8,36 L-20,34 L-37,22 L-39,-6 Z", fill: "#8d8578", stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round" }, E.I);
        el("path", { d: "M-24,-22 L24,-22 L24,22 L-24,22 Z", fill: col, stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.I);
        E.cone = el("circle", { cx: 0, cy: 0, r: 15, fill: "#25282c", stroke: INK, "stroke-width": 1.8 }, E.I);
        E.dust = el("circle", { cx: 0, cy: 0, r: 5, fill: "#55595e", stroke: INK, "stroke-width": 1 }, E.I);
        let gd = ""; for (let y = -18; y <= 18; y += 4.5) gd += `M-20,${y} L20,${y} `; el("path", { d: gd, stroke: "#55595e", "stroke-width": 1, opacity: 0.8 }, E.I);
        if (o.glow !== false) E.lmp = el("circle", { cx: 19, cy: -18, r: 1.8, fill: "#ffb347" }, E.I);
        E.rings = [0, 1, 2].map(() => el("path", { fill: "none", stroke: "#f6f1e2", "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, E.G));
        E.beats = spkBeats(o);
        return E;
      },
      draw(E, o, t, on, S0) {
        const S = S0 || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const s = sOf(S, o, o.x, o.y) * (o.size ?? 1) * 0.85, sk = o.face ? 0.82 : 1;
        let kick = 0, last = -1e9; for (const b of E.beats) if (t >= b) last = b; const a = t - last;
        if (a >= 0 && a < 0.5) kick = Math.exp(-a * 9) * Math.cos(a * 40);
        E.I.setAttribute("transform", `translate(${r1(o.x + Math.sin(t * 77) * kick * 0.8 * s)},${r1(o.y)}) scale(${r3(s * sk)},${r3(s)})` + (o.face ? ` skewY(${o.face * 8})` : ""));
        E.cone.setAttribute("r", r2(15 + kick * 2.2)); E.dust.setAttribute("r", r2(5 + kick * 1.4));
        E.rings.forEach((R, i) => { if (o.rings === false || a < 0 || a > 0.9) { R.setAttribute("opacity", 0); return; } const u = (a - i * 0.12) / 0.75; if (u < 0 || u > 1) { R.setAttribute("opacity", 0); return; } const r = (26 + 70 * u) * s, dir = o.face || 0, c0 = -Math.PI / 2 + dir * 0.5;
          R.setAttribute("d", ringPath(o.x, o.y, r, c0 - 0.9, c0 + 0.9) + " " + ringPath(o.x, o.y, r, c0 + Math.PI - 0.9, c0 + Math.PI + 0.9)); R.setAttribute("stroke-width", r1(Math.max(1.4, 3 * s * (1 - u * 0.6)))); R.setAttribute("opacity", r2(0.85 * (1 - u))); });
      },
    };

    // ================================================================ (6) hatch_fx — a ceiling / floor hatch: light through the crack, pounding, dust, a slide bolt
    // { type: "hatch_fx", quad: [tl, tr, br, bl] (the hatch opening as painted), edge? ("bottom": the edge that lifts — the light line
    //   shows there; "top" | "left" | "right"), crack?: [[t, 0..1]] (0 shut, 1 ≈ a hand's width: a bright line along `edge` + rays
    //   falling down from it), color? ("#fff1c4" daylight; "#a9c8ff" moonlight), rays?: true, ray? (px, 420: how far the light falls),
    //   thumps?: [t…] | [[t, px]] (pounding from the other side: the frame jolts, dust sifts down from its edges), dust?: true,
    //   bolt?: { at: [x, y] (the bolt's keeper), len? (px, 60), dir? (±1: the way it slides home), slide: [[t, 0..1]] (1 = shot home),
    //   rattle?: true (it jiggles on every thump) } } — pair the lid's own motion with `hinge { door }` (a measured leaf, `stage.doors`
    //   for a demo) and the pounding's swell with plate_patch `thumps`.
    OBJ.hatch_fx = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, c = o.color || "#fff1c4", u = sid(id, "hx");
        const defs = el("defs", {}, E.G), lg = el("linearGradient", { id: u + "r", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
        el("stop", { offset: 0, "stop-color": c, "stop-opacity": 0.55 }, lg); el("stop", { offset: 1, "stop-color": c, "stop-opacity": 0 }, lg);
        E.ray = el("path", { fill: `url(#${u}r)`, opacity: 0 }, E.G);
        E.line = el("path", { fill: "none", stroke: c, "stroke-linecap": "round", opacity: 0 }, E.G);
        E.glow = el("path", { fill: "none", stroke: c, "stroke-linecap": "round", opacity: 0, "stroke-width": 14 }, E.G);
        const r = rng(hash(u)); E.dust = Array.from({ length: 26 }, () => ({ c: el("circle", { fill: "#cfc6b4", opacity: 0 }, E.G), u: r(), v: r(), w: r() }));
        if (o.bolt) { E.bk = el("path", { fill: "#5a6168", stroke: INK, "stroke-width": 1.6 }, E.G); E.bb = el("path", { fill: "#a8b0b6", stroke: INK, "stroke-width": 1.6 }, E.G); E.bn = el("circle", { fill: "#2c3034", stroke: INK, "stroke-width": 1 }, E.G); }
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const [tl, tr, br, bl] = o.quad, ed = o.edge || "bottom", A = ed === "top" ? tl : ed === "left" ? bl : ed === "right" ? tr : bl, B = ed === "top" ? tr : ed === "left" ? tl : ed === "right" ? br : br;
        const v = clamp(kv(o.crack, t, 0), 0, 1), L = Math.hypot(B[0] - A[0], B[1] - A[1]);
        E.line.setAttribute("d", `M${pp(A)} L${pp(B)}`); E.line.setAttribute("stroke-width", r1(1.5 + 6 * v)); E.line.setAttribute("opacity", v > 0.01 ? r2(Math.min(1, 0.4 + v)) : 0);
        E.glow.setAttribute("d", `M${pp(A)} L${pp(B)}`); E.glow.setAttribute("opacity", v > 0.01 ? r2(0.25 * v) : 0);
        if (o.rays !== false && v > 0.01) { const R = (o.ray ?? 420) * (0.6 + 0.4 * v), sp = L * 0.25 * v; E.ray.setAttribute("d", `M${pp(A)} L${pp(B)} L${pp([B[0] + sp, B[1] + R])} L${pp([A[0] - sp, A[1] + R])} Z`); E.ray.setAttribute("opacity", r2(0.35 + 0.5 * v)); } else E.ray.setAttribute("opacity", 0);
        // pounding: dust sifts from the edges for 1.4 s after every thump
        const TH = (o.thumps || []).map((q) => (Array.isArray(q) ? q[0] : q)); let lastT = -1e9; for (const q of TH) if (t >= q) lastT = q;
        const P = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)], edges = [[tl, tr], [tr, br], [br, bl], [bl, tl]];
        E.dust.forEach((D, i) => { const a = t - lastT - D.w * 0.25; if (o.dust === false || a < 0 || a > 1.4) { D.c.setAttribute("opacity", 0); return; } const [p, q] = edges[i % 4], s0 = P(p, q, D.u), fall = 120 * a * a + 30 * a; D.c.setAttribute("cx", r1(s0[0] + (D.v - 0.5) * 14 * a)); D.c.setAttribute("cy", r1(s0[1] + fall)); D.c.setAttribute("r", r1(1.2 + 2.4 * D.v)); D.c.setAttribute("opacity", r2(0.75 * (1 - a / 1.4))); });
        if (E.bk) {
          const Bo = o.bolt, p = Bo.at, len = Bo.len ?? 60, dir = Bo.dir ?? 1, sl = clamp(kv(Bo.slide, t, 1), 0, 1); let jig = 0; if (Bo.rattle !== false) for (const q of TH) { const a = t - q; if (a >= 0 && a < 0.4) jig += Math.exp(-a * 9) * Math.sin(a * 70) * 2.2; }
          const h = len * 0.16, x0 = p[0] - dir * len * 0.9 + dir * sl * len * 0.55 + jig;
          E.bk.setAttribute("d", `M${pp([p[0] - h * 0.8, p[1] - h])} L${pp([p[0] + h * 0.8, p[1] - h])} L${pp([p[0] + h * 0.8, p[1] + h])} L${pp([p[0] - h * 0.8, p[1] + h])} Z`);
          E.bb.setAttribute("d", `M${pp([x0, p[1] - h * 0.45])} L${pp([x0 + dir * len * 0.7, p[1] - h * 0.45])} L${pp([x0 + dir * len * 0.7, p[1] + h * 0.45])} L${pp([x0, p[1] + h * 0.45])} Z`);
          E.bn.setAttribute("cx", r1(x0 + dir * len * 0.18)); E.bn.setAttribute("cy", r1(p[1] + h * 1.1)); E.bn.setAttribute("r", r1(h * 0.5));
        }
      },
    };

    // ================================================================ (7) tremor — "the stair shakes like a struck bell" (a big world event)
    // { type: "tremor", at? | pass?: { train: "<coaster id>", m: metres } (at = when the train's nose passes that mark), dur? (1.8), amp?
    //   (px, 4: the first ring, dying away), hz? (14), actors?: ["<key>", …] (they shake with it — pair with `fall_off` / `grip` steps),
    //   region?: [[x, y], …] (that part of the PLATE shakes too: the stair — a plate cut), cam?: px (adds an `fx.shake` at the same time:
    //   allowed here, a big world event — never on blows) }
    function tremAt(o, S) { if (o.at != null && !o.pass) return o.at; const P = o.pass; if (!P || !S) return o.at ?? 0; const ob = S.objs.find((q) => q.o.type === "coaster_train" && q.o.id === P.train); if (!ob) return o.at ?? 0; const T = ctPrep(ob.o, S), tt = ctPassT(ob.o, T, P.m); return tt == null ? 1e9 : tt; }
    function tremK(o, t, t0) { const a = t - t0, d = o.dur ?? 1.8; if (a < 0 || a > d) return 0; return (o.amp ?? 4) * Math.exp(-a * (2.6 / d) * 1.6) * Math.sin(a * 2 * Math.PI * (o.hz ?? 14)) * (a < 0.03 ? a / 0.03 : 1); }
    OBJ.tremor = {
      make(g, o, id) { const E = { G: el("g", {}, g) }; const S = o._stage; if (o.region && S) { E.cut = OBJ.plate_patch.make(el("g", {}, E.G), { type: "plate_patch", region: o.region, from: [0, 0], _stage: S }); } return E; },
      draw(E, o, t, on, S0) {
        const S = S0 || o._stage; if (E.t0 == null) { E.t0 = tremAt(o, S); if (o.cam && S && S.shot && E.t0 < 1e8) { const st = S.shot.stage; st.fx = st.fx || {}; st.fx.shake = st.fx.shake || []; if (!st.fx.shake.some((q) => q._t37 && q[0] === E.t0)) { const sh = [E.t0, Math.min(0.9, (o.dur ?? 1.8) * 0.5), o.cam]; hid(sh, "_t37", true); st.fx.shake.push(sh); } } }
        const k = on ? tremK(o, t, E.t0) : 0, k2 = on ? tremK({ ...o, hz: (o.hz ?? 14) * 0.77 }, t + 0.013, E.t0) : 0;
        if (E.cut && E.cut.img) { E.cut.img.setAttribute("opacity", on ? 1 : 0); E.cut.img.setAttribute("transform", `translate(${r2(k)},${r2(k2 * 0.4)}) ${E.cut.base}`); }
        if (!on || !k || !S) return;
        for (const key of o.actors || []) { const A = S.actors && S.actors[key]; if (!A || !A.F || !A.F.g) continue; const tr = A.F.g.getAttribute("transform") || ""; A.F.g.setAttribute("transform", `translate(${r2(k * 0.9)},${r2(k2 * 0.35)}) ${tr}`); }
      },
    };

    // ================================================================ rope `taut` — slack → pulled tight as a wire
    // rope { …, taut?: [[t, 0..1]] (0 = hanging slack, 1 = tight), slack? (px sag when loose; default a quarter of its length) } — the sag
    // runs from `slack` to `sag` (default 2 % of the length: a wire). ride_line along it uses the TIGHT line (pull it tight before).
    if (OBJ.rope) {
      const rp0 = OBJ.rope;
      OBJ.rope = { ...rp0, draw: (E, o, t, on, S) => {
        if (o.taut == null) return rp0.draw(E, o, t, on, S);
        const A = Array.isArray(o.from) ? o.from : null, B = Array.isArray(o.to) ? o.to : null, len = A && B ? Math.hypot(B[0] - A[0], B[1] - A[1]) : 300;
        const v = clamp(kv(o.taut, t, 1), 0, 1), tight = typeof o.sag === "number" ? o.sag : len * 0.02, loose = o.slack ?? len * 0.25;
        let wob = 0; if (Array.isArray(o.taut)) for (let i = 1; i < o.taut.length; i++) { const a = t - o.taut[i][0]; if (o.taut[i][1] > o.taut[i - 1][1] && a >= 0 && a < 0.8) wob += Math.exp(-a * 6) * Math.sin(a * 38) * 5; } // twangs as it is pulled tight
        return rp0.draw(E, { ...o, sag: lerp(loose, tight, smooth(v)) + wob, taut: undefined }, t, on, S);
      } };
    }

    // ================================================================ screen `lineColors` — one colour per text row
    // screen { …, lines, lineColors?: ["#cfeee0", "#ff5a4a", …] } (null = the screen's `color`) — e.g. the cancelled / re-enabled cue in red.
    if (OBJ.screen) { const sc0 = OBJ.screen; OBJ.screen = { ...sc0, make: (g, o, id) => { const E = sc0.make(g, o, id); if (Array.isArray(o.lineColors) && E && E.rows) E.rows.forEach((r, i) => { if (o.lineColors[i]) r.setAttribute("fill", o.lineColors[i]); }); return E; } }; }

    // ================================================================ coins `kind: "berries"` — a bowl of black berries knocked flying
    // coins { …, kind: "berries", color? ("#231b30") } — glossy round black berries (no flat flip, a white glint each) bounce and roll.
    if (OBJ.coins) {
      const cn0 = OBJ.coins;
      OBJ.coins = { ...cn0,
        make: (g, o, id) => { const E = cn0.make(g, o, id); if (o.kind === "berries" && E && E.C) E.C.forEach((c) => { c.e.setAttribute("fill", o.color || "#231b30"); c.e.setAttribute("stroke", "#0b080f"); }); return E; },
        draw: (E, o, t, on, S) => { cn0.draw(E, o, t, on, S); if (o.kind !== "berries" || !E || !E.C) return; E.C.forEach((c) => { const rx = +c.e.getAttribute("rx") || 0; c.e.setAttribute("rx", r2(rx * 0.75)); c.e.setAttribute("ry", r2(rx * 0.75)); }); },
      };
    }

    // ================================================================ (4) coaster_train — the launched coaster (Thunderhead, Day 30) + dark-ride cars (Starfall, Day 27)
    // { type: "coaster_train", id, kind? ("coaster" | "ride_car"), track: [[x, y, s, m?], …] (the RAIL centre line on the screen, in the
    //   direction the train runs forward; s = the figure scale there (a 1.8 m person standing on the rail = s × 100 px); m = metres from
    //   the first point — optional, else worked out from the perspective), focal? (px, 1700: only for a track running into the depth),
    //   cars? (coaster 6, ride_car 5), car? (m, coaster 2.6 / ride_car 1.5), gap? (m, coaster 0.35 coupled / ride_car 2.4 apart), pos?: m
    //   (nose metres along the track, default 0) + moves?: [{ at, dur, to: m, ease? ("launch" = a hard launch then flat out | "out" =
    //   climbing / coasting to a stop | "in" | "inOut" | "none") }] (moving back = rolling backward, rear first), color? (coaster "#c8261e"
    //   red, ride_car "#3b3f8f"), dummies? (coaster true: pale water-dummy shapes in the seats, no faces), launch?: [t…] (the launch: a
    //   blue-white flash streaking along the fins under the train + a dust kick), smear? (true: speed lines + a motion ghost above 8 m/s),
    //   dust? (true: dust kicked off the canyon floor behind it when fast; `dustM: [m0, m1]` limits it to that stretch), width? (m, 3.5: the
    //   canyon / kill corridor), music?: [[t0, t1]] (ride_car: notes + rings from each car's little speaker), lamp?: [[t0, t1]] (ride_car
    //   lamp), jam?: { at, car? (0 = the lead car), spark? true } (ride_car: the power trips — every car stops where it is, that one with a
    //   jolt and a breaker spark, the music dies), fade?: [m0, m1] (the cars fade into the dark between those metres: the dome door), z?,
    //   layer? } — each car is a 3D box on the track (side view, head-on, going away, straight up the tower: all from the track's own
    //   shape) sorted with the figures at its own rail y. The crowd kill: crowd `kill: { train: "<id>" }` (below).
    const CT = { mPerU: 1.8 / 100, F: 1700 };
    const FACES = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [1, 5, 7, 3], [0, 2, 6, 4]]; // rear, front, left, right, top, bottom
    const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const easeCT = (e, u) => (e === "launch" ? (u < 0.3 ? 1.96 * u * u : 0.176 + 1.176 * (u - 0.3)) : e === "none" ? u : (EASE[e] || EASE.inOut)(u));
    function ctPos(o, t) {
      let p = typeof o.pos === "number" ? o.pos : Array.isArray(o.pos) ? keyAt(o.pos, t, 0) : 0;
      for (const M of o.moves || []) { const a = M.at ?? 0, d = M.dur ?? 2; if (t < a) break; const u = clamp((t - a) / d, 0, 1); p = lerp(p, M.to, easeCT(M.ease || "inOut", u)); if (u < 1) break; p = M.to; }
      return p;
    }
    // per-car metres (ride cars stop at the jam; coupled coaster cars ride as one)
    function ctCars(o, t) {
      const ride = o.kind === "ride_car", n = o.cars ?? (ride ? 5 : 6), L = o.car ?? (ride ? 1.5 : 2.6), gp = o.gap ?? (ride ? 2.4 : 0.35), J = ride && o.jam ? o.jam : null;
      const N = J && t >= J.at ? ctPos(o, J.at) : ctPos(o, t), out = [];
      for (let k = 0; k < n; k++) out.push({ k, nose: N - k * (L + gp), L });
      return out;
    }
    function ctPrep(o, S) {
      if (o._ct37 && o._ct37.src === o.track) return o._ct37;
      const P = (o.track || []).filter((q) => Array.isArray(q) && q.length >= 2), F = o.focal ?? CT.F, def = S && S.plate ? scaleAt(S.plate, P[0] ? P[0][1] : 900, P[0] ? P[0][0] : 960) : 1;
      const sm = [], sub = 10, at = (i) => P[clamp(i, 0, P.length - 1)];
      for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < sub; j++) {
        const u = j / sub, p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2), cr = (k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u * u * u);
        const s = lerp(p1[2] ?? def, p2[2] ?? def, u), m = p1[3] != null && p2[3] != null ? lerp(p1[3], p2[3], u) : null;
        sm.push({ x: cr(0), y: cr(1), s, m });
      }
      const last = P[P.length - 1] || [960, 900, def]; sm.push({ x: last[0], y: last[1], s: last[2] ?? def, m: last[3] ?? null });
      const hz = o.horizon ?? 540;
      for (const q of sm) { q.W = [(q.x - 960) / q.s, (q.y - hz) / q.s, F / q.s]; }
      let acc = 0; sm.forEach((q, i) => { if (i) acc += Math.hypot(q.W[0] - sm[i - 1].W[0], q.W[1] - sm[i - 1].W[1], q.W[2] - sm[i - 1].W[2]) * CT.mPerU; q.M = q.m != null ? q.m : acc; });
      // lateral (horizontal, across the rails) + up vectors per sample — carried over vertical stretches (a straight climb)
      // the lateral is carried along the track (parallel transport: a flat floor curve turns it, a climb keeps it); where the track turns
      // toward its own lateral (a top hat painted face-on) it falls back to the horizontal across the track there
      let lat = null; const up = [0, -1, 0];
      sm.forEach((q, i) => { const a = sm[Math.max(0, i - 1)].W, b = sm[Math.min(sm.length - 1, i + 1)].W, f = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], fl = Math.hypot(...f) || 1; q.f = f.map((v) => v / fl);
        const l = cross3(up, q.f), ll = Math.hypot(...l);
        if (lat) { const d = lat[0] * q.f[0] + lat[1] * q.f[1] + lat[2] * q.f[2], t2 = [lat[0] - d * q.f[0], lat[1] - d * q.f[1], lat[2] - d * q.f[2]], tl = Math.hypot(...t2);
          if (tl > 0.3) lat = t2.map((v) => v / tl); else if (ll > 0.25) { const n2 = l.map((v) => v / ll), sg = n2[0] * lat[0] + n2[1] * lat[1] + n2[2] * lat[2] < 0 ? -1 : 1; lat = n2.map((v) => v * sg); } }
        else if (ll > 0.25) lat = l.map((v) => v / ll);
        q.l = lat; });
      let firstL = sm.find((q) => q.l); sm.forEach((q) => { if (!q.l) q.l = firstL ? firstL.l : [1, 0, 0]; });
      const c0 = sm.length ? cross3(sm[0].l, sm[0].f) : [0, 1, 0], upSign = c0[1] > 0 ? -1 : 1; // the roof points up at the start; it then turns with the track (a straight climb: roof toward where it came from)
      const T = { src: o.track, sm, F, hz, upSign, len: sm.length ? sm[sm.length - 1].M : 0 };
      hid(o, "_ct37", T); return T;
    }
    function ctAt(T, m) { // world point + screen + frame at track metres m (extrapolated straight past the ends)
      const sm = T.sm; if (!sm.length) return null;
      let i = 0; if (m <= sm[0].M) i = 0; else if (m >= sm[sm.length - 1].M) i = sm.length - 2; else { let lo = 0, hi = sm.length - 1; while (hi - lo > 1) { const md = (lo + hi) >> 1; if (sm[md].M <= m) lo = md; else hi = md; } i = lo; }
      const a = sm[Math.max(0, i)], b = sm[Math.min(sm.length - 1, i + 1)], u = (m - a.M) / ((b.M - a.M) || 1e-6), W = [0, 1, 2].map((k) => lerp(a.W[k], b.W[k], u));
      const f = a.f, l = a.l, upv = cross3(l, f).map((v) => v * T.upSign);
      return { W, f, l, up: upv, s: T.F / W[2] };
    }
    const proj = (T, W) => (W[2] > 1 ? [960 + (T.F * W[0]) / W[2], T.hz + (T.F * W[1]) / W[2]] : null);
    const U = (m) => m / CT.mPerU;
    function ctPassT(o, T, mark) { // the first time the nose passes `mark` metres
      let prev = ctPos(o, 0); for (let t = 0.02; t < 120; t += 0.02) { const p = ctPos(o, t); if ((prev < mark && p >= mark) || (prev > mark && p <= mark)) return t; prev = p; if (t > 2 + Math.max(0, ...(o.moves || []).map((M) => (M.at ?? 0) + (M.dur ?? 2)))) break; } return null;
    }
    const CTCOL = { coaster: "#c8261e", ride_car: "#3b3f8f" };
    function ctBox(T, nose, Lm, Wm, Hm, b0, wedge) { // 8 corners [rear/front][left/right][bottom/top] in world units
      const A = ctAt(T, nose), B = ctAt(T, nose - Lm); if (!A || !B) return null;
      const up = A.up, l = A.l, C = [], hw = U(Wm) / 2;
      for (const [P, fr] of [[B, 0], [A, 1]]) for (const sd of [-1, 1]) for (const tp of [0, 1]) {
        const h = U(b0 + (tp ? Hm : 0)), wd = fr && wedge ? (tp ? -U(wedge * 0.3) : U(wedge)) : 0, F2 = A.f;
        C.push([P.W[0] + l[0] * hw * sd + up[0] * h + F2[0] * wd, P.W[1] + l[1] * hw * sd + up[1] * h + F2[1] * wd, P.W[2] + l[2] * hw * sd + up[2] * h + F2[2] * wd]);
      }
      return { C, A, B };
    }
    OBJ.coaster_train = {
      make(g, o, id) {
        const ride = o.kind === "ride_car", n = o.cars ?? (ride ? 5 : 6), col = o.color || (ride ? CTCOL.ride_car : CTCOL.coaster), E = { G: el("g", {}, g), cars: [], id: sid(id, "ct") };
        if (o.clip) { const cp = el("clipPath", { id: E.id + "cp" }, el("defs", {}, g)), c = o.clip; el("rect", { x: c[0], y: c[1], width: c[2] - c[0], height: c[3] - c[1] }, cp); E.clipUrl = `url(#${E.id}cp)`; }
        if (o.rails) { E.rails = el("g", {}, g); E.rl = [0, 1].map(() => el("path", { fill: "none", stroke: "#4b5258", "stroke-linecap": "round", "stroke-linejoin": "round" }, E.rails)); E.ties = el("path", { fill: "none", stroke: "#2a2d31" }, E.rails); }
        E.fx = el("g", {}, g); if (E.clipUrl) E.fx.setAttribute("clip-path", E.clipUrl); E.launch = el("path", { fill: "none", stroke: "#bfe8ff", "stroke-linecap": "round", opacity: 0 }, E.fx); E.launch2 = el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, E.fx);
        const r = rng(hash(E.id + "d")); E.dust = Array.from({ length: 16 }, () => ({ c: el("ellipse", { fill: "#cbbf9f", opacity: 0 }, E.fx), u: r(), v: r() }));
        for (let k = 0; k < n; k++) {
          const C = { G: el("g", {}, null), k };
          C.ghost = el("path", { fill: col, opacity: 0 }, C.G);
          C.faces = FACES.map((_, i) => el("path", { fill: i === 4 ? shadeHex(col, 0.42) : i === 5 ? "#222" : i === 0 || i === 1 ? shadeHex(col, 0.82) : col, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, C.G));
          C.band = el("path", { fill: shadeHex(col, 0.62), stroke: "none" }, C.G);
          C.line = el("path", { fill: "none", stroke: shadeHex(col, 1.45), "stroke-width": 1.4, opacity: 0.85 }, C.G);
          C.wheels = [0, 1, 2, 3].map(() => el("ellipse", { fill: "#2a2d31", stroke: INK, "stroke-width": 1.2 }, C.G));
          C.bar = el("path", { fill: "none", stroke: "#cfd5da", "stroke-linecap": "round" }, C.G);
          C.dum = (o.dummies ?? !ride) ? [0, 1, 2, 3].map(() => ({ b: el("ellipse", { fill: "#d9d6cc", stroke: INK, "stroke-width": 1.2 }, C.G), h: el("circle", { fill: "#e4e1d6", stroke: INK, "stroke-width": 1.2 }, C.G) })) : [];
          if (ride) { C.spk = el("path", { fill: "#1d1f23", stroke: INK, "stroke-width": 1.2 }, C.G); C.lamp = el("circle", { fill: "#ffe7a3", opacity: 0 }, C.G); C.notes = [0, 1, 2].map(() => el("path", { fill: "#f6f0ff", stroke: INK, "stroke-width": 0.8, opacity: 0 }, C.G)); C.rings = [0, 1].map(() => el("path", { fill: "none", stroke: "#e6dcff", "stroke-width": 2, opacity: 0 }, C.G)); C.sp = el("path", { fill: "#eaf6ff", stroke: "#7fc8ff", "stroke-width": 1, opacity: 0 }, C.G); }
          C.speed = [0, 1, 2, 3].map(() => el("path", { fill: "none", stroke: "#f4f1ea", "stroke-linecap": "round", opacity: 0 }, C.G));
          E.cars.push(C);
        }
        return E;
      },
      draw(E, o, t, on, S0) {
        const S = S0 || o._stage, T = ctPrep(o, S); if (!T.sm.length) return;
        if (!E.mounted && S) { E.mounted = true; E.cars.forEach((C) => { if (E.clipUrl) C.G.setAttribute("clip-path", E.clipUrl); if (o.layer === "back") E.G.appendChild(C.G); else { C.L = layer37(S, o.y ?? 900); C.L.g.appendChild(C.G); } });
          if (E.rails) { const lines = [-0.55, 0.55].map(() => ""); let d0 = "", d1 = "", dt2 = ""; for (let mm = 0; mm <= T.len; mm += 0.6) { const A = ctAt(T, mm), a = proj(T, [A.W[0] - A.l[0] * U(0.55), A.W[1] - A.l[1] * U(0.55), A.W[2] - A.l[2] * U(0.55)]), b = proj(T, [A.W[0] + A.l[0] * U(0.55), A.W[1] + A.l[1] * U(0.55), A.W[2] + A.l[2] * U(0.55)]); if (!a || !b) continue; d0 += (d0 ? " L" : "M") + pp(a); d1 += (d1 ? " L" : "M") + pp(b); if (Math.round(mm / 0.6) % 2 === 0) dt2 += `M${pp(a)} L${pp(b)} `; } void lines;
            const sw = Math.max(1.5, 0.08 * (T.sm[0].s) / CT.mPerU); E.rl[0].setAttribute("d", d0); E.rl[1].setAttribute("d", d1); E.rl.forEach((p) => p.setAttribute("stroke-width", r1(Math.min(6, sw)))); E.ties.setAttribute("d", dt2); E.ties.setAttribute("stroke-width", r1(Math.min(4, sw * 0.7))); } }
        if (E.rails) E.rails.setAttribute("opacity", on ? 1 : 0);
        E.G.setAttribute("opacity", on ? 1 : 0); E.fx.setAttribute("opacity", on ? 1 : 0);
        const ride = o.kind === "ride_car", cars = ctCars(o, t), Wm = ride ? 1.05 : 1.55, Hm = ride ? 0.55 : 0.75, b0 = ride ? 0.2 : 0.42;
        const v = (ctPos(o, t + 0.03) - ctPos(o, t - 0.03)) / 0.06, J = ride && o.jam ? o.jam : null, jamA = J ? t - J.at : -1;
        cars.forEach((cr, ci) => {
          const C = E.cars[ci]; if (!C) return; C.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
          let nose = cr.nose; if (J && jamA >= 0 && jamA < 0.6) { const jk = (J.car ?? 0) === ci ? 1 : 0.4; nose += jk * 0.25 * Math.exp(-jamA * 7) * Math.sin(jamA * 30); }
          const bx = ctBox(T, nose, cr.L, Wm, Hm, b0, !ride && ci === 0 ? 0.9 : ride ? 0.25 : 0); if (!bx) { C.G.setAttribute("opacity", 0); return; }
          const P2 = bx.C.map((W) => proj(T, W)); if (P2.some((q) => !q)) { C.G.setAttribute("opacity", 0); return; }
          let fade = 1; if (o.fade) { const [a, b] = o.fade, mm = nose - cr.L / 2; fade = a < b ? 1 - clamp((mm - a) / (b - a), 0, 1) : clamp((mm - b) / (a - b), 0, 1); }
          C.G.setAttribute("opacity", r3(fade));
          const ctr = [0, 1, 2].map((k) => bx.C.reduce((a, c) => a + c[k], 0) / 8);
          FACES.forEach((Fi, i) => { const Q = Fi.map((j) => bx.C[j]), fc = [0, 1, 2].map((k) => (Q[0][k] + Q[1][k] + Q[2][k] + Q[3][k]) / 4); let nrm = cross3([Q[1][0] - Q[0][0], Q[1][1] - Q[0][1], Q[1][2] - Q[0][2]], [Q[3][0] - Q[0][0], Q[3][1] - Q[0][1], Q[3][2] - Q[0][2]]); if (nrm[0] * (fc[0] - ctr[0]) + nrm[1] * (fc[1] - ctr[1]) + nrm[2] * (fc[2] - ctr[2]) < 0) nrm = nrm.map((q) => -q);
            const vis = nrm[0] * fc[0] + nrm[1] * fc[1] + nrm[2] * fc[2] < 0; C.faces[i].setAttribute("d", vis ? polyD(Fi.map((j) => P2[j])) : "M0,0"); C.faces[i].setAttribute("opacity", vis ? 1 : 0); C.faces[i]._vis = vis; });
          // the darker lower band + a highlight line on whichever long side faces us
          const sideI = C.faces[3]._vis ? 3 : C.faces[2]._vis ? 2 : -1;
          if (sideI >= 0) { const sd = sideI === 3 ? 1 : 0, B0 = P2[sd * 2], B1 = P2[4 + sd * 2], T0 = P2[sd * 2 + 1], T1 = P2[4 + sd * 2 + 1], L2 = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
            C.band.setAttribute("d", polyD([B0, B1, L2(B1, T1, 0.38), L2(B0, T0, 0.38)])); C.line.setAttribute("d", `M${pp(L2(B0, T0, 0.84))} L${pp(L2(B1, T1, 0.84))}`); C.band.setAttribute("opacity", 1); C.line.setAttribute("opacity", 0.85);
            const wr = 0.2 * T.F / ((bx.A.W[2] + bx.B.W[2]) / 2) / CT.mPerU / 100 * 1; // m → px at this depth
            [[0.16, 0], [0.84, 1]].forEach(([u, j]) => { const p = L2(B0, B1, u), w = C.wheels[j]; w.setAttribute("cx", r1(p[0])); w.setAttribute("cy", r1(p[1])); w.setAttribute("rx", r1(Math.max(1.5, wr * 100 * (Math.hypot(B1[0] - B0[0], B1[1] - B0[1]) > 4 * wr * 100 ? 1 : 0.5)))); w.setAttribute("ry", r1(Math.max(1.5, wr * 100))); w.setAttribute("opacity", 1); });
            C.wheels[2].setAttribute("opacity", 0); C.wheels[3].setAttribute("opacity", 0);
          } else { C.band.setAttribute("opacity", 0); C.line.setAttribute("opacity", 0); C.wheels.forEach((w) => w.setAttribute("opacity", 0)); }
          // lap bar + seat dummies (pale shapes above the open top)
          const sAvg = T.F / ((bx.A.W[2] + bx.B.W[2]) / 2), pxm = sAvg / CT.mPerU / 100 * 1;
          const pt = (fu, lu, hu) => { const A = bx.A, B = bx.B, W = [0, 1, 2].map((k) => lerp(B.W[k], A.W[k], fu) + A.l[k] * U(lu) + A.up[k] * U(hu)); return proj(T, W); };
          const b1 = pt(0.55, -Wm * 0.42, b0 + Hm + 0.18), b2 = pt(0.55, Wm * 0.42, b0 + Hm + 0.18);
          if (b1 && b2) { C.bar.setAttribute("d", `M${pp(b1)} L${pp(b2)}`); C.bar.setAttribute("stroke-width", r1(Math.max(1.2, 0.06 * pxm * 100))); }
          C.dum.forEach((D, j) => { const fu = j < 2 ? 0.3 : 0.72, lu = (j % 2 ? 1 : -1) * Wm * 0.22, pb = pt(fu, lu, b0 + Hm + 0.15), ph = pt(fu, lu, b0 + Hm + 0.62); if (!pb || !ph) return; const rr = 0.2 * pxm * 100;
            D.b.setAttribute("cx", r1(pb[0])); D.b.setAttribute("cy", r1(pb[1])); D.b.setAttribute("rx", r1(rr * 0.85)); D.b.setAttribute("ry", r1(rr * 1.1)); D.h.setAttribute("cx", r1(ph[0])); D.h.setAttribute("cy", r1(ph[1])); D.h.setAttribute("r", r1(rr * 0.62)); });
          // ride car: speaker box on its back, notes + rings while the music plays, a lamp
          if (ride) {
            const music = onR(o.music, t) && !(J && t >= J.at), sp0 = pt(0.08, 0, b0 + Hm + 0.1), sp1 = pt(0.08, 0, b0 + Hm + 0.42), rr = 0.16 * pxm * 100;
            if (sp0 && sp1) { C.spk.setAttribute("d", polyD([[sp0[0] - rr, sp0[1]], [sp0[0] + rr, sp0[1]], [sp1[0] + rr, sp1[1]], [sp1[0] - rr, sp1[1]]])); }
            C.notes.forEach((N, j) => { const ph = (t * 0.7 + j / 3 + ci * 0.21) % 1; if (!music || !sp1) { N.setAttribute("opacity", 0); return; } const nx = sp1[0] + (j - 1) * rr * 1.4 + Math.sin(t * 3 + j) * rr * 0.6, ny = sp1[1] - rr * (1 + ph * 6), q = rr * 0.55;
              N.setAttribute("d", `M${r1(nx - q)},${r1(ny)} a${r1(q * 0.9)},${r1(q * 0.7)} 0 1,0 ${r1(q * 1.8)},0 a${r1(q * 0.9)},${r1(q * 0.7)} 0 1,0 ${r1(-q * 1.8)},0 Z M${r1(nx + q * 0.8)},${r1(ny)} L${r1(nx + q * 0.8)},${r1(ny - q * 3.4)} L${r1(nx + q * 2.2)},${r1(ny - q * 2.6)}`); N.setAttribute("opacity", r2(0.9 * Math.sin(ph * Math.PI))); });
            C.rings.forEach((R, j) => { const ph = (t * 1.1 + j * 0.5 + ci * 0.13) % 1; if (!music || !sp1) { R.setAttribute("opacity", 0); return; } R.setAttribute("d", ringPath(sp1[0], sp1[1] - rr * 0.5, rr * (1.4 + ph * 3.2), -2.5, -0.65)); R.setAttribute("opacity", r2(0.6 * (1 - ph))); });
            const lmp = onR(o.lamp, t) && !(J && t >= J.at), lp = pt(1, 0, b0 + Hm * 0.6); if (lp) { C.lamp.setAttribute("cx", r1(lp[0])); C.lamp.setAttribute("cy", r1(lp[1])); C.lamp.setAttribute("r", r1(rr * 0.7)); C.lamp.setAttribute("opacity", lmp ? 0.95 : 0); }
            const su = J && (J.car ?? 0) === ci && J.spark !== false ? (t - J.at) / 0.3 : -1; if (su >= 0 && su < 1 && sp0) { const c = sp0, R = rr * (1.5 + 3 * su); let d = ""; for (let i = 0; i < 7; i++) { const a = i * 0.9, r0 = R * 0.35, r9 = R * (i % 2 ? 1 : 0.65); d += `M${pp([c[0] + Math.cos(a) * r0, c[1] + Math.sin(a) * r0])} L${pp([c[0] + Math.cos(a + 0.13) * r9, c[1] + Math.sin(a + 0.13) * r9])} L${pp([c[0] + Math.cos(a - 0.13) * r9, c[1] + Math.sin(a - 0.13) * r9])} Z `; } C.sp.setAttribute("d", d); C.sp.setAttribute("opacity", r2(1 - su)); } else C.sp.setAttribute("opacity", 0);
          }
          // speed: lines streaming off the rear corners + a ghost of the car a beat behind
          const sk = o.smear === false ? 0 : clamp((Math.abs(v) - 8) / 14, 0, 1), dir = Math.sign(v) || 1;
          C.speed.forEach((Ln, j) => { if (sk <= 0) { Ln.setAttribute("opacity", 0); return; } const fu = dir > 0 ? 0 : 1, lu = (j % 2 ? 1 : -1) * Wm * 0.5, hu = b0 + (j < 2 ? Hm : Hm * 0.3), ph = (t * 6 + j * 0.31 + ci * 0.17) % 1, A = pt(fu, lu, hu), Bk = (() => { const ext = (0.4 + ph * 0.5) * (3 + sk * 6) / cr.L; return pt(dir > 0 ? -ext : 1 + ext, lu, hu); })(); if (!A || !Bk) { Ln.setAttribute("opacity", 0); return; }
            Ln.setAttribute("d", `M${pp(A)} L${pp(Bk)}`); Ln.setAttribute("stroke-width", r1(Math.max(1, 0.05 * pxm * 100))); Ln.setAttribute("opacity", r2(0.75 * sk * (1 - ph))); });
          if (sk > 0) { const gb = ctBox(T, nose - dir * Math.abs(v) * 0.05, cr.L, Wm, Hm, b0, 0), G2 = gb && gb.C.map((W) => proj(T, W)); if (G2 && !G2.some((q) => !q)) { const xs = G2.map((q) => q[0]), ys = G2.map((q) => q[1]); C.ghost.setAttribute("d", polyD(hull2(G2))); C.ghost.setAttribute("opacity", r2(0.28 * sk)); void xs; void ys; } } else C.ghost.setAttribute("opacity", 0);
          if (C.L) C.L.o.z = o.z ?? Math.max(P2[0][1], P2[2][1], P2[4][1], P2[6][1]) + (ride ? 0 : 1);
        });
        // the launch: a blue-white streak along the fins under the train, a dust kick
        let lu = -1; for (const a of o.launch || []) { const q = t - a; if (q >= 0 && q < 0.7) lu = q / 0.7; }
        if (lu >= 0 && on) { const n0 = cars[0].nose, n1 = cars[cars.length - 1].nose - cars[0].L; let d = ""; for (let i = 0; i <= 16; i++) { const A = ctAt(T, lerp(n1 - 4, n0, i / 16)), p = A && proj(T, A.W); if (p) d += (d ? " L" : "M") + pp(p); }
          const sw = Math.max(2, 0.12 * ((ctAt(T, n0) || { s: 1 }).s) * 55); E.launch.setAttribute("d", d); E.launch2.setAttribute("d", d); E.launch.setAttribute("stroke-width", r1(sw * 3)); E.launch2.setAttribute("stroke-width", r1(sw)); E.launch.setAttribute("opacity", r2(0.55 * (1 - lu))); E.launch2.setAttribute("opacity", r2(0.9 * (1 - lu))); }
        else { E.launch.setAttribute("opacity", 0); E.launch2.setAttribute("opacity", 0); }
        // dust kicked up behind the last car when fast (only on the canyon floor stretch `dustM`)
        const tail = cars[cars.length - 1].nose - cars[0].L, dk = o.dust === false ? 0 : clamp((Math.abs(v) - 6) / 10, 0, 1);
        E.dust.forEach((D, i) => { const ph = (t * 1.3 + D.u) % 1, mm = (v >= 0 ? tail : cars[0].nose) - Math.sign(v || 1) * (ph * 6 + D.v * 2); if (!on || dk <= 0 || (o.dustM && (mm < o.dustM[0] || mm > o.dustM[1]))) { D.c.setAttribute("opacity", 0); return; } const A = ctAt(T, mm), p = A && proj(T, [A.W[0] + A.l[0] * U((D.v - 0.5) * 3), A.W[1] + A.l[1] * U((D.v - 0.5) * 3), A.W[2] + A.l[2] * U((D.v - 0.5) * 3)]); if (!p) { D.c.setAttribute("opacity", 0); return; } const px = A.s / CT.mPerU / 100;
          D.c.setAttribute("cx", r1(p[0])); D.c.setAttribute("cy", r1(p[1] - ph * 0.6 * px * 100 * 0.5)); D.c.setAttribute("rx", r1((0.5 + 1.6 * ph) * px * 100 * 0.5)); D.c.setAttribute("ry", r1((0.3 + 0.8 * ph) * px * 100 * 0.5)); D.c.setAttribute("opacity", r2(0.55 * dk * (1 - ph))); void i; });
      },
      // the last car's middle on the rail (crowd `follow` trails it) — ride cars: the music
      pos: (o, t, S) => { const T = ctPrep(o, S || o._stage), cars = ctCars(o, t), c = cars[cars.length - 1], A = ctAt(T, c.nose - c.L / 2), p = A && proj(T, A.W); return p || [o.x ?? 960, o.y ?? 900]; },
      point: (E, o, name, t) => { const T = ctPrep(o, o._stage), cars = ctCars(o, t), c = name === "tail" ? cars[cars.length - 1] : cars[0], A = ctAt(T, name === "tail" ? c.nose - c.L : c.nose), p = A && proj(T, A.W); return p || [0, 0]; },
    };
    function hull2(P) { const pts = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = []; for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (const p of pts.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } return lo.slice(0, -1).concat(up.slice(0, -1)); }

    // ---------------------------------------------------------------- crowd kill `train` — the coaster runs the packed canyon down
    // crowd `kill: { train: "<coaster id>", frac? (1), falls?: { thrown, flat, aside } (weights; default by speed: fast = mostly thrown
    //   and flattened, slow = knocked aside), jitter? (0) }` (one wave in the kill list). Every member inside the corridor (the track ± width/2)
    //   is hit the moment the leading end of the train reaches it (forward: the nose; rolling back: the last car) — thrown ahead and up
    //   against the nearer wall, flattened under the cars (hidden while they pass over, lying flat after), or spun aside into the wall:
    //   a dry puff on the body, a dust puff where it lands, lying still with closed eyes. One hit per member (the first pass). Members
    //   outside the corridor (on the rim paths) are not touched.
    const TK37 = { fast: { thrown: 0.45, flat: 0.33, aside: 0.22 }, mid: { flat: 0.38, aside: 0.36, thrown: 0.26 }, slow: { aside: 0.55, flat: 0.45 } };
    function trainEvents(S, C, members, W) {
      const ob = S && S.objs.find((q) => q.o.type === "coaster_train" && q.o.id === W.train); if (!ob) return members.map(() => null);
      const o = ob.o, T = ctPrep(o, S); if (!T.sm.length) return members.map(() => null);
      const cars = ctCars(o, 0), trainLen = (cars[0].nose - cars[cars.length - 1].nose) + cars[0].L, half = (o.width ?? 3.5) / 2;
      const ends = (o.moves || []).map((M) => (M.at ?? 0) + (M.dur ?? 2)), t0 = Math.min(0, ...(o.moves || []).map((M) => M.at ?? 0)), t1 = Math.max(0, ...ends) + 0.5, dt = 0.02;
      const NT = []; for (let t = t0; t <= t1 + 1e-9; t += dt) NT.push([t, ctPos(o, t)]);
      // nearest track metres + lateral metres of a stage point (the rail's cross-section at that depth)
      const nearest = (x, y) => { let best = null; for (let i = 0; i < T.sm.length - 1; i++) { const a = T.sm[i], b = T.sm[i + 1], dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1, u = clamp(((x - a.x) * dx + (y - a.y) * dy) / L2, 0, 1), px = a.x + dx * u, py = a.y + dy * u, d = Math.hypot(x - px, y - py); if (!best || d < best.d) best = { d, m: lerp(a.M, b.M, u), i, u, px, py }; }
        if (!best) return null; const A = ctAt(T, best.m), lp = proj(T, [A.W[0] + A.l[0] * U(1), A.W[1] + A.l[1] * U(1), A.W[2] + A.l[2] * U(1)]), q = proj(T, A.W); if (!lp || !q) return null;
        const lv = [lp[0] - q[0], lp[1] - q[1]], ll = Math.hypot(lv[0], lv[1]) || 1, lat = ((x - q[0]) * lv[0] + (y - q[1]) * lv[1]) / (ll * ll); // metres across (signed)
        const along = Math.abs(((x - q[0]) * -lv[1] + (y - q[1]) * lv[0]) / ll); // px off the cross-section line
        return { m: best.m, lat, along, A }; };
      const frac = W.frac ?? 1;
      return members.map((m, mi) => {
        if (((m.ph * 613.7) % 1) >= frac) return null;
        let pm = null, last = null;
        for (let i = 1; i < NT.length; i++) {
          const [tt, N] = NT[i], [tp, Np] = NT[i - 1]; if (N === Np) continue;
          if (!pm || i % 5 === 0) { const p = crowdState(C, m, tt); if (!last || Math.hypot(p.x - last[0], p.y - last[1]) > 2) { pm = nearest(p.x, p.y); last = [p.x, p.y]; } }
          if (!pm || Math.abs(pm.lat) > half + 0.25) continue;
          const fwd = N > Np, lead = fwd ? N : N - trainLen, leadP = fwd ? Np : Np - trainLen;
          if ((fwd && leadP < pm.m && lead >= pm.m) || (!fwd && leadP > pm.m && lead <= pm.m)) {
            const th = tp + dt * clamp((pm.m - leadP) / ((lead - leadP) || 1e-6), 0, 1), v = (N - Np) / dt;
            const r = (m.ph * 977.31 + mi * 0.618) % 1, sp = Math.abs(v), Wt = W.falls || (sp > 14 ? TK37.fast : sp > 5 ? TK37.mid : TK37.slow), names = Object.keys(Wt).filter((k) => Wt[k] > 0), tot = names.reduce((a, k) => a + Wt[k], 0);
            let acc = 0, rs = names[names.length - 1]; for (const k of names) { acc += Wt[k] / tot; if (r < acc) { rs = k; break; } }
            const side = Math.abs(pm.lat) > 0.15 ? Math.sign(pm.lat) : r < 0.5 ? -1 : 1, rr = (m.ph * 31.7) % 1;
            const thr = rs === "thrown" ? (2.5 + sp * 0.28) * (0.7 + 0.6 * rr) : rs === "flat" ? 0.6 + rr : 1.2 + 1.6 * rr;
            const lat2 = rs === "flat" ? pm.lat * 0.6 : side * (half - 0.2 - rr * 0.35);
            return { t: th + ((m.ph * 131.7) % 1) * (W.jitter ?? 0), m: pm.m, lat: pm.lat, rs, dir: fwd ? 1 : -1, v: sp, m2: pm.m + (fwd ? 1 : -1) * thr, lat2, train: o.id };
          }
        }
        return null;
      });
    }
    Object.defineProperty(OBJ, "__trainKills", { enumerable: false, value: (C, members, W, out) => {
      const S = C._s37 || CUR; if (!S) return; const ev = trainEvents(S, C, members, W);
      ev.forEach((e, i) => { if (e && out[i] == null) out[i] = { t: e.t, style: e.rs === "thrown" ? "thrown" : e.rs === "aside" ? "spin" : "fwd", fx: true, dur: 0.8, _tr37: e }; });
    } });
    const SHUT37 = { eyes: "closed", mouth: "none", noBlink: true };
    function drawTrainVictim(S, C, m, e, tau, plate, z) {
      const ob = S.objs.find((q) => q.o.type === "coaster_train" && q.o.id === e.train), o = ob && ob.o; if (!o) return false;
      const T = ctPrep(o, S), A0 = ctAt(T, e.m), A1 = ctAt(T, e.m2); if (!A0 || !A1) return false;
      const W0 = [0, 1, 2].map((k) => A0.W[k] + A0.l[k] * U(e.lat)), W1 = [0, 1, 2].map((k) => A1.W[k] + A1.l[k] * U(e.lat2)), p0 = proj(T, W0), p1 = proj(T, W1); if (!p0 || !p1) return false;
      const sA = T.F / W0[2], sB = T.F / W1[2], rs = e.rs, key = rs === "thrown" ? "thrown" : rs === "aside" ? "spin" : e.dir > 0 ? "back" : "fwd", dur = rs === "thrown" ? 0.8 : rs === "aside" ? 0.72 : 0.42;
      const J0 = joints(z ? POSE.z_stand() : POSE.stand()), J = downJ(key, tau, J0, dur), u = EASE.out(clamp(tau / (dur * (rs === "flat" ? 1.4 : 0.85)), 0, 1));
      const ul = clamp(tau / (dur * 0.7), 0, 1), lift = rs === "thrown" ? (0.9 + e.v * 0.05) * PXM(lerp(sA, sB, ul)) * 4 * ul * (1 - ul) : 0;
      const x = lerp(p0[0], p1[0], u), y = lerp(p0[1], p1[1], u), s = lerp(sA, sB, u), face = rs === "flat" ? (Math.sign(p1[0] - p0[0]) || 1) * (key === "back" ? -1 : 1) : -(Math.sign(p1[0] - p0[0]) || 1);
      // flattened ones hide under the cars while they pass over (drawn behind them)
      let cy = y; if (rs === "flat") { const cars = ctCars(o, e.t + tau), lo = cars[cars.length - 1].nose - cars[0].L - 0.3, hi = cars[0].nose + 0.3; if (e.m2 >= lo && e.m2 <= hi) cy = y - 60 * s; }
      m.cy = cy;
      draw(m.F, { x, y: y - lift, s, face, joints: J, expr: z ? "zombie" : "worried", exprOver: tau > 0.14 ? SHUT37 : null, t: tau, noShadow: !!lift });
      bodyPuff(m.F, J, tau, true);
      if (!m.F._d37) m.F._d37 = el("ellipse", { fill: "#cdbf9e", opacity: 0 }, m.F.g);
      const ua = tau - dur * 0.62; if (ua < 0 || ua > 0.7) m.F._d37.setAttribute("opacity", 0); else { m.F._d37.setAttribute("cx", r1(-12)); m.F._d37.setAttribute("cy", r1(-2 - 6 * ua)); m.F._d37.setAttribute("rx", r1(10 + 22 * ua)); m.F._d37.setAttribute("ry", r1(3 + 5 * ua)); m.F._d37.setAttribute("opacity", r3(0.5 * (1 - ua / 0.7))); }
      return true;
    }

    // ---------------------------------------------------------------- crowd `ledge` — the dead step off a rim / drop out of a vent, land, get up
    // crowd `ledge: { m? (metres above the crowd's own ground, 4) | h? (px), dx? (metres, signed: the rim lies that far to the side on the
    //   screen — a rim path BESIDE a canyon seen along its length; they step off sideways into it), at? (0: the first drop), spread? (s, 6: the drops spread over
    //   this long), order? ("random" | "left" | "right" | "near" — `near` = nearest the camera first), from?: [x, y] (every member drops OUT
    //   of this point — a vent / hatch mouth — and is hidden before its drop; else each steps off where it stands on the rim), getup? (s,
    //   1.1), land? ("crouch" | "sit" (hard on its backside) | "flat" (sprawled, then up)), tumble? (deg, 70), clip?: y (hidden above this
    //   screen y while it falls: the shaft mouth), stay?: true (lands and stays down — no getup) }` — the crowd's `area`, behaviour, phases,
    //   `look` are all on its OWN (lower) ground: before its drop each member is drawn standing / shambling on the ledge straight above its
    //   ground spot (same depth, `m` metres up), then steps off, falls with gravity, lands and gets up, and its behaviour carries on from
    //   there (its clock waits while it was falling and getting up). Pair with crowd `look` (heads to the speakers) and `kill` waves later.
    function ledgeOf(C, m, mi, members, plate) {
      const L = C.ledge; if (!L) return null;
      if (!C._lg37) { // drop order, computed once
        const n = members.length, sp = L.spread ?? 6, key = members.map((q, i) => { const p = crowdState(C, q, L.at ?? 0); return L.order === "left" ? p.x : L.order === "right" ? -p.x : L.order === "near" ? -p.y : ((q.ph * 977.31) % 1); });
        const idx = key.map((k, i) => [k, i]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), tm = new Array(n); idx.forEach((i, r) => { tm[i] = (L.at ?? 0) + (n > 1 ? (sp * r) / (n - 1) : 0) + ((members[i].ph * 37.3) % 1) * 0.15; });
        hid(C, "_lg37", tm);
      }
      return C._lg37[mi];
    }
    function drawLedge(C, m, mi, tz, plate, z, members) {
      const L = C.ledge, td = ledgeOf(C, m, mi, members, plate); if (td == null) return null;
      const cs = crowdState(C, m, Math.min(tz, td)), x = cs.x, y = cs.y, ms = scaleAt(plate, y, x, C.ground) * (C.scale || 1), hpx = L.h ?? (L.m ?? 4) * PXM(ms);
      const from = L.from, top = from ? [from[0], from[1]] : [x + (L.dx ?? 0) * PXM(ms), y - hpx], fallH = y - top[1], g = 9.8 * PXM(ms), Tf = Math.sqrt((2 * Math.max(10, fallH)) / g) * (from ? 1 : 1.05), stay = !!L.stay;
      const land = L.land || (fallH > 2.8 * PXM(ms) ? "sit" : "crouch"), Tg = stay ? 1e9 : L.getup ?? (land === "flat" ? 1.6 : land === "sit" ? 1.25 : 0.7), step = from ? 0 : 0.28;
      const a = tz - td;
      if (a >= step + Tf + Tg) return { tz: tz - (step + Tf + Tg), dx: 0, dy: 0 }; // carried on from where it landed
      restoreClip37(m);
      if (a < 0) { // on the ledge (or still up the shaft)
        if (from) { if (!m._lgH) { m.F.g.setAttribute("opacity", 0); m._lgH = true; } m.cy = top[1]; return true; }
        if (m._lgH) { m.F.g.setAttribute("opacity", 1); m._lgH = false; }
        const sw = Math.sin((tz / (m.per || 2)) * 6.283 + m.ph); let pose;
        if (cs.mv && cs.mv.u > 0 && cs.mv.u < 1) { const gait = cs.mv.gait || (z ? "shamble" : "walk"); pose = CYCLE[(GAIT[gait] || GAIT.walk).cyc](Math.hypot(x - cs.mv.sx, y - cs.mv.sy) / strideAt(gait, ms) + m.ph); }
        else if (z) { pose = POSE.z_stand(); pose.sway = 2.6 * sw; pose.ht = 7; pose.arms = [{ a: 76 + 4 * sw, e: -8 }, { a: 68 - 4 * sw, e: -12 }]; } else pose = POSE.stand();
        let face = cs.mv && cs.mv.u > 0 && cs.mv.u < 1 ? (cs.mv.tx > cs.mv.sx ? 1 : -1) : cs.dir || m.face || 1, exprOver = null;
        const lk = C.look ? crowdLook(C, m, tz, top[0], top[1], ms) : null;
        if (lk && lk.u > 0 && !lk.front) { pose = { ...pose, ht: lerp(pose.ht || 0, lk.ht, lk.u), lean: lk.lean != null ? lerp(pose.lean || 0, lk.lean, lk.u) : pose.lean }; exprOver = { gaze: lk.gaze.map((v) => v * lk.u) }; if (lk.face && lk.u > 0.5) face = lk.face; }
        m.cy = y - 0.5; // sorted at its ground depth (the rim is straight above it)
        draw(m.F, { x: top[0], y: top[1], s: ms, face, pose, expr: z ? "zombie" : "worried", exprOver, t: tz, noShadow: false });
        return true;
      }
      if (m._lgH) { m.F.g.setAttribute("opacity", 1); m._lgH = false; }
      const face = L.dx ? (L.dx > 0 ? -1 : 1) : cs.dir || m.face || 1;
      if (a < step) { // the step off the edge: a lean out
        const u = a / step, pose = { ...POSE.z_stand(), lean: 20 * u, arms: [{ a: 90 + 30 * u, e: -6 }, { a: 80 + 30 * u, e: -10 }] };
        m.cy = y - 0.5; draw(m.F, { x: top[0] + (x - top[0]) * 0.08 * u, y: top[1], s: ms, face, pose, expr: z ? "zombie" : "worried", t: tz, noShadow: false }); return true;
      }
      const q = a - step;
      if (q < Tf) { // falling
        const u = q / Tf, yy = top[1] + fallH * u * u, xx = lerp(top[0], x, from ? EASE.out(u) : u), rot = Math.min(L.tumble ?? 70, (L.tumble ?? 70) * u) * face;
        const pose = { lean: 10, ht: -6, legs: [{ a: 30 + 14 * Math.sin(q * 15), k: 40 }, { a: -20 - 10 * Math.sin(q * 15), k: 30 }], arms: [{ a: 150 + 15 * Math.sin(q * 17), e: 20 }, { a: 128 - 15 * Math.sin(q * 17), e: 28 }], rot, pivot: [0, -50] };
        m.cy = y - 0.5;
        if (L.clip != null && yy - 100 * ms < L.clip) { if (!m._lgC) { const cid = sid(String(Math.round(m.ph * 1e6)), "lc" + mi); m._lgCid = cid; m._lgR = el("rect", { x: -400, y: -400, width: 800, height: 800 }, el("clipPath", { id: cid }, el("defs", {}, m.F.g))); } m._lgR.setAttribute("y", r1((L.clip - yy) / ms)); m._lgR.setAttribute("height", r1(800)); m.F.g.setAttribute("clip-path", `url(#${m._lgCid})`); m._lgC = true; }
        draw(m.F, { x: xx, y: yy, s: ms, face, pose, expr: z ? "zombie" : "worried", t: tz, noShadow: true }); return true;
      }
      const g2 = q - Tf, Jl = joints(land === "flat" ? POSE.lie_side() : land === "sit" ? POSE.sit_floor() : POSE.crouch()), Js = joints(z ? POSE.z_stand() : POSE.stand());
      const imp = clamp(g2 / 0.12, 0, 1), up = stay ? 0 : smooth(clamp((g2 - Tg * 0.35) / (Tg * 0.65), 0, 1)), Jfall = joints({ lean: 10, ht: -6, legs: [{ a: 30, k: 40 }, { a: -20, k: 30 }], arms: [{ a: 150, e: 20 }, { a: 128, e: 28 }] });
      const J = up > 0 ? blendJ(Jl, Js, up) : blendJ(Jfall, Jl, imp);
      m.cy = y;
      draw(m.F, { x, y: y + (g2 < 0.2 ? Math.sin((g2 / 0.2) * Math.PI) * 2 * ms : 0), s: ms, face, joints: J, expr: L.dead && g2 > 0.12 ? "eyes_closed" : z ? "zombie" : "worried", t: tz, noShadow: false });
      if (!m.F._lgD) m.F._lgD = el("ellipse", { fill: "#cdbf9e", opacity: 0 }, m.F.g);
      if (g2 < 0.6) { m.F._lgD.setAttribute("cx", 0); m.F._lgD.setAttribute("cy", r1(-2 - 6 * g2)); m.F._lgD.setAttribute("rx", r1(12 + 26 * g2)); m.F._lgD.setAttribute("ry", r1(3 + 5 * g2)); m.F._lgD.setAttribute("opacity", r3(0.5 * (1 - g2 / 0.6))); } else m.F._lgD.setAttribute("opacity", 0);
      return true;
    }
    function restoreClip37(m) { if (m._lgC) { m.F.g.removeAttribute("clip-path"); m._lgC = false; } if (m.F && m.F._lgD) m.F._lgD.setAttribute("opacity", 0); }

    // ---------------------------------------------------------------- mount: the member hook (train kills, ledge drops), car layers, tremor shakes
    function mount37(S) {
      for (const cw of S.crowds || []) {
        const C = cw.C; if (C.kind === "animal") continue;
        const waves = C.kill ? (Array.isArray(C.kill) ? C.kill : [C.kill]) : [], tw = waves.find((W) => W && W.train);
        if (!tw && !C.ledge) continue;
        hid(C, "_s37", S);
        let ev = null;
        if (tw) { ev = trainEvents(S, C, cw.m, tw); C._kills = null; } // crowdKills re-reads with the stage known
        if (C.ledge) hid(C, "_lg37", null);
        const prev = C._e25, members = cw.m;
        const fn = (C2, m, mi, tz, plate, z) => {
          const e = ev && ev[mi];
          if (e && tz >= e.t) { if (m._lgH) { m.F.g.setAttribute("opacity", 1); m._lgH = false; } restoreClip37(m); if (drawTrainVictim(S, C2, m, e, tz - e.t, plate, z)) return true; }
          else if (m.F && m.F._d37) m.F._d37.setAttribute("opacity", 0);
          if (C2.ledge) { const r = drawLedge(C2, m, mi, tz, plate, z, members); if (r === true) return true; if (r && typeof r === "object") { const r2b = prev ? prev(C2, m, mi, r.tz, plate, z) : null; return r2b === true ? true : r2b && typeof r2b === "object" ? { tz: r2b.tz, dx: r2b.dx, dy: r2b.dy } : r; } }
          return prev ? prev(C2, m, mi, tz, plate, z) : null;
        };
        C._e25 = fn;
      }
    }
    HOOKS.onMount("e037_b", { post: mount37 });

    // ================================================================ (8) props + the park buggy + the show tablet app
    // power_pack { lit? (true: the green LED), leads? (true: two short leads with red / black crocodile clips hanging) } — the portable pack.
    // wristband { color? ("#f07d1a"), lying? (flat loop on the floor; else a band held) } — the orange first-aid wristband.
    // recorder { lit?: true (the display glows green: "CH 3 · 20:41"), text? } — the black desk radio recorder.
    // lockout_tag { color? ("#fff6e0") } — the paper DO NOT OPERATE tag on its string (the words read only in a close insert: `paper`).
    // berry_bowl { n? (9) } — a small bowl heaped with glossy black berries (knocked flying = coins `kind: "berries"`).
    const PR = H.PROPS;
    if (PR && !PR.power_pack) {
      PR.power_pack = (g, o) => {
        el("path", { d: "M-9,-12 L9,-12 L9,1 L-9,1 Z", fill: "#30353a", stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, g);
        el("path", { d: "M-9,-12 L9,-12 L9,-9.6 L-9,-9.6 Z", fill: "#f0b429", stroke: INK, "stroke-width": 0.6 }, g);
        el("path", { d: "M-5,-14.4 C-3,-17 3,-17 5,-14.4", fill: "none", stroke: INK, "stroke-width": 1.4, "stroke-linecap": "round" }, g);
        el("circle", { cx: 5.6, cy: -6, r: 1.1, fill: o && o.lit === false ? "#2f4a33" : "#5dff7a", stroke: INK, "stroke-width": 0.4 }, g);
        if (!(o && o.lit === false)) el("circle", { cx: 5.6, cy: -6, r: 2.6, fill: "#5dff7a", opacity: 0.3 }, g);
        el("path", { d: "M-6,-4 L1,-4 M-6,-1.8 L1,-1.8", stroke: "#4c5258", "stroke-width": 0.8 }, g);
        if (!(o && o.leads === false)) { for (const [x, c] of [[-4, "#c8322a"], [-1, "#1c1d1f"]]) { el("path", { d: `M${x},1 C${x - 1},6 ${x + 2},9 ${x - 2},13`, fill: "none", stroke: c, "stroke-width": 1, "stroke-linecap": "round" }, g); el("path", { d: `M${x - 3.2},12.4 L${x - 0.8},12.4 L${x - 1},16.4 L${x - 3},16.4 Z`, fill: c, stroke: INK, "stroke-width": 0.5 }, g); } }
      };
      PR.wristband = (g, o) => { const c = (o && o.color) || "#f07d1a"; if (o && o.lying) { el("ellipse", { cx: 0, cy: 0, rx: 4.2, ry: 1.6, fill: "none", stroke: INK, "stroke-width": 2 }, g); el("ellipse", { cx: 0, cy: 0, rx: 4.2, ry: 1.6, fill: "none", stroke: c, "stroke-width": 1.1 }, g); el("path", { d: "M2.6,1.2 L5.6,2.2", stroke: c, "stroke-width": 1, "stroke-linecap": "round" }, g); return; }
        el("ellipse", { cx: 0, cy: 0, rx: 2.2, ry: 3.4, fill: "none", stroke: INK, "stroke-width": 2 }, g); el("ellipse", { cx: 0, cy: 0, rx: 2.2, ry: 3.4, fill: "none", stroke: c, "stroke-width": 1.1 }, g); };
      PR.recorder = (g, o) => {
        // H2-E037 pass C: `top: true` (default at h2/cast.json motion ≥ 15) = the top face seen from above the desk (a lid with the
        // speaker grille, the carry handle) and the right end face — a box, not a flat front
        const top15 = o && o.top !== undefined ? !!o.top : M15cast();
        if (top15) {
          el("path", { d: "M-14,-9 L-10,-13 L18,-13 L14,-9 Z", fill: "#30343a", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
          el("path", { d: "M14,-9 L18,-13 L18,-4 L14,0 Z", fill: "#141619", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
          el("path", { d: "M-6,-10.2 L-4.4,-11.8 M-3,-10.2 L-1.4,-11.8 M0,-10.2 L1.6,-11.8 M3,-10.2 L4.6,-11.8", stroke: "#5a6168", "stroke-width": 0.7, "stroke-linecap": "round" }, g);
          el("path", { d: "M7.4,-10.6 C8.6,-14.6 13.4,-14.6 14.6,-10.6", fill: "none", stroke: INK, "stroke-width": 1.3, "stroke-linecap": "round" }, g);
        }
        el("path", { d: "M-14,-9 L14,-9 L14,0 L-14,0 Z", fill: "#1d1f23", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
        const lit = !!(o && o.lit); el("path", { d: "M-11,-7 L2,-7 L2,-2.6 L-11,-2.6 Z", fill: lit ? "#9dffb0" : "#2a302c", stroke: INK, "stroke-width": 0.5 }, g);
        if (lit) { el("rect", { x: -13, y: -9, width: 17, height: 8, fill: "#5dff7a", opacity: 0.18 }, g); const tx = el("text", { x: -10.4, y: -3.6, "font-size": top15 ? 2.3 : 3.2, "font-family": "IBM Plex Mono, monospace", "font-weight": 700, fill: "#0d2a14", ...(top15 ? { textLength: 12, lengthAdjust: "spacingAndGlyphs" } : {}) }, g); tx.textContent = (o && o.text) || "CH3 20:41"; } // top15: the text fits the display
        for (const x of [6, 9.4, 12.2]) el("circle", { cx: x, cy: -4.8, r: 1.1, fill: "#4b5258", stroke: INK, "stroke-width": 0.4 }, g);
        el("path", { d: "M-12,0 L-12,1.2 M12,0 L12,1.2", stroke: INK, "stroke-width": 1.2 }, g);
      };
      PR.lockout_tag = (g, o) => { el("path", { d: "M0,-6 L0,0", stroke: "#6d6a62", "stroke-width": 0.6 }, g); el("path", { d: "M-2.6,0 L2.6,0 L2.6,8.6 L-2.6,8.6 Z", fill: (o && o.color) || "#fff6e0", stroke: INK, "stroke-width": 0.6 }, g); el("path", { d: "M-2.6,0 L2.6,0 L2.6,2.4 L-2.6,2.4 Z", fill: "#c8322a" }, g); el("path", { d: "M-1.6,4.2 L1.6,4.2 M-1.6,5.6 L1.2,5.6 M-1.6,7 L1.6,7", stroke: "#3a3a3a", "stroke-width": 0.45 }, g); el("circle", { cx: 0, cy: 1.2, r: 0.6, fill: "#fff" }, g); };
      PR.berry_bowl = (g, o) => { const n = (o && o.n) || 9, r = rng(7); for (let i = 0; i < n; i++) { const x = -4.4 + (i % 5) * 2.2 + r() * 0.6, y = -1.6 - Math.floor(i / 5) * 1.6 - r() * 0.4; el("circle", { cx: x.toFixed(2), cy: y.toFixed(2), r: 1.15, fill: "#231b30", stroke: "#0b080f", "stroke-width": 0.35 }, g); el("circle", { cx: (x - 0.35).toFixed(2), cy: (y - 0.4).toFixed(2), r: 0.3, fill: "#ffffff", opacity: 0.8 }, g); }
        el("path", { d: "M-6,-1 L6,-1 C5.4,3.6 -5.4,3.6 -6,-1 Z", fill: "#e9e4d6", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g); };
      if (H.PROP_UPRIGHT) for (const n of ["power_pack", "recorder", "berry_bowl", "lockout_tag"]) H.PROP_UPRIGHT.add(n);
    }
    // VEH buggy — the park's electric utility buggy (side view): a white canopy on four posts, an open bench seat, a small flat cargo bed.
    // { type: "vehicle", kind: "buggy", color? ("#e8ece6" body; the canopy is park green), … every vehicle key } —
    // ≈ 3 m long (180 units), 1.9 m to the canopy. Seats driver, passenger, bed (sitting on the cargo bed), bed2, step (standing on the
    // back step, in front).
    if (!VEH.buggy) {
      VEH.buggy = { L: 180, color: "#e8ece6", wheels: [[-58, 12], [60, 12]], seats: { driver: [14, -26], passenger: [-6, -26], bed: [-62, -30], bed2: [-78, -30], step: [-92, -6] },
        front: ["step"], seatPose: { bed: "sit_floor", bed2: "sit_floor", step: "stand" },
        body: "M-90,-12 L-90,-32 L-30,-32 L-30,-40 L40,-40 L48,-32 L84,-30 Q92,-28 92,-18 L92,-12 Z",
        glass: "",
        extra: [["M-32,-106 L74,-106 L76,-99 L-34,-99 Z", "#2f6b3a"], ["M-30,-100 L-27,-100 L-27,-40 L-30,-40 Z M62,-100 L65,-100 L47,-40 L44,-40 Z", "#4b5258"],
          ["M-26,-46 L30,-46 L32,-40 L-28,-40 Z", "#3a3f44"], ["M-28,-46 L-26,-74 L-19,-74 L-19,-46 Z", "#3a3f44"], ["M-90,-34 L-32,-34 L-32,-30 L-90,-30 Z", "#9aa2a8"], ["M40,-40 L44,-40 L54,-62 L50,-62 Z", "#4b5258"],
          ["M-77,-12 A19,19 0 0,1 -39,-12 Z M41,-12 A19,19 0 0,1 79,-12 Z", "#1c1e20"], ["M86,-26 L92,-26 L92,-18 L86,-18 Z", "#ffe9a0"], ["M-92,-24 L-88,-24 L-88,-16 L-92,-16 Z", "#c8322a"],
          ["M24,-56 L34,-70", "none"]],
        light: [90, -22], exhaust: [-90, -14] };
    }
    // tablet app `show_button` — the show programmer's app on Wes's tablet: a red LIGHTS OUT · RUN button
    // tablet_ui { app: "show_button", cracked: true, title? ("FRIGHT NIGHT · SHOW CONTROL"), button? ("LIGHTS OUT · RUN"), note? ("PRESSED
    //   20:41"), wake?: t (black → flickers awake over 0.6 s), press?: t (the button flashes as pressed), photo?: "<insert id>" (a lock
    //   screen picture shown until `unlock`), unlock?: t }
    const APPS = OBJ.__tabApps;
    if (APPS && !APPS.show_button) {
      APPS.show_button = {
        make(G, W, H2, o, id) {
          const E = { G }, T = (x, y, fs, c, anchor, w8) => { const e = el("text", { x, y, "font-size": fs, fill: c, "font-family": "IBM Plex Mono, monospace", "font-weight": w8 || 700, "text-anchor": anchor || "middle" }, G); return e; };
          el("rect", { x: 0, y: 0, width: W, height: H2, fill: "#0e1014" }, G);
          el("rect", { x: 0, y: 0, width: W, height: H2 * 0.12, fill: "#1a1d23" }, G);
          const tt = T(W * 0.04, H2 * 0.08, H2 * 0.05, "#c9d1d9", "start"); tt.textContent = o.title || "FRIGHT NIGHT · SHOW CONTROL";
          E.btn = el("circle", { cx: W / 2, cy: H2 * 0.52, r: H2 * 0.24, fill: "#c8261e", stroke: "#ff8a7a", "stroke-width": 4 }, G);
          E.halo = el("circle", { cx: W / 2, cy: H2 * 0.52, r: H2 * 0.32, fill: "#ff3b30", opacity: 0.15 }, G);
          const bt = T(W / 2, H2 * 0.54, H2 * 0.06, "#ffffff"); bt.textContent = o.button || "LIGHTS OUT · RUN";
          E.note = T(W / 2, H2 * 0.9, H2 * 0.05, "#ff7a6e"); E.note.textContent = o.note || "PRESSED 20:41";
          if (o.photo) { E.ph = el("image", { href: (data().insertUrl || "assets/img/h2/inserts/{id}.jpg").replace("{id}", o.photo), x: 0, y: 0, width: W, height: H2, preserveAspectRatio: "xMidYMid slice" }, G); }
          E.blk = el("rect", { x: 0, y: 0, width: W, height: H2, fill: "#000", opacity: 0 }, G);
          return E;
        },
        draw(E, o, t, on) {
          const wk = o.wake == null ? 1 : clamp((t - o.wake) / 0.6, 0, 1), fl = wk > 0 && wk < 1 ? (Math.sin(t * 61) > 0.2 ? 1 : 0.2) : 1;
          E.blk.setAttribute("opacity", r2(1 - wk * fl));
          if (E.ph) E.ph.setAttribute("opacity", o.unlock != null && t >= o.unlock ? 0 : 1);
          const pr = o.press != null && t >= o.press && t < o.press + 0.4; E.btn.setAttribute("fill", pr ? "#ff5a4a" : "#c8261e"); E.halo.setAttribute("opacity", r2(0.12 + 0.1 * Math.sin(t * 4) + (pr ? 0.3 : 0)));
          E.note.setAttribute("opacity", (t * 1.4) % 1 < 0.7 ? 1 : 0.35);
        },
      };
    }
  }
  // ---- H2-E037 engine pass B END (stage)
  // ---- H2-E037 engine pass C2 (2026-11-19; guide/set-pieces.md "A painted thing that moves"): plate_patch `move` — a piece cut from a
  // plate (`insidePlate`: the plate it is painted on; the shot's `plate` = a clean twin without it) travels along keys
  //   move: [{ t, dx?, dy?, scale?, ease? }] — the piece's offset from where it is painted (stage px) and its size (about `pivot`, default
  //   the region's bottom middle) at t; eased between keys (`ease` on a key = into it: "inOut" default | "in" | "out" | "none")
  //   ride?: { bob? (px, 1.6), sway? (deg, 0.5), hz? (1.3), idle? (0: how much of it plays while standing still, 0–1) } — a float on
  //   soft tyres: it bobs and rolls a little while it moves (scaled by its speed), never a wheel turning.
  // With `layer: "actors"` and no `z` it sorts at its moving pivot (passes in front of / behind the crowd as it goes). Composes with
  // rock / shake / bulge / fade. No `move`: unchanged.
  if (OBJ.plate_patch) {
    const pm0 = OBJ.plate_patch, g1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), g3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const mvAt = (K, t) => {
      const v = (k) => ({ dx: k.dx ?? 0, dy: k.dy ?? 0, sc: k.scale ?? 1 });
      if (!K.length) return v({});
      if (t <= K[0].t) return v(K[0]);
      for (let i = 1; i < K.length; i++) if (t <= K[i].t) { const a = v(K[i - 1]), b = v(K[i]), u = (EASE[K[i].ease || "inOut"] || EASE.inOut)(clamp((t - K[i - 1].t) / Math.max(1e-3, K[i].t - K[i - 1].t), 0, 1)); return { dx: lerp(a.dx, b.dx, u), dy: lerp(a.dy, b.dy, u), sc: lerp(a.sc, b.sc, u) }; }
      return v(K[K.length - 1]);
    };
    OBJ.plate_patch = { ...pm0, draw: (E, o, t, on, S) => {
      pm0.draw(E, o, t, on, S);
      if (!o.move || !E || !E.img) return;
      const K = [...o.move].sort((a, b) => a.t - b.t), m = mvAt(K, t), pv = E.pv || [0, 0];
      let bob = 0, sw = 0;
      if (o.ride) {
        const R = o.ride === true ? {} : o.ride, a = mvAt(K, t - 0.05), b = mvAt(K, t + 0.05), sp = Math.hypot(b.dx - a.dx, b.dy - a.dy) / 0.1;
        const k = Math.max(R.idle ?? 0, clamp(sp / 60, 0, 1)), ph = t * 2 * Math.PI * (R.hz ?? 1.3);
        bob = -(R.bob ?? 1.6) * Math.abs(Math.sin(ph)) * k; sw = (R.sway ?? 0.5) * Math.sin(ph * 0.5 + 0.7) * k;
      }
      const cur = o.rock || o.shake || o.bulge != null || o.thumps ? E.img.getAttribute("transform") || E.base : E.base;
      const X = pv[0] + m.dx, Y = pv[1] + m.dy + bob;
      E.img.setAttribute("transform", `translate(${g1(X)},${g1(Y)}) rotate(${g3(sw)}) scale(${g3(m.sc)}) translate(${g1(-pv[0])},${g1(-pv[1])}) ${cur}`);
      if (o.z == null) o._z = pv[1] + m.dy;
    } };
  }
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
  // ---- H2-E038 engine pass A (stage, 2026-11-20) — guide/fights-combat.md "Flame weeder fights", guide/cast-items.md "H2-E038 items",
  // guide/animals-farm-site.md "H2-E038 cattle". Everything is OPT-IN (new names / fields): OBJ flame_jet; actor `burn`; strike pose
  // "burn" / "wand_aim*" / "wand_sweep" / "auto" with a weeder_wand (a flame burst, no melee); step `pole_hold`; crowd kill `burn`;
  // living crowd `mix` of non-zombie variants; animal crowd `species` / `coats` / `calves` / `bell` and behaviours bawl / drink / slam.
  // Hooks outside this block (one line each, inert without the new fields): mountShot (`OBJ.__e38pre`), the actor draw loop
  // (`A._burn`), drawCrowd (`K.burn`), crowdKills (`W.burn`), the crowd member specs (living mix, animal coats), drawAnimalCrowd (abeh).
  {
    const U_PER_M = 100 / 1.75; // rig units per metre (a person ≈ 100 units ≈ 1.75 m)
    const n2 = (v) => String(Math.round(v * 100) / 100), P = (p) => n2(p[0]) + "," + n2(p[1]), lerpP = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const mixC = (a, b, k) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16), c = (s) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k); return "#" + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1); };
    const fr = (seed) => (hash(String(seed)) % 1000) / 1000;
    const BURN_STYLES = ["crumple", "knees", "fwd", "back"];
    const burnStyle = (s, seed) => (s === "face" ? "fwd" : s && DOWN[s] ? s : BURN_STYLES[Math.floor(fr(seed) * 4)]);

    // ================= flames on a body (figure units, inside the figure group: they move, scale and mirror with it) =================
    // st = { k: flame strength 0..1, char: 0..1 (charcoal head + soot), smoke: 0..1 (thin smoulder wisps), t }
    const TONGUES = [["hip", 0, 1.0], ["mid", 0.4, 1.25], ["sh", 0.9, 1.1], ["head", 1.7, 1.15], ["h0", 2.5, 0.75], ["h1", 3.1, 0.8], ["k0", 3.7, 0.7], ["k1", 4.4, 0.65], ["sh2", 5.2, 0.9]];
    function burnFx(F, J, st) {
      if (!F._b38) {
        const g = el("g", {}, F.g), B = { g };
        B.glow = el("circle", { fill: "#ff9a3a", opacity: 0 }, g); B.glow2 = el("circle", { fill: "#ffcf5a", opacity: 0 }, g);
        B.soot = el("path", { fill: "none", stroke: "#2b2826", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, g);
        B.sootT = el("path", { fill: "none", stroke: "#2b2826", "stroke-linecap": "round", opacity: 0 }, g);
        B.smoke = Array.from({ length: 5 }, () => el("circle", { fill: "#2e2b2a", opacity: 0 }, g));
        B.T = TONGUES.map(() => ({ o: el("path", { fill: "#e8521c", stroke: "#5a1608", "stroke-width": 0.9, "stroke-linejoin": "round" }, g), m: el("path", { fill: "#f7962a" }, g), c: el("path", { fill: "#ffe27a" }, g) }));
        B.wisp = Array.from({ length: 3 }, () => el("path", { fill: "none", stroke: "#8d8a86", "stroke-width": 1.1, "stroke-linecap": "round", opacity: 0 }, g));
        B.head0 = F.headC ? F.headC.getAttribute("fill") : null;
        F._b38 = B;
      }
      const B = F._b38, k = st.k || 0, ch = st.char || 0, sm = st.smoke || 0, t = st.t || 0, sd = hash(F.id) % 97;
      if (F.g.lastChild !== B.g) F.g.appendChild(B.g); // stay on top of anything added later (puffs)
      if (B.head0 && F.headC) F.headC.setAttribute("fill", ch > 0.001 ? mixC(B.head0.length === 7 ? B.head0 : "#ffffff", "#47423e", Math.min(1, ch)) : B.head0);
      // soot over the body lines + clothes
      const lim = (a, b, c) => `M${P(a)} L${P(b)} L${P(c)}`;
      B.soot.setAttribute("d", ch > 0.01 ? [lim(J.foot[0], J.knee[0], J.hip), lim(J.foot[1], J.knee[1], J.hip), lim(J.hand[0], J.elbow[0], J.sh), lim(J.hand[1], J.elbow[1], J.sh)].join(" ") : "");
      B.soot.setAttribute("stroke-width", 4.2); B.soot.setAttribute("opacity", (0.6 * ch).toFixed(3));
      B.sootT.setAttribute("d", ch > 0.01 ? `M${P(J.hip)} L${P(J.neck)}` : ""); B.sootT.setAttribute("stroke-width", 7); B.sootT.setAttribute("opacity", (0.55 * ch).toFixed(3));
      const pt = { hip: J.hip, mid: lerpP(J.hip, J.sh, 0.5), sh: J.sh, sh2: lerpP(J.sh, J.neck, 0.5), head: [J.head.c[0], J.head.c[1] - 6], h0: J.hand[0], h1: J.hand[1], k0: J.knee[0], k1: J.knee[1] };
      const chest = pt.mid;
      B.glow.setAttribute("cx", n2(chest[0])); B.glow.setAttribute("cy", n2(chest[1] - 6)); B.glow.setAttribute("r", n2(30 + 4 * Math.sin(t * 9 + sd)));
      B.glow.setAttribute("opacity", (0.2 * k).toFixed(3)); B.glow2.setAttribute("cx", n2(chest[0])); B.glow2.setAttribute("cy", n2(chest[1] - 8)); B.glow2.setAttribute("r", 16); B.glow2.setAttribute("opacity", (0.18 * k).toFixed(3));
      TONGUES.forEach(([key, ph, hk], i) => {
        const T = B.T[i];
        if (k < 0.02) { T.o.setAttribute("d", ""); T.m.setAttribute("d", ""); T.c.setAttribute("d", ""); return; }
        const p = pt[key], fl = 0.75 + 0.25 * Math.sin(t * (9 + i) + ph + sd) + 0.12 * Math.sin(t * 23 + i * 2.1), h = (16 + 10 * hk) * k * fl, w = (4.2 + 2.2 * hk) * (0.6 + 0.4 * k);
        const sway = Math.sin(t * (5 + i * 0.7) + ph) * w * 0.7, b = [p[0], p[1] + 2];
        const tongue = (sc, hs) => { const ww = w * sc, hh = h * hs, tip = [b[0] + sway * hs - 1.5, b[1] - hh]; return `M${n2(b[0] - ww)},${n2(b[1])} C${n2(b[0] - ww * 1.3)},${n2(b[1] - hh * 0.45)} ${n2(tip[0] - ww * 0.5)},${n2(b[1] - hh * 0.7)} ${n2(tip[0])},${n2(tip[1])} C${n2(tip[0] + ww * 0.3)},${n2(b[1] - hh * 0.62)} ${n2(b[0] + ww * 1.3)},${n2(b[1] - hh * 0.42)} ${n2(b[0] + ww)},${n2(b[1])} C${n2(b[0] + ww * 0.6)},${n2(b[1] + ww * 0.7)} ${n2(b[0] - ww * 0.6)},${n2(b[1] + ww * 0.7)} ${n2(b[0] - ww)},${n2(b[1])} Z`; };
        T.o.setAttribute("d", tongue(1, 1)); T.m.setAttribute("d", tongue(0.62, 0.72)); T.c.setAttribute("d", tongue(0.3, 0.42));
      });
      // black smoke trailing up and back off the burning body
      B.smoke.forEach((c, i) => {
        const age = ((t * 0.9 + i / B.smoke.length + sd * 0.013) % 1 + 1) % 1, on = k * (1 - age) * Math.min(1, age * 5);
        c.setAttribute("cx", n2(J.head.c[0] - 10 - age * 36 + Math.sin(t + i) * 3)); c.setAttribute("cy", n2(J.head.c[1] - 12 - age * 60));
        c.setAttribute("r", n2(5 + age * 14)); c.setAttribute("opacity", (0.5 * on).toFixed(3));
      });
      // smoulder: thin grey wisps curling up off the darkened body
      B.wisp.forEach((w, i) => {
        if (sm < 0.02) { w.setAttribute("opacity", 0); return; }
        const p = [pt.mid, pt.hip, J.head.c][i], age = ((t * 0.35 + i * 0.33) % 1 + 1) % 1, x0 = p[0] + (i - 1) * 4, y0 = p[1] - 2, hh = 26 + age * 22, sw = 5 + 3 * Math.sin(t * 1.3 + i);
        w.setAttribute("d", `M${n2(x0)},${n2(y0)} C${n2(x0 + sw)},${n2(y0 - hh * 0.35)} ${n2(x0 - sw)},${n2(y0 - hh * 0.65)} ${n2(x0 + sw * 0.5)},${n2(y0 - hh)}`);
        w.setAttribute("opacity", (0.55 * sm * (1 - age * 0.6)).toFixed(3));
      });
    }
    // ================= M17 (fire pass 2026-11-19): a flame MANTLE on the body + the whole figure charred =================
    // st = burnLook + { age (s since catching), since (s since the fall) }. 15 F17 units sit on the bones (torso ×4, head, thigh / knee /
    // shin ×2, elbow / hand ×2), rise world-up (figure space = world up, only mirrored), lean back off a standing / running body, lie
    // long and low along a body on the ground, and share one layer set so they join into one burning mass with one outline. They catch
    // from the chest out (0.1 s per ring) and die from the hands and feet in. Char tints EVERY colour of the figure (clothes, hair,
    // headwear, the head) toward charcoal — ink lines stay ink — except what it holds; glowing specks pulse on the body after the fall
    // and die out over ≈ 12 s; a dark smoke column; an orange pool of light on the ground under it.
    const CHAR17 = "#2a2522";
    let B17N = 0;
    const hex6 = (v) => (typeof v !== "string" ? null : /^#[0-9a-f]{6}$/i.test(v) ? v : /^#[0-9a-f]{3}$/i.test(v) ? "#" + v[1] + v[1] + v[2] + v[2] + v[3] + v[3] : null);
    const lum = (h) => { const p = parseInt(h.slice(1), 16); return (0.299 * ((p >> 16) & 255) + 0.587 * ((p >> 8) & 255) + 0.114 * (p & 255)) / 255; };
    function charTint17(F, skip, ch) {
      const set1 = (c, a) => {
        const v = c.getAttribute(a); if (!v) return;
        const R = c.__c17 || (c.__c17 = {}); let rec = R[a];
        if (!rec || v !== rec.last) { const h = hex6(v); if (!h) { R[a] = null; return; } rec = R[a] = { o: h, ink: lum(h) < 0.14 }; }
        if (rec.ink) return;
        const nv = ch > 0.001 ? mixC(rec.o, CHAR17, Math.min(0.86, ch * 0.82)) : rec.o; if (nv !== v) c.setAttribute(a, nv); rec.last = nv;
      };
      const walk = (n) => { for (const c of n.children || []) { if (skip.includes(c)) continue; set1(c, "fill"); set1(c, "stroke"); if (c.children && c.children.length) walk(c); } };
      walk(F.g);
    }
    const pts17 = (J) => {
      const L = (a, b, u) => lerpP(a, b, u), out = [
        [L(J.hip, J.neck, 0.4), 44, 13, 0], [L(J.hip, J.neck, 0.08), 36, 12, 1], [L(J.hip, J.neck, 0.7), 40, 12, 1], [L(J.hip, J.neck, 0.96), 34, 10, 1], [[J.head.c[0], J.head.c[1] + 5], 32, 10.5, 2]];
      for (let i = 0; i < 2; i++) out.push([L(J.hip, J.knee[i], 0.55), 25, 8.5, 2], [J.knee[i], 22, 8, 2], [L(J.knee[i], J.foot[i], 0.55), 15, 6.5, 3], [J.elbow[i], 22, 7.5, 2], [J.hand[i], 17, 6, 3]);
      return out;
    };
    function burnFx17(F, J, st) {
      if (!F._b17) {
        const id = "b17_" + (hash(String(F.id)) % 1000000) + "_" + (++B17N), g = el("g", {}, F.g), defs = el("defs", {}, g), B = { g };
        const gr = el("radialGradient", { id: id + "gl" }, defs); el("stop", { offset: 0, "stop-color": "#ffae4a", "stop-opacity": 1 }, gr); el("stop", { offset: 1, "stop-color": "#ff6a1a", "stop-opacity": 0 }, gr);
        const sg = el("radialGradient", { id: id + "sm" }, defs); [[0, "#1c1917", 0.95], [0.6, "#24201d", 0.7], [1, "#2c2724", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, sg));
        B.gl = el("g", {}, null); F.g.insertBefore(B.gl, F.g.firstChild); // the pool of light on the ground, behind the body
        B.pool = el("ellipse", { fill: `url(#${id}gl)`, opacity: 0 }, B.gl);
        B.halo = el("ellipse", { fill: `url(#${id}gl)`, opacity: 0 }, g);
        B.smoke = Array.from({ length: 9 }, () => el("circle", { fill: `url(#${id}sm)`, opacity: 0 }, g));
        // ONE gradient for the whole mantle (user space, its top / bottom follow the flames each frame): per-unit gradients restarted
        // at every unit and stacked yellow bases over red tips — the body read as a pile of boxes
        const lgU = (gid, stops) => { const e = el("linearGradient", { id: gid, gradientUnits: "userSpaceOnUse", x1: 0, y1: -180, x2: 0, y2: 0 }, defs); stops.forEach(([of, c]) => el("stop", { offset: of, "stop-color": c }, e)); return e; };
        B.gO = lgU(id + "go", [[0, "#9e1f0c"], [0.3, "#d23c17"], [0.6, "#ef7224"], [1, "#ffac3a"]]); B.gM = lgU(id + "gm", [[0, "#f48a2c"], [0.45, "#ffb03a"], [1, "#ffd862"]]);
        const K = { ...F13.kit(defs, id), outer: `url(#${id}go)`, mid: `url(#${id}gm)` }, Ly = F17.layers(g, K), base = String(F.id);
        B.U = Array.from({ length: 15 }, (_, i) => ({ U: F17.unit(Ly, K), s: fr(base + "u" + i) }));
        B.speck = Array.from({ length: 8 }, () => el("circle", { fill: "#ff8a2a", opacity: 0 }, g));
        B.wisp = Array.from({ length: 3 }, () => el("path", { fill: "none", stroke: "#8d8a86", "stroke-width": 1.1, "stroke-linecap": "round", opacity: 0 }, g));
        F._b17 = B;
      }
      const B = F._b17, k = st.k || 0, ch = st.char || 0, sm = st.smoke || 0, t = st.t || 0, age = st.age ?? 9, since = st.since ?? -1, sd = hash(F.id) % 97;
      if (F.g.lastChild !== B.g) F.g.appendChild(B.g);
      if (F.g.firstChild !== B.gl) F.g.insertBefore(B.gl, F.g.firstChild);
      charTint17(F, [B.g, B.gl, F.propG, F.shadow], ch);
      const lying = J.head.c[1] > -38, P = pts17(J), sp = lying ? 0.04 : -0.16;
      let gTop = 1e9, gBot = -1e9;
      P.forEach(([p, h0, w0, ord], i) => {
        const T = B.U[i], ign = smooth(clamp((age - ord * 0.1) / 0.25, 0, 1)), ki = ign * (k >= 0.999 ? 1 : Math.pow(k, 1 + 0.5 * ord));
        if (ki < 0.03) { F17.hideU(T.U); return; }
        const hh = h0 * (lying ? 0.6 : 1) * ki * (0.72 + 0.5 * T.s), bw = w0 * (lying ? 1.05 : 1.1) * (0.6 + 0.4 * ki); // each unit its own height and lean: no saw-tooth
        const rb = lying ? 0.35 : 1.1, by = lying ? Math.min(p[1], -1) : p[1] - bw * 0.3; // a body on the ground: flames sit ON it (shallow bottoms, never below the ground line)
        F17.drawU(T.U, p[0] + (T.s - 0.5) * w0 * 0.6, by, bw, hh, t + i * 0.37 + sd, T.s, sp + (fr(String(T.s) + "l") - 0.5) * 0.36, 1, rb);
        gTop = Math.min(gTop, by - hh); gBot = Math.max(gBot, by + bw * rb * 0.75);
      });
      if (gBot > gTop) { const y1 = n2(gTop), y2 = n2(gBot + 2); B.gO.setAttribute("y1", y1); B.gO.setAttribute("y2", y2); B.gM.setAttribute("y1", n2(gTop + (gBot - gTop) * 0.25)); B.gM.setAttribute("y2", y2); }
      const mid = lerpP(J.hip, J.neck, 0.5), xs = P.map((q) => q[0][0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
      B.pool.setAttribute("cx", n2((x0 + x1) / 2)); B.pool.setAttribute("cy", -0.5); B.pool.setAttribute("rx", n2(Math.max(44, (x1 - x0) * 0.75 + 24))); B.pool.setAttribute("ry", 10);
      B.pool.setAttribute("opacity", n2(0.42 * k * (0.9 + 0.1 * Math.sin(t * 11 + sd))));
      B.halo.setAttribute("cx", n2(mid[0])); B.halo.setAttribute("cy", n2(mid[1] - 10)); B.halo.setAttribute("rx", n2(lying ? 60 : 38)); B.halo.setAttribute("ry", n2(lying ? 34 : 52)); B.halo.setAttribute("opacity", n2(0.26 * k));
      // the smoke column: off the shoulders of a standing body (trailing back), straight up off a lying one; thinner once the flames die
      const src = lying ? [mid[0], mid[1] - 8] : [J.neck[0], J.neck[1] - 12], smk = Math.max(k, 0.45 * sm);
      B.smoke.forEach((c, i) => {
        const age2 = ((t * 0.62 + i / B.smoke.length + sd * 0.013) % 1 + 1) % 1, on = smk * (1 - age2) * Math.min(1, age2 * 5);
        if (on < 0.01) { c.setAttribute("opacity", 0); return; }
        c.setAttribute("cx", n2(src[0] - (lying ? 6 : 36) * age2 + Math.sin(t * 1.3 + i) * 4)); c.setAttribute("cy", n2(src[1] - 6 - age2 * 130));
        c.setAttribute("r", n2((7 + age2 * 26) * (0.6 + 0.4 * smk))); c.setAttribute("opacity", n2(0.62 * on));
      });
      // glowing specks on the charred body after the fall, dying out
      const sk = since < 0 ? 0 : clamp(1 - (since - 4) / 8, 0, 1) * sm;
      B.speck.forEach((c, i) => {
        const p = P[(i * 2 + 1) % P.length][0], fl = 0.5 + 0.5 * Math.sin(t * (2.2 + i * 0.7) + i * 1.9 + sd);
        if (sk * fl < 0.03) { c.setAttribute("opacity", 0); return; }
        c.setAttribute("cx", n2(p[0] + ((i * 37) % 7) - 3)); c.setAttribute("cy", n2(p[1] - ((i * 13) % 5))); c.setAttribute("r", n2(1.2 + 0.6 * fl));
        c.setAttribute("fill", fl > 0.7 ? "#ffd666" : "#ff7a22"); c.setAttribute("opacity", n2(0.85 * sk * fl));
      });
      B.wisp.forEach((w, i) => {
        if (sm < 0.02) { w.setAttribute("opacity", 0); return; }
        const p = [mid, J.hip, J.head.c][i], a2 = ((t * 0.35 + i * 0.33) % 1 + 1) % 1, xw = p[0] + (i - 1) * 4, yw = p[1] - 2, hw = 26 + a2 * 22, swv = 5 + 3 * Math.sin(t * 1.3 + i);
        w.setAttribute("d", `M${n2(xw)},${n2(yw)} C${n2(xw + swv)},${n2(yw - hw * 0.35)} ${n2(xw - swv)},${n2(yw - hw * 0.65)} ${n2(xw + swv * 0.5)},${n2(yw - hw)}`);
        w.setAttribute("opacity", n2(0.55 * sm * (1 - a2 * 0.6)));
      });
    }
    const burnFxAny = (F, J, b, t) => { if (b.m17) { const L = burnLook(b, t); L.age = t - b.at; L.since = t - b.fall; burnFx17(F, J, L); } else burnFx(F, J, burnLook(b, t)); };
    // the burn's look at time t: { k, char, smoke } (at = catches, fall = drops; smoulder: wisps for the rest of the shot)
    function burnLook(b, t) {
      if (t < b.at) return { k: 0, char: 0, smoke: 0 };
      const up = smooth(clamp((t - b.at) / 0.3, 0, 1)), die = 1 - smooth(clamp((t - b.fall - 0.5) / 1.6, 0, 1));
      const k = up * (t < b.fall + 0.5 ? 1 : 0.12 + 0.88 * die) * (t > b.fall + 3.5 ? 1 - smooth(clamp((t - b.fall - 3.5) / 1.5, 0, 1)) : 1);
      const char = Math.min(1, 0.15 + 0.85 * smooth(clamp((t - b.at) / Math.max(0.6, b.fall - b.at + 0.8), 0, 1)));
      const smoke = b.smoulder === false ? 0 : smooth(clamp((t - b.fall - 0.8) / 1.2, 0, 1));
      return { k, char, smoke, t };
    }

    // ================= mount: burn strikes → flame jets + target burns; pole holds; actor burns → steps =================
    const BURN_POSES = new Set(["burn", "wand_aim", "wand_aim_low", "wand_aim_up", "wand_sweep"]);
    const heldAtT = (A, T, h) => { let p = h === 0 ? A.prop2 : A.prop; for (const r of (A.do || []).slice().sort((a, b) => a.t - b.t)) { if (r.t > T) break; if (h === 0 && r.prop2 !== undefined) p = r.prop2; if (h !== 0 && r.prop !== undefined) p = r.prop; } return (typeof p === "string" ? p : p && p.type) || null; };
    const hsOf = (S, A, T) => { const [x, y] = posBefore(A, T); return (A.s || scaleAt(S.plate, y, x)) * (A.spec.height || 1); };
    function addJet(S, o) { const g = el("g", {}, S.front); o._stage = S; S.objs.push({ o, g, E: OBJ.flame_jet.make(g, o, `${S.shot.id}fj${S.objs.length}`), sortable: false }); }
    function burnStrikes(S) {
      for (const A of S.list) {
        const steps = (A.do || []).filter((q) => q.strike && typeof q.strike === "object");
        for (const q of steps) {
          const K = q.strike, T = q.t, pose0 = K.pose || "burn";
          const wand = heldAtT(A, T, 1) === "weeder_wand";
          if (!(BURN_POSES.has(pose0) || (pose0 === "auto" && wand && !K.club))) continue;
          const keys = (K.targets || (K.target ? [K.target] : [])).filter((k) => S.actors[k]), n = Math.max(1, keys.length);
          const burst = K.burst ?? 0.5 + 0.25 * (n - 1);
          const [ax, ay] = posBefore(A, T), hs = hsOf(S, A, T);
          let pose = pose0, face = K.face;
          if (keys.length) {
            const B = S.actors[keys[0]], [bx, by] = posBefore(B, T), hb = hsOf(S, B, T);
            let Pb; try { Pb = poseOf(poseBefore(B, T)); } catch (e) { Pb = POSE.z_stand(); }
            const Jb = joints(Pb), lying = !!(Pb.rot || Pb.squashY) || Jb.head.c[1] > -30 || (B.do || []).some((r) => r.down && r.t < T);
            const dy = ((by + Jb.head.c[1] * hb) - (ay - 52 * hs)) / hs, dx = Math.abs(bx - ax) / hs;
            if (pose === "burn" || pose === "auto") pose = n >= 3 ? "wand_sweep" : H.MATRIX && H.MATRIX.wandPick ? H.MATRIX.wandPick(dx, dy, lying) : "wand_aim";
            if (face === undefined && Math.abs(bx - ax) > 2) face = Math.sign(bx - ax);
          } else if (pose === "burn" || pose === "auto") pose = "wand_aim";
          delete q.strike; q._burn38 = { pose, targets: keys, burst };
          const add = [{ t: Math.max(0, T - 0.22), pose, blend: 0.18, ...(face ? { face } : {}) }];
          const busy = (A.do || []).some((r) => r !== q && r.t > T && r.t < T + burst + 0.7 && (r.pose || r.go || r.strike || r.cycle));
          if (K.recover !== false && !busy) add.push({ t: T + burst + 0.2, pose: K.recover || "wand_ready", blend: 0.35 });
          A.do.push(...add);
          // the jet (one per burst); targets catch one after another across the burst
          addJet(S, { type: "flame_jet", actor: A.key, bursts: [[T, T + burst]], targets: keys, len: K.len, spread: K.spread, _auto: true });
          keys.forEach((k, i) => {
            const B = S.actors[k], w = { ...(K.burn || {}) }, b0 = B.burn && typeof B.burn === "object" ? B.burn : {};
            B.burn = { ...w, ...b0, at: b0.at ?? w.at ?? T + 0.08 + (n > 1 ? (i * burst) / n : 0) };
          });
        }
        // the wand swung as a club: a melee body blow measured at the wand's front (40 past the fist)
        for (const q of (A.do || []).filter((r) => r.strike && r.strike.pose === "auto" && r.strike.club && heldAtT(A, r.t, 1) === "weeder_wand")) q.strike = { ...q.strike, pose: "wand_club", wind: q.strike.wind || "wand_club_wind", weight: q.strike.weight || "heavy" }; // auto + club: true = the club
        for (const q of (A.do || []).filter((r) => r.strike && /^wand_club/.test(String(r.strike.pose)))) if (q.strike.tool === undefined) q.strike = { ...q.strike, tool: 40, vary: q.strike.vary ?? false };
      }
    }
    function poleHolds(S) {
      for (const A of S.list) {
        for (const q of (A.do || []).filter((r) => r.pole_hold)) {
          const P0 = q.pole_hold, B = S.actors[P0.target], T = q.t; if (!B) continue;
          const until = P0.until ?? T + 3, [hx, hy] = posBefore(A, T), hs = hsOf(S, A, T);
          let f = faceBefore(A, T); const [bx0] = posBefore(B, T); if (Math.abs(bx0 - hx) > 2) f = Math.sign(bx0 - hx);
          A.do.push({ t: Math.max(0, T - 0.3), pose: "catch_ready", face: f, blend: 0.2 }, { t: T, pose: "catch_hold", blend: 0.15 });
          if (P0.release !== false && !(A.do || []).some((r) => r.t > until && r.t < until + 0.6 && r.pose)) A.do.push({ t: until, pose: "catch_ready", blend: 0.3 });
          const bx = hx + f * 95 * hs, by = posBefore(B, T)[1];
          B.do = B.do || [];
          B.do.push({ t: T, go: { to: [bx, by], dur: 0.2, gait: "walk" }, face: -f }, { t: T + 0.2, cycle: { name: "z_strain", rate: 1.7 } });
          if (P0.until != null) B.do.push({ t: until, cycle: null, pose: B.spec.kind === "zombie" ? "z_stand" : "stand" });
          q._pole38 = { target: P0.target, until };
        }
      }
    }
    function burnActors(S) {
      for (const A of S.list) {
        const b = A.burn; if (!b || typeof b !== "object" || b.at == null) continue;
        const at = b.at, seed = A.key + ":" + at;
        let fall = typeof b.fall === "number" ? b.fall : at + 1.2 + 1.4 * fr(seed);
        fall = Math.min(Math.max(fall, at + 0.3), at + 10);
        A.do = A.do || [];
        const steps = [];
        const movingAt = (A.do || []).some((q) => q.go && q.t <= at && at < q.t + (q.go.dur || 1));
        const run = b.run || (movingAt ? { steps: 2, gait: "stagger" } : null); // caught on the move: it staggers on a couple of steps
        if (run) {
          const [x, y] = posBefore(A, at), f = faceBefore(A, at), hs = hsOf(S, A, at);
          const to = run.to || [x + f * (run.steps || 4) * 30 * hs, y];
          const stagger = run.gait === "stagger";
          steps.push({ t: at + 0.05, go: { to, dur: Math.max(0.3, fall - at - 0.05), gait: stagger ? "walk" : "run", cycle: stagger ? "burn_stagger" : "burn_run" } });
        } else steps.push({ t: at + 0.05, cycle: { name: "burn_flail", rate: 1.5 + 0.4 * fr(seed + "r") } });
        if (!(A.do || []).some((r) => r.down && r.t >= at - 0.01)) steps.push({ t: fall, down: { style: burnStyle(b.style, seed), dur: 0.9 } });
        A.do.push(...steps); A.do.sort((p, q) => p.t - q.t);
        Object.defineProperty(A, "_burn", { value: S.m17 ? { at, fall, smoulder: b.smoulder, m17: true } : { at, fall, smoulder: b.smoulder }, configurable: true });
      }
    }
    Object.defineProperty(OBJ, "__e38pre", { enumerable: false, value: (S) => {
      const any = S.list.some((A) => A.burn || (A.do || []).some((q) => q.pole_hold || (q.strike && typeof q.strike === "object" && (BURN_POSES.has(q.strike.pose) || q.strike.pose === "auto" || /^wand_club/.test(String(q.strike.pose))))));
      if (!any) return;
      burnStrikes(S); poleHolds(S); burnActors(S);
      for (const A of S.list) if (A.do) A.do.sort((p, q) => p.t - q.t);
    } });
    Object.defineProperty(OBJ, "__e38fx", { enumerable: false, value: (A, J, t) => burnFxAny(A.F, J, A._burn, t) });

    // ================= crowd kill `burn` =================
    // crowd kill { …, burn: true | { run?: px (along the way it faces; default: on as it was going, 0.6 × its height), fall?: s from
    // catching to dropping (1.2–2.6), style?, smoulder? } } — each member of the wave catches at its kill time, runs / staggers on, drops.
    Object.defineProperty(OBJ, "__e38burn", { enumerable: false, value: (W, out, pre) => {
      const o = W.burn === true ? {} : W.burn;
      out.forEach((e, i) => { if (e && e !== (pre && pre[i]) && !e.burn) out[i] = { ...e, burn: { ...o } }; });
    } });
    Object.defineProperty(OBJ, "__e38crowdBurn", { enumerable: false, value: (C, members, mi, m, K, tz, plate, z) => {
      const cs0 = crowdState(C, m, K.t), x0 = cs0.x, y0 = cs0.y, mvng = cs0.mv && cs0.mv.u > 0 && cs0.mv.u < 1;
      const f0 = mvng ? (cs0.mv.tx > cs0.mv.sx ? 1 : -1) : cs0.dir || m.face, ms = scaleAt(plate, y0, x0, C.ground) * (C.scale || 1), hs = ms * ((m.F.spec && m.F.spec.height) || 1);
      const bw = K.burn, seed = (m.ph * 977.31).toFixed(3), fd = bw.fall ?? 1.2 + 1.4 * fr(seed), runPx = bw.run ?? (mvng ? 60 : 24) * hs;
      const tau = tz - K.t, sty = burnStyle(bw.style || (K.style !== "mix" ? K.style : null), seed);
      let x = x0, J, ex = null;
      if (tau < fd) {
        const u = tau / fd; x = x0 + f0 * runPx * (1 - (1 - u) * (1 - u));
        const pose = runPx > 4 ? CYCLE.burn_run(Math.abs(x - x0) / (30 * hs) + m.ph) : CYCLE.burn_flail(tau * 1.6 + m.ph);
        J = joints(pose);
      } else {
        x = x0 + f0 * runPx;
        J = downJ(sty, tau - fd, joints(z ? POSE.z_stand() : POSE.stand()), 0.9); ex = downExpr(tau - fd, 0.9);
      }
      m.cy = y0;
      draw(m.F, { x, y: y0, s: ms, face: f0, joints: J, expr: z ? "zombie" : "scared", exprOver: ex, t: tz, noShadow: false });
      burnFxAny(m.F, J, C._m17 ? { at: K.t, fall: K.t + fd, smoulder: bw.smoulder, m17: true } : { at: K.t, fall: K.t + fd, smoulder: bw.smoulder }, tz);
      if (m.F._puff) bodyPuff(m.F, null, -1, false);
      return true;
    } });

    // ================= flame_jet =================
    // { type: "flame_jet", actor, bursts: [[t0, t1], …] | at + until, len? (m, 4), spread? (deg half-angle, 10), sweep?: [deg0, deg1]
    //   (swung across each burst; a written jet without targets), targets?: [key…] (aimed at their chests, swept across them in order),
    //   aim?: [x, y], dry?: { at, cough?: [t…], gurgle?: true, last?: t }, smoke?: true, glow?: true, color?, front?: true }
    OBJ.flame_jet = {
      make(g, o, id) {
        const E = { G: el("g", { opacity: 0 }, g) };
        E.glowG = el("ellipse", { fill: "#ff8a2a", opacity: 0 }, E.G); E.glowN = el("ellipse", { fill: "#ffb347", opacity: 0 }, E.G);
        E.smoke = Array.from({ length: 12 }, () => el("circle", { fill: "#2e2b2a", opacity: 0 }, E.G));
        E.outer = el("path", { fill: o.color || "#e8521c", stroke: "#5a1608", "stroke-linejoin": "round" }, E.G);
        E.mid = el("path", { fill: "#f7962a" }, E.G); E.core = el("path", { fill: "#ffe27a" }, E.G);
        E.puffs = Array.from({ length: 9 }, () => el("path", { fill: "#f26a1e", stroke: "#5a1608", "stroke-linejoin": "round" }, E.G));
        E.ball = Array.from({ length: 4 }, (_, i) => el("circle", { fill: ["#e8521c", "#f7962a", "#f26a1e", "#ffe27a"][i], stroke: i < 3 ? "#5a1608" : "none" }, E.G));
        E.cough = Array.from({ length: 4 }, () => el("circle", { fill: "#f7962a", stroke: "#5a1608", opacity: 0 }, E.G));
        if (o._stage && o._stage.m17) { // M17: tongues licking up off the stream + a rolling bloom at its end (F17 units), puffs without outlines
          E.m17 = true; const d = el("defs", {}, E.G), K = F13.kit(d, id + "j17"), L = F17.layers(E.G, K);
          E.lick = Array.from({ length: 7 }, (_, i) => ({ U: F17.unit(L, K), s: fr(id + "lk" + i) }));
          E.bloom = Array.from({ length: 3 }, (_, i) => ({ U: F17.unit(L, K), s: fr(id + "bl" + i) }));
          E.puffs.forEach((p) => { p.setAttribute("stroke", "none"); p.setAttribute("fill", "#f7962a"); });
        }
        return E;
      },
      draw(E, o, t, on, S) {
        const hide = () => E.G.setAttribute("opacity", 0);
        const A = S.actors[o.actor];
        if (!on || !A || !A.J || !A.cur || A.cur.hidden) return hide();
        const pr = A.cur.prop ? (typeof A.cur.prop === "string" ? { type: A.cur.prop, hand: 1 } : A.cur.prop) : null, m = pr && H.gunMuzzle(A.J, pr);
        if (!m) return hide();
        const hs = (A.cur.rideS || A.cur.sNow) * (A.spec.height || 1), f = A.cur.face || 1;
        const P0 = [A.cur.x + f * m.p[0] * hs, A.cur.y + m.p[1] * hs], ang = (f > 0 ? m.ang : 180 - m.ang) * D2R;
        const L = (o.len ?? 4) * U_PER_M * hs, spread = ((o.spread ?? 9) * Math.PI) / 180;
        const bursts = (o.bursts || (o.at != null ? [[o.at, o.until ?? o.at + 1]] : [])).map((b) => [b[0], b[1]]);
        const D = o.dry;
        if (D && D.at != null) for (const b of bursts) if (b[1] > D.at) b[1] = Math.max(b[0], D.at);
        // the burst at t (+ a 0.3 s detached tail after it ends); dry coughs / the last tongue
        let cur = null;
        for (const [a, b] of bursts) if (t >= a && t < b + 0.3) { cur = { a, b, lenK: 1 }; break; }
        if (!cur && D && D.last != null && t >= D.last && t < D.last + 0.55 + 0.3) cur = { a: D.last, b: D.last + 0.55, lenK: 0.75, last: true };
        const coughs = D ? (D.cough || []).filter((c) => t >= c && t < c + 0.2) : [];
        const gurg = D && D.gurgle && t > D.at && (D.last == null || t < D.last);
        E.G.setAttribute("opacity", 1);
        // coughs: short broken puffs at the nozzle
        E.cough.forEach((c, i) => {
          const tc = coughs[0], u = tc != null ? (t - tc) / 0.2 : -1, g2 = gurg && !coughs.length && Math.sin(t * 31 + i * 2) > 0.6;
          if (u < 0 && !g2) { c.setAttribute("opacity", 0); return; }
          const d = (u >= 0 ? (0.06 + 0.07 * i + 0.25 * u) : 0.02 + 0.015 * i) * L, r = (u >= 0 ? 5 + 5 * u : 2.4) * hs * (1 - 0.15 * i);
          c.setAttribute("cx", n2(P0[0] + Math.cos(ang) * d)); c.setAttribute("cy", n2(P0[1] + Math.sin(ang) * d - (u >= 0 ? u * 6 * hs : 0)));
          c.setAttribute("r", n2(Math.max(0.5, r))); c.setAttribute("stroke-width", n2(0.8 * hs)); c.setAttribute("opacity", n2(u >= 0 ? 1 - u : 0.8));
        });
        const smokeOnly = !cur;
        if (!cur) { E.outer.setAttribute("d", ""); E.mid.setAttribute("d", ""); E.core.setAttribute("d", ""); E.puffs.forEach((p) => p.setAttribute("d", "")); E.ball.forEach((b) => b.setAttribute("opacity", 0)); E.glowG.setAttribute("opacity", 0); E.glowN.setAttribute("opacity", 0); }
        if (!cur && E.m17) [...E.lick, ...E.bloom].forEach((q) => F17.hideU(q.U));
        // the path: from the tip along the wand, bending onto the target(s); else straight (+ sweep), the end lifting a little
        let P1, Cc;
        if (cur) {
          const ub = clamp((t - cur.a) / Math.max(0.05, cur.b - cur.a), 0, 1), dir = [Math.cos(ang), Math.sin(ang)];
          const tk = (o.targets || []).map((k) => S.actors[k]).filter((B) => B && B.cur && !B.cur.hidden && B.J);
          let aimP = o.aim || null;
          if (tk.length) {
            const pts = tk.map((B) => { const hb = (B.cur.rideS || B.cur.sNow) * (B.spec.height || 1), c = B.J.hip && B.J.sh ? lerpP(B.J.hip, B.J.sh, 0.6) : [0, -62]; return [B.cur.x + (B.cur.face || 1) * c[0] * hb, B.cur.y + c[1] * hb]; });
            const ft = pts.length === 1 ? 0 : ub * (pts.length - 1), i0 = Math.min(pts.length - 1, Math.floor(ft)), i1 = Math.min(pts.length - 1, i0 + 1), fu = smooth(ft - i0);
            aimP = [lerp(pts[i0][0], pts[i1][0], fu), lerp(pts[i0][1], pts[i1][1], fu)];
          }
          if (aimP) {
            const dx = aimP[0] - P0[0], dy = aimP[1] - P0[1], dd = Math.hypot(dx, dy) || 1, Lt = Math.min(L, dd * 1.12);
            P1 = [P0[0] + (dx / dd) * Lt, P0[1] + (dy / dd) * Lt - 0.04 * Lt]; Cc = [P0[0] + dir[0] * Lt * 0.45, P0[1] + dir[1] * Lt * 0.45];
          } else {
            const sw = o.sweep ? (lerp(o.sweep[0], o.sweep[1], smooth(ub)) * Math.PI) / 180 : 0, a2 = ang + sw * f, Lb = L * cur.lenK;
            P1 = [P0[0] + Math.cos(a2) * Lb, P0[1] + Math.sin(a2) * Lb - 0.1 * Lb]; Cc = [P0[0] + Math.cos(a2) * Lb * 0.5, P0[1] + Math.sin(a2) * Lb * 0.5];
          }
          const grow = smooth(clamp((t - cur.a) / 0.14, 0, 1)), tail = smooth(clamp((t - cur.b) / 0.3, 0, 1));
          const at = (s) => [(1 - s) * (1 - s) * P0[0] + 2 * (1 - s) * s * Cc[0] + s * s * P1[0], (1 - s) * (1 - s) * P0[1] + 2 * (1 - s) * s * Cc[1] + s * s * P1[1]];
          const Lc = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), w0 = 2.4 * hs, w1 = E.m17 ? Math.max(w0 * 2.4, Math.tan(spread) * Lc * 0.6) : Math.max(w0 * 2, Math.tan(spread) * Lc * 0.6);
          const width = (s) => w0 + (w1 - w0) * Math.pow(s, 0.8);
          const band = (sc, s0, s1) => {
            const n = 16, Lf = [], Rt = [];
            for (let i = 0; i <= n; i++) {
              const s = s0 + (s1 - s0) * (i / n), p = at(s), q = at(Math.min(1, s + 0.02)), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l;
              const w = width(s) * sc * (1 + 0.16 * Math.sin(t * 34 + s * 13) + 0.08 * Math.sin(t * 53 + s * 29)), wob = 0.12 * width(s) * Math.sin(t * 21 + s * 9);
              Lf.push([p[0] + nx * (w + wob), p[1] + ny * (w + wob)]); Rt.push([p[0] - nx * (w - wob), p[1] - ny * (w - wob)]);
            }
            return "M" + Lf.map((p) => `${n2(p[0])},${n2(p[1])}`).join(" L") + " L" + Rt.reverse().map((p) => `${n2(p[0])},${n2(p[1])}`).join(" L") + " Z";
          };
          const s0 = tail, s1 = Math.max(s0 + 0.001, grow);
          E.outer.setAttribute("d", s1 - s0 > 0.02 ? band(1, s0, s1) : ""); E.outer.setAttribute("stroke-width", n2(Math.max(0.8, 1.1 * hs)));
          E.mid.setAttribute("d", s1 - s0 > 0.02 ? band(0.62, s0, Math.max(s0, s1 - 0.03)) : ""); E.core.setAttribute("d", s1 - s0 > 0.05 ? band(0.28, s0, Math.min(s1, s0 + (s1 - s0) * 0.75)) : "");
          // rolling tongues flowing out along the stream
          E.puffs.forEach((p, i) => {
            const s = s0 + (s1 - s0) * (((t * 2.6 + i / E.puffs.length) % 1)), c = at(s), r = width(s) * (0.55 + 0.25 * Math.sin(i * 1.7 + t * 9));
            if (s1 - s0 < 0.05) { p.setAttribute("d", ""); return; }
            const rx = r * (1.15 + 0.15 * Math.sin(t * 7 + i)), ry = r * 0.72;
            p.setAttribute("d", `M${n2(c[0] - rx)},${n2(c[1])} A${n2(rx)},${n2(ry)} 0 1,0 ${n2(c[0] + rx)},${n2(c[1])} A${n2(rx)},${n2(ry)} 0 1,0 ${n2(c[0] - rx)},${n2(c[1])} Z`); p.setAttribute("stroke-width", n2(Math.max(0.6, 0.8 * hs)));
          });
          // the ball of flame rolling at the end (once the front has arrived)
          const bk = grow >= 0.98 && tail < 0.9 ? 1 - tail : 0;
          E.ball.forEach((b, i) => {
            const a = t * 5 + i * 1.9, r = w1 * (0.78 - 0.14 * i) * (0.9 + 0.12 * Math.sin(t * 17 + i)), off = w1 * 0.28;
            b.setAttribute("cx", n2(P1[0] + Math.cos(a) * off * (i < 3 ? 1 : 0.2))); b.setAttribute("cy", n2(P1[1] + Math.sin(a) * off * 0.6 - (i === 3 ? w1 * 0.1 : 0)));
            b.setAttribute("r", n2(Math.max(0.5, i === 3 ? r * 0.55 : r))); b.setAttribute("stroke-width", n2(Math.max(0.6, hs))); b.setAttribute("opacity", n2(E.m17 ? 0 : bk));
          });
          if (o.glow !== false) {
            const mx = (P0[0] + P1[0]) / 2, gy = Math.max(A.cur.y, (P0[1] + P1[1]) / 2);
            E.glowG.setAttribute("cx", n2(mx)); E.glowG.setAttribute("cy", n2(gy)); E.glowG.setAttribute("rx", n2(Lc * 0.55 + 20 * hs)); E.glowG.setAttribute("ry", n2(Lc * 0.1 + 8 * hs));
            E.glowG.setAttribute("opacity", n2(0.15 * grow * (1 - tail) * (0.9 + 0.1 * Math.sin(t * 13))));
            E.glowN.setAttribute("cx", n2(P1[0])); E.glowN.setAttribute("cy", n2(P1[1])); E.glowN.setAttribute("rx", n2(w1 * 2)); E.glowN.setAttribute("ry", n2(w1 * 1.6)); E.glowN.setAttribute("opacity", n2(0.18 * bk));
          }
          if (E.m17) { // M17: tongues licking up off the stream's top edge (fire rises) + a bloom of flame rolling up at its end
            const run = s1 - s0;
            E.lick.forEach((q, i) => {
              const s = s0 + run * (0.28 + 0.11 * i), c = at(s), wd = width(s);
              if (run < 0.1) { F17.hideU(q.U); return; }
              F17.drawU(q.U, c[0], c[1] - wd * 0.3, wd * 0.42, wd * (0.85 + 0.35 * Math.sin(t * 6 + i * 1.7)) * Math.min(1, run * 3) * (0.4 + 0.6 * (0.28 + 0.11 * i)) * (1 - tail), t + i * 0.29, q.s, -0.2 * f, 1);
            });
            E.bloom.forEach((q, i) => {
              if (bk < 0.02) { F17.hideU(q.U); return; }
              F17.drawU(q.U, P1[0] + (i - 1) * w1 * 0.55, P1[1] + w1 * 0.45, w1 * 0.62, w1 * [2.5, 1.9, 1.6][i] * bk, t + i * 0.43, q.s, 0.1 * f, 1);
            });
          }
          E._lastEnd = P1; E._lastW = w1;
        }
        // black smoke off the burning end (on during a burst, rising away for 1.5 s after)
        const lastB = bursts.filter((b) => b[0] <= t).pop(), endT = lastB ? lastB[1] : null, emit = cur ? 1 : endT != null ? 1 - clamp((t - endT) / 1.5, 0, 1) : 0;
        const SP = E._lastEnd;
        E.smoke.forEach((c, i) => {
          if (o.smoke === false || !SP || emit <= 0.01) { c.setAttribute("opacity", 0); return; }
          const age = ((t * 0.8 + i / E.smoke.length) % 1 + 1) % 1, r = ((E._lastW || 10) * 0.6 + age * 22 * hs);
          c.setAttribute("cx", n2(SP[0] - f * age * 30 * hs + Math.sin(t + i) * 4 * hs)); c.setAttribute("cy", n2(SP[1] - age * 110 * hs)); c.setAttribute("r", n2(r));
          c.setAttribute("opacity", n2(0.36 * emit * (1 - age) * Math.min(1, age * 4)));
        });
        if (smokeOnly && emit <= 0.01 && !coughs.length && !gurg) hide();
      },
    };

    // ================= crowds: living mixes, animal coats + behaviours =================
    // a NON-zombie crowd with `mix` naming a world mix of living variants (every one kind != "zombie": W01 `show_living`) picks its
    // members from it (white heads); any other mix on a living crowd is ignored as before
    Object.defineProperty(OBJ, "__e38liveMix", { enumerable: false, value: (C, world, cast, r, i) => {
      const mix = world && world.crowd_mix && world.crowd_mix[C.mix];
      if (!mix || !mix.length || !mix.every((v) => world.variants[v] && world.variants[v].kind && world.variants[v].kind !== "zombie")) return null;
      const v = mix[Math.floor(r() * mix.length)];
      return { ...resolve(cast, v, world), id: `${v}#l${i}` };
    } });
    if (CARRY && CARRY.pitchfork && !CARRY.fork_hay) CARRY.fork_hay = CARRY.pitchfork;
  }
  // ---- H2-E038 engine pass A END (stage)
  // ---- H2-E038 engine pass B (set pieces, 2026-11-20) — guides: set-pieces.md "H2-E038 set pieces" (bonfire, embers, carry_fire,
  // path_fire, fog_bank, big_wheel, wind_wheel, hand_pump, conveyor, grain_funnel, grain_sink, wire_fence, wind_ripple, crowd kill `sink`,
  // crowd phases `paths` / `heave`, crowd `follow` on an actor), animals-farm-site.md "H2-E038 set pieces: herds, pens, troughs" (stampede,
  // crowd kill `trample`, gate_row, hurdles, trough, flies). Everything is OPT-IN (new names / fields): a shot without them is built and
  // drawn exactly as before. Hooks outside this block (one line each, inert without the new fields): crowdKills (`W.trample || W.sink` →
  // OBJ.__e38bKills) and crowdState (`C._st38`: set only on a crowd with a `paths` / `heave` phase).
  {
    const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), r2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString(), r3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const pp = (p) => r1(p[0]) + "," + r1(p[1]);
    const polyD = (P) => (P && P.length ? "M" + P.map(pp).join(" L") + " Z" : "");
    const lineD = (P) => (P && P.length ? "M" + P.map(pp).join(" L") : "");
    const kv = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : typeof k === "boolean" ? (k ? 1 : 0) : keyAt(k, t, d0));
    const onR = (k, t) => k === true || (Array.isArray(k) && k.some((w) => Array.isArray(w) && t >= w[0] && t < (w[1] ?? 1e9)));
    const hid = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
    const UM = 100 / 1.75; // figure units per metre (a person = 100 units ≈ 1.75 m)
    const rf = (s) => (hash(String(s)) % 10007) / 10007;
    const SHUT = { eyes: "closed", mouth: "none", noBlink: true };
    const sidB = (id, s) => String(id || "e38b").replace(/[^a-zA-Z0-9_-]/g, "") + s;
    const kpAt = (S, x, y) => scaleAt(S.plate, y, x) * UM; // stage px per metre at a foot point
    if (!OBJ.__l38b) Object.defineProperty(OBJ, "__l38b", { value: { make: () => ({}), draw: () => {} }, enumerable: false });
    const layerB = (S, z) => { const o = { type: "__l38b", z: z ?? 0 }, g = el("g", {}, null); S.objs.push({ o, g, E: {}, sortable: true }); return { g, o }; };
    // an object drawn with the actors (sorted at `z` / its foot y) unless `layer: "back"` | `front: true`
    const solidL = (S, g, o, z) => (o.layer === "back" || o.front || !S ? { g, o: { z: 0 } } : layerB(S, z));
    const vis = (G, on) => G.setAttribute("opacity", on ? 1 : 0);

    // ---- ground metric: stage point <-> ground metres (X across, Z depth) from the plate's ground line (pinhole, focal f px).
    // A level ground (a flat side-on stage: no size change with y) keeps screen y as the depth, scaled so 1 unit ≈ 1 m of depth band.
    function gMetric(S, x, y, f) {
      const [a, b] = groundFor(S.plate, clamp(x, 0, 1919), clamp(y, 0, 1079)), k = (b[1] - a[1]) / ((b[0] - a[0]) || 1), flat = Math.abs(k) < 0.02;
      const hAt = (yy) => Math.max(2, a[1] + k * (yy - a[0])), kp0 = hAt(y) / 1.75;
      return {
        flat,
        toG: (px, py) => { const kp = hAt(py) / 1.75; return flat ? [(px - 960) / kp, py / (kp0 * 0.3)] : [(px - 960) / kp, f / kp]; },
        toS: (X, Z) => {
          if (flat) { const yy = Z * kp0 * 0.3, kp = hAt(yy) / 1.75; return [960 + X * kp, yy, hAt(yy) / 100]; }
          const kp = f / Math.max(0.3, Z), h = kp * 1.75, yy = a[0] + (h - a[1]) / k; return [960 + X * kp, yy, h / 100];
        },
      };
    }

    // ================================================================ (1) stampede — a herd galloping along a ground path, any view
    // { type: "stampede", id, path: [[x, y], …] (the run's centre line on the ground, start → end; past the end they run on straight),
    //   at? (0: the front leaves path[0]), speed? (m/s, 9 — a gallop; ramps up over `ramp` 0.8 s) | keys?: [[t, metres]] (the front's
    //   distance along the path), len? (m, 24: nose of the first to tail of the last), width? (m, 5: across), n? (30), species? ("cow"),
    //   coats? (["red", "black", "white", "pied"] — pass A names), polled?: true (no horns), hit? (m, 1.1: contact radius for `trample`),
    //   focal? (1800 px), dust? (1), scale? (1), until?, seed? }
    // Each beast is drawn by the view its run has on the screen: across → the rig's side-view animal at a gallop; toward the camera →
    // a code FRONT view (head low, horns, ears, the forelegs pumping); away → a code BACK view (rump, tail, hind legs kicking up dust).
    // Members leave the path start one after another (`len` deep) and are sorted with the actors by their feet. Points: `front`, `tail`.
    // Crowd kill `{ trample: "<stampede id>" }` (below) knocks the dead in its way flying / under the hooves.
    const STP_COAT = (spec) => { const pied = !!(spec.look && spec.look.patches); const base = spec.species === "sheep" ? "#ece6d6" : "#7a4a2e"; return { body: spec.color || (pied ? "#f2efe6" : base), head: spec.headColor || spec.color || (pied ? "#f2efe6" : base), pied }; };
    function stpPrep(o, S) {
      if (o._stp && o._stp.S === S) return o._stp;
      const P = o.path && o.path.length > 1 ? o.path : [[200, 900], [1700, 900]], f = o.focal ?? 1800, GM = gMetric(S, P[0][0], P[0][1], f);
      const W = P.map((p) => GM.toG(p[0], p[1])), cum = [0];
      for (let i = 1; i < W.length; i++) cum.push(cum[i - 1] + Math.hypot(W[i][0] - W[i - 1][0], W[i][1] - W[i - 1][1]));
      return hid(o, "_stp", { S, GM, W, cum, L: cum[cum.length - 1] });
    }
    function stpAt(T, d) {
      const W = T.W, c = T.cum; let i = 0; while (i < W.length - 2 && d > c[i + 1]) i++;
      const a = W[i], b = W[i + 1], L = (c[i + 1] - c[i]) || 1e-6, u = (d - c[i]) / L, dir = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      return { p: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], dir };
    }
    const stpFront = (o, t) => { if (o.keys) return keyAt(o.keys, t, 0); const tau = t - (o.at ?? 0), v = o.speed ?? 9, rp = o.ramp ?? 0.8; if (tau <= 0) return 0; return tau < rp ? (v * tau * tau) / (2 * rp) : v * (tau - rp / 2); };
    function stpMember(o, T, M, t) {
      if (o.until != null && t >= o.until) return null;
      const D = stpFront(o, t), d = D * M.sp - M.back; if (d < 0) return null;
      const A = stpAt(T, d), nx = -A.dir[1], nz = A.dir[0], G = [A.p[0] + nx * M.lat, A.p[1] + nz * M.lat], s0 = T.GM.toS(G[0], G[1]);
      const B = stpAt(T, d + 0.6), s1 = T.GM.toS(B.p[0] + nx * M.lat, B.p[1] + nz * M.lat);
      if (![s0[0], s0[1], s0[2], s1[0], s1[1]].every(Number.isFinite)) return null;
      return { x: s0[0], y: s0[1], s: s0[2] * (o.scale || 1), dx: s1[0] - s0[0], dy: s1[1] - s0[1], d, g: G, dir: A.dir };
    }
    OBJ.stampede = {
      make(g, o, id) {
        const S = o._stage, n = o.n ?? 30, r = rng(hash("stp:" + (o.seed ?? id))), E = { M: [] };
        if (!S) return E;
        for (let i = 0; i < n; i++) {
          let spec = { kind: "animal", species: o.species || "cow", id: `stp${sidB(id, "")}_${i}` };
          if (H.E038 && spec.species !== "sheep") spec = H.E038.crowdSpec({ coats: o.coats || ["red", "black", "white", "pied"], seed: o.seed ?? 0 }, i, spec);
          const M = { back: r() * (o.len ?? 24), lat: (r() - 0.5) * (o.width ?? 5), ph: r(), sp: 0.94 + r() * 0.12, spec, col: STP_COAT(spec) };
          M.L = layerB(S, 0);
          M.dust = [0, 1, 2].map(() => el("ellipse", { fill: "#cbbd9b", opacity: 0 }, M.L.g));
          M.side = el("g", {}, M.L.g); M.F = figure(M.side, spec, { tag: `:stp${sidB(id, "")}:${i}` });
          const fv = (M.fv = el("g", { opacity: 0 }, M.L.g)), c = M.col, horn = !o.polled && spec.species !== "calf" && spec.species !== "sheep";
          const leg = () => ({ i: el("path", { fill: "none", stroke: INK, "stroke-width": 7.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, fv), c: el("path", { fill: "none", stroke: c.body, "stroke-width": 4.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, fv) });
          M.legB = leg(); M.body = el("path", { fill: c.body, stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round" }, fv);
          M.patch = el("path", { fill: "#232323", opacity: c.pied ? 1 : 0 }, fv); M.tail = el("path", { fill: "none", stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round" }, fv);
          M.tuft = el("ellipse", { fill: "#2a2420", stroke: INK, "stroke-width": 1 }, fv); M.legF = leg();
          M.ears = el("path", { fill: c.head, stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, fv);
          M.hornI = el("path", { fill: "none", stroke: INK, "stroke-width": horn ? 4.4 : 0, "stroke-linecap": "round" }, fv); M.horn = el("path", { fill: "none", stroke: "#efe6cc", "stroke-width": horn ? 2.2 : 0, "stroke-linecap": "round" }, fv);
          M.head = el("path", { fill: c.head, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, fv);
          M.blaze = el("path", { fill: "#f2efe6", opacity: !c.pied && spec.species === "cow" && c.body !== "#f2efe6" ? 1 : 0 }, fv);
          M.muz = el("ellipse", { fill: c.body === "#232323" ? "#4a3a36" : "#d9a796", stroke: INK, "stroke-width": 1.3 }, fv);
          M.dots = el("path", { fill: INK }, fv);
          E.M.push(M);
        }
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; if (!S || !E.M) return;
        if (S.m18 && OBJ.__m18A) return OBJ.__m18A.stpDraw(E, o, t, on, S, { stpPrep, stpMember, vis, layerB }); // motion 18 pass A: the herd at a real gallop (head low, bob, varied, 3/4 views)
        const T = stpPrep(o, S), dk = o.dust ?? 1;
        for (const M of E.M) {
          const q = on || t >= (o.at ?? 0) ? stpMember(o, T, M, t) : null;
          if (!q) { vis(M.L.g, false); M.L.o.z = -1e4; continue; }
          vis(M.L.g, true); M.L.o.z = q.y;
          const depth = Math.abs(q.dy) > 1.1 * Math.abs(q.dx), toward = q.dy > 0, ph = q.d / 2.6 + M.ph, phi = ph * 2 * Math.PI;
          if (!depth || T.GM.flat) {
            vis(M.side, true); vis(M.fv, false);
            const kit = H.animalKit(M.spec.species), sp = kit.sp, cyc = kit.cycle("run", true) ? "run" : "trot";
            draw(M.F, { x: q.x, y: q.y, s: q.s, face: q.dx >= 0 ? 1 : -1, pose: kit.cycle(cyc)(q.d * UM * q.s / (sp.stride * q.s * 2.5) + M.ph), t: t + M.ph, noShadow: false });
          } else {
            vis(M.side, false); vis(M.fv, true);
            M.fv.setAttribute("transform", `translate(${r1(q.x)},${r1(q.y)}) scale(${r3(q.s)})`);
            const bob = -2.5 * Math.abs(Math.sin(phi)), lg = (L, d) => { L.i.setAttribute("d", d); L.c.setAttribute("d", d); };
            if (toward) {
              const hn = 2.5 * Math.sin(phi), y0 = bob + hn;
              lg(M.legB, [0, 1].map((i) => { const sx = i ? 1 : -1, l = 6 * Math.max(0, Math.sin(phi + i * Math.PI + 1.2)); return `M${sx * 10},${r1(-40 + bob)} L${sx * 11},${r1(-2 - l)}`; }).join(" "));
              lg(M.legF, [0, 1].map((i) => { const sx = i ? 1 : -1, l = 13 * Math.max(0, Math.sin(phi + i * Math.PI)); return `M${sx * 8},${r1(-36 + bob)} L${r1(sx * 9.5)},${r1(-20 - l * 0.6 + bob * 0.5)} L${r1(sx * 8.5)},${r1(-l)}`; }).join(" "));
              M.body.setAttribute("d", `M-20,${r1(-50 + bob)} a20,16.5 0 1,0 40,0 a20,16.5 0 1,0 -40,0 Z`);
              M.patch.setAttribute("d", `M3,${r1(-58 + bob)} a8,6 0 1,0 16,0 a8,6 0 1,0 -16,0 Z`);
              M.tail.setAttribute("d", ""); M.tuft.setAttribute("rx", 0); M.tuft.setAttribute("ry", 0);
              M.ears.setAttribute("d", [-1, 1].map((sx) => `M${sx * 9},${r1(-60 + y0)} Q${sx * 16},${r1(-63.5 + y0)} ${sx * 21},${r1(-58 + y0)} Q${sx * 15},${r1(-55.5 + y0)} ${sx * 9},${r1(-57 + y0)} Z`).join(" "));
              const hd = [-1, 1].map((sx) => `M${sx * 7},${r1(-64 + y0)} Q${sx * 14},${r1(-66 + y0)} ${sx * 16},${r1(-73 + y0)}`).join(" "); M.hornI.setAttribute("d", hd); M.horn.setAttribute("d", hd);
              M.head.setAttribute("d", `M-9.5,${r1(-63 + y0)} C-11,${r1(-50 + y0)} -7.5,${r1(-35 + y0)} -6.5,${r1(-28 + y0)} C-5,${r1(-22 + y0)} 5,${r1(-22 + y0)} 6.5,${r1(-28 + y0)} C7.5,${r1(-35 + y0)} 11,${r1(-50 + y0)} 9.5,${r1(-63 + y0)} C5,${r1(-66.5 + y0)} -5,${r1(-66.5 + y0)} -9.5,${r1(-63 + y0)} Z`);
              M.blaze.setAttribute("d", `M-3,${r1(-63 + y0)} L3,${r1(-63 + y0)} L1.8,${r1(-36 + y0)} L-1.8,${r1(-36 + y0)} Z`);
              M.muz.setAttribute("cx", 0); M.muz.setAttribute("cy", r1(-27 + y0)); M.muz.setAttribute("rx", 6.8); M.muz.setAttribute("ry", 4.2);
              M.dots.setAttribute("d", `M-7.3,${r1(-52 + y0)} a1.7,1.7 0 1,0 3.4,0 a1.7,1.7 0 1,0 -3.4,0 M3.9,${r1(-52 + y0)} a1.7,1.7 0 1,0 3.4,0 a1.7,1.7 0 1,0 -3.4,0 M-3.7,${r1(-26.5 + y0)} a1.1,1.1 0 1,0 2.2,0 a1.1,1.1 0 1,0 -2.2,0 M1.5,${r1(-26.5 + y0)} a1.1,1.1 0 1,0 2.2,0 a1.1,1.1 0 1,0 -2.2,0`);
            } else {
              lg(M.legB, ""); lg(M.legF, [0, 1].map((i) => { const sx = i ? 1 : -1, l = 11 * Math.max(0, Math.sin(phi + i * Math.PI)); return `M${sx * 9},${r1(-38 + bob)} L${r1(sx * 10)},${r1(-18 + bob * 0.5 - l * 0.3)} L${r1(sx * 9.5)},${r1(-l)}`; }).join(" "));
              M.body.setAttribute("d", `M-18.5,${r1(-54 + bob)} a18.5,18 0 1,0 37,0 a18.5,18 0 1,0 -37,0 Z`);
              M.patch.setAttribute("d", `M-14,${r1(-60 + bob)} a7,6 0 1,0 14,0 a7,6 0 1,0 -14,0 Z`);
              const tw = Math.sin(phi), te = [r1(Math.sin(phi + 0.6) * 9), r1(-37 + bob)]; M.tail.setAttribute("d", `M0,${r1(-70 + bob)} Q${r1(tw * 4)},${r1(-55 + bob)} ${te[0]},${te[1]}`);
              M.tuft.setAttribute("cx", te[0]); M.tuft.setAttribute("cy", r1(+te[1] + 3)); M.tuft.setAttribute("rx", 2.6); M.tuft.setAttribute("ry", 4);
              M.ears.setAttribute("d", [-1, 1].map((sx) => `M${sx * 11},${r1(-70 + bob)} Q${sx * 17},${r1(-74 + bob)} ${sx * 21},${r1(-70 + bob)} Q${sx * 16},${r1(-68 + bob)} ${sx * 11},${r1(-69 + bob)} Z`).join(" "));
              const hd = [-1, 1].map((sx) => `M${sx * 7},${r1(-71 + bob)} Q${sx * 12},${r1(-75 + bob)} ${sx * 13},${r1(-80 + bob)}`).join(" "); M.hornI.setAttribute("d", hd); M.horn.setAttribute("d", hd);
              M.head.setAttribute("d", ""); M.blaze.setAttribute("d", ""); M.muz.setAttribute("rx", 0); M.muz.setAttribute("ry", 0); M.dots.setAttribute("d", "");
            }
          }
          // dust kicked up behind the hooves
          const vx = q.dx, vy = q.dy, vl = Math.hypot(vx, vy) || 1;
          M.dust.forEach((D, k) => { const age = ((t * 1.7 + M.ph + k / 3) % 1 + 1) % 1, sz = q.s * UM * (0.25 + 0.75 * age); if (!dk) { D.setAttribute("opacity", 0); return; }
            D.setAttribute("cx", r1(q.x - (vx / vl) * sz * 1.6 + (k - 1) * sz * 0.5)); D.setAttribute("cy", r1(q.y - (vy / vl) * sz * 0.6 - age * sz * 0.5)); D.setAttribute("rx", r1(sz * 0.9)); D.setAttribute("ry", r1(sz * 0.42)); D.setAttribute("opacity", r3(0.42 * dk * (1 - age))); });
        }
      },
      pos: (o, t, S) => { S = S || o._stage; const T = stpPrep(o, S), d = Math.max(0, stpFront(o, t) - (o.len ?? 24)), A = stpAt(T, d), p = T.GM.toS(A.p[0], A.p[1]); return [p[0], p[1]]; },
      point: (E, o, name, t) => { const S = o._stage, T = stpPrep(o, S), d = Math.max(0, stpFront(o, t) - (name === "tail" ? o.len ?? 24 : 0)), A = stpAt(T, d), p = T.GM.toS(A.p[0], A.p[1]); return [p[0], p[1]]; },
    };
    hid(OBJ, "__stp38", { stpPrep, stpMember, vis, layerB, drawTrampled: (...a) => drawTrampled(...a) }); // motion 18 pass A: the herd geometry for its trample events (inert without motion 18)

    // ---------------------------------------------------------------- crowd kill `trample` — a herd runs the dead down
    // crowd `kill: { trample: "<stampede id>" | "<animal crowd id>" (an animal crowd with `id` and a `move` run), at? (0: only after),
    //   frac? (1), falls?: { thrown, under } (weights, 0.45 / 0.55), jitter? (0) }` — each member is hit the moment a running beast reaches
    //   it: thrown ahead (flung 2–4.5 m the herd's way, up and down hard) or knocked flat under the hooves (drawn under the herd while it
    //   passes); a dry puff, a dust puff where it lands, then it lies still with closed eyes. Members the herd never reaches live.
    function trampleEvents(S, C, members, W) {
      const out = members.map(() => null), src = W.trample, ob = S.objs.find((q) => q.o.type === "stampede" && q.o.id === src), hc = !ob && S.crowds.find((cw) => cw.C.id === src && cw.C.kind === "animal");
      if (!ob && !hc) return out;
      const o = ob && ob.o, T = ob ? stpPrep(o, S) : null, herd = ob ? (ob.E && ob.E.M) || [] : hc.m, frac = W.frac ?? 1, Wt = W.falls || { thrown: 0.45, under: 0.55 };
      const t1 = (S.shotDur || 8) + 0.5, done = members.map((m) => ((m.ph * 613.7) % 1) >= frac);
      for (let t = Math.max(0, W.at ?? 0); t <= t1; t += 0.04) {
        const Hd = ob ? herd.map((M) => stpMember(o, T, M, t)).filter((q) => q && t > (o.at ?? 0))
          : herd.map((hm) => { const cs = crowdState(hc.C, hm, t); if (!cs.mv || !(cs.mv.u > 0 && cs.mv.u < 1)) return null; return { x: cs.x, y: cs.y, dx: cs.mv.tx - cs.mv.sx, dy: cs.mv.ty - cs.mv.sy }; }).filter(Boolean);
        if (!Hd.length) continue;
        members.forEach((m, i) => {
          if (done[i]) return;
          const p = crowdState(C, m, t), s = scaleAt(S.plate, p.y, p.x, C.ground) * (C.scale || 1), g = ob ? T.GM.toG(p.x, p.y) : null;
          const h = Hd.find((q) => (ob ? Math.hypot(g[0] - q.g[0], g[1] - q.g[1]) < (o.hit ?? 1.1) : Math.abs(p.x - q.x) < 46 * s && Math.abs(p.y - q.y) < 14 * s));
          if (!h) return;
          done[i] = true;
          const r = (m.ph * 977.31 + i * 0.618) % 1, rr = (m.ph * 31.7) % 1, tot = (Wt.thrown || 0) + (Wt.under || 0) || 1, thrown = r < (Wt.thrown || 0) / tot;
          const thr = thrown ? 1.6 + 2 * rr : 0.4 + 0.5 * rr; let p1, s1;
          if (ob) { const side = (rr - 0.5) * (thrown ? 1.2 : 0.3), G1 = [g[0] + h.dir[0] * thr - h.dir[1] * side, g[1] + h.dir[1] * thr + h.dir[0] * side], q1 = T.GM.toS(G1[0], G1[1]); p1 = [q1[0], q1[1]]; s1 = scaleAt(S.plate, q1[1], q1[0], C.ground) * (C.scale || 1); }
          else { const L = Math.hypot(h.dx, h.dy) || 1, kp = s * UM; p1 = [p.x + (h.dx / L) * thr * kp, p.y + (h.dy / L) * thr * kp * 0.5 + (rr - 0.5) * 10 * s]; s1 = scaleAt(S.plate, p1[1], p1[0], C.ground) * (C.scale || 1); }
          if (!p1.every(Number.isFinite)) { p1 = [p.x, p.y]; s1 = s; }
          const fx = Math.sign(p1[0] - p.x) || (rr < 0.5 ? -1 : 1);
          out[i] = { kind: "trample", t: t + ((m.ph * 131.7) % 1) * (W.jitter ?? 0), rs: thrown ? "thrown" : "under", p0: [p.x, p.y], p1, s0: s, s1, face: -fx, lift: thrown ? (0.35 + 0.4 * rr) * s * UM : 0 };
        });
        if (done.every(Boolean)) break;
      }
      return out;
    }
    function drawTrampled(C, m, e, tau, z) {
      const thrown = e.rs === "thrown", dur = thrown ? 0.78 : 0.42, key = thrown ? "thrown" : "back";
      const J0 = joints(z ? POSE.z_stand() : POSE.stand()), J = downJ(key, tau, J0, dur), u = EASE.out(clamp(tau / (dur * (thrown ? 0.9 : 1.3)), 0, 1));
      const ul = clamp(tau / (dur * 0.75), 0, 1), lift = thrown ? e.lift * 4 * ul * (1 - ul) : 0;
      const x = lerp(e.p0[0], e.p1[0], u), y = lerp(e.p0[1], e.p1[1], u), s = lerp(e.s0, e.s1, u);
      m.cy = thrown ? y : y - 30 * s;
      draw(m.F, { x, y: y - lift, s, face: e.face, joints: J, expr: z ? "zombie" : "worried", exprOver: tau > 0.12 ? SHUT : null, t: tau, noShadow: !!lift });
      bodyPuff(m.F, J, tau, true);
      if (!m.F._d38) m.F._d38 = el("ellipse", { fill: "#cdbf9e", opacity: 0 }, m.F.g);
      const ua = tau - dur * 0.7; if (ua < 0 || ua > 0.8) m.F._d38.setAttribute("opacity", 0); else { m.F._d38.setAttribute("cx", 0); m.F._d38.setAttribute("cy", r1(-2 - 6 * ua)); m.F._d38.setAttribute("rx", r1(12 + 26 * ua)); m.F._d38.setAttribute("ry", r1(3 + 6 * ua)); m.F._d38.setAttribute("opacity", r3(0.5 * (1 - ua / 0.8))); }
    }

    // ================================================================ (2) grain: funnels on the pile, the dead sucked under, a body sinking
    // { type: "grain_funnel", id, x, y (the funnel's middle on the slope), r? (px, 70), tilt? (0.42: ellipse height ÷ width), at? (0: opens),
    //   grow? (1.0 s), shut?: t (the cone fills back in over 1.2 s), color? ("#d9b75e") } — a dark cone opening in the grain: a deep hole in the
    //   middle, grain streaming round and down into it in a slow spiral. Behind the figures. Pair with `hill_sink` on the pile (the
    //   mountain sinks) and the crowd kill below.
    OBJ.grain_funnel = {
      make(g, o, id) {
        const G = el("g", { opacity: 0 }, g), uid = sidB(id, "gf"), d = el("defs", {}, G), gr = el("radialGradient", { id: uid }, d), col = o.color || "#d9b75e";
        [[0, "#140d06", 1], [0.3, "#4a3614", 1], [0.7, shadeHex(col, 0.72), 0.9], [1, col, 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, gr));
        return { G, cone: el("ellipse", { fill: `url(#${uid})` }, G), rim: el("ellipse", { fill: "none", stroke: shadeHex(col, 0.62), "stroke-width": 1.6, opacity: 0.7 }, G),
          st: Array.from({ length: 14 }, () => el("path", { fill: "none", stroke: shadeHex(col, 0.55), "stroke-width": 1.6, "stroke-linecap": "round" }, G)),
          hole: el("ellipse", { fill: "#120b05" }, G), hi: Array.from({ length: 8 }, () => el("path", { fill: "none", stroke: shadeHex(col, 1.25), "stroke-width": 1.2, "stroke-linecap": "round" }, G)) };
      },
      draw(E, o, t, on) {
        const a = o.at ?? 0, k = smooth(seg(t, a, a + (o.grow ?? 1))) * (o.shut != null ? 1 - smooth(seg(t, o.shut, o.shut + 1.2)) : 1);
        if (!(k > 0.01) || t < a) { E.G.setAttribute("opacity", 0); return; }
        E.G.setAttribute("opacity", 1);
        const r = (o.r ?? 70) * k, ry = r * (o.tilt ?? 0.42), cx = o.x, cy = o.y;
        E.cone.setAttribute("cx", r1(cx)); E.cone.setAttribute("cy", r1(cy)); E.cone.setAttribute("rx", r1(r * 1.15)); E.cone.setAttribute("ry", r1(ry * 1.15));
        E.rim.setAttribute("cx", r1(cx)); E.rim.setAttribute("cy", r1(cy)); E.rim.setAttribute("rx", r1(r * 0.82)); E.rim.setAttribute("ry", r1(ry * 0.82));
        E.hole.setAttribute("cx", r1(cx)); E.hole.setAttribute("cy", r1(cy + ry * 0.12)); E.hole.setAttribute("rx", r1(r * 0.2)); E.hole.setAttribute("ry", r1(ry * 0.22));
        const spin = (L, n, w, q0) => L.forEach((P, j) => { const q = 1 - (((t - a) * 0.45 + j / n + q0) % 1), a0 = j * (6.283 / n) + (t - a) * 0.9; let d = ""; for (let s = 0; s <= 6; s++) { const qq = Math.max(0.12, q - s * 0.035), an = a0 + s * 0.22 * (1.3 - qq); d += (s ? " L" : "M") + pp([cx + Math.cos(an) * r * qq, cy + Math.sin(an) * ry * qq]); } P.setAttribute("d", d); P.setAttribute("opacity", r3(w * Math.min(1, (1 - q) * 4) * Math.min(1, q * 3))); });
        spin(E.st, E.st.length, 0.85, 0); spin(E.hi, E.hi.length, 0.6, 0.5);
      },
    };
    // crowd kill `{ sink: "<grain_funnel id>" | ["id", …], at? (0), gap? (0.2 s between members of one funnel, nearest first), speed? (px/s
    //   at figure scale 1, 110: the slide in), dur? (1.5 s: going under), reach? (px: only members nearer than this to a funnel), frac? (1) }`
    //   — each member slides down into its nearest funnel as it opens (feet first, arms flung up), the grain closes over its chest, its head,
    //   the raised hands last: gone (a grain ring heaped round the body at the cut). Cartoon, no struggle shown past the arms.
    function sinkEvents(S, C, members, W) {
      const out = members.map(() => null), ids = Array.isArray(W.sink) ? W.sink : [W.sink], F = ids.map((id) => S.objs.find((q) => q.o.type === "grain_funnel" && q.o.id === id)).filter(Boolean).map((q) => q.o);
      if (!F.length) return out;
      const frac = W.frac ?? 1, gap = W.gap ?? 0.2, rows = [];
      members.forEach((m, i) => {
        if (((m.ph * 613.7) % 1) >= frac) return;
        let best = null; for (const f of F) { const t0 = Math.max(W.at ?? 0, (f.at ?? 0) + 0.35), p = crowdState(C, m, t0), d = Math.hypot(p.x - f.x, (p.y - f.y) * 1.5); if (!best || d < best.d) best = { f, t0, d }; }
        if (W.reach != null && best.d > W.reach) return;
        rows.push({ i, ...best });
      });
      for (const f of F) rows.filter((q) => q.f === f).sort((a, b) => a.d - b.d).forEach((q, rank) => {
        const m = members[q.i], t = q.t0 + rank * gap + ((m.ph * 131.7) % 1) * gap * 0.5, p = crowdState(C, m, t), s = scaleAt(S.plate, p.y, p.x, C.ground) * (C.scale || 1);
        const p1 = [f.x + (p.x - f.x) * 0.16, f.y + (p.y - f.y) * 0.16], dist = Math.hypot(p1[0] - p.x, p1[1] - p.y);
        out[q.i] = { kind: "sink", t, p0: [p.x, p.y], p1, s, slide: clamp(dist / ((W.speed ?? 110) * s), 0.5, 3), dur: W.dur ?? 1.5, face: p1[0] >= p.x ? 1 : -1, col: f.color || "#d9b75e" };
      });
      return out;
    }
    function drawSunk(C, m, e, tau, z, mi) {
      const u = clamp(tau / e.slide, 0, 1), eu = EASE.in(u), x = lerp(e.p0[0], e.p1[0], eu), ys = lerp(e.p0[1], e.p1[1], eu);
      const dp = clamp((tau - e.slide * 0.3) / e.dur, 0, 1), Hf = 100 * ((m.F.spec && m.F.spec.height) || 1), D = (0.12 + 1.25 * EASE.in(dp)) * Hf; // units under the surface
      const w = Math.sin(tau * 9 + m.ph), pose = { ...(z ? POSE.z_stand() : POSE.stand()), lean: -6 + 4 * w, ht: -10, arms: [{ a: 150 + 14 * w, e: 18 }, { a: 168 - 10 * w, e: -12 }], legs: [{ ik: [4, 0] }, { ik: [-4, 0] }] };
      m.cy = ys;
      draw(m.F, { x, y: ys + D * e.s, s: e.s, face: e.face, pose, expr: z ? "zombie" : "worried", t: tau });
      if (!m._g38c) { const cid = "g38s" + Math.round(m.ph * 1e6) + "_" + mi; m._g38r = el("rect", { x: -400, y: -400, width: 800, height: 400 }, el("clipPath", { id: cid }, el("defs", {}, m.F.g))); m._g38id = cid; m._g38c = true; }
      m._g38r.setAttribute("height", r1(Math.max(0, 400 - D))); m.F.g.setAttribute("clip-path", `url(#${m._g38id})`);
      if (!m.F._gd38) m.F._gd38 = el("ellipse", { fill: e.col, stroke: INK, "stroke-width": 1.5 }, m.F.g);
      if (m.F.g.lastChild !== m.F._gd38) m.F.g.appendChild(m.F._gd38);
      const ring = D < Hf * 1.18; m.F._gd38.setAttribute("cx", 0); m.F._gd38.setAttribute("cy", r1(-D)); m.F._gd38.setAttribute("rx", ring ? 22 : 0); m.F._gd38.setAttribute("ry", ring ? 7 : 0);
    }
    const unSink = (m) => { if (m._g38c) { m.F.g.removeAttribute("clip-path"); m._g38c = false; } if (m.F._gd38) { m.F._gd38.setAttribute("rx", 0); m.F._gd38.setAttribute("ry", 0); } if (m.F._d38) m.F._d38.setAttribute("opacity", 0); };
    Object.defineProperty(OBJ, "__e38bKills", { enumerable: false, value: (C, members, W, out) => {
      const ev = C._b38 && C._b38.get(W); if (!ev) return;
      ev.forEach((e, i) => { if (e && out[i] == null) out[i] = { t: e.t, style: e.style18 || "back", fx: true, dur: 0.8, _b38: e }; }); // motion 18 pass A: style18 = the fall it really takes
    } });

    // { type: "grain_sink", actor, at, depth? (0.35 of the body: thighs; 0.7 chest), dur? (1.2 s: "in one breath"), out?: { at, dur? (1.0) }
    //   (hauled back out), color? } — the actor goes DOWN into the grain (a `slide` go straight down + a straight `sink` cut that stay on
    //   the grain surface) and a heap of grain rings the body at the cut, streaming in. Give the actor a fixed `s` (else its size is
    //   taken where it stands at `at`). The haul: the puller `grip: { actor }` + `lean_pull` with the `out` time.
    OBJ.grain_sink = {
      make(g, o, id) { const S = o._stage, L = solidL(S, g, o, 0), G = el("g", { opacity: 0 }, L.g), col = o.color || "#d9b75e";
        return { L, G, dome: el("path", { fill: col, stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, G), st: Array.from({ length: 8 }, () => el("path", { fill: "none", stroke: shadeHex(col, 0.62), "stroke-width": 1.4, "stroke-linecap": "round" }, G)) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const A = S && S.actors[o.actor], P = o._gsP; if (!A || !A.cur || !P) { E.G.setAttribute("opacity", 0); return; }
        const sk = A.cur.sink, q = !sk ? null : typeof sk === "number" ? { depth: sk } : sk, dep = !q ? 0 : q.to != null ? lerp(q.depth ?? 0, q.to, smooth(seg(t, q.at || 0, (q.at || 0) + (q.dur ?? 1)))) : q.depth ?? 0;
        if (!(dep > 0.015)) { E.G.setAttribute("opacity", 0); return; }
        E.G.setAttribute("opacity", 1); E.L.o.z = A.cur.y + 1;
        const s = P.s * P.h, x = A.cur.x, yc = A.cur.y - dep * 100 * s, rx = 30 * s, ry = 8 * s;
        E.dome.setAttribute("d", `M${r1(x - rx)},${r1(yc + 1)} C${r1(x - rx * 0.7)},${r1(yc - ry)} ${r1(x + rx * 0.7)},${r1(yc - ry)} ${r1(x + rx)},${r1(yc + 1)} Z`);
        E.st.forEach((L, j) => { const sd = j < 4 ? -1 : 1, ph = ((t * 1.4 + j * 0.27) % 1), u0 = 2.6 - ph * 1.6, xx = x + sd * rx * u0 * (0.7 + 0.1 * (j % 4)), yy = yc + 2 + (j % 4) * 2.2 * s; L.setAttribute("d", `M${r1(xx)},${r1(yy)} L${r1(xx - sd * rx * 0.35)},${r1(yy - 1)}`); L.setAttribute("opacity", r3(0.8 * Math.sin(ph * Math.PI))); });
      },
    };

    // ================================================================ (3) conveyor — a grain belt running (the store's conveyors start)
    // { type: "conveyor", from: [x, y], to: [x, y] (the belt's top line), w? (px, 22: belt thickness), run?: [[t0, t1]] (the belt moves,
    //   ramping 0.6 s), speed? (px/s, 140), grain?: true (heaps of grain riding it), legs?: y (A-frame legs down to this floor y), color? }
    OBJ.conveyor = {
      make(g, o, id) { const G = el("g", {}, g); return { G, legs: el("path", { fill: "none", stroke: "#5b646b", "stroke-width": 4, "stroke-linecap": "round" }, G), body: el("path", { fill: o.color || "#6e777e", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, G), belt: el("path", { fill: "none", stroke: "#2b2b2b", "stroke-width": 4 }, G), cleats: el("path", { fill: "none", stroke: "#8b9297", "stroke-width": 1.6 }, G), grain: el("path", { fill: "#d9b75e", stroke: shadeHex("#d9b75e", 0.6), "stroke-width": 1 }, G), rol: el("path", { fill: "#9aa2a8", stroke: INK, "stroke-width": 1.6 }, G), hum: el("path", { fill: "none", stroke: "#e8eef2", "stroke-width": 1.6, opacity: 0 }, G) }; },
      draw(E, o, t, on) {
        vis(E.G, on); if (!on) return;
        const A = o.from, B = o.to, L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, nx = -uy, ny = ux, w = o.w ?? 22;
        const P = (u, v) => [A[0] + ux * u + nx * v, A[1] + uy * u + ny * v];
        // travelled px: integral of the speed with 0.6 s ramps at each run window's ends
        let dist = 0; const sp = o.speed ?? 140; for (const [a, b] of o.run || []) { const e = Math.min(t, b ?? 1e9); if (e > a) dist += sp * (e - a); }
        const running = onR(o.run, t);
        E.body.setAttribute("d", polyD([P(0, -2), P(L, -2), P(L, w), P(0, w)]));
        E.belt.setAttribute("d", lineD([P(0, -1), P(L, -1)]));
        let dc = ""; for (let k = 0; k < L / 26 + 1; k++) { const u = (k * 26 + dist) % (L + 26); if (u > L) continue; dc += "M" + pp(P(u, 1)) + " L" + pp(P(u, w - 2)) + " "; } E.cleats.setAttribute("d", dc);
        let dg = ""; if (o.grain !== false && (o.run || []).length) for (let k = 0; k < L / 60 + 1; k++) { const u = (k * 60 + dist) % (L + 60); if (u > L || dist <= 0) continue; const c = P(u, -3); dg += `M${r1(c[0] - 12 * ux)},${r1(c[1] - 12 * uy)} Q${r1(c[0] - 8 * nx)},${r1(c[1] - 8 * ny)} ${r1(c[0] + 12 * ux)},${r1(c[1] + 12 * uy)} Z `; } E.grain.setAttribute("d", dg);
        const rr = w * 0.5, c0 = P(0, w / 2), c1 = P(L, w / 2); E.rol.setAttribute("d", `M${r1(c0[0] - rr)},${r1(c0[1])} a${r1(rr)},${r1(rr)} 0 1,0 ${r1(2 * rr)},0 a${r1(rr)},${r1(rr)} 0 1,0 ${r1(-2 * rr)},0 M${r1(c1[0] - rr)},${r1(c1[1])} a${r1(rr)},${r1(rr)} 0 1,0 ${r1(2 * rr)},0 a${r1(rr)},${r1(rr)} 0 1,0 ${r1(-2 * rr)},0`);
        if (o.legs != null) { let d = ""; for (const u of [0.15, 0.5, 0.85]) { const p = P(L * u, w); d += `M${pp(p)} L${r1(p[0] - 18)},${r1(o.legs)} M${pp(p)} L${r1(p[0] + 18)},${r1(o.legs)} `; } E.legs.setAttribute("d", d); }
        if (running) { const m = P(L * 0.5, -6), ph = (t * 3) % 1; E.hum.setAttribute("d", `M${r1(m[0] - 30 - ph * 30)},${r1(m[1] - 6 - ph * 14)} q${r1(-8)},${r1(-10)} 0,${r1(-20)} M${r1(m[0] + 30 + ph * 30)},${r1(m[1] - 6 - ph * 14)} q8,-10 0,-20`); E.hum.setAttribute("opacity", r3(0.7 * (1 - ph))); } else E.hum.setAttribute("opacity", 0);
      },
    };

    // ================================================================ (4) fire set pieces: bonfire, embers, a fire carried in the hand, fire racing down paths
    // { type: "bonfire", x, y (front foot of the pile, middle), w? (px, 420), h? (px, 520: flame height), lit?: [[t, 0..1]] (1; lighting /
    //   dying), pile?: true (a code heap of dark pallets — for a plate painted WITHOUT the pile), flames?: false (no code flames: the plate
    //   paints them — embers / heat / glow only), embers? (n, 40), wind? (px/s, 30), shimmer?: true (heat haze above), smoke?: true,
    //   glow?: false | { r? (px, 1.3 × w), alpha? (0.22) } (an orange light pool over the sand and everyone near it, drawn in front), z? }
    //   Code flames over a PAINTED bonfire (arena_bonfire_night) make it move; on a plate with the pile only it lights it (`lit` keys).
    OBJ.bonfire = {
      make(g, o, id) {
        const S = o._stage, L = solidL(S, g, o, o.z ?? o.y), E = { L, G: el("g", {}, L.g), f: [] }, w = o.w ?? 420, h = o.h ?? 520, uid = sidB(id, "bf");
        if (S && S.m17 && o.z == null) { // M17: a plate occluder cut round the painted pile (z past the bonfire's y) hid the code flames' lower half — only
          // their dark tips showed, as red spikes. The flames now sort just in front of any occluder that covers the fire's own base, and
          // over that PAINTED fire they are lighter (screen blend, lower): they make the painting move instead of hiding it.
          const inP = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-9) + xi) c = !c; } return c; };
          const st = S.shot.stage, off = new Set(st.fgOff || []), fgs = ((plateMeta(S.plate).fg || []).filter((f) => !off.has(f.id))).concat(st.fg || []);
          const hit = fgs.filter((f) => f.poly && f.z > o.y && [[0, 0.06], [-0.2, 0.15], [0.2, 0.15], [0, 0.3]].some(([dx, dy]) => inP(f.poly, o.x + dx * w, o.y - dy * h)));
          if (hit.length) { // over the painted fire: no code flames (they read as ghost cones on the painting) — a flickering light that
            // brightens the painting (screen blend) + the embers / heat shimmer / smoke move it
            E.z17 = Math.max(...hit.map((f) => f.z)) + 0.5; L.o.z = E.z17; E.hk17 = 0.72;
            const fd = el("defs", {}, E.G), rg = el("radialGradient", { id: uid + "fl17" }, fd);
            [[0, "#fff2b0", 0.9], [0.45, "#ffc25a", 0.5], [1, "#ff8a2a", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, rg));
            E.fl17 = el("ellipse", { fill: `url(#${uid}fl17)`, opacity: 0, style: "mix-blend-mode: screen" }, E.G);
          }
        }
        if (o.pile) { E.pile = el("g", {}, E.G); const r = rng(hash(uid)); const rows = 4; for (let rI = 0; rI < rows; rI++) { const n = rows - rI + 1, pw = (w * 0.78) / 4.2, ph = h * 0.075, y0 = o.y - rI * ph * 1.05; for (let k = 0; k < n; k++) { const x0 = o.x - (n * pw) / 2 + k * pw + (r() - 0.5) * pw * 0.15; el("path", { d: polyD([[x0, y0], [x0 + pw * 0.96, y0], [x0 + pw * 0.96, y0 - ph], [x0, y0 - ph]]), fill: r() < 0.5 ? "#3d2c1e" : "#4a3524", stroke: INK, "stroke-width": 1.6 }, E.pile); for (let j = 1; j < 4; j++) el("path", { d: `M${r1(x0 + (pw * 0.96 * j) / 4)},${r1(y0)} L${r1(x0 + (pw * 0.96 * j) / 4)},${r1(y0 - ph)}`, stroke: "#22170f", "stroke-width": 1.2 }, E.pile); } } }
        if (o.flames !== false) [[0, -0.05, 0.5, 1, 7], [-0.17, -0.02, 0.62, 0.62, 6], [0.18, -0.01, 0.6, 0.55, 6]].forEach(([dx, dy, fw, fh, n], k) => { const fo = { type: "fire", x: o.x + dx * w, y: o.y + dy * h, w: w * fw * (S && S.m17 && !E.hk17 ? 1.45 : 1), h: h * fh, n, glow: false, at: -1, _m17: !!(S && S.m17) }; const fg = el("g", {}, E.G); E.f.push({ o: fo, h0: fo.h, E: OBJ.fire.make(fg, fo, uid + "f" + k) }); });
        E.em = Array.from({ length: o.embers ?? 40 }, (_, k) => ({ c: el("circle", { fill: k % 3 ? "#ffcf6a" : "#ff8a2a" }, E.G), s: rf(uid + "e" + k), s2: rf(uid + "x" + k) }));
        E.sh = Array.from({ length: o.shimmer === false ? 0 : 6 }, () => el("path", { fill: "none", stroke: "#fff1c8", "stroke-width": 2.2, "stroke-linecap": "round" }, E.G));
        if (o.smoke !== false) { const so = { type: "smoke", x: o.x, y: o.y - h * 0.85, w: w * 0.35, h: 640, n: 10, drift: (o.wind ?? 30) * 6, alpha: 0.55 }; const sg = el("g", {}, E.G); E.smoke = { o: so, E: OBJ.smoke.make(sg, so, uid + "s") }; }
        if (o.glow !== false && S && S.front) { const gg = el("g", {}, S.front), d = el("defs", {}, gg), gr = el("radialGradient", { id: uid + "gl" }, d); el("stop", { offset: 0, "stop-color": "#ffb04a", "stop-opacity": 1 }, gr); el("stop", { offset: 1, "stop-color": "#ff7a1a", "stop-opacity": 0 }, gr); E.glow = el("ellipse", { fill: `url(#${uid}gl)`, opacity: 0 }, gg); }
        return E;
      },
      draw(E, o, t, on) {
        const k = clamp(kv(o.lit, t, 1), 0, 1), w = o.w ?? 420, h = o.h ?? 520, live = on && k > 0.02;
        vis(E.G, on); E.L.o.z = o.z ?? E.z17 ?? o.y;
        if (E.hk17 && !E.bl17) { E.bl17 = true; E.f.forEach((F) => { F.E.G.setAttribute("style", "mix-blend-mode: screen"); if (F.E.G.parentNode) F.E.G.parentNode.setAttribute("opacity", 0.55); if (F.E.L) F.E.L.line.setAttribute("display", "none"); }); } // soft light flames: no outlines over the painting // M17 over a painted fire
        E.f.forEach((F) => { F.o.h = F.h0 * (0.12 + 0.88 * k) * (E.hk17 || 1); OBJ.fire.draw(F.E, F.o, t, live && !E.fl17); });
        if (E.fl17) { E.fl17.setAttribute("cx", r1(o.x)); E.fl17.setAttribute("cy", r1(o.y - h * 0.42)); E.fl17.setAttribute("rx", r1(w * 0.5)); E.fl17.setAttribute("ry", r1(h * 0.62));
          E.fl17.setAttribute("opacity", live ? r3(k * (0.26 + 0.12 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1) + 0.06 * Math.sin(t * 17.9))) : 0); }
        if (E.smoke) OBJ.smoke.draw(E.smoke.E, E.smoke.o, t, live);
        const wind = o.wind ?? 30;
        E.em.forEach((P) => { const life = 2.4 + P.s * 1.6, age = ((t / life + P.s) % 1 + 1) % 1, x = o.x + (P.s2 - 0.5) * w * 0.6 + wind * age * life + Math.sin(t * 2.3 + P.s * 30) * 14 * age, y = o.y - h * 0.35 - age * h * (0.9 + P.s);
          P.c.setAttribute("cx", r1(x)); P.c.setAttribute("cy", r1(y)); P.c.setAttribute("r", r1(1.4 + 1.8 * (1 - age))); P.c.setAttribute("opacity", live ? r3(k * (1 - age) * (0.6 + 0.4 * Math.sin(t * 17 + P.s * 40))) : 0); });
        E.sh.forEach((L, j) => { const ph = ((t * 0.5 + j / E.sh.length) % 1), yy = o.y - h * (0.85 + ph * 0.55), x0 = o.x - w * 0.22, x1 = o.x + w * 0.22; let d = ""; for (let s = 0; s <= 10; s++) { const xx = lerp(x0, x1, s / 10); d += (s ? " L" : "M") + pp([xx, yy + Math.sin(s * 1.3 + t * 7 + j) * 5]); } L.setAttribute("d", d); L.setAttribute("opacity", live ? r3(0.16 * k * Math.sin(ph * Math.PI)) : 0); });
        if (E.glow) { const G = o.glow || {}, R = G.r ?? w * 1.3; E.glow.setAttribute("cx", r1(o.x)); E.glow.setAttribute("cy", r1(o.y - h * 0.2)); E.glow.setAttribute("rx", r1(R)); E.glow.setAttribute("ry", r1(R * 0.62)); E.glow.setAttribute("opacity", live ? r3((G.alpha ?? 0.22) * k * (0.88 + 0.12 * Math.sin(t * 9) * Math.sin(t * 3.7))) : 0); }
      },
    };
    // { type: "embers", area: [x0, y0, x1, y1] (where they start) | x, y, w?, n? (36), rise? (px/s, 60), wind? (px/s, 80: drift with the
    //   wind), life? (s, 3), size? (2.6), color?, at?, until? } — glowing sparks blowing over (the horse lines downwind of the burning barn).
    OBJ.embers = {
      make(g, o, id) { const G = el("g", {}, g); return { G, P: Array.from({ length: o.n ?? 36 }, (_, k) => ({ c: el("circle", { fill: o.color || (k % 3 ? "#ffcf6a" : "#ff8a2a") }, G), s: rf(id + "e" + k), s2: rf(id + "f" + k) })) }; },
      draw(E, o, t, on) {
        const ar = o.area || [(o.x ?? 960) - (o.w ?? 200) / 2, (o.y ?? 540) - 10, (o.x ?? 960) + (o.w ?? 200) / 2, (o.y ?? 540) + 10], life = o.life ?? 3, a = o.at ?? 0;
        E.P.forEach((P) => { const tl = (t - a) / life + P.s, age = ((tl % 1) + 1) % 1, born = t - a >= age * life * 0.999 - P.s * life, x = lerp(ar[0], ar[2], P.s2) + (o.wind ?? 80) * age * life + Math.sin(t * 3 + P.s * 20) * 8, y = lerp(ar[1], ar[3], P.s) - (o.rise ?? 60) * age * life;
          P.c.setAttribute("cx", r1(x)); P.c.setAttribute("cy", r1(y)); P.c.setAttribute("r", r1((o.size ?? 2.6) * (1 - age * 0.6))); P.c.setAttribute("opacity", on && born ? r3((1 - age) * (0.55 + 0.45 * Math.sin(t * 15 + P.s * 50))) : 0); });
      },
    };
    // { type: "carry_fire", actor, hand? (1), dx?, dy? (figure units from the hand), w? (units, 40), h? (units, 60), grow? (s), at?, until?,
    //   smoke?: true } — a fire riding the actor's hand: the burning bale dragged by its twine (prop `hay_bale` in that hand), a torch.
    OBJ.carry_fire = {
      make(g, o, id) { const S = o._stage, L = solidL(S, g, o, 0), G = el("g", {}, L.g), fo = { type: "fire", x: 0, y: 0, w: 40, h: 60, n: 3, glow: true, _m17: !!(S && S.m17) }, so = { type: "smoke", x: 0, y: 0, w: 30, h: 260, n: 6, drift: 40, alpha: 0.5 };
        return { L, G, f: { o: fo, E: OBJ.fire.make(el("g", {}, G), fo, sidB(id, "cf")) }, s: o.smoke === false ? null : { o: so, E: OBJ.smoke.make(el("g", {}, G), so, sidB(id, "cs")) } }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const A = S && S.actors[o.actor]; if (!A || !A.cur || !A.handPx) { vis(E.G, false); return; }
        const p = A.handPx[o.hand ?? 1] || A.headPx, s = (A.s || scaleAt(S.plate, A.cur.y, A.cur.x)) * ((A.spec && A.spec.height) || 1), f = A.cur.face || 1; if (!p) { vis(E.G, false); return; }
        vis(E.G, on); E.L.o.z = A.cur.y + 2;
        Object.assign(E.f.o, { x: p[0] + (o.dx ?? 0) * s * f, y: p[1] + (o.dy ?? 0) * s, w: (o.w ?? 40) * s, h: (o.h ?? 60) * s, at: o.at ?? 0, grow: o.grow });
        OBJ.fire.draw(E.f.E, E.f.o, t, on);
        if (E.s) { Object.assign(E.s.o, { x: E.f.o.x, y: E.f.o.y - E.f.o.h * 0.8, w: E.f.o.w * 0.8, at: o.at ?? 0 }); OBJ.smoke.draw(E.s.E, E.s.o, t, on); }
      },
    };
    // { type: "path_fire", id, paths: [[[x, y], …], …] | line: [[x, y], …] (the corn paths / the straw line, ground polylines), width? (m,
    //   1.6), from? ([x, y]: where it is lit — default the first path's start; each path catches when the front reaches its start), at? (0),
    //   speed? (px/s, 260: with the wind), h? (1.4: flame height in figure units — taller than the corn), low?, burn?, wind? (px/s 60: the
    //   smoke), smoke?, die?, burnt?: true, n? } — expanded at mount into one `fuel_sheet` per path (an invisible sheet = the dry fuel),
    //   ids `<id>#0`, `<id>#1` …; a crowd `kill: { fire: "<path_fire id>" }` becomes one fire wave per path (the dead stop where it reaches).
    OBJ.path_fire = { make: () => ({}), draw: () => {} };
    function bufferPoly(S, P, wM) {
      const L = [], R = [];
      P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, hw = (wM / 2) * kpAt(S, p[0], p[1]); L.push([p[0] - (dy / l) * hw, p[1] + (dx / l) * hw * 0.5]); R.push([p[0] + (dy / l) * hw, p[1] - (dx / l) * hw * 0.5]); });
      return L.concat(R.reverse());
    }

    // ================================================================ (5) pens, fences, hurdles
    // { type: "gate_row", from: [x, y], to: [x, y] (the line of the gate posts on the ground), n? (6 gates), h? (m, 1.3), at? + gap? (0.35 s:
    //   gate i swings at at + i·gap) | open?: [t0, t1, …] (each gate's own time), dur? (0.6), swing? (deg, 100), dir? (1: toward the camera;
    //   −1 away), hinge? ("left" | "right": the post each leaf hangs on), depth? (0.45: how far a swung leaf reaches down the screen ÷ its
    //   width), bars? (5), color? ("#9aa1a6" galvanised), show?: "swing" (each leaf drawn only while it swings — over a plate painted with the
    //   gates: put ONE `plate_fade` to the open-gates twin sweeping the row in step: dir "right", at = at, dur = n·gap, feather 0.02),
    //   slam?: [[t0, t1, i?]] (rattling in its frame: a beast slamming it — all gates or gate i) } — steel pen gates swinging open one after
    //   another down the line, a small bounce at the end. Each leaf is sorted with the actors at its foot.
    OBJ.gate_row = {
      make(g, o, id) {
        const S = o._stage, n = o.n ?? 6, E = { gates: [] }; if (!S) return E;
        for (let i = 0; i < n; i++) { const L = layerB(S, 0), G = el("g", {}, L.g); E.gates.push({ L, G, post: el("path", { fill: "#7c848b", stroke: INK, "stroke-width": 1.8 }, G), ink: el("path", { fill: "none", stroke: INK, "stroke-width": 4.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, G), col: el("path", { fill: "none", stroke: o.color || "#9aa1a6", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, G), bang: el("path", { fill: "none", stroke: "#f2f2f2", "stroke-width": 1.6, opacity: 0 }, G) }); }
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; if (!S) return; const n = E.gates.length, A = o.from, B = o.to, right = o.hinge === "right";
        E.gates.forEach((Gt, i) => {
          const h0 = [lerp(A[0], B[0], (right ? i + 1 : i) / n), lerp(A[1], B[1], (right ? i + 1 : i) / n)], e0 = [lerp(A[0], B[0], (right ? i : i + 1) / n), lerp(A[1], B[1], (right ? i : i + 1) / n)];
          const w = Math.hypot(e0[0] - h0[0], e0[1] - h0[1]) || 1, ux = (e0[0] - h0[0]) / w, uy = (e0[1] - h0[1]) / w;
          const ti = Array.isArray(o.open) ? o.open[i] : o.at != null ? o.at + i * (o.gap ?? 0.35) : null, du = o.dur ?? 0.6;
          let u = ti == null ? 0 : clamp((t - ti) / du, 0, 1); u = u <= 0 ? 0 : u < 1 ? EASE.in(u) : 1 + 0.06 * Math.exp(-(t - ti - du) * 6) * Math.sin((t - ti - du) * 22);
          let th = (o.swing ?? 100) * D2R * u;
          for (const sl of o.slam || []) if (t >= sl[0] && t < sl[1] && (sl[2] == null || sl[2] === i)) th += 0.05 * Math.sin(t * 34 + i * 2);
          const shown = o.show !== "swing" || (ti != null && t >= ti - 0.02 && t < ti + du + 0.4);
          vis(Gt.G, on && shown); if (!(on && shown)) { Gt.L.o.z = -1e4; return; }
          const kp0 = kpAt(S, h0[0], h0[1]), dirS = o.dir ?? 1, end = [h0[0] + ux * w * Math.cos(th), h0[1] + uy * w * Math.cos(th) + dirS * w * (o.depth ?? 0.45) * Math.sin(th)], kp1 = kpAt(S, end[0], end[1]), H0 = (o.h ?? 1.3) * kp0, H1 = (o.h ?? 1.3) * kp1, lift0 = 0.1 * kp0, lift1 = 0.1 * kp1;
          const P = (u2, v) => [lerp(h0[0], end[0], u2), lerp(h0[1] - lift0 - v * (H0 - lift0), end[1] - lift1 - v * (H1 - lift1), u2)];
          const nb = o.bars ?? 5; let d = `M${pp(P(0, 0))} L${pp(P(0, 1))} L${pp(P(1, 1))} L${pp(P(1, 0))} Z`;
          for (let b = 1; b < nb - 1; b++) d += ` M${pp(P(0, b / (nb - 1)))} L${pp(P(1, b / (nb - 1)))}`;
          d += ` M${pp(P(0, 0))} L${pp(P(1, 1))} M${pp(P(0.5, 0))} L${pp(P(0.5, 1))}`;
          Gt.ink.setAttribute("d", d); Gt.col.setAttribute("d", d); Gt.ink.setAttribute("stroke-width", r2(Math.max(2.4, 0.07 * kp0))); Gt.col.setAttribute("stroke-width", r2(Math.max(1.2, 0.04 * kp0)));
          const pw = 0.06 * kp0; Gt.post.setAttribute("d", polyD([[h0[0] - pw, h0[1]], [h0[0] + pw, h0[1]], [h0[0] + pw, h0[1] - H0 * 1.06], [h0[0] - pw, h0[1] - H0 * 1.06]]));
          const slamNow = (o.slam || []).some((sl) => t >= sl[0] && t < sl[1] && (sl[2] == null || sl[2] === i));
          if (slamNow) { const c = P(0.92, 0.6), ph = (t * 5) % 1, R = (6 + ph * 14) * kp0 / 60; Gt.bang.setAttribute("d", `M${r1(c[0] + R)},${r1(c[1] - R)} l${r1(R)},${r1(-R)} M${r1(c[0] + R * 1.3)},${r1(c[1])} l${r1(R * 1.4)},0 M${r1(c[0] + R)},${r1(c[1] + R)} l${r1(R)},${r1(R)}`); Gt.bang.setAttribute("opacity", r3(0.9 * (1 - ph))); } else Gt.bang.setAttribute("opacity", 0);
          Gt.L.o.z = Math.max(h0[1], end[1]) + 0.5;
        });
      },
    };
    // { type: "hurdles", from, to (foot line), n? (10 panels), h? (m, 0.9), color? ("#b08a5a" wood), fall?: { at, from?: "left" | "right" |
    //   [x, y] (the ripple starts there), gap? (0.07 s panel to panel), dur? (0.32), dir? (1: toward the camera) }, dust?: true } — a row of
    //   wooden sheep hurdles that topple in a ripple when the flock bursts them (pair: sheep crowd `move { gait: "run" }` + `dust_wave`).
    OBJ.hurdles = {
      make(g, o, id) { const S = o._stage, L = solidL(S, g, o, Math.max(o.from[1], o.to[1]) + 1), G = el("g", {}, L.g); return { L, G, ink: el("path", { fill: "none", stroke: INK, "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" }, G), col: el("path", { fill: "none", stroke: o.color || "#b08a5a", "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, G), dust: Array.from({ length: o.n ?? 10 }, () => el("ellipse", { fill: "#cdbf9e", opacity: 0 }, G)) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; vis(E.G, on); if (!on || !S) return;
        const n = o.n ?? 10, A = o.from, B = o.to, F = o.fall; let di = "";
        for (let i = 0; i < n; i++) {
          const a = [lerp(A[0], B[0], i / n), lerp(A[1], B[1], i / n)], b = [lerp(A[0], B[0], (i + 0.94) / n), lerp(A[1], B[1], (i + 0.94) / n)], kp = kpAt(S, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), Hh = (o.h ?? 0.9) * kp;
          let th = 0, land = null;
          if (F) { const rank = F.from === "right" ? n - 1 - i : Array.isArray(F.from) ? Math.hypot((a[0] + b[0]) / 2 - F.from[0], (a[1] + b[1]) / 2 - F.from[1]) / (Math.hypot(B[0] - A[0], B[1] - A[1]) / n || 1) : i, ti = (F.at ?? 0) + rank * (F.gap ?? 0.07), du = F.dur ?? 0.32, u = clamp((t - ti) / du, 0, 1); th = (Math.PI / 2) * EASE.in(u); if (u >= 1) { const q = t - ti - du; th -= 0.12 * Math.exp(-q * 7) * Math.abs(Math.sin(q * 16)); land = q; } }
          const dz = (F && F.dir) ?? 1, top = (p) => [p[0], p[1] - Hh * Math.cos(th) + dz * Hh * 0.35 * Math.sin(th)];
          const Q = (u, v) => { const p = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], q = top(p); return [lerp(p[0], q[0], v), lerp(p[1], q[1], v)]; };
          di += `M${pp(Q(0, 0))} L${pp(Q(0, 1))} M${pp(Q(1, 0))} L${pp(Q(1, 1))} M${pp(Q(0, 0.25))} L${pp(Q(1, 0.25))} M${pp(Q(0, 0.6))} L${pp(Q(1, 0.6))} M${pp(Q(0, 0.95))} L${pp(Q(1, 0.95))} M${pp(Q(0, 0.25))} L${pp(Q(1, 0.95))} `;
          const D = E.dust[i]; if (D) { if (land == null || land > 0.9 || o.dust === false) D.setAttribute("opacity", 0); else { const c = Q(0.5, 0.5); D.setAttribute("cx", r1(c[0])); D.setAttribute("cy", r1(c[1])); D.setAttribute("rx", r1((0.5 + land * 1.4) * Hh)); D.setAttribute("ry", r1((0.15 + land * 0.3) * Hh)); D.setAttribute("opacity", r3(0.5 * (1 - land / 0.9))); } }
        }
        E.ink.setAttribute("d", di); E.col.setAttribute("d", di);
      },
    };
    // { type: "wire_fence", from, to (foot line), posts? (9), h? (m, 1.3), strands? (4), barbed?: true, post?: "wood" | "steel", color?,
    //   bulge?: { keys: [[t, 0..1]], u? (0.5: where along it, 0..1) | actor? ("<key>": the bulge rides that actor's x — the dead leaning
    //   on the wire as they follow him), w? (0.22 of the length), m? (0.8 m: the push at 1), dir? (1 toward the camera) },
    //   crack?: [t, …] (posts crack and fold one after another, nearest the bulge first), fall?: t | { at, dur? (0.6) } (the wire tears: the
    //   pushed stretch goes down flat), z? } — the farm wire fence: posts + taut strands (barbs), sagging and leaning under the press.
    OBJ.wire_fence = {
      make(g, o, id) { const S = o._stage, L = solidL(S, g, o, o.z ?? Math.max(o.from[1], o.to[1]) + 1), G = el("g", {}, L.g); return { L, G, posts: el("path", { fill: o.post === "steel" ? "#7d858c" : "#6b5a44", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, G), wire: el("path", { fill: "none", stroke: o.color || "#2a2a2a", "stroke-width": 1.3, "stroke-linecap": "round" }, G), barbs: el("path", { fill: "none", stroke: o.color || "#2a2a2a", "stroke-width": 1.1 }, G), snap: el("path", { fill: "none", stroke: "#e9dcc0", "stroke-width": 1.5, opacity: 0 }, G) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; vis(E.G, on); if (!on || !S) return;
        const A = o.from, B = o.to, np = o.posts ?? 9, Bg = o.bulge || null, Lx = B[0] - A[0] || 1;
        let uc = Bg ? Bg.u ?? 0.5 : 0.5; if (Bg && Bg.actor && S.actors[Bg.actor] && S.actors[Bg.actor].cur) uc = clamp((S.actors[Bg.actor].cur.x - A[0]) / Lx, 0, 1);
        const K = Bg ? clamp(kv(Bg.keys, t, 0), 0, 1.5) : 0, wB = Bg ? Bg.w ?? 0.22 : 0.22, bAt = (u) => K * Math.exp(-((u - uc) * (u - uc)) / (wB * wB));
        const fa = o.fall == null ? null : typeof o.fall === "number" ? o.fall : o.fall.at, fd = o.fall && o.fall.dur ? o.fall.dur : 0.6, Fk = fa == null ? 0 : smooth(seg(t, fa, fa + fd));
        const base = (u) => [lerp(A[0], B[0], u), lerp(A[1], B[1], u)], kpU = (u) => { const p = base(u); return kpAt(S, p[0], p[1]); };
        const push = (u, v) => { const kp = kpU(u), b = bAt(u), down = b > 0.25 ? Fk : 0, vv = v * (1 - down) + 0.04 * down; return { v: vv, dy: (Bg ? Bg.dir ?? 1 : 1) * b * (Bg ? Bg.m ?? 0.8 : 0.8) * kp * vv * 0.55 * (1 + down) }; };
        // crack order: posts nearest the bulge first
        const order = Array.from({ length: np }, (_, i) => i).sort((a, b) => Math.abs(a / (np - 1) - uc) - Math.abs(b / (np - 1) - uc)), crackT = new Array(np).fill(null);
        (o.crack || []).forEach((tc, k) => { if (order[k] != null) crackT[order[k]] = tc; });
        let dp = "", snapD = "", snapA = 0;
        for (let i = 0; i < np; i++) {
          const u = i / (np - 1), p = base(u), kp = kpU(u), H = (o.h ?? 1.3) * kp, pw = 0.05 * kp, q = push(u, 1), down = bAt(u) > 0.25 ? Fk : 0;
          let topX = p[0], topY = p[1] - q.v * H + q.dy;
          const tc = crackT[i]; if (tc != null && t >= tc) { const cu = EASE.out(clamp((t - tc) / 0.25, 0, 1)), cy = p[1] - 0.35 * H, ang = (55 + 30 * down) * D2R * cu, Lu = 0.65 * H; topX = p[0] + Math.sin(ang) * Lu * 0.2; topY = cy - Math.cos(ang) * Lu + Math.sin(ang) * Lu * 0.5; dp += polyD([[p[0] - pw, p[1]], [p[0] + pw, p[1]], [p[0] + pw, cy], [p[0] - pw, cy]]) + " " + polyD([[p[0] - pw, cy], [p[0] + pw, cy], [topX + pw, topY], [topX - pw, topY]]) + " "; const sa = t - tc; if (sa < 0.3) { snapA = Math.max(snapA, 1 - sa / 0.3); for (let k = 0; k < 5; k++) { const an = -2.6 + k * 0.5; snapD += `M${r1(p[0] + Math.cos(an) * pw * 2)},${r1(cy + Math.sin(an) * pw * 2)} L${r1(p[0] + Math.cos(an) * pw * (3 + sa * 30))},${r1(cy + Math.sin(an) * pw * (3 + sa * 30))} `; } } }
          else dp += polyD([[p[0] - pw, p[1]], [p[0] + pw, p[1]], [topX + pw, topY], [topX - pw, topY]]) + " ";
        }
        E.posts.setAttribute("d", dp); E.snap.setAttribute("d", snapD); E.snap.setAttribute("opacity", r3(snapA));
        const ns = o.strands ?? 4; let dw = "", db = "";
        for (let j = 0; j < ns; j++) {
          const v = 0.22 + (0.72 * j) / Math.max(1, ns - 1), pts = [];
          for (let k = 0; k <= 64; k++) { const u = k / 64, p = base(u), kp = kpU(u), H = (o.h ?? 1.3) * kp, q = push(u, v), fpos = (u * (np - 1)) % 1, sag = 0.035 * H * Math.sin(Math.PI * fpos) * (1 + 3 * K * Math.exp(-((u - uc) * (u - uc)) / (wB * wB))); pts.push([p[0], p[1] - q.v * H + q.dy + sag]); }
          dw += lineD(pts) + " ";
          if (o.barbed !== false) for (let k = 2; k < 64; k += 3) { const c = pts[k]; db += `M${r1(c[0] - 2.2)},${r1(c[1] - 2.2)} L${r1(c[0] + 2.2)},${r1(c[1] + 2.2)} M${r1(c[0] - 2.2)},${r1(c[1] + 2.2)} L${r1(c[0] + 2.2)},${r1(c[1] - 2.2)} `; }
        }
        E.wire.setAttribute("d", dw); E.barbs.setAttribute("d", db);
      },
    };

    // ================================================================ (6) troughs, tubs, buckets — water levels; flies
    // { type: "trough", x, y (front-bottom middle on the ground), kind? ("trough" | "tub" | "bucket"), w? (m: trough 2.2, tub 0.9, bucket
    //   0.32), level?: [[t, 0..1]] | n (0.6; 0 = dry), persp? (0.7: how much of the inside a camera above shows), color? (steel "#8e979e";
    //   tub "#3a6b8a"), water? ("#6f8fa8"), rain?: true (rings on the water), inflow?: { from: [x, y], on?: [[t0, t1]] } (a stream pouring in:
    //   the pump spout, a gutter), z? } — 3/4 from above: the water surface rises and falls inside (dry = the bare floor).
    OBJ.trough = {
      make(g, o, id) { const S = o._stage, L = solidL(S, g, o, o.z ?? o.y), G = el("g", {}, L.g), uid = sidB(id, "tr"), d = el("defs", {}, G), cp = el("clipPath", { id: uid }, d), kind = o.kind || "trough", col = o.color || (kind === "tub" ? "#3a6b8a" : "#8e979e");
        return { L, G, uid, cpP: el("path", {}, cp), inner: el("path", { fill: shadeHex(col, 0.55), stroke: INK, "stroke-width": 1.4 }, G), wat: el("path", { fill: o.water || "#6f8fa8", "clip-path": `url(#${uid})` }, G), hi: el("path", { fill: "none", stroke: "#dbe8f0", "stroke-width": 1.4, "clip-path": `url(#${uid})` }, G), rings: Array.from({ length: 6 }, () => el("ellipse", { fill: "none", stroke: "#e2eef5", "stroke-width": 1, opacity: 0, "clip-path": `url(#${uid})` }, G)), front: el("path", { fill: col, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, G), rim: el("path", { fill: "none", stroke: shadeHex(col, 1.35), "stroke-width": 2 }, G), flow: el("path", { fill: "none", stroke: "#cfe4f2", "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, G), splash: el("path", { fill: "none", stroke: "#e8f3fa", "stroke-width": 1.4, opacity: 0 }, G) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; vis(E.G, on); if (!on || !S) return;
        const kind = o.kind || "trough", kp = kpAt(S, o.x, o.y), Wm = o.w ?? (kind === "tub" ? 0.9 : kind === "bucket" ? 0.32 : 2.2), Hm = kind === "bucket" ? 0.34 : kind === "tub" ? 0.45 : 0.55, Dm = kind === "trough" ? 0.6 : Wm, pr = o.persp ?? 0.7, Lv = clamp(kv(o.level, t, 0.6), 0, 1);
        const W = Wm * kp, H = Hm * kp, Dp = Dm * kp * pr * 0.5, x = o.x, y = o.y, lv = Lv * H * 0.92, k = (s) => 4 * s; void k;
        let topD, waterD, frontD, innerD, surfC;
        if (kind === "trough") {
          const fl = [x - W / 2, y - H], fr = [x + W / 2, y - H], bl = [x - W / 2 + 4, y - H - Dp], br = [x + W / 2 - 4, y - H - Dp];
          topD = polyD([fl, fr, br, bl]); innerD = polyD([bl, br, [br[0], y - Dp * 0.4], [bl[0], y - Dp * 0.4]]);
          const yw = y - H - Dp * Lv * 0.96; waterD = polyD([[fl[0], y - H + 1], [fr[0], y - H + 1], [fr[0] - 4 * (yw < y - H ? 1 : 0), yw], [fl[0] + 4, yw]]); surfC = [x, (yw + y - H) / 2, W * 0.45, Math.max(2, (y - H - yw) * 0.4)];
          frontD = polyD([[fl[0], fl[1]], [fr[0], fr[1]], [fr[0] - 3, y], [fl[0] + 3, y]]);
        } else {
          const R = W / 2, ry = R * pr * 0.55, taper = kind === "bucket" ? 0.8 : 0.9;
          const ell = (cx, cy, rx, ry2) => `M${r1(cx - rx)},${r1(cy)} a${r1(rx)},${r1(ry2)} 0 1,0 ${r1(2 * rx)},0 a${r1(rx)},${r1(ry2)} 0 1,0 ${r1(-2 * rx)},0 Z`;
          topD = ell(x, y - H, R, ry); innerD = ell(x, y - H, R * 0.94, ry * 0.94); const wr = lerp(R * taper, R, Lv); waterD = ell(x, y - lv - ry * 0.0, wr * 0.94, ry * 0.9 * (wr / R)); surfC = [x, y - lv, wr * 0.8, ry * 0.75];
          frontD = `M${r1(x - R)},${r1(y - H)} A${r1(R)},${r1(ry)} 0 0,0 ${r1(x + R)},${r1(y - H)} L${r1(x + R * taper)},${r1(y)} A${r1(R * taper)},${r1(ry * taper)} 0 0,1 ${r1(x - R * taper)},${r1(y)} Z`;
        }
        E.cpP.setAttribute("d", topD); E.inner.setAttribute("d", innerD); E.wat.setAttribute("d", Lv > 0.01 ? waterD : ""); E.front.setAttribute("d", frontD); E.rim.setAttribute("d", topD);
        E.hi.setAttribute("d", Lv > 0.01 ? `M${r1(surfC[0] - surfC[2] * 0.6)},${r1(surfC[1] - surfC[3] * 0.3)} L${r1(surfC[0] - surfC[2] * 0.1)},${r1(surfC[1] - surfC[3] * 0.3)}` : "");
        E.rings.forEach((Rg, j) => { if (!o.rain || Lv < 0.01) { Rg.setAttribute("opacity", 0); return; } const ph = ((t * 1.3 + j * 0.37) % 1), sx = rf(E.uid + j + Math.floor(t * 1.3 + j * 0.37)), sy = rf(E.uid + "y" + j + Math.floor(t * 1.3 + j * 0.37)); Rg.setAttribute("cx", r1(surfC[0] + (sx - 0.5) * 2 * surfC[2])); Rg.setAttribute("cy", r1(surfC[1] + (sy - 0.5) * 2 * surfC[3])); Rg.setAttribute("rx", r1(2 + ph * 10)); Rg.setAttribute("ry", r1(1 + ph * 4)); Rg.setAttribute("opacity", r3(0.8 * (1 - ph))); });
        const fl = o.inflow, fon = fl && (!fl.on || onR(fl.on, t));
        if (fon) { const a = fl.from, b = [surfC[0] + (a[0] - surfC[0]) * 0.2, Lv > 0.01 ? surfC[1] : y - Dp * 0.4]; E.flow.setAttribute("d", `M${pp(a)} Q${r1(a[0] + (b[0] - a[0]) * 0.25)},${r1(a[1] + (b[1] - a[1]) * 0.1)} ${pp(b)}`); E.flow.setAttribute("opacity", r3(0.85 + 0.1 * Math.sin(t * 20))); const ph = (t * 4) % 1; E.splash.setAttribute("d", `M${r1(b[0] - 6 - ph * 8)},${r1(b[1] - 2 - ph * 6)} L${r1(b[0] - 3)},${r1(b[1])} M${r1(b[0] + 6 + ph * 8)},${r1(b[1] - 2 - ph * 6)} L${r1(b[0] + 3)},${r1(b[1])}`); E.splash.setAttribute("opacity", r3(0.9 * (1 - ph))); }
        else { E.flow.setAttribute("opacity", 0); E.splash.setAttribute("opacity", 0); }
        E.L.o.z = o.z ?? o.y;
      },
    };
    // { type: "flies", x, y | follow: "<actor>" (round its head) | area: [x0, y0, x1, y1] (thick as smoke over the pens), r? (px, 36), n? (24),
    //   size? (1.6), speed? (1), color? ("#1c1c1c"), at?, until? } — tiny dark dots buzzing in a cloud, a faint wing blur on each.
    OBJ.flies = {
      make(g, o, id) { const S = o._stage, G = el("g", {}, (S && S.front) || g); return { G, P: Array.from({ length: o.n ?? 24 }, (_, k) => ({ d: el("ellipse", { fill: o.color || "#1c1c1c" }, G), w: el("ellipse", { fill: "#e9eef2", opacity: 0.45 }, G), a: rf(id + "a" + k), b: rf(id + "b" + k), c: rf(id + "c" + k) })) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; vis(E.G, on); if (!on) return;
        let cx = o.x ?? 960, cy = o.y ?? 540; const A = o.follow && S && S.actors[o.follow]; if (A && A.headPx) { cx = A.headPx[0]; cy = A.headPx[1] - 10; }
        const ar = o.area, R = o.r ?? 36, sp = o.speed ?? 1, sz = o.size ?? 1.6;
        E.P.forEach((P) => { const tt = t * sp, x0 = ar ? lerp(ar[0], ar[2], P.a) : cx, y0 = ar ? lerp(ar[1], ar[3], P.b) : cy, rr = ar ? Math.min(ar[2] - ar[0], ar[3] - ar[1]) * 0.12 + R * 0.5 : R;
          const x = x0 + rr * Math.sin(tt * (3.1 + P.a * 4) + P.b * 9) * Math.cos(tt * (1.3 + P.c) + P.a * 5), y = y0 + rr * 0.6 * Math.sin(tt * (4.2 + P.c * 3) + P.c * 7) + Math.sin(tt * 23 + P.a * 40) * 1.5;
          P.d.setAttribute("cx", r1(x)); P.d.setAttribute("cy", r1(y)); P.d.setAttribute("rx", r2(sz)); P.d.setAttribute("ry", r2(sz * 0.8));
          P.w.setAttribute("cx", r1(x)); P.w.setAttribute("cy", r1(y - sz)); P.w.setAttribute("rx", r2(sz * (1.2 + 0.6 * Math.sin(t * 90 + P.a * 10)))); P.w.setAttribute("ry", r2(sz * 0.5)); });
      },
    };

    // ================================================================ (7) machines in the set: big wheel, windmill wheel, hand pump
    // { type: "big_wheel", x, y (the hub), r (px), seats? (16), turn? (deg/s, 6) | keys of deg/s, stop?: t (eases to a halt over 4 s), bulbs?
    //   (48 on the rim + 2 per spoke), lit?: [[t, 0|1]] | true (on), riders? (0.7: share of seats with tiny riders), color? ("#e8e4da"),
    //   legs?: { foot: y, spread? (px) } (code A-frame in front: when the plate has none), z? } — the funfair wheel turning slowly, its
    //   gondolas hanging level and swaying, bulbs chasing. Behind the figures. On funfair_hub_night (hub + legs painted) it fills the hub.
    OBJ.big_wheel = {
      make(g, o, id) { const G = el("g", {}, g), uid = sidB(id, "bw"), n = o.seats ?? 16, col = o.color || "#e8e4da", r = rng(hash(uid)), pal = ["#d8473a", "#f0b429", "#3a7bd5", "#3aa46b", "#9b59b6"];
        const E = { G, struct: el("path", { fill: "none", stroke: "#2a2f36", "stroke-width": 4.2, "stroke-linecap": "round" }, G), structC: el("path", { fill: "none", stroke: col, "stroke-width": 2.2, "stroke-linecap": "round" }, G), hub: el("circle", { fill: "#5b636b", stroke: INK, "stroke-width": 2 }, G), bulbs: el("g", {}, G), seats: [] };
        E.B = Array.from({ length: (o.bulbs ?? 48) + n * 2 }, () => ({ h: el("circle", { fill: "#ffd98a", opacity: 0 }, E.bulbs), c: el("circle", { fill: "#fff3c4" }, E.bulbs) }));
        for (let k = 0; k < n; k++) { const sg = el("g", {}, G); E.seats.push({ g: sg, arm: el("path", { fill: "none", stroke: "#2a2f36", "stroke-width": 1.8 }, sg), cup: el("path", { fill: pal[k % pal.length], stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, sg), heads: el("path", { fill: "#fbfaf6", stroke: INK, "stroke-width": 1.1 }, sg), rid: r() < (o.riders ?? 0.7) ? (r() < 0.5 ? 1 : 2) : 0, sw: r() }); }
        if (o.legs) E.legs = el("path", { fill: "none", stroke: "#4a5058", "stroke-width": 7, "stroke-linecap": "round" }, G);
        return E; },
      draw(E, o, t, on) {
        vis(E.G, on); if (!on) return;
        const R = o.r ?? 300, n = E.seats.length, cx = o.x, cy = o.y, w = typeof o.turn === "object" ? null : o.turn ?? 6;
        let ang; if (w == null) { ang = 0; for (let s = 0; s < t; s += 0.1) ang += kv(o.turn, s, 6) * Math.min(0.1, t - s); } else if (o.stop != null && t > o.stop) { const u = clamp((t - o.stop) / 4, 0, 1); ang = w * o.stop + w * 4 * (u - u * u * u + (u * u * u * u) / 2); } else ang = w * t;
        const a0 = ang * D2R, lit = o.lit == null ? true : typeof o.lit === "boolean" ? o.lit : kv(o.lit, t, 1) > 0.5, P = (a, rr) => [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
        let d = `M${r1(cx - R)},${r1(cy)} a${r1(R)},${r1(R)} 0 1,0 ${r1(2 * R)},0 a${r1(R)},${r1(R)} 0 1,0 ${r1(-2 * R)},0 M${r1(cx - R * 0.9)},${r1(cy)} a${r1(R * 0.9)},${r1(R * 0.9)} 0 1,0 ${r1(1.8 * R)},0 a${r1(R * 0.9)},${r1(R * 0.9)} 0 1,0 ${r1(-1.8 * R)},0`;
        for (let k = 0; k < n; k++) { const a = a0 + (k * 2 * Math.PI) / n, b = a0 + ((k + 0.5) * 2 * Math.PI) / n; d += ` M${pp(P(a, R * 0.08))} L${pp(P(a, R))} M${pp(P(a, R * 0.9))} L${pp(P(b, R))}`; }
        if (E.legs && o.legs.foot != null) { const sp = o.legs.spread ?? R * 0.75; E.legs.setAttribute("d", `M${r1(cx)},${r1(cy)} L${r1(cx - sp)},${r1(o.legs.foot)} M${r1(cx)},${r1(cy)} L${r1(cx + sp)},${r1(o.legs.foot)}`); }
        E.struct.setAttribute("d", d); E.structC.setAttribute("d", d); E.hub.setAttribute("cx", r1(cx)); E.hub.setAttribute("cy", r1(cy)); E.hub.setAttribute("r", r1(R * 0.07));
        const nb = E.B.length - n * 2;
        E.B.forEach((B, j) => { let p; if (j < nb) p = P(a0 + (j * 2 * Math.PI) / nb, R * 0.95); else { const k = Math.floor((j - nb) / 2), q = (j - nb) % 2; p = P(a0 + (k * 2 * Math.PI) / n, R * (q ? 0.62 : 0.34)); } const br = lit ? 0.55 + 0.45 * Math.sin(t * 5 - j * 0.45) : 0, rb = Math.max(1.6, R * 0.011);
          B.c.setAttribute("cx", r1(p[0])); B.c.setAttribute("cy", r1(p[1])); B.c.setAttribute("r", r2(rb)); B.c.setAttribute("fill", lit ? "#fff3c4" : "#6d6a5f"); B.h.setAttribute("cx", r1(p[0])); B.h.setAttribute("cy", r1(p[1])); B.h.setAttribute("r", r2(rb * 3.2)); B.h.setAttribute("opacity", r3(0.35 * br)); });
        E.seats.forEach((Sx, k) => { const a = a0 + (k * 2 * Math.PI) / n, pv = P(a, R), sw = (4 + 3 * Sx.sw) * D2R * Math.sin(t * 1.3 + k * 1.7), cw = R * 0.15, ch = R * 0.11, hl = R * 0.07;
          const bx = pv[0] + Math.sin(sw) * hl, by = pv[1] + Math.cos(sw) * hl;
          Sx.arm.setAttribute("d", `M${pp(pv)} L${r1(bx)},${r1(by)}`);
          Sx.cup.setAttribute("d", `M${r1(bx - cw / 2)},${r1(by)} L${r1(bx + cw / 2)},${r1(by)} L${r1(bx + cw * 0.42)},${r1(by + ch)} Q${r1(bx)},${r1(by + ch * 1.25)} ${r1(bx - cw * 0.42)},${r1(by + ch)} Z`);
          const hr = cw * 0.16; let hd = ""; for (let q = 0; q < Sx.rid; q++) { const hx = bx + (q ? 0.2 : -0.18) * cw; hd += `M${r1(hx - hr)},${r1(by - hr * 0.6)} a${r2(hr)},${r2(hr)} 0 1,0 ${r2(2 * hr)},0 a${r2(hr)},${r2(hr)} 0 1,0 ${r2(-2 * hr)},0 `; } Sx.heads.setAttribute("d", hd); });
      },
    };
    // { type: "wind_wheel", x, y (the hub), r (px), blades? (18), turn? (deg/s, 40) | [[t, deg/s]], color? ("#9aa3a8") } — the iron farm
    //   windmill's fan wheel, drawn over the painted one (cover it: r a little bigger), blur disc when it spins fast.
    OBJ.wind_wheel = {
      make(g, o, id) { const G = el("g", {}, g); return { G, blur: el("circle", { fill: "#c5ccd0", opacity: 0 }, G), bl: el("path", { fill: o.color || "#9aa3a8", stroke: "#2f353a", "stroke-width": 1.3, "stroke-linejoin": "round" }, G), ring: el("path", { fill: "none", stroke: "#2f353a", "stroke-width": 2.4 }, G), hub: el("circle", { fill: "#5b636b", stroke: INK, "stroke-width": 1.6 }, G) }; },
      draw(E, o, t, on) {
        vis(E.G, on); if (!on) return;
        const R = o.r ?? 110, n = o.blades ?? 18, cx = o.x, cy = o.y; let ang = 0, spd = 0;
        if (Array.isArray(o.turn)) { for (let s = 0; s < t; s += 0.1) ang += kv(o.turn, s, 40) * Math.min(0.1, t - s); spd = kv(o.turn, t, 40); } else { spd = o.turn ?? 40; ang = spd * t; }
        let d = ""; for (let k = 0; k < n; k++) { const a = (ang + (k * 360) / n) * D2R, w0 = 0.07, w1 = 0.15, P = (aa, rr) => [cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr]; d += polyD([P(a - w0, R * 0.32), P(a + w0 * 0.3, R * 0.32), P(a + w1 * 0.4, R), P(a - w1, R * 0.98)]) + " "; }
        E.bl.setAttribute("d", d); E.ring.setAttribute("d", `M${r1(cx - R * 0.62)},${r1(cy)} a${r1(R * 0.62)},${r1(R * 0.62)} 0 1,0 ${r1(R * 1.24)},0 a${r1(R * 0.62)},${r1(R * 0.62)} 0 1,0 ${r1(-R * 1.24)},0`);
        E.hub.setAttribute("cx", r1(cx)); E.hub.setAttribute("cy", r1(cy)); E.hub.setAttribute("r", r1(R * 0.12));
        E.blur.setAttribute("cx", r1(cx)); E.blur.setAttribute("cy", r1(cy)); E.blur.setAttribute("r", r1(R)); E.blur.setAttribute("opacity", r3(clamp((Math.abs(spd) - 120) / 400, 0, 0.45)));
      },
    };
    // { type: "hand_pump", x, y (the pump's foot: on the well top / the trough edge), side? (1: the handle points right), strokes?: [[t0, t1]],
    //   rate? (strokes/s, 0.9), up? (32°), down? (−14°), paint?: true (false: the handle only, over a PAINTED pump), squeal?: true (a
    //   squeal mark on each upstroke), water?: true (a gush from the spout on each downstroke), spout?: [x, y], into?: "<trough id>" (the
    //   gush lands in it), color? ("#2f3a34" cast iron), s? } — the old iron hand pump: `grip: { obj: "<id>", hand: "both" }` puts the
    //   hands on the handle end (it rides the stroke). Point `grip` = the handle end, `spout`.
    function pumpGeo(o, t, S) {
      const kp = o.s ? o.s * UM : kpAt(S, o.x, o.y), sd = o.side ?? 1, H = 0.55 * kp, piv = [o.x - sd * 0.02 * kp, o.y - H], up = (o.up ?? 32) * D2R, dn = (o.down ?? -14) * D2R;
      let u = 0, ph = 0, active = false; for (const [a, b] of o.strokes || []) if (t >= a && t < (b ?? 1e9)) { ph = (t - a) * (o.rate ?? 0.9); u = (1 - Math.cos(ph * 2 * Math.PI)) / 2; active = true; }
      const ang = active ? lerp(up, dn, u) : up * 0.4, L = 0.75 * kp, end = [piv[0] + sd * Math.cos(ang) * L, piv[1] - Math.sin(ang) * L];
      const spout = o.spout || [o.x - sd * 0.16 * kp, o.y - H * 0.62];
      return { kp, sd, H, piv, end, spout, ph, active, rising: active && Math.sin(ph * 2 * Math.PI) < 0 };
    }
    OBJ.hand_pump = {
      make(g, o, id) { const S = o._stage, L = solidL(S, g, o, o.z ?? o.y), G = el("g", {}, L.g), col = o.color || "#2f3a34"; return { L, G, body: el("path", { fill: col, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, G), hdl: el("path", { fill: "none", stroke: INK, "stroke-width": 5, "stroke-linecap": "round" }, G), hdlC: el("path", { fill: "none", stroke: shadeHex(col, 1.5), "stroke-width": 2.4, "stroke-linecap": "round" }, G), sq: el("path", { fill: "none", stroke: "#f4f1e8", "stroke-width": 1.8, opacity: 0 }, G), gush: el("path", { fill: "none", stroke: "#cfe4f2", "stroke-width": 4, "stroke-linecap": "round", opacity: 0 }, G), drops: el("path", { fill: "#d9ecf7", opacity: 0 }, G) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; vis(E.G, on); if (!on || !S) return;
        const Q = pumpGeo(o, t, S), kp = Q.kp, x = o.x, y = o.y, sd = Q.sd, bw = 0.07 * kp;
        E.body.setAttribute("d", o.paint === false ? "" : polyD([[x - bw, y], [x + bw, y], [x + bw * 0.9, y - Q.H], [x - bw * 0.9, y - Q.H]]) + " " + polyD([[x - sd * bw, y - Q.H * 0.66], [Q.spout[0], Q.spout[1] - 0.025 * kp], [Q.spout[0] - sd * 0.01 * kp, Q.spout[1] + 0.03 * kp], [x - sd * bw, y - Q.H * 0.55]]) + ` M${r1(x - bw * 1.3)},${r1(y - Q.H)} L${r1(x + bw * 1.3)},${r1(y - Q.H)} L${r1(x + bw)},${r1(y - Q.H - 0.05 * kp)} L${r1(x - bw)},${r1(y - Q.H - 0.05 * kp)} Z`);
        const hd = `M${pp(Q.piv)} L${pp(Q.end)}`; E.hdl.setAttribute("d", hd); E.hdlC.setAttribute("d", hd); E.hdl.setAttribute("stroke-width", r2(Math.max(3, 0.05 * kp))); E.hdlC.setAttribute("stroke-width", r2(Math.max(1.4, 0.022 * kp)));
        if (o.squeal !== false && Q.rising) { const ph = (t * 6) % 1, c = Q.piv, R = 0.06 * kp * (1 + ph); E.sq.setAttribute("d", `M${r1(c[0] - sd * R)},${r1(c[1] - R)} l${r1(-sd * R * 0.4)},${r1(-R * 0.5)} l${r1(-sd * R * 0.2)},${r1(R * 0.4)} l${r1(-sd * R * 0.4)},${r1(-R * 0.5)}`); E.sq.setAttribute("opacity", r3(0.9 * (1 - ph))); } else E.sq.setAttribute("opacity", 0);
        const gk = o.water === false || !Q.active ? 0 : Math.max(0, Math.sin(Q.ph * 2 * Math.PI - 0.6));
        let to = [Q.spout[0] - sd * 0.08 * kp, y + 0.02 * kp]; if (o.into) { const T2 = S.objs.find((q) => q.o.id === o.into); if (T2) to = [T2.o.x + (Q.spout[0] - T2.o.x) * 0.5, T2.o.y - 0.4 * kpAt(S, T2.o.x, T2.o.y)]; }
        if (gk > 0.05) { E.gush.setAttribute("d", `M${pp(Q.spout)} Q${r1(Q.spout[0] - sd * 0.06 * kp)},${r1(Q.spout[1] + 0.05 * kp)} ${pp(to)}`); E.gush.setAttribute("stroke-width", r2(Math.max(1.5, 0.03 * kp * gk))); E.gush.setAttribute("opacity", r3(0.9 * gk)); let dd = ""; for (let k = 0; k < 5; k++) { const ph = (t * 3 + k * 0.2) % 1, px = to[0] + (k - 2) * 0.03 * kp * ph, py = to[1] - 0.06 * kp * Math.sin(ph * Math.PI); dd += `M${r1(px - 1.6)},${r1(py)} a1.6,1.6 0 1,0 3.2,0 a1.6,1.6 0 1,0 -3.2,0 `; } E.drops.setAttribute("d", dd); E.drops.setAttribute("opacity", r3(gk)); }
        else { E.gush.setAttribute("opacity", 0); E.drops.setAttribute("opacity", 0); }
      },
      gripPt: (o, t, S) => pumpGeo(o, t, S || o._stage).end,
      point: (E, o, name, t) => { const Q = pumpGeo(o, t, o._stage); return name === "spout" ? Q.spout : Q.end; },
    };

    // ================================================================ (8) air: fog rolling in, wind across the crop
    // { type: "fog_bank", from? ("right" | "left" | "far": the side it rolls in from — "far" = off the river toward the camera), at? (0),
    //   dur? (6 s: the front crossing), top? (y, 300: the fog's upper edge), bottom? (y, 1080), layers? (4) | z?: [y, …] (the depth lines
    //   its layers are sorted at), density? (0.85: how white the farthest gets), color? ("#e9eef0"), x0?, x1? (the span its front crosses)
    //   } — soft rolling white layers sorted with the figures: a figure behind more layers fades to a pale grey shape, then is gone; the
    //   near layer covers the lens last. Lifting = a later fog_bank is not needed: `until` + `fade?` (s, 3) clears it.
    OBJ.fog_bank = {
      make(g, o, id) { const S = o._stage, n = (o.z && o.z.length) || o.layers || 4, top = o.top ?? 300, bot = o.bottom ?? 1080, uid = sidB(id, "fg"), E = { L: [] }; if (!S) return E;
        const d = el("defs", {}, g), f = el("filter", { id: uid, x: "-20%", y: "-40%", width: "140%", height: "180%" }, d); el("feGaussianBlur", { stdDeviation: 22 }, f);
        for (let i = 0; i < n; i++) { const z = o.z ? o.z[i] : lerp(top + (bot - top) * 0.25, bot, i / Math.max(1, n - 1)), L = layerB(S, z), G = el("g", { filter: `url(#${uid})`, opacity: 0 }, L.g); E.L.push({ L, G, z, body: el("path", { fill: o.color || "#e9eef0" }, G), puffs: Array.from({ length: 9 }, () => el("ellipse", { fill: o.color || "#f3f6f7" }, G)) }); }
        return E; },
      draw(E, o, t, on) {
        const n = E.L.length, a = o.at ?? 0, du = o.dur ?? 6, top = o.top ?? 300, side = o.from || "right", dens = o.density ?? 0.85, al = 1 - Math.pow(1 - dens, 1 / Math.max(1, n));
        const fade = o.until != null ? 1 - smooth(seg(t, o.until, o.until + (o.fade ?? 3))) : 1, x0 = o.x0 ?? (side === "left" ? -200 : 2120), x1 = o.x1 ?? (side === "left" ? 2120 : -200);
        E.L.forEach((Ly, i) => {
          const lag = (i / Math.max(1, n)) * du * 0.25, u = clamp((t - a - lag) / du, 0, 1), eu = smooth(u), zb = Ly.z + 30;
          if (!(u > 0) || t < a) { Ly.G.setAttribute("opacity", 0); return; }
          let P;
          if (side === "far") { const fy = lerp(top - 60, 1140, eu), yb = Math.min(zb, fy); P = [[-60, top - 80], [1980, top - 80], [1980, yb], [-60, yb]]; Ly.G.setAttribute("opacity", r3(al * fade * clamp((fy - top) / 200, 0, 1))); }
          else { const fx = lerp(x0, x1, eu), xs = side === "left" ? -260 : 2180; P = [[xs, top - 80], [fx, top - 40], [fx + (side === "left" ? 40 : -40), (top + zb) / 2], [fx, zb], [xs, zb]]; Ly.G.setAttribute("opacity", r3(al * fade)); }
          Ly.body.setAttribute("d", polyD(P));
          Ly.puffs.forEach((Pf, k) => { const fr2 = (k + 0.5) / Ly.puffs.length, yy = lerp(top, zb, fr2), xF = side === "far" ? lerp(-100, 2020, ((k * 0.37 + t * 0.012 * (1 + i)) % 1)) : (Ly.body && P[1][0]) + Math.sin(t * 0.7 + k * 1.9 + i) * 50, yF = side === "far" ? Math.min(zb, lerp(top - 60, 1140, eu)) - 30 * Math.sin(k + t * 0.5) : yy;
            Pf.setAttribute("cx", r1(xF)); Pf.setAttribute("cy", r1(yF)); Pf.setAttribute("rx", r1(120 + 40 * Math.sin(t * 0.4 + k))); Pf.setAttribute("ry", r1(60 + 20 * Math.sin(t * 0.5 + k * 2))); });
        });
      },
    };
    // { type: "wind_ripple", poly (the standing crop on the plate), dir? (deg, 0 = blowing right), speed? (px/s, 160), gap? (px, 420 between
    //   gusts), w? (px, 140 gust width), at?, until?, alpha? (0.24), color? ("#fff3c4") } — pale gust bands rolling across the wheat / corn
    //   (the field swaying in the wind). Behind the figures; cut to `poly`.
    OBJ.wind_ripple = {
      make(g, o, id) { const uid = sidB(id, "wr"), d = el("defs", {}, g), cp = el("clipPath", { id: uid }, d); el("path", { d: polyD(o.poly || [[0, 0], [1920, 0], [1920, 1080], [0, 1080]]) }, cp); const f = el("filter", { id: uid + "b", x: "-30%", y: "-30%", width: "160%", height: "160%" }, d); el("feGaussianBlur", { stdDeviation: 14 }, f);
        const G = el("g", { "clip-path": `url(#${uid})` }, g), G2 = el("g", { filter: `url(#${uid}b)` }, G); return { G, B: Array.from({ length: 8 }, () => el("path", { fill: o.color || "#fff3c4", opacity: 0 }, G2)) }; },
      draw(E, o, t, on) {
        vis(E.G, on); if (!on) return;
        const a = (o.dir ?? 0) * D2R, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, gap = o.gap ?? 420, w = o.w ?? 140, off = ((t - (o.at ?? 0)) * (o.speed ?? 160)) % gap;
        E.B.forEach((B, k) => { const c = -1400 + k * gap + off, P = (s, v) => [960 + ux * (c + s) + nx * v, 540 + uy * (c + s) + ny * v]; B.setAttribute("d", polyD([P(-w / 2, -1400), P(w / 2, -1400), P(w / 2 + 30, 1400), P(-w / 2 + 30, 1400)])); B.setAttribute("opacity", r3(o.alpha ?? 0.24)); });
      },
    };

    // ================================================================ (9) crowd phases `paths` / `heave` (crowdState hook) and crowd `follow` on an actor
    // crowd phase `{ at, behavior: "paths", lines: [[[x, y], …], …] (painted paths / lanes on the ground), speed? (m/s: 0.9 shamble, 3.2
    //   when `gait: "run"`), gait?, gap? (s, 0.7 between members on one line), spread? (px, 10: side jitter) }` — every member walks from
    //   where it stands to the start of its line (member i takes line i % n) and on along it, in single file (the dead pouring into the corn
    //   paths); they stop at the line's end. Kills (`fire`, `trample`, waves), `look`, `sink` all see where they are on the path.
    // crowd phase `{ at, behavior: "heave", amp? (px at figure scale 1, 12), rate? (Hz, 0.45), wave? (px, 700: the sway rolls across),
    //   toward?: [x, y] (they press that way: against a rail, a gate), press? (0.5), pose?, panic? }` — a packed crowd that cannot move:
    //   swaying as one body in rolling waves, leaning on whatever holds them (the jammed avenue at the gate; the press on the bonfire rail).
    // crowd phase `{ behavior: "follow", actor: "<key>" }` (or `obj: "<actor key>"`) — the existing follow phase trails an ACTOR (his
    //   walk along the fence ringing the bell); `along?: y` = they keep to that ground line (the far side of a fence) and only track his x;
    //   every other follow field as before (`lag`, `gap`, `keep`, `gait`, `arms`).
    let st38Busy = false;
    function pathsState(C, m, tz, P, Pc) {
      const lines = (P.lines || []).filter((l) => l && l.length); if (!lines.length) return null;
      if (!m._p38 || m._p38.P !== P) {
        const idx = m._p38i ?? 0, li = idx % lines.length, rank = Math.floor(idx / lines.length), st = crowdState(C, m, P.at), jit = ((m.ph * 53.1) % 1 - 0.5) * 2 * (P.spread ?? 10);
        const pts = [[st.x, st.y], ...lines[li].map((p) => [p[0] + jit, p[1] + jit * 0.3])], cum = [0], cpx = [0];
        for (let i = 1; i < pts.length; i++) { const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1], L = Math.hypot(dx, dy), kp = CUR ? kpAt(CUR, (pts[i][0] + pts[i - 1][0]) / 2, (pts[i][1] + pts[i - 1][1]) / 2) : 60; cum.push(cum[i - 1] + L / Math.max(5, kp)); cpx.push(cpx[i - 1] + L); }
        hid(m, "_p38", { P, pts, cum, cpx, delay: rank * (P.gap ?? 0.7) + ((m.ph * 7) % 1) * 0.3 });
      }
      const Q = m._p38, z = C.kind === "zombie", gait = P.gait || (z ? "shamble" : "walk"), v = P.speed ?? (gait === "run" || gait === "sprint" ? 3.2 : 0.9), tot = Q.cum[Q.cum.length - 1];
      const dist = v * (tz - P.at - Q.delay), base = { P: Pc, phased: true, fromY: null };
      if (dist <= 0) return { ...base, x: Q.pts[0][0], y: Q.pts[0][1], mv: null, dir: 0 };
      const n = Q.pts.length;
      if (dist >= tot) { const a = Q.pts[n - 2], b = Q.pts[n - 1]; return { ...base, x: b[0], y: b[1], mv: null, dir: b[0] >= a[0] ? 1 : -1 }; }
      let i = 1; while (i < n - 1 && dist > Q.cum[i]) i++;
      const a = Q.pts[i - 1], b = Q.pts[i], u = (dist - Q.cum[i - 1]) / ((Q.cum[i] - Q.cum[i - 1]) || 1e-6), x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u), sl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / sl, uy = (b[1] - a[1]) / sl;
      const trav = lerp(Q.cpx[i - 1], Q.cpx[i], u) + 1, vpx = (sl / Math.max(1e-3, (Q.cum[i] - Q.cum[i - 1]) / v)), far = Math.max(20, vpx);
      return { ...base, x, y, mv: { u: 0.5, sx: x - ux * trav, sy: y - uy * trav, tx: x + ux * far, ty: y + uy * far, gait, t0: tz - trav / Math.max(1, vpx), dur: (trav + far) / Math.max(1, vpx) }, dir: ux >= 0 ? 1 : -1 };
    }
    function st38(C, m, tz) {
      if (st38Busy) return null;
      const ph = crowdPhases(C); let pi = -1, cur = 0;
      for (let i = 1; i < ph.length; i++) if (tz >= ph[i].at) { cur = i; if (ph[i].behavior === "paths") pi = i; }
      const Pc = ph[cur]; if (pi < 0 && Pc.behavior !== "heave") return null;
      st38Busy = true; let r = null;
      try {
        r = pi >= 0 ? pathsState(C, m, tz, ph[pi], Pc) : null;
        if (!r) r = { ...crowdState(C, m, tz) };
        if (Pc.behavior === "heave") {
          const s = CUR ? scaleAt(CUR.plate, r.y, r.x, C.ground) * (C.scale || 1) : 1, w = Math.sin(2 * Math.PI * ((Pc.rate ?? 0.45) * tz - r.x / (Pc.wave ?? 700)) + ((m.ph * 3) % 1) * 0.8), tw = Pc.toward;
          let ux = 1, uy = 0; if (tw) { const dx = tw[0] - r.x, dy = tw[1] - r.y, L = Math.hypot(dx, dy) || 1; ux = dx / L; uy = dy / L; }
          const k = (w + (tw ? Pc.press ?? 0.5 : 0)) * (Pc.amp ?? 12) * s; r.x += k * ux; r.y += k * uy * 0.35; r.P = Pc; r.phased = true;
        }
      } finally { st38Busy = false; }
      return r;
    }
    if (!OBJ.__amark38) Object.defineProperty(OBJ, "__amark38", { enumerable: false, value: { make: () => ({}), draw: () => {}, pos: (o, t, S) => { const A = (S || o._stage).actors[o.actor], p = A ? posBefore(A, t) : [0, 0]; return o.along != null ? [p[0], o.along] : p; } } });

    // ================================================================ mount (no-op for shots without these names / fields)
    function pre38b(S) {
      // crowd follow on an actor → a hidden marker object the follow phase trails
      for (const cw of S.crowds) for (const p of cw.C.phases || []) {
        if (p.behavior !== "follow") continue;
        const key = p.actor || (typeof p.obj === "string" && p.obj[0] === "@" ? p.obj.slice(1).split("~")[0] : p.obj && S.actors[p.obj] && !S.objs.some((q) => q.o.id === p.obj) ? p.obj : null);
        if (!key || !S.actors[key]) continue;
        const mid = "@" + key + (p.along != null ? "~" + p.along : ""); if (p.obj !== mid) { p.obj = mid; cw.C._ph = null; }
        if (!S.objs.some((q) => q.o.id === mid)) S.objs.push({ o: { type: "__amark38", id: mid, actor: key, along: p.along, _stage: S }, g: el("g", {}, S.back), E: {}, sortable: false });
      }
      // crowd phases `paths` / `heave` → the crowdState hook
      S.crowds.forEach((cw) => { const C = cw.C; if ((C.phases || []).some((p) => p.behavior === "paths" || p.behavior === "heave") || C.behavior === "heave") { cw.m.forEach((m, i) => hid(m, "_p38i", i)); hid(C, "_st38", st38); C._kills = null; } });
      // grain_sink → the actor's slide-down + sink steps
      for (const ob of S.objs) {
        const o = ob.o; if (o.type !== "grain_sink") continue; const A = S.actors[o.actor]; if (!A) continue;
        A.do = A.do || []; if (A.do.some((q) => q._gs38 === o)) continue;
        const at = o.at ?? 0, p0 = posBefore(A, at), s = A.s || scaleAt(S.plate, p0[1], p0[0]) * (A.scale || 1); if (!A.s) A.s = s;
        const h = (A.spec && A.spec.height) || 1, dep = o.depth ?? 0.35, dur = o.dur ?? 1.2, Dp = dep * 100 * h * s;
        const st1 = { t: at, go: { to: [p0[0], p0[1] + Dp], gait: "slide", dur, ease: "inOut" }, sink: { depth: 0, to: dep, dur, edge: "straight" } }; hid(st1, "_gs38", o); A.do.push(st1);
        if (o.out) { const du = o.out.dur ?? 1.0, st2 = { t: o.out.at, go: { to: [p0[0], p0[1]], gait: "slide", dur: du, ease: "inOut" }, sink: { depth: dep, to: 0, dur: du, edge: "straight" } }; hid(st2, "_gs38", o); A.do.push(st2); }
        A.do.sort((a, b) => a.t - b.t); hid(o, "_gsP", { p0, Dp, dep, s, h });
      }
      // path_fire → one fuel_sheet per path; crowd kills on it → one fire wave per path
      for (const ob of S.objs.slice()) {
        const o = ob.o; if (o.type !== "path_fire") continue; const lines = o.paths || (o.line ? [o.line] : []), from = o.from || (lines[0] && lines[0][0]), sp = o.speed ?? 260;
        lines.forEach((Lp, k) => {
          const id2 = `${o.id}#${k}`; if (!Lp || Lp.length < 2 || S.objs.some((q) => q.o.id === id2)) return;
          const d0 = from ? Math.hypot(Lp[0][0] - from[0], Lp[0][1] - from[1]) : 0, a0 = (o.at ?? 0) + d0 / sp;
          const fo = { type: "fuel_sheet", id: id2, poly: bufferPoly(S, Lp, o.width ?? 1.6), from: Lp[0], at: a0 - 0.05, dur: 0.01, alpha: 0, sheen: false, burnt: o.burnt ?? true, flames: o.flames, seed: k + 1,
            ignite: { at: a0, from: Lp[0], speed: sp, h: o.h ?? 1.4, n: o.n ?? Math.max(24, Math.round(Lp.length * 10)), low: o.low ?? 0.35, burn: o.burn ?? 4, wind: o.wind ?? 60, smoke: o.smoke ?? true, glow: true, front: true, ...(o.die ? { die: o.die } : {}) } };
          fo._stage = S; const g = el("g", {}, S.back); S.objs.push({ o: fo, g, E: OBJ.fuel_sheet.make(g, fo, sidB(S.shot.id, "pf" + k + "_" + String(o.id))), sortable: false });
        });
      }
      for (const cw of S.crowds) { const C = cw.C; if (!C.kill) continue; const ws = Array.isArray(C.kill) ? C.kill : [C.kill]; let ch = false; const nw = [];
        for (const W of ws) { const pf = W && W.fire && S.objs.find((q) => q.o.type === "path_fire" && q.o.id === W.fire); if (pf) { ch = true; const n = (pf.o.paths || [pf.o.line]).length; for (let k = 0; k < n; k++) nw.push({ ...W, fire: `${W.fire}#${k}` }); } else nw.push(W); }
        if (ch) { C.kill = nw; C._kills = null; } }
      // trample / sink kill events (stage known: herds, funnels)
      for (const cw of S.crowds) {
        const C = cw.C; if (C.kind === "animal" || !C.kill) continue; const ws = (Array.isArray(C.kill) ? C.kill : [C.kill]).filter((W) => W && (W.trample || W.sink)); if (!ws.length) continue;
        const M = new Map(); ws.forEach((W) => M.set(W, W.trample ? trampleEvents(S, C, cw.m, W) : sinkEvents(S, C, cw.m, W))); hid(C, "_b38", M); C._kills = null;
      }
    }
    function post38b(S) {
      for (const cw of S.crowds) {
        const C = cw.C; if (!C._b38) continue;
        const prev = C._e25, members = cw.m;
        C._e25 = (C2, m, mi, tz, plate, z) => {
          const K = crowdKills(C2, members)[mi];
          if (K && K._b38 && tz >= K.t) { const e = K._b38; if (e.kind === "trample") { unSink(m); drawTrampled(C2, m, e, tz - K.t, z); } else drawSunk(C2, m, e, tz - K.t, z, mi); return true; }
          unSink(m);
          return prev ? prev(C2, m, mi, tz, plate, z) : null;
        };
      }
    }
    HOOKS.onMount("e038_b", { pre: pre38b, post: post38b });
  }
  // ---- H2-E038 engine pass B END (stage)
  // ---- motion 18 pass A (action detail: trample + heaps, 2026-11-19) — guides: animals-farm-site.md "Motion 18 A: trample contact, herd
  // gallop, body heaps" (stampede, crowd kill `trample`) and ground-fights.md (same title: the heaps). GATED on motion 18 (S.m18 / crowd
  // C._m18): a shot without it is built and drawn exactly as before. Hooks outside this block (one line each, inert without motion 18):
  // OBJ.stampede.draw → A18.stpDraw (the herd at a real gallop) and the `OBJ.__stp38` export after OBJ.stampede (herd geometry).
  // Mount: wraps H2_E025.mount — after it, on an m18 shot: (1) every crowd `trample` wave is re-made as contact events (react → struck by
  // ONE beast → thrown / spun / over / under / into → tumble → rest; the beast jolts), (2) the shot's heap registry S._h18 (every dead
  // body's rest: shape, orientation, slide, drape over the bodies under it and over `heap.over` obstacles), (3) a member hook (C._e25)
  // that draws trampled, killed and lying (`rest` / `heap`) members from it, plus a dust + debris burst layer per trample hit.
  {
    const A18 = {};
    const q1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), q3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const hidA = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
    const fr = (k) => (hash(String(k)) % 10007) / 10007;
    const UMA = 100 / 1.75; // figure units per metre
    const SHUT = { eyes: "closed", mouth: "none", noBlink: true };
    const mapJ = (J, f) => { const o = { ...J }; for (const k of ["hip", "neck", "sh"]) if (J[k]) o[k] = f(J[k]); for (const k of ["knee", "foot", "toe", "elbow", "hand"]) if (J[k]) o[k] = J[k].map(f); if (J.head) o.head = { ...J.head, c: f(J.head.c) }; return o; };
    const lowY = (J) => { let y = J.head.c[1] + 9.5; for (const k of ["hip", "neck", "sh"]) y = Math.max(y, J[k][1]); for (const k of ["knee", "foot", "toe", "elbow", "hand"]) for (const p of J[k]) y = Math.max(y, p[1]); return y; };
    const pts = (J) => [J.hip, J.neck, J.sh, ...J.knee, ...J.foot, ...J.toe, ...J.elbow, ...J.hand, J.head.c];
    const ell = (cx, cy, rx, ry) => `M${q1(cx - rx)},${q1(cy)} a${q1(rx)},${q1(ry)} 0 1,0 ${q1(2 * rx)},0 a${q1(rx)},${q1(ry)} 0 1,0 ${q1(-2 * rx)},0 Z`;
    if (!OBJ.__l18a) Object.defineProperty(OBJ, "__l18a", { value: { make: () => ({}), draw: () => {} }, enumerable: false });
    const layerA = (S) => { const o = { type: "__l18a", z: -1e4 }, g = el("g", { opacity: 0 }, null); S.objs.push({ o, g, E: {}, sortable: true }); return { g, o }; };

    // ================================================================ (1) the herd at a real gallop (stampede, motion 18)
    // A four-beat gallop (hind far, hind near, fore far, fore near; each hoof on the ground 42 % of the stride, folded high in the swing),
    // the body rising and dipping on the planted leg and rocking nose-down / nose-up, head and neck LOW and pumping, tail streaming.
    function gallop(u) {
      const leg = (off, fore) => { const w = (((u - off) % 1) + 1) % 1, st = 0.42, A1 = fore ? 44 : 30, A2 = fore ? -26 : -46;
        if (w < st) { const v = w / st; return { a: A1 + (A2 - A1) * v, k: 10 * Math.sin(Math.PI * v) }; }
        const v = (w - st) / (1 - st), e = v * v * (3 - 2 * v); return { a: A2 + (A1 - A2) * e, k: (fore ? 104 : 80) * Math.sin(Math.PI * v) }; };
      const th = 2 * Math.PI * u;
      return { legs: [leg(0.57, true), leg(0.45, true), leg(0.12, false), leg(0, false)], neck: -20 + 9 * Math.sin(th + 1.2), tilt: 5 * Math.sin(th - 0.9), tail: 1.3 + 0.3 * Math.sin(th) };
    }
    // leg state for the code front / back views: { st: on the ground?, v: 0..1 through that phase }
    const legPh = (u, off) => { const w = (((u - off) % 1) + 1) % 1; return w < 0.42 ? { st: true, v: w / 0.42 } : { st: false, v: (w - 0.42) / 0.58 }; };
    function x18(M) { // extra nodes of a beast (made on its first m18 frame)
      if (M._x18) return M._x18;
      const X = { back: el("path", { fill: M.col.body, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, M.fv), hoofB: el("path", { fill: "#2a2420" }, M.fv), hoofF: el("path", { fill: "#2a2420" }, M.fv), sole: el("path", { fill: "#d6c9ab", stroke: INK, "stroke-width": 0.8 }, M.fv) };
      M.fv.insertBefore(X.back, M.fv.firstChild); M.fv.insertBefore(X.hoofB, M.body);
      for (const L of [M.legB, M.legF]) { L.i.setAttribute("stroke-width", 6.2); L.c.setAttribute("stroke-width", 3.4); } // slimmer legs than the pass-B drawing
      X.dust = [0, 1, 2, 3].map(() => { const d = el("ellipse", { fill: "#cbbd9b", opacity: 0 }, M.L.g); M.L.g.insertBefore(d, M.side); return d; });
      return hidA(M, "_x18", X);
    }
    A18.stpDraw = (E, o, t, on, S, X) => {
      const T = X.stpPrep(o, S), dk = o.dust ?? 1, a0 = o.at ?? 0;
      for (const M of E.M) {
        const q = on || t >= a0 ? X.stpMember(o, T, M, t) : null;
        if (!q) { X.vis(M.L.g, false); M.L.o.z = -1e4; continue; }
        X.vis(M.L.g, true);
        const xx = x18(M), v1 = (M.ph * 7.31) % 1, v2 = (M.ph * 3.17 + 0.37) % 1, sz = 0.9 + 0.2 * v1, s = q.s * sz;
        let jolt = 0; for (const th of M._h18 || []) { const a = t - th; if (a >= 0 && a < 0.5) jolt = Math.max(jolt, a < 0.06 ? a / 0.06 : Math.pow(1 - (a - 0.06) / 0.44, 1.5)); }
        const pl = Math.hypot(q.dx, q.dy) || 1, ux = q.dx / pl, uy = q.dy / pl, pxm = pl / 0.6; // screen px per metre along the run
        const x = q.x - ux * pxm * 0.3 * jolt, y = q.y - uy * pxm * 0.3 * jolt;
        M.L.o.z = y;
        const u = q.d / (3.0 * sz) + M.ph, th = 2 * Math.PI * u;
        const r = Math.abs(q.dy) / (Math.abs(q.dx) + 1e-6), depth = r > 1.1 && !T.GM.flat;
        xx.back.setAttribute("d", ""); xx.hoofB.setAttribute("d", ""); xx.hoofF.setAttribute("d", ""); xx.sole.setAttribute("d", "");
        if (!depth) {
          X.vis(M.side, true); X.vis(M.fv, false);
          const kit = H.animalKit(M.spec.species), face = q.dx >= 0 ? 1 : -1, hs = (M.spec.height || 1);
          let pose = kit.bird ? kit.cycle("run")(u) : gallop(u);
          if (jolt > 0.01 && !kit.bird) pose = { ...pose, neck: pose.neck + 30 * jolt, tilt: (pose.tilt || 0) + (v2 < 0.5 ? 8 : -6) * jolt, legs: pose.legs.map((L, i) => (i < 2 ? { a: L.a - 12 * jolt, k: L.k + 46 * jolt } : L)) };
          // a run across the depth at a slant: the side view foreshortened (three-quarter)
          const kx = r <= 0.45 || T.GM.flat ? 1 : clamp(1 - ((r - 0.45) / 0.65) * 0.42, 0.58, 1), yb = y - 1.2 * Math.abs(Math.sin(th)) * s;
          draw(M.F, { x, y: yb, s, face, pose, t: t + M.ph, noShadow: false });
          if (kx < 1) M.F.g.setAttribute("transform", `translate(${q1(x)},${q1(yb)}) scale(${q3(face * s * kx * hs)},${q3(s * hs)})`);
        } else {
          X.vis(M.side, false); X.vis(M.fv, true);
          const toward = q.dy > 0, c = M.col, b = -2.2 * Math.abs(Math.sin(th)) + 3 * jolt, roll = 3.5 * Math.sin(th + 0.4) + (v2 < 0.5 ? 9 : -9) * jolt;
          M.fv.setAttribute("transform", `translate(${q1(x)},${q1(y)}) scale(${q3(s)}) rotate(${q1(roll)} 0 -30)`);
          const lg = (L, d) => { L.i.setAttribute("d", d); L.c.setAttribute("d", d); };
          const P2 = (p) => q1(p[0]) + "," + q1(p[1]);
          if (toward) { // ---- coming AT the camera: chest and shoulders, the head held LOW in front, forelegs pumping
            const fore = [0.57, 0.45].map((off, i) => { const sx = i ? 1 : -1, L = legPh(u, off), top = [sx * 10, -36 + b];
              let hy, kn, hx = sx * 10.5;
              if (L.st) { hy = 3 - 5 * L.v; kn = [sx * 10.8, (top[1] + hy) / 2 + 1]; }
              else { const lf = Math.sin(Math.PI * L.v); hy = -2 + 5 * L.v - 17 * lf; kn = [sx * (11 + 1.6 * lf), (top[1] + hy) / 2 + 7 * lf]; hx = sx * (9.6 - 1.2 * lf); }
              return { top, kn, hf: [hx, hy] }; });
            const hind = [0.12, 0].map((off, i) => { const sx = i ? 1 : -1, L = legPh(u, off), top = [sx * 7, -34 + b], hy = L.st ? -4 + 2 * L.v : -4 - 9 * Math.sin(Math.PI * L.v); return { top, kn: [sx * 7.6, (top[1] + hy) / 2], hf: [sx * 7, hy] }; });
            lg(M.legF, fore.map((l) => `M${P2(l.top)} L${P2(l.kn)} L${P2(l.hf)}`).join(" "));
            lg(M.legB, hind.map((l) => `M${P2(l.top)} L${P2(l.kn)} L${P2(l.hf)}`).join(" "));
            xx.hoofF.setAttribute("d", fore.map((l) => ell(l.hf[0], l.hf[1] + 0.6, 3.7, 2.1)).join(" "));
            xx.hoofB.setAttribute("d", hind.map((l) => ell(l.hf[0], l.hf[1] + 0.4, 2.8, 1.6)).join(" "));
            xx.back.setAttribute("d", ell(0, -64.5 + b, 14, 6.5));
            M.body.setAttribute("d", `M-20,${q1(-58 + b)} C-21,${q1(-66 + b)} 21,${q1(-66 + b)} 20,${q1(-58 + b)} C19,${q1(-46 + b)} 15,${q1(-36 + b)} 9,${q1(-33 + b)} C4,${q1(-31 + b)} -4,${q1(-31 + b)} -9,${q1(-33 + b)} C-15,${q1(-36 + b)} -19,${q1(-46 + b)} -20,${q1(-58 + b)} Z`);
            M.patch.setAttribute("d", ell(10, -54 + b, 6.5, 5));
            M.tail.setAttribute("d", ""); M.tuft.setAttribute("rx", 0); M.tuft.setAttribute("ry", 0);
            const hy = -41 + b + 2.2 * Math.sin(th + 1.2) - 7 * jolt;
            M.ears.setAttribute("d", [-1, 1].map((sx) => `M${sx * 9},${q1(hy - 11)} Q${sx * 16},${q1(hy - 15)} ${sx * 21},${q1(hy - 9)} Q${sx * 15},${q1(hy - 7)} ${sx * 9},${q1(hy - 8)} Z`).join(" "));
            const hd = [-1, 1].map((sx) => `M${sx * 7},${q1(hy - 14)} Q${sx * 15},${q1(hy - 17)} ${sx * 17},${q1(hy - 24)}`).join(" "); M.hornI.setAttribute("d", hd); M.horn.setAttribute("d", hd);
            M.head.setAttribute("d", `M-9.5,${q1(hy - 13)} C-11,${q1(hy)} -7.5,${q1(hy + 8)} -6.8,${q1(hy + 12)} C-5.5,${q1(hy + 16)} 5.5,${q1(hy + 16)} 6.8,${q1(hy + 12)} C7.5,${q1(hy + 8)} 11,${q1(hy)} 9.5,${q1(hy - 13)} C5,${q1(hy - 16.5)} -5,${q1(hy - 16.5)} -9.5,${q1(hy - 13)} Z`);
            M.blaze.setAttribute("d", `M-3,${q1(hy - 14)} L3,${q1(hy - 14)} L1.8,${q1(hy + 8)} L-1.8,${q1(hy + 8)} Z`);
            M.muz.setAttribute("cx", 0); M.muz.setAttribute("cy", q1(hy + 12)); M.muz.setAttribute("rx", 7); M.muz.setAttribute("ry", 4.4);
            M.dots.setAttribute("d", [ell(-5.8, hy - 3, 1.7, 1.7), ell(5.8, hy - 3, 1.7, 1.7), ell(-2.6, hy + 12.6, 1.1, 1.1), ell(2.6, hy + 12.6, 1.1, 1.1)].join(" "));
          } else { // ---- running AWAY: the rump (two haunches), hind legs kicking back at the camera (hoof soles), forelegs beyond
            const hind = [0.12, 0].map((off, i) => { const sx = i ? 1 : -1, L = legPh(u, off), top = [sx * 12, -35 + b], lf = L.st ? 0 : Math.sin(Math.PI * L.v);
              const hk = [sx * (9.6 - lf), -17 + b * 0.4 - 4 * lf], hf = [sx * (12.4 + 1.6 * lf), (L.st ? 1.5 * L.v : 0) - 14 * lf]; return { top, kn: hk, hf, lf }; }); // cow-hocked: hocks in, hooves out
            const fore = [0.57, 0.45].map((off, i) => { const sx = i ? 1 : -1, L = legPh(u, off), top = [sx * 5, -31 + b], hy = L.st ? -5 : -5 - 8 * Math.sin(Math.PI * L.v); return { top, kn: [sx * 5.6, (top[1] + hy) / 2], hf: [sx * 5, hy] }; });
            lg(M.legF, hind.map((l) => `M${P2(l.top)} L${P2(l.kn)} L${P2(l.hf)}`).join(" "));
            lg(M.legB, fore.map((l) => `M${P2(l.top)} L${P2(l.kn)} L${P2(l.hf)}`).join(" "));
            xx.hoofF.setAttribute("d", hind.map((l) => ell(l.hf[0], l.hf[1] + 0.6, 3.8, 2.2)).join(" "));
            xx.hoofB.setAttribute("d", fore.map((l) => ell(l.hf[0], l.hf[1] + 0.4, 2.7, 1.5)).join(" "));
            xx.sole.setAttribute("d", hind.filter((l) => l.lf > 0.3).map((l) => ell(l.hf[0], l.hf[1] - 0.6, 2.8, 1.4)).join(" "));
            xx.back.setAttribute("d", ell(0, -66 + b, 15, 7.5));
            M.body.setAttribute("d", `M-19,${q1(-56 + b)} C-21,${q1(-64 + b)} -15,${q1(-68 + b)} -8,${q1(-67 + b)} C-3,${q1(-66 + b)} 3,${q1(-66 + b)} 8,${q1(-67 + b)} C15,${q1(-68 + b)} 21,${q1(-64 + b)} 19,${q1(-56 + b)} C18.5,${q1(-44 + b)} 16,${q1(-31 + b)} 7,${q1(-29.5 + b)} C3,${q1(-29 + b)} 1,${q1(-32 + b)} 0,${q1(-35 + b)} C-1,${q1(-32 + b)} -3,${q1(-29 + b)} -7,${q1(-29.5 + b)} C-16,${q1(-31 + b)} -18.5,${q1(-44 + b)} -19,${q1(-56 + b)} Z`);
            M.patch.setAttribute("d", ell(-9, -57 + b, 7, 6));
            const tw = Math.sin(th), te = [9 * Math.sin(th + 0.6), -42 + b - 6 * Math.abs(tw)]; M.tail.setAttribute("d", `M0,${q1(-65 + b)} Q${q1(tw * 4)},${q1(-55 + b)} ${q1(te[0])},${q1(te[1])}`);
            M.tuft.setAttribute("cx", q1(te[0])); M.tuft.setAttribute("cy", q1(te[1] + 3)); M.tuft.setAttribute("rx", 2.6); M.tuft.setAttribute("ry", 4);
            const hy = -73 + b + 1.6 * Math.sin(th + 1.2) + 3 * jolt;
            M.ears.setAttribute("d", [-1, 1].map((sx) => `M${sx * 10},${q1(hy)} Q${sx * 16},${q1(hy - 3)} ${sx * 20},${q1(hy + 1)} Q${sx * 15},${q1(hy + 2.5)} ${sx * 10},${q1(hy + 2)} Z`).join(" "));
            const hd = [-1, 1].map((sx) => `M${sx * 6},${q1(hy - 1)} Q${sx * 10},${q1(hy - 5)} ${sx * 11},${q1(hy - 9)}`).join(" "); M.hornI.setAttribute("d", hd); M.horn.setAttribute("d", hd);
            M.head.setAttribute("d", ell(0, hy + 0.5, 7, 3.2)); M.blaze.setAttribute("d", ""); M.muz.setAttribute("rx", 0); M.muz.setAttribute("ry", 0); M.dots.setAttribute("d", "");
          }
        }
        // dust kicked up at every hoof strike, left behind on the ground where it rose (it does not travel with the beast)
        M.dust.forEach((D) => D.setAttribute("opacity", 0));
        const P = 0.55;
        xx.dust.forEach((D, k) => {
          const age = (((t / P + k / 4 + M.ph) % 1) + 1) % 1 * P, qs = dk ? X.stpMember(o, T, M, t - age) : null;
          if (!qs || t - age < a0) { D.setAttribute("opacity", 0); return; }
          const kp = qs.s * UMA, w = age / P, ql = Math.hypot(qs.dx, qs.dy) || 1, side = ((k % 3) - 1) * 0.45;
          D.setAttribute("cx", q1(qs.x - (qs.dx / ql) * kp * 0.5 + side * kp)); D.setAttribute("cy", q1(qs.y - kp * (0.08 + 0.35 * w)));
          D.setAttribute("rx", q1(kp * (0.16 + 0.34 * w))); D.setAttribute("ry", q1(kp * (0.1 + 0.2 * w))); D.setAttribute("opacity", q3(0.36 * dk * (1 - w) * Math.min(1, w * 6)));
        });
      }
    };

    // ================================================================ (2) trample contact (crowd kill `trample`, motion 18)
    // react (`react: { run, brace, turn }` weights, 0.38 / 0.34 / 0.28; notice 2.5–5.5 m before the beast) → struck by ONE beast →
    // `falls: { thrown, under, spun?, over?, into? }` (a thrown / under-only list splits on its own: thrown → up and back / spun / over the
    // shoulder, under → under the hooves / knocked into the next dead one) → the body tumbles along the herd's path → rests (heap).
    const FLAIL = (v) => ({ lean: -18 + 10 * v, ht: -14, legs: [{ a: 34 + 20 * v, k: 50 }, { a: -16, k: 30 + 20 * v }], arms: [{ a: 158 - 30 * v, e: 24 }, { a: 118 + 20 * v, e: 36 }] });
    const BRACE = (v) => ({ lean: -14 - 6 * v, ht: -12, legs: [{ a: 24, k: 14 }, { a: -22, k: 10 }], arms: [{ a: 150 + 10 * v, e: -40 }, { a: 125, e: -30 }] });
    const TURN = (v) => ({ lean: -6, ht: -22, legs: [{ a: 8, k: 6 }, { a: -10, k: 4 }], arms: [{ a: 96 + 20 * v, e: -14 }, { a: 84, e: -20 }] });
    function trample18(S, C, members, W, X) {
      const src = W.trample, ob = S.objs.find((q) => q.o.type === "stampede" && q.o.id === src), hc = !ob && S.crowds.find((cw) => cw.C.id === src && cw.C.kind === "animal");
      if (!ob && !hc) return null;
      const o = ob && ob.o, T = ob ? X.stpPrep(o, S) : null, herd = ob ? (ob.E && ob.E.M) || [] : hc.m;
      const frac = W.frac ?? 1, Wt = W.falls || { thrown: 0.55, under: 0.45 }, hitR = ob ? o.hit ?? 1.1 : 0.9, Wr = W.react && typeof W.react === "object" ? W.react : W.react === true ? { run: 0.38, brace: 0.34, turn: 0.28 } : null; // the automatic reactions are motion 18 B's (crowd `react`); `kill.react` adds these last-metre ones
      const t1 = (S.shotDur || 8) + 0.5, sOf = (x, y) => scaleAt(S.plate, y, x, C.ground) * (C.scale || 1);
      const kp0 = ob ? 0 : sOf((C.area[0] + C.area[2]) / 2, (C.area[1] + C.area[3]) / 2) * UMA;
      const G = (x, y) => (ob ? T.GM.toG(x, y) : [x / kp0, y / (0.35 * kp0)]);
      const Sx = (g) => { if (ob) { const p = T.GM.toS(g[0], g[1]); return [p[0], p[1]]; } return [g[0] * kp0, g[1] * 0.35 * kp0]; };
      const beasts = (t) => (ob ? herd.map((M, j) => { if (t <= (o.at ?? 0)) return null; const q = X.stpMember(o, T, M, t); return q ? { j, x: q.x, y: q.y, g: q.g, dir: q.dir } : null; }).filter(Boolean)
        : herd.map((hm, j) => { const cs = crowdState(hc.C, hm, t); if (!cs.mv || !(cs.mv.u > 0 && cs.mv.u < 1)) return null; const d0 = [cs.mv.tx - cs.mv.sx, (cs.mv.ty - cs.mv.sy) / 0.35], L = Math.hypot(d0[0], d0[1]) || 1; return { j, x: cs.x, y: cs.y, g: G(cs.x, cs.y), dir: [d0[0] / L, d0[1] / L] }; }).filter(Boolean));
      const sd = (i, k) => fr(`${C.seed ?? ""}|t18|${src}|${i}|${k}`);
      const pick = (Wx, r, keys) => { const tot = keys.reduce((a, k) => a + (Wx[k] || 0), 0) || 1; let acc = 0; for (const k of keys) { acc += (Wx[k] || 0) / tot; if (r < acc) return k; } return keys[keys.length - 1]; };
      const faceAt = (m, t) => { const cs = crowdState(C, m, t); return cs.mv && cs.mv.u < 1 ? (cs.mv.tx > cs.mv.sx ? 1 : -1) : cs.dir || m.face; };
      const ev = members.map(() => null), R = members.map((m) => ({ done: ((m.ph * 613.7) % 1) >= frac, rx: null }));
      const gNow = (i, t) => { const Q = R[i]; if (Q.rx) return Q.rx === "run" ? [Q.g0[0] + Q.fd[0] * Q.vr * Math.max(0, t - Q.tn - 0.1), Q.g0[1] + Q.fd[1] * Q.vr * Math.max(0, t - Q.tn - 0.1)] : Q.g0; const p = crowdState(C, members[i], t); return G(p.x, p.y); };
      const fall = (i, t, h, gC, kind0, push) => { // the event of member i struck at t (by beast h, or knocked by a body: push)
        const m = members[i], Q = R[i], dir = h ? h.dir : push.dir, perp = [-dir[1], dir[0]], s0 = Sx(gC), s1 = Sx([gC[0] + dir[0], gC[1] + dir[1]]);
        const fT = Math.sign(s1[0] - s0[0]) || (sd(i, 1) < 0.5 ? 1 : -1), fv = Q.rx ? Q.face : faceAt(m, t), sg = fv === fT ? 1 : -1;
        const latS = h ? (Math.sign((gC[0] - h.g[0]) * perp[0] + (gC[1] - h.g[1]) * perp[1]) || (sd(i, 2) < 0.5 ? 1 : -1)) : (sd(i, 2) < 0.5 ? 1 : -1);
        const r4 = sd(i, 4), r5 = sd(i, 5), r6 = sd(i, 6);
        let rs = kind0;
        if (!rs) { const keys = ["thrown", "under", "spun", "over", "into"].filter((k) => Wt[k]); rs = pick(Wt, sd(i, 3), keys.length ? keys : ["thrown"]);
          if (rs === "thrown" && Wt.spun == null && Wt.over == null) rs = r4 < 0.5 ? "thrown" : r4 < 0.75 ? "spun" : "over";
          else if (rs === "under" && Wt.into == null && r5 < 0.3) rs = "into"; }
        const e = { kind: "trample", m18: true, rs, t, tn: Q.rx ? Q.tn : t, react: Q.rx, face: fv, g0: Q.g0, fd: Q.fd, vr: Q.vr, gC, dir, perp, sg, fT, j: h ? h.j : -1, v: r6 };
        if (rs === "into") { // knocked into the next dead one ahead: it flies at it, the other goes down under it
          let tg = -1, bd = 1e9;
          members.forEach((m2, k) => { if (k === i || R[k].done) return; const g2 = gNow(k, t), dx = g2[0] - gC[0], dz = g2[1] - gC[1], al = dx * dir[0] + dz * dir[1], la = Math.abs(-dx * dir[1] + dz * dir[0]); if (al > 0.3 && al < 2.4 && la < 1.3 && al + la < bd) { bd = al + la; tg = k; } });
          if (tg < 0) rs = e.rs = "under";
          else { const g2 = gNow(tg, t), Ax = g2[0] - gC[0], Az = g2[1] - gC[1]; e.A = Ax * dir[0] + Az * dir[1] + 0.25; e.lat = -Ax * dir[1] + Az * dir[0]; e.H = 0.35; e.Tf = 0.3; e.Tr = 0.25; e.Tt = 0.3; e.rotF = sg * 70; e.rotT = sg * 90; e.into = tg;
            R[tg].done = true; ev[tg] = fall(tg, t + 0.26, null, g2, "knocked", { dir }); }
        }
        if (rs === "thrown") { e.A = 1.4 + 1.4 * r4; e.lat = (r5 - 0.5) * 0.8 + latS * 0.3; e.H = 0.5 + 0.5 * r6; e.Tf = 0.42 + 0.18 * r4; e.Tr = 0.4 + 0.8 * r5; e.Tt = 0.45 + 0.3 * r5; e.rotF = sg * (110 + 30 * r6); e.rotT = sg * (e.Tr > 1.1 ? 450 : 90); }
        else if (rs === "spun") { e.A = 0.6 + 0.6 * r4; e.lat = latS * (0.6 + 0.5 * r5); e.H = 0.35 + 0.3 * r6; e.Tf = 0.45; e.Tr = 0.35 + 0.4 * r5; e.Tt = 0.35; const se = r6 < 0.5 ? 1 : -1; e.rotF = se * 70; e.rotT = se * 90; e.spin = 3; }
        else if (rs === "over") { e.A = -0.2 + 0.6 * r4; e.lat = latS * (0.5 + 0.6 * r5); e.H = 0.95 + 0.45 * r6; e.Tf = 0.72 + 0.15 * r4; e.Tr = 0.25; e.Tt = 0.3; e.rotF = -sg * 260; e.rotT = -sg * 270; }
        else if (rs === "under") { e.A = 0.2; e.lat = (r5 - 0.5) * 0.4; e.H = 0; e.Tf = 0.18; e.D = 0.7 + 0.9 * r5; e.Td = 0.8; e.rotF = sg * 90; e.rotT = sg * 90; e.Tr = e.D; e.Tt = e.Td; }
        else if (rs === "knocked") { e.A = 0.5 + 0.4 * r4; e.lat = (r5 - 0.5) * 0.3; e.H = 0.08; e.Tf = 0.3; e.Tr = 0.15; e.Tt = 0.25; e.rotF = sg * 80; e.rotT = sg * 90; }
        e.style18 = { thrown: "thrown", spun: "spin", over: "fold", under: sg > 0 ? "fwd" : "back", into: "crumple", knocked: "knees" }[rs] || "back"; // the fall style it really takes (crowd kill list, gates)
        const gp = (al, la) => [gC[0] + dir[0] * al + perp[0] * la, gC[1] + dir[1] * al + perp[1] * la];
        e.gp = gp; e.gR = gp(e.A + e.Tr, e.lat); e.gL = gp(e.A, e.lat);
        if (h && ob && herd[h.j]) { const M = herd[h.j]; hidA(M, "_h18", (M._h18 || []).concat([t])); }
        return e;
      };
      for (let t = Math.max(0, W.at ?? 0); t <= t1; t += 0.04) {
        const Hd = beasts(t); if (!Hd.length) continue;
        members.forEach((m, i) => {
          const Q = R[i]; if (Q.done) return;
          const g = gNow(i, t);
          if (!Q.rx && Wr) { // notice the nearest beast coming at it
            let best = null; const nd = 2.5 + 3 * sd(i, 7);
            for (const h of Hd) { const dx = g[0] - h.g[0], dz = g[1] - h.g[1], al = dx * h.dir[0] + dz * h.dir[1], la = -dx * h.dir[1] + dz * h.dir[0]; if (al > 0 && al < nd && Math.abs(la) < 2.4 && (!best || al < best.al)) best = { h, al, la }; }
            if (best) {
              const rx = pick(Wr, sd(i, 8), ["run", "brace", "turn"]), dir = best.h.dir, perp = [-dir[1], dir[0]], side = Math.sign(best.la) || (sd(i, 9) < 0.5 ? 1 : -1);
              Q.rx = rx; Q.tn = t; Q.g0 = g;
              if (rx === "run") { const f = [dir[0] * 0.8 + perp[0] * side * 0.6, dir[1] * 0.8 + perp[1] * side * 0.6], L = Math.hypot(f[0], f[1]) || 1; Q.fd = [f[0] / L, f[1] / L]; Q.vr = 3.2 + 1.2 * sd(i, 10); const a = Sx(g), b = Sx([g[0] + Q.fd[0], g[1] + Q.fd[1]]); Q.face = Math.sign(b[0] - a[0]) || 1; }
              else { const a = Sx(g); Q.face = Math.sign(best.h.x - a[0]) || 1; }
            }
          }
          // contact with a beast's body (≈ 2.6 m nose to tail, 1.7 m with the victim's own width), and the closest pass so far
          let h = null;
          for (const q of Hd) { const dx = g[0] - q.g[0], dz = g[1] - q.g[1], dm = Math.max(Math.abs(dx * q.dir[0] + dz * q.dir[1]) / (1.3 * hitR / 1.1), Math.abs(-dx * q.dir[1] + dz * q.dir[0]) / (0.85 * hitR / 1.1));
            if (dm < 1 && !h) h = q; if (!Q.best || dm < Q.best.dm) Q.best = { dm, t, q, g }; }
          if (!h) return;
          Q.done = true; ev[i] = fall(i, t, h, gNow(i, t), null, null);
        });
        if (R.every((Q) => Q.done)) break;
      }
      // swept up: inside the herd's band, missed by every body only narrowly → struck at its closest pass (`reach`, 1.5 body sizes)
      R.forEach((Q, i) => { if (!Q.done && Q.best && Q.best.dm < (W.reach ?? 1.5)) { Q.done = true; ev[i] = fall(i, Q.best.t, Q.best.q, Q.best.g, null, null); } });
      // the ones that reacted and got clear: they keep running / stay braced (never struck)
      R.forEach((Q, i) => { if (!Q.done && Q.rx) ev[i] = { kind: "trample", m18: true, rs: "clear", t: 1e9, tn: Q.tn, react: Q.rx, face: Q.face, g0: Q.g0, fd: Q.fd, vr: Q.vr, gC: Q.g0, gL: Q.g0, gR: Q.g0, dir: [1, 0], v: sd(i, 6) }; });
      // under the hooves: the beasts that run over the body after it went down (jolts)
      ev.forEach((e) => { if (!e || e.rs !== "under") return; e.jolts = []; let last = -1;
        for (let t = e.t + 0.12; t <= Math.min(t1, e.t + 2.5); t += 0.04) { const v = clamp((t - e.t - e.Tf) / e.Td, 0, 1), g = e.gp(e.A + e.D * EASE.out(v), e.lat); if (t - last > 0.18 && beasts(t).some((q) => Math.hypot(g[0] - q.g[0], g[1] - q.g[1]) < hitR * 0.9)) { e.jolts.push(t - e.t); last = t; if (e.jolts.length >= 5) break; } } });
      // screen points for the draw
      ev.forEach((e) => { if (!e) return; e.Sx = Sx; const pc = Sx(e.gC), pl = Sx(e.gL); e.pc = pc; e.kc = sOf(pc[0], pc[1]) * UMA; e.pl = pl; e.kl = sOf(pl[0], pl[1]) * UMA; e.sOf = sOf;
        const a = Sx(e.gC), b = Sx([e.gC[0] + e.dir[0], e.gC[1] + e.dir[1]]); e.sd = [b[0] - a[0], b[1] - a[1]]; e.depthRun = Math.abs(e.sd[1]) > 1.1 * Math.abs(e.sd[0]); });
      return ev;
    }
    // where an event's body is at tau (s after the hit): ground point, lift (m), rotation (deg), drawing face
    function trPos(e, tau) {
      if (tau < e.Tf) { const u = clamp(tau / e.Tf, 0, 1), ue = e.rs === "under" ? smooth(u) : 1 - Math.pow(1 - u, 1.3);
        let face = e.face; if (e.spin && u < 0.7) face = Math.floor(tau / 0.08) % 2 ? -e.face : e.face;
        return { g: e.gp(e.A * ue, e.lat * ue), lift: e.H * 4 * u * (1 - u), rot: e.rotF * (e.rs === "under" ? smooth(u) : u), face, phase: 1 }; }
      const v = clamp((tau - e.Tf) / e.Tt, 0, 1), ve = EASE.out(v);
      let lift = v < 0.5 ? 0.12 * e.H * Math.sin(Math.PI * v * 2) : 0, rot = lerp(e.rotF, e.rotT, ve), al = e.A + e.Tr * ve;
      if (e.jolts) for (const j of e.jolts) { const a = tau - j; if (a >= 0 && a < 0.2) { const k = Math.sin(Math.PI * a / 0.2); lift = Math.max(lift, 0.07 * k); rot += 7 * k * (j * 37 % 2 < 1 ? 1 : -1); } }
      return { g: e.gp(al, e.lat), lift, rot, face: e.face, phase: v < 1 ? 2 : 3 };
    }

    // ================================================================ (3) heaps: where and how every dead body of an m18 shot rests
    // Rest shapes (the motion-11 / 15 set) + an ORIENTATION per body (across the frame either way round, diagonal = foreshortened and slanted
    // into the depth, along the depth = the depth-lying poses), bodies that settle on earlier ones DRAPE over them (lifted where they
    // overlap, drawn on top), bodies on a `heap.over` obstacle fold over it, `lie` fields gather into piles. Crowd `heap` (m18):
    // false (off) | { at: [[x, y], …] (pile centres; default 1–4 seeded in the area), pull? (0.5: how far bodies gather to them), over?:
    // [[x0, y0, x1, y1, h (m)], …] (a rail / bale / trough edge: its foot line + height), tilt? (deg: a slope), orient?: { across, diag,
    // depth } (weights), shapes?: [rest pose names] }.
    const BACK_SH = ["rest_back", "rest_back_arms", "rest_back_knee", "rest_curl"], FRONT_SH = ["rest_front_reach", "rest_front_leg", "rest_front_reach", "rest_knees_fold"];
    const depthPose = (v, w, toward) => (toward
      ? { view: "front", rot: 180, pivot: [0, -46], squashY: 0.34 + 0.08 * v, squashAt: [0, -7], legs: [{ a: 2 + 16 * w, k: 34 * v }, { a: 2 + 6 * v, k: 4 }], arms: [{ a: 14 + 150 * w, e: 10 }, { a: 18 + 120 * v, e: 20 }] }
      : { view: "front", squashY: 0.27 + 0.05 * v, squashAt: [0, 0], legs: [{ a: 22 + 10 * w, k: 18 * v }, { a: 18 - 6 * v, k: 3 }], arms: [{ a: 86 + 60 * w, e: 8 }, { a: 80 - 30 * v, e: 14 }] });
    function drapeJ(Hu, v) { // folded over an obstacle Hu units high: hips on top, torso + arms hanging down in front, legs behind
      const lean = Math.min(140, Math.acos(clamp((10 - Hu) / 39.5, -1, 1)) / D2R - 4);
      const legs = Hu >= 44 ? [{ a: -32 - 10 * v, k: 18 }, { a: -22, k: 34 }] : [{ ik: [-14 - 8 * v, -1], bend: "fwd" }, { ik: [-24, -1], bend: "fwd" }];
      let J = joints({ lean, bob: 46 - Hu, ht: 26 + 20 * v, legs, arms: [{ a: 4 + 10 * v, e: 6 }, { a: -6, e: 12 }] });
      if (J.hand.some((p) => p[1] > -1)) J = joints({ lean, bob: 46 - Hu, ht: 26 + 20 * v, legs, arms: [{ ik: [J.sh[0] + 6, -1], elbow: "fwd" }, { ik: [J.sh[0] + 13, -1], elbow: "fwd" }] });
      return J;
    }
    const orientW = (C, depthRun) => (C.heap && C.heap.orient) || (depthRun === true ? { across: 0.15, diag: 0.3, depth: 0.55 } : depthRun === false ? { across: 0.45, diag: 0.4, depth: 0.15 } : { across: 0.5, diag: 0.3, depth: 0.2 });
    // the rest joints of one body: shape (by the way it fell: back / front), orientation, slope tilt
    // heapfix 2026-11-20: a body "along the depth" was a front view squashed to 0.27–0.42 — from a high camera it read as a short standing
    // figure (arms up / legs up) in a grey oval. Now it is a rest shape lying on a STEEP DIAGONAL: φ = 25–40° off the depth axis, x × sin φ,
    // its length running down / up the screen by cos φ × kz (kz = the plate's ground foreshortening at the body: (y − horizon) / f), the
    // head toward the camera or away; its shadow = a long low ellipse on that floor line (lieShadow18).
    const kz18 = (S, C, x, y) => { const s0 = scaleAt(S.plate, y, x, C.ground), s1 = scaleAt(S.plate, y + 24, x, C.ground), d = (s1 - s0) / 24; return d > 1e-5 ? clamp(s0 / d / 1700, 0.22, 0.6) : 0.35; };
    function restJ(C, key, sgn, depthRun, towardCam, kz) {
      const v = fr(key + "|v"), w = fr(key + "|w"), Wo = orientW(C, depthRun), tot = (Wo.across || 0) + (Wo.diag || 0) + (Wo.depth || 0) || 1, r = fr(key + "|o") * tot;
      const kind = r < (Wo.across || 0) ? "across" : r < (Wo.across || 0) + (Wo.diag || 0) ? "diag" : "depth";
      let J;
      let dsh = 0;
      if (kind === "depth" && kz == null) J = joints(depthPose(v, w, towardCam ?? fr(key + "|tw") < 0.5));
      else {
        const L = (C.heap && C.heap.shapes) || (sgn > 0 ? FRONT_SH : sgn < 0 ? BACK_SH : BACK_SH.concat(FRONT_SH)), nm = L[Math.floor(fr(key + "|s") * L.length) % L.length];
        J = joints((POSE[nm] || POSE.lie_side)(v));
        if (kind === "diag") { const kx = 0.55 + 0.25 * w, sh = (fr(key + "|sh") < 0.5 ? -1 : 1) * (0.15 + 0.2 * v); J = mapJ(J, (p) => [p[0] * kx, p[1] + p[0] * sh]); }
        else if (kind === "depth") { const ph = (25 + 15 * fr(key + "|dp")) * D2R, tw = towardCam ?? fr(key + "|tw") < 0.5, hx = J.head.c[0] - J.hip[0];
          dsh = (tw ? 1 : -1) * (Math.sign(hx) || 1) * Math.cos(ph) * kz; const kx = Math.sin(ph); J = mapJ(J, (p) => [p[0] * kx, p[1] + p[0] * dsh]); }
      }
      const tl = C.heap && C.heap.tilt; if (tl) { const a = tl * D2R, c = J.hip; J = mapJ(J, (p) => { const x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)]; }); J.head = { ...J.head, ang: (J.head.ang || 0) + tl }; }
      return { J, kind, dsh };
    }
    function buildHeap(S) {
      const H18 = { list: [], byM: new Map() }; hidA(S, "_h18", H18);
      S.crowds.forEach((cw, ci) => {
        const C = cw.C, members = cw.m; if (!C._m18 || C.kind === "animal" || C.heap === false) return;
        const kills = C.kill ? crowdKills(C, members) : null, ph = crowdPhases(C), z = C.kind === "zombie";
        const lieAll = ph.every((p) => (p.behavior || "idle") === "lie") && (C.rest || C.heap);
        let cen = null; const clumped = C._k18 != null && C.clump !== false && members.length >= 8; // motion 18 B already laid it out in clumps
        if (lieAll) { const [x0, y0, x1, y1] = C.area || [200, 700, 1700, 900], Hp = typeof C.heap === "object" ? C.heap : {}, n = members.length;
          cen = Hp.at || Array.from({ length: Hp.n ?? clamp(Math.round(n / 7), n >= 10 ? 2 : 1, 5) }, (_, k) => [lerp(x0, x1, 0.15 + 0.7 * fr(`${C.seed ?? ci}|hc${k}x`)), lerp(y0, y1, 0.2 + 0.6 * fr(`${C.seed ?? ci}|hc${k}y`))]); }
        members.forEach((m, mi) => {
          const key = `${C.seed ?? ci}|${mi}|${S.shot.id}`, K = kills && kills[mi];
          let B = null;
          if (K && K._b38 && K._b38.m18 && K._b38.rs !== "clear") { const e = K._b38, pR = e.Sx(e.gR), s = e.sOf(pR[0], pR[1]), fin = ((e.rotT % 360) + 360) % 360, sgn = fin < 180 ? 1 : -1;
            const tw = e.depthRun ? (e.sd[1] > 0) === (sgn > 0) : undefined, R = restJ(C, key, sgn, e.depthRun, tw, kz18(S, C, pR[0], pR[1]));
            B = { kind: "trample", X: pR[0], Y: pR[1], s, face: fr(key + "|tf") < 0.5 ? e.face : -e.face, J: R.J, okind: R.kind, dsh: R.dsh, tS: e.t + e.Tf + e.Tt, e }; } // it tumbled: either way round
          else if (K && tz0ok(K)) {
            const cs0 = crowdState(C, m, K.t), sw0 = z && cs0.P.behavior === "swarm" ? swarmAt(C, members, mi, m, cs0.P, K.t, S.plate) : null;
            const x0 = sw0 ? sw0.x : cs0.x, y0 = sw0 ? sw0.y : cs0.y, f0 = sw0 ? sw0.face : cs0.mv && cs0.mv.u < 1 ? (cs0.mv.tx > cs0.mv.sx ? 1 : -1) : cs0.phased && cs0.P.face !== undefined ? phaseFace(cs0.P, x0, m.face) : cs0.dir || m.face;
            const ms = scaleAt(S.plate, y0, x0, C.ground) * (C.scale || 1), J0k = joints(z ? POSE.z_stand() : POSE.stand()), Jend = downJ(K.style || "fold", 99, J0k, K.dur);
            if (stairsOn(C.stairs) && stairRestFall(Jend, Jend, 99, K.dur, x0, y0, f0, ms * ((m.F.spec && m.F.spec.height) || 1), S.plate, C.ground)) return; // on stair treads: the stair rest
            const R2 = H.F2 && H.F2.REST && H.F2.REST[K.style], sgn = R2 ? (R2[0] && R2[1] ? (fr(key + "|sg") < 0.5 ? -1 : 1) : R2[0] ? -1 : 1) : 0;
            const sl = (8 + 22 * fr(key + "|sl")) * ms * (sgn > 0 ? 1 : -1) * f0, R = restJ(C, key, sgn, undefined, undefined, kz18(S, C, x0, y0));
            B = { kind: "kill", X: x0 + sl, Y: y0 + (fr(key + "|dy") - 0.5) * 8 * ms, s: ms, face: f0, J: R.J, okind: R.kind, dsh: R.dsh, tS: K.t + K.dur, K, x0, y0 };
          } else if (lieAll && !K) {
            let best = cen[0], bd = 1e9; for (const c of cen) { const d = Math.hypot(c[0] - m.x, (c[1] - m.y) * 1.6); if (d < bd) { bd = d; best = c; } }
            const Hp = typeof C.heap === "object" ? C.heap : {}, w = clamp((Hp.pull ?? (clumped ? 0.12 : 0.3)) * (0.2 + 1.3 * fr(key + "|pl")), 0, 0.85);
            const X = m.x + (best[0] - m.x) * w, Y = m.y + (best[1] - m.y) * w, s = scaleAt(S.plate, Y, X, C.ground) * (C.scale || 1), R = restJ(C, key, 0, undefined, undefined, kz18(S, C, X, Y));
            B = { kind: "lie", X, Y, s, face: fr(key + "|f") < 0.5 ? -1 : 1, J: R.J, okind: R.kind, dsh: R.dsh, tS: -10 + bd / 1000 + fr(key + "|o2") * 0.3 };
          }
          if (!B) return;
          B.C = C; B.m = m; B.mi = mi; B.z0 = z; B.hs = (m.F.spec && m.F.spec.height) || 1;
          H18.list.push(B); H18.byM.set(m, B);
        });
      });
      // obstacles (any m18 crowd's heap.over), then the drape: bodies in settle order, each lifted over what it lies on
      const OV = []; S.crowds.forEach((cw) => { const h = cw.C._m18 && cw.C.heap; if (h && h.over) for (const q of h.over) OV.push(q); });
      const wpts = (B, J) => pts(J).map((p) => [B.X + B.face * B.s * B.hs * p[0], B.Y + B.s * B.hs * p[1]]);
      H18.list.sort((a, b) => a.tS - b.tS);
      const done = [];
      for (const B of H18.list) {
        let J = B.J; B.bumps = []; B.z = B.Y;
        const P0 = wpts(B, J), bx0 = Math.min(...P0.map((p) => p[0])), bx1 = Math.max(...P0.map((p) => p[0]));
        for (const ob of OV) { const [x0, y0, x1, y1, hm] = ob, xl = clamp(B.X, Math.min(x0, x1), Math.max(x0, x1)), yl = x1 !== x0 ? lerp(y0, y1, (xl - x0) / (x1 - x0)) : y0;
          if (bx1 > Math.min(x0, x1) && bx0 < Math.max(x0, x1) && Math.abs(B.Y - yl) < 22 * B.s) { const Hu = clamp((hm ?? 0.9) * UMA, 14, 70); B.X = clamp(B.X, Math.min(x0, x1) + 8 * B.s, Math.max(x0, x1) - 8 * B.s); B.Y = (x1 !== x0 ? lerp(y0, y1, (B.X - x0) / (x1 - x0)) : y0) + 3 + 6 * B.s; J = drapeJ(Hu, fr(`${B.mi}|dr`)); B.okind = "drape"; B.z = B.Y + 0.5; break; } } // just in front of the obstacle's foot line
        if (B.okind !== "drape") {
          const P = wpts(B, J), x0 = Math.min(...P.map((p) => p[0])), x1 = Math.max(...P.map((p) => p[0]));
          for (const A of done) {
            if (A.okind === "drape" || Math.abs(B.Y - A.Y) > 18 * Math.max(A.s, B.s)) continue;
            const ox0 = Math.max(x0, A.x0), ox1 = Math.min(x1, A.x1), ow = ox1 - ox0;
            if (ow <= 0.22 * Math.min(x1 - x0, A.x1 - A.x0)) continue;
            const cx = (ox0 + ox1) / 2, th = (11 + (A.okind === "depth" ? 6 : 0)) * A.s * A.hs, hu = th * (1 + 0.6 * Math.min(1, A.liftAt(cx) / th)); // a pile at most ≈ 2–3 bodies high
            B.bumps.push([cx, ow / 2, hu]); B.z = Math.max(B.z, A.z + 0.4);
          }
          if (B.bumps.length) { const bumps = B.bumps, X = B.X, f = B.face, k = B.s * B.hs; J = mapJ(J, (p) => { const wx = X + f * k * p[0]; let l = 0; for (const [c, hw, h] of bumps) { const d = Math.abs(wx - c) / Math.max(4, hw); l = Math.max(l, h * (d < 0.75 ? 1 : d < 1.5 ? 1 - smooth((d - 0.75) / 0.75) : 0)); } return [p[0], p[1] - l / k]; }); }
        }
        B.Jr = J;
        const P = wpts(B, J); B.x0 = Math.min(...P.map((p) => p[0])); B.x1 = Math.max(...P.map((p) => p[0]));
        B.liftAt = (wx) => { let l = 0; for (const [c, hw, h] of B.bumps) { const d = Math.abs(wx - c) / Math.max(4, hw); l = Math.max(l, h * (d < 0.75 ? 1 : d < 1.5 ? 1 - smooth((d - 0.75) / 0.75) : 0)); } return l; };
        done.push(B);
      }
    }
    const GEN_K = new Set(["t", "style", "fx", "dur", "_r2F"]);
    // ---- plain / fire kill waves at m18 (crowdKills hook): no fall style over 40 % (the rest move to its family), and a dense wave is
    // spread to at most 12 kills a second (from its first kill) so each drop reads
    const VARY = { back: ["spin", "thrown", "crumple", "fold", "knees"], fold: ["crumple", "knees", "fwd", "spin", "back"], fwd: ["knees", "crumple", "fold", "spin", "back"], crumple: ["fold", "knees", "back", "spin", "fwd"], knees: ["fwd", "crumple", "fold", "back", "spin"], spin: ["back", "thrown", "fold", "crumple", "knees"], thrown: ["back", "spin", "fold", "knees", "crumple"] };
    A18.vary = (C, members, out) => {
      if (C.heap === false || C.kind === "animal") return;
      const L = out.map((K, i) => [K, i]).filter(([K]) => K && GEN_K && Object.keys(K).every((k) => GEN_K.has(k))); if (L.length < 3) return;
      const cnt = {}; for (const [K] of L) cnt[K.style] = (cnt[K.style] || 0) + 1;
      const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
      if (top && top[1] / L.length > 0.4 && VARY[top[0]]) for (const [K, i] of L) { if (K.style !== top[0]) continue; const r = fr(`${C.seed ?? ""}|v18|${i}`); if (r < 0.36) continue; const alt = VARY[K.style]; K.style = alt[Math.floor(((r - 0.36) / 0.64) * alt.length) % alt.length]; }
      const ts = L.map(([K]) => K.t).sort((a, b) => a - b), t0 = ts[0], span = ts[ts.length - 1] - t0, need = (L.length - 1) / 12;
      if (span >= need) return;
      if (span < 0.05) L.sort((a, b) => a[1] - b[1]).forEach(([K], r) => { K.t = t0 + r / 12; });
      else { const k = need / span; for (const [K] of L) K.t = t0 + (K.t - t0) * k; }
    };
    // ---- held upright poses at m18 (actorJoints hook): a living actor holding a named upright pose (aim, guard, stand, ready …) breathes
    // and shifts its weight: the torso sways ≈ ±3.5° (the head moves ≈ 2–3 % of the height) over 3–7 s, the head nods with the breath.
    // Not zombies (zombie life), nor seated / kneeling / lying / rest / hanging / bang poses, grips, struggles, falls; `idle: false` = off.
    const HELD_SKIP = /sit|kneel|lie|rest_|slump|crawl|prone|supine|^z_|crouch|knees|fold|dead|squat|bang|drape|hang|climb|swim|ride|drive|wall/;
    A18.held = (pose, A, st, t) => {
      if (A.idle === false || !A.spec || A.spec.kind === "zombie" || A.spec.kind === "animal" || typeof st.pose !== "string" || HELD_SKIP.test(st.pose)) return pose;
      if (st.grip || st.hands || st.strug || st.att || st.down || st.on || st.rise || pose.rot || pose.squashY || pose.lie || pose.sit) return pose;
      const r = smooth(clamp((t - (st.poseT ?? 0) - 0.35) / 0.6, 0, 1)); if (!(r > 0)) return pose;
      const h = (hash(String(A.spec.id || A.key || "x")) % 1000) / 1000, TAU = 2 * Math.PI;
      const breath = Math.sin((TAU * t) / (3.4 + 0.8 * h) + 6 * h), shift = Math.sin((TAU * t) / (5.6 + 1.5 * h) + 3 * h);
      return { ...pose, sway: (pose.sway || 0) + r * (2.6 * shift + 0.9 * breath), ht: (pose.ht || 0) + r * 2.2 * breath };
    };
    function tz0ok(K) { return !K._b38 && Object.keys(K).every((k) => GEN_K.has(k)); } // a plain crowd-kill wave event (not fire / train / sink / burn …)

    // ---- the per-hit dust + debris burst (its own sorted layer at the hit point)
    function burstOf(S, e) {
      if (e._B) return e._B;
      const L = layerA(S), g = L.g;
      return hidA(e, "_B", { ...L, puffs: [0, 1, 2, 3, 4, 5].map(() => el("ellipse", { fill: "#cdbf9e" }, g)), land: [0, 1, 2].map(() => el("ellipse", { fill: "#cdbf9e" }, g)), clods: el("path", { fill: "#3b3128" }, g), straw: el("path", { fill: "none", stroke: "#c9a95a", "stroke-width": 1.4, "stroke-linecap": "round" }, g) });
    }
    function drawBurst(S, e, tau, cur) {
      const B = burstOf(S, e);
      if (tau < 0 || tau > 1.5) { B.g.setAttribute("opacity", 0); B.o.z = -1e4; return; }
      B.g.setAttribute("opacity", 1); B.o.z = e.pc[1] + 1;
      const k = e.kc, c = [e.pc[0], e.pc[1] - 0.55 * k], sdl = Math.hypot(e.sd[0], e.sd[1]) || 1, ux = e.sd[0] / sdl, uy = e.sd[1] / sdl, a0 = fr(`${e.t}|b`) * 6.28;
      const ue = EASE.out(clamp(tau / 0.55, 0, 1)), fade = clamp(1 - tau / 0.8, 0, 1);
      B.puffs.forEach((P, i) => { const a = a0 + (i / 6) * 2 * Math.PI, r = k * (0.12 + 0.8 * ue) * (0.7 + 0.5 * ((i * 0.37) % 1));
        P.setAttribute("cx", q1(c[0] + Math.cos(a) * r + ux * 0.4 * k * ue)); P.setAttribute("cy", q1(c[1] + Math.sin(a) * r * 0.55 - 0.3 * k * tau + uy * 0.2 * k * ue));
        const rx = k * (0.16 + 0.34 * ue); P.setAttribute("rx", q1(rx)); P.setAttribute("ry", q1(rx * 0.72)); P.setAttribute("opacity", q3(0.6 * fade)); });
      // clods and straw thrown up and out, falling back to the ground
      let dC = "", dS = "";
      if (tau < 0.85) for (let i = 0; i < 10; i++) {
        const r1 = fr(`${e.t}|d${i}`), r2 = fr(`${e.t}|e${i}`), vx = ((r1 - 0.5) * 3 + ux * 2.2) * k, vy = -(2 + 2.6 * r2) * k, x = c[0] + vx * tau, y = Math.min(e.pc[1] + 0.05 * k, c[1] + vy * tau + 4.9 * k * tau * tau);
        if (i % 3 === 2) { const a = tau * (8 + 6 * r1) + r2 * 6, l = 0.09 * k; dS += `M${q1(x - Math.cos(a) * l)},${q1(y - Math.sin(a) * l)} L${q1(x + Math.cos(a) * l)},${q1(y + Math.sin(a) * l)} `; }
        else dC += ell(x, y, 0.035 * k + 0.6, 0.03 * k + 0.5) + " ";
      }
      B.clods.setAttribute("d", dC); B.straw.setAttribute("d", dS); B.clods.setAttribute("opacity", q3(clamp(1.2 - tau / 0.7, 0, 1))); B.straw.setAttribute("opacity", q3(clamp(1.2 - tau / 0.7, 0, 1)));
      // the landing (and each beast over a body under the hooves) puffs low and wide along the ground
      const lt = e.rs === "under" ? -1 : tau - e.Tf, lp = cur || e.pl, kl = e.kl;
      B.land.forEach((P, i) => { const a = lt >= 0 && lt < 0.7 ? lt : -1; if (a < 0) { P.setAttribute("opacity", 0); return; }
        const w = EASE.out(a / 0.7), sx = (i - 1) * 0.55; P.setAttribute("cx", q1(lp[0] + sx * kl * (0.4 + 0.8 * w))); P.setAttribute("cy", q1(lp[1] - 0.12 * kl - 0.15 * kl * w)); P.setAttribute("rx", q1(kl * (0.25 + 0.45 * w))); P.setAttribute("ry", q1(kl * (0.1 + 0.16 * w))); P.setAttribute("opacity", q3(0.5 * (1 - a / 0.7))); });
    }

    // ---- the member hook: trampled (react → hit → flight → tumble → rest), killed (fall → slide → rest) and lying (heap) members
    // heapfix 2026-11-20: a depth-lying heap body's shadow = a long low ellipse on its floor line (head → feet), opacity 0.13 (sl = the
    // floor slope in the drawn joints' frame; the rig drops the rotation on the figure's next ordinary draw: F._shRot)
    function lieShadow18(F, J, sl, off) {
      const hx = J.head.c[0], fx = (J.foot[0][0] + J.foot[1][0]) / 2, y0 = hx * sl, y1 = fx * sl, cx = (hx + fx) / 2, cy = (y0 + y1) / 2 + 1.5, a = Math.atan2(y1 - y0, fx - hx) / D2R;
      F.shadow.setAttribute("cx", q1(cx)); F.shadow.setAttribute("cy", q1(cy)); F.shadow.setAttribute("rx", q1(Math.hypot(fx - hx, y1 - y0) / 2 + 8)); F.shadow.setAttribute("ry", 4);
      F.shadow.setAttribute("transform", `rotate(${q1(a)},${q1(cx)},${q1(cy)})`); F.shadow.setAttribute("opacity", off ? 0 : 0.13); F._shSq = true; F._shRot = true;
    }
    function member18(S, C, members, m, mi, tz, plate, z) {
      const H18 = S._h18, B = H18 && H18.byM.get(m), kills = C.kill ? crowdKills(C, members) : null, K = kills && kills[mi];
      const expr = z ? "zombie" : "worried", hs = (m.F.spec && m.F.spec.height) || 1;
      if (K && K._b38 && K._b38.m18) {
        const e = K._b38; if (tz < e.tn) return false;
        if (m.F._d38) m.F._d38.setAttribute("opacity", 0);
        const tau = tz - e.t;
        if (tau < 0) { // reacting: running for it, bracing, turning to the beast
          const a = tz - e.tn, v = fr(`${mi}|rv`); let g = e.g0, pose, face = e.face;
          if (e.react === "run") { const d = e.vr * Math.max(0, a - 0.1); g = [e.g0[0] + e.fd[0] * d, e.g0[1] + e.fd[1] * d]; }
          const p = e.Sx(g), s = e.sOf(p[0], p[1]);
          if (e.react === "run") pose = a < 0.1 ? (z ? POSE.z_stand() : POSE.stand()) : CYCLE[(GAIT.run || GAIT.walk).cyc](Math.hypot(p[0] - e.Sx(e.g0)[0], p[1] - e.Sx(e.g0)[1]) / strideAt("run", s) + m.ph);
          else { const P2 = e.react === "brace" ? BRACE(v) : TURN(v), J0 = joints(z ? POSE.z_stand() : POSE.stand()); pose = null; const Jr = blendJ(J0, joints(tremble ? tremble(P2, tz, 1) : P2), smooth(clamp(a / 0.14, 0, 1)));
            m.cy = p[1]; draw(m.F, { x: p[0], y: p[1], s, face, joints: Jr, expr, t: tz, noShadow: false }); bodyPuff(m.F, null, -1, false); if (e._B) drawBurst(S, e, -1); return true; }
          m.cy = p[1]; draw(m.F, { x: p[0], y: p[1], s, face, pose, expr, t: tz, noShadow: false }); bodyPuff(m.F, null, -1, false); if (e._B) drawBurst(S, e, -1); return true;
        }
        const Q = trPos(e, tau), p = e.Sx(Q.g), s = e.sOf(p[0], p[1]), fl = FLAIL(e.v);
        let J = joints({ ...fl, rot: Q.rot, pivot: [0, -50] });
        J = mapJ(J, (q) => [q[0], q[1] - lowY(J) - (Q.lift * UMA) / hs]);
        if (e.rs === "under" || e.rs === "knocked") { const Jd = downJ(e.sg > 0 ? "fwd" : "back", tau, joints(z ? POSE.z_stand() : POSE.stand()), Math.max(0.3, e.Tf * 2.4)); J = Q.lift > 0 ? mapJ(Jd, (q) => [q[0], q[1] - (Q.lift * UMA) / hs]) : Jd; }
        let x = p[0], y = p[1], face = Q.face, cy = y, atRest = 0;
        if (B && Q.phase >= 2) { // into the rest: shape, orientation, the drape over the bodies under it
          const tT = e.rs === "under" ? e.Tf + 0.35 : e.Tf + e.Tt * 0.45, tE = e.rs === "under" ? e.Tf + 0.75 : e.Tf + e.Tt, u = smooth(clamp((tau - tT) / Math.max(0.05, tE - tT), 0, 1));
          if (u > 0) { const ub = smooth(clamp((tau - tT) / Math.max(0.05, tE - tT) * 1.4, 0, 1)); J = blendJ(J, B.face === face ? B.Jr : mapJ(B.Jr, (q) => [-q[0], q[1]]), u); if (ub >= 1 || u >= 1) { J = B.face === face ? B.Jr : mapJ(B.Jr, (q) => [-q[0], q[1]]); atRest = B.face === face ? 1 : -1; } }
          x = lerp(x, B.X, u); y = lerp(y, B.Y, u); cy = u >= 1 ? B.z : y;
        }
        if (e.rs === "under" && e.jolts && e.jolts.length && tau < e.jolts[e.jolts.length - 1] + 0.3) cy = y - 30 * s; // under the herd while it passes over
        m.cy = cy;
        draw(m.F, { x, y, s, face, joints: J, expr, exprOver: tau > 0.12 ? SHUT : null, t: tz, noShadow: Q.lift > 0.05 });
        if (atRest && B.dsh) lieShadow18(m.F, J, atRest * B.dsh, Q.lift > 0.05);
        bodyPuff(m.F, J, tau, true);
        drawBurst(S, e, tau, e.rs === "under" ? null : null);
        return true;
      }
      if (!B) return false;
      if (B.kind === "kill" && K && tz >= K.t) {
        const tau = tz - K.t, J0k = joints(z ? POSE.z_stand() : POSE.stand()), cSty = C.rest ? H2_E033F.crowdStyle(C, m, K) : K.style;
        let J = downJ(cSty, tau, J0k, K.dur); const u = smooth(clamp((tau - K.dur * 0.5) / (K.dur * 0.55), 0, 1)), us = EASE.out(clamp((tau - 0.06) / (K.dur * 0.95), 0, 1));
        if (u > 0) J = u >= 1 ? B.Jr : blendJ(J, B.Jr, u);
        const x = lerp(B.x0, B.X, us), y = lerp(B.y0, B.Y, us);
        m.cy = u >= 1 ? B.z : y;
        draw(m.F, { x, y, s: B.s, face: B.face, joints: J, expr, exprOver: downExpr(tau, K.dur), t: tz, noShadow: false });
        if (u >= 1 && B.dsh) lieShadow18(m.F, J, B.dsh, false);
        bodyPuff(m.F, J, tau, K.fx);
        return true;
      }
      if (B.kind === "lie" && !K) {
        m.cy = B.z;
        draw(m.F, { x: B.X, y: B.Y, s: B.s, face: B.face, joints: B.Jr, expr, exprOver: SHUT, t: tz, noShadow: false });
        if (B.dsh) lieShadow18(m.F, B.Jr, B.dsh, false);
        if (m.F._puff) bodyPuff(m.F, null, -1, false);
        return true;
      }
      return false;
    }
    // an ACTOR killed in an m18 shot (a `down` that is not `alive`): where its body lies over heap bodies, it lies ON them (lifted where
    // they overlap, over the second half of the fall) — the actors' own rest shapes are unchanged (motion 11)
    A18.actorRest = (A, st, Jd, tau, D) => {
      const S = CUR, L = S && S._h18 && S._h18.list; if (!L || !L.length || !Jd || !Jd.head) return null;
      const k = (st.sNow || 1) * (A.spec.height || 1), f = st.face || 1, X = st.x, Y = st.y; if (!Number.isFinite(X) || !Number.isFinite(Y)) return null;
      const P = pts(Jd).map((p) => X + f * k * p[0]), x0 = Math.min(...P), x1 = Math.max(...P), bumps = [];
      for (const B of L) { if (!B.Jr || B.okind === "drape" || Math.abs(Y - B.Y) > 18 * Math.max(k, B.s)) continue; const ox0 = Math.max(x0, B.x0), ox1 = Math.min(x1, B.x1), ow = ox1 - ox0;
        if (ow <= 0.22 * Math.min(x1 - x0, B.x1 - B.x0)) continue; const cx = (ox0 + ox1) / 2, th = (11 + (B.okind === "depth" ? 6 : 0)) * B.s * B.hs; bumps.push([cx, ow / 2, th * (1 + 0.6 * Math.min(1, B.liftAt(cx) / th))]); }
      if (!bumps.length) return null;
      const w = D.dur === 0 ? 1 : smooth(clamp((tau - 0.5 * (D.dur || 0.9)) / (0.5 * (D.dur || 0.9)), 0, 1)); if (!(w > 0)) return null;
      return mapJ(Jd, (p) => { const wx = X + f * k * p[0]; let l = 0; for (const [c, hw, h] of bumps) { const d = Math.abs(wx - c) / Math.max(4, hw); l = Math.max(l, h * (d < 0.75 ? 1 : d < 1.5 ? 1 - smooth((d - 0.75) / 0.75) : 0)); } return [p[0], p[1] - (w * l) / k]; });
    };
    function post18(S) {
      if (!S.m18) return;
      for (const A of S.list) hidA(A, "_m18", true);
      const X = OBJ.__stp38;
      for (const cw of S.crowds) {
        const C = cw.C; if (!C._m18 || C.kind === "animal" || !C.kill || !C._b38) continue;
        let ch = false;
        for (const W of Array.isArray(C.kill) ? C.kill : [C.kill]) { if (!W || !W.trample || !X) continue; const ev = trample18(S, C, cw.m, W, X); if (ev) { C._b38.set(W, ev); ch = true; } }
        if (ch) C._kills = null;
      }
      buildHeap(S);
      for (const cw of S.crowds) {
        const C = cw.C; if (!C._m18 || C.kind === "animal") continue;
        const members = cw.m, has = members.some((m) => S._h18.byM.has(m)) || (C.kill && crowdKills(C, members).some((K) => K && K._b38 && K._b38.m18));
        if (!has) continue;
        const prev = C._e25;
        C._e25 = (C2, m, mi, tz, plate, z) => (member18(S, C2, members, m, mi, tz, plate, z) === true ? true : prev ? prev(C2, m, mi, tz, plate, z) : null);
      }
    }
    HOOKS.onMount("m18_a", { post: (S) => { const pc = CUR; CUR = S; try { post18(S); } finally { CUR = pc; } } }); // CUR = S: crowdKills here caches C._kills — a fire wave (__fireKills reads CUR) found no fuel sheet and cached 0 kills (2026-11-20 fix)
    Object.defineProperty(OBJ, "__m18A", { enumerable: false, value: A18 });
  }
  // ---- motion 18 pass A END
  // ---- motion 18 pass B (action detail: crowd reactions + sink, 2026-11-19) — guides: everyday-acting.md "Motion 18 B: crowd reactions,
  // sink/swallow, crowd clumping" (reactions, clumps) and set-pieces.md "Motion 18 B: crowd reactions, sink/swallow, crowd clumping" (the
  // sink, grain flow). GATED on motion 18: everything here runs only for a crowd with `C._m18` / an object with `o._stage.m18` (mountShot
  // sets both from cast motion ≥ 18 or `stage.motion` ≥ 18). Below motion 18 the hooks are inert: `C._st18b` / `C._rx18` are set only on
  // motion-18 crowds, and the grain_funnel wrapper calls the original make / draw unchanged.
  // Hooks outside this block (one line each): crowdState (`C._st18b`: a reacting member's displacement, so kills, trample contact and sink
  // slides see where it really is) and drawCrowd (`C._rx18`: the reaction / gait-variety pose, just before the member is drawn).
  // Mount (H2_E025.mount chain): pre18b runs BEFORE every kit (clumps, varied speeds, reaction schedules — so the E038 trample / sink events
  // are computed on the displaced members), post18b after (the motion-18 sink-kill draw wraps C._e25, the effects layer).
  {
    const UM8 = 100 / 1.75, FY8 = 0.45; // figure units per metre; screen-y foreshortening of ground depth
    const hid8 = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
    const fr8 = (m, k) => { const v = Math.sin((m.ph + 1.7) * (k + 1) * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }; // a member's own random numbers
    const q1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), q3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const kp8 = (plate, x, y, C) => Math.max(4, scaleAt(plate, y, x, C && C.ground) * ((C && C.scale) || 1) * UM8); // px per metre at a foot point
    const gdir = (dx, dy) => { const gy = dy / FY8, L = Math.hypot(dx, gy) || 1; return [dx / L, gy / L]; }; // screen vector → unit ground direction
    let busy18 = false;
    const base18 = (C, m, t) => { const b = busy18; busy18 = true; try { return crowdState(C, m, t); } finally { busy18 = b; } };
    const pick8 = (mix, u) => { const ks = Object.keys(mix).filter((k) => mix[k] > 0); const tot = ks.reduce((a, k) => a + mix[k], 0) || 1; let acc = 0; for (const k of ks) { acc += mix[k] / tot; if (u < acc) return k; } return ks[ks.length - 1] || "turn"; };
    const KINDS = ["turn", "freeze", "flee", "stumble", "crawl", "climb", "push", "pile", "reach", "slide"];
    const MIX = { // automatic (subtle) defaults per cause
      trample: { turn: 2, freeze: 2.5, flee: 3, stumble: 2, climb: 0.6, push: 0.6 },
      sink: { turn: 2, freeze: 2, flee: 2, crawl: 1, climb: 1.2, reach: 0.8 },
      sinkLive: { slide: 3, flee: 2, crawl: 1.2, climb: 1, freeze: 1, reach: 0.6 }, // members the funnel does not take in this shot
      fire: { turn: 1, freeze: 1.5, flee: 4, stumble: 2, push: 1 },
      drain: { stumble: 2, slide: 3, flee: 2, freeze: 1, climb: 1 },
      point: { turn: 2, freeze: 1, flee: 3, stumble: 1, push: 0.5 },
    };
    const DIST = { trample: 1.8, sink: 0.9, sinkLive: 1.0, fire: 2.6, drain: 1.2, point: 2.2 };

    // ================================================================ (1) crowd clumping (density without uniformity)
    // A motion-18 crowd of ≥ 8 members (not animals) is laid out in uneven CLUMPS with gaps and a few stragglers instead of the evenly
    // spread best-candidate grid; speeds vary ±25 %, the front of a moving crowd pushes ahead (faster, leaning in), the rear lags. Crowd
    // `clump: false` keeps the old layout; `clump: { size? (members per clump, 6), tight? (0.2: clump width ÷ spacing), loose? (0.14:
    // stragglers), speed? (0.25: speed spread) }` tunes it.
    function clump18(S, cw, k) {
      const C = cw.C, M = cw.m, n = M.length; if (C.clump === false || C.kind === "animal" || n < 8) return;
      const O = C.clump && typeof C.clump === "object" ? C.clump : {}, [x0, y0, x1, y1] = C.area || [200, 700, 1700, 900], W = Math.max(1, x1 - x0), Hh = Math.max(1, y1 - y0);
      const r = rng(hash(`m18clump:${C.seed ?? k}:${S.plate}`)), nc = clamp(Math.round(n / ((O.size ?? 6) * (1 + n / 70))), 2, 80), cen = []; // bigger crowds: bigger clumps, wider gaps
      for (let i = 0; i < nc; i++) { let best = null, bd = -1; for (let tr = 0; tr < 10; tr++) { const p = [lerp(x0, x1, r()), lerp(y0, y1, r())], d = Math.min(...cen.map((q) => Math.hypot((q.x - p[0]) / 1.4, q.y - p[1])), 1e9); if (d > bd) { bd = d; best = p; } } cen.push({ x: best[0], y: best[1], w: 0.3 + 1.8 * r() * r() }); }
      const tw = cen.reduce((a, c) => a + c.w, 0), sx = (W / nc) * (O.tight ?? 0.2) * 1.6, sy = Hh * 0.22, loose = O.loose ?? 0.14;
      const gs = () => { const u = Math.max(1e-6, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v); };
      const ex = W * 0.03, ey = Hh * 0.04, P = M.map(() => { if (r() < loose) return [lerp(x0, x1, r()), lerp(y0, y1, r())]; let u = r() * tw, c = cen[0]; for (const q of cen) { u -= q.w; if (u <= 0) { c = q; break; } } return [clamp(c.x + gs() * sx * (0.6 + 0.6 * c.w), x0 - ex, x1 + ex), clamp(c.y + gs() * sy, y0 - ey, y1 + ey)]; });
      for (let it = 0; it < 4; it++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { // no two figures on the same spot
        const a = P[i], b = P[j], s = scaleAt(S.plate, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2, C.ground) * (C.scale || 1), dmin = 17 * s, dy = Math.abs(a[1] - b[1]);
        if (dy > 7 * s) continue; const dx = b[0] - a[0]; if (Math.abs(dx) >= dmin) continue; const push = (dmin - Math.abs(dx)) / 2 * (dx >= 0 ? 1 : -1) || (j % 2 ? 1 : -1) * dmin / 2;
        a[0] = clamp(a[0] - push, x0 - ex, x1 + ex); b[0] = clamp(b[0] + push, x0 - ex, x1 + ex);
      }
      const go = C.go && C.go.to ? C.go.to : ((C.phases || []).find((p) => (p.behavior === "move" || p.behavior === "pour") && p.go && p.go.to) || {}).go?.to;
      const ds = go ? P.map((p) => Math.hypot(p[0] - go[0], (p[1] - go[1]) / FY8)) : null, dmn = ds ? Math.min(...ds) : 0, dmx = ds ? Math.max(...ds) : 1;
      M.forEach((m, i) => {
        m.x = P[i][0]; m.y = P[i][1];
        if (Array.isArray(C.face)) { const dx = C.face[0] - m.x, dy = C.face[1] - m.y; m.face = dx >= 0 ? 1 : -1; if (C.view === "auto" || !C.view) m.view = Math.abs(dx) < Math.abs(dy) * 0.9 && dy < 0 ? "back" : "side"; }
        const f = ds ? (ds[i] - dmn) / ((dmx - dmn) || 1) : 0.5; hid8(m, "_f18", f);
        m.speedJ *= (1 - (O.speed ?? 0.25)) + 2 * (O.speed ?? 0.25) * fr8(m, 1);
        if (ds) { m.speedJ *= 0.86 + 0.3 * f; m.delay += 0.35 * f * fr8(m, 2); } // the front pushes ahead, the rear lags
      });
    }

    // ================================================================ (2) living-crowd reactions
    // crowd `react: { at?, from?: [x, y] | "<object id>" (stampede, grain_funnel, fuel_sheet, path_fire) | "<actor key>", cause?: "trample" |
    //   "sink" | "fire" | "drain" | "point", mix?: { turn, freeze, flee, stumble, crawl, climb, push, pile, reach, slide } (weights), spread?
    //   (s, 0.5: stagger), away?: "up" | "down" | "left" | "right" | [x, y] (flee that way), dist? (m), speed? (m/s), pile?: [x, y] (where `pile`
    //   members bunch: a rim, a gate), target?: "<actor key>" | [x, y] (who `reach` members reach at), share? (0..1), carry?: bool (keep the
    //   crowd's own movement under the reaction; default only for cause "drain") } | false (no automatic reactions).
    // Automatic at motion 18 (no `react`): a crowd with a kill wave whose cause is known — `trample`, `sink`, `fire` (+ `burn`) — reacts
    // as it comes: each member when the herd / fire front gets near (or the funnel under it opens), staggered, with the subtle default mix.
    function threat18(S, C, R) {
      const f = R.from, t1 = (S.shotDur || 8) + 0.5;
      if (Array.isArray(f) && f.length === 2 && typeof f[0] === "number") return { kind: "static", pt: () => f };
      const ids = Array.isArray(f) ? f : f != null ? [f] : [];
      const obs = ids.map((id) => S.objs.find((q) => q.o.id === id)).filter(Boolean).map((q) => q.o);
      if (obs.length && obs.every((o) => o.type === "grain_funnel")) return { kind: "funnels", F: obs, pt: (t, p) => { let b = null, bd = 1e12; for (const o of obs) { const d = Math.hypot(o.x - p.x, (o.y - p.y) / FY8); if (d < bd) { bd = d; b = o; } } return b ? [b.x, b.y] : null; } };
      const o = obs[0];
      if (o && o.type === "stampede" && OBJ.stampede.point) return { kind: "move", t0: o.at ?? 0, pt: (t) => (t < (o.at ?? 0) - 3 ? null : OBJ.stampede.point(null, o, "front", t)), dirAt: (t) => { const a = OBJ.stampede.point(null, o, "front", t), b = OBJ.stampede.point(null, o, "front", t + 0.15); return [b[0] - a[0], b[1] - a[1]]; } };
      if (o && (o.type === "fuel_sheet" || o.type === "path_fire")) {
        const ig = o.type === "fuel_sheet" ? o.ignite || {} : { at: o.at ?? 0, from: o.from || ((o.paths || [o.line || []])[0] || [])[0], speed: o.speed ?? 260 };
        const from = ig.from || o.from || [960, 540], at = ig.at ?? o.at ?? 0, sp = ig.speed ?? 260;
        return { kind: "fire", pt: (t, p) => { const R0 = sp * (t - at); if (R0 <= 0) return null; const dx = p.x - from[0], dy = p.y - from[1], L = Math.hypot(dx, dy) || 1, Rr = Math.min(R0, L); return [from[0] + (dx / L) * Rr, from[1] + (dy / L) * Rr]; }, from };
      }
      const hc = ids.length && S.crowds.find((cw) => cw.C.id === ids[0] && cw.C.kind === "animal");
      if (hc) return { kind: "move", pt: (t, p) => { let b = null, bd = 1e12; for (const hm of hc.m) { const q = crowdState(hc.C, hm, t); if (!q.mv || !(q.mv.u > 0 && q.mv.u < 1)) continue; const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; b = [q.x, q.y, q.mv.tx - q.mv.sx, q.mv.ty - q.mv.sy]; } } return b; }, dirAt: null };
      const A = ids.length && typeof ids[0] === "string" && S.actors[ids[0]];
      if (A) return { kind: "actor", pt: (t) => posBefore(A, t) };
      return { kind: "none", pt: () => null };
    }
    function plan18(S, cw, k) {
      const C = cw.C, M = cw.m; if (C.kind === "animal" || C.react === false) return false;
      const ws = C.kill ? (Array.isArray(C.kill) ? C.kill : [C.kill]) : [], W0 = ws.find((W) => W && (W.trample || W.sink || W.fire));
      if (!(C.react && typeof C.react === "object") && !W0) return false;
      const R = { ...(C.react && typeof C.react === "object" ? C.react : {}) };
      if (R.from == null && W0) R.from = W0.trample || W0.sink || W0.fire;
      const cause = R.cause || (W0 ? (W0.trample ? "trample" : W0.sink ? "sink" : "fire") : "point"), T = threat18(S, C, R), z = C.kind === "zombie", t1 = (S.shotDur || 8) + 0.5;
      const sinkW = ws.find((W) => W && W.sink), carry = R.carry ?? cause === "drain";
      let any = false;
      M.forEach((m, i) => {
        if (fr8(m, 5) >= (R.share ?? 1)) return;
        const p0 = base18(C, m, 0);
        if (p0.P && p0.P.behavior === "swarm") return;
        let victim = true;
        if (cause === "sink" && sinkW) { const fu = T.kind === "funnels" ? T.pt(0, p0) : null; victim = ((m.ph * 613.7) % 1) < (sinkW.frac ?? 1) && !(sinkW.reach != null && fu && Math.hypot(p0.x - fu[0], (p0.y - fu[1]) * 1.5) > sinkW.reach); }
        const mix = R.mix || MIX[cause === "sink" && !victim ? "sinkLive" : cause] || MIX.point;
        const kind = pick8(mix, fr8(m, 3)); if (!KINDS.includes(kind)) return;
        // onset: the threat near (herd / fire front), the funnel opening, or `at` + the stagger
        let t0 = null, tp = null;
        if (R.at != null) { const q = T.pt(R.at, p0); t0 = R.at + fr8(m, 4) * (R.spread ?? 0.5) + (q && T.kind === "static" ? Math.hypot(q[0] - p0.x, (q[1] - p0.y) / FY8) / kp8(S.plate, p0.x, p0.y, C) * 0.03 : 0); }
        else if (T.kind === "funnels") { const fo = T.F.reduce((b, o) => (Math.hypot(o.x - p0.x, (o.y - p0.y) / FY8) < Math.hypot(b.x - p0.x, (b.y - p0.y) / FY8) ? o : b), T.F[0]); const d = Math.hypot(fo.x - p0.x, (fo.y - p0.y) / FY8) / kp8(S.plate, p0.x, p0.y, C); t0 = (fo.at ?? 0) + 0.12 + d * 0.06 + fr8(m, 4) * (R.spread ?? 0.45); }
        else if (T.kind === "move" || T.kind === "fire" || T.kind === "actor") {
          const Am = (T.kind === "fire" ? 3.5 : 7) + (T.kind === "fire" ? 5 : 8) * fr8(m, 6); let dmin = 1e9, tmin = null;
          for (let t = Math.max(0, T.t0 != null ? T.t0 - 1 : 0); t <= t1; t += 0.05) {
            const p = base18(C, m, t), q = T.pt(t, p); if (!q) continue;
            const d = Math.hypot(q[0] - p.x, (q[1] - p.y) / FY8) / kp8(S.plate, p.x, p.y, C);
            if (d < dmin) { dmin = d; tmin = t; }
            if (d <= Am) { t0 = Math.max(0, t - 0.1) + fr8(m, 4) * (R.spread ?? 0.35); break; }
          }
          if (t0 == null && tmin != null && dmin < Am * 3) t0 = Math.max(0, tmin - 0.8) + fr8(m, 4) * 0.3; // it passes by: they still turn to it
        } else t0 = fr8(m, 4) * (R.spread ?? 0.5);
        if (t0 == null) return;
        const pb = base18(C, m, t0), kp = kp8(S.plate, pb.x, pb.y, C), s = scaleAt(S.plate, pb.y, pb.x, C.ground) * (C.scale || 1);
        tp = T.pt(t0, pb) || (T.from || null);
        const tg = R.target ? (Array.isArray(R.target) ? R.target : S.actors[R.target] ? posBefore(S.actors[R.target], t0) : null) : null;
        // flee direction (unit ground vector)
        let dir;
        const aw = R.away;
        if (aw === "up") dir = [0, -1]; else if (aw === "down") dir = [0, 1]; else if (aw === "left") dir = [-1, 0]; else if (aw === "right") dir = [1, 0];
        else if (Array.isArray(aw)) dir = gdir(aw[0] - pb.x, aw[1] - pb.y);
        else if (T.kind === "move" && tp) { const hv = tp.length >= 4 ? [tp[2], tp[3]] : T.dirAt ? T.dirAt(t0) : [pb.x - tp[0], pb.y - tp[1]], hd = gdir(hv[0], hv[1]), side = gdir(pb.x - tp[0], pb.y - tp[1]), sg = Math.sign(hd[0] * side[1] - hd[1] * side[0]) || 1, lat = [-hd[1] * sg, hd[0] * sg]; const lv = [hd[0] * 0.95 + lat[0] * 0.2, hd[1] * 0.95 + lat[1] * 0.2], L = Math.hypot(lv[0], lv[1]) || 1; dir = [lv[0] / L, lv[1] / L]; }
        else if (tp) dir = gdir(pb.x - tp[0], pb.y - tp[1]);
        else dir = [m.face || 1, 0];
        const rot = (fr8(m, 7) - 0.5) * 0.8, c = Math.cos(rot), sn = Math.sin(rot); dir = [dir[0] * c - dir[1] * sn, dir[0] * sn + dir[1] * c];
        const sdir = tp ? gdir(tp[0] - pb.x, tp[1] - pb.y) : [0, 1]; // slide: toward the threat (down into the funnel) / downhill
        const dist = (R.dist ?? (DIST[cause === "sink" && !victim ? "sinkLive" : cause] ?? 2.2) * (z ? 1 : 2.5)) * (0.7 + 0.6 * fr8(m, 8)), v = (R.speed ?? (z ? 2.3 : 3.2)) * (0.8 + 0.4 * fr8(m, 9));
        let pile = null;
        if (kind === "pile") { const Pp = R.pile || tp || [pb.x, pb.y]; const fin = [Pp[0] + (pb.x - Pp[0]) * 0.28, Pp[1] + (pb.y - Pp[1]) * 0.28]; const D = Math.hypot(fin[0] - pb.x, (fin[1] - pb.y) / FY8) / kp; pile = { dir: gdir(fin[0] - pb.x, fin[1] - pb.y), D, lvl: fr8(m, 10) < 0.3 ? 1 : fr8(m, 10) < 0.42 ? 2 : 0 }; }
        const ar = C.area || [0, 0, 1920, 1080], my8 = 0.6 * kp * FY8;
        hid8(m, "_r18", { kind, t0, p0: { x: pb.x, y: pb.y }, band: [Math.min(ar[1], pb.y) - my8, Math.max(ar[3], pb.y) + my8], kp, s, dir, sdir, dist, v, hold: 0.3 + 0.55 * fr8(m, 11), trip: 0.3 + 0.45 * fr8(m, 12), tp, tg, pile, carry, flail: fr8(m, 13) < 0.55, claw: fr8(m, 14) < 0.55, slideD: (0.5 + 1.0 * fr8(m, 15)) * (cause === "drain" ? 1.3 : 1) });
        any = true;
      });
      return any;
    }
    // ---- the reaction's movement: metres along `dir` (+ along `sdir` for a slide) and a lift (figure heights up: on top of a pile)
    const fleeD = (R, x) => { const u = x - 0.15; if (u <= 0) return 0; const D = u < 0.3 ? (R.v * u * u) / 0.6 : R.v * (u - 0.15), d8 = R.dist * 0.8; return D < d8 ? D : d8 + R.dist * 0.2 * (1 - Math.exp(-(D - d8) / (R.dist * 0.2))); };
    function move18(R, tau) {
      const k = R.kind; let D = 0, S2 = 0, lift = 0;
      if (k === "turn") D = 0.3 * smooth(seg(tau, 0.1, 0.7));
      else if (k === "freeze") D = tau < R.hold ? 0 : fleeD(R, tau - R.hold);
      else if (k === "flee") D = fleeD(R, tau);
      else if (k === "stumble") D = tau < R.trip ? fleeD(R, tau) : fleeD(R, R.trip) + 0.4 * EASE.out(clamp((tau - R.trip) / 0.45, 0, 1)) + Math.min(1.2, 0.28 * Math.max(0, tau - R.trip - 0.75));
      else if (k === "crawl") D = Math.min(R.dist, 0.3 * Math.max(0, tau - 0.45));
      else if (k === "climb") { const u = Math.max(0, tau - 0.2), Dm = Math.min(R.dist, 1.0 * u); D = Dm; lift = Dm < R.dist ? 0.13 * Math.abs(Math.sin((Math.PI * u) / 0.75)) : 0; }
      else if (k === "push") D = Math.min(R.dist * 0.7, 0.55 * Math.max(0, tau - 0.15));
      else if (k === "pile") { const P = R.pile, u = Math.max(0, tau - 0.15), Dp = Math.min(P.D, 2.0 * u); D = Dp; const ta = P.D / 2.0 + 0.15; lift = P.lvl * 0.15 * smooth(seg(tau, ta, ta + 0.6)); }
      else if (k === "reach") D = -0.3 * smooth(seg(tau, 0.15, 0.8));
      else if (k === "slide") { S2 = R.slideD * EASE.inOut(clamp(tau / 1.3, 0, 1)) - 0.15 * smooth(seg(tau, 1.8, 3.2)); }
      return { D, S2, lift };
    }
    function st18(C, m, tz) { // crowdState hook (C._st18b)
      if (busy18) return null; const R = m._r18; if (!R || tz < R.t0) return null;
      const b = base18(C, m, tz), tau = tz - R.t0, mv = move18(R, tau), d = R.kind === "pile" ? R.pile.dir : R.kind === "reach" && R.tg ? gdir(R.tg[0] - R.p0.x, R.tg[1] - R.p0.y) : R.dir;
      const bx = R.carry ? b.x : R.p0.x, by = R.carry ? b.y : R.p0.y, Dk = mv.D * R.kp, Sk = mv.S2 * R.kp;
      const x = bx + d[0] * Dk + R.sdir[0] * Sk, y = clamp(by + (d[1] * Dk + R.sdir[1] * Sk) * FY8, Math.min(R.band[0], by), Math.max(R.band[1], by)) - mv.lift * 100 * R.s;
      return { ...b, x, y, mv: null, dir: Math.abs(d[0]) > 0.05 ? Math.sign(d[0]) : b.dir, _r18: mv };
    }
    // ---- the reaction's pose (drawCrowd hook C._rx18)
    const STARTLE = (z) => ({ lean: -10, ht: -22, bob: 2, legs: [{ a: 12, k: 8 }, { a: -14, k: 6 }], arms: z ? [{ a: 148, e: -22 }, { a: 126, e: 14 }] : [{ a: 128, e: 96 }, { a: 118, e: 104 }] });
    const TRIP = { lean: 58, ht: -24, bob: 10, legs: [{ a: -34, k: 24 }, { a: 46, k: 70 }], arms: [{ a: 96, e: -10 }, { a: 74, e: 4 }] };
    const sideOf = (d) => Math.abs(d[1]) > 1.15 * Math.abs(d[0]) ? (d[1] > 0 ? "front" : "back") : null;
    function runPose(R, m, tau, ms, z, D) {
      const ph = (D * R.kp) / strideAt("run", ms) + m.ph, dv = sideOf(R.dir);
      if (dv) return dWalk((tau * (DEPTH_CAD.run ?? 1.45)) + m.ph, dv, { run: 1, zombie: !!z });
      const p = CYCLE.run(ph), w = Math.sin(tau * 11 + m.ph * 3);
      return { ...p, lean: (p.lean || 0) + 8, ht: -10, arms: R.flail ? [{ a: 150 + 22 * w, e: -18 }, { a: 118 - 26 * w, e: 18 }] : p.arms };
    }
    function crawlPose(R, m, D, ms, tau) {
      const dv = sideOf(R.dir), ph = (D * R.kp) / strideAt("z_crawl", ms) + m.ph + tau * 0.35;
      return dv === "front" && CYCLE.z_crawl_toward ? CYCLE.z_crawl_toward(ph) : dv === "back" && CYCLE.z_crawl_away ? CYCLE.z_crawl_away(ph) : CYCLE.z_crawl(ph);
    }
    function reactPose(C, m, tz, cs, x, y, face, pose, plate, z) {
      const R = m._r18, tau = tz - R.t0, ms = scaleAt(plate, y, x, C.ground) * (C.scale || 1), mv = cs._r18 || move18(R, tau), D = mv.D;
      const moving = (() => { const a = move18(R, tau + 0.06); return Math.abs(a.D - D) + Math.abs(a.S2 - mv.S2) > 0.025; })();
      const w = Math.sin(tz * 7 + m.ph * 5), fdir = Math.abs(R.dir[0]) > 0.05 ? Math.sign(R.dir[0]) : face, toT = R.tp ? (R.tp[0] >= x ? 1 : -1) : face;
      const out = (p, f, J) => ({ x, y, face: f, pose: p, J });
      const k = R.kind;
      // the startle: a jolt toward the danger (not for those already sliding / dropping to crawl)
      if (tau < 0.2 && k !== "slide" && k !== "crawl") { const u = smooth(clamp(tau / 0.12, 0, 1)), B = STARTLE(z); return out(B, k === "turn" || k === "reach" ? toT : face, blendJ(joints(pose), joints(B), u)); }
      if (k === "turn" || (k === "freeze" && tau < R.hold)) {
        if (k === "freeze") return out(tremble({ lean: -6, ht: -14, legs: [{ a: 8, k: 4 }, { a: -8, k: 4 }], arms: z ? [{ a: 120 + 3 * w, e: 36 }, { a: 104 - 3 * w, e: 50 }] : [{ a: 132, e: 104 }, { a: 122, e: 112 }] }, tz, 1), toT);
        const el2 = R.tp ? clamp(Math.atan2((y - 70 * ms) - R.tp[1], Math.abs(R.tp[0] - x) + 1) / D2R, -30, 40) : 0;
        return out({ lean: -4 + 2 * w, ht: clamp(-el2 * 0.6, -26, 20) - 6, legs: [{ a: 14, k: 6 }, { a: -16, k: 8 }], arms: z ? [{ a: 96 + el2 + 6 * w, e: -10 }, { a: 88 + el2 - 6 * w, e: -14 }] : [{ a: 120, e: 100 }, { a: 112, e: 108 }] }, toT);
      }
      if (k === "freeze" || k === "flee") return out(moving ? runPose(R, m, tau, ms, z, D) : tremble(z ? { ...POSE.z_stand(), lean: -4, ht: -12 } : { ...POSE.hands_to_face(), lean: -6 }, tz, 1), moving ? fdir : toT);
      if (k === "stumble") {
        if (tau < R.trip) return out(runPose(R, m, tau, ms, z, D), fdir);
        const u = tau - R.trip, run = runPose(R, m, R.trip, ms, z, fleeD(R, R.trip));
        if (u < 0.16) return out(TRIP, fdir, blendJ(joints(run), joints(TRIP), smooth(u / 0.16)));
        const cp = crawlPose(R, m, D, ms, tau);
        if (u < 0.5) return out(cp, fdir, blendJ(joints(TRIP), joints(cp), smooth((u - 0.16) / 0.34)));
        return out(cp, fdir);
      }
      if (k === "crawl") { const cp = crawlPose(R, m, D, ms, tau); return tau < 0.45 ? out(cp, fdir, blendJ(joints(pose), joints(cp), smooth(tau / 0.45))) : out(cp, fdir); }
      if (k === "climb") return out(moving ? { ...CYCLE.z_climb_side(tau * 1.7 + m.ph), ht: -16 } : { ...(z ? POSE.z_reach_up ? POSE.z_reach_up() : POSE.z_stand() : POSE.stand()), lean: 6 + 3 * w }, fdir);
      if (k === "push") { const wk = CYCLE.walk(D * R.kp / strideAt("walk", ms) + m.ph), sh = Math.max(0, Math.sin(tz * 5.5 + m.ph * 2)); return out({ ...wk, lean: 20 + 8 * sh, ht: -4, arms: [{ a: 88 + 14 * sh, e: -26 + 26 * sh }, { a: 82 + 14 * sh, e: -30 + 26 * sh }] }, fdir); }
      if (k === "pile") {
        const pf = R.pile.dir[0] !== 0 ? Math.sign(R.pile.dir[0]) : face;
        if (moving) return out(runPose({ ...R, dir: R.pile.dir }, m, tau, ms, z, D), pf);
        return out(R.pile.lvl ? { ...CYCLE.z_climb_side(tz * 1.3 + m.ph), ht: -22 } : CYCLE.z_strain(tz * 1.4 + m.ph), pf);
      }
      if (k === "reach") { const T = R.tg || R.tp, f2 = T ? (T[0] >= x ? 1 : -1) : face, el2 = T ? clamp(Math.atan2((y - 70 * ms) - (T[1] - (R.tg ? 80 * ms : 0)), Math.abs(T[0] - x) + 1) / D2R, -30, 50) : 0; return out({ lean: 16 + 3 * w, ht: -el2 * 0.5 - 4, legs: [{ a: 22, k: 8 }, { a: -24, k: 10 }], arms: [{ a: 92 + el2 + 8 * w, e: -6 }, { a: 84 + el2 - 8 * w, e: -14 }] }, f2); }
      if (k === "slide") {
        const sf = Math.abs(R.sdir[0]) > 0.05 ? Math.sign(R.sdir[0]) : face;
        if (R.claw) return out(tau < 1.3 ? { lean: 28, ht: -14, bob: 6, legs: [{ a: -18 + 40 * Math.sin(tz * 14 + m.ph), k: 30 + 18 * Math.sin(tz * 14) }, { a: 18 - 40 * Math.sin(tz * 14 + m.ph), k: 30 - 18 * Math.sin(tz * 14) }], arms: [{ a: 118 + 34 * Math.sin(tz * 7), e: -10 - 28 * Math.cos(tz * 7) }, { a: 118 - 34 * Math.sin(tz * 7), e: -10 + 28 * Math.cos(tz * 7) }] } : CYCLE.z_strain(tz * 1.6 + m.ph), -sf);
        return out(tau < 1.3 ? { ...POSE.z_slip(), arms: [{ a: 162 + 12 * w, e: 10 }, { a: 132 - 12 * w, e: 22 }] } : { ...POSE.sit_floor(), lean: 20 + 6 * w, arms: [{ a: 120 + 20 * w, e: -10 }, { a: 100 - 20 * w, e: 0 }] }, sf);
      }
      return null;
    }
    // gait / idle variety of a motion-18 zombie crowd member that is not reacting: lurchers, limpers, slope climbers, one arm hanging,
    // heads lolled; the front of a moving crowd leans in and claws forward, the rear looks up
    function vary18(C, m, tz, cs, x, y, face, pose, plate, z) {
      if (!z || !pose) return null;
      if (pose.view) { if (pose.view !== "back" || !Array.isArray(pose.arms) || pose.arms.length !== 2) return null; const hb = fr8(m, 22), wb = Math.sin(tz * 2.1 + m.ph * 3); const pb = { ...pose, lean: (pose.lean || 0) + (hb - 0.5) * 8, sway: (pose.sway || 0) + 2 * wb, arms: pose.arms.map((a) => ({ ...a })) }; if (hb < 0.35) pb.arms = [{ a: 150 + 10 * wb, e: -10 }, { a: 140 - 10 * wb, e: -14 }]; else if (hb > 0.85) pb.arms[1] = { a: 8, e: 6 }; return { x, y, face, pose: pb }; }
      const P = cs.P || {}, beh = P.behavior || "idle", h = fr8(m, 21), w = Math.sin(tz * 1.9 + m.ph * 3), A = (pose.arms || []).map((a) => ({ ...a }));
      const mvg = cs.mv && cs.mv.u > 0 && cs.mv.u < 1;
      if (mvg) {
        const up = cs.mv.ty < cs.mv.sy - 30 && Math.abs(cs.mv.ty - cs.mv.sy) > 0.6 * Math.abs(cs.mv.tx - cs.mv.sx), f = m._f18 ?? 0.5;
        let p = pose;
        if (up && h < 0.24) { const ms = scaleAt(plate, y, x, C.ground) * (C.scale || 1); p = { ...CYCLE.z_climb_side(Math.hypot(x - cs.mv.sx, y - cs.mv.sy) / strideAt("shamble", ms) * 1.4 + m.ph), ht: -16 }; return { x, y, face, pose: p }; }
        if (h < 0.4 && CYCLE.limp) { const ms = scaleAt(plate, y, x, C.ground) * (C.scale || 1); p = { ...CYCLE.limp(Math.hypot(x - cs.mv.sx, y - cs.mv.sy) / strideAt("limp", ms) + m.ph) }; if (A.length === 2) p.arms = A; }
        p = { ...p, lean: (p.lean || 0) + (h > 0.8 ? 10 : 0) + (f < 0.3 ? 9 : f > 0.75 ? -3 : 0), ht: (p.ht || 0) + (f > 0.75 ? -10 : h > 0.8 ? 8 : 0) };
        if (A.length === 2) p.arms = f < 0.3 ? [{ a: 100 + 10 * w, e: -14 }, { a: 92 - 10 * w, e: -20 }] : h > 0.9 ? [{ ...A[0] }, { a: 16 + 6 * w, e: 12 }] : A;
        return { x, y, face, pose: p };
      }
      if (beh !== "idle" || A.length !== 2) return null;
      const p = { ...pose, arms: A };
      if (h < 0.22) p.arms[1] = { a: 14 + 5 * w, e: 10 }; else if (h < 0.36) p.ht = (p.ht || 0) + 14 + 4 * w; else if (h < 0.5) { p.lean = (p.lean || 0) + 8; p.arms[0] = { a: 110 + 8 * w, e: -20 }; } else if (h < 0.6) p.ht = (p.ht || 0) - 12;
      return { x, y, face, pose: p };
    }
    function rx18(C, m, mi, tz, cs, x, y, face, pose, plate, z) {
      const R = m._r18;
      if (R && tz >= R.t0 && cs._r18) return reactPose(C, m, tz, cs, x, y, face, pose, plate, z);
      const P = cs.P || {}; if (P.behavior === "swarm" || P.behavior === "rise" || P.behavior === "lie" || P.behavior === "bang") return null;
      return vary18(C, m, tz, cs, x, y, face, pose, plate, z);
    }

    // ================================================================ (3) the sink / swallow (crowd kill `sink` at motion 18)
    // The E038 kill events stay (who, when, the slide's start); at motion 18 each member is DRAGGED down the slope to the funnel's rim
    // (clawing up the slope with its legs scrabbling, or falling back into it, arms flung), then spirals in to its own spot round the cone
    // (not all into the hole) and goes under in STAGES — knees, waist, chest, chin, head, the last raised hand — with a struggle (a surge
    // back up) on each one, clawing down at the surface, grabbing the next one when one is near; a grain collar heaped round the body at the
    // cut; a spray and rings where it vanishes. The funnel cone draws a growing dimple and grain streaks flowing into it (OBJ wrapper below).
    const crowdSinkD = (sk, t) => { if (!sk) return 0; const o = typeof sk === "number" ? { depth: sk } : sk; return o.to != null ? lerp(o.depth ?? 0, o.to, smooth(seg(t, o.at || 0, (o.at || 0) + (o.dur ?? 1)))) : o.depth ?? 0.5; };
    const STAGES = [[0, 0], [0.14, 0.45], [0.3, 0.6], [0.47, 0.74], [0.63, 0.9], [0.77, 1.06], [1, 1.36]];
    function sinkDepth18(v, d0) {
      const S0 = STAGES.map(([a, d], i) => [a, i === 0 ? d0 : Math.max(d0, d)]); if (v >= 1) return 1.4;
      let i = 0; while (i < S0.length - 2 && v > S0[i + 1][0]) i++;
      const [a0, d1] = S0[i], [a1, d2] = S0[i + 1], q = clamp((v - a0) / ((a1 - a0) || 1), 0, 1);
      return lerp(d1, d2, smooth(clamp(q / 0.5, 0, 1))) - 0.035 * Math.sin(Math.PI * clamp((q - 0.5) / 0.5, 0, 1)); // a quick drop, then a struggle that bobs back up
    }
    function sinkSetup18(S, C, m, mi, e, members) {
      const fc = [(e.p1[0] - 0.16 * e.p0[0]) / 0.84, (e.p1[1] - 0.16 * e.p0[1]) / 0.84];
      let fo = null, bd = 1e12; for (const ob of S.objs) if (ob.o.type === "grain_funnel") { const d = Math.hypot(ob.o.x - fc[0], ob.o.y - fc[1]); if (d < bd) { bd = d; fo = ob.o; } }
      const r = fo ? fo.r ?? 70 : 70, tilt = fo ? fo.tilt ?? 0.42 : 0.42, c = fo ? [fo.x, fo.y] : fc, vx = e.p0[0] - c[0], vy = (e.p0[1] - c[1]) / tilt, L0 = Math.hypot(vx, vy);
      const ks = crowdKills(C, members); let nb = -1, nd = 1e12;
      members.forEach((q, j) => { if (j === mi) return; const K = ks[j]; if (K && K.t < e.t + 0.25) return; const p = crowdState(C, q, e.t), d = Math.hypot(p.x - e.p0[0], (p.y - e.p0[1]) * 1.6); if (d < nd) { nd = d; nb = j; } });
      return { c, r, tilt, ang0: Math.atan2(vy, vx || 1e-6), L0, rim: r * 0.92, rf: r * (0.3 + 0.32 * fr8(m, 31)), swirl: (fr8(m, 32) < 0.5 ? 1 : -1) * (0.22 + 0.35 * fr8(m, 33)), claw: fr8(m, 34) < 0.6, nb: nd < 75 * e.s ? nb : -1, d0: crowdSinkD(C.sink, e.t), sdur: e.dur * 1.15, col: e.col || "#d9b75e" };
    }
    function fxEls18(S, m) {
      if (m._fx18) return m._fx18; const G = S._fx18; if (!G) return null;
      const g = el("g", { opacity: 0 }, G), col = "#d9b75e";
      return hid8(m, "_fx18", { g, r1: el("ellipse", { fill: "none", stroke: shadeHex(col, 0.58), "stroke-width": 2 }, g), r2: el("ellipse", { fill: "none", stroke: shadeHex(col, 0.7), "stroke-width": 1.6 }, g), sp: el("path", { fill: "none", stroke: shadeHex(col, 0.62), "stroke-linecap": "round", "stroke-width": 2 }, g) });
    }
    function sinkOff18(m) {
      if (m._sk18on) { if (m.F._sinkOn && m.F._sinkId) m.F.g.setAttribute("clip-path", `url(#${m.F._sinkId})`); else if (m.F.g.removeAttribute) m.F.g.removeAttribute("clip-path"); m._sk18on = false; }
      if (m._col18) m._col18.setAttribute("rx", 0);
      if (m._fx18) m._fx18.g.setAttribute("opacity", 0);
    }
    function drawSunk18(S, C, m, mi, e, tau, z, members) {
      const Q = m._sq18 && m._sq18.e === e ? m._sq18 : hid8(m, "_sq18", { e, ...sinkSetup18(S, C, m, mi, e, members) });
      const s = e.s, Hu = 100 * ((m.F.spec && m.F.spec.height) || 1), slide = e.slide;
      // where: dragged to the rim (accelerating), then spiralling in to its own spot round the cone
      const ud = clamp(tau / slide, 0, 1), v = clamp((tau - slide * 0.85) / Q.sdur, 0, 1), rs = Math.min(Q.L0, Q.rim);
      const rho = tau < slide ? lerp(Q.L0, rs, EASE.in(ud)) : lerp(rs, Q.rf, smooth(v)), ang = Q.ang0 + (tau < slide ? 0 : Q.swirl * smooth(v));
      const x = Q.c[0] + Math.cos(ang) * rho, ys = Q.c[1] + Math.sin(ang) * rho * Q.tilt;
      // how deep (fraction of the standing height): feet / shins while dragged, then the stages
      const dDrag = lerp(Q.d0, Math.max(Q.d0, 0.3), EASE.in(ud)), dep = tau < slide * 0.85 ? dDrag : sinkDepth18(v, Math.max(Q.d0, 0.3)), D = dep * Hu;
      const w = Math.sin(tau * 9 + m.ph), w2 = Math.sin(tau * 13 + m.ph * 2), tw = Math.sin(tau * 7 + m.ph);
      const toC = Q.c[0] >= x ? 1 : -1;
      let face = Q.claw ? -toC : toC, pose;
      if (tau < slide * 0.85) { // dragged: clawing up the slope (legs scrabbling) or falling back into it, arms flung
        pose = Q.claw ? { lean: 30, ht: -16, bob: 4 + 4 * w, legs: [{ a: -20 + 42 * Math.sin(tau * 15 + m.ph), k: 32 + 20 * Math.sin(tau * 15) }, { a: 20 - 42 * Math.sin(tau * 15 + m.ph), k: 32 - 20 * Math.sin(tau * 15) }], arms: [{ a: 122 + 36 * tw, e: -10 - 30 * Math.cos(tau * 7) }, { a: 122 - 36 * tw, e: -10 + 30 * Math.cos(tau * 7) }] }
          : { ...POSE.z_slip(), arms: [{ a: 160 + 14 * w, e: 10 + 8 * w2 }, { a: 134 - 14 * w, e: 22 }] };
      } else {
        const cl = (tau * 1.5 + fr8(m, 35)) % 1, clawA = cl < 0.38 ? Math.sin((Math.PI * cl) / 0.38) : 0, side = Math.floor(tau * 1.5 + fr8(m, 35)) % 2;
        const arms = v < 0.63 ? [{ a: 160 + 16 * w, e: -10 + 14 * w2 }, { a: 168 - 14 * w, e: -16 - 10 * w2 }] : v < 0.77 ? [{ a: 172 + 9 * w, e: -6 + 16 * w2 }, { a: 166 - 9 * w, e: -14 + 12 * w }] : [{ a: 176 + 4 * w, e: -2 + 22 * Math.sin(tau * 17) }, { a: 30, e: 20 }];
        if (v < 0.63 && clawA > 0) arms[side] = { ik: [16 + 6 * w, -D + 6 - 30 * (1 - clawA)], elbow: "down" }; // clawing down at the surface
        if (Q.nb >= 0 && v > 0.06 && v < 0.6) { // grabbing the next one
          const nm = members[Q.nb], np = crowdState(C, nm, e.t + tau), dxl = (np.x - x) / s;
          if (Math.abs(dxl) < 80) { face = dxl >= 0 ? 1 : -1; arms[0] = { ik: [Math.abs(dxl) - 6, (np.y - ys) / s - 60 + D * 0.15], elbow: "down" }; }
        }
        pose = { lean: -6 + 6 * Math.sin(tau * 5 + m.ph), ht: v < 0.5 ? -16 + 6 * Math.sin(tau * 3) : -32, bob: 0, legs: [{ a: 12 + 10 * w, k: 20 }, { a: -10 - 10 * w, k: 24 }], arms };
      }
      m.cy = ys;
      draw(m.F, { x, y: ys + D * s, s, face, pose, expr: z ? "zombie" : "worried", t: tau, noShadow: true });
      // the cut at the surface (figure units: the body is lowered by D) + the grain collar heaped round it (the crowd's own `sink` clip is
      // set up first, so drawFrame's applySink never swaps it back in over this one)
      if (C.sink && !m.F._sinkOn && S.sinkDefs) applySink(m.F, C.sink, e.t + tau, S.sinkDefs, `${String(S.shot.id).replace(/[^a-zA-Z0-9_-]/g, "")}c${C._k18 ?? 0}m${mi}`);
      if (!m._c18) { const cid = `m18s${String(S.shot.id).replace(/[^a-zA-Z0-9_-]/g, "")}_${C._k18 ?? 0}_${mi}`; hid8(m, "_c18r", el("rect", { x: -400, y: -600, width: 800, height: 600 }, el("clipPath", { id: cid }, el("defs", {}, m.F.g)))); hid8(m, "_c18", cid); }
      m._c18r.setAttribute("height", q1(Math.max(0, 600 - D)));
      m.F.g.setAttribute("clip-path", `url(#${m._c18})`); m._sk18on = true;
      if (!m._col18) hid8(m, "_col18", el("ellipse", { fill: Q.col, stroke: shadeHex(Q.col, 0.5), "stroke-width": 1.3 }, m.F.g));
      if (m.F.g.lastChild !== m._col18) m.F.g.appendChild(m._col18);
      const gone = dep >= 1.38, cw = (dep > 1.02 ? 11 : 22) + 4 * Math.sin(tau * 6 + m.ph); // only the hand left: a small ring round the wrist
      m._col18.setAttribute("cx", 0); m._col18.setAttribute("cy", q1(-D + 3)); m._col18.setAttribute("rx", gone ? 0 : q1(cw)); m._col18.setAttribute("ry", gone ? 0 : q1(8 + 2 * Math.abs(w)));
      // spray + rings: a kick of grain when it loses its footing, a spray and two rings where the head goes under and where the hand does
      const F = fxEls18(S, m); if (!F) return;
      const tHead = slide * 0.85 + 0.77 * Q.sdur, tHand = slide * 0.85 + Q.sdur, ev = [[0.05, 0.5, 0.55], [tHead, 1, 1], [tHand, 0.65, 0.8]];
      let on = false, dSp = "", rr1 = 0, rr2 = 0, ro1 = 0, ro2 = 0;
      for (const [t0, k, ring] of ev) {
        const u = tau - t0; if (u < 0 || u > 1.1) continue; on = true;
        if (u < 0.55) for (let j = 0; j < 7; j++) { const a = -Math.PI / 2 + (j - 3) * 0.32 + (fr8(m, 40 + j) - 0.5) * 0.3, sp = (55 + 50 * fr8(m, 50 + j)) * k * s, P = (uu) => [x + Math.cos(a) * sp * uu, Math.min(ys + 3 * s, ys + Math.sin(a) * sp * uu * 1.6 + 260 * s * uu * uu)], p1 = P(u), p0 = P(Math.max(0, u - 0.07)); if (u > 0.01) dSp += `M${q1(p0[0])},${q1(p0[1])} L${q1(p1[0])},${q1(p1[1])} `; }
        if (ring) { const r1u = clamp(u / 0.9, 0, 1), r2u = clamp((u - 0.22) / 0.85, 0, 1); rr1 = Math.max(rr1, (10 + 46 * EASE.out(r1u)) * s * ring); ro1 = Math.max(ro1, 0.75 * (1 - r1u)); rr2 = Math.max(rr2, (6 + 34 * EASE.out(r2u)) * s * ring); ro2 = Math.max(ro2, r2u > 0 ? 0.55 * (1 - r2u) : 0); }
      }
      F.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      F.sp.setAttribute("d", dSp || "M0,0"); F.sp.setAttribute("stroke-width", q1(Math.max(1.2, 2.6 * s)));
      F.r1.setAttribute("cx", q1(x)); F.r1.setAttribute("cy", q1(ys)); F.r1.setAttribute("rx", q1(rr1)); F.r1.setAttribute("ry", q1(rr1 * Q.tilt)); F.r1.setAttribute("opacity", q3(ro1));
      F.r2.setAttribute("cx", q1(x)); F.r2.setAttribute("cy", q1(ys)); F.r2.setAttribute("rx", q1(rr2)); F.r2.setAttribute("ry", q1(rr2 * Q.tilt)); F.r2.setAttribute("opacity", q3(ro2));
    }

    // ---- grain_funnel at motion 18: a dimple growing round the cone + grain streaks and slump rings flowing into it (wraps the E038 object)
    const gfMake = OBJ.grain_funnel && OBJ.grain_funnel.make, gfDraw = OBJ.grain_funnel && OBJ.grain_funnel.draw;
    if (gfMake && gfDraw) {
      OBJ.grain_funnel.make = function (g, o, id) {
        const E = gfMake.call(this, g, o, id);
        if (!(o._stage && o._stage.m18) || !E || !E.G) return E;
        const col = o.color || "#d9b75e", uid = String(id || "gf").replace(/[^a-zA-Z0-9_-]/g, "") + "f18", d = el("defs", {}, null), gr = el("radialGradient", { id: uid }, d);
        [[0, shadeHex(col, 0.45), 0.6], [0.55, shadeHex(col, 0.66), 0.38], [1, shadeHex(col, 0.85), 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, gr));
        E.G.insertBefore(d, E.G.firstChild);
        const dim = el("ellipse", { fill: `url(#${uid})` }, null); E.G.insertBefore(dim, E.cone);
        const n = o.streaks ?? 30, ins = (node) => { E.G.insertBefore(node, E.hole); return node; };
        E.f18 = { dim, rings: [0, 1, 2].map(() => ins(el("ellipse", { fill: "none", stroke: shadeHex(col, 0.6), "stroke-width": 1.6 }, null))),
          st: Array.from({ length: n }, (_, j) => ins(el("path", { fill: "none", stroke: j % 3 === 2 ? shadeHex(col, 1.22) : shadeHex(col, 0.52), "stroke-linecap": "round" }, null))) };
        return E;
      };
      OBJ.grain_funnel.draw = function (E, o, t, on, S) {
        gfDraw.call(this, E, o, t, on, S);
        if (!E || !E.f18) return;
        const a = o.at ?? 0, k = smooth(seg(t, a, a + (o.grow ?? 1))) * (o.shut != null ? 1 - smooth(seg(t, o.shut, o.shut + 1.2)) : 1);
        if (!(k > 0.01) || t < a) return;
        const r0 = o.r ?? 70, tilt = o.tilt ?? 0.42, tt = t - a, gr = smooth(clamp(tt / ((o.grow ?? 1) + 2.8), 0, 1)), Rd = r0 * (1.25 + 1.35 * gr) * k, Ro = Rd * 1.12, cx = o.x, cy = o.y, F = E.f18;
        F.dim.setAttribute("cx", q1(cx)); F.dim.setAttribute("cy", q1(cy + r0 * tilt * 0.08)); F.dim.setAttribute("rx", q1(Rd)); F.dim.setAttribute("ry", q1(Rd * tilt));
        F.rings.forEach((R, i) => { const q = (tt * 0.42 + i / 3) % 1, rad = Ro * (1 - q) + r0 * 0.3 * q; R.setAttribute("cx", q1(cx)); R.setAttribute("cy", q1(cy)); R.setAttribute("rx", q1(rad)); R.setAttribute("ry", q1(rad * tilt)); R.setAttribute("opacity", q3(k * 0.4 * Math.sin(Math.PI * q))); });
        const n = F.st.length, sw = Math.max(1.4, r0 * 0.026), spin = o.spin ?? 1;
        F.st.forEach((P, j) => {
          const fj = ((j * 0.6180339) % 1), q = (tt * (0.42 + 0.22 * fj) + fj) % 1, th0 = j * 2.39996 + tt * 0.12 * spin;
          const radA = Ro * Math.pow(1 - q, 1.25) + r0 * 0.12, len = 0.2 * Ro * (1 - 0.55 * q) + 4; let d = "";
          for (let s = 0; s <= 4; s++) { const rr = radA + (len * s) / 4, th = th0 + spin * 1.5 * Math.pow(1 - rr / (Ro + r0), 1.6); d += (s ? " L" : "M") + q1(cx + Math.cos(th) * rr) + "," + q1(cy + Math.sin(th) * rr * tilt); }
          P.setAttribute("d", d); P.setAttribute("stroke-width", q1(sw * (j % 3 === 2 ? 0.75 : 1)));
          P.setAttribute("opacity", q3(k * (j % 3 === 2 ? 0.55 : 0.85) * Math.min(1, q * 5) * Math.min(1, (1 - q) * 3.5)));
        });
      };
    }

    // ---- OBJ grain_flow (new name; opt-in): `{ type: "grain_flow", poly: [[x, y], …] (the grain surface) | area: [x0, y0, x1, y1], to: [[x, y],
    //   …] (where it drains: funnels, the gates under the pile; each streak runs to its nearest) | dir: [dx, dy], at? (0), until?, fade? (0.6 s),
    //   n? (60), speed? (px/s, 110), len? (px, 34), w? (px, 2.2), color? }` — the surface of a pile running: streaks of grain sliding
    //   downhill to the drains, light and dark. Behind the figures.
    const inPoly8 = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / ((yj - yi) || 1e-9) + xi) c = !c; } return c; };
    OBJ.grain_flow = {
      make(g, o, id) {
        const col = o.color || "#d9b75e", n = o.n ?? 60, r = rng(hash("gflow:" + (o.seed ?? id))), G = el("g", { opacity: 0 }, g);
        const P = o.poly || (o.area ? [[o.area[0], o.area[1]], [o.area[2], o.area[1]], [o.area[2], o.area[3]], [o.area[0], o.area[3]]] : [[0, 0], [1920, 0], [1920, 1080], [0, 1080]]);
        const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], spawn = [];
        for (let tr = 0; spawn.length < n * 3 && tr < n * 60; tr++) { const x = lerp(bb[0], bb[2], r()), y = lerp(bb[1], bb[3], r()); if (inPoly8(P, x, y)) spawn.push([x, y]); }
        return { G, P, spawn, ph: Array.from({ length: n }, () => [r(), 1.0 + 0.9 * r()]), st: Array.from({ length: n }, (_, j) => el("path", { fill: "none", stroke: j % 3 === 2 ? shadeHex(col, 1.22) : shadeHex(col, 0.5), "stroke-linecap": "round" }, G)) };
      },
      draw(E, o, t) {
        const a = o.at ?? 0, fd = o.fade ?? 0.6, env = smooth(seg(t, a, a + fd)) * (o.until != null ? 1 - smooth(seg(t, o.until - fd, o.until)) : 1);
        if (!(env > 0.01) || !E.spawn.length) { E.G.setAttribute("opacity", 0); return; }
        E.G.setAttribute("opacity", 1);
        const sp = o.speed ?? 110, len = o.len ?? 34, wd = o.w ?? 2.2, to = o.to || null;
        E.st.forEach((Pth, j) => {
          const [f0, Lf] = E.ph[j], cyc = (t - a) / Lf + f0, q = cyc - Math.floor(cyc), k = Math.floor(cyc), S0 = E.spawn[(j * 3 + k * 7) % E.spawn.length];
          let dx, dy; if (to && to.length) { let b = to[0], bd = 1e12; for (const p of to) { const d = Math.hypot(p[0] - S0[0], p[1] - S0[1]); if (d < bd) { bd = d; b = p; } } dx = b[0] - S0[0]; dy = b[1] - S0[1]; } else [dx, dy] = o.dir || [0, 1];
          const L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, trav = Math.min(L * 0.9, sp * Lf * q), hx = S0[0] + ux * trav, hy = S0[1] + uy * trav, l2 = len * (0.6 + 0.4 * f0);
          if (o.poly && !inPoly8(E.P, hx, hy)) { Pth.setAttribute("opacity", 0); return; }
          const bend = Math.sin(j * 1.7) * 0.25 * l2;
          Pth.setAttribute("d", `M${q1(hx - ux * l2)},${q1(hy - uy * l2)} Q${q1(hx - ux * l2 * 0.5 - uy * bend)},${q1(hy - uy * l2 * 0.5 + ux * bend)} ${q1(hx)},${q1(hy)}`);
          Pth.setAttribute("stroke-width", q1(wd * (j % 3 === 2 ? 0.7 : 1)));
          Pth.setAttribute("opacity", q3(env * 0.8 * Math.min(1, q * 4) * Math.min(1, (1 - q) * 3)));
        });
      },
    };

    // ================================================================ mount
    function pre18b(S) {
      if (!S.m18) return;
      S.crowds.forEach((cw, k) => {
        const C = cw.C; if (!C._m18 || C.kind === "animal") return;
        hid8(C, "_k18", k);
        clump18(S, cw, k);
        C._ph = null; C._kills = null; C._sw = null;
        if (plan18(S, cw, k)) hid8(C, "_st18b", st18);
        hid8(C, "_rx18", rx18);
      });
    }
    function post18b(S) {
      if (!S.m18) return;
      let fx = null;
      for (const cw of S.crowds) {
        const C = cw.C; if (!C._m18 || !C._b38) continue;
        const hasSink = [...C._b38.values()].some((ev) => ev && ev.some((e) => e && e.kind === "sink")); if (!hasSink) continue;
        if (!fx) fx = S._fx18 || hid8(S, "_fx18", el("g", {}, S.back));
        const prev = C._e25, members = cw.m;
        C._e25 = (C2, m, mi, tz, plate, z) => {
          const K = crowdKills(C2, members)[mi];
          if (K && K._b38 && K._b38.kind === "sink" && tz >= K.t) { drawSunk18(S, C2, m, mi, K._b38, tz - K.t, z, members); return true; }
          sinkOff18(m);
          return prev ? prev(C2, m, mi, tz, plate, z) : null;
        };
      }
    }
    HOOKS.onMount("m18_b", { pre: pre18b, post: post18b });
  }
  // ---- motion 18 pass B END (stage)