  // ---- motion 19 pass: laser cut START (2026-11-20, owner: "the laser blade cuts the dead apart; a short burning flash at the cut that goes
  // out fast") — guide/fights-combat.md "Laser cut (motion 19)". GATED: a shot changes only with h2/cast.json `motion >= 19` or its own
  // `stage.motion >= 19` (S.m19, decided in the mount chain) AND a `strike` by an actor holding `laser_blade` at the contact whose target is
  // not a white robot / an animal (auto: the dead only, kill blows; `strike.lcut: "waist" | "diag" | "neck" | "chest" | "arm0" | "arm1"`
  // forces it on any figure — an arm cut is not a kill —, `lcut: false` = the old kill; cleave members: `cleaveLcut: kind | [kind, …]`).
  // Wired without a line outside this block: the H2_E025.mount chain (after every kit there: the blow goes THROUGH — no hit-stop, no
  // recoil, no impact burst / dust puff; `hit.lc19`), OBJ.__sp01Bpost wrapped (cut kinds in time order, the falls, the piece + glow
  // objects) and one body item put FIRST on the victim's figure (each frame: the clip of what is left, the arms dropped / the arm stub).
  // Bloodless: the laser cauterises — a white-hot edge that cools orange → red → a dark seared line in ≈ 0.45 s. Seek-safe (pure of t).
  {
    const M19cast = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 19); };
    const KINDS19 = ["waist", "diag", "neck", "chest", "arm0", "arm1"];
    const HID19 = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const isBot19 = (A) => !!(A && A.spec && (A.spec.body || []).some((b) => b && b.type === "security_robot"));
    const isDead19 = (A) => !!(A && A.spec && (A.spec.kind === "zombie" || /^z_|^zo_/.test(A.who || "")));
    const propAt19 = (A, T) => { let p = A.prop || null, bt = -Infinity; for (const s of A.do || []) if (s.prop !== undefined && s.t <= T + 1e-6 && s.t >= bt) { bt = s.t; p = s.prop; } return p ? (typeof p === "string" ? p : p.type) : null; };
    const V = { add: (a, b) => [a[0] + b[0], a[1] + b[1]], sub: (a, b) => [a[0] - b[0], a[1] - b[1]], mul: (a, k) => [a[0] * k, a[1] * k],
      nrm: (a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; }, lerp: (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u] };
    const rotAbout = (p, c, th) => { const x = p[0] - c[0], y = p[1] - c[1], co = Math.cos(th), si = Math.sin(th); return [c[0] + x * co - y * si, c[1] + x * si + y * co]; };
    const g2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), P19 = (p) => `${g2(p[0])},${g2(p[1])}`;
    // ---- the fall of what is left after a waist / diag cut: the legs buckle onto the knees, then tip over backward (away from the blade, knees bent)
    DOWN.lc19_legs = [[{ lean: 4, bob: 9, legs: [{ a: 18, k: 34 }, { a: -10, k: 30 }], arms: [{ a: 8, e: 6 }, { a: -4, e: 6 }] }, 0.14],
      [{ lean: 10, bob: 36, legs: [{ ik: [14, 0], bend: "up" }, { ik: [-16, 0], bend: "down" }], arms: [{ a: 8, e: 6 }, { a: -4, e: 6 }] }, 0.42],
      [{ lean: 16, bob: 36, ht: 6, legs: [{ ik: [14, 0], bend: "up" }, { ik: [-16, 0], bend: "down" }], arms: [{ a: 8, e: 6 }, { a: -4, e: 6 }] }, 0.56], ["lie_side", 0.95]];
    // two more for variety (motion-8 spirit: never the same fall twice running): the legs stagger and sit down hard, legs out (2);
    // the legs drop onto the knees and stay kneeling (3)
    DOWN.lc19_legs2 = [[{ lean: 4, bob: 12, legs: [{ a: 30, k: 40 }, { a: -14, k: 34 }], arms: [{ a: 8, e: 6 }, { a: -4, e: 6 }] }, 0.14],
      [{ lean: -6, bob: 30, legs: [{ a: 62, k: 86 }, { a: 44, k: 74 }], arms: [{ a: 8, e: 6 }, { a: -4, e: 6 }] }, 0.4],
      [{ lean: -10, bob: 41, legs: [{ ik: [36, -1], bend: "up" }, { ik: [28, -1], bend: "up" }], arms: [{ a: 8, e: 6 }, { a: -4, e: 6 }] }, 0.62]];
    DOWN.lc19_legs3 = [[{ lean: 2, bob: 8, legs: [{ a: 14, k: 30 }, { a: -8, k: 26 }], arms: [{ a: 8, e: 6 }, { a: -4, e: 6 }] }, 0.12],
      [{ lean: 8, bob: 38, legs: [{ ik: [12, 0], bend: "up" }, { ik: [-17, 0], bend: "down" }], arms: [{ a: 8, e: 6 }, { a: -4, e: 6 }] }, 0.42],
      [{ lean: 4, bob: 37, legs: [{ ik: [12, 0], bend: "up" }, { ik: [-17, 0], bend: "down" }], arms: [{ a: 8, e: 6 }, { a: -4, e: 6 }] }, 0.6]];
    const LEGS19 = ["lc19_legs", "lc19_legs2", "lc19_legs3"];
    // ---- the body after a neck cut: drops onto its knees and folds forward over them, a compact heap where it stood (the head lands clear)
    DOWN.lc19_slump = [[{ lean: 12, bob: 10, ht: 10, legs: [{ a: 20, k: 36 }, { a: -10, k: 30 }], arms: [{ a: 30, e: 14 }, { a: 20, e: 18 }] }, 0.12],
      [{ lean: 30, bob: 36, ht: 14, legs: [{ ik: [14, 0], bend: "up" }, { ik: [-16, 0], bend: "down" }], arms: [{ a: 24, e: 10 }, { a: 14, e: 14 }] }, 0.4],
      [{ lean: 76, bob: 38, ht: 20, legs: [{ ik: [14, 0], bend: "up" }, { ik: [-16, 0], bend: "down" }], arms: [{ a: 40, e: 8 }, { a: 28, e: 12 }] }, 0.78]];
    // reach fix (2026-11-20): only a blow BY THE BLADE cuts — a written pose that holds no sword frame (a kick, an elbow, a knee, a
    // headbutt) stays a plain blow; "auto" / no pose / an unknown name = the blade (the fight matrix picks a sword blow for it)
    const bladeBlow19 = (pz) => { if (typeof pz !== "string" || pz === "auto" || !POSE[pz]) return true; try { const P = POSE[pz](); return !!(P && P.sword); } catch (e) { return true; } };
    // ---- the blade meets the cut (reach fix, 2026-11-20): kills are aimed at the head, so at the contact the blade crosses the dead one at the
    // jaw while a waist / diag / chest cut ran 8–15 units lower (reach-check, rendered frames). The cut height follows the blade inside its
    // kind's band (BAND19: chest too, before fixed at 0.62), and the wielder dips INTO the cut (a `bob` jolt peaking at the contact, ≤ 12
    // units, gone ≈ 0.4 s later) by what is still above the band — the blade at the contact runs through the cut line. Neck: a small dip.
    const BAND19 = { waist: [0.28, 0.7], diag: [0.42, 0.76], chest: [0.45, 0.8], neck: [28 / 30, 28 / 30] };
    function bladeAt19(S, A, Jt, T) { // where A's blade crosses the spine of the joints Jt (world, { x, y, hs, f }) at T: its fraction hip → neck
      const prev = CUR; CUR = S;
      try {
        const ta = aClock(A, T), st = actorState(A, ta, S.plate), Ja = actorJoints(A, st, ta), ha = (st.rideS || st.sNow || 1) * (A.spec.height || 1), fa = st.face === -1 ? -1 : 1, Wa = (p) => [st.x + fa * ha * p[0], st.y + ha * p[1]];
        const h = Wa(Ja.sw ? Ja.hand[Ja.sw.hand ?? 1] : Ja.hand[1]), tp = Wa(H.toolTip(Ja, 50)), J = Jt.J, hipW = [Jt.x + Jt.f * Jt.hs * J.hip[0], Jt.y + Jt.hs * J.hip[1]], nkW = [Jt.x + Jt.f * Jt.hs * J.neck[0], Jt.y + Jt.hs * J.neck[1]], xs = (hipW[0] + nkW[0]) / 2;
        const u = Math.abs(tp[0] - h[0]) > 1e-3 ? clamp((xs - h[0]) / (tp[0] - h[0]), 0, 1) : 1, yb = h[1] + (tp[1] - h[1]) * u, span = Math.max(1e-3, hipW[1] - nkW[1]), fb = (hipW[1] - yb) / span;
        return Number.isFinite(fb) ? { fb, span, ha } : null;
      } catch (e) { return null; } finally { CUR = prev; }
    }
    function dip19(S, A, B, c) {
      if (!A || /^arm/.test(c.kind) || !BAND19[c.kind]) return;
      const sn = snap19(S, B, c), J = sn.J, sp = Math.hypot(J.neck[0] - J.hip[0], J.neck[1] - J.hip[1]) || 1; if ((J.hip[1] - J.neck[1]) / sp < 0.6) return; // an upright body only
      const bf = bladeAt19(S, A, sn, c.t); if (!bf) return;
      const [lo, hi] = BAND19[c.kind], need = ((bf.fb - clamp(bf.fb, lo, hi)) * bf.span) / bf.ha, d = Math.min(12, need);
      if (!(d > 0.8) || need > 20) return; // a blade far over the cut (over the head: a miss the choreography must fix) gets no useless crouch
      A.do = [...(A.do || []), { t: c.t - 0.16, jolt: { lean: 0, ht: 0, bob: d, dur: 0.56, in: 0.16 } }].sort((a, b) => a.t - b.t);
      delete c.sn; delete c.g; // re-snapped at the first frame drawn (the victim is unchanged; the cut height then reads the lowered blade)
    }
    // an AUTO waist / diag cut whose blade crosses the dead one more than the dip can bring down (above its band by > 12 units, at the
    // neck / head: fraction ≥ 0.8 and ≤ 1.45) becomes a neck cut — the head comes off where the blade is (a stair fight below the wielder)
    function high19(S, A, B, T, kind) {
      const c0 = { t: T, kind, dir: 1 }; HID19(c0, "_S", S); HID19(c0, "_B", B); HID19(c0, "_A", A);
      const sn = snap19(S, B, c0), J = sn.J, sp = Math.hypot(J.neck[0] - J.hip[0], J.neck[1] - J.hip[1]) || 1; if ((J.hip[1] - J.neck[1]) / sp < 0.6) return kind;
      const bf = bladeAt19(S, A, sn, T); if (!bf) return kind;
      const need = ((bf.fb - BAND19[kind][1]) * bf.span) / bf.ha;
      return need > 12 && bf.fb >= 0.8 && bf.fb <= 1.45 ? "neck" : kind;
    }
    // ---- mount, after every kit of the H2_E025.mount chain (before the fight matrix / addStrikes): the blows that cut
    function pre19(S) {
      const st = S.shot.stage || {};
      if (!HID19(S, "m19", M19cast() || !!(st && st.motion >= 19))) return;
      for (const A of S.list) {
        if (!(A.do || []).some((q) => q.strike)) continue;
        A.do = A.do.map((q) => {
          const K = q.strike; if (!K || K.lcut === false || K.clash || K._miss || typeof K.target !== "string") return q;
          const B = S.actors[K.target]; if (!B || B === A || isBot19(B) || (B.spec && B.spec.kind === "animal") || propAt19(A, q.t) !== "laser_blade") return q;
          if (!bladeBlow19(K.pose)) return q; // reach fix (2026-11-20): a kick / elbow / knee by the wielder is a plain blow, never a cut
          const forced = typeof K.lcut === "string" && KINDS19.includes(K.lcut) ? K.lcut : null;
          if (!forced && (!isDead19(B) || (K.weight || "heavy") !== "kill")) return q;
          const h0 = K.hit || {}, base = { lean: h0.lean ?? 0, ht: h0.ht ?? 0, push: h0.push ?? 0, stop: false, impact: false };
          if (forced && /^arm/.test(forced)) return { ...q, strike: { ...K, stop: false, vary: false, finisher: false, weight: K.weight && K.weight !== "kill" ? K.weight : "heavy", down: false, hit: { ...h0, ...base, lean: h0.lean ?? -5, ht: h0.ht ?? -3, down: false, getup: undefined, lc19: forced } } };
          return { ...q, strike: { ...K, stop: false, weight: "kill", hit: { ...h0, ...base, lc19: forced || "auto" } } };
        });
      }
      // the cleave's other dead (H2-SP01 pass C wrote their hits): cut too, each its own kind (post19)
      for (const B of S.list) {
        if (!(B.do || []).some((q) => q.hit && q.hit.cleave)) continue;
        B.do = B.do.map((q) => {
          const Hh = q.hit; if (!Hh || !Hh.cleave || Hh.lc19 || isBot19(B) || (B.spec && B.spec.kind === "animal")) return q;
          const A = S.actors[Hh.by]; if (!A || propAt19(A, q.t) !== "laser_blade") return q;
          const R = (A.do || []).find((r) => r.strike && Array.isArray(r.strike.cleave) && r.strike.cleave.includes(B.key));
          if (R && R.strike.lcut === false) return q;
          const i = R ? R.strike.cleave.indexOf(B.key) : 0, cl = R ? R.strike.cleaveLcut : null, fc = Array.isArray(cl) ? cl[i] : cl;
          const forced = typeof fc === "string" && KINDS19.includes(fc) && !/^arm/.test(fc) ? fc : null;
          if (!forced && !isDead19(B)) return q;
          return { ...q, hit: { ...Hh, lean: Hh.lean ?? 0, ht: Hh.ht ?? 0, push: Hh.push ?? 0, stop: false, impact: false, lc19: forced || "auto", lc19s: R ? R.t : q.t } };
        });
      }
    }
    HOOKS.onMount("m19_lasercut", { post: pre19 });
    // ---- geometry (figure units): the cut line through joints J — C (on the spine / the upper arm), u (along the cut), n (normal toward the
    // cut-off piece). Kept relative to the spine (or upper arm), so the line follows the body that is left as it falls.
    function torsoHalf19(B, view) { const jk = (B.spec.body || []).find((b) => b && b.type === "jacket"); return jk ? (view === "front" ? (jk.length === "coat" ? 7.4 : 6.6) : 4.6) : 1.8; }
    function geo19(S, B, c) {
      const J = c.sn.J, kind = c.kind;
      if (/^arm/.test(kind)) { const jk = (B.spec.body || []).some((b) => b && b.type === "jacket"); return { arm: kind === "arm0" ? 0 : 1, halfW: jk ? 3.4 : 1.7 }; }
      const up = V.nrm(V.sub(J.neck, J.hip)), ax = c.dir * c.sn.f, sg = -up[1] * ax >= 0 ? 1 : -1; // p = sg·perp(up) points away from the blade
      const tilt = kind === "diag" ? 46 : kind === "neck" ? 6 : kind === "waist" ? (vrnd(S, B, c.t, "lc19tilt") - 0.5) * 14 : 0, a = tilt * D2R;
      const ua = -Math.sin(a), ub = Math.cos(a); // u = up·ua + p·ub (a + tilt runs down, away from the blade)
      let frac = kind === "waist" ? 0.36 : kind === "diag" ? 0.55 : kind === "neck" ? 28 / 30 : 0.62;
      if ((kind === "waist" || kind === "diag" || (kind === "chest" && up[1] < -0.6)) && c._A) { // the cut runs where the blade is at the contact (kept inside the torso band of its kind; reach fix: chest too, BAND19)
        const prev = CUR; CUR = S;
        try { const A = c._A, ta = aClock(A, c.t), st = actorState(A, ta, S.plate), Ja = actorJoints(A, st, ta), ha = (st.rideS || st.sNow || 1) * (A.spec.height || 1), fa = st.face === -1 ? -1 : 1, Wa = (p) => [st.x + fa * ha * p[0], st.y + ha * p[1]];
          const h = Wa(Ja.sw ? Ja.hand[Ja.sw.hand ?? 1] : Ja.hand[1]), tp = Wa(H.toolTip(Ja, 50)), sn = c.sn, hipW = [sn.x + sn.f * sn.hs * J.hip[0], sn.y + sn.hs * J.hip[1]], nkW = [sn.x + sn.f * sn.hs * J.neck[0], sn.y + sn.hs * J.neck[1]], xs = (hipW[0] + nkW[0]) / 2;
          const u = Math.abs(tp[0] - h[0]) > 1e-3 ? clamp((xs - h[0]) / (tp[0] - h[0]), 0, 1) : 1, yb = h[1] + (tp[1] - h[1]) * u, fb = (hipW[1] - yb) / Math.max(1e-3, hipW[1] - nkW[1]);
          if (Number.isFinite(fb)) frac = clamp(fb, BAND19[kind][0], BAND19[kind][1]); } catch (e) { /* the default height */ } finally { CUR = prev; }
      }
      return { frac, sg, ua, ub, na: ub, nb: -ua, halfW: torsoHalf19(B, J.view) };
    }
    function cutAt19(J, g) {
      if (g.arm != null) { const i = g.arm, d = V.nrm(V.sub(J.elbow[i], J.sh)); return { C: V.lerp(J.sh, J.elbow[i], 0.35), u: [-d[1], d[0]], n: d }; }
      const up = V.nrm(V.sub(J.neck, J.hip)), p = V.mul([-up[1], up[0]], g.sg);
      return { C: V.lerp(J.hip, J.neck, g.frac), u: V.add(V.mul(up, g.ua), V.mul(p, g.ub)), n: V.add(V.mul(up, g.na), V.mul(p, g.nb)), up };
    }
    // the joints at the contact (exactly as renderShot draws them at T) + the stage transform; the cut's geometry
    function snap19(S, B, c) {
      if (c.sn) return c.sn;
      const prev = CUR; CUR = S;
      try {
        const ta = aClock(B, c.t), st = actorState(B, ta, S.plate), J = actorJoints(B, st, ta), s = st.rideS || st.sNow || 1;
        c.sn = { x: st.x, y: st.y, s, hs: s * (B.spec.height || 1), f: st.face === -1 ? -1 : 1, J: JSON.parse(JSON.stringify(J)), expr: st.expr || null, blink: ta + (B.blinkOff || 0) };
      } finally { CUR = prev; }
      c.g = geo19(S, B, c);
      return c.sn;
    }
    // ---- clip shapes (one path, every sub-shape wound the same way: nonzero = their union)
    const area19 = (pts) => { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return a; };
    const poly19 = (pts) => `M${(area19(pts) > 0 ? pts.slice().reverse() : pts).map(P19).join(" L")} Z `;
    const disc19 = (c, r) => `M${g2(c[0] - r)},${g2(c[1])} a${g2(r)},${g2(r)} 0 1,0 ${g2(2 * r)},0 a${g2(r)},${g2(r)} 0 1,0 ${g2(-2 * r)},0 Z `;
    const half19 = (C, u, k) => { const a = V.add(C, V.mul(u, 900)), b = V.sub(C, V.mul(u, 900)); return poly19([a, V.add(a, V.mul(k, 900)), V.add(b, V.mul(k, 900)), b]); };
    function caps19(pts, r, endR) { // a limb: a flat start, round joints, a round end
      let d = "";
      for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue; const q = [(-(b[1] - a[1]) / L) * r, ((b[0] - a[0]) / L) * r]; d += poly19([V.add(a, q), V.add(b, q), V.sub(b, q), V.sub(a, q)]); if (i < pts.length - 1) d += disc19(b, r); }
      return d + disc19(pts[pts.length - 1], endR ?? r);
    }
    const legCaps19 = (J) => [0, 1].map((i) => caps19([J.hip, J.knee[i], J.foot[i], J.toe[i]], 4.5, 4)).join("");
    const armCaps19 = (J, e, h, from) => [0, 1].map((i) => caps19([V.lerp(J.sh, e[i], from), e[i], h[i]], 4, 6.5)).join("");
    function fingers19(J, which) { let d = ""; for (const i of which) { const h = J.hand[i], e = J.elbow[i], an = Math.atan2(h[1] - e[1], h[0] - e[0]); for (const k of [-0.45, 0, 0.45]) d += ` M${P19(h)} l${g2(5 * Math.cos(an + k))},${g2(5 * Math.sin(an + k) + 1.4)}`; } return d; }
    // ---- the cut-off piece: its joints (the rest of the body folded away onto a point the clip drops) and its clip
    function pieceJ19(c) {
      const J = JSON.parse(JSON.stringify(c.sn.J)), g = c.g, cc = cutAt19(J, g), put = (k, p) => { J[k] = J[k].map(() => p.slice()); };
      if (g.arm != null) { const sh = J.sh.slice(), o = 1 - g.arm; J.hip = sh.slice(); J.neck = sh.slice(); put("knee", sh); put("foot", sh); put("toe", sh); J.elbow[o] = sh.slice(); J.hand[o] = sh.slice(); J.head = { ...J.head, c: [sh[0], sh[1] + 5000] }; return J; }
      if (c.kind === "neck") { const hp = J.hip.slice(); for (const k of ["knee", "foot", "toe", "elbow", "hand"]) put(k, hp); return J; }
      const ext = 1.6 + (g.halfW * Math.abs(g.ua)) / Math.max(0.3, g.ub); // the garment's hem reaches past the slanted cut (the clip trims it)
      J.hip = V.sub(cc.C, V.mul(cc.up, ext)); put("knee", J.hip); put("foot", J.hip); put("toe", J.hip);
      return J;
    }
    function pieceClip19(c) {
      const J = c.sn.J, g = c.g, cc = cutAt19(J, g);
      if (g.arm != null) return caps19([cc.C, J.elbow[g.arm], J.hand[g.arm]], 4, 6.5);
      if (c.kind === "neck") return half19(cc.C, cc.u, cc.n);
      return half19(cc.C, cc.u, cc.n) + armCaps19(J, J.elbow, J.hand, 0.25);
    }
    // ---- how the piece falls (stage px, rigid): slides off the cut, turns away from the blade, drops onto the floor line, a small bounce,
    // then lies still. Never below the floor (each frame lifted to it), resting ON it at the end.
    function mot19(c) {
      if (c.mv) return c.mv;
      const sn = c.sn, J = sn.J, s = sn.hs, dir = c.dir, W = (p) => [sn.x + sn.f * s * p[0], sn.y + s * p[1]], cc = cutAt19(J, c.g), floor = sn.y + 0.3 * s;
      // where the body that is left ends up (its fall, 1.6 s on): the piece lands clear beyond it, never on it
      let endX = c._endX !== undefined ? c._endX : null; // motion 19b: a crowd member's cut gives its own (the member has no actor clock)
      if (c._endX === undefined) { const prev = CUR; CUR = c._S; try { const B = c._B, t1 = c.t + 1.6, ta = aClock(B, t1), st = actorState(B, ta, CUR.plate), J1 = actorJoints(B, st, ta), h1 = (st.sNow || 1) * (B.spec.height || 1), f1 = st.face === -1 ? -1 : 1;
        const pts = c.kind === "neck" ? [J1.neck, J1.sh, J1.hip, ...J1.knee, ...J1.foot] : [J1.hip, ...J1.knee, ...J1.foot]; endX = Math.max(...pts.map((p) => dir * (st.x + f1 * h1 * p[0]))) * dir; } catch (e) { endX = null; } finally { CUR = prev; } }
      let M;
      if (c.kind === "neck") {
        const hc = W(J.head.c), r = 11.6 * s, xF = Math.max(40 * s, endX == null ? 0 : dir * (endX + dir * 16 * s - hc[0])); M = { kind: "head", hc, yR: floor - r, xF, s, dir };
      } else {
        const arm = c.g.arm != null, i = c.g.arm;
        const pts = arm ? [[cc.C, 3.4], [J.elbow[i], 3.2], [J.hand[i], 5.5]]
          : [[cc.C, 1.5], [V.add(cc.C, V.mul(cc.u, c.g.halfW)), 1.2], [V.sub(cc.C, V.mul(cc.u, c.g.halfW)), 1.2], [J.neck, 1.5], [J.sh, 3.2], [J.elbow[0], 3.2], [J.elbow[1], 3.2], [J.hand[0], 5.5], [J.hand[1], 5.5], [J.head.c, 10.7]];
        const Pw = pts.map(([p, r]) => [W(p), r * s]), pv = arm ? W(J.elbow[i]) : W(cc.C);
        let thE = dir * (arm ? 115 : c.kind === "diag" ? 100 : 88) * D2R;
        if (arm) { const A0 = W(cc.C), C0 = W(J.hand[i]), a0 = Math.atan2(C0[1] - A0[1], C0[0] - A0[0]), a1 = a0 + thE; thE += Math.round(a1 / Math.PI) * Math.PI - a1; }
        const uW = V.nrm([sn.f * cc.u[0], cc.u[1]]), slideD = (arm ? 0 : c.kind === "diag" ? 9 : 3.5) * s, tS = c.kind === "diag" ? 0.22 : 0.16;
        const slEnd = V.mul(uW, slideD), dxE = dir * Math.max((arm ? 16 : 30) * s, arm || endX == null ? 0 : dir * (endX + dir * 7 * s - pv[0] - slEnd[0])); // the half lands clear of the legs (they tip back the same way)
        const lowAt = (th) => Math.max(...Pw.map(([p, r]) => rotAbout(p, pv, th)[1] + r));
        const dy = floor - (lowAt(thE) + slEnd[1]);
        M = { kind: "rigid", Pw, pv, thE, uW, slideD, tS, dxE, dy, du: arm ? 0.5 : 0.52, t0: arm ? 0 : tS * 0.5, floor, lowAt, s, dir };
      }
      return (c.mv = M);
    }
    function rig19(c, tau) { // → { th, pv, ox, oy }: p' = rotate(p, pv, th) + (ox, oy)
      const M = mot19(c), s = M.s, dir = M.dir;
      if (M.kind === "head") {
        const du = 0.55, u = clamp(tau / du, 0, 1);
        let x = dir * M.xF * u, y = (M.yR - M.hc[1]) * u - 19 * s * 4 * u * (1 - u), th = dir * 230 * D2R * u;
        if (tau > du) { const b = clamp((tau - du) / 0.4, 0, 1), e = 1 - (1 - b) * (1 - b); x += dir * 12 * s * e; th += dir * (12 / 11.6) * e; if (tau - du < 0.18) y -= 3 * s * Math.sin((Math.PI * (tau - du)) / 0.18); }
        return { th, pv: M.hc, ox: x, oy: y };
      }
      const u = clamp((tau - M.t0) / M.du, 0, 1), sl = M.slideD * smooth(clamp(tau / M.tS, 0, 1));
      let th = M.thE * Math.pow(smooth(u), 1.3), ox = M.uW[0] * sl + M.dxE * smooth(u), oy = M.uW[1] * sl + M.dy * u * u;
      const tl = tau - M.t0 - M.du;
      if (tl > 0 && tl < 0.3) { const k = Math.sin((Math.PI * tl) / 0.3) * (1 - tl / 0.3); oy -= 2.2 * s * k; th += dir * 3 * D2R * k; }
      const low = M.lowAt(th) + oy; if (low > M.floor) oy -= low - M.floor; // never through the floor
      return { th, pv: M.pv, ox, oy };
    }
    const app19 = (R, p) => V.add(rotAbout(p, R.pv, R.th), [R.ox, R.oy]);
    // ---- the body that is left, each frame (a body item drawn FIRST: it can change the joints the jacket and the rest of the figure use)
    function mountBody19(S, B) {
      const F = B.F; if (!F || F._lc19) return; HID19(F, "_lc19", true);
      const id = `${String(S.shot.id).replace(/[^a-zA-Z0-9_-]/g, "")}lc19${String(B.key).replace(/[^a-zA-Z0-9_-]/g, "")}`;
      const cpP = el("path", {}, el("clipPath", { id }, el("defs", {}, S.svg))), Z = { on: false, saved: null };
      F.acc.unshift({ a: { type: "lc19_cut" }, def: { make: () => ({}), draw: (o, J, a, st) => rest19(S, B, F, J, st, cpP, id, Z) }, o: {}, g: el("g", {}, F.g) });
      (F.hooks ||= []).push((view, J) => { if (Z.saved && Z.saved[0] === J) { J.elbow = Z.saved[1]; J.hand = Z.saved[2]; } Z.saved = null; }); // the joints back as they were (a cached pose stays whole)
    }
    function rest19(S, B, F, J, st, cpP, id, Z) {
      const ta = ((st && st.t) || 0) - (B.blinkOff || 0), act = B._lc19.cuts.filter((c) => ta >= c.t - 1e-6);
      let d = null;
      const gone = [false, false], e = J.elbow.slice(), h = J.hand.slice();
      let changed = false;
      for (const c of act) { if (!/^arm/.test(c.kind)) continue; snap19(S, B, c); const i = c.g.arm, P = V.lerp(J.sh, J.elbow[i], 0.35); e[i] = P; h[i] = P.slice(); gone[i] = true; changed = true; }
      const D = act.find((c) => !/^arm/.test(c.kind) && c.kind !== "chest");
      if (D) {
        snap19(S, B, D); const cc = cutAt19(J, D.g), keep = V.mul(cc.n, -1);
        if (D.kind === "neck") d = half19(cc.C, cc.u, keep) + legCaps19(J) + armCaps19(J, e, h, 0.25);
        else { e[0] = J.sh.slice(); e[1] = J.sh.slice(); h[0] = J.sh.slice(); h[1] = J.sh.slice(); gone[0] = gone[1] = true; changed = true; d = half19(cc.C, cc.u, keep) + legCaps19(J); }
      }
      if (changed) {
        Z.saved = [J, J.elbow, J.hand]; J.elbow = e; J.hand = h;
        const split = D && D.kind !== "neck";
        let bd = `M${P19(J.hip)} L${P19(J.neck)}`;
        for (let i = 0; i < 2; i++) bd += ` M${P19(J.hip)} L${P19(J.knee[i])} L${P19(J.foot[i])} L${P19(J.toe[i])}`;
        if (!split) for (let i = 0; i < 2; i++) bd += ` M${P19(J.sh)} L${P19(J.elbow[i])} L${P19(J.hand[i])}`;
        F.body.setAttribute("d", bd); if (F.halo) F.halo.setAttribute("d", bd);
        if (F.fingers) F.fingers.setAttribute("d", fingers19(J, [0, 1].filter((i) => !gone[i])));
      }
      (F.hands || []).forEach((hd, i) => { if (gone[i]) hd.setAttribute("display", "none"); else if (hd.removeAttribute) hd.removeAttribute("display"); });
      if (d) { cpP.setAttribute("d", d); if (!Z.on) { F.g.setAttribute("clip-path", `url(#${id})`); Z.on = true; } }
      else if (Z.on) { if (F.g.removeAttribute) F.g.removeAttribute("clip-path"); else F.g.setAttribute("clip-path", ""); cpP.removeAttribute ? cpP.removeAttribute("d") : cpP.setAttribute("d", ""); Z.on = false; }
    }
    // ---- mount, after every kit (OBJ.__sp01Bpost wrapped): the cut kinds in time order, the falls, the piece / glow objects
    const ROT19 = ["waist", "diag", "neck"];
    function bladeKind19(A, Ts) {
      const R = A && (A.do || []).find((r) => r.strike && Math.abs(r.t - Ts) < 0.02), pose = R ? String(R.strike.pose || "") : "";
      const bk = (R && R.strike._kind) || (H.MATRIX ? H.MATRIX.blowKind(pose) : "side");
      if (/cut_low/.test(pose)) return "waist";
      if (/cut_over|cut_rise/.test(pose)) return "neck";
      return bk === "thrust" ? "chest" : bk === "up" ? "neck" : bk === "down" ? "diag" : null; // null = a side / back swing
    }
    let n19 = 0;
    const addObj19 = (S, o) => { o._stage = S; const g = el("g", {}, null); S.objs.push({ o, g, E: OBJ[o.type].make(g, o, `${S.shot.id}lc${n19++}`), sortable: true }); };
    function post19(S) {
      if (!S.m19) return;
      const all = [];
      for (const B of S.list) for (const q of B.do || []) if (q.hit && q.hit.lc19) all.push({ B, q });
      if (!all.length) return;
      all.sort((a, b) => a.q.t - b.q.t);
      let last = null; const strokes = new Map(), dead = new Set();
      for (const { B, q } of all) {
        const Hh = q.hit, T = q.t, A = S.actors[Hh.by] || null;
        if (dead.has(B)) continue;
        const sk = A ? `${A.key}|${Math.round((Hh.lc19s ?? T) * 1000)}` : null;
        let kind = Hh.lc19;
        if (kind === "auto") {
          if (targetLow(B, T)) kind = "chest"; // a body already low / on the floor: burnt through, never split
          else if (Hh.lc19s != null && sk && strokes.has(sk)) { const used = strokes.get(sk); let j = (Math.max(0, ROT19.indexOf(used[0])) + used.length) % 3; for (let n = 0; n < 3 && used.includes(ROT19[j]); n++) j = (j + 1) % 3; kind = ROT19[j]; }
          else { kind = bladeKind19(A, Hh.lc19s ?? T); if (!kind) { kind = vrnd(S, A || B, T, "lc19") < 0.5 ? "waist" : "diag"; if (kind === last) kind = kind === "waist" ? "diag" : "waist"; } }
        }
        if (Hh.lc19 === "auto" && kind !== "neck" && kind !== "chest" && A && propAt19(A, T) === "laser_blade") kind = high19(S, A, B, T, kind); // reach fix: a blade too high for its band takes the head off
        if (sk) { if (!strokes.has(sk)) strokes.set(sk, []); strokes.get(sk).push(kind); }
        last = kind;
        const dir = Math.sign(Hh.dir || 0) || (A ? Math.sign(posBefore(B, T)[0] - posBefore(A, T)[0]) : 0) || -faceBefore(B, T) || 1;
        // no dust puff, no impact burst at this blow (a kit that ignored hit.impact)
        for (let i = S.objs.length - 1; i >= 0; i--) { const o = S.objs[i].o; if ((o.type === "bullet_hit" || o.type === "impact") && o.actor === B.key && (Array.isArray(o.at) ? o.at : [o.at ?? 0]).some((v) => Math.abs(v - T) < 0.06)) { const g = S.objs[i].g; if (g && g.parentNode) g.parentNode.removeChild(g); S.objs.splice(i, 1); } }
        const L = B._lc19 || HID19(B, "_lc19", { cuts: [] });
        if (/^arm/.test(kind)) { if (L.cuts.some((c) => c.kind === kind)) continue; }
        else {
          dead.add(B);
          let fall = kind === "neck" ? "lc19_slump" : kind === "chest" ? null : LEGS19[Math.floor(vrnd(S, B, T, "lc19fall") * 3) % 3];
          if (fall && fall === S._lc19fall) fall = fall === "lc19_slump" ? "crumple" : LEGS19[(LEGS19.indexOf(fall) + 1) % 3];
          if (fall) HID19(S, "_lc19fall", fall);
          const dn = (B.do || []).find((r) => r.down && r.t >= T - 1e-6 && r.t <= T + 0.4);
          if (dn && fall) dn.down = { ...(typeof dn.down === "object" ? dn.down : { style: dn.down }), style: fall, dur: fall === "lc19_slump" ? 0.85 : 0.95, skip13: undefined };
          let gripOn = false; for (const r of B.do || []) { if (r.t > T) break; if (r.grip !== undefined) gripOn = !!r.grip; }
          if (gripOn) { B.do.push({ t: T + 0.02, grip: null }); B.do.sort((a, b) => a.t - b.t); }
        }
        const cut = { t: T, kind, dir, n: L.cuts.length }; HID19(cut, "_S", S); HID19(cut, "_B", B); HID19(cut, "_A", A && propAt19(A, T) === "laser_blade" ? A : null);
        L.cuts.push(cut);
        if (A && cut._A && Hh.lc19s == null) dip19(S, A, B, cut); // reach fix: the wielder dips into the cut (one dip per stroke: its own target)
        if (kind !== "chest") { const o = { type: "lcut19_piece", at: T }; HID19(o, "_B", B); HID19(o, "_cut", cut); addObj19(S, o); }
        const o = { type: "lcut19_fx", at: T }; HID19(o, "_B", B); HID19(o, "_cut", cut); addObj19(S, o);
      }
      for (const B of S.list) if (B._lc19) mountBody19(S, B);
    }
    { const b0 = OBJ.__sp01Bpost; OBJ.__sp01Bpost = (S) => { if (b0) b0(S); post19(S); }; }
    // ---- OBJ lcut19_piece (added by the stage): the cut-off half / head / arm — the victim's own figure at the contact pose, clipped to its
    // side of the cut, falling rigidly (sorted with the actors at the victim's floor line, just in front of the body that is left)
    OBJ.lcut19_piece = {
      make: (g, o) => ({ g, W: el("g", {}, g), F: null }),
      draw: (E, o, t, on, S) => {
        const B = o._B, c = o._cut; if (!B || !c) return;
        const sn = snap19(S, B, c); if (o._z == null) HID19(o, "_z", sn.y + 0.1);
        const tau = t - c.t;
        if (!E.F) { // made on the first frame drawn, whatever its time (the same DOM in any seek order)
          E.F = figure(E.W, B.spec, { tag: `:${S.seed}:lc${B.key}:${c.n}` }); E.Jp = pieceJ19(c);
          const id = `${String(S.shot.id).replace(/[^a-zA-Z0-9_-]/g, "")}lc19p${String(B.key).replace(/[^a-zA-Z0-9_-]/g, "")}${c.n}`;
          el("path", { d: pieceClip19(c) }, el("clipPath", { id }, el("defs", {}, E.g))); E.F.g.setAttribute("clip-path", `url(#${id})`);
          if (c.kind === "neck") (E.F.acc || []).forEach((x) => x.g.setAttribute("display", "none")); // the head alone: no collar under it
        }
        if (!on || tau < 0) { E.W.setAttribute("display", "none"); E.W.setAttribute("transform", ""); return; }
        E.W.setAttribute("display", "inline");
        const R = rig19(c, tau);
        E.W.setAttribute("transform", `translate(${g2(R.ox)},${g2(R.oy)}) rotate(${g2(R.th / D2R)},${g2(R.pv[0])},${g2(R.pv[1])})`);
        const shut = tau >= 0.12;
        draw(E.F, { x: sn.x, y: sn.y, s: sn.s, face: sn.f, joints: E.Jp, expr: sn.expr, exprOver: shut ? { eyes: "closed", mouth: "none", noBlink: true } : { noBlink: true }, t: sn.blink, noShadow: true });
        const keepH = c.g.arm != null ? [c.g.arm] : c.kind === "neck" ? [] : [0, 1];
        if (E.F.fingers) E.F.fingers.setAttribute("d", fingers19(E.Jp, keepH));
        (E.F.hands || []).forEach((hd, i) => hd.setAttribute("display", keepH.includes(i) ? "inline" : "none"));
      },
    };
    // ---- OBJ lcut19_fx (added by the stage): the laser's mark — the blade's path flashes white-hot along the cut (≈ 2 frames, gone by 0.16 s),
    // both cut edges glow white → orange → red → a dark seared line (≈ 0.45 s), 3–6 embers, a thin smoke wisp off each edge; `chest` = a
    // burnt hole through the chest (the blade out of the back) that stays as a dark scorched hole on the falling body
    const HEAT19 = [[0, [255, 255, 255]], [0.06, [255, 241, 184]], [0.12, [255, 179, 71]], [0.2, [255, 116, 38]], [0.3, [200, 56, 26]], [0.42, [110, 31, 16]], [0.55, [46, 24, 18]]];
    function heat19(tau) {
      let a = HEAT19[HEAT19.length - 1][1];
      for (let i = 1; i < HEAT19.length; i++) if (tau < HEAT19[i][0]) { const [t0, c0] = HEAT19[i - 1], [t1, c1] = HEAT19[i], u = (tau - t0) / (t1 - t0); a = c0.map((v, k) => Math.round(v + (c1[k] - v) * u)); break; }
      const ga = tau < 0.06 ? 1 : Math.exp(-(tau - 0.06) / 0.11);
      return { col: `rgb(${a.join(",")})`, glowA: ga < 0.02 ? 0 : ga, glowCol: tau < 0.08 ? "#ffe39a" : "#ff8a3a" };
    }
    const pth19 = (g, at) => el("path", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", ...at }, g);
    OBJ.lcut19_fx = {
      make: (g, o, id) => ({ g, id, smoke: [0, 1, 2, 3].map(() => el("circle", { r: 0, fill: "#bdb7b0", opacity: 0 }, g)), bloom: el("circle", { r: 0, fill: "#fff4d6", opacity: 0 }, g),
        fGlow: pth19(g, { stroke: "#ffd27a", opacity: 0 }), hole: el("circle", { r: 0, fill: "#1a0e0a", opacity: 0 }, g), sGlow: pth19(g, { stroke: "#ff8a3a", opacity: 0 }),
        sCore: pth19(g, { stroke: "#ffffff", opacity: 0 }), fCore: pth19(g, { stroke: "#ffffff", opacity: 0 }), emb: pth19(g, { stroke: "#ffd166", opacity: 0 }) }),
      draw: (E, o, t, on, S) => {
        const B = o._B, c = o._cut; if (!B || !c) return;
        const sn = snap19(S, B, c); if (o._z == null) HID19(o, "_z", sn.y + 0.2);
        const tau = t - c.t, off = () => { for (const k of ["bloom", "fGlow", "hole", "sGlow", "sCore", "fCore", "emb"]) E[k].setAttribute("opacity", 0); E.smoke.forEach((q) => q.setAttribute("opacity", 0)); };
        if (!on || tau < 0) { off(); return; }
        const s = sn.hs, dir = c.dir, chest = c.kind === "chest", W = (p) => [sn.x + sn.f * s * p[0], sn.y + s * p[1]], cc = cutAt19(sn.J, c.g), Cw = W(cc.C), uW = V.nrm([sn.f * cc.u[0], cc.u[1]]), hw = c.g.halfW;
        const H19 = heat19(tau);
        // 1) the blade's path: a white-hot streak along the cut (through the chest and out of the back for a thrust)
        if (tau < 0.16) {
          const a = tau < 0.07 ? 1 : 1 - (tau - 0.07) / 0.09, ln = chest ? [dir, 0] : uW, p0 = V.sub(Cw, V.mul(ln, (chest ? 8 : 17) * s)), p1 = V.add(Cw, V.mul(ln, (chest ? 24 : 17) * s)), dd = `M${P19(p0)} L${P19(p1)}`;
          E.fCore.setAttribute("d", dd); E.fCore.setAttribute("stroke-width", g2(1.1 * s)); E.fCore.setAttribute("opacity", g2(a));
          E.fGlow.setAttribute("d", dd); E.fGlow.setAttribute("stroke-width", g2(5.5 * s)); E.fGlow.setAttribute("opacity", g2(0.7 * a));
          E.bloom.setAttribute("cx", g2(Cw[0])); E.bloom.setAttribute("cy", g2(Cw[1])); E.bloom.setAttribute("r", g2((5 + 5 * (1 - a)) * s)); E.bloom.setAttribute("opacity", g2(0.45 * a));
        } else { E.fCore.setAttribute("opacity", 0); E.fGlow.setAttribute("opacity", 0); E.bloom.setAttribute("opacity", 0); }
        // 2) the cut edges (both sides), or the burnt hole
        const live = B.J && B.cur && B.hsNow, Rw = (p) => [B.cur.x + (B.cur.face === -1 ? -1 : 1) * B.hsNow * p[0], B.cur.y + B.hsNow * p[1]];
        const cR = live ? cutAt19(B.J, c.g) : null, src = [];
        if (chest) {
          const hc = cR ? Rw(cR.C) : Cw, r = 2.3 * s;
          E.hole.setAttribute("cx", g2(hc[0])); E.hole.setAttribute("cy", g2(hc[1])); E.hole.setAttribute("r", g2(r)); E.hole.setAttribute("opacity", tau >= 0.02 ? 1 : 0);
          const ring = disc19(hc, r); E.sCore.setAttribute("d", ring); E.sGlow.setAttribute("d", ring); src.push(hc, hc);
        } else {
          let dd = "";
          if (cR) { const a = Rw(V.add(cR.C, V.mul(cR.u, hw))), b = Rw(V.sub(cR.C, V.mul(cR.u, hw))); dd += `M${P19(a)} L${P19(b)} `; src.push(Rw(cR.C)); }
          const R = rig19(c, tau), a = app19(R, W(V.add(cc.C, V.mul(cc.u, hw)))), b = app19(R, W(V.sub(cc.C, V.mul(cc.u, hw))));
          dd += `M${P19(a)} L${P19(b)}`; src.push(app19(R, Cw));
          E.sCore.setAttribute("d", dd); E.sGlow.setAttribute("d", dd); E.hole.setAttribute("opacity", 0);
        }
        E.sCore.setAttribute("stroke", H19.col); E.sCore.setAttribute("stroke-width", g2((tau < 0.07 ? 1.8 : chest ? 0.9 : 1.3) * s)); E.sCore.setAttribute("opacity", 1);
        E.sGlow.setAttribute("stroke", H19.glowCol); E.sGlow.setAttribute("stroke-width", g2((chest ? 3 : 5.5) * s)); E.sGlow.setAttribute("opacity", g2(0.75 * H19.glowA));
        // 3) embers off the cut (ballistic, gone by 0.6 s)
        if (!E.P) { const r = rng(hash(String(E.id))), n = 3 + Math.floor(r() * 4), L = [];
          for (let i = 0; i < n; i++) { const end = r() < 0.5 ? 1 : -1, base = chest ? Math.atan2(-0.35, dir) : Math.atan2(uW[1] * end, uW[0] * end), an = base + (r() - 0.5) * 0.9, v = (60 + 130 * r()) * s;
            L.push({ t0: 0.01 + 0.04 * r(), vx: Math.cos(an) * v, vy: Math.sin(an) * v - 45 * s * r(), life: 0.22 + 0.3 * r(), p: chest ? V.add(Cw, [dir * 3 * s, 0]) : V.add(Cw, V.mul(uW, end * hw * s)) }); }
          E.P = L; }
        let ed = ""; const G = 540 * s;
        for (const q of E.P) { const u = tau - q.t0; if (u < 0 || u > q.life) continue; const pa = (w) => [q.p[0] + q.vx * w, q.p[1] + q.vy * w + 0.5 * G * w * w], a = pa(Math.max(0, u - 0.03)), b = pa(u); if (b[1] > sn.y + 2) continue; ed += `M${P19(a)} L${P19(b)} `; }
        E.emb.setAttribute("d", ed); E.emb.setAttribute("stroke-width", g2(0.75 * s)); E.emb.setAttribute("opacity", ed ? g2(clamp(1 - tau / 0.6, 0, 1)) : 0);
        // 4) a thin smoke wisp off each edge
        E.smoke.forEach((q, i) => { const p = src[i < 2 ? 0 : 1] || src[0], u = (tau - 0.1 - (i % 2) * 0.3) / 1.4; if (!p || u < 0 || u > 1) { q.setAttribute("opacity", 0); return; }
          q.setAttribute("cx", g2(p[0] + dir * 3 * s * u + 1.5 * s * Math.sin(u * 5 + i))); q.setAttribute("cy", g2(p[1] - 26 * s * u)); q.setAttribute("r", g2((1 + 3.6 * u) * s)); q.setAttribute("opacity", g2(0.26 * (1 - u) * Math.min(1, u * 6))); });
      },
    };
    // ---- motion 19b pass: crowd laser cut + remains START (2026-11-20, owner: the SP01 upgrade — "the crowd the blade kills is cut apart
    // too; a body cut in one shot lies cut in the next") — guide/fights-combat.md "Crowds and remains (19b)". Inside the motion 19 block (its
    // geometry, clips, falls, piece / glow objects). GATED on S.m19 (motion >= 19). Wired without a line outside this block: OBJ.__sp01Bpost
    // wrapped again (after post19), the cut members' C._e25 member hook (outermost) and body items put first on each cut / remains figure.
    // A shot with no laser wielder near a crowd kill and no `cut` / `remains` field is untouched.
    //  A) crowd kills: a plain kill wave (no kit: fire / trample / train / sink / shock / arrow …) whose member dies at t >= 0 is CUT when the
    //     wave says so — `kill: { …, lcut: true | "<kind>" | [kinds] }` or `by: "<actor key>"` (holding a laser_blade then) — or by itself
    //     when a laser_blade wielder stands within reach of the member at its kill time (≤ 1.35 figure heights across, ≤ 0.4 in depth) and no
    //     gun hunts that crowd. `lcut: false` on the wave or the crowd = the old kill. Kinds: forced, else the wielder's blow there (a strike /
    //     sword pose within 0.3 s: side → waist / diag, down → diag, rising → neck, thrust → chest; one stroke's members each a different
    //     one), else seeded waist / diag / neck, never twice running. The member is cut exactly like an actor (lc19 falls, the piece slides off
    //     and lands beyond the legs, the white-hot edge cooling in ≈ 0.45 s, embers, a smoke wisp, no dust puff). A crowd with `freeze` is skipped.
    //  B) remains (the already dead): actor `cut: "<kind>" | "auto"` (or `down: { style, dur: 0, cut }`) on a body lying dead from t 0; crowd
    //     `remains: "laser" | true | { whole?, kinds?, smoulder? }` / `cut: "mix" | "<kind>" | [kinds]` on its dead-from-the-start members
    //     (kill waves at t <= 0, `lie` crowds): drawn as the lying pieces a short gap apart (the upper part laid flat on the floor line when
    //     the body was upright), seared dark edges, eyes shut, NO glow; `smoulder: s` (actor / crowd / remains) = faint smoke for s seconds.
    {
      const LCK19b = new Set(["t", "style", "fx", "dur", "_r2F"]);
      const KIT19b = ["fire", "train", "trample", "sink", "shock", "under", "burn", "arrow", "crush", "blast"];
      const KILL19b = ["waist", "diag", "neck", "chest"];
      const SHUT19b = { eyes: "closed", mouth: "none", noBlink: true };
      const REMW19b = { waist: 0.27, diag: 0.2, neck: 0.15, chest: 0.1, arm: 0.08, whole: 0.2 };
      const fr19b = (k) => { let x = (hash(String(k)) ^ 0x9e3779b9) >>> 0; x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0; x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; }; // hash() alone runs in streaks over sequential keys
      const sid19b = (S) => String(S.shot.id).replace(/[^a-zA-Z0-9_-]/g, "");
      let L0_19b = null;
      const spineL0 = () => { if (L0_19b == null) { const J = joints(POSE.stand()); L0_19b = Math.hypot(J.neck[0] - J.hip[0], J.neck[1] - J.hip[1]); } return L0_19b; };
      const plainK19b = (K) => !!K && Object.keys(K).every((k) => LCK19b.has(k));
      const smOf19b = (v) => (v === true ? 5 : Number.isFinite(v) && v > 0 ? v : 0);
      const crowdIdx19b = (S, c) => (c == null ? [] : (Array.isArray(c) ? c : [c]).map((v) => (typeof v === "number" ? v : S.crowds.findIndex((q) => q.C.id === v))).filter((i) => i >= 0 && S.crowds[i]));
      // which plain wave took each member (-1: none / a kit wave / a gun)
      function waveOf19b(C, members) {
        const ws = C.kill ? (Array.isArray(C.kill) ? C.kill : [C.kill]) : [], res = new Array(members.length).fill(-1);
        const plain = ws.map((W) => !!W && !KIT19b.some((k) => W[k]));
        let prev = new Array(members.length).fill(null);
        for (let w = 0; w < ws.length; w++) {
          if (!plain[w]) continue;
          const C2 = { ...C, kill: ws.slice(0, w + 1).filter((W, i) => plain[i]), _kills: null };
          let out; try { out = crowdKills(C2, members); } catch (e) { return res; }
          out.forEach((K, i) => { if (K && !prev[i] && res[i] < 0) res[i] = w; }); prev = out;
        }
        return res;
      }
      // the wielder's blow at T (a strike, else a sword pose step): { t, kind } (kind null = a side / back swing)
      function bladeAt19b(A, T) {
        let best = null;
        for (const q of A.do || []) if (q.strike && Math.abs(q.t - T) <= 0.3 && (!best || Math.abs(q.t - T) < Math.abs(best.t - T))) best = q;
        if (best) return { t: best.t, kind: bladeKind19(A, best.t), strike: true };
        const pn = (q) => (typeof q.pose === "string" ? q.pose : q.pose && typeof q.pose.base === "string" ? q.pose.base : "");
        const cutting = (n) => /sword|cut|slash|thrust|blade|katana/.test(n) && !/^sword_low$|wind|ready|guard|sheath|high$/.test(n);
        let ps = null;
        for (const q of A.do || []) if (q.pose !== undefined && q.t <= T + 0.05 && q.t >= T - 0.35 && cutting(pn(q)) && (!ps || q.t >= ps.t)) ps = q;
        if (!ps) return null;
        const n = pn(ps);
        return { t: ps.t, kind: /cut_low/.test(n) ? "waist" : /cut_over|cut_rise|rise/.test(n) ? "neck" : /thrust/.test(n) ? "chest" : /cut_down|overhead/.test(n) ? "diag" : null };
      }
      // where a crowd member stands at its kill (as drawCrowd's kill branch; a swarm on an actor reads the actor at T, not this frame)
      function memberAt19b(S, C, members, m, mi, T) {
        const z = C.kind === "zombie", cs0 = crowdState(C, m, T);
        let sw0 = null;
        if (z && cs0.P.behavior === "swarm") {
          const A = typeof cs0.P.on === "string" ? S.actors[cs0.P.on] : null, keep = A ? A.cur : null;
          if (A) { const p = posBefore(A, T); A.cur = { x: p[0], y: p[1] }; }
          try { sw0 = swarmAt(C, members, mi, m, cs0.P, T, S.plate); } finally { if (A) A.cur = keep; }
        }
        const x0 = sw0 ? sw0.x : cs0.x, y0 = sw0 ? sw0.y : cs0.y;
        const f0 = sw0 ? sw0.face : cs0.mv && cs0.mv.u < 1 ? (cs0.mv.tx > cs0.mv.sx ? 1 : -1) : cs0.phased && cs0.P.face !== undefined ? phaseFace(cs0.P, x0, m.face) : cs0.dir || m.face;
        const ms = scaleAt(S.plate, y0, x0, C.ground) * (C.scale || 1), hs = ms * ((m.F.spec && m.F.spec.height) || 1), J0k = joints(z ? POSE.z_stand() : POSE.stand());
        return { x0, y0, f0: f0 === -1 ? -1 : 1, ms, hs, J0k, z, hpx: hs * (12 - J0k.head.c[1]) };
      }
      // ---- A) crowd members killed by the blade: cut
      function crowdCuts19b(S) {
        const sid = sid19b(S), gunC = new Set();
        for (const ob of S.objs) { const o = ob.o; if (o && o.crowd != null && !/^lcut19/.test(o.type)) for (const ci of crowdIdx19b(S, o.crowd)) gunC.add(ci); }
        const cand = [];
        S.crowds.forEach((cw, ci) => {
          const C = cw.C, members = cw.m;
          if (C.kind === "animal" || !C.kill || C.lcut === false || (C.freeze && C.freeze.length) || C.layer === "back") return;
          const kills = crowdKills(C, members), ws = Array.isArray(C.kill) ? C.kill : [C.kill];
          if (!kills.some((K) => K && K.t >= 0 && plainK19b(K))) return;
          const wv = waveOf19b(C, members), seen = new Map();
          members.forEach((m, mi) => {
            const K = kills[mi]; if (!K || K.t < 0 || !plainK19b(K) || !m.F) return;
            const W = wv[mi] >= 0 ? ws[wv[mi]] : null; if (W && W.lcut === false) return;
            const iw = W ? (seen.set(W, (seen.get(W) || 0) + 1), seen.get(W) - 1) : 0;
            const P = memberAt19b(S, C, members, m, mi, K.t), near = (A, k) => { if (!A || A === undefined) return null; const p = posBefore(A, K.t), dx = Math.abs(p[0] - P.x0), dy = Math.abs(p[1] - P.y0); return dx <= 1.35 * k * P.hpx && dy <= 0.4 * k * P.hpx ? dx + 2 * dy : null; };
            const wield = S.list.filter((A) => A.spec && A.spec.kind !== "animal" && propAt19(A, K.t) === "laser_blade");
            const nearest = (k) => { let b = null, bd = Infinity; for (const A of wield) { const d = near(A, k); if (d != null && d < bd) { bd = d; b = A; } } return b; };
            let A = null, forced = null;
            if (W && typeof W.lcut === "string") forced = W.lcut; else if (W && Array.isArray(W.lcut) && W.lcut.length) forced = W.lcut[iw % W.lcut.length];
            if (forced && !KILL19b.includes(forced)) forced = /^arm/.test(forced) ? "waist" : null;
            if (W && W.by != null) { A = S.actors[W.by] || null; if (A && propAt19(A, K.t) !== "laser_blade" && !(W.lcut === true || forced)) return; if (!A && !(W.lcut === true || forced)) return; }
            else if (W && (W.lcut === true || forced)) A = nearest(2);
            else { if (gunC.has(ci)) return; A = nearest(1); if (!A) return; }
            cand.push({ C, members, m, mi, ci, K, P, A, forced, W0: W ? W.sync : undefined });
          });
        });
        if (!cand.length) return;
        cand.sort((a, b) => a.K.t - b.K.t || a.ci - b.ci || a.mi - b.mi);
        const strokes = new Map(), byC = new Map(), snapN = new Map(); let lastK = null, lastF = null;
        for (const R of cand) {
          const { C, members, m, mi, ci, K, A } = R; let P = R.P;
          let kind = R.forced;
          if (!kind) {
            const bl = A ? bladeAt19b(A, K.t) : null, sk = bl ? `${A.key}|${Math.round(bl.t * 1000)}` : null;
            if (sk && strokes.has(sk)) { const used = strokes.get(sk); let j = (Math.max(0, ROT19.indexOf(used[0])) + used.length) % 3; for (let n = 0; n < 3 && used.includes(ROT19[j]); n++) j = (j + 1) % 3; kind = ROT19[j]; }
            else if (bl && bl.kind) kind = bl.kind;
            else { const r = fr19b(`${sid}|${ci}|${mi}|k`); kind = r < 0.4 ? "waist" : r < 0.75 ? "diag" : "neck"; if (kind === lastK) kind = ROT19[(ROT19.indexOf(kind) + 1) % 3]; }
            if (sk) { if (!strokes.has(sk)) strokes.set(sk, []); strokes.get(sk).push(kind); }
          }
          lastK = kind;
          { const bl = A && R.W0 !== false ? bladeAt19b(A, K.t) : null; if (bl) { const sk = `${A.key}|${Math.round(bl.t * 1000)}`, nth = (snapN.get(sk) || 0); snapN.set(sk, nth + 1); K.t = +(bl.t + (bl.strike ? 0 : 0.03) + 0.035 * nth).toFixed(4); P = memberAt19b(S, C, members, m, mi, K.t); } } // the cut lands with the blade: the swing's contact (a stroke through several: 35 ms apart, the blade's way)
          let fall = kind === "neck" ? "lc19_slump" : kind === "chest" ? null : LEGS19[Math.floor(fr19b(`${sid}|${ci}|${mi}|f`) * 3) % 3];
          if (fall && fall === lastF) fall = fall === "lc19_slump" ? "crumple" : LEGS19[(LEGS19.indexOf(fall) + 1) % 3];
          if (fall) lastF = fall;
          const style = fall || K.style || "back", dur = fall === "lc19_slump" ? 0.85 : fall ? 0.95 : K.dur ?? 0.8;
          const pa = A ? posBefore(A, K.t) : null, dir = (pa ? Math.sign(P.x0 - pa[0]) : 0) || -P.f0 || 1;
          const B = { key: `c${ci}m${mi}`, F: m.F, spec: m.F.spec, blinkOff: 0, J: null, cur: null, hsNow: null };
          const c = { t: K.t, kind, dir, n: 0 }; HID19(c, "_S", S); HID19(c, "_B", B); HID19(c, "_A", A);
          c.sn = { x: P.x0, y: P.y0, s: P.ms, hs: P.hs, f: P.f0, J: JSON.parse(JSON.stringify(P.J0k)), expr: P.z ? "zombie" : "worried", blink: K.t };
          { const prev = CUR; CUR = S; try { c.g = geo19(S, B, c); } finally { CUR = prev; } }
          const J1 = downJ(style, 1.6, P.J0k, dur), pts = kind === "neck" ? [J1.neck, J1.sh, J1.hip, ...J1.knee, ...J1.foot] : [J1.hip, ...J1.knee, ...J1.foot];
          c._endX = Math.max(...pts.map((p) => dir * (P.x0 + P.f0 * P.hs * p[0]))) * dir;
          HID19(B, "_lc19", { cuts: [c] });
          mountBody19(S, B);
          if (kind !== "chest") { const o = { type: "lcut19_piece", at: K.t }; HID19(o, "_B", B); HID19(o, "_cut", c); addObj19(S, o); }
          { const o = { type: "lcut19_fx", at: K.t }; HID19(o, "_B", B); HID19(o, "_cut", c); addObj19(S, o); }
          const rec = { m, B, c, style, dur, J0k: P.J0k };
          if (!byC.has(C)) byC.set(C, new Map()); byC.get(C).set(mi, rec);
        }
        for (const [C, map] of byC) {
          const prev = C._e25;
          C._e25 = (C2, m2, mi2, tz, plate, z2) => { const R = map.get(mi2); if (R && R.m === m2 && tz >= R.c.t) { drawCut19b(R, tz); return true; } return prev ? prev(C2, m2, mi2, tz, plate, z2) : null; };
        }
      }
      function drawCut19b(R, tz) { // the body that is left: pure of t (where it stood at the cut, the lc19 fall); the clip is mountBody19's
        const c = R.c, sn = c.sn, tau = tz - c.t, J = downJ(R.style, tau, R.J0k, R.dur);
        R.m.cy = sn.y;
        draw(R.m.F, { x: sn.x, y: sn.y, s: sn.s, face: sn.f, joints: J, expr: sn.expr, exprOver: downExpr(tau, R.dur), t: tz, noShadow: false });
        bodyPuff(R.m.F, null, -1, false);
        R.B.J = J; R.B.cur = { x: sn.x, y: sn.y, face: sn.f }; R.B.hsNow = sn.hs; // lcut19_fx: the edge on the body that is left
      }
      // ---- B) remains: the already dead, cut in an earlier shot
      function pickRem19b(key, spec) {
        let W = REMW19b;
        if (spec && typeof spec === "object" && !Array.isArray(spec)) {
          W = { ...REMW19b }; if (Number.isFinite(spec.whole)) W.whole = Math.max(0, spec.whole);
          if (Array.isArray(spec.kinds)) for (const k of ["waist", "diag", "neck", "chest", "arm"]) if (!spec.kinds.some((v) => v === k || (k === "arm" && /^arm/.test(v)))) W[k] = 0;
        }
        const tot = Object.values(W).reduce((a, b) => a + b, 0) || 1; let r = fr19b(key) * tot;
        for (const [k, w] of Object.entries(W)) if ((r -= w) < 0) return k === "arm" ? (fr19b(key + "|a") < 0.5 ? "arm0" : "arm1") : k;
        return "whole";
      }
      function geoRem19b(B, kind, key, view) { // seeded, never from a frame's joints: the same cut in any seek order
        if (/^arm/.test(kind)) { const jk = (B.spec.body || []).some((b) => b && b.type === "jacket"); return { arm: kind === "arm0" ? 0 : 1, halfW: jk ? 3.4 : 1.7 }; }
        const r1 = fr19b(key + "|t"), r2 = fr19b(key + "|f"), r3 = fr19b(key + "|s");
        const tilt = kind === "diag" ? 38 + 14 * r1 : kind === "neck" ? 6 : kind === "waist" ? (r1 - 0.5) * 16 : 0, a = tilt * D2R, ua = -Math.sin(a), ub = Math.cos(a);
        const frac = kind === "waist" ? 0.3 + 0.22 * r2 : kind === "diag" ? 0.46 + 0.2 * r2 : kind === "neck" ? 28 / 30 : 0.56 + 0.1 * r2;
        return { frac, sg: r3 < 0.5 ? 1 : -1, ua, ub, na: ub, nb: -ua, halfW: torsoHalf19(B, view) };
      }
      // the cut-off piece's rest (stage px, rigid like rig19's end): a short gap off the cut, a small turn; an upright upper part (a body
      // dead sitting / kneeling) is laid down flat beside it onto the body's floor line; never below the floor
      function remPose19b(c, R) {
        const sn = c.sn, s = sn.hs, J = sn.J, W = (p) => [sn.x + sn.f * s * p[0], sn.y + s * p[1]], cc = cutAt19(J, c.g), Cw = W(cc.C), key = R.key;
        const r1 = fr19b(key + "|p1"), r2 = fr19b(key + "|p2"), r3 = fr19b(key + "|p3"), sgn = r1 < 0.5 ? -1 : 1;
        const nW = V.nrm([sn.f * cc.n[0], cc.n[1]]), sp = [sn.f * (J.neck[0] - J.hip[0]), J.neck[1] - J.hip[1]], sl = Math.hypot(sp[0], sp[1]) || 1;
        const upright = -sp[1] / sl > 0.55 && sl > 0.7 * spineL0(), side = Math.abs(nW[0]) > 0.2 ? Math.sign(nW[0]) : sgn;
        let pts, pv, th, off;
        if (c.kind === "neck") { pts = [[J.head.c, 11.6]]; pv = W(J.head.c); th = sgn * (25 + 50 * r2) * D2R; const g = (10 + 8 * r3) * s; off = upright ? [side * (g + 8 * s), 0] : [nW[0] * g, nW[1] * g * 0.5]; }
        else if (c.g.arm != null) { const i = c.g.arm; pts = [[cc.C, 3.4], [J.elbow[i], 3.2], [J.hand[i], 5.5]]; pv = Cw; th = sgn * (10 + 25 * r2) * D2R; const g = (7 + 6 * r3) * s; off = [nW[0] * g, nW[1] * g * 0.5]; }
        else {
          pts = [[cc.C, 1.5], [V.add(cc.C, V.mul(cc.u, c.g.halfW)), 1.2], [V.sub(cc.C, V.mul(cc.u, c.g.halfW)), 1.2], [J.neck, 1.5], [J.sh, 3.2], [J.elbow[0], 3.2], [J.elbow[1], 3.2], [J.hand[0], 5.5], [J.hand[1], 5.5], [J.head.c, 10.7]];
          pv = Cw; const g = (11 + 8 * r3) * s;
          if (upright) { const Hc = W(J.head.c), a0 = Math.atan2(Hc[1] - Cw[1], Hc[0] - Cw[0]); let d = (side > 0 ? 0 : Math.PI) - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; th = d + (r2 - 0.5) * 14 * D2R; off = [side * (g + 6 * s), 0]; }
          else { th = sgn * (4 + 10 * r2) * D2R; off = [nW[0] * g, nW[1] * g * 0.45]; }
        }
        const Pw = pts.map(([p, r]) => [W(p), r * s]), floor = sn.y + 0.3 * s, low0 = Math.max(...Pw.map(([p, r]) => p[1] + r));
        let oy = off[1]; const low = Math.max(...Pw.map(([p, r]) => rotAbout(p, pv, th)[1] + r)) + oy;
        if (upright) oy += floor - low; else { const lim = Math.max(low0, floor); if (low > lim) oy -= low - lim; }
        return { th, pv, ox: off[0], oy };
      }
      const jKey19b = (J, st) => { let k = `${g2(st.x)},${g2(st.y)},${g2(st.s || 1)},${st.face === -1 ? -1 : 1}`; for (const n of ["hip", "neck", "sh"]) k += "|" + P19(J[n]); for (const n of ["elbow", "hand", "knee", "foot"]) for (const p of J[n]) k += "|" + P19(p); return k + "|" + P19(J.head.c) + "|" + g2(J.head.ang || 0); };
      function cap19b(R, J, st) { // first body item on the figure: the joints / place it is drawn with this frame (before the clip item drops the arms)
        const F = R.B.F;
        if (!J || !J.hip || !J.neck || !J.head) return;
        const k = jKey19b(J, st);
        if (k !== R.k) { const s = st.s || 1; R.k = k; R.dirty = true; R.c.sn = { x: st.x, y: st.y, s, hs: s * (F.spec.height || 1), f: st.face === -1 ? -1 : 1, J: JSON.parse(JSON.stringify(J)), expr: R.expr, blink: 0 }; }
        if (!R.c.g) R.c.g = geoRem19b(R.B, R.c.kind, R.key, J.view || "side");
        R.fresh = true; R.z = R.zOf();
      }
      function mountRem19b(S, B, kind, zOf, sm, expr) {
        const F = B.F; if (!F || F._lc19) return;
        const c = { t: -1e9, kind, dir: fr19b(`${sid19b(S)}|${B.key}|d`) < 0.5 ? -1 : 1, n: 0 }; HID19(c, "_S", S); HID19(c, "_B", B); HID19(c, "_A", null);
        HID19(B, "_lc19", { cuts: [c] });
        mountBody19(S, B); // the clip of the body that is left (rest19: its arms go with the upper part after waist / diag)
        const R = { B, c, key: `${sid19b(S)}|${B.key}`, zOf, sm, expr, fresh: false, dirty: true, k: null, z: 0 };
        F.acc.unshift({ a: { type: "lc19b_cap" }, def: { make: () => ({}), draw: (o, J, a, st) => cap19b(R, J, st) }, o: {}, g: el("g", {}, F.g) });
        const o = { type: "lcut19_rem", at: -1e4 }; HID19(o, "_R", R); addObj19(S, o);
      }
      function remains19b(S) {
        const sid = sid19b(S), warn = S._m19bwarn || HID19(S, "_m19bwarn", []);
        for (const A of S.list) {
          if (!A.F || !A.spec || A.spec.kind === "animal" || A._lc19) continue;
          const d0 = (A.do || []).find((q) => q.down && q.t <= 0.01), k0 = A.cut !== undefined ? A.cut : d0 && typeof d0.down === "object" ? d0.down.cut : undefined;
          if (k0 == null || k0 === false) continue;
          if (!d0 && !/^(rest_|lie)/.test(typeof A.pose === "string" ? A.pose : "")) { warn.push(`${A.key}: cut "${k0}" needs a body dead from t 0 (a down step at t 0 with dur 0, or a rest_ / lie pose) — ignored`); continue; }
          const kind = KINDS19.includes(k0) ? k0 : k0 === "auto" || k0 === "mix" || k0 === true ? pickRem19b(`${sid}|${A.key}|rem`, { whole: 0 }) : null;
          if (!kind || kind === "whole") { if (!kind) warn.push(`${A.key}: cut "${k0}" is not a cut (waist | diag | neck | chest | arm0 | arm1 | auto)`); continue; }
          mountRem19b(S, A, kind, () => (A.cur ? A.cur.z ?? A.z ?? A.cur.y : 0), smOf19b(A.smoulder), A.spec.kind === "zombie" || /^z/.test(A.who || "") ? "zombie" : null);
        }
        S.crowds.forEach((cw, ci) => {
          const C = cw.C, members = cw.m, spec = C.remains != null && C.remains !== false ? C.remains : C.cut != null && C.cut !== false ? C.cut : null;
          if (spec == null || C.kind === "animal" || C.layer === "back") return;
          const kills = C.kill ? crowdKills(C, members) : null, lieAll = crowdPhases(C).every((p) => (p.behavior || "idle") === "lie");
          const sm = smOf19b(C.smoulder ?? (spec && typeof spec === "object" && !Array.isArray(spec) ? spec.smoulder : 0));
          members.forEach((m, mi) => {
            const K = kills && kills[mi]; if (!m.F || !(K ? K.t <= 0 : lieAll)) return;
            let kind;
            if (typeof spec === "string" && KINDS19.includes(spec)) kind = spec;
            else if (Array.isArray(spec) && spec.length) kind = spec[mi % spec.length];
            else kind = pickRem19b(`${sid}|${ci}|${mi}|rem`, spec);
            if (!KINDS19.includes(kind)) return; // "whole" (or unknown): left whole
            const B = { key: `c${ci}m${mi}`, F: m.F, spec: m.F.spec, blinkOff: 0 };
            mountRem19b(S, B, kind, () => (C.z ?? m.cy ?? m.y), sm, C.kind === "zombie" ? "zombie" : null);
          });
        });
      }
      function post19b(S) {
        if (!S.m19) return;
        const prev = CUR; CUR = S;
        try { crowdCuts19b(S); } catch (e) { if (window.console) console.warn("motion 19b crowd cut:", e && e.message); }
        try { remains19b(S); } catch (e) { if (window.console) console.warn("motion 19b remains:", e && e.message); }
        finally { CUR = prev; }
      }
      { const b0 = OBJ.__sp01Bpost; OBJ.__sp01Bpost = (S) => { if (b0) b0(S); post19b(S); }; }
      // ---- OBJ lcut19_rem (added by the stage): the cut-off piece of a body that died cut earlier, lying a short gap off the body (the body
      // itself is clipped by mountBody19), both cut edges a dark seared line, a chest hole, optional faint smoke (`smoulder`). Drawn from the
      // place / joints the body was drawn with THIS frame (cap19b); hidden in a frame the body is not drawn.
      OBJ.lcut19_rem = {
        make: (g) => ({ g, W: el("g", {}, g), F: null, halo: pth19(g, { stroke: "#140c0a", opacity: 0 }), core: pth19(g, { stroke: "rgb(46,24,18)", opacity: 0 }),
          hole: el("circle", { r: 0, fill: "#1a0e0a", opacity: 0 }, g), smoke: [0, 1, 2, 3, 4, 5].map(() => el("circle", { r: 0, fill: "#bdb7b0", opacity: 0 }, g)) }),
        draw: (E, o, t, on, S) => {
          const R = o._R;
          const off = () => { E.W.setAttribute("display", "none"); for (const k of ["halo", "core", "hole"]) E[k].setAttribute("opacity", 0); E.smoke.forEach((q) => q.setAttribute("opacity", 0)); };
          if (!R || !on || !R.fresh || !R.c.sn || !R.c.g) { off(); if (R) R.fresh = false; return; }
          R.fresh = false; HID19(o, "_z", R.z + 0.05);
          const c = R.c, sn = c.sn, s = sn.hs, kind = c.kind, W = (p) => [sn.x + sn.f * s * p[0], sn.y + s * p[1]];
          if (R.dirty || !E.P) { R.dirty = false; E.P = remPose19b(c, R); if (kind !== "chest") { E.Jp = pieceJ19(c); E.clipD = pieceClip19(c); } }
          const cc = cutAt19(sn.J, c.g), hw = c.g.halfW, Pp = E.P, src = [];
          let ed;
          if (kind === "chest") {
            E.W.setAttribute("display", "none");
            const hc = W(cc.C), r = 2.3 * s; E.hole.setAttribute("cx", g2(hc[0])); E.hole.setAttribute("cy", g2(hc[1])); E.hole.setAttribute("r", g2(r)); E.hole.setAttribute("opacity", 1);
            ed = disc19(hc, r); src.push(hc, hc);
          } else {
            if (!E.F) {
              E.F = figure(E.W, R.B.F.spec, { tag: `:${S.seed}:lr${R.B.key}` });
              const id = `${sid19b(S)}lr19${String(R.B.key).replace(/[^a-zA-Z0-9_-]/g, "")}`;
              E.cp = el("path", {}, el("clipPath", { id }, el("defs", {}, E.g))); E.F.g.setAttribute("clip-path", `url(#${id})`);
              if (kind === "neck") (E.F.acc || []).forEach((x) => x.g.setAttribute("display", "none"));
            }
            if (E.cpD !== E.clipD) { E.cp.setAttribute("d", E.clipD); E.cpD = E.clipD; }
            E.W.setAttribute("display", "inline");
            E.W.setAttribute("transform", `translate(${g2(Pp.ox)},${g2(Pp.oy)}) rotate(${g2(Pp.th / D2R)},${g2(Pp.pv[0])},${g2(Pp.pv[1])})`);
            draw(E.F, { x: sn.x, y: sn.y, s: sn.s, face: sn.f, joints: E.Jp, expr: sn.expr, exprOver: SHUT19b, t: 0, noShadow: true });
            const keepH = c.g.arm != null ? [c.g.arm] : kind === "neck" ? [] : [0, 1];
            if (E.F.fingers) E.F.fingers.setAttribute("d", fingers19(E.Jp, keepH));
            (E.F.hands || []).forEach((hd, i) => hd.setAttribute("display", keepH.includes(i) ? "inline" : "none"));
            const a = W(V.add(cc.C, V.mul(cc.u, hw))), b = W(V.sub(cc.C, V.mul(cc.u, hw)));
            ed = `M${P19(a)} L${P19(b)} M${P19(app19(Pp, a))} L${P19(app19(Pp, b))}`; E.hole.setAttribute("opacity", 0);
            src.push(W(cc.C), app19(Pp, W(cc.C)));
          }
          E.core.setAttribute("d", ed); E.core.setAttribute("stroke-width", g2(1.3 * s)); E.core.setAttribute("opacity", 1);
          E.halo.setAttribute("d", ed); E.halo.setAttribute("stroke-width", g2(2.6 * s)); E.halo.setAttribute("opacity", 0.35);
          // smoulder: thin smoke rising off the seared edges, fading out by `smoulder` s into the shot
          const sm = R.sm, fade = sm > 0 ? clamp(1 - t / sm, 0, 1) : 0;
          E.smoke.forEach((q, i) => { const p = src[i % 2]; if (!p || fade <= 0) { q.setAttribute("opacity", 0); return; }
            const u = (t * 0.55 + i * 0.37 + fr19b(R.key + "|sm" + i)) % 1;
            q.setAttribute("cx", g2(p[0] + 2.5 * s * Math.sin(u * 5 + i) + 3 * s * u)); q.setAttribute("cy", g2(p[1] - 24 * s * u)); q.setAttribute("r", g2((0.8 + 3.2 * u) * s));
            q.setAttribute("opacity", g2(0.2 * (1 - u) * Math.min(1, u * 5) * fade)); });
        },
      };
    }
    // ---- motion 19b pass: crowd laser cut + remains END
  }
  // ---- motion 19 pass: laser cut END (stage)
  // ---- motion 20 pass: carry START (stage, 2026-11-20, owner: "support a person, carry a person, put a person down" — SP01 7:04) —
  // guide/everyday-acting.md "Carry, lift, set down, support (motion 20)". GATED: only a shot with h2/cast.json `motion >= 20` or its own
  // `stage.motion >= 20` (decided at mount) that has a `lift` / `set_down` / `support` step gets a plan; everything else goes straight through.
  // Steps (on the carrier / helper):
  //   lift: { target, carry?: "shoulder" | "arms" | "back", dur? (1.2; 0 = already carried from t), at?: [x, y] (where he kneels), face?, walk? (s) }
  //   set_down: { target, to?: [x, y], pose?: "lie_back" | "lie_side" | "sit_floor" | "sit_wall", face?, dur? (1.2), end? ("kneel") }
  //   support: { target, side?: "near" | "far", hold?: "waist", weak?: true | "<pose>" } | null
  // Mount (H2_E025.mount chain, pre: BEFORE every kit): the steps become the carrier's go / face / pose / hands steps, the rider's end-of-carry
  // teleport, + a plan on both actors (A._m20 rider, A._m20c carrier). Draw: actorState / actorJoints are wrapped — the rider's root follows
  // the carrier's shoulder / hip, her joints travel continuously (bone-length blend, per-part lag: hips lead, arms trail, the head last) from
  // the exact frame before the lift into the carried pose, from it into the set-down pose; the carrier's hands are IK'd onto points of her
  // body every frame. All pure functions of t (caches are values at fixed times): seek-safe. Old `on` + `draped` shots are untouched.
  {
    const M20c = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 20); };
    const hid20 = (o, k, v) => { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); return v; };
    const L2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    const ramp20 = (t, a, b) => (b <= a ? (t >= a ? 1 : 0) : smooth(clamp((t - a) / (b - a), 0, 1)));
    const RIDE_POSE = { shoulder: "draped", arms: "cradled", back: "ride_back_limp", hip: "ride_hip" }; // hip: motion 54 (E041 pass C, a child on the hip)
    const CARRY_POSE = { shoulder: "fireman", arms: "cradle_carry", back: "carry_back", hip: "hip_carry" };
    const HEAVE_POSE = { shoulder: "m20_heave", arms: "m20_heave_arms", back: "m20_heave_back", hip: "hip_heave" };
    const G20 = new Map(); // carrier keys whose joints are being read as an anchor (no hand IK inside: breaks the recursion)
    const guard = (k, fn) => { G20.set(k, (G20.get(k) || 0) + 1); try { return fn(); } finally { const n = G20.get(k) - 1; if (n > 0) G20.set(k, n); else G20.delete(k); } };
    const rotAbout = (p, c, deg) => { const r = deg * D2R, cs = Math.cos(r), sn = Math.sin(r); return [c[0] + (p[0] - c[0]) * cs - (p[1] - c[1]) * sn, c[1] + (p[0] - c[0]) * sn + (p[1] - c[1]) * cs]; };
    // two-bone IK, the elbow on the right-hand perpendicular of the reach (forward → elbow down, down → elbow back, behind → elbow up-back)
    const ik20 = (S0, T, l1, l2) => {
      const dx = T[0] - S0[0], dy = T[1] - S0[1], dist = Math.hypot(dx, dy) || 0.001, d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, dist));
      const base = Math.atan2(dy, dx), al = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
      return [[S0[0] + l1 * Math.cos(base + al), S0[1] + l1 * Math.sin(base + al)], [S0[0] + d * Math.cos(base), S0[1] + d * Math.sin(base)]];
    };
    const hsSt = (A, st) => (st.rideS || st.sNow || 1) * (A.spec.height || 1);
    // a joint set in another frame (root x, y, facing f, px per unit hs) — world positions kept exactly
    const reframe = (K, x, y, f, hs) => {
      const P = (p) => [(K.x + K.f * p[0] * K.hs - x) / (f * hs), (K.y + p[1] * K.hs - y) / hs], J = K.J;
      return { ...J, hip: P(J.hip), neck: P(J.neck), sh: P(J.sh), up: [J.up[0] * K.f * f, J.up[1]], knee: J.knee.map(P), foot: J.foot.map(P), toe: J.toe.map(P), elbow: J.elbow.map(P), hand: J.hand.map(P), head: { ...J.head, c: P(J.head.c), ang: J.head.ang * K.f * f } };
    };
    const world = (K) => { const P = (p) => [K.x + K.f * p[0] * K.hs, K.y + p[1] * K.hs], J = K.J; return { hip: P(J.hip), neck: P(J.neck), sh: P(J.sh), knee: J.knee.map(P), foot: J.foot.map(P), hand: J.hand.map(P), head: { c: P(J.head.c) } }; };
    const lag = (u) => ({ legs: smooth(u), body: smooth(clamp((u - 0.06) / 0.94, 0, 1)), arms: smooth(clamp((u - 0.16) / 0.84, 0, 1)), head: smooth(clamp((u - 0.24) / 0.76, 0, 1)) });
    // K = { J, x, y, f, hs, z }: blend two placed joint sets (a body's frame switches at u 0.5), nothing below the floor line
    const blend20 = (A, B, u, floorY) => {
      u = clamp(u, 0, 1); const F = u < 0.5 ? A : B, hs = lerp(A.hs, B.hs, u);
      let J = H.blendJ2(reframe(A, F.x, F.y, F.f, hs), reframe(B, F.x, F.y, F.f, hs), lag(u));
      if (floorY != null) {
        const ym = (floorY - F.y) / hs + 2.5, C = (p) => (p[1] > ym ? [p[0], ym] : p);
        J = { ...J, hip: C(J.hip), neck: C(J.neck), sh: C(J.sh), knee: J.knee.map(C), foot: J.foot.map(C), toe: J.toe.map(C), elbow: J.elbow.map(C), hand: J.hand.map(C), head: { ...J.head, c: C(J.head.c) } };
      }
      return { J, x: F.x, y: F.y, f: F.f, hs, z: u < 0.5 ? A.z : B.z };
    };
    // a body as the engine draws it at t (depth 0, as rendered) — the frozen ends of a transition
    const baseK = (B, t) => { const s = actorState(B, t, CUR.plate, 0), J = actorJoints(B, s, t); return { J, x: s.x, y: s.y, f: s.face || 1, hs: hsSt(B, s), z: s.z ?? s.y }; };
    const worldOf = (B, t, d) => { const s = actorState(B, t, CUR.plate, d + 1), J = s._m20J || actorJoints(B, s, t, d + 1); return world({ J, x: s.x, y: s.y, f: s.face || 1, hs: hsSt(B, s) }); };
    // where the carrier's hands hold the body (world points from its world joints W)
    const GRIPS = {
      shoulder: (W) => [L2(W.hip, W.knee[0], 0.3), L2(W.hip, W.knee[0], 0.8)],
      arms: (W) => [L2(W.hip, W.knee[0], 0.6), L2(W.hip, W.sh, 0.2)],
      back: (W) => [L2(W.hip, W.knee[0], 0.5), L2(W.hip, W.knee[1], 0.5)],
      hip: (W, st) => [L2(W.hip, W.knee[0], 0.22), st && st.prop ? null : L2(W.sh, W.hip, 0.45)], // motion 54: under her seat + on her back (a hand holding a prop stays on it)
      lay: (W) => [L2(W.neck, W.head.c, 0.4), L2(W.sh, W.hip, 0.35)],
      sit: (W) => [L2(W.sh, W.hip, 0.25), L2(W.hip, W.knee[0], 0.5)],
    };
    // the carried body on the carrier at t: its root from his live joints, the carried pose + limp swing
    function rideAt(R, B, t, d) {
      const C = CUR.actors[R.by];
      const { cs, cJ } = guard(R.by, () => { const cs = actorState(C, t, CUR.plate, d + 1); return { cs, cJ: actorJoints(C, cs, t, d + 1) }; });
      const sC = cs.rideS || cs.sNow || 1, hsC = sC * (C.spec.height || 1), hsR = sC * (B.spec.height || 1), cF = cs.face || 1, W = (p) => [cs.x + cF * p[0] * hsC, cs.y + p[1] * hsC];
      let a, f, dz;
      if (R.kind === "arms") { a = W([cJ.hip[0] + 8, cJ.hip[1] - 2]); f = -cF; dz = 0.5; } // across his forearms, head forward
      else if (R.kind === "back") { a = W([cJ.hip[0] - 12, cJ.hip[1] - 9]); f = cF; dz = -0.5; }
      else if (R.kind === "hip") { a = W([cJ.hip[0] + 8, cJ.hip[1] + 2]); f = cF; dz = 0.5; } // motion 54: astride his hip, facing his way
      else { const q = W([cJ.sh[0] + 1.5, cJ.sh[1] + 1]); a = [q[0], q[1] - 2 * hsR]; f = -cF; dz = 0.5; } // = the `on` placement
      let J = joints(poseOf(R.kind === "hip" && CUR && CUR.m55 && POSE.ride_hip45 ? "ride_hip45" : RIDE_POSE[R.kind])); // H2-E045 pass F: m55 hip ride = clean straddle (ride_hip45)
      // limp swing: the arms / head / shins of a carried body trail the carrier's bounce, settling after the lift
      const mv = cs.moving && !cs.moving.pose, ph = cs.movePh || 0, run = mv && /run|sprint/.test(cs.moving.gait || "");
      let th = mv ? (run ? 9 : 5) * Math.sin(2 * Math.PI * 2 * ph - 1.1) : 1.2 * Math.sin(t * 2.4 + 0.7);
      const tau = t - R.tr; if (tau >= 0 && tau < 2) th += 9 * Math.exp(-tau / 0.35) * Math.sin(tau * 9);
      const ra = (i, k) => { J.elbow[i] = rotAbout(J.elbow[i], J.sh, th * k); J.hand[i] = rotAbout(J.hand[i], J.sh, th * k); };
      J = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice(), foot: J.foot.slice(), toe: J.toe.slice(), head: { ...J.head, ang: J.head.ang + th * 0.6 } };
      if (R.kind === "hip") th *= 0.45; // a child holding on: only a little bounce
      ra(0, 1); ra(1, 0.8);
      if (R.kind !== "arms") for (let i = 0; i < 2; i++) { J.foot[i] = rotAbout(J.foot[i], J.knee[i], th * 0.5); J.toe[i] = rotAbout(J.toe[i], J.knee[i], th * 0.5); }
      const dv25 = M25() && cs.moving && !cs.moving.pose && !cs.moving.cycle && cs.moving.depth; // (the carrier's joints here are read one level deep: side view)
      if (dv25 === "front" || dv25 === "back") return depthRide25(R, cs, { ...cJ, view: dv25 }, J, W, hsR, sC, f, th); // motion 25: carried along the depth
      if (R.kind === "hip") { // her arm round his neck (IK onto his neck, in her frame)
        const T = W([cJ.neck[0] - 1, cJ.neck[1] + 3]), r0 = [a[0], a[1] + 46 * hsR], tl = [(T[0] - r0[0]) / (f * hsR), (T[1] - r0[1]) / hsR];
        const [e, h] = ik20(J.sh, tl, Math.hypot(J.elbow[1][0] - J.sh[0], J.elbow[1][1] - J.sh[1]) || 15, Math.hypot(J.hand[1][0] - J.elbow[1][0], J.hand[1][1] - J.elbow[1][1]) || 14);
        J.elbow[1] = e; J.hand[1] = h;
      }
      const m = turnM(cs, t); if (m !== 1) { J = squashJ(J, m); a = [cs.x + (a[0] - cs.x) * m, a[1]]; }
      return { J, x: a[0], y: a[1] + 46 * hsR, f, hs: hsR, s: sC, z: (cs.z ?? cs.y) + dz };
    }
    // motion 25 (2026-11-21): a carried body while the carrier walks toward / away from the camera (front / back view). Shoulder: her hips on
    // his shoulder, the shins hanging down in front of his chest, the body, arms and head (upside down) hanging down his back — drawn
    // behind him seen from the front, in front of him seen from behind. Arms: across his forearms, side-on (her length across the screen),
    // in front of him. Back (piggyback): behind him, the head over his shoulder, the legs round his waist, the arms over his shoulders.
    function depthRide25(R, cs, cJ, J0, W, hsR, sC, f0, th) {
      const v = cJ.view, z0 = cs.z ?? cs.y, O = [-1, 1];
      if (R.kind === "arms") {
        const xs = [J0.hip, J0.neck, J0.head.c, ...J0.knee, ...J0.foot].map((p) => p[0]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, hp = W([cJ.hip[0], cJ.hip[1] - 2]);
        return { J: J0, x: hp[0] - f0 * cx * hsR, y: hp[1] + 46 * hsR, f: f0, hs: hsR, s: sC, z: z0 + (v === "front" ? 0.5 : -0.5) };
      }
      const H = [0, -46];
      let J;
      if (R.kind === "hip") { // motion 54: the child on his hip seen from the front / back — at his side, astride, an arm over his shoulder
        const knee = O.map((o) => [o * 8, -43]), foot = knee.map((k, i) => rotAbout([k[0] + O[i] * 1.5, -30], k, th * 0.4)), toe = foot.map((q, i) => [q[0] + O[i] * 1.4, q[1] + 0.8]);
        const neck = [0, -76], sh = [0, -73], elbow = [[-8, -64], [-6, -82]], hand = [[-5, -54], [-15, -80]];
        J = { view: v, hip: H, neck, sh, up: [0, -1], knee, foot, toe, elbow, hand, head: { c: [0, -85.5], ang: th * 0.3 }, air: true };
        const hp = W([cJ.hip[0] + 9, cJ.hip[1] - 7]);
        return { J, x: hp[0], y: hp[1] + 46 * hsR, f: 1, hs: hsR, s: sC, z: z0 + (v === "front" ? 0.5 : -0.5) };
      }
      if (R.kind === "back") {
        const knee = O.map((o) => [o * 12, -44]), foot = knee.map((k, i) => rotAbout([O[i] * 13.5, -27], k, th * 0.4)), toe = foot.map((q, i) => [q[0] + O[i] * 1.4, q[1] + 0.8]);
        const neck = [3, -75], sh = [3, -72], elbow = O.map((o) => [3 + o * 9, -63]), hand = O.map((o) => [3 + o * 3, -57]);
        J = { view: v, hip: H, neck, sh, up: [0.1, -1], knee, foot, toe, elbow, hand, head: { c: [6, -84], ang: 8 + th * 0.4 }, air: true };
        const hp = W([cJ.hip[0], cJ.hip[1] - 10]);
        return { J, x: hp[0], y: hp[1] + 46 * hsR, f: 1, hs: hsR, s: sC, z: z0 + (v === "front" ? -0.5 : 0.5) };
      }
      // shoulder (fireman's carry seen end-on)
      const knee = O.map((o) => [o * 2.4, H[1] + 7]), foot = knee.map((k, i) => rotAbout([k[0] + O[i] * 0.8, k[1] + 21], k, th * 0.5)), toe = foot.map((q, i) => [q[0] + O[i] * 1.2, q[1] + (v === "front" ? 1.2 : -0.5)]);
      const neck = [-0.5, H[1] + 25], sh = [-0.5, H[1] + 22], elbow = O.map((o) => rotAbout([sh[0] + o * 4.5, sh[1] + 13], sh, th)), hand = elbow.map((e, i) => rotAbout([e[0] + O[i] * 1, e[1] + 13], sh, th));
      J = { view: v, hip: H, neck, sh, up: [0, 1], knee, foot, toe, elbow, hand, head: { c: [neck[0], neck[1] + 9.5], ang: 180 + th * 0.6 }, air: true };
      const hp = W([cJ.sh[0] + 6, cJ.sh[1] - 1.5]);
      return { J, x: hp[0], y: hp[1] + 46 * hsR, f: 1, hs: hsR, s: sC, z: z0 + (v === "front" ? -0.5 : 0.5) };
    }
    // a supported walker beside its helper at t: limping on his root, an arm over his shoulders
    function supAt(U, B, t, d) {
      const C = CUR.actors[U.by];
      const { cs, cJ } = guard(U.by, () => { const cs = actorState(C, t, CUR.plate, d + 1); return { cs, cJ: actorJoints(C, cs, t, d + 1) }; });
      const sC = cs.rideS || cs.sNow || 1, hsC = sC * (C.spec.height || 1), hsR = sC * (B.spec.height || 1), cF = cs.face || 1, Wc = (p) => [cs.x + cF * p[0] * hsC, cs.y + p[1] * hsC];
      // one configuration: her place beside him in a view, her pose, her arm IK'd over his shoulders
      const cfg = (view, P) => {
        let x, y, z, arm, T;
        if (view === "side") { x = cs.x + cF * 5 * hsC; y = cs.y + (U.side === "far" ? -6 : 6) * hsC; z = (cs.z ?? cs.y) + (U.side === "far" ? -0.5 : 0.5); arm = 0; T = Wc([cJ.sh[0] + 1, cJ.sh[1] + 1]); }
        else { x = cs.x - cF * 22 * hsC; y = cs.y; z = (cs.z ?? cs.y) + 0.1; arm = 1; const n = Wc(cJ.neck); T = [n[0] + cF * 7 * hsC, n[1] + 3 * hsC]; }
        let J = joints(P);
        if (view !== "side") J = { ...J, neck: rotAbout(J.neck, J.hip, 7), sh: rotAbout(J.sh, J.hip, 7), head: { ...J.head, c: rotAbout(J.head.c, J.hip, 7) }, elbow: J.elbow.map((p) => rotAbout(p, J.hip, 7)), hand: J.hand.map((p) => rotAbout(p, J.hip, 7)) }; // her weight on him
        const tl = [(T[0] - x) / (cF * hsR), (T[1] - y) / hsR], [e, h] = ik20(J.sh, tl, Math.hypot(J.elbow[arm][0] - J.sh[0], J.elbow[arm][1] - J.sh[1]) || 15, Math.hypot(J.hand[arm][0] - J.elbow[arm][0], J.hand[arm][1] - J.elbow[arm][1]) || 14);
        J = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() }; J.elbow[arm] = e; J.hand[arm] = h;
        return { J, x, y, f: cF, hs: hsR, s: sC, z };
      };
      const gaitP = (view, ph) => (view === "side" ? CYCLE.limp_supported(ph) : view === "back" ? CYCLE.limp_supported_back(ph) : { ...H.depthWalk(ph * 0.9, "front", { run: 0 }), view: "front" });
      const still = () => cfg("side", POSE.m20_lean_on());
      const mv = cs.moving && !cs.moving.pose && !cs.moving.cycle ? cs.moving : null;
      if (mv) { const view = mv.depth || "side", o = cfg(view, gaitP(view, cs.movePh || 0)), tau = t - mv.t0; return tau < 0.35 && mv.fromStill !== false ? blend20(still(), o, tau / 0.35, null) : o; } // she sets off with him
      const pg = cs.prevGait, tau = t - cs.poseT;
      if (cs.prevPose === "__gait" && pg && tau >= 0 && tau < 0.4) { const view = pg.depth || "side"; return blend20(cfg(view, gaitP(view, pg.ph || 0)), still(), tau / 0.4, null); } // and stops with him
      return still();
    }
    // a carrier who turns with a body on him: both swing round his root over 0.24 s (x squashed through zero) instead of a mirror pop
    const TURN20 = 0.24, turnM = (cs, t) => (cs.faceT != null && cs.prevFace != null && cs.prevFace !== cs.face && t >= cs.faceT && t < cs.faceT + TURN20 ? -Math.cos(Math.PI * (t - cs.faceT) / TURN20) : 1);
    const squashJ = (J, m) => { const X = (p) => [p[0] * m, p[1]]; return { ...J, hip: X(J.hip), neck: X(J.neck), sh: X(J.sh), up: [J.up[0] * m, J.up[1]], knee: J.knee.map(X), foot: J.foot.map(X), toe: J.toe.map(X), elbow: J.elbow.map(X), hand: J.hand.map(X), head: { ...J.head, c: X(J.head.c) } }; };
    const put = (st, B, o, z) => { st.x = o.x; st.y = o.y; st.face = o.f; st.sNow = o.hs / (B.spec.height || 1); st.sBase = st.sNow; st.mul = 1; st.rideS = null; st.z = z ?? o.z; st.moving = null; st._m20J = o.J; };
    // E041 group D crash fix (2026-12-02, ungated): a cached key (K0 / KE / KS / KB) whose own computation reads this rider again inside
    // its window (a `down` inside a support's let-go blend: KB = baseK(end) → the fall's start state → KB again …) recursed forever
    // ("Maximum call stack size exceeded"). Re-entered while being computed, the rider keeps its own state — only that path, which could
    // never finish before, draws differently.
    const once20 = (o, k, fn) => { if (o[k]) return o[k]; if (o["_b" + k]) return null; o["_b" + k] = true; try { return (o[k] = fn()); } finally { o["_b" + k] = false; } };
    function riderState(B, st, t, d, P) {
      for (const R of P.rides) {
        if (t < R.tg || (R.sd && t >= R.sd.te)) continue;
        let o = rideAt(R, B, t, d), z = o.z;
        if (t < R.tr) { const K0 = once20(R, "K0", () => baseK(B, R.tg - 1e-4)); if (!K0) return; o = blend20(K0, o, (t - R.tg) / (R.tr - R.tg), K0.y); z = (t - R.tg) / (R.tr - R.tg) < 0.55 ? K0.z : o.z; }
        else if (R.sd && t >= R.sd.tm) { const KE = once20(R, "KE", () => baseK(B, R.sd.te)); if (!KE) return; const u = (t - R.sd.tm) / (R.sd.te - R.sd.tm); o = blend20(o, KE, u, KE.y); z = u > 0.45 ? KE.z : o.z; }
        put(st, B, o, z); return;
      }
      for (const U of P.sups) {
        if (t < U.t0 || t >= U.tEnd) continue;
        if (t >= U.t1) { const KS = once20(U, "KS", () => supAt(U, B, U.t1 - 1e-4, 0)), KB = KS && once20(U, "KB", () => baseK(B, U.tEnd)); if (!KS || !KB) return; put(st, B, blend20(KS, KB, (t - U.t1) / (U.tEnd - U.t1), KB.y)); return; }
        let o = supAt(U, B, t, d);
        if (t < U.t0 + 0.4) { const K0 = once20(U, "K0", () => baseK(B, U.t0 - 1e-4)); if (!K0) return; o = blend20(K0, o, (t - U.t0) / 0.4, null); }
        put(st, B, o); return;
      }
    }
    const leanJ = (J, deg) => { const c = J.hip, R = (p) => rotAbout(p, c, deg), r = deg * D2R; return { ...J, neck: R(J.neck), sh: R(J.sh), up: [J.up[0] * Math.cos(r) - J.up[1] * Math.sin(r), J.up[0] * Math.sin(r) + J.up[1] * Math.cos(r)], elbow: J.elbow.map(R), hand: J.hand.map(R), head: { ...J.head, c: R(J.head.c), ang: J.head.ang + deg * 0.5 } }; };
    const handsIK = (A, st, J, g, w, only) => {
      const hs = hsSt(A, st), f = st.face || 1, O = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() };
      for (let i = 0; i < 2; i++) {
        if (!g[i] || (only != null && i !== only)) continue;
        const T = L2(J.hand[i], [(g[i][0] - st.x) / (f * hs), (g[i][1] - st.y) / hs], w);
        const [e, h] = ik20(O.sh, T, Math.hypot(J.elbow[i][0] - J.sh[0], J.elbow[i][1] - J.sh[1]) || 15, Math.hypot(J.hand[i][0] - J.elbow[i][0], J.hand[i][1] - J.elbow[i][1]) || 14);
        O.elbow[i] = e; O.hand[i] = h;
      }
      return O;
    };
    // a pose step right where a walk ends blends from the HELD pose (engine rule) — a kneel at the end of the approach / a set-down at the
    // end of a carry would pop out of the stride: ease out of the frame drawn just before it instead (0.3 s)
    const easeIn20 = (A, t, d, J, ts, P) => {
      if (!(t >= ts && t < ts + 0.3)) return J;
      const c = (P._kc ||= {}), key = ts + ":" + (d ? 1 : 0);
      const K = c[key] || (c[key] = (() => { const s = actorState(A, ts - 1e-4, CUR.plate, d); return actorJoints(A, s, ts - 1e-4, d); })());
      return K && K.view === J.view ? H.blendJ2(K, J, smooth((t - ts) / 0.3)) : J;
    };
    function carrierJ(A, st, t, d, J, P) {
      for (const R of P.rides) { if (R.ease) J = easeIn20(A, t, d, J, R.t1, P); if (R.sd && R.sd.ease) J = easeIn20(A, t, d, J, R.sd.t0, P); }
      for (const R of P.rides) {
        if (t < R.t1 || t >= (R.sd ? R.sd.rel1 : Infinity)) continue;
        let O = J;
        if (t >= R.tr && (!R.sd || t < R.sd.t0) && st.moving && !st.moving.pose && !st.moving.cycle && !(O.view && O.view !== "side" && M25())) O = leanJ(O, R.kind === "arms" || R.kind === "hip" ? -3 : 6); // the load walk (motion 25: a front / back view does not tip sideways)
        if (t >= R.tg) { const m = turnM(st, t); if (m !== 1) O = squashJ(O, m); }
        if (G20.has(A.key)) return O;
        const w = R.sd ? Math.min(ramp20(t, R.tw0, R.tw1), 1 - ramp20(t, R.sd.rel0, R.sd.rel1)) : ramp20(t, R.tw0, R.tw1);
        if (w <= 0) return O;
        const B = CUR.actors[R.tgt]; if (!B) return O;
        const W = worldOf(B, t, d);
        let g = GRIPS[R.kind](W, st);
        if (R.sd && t >= R.sd.tm) { const v = smooth(clamp((t - R.sd.tm) / (R.sd.te - R.sd.tm), 0, 1)), g2 = GRIPS[/^sit/.test(R.sd.pose) || R.kind === "hip" ? "sit" : "lay"](W); g = g.map((p, i) => (p ? L2(p, g2[i], v) : null)); }
        return handsIK(A, st, O, g, w);
      }
      for (const U of P.sups) {
        if (t < U.t0 || t >= U.t1 + 0.25) continue;
        if (G20.has(A.key)) return J;
        const w = Math.min(ramp20(t, U.t0, U.t0 + 0.35), 1 - ramp20(t, U.t1, U.t1 + 0.25)); if (w <= 0) return J;
        const B = CUR.actors[U.tgt]; if (!B) return J;
        const W = worldOf(B, t, d);
        return handsIK(A, st, J, [L2(W.hip, W.sh, 0.3), null], w, 0);
      }
      return J;
    }
    { const as0 = actorState; actorState = function (A, t, plate, depth) { const st = as0(A, t, plate, depth); if (A && A._m20 && st && CUR) riderState(A, st, t, depth || 0, A._m20); return st; }; }
    HOOKS.onJoints("m20_carry", (A, st, t, depth, J) => { if (st && st._m20J) return st._m20J; if (A && A._m20c && st && J && CUR) return carrierJ(A, st, t, depth || 0, J, A._m20c); return J; });

    // ---------------------------------------------------------------- mount: the steps → steps the engine already draws + the plans
    function pre20(S) {
      const sst = S.shot.stage;
      if (!(M20c() || (sst && sst.motion >= 20))) return;
      if (!S.list.some((A) => (A.do || []).some((s) => s.lift || s.set_down || s.support !== undefined))) return;
      S.m20 = true;
      const hsOf = (A, y, x) => (A.s || scaleAt(S.plate, y, x) * (A.scale || 1)) * (A.spec.height || 1);
      const plan = (B) => B._m20 || hid20(B, "_m20", { rides: [], sups: [] }), cplan = (A) => A._m20c || hid20(A, "_m20c", { rides: [], sups: [] });
      const add = (A, ...q) => { A.do = [...(A.do || []), ...q].sort((x, y) => x.t - y.t); }; // merged at once: later steps (posBefore / poseBefore) see them
      const downAt = (B, t) => { let D = null; for (const s of B.do || []) { if (s.t > t) break; if (s.down !== undefined) D = s.down || null; if (s.rise) D = null; } return D; };
      const pname = (p) => (typeof p === "string" ? p : p && (p.base || p.legs) ? String(p.base || p.legs) : "");
      const steps = [];
      for (const A of S.list) for (const s of A.do || []) if (s.lift || s.set_down || s.support !== undefined) steps.push({ A, s });
      steps.sort((a, b) => a.s.t - b.s.t);
      for (const { A, s } of steps) {
        const t = s.t;
        if (s.lift) {
          const L = s.lift, B = S.actors[L.target], kind = RIDE_POSE[L.carry] && (L.carry !== "hip" || S.m54) ? L.carry : "shoulder";
          if (!B || B === A) continue;
          const dur = L.dur ?? 1.2, k = dur / 1.2;
          if (!(dur > 0)) { const R = { by: A.key, tgt: B.key, kind, t1: t, tg: t, tr: t, tw0: t, tw1: t, sd: null }; plan(B).rides.push(R); cplan(A).rides.push(R); add(A, { t, hands: [null, null] }); continue; }
          const [bx, by] = posBefore(B, t), f0 = faceBefore(B, t), [ax, ay] = posBefore(A, t), hsA = hsOf(A, ay, ax), hsB = hsOf(B, by, bx), dn = downAt(B, t);
          let J0; try { J0 = dn ? joints(POSE.lie_back()) : joints(poseOf(poseBefore(B, t))); } catch (e) { J0 = joints(POSE.lie_back()); }
          const lying = !!dn || J0.neck[1] > -18 || /^(lie|z_lie|sleep|rest_|dead)/.test(pname(poseBefore(B, t)));
          const W0 = world({ J: J0, x: bx, y: by, f: f0, hs: hsB }), g = GRIPS[kind](W0), gm = L2(g[0], g[1], 0.5);
          const F = L.face ?? (kind === "arms" ? -f0 : lying || kind === "back" ? f0 : -f0), reach = kind === "back" ? -6 : lying ? (kind === "arms" ? 26 : 29) : 21; // piggyback: he kneels with his back to her
          const spot = Array.isArray(L.at) ? L.at : [Math.round(gm[0] - F * reach * hsA), Math.round(by + 9 * hsA)]; // a step in front of her (depth), so he reads beside her, not on her
          const dist = Math.hypot(spot[0] - ax, spot[1] - ay), gait = dist > 140 ? "run" : "walk", ta = dist > 3 ? (L.walk > 0 ? L.walk : clamp(dist / (gait === "run" ? 260 : 130), 0.2, 1.2)) : 0; // walk: the approach in s
          const side = ta && Math.abs(spot[0] - ax) < 45 * hsA, f00 = faceBefore(A, t), fA = ta && !side && Math.abs(spot[0] - ax) > 2 ? Math.sign(spot[0] - ax) : f00, turn = fA !== F, t0g = side && turn ? t + TURN_S + 0.02 : t, t1 = t0g + ta + (turn && !side ? TURN_S + 0.02 : 0); // turning round to her (the motion-3 turn): after a walk, or before a side step
          if (ta) add(A, { t: t0g, go: { to: spot, dur: +ta.toFixed(3), gait, ...(side ? { face: F } : {}) } }); // a short way: a side step, facing her
          if (turn) add(A, { t: side ? t : t + ta, face: F });
          add(A, { t: t1, face: F, pose: kind === "back" ? "m20_heave_back" : kind === "hip" ? "hip_reach" : lying ? "m20_reach_low" : "m20_reach_mid", blend: 0.35 * k, hands: [null, null] }, { t: t1 + 0.4 * k, pose: HEAVE_POSE[kind], blend: 0.3 * k }, { t: t1 + 0.72 * k, pose: CARRY_POSE[kind], blend: 0.48 * k });
          const R = { by: A.key, tgt: B.key, kind, t1, tg: t1 + 0.38 * k, tr: t1 + 0.85 * k, tw0: t1 + 0.08 * k, tw1: t1 + 0.36 * k, sd: null, ease: true };
          plan(B).rides.push(R); cplan(A).rides.push(R);
        } else if (s.set_down) {
          const D = s.set_down, B = S.actors[D.target];
          if (!B || B === A) continue;
          let R = (cplan(A).rides.filter((r) => r.tgt === B.key && r.tg <= t && !r.sd).pop()) || null;
          if (!R) { // carried the old way (`on` + draped): take it over from its `on` step
            const on = (B.do || []).filter((q) => q.on && q.on.actor === A.key && q.t <= t).pop();
            if (!on) continue;
            B.do = (B.do || []).map((q) => (q.on !== undefined && q.t >= on.t && (!q.on || q.on.actor === A.key) ? (({ on: _o, ...r }) => r)(q) : q));
            R = { by: A.key, tgt: B.key, kind: "shoulder", t1: on.t, tg: on.t, tr: on.t, tw0: on.t, tw1: on.t, sd: null }; plan(B).rides.push(R); cplan(A).rides.push(R);
          }
          const k = (D.dur ?? 1.2) / 1.2, [ax, ay] = posBefore(A, t), F = faceBefore(A, t), hsA = hsOf(A, ay, ax), hsB = hsA / (A.spec.height || 1) * (B.spec.height || 1);
          const hip = R.kind === "hip", pose = D.pose || (R.kind === "back" ? "sit_floor" : hip ? "stand" : "lie_back"), lie = /^(lie|z_lie)/.test(pose), fE = D.face ?? (lie ? (R.kind === "arms" ? -F : F) : R.kind === "back" || hip ? F : -F);
          const to = Array.isArray(D.to) ? D.to : hip && !lie ? [Math.round(ax + F * 13 * hsA), Math.round(ay + 5 * hsA)] : lie ? [Math.round(ax + F * (R.kind === "arms" ? 20 * hsA - 46 * hsB : 30 * hsA + 85.5 * hsB)), Math.round(ay - 3 * hsA)] : R.kind === "back" ? [Math.round(ax - F * 20 * hsA), Math.round(ay - 3 * hsA)] : [Math.round(ax + F * (20 * hsA + (pose === "sit_wall" ? 22 : 36) * hsB)), Math.round(ay - 3 * hsA)];
          R.sd = { t0: t, tm: t + 0.3 * k, te: t + 1.1 * k, rel0: t + 1.0 * k, rel1: t + 1.3 * k, to, pose, fE, ease: true };
          add(A, { t, pose: hip ? "hip_lower" : "m20_lower", blend: 0.45 * k, hands: [null, null] }, { t: t + 0.55 * k, pose: lie ? "m20_lay" : hip ? "hip_lower" : "m20_lower", blend: 0.4 * k }, { t: t + 1.25 * k, pose: D.end || (hip ? "stand" : "kneel"), blend: 0.4 * k }, { t: t + 1.5 * k, hands: null });
          const dn = downAt(B, t);
          add(B, { t: R.sd.te - 0.002, go: { to, dur: 0.0005, pose, face: fE }, pose, blend: 0.001, face: fE, ...(dn ? { down: null, ...(dn.alive ? {} : { expr: "eyes_closed" }) } : {}) });
        } else if (s.support !== undefined) {
          const U0 = s.support;
          if (U0) {
            const B = S.actors[U0.target]; if (!B || B === A) continue;
            const U = { by: A.key, tgt: B.key, t0: t, t1: Infinity, tEnd: Infinity, side: U0.side === "far" ? "far" : "near", weak: U0.weak || false };
            plan(B).sups.push(U); cplan(A).sups.push(U); add(A, { t, hands: [null, null] });
          } else {
            const U = cplan(A).sups.filter((u) => u.t1 === Infinity).pop(); if (!U) continue;
            const B = S.actors[U.tgt], [ax, ay] = posBefore(A, t), F = faceBefore(A, t), hsA = hsOf(A, ay, ax), end = U.weak ? (typeof U.weak === "string" ? U.weak : "sit_floor") : "stand";
            U.t1 = t; U.tEnd = t + (U.weak ? 0.9 : 0.5);
            const spot = [Math.round(ax + F * 5 * hsA), Math.round(ay + (U.side === "far" ? -6 : 6) * hsA)];
            add(B, { t: t - 0.002, go: { to: spot, dur: 0.0005, pose: end, face: F }, pose: end, blend: 0.001, face: F });
            add(A, { t: t + 0.3, hands: null });
          }
        }
      }
      // the load walk: a carrier's own walks while carrying are slower (no written dur / speed) and stay side-on (motion 25: depth walks too)
      const m25c = !!(((data().cast || {}).motion >= 25) || (S.shot.stage && S.shot.stage.motion >= 25));
      for (const A of S.list) {
        const P = A._m20c; if (!P || !P.rides.length) continue;
        A.do = (A.do || []).map((q) => {
          if (!q.go || !P.rides.some((R) => q.t >= R.tr - 0.01 && (!R.sd || q.t < R.sd.t0))) return q;
          const g = q.go, gait = g.gait || "walk";
          return { ...q, go: { ...g, ...(g.dur || g.speed ? {} : { speed: (SPEED[gait] || 95) * 0.8 }), ...(g.depth === undefined && !m25c ? { depth: false } : {}) } }; // motion 25: also toward / away from the camera
        });
      }
    }
    HOOKS.onMount("m20_carry", { pre: pre20 });
  }
  // ---- motion 20 pass: carry END (stage)
  // ---- motion 21 pass: loadout START (stage, 2026-11-20, owner: "characters wear / hold / carry many guns") — guide/cast-items.md
  // "Loadout, slings, swaps (motion 21)". GATED: the steps are expanded only with h2/cast.json `motion >= 21` or the shot's own
  // `stage.motion >= 21` (S.m21, decided in the mount chain); below that they are left alone (validate warns) and nothing changes.
  // Steps: stow { slot?, hand?, dur? } · draw { slot | item, hand?, to?, hold?, dur? } · swap { from?, to, hand?, dur?, pose? } ·
  // sling_front { slot? ("chest"), dur? } · gun_hold: "<hold>" · pick_up { prop: "<object id>", to?: "hand" | "<slot>", hand?, dur? } ·
  // drop { hand?, to?: [x, y], id?, dur?, rot? } · toss { to: "<actor>", catch?: "hand" | "<slot>", hand?, dur?, arc?, id? }.
  // Wired without a line outside this block: the H2_E025.mount chain (each step → plain prop / pose / jolt steps, arm paths, the loadout's
  // slot events, m21_gun objects) and H2_E029CQB.layer wrapped (the arm paths: both hands on IK paths through the slot grips, the held
  // gun's angle J.aim blended from / to the slot's angle, so a gun never pops between hand and slot). Seek-safe: pure functions of t.
  {
    const MZ = H.M21;
    const M21cast = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 21); };
    const HID21 = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const asP21 = (p) => (p ? (typeof p === "string" ? { type: p } : p) : null);
    const WEAP21 = H.WEAP_RE; // the one list (rig 90_motion_21_30.js)
    const isW21 = (ty) => !!ty && (isGun(ty) || (H.isMelee ? H.isMelee(ty) : WEAP21.test(ty))); // debt pass 3: + every fight-matrix weapon
    const CLEAN21 = new Set(["hand", "m21", "hold", "rot", "upright", "swing", "g", "halo", "scale"]);
    const clean21 = (p) => { const o = {}; for (const k in p) if (!CLEAN21.has(k)) o[k] = p[k]; return o; };
    const MINE21 = (q) => !!(q.stow || q.draw || q.swap || q.sling_front || q.gun_hold || q.pick_up || q.drop || q.toss);
    const LU21 = H.L.upper, LL21 = H.L.lower, ik21 = H.ik, D2R21 = Math.PI / 180;
    const wrap21 = (d) => { while (d > 180) d -= 360; while (d < -180) d += 360; return d; };
    const sm21 = (u) => u * u * (3 - 2 * u);
    const foreA21 = (J, i) => Math.atan2(J.hand[i][1] - J.elbow[i][1], J.hand[i][0] - J.elbow[i][0]) / D2R21;
    // the joints of actor A at time T (as rendered), cached on the path / object that asks
    function jAt21(A, T, cache) {
      const k = T.toFixed(4); if (cache && cache[k]) return cache[k];
      const S = CUR; if (!S) return null;
      A._m21d = (A._m21d || 0) + 1;
      let r = null;
      try { const st = actorState(A, T, S.plate); r = { st, J: actorJoints(A, st, T, 0) }; } finally { A._m21d--; }
      if (cache) cache[k] = r;
      return r;
    }
    // ---------------- the arm paths (H2_E029CQB.layer wrapped: after the CQB arm layers, before slope feet)
    function slotEntry21(A, id) { return (A._m21slots && A._m21slots[id]) || { slot: id }; }
    function target21(A, W, tg, i, J, pose) {
      if (tg === "cur") return J.hand[i];
      if (tg === "pre" || tg === "post") { const R = jAt21(A, tg === "pre" ? W.t0 - 1e-3 : W.t1 + 1e-3, (W._c ||= {})); if (!R) return J.hand[i]; return add21(J.sh, sub21(R.J.hand[i], R.J.sh)); }
      if (tg === "rest" && (pose.aim != null || pose.gunHold || pose.grip2 !== undefined)) { const v = J.view || "side"; return add21(J.sh, v === "side" ? [7 - 3 * i, 23] : [(i === 0 ? -1 : 1) * 8, 24]); } // a gun pose: the free hand hangs relaxed at the side
      if (tg === "rest") { let Jr; try { Jr = joints({ ...pose, gunHold: undefined, aim: undefined, grip2: undefined, rot: undefined }); } catch (e) { return J.hand[i]; } return add21(J.sh, sub21(Jr.hand[i], Jr.sh)); }
      if (tg.slot) return MZ.geo(J, slotEntry21(A, tg.slot), tg.it).grip;
      if (tg.pt) return add21(J.sh, tg.pt);
      if (tg.fig) return tg.fig;
      return J.hand[i];
    }
    function aimOf21(A, W, ag, J) {
      if (typeof ag === "number") return ag;
      if (ag === "pre" || ag === "post") { const R = jAt21(A, ag === "pre" ? W.t0 - 1e-3 : W.t1 + 1e-3, (W._c ||= {})); if (!R) return null; return R.J.aim != null && W.hand === 1 ? R.J.aim : foreA21(R.J, W.hand); }
      if (ag && ag.slot) return MZ.geo(J, slotEntry21(A, ag.slot), ag.it).gripAng;
      return null;
    }
    const add21 = (a, b) => [a[0] + b[0], a[1] + b[1]], sub21 = (a, b) => [a[0] - b[0], a[1] - b[1]];
    function along21(keys, u, ev) { // keys [[u, target], …] → the point / value at u (smooth in each leg)
      if (u <= keys[0][0]) return ev(keys[0][1]);
      for (let k = 0; k < keys.length - 1; k++) { const a = keys[k], b = keys[k + 1]; if (u <= b[0]) { const w = sm21((u - a[0]) / Math.max(1e-6, b[0] - a[0])); return [ev(a[1]), ev(b[1]), w]; } }
      return ev(keys[keys.length - 1][1]);
    }
    function apply21(A, W, t, J, pose) {
      const u = (t - W.t0) / Math.max(1e-6, W.t1 - W.t0), side = (J.view || "side") === "side";
      const out = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() };
      const put = (i, keys) => {
        const r = along21(keys, u, (tg) => target21(A, W, tg, i, out, pose)), T = Array.isArray(r[0]) ? [r[0][0] + (r[1][0] - r[0][0]) * r[2], r[0][1] + (r[1][1] - r[0][1]) * r[2]] : r;
        const [e, h] = ik21(out.sh, T, LU21, LL21, side ? "down" : i === 0 ? "left" : "right"); out.elbow[i] = e; out.hand[i] = h;
      };
      put(W.hand, W.k);
      if (W.aim && W.hand === 1 && u >= W.aim[0][0] - 1e-6) {
        const r = along21(W.aim, u, (ag) => aimOf21(A, W, ag, out));
        const a = Array.isArray(r) ? (r[0] == null ? r[1] : r[1] == null ? r[0] : r[0] + wrap21(r[1] - r[0]) * r[2]) : r;
        if (a != null) out.aim = a;
      }
      if (W.k2) put(1 - W.hand, W.k2);
      return out;
    }
    if (H2_E029CQB) {
      const l0 = H2_E029CQB.layer;
      H2_E029CQB.layer = (A, st, t, J, pose) => {
        let out = l0(A, st, t, J, pose);
        const WS = A._m21W; if (!WS || (A._m21d || 0) > 3) return out;
        for (const W of WS) if (t >= W.t0 && t < W.t1) { A._m21d = (A._m21d || 0) + 1; try { out = apply21(A, W, t, out, pose); } finally { A._m21d--; } break; }
        return out;
      };
    }
    // ---------------- OBJ m21_gun: a weapon in the air or on the floor (drop / toss) — from a hand at `from.t` to a hand at `to.t` or
    // onto the floor `to: [x, y]`; drawn at the holders' figure scale, spinning (a facing change turns it edge-on mid-flight)
    function end21(S, side, o) {
      if (Array.isArray(side)) return null;
      const A = S.actors[side.actor]; if (!A) return null;
      const R = jAt21(A, side.t + (side === o.from ? -1e-3 : 0), o._c || HID21(o, "_c", {})); if (!R) return null;
      const st = R.st, J = R.J, i = side.hand ?? 1, hs = (st.rideS || st.sNow || 1) * (A.spec.height || 1), f = st.face === -1 ? -1 : 1;
      const a = isGun(o.item.type) && J.aim != null && i === 1 ? J.aim : foreA21(J, i) - (isGun(o.item.type) ? 0 : 90);
      return { p: [st.x + f * J.hand[i][0] * hs, st.y + J.hand[i][1] * hs], a, f, s: hs, y: st.y };
    }
    const LIFT21 = (ty) => (isGun(ty) ? (ty === "pistol" ? 3.6 : 5.8) : 1.4);
    OBJ.m21_gun = {
      make(g, o) { const E = { P: el("g", { opacity: 0 }, g) }; (H.PROPS[o.item && o.item.type] || H.PROPS.carbine)(E.P, o.item || {}); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage;
        if (!on || t < o.at) { { E.P.setAttribute("opacity", 0); E.P.removeAttribute("transform"); } return; }
        if (!E.k) { const a = end21(S, o.from, o); if (!a) { { E.P.setAttribute("opacity", 0); E.P.removeAttribute("transform"); } return; }
          let b = end21(S, o.to, o);
          if (!b) { const f = o.restFace ?? a.f, to = o.to || [a.p[0], a.y]; b = { p: [to[0], to[1] - LIFT21(o.item.type) * a.s], a: (o.restRot ?? 0) + (isGun(o.item.type) ? 0 : -90), f, s: a.s, y: to[1], floor: true }; }
          E.k = { a, b }; }
        const { a, b } = E.k, dur = o.dur || 0.45, tau = t - o.at, u = clamp(tau / dur, 0, 1), flip = a.f !== b.f;
        let x, y, ang, s = lerp(a.s, b.s, u);
        if (b.floor) { // a drop: falls (gravity), turns onto its side, a small bounce and settle
          x = lerp(a.p[0], b.p[0], u); y = a.p[1] + (b.p[1] - a.p[1]) * u * u; ang = a.a + (wrap21(b.a - a.a) + 360 * Math.round(o.spin || 0)) * u;
          const tb = tau - dur; if (tb > 0 && tb < 0.22) { const k = Math.sin(Math.PI * tb / 0.22) * (1 - tb / 0.22); y -= 3.2 * b.s * k; ang += 6 * k; }
        } else { // a toss: an arc, a turn and a half in the air
          const e = u; x = lerp(a.p[0], b.p[0], e); y = lerp(a.p[1], b.p[1], e) - (o.arc ?? 60) * 4 * e * (1 - e); ang = a.a + (wrap21(b.a - a.a) + 360 * Math.round(o.spin ?? 1)) * e;
          if (u >= 1) { { E.P.setAttribute("opacity", 0); E.P.removeAttribute("transform"); } return; } // caught: the catcher's hand holds it now
        }
        const sx = flip ? a.f * Math.cos(Math.PI * sm21(clamp((u - 0.32) / 0.3, 0, 1))) : a.f; // a quick half-turn mid-air (edge-on only for a frame or two)
        E.P.setAttribute("transform", `translate(${x.toFixed(2)},${y.toFixed(2)}) scale(${(sx * s).toFixed(4)},${s.toFixed(4)}) rotate(${ang.toFixed(2)})`);
        E.P.setAttribute("opacity", 1);
      },
    };
    // ---------------- mount: the steps of every actor → plain steps + arm paths + slot events + objects
    function loadoutAcc21(A, make) {
      let x = (A.F.acc || []).find((q) => q.a && q.a.type === "loadout");
      if (x || !make) return x || null;
      const a = { type: "loadout", slots: [] }, gg = el("g", {}); A.F.g.insertBefore(gg, A.F.hands[0]);
      x = { a, def: H.BODY.loadout, o: H.BODY.loadout.make(A.F, a, gg), g: gg }; A.F.acc.push(x);
      return x;
    }
    function plan21(S, A, markers, objsIn, nTag) {
      const R = { extra: [], W: [], ev: {}, objs: [], warn: [], marks: [], until: [], dyn: [] };
      const w = (m) => R.warn.push(`${A.key}: ${m}`);
      const lo = (A.spec.body || []).find((b) => b.type === "loadout"), slots = ((lo && lo.slots) || []).map((s) => ({ ...s }));
      const ids = new Set(); for (const s of slots) { if (ids.has(s.slot)) w(`loadout lists slot "${s.slot}" twice — one weapon per slot`); ids.add(s.slot); if (s.item && !MZ.accepts(s.slot, s.item) && MZ.SLOT[s.slot]) w(`loadout slot "${s.slot}" takes a ${MZ.slotKind(s.slot)}, not ${s.item}`); }
      const content = new Map(slots.map((s) => [s.slot, s.empty ? null : MZ.propOf(s)]));
      const slotOf = (id) => { let s = slots.find((q) => q.slot === id); if (!s) { s = { slot: id }; slots.push(s); content.set(id, null); R.dyn.push(s); } return s; };
      const ev = (id, t, v) => { (R.ev[id] ||= []).push([+t.toFixed(4), v]); content.set(id, v); };
      let p1 = asP21(A.prop), p0 = asP21(A.prop2);
      const pend = [], setH = (t, i, v) => { R.extra.push({ t: +t.toFixed(4), [i ? "prop" : "prop2"]: v }); pend.push([t, i, v]); };
      const flush = (T) => { pend.sort((a, b) => a[0] - b[0]); while (pend.length && pend[0][0] <= T + 1e-6) { const [, i, v] = pend.shift(); if (i) p1 = v; else p0 = v; } };
      const fromSlot = (id) => [p1, p0].some((p) => p && p.m21 === id);
      // E041 fix pass (2026-12-02): the old rule first (strict: the same slot as before for every older loadout), then the new slots
      // (fire_axe in a long slot, crash_axe on the hip), then the item's HOME (a slot the loadout gains: crash axe → belt, poles → back;
      // fire_axe only at motion ≥ 52) — before, a stow with no free slot was skipped with a warning and the tool stayed in the hand
      const free21 = (s, ty, strict) => content.get(s.slot) == null && MZ.accepts(s.slot, ty, strict);
      const freeFor = (ty) => slots.find((s) => free21(s, ty, 1) && s.slot !== "chest") || slots.find((s) => free21(s, ty, 1)) || slots.find((s) => free21(s, ty) && s.slot !== "chest") || slots.find((s) => free21(s, ty)) || homeFor21(ty);
      const homeFor21 = (ty) => { if (!MZ.HOME || !MZ.HOME[ty] || (ty === "fire_axe" && !S.m52) || (ty === "hatchet" && !S.m55) /* H2-E045 pass C: the hatchet's home only at motion ≥ 55 */) return null; const id = MZ.HOME[ty].find((h) => content.get(h) == null); return id ? { slot: id } : null; };
      const homeOf = (P) => (P && typeof P.m21 === "string" && P.m21 !== "free" ? P.m21 : null);
      const win = (t0, dur, hand, k, aim, k2) => { const P = R.W[R.W.length - 1]; if (P && P.t1 > t0 - 0.02) P.t1 = Math.max(P.t0 + 0.05, t0 - 0.02); const W = { t0, t1: t0 + dur, hand, k, aim, k2 }; R.W.push(W); return W; };
      const st0 = (t) => { const [x, y] = posBefore(A, t), f = faceBefore(A, t) === -1 ? -1 : 1, hs = (A.s || scaleAt(S.plate, y, x)) * (A.scale || 1) * (A.spec.height || 1); return { x, y, f, hs }; };
      const steps = [...(A.do || []), ...markers].filter((q) => q && typeof q.t === "number").sort((a, b) => a.t - b.t);
      let n = 0;
      for (const q of steps) {
        flush(q.t);
        if (q.prop !== undefined && !q._m21) p1 = asP21(q.prop);
        if (q.prop2 !== undefined && !q._m21) p0 = asP21(q.prop2);
        const t = q.t;
        if (q.stow || q.sling_front) {
          const D = q.stow ? (q.stow === true ? {} : typeof q.stow === "string" ? { slot: q.stow } : q.stow) : q.sling_front === true ? { slot: "chest" } : { slot: "chest", ...q.sling_front };
          const i = D.hand ?? (p1 && isW21(p1.type) ? 1 : p0 && isW21(p0.type) ? 0 : 1), P = i ? p1 : p0;
          if (!P) { w(`t ${t}: ${q.stow ? "stow" : "sling_front"} with an empty hand ${i}`); continue; }
          const id = D.slot ?? homeOf(P) ?? (freeFor(P.type) || {}).slot;
          if (!id) { w(`t ${t}: stow — no free slot for a ${P.type} (give \`slot\`, or add one to the loadout)`); continue; }
          slotOf(id);
          const c = content.get(id); if (c && homeOf(P) !== id && !(S.m55 && c.type === P.type)) w( /* H2-E045 pass E: the same item already in the slot (a hand prop with no m21 hid it) = one item, no warning */`t ${t}: stow into a taken slot "${id}" (it holds a ${c.type})`);
          if (c && homeOf(P) !== id && MZ.LONG(c.type) && MZ.LONG(P.type)) w(`t ${t}: two long guns in slot "${id}"`);
          if (MZ.SLOT[id] && !MZ.accepts(id, P.type)) w(`t ${t}: slot "${id}" takes a ${MZ.slotKind(id)}, not ${P.type}`);
          const long = MZ.LONG(P.type), sf = !!q.sling_front, dur = D.dur ?? (sf ? 0.5 : long ? 0.7 : 0.45), ug = sf ? 0.5 : long ? 0.55 : 0.5, tg = t + ug * dur, gun = isGun(P.type) && i === 1;
          win(t, dur, i, [[0, "pre"], [ug, { slot: id, it: P.type }], [1, "post"]], gun ? [[0, "pre"], [ug, { slot: id, it: P.type }]] : null, long ? [[0, "pre"], [0.35, "rest"], [1, "post"]] : null);
          setH(tg, i, null); ev(id, tg, clean21(P));
          continue;
        }
        if (q.draw) {
          const D = q.draw === true ? {} : typeof q.draw === "string" ? (MZ.SLOT[q.draw] || slots.some((s) => s.slot === q.draw) ? { slot: q.draw } : { item: q.draw }) : q.draw;
          const id = D.slot ?? (slots.find((s) => content.get(s.slot) && content.get(s.slot).type === D.item && !fromSlot(s.slot)) || {}).slot, c = id ? content.get(id) : null;
          if (!c || fromSlot(id)) { w(`t ${t}: draw from an empty slot "${id || D.item || "?"}"`); continue; }
          const long = MZ.LONG(c.type), i = D.hand ?? (long || !p1 ? 1 : 0), H0 = i ? p1 : p0;
          if (H0) w(`t ${t}: draw into hand ${i}, which holds a ${H0.type} (use swap)`);
          const dur = D.dur ?? (long ? 0.75 : 0.45), ug = long ? 0.4 : 0.45, tg = t + ug * dur, gun = isGun(c.type) && i === 1;
          win(t, dur, i, [[0, "cur"], [ug, { slot: id, it: c.type }], [1, "post"]], gun ? [[ug, { slot: id, it: c.type }], [1, "post"]] : null, long ? [[0, "cur"], [0.55, "rest"], [1, "post"]] : null);
          setH(tg, i, { ...c, m21: id, ...(D.hold ? { hold: D.hold } : {}), ...(c.type === "pistol" ? { halo: true } : {}) });
          if (D.to) R.extra.push({ t: +tg.toFixed(4), pose: D.to, blend: +Math.max(0.12, (1 - ug) * dur * 0.8).toFixed(3) });
          continue;
        }
        if (q.swap) {
          const D = typeof q.swap === "string" ? { to: q.swap } : q.swap, i = D.hand ?? 1, P = i ? p1 : p0;
          const idB = D.to && (MZ.SLOT[D.to] || slots.some((s) => s.slot === D.to)) ? D.to : (slots.find((s) => content.get(s.slot) && content.get(s.slot).type === D.to && !fromSlot(s.slot)) || {}).slot;
          const cB = idB ? content.get(idB) : null;
          if (!cB || fromSlot(idB)) { w(`t ${t}: swap to an empty slot "${idB || D.to || "?"}"`); continue; }
          const idA = P ? D.from ?? homeOf(P) ?? (freeFor(P.type) || {}).slot : null;
          if (P && !idA) { w(`t ${t}: swap — no free slot for the ${P.type} in hand ${i}`); continue; }
          if (P) { slotOf(idA); const cA = content.get(idA); if (cA && homeOf(P) !== idA) w(`t ${t}: swap stows into a taken slot "${idA}" (it holds a ${cA.type})`); }
          const dur = D.dur ?? 0.85, ua = 0.34, ub = 0.62, gun = i === 1;
          if (P) {
            win(t, dur, i, [[0, "pre"], [ua, { slot: idA, it: P.type }], [ub, { slot: idB, it: cB.type }], [1, "post"]], gun ? [[0, "pre"], [ua, { slot: idA, it: P.type }], [ub, { slot: idB, it: cB.type }], [1, "post"]] : null, [[0, "pre"], [0.25, "rest"], [0.72, "rest"], [1, "post"]]);
            setH(t + ua * dur, i, null); ev(idA, t + ua * dur, clean21(P));
          } else win(t, dur, i, [[0, "cur"], [ub, { slot: idB, it: cB.type }], [1, "post"]], gun ? [[ub, { slot: idB, it: cB.type }], [1, "post"]] : null, [[0, "cur"], [0.72, "rest"], [1, "post"]]);
          setH(t + ub * dur, i, { ...cB, m21: idB, ...(D.hold ? { hold: D.hold } : {}), ...(cB.type === "pistol" ? { halo: true } : {}) });
          if (D.pose) R.extra.push({ t: +(t + ub * dur).toFixed(4), pose: D.pose, blend: +((1 - ub) * dur * 0.8).toFixed(3) });
          continue;
        }
        if (q.gun_hold !== undefined) {
          if (!p1 || !isGun(p1.type)) { w(`t ${t}: gun_hold with no gun in hand 1`); continue; }
          const v = q.gun_hold === "ready" || q.gun_hold == null ? undefined : q.gun_hold, np = { ...p1 }; if (v) np.hold = v; else delete np.hold;
          if (v && !MZ.HOLD[v] && !["port", "low", "free"].includes(v)) w(`t ${t}: gun_hold "${v}" is not a hold (${Object.keys(MZ.HOLD).join(", ")}, ready, port, low, free)`);
          setH(t, 1, np);
          const dh = 0.35; win(t, dh, 1, [[0, "pre"], [1, "post"]], [[0, "pre"], [1, "post"]], [[0, "pre"], [1, "post"]]);
          continue;
        }
        if (q.pick_up) {
          const D = typeof q.pick_up === "string" ? { prop: q.pick_up } : q.pick_up;
          const O = objsIn.get(D.prop) || ((S.objs || []).find((x) => x.o.id === D.prop && (x.o.type === "prop" || x.o.type === "m21_gun")) || {}).o;
          const item = O ? (O.type === "m21_gun" ? O.item : { type: O.prop, ...(O.color ? { color: O.color } : {}) }) : null;
          if (!O) { if (D.prop != null) w(`t ${t}: pick_up — no stage prop / dropped gun with id "${D.prop}"`); continue; }
          if (!isW21(item.type)) continue; // not a weapon: left to the other kits
          const i = D.hand ?? 1, dur = D.dur ?? 0.9, tg = t + 0.45 * dur, me = st0(tg), toSlot = D.to && D.to !== "hand" ? D.to : null;
          let gp, ga;
          if (O.type === "m21_gun") { const rest = Array.isArray(O.to) ? O.to : null; if (!rest) { w(`t ${t}: pick_up — "${D.prop}" is not a gun that lies on the floor`); continue; } gp = [rest[0], rest[1] - LIFT21(item.type) * me.hs]; ga = (O.restRot ?? 0) + (isGun(item.type) ? 0 : -90); }
          else { gp = [O.x, O.y]; const fl = O.flip ? -1 : 1; ga = fl === me.f ? O.rot || 0 : 180 - (O.rot || 0); if (fl !== me.f) w(`t ${t}: pick_up — prop "${D.prop}" faces the other way (it turns over in the hand: give it flip ${me.f === -1})`); const sc = O.scale || 3; if (Math.abs(sc - me.hs) / me.hs > 0.15) w(`t ${t}: pick_up — prop "${D.prop}" is drawn at scale ${sc}, the hand holds it at ${me.hs.toFixed(2)} (set its scale)`); }
          const fig = [(gp[0] - me.x) / (me.f * me.hs), (gp[1] - me.y) / me.hs], reach = Math.hypot(fig[0] - 20.7, fig[1] + 33.4);
          if (reach > 29.5) w(`t ${t}: pick_up — the gun lies ${reach.toFixed(0)} units from the kneeling shoulder (≤ 29): put the actor so it lies ≈ 22–28 units ahead of the feet`);
          const before = poseBefore(A, t);
          R.extra.push({ t, pose: "m21_pick", blend: +(0.34 * dur).toFixed(3) }, { t: +(t + 0.72 * dur).toFixed(4), pose: before, blend: +(0.28 * dur).toFixed(3) });
          const gun = isGun(item.type) && i === 1;
          if (toSlot) { slotOf(toSlot); if (content.get(toSlot)) w(`t ${t}: pick_up into a taken slot "${toSlot}"`);
            win(t, dur, i, [[0, "cur"], [0.45, { fig }], [0.8, { slot: toSlot, it: item.type }], [1, "post"]], gun ? [[0.45, ga], [0.8, { slot: toSlot, it: item.type }]] : null, null);
            setH(tg, i, { ...item, m21: toSlot }); setH(t + 0.8 * dur, i, null); ev(toSlot, t + 0.8 * dur, clean21(item));
          } else { win(t, dur, i, [[0, "cur"], [0.45, { fig }], [1, "post"]], gun ? [[0.45, ga], [1, "post"]] : null, null); setH(tg, i, { ...item, m21: "free" }); }
          R.until.push([D.prop, tg, me.f]);
          continue;
        }
        if (q.drop) {
          const D = q.drop === true ? {} : q.drop, i = D.hand ?? (p1 && isW21(p1.type) ? 1 : 0), P = i ? p1 : p0;
          if (!P) { w(`t ${t}: drop with an empty hand ${i}`); continue; }
          if (!isW21(P.type)) continue;
          setH(t, i, null); if (homeOf(P)) ev(homeOf(P), t, null);
          const me = st0(t), id = D.id || `${A.key}_drop${nTag}_${n++}`;
          R.objs.push({ type: "m21_gun", id, item: clean21(P), from: { actor: A.key, hand: i, t }, to: D.to || [Math.round(me.x + me.f * (D.ahead ?? 16) * me.hs), Math.round(me.y + 2)], z: D.to ? D.to[1] + 1 : Math.round(me.y + 3), at: t, dur: D.dur ?? 0.42, restRot: D.rot ?? -3, restFace: me.f, spin: 0 });
          continue;
        }
        if (q.toss) {
          const D = typeof q.toss === "string" ? { to: q.toss } : q.toss, i = D.hand ?? 1, P = i ? p1 : p0, B = S.actors[D.to];
          if (!P) { w(`t ${t}: toss with an empty hand ${i}`); continue; }
          if (!B || B === A) { w(`t ${t}: toss to "${D.to}" — no such actor in the shot`); continue; }
          const tw = D.wind ?? 0.22, tr = t + tw, fl = D.dur ?? 0.55, tc = tr + fl, span = tw + 0.3, gun = isGun(P.type) && i === 1;
          win(t, span, i, [[0, "pre"], [0.45 * tw / span, { pt: [-7, 17] }], [tw / span, { pt: [13, -8] }], [1, "post"]], gun ? [[0, "pre"], [0.45 * tw / span, 128], [tw / span, -28]] : null, MZ.LONG(P.type) ? [[0, "pre"], [0.3, "rest"], [1, "post"]] : null);
          setH(tr, i, null); if (homeOf(P)) ev(homeOf(P), tr, null);
          R.extra.push({ t: +tr.toFixed(4), jolt: { lean: 7, ht: 2, dur: 0.3 } });
          R.objs.push({ type: "m21_gun", id: D.id || `${A.key}_toss${nTag}_${n++}`, item: clean21(P), from: { actor: A.key, hand: i, t: tr }, to: { actor: B.key, hand: D.catchHand ?? 1, t: tc }, z: Math.round(Math.max(st0(tr).y, posBefore(B, tc)[1]) + 2), at: tr, dur: fl, arc: D.arc ?? 60, spin: D.spin ?? 1 });
          R.marks.push([B.key, { t: +(tc - 0.32).toFixed(4), _m21catch: { item: clean21(P), tc, into: D.catch || "hand", hand: D.catchHand ?? 1, ang: D.catchAng ?? -32 } }]);
          continue;
        }
        if (q._m21catch) {
          const C = q._m21catch, i = C.hand, slot = C.into !== "hand" ? C.into : null, span = slot ? 0.95 : 0.7, uc = (C.tc - t) / span, gun = isGun(C.item.type) && i === 1;
          if ((i ? p1 : p0)) w(`t ${C.tc.toFixed(2)}: catches a ${C.item.type} into hand ${i}, which holds a ${(i ? p1 : p0).type}`);
          if (slot) { slotOf(slot); if (content.get(slot)) w(`t ${C.tc.toFixed(2)}: catch into a taken slot "${slot}"`);
            const us = uc + (1 - uc) * 0.55;
            win(t, span, i, [[0, "cur"], [uc, { pt: [12, -6] }], [us, { slot, it: C.item.type }], [1, "post"]], gun ? [[uc, C.ang], [us, { slot, it: C.item.type }]] : null, [[0, "cur"], [uc, { pt: [17, -9] }], [us, "rest"], [1, "post"]]);
            setH(C.tc, i, { ...C.item, m21: slot }); setH(t + us * span, i, null); ev(slot, t + us * span, C.item);
          } else { win(t, span, i, [[0, "cur"], [uc, { pt: [12, -6] }], [1, "post"]], gun ? [[uc, C.ang], [1, "post"]] : null, [[0, "cur"], [uc, { pt: [17, -9] }], [1, "post"]]); setH(C.tc, i, { ...C.item, m21: "free" }); }
          R.extra.push({ t: +C.tc.toFixed(4), jolt: { lean: -4, ht: -1, dur: 0.25 } });
          continue;
        }
      }
      R.slots = Object.fromEntries(slots.map((s) => [s.slot, s]));
      return R;
    }
    function pre21(S) {
      const st = S.shot.stage || {}, on = HID21(S, "m21", M21cast() || !!(st && st.motion >= 21)), warn = HID21(S, "_m21warn", []);
      const users = S.list.filter((A) => A.F && A.spec && A.spec.kind !== "animal" && (A.do || []).some(MINE21));
      if (!on) { for (const A of users) warn.push(`${A.key}: stow / draw / swap / sling_front / pick_up / drop / toss / gun_hold need motion 21 (h2/cast.json motion ≥ 21 or stage.motion: 21) — ignored`); return; }
      for (const A of S.list) if (A.F && A.F.acc && A.F.acc.some((x) => x.a && (x.a.type === "loadout" || x.a.type === "rifle_slung"))) { HID21(A.F, "_m21", { ev: {}, extra: [] }); HID21(A.F, "_m21bo", A.blinkOff || 0); }
      if (!users.length) return;
      // tosses write catch markers into the catcher; a catch / drop can change what another actor holds or picks up → plan until stable (≤ 3 rounds)
      let marks = new Map(), objs = new Map(), plans = new Map();
      for (let round = 0; round < 3; round++) {
        const nm = new Map(), no = new Map();
        for (const A of S.list) {
          if (!A.F || !A.spec || A.spec.kind === "animal") continue;
          if (!(A.do || []).some(MINE21) && !marks.has(A.key)) continue;
          const R = plan21(S, A, marks.get(A.key) || [], objs, S.list.indexOf(A));
          plans.set(A, R);
          for (const [k, m] of R.marks) (nm.get(k) || nm.set(k, []).get(k)).push(m);
          for (const o of R.objs) no.set(o.id, o);
        }
        const same = JSON.stringify([...nm]) === JSON.stringify([...marks]) && [...no.keys()].join() === [...objs.keys()].join();
        marks = nm; objs = no;
        if (same) break;
      }
      for (const [A, R] of plans) {
        warn.push(...R.warn);
        if (R.extra.length) A.do = [...(A.do || []), ...R.extra.map((q) => HID21(q, "_m21", true) && q)].sort((a, b) => a.t - b.t);
        if (R.W.length) { HID21(A, "_m21W", R.W); A._cqbKick ||= [[], []]; } // the CQB layer hook runs only for actors with arm layers / kicks: an empty kick list switches it on
        HID21(A, "_m21slots", R.slots);
        const evs = Object.keys(R.ev).length;
        if (evs || R.dyn.length || R.W.length) {
          loadoutAcc21(A, evs > 0 || R.dyn.length > 0);
          const M = A.F._m21 || HID21(A.F, "_m21", { ev: {}, extra: [] }); HID21(A.F, "_m21bo", A.blinkOff || 0);
          for (const k in R.ev) M.ev[k] = R.ev[k].sort((a, b) => a[0] - b[0]);
          M.extra = R.dyn;
        }
        for (const [id, tg, f] of R.until) { const O = objs.get(id) || ((S.objs || []).find((x) => x.o.id === id) || {}).o; if (!O) continue; if (O.until == null || O.until > tg) O.until = +tg.toFixed(4); if (O.type === "m21_gun") O.restFace = f; }
      }
      for (const o of objs.values()) { HID21(o, "_stage", S); const g = el("g", {}); S.objs.push({ o, g, E: OBJ.m21_gun.make(g, o), sortable: true }); }
    }
    HOOKS.onMount("m21_loadout", { post: pre21 });
  }
  // ---- motion 21 pass: loadout END (stage)
  // ---- motion 22 pass: guns on the move + hand-overs START (stage, 2026-11-20, owner: "a shooter does not always stand still — fire on
  // the move"; the protected woman fights less and weaker; SP01 upgrade21_brief §4) — guide/close-quarters.md "Guns on the move,
  // hand-overs (motion 22)". GATED: only a shot with h2/cast.json `motion >= 22` or its own `stage.motion >= 22` (S.m22, decided at
  // mount) gets a plan (hidden A._m22); below it every step here is ignored (validate warns) and nothing changes.
  // 1. A LONG gun (carbine / marksman / shotgun) in hand 1 aimed + fired ON THE MOVE: a `gunfire` (not turn: false) whose rounds fall
  //    during a walk / run of its shooter, or step `aim_move: { target?: key | [x, y], pt?, pose?: "aim" | "hip_fire" | …, until? } |
  //    null` → the upper body keeps the aim pose (the bore on the target's live head, turning to it) while the legs run the gait: a
  //    steady "tactical" walk (hip bob × 0.45, 2.5 units lower); a move against the facing steps BACKWARD (go `back: true`, or any move
  //    in a window), a move mostly in depth stays side-on with short side steps (strafe); recoil, `pump`, `reload` ride on the move; an
  //    ORDINARY shooter's shotgun kick staggers her back.
  // 2. Step `muzzle_shove: { target, getup? (0.9), push? }` (a knockdown strike: the gun upright across the chest driven in); gunfire
  //    `pb: true` (point blank: the retention aim m22_aim_close, the shooter slides so the muzzle meets the head).
  // 3. Step `give: { to, item?: "<slot>" | "<type>", hand?, into?: "hand" | "<slot>", recvHand?, dur? (0.6) }` — hand to hand.
  // 4. Step `grab_item: { from, slot? | item? | hand?, fling?: [x, y] | false, dur? (0.45), hold? (0.3), fly? (0.6), arc?, id? }` — torn
  //    off a slot / out of a hand, flung; it lies as an m21_gun object that `pick_up` takes later.
  // 5. `draw: { slot: "pouches", item: "grenade" }` (or `draw: "grenade"`) + `throw_grenade: { to: [x, y], dur?, arc?, fuse? (0.5),
  //    size?, kill?: [keys] }`.
  // 6. Step `lean_on: { target, dur? (0.8) } | null` — the head onto the neighbour's shoulder (seated).
  // 7. `set_down: { …, to: [x, y] (the floor line under it), surface: y (the table top, stage px) }` — laid ON a table / bench.
  // Wired without a line outside this block: H2_E025.mount wrapped (pre22a before every kit, pre22b after the loadout pass), actorJoints
  // wrapped (j22: legs / upper body, arm paths, lean), OBJ.m21_gun.draw wrapped (a flung item's arc). Seek-safe: pure functions of t.
  {
    const M22c = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 22); };
    const HID22 = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const MZ22 = H.M21, LU22 = H.L.upper, LL22 = H.L.lower, LT22 = H.L.thigh, LS22 = H.L.shin;
    const ty22 = (p) => (p ? (typeof p === "string" ? p : p.type) : null);
    const isLong22 = (ty) => !!ty && !!MZ22 && MZ22.LONG(ty);
    const long22 = (p) => isLong22(ty22(p)) && !(typeof p === "object" && (p.hold === "free" || (p.hand ?? 1) !== 1));
    const WALK22 = { walk: 1, run: 1, sneak: 1, sprint: 1, shamble: 1, limp: 1, trot: 1 };
    const GCYC22 = { reload: 1, shotgun_pump: 1 };
    const sm22 = (u) => u * u * (3 - 2 * u), rmp22 = (t, a, b) => (b <= a ? (t >= a ? 1 : 0) : sm22(clamp((t - a) / (b - a), 0, 1)));
    const wr22 = (d) => { while (d > 180) d -= 360; while (d < -180) d += 360; return d; };
    const add22 = (a, b) => [a[0] + b[0], a[1] + b[1]], sub22 = (a, b) => [a[0] - b[0], a[1] - b[1]];
    const rot22 = (p, c, deg) => { const r = deg * D2R, cs = Math.cos(r), sn = Math.sin(r); return [c[0] + (p[0] - c[0]) * cs - (p[1] - c[1]) * sn, c[1] + (p[0] - c[0]) * sn + (p[1] - c[1]) * cs]; };
    const hsOf22 = (S, A, x, y) => (A.s || scaleAt(S.plate, y, x) * (A.scale || 1)) * (A.spec.height || 1);
    const hsSt22 = (A, st) => (st.rideS || st.sNow || 1) * (A.spec.height || 1);
    const bl22 = (a, b, u) => (M2() ? H.blendJ2(a, b, u) : blendJ1(a, b, u));
    const fore22 = (J, i) => Math.atan2(J.hand[i][1] - J.elbow[i][1], J.hand[i][0] - J.elbow[i][0]) / D2R;
    const CLEAN22 = new Set(["hand", "m21", "hold", "rot", "upright", "swing", "g", "halo", "scale"]);
    const clean22 = (p) => { const o = {}; for (const k in p) if (!CLEAN22.has(k)) o[k] = p[k]; return o; };
    const nade22 = (D) => D === "grenade" || (!!D && typeof D === "object" && (D.item === "grenade" || D.slot === "pouches" || D.slot === "bandolier"));
    const loadSlots22 = (A) => { const lo = ((A.spec && A.spec.body) || []).find((b) => b && b.type === "loadout"); return (lo && lo.slots) || []; };
    const slotE22 = (A, id) => (A._m21slots && A._m21slots[id]) || loadSlots22(A).find((s) => s.slot === id) || { slot: id };
    // the moves as the renderer runs them (start, end, from, to — the engine's own duration rule; a go / attach / down cuts one short)
    function gos22(A) {
      const L = A.do || [];
      if (A._g22 && A._g22.L === L && A._g22.n === L.length) return A._g22.g;
      const g = []; let x = A.x ?? 0, y = A.y ?? 0, cur = null;
      for (const s of L) {
        if (cur && s.t < cur.t1 && (s.go || s.attach !== undefined || s.down)) { const u = clamp((s.t - cur.t0) / cur.dur0, 0, 1); x = lerp(cur.from[0], cur.to[0], u); y = lerp(cur.from[1], cur.to[1], u); cur.t1 = s.t; cur.cut = true; cur = null; }
        if (!s.go || !s.go.to) continue;
        const G = s.go, gait = G.gait || "walk", from = [x, y], to = [G.to[0], G.to[1] ?? y], dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
        const dur = G.dur || Math.max(0.2, dist / (G.speed || SPEED[gait] || 95));
        cur = { t0: s.t, t1: s.t + dur, dur0: dur, from, to, go: G, gait, walk: !!WALK22[gait] && !G.pose && !G.cycle };
        g.push(cur); x = to[0]; y = to[1];
      }
      HID22(A, "_g22", { L, n: L.length, g });
      return g;
    }
    function pos22(A, t) {
      let p = [A.x ?? 0, A.y ?? 0];
      for (const g of gos22(A)) { if (t < g.t0) break; const u = clamp((Math.min(t, g.t1) - g.t0) / g.dur0, 0, 1); p = [lerp(g.from[0], g.to[0], u), lerp(g.from[1], g.to[1], u)]; }
      return p;
    }
    // what a hand holds at t, read from the steps (prop / prop2, the loadout draws, pick-ups, stows, drops)
    function propAt22(S, A, t, hand) {
      let p = hand ? A.prop ?? null : A.prop2 ?? null;
      for (const q of A.do || []) {
        if (q.t > t) break;
        if (hand && q.prop !== undefined) p = q.prop;
        if (!hand && q.prop2 !== undefined) p = q.prop2;
        if (q.draw && !nade22(q.draw) && MZ22) { const D = q.draw === true ? {} : typeof q.draw === "string" ? (MZ22.SLOT[q.draw] ? { slot: q.draw } : { item: q.draw }) : q.draw; const se = D.slot ? slotE22(A, D.slot) : loadSlots22(A).find((s) => s.item === D.item); const c = se && !se.empty ? MZ22.propOf(se) : null; if (c && (D.hand ?? 1) === hand) p = { ...c, m21: se.slot }; }
        if (q.swap && MZ22) { const D = typeof q.swap === "string" ? { to: q.swap } : q.swap; if ((D.hand ?? 1) === hand) { const se = MZ22.SLOT[D.to] ? slotE22(A, D.to) : loadSlots22(A).find((s) => s.item === D.to); const c = se && !se.empty ? MZ22.propOf(se) : null; if (c) p = { ...c, m21: se.slot }; } }
        if (q.pick_up) { const D = typeof q.pick_up === "string" ? { prop: q.pick_up } : q.pick_up; if ((D.hand ?? 1) === hand && (!D.to || D.to === "hand")) { const O = ((S.objs || []).find((x) => x.o.id === D.prop) || {}).o; if (O) p = O.type === "m21_gun" ? { ...O.item, m21: "free" } : { type: O.prop, m21: "free" }; } }
        if ((q.stow || q.sling_front || q.drop || q.toss) && ((((typeof q.stow === "object" && q.stow) || (typeof q.drop === "object" && q.drop) || (typeof q.toss === "object" && q.toss) || {}).hand ?? 1) === hand)) p = null;
      }
      return p;
    }
    // a target's live point for the bore (an actor's head / chest, where its walks, knock-downs, climbs put it; or a fixed [x, y])
    function tgtPt22(S, g, t, pt) {
      if (Array.isArray(g)) return g;
      const B = S.actors[g]; if (!B || !B.spec) return null;
      const [bx, by] = pos22(B, t), hb = (B.s || scaleAt(S.plate, by, bx, groundBefore(B, t)) * (B.scale || 1)) * (B.spec.height || 1);
      let J; const kn = knockAt(S, B, t);
      try { J = kn && kn.J ? kn.J : joints(poseOf(poseBefore(B, t))); } catch (e) { J = joints(POSE.stand()); }
      const q = bodyPt(J, pt || "head");
      return [bx + faceBefore(B, t) * q[0] * hb + (kn ? kn.dx : 0), by + q[1] * hb];
    }
    // ---------------- render: legs / upper body on the move
    function aimWin22(P, t) {
      let best = null, bw = 0;
      for (const W of P.aim) { const w = (W.src === "aim_move" ? rmp22(t, W.t0, W.t0 + (W.blend ?? 0.2)) : rmp22(t, W.t0 - 0.12, W.t0 + 0.1)) * (1 - rmp22(t, W.t1, W.t1 + 0.25)); if (w > bw) { bw = w; best = W; } }
      return best ? { W: best, w: bw } : null;
    }
    const aimOk22 = (q) => !!q && q.aim != null && !q.gunHold && (!q.view || q.view === "side") && !q.rot && q.aim > -100 && q.aim < 100;
    function upper22(A, st, t, W) {
      if (W && W.pose) { try { return poseOf(W.pose); } catch (e) { /* unknown pose: fall through */ } }
      let p = null; try { p = poseOf(st.pose, st.poseArg); } catch (e) { p = null; }
      if (aimOk22(p)) return p;
      if (W) for (const q of A.do || []) { if (q.t <= t) continue; if (q.t > W.t1) break; if (q.pose) { let pp = null; try { pp = poseOf(q.pose, q.arg); } catch (e) { pp = null; } if (aimOk22(pp)) return pp; } }
      return POSE.aim();
    }
    function liveAim22(S, A, st, t, W, Ju, d, hs) {
      const L = W.tg; if (!L || !L.length) return null;
      let k = 0; for (let i = 0; i < L.length; i++) if (L[i][0] <= t) k = i;
      const f = st.face || 1, h = Ju.hand[1], hx = st.x + f * (h[0] + d[0]) * hs, hy = st.y + (h[1] + d[1]) * hs;
      const angTo = (g) => { const p = tgtPt22(S, g, t, W.pt); if (!p) return null; const dx = f * (p[0] - hx); if (dx < 6 * hs) return null; return clamp(Math.atan2(p[1] - hy, dx) / D2R, -60, 70); };
      const a1 = angTo(L[k][1]);
      if (k > 0 && t < L[k][0] + 0.2) { const a0 = angTo(L[k - 1][1]); if (a0 != null && a1 != null) return lerp(a0, a1, sm22((t - L[k][0]) / 0.2)); }
      return a1;
    }
    function stumble22(A, t, W) {
      if (!W || !W.shotgun || !(A._lv && A._lv.gun === "ORDINARY")) return 0;
      let k = 0; for (const T of W.ts || []) { const tau = t - T; if (tau >= 0 && tau < 0.6) k = Math.max(k, tau < 0.06 ? tau / 0.06 : Math.exp(-(tau - 0.06) * 5)); }
      return k;
    }
    function gaitJ22(A, st, t, gait, ph) { let p = CYCLE[(GAIT[gait] || GAIT.walk).cyc](ph + (A.phase || 0)); p = fightMods(carryArms(p, st, A), st, t); return joints(p); }
    function frame22(A, T, d) { if (d > 3 || !CUR) return null; const s = actorState(A, T, CUR.plate, d + 1); return actorJoints(A, s, T, d + 1); }
    function legsIK22(JL, hN, feet) {
      const knee = [], foot = [], toe = [];
      for (let i = 0; i < JL.foot.length; i++) { const [k, f] = H.ik(hN, feet[i], LT22, LS22, "fwd"); knee.push(k); foot.push(f); toe.push(add22(f, sub22(JL.toe[i], JL.foot[i]))); }
      return { knee, foot, toe };
    }
    function squash22(J, m) {
      const X = (p) => [p[0] * m, p[1]];
      const o = { ...J, hip: X(J.hip), neck: X(J.neck), sh: X(J.sh), up: [J.up[0] * m, J.up[1]], knee: J.knee.map(X), foot: J.foot.map(X), toe: J.toe.map(X), elbow: J.elbow.map(X), hand: J.hand.map(X), head: { ...J.head, c: X(J.head.c) } };
      if (J.aim != null) { const a = J.aim * D2R; o.aim = Math.atan2(Math.sin(a), m * Math.cos(a) || 1e-6) / D2R; }
      return o;
    }
    function move22(S, A, st, t, d, J, P, aj) {
      if ((J.view || "side") !== "side" || !CUR) return J;
      const gs = gos22(A);
      const mv = st.moving && !st.moving.pose && !st.moving.cycle && !st.moving.depth && WALK22[st.moving.gait] ? st.moving : null;
      const g = mv ? gs.find((q) => Math.abs(q.t0 - mv.t0) < 1e-6) : null;
      const ge = !st.moving ? gs.filter((q) => q.walk && !q.cut && t >= q.t1 && t < q.t1 + 0.25).pop() || null : null; // a walk that ended just now
      const long = long22(st.prop), aw = long && P.aim.length ? aimWin22(P, t) : null;
      const aimOn = !!aw && aw.w > 0 && (!!mv || !!ge || aw.W.src === "aim_move");
      const cycOn = long && !!st.cyc && !!GCYC22[st.cyc.name] && (!!mv || !!ge);
      const f = st.face || 1, against = (q) => !!q && (q.to[0] - q.from[0]) * f < -2;
      const rev = (!!mv && !!g && against(g) && (!!g.go.back || aimOn || cycOn)) || (!!ge && against(ge) && (!!ge.go.back || aimOn || cycOn));
      if (!rev && !aimOn && !cycOn) return J;
      let JL = J;
      if (mv && rev) { // backing away: the walk cycle run backward (the planted foot stays planted as the body moves back over it)
        JL = gaitJ22(A, st, t, mv.gait, -(st.movePh || 0));
        const tau = t - mv.t0;
        if (mv.fromStill && tau >= 0 && tau < 0.25) { const c = (P._kc ||= {}), key = "s" + mv.t0 + ":" + d, K0 = key in c ? c[key] : (c[key] = frame22(A, mv.t0 - 1e-4, d)); if (K0 && (K0.view || "side") === "side") JL = bl22(K0, JL, sm22(tau / 0.25)); }
      } else if (ge) { // a walk that ended just now: the legs ease out of its last stride (forward or backward) into the held pose
        const c = (P._kc ||= {}), key = "e" + ge.t0 + ":" + (rev ? 1 : 0) + ":" + d;
        const KE = key in c ? c[key] : (c[key] = (() => { if (d > 3) return null; const s = actorState(A, ge.t1 - 1e-4, CUR.plate, d + 1); if (!s.moving) return null; return gaitJ22(A, s, ge.t1 - 1e-4, s.moving.gait, (rev ? -1 : 1) * (s.movePh || 0)); })());
        if (KE) { const already = st.prevPose === "__gait" && Math.abs(st.poseT - ge.t1) < 0.03; JL = bl22(KE, already ? aj(A, { ...st, prevPose: null }, t, d) : J, sm22((t - ge.t1) / 0.25)); }
      }
      if (!aimOn && !cycOn) return JL;
      // the upper body: the aim pose (or the gun cycle), its recoil, the bore on the live target
      const W = aw ? aw.W : null, stb = stumble22(A, t, W);
      let Pu = cycOn ? CYCLE[st.cyc.name]((t - st.cyc.t0) * (st.cyc.rate || 1), st.cyc) : upper22(A, st, t, W);
      if (stb) Pu = { ...Pu, lean: (Pu.lean || 0) - 9 * stb, ht: (Pu.ht || 0) - 4 * stb };
      Pu = fightMods(carryArms(Pu, st, A), st, t);
      // the hip: steadier, a little lower while moving (the tactical walk), easing in / out with the move
      const dw = mv ? rmp22(t, mv.t0, mv.t0 + 0.25) : ge ? 1 - sm22(clamp((t - ge.t1) / 0.25, 0, 1)) : 0;
      const hN = [JL.hip[0] - 3.5 * stb, JL.hip[1] + dw * ((-46 - JL.hip[1]) * 0.55 + 2.5)];
      const strafe = !!mv && Math.abs(mv.to[1] - mv.from[1]) > 1.25 * Math.abs(mv.to[0] - mv.from[0]) && Math.abs(mv.to[1] - mv.from[1]) > 20; // mostly in depth: short side steps
      const feet = strafe ? JL.foot.map((p, i) => [lerp(i ? -5 : 6, p[0], 0.45), p[1] * 0.7]) : JL.foot;
      const lg = legsIK22(JL, hN, feet), hs = hsSt22(A, st);
      let Ju = joints(Pu), dd = sub22(hN, Ju.hip);
      if (!cycOn && W && W.tg && W.tg.length) { const a = liveAim22(S, A, st, t, W, Ju, dd, hs); if (a != null) { Pu = { ...Pu, aim: a }; Ju = joints(Pu); dd = sub22(hN, Ju.hip); } }
      const M = (p) => add22(p, dd);
      let out = { ...JL, hip: hN, knee: lg.knee, foot: lg.foot, toe: lg.toe, up: Ju.up, neck: M(Ju.neck), sh: M(Ju.sh), elbow: Ju.elbow.map(M), hand: Ju.hand.map(M), head: { ...Ju.head, c: M(Ju.head.c) } };
      for (const k of ["aim", "mag", "magOut", "shell"]) { if (Ju[k] != null) out[k] = Ju[k]; else delete out[k]; }
      if (st.faceT != null && st.prevFace != null && st.prevFace !== st.face && t >= st.faceT && t < st.faceT + 0.16) out = squash22(out, -Math.cos(Math.PI * (t - st.faceT) / 0.16)); // swung round to a target on the other side
      const w = cycOn ? 1 : aw.w;
      return w < 1 ? bl22(JL, out, w) : out;
    }
    // ---------------- render: arm paths (give, grab_item, the pouch draw) — targets: "cur" | "pre" | "post" | "g2" (the support hand on
    // the gun) | { w: [x, y] } (a stage point) | { pt } (from the shoulder) | { own: slot } | { slot: [key, slot, item] } | { ah: [key, i] }
    function evalT22(A, st, t, d, J, W, tg, i, ctx) {
      if (tg === "cur") return J.hand[i];
      if (tg === "pre" || tg === "post") { const T = tg === "pre" ? W.t0 - 1e-3 : W.t1 + 1e-3, c = (W._c ||= {}), R = T in c ? c[T] : (c[T] = frame22(A, T, d)); return R ? add22(J.sh, sub22(R.hand[i], R.sh)) : J.hand[i]; }
      if (tg === "g2") return ctx.g2 || J.hand[i];
      const f = st.face || 1, hs = hsSt22(A, st), toFig = (p) => [(p[0] - st.x) / (f * hs), (p[1] - st.y) / hs];
      if (tg.w) return toFig(tg.w);
      if (tg.pt) return add22(J.sh, tg.pt);
      if (tg.own) { const g = MZ22.geo(J, slotE22(A, tg.own), tg.it || null); if (g.pouch && g.pouch.length) return add22(g.pouch[0], [0.6, -0.4]); if (g.band) return [lerp(g.band[0][0], g.band[1][0], 0.6), lerp(g.band[0][1], g.band[1][1], 0.6)]; return g.grip || J.hand[i]; }
      if (tg.slot || tg.ah) {
        const B = CUR && CUR.actors[(tg.slot || tg.ah)[0]]; if (!B || d > 3) return J.hand[i];
        const bs = actorState(B, t, CUR.plate, d + 1), bJ = actorJoints(B, bs, t, d + 1), bh = hsSt22(B, bs), bf = bs.face || 1;
        const q = tg.slot ? MZ22.geo(bJ, slotE22(B, tg.slot[1]), tg.slot[2]).grip || bJ.hip : bJ.hand[tg.ah[1]];
        return toFig([bs.x + bf * q[0] * bh, bs.y + q[1] * bh]);
      }
      return J.hand[i];
    }
    function evalA22(A, st, d, J, W, ag) {
      if (typeof ag === "number") return ag;
      if (ag === "cur") return J.aim != null ? J.aim : fore22(J, 1);
      if (ag === "pre" || ag === "post") { const T = ag === "pre" ? W.t0 - 1e-3 : W.t1 + 1e-3, c = (W._c ||= {}), R = T in c ? c[T] : (c[T] = frame22(A, T, d)); return R ? (R.aim != null ? R.aim : null) : null; }
      if (ag && ag.wa != null) return (st.face || 1) > 0 ? ag.wa : 180 - ag.wa;
      return null;
    }
    function along22(keys, u, ev) {
      if (u <= keys[0][0]) return ev(keys[0][1]);
      for (let k = 0; k < keys.length - 1; k++) {
        const a = keys[k], b = keys[k + 1]; if (u > b[0]) continue;
        const w = sm22((u - a[0]) / Math.max(1e-6, b[0] - a[0])), P0 = ev(a[1]), P1 = ev(b[1]);
        if (P0 == null) return P1; if (P1 == null) return P0;
        return Array.isArray(P0) ? [lerp(P0[0], P1[0], w), lerp(P0[1], P1[1], w)] : P0 + wr22(P1 - P0) * w;
      }
      return ev(keys[keys.length - 1][1]);
    }
    function arms22(A, st, t, d, J, P) {
      let out = J;
      for (const W of P.W) {
        if (t < W.t0 || t >= W.t1) continue;
        const u = (t - W.t0) / (W.t1 - W.t0), i = W.hand, ctx = {};
        out = { ...out, elbow: out.elbow.slice(), hand: out.hand.slice() };
        const T = along22(W.keys, u, (tg) => evalT22(A, st, t, d, out, W, tg, i, ctx));
        if (T) { const [e, h] = H.ik(out.sh, T, LU22, LL22, "down"); out.elbow[i] = e; out.hand[i] = h; }
        if (W.aim) { const a = along22(W.aim, u, (ag) => evalA22(A, st, d, out, W, ag)); if (a != null) out.aim = a; }
        if (W.k2) {
          if (out.aim != null) { const r = out.aim * D2R; ctx.g2 = add22(out.hand[1], [15 * Math.cos(r) + 2 * Math.sin(r), 15 * Math.sin(r) - 2 * Math.cos(r)]); }
          const T2 = along22(W.k2, u, (tg) => evalT22(A, st, t, d, out, W, tg, 1 - i, ctx));
          if (T2) { const [e2, h2] = H.ik(out.sh, T2, LU22, LL22, "down"); out.elbow[1 - i] = e2; out.hand[1 - i] = h2; }
        }
      }
      return out;
    }
    // ---------------- render: the head onto the neighbour's shoulder (lean_on) — the upper body turns about the hip toward it
    function lean22(A, st, t, d, J, P) {
      let out = J;
      for (const L of P.lean) {
        const w = rmp22(t, L.t0, L.t0 + L.dur) * (1 - rmp22(t, L.t1, L.t1 + 0.6)); if (w <= 0 || d > 3) continue;
        const B = CUR.actors[L.target]; if (!B || B === A) continue;
        const bs = actorState(B, t, CUR.plate, d + 1), bJ = actorJoints(B, bs, t, d + 1), bh = hsSt22(B, bs), bf = bs.face || 1, q = bodyPt(bJ, "shoulders");
        const f = st.face || 1, hs = hsSt22(A, st), T = [(bs.x + bf * q[0] * bh - st.x) / (f * hs), (bs.y + (q[1] - 8.5) * bh - st.y) / hs];
        const v0 = sub22(out.head.c, out.hip), v1 = sub22(T, out.hip);
        const th = clamp(wr22((Math.atan2(v1[1], v1[0]) - Math.atan2(v0[1], v0[0])) / D2R), -42, 42) * w, R = (p) => rot22(p, out.hip, th);
        out = { ...out, neck: R(out.neck), sh: R(out.sh), up: rot22(out.up, [0, 0], th), elbow: out.elbow.map(R), hand: out.hand.map(R), head: { ...out.head, c: R(out.head.c), ang: out.head.ang + th * 0.5 + Math.sign(th) * 10 * w } };
        if (out.aim != null) out.aim += th;
      }
      return out;
    }
    let aj22 = null;
    function j22(A, st, t, d, J) {
      const P = A._m22;
      if (st.on || st.haulJ || st.hidden || (st.rise && t < st.rise.t0 + st.rise.dur)) return J;
      let out = J;
      if (P.aim.length || P.move) out = move22(CUR, A, st, t, d, out, P, aj22);
      if (P.W.length) out = arms22(A, st, t, d, out, P);
      if (P.lean.length) out = lean22(A, st, t, d, out, P);
      return out;
    }
    aj22 = HOOKS.onJoints("m22_gunsMove", (A, st, t, depth, J) => { if (!A || !A._m22 || !st || !J || !CUR || st._m20J || (st.down && t >= st.down.t0)) return J; return j22(A, st, t, depth || 0, J); });
    // ---------------- OBJ m21_gun with `m22arc`: an item flung from a hand (grab_item) — up in an arc, spinning, lands, bounces, lies there
    { const d21 = OBJ.m21_gun.draw; OBJ.m21_gun.draw = (E, o, t, on, S) => (o.m22arc == null ? d21(E, o, t, on, S) : fling22(E, o, t, on, S || o._stage)); }
    function fling22(E, o, t, on, S) {
      const hide = () => { E.P.setAttribute("opacity", 0); E.P.removeAttribute("transform"); };
      if (!on || t < o.at || !S) return hide();
      if (!E.k22) {
        const A = S.actors[o.from.actor]; if (!A || !CUR) return hide();
        const T = o.from.t - 1e-3, s = actorState(A, T, S.plate, 1), J = actorJoints(A, s, T, 1), i = o.from.hand ?? 1, hs = hsSt22(A, s), f = s.face || 1, gun = isGun(o.item.type);
        E.k22 = { p: [s.x + f * J.hand[i][0] * hs, s.y + J.hand[i][1] * hs], a: gun && J.aim != null && i === 1 ? J.aim : fore22(J, i) - (gun ? 0 : 90), f, s: hs };
      }
      const a = E.k22, dur = o.dur || 0.6, tau = t - o.at, u = clamp(tau / dur, 0, 1), gun = isGun(o.item.type), s = a.s;
      const lift = (gun ? (o.item.type === "pistol" ? 3.6 : 5.8) : 1.4) * s, to = [o.to[0], o.to[1] - lift], fR = o.restFace ?? a.f;
      let x = lerp(a.p[0], to[0], u), y = lerp(a.p[1], to[1], u) - o.m22arc * 4 * u * (1 - u);
      let ang = a.a + (wr22((o.restRot ?? 0) + (gun ? 0 : -90) - a.a) + 360 * Math.trunc(o.spin ?? 1)) * sm22(u);
      const tb = tau - dur; if (tb > 0 && tb < 0.26) { const k = Math.sin(Math.PI * tb / 0.26) * (1 - tb / 0.26); y -= 4 * s * k; ang += 7 * k; }
      const sx = a.f !== fR ? a.f * Math.cos(Math.PI * sm22(clamp((u - 0.3) / 0.4, 0, 1))) : a.f;
      E.P.setAttribute("transform", `translate(${x.toFixed(2)},${y.toFixed(2)}) scale(${(sx * s).toFixed(4)},${s.toFixed(4)}) rotate(${ang.toFixed(2)})`);
      E.P.setAttribute("opacity", 1);
    }
    // ---------------- mount A (before every kit): the steps → plain steps the engine already draws + the plans
    const MINE22 = (q) => !!(q.give || q.grab_item || q.aim_move !== undefined || q.throw_grenade || q.muzzle_shove || q.lean_on !== undefined || (q.go && q.go.back) || (q.set_down && q.set_down.surface != null) || (q.draw && nade22(q.draw)));
    function addObj22(S, o, front) {
      o._stage = S; const g = front ? el("g", {}, S.front) : el("g", {});
      S.objs.push({ o, g, E: OBJ[o.type].make(g, o, `${S.shot.id}m22_${S.objs.length}`), sortable: !front });
    }
    function pre22a(S) {
      const sst = S.shot.stage || {}, on = HID22(S, "m22", M22c() || !!(sst && sst.motion >= 22)), warn = HID22(S, "_m22warn", []);
      const w = (A, m) => warn.push(`${A ? A.key + ": " : ""}${m}`);
      const fires = () => S.objs.filter((ob) => ob.o.type === "gunfire" && ob.o.actor && !ob.o.vehicle);
      if (!on) {
        for (const A of S.list) if ((A.do || []).some(MINE22)) w(A, "give / grab_item / aim_move / throw_grenade / muzzle_shove / lean_on / go back / set_down surface / a grenade drawn from the pouches need motion 22 (h2/cast.json motion ≥ 22 or stage.motion: 22) — ignored");
        for (const ob of fires()) if (ob.o.pb) warn.push(`gunfire pb by ${ob.o.actor} needs motion 22 — ignored`);
        return;
      }
      const plan = (A) => A._m22 || HID22(A, "_m22", { aim: [], W: [], lean: [], slotEv: [], table: [], move: false });
      const put = (A, ...q) => { A.do = [...(A.do || []), ...q].sort((a, b) => a.t - b.t); };
      const swap = (A, s, ns) => { A.do = (A.do || []).map((q) => (q === s ? ns : q)); };
      const r4 = (v) => +v.toFixed(4);
      // 7) set_down onto a raised surface (rewritten before the carry pass reads it)
      for (const A of S.list) for (const s of [...(A.do || [])]) {
        if (!(s.set_down && s.set_down.surface != null)) continue;
        const D = s.set_down, B = S.actors[D.target];
        if (!Array.isArray(D.to)) { w(A, `t ${s.t}: set_down surface needs to: [x, y] (the floor line under the table)`); continue; }
        if (!B || !B.spec) continue;
        const lift = (D.to[1] - D.surface) / hsOf22(S, B, D.to[0], D.to[1]), p0 = D.pose || "lie_back";
        if (!(lift > 0)) { w(A, `t ${s.t}: set_down surface ${D.surface} is not above its floor line y ${D.to[1]}`); continue; }
        if (!POSE[p0]) continue;
        const nm = `${p0}~m22s${lift.toFixed(1)}`;
        if (!POSE[nm]) POSE[nm] = () => { const p = POSE[p0](); return { ...p, lift: (p.lift || 0) + lift }; };
        swap(A, s, { ...s, set_down: { ...D, pose: nm, end: D.end ?? "stand" } });
        plan(A).table.push({ t: s.t, k: (D.dur ?? 1.2) / 1.2, tgt: B.key, z: D.z ?? D.to[1] + 60 }); // z: drawn in front of the table's occluder (give `z` above its fg z)
      }
      // 1) go back: true — keep the facing, step backward, slower
      for (const A of S.list) {
        if (!(A.do || []).some((q) => q.go && q.go.back)) continue;
        const L = A.do.slice(); A.do = L;
        for (let i = 0; i < L.length; i++) { const q = L[i]; if (!(q.go && q.go.back)) continue; const G = q.go; L[i] = { ...q, go: { ...G, ...(G.face === undefined ? { face: faceBefore(A, q.t - 1e-4) } : {}), ...(G.depth === undefined ? { depth: false } : {}), ...(G.dur || G.speed ? {} : { speed: (SPEED[G.gait || "walk"] || 95) * 0.65 }) } }; }
        plan(A).move = true;
      }
      // 2) muzzle_shove → a knockdown strike with the gun upright across the chest
      for (const A of S.list) for (const s of [...(A.do || [])]) {
        if (!s.muzzle_shove) continue;
        const D = typeof s.muzzle_shove === "string" ? { target: s.muzzle_shove } : s.muzzle_shove, { muzzle_shove: _ms, ...rest } = s;
        if (!S.actors[D.target]) { w(A, `t ${s.t}: muzzle_shove target "${D.target}" is not an actor in this shot`); swap(A, s, rest); continue; }
        if (!long22(propAt22(S, A, s.t, 1))) w(A, `t ${s.t}: muzzle_shove with no long gun in hand 1`);
        swap(A, s, { ...rest, strike: { target: D.target, pose: "m22_shove", wind: "m22_shove_wind", weight: "heavy", tempo: D.tempo ?? "fierce", pt: "chest", vary: false, finisher: false, ...(D.down === false ? {} : { down: "back" }), hit: D.down === false ? { down: false, push: D.push ?? 14 } : { getup: D.getup ?? 0.9, ...(D.push != null ? { push: D.push } : {}) } } });
      }
      // 5) a grenade out of the pouches; throw_grenade
      for (const A of S.list) for (const s of [...(A.do || [])]) {
        if (s.draw && nade22(s.draw)) {
          const D = typeof s.draw === "object" ? s.draw : {}, i = D.hand ?? 1, dur = D.dur ?? 0.5, tg = s.t + 0.45 * dur, slot = D.slot || "pouches", { draw: _d, ...rest } = s;
          swap(A, s, rest);
          plan(A).W.push({ t0: s.t, t1: s.t + dur, hand: i, keys: [[0, "cur"], [0.45, { own: slot }], [1, "post"]] });
          put(A, { t: r4(tg), [i ? "prop" : "prop2"]: { type: "grenade", ...(D.color ? { color: D.color } : {}) } });
          if (D.to) put(A, { t: r4(tg), pose: D.to, blend: +Math.max(0.12, 0.44 * dur).toFixed(3) });
          if (!loadSlots22(A).some((x) => x.slot === slot)) w(A, `t ${s.t}: a grenade drawn from "${slot}" — the figure wears no loadout slot "${slot}" (the hand still goes to the belt)`);
        }
      }
      for (const A of S.list) for (const s of [...(A.do || [])]) {
        if (!s.throw_grenade) continue;
        const D = Array.isArray(s.throw_grenade) ? { to: s.throw_grenade } : s.throw_grenade;
        if (!Array.isArray(D.to)) { w(A, `t ${s.t}: throw_grenade needs to: [x, y] (where it lands, on the floor)`); continue; }
        if (ty22(propAt22(S, A, s.t + 1e-4, 1)) !== "grenade") w(A, `t ${s.t}: throw_grenade with no grenade in hand 1 (draw: "grenade" first)`);
        const t0 = s.t, tr = t0 + 0.34, [ax, ay] = pos22(A, tr), f = faceBefore(A, tr), hs = hsOf22(S, A, ax, ay), pb = poseBefore(A, t0);
        put(A, { t: r4(t0), pose: "grenade_throw_wind", blend: 0.18 }, { t: r4(t0 + 0.26), pose: "grenade_throw", blend: 0.08 }, { t: r4(tr), prop: null }, { t: r4(t0 + 0.8), pose: D.after || (typeof pb === "string" && /^grenade/.test(pb) ? "stand" : pb), blend: 0.35 });
        const gh = (H.E032A && H.E032A.GRENADE_HAND && H.E032A.GRENADE_HAND.grenade_throw) || [37.6, -80], hx = ax + f * gh[0] * hs, hy = ay + gh[1] * hs;
        const s2 = scaleAt(S.plate, D.to[1], D.to[0]), r = 2.8 * 1.3 * hs, fly = D.dur ?? clamp(Math.hypot(D.to[0] - hx, D.to[1] - hy) / 900, 0.45, 1.1), boom = tr + fly + (D.fuse ?? 0.5);
        const arc = D.arc ?? clamp(Math.abs(D.to[0] - hx) * 0.35, 40, 260), size = D.size ?? 70 * s2;
        addObj22(S, { type: "prop", prop: "grenade", centered: true, pin: false, lever: false, x: hx, y: hy, scale: hs, at: r4(tr), until: r4(boom), z: D.to[1] + 1, go: { to: [D.to[0], D.to[1] - r], at: r4(tr), dur: fly, arc, spin: 720 * (Math.sign(D.to[0] - hx) || f), ease: "none" } }, false);
        addObj22(S, { type: "explosion", x: D.to[0], y: D.to[1] - size * 0.35, at: r4(boom), size, debris: 10, smoke: D.smoke ?? 4, seed: D.seed ?? 22 }, true);
        for (const k of D.kill || []) { const B = S.actors[k]; if (!B) { w(A, `throw_grenade kill "${k}" is not an actor`); continue; } const [bx] = pos22(B, boom); put(B, { t: r4(boom + 0.03), hit: { kind: "bullet", weight: "kill", pt: "chest", down: "back", dir: Math.sign(bx - D.to[0]) || 1, fx: false, stop: false, impact: false, push: 18 } }); }
      }
      // 3) give / 4) grab_item — in time order over every actor (each sees the hands the earlier ones left)
      const xs = [];
      for (const A of S.list) for (const s of A.do || []) if (s.give || s.grab_item) xs.push([s.t, A, s]);
      xs.sort((a, b) => a[0] - b[0]);
      let nG = 0;
      for (const [, A, s] of xs) {
        if (s.give) {
          const D = typeof s.give === "string" ? { to: s.give } : s.give, R = S.actors[D.to];
          if (!R || R === A || !R.spec) { w(A, `t ${s.t}: give to "${D.to}" — no such actor in the shot`); continue; }
          let t0 = s.t, i = D.hand ?? null, P = null, fromSlot = null;
          if (D.item && MZ22 && (MZ22.SLOT[D.item] || loadSlots22(A).some((x) => x.slot === D.item))) {
            const se = slotE22(A, D.item); P = se && !se.empty ? MZ22.propOf(se) : null;
            if (!P) { w(A, `t ${s.t}: give from an empty slot "${D.item}"`); continue; }
            i = i ?? 1; fromSlot = D.item; put(A, { t: r4(t0), draw: { slot: D.item, hand: i } }); t0 += isLong22(P.type) ? 0.75 : 0.45; P = { ...P, m21: fromSlot };
          } else {
            const p1 = propAt22(S, A, t0, 1), p0 = propAt22(S, A, t0, 0), ok = (p) => !!p && (!D.item || ty22(p) === D.item);
            i = i ?? (ok(p1) ? 1 : ok(p0) ? 0 : 1); P = i ? p1 : p0; if (typeof P === "string") P = { type: P };
            fromSlot = P && typeof P.m21 === "string" && P.m21 !== "free" ? P.m21 : null;
          }
          if (!P) { w(A, `t ${s.t}: give with an empty hand ${i}`); continue; }
          const long = isLong22(P.type) && i === 1, ri = D.recvHand ?? (isLong22(P.type) ? 1 : propAt22(S, R, t0, 1) ? 0 : 1);
          { const rp = propAt22(S, R, t0, ri); if (rp) w(R, `t ${s.t}: takes the ${P.type} into hand ${ri}, which holds a ${ty22(rp)}`); }
          const dur = Math.max(0.4, D.dur ?? 0.6), tm = t0 + 0.45 * dur, tb = t0 + 0.6 * dur, tx = t0 + 0.8 * dur, te = t0 + dur;
          const [gx, gy] = pos22(A, tx), [rx, ry] = pos22(R, tx), fg = faceBefore(A, tx), fr = faceBefore(R, tx), hg = hsOf22(S, A, gx, gy), hr = hsOf22(S, R, rx, ry);
          const gap = Math.abs(rx - gx) / ((hg + hr) / 2);
          if (gap > 62) w(A, `t ${s.t}: give — ${R.key} stands ${gap.toFixed(0)} units away (hands meet within ≈ 30–60: walk them closer first)`);
          if ((rx - gx) * fg < 0 || (gx - rx) * fr < 0) w(A, `t ${s.t}: give — giver and receiver should face each other`);
          const HP = [r4((gx + rx) / 2), r4((gy - (long ? 52 : 58) * hg + ry - (long ? 52 : 56) * hr) / 2)];
          const t1 = te + 0.3, u = (T) => clamp((T - t0) / (t1 - t0), 0, 1);
          plan(A).W.push({ t0, t1, hand: i, keys: [[0, "cur"], [u(tm), { w: HP }], [u(tx + 0.04), { w: HP }], [1, "post"]], ...(long ? { aim: [[0, "cur"], [u(tm), -82], [u(tx), -82], [1, "post"]], k2: [[0, "cur"], [u(tm), "g2"], [u(tx - 0.02), "g2"], [1, "post"]] } : {}) });
          const r0 = t0 + 0.15 * dur, r1 = te + 0.35, ur = (T) => clamp((T - r0) / (r1 - r0), 0, 1), HR = long ? HP : [r4(HP[0] - fr * 2.2 * hr), HP[1]];
          const th = fg > 0 ? -82 : 262, aR = fr > 0 ? th : 180 - th;
          plan(R).W.push({ t0: r0, t1: r1, hand: ri, keys: [[0, "cur"], [ur(tb), { w: HR }], [ur(tx + 0.04), { w: HR }], [1, "post"]], ...(long && ri === 1 ? { aim: [[0, aR], [ur(tx + 0.05), aR], [1, "post"]], k2: [[0, "cur"], [ur(tx), "cur"], [ur(tx + 0.22), "g2"], [1, "post"]] } : {}) });
          put(A, { t: r4(tx), [i ? "prop" : "prop2"]: null });
          const PR = clean22(P); put(R, { t: r4(tx), [ri ? "prop" : "prop2"]: { ...PR, ...(isGun(PR.type) || isLong22(PR.type) ? { m21: "free" } : {}) } });
          if (fromSlot) plan(A).slotEv.push([fromSlot, tx, null]);
          if (D.into && D.into !== "hand") put(R, { t: r4(r1 + 0.02), stow: { slot: D.into, hand: ri } });
          continue;
        }
        const D = typeof s.grab_item === "string" ? { from: s.grab_item } : s.grab_item, V = S.actors[D.from];
        if (!V || V === A || !V.spec) { w(A, `t ${s.t}: grab_item from "${D.from}" — no such actor in the shot`); continue; }
        const t0 = s.t, tg = t0 + (D.dur ?? 0.45), tr = tg + (D.hold ?? 0.3);
        let P = null, slot = null, vh = null;
        if (D.hand != null) { vh = D.hand; P = propAt22(S, V, tg, vh); }
        else if (D.slot) slot = D.slot;
        else { const p1 = propAt22(S, V, tg, 1); if (p1 && (!D.item || ty22(p1) === D.item)) { vh = 1; P = p1; } else { const se = loadSlots22(V).find((x) => !x.empty && (D.item ? x.item === D.item : isLong22(x.item))); slot = se ? se.slot : null; } }
        if (slot) {
          const se = slotE22(V, slot); P = se && !se.empty ? MZ22.propOf(se) : null;
          if (!P) { w(A, `t ${s.t}: grab_item — ${V.key} has nothing in slot "${slot}"`); continue; }
          if ([propAt22(S, V, tg, 1), propAt22(S, V, tg, 0)].some((p) => p && typeof p === "object" && p.m21 === slot)) w(A, `t ${s.t}: grab_item — ${V.key}'s ${slot} weapon is in his hand then (give hand: 1)`);
        }
        if (!P) { w(A, `t ${s.t}: grab_item — nothing to take from ${V.key} (${D.item || D.slot || "a hand"})`); continue; }
        if (typeof P === "string") P = { type: P };
        const it = clean22(P), [gx, gy] = pos22(A, tr), [vx] = pos22(V, tg), fA = faceBefore(A, tg), fV = faceBefore(V, tg), hsA = hsOf22(S, A, gx, gy);
        if (propAt22(S, A, tg, 1)) w(A, `t ${s.t}: grab_item into hand 1, which holds a ${ty22(propAt22(S, A, tg, 1))}`);
        const away = Math.sign(gx - vx) || -fA, fl = D.fling === false ? null : Array.isArray(D.fling) ? D.fling : [Math.round(gx + away * 80 * hsA), Math.round(gy + 6)];
        const fd = fl ? (Math.sign(fl[0] - gx) || away) * fA : -1, t1 = fl ? tr + 0.35 : tr + 0.1, u = (T) => clamp((T - t0) / (t1 - t0), 0, 1);
        plan(A).W.push({ t0, t1, hand: 1, keys: [[0, "cur"], [u(tg), slot ? { slot: [V.key, slot, P.type] } : { ah: [V.key, vh] }], [u(tg + 0.6 * (tr - tg)), { pt: [-fd * 6, 14] }], ...(fl ? [[u(tr), { pt: [fd * 20, -17] }]] : []), [1, "post"]] });
        put(A, { t: r4(tg), prop: { ...it, hold: "free", m21: "free" } }, { t: r4(tg + 0.05), jolt: { lean: -8, ht: -2, dur: 0.35 } });
        if (fl) put(A, { t: r4(tr), prop: null }, { t: r4(tr), jolt: { lean: 7, ht: 2, dur: 0.3 } });
        if (slot) plan(V).slotEv.push([slot, tg, null]); else put(V, { t: r4(tg), [vh ? "prop" : "prop2"]: null });
        put(V, { t: r4(tg), jolt: { lean: 11 * (Math.sign(gx - vx) || 1) * fV, ht: 3, dur: 0.45 } });
        if (fl) addObj22(S, { type: "m21_gun", id: D.id || `${A.key}_grab${nG++}`, item: it, from: { actor: A.key, hand: 1, t: r4(tr) }, to: [fl[0], fl[1]], z: fl[1] + 1, at: r4(tr), dur: D.fly ?? 0.6, restRot: D.rot ?? -4, restFace: fd * fA, spin: D.spin ?? 1, m22arc: D.arc ?? 70 }, false);
      }
      // 1) aim windows: gunfire on the move + aim_move
      for (const ob of fires()) {
        const o = ob.o, A = S.actors[o.actor]; if (!A || o.turn === false) continue;
        const ts = shotTimes(o); if (!ts.length) continue;
        const lead = o.lead ?? 0.28, tgs = gunTargets(o);
        const W = { src: "fire", t0: ts[0] - lead - 0.15, t1: ts[ts.length - 1] + (typeof o.hold === "number" ? o.hold : 0.55), tg: ts.map((T, k) => [T - lead, tgs[k]]).filter((x) => x[1] != null), pt: o.pt || "head", ts, shotgun: fireKind(o) === "shotgun" };
        if (!gos22(A).some((g) => g.walk && g.t1 > W.t0 && g.t0 < W.t1)) continue; // standing fire: as before
        if (!long22(propAt22(S, A, ts[0], 1))) continue; // pistols: the CQB kit's arm aim
        plan(A).aim.push(W);
      }
      for (const A of S.list) { // a pump / reload written during a walk: the gun cycle rides on the moving body
        if ((A.do || []).some((q) => (q.pump || (q.cycle && GCYC22[typeof q.cycle === "string" ? q.cycle : q.cycle.name])) && gos22(A).some((g) => g.walk && q.t >= g.t0 - 0.05 && q.t < g.t1))) plan(A).move = true;
      }
      for (const A of S.list) {
        const L = (A.do || []).filter((q) => q.aim_move !== undefined);
        L.forEach((q, k) => {
          if (!q.aim_move) return;
          const D = q.aim_move === true ? {} : typeof q.aim_move === "string" || Array.isArray(q.aim_move) ? { target: q.aim_move } : q.aim_move;
          const nx = L.slice(k + 1).find((r) => r.aim_move !== undefined), t1 = Math.min(D.until ?? Infinity, nx ? nx.t : Infinity);
          if (D.target != null && !Array.isArray(D.target) && !S.actors[D.target]) w(A, `t ${q.t}: aim_move target "${D.target}" is not an actor in this shot`);
          if (!long22(propAt22(S, A, q.t + 1e-4, 1))) w(A, `t ${q.t}: aim_move with no long gun in hand 1 (carbine / marksman / shotgun; a pistol on the move: arm1 pistol_aim / gunfire turn: false)`);
          plan(A).aim.push({ src: "aim_move", t0: q.t, t1, tg: D.target != null ? [[q.t, D.target]] : null, pt: D.pt || "head", pose: D.pose, blend: D.blend });
        });
      }
      for (const A of S.list) {
        const P = A._m22; if (!P || !P.aim.length) continue;
        for (const W of P.aim) {
          for (const g of gos22(A)) { // a move in the window: side-on, facing the target (backing away = stepping backward)
            if (!(g.walk && g.t1 > W.t0 && g.t0 < W.t1)) continue;
            const step = (A.do || []).find((q) => q.go === g.go); if (!step) continue;
            const T = Math.max(g.t0, W.t0), cur = W.tg && W.tg.length ? (W.tg.filter((x) => x[0] <= T + 0.3).pop() || W.tg[0])[1] : null;
            let face = g.go.face;
            if (face === undefined && cur != null) { const p = tgtPt22(S, cur, T, W.pt), [ax] = pos22(A, g.t0); if (p && Math.abs(p[0] - ax) > 4) face = Math.sign(p[0] - ax); }
            if (face === undefined && W.src === "aim_move") face = faceBefore(A, g.t0 - 1e-4);
            const ng = { ...g.go, ...(face !== undefined && g.go.face === undefined ? { face } : {}), ...(g.go.depth === undefined ? { depth: false } : {}), ...(face !== undefined && (g.to[0] - g.from[0]) * face < -2 && !g.go.back ? { back: true } : {}) };
            swap(A, step, { ...step, go: ng });
          }
          if (W.src === "aim_move" && W.tg && !Array.isArray(W.tg[0][1])) { // tracking a moving actor: turn to it when it crosses
            const tEnd = Math.min(W.t1, S.shotDur || 30), add = []; let side = null;
            for (let tt = W.t0; tt <= tEnd + 1e-6; tt += 0.1) {
              const p = tgtPt22(S, W.tg[0][1], tt, W.pt), [ax] = pos22(A, tt); if (!p || Math.abs(p[0] - ax) < 6) continue;
              const sd = Math.sign(p[0] - ax);
              if (side === null) { side = sd; if (faceBefore(A, tt) !== sd) add.push({ t: r4(tt), face: sd }); } else if (sd !== side) { side = sd; add.push({ t: r4(tt), face: sd }); }
            }
            if (add.length) put(A, ...add);
          }
        }
      }
      // 2) gunfire pb: point blank — the retention aim, the muzzle slid onto the head
      for (const ob of fires()) {
        const o = ob.o; if (!o.pb) continue;
        const A = S.actors[o.actor]; if (!A) continue;
        const ts = shotTimes(o), tgs = gunTargets(o), p1 = propAt22(S, A, (ts[0] ?? 0) - 0.3, 1);
        if (!long22(p1)) { w(A, `gunfire pb: no long gun in hand 1 (a pistol at point blank: pistol_point_blank / fight-gen point_blank)`); continue; }
        ob.o = { ...o, aim: false }; ob.o._stage = S;
        ts.forEach((T, k) => {
          const g = tgs[k]; if (g == null || Array.isArray(g) || !S.actors[g]) return;
          const t0 = T - 0.3, [ax, ay] = pos22(A, T), hs = hsOf22(S, A, ax, ay), p = tgtPt22(S, g, T, o.pt || "head"); if (!p) return;
          const B = S.actors[g], [bx, by] = pos22(B, T), hb = hsOf22(S, B, bx, by), f = Math.sign(p[0] - ax) || faceBefore(A, T);
          let ang = 0, dx = 0;
          for (let it = 0; it < 3; it++) {
            const J = joints(poseOf({ base: "m22_aim_close", aim: ang })), hx = ax + dx + f * J.hand[1][0] * hs, hy = ay + J.hand[1][1] * hs;
            ang = clamp(Math.atan2(p[1] - hy, Math.max(4, f * (p[0] - hx))) / D2R, -50, 60);
            const m = H.gunMuzzle(joints(poseOf({ base: "m22_aim_close", aim: ang })), { type: ty22(p1), hand: 1 }); if (!m) break;
            dx += p[0] - f * 8 * hb - (ax + dx + f * m.p[0] * hs);
          }
          put(A, ...(faceBefore(A, t0) !== f ? [{ t: r4(t0), face: f }] : []), { t: r4(t0), pose: { base: "m22_aim_close", aim: +ang.toFixed(1) }, blend: 0.14 });
          if (Math.abs(dx) > 2) put(A, { t: r4(T - 0.26), slide: { d: +(Math.abs(dx) / hs).toFixed(2), dir: Math.sign(dx), dur: 0.2 } });
        });
        if (o.after) put(A, { t: r4(ts[ts.length - 1] + 0.45), pose: o.after, blend: 0.25 });
      }
      // 6) lean_on
      for (const A of S.list) {
        const L = (A.do || []).filter((q) => q.lean_on !== undefined);
        L.forEach((q, k) => {
          if (!q.lean_on) return;
          const D = typeof q.lean_on === "string" ? { target: q.lean_on } : q.lean_on;
          if (!S.actors[D.target] || S.actors[D.target] === A) { w(A, `t ${q.t}: lean_on target "${D.target}" is not another actor in this shot`); return; }
          const nx = L.slice(k + 1).find((r) => r.lean_on !== undefined);
          plan(A).lean.push({ t0: q.t, t1: nx ? nx.t : Infinity, target: D.target, dur: D.dur ?? 0.8 });
        });
      }
    }
    // ---------------- mount B (after the loadout pass): slot events (a weapon given away / torn off its slot), table poses
    function pre22b(S) {
      if (!S.m22) return;
      for (const A of S.list) {
        const P = A._m22; if (!P) continue;
        if (P.slotEv.length) {
          const M = A.F && A.F._m21;
          if (!M) { S._m22warn.push(`${A.key}: a weapon taken off a slot needs the body loadout (motion 21) — the slot keeps drawing it`); }
          else for (const [slot, t, v] of P.slotEv) { (M.ev[slot] ||= []).push([+t.toFixed(4), v]); M.ev[slot].sort((a, b) => a[0] - b[0]); }
        }
        for (const T of P.table) {
          for (const q of A.do || []) { if (q.t < T.t - 1e-6 || q.t > T.t + 1.3 * T.k) continue; if (q.pose === "m20_lower") q.pose = "m22_lower_table"; else if (q.pose === "m20_lay") q.pose = "m22_lay_table"; }
          const B = S.actors[T.tgt]; if (B) B.do = [...(B.do || []), { t: +(T.t + 1.1 * T.k - 0.004).toFixed(4), z: T.z }].sort((a, b) => a.t - b.t);
        }
      }
    }
    HOOKS.onMount("m22_gunsMove", { pre: pre22a, post: pre22b });
  }
  // ---- motion 22 pass: guns on the move + hand-overs END (stage)
  // ---- motion 23 pass: tired / winded START (stage, 2026-11-20, owner: "the tired pose is one single bend-over-and-pant for every
  // case") — guide/everyday-acting.md "Tired, winded, hurt (motion 23)". GATED: only a shot with h2/cast.json `motion >= 23` or its
  // own `stage.motion >= 23` (S.m23, decided at mount) reads the fields below; below it they are ignored (validate warns) and nothing
  // changes. The new rest poses themselves (brace_wall, lean_tool, retch, clutch_* … rig.js "motion 23 pass") work at any level.
  // 1. BREATH LAYER — actor field / step `breath: "light" | "hard" | "spent" | null | { level, calm?, rate?, fog?, mouth?, sweat? }`:
  //    from `t` the body breathes on top of WHATEVER pose / cycle it holds (standing, braced, seated, kneeling, lying): an
  //    asymmetric breath (a quick in, a long out) heaves the upper body about the hip — a bent body rocks, an upright one lifts its
  //    shoulders, a lying one lifts its chest —, the head lifts on the in-breath, the mouth gulps (hard / spent; light = closed),
  //    hands resting ON something (H2.TIRED23 `plant`: knees, a wall, a desk, a tool, the floor) stay put while the elbows give.
  //    `calm: s` = it eases down to light over ≈ s seconds (getting the breath back); `fog: true` = a puff of breath on every out-breath
  //    (cold night); `sweat: 0–1` = the sweat beads. Walking: a third of the heave, no planted hands. Changes cross-fade over 0.4 s.
  // 2. Step `tired: { pose?: "auto" | <pose>, breath?: "hard" (default) | "light" | "spent", near?: "wall" | "low" | "tool" | "floor" |
  //    "wall_back", wound?: "arm" | "side" | "knee", sick?: true, blend? (0.5), calm?, fog?, expr? }` — the rest pose + the breath in one
  //    step. "auto" picks by what is there (wound → clutch_*, sick → retch, near → braced on it, a long tool in hand → lean_tool,
  //    another thing in hand → bent_hold / hips_bent …), the actor's combat level (ELITE / SKILLED recover standing: head_back,
  //    hips_bent, hands_on_head; ORDINARY doubles over: hands_on_knees, kneel_spent, brace…) and a hash of the shot — never the pose
  //    the actor already holds. Gate pipeline/h2/tired-check.mjs flags a part that repeats one.
  // 3. Step `slide_down: { dur? (1.4) }` — from lean_wall, down the wall (slide_wall_mid) to sit_wall.
  // 4. lean_tool / lean_tool_low stand the hand-1 prop upright under the hands (its foot on the floor).
  // Wired: H2_E025.mount wrapped (pre23 before every kit), actorJoints wrapped (the heave), one spread in the actor draw call
  // (m23Face: mouth, sweat, fog, the tool prop). Seek-safe: pure functions of t.
  let m23Face = null;
  {
    const T23 = H.TIRED23 || {};
    const M23c = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 23); };
    const HID23 = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const LU23 = H.L.upper, LL23 = H.L.lower, D2R23 = Math.PI / 180;
    const sm23 = (u) => u * u * (3 - 2 * u), cl23 = (v, a, b) => Math.max(a, Math.min(b, v));
    // level → rate (breaths / s), heave (deg of the back about the hip), rise (units of the shoulders up the spine), nod (deg of the
    // head), mouth (open on the in-breath; 0 = closed)
    const LV23 = {
      light: { rate: 0.42, rot: 1.1, rise: 0.35, nod: 1.0, mouth: 0, irr: 0 },
      hard: { rate: 0.92, rot: 3.4, rise: 0.85, nod: 2.6, mouth: 0.7, irr: 0.12 },
      spent: { rate: 1.2, rot: 4.8, rise: 1.15, nod: 3.4, mouth: 0.9, irr: 0.28 },
    };
    const MINE23 = (q) => q.breath !== undefined || q.tired !== undefined || q.slide_down !== undefined;
    const norm23 = (v) => (v == null || v === false ? null : typeof v === "string" ? (LV23[v] ? { level: v } : null) : typeof v === "object" ? (LV23[v.level || "hard"] ? { level: "hard", ...v } : null) : v === true ? { level: "hard" } : null);
    const propAt23 = (A, t) => { let p = A.prop ?? null; for (const q of A.do || []) { if (q.t > t + 1e-6) break; if (q.prop !== undefined) p = q.prop; } return p ? (typeof p === "string" ? { type: p } : p) : null; };
    const poseAt23 = (A, t) => { let p = A.pose ?? "stand"; for (const q of A.do || []) { if (q.t > t + 1e-6) break; if (q.pose !== undefined) p = q.pose; } return typeof p === "string" ? p : null; };
    const level23 = (S, A) => {
      const c = (window.H2_DATA && window.H2_DATA.cast) || {}, ch = (c.characters || {})[String(A.who || A.key || "").split("@")[0]];
      const ov = ((S.shot.stage || {}).combat || {})[A.key], lv = (typeof ov === "string" ? ov : ov && ov.level) || (ch && ch.combat && (typeof ch.combat === "string" ? ch.combat : ch.combat.level));
      return ["ELITE", "SKILLED", "ORDINARY"].includes(lv) ? lv : "ORDINARY";
    };
    const toolLen23 = (p) => { if (!p) return 0; const W = H.MATRIX && H.MATRIX.WEAPON, w = W && W[p.type]; if (w && w.fam !== "longgun" && w.fam !== "knife") return w.len || 0; return /fork|staff|crook|stick|spade|shovel|rake|hoe|broom|oar|pole|cue|bat|sledge|halligan|pry_bar|bar|axe|club/.test(p.type) ? 40 : 0; };
    // the auto rest pose (see 2.)
    function pick23(S, A, q, T) {
      const prev = poseAt23(A, q.t), p = propAt23(A, q.t), lv = level23(S, A), deep = (T.breath || "hard") === "spent";
      let c;
      if (T.wound) c = [{ arm: "clutch_arm", side: "clutch_side", knee: "clutch_knee" }[T.wound] || "clutch_side"];
      else if (T.sick) c = [T.near === "low" || T.near === "wall" ? "retch_brace" : "retch"];
      else if (T.near === "wall") c = deep ? ["brace_wall_arm", "brace_wall"] : ["brace_wall", "brace_wall_arm"];
      else if (T.near === "low") c = ["brace_low"];
      else if (T.near === "wall_back") c = deep ? ["sit_wall"] : ["lean_wall", "sit_wall"];
      else if (T.near === "floor") c = deep ? ["all_fours", "sit_legs_out", "lie_gasp"] : ["kneel_spent", "sit_legs_out"];
      else if (toolLen23(p) >= 30) c = [toolLen23(p) >= 44 ? "lean_tool" : "lean_tool_low"];
      else if (p && p.type) c = lv === "ORDINARY" || deep ? ["bent_hold", "hands_on_knees"] : ["bent_hold", "hips_bent"];
      else if (deep) c = ["kneel_spent", "hands_on_knees", "all_fours"];
      else c = lv === "ELITE" ? ["head_back", "hips_bent", "hands_on_head"] : lv === "SKILLED" ? ["hips_bent", "head_back", "hands_on_knees"] : ["hands_on_knees", "kneel_spent", "hips_bent"];
      const opts = c.filter((n) => n !== prev && H.POSE[n]);
      const L2 = opts.length ? opts : c;
      return L2[hash(`${S.shot.id}:${A.key}:${q.t}`) % L2.length];
    }
    function pre23(S) {
      const sst = S.shot.stage || {}, on = HID23(S, "m23", M23c() || !!(sst && sst.motion >= 23)), warn = HID23(S, "_m23warn", []);
      if (!on) { for (const A of S.list) if (A.breath !== undefined || (A.do || []).some(MINE23)) warn.push(`${A.key}: breath / tired / slide_down need motion 23 (h2/cast.json motion ≥ 23 or stage.motion: 23) — ignored`); return; }
      for (const A of S.list) {
        if (A.breath === undefined && !(A.do || []).some(MINE23)) continue;
        const B = [], add = [];
        if (A.breath !== undefined) B.push([0, norm23(A.breath)]);
        const keep = [];
        for (const q of A.do || []) {
          if (!MINE23(q)) { keep.push(q); continue; }
          const { breath, tired, slide_down, ...rest } = q;
          if (Object.keys(rest).length > 1) keep.push(rest); // other fields of the same step stay
          if (breath !== undefined) B.push([q.t, norm23(breath)]);
          if (tired !== undefined && tired !== null && tired !== false) {
            const T = typeof tired === "string" ? (LV23[tired] ? { breath: tired } : { pose: tired }) : tired === true ? {} : tired;
            const pose = !T.pose || T.pose === "auto" ? pick23(S, A, q, T) : T.pose;
            if (!H.POSE[pose]) warn.push(`${A.key}: tired pose "${pose}" unknown`);
            else add.push({ t: q.t, pose, blend: T.blend ?? 0.5, ...(T.expr ? { expr: T.expr } : (T.breath === "spent" ? { expr: "tired" } : {})) });
            B.push([q.t, norm23({ level: T.breath || "hard", ...(T.calm != null ? { calm: T.calm } : {}), ...(T.fog ? { fog: T.fog } : {}), ...(T.sweat != null ? { sweat: T.sweat } : {}) })]);
          }
          // motion 54 (E041): `slide_down: { slide }` is the evac chute (OBJ evac_slide, aircraft.md), not this wall slide — no wall poses
          if (slide_down !== undefined && slide_down !== null && slide_down !== false && !(S.m54 && typeof slide_down === "object" && slide_down.slide)) {
            const d = (slide_down && slide_down.dur) || 1.4, from = poseAt23(A, q.t);
            if (from !== "lean_wall") warn.push(`${A.key}: slide_down at ${q.t} starts from "${from}", not lean_wall — the back leaves the wall`);
            add.push({ t: q.t, pose: "slide_wall_mid", blend: 0.5 * d }, { t: +(q.t + 0.5 * d).toFixed(4), pose: "sit_wall", blend: 0.5 * d });
          }
        }
        A.do = [...keep, ...add].sort((a, b) => a.t - b.t);
        B.sort((a, b) => a[0] - b[0]);
        HID23(A, "_m23", { B, h: (hash(String(A.spec && A.spec.id) + A.key) % 997) / 997, fog: null });
      }
    }
    // breath segment k at shot time t → { w (0..1 in-breath), ph, amp {rot, rise, nod, mouth}, fog, sweat, rate }
    function seg23(P, k, t) {
      const [t0, c] = P.B[k]; if (!c) return null;
      const L0 = LV23[c.level] || LV23.hard, Lt = LV23.light, tau = Math.max(0, t - t0);
      const calm = c.calm > 0 ? c.calm : 0, e = calm ? Math.exp(-tau / (calm / 2.5)) : 1;
      const r0 = c.rate || L0.rate, r1 = Lt.rate;
      const ph = P.h * 3 + (calm ? r1 * tau + (r0 - r1) * (calm / 2.5) * (1 - e) : r0 * tau);
      const n = Math.floor(ph), f = ph - n, irr = (L0.irr || 0) * e;
      const depth = 1 - irr + irr * (0.5 + 0.5 * Math.sin(n * 2.37 + P.h * 9));
      const w = (f < 0.38 ? sm23(f / 0.38) : 1 - sm23((f - 0.38) / 0.62)) * depth;
      const mx = (a, b) => b + (a - b) * e;
      return { w, ph, f, n, rate: r1 + (r0 - r1) * e, rot: mx(L0.rot, Lt.rot), rise: mx(L0.rise, Lt.rise), nod: mx(L0.nod, Lt.nod),
        mouth: c.mouth === false ? 0 : mx(c.mouth != null && c.mouth !== true ? +c.mouth : L0.mouth, 0), fog: c.fog ? (c.fog === true ? 1 : +c.fog) : 0, sweat: c.sweat || 0 };
    }
    // the breath now: the current segment cross-faded from the one before over 0.4 s
    function now23(A, t) {
      const P = A._m23; if (!P || !P.B.length) return null;
      let k = -1; for (let i = 0; i < P.B.length; i++) if (P.B[i][0] <= t + 1e-9) k = i;
      if (k < 0) return null;
      const cur = seg23(P, k, t), u = sm23(cl23((t - P.B[k][0]) / 0.4, 0, 1));
      const prv = u < 1 && k > 0 ? seg23(P, k - 1, t) : null;
      if (!cur && !prv) return null;
      const z = { w: 0, rot: 0, rise: 0, nod: 0, mouth: 0, fog: 0, sweat: 0 };
      const a = prv || z, b = cur || z, mix = (key) => (a[key] || 0) * (1 - u) + (b[key] || 0) * u;
      return { heave: (a.w || 0) * (a.rot || 0) * (1 - u) + (b.w || 0) * (b.rot || 0) * u, lift: (a.w || 0) * (a.rise || 0) * (1 - u) + (b.w || 0) * (b.rise || 0) * u,
        nod: (a.w || 0) * (a.nod || 0) * (1 - u) + (b.w || 0) * (b.nod || 0) * u, mouthW: (a.w || 0) * (a.mouth || 0) * (1 - u) + (b.w || 0) * (b.mouth || 0) * u,
        mouthOn: mix("mouth") > 0.05, fog: mix("fog"), sweat: Math.max(a.sweat || 0, b.sweat || 0), seg: b.rot ? b : a };
    }
    const rotAbout23 = (p, c, deg) => { const r = deg * D2R23, cs = Math.cos(r), sn = Math.sin(r); return [c[0] + (p[0] - c[0]) * cs - (p[1] - c[1]) * sn, c[1] + (p[0] - c[0]) * sn + (p[1] - c[1]) * cs]; };
    function breathJ23(A, st, t, J) {
      const b = now23(A, t); if (!b || (Math.abs(b.heave) < 1e-3 && Math.abs(b.lift) < 1e-3)) return J;
      const pn = typeof st.pose === "string" && !st.moving && !st.cyc ? st.pose : null, info = (pn && T23[pn]) || {};
      const walk = !!st.moving, k = walk ? 0.33 : 1;
      if (st.cyc && st.cyc.name === "pant") return J; // the old heaving cycle already breathes
      const sp = [J.neck[0] - J.hip[0], J.neck[1] - J.hip[1]], sl = Math.hypot(sp[0], sp[1]) || 1;
      const tilt = Math.abs(Math.atan2(sp[0], -sp[1]) / D2R23); // 0 = upright, 90 = lying
      const lie = info.lie || tilt > 80; // a deep bend (hands_on_knees ≈ 63°, all_fours ≈ 78°) still rocks about the hip
      const plant = walk ? [] : info.plant || [];
      const o = { ...J, neck: J.neck.slice(), sh: J.sh.slice(), head: { ...J.head, c: J.head.c.slice() }, elbow: J.elbow.map((e) => e.slice()), hand: J.hand.map((h) => h.slice()) };
      let mv;
      if (lie) { const dy = -1.25 * b.lift * k; mv = (p) => [p[0], p[1] + dy]; }
      else {
        const bend = cl23(tilt / 45, 0, 1), deg = -b.heave * k * (0.35 + 0.65 * bend), up = b.lift * k * (1 - 0.5 * bend), ux = sp[0] / sl, uy = sp[1] / sl;
        mv = (p) => { const q = rotAbout23(p, J.hip, deg); return [q[0] + ux * up, q[1] + uy * up]; };
        o.head.ang = J.head.ang + deg - b.nod * k;
      }
      o.neck = mv(J.neck); o.sh = mv(J.sh); o.head.c = mv(J.head.c);
      for (let i = 0; i < 2; i++) {
        if (plant.includes(i)) {
          const S0 = o.sh, Hd = J.hand[i], a = H.ik(S0, Hd, LU23, LL23, "fwd"), c = H.ik(S0, Hd, LU23, LL23, "back"), e0 = mv(J.elbow[i]);
          const d = (p) => (p[0] - e0[0]) ** 2 + (p[1] - e0[1]) ** 2;
          o.elbow[i] = d(a[0]) <= d(c[0]) ? a[0] : c[0];
        } else { o.elbow[i] = mv(J.elbow[i]); o.hand[i] = mv(J.hand[i]); }
      }
      if (J.finger) o.finger = J.finger;
      return o;
    }
    HOOKS.onJoints("m23_breath", (A, st, t, depth, J) => { if (!A || !A._m23 || depth || !st || !J || !J.neck || st._m20J || (st.down && t >= st.down.t0) || (st.rise && t >= st.rise.t0 && t < st.rise.t0 + st.rise.dur) || st.haulJ || st.emP != null || st.woP != null || (J.view && J.view !== "side")) return J; return breathJ23(A, st, t, J); });
    // ---------------- the face: the gulping mouth, sweat, the breath puff; lean_tool stands the prop upright
    m23Face = function (A, cur, t, J, talk, exprOver, prop, speaking) {
      const P = A._m23, out = {};
      const pn = typeof cur.pose === "string" && !cur.moving && !cur.cyc ? cur.pose : null, info = (pn && T23[pn]) || {};
      if (info.group === "tool" && prop && prop.type) out.prop = { ...prop, upright: true, rot: 0 };
      const b = now23(A, t);
      if (b) {
        const ex = EXPR[cur.expr] || {};
        if (b.mouthOn && !speaking && !ex.mouth && !(exprOver && exprOver.mouth)) { out.exprOver = { ...(exprOver || {}), mouth: "talk" }; out.talk = cl23(0.12 + b.mouthW, 0, 1); }
        if (b.sweat > (cur.sweat || 0)) out.sweat = b.sweat;
      }
      // the breath puff (fog): one per out-breath, from the mouth, drifting forward and up, ≈ 1 s
      const fogOn = b && b.fog > 0 && J && J.head && (J.view || "side") === "side";
      if (fogOn || (P.fog && P.fog.on)) {
        if (!P.fog) { const g = el("g", {}, A.F.g); P.fog = { g, e: [0, 1].map(() => el("ellipse", { fill: "#f3f6f8", stroke: "#b9c4cc", "stroke-width": 0.35, opacity: 0 }, g)), on: false }; }
        P.fog.on = !!fogOn;
        const s = b && b.seg;
        P.fog.e.forEach((E, i) => {
          if (!fogOn || !s) { E.setAttribute("opacity", 0); return; }
          let ap = s.ph - (s.n - i + 0.38); if (ap < 0) ap += 1;
          const age = ap / Math.max(0.3, s.rate);
          if (age > 1.1 || age < 0) { E.setAttribute("opacity", 0); return; }
          const a = J.head.ang * D2R23, mo = [7.2, 5.4], m = [J.head.c[0] + mo[0] * Math.cos(a) - mo[1] * Math.sin(a), J.head.c[1] + mo[0] * Math.sin(a) + mo[1] * Math.cos(a)];
          const r = 1.8 + 6.5 * age;
          E.setAttribute("cx", (m[0] + 2.5 + 10 * age).toFixed(2)); E.setAttribute("cy", (m[1] - 4.5 * age).toFixed(2));
          E.setAttribute("rx", r.toFixed(2)); E.setAttribute("ry", (r * 0.72).toFixed(2));
          E.setAttribute("opacity", (0.72 * b.fog * Math.min(1, age / 0.12) * (1 - age / 1.1)).toFixed(3));
        });
      }
      return out;
    };
    HOOKS.onMount("m23_tired", { pre: pre23 });
  }
  // ---- motion 23 pass: tired / winded END (stage)