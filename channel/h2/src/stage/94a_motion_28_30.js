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
        if (OBJ[o.type] && OBJ[o.type].light29) { try { const L = OBJ[o.type].light29(o, t, S); if (L) out.push(...L); } catch (e) { /* an opt-in object's light */ } continue; } // H2-E039 pass A: an object that lights the figures itself (fence_wire, generator, bin_fire, torch_flash)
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
    const ours29 = (g) => { const f = g.getAttribute("filter"); return !f || /^url\(#rf29_/.test(f); };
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
        // H2-E045 pass E (motion ≥ 55): a thin lit edge only on the light's side (line + 1.2, shifted 0.9) — the old fat copy (line + 3.4,
        // shifted 1.6) read as pale see-through second legs behind every figure of a packed seated crowd (look2 S4 25:44)
        const m55r = !!S.m55, rw = m55r ? 1.2 : 3.4, rs = m55r ? 0.9 : 1.6;
        F._r29.setAttribute("d", F.body.getAttribute("d") || ""); F._r29.setAttribute("stroke", c); F._r29.setAttribute("stroke-width", ((F.spec.line || 2.6) + rw).toFixed(2));
        F._r29.setAttribute("transform", `translate(${(rs * lx).toFixed(2)},${(rs * ly).toFixed(2)})`); F._r29.setAttribute("opacity", (m55r ? op * 0.8 : op).toFixed(3));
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
    H2_M29 = { frame(S, t) { if (!S.m29) return; try { light29(S, t); } catch (e) { /* validator DOM */ } }, lights: (S, t) => lights29(S, t) }; // lights: the darkness pass (99zd_dark.js) opens a pool at every light this pass knows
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