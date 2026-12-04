  // ================================================================ RESTRAINTS PASS (2026-11-24) — stage side (rig: 99u_restraints.js). Guide: pipeline/h2/guide/restraints.md
  // No motion level: new keys / steps only — a shot without them draws exactly as before. Cartoon, never gory, no torture framing.
  //  · ONE bound state per actor (the same source order as the injury pass): the shot actor's `bound` (wins; false = none), else
  //    `stage.bound.<key>`, else the cast entry / variant's `bound` — { hands: front | back | none (living: front, the dead: none),
  //    by: rope | cuffs | zip | chain, ankles?: true | "rope" | "chain", to?: { anchor: chair | post | pipe | bed | wall | vehicle |
  //    "<object id>" | "actor:<key>", point?: [x, y] (the ring / post, plate px), base?: [x, y] (its foot on the floor), len? (m),
  //    at?: wrist | ankle | neck | waist, pole?: true (an actor anchor holding a catch_pole: rigid) }, gag?, blindfold?, hood? }.
  //    A step `{ t, bound: {...} | null }` switches it on the actor itself.
  //  · While bound, every pose / walk / sit / kneel / blow draws the wrists together (front: at the waist, or wherever the pose brings
  //    both hands — a raised two-hand blow; back: behind the lower back), no prop in either hand, ankles = the short `rs_shackle` gait +
  //    the feet kept close, a chain = moves clipped at its length (the body jerks at the end: jolt + strain cycle, the chain drawn
  //    taut / sagging, clanks), chair = held in the seat (no walking) with rope turns, gag / blindfold / hood on the head.
  //  · Steps (on the one who acts; `target` = the one bound / freed): cuff { target, how?: stand | wall | car | floor, hands?: back |
  //    front, by?: cuffs | zip, dur? } · zip_tie { target, hands?, dur? } · tie_hands { target, how: stand | seat | chair | post, hands?,
  //    to?, point?, dur? } (the plain E039 `tie_hands { target, dur }` = kneeling at a man lying face down: left to that kit) ·
  //    chain_to { target?, point, base?, len?, at?, anchor?, obj?, actor?, dur? } · lead_prisoner { target, to: [x, y], dur?, gait?,
  //    hold?: arm | collar } · free { target?, by: key | knife | bolt_cutter | pick | break | hand (H2-E043 C: fingers work the knot, no tool), what?: hands | ankles | chain | gag |
  //    blindfold | hood | all, dur? } · on the bound one: struggle { dur?, hard? } (replaces the old pair-sway `struggle` for a BOUND
  //    actor only), slip_out { dur? }, step_through { dur? } (cuffed hands from behind to the front).
  //  · A chained / leashed dead one: `bound: { to: { point, len } }` — its lunges stop at the chain's end (jolt, z_strain, taut chain,
  //    clank); an actor anchor (`to: "actor:<key>"`) = a leash (drawn) or, with `pole: true`, a catch pole held at its loop.
  //  · Blows by a bound fighter: front-tied → rs_hammer (joined fists, the head) / front_kick; back-tied → rs_headbutt / front_kick /
  //    shoulder_ram; a body on the floor → stomp_head (a `kill` is always the head blow) — written blows are mapped, `vary: false`.
  // Hooks: mount pre `restraints` (registered last → runs first: the later passes see the rewritten steps), onJoints `restraints`,
  // actorState wrapped (props out of tied hands, moving anchors), OBJ `__rst_chain`. H2Stage.RST.{events, summary, state} →
  // pipeline/h2/foley.mjs and pipeline/h2/bound-check.mjs; S._rswarn → validate.
  let RST = null;
  {
    GAIT.rs_shackle = { stride: 60, cyc: "rs_shackle" }; SPEED.rs_shackle = 40; // the gait of chained ankles (rig CYCLE.rs_shackle)
    const hidR = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const pxM = (S, x, y) => (100 / 1.8) * scaleAt(S.plate, y, x);
    const isZ = (A) => !!(A && A.spec && A.spec.kind === "zombie");
    const HS = new Set(["front", "back", "none"]), BYS = new Set(["rope", "cuffs", "zip", "chain"]);
    const ANCH = { chair: 0, post: 0.25, pipe: 0.35, bed: 0.6, wall: 1.2, vehicle: 1.2, point: 1.5, obj: 1.2, actor: 1.4 };
    const ATH = { wrist: 0.95, neck: 1.45, waist: 1.0, ankle: 0.08 };
    const q1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const sm = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
    const LYING = /^(lie|sleep|z_prone|z_crawl|cradled|knocked|dead|z_dead|lie_)/;
    function normTo(t, A) {
      if (!t) return null;
      if (typeof t === "string") t = { anchor: t };
      let anchor = t.anchor || (t.actor ? "actor" : t.obj ? "obj" : "point"), actor = t.actor || null, obj = t.obj || null;
      if (typeof anchor === "string" && /^actor:/.test(anchor)) { actor = anchor.slice(6); anchor = "actor"; }
      else if (!(anchor in ANCH)) { obj = anchor; anchor = "obj"; }
      if (anchor === "vehicle" && t.obj) obj = t.obj;
      return { anchor, actor, obj, point: Array.isArray(t.point) ? t.point.slice(0, 2) : null, base: Array.isArray(t.base) ? t.base.slice(0, 2) : null,
        len: Number.isFinite(t.len) ? t.len : t.pole ? 1.7 : ANCH[anchor] ?? 1.5, at: ATH[t.at] != null ? t.at : null, hand: t.hand ?? 1, pole: !!t.pole,
        by: t.by || null, color: t.color || null, dx: t.dx || 0, dy: t.dy || 0 };
    }
    function normB(b, A) {
      if (b == null || b === false) return null;
      if (b === true) b = {};
      if (typeof b === "string") b = HS.has(b) ? { hands: b } : { by: b };
      const by = BYS.has(b.by) ? b.by : "rope";
      const hands = b.hands === false ? "none" : HS.has(b.hands) ? b.hands : isZ(A) ? "none" : "front";
      const ankles = b.ankles ? (b.ankles === "rope" || b.ankles === "chain" ? b.ankles : by === "rope" || by === "zip" ? "rope" : "chain") : null;
      const B = { hands, by, ankles, to: normTo(b.to, A), gag: !!b.gag, blindfold: !!b.blindfold, hood: !!b.hood };
      if (B.to && !B.to.by) B.to.by = (b.by === "rope" || b.by === "zip") && b.to && !(typeof b.to === "object" && b.to.by) ? "rope" : "chain";
      if (B.to && !B.to.at) B.to.at = isZ(A) ? "neck" : B.to.anchor === "chair" ? "waist" : hands !== "none" ? "wrist" : ankles ? "ankle" : "waist";
      return empty(B) ? null : B;
    }
    const empty = (B) => !B || (B.hands === "none" && !B.ankles && !B.to && !B.gag && !B.blindfold && !B.hood);
    const blank = () => ({ hands: "none", by: "rope", ankles: null, to: null, gag: false, blindfold: false, hood: false });
    const stateAt = (R, t) => { let B = null; for (const s of R.segs) { if (s.t > t + 1e-9) break; B = s.B; } return B; };
    function setB(R, t, patch) {
      const B0 = stateAt(R, t), B = patch === null ? null : { ...(B0 || blank()), ...patch };
      R.segs.push({ t, B: empty(B) ? null : B }); R.segs.sort((a, b) => a.t - b.t);
      return B;
    }
    const kf = (R, i, t, v, b, by) => { R.hk[i].push({ t, v, b: b ?? 0.3, by: by || null }); R.hk[i].sort((a, c) => a.t - c.t); };
    function handAt(R, i, t) {
      const L = R.hk[i]; let k = -1;
      for (let j = 0; j < L.length; j++) { if (L[j].t > t + 1e-9) break; k = j; }
      if (k < 0) return { v0: "none", v1: "none", u: 1, by: null };
      const K = L[k], v0 = k > 0 ? L[k - 1].v : K.v, u = K.b > 0 ? sm((t - K.t) / K.b) : 1;
      return { v0, v1: K.v, u, by: K.by || (k > 0 ? L[k - 1].by : null) };
    }
    const tiedNow = (R, i, t) => { const h = handAt(R, i, t); return h.v1 !== "none" && (h.u >= 0.55 || h.v0 !== "none"); };
    const handsTiedAt = (R, t) => tiedNow(R, 0, t) || tiedNow(R, 1, t);
    const rsOf = (S, A) => A._rs || null;
    const posAt = (A, t) => posBefore(A, t);
    const hsAt = (S, A, x, y) => scaleAt(S.plate, y, x) * ((A.spec && A.spec.height) || 1);
    const faceAt = (S, A, t) => { try { return actorState(A, t, S.plate).face || 1; } catch (e) { return A.face || 1; } };
    const ev = (R, t, kind, x, extra) => (R.S._rsEv || hidR(R.S, "_rsEv", [])).push({ t, kind, key: R.A.key, x, ...(extra || {}) });

    function make(S, A) {
      const st = S.shot.stage || {};
      const src = A.bound !== undefined ? A.bound : st.bound && st.bound[A.key] !== undefined ? st.bound[A.key] : A.spec.bound;
      const B0 = normB(src, A);
      const R = { A, S, segs: [{ t: -1e9, B: B0 }], hk: [[], []], strug: [], chains: [], snaps: [], taut: [], gaitFix: [], warn: [] };
      if (B0 && B0.hands !== "none") for (const i of [0, 1]) R.hk[i].push({ t: -1e9, v: B0.hands, b: 0, by: B0.by });
      return R;
    }
    // ---- the steps
    const TIE_NEW = (W) => W && typeof W === "object" && (W.how || W.to || W.hands || W.by || W.point);
    const OWN = ["bound", "cuff", "zip_tie", "chain_to", "lead_prisoner", "free", "slip_out", "step_through"];
    function prevPropAt(A, t) { let p = A.prop ?? null; for (const q of A.do || []) { if ((q.t ?? 0) > t) break; if (q.prop !== undefined) p = q.prop; } return p; }
    function lastEnd(A, T, skip) { return (A.do || []).filter((r) => r !== skip && typeof r.t === "number" && r.t < T - 0.3).reduce((m, r) => Math.max(m, r.t + ((r.go && r.go.dur) || 0)), 0); }
    // walk the actor to `spot` so it arrives by T (when it is not there already); returns the steps
    function approach(S, A, T, spot, face, skip) {
      const [ax, ay] = posAt(A, T - 0.05), hs = hsAt(S, A, spot[0], spot[1]), d = Math.hypot(spot[0] - ax, spot[1] - ay);
      if (d <= 5 * hs) return face ? [{ t: Math.max(0, T - 0.3), face }] : [];
      const walk = Math.max(0.35, d / 95), t0 = Math.max(lastEnd(A, T, skip), T - walk);
      return [{ t: t0, go: { to: spot, dur: Math.max(0.3, T - t0), gait: "walk", ...(face ? { face } : {}) } }];
    }
    function steps(S, Rs) {
      const all = [];
      for (const A of S.list) for (const q of A.do || []) if (q && typeof q.t === "number" && (OWN.some((k) => q[k] !== undefined) || (q.tie_hands && TIE_NEW(q.tie_hands)) || q.struggle)) all.push({ A, q });
      all.sort((a, b) => a.q.t - b.q.t);
      const addTo = new Map(), drop = new Set(); // added steps per actor; consumed step objects
      const push = (A, ...qs) => { if (!addTo.has(A)) addTo.set(A, []); addTo.get(A).push(...qs); };
      const R = (A) => { if (!Rs.has(A)) Rs.set(A, make(S, A)); return Rs.get(A); };
      for (const { A, q } of all) {
        const T = q.t, W = (k) => q[k];
        const tgt = (k) => { const w = W(k); const key = w && typeof w === "object" ? w.target : null; return key ? S.actors[key] || null : null; };
        // ---- bound: the state set on the actor itself
        if (q.bound !== undefined) {
          const Rb = R(A), B0 = stateAt(Rb, T), B = q.bound === null || q.bound === false ? null : normB(q.bound, A);
          setB(Rb, T, B === null ? null : B);
          const h0 = B0 ? B0.hands : "none", h1 = B ? B.hands : "none";
          if (h0 !== h1) { for (const i of [0, 1]) kf(Rb, i, T, h1, 0.3, B ? B.by : B0 && B0.by); if (h0 !== "none" && h1 !== "none") Rb.warn.push(`${A.key}: hands ${h0} → ${h1} at ${T} by a bound step — use step_through (back → front) or cuff again`); if (h0 !== "none" && h1 === "none") Rb.warn.push(`FREE ${A.key}: hands freed at ${T} by a bound step — write a free / slip_out step`); }
          drop.add(q);
        }
        // ---- cuff / zip_tie / tie_hands (new form)
        const tieK = q.cuff ? "cuff" : q.zip_tie ? "zip_tie" : q.tie_hands && TIE_NEW(q.tie_hands) ? "tie_hands" : null;
        if (tieK) {
          const w = typeof W(tieK) === "string" ? { target: W(tieK) } : W(tieK), B = tgt(tieK) || (w && S.actors[w.target]);
          drop.add(q);
          if (!B) { R(A).warn.push(`${A.key}: ${tieK} without a target at ${T}`); continue; }
          const Rb = R(B), how = w.how || (tieK === "tie_hands" ? "stand" : "stand"), side = w.hands === "front" ? "front" : w.hands === "back" ? "back" : how === "seat" ? "front" : "back";
          const by = tieK === "zip_tie" ? "zip" : tieK === "cuff" ? (w.by === "zip" ? "zip" : "cuffs") : "rope";
          const du = w.dur ?? (by === "zip" ? 1.1 : by === "cuffs" ? 1.6 : how === "chair" || how === "post" ? 3.0 : 2.4);
          const [bx, by0] = posAt(B, T), bf = faceAt(S, B, T), hs = hsAt(S, B, bx, by0), low = LYING.test(String(poseBefore(B, T + 0.01)));
          const floor = how === "floor" || low, seat = how === "seat" || how === "chair";
          // the one who ties: behind the other (front-tied: in front of him), the cuffs in hand until the first click
          if (!floor && !seat && w.approach !== false) { const sd = side === "back" ? -bf : bf, gap = how === "car" ? 34 : how === "wall" ? 27 : 20; push(A, ...approach(S, A, T, [bx + sd * gap * hs, by0 - 3], side === "back" ? bf : -bf, q)); }
          else if (seat && w.approach !== false) { const sd = side === "back" ? -bf : bf; push(A, ...approach(S, A, T, [bx + sd * 22 * hs, by0 + 0.5], -sd, q)); }
          const pp = prevPropAt(A, T), kneel = floor || (seat && side === "back" && false);
          push(A, { t: T, pose: kneel ? "rs_kneel_tie" : "rs_reach", blend: 0.3 });
          if (by === "cuffs") push(A, { t: Math.max(0, T - 0.35), prop: { type: "cuffs", hand: 1 } }, { t: T + 0.55, prop: pp ?? null });
          if (!floor && how === "wall") push(B, { t: Math.max(0, T - 0.6), pose: "rs_wall", blend: 0.45 });
          if (!floor && how === "car") push(B, { t: Math.max(0, T - 0.6), pose: "rs_car", blend: 0.45 });
          if (floor && !low) push(B, { t: T, pose: "lie_front_tied", blend: 0.6 });
          if (seat && !/^sit/.test(String(poseBefore(B, T + 0.01)))) R(A).warn.push(`${B.key}: tie_hands how "${how}" at ${T} but not sitting (pose ${poseBefore(B, T + 0.01)})`);
          const first = by === "zip" ? T + 0.35 : T + 0.3, second = by === "zip" ? T + 0.4 : T + 0.3 + 0.45 * du;
          kf(Rb, 0, first, side, 0.3, by); kf(Rb, 1, second, side, 0.3, by);
          // both hands at the wrists being tied (the second wrist once the first is taken)
          if (!kneel) {
            push(A, { t: T + 0.12, grip: { actor: B.key, at: "hand0", hand: "both", spread: 2, blend: 0.22 } });
            if (by !== "zip") push(A, { t: first + 0.32, grip: { actor: B.key, at: "hand1", hand: "both", spread: 2, blend: 0.2 } });
            if (by === "rope") for (let k = 1; first + 0.4 + k * 0.32 < T + du - 0.2; k++) push(A, { t: first + 0.4 + k * 0.32, grip: { actor: B.key, at: "hand1", hand: "both", spread: 2, dy: k % 2 ? 2 : -1.5, blend: 0.14 } });
            push(A, { t: T + du, grip: null });
          } else for (let k = 0; T + k * 0.36 < T + du; k++) push(A, { t: T + k * 0.36, pose: k % 2 ? "rs_kneel_tie2" : "rs_kneel_tie", blend: k ? 0.16 : 0.35 });
          const back = typeof poseBefore(A, T) === "string" && !/^(rs_reach|rs_kneel_tie|tie_kneel)/.test(poseBefore(A, T)) ? poseBefore(A, T) : "stand";
          push(A, { t: T + du + 0.05, pose: back, blend: 0.4 });
          const patch = { hands: side, by };
          if (how === "chair") patch.to = normTo({ anchor: "chair", point: w.point || [bx - bf * 9 * hs, by0 - 38 * hs], base: [bx, by0], at: "waist", len: 0 }, B);
          if (how === "post") patch.to = normTo({ by: "rope", anchor: w.anchor || "post", point: w.point || [bx - bf * 9 * hs, by0 - 50 * hs], base: w.base || [bx - bf * 9 * hs, by0], at: "wrist", len: w.len ?? 0.25 }, B);
          if (w.to) patch.to = normTo(w.to, B);
          if (w.gag) patch.gag = true; if (w.blindfold) patch.blindfold = true; if (w.hood) patch.hood = true;
          setB(Rb, second, patch);
          const Ra = R(A);
          if (by === "cuffs") { ev(Ra, first + 0.25, "cuff_click", bx); ev(Ra, second + 0.25, "cuff_click", bx); ev(Ra, second + 0.5, "cuff_ratchet", bx); }
          else if (by === "zip") { ev(Ra, T + 0.55, "zip", bx); ev(Ra, T + 0.85, "zip_pull", bx); }
          else { ev(Ra, T + 0.4, "rope_creak", bx); ev(Ra, T + du * 0.75, "rope_knot", bx); }
          continue;
        }
        // ---- chain_to: a chain (or rope) from the target (or this actor) to an anchor, locked with a padlock
        if (q.chain_to) {
          drop.add(q);
          const w = q.chain_to, B = (w.target && S.actors[w.target]) || A, Rb = R(B), du = w.dur ?? (B === A ? 0.8 : 1.4);
          const [bx, by0] = posAt(B, T), hs = hsAt(S, B, bx, by0), Bc = stateAt(Rb, T);
          const at = w.at || (isZ(B) ? "neck" : Bc && Bc.hands !== "none" ? "wrist" : "ankle");
          const to = normTo({ ...w, anchor: w.anchor || (w.actor ? "actor" : w.obj ? "obj" : "point"), point: w.point || (w.actor || w.obj ? null : [bx, by0 - 2]), at, by: w.by || "chain" }, B);
          if (B !== A) {
            push(A, { t: T, pose: at === "ankle" ? "rs_kneel_lock" : "rs_reach", blend: 0.3 }, { t: T + 0.1, grip: { actor: B.key, at: at === "ankle" ? "foot" : at === "neck" ? "neck" : at === "waist" ? "hip" : "hand1", hand: "both", spread: 2, blend: 0.25 } }, { t: T + du, grip: null }, { t: T + du + 0.05, pose: "stand", blend: 0.4 });
          }
          setB(Rb, T + du, { to });
          ev(R(A), T + 0.15, "chain_rattle", bx); ev(R(A), T + du - 0.1, "padlock", bx);
          void hs; continue;
        }
        // ---- lead_prisoner: the escort's hand on the collar / arm, both walk, the prisoner pushed a little ahead
        if (q.lead_prisoner) {
          drop.add(q);
          const w = q.lead_prisoner, P = S.actors[w.target]; if (!P || !w.to) { R(A).warn.push(`${A.key}: lead_prisoner needs target + to (${T})`); continue; }
          const [px, py] = posAt(P, T), [ex, ey] = posAt(A, T), f = Math.sign(w.to[0] - px) || faceAt(S, P, T), hs = hsAt(S, P, w.to[0], w.to[1]);
          const dist = Math.hypot(w.to[0] - px, w.to[1] - py), du = w.dur ?? Math.max(0.8, dist / (70 * scaleAt(S.plate, py, px)));
          const gait = w.gait || (stateAt(R(P), T) && stateAt(R(P), T).ankles ? "rs_shackle" : "walk");
          const gapL = 22, behind = [w.to[0] - f * gapL * hs, w.to[1] + 0.5], pb = String(poseBefore(P, T));
          if (!/^(stand|alert|walk|hands_tied|scared|worried)/.test(pb) && !LYING.test(pb)) push(P, { t: Math.max(0, T - 0.45), pose: "stand", blend: 0.4 }); // off the car / the wall first
          if (Math.hypot(ex - (px - f * gapL * hs), ey - py) > 6 * hs) push(A, { t: Math.max(0, T - 0.6), go: { to: [px - f * gapL * hs, py + 0.5], dur: 0.55, gait: "walk", face: f } });
          push(A, { t: T - 0.05, grip: { actor: P.key, at: w.hold === "collar" ? "neck" : "shoulders", hand: 1, blend: 0.25 } }, { t: T, go: { to: behind, dur: du, gait: gait === "rs_shackle" ? "walk" : gait, face: f } });
          if (w.release !== false) push(A, { t: T + du + 0.25, grip: null });
          push(P, { t: T, go: { to: w.to.slice(0, 2), dur: du, gait, face: f } }, { t: T + 0.02, jolt: { lean: 9, dur: 0.45, in: 0.08 } });
          for (let s = T + 1.6; s < T + du - 0.4; s += 1.7) push(P, { t: s, jolt: { lean: 6, dur: 0.35, in: 0.06 } });
          continue;
        }
        // ---- free / slip_out / step_through / struggle
        if (q.free) {
          drop.add(q);
          const w = typeof q.free === "string" ? { by: q.free } : q.free, B = (w.target && S.actors[w.target]) || A, Rb = R(B), Bc = stateAt(Rb, T);
          const by = ["key", "knife", "bolt_cutter", "pick", "break", "hand"].includes(w.by) ? w.by : "key";
          const what = w.what || (by === "bolt_cutter" && Bc && Bc.to ? "chain" : "hands");
          if (!Bc) { Rb.warn.push(`FREE ${B.key}: free at ${T} but not bound then`); continue; }
          if (by === "break" && Bc.by === "cuffs" && (what === "hands" || what === "all")) Rb.warn.push(`${B.key}: cuffs cannot be broken (free by: "break" at ${T}) — key / pick / bolt_cutter`);
          if (by === "knife" && (Bc.by === "cuffs" || Bc.by === "chain") && (what === "hands" || what === "all")) Rb.warn.push(`${B.key}: a knife does not cut ${Bc.by} (free at ${T})`);
          if (by === "hand" && Bc.by !== "rope") Rb.warn.push(`${B.key}: only a rope knot is untied by hand (free by: "hand" at ${T}, bound by ${Bc.by})`); // H2-E043 C
          const du = w.dur ?? { key: 1.2, knife: 1.4, bolt_cutter: 1.0, pick: 3.0, break: 1.6, hand: 2.0 }[by];
          const [bx] = posAt(B, T), rel = T + du;
          if (B !== A) {
            const pp = prevPropAt(A, T), tool = by === "key" || by === "pick" ? { type: "key", hand: 1 } : by === "bolt_cutter" ? { type: "bolt_cutters", hand: 1 } : by === "knife" ? (pp && /knife|blade|machete/.test(typeof pp === "string" ? pp : pp.type || "") ? null : { type: "combat_knife", hand: 1 }) : null;
            const gat = what === "ankles" ? "foot" : what === "chain" && Bc.to ? (Bc.to.at === "ankle" ? "foot" : Bc.to.at === "neck" ? "neck" : Bc.to.at === "waist" ? "hip" : "hand1") : what === "gag" || what === "blindfold" || what === "hood" ? "head" : "hand1";
            push(A, { t: T, pose: gat === "foot" ? "rs_kneel_lock" : "untie", blend: 0.3 }, { t: T + 0.1, grip: { actor: B.key, at: gat, hand: "both", spread: 2, blend: 0.22 } });
            if (tool) push(A, { t: Math.max(0, T - 0.3), prop: tool }, { t: rel + 0.3, prop: pp ?? null });
            if (by === "knife") for (let k = 1; T + 0.2 + k * 0.18 < rel - 0.05; k++) push(A, { t: T + 0.2 + k * 0.18, grip: { actor: B.key, at: gat, hand: "both", spread: 2, dx: k % 2 ? 2.2 : -1.2, blend: 0.1 } });
            if (by === "hand") for (let k = 1; T + 0.25 + k * 0.14 < rel - 0.1; k++) push(A, { t: T + 0.25 + k * 0.14, grip: { actor: B.key, at: gat, hand: "both", spread: k % 3 === 0 ? 3.4 : 1.4, dx: k % 2 ? 1.4 : -0.8, dy: k % 3 === 1 ? -1 : 0.6, blend: 0.08 } }); // H2-E043 C: fingers picking at the knot
            if (by === "bolt_cutter") push(A, { t: rel - 0.15, jolt: { lean: 6, dur: 0.3, in: 0.05 } });
            push(A, { t: rel + 0.05, grip: null }, { t: rel + 0.1, pose: "stand", blend: 0.45 });
          } else if (by === "pick") Rb.strug.push({ t0: T, t1: rel, hard: false, soft: true });
          else if (by === "break") Rb.strug.push({ t0: T, t1: rel, hard: true });
          const patch = {};
          if (what === "hands" || what === "all") patch.hands = "none";
          if (what === "ankles" || what === "all") patch.ankles = null;
          if (what === "chain" || what === "all") patch.to = null;
          for (const k of ["gag", "blindfold", "hood"]) if (what === k || what === "all") patch[k] = false;
          if (patch.hands === "none" && Bc.hands !== "none") for (const i of [0, 1]) kf(Rb, i, rel, "none", 0.3, Bc.by);
          setB(Rb, rel, patch);
          const Ra = R(A);
          if (by === "key") { ev(Ra, T + 0.2, "key_jingle", bx); ev(Ra, rel - 0.15, "cuff_open", bx); }
          else if (by === "pick") { for (let s = T + 0.3; s < rel - 0.4; s += 0.9) ev(Ra, s, "lock_pick", bx); ev(Ra, rel - 0.1, "cuff_open", bx); }
          else if (by === "knife") { ev(Ra, T + 0.3, "rope_creak", bx); ev(Ra, rel - 0.05, Bc.by === "zip" ? "zip_snap" : "rope_cut", bx); }
          else if (by === "hand") { ev(Ra, T + 0.3, "rope_creak", bx); ev(Ra, T + du * 0.6, "rope_knot", bx); ev(Ra, rel, "rope_creak", bx); } // H2-E043 C
          else if (by === "bolt_cutter") ev(Ra, rel - 0.1, "bolt_cut", bx);
          else ev(Ra, rel - 0.05, Bc.by === "zip" ? "zip_snap" : Bc.by === "rope" ? "rope_snap" : "chain_clank", bx);
          continue;
        }
        if (q.slip_out) {
          drop.add(q);
          const w = q.slip_out === true ? {} : q.slip_out, Rb = R(A), Bc = stateAt(Rb, T), du = w.dur ?? 2.2;
          if (!Bc || Bc.hands === "none") { Rb.warn.push(`FREE ${A.key}: slip_out at ${T} but the hands are not tied`); continue; }
          if (Bc.by === "cuffs" || Bc.by === "chain") Rb.warn.push(`${A.key}: slip_out of ${Bc.by} at ${T} — cuffs are not slipped (a pick / key)`);
          Rb.strug.push({ t0: T, t1: T + 0.8 * du, hard: true });
          for (const i of [0, 1]) kf(Rb, i, T + 0.8 * du + (i ? 0.12 : 0), "none", 0.25, Bc.by);
          setB(Rb, T + 0.8 * du, { hands: "none" });
          ev(Rb, T + 0.2, "rope_creak", posAt(A, T)[0]); ev(Rb, T + 0.8 * du, Bc.by === "zip" ? "zip_snap" : "rope_snap", posAt(A, T)[0]);
          continue;
        }
        if (q.step_through) {
          drop.add(q);
          const w = q.step_through === true ? {} : q.step_through, Rb = R(A), Bc = stateAt(Rb, T), du = w.dur ?? 1.6;
          if (!Bc || Bc.hands !== "back") { Rb.warn.push(`${A.key}: step_through at ${T} but the hands are not tied behind`); continue; }
          const back = poseBefore(A, T) || "stand";
          push(A, { t: T, pose: "rs_through_a", blend: 0.3 }, { t: T + 0.3 * du, pose: "rs_through_b", blend: 0.28 }, { t: T + 0.55 * du, pose: "rs_through_c", blend: 0.25 }, { t: T + 0.8 * du, pose: back === "rs_through_c" ? "stand" : back, blend: 0.35 });
          for (const i of [0, 1]) { kf(Rb, i, T + 0.12, "under", 0.3 * du, Bc.by); kf(Rb, i, T + 0.5 * du + (i ? 0.12 : 0), "front", 0.28 * du, Bc.by); }
          setB(Rb, T + 0.75 * du, { hands: "front" });
          ev(Rb, T + 0.35 * du, Bc.by === "rope" ? "rope_creak" : "chain_rattle", posAt(A, T)[0]);
          continue;
        }
        if (q.struggle && Rs.has(A) && stateAt(Rs.get(A), T)) { // a BOUND actor's struggle (the old pair sway stays for everyone else)
          drop.add(q);
          const w = q.struggle === true ? {} : q.struggle, Rb = R(A), Bc = stateAt(Rb, T), du = w.dur ?? 2;
          Rb.strug.push({ t0: T, t1: T + du, hard: !!w.hard });
          if (Bc.to && Bc.to.anchor === "chair") { const back = poseBefore(A, T) || "sit_chair"; push(A, { t: T, cycle: { name: "rs_rock", rate: w.hard ? 1.8 : 1.3 } }, { t: T + du, pose: back, blend: 0.3 }); }
          const x = posAt(A, T)[0], snd = Bc.by === "rope" && !(Bc.to && Bc.to.by === "chain") ? "rope_creak" : "chain_rattle";
          for (let s = T + 0.1; s < T + du - 0.2; s += 0.85) ev(Rb, s, snd, x);
          continue;
        }
      }
      // consumed steps → their other keys kept; added steps merged
      for (const A of S.list) {
        const add = addTo.get(A) || [];
        if (!add.length && !(A.do || []).some((q) => drop.has(q))) continue;
        const keep = [];
        for (const q of A.do || []) {
          if (!drop.has(q)) { keep.push(q); continue; }
          const rest = { ...q }; for (const k of [...OWN, "cuff", "zip_tie", "tie_hands", "struggle"]) delete rest[k];
          if (Object.keys(rest).length > 1) keep.push(rest);
        }
        A.do = keep.concat(add).sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
      }
    }
    // ---- the anchor's floor point and the chain's reach on the floor (px) for a fixed anchor
    function anchorFix(S, A, w, t0) {
      const to = w.to; if (to.actor) return null;
      let pt = to.point;
      if (to.obj) { const ob = S.objs.find((x) => x.o.id === to.obj); if (!ob) return null; const o = ob.o; if (o.type === "vehicle" || o.path || o.moves || o.drive) return null; pt = [(o.x ?? 0) + to.dx, (o.y ?? 0) + to.dy]; }
      if (!pt) { const [x, y] = posAt(A, t0); pt = [x, y - 2]; }
      const base = to.base || [pt[0], Math.max(pt[1], posAt(A, t0)[1])], k = pxM(S, base[0], base[1]);
      const ringH = (base[1] - pt[1]) / k, atH = ATH[to.at] ?? 0.95;
      const rg = Math.sqrt(Math.max(0.0025, to.len * to.len - (ringH - atH) * (ringH - atH)));
      return { pt, base, Rpx: to.len <= 0.01 ? 0 : rg * k, ringH };
    }
    // ---- chains: windows per actor, lunges clipped at the length (a jolt + the strain), chair = no walking
    function chains(S, R) {
      const A = R.A, segs = R.segs;
      for (let i = 0; i < segs.length; i++) {
        const B = segs[i].B; if (!B || !B.to) continue;
        const t0 = segs[i].t, nxt = segs.slice(i + 1).find((s) => !s.B || !s.B.to || s.B.to !== B.to), t1 = nxt ? nxt.t : 1e9;
        if (R.chains.length && R.chains[R.chains.length - 1].to === B.to) { R.chains[R.chains.length - 1].t1 = t1; continue; }
        R.chains.push({ t0, t1, to: B.to, by: B.to.by || "chain" });
      }
      for (const w of R.chains) {
        const fx = anchorFix(S, A, w, Math.max(0, w.t0)); w.fix = fx; if (!fx) continue;
        const C = fx.base, Rr = fx.Rpx, gos = (A.do || []).filter((q) => q.go && Array.isArray(q.go.to) && q.t >= w.t0 - 1e-6 && q.t < w.t1);
        for (const q of gos) {
          const g = q.go, F = posAt(A, q.t), T = [g.to[0], g.to[1] ?? F[1]];
          if (Rr === 0) { R.warn.push(`${A.key}: tied to a ${w.to.anchor} — a go at ${q.t} is dropped (no walking while tied there)`); A.do = A.do.filter((r) => r !== q); continue; }
          if (Math.hypot(T[0] - C[0], T[1] - C[1]) <= Rr + 0.5) continue;
          const D = [T[0] - F[0], T[1] - F[1]], a = D[0] * D[0] + D[1] * D[1], b = 2 * (D[0] * (F[0] - C[0]) + D[1] * (F[1] - C[1])), c = (F[0] - C[0]) ** 2 + (F[1] - C[1]) ** 2 - Rr * Rr;
          const u = c >= 0 || a < 1e-6 ? 0 : Math.max(0, Math.min(1, (-b + Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a)));
          const gait = g.gait || "walk", dist = Math.sqrt(a), dur0 = g.dur || Math.max(0.2, dist / (g.speed || SPEED[gait] || 95)), tHit = q.t + Math.max(0.1, dur0 * u);
          const f = Math.sign(D[0]) || g.face || 1, P = [F[0] + u * D[0], F[1] + u * D[1]];
          if (!isZ(A) && !g.snap) R.warn.push(`CHAIN ${A.key}: a go at ${q.t} runs past the ${w.to.anchor} chain (${w.to.len} m) — stopped at its end (write the go to the limit, or snap: true when the jerk is meant)`);
          const i = A.do.indexOf(q);
          if (u < 0.03) A.do.splice(i, 1, ...(Object.keys(q).length > 2 ? [(() => { const r = { ...q }; delete r.go; return r; })()] : []), { t: q.t, face: f });
          else A.do[i] = { ...q, go: { ...g, to: P, dur: Math.max(0.1, dur0 * u), ease: g.ease || "in" } };
          const next = A.do.filter((r) => r.t > tHit + 1e-6 && (r.go || r.pose || r.cycle || r.strike || r.down)).sort((x, y) => x.t - y.t)[0], tEnd = Math.min(next ? next.t : 1e9, w.t1);
          const base = poseBefore(A, q.t) || (isZ(A) ? "z_stand" : "stand");
          A.do.push({ t: tHit, jolt: { lean: -16, dur: 0.38, in: 0.03 } }, { t: tHit + 0.02, cycle: { name: isZ(A) ? "z_strain" : "rs_strain", rate: isZ(A) ? 1.4 : 1.1 } });
          if (next && next.go && !next.pose) A.do.push({ t: next.t - 0.001, pose: base, blend: 0.15 });
          A.do.sort((x, y) => (x.t ?? 0) - (y.t ?? 0));
          R.snaps.push({ t: tHit, x: P[0] }); R.taut.push([tHit, Math.min(tEnd, tHit + 6)]);
          ev(R, tHit, w.by === "rope" ? "rope_creak" : "chain_clank", P[0]);
          if (w.by !== "rope") for (let s = tHit + 0.7; s < Math.min(tEnd, tHit + 4); s += 0.95) ev(R, s, "chain_rattle", P[0], { soft: true });
        }
        if (w.by !== "rope") for (const q of (A.do || []).filter((r) => r.go && r.t >= w.t0 && r.t < w.t1 && !R.snaps.some((s) => Math.abs(s.t - r.t) < 0.05))) ev(R, q.t + 0.1, "chain_rattle", posAt(A, q.t)[0], { soft: true });
      }
    }
    // ---- blows by a bound fighter: only what tied hands allow (front: joined fists / kicks, back: head / kicks / shoulder)
    const OK_BLOW = /kick|knee|stomp|sweep|headbutt|shoulder_ram|stand_ram|^rs_hammer|^rs_headbutt/;
    function blows(S, R) {
      const A = R.A; let n = 0;
      A.do = (A.do || []).map((q) => {
        if (!q || (!q.strike && !q.combo)) return q;
        const T = q.t ?? 0, B = stateAt(R, T); if (!B || B.hands === "none" || !handsTiedAt(R, T)) return q;
        if (q.combo) { R.warn.push(`BLOW ${A.key}: a combo at ${T} while the hands are tied — write single strikes (kicks / the head)`); return q; }
        const K = q.strike, base = typeof K.pose === "string" ? K.pose.split("~")[0] : "";
        if (OK_BLOW.test(base) && !(B.hands === "back" && /^rs_hammer/.test(base))) return { ...q, strike: { ...K, vary: false, finisher: false } };
        const tg = K.target && S.actors[K.target], low = K.ground || (tg && LYING.test(String(poseBefore(tg, T))));
        const kill = K.weight === "kill", k = n++;
        let pose, wind, pt;
        if (low) { pose = "stomp_head"; wind = undefined; pt = "head"; }
        else if (B.hands === "front") [pose, wind, pt] = kill || k % 2 === 0 ? ["rs_hammer", "rs_hammer_wind", "head"] : ["front_kick", "front_kick_load", "chest"];
        else [pose, wind, pt] = kill || k % 3 === 0 ? ["rs_headbutt", "headbutt_load", "head"] : k % 3 === 1 ? ["front_kick", "front_kick_load", "chest"] : ["shoulder_ram", "shoulder_ram_wind", "chest"];
        if (base && base !== "auto") R.warn.push(`BLOW ${A.key}: "${base}" at ${T} with the hands tied ${B.hands} → ${pose}`);
        return { ...q, strike: { ...K, pose, ...(wind ? { wind } : {}), pt: K.pt && kill ? K.pt : pt, vary: false, finisher: false, _rs: base || "auto" } };
      });
    }
    // ---- ankles: the shuffle gait (a written run / sprint shuffles too: the gate flags it)
    function shackles(S, R) {
      const A = R.A;
      A.do = (A.do || []).map((q) => {
        if (!q || !q.go || q.go.cycle || q.go.pose) return q;
        const B = stateAt(R, q.t ?? 0); if (!B || !B.ankles) return q;
        const g = q.go.gait || "walk"; if (!/^(walk|run|sprint|jog|sneak|limp|shamble)$/.test(g)) return q;
        const F = posAt(A, q.t), d = Math.hypot(q.go.to[0] - F[0], (q.go.to[1] ?? F[1]) - F[1]), du = q.go.dur || d / (q.go.speed || SPEED[g] || 95), sp = d / Math.max(0.05, du) / scaleAt(S.plate, F[1], F[0]);
        if (sp > 75) R.warn.push(`SPEED ${A.key}: a ${g} at ${q.t} with the ankles shackled (${Math.round(sp)} u/s; a shuffle is ≤ 75) — give it more time`);
        R.gaitFix.push(q.t);
        return { ...q, go: { ...q.go, gait: "rs_shackle" } };
      });
    }
    function pre(S) {
      const st = S.shot.stage || {};
      const has = (A) => A.spec && A.spec.kind !== "animal" && (A.bound !== undefined || (st.bound && st.bound[A.key] !== undefined) || A.spec.bound !== undefined);
      const stepped = S.list.some((A) => (A.do || []).some((q) => q && (OWN.some((k) => q[k] !== undefined) || (q.tie_hands && TIE_NEW(q.tie_hands)))));
      if (!stepped && !S.list.some(has)) return;
      const warn = hidR(S, "_rswarn", S._rswarn || []);
      const Rs = new Map();
      for (const A of S.list) if (has(A)) { const R = make(S, A); if (R.segs[0].B) Rs.set(A, R); }
      steps(S, Rs);
      for (const [A, R] of Rs) {
        if (!R.segs.some((s) => s.B) && !R.hk.some((L) => L.length)) continue;
        shackles(S, R); blows(S, R); chains(S, R);
        hidR(A, "_rs", R);
        if (A.F && !(A.F.acc || []).some((x) => x.a && x.a.type === "rs_bind")) {
          const g = el("g", {}, null); if (A.F.head && A.F.head.parentNode === A.F.g) A.F.g.insertBefore(g, A.F.head); else A.F.g.appendChild(g);
          A.F.acc.push({ a: { type: "rs_bind" }, def: H.BODY.rs_bind, o: H.BODY.rs_bind.make(A.F, { type: "rs_bind" }, g), g });
        }
        for (const w of R.warn) warn.push(w);
      }
      if ([...Rs.values()].some((R) => R.chains.length) && !S.objs.some((x) => x.o.type === "__rst_chain")) { const o = { type: "__rst_chain", z: -1e4 }, g = el("g", {}, null); S.objs.push({ o, g, E: { g, S }, sortable: true }); }
      hidR(S, "_rsList", [...Rs.values()].filter((R) => R.A._rs === R));
    }
    HOOKS.onMount("restraints", { pre });

    // ---- per frame: where a tied wrist goes (figure units), the arm re-solved to it
    const D = Math.PI / 180;
    const rotA = (p, c, deg) => { const r = deg * D, cs = Math.cos(r), sn = Math.sin(r); return [c[0] + (p[0] - c[0]) * cs - (p[1] - c[1]) * sn, c[1] + (p[0] - c[0]) * sn + (p[1] - c[1]) * cs]; };
    const L2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    function tiedPt(J, v, i, own) {
      const view = J.view || "side", hip = J.hip, up = J.up || [0, -1];
      if (v === "none") return own[i];
      if (view === "side") {
        const fw = [-up[1], up[0]], at = (h, f) => [hip[0] + up[0] * h + fw[0] * f, hip[1] + up[1] * h + fw[1] * f];
        let p;
        if (v === "back") p = at(5, -8.5);
        else if (v === "under") p = at(-13, 3);
        else {
          const m = L2(own[0], own[1], 0.5), hh = (m[0] - hip[0]) * up[0] + (m[1] - hip[1]) * up[1], ff = (m[0] - hip[0]) * fw[0] + (m[1] - hip[1]) * fw[1];
          const w = Math.max(Math.min(1, Math.max(0, (hh - 12) / 12)), Math.min(1, Math.max(0, (ff - 17) / 8)));
          p = L2(at(4, 10), ff < 6 && w > 0 ? at(hh, 6) : m, w);
        }
        return i === 0 ? [p[0] + up[0] * 0.8, p[1] + up[1] * 0.8] : [p[0] - up[0] * 0.8 + fw[0] * 0.6, p[1] - up[1] * 0.8 + fw[1] * 0.6];
      }
      const seen = (view === "front" && v === "front") || (view === "back" && v === "back") || v === "under";
      if (!seen) return [hip[0] + (i ? 6.5 : -6.5), hip[1] + 1];
      let p = v === "under" ? [hip[0], hip[1] + 10] : [hip[0], hip[1] - 3];
      if (v === "front" && view === "front") { const m = L2(own[0], own[1], 0.5), w = Math.max(0, Math.min(1, (hip[1] - 12 - m[1]) / 12)); p = L2(p, m, w); }
      return [p[0] + (i ? 1.2 : -1.2), p[1]];
    }
    function joints(A, st, t, depth, J) {
      const R = A._rs; if (!R || !J || !J.hand || J.hand.length < 2 || !J.sh) return J;
      const B = stateAt(R, t), h = [handAt(R, 0, t), handAt(R, 1, t)];
      const anyH = h.some((x) => x.v0 !== "none" || x.v1 !== "none");
      let o = null;
      const cp = () => (o ||= { ...J, hip: J.hip.slice(), neck: J.neck.slice(), sh: J.sh.slice(), head: { ...J.head, c: J.head.c.slice() }, elbow: J.elbow.map((p) => p.slice()), hand: J.hand.map((p) => p.slice()), knee: J.knee.map((p) => p.slice()), foot: J.foot.map((p) => p.slice()), toe: J.toe.map((p) => p.slice()) });
      // struggle: shoulders twist, wrists wrench against the binding
      let wr = [0, 0];
      for (const g of R.strug) {
        const tau = t - g.t0, d = g.t1 - g.t0; if (tau < 0 || tau > d) continue;
        const env = sm(tau / 0.2) * (1 - sm((tau - d + 0.25) / 0.25)), a = (g.hard ? 1.7 : g.soft ? 0.45 : 1) * env;
        const c = cp(), tw = 4.5 * a * Math.sin(2 * Math.PI * 1.7 * tau) + 2 * a * Math.sin(2 * Math.PI * 2.9 * tau + 1);
        for (const k of ["neck", "sh"]) c[k] = rotA(c[k], c.hip, tw); c.head.c = rotA(c.head.c, c.hip, tw); c.head.ang = (c.head.ang || 0) + tw * 1.3;
        for (let i = 0; i < 2; i++) { c.elbow[i] = rotA(c.elbow[i], c.hip, tw); c.hand[i] = rotA(c.hand[i], c.hip, tw); }
        wr = [a * 1.8 * Math.sin(2 * Math.PI * 3.1 * tau), a * 1.3 * Math.sin(2 * Math.PI * 2.3 * tau + 1)];
        if (!depth && g.hard && Math.sin(2 * Math.PI * 1.7 * tau) > 0.6) st.expr = st.expr && /^(zombie|dead|eyes_closed|sleeping)$/.test(st.expr) ? st.expr : "gassed";
      }
      if (anyH) {
        const c = cp(), own = [c.hand[0].slice(), c.hand[1].slice()], side = !c.view || c.view === "side";
        for (const i of [0, 1]) {
          const x = h[i]; if (x.v0 === "none" && x.v1 === "none") continue;
          let p = L2(tiedPt(c, x.v0, i, own), tiedPt(c, x.v1, i, own), x.u);
          if (x.v1 !== "none" || x.u < 1) { const up = c.up || [0, -1], fw = side ? [-up[1], up[0]] : [1, 0]; p = [p[0] + fw[0] * wr[0] + up[0] * wr[1], p[1] + fw[1] * wr[0] + up[1] * wr[1]]; }
          const pref = side ? (x.v1 === "back" || (x.v1 === "none" && x.v0 === "back" && x.u < 0.5) ? "back" : "down") : i === 0 ? "left" : "right";
          const s = H.ik(c.sh, p, H.L.upper, H.L.lower, pref); c.elbow[i] = s[0]; c.hand[i] = s[1];
        }
      }
      // ankles: the feet kept close (on the ground)
      if (B && B.ankles && J.foot && J.foot[0][1] > -8 && J.foot[1][1] > -8 && Math.abs(J.foot[0][0] - J.foot[1][0]) > 11 && !(st.down && t >= st.down.t0)) {
        const c = cp(), m = (c.foot[0][0] + c.foot[1][0]) / 2, k = 11 / Math.abs(c.foot[0][0] - c.foot[1][0]);
        for (const i of [0, 1]) {
          const nx = m + (c.foot[i][0] - m) * k, dx = nx - c.foot[i][0];
          c.foot[i] = [nx, c.foot[i][1]]; c.toe[i] = [c.toe[i][0] + dx, c.toe[i][1]];
          const s = H.ik(c.hip, c.foot[i], H.L.thigh, H.L.shin, !c.view || c.view === "side" ? "fwd" : i === 0 ? "left" : "right"); c.knee[i] = s[0];
        }
      }
      if (!depth && A.F) {
        const J2 = o || J, v = J2.view || "side", tied = [tiedNow(R, 0, t), tiedNow(R, 1, t)];
        const hv = h.map((x) => x.v1), hideW = tied[0] && tied[1] && ((v === "front" && hv[0] === "back" && hv[1] === "back") || (v === "back" && hv[0] === "front" && hv[1] === "front"));
        const byNow = (tied[0] ? h[0].by : null) || (tied[1] ? h[1].by : null) || (B && B.by) || "rope";
        A.F._rsNow = tied[0] || tied[1] || (B && (B.ankles || B.gag || B.blindfold || B.hood || (B.to && B.to.anchor === "chair"))) ? { w: tied, by: byNow, hideW, ank: B && B.ankles, chair: !!(B && B.to && B.to.anchor === "chair"), gag: !!(B && B.gag), blind: !!(B && B.blindfold), hood: !!(B && B.hood) } : null;
      }
      return o || J;
    }
    HOOKS.onJoints("restraints", (A, st, t, depth, J) => (A && A._rs && st ? joints(A, st, t, depth, J) : J));

    // ---- actor state: nothing in tied hands; chains with a moving anchor (a leash, a catch pole) and a safety clamp on fixed ones
    function rsState(A, st, t, depth) {
      const R = A._rs;
      if (handsTiedAt(R, t)) { if (st.prop) st.prop = null; if (st.prop2) st.prop2 = null; }
      if (st.hidden || !Number.isFinite(st.x)) return;
      for (const w of R.chains) {
        if (t < w.t0 || t >= w.t1) continue;
        let c = null, Rr = 0;
        if (w.to.actor) {
          if (depth > 1 || !CUR) continue;
          const Hd = CUR.actors[w.to.actor]; if (!Hd || Hd === A) continue;
          const hs0 = actorState(Hd, t, CUR.plate, depth + 1); if (!Number.isFinite(hs0.x)) continue;
          c = [hs0.x, hs0.y];
          Rr = w.to.len * (100 / 1.8) * (hs0.sNow || 1);
          if (w.to.pole) { const hh = (hs0.sNow || 1) * ((Hd.spec && Hd.spec.height) || 1); c = [hs0.x + (hs0.face || 1) * 95 * hh, hs0.y]; Rr = 9 * hh; } // a catch pole: held at its loop, in front of the holder (a little play)
        } else if (w.fix && w.fix.Rpx > 0) { c = w.fix.base; Rr = w.fix.Rpx; }
        if (!c) continue;
        const dx = st.x - c[0], dy = st.y - c[1], d = Math.hypot(dx, dy);
        if (d > Rr + 0.5) { st.x = c[0] + (dx / d) * Rr; st.y = c[1] + (dy / d) * Rr; st.rsTaut = true; }
      }
    }
    { const as0 = actorState; actorState = function (A, t, plate, depth) { const st = as0(A, t, plate, depth); if (A && A._rs && st) rsState(A, st, t, depth || 0); return st; }; }

    // ---- the chain / rope / leash drawn from the anchor to the wrists / ankle / neck / waist (taut at its end, sagging inside it)
    function attachPx(A, at) {
      const J = A.J, c = A.cur, hs = A.hsNow || 1, f = (c && c.face) || 1; if (!J || !c || !J.hand) return null;
      const q = at === "neck" ? J.neck : at === "waist" ? J.hip : at === "ankle" ? J.foot[0] : L2(J.hand[0], J.hand[1], 0.5);
      return [c.x + f * q[0] * hs, c.y + q[1] * hs];
    }
    function anchorPx(S, w, t) {
      const to = w.to;
      if (to.actor) { const Hd = S.actors[to.actor]; if (!Hd || !Hd.handPx || (Hd.cur && Hd.cur.hidden)) return null; return { p: Hd.handPx[to.hand] || Hd.handPx[1], k: (Hd.hsNow || 1) * (100 / 1.8) / ((Hd.spec && Hd.spec.height) || 1) }; }
      if (to.obj) { const ob = S.objs.find((x) => x.o.id === to.obj); if (!ob) return null; const o = ob.o; let p = [(o.x ?? 0) + to.dx, (o.y ?? 0) + to.dy]; if (o.type === "vehicle" || o.type === "tractor") { const [vx, vy] = tractorAt(o, t); p = [vx + to.dx, vy + to.dy]; } return { p: to.point && !(o.type === "vehicle" || o.type === "tractor") ? to.point : p, k: pxM(S, p[0], Math.max(p[1], w.fix ? w.fix.base[1] : p[1])) }; }
      if (!w.fix) return null;
      return { p: w.fix.pt, k: pxM(S, w.fix.base[0], w.fix.base[1]) };
    }
    // ---- THE CHAIN, one reusable piece (H2Stage.RST.chain; OBJ `chain_line`; the locks pass reuses it): a chain / rope through 2+ points,
    // each span sagging by its share of the slack (a parabola of about the same arc length), straight once the points are as far apart as
    // the chain is long (`taut`); steel = ink + a dashed grey (the links), rope = ink + tan; an optional ring at the first point and a
    // padlock hanging at either end. Elements are made once per piece and reused every frame (the padlock's only when one is asked for).
    const CH = { steel: "#aeb6bd", rope: "#b9a27a", brass: "#c9a24a" };
    function chainGeom(pts, len) {
      const ds = []; let tot = 0;
      for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); ds.push(d); tot += d; }
      const taut = !(tot < len * 0.97), ex = taut ? 0 : len - tot;
      let d = `M${q1(pts[0][0])},${q1(pts[0][1])}`;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], e = tot > 0 ? (ex * ds[i - 1]) / tot : 0, sag = e > 0 ? Math.sqrt((3 * Math.max(1, ds[i - 1]) * e) / 8) : 0;
        d += ` Q${q1((a[0] + b[0]) / 2)},${q1((a[1] + b[1]) / 2 + 2 * sag)} ${q1(b[0])},${q1(b[1])}`;
      }
      return { d, taut, tot };
    }
    const chainMake = (g) => ({ g, ink: el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, g), col: el("path", { fill: "none", "stroke-linecap": "butt" }, g), ring: el("ellipse", { fill: "none", stroke: INK }, g), ringC: el("ellipse", { fill: "none" }, g) });
    // o: { len (px), k (px per figure unit: link size / width), rope?, color?, link? (× the link length, 1), ring?: false | { rx, ry } (units, at
    //      pts[0]; default 1.5 × 1.5), padlock?: "from" | "to", alpha? } → { d, taut, tot }
    function chainDraw(P, pts, o) {
      const k = o.k || 1, rope = !!o.rope, G = chainGeom(pts, Math.max(1, o.len)), wd = rope ? 1.1 * k : 1.35 * k, lk = o.link ?? 1;
      P.ink.setAttribute("d", G.d); P.ink.setAttribute("stroke-width", q1(wd + 1.1));
      P.col.setAttribute("d", G.d); P.col.setAttribute("stroke-width", q1(wd)); P.col.setAttribute("stroke", o.color || (rope ? CH.rope : CH.steel));
      if (rope) P.col.removeAttribute("stroke-dasharray"); else P.col.setAttribute("stroke-dasharray", `${q1(1.7 * k * lk)} ${q1(0.8 * k * lk)}`);
      const a = pts[0], rg = o.ring === false ? null : o.ring || { rx: 1.5, ry: 1.5 };
      for (const [e, sw, col] of [[P.ring, 1.4 * k, INK], [P.ringC, 0.7 * k, rope ? CH.rope : CH.steel]]) { e.setAttribute("cx", q1(a[0])); e.setAttribute("cy", q1(a[1])); e.setAttribute("rx", q1(rg ? rg.rx * k : 0)); e.setAttribute("ry", q1(rg ? rg.ry * k : 0)); e.setAttribute("stroke-width", q1(sw)); e.setAttribute("stroke", col); }
      const al = o.alpha ?? 1; for (const e of [P.ink, P.col, P.ring, P.ringC]) e.setAttribute("opacity", al);
      if (o.padlock || P.lock) {
        if (!P.lock) P.lock = { sh: el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, P.g), shC: el("path", { fill: "none", stroke: CH.steel, "stroke-linecap": "round" }, P.g), body: el("rect", { fill: CH.brass, stroke: INK, rx: 0.4 }, P.g), hole: el("circle", { fill: INK }, P.g) };
        const L = P.lock, on = !!o.padlock, q = o.padlock === "from" ? pts[0] : pts[pts.length - 1], w = 3.2 * k, h = 2.7 * k, top = q[1] + 1.6 * k, r = 0.95 * k;
        const shd = `M${q1(q[0] - r)},${q1(top)} L${q1(q[0] - r)},${q1(q[1])} A${q1(r)},${q1(r)} 0 0 1 ${q1(q[0] + r)},${q1(q[1])} L${q1(q[0] + r)},${q1(top)}`;
        L.sh.setAttribute("d", shd); L.sh.setAttribute("stroke-width", q1(1.2 * k)); L.shC.setAttribute("d", shd); L.shC.setAttribute("stroke-width", q1(0.5 * k));
        L.body.setAttribute("x", q1(q[0] - w / 2)); L.body.setAttribute("y", q1(top)); L.body.setAttribute("width", q1(w)); L.body.setAttribute("height", q1(h)); L.body.setAttribute("stroke-width", q1(0.5 * k));
        L.hole.setAttribute("cx", q1(q[0])); L.hole.setAttribute("cy", q1(top + 0.9 * k)); L.hole.setAttribute("r", q1(0.4 * k));
        for (const e of [L.sh, L.shC, L.body, L.hole]) e.setAttribute("opacity", on ? al : 0);
      }
      return G;
    }
    const chainHide = (P) => { for (const e of [P.ink, P.col, P.ring, P.ringC, ...(P.lock ? [P.lock.sh, P.lock.shC, P.lock.body, P.lock.hole] : [])]) e.setAttribute("opacity", 0); };
    // a point of a chain_line: [x, y] | { actor, at?: wrist | ankle | neck | waist | hand0 | hand1 | head } | { obj, dx?, dy? } (a vehicle /
    // tractor follows its path)
    function endPx(S, v, t) {
      if (Array.isArray(v)) return v;
      if (v && v.actor) { const A = S.actors[v.actor]; if (!A || !A.cur || A.cur.hidden || !A.J) return null; if (v.at === "hand0" || v.at === "hand1") return A.handPx ? A.handPx[v.at === "hand0" ? 0 : 1] : null; if (v.at === "head") return A.headPx || null; return attachPx(A, v.at || "wrist"); }
      if (v && v.obj) { const ob = S.objs.find((x) => x.o.id === v.obj); if (!ob) return null; const o = ob.o; const p = o.type === "vehicle" || o.type === "tractor" ? tractorAt(o, t) : [o.x ?? 0, o.y ?? 0]; return [p[0] + (v.dx || 0), p[1] + (v.dy || 0)]; }
      return null;
    }
    const keysAt = (v, t) => { if (!Array.isArray(v)) return v; let p = v[0]; for (const q of v) { if (q[0] > t) { const u = Math.max(0, Math.min(1, (t - p[0]) / Math.max(1e-6, q[0] - p[0]))); return p[1] + (q[1] - p[1]) * sm(u); } p = q; } return p[1]; };
    // OBJ chain_line { from, to, via?: [[x, y], …] (threaded through bars / handles), len (px) | lenM (m) | [[t, px], …] (pulled taut over
    // time), link? (× 1), k? (px per figure unit: the link size; default the plate scale at `from`), rope?, color?, ring?: true | { rx, ry },
    // padlock?: "from" | "to", shake?: [[t0, t1], …] (rattling: the threaded points jitter), front?, z? } — a padlocked gate chain, a door
    // security chain, a chain round a pole; it draws only the chain (the gate / door is the plate or its own object). o._taut each frame.
    OBJ.chain_line = {
      make: (g) => ({ P: chainMake(g) }),
      draw(E, o, t, on, S) {
        if (!on) { chainHide(E.P); return; }
        const a = endPx(S, o.from, t), b = endPx(S, o.to, t); if (!a || !b) { chainHide(E.P); return; }
        let via = Array.isArray(o.via) ? o.via.map((p) => p.slice(0, 2)) : [];
        if (Array.isArray(o.shake) && o.shake.some((w) => t >= w[0] && t < w[1])) via = via.map((p, i) => [p[0] + 1.6 * Math.sin(t * 41 + i * 2.1), p[1] + 1.2 * Math.sin(t * 37 + i)]);
        const k = o.k || scaleAt(S.plate, a[1], a[0]), len = o.lenM != null ? o.lenM * (100 / 1.8) * k : keysAt(o.len ?? 0, t);
        const G = chainDraw(E.P, [a, ...via, b], { len, k, rope: o.rope, color: o.color, link: o.link, ring: o.ring === true ? undefined : o.ring || false, padlock: o.padlock || null });
        Object.defineProperty(o, "_taut", { value: G.taut, writable: true, configurable: true, enumerable: false });
      },
    };
    Object.defineProperty(OBJ, "__rst_chain", { enumerable: false, value: {
      make: () => ({}),
      draw(E, o, t, on, S) {
        const g = E.g; if (!E.p) E.p = [];
        let n = 0, z = -1e4;
        for (const R of S._rsList || []) {
          const A = R.A; if (!A.cur || A.cur.hidden || !A.J) continue;
          for (const w of R.chains) {
            if (t < w.t0 || t >= w.t1 || w.to.anchor === "chair" || (w.to.actor && w.to.pole)) continue;
            const an = anchorPx(S, w, t), b = attachPx(A, w.to.at); if (!an || !b) continue;
            const hs = A.hsNow || 1, post = w.to.anchor === "post" || w.to.anchor === "pipe";
            const P = E.p[n] || (E.p[n] = chainMake(g));
            chainDraw(P, [an.p, b], { len: w.to.len * an.k, k: hs, rope: w.by === "rope", color: w.to.color, ring: post ? { rx: 3, ry: 1.2 } : { rx: 1.5, ry: 1.5 }, alpha: A.cur.alpha ?? 1 });
            const az = A.cur.z ?? A.z ?? A.cur.y, B = stateAt(R, t), behind = w.to.at === "wrist" ? B && B.hands === "back" : false;
            z = Math.max(z, az + (behind || post ? -0.02 : 0.02)); n++;
          }
        }
        for (let i = n; i < E.p.length; i++) chainHide(E.p[i]);
        o.z = z;
      },
    } });
    // ---- foley events (pipeline/h2/foley.mjs, FOLEY_V 12) and the shot summary (pipeline/h2/bound-check.mjs)
    function events(S) { return (S._rsEv || []).map((e) => ({ ...e })).sort((a, b) => a.t - b.t); }
    const pub = (B) => (B ? { hands: B.hands, by: B.by, ankles: B.ankles || null, to: B.to ? { anchor: B.to.anchor, len: B.to.len, at: B.to.at, actor: B.to.actor, obj: B.to.obj } : null, gag: B.gag, blindfold: B.blindfold, hood: B.hood } : null);
    function summary(S, dur) {
      const out = {};
      for (const R of S._rsList || []) out[R.A.key] = { start: pub(stateAt(R, 0)), end: pub(stateAt(R, (dur ?? S.shotDur ?? 99) + 1)), snaps: R.snaps.map((s) => s.t), free: R.segs.filter((s) => s.t > -1e8).map((s) => ({ t: s.t, B: pub(s.B) })) };
      return out;
    }
    RST = { events, summary, state: (A, t) => (A && A._rs ? pub(stateAt(A._rs, t)) : null), normB, OK_BLOW, chain: { geom: chainGeom, make: chainMake, draw: chainDraw, hide: chainHide, end: endPx },
      // pure span helper for other passes (the locks pass): one span a → b of a chain lenPx long → { d (path), sag (px), taut } + the look
      chainD: (a, b, lenPx) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), G = chainGeom([a, b], Math.max(1, lenPx)); return { d: G.d, sag: G.taut ? 0 : Math.sqrt((3 * Math.max(1, d) * (Math.max(1, lenPx) - d)) / 8), taut: G.taut }; },
      CHAIN: { col: CH.steel, rope: CH.rope, brass: CH.brass, dash: [1.7, 0.8], ink: 1.1, width: 1.35, ropeWidth: 1.1 } };
    window.H2Stage && (window.H2Stage.RST = RST);
  }
