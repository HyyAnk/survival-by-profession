  // ================================================================ SADDLE COMBAT — motion 52 (2026-12-01) — guide/saddle-combat.md
  // Owner 2026-12-01: "làm engine chiến đấu trên yên xe" — fighting from the seat of a two-wheeler (motion 27 kinds: motorbike, dirt_bike,
  // police_bike, scooter, bicycle). Before: only `ride_shoot` (a one-hand pistol) and `ride_kick`; a `strike` / a crossbow `shoot` written on a
  // rider made him STAND UP on the machine (full-body poses), a long gun was held like a pistol, a weapon in the bar hand stuck out forward.
  // Now the legs stay on the pegs and the machine's own riding pose runs on (pedalling, foot down, tilt); only the upper body fights:
  //   · blows from the seat — step `ride_strike: { target | targets, kind?, pt?, weight?, tempo?, exact?, window?, miss?, kill?, down?, getup?,
  //     hands?, hit? }` and every plain `strike` / `combo` written on a rider inside its ride: the engine finds the CONTACT TIME (the moment
  //     the machine brings the weapon's striking point onto the head, nearest the written t; `targets` = one blow each as the machine passes
  //     them), aims the arm so the weapon lies on the head at that frame, winds up, swings in 2–3 frames, follows through, and returns to the
  //     bars / the carry. Kinds: over (overhand, the default), under (a rising cut, weapons ≤ 32 units), back (at one already passed), thrust,
  //     lance (a long shaft couched under the arm: the machine's speed does the work). Head blows kill, body blows knock down (`getup`).
  //   · long guns from the seat — `ride_shoot` / a `gunfire` whose actor rides: the pillion (and a driver who has stopped) shoulders the gun
  //     in BOTH hands in the front arc, a driver on the move fires it one-armed; the bore follows the target's head every frame; recoil.
  //   · the crossbow — `shoot` (or `ride_shoot`) with a crossbow in hand: aimed like the long gun, the bolt leaves the real muzzle; `span` in
  //     the saddle (nose down on the thigh, the free hand cranks). A bow: the `shoot` beats ride the arm layers (archery's `move`).
  //   · the carry — a long weapon in hand 1 while riding rests on the shoulder (bat, bar, blade, axe), couched under the arm (staff, fork,
  //     spear), across the lap (driver's long gun / crossbow) or at port arms in both hands (the pillion's long gun).
  // Gate: S.m52 (cast / stage motion >= 52). Hooks: mount pre `saddle52` (registered last = runs first: renames the rider's steps before the
  // motion-27 pass reads them), mount post `saddle52` (after motion 27 set ride / rideOn: plans, gunfire / arrow objects, the targets' hits),
  // joints hook `saddle52` (the upper body, every frame, pure in t). `H2Stage.SADDLE` (summary / events / jointsAt) for the gates and foley.
  let H2_SADDLE = null;
  {
    const hidQ = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
    const LU = H.L.upper, LL = H.L.lower;
    const smQ = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
    const angQ = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]) / D2R;
    const wrapQ = (d) => { while (d > 180) d -= 360; while (d <= -180) d += 360; return d; };
    const mixA = (a, b, u) => a + wrapQ(b - a) * u;
    const posMod = (d) => ((d % 360) + 360) % 360;
    const rotQ = (p, c, deg) => { const r = deg * D2R, co = Math.cos(r), si = Math.sin(r), dx = p[0] - c[0], dy = p[1] - c[1]; return [c[0] + dx * co - dy * si, c[1] + dx * si + dy * co]; };
    const typeQ = (p) => (p ? (typeof p === "string" ? p : p.type) : null);
    const heldQ = (A, T) => { let p = A.prop ?? null; for (const s of A.do || []) { if (s.t > T) break; if (s.prop !== undefined) p = s.prop; } return typeof p === "string" ? { type: p } : p; };
    const GUNQ = H.GUN || {};
    const isLongQ = (ty) => !!(ty && GUNQ[ty] && GUNQ[ty].kind !== "pistol");
    const isBoltQ = (ty) => !!(ty && GUNQ[ty] && GUNQ[ty].kind === "bolt");
    const isBowQ = (ty) => !!(ty && H.ARCH && H.ARCH.BOWS && H.ARCH.BOWS[ty]);
    // a hand weapon's family + length (rig units from the hand to its end): the fight matrix's table, else any melee prop = a 30-unit bar
    const meleeQ = (ty) => {
      if (!ty || GUNQ[ty] || isBowQ(ty)) return null;
      const w = H.MATRIX && H.MATRIX.WEAPON ? H.MATRIX.WEAPON[ty] : null;
      if (w && w.fam !== "longgun" && w.len > 0) return { fam: w.fam, len: w.len };
      return H.isMelee && H.isMelee(ty) ? { fam: "bar", len: 30 } : null;
    };
    const LONG_SHAFT = (M) => !!M && (M.fam === "staff" || M.fam === "point" || M.len >= 56);

    // ---------------- the rider's own frame at t (pure): the seat point = the figure's hip, the scale, the facing, the machine's tilt
    function frameQ(A, t) {
      const C = A._sdFc;
      if (C && C.t === t) return C.F;
      let F = null;
      const R = A._sdHorse && !A._ride13 ? horseSpot(A, t) : rideSpot13(A, t);
      if (R && !R.thrown && !R.tween && Number.isFinite(R.x) && Number.isFinite(R.y) && R.s > 0) {
        let P = R.pose;
        try { P = poseOf(P); } catch (e) { P = null; }
        if (P) F = { x: R.x, y: R.y, hs: R.s * (A.spec.height || 1), f: R.face || 1, rot: R.rot || 0, P, side: !(P.view && P.view !== "side"), posed: !!R.posed };
      }
      hidQ(A, "_sdFc", { t, F });
      return F;
    }
    // on horseback (animals pass, 99j): the saddle point from the horse's own state and gait pose — pure in t. `tween` = climbing on / off,
    // `posed` = the planner posed the rider by hand (a composite of the ride legs + its pose): the kit keeps out
    function horseSpot(A, t) {
      const S = A._sdS, M = A._mt39;
      if (!S || !M || !H2_ANIM39) return null;
      if (!M.wins.some(([a, b]) => t >= a && t < b)) return null;
      const c = { x: NaN, y: NaN };
      try { H2_ANIM39.ride(S, A, c, t); } catch (e) { return null; }
      const tween = M.up.some((u) => t >= u.t && t < u.t + u.dur) || M.down.some((d) => t >= d.t && t < d.t + d.dur);
      return { x: c.x, y: c.y, s: c.rideS, face: c.face, pose: typeof c.pose === "string" ? c.pose : "ride_horse", rot: c.rideRot || 0, thrown: false, tween, posed: typeof c.pose !== "string" };
    }
    // the ground line under the rider (stage y): the machine's own point / the horse's feet — which side of it a struck body is thrown to
    const groundYQ = (A, t) => { const P = A._sd52; try { if (P && P.horse) { const Hh = A._sdS && A._sdS.actors[P.horse]; return Hh ? posBefore(Hh, t)[1] : NaN; } return P && P.o ? tractorAt(P.o, t)[1] : NaN; } catch (e) { return NaN; } };
    const toFig = (F, w) => { const v = F.rot ? rotQ(w, [F.x, F.y], -F.rot) : w; return [((v[0] - F.x) * F.f) / F.hs, (v[1] - F.y) / F.hs]; };
    const toWorld = (F, q) => { const w = [F.x + F.f * q[0] * F.hs, F.y + q[1] * F.hs]; return F.rot ? rotQ(w, [F.x, F.y], F.rot) : w; };
    // a pose step written inside this ride = the planner poses the rider by hand: the kit keeps out (as tw27Rider does)
    const posedQ = (A, t) => { if (A._sdHorse) { const F = frameQ(A, t); return !F || F.posed; } const w0 = (A.rideOn || [[0, 1e9]]).find(([a, b]) => t >= a && t < b), ws = w0 ? w0[0] : 0; return (A.do || []).some((q) => q.pose && q.t <= t && q.t >= ws - 1e-6); };
    // where a target is at T (stage px): an actor's body point (head by default) on the aim code's own model, or a written point
    const isCM = (g) => !!g && typeof g === "object" && !Array.isArray(g) && g.c != null;
    const labQ = (g) => (Array.isArray(g) ? "the point" : isCM(g) ? `crowd ${g.c} #${g.i}` : String(g));
    let ZJ0 = null;
    function tgtQ(S, g, T, pt) {
      if (Array.isArray(g)) return [g[0], g[1]];
      if (isCM(g)) { // one of a crowd: where the crowd's own clock puts it
        const cw = S.crowds[g.c], m = cw && cw.m[g.i];
        if (!m) return null;
        try { const C = cw.C, p = crowdState(C, m, crowdClock(C, T)), ms = scaleAt(S.plate, p.y, p.x, C.ground) * (C.scale || 1), f = p.dir || m.face || 1, q = bodyPt((ZJ0 ||= joints(POSE.z_stand())), pt || "head"); return Number.isFinite(p.x) && Number.isFinite(p.y) ? [p.x + f * q[0] * ms, p.y + q[1] * ms, ms] : null; } catch (e) { return null; }
      }
      const B = typeof g === "string" ? S.actors[g] : null;
      if (!B) return null;
      try {
        const [bx, by] = posBefore(B, T), hb = aimHs(S, B, T, bx, by), fb = faceBefore(B, T), kn = knockAt(S, B, T);
        const q = bodyPt(kn && kn.J ? kn.J : joints(poseOf(poseBefore(B, T))), pt || "head");
        let tx = bx + fb * q[0] * hb + (kn ? kn.dx : 0), ty = by + q[1] * hb;
        const wh = woHead(B, T); if (wh) { tx = wh[0]; ty = wh[1]; }
        ty += emergeOff(B, T, 100 * (B.spec.height || 1) * hb);
        return Number.isFinite(tx) && Number.isFinite(ty) ? [tx, ty, hb / (B.spec.height || 1)] : null; // [2] = its ground scale (the depth it stands at)
      } catch (e) { return null; }
    }

    // ---------------- arms: two bones from the shoulder (angles in the figure frame: 0 = forward, 90 = down, -90 = up, 180 = back)
    function ik2(s0, T, low) {
      const dx = T[0] - s0[0], dy = T[1] - s0[1], d = Math.hypot(dx, dy) || 1e-6, dd = clamp(d, Math.abs(LU - LL) + 0.01, LU + LL - 0.01), ux = dx / d, uy = dy / d;
      const a = (LU * LU + dd * dd - LL * LL) / (2 * dd), h = Math.sqrt(Math.max(0, LU * LU - a * a)), mx = s0[0] + ux * a, my = s0[1] + uy * a;
      const e1 = [mx - uy * h, my + ux * h], e2 = [mx + uy * h, my - ux * h], e = (e1[1] >= e2[1]) === (low !== false) ? e1 : e2;
      return [e, [s0[0] + ux * dd, s0[1] + uy * dd]];
    }
    const armUF = (sh, U, F) => { const e = [sh[0] + LU * Math.cos(U * D2R), sh[1] + LU * Math.sin(U * D2R)]; return [e, [e[0] + LL * Math.cos(F * D2R), e[1] + LL * Math.sin(F * D2R)]]; };
    const ufOf = (sh, e, h) => ({ U: angQ(sh, e), F: angQ(e, h) });
    // the arm that lays the weapon's striking point (`hit` units past the hand, along the forearm) on Q; short > 0 = out of reach by that much
    function contactUF(sh, Q, hit) {
      const d = Math.hypot(Q[0] - sh[0], Q[1] - sh[1]) || 1e-6, r2 = LL + hit, ux = (Q[0] - sh[0]) / d, uy = (Q[1] - sh[1]) / d;
      if (d >= LU + r2 - 0.2) { const a = Math.atan2(uy, ux) / D2R; return { U: a, F: a, short: d - (LU + r2) }; }
      if (d <= Math.abs(r2 - LU) + 0.2) return null; // too close for this striking point: the caller chokes up on the weapon
      const a = (LU * LU + d * d - r2 * r2) / (2 * d), h = Math.sqrt(Math.max(0, LU * LU - a * a)), mx = sh[0] + ux * a, my = sh[1] + uy * a;
      const e1 = [mx - uy * h, my + ux * h], e2 = [mx + uy * h, my - ux * h], e = e1[1] >= e2[1] ? e1 : e2; // the elbow under the line
      return { U: angQ(sh, e), F: angQ(e, Q), short: 0 };
    }

    // ---------------- the carry: what the weapon arm does when it is not fighting (side view)
    function restQ(P, Jb, ty) {
      if (!ty || isBowQ(ty)) return null;
      if (GUNQ[ty]) {
        if (GUNQ[ty].kind === "pistol") return null; // a pistol stays in the hand on the bar (motion 27)
        if (P.pil) { const [e, h] = ik2(Jb.sh, [Jb.sh[0] + 5.5, Jb.sh[1] + 10], true); return { uf1: ufOf(Jb.sh, e, h), aim: -52, two: true }; } // port arms, muzzle up over the driver's shoulder
        const [e, h] = ik2(Jb.sh, [Jb.hip[0] + 9, Jb.hip[1] - 9], true); // across the lap / the tank, muzzle a little up
        return { uf1: ufOf(Jb.sh, e, h), aim: -14, two: false };
      }
      const M = meleeQ(ty);
      if (!M || M.len < 16) return null; // a knife stays in the hand on the bar
      if (LONG_SHAFT(M)) return { uf1: { U: 98, F: -5 } }; // couched: a long shaft level under the arm
      return { uf1: { U: 42, F: -118 } }; // on the shoulder, the end up and back
    }

    // ---------------- blows: the weapon arm through wind-up → swing → contact → follow-through → back (angles unwrapped along the swing)
    const KIND_LEAN = { over: [-7, 7, 9], under: [5, -3, -7], back: [3, -9, -11], thrust: [-4, 8, 8], lance: [5, 6, 2], punch: [-5, 8, 6] };
    function blowArm(b, t, rest) {
      const mix = (A, B, u) => ({ U: mixA(A.U, B.U, u), F: mixA(A.F, B.F, u) }), lin = (A, B, u) => ({ U: A.U + (B.U - A.U) * u, F: A.F + (B.F - A.F) * u });
      const Wd = { U: b.Uw, F: b.Fw }, W2 = { U: b.Uw - b.sense * 5, F: b.Fw - b.sense * 8 }, C = { U: b.Uc, F: b.Fc }, Fo = { U: b.Uf, F: b.Ff };
      if (t < b.tb) { const u = smQ((t - b.ta) / Math.max(1e-6, b.tb - b.ta)); return { ...mix(rest, Wd, u), lean: b.lw * u }; }
      if (t < b.ts) { const u = (t - b.tb) / Math.max(1e-6, b.ts - b.tb); return { ...lin(Wd, W2, u), lean: b.lw }; } // a little more pull-back: anticipation
      if (t < b.tc) { const u = (t - b.ts) / Math.max(1e-6, b.tc - b.ts), e = u * u; return { ...lin(W2, C, e), lean: b.lw + (b.lc - b.lw) * e }; }
      if (t < b.tf) { const u = (t - b.tc) / Math.max(1e-6, b.tf - b.tc), e = 1 - (1 - u) * (1 - u); return { ...lin(C, Fo, e), lean: b.lc + (b.lf - b.lc) * e }; }
      if (t < b.th) return { ...Fo, lean: b.lf };
      const u = smQ((t - b.th) / Math.max(1e-6, b.tr - b.th));
      return { ...mix(Fo, rest, u), lean: b.lf * (1 - u) };
    }
    // a couched lance: the shaft tracks the head live until the contact, then the arm is driven back and comes home
    function lanceArm(S, A, b, t, F, shAt, rest) {
      const tau = t - b.tc, wIn = smQ((t - b.ta) / Math.max(1e-6, b.tb - b.ta)), wOut = smQ((t - b.th) / Math.max(1e-6, b.tr - b.th));
      const jolt = tau <= 0 || b.miss ? 0 : (1 - Math.exp(-tau / 0.03)) * Math.exp(-tau * 9);
      const lean = tau < 0 ? b.lc * wIn : (b.lc - 9 * jolt) * (1 - wOut), sh = shAt(lean);
      const T = Math.min(t, b.tc), Fq = T === t ? F : frameQ(A, T), Qw = Fq ? tgtQ(S, b.target, T, b.pt) : null;
      let cf = rest;
      if (Qw && Fq) {
        const q0 = toFig(Fq, Qw), q = b.mir ? [2 * b.mx0 - q0[0], q0[1]] : q0, c = contactUF(sh, q, b.hit);
        if (c && c.short <= 0) cf = { U: c.U, F: c.F };
        else { const e = [sh[0] + LU * Math.cos(98 * D2R), sh[1] + LU * Math.sin(98 * D2R)]; cf = { U: 98, F: clamp(angQ(e, q), -42, 32) }; }
      }
      if (tau < 0) return { U: mixA(rest.U, cf.U, wIn), F: mixA(rest.F, cf.F, wIn), lean };
      return { U: mixA(cf.U + 22 * jolt, rest.U, wOut), F: mixA(cf.F - 6 * jolt, rest.F, wOut), lean };
    }

    // ---------------- guns: the bore on the target (a few rounds of hand → angle → hand, as the engine's own aim code)
    function aimQ(sh, Q, two) {
      let ang = 0, JL = null;
      for (let k = 0; k < 4; k++) {
        JL = joints(two ? poseOf({ base: "aim", aim: +ang.toFixed(2) }) : poseOf("pistol_aim", +ang.toFixed(2)));
        const h = [sh[0] + JL.hand[1][0] - JL.sh[0], sh[1] + JL.hand[1][1] - JL.sh[1]], dx = Q[0] - h[0], dy = Q[1] - h[1], d = Math.hypot(dx, dy);
        ang = Math.atan2(dy, dx) / D2R + (d > 5 ? (Math.asin(Math.min(1, 3.5 / d)) / D2R) * (dx < 0 ? -1 : 1) : 0);
      }
      JL = joints(two ? poseOf({ base: "aim", aim: +ang.toFixed(2) }) : poseOf("pistol_aim", +ang.toFixed(2)));
      return { ang, e: [sh[0] + JL.elbow[1][0] - JL.sh[0], sh[1] + JL.elbow[1][1] - JL.sh[1]], h: [sh[0] + JL.hand[1][0] - JL.sh[0], sh[1] + JL.hand[1][1] - JL.sh[1]] };
    }
    const gripPt = (h1, aim, g) => { const r = aim * D2R; return [h1[0] + g[0] * Math.cos(r) - g[1] * Math.sin(r), h1[1] + g[0] * Math.sin(r) + g[1] * Math.cos(r)]; };
    // the rounds an ORDINARY shooter's level turned into misses (applyLevels, after the hooks) aim where they really go
    function syncAim(a) {
      if (a._sync || !a.src) return;
      a._sync = true;
      if (!a.src._lvMiss || a.crowd) return;
      const ts = shotTimes(a.src), tg = gunTargets(a.src), out = [[-1e9, tg[0]]];
      ts.forEach((T, i) => { if (i && tg[i] !== tg[i - 1]) out.push([Math.max(ts[i - 1] + 0.1, T - 0.28), tg[i]]); });
      a.tg = out;
    }
    const kickQ = (a, t) => { let k = 0; for (const T of a.kicks || []) { const tau = t - T; if (tau < 0 || tau > 0.3) continue; k += tau < 0.03 ? tau / 0.03 : Math.exp(-(tau - 0.03) * 18); } return k; };

    // ---------------- the upper body at t: the riding joints Jb → the fighting joints (null = nothing to do)
    function applyQ(S, P, A, t, F, Jb, st, frame) {
      const ty = typeQ(st.prop), b = P.blows.find((x) => t >= x.ta && t < x.tr) || null;
      const a = b ? null : P.aims.find((x) => t >= x.t0 && t < x.t1 + 0.34) || null, sp = b || a ? null : P.spans.find((x) => t >= x.t0 - 0.3 && t < x.t1 + 0.3) || null;
      const rest = F.side ? restQ(P, Jb, ty) : null;
      const dk = b || a || !F.side ? null : (P.ducks || []).find((x) => t >= x.t0 && t < x.t1 + 0.3) || null; // the driver ducks under the pillion's muzzle
      const bw = b || a ? null : (P.bows || []).find((x) => t >= x.t0 && t < x.t1) || null;
      if (frame && P.pil && F.side && Number.isFinite(st.z) && (b || a || bw)) st.z += 0.45; // the pillion leans out to the near side to fight: in front of the driver (else the gun / the bow is hidden behind his back)
      // the pillion half-stands on the pegs to shoot forward past the driver / to swing (the hip lifts, the knees open)
      let rise = 0;
      if (P.pil && F.side) {
        if (bw) rise = 12 * smQ((t - bw.t0) / 0.3) * (1 - smQ((t - (bw.t1 - 0.35)) / 0.35));
        else if (b) rise = 6 * smQ((t - b.ta) / Math.max(1e-6, b.tb - b.ta)) * (1 - smQ((t - b.th) / Math.max(1e-6, b.tr - b.th)));
        else if (a && a.two) rise = 12 * smQ((t - a.t0) / 0.22) * (1 - smQ((t - a.t1) / 0.3));
      }
      if (!b && !a && !sp && !rest && !rise && !dk) return null;
      const baseUF = ufOf(Jb.sh, Jb.elbow[1], Jb.hand[1]), rUF = rest && rest.uf1 ? rest.uf1 : baseUF;
      let lean = 0, uf1 = rest && rest.uf1 ? rest.uf1 : null, aim = rest && rest.aim != null ? rest.aim : null, two = !!(rest && rest.two), arm1 = null, grip0 = null, back = null, ht = 0;
      const gunNow = !!(ty && GUNQ[ty]);
      const shAt = (ln) => (ln ? rotQ(Jb.sh, Jb.hip, ln) : Jb.sh);
      if (b) {
        const mr = (c) => (b.mir ? { ...c, U: 180 - c.U, F: 180 - c.F } : c);
        const r = mr(b.kind === "lance" ? lanceArm(S, A, b, t, F, shAt, mr(rUF)) : blowArm(b, t, mr(rUF)));
        lean = r.lean; uf1 = { U: r.U, F: r.F }; two = false; back = b.back && t > b.tb && t < b.th;
        if (gunNow) aim = r.F; // a long gun swung as a club lies along the forearm
        if (b.two && t >= b.tb - 0.05 && t < b.th + 0.1) grip0 = b.two; // the second hand on the handle (the pillion, or `hands: 2`)
      } else if (a) {
        syncAim(a);
        const wIn = smQ((t - a.t0) / 0.22), wOut = 1 - smQ((t - a.t1) / 0.3), w = wIn * wOut, k = kickQ(a, t) * (a.rec || 1);
        lean = w * a.lean - 2.2 * k * (a.two ? 0.6 : 1);
        const sh = shAt(lean), rA = aim != null ? aim : rUF.F;
        // one target's aim: both hands in the front arc, one arm back over the shoulder at one behind
        const one = (g) => { const Qw = tgtQ(S, g, t, a.pt), Q0 = Qw ? toFig(F, Qw) : [sh[0] + 60, sh[1] - rise], Q = [Q0[0], Q0[1] + rise], tw = a.two && Q[0] > sh[0] + 3, G = aimQ(sh, Q, tw); return { uf: ufOf(sh, G.e, G.h), ang: G.ang - (tw ? 5 : a.bolt ? 4 : 13) * k * (Math.abs(G.ang) > 90 ? -1 : 1), tw, bk: Q[0] < sh[0] - 6 }; };
        let ix = 0; for (let i = 0; i < a.tg.length; i++) if (a.tg[i][0] <= t) ix = i;
        let C = one(a.tg[ix][1]);
        if (ix > 0 && t < a.tg[ix][0] + 0.24) { const C0 = one(a.tg[ix - 1][1]), u = smQ((t - a.tg[ix][0]) / 0.24); C = { uf: { U: mixA(C0.uf.U, C.uf.U, u), F: mixA(C0.uf.F, C.uf.F, u) }, ang: mixA(C0.ang, C.ang, u), tw: u < 0.5 ? C0.tw : C.tw, bk: u < 0.5 ? C0.bk : C.bk }; }
        uf1 = { U: mixA(rUF.U, C.uf.U, w), F: mixA(rUF.F, C.uf.F, w) };
        aim = mixA(rA, C.ang, w); two = C.tw ? w > 0.35 || two : two && w < 0.35;
        back = C.bk && w > 0.5;
      } else if (sp) {
        const w = smQ((t - (sp.t0 - 0.3)) / 0.3) * (1 - smQ((t - sp.t1) / 0.3));
        lean = 7 * w; ht = 12 * w;
        const sh = shAt(lean), [e, h] = ik2(sh, [Jb.hip[0] + 10, Jb.hip[1] - 7], true), tUF = ufOf(sh, e, h), rA = aim != null ? aim : rUF.F;
        uf1 = { U: mixA(rUF.U, tUF.U, w), F: mixA(rUF.F, tUF.F, w) }; aim = mixA(rA, 74, w); two = false;
        if (w > 0.5 && t >= sp.t0 && t < sp.t1) { const ph = (t - sp.t0) * (sp.rate || 1.8) * 2 * Math.PI, [, h1] = armUF(sh, uf1.U, uf1.F), c = gripPt(h1, aim, [-9, -3]); grip0 = { pt: [c[0] + 3.2 * Math.cos(ph), c[1] + 3.2 * Math.sin(ph)] }; }
      }
      if (dk) { const w = smQ((t - dk.t0) / 0.25) * (1 - smQ((t - dk.t1) / 0.3)); lean += 15 * w; ht += 7 * w; }
      // build the joints: the torso turned about the hip, arm 1 from its angles, arm 0 on the gun / the handle / back on the bar
      const J = { ...Jb, elbow: [Jb.elbow[0], Jb.elbow[1]], hand: [Jb.hand[0], Jb.hand[1]] };
      if (lean || ht) {
        J.sh = rotQ(Jb.sh, Jb.hip, lean); J.neck = rotQ(Jb.neck, Jb.hip, lean);
        J.head = { ...Jb.head, c: rotQ(Jb.head.c, Jb.hip, lean), ang: Jb.head.ang + lean * 0.5 + ht };
        if (Jb.up) J.up = rotQ(Jb.up, [0, 0], lean);
      }
      const sh = J.sh;
      if (uf1) { arm1 = armUF(sh, uf1.U, uf1.F); J.elbow[1] = arm1[0]; J.hand[1] = arm1[1]; }
      else if (lean) { const [e, h] = ik2(sh, Jb.hand[1], true); J.elbow[1] = e; J.hand[1] = h; }
      if (aim != null && gunNow) J.aim = aim; else if (uf1 && J.aim != null && !gunNow) delete J.aim;
      if (two && gunNow && J.aim != null) { const [e, h] = ik2(sh, gripPt(J.hand[1], J.aim, isBoltQ(ty) ? [11, -3] : [15, -2]), true); J.elbow[0] = e; J.hand[0] = h; }
      else if (grip0) { const pt = grip0.pt || [J.hand[1][0] + grip0.along * Math.cos(uf1.F * D2R), J.hand[1][1] + grip0.along * Math.sin(uf1.F * D2R)], [e, h] = ik2(sh, pt, true); J.elbow[0] = e; J.hand[0] = h; }
      else if (lean) { const [e, h] = ik2(sh, Jb.hand[0], true); J.elbow[0] = e; J.hand[0] = h; } // the other hand stays where it was (the bar, the driver's waist)
      if (J.cqb && uf1) J.cqb = null; // no blade angle of another pose on the kit's own arm
      if (rise > 0.05) {
        const up = (p) => [p[0], p[1] - rise];
        J.hip = up(J.hip); J.sh = up(J.sh); J.neck = up(J.neck); J.head = { ...J.head, c: up(J.head.c) };
        J.elbow = J.elbow.map(up); J.hand = J.hand.map(up);
        if (Jb.knee && Jb.foot) J.knee = Jb.foot.map((ft, i) => { // the feet stay on the pegs: the knees re-solved under the lifted hip (bent forward)
          const dx = ft[0] - J.hip[0], dy = ft[1] - J.hip[1], d = Math.hypot(dx, dy) || 1e-6, l1 = H.L.thigh, l2 = H.L.shin, dd = clamp(d, Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01), ux = dx / d, uy = dy / d;
          const k = (l1 * l1 + dd * dd - l2 * l2) / (2 * dd), hh = Math.sqrt(Math.max(0, l1 * l1 - k * k)), mx = J.hip[0] + ux * k, my = J.hip[1] + uy * k, k1 = [mx - uy * hh, my + ux * hh], k2 = [mx + uy * hh, my - ux * hh];
          return k1[0] >= k2[0] ? k1 : k2;
        });
      }
      // a tool that is carried upright by rule (pitchfork, staff, a long axe …) lies along the kit's forearm instead: couched, swung, thrust
      if (frame && uf1 && st.prop && !gunNow) {
        const po = typeof st.prop === "string" ? { type: st.prop } : st.prop, cr = carryRule(po, A);
        if (po.upright ?? ((H.PROP_UPRIGHT && H.PROP_UPRIGHT.has(po.type)) || (cr && cr.upright))) { st.prop = { ...po, upright: false, ...(po.type === "pitchfork" ? { rot: 180 } : {}) }; if (po.type === "pitchfork") st.propRotNow = 180; }
      }
      if (frame && (b || a)) { st.lookBack27 = !!back; st.lookTurn27 = back ? 1 : 0; } // the head goes with the blow / the aim (never the chase glance)
      return J;
    }
    function jointsAtQ(S, A, T) {
      const P = A._sd52, F = P ? frameQ(A, T) : null;
      if (!F) return null;
      let Jb; try { Jb = joints(F.P); } catch (e) { return null; }
      const J = posedQ(A, T) ? null : applyQ(S, P, A, T, F, Jb, { prop: heldQ(A, T) }, false);
      return { F, J: J || Jb };
    }

    // ---------------- mount, part 1 (runs BEFORE the motion-27 pass): a rider's fighting steps → the kit's own keys
    const KIND_OF = { back: "back", thrust: "thrust", up: "under", down: "over" };
    function strikeToSd(K) {
      const k = { target: K.target, pt: K.pt, weight: K.weight, tempo: K.tempo, down: K.down, hit: K.hit, miss: K.miss || K._miss, exact: K.exact, window: K.window, hands: K.hands, kill: K.kill, getup: K.getup };
      if (K.kind) k.kind = K.kind;
      else if (K.pose && K.pose !== "auto" && H.MATRIX && H.MATRIX.blowKind) { try { const bk = KIND_OF[H.MATRIX.blowKind(K.pose)]; if (bk) k.kind = bk; } catch (e) { /* an unknown pose: the kit picks */ } }
      return k;
    }
    function preQ(S) {
      hidQ(S, "_sd52warn", []);
      if (!S.m52 || !TW27_SPOT) return;
      for (const A of S.list) {
        const steps = A.do || [];
        if (!steps.length) continue;
        let id = typeof A.ride === "string" ? A.ride : null, horse = !!(id && S.actors[id] && S.actors[id].spec && S.actors[id].spec.kind === "animal");
        const sorted = steps.filter((q) => typeof q.t === "number").sort((x, y) => x.t - y.t), spans = A.rideOn ? A.rideOn.map((x) => x.slice()) : [];
        if (!A.rideOn) { let on = !!id, t0 = 0; for (const q of sorted) { if (q.mount) { const K = q.mount === true ? {} : q.mount; if (!K.vehicle && (K.horse || q.mount === true || horse)) { horse = true; id = id || K.horse; } else id = id || K.vehicle; on = true; t0 = q.t + (K.dur ?? (horse ? 0.8 : 0.9)); } if (q.dismount && on) { spans.push([t0, q.t]); on = false; } } if (on) spans.push([t0, 1e9]); }
        if (horse) { const Hh = id && S.actors[id]; if (!Hh || !Hh.spec || Hh.spec.kind !== "animal") continue; }
        else { const ob = id ? S.objs.find((x) => x.o.type === "vehicle" && x.o.id === id) : null; if (!ob || !TW27_SPOT(A, ob.o, 0)) continue; } // not a two-wheeler
        const inS = (t) => spans.some(([x, y]) => t >= x - 1e-6 && t < y);
        const out = [];
        let ch = false;
        for (const q of steps) {
          const ride = typeof q.t === "number" && inS(q.t);
          if (q.ride_shoot) { const { ride_shoot, ...r } = q; out.push({ ...r, sd_shoot: ride_shoot }); ch = true; }
          else if (q.ride_strike) { const { ride_strike, ...r } = q; out.push({ ...r, sd_strike: ride_strike }); ch = true; }
          else if (ride && q.strike && typeof q.strike === "object" && q.strike.target != null) { const { strike, ...r } = q; out.push({ ...r, sd_strike: strikeToSd(strike) }); ch = true; }
          else if (ride && q.combo && q.combo.target != null) {
            const { combo, ...r } = q; let T = q.t;
            (combo.hits || []).forEach((h, i) => { const Hh = typeof h === "string" ? { pose: h } : h, last = i === combo.hits.length - 1; if (i) T += Hh.gap ?? combo.gap ?? 0.5; out.push({ ...(i ? {} : r), t: T, sd_strike: strikeToSd({ target: combo.target, pt: combo.pt, tempo: combo.tempo, ...Hh, weight: Hh.weight || (last ? combo.weight || "kill" : combo.each || "heavy") }) }); });
            ch = true;
          } else if (ride && q.shoot) {
            const pr = heldQ(A, q.t), { shoot, ...r } = q;
            if (pr && isBoltQ(pr.type)) out.push({ ...r, sd_xbow: shoot }); else out.push({ ...r, shoot: { ...shoot, move: true } }); // a bow: its beats ride the arm layers (archery's `move`)
            ch = true;
          } else if (ride && q.span) { const { span, ...r } = q; out.push({ ...r, sd_span: span === true ? {} : span }); ch = true; }
          else out.push(q);
        }
        if (ch) A.do = out;
      }
    }

    // ---------------- mount, part 2 (after the motion-27 pass): plans, objects, the targets' hits
    function contactTime(S, A, tg, pt, T0, lo, hi, hit, wantBack) {
      const dmax = LU + LL + hit, want = 0.84 * dmax, dt = 1 / 90;
      let best = null;
      for (let T = Math.max(0, lo); T <= hi + 1e-9; T += dt) {
        const F = frameQ(A, T); if (!F) continue;
        const Qw = tgtQ(S, tg, T, pt); if (!Qw) continue;
        if (Qw[2] && Math.abs(Math.log((F.hs / (A.spec.height || 1)) / Qw[2])) > 0.2) continue; // not at the same depth: beside it in the picture only (a machine coming down the road, still far off)
        const q = toFig(F, Qw), sh = joints(F.P).sh, dx0 = q[0] - sh[0], dx = F.side ? dx0 : Math.abs(dx0), d = Math.hypot(dx0, q[1] - sh[1]); // head-on: either side of the figure
        if (d > dmax) continue;
        // the best frame: the striking point at full reach, the head AHEAD of the shoulder (BEHIND for a back blow), near the written time
        const sc = -Math.abs(d - want) - 0.6 * Math.abs(dx - (wantBack ? -0.55 : 0.6) * want) - 6 * Math.abs(T - T0) * (hi - lo > 1.5 ? 0.02 : 1);
        if (!best || sc > best.sc) best = { T, sc, d };
      }
      return best;
    }
    const speedQ = (A, T) => { const a = frameQ(A, Math.max(0, T - 0.05)), b = frameQ(A, T + 0.05); return a && b ? { v: Math.hypot(b.x - a.x, b.y - a.y) / 0.1 / (b.hs || 1), dir: Math.sign(b.x - a.x) || b.f } : { v: 0, dir: 1 }; };
    const FALL_OF = { over: "down", under: "up", back: "back", thrust: "thrust", lance: "thrust", punch: "thrust" };
    function planBlow(S, A, P, T0, K, tg, auto, nth) {
      const warn = S._sd52warn, B = typeof tg === "string" ? S.actors[tg] : null, CM = isCM(tg), Lv = P.lv;
      if (!B && !CM && !Array.isArray(tg)) { warn.push(`${A.key} t ${T0}: ride_strike target "${tg}" is not an actor in this shot`); return; }
      const held = heldQ(A, T0), ty = typeQ(held), M = meleeQ(ty) || (isLongQ(ty) ? { fam: "longgun", len: 24 } : null), len = M ? M.len : 0;
      const pt = K.pt || "head", hit0 = M ? Math.max(4, len * 0.86) : 1.5;
      const wantBack = K.kind === "back";
      let tc = T0, miss = !!K.miss;
      if (K.exact !== true) {
        const win = K.window ?? 0.6, c = auto ? contactTime(S, A, tg, pt, T0, T0, S.shotDur || T0 + 8, hit0, wantBack) : contactTime(S, A, tg, pt, T0, T0 - win, T0 + win, hit0, wantBack);
        if (c) tc = c.T;
        else { if (!miss) warn.push(`${A.key} t ${T0}: the blow at ${labQ(tg)} is out of reach from the seat${auto ? "" : ` within ±${win} s`} — the machine never brings it within ${(LU + LL + hit0).toFixed(0)} units of the shoulder (ride closer, or a longer weapon); it plays as a miss`); miss = true; }
      }
      const F = frameQ(A, tc);
      if (!F) { warn.push(`${A.key} t ${T0}: ride_strike outside the ride (not on the machine at ${tc.toFixed(2)} s)`); return; }
      const Jb = joints(F.P), Qw = tgtQ(S, tg, tc, pt), q0 = Qw ? toFig(F, Qw) : [Jb.sh[0] + 40, Jb.sh[1] - 10], sp = speedQ(A, tc);
      const mir = !F.side && q0[0] < Jb.sh[0]; // head-on / tail-on: no ahead / behind in the picture — a blow to the figure's other side is the same blow mirrored
      const mx = (p) => (mir ? [2 * Jb.sh[0] - p[0], p[1]] : p);
      const riseC = P.pil && F.side ? 6 : 0, q1 = mx([q0[0], q0[1] + riseC]), q = miss ? [q1[0] + 4, q1[1] - 13] : q1; // a miss passes over the head; a pillion is 6 units up on the pegs at the contact
      let kind = K.kind;
      if (!kind) kind = !M ? "punch" : LONG_SHAFT(M) ? (sp.v >= 60 && (!F.side || q[0] > Jb.sh[0]) ? "lance" : "thrust") : q[0] < Jb.sh[0] - 3 ? "back" : len <= 32 && nth % 2 === 1 && q[1] < Jb.sh[1] + 8 ? "under" : "over";
      if (kind === "under" && len > 34) kind = "over"; // a long weapon swung low would drag on the road
      const L3 = mir || !F.side ? [0, 0, 0] : KIND_LEAN[kind] || KIND_LEAN.over, sh = rotQ(Jb.sh, Jb.hip, L3[1]);
      let c = null, hit = hit0;
      for (let k = 0; k < 6 && !c; k++) { c = contactUF(sh, q, hit); if (!c) hit *= 0.8; }
      if (!c) { const a = angQ(sh, q); c = { U: a + 60, F: a, short: 0 }; }
      if (c.short > 2 && !miss) { warn.push(`${A.key} t ${T0}: the ${ty || "fist"} is ${c.short.toFixed(0)} units short of ${labQ(tg)} at the contact — it plays as a miss`); miss = true; }
      const weight = K.weight || (/^(head|face|neck)$/.test(pt) && K.kill !== false && M ? "kill" : "heavy"), tempo = K.tempo || (Lv ? Lv.tempo : "fierce"), Wt = strikeW(weight, tempo), over = !!(Lv && Lv.over);
      const heavy1 = !!M && (M.fam === "sledge" || len >= 44) && !P.pil; // a heavy two-hand tool in one hand from the driver's seat: a longer wind-up
      const swing = Math.max(0.067, Wt.swing), wind = clamp(Wt.wind * (heavy1 ? 1.5 : 1), 0.12, 0.5), wb = Math.max(0.12, Wt.windBlend);
      const b = { kind, target: tg, pt, len, hit, miss, tc, ts: tc - swing, tb: tc - swing - wind, ta: tc - swing - wind - wb, tf: tc + 0.11, th: tc + 0.11 + Math.min(0.18, Wt.follow * 0.45), lw: L3[0], lc: L3[1], lf: L3[2] * (over ? 1.7 : 1), back: F.side && q[0] < Jb.sh[0] - 3, mir, mx0: Jb.sh[0] };
      if (over) b.th += 0.14; // an ORDINARY fighter's blow carries the body on past the contact before it comes back
      b.tr = b.th + (over ? 0.45 : 0.3);
      if (kind === "lance") { b.tb = tc - 0.55; b.ta = tc - 0.8; b.th = tc + 0.25; b.tr = tc + 0.7; b.sense = 1; b.Uc = c.U; b.Fc = c.F; }
      else if (kind === "thrust" || kind === "punch") { b.sense = 1; b.Fw = c.F; b.Uw = c.F + 118; b.Uc = b.Uw + wrapQ(c.U - b.Uw); b.Fc = c.F; b.Uf = b.Uc; b.Ff = b.Fc; }
      else if (kind === "under") { b.sense = -1; b.Uw = 112; b.Fw = 142; b.Fc = b.Fw - posMod(b.Fw - c.F); b.Uc = b.Uw + wrapQ(c.U - b.Uw); b.Uf = b.Uc - 26; b.Ff = b.Fc - 68; }
      else if (kind === "back") { b.sense = -1; b.Uw = -52; b.Fw = -42; b.Fc = b.Fw - posMod(b.Fw - c.F); b.Uc = b.Uw + wrapQ(c.U - b.Uw); b.Uf = b.Uc - 24; b.Ff = b.Fc - 58; }
      else { b.sense = 1; b.Uw = nth % 2 ? -92 : -66; b.Fw = nth % 2 ? -128 : -152; b.Fc = b.Fw + posMod(c.F - b.Fw); b.Uc = b.Uw + wrapQ(c.U - b.Uw); b.Uf = b.Uc + 28; b.Ff = b.Fc + 76; }
      if ((K.hands === 2 || (P.pil && K.hands !== 1)) && M && len >= 26) b.two = { along: 5.5 };
      // never two blows at once: a blow that would start inside the one before it starts as that one comes back
      const prev = P.blows[P.blows.length - 1];
      if (prev && b.ta < prev.th) { const sh2 = prev.th - b.ta; b.ta += sh2; b.tb = Math.min(b.ts - 0.03, b.tb + sh2 * 0.6); if (b.ta > b.tb - 0.04) b.ta = b.tb - 0.04; prev.tr = Math.min(prev.tr, Math.max(prev.th + 0.05, b.ta + 0.06)); }
      P.blows.push(b);
      if (kind !== "lance") P.made.push({ type: "sd_trail", actor: A.key, tip: M ? len : 0, at: b.ts - 0.02, until: tc + 0.04, len: 0.12 });
      hidQ(S, "_sd52ev", S._sd52ev || []).push({ T: tc, by: A.key, target: typeof tg === "string" ? tg : null, ...(CM ? { crowd: { c: tg.c, i: tg.i } } : {}), kind, weapon: ty || "fist", miss, kill: weight === "kill" && !miss, ...(K._lvMiss ? { level: true } : {}) });
      // the machine wobbles at a landed blow (an ORDINARY rider nearly loses it)
      if (!miss && P.o && (over || weight !== "light")) (P.o._h27 ||= []).push({ t: tc, sd: sp.dir * (nth % 2 ? -1 : 1), amp: over ? 0.5 : 0.16, _sd: true });
      if (B && !miss) {
        const kill = weight === "kill", hitO = { weight, kind: "melee", pt, dir: sp.dir, by: A.key, tempo: K.tempo || "fierce", ...(sp.v >= 50 ? { stop: false } : {}) };
        if (kill) {
          let fst = K.down;
          // at speed the blow carries the body off its feet at once (never a fall that holds it upright in the machine's way)
          if (fst === undefined) { const pool = kind === "lance" ? ["thrown"] : sp.v >= 140 ? ["thrown", "back"] : sp.v >= 50 ? ["back", "thrown", "fwd"] : V_FALL[FALL_OF[kind]] || ["back"]; fst = pool[hash(`${S.seed}:${A.key}:${tc.toFixed(2)}`) % pool.length]; if (fst === S._lastFall && pool.length > 1) fst = pool[(pool.indexOf(fst) + 1) % pool.length]; S._lastFall = fst; }
          hitO.down = fst; if (fst === "thrown" || kind === "lance") hitO.push = 34; else if (sp.v >= 50) hitO.push = Math.round(clamp(sp.v / 6, 10, 30));
          if (typeof fst === "string" && fst !== "thrown" && sp.v >= 50) hitO.down = { style: fst, dur: +clamp(90 / sp.v, 0.35, 0.8).toFixed(2) }; // down before the machine is on it
        } else { hitO.down = K.down ?? "back"; hitO.getup = K.getup ?? 1.4; hitO.push = Math.round(14 + Math.min(20, sp.v / 9)); }
        (B.do ||= []).push({ t: tc, hit: { ...hitO, ...(K.hit || {}) } });
        B.do.sort((x, y) => x.t - y.t);
      }
      if (CM && !miss) { // one of a crowd: flung off the machine's line (a kill) / knocked down and up again — the tank pass's per-member events
        const cw = S.crowds[tg.c], C = cw.C, tz = crowdClock(C, tc), hh = (hash(`${S.seed}:sd:${tg.c}:${tg.i}`) % 1000) / 1000, ms = (Qw && Qw[2]) || 1, gy = groundYQ(A, tc), side = Number.isFinite(gy) && Qw ? Math.sign(Qw[1] + 86 * ms - gy) || 1 : hh < 0.5 ? -1 : 1;
        C._e25ev = C._e25ev || [];
        const L0 = (C._e25ev[tg.i] ||= []);
        if (weight === "kill") L0.push({ kind: "kill", t: tz, dir: sp.dir, u0: clamp(0.12 + sp.v / 900, 0.2, 0.45), h: hh, thr: clamp(sp.v / 150, 0.3, 0.9), dy: side * (8 + 16 * hh) * ms, lie: hh < 0.5 ? "lie_back" : "lie_side", _sd: true });
        else L0.push({ kind: "knock", t: tz, fall: 0.45, sit: (K.getup ?? 1.4) * 0.7 + 0.6 * hh, rise: 1.1, px: sp.dir * (22 + 16 * hh) * ms, py: side * 10 * ms, _sd: true });
        L0.sort((x, y) => x.t - y.t);
        (P.crowds ||= new Set()).add(C);
        if (Qw) P.made.push({ type: "impact", x: Qw[0], y: Qw[1], at: tc, size: ((weight === "kill" ? 1.2 : 1) * ms) / 2.6, glow: weight === "kill" ? 1 : 0.6 });
      }
    }
    // a crowd as the target: one blow at each member the machine passes within reach, in the order it reaches them, never closer together
    // than the rider's level takes (`every`), at most `n`
    const GAP_LV = { ELITE: 0.45, SKILLED: 0.7, ORDINARY: 1.2, SPECIAL: 0.3 };
    const crowdIdxQ = (S, v) => S.crowds.map((cw, i) => i).filter((i) => { const C = S.crowds[i].C; if (C.kind === "animal") return false; if (v === true) return C.kind === "zombie" || C.kind == null; return [].concat(v).some((x) => x === i || (typeof x === "string" && C.id === x)); });
    const liveCM = (S, g, T) => { const cw = S.crowds[g.c], C = cw.C, tz = crowdClock(C, T); let kl = null; try { kl = C.kill ? crowdKills(C, cw.m) : null; } catch (e) { kl = null; } if (kl && kl[g.i] && tz >= kl[g.i].t) return false; return !((C._e25ev && C._e25ev[g.i]) || []).some((e) => e.kind !== "knock" && e.t <= tz); };
    function crowdBlows(S, A, P, T0, K, st) {
      const gap = K.every ?? ((P.lv && GAP_LV[P.lv.level]) || 0.6), held = heldQ(A, T0), M = meleeQ(typeQ(held)), hit0 = M ? Math.max(4, M.len * 0.86) : 1.5, pt = K.pt || "head", cand = [];
      for (const ci of crowdIdxQ(S, K.crowd)) S.crowds[ci].m.forEach((m, i) => { const g = { c: ci, i }, c = contactTime(S, A, g, pt, T0, T0, S.shotDur || T0 + 8, hit0, false); if (c && liveCM(S, g, c.T)) cand.push({ g, T: c.T }); });
      cand.sort((x, y) => x.T - y.T);
      let last = P.blows.length ? P.blows[P.blows.length - 1].tc : -9, n = 0;
      const max = K.n ?? 99, row = [];
      for (const it of cand) { if (row.length >= max) break; if (it.T < last + gap - 1e-6) continue; row.push(it); last = it.T; }
      row.forEach((it, j) => { planBlow(S, A, P, it.T, { ...K, exact: true, ...lvMiss(P, K, row.length, j) }, it.g, false, st.nth++); n++; });
      if (!n) S._sd52warn.push(`${A.key} t ${T0}: ride_strike crowd — the machine passes none of the crowd within reach`);
    }
    // an ORDINARY rider mowing a row: one blow in three goes wide (never the last; `miss: false` on the step = none)
    const lvMiss = (P, K, n, j) => (P.lv && P.lv.over && K.miss === undefined && n >= 3 && j % 3 === 1 && j < n - 1 ? { miss: true, _lvMiss: true } : {});
    function addObjQ(S, o, sortable) { const g = el("g", {}, S.front); o._stage = S; S.objs.push({ o, g, E: OBJ[o.type].make(g, o, `${S.shot.id}sd${S.objs.length}`), sortable: !!sortable }); }
    function planAim(S, A, P, shots, targets, D) {
      const T0 = shots[0], lead = D.lead ?? 0.4, sp = speedQ(A, T0), ty = D.type;
      // both hands: the pillion and a driver who has stopped (front arc); a driver on the move fires one-armed (`hands: 2` = no hands on the bars)
      const two = D.hands === 2 || (D.hands !== 1 && (P.pil || !!P.horse || sp.v < 10)); // on horseback the reins are dropped to shoot
      const tg = [[-1e9, targets[0]]];
      shots.forEach((T, i) => { if (i && targets[i] !== targets[i - 1]) tg.push([Math.max(shots[i - 1] + 0.1, T - 0.28), targets[i]]); });
      const baseLean = (() => { const F = frameQ(A, T0); return F && F.P ? F.P.lean || 0 : 0; })();
      P.aims.push({ t0: Math.max(0, T0 - lead), t1: shots[shots.length - 1] + (D.hold ?? 0.55), tg, pt: D.pt || "head", kicks: shots.slice(), two, bolt: isBoltQ(ty), lean: two ? clamp(9 - baseLean, -16, 4) : -3, src: D.src || null, crowd: !!D.crowd, rec: P.lv && LEVELS[P.lv.gun] ? LEVELS[P.lv.gun].recoil : 1 });
      P.aims.sort((x, y) => x.t0 - y.t0);
    }
    function postQ(S) {
      if (!S.m52 || !TW27_SPOT) return;
      const warn = S._sd52warn || hidQ(S, "_sd52warn", []);
      // a re-mount starts clean: the kit's own crowd events / kills / wobbles of the last mount go
      for (const cw of S.crowds) { const C = cw.C; if (C._e25ev) C._e25ev.forEach((L, i) => { if (L && L.some((e) => e._sd)) C._e25ev[i] = L.filter((e) => !e._sd); }); if (C._kills && C._kills.some((k) => k && k._sd)) hidQ(C, "_kills", C._kills.map((k) => (k && k._sd ? null : k))); }
      for (const x of S.objs) if (x.o._h27 && x.o._h27.some((b) => b._sd)) x.o._h27 = x.o._h27.filter((b) => !b._sd);
      const riders = [];
      for (const A of S.list) {
        let ob = null, horse = null;
        if (A._mt39 && A._mt39.horse && S.actors[A._mt39.horse]) horse = A._mt39.horse;
        else {
          if (typeof A.ride !== "string") continue;
          ob = S.objs.find((x) => x.o.type === "vehicle" && x.o.id === A.ride);
          if (!ob || !TW27_SPOT(A, ob.o, 0)) continue;
          if (!A._ride13 && M13()) Object.defineProperty(A, "_ride13", { value: { o: ob.o, plate: S.plate }, enumerable: false, configurable: true }); // a rider who mounted in this shot aims from the seat too
          if (!A._ride13) continue;
        }
        if (horse) {
          hidQ(A, "_sdHorse", true); hidQ(A, "_sdS", S);
          // in the saddle for the whole shot: the engine's own aim code reads the seat too (where the rounds leave, which way the dead fall)
          const M = A._mt39;
          if (M13() && !A._ride13 && !M.up.length && !M.down.length) Object.defineProperty(A, "_ride13", { value: { o: { type: "sd_horse", _sdHorse: true, x: NaN, y: NaN }, plate: S.plate }, enumerable: false, configurable: true });
        }
        const steps = A.do || [], mine = (q) => q.sd_shoot || q.sd_strike || q.sd_xbow || q.sd_span;
        const fires = S.objs.filter((x) => x.o.type === "gunfire" && x.o.actor === A.key && !x.o.vehicle);
        const armed = !!A.prop || steps.some((q) => q.prop);
        if (!steps.some(mine) && !fires.length && !armed && !steps.some((q) => q.shoot)) continue;
        const pil = !horse && /^(pillion|back|passenger)$/.test(A.seat || "driver");
        const P = hidQ(A, "_sd52", { o: ob ? ob.o : null, horse, pil, lv: combatOf(S, A), aims: [], blows: [], spans: [], made: [] }), extra = [], st = { nth: 0 };
        riders.push(A);
        hidQ(A, "_sdFc", null);
        for (const q of steps) if (q.shoot && typeof q.t === "number" && q.shoot.move === true && frameQ(A, q.t)) { const K = q.shoot, qk = K.quick ? 0.62 : 1, hold = K.hold ?? (K.quick ? 0.12 : 0.5); (P.bows ||= []).push({ t0: Math.max(0, q.t - hold - 1.0 * qk - 0.15), t1: q.t + (K.after ?? 0.5) + 0.4 }); }
        for (const q of steps.filter(mine).sort((x, y) => x.t - y.t)) {
          if (q.sd_strike) {
            const K = q.sd_strike, list = [].concat(K.targets || (K.target != null ? [K.target] : []));
            if (K.crowd != null && K.crowd !== false) { crowdBlows(S, A, P, q.t, K, st); continue; }
            if (!list.length) { warn.push(`${A.key} t ${q.t}: ride_strike without a target`); continue; }
            if (K.targets && K.targets.length > 1) { // one blow each as the machine passes them: in the order it reaches them
              const order = list.map((g) => { const hit0 = (meleeQ(typeQ(heldQ(A, q.t))) || { len: 2 }).len * 0.86, c = contactTime(S, A, g, K.pt || "head", q.t, q.t, S.shotDur || q.t + 8, hit0, false); return { g, T: c ? c.T : Infinity }; }).sort((x, y) => x.T - y.T);
              const row = order.filter((it) => { if (Number.isFinite(it.T)) return true; warn.push(`${A.key} t ${q.t}: ride_strike never comes within reach of ${it.g} — skipped`); return false; });
              row.forEach((it, j) => planBlow(S, A, P, it.T, { ...K, exact: true, ...lvMiss(P, K, row.length, j) }, it.g, false, st.nth++));
            } else planBlow(S, A, P, q.t, K, list[0], false, st.nth++);
          } else if (q.sd_shoot) {
            const R = q.sd_shoot, crowdOn = R.crowd != null && R.crowd !== false;
            let tg = [].concat(R.targets || (R.target != null ? [R.target] : []));
            let held = heldQ(A, q.t);
            if (!held) { A.prop = R.gun || "pistol"; held = { type: A.prop }; }
            const ty = typeQ(held);
            let shots = R.shots || (crowdOn ? Array.from({ length: R.n ?? 3 }, (_, i) => +(q.t + i * (R.every ?? 0.6)).toFixed(3)) : tg.map((_, i) => +(q.t + i * (R.every ?? 0.5)).toFixed(3)));
            let live = null;
            if (crowdOn) { // each round at the nearest of the crowd still standing (in the front arc first), which drops where it stands
              const taken = new Set(), pick = [];
              for (const T of shots) {
                const F = frameQ(A, T); if (!F) continue;
                let best = null;
                for (const ci of crowdIdxQ(S, R.crowd)) S.crowds[ci].m.forEach((m, i) => { const g = { c: ci, i }, key = ci + ":" + i; if (taken.has(key) || !liveCM(S, g, T)) return; const Qw = tgtQ(S, g, T, R.pt); if (!Qw) return; const qf = toFig(F, Qw), d = Math.hypot(qf[0], qf[1]) + (qf[0] < 0 ? 60 : 0); if (d > (R.range ?? 520)) return; if (!best || d < best.d) best = { g, key, d, Qw }; });
                if (!best) continue;
                taken.add(best.key); pick.push({ T, g: best.g, Qw: best.Qw });
                if (R.kill !== false) { const cw = S.crowds[best.g.c], C = cw.C, fly = Math.max(0.02, (best.d * F.hs - 60) / 5200); if (!C.kill) C.kill = []; let base = null; try { base = crowdKills(C, cw.m); } catch (e) { base = new Array(cw.m.length).fill(null); } const out = base.slice(); out[best.g.i] = { t: crowdClock(C, T + fly), style: downStyleOf(cw.m[best.g.i].ph), fx: true, dur: 0.7, _sd: true }; hidQ(C, "_kills", out); }
              }
              if (!pick.length) { warn.push(`${A.key} t ${q.t}: ride_shoot crowd — none of the crowd in range (${R.range ?? 520} units)`); continue; }
              shots = pick.map((x) => x.T); tg = pick.map((x) => [Math.round(x.Qw[0]), Math.round(x.Qw[1])]); live = pick.map((x) => x.g);
              for (const x of pick) hidQ(S, "_sd52ev", S._sd52ev || []).push({ T: x.T, by: A.key, target: null, crowd: { c: x.g.c, i: x.g.i }, kind: "round", weapon: ty, miss: false, kill: R.kill !== false });
            }
            if (!tg.length) continue;
            const targets = shots.map((_, i) => tg[Math.min(i, tg.length - 1)]);
            if (isBoltQ(ty)) { shots.forEach((T, i) => boltQ(S, A, P, T, { to: typeof targets[i] === "string" ? { actor: targets[i], pt: R.pt } : targets[i], kill: R.kill, hands: R.hands }, held, extra)); if (shots.length > 1 && !steps.some((x) => x.sd_span)) warn.push(`${A.key} t ${q.t}: ${shots.length} crossbow bolts with no span between them`); continue; }
            const go = { type: "gunfire", actor: A.key, shots, targets, turn: false, ...(R.pt ? { pt: R.pt } : {}), ...(R.kill === false ? { kill: false } : {}), ...(R.lead != null ? { lead: R.lead } : {}), _auto: true };
            if (isLongQ(ty)) { go.aim = false; planAim(S, A, P, shots, live || targets, { type: ty, pt: R.pt, hands: R.hands, lead: R.lead, hold: R.hold, src: go, crowd: !!live }); }
            addObjQ(S, go, true);
            A._shoot27 = true;
          } else if (q.sd_xbow) {
            const held = heldQ(A, q.t) || { type: "crossbow" };
            boltQ(S, A, P, q.t, q.sd_xbow, held, extra);
          } else if (q.sd_span) {
            const D = q.sd_span, dur = Math.max(1.2, D.dur ?? 2.2), pr = heldQ(A, q.t) || { type: "crossbow" }, base = { ...pr };
            delete base.empty; delete base.span; delete base.latched;
            const c0 = q.t + 0.3, c1 = q.t + dur - 0.25;
            P.spans.push({ t0: c0, t1: c1, rate: D.rate ?? 1.8 });
            extra.push({ t: q.t, prop: { ...base, empty: true } }, { t: c0 + (c1 - c0) * 0.34, prop: { ...base, span: 0.34 } }, { t: c0 + (c1 - c0) * 0.67, prop: { ...base, span: 0.67 } }, { t: c1, prop: { ...base, latched: true } });
            hidQ(S, "_sd52ev", S._sd52ev || []).push({ T: c0, by: A.key, kind: "span", dur: c1 - c0 });
          }
        }
        // a gunfire written by hand whose shooter rides: one arm for a pistol (the motion-27 way), the kit's own aim for a long gun
        for (const x of fires) {
          const o = x.o;
          if (o._auto || o._xbow38) continue;
          const ts = shotTimes(o); if (!ts.length) continue;
          const F0 = frameQ(A, ts[0]); if (!F0) continue; // fired off the machine
          const ty = typeQ(heldQ(A, ts[0]));
          o.turn = false;
          if (isLongQ(ty)) { o.aim = false; planAim(S, A, P, ts, gunTargets(o), { type: ty, pt: o.pt, hands: o.hands, lead: o.lead, hold: typeof o.hold === "number" ? o.hold : undefined, src: o }); }
        }
        if (steps.some(mine) || extra.length) A.do = steps.filter((q) => !mine(q) || Object.keys(q).some((k) => !/^(t|sd_shoot|sd_strike|sd_xbow|sd_span)$/.test(k))).map((q) => { if (!mine(q)) return q; const { sd_shoot, sd_strike, sd_xbow, sd_span, ...r } = q; return r; }).concat(extra).sort((x, y) => x.t - y.t);
        for (const o of P.made) addObjQ(S, o, false);
        // the bolts leave the real muzzle (the kit's own aim at the release)
        for (const bl of P.bolts || []) { const Z = jointsAtQ(S, A, bl.o.t), m = Z ? H.gunMuzzle(Z.J, bl.pr) : null; if (Z && m) { bl.o.from = toWorld(Z.F, m.p); bl.o.s = Z.F.hs; } else bl.o.from = A.key; (S._arrows24 ||= []).push(bl.o); }
        for (const C of P.crowds || []) if (!C._e25 && H2_E025 && H2_E025._g25) C._e25 = H2_E025._g25.memberHook; // the crowd draws its struck members by their events
      }
      // the driver ducks under the pillion's muzzle / bow while it aims forward over him
      for (const A of riders) {
        const P = A._sd52; if (!P.pil || !P.o) continue;
        const wins = [...P.aims.filter((a) => a.two).map((a) => ({ t0: a.t0, t1: a.t1 })), ...(P.bows || []).map((b) => ({ t0: b.t0, t1: b.t1 - 0.3 }))];
        if (!wins.length) continue;
        const D = S.list.find((X) => X !== A && X.ride === A.ride && !/^(pillion|back|passenger)$/.test(X.seat || "driver")); if (!D || !D._ride13) continue;
        const PD = D._sd52 || hidQ(D, "_sd52", { o: P.o, horse: null, pil: false, lv: combatOf(S, D), aims: [], blows: [], spans: [], made: [] });
        PD.ducks = (PD.ducks || []).concat(wins);
      }
    }
    function boltQ(S, A, P, T, K, pr, extra) {
      const to = K.to, tgt = to && !Array.isArray(to) && to.actor ? to.actor : Array.isArray(to) ? to : null, hold = K.hold ?? (K.quick ? 0.15 : 0.35);
      if (tgt != null && K.aimed !== false) planAim(S, A, P, [T], [tgt], { type: pr.type, pt: (to && to.pt) || "head", hands: K.hands, lead: hold + 0.3, hold: K.after ?? 0.5 });
      const o = { type: "arrow", from: A.key, t: T, to, arc: K.arc ?? 0, flight: K.flight, style: "bolt", stick: K.stick, hit: K.hit, kill: K.kill, depth: K.depth, down: K.down, loose: false, front: K.front, _xbow: true, _by: A.key };
      for (const k of ["fire", "lit", "burnFor", "s1", "fore", "depth3"]) if (K[k] != null) o[k] = K[k];
      (P.bolts ||= []).push({ o, pr });
      const base = { ...pr }; delete base.span; delete base.latched;
      extra.push({ t: T, prop: { ...base, empty: true } });
    }

    // ---------------- the swing's smear (the engine's `trail` reads a rider's path as a walker's: the kit draws its own from its own joints)
    if (OBJ.sd_trail) throw new Error("H2 stage: saddle object name taken: sd_trail");
    OBJ.sd_trail = {
      make: (g, o) => ({ P: Array.from({ length: 7 }, () => el("path", { fill: "none", stroke: o.color || "#f4f1e8", "stroke-linecap": "round", opacity: 0 }, g)) }),
      draw: (E, o, t, on, S) => {
        const A = o.actor && S.actors[o.actor], off = () => E.P.forEach((p) => p.setAttribute("opacity", 0));
        if (!on || !A || !A._sd52 || !A.cur || A.cur.hidden) return off();
        const len = o.len ?? 0.12, n = E.P.length + 1, pts = [];
        let k = 1;
        for (let i = 0; i < n; i++) {
          const Z = jointsAtQ(S, A, t - len * (1 - i / (n - 1))); if (!Z) return off();
          const h = Z.J.hand[1], e = Z.J.elbow[1], a = Math.atan2(h[1] - e[1], h[0] - e[0]), tip = o.tip || 0;
          pts.push(toWorld(Z.F, [h[0] + Math.cos(a) * tip, h[1] + Math.sin(a) * tip])); k = Z.F.hs;
        }
        if (pts.some((p) => !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) return off();
        E.P.forEach((p, i) => { const a = pts[i], b = pts[i + 1]; p.setAttribute("d", `M${a[0].toFixed(1)},${a[1].toFixed(1)} L${b[0].toFixed(1)},${b[1].toFixed(1)}`); p.setAttribute("stroke-width", (k * (0.6 + 2.2 * (i / E.P.length))).toFixed(2)); p.setAttribute("opacity", ((0.6 * (i + 1)) / E.P.length).toFixed(3)); });
      },
    };

    HOOKS.onMount("saddle52", { pre: preQ, post: postQ });
    HOOKS.onJoints("saddle52", (A, st, t, depth, J) => {
      const P = A && A._sd52;
      if (!P || !J || !st || !CUR) return J;
      if (st.down || st.cqMove) return J;
      const F = frameQ(A, t);
      if (!F || posedQ(A, t)) return J;
      const frame = !!st.tw27 || (!!A._sdHorse && st.rideS != null && Number.isFinite(st.x)); // this state was placed on the seat by the frame loop
      try { const Jb = frame ? J : joints(F.P); return applyQ(CUR, P, A, t, F, Jb, st, frame) || J; } catch (e) { return J; }
    });
    // a horse rider's seat for the engine's own aim code (rideSpot13 asks TW27_SPOT first): only riders in the saddle for the whole shot get it
    { const prevSpot = TW27_SPOT; TW27_SPOT = (A, o, t) => (o && o._sdHorse ? horseSpot(A, t) : prevSpot ? prevSpot(A, o, t) : null); }
    H2_SADDLE = { frame: frameQ, jointsAt: jointsAtQ, tgt: tgtQ };
    window.H2Stage.SADDLE = {
      jointsAt: jointsAtQ, toWorld, toFig, tgt: tgtQ,
      summary(S) { return { riders: S.list.filter((A) => A._sd52).map((A) => ({ key: A.key, seat: A._sd52.horse ? "horse" : A._sd52.pil ? "pillion" : "driver", level: A._sd52.lv ? A._sd52.lv.level : null, blows: A._sd52.blows.map((b) => ({ t: +b.tc.toFixed(3), kind: b.kind, target: isCM(b.target) ? labQ(b.target) : b.target, miss: !!b.miss, two: !!b.two })), aims: A._sd52.aims.map((a) => ({ t0: +a.t0.toFixed(3), t1: +a.t1.toFixed(3), hands: a.two ? 2 : 1, bolt: !!a.bolt })), spans: A._sd52.spans.length })), warn: S._sd52warn || [] }; },
      events(S) { return (S._sd52ev || []).slice(); },
    };
  }
