  // ================================================================ STEALTH PASS (2026-11-24, NO motion level) — stage side (rig: src/rig/99w_stealth.js)
  // Guide: pipeline/h2/guide/stealth.md. Hiding from the dead is the suspense beat of every episode, but the dead had no awareness: they
  // never heard, looked, searched or lost interest, so every near miss was hand-animated. This pass adds ONE model, opt-in per shot:
  //  1. AWARENESS of the dead (actors + zombie crowd members): idle → hear → turn / listen → investigate (walk to the sound) → sniff /
  //     search → lose interest (walk back to their post), or → spot → snarl → charge. Inputs: NOISES with a radius in metres (footfalls by
  //     gait × the plate surface, a misstep, a thrown thing landing, doors, gunfire, glass, blasts, a shout / talk, lock / push events, a
  //     planner's `noise` step / `stage.noises`) and SIGHT (a cone from the head; blocked by plate cut-outs between them and by solid
  //     climbing-pass obstacles, shortened by darkness / smoke; a crouched / prone / still / hidden figure is hard to see; a suspicion
  //     meter fills while seen). Simulated ONCE at mount on a 0.1 s grid (seekable): actors get the result as ordinary steps (go / face /
  //     pose / look), crowd members are drawn from their track by a chained C._e25 hook.
  //  2. HIDING: step `hide: { spot, at?, obj?, … }` (an OBJECT — `hide: true` keeps its old meaning: off stage) — behind / under_table /
  //     under_bed / under_car / closet / locker / in_vehicle / among_bodies / tall_grass / water; `play_dead`; `hold_breath`; the dead's
  //     `near_miss` / `sniff` / `search`; OBJ `hide_box` (closet / locker with a louvred door drawn over the hider) and `tall_grass`.
  //  3. MOVING: `sneak_to` (low sneak / crawl that freezes while a head is turned this way; `dash` legs = a low run timed to the dead
  //     looking away), `misstep` (glass / can / board … → a noise → heads turn), `distract { throw, to }` (the arc, the clatter, the dead
  //     turn and drift to it), `peek` (over / around / under), `stage.pov_mask` (the camera through slats / a keyhole / a door gap).
  //  4. H2Stage.STEALTH: report / heroAt / events / hush for pipeline/h2/stealth-check.mjs, threat-check.mjs and foley.mjs.
  // ON only when the shot asks for it: a stealth step, an actor / crowd `aware`, `stage.aware`, `stage.stealth`, `stage.noises` or
  // `stage.pov_mask` — every other shot mounts and draws exactly as before. Cartoon, never gory.
  {
    const MU = 0.0175, FOC49 = 1700, DT49 = 0.1;
    const q1 = (v) => (Math.round(v * 10) / 10).toString(), q2 = (v) => (Math.round(v * 100) / 100).toString(), q3 = (v) => (Math.round(v * 1000) / 1000).toString();
    const hid = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const W49 = () => window.H2Stage || {};
    const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
    const warn = (S, m) => { if (!S._st49warn) hid(S, "_st49warn", []); if (!S._st49warn.includes(m)) S._st49warn.push(m); };
    const isDead = (A) => !!(A && A.spec && A.spec.kind === "zombie");
    const isLiving = (A) => !!(A && A.spec && A.spec.kind !== "zombie" && A.spec.kind !== "animal");
    const sAt49 = (S, x, y, g) => Math.max(0.03, scaleAt(S.plate, y, x, g));
    const flo = (S, x, y) => { const k = sAt49(S, x, y); return [((x - 960) / k) * MU, (FOC49 / k) * MU]; };
    const dM = (S, a, b) => { const A = flo(S, a[0], a[1]), B = flo(S, b[0], b[1]); return Math.hypot(A[0] - B[0], A[1] - B[1]); };
    const byT = (a, b) => a.t - b.t;
    const inPoly49 = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi || 1e-9) + xi) c = !c; } return c; };
    const segX = (a, b, c, d) => { const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-9) return false; const u = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, v = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den; return u >= 0 && u <= 1 && v >= 0 && v <= 1; };
    const segHits = (a, b, poly) => { if (inPoly49(a, poly) || inPoly49(b, poly)) return true; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if (segX(a, b, poly[j], poly[i])) return true; return false; };

    // ---------------------------------------------------------------- 0. tables
    // metres a noise carries (the dead within it hear it)
    const NOISE_R = { glass: 9, can: 8, board: 5, branch: 6, bottle: 14, gravel: 4, stone: 10, clatter: 10, door: 6, slam: 12, lock: 5, rattle: 6, shout: 15, talk: 5, whisper: 1.2, gunshot: 40, silenced: 6, bang: 60, drop: 6, snarl: 8, crash: 12, step: 3, cough: 7 };
    // footfalls by gait (metres on a "hard but plain" floor) × the plate surface
    const STEP_R = { st_creep: 0.8, sneak: 1.1, crawl: 0.6, low_crawl: 0.5, st_lowrun: 4.5, walk: 3.5, limp: 3.5, jog: 6, run: 8, sprint: 10, support_walk: 4 };
    const SURF_K = { carpet: 0.55, grass: 0.6, dirt: 0.7, sand: 0.6, snow: 0.6, mud: 0.7, hay: 0.6, tile: 1.25, metal: 1.4, wood: 1.2, gravel: 1.35, concrete: 1, road: 1, stone: 1.1, wet: 1.15 };
    // metres per second (sneak_to legs, the dead investigating / charging, hide approaches)
    const M_SPD = { st_creep: 0.5, sneak: 0.7, crawl: 0.35, low_crawl: 0.25, st_lowrun: 3.0, walk: 1.3, run: 3.8, shamble: 0.75, sprint: 4.6 };
    const ENCLOSED = new Set(["closet", "locker", "under_bed", "under_car", "in_vehicle", "water"]);
    const SPOTS = new Set(["behind", "under_table", "under_bed", "under_car", "closet", "locker", "in_vehicle", "among_bodies", "tall_grass", "water"]);
    const SPOT_POSE = { behind: "st_crouch", under_table: "st_tuck", under_bed: "st_prone", under_car: "st_prone", closet: "st_closet", locker: "st_closet", in_vehicle: "st_duck", among_bodies: "st_play_dead", tall_grass: "st_prone", water: "stand" };
    const THROW_R = { stone: 10, can: 12, bottle: 14 };
    const MISS_R = { glass: 9, can: 8, board: 5, bottle: 9, branch: 6, gravel: 4 };
    // the low run between covers + the gait speeds the core reads (a new gait name: no older plan uses it)
    if (!GAIT.st_lowrun) GAIT.st_lowrun = { stride: 250, cyc: "st_lowrun" };
    if (!GAIT.st_creep) GAIT.st_creep = { stride: 80, cyc: "st_creep" };
    if (!SPEED.st_creep) SPEED.st_creep = 40;
    if (!SPEED.st_lowrun) SPEED.st_lowrun = 300;

    const STEP_KEYS = ["sneak_to", "misstep", "distract", "peek", "play_dead", "hold_breath", "near_miss", "sniff", "search"];
    const stealthStep = (q) => (isObj(q.hide) && q.hide.spot) || isObj(q.noise) || STEP_KEYS.some((k) => q[k] != null && q[k] !== false);
    function active(S) {
      if (S._st49on != null) return S._st49on;
      const st = S.shot.stage || {};
      let on = !!(st.stealth || st.aware || Array.isArray(st.noises) || st.pov_mask || (isObj(st.hide_carry) && Object.keys(st.hide_carry).some((k) => k !== "_auto")));
      if (!on) on = S.list.some((A) => (A.aware != null && A.aware !== false) || (A.do || []).some(stealthStep));
      if (!on) on = (st.crowd || []).some((C) => C && C.aware != null && C.aware !== false);
      return hid(S, "_st49on", on);
    }
    // the shot's awareness setting for one dead actor / crowd: { … } | null (not aware)
    function cfgOf(S, own) {
      const st = S.shot.stage || {};
      if (own === false) return null;
      const base = isObj(st.aware) ? st.aware : {};
      if (isObj(own)) return { ...base, ...own };
      if (own === true || active(S)) return { ...base };
      return null;
    }
    const withCur = (S, fn) => { const pc = CUR; CUR = S; try { return fn(); } finally { CUR = pc; } };
    const stAt = (S, A, t, doList) => withCur(S, () => actorState(doList ? { ...A, do: doList } : A, t, S.plate));
    const spotXY = (S, v) => { if (Array.isArray(v)) return v; if (typeof v === "string") { const p = (plateMeta(S.plate).spots || {})[v]; if (Array.isArray(p)) return p; } return null; };
    const poseName = (p) => (typeof p === "string" ? p : p && (p.base || p.legs || p.arms) ? String(p.base || p.legs || p.arms) : "");
    const PRONE_RE = /prone|low_crawl|lie|play_dead|crawl|sleep|supine/, LOW_RE = /crouch|kneel|tuck|hug|cower|duck|freeze|sit|peek_over|back_cover|throw_wind|st_throw|misstep|creep/;
    // the darkness of a shot (0 … 0.7): stage.stealth.dark, else from the tint and the plate name
    function darkOf(S) {
      if (S._st49dark != null) return S._st49dark;
      const st = S.shot.stage || {}, sc = isObj(st.stealth) ? st.stealth : {};
      const dk = st.dark == null || st.dark === false ? null : st.dark === true ? 0.9 : typeof st.dark === "number" ? st.dark : isObj(st.dark) ? st.dark.k ?? 0.9 : null; // darkness pass (99zd_dark.js): a dark shot is dark for the dead too
      let d = sc.dark != null ? +sc.dark : dk != null ? 0.7 * dk : (st.tint ? clamp(((st.tint.alpha ?? 0.35) - 0.15) * 1.4, 0, 0.5) : 0) + (/night|dark|dusk/.test(S.plate || "") ? 0.3 : 0);
      return hid(S, "_st49dark", clamp(d, 0, 0.7));
    }
    function surfK(S) {
      const st = S.shot.stage || {}, pm = plateMeta(S.plate) || {};
      const s = (isObj(st.stealth) && st.stealth.surface) || pm.surface || (/grass|field|meadow|reed|garden|lawn/.test(S.plate || "") ? "grass" : "concrete");
      return SURF_K[s] ?? 1;
    }

    // ---------------------------------------------------------------- 1. what blocks the sight line (2.5-D): an opaque plate cut-out / a solid
    // climbing obstacle stands BETWEEN two figures when they are on opposite sides of its depth line z and the line from the dead one's head to the
    // target's head AND hip crosses it (or the target, behind it, is covered by it from the camera)
    function blockers(S) {
      if (S._st49blk) return S._st49blk;
      const st = S.shot.stage || {}, off = new Set(st.fgOff || []);
      const out = (plateMeta(S.plate).fg || []).filter((f) => !off.has(f.id)).concat(st.fg || []).filter((f) => Array.isArray(f.poly) && f.poly.length > 2 && (f.alpha ?? 1) >= 0.8 && f.z != null).map((f) => ({ poly: f.poly, z: f.z, id: f.id || "fg" }));
      try { const CL = W49().CLIMB; if (CL) for (const o of Object.values(CL.obstacles(S) || {})) { if (o.see) continue; const [a, b] = o.line, [c, d] = o.top; out.push({ poly: [a, b, d, c], z: (a[1] + b[1]) / 2, id: "ob:" + o.name }); } } catch (e) { /* no climbing pass */ }
      for (const ob of S.objs) { const o = ob.o; if (o.type === "tall_grass" && o.block !== false) { const g = grassGeom(S, o); out.push({ poly: g.poly, z: g.z, id: "grass", grass: true, h: g.h }); } }
      return hid(S, "_st49blk", out);
    }
    // the 3-D sight line from the dead one's eye (feet P, eye height eyeK of a 1.75 m figure) to the target's head and hip (feet T.x / T.y,
    // heights T.headK / T.hipK): where it passes the depth of an occluder's foot line, is that point inside the occluder's outline?
    function losClear(S, P, eyeK, T) {
      const a = flo(S, P[0], P[1]), b = flo(S, T.x, T.y), He = eyeK * 1.75; let part = 1;
      for (const B of blockers(S)) {
        const xm = B.poly.reduce((v, p) => v + p[0], 0) / B.poly.length, k = sAt49(S, xm, B.z), Zo = (FOC49 / k) * MU;
        if (!((Zo > Math.min(a[1], b[1]) + 0.05) && (Zo < Math.max(a[1], b[1]) - 0.05))) continue;
        const u = (Zo - a[1]) / (b[1] - a[1]);
        const hit = (K) => { const X = a[0] + u * (b[0] - a[0]), Hh = He + u * (K * 1.75 - He); return inPoly49([960 + (X / MU) * k, B.z - (Hh / MU) * k], B.poly); };
        const hh = hit(T.headK), hp = hit(T.hipK);
        if (hh && hp) return 0;
        if (hp) part = Math.min(part, 0.35); // only the top of the head shows over it
      }
      return part;
    }
    // is a figure at [x, y] (its head / hip at those heights) covered from the camera by something (for NOSPOT)
    function coveredAt(S, x, y, headK, hipK) {
      const h = 100 * sAt49(S, x, y), head = [x, y - h * headK], hip = [x, y - h * hipK];
      return blockers(S).some((B) => B.z > y && inPoly49(hip, B.poly) && (inPoly49(head, B.poly) || headK < 0.2));
    }

    // ---------------------------------------------------------------- 2. glances: an idle aware dead one turns to look the other way now and then
    function glances(S, key, cfg, share) {
      if (cfg && cfg.glance === false) return [];
      if (cfg && Array.isArray(cfg.glance)) return cfg.glance;
      const r = rng(hash(`st49g:${S.seed}:${key}`));
      if (r() > (share ?? 1)) return [];
      const out = []; let t = 0.9 + r() * 2.6;
      while (t < (S.shotDur || 4) + 1) { const d = 1.0 + r() * 0.9; out.push([t, t + d]); t += d + 2.4 + r() * 2.6; }
      return out;
    }
    const inWin = (W, t) => W.some(([a, b]) => t >= a && t < b);

    // ---------------------------------------------------------------- 3. the dead as agents (actors + crowd members), their planned motion
    function agentsOf(S) {
      if (S._st49ag) return S._st49ag;
      const out = [];
      for (const A of S.list) {
        if (!isDead(A) || out.some((g) => g.A === A)) continue;
        const cfg = cfgOf(S, A.aware); if (!cfg) continue;
        const g = { id: "a:" + A.key, kind: "actor", key: A.key, A, cfg, glance: glances(S, A.key, cfg) };
        g.base = (t) => { const c = stAt(S, A, t, g.plan); const pn = poseName(c.pose); return { x: c.x, y: c.y, face: c.face || 1, view: /_back$/.test(pn) ? "back" : /_front$/.test(pn) ? "front" : "side", moving: !!(c.moving && t < (c.moving.t0 + c.moving.dur)), hidden: !!c.hidden, down: /lie|prone|dead|fall|slump/.test(pn) }; };
        out.push(g);
      }
      S.crowds.forEach((cw, ci) => {
        const C = cw.C; if (C.kind !== "zombie") return;
        const cfg = cfgOf(S, C.aware); if (!cfg) return;
        cw.m.forEach((m, mi) => {
          const key = `c${ci}:${mi}`;
          const g = { id: key, kind: "crowd", key, C, cw, ci, m, mi, cfg, glance: glances(S, key, cfg, cfg.glanceShare ?? 0.6) };
          g.base = (t) => { const tz = crowdClock(C, t), cs = crowdState(C, m, tz), P = cs.P || {}, b = P.behavior || C.behavior || "idle";
            const face = cs.mv && cs.mv.u > 0 && cs.mv.u < 1 ? (cs.mv.tx > cs.mv.sx ? 1 : -1) : cs.phased && P.face !== undefined ? (Array.isArray(P.face) ? (P.face[0] >= cs.x ? 1 : -1) : P.face) : cs.dir || m.face || 1;
            return { x: cs.x, y: cs.y, face, view: m.view || "side", moving: !!(cs.mv && cs.mv.u > 0 && cs.mv.u < 1), tz, beh: b, down: /lie|slump|sit_down|crouch/.test(b), bang: b === "bang" || b === "swarm" }; };
          out.push(g);
        });
      });
      return hid(S, "_st49ag", out);
    }

    // ---------------------------------------------------------------- 4. the living as targets: where they are, how low, how hidden
    // head (upper face) and hip heights of a pose / a gait, as a share of the figure's height, from the rig's own joints
    const HK49 = {};
    function heightsOf(name, pose) {
      if (HK49[name]) return HK49[name];
      let P = null;
      try { if (name[0] === "@") { const gt = GAIT[name.slice(1)]; P = gt && CYCLE[gt.cyc] ? CYCLE[gt.cyc](0.25) : null; } else if (POSE[name]) P = POSE[name](); else if (pose && typeof pose === "object") P = pose; } catch (e) { P = null; }
      let r = [0.86, 0.46];
      if (P) { try { const J = joints(P); r = [clamp((-J.head.c[1] + 4) / 100, 0.04, 0.95), clamp(-J.hip[1] / 100, 0.02, 0.6)]; } catch (e) { /* keep */ } }
      else if (PRONE_RE.test(name)) r = [0.11, 0.05]; else if (LOW_RE.test(name)) r = [0.55, 0.28];
      if (typeof name === "string" && POSE[name] || name[0] === "@") HK49[name] = r;
      return r;
    }
    function targetsOf(S) { return S.list.filter((A) => isLiving(A) && !A.ride); }
    function tgtAt(S, A, t) {
      const c = stAt(S, A, t);
      if (c.hidden) return null;
      const h = 100 * sAt49(S, c.x, c.y) * (A.spec.height || 1), pn = poseName(c.pose);
      const mv = c.moving && t < c.moving.t0 + c.moving.dur ? c.moving.gait || "walk" : null;
      const hide = (A._st49h || []).find((w) => t >= w.t0 && t < w.t1) || null;
      const peek = (A._st49p || []).some(([a, b]) => t >= a && t < b);
      const hold = (A._st49b || []).find((w) => t >= w.t0 && t < w.t1) || null;
      const sneak = (A._st49s || []).some(([a, b]) => t >= a && t < b);
      let [headK, hipK] = heightsOf(mv ? "@" + mv : pn, c.pose), V = 1;
      if (PRONE_RE.test(pn) && !mv || /crawl/.test(mv || "")) V = 0.32;
      else if ((LOW_RE.test(pn) && !mv) || mv === "sneak" || mv === "st_creep" || mv === "st_lowrun") V = mv === "st_lowrun" ? 0.9 : mv === "st_creep" ? 0.5 : 0.55;
      if (peek) { headK = Math.max(headK, 0.7); V = Math.max(V, 0.5); }
      if (!mv) V *= 0.7; else if (/run|sprint/.test(mv) && mv !== "st_lowrun") V *= 1.4;
      if (hide) {
        if (ENCLOSED.has(hide.kind)) V = peek ? 0.22 : 0.02;
        else if (hide.kind === "among_bodies") V = mv ? 1 : 0.02;
        else if (hide.kind === "under_table") V = Math.min(V, 0.12);
        else if (hide.kind === "tall_grass") V = Math.min(V, PRONE_RE.test(pn) ? 0.1 : 0.3);
      }
      if (hold) V *= 0.8;
      const mode = hide ? (hide.kind === "among_bodies" ? "play_dead" : "hide") : sneak || (mv && /sneak|crawl|st_lowrun|st_creep/.test(mv)) ? "sneak" : (LOW_RE.test(pn) || PRONE_RE.test(pn)) && !mv ? "still" : "open";
      const fx = c.face || 1;
      return { key: A.key, x: c.x, y: c.y, h, headK, hipK, head: [c.x + fx * 4 * h / 100, c.y - h * headK], hip: [c.x, c.y - h * hipK], V, mv, pose: pn, mode, hide, peek, hold: !!hold, step: mv ? (STEP_R[mv] ?? 3.5) * surfK(S) : 0 };
    }

    // ---------------------------------------------------------------- 5. noises (every source the engine knows of, plus the planner's)
    function collectNoises(S) {
      const st = S.shot.stage || {}, out = [], D = S.shotDur || 4;
      const add = (n) => { if (Number.isFinite(n.t) && Number.isFinite(n.x) && Number.isFinite(n.y) && n.r > 0) out.push(n); };
      for (const n of st.noises || []) { if (!isObj(n)) continue; let p = spotXY(S, n.at) || (n.x != null ? [n.x, n.y] : null); if (!p && n.actor && S.actors[n.actor]) { const c = stAt(S, S.actors[n.actor], n.t ?? 0); p = [c.x, c.y]; } if (p) add({ t: n.t ?? 0, x: p[0], y: p[1], r: n.r ?? NOISE_R[n.kind] ?? 6, kind: n.kind || "noise", src: "stage" }); }
      for (const A of S.list) {
        for (const q of A.do || []) {
          if (isObj(q.noise)) { const c = stAt(S, A, q.t); add({ t: q.t, x: c.x, y: c.y, r: q.noise.r ?? NOISE_R[q.noise.kind] ?? 6, kind: q.noise.kind || "noise", src: A.key, self: isDead(A) ? A.key : null }); }
          if (!isLiving(A)) continue;
          if (q.expr === "shout" || q.shout) { const c = stAt(S, A, q.t); add({ t: q.t, x: c.x, y: c.y, r: NOISE_R.shout, kind: "shout", src: A.key }); }
          if (q.say && !q.whisper && !A.whisper) { const c = stAt(S, A, q.t); add({ t: q.t, x: c.x, y: c.y, r: NOISE_R.talk, kind: "talk", src: A.key }); }
          if (q.say && (q.whisper || A.whisper)) { const c = stAt(S, A, q.t); add({ t: q.t, x: c.x, y: c.y, r: NOISE_R.whisper, kind: "whisper", src: A.key }); }
        }
        for (const n of A._st49n || []) add(n); // misstep / distract landings (pre hook)
      }
      for (const ob of S.objs) {
        const o = ob.o;
        if (o.type === "gunfire") { const t0 = o.at ?? 0, t1 = o.until ?? t0 + 0.3, sh = o.actor && S.actors[o.actor] ? stAt(S, S.actors[o.actor], t0) : null, p = sh ? [sh.x, sh.y] : [o.x ?? 960, o.y ?? 800]; for (let t = t0; t <= Math.min(t1, D); t += 0.5) add({ t, x: p[0], y: p[1], r: o.silenced || o.suppressed ? NOISE_R.silenced : NOISE_R.gunshot, kind: "gunshot", src: o.actor || "gun" }); }
        else if (o.type === "glass_burst") add({ t: o.at ?? 0, x: o.x, y: o.y, r: NOISE_R.glass + 3, kind: "glass", src: "obj" });
        else if (o.type === "explosion" || o.type === "he_burst") add({ t: o.at ?? o.t ?? 0, x: o.x, y: o.y, r: NOISE_R.bang, kind: "bang", src: "obj" });
        else if ((o.type === "hinge" || o.type === "rolldoor" || o.type === "slidedoor") && Array.isArray(o.open)) {
          let pv = null; for (const k of o.open) { if (!Array.isArray(k)) continue; const [t, v] = k; if (pv != null && Math.abs(v - pv) > 0.15) { const p = o.x != null ? [o.x, o.y] : Array.isArray(o.quad) ? o.quad[0] : [960, 800]; add({ t, x: p[0], y: p[1], r: o.type === "rolldoor" ? NOISE_R.slam : NOISE_R.door, kind: "door", src: "obj" }); } pv = v; }
        }
      }
      for (const [api, kinds, r] of [["LOCKS", /rattle|bang|splinter|ricochet|fall|bar|cut/, 6], ["PUSH", /land|burst|crash|shoved|collapse|buckle/, 11], ["B46", /bang|crack|topple|chop|nail/, 9]]) {
        try { const P = W49()[api]; if (!P || !P.events) continue; for (const e of P.events(S) || []) if (kinds.test(e.kind || "") && Number.isFinite(e.x)) add({ t: e.t, x: e.x, y: e.y, r: e.big ? r * 1.4 : r, kind: e.kind, src: api.toLowerCase() }); } catch (e) { /* events need a draw: skipped */ }
      }
      return out.sort(byT);
    }

    // no path finding: a dead one walking to a sound stops at the first cut-out / obstacle in the way (its own side of the counter, the wall)
    // — it comes up to the counter and sniffs over it, the classic near miss
    function keepSide(S, P, goal) {
      let g = goal.slice();
      for (const B of blockers(S)) {
        if (B.grass) continue;
        const xs = B.poly.map((p) => p[0]); if (g[0] < Math.min(...xs) || g[0] > Math.max(...xs)) continue;
        const k = sAt49(S, g[0], B.z), m = 0.35 / MU * k * 0.18;
        if (P[1] < B.z && g[1] > B.z - 2) g[1] = Math.min(g[1], B.z - Math.max(6, m));
        else if (P[1] > B.z && g[1] < B.z + 2) g[1] = Math.max(g[1], B.z + Math.max(6, m));
      }
      return g;
    }
    // path finding round counters (2026-11-24 b): the straight line to the goal crosses the depth line of a cut-out / solid obstacle inside its
    // x-span → walk along its own side to the nearer end (0.45 m clear of it, inside the plate's walk band), cross there, go on to the goal; up to
    // four in a row. No end inside the walk band, or a detour longer than `aware.detour` (12 m) more than the straight line → it stops at the
    // counter and sniffs over it (keepSide). `aware.path: false` = always stop at the first counter (the scripted near miss over a counter).
    function routeTo(S, P, goal, cfg) {
      if (cfg && cfg.path === false) return [keepSide(S, P, goal)];
      const wk = (plateMeta(S.plate) || {}).walk || [-200, 0, 2120, 1080], pts = [];
      let cur = P.slice(); const g = goal.slice();
      for (let guard = 0; guard < 4; guard++) {
        let hit = null, hu = 2;
        for (const B of blockers(S)) {
          if (B.grass || (cur[1] < B.z) === (g[1] < B.z) || Math.abs(g[1] - cur[1]) < 1e-6) continue;
          const u = (B.z - cur[1]) / (g[1] - cur[1]), x = cur[0] + u * (g[0] - cur[0]), xs = B.poly.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
          if (x < x0 - 4 || x > x1 + 4 || u >= hu) continue;
          hu = u; hit = { B, x0, x1 };
        }
        if (!hit) break;
        const { B, x0, x1 } = hit, k = sAt49(S, cur[0], B.z), m = (0.45 / MU) * k, sideY = cur[1] < B.z ? B.z - 10 : B.z + 10, farY = cur[1] < B.z ? B.z + 10 : B.z - 10;
        const ends = [x0 - m, x1 + m].filter((x) => x >= wk[0] - 40 && x <= wk[2] + 40);
        const cost = (x) => dM(S, cur, [x, sideY]) + dM(S, [x, sideY], [x, farY]) + dM(S, [x, farY], g);
        ends.sort((a, b) => cost(a) - cost(b));
        if (!ends.length || cost(ends[0]) > ((cfg && cfg.detour) ?? 12) + dM(S, cur, g)) { pts.push(keepSide(S, cur, g)); return pts; }
        pts.push([ends[0], sideY], [ends[0], farY]); cur = [ends[0], farY];
      }
      pts.push(g);
      return pts;
    }
    // ---------------------------------------------------------------- 6. the simulation (once per mount, 0.1 s grid)
    function simulate(S) {
      const agents = agentsOf(S), targets = targetsOf(S), D = S.shotDur || 4, N = Math.max(1, Math.ceil(D / DT49) + 1);
      const noises = collectNoises(S);
      const dark = darkOf(S), st = S.shot.stage || {};
      const smokeAt = (t) => S.objs.some((ob) => /room_smoke|smoke_grenade|smoke_wall|smoke$/.test(ob.o.type) && t >= (ob.o.at ?? 0) && (ob.o.until == null || t < ob.o.until));
      const lights = S.objs.filter((ob) => /^(glow|lantern|campfire|candle|v13_wlight)$/.test(ob.o.type)).map((ob) => ob.o);
      // the living, every sample (also the footfall noises)
      const T = {}; for (const A of targets) T[A.key] = new Array(N);
      for (let i = 0; i < N; i++) { const t = i * DT49; for (const A of targets) T[A.key][i] = tgtAt(S, A, t); }
      const stepN = [];
      for (const A of targets) { let last = -9; for (let i = 0; i < N; i++) { const q = T[A.key][i]; if (!q || !q.mv) continue; const t = i * DT49; if (t - last >= 0.5) { last = t; if (q.step > 0) stepN.push({ t, x: q.x, y: q.y, r: q.step, kind: "step", src: A.key, gait: q.mv }); } } }
      const allN = noises.concat(stepN).sort(byT);
      for (const n of allN) hid(n, "heard", []);
      const tgSeen = {}; for (const A of targets) tgSeen[A.key] = { spottedBy: null, spotT: null, seenBy: new Array(N), vis: new Array(N), near: new Array(N) };
      // per agent state
      for (const g of agents) {
        const cfg = g.cfg;
        const s = { mode: "idle", pos: null, face: 1, post: null, goal: null, until: 0, pend: null, meter: {}, target: null, taken: null, pose: "z_stand", gaze: 0, gait: null, scr: [] };
        g.s = s; g.track = new Array(N); g.ev = [];
        // planner windows where this one follows its plan (near_miss, sniff, search steps): no override, no spotting
        if (g.A) for (const q of g.A.do || []) { const w = q.near_miss ? [q.t, q.t + ((isObj(q.near_miss) && q.near_miss.dur) || 5)] : q.sniff ? [q.t, q.t + (+(isObj(q.sniff) ? q.sniff.dur : q.sniff) || 1.4)] : q.search ? [q.t, q.t + (+(isObj(q.search) ? q.search.dur : q.search) || 2)] : null; if (w) s.scr.push(w); }
        g.plan = g.A ? g.A.do : null;
      }
      const ev = (g, t, kind, extra) => g.ev.push({ t, kind, ...(extra || {}) });
      const sightR = (g, t, tg) => { let d = dark; if (tg && lights.some((o) => Math.hypot((o.x ?? 0) - tg.x, (o.y ?? 0) - tg.y) < (o.r || 160) * 1.2)) d *= 0.3; return (g.cfg.sight ?? 9) * (1 - 0.6 * d) * (smokeAt(t) ? 0.4 : 1) * (S._wxSight ? S._wxSight(t) : 1); }; // weather pass: haze / rain / a storm's dark shorten sight
      const cosHalf = (g) => Math.cos((((g.cfg.cone ?? 110) / 2) * Math.PI) / 180);
      const stepTo = (S2, p, goal, v) => { const d = dM(S2, p, goal); if (d < 1e-4) return [goal[0], goal[1], true]; const f = Math.min(1, (v * DT49) / d); return [p[0] + (goal[0] - p[0]) * f, p[1] + (goal[1] - p[1]) * f, f >= 1]; };
      const R = (g, salt) => rng(hash(`st49r:${S.seed}:${g.id}:${salt}`))();
      // walk along the route (s.route), the last point = the goal; true when the goal is reached
      const follow = (s, P, v) => { while (s.route && s.route.length > 1 && dM(S, P, s.route[0]) < 0.12) s.route.shift(); const goal = s.route && s.route.length ? s.route[0] : P; const r = stepTo(S, P, goal, v); if (r[2] && s.route && s.route.length > 1) { s.route.shift(); r[2] = false; } return { x: r[0], y: r[1], done: r[2] && (!s.route || s.route.length <= 1), dir: goal[0] - P[0] }; };
      for (let i = 0; i < N; i++) {
        const t = i * DT49;
        for (const g of agents) {
          const s = g.s, cfg = g.cfg, scripted = s.scr.some(([a, b]) => t >= a && t < b);
          let b = null; s.lookF = null;
          if (s.mode === "idle" || scripted) {
            b = g.base(t);
            s.pos = [b.x, b.y]; s.gait = b.moving ? "plan" : null;
            s.face = b.face; s.view = b.view; s.pose = null; s.gaze = 0;
            if (!b.moving && !scripted && inWin(g.glance, t) && !b.down && !b.bang && b.view !== "back" && b.view !== "front") s.lookF = -b.face; // the head turns to look back (the body stays)
            if (b.down || b.bang || b.hidden) { g.track[i] = { t, x: s.pos[0], y: s.pos[1], face: s.face, mode: "off", plan: true }; continue; }
          }
          const P = s.pos;
          const fv = s.lookF != null ? [s.lookF, 0] : s.view === "back" ? [0, 1] : s.view === "front" ? [0, -1] : [s.face, 0];
          // ---- sight → the suspicion meter per target
          if (!(cfg.blind) && s.mode !== "charge" && s.mode !== "spot" && (cfg.offscreen || (P[0] > -20 && P[0] < 1940))) {
            for (const A of targets) {
              const q = T[A.key][i]; if (!q) continue;
              const d = dM(S, P, [q.x, q.y]), Rr = sightR(g, t, q);
              let m = s.meter[A.key] || 0, see = 0;
              if (d <= Rr) {
                const a = flo(S, P[0], P[1]), c = flo(S, q.x, q.y), v = [c[0] - a[0], c[1] - a[1]], L = Math.hypot(v[0], v[1]) || 1;
                const inCone = (v[0] * fv[0] + v[1] * fv[1]) / L >= cosHalf(g) || d < 1.1;
                const lv = inCone ? losClear(S, P, 0.88, q) : 0, clear = lv > 0;
                if (clear) { see = q.V * lv * (d < 1.5 ? 3 : 1.7 * (1 - d / Rr) + 0.35); const TS = tgSeen[A.key]; if (q.V * lv >= 0.15) TS.seenBy[i] = (TS.seenBy[i] || []).concat(g.id); TS.vis[i] = Math.max(TS.vis[i] || 0, q.V * lv); TS.near[i] = Math.min(TS.near[i] ?? 99, d); }
                if (!clear && q.hide && d < 1.0 && !q.hold && !ENCLOSED.has(q.hide.kind)) see = 0.18; // smells a hider who breathes, close by
              }
              m = see > 0 ? m + DT49 * see * 1.3 : Math.max(0, m - DT49 * 0.35);
              if (scripted || cfg.spot === false || (q.mode === "play_dead" && !q.mv) || (q.hide && (ENCLOSED.has(q.hide.kind) || q.hide.kind === "under_table" || (q.hide.kind === "tall_grass" && q.headK < 0.3)) && !q.peek && !q.mv)) m = Math.min(m, 0.9);
              s.meter[A.key] = m;
              if (m >= 1 && !scripted && cfg.spot !== false) { s.mode = "spot"; s.until = t + 0.35; s.target = A.key; if (!s.taken) { s.taken = t; if (!s.post) s.post = P.slice(); } ev(g, t, "spot", { target: A.key }); { const sn = { t: t + 0.1, x: P[0], y: P[1], r: NOISE_R.snarl, kind: "snarl", src: g.id, self: g.id }; hid(sn, "heard", []); allN.push(sn); } allN.sort(byT); if (!tgSeen[A.key].spottedBy) { tgSeen[A.key].spottedBy = g.id; tgSeen[A.key].spotT = t; } break; }
              if (m >= 0.4 && (s.mode === "idle" || s.mode === "investigate" || s.mode === "back") && !scripted && !(s.cool && s.cool[A.key] > t)) { if (!s.taken) { s.taken = t; if (!s.post) s.post = P.slice(); } s.mode = "search"; s.until = t + 1.6; s.goal = null; s.face = Math.sign(q.x - P[0]) || s.face; s.view = "side"; s.pose = d < 1.6 ? "z_sniff_low" : "z_sniff"; ev(g, t, "suspect", { target: A.key }); }
            }
          }
          // a forced spot (the planner's `aware.spot: t`)
          if (typeof cfg.spot === "number" && t >= cfg.spot && s.mode !== "spot" && s.mode !== "charge") {
            const tk = cfg.target || (targets[0] && targets.slice().sort((a2, b2) => { const qa = T[a2.key][i], qb = T[b2.key][i]; return (qa ? dM(S, P, [qa.x, qa.y]) : 1e9) - (qb ? dM(S, P, [qb.x, qb.y]) : 1e9); })[0].key);
            if (tk) { s.mode = "spot"; s.until = t + 0.35; s.target = tk; if (!s.taken) { s.taken = t; if (!s.post) s.post = P.slice(); } ev(g, t, "spot", { target: tk, forced: true }); if (!tgSeen[tk].spottedBy) { tgSeen[tk].spottedBy = g.id; tgSeen[tk].spotT = t; } }
          }
          // ---- hearing
          if (!cfg.deaf && !scripted && s.mode !== "spot" && s.mode !== "charge") {
            for (const n of allN) {
              if (n.t > t) break; if (n.t <= t - DT49 - 1e-6) continue;
              if (n.self === g.id || n.self === g.key || (n.src === g.id) || n.heard.includes(g.id)) continue;
              const d = dM(S, P, [n.x, n.y]), thr = n.r * (cfg.hear ?? 1) * ((b && b.beh === "still") ? 0.5 : 1) * (S._wxHear ? S._wxHear(n.t) : 1); // weather pass: rain / wind mask the noise
              if (d > thr) continue;
              n.heard.push(g.id);
              const loud = d <= 0.7 * thr || /stone|bottle|can|clatter|glass|gunshot|bang|slam|shout|snarl|crash|land|burst/.test(n.kind);
              if (!s.pend || loud) s.pend = { t: t + (cfg.react ?? 0.22 + 0.28 * R(g, "re" + i)), n, loud, d };
            }
          }
          if (s.pend && t >= s.pend.t && s.mode !== "spot" && s.mode !== "charge") {
            const n = s.pend.n; s.pend = null; if (!s.taken) s.taken = t; if (!s.post) s.post = P.slice();
            s.mode = "hear"; s.until = t + 0.7; s.face = Math.sign(n.x - P[0]) || s.face; s.view = "side"; s.pose = "z_listen"; s.goal = null;
            s.next = (n.kind === "step" && n.r < 2) ? "search" : (n.kind === "step" ? (dM(S, P, [n.x, n.y]) < n.r * 0.6 ? "investigate" : "search") : "investigate");
            if (!/stone|bottle|can|clatter|glass|gunshot|bang|slam|shout|snarl|crash|land|burst|misstep/.test(n.kind) && !(n.kind === "step") && dM(S, P, [n.x, n.y]) > n.r * 0.7) s.next = "search";
            const j = [(R(g, "jx" + i) - 0.5) * 1.2, (R(g, "jy" + i) - 0.5) * 0.6], k = sAt49(S, n.x, n.y) / MU;
            s.goalN = [n.x + j[0] * k, n.y + j[1] * k * 0.35];
            ev(g, t, "hear", { nk: n.kind, src: n.src, x: n.x, y: n.y });
          }
          // ---- the state machine
          if (!scripted) switch (s.mode) {
            case "hear": if (t >= s.until) { if (s.next === "investigate" && cfg.investigate !== false) { s.mode = "investigate"; s.goal = s.goalN; s.route = routeTo(S, P, s.goalN, cfg); ev(g, t, "investigate"); } else { s.mode = "search"; s.until = t + 1.4 + 0.6 * R(g, "se" + i); s.goal = null; } } break;
            case "investigate": {
              const { x, y, done, dir } = follow(s, P, cfg.speed ?? M_SPD.shamble); s.pos = [x, y]; s.gait = "shamble"; s.pose = null;
              if (Math.abs(dir) > 1) s.face = Math.sign(dir);
              if (done) { s.mode = "sniff"; s.until = t + 1.4 + 0.5 * R(g, "sn" + i); s.gait = null; s.pose = "z_sniff"; ev(g, t, "sniff"); }
              break;
            }
            case "sniff": s.gait = null; s.pose = "z_sniff"; if (t >= s.until) { s.mode = "search"; s.until = t + 1.2 + 0.6 * R(g, "s2" + i); } break;
            case "search": {
              s.gait = null; const ph = Math.floor((t - (s.until - 2)) / 0.7); s.pose = ph % 2 ? "z_listen" : "z_sniff"; s.gaze = ph % 2 ? 1.2 : -0.6;
              if (t >= s.until) { const back = cfg.return !== false; s.mode = back ? "back" : "lost"; s.gaze = 0; ev(g, t, "lost"); s.cool = s.cool || {}; for (const k of Object.keys(s.meter)) { if (s.meter[k] >= 0.4) s.cool[k] = t + 4; s.meter[k] = Math.min(s.meter[k], 0.3); } }
              break;
            }
            case "back": { // wander back into its own plan (where it would be now: its post, or its walk further on) and carry on with it
              const bb = g.base(t), goal = [bb.x, bb.y];
              if (!s.route || !s.rgoal || dM(S, s.rgoal, goal) > 0.4) { s.route = routeTo(S, P, goal, cfg); s.rgoal = goal; }
              const { x, y, dir } = follow(s, P, (cfg.speed ?? M_SPD.shamble) * 1.15); s.pos = [x, y]; s.gait = "shamble"; s.pose = null; if (Math.abs(dir) > 1) s.face = Math.sign(dir);
              if (dM(S, s.pos, goal) < 0.3) { s.route = null; s.rgoal = null; s.mode = "idle"; s.gait = null; s.post = null; ev(g, t, "rejoin"); }
              break; }
            case "lost": s.gait = null; s.pose = null; if (inWin(g.glance, t)) s.lookF = -s.face; break;
            case "spot": { const q = T[s.target][i]; if (q) s.face = Math.sign(q.x - P[0]) || s.face; s.view = "side"; s.pose = "z_stand"; s.gait = null; if (t >= s.until) { s.mode = "charge"; ev(g, t, "charge", { target: s.target }); } break; }
            case "charge": {
              const q = T[s.target][i]; if (!q) { s.gait = null; break; }
              const k = sAt49(S, q.x, q.y) / MU, side = Math.sign(P[0] - q.x) || 1, goal = [q.x + side * 0.55 * k, q.y];
              if (cfg.chase === false) { s.gait = null; break; }
              if (!s.route || !s.rgoal || dM(S, s.rgoal, goal) > 0.5) { s.route = routeTo(S, P, goal, cfg); s.rgoal = goal; }
              const { x, y, done, dir } = follow(s, P, cfg.charge ?? M_SPD.sprint); s.pos = [x, y]; s.gait = done ? null : "sprint"; s.pose = "z_stand"; s.face = done || s.route.length <= 1 ? -side : Math.sign(dir) || -side;
              break;
            }
          }
          g.track[i] = { t, x: s.pos[0], y: s.pos[1], face: s.face, view: s.view, mode: s.mode, gait: s.gait, pose: s.pose, gaze: s.gaze, lb: s.lookF != null ? 1 : 0, plan: s.mode === "idle" || scripted };
        }
      }
      // what heard each noise but did not react (deaf / scripted / charging: listed for the gate)
      return { agents, noises: allN, T, seen: tgSeen, N };
    }

    // ---------------------------------------------------------------- 7. the result → actors' steps (from the first moment the dead one is taken over)
    const MOT_KEYS = ["go", "face", "pose", "look", "cycle"];
    function compileActor(S, g) {
      const A = g.A, s = g.s;
      // idle glances before it is taken over: turns to look the other way (standing still only), and back
      const gl = [];
      for (const [a, b] of g.glance) {
        if (a >= (S.shotDur || 4) - 0.2) continue;
        const ba = g.base(a), bb = g.base(b);
        if (ba.moving || bb.moving || ba.down || ba.hidden || ba.view !== "side" || s.scr.some(([x, y]) => a < y && b > x)) continue;
        // the HEAD turns to look back over the shoulder (the CQB kit's lookBack; at motion 28 it turns through the front view), the body stays
        gl.push({ t: a, lookBack: true, _st49: 1 }, { t: b, lookBack: false, _st49: 1 });
      }
      // the runs where the simulation took it over (between them it follows its own plan again)
      const runs = []; let cur = null;
      for (const q of g.track) { if (!q) continue; if (!q.plan) { if (!cur) runs.push((cur = { a: q.t, b: 1e9, tr: [] })); cur.tr.push(q); } else if (cur) { cur.b = q.t; cur = null; } }
      const glKeep = gl.filter((q) => !runs.some((r) => q.t >= r.a - 0.05 && q.t < r.b + 0.05));
      if (!runs.length) { if (glKeep.length) { hid(A, "_st49orig", A.do); A.do = (A.do || []).concat(glKeep).sort(byT); } return; }
      hid(A, "_st49orig", A.do);
      const plan = A.do || [];
      const keep = plan.filter((q) => !MOT_KEYS.some((k) => q[k] !== undefined) || !runs.some((r) => q.t >= r.a - 1e-6 && q.t < r.b - 1e-6)).concat(glKeep);
      const add = [];
      for (const r of runs) {
        const tr = r.tr;
        add.push({ t: r.a, go: { to: [tr[0].x, tr[0].y], dur: 0.05 }, _st49: 1 });
        let pPose = "__", pFace = null, pGaze = null, mv0 = null;
        const flush = (b) => { if (!mv0) return; if (b.t - mv0.t > 0.01) add.push({ t: mv0.t, go: { to: [b.x, b.y], dur: b.t - mv0.t, gait: mv0.gait2, ease: "none" }, _st49: 1 }); mv0 = null; };
        for (let i = 0; i < tr.length; i++) {
          const q = tr[i], p = tr[i - 1] || null, moving = !!q.gait;
          if (moving) { if (!mv0) mv0 = { ...(p || q), gait2: q.gait }; else if (mv0.gait2 !== q.gait || q.t - mv0.t >= 0.6) { flush(q); mv0 = { ...q, gait2: q.gait }; } }
          else if (mv0) flush(q);
          if (!moving && q.pose !== pPose) { add.push({ t: q.t, pose: q.pose || "z_stand", blend: q.mode === "spot" ? 0.12 : 0.3, _st49: 1 }); pPose = q.pose; }
          if (moving) pPose = "__";
          if (q.face !== pFace && !moving) { add.push({ t: q.t, face: q.face, _st49: 1 }); pFace = q.face; }
          if (moving) pFace = null;
          const gz = q.gaze ? [q.gaze, 0] : null;
          if (JSON.stringify(gz) !== JSON.stringify(pGaze)) { add.push({ t: q.t, look: gz, _st49: 1 }); pGaze = gz; }
        }
        const last = tr[tr.length - 1];
        if (mv0) flush(r.b < 1e8 ? { ...last, t: r.b } : last);
        if (r.b < 1e8) { // back in its plan: the planned walk in progress goes on from here, the planned pose / facing / gaze come back
          const c = stAt(S, A, r.b, plan), mvp = c.moving && r.b < c.moving.t0 + c.moving.dur ? c.moving : null;
          if (mvp) add.push({ t: r.b, go: { to: mvp.to, dur: Math.max(0.1, mvp.t0 + mvp.dur - r.b), gait: mvp.gait || "shamble" }, _st49: 1 });
          add.push({ t: r.b, pose: c.pose || "z_stand", face: c.face || 1, look: c.look || null, blend: 0.35, _st49: 1 });
        }
      }
      A.do = keep.concat(add).sort(byT);
    }

    // ---------------------------------------------------------------- 8. crowd members drawn from their tracks (chained C._e25)
    function hookCrowds(S, agents) {
      const by = new Map();
      for (const g of agents) if (g.kind === "crowd" && (g.s.taken != null || g.track.some((q) => q && q.plan && q.lb))) { if (!by.has(g.C)) by.set(g.C, []); by.get(g.C)[g.mi] = g; }
      for (const [C, list] of by) {
        const prev = C._e25;
        const fn = (C2, m, mi, tz, plate, z) => {
          const g = list[mi];
          if (!g) return prev ? prev(C2, m, mi, tz, plate, z) : null;
          const tr = g.track;
          // the sample at this crowd-clock time (the track keeps the crowd clock of each sample)
          let lo = 0, hi = tr.length - 1; while (lo < hi) { const md = (lo + hi + 1) >> 1; if ((tr[md].tz ?? tr[md].t) <= tz + 1e-6) lo = md; else hi = md - 1; }
          const q = tr[lo]; if (!q) return prev ? prev(C2, m, mi, tz, plate, z) : null;
          const K = C.kill ? (crowdKills(C, S.crowds[g.ci].m) || [])[mi] : null;
          if (K && tz >= K.t) { // killed: falls where the TRACK had it at the kill (not where its plan would have been)
            let kl = 0, kh = tr.length - 1; while (kl < kh) { const md = (kl + kh + 1) >> 1; if ((tr[md].tz ?? tr[md].t) <= K.t + 1e-6) kl = md; else kh = md - 1; }
            const qk = tr[kl];
            if (!qk || qk.plan || K.burn) return prev ? prev(C2, m, mi, tz, plate, z) : null;
            const tau = tz - K.t, J0k = joints(POSE.z_stand()), ms0 = scaleAt(plate, qk.y, qk.x, C.ground) * (C.scale || 1), cSty = C.rest ? H2_E033F.crowdStyle(C, m, K) : K.style, J = downJ(cSty, tau, J0k, K.dur);
            if (m.F._dust) m.F._dust.setAttribute("opacity", 0);
            m.cy = qk.y;
            draw(m.F, { x: qk.x, y: qk.y, s: ms0, face: qk.face || 1, joints: J, expr: "zombie", exprOver: downExpr(tau, K.dur), t: tz, noShadow: false });
            bodyPuff(m.F, J, tau, K.fx);
            return true;
          }
          if (q.plan && !q.lb) return prev ? prev(C2, m, mi, tz, plate, z) : null;
          const n = tr[Math.min(tr.length - 1, lo + 1)], u = n && n !== q ? clamp(((tz) - (q.tz ?? q.t)) / Math.max(1e-3, (n.tz ?? n.t) - (q.tz ?? q.t)), 0, 1) : 0;
          const x = lerp(q.x, n.x, u), y = lerp(q.y, n.y, u), ms = scaleAt(plate, y, x, C.ground) * (C.scale || 1);
          let pose;
          if (q.gait) { const gt = GAIT[q.gait] || GAIT.shamble; pose = CYCLE[gt.cyc]((q.dist + Math.hypot(x - q.x, y - q.y)) / strideAt(q.gait, ms) + m.ph); }
          else { const sw = Math.sin((tz / m.per) * 2 * Math.PI + m.ph); pose = POSE[q.pose || "z_stand"](); pose.sway = (pose.sway || 0) + 1.6 * sw; }
          m.cy = y;
          const lb = q.lbU || 0; // the head turning back (idle glance): through the front view, then over the shoulder
          draw(m.F, { x, y, s: ms, face: q.face || 1, pose, expr: "zombie", exprOver: q.gaze ? { gaze: [q.gaze, 0] } : null, t: tz, noShadow: false, ...(lb >= 1 ? { lookBack: true } : lb > 0 ? { lookTurn: lb } : {}) });
          return true;
        };
        Object.defineProperty(C, "_e25", { value: fn, writable: true, configurable: true, enumerable: false });
        // walk distance + crowd clock per sample (the gait cycle's phase)
        for (const g of list) if (g) {
          let acc = 0; g.track.forEach((q, i) => { if (!q) return; const p = g.track[i - 1]; if (p && q.gait) acc += Math.hypot(q.x - p.x, q.y - p.y); q.dist = acc; q.tz = crowdClock(C, q.t); });
          // the glance's head turn: 0 → 1 over 0.3 s at its start, back at its end
          const T2 = g.track; for (let i = 0; i < T2.length; i++) { const q = T2[i]; if (!q || !q.lb) continue; let a = 0, b = 0; while (T2[i - a - 1] && T2[i - a - 1].lb) a++; while (T2[i + b + 1] && T2[i + b + 1].lb) b++; q.lbU = Math.min(1, ((a + 0.5) * DT49) / 0.3, ((b + 0.5) * DT49) / 0.3); }
        }
      }
    }

    // ---------------------------------------------------------------- 9. objects: hide_box (closet / locker), tall_grass, the thrown thing, debris, the POV mask
    const addObj = (S, o, sortable, layer) => { o._stage = S; const g = el("g", {}, sortable ? null : layer === "front" ? S.front : S.back); const ob = { o, g, E: OBJ[o.type].make(g, o, `${S.shot.id}st${S.objs.length}`), sortable: !!sortable }; S.objs.push(ob); return ob; };
    const BOX = { closet: { w: 46, h: 106, col: "#8a6a4a", slat: "#5c4430", inner: "#2a211b" }, locker: { w: 36, h: 104, col: "#7d8a93", slat: "#56626a", inner: "#22282c" } };
    function boxGeom(S, o) { const K = BOX[o.kind] || BOX.closet, s = o.s || sAt49(S, o.x, o.y); return { K, s, w: (o.w || K.w) * s, h: (o.h || K.h) * s, x0: o.x - ((o.w || K.w) * s) / 2, y1: o.y, d: 9 * s }; }
    const doorAt = (o, t) => (Array.isArray(o.door) ? keyAt(o.door, t, 0) : Array.isArray(o._door49) && o._door49.length ? keyAt(o._door49, t, 0) : 0);
    OBJ.hide_box = {
      make(g, o, id) {
        const S = o._stage, G = boxGeom(S, o), E = { G };
        E.back = el("g", {}, null); // the interior: sorted behind the hider (z − 2)
        E.inner = el("path", { fill: G.K.inner, stroke: INK49, "stroke-width": 1.6, "stroke-linejoin": "round" }, E.back);
        E.frame = el("path", { fill: "none", stroke: INK49, "stroke-width": 2.2, "stroke-linejoin": "round" }, g);
        E.side = el("path", { fill: shade49(o.color || G.K.col, -0.25), stroke: INK49, "stroke-width": 1.6, "stroke-linejoin": "round" }, g);
        E.door = el("g", {}, g);
        E.leaf = el("path", { fill: o.color || G.K.col, stroke: INK49, "stroke-width": 2, "stroke-linejoin": "round" }, E.door);
        E.slats = el("path", { fill: "none", stroke: G.K.slat, "stroke-width": 2.2 * G.s, "stroke-linecap": "butt" }, E.door);
        E.gaps = el("path", { fill: G.K.inner, opacity: 0.9 }, E.door);
        E.knob = el("circle", { r: 2.2 * G.s, fill: INK49 }, E.door);
        return E;
      },
      draw(E, o, t, on, S) {
        E.back.setAttribute("opacity", on ? 1 : 0); E.frame.parentNode && E.frame.parentNode.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const G = E.G, x0 = G.x0, x1 = x0 + G.w, y0 = G.y1 - G.h, y1 = G.y1, d = G.d;
        E.inner.setAttribute("d", `M${q1(x0)},${q1(y0)} L${q1(x1)},${q1(y0)} L${q1(x1)},${q1(y1)} L${q1(x0)},${q1(y1)} Z`);
        E.frame.setAttribute("d", `M${q1(x0)},${q1(y1)} L${q1(x0)},${q1(y0)} L${q1(x1)},${q1(y0)} L${q1(x1)},${q1(y1)}`);
        E.side.setAttribute("d", `M${q1(x1)},${q1(y0)} L${q1(x1 + d)},${q1(y0 - d * 0.6)} L${q1(x1 + d)},${q1(y1 - d * 0.6)} L${q1(x1)},${q1(y1)} Z`);
        // the door swings on its left hinge toward the camera: its drawn width shrinks, an edge shows
        const op = clamp(doorAt(o, t), 0, 1), wv = G.w * Math.cos(op * 1.35), xr = x0 + wv, sk = -op * G.w * 0.18;
        E.leaf.setAttribute("d", `M${q1(x0)},${q1(y0)} L${q1(xr)},${q1(y0 + sk * 0.3)} L${q1(xr)},${q1(y1 - sk * 0.3)} L${q1(x0)},${q1(y1)} Z`);
        // louvres: horizontal slats with dark gaps between them (the hider shows through in strips only while the door is shut)
        const n = o.kind === "locker" ? 5 : 9, band = o.kind === "locker" ? [0.08, 0.3] : [0.12, 0.88];
        let ds = "", dg = "";
        const gap = (G.h * (band[1] - band[0])) / n;
        for (let i = 0; i < n; i++) { const yy = y0 + G.h * band[0] + gap * (i + 0.5), a = x0 + G.w * 0.12, b = x0 + (xr - x0) * 0.88; if (b - a < 2) continue; ds += `M${q1(a)},${q1(yy)} L${q1(b)},${q1(yy)} `; if (o.kind === "locker") dg += `M${q1(a)},${q1(yy - gap * 0.18)} L${q1(b)},${q1(yy - gap * 0.18)} L${q1(b)},${q1(yy + gap * 0.18)} L${q1(a)},${q1(yy + gap * 0.18)} Z `; }
        E.slats.setAttribute("d", ds); E.gaps.setAttribute("d", dg);
        E.knob.setAttribute("cx", q1(x0 + (xr - x0) * 0.86)); E.knob.setAttribute("cy", q1(y0 + G.h * 0.52));
        // see-through louvres: a shut closet shows the hider in thin strips (the leaf drawn with gaps = an evenodd cut)
        if (o.kind !== "locker" && op < 0.05) {
          let cut = `M${q1(x0)},${q1(y0)} L${q1(xr)},${q1(y0)} L${q1(xr)},${q1(y1)} L${q1(x0)},${q1(y1)} Z `;
          for (let i = 0; i < n; i++) { const yy = y0 + G.h * band[0] + gap * (i + 0.5), a = x0 + G.w * 0.14, b = x0 + (xr - x0) * 0.86; cut += `M${q1(a)},${q1(yy + gap * 0.12)} L${q1(b)},${q1(yy + gap * 0.12)} L${q1(b)},${q1(yy + gap * 0.3)} L${q1(a)},${q1(yy + gap * 0.3)} Z `; }
          E.leaf.setAttribute("d", cut); E.leaf.setAttribute("fill-rule", "evenodd");
        } else E.leaf.setAttribute("fill-rule", "nonzero");
      },
    };
    const INK49 = "#141414";
    const shade49 = (hex, k) => { const c = parseInt(String(hex).slice(1), 16), r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, f = (v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)); return "#" + [f(r), f(g), f(b)].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join(""); };
    // tall grass: a band of blades drawn in front of whoever lies / crouches behind it (sorted at its front line), swaying
    function grassGeom(S, o) {
      const s = o.s || sAt49(S, o.x, o.y), w = o.w || 300, h = (o.h ?? 46) * s, x0 = o.x - w / 2, x1 = o.x + w / 2, y = o.y, dep = (o.depth ?? 26) * s;
      return { s, w, h, x0, x1, y, dep, z: y, poly: [[x0, y], [x1, y], [x1, y - h], [x0, y - h]] };
    }
    OBJ.tall_grass = {
      make(g, o, id) {
        const S = o._stage, G = grassGeom(S, o), E = { G, rows: [] }, r = rng(hash("grass49" + (o.seed ?? id)));
        const col = o.color || "#6f8a3f", n = Math.max(16, Math.round(G.w / (2.6 * G.s)) * (o.density ?? 1));
        for (let row = 0; row < 3; row++) {
          const path = el("path", { fill: "none", stroke: row === 2 ? shade49(col, -0.35) : row === 1 ? shade49(col, -0.15) : col, "stroke-width": Math.max(1.6, 2.6 * G.s), "stroke-linecap": "round" }, g);
          const bl = Array.from({ length: n }, () => ({ x: G.x0 + r() * G.w, hk: 0.6 + 0.45 * r(), lean: (r() - 0.5) * 0.5, ph: r() * 6.28 }));
          E.rows.push({ path, bl, dy: -row * G.dep * 0.4 });
        }
        return E;
      },
      draw(E, o, t, on) {
        for (const R of E.rows) R.path.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const G = E.G, sw = o.sway ?? 1;
        for (const R of E.rows) {
          let d = "";
          for (const b of R.bl) { const y0 = G.y + R.dy, hh = G.h * b.hk, w = (b.lean + 0.12 * sw * Math.sin(t * 1.3 + b.ph)) * hh; d += `M${q1(b.x)},${q1(y0)} Q${q1(b.x + w * 0.3)},${q1(y0 - hh * 0.55)} ${q1(b.x + w)},${q1(y0 - hh)} `; }
          R.path.setAttribute("d", d);
        }
      },
    };
    // the thrown thing (distract): a small stone / can / bottle flying in an arc, bouncing / rolling once, a bottle bursting into shards
    OBJ.__st49_throw = {
      make(g, o) {
        const E = { G: el("g", { opacity: 0 }, g) };
        E.item = o.kind === "bottle" ? el("path", { d: "M-1.6,-5 L1.6,-5 L1.6,-1.5 L3,0 L3,6 L-3,6 L-3,0 L-1.6,-1.5 Z", fill: "#3f7a4a", stroke: INK49, "stroke-width": 1 }, E.G)
          : o.kind === "can" ? el("path", { d: "M-3,-4 L3,-4 L3,4 L-3,4 Z", fill: "#c23a2a", stroke: INK49, "stroke-width": 1 }, E.G)
            : el("path", { d: "M-3.4,0 Q-3,-3 0,-3.4 Q3.2,-3 3.4,0 Q3,3 0,3.2 Q-3,3 -3.4,0 Z", fill: "#8d8a82", stroke: INK49, "stroke-width": 1 }, E.G);
        E.shards = el("path", { fill: "#8fc0a0", stroke: INK49, "stroke-width": 0.6, opacity: 0 }, g);
        return E;
      },
      draw(E, o, t, on) {
        const t0 = o.t0, t1 = o.t0 + o.flight, s = o.s || 1;
        if (!on || t < t0) { E.G.setAttribute("opacity", 0); E.shards.setAttribute("opacity", 0); return; }
        let x, y, rot;
        o._z = t <= t1 ? lerp(o.fy ?? o.to[1], o.to[1], clamp((t - t0) / o.flight, 0, 1)) : o.to[1];
        if (t <= t1) { const u = (t - t0) / o.flight; x = lerp(o.from[0], o.to[0], u); y = lerp(o.from[1], o.to[1], u) - Math.sin(u * Math.PI) * o.arc; rot = u * 720 * (o.spin ?? 1); }
        else if (o.kind === "bottle") { E.G.setAttribute("opacity", 0); const u = clamp((t - t1) / 0.5, 0, 1); let d = ""; for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI - Math.PI, rr = (6 + 26 * u) * s * (0.6 + 0.4 * ((i * 37) % 5) / 5), cx = o.to[0] + Math.cos(a) * rr, cy = o.to[1] + Math.sin(a) * rr * 0.35 * (1 - u) + 2 * u * s; d += `M${q1(cx)},${q1(cy)} l${q1(2.4 * s)},${q1(-1.6 * s)} l${q1(1.2 * s)},${q1(2.2 * s)} Z `; } E.shards.setAttribute("d", d); E.shards.setAttribute("opacity", q2(t - t1 > 2.5 ? 0.6 : 1)); return; }
        else { const v = t - t1, roll = Math.min(v, 0.8), dir = Math.sign(o.to[0] - o.from[0]) || 1, hop = v < 0.35 ? Math.sin((v / 0.35) * Math.PI) * 10 * s : 0; x = o.to[0] + dir * (o.kind === "can" ? 34 : 16) * s * (1 - Math.exp(-roll * 3)); y = o.to[1] - hop; rot = (o.kind === "can" ? 90 : 0) + dir * (o.kind === "can" ? 500 : 200) * (1 - Math.exp(-roll * 3)); }
        E.G.setAttribute("opacity", 1); E.G.setAttribute("transform", `translate(${q1(x)},${q1(y)}) rotate(${q1(rot)}) scale(${q2(s)})`);
      },
    };
    // a misstep's thing on the floor: glass shards crunching, a can kicked rolling, a board's crack, a branch snapping
    OBJ.__st49_debris = {
      make(g, o) { const E = { p: el("path", { fill: o.kind === "glass" || o.kind === "bottle" ? "#bfd7dc" : o.kind === "can" ? "#c23a2a" : "none", stroke: INK49, "stroke-width": 0.8, "stroke-linecap": "round", opacity: 0 }, g) }; return E; },
      draw(E, o, t, on) {
        if (!on) { E.p.setAttribute("opacity", 0); return; }
        const s = o.s || 1, v = t - o.t0, x = o.x, y = o.y; let d = "";
        if (o.kind === "glass" || o.kind === "bottle") { for (let i = 0; i < 6; i++) { const a = (i * 2.39) % 6.28, rr = (5 + (i % 3) * 5 + (v > 0 ? Math.min(v, 0.2) * 20 : 0)) * s; d += `M${q1(x + Math.cos(a) * rr)},${q1(y + Math.sin(a) * rr * 0.3)} l${q1(2.6 * s)},${q1(-1 * s)} l${q1(-0.8 * s)},${q1(1.8 * s)} Z `; } }
        else if (o.kind === "can") { const dir = o.dir || 1, u = v > 0 ? 1 - Math.exp(-v * 2.5) : 0, cx = x + dir * 60 * s * u; d = `M${q1(cx - 3 * s)},${q1(y - 6 * s)} L${q1(cx + 3 * s)},${q1(y - 6 * s)} L${q1(cx + 3 * s)},${q1(y)} L${q1(cx - 3 * s)},${q1(y)} Z`; E.p.setAttribute("transform", `rotate(${q1(dir * 540 * u)},${q1(cx)},${q1(y - 3 * s)})`); }
        else if (o.kind === "board" || o.kind === "branch") { d = `M${q1(x - 14 * s)},${q1(y)} L${q1(x - 3 * s)},${q1(y - (v > 0 ? 3 : 0) * s)} L${q1(x + 14 * s)},${q1(y)}`; }
        else { for (let i = 0; i < 5; i++) d += `M${q1(x + (i - 2) * 5 * s)},${q1(y)} l0.5,-1 `; }
        E.p.setAttribute("d", d); E.p.setAttribute("opacity", 1);
      },
    };
    // the camera through slats / a keyhole / a door gap: a black mask in SCREEN space (`hud`) with the opening cut out
    OBJ.__st49_pov = {
      make(g, o) { const E = { m: el("path", { fill: o.color || "#07090b", "fill-rule": "evenodd", opacity: 0 }, g), v: el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "none", stroke: "#000", "stroke-width": 140, opacity: 0 }, g) }; return E; },
      draw(E, o, t, on) {
        if (!on) { E.m.setAttribute("opacity", 0); E.v.setAttribute("opacity", 0); return; }
        const k = o.kind || "slats", fade = clamp((t - (o.at ?? 0)) / 0.3, 0, 1) * (o.until != null ? clamp((o.until - t) / 0.3, 0, 1) : 1);
        let d = "M-40,-40 L1960,-40 L1960,1120 L-40,1120 Z ";
        if (k === "slats") { const n = o.n || 6, gap = 1080 / n, open = (o.open ?? 0.42) * gap, tilt = o.tilt ?? 0; for (let i = 0; i < n; i++) { const yc = gap * (i + 0.5); d += `M-40,${q1(yc - open / 2 - tilt)} L1960,${q1(yc - open / 2 + tilt)} L1960,${q1(yc + open / 2 + tilt)} L-40,${q1(yc + open / 2 - tilt)} Z `; } }
        else if (k === "keyhole") { const cx = o.x ?? 960, cy = o.y ?? 470, r = o.r ?? 230; d += `M${q1(cx - r)},${q1(cy)} A${q1(r)},${q1(r)} 0 1 1 ${q1(cx + r)},${q1(cy)} L${q1(cx + r * 0.62)},${q1(cy + r * 2.2)} L${q1(cx - r * 0.62)},${q1(cy + r * 2.2)} Z `; }
        else { const w = (o.open ?? 0.22) * 1920, cx = o.x ?? 960; d += `M${q1(cx - w / 2)},-40 L${q1(cx + w / 2)},-40 L${q1(cx + w / 2 + 40)},1120 L${q1(cx - w / 2 + 40)},1120 Z `; }
        E.m.setAttribute("d", d); E.m.setAttribute("opacity", q3(fade * (o.alpha ?? 0.96))); E.v.setAttribute("opacity", q3(fade * 0.35));
      },
    };

    // ---------------------------------------------------------------- 10. the steps → the actors' own steps (mount pre hook: before the other passes read them)
    function expand(S) {
      const dead = () => S.list.filter(isDead);
      const nearestDead = (p, t) => { let best = null, bd = 1e9; for (const D of dead()) { const c = stAt(S, D, t); const d = Math.hypot(c.x - p[0], c.y - p[1]); if (d < bd) { bd = d; best = c; } } return best; };
      // the living first (a dead one's near_miss walks up to where the hider IS), then the dead, then the living again when one sneaks
      // (sneak_to reads the dead as they will move, near misses included); objects a pass made are dropped before it runs again
      const orig = new Map(S.list.map((A) => [A, (A.do || []).slice().sort(byT)]));
      const made = [];
      const hcK = isObj(S.shot.stage.hide_carry) ? S.shot.stage.hide_carry : {};
      const living = S.list.filter((x) => !isDead(x) && (orig.get(x).some(stealthStep) || hcK[x.key])), deadL = S.list.filter((x) => isDead(x) && orig.get(x).some(stealthStep));
      for (const A of living) one(A);
      for (const A of deadL) one(A);
      if (living.some((A) => orig.get(A).some((q) => q.sneak_to))) {
        for (const ob of made.splice(0)) { const i = S.objs.indexOf(ob); if (i >= 0) S.objs.splice(i, 1); if (ob.g.parentNode) ob.g.parentNode.removeChild(ob.g); if (ob.E && ob.E.back && ob.E.back.parentNode) ob.E.back.parentNode.removeChild(ob.E.back); }
        for (const A of living) one(A);
      }
      function one(A) {
        let src = orig.get(A);
        const hc = isObj(S.shot.stage.hide_carry) ? S.shot.stage.hide_carry[A.key] : null;
        if (hc && !src.some((q) => q.t < 0.1 && ((isObj(q.hide) && q.hide.spot) || q.play_dead || q.sneak_to))) { A.x = hc.x; A.y = hc.y; src = [{ t: 0, hide: { spot: hc.spot, at: [hc.x, hc.y], ...(hc.obj ? { obj: hc.obj } : {}), ...(hc.pose ? { pose: hc.pose } : {}), ...(hc.face != null ? { face: hc.face } : {}), snap: false, carried: true } }, ...src.filter((q) => !(q._carry && q.pose && q.t < 0.05))]; } // the carry's blend back to the shot's own pose would pull him out
        const out = [];
        const H = [], Pk = [], Bw = [], Sw = [], Nz = [];
        const nowAt = (t) => stAt(S, A, t, out.slice().sort(byT));
        const moveTime = (a, b, gait) => Math.max(0.25, dM(S, a, b) / (M_SPD[gait] || 0.7));
        for (let qi = 0; qi < src.length; qi++) {
          const q = src[qi];
          if (!stealthStep(q)) { out.push(q); if (H.length && H[H.length - 1].t1 == null && !q._carry && (q.go || q.cycle || (q.pose && !/^st_|peek|crouch/.test(poseName(q.pose))))) closeHide(H[H.length - 1], q.t); continue; }
          const rest = { ...q }; for (const k of ["hide", "noise", ...STEP_KEYS]) if (k === "hide" ? isObj(q.hide) : k === "noise" ? isObj(q.noise) : true) delete rest[k];
          if (Object.keys(rest).some((k) => k !== "t")) out.push(rest);
          const t = q.t, c = nowAt(t), here = [c.x, c.y];
          // ---- hide / play_dead
          if ((isObj(q.hide) && q.hide.spot) || q.play_dead) {
            if (H.length && H[H.length - 1].t1 == null) closeHide(H[H.length - 1], t);
            const h = q.play_dead ? { spot: "among_bodies", ...(isObj(q.play_dead) ? q.play_dead : {}) } : q.hide;
            const kind = SPOTS.has(h.spot) ? h.spot : "behind"; if (!SPOTS.has(h.spot)) warn(S, `hide: unknown spot "${h.spot}" (${A.key}) → behind`);
            let P = spotXY(S, h.at), obj = null;
            if (h.obj) { const ob = S.objs.find((x) => x.o.id === h.obj); if (ob) { obj = ob.o; if (!P) { const p = /vehicle|tractor/.test(obj.type) ? tractorAt(obj, t) : [obj.x, obj.y]; P = [p[0] + (h.dx || 0), p[1] + (h.dy || 0)]; } } else warn(S, `hide: no object "${h.obj}" (${A.key})`); }
            if (!P) P = here;
            // behind: right against the nearest cut-out / solid obstacle within 1.5 m whose span covers him, on the side away from the dead
            // (a counter only hides a crouched figure whose feet are at its foot line) — `snap: false` keeps the spot as written
            if (kind === "behind" && !obj && h.snap !== false) {
              const nd = nearestDead(P, t) || (agentsOf(S)[0] ? (() => { const b0 = agentsOf(S)[0].base(t); return { x: b0.x, y: b0.y }; })() : null);
              let best = null, bd = 1.5;
              for (const B of blockers(S)) {
                if (B.grass) continue;
                const xs = B.poly.map((p) => p[0]); if (P[0] < Math.min(...xs) + 6 || P[0] > Math.max(...xs) - 6) continue;
                const d = Math.abs(dM(S, [P[0], B.z], P)); if (d < bd) { bd = d; best = B; }
              }
              if (best) { const side = nd ? (nd.y < best.z ? 1 : -1) : P[1] >= best.z ? 1 : -1, k0 = sAt49(S, P[0], best.z); P = [P[0], best.z + side * Math.max(4, 3 * k0)]; }
            }
            // lying under something (a bed, a car, a table, prone in grass): the figure's x is its feet — shift it back so the body lies under it
            const nd0 = kind === "closet" || kind === "locker" || kind === "among_bodies" ? null : nearestDead(P, t), fH = h.face ?? (nd0 ? Math.sign(nd0.x - P[0]) || c.face || 1 : null);
            if (obj && /under_bed|under_car/.test(kind) && h.at == null) { const f0 = fH ?? c.face ?? 1, k0 = sAt49(S, P[0], P[1]); P = [P[0] - f0 * 42 * k0, P[1] - (kind === "under_car" ? 8 * k0 : 0)]; }
            // closet / locker without an object: one drawn there (unless box: false = a painted closet the plate already has)
            if ((kind === "closet" || kind === "locker") && !obj && h.box !== false) { if (h.carried) P = [h.at[0], h.at[1]]; const ob = addObj(S, { type: "hide_box", kind, x: P[0], y: P[1], color: h.color, w: h.w, h: h.h, _auto49: true }, true); made.push(ob); obj = ob.o; }
            const gait = h.gait || (/under_bed|under_car/.test(kind) ? "crawl" : "sneak");
            let ta = t;
            if (Math.hypot(P[0] - here[0], P[1] - here[1]) > 6) {
              if (obj && obj.type === "hide_box") { const front = [P[0], P[1] + 14 * sAt49(S, P[0], P[1])], d1 = moveTime(here, front, "sneak"); out.push({ t, go: { to: front, dur: d1, gait: "sneak" }, _st49: 1 }); hid(obj, "_door49", [[t + d1 - 0.45, 0], [t + d1 - 0.05, 1]]); out.push({ t: t + d1, go: { to: P, dur: 0.45, gait: "walk" }, _st49: 1 }); ta = t + d1 + 0.45; out.push({ t: ta, face: h.face ?? c.face, _st49: 1 }); obj._door49.push([ta + 0.15, 1], [ta + 0.6, 0]); }
              else { const dur = h.dur || moveTime(here, P, gait); out.push({ t, go: { to: P, dur, gait }, _st49: 1 }); ta = t + dur; }
            } else if (obj && obj.type === "hide_box") hid(obj, "_door49", h.carried ? [[0, 0]] : [[t, 0.9], [t + 0.5, 0]]);
            let pose = h.pose || SPOT_POSE[kind];
            // under a table: the tucked head must stay under the top (the furniture's height in figure units) — else he lies under it
            if (kind === "under_table" && !h.pose && obj && obj.type === "furniture") { const FUR = (W49().B46 || {}).FUR || {}, Ht = (FUR[obj.kind] || {}).H; if (Ht && heightsOf("st_tuck")[0] * 100 > Ht - 5) pose = "st_prone"; }
            out.push({ t: ta, pose, blend: h.carried ? 0 : h.blend ?? 0.35, _st49: 1 });
            if (fH != null) out.push({ t: ta, face: fH, _st49: 1 });
            if (obj && (obj.type === "hide_box" || /vehicle|tractor|furniture|bed_line/.test(obj.type))) { // drawn behind every part of it (3-D vehicles sort their parts by their own depths)
              const ob = S.objs.find((x) => x.o === obj), lz = ob && ob.E && Array.isArray(ob.E.layers) ? ob.E.layers.map((l) => l.z).filter(Number.isFinite) : [];
              out.push({ t: ta, z: Math.min(obj.z ?? obj.y, ...lz) - 1.5, _st49: 1 });
            }
            if (kind === "among_bodies") out.push({ t: ta, expr: "play_dead", blink: false, _st49: 1 });
            if (kind === "water") out.push({ t: ta, sink: { depth: 0.55, to: h.depth ?? 0.8, dur: 0.6 }, _st49: 1 }); // in to the chin (sink = the share of a standing figure under the surface)
            H.push({ t0: ta, t1: h.until ?? null, kind, enclosed: ENCLOSED.has(kind), obj: obj ? obj.id || (obj._auto49 ? "auto" : obj.type) : null, objRef: obj, x: P[0], y: P[1], pose });
          }
          // ---- sneak_to: moves while no aware dead one looks this way, freezes while one does; dash legs wait for every head to be turned away
          if (q.sneak_to) {
            if (H.length && H[H.length - 1].t1 == null) closeHide(H[H.length - 1], t);
            const sn = isObj(q.sneak_to) ? q.sneak_to : { to: q.sneak_to };
            const pts = [here, ...(sn.via || []).map((v) => spotXY(S, v)).filter(Boolean), spotXY(S, sn.to)].filter(Boolean);
            const g0 = sn.gait === "creep" || !sn.gait ? "st_creep" : sn.gait, dashes = sn.dash === true ? pts.map((_, i) => i) : Array.isArray(sn.dash) ? sn.dash : [];
            // the dead as they will be (the simulation so far: the stone thrown, a misstep heard …), with him still where he is now
            const keepDo = A.do; A.do = out.slice().sort(byT); hid(A, "_st49h", H); hid(A, "_st49p", Pk); hid(A, "_st49b", Bw); hid(A, "_st49s", Sw); hid(A, "_st49n", Nz);
            let watchers; try { watchers = watchersOf(S, sn.watch, simulate(S)); } finally { A.do = keepDo; }
            let tt = t, pos = here.slice(), frozen = false;
            for (let L = 1; L < pts.length; L++) {
              const a = pts[L - 1], b = pts[L], gait = dashes.includes(L - 1) ? "st_lowrun" : g0, len = dM(S, a, b), spd = M_SPD[gait] || 0.7, dur = Math.max(0.2, len / spd);
              if (gait === "st_lowrun") {
                let w = 0; while (w < 6 && (watchedBy(S, watchers, pos, tt, "run") || watchedBy(S, watchers, [lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.5)], tt + dur * 0.5, "run") || watchedBy(S, watchers, b, tt + dur, "run"))) { if (!frozen) { out.push({ t: tt, pose: "st_crouch", blend: 0.2, _st49: 1 }); frozen = true; } tt += 0.1; w += 0.1; }
                out.push({ t: tt, go: { to: b, dur, gait }, _st49: 1 }); tt += dur; pos = b.slice(); frozen = false; continue;
              }
              let done = 0, mv0 = null, frz = 0;
              const posAt = (u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
              while (done < len - 1e-3 && tt < t + 60) {
                const p = posAt(done / len), seen = sn.pause !== false && frz < 5 && watchedBy(S, watchers, p, tt + 0.15, gait === "crawl" || gait === "low_crawl" ? "prone" : gait === "st_creep" ? "creep" : "low");
                if (seen) { if (mv0) { out.push({ t: mv0.t, go: { to: p, dur: tt - mv0.t, gait, ease: "none" }, _st49: 1 }); mv0 = null; } if (!frozen) { out.push({ t: tt, pose: gait === "crawl" || gait === "low_crawl" ? "st_prone" : gait === "st_creep" ? "st_crouch" : "st_freeze", blend: 0.15, _st49: 1 }); frozen = true; } frz += 0.05; tt += 0.05; continue; }
                if (!mv0) { mv0 = { t: tt }; frozen = false; }
                done = Math.min(len, done + spd * 0.05); tt += 0.05;
              }
              if (frz >= 5) warn(S, `sneak_to (${A.key}): a watcher kept looking this way for 5 s — he moved on anyway (stealth-check will say if he was seen)`);
              if (mv0) out.push({ t: mv0.t, go: { to: b, dur: Math.max(0.05, tt - mv0.t), gait, ease: "none" }, _st49: 1 });
              pos = b.slice();
            }
            out.push({ t: tt, pose: sn.end || (g0 === "crawl" || g0 === "low_crawl" ? "st_prone" : "st_crouch"), blend: 0.3, _st49: 1 });
            Sw.push([t, tt + 0.05]);
          }
          // ---- misstep: the foot comes down on glass / a can / a creaking board → a noise
          if (q.misstep) {
            const ms = isObj(q.misstep) ? q.misstep : { kind: typeof q.misstep === "string" ? q.misstep : "glass" }, kind = MISS_R[ms.kind] ? ms.kind : "glass";
            if (c.moving && t < c.moving.t0 + c.moving.dur) out.push({ t, go: { to: here, dur: 0.05 }, _st49: 1 });
            const pv = c.pose || "stand", pe = c.expr;
            out.push({ t, pose: "st_misstep", blend: 0.08, expr: "scared", tremble: 0.35, _st49: 1 });
            const nd = nearestDead(here, t + 0.3); if (nd) out.push({ t: t + 0.3, look: [Math.sign(nd.x - here[0]) === (c.face || 1) ? 1.4 : -1.4, 0], _st49: 1 });
            out.push({ t: t + 0.75, pose: typeof pv === "string" && /st_|crouch|sneak/.test(pv) ? pv : "st_freeze", blend: 0.35, _st49: 1 }, { t: t + 1.6, tremble: 0, look: null, ...(pe != null ? { expr: pe } : {}), _st49: 1 });
            const s0 = sAt49(S, here[0], here[1]);
            made.push(addObj(S, { type: "__st49_debris", kind, x: here[0] + (c.face || 1) * 8 * s0, y: here[1], s: s0, t0: t, at: t - 0.01, dir: c.face || 1 }, false, "back"));
            Nz.push({ t: t + 0.02, x: here[0], y: here[1], r: (ms.r ?? MISS_R[kind]) * (kind === "board" ? 1 : surfK(S) * 0.4 + 0.6), kind: "misstep_" + kind, src: A.key, sub: kind });
          }
          // ---- distract: throw a stone / bottle / can at a spot — the arc, the clatter, the noise there
          if (q.distract) {
            const ds = isObj(q.distract) ? q.distract : { throw: "stone", to: q.distract }, kind = THROW_R[ds.throw] ? ds.throw : "stone", to = spotXY(S, ds.to);
            if (!to) warn(S, `distract (${A.key}): no target "to"`);
            else {
              const low = LOW_RE.test(poseName(c.pose)) || PRONE_RE.test(poseName(c.pose)), pv = c.pose || "stand", s0 = sAt49(S, here[0], here[1]), f = Math.sign(to[0] - here[0]) || c.face || 1;
              out.push({ t, face: f, pose: low ? "st_throw_wind" : "throw_wind", blend: 0.18, _st49: 1 }, { t: t + 0.32, pose: low ? "st_throw_release" : "throw_release", blend: 0.08, _st49: 1 }, { t: t + 0.85, pose: pv, blend: 0.35, _st49: 1 });
              // the stone / can / bottle in hand 1 from just before the wind-up until it leaves the hand
              if (ds.hand !== false) out.push({ t: Math.max(0, t - 0.25), prop: { type: kind === "stone" ? "st_stone" : kind === "can" ? "tin" : "bottle", hand: 1 }, _st49: 1 }, { t: t + 0.34, prop: c.prop ?? null, _st49: 1 });
              const from = [here[0] + f * 10 * s0, here[1] - (low ? 58 : 84) * s0], dm = dM(S, here, to), flight = clamp(0.35 + 0.09 * dm, 0.45, 1.3), t0 = t + 0.34;
              made.push(addObj(S, { type: "__st49_throw", kind, from, to, fy: here[1] + 1, t0, flight, arc: (40 + 18 * dm) * Math.min(1, s0 * 1.6 + 0.3), s: sAt49(S, to[0], to[1]) * 1.4, at: t0 - 0.01 }, true));
              Nz.push({ t: t0 + flight, x: to[0], y: to[1], r: ds.r ?? THROW_R[kind], kind: "land_" + kind, src: A.key, sub: kind, thrown: true, t0 });
            }
          }
          // ---- peek over / around / under the cover, then back to the hiding pose
          if (q.peek) {
            const pk = isObj(q.peek) ? q.peek : { dur: +q.peek || 1.2 }, dur = pk.dur ?? 1.2, how = pk.how || "over", pv = c.pose || "st_crouch";
            out.push({ t, pose: how === "around" ? "peek" : how === "under" ? "st_peek_under" : "st_peek_over", blend: 0.35, _st49: 1 }, { t: t + dur, pose: pv, blend: 0.4, _st49: 1 });
            Pk.push([t, t + dur]);
          }
          // ---- hold the breath: lips pressed, cheeks puffed, dead still; the hands shake at the end; the breath out after
          if (q.hold_breath) {
            const hb = isObj(q.hold_breath) ? q.hold_breath : { dur: +q.hold_breath || 3 }, dur = hb.dur ?? 3, pe = c.expr;
            out.push({ t, expr: "held_breath", breath: null, _st49: 1 });
            if (hb.shake !== false) out.push({ t: t + dur * 0.6, tremble: 0.25, _st49: 1 }, { t: t + dur * 0.85, tremble: 0.55, _st49: 1 });
            out.push({ t: t + dur, expr: hb.after || "scared", breath: { level: "hard", calm: 3.5 }, tremble: 0.15, _st49: 1 }, { t: t + dur + 1.6, tremble: 0, ...(pe != null ? { expr: pe } : { expr: "worried" }), _st49: 1 });
            if (hb.under) out.push({ t, sink: { depth: 0.84, to: 1.05, dur: 0.4 }, _st49: 1 }, { t: t + dur, sink: { depth: 1.05, to: 0.84, dur: 0.4 }, _st49: 1 });
            Bw.push({ t0: t, t1: t + dur, heartbeat: hb.heartbeat !== false, hush: hb.hush ?? 4 });
          }
          // ---- the dead: near_miss (walks up to the hider, stops, sniffs, turns its head, moves on), sniff, search
          if (q.near_miss && isDead(A)) {
            const nm = isObj(q.near_miss) ? q.near_miss : { target: q.near_miss }, T0 = nm.target && S.actors[nm.target];
            if (!T0) warn(S, `near_miss (${A.key}): no target "${nm.target}"`);
            else {
              const tc = stAt(S, T0, t), side = Math.sign(here[0] - tc.x) || 1, k = sAt49(S, tc.x, tc.y) / MU, stop = [tc.x + side * (nm.gap ?? 0.75) * k, tc.y + (nm.dy || 0)];
              const d1 = Math.max(0.4, dM(S, here, stop) / M_SPD.shamble), ts = t + d1, end = spotXY(S, nm.to) || [tc.x - side * 3 * k, stop[1]];
              out.push({ t, go: { to: stop, dur: d1, gait: "shamble" }, _st49: 1 }, { t: ts, pose: "z_sniff", blend: 0.3, _st49: 1 }, { t: ts + 0.7, pose: "z_sniff_low", blend: 0.35, look: [1.2, 0.4], _st49: 1 },
                { t: ts + 1.5, face: side, pose: "z_listen", look: [0.8, 0], blend: 0.3, _st49: 1 }, { t: ts + 2.2, face: -side, look: null, pose: "z_stand", blend: 0.3, _st49: 1 },
                { t: ts + 2.4, go: { to: end, dur: Math.max(0.6, dM(S, stop, end) / M_SPD.shamble), gait: "shamble" }, _st49: 1 });
              hid(A, "_st49nm", [t, ts + 2.4, nm.target]);
            }
          }
          if (q.sniff && isDead(A)) { const sf = isObj(q.sniff) ? q.sniff : { dur: +q.sniff || 1.4 }; out.push({ t, pose: sf.low ? "z_sniff_low" : "z_sniff", blend: 0.3, _st49: 1 }, { t: t + (sf.dur ?? 1.4), pose: "z_stand", blend: 0.35, _st49: 1 }); }
          if (q.search && isDead(A)) { const se = isObj(q.search) ? q.search : { dur: +q.search || 2 }, n = Math.max(1, Math.round((se.dur ?? 2) / 0.7)); for (let i = 0; i < n; i++) out.push({ t: t + i * 0.7, face: i % 2 ? -(c.face || 1) : c.face || 1, pose: i % 2 ? "z_listen" : "z_sniff", blend: 0.25, look: [i % 2 ? 1.2 : -0.6, 0], _st49: 1 }); out.push({ t: t + n * 0.7, pose: "z_stand", look: null, _st49: 1 }); }
          if (isObj(q.noise)) { /* kept for the noise collector: the original step stays in the plan list read by collectNoises */ out.push({ t, noise: q.noise, _st49: 1 }); }
        }
        if (H.length && H[H.length - 1].t1 == null) H[H.length - 1].t1 = 1e9;
        A.do = out.sort(byT);
        hid(A, "_st49h", H); hid(A, "_st49p", Pk); hid(A, "_st49b", Bw); hid(A, "_st49s", Sw); hid(A, "_st49n", Nz);
        // leaving a closet / locker: its door opens, the hider steps out, the draw depth goes back to the feet
        for (const w of H) if (w.objRef && w.objRef.type === "hide_box" && w.t1 < 1e8) { (w.objRef._door49 || hid(w.objRef, "_door49", [])).push([w.t1 - 0.35, 0], [w.t1, 1], [w.t1 + 1.1, 1], [w.t1 + 1.6, 0]); A.do.push({ t: w.t1 + 0.9, z: null, _st49: 1 }); A.do.sort(byT); }
      }
      function closeHide(h, t) { h.t1 = t; }
    }
    // the aware dead as watchers for sneak_to (their planned position, facing and glances; no reaction yet — that is the simulation's)
    function watchersOf(S, keys, R) {
      return R.agents.filter((g) => !keys || keys.includes(g.key) || keys.includes(g.id)).map((g) => ({ id: g.id, cfg: g.cfg, track: g.track.slice() }));
    }
    function watchedBy(S, ws, p, t, how) {
      const hk = heightsOf(how === "prone" ? "st_prone" : how === "run" ? "@st_lowrun" : how === "creep" ? "@st_creep" : "@sneak"), tg = { x: p[0], y: p[1], headK: hk[0], hipK: hk[1] };
      for (const g of ws) {
        const q = g.track[clamp(Math.round(t / DT49), 0, g.track.length - 1)];
        if (!q || q.mode === "off" || q.mode === "spot" || q.mode === "charge") continue;
        const b = { x: q.x, y: q.y }, fv = q.lb ? [-(q.face || 1), 0] : q.view === "back" ? [0, 1] : q.view === "front" ? [0, -1] : [q.face || 1, 0];
        const d = dM(S, [b.x, b.y], p); if (d > (g.cfg.sight ?? 9) * (1 - 0.6 * darkOf(S))) continue;
        const a = flo(S, b.x, b.y), c = flo(S, p[0], p[1]), v = [c[0] - a[0], c[1] - a[1]], L = Math.hypot(v[0], v[1]) || 1;
        if ((v[0] * fv[0] + v[1] * fv[1]) / L < 0.2) continue;
        if (losClear(S, [b.x, b.y], 0.88, tg) < 0.5) continue;
        return true;
      }
      return false;
    }

    // ---------------------------------------------------------------- 11. hooks
    HOOKS.onMount("stealth49", {
      pre(S) {
        for (const ob of S.objs) if ((ob.o.type === "hide_box" || ob.o.type === "tall_grass") && !ob.sortable && ob.o.layer !== "back") { if (ob.g.parentNode) ob.g.parentNode.removeChild(ob.g); ob.sortable = true; }
        if (!active(S)) return;
        expand(S);
        const pm = S.shot.stage.pov_mask; if (pm) for (const w of Array.isArray(pm) ? pm : [pm]) if (isObj(w)) { const ob = addObj(S, { type: "__st49_pov", ...w, hud: true, at: w.at ?? 0 }, false, "front"); }
      },
      post(S) {
        if (!active(S)) return;
        const R = simulate(S);
        for (const g of R.agents) if (g.kind === "actor") compileActor(S, g);
        hookCrowds(S, R.agents);
        hid(S, "_st49", R);
      },
    });
    // the held breath's puffed cheeks (in the head group, turning with the head)
    HOOKS.onFrame("stealth49_cheeks", (S, t) => {
      if (!S._st49on) return;
      for (const A of S.list) {
        const W = A._st49b; if (!W || !W.length || !A.F || !A.F.face) continue;
        const on = W.some((w) => t >= w.t0 + 0.15 && t < w.t1);
        if (!A.F._ck49) { if (!on) continue; A.F._ck49 = el("path", { fill: "none", stroke: INK49, "stroke-width": 0.8, "stroke-linecap": "round" }, A.F.face); }
        const front = A.F.view === "front";
        A.F._ck49.setAttribute("d", on ? (front ? "M-6.4,2.2 Q-8.4,4 -6.2,6 M6.4,2.2 Q8.4,4 6.2,6 M-1.6,5.6 L1.6,5.6" : "M5.6,1.6 Q8.6,3.6 6.2,6.6 M2.6,5.6 L5.2,5.4") : "");
      }
    }, 40);

    // ---------------------------------------------------------------- 12. for the tools
    const at49 = (S, t) => clamp(Math.round(t / DT49), 0, Math.max(0, ((S._st49 && S._st49.N) || 1) - 1));
    const STEALTH = {
      on: (S) => !!S._st49on,
      report: (S) => S._st49 || null,
      warn: (S) => S._st49warn || [],
      // the living actor `key` at shot time t: its stealth mode (hide / play_dead / sneak / still / open), whether a dead one has spotted it
      // by then, which aware dead see it now (in the cone with a clear line), whether it is hidden from them
      heroAt(S, key, t) {
        const R = S._st49; if (!R || !R.T[key]) return null;
        const i = at49(S, t), q = R.T[key][i], sn = R.seen[key];
        if (!q) return { mode: "off", spotted: false, seenBy: [], hidden: true };
        const spotted = sn.spotT != null && t >= sn.spotT;
        return { mode: q.mode, spotted, spottedBy: spotted ? sn.spottedBy : null, seenBy: sn.seenBy[i] || [], vis: sn.vis[i] || 0, near: sn.near[i] ?? null, hidden: q.mode === "hide" || q.mode === "play_dead", V: q.V, hide: q.hide ? q.hide.kind : null, hold: q.hold };
      },
      // the aware dead one `id` ("a:<key>" | "c<ci>:<mi>") at shot time t: its state + position
      deadAt(S, id, t) { const R = S._st49; if (!R) return null; const g = R.agents.find((x) => x.id === id || x.key === id); if (!g) return null; const q = g.track[at49(S, t)]; return q ? { mode: q.mode, x: q.x, y: q.y, face: q.face, aware: true } : null; },
      awareIds: (S) => (S._st49 ? S._st49.agents.map((g) => g.id) : []),
      // engine events for foley.mjs: throws, landings, missteps, sniffs, growls, snarls, the held breath (heartbeat + hush windows + the breath out)
      events(S) {
        const R = S._st49; if (!R) return [];
        const out = [];
        for (const A of S.list) {
          for (const n of A._st49n || []) { if (n.thrown) out.push({ t: n.t0, kind: "throw", key: A.key, sub: n.sub, x: n.x, y: n.y }); out.push({ t: n.t, kind: n.thrown ? "land" : "misstep", key: A.key, sub: n.sub, x: n.x, y: n.y }); }
          for (const w of A._st49b || []) { out.push({ t: w.t0, kind: "hold", key: A.key, dur: w.t1 - w.t0, hush: w.hush }); if (w.heartbeat) for (let t = w.t0 + 0.3; t < w.t1 - 0.5; t += 2.8) out.push({ t, kind: "heartbeat", key: A.key }); out.push({ t: w.t1, kind: "breath_out", key: A.key }); }
        }
        for (const g of R.agents) for (const e of g.ev) {
          const q = g.track[at49(S, e.t)] || {};
          if (e.kind === "hear" && (g.kind === "actor" || ((hash(g.id) % 3) === 0))) out.push({ t: e.t + 0.15, kind: "growl", key: g.id, x: q.x, y: q.y });
          else if (e.kind === "sniff" || e.kind === "suspect") out.push({ t: e.t + 0.1, kind: "sniff", key: g.id, x: q.x, y: q.y });
          else if (e.kind === "spot") out.push({ t: e.t + 0.05, kind: "snarl", key: g.id, x: q.x, y: q.y });
        }
        for (const A of S.list) { const nm = A._st49nm; if (nm) { const c = stAt(S, A, nm[0] + 1.2); out.push({ t: nm[1] - 1.2, kind: "sniff", key: A.key, x: c.x, y: c.y }); } }
        return out.sort(byT);
      },
      // hush windows (shot time) for the ambience duck: the held breaths
      hush: (S) => S.list.flatMap((A) => (A._st49b || []).map((w) => ({ t0: w.t0, t1: w.t1, db: w.hush ?? 4, key: A.key }))),
      hides: (S) => S.list.flatMap((A) => (A._st49h || []).map((w) => ({ key: A.key, t0: w.t0, t1: w.t1, kind: w.kind, obj: w.obj, x: w.x, y: w.y, pose: w.pose }))),
      covered: (S, x, y, headK, hipK) => coveredAt(S, x, y, headK, hipK),
      los: (S, P, eyeK, T) => losClear(S, P, eyeK, T), blockers: (S) => blockers(S),
      scale: (S, x, y) => sAt49(S, x, y), distM: (S, a, b) => dM(S, a, b),
      NOISE_R, STEP_R, SURF_K,
    };
    window.H2Stage.STEALTH = STEALTH;
  }
