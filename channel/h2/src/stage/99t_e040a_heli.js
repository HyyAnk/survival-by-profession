  // ================================================================ H2-E040 ENGINE PASS A · THE HEAVY TWIN-ROTOR HELICOPTER (stage, 2026-11-25)
  // Navy SEAL × Zombie (the Northgate Citadel). Guide: pipeline/h2/guide/aircraft.md "H2-E040 items". Opt-in by name only (no motion level):
  // a NEW object type `tandem_heli`; a shot that does not name it draws exactly as before. Builders come from V24.kit (the motion-24 3-D kit).
  // OBJ tandem_heli { id, x, y (the GROUND point under it, stage px), s? (figure scale there; default the plate's), alt?: m | [[t, m]] (height
  //   of the wheels above that ground), moves?: [{ at, dur?, to: [x, y], ease? }] (the ground point travels), yaw?: deg | [[t, deg]] (0 = nose
  //   to screen right, 90 = nose at the camera, 180 = left, −90 = away; none = the way it moves, else `face`), face? (±1), pitch? / roll?: deg |
  //   keys (added), hover?: true | { bob (px units, 5), rate } (a gentle bob while airborne — automatic above 0.5 m), color? ("#5a6066" grey),
  //   rotor?: false (stopped) | run?: [[t0, t1]] (spin-up 4 s / wind-down 8 s; none = turning the whole shot), ramp?: 0..1 | [[t, v]] | { at,
  //   dur? (2.2), open? (1), close? }, door?: 0..1 | [[t, v]] (the crew door, right front), cabinLight?: "red" | "white" | "off", beacon? (true:
  //   red anti-collision lights flash while the rotors turn; false), lights?: [[t0, t1]] (landing lights: white beams to the ground), wash?: true |
  //   { r? (m, 17), dust? (colour) } (rotor downwash below 28 m: dust rings rolling out, grit, figures near it lean into it, `tent`s shake), overload?:
  //   { at, dur? } (strain: nose-down wobble, rotor discs coned up, black exhaust), smoke?: true | [[t0, t1]] (a black smoke trail from the rear
  //   engines, left in the air behind it), fall?: { at, dur? (3.2), spin? (1.6 turns), blast?: true, size? } (falls out of the sky spinning, a
  //   blast where it hits), crash?: { at (the tail clips), wall?: [x, y] (where the tail strikes: sparks + debris there), tip? (deg, 62: it tips
  //   back), dur? (1.25 to the ground), to?: [x, y] (the ground point it lands on), side? (±1), explode?: true, size? (px), fire?: { line: [[x, y],
  //   …] | paths, speed?, at? } (its fuel runs through the tents: a path_fire), burn? (s, 40) }, wreck?: true | { side? (−1: lying on its left side),
  //   broken?: true, smoke?: true, fire?: true } (crashed on its side; `ramp` still opens the hold), z? }
  // Seats (actor `ride: "<id>", seat`): pilot / copilot (cockpit glass) · door (standing in the crew door) · cabL1…cabL5 / cabR1…cabR5 (troop
  // seats along the left / right walls, facing in) · aisle1…aisle6 (standing in the hold, packed) · ramp / ramp2 (standing on the open ramp, up /
  // low end, drawn in front). Step `board: "<heli id>" | { heli, seat?, dur? }` — the actor walks to the ramp lip, up the ramp and into the seat
  // (a free one when none is given; the hold fills from the front), then sits / stands there for the rest of the shot.
  // H2Stage.E040H: { pose, point (local name → stage px), events } for the foley.
  {
    const K3 = (typeof V24 !== "undefined" && V24 && V24.kit) || null;
    if (K3 && !OBJ.tandem_heli) {
      const { v3, MV, MM, TPt, Tl, RYl, RZl, RXl, PJ, toW, loft, box, cylX, cylY, tyre, plateXY, shift, addPart, addLines, sortZ, flush, polyD, circD } = K3;
      const U40 = 100 / 1.8, f1 = (v) => (Math.round(v * 10) / 10).toString();
      const hid40 = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
      const kv40 = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : Array.isArray(k) ? keyAt(k, t, d0) : d0);
      const win40 = (w, t) => (w === true ? true : Array.isArray(w) ? w.some(([a, b]) => t >= a && t < (b ?? 1e9)) : false);
      const rnd40 = (s) => (hash(String(s)) % 100003) / 100003;
      const sm40 = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
      const wrap40 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
      const cen3 = (P) => { let x = 0, y = 0, z = 0; for (const p of P) { x += p[0]; y += p[1]; z += p[2]; } return [x / P.length, y / P.length, z / P.length]; };
      const nrmQ = (q, c) => { const a = v3.sub(q[1], q[0]), b = v3.sub(q[q.length - 1], q[0]); let n = v3.norm(v3.cross ? v3.cross(a, b) : [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]); if (c && v3.dot(n, v3.sub(cen3(q), c)) < 0) n = v3.mul(n, -1); return n; };
      const INK40 = typeof INK !== "undefined" ? INK : "#141414";
      // ---------------------------------------------------------------- geometry (local: x = nose, y = up, z = the right side; rig units, 100 = 1.8 m)
      const G = { yb: 28, yt: 212, w: 100, ch: 40, x0: -330, x1: 300, hinge: [-330, 28], rampEnd: [-445, 148], hubF: [300, 296, 0], hubR: [-402, 342, 0], R: 470, rps: 1.4 };
      const RAMP_L = Math.hypot(G.rampEnd[0] - G.hinge[0], G.rampEnd[1] - G.hinge[1]), A_CLOSED = Math.atan2(G.rampEnd[1] - G.hinge[1], G.rampEnd[0] - G.hinge[0]);
      const A_OPEN = Math.PI + Math.asin(G.hinge[1] / RAMP_L); // the lip on the ground (y 0)
      // a rounded-rectangle cross-section at x (12 points: each corner in two facets); faces: 0 bottom, 3 right side, 6 top, 9 left side
      const ringX = (x, yb, yt, w, r) => { const k = 0.293 * r; return [[x, yb, -w + r], [x, yb, w - r], [x, yb + k, w - k], [x, yb + r, w], [x, yt - r, w], [x, yt - k, w - k], [x, yt, w - r], [x, yt, -w + r], [x, yt - k, -w + k], [x, yt - r, -w], [x, yb + r, -w], [x, yb + k, -w + k]]; };
      const NX = ["BOT", "BRa", "BRb", "R", "TRa", "TRb", "TOP", "TLa", "TLb", "L", "BLa", "BLb"], FR = 3, FL = 9;
      const onB = (rA, rB, i, u, v) => { const N = rA.length, a = v3.lerp(rA[i], rA[(i + 1) % N], u), b = v3.lerp(rB[i], rB[(i + 1) % N], u); return v3.lerp(a, b, v); };
      const qOn = (rA, rB, i, u0, u1, v0, v1) => [onB(rA, rB, i, u0, v0), onB(rA, rB, i, u1, v0), onB(rA, rB, i, u1, v1), onB(rA, rB, i, u0, v1)];
      const BODY_A = ringX(G.x0, G.yb, G.yt, G.w, G.ch), BODY_B = ringX(G.x1, G.yb, G.yt, G.w, G.ch);
      const NOSE = [BODY_B, ringX(352, 30, 204, 98, 52), ringX(402, 38, 184, 88, 58), ringX(436, 52, 156, 70, 52), ringX(456, 72, 126, 42, 26)];
      const AFT_B = ringX(-448, 148, 222, 84, 30);
      const MID = [0, 120, 0];
      const HULL_PTS = [[-448, 148, 84], [-448, 148, -84], [-330, 28, 90], [-330, 28, -90], [300, 28, 90], [300, 28, -90], [456, 72, 40], [456, 72, -40], [-474, 214, 0], [-470, 286, 0], [-392, 334, 0],
        [0, 212, 100], [0, 212, -100], [0, 120, 100], [0, 120, -100], [-256, 40, 146], [-256, 40, -146], [192, 40, 146], [192, 40, -146], [272, 0, 58], [272, 0, -58], [-196, 0, 126], [-196, 0, -126], [-400, 262, 105], [-400, 262, -105]];
      // seats: [x, floor y, z]; cab seats face in (z sign), aisle = standing, ramp seats ride the ramp
      const SEATS = { pilot: [372, 64, 34], copilot: [372, 64, -34], door: [232, G.yb, 70] };
      [-250, -165, -80, 5, 90].forEach((x, i) => { SEATS["cabL" + (i + 1)] = [x, G.yb, -76]; SEATS["cabR" + (i + 1)] = [x, G.yb, 76]; });
      [-290, -205, -120, -35, 50, 135].forEach((x, i) => { SEATS["aisle" + (i + 1)] = [x, G.yb, (i % 2 ? 14 : -14)]; });
      const FILL = ["aisle1", "cabL1", "cabR1", "aisle2", "cabL2", "cabR2", "aisle3", "cabL3", "cabR3", "aisle4", "cabL4", "cabR4", "aisle5", "cabL5", "cabR5", "aisle6"].reverse(); // the hold fills from the front
      // ---------------------------------------------------------------- the camera (as the motion-24 kit: the plate's horizon + camera height)
      function cam40(o) {
        if (o._c40) return o._c40;
        const S = o._stage, m = (S && plateMeta(S.plate)) || {}, F = o.focal ?? m.focal ?? 1800, g = m.ground, x0 = o.x ?? 960, y0 = o.y ?? 900;
        let yh = null;
        if (Array.isArray(g) && g.length >= 2 && Array.isArray(g[0])) { const [[ya, pa], [yb, pb]] = g; if (Math.abs(pb - pa) >= 0.5 && Math.abs(yb - ya) > 1) { const k = (pb - pa) / (yb - ya), h = m.horizon ?? ya - pa / k; if (k > 0 && y0 - h > 0.03 * F && y0 - h < 2.5 * F) yh = h; } }
        if (yh == null) yh = m.horizon ?? y0 - F * Math.tan(12 * D2R);
        const s0 = Math.max(0.02, o.s0 || (S ? scaleAt(S.plate, y0, x0) : 1));
        return hid40(o, "_c40", { F, yh, Hc: (y0 - yh) / s0, dmin: 30 });
      }
      // ---------------------------------------------------------------- time keys
      function rampV(o, t) {
        const r = o.ramp; if (r == null) return 0; if (typeof r === "number" || Array.isArray(r)) return clamp(kv40(r, t, 0), 0, 1);
        const a = r.at ?? 0, du = r.dur ?? 2.2, op = r.open ?? 1; let v = op * sm40((t - a) / du);
        if (r.close != null) v *= 1 - sm40((t - r.close) / du);
        return v;
      }
      function spin40(o, t) { // { v: 0..1 speed, rev: turns so far }
        if (o.rotor === false || (o.wreck && !o.crash)) return { v: 0, rev: 0 };
        const UP = 4, DN = 8, cr = o.crash, fl = o.fall;
        const dead = cr ? (cr.at ?? 0) + (cr.dur ?? 1.25) : fl ? (fl.at ?? 0) + (fl.dur ?? 3.2) : null;
        const runs = o.run || [[-1e3, 1e9]];
        const sp = (tt) => { let v = 0; for (const [a, b] of runs) { if (tt < a) continue; const tau = tt - a; if (tt <= b) v = Math.max(v, a < -100 ? 1 : Math.min(1, tau / UP)); else { const vb = a < -100 ? 1 : Math.min(1, (b - a) / UP); v = Math.max(v, vb * Math.max(0, 1 - (tt - b) / DN)); } } if (dead != null && tt >= dead) v *= Math.max(0, 1 - (tt - dead) / 0.6); return v; };
        const v = sp(t); let rev = 0; const dt = 1 / 30;
        if (!o.run && dead == null) rev = t * G.rps;
        else { const t0 = Math.min(0, ...runs.map((r) => Math.max(-30, r[0]))); for (let tt = t0; tt < t; tt += dt) rev += sp(tt + Math.min(dt, t - tt) / 2) * Math.min(dt, t - tt) * G.rps; }
        return { v, rev };
      }
      function groundAt(o, t) {
        let x = o.x ?? 960, y = o.y ?? 900;
        for (const m of o.moves || []) { if (t < (m.at ?? 0)) break; const u = (EASE[m.ease || "inOut"] || EASE.inOut)(seg(t, m.at ?? 0, (m.at ?? 0) + (m.dur || 3))); x = lerp(x, m.to[0], u); y = lerp(y, m.to[1], u); if (u < 1) break; }
        const cr = o.crash; if (cr && cr.to && t > cr.at) { const u = sm40((t - cr.at) / (cr.dur ?? 1.25)), p0 = groundAt({ ...o, crash: null }, cr.at); x = lerp(p0[0], cr.to[0], u); y = lerp(p0[1], cr.to[1], u); }
        const fl = o.fall; if (fl && fl.to && t > fl.at) { const u = clamp((t - fl.at) / (fl.dur ?? 3.2), 0, 1), p0 = groundAt({ ...o, fall: null }, fl.at); x = lerp(p0[0], fl.to[0], u); y = lerp(p0[1], fl.to[1], u); }
        return [x, y];
      }
      function altAt(o, t) { // metres
        let a = Math.max(0, kv40(o.alt, t, 0));
        const cr = o.crash; if (cr && t > cr.at) { const a0 = Math.max(0, kv40(o.alt, cr.at, 0)), u = clamp((t - cr.at) / (cr.dur ?? 1.25), 0, 1); a = a0 * (1 - u * u); }
        const fl = o.fall; if (fl && t > fl.at) { const a0 = Math.max(0, kv40(o.alt, fl.at, 0)), u = clamp((t - fl.at) / (fl.dur ?? 3.2), 0, 1); a = a0 * (1 - u * u); }
        return a;
      }
      // the heading: explicit yaw, else the direction of the move it is on (blended across move boundaries), else face
      function yawAt(o, t) {
        if (o.yaw != null) return kv40(o.yaw, t, 0);
        const base = (o.face ?? 1) < 0 ? 180 : 0, mv = o.moves || [];
        if (!mv.length) return base;
        const C = cam40(o); let p = [o.x ?? 960, o.y ?? 900]; const hd = [];
        for (const m of mv) { const a = toW(C, p[0], p[1]), b = toW(C, m.to[0], m.to[1]), dx = b[0] - a[0], dd = b[1] - a[1]; hd.push(Math.hypot(dx, dd) > 20 ? Math.atan2(-dd, dx) / D2R : null); p = m.to; }
        let cur = hd.find((h) => h != null); if (cur == null) return base;
        for (let i = 0; i < mv.length; i++) { const h = hd[i]; if (h == null) continue; const a = mv[i].at ?? 0; if (t < a - 0.9) break; const u = sm40((t - (a - 0.9)) / 1.8); cur = cur + wrap40(h - cur) * u; }
        return cur;
      }
      function pose40(o, t) {
        const pz = o._pz40; if (pz && pz.t === t) return pz.P;
        const S = o._stage, C = cam40(o), g = groundAt(o, t), w = toW(C, g[0], g[1]), sCam = C.F / w[1], sReq = o.s || scaleAt(S.plate, g[1], g[0]), kS = sReq / sCam;
        let alt = altAt(o, t) * U40, psi = yawAt(o, t), pitch = 0, roll = 0, lift = 0;
        // dynamics from the ground track: nose down to speed up / cruise, up to brake; bank into turns
        if ((o.moves || []).length && o.dyn !== false) {
          const sp = (tt) => { const a = toW(C, ...groundAt(o, tt - 0.1)), b = toW(C, ...groundAt(o, tt + 0.1)); return Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2 / Math.max(0.05, kS); };
          const v0 = sp(t), acc = (sp(t + 0.25) - sp(t - 0.25)) / 0.5;
          pitch += -clamp(acc * 0.012, -9, 9) - clamp(v0 * 0.006, 0, 5) * (alt > 40 ? 1 : alt / 40);
          const yr = wrap40(yawAt(o, t + 0.2) - yawAt(o, t - 0.2)) / 0.4; roll += clamp(yr * v0 * 0.0009, -14, 14);
        }
        pitch += kv40(o.pitch, t, 0); roll += kv40(o.roll, t, 0);
        if (alt > 28 && o.hover !== false && !o.wreck) { const H = o.hover && o.hover !== true ? o.hover : {}, ph = rnd40(o.id || "h") * 6, r = H.rate ?? 1; alt += (H.bob ?? 5) * (Math.sin(t * 1.4 * r + ph) * 0.7 + Math.sin(t * 0.63 * r + ph * 2) * 0.4) * clamp((alt - 28) / 60, 0, 1); roll += 0.6 * Math.sin(t * 0.9 + ph); }
        const ov = o.overload; if (ov && t >= ov.at && t < ov.at + (ov.dur ?? 6)) { const u = t - ov.at, e = Math.min(1, u / 0.6) * Math.min(1, (ov.at + (ov.dur ?? 6) - t) / 0.8); pitch += e * (-6 + 2.4 * Math.sin(u * 5.3) + 1.2 * Math.sin(u * 11.7)); roll += e * 2.2 * Math.sin(u * 3.1 + 1); psi += e * 1.5 * Math.sin(u * 2.2); }
        const cr = o.crash;
        if (cr && t >= cr.at) { // the tail strikes the wall top: a jolt, it tips back (tail down, nose up), swings and drops onto its back / side
          const u = clamp((t - cr.at) / (cr.dur ?? 1.25), 0, 1), e = u * u, side = cr.side ?? 1, tip = cr.tip ?? 62;
          pitch += tip * sm40(u * 1.15) + (u < 0.12 ? 6 * Math.sin(u / 0.12 * Math.PI) : 0); roll += side * 38 * e; psi += side * 24 * e;
          if (u >= 1) { const v = clamp((t - cr.at - (cr.dur ?? 1.25)) / 0.5, 0, 1); pitch = lerp(pitch, tip * 0.3 + kv40(o.pitch, t, 0), sm40(v)); roll = lerp(roll, side * 88, sm40(v)); }
        }
        const fl = o.fall;
        if (fl && t >= fl.at) { const u = clamp((t - fl.at) / (fl.dur ?? 3.2), 0, 1); psi += (fl.dir ?? 1) * 360 * (fl.spin ?? 1.6) * u * u; pitch += -22 * sm40(u * 2); roll += 18 * Math.sin(u * 9); }
        if (o.wreck && !cr) { const W = o.wreck === true ? {} : o.wreck; roll += (W.side ?? (Math.cos(psi * D2R) >= 0 ? 1 : -1)) * 88; pitch += W.pitch ?? 4; } // default: the side away from the camera down (the roof, windows and pylons face the lens)
        const ps = psi * D2R, fwd = [Math.cos(ps), 0, -Math.sin(ps)], rgt = [-Math.sin(ps), 0, -Math.cos(ps)];
        const Ry = [fwd[0], 0, rgt[0], 0, 1, 0, fwd[2], 0, rgt[2]], Mb = MM(RXl(roll * D2R), RZl(pitch * D2R));
        // ground clearance: nothing of the airframe goes under the ground (a tipped / lying body rests on its lowest point)
        { const pv0 = MID; let lo = 0; for (const q of HULL_PTS) { const r = MV(Mb, v3.sub(q, pv0)); lo = Math.min(lo, pv0[1] + r[1]); } lift = Math.max(0, -lo - alt); }
        const c = [w[0], (alt + lift) * kS, w[1]], pv = MID, R = MM(Ry, Mb);
        const tt = v3.add(c, v3.mul(MV(Ry, v3.sub(pv, MV(Mb, pv))), kS));
        const T = { R: R.map((x) => x * kS), t: tt, k: kS };
        const p0 = PJ(C, TPt(T, [0, 120, 0])), p1 = PJ(C, TPt(T, [120, 120, 0])), dx = p1[0] - p0[0], dl = Math.hypot(dx, p1[1] - p0[1]) || 1;
        const P = { C, kS, T, psi, pitch, roll, alt: alt / U40, g, w, c, fwd, rgt, fwdS: dx / dl, face: Math.abs(dx) > 1e-6 ? Math.sign(dx) : 1, z: o.z ?? g[1] };
        P.spt = (q) => PJ(C, TPt(T, q));
        P.gpt = (x, z) => PJ(C, [c[0] + kS * (x * fwd[0] + z * rgt[0]), 0, c[2] + kS * (x * fwd[2] + z * rgt[2])]);
        P.sAt = (q) => (kS * C.F) / Math.max(C.dmin, TPt(T, q)[2]);
        hid40(o, "_pz40", { t, P });
        return P;
      }
      // ---------------------------------------------------------------- mesh (built once per object)
      function build40(o) {
        const col = o.color || "#5f666b", dk = shadeHex(col, 0.7), lite = shadeHex(col, 1.14), cabIn = o.cabinLight === "white" ? "#9aa0a3" : o.cabinLight === "red" ? "#5a2c2a" : "#2a2e32";
        const glass = { fill: "#1d262d", stroke: INK40, sw: 0.9 }, parts = [], xv = (x) => (x - G.x0) / (G.x1 - G.x0);
        // the hold (open at the back: its rear cap and its junction with the nose skipped; the inside drawn behind the riders)
        const bodyDec = [];
        for (const [i, s] of [[FR, 1], [FL, -1]]) {
          for (const x of [-250, -165, -80, 5, 90, 150]) { if (s > 0 && x > 140) continue; bodyDec.push({ p: qOn(BODY_A, BODY_B, i, 0.52, 0.76, xv(x - 13), xv(x + 13)), n: [0, 0, s], win: true, stroke: INK40, sw: 0.8 }); }
          bodyDec.push({ p: [onB(BODY_A, BODY_B, i, 0.2, 0.02), onB(BODY_A, BODY_B, i, 0.2, 0.98)], n: [0, 0, s], open: true, stroke: dk, sw: 1.2 });
          for (const x of [-200, -40, 120]) bodyDec.push({ p: [onB(BODY_A, BODY_B, i, 0.03, xv(x)), onB(BODY_A, BODY_B, i, 0.97, xv(x))], n: [0, 0, s], open: true, stroke: dk, sw: 0.7 });
          bodyDec.push({ p: [onB(BODY_A, BODY_B, i, 0.9, 0.02), onB(BODY_A, BODY_B, i, 0.9, 0.98)], n: [0, 0, s], open: true, stroke: lite, sw: 1.4 });
        }
        bodyDec.push({ p: qOn(BODY_A, BODY_B, FR, 0.0, 0.88, xv(205), xv(252)), n: [0, 0, 1], door: true, stroke: INK40, sw: 1 });
        bodyDec.push({ p: qOn(BODY_A, BODY_B, 6, 0.05, 0.95, 0.03, 0.97), n: [0, 1, 0], fill: lite, stroke: "none", fo: 0.5 });
        // the inside: troop-seat webbing along both walls, the floor's tie-down rows (behind the riders)
        for (const s of [-1, 1]) { bodyDec.push({ p: [[-322, 92, s * (G.w - 3)], [260, 92, s * (G.w - 3)]], open: true, back: true, stroke: "#b9372e", sw: 2.2 }); bodyDec.push({ p: [[-322, 58, s * (G.w - 3)], [260, 58, s * (G.w - 3)]], open: true, back: true, stroke: "#8e2a24", sw: 1.4 }); for (let x = -300; x < 260; x += 40) bodyDec.push({ p: [[x, 58, s * (G.w - 3)], [x, 92, s * (G.w - 3)]], open: true, back: true, stroke: "#7a2420", sw: 1.2 }); }
        for (let x = -300; x < 260; x += 70) bodyDec.push({ p: [[x, G.yb + 1, -40], [x, G.yb + 1, 40]], open: true, back: true, stroke: "#1a1d20", sw: 1 });
        parts.push({ M: loft([BODY_A, BODY_B], NX), mat: { fill: col, inner: true, innerFill: cabIn, skip: ["bot", "top"] }, dec: bodyDec });
        // the nose: a rounded cockpit — windscreen, eyebrow and side panes, chin windows
        const nDec = [];
        for (const i of [5, 6, 7]) nDec.push({ p: qOn(NOSE[2], NOSE[3], i, 0.04, 0.96, 0.06, 0.92), glass: true });
        for (const i of [4, 8]) nDec.push({ p: qOn(NOSE[1], NOSE[2], i, 0.1, 0.9, 0.25, 0.92), glass: true });
        for (const [i, s] of [[FR, 1], [FL, -1]]) { nDec.push({ p: qOn(NOSE[1], NOSE[2], i, 0.5, 0.94, 0.1, 0.9), glass: true, n: [0.35, 0, s] }); nDec.push({ p: qOn(NOSE[0], NOSE[1], i, 0.54, 0.9, 0.3, 0.85), glass: true, n: [0.1, 0, s] }); }
        for (const i of [0, 1, 11]) nDec.push({ p: qOn(NOSE[3], NOSE[4], i, 0.1, 0.9, 0.1, 0.8), glass: true });
        nDec.push({ p: qOn(NOSE[0], NOSE[1], 6, 0.05, 0.95, 0.05, 0.95), n: [0, 1, 0], fill: lite, stroke: "none", fo: 0.5 });
        parts.push({ M: loft(NOSE, NX), mat: { fill: col, skip: ["bot"], inner: true, innerFill: "#22272b" }, dec: nDec });
        // the aft section over the ramp (its bottom faces ARE the shut ramp; skipped once it opens)
        parts.push({ M: loft([BODY_A.map((p) => [p[0] - 0.5, p[1], p[2]]), AFT_B], NX), mat: { fill: col, inner: true, innerFill: cabIn, skip: ["bot"] }, aft: true,
          dec: [{ p: qOn(BODY_A, AFT_B, 6, 0.1, 0.9, 0.1, 0.9).map((p) => [p[0], p[1] + 0.5, p[2]]), n: [0, 1, 0], fill: lite, stroke: "none", fo: 0.5 }] });
        // sponsons (fuel pods) low along both sides
        for (const s of [-1, 1]) { const zc = s * (G.w + 18), R = (x, yb, yt, w, r) => ringX(x, yb, yt, w, r).map((p) => [p[0], p[1], p[2] + zc]); parts.push({ M: loft([R(-256, 40, 84, 10, 8), R(-232, 26, 94, 24, 18), R(160, 26, 94, 24, 18), R(192, 40, 84, 10, 8)], NX), mat: { fill: shadeHex(col, 0.95) }, dec: [{ p: [[-226, 60, zc + s * 24.5], [154, 60, zc + s * 24.5]], n: [0, 0, s], open: true, stroke: dk, sw: 0.8 }] }); }
        // the forward pylon hump over the cockpit roof, the tall aft pylon (its front a slope), the engine pods on its sides, the masts
        { const r1 = ringX(262, 200, 256, 44, 18), r2 = ringX(330, 200, 262, 42, 18); parts.push({ M: loft([ringX(214, 200, 216, 36, 10), r1, r2, ringX(386, 172, 196, 26, 10)], NX), mat: { fill: col }, dec: [{ p: qOn(r1, r2, 6, 0.1, 0.9, 0.1, 0.9), n: [0, 1, 0], fill: lite, stroke: "none", fo: 0.5 }] }); }
        parts.push({ M: loft([ringX(-196, 200, 216, 38, 10), ringX(-300, 200, 300, 46, 20), ringX(-392, 200, 334, 44, 20), ringX(-458, 200, 314, 34, 16), ringX(-474, 214, 286, 22, 10)], NX), mat: { fill: col },
          dec: [{ p: [[-300, 290, 46.5], [-458, 300, 34.5]], n: [0, 0, 1], open: true, stroke: dk, sw: 0.8 }, { p: [[-300, 290, -46.5], [-458, 300, -34.5]], n: [0, 0, -1], open: true, stroke: dk, sw: 0.8 }] });
        for (const s of [-1, 1]) parts.push({ M: shift(cylX(27, -452, -322, 14), [0, 262, s * 78]), mat: { fill: shadeHex(col, 0.84), smooth: true }, dec: [{ p: [[-321, 289.5, s * 78], [-321, 262, s * 105.5], [-321, 234.5, s * 78], [-321, 262, s * 50.5]], n: [1, 0, 0], fill: "#22262a", stroke: INK40, sw: 0.7 }] });
        parts.push({ M: shift(cylY(11, 258, 300, 8), [G.hubF[0], 0, 0]), mat: { fill: "#3a3e42" } });
        parts.push({ M: shift(cylY(12, 330, 350, 8), [G.hubR[0], 0, 0]), mat: { fill: "#3a3e42" } });
        // wheels + struts
        const wheels = [[272, 19, 58], [272, 19, -58], [-196, 22, 126], [-196, 22, -126]];
        for (const [x, r, z] of wheels) parts.push({ M: shift(tyre(r, 14, 14), [x, r, z]), mat: { fill: "#25282a", smooth: true, lw: 1.5 } });
        const struts = wheels.map(([x, r, z]) => [[x, r, z], [x, G.yb + 10, z * 0.7]]);
        return { parts, struts, col, dk, lite, cabIn, glass };
      }
      // ---------------------------------------------------------------- make / draw
      function make40(g, o, id) {
        hid40(o, "_h40", true);
        const E = { g, back: el("g", {}, null), m: build40(o), id: String(id || "th").replace(/[^a-zA-Z0-9_-]/g, "") };
        E.GB = el("g", {}, E.back); E.GF = el("g", {}, g); E.GX = el("g", {}, g); E.pB = []; E.pF = []; E.pX = [];
        return E;
      }
      const lamp40 = (o, t, sp) => (r) => {
        const bc = o.beacon !== false && sp.v > 0.2 && !o.wreck, fl = (t * 1.3 + (r === "beacon2" ? 0.5 : 0)) % 1 < 0.12;
        if (r === "beacon" || r === "beacon2") return bc && fl ? { fill: "#ff5040", halo: 2.2, col: "#ff3020", a: 0.55 } : { fill: "#7a201a" };
        if (r === "land") return win40(o.lights, t) ? { fill: "#fffbe6", halo: 1.6, col: "#fff4c4", a: 0.45 } : { fill: "#c9cdd0" };
        return null;
      };
      function draw40(E, o, t, on, S) {
        S = S || o._stage;
        if (!on || !S) { E.g.setAttribute("opacity", 0); E.back.setAttribute("opacity", 0); return; }
        E.g.setAttribute("opacity", 1); E.back.setAttribute("opacity", 1);
        const P = pose40(o, t), C = P.C, sp = spin40(o, t), rv = rampV(o, t), m = E.m;
        hid40(o, "_z", P.z);
        const D = { C, cam: [0, C.Hc, 0], front: [], back: [], fx: [], bg: [], lamp: lamp40(o, t, sp), cabD: TPt(P.T, MID)[2] };
        const doorOpen = clamp(kv40(o.door, t, 0), 0, 1) > 0.5, nightWin = o.cabinLight === "white" || o.cabinLight === "red";
        // ground shadow (stays on the ground), fading with height
        { const a = P.alt, k = clamp(1 - a / 45, 0, 1); if (k > 0.02 && !o.wreck && !(o.crash && t > o.crash.at + (o.crash.dur ?? 1.25))) { const q = [[452, 112], [452, -112], [-470, -130], [-470, 130]].map(([x, z]) => P.gpt(x, z)); D.bg.push({ d: polyD(q), fill: "#000", op: 0.16 * k, stroke: "none", sw: 0 }); const q2 = [[380, 70], [380, -70], [-400, -80], [-400, 80]].map(([x, z]) => P.gpt(x, z)); D.bg.push({ d: polyD(q2), fill: "#000", op: 0.14 * k, stroke: "none", sw: 0 }); } }
        // landing lights: white cones onto the ground
        if (win40(o.lights, t) && !o.wreck) { const a = P.spt([300, G.yb, 0]), gq = [P.gpt(380, -90), P.gpt(560, -170), P.gpt(560, 170), P.gpt(380, 90)]; D.bg.push({ d: polyD([a, gq[1], gq[2]]), fill: "#fff4c4", op: 0.1, stroke: "none", sw: 0 }); D.bg.push({ d: polyD(gq), fill: "#fff4c4", op: 0.16, stroke: "none", sw: 0 }); }
        // rotor wash on the ground (below 28 m)
        const W = washAt(o, t, P, sp);
        if (W > 0.02) {
          const Rr = (o.wash && o.wash.r ? o.wash.r * U40 : 17 * U40), dust = (o.wash && o.wash.dust) || "#8f8574", pxc = (P.kS * C.F) / Math.max(C.dmin, P.c[2]);
          for (let k = 0; k < 3; k++) { const ph = (t * 0.55 + k / 3) % 1, r = Rr * (0.35 + 0.95 * ph), ring = []; for (let i = 0; i < 36; i++) { const a = (i / 36) * 2 * Math.PI, rr = r * (1 + 0.06 * Math.sin(a * 5 + k * 2 + t)); ring.push(PJ(C, [P.c[0] + Math.cos(a) * rr * P.kS, 0, P.c[2] + Math.sin(a) * rr * P.kS])); } D.bg.push({ d: polyD(ring), fill: dust, fo: 0.12 * W * (1 - ph), stroke: dust, sw: Math.max(1.5, 14 * pxc) * (1 - ph * 0.7), op: 0.75 * W * (1 - ph) }); }
          for (let i = 0; i < 26; i++) { const a = rnd40("gs" + i) * 2 * Math.PI, ph = (t * 1.1 + rnd40("gp" + i)) % 1, r0 = Rr * (0.3 + 0.9 * ph), r1 = r0 + Rr * 0.22; const p0 = PJ(C, [P.c[0] + Math.cos(a) * r0 * P.kS, 2 * P.kS, P.c[2] + Math.sin(a) * r0 * P.kS]), p1 = PJ(C, [P.c[0] + Math.cos(a) * r1 * P.kS, 2 * P.kS, P.c[2] + Math.sin(a) * r1 * P.kS]); D.bg.push({ d: `M${f1(p0[0])},${f1(p0[1])} L${f1(p1[0])},${f1(p1[1])}`, fill: "none", stroke: dust, sw: Math.max(0.8, 2.2 * pxc), op: 0.55 * W * (1 - ph) }); }
          for (let i = 0; i < 30; i++) { const a = rnd40("wa" + i) * 2 * Math.PI, ph = (t * (0.6 + 0.5 * rnd40("ws" + i)) + rnd40("wp" + i)) % 1, r = Rr * (0.25 + 1.05 * ph), wp = [P.c[0] + Math.cos(a) * r * P.kS, (8 + 50 * ph * rnd40("wh" + i)) * P.kS, P.c[2] + Math.sin(a) * r * P.kS], q = PJ(C, wp), pxu = (P.kS * C.F) / Math.max(C.dmin, wp[2]); (wp[2] > P.c[2] ? D.bg : D.fx).push({ d: circD(q, (5 + 16 * ph) * pxu), fill: dust, op: 0.42 * W * (1 - ph) * (0.5 + 0.5 * rnd40("wo" + i)), stroke: "none", sw: 0 }); }
        }
        // the mesh
        for (const pt of m.parts) {
          let mat = pt.mat, dec = pt.dec;
          if (pt.aft && rv > 0.02) mat = { ...mat, skip: ["bot", "BOT0", "BRa0", "BRb0", "BLa0", "BLb0"] };
          if (dec) dec = dec.map((dc) => (dc.win ? { ...dc, fill: nightWin ? (o.cabinLight === "white" ? "#e8ecd8" : "#d2685a") : "#1c242b", fo: 1 } : dc.door ? (doorOpen ? { ...dc, fill: "#16191c" } : { ...dc, fill: "none", stroke: m.dk, sw: 0.9 }) : dc.glass ? { ...dc, ...m.glass, n: dc.n || null } : dc));
          if (dec) dec = dec.map((dc) => { if (!dc.glass || dc.n) return dc; return { ...dc, n: nrmQ(dc.p, [200, 110, 0]) }; });
          addPart(D, pt.M, P.T, mat, dec);
        }
        addLines(D, P.T, m.struts, { col: "#3a3e42", w: 4 });
        // the rear ramp (lowered about its hinge; tread face up)
        if (rv > 0.02) {
          const a = lerp(A_CLOSED, A_OPEN, rv), h = G.hinge, e = [h[0] + Math.cos(a) * RAMP_L, h[1] + Math.sin(a) * RAMP_L];
          const M = plateXY(h, e, 9, -G.w + 8, G.w - 8), tread = [];
          for (let k = 1; k < 8; k++) { const u = k / 8, p = [lerp(h[0], e[0], u), lerp(h[1], e[1], u)]; tread.push({ p: [[p[0], p[1] + 0.6, -G.w + 16], [p[0], p[1] + 0.6, G.w - 16]], open: true, stroke: "#1c1f22", sw: 1.4 }); }
          addPart(D, M, P.T, { fill: m.col, keys: { a0: { fill: "#3b4044" } }, inner: false }, tread);
        }
        // rotors: a blurred disc + three blade streaks each (front clockwise, rear the other way); stopped = drooping blades
        const rot = (o.wreck && !o.crash) || (o.crash && t > o.crash.at + (o.crash.dur ?? 1.25)) ? "broken" : sp.v > 0.04 ? "spin" : "stop";
        for (const [hub, dir] of [[G.hubF, 1], [G.hubR, -1]]) {
          const cone = (o.overload && t >= o.overload.at && t < o.overload.at + (o.overload.dur ?? 6) ? 22 : 8) * sp.v - 16 * (1 - sp.v), Rr = G.R;
          const rimL = (a) => [hub[0] + Math.cos(a) * Rr, hub[1] + cone, hub[2] + Math.sin(a) * Rr];
          const hubW = TPt(P.T, hub), pxu = (P.kS * C.F) / Math.max(C.dmin, hubW[2]), hubS = PJ(C, hubW);
          if (rot === "spin") {
            const ring = []; for (let i = 0; i < 36; i++) ring.push(P.spt(rimL((i / 36) * 2 * Math.PI)));
            D.fx.push({ d: polyD(ring), fill: "#2a2f33", fo: 0.1 + 0.12 * sp.v, stroke: "#2a2f33", sw: Math.max(0.5, 0.8 * pxu), op: 0.55 });
            const th0 = dir * sp.rev * 2 * Math.PI;
            for (let b = 0; b < 3; b++) { const th = th0 + (b * 2 * Math.PI) / 3, sw = 0.5 * Math.min(1, sp.v * 1.4), pts = [hubS]; for (let i = 0; i <= 6; i++) pts.push(P.spt(rimL(th - dir * sw * (i / 6)))); D.fx.push({ d: polyD(pts), fill: "#1b1e21", fo: 0.32 * (1 - 0.4 * sp.v) + 0.1, stroke: "none", sw: 0 }); }
          } else {
            const th0 = dir * sp.rev * 2 * Math.PI + (dir > 0 ? 0.4 : 1.1);
            for (let b = 0; b < 3; b++) {
              const th = th0 + (b * 2 * Math.PI) / 3, L = rot === "broken" ? Rr * (0.22 + 0.25 * rnd40(o.id + "bb" + b + hub[0])) : Rr, c = Math.cos(th), s = Math.sin(th), n = [-s, 0, c], wd = 14;
              const tip = [hub[0] + c * L, hub[1] - (rot === "broken" ? 30 : 18) * (L / Rr), hub[2] + s * L];
              const q = [v3.add(hub, v3.mul(n, wd)), v3.add(tip, v3.mul(n, wd * 0.8)), v3.sub(tip, v3.mul(n, wd * 0.8)), v3.sub(hub, v3.mul(n, wd))].map((p) => P.spt(p));
              D.front.push({ z: TPt(P.T, v3.lerp(hub, tip, 0.5))[2] - 4 * P.kS, cmds: [{ d: polyD(q), fill: "#2c3034", stroke: INK40, sw: Math.max(0.6, 1.2 * pxu) }], gk: 0 });
            }
          }
          D.fx.push({ d: circD(hubS, Math.max(1.5, 12 * pxu)), fill: "#2e3236", stroke: INK40, sw: Math.max(0.6, 1 * pxu) });
        }
        // beacons (top of the rear pylon + the belly), the landing-light lens
        for (const [r, p] of [["beacon", [-420, 326, 0]], ["beacon2", [0, G.yb - 2, 0]], ["land", [330, G.yb - 1, 0]]]) { const L = D.lamp(r); if (!L) continue; const q = P.spt(p), pxu = P.sAt(p); if (L.halo) D.fx.push({ d: circD(q, Math.max(3, 9 * pxu * L.halo)), fill: L.col, op: L.a, stroke: "none", sw: 0 }); D.fx.push({ d: circD(q, Math.max(1.2, 5 * pxu)), fill: L.fill, stroke: INK40, sw: Math.max(0.4, 0.6 * pxu) }); }
        // exhaust: heat shimmer, black under strain / burning engines; the smoke trail left in the air
        exhaust40(o, t, P, D, sp);
        trail40(o, t, P, D, S);
        // the tail strike at the wall top: sparks + debris thrown, a scrape of dust
        if (o.crash && o.crash.wall) { const u = t - o.crash.at; if (u >= 0 && u < 1.2) { const wp = o.crash.wall, s0 = scaleAt(S.plate, wp[1], wp[0]); for (let i = 0; i < 16; i++) { const a = -Math.PI * (0.15 + 0.7 * rnd40("cs" + i)), v = (180 + 260 * rnd40("cv" + i)) * s0, x = wp[0] + Math.cos(a) * v * u, y = wp[1] + Math.sin(a) * v * u + 500 * s0 * u * u; D.fx.push({ d: `M${f1(x)},${f1(y)} L${f1(x - Math.cos(a) * 14 * s0)},${f1(y - Math.sin(a) * 14 * s0)}`, fill: "none", stroke: i % 3 ? "#ffd27a" : "#fff6d8", sw: Math.max(1, 2.2 * s0), op: Math.max(0, 1 - u / 0.7) }); } for (let i = 0; i < 6; i++) { const ph = clamp(u / 1.2, 0, 1), x = wp[0] + (rnd40("cd" + i) - 0.5) * 120 * s0 * (0.4 + ph), y = wp[1] - 40 * s0 * ph * rnd40("ch" + i); D.fx.push({ d: circD([x, y], (10 + 40 * ph) * s0), fill: "#8a8478", op: 0.5 * (1 - ph), stroke: "none", sw: 0 }); } } }
        flush(E.pB, E.GB, D.bg.concat(sortZ(D.back)));
        flush(E.pF, E.GF, sortZ(D.front));
        flush(E.pX, E.GX, D.fx);
      }
      function washAt(o, t, P, sp) {
        if (!o.wash || o.wreck) return 0; if (o.crash && t > o.crash.at) return 0;
        return clamp(sp.v, 0, 1) * clamp(1 - P.alt / 28, 0, 1);
      }
      function exhaust40(o, t, P, D, sp) {
        if (sp.v < 0.15 && !(o.wreck && o.wreck.smoke !== false)) return;
        const ov = o.overload && t >= o.overload.at && t < o.overload.at + (o.overload.dur ?? 6), C = P.C;
        for (const s of [-1, 1]) {
          const base = TPt(P.T, [-470, 266, s * 74]);
          for (let k = 0; k < 6; k++) {
            const age = (t * 1.6 + k / 6) % 1, w = v3.add(base, v3.mul(v3.sub(TPt(P.T, [-560, 280, s * 80]), base), age * 1.6)), q = PJ(C, w), pxu = (P.kS * C.F) / Math.max(C.dmin, w[2]);
            D.fx.push({ d: circD(q, (5 + 14 * age) * pxu), fill: ov ? "#1e1e1e" : "#8a8e90", op: (ov ? 0.55 : 0.14) * (1 - age) * sp.v, stroke: "none", sw: 0 });
          }
        }
      }
      // smoke trail: puffs dropped every 0.07 s at the rear engines' place then, growing and drifting, for 4 s
      function trail40(o, t, P, D, S) {
        const on = (tt) => o.smoke === true || win40(o.smoke, tt) || (o.fall && tt >= o.fall.at) || (o.crash && tt >= o.crash.at && tt < o.crash.at + (o.crash.dur ?? 1.25)) || (o.wreck && o.wreck !== true && o.wreck.smoke);
        if (!o.smoke && !o.fall && !o.crash) return;
        const C = P.C, dt = 0.07, life = 4;
        for (let i = 0; i < life / dt; i++) {
          const te = Math.floor(t / dt) * dt - i * dt; if (te < 0) break; if (!on(te)) continue;
          const age = t - te; if (age > life) continue;
          const Pe = pose40c(o, te), w0 = TPt(Pe.T, [-440, 270, 0]), w = [w0[0] + (o.wind ?? 14) * age * Pe.kS, w0[1] + 30 * age * Pe.kS, w0[2]], q = PJ(C, w), pxu = (Pe.kS * C.F) / Math.max(C.dmin, w[2]);
          D.fx.push({ d: circD(q, (16 + 70 * age) * pxu), fill: age < 0.25 ? "#3a2a20" : "#262628", op: 0.5 * (1 - age / life) * (0.8 + 0.2 * rnd40("tr" + i)), stroke: "none", sw: 0 });
          if (age < 0.18 && (o.fall || o.crash || o.fireTrail)) D.fx.push({ d: circD(q, (12 + 30 * age) * pxu), fill: "#ff8a2a", op: 0.7 * (1 - age / 0.18), stroke: "none", sw: 0 });
        }
      }
      // a pose at another time without disturbing the per-frame cache
      function pose40c(o, tt) { const keep = o._pz40, P = pose40(o, tt); hid40(o, "_pz40", keep); return P; }

      // ---------------------------------------------------------------- riders
      function seatPt(o, sk, t) {
        if (sk === "ramp" || sk === "ramp2") { const rv = rampV(o, t), a = lerp(A_CLOSED, A_OPEN, rv), u = sk === "ramp" ? 0.3 : 0.75; return [G.hinge[0] + Math.cos(a) * RAMP_L * u, G.hinge[1] + Math.sin(a) * RAMP_L * u + 6, 0]; }
        return SEATS[sk] || SEATS.aisle3;
      }
      function rideRot40(P, q) { const a = P.spt(q), b = P.spt([q[0], q[1] + 60, q[2]]); return Math.atan2(b[0] - a[0], a[1] - b[1]) / D2R; }
      function seat40(o, sk, t, S) {
        if (!o._h40 || !S) return { x: NaN, y: NaN };
        const P = pose40(o, t), q = seatPt(o, sk, t), p = P.spt(q), s = P.sAt(q), isRamp = /^ramp/.test(sk);
        const cabin = /^cab[LR]/.test(sk), cock = sk === "pilot" || sk === "copilot";
        let face = P.face, pose = cock || cabin ? "sit_chair" : "stand";
        if (cabin) { // facing across the hold: side-on to the camera = front / back view sitting; tail / nose-on = profile facing in
          const zin = sk[3] === "L" ? 1 : -1, inW = v3.sub(TPt(P.T, [0, 0, zin]), TPt(P.T, [0, 0, 0])), sx = PJ(P.C, v3.add(TPt(P.T, q), v3.mul(inW, 60)))[0] - p[0];
          if (Math.abs(P.fwdS) > 0.5) pose = { view: inW[2] < 0 ? "front" : "back", bob: 34, ht: 2, legs: [{ ik: [-8, -24], bend: "up" }, { ik: [8, -24], bend: "up" }], arms: [{ ik: [-9, -18] }, { ik: [9, -18] }] };
          else face = sx >= 0 ? 1 : -1;
        }
        const z = isRamp ? P.z + 0.6 : P.z - 1;
        return { x: p[0], y: p[1], s, face, z, pose, rot: rideRot40(P, q) };
      }
      // boarding: walk up the ramp and into the seat (a seatCur override while A._bd40 runs)
      function seatCur40(o, A, cur, t, S, p) {
        const B = A._bd40 && A._bd40.find((b) => b.heli === o.id && t >= b.t0);
        const posed = !!A.do && A.do.some((s2) => s2.pose && s2.t <= t);
        if (!B) { if (!posed) cur.pose = p.pose || "stand"; return; }
        const P = pose40(o, t), rv = rampV(o, t), a = lerp(A_CLOSED, A_OPEN, rv), lip = [G.hinge[0] + Math.cos(a) * RAMP_L, G.hinge[1] + Math.sin(a) * RAMP_L + 4, 0], top = [G.hinge[0] - 4, G.yb, 0];
        const sq = seatPt(o, B.seat, t), mid = [sq[0], G.yb, 0], path = [lip, top, mid, sq], L = [0]; for (let i = 1; i < path.length; i++) L.push(L[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]));
        const tot = L[L.length - 1] || 1, spd = B.speed || 150, d = Math.min(tot, (t - B.t0) * spd);
        if (d >= tot - 0.5) { if (!posed) cur.pose = p.pose || "stand"; return; }
        let i = 1; while (i < L.length - 1 && L[i] < d) i++;
        const u = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]), q = v3.lerp(path[i - 1], path[i], u), sp2 = P.spt(q), ahead = P.spt(v3.lerp(path[i - 1], path[i], Math.min(1, u + 0.05)));
        cur.x = sp2[0]; cur.y = sp2[1]; cur.rideS = P.sAt(q); cur.z = i === 1 ? P.z + 0.6 : P.z - 1;
        const dx = ahead[0] - sp2[0]; if (Math.abs(dx) > 0.3) cur.face = dx > 0 ? 1 : -1;
        cur.pose = CYCLE[(GAIT[B.gait || "walk"] || GAIT.walk).cyc](d / ((GAIT[B.gait || "walk"] || GAIT.walk).stride || 176));
      }
      OBJ.tandem_heli = { make: make40, draw: draw40, seat: seat40, seatCur: seatCur40 };

      // ---------------------------------------------------------------- mount: sortable, boarding steps, crash / fall spawns, wash on tents
      function lipStage(o, t) { const P = pose40c(o, t), rv = Math.max(rampV(o, t), 1), a = lerp(A_CLOSED, A_OPEN, rv); return P.spt([G.hinge[0] + Math.cos(a) * (RAMP_L + 26), 0, 0]); }
      const addObj40 = (S, o, front) => { o._stage = S; const g = el("g", {}, front ? S.front : S.back || S.front); const ob = { o, g, E: OBJ[o.type].make(g, o, `${S.shot.id}h40_${S.objs.length}`), sortable: false }; S.objs.push(ob); return ob; };
      function pre40(S) {
        const helis = S.objs.filter((ob) => ob.o.type === "tandem_heli");
        if (!helis.length) return;
        for (const ob of helis) { ob.sortable = true; if (ob.g.parentNode) try { ob.g.parentNode.removeChild(ob.g); } catch (e) { /* validator */ } ob.o._stage = S; const P = pose40(ob.o, 0); hid40(ob.o, "_z", P.z); }
        const byId = (id) => { const ob = helis.find((x) => x.o.id === id); return ob ? ob.o : null; };
        // boarding steps
        const used = {};
        for (const A of S.list) {
          for (const q of A.do || []) {
            if (!q || !q.board || typeof q.t !== "number") continue;
            const B = typeof q.board === "string" ? { heli: q.board } : q.board, o = byId(B.heli); if (!o) continue;
            const taken = (used[o.id] ||= new Set()); let seat = B.seat; if (!seat) seat = FILL.find((k) => !taken.has(k)) || "aisle3"; taken.add(seat);
            const lip = lipStage(o, q.t + 1), st0 = A.x != null ? [A.x, A.y] : lip, sA = scaleAt(S.plate, st0[1], st0[0]), dist = Math.hypot(lip[0] - st0[0], lip[1] - st0[1]);
            const walk = B.dur ?? clamp(dist / Math.max(20, 150 * sA), 0.3, 12);
            (A.do = A.do.slice()).push({ t: q.t, go: { to: lip, dur: walk, gait: B.gait || "walk" } });
            const t0 = q.t + walk; A.ride = o.id; A.seat = seat; A.rideOn = [...(Array.isArray(A.rideOn) ? A.rideOn : []), [t0, 1e9]];
            (A._bd40 || hid40(A, "_bd40", [])).push({ heli: o.id, t0, seat, speed: B.speed, gait: B.gait });
          }
        }
        // crash / fall: the explosion where it lands, the wreck burning, the fuel fire through the tents
        for (const ob of helis) {
          const o = ob.o, cr = o.crash, fl = o.fall;
          if (cr && cr.explode !== false && !o._sp40) {
            hid40(o, "_sp40", true);
            const T1 = cr.at + (cr.dur ?? 1.25), P = pose40c(o, T1 + 0.6), gp = P.g, s0 = scaleAt(S.plate, gp[1], gp[0]);
            addObj40(S, { type: "explosion", x: gp[0], y: gp[1] - 60 * s0, at: T1, size: cr.size ?? 300 * s0, look45: true, ground: gp[1] + 10 * s0, smoke: 10, linger: 0.5, seed: 40 }, true);
            for (let k = 0; k < 3; k++) { const p = P.spt([-260 + k * 260, 120, 0]); addObj40(S, { type: "fire", x: p[0], y: Math.max(p[1], gp[1] - 10 * s0), w: 150 * s0, h: (200 + 60 * rnd40("wf" + k)) * s0, at: T1 + 0.15 + 0.2 * k, until: T1 + (cr.burn ?? 40) }, false); }
            if (cr.fire && (cr.fire.line || cr.fire.paths)) addObj40(S, { type: "path_fire", id: (o.id || "heli") + "_fuel", ...(cr.fire.line ? { line: cr.fire.line } : { paths: cr.fire.paths }), from: cr.fire.from || [gp[0], gp[1]], at: cr.fire.at ?? T1 + 0.4, speed: cr.fire.speed ?? 180, width: cr.fire.width ?? 2.4, h: cr.fire.h ?? 1.6 }, false);
          }
          if (fl && fl.blast !== false && !o._sp40) {
            hid40(o, "_sp40", true);
            const T1 = fl.at + (fl.dur ?? 3.2), P = pose40c(o, T1), gp = P.g, s0 = o.s || scaleAt(S.plate, gp[1], gp[0]);
            addObj40(S, { type: "explosion", x: gp[0], y: gp[1] - 20 * s0, at: T1, size: fl.size ?? 260 * s0, look45: true, smoke: 12, linger: 0.6, shake: false, blast: false, seed: 41 }, true);
          }
          if (o.wreck && o.wreck !== true && (o.wreck.fire || o.wreck.smoke) && !o._sp40) {
            hid40(o, "_sp40", true); const P = pose40c(o, 0), s0 = P.sAt([0, 0, 0]);
            if (o.wreck.fire) { const p = P.spt([-380, 260, 0]); addObj40(S, { type: "fire", x: p[0], y: p[1] + 30 * s0, w: 110 * s0, h: 150 * s0 }, false); }
            if (o.wreck.smoke) { const p = P.spt([-380, 300, 0]); addObj40(S, { type: "smoke", x: p[0], y: p[1], w: 120 * s0, h: 700 * s0, n: 7, color: "#2e2e30", alpha: 0.5, drift: 120 * s0 }, false); }
          }
        }
        // rotor wash shakes the tents near it
        for (const tb of S.objs) {
          const to = tb.o; if (to.type !== "tent" || to._wash40) continue;
          for (const ob of helis) { const o = ob.o; if (!o.wash) continue; const P = pose40c(o, 0), Rr = (o.wash.r || 17) * U40 * P.sAt([0, 0, 0]); if (Math.hypot((to.x ?? 0) - P.g[0], ((to.y ?? 0) - P.g[1]) * 2.5) < Rr * 1.4) { hid40(to, "_wash40", true); const ws = []; for (let tt = 0; tt < (S.shotDur || 10); tt += 0.5) if (washAt(o, tt, pose40c(o, tt), spin40(o, tt)) > 0.2) ws.push([tt, 0.5]); if (ws.length) to.shake = [...(to.shake || []), ...ws]; } }
        }
      }
      HOOKS.onMount("e040a_heli", { pre: pre40 });
      // figures near the downwash lean into it (up to ≈ 9°, a flutter); riders and the dead lying down are left alone
      HOOKS.onJoints("e040a_wash", (A, st, t, depth, J) => {
        const S = (typeof CUR !== "undefined" && CUR) || null; if (!S || !J || !J.hip || A.ride || !S.objs) return J;
        let best = 0, dir = 0;
        for (const ob of S.objs) { const o = ob.o; if (o.type !== "tandem_heli" || !o.wash || !o._h40) continue; const sp = spin40(o, t), P = pose40(o, t), W = washAt(o, t, P, sp); if (W < 0.05) continue; const cur = A.cur || st; if (!cur || cur.x == null) continue; const Rr = (o.wash.r || 17) * U40 * P.sAt([0, 0, 0]), d = Math.hypot(cur.x - P.g[0], (cur.y - P.g[1]) * 2.5) / Math.max(1, Rr); if (d > 1.6) continue; const k = W * clamp(1.6 - d, 0, 1); if (k > best) { best = k; dir = Math.sign(P.g[0] - cur.x) || 1; } }
        if (best < 0.03 || (st && st.down)) return J;
        const f = (A.cur && A.cur.face) || st.face || 1, ang = dir * f * (10 + 2.5 * Math.sin(t * 9 + (A.key || "").length)) * best;
        return rotJ(J, [0, 0], ang);
      });
      // foley / tools
      function events40(S) {
        const ev = [];
        for (const ob of S.objs || []) {
          const o = ob.o; if (o.type !== "tandem_heli") continue; const P = pose40c(o, 0), x = P.g[0];
          for (const [a, b] of o.run || []) { ev.push({ t: a, kind: "rotor_start", x }); if (b < 1e8) ev.push({ t: b, kind: "rotor_stop", x }); }
          if (!o.run && o.rotor !== false && !o.wreck) ev.push({ t: 0, kind: "rotor_loop", x, until: S.shotDur || 10, alt: P.alt });
          const r = o.ramp; if (r && typeof r === "object" && !Array.isArray(r)) { ev.push({ t: r.at ?? 0, kind: "ramp_motor", x, dur: r.dur ?? 2.2 }); if (r.close != null) ev.push({ t: r.close, kind: "ramp_motor", x, dur: r.dur ?? 2.2 }); }
          else if (Array.isArray(r)) for (let i = 1; i < r.length; i++) if (r[i][1] !== r[i - 1][1]) ev.push({ t: r[i - 1][0], kind: "ramp_motor", x, dur: r[i][0] - r[i - 1][0] });
          if (o.wash) ev.push({ t: 0, kind: "rotor_wash", x, until: S.shotDur || 10 });
          if (o.overload) ev.push({ t: o.overload.at, kind: "rotor_strain", x, dur: o.overload.dur ?? 6 });
          if (o.crash) { ev.push({ t: o.crash.at, kind: "heli_tail_strike", x }); ev.push({ t: o.crash.at + (o.crash.dur ?? 1.25), kind: "heli_impact", x }); }
          if (o.fall) ev.push({ t: o.fall.at, kind: "heli_fall_whine", x, dur: o.fall.dur ?? 3.2 });
        }
        return ev;
      }
      window.H2Stage = window.H2Stage || {};
      H2Stage.E040H = { pose: pose40c, seatPt, rampV, spin: spin40, events: events40, lip: lipStage, SEATS, cam: cam40 };
    }
  }
