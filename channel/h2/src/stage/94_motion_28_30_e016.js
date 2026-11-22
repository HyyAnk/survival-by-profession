  // ---- motion 28 pass: FEELINGS (stage, 2026-11-21, owner: "the quiet scenes stand still and tell the story") — gated: cast / stage
  // motion ≥ 28. Actor field / step `feel: "fear" | "grief" | "relief" | "tense" | "anger" | "shock" | null | { name, k? (0–1, 1),
  // blend? (0.6 s), expr? (false = keep the face), breath? (false = keep the breath), arms? (false = keep the arms) }` — from t the body
  // carries the feeling ON TOP of whatever pose it holds (standing, seated, walking, holding a tool), cross-fading over `blend`:
  //   fear   hunched forward, head sunk into the shoulders, a fine tremble in the hands, eyes darting about, quick shallow breath,
  //          more blinks, idle hands drawn up to the chest; face scared (walks hunched: motion 4 mood walk)
  //   grief  slumped, head hanging, idle arms hanging, a sob hitch in the shoulders every few seconds, slow breath, eyes down; face sad
  //          (`cry: true` or k > 1: crying, tears)
  //   relief one long breath out on t (head back, the shoulders drop), then loosened, a slow calm breath; face relieved
  //   tense  braced a little forward, very slow held breath, the faintest tremble; face determined (eyes narrowed)
  //   anger  a jolt forward on t, chest out, head down a touch, fists at the sides (idle), hard nostril breath; face determined
  //   shock  recoils on t (upper body thrown back, ≈ 0.8 s), breath held 1.2 s, then quick shallow breath; face terrified → scared
  // Pre-mount: `feel` → expr steps + motion-23 breath steps (explicit expr / breath steps written later still win); per frame: the
  // posture / tremble / takes (actorJoints wrapper, side view; front / back: tremble + head) and the eyes (darts, blinks).
  // Seek-safe (pure functions of t). Not on zombies. Guide: everyday-acting.md "Motion 28".
  let m28Face = null;
  {
    const M28c = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 28); };
    const HID28 = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const sm28 = (u) => u * u * (3 - 2 * u), cl28 = (v, a, b) => Math.max(a, Math.min(b, v)), D2R28 = Math.PI / 180;
    // lean (deg, + forward), head (deg, + down), hunch (units the head sinks toward the shoulders), trem (hand tremble, units),
    // arms: idle-arm shape, gaze: "dart" | [x, y], expr, breath (motion-23 breath cfg), take: a one-off move on t
    const FEEL28 = {
      fear: { lean: 7, head: 5, hunch: 1.7, trem: 0.55, arms: "chest", gaze: "dart", expr: "scared", breath: { level: "light", rate: 0.85, mouth: 0.25 }, blinks: 1.3, take: "startle" },
      grief: { lean: 12, head: 17, hunch: 0.7, trem: 0, arms: "hang", gaze: [0.2, 0.9], expr: "sad", exprHi: "crying", breath: { level: "light", rate: 0.28 }, sob: 2.6 },
      relief: { lean: -2, head: -3, hunch: -0.9, trem: 0, arms: null, expr: "relieved", breath: { level: "hard", calm: 2.6, mouth: 0.55 }, take: "exhale" },
      tense: { lean: 4, head: 2, hunch: 0.9, trem: 0.14, arms: null, expr: "determined", breath: { level: "light", rate: 0.2 }, blinks: 0.5 },
      anger: { lean: -3, head: 4, hunch: 0.4, trem: 0.22, arms: "fists", expr: "determined", breath: { level: "hard", rate: 0.6, mouth: false }, take: "jolt" },
      shock: { lean: -4, head: -4, hunch: 1.3, trem: 0.32, arms: "chest", gaze: [1.1, -0.1], expr: "terrified", expr2: [1.2, "scared"], breath: "held", take: "recoil" },
    };
    const IDLE28 = new Set(["stand", "stand_relaxed", "stand_wait", "stand_idle", "idle", "wait", "listen", "stand_still", "sit_chair", "sit", "sit_bench", "sit_floor", "kneel"]);
    const norm28 = (v) => { if (v == null || v === false) return null; const o = typeof v === "string" ? { name: v } : v; return FEEL28[o.name] ? { blend: 0.6, k: 1, ...o, k: cl28(o.k ?? 1, 0, 1.5) } : null; };
    const MINE28 = (q) => q.feel !== undefined;
    function pre28(S) {
      const sst = S.shot.stage || {}, on = HID28(S, "m28", M28c() || !!(sst && sst.motion >= 28)), warn = (S._m23warn ||= []);
      if (!on) { for (const A of S.list) if (A.feel !== undefined || (A.do || []).some(MINE28)) warn.push(`${A.key}: feel needs motion 28 (h2/cast.json motion ≥ 28 or stage.motion: 28) — ignored`); return; }
      for (const A of S.list) {
        if ((A.feel === undefined && !(A.do || []).some(MINE28)) || A.spec.kind === "zombie" || A.spec.kind === "animal") continue;
        const F = [], add = [], keep = [];
        const push = (t, v) => {
          const c = norm28(v); F.push([t, c]);
          if (!c) { add.push({ t, _feelOff: true }); return; }
          const D = FEEL28[c.name];
          if (c.expr !== false) { add.push({ t, expr: (c.cry || c.k > 1) && D.exprHi ? D.exprHi : D.expr }); if (D.expr2) add.push({ t: +(t + D.expr2[0]).toFixed(4), expr: D.expr2[1] }); }
          if (c.breath !== false && D.breath) { if (D.breath === "held") add.push({ t, breath: null }, { t: +(t + 1.2).toFixed(4), breath: { level: "light", rate: 0.9, mouth: 0.4 } }); else add.push({ t, breath: { ...D.breath } }); }
        };
        if (A.feel !== undefined) push(0, A.feel);
        for (const q of A.do || []) { if (!MINE28(q)) { keep.push(q); continue; } const { feel, ...rest } = q; if (Object.keys(rest).length > 1) keep.push(rest); push(q.t, feel); }
        // a feeling that ends (feel: null) hands the breath back to calm and the face to what it was before the first feel
        const out = []; for (const q of add) { if (!q._feelOff) { out.push(q); continue; } out.push({ t: q.t, breath: null }); }
        // explicit expr / breath steps the planner wrote at the SAME time win over the feel's
        const exp = new Set(keep.filter((q) => q.expr !== undefined).map((q) => q.t)), br = new Set(keep.filter((q) => q.breath !== undefined || q.tired !== undefined).map((q) => q.t));
        A.do = [...keep, ...out.filter((q) => !(q.expr !== undefined && exp.has(q.t)) && !(q.breath !== undefined && br.has(q.t)))].sort((a, b) => a.t - b.t);
        F.sort((a, b) => a[0] - b[0]);
        HID28(A, "_m28", { F, h: (hash(String(A.spec && A.spec.id) + A.key + ":28") % 997) / 997 });
      }
    }
    const bump = (x, a, b, c) => (x <= a || x >= c ? 0 : x < b ? sm28((x - a) / (b - a)) : 1 - sm28((x - b) / (c - b)));
    // one feeling's offsets at tau seconds after it began
    function offs28(c, tau, h, t) {
      const D = FEEL28[c.name], k = c.k; if (!D) return null;
      const o = { lean: D.lean * k, head: D.head * k, hunch: D.hunch * k, trem: D.trem * k, arms: c.arms === false ? null : D.arms, armK: k };
      if (D.take === "startle") { const b = bump(tau, 0, 0.1, 0.45); o.lean -= 9 * b * k; o.head -= 6 * b * k; o.hunch += 1.2 * b * k; }
      if (D.take === "exhale") { const b = bump(tau, 0.05, 0.55, 1.5); o.lean -= 5 * b * k; o.head -= 13 * b * k; o.hunch -= 1.4 * b * k; const d = bump(tau, 1.0, 1.6, 2.6); o.lean += 3 * d * k; o.head += 6 * d * k; }
      if (D.take === "jolt") { const b = bump(tau, 0, 0.09, 0.35); o.lean += 9 * b * k; o.head += 3 * b * k; }
      if (D.take === "recoil") { const u = tau < 0.1 ? sm28(tau / 0.1) : tau < 0.8 ? 1 : 1 - sm28(cl28((tau - 0.8) / 0.8, 0, 1)); o.lean -= 11 * u * k; o.head -= 9 * u * k; o.hunch += 0.8 * u * k; }
      if (D.sob) { const per = D.sob + 0.7 * h, x = ((t + h * 5) % per) / per * per; const s = bump(x, 0, 0.08, 0.22) + 0.7 * bump(x, 0.26, 0.33, 0.5); o.hunch += 1.1 * s * k; o.head += 4 * s * k; o.lean += 2 * s * k; }
      return o;
    }
    function now28(A, t) {
      const P = A._m28; if (!P || !P.F.length) return null;
      let i = -1; for (let j = 0; j < P.F.length; j++) if (P.F[j][0] <= t + 1e-9) i = j;
      if (i < 0) return null;
      const [t1, c1] = P.F[i], u = sm28(cl28((t - t1) / Math.max(0.05, (c1 && c1.blend) || 0.6), 0, 1));
      const b = c1 ? offs28(c1, t - t1, P.h, t) : null, pv = i > 0 && u < 1 ? P.F[i - 1] : null, a = pv && pv[1] ? offs28(pv[1], t - pv[0], P.h, t) : null;
      if (!a && !b) return null;
      const z = { lean: 0, head: 0, hunch: 0, trem: 0, arms: null, armK: 0 }, A0 = a || z, B0 = b || z, mx = (key) => A0[key] * (1 - u) + B0[key] * u;
      return { lean: mx("lean"), head: mx("head"), hunch: mx("hunch"), trem: mx("trem"), armsA: A0.arms, armsB: B0.arms, wA: A0.armK * (1 - u), wB: B0.armK * u, c: c1 || (pv && pv[1]), u };
    }
    const rot28 = (p, c, deg) => { const r = deg * D2R28, cs = Math.cos(r), sn = Math.sin(r); return [c[0] + (p[0] - c[0]) * cs - (p[1] - c[1]) * sn, c[1] + (p[0] - c[0]) * sn + (p[1] - c[1]) * cs]; };
    const jit = (t, s, f) => 0.55 * Math.sin(2 * Math.PI * f * t + s) + 0.3 * Math.sin(2 * Math.PI * f * 1.63 * t + 2.1 * s) + 0.15 * Math.sin(2 * Math.PI * f * 2.71 * t + 0.7 * s);
    function armT28(mode, J) { // idle-arm targets (figure units, facing +x): [hand 0, hand 1], elbow side
      const s = J.sh, h = J.hip;
      if (mode === "chest") return { H: [[s[0] + 5.5, s[1] + 10], [s[0] + 8, s[1] + 7.5]], el: "down" };
      if (mode === "hang") return { H: [[h[0] + 1.5, h[1] + 1], [h[0] + 3.5, h[1] + 0.5]], el: "back" };
      if (mode === "fists") return { H: [[h[0] + 4, h[1] - 6], [h[0] + 6.5, h[1] - 5]], el: "back" };
      return null;
    }
    function feelJ28(A, st, t, J) {
      const f = now28(A, t); if (!f) return J;
      const sp = [J.neck[0] - J.hip[0], J.neck[1] - J.hip[1]], sl = Math.hypot(sp[0], sp[1]) || 1, tilt = Math.abs(Math.atan2(sp[0], -sp[1]) / D2R28);
      if (tilt > 60) return J; // lying / folded: the feeling reads in the face only
      const side = !J.view || J.view === "side", walk = !!st.moving, k = walk ? 0.5 : 1, h = A._m28.h;
      const o = { ...J, neck: J.neck.slice(), sh: J.sh.slice(), head: { ...J.head, c: J.head.c.slice() }, elbow: J.elbow.map((e) => e.slice()), hand: J.hand.map((q) => q.slice()) };
      const ux = sp[0] / sl, uy = sp[1] / sl;
      if (side) {
        const deg = f.lean * k, mv = (p) => rot28(p, J.hip, deg);
        o.neck = mv(J.neck); o.sh = mv(J.sh); o.head.c = mv(J.head.c);
        for (let i = 0; i < 2; i++) { o.elbow[i] = mv(J.elbow[i]); o.hand[i] = mv(J.hand[i]); }
        o.head.ang = J.head.ang + deg + f.head * k;
      }
      // the head sinks into / rises out of the shoulders; the shoulders lift a little with it
      o.head.c = [o.head.c[0] - ux * f.hunch * k, o.head.c[1] - uy * f.hunch * k];
      { const r = 0.35 * f.hunch * k; o.sh = [o.sh[0] + ux * r, o.sh[1] + uy * r]; o.neck = [o.neck[0] + ux * r, o.neck[1] + uy * r]; for (let i = 0; i < 2; i++) { o.elbow[i] = [o.elbow[i][0] + ux * r, o.elbow[i][1] + uy * r]; o.hand[i] = [o.hand[i][0] + ux * r, o.hand[i][1] + uy * r]; } }
      // idle arms drawn into the feeling's shape (only a free, still, resting figure that is not talking: never a held tool / grip)
      const pn = typeof st.pose === "string" ? st.pose : st.pose == null ? "stand" : null;
      const free = side && !walk && !st.cyc && pn && IDLE28.has(pn) && !st.prop && !st.hands && !st.grip && !(st.say && t >= st.say[0] && t <= st.say[1]);
      if (free) for (const [mode, w] of [[f.armsA, f.wA], [f.armsB, f.wB]]) {
        const T = mode && w > 0.01 ? armT28(mode, o) : null; if (!T) continue;
        for (let i = 0; i < 2; i++) {
          const tgt = [o.hand[i][0] + (T.H[i][0] - o.hand[i][0]) * Math.min(1, w), o.hand[i][1] + (T.H[i][1] - o.hand[i][1]) * Math.min(1, w)];
          const e = H.ik(o.sh, tgt, H.L.upper, H.L.lower, T.el); o.elbow[i] = e[0]; o.hand[i] = tgt;
        }
      }
      if (f.trem > 0.01) for (let i = 0; i < 2; i++) { const s = h * 40 + i * 3.3; o.hand[i] = [o.hand[i][0] + f.trem * jit(t, s, 9.5), o.hand[i][1] + f.trem * 0.8 * jit(t, s + 1.7, 11.2)]; o.head.c = i ? [o.head.c[0] + 0.3 * f.trem * jit(t, h * 30 + 5, 7.1), o.head.c[1]] : o.head.c; }
      if (J.finger) o.finger = J.finger;
      return o;
    }
    HOOKS.onJoints("m28_feel", (A, st, t, depth, J) => { if (!A || !A._m28 || depth || !st || !J || !J.neck || st._m20J || (st.down && t >= st.down.t0) || (st.rise && t >= st.rise.t0 && t < st.rise.t0 + st.rise.dur) || st.haulJ || st.emP != null || st.woP != null || st.cut) return J; return feelJ28(A, st, t, J); });
    // the eyes: fear darts them about (a new place every 0.45–0.9 s), grief looks down, more / fewer blinks
    m28Face = function (A, cur, t, exprOver) {
      const f = now28(A, t); if (!f || !f.c) return null;
      const D = FEEL28[f.c.name], P = A._m28, out = {};
      if (!(exprOver && exprOver.gaze) && !cur.look) {
        if (D.gaze === "dart") { const per = 0.45 + 0.45 * P.h, n = Math.floor((t + P.h * 3) / per), r = (hash(`${A.key}:d:${n}`) % 1000) / 1000, r2 = (hash(`${A.key}:e:${n}`) % 1000) / 1000; out.gaze = [r < 0.55 ? 1.1 : -1.0, -0.3 + 0.6 * r2]; }
        else if (Array.isArray(D.gaze)) out.gaze = D.gaze;
      }
      if (D.blinks) { const per = 3.2 / D.blinks, x = (t + P.h * 7) % per; if (x < 0.14) out.blinkNow = Math.sin(Math.PI * x / 0.14); }
      return Object.keys(out).length ? Object.assign({}, exprOver || {}, out) : null;
    };
    HOOKS.onMount("m28_feelings", { pre: pre28 });
  }
  // ---- motion 28 pass: feelings END (stage)
  // ---- motion 29 pass: LIGHT, AIR, SUSPENSE, TWO PEOPLE (stage, 2026-11-21, owner: "go on with the medium-priority package") — gated:
  // cast / stage motion ≥ 29 (h2-init writes 29). Guides: everyday-acting.md "Motion 29: two people", camera-depth.md "Light on the
  // figures" / "Air (motes)" / "Suspense: notice, under_door". Demo _demo/m29_gen.mjs, regress m29_check.
  //  1. LIGHT ON THE FIGURES (automatic): every figure near a light gets a coloured rim on the side facing it (a stroke of the body line
  //     under the black one, nudged toward the light), its head lit on that side (a radial wash) and its floor shadow thrown away from it.
  //     Lights: stage.lights [{ x, y | follow: key, from?: "head"|"hand"|"chest", color?, reach? (px, 420), k? (0–1.5, 1), flicker?, on?,
  //     keys?: [[t, k]] }] + found ones: glow objects, bonfire, explosion, gunfire (the muzzle flash), burning actors, a fire_torch in a
  //     hand. `stage.lights: false` = none (the found ones too); `lights: { auto: false, list: [...] }` = only the list.
  //  2. AIR: object `motes { kind: "dust" | "ash" | "paper" | "moths" | "pollen" | "leaves", area? [x0,y0,x1,y1] | light? { x, y, r } |
  //     glow: <id>, n?, wind? (px/s), color?, size?, at?, until? }` (front, seek-safe). Auto: a warm lamp `glow` (r ≥ 30) gets a few dust
  //     motes turning in its light (`stage.motes: false` = none).
  //  3. SUSPENSE (owner 2026-11-22: the focus pull `stage.focus` is removed — validate flags it, the engine ignores it). Step `notice:
  //     "<key>" | { of, feel? ("shock"), then? ("fear"), sting? (true) }` — the head turns to it (back over the shoulder if it is
  //     behind), the startle take, then the feeling (h2-merge adds a `suspense-sting` SFX). Object `under_door { door | line, color?,
  //     at?, until?, steps: [{ at, dur? (2.4), dir? (1), stop? }] }` — light leaking under a painted door, feet shadows crossing it.
  //  4. TWO PEOPLE (steps on one of them; the other's steps are written for it): `embrace: { with, dur? (2.4), pats? (true), rock?
  //     (true) }` · `help_up: { target, dur? (1.6) }` · `shoulder: { to, dur?, squeeze? (true) }` · `tend: { target, at? ("arm" |
  //     "leg" | "head" | "side"), dur? (3), bandage? (true) }` — the one who acts walks in first when it stands too far.
  let H2_M29 = null;
  {
    const M29c = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 29); };
    const on29 = (S) => M29c() || !!(S && S.shot && S.shot.stage && S.shot.stage.motion >= 29);
    const HID29 = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const sm = (u) => u * u * (3 - 2 * u), cl = (v, a, b) => Math.max(a, Math.min(b, v)), D2 = Math.PI / 180;
    const hexRGB = (c) => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ""); if (!m) return [255, 200, 140]; const v = parseInt(m[1], 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
    const lum = (c) => { const [r, g, b] = hexRGB(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
    const onAt = (o, t) => t >= (o.at ?? 0) - (o.lead ?? 0) && (o.until == null || t < o.until) && (!o.on || o.on.some(([a, b]) => t >= a && t < b));
    const flick = (t, s) => 0.8 + 0.1 * Math.sin(t * 17.3 + s) + 0.06 * Math.sin(t * 31.7 + 2 * s) + 0.04 * Math.sin(t * 7.1 + 3 * s);

    // ================================================================ 4. two people (pre-mount: steps for both)
    POSE.m29_reach_low = POSE.m29_reach_low || (() => ({ lean: 34, bob: 6, ht: 6, legs: [{ a: 22, k: 22 }, { a: -14, k: 10 }], arms: [{ a: 30, e: 20 }, { ik: [24, -30], elbow: "down" }] }));
    POSE.m29_pull = POSE.m29_pull || (() => ({ lean: -14, bob: 4, ht: -2, legs: [{ a: 26, k: 10 }, { a: -10, k: 18 }], arms: [{ a: 10, e: 30 }, { ik: [22, -44], elbow: "down" }] }));
    POSE.m29_tend_stand = POSE.m29_tend_stand || (() => ({ lean: 14, ht: 8, legs: [{ a: 8, k: 4 }, { a: -6, k: 2 }], arms: [{ ik: [18, -62], elbow: "down" }, { ik: [20, -60], elbow: "down" }] }));
    const MINE29 = (q) => q.embrace !== undefined || q.help_up !== undefined || q.shoulder !== undefined || q.tend !== undefined || q.notice !== undefined;
    const LOW29 = /^(lie_|sit_|kneel|crouch|all_fours|hug_knees|sleep|cower|z_prone|cradled|lie)/;
    function poseAt29(A, t) { let p = A.pose ?? "stand"; for (const q of A.do || []) { if (q.t > t + 1e-6) break; if (q.pose !== undefined) p = q.pose; } return typeof p === "string" ? p : ""; }
    function addTo(B, steps) { B.do = [...(B.do || []), ...steps].sort((a, b) => a.t - b.t); }
    // walk A up to stand `gap` px from B's spot (facing it) before t; returns the time it arrives
    function approach(S, A, B, t, gapU, out) {
      const [ax, ay] = posBefore(A, t), [bx, by] = posBefore(B, t), hs = scaleAt(S.plate, by) * (A.spec.height || 1), dir = Math.sign(bx - ax) || A.face || 1;
      const want = [bx - dir * gapU * hs, by], dist = Math.hypot(want[0] - ax, want[1] - ay);
      if (dist <= 4 * hs) { out.push({ t, face: dir }); return { t0: t, dir, at: [ax, ay], hs, walked: false, front: ay > by + 0.5 || (Math.abs(ay - by) <= 0.5 && S.list.indexOf(A) > S.list.indexOf(B)) }; }
      const d = Math.max(0.4, dist / ((SPEED.walk || 95) * scaleAt(S.plate, by))), to = [Math.round(want[0]), Math.round(want[1] + 1.5)];
      out.push({ t, go: { to, dur: d, gait: "walk" } }, { t: t + d, face: dir });
      return { t0: t + d, dir, at: to, hs, walked: true, front: true };
    }
    function pre29(S) {
      const warn = (S._m23warn ||= []), on = HID29(S, "m29", on29(S));
      if (!on) { for (const A of S.list) if ((A.do || []).some(MINE29)) warn.push(`${A.key}: embrace / help_up / shoulder / tend / notice need motion 29 — ignored`); return; }
      for (const A of S.list) {
        if (!(A.do || []).some(MINE29)) continue;
        const keep = [], add = [], L = (A._m29L ||= HID29(A, "_m29L", { sway: [], pats: [], wrap: [] }));
        for (const q of A.do) {
          if (!MINE29(q)) { keep.push(q); continue; }
          const { embrace, help_up, shoulder, tend, notice, ...rest } = q; if (Object.keys(rest).length > 1) keep.push(rest);
          if (embrace !== undefined && embrace) {
            const E = typeof embrace === "string" ? { with: embrace } : embrace, B = S.actors[E.with]; if (!B || B === A) { warn.push(`${A.key}: embrace with "${E.with}" — no such actor`); continue; }
            const ap = approach(S, A, B, q.t, E.gap ?? 18, add), { t0, dir } = ap, dur = E.dur ?? 2.4, t1 = t0 + dur;
            add.push({ t: t0, pose: "hug", blend: 0.35 }, { t: t0 + 0.12, grip: { actor: B.key, at: "back", hand: "both", spread: 11, blend: 0.3 } }, { t: t1, grip: null }, { t: t1, pose: "stand", blend: 0.5 });
            addTo(B, [{ t: t0 - 0.05, face: -dir }, { t: t0, pose: "hug", blend: 0.35 }, { t: t0 + 0.18, grip: { actor: A.key, at: "back", hand: "both", spread: 9, blend: 0.3 } }, { t: t1 + 0.05, grip: null }, { t: t1 + 0.05, pose: "stand", blend: 0.5 }]);
            const LB = (B._m29L ||= HID29(B, "_m29L", { sway: [], pats: [], wrap: [] }));
            if (E.rock !== false) { L.sway.push([t0 + 0.35, t1, 2.6, 0.42]); LB.sway.push([t0 + 0.35, t1, 2.6, 0.42]); }
            if (E.pats !== false && dur > 1.4) L.pats.push([t0 + 0.7, t1 - 0.3, 1, 2.4, 2.2]);
            (ap.front ? L : LB).rest = [...((ap.front ? L : LB).rest || []), [t0 + 0.25, t1, 24]]; (ap.front ? LB : L).rest = [...((ap.front ? LB : L).rest || []), [t0 + 0.25, t1, -7]];
          }
          if (help_up !== undefined && help_up) {
            const E = typeof help_up === "string" ? { target: help_up } : help_up, B = S.actors[E.target]; if (!B || B === A) { warn.push(`${A.key}: help_up target "${E.target}" — no such actor`); continue; }
            const ap = approach(S, A, B, q.t, E.gap ?? 24, add), { t0, dir } = ap, d = E.dur ?? 1.6, k = d / 1.6, lying = /^lie|sleep|z_prone/.test(poseAt29(B, t0));
            add.push({ t: t0, pose: "m29_reach_low", blend: 0.4 * k }, { t: t0 + 0.75 * k, pose: "m29_pull", blend: 0.35 * k }, { t: t0 + 1.25 * k, pose: "stand", blend: 0.4 * k });
            if (E.back !== false) add.push({ t: +(t0 + 1.45 * k).toFixed(4), go: { to: [Math.round(ap.at[0] - dir * 9 * ap.hs), Math.round(ap.at[1])], dur: 0.5, gait: "walk", face: dir } }); // half a pace back, still facing
            const bs = [{ t: t0 - 0.05, face: -dir }];
            let tb = t0 + 0.3 * k;
            if (lying) { bs.push({ t: t0, pose: "sit_floor", blend: 0.45 * k }); tb += 0.25 * k; }
            bs.push({ t: tb, grip: { actor: A.key, at: "hand1", hand: 1, blend: 0.22 } }, { t: t0 + 0.75 * k, pose: "kneel", blend: 0.35 * k }, { t: t0 + 1.1 * k, pose: "stand", blend: 0.45 * k }, { t: t0 + 1.55 * k, grip: null });
            addTo(B, bs);
          }
          if (shoulder !== undefined && shoulder) {
            const E = typeof shoulder === "string" ? { to: shoulder } : shoulder, B = S.actors[E.to]; if (!B || B === A) { warn.push(`${A.key}: shoulder to "${E.to}" — no such actor`); continue; }
            const { t0 } = approach(S, A, B, q.t, E.gap ?? 19, add);
            add.push({ t: t0, pose: "comfort", blend: 0.4 }, { t: t0 + 0.1, grip: { actor: B.key, at: "shoulders", hand: 1, dy: -1.5, blend: 0.35 } });
            if (E.dur) add.push({ t: t0 + E.dur, grip: null }, { t: t0 + E.dur, pose: "stand", blend: 0.45 });
            if (E.squeeze !== false) L.pats.push([t0 + 0.6, t0 + Math.min(E.dur || 2.2, 2.2), 1, 0.9, 0.9]);
          }
          if (tend !== undefined && tend) {
            const E = typeof tend === "string" ? { target: tend } : tend, B = S.actors[E.target]; if (!B || B === A) { warn.push(`${A.key}: tend target "${E.target}" — no such actor`); continue; }
            const bp = poseAt29(B, q.t), lying = /^(lie|sleep|z_prone|cradled)/.test(bp), low = LOW29.test(bp), { t0 } = approach(S, A, B, q.t, lying ? 26 : low ? 21 : 17, add), dur = E.dur ?? 3, at = E.at || "arm";
            const tp = lying ? "kneel_tend" : low ? "kneel" : "m29_tend_stand"; // over a lying body · kneeling upright by a seated one · standing
            const pt = { arm: "hand1", leg: "knee", head: "head", side: "back" }[at] || "hand1";
            add.push({ t: t0, pose: tp, blend: 0.45 }, { t: t0 + 0.25, grip: { actor: B.key, at: pt, hand: "both", spread: 4, dy: at === "arm" ? 0 : -1, blend: 0.3 } }, { t: t0 + dur, grip: null }, { t: t0 + dur, pose: low ? "kneel" : "stand", blend: 0.5 });
            L.wrap.push([t0 + 0.55, t0 + dur - 0.2, 2.3, 1.5]);
            if (E.bandage !== false) { const o = { type: "bandage29", actor: B.key, at, t0: t0 + 0.6, t1: t0 + dur - 0.2, _z: (B.y || 0) + 0.5 }, g = el("g", {}, null); o._stage = S; S.objs.push({ o, g, E: OBJ.bandage29.make(g, o, "bd" + A.key), sortable: true }); }
          }
          if (notice !== undefined && notice) {
            const E = typeof notice === "string" ? { of: notice } : notice, B = typeof E.of === "string" ? S.actors[E.of] : null;
            const ob = !B && typeof E.of === "string" ? S.objs.find((x) => x.o.id === E.of) : null, dq = ob && ob.o.door && ((plateMeta(S.plate) || {}).doors || {})[ob.o.door];
            const [ax] = posBefore(A, q.t), bx = B ? posBefore(B, q.t)[0] : Array.isArray(E.of) ? E.of[0] : dq && dq.quad ? (dq.quad[2][0] + dq.quad[3][0]) / 2 : ob && Number.isFinite(ob.o.x) ? ob.o.x : null, face = (() => { let f = A.face || 1; for (const r of A.do) { if (r.t > q.t) break; if (r.face != null) f = r.face; } return f; })();
            const behind = bx != null && (bx - ax) * face < 0;
            if (behind) add.push({ t: q.t, lookBack: true }); // motion 28 turns the head over ≈ 0.2 s
            add.push({ t: q.t, feel: E.feel || "shock" }, { t: +(q.t + 1.3).toFixed(4), feel: E.then === undefined ? "fear" : E.then });
          }
        }
        A.do = [...keep, ...add].sort((a, b) => a.t - b.t);
      }
    }
    // runtime: sway (a pair rocking together), pats (hand i lifts and drops on the back / squeezes a shoulder), wrap (both hands circle)
    const rotP = (p, c, deg) => { const r = deg * D2, cs = Math.cos(r), sn = Math.sin(r); return [c[0] + (p[0] - c[0]) * cs - (p[1] - c[1]) * sn, c[1] + (p[0] - c[0]) * sn + (p[1] - c[1]) * cs]; };
    function reIK(o, i, hand) { const e = H.ik(o.sh, hand, H.L.upper, H.L.lower, "fwd"), f = H.ik(o.sh, hand, H.L.upper, H.L.lower, "back"), e0 = o.elbow[i], d = (p) => (p[0] - e0[0]) ** 2 + (p[1] - e0[1]) ** 2; o.elbow[i] = d(e[0]) <= d(f[0]) ? e[0] : f[0]; o.hand[i] = hand; }
    function pairJ29(A, st, t, J) {
      const L = A._m29L; if (!L) return J;
      const env = (a, b) => (t < a || t > b ? 0 : Math.min(1, (t - a) / 0.3, (b - t) / 0.3));
      let o = null; const cp = () => (o ||= { ...J, neck: J.neck.slice(), sh: J.sh.slice(), head: { ...J.head, c: J.head.c.slice() }, elbow: J.elbow.map((e) => e.slice()), hand: J.hand.map((h) => h.slice()) });
      for (const [a, b, amp, rate] of L.sway) { const w = env(a, b); if (!w) continue; const deg = w * amp * Math.sin(2 * Math.PI * rate * (t - a)); const c = cp(), mv = (p) => rotP(p, J.hip, deg); c.neck = mv(c.neck); c.sh = mv(c.sh); c.head.c = mv(c.head.c); c.head.ang += deg; for (let i = 0; i < 2; i++) { c.elbow[i] = mv(c.elbow[i]); c.hand[i] = mv(c.hand[i]); } }
      for (const [a, b, i, amp, rate] of L.pats) { const w = env(a, b); if (!w) continue; const ph = (2 * rate * (t - a)) % 2, lift = ph < 1 ? sm(ph) : 1 - sm(ph - 1); const c = cp(); reIK(c, i, [c.hand[i][0] - 0.6 * amp * lift * w, c.hand[i][1] - amp * lift * w]); }
      for (const [a, b, deg] of L.rest || []) { const w = env(a, b); if (!w) continue; const c = cp(), dg = deg * w; c.head.c = rotP(c.head.c, c.neck, dg); c.head.ang += 0.8 * dg; }
      for (const [a, b, r, rate] of L.wrap) { const w = env(a, b); if (!w) continue; const c = cp(); for (let i = 0; i < 2; i++) { const ph = 2 * Math.PI * rate * (t - a) + i * Math.PI; reIK(c, i, [c.hand[i][0] + r * w * Math.cos(ph), c.hand[i][1] + 0.7 * r * w * Math.sin(ph)]); } }
      return o || J;
    }
    HOOKS.onJoints("m29_pair", (A, st, t, depth, J) => { if (!A || !A._m29L || depth || !st || !J || !J.neck || (st.down && t >= st.down.t0)) return J; return pairJ29(A, st, t, J); });
    // the bandage on the tended one: white turns of a strip wound round the limb, growing from t0 to t1, then kept
    OBJ.bandage29 = {
      make(g, o) { return { g, o0: el("path", { fill: "none", stroke: "#1a1a1a", "stroke-linecap": "round", opacity: 0 }, g), p: el("path", { fill: "none", stroke: "#f4f1e8", "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, g), q: el("path", { fill: "none", stroke: "#b9b3a4", "stroke-width": 0.9, opacity: 0 }, g) }; },
      draw(E, o, t, on, S) {
        const B = S.actors[o.actor]; if (!B || !B.J || !B.cur || t < o.t0) { E.p.setAttribute("opacity", 0); E.q.setAttribute("opacity", 0); E.o0.setAttribute("opacity", 0); return; }
        const J = B.J, f = B.cur.face || 1, hs = B.hsNow || 1, X = (p) => [B.cur.x + f * p[0] * hs, B.cur.y + p[1] * hs];
        const seg2 = { arm: [J.elbow[1], J.hand[1]], leg: [J.knee[0], J.foot[0]], side: [J.sh, J.hip], head: null }[o.at || "arm"];
        const u = sm(cl((t - o.t0) / Math.max(0.2, o.t1 - o.t0), 0, 1)), n = Math.max(1, Math.round(u * 5));
        let d = "", d2 = "";
        if (!seg2) { const c = X(J.head.c), r = 10.6 * hs; d = `M${(c[0] - r).toFixed(1)},${(c[1] - 2.5 * hs).toFixed(1)} A${r.toFixed(1)},${(3.2 * hs).toFixed(1)} 0 0 0 ${(c[0] + r).toFixed(1)},${(c[1] - 2.5 * hs).toFixed(1)}`; E.p.setAttribute("stroke-width", (4.2 * hs).toFixed(2)); }
        else {
          const a = X(seg2[0]), b = X(seg2[1]), L0 = 0.25, L1 = o.at === "side" ? 0.75 : 0.85, nx = -(b[1] - a[1]), ny = b[0] - a[0], nl = Math.hypot(nx, ny) || 1, w = (o.at === "side" ? 3.2 : 1.9) * hs; // half a turn across the limb line
          for (let k = 0; k < n; k++) { const v = lerp(L0, L1, (k + 0.5) / 5), p = [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; d += `M${(p[0] - nx / nl * w).toFixed(1)},${(p[1] - ny / nl * w).toFixed(1)} L${(p[0] + nx / nl * w).toFixed(1)},${(p[1] + ny / nl * w).toFixed(1)} `; if (k) d2 += `M${(p[0] - nx / nl * w * 0.9).toFixed(1)},${(p[1] - ny / nl * w * 0.9).toFixed(1)} l${(nx / nl * w * 1.8).toFixed(1)},${(ny / nl * w * 1.8).toFixed(1)} `; }
          E.p.setAttribute("stroke-width", (1.35 * hs).toFixed(2));
        }
        E.p.setAttribute("d", d); E.p.setAttribute("opacity", 1); E.q.setAttribute("d", d2); E.q.setAttribute("opacity", 0.7); E.o0.setAttribute("d", d); E.o0.setAttribute("stroke-width", (parseFloat(E.p.getAttribute("stroke-width")) + 1.1 * hs).toFixed(2)); E.o0.setAttribute("opacity", 1); // an ink outline round each turn
        o._z = (B.cur.z ?? B.cur.y) + 0.02;
      },
    };

    // ================================================================ 1. light on the figures
    // a day plate: the stage says day, or the plate id is not a night / dusk / dawn / dark one (plates are named by their light)
    const day29 = (S) => { const st = S.shot.stage || {}; if (st.light) return st.light === "day"; return !/(night|dusk|dawn|dark|_off\b|evening)/.test(String(S.plate || "")); };
    function lights29(S, t) {
      const st = S.shot.stage || {}, cfg = st.lights; if (cfg === false) return [];
      const out = [], list = Array.isArray(cfg) ? cfg : (cfg && cfg.list) || [], auto = !(cfg && cfg.auto === false);
      const at = (A, from) => (from === "hand" ? (A.handPx && A.handPx[1]) : from === "chest" ? (A.headPx && [A.headPx[0], A.headPx[1] + 18 * (A.hsNow || 1)]) : A.headPx) || null;
      for (const L of list) {
        if (L.on && !L.on.some(([a, b]) => t >= a && t < b)) continue;
        const A = L.follow ? S.actors[L.follow] : null, p = A ? at(A, L.from) : [L.x, L.y]; if (!p || !Number.isFinite(p[0])) continue;
        const k = (L.keys ? keyAt(L.keys, t, 1) : 1) * (L.k ?? 1) * (L.flicker ? flick(t, hash(String(L.x) + (L.follow || "")) % 97) : 1);
        if (k > 0.01) out.push({ x: p[0], y: p[1], c: L.color || "#ffc98a", r: L.reach ?? 420, k });
      }
      if (!auto) return out;
      for (const ob of S.objs) {
        const o = ob.o; if (!onAt(o, t)) continue;
        if (o.type === "glow") {
          const A = o.follow ? S.actors[o.follow] : null, p = A ? at(A, o.from) : [o.x, o.y]; if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
          const k = (o.alpha ?? 0.8) * (o.flicker ? flick(t, (o.x || 0) % 97) : 1) * (o.pulse ? 0.75 + 0.25 * Math.sin(t * 2 * Math.PI * (o.pulse === true ? 1 : o.pulse)) : 1);
          out.push({ x: p[0], y: p[1], c: o.color || "#ffd08a", r: Math.max(300, (o.r || 60) * 9), k: Math.min(1.2, k * 1.1) });
        } else if (o.type === "bonfire") {
          const lit = o.lit ? keyAt(o.lit, t, 1) : 1; if (lit <= 0.01) continue;
          out.push({ x: o.x, y: o.y - (o.h || 520) * 0.3, c: "#ff9a4a", r: (o.w || 420) * 2.2, k: 1.15 * lit * flick(t, o.x % 97) });
        } else if (o.type === "explosion" && Number.isFinite(o.x)) {
          const a = o.at ?? 0, u = t - a; if (u < 0 || u > 1.6) continue;
          out.push({ x: o.x, y: o.y, c: "#ffd59a", r: (o.r || 120) * 7, k: 1.5 * Math.exp(-u / 0.35) });
        } else if (o.type === "gunfire" && o.actor && S.actors[o.actor]) {
          const A = S.actors[o.actor], ts = (o.shots || []).flat(Infinity).filter((v) => typeof v === "number"); let best = 0;
          for (const s of ts) { const u = t - s; if (u >= 0 && u < 0.12) best = Math.max(best, u < 0.04 ? 1 : 1 - (u - 0.04) / 0.08); }
          // daylight (2026-11-22, E018 jetty fight): a flash in full day barely lights a figure — the plate is lit already
          const dayK = day29(S) ? 0.3 : 1;
          const p = A.handPx && A.handPx[1]; if (best > 0 && p) out.push({ x: p[0] + (A.cur ? A.cur.face : 1) * 14 * (A.hsNow || 1), y: p[1], c: "#ffe2a0", r: 320 * (A.hsNow || 1), k: 1.3 * best * dayK });
        }
      }
      for (const A of S.list) {
        if (!A.cur || A.cur.hidden) continue;
        if (A._burn && A.headPx) out.push({ x: A.headPx[0], y: A.headPx[1] + 20 * (A.hsNow || 1), c: "#ff8a3a", r: 260, k: 0.9 * flick(t, hash(A.key) % 97) });
        const pr = A.cur.prop, ty = pr && (typeof pr === "string" ? pr : pr.type);
        if (ty === "fire_torch" && A.handPx) { const h = A.handPx[(typeof pr === "object" && pr.hand === 0) ? 0 : 1]; out.push({ x: h[0], y: h[1] - 22 * (A.hsNow || 1), c: "#ffa04a", r: 340, k: 1 * flick(t, hash(A.key) % 53) }); }
      }
      return out;
    }
    function figs29(S) { const out = []; for (const A of S.list) if (A.F && A.F.body && A.cur && !A.cur.hidden && A.spec.kind !== "animal") { A.F._actor29 = true; out.push(A.F); } for (const c of S.crowds) for (const m of c.m || []) if (m.F && m.F.body) out.push(m.F); return out; }
    // the rim of an ACTOR is a filter on the whole figure (fix pass): its silhouette — body line, clothes, hair, headwear, head — shifted
    // away from the light and cut out of itself leaves a crescent on the lit side, flooded with the light's colour; two lights = two
    // rims. Never over another feature's filter (thermal, darkness): those keep
    // the old stroke rim. Crowd members keep the stroke rim (cheaper).
    const ours29 = (g) => { const f = g.getAttribute("filter"); return !f || /^url\(#(rf29_|at31_)/.test(f); };
    function rimF29(S, F) {
      if (F._rf) return F._rf;
      const D = S.sinkDefs || (S.sinkDefs = el("defs", {}, S.svg)), id = `rf29_${hash(F.id + S.shot.id) % 999983}`;
      const f = el("filter", { id, x: "-30%", y: "-15%", width: "160%", height: "130%", "color-interpolation-filters": "sRGB" }, D), R = [];
      for (const k of [1, 2]) {
        // inner: the lit edge of every line / shape (alpha shifted away from the light, cut out of itself)
        const o = el("feOffset", { in: "SourceAlpha", dx: 0, dy: 0, result: "s" + k }, f);
        el("feComposite", { in: "SourceAlpha", in2: "s" + k, operator: "out", result: "e" + k }, f);
        const fl = el("feFlood", { "flood-color": "#fff", "flood-opacity": 0, result: "c" + k }, f);
        el("feComposite", { in: "c" + k, in2: "e" + k, operator: "in", result: "r" + k }, f);
        // outer: light spilling just outside the silhouette on the lit side (alpha shifted TOWARD the light, minus the figure), softened
        const o2 = el("feOffset", { in: "SourceAlpha", dx: 0, dy: 0, result: "t" + k }, f);
        el("feComposite", { in: "t" + k, in2: "SourceAlpha", operator: "out", result: "u" + k }, f);
        const fl2 = el("feFlood", { "flood-color": "#fff", "flood-opacity": 0, result: "d" + k }, f);
        el("feComposite", { in: "d" + k, in2: "u" + k, operator: "in", result: "v" + k }, f);
        el("feGaussianBlur", { in: "v" + k, stdDeviation: 0.35, result: "w" + k }, f);
        R.push({ o, fl, o2, fl2 });
      }
      const m = el("feMerge", {}, f); for (const n of ["w1", "w2", "SourceGraphic", "r1", "r2"]) el("feMergeNode", { in: n }, m);
      return (F._rf = { id, R, lit: false });
    }
    function applyF29(F) { const X = F._rf; if (!X) return; if (X.lit) F.g.setAttribute("filter", `url(#${X.id})`); else if (/^url\(#rf29_/.test(F.g.getAttribute("filter") || "")) F.g.removeAttribute("filter"); }
    const hot29 = (hex, k = 0.4) => { const [r, g, b] = hexRGB(hex), m = (v) => Math.round(v + (255 - v) * k); return `rgb(${m(r)},${m(g)},${m(b)})`; };
    // one light's two rims on the filter: inner edge (w units) + the outer spill (w2 units), the outer nearly white so it reads on lit plates
    function setRim29(R, lx, ly, I, col, op, line) {
      // capped by the line width (2026-11-22, E018): a 1.7-unit shift on a 2.6-unit stick limb left the whole limb lit — white sticks
      const lw = line || 2.6, w = Math.min(1.0 + 0.7 * Math.min(1, I), 0.34 * lw), w2 = Math.min(0.9 + 0.9 * Math.min(1, I), 0.45 * lw);
      R.o.setAttribute("dx", (-lx * w).toFixed(2)); R.o.setAttribute("dy", (-ly * w).toFixed(2)); R.fl.setAttribute("flood-color", hot29(col, 0.55)); R.fl.setAttribute("flood-opacity", op.toFixed(3));
      R.o2.setAttribute("dx", (lx * w2).toFixed(2)); R.o2.setAttribute("dy", (ly * w2).toFixed(2)); R.fl2.setAttribute("flood-color", hot29(col, 0.7)); R.fl2.setAttribute("flood-opacity", (0.85 * op).toFixed(3));
    }
    const unlit29 = (F) => { if (F._r29) F._r29.setAttribute("opacity", 0); if (F._h29) F._h29.setAttribute("opacity", 0); if (F._rf && F._rf.lit) { F._rf.lit = false; F._rf.R.forEach((r) => { r.fl.setAttribute("flood-opacity", 0); r.fl2.setAttribute("flood-opacity", 0); }); applyF29(F); } if (F._s29 && !F._shSq) { F.shadow.setAttribute("rx", 10); F._s29 = false; } };
    function lightFig(S, F, Ls, idx) {
      const xy = F._xy, J = F.J;
      const off = () => unlit29(F);
      if (!xy || !J || !J.neck || F.g.getAttribute("opacity") === "0") return off();
      const [x, y, f, s] = xy, cx = x + f * J.neck[0] * s * 0.5 + f * J.hip[0] * s * 0.5, cy = y + (J.neck[1] + J.hip[1]) * 0.5 * s;
      let best = null, tot = 0; const all = [];
      for (const L of Ls) { const d = Math.hypot(L.x - cx, L.y - cy), u = cl(1 - d / L.r, 0, 1); const I = L.k * u * u; if (I <= 0.005) continue; tot += I; const e = { L, I, dx: (L.x - cx) / (d || 1), dy: (L.y - cy) / (d || 1) }; all.push(e); if (!best || I > best.I) best = e; }
      if (!best) return off();
      const second = all.filter((e) => e !== best).sort((a, b) => b.I - a.I)[0] || null;
      const I = cl(Math.max(best.I, 0.75 * tot), 0, 1.2), lx = best.dx * f, ly = best.dy, op = Math.min(0.95, 1.6 * Math.sqrt(I));
      const c = hot29(best.L.c); // a hot edge: the light's colour toward white // the light's way in the figure's own (mirrored) units
      if (F._actor29 && ours29(F.g)) { // the filter rim (see rimF29): every part of the figure gets its lit edge
        const X = rimF29(S, F);
        const lw = F.spec.line || 2.6;
        setRim29(X.R[0], lx, ly, I, best.L.c, op, lw);
        if (second && second.I > 0.2 * best.I) { const I2 = Math.min(1.2, second.I); setRim29(X.R[1], second.dx * f, second.dy, I2, second.L.c, Math.min(0.9, 1.5 * Math.sqrt(I2)), lw); }
        else { X.R[1].fl.setAttribute("flood-opacity", 0); X.R[1].fl2.setAttribute("flood-opacity", 0); }
        X.lit = true; applyF29(F); if (F._r29) F._r29.setAttribute("opacity", 0);
      } else {
        if (!F._r29) { F._r29 = el("path", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, null); F.g.insertBefore(F._r29, F.body); } // over the cast halo, under the black line
        F._r29.setAttribute("d", F.body.getAttribute("d") || ""); F._r29.setAttribute("stroke", c); F._r29.setAttribute("stroke-width", ((F.spec.line || 2.6) + 3.4).toFixed(2));
        F._r29.setAttribute("transform", `translate(${(1.6 * lx).toFixed(2)},${(1.6 * ly).toFixed(2)})`); F._r29.setAttribute("opacity", op.toFixed(3));
      }
      if (F.headC && F.head) { // the lit side of the head: a radial wash toward the light (head units; the head turns with J.head.ang)
        if (!F._h29) { const gid = `l29${idx}_${(hash(F.id) % 99991)}`, D = S.sinkDefs || el("defs", {}, S.svg); const gr = el("radialGradient", { id: gid, cx: 0.5, cy: 0.5, r: 0.5 }, D); F._g29 = { gr, s0: el("stop", { offset: 0 }, gr), s1: el("stop", { offset: 0.55 }, gr), s2: el("stop", { offset: 1, "stop-opacity": 0 }, gr) }; F._h29 = el("circle", { r: 8.8, fill: `url(#${gid})`, opacity: 0 }, null); F.head.insertBefore(F._h29, F.headC.nextSibling); }
        const a = -(J.head.ang || 0) * D2, hx = lx * Math.cos(a) - ly * Math.sin(a), hy = lx * Math.sin(a) + ly * Math.cos(a), G2 = F._g29;
        G2.gr.setAttribute("fx", (0.5 + 0.42 * hx).toFixed(3)); G2.gr.setAttribute("fy", (0.5 + 0.42 * hy).toFixed(3)); G2.gr.setAttribute("cx", (0.5 + 0.3 * hx).toFixed(3)); G2.gr.setAttribute("cy", (0.5 + 0.3 * hy).toFixed(3));
        for (const [e, o2] of [[G2.s0, 0.8], [G2.s1, 0.32]]) { e.setAttribute("stop-color", c); e.setAttribute("stop-opacity", (o2 * op).toFixed(3)); }
        G2.s2.setAttribute("stop-color", c); F._h29.setAttribute("opacity", 1);
      }
      if (F.shadow && !F._shSq) { // the floor shadow thrown away from the light, longer the lower and nearer it is (cx is reset by draw)
        const low = cl((cy - best.L.y) / 300 + 0.4, 0, 1), sx = -lx * (6 + 10 * low) * Math.min(1, I);
        F.shadow.setAttribute("cx", ((parseFloat(F.shadow.getAttribute("cx")) || 0) + sx).toFixed(2)); F.shadow.setAttribute("rx", (10 + Math.abs(sx) * 0.8).toFixed(2)); F._s29 = true;
      }
    }
    function light29(S, t) {
      const Ls = lights29(S, t), F = figs29(S);
      if (!Ls.length) { for (const f of F) unlit29(f); return; }
      F.forEach((f, i) => lightFig(S, f, Ls, i));
    }

    // ================================================================ 2. air: motes
    const MOTE = { dust: { n: 60, sz: 2.4, col: "#fffaf0" }, ash: { n: 45, sz: 4.6, col: "#9a958c" }, paper: { n: 3, sz: 22, col: "#efe9da" }, moths: { n: 7, sz: 2.4, col: "#3a3530" }, pollen: { n: 40, sz: 2.4, col: "#fbf7e6" }, leaves: { n: 14, sz: 9, col: "#c46a24" } };
    OBJ.motes = {
      make(g, o) {
        const K = MOTE[o.kind || "dust"] || MOTE.dust, n = Math.min(160, o.n ?? K.n), r = rng(hash("m29" + (o.id || "") + (o.kind || "") + (o.seed || 0))), P = [];
        for (let i = 0; i < n; i++) {
          const q = { u: r(), v: r(), a: r() * 6.283, b: r() * 6.283, sp: 0.6 + 0.8 * r(), sz: (0.6 + 0.8 * r()) * (o.size || K.sz), shade: r() };
          if (o.kind === "paper") { q.e = el("g", {}, g); el("path", { d: "M-9,-12 L9,-12 L9,12 L-9,12 Z", fill: o.color || K.col, stroke: "#6b665c", "stroke-width": 0.8 }, q.e); el("path", { d: "M-6,-7 L6,-7 M-6,-3 L6,-3 M-6,1 L4,1 M-6,5 L5,5", stroke: "#9c968a", "stroke-width": 0.7 }, q.e); }
          else if (o.kind === "leaves") { q.e = el("path", { d: "M0,-5 C4,-3 4,3 0,5 C-4,3 -4,-3 0,-5 Z M0,-5 L0,5", fill: ["#c46a24", "#a8481c", "#d99a2b", "#7d5a24"][Math.floor(r() * 4)], stroke: "#4a2d12", "stroke-width": 0.5 }, g); }
          else if (o.kind === "ash") q.e = el("path", { d: `M${-q.sz},0 L0,${-q.sz * 0.6} L${q.sz},${q.sz * 0.2} L0,${q.sz * 0.5} Z`, fill: o.color || (q.shade > 0.5 ? "#e4e0d6" : "#34312d"), stroke: q.shade > 0.5 ? "#4a4741" : "#cfcac0", "stroke-width": 0.7 }, g); // light flakes ink-edged, dark ones pale-edged: they read on any wall
          else if (o.kind === "dust" || !o.kind) { q.e = el("g", {}, g); el("circle", { r: (q.sz * 2.2).toFixed(2), fill: o.color || K.col, opacity: 0.22 }, q.e); el("circle", { r: q.sz.toFixed(2), fill: o.color || K.col }, q.e); } // a speck with a soft bloom
          else q.e = el("circle", { r: q.sz.toFixed(2), fill: o.color || K.col }, g);
          P.push(q);
        }
        return { g, P };
      },
      draw(E, o, t, on, S) {
        if (!on) { E.g.setAttribute("opacity", 0); return; }
        const kind = o.kind || "dust", gl = o.glow ? S.objs.find((x) => x.o.id === o.glow) : null, Lt = o.light || (gl ? { x: gl.o.x, y: gl.o.y, r: (gl.o.r || 60) * 2.6 } : null);
        const ar = o.area || (Lt ? [Lt.x - Lt.r, Lt.y - Lt.r, Lt.x + Lt.r, Lt.y + Lt.r] : [0, 0, 1920, 1080]), W = ar[2] - ar[0], Hh = ar[3] - ar[1], wind = o.wind ?? (kind === "leaves" || kind === "paper" ? 60 : 8);
        const fade = Math.min(1, (t - (o.at ?? 0)) / 0.6 + 1e9 * (o.at == null ? 1 : 0)) * (o.until != null ? Math.min(1, (o.until - t) / 0.6) : 1);
        E.g.setAttribute("opacity", cl(fade, 0, 1).toFixed(3));
        const wrap = (v, a, w) => a + ((((v - a) % w) + w) % w);
        for (const q of E.P) {
          let x, y, rot = 0, sx = 1, op = 1;
          if (kind === "moths" && Lt) { const R = Lt.r * (0.15 + 0.35 * q.u), w = 3 + 4 * q.sp; x = Lt.x + R * Math.cos(w * t + q.a) + 6 * Math.sin(17 * t + q.b); y = Lt.y + 0.7 * R * Math.sin(w * 1.3 * t + q.b) + 5 * Math.cos(13 * t + q.a); op = 0.85; }
          else if (kind === "dust" || kind === "pollen") { x = wrap(ar[0] + q.u * W + wind * t * q.sp + 9 * Math.sin(0.7 * t * q.sp + q.a), ar[0], W); y = wrap(ar[1] + q.v * Hh - (kind === "pollen" ? 9 : 3) * t * q.sp + 7 * Math.sin(0.5 * t * q.sp + q.b), ar[1], Hh); op = 0.35 + 0.5 * (0.5 + 0.5 * Math.sin(1.3 * t * q.sp + q.a)); if (Lt) { const d = Math.hypot(x - Lt.x, y - Lt.y) / Lt.r; op *= cl(1.15 - d, 0, 1); } }
          else if (kind === "paper" || kind === "leaves") {
            const ph = q.sp * 1.7 * t + q.a, fall = kind === "paper" ? 62 : 50;
            x = wrap(ar[0] + q.u * W + wind * t * q.sp + 40 * Math.sin(ph), ar[0], W);
            y = wrap(ar[1] + q.v * Hh + fall * t * q.sp - 9 * Math.cos(2 * ph), ar[1], Hh);
            rot = 34 * Math.cos(ph) + (kind === "leaves" ? (q.a * 57) % 360 : 0);
            sx = Math.cos(0.55 * ph + q.b + 0.9 * Math.sin(0.31 * ph + q.a));
          }
          else { const fall = kind === "ash" ? 32 : kind === "paper" ? 70 : 55; x = wrap(ar[0] + q.u * W + wind * t * q.sp + 26 * Math.sin(1.1 * t * q.sp + q.a), ar[0], W); y = wrap(ar[1] + q.v * Hh + fall * t * q.sp, ar[1], Hh); rot = (q.a * 57 + 160 * t * q.sp * (q.shade - 0.5)) % 360; sx = kind === "paper" || kind === "leaves" ? Math.cos(2.3 * t * q.sp + q.b) : 1; op = kind === "ash" ? 0.8 : 1; }
          const gs = kind === "paper" || kind === "leaves" ? (o.size ?? 1) * cl(scaleAt(S.plate, Math.max(y, ar[1] + 0.6 * Hh)) * 0.6, 0.5, 4) : 1; // a sheet / leaf in step with the people near it
          const sxx = Math.abs(sx) < 0.08 ? 0.08 * Math.sign(sx || 1) : sx;
          q.e.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})${rot ? ` rotate(${rot.toFixed(1)})` : ""}${sx !== 1 || gs !== 1 ? ` scale(${(sxx * gs).toFixed(3)},${gs.toFixed(3)})` : ""}`);
          q.e.setAttribute("opacity", cl(op, 0, 1).toFixed(3));
        }
      },
    };
    if (PLX28 && PLX28.FREE) { PLX28.FREE.add("motes"); PLX28.FREE.add("bandage29"); }
    function autoMotes29(S) { // a warm lamp glow gets a few dust motes turning in its light
      const st = S.shot.stage || {}; if (st.motes === false) return;
      for (const ob of S.objs.slice()) {
        const o = ob.o; if (o.type !== "glow" || o.follow || !Number.isFinite(o.x) || (o.r || 60) < 30 || lum(o.color || "#ffd08a") < 0.62) continue;
        const m = { type: "motes", kind: "dust", light: { x: o.x, y: o.y + (o.r || 60) * 1.4, r: (o.r || 60) * 3.6 }, n: 30, at: o.at, until: o.until, on: o.on, id: "auto_" + (o.id || o.x), _auto29: true }, g = el("g", {}, S.front);
        m._stage = S; S.objs.push({ o: m, g, E: OBJ.motes.make(g, m) });
      }
    }

    // ================================================================ 3. suspense: under_door (the focus pull was removed, owner 2026-11-22)
    OBJ.under_door = {
      make(g, o) { const E = { g }; E.glow = el("path", { fill: o.color || "#ffd9a0", opacity: 0 }, g); E.core = el("path", { fill: "#fff4dc", opacity: 0 }, g); E.feet = [0, 1].map(() => el("ellipse", { fill: "#0b0b0d", opacity: 0 }, g)); return E; },
      draw(E, o, t, on, S) {
        if (!on) { E.glow.setAttribute("opacity", 0); E.core.setAttribute("opacity", 0); E.feet.forEach((f) => f.setAttribute("opacity", 0)); return; }
        let a, b; const dm = o.door && ((plateMeta(S.plate) || {}).doors || {})[o.door];
        if (dm && dm.quad) { a = dm.quad[3]; b = dm.quad[2]; } else if (o.line) { a = o.line[0]; b = o.line[1]; } else return;
        o._z = (a[1] + b[1]) / 2 - 0.5; // sorted (and moved by the parallax) at the door's foot line
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, h = o.h ?? Math.max(4, len * 0.035), P = (u, v) => [a[0] + ux * u - uy * v, a[1] + uy * u + ux * v];
        const poly = (pts) => "M" + pts.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" L") + " Z";
        const fl = o.flicker ? flick(t, 11) : 1;
        E.glow.setAttribute("d", poly([P(0, -h), P(len, -h), P(len + h * 2, h * 0.6), P(-h * 2, h * 0.6)])); E.glow.setAttribute("opacity", (0.55 * fl).toFixed(3));
        E.core.setAttribute("d", poly([P(2, -h * 0.45), P(len - 2, -h * 0.45), P(len - 2, 0), P(2, 0)])); E.core.setAttribute("opacity", (0.9 * fl).toFixed(3));
        // feet passing on the far side: two shadows that step along the strip (one planted while the other moves)
        let fShown = false;
        for (const W of o.steps || []) {
          const d = W.dur ?? 2.4, u = (t - W.at) / d; if (u < 0 || u > 1) continue;
          const dir = W.dir ?? 1, stop = W.stop != null ? cl(W.stop, 0, 1) : null, n = 4, ph = u * n;
          E.feet.forEach((F, i) => {
            const k = Math.floor((ph + (i ? 0.5 : 0)) / 1), fr = (ph + (i ? 0.5 : 0)) - k, moving = fr < 0.5, pos = (k + (moving ? sm(fr * 2) : 1)) / (n + 1);
            let along = stop != null ? Math.min(pos, stop) : pos; along = dir > 0 ? along : 1 - along;
            const c = P(along * (len + 4 * h) - 2 * h + (i ? 0.6 * h : 0), -h * 0.2);
            F.setAttribute("cx", c[0].toFixed(1)); F.setAttribute("cy", c[1].toFixed(1)); F.setAttribute("rx", (h * 1.5).toFixed(1)); F.setAttribute("ry", (h * 0.75).toFixed(1));
            F.setAttribute("opacity", (moving ? 0.55 : 0.85).toFixed(2));
          });
          fShown = true;
        }
        if (!fShown) E.feet.forEach((f) => f.setAttribute("opacity", 0));
      },
    };
    if (PLX28 && PLX28.FREE) PLX28.FREE.add("under_door"); // sortable at its foot line (mount29): the parallax moves it with the painted door

    // ================================================================ hooks
    H2_M29 = { frame(S, t) { if (!S.m29) return; try { light29(S, t); } catch (e) { /* validator DOM */ } } };
    HOOKS.onFrame("m29_lights", (S, t) => H2_M29.frame(S, t), 10);
    HOOKS.onMount("m29_lightAir", { pre: pre29, post: (S) => { if (S.m29) autoMotes29(S); for (const ob of S.objs) if (ob.o.type === "under_door") ob.sortable = true; } });
  }
  // ---- motion 29 pass END (stage)
  // ---- motion 30 E4 START (stage, 2026-11-22, H2-E018 v12 E4: "the helpers grabbed by Pryce / the bandaged kids fall and lie in the
  // open" — p01 sh_s1_024). DRAGGED DOWN INTO THE CROWD, no gore. Guide: fights-combat.md "Dragged under (motion 30)". Gated: cast /
  // stage motion ≥ 30 (an older shot that writes the fields gets a warning and is drawn as before). Demo h2/_demo/e4_drag_under.json (E018).
  //  a) an ACTOR victim: step `drag_under: "<attacker key>" | { by: key | [keys], dur? (0.9), cover?: [keys], sink? (0), edge?
  //     ("crowd"), reach? (true) }` on the victim at the moment the dead have hold of it. Written for everyone: the victim is yanked toward them
  //     (arms out), buckles to its knees with one hand reaching up and sinks below the crowd line (a `sink` cut with the ragged crowd edge
  //     rising over it, gone by t + dur, then `hide`); each attacker grips its shoulders (unless it already does), steps in over it and
  //     bends over it (`z_crouch_over`, tearing); each `cover` actor runs onto the heap in front of the spot (alternate sides, a little
  //     nearer the camera) and bends over too. `sink: 0.3` (0–0.6) = the attackers / cover also go that far down into the crush — only
  //     inside a packed crowd (in the open a cut-off body reads as sinking into the ground). The victim's / cover actors' `go` steps after t are dropped
  //     (nobody runs off from under the pile); poses after t + dur are hidden anyway. Nothing is left lying in the open.
  //  b) CROWD victims: crowd kill wave `drag: true | { dur? (0.7), edge? }` — the members it takes buckle to their knees and sink below
  //     the crowd line instead of falling into the open (no dust puff, no body left). Pair it with a zombie crowd `swarm` / actors on them.
  {
    const on30 = (S) => { const c = window.H2_DATA && window.H2_DATA.cast; return !!((c && c.motion >= 30) || (S && S.shot && S.shot.stage && S.shot.stage.motion >= 30)); };
    const HID30 = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const sid = (s) => String(s).replace(/[^a-zA-Z0-9_-]/g, "");
    POSE.m30_yanked = POSE.m30_yanked || (() => ({ lean: 24, bob: 4, ht: 6, legs: [{ a: 20, k: 18 }, { a: -22, k: 10 }], arms: [{ a: 72, e: 30 }, { a: 96, e: 22 }] })); // pulled off balance toward them
    POSE.m30_buckle = POSE.m30_buckle || (() => ({ lean: 30, bob: 22, ht: 16, legs: [{ a: 40, k: 70 }, { a: -10, k: 60 }], arms: [{ a: 118, e: 20 }, { a: 64, e: 40 }] })); // the knees go
    POSE.m30_under = POSE.m30_under || (() => ({ lean: 34, bob: 38, ht: 24, legs: [{ ik: [14, 0], bend: "up" }, { ik: [-16, 0], bend: "down" }], arms: [{ a: 30, e: 22 }, { a: 166, e: 8 }] })); // on the knees, one hand up
    POSE.m30_under_low = POSE.m30_under_low || (() => ({ lean: 30, bob: 38, ht: 24, legs: [{ ik: [14, 0], bend: "up" }, { ik: [-16, 0], bend: "down" }], arms: [{ a: 30, e: 22 }, { a: 40, e: 30 }] })); // reach: false
    const isGo = (q) => q && q.go !== undefined;
    function gripsAt(A, key, t) { let g = false; for (const q of A.do || []) { if (q.t > t + 0.05) break; if (q.grip !== undefined) g = !!(q.grip && q.grip.actor === key); } return g; }
    function pre30(S) {
      const warn = (S._m23warn ||= []), list = [];
      for (const V of S.list) for (const q of V.do || []) if (q && q.drag_under) list.push([V, q]);
      const crowdDrag = (S.shot.stage.crowd || []).some((C) => [].concat(C.kill || []).some((W) => W && W.drag));
      const on = on30(S);
      for (const c of S.crowds) { HID30(c.C, "_m30", on); if (on && crowdDrag && c.C._kills) c.C._kills = null; } // re-plan the waves with `drag`
      if (!list.length && !crowdDrag) return;
      if (!on) { warn.push("drag_under / crowd kill `drag` need motion 30 — ignored"); return; }
      for (const [V, q] of list) {
        const E = typeof q.drag_under === "string" ? { by: q.drag_under } : q.drag_under, T = q.t, d = Math.max(0.4, +(E.dur ?? 0.9)), edge = E.edge || "crowd", sk = Math.max(0, Math.min(0.6, +(E.sink ?? 0)));
        const by = [].concat(E.by || []).map((k) => S.actors[k]).filter((A) => A && A !== V);
        if (!by.length) warn.push(`${V.key}: drag_under by "${[].concat(E.by || []).join(",")}" — no such actor (the victim still goes under)`);
        const [vx, vy] = posBefore(V, T), hs = scaleAt(S.plate, vy) * (V.spec.height || 1);
        // the victim: no more running; yanked → buckles → under, the crowd line rising over it
        const vs = (V.do || []).filter((r) => r !== q && !(r.t > T && (isGo(r) || (r.pose !== undefined && r.t < T + d))));
        const { drag_under, ...rest } = q; if (Object.keys(rest).length > 1) vs.push(rest);
        const tw = by.length ? posBefore(by[0], T)[0] : vx + (V.face || 1) * 20, dirV = Math.sign(tw - vx) || V.face || 1;
        vs.push({ t: T, face: dirV, pose: "m30_yanked", blend: 0.1, expr: "terrified", jolt: { lean: 8, dur: 0.25 } },
          { t: +(T + 0.3 * d).toFixed(4), pose: "m30_buckle", blend: +(0.25 * d).toFixed(3) },
          { t: +(T + 0.58 * d).toFixed(4), pose: E.reach === false ? "m30_under_low" : "m30_under", blend: +(0.3 * d).toFixed(3) },
          { t: T, sink: { depth: 0, to: 1.08, at: +(0.12 * d).toFixed(3), dur: +(0.86 * d).toFixed(3), edge } },
          { t: +(T + d + 0.06).toFixed(4), hide: true });
        V.do = vs.sort((a, b) => a.t - b.t);
        // the attackers: hold on, step in over it, bend over it, half down into the crush
        by.forEach((A, i) => {
          const [ax, ay] = posBefore(A, T), side = Math.sign(ax - vx) || (i % 2 ? 1 : -1), hsA = scaleAt(S.plate, ay) * (A.spec.height || 1);
          const to = [Math.round(vx + side * (9 + 5 * i) * hsA), Math.round(vy + 3 + 2 * i)], dist = Math.hypot(to[0] - ax, to[1] - ay);
          const add = [];
          if (!gripsAt(A, V.key, T)) add.push({ t: +(T - 0.02).toFixed(4), grip: { actor: V.key, at: "shoulders", hand: "both", blend: 0.15 } });
          if (dist > 2) add.push({ t: +(T + 0.2 * d).toFixed(4), go: { to, dur: +Math.max(0.25, 0.4 * d).toFixed(3), gait: "walk", face: -side } });
          add.push({ t: +(T + 0.28 * d).toFixed(4), pose: "z_crouch_over", blend: +(0.3 * d).toFixed(3), expr: "zombie" },
            { t: +(T + 0.6 * d).toFixed(4), grip: null });
          if (sk > 0) add.push({ t: +(T + 0.3 * d).toFixed(4), sink: { depth: 0, to: sk, dur: +(0.55 * d).toFixed(3), edge } });
          A.do = [...(A.do || []).filter((r) => !(r.t > T && isGo(r))), ...add].sort((a, b) => a.t - b.t);
        });
        // the cover: run in front of the spot and bend over too
        [].concat(E.cover || []).forEach((k, i) => {
          const B = S.actors[k]; if (!B || B === V || by.includes(B)) { warn.push(`${V.key}: drag_under cover "${k}" — no such actor`); return; }
          const t0 = T + 0.15 * d + 0.12 * i, [bx, by0] = posBefore(B, t0), side = i % 2 ? 1 : -1, hsB = scaleAt(S.plate, vy) * (B.spec.height || 1);
          const to = [Math.round(vx + side * (7 + 4 * i) * hsB), Math.round(vy + 6 + 3 * i)], dist = Math.hypot(to[0] - bx, to[1] - by0); // on the heap, in front
          const dur = Math.max(0.3, Math.min(1.4, dist / (SPEED.run * scaleAt(S.plate, vy))));
          B.do = [...(B.do || []).filter((r) => !(r.t >= t0 && isGo(r))),
            { t: +t0.toFixed(4), go: { to, dur: +dur.toFixed(3), gait: "run", face: Math.sign(vx - to[0]) || -side } },
            { t: +(t0 + dur).toFixed(4), face: Math.sign(vx - to[0]) || -side, pose: "z_crouch_over", blend: 0.3, ...(B.spec.kind === "zombie" ? { expr: "zombie" } : {}) },
            ...(sk > 0 ? [{ t: +(t0 + dur).toFixed(4), sink: { depth: 0, to: sk, dur: 0.5, edge } }] : [])].sort((a, b) => a.t - b.t);
        });
      }
    }
    // b) crowd waves: the taken members drop to their knees and sink (drawn in drawCrowd's kill branch, hook `member`)
    OBJ.__m30drag = {
      wave(W, idx, out) { const o = W.drag === true ? {} : W.drag; for (const i of idx) if (out[i]) Object.assign(out[i], { style: "knees", fx: false, drag30: { dur: Math.max(0.3, +(o.dur ?? 0.7)), edge: o.edge || "crowd" } }); },
      member(C, m, mi, K, tau) {
        const S = CUR; if (!S || !S.sinkDefs) return;
        const ci = S.crowds.findIndex((c) => c.C === C), D = K.drag30;
        applySink(m.F, { depth: 0, to: 1.08, at: 0.08, dur: D.dur, edge: D.edge }, tau, S.sinkDefs, sid(`${S.shot.id}c${ci}m${mi}d30`));
        m.F._d30 = true;
      },
      off(m) { applySink(m.F, null); m.F._d30 = false; },
    };
    HOOKS.onMount("m30_drag", { pre: pre30 });
  }
  // ---- motion 30 E4 END (stage)
  // ---- H2-E038 engine pass v08 START (stage, 2026-11-20 — the v08 script: the co-op's combine harvester, mass kill 2) — guides:
  // vehicles.md "Combine harvester, cattle trailer (H2-E038 v08)" (VEH combine: side / front / rear views, header, reel, engine run /
  // choke / die, turns, slapping hands, the cab driver, step `climb_cab`; VEH cattle_trailer + `tow` behind a `tractor`), set-pieces.md
  // "Harvest (H2-E038 v08)" (crowd kill `harvest`, OBJ `swath` = the stubble twin revealed along the header's track), animals-farm-site.md
  // "Hurdles wired / bowing (H2-E038 v08)" (hurdles `wired`, `stakes`, `bow`). Everything is OPT-IN (new kinds / types / fields): a shot
  // without them is mounted and drawn exactly as before. Hook outside this block (one line, inert without the field): crowdKills
  // (`W.harvest` → OBJ.__hvKills). Mount: wraps H2_E025.mount (pre: combine run clipped by `die` / `choke`, `climb_cab` steps;
  // post: harvest contact events + the members' draw hook). Demo: episodes/H2-E038_farmer_zombie/h2/_demo/v08_engine_demo.json.
  {
    const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), r3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const pp = (p) => r1(p[0]) + "," + r1(p[1]);
    const polyD = (P) => (P && P.length ? "M" + P.map(pp).join(" L") + " Z" : "");
    const hid = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
    const UM = 100 / 1.75, FOC = 1800; // figure units per metre; focal length (px) of the ground model
    const fr8 = (s) => (hash(String(s)) % 10007) / 10007;
    const SHUT8 = { eyes: "closed", mouth: "none", noBlink: true };
    const isComb = (o) => !!o && o.type === "vehicle" && o.kind === "combine";
    const objOf = (S, id) => { const ob = S && S.objs && S.objs.find((q) => q.o.id === id); return ob ? ob.o : null; };
    const sid8 = (id, s) => String(id || "v08").replace(/[^a-zA-Z0-9_-]/g, "") + s;
    const rmEl = (e) => { if (e && e.parentNode) e.parentNode.removeChild(e); };
    const P8 = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 2.4, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const L8 = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);

    // ---- the ground model at a stage point: figure height h(y) on the plate's ground line; Z (m from the camera) = FOC · 1.75 / h
    function gm(S, x, y) {
      const pg = plateMeta(S.plate).ground, [a, b] = Array.isArray(pg) && pg.length === 2 ? pg : groundFor(S.plate, clamp(x, 0, 1919), clamp(y, 0, 1079)), k = (b[1] - a[1]) / ((b[0] - a[0]) || 1);
      const hAt = (yy) => Math.max(2, a[1] + k * (yy - a[0]));
      return Math.abs(k) < 0.02 ? { flat: true, hAt, k } : { flat: false, hAt, k, yh: a[0] - a[1] / k };
    }
    // a ground point d metres NEARER the camera (− = farther) than (x, y): stage point, figure px there, size ratio
    function nearer(S, x, y, d, G, vx) {
      G = G || gm(S, x, y); const h0 = G.hAt(y), cx = vx ?? 960;
      if (G.flat) return { x, y: y + d * 0.3 * h0 / 1.75, h: h0, r: 1 };
      const Z0 = FOC * 1.75 / h0, Z1 = Math.max(0.8, Z0 - d), h1 = FOC * 1.75 / Z1;
      return { x: cx + (x - cx) * (Z0 / Z1), y: G.yh + h1 / G.k, h: h1, r: h1 / h0 };
    }
    // the vanishing x of a head-on / tail-on drive: `vx`, else where the line of its moves meets the horizon, else the frame's middle
    function vx8(S, o) {
      if (o.vx != null) return o.vx; if (o._vx != null) return o._vx;
      let v = 960; const L = (o.moves || []).length ? o.moves[o.moves.length - 1].to : null;
      if (L && S) { const G = gm(S, o.x, o.y), dy = L[1] - o.y; if (!G.flat && Math.abs(dy) > 4) v = clamp(o.x + (G.yh - o.y) * (L[0] - o.x) / dy, -2000, 3920); }
      return hid(o, "_vx", v);
    }
    const depthM = (S, x, y, G) => { G = G || gm(S, x, y); const h = G.hAt(y); return G.flat ? -y / (0.3 * h / 1.75) : FOC * 1.75 / h; };

    // ================================================================ (1) VEH combine — the combine harvester
    // { type: "vehicle", kind: "combine", id, x, y (the ground under the machine's middle), s?, face? (1 = header to the right),
    //   view?: "side" | "front" (coming AT the camera) | "rear" (going away), livery?: "red" (default: red body / header / reel, black cab —
    //   the E038 plates' machine) | "green" (green, pale roof, yellow reel), color? (body), cab? (cab frame), roof?, rims?, reel_color?,
    //   moves, run: [[t0, t1]] (engine on: shake, exhaust; a black puff as it starts), header?: 0..1 | [[t, 0..1]] (1 = raised, default;
    //   0 = dropped to the stubble: cutting), reel?: rev/s | [[t, rev/s]] (0.75 with the header down, × 0.45 raised), choke?: t (the header
    //   chokes: the reel jams, a burst of straw, the machine shudders; the engine dies 1.3 s later unless `die` says when), die?: t (engine
    //   off: a last black puff, the reel runs down), turns?: [{ at, dur? (2.4) }] (side view: the U-turn at the field's end — the drawing
    //   narrows edge-on and opens out facing the other way; riders turn with it), slap?: [t | { t, u? (0..1 along the glass), dur? (1.6) }]
    //   (dead hands slap the cab glass, slide off), lights?, beacon?, hazard?, cut?: false (no straw / chaff fx), z? }
    // ≈ 10.9 m from the stubble spreader to the header's points (620 units), cab roof 4.6 m, a 9 m header (front / rear views).
    // Seats: `driver` (in the cab behind the glass), `platform` (standing at the cab door, in front), `ladder` (on the ladder, in front).
    // Points: ladder_foot, ladder_top, platform, cab, header, reel, stack.
    const CB = { half: 1.75, tail: -284, front: 340, hback: 186, wF: [92, 57], wR: [-212, 38], ladFoot: [-6, 0], ladTop: [12, -176], plat: [40, -176], frontM: 340 / UM, hbackM: 186 / UM, rearM: 284 / UM };
    const hdr8 = (o, t) => clamp(o.header == null ? 1 : keyAt(o.header, t, 1), 0, 1);
    const run8 = (o, t) => inRanges(o.run, t);
    // posAt: turns flip the facing (a pure function of t) and leave the turn's narrowing in o._tk
    function face8(o, t) {
      if (o._f0 === undefined) hid(o, "_f0", o.face || 1);
      let f = o._f0, k = 1;
      for (const T of o.turns || []) { const a = T.at ?? 0, du = T.dur ?? 2.4; if (t >= a + du / 2) f = -f; if (t > a && t < a + du) { const c = Math.cos(Math.PI * (t - a) / du); k = Math.max(T.min ?? 0.14, Math.abs(c)); } }
      return { f, k };
    }
    // the reel's angle (deg): its speed eases up / runs down, jams at a choke (grid-integrated so any frame order gives the same value)
    function reelAng(o, t) {
      const dt = 1 / 30, n = Math.max(0, Math.floor(t / dt));
      if (!o._rA) hid(o, "_rA", { a: [0], w: [0] });
      const R = o._rA;
      for (let i = R.a.length; i <= n + 1; i++) {
        const tt = (i - 1) * dt, ch = o.choke != null && tt >= o.choke, on = run8(o, tt) && !ch;
        const base = o.reel == null ? 0.75 : typeof o.reel === "number" ? o.reel : keyAt(o.reel, tt, 0.75), tgt = on ? base * (hdr8(o, tt) < 0.5 ? 1 : 0.45) : 0;
        const w0 = R.w[i - 1], tau = tgt > w0 ? 0.6 : ch && tt < o.choke + 0.3 ? 0.05 : 0.9, w = w0 + (tgt - w0) * Math.min(1, dt / tau);
        R.w.push(w); R.a.push(R.a[i - 1] + w * 360 * dt);
      }
      const u = t / dt - n; return lerp(R.a[n], R.a[Math.min(n + 1, R.a.length - 1)], u);
    }
    const cutting8 = (o, t) => run8(o, t) && hdr8(o, t) < 0.35 && !(o.choke != null && t >= o.choke);
    function speed8(o, t, S) { const a = tractorAt(o, t - 0.1), b = tractorAt(o, t + 0.1), s = o.s || scaleAt(S.plate, b[1], b[0]); return Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2 / Math.max(0.01, s * UM); }

    if (!VEH.combine) {
      const M = (VEH.combine = { L: 620, color: "#a8352e", wheels: [], seats: { driver: [94, -190], platform: [40, -176], ladder: [4, -90] }, front: ["platform", "ladder"],
        seatPose: { driver: "drive", platform: "stand", ladder: "climb_hold" }, body: "M0,0", glass: "M0,0", light: [156, -258], exhaust: [-215, -266], beaconAt: [40, -268], vib: 0.55, pivot: [0, 0],
        points: { ladder_foot: CB.ladFoot, ladder_top: CB.ladTop, platform: CB.plat, cab: [90, -214], header: [CB.front, -6], reel: [282, -104], stack: [-215, -268] }, e38v8: true });
      M.posAt = (o, t, x, y) => { const F = face8(o, t); o.face = F.f; hid(o, "_tk", F.k); return [x, y]; };
      M.rock = (o, t) => {
        let a = 0; for (const b of o._hvB || []) { const u = t - b.t; if (u >= 0 && u < 0.7) a += b.amp * (u < 0.22 ? Math.sin((Math.PI * u) / 0.22) : -0.3 * Math.exp(-(u - 0.22) * 7) * Math.sin(((u - 0.22) * Math.PI) / 0.18)); }
        const ch = o.choke; if (ch != null && t >= ch && t < ch + 1.3) a += 0.7 * Math.sin((t - ch) * 47) * (1 - (t - ch) / 1.3);
        return clamp(a, -1.6, 1.6);
      };
      M.pivotFor = (o) => ((o.view || "side") === "side" ? [CB.wF[0], 0] : [0, 0]);
      const viewOf = (o) => o.view || "side";
      M.seatFor = (o, sk, t) => {
        const v = viewOf(o), k = o._tk ?? 1;
        if (v === "front" || v === "rear") { // the cab is drawn 1.55 m toward the header: its seat sits there too (place + size by the ground model)
          const loc = ({ driver: [0, -192], platform: [v === "front" ? 70 : -70, -176] })[sk]; if (!loc) return null;
          const S = o._stage; if (!S) return loc;
          const [x, y] = tractorAt(o, t), s = o.s || scaleAt(S.plate, y, M13() ? x : undefined), f = o.face || 1, n = nearer(S, x, y, (v === "front" ? 1 : -1) * 1.55, null, vx8(S, o));
          return [(n.x - x) / (f * s) + n.r * loc[0], (n.y - y) / s + n.r * loc[1]];
        }
        const st = M.seats[sk]; return st ? [st[0] * k, st[1]] : null;
      };
      M.riderView = (o, sk, t) => {
        const v = viewOf(o), k = o._tk ?? 1; let view = v === "front" ? "front" : v === "rear" ? "back" : k < 0.45 ? "front" : null;
        if (!view || sk !== "driver") return view && sk === "platform" ? { view, legs: [{ ik: [-7, 0] }, { ik: [7, 0] }], arms: [{ ik: [-14, -40] }, { ik: [14, -40] }] } : null;
        return { view, bob: 34, ht: 2, legs: [{ ik: [-8, -24], bend: "up" }, { ik: [8, -24], bend: "up" }], arms: [{ ik: [-12, -40] }, { ik: [12, -40] }] };
      };
      M.make = (V, o) => {
        const LV = ({ red: { color: "#a8352e", roof: "#232427", cab: "#232427", reel: "#b8402f" }, green: { color: "#4f8a3c", roof: "#e9ebe6", reel: "#d9a83a" } })[o.livery || "red"] || {};
        const col = o.color || LV.color || M.color, dk = shadeHex(col, 0.74), dk2 = shadeHex(col, 0.6), lt = shadeHex(col, 1.18), roof = o.roof || LV.roof || "#e9ebe6", rim = o.rims || "#c9ccc6", reelC = o.reel_color || LV.reel || "#d9a83a", steel = "#5b6066", tyre = "#2b2d2f", cabC = o.cab || LV.cab || col;
        const C = (V.cb = { view: viewOf(o), col, dk, dk2, lt, roof, rim, reelC });
        const G = (C.G = el("g", {}, V.body));
        const wheel = (g, cx, cy, r) => { const w = el("g", { transform: `translate(${cx},${cy})` }, g); el("circle", { r, fill: tyre, stroke: INK, "stroke-width": 2.6 }, w); const sp = el("g", {}, w);
          let d = ""; for (let k = 0; k < 18; k++) { const a = (k / 18) * 2 * Math.PI, c = Math.cos(a), s2 = Math.sin(a), q = (rr, aa) => `${r1(Math.cos(a + aa) * rr)},${r1(Math.sin(a + aa) * rr)}`; d += `M${q(r - 1.5, -0.06)} L${q(r - 7, 0.02)} L${q(r - 1.5, 0.1)} `; void c; void s2; }
          el("path", { d, fill: "none", stroke: "#45484c", "stroke-width": 2.2, "stroke-linejoin": "round" }, sp);
          el("circle", { r: r * 0.56, fill: rim, stroke: INK, "stroke-width": 1.8 }, w); let dh = ""; for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * Math.PI; dh += `M${r1(Math.cos(a) * r * 0.2)},${r1(Math.sin(a) * r * 0.2)} L${r1(Math.cos(a) * r * 0.46)},${r1(Math.sin(a) * r * 0.46)} `; }
          el("path", { d: dh, fill: "none", stroke: shadeHex(rim, 0.7), "stroke-width": 1.4 }, sp); el("circle", { r: r * 0.17, fill: shadeHex(rim, 0.8), stroke: INK, "stroke-width": 1.2 }, w);
          return { sp, r, cx }; };
        C.puffs = []; C.debris = []; C.chaff = []; C.hands = [];
        if (C.view === "side") {
          // the far wheels (behind the body, a little up and back), the under-frame, the body, the tank, auger, stack, cab
          const far = el("g", { transform: "translate(-10,-6)", opacity: 0.9 }, G); C.wfFar = wheel(far, CB.wF[0], -CB.wF[1], CB.wF[1] * 0.96); C.wrFar = wheel(far, CB.wR[0], -CB.wR[1], CB.wR[1] * 0.96);
          P8(G, "M-262,-74 L60,-74 L60,-56 L-262,-56 Z", "#3a3d40", 2);
          P8(G, "M-282,-74 L-282,-176 Q-282,-190 -268,-190 L44,-190 L60,-174 L60,-74 Z", col, 3);
          P8(G, "M-282,-74 L60,-74 L60,-90 L-282,-90 Z", dk, 0);
          L8(G, "M-176,-186 L-176,-92 M-96,-186 L-96,-92 M-16,-186 L-16,-92", dk, 2.2);
          L8(G, "M-274,-170 L-274,-110 M-266,-170 L-266,-110 M-258,-170 L-258,-110 M-250,-170 L-250,-110 M-242,-170 L-242,-110 M-234,-170 L-234,-110 M-226,-170 L-226,-110 M-218,-170 L-218,-110", dk2, 2);
          P8(G, "M-150,-120 L-112,-120 L-112,-110 L-150,-110 Z", dk2, 1.4); // a step
          C.screen = el("g", { transform: "translate(-246,-140)" }, G); el("circle", { r: 15, fill: "#3b3f44", stroke: INK, "stroke-width": 2 }, C.screen);
          C.screenSp = L8(C.screen, "M-12,0 L12,0 M0,-12 L0,12 M-8.5,-8.5 L8.5,8.5 M-8.5,8.5 L8.5,-8.5", "#8a9096", 1.6);
          P8(G, "M-176,-190 L-188,-234 L28,-234 L16,-190 Z", lt, 3); L8(G, "M-182,-214 L22,-214", dk, 1.6); L8(G, "M-190,-236 L30,-236", INK, 3.6); // grain tank + its rail
          P8(G, "M-206,-196 L-214,-198 L-214,-262 L-206,-262 Z", "#2f3236", 2); P8(G, "M-220,-262 L-200,-262 L-204,-270 L-218,-268 Z", "#2f3236", 1.6); // exhaust stack + cap
          el("path", { d: "M-194,-206 L14,-218", fill: "none", stroke: INK, "stroke-width": 11, "stroke-linecap": "round" }, G); el("path", { d: "M-194,-206 L14,-218", fill: "none", stroke: lt, "stroke-width": 6.6, "stroke-linecap": "round" }, G); // unloading auger, folded
          P8(G, "M12,-222 L26,-212 L22,-206 L10,-214 Z", dk, 1.6);
          // feeder house + header + reel: one group turning about the feeder pivot (the header raise)
          C.hdr = el("g", {}, G);
          P8(C.hdr, "M56,-150 L192,-114 L198,-44 L60,-74 Z", dk, 2.6); L8(C.hdr, "M80,-140 L84,-70 M120,-128 L126,-62 M160,-118 L164,-52", dk2, 1.6);
          C.reelArm = P8(C.hdr, "M190,-90 L282,-108 L282,-98 L190,-80 Z", col, 2);
          C.reelBack = el("g", {}, C.hdr);
          P8(C.hdr, "M186,-92 L196,-92 L196,-6 L186,-6 Z", dk2, 1.6);
          C.auger = el("g", { transform: "translate(222,-42)" }, C.hdr); el("circle", { r: 15, fill: "#3b3f44", stroke: INK, "stroke-width": 1.8 }, C.auger); C.augerSp = L8(C.auger, "M-11,-6 L11,6 M-11,6 L11,-6 M0,-13 L0,13", "#9aa1a7", 1.6);
          P8(C.hdr, "M184,-94 L222,-94 L262,-62 L306,-28 L346,-6 L340,-1 L186,-1 Z", col, 2.8); // the end plate (crop divider point at the front)
          L8(C.hdr, "M200,-80 L250,-52 L298,-22", dk, 1.6);
          C.knife = L8(C.hdr, "", "#c9ced3", 2.2); el("path", { d: "M292,-3 L344,-4", fill: "none", stroke: INK, "stroke-width": 1.2 }, C.hdr);
          C.reel = el("g", { transform: "translate(282,-104)" }, C.hdr); C.reelSpk = L8(C.reel, "", "#3a3d40", 2); C.bats = el("g", {}, C.reel);
          el("circle", { r: 6, fill: "#3a3d40", stroke: INK, "stroke-width": 1.4 }, C.reel);
          C.debG = el("g", {}, C.hdr); for (let k = 0; k < 14; k++) C.debris.push(L8(C.debG, "", k % 3 ? "#d8bd6a" : "#b99a4a", 1.8));
          // wheels (near side), the cab platform, ladder, cab
          C.wF = wheel(G, CB.wF[0], -CB.wF[1], CB.wF[1]); C.wR = wheel(G, CB.wR[0], -CB.wR[1], CB.wR[1]);
          P8(G, "M30,-104 Q92,-136 156,-104 L156,-98 Q92,-128 30,-98 Z", dk, 1.6); // front mudguard
          P8(G, "M-252,-84 Q-212,-104 -172,-84 L-172,-80 Q-212,-98 -252,-80 Z", dk, 1.4);
          P8(G, "M-2,-176 L172,-176 L172,-170 L-2,-170 Z", "#3a3d40", 1.6); // platform deck
          L8(G, "M4,-176 L4,-208 L168,-208 L168,-176 M86,-176 L86,-208", INK, 3); L8(G, "M4,-176 L4,-208 L168,-208 L168,-176 M86,-176 L86,-208", "#d9dcd6", 1.4);
          { let d = `M${CB.ladFoot[0] - 8},0 L${CB.ladTop[0] - 8},${CB.ladTop[1]} M${CB.ladFoot[0] + 8},0 L${CB.ladTop[0] + 8},${CB.ladTop[1]}`; for (let k = 1; k < 9; k++) { const u = k / 9, xx = lerp(CB.ladFoot[0], CB.ladTop[0], u), yy = lerp(0, CB.ladTop[1], u); d += ` M${r1(xx - 8)},${r1(yy)} L${r1(xx + 8)},${r1(yy)}`; }
            L8(G, d, INK, 3.8); L8(G, d, "#cfd3d6", 1.8); }
          P8(G, "M26,-176 L26,-250 L146,-250 L160,-176 Z M32,-244 L140,-244 L153,-184 L32,-184 Z", cabC, 2.6, { "fill-rule": "evenodd" }); // the cab frame (the glass is a hole)
          el("path", { d: "M32,-244 L140,-244 L153,-184 L32,-184 Z", fill: "#a9c9d6", "fill-opacity": o.glass ?? 0.26, stroke: INK, "stroke-width": 1.6 }, G);
          L8(G, "M118,-244 L120,-184", INK, 3); L8(G, "M48,-238 L70,-238 M128,-238 L136,-228", "#ffffff", 1.6, { opacity: 0.55 });
          C.handG = el("g", {}, G);
          P8(G, "M12,-262 L162,-262 L166,-250 L8,-250 Z", roof, 2.4); P8(G, "M150,-270 L164,-270 L164,-262 L150,-262 Z M126,-270 L140,-270 L140,-262 L126,-262 Z", "#cfd3d6", 1.4);
          L8(G, "M152,-236 L178,-226", INK, 2.4); P8(G, "M174,-242 L182,-242 L184,-218 L176,-218 Z", "#2e3134", 1.4); // mirror
          C.lamp = [[157, -266], [133, -266]].map(([lx, ly]) => el("ellipse", { cx: lx + 60, cy: ly + 40, rx: 70, ry: 20, fill: "#fff2b0", opacity: 0 }, G));
        } else if (C.view === "front") {
          C.gp = {}; const gp = (k) => (C.gp[k] = el("g", {}, G));
          const RW = gp("rw"); for (const sx of [-1, 1]) P8(RW, `M${sx * 72 - 16},-76 L${sx * 72 + 16},-76 L${sx * 72 + 16},0 L${sx * 72 - 16},0 Z`, tyre, 2);
          const B = gp("body"); P8(B, "M-98,-72 L98,-72 L98,-182 L-98,-182 Z", dk, 2.6); P8(B, "M-104,-182 L-116,-236 L-60,-236 L-60,-182 Z M104,-182 L116,-236 L60,-236 L60,-182 Z", lt, 2.6); L8(B, "M-118,-238 L-60,-238 M60,-238 L118,-238", INK, 3.4);
          P8(B, "M-84,-236 L-76,-236 L-76,-266 L-84,-266 Z", "#2f3236", 1.6); P8(B, "M-88,-266 L-72,-266 L-76,-272 L-86,-272 Z", "#2f3236", 1.4);
          const FW = gp("fw"); C.lugs = [];
          for (const sx of [-1, 1]) { P8(FW, `M${sx * 128 - 26},-108 Q${sx * 128},-118 ${sx * 128 + 26},-108 L${sx * 128 + 26},-6 Q${sx * 128},4 ${sx * 128 - 26},-6 Z`, tyre, 2.6); C.lugs.push(L8(FW, "", "#45484c", 2.4)); P8(FW, `M${sx * 128 - 30},-122 Q${sx * 128},-132 ${sx * 128 + 30},-122 L${sx * 128 + 30},-114 Q${sx * 128},-124 ${sx * 128 - 30},-114 Z`, dk, 1.4); }
          const CAB = gp("cab");
          P8(CAB, "M-62,-176 L-62,-252 L62,-252 L62,-176 Z M-54,-244 L54,-244 L54,-184 L-54,-184 Z", cabC, 2.6, { "fill-rule": "evenodd" });
          el("path", { d: "M-54,-244 L54,-244 L54,-184 L-54,-184 Z", fill: "#a9c9d6", "fill-opacity": o.glass ?? 0.26, stroke: INK, "stroke-width": 1.6 }, CAB);
          L8(CAB, "M-44,-238 L-20,-238 M30,-238 L44,-226", "#ffffff", 1.6, { opacity: 0.55 });
          C.handG = el("g", {}, CAB);
          P8(CAB, "M-76,-264 L76,-264 L74,-252 L-74,-252 Z", roof, 2.4); C.lamp = [-50, 50].map((lx) => { P8(CAB, `M${lx - 7},-272 L${lx + 7},-272 L${lx + 7},-264 L${lx - 7},-264 Z`, "#cfd3d6", 1.2); return el("ellipse", { cx: lx, cy: -268, rx: 26, ry: 18, fill: "#fff2b0", opacity: 0 }, CAB); });
          P8(CAB, "M-100,-176 L100,-176 L100,-170 L-100,-170 Z", "#3a3d40", 1.4); L8(CAB, "M-98,-176 L-98,-206 L98,-206 L98,-176", INK, 3); L8(CAB, "M-98,-176 L-98,-206 L98,-206 L98,-176", "#d9dcd6", 1.4);
          { let d = "M102,0 L102,-176 M118,0 L118,-176"; for (let k = 1; k < 9; k++) d += ` M102,${r1(-k * 19.5)} L118,${r1(-k * 19.5)}`; L8(CAB, d, INK, 3.6); L8(CAB, d, "#cfd3d6", 1.7); }
          for (const sx of [-1, 1]) { L8(CAB, `M${sx * 62},-236 L${sx * 92},-226`, INK, 2.4); P8(CAB, `M${sx * 92 - 4},-242 L${sx * 92 + 4},-242 L${sx * 92 + 4},-216 L${sx * 92 - 4},-216 Z`, "#2e3134", 1.2); }
          const FD = gp("fd"); P8(FD, "M-62,-150 L62,-150 L62,-50 L-62,-50 Z", dk2, 2.4);
          const H = gp("hdr"); C.reelBack = el("g", {}, H);
          P8(H, "M-252,-72 L252,-72 L252,-14 L-252,-14 Z", dk, 2.4); P8(H, "M-258,-14 L258,-14 L264,0 L-264,0 Z", col, 2.2);
          C.augF = L8(H, "", "#9aa1a7", 2); P8(H, "M-240,-46 L240,-46 L240,-22 L-240,-22 Z", "#3b3f44", 1.6, { "fill-opacity": 0.55 });
          for (const sx of [-1, 1]) P8(H, `M${sx * 252},-84 L${sx * 266},-80 L${sx * 266},-6 L${sx * 259},2 L${sx * 252},-6 Z`, col, 2.2);
          C.knife = L8(H, "", "#c9ced3", 2);
          C.reelFront = el("g", {}, H);
          C.debG = el("g", {}, H); for (let k = 0; k < 16; k++) C.debris.push(L8(C.debG, "", k % 3 ? "#d8bd6a" : "#b99a4a", 1.8));
        } else {
          C.gp = {}; const gp = (k) => (C.gp[k] = el("g", {}, G));
          const H = gp("hdr"); P8(H, "M-252,-74 L252,-74 L252,-8 L-252,-8 Z", dk, 2.4); for (const sx of [-1, 1]) P8(H, `M${sx * 252},-86 L${sx * 266},-82 L${sx * 266},-4 L${sx * 252},-4 Z`, col, 2);
          C.reelFront = el("g", {}, H);
          C.debG = el("g", {}, H); for (let k = 0; k < 12; k++) C.debris.push(L8(C.debG, "", k % 3 ? "#d8bd6a" : "#b99a4a", 1.8));
          const FW = gp("fw"); C.lugs = [];
          for (const sx of [-1, 1]) { P8(FW, `M${sx * 128 - 26},-108 Q${sx * 128},-118 ${sx * 128 + 26},-108 L${sx * 128 + 26},-6 Q${sx * 128},4 ${sx * 128 - 26},-6 Z`, tyre, 2.6); C.lugs.push(L8(FW, "", "#45484c", 2.4)); }
          const CAB = gp("cab"); P8(CAB, "M-62,-176 L-62,-252 L62,-252 L62,-176 Z M-50,-244 L50,-244 L50,-190 L-50,-190 Z", cabC, 2.6, { "fill-rule": "evenodd" });
          el("path", { d: "M-50,-244 L50,-244 L50,-190 L-50,-190 Z", fill: "#a9c9d6", "fill-opacity": o.glass ?? 0.26, stroke: INK, "stroke-width": 1.6 }, CAB);
          P8(CAB, "M-76,-264 L76,-264 L74,-252 L-74,-252 Z", roof, 2.4);
          const T = gp("tank"); P8(T, "M-104,-176 L-116,-232 L116,-232 L104,-176 Z", lt, 2.6); L8(T, "M-118,-234 L118,-234", INK, 3.4);
          const R = gp("rear"); P8(R, "M-98,-62 L98,-62 L98,-196 L-98,-196 Z", col, 2.8); P8(R, "M-98,-62 L98,-62 L98,-78 L-98,-78 Z", dk, 0);
          L8(R, "M-80,-178 L80,-178 M-80,-168 L80,-168 M-80,-158 L80,-158 M-80,-148 L80,-148 M-80,-138 L80,-138 M-80,-128 L80,-128 M-80,-118 L80,-118", dk2, 2.2);
          P8(R, "M74,-196 L82,-196 L82,-268 L74,-268 Z", "#2f3236", 1.6); P8(R, "M70,-268 L86,-268 L84,-276 L72,-274 Z", "#2f3236", 1.4);
          for (const sx of [-1, 1]) P8(R, `M${sx * 90 - 5},-100 L${sx * 90 + 5},-100 L${sx * 90 + 5},-86 L${sx * 90 - 5},-86 Z`, "#c43a2e", 1.2);
          C.spread = [-34, 34].map((cx) => { const g = el("g", { transform: `translate(${cx},-50)` }, R); el("ellipse", { rx: 22, ry: 9, fill: "#3b3f44", stroke: INK, "stroke-width": 1.8 }, g); return L8(g, "", "#9aa1a7", 2); });
          const RW = gp("rw"); for (const sx of [-1, 1]) P8(RW, `M${sx * 72 - 17},-76 Q${sx * 72},-82 ${sx * 72 + 17},-76 L${sx * 72 + 17},-4 Q${sx * 72},2 ${sx * 72 - 17},-4 Z`, tyre, 2.4); L8(RW, "M-56,-38 L56,-38", INK, 6);
        }
        // reel bats (side: end-on dots + tines; front / rear: bars across)
        C.batEls = []; const host = C.view === "side" ? C.bats : C.reelFront;
        for (let k = 0; k < 6; k++) C.batEls.push({ ink: L8(host, "", INK, C.view === "side" ? 6 : 5.2), c: L8(host, "", reelC, C.view === "side" ? 3.2 : 2.8), tine: L8(host, "", "#2c2f33", 1.2), back: C.view === "front" ? { ink: L8(C.reelBack, "", INK, 4), c: L8(C.reelBack, "", shadeHex(reelC, 0.7), 2.2) } : null });
        if (C.view !== "side") { C.reelEnds = L8(C.reelFront, "", "#3a3d40", 2); const host2 = C.view === "front" ? C.reelBack : C.reelFront, sh = L8(host2, "M-250,-112 L250,-112", INK, 7), sh2 = L8(host2, "M-250,-112 L250,-112", "#6b7076", 3.6); host2.insertBefore(sh2, host2.firstChild); host2.insertBefore(sh, host2.firstChild);
          for (const sx of [-1, 1]) { el("ellipse", { cx: sx * 250, cy: -112, rx: 7, ry: 46, fill: "none", stroke: INK, "stroke-width": 2 }, C.reelFront); el("circle", { cx: sx * 250, cy: -112, r: 6, fill: "#3a3d40", stroke: INK, "stroke-width": 1.4 }, C.reelFront); } }
        // exhaust puffs + chaff (in front of everything)
        const fx = el("g", {}, G);
        for (let k = 0; k < 7; k++) C.puffs.push(el("circle", { r: 4, fill: "#5d6064", opacity: 0 }, fx));
        for (let k = 0; k < 16; k++) C.chaff.push(el("ellipse", { rx: 3, ry: 1.4, fill: "#d9c690", opacity: 0 }, fx));
        C.dust = [0, 1, 2, 3].map(() => el("ellipse", { fill: "#d6c79c", opacity: 0 }, fx));
        C.choke = el("g", {}, fx); C.chokeS = []; for (let k = 0; k < 12; k++) C.chokeS.push(L8(C.choke, "", k % 2 ? "#d8bd6a" : "#a8893e", 2));
        // the slapping hands (made per slap)
        const SL = (o.slap || []).map((q) => (typeof q === "number" ? { t: q } : q));
        const hand8 = () => ({ arm: L8(C.handG, "", INK, 8.4), armC: L8(C.handG, "", "#a3b496", 5.4), palm: P8(C.handG, "", "#a3b496", 1.7), fing: L8(C.handG, "", INK, 4.4), fingC: L8(C.handG, "", "#a3b496", 2.4) });
        C.slaps = SL.map((q, i) => ({ q, u: q.u ?? fr8(`${o.id}|sl${i}`) * 0.8 + 0.1, smear: L8(C.handG, "", "#cfd6d2", 5, { opacity: 0 }), H: q.pair === false ? [hand8()] : [hand8(), hand8()] }));
      };
      M.makeTop = (V) => { if (V.light) V.light.setAttribute("r", 0); if (V.glow) V.glow.setAttribute("rx", 0); V.puffs.forEach(rmEl); V.puffs.length = 0; };
      // ---- draw (after the base: body transform, vib, tilt are set)
      M.draw = (V, o, t, k) => {
        const C = V.cb; if (!C) return;
        const S = o._stage, run = run8(o, t), hk = hdr8(o, t), ra = reelAng(o, t), dieT = o.die != null && o.die !== false ? o.die : o.choke != null ? o.choke + 1.3 : null;
        const cut = cutting8(o, t) && o.cut !== false && S ? speed8(o, t, S) > 0.25 : false;
        // the turn: narrow the drawing about its middle
        if ((o._tk ?? 1) < 0.999) { const tr = V.g.getAttribute("transform") || ""; V.g.setAttribute("transform", tr.replace(/scale\(([-\d.]+),([-\d.]+)\)/, (m, sx, sy) => `scale(${(+sx * o._tk).toFixed(3)},${sy})`)); }
        const seed = hash(String(o.id || "cb")) % 97;
        // knife (oscillates while running)
        const kn = run && !(o.choke != null && t >= o.choke) ? Math.sin(t * 70) * 1.6 : 0;
        if (C.view === "side") {
          C.hdr.setAttribute("transform", hk > 0.001 ? `rotate(${r1(-hk * 10)},60,-130)` : "");
          const rot = () => (k.x - o.x) / Math.max(0.01, k.s) / D2R;
          for (const [W, r] of [[C.wF, CB.wF[1]], [C.wR, CB.wR[1]], [C.wfFar, CB.wF[1]], [C.wrFar, CB.wR[1]]]) W.sp.setAttribute("transform", `rotate(${r1(rot() / r)})`);
          let dk = ""; for (let x = 292; x < 344; x += 5) dk += `M${r1(x + kn)},-3 L${r1(x + 2.5 + kn)},-7 L${r1(x + 5 + kn)},-3 `; C.knife.setAttribute("d", dk);
          C.augerSp.setAttribute("transform", `rotate(${r1(ra * 1.6)})`); C.screenSp.setAttribute("transform", `rotate(${r1(run ? t * 400 : 0)})`);
          // the reel: 6 spokes + bats with tines hanging down (the cam keeps them pointing down-back)
          let ds = ""; C.batEls.forEach((B, i) => { const a = (ra + i * 60) * D2R, bx = Math.cos(a) * 44, by = Math.sin(a) * 44; ds += `M0,0 L${r1(bx)},${r1(by)} `;
            const d = `M${r1(bx - 0.5)},${r1(by - 0.5)} L${r1(bx + 0.5)},${r1(by + 0.5)}`; B.ink.setAttribute("d", d); B.c.setAttribute("d", d); B.tine.setAttribute("d", `M${r1(bx)},${r1(by)} l-3,14 M${r1(bx + 2)},${r1(by)} l-1,13`); });
          C.reelSpk.setAttribute("d", ds);
        } else {
          // depth groups: a part `d` metres nearer the camera is drawn at its own place and size (perspective from the plate's ground line)
          const sgn = C.view === "front" ? 1 : -1, Gv = S ? gm(S, k.x, k.y) : null;
          const place = (g, dm, dy) => { if (!g) return; if (!Gv) { g.setAttribute("transform", dy ? `translate(0,${r1(dy)})` : ""); return; } const n = nearer(S, k.x, k.y, sgn * dm, Gv, vx8(S, o)); g.setAttribute("transform", `translate(${r1((n.x - k.x) / (k.f * k.s))},${r1((n.y - k.y) / k.s + (dy || 0) * n.r)}) scale(${r3(n.r)})`); return n; };
          const hd = place(C.gp.hdr, CB.frontM - 0.9, -hk * 46); place(C.gp.fd, 3.2, -hk * 20); place(C.gp.fw, CB.wF[0] / UM); place(C.gp.cab, 1.55); place(C.gp.body, -1.4); place(C.gp.tank, -1.4); place(C.gp.rw, CB.wR[0] / UM); place(C.gp.rear, -CB.rearM + 0.2);
          if (o.z == null && hd && C.view === "front") o._z = hd.y + 2; // sorted at the header's front (the nearest part)
          if (o.z == null && C.view === "rear" && C.gp.rw) { const n = nearer(S, k.x, k.y, CB.rearM, Gv, vx8(S, o)); o._z = n.y + 2; }
          const tread = ((k.x - o.x) * 0 + Math.hypot(k.x - o.x, k.y - o.y) / Math.max(0.01, k.s)) % 20;
          (C.lugs || []).forEach((Lg, i) => { const cx = (i ? 1 : -1) * 128; let d = ""; for (let yy = -104 + (sgn > 0 ? tread : 20 - tread); yy < -6; yy += 20) d += `M${cx - 22},${r1(yy)} L${cx},${r1(yy + 6)} L${cx + 22},${r1(yy)} `; Lg.setAttribute("d", d); });
          if (C.knife) { let d = ""; for (let x = -252; x < 252; x += 8) d += `M${r1(x + kn)},-2 L${r1(x + 4 + kn)},-7 L${r1(x + 8 + kn)},-2 `; C.knife.setAttribute("d", d); }
          if (C.augF) { let d = ""; const off = (ra * 0.6) % 24; for (let x = -240 + off; x < 240; x += 24) d += `M${r1(x)},-44 L${r1(x + 10)},-24 `; C.augF.setAttribute("d", d); }
          (C.spread || []).forEach((sp, i) => { const a = (run ? t * 900 : 0) * (i ? 1 : -1) * D2R; sp.setAttribute("d", `M${r1(-20 * Math.cos(a))},${r1(-8 * Math.sin(a))} L${r1(20 * Math.cos(a))},${r1(8 * Math.sin(a))}`); });
          // reel: bats as bars across the header; y = cy − r cos φ, front half (sin φ > 0) in front of the trough, back half behind
          const cy = -112, R = 44; let de = ""; C.batEls.forEach((B, i) => { const a = (ra + i * 60) * D2R, y = cy - R * Math.cos(a), zf = Math.sin(a) * sgn, d = `M-246,${r1(y)} L246,${r1(y)}`;
            let tn = ""; for (let x = -236; x <= 236; x += 26) tn += `M${x},${r1(y)} l0,${r1(10 + 3 * zf)} `;
            if (zf >= 0 || !B.back) { B.ink.setAttribute("d", d); B.c.setAttribute("d", d); B.tine.setAttribute("d", tn); if (B.back) { B.back.ink.setAttribute("d", ""); B.back.c.setAttribute("d", ""); } }
            else { B.ink.setAttribute("d", ""); B.c.setAttribute("d", ""); B.tine.setAttribute("d", ""); B.back.ink.setAttribute("d", d); B.back.c.setAttribute("d", d); }
            de += `M-248,${cy} L-248,${r1(y)} M248,${cy} L248,${r1(y)} `; });
          C.reelEnds.setAttribute("d", de);
        }
        // header debris: wheat ears / stalks tumbling over the cutter bar into the header while it cuts
        C.debris.forEach((p, i) => {
          if (!cut) { p.setAttribute("d", ""); return; }
          const ph = ((t * 1.7 + fr8(`${seed}|d${i}`)) % 1), r = fr8(`${seed}|e${i}`);
          let x0, y0, x1, y1;
          if (C.view === "side") { x0 = 344 - ph * 120 + r * 6; y0 = -8 - 54 * Math.sin(Math.PI * ph) * (0.5 + 0.6 * r); }
          else { x0 = (r * 2 - 1) * 240; y0 = -6 - 50 * ph * (0.6 + 0.6 * r) + (C.view === "rear" ? -20 : 0); }
          const a = ph * 9 + r * 6; x1 = x0 + Math.cos(a) * 9; y1 = y0 + Math.sin(a) * 9;
          p.setAttribute("d", `M${r1(x0)},${r1(y0)} L${r1(x1)},${r1(y1)}`);
        });
        // chaff: a fan of straw thrown out of the back (side: behind the tail; rear: at the spreader) + dust round the header
        C.chaff.forEach((e, i) => {
          if (!cut) { e.setAttribute("opacity", 0); return; }
          const ph = ((t * 1.3 + i / C.chaff.length) % 1), r = fr8(`${seed}|c${i}`);
          let x, y; if (C.view === "side") { x = CB.tail - 10 - ph * (90 + 70 * r); y = -70 + ph * 40 + (r - 0.5) * 50 * ph - 30 * Math.sin(Math.PI * ph); }
          else if (C.view === "rear") { x = (r * 2 - 1) * (40 + 220 * ph); y = -50 + 30 * ph - 20 * Math.sin(Math.PI * ph); } else { x = (r * 2 - 1) * 200; y = -150 - 60 * ph; }
          e.setAttribute("cx", r1(x)); e.setAttribute("cy", r1(y)); e.setAttribute("rx", r1(2.5 + 3 * ph)); e.setAttribute("ry", r1(1.2 + 1.2 * ph)); e.setAttribute("opacity", r3(0.75 * (1 - ph)));
        });
        C.dust.forEach((e, i) => {
          if (!cut) { e.setAttribute("opacity", 0); return; }
          const ph = ((t * 0.7 + i / 4) % 1), hx = C.view === "side" ? 300 - 40 * i : (i - 1.5) * 150, hy = C.view === "side" ? -30 : -30;
          e.setAttribute("cx", r1(hx - (C.view === "side" ? ph * 60 : 0))); e.setAttribute("cy", r1(hy - ph * 40)); e.setAttribute("rx", r1(30 + 50 * ph)); e.setAttribute("ry", r1(12 + 18 * ph)); e.setAttribute("opacity", r3(0.28 * (1 - ph)));
        });
        // the choke: a burst of straw out of the header and the reel stopped dead
        { const ct = o.choke != null ? t - o.choke : -1; C.chokeS.forEach((p, i) => { if (ct < 0 || ct > 1.4) { p.setAttribute("d", ""); return; } const r = fr8(`${seed}|k${i}`), a = -Math.PI * (0.15 + 0.7 * r), v = 60 + 90 * fr8(`${seed}|kv${i}`), cx = C.view === "side" ? 300 : (r - 0.5) * 300, cy = -40;
          const x = cx + Math.cos(a) * v * ct * (C.view === "side" ? 1 : 0.6), y = cy + Math.sin(a) * v * ct + 140 * ct * ct, an = ct * 12 + i; p.setAttribute("d", `M${r1(x)},${r1(y)} l${r1(Math.cos(an) * 8)},${r1(Math.sin(an) * 8)}`); }); }
        // exhaust: grey while it runs; black at the start, at the choke and the last puff when it dies
        { const st = (o.run || []).find((w) => t >= w[0] && t < w[0] + 1.6), sx = C.view === "side" ? -210 : C.view === "front" ? -80 : 78, sy = -272, black = st || (o.choke != null && t >= o.choke && t < o.choke + 1.6), lastT = dieT != null ? t - dieT : -1;
          C.puffs.forEach((p, i) => {
            let age, on2 = false, blk = black, big = 1;
            if (run) { age = ((t * (st ? 2.2 : 1.1) + i / C.puffs.length) % 1); on2 = true; }
            else if (lastT >= 0 && lastT < 2.2 && i < 3) { age = clamp((lastT - i * 0.12) / 2, 0, 1); on2 = lastT >= i * 0.12; blk = true; big = 1.7; }
            if (!on2) { p.setAttribute("opacity", 0); return; }
            p.setAttribute("cx", r1(sx - age * (C.view === "side" ? 70 : 20) + (C.view === "side" ? 0 : (i % 2 ? 10 : -10) * age))); p.setAttribute("cy", r1(sy - age * 70)); p.setAttribute("r", r1((5 + age * 18) * big));
            p.setAttribute("fill", blk ? "#1e1f21" : "#6b6e72"); p.setAttribute("opacity", r3((blk ? 0.8 : 0.5) * (1 - age)));
          }); }
        if (C.lamp) { const lit = inRanges(o.lights, t); C.lamp.forEach((e) => e.setAttribute("opacity", lit ? 0.5 : 0)); }
        // slapping hands on the cab glass: up from below the glass edge, slap flat, drag down and drop away (a dusty smear fades)
        if (C.slaps.length) {
          const gb = C.view === "side" ? -184 : -184, xs = C.view === "side" ? (u) => 38 + u * 104 : (u) => -50 + u * 100;
          C.slaps.forEach((SLp) => {
            const q = SLp.q, du = q.dur ?? 1.6, tau = t - q.t, x0 = xs(SLp.u);
            const off = (Hn) => { for (const e of [Hn.arm, Hn.armC, Hn.palm, Hn.fing, Hn.fingC]) e.setAttribute("d", ""); };
            if (tau < 0 || tau > du + 1.6) { SLp.H.forEach(off); SLp.smear.setAttribute("opacity", 0); return; }
            SLp.H.forEach((Hn, j) => {
              const lag = j * 0.12, tj = tau - lag, x = x0 + (j ? 17 : 0), lean = j ? 5 : -4;
              if (tj < 0 || tj > du) { off(Hn); return; }
              const up = EASE.out(clamp(tj / 0.2, 0, 1)), down = EASE.in(clamp((tj - du * 0.5) / (du * 0.5), 0, 1)), py = gb + 10 - up * (32 + 4 * j) + down * 44, sq = tj > 0.18 && tj < 0.3 ? 0.84 : 1;
              const d = `M${r1(x - lean * 2)},${r1(gb + 26)} L${r1(x)},${r1(py + 9)}`; Hn.arm.setAttribute("d", d); Hn.armC.setAttribute("d", d);
              const w = 7.4 / sq, h = 8.6 * sq; Hn.palm.setAttribute("d", `M${r1(x - w)},${r1(py + 8)} C${r1(x - w - 1.5)},${r1(py - 2)} ${r1(x - w + 1)},${r1(py - h)} ${r1(x)},${r1(py - h)} C${r1(x + w - 1)},${r1(py - h)} ${r1(x + w + 1.5)},${r1(py - 2)} ${r1(x + w)},${r1(py + 8)} Z`);
              let df = ""; for (const [fx, fl] of [[-5.4, 6.5], [-1.8, 8.5], [1.8, 8], [5.4, 6]]) df += `M${r1(x + fx)},${r1(py - h + 2)} l${r1(fx * 0.25)},${r1(-fl * sq)} `; df += `M${r1(x - w + 0.5)},${r1(py + 1)} l-5,-3`;
              Hn.fing.setAttribute("d", df); Hn.fingC.setAttribute("d", df);
            });
            const sm = clamp(tau - du * 0.5, 0, du * 0.5); SLp.smear.setAttribute("d", sm > 0 ? `M${r1(x0)},${r1(gb - 24)} L${r1(x0 + 1)},${r1(gb - 24 + sm * 34)} M${r1(x0 + 17)},${r1(gb - 26)} L${r1(x0 + 18)},${r1(gb - 26 + sm * 30)}` : ""); SLp.smear.setAttribute("opacity", r3(sm > 0 ? 0.42 * clamp(1 - (tau - du) / 1.6, 0, 1) : 0));
          });
        }
      };
    }

    // ================================================================ (2) step `climb_cab` — up the combine's ladder into the cab (and down)
    // actor step `{ t, climb_cab: { vehicle: "<combine id>", dur? (2.2 s up the ladder), seat? ("driver"), down?: true } }` — UP: from the
    // ladder foot (put the actor there first) it climbs the ladder (gait `climb_back`, drawn in front of the machine), steps along the
    // platform to the cab door and from then on rides the seat (`ride` / `seat` / `rideOn` written for you unless the actor has its own).
    // DOWN: off the seat at t (end your `rideOn` there), out on the platform, down the ladder to the foot. Fixed `s` = the machine's size
    // (written when the actor has none). The machine must stand still while it is climbed.
    function preClimb(S) {
      for (const A of Object.values(S.actors || {})) {
        if (!A || !Array.isArray(A.do)) continue; let ch = false;
        for (const st of A.do.slice()) {
          const K = st && st.climb_cab; if (!K || st._cc8) continue; hid(st, "_cc8", true);
          const vo = objOf(S, K.vehicle || K); if (!isComb(vo)) continue;
          const t0 = st.t ?? 0, du = K.dur ?? 2.2, [vx, vy] = tractorAt(vo, t0), cp = V24 && V24.isMesh(vo) ? V24.climbPts(vo, t0) : null, f = cp ? cp.f : face8(vo, t0).f, vs = vo.s || scaleAt(S.plate, vy, vx), P = (q) => [vx + f * q[0] * vs, vy + q[1] * vs]; // motion 24: cp = the ladder in 3-D
          const foot = cp ? cp.foot : P(CB.ladFoot), top = cp ? cp.top : P(CB.ladTop), plat = cp ? cp.plat : P(CB.plat), add = (q) => { hid(q, "_cc8", true); A.do.push(q); };
          if (A.s == null) A.s = vs;
          if (!K.down) {
            add({ t: t0, z: vy + 4 }); add({ t: t0, go: { to: top, gait: "climb_back", dur: du } }); add({ t: t0 + du, go: { to: plat, gait: "walk", dur: 0.6 } }); add({ t: t0 + du, face: f });
            if (!A.ride) { A.ride = vo.id; A.seat = K.seat || "driver"; A.rideOn = [[t0 + du + 0.62, 1e9]]; }
          } else {
            add({ t: t0, go: { to: plat, dur: 0.001 } }); add({ t: t0, z: vy + 4 }); add({ t: t0 + 0.05, go: { to: top, gait: "walk", dur: 0.5 } });
            add({ t: t0 + 0.6, go: { to: foot, gait: "climb_back", dur: du } }); add({ t: t0 + 0.6 + du, z: null });
          }
          ch = true;
        }
        if (ch) A.do.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
      }
    }

    // ================================================================ (3) crowd kill `harvest` — the header takes the dead down
    // crowd `kill: { harvest: "<combine id>" | "<reel_pov id>" (the cab POV: swept down under the painted header as they reach its top), at? (0), frac? (1), band? (m, 4.5: half the header's width), body? (m, 1.9: half the wheel
    //   track — these are run over by the wheels too, and lie flattened), falls?: { swept, knocked, crumple, over, back, spun } (weights,
    //   default .3 / .2 / .15 / .12 / .13 / .1), wade?: depth (0.45: the living stand waist-deep in the uncut wheat — off where the swath is
    //   cut and once they fall), jitter? }` — each member is struck the moment the lowered header (on a RUNNING combine) reaches it:
    //   swept (a reel bat across the head: folds toward the machine), knocked (the cutter bar takes the shins: folds over the header),
    //   crumple (straight down into the header), over (tossed up over the reel onto the table), back (thrown ahead, flat, then the
    //   header runs over it), spun (caught by the header's end: spun out of the swath, lies beside it). A dry puff on the body, eyes shut;
    //   side view: it goes under the header (hidden while the machine passes over it) and shows again flattened in the stubble with a dust
    //   puff once the tail (the wheels' track) or the header (outside the track) has passed; the wheels bump over it. Front / rear view:
    //   the machine covers it by depth. Members the header never reaches live.
    const HV_W = { swept: 0.3, knocked: 0.2, crumple: 0.15, over: 0.12, back: 0.13, spun: 0.1 }, HV_DUR = { swept: 0.5, knocked: 0.45, crumple: 0.6, over: 0.75, back: 0.65, spun: 0.6 };
    function hvEvents(S, C, members, W) {
      const out = members.map(() => null), vo = objOf(S, W.harvest);
      if (vo && vo.type === "reel_pov") { // POV: each member that walks into the reel's top edge (box y0) while it turns is swept down under the header
        const [, y0, , y1] = vo.box, J0 = joints(C.kind === "zombie" ? POSE.z_stand() : POSE.stand()), reach = W.reach ?? 12, T1 = (S.shotDur || 8) + 0.5;
        members.forEach((m, i) => { if (((m.ph * 613.7) % 1) >= (W.frac ?? 1)) return;
          for (let t = Math.max(0, W.at ?? 0); t <= T1; t += 1 / 30) { if (reelSpeed(vo, t) < 0.2) continue; const p = crowdState(C, m, crowdClock(C, t)); if (p.y < y0 - reach) continue;
            const ms = scaleAt(S.plate, p.y, p.x, C.ground) * (C.scale || 1), r = fr8(`${C.seed ?? 0}|hp|${i}`);
            out[i] = { kind: "hv", t: crowdClock(C, t), tc: t, rs: "swept", style: r < 0.6 ? "fwd" : "crumple", face: p.dir || m.face || 1, dur: 0.5, lift: 0, p0: [p.x, p.y], p1: [p.x, lerp(y0, y1, 0.75)], s0: ms, s1: ms * 1.15, vo, view: "pov", inner: false, J0, vy: y1 };
            break; } });
        return out;
      }
      if (!isComb(vo)) return out;
      if (V24 && V24.isMesh(vo)) return V24.hv(S, C, members, W, vo, { HV_W, HV_DUR }); // motion 24: the header edge in 3-D
      const view = vo.view || "side", band = W.band ?? 4.5, inner = W.body ?? 1.9, T1 = (S.shotDur || 8) + 0.5, frac = W.frac ?? 1, Wt = W.falls || HV_W;
      const keys = Object.keys(HV_W).filter((q) => (Wt[q] || 0) > 0), tot = keys.reduce((a, q) => a + Wt[q], 0) || 1;
      const done = members.map((m) => ((m.ph * 613.7) % 1) >= frac), J0 = joints(C.kind === "zombie" ? POSE.z_stand() : POSE.stand());
      const bumps = [];
      for (let t = Math.max(0, W.at ?? 0); t <= T1; t += 1 / 30) {
        if (!cutting8(vo, t)) continue;
        const [vx, vy] = tractorAt(vo, t), f = face8(vo, t).f, vs = vo.s || scaleAt(S.plate, vy, vx), Gv = gm(S, vx, vy), Zv = depthM(S, vx, vy, Gv);
        const H = view === "side" ? { x: vx + f * CB.front * vs, xb: vx + f * CB.hback * vs } : (() => { const sg = view === "front" ? 1 : -1, a = nearer(S, vx, vy, sg * CB.frontM, Gv, vx8(S, vo)), b = nearer(S, vx, vy, sg * CB.hbackM, Gv, vx8(S, vo)); return { Zf: depthM(S, a.x, a.y, Gv), Zb: depthM(S, b.x, b.y, Gv) }; })();
        members.forEach((m, i) => {
          if (done[i]) return;
          const tz = crowdClock(C, t), p = crowdState(C, m, tz), Zm = depthM(S, p.x, p.y, Gv), hm = Gv.hAt(p.y), ms = scaleAt(S.plate, p.y, p.x, C.ground) * (C.scale || 1);
          let lat, hit = false;
          if (view === "side") { lat = Zv + CB.half - Zm; hit = Math.abs(lat) <= band && (H.x - (p.x - f * 6 * ms)) * f >= 0 && (p.x - H.xb) * f >= 0; }
          else { const VX = vx8(S, vo), xc = VX + (vx - VX) * (Zv / Zm); lat = (p.x - xc) / (hm / 1.75); hit = Math.abs(lat) <= band && (view === "front" ? H.Zf <= Zm + 0.25 && Zm <= H.Zb + 0.3 : H.Zf >= Zm - 0.25 && Zm >= H.Zb - 0.3); }
          if (!hit) return;
          done[i] = true;
          const r = fr8(`${C.seed ?? 0}|hv|${i}|${m.ph}`), r2 = fr8(`${C.seed ?? 0}|hv2|${i}`), r3_ = fr8(`${C.seed ?? 0}|hv3|${i}`);
          const outer = Math.abs(lat) > band * 0.66;
          let acc = 0, rs = keys[keys.length - 1]; for (const q of keys) { acc += Wt[q] / tot; if (r < acc) { rs = q; break; } }
          if (rs === "spun" && !outer) rs = keys.includes("swept") ? "swept" : keys.find((q) => q !== "spun") || "spun";
          const fm = p.mv && p.mv.u < 1 ? (p.mv.tx > p.mv.sx ? 1 : -1) : p.dir || m.face || 1, kp = hm / 1.75;
          const ft = view === "side" ? f : 0, towardM = view === "side" ? -f : fm; // the screen way to the machine
          let style, face = fm, lift = 0;
          if (rs === "swept") style = r2 < 0.45 ? "knees" : fm === towardM ? "fwd" : "back"; // the bat across the head: onto its knees and over, or straight over
          else if (rs === "knocked") style = "fold";
          else if (rs === "crumple") style = "crumple";
          else if (rs === "over") { style = "thrown"; face = view === "side" ? f : fm; lift = (0.7 + 0.4 * r2) * kp; }
          else if (rs === "back") style = fm === towardM ? "back" : "fwd";
          else style = "spin";
          let p1;
          const along = rs === "back" ? 1.1 + 0.5 * r2 : rs === "over" ? -0.5 : 0.25 + 0.45 * r2;
          if (view === "side") { const side = rs === "spun" ? Math.sign(lat || 1) * (0.8 + 0.6 * r3_) : (r3_ - 0.5) * 0.4, n = nearer(S, p.x + ft * along * kp, p.y, side, Gv); p1 = [n.x, n.y]; }
          else { const sg = view === "front" ? 1 : -1, lx = rs === "spun" ? Math.sign(lat || 1) * (0.8 + 0.6 * r3_) * kp : (r3_ - 0.5) * 0.4 * kp, n = nearer(S, p.x + lx, p.y, sg * along, Gv, vx8(S, vo)); p1 = [n.x, n.y]; }
          if (!p1.every(Number.isFinite)) p1 = [p.x, p.y];
          const s1 = scaleAt(S.plate, p1[1], p1[0], C.ground) * (C.scale || 1), dur = HV_DUR[rs], isIn = Math.abs(lat) <= inner && rs !== "spun";
          const e = { kind: "hv", t: crowdClock(C, t), tc: t, rs, style, face, dur, lift, p0: [p.x, p.y], p1, s0: ms, s1, vo, view, inner: isIn, J0, vy };
          if (view === "side") {
            const len = 0.5 * kp, xF = (tt) => tractorAt(vo, tt)[0];
            const tH = firstT8((tt) => { const q = tractorAt(vo, tt), ss = vo.s || scaleAt(S.plate, q[1], q[0]), ff = face8(vo, tt).f; return (q[0] + ff * CB.front * ss - (p1[0] + ff * len)) * ff >= 0; }, t + dur * 0.7, T1);
            e.tHide = tH ?? null;
            const lim = isIn ? CB.tail : CB.hback;
            e.tShow = e.tHide == null ? null : firstT8((tt) => { const q = tractorAt(vo, tt), ss = vo.s || scaleAt(S.plate, q[1], q[0]), ff = face8(vo, tt).f; return (p1[0] - ff * len - (q[0] + ff * lim * ss)) * ff >= 0 || ff !== f; }, e.tHide, T1);
            if (isIn) for (const w of [CB.wF[0], CB.wR[0]]) { const tw = firstT8((tt) => { const q = tractorAt(vo, tt), ss = vo.s || scaleAt(S.plate, q[1], q[0]); return (q[0] + f * w * ss - p1[0]) * f >= 0; }, t, T1); if (tw != null) bumps.push({ t: tw, amp: (w === CB.wF[0] ? -0.55 : 0.4) * (0.7 + 0.6 * r2) }); }
            void xF;
          } else e.tFlat = isIn ? t + 0.9 : null;
          out[i] = e;
        });
        if (done.every(Boolean)) break;
      }
      if (bumps.length) hid(vo, "_hvB", (vo._hvB || []).concat(bumps.filter((b) => !(vo._hvB || []).some((q) => Math.abs(q.t - b.t) < 1e-6))));
      return out;
    }
    function firstT8(fn, t0, t1) { for (let t = t0; t <= t1 + 1e-6; t += 1 / 30) if (fn(t)) return t; return null; }
    Object.defineProperty(OBJ, "__hvKills", { enumerable: false, configurable: true, value: (C, members, W, out) => {
      const ev = C._hv8 && C._hv8.get(W); if (!ev) return;
      ev.forEach((e, i) => { if (e && out[i] == null) out[i] = { t: e.t, style: e.style, fx: true, dur: e.dur, _hv: e }; });
    } });
    // the member: falls (a dry puff, a dust burst at the header), under the machine (hidden), shown flattened with a dust puff
    function drawHv(C, m, e, tau, z) {
      const u = clamp(tau / e.dur, 0, 1), eu = EASE.out(u), x = lerp(e.p0[0], e.p1[0], eu), y = lerp(e.p0[1], e.p1[1], eu), s = lerp(e.s0, e.s1, eu);
      const lift = e.lift ? e.lift * 4 * u * (1 - u) : 0, J = downJ(e.style, tau, e.J0, e.dur), tS = e.tc + tau;
      const hidden = e.tHide != null && tS >= e.tHide && (e.tShow == null || tS < e.tShow), shown = e.tShow != null && tS >= e.tShow;
      m.cy = e.view === "side" && !shown ? Math.min(y, e.vy - 1) : y;
      draw(m.F, { x, y: y - lift, s, face: e.face, joints: J, expr: z ? "zombie" : "worried", exprOver: tau > 0.12 ? SHUT8 : null, t: tau, noShadow: !!lift || hidden });
      const flat = e.inner && ((shown && e.view === "side") || (e.tFlat != null && tS >= e.tFlat));
      if (flat) { const k2 = 1, tr = m.F.g.getAttribute("transform") || ""; m.F.g.setAttribute("transform", tr + ` scale(${r3(1 + 0.05 * k2)},${r3(1 - 0.3 * k2)})`); }
      m.F.g.setAttribute("opacity", hidden ? 0 : 1); m._hv8op = true;
      bodyPuff(m.F, J, tau, !hidden);
      if (!m.F._dhv) m.F._dhv = [0, 1, 2].map(() => el("ellipse", { fill: "#cdbf9e", opacity: 0 }, m.F.g));
      const ua = shown ? tS - e.tShow : tau < 0.5 ? tau : -1;
      m.F._dhv.forEach((E2, i) => { if (ua < 0 || ua > 0.8 || hidden) { E2.setAttribute("opacity", 0); return; } const w = EASE.out(ua / 0.8); E2.setAttribute("cx", r1((i - 1) * (10 + 18 * w))); E2.setAttribute("cy", r1(-3 - 6 * w - (shown ? 0 : 30))); E2.setAttribute("rx", r1(10 + 16 * w)); E2.setAttribute("ry", r1(3 + 5 * w)); E2.setAttribute("opacity", r3(0.5 * (1 - ua / 0.8))); });
    }
    const unHv = (m) => { if (m._hv8op) { m.F.g.setAttribute("opacity", 1); m._hv8op = false; } if (m.F._dhv) m.F._dhv.forEach((E2) => E2.setAttribute("opacity", 0)); };

    // ================================================================ (4) OBJ swath — the stubble revealed along the header's track
    // { type: "swath", vehicle: "<combine id>", reveal_plate?: "<twin plate id: the same view harvested to stubble>", band? (m, 4.5),
    //   lift? (m, 0: the whole ground strip shows; ≈ 1 = physically — the near part of the cut strip stays hidden behind the uncut wheat
    //   nearer the camera, which on a low camera hides most of it), wheat? (m, 1.0: the cut crop's height — the plate's cut-outs are removed
    //   up to it over the strip, so the machine and the bodies behind the swath's far edge are not covered by wheat that is gone), feather? (px, 5), cut?: [[[x, y]…]…] (strips already cut before the shot, stage px), occluders?: false
    //   (keep the plate's cut-outs inside the cut strip: by default the standing-wheat cut-outs are removed there so the dead lying in the
    //   stubble show), lead?: false (a machine cutting from the shot's first frame has its own footprint — tail to header — already cut;
    //   false = only from the header on), region?: [x0, y0, x1, y1] | [[x, y]…] (only there: the row band — wheat_harvest_day regions.rowN), stubble?: "code" (TEST ONLY, no twin painted yet: a flat code stubble fill) } — drawn over the plate, behind the
    //   figures; it grows while the combine cuts (header down, engine running, moving). Owner rule: a changed state = the painted twin.
    const swGeo = (S, o, vo) => {
      if (o._swQ) return o._swQ;
      if (V24 && V24.isMesh(vo)) return hid(o, "_swQ", V24.swGeo(S, o, vo)); // motion 24: the header edge in 3-D
      const Q = [], band = o.band ?? 4.5, lift = o.lift ?? 0, wh = o.wheat ?? 1.0, T1 = (S.shotDur || 8) + 0.5, view = vo.view || "side";
      let prev = null;
      for (let t = 0; t <= T1 + 1e-6; t += 0.08) {
        if (!cutting8(vo, t)) { prev = null; continue; }
        const [vx, vy] = tractorAt(vo, t), f = face8(vo, t).f, vs = vo.s || scaleAt(S.plate, vy, vx), Gv = gm(S, vx, vy);
        let cur;
        if (view === "side") { const hx = vx + f * CB.front * vs, a = nearer(S, hx, vy, -band - CB.half, Gv), b = nearer(S, hx, vy, band - CB.half, Gv); cur = { far: [a.x, a.y], farUp: [a.x, a.y - wh * a.h / 1.75], near: [b.x, Math.max(a.y, b.y - lift * b.h / 1.75)] }; }
        else { const sg = view === "front" ? 1 : -1, n = nearer(S, vx, vy, sg * CB.frontM, Gv, vx8(S, vo)), w = band * n.h / 1.75; cur = { l: [n.x - w, n.y], r: [n.x + w, n.y], up: wh * n.h / 1.75 }; }
        if (!prev && t < 0.05 && o.lead !== false) { // already cutting at the shot's start: the strip under the machine (tail → header) is cut
          if (view === "side") { const tx = vx + f * CB.tail * vs, a = nearer(S, tx, vy, -band - CB.half, Gv), b = nearer(S, tx, vy, band - CB.half, Gv), P0 = { far: [a.x, a.y], farUp: [a.x, a.y - wh * a.h / 1.75], near: [b.x, Math.max(a.y, b.y - lift * b.h / 1.75)] }; Q.push({ t: -1, q: [P0.far, cur.far, cur.near, P0.near], k: [P0.farUp, cur.farUp, cur.near, P0.near] }); }
          else { const sg = view === "front" ? 1 : -1, n = nearer(S, vx, vy, -sg * CB.rearM, Gv, vx8(S, vo)), w = band * n.h / 1.75, P0 = { l: [n.x - w, n.y], r: [n.x + w, n.y], up: wh * n.h / 1.75 }, fr = P0.l[1] < cur.l[1] ? P0 : cur, nr = fr === P0 ? cur : P0; Q.push({ t: -1, q: [P0.l, P0.r, cur.r, cur.l], k: [[fr.l[0], fr.l[1] - fr.up], [fr.r[0], fr.r[1] - fr.up], nr.r, nr.l] }); }
        }
        if (prev) {
          if (view === "side") Q.push({ t, q: [prev.far, cur.far, cur.near, prev.near], k: [prev.farUp, cur.farUp, cur.near, prev.near] });
          else { const fr = prev.l[1] < cur.l[1] ? prev : cur, nr = fr === prev ? cur : prev; Q.push({ t, q: [prev.l, prev.r, cur.r, cur.l], k: [[fr.l[0], fr.l[1] - fr.up], [fr.r[0], fr.r[1] - fr.up], nr.r, nr.l] }); }
        }
        prev = cur;
      }
      return hid(o, "_swQ", Q);
    };
    OBJ.swath = {
      make(g, o, id) {
        const uid = sid8(id, "sw"), defs = el("defs", {}, g), fl = el("filter", { id: uid + "b", x: "-5%", y: "-5%", width: "110%", height: "110%" }, defs); el("feGaussianBlur", { stdDeviation: o.feather ?? 5 }, fl);
        let rg = null; if (o.region) { const R = o.region, cp = el("clipPath", { id: uid + "c" }, defs); if (Array.isArray(R[0])) el("polygon", { points: R.map((p) => p.join(",")).join(" ") }, cp); else el("rect", { x: R[0], y: R[1], width: R[2] - R[0], height: R[3] - R[1] }, cp); rg = `url(#${uid}c)`; }
        const mk = el("mask", { id: uid + "m", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 1920, height: 1080 }, defs), mkG = el("g", rg ? { "clip-path": rg } : {}, mk), mp = el("path", { fill: "#fff", filter: `url(#${uid}b)` }, mkG);
        const ok = el("mask", { id: uid + "k", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 1920, height: 1080 }, defs); el("rect", { x: -100, y: -100, width: 2120, height: 1280, fill: "#fff" }, ok); const okG = el("g", rg ? { "clip-path": rg } : {}, ok), kp = el("path", { fill: "#000", filter: `url(#${uid}b)` }, okG);
        let img = null;
        if (o.reveal_plate) img = el("image", { href: (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", o.reveal_plate), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none", mask: `url(#${uid}m)` }, g);
        else if (o.stubble === "code") {
          const pt = el("pattern", { id: uid + "p", patternUnits: "userSpaceOnUse", width: 16, height: 10 }, defs); el("rect", { width: 16, height: 10, fill: "#cdb878" }, pt);
          el("path", { d: "M2,9 L3,4 M7,10 L7.6,5 M12,9 L13,3.6", stroke: "#9a8248", "stroke-width": 1.1, fill: "none", "stroke-linecap": "round" }, pt);
          img = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: `url(#${uid}p)`, mask: `url(#${uid}m)` }, g);
        }
        return { mp, kp, img, uid, fgDone: false };
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; const vo = objOf(S, o.vehicle);
        if (!vo || !isComb(vo) || !on) { E.mp.setAttribute("d", "M0,0"); E.kp.setAttribute("d", "M0,0"); return; }
        if (!E.fgDone && S.fg && o.occluders !== false) { S.fg.forEach((f) => { if (!f.g.getAttribute("mask")) f.g.setAttribute("mask", `url(#${E.uid}k)`); }); E.fgDone = true; }
        let d = (o.cut || []).map(polyD).join(" "), dk = d;
        for (const it of swGeo(S, o, vo)) { if (it.t > t) break; d += " " + polyD(it.q); dk += " " + polyD(it.k); }
        E.mp.setAttribute("d", d.trim() || "M0,0"); E.kp.setAttribute("d", dk.trim() || "M0,0");
      },
    };
    // ================================================================ (4b) OBJ reel_pov — a code reel turning over a PAINTED one (the cab POV)
    // { type: "reel_pov", box: [x0, y0, x1, y1] (the painted reel's front: its two ends and its top / bottom on screen), rate? (rev/s, 0.75)
    //   | keys?: [[t, rev/s]], run?: [[t0, t1]] (turning; default the whole shot), choke?: t (jams at once), die?: t (runs down over 2 s),
    //   bats? (6), color? ("#b8402f"), blur? (0.6: a soft band of the reel's colour over the still painted bats while it turns — gone when
    //   it stops, so a stopped reel is the painting), tines? (true), clip?: [[x, y]…] (only inside: the glass), dir? (1: the front bats
    //   move DOWN — the sweep) } — drawn in front of the plate's cut-outs (the painted header fg) unless `front: false`.
    const reelSpeed = (o, t) => { const on = !o.run || inRanges(o.run, t), base = o.keys ? keyAt(o.keys, t, 0.75) : o.rate ?? 0.75; let w = on ? base : 0;
      if (o.choke != null && t >= o.choke) w = 0; if (o.die != null && t >= o.die) w *= Math.exp(-(t - o.die) * 1.6); if (o.run && o.run.length) { const w0 = o.run[0][0]; if (t < w0 + 0.8 && t >= w0) w *= (t - w0) / 0.8; } return w; };
    OBJ.reel_pov = {
      make(g, o, id) {
        const S = o._stage; if (S && S.front && o.front !== false && g.parentNode !== S.front) S.front.appendChild(g);
        const uid = sid8(id, "rp"), defs = el("defs", {}, g), G = el("g", {}, g); let cp = null;
        if (o.clip) { const c = el("clipPath", { id: uid + "c" }, defs); el("polygon", { points: o.clip.map((p) => p.join(",")).join(" ") }, c); G.setAttribute("clip-path", `url(#${uid}c)`); cp = true; }
        const fl = el("filter", { id: uid + "f", x: "-5%", y: "-30%", width: "110%", height: "160%" }, defs); el("feGaussianBlur", { stdDeviation: 6 }, fl);
        const col = o.color || "#b8402f", [x0, y0, x1, y1] = o.box;
        const band = el("rect", { x: x0, y: y0, width: x1 - x0, height: y1 - y0, rx: (y1 - y0) / 2, fill: col, filter: `url(#${uid}f)`, opacity: 0 }, G);
        const bats = Array.from({ length: o.bats ?? 6 }, () => ({ ink: L8(G, "", INK, 7), c: L8(G, "", col, 4), tn: L8(G, "", shadeHex(col, 0.7), 2) }));
        return { G, band, bats, cp };
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        if (!o._ra || o._ra.t0 > t) hid(o, "_ra", { t0: 0, a: 0 }); // integrate the angle from 0 (grid)
        let a = 0; for (let tt = 0; tt < t; tt += 1 / 30) a += reelSpeed(o, tt) * 360 / 30;
        const w = reelSpeed(o, t), [x0, y0, x1, y1] = o.box, cy = (y0 + y1) / 2, R = (y1 - y0) / 2, sp = clamp(w / 0.5, 0, 1), dir = o.dir ?? 1;
        E.band.setAttribute("opacity", r3((o.blur ?? 0.6) * sp));
        E.bats.forEach((B, i) => {
          if (sp < 0.02) { B.ink.setAttribute("d", ""); B.c.setAttribute("d", ""); B.tn.setAttribute("d", ""); return; }
          const ph = (dir * a + (i * 360) / E.bats.length) * D2R, y = cy - R * Math.cos(ph), zf = Math.sin(ph), ins = 0.02 * (x1 - x0) * (1 - zf);
          const d = `M${r1(x0 + ins)},${r1(y)} L${r1(x1 - ins)},${r1(y)}`; B.ink.setAttribute("d", d); B.c.setAttribute("d", d);
          let tn = ""; if (o.tines !== false) for (let x = x0 + 20; x < x1 - 10; x += 26) tn += `M${r1(x)},${r1(y)} l0,${r1((14 + 6 * zf) * (R / 60))} `; B.tn.setAttribute("d", tn);
          const op = r3(sp * (zf >= 0 ? 1 : 0.45)); B.ink.setAttribute("opacity", op); B.c.setAttribute("opacity", op); B.tn.setAttribute("opacity", op);
        });
      },
    };
    // ================================================================ (4c) OBJ glass_slap — dead hands slapping a PAINTED cab glass (cab / POV plates)
    // { type: "glass_slap", area: [x0, y0, x1, y1] (the pane on screen: the hands rise from its lower edge y1), slaps: [t | { t, u? (0..1
    //   across), dur? (1.6), pair?: false }], size? (px: a palm's width, 34), smear?: true } — a grey-green forearm up from below the pane's
    //   edge, the palm slapped flat with spread fingers (a short squash), held, dragged down and gone, a dusty smear fading on the glass (no
    //   blood). Drawn in front of the plate's cut-outs (the painted pane / frame) unless `front: false`. The combine's own `slap` does the
    //   same on the code cab.
    OBJ.glass_slap = {
      make(g, o, id) {
        const S = o._stage; if (S && S.front && o.front !== false && g.parentNode !== S.front) S.front.appendChild(g);
        const G = el("g", {}, g), hand8 = () => ({ arm: L8(G, "", INK, 1), armC: L8(G, "", "#a3b496", 1), palm: P8(G, "", "#a3b496", 1.6), fing: L8(G, "", INK, 1), fingC: L8(G, "", "#a3b496", 1) });
        const SL = (o.slaps || []).map((q) => (typeof q === "number" ? { t: q } : q));
        return { G, slaps: SL.map((q, i) => ({ q, u: q.u ?? fr8(`${id}|gs${i}`) * 0.8 + 0.1, smear: L8(G, "", "#d4dad6", 1, { opacity: 0 }), H: q.pair === false ? [hand8()] : [hand8(), hand8()] })) };
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const [x0, , x1, y1] = o.area, k = (o.size ?? 34) / 15, gb = y1;
        const off = (Hn) => { for (const e of [Hn.arm, Hn.armC, Hn.palm, Hn.fing, Hn.fingC]) e.setAttribute("d", ""); };
        E.slaps.forEach((SLp) => {
          const q = SLp.q, du = q.dur ?? 1.6, tau = t - q.t, xa = lerp(x0, x1, SLp.u);
          if (tau < 0 || tau > du + 1.6) { SLp.H.forEach(off); SLp.smear.setAttribute("opacity", 0); return; }
          SLp.H.forEach((Hn, j) => {
            const tj = tau - j * 0.12, x = xa + (j ? 17 * k : 0), lean = (j ? 5 : -4) * k;
            if (tj < 0 || tj > du) { off(Hn); return; }
            const up = EASE.out(clamp(tj / 0.2, 0, 1)), down = EASE.in(clamp((tj - du * 0.5) / (du * 0.5), 0, 1)), py = gb + 10 * k - up * (32 + 4 * j) * k + down * 44 * k, sq = tj > 0.18 && tj < 0.3 ? 0.84 : 1;
            Hn.arm.setAttribute("stroke-width", r1(8.4 * k)); Hn.armC.setAttribute("stroke-width", r1(5.4 * k)); Hn.fing.setAttribute("stroke-width", r1(4.4 * k)); Hn.fingC.setAttribute("stroke-width", r1(2.4 * k));
            const d = `M${r1(x - lean * 2)},${r1(gb + 40 * k)} L${r1(x)},${r1(py + 9 * k)}`; Hn.arm.setAttribute("d", d); Hn.armC.setAttribute("d", d);
            const w = (7.4 / sq) * k, h = 8.6 * sq * k; Hn.palm.setAttribute("d", `M${r1(x - w)},${r1(py + 8 * k)} C${r1(x - w - 1.5 * k)},${r1(py - 2 * k)} ${r1(x - w + k)},${r1(py - h)} ${r1(x)},${r1(py - h)} C${r1(x + w - k)},${r1(py - h)} ${r1(x + w + 1.5 * k)},${r1(py - 2 * k)} ${r1(x + w)},${r1(py + 8 * k)} Z`);
            let df = ""; for (const [fx, fl] of [[-5.4, 6.5], [-1.8, 8.5], [1.8, 8], [5.4, 6]]) df += `M${r1(x + fx * k)},${r1(py - h + 2 * k)} l${r1(fx * 0.25 * k)},${r1(-fl * sq * k)} `; df += `M${r1(x - w + 0.5 * k)},${r1(py + k)} l${r1(-5 * k)},${r1(-3 * k)}`;
            Hn.fing.setAttribute("d", df); Hn.fingC.setAttribute("d", df);
          });
          const sm = clamp(tau - du * 0.5, 0, du * 0.5); SLp.smear.setAttribute("stroke-width", r1(5 * k));
          SLp.smear.setAttribute("d", sm > 0 && o.smear !== false ? `M${r1(xa)},${r1(gb - 24 * k)} L${r1(xa + k)},${r1(gb - 24 * k + sm * 34 * k)} M${r1(xa + 17 * k)},${r1(gb - 26 * k)} L${r1(xa + 18 * k)},${r1(gb - 26 * k + sm * 30 * k)}` : ""); SLp.smear.setAttribute("opacity", r3(sm > 0 ? 0.42 * clamp(1 - (tau - du) / 1.6, 0, 1) : 0));
        });
      },
    };
    // is a ground point already cut at t (a swath of the same combine)?
    const inQuad = (q, x, y) => { let s = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); if (Math.abs(c) < 1e-9) continue; if (s === 0) s = Math.sign(c); else if (Math.sign(c) !== s) return false; } return true; };
    function cutAt(S, vo, x, y, t) {
      const sw = S.objs.find((q) => q.o.type === "swath" && q.o.vehicle === vo.id); if (!sw) return false;
      for (const it of swGeo(S, sw.o, vo)) { if (it.t > t) break; if (inQuad(it.q, x, y)) return true; }
      return (sw.o.cut || []).some((P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; });
    }

    // ================================================================ (5) VEH cattle_trailer + `tow` behind a `tractor`
    // { type: "vehicle", kind: "cattle_trailer", id, x, y, s?, face? (1 = tongue to the right), color? ("#c9ced2" silver), ramp?: [[t,
    //   0..1]] (the back ramp: 1 = down on the ground), straw?: true, tow?: "<tractor id | vehicle id>", arm? (m, 4.6: coupler → axle) }
    //   — the long silver stock trailer, side view: slatted sides, rounded front, tandem axle, A-frame tongue + jack. With `tow` it rides
    //   on the tug's drawbar (a `tractor`: its hitch behind the rear wheel; a vehicle kind with `hitch`; else the tug's rear end) and its
    //   wheels follow the drawbar's own track (a tug swinging into the depth pulls it round behind); it faces the way it is pulled.
    //   Without `tow` it is a parked trailer (every vehicle key).
    const TR_HITCH = [-56, -20];
    if (!VEH.cattle_trailer) {
      const M = (VEH.cattle_trailer = { L: 420, color: "#c9ced2", wheels: [[-30, 17], [10, 17]], seats: { driver: [0, -40], in1: [-80, -30], in2: [60, -30] }, front: [],
        body: "M-176,-28 L-176,-140 Q-176,-150 -166,-150 L146,-150 Q178,-148 182,-118 L182,-28 Z",
        glass: "M-164,-136 L162,-136 L162,-131 L-164,-131 Z M-164,-122 L168,-122 L168,-117 L-164,-117 Z M-164,-108 L172,-108 L172,-103 L-164,-103 Z M-164,-94 L174,-94 L174,-89 L-164,-89 Z",
        detail: "M-120,-148 L-120,-38 M-62,-148 L-62,-38 M-4,-148 L-4,-38 M54,-148 L54,-38 M112,-148 L112,-38 M-176,-60 L182,-60",
        glassFill: "#1f2428", glassAlpha: 0.85, light: [-174, -44], exhaust: [-174, -22], rampHinge: [-176, -28], rampLen: 104, towPt: [252, 0], vib: 0.2,
        extra: [["M-176,-36 L182,-36 L182,-28 L-176,-28 Z", "shade"], ["M-60,-28 Q-10,-56 40,-28 Z", "#3a3d40"], ["M-176,-150 L182,-150 L182,-146 L-176,-146 Z", "shade"],
          ["M182,-38 L246,-26 L246,-20 L182,-30 Z", "#4a4f55"], ["M240,-30 L254,-30 L254,-20 L240,-20 Z", "#2e3134"], ["M214,-30 L218,-30 L218,-4 L214,-4 Z M208,-4 L224,-4 L224,0 L208,0 Z", "#4a4f55"],
          ["M-170,-80 L-162,-80 L-162,-40 L-170,-40 Z", "#c43a2e"]], e38v8: true });
      M.makeTop = (V) => { if (V.glow) V.glow.setAttribute("rx", 0); if (V.light) V.light.setAttribute("fill", "#c43a2e"); V.puffs.forEach(rmEl); V.puffs.length = 0; };
      M.make = (V, o) => { if (o.straw !== false) { const g = el("g", {}, V.body); L8(g, "M-150,-34 l8,-4 M-120,-33 l9,-3 M-80,-34 l7,-5 M-40,-33 l10,-3 M10,-34 l8,-4 M60,-33 l9,-4 M110,-34 l7,-3", "#d8bd6a", 1.6); } };
      M.posAt = (o, t, x, y) => {
        if (!o.tow) return [x, y];
        const S = o._stage, tug = objOf(S, o.tow); if (!tug || tug === o) return [x, y];
        const HT = tug.type === "tractor" ? TR_HITCH : (VEH[tug.kind] && VEH[tug.kind].hitch) || [-((VEH[tug.kind] || { L: 300 }).L) / 2, -20];
        const hp = (tt) => { const [tx, ty] = tractorAt(tug, tt), ts = tug.s || scaleAt(S.plate, ty, tx), tf = tug.face || 1; return [tx + tf * HT[0] * ts, ty, ts, tf]; };
        const h = hp(t), sT = o.s || scaleAt(S.plate, h[1], h[0]), arm = (o.arm ?? 4.6) * UM * sT;
        // walk back along the drawbar's own track until `arm` px of it lie behind the hitch; else straight behind the tug
        let acc = 0, a = null, q0 = h;
        for (let tt = t - 0.05; tt > t - 60; tt -= 0.05) { const q = hp(tt), dd = Math.hypot(q[0] - q0[0], q[1] - q0[1]); if (acc + dd >= arm) { const u = (arm - acc) / (dd || 1); a = [lerp(q0[0], q[0], u), lerp(q0[1], q[1], u)]; break; } acc += dd; q0 = q; if (tt < 0 && dd < 1e-6) break; }
        if (!a) { const rest = arm - acc; a = [q0[0] - h[3] * rest, q0[1]]; }
        const f = Math.sign(h[0] - a[0]) || h[3]; o.face = f;
        return [h[0] - f * M.towPt[0] * sT, a[1]];
      };
    }

    // ================================================================ (6) hurdles: wired into a gap, staked, bowing in under a press
    // OBJ hurdles + `wired?: true` (wire twists at every joint, top and bottom: "wired into the gaps"), `stakes?: true` (a stake driven at
    //   every joint), `bow?: { keys: [[t, 0..1]] | at + dur + to, u? (0.5: where along the row), w? (0.3 of its length), deg? (48: the lean
    //   at 1), dir? (1 toward the camera), shake? (true: creaking while it rises) }` ("the hurdles behind its wire bow inward" — pair it
    //   with a `wire_fence` `bulge` at the same u). A `fall` still topples them (the panel takes the larger of the two angles).
    if (OBJ.hurdles && !OBJ.hurdles.__v08) {
      const H0 = OBJ.hurdles;
      OBJ.hurdles = { ...H0, __v08: true,
        make(g, o, id) { const E = H0.make(g, o, id); if (o.wired || o.stakes || o.bow) { E.tie = el("path", { fill: "none", stroke: "#3a3d40", "stroke-width": 2.2, "stroke-linecap": "round" }, E.G); E.stk = el("path", { fill: "#6b5a44", stroke: INK, "stroke-width": 1.4, "stroke-linejoin": "round" }, E.G); } return E; },
        draw(E, o, t, on, S) {
          if (!o.wired && !o.stakes && !o.bow) return H0.draw(E, o, t, on, S);
          S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !S) return;
          const n = o.n ?? 10, A = o.from, B = o.to, F = o.fall, Bw = o.bow; let di = "", dt = "", dS = "";
          const Kb = Bw ? clamp(Bw.keys ? keyAt(Bw.keys, t, 0) : Bw.at != null ? (Bw.to ?? 1) * smooth(seg(t, Bw.at, Bw.at + (Bw.dur ?? 2))) : 0, 0, 1.4) : 0, ub = Bw ? Bw.u ?? 0.5 : 0.5, wb = Bw ? Bw.w ?? 0.3 : 0.3;
          const shk = Bw && Bw.shake !== false && Kb > 0.05 ? 0.035 * Math.sin(t * 23) * Math.min(1, Kb) : 0;
          for (let i = 0; i < n; i++) {
            const a = [lerp(A[0], B[0], i / n), lerp(A[1], B[1], i / n)], b = [lerp(A[0], B[0], (i + 0.94) / n), lerp(A[1], B[1], (i + 0.94) / n)], kp = scaleAt(S.plate, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2) * UM, Hh = (o.h ?? 0.9) * kp;
            let th = 0, land = null;
            if (F) { const rank = F.from === "right" ? n - 1 - i : Array.isArray(F.from) ? Math.hypot((a[0] + b[0]) / 2 - F.from[0], (a[1] + b[1]) / 2 - F.from[1]) / (Math.hypot(B[0] - A[0], B[1] - A[1]) / n || 1) : i, ti = (F.at ?? 0) + rank * (F.gap ?? 0.07), du = F.dur ?? 0.32, u = clamp((t - ti) / du, 0, 1); th = (Math.PI / 2) * EASE.in(u); if (u >= 1) { const q = t - ti - du; th -= 0.12 * Math.exp(-q * 7) * Math.abs(Math.sin(q * 16)); land = q; } }
            if (Kb) { const um = (i + 0.47) / n, bth = (Bw.deg ?? 48) * D2R * Kb * Math.exp(-((um - ub) * (um - ub)) / (wb * wb)) + shk * (i % 2 ? 1 : -1); th = Math.max(th, bth); }
            const dz = (F && F.dir) ?? (Bw && Bw.dir) ?? 1, top = (p) => [p[0], p[1] - Hh * Math.cos(th) + dz * Hh * 0.35 * Math.sin(th)];
            const Q = (u, v) => { const p = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], q = top(p); return [lerp(p[0], q[0], v), lerp(p[1], q[1], v)]; };
            di += `M${pp(Q(0, 0))} L${pp(Q(0, 1))} M${pp(Q(1, 0))} L${pp(Q(1, 1))} M${pp(Q(0, 0.25))} L${pp(Q(1, 0.25))} M${pp(Q(0, 0.6))} L${pp(Q(1, 0.6))} M${pp(Q(0, 0.95))} L${pp(Q(1, 0.95))} M${pp(Q(0, 0.25))} L${pp(Q(1, 0.95))} `;
            if (o.wired) for (const v of [0.2, 0.85]) { const c = Q(1, v), r = 0.035 * kp; dt += `M${r1(c[0] - r)},${r1(c[1] - r)} l${r1(2 * r)},${r1(2 * r)} M${r1(c[0] + r)},${r1(c[1] - r)} l${r1(-2 * r)},${r1(2 * r)} `; }
            if (o.stakes) { const c = b, w = 0.03 * kp, hS = Hh * 1.05; dS += polyD([[c[0] - w, c[1] + 0.06 * kp], [c[0] + w, c[1] + 0.06 * kp], [c[0] + w, c[1] - hS], [c[0], c[1] - hS - w * 2], [c[0] - w, c[1] - hS]]) + " "; }
            const D = E.dust[i]; if (D) { if (land == null || land > 0.9 || o.dust === false) D.setAttribute("opacity", 0); else { const c = Q(0.5, 0.5); D.setAttribute("cx", r1(c[0])); D.setAttribute("cy", r1(c[1])); D.setAttribute("rx", r1((0.5 + land * 1.4) * Hh)); D.setAttribute("ry", r1((0.15 + land * 0.3) * Hh)); D.setAttribute("opacity", r3(0.5 * (1 - land / 0.9))); } }
          }
          E.ink.setAttribute("d", di); E.col.setAttribute("d", di); if (E.tie) E.tie.setAttribute("d", dt); if (E.stk) E.stk.setAttribute("d", dS);
        } };
    }

    // ---- mount: combine run clipped by `die` / `choke`; climb_cab; (after every other kit) harvest events + the member hooks
    function pre8(S) {
      for (const ob of S.objs) { const o = ob.o; if (!isComb(o)) continue;
        if (o._f0 === undefined) hid(o, "_f0", o.face || 1);
        if (o._run0 === undefined) hid(o, "_run0", o.run || null);
        const dieT = o.die != null && o.die !== false ? o.die : o.choke != null && o.die !== false ? o.choke + 1.3 : null;
        if (dieT != null && o._run0) o.run = o._run0.map(([a, b]) => [a, Math.min(b ?? 1e9, dieT)]).filter(([a, b]) => b > a);
        hid(o, "_rA", null); hid(o, "_swQ", null); hid(o, "_hvB", null);
      }
      for (const ob of S.objs) if (ob.o.type === "swath") hid(ob.o, "_swQ", null);
      preClimb(S);
    }
    function post8(S) {
      for (const [ci, cw] of S.crowds.entries()) {
        const C = cw.C; if (C.kind === "animal" || !C.kill) continue;
        const ws = (Array.isArray(C.kill) ? C.kill : [C.kill]).filter((W) => W && W.harvest); if (!ws.length) continue;
        const Mp = new Map(); ws.forEach((W) => Mp.set(W, hvEvents(S, C, cw.m, W))); hid(C, "_hv8", Mp); C._kills = null;
        const wade = ws.map((W) => W.wade).find((v) => v != null), wadeSpec = wade == null || wade === false ? null : typeof wade === "object" ? { edge: "grass", ...wade } : { depth: wade === true ? 0.45 : wade, edge: "grass" };
        const vo = objOf(S, ws[0].harvest), prev = C._e25, members = cw.m, idb = `${String(S.shot.id).replace(/[^a-zA-Z0-9_-]/g, "")}hv${ci}m`;
        C._e25 = (C2, m, mi, tz, plate, z) => {
          const K = crowdKills(C2, members)[mi];
          if (K && K._hv && tz >= K.t) { if (wadeSpec && m._hvW) { applySink(m.F, null); m._hvW = false; } drawHv(C2, m, K._hv, tz - K.t, z); return true; }
          unHv(m);
          if (wadeSpec) { if (!S.sinkDefs) S.sinkDefs = el("defs", {}, S.svg); const cs = crowdState(C2, m, tz), tS = tz; const w = !(vo && cutAt(S, vo, cs.x, cs.y, tS)); if (w) { applySink(m.F, wadeSpec, tS, S.sinkDefs, idb + mi); m._hvW = true; } else if (m._hvW) { applySink(m.F, null); m._hvW = false; } }
          return prev ? prev(C2, m, mi, tz, plate, z) : null;
        };
      }
    }
    HOOKS.onMount("e038_v08", { pre: pre8, post: post8 });
  }
  // ---- H2-E038 engine pass v08 END (stage)
  // ---- H2-E016 engine pass A START (stage, 2026-11-20) — guide/fights-combat.md "Missed blows that ring (H2-E016)", guide/set-pieces.md
  // "glass_case contents" (H2-E016). Additive: one hook in mountShot (`OBJ.__e16pre`, after `__e38pre`) that only acts on a strike with
  // `miss` that the robot kit has not taken (no `_miss` yet) — no existing human strike has `miss`; glass_case `contents: "mace"` (new).
  {
    // ================= a written miss on a human strike =================
    // strike { …, miss: true | "ring" | { ring?: true, along?, size?, short? (14) } } — the blow is swung and misses: no hit, no hit-stop, the ORDINARY
    // body carried on past it (motion 10's `_miss`), never varied, never set up by a finisher, the attacker keeps his planned spot
    // (`step: false` unless written) and swings from `short` units (14) too far back — he slides back 0.34 s before the contact and in
    // again after it, so the end stops short of the head. "ring" (or `{ ring: true }`) = the blow rings
    // off stone / a rail / a door frame: a short spark burst (a `clash` object) at the weapon's end at the contact time.
    const heldE16 = (A, T) => { let p = A.prop; for (const r of (A.do || []).slice().sort((a, b) => a.t - b.t)) { if (r.t > T) break; if (r.prop !== undefined) p = r.prop; } return typeof p === "string" ? p : p && p.type; };
    Object.defineProperty(OBJ, "__e16pre", { enumerable: false, value: (S) => {
      const add16 = [];
      for (const A of S.list) {
        if (A.spec && (A.spec.kind === "zombie" || A.spec.kind === "animal")) continue;
        for (const q of A.do || []) {
          const K = q.strike; if (!K || typeof K !== "object" || !K.miss || K._miss) continue;
          const ring = K.miss === "ring" || (typeof K.miss === "object" && K.miss.ring !== false);
          q.strike = { weight: "heavy", ...K, _miss: true, vary: false, finisher: false, step: K.step ?? false };
          const m = typeof K.miss === "object" ? K.miss : {}, B = K.target && S.actors[K.target];
          // swung too early: he is `short` units (14) back from where the blow would land during the swing, and steps in again after it
          const sh = m.short ?? 14;
          if (sh > 0 && B) { const sd = Math.sign(posBefore(B, q.t)[0] - posBefore(A, q.t)[0]) || faceBefore(A, q.t); add16.push([A, { t: Math.max(0, q.t - 0.34), slide: { d: sh, dir: -sd, dur: 0.3 } }, { t: q.t + 0.42, slide: { d: sh, dir: sd, dur: 0.32 } }]); }
          if (!ring) continue;
          const ty = heldE16(A, q.t), W = H.MATRIX && ty ? H.MATRIX.WEAPON[ty] : null;
          const o = { type: "clash", actor: A.key, at: q.t, along: m.along ?? K.tool ?? (W && W.len) ?? 26, size: m.size ?? 0.8, dur: 0.3, _e16: true };
          const g = el("g", {}, S.front); o._stage = S; S.objs.push({ o, g, E: OBJ.clash.make(g, o), sortable: false });
        }
      }
      for (const [A, ...steps] of add16) { A.do.push(...steps); A.do.sort((p, q) => p.t - q.t); }
    } });

    // ================= glass_case contents: the city mace =================
    // glass_case { …, contents: "mace" } — the case holds the flanged city mace lying diagonally on two small brass rests (no sword);
    // `taken: t` = the mace leaves the case (give the actor `prop: { type: "mace", look: "flanged" }` at the same t); `smash` as before.
    // Points: `grip` = the middle of the staff (`pane`, `top` unchanged).
    if (OBJ.glass_case) {
      const gc0 = OBJ.glass_case, MG = [6, -78.5];
      OBJ.glass_case = { ...gc0,
        make: (g, o) => {
          if (o.contents !== "mace") return gc0.make(g, o);
          o.sword = false;
          const E = gc0.make(g, o), G = el("g", {}, E.G);
          if (E.glass && E.glass.parentNode === E.G) E.G.insertBefore(G, E.glass);
          [[-9, -58.5], [12, -83.5]].forEach(([x, y]) => { el("path", { d: `M${x - 0.9},-48 L${x + 0.9},-48 L${x + 0.9},${y + 2} L${x - 0.9},${y + 2} Z`, fill: "#8a6a2a", stroke: "#1a1a1a", "stroke-width": 0.6 }, G); el("path", { d: `M${x - 2.6},${y - 1} Q${x},${y + 3.2} ${x + 2.6},${y - 1}`, fill: "none", stroke: "#c9a64a", "stroke-width": 1.1 }, G); });
          E.mace16 = el("g", { transform: "translate(-8.2,-61.9) rotate(-139.6)" }, G);
          H.PROPS.mace(E.mace16, { type: "mace", look: "flanged" });
          return E;
        },
        draw: (E, o, t, on, S) => { gc0.draw(E, o, t, on, S); if (E && E.mace16) E.mace16.setAttribute("opacity", o.taken != null && t >= o.taken ? 0 : 1); },
        point(E, o, name, t, S) { return o.contents === "mace" && name !== "pane" && name !== "top" ? OBJ.glass_case.gripPt(o, t, S) : gc0.point(E, o, name, t, S); },
        gripPt: (o, t, S) => { if (o.contents !== "mace") return gc0.gripPt(o, t, S); const p0 = gc0.gripPt(o, t, S), f = o.face || 1, sw = gc0.gripPt({ ...o, x: 0, y: 0, face: 1 }, t, S), s = sw[0] / 7 || 1; return [o.x + f * s * MG[0], o.y + s * MG[1]].map((v, i) => (Number.isFinite(v) ? v : p0[i])); },
      };
    }
  }
  // ---- H2-E016 engine pass A END (stage)
  // ---- H2-E016 engine pass B START (stage, 2026-11-20) — Meridian set pieces: guide/set-pieces.md "H2-E016 Meridian set pieces", guide/
  // trains.md "H2-E016 Line Four (metro, handcar, horn)". Everything is OPT-IN: new object types (whisper_arc, ring_burst, oak_doors,
  // fire_door, fire_chain, ceiling_smoke, heat_haze, metro_fx, horn_blast, chain_gate, sash, blanket_pair, chalk_mark, bubbles, bar_gate),
  // new fields on cradle (moves, stall), trolley (kneel seats, derail, lift), rope_drop (top on an actor, seat "rider2"), new steps (board,
  // haul_aboard, tear_free, fumble, squeeze), crowd phase "fill", train kind "metro". Absent = the old paths, untouched. Mount: chained on
  // H2_E025.mount (pre: the steps → go / pose / slide / ride, fill → paths, fire_chain → fire objects, metro_fx slap → glass_slap).
  {
    const UM16 = 57; // rig units per metre
    const n1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const n2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString();
    const n3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const pp = (p) => n1(p[0]) + "," + n1(p[1]);
    const lineD = (P) => (P && P.length ? "M" + P.map(pp).join(" L") : "M0,0");
    const polyD16 = (P) => (P && P.length ? "M" + P.map(pp).join(" L") + " Z" : "M0,0");
    const hid = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
    const Pth = (par, d, fill, w, extra) => el("path", { d: d || "M0,0", fill: fill || "none", stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 2, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, par);
    const tl = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
    const kv = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : typeof k === "boolean" ? (k ? 1 : 0) : keyAt(k, t, d0));
    const sid = (id, s) => String(id || "e16b").replace(/[^a-zA-Z0-9_-]/g, "") + s;
    const vis = (G, on) => G.setAttribute("opacity", on ? 1 : 0);
    const adopt16 = (E, o, S) => { if (E._ad || !S) return; E._ad = true; if (o.layer === "back" || o.front) return; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; };
    const toFront16 = (g, o) => { const S = o._stage; try { if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g); } catch (e) { /* validator */ } };
    const rotV = (v, deg) => { const r = deg * D2R, c = Math.cos(r), s = Math.sin(r); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
    const mix = (a, b, u) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), c = (k) => Math.round(lerp((A >> k) & 255, (B >> k) & 255, clamp(u, 0, 1))).toString(16).padStart(2, "0"); return `#${c(16)}${c(8)}${c(0)}`; };
    const frac = (v) => v - Math.floor(v);
    const ramp = (stops, u) => { u = clamp(u, 0, 1); for (let i = 0; i < stops.length - 1; i++) if (u <= stops[i + 1][0]) return mix(stops[i][1], stops[i + 1][1], (u - stops[i][0]) / ((stops[i + 1][0] - stops[i][0]) || 1)); return stops[stops.length - 1][1]; };
    // a point on an actor NOW (objects are drawn after the actors every frame: A.cur / A.J are this frame's); [x, y, px per unit]
    function actPt(S, key, at) {
      const A = S && S.actors[key]; if (!A || !A.cur || !A.J || A.cur.hidden || !Number.isFinite(A.cur.x)) return null;
      const cur = A.cur, J = A.J, hs = (cur.rideS || cur.sNow || 1) * (A.spec.height || 1), f = cur.face || 1;
      const q = at === "mouth" ? [J.head.c[0] + (J.view === "front" ? 0 : 7.2), J.head.c[1] + (J.view === "front" ? 5.4 : 4.6)] : bodyPt(J, at || "chest");
      let v = [f * q[0] * hs, q[1] * hs]; if (cur.rideRot) v = rotV(v, cur.rideRot);
      return [cur.x + v[0], cur.y + v[1], hs];
    }
    // [x, y] | { actor, at? } | { obj, pt? }
    function ptOf(S, v, t) {
      if (v == null) return null;
      if (Array.isArray(v) && typeof v[0] === "number") return v;
      if (v.actor) return actPt(S, v.actor, v.at || "chest");
      if (v.obj && OBJ.__point) return OBJ.__point(S, v.obj, v.pt ?? "top", t);
      return null;
    }
    // a wrapper that keeps every own property of the old object (non-enumerable ones too: rope_drop.run29 …) and replaces only `over`
    const wrap16 = (base, over) => Object.assign(Object.defineProperties({}, Object.getOwnPropertyDescriptors(base)), over);
    const lastPose16 = (A, t) => { let p = A.pose; for (const q of (A.do || []).slice().sort((a, b) => a.t - b.t)) { if (q.t >= t) break; if (q.pose !== undefined) p = q.pose; } return p || "stand"; };
    const propAt16 = (A, t) => { let p = A.prop; for (const q of (A.do || []).slice().sort((a, b) => a.t - b.t)) { if (q.t > t) break; if (q.prop !== undefined) p = q.prop; } return p; };

    // ================================================================ (1) cradle: moves + stall (Day 0 / Day 13)
    // cradle { …, moves?: [[t, y], …] (the platform floor's stage y: it rises / sinks along the facade, smooth between keys; the two
    //   cables lengthen / shorten from the fixed `top`), stall?: t | { at, jolt? (px at s 1, 9) } (the motor dies: it stops dead where
    //   it is, dips and bounces once, and swings ≈ 12 px, dying out) }. With either field the size is fixed at the first key's plate
    //   scale (or `s`) and `top` (give it: the davit sheaves) stays put. Riders ride as before (seat p:u / left / mid / right).
    if (OBJ.cradle) {
      const c0 = OBJ.cradle;
      const want = (o) => !!(o && (o.moves || o.stall != null));
      const stallOf = (o) => (o.stall == null ? null : typeof o.stall === "number" ? { at: o.stall } : o.stall);
      const px16 = (o, t, S) => {
        if (!want(o) || !S) return o;
        const y0 = o.moves && o.moves.length ? o.moves[0][1] : o.y, C = o._c16 || hid(o, "_c16", {});
        if (C.s == null) { C.s = o.s || scaleAt(S.plate, y0) * (o.scale || 1); const D = ((o.len ?? 4) * UM16 - 12) * C.s; C.top = o.top || [[o.x - D / 2, y0 - 100 * C.s - 320], [o.x + D / 2, y0 - 100 * C.s - 320]]; }
        const st = stallOf(o), tm = st && t >= st.at ? st.at : t;
        let y = o.moves && o.moves.length ? keyAt(o.moves, tm, y0) : o.y, drop = o.drop;
        if (st && t >= st.at) { const tau = t - st.at; y += (st.jolt ?? 9) * C.s * Math.exp(-3.4 * tau) * Math.sin(Math.min(tau, 3) * 12); if (!drop) drop = { at: st.at, dur: 0.01, by: 0 }; }
        return { ...o, y, s: C.s, scale: 1, top: C.top, drop };
      };
      OBJ.cradle = wrap16(c0, {
        make: (g, o, id) => c0.make(g, px16(o, 0, o._stage), id),
        draw: (E, o, t, on, S) => { if (!want(o)) return c0.draw(E, o, t, on, S); const q = px16(o, t, S || o._stage), r = c0.draw(E, q, t, on, S); if (q._z != null) o._z = q._z; return r; },
        seat: (o, sk, t, S) => c0.seat(px16(o, t, S), sk, t, S),
        point: (E, o, name, t, S) => c0.point(E, px16(o, t, S), name, t, S),
      });
    }

    // ================================================================ (2) trolley: kneeling pumpers, the derail onto its side, the heave
    // trolley (hand-pumped, no kind) { …, kneel?: true (every rider on his knees) — or per rider seat "rear_kneel" / "front_kneel" (both
    //   hands still on the see-saw handle, pumping), derail?: t | { at, slide? (units, 22), lift?: [[t, units]] } — at `at` it stops (the
    //   travel and the pump freeze there), the front wheel jumps the rail (nose up, a hop), it tips over TOWARD the camera and slams down on
    //   its side: the frame flattens away and its underside faces the lens (deck planks, the four wheels, axles, the gear); dust at the
    //   slam. `lift` keys raise the whole lying trolley (a bar heaved under a wheel: "a hand's width" ≈ 6 units). End the riders' `rideOn`
    //   at `at` (they are thrown: their own steps). Points: `wheel` (the low front wheel, on the ground), `wheel_far` (the high one), `deck`.
    if (OBJ.trolley) {
      const T0 = OBJ.trolley;
      const drOf = (o) => (o.derail == null || o.kind === "diesel" ? null : typeof o.derail === "number" ? { at: o.derail } : o.derail);
      const kneelSk = (sk) => /_kneel$/.test(sk || "");
      const drState = (o, t, S) => {
        const d = drOf(o), tau = t - d.at, q = troState(o, d.at, S), sl = (d.slide ?? 22) * smooth(clamp(tau / 0.5, 0, 1));
        const hop = tau > 0 && tau < 0.2 ? Math.sin(Math.PI * clamp(tau / 0.2, 0, 1)) : 0, tu = clamp((tau - 0.12) / 0.42, 0, 1), th = 90 * tu * tu;
        const land = tau - 0.54, bnc = land > 0 ? 5 * Math.exp(-9 * land) * Math.abs(Math.sin(land * 16)) : 0;
        return { q, tau, x: q.x + q.f * sl * q.s, y: q.y - 7 * hop * q.s, pitch: -14 * hop, th: Math.min(90, th) - bnc, lift: kv(d.lift, t, 0), land };
      };
      const lyingPt = (o, t, S, lx, ly) => { const D = drState(o, t, S); return [D.x + D.q.f * lx * D.q.s, D.y + (ly - D.lift) * D.q.s]; };
      OBJ.trolley = wrap16(T0, {
        draw(E, o, t, on, S) {
          const d = drOf(o);
          if (!d || !E || !E.G || !E.C) return T0.draw(E, o, t, on, S);
          const r = T0.draw(E, o, Math.min(t, d.at), on, S);
          if (!E.u16) { // the underside, seen when it lies on its side (made lazily: shots without derail never get it)
            const U = (E.u16 = { G: el("g", { opacity: 0 }, E.G) }), wood = shadeHex(o.color || "#a8784a", 0.62);
            Pth(U.G, "M-62,-6 L62,-6 L62,-76 L-62,-76 Z", wood, 2.4);
            let pl = ""; for (let x = -50; x <= 50; x += 12.5) pl += `M${x},-8 L${x},-74 `; Pth(U.G, pl, null, 0, { stroke: shadeHex(wood, 0.7), "stroke-width": 1.4 });
            Pth(U.G, "M-60,-18 L60,-18 M-60,-64 L60,-64", null, 0, { stroke: INK, "stroke-width": 6 }); Pth(U.G, "M-60,-18 L60,-18 M-60,-64 L60,-64", null, 0, { stroke: "#3b3f44", "stroke-width": 3.6 });
            Pth(U.G, "M-46,-8 L-46,-74 M46,-8 L46,-74", null, 0, { stroke: INK, "stroke-width": 5 }); Pth(U.G, "M-46,-8 L-46,-74 M46,-8 L46,-74", null, 0, { stroke: "#6b7278", "stroke-width": 2.6 });
            for (const [x, y] of [[-46, -8], [46, -8], [-46, -74], [46, -74]]) { el("circle", { cx: x, cy: y, r: 13, fill: "#2a2d30", stroke: INK, "stroke-width": 2.2 }, U.G); el("circle", { cx: x, cy: y, r: 9, fill: "#5b6166", stroke: INK, "stroke-width": 1.2 }, U.G); el("circle", { cx: x, cy: y, r: 3, fill: "#9aa1a7" }, U.G); }
            el("circle", { cx: 0, cy: -41, r: 13, fill: "#4a4f55", stroke: INK, "stroke-width": 1.8 }, U.G); el("circle", { cx: 0, cy: -41, r: 4, fill: "#9aa1a7", stroke: INK, "stroke-width": 1 }, U.G);
            U.dust = Array.from({ length: 7 }, () => el("circle", { fill: "#cfc6b4", stroke: "#8e8676", "stroke-width": 1, opacity: 0 }, E.G));
          }
          const U = E.u16, live = t >= d.at && on;
          if (!live) { U.G.setAttribute("opacity", 0); U.dust.forEach((c) => c.setAttribute("opacity", 0)); return r; }
          const D = drState(o, t, S), c = Math.cos(D.th * D2R), sn = Math.sin(D.th * D2R);
          E.G.setAttribute("transform", `translate(${n1(D.x)},${n1(D.y)}) scale(${n3(D.q.f * D.q.s)},${n3(D.q.s)})`);
          E.C.setAttribute("transform", `translate(0,${n2(-D.lift)}) ` + e16Mat(D.pitch, -TRO.wx, 0, 0, 0, Math.max(0.001, c)));
          U.G.setAttribute("opacity", sn > 0.02 ? 1 : 0); U.G.setAttribute("transform", `translate(0,${n2(-D.lift)}) matrix(1 0 0 ${n3(Math.max(0.001, sn))} 0 0)`);
          U.dust.forEach((p, k) => { const a = D.land - k * 0.04; if (a < 0 || a > 1.4) { p.setAttribute("opacity", 0); return; } const sd = k % 2 ? 1 : -1, u = a / 1.4; p.setAttribute("cx", n1(sd * (40 + k * 6 + 60 * u))); p.setAttribute("cy", n1(-6 - 20 * u - k * 2)); p.setAttribute("r", n1(6 + 18 * u)); p.setAttribute("opacity", n2(0.75 * (1 - u))); });
          return r;
        },
        seat(o, sk, t, S) {
          if (o.kind === "diesel" || !(kneelSk(sk) || o.kneel)) return T0.seat(o, sk, t, S);
          const d = drOf(o), r = T0.seat(o, kneelSk(sk) ? sk.replace(/_kneel$/, "") : sk, d ? Math.min(t, d.at) : t, S);
          if (r && r.pose && typeof r.pose === "object") r.pose = { ...r.pose, lean: (r.pose.lean || 0) + 4, bob: (r.pose.bob || 0) + 22, legs: [{ ik: [16, 0], bend: "up" }, { ik: [-14, 0], bend: "down" }] };
          return r;
        },
        point(E, o, name, t, S) {
          if (drOf(o)) { if (name === "wheel") return lyingPt(o, t, S, 46, -8); if (name === "wheel_far") return lyingPt(o, t, S, 46, -74); if (name === "deck") return lyingPt(o, t, S, 0, -41); }
          return T0.point ? T0.point(E, o, name, t, S) : null;
        },
      });
    }

    // ================================================================ (3) rope_drop: a second rider, a rope worked from above
    // rope_drop { …, top: { actor, dx? (units ahead of him, 18), dy? (units above his feet, 72) } (the rope runs from that figure's hands —
    //   Tess lowering / hauling you from a window or a roof edge; give her `haul_line` / `hand_over_hand` while the `y` keys move) } and a
    //   SECOND rider: an actor `ride: "<id>", seat: "rider2"` hangs beside the first in a harness (pose harness_hang, his own pose steps
    //   win) — two on one line. List the first rider (`seat: "rider"`) before the second among the actors.
    if (OBJ.rope_drop) {
      const R0 = OBJ.rope_drop;
      const prox = (o, t, S) => {
        const T = o.top; if (!T || Array.isArray(T) || !T.actor || !S) return o;
        const A = S.actors[T.actor]; if (!A) return { ...o, top: [960, -40] };
        const p = posBefore(A, t), f = faceBefore(A, t) || 1, s = (A.s || scaleAt(S.plate, p[1])) * (A.spec.height || 1);
        return { ...o, top: [p[0] + f * (T.dx ?? 18) * s, p[1] - (T.dy ?? 72) * s] };
      };
      OBJ.rope_drop = wrap16(R0, {
        draw: (E, o, t, on, S) => R0.draw(E, prox(o, t, S || o._stage), t, on, S),
        seat(o, sk, t, S) {
          const q = prox(o, t, S); if (sk !== "rider2") return R0.seat(q, sk, t, S);
          const r = R0.seat(q, "rider", t, S); if (!r || !Number.isFinite(r.x)) return r;
          const f = r.face || 1, off = rotV([-f * 15 * r.s, 6 * r.s], r.rot || 0);
          return { ...r, x: r.x + off[0], y: r.y + off[1], face: f, pose: o.pose2 || "harness_hang", z: (r.z ?? r.y) + 0.5 };
        },
        point: (E, o, name, t, S) => R0.point(E, prox(o, t, S), name, t, S),
      });
    }

    // ================================================================ (4) steps: board, haul_aboard, tear_free, fumble, squeeze
    // { t, board: "<obj id>" | { obj, seat?, dur? (0.7), arc? (22 px), gait? ("jump"), pose?, end?, until? } } — from where he stands he
    //   jumps / climbs onto an object's seat (cradle p:u / mid, trolley rear / front, lift_car in, train door / cab …) and rides it from
    //   t + dur: writes the `go` to the seat's spot at that time + `ride` / `seat` / `rideOn` (unless he already rides something else).
    //   Out of a window onto the cradle: `climb_sill` pose first, then `board`. A rider with no pose steps takes the seat's own pose; with
    //   pose steps, `end` (default the seat's pose name or "stand") is set at the landing.
    // { t, haul_aboard: { target, obj, seat? ("door"), dur? (0.9) } } on the hauler (in the cab door, on the cradle): reach down, grab the
    //   collar, haul back (haul_collar_reach → haul_collar); the target is lifted aboard by a `board` (pose climb_sill on the way).
    // { t, tear_free: "<dead key>" | { by, dur? (0.7), d? (16 units) } } — the dead one's hand closes on his near sleeve (it reaches,
    //   he leans back in tear_pull), at 0.7 × dur he rips free (a jerk away + white rip marks at the sleeve), the dead one staggers.
    // { t, fumble: true | { dur? (0.6) } } — the held prop twists and nearly drops (rot keys), both hands snatch it (fumble_catch), then
    //   back to the pose before.
    // { t, squeeze: { to: [x, y], dur? (1.4), end? } } — side-on through a narrow gap (pose squeeze, a slow slide) to `to`.
    function seatAt16(S, id, seat, t) {
      const ob = S.objs.find((x) => x.o.id === id); if (!ob) return null;
      try {
        if (ob.o.type === "train") return trainSeat(ob.E, ob.o, seat || "door", t, S);
        const F = OBJ[ob.o.type]; if (F && F.seat) return F.seat(ob.o, seat, t, S);
      } catch (e) { return null; }
      return null;
    }
    function steps16(S) {
      const sortDo = (A) => A.do.sort((a, b) => a.t - b.t);
      // haul_aboard first: it writes a board on the target
      for (const A of S.list) for (const q of A.do || []) {
        if (!q.haul_aboard || q._h16) continue; hid(q, "_h16", true);
        const H = q.haul_aboard, B = H.target && S.actors[H.target]; if (!B) continue;
        const du = H.dur ?? 0.9, prev = lastPose16(A, q.t);
        A.do.push({ t: q.t, pose: "haul_collar_reach" }, { t: q.t + du * 0.45, pose: "haul_collar" }, { t: q.t + du + 0.3, pose: H.end || prev });
        (B.do ||= []).push({ t: q.t + 0.08, pose: "climb_sill" }, { t: q.t + 0.12, board: { obj: H.obj, seat: H.seat || "door", dur: du, gait: "jump", arc: 10, end: H.targetEnd || "stand" } });
        sortDo(A); sortDo(B);
      }
      for (const A of S.list) {
        if (!A.do || !A.do.length) continue;
        const add = [];
        for (const q of A.do) {
          if (q.board && !q._b16) {
            hid(q, "_b16", true);
            const B = typeof q.board === "string" ? { obj: q.board } : q.board, id = B.obj || B.ride, du = B.dur ?? 0.7, t1 = q.t + du;
            const ob = S.objs.find((x) => x.o.id === id), seat = B.seat || A.seat || (ob && ob.o.type === "train" ? "door" : ob && ob.o.type === "trolley" ? "rear" : "mid");
            const p = seatAt16(S, id, seat, t1); if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
            add.push({ t: q.t, go: { to: [p.x, p.y], gait: B.gait || "jump", dur: du, arc: B.arc ?? 22, land: false, ...(B.pose ? { pose: B.pose } : {}) } });
            if (!A.ride) { A.ride = id; A.seat = seat; }
            if (A.ride === id) A.rideOn = [...(A.rideOn || []).filter(([a, b]) => b <= q.t), [t1, B.until ?? 1e9]];
            if (A.do.some((r) => r.pose !== undefined && r.t <= t1) || B.end) add.push({ t: t1 + 0.02, pose: B.end || (typeof p.pose === "string" ? p.pose : "stand") });
          }
          if (q.tear_free && !q._t16) {
            hid(q, "_t16", true);
            const T = typeof q.tear_free === "string" ? { by: q.tear_free } : q.tear_free, du = T.dur ?? 0.7, Z = T.by && S.actors[T.by], prev = lastPose16(A, q.t);
            const f0 = faceBefore(A, q.t) || 1, away = Z ? -(Math.sign(posBefore(Z, q.t)[0] - posBefore(A, q.t)[0]) || f0) : -f0, tr = q.t + du * 0.7;
            add.push({ t: q.t, pose: "tear_pull" }, { t: tr, slide: { d: T.d ?? 16, dir: away, dur: 0.18 } }, { t: q.t + du, pose: prev });
            if (Z) { (Z.do ||= []).push({ t: Math.max(0, q.t - 0.25), pose: Z.spec && Z.spec.kind === "zombie" ? "z_reach_up" : "reach_forward" }, { t: Math.max(0, q.t - 0.05), pose: "reach_forward" }, { t: tr, pose: "stagger" }, { t: tr, slide: { d: 8, dir: -away, dur: 0.2 } }, { t: tr + 0.7, pose: Z.spec && Z.spec.kind === "zombie" ? "z_stand" : "stand" }); sortDo(Z); }
            const ro = { type: "__rip16", actor: A.key, rips: [tr], _stage: S }, g = el("g", {}, S.front); S.objs.push({ o: ro, g, E: OBJ.__rip16.make(g, ro), sortable: false });
          }
          if (q.fumble && !q._f16) {
            hid(q, "_f16", true);
            const F = q.fumble === true ? {} : q.fumble, du = F.dur ?? 0.6, pr = propAt16(A, q.t), prev = lastPose16(A, q.t);
            add.push({ t: q.t + 0.08, pose: "fumble_catch" }, { t: q.t + du, pose: prev });
            if (pr) { const P0 = typeof pr === "string" ? { type: pr } : pr, r0 = P0.rot || 0; [[0, 38], [0.12, -24], [0.26, 58], [0.42, 12], [du, 0]].forEach(([dt, r]) => add.push({ t: q.t + dt, prop: { ...P0, rot: r0 + r } })); }
          }
          if (q.squeeze && !q._s16) {
            hid(q, "_s16", true);
            const Q = q.squeeze, du = Q.dur ?? 1.4, prev = lastPose16(A, q.t);
            if (Q.to) add.push({ t: q.t, pose: "squeeze" }, { t: q.t + 0.05, go: { to: Q.to, gait: "slide", dur: du, ease: "inOut" } }, { t: q.t + du + 0.15, pose: Q.end || prev });
          }
        }
        if (add.length) { A.do.push(...add); sortDo(A); }
      }
    }
    // the rip marks at the sleeve (tear_free)
    OBJ.__rip16 = {
      make(g, o) { return { G: g, L: Array.from({ length: 6 }, () => el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 2.4, "stroke-linecap": "round", opacity: 0 }, g)), scrap: el("path", { fill: "#d9d4c8", stroke: INK, "stroke-width": 1, opacity: 0 }, g) }; },
      draw(E, o, t, on, S) {
        const hp = S && actPt(S, o.actor, "hand1"); let best = null;
        for (const r of o.rips || []) if (t >= r && t < r + 0.9) best = t - r;
        if (!hp || best == null || !on) { E.L.forEach((p) => p.setAttribute("opacity", 0)); E.scrap.setAttribute("opacity", 0); return; }
        const s = hp[2] || 1, u = best / 0.3;
        E.L.forEach((p, k) => { if (best > 0.3) { p.setAttribute("opacity", 0); return; } const a = -1.2 + k * 0.5, r0 = (6 + 10 * u) * s, r1 = (12 + 16 * u) * s; p.setAttribute("d", `M${n1(hp[0] + Math.cos(a) * r0)},${n1(hp[1] + Math.sin(a) * r0)} L${n1(hp[0] + Math.cos(a) * r1)},${n1(hp[1] + Math.sin(a) * r1)}`); p.setAttribute("stroke-width", n2(Math.max(1, 1.6 * s))); p.setAttribute("opacity", n2(1 - u)); });
        const fy = best * best * 260 * s, sx = best * 30 * s;
        E.scrap.setAttribute("d", `M${n1(hp[0] + sx)},${n1(hp[1] + fy)} l${n1(5 * s)},${n1(-2 * s)} l${n1(2 * s)},${n1(4 * s)} l${n1(-6 * s)},${n1(2 * s)} Z`); E.scrap.setAttribute("opacity", n2(1 - best / 0.9));
      },
    };
    Object.defineProperty(OBJ, "__rip16", { enumerable: false });

    // ================================================================ (5) crowd phase "fill" — the dead fill a room's seats / spots
    // phases: [{ at, behavior: "fill", spots: [[x, y], …] (one per member: bench places, the jury box, the aisle, the bench steps), from?:
    //   [[x, y], …] (the shared way in: the door, the aisle — every member walks it first, single file), speed? (m/s, 0.9 | 3 with gait
    //   "run"), gait?, gap? (s between members, 0.7), spread? }] — a `paths` phase with one line per member (from … + its spot): member i
    //   takes spot i. They stop at their spots (paths is the crowd's last movement phase); crowd `look` turns them to the gavel.
    function fill16(S) {
      for (const cw of S.crowds) for (const ph of cw.C.phases || []) {
        if (!ph || ph.behavior !== "fill" || ph._f16) continue;
        hid(ph, "_f16", true);
        const from = ph.from || [];
        ph.behavior = "paths"; ph.lines = (ph.spots || []).map((s) => [...from, s]);
        if (!ph.lines.length) ph.lines = [[[960, 900], [960, 900]]];
      }
    }

    // ================================================================ (6) fire_chain — fires catching one after another along a line
    // { type: "fire_chain", points: [[x, y, w?, h?], …] (each fire's base: shelf after shelf, in the order they catch), at? (0), gap? (s,
    //   0.6), w? (px, 70), h? (px, 110), grow? (0.8), glow?: true, die?: [t, dur] } → one `fire` per point with at = at + i × gap (a fire
    //   ROW where they stand side by side). "He backs away with the torch, the shelves go up behind him" = points from him outward.
    OBJ.fire_chain = { make: () => ({}), draw: () => {} };
    function fireChain16(S) {
      for (const ob of S.objs.slice()) {
        const o = ob.o; if (o.type !== "fire_chain" || o._fc16) continue; hid(o, "_fc16", true);
        (o.points || []).forEach((p, i) => {
          const fo = { type: "fire", x: p[0], y: p[1], w: p[2] ?? o.w ?? 70, h: p[3] ?? o.h ?? 110, at: (o.at ?? 0) + i * (o.gap ?? 0.6), grow: o.grow ?? 0.8, glow: o.glow ?? true, ...(o.die ? { die: o.die } : {}), ...(o.until != null ? { until: o.until } : {}) };
          fo._stage = S; const g = el("g", {}, S.back); S.objs.push({ o: fo, g, E: OBJ.fire.make(g, fo, sid(S.shot.id, "fc" + i + String(o.id || ""))), sortable: false });
        });
      }
    }

    // ================================================================ (7) whisper_arc — a whisper / two knocks running round the dome wall
    // { type: "whisper_arc", from, to ([x, y] | { actor, at: "mouth" | "head" }), along?: [[x, y], …] (the curve the sound runs on — the
    //   dome's wall seen in perspective; from / to are prepended / appended when given), curve? (px: the bow of a plain from → to line, +
    //   = up; default 0.22 × the distance), at? (0: the time the sound leaves; `start` = the same, keeping the object on before it), dur? (2.4 s:
    //   its travel), gap? (px between dots, 15), r? (dot px, 2.5), color? ("#e8f1ff"), alpha? (0.72), tail? (0.5 of the line lit behind
    //   the head), fade? (1.1 s after it arrives), knock?: true (two small ring marks travel the line 0.28 s apart, instead of the
    //   whisper's sound marks), size? (1) } — small, pale, thin: no text. The receiver's head turn = his own `head` / `face` step at
    //   start + dur.
    const crPts = (P, n) => { // Catmull-Rom through P, n samples per span
      if (P.length < 3) return P.slice();
      const out = [];
      for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
        for (let k = 0; k < n; k++) { const u = k / n, u2 = u * u, u3 = u2 * u; out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u3))); } }
      out.push(P[P.length - 1]); return out;
    };
    const arcLen = (P) => { const c = [0]; for (let i = 1; i < P.length; i++) c.push(c[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return c; };
    const atLen = (P, c, d) => { let i = 1; while (i < P.length - 1 && c[i] < d) i++; const L = (c[i] - c[i - 1]) || 1e-6, u = clamp((d - c[i - 1]) / L, 0, 1); return { p: [lerp(P[i - 1][0], P[i][0], u), lerp(P[i - 1][1], P[i][1], u)], dir: [(P[i][0] - P[i - 1][0]) / L, (P[i][1] - P[i - 1][1]) / L] }; };
    OBJ.whisper_arc = {
      make(g, o) { toFront16(g, o); const E = { G: el("g", {}, g), col: o.color || "#e8f1ff" }; E.dots = el("path", { fill: E.col, stroke: "none" }, E.G); E.mk = el("path", { fill: "none", stroke: E.col, "stroke-linecap": "round" }, E.G); E.ring = el("path", { fill: "none", stroke: E.col }, E.G); return E; },
      draw(E, o, t, on, S) {
        vis(E.G, on); if (!on) return;
        const a = ptOf(S, o.from, t), b = ptOf(S, o.to, t), base = (o.along || []).map((p) => [p[0], p[1]]);
        let P = [...(a ? [a.slice(0, 2)] : []), ...base, ...(b ? [b.slice(0, 2)] : [])];
        if (P.length < 2) { E.G.setAttribute("opacity", 0); return; }
        if (P.length === 2) { const d = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), bow = o.curve ?? 0.22 * d, m = [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2 - bow]; P = [P[0], m, P[1]]; }
        P = crPts(P, 14); const c = arcLen(P), L = c[c.length - 1], t0 = o.start ?? o.at ?? 0, du = o.dur ?? 2.4, u = clamp((t - t0) / du, 0, 1);
        const fade = t - t0 - du > 0 ? 1 - clamp((t - t0 - du) / (o.fade ?? 1.1), 0, 1) : 1, A0 = (o.alpha ?? 0.72) * fade, sz = o.size ?? 1;
        if (t < t0 || A0 <= 0.003) { E.dots.setAttribute("d", "M0,0"); E.mk.setAttribute("d", "M0,0"); E.ring.setAttribute("d", "M0,0"); return; }
        const gap = o.gap ?? 15, r = (o.r ?? 2.5) * sz, head = u * L, tail = (o.tail ?? 0.5) * L;
        let d = ""; for (let s = 0; s <= head; s += gap) { const k = 1 - clamp((head - s) / Math.max(1, tail), 0, 1); if (k <= 0.02) continue; const q = atLen(P, c, s).p, rr = r * (0.45 + 0.55 * k); d += `M${n1(q[0] - rr)},${n1(q[1])} a${n2(rr)},${n2(rr)} 0 1,0 ${n2(2 * rr)},0 a${n2(rr)},${n2(rr)} 0 1,0 ${n2(-2 * rr)},0 Z `; }
        E.dots.setAttribute("d", d || "M0,0"); E.dots.setAttribute("opacity", n3(A0 * (o.knock ? 0.45 : 1)));
        if (o.knock) {
          let rd = ""; for (const dk of [0, 0.28]) { const uk = clamp((t - t0 - dk) / du, 0, 1); if (t - t0 - dk < 0 || t - t0 - dk > du + 0.35) continue; const q = atLen(P, c, uk * L).p, pop = uk >= 1 ? clamp((t - t0 - dk - du) / 0.35, 0, 1) : 0;
            for (const rr of [5, 9.5]) { const R = rr * sz * (1 + 0.8 * pop) * (0.9 + 0.1 * Math.sin((t - dk) * 18)); rd += `M${n1(q[0] - R)},${n1(q[1])} a${n2(R)},${n2(R * 0.8)} 0 1,0 ${n2(2 * R)},0 a${n2(R)},${n2(R * 0.8)} 0 1,0 ${n2(-2 * R)},0 Z `; } }
          E.ring.setAttribute("d", rd || "M0,0"); E.ring.setAttribute("stroke-width", n2(1.6 * sz)); E.ring.setAttribute("opacity", n3(A0 * 1.4)); E.mk.setAttribute("d", "M0,0");
        } else {
          E.ring.setAttribute("d", "M0,0");
          if (u < 1) { const H = atLen(P, c, head), nx = -H.dir[1], ny = H.dir[0]; let md = ""; for (const k of [1, 2]) { const R = (5 + 5 * k) * sz, cx = H.p[0] - H.dir[0] * R * 0.6, cy = H.p[1] - H.dir[1] * R * 0.6; md += `M${n1(cx + nx * R * 0.7 + H.dir[0] * R * 0.2)},${n1(cy + ny * R * 0.7 + H.dir[1] * R * 0.2)} Q${n1(cx + H.dir[0] * R)},${n1(cy + H.dir[1] * R)} ${n1(cx - nx * R * 0.7 + H.dir[0] * R * 0.2)},${n1(cy - ny * R * 0.7 + H.dir[1] * R * 0.2)} `; }
            E.mk.setAttribute("d", md); E.mk.setAttribute("stroke-width", n2(1.5 * sz)); E.mk.setAttribute("opacity", n3(A0)); } else E.mk.setAttribute("d", "M0,0");
        }
      },
    };

    // ================================================================ (8) ring_burst — a hit that RINGS (a gavel blow, a bolt, a bell)
    // { type: "ring_burst", x, y | pt: [x, y] | { actor, at } | { obj, pt }, rings: [t, …] (each blow), size? (px, 34), color?
    //   ("#fff3cf"), n? (2 rings), spokes? (8), dur? (0.5) } — two rings + short spokes bursting out from the point, fading in `dur`.
    //   Crowds turn to it with crowd `look: [{ at, to: [x, y] }]` (the gavel call: the dead turn toward each blow).
    const ringD = (x, y, R, k) => `M${n1(x - R)},${n1(y)} a${n2(R)},${n2(R * k)} 0 1,0 ${n2(2 * R)},0 a${n2(R)},${n2(R * k)} 0 1,0 ${n2(-2 * R)},0 Z `;
    const ringBurst = (E, x, y, ts, t, o) => {
      const du = o.dur ?? 0.5, sz = o.size ?? 34, n = o.n ?? 2, ns = o.spokes ?? 8; let rd = "", sd = "", best = 0;
      for (const t0 of ts) { const tau = t - t0; if (tau < 0 || tau > du) continue; const u = tau / du; best = Math.max(best, 1 - u);
        for (let i = 0; i < n; i++) { const R = sz * (0.35 + u * (0.9 + 0.55 * i)); rd += ringD(x, y, R, 0.86); }
        for (let i = 0; i < ns; i++) { const a = (i / ns) * Math.PI * 2 + 0.3, r0 = sz * (0.45 + 0.9 * u), r1 = r0 + sz * 0.35 * (1 - u); sd += `M${n1(x + Math.cos(a) * r0)},${n1(y + Math.sin(a) * r0 * 0.86)} L${n1(x + Math.cos(a) * r1)},${n1(y + Math.sin(a) * r1 * 0.86)} `; } }
      E.rg.setAttribute("d", rd || "M0,0"); E.sp.setAttribute("d", sd || "M0,0");
      E.rg.setAttribute("opacity", n3(best)); E.sp.setAttribute("opacity", n3(best)); E.rg.setAttribute("stroke-width", n2(Math.max(1.2, sz * 0.07))); E.sp.setAttribute("stroke-width", n2(Math.max(1.2, sz * 0.08)));
    };
    const ringEls = (g, col) => ({ rg: el("path", { fill: "none", stroke: col, opacity: 0 }, g), sp: el("path", { fill: "none", stroke: col, "stroke-linecap": "round", opacity: 0 }, g) });
    OBJ.ring_burst = {
      make(g, o) { toFront16(g, o); return ringEls(el("g", {}, g), o.color || "#fff3cf"); },
      draw(E, o, t, on, S) { const p = on ? (o.pt ? ptOf(S, o.pt, t) : [o.x, o.y]) : null; if (!p) { E.rg.setAttribute("opacity", 0); E.sp.setAttribute("opacity", 0); return; } ringBurst(E, p[0], p[1], tl(o.rings), t, o); },
    };

    // ================================================================ (9) oak_doors — the courtroom's oak double doors, seen from the front
    // { type: "oak_doors", id, x (the seam, stage px), y (the floor), w (both leaves, px), h (px), color? ("#5e3a1f"), frame?: true (a
    //   dark architrave), eye? (0.55: the camera height as a fraction of h — the perspective of a leaf swinging toward the lens),
    //   open?: [[t, 0..1]] (both leaves swing TOWARD the camera, 1 ≈ 85°; keys 1 → 0 = slammed shut), bow?: [[t, 0..1]] (the leaves
    //   bulge out under the weight behind: the seam bows open into a dark slit at mid height, panels curve), thump?: [t…] | [[t, amp]]
    //   (a jump under fists / shoulders, ≈ 0.25 s), crack?: [{ at, leaf?: 0 | 1 (0 left), line?: [[u, v], …] (leaf units: u 0 hinge … 1
    //   seam, v 0 floor … 1 top), dur? (0.5) }] (a white crack runs down a panel), burst?: t | { at } (both leaves fly open toward the
    //   camera and slam the walls, splinters + dust — the dead pour through: crowd `pour_in` / `move` from the dark opening), lock?: t
    //   (a key turned: a small click star at the keyhole), brace?: { from: [x, y] (the tube's foot on the floor), to?: [u, v] (on the
    //   leaf, default [0.92, 0.45] of leaf 1), ring?: [t…] (its clamp bolt rings: ring_burst), color? } (the scaffold tube jammed against
    //   them), splinters?: true, z? } — two raised-panel oak leaves (three panels each), brass ring pulls, the dark opening behind. Cover
    //   the PAINTED doors exactly (measure them). Points: seam, lock, leaf0 / leaf1 (leaf centres), brace (the tube's door end).
    const OAK_PANELS = [[0.15, 0.06, 0.85, 0.3], [0.15, 0.36, 0.85, 0.63], [0.15, 0.69, 0.85, 0.93]];
    function oakState(o, t) {
      const bst = o.burst == null ? null : typeof o.burst === "number" ? o.burst : o.burst.at;
      let th = clamp(kv(o.open, t, 0), 0, 1) * 1.48;
      if (bst != null && t >= bst) { const tau = t - bst; th = Math.max(th, 1.5 * EASE.out(clamp(tau / 0.2, 0, 1)) - (tau > 0.2 ? 0.12 * Math.exp(-6 * (tau - 0.2)) * Math.abs(Math.sin((tau - 0.2) * 14)) : 0)); }
      let j = 0; for (const k of tl(o.thump)) { const t0 = Array.isArray(k) ? k[0] : k, A = Array.isArray(k) ? k[1] ?? 1 : 1, tau = t - t0; if (tau >= 0 && tau < 0.5) j += A * Math.exp(-10 * tau) * Math.sin(tau * 38 + 0.6) * 0.9; }
      const b = clamp(kv(o.bow, t, 0), 0, 1.4) + j * 0.5;
      return { th, b, bst };
    }
    function oakMap(o, side, u, v, st) {
      // side -1 = left leaf (hinge at x − w/2), +1 = right leaf; u 0 hinge … 1 seam, v 0 floor … 1 top
      const w = o.w || 200, h = o.h || 400, lw = w / 2, hx = o.x + side * lw, dir = -side, yh = o.y - (o.eye ?? 0.55) * h;
      const th = st.th, k = 1 + 0.38 * u * Math.sin(th), bw = st.b * Math.sin(Math.PI * clamp(v, 0, 1)) * Math.pow(u, 1.4);
      const x = hx + dir * u * lw * Math.cos(th) - dir * bw * 0.06 * w, kk = k * (1 + 0.07 * bw), yv = o.y - v * h;
      return [x, yh + (yv - yh) * kk];
    }
    OBJ.oak_doors = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), col: o.color || "#5e3a1f" }, col = E.col, dk = shadeHex(col, 0.72), lt = shadeHex(col, 1.18);
        E.hole = Pth(E.G, "M0,0", "#0b0c0f", 0);
        if (o.frame) E.frame = Pth(E.G, "M0,0", shadeHex(col, 0.55), 2.6);
        E.leaves = [-1, 1].map((side) => {
          const L = { side, G: el("g", {}, E.G) };
          L.body = Pth(L.G, "M0,0", col, 2.6); L.edge = Pth(L.G, "M0,0", dk, 2);
          L.pan = OAK_PANELS.map(() => ({ o: Pth(L.G, "M0,0", lt, 1.6), i: Pth(L.G, "M0,0", null, 0, { stroke: dk, "stroke-width": 1.4 }) }));
          L.grain = Pth(L.G, "M0,0", null, 0, { stroke: dk, "stroke-width": 1, opacity: 0.6 });
          L.pull = Pth(L.G, "M0,0", null, 0, { stroke: "#c9a64a", "stroke-width": 2.4 });
          L.crk = [Pth(L.G, "M0,0", null, 0, { stroke: "#2a1a10", "stroke-width": 3.6 }), Pth(L.G, "M0,0", null, 0, { stroke: "#fbf6ea", "stroke-width": 1.6 })];
          return L;
        });
        E.key = Pth(E.G, "M0,0", "#1a1a1a", 0);
        E.click = Pth(E.G, "M0,0", null, 0, { stroke: "#fff1b0", "stroke-width": 1.6, opacity: 0 });
        if (o.brace) { E.tube = [Pth(E.G, "M0,0", null, 0, { stroke: INK, "stroke-width": 9 }), Pth(E.G, "M0,0", null, 0, { stroke: o.brace.color || "#aab2b8", "stroke-width": 5.4 }), Pth(E.G, "M0,0", null, 0, { stroke: "#e6ebee", "stroke-width": 1.4 })]; E.clampB = Pth(E.G, "M0,0", "#5b646b", 1.8); E.ring = ringEls(el("g", {}, E.G), "#fff3cf"); }
        const r = rng(hash("oak" + (id || "") + (o.seed ?? 0)));
        E.spl = Array.from({ length: o.splinters === false ? 0 : 16 }, (_, i) => ({ e: Pth(E.G, "M0,0", i % 3 ? lt : col, 1.2, { opacity: 0 }), a: -Math.PI * (0.15 + 0.7 * r()), v: 260 + 420 * r(), sp: (r() - 0.5) * 14, L: 8 + 14 * r(), side: i % 2 ? 1 : -1, y0: 0.25 + 0.55 * r() }));
        E.dust = Array.from({ length: 6 }, () => el("circle", { fill: "#cfc6b4", stroke: "#8e8676", "stroke-width": 1, opacity: 0 }, E.G));
        return E;
      },
      draw(E, o, t, on, S) {
        adopt16(E, o, S); vis(E.G, on); if (!on) return;
        o._z = o.z ?? o.y;
        const st = oakState(o, t), w = o.w || 200, h = o.h || 400;
        E.hole.setAttribute("d", polyD16([[o.x - w / 2, o.y], [o.x - w / 2, o.y - h], [o.x + w / 2, o.y - h], [o.x + w / 2, o.y]]));
        if (E.frame) { const f = w * 0.06; E.frame.setAttribute("d", polyD16([[o.x - w / 2 - f, o.y], [o.x - w / 2 - f, o.y - h - f], [o.x + w / 2 + f, o.y - h - f], [o.x + w / 2 + f, o.y], [o.x + w / 2, o.y], [o.x + w / 2, o.y - h], [o.x - w / 2, o.y - h], [o.x - w / 2, o.y]])); }
        for (const L of E.leaves) {
          const M = (u, v) => oakMap(o, L.side, u, v, st), N = 8;
          const out = []; for (let i = 0; i <= N; i++) out.push(M(0, i / N)); for (let i = 0; i <= N; i++) out.push(M(1, 1 - i / N));
          L.body.setAttribute("d", polyD16(out));
          L.edge.setAttribute("d", polyD16([M(0.97, 0), M(0.97, 1), M(1, 1), M(1, 0)]));
          L.pan.forEach((Q, i) => { const [u0, v0, u1, v1] = OAK_PANELS[i], ring = []; for (let k = 0; k <= 4; k++) ring.push(M(u0, v0 + (v1 - v0) * k / 4)); for (let k = 0; k <= 4; k++) ring.push(M(u1, v1 - (v1 - v0) * k / 4));
            Q.o.setAttribute("d", polyD16(ring)); const a = 0.06, b = 0.03; Q.i.setAttribute("d", lineD([M(u0 + a, v0 + b), M(u0 + a, v1 - b), M(u1 - a, v1 - b)])); });
          let gd = ""; for (const gu of [0.08, 0.5, 0.92]) gd += lineD([M(gu, 0.03), M(gu, 0.5), M(gu, 0.97)]) + " ";
          L.grain.setAttribute("d", gd);
          const pc = M(0.9, 0.5), rr = Math.max(2, w * 0.022) * (1 + 0.3 * Math.sin(st.th));
          L.pull.setAttribute("d", ringD(pc[0], pc[1] + rr, rr, 1.15));
          const cr = (o.crack || []).filter((c) => (c.leaf ?? 1) === (L.side < 0 ? 0 : 1) && t >= c.at);
          let cd = ""; for (const c of cr) { const line = c.line || [[0.55, 0.98], [0.48, 0.82], [0.6, 0.66], [0.5, 0.5], [0.58, 0.36], [0.46, 0.18]], p = clamp((t - c.at) / (c.dur ?? 0.5), 0, 1), n = line.length - 1, upto = p * n; const pts = [];
            for (let k = 0; k <= Math.floor(upto); k++) pts.push(M(line[k][0], line[k][1])); if (upto < n) { const k = Math.floor(upto), f = upto - k; pts.push(M(lerp(line[k][0], line[k + 1][0], f), lerp(line[k][1], line[k + 1][1], f))); }
            cd += lineD(pts) + " "; }
          L.crk.forEach((p) => p.setAttribute("d", cd || "M0,0"));
        }
        const kp = oakMap(o, 1, 0.93, 0.45, st); E.key.setAttribute("d", `M${n1(kp[0] - 1.6)},${n1(kp[1] - 3)} a1.6,1.6 0 1,1 3.2,0 L${n1(kp[0] + 1)},${n1(kp[1] + 4)} L${n1(kp[0] - 1)},${n1(kp[1] + 4)} Z`);
        const lk = o.lock != null ? t - o.lock : -1;
        if (lk >= 0 && lk < 0.3) { const R = 4 + lk * 40; let d = ""; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; d += `M${n1(kp[0] + Math.cos(a) * R * 0.4)},${n1(kp[1] + Math.sin(a) * R * 0.4)} L${n1(kp[0] + Math.cos(a) * R)},${n1(kp[1] + Math.sin(a) * R)} `; } E.click.setAttribute("d", d); E.click.setAttribute("opacity", n2(1 - lk / 0.3)); } else E.click.setAttribute("opacity", 0);
        if (E.tube) {
          const B = o.brace, uv = B.to || [0.92, 0.45], dp = oakMap(o, 1, uv[0], uv[1], st), fp = B.from || [o.x + w * 0.35, o.y + h * 0.12], d = `M${pp(fp)} L${pp(dp)}`;
          E.tube.forEach((p) => p.setAttribute("d", d)); const cx = lerp(fp[0], dp[0], 0.82), cy = lerp(fp[1], dp[1], 0.82), cs = Math.max(4, w * 0.03);
          E.clampB.setAttribute("d", `M${n1(cx - cs)},${n1(cy - cs * 0.7)} L${n1(cx + cs)},${n1(cy - cs * 0.7)} L${n1(cx + cs)},${n1(cy + cs * 0.7)} L${n1(cx - cs)},${n1(cy + cs * 0.7)} Z`);
          ringBurst(E.ring, cx, cy, tl(B.ring), t, { size: Math.max(18, w * 0.16) });
        }
        // the burst: splinters off the seam / lock, dust at the foot
        const bt = st.bst == null ? -1 : t - st.bst;
        E.spl.forEach((P) => { if (bt < 0 || bt > 1.1) { P.e.setAttribute("opacity", 0); return; } const x0 = o.x + P.side * 4, y0 = o.y - P.y0 * h, sc = w / 220, x = x0 + Math.cos(P.a) * P.v * bt * sc * P.side * -1, y = y0 + Math.sin(P.a) * P.v * bt * sc + 0.5 * 1400 * sc * bt * bt, an = P.sp * bt;
          const L2 = P.L * sc; P.e.setAttribute("d", `M${n1(x - Math.cos(an) * L2)},${n1(y - Math.sin(an) * L2)} L${n1(x + Math.cos(an) * L2)},${n1(y + Math.sin(an) * L2)} L${n1(x + Math.cos(an) * L2 + 2)},${n1(y + Math.sin(an) * L2 + 2)} Z`); P.e.setAttribute("opacity", n2(1 - bt / 1.1)); });
        E.dust.forEach((p, k) => { const a = bt - k * 0.03; if (a < 0 || a > 1.3) { p.setAttribute("opacity", 0); return; } const u = a / 1.3, sd = k % 2 ? 1 : -1; p.setAttribute("cx", n1(o.x + sd * w * (0.1 + 0.5 * u + k * 0.04))); p.setAttribute("cy", n1(o.y - h * (0.03 + 0.08 * u))); p.setAttribute("r", n1(w * (0.03 + 0.09 * u))); p.setAttribute("opacity", n2(0.7 * (1 - u))); });
      },
      point(E, o, name, t) {
        const st = oakState(o, t), w = o.w || 200, h = o.h || 400;
        if (name === "lock") return oakMap(o, 1, 0.93, 0.45, st); if (name === "leaf0") return oakMap(o, -1, 0.5, 0.5, st); if (name === "leaf1") return oakMap(o, 1, 0.5, 0.5, st);
        if (name === "brace" && o.brace) { const uv = o.brace.to || [0.92, 0.45]; return oakMap(o, 1, uv[0], uv[1], st); }
        return [o.x, o.y - h * 0.5 + 0 * w];
      },
    };

    // ================================================================ (10) fire_door — the steel fire door on ONE link (the Hall of Records)
    // { type: "fire_door", x (the opening's centre), y (its floor), w, h (the opening, px), at_glow? (at_drop − 3: the link starts to
    //   heat), at_drop (the link lets go), dur? (0.24: the drop — fast, heavy, no bounce), window?: true (a small wired-glass pane),
    //   color? ("#6c7378"), paint?: true (false = the door is PAINTED on the plate: only the link, its glow, the dust and the slam are
    //   drawn — drop the painted door with a `plate_drop` piece at the same at_drop + dur, `floor` = y), link?: [x, y] (default above the
    //   hanging door's top centre), dust?: true, z? } — hanging open over the opening in its two guide channels, held on a small chain
    //   link under a hook: the link goes dull red → orange → white (a halo grows, sparks drip), then snaps; the door drops straight down
    //   and seals the opening with a slam (white line along the floor, dust out both sides). Pair: `fx.shake` 0.4 s at the slam, sfx
    //   steel boom; the cold open cuts on the white link (before at_drop). Points: link, bottom, top.
    function fdGeo(o) {
      const w = o.w || 120, h = o.h || 210, wd = w * 1.08, hd = h * 1.03, top0 = o.y - h - 3 - hd;
      return { w, h, wd, hd, top0, link: o.link || [o.x, top0 - Math.max(6, w * 0.07)] };
    }
    const fdDrop = (o, t) => { const du = o.dur ?? 0.24, a = o.at_drop ?? 1e9; return t < a ? 0 : Math.min(1, Math.pow((t - a) / du, 2)); };
    OBJ.fire_door = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, G0 = fdGeo(o), col = o.color || "#6c7378";
        E.guides = Pth(E.G, "M0,0", "#4a5157", 2);
        E.door = el("g", {}, E.G);
        if (o.paint !== false) {
          Pth(E.door, `M${-G0.wd / 2},0 L${G0.wd / 2},0 L${G0.wd / 2},${G0.hd} L${-G0.wd / 2},${G0.hd} Z`, col, 2.6);
          let rib = ""; for (let k = 1; k < 6; k++) { const x = -G0.wd / 2 + (G0.wd * k) / 6; rib += `M${n1(x)},${n1(G0.hd * 0.04)} L${n1(x)},${n1(G0.hd * 0.9)} `; }
          Pth(E.door, rib, null, 0, { stroke: shadeHex(col, 0.78), "stroke-width": Math.max(1, G0.w * 0.012) });
          Pth(E.door, `M${-G0.wd / 2},${n1(G0.hd * 0.9)} L${G0.wd / 2},${n1(G0.hd * 0.9)} L${G0.wd / 2},${G0.hd} L${-G0.wd / 2},${G0.hd} Z`, shadeHex(col, 0.7), 1.6);
          Pth(E.door, `M${n1(-G0.wd / 2 + 3)},3 L${n1(G0.wd / 2 - 3)},3`, null, 0, { stroke: shadeHex(col, 1.3), "stroke-width": 1.4 });
          if (o.window !== false) { const pw = G0.wd * 0.22, ph = G0.hd * 0.16, px = -pw / 2, py = G0.hd * 0.18; Pth(E.door, `M${n1(px)},${n1(py)} L${n1(px + pw)},${n1(py)} L${n1(px + pw)},${n1(py + ph)} L${n1(px)},${n1(py + ph)} Z`, "#93aab0", 1.8, { "fill-opacity": 0.85 }); let m = ""; for (let k = -6; k <= 6; k++) { const a = px + (pw * (k + 6)) / 6; m += `M${n1(a)},${n1(py)} L${n1(a - pw / 2)},${n1(py + ph)} M${n1(a - pw)},${n1(py)} L${n1(a - pw / 2)},${n1(py + ph)} `; } const cid = sid(id || o.id || "fd", "fdwc"), cp = el("clipPath", { id: cid }, el("defs", {}, E.door)); el("rect", { x: px, y: py, width: pw, height: ph }, cp); Pth(E.door, m, null, 0, { stroke: "#55666b", "stroke-width": 0.8, "clip-path": `url(#${cid})` }); }
          el("circle", { cx: 0, cy: -2, r: Math.max(2, G0.w * 0.025), fill: "none", stroke: INK, "stroke-width": 1.6 }, E.door); // the eye on top
        }
        E.hook = Pth(E.G, "M0,0", "#3e4449", 1.6);
        E.halo = el("circle", { fill: "#ff9a3a", opacity: 0 }, E.G);
        E.link = [Pth(E.G, "M0,0", null, 0, { stroke: INK, "stroke-width": 3.6 }), Pth(E.G, "M0,0", null, 0, { stroke: "#5e6266", "stroke-width": 2 })];
        E.bits = [Pth(E.G, "M0,0", null, 0, { stroke: "#ffcf7a", "stroke-width": 2, opacity: 0 }), Pth(E.G, "M0,0", null, 0, { stroke: "#ffcf7a", "stroke-width": 2, opacity: 0 })];
        E.drip = Array.from({ length: 6 }, () => el("circle", { fill: "#ffd27a", opacity: 0 }, E.G));
        E.slam = Pth(E.G, "M0,0", null, 0, { stroke: "#fffbe8", "stroke-width": 3, opacity: 0 });
        E.dust = Array.from({ length: 10 }, () => el("circle", { fill: "#bdb6a8", stroke: "#7d776c", "stroke-width": 1, opacity: 0 }, E.G));
        return E;
      },
      draw(E, o, t, on, S) {
        adopt16(E, o, S); vis(E.G, on); if (!on) return;
        o._z = o.z ?? o.y;
        const G0 = fdGeo(o), a = o.at_drop ?? 1e9, ag = o.at_glow ?? a - 3, du = o.dur ?? 0.24, k = fdDrop(o, t), dy = k * (G0.hd + 3), s = G0.w / 120;
        const gx = G0.wd / 2 + 3, top = G0.top0 - 8;
        E.guides.setAttribute("d", `M${n1(o.x - gx - 4)},${n1(o.y)} L${n1(o.x - gx - 4)},${n1(top)} L${n1(o.x - gx + 2)},${n1(top)} L${n1(o.x - gx + 2)},${n1(o.y)} Z M${n1(o.x + gx - 2)},${n1(o.y)} L${n1(o.x + gx - 2)},${n1(top)} L${n1(o.x + gx + 4)},${n1(top)} L${n1(o.x + gx + 4)},${n1(o.y)} Z`);
        E.door.setAttribute("transform", `translate(${n1(o.x)},${n1(G0.top0 + dy)})`);
        const L = G0.link, eye = [o.x, G0.top0 - 2], gl = clamp((t - ag) / Math.max(0.1, a - ag), 0, 1), col = ramp([[0, "#5e6266"], [0.35, "#8a2a12"], [0.7, "#ff7a1a"], [1, "#fff2c0"]], gl);
        E.hook.setAttribute("d", `M${n1(L[0] - 10 * s)},${n1(L[1] - 12 * s)} L${n1(L[0] + 10 * s)},${n1(L[1] - 12 * s)} L${n1(L[0] + 10 * s)},${n1(L[1] - 7 * s)} L${n1(L[0] + 2 * s)},${n1(L[1] - 7 * s)} L${n1(L[0] + 2 * s)},${n1(L[1] - 3 * s)} L${n1(L[0] - 2 * s)},${n1(L[1] - 3 * s)} L${n1(L[0] - 2 * s)},${n1(L[1] - 7 * s)} L${n1(L[0] - 10 * s)},${n1(L[1] - 7 * s)} Z`);
        const lk = `M${n1(L[0] - 2.4 * s)},${n1(L[1] - 4 * s)} L${n1(L[0] - 2.4 * s)},${n1(eye[1] + 1 * s)} Q${n1(L[0])},${n1(eye[1] + 4 * s)} ${n1(L[0] + 2.4 * s)},${n1(eye[1] + 1 * s)} L${n1(L[0] + 2.4 * s)},${n1(L[1] - 4 * s)} Q${n1(L[0])},${n1(L[1] - 7 * s)} ${n1(L[0] - 2.4 * s)},${n1(L[1] - 4 * s)} Z`;
        const intact = t < a;
        E.link.forEach((p) => p.setAttribute("d", intact ? lk : "M0,0")); E.link[1].setAttribute("stroke", col); E.link[0].setAttribute("stroke-width", n2(3.6 * Math.max(0.6, s))); E.link[1].setAttribute("stroke-width", n2(2 * Math.max(0.6, s)));
        const hr = (6 + 26 * gl) * s * (1 + 0.08 * Math.sin(t * 23)); E.halo.setAttribute("cx", n1(L[0])); E.halo.setAttribute("cy", n1((L[1] + eye[1]) / 2)); E.halo.setAttribute("r", n1(hr)); E.halo.setAttribute("fill", gl > 0.8 ? "#ffd27a" : "#ff8a3a"); E.halo.setAttribute("opacity", n3(intact ? 0.55 * gl : Math.max(0, 0.55 * (1 - (t - a) / 0.25))));
        E.drip.forEach((p, i) => { const per = 0.55, ph = ((t * 1.0 + i * 0.37) % per) / per, live = intact && gl > 0.75; if (!live) { p.setAttribute("opacity", 0); return; } p.setAttribute("cx", n1(L[0] + (i % 3 - 1) * 2 * s)); p.setAttribute("cy", n1(eye[1] + ph * 70 * s)); p.setAttribute("r", n1(1.3 * Math.max(0.7, s))); p.setAttribute("opacity", n2(1 - ph)); });
        // the snapped halves fly
        const bt = t - a; E.bits.forEach((p, i) => { if (bt < 0 || bt > 0.7) { p.setAttribute("opacity", 0); return; } const sd = i ? 1 : -1, x = L[0] + sd * (10 + 60 * bt) * s, y = L[1] - 2 * s + (-30 * bt + 400 * bt * bt) * s; p.setAttribute("d", `M${n1(x - 2 * s)},${n1(y)} Q${n1(x)},${n1(y - 3 * s)} ${n1(x + 2 * s)},${n1(y)}`); p.setAttribute("opacity", n2(1 - bt / 0.7)); });
        // the slam: a white line along the floor + dust out both sides
        const st = t - a - du;
        if (st >= 0 && st < 0.12) { E.slam.setAttribute("d", `M${n1(o.x - G0.wd / 2 - 8)},${n1(o.y)} L${n1(o.x + G0.wd / 2 + 8)},${n1(o.y)}`); E.slam.setAttribute("opacity", n2(1 - st / 0.12)); } else E.slam.setAttribute("opacity", 0);
        E.dust.forEach((p, i) => { const q = st - (i >> 1) * 0.03; if (o.dust === false || q < 0 || q > 1.5) { p.setAttribute("opacity", 0); return; } const u = q / 1.5, sd = i % 2 ? 1 : -1; p.setAttribute("cx", n1(o.x + sd * (G0.wd / 2 + (10 + (i >> 1) * 14) * s + 90 * s * Math.sqrt(u)))); p.setAttribute("cy", n1(o.y - (6 + 24 * u + (i >> 1) * 5) * s)); p.setAttribute("r", n1((7 + 22 * u) * s)); p.setAttribute("opacity", n2(0.8 * (1 - u))); });
      },
      point(E, o, name, t) { const G0 = fdGeo(o), dy = fdDrop(o, t) * (G0.hd + 3); return name === "link" ? G0.link : name === "top" ? [o.x, G0.top0 + dy] : [o.x, G0.top0 + G0.hd + dy]; },
    };

    // ================================================================ (11) ceiling_smoke + heat_haze
    // { type: "ceiling_smoke", line: [[x, y, thick?], …] (the ceiling: the smoke's top runs along it; thick = the band's depth px there,
    //   default 60), from? (0: rolls from the line's start | 1: from its end), at? (0), speed? (px/s, 140), color? ("#2e2c2e"), alpha?
    //   (0.72), puff? (px between puffs, 34), until? } — dark smoke rolling along under the ceiling, its front billowing, thickening
    //   behind. { type: "heat_haze", area: [x0, y0, x1, y1], n? (14), alpha? (0.12), color? ("#fff1d6"), at?, until? } — pale wavy
    //   strands rising and wobbling over a fire (the heat shimmer), drawn in front.
    OBJ.ceiling_smoke = {
      make(g, o) { const E = { G: el("g", { opacity: o.alpha ?? 0.72 }, g) }; const n = 80; E.p = Array.from({ length: n }, () => el("circle", { fill: o.color || "#2e2c2e", opacity: 0 }, E.G)); E.hi = Array.from({ length: n }, () => el("path", { fill: "none", stroke: shadeHex(o.color || "#2e2c2e", 1.5), "stroke-width": 1.4, opacity: 0 }, E.G)); return E; },
      draw(E, o, t, on, S) {
        vis(E.G, on); if (!on) return;
        let P = (o.line || [[0, 120], [1920, 120]]).map((q) => [q[0], q[1], q[2] ?? 60]); if (o.from === 1) P = P.slice().reverse();
        const c = arcLen(P), Lt = c[c.length - 1], front = (o.speed ?? 140) * Math.max(0, t - (o.at ?? 0)), gap = o.puff ?? 34;
        E.p.forEach((e, i) => {
          const s0 = i * gap; if (s0 > Math.min(front, Lt) || s0 > Lt) { e.setAttribute("opacity", 0); E.hi[i].setAttribute("opacity", 0); return; }
          const q = atLen(P, c, s0).p; let j = 1; while (j < P.length - 1 && c[j] < s0) j++; const th = lerp(P[j - 1][2], P[j][2], clamp((s0 - c[j - 1]) / ((c[j] - c[j - 1]) || 1), 0, 1));
          const age = (front - s0) / Math.max(1, o.speed ?? 140), grow = clamp(age / 1.2, 0.25, 1), r = th * 0.66 * grow * (0.85 + 0.15 * Math.sin(t * 0.9 + i * 1.7)), roll = (front - s0 < gap * 2) ? Math.sin(t * 3 + i) * 0.15 : 0;
          e.setAttribute("cx", n1(q[0] + Math.sin(i * 2.3) * gap * 0.3)); e.setAttribute("cy", n1(q[1] + r * (0.62 + roll + 0.18 * Math.sin(i * 1.9)))); e.setAttribute("r", n1(r)); e.setAttribute("opacity", 1);
          const h = E.hi[i]; h.setAttribute("d", `M${n1(q[0] - r * 0.6)},${n1(q[1] + r * 0.5)} Q${n1(q[0])},${n1(q[1] + r * 0.1)} ${n1(q[0] + r * 0.6)},${n1(q[1] + r * 0.5)}`); h.setAttribute("opacity", 0.35);
        });
      },
    };
    OBJ.heat_haze = {
      make(g, o) { toFront16(g, o); const E = { G: el("g", { opacity: o.alpha ?? 0.12 }, g) }; E.L = Array.from({ length: o.n ?? 14 }, () => el("path", { fill: "none", stroke: o.color || "#fff1d6", "stroke-width": 2, "stroke-linecap": "round" }, E.G)); return E; },
      draw(E, o, t, on) {
        vis(E.G, on); if (!on) return;
        const [x0, y0, x1, y1] = o.area || [800, 500, 1100, 900], H = y1 - y0;
        E.L.forEach((p, i) => { const fx = (i + 0.5) / E.L.length, x = lerp(x0, x1, fx), ph = ((t * 0.5 + i * 0.37) % 1), yb = y1 - ph * H * 0.6, len = H * 0.35; let d = `M${n1(x)},${n1(yb)}`; for (let k = 1; k <= 8; k++) { const u = k / 8; d += ` L${n1(x + Math.sin(t * 6 + i * 2.1 + u * 7) * 4 * (0.5 + u))},${n1(yb - u * len)}`; } p.setAttribute("d", d); p.setAttribute("opacity", n2(Math.sin(Math.PI * ph))); });
      },
    };

    // ================================================================ (12) train kind "metro" + metro_fx (Line Four's silver cars)
    // train { kind: "metro" } — the silver Line Four metro: the commuter drawing (two sliding doors a side, a window row, a cab at both
    //   ends) in brushed silver with grey doors, 6 cars; side, front and perspective `track` views, doors, dead, lights, riders as any train.
    // { type: "metro_fx", id, train: "<train id>" (SIDE view only: in front / track views it draws nothing), chocks?: true | [i, …]
    //   (yellow steel wheel chocks on the rail, i = wheel index from the front, 0-based; true = every wheel), chockSide? (1: the chock sits
    //   on the wheel's FRONT side — the downhill side when the front faces down the slope; −1 behind), chock_out?: [{ i, at, dir? (+1 =
    //   forward) }] (the track bar knocks it out: a clank star, it skids off and lands upside down), runners?: [{ at, from (car, 1-based),
    //   to (car), speed? (m/s, 4), n? (1), gap? (s, 0.45), kind?: "zombie" | "human", color? }] (figures running INSIDE the train, seen
    //   only through the windows and the door glass: the hero running car to car, the dead pouring after him), slap?: [{ car, win? (index
    //   in that car's window row) | door? (0 | 1: the door glass), at: t | [t…] }] (→ glass_slap hands on that pane: faces hammering the
    //   glass of a standing train), ladder?: { end?: "front" | "rear", color? } (a steel ladder hooked over the roof at the cab end),
    //   fall?: { edge: x (stage px where the bridge deck ends), water: y (the river's surface), splash? (3) } (cars that roll past the
    //   edge droop, tip over it one after another and drop into the river nose first — a big splash each — and sink; the dead inside stay
    //   inside; pass B2: `style: "pitch"` + `from` — see mtPitch below), chock_out[].fly (pass B2: mtChockFly), z? } — riders: `ride: "<metro_fx id>", seat: "roof:u"` (lying flat on the roof, u 0 = the front … 1 = the rear) or
    //   "ladder:v" (on the ladder, v 0 = foot … 1 = top). Points: ladder_foot, ladder_top, roof:u, wheel:i, chock:i.
    if (typeof TRAIN !== "undefined" && TRAIN.commuter && !TRAIN.metro) TRAIN.metro = { ...TRAIN.commuter, color: "#d3d7da", roof: "#99a0a5", door: "#bcc3c7", panel: "#c9ced2", cars: 6 };
    const MT = { Bo: 205, ax: 72, wr: 21, roof: -213, top: -205, wy: [-158, -102], dwy: [-156, -110] };
    function mtTrain(S, o) { const ob = S && S.objs.find((x) => x.o.type === "train" && x.o.id === o.train); return ob && !ob.o.track && ob.o.view !== "front" ? ob : null; }
    function mtCars(tob) { return tob.o._mt16 || hid(tob.o, "_mt16", trainCars(tob.o)); }
    function mtWheels(cars) { const W = []; for (const c of cars) { if (c.loco) continue; for (const bc of [c.xa - MT.Bo, c.xb + MT.Bo]) for (const a of [MT.ax, -MT.ax]) W.push(bc + a); } return W.sort((a, b) => b - a); }
    const mtAt = (S, tob, t) => { const [X, Y, s] = trainAt(tob.o, t, S), f = tob.o.face || 1; return { X, Y, s, f, P: (lx, ly) => [X + f * lx * s, Y + ly * s] }; };
    const mtLadder = (cars, end) => { const last = cars[cars.length - 1]; return end === "rear" ? { foot: [last.xb - 34, 0], top: [last.xb - 2, MT.roof + 1], hook: [last.xb + 12, MT.roof], dir: -1 } : { foot: [34, 0], top: [2, MT.roof + 1], hook: [-12, MT.roof], dir: 1 }; };
    // the dead one / the hero inside, upper body (local train units, facing dir)
    function mtRunner(dir, kind, fill, bob, ph) {
      const hy = -141 + bob, hx = dir * 2, sw = Math.sin(ph) * 14;
      const body = `M${n1(hx)},${n1(hy + 10)} L${n1(hx - dir * 3)},${n1(hy + 50)}`;
      const arms = kind === "zombie" ? `M${n1(hx)},${n1(hy + 18)} L${n1(hx + dir * 22)},${n1(hy + 16 + sw * 0.2)} M${n1(hx)},${n1(hy + 20)} L${n1(hx + dir * 20)},${n1(hy + 24 - sw * 0.2)}` : `M${n1(hx)},${n1(hy + 18)} L${n1(hx + dir * sw * 0.6)},${n1(hy + 38)} M${n1(hx)},${n1(hy + 18)} L${n1(hx - dir * sw * 0.6)},${n1(hy + 38)}`;
      const coat = `M${n1(hx - 11)},${n1(hy + 52)} L${n1(hx - 10)},${n1(hy + 17)} Q${n1(hx)},${n1(hy + 11)} ${n1(hx + 10)},${n1(hy + 17)} L${n1(hx + 11)},${n1(hy + 52)} Z`;
      return { hx, hy, body, arms, coat, fill };
    }
    function mtCarD(c) { // a simplified silver car for the fall (local units)
      const r = 10; let d = `M${n1(c.xb + r)},${MT.top} L${n1(c.xa - r)},${MT.top} Q${n1(c.xa)},${MT.top} ${n1(c.xa)},${MT.top + r} L${n1(c.xa)},-40 L${n1(c.xb)},-40 L${n1(c.xb)},${MT.top + r} Q${n1(c.xb)},${MT.top} ${n1(c.xb + r)},${MT.top} Z`;
      let win = ""; for (const [a, b] of c.wins) win += `M${n1(a)},${MT.wy[0]} L${n1(b)},${MT.wy[0]} L${n1(b)},${MT.wy[1]} L${n1(a)},${MT.wy[1]} Z `;
      let door = "", dwin = ""; for (const dc of c.doors) { door += `M${n1(dc - 37)},-166 L${n1(dc + 37)},-166 L${n1(dc + 37)},-52 L${n1(dc - 37)},-52 Z M${n1(dc)},-166 L${n1(dc)},-52 `; dwin += `M${n1(dc - 31)},${MT.dwy[0]} L${n1(dc - 7)},${MT.dwy[0]} L${n1(dc - 7)},${MT.dwy[1]} L${n1(dc - 31)},${MT.dwy[1]} Z M${n1(dc + 7)},${MT.dwy[0]} L${n1(dc + 31)},${MT.dwy[0]} L${n1(dc + 31)},${MT.dwy[1]} L${n1(dc + 7)},${MT.dwy[1]} Z `; }
      let wh = "", bog = ""; for (const bc of [c.xa - MT.Bo, c.xb + MT.Bo]) { bog += `M${n1(bc - 108)},-42 L${n1(bc + 108)},-42 L${n1(bc + 100)},-24 L${n1(bc - 100)},-24 Z `; for (const a of [-MT.ax, MT.ax]) wh += `M${n1(bc + a - 21)},-21 a21,21 0 1,0 42,0 a21,21 0 1,0 -42,0 Z `; }
      return { body: d, win, door, dwin, wh, bog, roof: `M${n1(c.xb + 8)},${MT.roof} L${n1(c.xa - 8)},${MT.roof} L${n1(c.xa - 8)},${MT.top} L${n1(c.xb + 8)},${MT.top} Z` };
    }
    function mtFall(S, o, tob, cars) { // per car: the time its front passes the edge (d = 0) and the time it tips (d = L / 2)
      if (o._mtf16 && o._mtf16.S === S) return o._mtf16;
      const F = o.fall, f = tob.o.face || 1, T = Math.max(4, (S.shotDur || 8) + 6), dt = 1 / 60, out = cars.map(() => ({ t0: null, tip: null, v: 0, a0: 10 }));
      const dOf = (c, t) => { const [X, , s] = trainAt(tob.o, t, S); return (f * (X - F.edge)) / s + c.xa; };
      for (let t = 0; t <= T; t += dt) cars.forEach((c, k) => { const R = out[k], d = dOf(c, t); if (R.t0 == null && d > 0) R.t0 = t; if (R.tip == null && d >= (c.xa - c.xb) / 2) { R.tip = t; const [x1] = trainAt(tob.o, t + 0.02, S), [x0] = trainAt(tob.o, Math.max(0, t - 0.02), S); R.v = Math.abs(x1 - x0) / 0.04; } });
      return hid(o, "_mtf16", { S, out, dOf });
    }
    // ---- E016 pass B2 (2026-11-21, opt-in): chock_out[].fly + fall.style "pitch" (+ fall.from). Absent = the pass B paths above.
    // chock_out.fly: true | { dist? (m, 1.0), drop? (m toward the lens, 0.35), height? (m, 0.55), dur? (s, 0.5), spin? (turns, 1.5) } —
    // the clank, then the chock tumbles clear of the wheel on a short arc off the rail and lands upside down on the ballast (a dust puff).
    function mtChockFly(C, out, tau, s, d, dd) {
      const fl = out.fly === true ? {} : out.fly, um = UM16 * s, dist = (fl.dist ?? 1.0) * um, drop = (fl.drop ?? 0.35) * um, hg = (fl.height ?? 0.55) * um, T1 = fl.dur ?? 0.5, spin = fl.spin ?? 1.5;
      const c0 = [C.p[0] + d * 15 * s, C.p[1] - 8 * s]; let x = c0[0], y = c0[1], rot = 0;
      if (tau >= 0 && tau < T1) { const u = tau / T1; x += dd * dist * 0.85 * u; y += drop * u - 4 * hg * u * (1 - u); rot = dd * 360 * spin * u; }
      else if (tau >= T1) { const u = clamp((tau - T1) / 0.22, 0, 1); x += dd * dist * (0.85 + 0.15 * smooth(u)); y += drop - 4 * hg * 0.16 * u * (1 - u); rot = dd * 360 * spin; }
      C.G.setAttribute("transform", `translate(${n1(x)},${n1(y)}) rotate(${n1(rot)}) scale(${n3(d * s)},${n3(s)}) translate(-15,8)`);
      if (tau >= 0 && tau < 0.16) { const R = (6 + tau * 120) * s; let sd = ""; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; sd += `M${n1(C.p[0] + Math.cos(a) * R * 0.35)},${n1(C.p[1] - 8 * s + Math.sin(a) * R * 0.35)} L${n1(C.p[0] + Math.cos(a) * R)},${n1(C.p[1] - 8 * s + Math.sin(a) * R)} `; } C.star.setAttribute("d", sd); C.star.setAttribute("opacity", n2(1 - tau / 0.16)); } else C.star.setAttribute("opacity", 0);
      const lt = tau - T1, gx = c0[0] + dd * dist * 0.85, gy = c0[1] + drop + 8 * s;
      C.dust.forEach((e, i) => { const q = lt - i * 0.03; if (q < 0 || q > 0.7) { e.setAttribute("opacity", 0); return; } const u = q / 0.7, sd = i % 2 ? 1 : -1; e.setAttribute("cx", n1(gx + sd * (6 + 26 * Math.sqrt(u) + i * 4) * s)); e.setAttribute("cy", n1(gy - (3 + 12 * u + i * 2) * s)); e.setAttribute("r", n1((4 + 10 * u) * s)); e.setAttribute("opacity", n2(0.75 * (1 - u))); });
    }
    // fall.style "pitch": per car a small 2-D rigid-body run (fixed 1/120 s steps, deterministic). The front passes the edge (rides over
    // the corner, a slight sag) → once its middle is past the corner it PITCHES nose-down about the corner (gravity torque × `tip`)
    // while it slides on (pushed by the train, pulled by gravity) — the car behind, coupled, has its nose lifted by the rising tail →
    // the rear clears the corner and the car flies free (spin kept) → the nose knifes into the river (big spray + plunge), the water
    // brakes it, it turns toward `settle` degrees nose-down and sinks below the surface within `sink` s of its nose hitting the water.
    // fall.from: n = n cars of this train already went over in an earlier shot: n virtual cars ahead of the first one (same motion,
    // extrapolated back before t 0), so the shot opens with the last of them still going in, coupled to the first car on screen.
    function mtPitch(S, o, tob, cars) {
      if (o._mtp16 && o._mtp16.S === S) return o._mtp16;
      const F = o.fall, f = tob.o.face || 1, nV = Math.max(0, Math.round(F.from ?? 0)), dt = 1 / 120, T = Math.max(4, (S.shotDur || 8) + 4);
      const [X0, Y0, s] = trainAt(tob.o, 0, S), um = UM16 * s, gU = 9.8 * UM16, gP = 9.8 * um, wy = F.water ?? 1080;
      let v0 = (trainAt(tob.o, 0.05, S)[0] - X0) / 0.05; const m0 = (tob.o.moves || [])[0];
      if (Math.abs(v0) < 1 && m0 && m0.to) v0 = (m0.to[0] - X0) / Math.max(0.1, m0.dur || 2);
      const Xof = (t) => (t >= 0 ? trainAt(tob.o, t, S)[0] : X0 + v0 * t), Yof = (t) => (t >= 0 ? trainAt(tob.o, t, S)[1] : Y0);
      const vloc = (t) => Math.abs(Xof(t + 0.01) - Xof(t - 0.01)) / 0.02 / s;
      const gap = cars.length > 1 ? cars[0].xb - cars[1].xa : TR_GAP, tpl = cars[0], Lt = tpl.xa - tpl.xb;
      const all = [];
      for (let j = 0; j < nV; j++) { const sh = (nV - j) * (Lt + gap); all.push({ xa: tpl.xa + sh, xb: tpl.xb + sh, wins: tpl.wins.map(([a, b]) => [a + sh, b + sh]), doors: tpl.doors.map((x) => x + sh), virt: true }); }
      for (const c of cars) all.push({ ...c, virt: false });
      const dOf = (c, t) => (f * (Xof(t) - F.edge)) / s + c.xa;
      // start early enough that every virtual car is simulated from the moment its front reached the edge
      let t0 = 0; for (const c of all) { const d0 = dOf(c, 0), vl = Math.abs(v0) / s; if (d0 > 0 && vl > 1) t0 = Math.min(t0, -d0 / vl - 0.1); }
      t0 = Math.max(-60, t0);
      const E0 = [F.edge, F.deck ?? Yof(Math.max(0, t0))], sag = (F.sag ?? 2.5) * D2R, gain = F.tip ?? 3, thS = (F.settle ?? 55) * D2R, sinkT = F.sink ?? 2.0;
      // world point of a car's local point (lx, ly) when its local anchor A sits at world P, nose-down angle th (rad)
      const W = (P, A, th, lx, ly) => { const v = [f * s * (lx - A[0]), s * (ly - A[1])], a = f * th, c = Math.cos(a), sn = Math.sin(a); return [P[0] + v[0] * c - v[1] * sn, P[1] + v[0] * sn + v[1] * c]; };
      const N = Math.ceil((T - t0) / dt) + 1, CY = -100;
      const st = all.map((c) => ({ c, L: c.xa - c.xb, xm: (c.xa + c.xb) / 2, mode: 0, p: 0, u: 0, th: 0, om: 0, P: null, Pp: null, v: [0, 0], tw: null, wx: 0, tr: null, rx: 0, rec: new Float32Array(N * 5), cx: null }));
      const cutOf = (P, A, th, c) => { const Q = [[c.xa, -213], [c.xb, -213], [c.xb, 0], [c.xa, 0]].map((v) => W(P, A, th, v[0], v[1])), xs = []; for (let i = 0; i < 4; i++) { const a = Q[i], b = Q[(i + 1) % 4]; if ((a[1] - wy) * (b[1] - wy) < 0) xs.push(lerp(a[0], b[0], (wy - a[1]) / (b[1] - a[1]))); } return xs.length >= 2 ? [Math.min(...xs), Math.max(...xs)] : null; };
      for (let i = 0; i < N; i++) {
        const t = t0 + i * dt;
        st.forEach((R, k) => {
          const c = R.c, A = [R.xm, CY];
          if (R.mode === 0) { // on the deck: the train draws it — unless the tail of the car ahead, pitching, lifts its coupled nose
            const d = dOf(c, t); R.th = 0;
            if (d > 0) { R.mode = 2; R.p = d; R.u = vloc(t); }
            else {
              const ah = k > 0 ? st[k - 1] : null; let lift = 0, Pv = null;
              if (ah && ah.mode === 2) { const rc = W(E0, [ah.c.xa - ah.p, 0], ah.th, ah.c.xb, -60), Y = Yof(t), xr = Xof(t) + f * s * (c.xb + 205), arm = s * (c.xa - c.xb - 205); lift = Math.asin(clamp((Y - 60 * s - rc[1]) / arm, 0, Math.sin(14 * D2R))); Pv = [xr, Y]; }
              if (lift > 0.002) { R.th = -lift; R.P = W(Pv, [c.xb + 205, 0], -lift, R.xm, CY); R.rec.set([1, R.P[0], R.P[1], -lift, 0], i * 5); return; }
              R.rec.set([0, 0, 0, 0, 0], i * 5); return;
            }
          }
          if (R.mode === 2) { // over the corner: sag, then pitch about it while sliding on
            const vt = vloc(t), noseW = W(E0, [c.xa - R.p, 0], R.th, c.xa, 0)[1] >= wy;
            R.u = Math.max(vt, R.u + gU * Math.sin(R.th) * (F.slide ?? 1.2) * dt - (noseW ? 0.9 * R.u * dt : 0)); R.p += R.u * dt;
            const r = R.p - R.L / 2;
            if (r < 0) { R.th = sag * smooth(clamp(R.p / (R.L / 2), 0, 1)); R.om = 0; }
            else { let al = gain * gU * r * Math.cos(R.th) / (R.L * R.L / 12 + r * r); if (noseW) { al *= 0.45; R.om *= Math.exp(-1.5 * dt); } R.om += al * dt; R.th = Math.min(80 * D2R, R.th + R.om * dt); }
            const Ac = [c.xa - R.p, 0]; R.P = W(E0, Ac, R.th, R.xm, CY);
            const nz = W(E0, Ac, R.th, c.xa, 0); if (R.tw == null && nz[1] >= wy) { R.tw = t; R.wx = nz[0]; }
            if (R.p >= R.L) { R.mode = 3; R.v = R.Pp ? [(R.P[0] - R.Pp[0]) / dt, (R.P[1] - R.Pp[1]) / dt] : [f * R.u * s, 0]; }
          } else if (R.mode === 3) { // free: flies on, knifes in, the water brakes it, it turns to `settle` and sinks
            const nz = W(R.P, A, R.th, c.xa, 0); if (R.tw == null && nz[1] >= wy) { R.tw = t; R.wx = nz[0]; }
            const rz = W(R.P, A, R.th, c.xb, 0); if (R.tr == null && rz[1] >= wy) { R.tr = t; R.rx = rz[0]; }
            R.v[1] += gP * dt;
            if (R.tw != null) {
              const top = Math.min(...[[c.xa, -213], [c.xb, -213], [c.xa, 0], [c.xb, 0]].map((q) => W(R.P, A, R.th, q[0], q[1])[1]));
              const need = Math.max(0, wy + 10 - top) / Math.max(0.15, R.tw + sinkT - t), tv = Math.max(2.2 * um, need);
              R.v[0] *= Math.exp(-2.4 * dt); R.v[1] += (tv - R.v[1]) * (1 - Math.exp(-5 * dt));
              R.om += (7 * (thS - R.th) - 6 * R.om) * dt;
              if (top > wy + 8) R.mode = 4;
            }
            R.th += R.om * dt; R.P = [R.P[0] + R.v[0] * dt, R.P[1] + R.v[1] * dt];
          }
          if (R.mode === 2 || R.mode === 3) { const ct = cutOf(R.P, A, R.th, c); if (ct) R.cx = (ct[0] + ct[1]) / 2; else if (R.tw != null && R.cx == null) R.cx = R.wx; }
          R.Pp = R.P; R.rec.set(R.mode === 4 ? [4, 0, 0, 0, R.cx ?? 0] : [R.mode, R.P[0], R.P[1], R.th, R.cx ?? 0], i * 5);
        });
      }
      return hid(o, "_mtp16", { S, t0, dt, N, st, all, nV, s, f, E0, wy, W, cutOf });
    }
    // sample car k at t: { m (0 deck · 1 lifted · 2 corner · 3 free · 4 gone), P, th }
    function mtPitchAt(FP, k, t) {
      const R = FP.st[k], x = (t - FP.t0) / FP.dt, i = clamp(Math.floor(x), 0, FP.N - 1), j = Math.min(FP.N - 1, i + 1), u = clamp(x - i, 0, 1), a = R.rec, m = a[i * 5], I = i * 5, J = j * 5;
      const cx = a[I + 4] && a[J + 4] ? lerp(a[I + 4], a[J + 4], u) : a[I + 4];
      if (a[J] !== m || m === 0 || m === 4) return { m, P: [a[I + 1], a[I + 2]], th: a[I + 3], cx };
      return { m, P: [lerp(a[I + 1], a[J + 1], u), lerp(a[I + 2], a[J + 2], u)], th: lerp(a[I + 3], a[J + 3], u), cx };
    }
    // the sheet of spray a car's nose throws up: two curved white walls (forward + back), mist puffs; drawn in front
    function mtSprayMake(par) { const G = el("g", { opacity: 0 }, par); return { G, sh: [0, 1].map(() => Pth(G, "M0,0", "#f3fbff", 2.2, { stroke: "#9fbcc4" })), mist: Array.from({ length: 9 }, () => el("circle", { fill: "#eef7f8", opacity: 0 }, G)), foam: el("ellipse", { fill: "#e6f4f6", stroke: "#a9c4c9", "stroke-width": 1.4 }, G) }; }
    function mtSprayDraw(Sp, x, y, tau, k, dir) {
      if (!(tau >= 0 && tau < 2.2)) { Sp.G.setAttribute("opacity", 0); return; } Sp.G.setAttribute("opacity", 1);
      const up = Math.sin(Math.PI * clamp(tau / 1.1, 0, 1)), H = 190 * k * up, Wd = (50 + 120 * clamp(tau / 0.9, 0, 1)) * k;
      Sp.sh.forEach((p, i) => { const sd = i ? -dir : dir, w = Wd * (i ? 0.7 : 1), h = H * (i ? 0.75 : 1); if (tau > 1.15 || h < 2) { p.setAttribute("d", "M0,0"); return; }
        const b = [x + sd * 6 * k, y], tip = [x + sd * w, y - h], mid = [x + sd * w * 0.35, y - h * 0.95];
        p.setAttribute("d", `M${pp(b)} Q${pp(mid)} ${pp(tip)} L${n1(tip[0] + sd * 10 * k)},${n1(tip[1] + 14 * k)} Q${n1(x + sd * w * 0.55)},${n1(y - h * 0.45)} ${n1(x + sd * (w * 0.7 + 18 * k))},${n1(y)} Z`); });
      Sp.mist.forEach((e, i) => { const q = tau - 0.15 - i * 0.04; if (q < 0 || q > 1.6) { e.setAttribute("opacity", 0); return; } const u = q / 1.6, sd = i % 2 ? 1 : -1; e.setAttribute("cx", n1(x + sd * (10 + 18 * i) * k * (0.4 + u))); e.setAttribute("cy", n1(y - (40 + 9 * i) * k * Math.sin(Math.PI * Math.min(1, 0.3 + u * 0.8)))); e.setAttribute("r", n1((8 + 16 * u) * k)); e.setAttribute("opacity", n2(0.7 * (1 - u))); });
      const fu = clamp(tau / 0.8, 0, 1); Sp.foam.setAttribute("cx", n1(x)); Sp.foam.setAttribute("cy", n1(y + 3 * k)); Sp.foam.setAttribute("rx", n1((50 + 70 * fu) * k)); Sp.foam.setAttribute("ry", n1((7 + 7 * fu) * k)); Sp.foam.setAttribute("opacity", n2(0.9 * (1 - smooth(clamp((tau - 1.0) / 1.2, 0, 1)))));
    }
    OBJ.metro_fx = {
      make(g, o, id) {
        const S = o._stage, E = { G: el("g", {}, g), id: sid(id, "mt") };
        E.loc = el("g", {}, E.G); // in the train's own units (side view)
        E.in = el("g", {}, E.loc); E.runG = el("g", {}, E.in); E.inGlass = el("path", { fill: "#a9c3d0", opacity: 0.16 }, E.in);
        E.lad = el("g", {}, E.loc); E.chk = el("g", {}, E.G); E.fallG = el("g", {}, E.G); E.spl = [];
        const tob = mtTrain(S, o); E.ok = !!tob;
        if (!tob) return E;
        const cars = mtCars(tob);
        // the windows of every car + the door glass = where the runners can be seen
        let wd = ""; for (const c of cars) { for (const [a, b] of c.wins) wd += `M${n1(a)},${MT.wy[0]} L${n1(b)},${MT.wy[0]} L${n1(b)},${MT.wy[1]} L${n1(a)},${MT.wy[1]} Z `; for (const dc of c.doors) wd += `M${n1(dc - 31)},${MT.dwy[0]} L${n1(dc - 7)},${MT.dwy[0]} L${n1(dc - 7)},${MT.dwy[1]} L${n1(dc - 31)},${MT.dwy[1]} Z M${n1(dc + 7)},${MT.dwy[0]} L${n1(dc + 31)},${MT.dwy[0]} L${n1(dc + 31)},${MT.dwy[1]} L${n1(dc + 7)},${MT.dwy[1]} Z `; }
        if (o.runners && o.runners.length) { const cp = el("clipPath", { id: E.id + "w" }, el("defs", {}, E.G)); el("path", { d: wd || "M0,0" }, cp); E.in.setAttribute("clip-path", `url(#${E.id}w)`); E.inGlass.setAttribute("d", wd || "M0,0"); }
        else E.in.setAttribute("opacity", 0);
        E.R = []; (o.runners || []).forEach((R, ri) => { for (let k = 0; k < (R.n ?? 1); k++) { const zb = (R.kind || "zombie") === "zombie", fill = zb ? zHeads()[(ri + k) % zHeads().length] : "#ffffff"; E.R.push({ R, k, zb, fill, coat: el("path", { fill: R.color || (zb ? "#2b302c" : "#b9bdc3"), stroke: INK, "stroke-width": 2 }, E.runG), line: el("path", { fill: "none", stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round" }, E.runG), head: el("circle", { r: 10, fill, stroke: INK, "stroke-width": 2.4 }, E.runG), eyes: el("path", { fill: zb ? "#f4f6f2" : INK }, E.runG) }); } });
        // ladder
        if (o.ladder) { const Ld = mtLadder(cars, o.ladder.end), col = o.ladder.color || "#9aa3aa"; let rr = ""; for (let v = 0.08; v < 0.98; v += 0.105) { const p = [lerp(Ld.foot[0], Ld.top[0], v), lerp(Ld.foot[1], Ld.top[1], v)]; rr += `M${n1(p[0] - 9)},${n1(p[1])} L${n1(p[0] + 9)},${n1(p[1])} `; }
          const rail = (dx) => `M${n1(Ld.foot[0] + dx)},${n1(Ld.foot[1])} L${n1(Ld.top[0] + dx)},${n1(Ld.top[1])} L${n1(Ld.hook[0] + dx)},${n1(Ld.hook[1])} L${n1(Ld.hook[0] + dx)},${n1(Ld.hook[1] + 8)}`;
          Pth(E.lad, rail(-8), null, 0, { stroke: INK, "stroke-width": 5.4 }); Pth(E.lad, rail(-8), null, 0, { stroke: shadeHex(col, 0.75), "stroke-width": 3 }); Pth(E.lad, rr, null, 0, { stroke: INK, "stroke-width": 4 }); Pth(E.lad, rr, null, 0, { stroke: col, "stroke-width": 2 }); Pth(E.lad, rail(8), null, 0, { stroke: INK, "stroke-width": 5.4 }); Pth(E.lad, rail(8), null, 0, { stroke: col, "stroke-width": 3 }); }
        // chocks (stage px, placed at t 0 where the wheels stand)
        const W = mtWheels(cars), want = o.chocks === true ? W.map((_, i) => i) : Array.isArray(o.chocks) ? o.chocks : [];
        const q0 = mtAt(S, tob, 0), cs = o.chockSide ?? 1;
        E.C = want.filter((i) => W[i] != null).map((i) => { const lx = W[i] + cs * (MT.wr + 2), p = q0.P(lx, 0), out = (o.chock_out || []).find((c) => c.i === i); const G = el("g", {}, E.chk); Pth(G, "M0,0 L30,0 L0,-16 Z", "#f2c418", 2); Pth(G, "M2,-2 L22,-2", null, 0, { stroke: "#b8921a", "stroke-width": 2 }); const R0 = { i, G, p, s: q0.s, d: q0.f * cs, out, star: Pth(E.chk, "M0,0", null, 0, { stroke: "#fff6c8", "stroke-width": 2, opacity: 0 }) }; if (out && out.fly) R0.dust = Array.from({ length: 4 }, () => el("circle", { fill: "#cfc7b4", stroke: "#8f8775", "stroke-width": 1, opacity: 0 }, E.chk)); return R0; });
        // E016 pass B2: fall.style "pitch" (opt-in) — its own car drawings, couplers, spray (in front) + two plunges per car
        if (o.fall && o.fall.style === "pitch") {
          E.fallClip = sid(id, "mtfc"); const d0 = el("defs", {}, E.G), cp = el("clipPath", { id: E.fallClip }, d0); E.fallRect = el("rect", { x: -6000, y: -6000, width: 14000, height: 6000 + (o.fall.water ?? 1080) }, cp);
          E.fallG.setAttribute("clip-path", `url(#${E.fallClip})`);
          E.trClip = sid(id, "mttc"); const cp2 = el("clipPath", { id: E.trClip }, d0); E.trRect = el("rect", { x: -6000, y: -6000, width: 14000, height: 14000 }, cp2);
          const col = tob.o.color || TRAIN.metro.color, dcol = tob.o.doorColor || TRAIN.metro.door, dead = !!tob.o.dead, nV = Math.max(0, Math.round(o.fall.from ?? 0));
          const tpl = cars[0], gp = cars.length > 1 ? cars[0].xb - cars[1].xa : TR_GAP, Lt = tpl.xa - tpl.xb, all = [];
          for (let j = 0; j < nV; j++) { const sh = (nV - j) * (Lt + gp); all.push({ xa: tpl.xa + sh, xb: tpl.xb + sh, wins: tpl.wins.map(([a, b]) => [a + sh, b + sh]), doors: tpl.doors.map((x) => x + sh) }); }
          for (const c of cars) all.push(c);
          E.cpl = Pth(E.fallG, "M0,0", null, 0, { stroke: INK, "stroke-width": 5 });
          E.FP = all.map((c, k) => { const D = mtCarD(c), G = el("g", { opacity: 0 }, E.fallG); Pth(G, D.bog, "#2a2d30", 2); Pth(G, D.wh, "#1c1e20", 2); Pth(G, D.body, col, 3); Pth(G, D.roof, TRAIN.metro.roof, 2); Pth(G, D.door, dcol, 2); Pth(G, D.win, "#1a2530", 2); Pth(G, D.dwin, "#1a2530", 1.6);
            if (dead) { let hd = ""; for (const [a, b] of c.wins) for (let x = a + 10; x < b - 6; x += 21) hd += `M${n1(x - 9)},-128 a9,9 0 1,0 18,0 a9,9 0 1,0 -18,0 Z `; Pth(G, hd, zHeads()[k % 4], 1.6); }
            return { G, c }; });
          const fr = el("g", {}, g); toFront16(fr, o); E.frontG = fr;
          E.wake = all.map(() => el("path", { fill: "#e9f6f7", stroke: "#a9c4c9", "stroke-width": 1.4, opacity: 0 }, fr));
          E.pl = all.map((_, k) => [0, 1].map((h) => { const po = { at: [0], seed: k * 2 + h, _stage: S }, pg = el("g", {}, fr); return { o: po, E: OBJ.plunge.make(pg, po) }; }));
          E.spr = all.map(() => { const sg = el("g", {}, fr); toFront16(sg, o); return mtSprayMake(sg); }); // over the plunge crowns
        } else if (o.fall) {
          E.fallClip = sid(id, "mtfc"); const d0 = el("defs", {}, E.G), cp = el("clipPath", { id: E.fallClip }, d0); E.fallRect = el("rect", { x: -6000, y: -6000, width: 14000, height: 6000 + (o.fall.water ?? 1080) }, cp);
          E.fallG.setAttribute("clip-path", `url(#${E.fallClip})`);
          E.trClip = sid(id, "mttc"); const cp2 = el("clipPath", { id: E.trClip }, d0); E.trRect = el("rect", { x: -6000, y: -6000, width: 14000, height: 14000 }, cp2);
          const col = tob.o.color || TRAIN.metro.color, dcol = tob.o.doorColor || TRAIN.metro.door, dead = !!tob.o.dead;
          E.F = cars.map((c, k) => { const D = mtCarD(c), G = el("g", { opacity: 0 }, E.fallG); Pth(G, D.bog, "#2a2d30", 2); Pth(G, D.wh, "#1c1e20", 2); Pth(G, D.body, col, 3); Pth(G, D.roof, TRAIN.metro.roof, 2); Pth(G, D.door, dcol, 2); Pth(G, D.win, "#1a2530", 2); Pth(G, D.dwin, "#1a2530", 1.6);
            if (dead) { let hd = ""; for (const [a, b] of c.wins) for (let x = a + 10; x < b - 6; x += 21) hd += `M${n1(x - 9)},-128 a9,9 0 1,0 18,0 a9,9 0 1,0 -18,0 Z `; Pth(G, hd, zHeads()[k % 4], 1.6); }
            return { G, c }; });
          E.pl = cars.map((_, k) => { const po = { at: [0], _stage: S }, pg = el("g", {}, g); return { o: po, E: OBJ.plunge.make(pg, po) }; });
        }
        return E;
      },
      draw(E, o, t, on, S) {
        vis(E.G, on); const tob = E.ok ? mtTrain(S, o) : null; if (!on || !tob) return;
        const q = mtAt(S, tob, t), cars = mtCars(tob), f = q.f;
        o._z = (o.z ?? (tob.o.z ?? q.Y)) + 0.5; adopt16(E, o, S);
        E.loc.setAttribute("transform", `translate(${n1(q.X)},${n1(q.Y)}) scale(${n3(f * q.s)},${n3(q.s)})`);
        // runners inside
        for (const M of E.R) {
          const R = M.R, ca = cars[clamp((R.from ?? 1) - 1, 0, cars.length - 1)], cb = cars[clamp((R.to ?? cars.length) - 1, 0, cars.length - 1)], xs = (ca.xa + ca.xb) / 2, xt = (cb.xa + cb.xb) / 2, dir = Math.sign(xt - xs) || 1;
          const tau = t - (R.at ?? 0) - M.k * (R.gap ?? 0.45), v = (R.speed ?? 4) * UM16, x = tau < 0 ? xs : xs + dir * Math.min(Math.abs(xt - xs), v * tau), moving = tau >= 0 && Math.abs(x - xt) > 1;
          const show = tau >= -0.05; [M.coat, M.line, M.head, M.eyes].forEach((e) => e.setAttribute("opacity", show ? 1 : 0)); if (!show) continue;
          const ph = moving ? tau * 13 : 0, bob = moving ? -Math.abs(Math.sin(ph)) * 4 : 0, B = mtRunner(dir, M.zb ? "zombie" : "human", M.fill, bob, ph), X0 = x;
          M.coat.setAttribute("d", B.coat); M.line.setAttribute("d", B.body + " " + B.arms); M.head.setAttribute("cx", n1(B.hx)); M.head.setAttribute("cy", n1(B.hy));
          M.eyes.setAttribute("d", `M${n1(B.hx + dir * 3 - 5.6)},${n1(B.hy - 1.4)} a2,2 0 1,0 4,0 a2,2 0 1,0 -4,0 Z M${n1(B.hx + dir * 3 + 1.2)},${n1(B.hy - 1.4)} a2,2 0 1,0 4,0 a2,2 0 1,0 -4,0 Z`);
          for (const e of [M.coat, M.line, M.head, M.eyes]) e.setAttribute("transform", `translate(${n1(X0)},0)`);
        }
        // chocks: in place, or knocked out (a clank star, a skid, upside down)
        for (const C of E.C || []) {
          const out = C.out, tau = out ? t - out.at : -1, s = C.s, d = C.d, dd = (out && out.dir) || d;
          let x = C.p[0], y = C.p[1], rot = 0;
          if (out && out.fly && C.dust) { mtChockFly(C, out, tau, s, d, dd); continue; } // E016 pass B2: chock_out.fly (opt-in)
          if (tau >= 0) { x += dd * 70 * s * (1 - Math.exp(-4.5 * tau)); y -= 12 * s * Math.sin(Math.PI * clamp(tau / 0.4, 0, 1)); rot = dd * 180 * smooth(clamp(tau / 0.45, 0, 1)); }
          C.G.setAttribute("transform", `translate(${n1(x)},${n1(y)}) rotate(${n1(rot)}) scale(${n3(d * s)},${n3(rot && Math.abs(rot) > 90 ? -s : s)})`);
          if (tau >= 0 && tau < 0.16) { const R = (6 + tau * 120) * s; let sd = ""; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; sd += `M${n1(C.p[0] + Math.cos(a) * R * 0.35)},${n1(C.p[1] - 8 * s + Math.sin(a) * R * 0.35)} L${n1(C.p[0] + Math.cos(a) * R)},${n1(C.p[1] - 8 * s + Math.sin(a) * R)} `; } C.star.setAttribute("d", sd); C.star.setAttribute("opacity", n2(1 - tau / 0.16)); } else C.star.setAttribute("opacity", 0);
        }
        // E016 pass B2: fall.style "pitch"
        if (o.fall && E.FP) {
          const FP = mtPitch(S, o, tob, cars), wy = FP.wy, s = FP.s, F = o.fall, nV = FP.nV; let firstPlain = null, cpl = "";
          const Sm = FP.st.map((R, k) => mtPitchAt(FP, k, t));
          FP.st.forEach((R, k) => {
            const C = E.FP[k], sm = Sm[k], c = R.c, A = [R.xm, -100];
            let P = sm.P, th = sm.th, show = sm.m === 1 || sm.m === 2 || sm.m === 3;
            if (sm.m === 0 && k >= nV && firstPlain == null) firstPlain = k - nV;
            if (sm.m === 0 && k < nV) { P = [q.X + f * s * R.xm, q.Y - 100 * s]; th = 0; show = true; } // a virtual car not yet at the edge
            C.G.setAttribute("opacity", show ? 1 : 0);
            if (show) C.G.setAttribute("transform", `translate(${n1(P[0])},${n1(P[1])}) rotate(${n2(f * th / D2R)}) scale(${n3(f * s)},${n3(s)}) translate(${n1(-R.xm)},100)`);
            // the coupler between a pitching car's tail and the nose it lifts
            if (k > 0 && Sm[k - 1].m === 2 && (sm.m === 0 || sm.m === 1)) { const ah = FP.st[k - 1], a0 = FP.W(Sm[k - 1].P, [ah.xm, -100], Sm[k - 1].th, ah.c.xb, -60), b0 = sm.m === 1 ? FP.W(sm.P, A, sm.th, c.xa, -60) : [q.X + f * s * c.xa, q.Y - 60 * s]; cpl += `M${pp(a0)} L${pp(b0)} `; }
            // foam where the body cuts the water line
            let wk = null;
            if (sm.m === 2 || sm.m === 3) wk = FP.cutOf(sm.P, A, sm.th, c);
            const kk = 2.2 * s * (F.spray ?? 1);
            if (wk) { const x0 = wk[0] - 10 * kk, x1 = wk[1] + 10 * kk, h = 9 * kk; let d = `M${n1(x0)},${n1(wy + 2)}`; const nb = 6; for (let i = 0; i < nb; i++) { const xa = lerp(x0, x1, i / nb), xb = lerp(x0, x1, (i + 1) / nb), hh = h * (0.7 + 0.3 * Math.sin(t * 9 + i * 1.7 + k)); d += ` Q${n1((xa + xb) / 2)},${n1(wy - hh)} ${n1(xb)},${n1(wy + 2)}`; } d += ` Q${n1((x0 + x1) / 2)},${n1(wy + h * 1.2)} ${n1(x0)},${n1(wy + 2)} Z`; E.wake[k].setAttribute("d", d); E.wake[k].setAttribute("opacity", 0.95); } else E.wake[k].setAttribute("opacity", 0);
            const sx = sm.cx || R.wx; // the spray rides the place where the body cuts the water
            mtSprayDraw(E.spr[k], sx, wy, R.tw == null ? -1 : t - R.tw, kk, f);
            const sz = F.splash ?? 3, [P0, P1] = E.pl[k];
            if (R.tw != null) OBJ.plunge.draw(P0.E, { ...P0.o, x: sx, y: wy, at: [R.tw], size: sz, s: s * 1.8 }, t, true, S); else OBJ.plunge.draw(P0.E, { ...P0.o, x: 0, y: 0, at: [1e9] }, t, false, S);
            if (R.tr != null) OBJ.plunge.draw(P1.E, { ...P1.o, x: R.rx, y: wy, at: [R.tr], size: sz * 0.55, s: s * 1.8 }, t, true, S); else OBJ.plunge.draw(P1.E, { ...P1.o, x: 0, y: 0, at: [1e9] }, t, false, S);
          });
          E.cpl.setAttribute("d", cpl || "M0,0"); E.cpl.setAttribute("stroke-width", n1(Math.max(2, 14 * s)));
          const clipOn = firstPlain !== 0;
          if (clipOn !== !!E.trOn) { E.trOn = clipOn; if (clipOn) tob.g.setAttribute("clip-path", `url(#${E.trClip})`); else tob.g.removeAttribute("clip-path"); }
          if (firstPlain == null) E.trRect.setAttribute("width", 0);
          else if (clipOn) { const B = q.X + f * (cars[firstPlain].xa + 6) * q.s; if (f > 0) { E.trRect.setAttribute("x", -6000); E.trRect.setAttribute("width", n1(B + 6000)); } else { E.trRect.setAttribute("x", n1(B)); E.trRect.setAttribute("width", 14000); } }
          E.fallRect.setAttribute("height", n1(6000 + wy));
        }
        // the fall off the broken bridge
        if (o.fall && E.F) {
          const FL = mtFall(S, o, tob, cars), F = o.fall, g = 9.8 * UM16 * q.s, wy = F.water ?? 1080; let firstNotMine = null;
          E.F.forEach((C, k) => {
            const R = FL.out[k], c = C.c, d = FL.dOf(c, t);
            if (!(d > 0)) { C.G.setAttribute("opacity", 0); if (firstNotMine == null) firstNotMine = k; OBJ.plunge.draw(E.pl[k].E, { ...E.pl[k].o, x: 0, y: 0, at: [1e9] }, t, false, S); return; }
            const L = c.xa - c.xb, piv = [F.edge, q.Y];
            let tr, under = false, wx = 0, tw = null, gone = false;
            if (R.tip == null || t < R.tip) { const a = 10 * Math.pow(clamp(d / (L / 2), 0, 1), 2), lxp = (f * (F.edge - q.X)) / q.s; tr = `translate(${n1(piv[0])},${n1(piv[1])}) rotate(${n2(f * a)}) scale(${n3(f * q.s)},${n3(q.s)}) translate(${n1(-lxp)},0)`; }
            else {
              const q0 = mtAt(S, tob, R.tip), lxp = (f * (F.edge - q0.X)) / q0.s, cx = (c.xa + c.xb) / 2, off = rotV([f * q0.s * (cx - lxp), q0.s * -120], f * R.a0), C0 = [F.edge + off[0], q0.Y + off[1]], tau = t - R.tip;
              let yC = C0[1] + 0.5 * g * tau * tau; const xC = C0[0] + f * R.v * 0.8 * tau;
              const tEntry = Math.sqrt(Math.max(0, 2 * (wy - C0[1]) / g)); if (tau > tEntry) { under = true; tw = R.tip + tEntry; wx = C0[0] + f * R.v * 0.8 * tEntry; const ts = tau - tEntry; yC = wy + (ts < 1.2 ? 5 * ts - 1.2 * ts * ts : 4.27 + 2.2 * (ts - 1.2)) * UM16 * q.s; }
              const a = R.a0 + 78 * smooth(clamp(tau / 0.75, 0, 1)) + (under ? 14 * smooth(clamp((tau - tEntry) / 2, 0, 1)) : 0);
              tr = `translate(${n1(xC)},${n1(yC)}) rotate(${n2(f * a)}) scale(${n3(f * q.s)},${n3(q.s)}) translate(${n1(-cx)},120)`;
              if (under && tau - tEntry > 9) gone = true;
            }
            C.G.setAttribute("transform", tr); C.G.setAttribute("opacity", gone ? 0 : 1);
            const P = E.pl[k]; if (tw != null) OBJ.plunge.draw(P.E, { ...P.o, x: wx, y: wy, at: [tw], size: F.splash ?? 3, s: q.s * 1.8 }, t, true, S); else OBJ.plunge.draw(P.E, { ...P.o, x: 0, y: 0, at: [1e9] }, t, false, S);
          });
          // clip the train beyond the front of the first car still on the deck
          const clipOn = firstNotMine !== 0;
          if (clipOn !== !!E.trOn) { E.trOn = clipOn; if (clipOn) tob.g.setAttribute("clip-path", `url(#${E.trClip})`); else tob.g.removeAttribute("clip-path"); }
          if (firstNotMine == null) E.trRect.setAttribute("width", 0);
          else if (clipOn) { const B = q.X + f * (cars[firstNotMine].xa + 6) * q.s; if (f > 0) { E.trRect.setAttribute("x", -6000); E.trRect.setAttribute("width", n1(B + 6000)); } else { E.trRect.setAttribute("x", n1(B)); E.trRect.setAttribute("width", 14000); } }
          E.fallRect.setAttribute("height", n1(6000 + wy));
        }
      },
      seat(o, sk, t, S) {
        const tob = mtTrain(S, o); if (!tob) return { x: NaN, y: NaN, s: 1 };
        const q = mtAt(S, tob, t), cars = mtCars(tob), z = (o.z ?? (tob.o.z ?? q.Y));
        const m = /^(roof|ladder):([\d.]+)/.exec(sk || "roof:0.3") || ["", "roof", "0.3"], u = clamp(parseFloat(m[2]), 0, 1);
        if (m[1] === "ladder") { const Ld = mtLadder(cars, (o.ladder && o.ladder.end) || "front"), p = q.P(lerp(Ld.foot[0], Ld.top[0], u) + 14 * Ld.dir, lerp(Ld.foot[1], Ld.top[1], u)); return { x: p[0], y: p[1], s: q.s, face: -q.f * Ld.dir, z: z + 1, pose: "climb_hold" }; }
        const last = cars[cars.length - 1], p = q.P(lerp(-70, last.xb + 70, u), MT.roof - 3); return { x: p[0], y: p[1], s: q.s, face: q.f, z: z + 1, pose: "lie_front" };
      },
      point(E, o, name, t, S) {
        const tob = mtTrain(S, o); if (!tob) return null;
        const q = mtAt(S, tob, t), cars = mtCars(tob), Ld = mtLadder(cars, (o.ladder && o.ladder.end) || "front");
        if (name === "ladder_foot") return q.P(...Ld.foot); if (name === "ladder_top") return q.P(...Ld.top);
        const m = /^(roof|wheel|chock):([\d.]+)/.exec(name || ""); if (!m) return q.P(0, -100);
        if (m[1] === "roof") { const last = cars[cars.length - 1]; return q.P(lerp(-70, last.xb + 70, parseFloat(m[2])), MT.roof); }
        const W = mtWheels(cars), i = parseInt(m[2], 10); if (W[i] == null) return null;
        if (m[1] === "wheel") return q.P(W[i], -MT.wr);
        const C = (E.C || []).find((c) => c.i === i); return C ? C.p : q.P(W[i] + (o.chockSide ?? 1) * (MT.wr + 14), 0);
      },
    };
    function metroSlaps16(S) {
      for (const ob of S.objs.slice()) {
        const o = ob.o; if (o.type !== "metro_fx" || !o.slap || o._sl16) continue; hid(o, "_sl16", true);
        const tob = mtTrain(S, o); if (!tob) continue; const cars = mtCars(tob);
        o.slap.forEach((L, k) => {
          const c = cars[clamp((L.car ?? 1) - 1, 0, cars.length - 1)], ts = tl(L.at), t0 = ts.length ? Math.min(...ts) : 0, q = mtAt(S, tob, t0);
          let a, b, y0 = MT.wy[0], y1 = MT.wy[1];
          if (L.door != null && c.doors.length) { const dc = c.doors[clamp(L.door, 0, c.doors.length - 1)]; a = dc - 31; b = dc + 31; y0 = MT.dwy[0]; y1 = MT.dwy[1]; } else { const w = c.wins[clamp(L.win ?? 0, 0, Math.max(0, c.wins.length - 1))]; if (!w) return; [a, b] = w; }
          const p0 = q.P(a, y0), p1 = q.P(b, y1), area = [Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1])];
          const so = { type: "glass_slap", area, slaps: ts, size: L.size ?? Math.max(10, 24 * q.s), front: false, z: (tob.o.z ?? q.Y) + 0.6, _stage: S }, g = el("g", {}, null);
          S.objs.push({ o: so, g, E: OBJ.glass_slap.make(g, so, sid(S.shot.id, "mts" + k)), sortable: true });
        });
      }
    }

    // ================================================================ (13) horn_blast — Otis's three long blasts
    // { type: "horn_blast", x, y | train: "<train id>" + pt?: [lx, ly] (train units from the nose, side view; default [-150, -170] on a
    //   shunter's bonnet, [-40, -205] on others) | follow: "<actor>", blasts: [[t0, t1], …] (each blast's start / end), dir? (+1 = the
    //   sound fans forward / to the right; default the train's face; `obj: "<object id>"` + `pt` (a point name or [dx, dy] units — a bus,
    //   a van) also works), steam?: true (a white puff jets up at each blast), color? ("#ffffff"),
    //   size? (1) } — sound arcs fanning out from the horn while it blows + a jet of steam / vapour, lingering a moment after.
    OBJ.horn_blast = {
      make(g, o) { toFront16(g, o); const E = { G: el("g", {}, g) }; E.arcs = el("path", { fill: "none", stroke: o.color || "#ffffff", "stroke-linecap": "round" }, E.G); E.puff = Array.from({ length: 10 }, () => el("circle", { fill: "#f4f4f2", stroke: "#b9bcbe", "stroke-width": 1, opacity: 0 }, E.G)); return E; },
      draw(E, o, t, on, S) {
        vis(E.G, on); if (!on) return;
        let p = null, s = 1, dir = o.dir ?? 1;
        if (o.train) { const ob = S.objs.find((x) => x.o.type === "train" && x.o.id === o.train); if (ob) { const [X, Y, ss] = trainAt(ob.o, t, S), f = ob.o.face || 1, lp = o.pt || (ob.o.kind === "shunter" ? [-150, -170] : [-40, -205]); p = ob.o.track || ob.o.view === "front" ? (OBJ.__point && OBJ.__point(S, o.train, lp, t)) : [X + f * lp[0] * ss, Y + lp[1] * ss]; s = ss; if (o.dir == null) dir = f; } }
        else if (o.follow) { const a = actPt(S, o.follow, "head"); if (a) { p = a; s = a[2]; } } else if (o.obj && OBJ.__point) { p = OBJ.__point(S, o.obj, o.pt || [0, -100], t); } else p = [o.x, o.y];
        if (!p) { E.G.setAttribute("opacity", 0); return; }
        s *= o.size ?? 1;
        let ad = "", amax = 0;
        for (const [a, b] of o.blasts || []) {
          if (t < a || t > b + 0.5) continue; const fade = t > b ? 1 - (t - b) / 0.5 : 1; amax = Math.max(amax, fade);
          for (let k = 0; k < 3; k++) { const ph = ((t - a) * 2.2 + k / 3) % 1, R = (30 + 160 * ph) * s, half = 0.5; ad += `M${n1(p[0] + dir * R * Math.cos(half))},${n1(p[1] - R * Math.sin(half))} A${n1(R)},${n1(R)} 0 0,${dir > 0 ? 1 : 0} ${n1(p[0] + dir * R * Math.cos(half))},${n1(p[1] + R * Math.sin(half))} `; }
        }
        E.arcs.setAttribute("d", ad || "M0,0"); E.arcs.setAttribute("stroke-width", n2(Math.max(1.4, 5 * s))); E.arcs.setAttribute("opacity", n3(0.8 * amax));
        E.puff.forEach((c, i) => { let best = -1; for (const [a, b] of o.blasts || []) { const tt = t - a - i * 0.06; if (tt >= 0 && tt < (b - a) + 1.2) best = tt; } if (o.steam === false || best < 0) { c.setAttribute("opacity", 0); return; } const u = clamp(best / 1.6, 0, 1); c.setAttribute("cx", n1(p[0] + dir * (6 + 40 * u) * s + (i % 3 - 1) * 6 * s)); c.setAttribute("cy", n1(p[1] - (10 + 110 * u) * s)); c.setAttribute("r", n1((5 + 22 * u) * s)); c.setAttribute("opacity", n2(0.85 * (1 - u))); });
      },
    };

    // ================================================================ (14) chain_gate — the depot's chain-link gate pressed by the herd
    // { type: "chain_gate", from: [x, y], to: [x, y] (its foot line, left → right), h? (m, 2.1), posts? (3), cell? (units per mesh diamond,
    //   9), bend?: [[t, 0..1]] (the mesh bows toward the camera under the weight: 1 ≈ `m` at the top of the pressed stretch), u? (0.5: the
    //   middle of the press), w? (0.5 of the length), m? (m, 0.7), gap?: { u?, w? (m, 0.75), h? (m, 1.1), at?, dur? (0.6) } (the mesh tears
    //   open at the foot: a hole with curled-back wire — the dead squeeze through it: step `squeeze`), hands?: n (grey fingers hooked
    //   through the mesh in the pressed stretch, clutching), barbed?: true, color? ("#9aa3a8"), s?, z? } — posts, a top rail, the
    //   diamond mesh; sorted with the figures at its foot line.
    OBJ.chain_gate = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, col = o.color || "#9aa3a8";
        E.mesh = [Pth(E.G, "M0,0", null, 0, { stroke: INK, "stroke-width": 2.2, opacity: 0.55 }), Pth(E.G, "M0,0", null, 0, { stroke: col, "stroke-width": 1.2 })];
        E.post = [Pth(E.G, "M0,0", null, 0, { stroke: INK, "stroke-width": 8 }), Pth(E.G, "M0,0", null, 0, { stroke: shadeHex(col, 0.8), "stroke-width": 5 })];
        E.rail = [Pth(E.G, "M0,0", null, 0, { stroke: INK, "stroke-width": 6 }), Pth(E.G, "M0,0", null, 0, { stroke: col, "stroke-width": 3.4 })];
        E.barb = Pth(E.G, "M0,0", null, 0, { stroke: "#4a4f55", "stroke-width": 1.4 });
        E.curl = Pth(E.G, "M0,0", null, 0, { stroke: col, "stroke-width": 1.6 });
        const r = rng(hash("cg" + (id || "") + (o.seed ?? 0)));
        E.H = Array.from({ length: o.hands ?? 0 }, () => ({ u: (r() - 0.5), v: 0.35 + 0.45 * r(), ph: r() * 6, e: Pth(E.G, "M0,0", "#a7b09a", 1.4), f: Pth(E.G, "M0,0", null, 0, { stroke: INK, "stroke-width": 1.2 }) }));
        return E;
      },
      draw(E, o, t, on, S) {
        adopt16(E, o, S); vis(E.G, on); if (!on) return;
        const A = o.from || [600, 800], B = o.to || [1300, 800]; o._z = o.z ?? Math.max(A[1], B[1]);
        const sA = o.s || scaleAt(S.plate, A[1], A[0]), sB = o.s || scaleAt(S.plate, B[1], B[0]), Hm = (o.h ?? 2.1) * UM16, bend = clamp(kv(o.bend, t, 0), 0, 1.5), uc = o.u ?? 0.5, hw = (o.w ?? 0.5) / 2, mm = (o.m ?? 0.7) * UM16;
        const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
        const M = (u, v) => { const s = lerp(sA, sB, u), bx = lerp(A[0], B[0], u), by = lerp(A[1], B[1], u), dz = Math.abs(u - uc) < hw ? Math.pow(Math.cos((Math.PI / 2) * (u - uc) / hw), 2) : 0, disp = mm * s * bend * dz * Math.pow(clamp(v, 0, 1), 1.2);
          return [bx + (u - uc) * disp * 0.35, by - v * Hm * s + disp * 0.55]; };
        const gp = o.gap ? clamp((t - (o.gap.at ?? 0)) / (o.gap.dur ?? 0.6), 0, 1) * (t >= (o.gap.at ?? 0) ? 1 : 0) : 0, gu = o.gap ? o.gap.u ?? uc : 0, gwu = o.gap ? ((o.gap.w ?? 0.75) * UM16 * lerp(sA, sB, gu)) / Math.max(1, len) / 2 * gp : 0, ghv = o.gap ? (o.gap.h ?? 1.1) / (o.h ?? 2.1) * gp : 0;
        const inGap = (u, v) => gp > 0 && Math.pow((u - gu) / Math.max(1e-4, gwu), 2) + Math.pow(v / Math.max(1e-4, ghv), 2) < 1;
        const cellU = ((o.cell ?? 9) * lerp(sA, sB, 0.5)) / Math.max(1, len), cellV = (o.cell ?? 9) / Hm;
        let d = ""; const nU = Math.ceil(1 / cellU) + Math.ceil(1 / cellV) + 2;
        for (const sg of [1, -1]) for (let k = -Math.ceil(1 / cellV) - 1; k <= nU; k++) {
          let run = []; const flush = () => { if (run.length > 1) d += lineD(run) + " "; run = []; };
          for (let j = 0; j <= 14; j++) { const v = j / 14, u = sg > 0 ? (k * cellU + v / cellV * cellU) : (k * cellU - v / cellV * cellU + 1); if (u < 0 || u > 1) { flush(); continue; } if (inGap(u, v)) { flush(); continue; } run.push(M(u, v)); }
          flush();
        }
        E.mesh.forEach((p) => p.setAttribute("d", d || "M0,0"));
        let pd = ""; const np = Math.max(2, o.posts ?? 3); for (let i = 0; i < np; i++) { const u = i / (np - 1); pd += lineD([M(u, 0), M(u, 0.5), M(u, 1.04)]) + " "; } E.post.forEach((p) => p.setAttribute("d", pd));
        const top = []; for (let i = 0; i <= 16; i++) top.push(M(i / 16, 1)); E.rail.forEach((p) => p.setAttribute("d", lineD(top)));
        if (o.barbed !== false) { const bw = []; for (let i = 0; i <= 24; i++) { const q = M(i / 24, 1.08); bw.push([q[0], q[1] + Math.sin(i * 1.7) * 1.2]); } let bd = lineD(bw); for (let i = 1; i < 24; i += 2) { const q = M(i / 24, 1.08); bd += ` M${n1(q[0] - 3)},${n1(q[1] - 3)} L${n1(q[0] + 3)},${n1(q[1] + 3)} M${n1(q[0] + 3)},${n1(q[1] - 3)} L${n1(q[0] - 3)},${n1(q[1] + 3)}`; } E.barb.setAttribute("d", bd); } else E.barb.setAttribute("d", "M0,0");
        if (gp > 0) { let cd = ""; for (let i = 0; i < 9; i++) { const a = Math.PI * (i / 8), u = gu + Math.cos(a) * gwu, v = Math.sin(a) * ghv, q = M(u, v), r = 4 + 3 * (i % 3); cd += `M${pp(q)} q${n1(Math.cos(a) * r)},${n1(-r)} ${n1(Math.cos(a) * r * 1.6)},${n1(-r * 0.3)} `; } E.curl.setAttribute("d", cd); } else E.curl.setAttribute("d", "M0,0");
        E.H.forEach((Hh) => { const u = clamp(uc + Hh.u * hw * 1.6, 0.02, 0.98), q = M(u, Hh.v), s = lerp(sA, sB, u), c = 0.5 + 0.5 * Math.sin(t * 2.4 + Hh.ph), w = 3.2 * s;
          Hh.e.setAttribute("d", `M${n1(q[0] - w)},${n1(q[1])} a${n2(w)},${n2(w * 1.1)} 0 1,0 ${n2(2 * w)},0 a${n2(w)},${n2(w * 1.1)} 0 1,0 ${n2(-2 * w)},0 Z`);
          let fd = ""; for (let i = 0; i < 4; i++) { const x = q[0] - w * 0.75 + i * w * 0.5; fd += `M${n1(x)},${n1(q[1] - w * 0.6)} l${n1(c * 0.8)},${n1(-w * (0.9 + 0.3 * c))} `; } Hh.f.setAttribute("d", fd); });
      },
    };

    // ================================================================ (15) sash — a sash window slid up
    // { type: "sash", box: [x0, y0, x1, y1] (the window opening), up?: [[t, 0..1]] (the lower sash slides up in front of the upper one:
    //   1 = fully up, the bottom half open), color? ("#ece6d6" frames), glass? ("#93b3c6"), open? ("#14181d": what the open half shows —
    //   a dark room / night), bars? (1 glazing bar per sash), z? } — drawn over the painted window (measure its box).
    OBJ.sash = {
      make(g, o) { const E = { G: el("g", {}, g) }, fc = o.color || "#ece6d6", gc = o.glass || "#93b3c6"; E.open = Pth(E.G, "M0,0", o.open || "#14181d", 0); const sashEl = () => { const G = el("g", {}, E.G); return { G, fr: Pth(G, "M0,0", fc, 2, { "fill-rule": "evenodd" }), gl: Pth(G, "M0,0", gc, 0, { "fill-opacity": 0.55 }), bar: Pth(G, "M0,0", null, 0, { stroke: INK, "stroke-width": 1.6 }), hi: Pth(G, "M0,0", null, 0, { stroke: "#ffffff", "stroke-width": 1.4, opacity: 0.5 }) }; }; E.up = sashEl(); E.lo = sashEl(); return E; },
      draw(E, o, t, on, S) {
        adopt16(E, o, S); vis(E.G, on); if (!on) return;
        const [x0, y0, x1, y1] = o.box || [800, 300, 1000, 600], h2 = (y1 - y0) / 2, u = clamp(kv(o.up, t, 0), 0, 1), fw = Math.max(3, (x1 - x0) * 0.06); o._z = o.z ?? y1;
        const sashD = (Q, ya) => { const yb = ya + h2, outer = `M${n1(x0)},${n1(ya)} L${n1(x1)},${n1(ya)} L${n1(x1)},${n1(yb)} L${n1(x0)},${n1(yb)} Z`, inner = `M${n1(x0 + fw)},${n1(ya + fw)} L${n1(x0 + fw)},${n1(yb - fw)} L${n1(x1 - fw)},${n1(yb - fw)} L${n1(x1 - fw)},${n1(ya + fw)} Z`;
          Q.fr.setAttribute("d", outer + " " + inner); Q.gl.setAttribute("d", inner); const nb = o.bars ?? 1; let bd = ""; for (let i = 1; i <= nb; i++) { const x = lerp(x0, x1, i / (nb + 1)); bd += `M${n1(x)},${n1(ya + fw)} L${n1(x)},${n1(yb - fw)} `; } Q.bar.setAttribute("d", bd || "M0,0"); Q.hi.setAttribute("d", `M${n1(x0 + fw * 1.6)},${n1(yb - fw * 1.6)} L${n1(x0 + (x1 - x0) * 0.35)},${n1(ya + fw * 1.6)}`); };
        sashD(E.up, y0); sashD(E.lo, y1 - h2 - u * h2);
        E.open.setAttribute("d", u > 0.01 ? `M${n1(x0)},${n1(y1 - u * h2)} L${n1(x1)},${n1(y1 - u * h2)} L${n1(x1)},${n1(y1)} L${n1(x0)},${n1(y1)} Z` : "M0,0");
      },
    };

    // ================================================================ (16) blanket_pair — one fire blanket round two people
    // { type: "blanket_pair", actors: ["a", "b"] (side by side), color? ("#a94a3a"), stripe?: true (a darker band near the hem), drop?
    //   (units below the shoulders, 40), at?, until? } — one blanket over both backs and shoulders, hanging to the hips, the heads free.
    OBJ.blanket_pair = {
      make(g, o) { const E = { G: el("g", {}, g) }, c = o.color || "#a94a3a"; E.b = Pth(E.G, "M0,0", c, 2.4); E.st = Pth(E.G, "M0,0", null, 0, { stroke: shadeHex(c, 0.72), "stroke-width": 3 }); E.fold = Pth(E.G, "M0,0", null, 0, { stroke: shadeHex(c, 0.75), "stroke-width": 1.4 }); return E; },
      draw(E, o, t, on, S) {
        vis(E.G, on); if (!on) return;
        const [ka, kb] = o.actors || []; let a = actPt(S, ka, "shoulders"), b = actPt(S, kb, "shoulders");
        if (!a || !b) { E.G.setAttribute("opacity", 0); return; }
        if (a[0] > b[0]) [a, b] = [b, a];
        const s = (a[2] + b[2]) / 2, dr = (o.drop ?? 40) * s, ow = 9 * s, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 6 * s];
        o._z = Math.max(S.actors[ka] && S.actors[ka].cur ? S.actors[ka].cur.y : 0, S.actors[kb] && S.actors[kb].cur ? S.actors[kb].cur.y : 0) + 1; adopt16(E, o, S);
        const L0 = [a[0] - ow, a[1] + 4 * s], R0 = [b[0] + ow, b[1] + 4 * s], wob = Math.sin(t * 1.3) * 1.5 * s;
        let d = `M${pp(L0)} Q${n1(a[0] - ow * 0.4)},${n1(a[1] - 7 * s)} ${n1(a[0] + 2 * s)},${n1(a[1] - 4 * s)} Q${pp(mid)} ${n1(b[0] - 2 * s)},${n1(b[1] - 4 * s)} Q${n1(b[0] + ow * 0.4)},${n1(b[1] - 7 * s)} ${pp(R0)}`;
        d += ` Q${n1(R0[0] + 3 * s)},${n1(b[1] + dr * 0.5)} ${n1(R0[0] - 1 * s)},${n1(b[1] + dr)} L${n1(R0[0] - 7 * s)},${n1(b[1] + dr - 3 * s)} Q${n1((a[0] + b[0]) / 2)},${n1(Math.max(a[1], b[1]) + dr + 4 * s + wob)} ${n1(L0[0] + 7 * s)},${n1(a[1] + dr - 3 * s)} L${n1(L0[0] + 1 * s)},${n1(a[1] + dr)} Q${n1(L0[0] - 3 * s)},${n1(a[1] + dr * 0.5)} ${pp(L0)} Z`;
        E.b.setAttribute("d", d); E.b.setAttribute("stroke-width", n2(Math.max(1.2, 2.2 * s)));
        E.st.setAttribute("d", o.stripe === false ? "M0,0" : `M${n1(L0[0] - 2 * s)},${n1(a[1] + dr * 0.8)} Q${n1((a[0] + b[0]) / 2)},${n1(Math.max(a[1], b[1]) + dr * 0.84 + 5 * s)} ${n1(R0[0] + 2 * s)},${n1(b[1] + dr * 0.8)}`);
        E.fold.setAttribute("d", `M${n1(a[0])},${n1(a[1] + 8 * s)} L${n1(a[0] - 2 * s)},${n1(a[1] + dr * 0.7)} M${n1(b[0])},${n1(b[1] + 8 * s)} L${n1(b[0] + 2 * s)},${n1(b[1] + dr * 0.7)} M${pp(mid)} L${n1(mid[0])},${n1(mid[1] + dr * 0.75)}`);
      },
    };

    // ================================================================ (17) chalk_mark — a chalk cross on a door
    // { type: "chalk_mark", x, y (centre), size? (px, 60), kind? ("cross" | "x" | "tick" | "circle" | "line"), at? (0), dur? (0.5: drawn
    //   stroke by stroke; 0 = already there), color? ("#f4f1e8"), alpha? (0.9), rot? (deg) } — a grainy chalk stroke (broken edge, a
    //   faint second pass). Write the arcade's marked doors as several marks with `dur: 0`.
    OBJ.chalk_mark = {
      make(g, o) { const E = { G: el("g", {}, g), c: o.color || "#f4f1e8" }; E.a = Pth(E.G, "M0,0", null, 0, { stroke: E.c, "stroke-width": 4, "stroke-dasharray": "7 2 3 1.5", opacity: o.alpha ?? 0.9 }); E.b = Pth(E.G, "M0,0", null, 0, { stroke: E.c, "stroke-width": 2, opacity: (o.alpha ?? 0.9) * 0.45 }); return E; },
      draw(E, o, t, on) {
        vis(E.G, on); if (!on) return;
        const sz = o.size ?? 60, h = sz / 2, du = o.dur ?? 0.5, p = du <= 0 ? 1 : clamp((t - (o.at ?? 0)) / du, 0, 1), k = o.kind || "cross";
        const strokes = k === "x" ? [[[-h, -h], [h, h]], [[h, -h], [-h, h]]] : k === "tick" ? [[[-h, 0], [-h * 0.2, h * 0.7], [h, -h]]] : k === "line" ? [[[-h, 0], [h, 0]]] : k === "circle" ? [Array.from({ length: 17 }, (_, i) => [Math.cos(i / 16 * 6.283) * h, Math.sin(i / 16 * 6.283) * h])] : [[[0, -h], [0, h]], [[-h * 0.8, -h * 0.1], [h * 0.8, -h * 0.15]]];
        let d = "", d2 = ""; const n = strokes.length;
        strokes.forEach((sk, i) => { const q = clamp(p * n - i, 0, 1); if (q <= 0) return; const segs = sk.length - 1, upto = q * segs, pts = []; for (let j = 0; j <= Math.floor(upto); j++) pts.push(sk[j]); if (upto < segs) { const j = Math.floor(upto), f = upto - j; pts.push([lerp(sk[j][0], sk[j + 1][0], f), lerp(sk[j][1], sk[j + 1][1], f)]); }
          const T = pts.map((q2) => { const r = rotV(q2, o.rot ?? 0); return [o.x + r[0], o.y + r[1]]; }); d += lineD(T) + " "; d2 += lineD(T.map((q2, j) => [q2[0] + 1.5 + (j % 2), q2[1] - 1.2])) + " "; });
        E.a.setAttribute("d", d || "M0,0"); E.b.setAttribute("d", d2 || "M0,0"); E.a.setAttribute("stroke-width", n2(Math.max(1.6, sz * 0.07))); E.b.setAttribute("stroke-width", n2(Math.max(1, sz * 0.035)));
      },
    };

    // ================================================================ (18) bubbles — someone taken under the black water
    // { type: "bubbles", x, y (the water surface), at? (0), dur? (2.6), n? (16), w? (px, 40), size? (1), color? } — bubbles breaking the
    //   surface (small domes that pop into rings), fewer and fewer. Pair: the actor `sink { depth: 1.1, edge: "water", dur: 0.5 }` +
    //   a `plunge` at the same spot; nobody is seen after.
    OBJ.bubbles = {
      make(g, o) { toFront16(g, o); const E = { G: el("g", {}, g) }; E.d = el("path", { fill: "#dfeef2", stroke: "#8fb0b8", "stroke-width": 1.2, opacity: 0.9 }, E.G); E.r = el("path", { fill: "none", stroke: o.color || "#cfe3e8", "stroke-width": 1.4, opacity: 0.8 }, E.G); return E; },
      draw(E, o, t, on) {
        vis(E.G, on); if (!on) return;
        const du = o.dur ?? 2.6, n = o.n ?? 16, w = o.w ?? 40, sz = o.size ?? 1, t0 = o.at ?? 0; let dd = "", rd = "";
        for (let i = 0; i < n; i++) { const tb = t0 + du * Math.pow(i / n, 1.6), tau = t - tb; if (tau < 0 || tau > 0.6) continue; const x = o.x + (frac(Math.sin(i * 12.9898) * 43758.5) - 0.5) * w, r = (2 + 3 * frac(i * 0.618)) * sz;
          if (tau < 0.3) { const rr = r * (0.4 + tau / 0.3 * 0.6); dd += `M${n1(x - rr)},${n1(o.y)} A${n2(rr)},${n2(rr)} 0 0,1 ${n1(x + rr)},${n1(o.y)} Z `; } else { const u = (tau - 0.3) / 0.3, R = r * (1 + 2.5 * u); rd += `M${n1(x - R)},${n1(o.y)} a${n2(R)},${n2(R * 0.3)} 0 1,0 ${n2(2 * R)},0 a${n2(R)},${n2(R * 0.3)} 0 1,0 ${n2(-2 * R)},0 Z `; } }
        E.d.setAttribute("d", dd || "M0,0"); E.r.setAttribute("d", rd || "M0,0");
      },
    };

    // ================================================================ (19) bar_gate — the steel bar gate sliding open, the dead's arms through it
    // { type: "bar_gate", box: [x0, y0, x1, y1], bars? (12), rails? (2), open?: [[t, 0..1]] (it slides `dir`ward into the wall: 1 = gone),
    //   dir? (1 = to the right), arms?: n (grey arms reaching through between the bars toward the camera, clutching; they are pulled
    //   back as it opens), rattle?: [[t0, t1]] (it shakes in its track), color? ("#4f565c"), z? } — round bars with a highlight, rails,
    //   a dark track at the foot. Sorted at y1.
    OBJ.bar_gate = {
      make(g, o, id) { const E = { G: el("g", {}, g) }, col = o.color || "#4f565c"; E.trk = Pth(E.G, "M0,0", "#1d2023", 0); E.inner = el("g", {}, E.G); E.bars = [Pth(E.inner, "M0,0", null, 0, { stroke: INK, "stroke-width": 7 }), Pth(E.inner, "M0,0", null, 0, { stroke: col, "stroke-width": 4.4 }), Pth(E.inner, "M0,0", null, 0, { stroke: shadeHex(col, 1.6), "stroke-width": 1.2 })]; E.rails = [Pth(E.inner, "M0,0", null, 0, { stroke: INK, "stroke-width": 8 }), Pth(E.inner, "M0,0", null, 0, { stroke: shadeHex(col, 0.85), "stroke-width": 5 })];
        const r = rng(hash("bg" + (id || "") + (o.seed ?? 0))); E.A = Array.from({ length: o.arms ?? 0 }, (_, i) => ({ k: i, fx: (i + 0.5 + (r() - 0.5) * 0.6) / Math.max(1, o.arms ?? 1), fy: 0.3 + 0.3 * r(), ph: r() * 6, arm: [Pth(E.G, "M0,0", null, 0, { stroke: INK, "stroke-width": 7 }), Pth(E.G, "M0,0", null, 0, { stroke: "#9aa58f", "stroke-width": 4 })], hand: Pth(E.G, "M0,0", "#a7b09a", 1.4) })); return E; },
      draw(E, o, t, on, S) {
        adopt16(E, o, S); vis(E.G, on); if (!on) return;
        const [x0, y0, x1, y1] = o.box || [700, 400, 1200, 900], W = x1 - x0, H = y1 - y0, u = clamp(kv(o.open, t, 0), 0, 1), dir = o.dir ?? 1, rat = inRanges(o.rattle, t) ? Math.sin(t * 47) * 2 + Math.sin(t * 29) : 0; o._z = o.z ?? y1;
        const off = dir * u * W + rat, nb = o.bars ?? 12, bw = W / nb; let bd = "", rd = "";
        for (let i = 0; i <= nb; i++) { const x = x0 + i * bw + off; if ((dir > 0 && x > x1 + 2) || (dir < 0 && x < x0 - 2)) continue; bd += `M${n1(x)},${n1(y0)} L${n1(x)},${n1(y1)} `; }
        const xa = clamp(x0 + off, x0, x1), xb = clamp(x1 + off, x0, x1); for (let k = 0; k < (o.rails ?? 2); k++) { const y = lerp(y0 + H * 0.06, y1 - H * 0.08, k / Math.max(1, (o.rails ?? 2) - 1)); if (xb - xa > 1) rd += `M${n1(xa)},${n1(y)} L${n1(xb)},${n1(y)} `; }
        E.bars.forEach((p) => p.setAttribute("d", bd || "M0,0")); E.rails.forEach((p) => p.setAttribute("d", rd || "M0,0")); E.trk.setAttribute("d", `M${n1(x0 - 6)},${n1(y1)} L${n1(x1 + 6)},${n1(y1)} L${n1(x1 + 6)},${n1(y1 + 6)} L${n1(x0 - 6)},${n1(y1 + 6)} Z`);
        const back = clamp((u - 0.1) / 0.2, 0, 1), sc = H / 300;
        E.A.forEach((A) => { const x = x0 + (Math.floor(A.fx * nb) + 0.5) * bw, y = y0 + A.fy * H, c = 0.5 + 0.5 * Math.sin(t * 2.2 + A.ph), L = (40 + 12 * c) * sc * (1 - back), sd = A.k % 2 ? 1 : -1, el2 = [x + sd * L * 0.45, y + L * 0.32], tip = [x + sd * L * 0.8 + Math.sin(t * 1.3 + A.ph) * 4 * sc, y + L * 0.62 + Math.cos(t * 1.7 + A.ph) * 3 * sc];
          if (L < 2) { A.arm.forEach((p) => p.setAttribute("d", "M0,0")); A.hand.setAttribute("d", "M0,0"); return; } const d = `M${n1(x)},${n1(y)} L${pp(el2)} L${pp(tip)}`; A.arm.forEach((p) => p.setAttribute("d", d)); A.arm[0].setAttribute("stroke-width", n2(Math.max(3, 8 * sc))); A.arm[1].setAttribute("stroke-width", n2(Math.max(1.8, 5 * sc))); const hr = 8 * sc; A.hand.setAttribute("d", `M${n1(tip[0] - hr)},${n1(tip[1])} q${n1(hr)},${n1(hr * (1.6 - c))} ${n1(2 * hr)},0 q${n1(-hr)},${n1(-hr * 0.8)} ${n1(-2 * hr)},0 Z`); });
      },
    };

    // ================================================================ mount: chained on H2_E025.mount (pre: before every other kit's mount)
    HOOKS.onMount("e016_b", { pre: (S) => { try { fill16(S); fireChain16(S); metroSlaps16(S); steps16(S); } catch (e) { /* a broken opt-in field must not stop the shot */ } } });
  }
  // ---- H2-E016 engine pass B END (stage)