  // ---- motion 35 (2026-11-22): HAND TO HAND — people vs people and people vs the dead with empty hands (owner: "engine chiến đấu tay
  // không người vs zombie, người vs người"). Guide: pipeline/h2/guide/hand-to-hand.md. Gate: cast motion ≥ 35 or the shot's
  // `stage.motion: 35` (S.m35). HAND35.pre(S) = a mount PRE hook (before the motion-21 pass, the E016 miss pass and addStrikes):
  //  1. strike `defend: "block" | "parry" | "slip" | "duck" | "hit"` at a LIVING target — the defender answers the blow:
  //     block = the forearm meets it (block_high / _mid / _low by the blow's height), a light jolt back, no damage; parry = the lead hand
  //     knocks it off line (the blow misses, the attacker is thrown off balance); slip = the head slips aside (duck_slip), duck = down
  //     under it (crouch) — both: the blow passes (strike `miss`, no slide back). The defender returns to the pose he held before.
  //  2. strike `ko: true` at a living target — knocked out, not killed: a heavy hit, driven back, falls and lies with eyes closed (no dust
  //     puff: that is for the dead). Body blows at the living (no ko) are knock-downs / reactions as written.
  //  3. step `slam: { target, into: [x, y] | "<spot>", kill?, ko? }` — grab the head with both hands and drive it into something hard
  //     (a wall, a door frame, a table edge, a car door): the empty-hand kill of a dead one (its head breaks on it — W01: head blows kill;
  //     default kill for the dead) or a knockout of the living (default ko). t = the impact. The pair moves together the last 0.38 s.
  const HAND35 = (() => {
    const BLOCK = (y) => (y < -68 ? "block_high" : y < -42 ? "block_mid" : "block_low");
    const living = (B) => !!(B && B.spec && B.spec.kind !== "zombie" && B.spec.kind !== "animal");
    function blowY(pose) { let P; try { P = poseOf(pose); } catch (e) { return -72; } const J = joints(P), pts = [...J.hand, ...J.foot]; return pts.reduce((a, b) => (b[0] > a[0] ? b : a))[1]; }
    const heldPose = (B, T) => { const p = poseBefore(B, T); return p == null ? "stand" : p; };
    const spotXY = (S, v) => { if (Array.isArray(v)) return v; const p = (plateMeta(S.plate).spots || {})[v]; return Array.isArray(p) ? p : p && p.x != null ? [p.x, p.y] : null; };
    // an EXCHANGE between the living (both sides strike, both step in) is placed in TIME order across the fighters — the engine's
    // own step-in works fighter by fighter, so the second one stepped toward where the first had stood before his own step-ins (it went
    // through him). Each empty-hand blow at a standing living one: the striking limb of that blow (fist / foot / knee / elbow) ≈ 9 units
    // short of the head's (chest's) centre, a slide in (never closer than 18 units to his feet) or back (≤ 24 units) in the wind-up, the
    // knees fitting its height (± 6 / 10); the pushes of the blows that land move the one hit (as the engine draws them). The strike
    // is then held where it stands (`step: false`). A held spot (`step: false`), a weapon in hand, a combo: as written.
    const DEF35 = /^(block_|parry$|duck_slip$|hit_|stagger$|crouch$|grapple$)/;
    function retPose(B, T) { // the pose he held before this blow (not a defence / reaction of the exchange)
      let p = B.pose || "stand";
      for (const r of B.do || []) { if (r.t > T - 0.05) break; if (typeof r.pose === "string" && !DEF35.test(r.pose) && !r._h35r) p = r.pose; }
      return p;
    }
    function exchange35(S) {
      const list = [];
      for (const A of S.list) for (const q of A.do || []) {
        const K = q.strike, B = K && K.target && S.actors[K.target];
        if (!K || !living(A) || !living(B) || K.step === false || K._place33 || K._auto || K.combo || typeof K.pose !== "string" || K.pose === "auto") continue;
        const held = (h) => { let p = h === 0 ? A.prop2 : A.prop; for (const r of A.do || []) { if (r.t > q.t) break; if (h === 0 && r.prop2 !== undefined) p = r.prop2; if (h !== 0 && r.prop !== undefined) p = r.prop; } return p; };
        if (held(1) || held(0)) continue;
        list.push({ A, B, q });
      }
      list.sort((x, y) => x.q.t - y.q.t);
      const off = new Map(), offAt = (X) => off.get(X) || 0;
      for (const { A, B, q } of list) {
        const K = q.strike, T = q.t;
        let P; try { P = poseOf(K.pose); } catch (e) { continue; }
        const J = joints(P), kn = /knee/.test(K.pose), el = /elbow/.test(K.pose), leg = /kick|sweep|stomp/.test(K.pose), pts = kn ? J.knee : el ? J.elbow : leg ? J.foot : J.hand, sp = pts.reduce((m, v) => (v[0] > m[0] ? v : m));
        const [ax0, ay] = posBefore(A, T), [bx0, by] = posBefore(B, T), ax = ax0 + offAt(A), bx = bx0 + offAt(B);
        const hs = (A.s || scaleAt(S.plate, ay)) * (A.spec.height || 1), hb = (B.s || scaleAt(S.plate, by)) * (B.spec.height || 1);
        let Pb; try { Pb = poseOf(poseBefore(B, T)); } catch (e) { Pb = POSE.stand(); }
        const Jb = joints(Pb); if (Jb.head.c[1] > -40) continue; // down / sitting: as written
        const pt = K.pt || "head", tq = pt === "head" ? Jb.head.c : bodyPt(Jb, pt), hy = ((by + tq[1] * hb) - ay) / hs;
        const f = fitBlow(K.pose, sp, hy, "hand"), fb = faceBefore(B, T), xh = bx + fb * tq[0] * hb, side = Math.sign(xh - ax) || faceBefore(A, T) || 1;
        let dx = (xh - side * (f.sp[0] - 9) * hs) - ax;
        if (dx * side > 0) dx = side * Math.min(Math.abs(dx), Math.max(0, Math.abs(bx - ax) - 18 * hb)); else dx = side * -Math.min(Math.abs(dx), BACK13_STEP * hs);
        const W = strikeW(K.weight, K.tempo), t0 = T - W.swing - (K.wind ? W.wind * 0.5 : 0.14);
        if (Math.abs(dx) > 2) { A.do.push({ t: +Math.max(0, dx * side < 0 ? T - Math.max(W.swing + (K.wind ? W.wind : 0.2), 0.28) : t0).toFixed(3), slide: { d: Math.abs(dx) / hs, dir: Math.sign(dx), dur: +(dx * side < 0 ? Math.max(W.swing + (K.wind ? W.wind : 0.2), 0.28) : T - t0).toFixed(3) } }); off.set(A, offAt(A) + dx); }
        if (side !== faceBefore(A, T)) A.do.push({ t: +Math.max(0, t0 - 0.06).toFixed(3), face: side });
        q.strike = { ...K, pose: f.pose, step: false, _aim35: +hy.toFixed(1) };
        if (!K.miss && !K._miss) { // the push of a blow that lands moves the one hit (knockAt: hit.push, a knock-down's 24, else the weight's)
          const H0 = q.strike.hit || {}, down = H0.down !== undefined ? H0.down : q.strike.down !== undefined ? q.strike.down : W.down, knock = !!down && H0.getup != null && !H0.lie;
          const push = H0.push ?? (knock ? KNOCK_PUSH : W.push) ?? 0; if (push) off.set(B, offAt(B) + side * push * hb);
        }
      }
      for (const A of S.list) if (A.do) A.do.sort((x, y) => x.t - y.t);
    }
    function pre(S) {
      const imp = [];
      for (const A of S.list) {
        const add = [];
        for (const q of A.do || []) {
          const T = q.t;
          if (q.slam && typeof q.slam === "object" && !q._h35) {
            // a grab-and-drive: one STRIKE (both hands on the neck, the shove) 0.32 s before the impact — the engine's step-in brings the
            // attacker to the target wherever it stands — whose push carries the target the distance from where IT stands to the surface
            // (independent of the attacker's earlier step-ins), the attacker sliding along with it; at t the head meets the surface: the
            // kill (a dead one) / the knockout (the living), a dust burst on the surface.
            q._h35 = true;
            const D = q.slam, B = D.target && S.actors[D.target], to = spotXY(S, D.into);
            if (!B || !to) continue;
            const T0 = T - 0.32, [bx, by] = posBefore(B, T0), hb = (B.s || scaleAt(S.plate, by)) * (B.spec.height || 1), hs = (A.s || scaleAt(S.plate, posBefore(A, T0)[1])) * (A.spec.height || 1);
            const fb = faceBefore(B, T0), Jh = joints(POSE.grapple()), side = Math.sign(to[0] - bx) || -fb || 1;
            const wallX = to[0] - side * 9 * hb, push = Math.max(0, Math.abs(wallX - bx) / hb); // its back (the body) stops at the surface, not the head: driven backwards into it
            const kill = D.kill ?? !living(B), ko = !kill && (D.ko ?? true);
            // both end on ABSOLUTE spots by the surface (a `go` lands on its own spot whatever step-ins came before): it with its back
            // to the surface, he an arm's length off it facing the surface — from wherever they stood (from the wrong side it reads as a
            // grab and a sling round into it)
            const reach = 30 * hs;
            add.push({ t: +(T0 - 0.08).toFixed(3), pose: "shove", blend: 0.1 }, { t: +(T0 - 0.06).toFixed(3), grip: { actor: B.key, at: "neck", hand: "both" } },
              { t: +T0.toFixed(3), go: { to: [Math.round(wallX - side * reach), Math.round(posBefore(A, T0)[1])], dur: +(T - T0).toFixed(3), gait: "walk", face: side } },
              { t: +(T + 0.16).toFixed(3), grip: null });
            (B.do ||= []).push({ t: +(T0 - 0.04).toFixed(3), pose: "grapple", blend: 0.08 }, { t: +T0.toFixed(3), go: { to: [Math.round(wallX), Math.round(by)], dur: +(T - T0).toFixed(3), gait: "walk", face: -side } });
            // the kill / knockout: it slides down the surface and stays slumped against it (pass-2F rest `against`)
            (B.do ||= []).push({ t: +T.toFixed(3), hit: { weight: kill ? "kill" : "heavy", pt: "head", down: kill ? (D.style || "back") : ko ? "back" : false, dir: side, rest: { against: Math.round(to[0]) }, by: A.key, stop: true, fx: false, push: 0, lean: 0, ...(D.hit || {}) } });
            if (ko) B.do.push({ t: +(T + 0.45).toFixed(3), expr: "eyes_closed" });
            const headY = by + Jh.head.c[1] * hb;
            imp.push({ type: "bullet_hit", x: Math.round(to[0]), y: Math.round(Array.isArray(D.into) && D.into[1] != null ? D.into[1] : headY), at: +T.toFixed(3), kind: D.kind || "ground", size: 1.2 });
            continue;
          }
          const K = q.strike; if (!K || typeof K !== "object" || K._h35) continue;
          const B = K.target && S.actors[K.target]; if (!living(B)) continue;
          const d = K.defend;
          if (d && d !== "hit") {
            const ret = retPose(B, T);
            if (d === "block") {
              const bp = BLOCK(blowY(K.pose));
              B.do.push({ t: +(T - 0.16).toFixed(3), pose: bp, blend: 0.08 }, { t: +(T + 0.38).toFixed(3), pose: ret, blend: 0.22, _h35r: true });
              q.strike = { ...K, weight: "light", down: false, finisher: false, vary: false, _h35: true, hit: { ...(K.hit || {}), push: 5, lean: 3, ht: 0, pose: bp } }; // the forearm takes it
            } else {
              const tp = d === "parry" ? "parry" : d === "duck" ? "crouch" : "duck_slip";
              B.do.push({ t: +(T - (d === "parry" ? 0.14 : 0.12)).toFixed(3), pose: tp, blend: 0.08 }, { t: +(T + 0.34).toFixed(3), pose: ret, blend: 0.22, _h35r: true });
              q.strike = { ...K, miss: { short: 0, ...(K.miss && typeof K.miss === "object" ? K.miss : {}) }, finisher: false, vary: false, _h35: true };
              if (d === "parry") add.push({ t: +(T + 0.02).toFixed(3), jolt: { lean: 12, ht: 2, dur: 0.36, in: 0.06 } }); // knocked off line
            }
            B.do.sort((a, b) => a.t - b.t);
            continue;
          }
          if (K.ko) {
            q.strike = { ...K, weight: "heavy", down: K.down || "back", finisher: false, vary: false, _h35: true, hit: { push: 16, lie: true, ...(K.hit || {}) } };
            B.do.push({ t: +(T + 0.55).toFixed(3), expr: "eyes_closed" }); B.do.sort((a, b) => a.t - b.t);
          }
        }
        if (add.length) { A.do.push(...add); A.do.sort((a, b) => a.t - b.t); }
      }
      for (const B of S.list) if (B.do) B.do.sort((a, b) => a.t - b.t);
      exchange35(S);
      let n = 0;
      for (const bo of imp) { const g = el("g", {}, S.front); bo._stage = S; S.objs.push({ o: bo, g, E: OBJ.bullet_hit.make(g, bo, `${S.shot.id}h35_${n++}`), sortable: false }); }
    }
    HOOKS.onMount("m35_hand", { pre: (S) => { if (S.m35) pre(S); } });
    return { pre };
  })();
  // ---- motion 35 END (stage)
