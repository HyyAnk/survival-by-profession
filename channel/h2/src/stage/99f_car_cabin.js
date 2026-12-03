  // ---- in-car scenes (engine pass 2026-11-23, owner: "seats inside the car and cars on the move, for the scenes inside the car")
  // Guide: pipeline/h2/guide/car-interior.md. Additive (no motion gate): a new object type `car_cabin` (the inside of a moving car, drawn
  // in code over an OUTSIDE plate, three camera set-ups, named seats with seated poses), `plate_scroll` (the plate slides past a vehicle held
  // in frame: a tracking shot) and the vehicle key `cruise` (wheels roll at a speed without moving the car — block "motion 24" reads it).
  //
  // { type: "car_cabin", id, view: "side" | "front" | "rear", x? (960), y? (540), s? (px per rig unit: side 11, front 9.5, rear 10), face?
  //   (side: 1 = nose to screen right), rhd?: true (wheel on the right), color? (body), trim? (inside panels), seat? (seat cloth), lining?
  //   (headliner), speed?: 0..1.5 | [[t, v]] (0.8; 1 ≈ 50 km/h, 0 = standing), steer?: −1..1 | [[t, v]] (− = a left turn), bumps?: [t…],
  //   rough?: 0..1 (road judder, 0.25), brake?: [t | [t, hold]], crash?: t | { at, power? }, run?: false (no idle shake), night?: true,
  //   lamps?: true (night: street lamps pass → light sweeps through the cabin), rain?: true, wipers?: true | [[t0, t1]], crack?: t |
  //   [{ at, u?, v? }], slap?: [{ t, win?, u?, dur? }], glare?: [[t0, t1]] (headlights from outside), flow?: false (outside stands still),
  //   vp?: [x, y] (front / rear: where the road runs to, stage px), posts?: "pole" | "lamp" | "tree" | false, road?: { lane?: dx } (front /
  //   rear: lane dashes from the vp), blur?: false, z? (3000) }
  // Seats (ride: "<cabin id>", seat): driver, passenger, back (behind the driver), back2 (behind the passenger), back3 (middle).
  {
    const CABZ = 3000;
    const r1 = (v) => (Math.round(v * 10) / 10).toString(), r2 = (v) => (Math.round(v * 100) / 100).toString(), r3 = (v) => (Math.round(v * 1000) / 1000).toString();
    const kvC = (k, t, d0) => (k == null ? d0 : k === true ? 1 : k === false ? 0 : typeof k === "number" ? k : keyAt(k, t, d0));
    const pthC = (par, d, fill, w, extra) => el("path", Object.assign({ d, fill: fill || "none", stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 0.3, "stroke-linejoin": "round", "stroke-linecap": "round" }, extra || {}), par);
    const ptsD = (P, close) => P.map((p, i) => `${i ? "L" : "M"}${r2(p[0])},${r2(p[1])}`).join(" ") + (close === false ? "" : " Z");
    const rndD = (x0, y0, x1, y1, r) => `M${x0 + r},${y0} L${x1 - r},${y0} Q${x1},${y0} ${x1},${y0 + r} L${x1},${y1 - r} Q${x1},${y1} ${x1 - r},${y1} L${x0 + r},${y1} Q${x0},${y1} ${x0},${y1 - r} L${x0},${y0 + r} Q${x0},${y0} ${x0 + r},${y0} Z`;
    const ellD = (cx, cy, rx, ry) => `M${r2(cx - rx)},${r2(cy)} a${r2(rx)},${r2(ry)} 0 1,0 ${r2(2 * rx)},0 a${r2(rx)},${r2(ry)} 0 1,0 ${r2(-2 * rx)},0 Z`;
    const tone = (hex, k) => shadeHex(hex, k);
    let UIDC = 0;
    const plateHref = (S) => (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", S.plate);
    const crashOf = (o) => (o.crash == null ? null : typeof o.crash === "number" ? { at: o.crash, power: 1 } : { at: o.crash.at ?? 0, power: o.crash.power ?? 1 });
    const SEATS = ["driver", "passenger", "back", "back2", "back3"];
    // 2026-11-24 truck cab pass: other cabin bodies register here (`body: "truck"` → 99g_truck_cab.js); no body = the saloon below, unchanged
    const BODIES = {}, TB = (o) => (o.body && BODIES[o.body]) || null;
    const cabS = (o) => o.s ?? (TB(o) ? TB(o).s[o.view || "side"] : (o.view || "side") === "side" ? 6.2 : (o.view === "front" ? 9.5 : 10));
    const cabXY = (o, s) => (TB(o) ? TB(o).xy(o, s) : (o.view || "side") === "side" ? [o.x ?? 960 - 14 * s * (o.face || 1), o.y ?? 528] : [o.x ?? 960, o.y ?? 540]); // side: the whole car centred

    // ------------------------------------------------------------------ the drive: speed, distance, lurch, roll, bounce (pure functions of t)
    function vAt(o, t) {
      let v = Math.max(0, kvC(o.speed, t, 0.8));
      const C = crashOf(o); if (C && t >= C.at) v *= Math.max(0, 1 - (t - C.at) / 0.12);
      return v;
    }
    function tbl(o) { // cumulative distance (speed × s) at 1/60 s steps, cached on the object
      if (o._cc37) return o._cc37;
      const S = o._stage, T = Math.max(2, (S && S.shotDur) || 12) + 2, dt = 1 / 60, n = Math.ceil(T / dt) + 2, d = new Float64Array(n);
      for (let i = 1; i < n; i++) d[i] = d[i - 1] + 0.5 * (vAt(o, (i - 1) * dt) + vAt(o, i * dt)) * dt;
      Object.defineProperty(o, "_cc37", { value: { d, dt, n }, enumerable: false, configurable: true });
      return o._cc37;
    }
    function distAt(o, t) { const T = tbl(o), u = Math.max(0, t) / T.dt, i = Math.min(T.n - 2, Math.floor(u)), f = Math.min(1, u - i); return T.d[i] + (T.d[i + 1] - T.d[i]) * f + (u > T.n - 1 ? (u - T.n + 1) * T.dt * vAt(o, t) : 0); }
    // forward lurch (+ = the riders are thrown toward the nose): braking from the speed keys + brake pulses + the crash
    function lurchAt(o, t) {
      const h = 0.08, a = (vAt(o, t + h) - vAt(o, Math.max(0, t - h))) / (t > h ? 2 * h : h + Math.min(t, h));
      let L = clamp(-a * 0.55, -0.8, 0.9);
      for (const b of o.brake || []) {
        const t0 = Array.isArray(b) ? b[0] : b, hold = Array.isArray(b) ? b[1] ?? 0.6 : 0.6;
        if (t < t0) continue;
        const up = smooth(clamp((t - t0) / 0.12, 0, 1)), rel = t - t0 - hold;
        L += rel < 0 ? up : Math.exp(-rel * 7) * Math.cos(rel * 11);
      }
      const C = crashOf(o);
      if (C && t >= C.at) { const u = t - C.at; L += C.power * (u < 0.07 ? 2.2 * u / 0.07 : 2.2 * Math.exp(-(u - 0.07) * 4.2) * Math.cos((u - 0.07) * 8)); }
      return L;
    }
    const rollAt = (o, t) => clamp(-kvC(o.steer, t, 0) * Math.min(1.2, vAt(o, t) / 0.8), -1.4, 1.4); // + = thrown to the car's right
    function bounceAt(o, t) { // + = down (local units)
      let b = 0;
      for (const tb of o.bumps || []) { const u = t - tb; if (u >= 0 && u < 1.2) b += 2.6 * Math.exp(-u * 6.5) * Math.sin(u * 21); }
      const v = vAt(o, t), rough = kvC(o.rough, t, 0.25) * Math.min(1, v / 0.6);
      b += rough * (Math.sin(t * 23.1) * 0.35 + Math.sin(t * 37.7 + 1.3) * 0.22 + Math.sin(t * 13.3 + 0.4) * 0.3);
      if (o.run !== false) b += Math.sin(t * 71) * 0.08;
      const C = crashOf(o); if (C && t >= C.at) { const u = t - C.at; b += C.power * 3.2 * Math.exp(-u * 5) * Math.sin(u * 31); }
      return b;
    }
    const shakeAt = (o, t) => { const C = crashOf(o); if (!C || t < C.at) return [0, 0]; const u = t - C.at, k = C.power * 2.4 * Math.exp(-u * 4.5); return [k * Math.sin(u * 47), k * Math.cos(u * 39) * 0.6]; };

    // ------------------------------------------------------------------ seated poses (rig units; side view faces right, feet at 0)
    Object.assign(POSE, {
      // side view, in a car seat: thighs forward, hands resting on the lap
      car_sit: () => ({ lean: -10, bob: 24, legs: [{ ik: [30, -12], bend: "up" }, { ik: [28, -13], bend: "up" }], arms: [{ ik: [11, -30], elbow: "down" }, { ik: [13, -31], elbow: "down" }] }),
      // front view (facing the camera) and back view in a car seat: knees forward, hands on the lap
      car_front: () => ({ view: "front", bob: 34, ht: 2, legs: [{ ik: [-8, -24], bend: "up" }, { ik: [8, -24], bend: "up" }], arms: [{ ik: [-9, -20] }, { ik: [9, -20] }] }),
      car_back: () => ({ view: "back", bob: 34, ht: 2, legs: [{ ik: [-8, -24], bend: "up" }, { ik: [8, -24], bend: "up" }], arms: [{ ik: [-11, -24] }, { ik: [11, -24] }] }),
    });
    const SIT_LEGS = { side: "car_sit", front: "car_front", rear: "car_back" };

    // ------------------------------------------------------------------ geometry per view (local units = rig units, origin = o.x / o.y)
    // seat → { x, y (the rider's root), k (scale), lane: "near" | "far" | "mid" }
    function seatGeo(o, sk) {
      if (TB(o)) return TB(o).seatGeo(o, sk);
      const view = o.view || "side", rhd = !!o.rhd;
      const lane = (q) => { const left = rhd ? q === "passenger" || q === "back2" : q === "driver" || q === "back"; return left ? "L" : "R"; };
      if (view === "side") {
        const nearSide = (o.face || 1) > 0 ? "L" : "R", row = sk === "driver" || sk === "passenger" ? 0 : 1;
        const ln = sk === "back3" ? "mid" : lane(sk) === nearSide ? "near" : "far";
        const x = row ? -40 : 16, dz = ln === "near" ? 0 : ln === "mid" ? 1 : 2;
        return { x: x - 4.5 * dz, y: 34 - 1.8 * dz, k: 1 - 0.04 * dz, lane: ln, row }; // the far lane sits back / up a little so its face shows behind the near rider
      }
      if (view === "front") { // from the bonnet: the car's left (LHD driver) is on screen RIGHT
        const sx = (q) => (lane(q) === "L" ? 1 : -1);
        if (sk === "driver" || sk === "passenger") return { x: 17 * sx(sk), y: 36, k: 1, lane: "front", row: 0 };
        if (sk === "back3") return { x: 0, y: 18, k: 0.8, lane: "back", row: 1 };
        return { x: 27 * sx(sk), y: 20.5, k: 0.78, lane: "back", row: 1 };
      }
      // rear: from behind the back seat looking forward — the car's left is screen LEFT
      const sx = (q) => (lane(q) === "L" ? -1 : 1);
      if (sk === "driver" || sk === "passenger") return { x: 30 * sx(sk), y: 30, k: 1, lane: "front", row: 0 };
      if (sk === "back3") return { x: 0, y: 100, k: 1.3, lane: "back", row: 1 };
      return { x: 76 * sx(sk), y: 100, k: 1.05, lane: "back", row: 1 };
    }
    const wheelGeo = (o) => { // the steering wheel centre (local) for this view
      if (TB(o)) return TB(o).wheelGeo(o);
      const view = o.view || "side", g = seatGeo(o, "driver");
      if (view === "side") return { c: [g.x + 17 * g.k, -8 - (34 - g.y)], k: g.k, lane: g.lane };
      if (view === "front") return { c: [g.x, 1.5], k: 1 };
      return { c: [g.x, -7], k: 1 };
    };
    // the windows of each view (local): holes in the cabin, where the outside shows
    function sideWins() {
      return {
        front: [[-3.5, -8], [55, -8], [45, -41], [-2, -42.5]],
        back: [[-10, -8], [-10, -42.5], [-54, -42], [-63, -8]],
        quarter: [[-66, -10], [-57, -35], [-62, -35], [-72, -10]],
        ahead: [[64.5, -5], [47.5, -45], [47.5, -80], [140, -80], [140, -2]],
        behind: [[-69.5, -6], [-58.5, -45], [-58.5, -80], [-140, -80], [-140, -4]],
      };
    }
    const FRONT = { win: [[-37, -35], [37, -35], [54, 6], [-54, 6]], rear: [[-30, -25], [30, -25], [34, -8], [-34, -8]] };
    const REAR = { win: [[-56, -40], [56, -40], [64, -4], [-64, -4]], left: [[-72, -38], [-140, -46], [-140, 6], [-70, -2]], right: [[72, -38], [140, -46], [140, 6], [70, -2]] };

    // ------------------------------------------------------------------ make
    function makeCabin(g, o, id) {
      const S = o._stage, view = o.view || "side", Z0 = o.z ?? CABZ, cid = String(id || "cc" + ++UIDC).replace(/[^a-zA-Z0-9_-]/g, "") + "c37";
      if (o.z == null) o._z = Z0;
      const col = o.color || "#5c7fa8", trim = o.trim || (o.night ? "#2a2e33" : "#3e444a"), seatC = o.seat || (o.night ? "#24282c" : "#33393f"), lining = o.lining || (o.night ? "#5a6066" : "#a7adb2"), dash = o.night ? "#1b1e21" : "#262a2e";
      const E = { view, Z0, layers: [], local: [], col, cid };
      const defs = el("defs", {}, g); E.defs = defs;
      const L = (dz, local = true) => { const lg = el("g", {}, null); E.layers.push({ g: lg, z: Z0 + dz }); if (local) E.local.push(lg); return lg; };
      E.g0 = g; E.local.push(g); // the object's own group = the frontmost layer (z = Z0)
      // ---- the outside (stage coords): the plate sliding past (side) or flowing toward / away (front / rear), posts, road dashes
      const OUT = L(-20, false);
      E.blur = o.blur === false ? null : el("feGaussianBlur", { stdDeviation: "0 0" }, el("filter", { id: cid + "bl", x: "-5%", y: "-5%", width: "110%", height: "110%" }, defs));
      const outIn = el("g", E.blur ? { filter: `url(#${cid}bl)` } : {}, OUT);
      if (view === "side") { // strips of the plate slide at k × the speed (default one strip: the whole frame)
        E.strips = (o.bands || [{ y: [0, 1080], k: 1 }]).map((B, j) => {
          const cp = el("clipPath", { id: `${cid}b${j}` }, defs); el("rect", { x: -40, y: B.y[0], width: 2000, height: B.y[1] - B.y[0] }, cp);
          const sg = el("g", { "clip-path": `url(#${cid}b${j})` }, outIn);
          return { k: B.k ?? 1, tiles: [0, 1, 2].map(() => el("image", { href: plateHref(S), x: 0, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, sg)) };
        });
      } else {
        E.flow = [0, 1].map(() => el("image", { href: plateHref(S), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, outIn));
      }
      E.postG = el("g", {}, OUT); E.posts = Array.from({ length: 6 }, () => ({ g: el("g", { opacity: 0 }, E.postG) }));
      const pk = o.posts ?? (view === "side" ? false : o.night ? "lamp" : "pole");
      for (const P of E.posts) {
        if (!pk) continue;
        if (pk === "tree") { P.trunk = el("path", { fill: "#2b2620", stroke: INK, "stroke-width": 1.4 }, P.g); P.crown = el("path", { fill: "#2f4a33", stroke: INK, "stroke-width": 1.4 }, P.g); }
        else { P.pole = el("path", { fill: pk === "lamp" ? "#3a3f44" : "#5b6168", stroke: INK, "stroke-width": 1.4 }, P.g); if (pk === "lamp") { P.head = el("path", { fill: "#3a3f44", stroke: INK, "stroke-width": 1.2 }, P.g); P.halo = el("circle", { fill: "#ffe2a6", opacity: 0 }, P.g); } }
      }
      E.pk = pk;
      E.dashG = o.road && view !== "side" ? el("path", { fill: "#e9e4d2", opacity: 0.9 }, OUT) : null;
      // ---- the cabin
      const W = view === "side" ? sideWins() : null;
      if (TB(o)) { E.body = TB(o); TB(o).build(E, o, L, g, { defs, cid }); }
      else if (view === "side") buildSide(E, o, L, g, { col, trim, seatC, lining, dash, W, defs, cid });
      else if (view === "front") buildFront(E, o, L, g, { col, trim, seatC, lining, dash, defs, cid });
      else buildRear(E, o, L, g, { col, trim, seatC, lining, dash, defs, cid });
      // ---- light over everything inside (stage coords): street-lamp sweeps, the glare of headlights, the dash glow at night
      const FX = L(1, false);
      E.sweep = el("rect", { x: -400, y: -100, width: 520, height: 1300, fill: `url(#${cid}sw)`, opacity: 0 }, FX);
      { const lg = el("linearGradient", { id: cid + "sw", x1: 0, y1: 0, x2: 1, y2: 0 }, defs); [[0, 0], [0.45, 0.7], [0.55, 0.7], [1, 0]].forEach(([of, op]) => el("stop", { offset: of, "stop-color": "#ffe7b8", "stop-opacity": op }, lg)); }
      if (o.glare) { const rg = el("radialGradient", { id: cid + "gl" }, defs); [[0, "#fffbea", 0.95], [0.25, "#fff2c8", 0.55], [1, "#fff2c8", 0]].forEach(([of, c, op]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": op }, rg)); E.glare = el("ellipse", { fill: `url(#${cid}gl)`, opacity: 0 }, FX); }
      if (o.night) E.nightWash = el("rect", { x: -200, y: -200, width: 2320, height: 1480, fill: "#081022", opacity: 0.18 }, FX);
      return E;
    }

    // ---- side view: the car cut away on the camera side (a theatre-set section), nose to screen right (face 1), on a tracking shot:
    // the plate slides past behind it. The far door, its windows (the outside shows), headliner, dash, seats; the near lower body, wheels.
    const SIDE_SIL = [[138, -1], [143, 7], [144.5, 30], [141, 44], [116, 44], [68, 44], [-39, 44], [-87, 44], [-110, 44], [-114.5, 30], [-112.5, 1], [-108, -4.5], [-69.5, -6], [-58.5, -45], [-52, -48.5], [40, -48.5], [47.5, -45], [64.5, -5]];
    const SIDE_AX = [92, -63], SIDE_WR = 19, SIDE_GROUND = 56;
    function buildSide(E, o, L, g, K) {
      const { col, trim, seatC, lining, dash, W } = K;
      const FAR = L(-10), MIDSEAT = L(-7.4), NEARSEAT = L(-5), WHEEL = L(wheelGeo(o).lane === "near" ? -4.5 : -7.6);
      E.glassL = L(-9.6); // rain / slaps on the far glass (over the outside, behind the riders)
      // the ground shadow under the car
      el("ellipse", { cx: 14, cy: SIDE_GROUND, rx: 132, ry: 4.2, fill: "#000", opacity: 0.32 }, FAR);
      for (const cx of SIDE_AX) pthC(FAR, `M${cx + 24},44.5 A24,24 0 0,0 ${cx - 24},44.5 Z`, "#141618", 0); // dark wheel wells behind the tyres
      // the cabin's far side: door trim with its windows cut out (the plate slides past behind)
      const box = [[-69.5, -6], [-58.5, -45], [47.5, -45], [64.5, -5], [70, 44], [-70, 44]];
      pthC(FAR, ptsD(box) + " " + ptsD(W.front) + " " + ptsD(W.back) + " " + ptsD(W.quarter), trim, 0.32, { "fill-rule": "evenodd" });
      pthC(FAR, "M-6.5,-44 L-6.5,30 M-60,-6 L-63,30 M52,-6 L56,30", "none", 0.16, { stroke: tone(trim, 0.6) });
      pthC(FAR, "M-6.5,-43 L-6.5,-8", "none", 2.6, { stroke: tone(trim, 1.25) });
      pthC(FAR, "M-2,6 L46,6 L48,9 L-2,9 Z M-12,6 L-52,6 L-54,9 L-12,9 Z", tone(trim, 0.82), 0.18);
      pthC(FAR, "M30,-2 L38,-2 M-24,-2 L-16,-2", "none", 0.5, { stroke: "#9aa1a7" });
      // headliner strip, grab handles, the dome lamp
      pthC(FAR, ptsD([[-58.5, -45], [47.5, -45], [46.6, -43], [-58, -43]]), lining, 0.2);
      pthC(FAR, "M8,-43 Q12,-39.5 16,-43 M-30,-43 Q-26,-39.5 -22,-43", "none", 0.45, { stroke: tone(trim, 0.7) });
      E.dome = pthC(FAR, "M-14,-43.2 L-6,-43.2 L-7,-41.6 L-13,-41.6 Z", "#d9dcd6", 0.12);
      // the A / C pillar trims, the windscreen and rear glass edge-on
      pthC(FAR, ptsD([[46, -45], [55, -8], [62, -8], [47.5, -45]]), tone(trim, 0.85), 0.2);
      pthC(FAR, ptsD([[-54, -42], [-63, -8], [-57, -8], [-48, -42]]), tone(trim, 0.85), 0.2);
      pthC(FAR, "M64.5,-5 L47.5,-45 M-69.5,-6 L-58.5,-45", "none", 0.9, { stroke: "#cfe3ea", opacity: 0.6 });
      pthC(FAR, "M47,-42.5 L43,-40 M36,-41 L44,-41 L44,-37.5 L36,-37.5 Z", "#2a2e33", 0.2); // the rear-view mirror
      // the dashboard (far part) + the radio glow
      pthC(FAR, ptsD([[44, -7], [52, -11], [60, -8], [65, -5], [71, -1], [72, 10], [50, 10], [44, -2]]), dash, 0.3);
      pthC(FAR, "M50,0 L62,-1", "none", 0.2, { stroke: tone(dash, 1.6) });
      E.dashGlow = pthC(FAR, "M58,2 L64,1.6 L64,4 L58,4.4 Z", o.night ? "#6fd3c9" : "#38403f", 0.12);
      // seats: far pair (offset back / up, smaller), the middle of the bench, the near pair
      const seat = (par, x0, y0, k, rear) => {
        const sk = (p) => [x0 + (p[0] - x0) * k, y0 + (p[1] - 34) * k];
        const cush = rear ? [[x0 - 10, 11], [x0 + 22, 9.5], [x0 + 23, 16], [x0 - 10, 18]] : [[x0 - 8, 10.5], [x0 + 18, 8.5], [x0 + 20, 14.5], [x0 - 8, 16.5]];
        const back = rear ? [[x0 - 16, 16], [x0 - 9, 11], [x0 - 13, -27], [x0 - 20, -26]] : [[x0 - 14, 15], [x0 - 7, 10.5], [x0 - 11, -29], [x0 - 18, -28]];
        pthC(par, ptsD(back.map(sk)), seatC, 0.32);
        pthC(par, ptsD(cush.map(sk)), tone(seatC, 1.12), 0.32);
        pthC(par, ptsD([[x0 - 12.5, -10], [x0 - 7.8, -10.4]].map(sk), false), "none", 0.18, { stroke: tone(seatC, 1.5) });
        const hc = sk([x0 - 15.5, rear ? -33 : -36]);
        pthC(par, rndD(hc[0] - 4 * k, hc[1] - 4.5 * k, hc[0] + 4 * k, hc[1] + 4.5 * k, 2.5 * k), seatC, 0.3);
        if (!rear) pthC(par, ptsD([[x0 - 4, 16.5], [x0 + 14, 15], [x0 + 12, 30], [x0 - 2, 30]].map(sk)), "#202326", 0.25);
      };
      const far0 = seatGeo(o, "passenger").lane === "far" ? seatGeo(o, "passenger") : seatGeo(o, "driver"), farR = seatGeo(o, "back").lane === "far" ? seatGeo(o, "back") : seatGeo(o, "back2"), mid = seatGeo(o, "back3");
      seat(FAR, far0.x, far0.y, far0.k, false); seat(FAR, farR.x, farR.y, farR.k, true);
      void mid;
      seat(NEARSEAT, 16, 34, 1, false); seat(NEARSEAT, -40, 34, 1, true);
      // the steering wheel (edge-on): column + rim (turns a little with `steer`)
      const c = wheelGeo(o).c;
      pthC(WHEEL, `M${r2(c[0])},${r2(c[1])} L${r2(c[0] + 16)},${r2(c[1] + 7)}`, "none", 2.2, { stroke: "#1d2023" });
      E.wheelRim = pthC(WHEEL, "", "none", 1.25, { stroke: "#1b1e21" });
      pthC(WHEEL, ellD(c[0] + 1, c[1], 1.6, 3), "#2b2f33", 0.2);
      // ---- the body (front layer): roof skin, bonnet + boot sides, the near lower body under the seats, the near end of the dash, wheels, lamps
      const hl = tone(col, 1.28), dk = tone(col, 0.78);
      const lower = [[64.5, -5], [138, -1], [143, 7], [144.5, 30], [141, 44], [116, 44], [68, 44], [-39, 44], [-87, 44], [-110, 44], [-114.5, 30], [-112.5, 1], [-108, -4.5], [-69.5, -6], [-70, 30], [70, 30]];
      const arch = (cx) => ` M${cx + 24},44.2 A24,24 0 0,0 ${cx - 24},44.2 Z`;
      pthC(g, ptsD(lower) + arch(SIDE_AX[0]) + arch(SIDE_AX[1]), col, 0.36, { "fill-rule": "evenodd" });
      pthC(g, ptsD([[-52, -48.5], [40, -48.5], [47.5, -45], [-58.5, -45]]), col, 0.32); // roof skin
      pthC(g, "M-50,-47.4 L39,-47.4", "none", 0.5, { stroke: hl });
      pthC(g, "M70,1.5 L137,3.5 M-71,1 L-108,0", "none", 0.5, { stroke: hl }); // shoulder shine
      pthC(g, "M-108,33 L141,33", "none", 0.28, { stroke: dk }); // the sill crease
      pthC(g, "M101,8 L104,30 M-80,8 L-84,30", "none", 0.2, { stroke: dk }); // panel seams (wing / quarter)
      pthC(g, ptsD([[48, -2], [66, -4], [70, 0], [70, 30], [52, 30], [47, 10]]), dash, 0.3); // the near end of the dashboard (hides the feet)
      pthC(g, "M140,9 L144,9.5 L144.5,17 L140,17 Z", "#f1f0e2", 0.25); // headlamp
      E.tail = pthC(g, "M-113,4 L-110,4 L-110,13 L-113.5,13 Z", "#9b2a22", 0.25); // tail lamp
      pthC(g, "M141,30 L145,30 L144.5,38 L141,38 Z M-114.5,30 L-110.5,30 L-110.5,38 L-114,38 Z", "#2a2d31", 0.22); // bumpers
      E.wheels = SIDE_AX.map((cx) => {
        const wg = el("g", {}, g);
        pthC(wg, ellD(0, 0, SIDE_WR, SIDE_WR), "#1c1e20", 0.4);
        pthC(wg, ellD(0, 0, 11, 11), "#9aa1a7", 0.3);
        const sp = el("g", {}, wg); for (let k = 0; k < 5; k++) { const a = (k / 5) * 2 * Math.PI; pthC(sp, `M${r2(2.6 * Math.cos(a))},${r2(2.6 * Math.sin(a))} L${r2(10 * Math.cos(a))},${r2(10 * Math.sin(a))}`, "none", 1.4, { stroke: "#6c737a" }); }
        pthC(wg, ellD(0, 0, 2.8, 2.8), "#c9ced2", 0.25);
        return { wg, sp, cx };
      });
      E.beam = el("path", { d: "M144,12 L250,4 L250,26 Z", fill: "#fff4cf", opacity: 0 }, g);
      E.W = W;
    }

    // ---- front view: from the bonnet, looking back in through the windscreen
    function buildFront(E, o, L, g, K) {
      const { col, trim, seatC, lining, dash } = K, sideD = o.rhd ? -1 : 1;
      const BACK = L(-12), FSEAT = L(-8), WHEEL = L(-5), DASH = L(-4);
      E.glassL = L(-2);
      { const cp = el("clipPath", { id: K.cid + "fw" }, K.defs); el("path", { d: ptsD(FRONT.win) }, cp); for (const ly of [BACK, FSEAT, WHEEL, DASH]) ly.setAttribute("clip-path", `url(#${K.cid}fw)`); } // the inside shows only through the glass
      // the inside seen through the glass: headliner, C-pillars, the rear window (outside shows), the parcel shelf, the rear bench
      pthC(BACK, ptsD([[-60, -40], [60, -40], [62, 16], [-62, 16]]) + " " + ptsD(FRONT.rear), tone(trim, 1.05), 0.25, { "fill-rule": "evenodd" });
      pthC(BACK, ptsD([[-60, -40], [60, -40], [44, -25], [-44, -25]]), lining, 0.25);
      pthC(BACK, "M-34,-8 L34,-8 L36,-5.5 L-36,-5.5 Z", "#202326", 0.22);
      pthC(BACK, "M-30,-25 L30,-25 L34,-8 L-34,-8 Z", "none", 0.9, { stroke: "#cfe3ea", opacity: 0.35 });
      pthC(BACK, ptsD([[-42, -5.5], [42, -5.5], [44, 16], [-44, 16]]), seatC, 0.3);
      for (const hx of [-21, 0, 21]) pthC(BACK, rndD(hx - 5, -11.5, hx + 5, -4.5, 2.2), tone(seatC, 1.1), 0.25);
      pthC(BACK, "M-14,-5 L-14,16 M14,-5 L14,16", "none", 0.2, { stroke: tone(seatC, 0.7) });
      // the front seat backs (behind the front riders) and their headrests
      for (const sx of [-1, 1]) {
        const x = 17 * sx;
        pthC(FSEAT, rndD(x - 13, -21, x + 13, 18, 5), seatC, 0.32);
        pthC(FSEAT, `M${x - 8},-17 L${x - 8},14 M${x + 8},-17 L${x + 8},14`, "none", 0.2, { stroke: tone(seatC, 1.4) });
        pthC(FSEAT, `M${x - 3},-24 L${x - 3},-21 M${x + 3},-24 L${x + 3},-21`, "none", 0.6, { stroke: "#8f969c" });
        pthC(FSEAT, rndD(x - 6.5, -33, x + 6.5, -23.5, 3), tone(seatC, 1.05), 0.3);
      }
      // the steering wheel (its back): column, rim, spokes (turn with `steer`)
      const c = wheelGeo(o).c;
      pthC(WHEEL, `M${c[0]},${c[1]} L${c[0]},${c[1] + 12}`, "none", 3, { stroke: "#1b1e21" });
      E.wheelRim = pthC(WHEEL, ellD(c[0], c[1], 10.5, 9), "none", 1.6, { stroke: "#1b1e21" });
      E.wheelSp = pthC(WHEEL, "", "none", 1.1, { stroke: "#25292d" });
      E.wheelC = c;
      // the dashboard across the bottom of the glass, the instrument hood on the driver's side, the mirror on the glass
      pthC(DASH, `M-60,4.5 Q0,1.5 60,4.5 L62,20 L-62,20 Z`, dash, 0.32);
      pthC(DASH, `M${17 * sideD - 10},4 Q${17 * sideD},-0.5 ${17 * sideD + 10},4`, dash, 0.3);
      pthC(DASH, "M-8,7 L8,7 M-40,8 L-30,8 M30,8 L40,8", "none", 0.35, { stroke: tone(dash, 1.7) });
      E.dashGlow = el("ellipse", { cx: 17 * sideD, cy: 0, rx: 14, ry: 7, fill: "#6fd3c9", opacity: o.night ? 0.16 : 0 }, DASH);
      pthC(DASH, "M0,-35 L0,-31 M-7,-31.5 L7,-31.5 L6.5,-27.5 L-6.5,-27.5 Z", "#2a2e33", 0.25);
      // the body (front layer): roof, A-pillars, the bonnet with its crease and shine, mirrors, the parked wipers
      const sil = [[-40, -41.5], [0, -43], [40, -41.5], [44.5, -38], [63, 9.5], [71, 14], [73, 90], [-73, 90], [-71, 14], [-63, 9.5], [-44.5, -38]];
      pthC(g, ptsD(sil) + " " + ptsD(FRONT.win), col, 0.34, { "fill-rule": "evenodd" });
      pthC(g, ptsD([[-54, 6], [54, 6], [63, 9.5], [71, 14], [73, 90], [-73, 90], [-71, 14], [-63, 9.5]]), tone(col, 1.08), 0.32);
      pthC(g, "M-20,10 Q-24,40 -30,90 M20,10 Q24,40 30,90", "none", 0.35, { stroke: tone(col, 0.82) });
      pthC(g, "M-50,12 Q0,9 50,12", "none", 0.9, { stroke: tone(col, 1.3), opacity: 0.8 });
      pthC(g, "M-40,-39 Q0,-41 40,-39", "none", 0.6, { stroke: tone(col, 1.35), opacity: 0.8 });
      for (const sx of [-1, 1]) { pthC(g, `M${66 * sx},6 L${74 * sx},5 L${76 * sx},10 L${68 * sx},12 Z`, tone(col, 0.85), 0.25); pthC(g, `M${73 * sx},1 L${86 * sx},0 Q${89 * sx},4 ${86 * sx},9 L${74 * sx},10 Z`, col, 0.3); pthC(g, `M${76 * sx},2.5 L${85 * sx},2 L${86 * sx},7.5 L${76.5 * sx},8 Z`, "#9fb6c0", 0.2); }
      // headlights + grille (seen when the camera pulls back)
      for (const sx of [-1, 1]) pthC(g, `M${44 * sx},64 L${66 * sx},62 L${68 * sx},72 L${46 * sx},73 Z`, "#e8eef0", 0.3);
      pthC(g, "M-38,66 L38,66 L38,76 L-38,76 Z", "#22262a", 0.3);
      E.wipers = [-1, 1].map(() => pthC(E.glassL, "", "none", 0.9, { stroke: "#16191b" }));
      { const cp = el("clipPath", { id: K.cid + "gw" }, K.defs); el("path", { d: ptsD(FRONT.win) }, cp); E.glassL.setAttribute("clip-path", `url(#${K.cid}gw)`); } // rain, cracks, wipers stay on the glass
    }

    // ---- rear view: from behind the back seat looking forward through the windscreen
    function buildRear(E, o, L, g, K) {
      const { col, trim, seatC, lining, dash } = K, sideD = o.rhd ? 1 : -1;
      E.glassL = L(-15);
      const SHELL = L(-12), FSEAT = L(-6);
      void col;
      pthC(SHELL, ptsD([[-150, -90], [150, -90], [150, 90], [-150, 90]]) + " " + ptsD(REAR.win) + " " + ptsD(REAR.left) + " " + ptsD(REAR.right), trim, 0.3, { "fill-rule": "evenodd" });
      pthC(SHELL, ptsD([[-150, -90], [150, -90], [150, -48], [56, -40], [-56, -40], [-150, -48]]), lining, 0.3);
      pthC(SHELL, "M-56,-40 L-64,-4 M56,-40 L64,-4", "none", 1.6, { stroke: tone(trim, 0.8) });
      pthC(SHELL, ptsD([[-60, -41], [-72, -38], [-70, -2], [-64, -4]]) + " " + ptsD([[60, -41], [72, -38], [70, -2], [64, -4]]), tone(trim, 0.85), 0.25);
      E.dome = pthC(SHELL, "M-6,-47 L6,-47 L5,-44 L-5,-44 Z", "#d9dcd6", 0.2);
      // the dashboard, the instrument glow, the wheel (mostly behind the driver), the centre console + gear lever between the seats
      pthC(SHELL, "M-66,-4 Q0,-7 66,-4 L70,16 L-70,16 Z", dash, 0.32);
      pthC(SHELL, `M${30 * sideD - 11},-4.5 Q${30 * sideD},-9 ${30 * sideD + 11},-4.5`, dash, 0.3);
      E.dashGlow = el("ellipse", { cx: 30 * sideD, cy: -5, rx: 12, ry: 4, fill: "#6fd3c9", opacity: o.night ? 0.3 : 0 }, SHELL);
      pthC(SHELL, "M-8,0 L8,0 L8,6 L-8,6 Z", "#1c1f22", 0.25);
      const c = wheelGeo(o).c;
      E.wheelRim = pthC(SHELL, ellD(c[0], c[1], 10, 8), "none", 1.6, { stroke: "#1b1e21" }); E.wheelSp = pthC(SHELL, "", "none", 1, { stroke: "#25292d" }); E.wheelC = c;
      pthC(SHELL, "M0,-40 L0,-36 M-8,-36 L8,-36 L7.5,-31.5 L-7.5,-31.5 Z", "#2a2e33", 0.25);
      pthC(SHELL, "M-6.5,-35 L6.5,-35 L6,-32.5 L-6,-32.5 Z", "#8fa3ad", 0);
      // the front seat backs (between the camera and the front riders), headrests on posts, the console
      pthC(FSEAT, "M-11,14 L11,14 L13,70 L-13,70 Z", "#1e2124", 0.3);
      pthC(FSEAT, "M-2,14 L-1.5,6 M1.5,6 L2,14", "none", 0.9, { stroke: "#121416" });
      pthC(FSEAT, ellD(0, 5.5, 3, 2.2), "#2b2f33", 0.25);
      for (const sx of [-1, 1]) {
        const x = 30 * sx;
        pthC(FSEAT, `M${x - 3},-10 L${x - 3},-5 M${x + 3},-10 L${x + 3},-5`, "none", 0.8, { stroke: "#8f969c" });
        pthC(FSEAT, rndD(x - 6.5, -18.5, x + 6.5, -9.5, 3), seatC, 0.32);
        pthC(FSEAT, `M${x - 18},1 Q${x - 18},-6 ${x - 10},-6 L${x + 10},-6 Q${x + 18},-6 ${x + 18},1 L${x + 19},80 L${x - 19},80 Z`, seatC, 0.34);
        pthC(FSEAT, `M${x - 9},-2 L${x - 9},70 M${x + 9},-2 L${x + 9},70`, "none", 0.25, { stroke: tone(seatC, 1.45) });
      }
      // near frame (front layer): the near roof edge and the rear door pillars at the frame edges
      pthC(g, ptsD([[-150, -90], [150, -90], [150, -56], [-150, -56]]), tone(lining, 0.86), 0.3);
      pthC(g, ptsD([[-150, -60], [-98, -54], [-100, 90], [-150, 90]]) + " " + ptsD([[150, -60], [98, -54], [100, 90], [150, 90]]), tone(trim, 0.9), 0.32);
      E.wipers = [-1, 1].map(() => pthC(E.glassL, "", "none", 1, { stroke: "#16191b" }));
      { const cp = el("clipPath", { id: K.cid + "gw" }, K.defs); el("path", { d: [REAR.win, REAR.left, REAR.right].map((P) => ptsD(P)).join(" ") }, cp); E.glassL.setAttribute("clip-path", `url(#${K.cid}gw)`); }
    }

    // ------------------------------------------------------------------ draw
    function drawCabin(E, o, t, on, S) {
      const view = E.view, f = view === "side" ? o.face || 1 : 1, s = cabS(o);
      const [X, Y] = cabXY(o, s), b = bounceAt(o, t), sh = shakeAt(o, t), v = vAt(o, t), dist = distAt(o, t);
      const T = `translate(${r2(X + sh[0] * s)},${r2(Y + sh[1] * s + b * s * 0.5)}) scale(${r3(f * s)},${r3(s)})`;
      for (const lg of E.local) lg.setAttribute("transform", T);
      for (const ly of E.layers) ly.g.setAttribute("opacity", on ? 1 : 0); // the outside never shakes with the car
      E.g0.setAttribute("opacity", on ? 1 : 0);
      // motion blur on the outside: stronger in a side window
      if (E.blur) E.blur.setAttribute("stdDeviation", o.flow === false ? "0 0" : view === "side" ? `${r2(Math.min(9, v * 7))} 0` : `${r2(Math.min(1.6, v * 1.2))} ${r2(Math.min(1.6, v * 1.2))}`);
      const steer = kvC(o.steer, t, 0);
      if (view === "side") {
        // the plate slides past (world toward the tail): mirrored tiles so the seams match
        const k = o.flow === false ? 0 : o.scroll ?? 520, Wd = 1935;
        for (const St of E.strips) {
          const d = dist * k * St.k * f, base = Math.floor(d / Wd), fr = d - base * Wd;
          St.tiles.forEach((im, i) => { const gi = base + i - 1, x0 = (i - 1) * Wd - fr - 7.5, flip = ((gi % 2) + 2) % 2 === 1; im.setAttribute("transform", flip ? `translate(${r2(x0 + Wd)},0) scale(-1,1)` : `translate(${r2(x0)},0)`); });
        }
        // the wheels roll with the ground
        const rot = ((dist * k) / ((E.wheelR ?? SIDE_WR) * s)) / D2R;
        E.wheels.forEach((W2) => { W2.wg.setAttribute("transform", `translate(${W2.cx},${W2.cy ?? SIDE_GROUND - SIDE_WR})`); W2.sp.setAttribute("transform", `rotate(${r1(rot % 360)})`); });
        const lit = o.lights != null ? o.lights === true || inRanges(o.lights, t) : !!o.night;
        E.beam.setAttribute("opacity", lit ? 0.35 : 0); E.tail.setAttribute("fill", lit || lurchAt(o, t) > 0.25 ? "#ff4a3a" : "#9b2a22");
        // near posts (only when asked: `posts`) flick past in front of the car
        const gap = 1500, dn = dist * k * 3.6;
        E.posts.forEach((P, i) => {
          if (!E.pk || o.flow === false || i > 2) { P.g.setAttribute("opacity", 0); return; }
          const xw = ((i * gap - dn * f) % (gap * 3) + gap * 3) % (gap * 3) - gap * 0.6, w = 34, top = -300, bot = 1400;
          P.g.setAttribute("opacity", 1);
          if (P.pole) P.pole.setAttribute("d", `M${r1(xw - w / 2)},${top} L${r1(xw + w / 2)},${top} L${r1(xw + w / 2 + 4)},${bot} L${r1(xw - w / 2 - 4)},${bot} Z`);
          if (P.trunk) { P.trunk.setAttribute("d", `M${r1(xw - 26)},300 L${r1(xw + 26)},300 L${r1(xw + 34)},${bot} L${r1(xw - 34)},${bot} Z`); P.crown.setAttribute("d", ellD(xw, 120, 260, 230)); }
          if (P.head) { P.head.setAttribute("d", `M${r1(xw)},${top} L${r1(xw)},-40`); P.halo.setAttribute("opacity", 0); }
        });
        // night: street lamps overhead pass → a warm band sweeps through the car, nose to tail
        if (o.night && o.lamps !== false) { const per = 1100, xw = ((-(dist * k * 1.6) * f) % per + per) % per, cx = X + f * (xw - per / 2) * 2.2; E.sweep.setAttribute("x", r1(cx - 260)); E.sweep.setAttribute("opacity", r3(0.3 * clamp(1 - Math.abs(cx - X) / 1100, 0, 1) * Math.min(1, v * 2))); }
        else E.sweep.setAttribute("opacity", 0);
      } else {
        // the flow: two copies of the plate zooming (front: away, rear: toward) about the vp, cross-faded so the loop never jumps
        const vp = o.vp || [960, 500], pan = (view === "front" ? 1 : -1) * steer * 160, k = o.flow === false ? 0 : 1;
        const ph = ((dist * 0.42 * k) % 1 + 1) % 1, A = 0.28;
        E.flow.forEach((im, i) => {
          const p = (ph + i * 0.5) % 1, sc = view === "front" ? 1 + A * (1 - p) : 1 + A * p;
          im.setAttribute("transform", `translate(${r2(vp[0] + pan)},${r2(vp[1])}) scale(${r3(sc)}) translate(${r2(-vp[0])},${r2(-vp[1])})`);
          im.setAttribute("opacity", i === 0 ? 1 : r3(Math.abs(1 - 2 * ph)));
        });
        postsPersp(E, o, t, dist, vp, pan, view, v);
      }
      // the wheel turns with `steer`
      if (E.wheelRim && view === "side") {
        const WG = wheelGeo(o), c = WG.c, a = (WG.tilt ?? -16) * D2R, ry = (WG.ry ?? 11) * WG.k, rx = (WG.rx ?? 2.4) * WG.k, ca = Math.cos(a), sa = Math.sin(a);
        const P = []; for (let i = 0; i <= 24; i++) { const q = (i / 24) * 2 * Math.PI, ex = rx * Math.cos(q), ey = ry * Math.sin(q); P.push([c[0] + ex * ca - ey * sa, c[1] + ex * sa + ey * ca]); }
        E.wheelRim.setAttribute("d", ptsD(P));
      }
      if (E.wheelSp) {
        const c = E.wheelC, a = steer * 120 * D2R * (view === "rear" ? 1 : -1), rx = E.wheelRx ?? (view === "front" ? 10.5 : 10), ry = E.wheelRy ?? (view === "front" ? 9 : 8);
        let d = ""; for (const q of [0, Math.PI * 0.85, Math.PI * 1.15]) { const qq = q + a + Math.PI / 2; d += `M${r2(c[0])},${r2(c[1])} L${r2(c[0] + rx * Math.cos(qq))},${r2(c[1] + ry * Math.sin(qq))} `; }
        E.wheelSp.setAttribute("d", d);
      }
      // wipers (front / rear views)
      if (E.wipers) {
        const wOn = o.wipers === true || (o.rain && o.wipers == null) || inRanges(Array.isArray(o.wipers) ? o.wipers : null, t);
        const ph = wOn ? (1 - Math.cos(((t * 0.95) % 1) * 2 * Math.PI)) / 2 : 0, base = E.wipe ? E.wipe.base : view === "front" ? 6 : -4.5, sgn = view === "front" ? -1 : -1;
        E.wipers.forEach((wp, i) => { const px = E.wipe ? E.wipe.px[i] : view === "front" ? (i ? 14 : -30) : (i ? -14 : 30) * -1, len = E.wipe ? E.wipe.len : view === "front" ? 34 : 38, a = (i ? 4 : 2) * D2R + ph * 1.75; const dir = view === "front" ? 1 : -1; wp.setAttribute("d", `M${px},${base} L${r2(px + dir * len * Math.cos(a))},${r2(base + sgn * len * Math.sin(a))}`); });
      }
      // dome light at night, the dash glow pulse
      if (E.dashGlow && o.night && E.dashGlow.tagName === "ellipse") E.dashGlow.setAttribute("opacity", r3((view === "rear" ? 0.3 : 0.16) + 0.02 * Math.sin(t * 3)));
      // glare: a pair of headlights flaring from outside (front view: from behind the car through the rear window; rear: ahead)
      if (E.glare) {
        const r = (o.glare || []).find(([a, b2]) => t >= a && t < b2);
        if (r) { const u = (t - r[0]) / Math.max(0.1, r[1] - r[0]), k2 = Math.sin(Math.PI * u), vp = o.vp || [960, 500]; E.glare.setAttribute("cx", r1(vp[0] + (view === "side" ? (u - 0.5) * -1600 * f : 0))); E.glare.setAttribute("cy", r1(vp[1] + 20)); E.glare.setAttribute("rx", r1(220 + 900 * k2)); E.glare.setAttribute("ry", r1(160 + 600 * k2)); E.glare.setAttribute("opacity", r3(0.85 * k2)); }
        else E.glare.setAttribute("opacity", 0);
      }
      if (E.body) E.body.draw(E, o, t, on, S, T);
      glassFx(E, o, t, s, f, T);
    }
    // roadside posts (and lane dashes) in perspective from the vp: receding (front view) or coming at the camera (rear view)
    function postsPersp(E, o, t, dist, vp, pan, view, v) {
      const span = 6, gap = 1, Zn = 0.55, dw = dist * 2.2 * (o.flow === false ? 0 : 1), recede = view === "front";
      const yB = 1080 - vp[1];
      let sweepK = 0;
      E.posts.forEach((P, i) => {
        if (!E.pk) return;
        const side = i % 2 ? 1 : -1, slot = Math.floor(i / 2);
        let z = ((slot * 2 + (side > 0 ? 1 : 0)) * gap * 0.5 + (recede ? dw : -dw)) % (span * gap);
        z = (z + span * gap) % (span * gap) + Zn;
        const u = Zn / z, x = vp[0] + pan + side * 1500 * u, yG = vp[1] + yB * 1.1 * u, h = 1600 * u, w = Math.max(2, 46 * u);
        const fade = clamp((1 - u) * 6, 0, 1) * clamp((u - 0.04) * 12, 0, 1);
        P.g.setAttribute("opacity", r3(fade));
        if (P.pole) P.pole.setAttribute("d", `M${r1(x - w / 2)},${r1(yG)} L${r1(x - w / 3)},${r1(yG - h)} L${r1(x + w / 3)},${r1(yG - h)} L${r1(x + w / 2)},${r1(yG)} Z`);
        if (P.head) { const hx = x - side * 160 * u; P.head.setAttribute("d", `M${r1(x)},${r1(yG - h)} L${r1(hx)},${r1(yG - h - 18 * u)} L${r1(hx - side * 40 * u)},${r1(yG - h - 4 * u)}`); P.halo.setAttribute("cx", r1(hx - side * 20 * u)); P.halo.setAttribute("cy", r1(yG - h + 6 * u)); P.halo.setAttribute("r", r1(70 * u + 6)); P.halo.setAttribute("opacity", o.night ? r3(0.55 * fade) : 0); }
        if (P.trunk) { P.trunk.setAttribute("d", `M${r1(x - w)},${r1(yG)} L${r1(x - w * 0.6)},${r1(yG - h * 0.6)} L${r1(x + w * 0.6)},${r1(yG - h * 0.6)} L${r1(x + w)},${r1(yG)} Z`); P.crown.setAttribute("d", ellD(x, yG - h * 0.75, 300 * u, 260 * u)); }
        if (o.night && E.pk === "lamp") sweepK = Math.max(sweepK, fade * clamp((u - 0.55) * 2.5, 0, 1));
      });
      if (E.dashG) {
        const lane = (o.road && o.road.lane) ?? 0; let d = "";
        for (let j = 0; j < 9; j++) {
          let z = ((j * 0.7 + (recede ? dw : -dw)) % 6.3 + 6.3) % 6.3 + Zn, z2 = z + 0.32; const u1 = Zn / z, u2 = Zn / z2;
          const xa = vp[0] + pan + lane * u1, xb = vp[0] + pan + lane * u2, ya = vp[1] + yB * 1.1 * u1, yb = vp[1] + yB * 1.1 * u2, wa = 26 * u1, wb = 26 * u2;
          d += `M${r1(xa - wa)},${r1(ya)} L${r1(xb - wb)},${r1(yb)} L${r1(xb + wb)},${r1(yb)} L${r1(xa + wa)},${r1(ya)} Z `;
        }
        E.dashG.setAttribute("d", d);
      }
      // a lamp overhead passing = the light slides along the cabin (front: up the screen, rear: down)
      if (o.night && o.lamps !== false && E.pk === "lamp") { E.sweep.setAttribute("x", -200); E.sweep.setAttribute("width", 2320); E.sweep.setAttribute("opacity", r3(0.22 * sweepK)); }
      else E.sweep.setAttribute("opacity", 0);
      void v; void t;
    }
    // rain on the glass, cracks, dead hands slapping a window
    function glassFx(E, o, t, s, f, T) {
      const G = E.glassL; if (!G) return;
      if (!E.fxMade) {
        E.fxMade = true;
        G.setAttribute("transform", T);
        if (o.rain) { E.rain = pthC(G, "", "none", 0.22, { stroke: "#dfeef4", opacity: 0.7 }); E.drops = pthC(G, "", "#e8f3f7", 0, { opacity: 0.55 }); }
        E.cracks = [].concat(o.crack == null ? [] : typeof o.crack === "number" ? [{ at: o.crack }] : o.crack).map((c) => ({ c, p: pthC(G, "", "none", 0.22, { stroke: "#f4fbfd", opacity: 0 }) }));
        E.slaps = (o.slap || []).map((q) => ({ q, g: el("g", { opacity: 0 }, G) }));
        for (const Sl of E.slaps) { // a grey-green forearm + open hand pressed on the glass from outside (clipped to that window)
          Sl.cp = el("clipPath", { id: `${E.cid}sl${E.slaps.indexOf(Sl)}` }, E.defs); Sl.cpP = el("path", {}, Sl.cp); Sl.g.setAttribute("clip-path", `url(#${E.cid}sl${E.slaps.indexOf(Sl)})`);
          Sl.smear = pthC(Sl.g, "", "#c8cfc2", 0, { opacity: 0.4 }); Sl.arm = pthC(Sl.g, "", "#8d9d7f", 0.32); Sl.fInk = pthC(Sl.g, "", "none", 2.1, { stroke: INK }); Sl.fCol = pthC(Sl.g, "", "none", 1.3, { stroke: "#9cad8c" }); Sl.palm = pthC(Sl.g, "", "#9cad8c", 0.32);
        }
      }
      if (!E.local.includes(G)) G.setAttribute("transform", T);
      const view = E.view, FW = E.FW || FRONT, RW = E.RW || REAR, area = view === "side" ? E.W.front : view === "front" ? FW.win : RW.win;
      const bb = area.reduce((a, p) => [Math.min(a[0], p[0]), Math.min(a[1], p[1]), Math.max(a[2], p[0]), Math.max(a[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
      if (E.rain) {
        const v = vAt(o, t), rr = rng(hash("rain37" + (o.id || ""))); let d = "", dd = "";
        const wins = view === "side" ? [E.W.front, E.W.back] : [area];
        for (const Wp of wins) {
          const B = Wp.reduce((a, p) => [Math.min(a[0], p[0]), Math.min(a[1], p[1]), Math.max(a[2], p[0]), Math.max(a[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
          for (let i = 0; i < 26; i++) {
            const x0 = B[0] + rr() * (B[2] - B[0]), y0 = B[1] + rr() * (B[3] - B[1]), sp = 0.6 + rr();
            if (view === "side") { const len = 3 + v * 9, ph = (t * (14 + 30 * v) * sp + rr() * 40) % (B[2] - B[0]); const x = B[2] - ph; if (insidePoly(Wp, [x, y0])) d += `M${r2(x)},${r2(y0)} l${r2(len)},${r2(len * 0.12)} `; }
            else { const ph = (t * 10 * sp + rr() * 40) % (B[3] - B[1]), y = B[1] + ph; if (insidePoly(Wp, [x0, y])) d += `M${r2(x0)},${r2(y)} l0,${r2(1.4 + 2 * sp)} `; }
            const qx = B[0] + rr() * (B[2] - B[0]), qy = B[1] + rr() * (B[3] - B[1]); if (insidePoly(Wp, [qx, qy])) dd += ellD(qx, qy, 0.35, 0.35) + " ";
          }
        }
        E.rain.setAttribute("d", d); E.drops.setAttribute("d", dd);
      }
      for (const C of E.cracks) {
        const at = C.c.at ?? 0; if (t < at) { C.p.setAttribute("opacity", 0); continue; }
        const cx = lerp(bb[0], bb[2], C.c.u ?? 0.62), cy = lerp(bb[1], bb[3], C.c.v ?? 0.4), u = clamp((t - at) / 0.18, 0, 1), rr = rng(hash("ck37" + at)); let d = "";
        for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * Math.PI + rr() * 0.5, L1 = (8 + rr() * 12) * u, mx = cx + Math.cos(a) * L1 * 0.5 + (rr() - 0.5) * 1.5, my = cy + Math.sin(a) * L1 * 0.5 + (rr() - 0.5) * 1.5; d += `M${r2(cx)},${r2(cy)} L${r2(mx)},${r2(my)} L${r2(cx + Math.cos(a) * L1)},${r2(cy + Math.sin(a) * L1)} `; }
        for (const rad of [2.2, 4.6]) { let first = true; for (let i = 0; i <= 9; i++) { const a = (i / 9) * 2 * Math.PI, rq = rad * u * (0.8 + 0.4 * rr()); d += `${first ? "M" : "L"}${r2(cx + Math.cos(a) * rq)},${r2(cy + Math.sin(a) * rq)} `; first = false; } }
        C.p.setAttribute("d", d); C.p.setAttribute("opacity", 0.9);
      }
      for (const Sl of E.slaps) {
        const q = Sl.q, dur = q.dur ?? 1.6, u = (t - q.t) / dur;
        if (u < 0 || u > 1) { Sl.g.setAttribute("opacity", 0); continue; }
        const Wp = view === "side" ? E.W[q.win === "back" ? "back" : "front"] : view === "front" ? FW.win : q.win === "left" ? RW.left : q.win === "right" ? RW.right : RW.win;
        const B0 = Wp.reduce((a, p) => [Math.min(a[0], p[0]), Math.min(a[1], p[1]), Math.max(a[2], p[0]), Math.max(a[3], p[1])], [1e9, 1e9, -1e9, -1e9]), hw = 960 / s - 6, hh = 540 / s;
        const B = [Math.max(B0[0], -hw), Math.max(B0[1], -hh), Math.min(B0[2], hw), Math.min(B0[3], hh)]; // only the part of the glass inside the frame
        const px = lerp(B[0] + 4, B[2] - 4, q.u ?? 0.5), rise = smooth(clamp(u / 0.12, 0, 1)), drag = smooth(clamp((u - 0.55) / 0.45, 0, 1));
        const py = lerp(B[3] + 10, B[1] + (B[3] - B[1]) * 0.42, rise) + drag * (B[3] - B[1]) * 0.7, k = view === "side" ? 1.1 : 0.95;
        Sl.cpP.setAttribute("d", ptsD(Wp));
        const sp = 0.25 + 0.75 * smooth(clamp((u - 0.1) / 0.08, 0, 1)), fx = (dx, dy) => `${r2(px + dx * k)},${r2(py + dy * k)}`; // the fingers spread as it slaps
        const armBot = Math.max(26, (B[3] - py) / k + 8); // extend forearm below lower bezel so clip-path cuts it cleanly
        Sl.arm.setAttribute("d", `M${fx(-2.4, 2)} L${fx(-3.4, armBot)} L${fx(3.4, armBot)} L${fx(2.6, 2)} Z`);
        Sl.palm.setAttribute("d", `M${fx(-3.4, 3)} Q${fx(-4, -3)} ${fx(-2.6, -4.6)} L${fx(2.6, -4.6)} Q${fx(4, -3)} ${fx(3.4, 3)} Z`);
        let fd = ""; [[-2.6, -1], [-0.9, -0.35], [0.9, 0.35], [2.6, 1]].forEach(([x0, a0]) => { const an = a0 * sp * 0.32, L1 = x0 === -2.6 || x0 === 2.6 ? 4.4 : 5.4; fd += `M${fx(x0, -4)} L${fx(x0 + Math.sin(an) * L1, -4 - Math.cos(an) * L1)} `; }); fd += `M${fx(3.3, 0.5)} L${fx(3.3 + 3.6 * sp, -1.6 - sp)} `;
        Sl.fInk.setAttribute("d", fd); Sl.fCol.setAttribute("d", fd);
        const sy = drag * (B[3] - B[1]) * 0.7;
        Sl.smear.setAttribute("d", drag > 0 ? `M${fx(-3.6, -9 - sy / k)} L${fx(3.6, -9 - sy / k)} L${fx(3.4, 0)} L${fx(-3.4, 0)} Z` : "");
        Sl.g.setAttribute("opacity", r3(1 - smooth(clamp((u - 0.85) / 0.15, 0, 1))));
      }
      void f;
    }
    function insidePoly(P, q) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1] + 1e-9) + a[0]) c = !c; } return c; }

    // ------------------------------------------------------------------ riders: the seat (place, size, depth, default pose, sway)
    function seatPose(o, sk, t) {
      if (TB(o)) return TB(o).seatPose(o, sk, t);
      const view = o.view || "side", G = seatGeo(o, sk), steer = kvC(o.steer, t, 0);
      if (sk !== "driver" || o.hands === false) return SIT_LEGS[view];
      const W = wheelGeo(o), c = W.c, k = G.k;
      if (view === "side") { // hands on the rim (edge-on): they ride up / down a little as it turns
        const a = -16 * D2R, h = (q) => { const ex = 2.4 * Math.cos(q), ey = 11 * Math.sin(q); return [c[0] + ex * Math.cos(a) - ey * Math.sin(a), c[1] + ex * Math.sin(a) + ey * Math.cos(a)]; };
        const q0 = -Math.PI / 2 - 0.5 + steer * 1.4, q1 = -Math.PI / 2 + 0.35 + steer * 1.4, H0 = h(q0), H1 = h(q1);
        const rel = (p) => [(p[0] - G.x) / k, (p[1] - G.y) / k];
        return { lean: -10, bob: 24, legs: [{ ik: [32, -12], bend: "up" }, { ik: [30, -13], bend: "up" }], arms: [{ ik: rel(H0), elbow: "down" }, { ik: rel(H1), elbow: "down" }] };
      }
      const rx = view === "front" ? 10.5 : 10, ry = view === "front" ? 9 : 8, a = steer * 120 * D2R * (view === "rear" ? 1 : -1);
      const rim = (q) => [c[0] + rx * Math.cos(q + a), c[1] + ry * Math.sin(q + a)];
      const rel = (p) => [(p[0] - G.x) / k, (p[1] - G.y) / k];
      const H0 = rim(Math.PI + 0.45), H1 = rim(-0.45); // ten to two
      if (view === "front") return { view: "front", bob: 34, ht: 2, legs: [{ ik: [-8, -24], bend: "up" }, { ik: [8, -24], bend: "up" }], arms: [{ ik: rel(H0) }, { ik: rel(H1) }] };
      return { view: "back", bob: 34, ht: 2, legs: [{ ik: [-8, -24], bend: "up" }, { ik: [8, -24], bend: "up" }], arms: [{ ik: rel(H0) }, { ik: rel(H1) }] };
    }
    function seatAt(o, sk, t, S) {
      sk = (TB(o) ? TB(o).seats : SEATS).includes(sk) ? sk : "driver";
      const view = o.view || "side", G = seatGeo(o, sk), f = view === "side" ? o.face || 1 : 1, s0 = cabS(o);
      const [X, Y] = cabXY(o, s0), Z0 = o.z ?? CABZ, sh = shakeAt(o, t);
      const lag = 0.05, Lr = lurchAt(o, t - lag), R = rollAt(o, t - lag), Bv = bounceAt(o, t - lag * 0.8);
      let lx = G.x, ly = G.y + Bv * 0.5 + Bv * 0.35, k = G.k, rot = 0;
      if (view === "side") { lx += Lr * 2.2; rot = f * clamp(Lr, -0.6, 2.2) * 9; }
      else if (view === "front") { ly += Lr * 1.6; k *= 1 + Lr * 0.025; rot = R * 7 * (G.row ? 0.8 : 1); lx += R * 1.6; }
      else { ly -= Lr * 1.2; k *= 1 - Lr * 0.02; rot = -R * 7 * (G.row ? 0.6 : 1); lx -= R * 1.6 * (G.row ? 0.5 : 1); }
      const z = view === "side" ? Z0 + (G.lane === "near" ? -4 : G.lane === "mid" ? -4.7 : -4.8) : view === "front" ? Z0 + (G.row ? -10 : -6) : Z0 + (G.row ? -3 : -9); // side: far / middle riders over the near seats (a cheat: their faces show behind the near riders)
      return { x: X + (sh[0] + f * lx) * s0, y: Y + (sh[1] + ly + bounceAt(o, t) * 0.5 - Bv * 0.5) * s0, s: s0 * k, face: view === "rear" ? 1 : f, z, rot, pose: seatPose(o, sk, t) };
    }
    // a rider with its own pose steps keeps its seat: a named arm pose is mixed onto the seated legs (and the blend starts from the seat)
    function seatCur(o, A, cur, t, S, p) {
      const view = o.view || "side", legs = (TB(o) ? TB(o).legs : SIT_LEGS)[view];
      const mix = (q) => {
        if (!q || q === "stand" || q === "z_stand") return p.pose;
        if (typeof q === "string") { if (/^car_|^drive|^truck_/.test(q) || q === legs) return q; return view === "side" ? { legs, arms: q } : { legs, arms: q, view: view === "front" ? "front" : "back" }; }
        if (typeof q === "object" && !q.legs && (q.base || q.arms)) return wheelArms({ ...q, legs });
        return q;
      };
      const wheelArms = (q) => { // 2026-11-24: per-arm `arms: [{ ik }, …]` on the seated legs (the pose mixer only takes a NAMED arms pose);
        // "wheel" in it = that hand keeps the seat's grip (driver: on the rim), the other does the pose
        if (!Array.isArray(q.arms)) return q;
        const sp = typeof p.pose === "string" ? (POSE[p.pose] ? POSE[p.pose]() : {}) : p.pose || {};
        const lp = typeof q.legs === "string" && POSE[q.legs] ? POSE[q.legs]() : {};
        const out = { ...lp, ...q, legs: lp.legs || q.legs, arms: q.arms.map((a, i) => (a === "wheel" ? (sp.arms && sp.arms[i]) || { a: 30, e: 36 } : a)), view: q.view || lp.view || sp.view };
        if (typeof q.bob !== "number" && lp.bob != null) out.bob = lp.bob;
        return out;
      };
      const posed = !!A.do && A.do.some((s2) => s2.pose && s2.t <= t);
      if (posed) { cur.pose = mix(cur.pose); cur.prevPose = cur.prevPose === "__gait" ? p.pose : mix(cur.prevPose); }
      else cur.pose = p.pose;
    }

    OBJ.car_cabin = {
      make: (g, o, id) => makeCabin(g, o, id),
      draw: (E, o, t, on, S) => drawCabin(E, o, t, on, S),
      seat: (o, sk, t, S) => seatAt(o, sk, t, S),
      seatCur: (o, A, cur, t, S, p) => seatCur(o, A, cur, t, S, p),
      seats: SEATS,
      seatsFor: (o) => (TB(o) ? TB(o).seats : SEATS), // validate: the seats of this cabin's body
      keys: ["type", "id", "view", "x", "y", "s", "face", "rhd", "color", "trim", "seat", "lining", "speed", "steer", "bumps", "rough", "brake", "crash", "run", "night", "lamps", "rain", "wipers", "crack", "slap", "glare", "flow", "vp", "posts", "road", "blur", "hands", "oy", "z", "at", "until", "body", "fit", "ground"],
    };

    // ------------------------------------------------------------------ plate_scroll: the plate slides past a vehicle held in frame
    // { type: "plate_scroll", speed: px/s | [[t, px/s]] (+ = the world moves screen-left: a vehicle driving right), band?: [y0, y1] (only this
    //   strip of the plate slides — e.g. the road + verge; the rest stands), bands?: [{ y: [y0, y1], k }] (several strips at k × speed: far
    //   hills slow, the road fast = parallax), blur?: false }
    // Drawn over the plate, under every actor / vehicle (it is a back-layer object). Mirrored tiles: no seam.
    function makeScroll(g, o, id) {
      const S = o._stage, cid = String(id || "ps" + ++UIDC).replace(/[^a-zA-Z0-9_-]/g, "") + "s37", defs = el("defs", {}, g), E = { strips: [] };
      const bands = o.bands || [{ y: o.band || [0, 1080], k: 1 }];
      bands.forEach((B, j) => {
        const cp = el("clipPath", { id: `${cid}c${j}` }, defs); el("rect", { x: -20, y: B.y[0], width: 1960, height: B.y[1] - B.y[0] }, cp);
        const bl = o.blur === false ? null : el("feGaussianBlur", { stdDeviation: "0 0" }, el("filter", { id: `${cid}f${j}`, x: "-5%", y: "-5%", width: "110%", height: "110%" }, defs));
        const sg = el("g", { "clip-path": `url(#${cid}c${j})` }, g), ig = el("g", bl ? { filter: `url(#${cid}f${j})` } : {}, sg);
        E.strips.push({ k: B.k ?? 1, bl, tiles: [0, 1, 2].map(() => el("image", { href: plateHref(S), x: 0, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, ig)) });
      });
      return E;
    }
    function scrollDist(o, t) { // ∫ speed dt (px), 1/60 s steps
      if (typeof o.speed === "number" || o.speed == null) return (o.speed ?? 400) * t;
      const n = Math.max(0, Math.floor(t * 60)); let d = 0; for (let i = 0; i < n; i++) d += keyAt(o.speed, (i + 0.5) / 60, 0) / 60; return d + keyAt(o.speed, t, 0) * (t - n / 60);
    }
    function drawScroll(E, o, t, on) {
      const D = scrollDist(o, t), v = typeof o.speed === "number" ? o.speed : keyAt(o.speed || [[0, 400]], t, 0), Wd = 1935;
      for (const St of E.strips) {
        const d = D * St.k, base = Math.floor(d / Wd), fr = d - base * Wd;
        St.tiles.forEach((im, i) => { const gi = base + i, x0 = i * Wd - fr - 7.5, flip = ((gi % 2) + 2) % 2 === 1; im.setAttribute("transform", flip ? `translate(${r2(x0 + Wd)},0) scale(-1,1)` : `translate(${r2(x0)},0)`); });
        if (St.bl) St.bl.setAttribute("stdDeviation", `${r2(Math.min(10, Math.abs(v * St.k) / 260))} 0`);
      }
      E._on = on;
    }
    OBJ.plate_scroll = { make: (g, o, id) => makeScroll(g, o, id), draw: (E, o, t, on) => drawScroll(E, o, t, on) };
    window.H2Stage.CAB37 = { seatGeo, wheelGeo, vAt, distAt, lurchAt, rollAt, bounceAt, seatAt, BODIES, U: { pthC, ptsD, rndD, ellD, tone, r1, r2, r3, kvC, insidePoly, CABZ } };
  }
  // ---- in-car scenes END
