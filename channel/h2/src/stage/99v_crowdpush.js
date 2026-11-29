  // ================================================================ CROWD-PUSH PASS 2026-11-24 (motion 48) — stage side (rig: src/rig/99v_crowdpush.js)
  // Guide: pipeline/h2/guide/crowd-push.md. Hordes and panicking crowds walked THROUGH painted objects and painted objects never moved; only
  // one-offs existed (crush_rail buckle E027, crowd phase heave E038, furniture topple / assault motion 46). This pass adds ONE model:
  //  1. a PUSHABLE = any painted object measured into plates_meta[plate].pushables[name] (cut out of the plate like a door and redrawn moving
  //     in perspective — OBJ `pushable { name }`), the code kit OBJs crowd_barrier / barrier / cone / bin / cart / sign / stall / shelf /
  //     scaffold / glass_pane / tent (3-D parts, pushable by default), and `pushable: true | {…}` on furniture / crush_rail (their own drawing,
  //     driven through their keys);
  //  2. PRESSURE: crowd members (their unblocked paths), dead / living actors, `press` keys + steps, vehicles (tractorAt), shoves / kicks
  //     → wobble → skid → tip → fall → bounce → rest (light things kicked aside by one walker, heavy ones only rock unless the press is big;
  //     carts roll, glass cracks then bursts, signs swing, tents fold, contents spill);
  //  3. CROWDS HELD: a member reaching a standing pushable stops at its face and presses (lean, hands on it) until it gives, then floods on
  //     (its clock shifted by the time it was held), steps over the fallen object, some stumble / fall and get up (chained C._e25 hook);
  //  4. actor steps `press { obj }`, `shove_obj { obj, kick? }` (knocks the near dead down), `topple { obj, dir }`;
  //  5. events for foley.mjs (H2Stage.PUSH.events) and a report for pipeline/h2/push-check.mjs (H2Stage.PUSH.report).
  // Gate S.m48 (cast.json motion 48 / stage.motion 48) only for the automatic parts: every plates_meta pushable of the plate is live without
  // being named in the shot. Everything named (new types / keys / steps) works at any level. Cartoon, never gory: dust puffs, no blood.
  {
    const q1 = (v) => (Math.round(v * 10) / 10).toString(), q2 = (v) => (Math.round(v * 100) / 100).toString(), q3 = (v) => (Math.round(v * 1000) / 1000).toString();
    const P48 = (p) => `${q1(p[0])},${q1(p[1])}`;
    const polyD = (pts) => (pts && pts.length ? pts.map((p, i) => (i ? "L" : "M") + P48(p)).join("") + "Z" : "M0,0");
    const hid = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const sid = (s) => String(s).replace(/[^a-zA-Z0-9_-]/g, "");
    const list = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);
    const rnd = (k, salt) => { const r = rng(hash(`cp48:${salt}:${k}`)); return r(); };
    const DT = 1 / 30;
    const warn = (S, m) => { (S._cp48warn ||= []).push(m); };
    const evAdd = (S, e) => { (S._cp48ev ||= []).push(e); };
    const shade = (hex, k) => { const c = parseInt(String(hex).slice(1), 16), r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, f = (v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)); return "#" + [f(r), f(g), f(b)].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join(""); };

    // ---------------------------------------------------------------- 0. the 3-D frame (the pair_carry / furniture projection of 99r: one figure unit
    // at a floor point = the plate scale there; x right, y DOWN from the horizon, z away)
    const F3 = 1700, CX3 = 960;
    function hz(S) {
      if (S._hz48 != null) return S._hz48;
      const m = plateMeta(S.plate) || {}; let h = -2500;
      if (m.horizon != null) h = m.horizon;
      else { const g = m.ground; if (Array.isArray(g) && g.length >= 2 && Array.isArray(g[0])) { const [[y1, p1], [y2, p2]] = g; if (Math.abs(p2 - p1) > 0.5) h = y1 - (p1 * (y2 - y1)) / (p2 - p1); } }
      return hid(S, "_hz48", h);
    }
    const g3 = (S, x, y) => { const k = scaleAt(S.plate, y, x); return [(x - CX3) / k, (y - hz(S)) / k, F3 / k]; };
    const pj = (S, p) => { const k = F3 / Math.max(1, p[2]); return [CX3 + p[0] * k, hz(S) + p[1] * k]; };
    const kAt = (p) => F3 / Math.max(1, p[2]); // screen px per unit at that depth
    const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
    const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const vnorm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
    // a floor point (screen) ↔ the floor plane (x, z units): the floor's y (units) is near constant; use the object's own
    const toFloor = (S, x, y) => { const p = g3(S, x, y); return [p[0], p[2], p[1]]; }; // [x, z, yFloor]
    const fromFloor = (S, X, Z, Y) => pj(S, [X, Y, Z]);

    // ---------------------------------------------------------------- 1. kinds: size (units, 100 = a figure ≈ 1.8 m), mass, material, mode, contents
    // mode: tip (rigid, falls over an edge) | slide (creeps, never tips) | roll (a cart) | kick (tumbles away) | glass (cracks, bursts) |
    // tent (folds) | swing (a hanging sign: swings, its post tips under a big press)
    const KIND = {
      crowd_barrier: { W: 128, D: 40, H: 61, mass: "medium", mat: "metal", mode: "tip", col: "#b8bfc3", thin: true },
      road_barrier: { W: 111, D: 33, H: 45, mass: "heavy", mat: "concrete", mode: "slide", col: "#b9b4a9" },
      cone: { W: 22, D: 22, H: 39, mass: "light", mat: "plastic", mode: "kick", col: "#e8662a" },
      bin: { W: 32, D: 40, H: 56, mass: "medium", mat: "plastic", mode: "tip", col: "#3d6b45", spill: "rubbish" },
      cart: { W: 60, D: 32, H: 62, mass: "light", mat: "metal", mode: "roll", col: "#c9ced1" },
      street_sign: { W: 34, D: 30, H: 56, mass: "light", mat: "wood", mode: "tip", col: "#e9e4d8" },
      stall: { W: 100, D: 45, H: 122, mass: "medium", mat: "wood", mode: "tip", col: "#b48a5e", spill: "fruit" },
      shop_shelf: { W: 67, D: 28, H: 100, mass: "medium", mat: "metal", mode: "tip", col: "#d4d6d2", spill: "cans" },
      scaffold_tower: { W: 139, D: 67, H: 222, mass: "heavy", mat: "metal", mode: "tip", col: "#9aa3a8", spill: "tubes" },
      glass_pane: { W: 60, D: 4, H: 110, mass: "medium", mat: "glass", mode: "glass", col: "#cfe3ea" },
      camp_tent: { W: 100, D: 76, H: 62, mass: "light", mat: "cloth", mode: "tent", col: "#d58a2f" },
      painted: { W: 60, D: 20, H: 80, mass: "medium", mat: "wood", mode: "tip", col: "#6b5a48" },
      furniture: { mass: "medium", mat: "wood", mode: "tip" },
      crush_rail: { mass: "heavy", mat: "metal", mode: "buckle" },
      // the older code objects that take `pushable` (driven through their own keys): E020 barrier (lean / push) + shelf (tilt), E019 tent (sag /
      // shake), E030 scaffold (and any other type: tipped as a flat card about its foot)
      barrier: { mass: "medium", mat: "metal", mode: "tip", W: 128, D: 40, H: 61 }, shelf: { mass: "medium", mat: "metal", mode: "tip", W: 69, D: 28, H: 100, spill: "cans" },
      tent: { mass: "light", mat: "cloth", mode: "tent", W: 122, D: 100, H: 70 }, fence: { mass: "heavy", mat: "metal", mode: "tip", W: 140, D: 10, H: 115 }, scaffold: { mass: "heavy", mat: "metal", mode: "tip", W: 411, D: 70, H: 342 }, generic: { mass: "medium", mat: "wood", mode: "tip", W: 60, D: 30, H: 80 },
    };
    const KIT = new Set(["crowd_barrier", "road_barrier", "cone", "bin", "cart", "street_sign", "stall", "shop_shelf", "scaffold_tower", "glass_pane", "camp_tent"]);
    const ADAPT = new Set(["furniture", "crush_rail", "barrier", "fence", "shelf", "tent", "scaffold"]); // + any other type with `pushable` (flat card)
    // pressers it takes: base = what it holds without moving at all, need = the impulse past `base` (pressers × s) that makes it give
    const MASS = { light: { base: 0, need: 0.01, wob: 5, dur: 0.45 }, medium: { base: 1, need: 2.0, wob: 3.5, dur: 0.65 }, heavy: { base: 4, need: 7.5, wob: 1.8, dur: 1.05 } };
    const FURM = { wardrobe: "heavy", fridge: "heavy", bookshelf: "medium", sofa: "heavy", desk: "medium", table: "medium", cabinet: "medium", chair: "light", mattress: "light" };

    // ---------------------------------------------------------------- 2. the item model (one per pushable in the shot): geometry in the floor plane
    // it = { ob, o, type, kind, K (kind row), mass, M, mode, mat, W, D, H, yaw (deg), x, y (screen floor point = its middle), C3 (floor x, z), Y (floor
    // y units), u3 / n3 (unit along its length / across, xz), hl / hd (half length / depth), s (px per unit there) }
    function itemOf(S, ob) {
      const o = ob.o, ty = o.type;
      let K, kind, P = null;
      if (ty === "pushable") {
        P = paintedMeta(S, o);
        if (!P) { warn(S, `pushable "${o.name}" is not measured on plate ${S.plate} (plates_meta.pushables) and has no quad / poly of its own`); return null; }
        kind = P.kind || o.kind || "painted"; K = { ...KIND.painted, ...(KIND[kind] && KIND[kind].W ? KIND[kind] : {}), mode: (P.glass || o.glass) ? "glass" : (KIND[kind] || KIND.painted).mode || "tip" };
        if (K.mode === "kick" || K.mode === "roll" || K.mode === "tent" || K.mode === "slide") K.mode = P.mode || "tip";
      } else if (KIT.has(ty)) { kind = ty; K = { ...KIND[ty] }; if (ty === "street_sign" && o.style === "post") Object.assign(K, { W: 40, D: 8, H: 124, mass: "heavy", mode: "swing" }); if (ty === "road_barrier" && o.material === "plastic") Object.assign(K, { mass: "medium", mat: "plastic", col: "#d8452f" }); if (ty === "bin" && !o.full && o.mass == null) K.mass = "light"; }
      else if (ty === "furniture" && o.pushable) { kind = "furniture"; K = { ...KIND.furniture, mass: FURM[o.kind] || "medium" }; }
      else if (o.pushable && KIND[ty] && ADAPT.has(ty)) { kind = ty; K = { ...KIND[ty] }; }
      else if (o.pushable && Number.isFinite(o.x) && Number.isFinite(o.y)) { kind = "generic"; K = { ...KIND.generic }; }
      else return null;
      const PO = typeof o.pushable === "object" ? o.pushable : {}, val = (k, d) => (PO[k] ?? o[k] ?? (P ? P[k] : undefined) ?? d);
      if (o.pushable === false) return null;
      const it = { ob, o, P, type: ty, kind, K, mass: val("mass", K.mass), mat: val("mat", K.mat), mode: val("mode", K.mode), spill: val("spill", K.spill), stumble: val("stumble", null), pin: !!val("pin", false), down0: !!val("down", false), fall: val("fall", null) };
      it.M = { ...(MASS[it.mass] || MASS.medium) }; if (PO.need ?? o.need) it.M.need = +(PO.need ?? o.need); if ((PO.hold ?? o.hold) != null) it.M.base = +(PO.hold ?? o.hold);
      // geometry
      if (ty === "pushable") {
        const Q = P.quad || boxOfPoly(P.poly), BL = Q[3], BR = Q[2];
        const a = toFloor(S, BL[0], BL[1]), b = toFloor(S, BR[0], BR[1]);
        const W = Math.hypot(b[0] - a[0], b[1] - a[1]), u3 = [(b[0] - a[0]) / (W || 1), (b[1] - a[1]) / (W || 1)];
        let n3 = [-u3[1], u3[0]]; if (n3[1] < 0) n3 = [-n3[0], -n3[1]]; // across: away from the camera (+z)
        const u3b = [n3[1], -n3[0]], flipX = u3b[0] * u3[0] + u3b[1] * u3[1] < 0; // the frame the yaw implies (x = n3 turned back by 90°)
        const D = val("depth", K.D), kL = scaleAt(S.plate, BL[1], BL[0]), kR = scaleAt(S.plate, BR[1], BR[0]);
        const H = Math.max((BL[1] - Q[0][1]) / kL, (BR[1] - Q[1][1]) / kR);
        Object.assign(it, { W, D, H, Y: (a[2] + b[2]) / 2, u3: u3b, n3, flipX, C3: [(a[0] + b[0]) / 2 + n3[0] * D / 2, (a[1] + b[1]) / 2 + n3[1] * D / 2], yaw: Math.atan2(n3[0], n3[1]) / D2R, hL: (BL[1] - Q[0][1]) / kL, hR: (BR[1] - Q[1][1]) / kR, Q });
        it.x = (BL[0] + BR[0]) / 2; it.y = (BL[1] + BR[1]) / 2;
      } else if (ty === "crush_rail" || ((ty === "barrier" || ty === "fence") && o.from && o.to)) {
        const a = toFloor(S, o.from[0], o.from[1]), b = toFloor(S, o.to[0], o.to[1]), W = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const u3 = [(b[0] - a[0]) / W, (b[1] - a[1]) / W]; let n3 = [-u3[1], u3[0]]; if (n3[1] < 0) n3 = [-n3[0], -n3[1]];
        Object.assign(it, { W, D: ty === "fence" ? 10 : 30, H: ty === "fence" ? (o.h || 115) : 64, Y: (a[2] + b[2]) / 2, u3, n3, C3: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], yaw: Math.atan2(n3[0], n3[1]) / D2R, x: (o.from[0] + o.to[0]) / 2, y: (o.from[1] + o.to[1]) / 2 });
      } else {
        let W = K.W, D = K.D, H = K.H;
        if (ty === "furniture") { const FUR = (window.H2Stage && H2Stage.B46 && H2Stage.B46.FUR) || {}, F = FUR[o.kind] || FUR.table || { W: 80, D: 40, H: 42 }; W = F.W; D = F.D; H = F.H; }
        let px = o.x, sc = val("size", 1);
        if (ty === "tent") { W = (o.w ?? 2.2) * 55.6; D = W * 0.8; H = (o.h ?? 1.25) * 55.6; }
        else if (ty === "scaffold") { W = (o.bays ?? 3) * (o.bay ?? 137); H = (o.lifts ?? 3) * (o.lift ?? 114); px = o.x + (W / 2) * (o.s || scaleAt(S.plate, o.y, o.x)); }
        else if (kind === "generic") { W = PO.w ?? 60; D = PO.d ?? 30; H = PO.h ?? 80; }
        else if (KIT.has(ty)) { W *= o.w ? o.w / K.W : sc; D *= sc; H *= o.h ? o.h / K.H : sc; }
        const yaw = o.yaw ?? 0, c = Math.cos(yaw * D2R), sn = Math.sin(yaw * D2R), f = toFloor(S, px, o.y);
        Object.assign(it, { W, D, H, Y: f[2], yaw, u3: [c, -sn], n3: [sn, c], C3: [f[0], f[1]], x: px, y: o.y });
      }
      it.hl = it.W / 2; it.hd = Math.max(4, it.D / 2); it.s = scaleAt(S.plate, it.y, it.x);
      // the state an earlier shot of the scene left it in (carry.mjs writes stage.pushDown: [{ key, ang, d: [x, z], off: [x, z], spin }] | ["<key>"])
      const PD = list((S.shot.stage || {}).pushDown).find((q) => { const k = typeof q === "string" ? q : q && q.key; return k != null && (k === o.id || k === o.name); });
      if (PD) { it.carry0 = typeof PD === "object" ? PD : { ang: 90 }; if ((it.carry0.ang ?? 90) > 45) it.down0 = true; }
      it.thin = it.W > 1.8 * it.D; // falls about its long edges only
      return it;
    }
    // plates_meta[plate].pushables[name] (measured once per plate, every light variant) — or the geometry written on the object itself (a one-off)
    const PM_KEYS = ["quad", "poly", "depth", "kind", "mass", "fall", "spill", "glass", "twin", "patch", "side", "fg", "mode", "stumble", "see", "color", "cell"];
    function paintedMeta(S, o) {
      const M = o.name ? ((plateMeta(S.plate) || {}).pushables || {})[o.name] : null;
      if (!M && !o.quad && !o.poly) return null;
      const P = { ...(M || {}) }; for (const k of PM_KEYS) if (o[k] !== undefined && (k === "quad" || k === "poly" || P[k] === undefined)) P[k] = o[k];
      return P.quad || P.poly ? P : null;
    }
    function boxOfPoly(pl) { const xs = pl.map((p) => p[0]), ys = pl.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
    // a floor point (screen) in the item's frame: a = along its length, b = across (+ = away from the camera side n3 points to)
    const ab = (it, F) => { const dx = F[0] - it.C3[0], dz = F[1] - it.C3[1]; return [dx * it.u3[0] + dz * it.u3[1], dx * it.n3[0] + dz * it.n3[1]]; };
    const fromAB = (S, it, a, b) => { const X = it.C3[0] + it.u3[0] * a + it.n3[0] * b, Z = it.C3[1] + it.u3[1] * a + it.n3[1] * b; return fromFloor(S, X, Z, it.Y); };

    // ---------------------------------------------------------------- 3. pressers: per shot, sampled at DT (pure functions of t)
    const T1 = (S) => (S.shotDur || 6) + 0.6;
    function crowdTracks(S) { // per crowd member: floor points over time (the UNBLOCKED path)
      if (S._cp48tr) return S._cp48tr;
      const out = [], N = Math.ceil(T1(S) / DT) + 1;
      S.crowds.forEach((cw, ci) => {
        const C = cw.C; if (!C || !cw.m) return;
        const animal = C.kind === "animal";
        const M = cw.m.map((m, mi) => { const F = new Array(N); for (let i = 0; i < N; i++) { const tz = crowdClock(C, i * DT), st = crowdState(C, m, tz); F[i] = { x: st.x, y: st.y, f: toFloor(S, st.x, st.y) }; } return { m, mi, F }; });
        out.push({ cw, ci, C, M, animal, w: animal ? 2 : 1 });
      });
      return hid(S, "_cp48tr", out);
    }
    function actorTracks(S) {
      if (S._cp48at) return S._cp48at;
      const out = [], N = Math.ceil(T1(S) / DT) + 1;
      for (const A of S.list || []) {
        if (A.ride || A.hidden) continue;
        const F = new Array(N); let ok = true;
        for (let i = 0; i < N; i++) { let p = null; try { p = posBefore(A, i * DT); } catch (e) { p = null; } if (!p || !Number.isFinite(p[0])) { ok = false; break; } F[i] = { x: p[0], y: p[1], f: toFloor(S, p[0], p[1]) }; }
        if (ok) out.push({ A, F, dead: /zombie|^z/.test(String((A.spec && A.spec.kind) || A.who || "")) });
      }
      return hid(S, "_cp48at", out);
    }
    function vehicleTracks(S) {
      if (S._cp48vt) return S._cp48vt;
      const out = [], N = Math.ceil(T1(S) / DT) + 1;
      for (const ob of S.objs) {
        const o = ob.o; if (!o || o.type !== "vehicle" || !VEH[o.kind]) continue;
        const L = (VEH[o.kind].L || 250) / 2, P = [];
        for (let i = 0; i < N; i++) { let p = null; try { p = tractorAt(o, i * DT); } catch (e) { p = null; } if (!p) break; P.push(p); }
        if (P.length === N) out.push({ o, L, P });
      }
      return hid(S, "_cp48vt", out);
    }
    // the press samples of one item: n[i] (pressers), dir (floor unit vector of the summed push), touch[] (first contact per presser)
    function pressOf(S, it) {
      const N = Math.ceil(T1(S) / DT) + 1, n = new Float32Array(N), dx = new Float32Array(N), dz = new Float32Array(N), touches = [];
      const mA = 8, mB = 9; // contact margins (units): a member is AT the face within mB of it
      const inGap = (a) => { if (!it.gaps) return false; const u = a / it.W + 0.5; return it.gaps.some((g) => Array.isArray(g) && u >= g[0] && u <= g[1]); };
      const onTrack = (F, w, tag) => {
        let s0 = 0, first = null;
        for (let i = 0; i < F.length; i++) {
          const [a, b] = ab(it, F[i].f);
          if (Math.abs(a) > it.hl + mA || inGap(a)) { if (Math.abs(b) > it.hd + mB + 30) s0 = 0; continue; }
          if (!s0) { if (Math.abs(b) > it.hd + mB * 0.5) s0 = Math.sign(b); else continue; }
          if (s0 * b <= it.hd + mB) {
            // momentum: a runner hits harder than a shambler (its unblocked speed at the first contact, floor units / s; 67 ≈ a 1.2 m/s walk)
            if (first == null) { const j = Math.max(0, i - 6), v = Math.hypot(F[i].f[0] - F[j].f[0], F[i].f[1] - F[j].f[1]) / Math.max(DT, (i - j) * DT); first = i; tag.wv = w * (1 + clamp((v - 60) / 90, 0, 1.5)); touches.push({ i, t: i * DT, a, s0, tag, w: tag.wv }); }
            const wv = tag.wv; n[i] += wv; dx[i] -= s0 * it.n3[0] * wv; dz[i] -= s0 * it.n3[1] * wv;
          }
        }
      };
      for (const T of crowdTracks(S)) for (const M of T.M) onTrack(M.F, T.w, { crowd: T.ci, mi: M.mi });
      for (const T of actorTracks(S)) if (!(T.A.do || []).some((q) => q && (q.cross || q.climb))) onTrack(T.F, 1, { actor: T.A.key });
      // press keys: { t, until?, by: "<crowd id>" | crowd index | ["actor", …], from?: "front" | "back" | "left" | "right" | [x, y], n? }
      for (const K of list(it.o.press)) {
        const t0 = +K.t || 0, t1 = K.until ?? 1e9; let w = K.n;
        if (w == null) { const by = list(K.by); w = 0; for (const b of by) { const ci = typeof b === "number" ? b : S.crowds.findIndex((q) => q.C.id === b); if (ci >= 0 && S.crowds[ci]) w += S.crowds[ci].m.length * (S.crowds[ci].C.kind === "animal" ? 2 : 1); else if (S.actors[b]) w += 1; } if (!w) w = 4; }
        const d = dirWord(S, it, K.from || "front", true);
        for (let i = 0; i < N; i++) { const t = i * DT; if (t < t0 || t > t1) continue; const ramp = clamp((t - t0) / 0.6, 0, 1); n[i] += w * ramp; dx[i] += d[0] * w * ramp; dz[i] += d[1] * w * ramp; }
      }
      // actor steps press { obj }: 1.5 each while pressing
      for (const A of S.list || []) for (const q of A.do || []) {
        if (!q || !q.press || typeof q.press !== "object" || !(q.press.obj === it.o.id || (it.obstacle && (q.press.obstacle === it.obstacle || q.press.obj === it.obstacle)))) continue; // the climbing pass's `press { obstacle }` counts too
        const t0 = +q.t || 0, t1 = q.press.until ?? (t0 + (q.press.dur ?? 1e9)), p = (() => { try { return posBefore(A, t0); } catch (e) { return null; } })();
        const d = p ? awayFrom(S, it, p) : dirWord(S, it, "front", true), w = q.press.n ?? 1.5;
        for (let i = 0; i < N; i++) { const t = i * DT; if (t < t0 || t > t1) continue; const ramp = clamp((t - t0) / 0.3, 0, 1); n[i] += w * ramp; dx[i] += d[0] * w * ramp; dz[i] += d[1] * w * ramp; }
      }
      // smooth the count (a crowd presses as one body); `net` = the push that moves it (pressers on opposite sides cancel), n = all contact (the wobble)
      const ns = new Float32Array(N), nn = new Float32Array(N); let acc = 0, accN = 0;
      for (let i = 0; i < N; i++) { acc += (n[i] - acc) * Math.min(1, DT / 0.25); ns[i] = acc; accN += (Math.hypot(dx[i], dz[i]) - accN) * Math.min(1, DT / 0.25); nn[i] = accN; }
      return { N, n: ns, net: nn, raw: n, dx, dz, touches };
    }
    // a screen-relative word → a floor unit vector. from = true (a `press.from`: where the pressers ARE): front = the camera side (they push it
    // away), back = behind it (they push it toward the camera), left / right = that side (they push it the other way), [x, y] = from that point.
    // from = false (a `fall` / `dir`: where it GOES): toward / front = at the camera, away / back = away from it, left / right, [x, y] = toward it.
    function dirWord(S, it, w, from) {
      if (Array.isArray(w)) { const f = toFloor(S, w[0], w[1]), d = awayFromF(it, f); return from ? d : [-d[0], -d[1]]; }
      const away = [0, 1], tow = [0, -1], left = [-1, 0], right = [1, 0];
      return (from ? { front: away, back: tow, left: right, right: left, toward: tow, away } : { front: tow, toward: tow, back: away, away, left, right })[w] || (from ? away : tow);
    }
    const awayFromF = (it, f) => { const d = [it.C3[0] - f[0], it.C3[1] - f[1]], l = Math.hypot(d[0], d[1]) || 1; return [d[0] / l, d[1] / l]; };
    const awayFrom = (S, it, p) => awayFromF(it, toFloor(S, p[0], p[1]));

    // ---------------------------------------------------------------- 4. the response: R = the item's timeline (stored hidden on the object: o._cp48)
    // R = { tab: { wob (deg), skid (units) }, dirW (floor unit), give, fall { at, dur, d (floor unit), ang }, kick { at, v, k, d, spin, tumble }, roll,
    //   burst, cracks [t…], collapse { at, dur, d }, swing (amp table), down0, spill [items], ev [] }
    function respond(S, it) {
      const pr = pressOf(S, it), { N } = pr, M = it.M, o = it.o, R = { it, pr, wob: new Float32Array(N), skid: new Float32Array(N), sw: new Float32Array(N), give: null, fall: null, kick: null, roll: null, burst: null, cracks: [], collapse: null, down0: it.down0, spill: [], dirW: [0, 1], vehicle: null, shove: null, by: { crowd: 0, actors: new Set(), max: 0 } };
      const dirAt = (i) => { const l = Math.hypot(pr.dx[i], pr.dz[i]); return l > 1e-3 ? [pr.dx[i] / l, pr.dz[i] / l] : null; };
      // impulses: vehicles, shoves / kicks / topples (actor steps), object keys topple / give_at
      const imp = [];
      for (const V of vehicleTracks(S)) {
        for (let i = 1; i < V.P.length; i++) {
          const p = V.P[i], q = V.P[i - 1], vx = p[0] - q[0], vy = p[1] - q[1], sp = Math.hypot(vx, vy) / DT; if (sp < 30) continue;
          const vs = V.o.s || scaleAt(S.plate, p[1], p[0]), fwd = Math.abs(vx) > Math.abs(vy) * 0.3 ? Math.sign(vx) : (V.o.face || 1), nose = [p[0] + fwd * V.L * vs * (Math.abs(vx) > Math.abs(vy) * 0.3 ? 1 : 0), p[1] + (Math.abs(vy) > Math.abs(vx) ? Math.sign(vy) * 30 * vs : 0)];
          const hit = [nose, p].some((P) => { const [a, b] = ab(it, toFloor(S, P[0], P[1])); return Math.abs(a) <= it.hl + 10 && Math.abs(b) <= it.hd + 14; });
          if (hit) { const f0 = toFloor(S, q[0], q[1]), f1 = toFloor(S, p[0], p[1]), d = [f1[0] - f0[0], f1[1] - f0[1]], l = Math.hypot(d[0], d[1]) || 1; imp.push({ t: i * DT, kind: "vehicle", d: [d[0] / l, d[1] / l], v: l / DT, by: V.o.id || V.o.kind }); break; }
        }
      }
      for (const A of S.list || []) for (const q of A.do || []) {
        if (!q) continue;
        const sh = q.shove_obj && q.shove_obj.obj === o.id ? q.shove_obj : null, tp = q.topple && typeof q.topple === "object" && q.topple.obj === o.id ? q.topple : null;
        if (!sh && !tp) continue;
        const t = +q.t || 0; let p = null; try { p = posBefore(A, t); } catch (e) { p = null; }
        const d = (sh || tp).dir ? dirWord(S, it, (sh || tp).dir) : p ? awayFrom(S, it, p) : [0, 1];
        imp.push({ t: tp ? t + 0.25 : t, kind: tp ? "topple" : sh.kick ? "kick" : "shove", d, by: A.key, force: !!(sh || tp).force, v: sh && sh.kick ? 170 : 120 });
      }
      if (o.topple && typeof o.topple === "object" && it.type !== "furniture") imp.push({ t: +o.topple.at || 0, kind: "topple", d: dirWord(S, it, o.topple.dir || it.fall || "away"), force: true });
      if (o.give_at != null) imp.push({ t: +o.give_at, kind: "give", force: true });
      imp.sort((a, b) => a.t - b.t);
      let J = 0, gave = null, gaveDir = null, skid = 0, firstWob = null;
      const base = M.base, need = M.need;
      for (let i = 0; i < N; i++) {
        const t = i * DT, n = pr.net[i], nAll = pr.n[i];
        if (n > R.by.max) R.by.max = n;
        const d = dirAt(i); if (d && !gave) R.dirW = d;
        if (gave == null && !it.down0) {
          // the press
          if (!it.pin) { J += Math.max(0, n - base) * DT; if (it.mode === "slide") skid += Math.max(0, n - base) * DT * (it.mass === "heavy" ? 5 : 12); }
          R.wob[i] = nAll > 0.15 ? Math.min(1, nAll / (base + 1.5)) * M.wob : 0; if (R.wob[i] > 0.5 && firstWob == null) firstWob = t;
          if (it.mode === "swing") R.sw[i] = Math.min(1, nAll / 3) * 18;
          if (it.mode === "glass") { if (J >= need * 0.35 && R.cracks.length === 0) R.cracks.push(t); if (J >= need * 0.7 && R.cracks.length === 1) R.cracks.push(t); }
          // a light thing: the first walker / member to reach it kicks it aside
          const light = it.mass === "light" && it.mode !== "slide" && !it.pin;
          let g = null;
          if (light && pr.raw[i] >= 0.9) g = { t, kind: "bump", d: d || R.dirW, v: 110 + 14 * Math.min(4, nAll) };
          else if (!it.pin && it.mode !== "slide" && it.mode !== "buckle" && J >= need && need > 0.02) g = { t, kind: "press", d: d || R.dirW };
          else if (it.mode === "buckle" && J >= need) g = { t, kind: "press", d: d || R.dirW };
          for (const q of imp) if (Math.abs(q.t - t) < DT / 2 + 1e-9 || (q.t < t && q.t >= t - DT)) {
            if (q.kind === "give") g = { t, kind: "press", d: d || R.dirW };
            else if (q.kind === "vehicle") g = { t, kind: "vehicle", d: q.d, v: q.v, by: q.by };
            else if (it.mass === "heavy" && !q.force && J < need * 0.5 && q.kind !== "topple") { R.shove = { t, rock: true, by: q.by }; R.wob[i] = Math.max(R.wob[i], 3.5); } // heavy: only rocks
            else g = { t, kind: q.kind, d: q.d, by: q.by, v: q.v, heavyOne: it.mass === "heavy" && !q.force && n < 3 };
          }
          if (g) { gave = g.t; gaveDir = g.d; R.cause = g; }
        }
        R.skid[i] = it.mode === "slide" ? Math.min(skid, it.mass === "heavy" ? 46 : 90) : 0;
      }
      if (R.shove && R.shove.rock) for (let i = 0; i < N; i++) { const t = i * DT, a = t - R.shove.t; if (a >= 0 && a < 0.9) R.wob[i] = Math.max(R.wob[i], 3.5 * (1 - a / 0.9)); }
      for (const T of pr.touches) if (T.tag.crowd != null) R.by.crowd++; else if (T.tag.actor) R.by.actors.add(T.tag.actor);
      R.firstWob = firstWob;
      if (gave != null) {
        R.give = gave; R.dirW = gaveDir || R.dirW;
        const c = R.cause, dW = it.fall ? fallDir(it, dirWord(S, it, it.fall)) : fallDir(it, R.dirW);
        if (it.mode === "glass") R.burst = gave;
        else if (it.mode === "tent") R.collapse = { at: gave, dur: 0.8, d: dW };
        else if (it.mode === "slide") { if (c.kind === "vehicle") R.kick = { at: gave, v: Math.min(260, c.v * 0.6), k: 2.2, d: c.d, spin: (rnd(o.id, "sp") - 0.5) * 50, slide: true }; }
        else if (it.mode === "roll" && c.kind !== "vehicle") R.roll = { at: gave, v: 120 + 18 * Math.min(6, R.by.max), k: 0.9, d: R.dirW, spin: (rnd(o.id, "rs") - 0.5) * 30 };
        else if (it.mode === "kick" || ((c.kind === "kick" || c.kind === "bump") && it.mass === "light")) R.kick = { at: gave, v: c.kind === "vehicle" ? Math.min(320, (c.v || 200) * 0.9) : c.v || 140, k: 2.6, d: c.d || R.dirW, spin: (rnd(o.id, "ks") - 0.5) * 520, tumble: it.mode === "kick" || it.kind === "street_sign" || it.kind === "bin" };
        else if (it.mode === "swing") R.fall = { at: gave + 0.1, dur: 1.2, d: dW, ang: 88 };
        else if (it.mode === "buckle") R.buckle = { at: gave, dur: 0.6 };
        else {
          const pre = /crowd_barrier|shelf|^barrier$/.test(it.kind) || it.type === "pushable" ? 0.22 : 0.08;
          R.fall = { at: gave + pre, dur: M.dur * (c.kind === "vehicle" ? 0.5 : 1), d: dW, ang: 90 };
          if (pre > 0.1) R.kick = { at: gave, v: 40, k: 9, d: dW, spin: 0, pre: true };
          if (c.kind === "vehicle") R.kick = { at: gave, v: Math.min(220, c.v * 0.5), k: 2.5, d: c.d, spin: (rnd(o.id, "vs") - 0.5) * 70 };
          else if (c.kind === "kick" || c.kind === "shove" || c.kind === "bump") R.kick = { at: gave, v: it.mass === "light" ? 120 : 45, k: 5, d: dW, spin: 0 };
        }
        if (R.kick && R.kick.tumble && !R.fall && it.mode !== "kick") R.fall = { at: gave, dur: 0.35, d: R.kick.d, ang: 90 };
        if (R.kick && it.mode === "kick") R.fall = { at: gave, dur: 0.28, d: R.kick.d, ang: 90 };
      }
      if (it.carry0) { const C0 = it.carry0, off = C0.off || [0, 0], L = Math.hypot(off[0], off[1]); if (L > 0.5 || C0.spin) R.kick = { at: -10, v: L * 6, k: 6, d: L > 0.5 ? [off[0] / L, off[1] / L] : [0, 1], spin: (C0.spin || 0) * 6, pre: true }; }
      if (it.down0) { R.fall = { at: -10, dur: 0.1, d: it.carry0 && it.carry0.d ? it.carry0.d : fallDir(it, dirWord(S, it, it.fall || (it.mode === "kick" ? "right" : "away"))), ang: it.carry0 && it.carry0.ang ? Math.min(90, it.carry0.ang) : 90 }; R.give = -10; if (it.mode === "glass") R.burst = -10; if (it.mode === "tent") R.collapse = { at: -10, dur: 0.1, d: R.fall.d }; }
      if (it.fall && R.fall && !it.down0) R.fall.d = fallDir(it, dirWord(S, it, it.fall));
      spillOf(S, it, R);
      eventsOf(S, it, R);
      return R;
    }
    // the fall direction: a thin thing falls about one of its long edges (the side the push points to); others along the push
    function fallDir(it, d) {
      if (!it.thin) return d;
      const b = d[0] * it.n3[0] + d[1] * it.n3[1];
      return b >= 0 ? it.n3.slice() : [-it.n3[0], -it.n3[1]];
    }

    // ---------------------------------------------------------------- 5. the pose of the item at t: local (x right, y up, z back; units) → camera 3-D
    // tip about the footprint's support edge in direction d (floor unit, world xz), slide / kick offsets, spin
    const easeIn = (u) => u * u;
    function stateAt(it, R, t) {
      const i = clamp(Math.floor(t / DT), 0, R.pr.N - 1);
      let ang = 0, d = R.dirW, off = [0, 0], spin = 0, lift = 0;
      // wobble: a rocking about the push side's edge (a few degrees), dies out after the give
      const w = R.wob[i]; if (w > 0.05 && (R.give == null || t < R.give + 0.2)) { const f = 4.2 + (rnd(it.o.id || it.kind, "wf") * 1.6); ang += w * (0.55 + 0.45 * Math.sin(t * f * TAU48)); }
      if (R.skid[i]) off = [d[0] * R.skid[i], d[1] * R.skid[i]];
      const K = R.kick;
      if (K && t >= K.at) { const a = t - K.at, dist = (K.v / K.k) * (1 - Math.exp(-K.k * a)); off = [off[0] + K.d[0] * dist, off[1] + K.d[1] * dist]; spin += K.spin * (1 - Math.exp(-K.k * a)) / K.k; }
      const Rl = R.roll;
      if (Rl && t >= Rl.at) { const a = t - Rl.at, dist = (Rl.v / Rl.k) * (1 - Math.exp(-Rl.k * a)); off = [off[0] + Rl.d[0] * dist, off[1] + Rl.d[1] * dist]; spin += Rl.spin * (1 - Math.exp(-Rl.k * a)); }
      const Fa = R.fall;
      if (Fa && t >= Fa.at) {
        d = Fa.d; const u = clamp((t - Fa.at) / Fa.dur, 0, 1); ang = Fa.ang * easeIn(u);
        if (u >= 1) { const b = t - Fa.at - Fa.dur; ang = Fa.ang - 7 * Math.exp(-b * 9) * Math.abs(Math.sin(b * 22)); }
      }
      return { ang, d, off, spin, lift };
    }
    const TAU48 = Math.PI * 2;
    // the transform: local point → camera 3-D (it.yaw = the object's yaw in the floor frame; G0 = its floor point in camera 3-D)
    function xformOf(S, it, st, G0) {
      const yaw = (it.yaw + st.spin) * D2R, cy = Math.cos(yaw), sy = Math.sin(yaw);
      const d = st.d, ax = [-d[1], d[0]];
      // the support edge: the footprint corner farthest along d (yawed frame, floor xz)
      const hw = it.W / 2, hdp = it.D / 2;
      let piv = 0; for (const [x, z] of [[-hw, -hdp], [hw, -hdp], [hw, hdp], [-hw, hdp]]) { const X = x * cy + z * sy, Z = -x * sy + z * cy; piv = Math.max(piv, X * d[0] + Z * d[1]); }
      const a = st.ang * D2R, ca = Math.cos(a), sa = Math.sin(a);
      return (p) => {
        let X = p[0] * cy + p[2] * sy, Z = -p[0] * sy + p[2] * cy, Y = p[1];
        if (a) { const qd = X * d[0] + Z * d[1] - piv, qa = X * ax[0] + Z * ax[1], qd2 = qd * ca + Y * sa, qy2 = -qd * sa + Y * ca; X = d[0] * (qd2 + piv) + ax[0] * qa; Z = d[1] * (qd2 + piv) + ax[1] * qa; Y = qy2; }
        return [G0[0] + X + st.off[0], G0[1] - Y - st.lift, G0[2] + Z + st.off[1]];
      };
    }

    // ---------------------------------------------------------------- 6. primitives → draw commands (painter's order, far first)
    // prim: { k: "box", c: [x, y, z] (bottom middle), s: [w, h, d], col } | { k: "tube", a, b, r, col } | { k: "face", p: [[x, y, z]…], col, op?, sw? }
    //       | { k: "cyl", c, r, r2?, h, n?, col } | { k: "prism", prof: [[z, y]…], x0, x1, col } | { k: "dot", c, r, col } (a disc facing the camera)
    function primCmds(S, prims, X, sw0, cmds, zb) {
      const shadeN = (n) => (n[1] < -0.5 ? 0.16 : n[1] > 0.5 ? -0.35 : n[0] > 0.3 ? -0.14 : n[0] < -0.3 ? -0.06 : 0);
      const solid = (faces, col, op) => {
        const V = faces.flat(), ctr = V.reduce((m, p) => vadd(m, vmul(p, 1 / V.length)), [0, 0, 0]);
        for (const F of faces) {
          const fc = F.reduce((m, p) => vadd(m, vmul(p, 1 / F.length)), [0, 0, 0]);
          let n = vnorm(vcross(vsub(F[1], F[0]), vsub(F[F.length - 1], F[0]))); if (vdot(n, vsub(fc, ctr)) < 0) n = vmul(n, -1);
          if (vdot(n, fc) >= -1e-6) continue;
          cmds.push({ d: polyD(F.map((p) => pj(S, p))), fill: shade(col, shadeN(n)), sw: sw0, z: Math.hypot(fc[0], fc[1], fc[2]) + (zb || 0), op });
        }
      };
      for (const P of prims) {
        if (P.k === "box") {
          const [cx, cy, cz] = P.c, [w, h, d] = P.s, x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, y0 = cy, y1 = cy + h;
          const L = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]].map(X);
          solid([[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]].map((ix) => ix.map((k) => L[k])), P.col, P.op);
        } else if (P.k === "prism") {
          const A = P.prof.map(([z, y]) => X([P.x0, y, z])), B = P.prof.map(([z, y]) => X([P.x1, y, z])), n = P.prof.length, faces = [A.slice().reverse(), B];
          for (let i = 0; i < n; i++) { const j = (i + 1) % n; faces.push([A[i], A[j], B[j], B[i]]); }
          solid(faces, P.col, P.op);
        } else if (P.k === "cyl") {
          const n = P.n || 10, r2 = P.r2 ?? P.r, A = [], B = [];
          for (let i = 0; i < n; i++) { const a = (i / n) * TAU48; A.push(X([P.c[0] + Math.cos(a) * P.r, P.c[1], P.c[2] + Math.sin(a) * P.r])); B.push(X([P.c[0] + Math.cos(a) * r2, P.c[1] + P.h, P.c[2] + Math.sin(a) * r2])); }
          const faces = [A.slice().reverse()]; if (r2 > 0.3) faces.push(B);
          for (let i = 0; i < n; i++) { const j = (i + 1) % n; faces.push([A[i], A[j], B[j], B[i]]); }
          // a cone's sides as one outline (no seams): draw the faces without strokes, then the silhouette
          solid(faces, P.col, P.op);
        } else if (P.k === "tube") {
          const a = X(P.a), b = X(P.b), pa = pj(S, a), pb = pj(S, b), m = vmul(vadd(a, b), 0.5), k = kAt(m), w = Math.max(1.1, 2 * P.r * k), z = Math.hypot(m[0], m[1], m[2]) + (zb || 0);
          const dd = `M${P48(pa)} L${P48(pb)}`;
          cmds.push({ d: dd, fill: "none", stroke: INK, sw: w + 2 * Math.max(0.8, sw0 * 0.8), z: z + 0.04, cap: "round" });
          cmds.push({ d: dd, fill: "none", stroke: P.col, sw: w, z: z + 0.03, cap: "round" });
        } else if (P.k === "face") {
          const F = P.p.map(X), fc = F.reduce((m, p) => vadd(m, vmul(p, 1 / F.length)), [0, 0, 0]);
          const n = vnorm(vcross(vsub(F[1], F[0]), vsub(F[F.length - 1], F[0])));
          cmds.push({ d: polyD(F.map((p) => pj(S, p))), fill: P.col, sw: P.sw ?? sw0, z: Math.hypot(fc[0], fc[1], fc[2]) + (zb || 0) + (P.zb || 0), op: P.op, stroke: P.stroke, _n: n });
          if (!P.flat) cmds[cmds.length - 1].fill = shade(P.col, Math.abs(n[1]) > 0.6 ? 0.1 : n[0] * (vdot(n, fc) < 0 ? -0.12 : 0.12));
        } else if (P.k === "dot") {
          const c = X(P.c), p = pj(S, c), r = Math.max(0.8, P.r * kAt(c));
          cmds.push({ d: `M${q1(p[0] - r)},${q1(p[1])} a${q2(r)},${q2(r)} 0 1,0 ${q2(2 * r)},0 a${q2(r)},${q2(r)} 0 1,0 ${q2(-2 * r)},0 Z`, fill: P.col, sw: sw0 * 0.7, z: Math.hypot(c[0], c[1], c[2]) + (zb || 0) - 0.01, op: P.op });
        } else if (P.k === "line") {
          const a = pj(S, X(P.a)), b = pj(S, X(P.b)), m = X(vmul(vadd(P.a, P.b), 0.5));
          cmds.push({ d: `M${P48(a)} L${P48(b)}`, fill: "none", stroke: P.col || INK, sw: (P.w ?? 0.8) * sw0, z: Math.hypot(m[0], m[1], m[2]) + (zb || 0) - 0.02, op: P.op });
        }
      }
    }
    function pool(E, G, cmds) {
      cmds.sort((a, b) => b.z - a.z);
      while (E.P.length < cmds.length) E.P.push(el("path", { "stroke-linejoin": "round", "stroke-linecap": "round" }, G));
      E.P.forEach((p, i) => {
        const c = cmds[i]; if (!c) { if (p.getAttribute("d") !== "M0,0") { p.setAttribute("d", "M0,0"); p.setAttribute("opacity", 0); } return; }
        p.setAttribute("d", c.d); p.setAttribute("fill", c.fill || "none"); p.setAttribute("stroke", c.stroke || INK); p.setAttribute("stroke-width", q2(c.sw ?? 1.4)); p.setAttribute("opacity", c.op ?? 1);
      });
    }
    function puffs(E, G, list0, t) {
      E.D = E.D || [];
      const live = list0.filter((p) => t >= p.t && t < p.t + p.dur);
      while (E.D.length < live.length * 3) E.D.push(el("circle", { fill: "#cdbf9e" }, G));
      E.D.forEach((c, i) => {
        const p = live[Math.floor(i / 3)]; if (!p) { c.setAttribute("opacity", 0); return; }
        const u = (t - p.t) / p.dur, j = i % 3, r = rng(hash(`cp48pf${p.seed}:${j}`)), a = (j - 1) * 0.9 + (r() - 0.5) * 0.6;
        c.setAttribute("cx", q1(p.x + Math.sin(a) * p.r * (0.4 + 1.1 * u))); c.setAttribute("cy", q1(p.y - p.r * (0.25 + 0.6 * u) - j * 2)); c.setAttribute("r", q1(p.r * (0.35 + 0.65 * u) * (0.8 + 0.4 * r())));
        c.setAttribute("fill", p.color || "#cdbf9e"); c.setAttribute("opacity", q3(0.55 * (1 - u)));
      });
    }

    // ---------------------------------------------------------------- 7. the kit drawings (local units; dynamic parts read the item's timeline)
    function kitPrims(it, R, t, st) {
      const o = it.o, k = it.kind, W = it.W, D = it.D, H = it.H, col = o.color || it.K.col, P = [];
      const box = (c, s, cl, op) => P.push({ k: "box", c, s, col: cl || col, op }), tube = (a, b, r, cl) => P.push({ k: "tube", a, b, r, col: cl || col });
      if (k === "crowd_barrier") {
        const hw = W / 2, top = H - 3;
        tube([-hw, 6, 0], [hw, 6, 0], 1.3); tube([-hw, top, 0], [hw, top, 0], 1.4); tube([-hw, 0, 0], [-hw, top, 0], 1.4); tube([hw, 0, 0], [hw, top, 0], 1.4);
        const nb = Math.max(6, Math.round(W / 10)); for (let j = 1; j < nb; j++) { const x = -hw + (W * j) / nb; tube([x, 6, 0], [x, top, 0], 0.65); }
        for (const x of [-hw + 4, hw - 4]) tube([x, 0.6, -D / 2], [x, 0.6, D / 2], 1.2, shade(col, -0.25));
      } else if (k === "road_barrier") {
        const hd = D / 2, prof = [[-hd, 0], [hd, 0], [hd * 0.85, H * 0.18], [hd * 0.36, H * 0.34], [hd * 0.3, H], [-hd * 0.3, H], [-hd * 0.36, H * 0.34], [-hd * 0.85, H * 0.18]];
        P.push({ k: "prism", prof, x0: -W / 2, x1: W / 2, col });
        if (o.material === "plastic") P.push({ k: "line", a: [-W / 2 + 4, H * 0.62, -hd * 0.33], b: [W / 2 - 4, H * 0.62, -hd * 0.33], col: "#f2efe8", w: 2.2 });
      } else if (k === "cone") {
        box([0, 0, 0], [W + 2, 2, D + 2], "#2b2c2e");
        P.push({ k: "cyl", c: [0, 2, 0], r: W / 2 - 1, r2: 1.4, h: H - 2, n: 10, col });
        P.push({ k: "cyl", c: [0, H * 0.42, 0], r: (W / 2 - 1) * 0.6, r2: (W / 2 - 1) * 0.47, h: H * 0.16, n: 10, col: "#f2efe8" });
      } else if (k === "bin") {
        box([0, 3, 0], [W, H - 6, D], col);
        // the lid: hinged at the back top; flips open as it tips past 40°
        const op = clamp((st.ang - 35) / 40, 0, 1) * 110;
        const la = op * D2R, hy = H - 3, hz0 = D / 2;
        const lid = [[-W / 2 - 1, 0, -D - 2], [W / 2 + 1, 0, -D - 2], [W / 2 + 1, 0, 0], [-W / 2 - 1, 0, 0]].map(([x, y, z]) => [x, hy + (-z) * Math.sin(la) + 1.5, hz0 + z * Math.cos(la)]);
        P.push({ k: "face", p: lid, col: shade(col, -0.12) });
        tube([-W / 2 + 4, H - 6, D / 2 + 2], [W / 2 - 4, H - 6, D / 2 + 2], 1.2, shade(col, -0.3));
        for (const x of [-W / 2 + 3, W / 2 - 3]) P.push({ k: "dot", c: [x, 4, D / 2], r: 4.2, col: "#232425" });
      } else if (k === "cart") {
        const x0 = -W / 2 + 6, x1 = W / 2 - 2, z = D / 2, yb = 24, yt = 58;
        const wheelSpin = 0;
        // basket wire edges + the mesh as faint lines
        for (const [a, b] of [[[x0, yt, -z], [x1, yt, -z]], [[x0, yt, z], [x1, yt, z]], [[x0, yt, -z], [x0, yt, z]], [[x1, yt, -z], [x1, yt, z]], [[x0 + 6, yb, -z + 3], [x1, yb, -z + 3]], [[x0 + 6, yb, z - 3], [x1, yb, z - 3]], [[x0, yt, -z], [x0 + 6, yb, -z + 3]], [[x0, yt, z], [x0 + 6, yb, z - 3]], [[x1, yt, -z], [x1, yb, -z + 3]], [[x1, yt, z], [x1, yb, z - 3]]]) tube(a, b, 0.7);
        for (let j = 1; j < 6; j++) { const x = x0 + ((x1 - x0) * j) / 6; P.push({ k: "line", a: [x, yt, -z], b: [x + (j < 1 ? 6 : 0), yb, -z + 3], col: shade(col, -0.3), w: 0.6 }); P.push({ k: "line", a: [x, yt, z], b: [x, yb, z - 3], col: shade(col, -0.3), w: 0.6 }); }
        P.push({ k: "face", p: [[x0 + 6, yb, -z + 3], [x1, yb, -z + 3], [x1, yt, -z], [x0, yt, -z]], col: "#dfe6ea", op: 0.18, sw: 0.4, flat: true });
        tube([x0 - 8, yt + 8, -z], [x0 - 8, yt + 8, z], 1.4, "#c8322a"); tube([x0 - 8, yt + 8, -z], [x0, yt, -z], 0.9); tube([x0 - 8, yt + 8, z], [x0, yt, z], 0.9);
        tube([x0 + 4, 4, -z + 4], [x1 - 2, 4, -z + 4], 0.9); tube([x0 + 4, 4, z - 4], [x1 - 2, 4, z - 4], 0.9); tube([x0 + 6, yb, -z + 3], [x0 + 4, 4, -z + 4], 0.8); tube([x1, yb, -z + 3], [x1 - 2, 4, -z + 4], 0.8);
        for (const [x, zz] of [[x0 + 4, -z + 4], [x1 - 2, -z + 4], [x0 + 4, z - 4], [x1 - 2, z - 4]]) P.push({ k: "dot", c: [x, 2.4, zz], r: 2.6, col: "#232425" });
        void wheelSpin;
        if (o.full) for (let j = 0; j < 5; j++) box([x0 + 8 + j * 8, yb + 1, (j % 2 ? -1 : 1) * 5], [7, 12 + (j % 3) * 4, 9], ["#c0392b", "#e0b040", "#3c6e9e", "#e8e0cc", "#6a9a4a"][j]);
      } else if (k === "street_sign") {
        if (o.style === "post") {
          tube([0, 0, 0], [0, H, 0], 1.6, "#5b6166"); tube([0, H - 4, 0], [W, H - 4, 0], 1.1, "#5b6166");
          const sw = (R.sw[clamp(Math.floor(t / DT), 0, R.pr.N - 1)] || 0) * Math.sin(t * 5.1) + (o.swing ? keyAt(o.swing, t, 0) : 0), a = sw * D2R;
          const hy = H - 6, ph = 34, px0 = 6, px1 = W - 2;
          const pt = (x, dy) => [x, hy - dy * Math.cos(a), dy * Math.sin(a)];
          P.push({ k: "line", a: [px0 + 2, H - 4, 0], b: pt(px0 + 2, 2), col: "#3a3d40", w: 0.8 }); P.push({ k: "line", a: [px1 - 2, H - 4, 0], b: pt(px1 - 2, 2), col: "#3a3d40", w: 0.8 });
          P.push({ k: "face", p: [pt(px0, 2), pt(px1, 2), pt(px1, ph), pt(px0, ph)], col: o.face || "#2f6a8a" });
          box([0, 0, 0], [12, 2, 12], "#5b6166");
        } else { // A-frame sandwich board
          const hw = W / 2, hz0 = D / 2, top = H;
          P.push({ k: "face", p: [[-hw, 0, -hz0], [hw, 0, -hz0], [hw, top, -1.5], [-hw, top, -1.5]], col: o.face || col });
          P.push({ k: "face", p: [[-hw, 0, hz0], [hw, 0, hz0], [hw, top, 1.5], [-hw, top, 1.5]], col: shade(o.face || col, -0.2) });
          for (const x of [-hw, hw]) { tube([x, 0, -hz0], [x, top, -1.5], 0.9, "#6b4a2f"); tube([x, 0, hz0], [x, top, 1.5], 0.9, "#6b4a2f"); }
          tube([-hw, top, 0], [hw, top, 0], 1.0, "#6b4a2f");
          P.push({ k: "face", p: [[-hw * 0.7, top * 0.28, -hz0 * 0.7 - 0.3], [hw * 0.7, top * 0.28, -hz0 * 0.7 - 0.3], [hw * 0.7, top * 0.78, -hz0 * 0.22 - 0.3], [-hw * 0.7, top * 0.78, -hz0 * 0.22 - 0.3]], col: o.board || "#2e3a33", sw: 0.5 });
        }
      } else if (k === "stall") {
        const hw = W / 2, hz0 = D / 2, ty = 47;
        box([0, ty, 0], [W, 3, D], shade(col, 0.08));
        for (const [x, z] of [[-hw + 2, -hz0 + 2], [hw - 2, -hz0 + 2], [-hw + 2, hz0 - 2], [hw - 2, hz0 - 2]]) tube([x, 0, z], [x, ty, z], 1.1, shade(col, -0.25));
        P.push({ k: "face", p: [[-hw, ty, -hz0 - 0.6], [hw, ty, -hz0 - 0.6], [hw, ty - 26, -hz0 - 0.6], [-hw, ty - 26, -hz0 - 0.6]], col: o.cloth || "#d9d2bf", sw: 0.8 });
        // canopy: poles + a sloped roof in stripes (front lower), a scalloped valance
        const cy0 = H - 12, cy1 = H, cz0 = -hz0 - 12, cz1 = hz0 + 4;
        for (const [x, z, y] of [[-hw + 2, -hz0 + 2, cy0], [hw - 2, -hz0 + 2, cy0], [-hw + 2, hz0 - 2, cy1], [hw - 2, hz0 - 2, cy1]]) tube([x, ty, z], [x, y, z], 0.9, "#6b6f73");
        const cA = o.canopy || "#c0392b", cB = o.canopy2 || "#efe9dc", ns = 6;
        for (let j = 0; j < ns; j++) { const xa = -hw - 4 + ((W + 8) * j) / ns, xb = -hw - 4 + ((W + 8) * (j + 1)) / ns; P.push({ k: "face", p: [[xa, cy0, cz0], [xb, cy0, cz0], [xb, cy1, cz1], [xa, cy1, cz1]], col: j % 2 ? cB : cA, sw: 0.7 }); P.push({ k: "face", p: [[xa, cy0, cz0], [xb, cy0, cz0], [xb, cy0 - 7, cz0], [(xa + xb) / 2, cy0 - 9, cz0], [xa, cy0 - 7, cz0]], col: j % 2 ? cB : cA, sw: 0.7, zb: -0.05 }); }
        // goods: crates with fruit (until they spill)
        if (!R.fall || t < R.fall.at + 0.15) for (let j = 0; j < 4; j++) { const x = -hw + 14 + j * ((W - 28) / 3); box([x, ty + 3, 0], [18, 8, 22], "#a8804f"); for (let f = 0; f < 3; f++) P.push({ k: "dot", c: [x - 5 + f * 5, ty + 12, -4 + (f % 2) * 4], r: 2.6, col: ["#e8862a", "#c0392b", "#7aa33a", "#e0c040"][j] }); }
      } else if (k === "shop_shelf") {
        const hw = W / 2, hz0 = D / 2;
        box([0, 0, hz0 - 1], [W, H, 2], shade(col, -0.18));
        box([-hw + 1, 0, 0], [2, H, D], col); box([hw - 1, 0, 0], [2, H, D], col);
        const ys = [3, H * 0.3, H * 0.55, H * 0.8];
        ys.forEach((y, j) => {
          box([0, y, 0], [W - 4, 2, D], shade(col, 0.1));
          if (R.fall && t > R.fall.at + R.fall.dur * 0.35) return; // emptied as it goes over
          const r = rng(hash(`cp48sh${o.id}:${j}`)), goods = o.goods || it.spill || "cans";
          for (let x = -hw + 5; x < hw - 6;) { const w = goods === "boxes" ? 9 + r() * 4 : 5, h = goods === "boxes" ? 10 + r() * 6 : 9; if (goods === "boxes") box([x + w / 2, y + 2, -2], [w - 0.8, h, D * 0.6], ["#c0392b", "#e0b040", "#3c6e9e", "#e8e0cc", "#6a9a4a"][Math.floor(r() * 5)]); else P.push({ k: "cyl", c: [x + 2.5, y + 2, -hz0 + 5], r: 2.3, h, n: 6, col: ["#c0392b", "#e0b040", "#3c6e9e", "#8a8f94", "#6a9a4a"][Math.floor(r() * 5)] }); x += w + 0.8; }
        });
      } else if (k === "scaffold_tower") {
        const hw = W / 2, hz0 = D / 2, lifts = [0, H / 3, (2 * H) / 3, H];
        for (const x of [-hw, hw]) for (const z of [-hz0, hz0]) tube([x, 0, z], [x, H + 12, z], 1.4);
        lifts.forEach((y) => { for (const z of [-hz0, hz0]) tube([-hw, y + 4, z], [hw, y + 4, z], 1.2); for (const x of [-hw, hw]) tube([x, y + 4, -hz0], [x, y + 4, hz0], 1.1); });
        tube([-hw, 4, -hz0], [hw, H / 3 + 4, -hz0], 1.0); tube([hw, H / 3 + 4, -hz0], [-hw, (2 * H) / 3 + 4, -hz0], 1.0);
        box([0, (2 * H) / 3 + 5, 0], [W - 4, 2.4, D - 4], "#b98b56"); box([0, H + 5, 0], [W - 4, 2.4, D - 4], "#b98b56");
        for (const x of [-hw, hw]) for (const z of [-hz0, hz0]) box([x, 0, z], [6, 1.5, 6], "#5b6166");
      } else if (k === "glass_pane") {
        const hw = W / 2;
        if (o.frame !== false) { tube([-hw, 0, 0], [-hw, H, 0], 1.6, o.frameColor || "#5b6166"); tube([hw, 0, 0], [hw, H, 0], 1.6, o.frameColor || "#5b6166"); tube([-hw, H, 0], [hw, H, 0], 1.6, o.frameColor || "#5b6166"); tube([-hw, 0, 0], [hw, 0, 0], 1.6, o.frameColor || "#5b6166"); }
      } else if (k === "camp_tent") {
        const hw = W / 2, hz0 = D / 2, C = R.collapse;
        let c = 0; if (C && t >= C.at) c = clamp((t - C.at) / C.dur, 0, 1);
        const sag = 1 - 0.8 * c * c, lean = C ? 26 * c : 0, ld = C ? C.d : [0, 0];
        const ridge = (x) => [x + ld[0] * lean * 0.2, H * sag, ld[1] * lean];
        const fr = [[-hw, 0, -hz0], [hw, 0, -hz0], ridge(hw), ridge(-hw)], bk = [[-hw, 0, hz0], [hw, 0, hz0], ridge(hw), ridge(-hw)];
        P.push({ k: "face", p: bk, col: shade(col, -0.15) }); P.push({ k: "face", p: fr, col });
        P.push({ k: "face", p: [[-hw, 0, -hz0], [-hw, 0, hz0], ridge(-hw)], col: shade(col, -0.25) }); P.push({ k: "face", p: [[hw, 0, -hz0], [hw, 0, hz0], ridge(hw)], col: shade(col, -0.08) });
        P.push({ k: "face", p: [[-hw * 0.0 - 1, 0, -hz0 - 0.2], [hw * 0.32, 0, -hz0 - 0.2], [hw * 0.02, H * sag * 0.72, ld[1] * lean * 0.7 - hz0 * 0.3]], col: shade(col, -0.45), sw: 0.6, zb: -0.1 });
        if (c < 0.6) { tube([-hw, 0, 0], ridge(-hw), 0.8, "#6b6f73"); tube([hw, 0, 0], ridge(hw), 0.8, "#6b6f73"); }
      }
      return P;
    }

    // ---------------------------------------------------------------- 8. spills (contents out of a falling / kicked thing): cans, bottles, papers, boxes,
    // fruit, rubbish, tubes — ballistic on the floor plane, a bounce, then rolling / sliding to rest. Pure functions of t.
    const SPILL = {
      cans: { n: 14, col: ["#c0392b", "#e0b040", "#3c6e9e", "#8a8f94", "#6a9a4a"], roll: 0.9, r: 2.6 },
      bottles: { n: 10, col: ["#4f8a5a", "#7aa0b8", "#c9a24a"], roll: 0.8, r: 2.2 },
      papers: { n: 12, col: ["#f2efe6", "#e8e2d2", "#f6f3ea"], roll: 0, r: 5, flutter: true },
      boxes: { n: 9, col: ["#c0392b", "#e0b040", "#3c6e9e", "#e8e0cc", "#6a9a4a"], roll: 0, r: 4.5 },
      fruit: { n: 16, col: ["#e8862a", "#c0392b", "#7aa33a", "#e0c040"], roll: 0.7, r: 2.4 },
      rubbish: { n: 9, col: ["#2b2c2e", "#4a4d50", "#e8e2d2", "#8a6a4a"], roll: 0.15, r: 4 },
      tubes: { n: 6, col: ["#9aa3a8"], roll: 0.3, r: 14 },
    };
    function spillOf(S, it, R) {
      const kind = it.spill; if (!kind || !SPILL[kind]) return;
      const Sp = SPILL[kind], at = R.fall ? R.fall.at + R.fall.dur * 0.35 : R.kick ? R.kick.at + 0.05 : R.collapse ? R.collapse.at + 0.3 : null; if (at == null) return;
      const d = R.fall ? R.fall.d : R.kick ? R.kick.d : [0, 1], n = it.o.spillN ?? Sp.n;
      for (let j = 0; j < n; j++) {
        const r = rng(hash(`cp48sp${it.o.id || it.kind}:${j}`)), sp = 40 + r() * 90, a = (r() - 0.5) * 1.6, c = Math.cos(a), s = Math.sin(a);
        const v = [(d[0] * c - d[1] * s) * sp, (d[0] * s + d[1] * c) * sp];
        R.spill.push({ j, at: at + r() * 0.25, h0: it.H * (0.25 + 0.55 * r()), l0: [(r() - 0.5) * it.W * 0.8, (r() - 0.5) * it.D * 0.6], v, vy: 40 + r() * 60, col: Sp.col[Math.floor(r() * Sp.col.length)], rot: r() * 360, spin: (r() - 0.5) * 900, kind });
      }
    }
    // where a spilled item is at t (floor x, z offset from the item's floor point; height y) + its rotation
    function spillAt(it, R, q, t) {
      const Sp = SPILL[q.kind], a = t - q.at; if (a < 0) return null;
      const g = Sp.flutter ? 70 : 544, tl = (q.vy + Math.sqrt(q.vy * q.vy + 2 * g * q.h0)) / g; // time to the floor
      let x, z, y, rot;
      const base = R.fall ? fallBase(it, R) : [0, 0];
      if (a <= tl) { const sl = Sp.flutter ? 0.35 : 1; x = q.l0[0] + base[0] + q.v[0] * a * sl + (Sp.flutter ? Math.sin(a * 5 + q.j) * 8 : 0); z = q.l0[1] + base[1] + q.v[1] * a * sl; y = q.h0 + q.vy * a - 0.5 * g * a * a; rot = q.rot + q.spin * a; }
      else {
        const b = a - tl, sl = Sp.flutter ? 0.35 : 1, x0 = q.l0[0] + base[0] + q.v[0] * tl * sl, z0 = q.l0[1] + base[1] + q.v[1] * tl * sl, k = Sp.roll > 0 ? 1.6 / Sp.roll : 9, f = (1 - Math.exp(-k * b)) / k, keep = Sp.roll > 0 ? 0.55 : 0.15;
        x = x0 + q.v[0] * keep * f; z = z0 + q.v[1] * keep * f; y = Math.max(0, 6 * Math.exp(-b * 10) * Math.abs(Math.sin(b * 18)) * (Sp.flutter ? 0 : 1)); rot = q.rot + q.spin * (tl + (Sp.roll > 0 ? f : 0.05));
      }
      return { x, z, y: Math.max(0, y), rot };
    }
    // the floor offset (units) of the item's middle once it has fallen (its top lands H/2 along d)
    function fallBase(it, R) { const d = R.fall.d; return [d[0] * it.H * 0.5, d[1] * it.H * 0.5]; }
    function spillCmds(S, it, R, t, G0, cmds, sw0) {
      for (const q of R.spill) {
        const p = spillAt(it, R, q, t); if (!p) continue;
        const st = stateAt(it, R, t), P3 = [G0[0] + p.x + st.off[0], G0[1] - p.y, G0[2] + p.z + st.off[1]], c = pj(S, P3), k = kAt(P3), Sp = SPILL[q.kind], r = Sp.r * k, z = Math.hypot(P3[0], P3[1], P3[2]) - 0.5;
        const rot = (p.rot * D2R), cs = Math.cos(rot), sn = Math.sin(rot), R2 = (dx, dy) => [c[0] + dx * cs - dy * sn, c[1] - r * 0.6 + dx * sn + dy * cs];
        if (q.kind === "cans") { cmds.push({ d: polyD([R2(-r * 1.3, -r * 0.8), R2(r * 1.3, -r * 0.8), R2(r * 1.3, r * 0.8), R2(-r * 1.3, r * 0.8)]), fill: q.col, sw: sw0 * 0.6, z }); cmds.push({ d: `M${P48(R2(r * 1.3, -r * 0.8))} L${P48(R2(r * 1.3, r * 0.8))}`, fill: "none", stroke: "#d9dcdf", sw: sw0 * 0.9, z: z - 0.01 }); }
        else if (q.kind === "bottles") cmds.push({ d: polyD([R2(-r * 1.6, -r * 0.62), R2(r * 0.5, -r * 0.62), R2(r * 1.0, -r * 0.28), R2(r * 1.75, -r * 0.28), R2(r * 1.75, r * 0.28), R2(r * 1.0, r * 0.28), R2(r * 0.5, r * 0.62), R2(-r * 1.6, r * 0.62)]), fill: q.col, sw: sw0 * 0.6, z, op: 0.92 });
        else if (q.kind === "papers") cmds.push({ d: polyD([R2(-r, -r * 0.35), R2(r, -r * 0.5), R2(r * 0.9, r * 0.35), R2(-r, r * 0.45)]), fill: q.col, sw: sw0 * 0.5, z });
        else if (q.kind === "boxes") cmds.push({ d: polyD([R2(-r, -r * 0.8), R2(r, -r * 0.8), R2(r, r * 0.8), R2(-r, r * 0.8)]), fill: q.col, sw: sw0 * 0.6, z });
        else if (q.kind === "tubes") cmds.push({ d: `M${P48(R2(-r, 0))} L${P48(R2(r, 0))}`, fill: "none", stroke: q.col, sw: Math.max(1.2, 2.4 * k), z });
        else cmds.push({ d: `M${q1(c[0] - r)},${q1(c[1] - r)} a${q2(r)},${q2(r)} 0 1,0 ${q2(2 * r)},0 a${q2(r)},${q2(r)} 0 1,0 ${q2(-2 * r)},0 Z`, fill: q.col, sw: sw0 * 0.6, z });
      }
    }

    // ---------------------------------------------------------------- 9. glass: cracks (lines from an impact point), the burst (shards fly + lie)
    function glassShards(it, n) {
      const r = rng(hash(`cp48gl${it.o.id || it.o.name || "g"}`)), out = [];
      const cols = Math.max(3, Math.round(Math.sqrt(n * it.W / it.H))), rows = Math.ceil(n / cols);
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const u0 = i / cols, u1 = (i + 1) / cols, v0 = j / rows, v1 = (j + 1) / rows, jit = () => (r() - 0.5) * 0.25 / cols;
        const tri = r() < 0.5 ? [[u0, v0], [u1 + jit(), v0], [u0, v1 + jit()]] : [[u1, v0], [u1, v1], [u0 + jit(), v1]];
        out.push({ tri, tri2: [[u1, v1], [u0 + jit(), v1], [u1, v0 + jit()]], v: 60 + r() * 120, sp: (r() - 0.5) * 2, vy: 20 + r() * 80, spin: (r() - 0.5) * 700, keep: r() < 0.12 });
      }
      return out;
    }

    // ---------------------------------------------------------------- 10. OBJ: the kit types + the painted cut-out
    const CMD_SW = (s) => clamp(0.9 * s, 1.1, 3.2);
    function sortMe(E, o, S) { if (!E._ad) { E._ad = true; if (o.layer !== "back") { const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; } } }
    function kitDraw(E, o, t, on, S) {
      S = S || o._stage; if (!S) return;
      sortMe(E, o, S);
      E.G.setAttribute("opacity", on ? 1 : 0);
      const R = o._cp48; if (!on || !R) return;
      const it = R.it, st = stateAt(it, R, t), G0b = g3(S, it.x, it.y), sw = CMD_SW(it.s), cmds = [];
      const X = xformOf(S, it, st, G0b);
      // z: its floor y (a fallen thing: the middle of where it lies)
      const zc = lyingZ(S, it, st, X, G0b);
      o._z = o.z ?? zc + (o.zb ?? 0);
      if (it.kind === "glass_pane") glassCmds(S, it, R, t, X, sw, cmds);
      primCmds(S, kitPrims(it, R, t, st), X, sw, cmds, 0);
      spillCmds(S, it, R, t, G0b, cmds, sw);
      if (!E.BG) { E.BG = el("g", {}, E.G); E.DG = el("g", {}, E.G); }
      pool(E, E.BG, cmds);
      puffs(E, E.DG, puffList(S, it, R, X), t);
    }
    // the sort depth: its floor point; a thing lying down sorts at the floor under the middle of where it lies
    function lyingZ(S, it, st, X, G0) { if (st.ang <= 45) return pj(S, [G0[0] + st.off[0], G0[1], G0[2] + st.off[1]])[1]; const q = X([0, it.H / 2, 0]); return pj(S, [q[0], G0[1], q[2]])[1]; }
    function puffList(S, it, R, X) {
      const out = [], s = it.s;
      if (R.fall && R.fall.at > -5) { const land = R.fall.at + R.fall.dur, p = pj(S, X([0, 0, 0])); out.push({ t: land, x: p[0], y: p[1], r: 13 * s * Math.min(1.8, it.W / 60), dur: 0.7, seed: 1 }, { t: land + 0.05, x: p[0] + R.fall.d[0] * 30 * s, y: p[1], r: 10 * s, dur: 0.6, seed: 2 }); }
      if (R.kick && !R.kick.pre) { const p = [it.x, it.y]; out.push({ t: R.kick.at, x: p[0], y: p[1], r: 7 * s, dur: 0.45, seed: 3 }); }
      if (R.burst != null && R.burst > -5) { const p = [it.x, it.y]; out.push({ t: R.burst, x: p[0], y: p[1] - it.H * s * 0.5, r: 16 * s, dur: 0.5, seed: 4, color: "#e8f2f4" }); }
      if (R.collapse && R.collapse.at > -5) out.push({ t: R.collapse.at + R.collapse.dur, x: it.x, y: it.y, r: 12 * s, dur: 0.6, seed: 5 });
      return out;
    }
    function glassCmds(S, it, R, t, X, sw, cmds) {
      const o = it.o, hw = it.W / 2, H = it.H, burst = R.burst != null && t >= R.burst;
      const UV = (u, v) => [-hw + u * it.W, H * (1 - v), 0];
      if (!burst) {
        cmds.push({ d: polyD([UV(0, 0), UV(1, 0), UV(1, 1), UV(0, 1)].map((p) => pj(S, X(p)))), fill: o.glassColor || "#cfe3ea", op: o.painted ? 0.0 : 0.28, sw: 0, stroke: "none", z: 1e6 });
        const sheen = [UV(0.12, 0.1), UV(0.3, 0.1), UV(0.1, 0.5), UV(0.04, 0.5)].map((p) => pj(S, X(p)));
        cmds.push({ d: polyD(sheen), fill: "#ffffff", op: 0.22, sw: 0, stroke: "none", z: 1e6 - 1 });
        crackCmds(S, it, R, t, X, UV, sw, cmds);
        return;
      }
      // the burst: shards fly forward (the push direction) and fall; jagged pieces stay in the frame
      const a = t - R.burst, sh = R._sh || (R._sh = glassShards(it, 14)), d = R.dirW, g = 544;
      for (const q of sh) {
        const c0 = [(q.tri[0][0] + q.tri[1][0] + q.tri[2][0]) / 3, (q.tri[0][1] + q.tri[1][1] + q.tri[2][1]) / 3];
        if (q.keep) { cmds.push({ d: polyD(q.tri.map(([u, v]) => pj(S, X(UV(u, v))))), fill: "#cfe3ea", op: 0.45, sw: sw * 0.5, z: 1e6 - 2 }); continue; }
        const h0 = H * (1 - c0[1]), tl = (q.vy + Math.sqrt(q.vy * q.vy + 2 * g * h0)) / g, b = Math.min(a, tl);
        const dx = d[0] * q.v * b + q.sp * 20 * b, dz = d[1] * q.v * b, dy = h0 + q.vy * b - 0.5 * g * b * b - h0, rot = q.spin * b * D2R;
        const ctr = UV(c0[0], c0[1]), pts = q.tri.map(([u, v]) => { const p = UV(u, v), rx = p[0] - ctr[0], ry = p[1] - ctr[1]; const lying = a > tl; return lying ? [ctr[0] + rx * Math.cos(rot) + dx, 0.4, ctr[2] + ry * 0.35 + dz] : [ctr[0] + rx * Math.cos(rot) - ry * Math.sin(rot) + dx, ctr[1] + rx * Math.sin(rot) + ry * Math.cos(rot) + dy, ctr[2] + dz]; });
        cmds.push({ d: polyD(pts.map((p) => pj(S, X(p)))), fill: "#d8ecf0", op: 0.7, sw: sw * 0.5, z: 1e6 - 3 });
      }
    }
    function crackCmds(S, it, R, t, X, UV, sw, cmds) {
      const nC = R.cracks.filter((c) => t >= c).length; if (!nC) return;
      const r = rng(hash(`cp48cr${it.o.id || it.o.name}`)), c = [0.4 + r() * 0.2, 0.45 + r() * 0.2];
      let d = "";
      for (let k = 0; k < 7 * nC; k++) { const a = r() * TAU48, L = (0.25 + r() * 0.5) * clamp((t - R.cracks[0]) / 0.15, 0, 1); let p = c, s2 = `M${P48(pj(S, X(UV(p[0], p[1]))))}`; for (let j = 1; j <= 3; j++) { const q = [c[0] + Math.cos(a + (r() - 0.5) * 0.4) * L * j / 3, c[1] + Math.sin(a + (r() - 0.5) * 0.4) * L * j / 3 * (it.W / it.H)]; s2 += ` L${P48(pj(S, X(UV(clamp(q[0], 0, 1), clamp(q[1], 0, 1)))))}`; p = q; } d += s2; }
      if (nC > 1) { for (let k = 0; k < 2; k++) { const rr = 0.12 + k * 0.1; let s2 = ""; for (let j = 0; j <= 8; j++) { const a = (j / 8) * TAU48; s2 += (j ? " L" : "M") + P48(pj(S, X(UV(clamp(c[0] + Math.cos(a) * rr, 0, 1), clamp(c[1] + Math.sin(a) * rr * (it.W / it.H), 0, 1))))); } d += s2; } }
      cmds.push({ d, fill: "none", stroke: "#f4fbfd", sw: sw * 0.7, z: 1e6 - 4 });
      cmds.push({ d, fill: "none", stroke: "#3a4a52", sw: sw * 0.35, z: 1e6 - 5, op: 0.6 });
    }
    const kitGrip = (o, t, S) => { // hands on its near face at hand height (the side facing the camera unless the presser is behind)
      S = S || o._stage; const R = o._cp48; if (!S || !R) return [o.x, o.y - 50];
      const it = R.it, st = stateAt(it, R, t), G = g3(S, it.x, it.y), X = xformOf(S, it, st, it.type === "pushable" ? vadd(G, [it.n3[0] * it.D / 2, 0, it.n3[1] * it.D / 2]) : G), h = Math.min(it.H * 0.85, 55);
      return pj(S, X([0, h, -it.D / 2]));
    };
    for (const ty of KIT) {
      if (OBJ[ty]) continue; // a type of the same name already in the engine stays as it was (none today)
      OBJ[ty] = { make: (g, o, id) => ({ G: el("g", {}, g), P: [], id: sid(id || ty) }), draw: kitDraw, gripPt: kitGrip };
    }

    // the painted cut-out: OBJ `pushable { name }` — plates_meta[plate].pushables[name] = { quad: [tl, tr, br, bl] (its front face as painted; the bottom
    // edge on the floor) | poly (its outline; quad = its box), depth? (units), kind?, mass?, fall?, spill?, glass?, twin?: "<plate painted without it>",
    // patch?: { from: [dx, dy] } | false, side?: "#colour" (its sides / back / top), fg?: ["<plates_meta fg id>"] (occluders cut from it: hidden once it moves) }
    function invBilinear(Q, x, y) { // (u, v) of a stage point in the quad TL TR BR BL (Newton)
      let u = 0.5, v = 0.5;
      for (let k = 0; k < 12; k++) {
        const P = (uu, vv) => { const a = [lerp(Q[0][0], Q[1][0], uu), lerp(Q[0][1], Q[1][1], uu)], b = [lerp(Q[3][0], Q[2][0], uu), lerp(Q[3][1], Q[2][1], uu)]; return [lerp(a[0], b[0], vv), lerp(a[1], b[1], vv)]; };
        const p = P(u, v), e = [p[0] - x, p[1] - y]; if (Math.hypot(e[0], e[1]) < 0.01) break;
        const pu = P(u + 1e-3, v), pv = P(u, v + 1e-3), J = [[(pu[0] - p[0]) / 1e-3, (pv[0] - p[0]) / 1e-3], [(pu[1] - p[1]) / 1e-3, (pv[1] - p[1]) / 1e-3]], det = J[0][0] * J[1][1] - J[0][1] * J[1][0] || 1e-9;
        u -= (J[1][1] * e[0] - J[0][1] * e[1]) / det; v -= (-J[1][0] * e[0] + J[0][0] * e[1]) / det;
      }
      return [u, v];
    }
    // the painted front face's local point for (u, v): across W, up H (each side its own measured height), on its front plane z = −D/2
    const faceLocal = (it, u, v) => [(it.flipX ? -1 : 1) * (-it.W / 2 + u * it.W), (1 - v) * lerp(it.hL, it.hR, u), -it.D / 2];
    OBJ.pushable = {
      make(g, o, id) {
        const S = o._stage; id = sid(id || "pu");
        const E = { G: el("g", {}, g), P: [], id, pieces: [] };
        if (!S) return E;
        const P = paintedMeta(S, o); if (!P) return E;
        E.Pm = P;
        const defs = el("defs", {}, E.G);
        E.backG = el("g", {}, E.G); E.texG = el("g", {}, E.G); E.frontG = el("g", {}, E.G); E.DG = el("g", {}, E.G);
        // the texture: two triangles of the front face, each a piece of the plate (affine), clipped again by the outline
        for (const k of [0, 1]) { const tp = texPiece(S, E.texG, defs, `${id}t${k}`, false); const inner = el("g", {}, null); while (tp.g.firstChild) inner.appendChild(tp.g.firstChild); tp.g.appendChild(inner); const cp = el("clipPath", { id: `${id}o${k}` }, defs); tp.opoly = el("polygon", { points: "0,0" }, cp); inner.setAttribute("clip-path", `url(#${id}o${k})`); E.pieces.push(tp); }
        // the gap it leaves on the plate: a twin painted without it (best) | a plate patch from an offset | a soft shadow patch
        E.under = el("g", { opacity: 0 }, S.back || E.G);
        const ud = el("defs", {}, E.under), out = (P.poly || P.quad).map(P48).join(" "), cpU = el("clipPath", { id: `${id}u` }, ud); el("polygon", { points: out }, cpU);
        const ug = el("g", { "clip-path": `url(#${id}u)` }, E.under);
        if (P.twin || o.twin) plateImage(S, ug, {}, P.twin || o.twin);
        else if (P.patch && P.patch.from) plateImage(S, ug, { transform: `translate(${-P.patch.from[0]},${-P.patch.from[1]})` });
        else if (P.see) { const fl = el("filter", { id: `${id}bl`, x: "-5%", y: "-5%", width: "110%", height: "110%" }, ud); el("feGaussianBlur", { stdDeviation: 10 }, fl); plateImage(S, el("g", { filter: `url(#${id}bl)` }, ug), {}); }
        else { const fl = el("filter", { id: `${id}bl`, x: "-20%", y: "-20%", width: "140%", height: "140%" }, ud); el("feGaussianBlur", { stdDeviation: 18 }, fl); plateImage(S, el("g", { filter: `url(#${id}bl)` }, ug), { transform: "translate(0,-26)" }); el("polygon", { points: out, fill: "#1d1a16", opacity: 0.38 }, ug); }
        const tint = S.shot.stage.tint; if (tint) { const r = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: tint.color || "#06142a", opacity: tint.alpha ?? 0.35 }, ug); S.fgTint.push(r); E.tintR = el("polygon", { points: "0,0", fill: tint.color || "#06142a", opacity: tint.alpha ?? 0.35 }, E.texG); S.fgTint.push(E.tintR); }
        return E;
      },
      gripPt: kitGrip,
      draw(E, o, t, on, S) {
        S = S || o._stage; if (!S || !E.Pm) return;
        sortMe(E, o, S);
        const R = o._cp48; if (!R) { E.G.setAttribute("opacity", 0); return; }
        const it = R.it, st = stateAt(it, R, t), moving = on && (st.ang > 0.05 || Math.hypot(st.off[0], st.off[1]) > 0.05 || st.spin);
        // hide the occluders cut from it once it moves; the gap shows
        if (E.fgIx === undefined) { const stg = S.shot.stage || {}, off = new Set(stg.fgOff || []), fgs = ((plateMeta(S.plate).fg || []).filter((f) => !off.has(f.id))).concat(stg.fg || []), ids = new Set(list(E.Pm.fg)); E.fgIx = fgs.map((f, k) => (ids.has(f.id) ? k : -1)).filter((k) => k >= 0); }
        for (const k of E.fgIx) if (S.fg[k]) S.fg[k].g.setAttribute("opacity", moving ? 0 : 1);
        E.under.setAttribute("opacity", moving ? 1 : 0);
        E.G.setAttribute("opacity", moving ? 1 : 0);
        if (!moving) { o._z = o.z ?? it.y; return; }
        const G0 = vadd(g3(S, it.x, it.y), [it.n3[0] * it.D / 2, 0, it.n3[1] * it.D / 2]), X = xformOf(S, it, st, G0), sw = CMD_SW(it.s);
        if (E.Pm.see) { seeCmds(S, E, it, R, st, X, G0, sw, t); o._z = o.z ?? (st.ang > 45 ? lyingZ(S, it, st, X, G0) : it.y) + (o.zb ?? 0); return; }
        // the box minus its front: flat colour, split into the faces behind / in front of the textured front
        const D = it.D, W = it.W, H = Math.max(it.hL, it.hR), side = E.Pm.side || o.side || "#3c4246";
        const hl0 = it.flipX ? it.hR : it.hL, hr0 = it.flipX ? it.hL : it.hR;
        const Lp = [[-W / 2, 0, -D / 2], [W / 2, 0, -D / 2], [W / 2, hr0, -D / 2], [-W / 2, hl0, -D / 2], [-W / 2, 0, D / 2], [W / 2, 0, D / 2], [W / 2, hr0, D / 2], [-W / 2, hl0, D / 2]].map(X);
        const ctr = Lp.reduce((m, p) => vadd(m, vmul(p, 1 / 8)), [0, 0, 0]), frontC = vmul(vadd(vadd(Lp[0], Lp[1]), vadd(Lp[2], Lp[3])), 0.25);
        let fn = vnorm(vcross(vsub(Lp[1], Lp[0]), vsub(Lp[3], Lp[0]))); if (vdot(fn, vsub(frontC, ctr)) < 0) fn = vmul(fn, -1);
        const frontVis = vdot(fn, frontC) < 0, back = [], front = [];
        for (const ix of [[5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]]) {
          const F = ix.map((k) => Lp[k]), fc = F.reduce((m, p) => vadd(m, vmul(p, 0.25)), [0, 0, 0]);
          let n = vnorm(vcross(vsub(F[1], F[0]), vsub(F[3], F[0]))); if (vdot(n, vsub(fc, ctr)) < 0) n = vmul(n, -1);
          if (vdot(n, fc) >= -1e-6) continue;
          const c = { d: polyD(F.map((p) => pj(S, p))), fill: shade(side, n[1] < -0.5 ? 0.12 : n[1] > 0.5 ? -0.3 : -0.08), sw, z: Math.hypot(fc[0], fc[1], fc[2]) };
          (Math.hypot(fc[0], fc[1], fc[2]) > Math.hypot(frontC[0], frontC[1], frontC[2]) ? back : front).push(c);
        }
        if (!E.backE) { E.backE = { P: [] }; E.frontE = { P: [] }; }
        pool(E.backE, E.backG, back); pool(E.frontE, E.frontG, front);
        // the front face: the painted pixels, mapped
        const Q = it.Q, cur = [faceLocal(it, 0, 0), faceLocal(it, 1, 0), faceLocal(it, 1, 1), faceLocal(it, 0, 1)].map((p) => pj(S, X(p)));
        const tris = [[0, 1, 3], [1, 2, 3]], outline = (E.Pm.poly || Q).map(([x, y]) => { const [u, v] = invBilinear(Q, x, y); return pj(S, X(faceLocal(it, u, v))); });
        const grow = (pts, px) => { const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]); return pts.map((p) => { const dd = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1; return [p[0] + ((p[0] - c[0]) / dd) * px, p[1] + ((p[1] - c[1]) / dd) * px]; }); };
        E.pieces.forEach((pc, k) => {
          const T = tris[k];
          pc.poly.setAttribute("points", grow(T.map((j) => cur[j]), 0.7).map(P48).join(" "));
          pc.img.setAttribute("transform", affine(T.map((j) => Q[j]), T.map((j) => cur[j])));
          pc.opoly.setAttribute("points", outline.map(P48).join(" "));
          pc.g.setAttribute("opacity", frontVis ? 1 : 0);
        });
        if (E.tintR) E.tintR.setAttribute("points", frontVis ? outline.map(P48).join(" ") : "0,0");
        // a dark outline round the moving piece (the channel's bold black figure line, thinner)
        if (!E.ol) E.ol = el("polygon", { fill: "none", stroke: INK, "stroke-linejoin": "round" }, E.frontG);
        E.ol.setAttribute("points", frontVis ? outline.map(P48).join(" ") : "0,0"); E.ol.setAttribute("stroke-width", q2(sw * 0.8));
        // glass painted on the plate: the cracks / burst over the moved face
        if (R.it.mode === "glass") { const cmds = []; glassCmds(S, { ...it, W: it.W, H }, R, t, X, sw, cmds); if (!E.glE) E.glE = { P: [] }; pool(E.glE, E.frontG, cmds); }
        const cmds2 = []; spillCmds(S, it, R, t, G0, cmds2, sw); if (!E.spE) E.spE = { P: [] }; pool(E.spE, E.frontG, cmds2);
        puffs(E, E.DG, puffList(S, it, R, X), t);
        o._z = o.z ?? (st.ang > 45 ? lyingZ(S, it, st, X, G0) : it.y) + (o.zb ?? 0);
      },
    };
    // a painted SEE-THROUGH thing (a chain-link fence, bars: `see` "mesh" | "bars", or a climbing obstacle that is see-through) cannot be cut
    // out (its picture is mostly what lies behind it): once it moves it is drawn in code — the frame (posts + top / bottom rail) and the mesh
    // diamonds or the bars over its face, in its `color` — and the gap is the plate blurred (the thin painted wires melt into what is behind)
    function seeCmds(S, E, it, R, st, X, G0, sw, t) {
      E.pieces.forEach((pc) => pc.g.setAttribute("opacity", 0)); if (E.tintR) E.tintR.setAttribute("points", "0,0"); if (E.ol) E.ol.setAttribute("points", "0,0");
      const col = E.Pm.color || it.o.color || "#6f787f", cell = E.Pm.cell || 6, P = (u, v) => X(faceLocal(it, u, v)), cmds = [];
      const tube = (a, b, w, c) => { const pa = pj(S, a), pb = pj(S, b), m = vmul(vadd(a, b), 0.5), z = Math.hypot(m[0], m[1], m[2]); cmds.push({ d: `M${P48(pa)} L${P48(pb)}`, fill: "none", stroke: INK, sw: w + 1.6, z: z + 0.02 }, { d: `M${P48(pa)} L${P48(pb)}`, fill: "none", stroke: c, sw: w, z: z + 0.01 }); };
      const k = kAt(G0), wP = Math.max(1.4, 2.2 * k * 0.6), nP = Math.max(2, Math.round(it.W / 80));
      for (let i = 0; i <= nP; i++) tube(P(i / nP, 0), P(i / nP, 1), wP, shade(col, 0.15));
      tube(P(0, 0), P(1, 0), wP * 0.8, shade(col, 0.15)); tube(P(0, 0.97), P(1, 0.97), wP * 0.7, shade(col, 0.15));
      if (E.Pm.see === "bars") { const nb = Math.max(6, Math.round(it.W / 9)); let d = ""; for (let i = 1; i < nb; i++) { const a = pj(S, P(i / nb, 0.02)), b = pj(S, P(i / nb, 0.97)); d += `M${P48(a)} L${P48(b)}`; } cmds.push({ d, fill: "none", stroke: col, sw: Math.max(1, sw * 0.9), z: 0 }); }
      else { const nu = Math.max(8, Math.round(it.W / cell / 2.2)), nv = Math.max(6, Math.round(Math.max(it.hL, it.hR) / cell / 2.2)); let d = ""; for (let i = -nv; i <= nu; i++) { const a = [i / nu, 0], b = [(i + nv) / nu, 1]; const c0 = Math.max(0, -a[0] / (b[0] - a[0])), c1 = Math.min(1, (1 - a[0]) / (b[0] - a[0])); if (c1 <= c0) continue; const A = [a[0] + (b[0] - a[0]) * c0, c0], B = [a[0] + (b[0] - a[0]) * c1, c1]; d += `M${P48(pj(S, P(A[0], 0.03 + 0.94 * A[1])))} L${P48(pj(S, P(B[0], 0.03 + 0.94 * B[1])))}`; d += `M${P48(pj(S, P(1 - A[0], 0.03 + 0.94 * A[1])))} L${P48(pj(S, P(1 - B[0], 0.03 + 0.94 * B[1])))}`; } cmds.push({ d, fill: "none", stroke: col, sw: Math.max(0.7, sw * 0.45), z: 0, op: 0.85 }); }
      if (!E.seeE) E.seeE = { P: [] }; pool(E.seeE, E.frontG, cmds);
      if (!E.backE) { E.backE = { P: [] }; E.frontE = { P: [] }; } pool(E.backE, E.backG, []); pool(E.frontE, E.frontG, []);
      puffs(E, E.DG, puffList(S, it, R, X), t);
    }
    // a painted glass pane does not tip: its cut-out stays put; the cracks / burst draw over it (`moving` stays false → draw the cracks on the plate)
    { const d0 = OBJ.pushable.draw; OBJ.pushable.draw = (E, o, t, on, S) => {
      S = S || o._stage; const R = o._cp48;
      if (!R || R.it.mode !== "glass" || !E.Pm) return d0(E, o, t, on, S);
      sortMe(E, o, S); E.G.setAttribute("opacity", on ? 1 : 0); E.under.setAttribute("opacity", on && R.burst != null && t >= R.burst && (E.Pm.twin || o.twin) ? 1 : 0);
      E.pieces.forEach((p) => p.g.setAttribute("opacity", 0));
      const it = R.it, H = Math.max(it.hL, it.hR), G0 = vadd(g3(S, it.x, it.y), [it.n3[0] * it.D / 2, 0, it.n3[1] * it.D / 2]), X = xformOf(S, it, { ang: 0, d: [0, 1], off: [0, 0], spin: 0, lift: 0 }, G0), sw = CMD_SW(it.s), cmds = [];
      glassCmds(S, { ...it, H, o: { ...o, painted: true } }, R, t, X, sw, cmds); if (!E.glE) E.glE = { P: [] }; pool(E.glE, E.frontG, cmds);
      puffs(E, E.DG, puffList(S, it, R, X), t); o._z = o.z ?? it.y + 2;
    }; }

    // ---------------------------------------------------------------- 11. furniture / crush_rail with `pushable`: their own drawing, driven through their keys
    if (OBJ.furniture) { const f0 = OBJ.furniture.draw; OBJ.furniture.draw = (E, o, t, on, S) => {
      const R = o._cp48; if (!R) return f0(E, o, t, on, S);
      const keep = { push: o.push, shake: o.shake, skid: o.skid };
      try {
        const it = R.it, d = R.dirW, fwd = pj(S || o._stage, [0, 0, 1]); void fwd;
        // push: the screen direction of its skid; shake: the wobble; skid: kick / slide distance in px
        const scr = (S2) => { const a = g3(S2, o.x, o.y), b = [a[0] + d[0] * 10, a[1], a[2] + d[1] * 10], pa = pj(S2, a), pb = pj(S2, b); return [pb[0] - pa[0], pb[1] - pa[1]]; };
        const S2 = S || o._stage, sv = scr(S2);
        o.push = sv;
        const st = stateAt(it, R, t), dist = Math.hypot(st.off[0], st.off[1]) * it.s;
        o.skid = [[0, dist]];
        const w = R.wob[clamp(Math.floor(t / DT), 0, R.pr.N - 1)]; o.shake = [...(keep.shake || []), ...(w > 0.3 ? [[t - 0.01, 0.05, w * 0.9]] : [])];
        return f0(E, o, t, on, S);
      } finally { o.push = keep.push; o.shake = keep.shake; o.skid = keep.skid; }
    }; }
    if (OBJ.crush_rail) { const c0 = OBJ.crush_rail.draw; OBJ.crush_rail.draw = (E, o, t, on, S) => {
      const R = o._cp48; if (!R || o.buckle) return c0(E, o, t, on, S);
      const keep = { buckle: o.buckle, push: o.push };
      try {
        const i = clamp(Math.floor(t / DT), 0, R.pr.N - 1), n = R.pr.n[i] / (R.it.M.base + 2);
        o.push = keep.push || [[0, Math.min(1, n)], [t, Math.min(1, n)]];
        if (R.buckle) o.buckle = [[R.buckle.at, 0], [R.buckle.at + R.buckle.dur, 1]];
        return c0(E, o, t, on, S);
      } finally { o.buckle = keep.buckle; o.push = keep.push; }
    }; }
    // the older types with `pushable`: their own keys from the timeline (each restored after the draw)
    const wrapKeys = (ty, keysOf) => { if (!OBJ[ty]) return; const d0 = OBJ[ty].draw; OBJ[ty].draw = (E, o, t, on, S) => {
      const R = o._cp48; if (!R) return d0(E, o, t, on, S);
      const set = keysOf(R, o, t, S || o._stage), keep = {}; for (const k of Object.keys(set)) keep[k] = o[k];
      try { Object.assign(o, set); return d0(E, o, t, on, S); } finally { Object.assign(o, keep); }
    }; };
    const nowN = (R, t) => R.pr.n[clamp(Math.floor(t / DT), 0, R.pr.N - 1)];
    // E020 barrier: lean (deg, + toward the camera) + push (the judder 0..1)
    wrapKeys("barrier", (R, o, t) => { if (R.clDriven) return {}; const st = stateAt(R.it, R, t), sg = st.d[1] < 0 ? 1 : -1, out = {}; if (o.lean == null) out.lean = [[0, sg * st.ang]]; if (o.push == null) out.push = [[0, clamp(nowN(R, t) / (R.it.M.base + 3), 0, 1)]]; return out; });
    // E020 fence (the climbing pass also wraps it: its bulge adds on top of these): lean 0..1 (55°) from the wobble, fall [[t0, 0], [t1, 1]], dir
    wrapKeys("fence", (R, o, t) => { if (R.clDriven) return {}; const out = {}, d = R.fall ? R.fall.d : R.dirW; if (o.dir == null) out.dir = d[1] < 0 ? 1 : -1; if (o.fall == null && R.fall) out.fall = [[R.fall.at, 0], [R.fall.at + R.fall.dur, 1]]; if (o.lean == null) { const w = R.wob[clamp(Math.floor(t / DT), 0, R.pr.N - 1)]; out.lean = [[0, clamp((w / 55) * (0.6 + 0.4 * Math.sin(t * 5.3)), 0, 1)]]; } return out; });
    // E020 shelf: tilt 0..1 (+ dir: the way it falls on screen in side view)
    wrapKeys("shelf", (R, o, t) => { const st = stateAt(R.it, R, t), out = {}; if (o.tilt == null) out.tilt = [[0, clamp(st.ang / 90, 0, 1)]]; if (o.dir == null && Math.abs(st.d[0]) > 0.2) out.dir = st.d[0] > 0 ? 1 : -1; return out; });
    // E019 tent: sag (a collapse) + shake (the wobble)
    wrapKeys("tent", (R, o, t) => { const C = R.collapse, out = {}; if (o.sag == null) out.sag = [[0, C && t >= C.at ? clamp((t - C.at) / C.dur, 0, 1) : 0]]; const w = R.wob[clamp(Math.floor(t / DT), 0, R.pr.N - 1)]; if (w > 0.4) out.shake = [...(o.shake || []), [t - 0.02, 0.1]]; return out; });
    // E030 scaffold and any other type: a flat card about its foot — rotated on screen (falling left / right), squashed (toward / away)
    function cardTip(E, o, t, S) {
      const R = o._cp48; if (!R || ["furniture", "crush_rail", "barrier", "fence", "shelf", "tent"].includes(o.type) || KIT.has(o.type) || o.type === "pushable") return;
      const ob = S.objs.find((x) => x.o === o); if (!ob || !ob.g) return;
      const it = R.it, st = stateAt(it, R, t), side = Math.abs(st.d[0]) >= 0.5, s = it.s, foot = [it.x + (side ? Math.sign(st.d[0]) * it.W / 2 * s : 0), it.y];
      const ox = (st.off[0]) * s, oy = (st.off[1]) * s * 0.35;
      const tr = side ? `translate(${q1(ox)},${q1(oy)}) rotate(${q2(Math.sign(st.d[0]) * st.ang)} ${q1(foot[0])} ${q1(foot[1])})` : `translate(${q1(ox)},${q1(oy)}) translate(0,${q1(foot[1])}) scale(1,${q3(Math.max(0.08, Math.cos(st.ang * D2R)))}) translate(0,${q1(-foot[1])})`;
      if (st.ang > 0.01 || ox || oy) ob.g.setAttribute("transform", tr); else ob.g.removeAttribute("transform");
    }
    HOOKS.onFrame && HOOKS.onFrame("crowdpush48_card", (S, t) => { if (!S._cp48items) return; for (const x of S._cp48items) cardTip(null, x.it.o, t, S); }, 6);
    // furniture `pushable`: the topple via its own key (_top46: front / back / left / right of ITS sides)
    // an engine-drawn fence / barrier with `pushable`, when the climbing pass is in the engine: ITS response decides (H2Stage.CLIMB, guide/
    // climbing.md "The response"): our count goes in as its `pressure` keys (0..1: the net push over hold + 4), its pressers add theirs,
    // its give (0.85 held 0.8 s) finds the fall; a shove / topple / vehicle / give_at of ours = its hidden `_clFall` keys. Its wrapped draw
    // bulges, judders and drops the fence; we only read the result back (crowds held / released, events). The plan's own keys are restored
    // at every mount (hidden copy), so a re-mount never takes ours for the plan's.
    const CL_KEYS = ["pressure", "dir"];
    function climbRestore(S) {
      for (const ob of S.objs) { const o = ob.o, own = o && o._cp48own; if (!own) continue; for (const k of CL_KEYS) { if (own[k] === undefined) delete o[k]; else o[k] = own[k]; } delete o._clFall; delete o._clResp; }
    }
    function climbDrive(S, it, R) {
      const CL = window.H2Stage && window.H2Stage.CLIMB, o = it.o;
      if (!CL || !CL.fenceState || !(it.type === "fence" || it.type === "barrier") || !o.from || it.down0) return false;
      if (!o._cp48own) hid(o, "_cp48own", Object.fromEntries(CL_KEYS.map((k) => [k, o[k]])));
      const N = R.pr.N, keys = [];
      for (let i = 0; i < N; i += 3) keys.push([+(i * DT).toFixed(3), +clamp(R.pr.net[i] / (it.M.base + 4), 0, 1.2).toFixed(3)]);
      const ours = R.cause && R.cause.kind !== "press" && R.fall ? R.fall : null, d = ours ? ours.d : fallDir(it, it.fall ? dirWord(S, it, it.fall) : R.dirW);
      if (o.pressure == null) o.pressure = keys;
      if (o.dir == null) o.dir = d[1] < 0 ? 1 : -1;
      if (ours && !(Array.isArray(o.fall) && o.fall.length)) hid(o, "_clFall", [[ours.at, 0], [ours.at + ours.dur, 1]]);
      delete o._clResp;
      let st = null; try { st = CL.fenceState(o, 0); } catch (e) { st = null; }
      if (!st) return false;
      const fd = Array.isArray(st.fallKeys) && st.fallKeys.length > 1 ? st.fallKeys[st.fallKeys.length - 1][0] - st.fallKeys[0][0] : 0.7;
      R.kick = null;
      if (st.fallT == null) { R.fall = null; R.give = null; R.cause = null; }
      else { R.fall = { at: st.fallT, dur: fd, d: o.dir === 1 ? [0, -1] : [0, 1], ang: 90 }; R.give = st.fallT; R.cause = ours ? R.cause : { kind: "press" }; if (!it.thin) R.fall.d = fallDir(it, R.fall.d); else R.fall.d = (it.n3[1] >= 0) === (o.dir !== 1) ? it.n3.slice() : [-it.n3[0], -it.n3[1]]; }
      R.clDriven = true;
      S._cp48ev = (S._cp48ev || []).filter((e) => e.obj !== (o.id || it.kind)); eventsOf(S, it, R);
      return true;
    }
    function furnTopple(it, R) {
      if (!R.fall || it.o.topple) return;
      const yaw = (it.o.yaw ?? 0) * D2R, d = R.fall.d, fx = d[0] * Math.cos(yaw) - d[1] * Math.sin(yaw), fz = d[0] * Math.sin(yaw) + d[1] * Math.cos(yaw);
      const dir = Math.abs(fz) >= Math.abs(fx) ? (fz < 0 ? "front" : "back") : fx < 0 ? "left" : "right";
      hid(it.o, "_top46", { at: R.fall.at, dur: R.fall.dur, dir }); R.fallD = R.fall.d;
      R.fall = null; // drawn by the furniture itself
    }

    // ---------------------------------------------------------------- 12. crowds held at a standing pushable, flooding on after the give
    // per member: { it, R, i0 (reach sample), a (along the face), s0 (side), stack (back offset, units), free (shot t), stumble? { t, D, style }, hop? }
    function holdPlan(S, items) {
      const tracks = crowdTracks(S), plans = new Map();
      for (const T of tracks) {
        if (T.animal) continue;
        const C = T.C, recs = [];
        for (const M of T.M) {
          let best = null;
          for (const { it, R } of items) {
            if (it.mass === "light" || it.mode === "roll" || it.mode === "kick") continue;
            const tch = R.pr.touches.find((q) => q.tag.crowd === T.ci && q.tag.mi === M.mi); if (!tch) continue;
            const standing = R.give == null || tch.t < (R.give ?? 1e9) - 1e-6; if (it.down0) continue;
            if (!standing) continue;
            if (!best || tch.t < best.t) best = { it, R, t: tch.t, i0: tch.i, a: clamp(tch.a, -it.hl + 3, it.hl - 3), s0: tch.s0 };
          }
          if (best) recs[M.mi] = best;
        }
        // stacking: a later arrival near an earlier one stands a little further back
        const byObj = new Map(); recs.forEach((r, mi) => { if (r) { const L = byObj.get(r.it) || []; L.push({ r, mi }); byObj.set(r.it, L); } });
        for (const L of byObj.values()) { L.sort((p, q) => p.r.t - q.r.t); L.forEach((p, j) => { let k = 0; for (let i = 0; i < j; i++) if (Math.abs(L[i].r.a - p.r.a) < 14) k++; p.r.stack = k * 11 + (rnd(p.mi, "st") - 0.5) * 3; p.r.rank = k; }); }
        // the free time + the stumble / hop over the fallen thing
        recs.forEach((r, mi) => {
          if (!r) return;
          const { it, R } = r;
          r.free = R.burst != null ? R.burst + 0.15 : R.fall ? R.fall.at + R.fall.dur * 0.6 : R.collapse ? R.collapse.at + 0.4 : R.buckle ? R.buckle.at + 0.35 : R.give != null && it.mode !== "slide" ? R.give + 0.3 : null;
          if (r.free != null && r.free < r.t) r.free = r.t;
          const p = it.stumble ?? (it.mode === "glass" ? 0.15 : it.mass === "heavy" ? 0.4 : 0.3), pr = rnd(`${T.ci}:${mi}:${it.o.id || it.o.name}`, "sb");
          if (r.free != null && R.fall && pr < p * (r.rank === 0 ? 1.4 : 0.8)) r.stumble = { t: r.free + 0.05 + rnd(mi, "sd") * 0.3, D: pr < p * 0.5 ? 2.2 : 0.9, style: pr < p * 0.5 ? "fwd" : "lurch" };
        });
        plans.set(T.ci, recs);
      }
      return plans;
    }
    // the floor point of a held member at t (the hold point, shifted with the thing's skid)
    function heldXY(S, r, t) {
      const st = stateAt(r.it, r.R, Math.min(t, r.free ?? t)), off = r.it.mode === "slide" ? st.off : [0, 0];
      const b = r.s0 * (r.it.hd + 8 + (r.stack || 0));
      const X = r.it.C3[0] + r.it.u3[0] * r.a + r.it.n3[0] * b + off[0], Z = r.it.C3[1] + r.it.u3[1] * r.a + r.it.n3[1] * b + off[1];
      return fromFloor(S, X, Z, r.it.Y);
    }
    // the pressing pose (lean in, hands on its top / face, a jostle)
    function pressPose(z, m, t, r, ms, faceSign) {
      const w = Math.sin(t * (5 + 2 * ((m.ph * 3) % 1)) + m.ph * 5), rank = r.rank || 0, h = clamp(r.it.H - 6, 30, 62);
      if (rank > 0) return { lean: 12 + 4 * w, ht: 4 + 3 * w, bob: 1, legs: [{ ik: [12, 0] }, { ik: [-16, 0] }], arms: [{ ik: [26 + 2 * w, -60], elbow: "down" }, { ik: [22, -66 - 3 * w], elbow: "down" }] };
      const reach = 18 + (r.it.hd > 12 ? 4 : 0);
      return { lean: (z ? 20 : 14) + 5 * w, ht: z ? 8 + 6 * Math.max(0, w) : 4, bob: 2, legs: [{ ik: [14, 0] }, { ik: [-18, 0] }], arms: [{ ik: [reach + 3 * w, -h - 2 * w], elbow: "down" }, { ik: [reach + 6, -h + 4 + 3 * w], elbow: "down" }] };
    }
    function installHooks(S, items) {
      const plans = holdPlan(S, items);
      S.crowds.forEach((cw, ci) => {
        const C = cw.C, recs = plans.get(ci); if (!recs || !recs.some(Boolean)) return;
        const members = cw.m, prev = C._e25 && C._e25.__cp48 ? C._e25.__prev : C._e25;
        const kills = C.kill ? crowdKills(C, members) : null;
        const fn = (C2, m, mi, tz, plate, z) => {
          const r = recs[mi]; if (!r) return prev ? prev(C2, m, mi, tz, plate, z) : null;
          const t = tz; // crowds with `freeze` keep their own clock (approximation: holds read the crowd clock as shot time)
          const K = kills && kills[mi];
          const where = (tt) => {
            if (tt < r.t) { const st = crowdState(C, m, tt); return { x: st.x, y: st.y, mode: "walk" }; }
            if (r.free == null || tt < r.free) { const p = heldXY(S, r, tt); return { x: p[0], y: p[1], mode: "held" }; }
            const delay = r.free - r.t, st = crowdState(C, m, tt - delay); return { x: st.x, y: st.y, mode: "free" };
          };
          if (K && t >= K.t && K.t >= r.t) { // put down while held / after: drawn here where it really was
            const p = where(K.t), J0 = joints(z ? POSE.z_stand() : POSE.stand()), ms = scaleAt(plate, p.y, p.x, C.ground) * (C.scale || 1), tau = t - K.t;
            const J = downJ(K.style, tau, J0, K.dur), f0 = faceAt(r, m, p);
            m.cy = p.y; draw(m.F, { x: p.x, y: p.y, s: ms, face: f0, joints: J, expr: z ? "zombie" : "worried", exprOver: downExpr(tau, K.dur), t, noShadow: false }); bodyPuff(m.F, J, tau, K.fx);
            return true;
          }
          if (t < r.t || (K && K.t < r.t && t >= K.t)) return prev ? prev(C2, m, mi, tz, plate, z) : null;
          if (r.free == null || t < r.free) {
            const p = heldXY(S, r, t), ms = scaleAt(plate, p[1], p[0], C.ground) * (C.scale || 1), f0 = faceAt(r, m, { x: p[0], y: p[1] });
            m.cy = p[1]; draw(m.F, { x: p[0], y: p[1], s: ms, face: f0, pose: pressPose(z, m, t, r, ms, f0), expr: z ? "zombie" : "worried", t, noShadow: false });
            if (m.F._puff) bodyPuff(m.F, null, -1, false);
            return true;
          }
          // free: the clock shifted by the hold; the offset from the hold point blends out
          const delay = r.free - r.t, tz2 = t - delay, st0 = crowdState(C, m, r.t), hp = r.free0 ? [st0.x, st0.y] : heldXY(S, r, r.free), ox = hp[0] - st0.x, oy = hp[1] - st0.y, bl = 1 - smooth(clamp((t - r.free) / 0.45, 0, 1));
          if (r.stumble && t >= r.stumble.t) {
            const sb = r.stumble, tau = t - sb.t;
            if (tau < sb.D) { const st = crowdState(C, m, sb.t - delay), x = st.x + ox * (1 - smooth(clamp((sb.t - r.free) / 0.45, 0, 1))), y = st.y + oy * (1 - smooth(clamp((sb.t - r.free) / 0.45, 0, 1))), ms = scaleAt(plate, y, x, C.ground) * (C.scale || 1), f0 = st.dir || m.face;
              const J = stumbleJ(sb, tau, z); m.cy = y; draw(m.F, { x: x + f0 * 10 * ms * smooth(clamp(tau / 0.3, 0, 1)), y, s: ms, face: f0, joints: J, expr: z ? "zombie" : "worried", t, noShadow: false }); bodyPuff(m.F, J, tau, sb.style === "fwd"); return true; }
            const r2 = prev ? prev(C2, m, mi, tz2 - sb.D, plate, z) : null; if (r2 === true) return true;
            return { tz: (r2 ? r2.tz : tz2 - sb.D), dx: (r2 ? r2.dx : 0) + 10 * ((crowdState(C, m, sb.t - delay).dir || m.face)) * scaleAt(plate, st0.y, st0.x, C.ground), dy: (r2 ? r2.dy : 0) - hopAt(S, r, C, m, tz2 - sb.D, plate) };
          }
          const r2 = prev ? prev(C2, m, mi, tz2, plate, z) : null; if (r2 === true) return true;
          return { tz: r2 ? r2.tz : tz2, dx: (r2 ? r2.dx : 0) + ox * bl, dy: (r2 ? r2.dy : 0) + oy * bl - hopAt(S, r, C, m, tz2, plate) };
        };
        fn.__cp48 = true; fn.__prev = prev; C._e25 = fn;
      });
      return plans;
    }
    function faceAt(r, m, p) { const d = r.s0 > 0 ? -1 : 1, nx = r.it.n3[0]; return Math.abs(nx) > 0.25 ? (nx * -r.s0 > 0 ? 1 : -1) : (m.face || d); }
    // stepping over the fallen thing: a lift while the member is over its lying footprint
    function hopAt(S, r, C, m, tz, plate) {
      const R = r.R, it = r.it; if (!R.fall && !R.collapse) return 0;
      const st = crowdState(C, m, tz), f = toFloor(S, st.x, st.y), base = R.fall ? fallBase(it, R) : [0, 0], so = stateAt(it, R, tz + (r.free - r.t));
      const dx = f[0] - (it.C3[0] + base[0] + so.off[0]), dz = f[1] - (it.C3[1] + base[1] + so.off[1]), d = R.fall ? R.fall.d : [0, 1], along = dx * d[0] + dz * d[1], across = dx * -d[1] + dz * d[0];
      const halfL = it.H / 2 + 6, halfW = (it.thin ? it.W : Math.max(it.W, it.D)) / 2 + 4; if (Math.abs(along) > halfL || Math.abs(across) > halfW) return 0;
      const u = 1 - Math.abs(along) / halfL, lie = Math.min(28, it.thin ? it.D : Math.min(it.W, it.D)) * 0.7;
      return Math.sin(clamp(u, 0, 1) * Math.PI / 2) * lie * scaleAt(plate, st.y, st.x, C.ground) * (C.scale || 1);
    }
    function stumbleJ(sb, tau, z) {
      const Z = joints(z ? POSE.z_stand() : POSE.stand());
      if (sb.style === "lurch") { // onto a knee and a hand, straight back up
        const K = joints({ lean: 34, bob: 26, ht: 18, legs: [{ ik: [16, 0], bend: "up" }, { ik: [-20, -1], bend: "fwd" }], arms: [{ ik: [26, -4], elbow: "down" }, { ik: [18, -30], elbow: "down" }] });
        return tau < 0.35 ? blendJ(Z, K, smooth(tau / 0.35)) : blendJ(K, Z, smooth(clamp((tau - 0.35) / 0.55, 0, 1)));
      }
      if (tau < 0.8) return downJ("fwd", tau, Z, 0.8);
      const v = clamp((tau - 0.8) / (sb.D - 0.8), 0, 1), A0 = joints(POSE.lie_front()), B = joints(POSE.crawl ? POSE.crawl() : POSE.kneel()), Cc = joints(POSE.kneel());
      return v < 0.35 ? blendJ(A0, B, smooth(v / 0.35)) : v < 0.7 ? blendJ(B, Cc, smooth((v - 0.35) / 0.35)) : blendJ(Cc, Z, smooth((v - 0.7) / 0.3));
    }

    // ---------------------------------------------------------------- 13. actor steps: press / shove_obj / topple → poses + grips; knock-downs of the dead under a fall
    const put = (A, ...q) => { A.do = [...(A.do || []), ...q].sort((a, b) => a.t - b.t); };
    function actorSteps(S, byId) {
      for (const A of S.list || []) {
        const add = [];
        for (const q of A.do || []) {
          if (!q || q._cp48) continue;
          const t = +q.t || 0;
          if (q.press && typeof q.press === "object" && byId.has(q.press.obj)) {
            add.push({ t, pose: q.press.pose || "push_hold46", blend: 0.25, _cp48: 1 }, { t, grip: { obj: q.press.obj, hand: "both" }, _cp48: 1 });
            if (q.press.until != null || q.press.dur != null) add.push({ t: q.press.until ?? t + q.press.dur, grip: null, _cp48: 1 }, { t: q.press.until ?? t + q.press.dur, pose: q.press.after || "stand", blend: 0.3, _cp48: 1 });
          }
          if (q.shove_obj && typeof q.shove_obj === "object" && byId.has(q.shove_obj.obj)) {
            const kick = !!q.shove_obj.kick;
            add.push({ t: t - (kick ? 0.28 : 0.22), pose: kick ? "front_kick_load" : "push_hold46", blend: 0.15, _cp48: 1 }, { t, pose: kick ? "push_kick" : "shove", blend: 0.08, _cp48: 1 }, { t: t + 0.55, pose: q.shove_obj.after || "stand", blend: 0.3, _cp48: 1 });
          }
          if (q.topple && typeof q.topple === "object" && byId.has(q.topple.obj)) {
            add.push({ t: t - 0.15, pose: "push_hold46", blend: 0.2, _cp48: 1 }, { t: t - 0.15, grip: { obj: q.topple.obj, hand: "both" }, _cp48: 1 }, { t: t + 0.3, pose: "shove", blend: 0.1, _cp48: 1 }, { t: t + 0.34, grip: null, _cp48: 1 }, { t: t + 0.9, pose: q.topple.after || "stand", blend: 0.3, _cp48: 1 });
          }
        }
        if (add.length) put(A, ...add);
      }
    }
    // the dead (actors) where a thing lands: knocked onto their backside (alive), up again — never killed by it
    function knockActors(S, it, R) {
      if (!R.fall || R.fall.at < 0) return;
      const land = R.fall.at + R.fall.dur * 0.7, base = fallBase(it, R), d = R.fall.d, cx = it.C3[0] + base[0], cz = it.C3[1] + base[1], halfL = it.H / 2 + 6, halfW = (it.thin ? it.W : Math.max(it.W, it.D)) / 2 + 6;
      for (const A of S.list || []) {
        if (!/zombie|^z/.test(String((A.spec && A.spec.kind) || A.who || ""))) continue;
        let p = null; try { p = posBefore(A, land); } catch (e) { p = null; } if (!p) continue;
        const f = toFloor(S, p[0], p[1]), dx = f[0] - cx, dz = f[1] - cz, along = dx * d[0] + dz * d[1], across = dx * -d[1] + dz * d[0];
        if (Math.abs(along) > halfL || Math.abs(across) > halfW) continue;
        if ((A.do || []).some((q) => q && (q.down || q.kill) && Math.abs((+q.t || 0) - land) < 2.2)) continue;
        put(A, { t: land, down: { style: "sit", dur: 0.6, alive: true }, _cp48: 1 }, { t: land + 1.5, rise: { dur: 1.1 }, _cp48: 1 }, { t: land + 1.5, pose: "z_stand", blend: 0.3, _cp48: 1 });
        R.knocked = (R.knocked || 0) + 1;
      }
    }
    // crowd members (not held) where a shoved / kicked thing lands: knocked (the tank pass's member events when present, else our own hook)
    function knockMembers(S, it, R, plans) {
      if (!R.fall || R.fall.at < 0 || !R.cause || !/shove|kick|topple|vehicle/.test(R.cause.kind)) return;
      const land = R.fall.at + R.fall.dur * 0.7, base = fallBase(it, R), d = R.fall.d, cx = it.C3[0] + base[0], cz = it.C3[1] + base[1], halfL = it.H / 2 + 8, halfW = (it.thin ? it.W : Math.max(it.W, it.D)) / 2 + 8;
      S.crowds.forEach((cw, ci) => {
        const C = cw.C; if (C.kind === "animal") return;
        const recs = (plans.get(ci) || []);
        cw.m.forEach((m, mi) => {
          const r = recs[mi]; let st;
          if (r && r.t <= land && (r.free == null || land < r.free)) { const p = heldXY(S, r, land); st = { x: p[0], y: p[1] }; } else if (!r) st = crowdState(C, m, land); else return;
          const f = toFloor(S, st.x, st.y), dx = f[0] - cx, dz = f[1] - cz, along = dx * d[0] + dz * d[1], across = dx * -d[1] + dz * d[0];
          if (Math.abs(along) > halfL || Math.abs(across) > halfW) return;
          const rec = r || (recs[mi] = { it, R, t: land, a: 0, s0: 1, stack: 0, free: land, held: false });
          rec.knock = { t: land, D: 2.3 + rnd(mi, "kd") * 0.6 }; if (r && r.t <= land) { rec.free = land; rec.stumble = { t: land, D: rec.knock.D, style: "fwd" }; } else { rec.t = land; rec.free = land; rec.stumble = { t: land, D: rec.knock.D, style: "fwd" }; rec.free0 = true; }
          R.knocked = (R.knocked || 0) + 1;
        });
        plans.set(ci, recs);
      });
    }

    // ---------------------------------------------------------------- 14. events (foley) + the report (push-check)
    function eventsOf(S, it, R) {
      const mat = it.mat, x = it.x, y = it.y, add = (t, kind, extra) => { if (t != null && t >= 0) evAdd(S, { t: Math.round(t * 1000) / 1000, kind, mat, obj: it.o.id || it.o.name || it.kind, kindOf: it.kind, x, y, ...(extra || {}) }); };
      if (R.firstWob != null && !it.down0) add(R.firstWob, "wobble");
      if (it.mode === "slide") { const i = R.skid.findIndex((v) => v > 2); if (i >= 0) add(i * DT, "scrape"); }
      if (R.kick && !R.kick.pre && R.kick.at >= 0) add(R.kick.at, it.mode === "kick" || it.mass === "light" ? "kick" : "shoved");
      if (R.roll) add(R.roll.at, "cart");
      if (R.fall && R.fall.at >= 0) { if (it.mass !== "light") add(R.fall.at, "tip"); if (/crowd_barrier|shelf|furniture|barrier/.test(it.kind)) add(R.give, "scrape"); add(R.fall.at + R.fall.dur, "land", { big: it.mass === "heavy" || /shelf|scaffold/.test(it.kind) }); }
      for (const c of R.cracks) add(c, "crack");
      if (R.burst != null && R.burst >= 0) add(R.burst, "burst");
      if (R.collapse && R.collapse.at >= 0) add(R.collapse.at, "collapse");
      if (R.buckle) add(R.buckle.at, "buckle");
      if (R.spill.length) { const t0 = Math.min(...R.spill.map((q) => q.at)); add(t0 + 0.35, "spill", { spill: it.spill }); }
      if (R.cause && R.cause.kind === "vehicle") add(R.give, "vehicle_hit");
    }
    function reportOf(S, items) {
      const T = S.shotDur || 6;
      return items.map(({ it, R }) => ({ end: (() => { const st = stateAt(it, R, T), ft = it.o._top46 && it.o._top46.at + (it.o._top46.dur || 0.7) <= T; return { ang: ft ? 90 : +st.ang.toFixed(1), d: (ft && R.fallD ? R.fallD : st.d).map((v) => +v.toFixed(3)), off: st.off.map((v) => +v.toFixed(1)), spin: +st.spin.toFixed(1), burst: R.burst != null && R.burst <= T, collapse: !!(R.collapse && R.collapse.at <= T) }; })(), obj: it.o.id || it.o.name || null, name: it.o.name || null, type: it.type, kind: it.kind, mass: it.mass, mode: it.mode, down0: it.down0, pin: it.pin, give: R.give, fell: !!(R.fall || R.burst != null || R.collapse || (R.kick && R.kick.tumble) || it.o._top46), fallAt: R.fall ? R.fall.at : R.burst ?? (R.collapse ? R.collapse.at : null), cause: R.cause ? R.cause.kind : null, heavyOne: !!(R.cause && R.cause.heavyOne), maxPress: Math.round(R.by.max * 10) / 10, crowdTouches: R.by.crowd, actorTouches: [...R.by.actors], knocked: R.knocked || 0, x: it.x, y: it.y }));
    }

    // ---------------------------------------------------------------- 15. mount: implicit plates_meta pushables (motion 48), resolve, hold, steps
    function mountPost(S) {
      // motion 48: every pushable measured on the plate is live without being named
      const meta = (plateMeta(S.plate) || {}).pushables;
      if (S.m48 && meta) {
        const named = new Set(S.objs.filter((ob) => ob.o && ob.o.type === "pushable").map((ob) => ob.o.name)), off = new Set(list((S.shot.stage || {}).pushOff));
        for (const name of Object.keys(meta)) { if (named.has(name) || off.has(name)) continue; const o = { type: "pushable", name, id: name, _auto48: true }; o._stage = S; const g = el("g", {}, null); S.objs.push({ o, g, E: OBJ.pushable.make(g, o, `${sid(S.shot.id)}cp48_${S.objs.length}`), sortable: true }); }
      }
      const items = [];
      for (const ob of S.objs) {
        const o = ob.o; if (!o || !(o.type === "pushable" || KIT.has(o.type) || o.pushable)) continue;
        if (o.id == null && o.type !== "pushable") hid(o, "id", `${o.type}_${S.objs.indexOf(ob)}`);
        const it = itemOf(S, ob); if (!it) continue;
        items.push({ it, ob });
      }
      for (const x of obstacleItems(S, false)) items.push(x);
      if (!items.length) return;
      const byId = new Set(items.map((x) => x.it.o.id).filter(Boolean));
      actorSteps(S, byId);
      climbRestore(S);
      for (const x of items) { x.R = respond(S, x.it); hid(x.it.o, "_cp48", x.R); if (x.it.type === "furniture") furnTopple(x.it, x.R); else climbDrive(S, x.it, x.R); }
      const plans = installHooks(S, items);
      for (const x of items) { knockActors(S, x.it, x.R); knockMembers(S, x.it, x.R, plans); }
      // knocked members of crowds that had no hold record yet: install the hook for them too
      S.crowds.forEach((cw, ci) => { const recs = plans.get(ci); if (recs && recs.some((r) => r && r.free0) && !(cw.C._e25 && cw.C._e25.__cp48)) installOne(S, cw, recs); });
      // big falls shake the camera a little (never a blow): heavy / scaffold / shelf landings
      const st = S.shot.stage;
      for (const x of items) { const R = x.R; if (!R.fall || R.fall.at < 0 || !(x.it.mass === "heavy" || /shelf|scaffold/.test(x.it.kind))) continue; const T = R.fall.at + R.fall.dur, fx = st.fx || {}; if (!(fx.shake || []).some((q) => Math.abs(q[0] - T) < 0.35)) st.fx = { ...fx, shake: [...(fx.shake || []), [T, 0.4, /scaffold/.test(x.it.kind) ? 5 : 3]] }; }
      hid(S, "_cp48items", items);
    }
    // the climbing pass's obstacles (H2Stage.CLIMB.obstacles: plates_meta[plate].obstacles / stage.obstacles, line = the foot line, top = the
    // painted top edge): one with `pushable` is a painted pushable cut along its face; at motion 48 (or `all`) every solid one holds the crowds
    // that walk into it (pinned: it never moves). Engine-drawn fences / barriers are objects: their own `pushable` key.
    const HOLD_KINDS = /^(fence_chain|fence_bars|gate|barrier|wall|crate|car)$/;
    function obstacleItems(S, all) {
      const CL = window.H2Stage && window.H2Stage.CLIMB; if (!CL || !CL.obstacles) return [];
      let obs = {}; try { obs = CL.obstacles(S) || {}; } catch (e) { return []; }
      const st = S.shot.stage || {}, pm = (plateMeta(S.plate) || {}).obstacles || {}, so = st.obstacles, out = [];
      const raw = (name, src) => (src === "plate" ? pm[name] : Array.isArray(so) ? so.find((v, i) => v && (v.name || v.id || "ob" + i) === name) : so && so[name]) || {};
      for (const [name, ob] of Object.entries(obs)) {
        if (!ob || ob.obj || !ob.line || !ob.top) continue;
        const R0 = raw(name, ob.src), pv = R0.pushable;
        if (!pv && !(S.m48 || all)) continue;
        if (!pv && !HOLD_KINDS.test(ob.kind)) continue;
        const [A, B] = ob.line, [TA, TB] = ob.top, quad = A[0] <= B[0] ? [TA, TB, B, A] : [TB, TA, A, B];
        const o = { type: "pushable", id: `__ob48_${name}`, quad, depth: ob.w ?? 6, mass: "heavy", see: ob.see || undefined, color: ob.color, cell: ob.cell, ...(typeof pv === "object" ? pv : {}), pin: !pv, _obstacle: name };
        o._stage = S;
        let obj = { o, g: null, E: null };
        if (pv) { const g = el("g", {}, null); obj = { o, g, E: OBJ.pushable.make(g, o, `${sid(S.shot.id)}cpo_${S.objs.length}`), sortable: true }; S.objs.push(obj); }
        const it = itemOf(S, obj); if (!it) continue;
        it.gaps = ob.gaps; it.obstacle = name;
        if (pv && obj.E && obj.E.Pm && ob.see && !obj.E.Pm.see) obj.E.Pm.see = ob.see; // its mesh / bars drawn in code once it moves
        out.push({ it, ob: obj });
      }
      return out;
    }
    function installOne(S, cw, recs) { const plans = new Map([[S.crowds.indexOf(cw), recs]]); void plans; const C = cw.C, prev = C._e25; const items = []; void items;
      const fn = (C2, m, mi, tz, plate, z) => { const r = recs[mi]; if (!r || !r.stumble) return prev ? prev(C2, m, mi, tz, plate, z) : null; const sb = r.stumble, tau = tz - sb.t; if (tau < 0) return prev ? prev(C2, m, mi, tz, plate, z) : null;
        if (tau < sb.D) { const st = crowdState(C, m, sb.t), ms = scaleAt(plate, st.y, st.x, C.ground) * (C.scale || 1), f0 = st.dir || m.face, J = stumbleJ(sb, tau, z); m.cy = st.y; draw(m.F, { x: st.x, y: st.y, s: ms, face: f0, joints: J, expr: z ? "zombie" : "worried", t: tz, noShadow: false }); bodyPuff(m.F, J, tau, true); return true; }
        const r2 = prev ? prev(C2, m, mi, tz - sb.D, plate, z) : null; if (r2 === true) return true; return { tz: r2 ? r2.tz : tz - sb.D, dx: r2 ? r2.dx : 0, dy: r2 ? r2.dy : 0 }; };
      fn.__cp48 = true; fn.__prev = prev; C._e25 = fn; }
    HOOKS.onMount("crowdpush48", { post: mountPost });

    // crowds / actors that walk THROUGH a standing solid thing nobody holds them at (push-check CROSS): every obstacle of the plate below motion
    // 48, furniture / crush_rail / barrier / fence code objects without `pushable`, and actors (never held) through any standing non-light pushable
    function crossingsOf(S) {
      const out = [], cand = [];
      for (const x of S._cp48items || []) cand.push({ it: x.it, R: x.it.o._cp48, held: true });
      if (!S.m48) {
        for (const x of obstacleItems(S, true)) if (x.it.pin) cand.push({ it: x.it, R: null, held: false });
        const named = new Set(S.objs.filter((ob) => ob.o && ob.o.type === "pushable").map((ob) => ob.o.name)), pm = (plateMeta(S.plate) || {}).pushables || {};
        for (const name of Object.keys(pm)) if (!named.has(name)) { const it = itemOf(S, { o: { type: "pushable", name, id: name }, g: null }); if (it) cand.push({ it, R: null, held: false }); }
      }
      for (const ob of S.objs) { const o = ob.o; if (!o || o._cp48 || o.pushable === false || !/^(furniture|crush_rail|barrier|fence)$/.test(o.type)) continue; const it = itemOf(S, { o: { ...o, pushable: true }, g: null }); if (it) cand.push({ it, R: null, held: false, down: downAt48(o) }); }
      for (const c of cand) {
        const it = c.it, R = c.R, standAt = (t) => (!R || R.give == null || t < R.give) && !(c.down != null && t >= c.down); // (E039 backlog: a piece that toppled no longer blocks)
        if (it.mass === "light" && c.held) continue;
        if (!c.held) for (const T of crowdTracks(S)) for (const M of T.M) { const x = crossOne(it, M.F, standAt); if (x != null) out.push({ code: "CROSS", who: `crowd ${T.C.id || T.ci}#${M.mi}`, obj: it.obstacle || it.o.id || it.o.name || it.type, t: +(x * DT).toFixed(2) }); }
        for (const T of actorTracks(S)) { if ((T.A.do || []).some((q) => q && (q.cross || q.climb))) continue; const x = crossOne(it, T.F, standAt); if (x != null) out.push({ code: "CROSS", who: T.A.key, obj: it.obstacle || it.o.id || it.o.name || it.type, t: +(x * DT).toFixed(2) }); }
      }
      return out;
    }
    // when a code-drawn solid thing is down (furniture / barrier `topple` or the barricade pass's `_top46`, a fence's `fall` keys): from then on
    // a path over it is a scramble across the heap, not a walk through a standing thing (push-check CROSS); null = it stands all shot
    function downAt48(o) {
      if (o.type === "furniture" && ["side", "side_r", "back", "front"].includes(o.lay)) return -1; // integration pass 2026-11-29: a piece lying from the start never stands (a climb onto / over it is not a walk through)
      const T = o.topple ?? o._top46; if (typeof T === "number") return T + 0.3; if (T && typeof T === "object" && T.at != null) return T.at + (T.dur ?? 0.7) * 0.6;
      if (Array.isArray(o.fall)) { const k = o.fall.find((q) => Array.isArray(q) && q[1] > 0.5); if (k) return k[0]; }
      return null;
    }
    function crossOne(it, F, standAt) { // the first sample where a path goes from one side of a standing thing to the other inside its length
      let s0 = 0;
      for (let i = 0; i < F.length; i++) {
        const [a, b] = ab(it, F[i].f); if (Math.abs(a) > it.hl - 2) { s0 = 0; continue; }
        if (it.gaps) { const u = a / it.W + 0.5; if (it.gaps.some((g) => Array.isArray(g) && u >= g[0] && u <= g[1])) { s0 = 0; continue; } }
        const sg = Math.abs(b) <= it.hd * 0.5 ? 0 : Math.sign(b);
        if (sg && s0 && sg !== s0 && standAt(i * DT)) return i;
        if (sg) s0 = sg;
      }
      return null;
    }
    // ---------------------------------------------------------------- 16. the API
    window.H2Stage = window.H2Stage || {};
    window.H2Stage.PUSH = {
      events: (S) => (S && S._cp48ev ? S._cp48ev.slice().sort((a, b) => a.t - b.t) : []),
      report: (S) => (S && S._cp48items ? reportOf(S, S._cp48items) : []),
      warn: (S) => (S && S._cp48warn ? S._cp48warn.slice() : []),
      state: (o, t) => (o && o._cp48 ? stateAt(o._cp48.it, o._cp48, t) : null),
      crossings: (S) => crossingsOf(S),
      KIND, MASS, KIT: [...KIT], SPILL: Object.keys(SPILL),
    };
  }
