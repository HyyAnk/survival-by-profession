  // ================================================================ LOCKS PASS 2026-11-24 (no motion level: new keys / steps only) — guide pipeline/h2/guide/locks.md
  // Doors, gates and shutters measured into plates_meta[plate].doors (hinge / slidedoor / rolldoor objects with `door`) get a LOCK:
  //   doors[name].lock (every shot on that plate) or the door object's own `lock` (wins) = { kind, state?, side?, with?, len?, at?, size?,
  //   painted?, color?, code?, by?, arms?, burst?, strain?, changes? }
  //   kind: padlock_hasp | chain_padlock | bolt | deadbolt | door_chain | crossbar | zip_handles | keypad
  //  · the hardware is drawn ON the painted door in its perspective (moves with the leaf; the jamb half stays): hasp + padlock, a chain
  //    wrapped round the two free edges (or one edge + the post) with a padlock, a barrel bolt into its keeper, a deadbolt cylinder, a door
  //    security chain to its frame plate, a bar dropped into brackets, a zip tie / rope / belt round two handles, a keypad + maglock;
  //  · while LOCKED the door opens only to its limit (the play of a hasp / bolt, the chain's gap): a written `open` past it is held at it,
  //    a `strain` window (the dead pushing, someone pulling) makes it rattle against the lock — jolts, shake, the chain taut, `arms` through
  //    the gap (the barricade pass's gap_arms, shape slit) —, never further. Unlocked / broken while strained = it bursts open;
  //  · actor steps unlock / lock (keys: fumble, drop) · slide_bolt · chain_up · bar_door · cut_lock · shoot_lock · pry · kick_in ·
  //    shoulder_door · pick_lock · keypad · try_door (the walk to the lock, the poses, the props, the state change, the hardware moving);
  //  · foley events (H2Stage.LOCKS.events) for pipeline/h2/foley.mjs, a summary per door (H2Stage.LOCKS.summary) for pipeline/h2/lock-check.mjs,
  //    the end state carried into the next shot of the same place by pipeline/h2/carry.mjs (`stage.lock_carry`).
  // A door object without any lock is untouched (frame-identical): every item below is opt-in.
  {
    const qL = (v) => (Math.round(v * 10) / 10).toString(), q3L = (v) => (Math.round(v * 1000) / 1000).toString();
    const PL = (p) => `${qL(p[0])},${qL(p[1])}`;
    const hidL = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const listL = (x) => (x == null ? [] : Array.isArray(x) && (x.length === 0 || Array.isArray(x[0]) || typeof x[0] === "object") ? x : [x]);
    const LL = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    const ADD = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
    const DST = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const sidL = (s) => String(s).replace(/[^a-zA-Z0-9_-]/g, "");
    const r1L = (v) => Math.round(v * 10) / 10;
    const easeOut = (u) => 1 - (1 - clamp(u, 0, 1)) ** 3;
    // play / gap in cm: how far the lock lets the door move while it is locked
    const KIND = {
      padlock_hasp: { play: 1.4, keyed: 1, pad: 1 },
      chain_padlock: { gap: 14, keyed: 1, pad: 1, chain: 1, pair: 1 },
      bolt: { play: 0.7 },
      deadbolt: { play: 0.5, keyed: 1 },
      door_chain: { gap: 10, chain: 1 },
      crossbar: { play: 0.9 },
      zip_handles: { gap: 4, pair: 1 },
      keypad: { play: 0.3 },
    };
    const DOOR_T = { hinge: 1, slidedoor: 1, rolldoor: 1 };
    const STEPS = ["unlock", "lock", "slide_bolt", "chain_up", "bar_door", "cut_lock", "shoot_lock", "pry", "kick_in", "shoulder_door", "pick_lock", "keypad", "try_door"];
    const BREACH = { cut_lock: 1, shoot_lock: 1, pry: 1, kick_in: 1, shoulder_door: 1 };
    const STEEL = "#aeb6bd", BRASS = "#d9a93a", DARK = "#4a5056";
    const warnL = (S, m) => { (S._lkwarn ||= []).push(m); };
    const evL = (S, e) => { S._lk.ev.push(e); };

    // ---------------------------------------------------------------- 1. geometry: the measured door now (the same math as drawPlateDoor)
    function shakeDx(o, t) { let dx = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) dx += Math.sin((t - a) * 58) * (amp ?? 2) * (1 - (t - a) / d); return dx; }
    // { cur: corners now, fe: [top, bottom] of the free edge, he: the hinge edge's matching ends, cf / ch: the same ends closed }
    function geomOf(D, o, t, vFix) {
      const dx = o ? shakeDx(o, t) : 0, v = vFix != null ? vFix : clamp(keyAt(o && o.open, t, D.kind === "roll" ? 1 : 0), 0, 1), Q = D.quad;
      if (D.kind === "roll") {
        const [tl, tr, br, bl] = Q, b = D.rail + (1 - D.rail) * (1 - v), QLf = (u) => [lerp(tl[0], bl[0], u) + dx, lerp(tl[1], bl[1], u)], QRf = (u) => [lerp(tr[0], br[0], u) + dx, lerp(tr[1], br[1], u)];
        // the bottom rail is the "free edge" (left → right), the hinge edge = the rail's top; closed = on the floor
        const fe = [QLf(b), QRf(b)], he = [QLf(b - D.rail), QRf(b - D.rail)], cf = [bl, br], ch = [LL(tl, bl, 1 - D.rail), LL(tr, br, 1 - D.rail)];
        return { roll: true, v, fe, he, cf, ch };
      }
      if (D.kind === "slide") {
        const k = (D.dir || 1) * (D.travel ?? 0.96) * v, top = (u) => [lerp(Q[0][0], Q[1][0], u) + dx, lerp(Q[0][1], Q[1][1], u)], bot = (u) => [lerp(Q[3][0], Q[2][0], u) + dx, lerp(Q[3][1], Q[2][1], u)];
        const cur = [top(k), top(1 + k), bot(1 + k), bot(k)], L0 = (D.dir || 1) > 0; // dir > 0: the leaf slides right, its LEFT edge leaves the jamb
        const fi = L0 ? [0, 3] : [1, 2], hi = L0 ? [1, 2] : [0, 3];
        return { v, cur, fe: fi.map((i) => cur[i]), he: hi.map((i) => cur[i]), cf: fi.map((i) => Q[i]), ch: hi.map((i) => Q[i]) };
      }
      const th = (v * Math.PI) / 2, c = Math.cos(th), sn = Math.sin(th), O = D.open, hc = HINGE_OF[D.hinge || "left"];
      const cur = Q.map((q, i) => { const H = Q[hc[i]]; if (hc[i] === i) return [q[0] + dx, q[1]]; return [H[0] + (q[0] - H[0]) * c + (O[i][0] - H[0]) * sn + dx, H[1] + (q[1] - H[1]) * c + (O[i][1] - H[1]) * sn]; });
      const fr = [0, 1, 2, 3].filter((i) => hc[i] !== i).sort((a, b) => Q[a][1] - Q[b][1] || Q[a][0] - Q[b][0]);
      return { v, cur, fe: fr.map((i) => cur[i]), he: fr.map((i) => cur[hc[i]]), cf: fr.map((i) => Q[i]), ch: fr.map((i) => Q[hc[i]]) };
    }
    // a point of the leaf: e = fraction of its width from the free edge (negative = past it, onto the jamb), w = down the free edge
    const ptG = (G, e, w, closed) => { const f = closed ? G.cf : G.fe, h = closed ? G.ch : G.he; return LL(LL(f[0], h[0], e), LL(f[1], h[1], e), w); };

    // ---------------------------------------------------------------- 2. the lock record of a door in a shot
    function normLock(S, L0, name) {
      if (!L0) return null;
      const L = typeof L0 === "string" ? { kind: L0 } : { ...L0 };
      if (!KIND[L.kind]) { warnL(S, `lock on door "${name}": unknown kind "${L.kind}" (padlock_hasp | chain_padlock | bolt | deadbolt | door_chain | crossbar | zip_handles | keypad)`); return null; }
      L.state = L.state || "locked";
      L.side = L.side === "in" ? "in" : "out";
      return L;
    }
    function doorObj(S, name, make) {
      let ob = S.objs.find((x) => x.o && x.o.door === name && DOOR_T[x.o.type]);
      if (ob || !make) return ob || null;
      const D = (plateMeta(S.plate).doors || {})[name]; if (!D) return null;
      const no = { type: D.kind === "slide" ? "slidedoor" : D.kind === "roll" ? "rolldoor" : "hinge", door: name, open: D.kind === "roll" ? 0 : 0, _stage: S };
      const g = el("g", {}, D.kind === "roll" ? S.back : null);
      ob = { o: no, g, E: OBJ[no.type].make(g, no, sidL(S.shot.id) + "lk" + sidL(name)), sortable: D.kind !== "roll" };
      S.objs.push(ob);
      return ob;
    }
    // stage.lock_carry (pipeline/h2/carry.mjs): the state each door ended the previous shot of the same place in
    const carried = (S, name) => { const c = S.shot.stage.lock_carry; return c && c[name] != null ? (typeof c[name] === "string" ? c[name] : c[name].state) : null; };
    function records(S) {
      if (S._lkR) return S._lkR;
      const R = {}, doors = plateMeta(S.plate).doors || {};
      const stepDoors = new Set();
      for (const A of S.list) for (const q of A.do || []) for (const k of STEPS) if (q[k] != null) { const d = typeof q[k] === "string" ? q[k] : q[k].door; if (d) stepDoors.add(d); }
      const named = new Set([...S.objs.filter((x) => x.o && x.o.door && DOOR_T[x.o.type] && x.o.lock).map((x) => x.o.door), ...Object.keys(doors).filter((n) => doors[n] && doors[n].lock), ...stepDoors]);
      for (const name of named) {
        const D = doors[name]; if (!D) { warnL(S, `lock: door "${name}" is not measured on plate ${S.plate}`); continue; }
        const ob0 = doorObj(S, name, false);
        const L = normLock(S, (ob0 && ob0.o.lock) || D.lock, name);
        if (!L) { if (stepDoors.has(name) && !(ob0 && ob0.o.lock) && !D.lock && !S.objs.some((x) => x.o && x.o.lock && x.o.lock.with === name)) warnL(S, `lock step on door "${name}" which has no lock (doors.${name}.lock or the door object's lock)`); continue; }
        const cs = carried(S, name); if (cs && !(ob0 && ob0.o.lock && ob0.o.lock.state)) L.state = cs;
        const ob = ob0 || doorObj(S, name, true);
        const r = { name, D, L, ob, o: ob.o, pair: null, tl: [{ t: -1e9, state: L.state, by: "start" }], acts: [], strain: [], warn: [], over: [] };
        if (L.with) { const pb = doorObj(S, L.with, true); if (pb && (doors[L.with] || {}).kind === D.kind) r.pair = { name: L.with, D: doors[L.with], ob: pb, o: pb.o }; else warnL(S, `lock on "${name}": with "${L.with}" is not a measured door of the same kind`); }
        if (KIND[L.kind].pair && !r.pair && L.kind === "zip_handles") warnL(S, `lock "${name}": zip_handles needs \`with\` (the other leaf)`);
        for (const [T, st] of listL(L.changes)) r.tl.push({ t: T, state: st, by: "changes" });
        R[name] = r;
        if (r.pair) R[r.pair.name] = R[r.pair.name] || r; // steps may name either leaf
      }
      return hidL(S, "_lkR", R);
    }
    const stateAt = (r, t) => { let s = r.tl[0].state; for (const e of r.tl) if (e.t <= t) s = e.state; return s; };
    const lockedAt = (r, t) => stateAt(r, t) === "locked";
    // the hardware's scale: px per cm at the door's free edge (a figure of 100 units ≈ 1.8 m), × the cartoon size (1.5: small parts must read)
    const kpxOf = (S, r) => { const G = geomOf(r.D, null, 0, 0), b = G.cf[1]; return scaleAt(S.plate, b[1], b[0]) / 1.8; };
    function frameOf(r) { // the default lock point (e from the free edge, w down it) per kind
      const at = r.L.at; if (Array.isArray(at)) return at;
      if (r.D.kind === "roll") return r.L.kind === "bolt" ? [0.02, 0.88] : [0.02, 0.12];
      return ({ padlock_hasp: [0.035, 0.5], chain_padlock: [0.0, 0.46], bolt: [0.05, 0.45], deadbolt: [0.06, 0.43], door_chain: [0.06, 0.33], crossbar: [0.5, 0.5], zip_handles: [0.03, 0.5], keypad: [-0.1, 0.45] })[r.L.kind];
    }
    // the point the hands work at (closed door): the padlock / bolt knob / cylinder / chain / keypad
    function workPt(S, r, kind) {
      const G = geomOf(r.D, null, 0, 0), [e, w] = frameOf(r), k = kpxOf(S, r), Wcm = DST(G.cf[0], G.ch[0]) / k;
      const P = ptG(G, e, w, true);
      if (r.L.kind === "crossbar" && kind === "bar") return P;
      if (r.L.kind === "chain_padlock" || r.L.kind === "zip_handles") { if (r.pair) { const GB = geomOf(r.pair.D, null, 0, 0); return LL(P, ptG(GB, e, w, true), 0.5); } return ptG(G, -2.5 / Wcm, w, true); }
      if (r.L.kind === "padlock_hasp") return ptG(G, -3 / Wcm, w, true);
      if (r.L.kind === "keypad") return P;
      return P;
    }

    // ---------------------------------------------------------------- 3. the lock's limit: how far the door opens while it is locked
    // measured in the door's own plane, not on screen (a leaf swinging into the depth barely moves on screen): the leaf's real width
    // = the longer of its closed / 90°-open widths (one of them faces the camera), its height = the free edge
    function leafCm(S, r, D) {
      const k = kpxOf(S, r), G = geomOf(D, null, 0, 0), wC = DST(G.cf[1], G.ch[1]);
      const wO = D.kind === "leaf" && D.open ? DST(geomOf(D, null, 0, 1).fe[1], G.ch[1]) : 0;
      return { W: Math.max(wC, wO) / k, H: DST(G.cf[0], G.cf[1]) / k };
    }
    function limitOf(S, r) {
      if (r._lim != null) return r._lim;
      const K = KIND[r.L.kind], cm = r.L.len != null ? r.L.len * 100 : K.gap ?? K.play, gap = r.pair ? cm / 2 : cm, [e] = frameOf(r), D = r.D, M = leafCm(S, r, D);
      let v;
      if (D.kind === "roll") v = gap / Math.max(1, (1 - D.rail) * M.H);
      else if (D.kind === "slide") v = gap / Math.max(1, (D.travel ?? 0.96) * M.W);
      else { const R0 = Math.max(1, M.W * (1 - Math.max(0, e))); v = gap >= 2 * R0 ? 1 : (2 * Math.asin(gap / (2 * R0))) / (Math.PI / 2); } // the chord the free edge swings through
      return (r._lim = clamp(v, 0, 1));
    }

    // ---------------------------------------------------------------- 4. steps: where to stand, the poses, the props
    const sortDoL = (A) => { A.do = (A.do || []).sort((a, b) => a.t - b.t); };
    const hsOf = (S, A, x, y) => (A.s || scaleAt(S.plate, y, x) * (A.scale || 1)) * (A.spec.height || 1);
    function prevProp(A, t, key = "prop") { let p = A[key] ?? null; for (const q of A.do || []) { if (q.t > t) break; if (q[key] !== undefined) p = q[key]; } return p; }
    const propType = (p) => (p == null ? "" : typeof p === "string" ? p : p.type || "");
    function legsFor(h) {
      if (h >= 60) return { lean: 4, bob: 2, legs: [{ a: 10, k: 4 }, { a: -8, k: 2 }] };
      if (h >= 36) return { lean: 18, bob: 8, legs: [{ a: 24, k: 30 }, { a: -16, k: 10 }] };
      const K = POSE.kneel ? POSE.kneel() : null; return { lean: 8, bob: K ? K.bob || 0 : 30, legs: K ? K.legs : [{ a: 80, k: 100 }, { a: -10, k: 100 }] };
    }
    // hand 1 on the lock point u (figure units from the feet), hand 0 flat on the leaf above it (or `both`: next to hand 1)
    function workPose(u, opt = {}) {
      const h = -u[1], L = legsFor(h + (opt.low ?? 0)), x = u[0], y = u[1];
      const lean = (L.lean || 0) + clamp((x - 24) * 0.5, -6, 12) + (opt.lean || 0);
      const a1 = { ik: [x + (opt.dx || 0), y + (opt.dy || 0)], elbow: "down" };
      const a0 = opt.both ? { ik: [x - 1.6 + (opt.dx0 || 0), y + 2 + (opt.dy0 || 0)], elbow: "down" } : opt.free ? opt.free : { ik: [x - 1, y - 15], elbow: "down" };
      return { ...L, lean, ht: opt.ht ?? (h >= 60 ? 2 : 6), arms: [a0, a1] };
    }
    // the stand spot beside the lock: on the free-edge side (stand next to the door, never in front of the lock), facing it
    function spotFor(S, r, A, T, P, dist, q) {
      const G = geomOf(r.D, null, 0, 0), K = q || {};
      let sx = K.from != null ? (K.from === "left" ? -1 : K.from === "right" ? 1 : Math.sign(K.from) || 1) : null;
      if (sx == null) {
        if (r.pair) { const here = posBefore(A, T); sx = Math.sign(here[0] - P[0]) || 1; }
        else { const fx = (G.cf[0][0] + G.cf[1][0]) / 2, hx = (G.ch[0][0] + G.ch[1][0]) / 2; sx = Math.sign(fx - hx) || 1; }
      }
      const fy = Math.max(Math.max(G.cf[1][1], G.cf[0][1]), coverZ(S, r.D) + 1, (r.L.painted !== true && r.L.side !== "in" ? raiseZ(S, r) ?? -1e9 : -1e9) + 1) + (K.dy ?? 5), hs = hsOf(S, A, P[0], fy);
      const spot = Array.isArray(K.spot) ? K.spot : [P[0] + sx * dist * hs, fy];
      return { spot, face: K.face ?? -sx, hs, sx };
    }
    // the depth the door draws at (drawPlateDoor: a door inside a plate occluder — a fence, a building — sorts just above it)
    function coverZ(S, D) {
      if (D.z != null) return D.z;
      const st = S.shot.stage, off = new Set(st.fgOff || []), fgs = ((plateMeta(S.plate).fg || []).filter((f) => !off.has(f.id))).concat(st.fg || []);
      let z = -1e9; for (const f of fgs) if (f.z != null && f.poly && D.quad.every((p) => inPoly(f.poly, p[0], p[1]))) z = Math.max(z, f.z + 0.5);
      return z;
    }
    // walk there (before T) when he is not there
    function approach(S, A, T, sp, add, q) {
      const here = posBefore(A, T - 0.05), d = DST(here, sp.spot);
      if (d > 4) {
        const run = q && q.run, sp1 = (run ? 300 : 95) * sp.hs, dur = clamp(d / sp1, 0.35, 3.5);
        if (dur > 2.6) warnL(S, `${A.key}: the walk to the lock takes ${dur.toFixed(1)} s — bring him closer first`);
        add.push({ t: T - dur - 0.08, go: { to: [r1L(sp.spot[0]), r1L(sp.spot[1])], dur, gait: run ? "run" : "walk" }, _lk: 1 });
      }
      add.push({ t: T - 0.1, face: sp.face, _lk: 1 });
    }
    const uOf = (sp, P) => [((P[0] - sp.spot[0]) * sp.face) / sp.hs, (P[1] - sp.spot[1]) / sp.hs];
    // a long tool held along the forearm (bolt cutters, a crowbar): the fist on the line shoulder → lock point, the tool's length short of it
    const toolHand = (u, len) => { const sh = [0, -76], d = [u[0] - sh[0], u[1] - sh[1]], l = Math.hypot(d[0], d[1]) || 1; return [u[0] - (d[0] / l) * len, u[1] - (d[1] / l) * len]; };
    const doorOfStep = (S, q, k) => { const v = q[k]; const name = typeof v === "string" ? v : v && v.door; if (name) return name; const R = records(S), ks = Object.keys(R); return ks.length ? R[ks[0]].name : null; };

    function expandSteps(S) {
      const R = records(S);
      for (const A of S.list) {
        const steps = (A.do || []).filter((q) => STEPS.some((k) => q[k] != null && q[k] !== false));
        if (!steps.length) continue;
        const add = [];
        for (const q of steps) {
          const k = STEPS.find((s) => q[s] != null && q[s] !== false), K = typeof q[k] === "object" ? q[k] : {}, name = doorOfStep(S, q, k), r = name && R[name];
          if (!r) { warnL(S, `${A.key}: ${k} at ${q.t} names no locked door${name ? ` ("${name}")` : ""}`); continue; }
          stepOne(S, A, q.t, k, K, r, add);
          A.do = [...(A.do || []), ...add.splice(0)]; sortDoL(A); // the next step walks from where this one left him
        }
      }
    }
    function setState(r, t, state, by, A) { r.tl.push({ t, state, by, actor: A && A.key }); r.tl.sort((a, b) => a.t - b.t); }
    function stepOne(S, A, T, k, K, r, add) {
      const L = r.L, kind = L.kind, before = stateAt(r, T - 0.01), hold0 = prevProp(A, T - 0.6), after = K.after || poseBefore(A, T - 0.6) || "stand";
      const P = workPt(S, r, k), ev = (dt, kd, x) => evL(S, { t: T + dt, kind: kd, door: r.name, x: P[0], y: P[1], metal: !/wood|oak|plank|shed/i.test(r.name + (r.D.note || "")), ...x });
      const restore = (t1) => { add.push({ t: t1, prop: hold0, _lk: 1 }, { t: t1 + 0.02, pose: after, blend: 0.3, _lk: 1 }); };
      const wrong = (m) => { r.warn.push({ t: T, code: "STEP", msg: `${A.key} ${k} at ${T}: ${m}` }); };
      if (k === "unlock" || k === "lock") {
        const want = k === "unlock" ? "unlocked" : "locked";
        if (kind === "bolt" || kind === "crossbar" || kind === "zip_handles" || kind === "door_chain") wrong(`a ${kind} has no key (slide_bolt / bar_door / cut_lock / chain hand-off)`);
        if (kind === "keypad") wrong("a keypad takes `keypad` (the code), not a key");
        if (before === want) wrong(`already ${want}`);
        if (before === "broken") wrong("the lock is broken");
        if (k === "lock" && kind === "chain_padlock") return stepOne(S, A, T, "chain_up", K, r, add);
        const sp = spotFor(S, r, A, T, P, 26, K); approach(S, A, T - 0.35, sp, add, K);
        const u = uOf(sp, P), tries = Math.max(0, K.fumble | 0), drop = !!K.drop, key = K.key || "key_ring";
        add.push({ t: T - 0.4, prop: { type: key }, _lk: 1 }, { t: T - 0.35, pose: workPose(u), blend: 0.3, expr: tries || drop ? "terrified" : K.expr || undefined, _lk: 1 });
        ev(-0.35, "jingle");
        let t = T;
        if (drop) { // the keys slip at the first try: they fall, he stoops for them, back at the lock
          add.push({ t: t + 0.12, prop: null, _lk: 1 }, { t: t + 0.18, pose: workPose([u[0] - 6, -14], { both: true }), blend: 0.28, _lk: 1 }, { t: t + 0.75, prop: { type: key }, _lk: 1 }, { t: t + 0.8, pose: workPose(u), blend: 0.3, _lk: 1 });
          r.acts.push({ act: "keys_drop", t0: t + 0.12, t1: t + 0.75, x: P[0] - sp.face * 3 * sp.hs, y: sp.spot[1] - 2, by: A.key });
          ev(0.42, "keys_drop", { y: sp.spot[1] }); t += 1.05;
        }
        for (let i = 0; i < tries; i++) { // a wrong key: in, it will not turn, out, the next key (hands shaking)
          for (let j = 0; j < 4; j++) add.push({ t: t + j * 0.13, pose: workPose(u, { dx: j % 2 ? 0.9 : -0.4, dy: j % 2 ? -0.7 : 0.5 }), blend: 0.08, _lk: 1 });
          ev(0.05 + (t - T), "fumble"); ev(0.45 + (t - T), "jingle", { soft: true }); t += 0.62;
        }
        const dur = K.dur ?? (L.kind === "chain_padlock" ? 0.9 : 0.75);
        add.push({ t, pose: workPose(u, { dx: 1.2 }), blend: 0.12, _lk: 1 }, { t: t + dur * 0.45, pose: workPose(u, { dx: 1.2, dy: -1.4 }), blend: 0.1, _lk: 1 }, { t: t + dur * 0.75, pose: workPose(u, { dx: 0.4 }), blend: 0.12, _lk: 1 });
        const tc = t + dur * 0.5;
        setState(r, tc, want, k, A); r.acts.push({ act: k, t0: t, t1: t + dur, tc, by: A.key });
        ev(tc - T, "turn"); if (KIND[kind].pad) ev(tc - T + 0.05, k === "unlock" ? "unsnap" : "snap");
        if (kind === "chain_padlock" && k === "unlock") { r.acts.push({ act: "chain_off", t0: tc + 0.25, t1: tc + 0.7 }); ev(tc - T + 0.3, "chain"); ev(tc - T + 0.72, "fall", { chain: true }); }
        restore(t + dur + 0.1);
        return;
      }
      if (k === "slide_bolt") {
        if (kind !== "bolt") wrong(`slide_bolt on a ${kind}`);
        const want = K.to || (before === "locked" ? "unlocked" : "locked");
        const sp = spotFor(S, r, A, T, P, 25, K); approach(S, A, T - 0.3, sp, add, K);
        const u = uOf(sp, P), dur = K.dur ?? 0.35, dir = want === "locked" ? -1 : 1; // toward the jamb to lock
        add.push({ t: T - 0.3, pose: workPose(u, { dy: -2 }), blend: 0.25, _lk: 1 }, { t: T, pose: workPose(u, { dy: -2, dx: dir * -3.2 }), blend: dur, _lk: 1 });
        setState(r, T + dur * 0.85, want, k, A); r.acts.push({ act: "bolt", t0: T, t1: T + dur, to: want, by: A.key });
        ev(0, "bolt", { home: want === "locked", dur });
        add.push({ t: T + dur + 0.25, pose: after, blend: 0.3, _lk: 1 });
        return;
      }
      if (k === "chain_up") {
        if (kind !== "chain_padlock") wrong(`chain_up on a ${kind}`);
        const sp = spotFor(S, r, A, T, P, 25, K); approach(S, A, T - 0.3, sp, add, K);
        const u = uOf(sp, P), dur = K.dur ?? 2.2, n = Math.max(2, Math.round((dur - 0.5) / 0.36));
        add.push({ t: T - 0.4, prop: null, _lk: 1 }, { t: T - 0.3, pose: workPose(u, { both: true }), blend: 0.25, _lk: 1 });
        for (let i = 0; i < n; i++) add.push({ t: T + i * 0.36, pose: workPose(u, { dx: i % 2 ? 2.4 : -2.2, dy: i % 2 ? -5 : 5, both: true, dx0: i % 2 ? -2 : 2 }), blend: 0.16, _lk: 1 });
        const ts = T + dur - 0.3;
        add.push({ t: ts - 0.05, pose: workPose(u, { both: true, dy: 3 }), blend: 0.12, _lk: 1 });
        setState(r, ts, "locked", k, A); r.acts.push({ act: "wrap", t0: T, t1: ts, by: A.key });
        for (let i = 0; i < n; i += 2) ev(i * 0.36, "chain", { soft: i > 0 });
        ev(dur - 0.3, "snap");
        add.push({ t: T + dur + 0.1, prop: hold0, _lk: 1 }, { t: T + dur + 0.12, pose: after, blend: 0.3, _lk: 1 });
        return;
      }
      if (k === "bar_door") {
        if (kind !== "crossbar") wrong(`bar_door on a ${kind}`);
        const off = !!K.off, want = off ? "unlocked" : "locked", B = workPt(S, r, "bar");
        const sp = spotFor(S, r, A, T, B, 14, { ...K, from: K.from ?? "right" }); approach(S, A, T - 0.7, sp, add, K);
        const u = uOf(sp, B), dur = K.dur ?? 0.9, hold = [16, -64];
        add.push({ t: T - 0.75, prop: null, _lk: 1 });
        if (off) add.push({ t: T - 0.3, pose: workPose(u, { both: true, dy: 2 }), blend: 0.25, _lk: 1 }, { t: T + dur, pose: workPose(hold, { both: true, ht: 2 }), blend: dur * 0.8, _lk: 1 });
        else add.push({ t: T - 0.6, pose: workPose(hold, { both: true, ht: 2 }), blend: 0.25, _lk: 1 }, { t: T, pose: workPose([u[0], u[1] - 4], { both: true }), blend: dur * 0.55, _lk: 1 }, { t: T + dur * 0.7, pose: workPose(u, { both: true, dy: 1 }), blend: dur * 0.3, _lk: 1 });
        setState(r, off ? T + 0.12 : T + dur * 0.92, want, k, A); r.acts.push({ act: off ? "bar_off" : "bar_on", t0: off ? T - 0.3 : T - 0.6, t1: T + dur, tc: T + dur * 0.92, by: A.key, lean: off && K.lean !== false });
        ev(off ? 0.1 : dur * 0.92, "bar", { off });
        add.push({ t: T + dur + (off ? 0.5 : 0.15), pose: after, blend: 0.3, _lk: 1 });
        return;
      }
      if (k === "keypad") {
        if (kind !== "keypad") wrong(`keypad on a ${kind}`);
        const sp = spotFor(S, r, A, T, P, 18, { ...K, from: K.from ?? (Math.sign(P[0] - (r.D.quad[0][0] + r.D.quad[1][0]) / 2) || 1) }); approach(S, A, T - 0.3, sp, add, K);
        const u = uOf(sp, P), code = String(K.code ?? L.code ?? "4071"), tries = [];
        let t = T;
        for (let i = 0; i < (K.wrong | 0); i++) { const bad = String((hash(r.name + i) % 9000) + 1000); tries.push({ t0: t, t1: t + 0.22 * bad.length, code: bad, ok: false }); t += 0.22 * bad.length + 0.55; }
        tries.push({ t0: t, t1: t + 0.22 * code.length, code, ok: true });
        add.push({ t: T - 0.3, pose: workPose(u, { free: { a: -20, e: 20 } }), blend: 0.25, _lk: 1 });
        for (const Tr of tries) {
          const n = Tr.code.length, step = (Tr.t1 - Tr.t0) / n;
          for (let i = 0; i < n; i++) { const kk = "123456789*0#".indexOf(Tr.code[i]), kx = ((kk % 3) - 1) * 0.9, ky = (Math.floor(kk / 3) - 1) * 0.9; add.push({ t: Tr.t0 + i * step, pose: workPose(u, { dx: kx + 1.2, dy: ky, free: { a: -20, e: 20 } }), blend: 0.06, _lk: 1 }, { t: Tr.t0 + i * step + 0.1, pose: workPose(u, { dx: kx - 0.4, dy: ky, free: { a: -20, e: 20 } }), blend: 0.08, _lk: 1 }); ev(Tr.t0 + i * step - T, "beep"); }
          ev(Tr.t1 + 0.1 - T, Tr.ok ? "ok" : "bad");
        }
        const last = tries[tries.length - 1];
        setState(r, last.t1 + 0.15, "unlocked", k, A); r.acts.push({ act: "keypad", t0: T, t1: last.t1 + 0.15, tries, by: A.key }); ev(last.t1 + 0.2 - T, "maglock");
        add.push({ t: last.t1 + 0.45, pose: after, blend: 0.3, _lk: 1 });
        return;
      }
      if (k === "try_door") {
        const H = (() => { const G = geomOf(r.D, null, 0, 0); return ptG(G, 0.06, 0.5, true); })();
        const sp = spotFor(S, r, A, T, H, 25, K); approach(S, A, T - 0.25, sp, add, K);
        const u = uOf(sp, H), dur = K.dur ?? 0.9;
        add.push({ t: T - 0.25, pose: workPose(u), blend: 0.2, _lk: 1 });
        for (let i = 0; i * 0.18 < dur; i++) add.push({ t: T + i * 0.18, pose: workPose(u, { dx: i % 2 ? -3.2 : 0.4, lean: i % 2 ? -6 : 0 }), blend: 0.08, _lk: 1 });
        r.strain.push([T, T + dur, 0.8, A.key, false, true]); // a try: rattles when locked, never bursts it open
        add.push({ t: T + dur + 0.1, pose: after, blend: 0.3, _lk: 1 });
        return;
      }
      if (k === "pick_lock") {
        if (!KIND[kind].keyed) wrong(`pick_lock on a ${kind} (no keyhole)`);
        const sp = spotFor(S, r, A, T, P, 17, K); approach(S, A, T - 0.4, sp, add, K);
        const u = uOf(sp, P), dur = K.dur ?? 3.0;
        add.push({ t: T - 0.4, prop: null, _lk: 1 }, { t: T - 0.4, pose: workPose(u, { both: true, low: -10 }), blend: 0.3, expr: K.expr || "determined", _lk: 1 });
        for (let i = 0; i * 0.3 < dur - 0.3; i++) add.push({ t: T + i * 0.3, pose: workPose(u, { both: true, low: -10, dx: i % 2 ? 0.6 : -0.2, dy: i % 3 ? 0.4 : -0.5 }), blend: 0.14, _lk: 1 });
        for (let i = 0; i * 0.55 < dur - 0.4; i++) ev(i * 0.55, "pick");
        setState(r, T + dur, "unlocked", k, A); r.acts.push({ act: "pick", t0: T, t1: T + dur, by: A.key, face: sp.face });
        ev(dur, "turn"); if (KIND[kind].pad) ev(dur + 0.05, "unsnap");
        if (kind === "chain_padlock") { r.acts.push({ act: "chain_off", t0: T + dur + 0.25, t1: T + dur + 0.7 }); ev(dur + 0.72, "fall", { chain: true }); }
        add.push({ t: T + dur + 0.15, prop: hold0, _lk: 1 }, { t: T + dur + 0.18, pose: after, blend: 0.35, _lk: 1 });
        return;
      }
      // ---- breaching: the lock is broken (and the door may burst)
      if (before === "broken") wrong("the lock is already broken");
      if (k === "cut_lock") {
        if (kind === "deadbolt" || kind === "keypad" || kind === "crossbar" || kind === "bolt") wrong(`bolt cutters cannot cut a ${kind}`);
        const sp = spotFor(S, r, A, T, P, 56, K); approach(S, A, T - 0.45, sp, add, K);
        const u = uOf(sp, P), dur = K.dur ?? 1.0, reach = toolHand(u, 27);
        add.push({ t: T - 0.5, prop: { type: "bolt_cutters", open: true }, _lk: 1 }, { t: T - 0.4, pose: workPose(reach, { both: true, dy0: 3 }), blend: 0.3, expr: "determined", _lk: 1 });
        add.push({ t: T + dur - 0.35, pose: workPose(reach, { both: true, dy: -1, dy0: 6, lean: 4 }), blend: 0.25, _lk: 1 }, { t: T + dur - 0.1, prop: { type: "bolt_cutters" }, pose: workPose(reach, { both: true, dy: 1.5, dy0: 2, lean: 6 }), blend: 0.06, _lk: 1 });
        setState(r, T + dur - 0.08, "broken", k, A); r.acts.push({ act: "cut", t0: T, t1: T + dur - 0.08, tb: T + dur - 0.08, by: A.key });
        ev(dur - 0.08, kind === "zip_handles" ? "snip" : "cut"); ev(dur + 0.25, "fall", { chain: kind === "chain_padlock" || kind === "door_chain" });
        restore(T + dur + 0.35);
        return;
      }
      if (k === "shoot_lock") {
        if (kind === "keypad" || kind === "crossbar") wrong(`a round does not open a ${kind}`);
        const held = propType(prevProp(A, T - 0.6)), gun = H.isGun && H.isGun(held) ? null : { type: K.gun || "pistol" };
        const sp = spotFor(S, r, A, T, P, K.dist ?? 70, { ...K, dy: K.dy ?? 14 }); approach(S, A, T - 0.6, sp, add, K);
        if (gun) add.push({ t: T - 0.65, prop: gun, _lk: 1 });
        const g = propType(gun || held), aim = /pistol|revolver|flare/.test(g) ? "pistol_aim" : "aim";
        add.push({ t: T - 0.45, pose: aim, blend: 0.3, expr: "determined", _lk: 1 });
        const o = { type: "gunfire", actor: A.key, shots: [T], target: [r1L(P[0]), r1L(P[1] + 4 * kpxOf(S, r))], _stage: S };
        const g0 = el("g", {}, S.front); S.objs.push({ o, g: g0, E: OBJ.gunfire.make(g0, o, `${sidL(S.shot.id)}lkg${S.objs.length}`), sortable: false });
        const ta = T + 0.02, bh = { type: "bullet_hit", x: r1L(P[0]), y: r1L(P[1] + 4 * kpxOf(S, r)), at: ta, kind: "metal", size: 0.8, _stage: S };
        const g1 = el("g", {}, S.front); S.objs.push({ o: bh, g: g1, E: OBJ.bullet_hit.make(g1, bh, `${sidL(S.shot.id)}lkh${S.objs.length}`), sortable: false });
        setState(r, ta, "broken", k, A); r.acts.push({ act: "shot", t0: T, t1: ta, tb: ta, by: A.key });
        ev(0.02, "ricochet"); ev(0.4, "fall", { chain: kind === "chain_padlock" });
        add.push({ t: T + 0.7, pose: gun ? after : poseBefore(A, T - 0.6) || "alert", blend: 0.3, _lk: 1 });
        if (gun && K.keep !== true) add.push({ t: T + 1.0, prop: hold0, _lk: 1 });
        return;
      }
      if (k === "pry") {
        if (kind === "keypad" || kind === "zip_handles") wrong(`pry on a ${kind}`);
        const tool = K.tool || (/^(crowbar|pry_bar|halligan|steel_bar)$/.test(propType(hold0)) ? propType(hold0) : "crowbar");
        const sp = spotFor(S, r, A, T, P, 52, K); approach(S, A, T - 0.45, sp, add, K);
        const u = uOf(sp, P), dur = K.dur ?? 1.6, n = Math.max(2, K.heaves ?? 3), reach = toolHand(u, 24);
        add.push({ t: T - 0.5, prop: { type: tool }, _lk: 1 }, { t: T - 0.4, pose: workPose(reach, { both: true, dy0: 4 }), blend: 0.3, expr: "determined", _lk: 1 });
        for (let i = 0; i < n; i++) { const ti = T + (i * (dur - 0.2)) / n; add.push({ t: ti, pose: workPose([reach[0] - 3, reach[1] + 2], { both: true, dy0: 4, lean: -12 }), blend: 0.16, _lk: 1 }, { t: ti + 0.24, pose: workPose(reach, { both: true, dy0: 4 }), blend: 0.2, _lk: 1 }); r.strain.push([ti, ti + 0.2, 1.2, A.key, false, true]); ev(ti - T, "pry"); }
        setState(r, T + dur, "broken", k, A); r.acts.push({ act: "pry", t0: T, t1: T + dur, tb: T + dur, by: A.key, ajar: K.ajar ?? 0.06 });
        ev(dur, "splinter", { small: true }); if (KIND[kind].pad) ev(dur + 0.3, "fall");
        restore(T + dur + 0.3);
        return;
      }
      if (k === "kick_in" || k === "shoulder_door") {
        const kick = k === "kick_in", n = Math.max(1, K[kick ? "kicks" : "hits"] ?? 2), gapT = K.every ?? 0.85;
        const sp = spotFor(S, r, A, T, P, kick ? 38 : 22, K); approach(S, A, T - 0.55, sp, add, K);
        const u = uOf(sp, P), kh = clamp(-u[1] * 0.45, 24, 40);
        add.push({ t: T - 0.6, prop: K.keepProp ? hold0 : null, _lk: 1 });
        for (let i = 0; i < n; i++) {
          const ti = T + i * gapT, last = i === n - 1;
          if (kick) add.push({ t: ti - 0.32, pose: { lean: -6, bob: 2, ht: 4, legs: [{ a: 6, k: 10 }, { a: 72, k: 104 }], arms: [{ a: 40, e: 50 }, { a: -30, e: 40 }] }, blend: 0.22, _lk: 1 }, { t: ti - 0.06, pose: { lean: -14, bob: 0, ht: 6, legs: [{ a: 4, k: 6 }, { ik: [clamp(u[0] + 2, 30, 50), -kh] }], arms: [{ a: 52, e: 30 }, { a: -40, e: 30 }] }, blend: 0.06, _lk: 1 }, { t: ti + 0.16, pose: { lean: 2, bob: 3, legs: [{ a: 10, k: 8 }, { a: -10, k: 6 }], arms: [{ a: 30, e: 40 }, { a: -20, e: 40 }] }, blend: 0.22, _lk: 1 });
          else add.push({ t: ti - 0.34, pose: POSE.shoulder_ram_wind ? "shoulder_ram_wind" : { lean: -8, legs: [{ a: 16, k: 18 }, { a: -14, k: 8 }], arms: [{ a: 20, e: 100 }, { a: 10, e: 110 }] }, blend: 0.22, _lk: 1 }, { t: ti - 0.08, pose: POSE.shoulder_ram ? "shoulder_ram" : { lean: 24, legs: [{ ik: [20, 0] }, { ik: [-26, 0] }], arms: [{ a: 30, e: 110 }, { a: 20, e: 120 }] }, blend: 0.08, _lk: 1 }, { t: ti - 0.08, slide: { d: 7, dir: sp.face, dur: 0.08 }, _lk: 1 }, { t: ti + 0.1, slide: { d: last ? 2 : 7, dir: -sp.face, dur: 0.3 }, _lk: 1 });
          r.strain.push([ti, ti + 0.12, 2.2, A.key, "hit"]);
          ev(i * gapT, "bang", { kick });
        }
        const tb = T + (n - 1) * gapT;
        setState(r, tb + 0.01, "broken", k, A); r.acts.push({ act: kick ? "kick" : "shoulder", t0: T, t1: tb, tb: tb + 0.01, by: A.key, burst: K.open ?? 0.85 });
        ev((n - 1) * gapT + 0.02, "splinter");
        if (KIND[kind].pad) ev((n - 1) * gapT + 0.35, "fall");
        add.push({ t: tb + 0.45, pose: K.after || "alert", blend: 0.3, _lk: 1 });
        return;
      }
    }

    // ---------------------------------------------------------------- 5. the door's open keys under the lock (mount post: after the barricade pass's assault keys)
    function keysUnder(S, r, o, base0, isB) {
      const lim = limitOf(S, r), dur = (S.shotDur || 4) + 0.6, base = (t) => clamp(keyAt(base0, t, r.D.kind === "roll" ? 1 : 0), 0, 1);
      const strain = r.strain.concat(listL(r.L.strain).map((w) => (Array.isArray(w) ? w : [w.from ?? w.t0, w.to ?? w.t1, w.force ?? 1])), listL(r.o.strain).map((w) => (Array.isArray(w) ? w : [w.from ?? w.t0, w.to ?? w.t1, w.force ?? 1])));
      const brk = r.acts.filter((a) => a.tb != null), opens = r.tl.filter((e) => e.t > -1e8 && e.state !== "locked");
      const rand = rng(hash("lk" + r.name + (isB ? "b" : "") + S.seed));
      const jolts = []; // [t, kind]
      for (const [a, b, f, , hit] of strain) {
        if (hit) { jolts.push([a, f || 1, true]); continue; }
        for (let tj = a; tj < b; tj += 0.22 + 0.14 * rand()) jolts.push([tj, f || 1, false]);
      }
      const inStrain = (t) => strain.some(([a, b, , , hit]) => !hit && t >= a && t < b);
      const pushes = strain.filter(([, , , , hit, soft]) => !hit && !soft); // the dead / a crowd pushing: an unlocked door gives way
      if (!isB) { let lastEv = -9; for (const [tj, F, hit] of jolts) if (lockedAt(r, tj) && !hit && tj - lastEv >= 0.42) { lastEv = tj; evL(S, { t: tj, kind: "rattle", door: r.name, chain: !!(KIND[r.L.kind].chain || KIND[r.L.kind].pair), force: F }); } }
      const last = (t) => { let e = null; for (const x of opens) if (x.t <= t) e = x; return e; };
      const wasLocked = (T) => { let s = r.tl[0].state; for (const e of r.tl) if (e.t < T) s = e.state; return s === "locked"; };
      const f = (t) => {
        const b = base(t);
        if (lockedAt(r, t)) {
          let v = Math.min(b, lim);
          for (const [tj, F, hit] of jolts) { const a = t - tj; if (a < 0 || a > 0.3) continue; const pk = Math.min(lim, (hit ? 1 : 0.85) * lim + 0.002 * F); v = Math.max(v, a < 0.06 ? pk * (a / 0.06) : pk * (1 - 0.45 * smooth((a - 0.06) / 0.24))); }
          if (inStrain(t)) v = Math.max(v, lim * 0.5);
          return v;
        }
        const e = last(t); if (!e || !wasLocked(e.t)) return b;
        let v = b, a = t - e.t;
        const B = brk.find((x) => Math.abs(x.tb - e.t) < 0.02);
        if (B && B.burst != null) v = Math.max(v, lim + (B.burst - lim) * easeOut(a / 0.2) - 0.07 * smooth(clamp((a - 0.2) / 0.5, 0, 1)));
        else if (B && B.ajar != null) v = Math.max(v, Math.min(1, lim + B.ajar * easeOut(a / 0.15)));
        const P0 = pushes.filter(([s0, s1]) => s0 <= t && (s1 > e.t || s0 >= e.t)); // a push still on when it opened, or one after
        if (P0.length) { const s0 = Math.max(e.t, Math.min(...P0.map((w) => w[0]))); v = Math.max(v, lim + ((r.L.burst ?? 0.9) - lim) * easeOut((t - s0) / 0.35)); }
        if (b > lim && a < 0.35 && !B) v = Math.min(v, lim + (b - lim) * smooth(a / 0.35));
        return v;
      };
      // anything to change?
      let need = jolts.length > 0 || brk.length > 0;
      const T0 = [0, ...(Array.isArray(base0) ? base0.map((k) => k[0]) : []), ...r.tl.map((e) => e.t).filter((x) => x > -1e8)];
      if (!need) for (let t = 0; t <= dur; t += 1 / 30) if (Math.abs(f(t) - base(t)) > 1e-4) { need = true; break; }
      for (let t = 0; t <= dur; t += 1 / 30) if (lockedAt(r, t) && base(t) > lim + 0.02 && !inStrain(t)) { if (!isB) r.over.push(r1L(t)); }
      if (!need) return null;
      const ts = new Set(T0.filter((x) => x >= 0 && x <= dur).map((x) => +x.toFixed(4)));
      for (let t = 0; t <= dur + 1e-6; t += 1 / 30) ts.add(+t.toFixed(4));
      for (const [tj] of jolts) for (const d of [0, 0.06, 0.15, 0.3]) ts.add(+(tj + d).toFixed(4));
      for (const e of r.tl) if (e.t > -1e8) for (const d of [-0.001, 0, 0.1, 0.2, 0.35]) ts.add(+(e.t + d).toFixed(4));
      const K = [...ts].filter((x) => x >= 0).sort((a, b) => a - b).map((t) => [t, +f(t).toFixed(4)]);
      // drop keys a straight line through their neighbours already gives
      const out = [K[0]];
      for (let i = 1; i < K.length - 1; i++) { const a = out[out.length - 1], b = K[i], c = K[i + 1]; const u = (b[0] - a[0]) / (c[0] - a[0] || 1); if (Math.abs(a[1] + (c[1] - a[1]) * u - b[1]) > 1e-4) out.push(b); }
      out.push(K[K.length - 1]);
      const amp = clamp(kpxOf(S, r) * 1.1, 1, 3.2);
      return { open: out, shake: jolts.filter(([tj]) => lockedAt(r, tj)).map(([tj, F, hit]) => [r1L(tj * 100) / 100, hit ? 0.28 : 0.16, +(amp * (hit ? 1.8 : 1) * Math.min(1.4, F)).toFixed(2)]) };
    }
    function origL(o) { if (!o._origLk) hidL(o, "_origLk", { open: o.open, shake: o.shake }); else { o.open = o._origLk.open; o.shake = o._origLk.shake; if (o.open === undefined) delete o.open; if (o.shake === undefined) delete o.shake; } }

    // ---------------------------------------------------------------- 6. mount hooks
    function preL(S) {
      if (!S.objs.some((x) => x.o && x.o.door && DOOR_T[x.o.type] && x.o.lock) && !Object.values(plateMeta(S.plate).doors || {}).some((d) => d && d.lock) && !S.list.some((A) => (A.do || []).some((q) => STEPS.some((k) => q[k] != null && q[k] !== false)))) return;
      S._lk = { ev: [] };
      for (const ob of S.objs) if (ob.o && DOOR_T[ob.o.type] && ob.o._origLk) origL(ob.o);
      records(S);
      expandSteps(S);
    }
    function postL(S) {
      if (!S._lk) return;
      const R = S._lkR, seen = new Set();
      for (const name of Object.keys(R)) {
        const r = R[name]; if (seen.has(r)) continue; seen.add(r);
        for (const [o, isB] of [[r.o, false], ...(r.pair ? [[r.pair.o, true]] : [])]) {
          origL(o);
          const res = keysUnder(S, r, o, o.open, isB);
          if (res) { o.open = res.open; if (res.shake.length) o.shake = [...(o.shake || []), ...res.shake]; }
        }
        // the arms through the chain's gap (barricade pass gap_arms, shape slit), from the first strain
        if (r.L.arms && OBJ.gap_arms) {
          const A0 = typeof r.L.arms === "object" ? r.L.arms : {}, st = r.strain.concat(listL(r.L.strain), listL(r.o.strain)).map((w) => (Array.isArray(w) ? w[0] : w.from ?? w.t0)).filter((x) => x != null).sort((a, b) => a - b);
          if (st.length) {
            const go = { type: "gap_arms", id: `${r.name}_lkarms`, shape: "slit", doors: r.pair ? [r.name, r.pair.name] : [r.name], n: A0.n ?? 3, at: (A0.at ?? st[0]) + 0.15, faces: A0.faces, actors: A0.actors, side: A0.side, _stage: S };
            if (A0.until != null) go.until = A0.until;
            const g = el("g", {}, null); S.objs.push({ o: go, g, E: OBJ.gap_arms.make(g, go, sidL(S.shot.id) + "lka" + sidL(r.name)), sortable: true }); hidL(go, "_h46", {});
          }
        }
        // the keypad on the wall beside the door (E034's steel keypad, reused): code typed by the `keypad` step
        if (r.L.kind === "keypad" && OBJ.keypad) {
          const P = workPt(S, r, "keypad"), k = kpxOf(S, r), act = r.acts.find((a) => a.act === "keypad");
          const tries = act ? act.tries : [null];
          tries.forEach((Tr, i) => {
            const kp = { type: "keypad", x: r1L(P[0]), y: r1L(P[1]), w: r1L(18 * k * (r.L.size ?? 2)), code: Tr ? Tr.code : String(r.L.code ?? "4071"), glow: false, _stage: S };
            if (Tr) { kp.keys = [Tr.t0, Tr.t1]; if (Tr.ok) kp.ok = Tr.t1 + 0.1; if (i > 0) kp.at = tries[i - 1].t1 + 0.5; if (!Tr.ok) kp.until = Tr.t1 + 0.5; }
            if (r.L.side === "in") return;
            const g = el("g", {}, S.back); S.objs.push({ o: kp, g, E: OBJ.keypad.make(g, kp, `${sidL(S.shot.id)}lkk${i}${sidL(r.name)}`), sortable: false });
          });
        }
        // the hardware lives in the door's own group (above its leaf, under its tint): same z as the door
        const E = r.ob.E; if (E && E.G && !E._lkG) { const G = el("g", {}, null); E.G.insertBefore(G, E.tint || null); hidL(E, "_lkG", G); hidL(E, "_lkP", []); }
        if (E) hidL(E, "_lk", r);
        if (r.L.painted !== true && r.L.side !== "in") { const zr = raiseZ(S, r); if (zr != null) { if (E) hidL(E, "_lkRaise", zr); if (r.pair && r.pair.ob.E) hidL(r.pair.ob.E, "_lkRaise", zr); } }
        if (r.L.painted && typeof r.L.painted === "object" && r.L.painted.patch) makePatch(S, r);
      }
    }
    function raiseZ(S, r) {
      const st = S.shot.stage, off = new Set(st.fgOff || []), fgs = ((plateMeta(S.plate).fg || []).filter((f) => !off.has(f.id))).concat(st.fg || []);
      const qs = [r.D.quad, ...(r.pair ? [r.pair.D.quad] : [])], bb = (P) => [Math.min(...P.map((p) => p[0])), Math.min(...P.map((p) => p[1])), Math.max(...P.map((p) => p[0])), Math.max(...P.map((p) => p[1]))];
      const base = Math.max(...qs.map((Q) => Math.max(...Q.map((p) => p[1])))); let z = null;
      // only the cut-outs OF the leaf (≥ 60 % of the piece's box inside the leaf's box): frames / posts beside it keep their order
      const inside = (a, b) => { const w = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])), h = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])); return (w * h) / Math.max(1, (a[2] - a[0]) * (a[3] - a[1])); };
      for (const f of fgs) { if (f.z == null || !f.poly || f.z < base - 40 || f.z > base + 40) continue; const a = bb(f.poly); if (qs.some((Q) => inside(a, bb(Q)) >= 0.6)) z = Math.max(z ?? -1e9, f.z + 0.5); }
      return z;
    }
    // painted: { patch: [{ poly (stage px, the door CLOSED), from: [dx, dy] }] } — the hardware painted on the plate is covered by the plate
    // copied from an offset (a clean stretch of the same mesh / panel: keep the offset a whole number of mesh cells, along the posts),
    // cut by each leaf and moved with it (the part outside the leaves stays); the engine's hardware is drawn over it from the first frame
    function makePatch(S, r) {
      if (r.D.kind === "roll") { warnL(S, `lock "${r.name}": painted.patch is not supported on a roll shutter`); return; }
      const parts = listL(r.L.painted.patch).filter((p) => p && Array.isArray(p.poly) && p.poly.length >= 3), id0 = sidL(S.shot.id) + "lkq" + sidL(r.name);
      const leaves = [{ name: r.name, D: r.D, o: r.o, E: r.ob.E }, ...(r.pair ? [{ name: r.pair.name, D: r.pair.D, o: r.pair.o, E: r.pair.ob.E }] : [])];
      const fill = (parent, tag) => parts.forEach((p, i) => { const cp = el("clipPath", { id: `${id0}${tag}p${i}` }, parent._defs); el("polygon", { points: p.poly.map(PL).join(" ") }, cp); const g = el("g", { "clip-path": `url(#${id0}${tag}p${i})` }, parent); const f = p.from || [0, -40]; plateImage(S, g, { transform: `translate(${-f[0]},${-f[1]})` }); });
      leaves.forEach((Lf, j) => {
        const E = Lf.E; if (!E || !E.G) return;
        const defs = el("defs", {}, E.G), tg = el("g", {}, null); E.G.insertBefore(tg, E._lkG || E.tint || null);
        const cp = el("clipPath", { id: `${id0}l${j}` }, defs); el("polygon", { points: Lf.D.quad.map(PL).join(" ") }, cp);
        const cg = el("g", { "clip-path": `url(#${id0}l${j})` }, tg); hidL(cg, "_defs", defs); fill(cg, "l" + j);
        hidL(E, "_lkPatch", { D: Lf.D, o: Lf.o, g: tg });
      });
      const E = r.ob.E; if (!E || !E.G) return; // the part between / beside the leaves: fixed
      const defs = el("defs", {}, E.G), cp = el("clipPath", { id: `${id0}x` }, defs);
      el("path", { d: "M-200,-200H2200V1400H-200Z" + leaves.map((Lf) => polyD(Lf.D.quad)).join(""), "clip-rule": "evenodd" }, cp);
      const xg = el("g", { "clip-path": `url(#${id0}x)` }, null); E.G.insertBefore(xg, E._lkG || E.tint || null); hidL(xg, "_defs", defs); fill(xg, "x");
    }
    HOOKS.onMount("locks", { pre: preL, post: postL });

    // ---------------------------------------------------------------- 7. drawing the hardware
    function poolL(E, cmds) {
      const G = E._lkG, P = E._lkP;
      while (P.length < cmds.length) P.push(el("path", { "stroke-linejoin": "round", "stroke-linecap": "round" }, G));
      P.forEach((p, i) => {
        const c = cmds[i]; if (!c) { p.setAttribute("d", "M0,0"); p.setAttribute("opacity", 0); return; }
        p.setAttribute("d", c.d); p.setAttribute("fill", c.fill || "none"); p.setAttribute("stroke", c.stroke || INK); p.setAttribute("stroke-width", qL(c.sw ?? 1)); p.setAttribute("opacity", c.op ?? 1);
        if (c.dash) p.setAttribute("stroke-dasharray", c.dash); else p.removeAttribute("stroke-dasharray");
        if (c.cap) p.setAttribute("stroke-linecap", c.cap); else p.setAttribute("stroke-linecap", "round");
      });
    }
    const polyD = (pts) => pts.map((p, i) => (i ? "L" : "M") + PL(p)).join("") + "Z";
    const rot = (c, p, a, s) => { const ca = Math.cos(a), sa = Math.sin(a); return [c[0] + (p[0] * ca - p[1] * sa) * s, c[1] + (p[0] * sa + p[1] * ca) * s]; };
    // a padlock hanging from `c` (its shackle top), s px per cm, turned by `a`; open = the shackle out of the body
    function padlock(cmds, c, s, a, open, op = 1) {
      const R = (x, y) => rot(c, [x, y], a, s), body = [R(-2.8, 3.6), R(2.8, 3.6), R(2.8, 8.4), R(-2.8, 8.4)];
      const sh = open ? `M${PL(R(-1.8, 3.8))}L${PL(R(-1.8, 0.3))}C${PL(R(-1.8, -2.1))} ${PL(R(1.8, -2.1))} ${PL(R(1.8, 0.3))}L${PL(R(1.8, 1.4))}` : `M${PL(R(-1.8, 3.8))}L${PL(R(-1.8, 1.7))}C${PL(R(-1.8, -0.6))} ${PL(R(1.8, -0.6))} ${PL(R(1.8, 1.7))}L${PL(R(1.8, 3.8))}`;
      cmds.push({ d: sh, sw: 1.5 * s + 1, op }, { d: sh, stroke: STEEL, sw: 0.9 * s, op });
      cmds.push({ d: polyD(body), fill: BRASS, sw: Math.max(0.8, 0.35 * s), op });
      const kh = R(0, 5.6); cmds.push({ d: `M${PL(kh)}L${PL(R(0, 6.9))}`, stroke: "#2a2216", sw: 0.7 * s, op });
      cmds.push({ d: `M${PL(R(-2.2, 4.2))}L${PL(R(-2.2, 7.8))}`, stroke: "#f3d27a", sw: 0.45 * s, op });
    }
    // the chain look is the restraints pass's (H2Stage.RST.CHAIN: steel colour, link dash, ink rim; one span = RST.chainD), so a chained
    // gate and a chained prisoner are the same chain; `w` = the link width in px, `col` overrides the steel
    const RSTc = () => (window.H2Stage && window.H2Stage.RST) || null;
    function chainD(cmds, d, w, op = 1, col) {
      const C = (RSTc() && RSTc().CHAIN) || { col: STEEL, dash: [1.7, 0.8], ink: 1.1 }, u = w / ((C.width || 1.35) || 1);
      cmds.push({ d, sw: w + C.ink, op, cap: "round" }, { d, stroke: col || C.col, sw: w, op, dash: `${qL(C.dash[0] * u)} ${qL(C.dash[1] * u)}`, cap: "butt" });
    }
    // a loop round two points a, b (a wrapped chain / tie): an ellipse along a→b, rx past the points, ry its depth, `drop` sags it
    function loopD(a, b, ex, ry, drop) {
      const m = LL(a, b, 0.5), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = [dx / L, dy / L], uy = [-ux[1], ux[0]], rx = L / 2 + ex;
      const P = (an) => [m[0] + ux[0] * Math.cos(an) * rx + uy[0] * Math.sin(an) * ry, m[1] + drop + ux[1] * Math.cos(an) * rx + uy[1] * Math.sin(an) * ry + (Math.sin(an) > 0 ? Math.sin(an) * drop * 0.6 : 0)];
      let d = ""; for (let i = 0; i <= 24; i++) d += (i ? "L" : "M") + PL(P((i / 24) * 6.2832));
      return { d, bottom: P(Math.PI / 2) };
    }
    const fallY = (t0, t, y0, yf, g) => { const a = Math.max(0, t - t0), y = y0 + 0.5 * g * a * a; if (y < yf) return { y, landed: false, a }; const tl = Math.sqrt((2 * (yf - y0)) / g), b = a - tl; return { y: yf - Math.max(0, Math.sin(Math.min(1, b / 0.16) * Math.PI)) * (yf - y0) * 0.06, landed: true, a: b }; };

    function drawLock(E, o, t, on, S) {
      const r = E._lk; if (!r || !E._lkG) return;
      S = S || o._stage;
      if (!on || r.L.painted === true) { E._lkG.setAttribute("opacity", 0); return; }
      const L = r.L, kind = L.kind, st = stateAt(r, t), k = kpxOf(S, r), SZ = L.size ?? 2, s = k * SZ;
      const G = geomOf(r.D, r.o, t), GB = r.pair ? geomOf(r.pair.D, r.pair.o, t) : null;
      const [e0, w0] = frameOf(r), Wcm = DST(G.cf[0], G.ch[0]) / k, Hcm = DST(G.cf[0], G.cf[1]) / k;
      const at = (G0, ecm, wcm, closed) => ptG(G0, e0 + ecm / Wcm, w0 + wcm / Hcm, closed); // cm from the lock point: + toward the hinge, + down
      const floorY = Math.max(G.cf[0][1], G.cf[1][1]) + 3 * k, frac = clamp(G.v / Math.max(1e-4, limitOf(S, r)), 0, 1);
      const cmds = [], op = L.side === "in" ? (r.o.seeThrough || L.see ? 0.6 : 0) : 1, metalW = Math.max(1, ((RSTc() && RSTc().CHAIN && RSTc().CHAIN.width) || 1.35) * k * 1.8 * (SZ / 2) * 0.9);
      const act = (name) => r.acts.find((a) => a.act === name && t >= a.t0 - 0.6 && t <= (a.t1 ?? a.t0) + 99);
      const broken = st === "broken" ? r.acts.find((a) => a.tb != null && a.tb <= t + 1e-6) : null;
      const shakeA = (r.o.shake || []).reduce((acc, [a, d, amp]) => acc + (t >= a && t < a + d ? Math.sin((t - a) * 40) * 0.12 * (1 - (t - a) / d) * Math.min(2, amp) : 0), 0);
      const fallPad = (p0, a0, open) => { // the padlock dropping from p0 after the break
        const B = broken; if (!B) return false; const g = 980 * k, F = fallY(B.tb, t, p0[1], floorY - 6 * s, g), dx = (B.act === "shot" ? 9 : 4) * s * Math.min(1, (t - B.tb) / 0.3) * (r.acts.find((x) => x.act === B.act).by ? 1 : 1);
        padlock(cmds, [p0[0] + dx, F.y], s, F.landed ? 1.35 : a0 + (t - B.tb) * 9, open, op); return true;
      };
      if (kind === "padlock_hasp") {
        // staple on the jamb, the hasp strap on the leaf over it, the padlock through the staple
        const st0 = at(G, -3, 0, true), sw = Math.max(0.9, 0.5 * s);
        const torn = broken && broken.act === "pry";
        if (!torn) cmds.push({ d: `M${PL(ADD(st0, [-1.1 * s, 0]))}C${PL(ADD(st0, [-1.1 * s, -2 * s]))} ${PL(ADD(st0, [1.1 * s, -2 * s]))} ${PL(ADD(st0, [1.1 * s, 0]))}`, sw: sw + 1, op }, { d: `M${PL(ADD(st0, [-1.1 * s, 0]))}C${PL(ADD(st0, [-1.1 * s, -2 * s]))} ${PL(ADD(st0, [1.1 * s, -2 * s]))} ${PL(ADD(st0, [1.1 * s, 0]))}`, stroke: STEEL, sw, op });
        const open = st !== "locked" && !broken;
        const strap = torn ? [at(G, 8, -1.2), at(G, 9, 1.2), at(G, 2, 9.5), at(G, 0.8, 7.6)] : open ? [at(G, 6.5, -1.3), at(G, 8.8, -1.3), at(G, 8.8, 9.5), at(G, 6.5, 9.5)] : [at(G, 8.5, -1.4), at(G, -4.2, -1.4), at(G, -4.2, 1.4), at(G, 8.5, 1.4)];
        cmds.push({ d: polyD(strap), fill: "#7d858b", sw: Math.max(0.8, 0.4 * s), op });
        if (!open && !torn) { const sl = [at(G, -2.2, -0.6), at(G, -3.8, -0.6), at(G, -3.8, 0.6), at(G, -2.2, 0.6)]; cmds.push({ d: polyD(sl), fill: DARK, stroke: "none", sw: 0, op }); }
        cmds.push({ d: `M${PL(at(G, 8.5, -1.4))}L${PL(at(G, 8.5, 1.4))}`, stroke: DARK, sw: Math.max(1, 0.9 * s), op });
        if (torn) { cmds.push({ d: `M${PL(at(G, 7, -1.5, true))}l${qL(-1.5 * s)},${qL(-1.4 * s)}M${PL(at(G, 7.5, 1.6, true))}l${qL(1.2 * s)},${qL(1.6 * s)}`, stroke: "#c9a77a", sw: 0.8 * s, op }); fallPad(ADD(st0, [0, 0.4 * s]), 0, false); }
        else if (broken) fallPad(ADD(st0, [0, 0.4 * s]), 0, broken.act === "cut");
        else padlock(cmds, ADD(st0, [0, 0.4 * s]), s, shakeA * 2 + (open ? 0.12 : 0), open, op);
      } else if (kind === "chain_padlock" || kind === "zip_handles") {
        const tie = kind === "zip_handles", A0 = ptG(G, Math.max(0, e0) + (tie ? 0.0 : 0), w0), B0 = GB ? ptG(GB, Math.max(0, e0), w0) : at(G, -3, 0, true);
        const gapCm = (DST(A0, B0) - DST(ptG(G, Math.max(0, e0), w0, true), GB ? ptG(GB, Math.max(0, e0), w0, true) : at(G, -3, 0, true))) / k, lenCm = L.len != null ? L.len * 100 : KIND[kind].gap;
        const taut = Math.max(frac, clamp(gapCm / Math.max(1, lenCm), 0, 1)), col = tie ? ({ rope: "#b9a27a", belt: "#5a3b22" })[L.by] || "#1d1d1f" : L.color || STEEL;
        const wrap = act("wrap"), off = act("chain_off"), n = tie ? (L.by === "belt" ? 1 : 2) : 3;
        let p = 1; if (wrap && t < wrap.t1) p = clamp((t - wrap.t0) / (wrap.t1 - wrap.t0), 0, 1); else if (st !== "locked" && !broken && !(off && t < off.t1) && r.tl.every((e) => e.t <= -1e8 || e.state !== "locked" || e.t > t)) p = st === "locked" ? 1 : r.tl[0].state === "locked" || wrap ? 1 : 0;
        const freeAt = st !== "locked" ? (broken ? broken.tb + (broken.act === "shot" ? 0.03 : 0.05) : off ? off.t0 : null) : null;
        const gone = st !== "locked" && !broken && !off && !(wrap && t < wrap.t1) && r.tl[0].state !== "locked" && !wrap;
        if (!gone) {
          const g = 980 * k, falling = freeAt != null && t >= freeAt, mid = LL(A0, B0, 0.5);
          if (!falling) {
            const shown = Math.ceil(p * n - 1e-6);
            for (let i = 0; i < shown; i++) {
              const ry = (tie ? 1.2 : 1.6 + 0.45 * i) * s * (1 - 0.6 * taut), ex = (tie ? 1.8 : 2.2) * s * (1 - 0.5 * taut);
              const lp = loopD(A0, B0, ex, ry, (i * 1.0 - (n - 1) * 0.5) * s * 0.9 + 0.8 * s);
              if (tie) { cmds.push({ d: lp.d, sw: (L.by === "belt" ? 1.6 : 0.8) * s + 1.1, op }, { d: lp.d, stroke: col, sw: (L.by === "belt" ? 1.6 : 0.8) * s, op }); }
              else chainD(cmds, lp.d, metalW, op, L.color || null);
            }
            if (wrap && t < wrap.t1) { const Hd = S.actors[wrap.by], hp = Hd && Hd.handPx && Hd.handPx[1]; if (hp) chainD(cmds, `M${PL(LL(A0, B0, 0.5))}Q${PL(ADD(LL(LL(A0, B0, 0.5), hp, 0.5), [0, 6 * s]))} ${PL(hp)}`, metalW, op, col); }
            const bot = ADD(mid, [0, (1.6 + 0.45 * (n - 1)) * s * (1 - 0.6 * taut) + 2 * s]);
            if (tie) { if (p >= 1) cmds.push({ d: `M${PL(bot)}l${qL(0.6 * s)},${qL(2.4 * s)}`, stroke: col, sw: 0.7 * s + 0.6, op }); if (L.by === "belt" && p >= 1) cmds.push({ d: polyD([ADD(mid, [-1.2 * s, -1 * s]), ADD(mid, [1.2 * s, -1 * s]), ADD(mid, [1.2 * s, 1 * s]), ADD(mid, [-1.2 * s, 1 * s])]), fill: "#c7a24a", sw: 0.5 * s, op }); }
            else if (p >= 0.92 || !wrap) { chainD(cmds, `M${PL(ADD(bot, [-0.8 * s, -2 * s]))}L${PL(ADD(bot, [0.3 * s, 0.2 * s]))}`, metalW, op, col); padlock(cmds, ADD(bot, [0.3 * s, 0]), s, shakeA * 2.5 + 0.08, st !== "locked", op); }
          } else { // the chain / the tie dropping off the gate and lying in a heap at its foot
            const F = fallY(freeAt, t, mid[1], floorY - 1.5 * s, g), c = [mid[0], F.y], sp = F.landed ? 1 : 0.4 + 0.6 * clamp((t - freeAt) / 0.25, 0, 1);
            if (tie) { const cutL = `M${PL(ADD(c, [-4 * s * sp, -1 * s]))}Q${PL(ADD(c, [-1.5 * s, 1.4 * s]))} ${PL(ADD(c, [-0.4 * s, 0.5 * s]))}M${PL(ADD(c, [0.6 * s, 0.3 * s]))}Q${PL(ADD(c, [2 * s, 1.5 * s]))} ${PL(ADD(c, [4.2 * s * sp, -0.6 * s]))}`; cmds.push({ d: cutL, sw: 0.8 * s + 1.1, op }, { d: cutL, stroke: col, sw: 0.8 * s, op }); }
            else {
              let d = ""; for (let i = 0; i < 4; i++) { const cx = c[0] + (i - 1.5) * 2.4 * s * sp, cy = c[1] - (i % 2) * 0.7 * s, rx = 2.6 * s, ry = (F.landed ? 0.9 : 1.8) * s; d += `M${PL([cx - rx, cy])}A${qL(rx)},${qL(ry)} 0 1,0 ${PL([cx + rx, cy])}A${qL(rx)},${qL(ry)} 0 1,0 ${PL([cx - rx, cy])}`; }
              chainD(cmds, d, metalW, op, col);
              const cut = broken && (broken.act === "cut" || broken.act === "shot");
              padlock(cmds, ADD(c, [4.5 * s, -(F.landed ? 2.2 : 0) * s]), s, F.landed ? 1.4 : 0.4, !cut, op);
            }
          }
        }
      } else if (kind === "bolt") {
        const B = act("bolt"), locked = st === "locked" || (broken && false);
        let xb = locked ? -5 : 4; // the bar's free end: in the keeper on the jamb (−5 cm past the edge) or drawn back
        if (B && t >= B.t0 && t < B.t1) { const u = smooth((t - B.t0) / (B.t1 - B.t0)); xb = B.to === "locked" ? lerp(4, -5, u) : lerp(-5, 4, u); }
        if (broken) xb = 4;
        const keep = [at(G, -3, -1.9, true), at(G, -7, -1.9, true), at(G, -7, 1.9, true), at(G, -3, 1.9, true)];
        cmds.push({ d: polyD(keep), fill: "#6f777d", sw: Math.max(0.8, 0.4 * s), op: broken && broken.act !== "shot" ? 0 : op });
        if (broken && broken.act !== "shot") cmds.push({ d: `M${PL(at(G, -4, -2.6, true))}l${qL(-1.4 * s)},${qL(-1 * s)}M${PL(at(G, -4.5, 2.4, true))}l${qL(-1.6 * s)},${qL(1.2 * s)}`, stroke: "#c9a77a", sw: 0.8 * s, op });
        cmds.push({ d: polyD([at(G, 5, -1.6), at(G, 16, -1.6), at(G, 16, 1.6), at(G, 5, 1.6)]), fill: "#7d858b", sw: Math.max(0.8, 0.4 * s), op });
        const bar = `M${PL(at(G, 15, 0))}L${PL(at(G, xb, 0))}`; cmds.push({ d: bar, sw: 1.4 * s + 1.1, op }, { d: bar, stroke: "#c9cdd1", sw: 1.4 * s, op });
        const kn = at(G, lerp(xb, 15, 0.45), 0); cmds.push({ d: `M${PL(kn)}L${PL(ADD(kn, [0, -2.8 * s]))}`, sw: 0.9 * s + 1, op }, { d: `M${PL(kn)}L${PL(ADD(kn, [0, -2.8 * s]))}`, stroke: "#c9cdd1", sw: 0.9 * s, op });
      } else if (kind === "deadbolt") {
        const c = at(G, 0, 0), U = act("unlock") || act("lock") || act("pick"), ring = []; for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832; ring.push(at(G, Math.cos(a) * 2.6, Math.sin(a) * 2.6)); }
        cmds.push({ d: polyD(ring), fill: BRASS, sw: Math.max(0.8, 0.4 * s), op });
        let ang = st === "locked" ? 0 : Math.PI / 2; if (U && t >= U.t0 && t < U.t1) ang = (U.act === "lock" ? 1 - smooth((t - U.t0) / (U.t1 - U.t0)) : smooth((t - U.t0) / (U.t1 - U.t0))) * Math.PI / 2;
        cmds.push({ d: `M${PL(rot(c, [0, -1.3], ang, s))}L${PL(rot(c, [0, 1.3], ang, s))}`, stroke: "#2a2216", sw: 0.6 * s, op });
        if (broken && broken.act !== "shot") cmds.push({ d: `M${PL(at(G, -1, -3, true))}l${qL(-1.6 * s)},${qL(-1.2 * s)}M${PL(at(G, -1.5, 3, true))}l${qL(-1.8 * s)},${qL(1.1 * s)}`, stroke: "#c9a77a", sw: 0.8 * s, op });
        if (broken && broken.act === "shot") cmds.push({ d: polyD(ring.map((p) => LL(c, p, 0.45))), fill: "#2a2216", stroke: "none", sw: 0, op });
      } else if (kind === "door_chain") {
        const pl = at(G, -4, 0, true), kb = at(G, 5, 0), lenCm = (L.len ?? 0.1) * 100 + DST(at(G, -4, 0, true), at(G, 5, 0, true)) / k;
        cmds.push({ d: polyD([at(G, -2.8, -3.2, true), at(G, -5.2, -3.2, true), at(G, -5.2, 3.2, true), at(G, -2.8, 3.2, true)]), fill: "#b8bfc5", sw: Math.max(0.8, 0.4 * s), op });
        cmds.push({ d: polyD([at(G, 3, -0.9), at(G, 14, -0.9), at(G, 14, 0.9), at(G, 3, 0.9)]), fill: "#b8bfc5", sw: Math.max(0.8, 0.4 * s), op });
        const torn = broken && broken.act !== "shot" && broken.act !== "cut";
        let end;
        if (st === "locked") end = kb;
        else if (broken && broken.act === "cut") end = null;
        else { const sw0 = Math.sin(t * 5) * 0.08 * Math.exp(-Math.max(0, t - (r.tl[r.tl.length - 1].t || 0)) * 2); end = ADD(pl, [Math.sin(sw0) * lenCm * k, Math.cos(sw0) * lenCm * k]); }
        if (torn) end = ADD(pl, [0, lenCm * k]);
        if (end) {
          const dd = DST(pl, end), len = st === "locked" ? dd + (lenCm * k - dd) * Math.max(0, 1 - frac / 0.8) ** 1.5 : lenCm * k, CD = RSTc() && RSTc().chainD ? RSTc().chainD(pl, end, len) : null;
          chainD(cmds, CD ? CD.d : `M${PL(pl)}L${PL(end)}`, metalW * 0.8, op);
          cmds.push({ d: `M${PL(ADD(end, [-0.8 * s, 0]))}A${qL(0.8 * s)},${qL(0.8 * s)} 0 1,0 ${PL(ADD(end, [0.8 * s, 0]))}A${qL(0.8 * s)},${qL(0.8 * s)} 0 1,0 ${PL(ADD(end, [-0.8 * s, 0]))}`, fill: "#c9cdd1", sw: 0.4 * s + 0.6, op });
        } else { const h1 = ADD(pl, [0, 3 * s]), h2 = ADD(kb, [0, 3 * s]); chainD(cmds, `M${PL(pl)}L${PL(h1)}M${PL(kb)}L${PL(h2)}`, metalW * 0.8, op); }
      } else if (kind === "crossbar") {
        const GB0 = GB, a0 = GB0 ? ptG(G, 1.05, w0, true) : ptG(G, 1.06, w0, true), b0 = GB0 ? ptG(GB0, 1.05, w0, true) : ptG(G, -0.07, w0, true);
        const on1 = act("bar_on"), off1 = act("bar_off"), hcm = 4.5;
        let ends = st === "locked" ? [a0, b0] : null;
        const lean = () => { const f = ADD(ptG(G, -0.12, 1, true), [0, 2 * k]), len = DST(a0, b0); return [f, ADD(f, [-Math.sin(0.25) * len * Math.sign(b0[0] - a0[0] || 1), -Math.cos(0.25) * len])]; };
        const held = (A, T) => { const Hd = A && S.actors[A]; const hp = Hd && Hd.handPx; if (!hp) return null; const m = LL(hp[0], hp[1], 0.5), len = DST(a0, b0), dx = Math.sign(b0[0] - a0[0]) || 1; return [ADD(m, [-dx * len * 0.5, 2]), ADD(m, [dx * len * 0.5, -2])]; };
        if (on1 && t >= on1.t0 && t < on1.tc) { const h = held(on1.by); const u = smooth(clamp((t - (on1.tc - 0.55)) / 0.55, 0, 1)); ends = h ? [LL(h[0], a0, u), LL(h[1], b0, u)] : u > 0.5 ? [a0, b0] : null; }
        else if (off1 && t >= off1.t0) { const h = held(off1.by), u = smooth(clamp((t - off1.t0) / 0.5, 0, 1)); if (t < off1.t1 + 0.3) ends = h ? [LL(a0, h[0], u), LL(b0, h[1], u)] : u < 0.5 ? [a0, b0] : null; else ends = off1.lean ? lean() : null; }
        else if (st !== "locked" && on1 && t < on1.t0) ends = lean();
        const bars = [a0, b0, ...(GB0 ? [ptG(G, 0.06, w0), ptG(GB0, 0.06, w0)] : [ptG(G, 0.5, w0)])];
        for (const p of bars) cmds.push({ d: polyD([ADD(p, [-1.6 * s, -(hcm + 1.4) * s]), ADD(p, [1.6 * s, -(hcm + 1.4) * s]), ADD(p, [1.6 * s, (hcm * 0.1) * s]), ADD(p, [-1.6 * s, (hcm * 0.1) * s])]), fill: "none", stroke: "#3c4247", sw: Math.max(1, 0.9 * s), op });
        if (ends) {
          const [p, q] = ends, dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, n0 = [-dy / l, dx / l], hh = (hcm / 2) * s * (n0[1] < 0 ? -1 : 1);
          cmds.push({ d: polyD([ADD(p, n0, -hh), ADD(q, n0, -hh), ADD(q, n0, hh), ADD(p, n0, hh)]), fill: L.color || "#8b6b45", sw: Math.max(1, 0.55 * s), op });
          cmds.push({ d: `M${PL(LL(ADD(p, n0, -hh * 0.3), ADD(q, n0, -hh * 0.3), 0.1))}L${PL(LL(ADD(p, n0, -hh * 0.3), ADD(q, n0, -hh * 0.3), 0.9))}`, stroke: "#6b5034", sw: 0.4 * s, op });
        }
        for (const p of bars) cmds.push({ d: `M${PL(ADD(p, [-1.6 * s, -(hcm + 1.4) * s]))}L${PL(ADD(p, [-1.6 * s, 0.4 * s]))}M${PL(ADD(p, [1.6 * s, -(hcm + 1.4) * s]))}L${PL(ADD(p, [1.6 * s, 0.4 * s]))}M${PL(ADD(p, [-1.6 * s, 0.4 * s]))}L${PL(ADD(p, [1.6 * s, 0.4 * s]))}`, stroke: "#3c4247", sw: Math.max(1, 0.9 * s), op });
      } else if (kind === "keypad") {
        const m0 = ptG(G, 0.0, 0.02, true), m1 = ptG(G, 0.22, 0.02, true), hh = 2.2 * s;
        cmds.push({ d: polyD([ADD(m0, [0, -hh * 0.2]), ADD(m1, [0, -hh * 0.2]), ADD(m1, [0, hh]), ADD(m0, [0, hh])]), fill: "#3a3f44", sw: Math.max(0.8, 0.4 * s), op });
        const K = act("keypad"), bad = K && K.tries.some((Tr) => !Tr.ok && t >= Tr.t1 + 0.1 && t < Tr.t1 + 0.5), led = st === "locked" ? (bad && Math.floor(t * 10) % 2 ? "#ff6a5a" : "#d8322b") : "#4fd36b";
        const lp = ADD(LL(m0, m1, 0.85), [0, hh * 0.4]); cmds.push({ d: `M${PL(ADD(lp, [-0.7 * s, 0]))}A${qL(0.7 * s)},${qL(0.7 * s)} 0 1,0 ${PL(ADD(lp, [0.7 * s, 0]))}A${qL(0.7 * s)},${qL(0.7 * s)} 0 1,0 ${PL(ADD(lp, [-0.7 * s, 0]))}`, fill: led, stroke: "none", sw: 0, op });
      }
      // the picks in the keyhole while he works the lock
      const pk = act("pick"); if (pk && t >= pk.t0 && t < pk.t1) { const c = kind === "deadbolt" ? at(G, 0, 0) : kind === "padlock_hasp" ? ADD(at(G, -3, 0, true), [0, 6.2 * s]) : ADD(workPt(S, r), [0.3 * s, 8 * s]), j = Math.sin(t * 31) * 0.5 * s, f = pk.face || 1; cmds.push({ d: `M${PL(c)}l${qL(-f * 4.6 * s)},${qL(j)}M${PL(ADD(c, [0, 0.9 * s]))}l${qL(-f * 3.6 * s)},${qL(1.6 * s)}`, stroke: "#d5d9dc", sw: Math.max(0.7, 0.3 * s), op }); }
      // the dropped keys (unlock with drop) lying under the lock until he picks them up
      for (const kd of r.acts.filter((a) => a.act === "keys_drop" && t >= a.t0 && t < a.t1)) { const F = fallY(kd.t0, t, kd.y - 40 * k, kd.y, 980 * k), c = [kd.x, F.y]; cmds.push({ d: `M${PL(ADD(c, [-1.4 * s, 0]))}A${qL(1.4 * s)},${qL(1.4 * s)} 0 1,0 ${PL(ADD(c, [1.4 * s, 0]))}A${qL(1.4 * s)},${qL(1.4 * s)} 0 1,0 ${PL(ADD(c, [-1.4 * s, 0]))}`, stroke: INK, sw: 0.5 * s + 0.6, op }, { d: `M${PL(ADD(c, [1.2 * s, 0.4 * s]))}l${qL(3 * s)},${qL(0.6 * s)}M${PL(ADD(c, [-0.6 * s, 1.2 * s]))}l${qL(1 * s)},${qL(2.6 * s)}`, stroke: BRASS, sw: 0.7 * s, op }); }
      // splinters off the jamb (kick / shoulder / pry) — a dry burst of chips, never more
      const B = broken && (broken.act === "kick" || broken.act === "shoulder" || broken.act === "pry") ? broken : null;
      if (B) { const a = t - B.tb, j = at(G, -2, 0, true), rr = rng(hash("lks" + r.name)); if (a >= 0 && a < 0.6) for (let i = 0; i < (B.act === "pry" ? 4 : 7); i++) { const an = -2.4 + rr() * 3.2, sp = (30 + 60 * rr()) * k, p = ADD(j, [Math.cos(an) * sp * a * (B.act === "kick" ? 1 : 0.7), Math.sin(an) * sp * a + 0.5 * 980 * k * a * a * 0.3]), l = (1.2 + rr()) * s; cmds.push({ d: `M${PL(p)}l${qL(l * Math.cos(an + i))},${qL(l * Math.sin(an + i))}`, stroke: "#c9a77a", sw: 0.7 * s, op: 1 - a / 0.6 }); } }
      E._lkG.setAttribute("opacity", 1);
      poolL(E, cmds);
    }
    for (const T of ["hinge", "slidedoor", "rolldoor"]) {
      const o0 = OBJ[T]; if (!o0) continue;
      const d0 = o0.draw;
      OBJ[T] = { ...o0, draw: (E, o, t, on, S) => {
        const res = d0(E, o, t, on, S);
        if (E && E._lkRaise != null && !(o.z != null) && (o._z == null || o._z < E._lkRaise)) o._z = E._lkRaise;
        if (E && E._lkPatch) { const P = E._lkPatch, G = geomOf(P.D, P.o, t), Q = P.D.quad; if (G.cur && G.cur.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))) { P.g.setAttribute("transform", affine([Q[0], Q[1], Q[3]], [G.cur[0], G.cur[1], G.cur[3]])); P.g.setAttribute("opacity", on ? 1 : 0); } else P.g.setAttribute("opacity", 0); }
        if (E && E._lk) drawLock(E, o, t, on, S);
        return res;
      } };
    }

    // ---------------------------------------------------------------- 8. what the pipeline reads
    function summary(S) {
      const out = {}; const R = S._lkR || {}, seen = new Set();
      for (const name of Object.keys(R)) {
        const r = R[name]; if (seen.has(r)) continue; seen.add(r);
        const dur = S.shotDur || 4;
        out[r.name] = { kind: r.L.kind, side: r.L.side, with: r.pair ? r.pair.name : null, start: stateAt(r, 0), end: stateAt(r, dur + 0.01), changes: r.tl.filter((e) => e.t > -1e8).map((e) => ({ t: r1L(e.t * 100) / 100, state: e.state, by: e.by, actor: e.actor || null })),
          lim: +limitOf(S, r).toFixed(4), lenCm: r.L.len != null ? r.L.len * 100 : KIND[r.L.kind].gap ?? KIND[r.L.kind].play, gapPx: +(((r.L.len != null ? r.L.len * 100 : KIND[r.L.kind].gap ?? KIND[r.L.kind].play)) * kpxOf(S, r)).toFixed(1), quad: r.D.quad, over: [...new Set(r.over)], strain: r.strain.length + listL(r.L.strain).length + listL(r.o.strain).length, warn: r.warn.slice(), carried: !!carried(S, r.name) };
      }
      return out;
    }
    window.H2Stage.LOCKS = { events: (S) => (S && S._lk ? S._lk.ev.slice().sort((a, b) => a.t - b.t) : []), summary, KIND, STEPS, warns: (S) => (S && S._lkwarn ? S._lkwarn.slice() : []) };
  }
