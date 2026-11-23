  // ---- motion 33 (2026-11-22): FIGHT ACCURACY (owner: "every blow must reach" — the E038 / E018 backlog items). Guide:
  // pipeline/h2/guide/fight-matrix.md "Motion 33". Gate: cast motion ≥ 33 or the shot's `stage.motion: 33` (S.m33, mountShot).
  //  1. M33S.place(S) — runs right after resolveAutoBlows. A blow written BY NAME from a weapon family (bar, bat, staff / pitchfork,
  //     sledge, point, ext, spike, axe …) at a standing dead one, with that weapon in the striking hand, is placed like `pose: "auto"`:
  //     its striking point (the matrix's strikePoint, the weapon's real length) ≈ 9 units INTO the head / chest — the auto step-in (in
  //     to 18 units from its feet, back at most 24) instead of the old "furthest hand / tool end reaches its feet" rule, which never
  //     stepped back and ignored height (a named staff_chop / staff_thrust missed by 20–34 units; body blows from a porch deck at one
  //     in the yard below missed by 12–38). The knees fit its height (± 6 / 10, `<blow>~d8`); when they cannot — a head well above /
  //     below the written blow (a deck, a stair, a crouch, a thrust written at a standing head) — the family's blow of the SAME KIND
  //     that fits is drawn (nearest in height; none of that kind: any that fits; none at all: the written one, placed by its point),
  //     and if that blow would need more than 24 units of step back, one that lands from where he stands. `_named33` keeps the
  //     written name. Left as before: `step: false` (a held spot, slopeStrikes' flights), duels (the living), clashes, combos, set-up
  //     blows (_fin), floor blows (the ground step-in), kicks, knees, shoves, fends, burns, cleaves and the knife / sword / long-gun kits.
  //  2. M33S.variant(name) — UNGATED (before, a throw = the shot failed to mount): a written fitted / restyled variant
  //     "<blow>~d8" | "~u6" | "~s2" (as reach-check and the engine print them) is registered on first use, the same way the engine
  //     makes them (fitBlow: feet kept, the body lowered / raised; restyleBlow: another stance). Chains ("~d7~s2") too.
  const M33S = (() => {
    const SKIP_FAM = new Set(["knife", "knife_l", "sword", "boot", "body", "longgun"]);
    const KIND_NEXT = { thrust: ["down", "side", "up", "back"], up: ["side", "thrust", "down", "back"], down: ["side", "thrust", "up", "back"], side: ["down", "back", "thrust", "up"], back: ["side", "down", "thrust", "up"] };
    const NOT_WEAPON_BLOW = /kick|knee|stomp|stamp|headbutt|elbow|shove|push|fend|burn|grab|choke/;
    function variant(name) {
      if (typeof name !== "string" || name.indexOf("~") < 0) return false;
      const parts = name.split("~");
      let cur = parts[0];
      if (!POSE[cur]) return false;
      for (const tok of parts.slice(1)) {
        const m = /^([dus])(\d+)$/.exec(tok); if (!m) return false;
        const nm = `${cur}~${tok}`;
        if (!POSE[nm]) {
          if (m[1] === "s") { const k = +m[2]; if (!V_STANCE[k]) return false; restyleBlow(cur, k); if (!POSE[nm]) return false; }
          else {
            const src = cur, dy = (m[1] === "d" ? 1 : -1) * +m[2], P0 = POSE[src](), J0 = joints(P0);
            POSE[nm] = () => ({ ...POSE[src](), legs: J0.foot.map((ft, i) => ({ ik: [ft[0], ft[1]], ...((P0.legs || [])[i] && P0.legs[i].bend ? { bend: P0.legs[i].bend } : {}) })), bob: (P0.bob || 0) + dy });
          }
        }
        cur = nm;
      }
      return !!POSE[name];
    }
    // the item in hand h at T (the shot's prop / prop2 and every later swap step before T)
    const held = (A, h, T) => { let p = h === 0 ? A.prop2 : A.prop; for (const r of A.do || []) { if (r.t > T) break; if (h === 0 && r.prop2 !== undefined) p = r.prop2; if (h !== 0 && r.prop !== undefined) p = r.prop; } return (typeof p === "string" ? p : p && p.type) || null; };
    // the struck point's height in the ATTACKER's units (its own ground = 0) and how far its x is (as resolveAutoBlows' headOf)
    // noEmerge (99i FIX18): a body still climbing up (`emerge`) is not counted as lying
    function aimAt(S, A, B, T, pt, noEmerge) {
      const [ax, ay] = posBefore(A, T), [bx, by] = posBefore(B, T);
      const hs = M13() ? hsT13(S, A, T) : (A.s || scaleAt(S.plate, ay)) * (A.spec.height || 1), hb = M13() ? hsT13(S, B, T) : (B.s || scaleAt(S.plate, by)) * (B.spec.height || 1);
      let Pb; try { Pb = poseOf(poseBefore(B, T)); } catch (e) { Pb = POSE.z_stand(); }
      const kn = knockAt(S, B, T), Jb = kn && kn.J ? kn.J : joints(Pb);
      const lying = !!(Pb.rot || Pb.squashY) || Jb.head.c[1] > -30 || (!noEmerge && (B.do || []).some((r) => r.emerge && r.t <= T + 0.5));
      const q = pt && pt !== "head" ? bodyPt(Jb, pt) : Jb.head.c;
      const y = ((by + q[1] * hb) - ay) / hs;
      const xh = bx + faceBefore(B, T) * q[0] * hb + (kn ? kn.dx || 0 : 0) + slidesBefore(B, T, hb), xa = ax + slidesBefore(A, T, hs);
      return { y, lying, dist: Math.abs(xh - xa) / hs };
    }
    function place(S) {
      const M = H.MATRIX; if (!M || !M.strikePoint || !M.candidates) return;
      for (const A of S.list) {
        const steps = (A.do || []).filter((q) => q.strike).sort((a, b) => a.t - b.t);
        for (const q of steps) {
          const K = q.strike, T = q.t, B = K.target && S.actors[K.target];
          if (!B || !B.spec || B.spec.kind !== "zombie" || typeof K.pose !== "string" || K.pose === "auto") continue;
          if (K._auto || K._place33 || K.step === false || K.combo || K.clash || K._fin || K.ground || K._miss || K.burn || K.cleave || K.lcut || K.clinch) continue;
          const base = K.pose.split("~")[0];
          if (NOT_WEAPON_BLOW.test(base) || KICK14[base]) continue;
          const hand = K.hand === 0 ? 0 : 1, ty = held(A, hand, T), W0 = ty && M.WEAPON[ty];
          if (!W0) continue; // a weapon blow with that weapon in the striking hand
          let fam = M.FAMILY_OF[base];
          if (!fam && base === "cross" && hand === 1 && W0.fam === "point") fam = "point"; // E018's written `cross` with the lab rod
          if (!fam || SKIP_FAM.has(fam)) continue;
          if (fam === "bar" && W0.fam === "bat") fam = "bat";
          let P0; try { P0 = poseOf(K.pose); } catch (e) { continue; }
          const aim = aimAt(S, A, B, T, K.pt);
          if (aim.lying) continue; // a body on the floor: the ground step-in places it by its head
          const len = W0.len || M.FLEN[fam], hy = aim.y;
          const spOf = (pz) => { try { const s = M.strikePoint(pz, M.famKind(fam), len); return s && Number.isFinite(s[0]) && Number.isFinite(s[1]) ? s : null; } catch (e) { return null; } };
          const sp0 = spOf(K.pose); if (!sp0) continue;
          const fitsH = (c) => { const dy = hy - c.sp[1]; return Math.abs(dy - clamp(dy, -6, 10)) <= 4; };
          const back = (sp) => sp[0] - 9 - aim.dist; // units of step BACK this blow needs (≤ 0: it steps in)
          let f = fitBlow(K.pose, sp0, hy, fam), sw = null;
          const off = Math.abs(hy - f.sp[1]) > 4, far = M13() && back(f.sp) > BACK13_STEP;
          if (off || far) {
            const kind = M.blowKind(base);
            let L = M.candidates(fam, hy, 30, len).filter(fitsH).filter((c) => POSE[c.pose] && !(M10() && (E32_FWD.has(ty) || ty === "hedge_slasher") && c.kind === "thrust"));
            // the nearest kind first (a thrust becomes a chop before a butt stroke: the back end is the last resort); within a kind the
            // blows that land without more than 24 units of step back first. Only too far (the height fits): another blow of the SAME kind.
            const order = [kind, ...(KIND_NEXT[kind] || KIND_NEXT.side)];
            let pool = [];
            for (const k of order) {
              const P = L.filter((c) => c.kind === k); if (!P.length) continue;
              if (!off && k !== kind) break;
              const nb = M13() ? P.filter((c) => back(c.sp) <= BACK13_STEP) : P; pool = nb.length ? nb : off ? P : []; break;
            }
            let c = pool.slice().sort((a, b) => Math.abs(hy - a.sp[1]) - Math.abs(hy - b.sp[1]) || a.pose.localeCompare(b.pose))[0];
            if (!c && off) { // no standing blow of the family reaches that height (a chest below a deck): the matrix's own answer for it
              const b = M.pickBlow(ty, hy, { lying: false, hand });
              if (b && b.sp && POSE[b.pose]) c = { pose: b.pose, sp: b.sp, wind: b.wind, kind: M.blowKind(b.pose) };
            }
            if (c && (off || c.kind === kind && c.pose !== base)) { f = fitBlow(c.pose, c.sp, hy, fam); sw = c; }
          }
          const P1 = sw ? poseOf(f.pose) : P0;
          q.strike = { ...K, pose: f.pose, _sp: f.sp, _place33: true, _aim33: [+hy.toFixed(1), +aim.dist.toFixed(1)],
            ...(sw ? { _named33: K.pose, _kind: sw.kind, ...(K.wind !== undefined && K.wind !== false ? { wind: sw.wind } : {}) } : {}),
            ...(K.tool === undefined && P1.reachTip == null ? { tool: len } : {}) };
        }
      }
    }
    return { place, variant, aimAt };
  })();
  // ---- motion 33 END (stage)
