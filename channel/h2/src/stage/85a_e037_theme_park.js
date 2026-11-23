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