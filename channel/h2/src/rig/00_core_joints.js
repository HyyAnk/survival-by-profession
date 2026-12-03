  const NS = "http://www.w3.org/2000/svg", D2R = Math.PI / 180;
  const INK = "#141414";
  const L = { thigh: 23, shin: 23, torso: 30, upper: 15, lower: 14, head: 10 };

  // ---------------------------------------------------------------- utils
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs || {}) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const n2 = (v) => (Math.round(v * 100) / 100).toString();
  const P = (p) => n2(p[0]) + "," + n2(p[1]);
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mul = (a, s) => [a[0] * s, a[1] * s];
  const lerp = (a, b, u) => a + (b - a) * u;
  const lerpP = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  const polar = (len, ang) => [len * Math.sin(ang), len * Math.cos(ang)]; // ang from straight down, + = screen right
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const seg = (t, a, b) => clamp01((t - a) / (b - a));
  const smooth = (u) => u * u * (3 - 2 * u);
  const ell = (cx, cy, rx, ry) => `M${n2(cx - rx)},${n2(cy)} a${n2(rx)},${n2(ry)} 0 1,0 ${n2(2 * rx)},0 a${n2(rx)},${n2(ry)} 0 1,0 ${n2(-2 * rx)},0 Z`;
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function rotP(p, c, ang) { const s = Math.sin(ang), co = Math.cos(ang), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * co - y * s, c[1] + x * s + y * co]; }

  // 2-bone IK: shoulder/hip A → target T. prefer picks the elbow/knee side.
  function ik(A, T, l1, l2, prefer) {
    const dx = T[0] - A[0], dy = T[1] - A[1], dist = Math.hypot(dx, dy) || 0.001;
    const d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, dist));
    const base = Math.atan2(dy, dx), al = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
    const c1 = [A[0] + l1 * Math.cos(base + al), A[1] + l1 * Math.sin(base + al)];
    const c2 = [A[0] + l1 * Math.cos(base - al), A[1] + l1 * Math.sin(base - al)];
    const pick = { fwd: (a, b) => (a[0] > b[0] ? a : b), back: (a, b) => (a[0] < b[0] ? a : b), down: (a, b) => (a[1] > b[1] ? a : b), up: (a, b) => (a[1] < b[1] ? a : b), left: (a, b) => (a[0] < b[0] ? a : b), right: (a, b) => (a[0] > b[0] ? a : b) }[prefer || "down"];
    const mid = pick(c1, c2);
    const end = dist > l1 + l2 ? [A[0] + (dx / dist) * (l1 + l2 - 0.01), A[1] + (dy / dist) * (l1 + l2 - 0.01)] : T;
    return [mid, end];
  }

  // motion 25 (2026-11-21, depth gait in 3-D): limbs of a front / back figure solved in 3-D and projected onto the screen, so a knee
  // or an elbow bends TOWARD / AWAY FROM the camera (foreshortened) instead of out to the side. z = the body's forward direction;
  // the camera looks down a little, so a point nearer the camera sits lower on the screen (TILT25 × its depth toward the camera).
  // leg { ik3: [x, y, z] (the foot), pole?: [x, y, z] (where the knee points; default forward, a touch outward), toe?: [dx, dy] }
  // arm { fk3: [swing (deg, + = forward), abduction (deg, out to the side), elbow bend (deg, forward), forearm in (deg, toward the
  //       middle; default 0)] }. Only poses that use these fields (H2.depthWalk3) — every older pose draws exactly as before.
  const TILT25 = 0.2;
  const prj25 = (q, zc) => [q[0], q[1] + TILT25 * q[2] * zc];
  function ik3leg(H, T, l1, l2, pole, zc) {
    const A = [H[0], H[1], 0], d = [T[0] - A[0], T[1] - A[1], T[2] - A[2]], dist = Math.hypot(d[0], d[1], d[2]) || 0.001;
    const dd = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, dist)), ax = [d[0] / dist, d[1] / dist, d[2] / dist];
    const pd = pole[0] * ax[0] + pole[1] * ax[1] + pole[2] * ax[2];
    let pp = [pole[0] - ax[0] * pd, pole[1] - ax[1] * pd, pole[2] - ax[2] * pd]; const pl = Math.hypot(pp[0], pp[1], pp[2]) || 1; pp = pp.map((v) => v / pl);
    const ca = Math.max(-1, Math.min(1, (l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd))), sa = Math.sqrt(1 - ca * ca);
    const K = [0, 1, 2].map((j) => A[j] + ax[j] * l1 * ca + pp[j] * l1 * sa), F = [0, 1, 2].map((j) => A[j] + ax[j] * dd);
    return [prj25(K, zc), prj25(F, zc)];
  }
  function fk3arm(S, f, out, zc) {
    const sw = f[0] * D2R, ab = (f[1] || 0) * D2R, e = (f[2] || 0) * D2R, ab2 = ab - (f[3] || 0) * D2R;
    const u = [out * Math.sin(ab), Math.cos(ab) * Math.cos(sw), Math.cos(ab) * Math.sin(sw)];
    const v = [out * Math.sin(ab2), Math.cos(ab2) * Math.cos(sw + e), Math.cos(ab2) * Math.sin(sw + e)];
    const E = [S[0] + L.upper * u[0], S[1] + L.upper * u[1], L.upper * u[2]], Hd = [E[0] + L.lower * v[0], E[1] + L.lower * v[1], E[2] + L.lower * v[2]];
    return [prj25(E, zc), prj25(Hd, zc)];
  }

  // ---------------------------------------------------------------- pose → joints
  const DEF_LEGS = [{ a: 5, k: 2 }, { a: -4, k: 1 }];
  const DEF_ARMS = [{ a: 8, e: 8 }, { a: -6, e: 10 }];
  let H2_BACKAIM = null; // H2-E031 engine pass 2A: { joints(J, p), blend(A, B, J, u) } — a gun aimed in BACK view (set in the pass-2A block)
  let H2_A2DRAW = null; // H2-E031 engine pass 2A: per-frame draw hook (head yaw of the shake_head cycle); no-op on figures that do not use it
  let H2_SEAT54 = null; // motion 54 (99zo_e041B_seat.js): { on(), conv(p) } — a seated pose seen front / back gets depth legs
  function joints(p) {
    if (H2_SEAT54 && p.view && p.view !== "side" && (p.bob || 0) >= 10 && !p.seat54 && H2_SEAT54.on()) p = H2_SEAT54.conv(p);
    if (p.lefty && p.arms && p.view && p.view !== "side") p = { ...p, arms: [p.arms[1], p.arms[0]] }; // H2-E026 sword kit: a left-handed front / back pose (the sword arm swaps; swordJoints)
    const view = p.view || "side", side = view === "side";
    const hip = [p.hipX || 0, -(L.thigh + L.shin) + (p.bob || 0)];
    const a = ((side ? p.lean || 0 : 0) + (p.sway || 0)) * D2R;
    const up = [Math.sin(a), -Math.cos(a)];
    const neck = add(hip, mul(up, L.torso)), sh = add(hip, mul(up, L.torso - 3));
    const J = { view, hip, neck, sh, up, knee: [], foot: [], toe: [], elbow: [], hand: [], air: !!p.air }; // air: off the ground (no shadow)
    (p.legs || DEF_LEGS).forEach((lg, i) => {
      const out = i === 0 ? -1 : 1, sg = side ? 1 : out;
      let k, ft;
      if (lg.ik3) [k, ft] = ik3leg(hip, lg.ik3, L.thigh, L.shin, lg.pole || [out * 0.12, 0, 1], view === "back" ? -1 : 1); // motion 25
      else if (lg.ik) [k, ft] = ik(hip, lg.ik, L.thigh, L.shin, lg.bend || (side ? "fwd" : out < 0 ? "left" : "right"));
      else { k = add(hip, polar(L.thigh, sg * lg.a * D2R)); ft = add(k, polar(L.shin, sg * (lg.a - (lg.k || 0)) * D2R)); }
      J.knee.push(k); J.foot.push(ft); J.toe.push(lg.toe ? [ft[0] + out * lg.toe[0], ft[1] + lg.toe[1]] : side ? [ft[0] + 4.2, ft[1]] : [ft[0] + out * 3, ft[1]]);
    });
    (p.arms || DEF_ARMS).forEach((ar, i) => {
      const out = i === 0 ? -1 : 1, sg = side ? 1 : out;
      let e, h;
      if (ar.fk3 && !side) [e, h] = fk3arm(sh, ar.fk3, out, view === "back" ? -1 : 1); // motion 25
      else if (ar.ik3 && !side) [e, h] = ik3leg(sh, ar.ik3, L.upper, L.lower, ar.pole || [out * 0.7, 0.6, -0.4], view === "back" ? -1 : 1); // motion 25 carry: the hand at a 3-D point, the elbow down / out / back
      else if (ar.ik) [e, h] = ik(sh, ar.ik, L.upper, L.lower, side ? (ar.elbow || "down") : out < 0 ? "left" : "right");
      else { e = add(sh, polar(L.upper, sg * ar.a * D2R)); h = add(e, polar(L.lower, sg * (ar.a + (ar.e || 0)) * D2R)); }
      J.elbow.push(e); J.hand.push(h);
    });
    // COMBAT (H2-E021): a two-handed gun. `gunHold: "ready"|"port"|"low"` puts the trigger hand (arm 1) at the chest, a fixed
    // place relative to the shoulder (stage.js sets it when a gun is held in a pose that does not aim); `aim` (deg, 0 = level
    // forward, + = muzzle down, 180 = pointing back) is the gun's angle about the trigger hand; the support hand (arm 0) then
    // lands ON the gun: `grip2` = a point in gun units ([along, across], default [15, -2] = under the handguard) | false (arm 0
    // keeps its pose arm: a reload, one hand free). Gun props (PROPS gun family) read J.aim; J.mag / J.magOut drive a reload.
    if (p.gunHold) {
      const G = GUN_HOLD[p.gunHold] || GUN_HOLD.ready, t1 = add(J.sh, G.h);
      const [e, h] = ik(J.sh, t1, L.upper, L.lower, "down"); J.elbow[1] = e; J.hand[1] = h;
      if (p.aim == null) p = { ...p, aim: G.aim };
    }
    if (p.aim != null) {
      J.aim = p.aim;
      const g2 = p.grip2 === undefined ? [15, -2] : p.grip2;
      if (g2) {
        const g = typeof g2 === "number" ? [g2, -2] : g2, ar = p.aim * D2R, h1 = J.hand[1];
        const T = [h1[0] + g[0] * Math.cos(ar) - g[1] * Math.sin(ar), h1[1] + g[0] * Math.sin(ar) + g[1] * Math.cos(ar)];
        const [e, h] = ik(J.sh, T, L.upper, L.lower, side ? p.elbow2 || "down" : "left"); J.elbow[0] = e; J.hand[0] = h;
      }
      if (p.mag) J.mag = true;
      if (p.magOut) J.magOut = true;
      if (p.shell) J.shell = true; // H2-E033 pass 2F hook: a shotgun shell in the support hand (cycle reload kind "shells")
    }
    J.head = { c: add(neck, mul(up, L.head * 0.95)), ang: (a / D2R) * 0.5 + (p.ht || 0) };
    if (H2_BACKAIM && view === "back" && ((p.aim != null && !p.gunHold) || p.gunAim1)) H2_BACKAIM.joints(J, p); // H2-E031 pass 2A: arms forward out of sight, the gun into depth
    if (p.hyaw) { J.head.yaw = p.hyaw; J.head.yawV = p.hyawV || 0; } // H2-E031 pass 2A: head yaw (shake_head cycle), drawn by H2_A2DRAW
    if (p.armFront != null) { J.front = p.armFront; if (p.finger) J.finger = p.finger; } // H2-E037 pass C: an arm drawn over the head (shush)
    if (p.crank) J.crank = p.crank; // H2-E011: the crank cycle's handle geometry (axis T, socket S, grip G) for the points_crank prop
    if (p.rot) {
      const c = p.pivot || [0, 0], r = p.rot * D2R, R = (q) => rotP(q, c, r);
      for (const k of ["hip", "neck", "sh"]) J[k] = R(J[k]);
      for (const k of ["knee", "foot", "toe", "elbow", "hand"]) J[k] = J[k].map(R);
      J.head.c = R(J.head.c); J.head.ang += p.rot; J.up = rotP(J.up, [0, 0], r);
      if (J.aim != null) J.aim += p.rot;
    }
    // ground-fight kit: `squashY: k` (+ `squashAt: [x, y]`, default the feet) foreshortens the figure along the screen's
    // vertical — a body lying along the depth (toward / away from the camera) seen from the side camera. The head stays round.
    if (p.squashY) {
      const c = p.squashAt || [0, 0], k = p.squashY, Q = (q) => [q[0], c[1] + (q[1] - c[1]) * k];
      for (const key of ["hip", "neck", "sh"]) J[key] = Q(J[key]);
      for (const key of ["knee", "foot", "toe", "elbow", "hand"]) J[key] = J[key].map(Q);
      J.head.c = Q(J.head.c); J.squash = k;
    }
    if (p.bow) J.bow = { ...p.bow, aim: p.bow.aim != null ? p.bow.aim + (p.rot || 0) : undefined, hand: p.bow.hand != null ? p.bow.hand + (p.rot || 0) : undefined }; // H2-E024 archery
    if (p.lift) { const dy = -p.lift, S = (q) => [q[0], q[1] + dy]; for (const k of ["hip", "neck", "sh"]) J[k] = S(J[k]); for (const k of ["knee", "foot", "toe", "elbow", "hand"]) J[k] = J[k].map(S); J.head.c = S(J.head.c); }
    if (p.sword || p.lefty) swordJoints(J, p); // H2-E026 sword kit: the blade angle, the second fist on the grip
    if (p.cqb) J.cqb = cqbJoints(p); // H2-E029 CQB kit: per-hand blade angles, the club, the striking hand
    if (p.pend != null) J.pend = p.pend; if (p.pslide != null) J.pslide = p.pslide; if (p.pcarry) J.pcarry = p.pcarry; // H2-E020 v05: light_pole — which end leads, the pole slid through the hands
    if (p.seat54) J.seat54 = 1; // motion 54: seated, seen front / back (the lap belt reads it)
    return J;
  }
  // ---- natural-motion pass (2026-11-06): blendJ keeps the bones their length. The old blend slid every joint along a straight
  // line, so an arm swinging past the shoulder shrank to ~45 % mid-blend (stand → swing_wind) and a leg to ~89 % (stand → kneel).
  // Now the torso turns about the hip, each limb segment turns about its parent (shortest arc), a foot planted in BOTH poses
  // slides along the floor on IK (no lift, no sink). `u` may be a number (all parts together, as before) or the per-part
  // timing { legs, body, arms, head } that stage.js uses for overlapping action (the body leads, the arms trail, the head last);
  // the parts other than the legs may run slightly outside 0..1 (anticipation before, follow-through after).
  // Weapon kits (aim / sword / CQB / bow / crank / lefty): the arms keep the old straight blend, carried along by the new
  // shoulder, so the hands keep exactly the same relation to the gun / grip / string as before.
  const wrapA = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a <= -Math.PI) a += 2 * Math.PI; return a; };
  const angP = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]);
  const lenP = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  const dirA = (a, l) => [Math.cos(a) * l, Math.sin(a) * l];
  const PLANT_Y = -2.5; // a foot below this (figure units, ground = 0) in both poses counts as planted
  // opts.steps (motion 3, 2026-11-07): a foot planted in both poses that has to travel > STEP_MIN units STEPS there — it lifts on
  // an arc instead of skating across the floor (stand → lunge skated 14 + 21 units). Two such feet step in turn (the one with
  // further to go first), each lifting ≤ 7 units; a foot that moves less slides as before.
  const STEP_MIN = 4;
  function blendJ2(A, B, u, opts) {
    const per = u && typeof u === "object";
    if (!per) { if (u <= 0) return A; if (u >= 1) return B; }
    const uL = per ? clamp01(u.legs) : u, uB = per ? u.body : u, uA = per ? u.arms : u, uH = per ? u.head : u;
    const um = per ? uB : u; // the switch point for discrete things (view, air, kit flags)
    const J = { view: um < 0.5 ? A.view : B.view, air: um < 0.5 ? A.air : B.air };
    // torso: the hip slides (it is the root), the spine turns about it
    J.hip = lerpP(A.hip, B.hip, uL);
    const tA = Math.atan2(A.up[1], A.up[0]), tB = tA + wrapA(Math.atan2(B.up[1], B.up[0]) - tA), th = lerp(tA, tB, uB);
    J.up = [Math.cos(th), Math.sin(th)];
    const offT = (k, uu) => { // a torso point (neck, shoulder): its angle off the spine and its distance from the hip
      const ra = wrapA(angP(A.hip, A[k]) - tA), rb = ra + wrapA(wrapA(angP(B.hip, B[k]) - tB) - ra);
      return add(J.hip, dirA(th + lerp(ra, rb, uu), lerp(lenP(A.hip, A[k]), lenP(B.hip, B[k]), uu)));
    };
    J.neck = offT("neck", uB); J.sh = offT("sh", uB);
    // a two-segment chain from root R: the upper segment turns relative to the spine, the lower relative to the upper
    const chain = (rootJ, rA, rB, mk, ek, i, uu) => {
      const a1A = angP(rA, A[mk][i]), a1B = angP(rB, B[mk][i]);
      const r1a = wrapA(a1A - tA), r1b = r1a + wrapA(wrapA(a1B - tB) - r1a), a1 = th + lerp(r1a, r1b, uu);
      const m = add(rootJ, dirA(a1, lerp(lenP(rA, A[mk][i]), lenP(rB, B[mk][i]), uu)));
      const r2a = wrapA(angP(A[mk][i], A[ek][i]) - a1A), r2b = wrapA(angP(B[mk][i], B[ek][i]) - a1B); // a joint bends, never wraps
      const e = add(m, dirA(a1 + lerp(r2a, r2b, uu), lerp(lenP(A[mk][i], A[ek][i]), lenP(B[mk][i], B[ek][i]), uu)));
      return [m, e];
    };
    J.knee = []; J.foot = []; J.toe = [];
    const planted = A.knee.map((_, i) => A.foot[i][1] > PLANT_Y && B.foot[i][1] > PLANT_Y);
    const travel = A.knee.map((_, i) => lenP(A.foot[i], B.foot[i]));
    const stepper = A.knee.map((_, i) => !!(opts && opts.steps) && planted[i] && travel[i] > STEP_MIN);
    const both = stepper[0] && stepper[1], first = travel[0] >= travel[1] ? 0 : 1;
    for (let i = 0; i < A.knee.length; i++) {
      let [k, f] = chain(J.hip, A.hip, B.hip, "knee", "foot", i, uL);
      if (planted[i]) { // planted in both: the foot slides on the floor (or steps: opts.steps), the knee follows (IK)
        let uf = uL, lift = 0;
        if (stepper[i]) { const [w0, w1] = !both ? [0, 1] : i === first ? [0, 0.6] : [0.4, 1]; uf = smooth(clamp01((uL - w0) / (w1 - w0))); lift = Math.min(7, 0.35 * travel[i]) * Math.sin(Math.PI * uf); }
        const T0 = lerpP(A.foot[i], B.foot[i], uf), T = [T0[0], T0[1] - lift], l1 = lerp(lenP(A.hip, A.knee[i]), lenP(B.hip, B.knee[i]), uL), l2 = lerp(lenP(A.knee[i], A.foot[i]), lenP(B.knee[i], B.foot[i]), uL);
        const dx = T[0] - J.hip[0], dy = T[1] - J.hip[1], dist = Math.hypot(dx, dy) || 0.001, d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, dist));
        const base = Math.atan2(dy, dx), al = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
        const c1 = add(J.hip, dirA(base + al, l1)), c2 = add(J.hip, dirA(base - al, l1));
        k = lenP(c1, k) < lenP(c2, k) ? c1 : c2; f = add(J.hip, dirA(base, d));
      }
      J.knee.push(k); J.foot.push(f); J.toe.push(add(f, lerpP(sub(A.toe[i], A.foot[i]), sub(B.toe[i], B.foot[i]), uL)));
    }
    const kit = A.aim != null || B.aim != null || A.sw || B.sw || A.cqb || B.cqb || A.bow || B.bow || A.crank || B.crank || A.lefty || B.lefty;
    J.elbow = []; J.hand = [];
    for (let i = 0; i < A.elbow.length; i++) {
      if (kit) { // weapon kits: the hands travel the old straight path (carried by the new shoulder: hand-to-gun geometry
        // unchanged); the elbow is solved by IK at the arm's real length (it bends instead of the arm shrinking)
        const sh0 = lerpP(A.sh, B.sh, uA), T = add(J.sh, sub(lerpP(A.hand[i], B.hand[i], uA), sh0)), E0 = add(J.sh, sub(lerpP(A.elbow[i], B.elbow[i], uA), sh0));
        const l1 = lerp(lenP(A.sh, A.elbow[i]), lenP(B.sh, B.elbow[i]), uA), l2 = lerp(lenP(A.elbow[i], A.hand[i]), lenP(B.elbow[i], B.hand[i]), uA);
        const dx = T[0] - J.sh[0], dy = T[1] - J.sh[1], dist = Math.hypot(dx, dy) || 0.001, d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, dist));
        const base = Math.atan2(dy, dx), al = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
        const c1 = add(J.sh, dirA(base + al, l1)), c2 = add(J.sh, dirA(base - al, l1));
        J.elbow.push(lenP(c1, E0) < lenP(c2, E0) ? c1 : c2); J.hand.push(add(J.sh, dirA(base, d))); // = T whenever T is within reach
      } else { const [e, h] = chain(J.sh, A.sh, B.sh, "elbow", "hand", i, uA); J.elbow.push(e); J.hand.push(h); }
    }
    { // the head rides on the neck: its offset turns with the spine, its tilt blends on its own (last) timing
      const ra = wrapA(angP(A.neck, A.head.c) - tA), rb = ra + wrapA(wrapA(angP(B.neck, B.head.c) - tB) - ra);
      J.head = { c: add(J.neck, dirA(th + lerp(ra, rb, uH), lerp(lenP(A.neck, A.head.c), lenP(B.neck, B.head.c), uH))), ang: lerp(A.head.ang, B.head.ang, uH) };
    }
    return blendKits(A, B, J, per ? (kit ? clamp01(uA) : clamp01(uB)) : u); // the kits blend on one value (the arms' when they hold a weapon)
  }
  // the old blend (motion 1): every joint slides on a straight line — episodes without `cast.json → motion: 2` keep it, so every
  // shot already built renders the same frames (engine passes are additive: pipeline/h2/regress.mjs)
  function blendJ(A, B, u) {
    if (u <= 0) return A; if (u >= 1) return B;
    const J = { view: u < 0.5 ? A.view : B.view, up: lerpP(A.up, B.up, u), air: u < 0.5 ? A.air : B.air };
    for (const k of ["hip", "neck", "sh"]) J[k] = lerpP(A[k], B[k], u);
    for (const k of ["knee", "foot", "toe", "elbow", "hand"]) J[k] = A[k].map((q, i) => lerpP(q, B[k][i], u));
    J.head = { c: lerpP(A.head.c, B.head.c, u), ang: lerp(A.head.ang, B.head.ang, u) };
    return blendKits(A, B, J, u);
  }
  function blendKits(A, B, J, u) {
    // COMBAT: a held gun turns smoothly between an aim and the forearm it otherwise follows (no flip mid-blend)
    if (A.aim != null || B.aim != null) {
      const fa = (X) => (X.aim != null ? X.aim : Math.atan2(X.hand[1][1] - X.elbow[1][1], X.hand[1][0] - X.elbow[1][0]) / D2R);
      let a0 = fa(A), a1 = fa(B); while (a1 - a0 > 180) a1 -= 360; while (a0 - a1 > 180) a1 += 360;
      J.aim = lerp(a0, a1, u);
    }
    const W = u < 0.5 ? A : B; if (W.mag) J.mag = true; if (W.magOut) J.magOut = true;
    // H2-E024: a bow's draw / aim blend between poses (the nocked arrow and an arrow in the hand switch at the middle)
    if (A.bow || B.bow) { const a = A.bow || {}, b = B.bow || {}; J.bow = { aim: a.aim != null && b.aim != null ? lerp(a.aim, b.aim, u) : (u < 0.5 ? a.aim : b.aim), draw: lerp(a.draw || 0, b.draw || 0, u), block: lerp(a.block || 0, b.block || 0, u), cant: lerp(a.cant || 0, b.cant || 0, u), arrow: u < 0.5 ? !!a.arrow : !!b.arrow, hand: u < 0.5 ? a.hand : b.hand, ...(a.view3 || b.view3 ? { view3: u < 0.5 ? a.view3 : b.view3 } : {}) }; } // archery 2026-11-23: the bow seen from behind / in front survives a blend
    if (A.sw || B.sw || A.lefty || B.lefty) swordBlend(A, B, J, u); // H2-E026 sword kit
    if (A.cqb || B.cqb) J.cqb = cqbBlend(A.cqb, B.cqb, u); // H2-E029 CQB kit
    if (A.pend != null || B.pend != null) J.pend = lerp(A.pend || 0, B.pend || 0, u); // H2-E020 v05: light_pole end turn-round
    if (A.pslide != null || B.pslide != null) J.pslide = lerp(A.pslide || 0, B.pslide || 0, u);
    if (A.pcarry || B.pcarry) { const pc = (u < 0.5 ? A : B).pcarry; if (pc) J.pcarry = pc; }
    if (A.backAim || B.backAim || A.head.yaw || B.head.yaw) H2_BACKAIM.blend(A, B, J, u); // H2-E031 pass 2A: the back-view gun aim / head yaw carried through a blend
    if (A.front != null || B.front != null) { J.front = B.front ?? A.front; const fg = B.front != null ? B.finger : A.finger; if (fg) J.finger = B.finger && A.finger ? [lerp(A.finger[0], B.finger[0], u), lerp(A.finger[1], B.finger[1], u)] : fg; } // H2-E037 pass C: the arm stays over the head while it blends in / out
    return J;
  }
