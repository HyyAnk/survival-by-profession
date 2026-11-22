  // ---- motion 34 (2026-11-22): LIVING GUNMEN — the guards / raiders who shoot back (owner: "kẻ thù là người sống có súng"). Guide:
  // pipeline/h2/guide/gunmen.md. Gate: cast motion ≥ 34 or the shot's `stage.motion: 34` (S.m34, mountShot). GUN34.pre(S) runs as a mount
  // pre hook (before the motion-21 loadout pass, applyLevels and aimGunfire), on the `gunfire` objects that carry one of these fields:
  //  - `miss: true | n | "high" | "feet" | "cover" | [mode | null per round]` — a round fired AT someone that misses on purpose (the hero
  //    is never shot dead by a guard; an ally only when the plan says so). Each missing round is aimed at a point instead of the body:
  //    "high" = just past the head, over the shoulder (the tracer flies on past him, no impact), "feet" = into the floor at his feet (a
  //    ground kick), "cover" = into the cover he crouches behind — the top edge of the plate occluder (fg) between them, or `cover: [x, y]`
  //    (sparks; `coverKind` = bullet_hit kind, "metal"). `true` = every round, the modes in turn (high, feet, high, cover — cover only when
  //    one is found, else feet); n = the first n rounds miss, the rest hit as written. Impacts arrive with the round (5200 px/s).
  //  - `wound: true | "arm" | "leg" | "side"` — a round that HITS a living person without killing him: a light bullet hit, then he clutches
  //    the wound (clutch_arm / clutch_knee / clutch_side), scared; a hit arm drops what that hand holds (step `drop`).
  //  - `disarm: true` — the round strikes the gun in his hand: sparks on it, the gun falls (`drop`), he clutches the hand.
  // Rounds that hit as written (no field / null in the list) are left to aimGunfire (head + kill → down, eyes shut, as the dead).
  const GUN34 = (() => {
    const CYCLE = ["high", "feet", "high", "cover"];
    const CLUTCH = { arm: "clutch_arm", leg: "clutch_knee", side: "clutch_side" };
    const PT = { arm: "shoulder", leg: "knee", side: "chest" };
    // the top edge of a plate occluder (fg polygon) at x, between the feet and the head of a figure standing at y (null: none)
    function coverTop(S, x, y, hb) {
      const st = S.shot.stage || {}, off = new Set(st.fgOff || []);
      const polys = ((plateMeta(S.plate).fg || []).filter((f) => !off.has(f.id))).concat(st.fg || []).map((f) => f.poly).filter((p) => Array.isArray(p) && p.length > 2);
      let best = null;
      for (const P of polys) for (let i = 0; i < P.length; i++) {
        const a = P[i], b = P[(i + 1) % P.length];
        if ((x - a[0]) * (x - b[0]) > 0 || a[0] === b[0]) continue;
        const yy = a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
        if (yy < y - 2 && yy > y - 110 * hb && (best == null || yy < best)) best = yy;
      }
      return best;
    }
    function heldIn(A, h, T) { let p = h === 0 ? A.prop2 : A.prop; for (const r of A.do || []) { if (r.t > T) break; if (h === 0 && r.prop2 !== undefined) p = r.prop2; if (h !== 0 && r.prop !== undefined) p = r.prop; } return p || null; }
    function pre(S) {
      const imp = [];
      for (const ob of S.objs) {
        const o = ob.o;
        if (o.type !== "gunfire" || !o.actor || o._m34 || (o.miss == null && !o.wound && !o.disarm)) continue;
        o._m34 = true;
        const A = S.actors[o.actor]; if (!A) continue;
        const ts = shotTimes(o), tg = gunTargets(o), out = tg.slice();
        const modeOf = (i) => {
          const m = o.miss;
          if (Array.isArray(m)) return m[i] || null;
          if (m === true) return CYCLE[i % CYCLE.length];
          if (typeof m === "number") return i < m ? CYCLE[i % CYCLE.length] : null;
          if (typeof m === "string") return m;
          return null;
        };
        const wound = o.wound === true ? "arm" : o.wound || null;
        if (wound && o.kill === undefined) o.kill = false;
        if (wound && o.pt === undefined) o.pt = PT[wound] || "chest";
        let reacted = false;
        ts.forEach((T, i) => {
          const g = tg[i]; const B = typeof g === "string" ? S.actors[g] : null; if (!B) return;
          const [ax, ay] = posBefore(A, T), [bx, by] = posBefore(B, T), hb = (B.s || scaleAt(S.plate, by)) * (B.spec.height || 1), fb = faceBefore(B, T);
          const side = Math.sign(bx - ax) || A.face || 1, fly = Math.max(0.02, (Math.hypot(bx - ax, by - ay) - 60) / 5200);
          let J; try { J = joints(poseOf(poseBefore(B, T))); } catch (e) { J = joints(POSE.stand()); }
          const W = (q) => [bx + fb * q[0] * hb, by + q[1] * hb];
          let mode = modeOf(i);
          if (o.disarm && !mode) { // the round strikes the gun in his hand
            const hand = heldIn(B, 1, T) ? 1 : 0, p = W(J.hand[hand]);
            out[i] = [Math.round(p[0]), Math.round(p[1])];
            imp.push({ type: "bullet_hit", x: out[i][0], y: out[i][1], at: +(T + fly).toFixed(3), kind: "metal", size: 0.8 });
            if (!reacted) { reacted = true; (B.do ||= []).push({ t: +(T + fly + 0.02).toFixed(3), drop: { hand } }, { t: +(T + fly + 0.06).toFixed(3), pose: "clutch_arm", blend: 0.12, expr: "scared" }); }
            return;
          }
          if (!mode) { // a hit as written; a wound: he clutches it (once), a hit arm lets go of what it holds
            if (wound && !reacted) {
              reacted = true;
              const add = [{ t: +(T + fly + 0.12).toFixed(3), pose: CLUTCH[wound] || "clutch_side", blend: 0.14, expr: "scared" }];
              if (wound === "arm" && heldIn(B, 1, T)) add.unshift({ t: +(T + fly + 0.04).toFixed(3), drop: { hand: 1 } });
              (B.do ||= []).push(...add);
            }
            return;
          }
          let p = null, kind = null;
          if (mode === "cover") {
            // each round a little further along the edge
            const xc = Array.isArray(o.cover) ? o.cover[0] + side * 5 * (i % 3) * hb : bx - side * (16 + 7 * (i % 3)) * hb, top = Array.isArray(o.cover) ? o.cover[1] : coverTop(S, xc, by, hb);
            if (top != null) { p = [xc, top + 3]; kind = o.coverKind || "metal"; } else mode = "feet";
          }
          if (mode === "high") { const q = J.head.c, h = W(q); p = [h[0] + side * 34 * hb, h[1] - (12 + 6 * (i % 2)) * hb]; }
          if (mode === "feet") { p = [bx + side * ((i % 2 ? 14 : -8) * hb), by + 2]; kind = o.missKind || "ground"; }
          if (!p) return;
          out[i] = [Math.round(p[0]), Math.round(p[1])];
          if (kind) imp.push({ type: "bullet_hit", x: out[i][0], y: out[i][1], at: +(T + fly).toFixed(3), kind, size: 0.9 });
        });
        o.targets = out; delete o.target; delete o._tg; o._missAt = out.map((v, i) => (Array.isArray(v) && typeof tg[i] === "string" ? i : -1)).filter((i) => i >= 0); // reach-check skips these rounds
        for (const B of S.list) if (B.do) B.do.sort((a, b) => a.t - b.t);
      }
      let n = 0;
      for (const bo of imp) { const g = el("g", {}, S.front); bo._stage = S; S.objs.push({ o: bo, g, E: OBJ.bullet_hit.make(g, bo, `${S.shot.id}g34_${n++}`), sortable: false }); }
    }
    // a mount PRE hook: before the motion-21 pass (post) expands the `drop` steps it adds, before applyLevels / aimGunfire read the rounds
    HOOKS.onMount("m34_gunmen", { pre: (S) => { if (S.m34) pre(S); } });
    return { pre };
  })();
  // ---- motion 34 END (stage)
