  // ---- H2-SP01 engine pass B (white security robots, 2026-11-19) — guide/robots.md "H2-SP01 security robots (engine pass B)". OPT-IN:
  // a shot changes only when an actor wears BODY security_robot (rig.js pass B) or uses the objects robot_fx / robot_bay / robot_wreck /
  // robot_wrecks. Gaits robot_walk / march / robot_run / low_run, falls robot_stiff / robot_slump / robot_legs (new names). Robots:
  // the strike field `cut` ("waist" | "head" | "chest" | "eye" | "arm" | "arm0" | "arm1" | "off") or the blow itself decides how a kill
  // takes it apart (stage writes `_death` / `_armsOff` on its body item at mount: a snapshot of the joints at the cut, so the cut-off
  // half / arm / head falls in stage space, seek-safe); robots never get the dust puff — sparks, white shards, a thin smoke wisp.
  {
    const RB = H.SP01B;
    const INKB = "#141414";
    const pthB = (g, attrs) => el("path", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", ...attrs }, g);
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2);
    const HIDB = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const isBot = (A) => !!(A && A.spec && RB && RB.isRobotSpec(A.spec));
    const botItem = (A) => A && A.F && (A.F.acc || []).find((x) => x.a && x.a.type === "security_robot");
    // ---- gaits (stride measured from the cycle: the planted foot does not slide)
    const regGait = (name, cyc, speed, cad) => {
      if (!CYCLE[cyc]) return;
      let travel = 0, prev = null;
      for (let k = 0; k <= 240; k++) { const J = joints(CYCLE[cyc](k / 240)); if (prev) for (const i of [0, 1]) travel += Math.max(0, prev[i] - J.foot[i][0]); prev = [J.foot[0][0], J.foot[1][0]]; }
      GAIT[name] = { stride: (travel > 5 ? travel : 60) * REF_S, cyc }; SPEED[name] = speed; if (cad) DEPTH_CAD[name] = cad;
    };
    regGait("robot_walk", "robot_walk", 100, 0.95); regGait("march", "robot_march", 92, 1.0); regGait("robot_run", "robot_run", 360, 1.45); regGait("low_run", "robot_low", 380, 1.5);
    // ---- falls (key poses after the hit; DOWN format)
    const RSTAND = { legs: [{ a: 5, k: 0 }, { a: -5, k: 0 }], arms: [{ a: 4, e: 5 }, { a: -3, e: 7 }] };
    DOWN.robot_stiff = [[{ ...RSTAND, rot: -4, pivot: [0, 0] }, 0.07], [{ ...RSTAND, rot: -34, pivot: [0, 0], arms: [{ a: 22, e: 4 }, { a: 14, e: 4 }] }, 0.36],
      [{ ...RSTAND, rot: -87, pivot: [0, 0], lift: 3.5, arms: [{ a: 32, e: 4 }, { a: 22, e: 6 }] }, 0.6], [{ ...RSTAND, rot: -90, pivot: [0, 0], lift: 3.5, ht: -4, arms: [{ a: 26, e: 6 }, { a: 18, e: 6 }] }, 0.72]];
    DOWN.robot_slump = [[{ lean: 4, bob: 6, ht: 20, legs: [{ a: 12, k: 24 }, { a: -10, k: 20 }], arms: [{ a: 20, e: 10 }, { a: 10, e: 14 }] }, 0.14],
      [{ lean: 24, bob: 20, ht: 30, legs: [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }], arms: [{ a: 14, e: 8 }, { a: 6, e: 10 }] }, 0.42], ["robot_slumped", 0.8]];
    DOWN.robot_legs = [[{ bob: 7, legs: [{ a: 10, k: 28 }, { a: -8, k: 22 }] }, 0.16], [{ bob: 20, lean: 4, legs: [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }] }, 0.46],
      [{ bob: 24, lean: -10, rot: -6, pivot: [0, 0], legs: [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }] }, 0.7]];
    const ROBOT_FALL = { waist: "robot_legs", chest: "robot_slump", eye: "robot_stiff", head: "crumple" };
    const BLADES = new Set(["laser_blade", "sword", "katana", "machete", "combat_knife", "kunai", "cleaver", "fire_axe", "axe"]);
    function propAtB(A, T) { let p = A.prop || null; for (const s of A.do || []) { if (s.t > T + 1e-6) break; if (s.prop !== undefined) p = s.prop; } return p ? (typeof p === "string" ? p : p.type) : null; }
    // the joints of an actor at shot time T (figure units) + its stage transform — the snapshot a cut-off piece falls from
    function snapAt(S, B, T) {
      const prev = CUR; CUR = S;
      try {
        const ta = aClock(B, T), st = actorState(B, ta, S.plate), J = actorJoints(B, st, ta, 1), hs = (st.rideS || st.sNow || 1) * (B.spec.height || 1), c = (p) => [p[0], p[1]];
        return { w: { x: st.x, y: st.y, s: hs, f: st.face === -1 ? -1 : 1 }, J0: { view: J.view || "side", hip: c(J.hip), neck: c(J.neck), sh: c(J.sh), up: c(J.up), knee: J.knee.map(c), foot: J.foot.map(c), toe: J.toe.map(c), elbow: J.elbow.map(c), hand: J.hand.map(c), head: { c: c(J.head.c), ang: J.head.ang } } };
      } finally { CUR = prev; }
    }
    const spineB = (J, s) => [J.hip[0] + J.up[0] * s * 30, J.hip[1] + J.up[1] * s * 30];
    const wPt = (sn, q) => [sn.w.x + sn.w.f * sn.w.s * q[0], sn.w.y + sn.w.s * q[1]];
    // where on the robot each kind of fx sits (figure units, from the snapshot)
    function fxPt(sn, kind, hand) {
      const J = sn.J0;
      if (kind === "waist") return spineB(J, 0.3);
      if (kind === "chest") return spineB(J, 0.66);
      if (kind === "eye") { const a = J.head.ang * Math.PI / 180, v = J.view === "front" ? [0, -0.9] : [6.2, -0.9]; return [J.head.c[0] + v[0] * Math.cos(a) - v[1] * Math.sin(a), J.head.c[1] + v[0] * Math.sin(a) + v[1] * Math.cos(a)]; }
      if (kind === "head") return [J.neck[0] + J.up[0] * 1.5, J.neck[1] + J.up[1] * 1.5];
      if (kind === "arm") return J.sh;
      return spineB(J, 0.6);
    }
    let fxN = 0;
    function addFx(S, o) { const g = el("g", {}, S.front); o._stage = S; S.objs.push({ o, g, E: OBJ.robot_fx.make(g, o, `${S.shot.id}rb${fxN++}`), sortable: false }); }
    // ---- mount, before every kit (H2_E025.mount chain): robot actors (gaits, idle, `robot` fields, strikes they throw), strikes AT robots
    // with `cut`, containers robot_bay { count | list } / robot_wrecks → single objects
    function preB(S) {
      const bots = S.list.filter(isBot);
      for (const A of bots) {
        if (A.idle === undefined) A.idle = false; // no breathing, no idle sway: a machine stands still
        const x = botItem(A); if (x && A.robot && typeof A.robot === "object") x.a = { ...x.a, ...A.robot };
        A.do = (A.do || []).map((q) => {
          let r = q;
          if (q.go) { const g = q.go.gait; const ng = !g || g === "walk" || g === "shamble" || g === "limp" ? "robot_walk" : g === "run" || g === "sprint" ? "robot_run" : g === "sneak" || g === "stalk" ? "low_run" : g; if (ng !== g) r = { ...r, go: { ...q.go, gait: ng } }; }
          if (q.strike) { const K = { vary: false, finisher: false, ...q.strike }; if (K.miss) K._miss = true; r = { ...r, strike: K }; }
          return r;
        });
      }
      if (bots.length) for (const A of S.list) {
        if (!(A.do || []).some((q) => q.strike && q.strike.cut && isBot(S.actors[q.strike.target]))) continue;
        A.do = A.do.map((q) => {
          const K = q.strike; if (!K || !K.cut || !isBot(S.actors[K.target])) return q;
          const cut = String(K.cut), K2 = { vary: false, finisher: false, ...K }, hit = { ...(K.hit || {}), rcut: cut };
          if (/^arm/.test(cut)) { K2.down = K.down ?? "legs"; if (K2.weight === "kill" || K2.weight == null) K2.weight = "heavy"; if (K2.pt == null) K2.pt = "shoulders"; hit.push = hit.push ?? 0; }
          else if (cut !== "off") { if (K2.weight == null) K2.weight = "kill"; if (hit.push == null) hit.push = cut === "eye" ? 8 : cut === "chest" ? 6 : 2; }
          K2.hit = hit;
          return { ...q, strike: K2 };
        });
      }
      // containers → single objects (each sorted with the actors at its own floor y)
      const add = [];
      for (const ob of S.objs) {
        const o = ob.o;
        if (o.type === "robot_bay" && (o.count > 1 || Array.isArray(o.list))) {
          const items = Array.isArray(o.list) ? o.list : Array.from({ length: o.count }, () => ({}));
          items.forEach((it, i) => { const { list, count, gap, ...base } = o; add.push({ ...base, x: (o.x ?? 960) + i * (o.gap ?? 120), ...it, id: `${o.id || "bay"}${i + 1}`, type: "robot_bay" }); });
        }
        if (o.type === "robot_wrecks") wreckList(S, o).forEach((w) => add.push(w));
      }
      add.forEach((o, k) => { const g = el("g", {}, null); o._stage = S; S.objs.push({ o, g, E: OBJ[o.type].make(g, o, `${S.shot.id}rw${k}`), sortable: o.type === "robot_wreck" }); });
    }
    HOOKS.onMount("sp01_b", { pre: preB });
    // ---- mount, after every kit: cuts, kill falls, sparks instead of dust, grips let go at the kill
    OBJ.__sp01Bpost = (S) => {
      const bots = S.list.filter(isBot); if (!bots.length) return;
      const keys = new Set(bots.map((b) => b.key));
      for (let i = S.objs.length - 1; i >= 0; i--) { const ob = S.objs[i]; if (ob.o.type === "bullet_hit" && ob.o.actor && keys.has(ob.o.actor)) { if (ob.g && ob.g.parentNode) ob.g.parentNode.removeChild(ob.g); S.objs.splice(i, 1); } }
      for (const B of bots) {
        const x = botItem(B); if (!x) continue;
        const hits = (B.do || []).filter((q) => q.hit).sort((a, b) => a.t - b.t), extra = [], offs = [];
        let death = null;
        for (const q of hits) {
          const Hh = q.hit, T = q.t, cut = Hh.rcut || Hh.cut || null, by = S.actors[Hh.by];
          const dir = Hh.dir || (by ? Math.sign(spotBefore(B, T).x - spotBefore(by, T).x) : 0) || -faceBefore(B, T) || 1;
          if (death && T >= death.t) continue;
          const sn = snapAt(S, B, T);
          if (cut && /^arm/.test(cut)) {
            const hand = cut === "arm0" ? 0 : cut === "arm1" ? 1 : Hh.arm ?? 1;
            if (offs.some((E) => E.hand === hand)) continue;
            offs.push({ t: T, hand, dir, ...sn, land: snapAt(S, B, T + 1.4).w.x });
            addFx(S, { type: "robot_fx", kind: "arm", at: T, _p: wPt(sn, fxPt(sn, "arm", hand)), _k: sn.w.s, _floor: sn.w.y, dir });
            continue;
          }
          const kill = (Hh.weight || "heavy") === "kill" && Hh.getup == null && Hh.down !== false && !(Hh.down && typeof Hh.down === "object" && Hh.down.alive);
          if (!kill) { addFx(S, { type: "robot_fx", kind: "hit", at: T, _p: wPt(sn, (Hh.kind === "bullet" ? fxPt(sn, Hh.pt === "head" ? "eye" : "chest") : fxPt(sn, "chest"))), _k: sn.w.s, _floor: sn.w.y, dir }); continue; }
          let kind = cut;
          if (!kind) {
            if ((Hh.kind || "melee") === "bullet") kind = /^(head|face|neck)$/.test(Hh.pt || "head") ? "eye" : "chest";
            else {
              const K = by && (by.do || []).find((r) => r.strike && r.strike.target === B.key && Math.abs(r.t - T) < 0.03);
              const pr = by ? propAtB(by, T) : null;
              if (K && pr && BLADES.has(pr)) { const bk = H.MATRIX ? H.MATRIX.blowKind(K.strike.pose) : "side"; kind = bk === "thrust" ? "chest" : bk === "down" || bk === "up" ? "head" : "waist"; }
              else kind = "off";
            }
          }
          death = { t: T, kind, dir, ...sn };
          if (kind === "head") { const s2 = snapAt(S, B, T + 1.4); death.neckLand = wPt(s2, s2.J0.neck)[0]; } // the helmet lands clear of the body
          const fall = ROBOT_FALL[kind];
          const dn = (B.do || []).find((r) => r.down && r.t >= T - 1e-6 && r.t <= T + 0.4);
          if (dn && fall) dn.down = { ...dn.down, style: fall, ...(fall === "robot_stiff" ? { dur: 0.95 } : {}) };
          const fk = kind === "waist" ? "cut" : kind === "head" ? "neck" : kind === "off" ? "hit" : kind;
          addFx(S, { type: "robot_fx", kind: fk, at: T, _p: wPt(sn, fxPt(sn, kind === "off" ? "chest" : kind)), _k: sn.w.s, _floor: sn.w.y, dir, _slash: kind === "waist" ? [sn.w.f * -sn.J0.up[1], sn.J0.up[0]] : null });
          // a grip it still holds lets go
          let gripOn = false; for (const r of B.do || []) { if (r.t > T) break; if (r.grip !== undefined) gripOn = !!r.grip; }
          if (gripOn) extra.push({ t: T + 0.02, grip: null });
        }
        if (extra.length) B.do = [...B.do, ...extra].sort((a, b) => a.t - b.t);
        if (death || offs.length) x.a = { ...x.a, ...(death ? { _death: death } : {}), ...(offs.length ? { _armsOff: offs } : {}) };
      }
    };
    // ---- OBJ robot_fx { x, y | actor + pt, at, kind: "cut" | "chest" | "eye" | "neck" | "arm" | "hit" | "shoulder" | "dent" | "sparks",
    //   sparks?, shards?, smoke?, dir?: ±1, size? (px per figure unit), floor? (stage y the shards land on), seed? } — machine damage:
    //   bright sparks on gravity arcs, white shell shards tumbling down to rest on the floor (blue glass for the eye strip), a thin
    //   smoke wisp; `cut` = a white-blue slash glow across the cut, `eye` = the strip popping, `dent` = wood chips + a dent mark that
    //   stays (a white arm hitting a gatepost), `arm` / `neck` = the stump sputters on. Stage adds these by itself for robot hits / kills.
    const FXK = {
      cut: { sparks: 26, shards: 14, smoke: 2, spread: 200, slash: true }, chest: { sparks: 22, shards: 5, smoke: 2, spread: 80 },
      eye: { sparks: 10, shards: 8, glass: true, smoke: 1, spread: 140, pop: true }, neck: { sparks: 18, shards: 6, smoke: 2, spread: 120, sputter: 0.8 },
      arm: { sparks: 14, shards: 5, smoke: 1, spread: 130, sputter: 1.3 }, hit: { sparks: 9, shards: 2, smoke: 0, spread: 100 },
      shoulder: { sparks: 12, shards: 4, smoke: 1, spread: 130 }, dent: { sparks: 3, chips: 9, smoke: 0, spread: 140, dent: true }, sparks: { sparks: 14, shards: 0, smoke: 0, spread: 360 },
    };
    OBJ.robot_fx = {
      make: (g, o, id) => {
        const E = { g, id, seed: hash(String(o.seed ?? id)) };
        E.slashGlow = pthB(g, { stroke: "#8fdcff", opacity: 0 }); E.slash = pthB(g, { stroke: "#ffffff", opacity: 0 });
        E.pop = el("circle", { r: 0, fill: "#ffffff", opacity: 0 }, g); E.popRing = el("circle", { r: 0, fill: "none", stroke: "#9fe6ff", opacity: 0 }, g);
        E.smoke = [0, 1, 2].map(() => el("circle", { r: 0, fill: "#c9ced2", opacity: 0 }, g));
        E.dent = pthB(g, { fill: "#3a2f26", stroke: "#1e1915", opacity: 0 });
        E.shards = pthB(g, { fill: "#f2f6f8", stroke: INKB }); E.chips = pthB(g, { fill: "#8a6846", stroke: "#2a1e14" });
        E.glow = pthB(g, { stroke: "#ffb54a", opacity: 0.55 }); E.core = pthB(g, { stroke: "#fff4cc" });
        return E;
      },
      draw: (E, o, t, on, S) => {
        if (!E.P) { // resolve the point, scale, floor and the particles once (deterministic: a pure function of the shot)
          const pre = FXK[o.kind || "sparks"] || FXK.sparks, at = o.at ?? 0;
          let p = o._p || (o.x != null ? [o.x, o.y] : null), k = o.size || o._k, floor = o.floor ?? o._floor;
          if (!p && o.actor && S && S.actors[o.actor]) { const A = S.actors[o.actor], sn = snapAt(S, A, at); let q; try { q = bodyPt({ ...sn.J0, knee: sn.J0.knee, foot: sn.J0.foot }, o.pt || "chest"); } catch (e) { q = sn.J0.sh; } p = wPt(sn, q); k = k || sn.w.s; if (floor == null) floor = sn.w.y; }
          if (!p) p = [960, 540];
          if (!k) k = S ? scaleAt(S.plate, floor ?? p[1] + 60, p[0]) : 1.8;
          if (floor == null) floor = p[1] + 50 * k;
          const r = rng(E.seed), dir = Array.isArray(o.dir) ? Math.sign(o.dir[0]) || 1 : o.dir || 1, spread = (o.spread ?? pre.spread) * Math.PI / 180;
          const base = pre.spread >= 360 ? 0 : dir > 0 ? -0.55 : Math.PI + 0.55, nS = o.sparks ?? pre.sparks, nH = o.shards ?? pre.shards ?? 0, nC = o.chips ?? pre.chips ?? 0, sput = o.sputter ?? pre.sputter ?? 0;
          const sparks = [];
          for (let i = 0; i < nS; i++) { const a = base + (r() - 0.5) * spread, v = (130 + 280 * r()) * k; sparks.push({ t0: at + 0.04 * r(), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * k * r(), life: 0.2 + 0.32 * r() }); }
          if (sput) for (let b = 0; b < Math.round(sput * 5); b++) { const tb = at + 0.25 + (b / 5) * (1 + 0.4 * r()); for (let i = 0; i < 4; i++) { const a = base + (r() - 0.5) * spread * 0.8, v = (70 + 160 * r()) * k; sparks.push({ t0: tb + 0.03 * r(), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.14 + 0.18 * r() }); } }
          const mk = (n, glass) => Array.from({ length: n }, () => { const a = base + (r() - 0.5) * spread * 0.9 - 0.25 * dir, v = (60 + 190 * r()) * k, nv = 3 + (r() < 0.5 ? 1 : 0), sz = (glass ? 0.9 : 1.3) + (glass ? 0.9 : 1.5) * r();
            const vs = Array.from({ length: nv }, (_, j) => { const aa = (j / nv) * 2 * Math.PI + r() * 0.8, rr = sz * (0.6 + 0.6 * r()) * k; return [Math.cos(aa) * rr, Math.sin(aa) * rr]; });
            return { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90 * k * r(), w: (r() - 0.5) * 22, a0: r() * 6, vs, fl: floor + (r() - 0.3) * 10 * k / 1.8 }; });
          E.P = { p, k, floor, at, dir, pre, sparks, shards: mk(nH, pre.glass), chips: mk(nC, false), smokeN: o.smoke === false ? 0 : o.smoke === true ? 2 : o.smoke ?? pre.smoke ?? 0 };
          E.shards.setAttribute("fill", pre.glass ? "#bfeeff" : "#f2f6f8"); E.shards.setAttribute("stroke-width", f2(0.55 * k)); E.chips.setAttribute("stroke-width", f2(0.45 * k));
          E.core.setAttribute("stroke-width", f2(0.75 * k)); E.glow.setAttribute("stroke-width", f2(1.8 * k));
        }
        const Q = E.P, k = Q.k, G = 540 * k, tau = t - Q.at, show = on && tau >= 0;
        // sparks: short streaks along their arcs
        let cd = "";
        if (show) for (const s of Q.sparks) { const u = t - s.t0; if (u < 0 || u > s.life) continue; const pa = (uu) => [Q.p[0] + s.vx * uu, Q.p[1] + s.vy * uu + 0.5 * G * uu * uu], a = pa(Math.max(0, u - 0.035)), b = pa(u); if (b[1] > Q.floor + 4) continue; cd += `M${f1(a[0])},${f1(a[1])} L${f1(b[0])},${f1(b[1])} `; }
        E.core.setAttribute("d", cd); E.glow.setAttribute("d", cd);
        // shards / chips: ballistic, spin, rest on the floor
        const poly = (L, gg) => { let d = ""; if (show) for (const s of L) { let u = tau, x, y, a; const tl = (() => { const A = 0.5 * G, B = s.vy, C = Q.p[1] - s.fl; const disc = B * B - 4 * A * C; return disc > 0 ? (-B + Math.sqrt(disc)) / (2 * A) : 0.6; })();
            if (u >= tl) { u = tl; } x = Q.p[0] + s.vx * u; y = Q.p[1] + s.vy * u + 0.5 * G * u * u; a = s.a0 + s.w * u; if (tau >= tl) a = Math.round(a / (Math.PI / 2)) * (Math.PI / 2) + 0.3;
            d += "M" + s.vs.map(([vx, vy]) => `${f1(x + vx * Math.cos(a) - vy * Math.sin(a))},${f1(y + vx * Math.sin(a) + vy * Math.cos(a) * (tau >= tl ? 0.45 : 1))}`).join(" L") + " Z "; } gg.setAttribute("d", d); };
        poly(Q.shards, E.shards); poly(Q.chips, E.chips);
        // slash glow across the cut, eye pop, smoke
        const pre = Q.pre;
        if (pre.slash && show && tau < 0.24) { const sv = o._slash || [1, 0], L = 22 * k, a = [Q.p[0] - sv[0] * L, Q.p[1] - sv[1] * L], b = [Q.p[0] + sv[0] * L, Q.p[1] + sv[1] * L], d = `M${f1(a[0])},${f1(a[1])} L${f1(b[0])},${f1(b[1])}`, al = 1 - tau / 0.24;
          E.slash.setAttribute("d", d); E.slashGlow.setAttribute("d", d); E.slash.setAttribute("stroke-width", f2(1.6 * k)); E.slashGlow.setAttribute("stroke-width", f2(5 * k)); E.slash.setAttribute("opacity", f2(al)); E.slashGlow.setAttribute("opacity", f2(0.55 * al)); }
        else { E.slash.setAttribute("opacity", 0); E.slashGlow.setAttribute("opacity", 0); }
        if (pre.pop && show && tau < 0.16) { const u = tau / 0.16; E.pop.setAttribute("cx", f1(Q.p[0])); E.pop.setAttribute("cy", f1(Q.p[1])); E.pop.setAttribute("r", f1((2.5 + 5 * u) * k)); E.pop.setAttribute("opacity", f2(1 - u));
          E.popRing.setAttribute("cx", f1(Q.p[0])); E.popRing.setAttribute("cy", f1(Q.p[1])); E.popRing.setAttribute("r", f1((3 + 9 * u) * k)); E.popRing.setAttribute("stroke-width", f2(1.2 * k)); E.popRing.setAttribute("opacity", f2(0.8 * (1 - u))); }
        else { E.pop.setAttribute("opacity", 0); E.popRing.setAttribute("opacity", 0); }
        E.smoke.forEach((c, i) => { const u = (tau - 0.1 - i * 0.28) / 1.7; if (!show || i >= Q.smokeN || u < 0 || u > 1) { c.setAttribute("opacity", 0); return; }
          c.setAttribute("cx", f1(Q.p[0] + Q.dir * 7 * k * u + 2 * k * Math.sin(u * 5 + i))); c.setAttribute("cy", f1(Q.p[1] - 30 * k * u)); c.setAttribute("r", f1((2.4 + 8 * u) * k)); c.setAttribute("opacity", f2(0.34 * (1 - u) * Math.min(1, u * 6))); });
        if (pre.dent && show) { const c = Q.p, r2 = 3.2 * k; E.dent.setAttribute("d", `M${f1(c[0] - r2)},${f1(c[1] - r2 * 0.4)} Q${f1(c[0])},${f1(c[1] + r2 * 0.9)} ${f1(c[0] + r2)},${f1(c[1] - r2 * 0.3)} Q${f1(c[0])},${f1(c[1] + r2 * 0.25)} ${f1(c[0] - r2)},${f1(c[1] - r2 * 0.4)} Z`); E.dent.setAttribute("stroke-width", f2(0.5 * k)); E.dent.setAttribute("opacity", 0.9); }
        else E.dent.setAttribute("opacity", 0);
      },
    };
    // ---- OBJ robot_bay { x, y (the opening's bottom centre on the floor) | quad: [[x, y] top-left, top-right, bottom-right, bottom-left],
    //   w?, h? (px; default 46 × 116 figure units at that floor), open?: t | [t0, t1], close?: [t0, t1], frame?: false (the plate paints
    //   its own frame), wall?: true (a white wall panel round the bay, for a plate without painted bays), color?, light?: false,
    //   count? + gap? (px) | list: [{ x, … }] (a row: one object each) } — a white wall bay: the dark recess with a cyan light strip and
    //   two charging clamps (behind every actor), two white door leaves that slide apart into the wall, a frame and a status light
    //   (sorted with the actors at the floor line: a robot standing in the bay — y a few px above the bay's — is behind the leaves and
    //   the frame; once it steps out past y it is in front).
    const quadOf = (o, k) => {
      if (Array.isArray(o.quad) && o.quad.length === 4) return o.quad;
      const w = o.w ?? 46 * k, h = o.h ?? 116 * k, x = o.x ?? 960, y = o.y ?? 900;
      return [[x - w / 2, y - h], [x + w / 2, y - h], [x + w / 2, y], [x - w / 2, y]];
    };
    const bil = (Qd, u, v) => { const T = [Qd[0][0] + (Qd[1][0] - Qd[0][0]) * u, Qd[0][1] + (Qd[1][1] - Qd[0][1]) * u], B = [Qd[3][0] + (Qd[2][0] - Qd[3][0]) * u, Qd[3][1] + (Qd[2][1] - Qd[3][1]) * u]; return [T[0] + (B[0] - T[0]) * v, T[1] + (B[1] - T[1]) * v]; };
    const qd = (Qd, us, vs) => { const pts = [[us[0], vs[0]], [us[1], vs[0]], [us[1], vs[1]], [us[0], vs[1]]].map(([u, v]) => bil(Qd, u, v)); return `M${pts.map((p) => `${f1(p[0])},${f1(p[1])}`).join(" L")} Z`; };
    const openK = (o, t) => {
      const rng2 = (v, d) => (v == null ? null : Array.isArray(v) ? v : [v, v + d]);
      const op = rng2(o.open, 0.55), cl = rng2(o.close, 0.55); let k = o.state === "open" ? 1 : 0;
      if (op && t >= op[0]) k = smooth(clamp((t - op[0]) / Math.max(0.01, op[1] - op[0]), 0, 1));
      if (cl && t >= cl[0]) k = Math.min(k, 1 - smooth(clamp((t - cl[0]) / Math.max(0.01, cl[1] - cl[0]), 0, 1)));
      return { k, pre: op ? clamp(1 - (op[0] - t) / 0.35, 0, 1) * (t < op[0] ? 1 : 0) : 0 };
    };
    OBJ.robot_bay = {
      make: (g, o, id) => {
        const E = { g, id };
        if (o.count > 1 || Array.isArray(o.list)) { E.container = true; return E; }
        const S = o._stage, bk = el("g", {}, S && S.back ? S.back : g);
        E.bk = bk;
        const wl = S && S.back ? (S._rbWall || (S._rbWall = S.back.insertBefore(el("g", {}, null), S.back.firstChild))) : bk; // every bay's wall panel under every recess (a row: the panels overlap)
        E.wall = pthB(wl, { fill: "#e8edf0", stroke: "none" }); E.wallSeam = pthB(wl, { stroke: "#a9b4bb" }); E.wallLight = pthB(wl, { stroke: "#7fd3ff" }); E.skirt = pthB(wl, { fill: "#9aa6ae", stroke: INKB });
        E.recess = pthB(bk, { fill: "#192025", stroke: INKB }); E.inner = pthB(bk, { fill: "#232b31", stroke: "none" }); E.floorP = pthB(bk, { fill: "#3a4248", stroke: "none" });
        E.lightG = pthB(bk, { stroke: "#7fd3ff", opacity: 0.3 }); E.lightC = pthB(bk, { stroke: "#e6fbff" }); E.clamps = pthB(bk, { fill: "#2e3338", stroke: INKB });
        E.leafL = pthB(g, { fill: o.color || "#eef3f6", stroke: INKB }); E.leafR = pthB(g, { fill: o.color || "#eef3f6", stroke: INKB }); E.leafSeam = pthB(g, { stroke: "#9aa6ae" });
        E.seamLight = pthB(g, { stroke: "#9fe6ff" }); E.frame = pthB(g, { fill: "#eef3f6", stroke: INKB, "fill-rule": "evenodd" }); E.lip = pthB(g, { stroke: "#2e3338" }); E.status = pthB(g, { stroke: "#4a6a7a" });
        return E;
      },
      draw: (E, o, t, on, S) => {
        if (E.container) return;
        if (!E._ad && S) { E._ad = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = o.layer !== "back"; }
        const k0 = o.s || (S ? scaleAt(S.plate, o.y ?? (o.quad ? Math.max(o.quad[2][1], o.quad[3][1]) : 900), o.x) : 1.8) * (o.size || 1), Qd = quadOf(o, k0);
        if (o.z == null && o._z == null) HIDB(o, "_z", Math.max(Qd[2][1], Qd[3][1]));
        const lw = Math.max(1, 1.1 * k0), { k, pre } = openK(o, t);
        // wall panel (optional)
        if (o.wall) { E.wall.setAttribute("d", qd(Qd, [-0.95, 1.95], [-0.32, 1])); E.wallSeam.setAttribute("d", qd(Qd, [-0.5, 1.5], [-0.14, 1.0]).replace(/Z$/, "")); E.wallSeam.setAttribute("stroke-width", f2(0.6 * k0));
          const a = bil(Qd, -0.85, 0.52), b = bil(Qd, -0.2, 0.52), c = bil(Qd, 1.2, 0.52), d = bil(Qd, 1.85, 0.52); E.wallLight.setAttribute("d", `M${f1(a[0])},${f1(a[1])} L${f1(b[0])},${f1(b[1])} M${f1(c[0])},${f1(c[1])} L${f1(d[0])},${f1(d[1])}`); E.wallLight.setAttribute("stroke-width", f2(0.7 * k0));
          E.skirt.setAttribute("d", qd(Qd, [-0.95, 1.95], [0.965, 1])); E.skirt.setAttribute("stroke-width", f2(0.5 * k0)); }
        else for (const e of [E.wall, E.wallSeam, E.wallLight, E.skirt]) e.setAttribute("d", "");
        // the recess (behind every actor)
        E.recess.setAttribute("d", qd(Qd, [0, 1], [0, 1])); E.recess.setAttribute("stroke-width", f2(lw));
        E.inner.setAttribute("d", qd(Qd, [0.1, 0.9], [0.05, 0.95])); E.floorP.setAttribute("d", qd(Qd, [0.02, 0.98], [0.95, 1]));
        const l0 = bil(Qd, 0.14, 0.075), l1 = bil(Qd, 0.86, 0.075), ld = `M${f1(l0[0])},${f1(l0[1])} L${f1(l1[0])},${f1(l1[1])}`, lit = 0.25 + 0.75 * k;
        E.lightC.setAttribute("d", ld); E.lightG.setAttribute("d", ld); E.lightC.setAttribute("stroke-width", f2(1.1 * k0)); E.lightG.setAttribute("stroke-width", f2(4 * k0)); E.lightG.setAttribute("opacity", f2(0.35 * lit)); E.lightC.setAttribute("opacity", f2(lit));
        E.clamps.setAttribute("d", qd(Qd, [0.16, 0.26], [0.24, 0.31]) + " " + qd(Qd, [0.74, 0.84], [0.24, 0.31])); E.clamps.setAttribute("stroke-width", f2(0.5 * k0));
        // the leaves: slide apart into the wall (the part inside the wall is hidden)
        const a = 0.5 * (1 - k), b = 0.5 + 0.5 * k;
        E.leafL.setAttribute("d", a > 0.004 ? qd(Qd, [0, a], [0, 1]) : ""); E.leafR.setAttribute("d", b < 0.996 ? qd(Qd, [b, 1], [0, 1]) : "");
        E.leafL.setAttribute("stroke-width", f2(lw)); E.leafR.setAttribute("stroke-width", f2(lw));
        const seam = (u) => { const p0 = bil(Qd, u, 0.06), p1 = bil(Qd, u, 0.94); return `M${f1(p0[0])},${f1(p0[1])} L${f1(p1[0])},${f1(p1[1])}`; };
        E.leafSeam.setAttribute("d", (a > 0.12 ? seam(a - 0.12) : "") + " " + (b < 0.88 ? seam(b + 0.12) : "")); E.leafSeam.setAttribute("stroke-width", f2(0.5 * k0));
        E.seamLight.setAttribute("d", k < 0.04 ? seam(0.5) : ""); E.seamLight.setAttribute("stroke-width", f2((0.7 + 1.2 * pre) * k0)); E.seamLight.setAttribute("opacity", f2(0.55 + 0.45 * pre));
        // the frame and the status light
        if (o.frame !== false) { E.frame.setAttribute("d", qd(Qd, [-0.12, 1.12], [-0.05, 1]) + " " + qd(Qd, [0, 1], [0, 1])); E.frame.setAttribute("stroke-width", f2(lw));
          const p0 = bil(Qd, 0, 1), p1 = bil(Qd, 0, 0), p2 = bil(Qd, 1, 0), p3 = bil(Qd, 1, 1); E.lip.setAttribute("d", `M${f1(p0[0])},${f1(p0[1])} L${f1(p1[0])},${f1(p1[1])} L${f1(p2[0])},${f1(p2[1])} L${f1(p3[0])},${f1(p3[1])}`); E.lip.setAttribute("stroke-width", f2(0.7 * k0)); }
        else { E.frame.setAttribute("d", ""); E.lip.setAttribute("d", ""); }
        if (o.light !== false) { const s0 = bil(Qd, 0.35, -0.028), s1 = bil(Qd, 0.65, -0.028); E.status.setAttribute("d", `M${f1(s0[0])},${f1(s0[1])} L${f1(s1[0])},${f1(s1[1])}`); E.status.setAttribute("stroke-width", f2(1.3 * k0)); E.status.setAttribute("stroke", k > 0.02 || pre > 0.5 ? "#bff2ff" : "#5d8696"); }
        else E.status.setAttribute("d", "");
      },
    };
    // ---- OBJ robot_wreck { x, y (where it lies on the floor), variant?: 0..6, face?: ±1, burnt?: true | 0..1 (default 1), pocks?, smoke?: true,
    //   size?, s? } — a burnt white security robot shot down where it fell (the rig's own robot, eye dark): 0 on its back · 1 face down, an
    //   arm gone · 2 the upper half alone (cut at the waist) · 3 slumped on its knees, head down · 4 headless on its side · 5 on its back,
    //   chest panel torn open, an arm gone · 6 on its back, a leg gone. OBJ robot_wrecks { rows: [{ y, x0, x1, n }] | area: [x0, y0, x1, y1]
    //   + n, seed?, burnt?, smoke? (share 0..1, 0.25), size?, variants?: [i, …] } = many, each one sorted with the actors at its own y.
    const WRECK = [
      { pose: "robot_lie_back", missing: [] },
      { pose: "robot_lie_front", missing: ["arm1"] },
      { pose: { lean: 0, rot: -90, pivot: [0, 0], lift: 3.5, legs: [{ a: 4, k: 2 }, { a: -4, k: 2 }], arms: [{ a: 60, e: 30 }, { a: -30, e: 20 }] }, missing: ["lower"], shift: 62 },
      { pose: "robot_slumped", missing: [] },
      { pose: { lean: 0, rot: -88, pivot: [0, 0], lift: 3.5, legs: [{ a: 34, k: 56 }, { a: 14, k: 34 }], arms: [{ a: 70, e: 40 }, { a: 24, e: 30 }] }, missing: ["head"] },
      { pose: { lean: 0, rot: -90, pivot: [0, 0], lift: 3.5, legs: [{ a: 30, k: 60 }, { a: -2, k: 4 }], arms: [{ a: 20, e: 10 }, { a: 90, e: 30 }] }, missing: ["arm0"], torn: true },
      { pose: { lean: 0, rot: -90, pivot: [0, 0], lift: 3.5, legs: [{ a: 4, k: 2 }, { a: -4, k: 2 }], arms: [{ a: 100, e: 20 }, { a: 10, e: 6 }] }, missing: ["leg1"] },
    ];
    function wreckList(S, o) {
      const r = rng(hash(String(o.seed ?? o.id ?? "wrecks"))), out = [], vars = Array.isArray(o.variants) && o.variants.length ? o.variants : WRECK.map((_, i) => i);
      const one = (x, y, i) => ({ type: "robot_wreck", id: `${o.id || "wreck"}${i + 1}`, x, y, variant: vars[Math.floor(r() * vars.length)], face: r() < 0.5 ? -1 : 1, burnt: o.burnt ?? 1, smoke: r() < (o.smoke ?? 0.25), size: o.size, seed: Math.floor(r() * 1e6) });
      if (Array.isArray(o.rows)) for (const R of o.rows) { const n = R.n || 4, gap = (R.x1 - R.x0) / Math.max(1, n); for (let i = 0; i < n; i++) out.push(one(R.x0 + gap * (i + 0.2 + 0.6 * r()), R.y + (r() - 0.5) * (R.jitter ?? 10), out.length)); }
      else if (Array.isArray(o.area)) { const [x0, y0, x1, y1] = o.area, n = o.n || 8, pts = []; for (let i = 0, tries = 0; i < n && tries < n * 40; tries++) { const x = x0 + (x1 - x0) * r(), y = y0 + (y1 - y0) * r(), k = scaleAt(S.plate, y, x); if (pts.some(([px, py]) => Math.abs(px - x) < 70 * k && Math.abs(py - y) < 14 * k)) continue; pts.push([x, y]); out.push(one(x, y, i)); i++; } }
      return out;
    }
    OBJ.robot_wrecks = { make: (g) => ({ g }), draw: () => {} };
    OBJ.robot_wreck = {
      make: (g, o, id) => ({ g, id, F: null, smoke: [0, 1, 2].map(() => el("circle", { r: 0, fill: "#b9bec2", opacity: 0 }, g)) }),
      draw: (E, o, t, on, S) => {
        if (!E._ad && S) { E._ad = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = o.layer !== "back"; }
        const W = WRECK[(o.variant ?? 0) % WRECK.length], s = (o.s || (S ? scaleAt(S.plate, o.y, o.x) : 1.8)) * (o.size || 1), f = o.face === -1 ? -1 : 1;
        if (!E.F) {
          const spec = { id: "wreck:" + E.id, kind: "human", height: 1, hair: { style: "bald" }, headwear: [], face: [], body: [{ type: "security_robot", eye: "off", burnt: o.burnt ?? 1, pocks: o.pocks ?? 5, torn: !!(W.torn || o.torn), missing: [...(W.missing || []), ...(o.missing || [])], seed: o.seed ?? E.id }] };
          E.F = figure(E.g, spec, { tag: ":" + E.id });
          E.g.insertBefore(E.F.g, E.g.firstChild);
          const pz = typeof W.pose === "string" ? POSE[W.pose]() : W.pose;
          draw(E.F, { x: o.x + f * (W.shift || 0) * s, y: o.y, s, face: f, pose: pz, t: 0 });
          E.F.g.setAttribute("opacity", on ? 1 : 0);
        } else E.F.g.setAttribute("opacity", on ? 1 : 0);
        // a thin smoke wisp off the wreck (loops)
        E.smoke.forEach((c, i) => { if (!o.smoke || !on) { c.setAttribute("opacity", 0); return; } const u = (((t + i * 0.8 + (o.seed || 0) % 3) / 2.4) % 1 + 1) % 1, x0 = o.x + f * ((W.shift || 0) - 62) * s;
          c.setAttribute("cx", f1(x0 + 6 * s * Math.sin(u * 4 + i))); c.setAttribute("cy", f1(o.y - 8 * s - 34 * s * u)); c.setAttribute("r", f1((2 + 7 * u) * s)); c.setAttribute("opacity", f2(0.3 * (1 - u) * Math.min(1, u * 5))); });
      },
    };
  }
  // ---- H2-SP01 engine pass B END (stage)
  // ---- H2-E019 engine pass C: collapse kit (2026-11-19) — guide/set-pieces.md "Building collapse (H2-E019 pass C)". Everything is
  // OPT-IN: new object types `roof_fold` (a roof / ceiling / gallery folding into a hall: roped columns kicked out one after another, the
  // roof sagging and breaking into slabs that hinge down from the walls and fall in a wave, beams / rebar / glass in them, debris that
  // rains and bounces, a sheet of glass shards, plaster streams, light shafts through the opening, round billowing dust at every impact,
  // a rolling dust wall that swallows the frame last), `facade_fold` (a building front folding down: storey bands × bays, the ground
  // floor buckling first, the storeys pancaking and crumbling into a rising rubble line, the top peeling out, a V roofline, windows
  // popping, the last piece standing with its lit window — it sways, falls still lit, the glow dies after it lands —, a dust plume
  // boiling over the yard that clears onto the rubble twin, debris skidding toward the camera) and `dust_billow` (the kit's round cartoon
  // dust on its own) + crowd kill `under: "<roof_fold id>"` (one-line hook in crowdKills: each dead one goes down as the slab whose
  // `land` box holds its feet lands). A shot without these names is built and drawn exactly as before.
  {
    const c1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), c3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const cP = (p) => c1(p[0]) + "," + c1(p[1]);
    const cPoly = (P) => "M" + P.map(cP).join(" L") + " Z";
    const cBox = (P) => { const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    const cCen = (P) => { const b = cBox(P); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; };
    const cSeg = (t, a, b) => clamp((t - a) / Math.max(1e-4, b - a), 0, 1);
    const cRnd = (k) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    const cMI = [1, 0, 0, 1, 0, 0];
    const cMul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
    const cT = (x, y) => [1, 0, 0, 1, x, y];
    const cR = (deg, cx, cy) => { const r = deg * D2R, c = Math.cos(r), s = Math.sin(r); return cMul(cT(cx, cy), cMul([c, s, -s, c, 0, 0], cT(-cx, -cy))); };
    const cS = (sx, sy, cx, cy) => cMul(cT(cx, cy), cMul([sx, 0, 0, sy, 0, 0], cT(-cx, -cy)));
    const cPt = (M, p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];
    const cMs = (M) => `matrix(${M.map((v, i) => (i < 4 ? c3(v) : c1(v))).join(",")})`;
    const cIdOf = (id) => "e19c" + String(id || "x").replace(/[^a-zA-Z0-9_-]/g, "");
    const cClip = (par, d, id) => { el("path", { d }, el("clipPath", { id }, el("defs", {}, par))); return `url(#${id})`; };
    const cShade = (S, par) => { const tn = S && S.shot && S.shot.stage && S.shot.stage.tint; if (tn && S.fgTint) S.fgTint.push(el("rect", { x: -400, y: -400, width: 2720, height: 1880, fill: tn.color || "#06142a", opacity: tn.alpha ?? 0.35 }, par)); };
    // a cut of the shot's plate inside `poly`, tinted like the plate (the tint div sits under the svg)
    // keepD (optional): polys of things painted IN FRONT that stay put — cut out of the piece in its own (plate) coordinates
    const cCut = (S, par, poly, id, plate, keepD) => { const C = el("g", { "clip-path": cClip(par, cPoly(poly), id) }, par); let C2 = C; if (keepD) { el("path", { d: "M-400,-800 L2320,-800 L2320,1880 L-400,1880 Z " + keepD, "clip-rule": "evenodd" }, el("clipPath", { id: id + "k" }, el("defs", {}, C))); C2 = el("g", { "clip-path": `url(#${id}k)` }, C); } if (S) { plateImage(S, C2, {}, plate); cShade(S, C2); } return C; };
    if (!OBJ.__e19cL) Object.defineProperty(OBJ, "__e19cL", { value: { make: () => ({}), draw: () => {} }, enumerable: false });
    // an extra group sorted with the actors at depth z (feet y); without a stage it is just a child of `par`
    const cLayer = (S, z, par) => { if (!S || !S.objs) return el("g", {}, par); const g = el("g", {}, null); S.objs.push({ o: { type: "__e19cL", z }, g, E: {}, sortable: true }); return g; };
    // the sky behind what fell: a colour, or vertical stops [[y, colour], …] in stage px (match the plate's own sky)
    const cSky = (par, sky, key, def) => { const v = sky ?? def; if (typeof v === "string") return v; const gid = key + "sky", gr = el("linearGradient", { id: gid, gradientUnits: "userSpaceOnUse", x1: 0, y1: v[0][0], x2: 0, y2: v[v.length - 1][0] }, el("defs", {}, par)); const y0 = v[0][0], y1 = v[v.length - 1][0]; v.forEach(([y, c]) => el("stop", { offset: c3((y - y0) / ((y1 - y0) || 1)), "stop-color": c }, gr)); return `url(#${gid})`; };
    const cShake = (S, list) => { const st = S && S.shot && S.shot.stage; if (!st) return; st.fx = { ...(st.fx || {}) }; const cur = (st.fx.shake || []).slice(); for (const q of list) if (!cur.some((x) => x._e19c && x[0] === q[0] && x[2] === q[2])) { const e = [q[0], q[1], q[2]]; Object.defineProperty(e, "_e19c", { value: true, enumerable: false }); cur.push(e); } st.fx.shake = cur; };

    // ---------------------------------------------------------------- round cartoon dust (puffs with a gradient body and a thin outline;
    // each puff grows, boils and shrinks — never a flat grey block)
    // round cartoon dust: a CLOUD = puffs drawn in three passes — every puff's outline disc first, then every body, then a lighter lobe on
    // each top — so the mass has ONE billowing silhouette (thin darker outline), is shaded as one (light on top, darker at its foot: a
    // gradient in stage space, moved with it each frame) and its billows read inside; never separate balls, never a flat grey block
    function puffKit(par, col, key) {
      const c = col || "#a39d93", gid = key + "g", gr = el("linearGradient", { id: gid, gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 0, y2: 1080 }, el("defs", {}, par));
      el("stop", { offset: 0, "stop-color": shadeHex(c, 1.12) }, gr); el("stop", { offset: 0.5, "stop-color": c }, gr); el("stop", { offset: 1, "stop-color": shadeHex(c, 0.78) }, gr);
      return { fill: `url(#${gid})`, ink: shadeHex(c, 0.6), hi: shadeHex(c, 1.16), col: c, gr };
    }
    // a SOFT puff (radial fade to nothing at its rim, no outline): the translucent outer layers of a plume, the swallowed frame's depth
    function softKit(par, col, key, op) { const gid = key + "s", gr = el("radialGradient", { id: gid }, el("defs", {}, par)); el("stop", { offset: 0, "stop-color": col, "stop-opacity": op }, gr); el("stop", { offset: 0.4, "stop-color": col, "stop-opacity": op * 0.78 }, gr); el("stop", { offset: 0.72, "stop-color": col, "stop-opacity": op * 0.32 }, gr); el("stop", { offset: 1, "stop-color": col, "stop-opacity": 0 }, gr); return `url(#${gid})`; }
    const softSet = (e, x, y, r) => { if (!(r > 1) || !Number.isFinite(x) || !Number.isFinite(y)) { e.setAttribute("opacity", 0); return; } e.setAttribute("cx", c1(x)); e.setAttribute("cy", c1(y)); e.setAttribute("r", c1(r)); e.setAttribute("opacity", 1); };
    const puffSpan = (K, y0, y1) => { if (!K || !K.gr) return; K.gr.setAttribute("y1", c1(y0)); K.gr.setAttribute("y2", c1(Math.max(y0 + 10, y1))); };
    function cloudMake(par0, P, K, hiOp) {
      const par = el("g", {}, par0), gO = el("g", {}, par), gB = el("g", {}, par), gH = el("g", { opacity: hiOp ?? 0.5 }, par); P.G = par; P.gB = gB;
      for (const p of P) { p.eo = el("circle", { fill: K.ink, opacity: 0, r: 0 }, gO); p.eb = el("circle", { fill: K.fill, opacity: 0, r: 0 }, gB); p.eh = el("circle", { fill: K.hi, opacity: 0, r: 0 }, gH); }
      P.K = K; return P;
    }
    const puffOff = (p) => { p.eo.setAttribute("opacity", 0); p.eb.setAttribute("opacity", 0); p.eh.setAttribute("opacity", 0); };
    function puffSet(p, x, y, r, a) {
      if (!(r > 0.8) || !(a > 0.004) || !Number.isFinite(x) || !Number.isFinite(y)) { puffOff(p); return; }
      const sw = clamp(r * 0.04, 1.2, 3), A = c3(Math.min(1, a));
      p.eo.setAttribute("cx", c1(x)); p.eo.setAttribute("cy", c1(y)); p.eo.setAttribute("r", c1(r + sw)); p.eo.setAttribute("opacity", p.noOl ? 0 : A); // noOl: a back / wisp puff without the outline
      p.eb.setAttribute("cx", c1(x)); p.eb.setAttribute("cy", c1(y)); p.eb.setAttribute("r", c1(r)); p.eb.setAttribute("opacity", A);
      p.eh.setAttribute("cx", c1(x - r * 0.16)); p.eh.setAttribute("cy", c1(y - r * 0.24)); p.eh.setAttribute("r", c1(r * 0.6)); p.eh.setAttribute("opacity", p.noOl ? 0 : A);
    }
    // a burst of puffs off a line (an impact, a landing, a plume): B = { x0, x1, y, at, h (rise px), spread (px sideways), toward (px
    // down-screen), R (puff px), life (s), drift (px/s), n }
    function burstMake(par, B, K0, seed) {
      const K = K0 && K0.col ? puffKit(par, K0.col, cIdOf(seed) + "k") : K0, r = rng(hash("e19cb" + seed)), n = B.n ?? 14, P = [];
      for (let i = 0; i < n; i++) P.push({ u: r(), v: r(), w: r(), d: r(), ph: r() * 6.28 });
      P.sort((a, b) => a.v - b.v); // the ones rolling nearest are drawn last
      if (B.soft) { const G = el("g", {}, par), f = softKit(par, (K && K.col) || "#a39d93", cIdOf(seed) + "sf", typeof B.soft === "number" ? B.soft : 0.7); for (const p of P) { const e = el("circle", { fill: f, opacity: 0, r: 0 }, G); p.eo = p.eh = { setAttribute() {} }; p.eb = e; p.noOl = true; } P.G = G; P.K = K; P.soft = true; return P; } // soft haze: no outline, a radial fade
      return cloudMake(par, P, K);
    }
    function burstDraw(P, B, t) {
      const life = B.life ?? 2.6, R0 = B.R ?? 40;
      puffSpan(P.K, B.y - (B.h ?? 80) - R0 * 1.2, B.y + (B.toward ?? 30) + R0 * 0.6);
      if (P.G) P.G.setAttribute("opacity", c3(clamp(B.alpha ?? 1, 0, 1))); // see-through dust = the whole cloud, never single see-through balls
      for (const p of P) {
        let tau = t - (B.at ?? 0) - p.d * (B.stagger ?? 0.18);
        if (B.loop && t >= (B.at ?? 0)) tau = (((t - (B.at ?? 0) + p.d * life) % life) + life) % life;
        if (tau < 0 || tau > life + 0.05) { puffOff(p); continue; }
        const e = 1 - Math.exp(-tau / (B.grow ?? 0.32)), k = 1 - smooth(cSeg(tau, life * 0.45, life));
        const x = lerp(B.x0, B.x1 ?? B.x0, p.u) + (p.u - 0.5) * 2 * (B.spread ?? 60) * e + (B.drift ?? 0) * tau + Math.sin(tau * 1.3 + p.ph) * 4 * e;
        const y = B.y - (B.h ?? 80) * e * (0.15 + 0.85 * p.w) + (B.toward ?? 30) * e * p.v;
        const R = R0 * (0.5 + 0.7 * p.w) * (0.25 + 0.75 * e) * (1 + 0.3 * cSeg(tau, 0, life)) * k;
        if (P.soft) { softSet(p.eb, x, y, R * 1.35); continue; }
        puffSet(p, x, y, R, Math.min(1, tau / 0.06)); // a puff dies by shrinking (a see-through puff would show the billows inside)
      }
    }

    // ---------------------------------------------------------------- debris chunks (deterministic ballistic: fly, hit the floor, bounce
    // once, skid) and glass shards (flutter down, glint, lie)
    const PAL = { concrete: ["#8d8b86", "#76746f", "#a3a19a", "#5f605f"], brick: ["#7d4a35", "#934f37", "#6a3d2c", "#8d8b86"], dark: ["#3a3d40", "#4b4f53", "#2c2f32", "#5f605f"], plaster: ["#c9c2b2", "#b4ad9d", "#8d8b86", "#d8d1c0"] };
    function chunkSpec(r, p0, v0, floor, sz, kind, ts, opt) {
      const G = opt.g ?? 2600, vy = v0[1], dyf = Math.max(4, floor - p0[1]);
      const t1 = (-vy + Math.sqrt(vy * vy + 2 * G * dyf)) / G, vImp = vy + G * t1, vb = -Math.abs(vImp) * (opt.bounce ?? 0.26), t2 = (2 * Math.abs(vb)) / G;
      const nv = 5 + Math.floor(r() * 3), pts = [];
      for (let i = 0; i < nv; i++) { const a = (i / nv) * 6.283 + (r() - 0.5) * 0.7, rr = sz * (0.65 + 0.45 * r()); pts.push([Math.cos(a) * rr, Math.sin(a) * rr * (0.7 + 0.3 * r())]); }
      const pal = PAL[kind] || PAL.concrete;
      return { ts, p0, vx: v0[0], vy, floor: p0[1] + dyf, t1, vb, t2, spin: (r() - 0.5) * (opt.spin ?? 900), skid: opt.skid ?? 0.25, d: cPoly(pts), fill: pal[Math.floor(r() * pal.length)], sz, G, life: opt.life ?? 99 };
    }
    function chunkAt(c, t) {
      const tau = t - c.ts; if (tau < 0) return null;
      let x, y, rot;
      if (tau < c.t1) { x = c.p0[0] + c.vx * tau; y = c.p0[1] + c.vy * tau + 0.5 * c.G * tau * tau; rot = c.spin * tau; }
      else {
        const x1 = c.p0[0] + c.vx * c.t1, t2 = tau - c.t1, r1 = c.spin * c.t1;
        if (t2 < c.t2) { x = x1 + c.vx * 0.5 * t2; y = c.floor + c.vb * t2 + 0.5 * c.G * t2 * t2; rot = r1 + c.spin * 0.4 * t2; }
        else { const t3 = t2 - c.t2, kx = c.vx * c.skid; x = x1 + c.vx * 0.5 * c.t2 + (kx * (1 - Math.exp(-t3 * 3.5))) / 3.5; y = c.floor; rot = r1 + c.spin * 0.4 * c.t2 + (c.skid > 0.4 ? (kx * (1 - Math.exp(-t3 * 3.5))) / 3.5 * 0.6 : 0); }
      }
      return { x, y, rot, a: 1 - cSeg(tau, c.life, c.life + 0.6) };
    }
    function chunkEls(par, list) { for (const c of list) c.e = el("path", { d: c.d, fill: c.fill, stroke: INK, "stroke-width": c1(clamp(c.sz * 0.13, 1.1, 2.6)), "stroke-linejoin": "round", opacity: 0 }, par); }
    function chunkDraw(list, t) { for (const c of list) { const q = chunkAt(c, t); if (!q || q.a <= 0) { c.e.setAttribute("opacity", 0); continue; } c.e.setAttribute("transform", `translate(${c1(q.x)},${c1(q.y)}) rotate(${c1(q.rot)})`); c.e.setAttribute("opacity", c3(q.a)); } }
    // chunks sorted with the crowd by their landing y (bands of 70 px); `front` = all over the actors
    function chunkLayers(S, list, front, par) {
      const bands = new Map();
      for (const c of list) { const k = front ? 0 : Math.floor(c.floor / 70); if (!bands.has(k)) bands.set(k, front ? (S && S.front) || par : cLayer(S, k * 70 + 69.5, par)); }
      for (const c of list) c.par = bands.get(front ? 0 : Math.floor(c.floor / 70));
      for (const c of list) chunkEls(c.par, [c]);
    }
    function glassSpec(r, x, y, ts, floor, sz) { const pts = [[0, -sz], [sz * (0.4 + 0.5 * r()), sz * (0.3 + 0.5 * r())], [-sz * (0.4 + 0.5 * r()), sz * 0.5]]; return { x, y, ts, floor, vt: 520 + 420 * r(), fl: 18 + 30 * r(), ph: r() * 6.28, spin: (r() - 0.5) * 700, d: cPoly(pts), sz, gl: r() }; }
    function glassDraw(list, t) {
      for (const s of list) {
        const tau = t - s.ts; if (tau < 0) { s.e.setAttribute("opacity", 0); continue; }
        const fallT = (s.floor - s.y) / s.vt, ft = Math.min(tau, fallT), y = s.y + s.vt * ft - (ft < 0.15 ? s.vt * (0.15 - ft) * ft : 0), x = s.x + Math.sin(ft * 7 + s.ph) * s.fl;
        const lie = tau > fallT, a = lie ? 1 - cSeg(tau, fallT + 1.2, fallT + 2.2) : 1, glint = !lie && Math.sin(tau * 23 + s.ph * 3) > 0.82;
        s.e.setAttribute("transform", `translate(${c1(x)},${c1(y)}) rotate(${c1(s.spin * ft)}) scale(1,${lie ? 0.35 : c3(0.55 + 0.45 * Math.abs(Math.sin(tau * 9 + s.ph)))})`);
        s.e.setAttribute("fill", glint ? "#ffffff" : "#bfe6ec"); s.e.setAttribute("opacity", c3(0.9 * a));
      }
    }

    // ================================================================ (1) roof_fold — a roof / ceiling / gallery folding into a hall
    // { type: "roof_fold", id, at (the first column kicks out = at + columns[0].t),
    //   columns?: [{ poly (the painted column, measured), foot? (y; default its bottom), cut? (y where the base breaks off: default foot −
    //     0.14 × height), top? (y: the top breaks loose there and falls on its own), dir? (1 = the base kicks right, toward its rope), t? (s
    //     after `at`, default 0.3 × i), kick? (px, 80), fall? (deg the shaft tips, default −dir × 70), patch? [dx, dy] (the plate copied
    //     from that offset fills the gap it leaves) | back? (colour), z? }],
    //   slabs: [{ poly (cut from the plate: roof, skylight, gallery), hinge? [x, y] (the wall edge it hangs from; default the bbox top
    //     corner farther from the hall's middle), land: [x0, y0, x1, y1] (the floor box it ends on: front edge y1 sorts it with the crowd
    //     and the crowd kill `under` uses the box), t? (s after `at`; default from `wave`), sag? (px, 18), swing? (deg, 24), hold? (s it
    //     hinges, 0.34), fall? (s, 0.55), spin? (deg), kind?: "concrete" | "glass" | "gallery", beams? (n), rebar? (n), heap? (px) }],
    //   wave?: { x? (the first column's x), speed? (px/s, 900), start? (s after `at`, 1.0) } (slabs without `t`: by distance from x),
    //   creak? (s the roof sags + cracks run before each slab goes, 0.8), sky? ("#0a1220": what shows through the opened roof),
    //   back? (gap colour), debris? (n, 90), floor?: [y0, y1] (where loose debris lands), glass?: { box, at?, n? (80) } (a falling sheet of
    //   roof-glass shards), streams?: [[x, y, t0, t1?]] (plaster pouring from cracks; t = s after `at`), shafts?: [{ x, w?, top?, lean?,
    //   t? }] (light through the opened roof), dust?: { color?, size? }, wall?: { at? (s after `at`), dur? (2), y? (the back line), color? }
    //   | false (the dust wall that swallows the frame LAST), shake? (px, 16) | false, seed? }
    //   Times (for SFX + crowd looks): OBJ.roof_fold.times(o) → { creak, snaps: [column kicks], roar (first slab lets go), lands: [slab
    //   hits], patter, wall }. Points: "c<i>" (column i's rope knot, moves with the base), "c<i>:foot", "s<i>" (slab i's middle).
    const RF = {
      cols: (o) => (o.columns || []).map((c, i) => { const b = cBox(c.poly), foot = c.foot ?? b[3], h = foot - b[1]; return { ...c, i, b, foot, cut: c.cut ?? foot - h * 0.14, dir: c.dir ?? 1, t: (o.at ?? 0) + (c.t ?? 0.3 * i), kick: c.kick ?? 80, fall: c.fall ?? -(c.dir ?? 1) * 70 }; }),
      slabs: (o) => {
        const W = o.wave || {}, wx = W.x ?? (o.columns && o.columns[0] ? cCen(o.columns[0].poly)[0] : 960), sp = W.speed ?? 900, st = W.start ?? 1.0;
        return (o.slabs || []).map((s, i) => {
          const b = cBox(s.poly), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], t0 = (o.at ?? 0) + (s.t ?? st + Math.abs(c[0] - wx) / sp);
          const hinge = s.hinge || [c[0] < 960 ? b[0] : b[2], b[1]], hold = s.hold ?? 0.34, fall = s.fall ?? 0.55;
          return { ...s, i, b, c, t0, hinge, hold, fall, tl: t0 + hold + fall, sag: s.sag ?? 18, swing: (s.swing ?? 24) * (hinge[0] < c[0] ? 1 : -1), land: s.land || [b[0], 900, b[2], 980] };
        });
      },
    };
    function rfTimes(o) {
      const C = RF.cols(o), L = RF.slabs(o), lands = L.map((s) => s.tl), t0s = L.map((s) => s.t0);
      const wall = o.wall === false ? null : (o.at ?? 0) + ((o.wall && o.wall.at) ?? Math.max(1.2, (lands.length ? Math.max(...lands) : 1) - (o.at ?? 0) - 0.4));
      return { creak: Math.min(...t0s.concat([1e9])) - (o.creak ?? 0.8), snaps: C.map((c) => c.t), roar: Math.min(...t0s.concat([1e9])), lands, patter: (lands.length ? Math.max(...lands) : 0) + 0.25, wall };
    }
    // column pieces: base / shaft / top → matrix at t
    function rfColM(c, part, t) {
      const tau = t - c.t, cx = (c.b[0] + c.b[2]) / 2;
      if (tau <= 0) return cMI;
      const kx = c.kick * c.dir * EASE.out(cSeg(tau, 0, 0.24)), kr = c.dir * 16 * EASE.out(cSeg(tau, 0, 0.3)), bb = Math.max(0, tau - 0.24), bounce = -6 * Math.abs(Math.sin(bb * 18)) * Math.exp(-bb * 8);
      if (part === "base") return cMul(cT(kx, bounce), cR(kr, cx, c.foot));
      // the shaft: its foot rides on the base and drops to the floor while it tips over (gravity), a small rebound at the hit
      const T = 0.78, u = cSeg(tau, 0.06, 0.06 + T), th = c.fall * u * u, drop = (c.foot - c.cut) * 0.92 * EASE.in(cSeg(tau, 0.08, 0.4));
      const reb = tau > 0.06 + T ? -Math.sign(c.fall) * 3 * Math.exp(-(tau - 0.06 - T) * 7) * Math.abs(Math.sin((tau - 0.06 - T) * 16)) : 0;
      const Ms = cMul(cT(kx * 0.7, drop), cR(th + reb, cx, c.cut));
      if (part === "shaft" || c.top == null) return Ms;
      // the top breaks loose 0.28 s in and falls on its own, turning
      const tb = 0.28; if (tau < tb) return Ms;
      const M0 = cMul(cT(kx * 0.7, drop), cR(c.fall * cSeg(tb, 0.06, 0.06 + T) ** 2, cx, c.cut)), f = tau - tb, tc = cPt(M0, [cx, (c.b[1] + c.top) / 2]);
      const dyF = Math.min(0.5 * 2600 * f * f, Math.max(0, c.foot - 30 - tc[1]));
      return cMul(cT(-c.dir * 120 * Math.min(f, 0.6), dyF), cMul(cR(-c.dir * 140 * Math.min(f, 0.7), tc[0], tc[1]), M0));
    }
    function rfColLand(c) { return c.t + 0.06 + 0.78; }
    // slab matrix at t: sag (cracks) → hinge down from the wall → fall onto its land box (squashed flat), then it is the heap
    function rfSlabM(o, s, t) {
      const pre = (o.creak ?? 0.8), sag = s.sag * smooth(cSeg(t, s.t0 - pre, s.t0));
      if (t < s.t0) return { M: cT(0, sag * (0.4 + 0.6 * Math.abs(s.c[0] - s.hinge[0]) / Math.max(1, s.b[2] - s.b[0]))), ph: 0 };
      const Mh = (ang) => cMul(cT(0, sag), cR(ang, s.hinge[0], s.hinge[1]));
      if (t < s.t0 + s.hold) return { M: Mh(s.swing * EASE.in(cSeg(t, s.t0, s.t0 + s.hold))), ph: 1 };
      const M0 = Mh(s.swing), c0 = cPt(M0, s.c), L = s.land, lc = [(L[0] + L[2]) / 2, (L[1] + L[3]) / 2];
      const sx1 = (L[2] - L[0]) / Math.max(1, s.b[2] - s.b[0]), sy1 = (L[3] - L[1]) / Math.max(1, s.b[3] - s.b[1]);
      const u = cSeg(t, s.t0 + s.hold, s.tl), g = u * u, rot = lerp(s.swing, s.rot ?? 0, u) + (s.spin ?? 0) * Math.sin(Math.PI * u);
      const x = lerp(c0[0], lc[0], u), y = lerp(c0[1], lc[1], g), sx = lerp(1, sx1, u), sy = lerp(1, sy1, g);
      const M = cMul(cT(x, y), cMul(cR(rot, 0, 0), cMul([sx, 0, 0, sy, 0, 0], cT(-s.c[0], -s.c[1]))));
      return { M, ph: t >= s.tl ? 3 : 2 };
    }
    function rfHeapPath(r, L, hgt) {
      // a rubble mound over the land box: bumpy top, flat front; plus chunk outlines inside
      const [x0, y0, x1, y1] = L, n = 9, top = [];
      for (let i = 0; i <= n; i++) { const u = i / n, hump = Math.sin(Math.PI * u) ** 0.7; top.push([lerp(x0 - 10, x1 + 10, u) + (r() - 0.5) * 18, y1 - (y1 - y0) * 0.35 - hgt * hump * (0.55 + 0.45 * r())]); }
      const body = cPoly([[x0 - 18, y1 + 6], ...top, [x1 + 18, y1 + 6]]);
      let blocks = "";
      for (let k = 0; k < 7; k++) { const u = 0.1 + 0.8 * r(), bx = lerp(x0, x1, u), by = y1 - (y1 - y0) * 0.3 - hgt * Math.sin(Math.PI * u) ** 0.7 * (0.2 + 0.5 * r()), w = 18 + 30 * r(), h = 10 + 14 * r(), a = (r() - 0.5) * 0.8; const P = [[-w / 2, -h / 2], [w / 2, -h / 2 + 3], [w / 2 - 3, h / 2], [-w / 2 + 2, h / 2 - 2]].map(([px, py]) => [bx + px * Math.cos(a) - py * Math.sin(a), by + px * Math.sin(a) + py * Math.cos(a)]); blocks += cPoly(P) + " "; }
      let bars = "";
      for (let k = 0; k < 4; k++) { const u = 0.15 + 0.7 * r(), bx = lerp(x0, x1, u), by = y1 - (y1 - y0) * 0.3 - hgt * Math.sin(Math.PI * u) ** 0.7 * 0.8; bars += `M${c1(bx)},${c1(by)} q${c1((r() - 0.5) * 30)},${c1(-14 - 20 * r())} ${c1((r() - 0.5) * 50)},${c1(-24 - 26 * r())} `; }
      return { body, blocks, bars };
    }
    OBJ.roof_fold = {
      times: (o) => rfTimes(o),
      make(g, o, id) {
        const S = o._stage, key = cIdOf(id), E = { key, cols: [], slabs: [], deb: [], glass: [], streams: [], shafts: [], bursts: [] }, r = rng(hash("e19crf" + (o.seed ?? 0) + key));
        const C = RF.cols(o), L = RF.slabs(o), B = (S && S.back) || g, FR = (S && S.front) || g, K = puffKit(g, (o.dust && o.dust.color) || "#9c978d", key + "p");
        const dsz = (o.dust && o.dust.size) ?? 1, fl = o.floor || [700, 1000];
        // gaps: the opened roof shows the sky; a column's gap = patch / colour
        E.holes = el("g", {}, B);
        const skyF = cSky(E.holes, o.sky, key, [[0, "#0d1620"], [420, "#1a2834"]]);
        for (const s of L) { const hg = el("path", { d: cPoly(s.poly), fill: s.kind === "glass" || s.b[1] < 40 ? skyF : o.back || "#121820", opacity: 0 }, E.holes); E.slabs.push({ s, hole: hg }); }
        for (const c of C) {
          const hole = el("g", { opacity: 0 }, B);
          if (c.patch && S) { const G2 = el("g", { "clip-path": cClip(hole, cPoly(c.poly), key + "ch" + c.i) }, hole), T = el("g", { transform: `translate(${c1(-c.patch[0])},${c1(-c.patch[1])})` }, G2); plateImage(S, T, {}); cShade(S, T); }
          else el("path", { d: cPoly(c.poly), fill: c.back || o.back || "#121820" }, hole);
          // pieces: base (cut → foot), shaft (top / poly top → cut), top (poly top → top)
          const zc = c.z ?? c.foot + 0.5, Lg = cLayer(S, zc, g), b = c.b, P = [];
          const band = (y0, y1) => [[b[0] - 1, y0], [b[2] + 1, y0], [b[2] + 1, y1], [b[0] - 1, y1]];
          if (c.top != null) P.push({ part: "top", poly: band(b[1] - 2, c.top) });
          P.push({ part: "shaft", poly: band(c.top ?? b[1] - 2, c.cut) }, { part: "base", poly: band(c.cut, c.foot + 2) });
          const pcs = P.map((q, j) => { const G = el("g", {}, Lg); cCut(S, G, q.poly, key + "c" + c.i + "_" + j); const cr = el("path", { d: `M${c1(b[0])},${c1(q.part === "base" ? c.cut : q.poly[2][1])} l${c1((b[2] - b[0]) * 0.3)},-6 l${c1((b[2] - b[0]) * 0.25)},8 l${c1((b[2] - b[0]) * 0.45)},-5`, fill: "none", stroke: INK, "stroke-width": 2.4, opacity: 0 }, G); return { ...q, G, cr }; });
          const bx = el("g", {}, FR), bs = burstMake(bx, { n: 10 }, K, key + "cb" + c.i), ls = burstMake(bx, { n: 12 }, K, key + "cl" + c.i);
          E.cols.push({ c, hole, pcs, bs, ls });
          // grit spraying from the base
          for (let k = 0; k < 6; k++) E.deb.push(chunkSpec(r, [lerp(b[0], b[2], r()), lerp(c.cut, c.foot, r())], [c.dir * (200 + 500 * r()), -250 - 450 * r()], c.foot + 10 + 60 * r(), 4 + 6 * r(), "concrete", c.t + 0.02 * k, {}));
        }
        // slabs: plate cut + cracks + beams / rebar / glass detail, sorted at their land front edge; the heap they become
        for (const Q of E.slabs) {
          const s = Q.s, z = s.land[3] + 0.6, Lg = cLayer(S, z, g), G = el("g", {}, Lg), b = s.b, w = b[2] - b[0], h = b[3] - b[1];
          const SC = cCut(S, G, s.poly, key + "s" + s.i);
          // a painted column crossing the slab: the slab carries the column's gap fill there (the column itself is its own piece)
          for (const c of C) { if (!c.patch || !S || c.b[2] < b[0] || c.b[0] > b[2] || c.b[3] < b[1] || c.b[1] > b[3]) continue; const G3 = el("g", { "clip-path": cClip(SC, cPoly(c.poly), key + "sp" + s.i + "_" + c.i) }, SC), T3 = el("g", { transform: `translate(${c1(-c.patch[0])},${c1(-c.patch[1])})` }, G3); plateImage(S, T3, {}); cShade(S, T3); }
          const dk = el("path", { d: cPoly(s.poly), fill: "#0b0d10", opacity: 0 }, G);
          // beams across it (steel I-beams sticking past the broken edge)
          const det = el("g", { opacity: 0 }, G); let beams = "", bars = "";
          const nb = s.beams ?? (s.kind === "glass" ? 2 : 1);
          for (let k = 0; k < nb; k++) { const v = (k + 1) / (nb + 1), y = b[1] + h * v, th = Math.max(6, Math.min(16, h * 0.12)); beams += cPoly([[b[0] - 14, y - th / 2], [b[2] + 18, y - th / 2 + 2], [b[2] + 18, y + th / 2 + 2], [b[0] - 14, y + th / 2]]) + " "; }
          el("path", { d: beams, fill: s.kind === "glass" ? "#5b6670" : "#4a4e53", stroke: INK, "stroke-width": 2 }, det);
          const nr = s.rebar ?? (s.kind === "glass" ? 3 : 7);
          for (let k = 0; k < nr; k++) { const edge = r() < 0.5, x = lerp(b[0], b[2], r()), y = edge ? b[3] : lerp(b[1], b[3], r()), dx = (r() - 0.5) * 30, dy = edge ? 14 + 18 * r() : (r() - 0.5) * 30; bars += `M${c1(edge ? x : b[r() < 0.5 ? 0 : 2])},${c1(y)} q${c1(dx * 0.4)},${c1(dy * 0.8)} ${c1(dx)},${c1(dy)} `; }
          el("path", { d: bars, fill: "none", stroke: "#3b2a20", "stroke-width": 3, "stroke-linecap": "round" }, det);
          el("path", { d: bars, fill: "none", stroke: "#8a5a3c", "stroke-width": 1.2, "stroke-linecap": "round" }, det);
          if (s.kind === "glass") { let gl = ""; for (let k = 1; k < 5; k++) gl += `M${c1(b[0] + (w * k) / 5)},${c1(b[1])} L${c1(b[0] + (w * k) / 5 + (r() - 0.5) * 8)},${c1(b[3])} `; el("path", { d: gl, fill: "none", stroke: "#26343b", "stroke-width": 2.2 }, det); }
          // cracks: the outline as a jagged ink line drawn in while it sags
          let ck = ""; s.poly.forEach((p, k) => { const q = s.poly[(k + 1) % s.poly.length], n = 6; for (let j = 0; j <= n; j++) { const u = j / n, x = lerp(p[0], q[0], u) + (j && j < n ? (r() - 0.5) * 10 : 0), y = lerp(p[1], q[1], u) + (j && j < n ? (r() - 0.5) * 10 : 0); ck += (j === 0 && k === 0 ? "M" : "L") + cP([x, y]) + " "; } });
          const cr = el("path", { d: ck, fill: "none", stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round", pathLength: 1, "stroke-dasharray": "0 1", opacity: 0 }, G);
          // the heap it becomes (sorted at the same depth, over the bodies)
          const HP = rfHeapPath(r, s.land, s.heap ?? Math.max(26, (s.land[3] - s.land[1]) * 0.7)), heap = el("g", { opacity: 0 }, Lg);
          el("path", { d: HP.body, fill: "#5c5d5e", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, heap);
          el("path", { d: HP.blocks, fill: "#7d7c78", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, heap);
          el("path", { d: HP.bars, fill: "none", stroke: "#3b2a20", "stroke-width": 2.6, "stroke-linecap": "round" }, heap);
          cShade(S, heap);
          const bz = el("g", {}, FR), bu = burstMake(bz, { n: 16 }, K, key + "sb" + s.i);
          Object.assign(Q, { G, dk, det, cr, heap, bu, Lg });
          // debris falling with it (from its broken edges) and bouncing off where it lands
          const per = Math.max(3, Math.round(((o.debris ?? 90) * 0.75) / Math.max(1, L.length)));
          for (let k = 0; k < per; k++) {
            const ts = s.t0 + s.hold * (0.3 + 0.7 * r()) + r() * s.fall * 0.6, M = rfSlabM(o, s, ts).M, p0 = cPt(M, [lerp(b[0], b[2], r()), lerp(b[1], b[3], 0.5 + 0.5 * r())]);
            const kind = s.kind === "glass" && r() < 0.5 ? "dark" : r() < 0.25 ? "plaster" : "concrete";
            E.deb.push(chunkSpec(r, p0, [(r() - 0.5) * 420, -60 + 260 * r()], lerp(s.land[1], s.land[3] + 40, r()), 5 + 13 * r() * (s.kind === "glass" ? 0.7 : 1), kind, ts, {}));
          }
          for (let k = 0; k < 4; k++) E.deb.push(chunkSpec(r, [lerp(s.land[0], s.land[2], r()), s.land[3] - 6], [(r() - 0.5) * 900, -380 - 420 * r()], s.land[3] + 10 + 70 * r(), 5 + 8 * r(), "concrete", s.tl + 0.02 * k, {}));
        }
        // loose roof debris raining over the whole collapse
        const T = rfTimes(o), tA = T.creak, tB = T.patter;
        const nRain = Math.max(0, Math.round((o.debris ?? 90) * 0.25));
        for (let k = 0; k < nRain; k++) { const x = lerp(-40, 1960, r()), ts = lerp(tA + 0.3, tB, r()); E.deb.push(chunkSpec(r, [x, -30 - 60 * r()], [(r() - 0.5) * 120, 80 * r()], lerp(fl[0], fl[1], r()), 3 + 9 * r(), r() < 0.3 ? "plaster" : "concrete", ts, {})); }
        chunkLayers(S, E.deb, false, g);
        // the sheet of roof glass
        if (o.glass) { const Gb = o.glass.box || [700, 0, 1200, 120], n = o.glass.n ?? 80, ta = (o.at ?? 0) + (o.glass.at ?? 1.2); for (let k = 0; k < n; k++) E.glass.push(glassSpec(r, lerp(Gb[0], Gb[2], r()), lerp(Gb[1], Gb[3], r()), ta + r() * 0.9, lerp(fl[0], fl[1], r()), 4 + 7 * r())); const GLm = new Map(); for (const sp of E.glass) { const k = Math.floor(sp.floor / 70); if (!GLm.has(k)) GLm.set(k, cLayer(S, k * 70 + 69.6, g)); sp.e = el("path", { d: sp.d, fill: "#bfe6ec", stroke: "#38545c", "stroke-width": 1, opacity: 0 }, GLm.get(k)); } }
        // plaster streams from the cracks
        for (const q of o.streams || []) { const Lg = cLayer(S, (o.floor || [700, 1000])[0] + 0.4, g), W = el("path", { d: "M0,0", fill: "#cbc4b4", opacity: 0 }, Lg), dots = Array.from({ length: 9 }, () => el("circle", { r: 2.2, fill: "#d9d2c2", stroke: shadeHex("#d9d2c2", 0.6), "stroke-width": 0.8, opacity: 0 }, Lg)); E.streams.push({ q, W, dots, foot: q[4] ?? fl[0] + 40 }); }
        // light shafts through the opened roof
        const sh = o.shafts === true ? [{ x: 820 }, { x: 960 }, { x: 1100 }] : o.shafts || [];
        if (sh.length) { const gid = key + "sg", gr = el("linearGradient", { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 }, el("defs", {}, FR)); el("stop", { offset: 0, "stop-color": "#dff0ea", "stop-opacity": 0.75 }, gr); el("stop", { offset: 1, "stop-color": "#dff0ea", "stop-opacity": 0 }, gr); for (const q of sh) { const w = q.w ?? 70, top = q.top ?? 0, bot = q.to ?? fl[1], lean = q.lean ?? (q.x - 960) * 0.35; E.shafts.push({ q, e: el("path", { d: cPoly([[q.x - w / 2, top], [q.x + w / 2, top], [q.x + w * 1.1 + lean, bot], [q.x - w * 1.1 + lean, bot]]), fill: `url(#${gid})`, opacity: 0 }, FR) }); } }
        // the dust wall: a mass that rises at the back line and rolls to the camera — its foot is sorted with the crowd (the dead in front of
        // it stay in front), its top and foot are rows of billows, its body a solid fill between them, a few lobes inside; once it has
        // passed the camera a full-frame cover (over the ropes too) holds the frame
        if (o.wall !== false) {
          const W = o.wall || {}, rw = rng(hash("e19cw" + key)), KW = W.color ? puffKit(g, W.color, key + "pw") : K, P = [], nT = W.n ?? 26;
          E.wlo = { type: "__e19cL", z: W.y ?? 640 }; const Wl = el("g", {}, null); E.wl = Wl; if (S && S.objs) { E.wob = { o: E.wlo, g: Wl, E: {}, sortable: true }; S.objs.push(E.wob); } else g.appendChild(Wl);
          for (let i = 0; i < nT; i++) P.push({ row: "top", x: -220 + ((i + 0.5) / nT) * 2360 + (rw() - 0.5) * 50, s: rw(), ph: rw() * 6.28 });
          for (let i = 0; i < 18; i++) P.push({ row: "in", x: lerp(-100, 2020, rw()), v: rw(), s: rw(), ph: rw() * 6.28 });
          for (let i = 0; i < nT; i++) P.push({ row: "foot", x: -220 + ((i + 0.5) / nT) * 2360 + (rw() - 0.5) * 50, s: rw(), ph: rw() * 6.28 });
          cloudMake(Wl, P, KW); for (const p of P) if (p.row === "in") p.noOl = true; // inner puffs: body only (no rings in a swallowed frame)
          E.wbody = el("rect", { x: -300, y: 0, width: 2520, height: 0, fill: KW.fill, opacity: 0 }, P.gB); // in the body pass
          E.wall = P; E.wK = KW; E.wFR = FR;
          // inside the mass: big SOFT puffs (lighter and darker, no outline) drifting, and specks of grit — the swallowed frame is a soft,
          // dense, moving dust (never a field of rings, never a flat block)
          const LG = el("g", {}, Wl), wc = W.color || K.col, fL = softKit(g, shadeHex(wc, 1.18), key + "wl", 0.55), fD = softKit(g, shadeHex(wc, 0.7), key + "wd", 0.35);
          E.lobes = Array.from({ length: 12 }, (u, i) => ({ x: lerp(-200, 2120, rw()), v: rw(), s: rw(), ph: rw() * 6.28, e: el("circle", { fill: i % 3 === 2 ? fD : fL, opacity: 0, r: 0 }, LG) }));
          E.specks = Array.from({ length: 46 }, () => ({ x: rw() * 2200 - 140, v: rw(), s: rw(), ph: rw() * 6.28, e: el("circle", { fill: shadeHex(wc, rw() < 0.5 ? 0.62 : 1.25), opacity: 0, r: 0 }, LG) }));
        }
        // the shake grows: creak → each column → each slab → the wall
        if (o.shake !== false && S) { const A = o.shake ?? 16, list = [[T.creak, 1.4, A * 0.12]]; C.forEach((c, i) => list.push([c.t, 0.55, A * (0.3 + 0.08 * i)])); const sl = L.slice().sort((a, b) => a.tl - b.tl); sl.forEach((s, i) => list.push([s.tl, 0.6, A * (0.45 + (0.55 * i) / Math.max(1, sl.length - 1))])); if (T.wall != null) list.push([T.wall, 2.2, A * 0.5]); cShake(S, list); }
        E.T = T; E.C = C; E.L = L; E.K = K; E.dsz = dsz;
        return E;
      },
      draw(E, o, t, on0, S) {
        void on0; const on = o.until == null || t < o.until, T = E.T, dsz = E.dsz;
        // columns
        for (const Q of E.cols) {
          const c = Q.c, moved = on && t > c.t; Q.hole.setAttribute("opacity", moved ? 1 : 0);
          for (const P of Q.pcs) { P.G.setAttribute("transform", cMs(on ? rfColM(c, P.part, t) : cMI)); P.G.setAttribute("opacity", on ? 1 : 0); P.cr.setAttribute("opacity", moved ? 1 : 0); }
          const cx = (c.b[0] + c.b[2]) / 2, Ms = rfColM(c, "shaft", rfColLand(c)), tipPt = cPt(Ms, [cx, c.b[1]]);
          burstDraw(Q.bs, { x0: cx - 30, x1: cx + 30 + c.dir * 60, y: c.foot, at: c.t, h: 50, spread: 50, toward: 20, R: 26 * dsz, life: 2.2, n: 10 }, on ? t : -99);
          burstDraw(Q.ls, { x0: Math.min(cx, tipPt[0]), x1: Math.max(cx, tipPt[0]), y: Math.max(c.foot, tipPt[1]) - 10, at: rfColLand(c), h: 70, spread: 60, toward: 40, R: 34 * dsz, life: 2.6, n: 12 }, on ? t : -99);
        }
        // slabs
        for (const Q of E.slabs) {
          const s = Q.s, { M, ph } = rfSlabM(o, s, t), landed = t >= s.tl;
          Q.hole.setAttribute("opacity", on && t >= s.t0 + s.hold * 0.5 ? 1 : 0);
          const fadeOut = cSeg(t, s.tl, s.tl + 0.14);
          Q.G.setAttribute("transform", cMs(M)); Q.G.setAttribute("opacity", on ? c3(1 - fadeOut) : 0);
          Q.dk.setAttribute("opacity", c3(0.45 * cSeg(t, s.t0 + s.hold, s.tl)));
          Q.det.setAttribute("opacity", ph >= 1 ? 1 : c3(cSeg(t, s.t0 - 0.25, s.t0)));
          const cp = cSeg(t, s.t0 - (o.creak ?? 0.8), s.t0 + 0.05); Q.cr.setAttribute("opacity", on && cp > 0 ? 1 : 0); Q.cr.setAttribute("stroke-dasharray", `${c3(cp)} 1`);
          const hu = cSeg(t, s.tl - 0.02, s.tl + 0.22); Q.heap.setAttribute("opacity", on && landed ? 1 : 0);
          Q.heap.setAttribute("transform", landed ? `translate(0,${c1((1 - EASE.out(hu)) * (s.land[3] - s.land[1]) * 0.8)}) ` + cMs(cS(1, 0.25 + 0.75 * EASE.out(hu), (s.land[0] + s.land[2]) / 2, s.land[3])) : "");
          const L = s.land; burstDraw(Q.bu, { x0: L[0] - 20, x1: L[2] + 20, y: L[3] - 8, at: s.tl - 0.03, h: 90 + (L[3] - L[1]) * 0.6, spread: (L[2] - L[0]) * 0.25 + 40, toward: 50, R: (34 + (L[2] - L[0]) * 0.05) * dsz, life: 3.2, n: 16 }, on ? t : -99);
        }
        chunkDraw(E.deb, on ? t : -99);
        glassDraw(E.glass, on ? t : -99);
        for (const Q of E.streams) {
          const [x, y, a0, a1] = Q.q, ta = (o.at ?? 0) + a0, tb = a1 != null ? (o.at ?? 0) + a1 : 1e9, v = 900;
          if (!on || t < ta) { Q.W.setAttribute("opacity", 0); Q.dots.forEach((d) => d.setAttribute("opacity", 0)); continue; }
          const yb = Math.min(Q.foot, y + v * (t - ta)), yt = t > tb ? Math.min(yb, y + v * (t - tb)) : y;
          if (yt >= yb - 1) { Q.W.setAttribute("opacity", 0); Q.dots.forEach((d) => d.setAttribute("opacity", 0)); continue; }
          const w0 = 1.6, w1 = 2 + 0.012 * (yb - yt);
          Q.W.setAttribute("d", cPoly([[x - w0, yt], [x + w0, yt], [x + w1, yb], [x - w1, yb]])); Q.W.setAttribute("opacity", 0.38);
          Q.dots.forEach((d, k) => { const u = (k / Q.dots.length + t * 1.7) % 1, yy = lerp(yt, yb, u); d.setAttribute("cx", c1(x + Math.sin(k * 2.3 + t * 5) * w1 * 0.8)); d.setAttribute("cy", c1(yy)); d.setAttribute("opacity", 0.9); });
        }
        for (const Q of E.shafts) { const q = Q.q, ta = q.t != null ? (o.at ?? 0) + q.t : T.roar + 0.3; Q.e.setAttribute("opacity", on ? c3(0.2 * smooth(cSeg(t, ta, ta + 0.8)) * (0.85 + 0.15 * Math.sin(t * 2.1 + q.x))) : 0); }
        // the dust wall (moved to the top of the front layer once: ropes / sparks made after it stay under the dust)
        if (E.wall) {
          const W = o.wall || {}, ta = T.wall, dur = W.dur ?? 2, yb = W.y ?? 640, u = cSeg(t, ta, ta + dur), live = on && t >= ta;
          const yf = lerp(yb, 1380, Math.pow(u, 1.5)), H = lerp(W.h ?? 170, 1700, Math.pow(cSeg(yf, yb, 1380), 1.2)) * smooth(cSeg(t, ta, ta + 0.5)), yt = yf - H;
          const Rt = (34 + H * 0.11) * dsz, Rf = (30 + (yf - yb) * 0.16) * dsz;
          E.wlo.z = yf;
          // past the camera: out of the sort, on top of the front layer (over the ropes / sparks too); seeking back puts it back
          if (E.wob) { const over = live && yf >= 1120; if (over && E.wob.sortable) { E.wob.sortable = false; E.wFR.appendChild(E.wl); } else if (!over && !E.wob.sortable) E.wob.sortable = true; }
          puffSpan(E.wK, yt - Rt, yf + Rf * 0.5);
          if (!live || H < 4) { E.wall.forEach(puffOff); E.wbody.setAttribute("opacity", 0); E.lobes.concat(E.specks).forEach((q) => q.e.setAttribute("opacity", 0)); }
          else {
            E.wbody.setAttribute("y", c1(yt)); E.wbody.setAttribute("height", c1(Math.max(0, yf - yt - Rf * 0.3))); E.wbody.setAttribute("opacity", 1);
            for (const p of E.wall) {
              const b = Math.sin(t * 1.6 + p.ph), x = p.x + Math.sin(t * 0.7 + p.ph) * 14;
              if (p.row === "top") puffSet(p, x, yt + Rt * 0.15 + b * Rt * 0.12, Rt * (0.75 + 0.5 * p.s) * (1 + 0.06 * b), 1);
              else if (p.row === "foot") puffSet(p, x, yf - Rf * 0.35 - b * 4, Rf * (0.7 + 0.5 * p.s) * (1 + 0.05 * b), 1);
              else puffSet(p, x, lerp(yt + Rt, yf - Rf, p.v), Math.min(Rt, Rf) * (0.5 + 0.4 * p.s), 1);
            }
            const band = yf - yt, inner = band > 3 * Rt;
            for (const q of E.lobes) { const b = Math.sin(t * 0.9 + q.ph), R = (120 + 0.22 * band) * (0.6 + 0.5 * q.s) * (1 + 0.06 * b) * dsz; if (!inner) { q.e.setAttribute("opacity", 0); continue; } softSet(q.e, q.x + Math.sin(t * 0.35 + q.ph) * 60 + 18 * t, lerp(yt + Rt, yf - Rf * 0.5, q.v) - b * 14, R); }
            for (const q of E.specks) { if (!inner) { q.e.setAttribute("opacity", 0); continue; } const x = ((q.x + t * (30 + 40 * q.s) + Math.sin(t * 1.7 + q.ph) * 12) % 2200 + 2200) % 2200 - 140, y = lerp(yt + Rt * 0.8, yf - Rf * 0.3, q.v) + Math.sin(t * 1.1 + q.ph) * 10 + ((t * 25 * q.s) % 60); q.e.setAttribute("cx", c1(x)); q.e.setAttribute("cy", c1(y)); q.e.setAttribute("r", c1((1.4 + 2.2 * q.s) * dsz)); q.e.setAttribute("opacity", 0.55); }
          }
        }
      },
      point(E, o, name, t) {
        const m = typeof name === "string" && /^([cs])(\d+)(?::(\w+))?$/.exec(name); if (!m) return null;
        if (m[1] === "c") { const c = RF.cols(o)[+m[2]]; if (!c) return null; const cx = (c.b[0] + c.b[2]) / 2; return cPt(rfColM(c, "base", t), m[3] === "foot" ? [cx, c.foot] : [cx, c.cut + (c.foot - c.cut) * 0.3]); }
        const s = RF.slabs(o)[+m[2]]; if (!s) return null; return cPt(rfSlabM(o, s, t).M, s.c);
      },
    };
    // crowd kill `under: "<roof_fold id>"` — each dead one goes down as the slab whose `land` box (± `pad` px, 24) holds its feet lands;
    // the ones under no slab: at `at` + a spread over `dur` if the wave has an `at`, else they stay up. Hook: crowdKills.
    Object.defineProperty(OBJ, "__e19cKills", { enumerable: false, value: (C, members, W, out, stateOf, styleOf) => {
      const S = CUR, ob = S && S.objs.find((x) => x.o.type === "roof_fold" && x.o.id === W.under), o = ob && ob.o; if (!o) return;
      const L = RF.slabs(o).slice().sort((a, b) => a.tl - b.tl), pad = W.pad ?? 24, frac = W.frac ?? 1, WT = rfTimes(o).wall, WD = (o.wall && o.wall.dur) ?? 2, WY = (o.wall && o.wall.y) ?? 640;
      members.forEach((m, i) => {
        if (out[i] != null || ((m.ph * 613.7) % 1) >= frac) return;
        let tk = null;
        for (const s of L) { const p = stateOf(C, m, s.tl), B = s.land; if (p.x >= B[0] - pad && p.x <= B[2] + pad && p.y >= B[1] - pad && p.y <= B[3] + pad * 0.5) { tk = s.tl - 0.06 + ((m.ph * 131.7) % 1) * (W.jitter ?? 0.1); break; } }
        if (tk == null && W.at != null) tk = W.at + ((m.ph * 977.31) % 1) * (W.dur ?? 1);
        // the dust wall passing over a dead one still up buries it (its front reaches the feet line), unless `wall: false` on the wave
        if (o.wall !== false && W.wall !== false && WT != null) { const p = stateOf(C, m, WT), u = Math.pow(clamp((p.y + 30 - WY) / (1380 - WY), 0, 1), 1 / 1.5), tw = WT + WD * u - 0.45; if (tk == null || tk > tw) tk = tw; }
        const sd = S.shotDur ?? S.dur; if (tk != null && sd != null && tk > sd + 0.05) tk = null; // after the cut: this shot never shows it
        if (tk != null) out[i] = { t: tk, style: W.style && W.style !== "mix" ? W.style : styleOf(m.ph), fx: W.fx !== false, dur: W.fall ?? 0.5 };
      });
    } });

    // ================================================================ (2) facade_fold — a building front folding down
    // { type: "facade_fold", id, at (the ground floor starts to buckle), rows: [line0 (roofline), line1, …, lineN (the wall foot)] (each
    //   [[x, y], [x, y]] across the front; the storeys are the bands between them), cols: [x0, x1, …] (bay edges), gap? (s between storeys,
    //   0.36: ground floor first), g? (px/s², 2000), vee?: { x, w? (px, 600), depth? (px, 46), lead? (s, 0.35) } (the roofline sags in a V
    //   toward x; bays near it go first), peel? (deg, 12: the top band tips out), split? ([2, 2] chunks per cell), windows?: [[x0, y0, x1,
    //   y1]…] (they pop out), heap?: [[x, y]…] (the rubble line it settles into, left → right: the twin's rubble top; pieces vanish below it
    //   as it rises), reveal_plate (the rubble twin: shown where the front has gone, below the rising heap line), sky? ("#22313d" above it),
    //   settle?: { at, dur } (s after `at`; the whole picture crossfades to the twin under the plume) | false, last?: { poly, when? (s after
    //   `at`), sway? { deg? (0.8), period? (2.2) }, tip? (deg, −10), drop? (px, 180), dur? (0.7), window?: [[x, y] × 4] (lit glass on the
    //   piece), glow? ("#ffc56a"), die? (s the glow takes to die after it lands, 1.3), dust? }, plume?: { at?, h? (560), toward? (260),
    //   R? (70), n? (64), clear? (s after `at` the plume starts thinning; default settle end), drift? (px/s, 60), color? } | false,
    //   skid? (n, 26: chunks skidding over the yard toward the camera, landing up to `reach` px below the foot, 320), debris? (n, 40),
    //   ropes? (nothing: use rope `taut` keys), shake? (px, 18) | false, seed? }
    //   Times: OBJ.facade_fold.times(o) → { buckle, storeys: [start per row, top → bottom], heap: [t0, t1], last: [falls, lands], glowOut }.
    //   Points: "last:tl" | "last:window" (the lit window's middle) | "r<row>c<col>" (a cell's middle).
    const yOn = (L, x) => { const [[ax, ay], [bx, by]] = L; return ay + ((by - ay) * (x - ax)) / ((bx - ax) || 1); };
    function ffGeo(o) {
      const rows = o.rows || [], cols = o.cols || [], R = Math.max(0, rows.length - 1), Cn = Math.max(0, cols.length - 1), at = o.at ?? 0, gap = o.gap ?? 0.36, V = o.vee || null;
      const cells = [];
      for (let r = 0; r < R; r++) for (let c = 0; c < Cn; c++) {
        const xa = cols[c], xb = cols[c + 1], poly = [[xa, yOn(rows[r], xa)], [xb, yOn(rows[r], xb)], [xb, yOn(rows[r + 1], xb)], [xa, yOn(rows[r + 1], xa)]];
        const xc = (xa + xb) / 2, close = V ? Math.max(0, 1 - Math.abs(xc - V.x) / (V.w ?? 600)) : 0;
        cells.push({ r, c, poly, xc, close, h: poly[3][1] - poly[0][1], ts: at + (R - 1 - r) * gap - (V ? (V.lead ?? 0.35) * close : 0) + (cRnd(c * 7.31 + (o.seed ?? 0)) - 0.5) * (o.jitter ?? 0.2) });
      }
      return { R, Cn, cells, rows, cols, at, gap, V, g: o.g ?? 650, ground: rows[R] || [[0, 1000], [1920, 1000]] };
    }
    const ffHeapY = (o, G, T, x, t) => { const g0 = yOn(G.ground, x); if (!o.heap) return g0; const H = o.heap; let hy = H[0][1]; for (let i = 0; i < H.length - 1; i++) if (x >= H[i][0] && x <= H[i + 1][0]) { hy = lerp(H[i][1], H[i + 1][1], (x - H[i][0]) / ((H[i + 1][0] - H[i][0]) || 1)); break; } if (x > H[H.length - 1][0]) hy = H[H.length - 1][1]; return lerp(g0, Math.min(g0, hy), smooth(cSeg(t, T.heap[0], T.heap[1]))); };
    function ffTimes(o) {
      const G = ffGeo(o), st = []; for (let r = 0; r < G.R; r++) st.push(Math.min(...G.cells.filter((c) => c.r === r).map((c) => c.ts)));
      const b = Math.min(...st.concat([G.at])), Hm = G.cells.length ? Math.max(...G.cells.map((c) => c.poly[3][1])) - Math.min(...G.cells.map((c) => c.poly[0][1])) : 400, end = Math.max(...st.concat([G.at])) + Math.sqrt((2 * Hm) / G.g) * 0.8 + 0.3, Lr = o.last;
      const lf = Lr && Lr.when != null ? G.at + Lr.when : null, ll = lf != null ? lf + (Lr.dur ?? 0.7) : null;
      return { buckle: b, storeys: st, heap: [b + 0.15, end + 0.4], last: lf != null ? [lf, ll] : null, glowOut: lf != null ? ll + (Lr.die ?? 1.3) : null, end };
    }
    // a column of the front: how far each band has gone down at t (pancake: a band rides down on the one under it)
    function ffDrops(o, G, c, t) {
      const out = new Array(G.R).fill(0), sq = new Array(G.R).fill(1), V = G.V;
      let topDrop = 0;
      for (let r = G.R - 1; r >= 0; r--) {
        const cell = G.cells[r * G.Cn + c], tau = t - cell.ts;
        if (r === G.R - 1) { const u = EASE.in(cSeg(tau, 0, 0.6)), sy = 1 - 0.72 * u, sink = tau > 0.6 ? 0.5 * G.g * (tau - 0.6) ** 2 : 0; sq[r] = sy; out[r] = sink; topDrop = cell.h * (1 - sy) + sink; }
        else { const own = tau > 0 ? 0.5 * G.g * tau * tau : 0, follow = Math.max(0, topDrop - 6); out[r] = Math.max(own, follow); topDrop = out[r]; }
      }
      const vs = V ? (V.depth ?? 46) * G.cells[c].close * smooth(cSeg(t, G.at - 0.35, G.at + 0.6)) : 0;
      const crush = out.map((d, r) => (r === G.R - 1 ? G.cells[r * G.Cn + c].h * (1 - sq[r]) + d : d));
      return { out: out.map((d, r) => d + vs * (r === G.R - 1 ? 0.3 : 1)), sq, crush };
    }
    function ffCellM(o, G, cell, t, drops) {
      const tau = t - cell.ts, bl = cell.poly[3], br = cell.poly[2], bm = [(bl[0] + br[0]) / 2, (bl[1] + br[1]) / 2], side = G.V ? Math.sign(cell.xc - G.V.x) || 1 : 1;
      let M = cT(0, drops.out[cell.r]);
      const shud = tau > -0.45 && tau < 0.05 ? Math.sin(t * 61 + cell.c) * 1.6 : 0;
      if (shud) M = cMul(cT(shud, 0), M);
      if (cell.r === G.R - 1) M = cMul(M, cMul(cR(-side * 5 * EASE.in(cSeg(tau, 0, 0.6)), bm[0], bm[1]), cS(1 + 0.04 * cSeg(tau, 0, 0.6), drops.sq[cell.r], bm[0], bm[1])));
      else if (cell.r === 0 && tau > 0) { const u = EASE.in(cSeg(tau, 0, 0.75)), pk = o.peel ?? 12; M = cMul(M, cMul(cR(-side * pk * 0.45 * u, bm[0], bm[1]), cS(1 + 0.07 * u, 1 - 0.38 * u, bm[0], bm[1]))); }
      else if (tau > 0) M = cMul(M, cR(-side * 3 * cSeg(tau, 0, 0.6), bm[0], bm[1]));
      return M;
    }
    // a cell crumbles by how far it has been crushed / dropped: its chunks spread, fall apart and turn
    function ffSubM(cell, sub, crush) {
      const u = EASE.in(cSeg(crush, 12, 12 + cell.h * 1.1)); if (u <= 0) return cMI;
      const cc = cCen(cell.poly), sc = sub.cen, dx = sc[0] - cc[0], dy = sc[1] - cc[1], L = Math.hypot(dx, dy) || 1;
      return cMul(cT((dx / L) * 50 * u + sub.jx * 34 * u, (dy / L) * 24 * u + 150 * sub.jy * u * u), cR(sub.rot * u, sc[0], sc[1]));
    }
    function ffLastM(o, G, t) {
      const Lr = o.last, b = cBox(Lr.poly), piv = [(b[0] + b[2]) / 2, b[3]], T = ffTimes(o), sw = Lr.sway || {};
      if (!T.last || t < T.last[0]) return cR(Math.sin((t * 2 * Math.PI) / (sw.period ?? 2.2)) * (sw.deg ?? 0.8) * smooth(cSeg(t, T.buckle, T.buckle + 1)), piv[0], piv[1]);
      const u = cSeg(t, T.last[0], T.last[1]), g = u * u, tip = Lr.tip ?? -10, bb = t - T.last[1], reb = bb > 0 ? -6 * Math.abs(Math.sin(bb * 15)) * Math.exp(-bb * 7) : 0;
      const r0 = Math.sin((T.last[0] * 2 * Math.PI) / (sw.period ?? 2.2)) * (sw.deg ?? 0.8);
      return cMul(cT(0, (Lr.drop ?? 180) * g + reb), cR(lerp(r0, tip, Math.sqrt(u)), piv[0], piv[1]));
    }
    OBJ.facade_fold = {
      times: (o) => ffTimes(o),
      make(g, o, id) {
        const S = o._stage, key = cIdOf(id), G = ffGeo(o), T = ffTimes(o), r = rng(hash("e19cff" + (o.seed ?? 0) + key)), B = (S && S.back) || g, FR = (S && S.front) || g;
        const E = { key, G, T, cells: [], deb: [], glass: [], pops: [] };
        const allPoly = G.cells.map((c) => cPoly(c.poly)).join(" ") + (o.last ? " " + cPoly(o.last.poly) : "");
        // behind: the sky, then the rubble twin below the rising heap line (a clip path redrawn each frame)
        E.hole = el("g", { "clip-path": cClip(B, allPoly, key + "ha") }, B);
        const skyF = cSky(E.hole, o.sky, key, [[0, "#283b49"], [200, "#3c5a64"], [400, "#557b7c"], [700, "#58656b"]]);
        if (o.reveal_plate && S) { const Hg = el("g", {}, E.hole); plateImage(S, Hg, {}, o.reveal_plate); cShade(S, Hg); E.notYet = el("path", { d: "M0,0", fill: skyF }, E.hole); }
        else el("rect", { x: -100, y: -400, width: 2120, height: 1600, fill: skyF }, E.hole);
        // the building's dark INTERIOR behind the front (what the cracks and gaps show while it still stands): deep shadow, floor-slab edges
        // riding down with their storeys, dark column lines — its top sinks with each bay's top band, so the sky only shows where it is gone
        { const yTop = Math.min(...G.cells.map((c) => c.poly[0][1])), yBot = Math.max(...G.cells.map((c) => c.poly[3][1])), gid = key + "ig", IN = o.interior || {};
          const gr = el("linearGradient", { id: gid, gradientUnits: "userSpaceOnUse", x1: 0, y1: yTop, x2: 0, y2: yBot }, el("defs", {}, E.hole)); el("stop", { offset: 0, "stop-color": IN.top || "#25282d" }, gr); el("stop", { offset: 1, "stop-color": IN.foot || "#121418" }, gr);
          E.bkC = el("path", { d: "M0,0" }, el("clipPath", { id: key + "bk" }, el("defs", {}, E.hole)));
          const BK = el("g", { "clip-path": `url(#${key}bk)` }, E.hole);
          el("rect", { x: -100, y: yTop - 300, width: 2120, height: yBot - yTop + 400, fill: `url(#${gid})` }, BK);
          el("path", { d: G.cols.map((x) => `M${c1(x)},${c1(yTop - 200)} L${c1(x)},${c1(yBot + 40)}`).join(" "), stroke: "#0a0b0d", "stroke-width": 9, opacity: 0.8 }, BK);
          E.floors = el("path", { d: "M0,0", fill: "none", stroke: IN.slab || "#4a4f56", "stroke-width": 9 }, BK); E.floorsI = el("path", { d: "M0,0", fill: "none", stroke: INK, "stroke-width": 2.2 }, BK); }
        if (o.reveal_plate && o.settle !== false && S) { E.set = el("g", { opacity: 0 }, B); plateImage(S, E.set, {}, o.reveal_plate); cShade(S, E.set); }
        // the front pieces (behind the plate's fg: the light tower, the dozer stay in front), clipped above the heap line
        // `keep` polys (a lamp post, a sign, a panel painted IN FRONT of the front): cut out of every falling piece, redrawn from the plate on top
        const keepD = (o.keep || []).map(cPoly).join(" ");
        E.F = el("g", {}, B); E.aboveC = el("path", { d: "M0,0" }, el("clipPath", { id: key + "ab" }, el("defs", {}, E.F)));
        const Fg = el("g", { "clip-path": `url(#${key}ab)` }, E.F);
        const sp = o.split || [2, 2];
        for (const cell of G.cells) {
          const CG = el("g", {}, Fg), subs = [], [a, b2, c2, d] = cell.poly;
          // a jittered sp[0] × sp[1] grid inside the quad
          const P = (u, v) => { const top = [lerp(a[0], b2[0], u), lerp(a[1], b2[1], u)], bot = [lerp(d[0], c2[0], u), lerp(d[1], c2[1], u)]; return [lerp(top[0], bot[0], v), lerp(top[1], bot[1], v)]; };
          const J = []; for (let i = 0; i <= sp[0]; i++) { J.push([]); for (let j = 0; j <= sp[1]; j++) { const inner = i > 0 && i < sp[0] && j > 0 && j < sp[1], eu = i > 0 && i < sp[0] ? (r() - 0.5) * 0.25 / sp[0] : 0, ev = j > 0 && j < sp[1] ? (r() - 0.5) * 0.3 / sp[1] : 0; void inner; J[i].push(P(i / sp[0] + eu, j / sp[1] + ev)); } }
          for (let i = 0; i < sp[0]; i++) for (let j = 0; j < sp[1]; j++) {
            const poly = [J[i][j], J[i + 1][j], J[i + 1][j + 1], J[i][j + 1]], SG = el("g", {}, CG);
            cCut(S, SG, poly, key + "q" + cell.r + "_" + cell.c + "_" + i + j, undefined, keepD);
            const crE = el("path", { d: cPoly(poly), fill: "none", stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round", opacity: 0 }, SG);
            subs.push({ G: SG, poly, cen: cCen(poly), jx: r() - 0.5, jy: 0.4 + r(), rot: (r() - 0.5) * 50, cr: crE });
          }
          E.cells.push({ cell, G: CG, subs });
          // dust puffing out of its cracks as it goes (anchored where it is a beat after it starts to fall)
          { const ta = cell.ts + 0.3, D0 = ffDrops(o, G, cell.c, ta), ce = cPt(ffCellM(o, G, cell, ta, D0), cCen(cell.poly)); E.cells[E.cells.length - 1].gd = { at: ce, w: cell.poly[1][0] - cell.poly[0][0] }; }
          // debris off its lower edge when it goes, skidding out over the yard
          const nd = Math.max(1, Math.round((o.debris ?? 40) / G.cells.length));
          for (let k = 0; k < nd; k++) { const x = lerp(cell.poly[3][0], cell.poly[2][0], r()), y0 = yOn(G.ground, x); E.deb.push(chunkSpec(r, [x, lerp(cell.poly[0][1], cell.poly[3][1], 0.7 + 0.3 * r())], [(r() - 0.5) * 300, -100 - 200 * r()], y0 + 10 + 90 * r(), 6 + 10 * r(), r() < 0.6 ? "brick" : "concrete", cell.ts + 0.25 + 0.5 * r(), { skid: 0.5 })); }
        }
        // windows popping out: the hole goes black on its piece, the pane flies out turning, shards
        for (const [wi, w] of (o.windows || []).entries()) {
          const cx = (w[0] + w[2]) / 2, cy = (w[1] + w[3]) / 2, ce = E.cells.find((q) => { const p = q.cell.poly; return cx >= p[0][0] && cx <= p[1][0] && cy >= yOn([p[0], p[1]], cx) && cy <= yOn([p[3], p[2]], cx); }); if (!ce) continue;
          const sub = ce.subs.reduce((best, s) => (Math.hypot(s.cen[0] - cx, s.cen[1] - cy) < Math.hypot(best.cen[0] - cx, best.cen[1] - cy) ? s : best), ce.subs[0]);
          const tp = ce.cell.ts + 0.04 + 0.12 * r(), dk = el("rect", { x: c1(w[0] + 2), y: c1(w[1] + 2), width: c1(w[2] - w[0] - 4), height: c1(w[3] - w[1] - 4), fill: "#0c0f13", opacity: 0 }, sub.G);
          const pane = el("g", { opacity: 0 }, FR), pw = w[2] - w[0], ph = w[3] - w[1];
          el("rect", { x: c1(-pw / 2), y: c1(-ph / 2), width: c1(pw), height: c1(ph), fill: "#2b3a44", stroke: "#cfc6b4", "stroke-width": 3 }, pane);
          el("path", { d: `M${c1(-pw / 2)},0 L${c1(pw / 2)},0`, stroke: "#cfc6b4", "stroke-width": 2.4 }, pane);
          el("rect", { x: c1(-pw / 2 - 1.5), y: c1(-ph / 2 - 1.5), width: c1(pw + 3), height: c1(ph + 3), fill: "none", stroke: INK, "stroke-width": 1.6 }, pane);
          E.pops.push({ ce, sub, dk, pane: wi % 2 ? null : pane, tp, c: [cx, cy], vx: (r() - 0.5) * 140, vy: -90 - 90 * r(), spin: (r() - 0.5) * 420, gr: 0.25 + 0.25 * r() });
          if (wi % 2) pane.setAttribute("display", "none");
          for (let k = 0; k < 5; k++) E.glass.push(glassSpec(r, cx + (r() - 0.5) * pw, cy + (r() - 0.5) * ph, tp + 0.05 * k, yOn(G.ground, cx) + 30 * r(), 4 + 5 * r()));
        }
        // the last piece: its own cut, a lit window on it, a halo in the frame
        if (o.last) {
          const Lr = o.last;
          E.LG = el("g", {}, B); E.lastClip = el("path", { d: "M0,0" }, el("clipPath", { id: key + "lc" }, el("defs", {}, E.LG)));
          const LG2 = el("g", { "clip-path": `url(#${key}lc)` }, E.LG); E.LP = el("g", {}, LG2); cCut(S, E.LP, Lr.poly, key + "lp", undefined, keepD);
          if (Lr.window) { E.wDark = el("path", { d: cPoly(Lr.window), fill: "#161a20", opacity: 0 }, E.LP); E.wLit = el("path", { d: cPoly(Lr.window), fill: Lr.glow || "#ffc56a", opacity: 0 }, E.LP); const hid2 = key + "wh", gr = el("radialGradient", { id: hid2 }, el("defs", {}, FR)); el("stop", { offset: 0, "stop-color": Lr.glow || "#ffc56a", "stop-opacity": 0.55 }, gr); el("stop", { offset: 1, "stop-color": Lr.glow || "#ffc56a", "stop-opacity": 0 }, gr); E.halo = el("circle", { r: 0, fill: `url(#${hid2})`, opacity: 0 }, FR); }
          E.lastBurst = burstMake(el("g", {}, FR), { n: 26 }, puffKit(g, (o.plume && o.plume.color) || "#a39d93", key + "lb"), key + "lb");
        }
        if (keepD && S) { const KG = el("g", { "clip-path": cClip(B, keepD, key + "kp") }, B); plateImage(S, KG, {}); cShade(S, KG); }
        // skidding debris over the yard toward the camera
        const nk = o.skid ?? 26, reach = o.reach ?? 320, x0 = G.cols[0], x1 = G.cols[G.cols.length - 1];
        for (let k = 0; k < nk; k++) { const x = lerp(x0, x1, r()), yg = yOn(G.ground, x); E.deb.push(chunkSpec(r, [x, yg - 20 - 60 * r()], [(r() - 0.5) * 500, -260 - 300 * r()], yg + 30 + reach * Math.pow(r(), 0.7), 6 + 12 * r(), r() < 0.55 ? "brick" : "concrete", lerp(T.buckle + 0.3, T.end, r()), { skid: 0.9 + 0.6 * r(), spin: 700 })); }
        chunkLayers(S, E.deb, false, g);
        if (o.gapDust !== false) { const gg = el("g", {}, FR), Kg = puffKit(g, (o.plume && o.plume.color) || "#a39d93", key + "gk"); for (const Q of E.cells) Q.gb = burstMake(gg, { n: 5 }, Kg, key + "g" + Q.cell.r + "_" + Q.cell.c); }
        const GLg = el("g", {}, FR); for (const sp2 of E.glass) sp2.e = el("path", { d: sp2.d, fill: "#bfe6ec", stroke: "#38545c", "stroke-width": 1, opacity: 0 }, GLg);
        // the plume: LAYERED — soft translucent outer puffs behind, a denser core (outline only on its front puffs), a soft veil in front,
        // small wisps breaking off its edges; it rises along the whole width (in front of a standing last bay's lower floors too), each bay's
        // when its ground floor goes, boils up and rolls toward the camera, darker underneath, lit warm near `warm` (a lamp); then it thins
        if (o.plume !== false) {
          const Pm = o.plume || {}, col = Pm.color || "#a39d93", W = Pm.warm, wcol = W ? W.color || "#d9bb8f" : null, n = Pm.n ?? 64, rp = rng(hash("e19cpl" + key));
          const K = puffKit(g, col, key + "pp"), KW = W ? puffKit(g, wcol, key + "pw") : null, sF = softKit(g, col, key + "pf", Pm.soft ?? 0.62), sW = W ? softKit(g, wcol, key + "pfw", Pm.soft ?? 0.62) : null;
          const px0 = Pm.x0 ?? (o.last ? Math.min(cBox(o.last.poly)[0], x0) : x0 - 60), px1 = Pm.x1 ?? x1 + 40, lastX = o.last ? cBox(o.last.poly)[2] : -1e9;
          const mk = (m, kind) => Array.from({ length: m }, () => ({ x: lerp(px0, px1, rp()), d: rp(), h: rp(), s: rp(), ph: rp() * 6.28, dl: rp(), kind }));
          const warmOf = (p) => !!W && Math.abs(p.x - W.x) < (W.r ?? 700) * (0.75 + 0.5 * p.s);
          const PG = el("g", {}, FR), back = mk(Math.round(n * 0.5), "soft"), core = mk(Math.round(n * 0.75), "core"), veil = mk(Math.round(n * 0.3), "veil"), wisp = mk(Math.round(n * 0.45), "wisp");
          core.sort((a, b2) => a.d - b2.d);
          for (const p of back) p.e = el("circle", { fill: warmOf(p) ? sW : sF, opacity: 0, r: 0 }, PG);
          cloudMake(PG, core, K, 0.2); for (const p of core) { p.noOl = p.d < 0.62; if (KW && warmOf(p)) { p.eb.setAttribute("fill", KW.fill); p.eh.setAttribute("fill", KW.hi); p.eo.setAttribute("fill", KW.ink); } }
          for (const p of veil) p.e = el("circle", { fill: warmOf(p) ? sW : sF, opacity: 0, r: 0 }, PG);
          cloudMake(PG, wisp, K); for (const p of wisp) { p.noOl = true; if (KW && warmOf(p)) { p.eb.setAttribute("fill", KW.fill); p.eh.setAttribute("fill", KW.hi); } }
          E.plume = { back, core, veil, wisp, lastX }; E.plumeK = [K, KW].filter(Boolean); E.plumeG = PG;
        }
        if (o.shake !== false && S) { const A = o.shake ?? 18, list = [[T.buckle - 0.3, 0.8, A * 0.2]]; T.storeys.slice().reverse().forEach((ts, i) => list.push([ts, 0.9, A * (0.45 + 0.25 * i)])); list.push([T.end - 0.4, 1.8, A * 0.6]); if (T.last) list.push([T.last[1], 0.8, A * 0.55]); cShake(S, list); }
        return E;
      },
      draw(E, o, t, on0, S) {
        void on0; void S; const on = o.until == null || t < o.until, G = E.G, T = E.T;
        const tt = on ? t : -99;
        // heap line + clip paths
        const xs = []; for (let x = -100; x <= 2020; x += 40) xs.push(x);
        const hl = xs.map((x) => [x, ffHeapY(o, G, T, x, tt) + (o.bury ?? 4)]);
        E.aboveC.setAttribute("d", cPoly([[-100, -600], [2020, -600], ...hl.slice().reverse()]));
        if (E.notYet) { const fin = xs.map((x) => [x, ffHeapY(o, G, T, x, 1e9) - 2]); E.notYet.setAttribute("d", cPoly([...fin, ...hl.slice().reverse()])); }
        const moved = tt >= T.buckle - 0.05;
        E.hole.setAttribute("opacity", on && moved ? 1 : 0);
        const st = o.settle === false ? null : { at: (o.at ?? 0) + ((o.settle && o.settle.at) ?? T.end - (o.at ?? 0) + 0.6), dur: (o.settle && o.settle.dur) ?? 1.2 }, su = st ? smooth(cSeg(tt, st.at, st.at + st.dur)) : 0;
        if (E.set) E.set.setAttribute("opacity", on ? c3(su) : 0);
        E.F.setAttribute("opacity", on ? c3(1 - su) : 0);
        const dropsByCol = []; for (let c = 0; c < G.Cn; c++) dropsByCol.push(ffDrops(o, G, c, tt));
        if (E.bkC) {
          const top = []; for (let c = 0; c < G.Cn; c++) for (const x of [G.cols[c] + 0.5, G.cols[c + 1] - 0.5]) top.push([x, yOn(G.rows[0], x) - 12 + dropsByCol[c].out[0]]);
          const bot = hl.filter((q) => q[0] > G.cols[0] && q[0] < G.cols[G.Cn]).map((q) => [q[0], q[1] + 30]);
          E.bkC.setAttribute("d", cPoly([...top, [G.cols[G.Cn], yOn(G.ground, G.cols[G.Cn]) + 30], ...bot.reverse(), [G.cols[0], yOn(G.ground, G.cols[0]) + 30]]));
          let fd = "", fi = ""; for (let r = 1; r < G.R; r++) for (let c = 0; c < G.Cn; c++) { const xa = G.cols[c], xb = G.cols[c + 1], dy = dropsByCol[c].out[r], ya = yOn(G.rows[r], xa) + dy, yb = yOn(G.rows[r], xb) + dy; fd += `M${c1(xa)},${c1(ya)} L${c1(xb)},${c1(yb)} `; fi += `M${c1(xa)},${c1(ya + 4.5)} L${c1(xb)},${c1(yb + 4.5)} `; }
          E.floors.setAttribute("d", fd || "M0,0"); E.floorsI.setAttribute("d", fi || "M0,0");
        }
        for (const Q of E.cells) {
          const cell = Q.cell, M = ffCellM(o, G, cell, tt, dropsByCol[cell.c]); Q.G.setAttribute("transform", cMs(M));
          const going = tt > cell.ts + 0.12;
          for (const s of Q.subs) { s.G.setAttribute("transform", cMs(ffSubM(cell, s, dropsByCol[cell.c].crush[cell.r]))); if (s.cr) s.cr.setAttribute("opacity", going ? 1 : 0); }
        }
        for (const p of E.pops) {
          const tau = tt - p.tp; p.dk.setAttribute("opacity", tau > 0 ? 0.92 : 0);
          if (!p.pane) continue;
          if (tau <= 0 || tau > 1.2) { p.pane.setAttribute("opacity", 0); continue; }
          const D0 = ffDrops(o, G, p.ce.cell.c, p.tp), M0 = cMul(ffCellM(o, G, p.ce.cell, p.tp, D0), ffSubM(p.ce.cell, p.sub, D0.crush[p.ce.cell.r])), c0 = cPt(M0, p.c);
          const x = c0[0] + p.vx * tau, y = c0[1] + p.vy * tau + 0.5 * 1300 * tau * tau, s = 0.85 - p.gr * tau;
          p.pane.setAttribute("transform", `translate(${c1(x)},${c1(y)}) rotate(${c1(p.spin * tau)}) scale(${c3(s)},${c3(s * (0.4 + 0.6 * Math.abs(Math.cos(tau * 6))))})`);
          p.pane.setAttribute("opacity", c3(1 - cSeg(tau, 0.7, 1.2)));
        }
        chunkDraw(E.deb, tt); glassDraw(E.glass, tt);
        for (const Q of E.cells) if (Q.gb) burstDraw(Q.gb, { x0: Q.gd.at[0] - Q.gd.w * 0.35, x1: Q.gd.at[0] + Q.gd.w * 0.35, y: Q.gd.at[1], at: Q.cell.ts + 0.18, h: 70, spread: 40, toward: 30, R: 26, life: 2.4, n: 5 }, tt);
        // the last piece
        if (o.last) {
          const Lr = o.last, M = ffLastM(o, G, tt);
          E.LP.setAttribute("transform", cMs(M));
          E.LG.setAttribute("opacity", on ? 1 : 0);
          const xs2 = []; for (let x = -100; x <= 2020; x += 40) xs2.push([x, Math.min(ffHeapY(o, G, T, x, tt), yOn(G.ground, x)) + (Lr.bury ?? 10)]);
          E.lastClip.setAttribute("d", cPoly([[-100, -600], [2020, -600], ...xs2.slice().reverse()]));
          if (Lr.window) {
            const lit = !T.last || tt < T.last[1] + 0.15 ? 1 : (() => { const u = cSeg(tt, T.last[1] + 0.15, T.glowOut); const fl = Math.sin(tt * 47) > 0.2 || Math.sin(tt * 13.7) > 0.6 ? 1 : 0.25; return u >= 1 ? 0 : (1 - u) * (u > 0.15 ? fl : 1); })();
            E.wLit.setAttribute("opacity", c3(0.32 * lit * (0.96 + 0.04 * Math.sin(tt * 9)))); E.wDark.setAttribute("opacity", c3(0.88 * (1 - lit)));
            const wc = cPt(M, cCen(Lr.window)), wr = Math.max(cBox(Lr.window)[2] - cBox(Lr.window)[0], cBox(Lr.window)[3] - cBox(Lr.window)[1]);
            E.halo.setAttribute("cx", c1(wc[0])); E.halo.setAttribute("cy", c1(wc[1])); E.halo.setAttribute("r", c1(wr * 1.6)); E.halo.setAttribute("opacity", on ? c3(0.9 * lit) : 0);
          }
          if (T.last) { const lb = cBox(Lr.poly); burstDraw(E.lastBurst, { x0: lb[0] - 30, x1: lb[2] + 60, y: yOn(G.ground, (lb[0] + lb[2]) / 2) - 40, at: T.last[1] - 0.08, h: 220, spread: 90, toward: 110, R: 74, life: 3.4, n: 26, ...(Lr.dust || {}) }, tt); }
        }
        // the plume (on top of the front layer, like the wall)
        if (E.plumeG && !E._pTop && E.plumeG.parentNode) { E._pTop = true; E.plumeG.parentNode.appendChild(E.plumeG); }
        if (E.plume) {
          const Pm = o.plume || {}, h = Pm.h ?? 560, tw = Pm.toward ?? 260, R0 = Pm.R ?? 70, clr = (o.at ?? 0) + (Pm.clear ?? ((st ? st.at + st.dur : T.end + 1.5) - (o.at ?? 0))), drift = Pm.drift ?? 60, yg0 = yOn(G.ground, (G.cols[0] + G.cols[G.cols.length - 1]) / 2);
          for (const K of E.plumeK) puffSpan(K, yg0 - h - R0, yg0 + tw + R0);
          E.plumeG.setAttribute("opacity", on ? c3(1 - smooth(cSeg(tt, clr + 0.4, clr + 2.6))) : 0);
          const PL = E.plume, xm = (G.cols[0] + G.cols[G.Cn]) / 2;
          const bornOf = (p) => { if (Pm.at != null) return (o.at ?? 0) + Pm.at + p.dl * 0.9; if (p.x < G.cols[0]) return T.buckle + 0.35 + p.dl * 0.9; const ci = Math.max(0, Math.min(G.Cn - 1, G.cols.findIndex((x, i) => i < G.cols.length - 1 && p.x >= x && p.x < G.cols[i + 1]))); return G.cells[(G.R - 1) * G.Cn + ci].ts + 0.2 + p.dl * 0.9; };
          const state = (p, Rk) => {
            const tau = tt - bornOf(p); if (!on || tau < 0) return null;
            const e = 1 - Math.exp(-tau / 0.9), yg = yOn(G.ground, Math.max(G.cols[0], p.x)), k = 1 - smooth(cSeg(tt, clr + p.dl * 0.8, clr + 1.6 + p.dl * 1.4)), roll = 1 - Math.exp(-tau / 1.6), low = p.x < PL.lastX ? 0.42 : 1;
            const x = p.x + (p.s - 0.5) * 160 * roll * (1 - 0.6 * p.h) + Math.sin(tt * 0.9 + p.ph) * 14 + drift * Math.max(0, tt - clr) * (0.5 + p.s);
            const y = yg - h * low * e * Math.sqrt(p.h) * (0.45 + 0.55 * (1 - p.d)) + tw * roll * p.d * (0.6 + 0.4 * p.s);
            const R = Rk * R0 * (0.75 + 0.55 * p.d) * (0.8 + 0.4 * p.s) * (1.05 - 0.15 * p.h) * (0.3 + 0.7 * e) * (1 + 0.45 * roll) * (0.7 + 0.3 * k) * (1 + 0.05 * Math.sin(tt * 1.6 + p.ph));
            return { x, y, R, tau };
          };
          for (const p of PL.back) { const q = state(p, 1.55); if (!q) { p.e.setAttribute("opacity", 0); continue; } softSet(p.e, q.x + (p.s - 0.5) * 60, q.y - 20, q.R); }
          PL.core.G.setAttribute("opacity", c3(1 - smooth(cSeg(tt, clr, clr + 1.3)))); PL.wisp.G.setAttribute("opacity", c3(1 - smooth(cSeg(tt, clr, clr + 1)))); // thinning: the dense core goes first, the soft layers linger
          for (const p of PL.core) { const q = state(p, 1); if (!q) { puffOff(p); continue; } puffSet(p, q.x, q.y, q.R, Math.min(1, q.tau / 0.12)); }
          for (const p of PL.veil) { const q = state(p, 1.3); if (!q) { p.e.setAttribute("opacity", 0); continue; } softSet(p.e, q.x, q.y + 30, q.R); p.e.setAttribute("opacity", 0.55); }
          for (const p of PL.wisp) { const q = state(p, 0.32); if (!q) { puffOff(p); continue; } const life = 2.2, a2 = q.tau % life, sh = 1 - smooth(cSeg(a2, life * 0.4, life)); puffSet(p, q.x + (p.s - 0.5) * 280 * cSeg(a2, 0, life) + (p.x < xm ? -1 : 1) * 40 * a2, q.y - h * 0.18 * (0.5 + p.h) - 60 * a2, q.R * sh * (1 - 0.3 * p.d), 1); }
        }
      },
      point(E, o, name, t) {
        const G = ffGeo(o);
        if (o.last && typeof name === "string" && name.startsWith("last")) { const M = ffLastM(o, G, t), b = cBox(o.last.poly), q = name.split(":")[1] || "tl"; const loc = q === "window" && o.last.window ? cCen(o.last.window) : { tl: [b[0], b[1]], tr: [b[2], b[1]], bl: [b[0], b[3]], br: [b[2], b[3]], top: [(b[0] + b[2]) / 2, b[1]] }[q] || [b[0], b[1]]; return cPt(M, loc); }
        const m = typeof name === "string" && /^r(\d+)c(\d+)$/.exec(name); if (!m) return null;
        const cell = G.cells[+m[1] * G.Cn + +m[2]]; if (!cell) return null; return cPt(ffCellM(o, G, cell, t, ffDrops(o, G, cell.c, t)), cCen(cell.poly));
      },
    };

    // ================================================================ (3) dust_billow — the kit's round cartoon dust on its own
    // { type: "dust_billow", x0, x1, y (the line it rises off), at, h? (px, 120), spread? (px, 80), toward? (px, 60), R? (px, 46), n? (18),
    //   life? (s, 3), drift? (px/s), grow? (s, 0.32), stagger? (s, 0.18), alpha?, color? ("#a39d93"), hang?: true (it keeps hanging and
    //   drifting until `until`: the puffs are re-born in a loop of `life`), seed?, front? (default over the actors) }
    OBJ.dust_billow = {
      make(g, o, id) { const S = o._stage, key = cIdOf(id), par = o.front === false ? g : (S && S.front) || g, K = puffKit(par, o.color || "#a39d93", key + "k"); return { P: burstMake(el("g", {}, par), o, K, key + (o.seed ?? 0)) }; },
      draw(E, o, t, on) {
        if (!on && !(o.hang && (o.until == null || t < o.until))) { E.P.forEach(puffOff); return; }
        const life = o.life ?? 3;
        burstDraw(E.P, { ...o, life, loop: !!o.hang }, t);
      },
    };
  }
  // ---- H2-E019 engine pass C END (stage)
  // ---- H2-SP01 engine pass C (white drones, the swarm, the cleave stroke, 2026-11-19) — guides: robots.md "H2-SP01 drones and the swarm
  // (engine pass C)", fights-combat.md "Cleave — one stroke through two or three". OPT-IN: a shot changes only with a `drone` of
  // `model: "sp01"`, one of the objects drone_swarm / drone_wrecks / drone_belly, a strike `cleave`, or a strike / gunfire whose target is
  // a drone's id (that did nothing before). The old E032 drone (no model) is drawn by its own code, untouched.
  // Drone (model "sp01"): smooth white saucer shell, four arms to ducted rotors, the pale-blue ring of light round its waist (a bright dash
  // turning), a dark sensor eye, a graphite belly plate (text: `belly`); `armed` = a short black gun under the belly that aims and fires
  // AT targets (tracers, flash, the rounds' effects scheduled at mount), `speaker` = a grille puck that pulses with a voice, `sweep` = a
  // searching cone of pale-blue light on the ground. Damage: `shot` (sparks, an arm flies off, smoke, spins down, lies as a wreck), `cut`
  // (sliced in two along the blade: two halves fall, the cut edges glow), `burn` (flames + black smoke on the white shell), `fall` (where
  // and how it comes down), `wreck` (lying on the floor, variants). Positions are pure functions of t (seek-safe); everything decided at
  // mount (H2_E025.mount chain: preC runs before every kit).
  {
    const KT = H2_E032B && H2_E032B.kit;
    if (KT) {
      const { view3, PJ, addMesh, DL } = H2_E032B;
      const { v3, I3, RY, RX, RZ, MM, MV, TF, TT, TP, TAB, mCyl, mCylZ, mDome, rbAngles, DEPTH, circ3, flushDL, fxMake, fxBits, HID } = KT;
      const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
      const INKC = "#141414";
      const SHC = (H.SP01 && H.SP01.SH) || { fill: "#eef3f6", seam: "#7fd3ff", glow: "#9fe6ff", ring: "#2f9fd6" };
      const pthC = (g, attrs) => el("path", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", ...attrs }, g);
      const LIGHTC = { blue: SHC.glow, red: "#ff4a3a", amber: "#ffb43a", white: "#f4fbff", off: "#3b4a54" };
      const isSp = (o) => !!(o && (o.model === "sp01" || o._sw));
      const segU = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a), 0, 1);
      const ease = (k, u) => (k === "none" || k === "linear" ? u : k === "in" ? u * u : k === "out" ? 1 - (1 - u) * (1 - u) : smooth(u));
      const stepKC = (k, t, d0) => { if (k == null) return d0; if (!Array.isArray(k)) return k; let v = d0; for (const q of k) if (t >= q[0]) v = q[1]; return v; };
      const rangesC = (r) => (!r ? [] : r === true ? [[-1e9, 1e9]] : Array.isArray(r[0]) ? r : typeof r[0] === "number" && r.length === 2 ? [r] : []);
      const inR = (r, t) => rangesC(r).some(([a, b]) => t >= a && t < b);
      // ---------------------------------------------------------------- motion: path (catmull-rom by arc length) / moves / wander / swarm
      function pathOf(o, P) {
        const key = "_pthC"; if (o[key] && o[key].P === P) return o[key];
        const pts = [];
        for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < 16; k++) { const u = k / 16, u2 = u * u, u3 = u2 * u; pts.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * u + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * u3))); } }
        pts.push(P[P.length - 1].slice());
        const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        return HID(o, key, { P, pts, L });
      }
      function alongPath(o, Pth, u) {
        const Q = pathOf(o, Pth.points), tot = Q.L[Q.L.length - 1] * u; let i = 1; while (i < Q.L.length - 1 && Q.L[i] < tot) i++;
        const k = (tot - Q.L[i - 1]) / Math.max(1e-6, Q.L[i] - Q.L[i - 1]); return [lerp(Q.pts[i - 1][0], Q.pts[i][0], k), lerp(Q.pts[i - 1][1], Q.pts[i][1], k)];
      }
      const pathU = (Pth, t) => { const a = Pth.at || 0, d = Pth.dur || 3; return ease(Pth.ease || "inOut", segU(t, a, a + d)); };
      function wanderAt(W, t, x0, y0, seed) {
        const ar = W.area || [x0 - 220, y0 - 60, x0 + 220, y0 + 60], cx = (ar[0] + ar[2]) / 2, cy = (ar[1] + ar[3]) / 2, ax = Math.abs(ar[2] - ar[0]) / 2, ay = Math.abs(ar[3] - ar[1]) / 2;
        const r = rng(hash("wander" + (W.seed ?? seed ?? 0))), p = [r(), r(), r(), r()].map((v) => v * 6.283), w = ((W.speed ?? 60) / Math.max(40, ax)) * 0.62;
        return [cx + ax * (0.76 * Math.sin(w * t + p[0]) + 0.24 * Math.sin(2.31 * w * t + p[1])), cy + ay * (0.68 * Math.sin(0.83 * w * t + p[2]) + 0.32 * Math.sin(1.87 * w * t + p[3]))];
      }
      // a swarm's leader at time tau: its path, or the object / actor it follows (+ lead offset)
      function leaderAt(SW, tau, S) {
        if (SW.path && SW.path.points && SW.path.points.length > 1) return alongPath(SW, SW.path, pathU(SW.path, tau));
        if (SW.follow && S) {
          const A = S.actors[SW.follow]; if (A) { const p = posBefore(A, tau); return [p[0] + (SW.dx || 0), p[1] - (SW.above ?? 160)]; }
          const ob = S.objs.find((q) => q.o.id === SW.follow && q.o !== SW); const O = ob && ob.o;
          if (O && OBJ[O.type] && OBJ[O.type].pos) { const P = OBJ[O.type].pos(O, tau, S); if (P) return [P.x + (SW.dx || 0), P.y - (SW.above ?? 60)]; }
          if (O && O.moves && O.moves.length) { const mv = O.moves[0]; if (Array.isArray(mv)) return [keyAt(O.moves.map((q) => [q[0], q[1]]), tau, O.x), keyAt(O.moves.map((q) => [q[0], q[2]]), tau, O.y) - (SW.above ?? 60)];
            let x = O.x ?? 960, y = O.y ?? 600; for (const m of O.moves) { if (!m || !m.to) continue; const a = m.at ?? m.t ?? 0, d = m.dur ?? 1; if (tau < a) break; const u = smooth(segU(tau, a, a + d)); x = lerp(x, m.to[0], u); y = lerp(y, m.to[1], u); if (u < 1) break; } return [x + (SW.dx || 0), y - (SW.above ?? 60)]; }
          if (O && O.x != null) return [O.x, O.y - (SW.above ?? 60)];
        }
        return [SW.x ?? 960, SW.y ?? 300];
      }
      // a member of a drone_swarm: the leader `lag` s ago + its own place in the cloud (orbiting slowly: `swirl`), squeezed toward `into`
      function swPos(o, t, S) {
        const M = o._sw, SW = M.sw, tau = t - M.lag, L = leaderAt(SW, tau, S);
        const sp = Array.isArray(SW.spread) ? SW.spread : [SW.spread ?? 150, (SW.spread ?? 150) * 0.45], a = M.ph + (SW.swirl ?? 0.5) * t * M.dir;
        let ox = sp[0] * M.rr * Math.cos(a), oy = sp[1] * M.rr * Math.sin(a) + 6 * Math.sin(t * (1.3 + M.rr) + M.ph * 3);
        let gone = false, k = 1;
        const IN = SW.into;
        if (IN && IN.point) { const d = Math.hypot(L[0] - IN.point[0], L[1] - IN.point[1]), r0 = IN.r ?? 320; k = clamp(d / r0, 0, 1); k = k * k * (3 - 2 * k); ox *= k; oy *= k;
          const tEnd = IN.at ?? (SW.path ? (SW.path.at || 0) + (SW.path.dur || 3) : 1e9); if (tau >= tEnd - 0.02) gone = true; }
        let fade = 1; if (IN && IN.point) { const tEnd = IN.at ?? (SW.path ? (SW.path.at || 0) + (SW.path.dur || 3) : 1e9); fade = clamp((tEnd - tau) / 0.22, 0, 1); }
        return { x: L[0] + ox, y: L[1] + oy, gone, k, fade };
      }
      function baseAt(o, t, S) {
        if (o._sw) { const P = swPos(o, t, S); return [P.x, P.y, P]; }
        let x = o.x ?? 960, y = o.y ?? 300;
        if (o.path && o.path.points && o.path.points.length > 1) [x, y] = alongPath(o, o.path, pathU(o.path, t));
        else if (o.moves && o.moves.length) { x = keyAt(o.moves.map((q) => [q[0], q[1]]), t, x); y = keyAt(o.moves.map((q) => [q[0], q[2]]), t, y); }
        if (o.wander) [x, y] = wanderAt(o.wander, t, x, y, o.id);
        return [x, y, null];
      }
      const sizeOf = (o) => (o.size ?? (o._sw && o._sw.sw.size) ?? 1) * (o._sw ? o._sw.sc : 1);
      function scaleOf(o, S, x, y) {
        let s = o.s ?? (o._sw && o._sw.sw.s) ?? (S ? scaleAt(S.plate, o.ground ?? (o._sw && o._sw.sw.ground) ?? y, x) : 1.6);
        if (!Number.isFinite(s) || s <= 0) s = 0.6;
        s *= sizeOf(o); const mp = o.minPx ?? (o._sw && o._sw.sw.minPx) ?? 14; if (30 * s < mp) s = mp / 30;
        return s;
      }
      // ---------------------------------------------------------------- the damage timeline (decided at mount; pure in t)
      function deathOf(o) {
        if (o._dth !== undefined) return o._dth;
        const c = o.cut ?? (o._cutAuto && o._cutAuto.t), sh = o.shot ?? o._shotAuto, tb = o.tumble && o.tumble.at;
        const L = [c != null ? { t: c, kind: "cut" } : null, sh != null ? { t: sh, kind: "shot" } : null, tb != null ? { t: tb, kind: "tumble" } : null].filter(Boolean).sort((a, b) => a.t - b.t);
        return HID(o, "_dth", L[0] || null);
      }
      const burnFrom = (o) => (o.burn === true ? -1e9 : typeof o.burn === "number" ? o.burn : o.burn && o.burn.at != null ? o.burn.at : null);
      // the flight state (alive): position with hover bob, scale, yaw / pitch / roll (lean into travel)
      function flyAt(o, t, S) {
        const [x0, y0, M] = baseAt(o, t, S), s = scaleOf(o, S, x0, y0), bob = (o.bob ?? 1) * 1.5 * s * Math.sin(t * 2 * Math.PI * 0.7 + (o._sw ? o._sw.ph * 2 : 0.6));
        return { x: x0, y: y0 + (o.wreck || o.landed ? 0 : bob), s, M };
      }
      function velAt(o, t, S) { const h = 0.06, a = flyAt(o, t - h, S), b = flyAt(o, t + h, S); return [(b.x - a.x) / (2 * h), (b.y - a.y) / (2 * h)]; }
      // the fall after a shot / tumble: from where it was hit to the floor (`fall: { to: [x, y] | floor, dx, dur, spin, rest }`)
      function fallPlan(o, S) {
        if (o._fp) return o._fp;
        const D = deathOf(o); if (!D || D.kind === "cut") return HID(o, "_fp", null);
        const F = { ...(o.fall || {}), ...(D.kind === "tumble" ? o.tumble : {}) }, P0 = flyAt(o, D.t, S), v = velAt(o, D.t - 0.05, S), s = P0.s;
        const floor = F.to ? F.to[1] : F.floor ?? o.floor ?? (o.ground ?? Math.min(1060, P0.y + 420));
        const H0 = Math.max(10, floor - P0.y), g = 544 * s, dur = F.dur ?? clamp(1.3 * Math.sqrt((2 * H0) / g), 0.55, 3.4);
        const r = rng(hash("dfall" + (o.id || "") + D.t)), dirX = Math.sign(v[0]) || (r() < 0.5 ? -1 : 1);
        const x1 = F.to ? F.to[0] : P0.x + (F.dx ?? clamp(v[0] * 0.55, -320, 320) + dirX * 40 * s);
        const rest = F.rest ?? (r() < 0.3 ? "belly" : r() < 0.5 ? "side" : r() < 0.5 ? "flat" : "tilt"), spin = F.spin ?? (D.kind === "tumble" ? 1.4 : 2.2);
        return HID(o, "_fp", { t0: D.t, P0, floor, x1, dur, s, rest, spin, tumble: D.kind === "tumble", yaw0: smK(o.yaw, D.t, 22), restYaw: (r() - 0.5) * 120, side: r() < 0.5 ? -1 : 1 });
      }
      const smK = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : keyAt(k, t, d0));
      const REST = { belly: [0, 176], side: [8, 26], tilt: [16, 12], flat: [3, 5] }; // [pitch, roll] of a wreck lying on the floor
      // the whole state at t: where, how big, the orientation, what it is doing
      function spState(o, t, S) {
        if (o.wreck) { const s = scaleOf(o, S, o.x ?? 960, o.y ?? 900), W = WRECK_C[(o.variant ?? 0) % WRECK_C.length], R = REST[W.rest] || REST.side;
          return { mode: "wreck", x: o.x ?? 960, y: (o.y ?? 900) - (W.rest === "belly" ? 2.6 : W.rest === "flat" ? 3.2 : 4.6) * s, gy: o.y ?? 900, s, yaw: o.yaw ?? 20, pitch: R[0] * (o.face === -1 ? -1 : 1), roll: R[1], still: true, W }; }
        const D = deathOf(o);
        if (!D || t < D.t) {
          const P = flyAt(o, t, S), v = velAt(o, t, S);
          const lean = o.tilt === false ? 0 : clamp((v[0] / P.s) * 0.06, -12, 12), hit = (o._hits || []).reduce((m, ht) => (t >= ht && t - ht < 0.35 ? Math.max(m, 1 - (t - ht) / 0.35) : m), 0);
          return { mode: o.landed ? "landed" : "fly", x: P.x, y: P.y, s: P.s, yaw: smK(o.yaw, t, 22) + 14 * hit * Math.sin(t * 60), pitch: clamp(-v[1] / P.s * 0.05, -12, 12) + 9 * hit, roll: lean + 10 * hit * Math.sin(t * 47), still: !!o.landed, M: P.M, v };
        }
        if (D.kind === "cut") { const P = flyAt(o, D.t, S); return { mode: "cut", x: P.x, y: P.y, s: P.s, yaw: smK(o.yaw, D.t, 22), pitch: 0, roll: 0, tc: D.t, still: false }; }
        const F = fallPlan(o, S), tau = t - F.t0, u = clamp(tau / F.dur, 0, 1), s = F.s;
        if (u < 1) {
          const yy = F.P0.y + (F.floor - (F.rest === "belly" ? 2.6 : 5.5) * s - F.P0.y) * Math.pow(u, 1.65), sp = 6 * s * (1 - u) * Math.sin(tau * 9);
          const yaw = F.yaw0 + F.spin * 360 * tau * (0.5 + 0.5 * u), roll = F.tumble ? F.side * 300 * tau : 30 * Math.sin(tau * 6.3) + 24 * u * F.side, pitch = F.tumble ? 40 * Math.sin(tau * 4) : 18 * Math.sin(tau * 4.4 + 1);
          return { mode: "fall", x: lerp(F.P0.x, F.x1, u) + sp, y: yy, s, yaw, pitch, roll, still: false, slow: 1 - u * 0.6, u };
        }
        const t2 = tau - F.dur, b = t2 < 0.32 ? Math.sin((t2 / 0.32) * Math.PI) * (1 - t2 / 0.32) * 9 * s : 0, R = REST[F.rest] || REST.side;
        return { mode: "down", x: F.x1, y: F.floor - (F.rest === "belly" ? 2.6 : F.rest === "flat" ? 3.2 : 4.6) * s - b, gy: F.floor, s, yaw: F.yaw0 + F.spin * 360 * F.dur * 0.75 + F.restYaw * 0, pitch: R[0], roll: R[1] * (F.side > 0 ? 1 : -1) * (F.rest === "belly" ? 1 : 1), still: true, tl: t2 };
      }
      const WRECK_C = [ // drone wreck variants (lying on the floor)
        { rest: "side", arms: [1] }, { rest: "belly", arms: [] }, { rest: "tilt", arms: [0, 2] }, { rest: "flat", arms: [2, 3], halves: true },
        { rest: "belly", arms: [3], burnt: 1 }, { rest: "flat", arms: [1, 3], crushed: true },
      ];
      // ---------------------------------------------------------------- 3-D body
      // look = { col, burnt (0..1), still, gone: Set of arm indices, ring: colour | null, ringPh, armed, speaker, t, s, belly }
      function bodyDL(D, T0, L) {
        const V = D.V, s = V.s, col = L.burnt ? shadeHex(L.col, 1 - 0.55 * L.burnt) : L.col, gry = shadeHex(col, 0.82), dk = L.burnt > 0.5 ? "#232426" : "#2e3338";
        const SY = (k) => [1, 0, 0, 0, k, 0, 0, 0, 1];
        // shell: top dome (squashed), waist band, bottom bowl, belly plate
        const dome = addMesh(D, mDome(8.0, 0, 14, 4), TT(T0, TF(SY(0.5), [0, 0.45, 0])), { fill: col, smooth: true, lw: 1.5, amb: 0.74 });
        addMesh(D, mCyl(8.3, 8.3, -0.55, 0.5, 22), T0, { fill: gry, smooth: true, lw: 1.2, amb: 0.72 });
        const bowl = addMesh(D, mCyl(5.6, 8.1, -2.6, -0.55, 20), T0, { fill: col, smooth: true, lw: 1.35, amb: 0.76 });
        const belly = addMesh(D, mCyl(4.6, 4.6, -3.05, -2.55, 16), T0, { fill: dk, smooth: true, lw: 1.1 });
        // a dark sensor eye on the front of the band + a seam on the dome
        { const n = MV(T0.R, [0, 0.15, 1]); circ3(D, dome, TP(T0, [0, 0.95, 7.3]), v3.norm(n), 1.35, { fill: "#16222b", stroke: INKC, sw: Math.max(0.35, 0.45 * s) }, 10);
          circ3(D, dome, TP(T0, [0, 1.0, 7.5]), v3.norm(n), 0.5, { fill: L.ring && L.ring !== LIGHTC.off ? L.ring : "#2a3a44" }, 8); }
        // arms, motor pods, ducted rotors
        const AR = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
        AR.forEach(([mx, mz], i) => {
          if (L.gone && L.gone.has(i)) { const st = TP(T0, [mx * 6.2, -0.2, mz * 6.2]), stp = PJ(V, st); D.front.push({ z: DEPTH(V, st) + 0.3, cmds: [{ d: `M${f1(stp[0] - 1.2 * s)},${f1(stp[1])}l${f1(1.4 * s)},${f1(-1 * s)}l${f1(1 * s)},${f1(1.6 * s)}`, stroke: INKC, sw: Math.max(0.8, 0.9 * s) }] }); return; }
          const M0 = TP(T0, [mx * 4.8, -0.1, mz * 4.8]), M1 = TP(T0, [mx * 11.4, 0.6, mz * 11.4]);
          addMesh(D, mCylZ(0.95, 0.7, 0, 1, 6), TAB(M0, M1), { fill: col, smooth: true, lw: 1.0, amb: 0.7 });
          addMesh(D, mCyl(1.35, 1.2, -0.7, 0.9, 8), TT(T0, TF(I3, [mx * 11.4, 0.4, mz * 11.4])), { fill: dk, smooth: true, lw: 0.9 });
          const c = TP(T0, [mx * 11.4, 1.2, mz * 11.4]), b1 = v3.norm(MV(T0.R, [1, 0, 0])), b2 = v3.norm(MV(T0.R, [0, 0, 1]));
          const ring = (rr, a0, a1, N, cc = c) => { const q = []; for (let k = 0; k <= N; k++) { const a = a0 + (k / N) * (a1 - a0); q.push(PJ(V, v3.add(cc, v3.add(v3.mul(b1, rr * Math.cos(a)), v3.mul(b2, rr * Math.sin(a)))))); } return q; };
          const pd = (q, close = true) => "M" + q.map((p) => f1(p[0]) + "," + f1(p[1])).join("L") + (close ? "Z" : "");
          const part = { z: DEPTH(V, c) + 0.5, cmds: [] }; D.front.push(part);
          if (!L.still) {
            part.cmds.push({ d: pd(ring(5.1, 0, 2 * Math.PI, 20)), fill: "#e8f0f4", stroke: "none", op: 0.42 });
            const ph = L.t * 31 * (L.slow ?? 1) + mx * 1.3 + mz * 0.7;
            for (let k = 0; k < 2; k++) part.cmds.push({ d: pd(ring(4.4, ph + k * Math.PI, ph + k * Math.PI + 0.85, 6), false), stroke: "#ffffff", sw: Math.max(0.6, 0.85 * s), op: 0.8 });
          } else {
            const a = mx * 0.6 + mz * 1.1, e1 = v3.add(c, v3.add(v3.mul(b1, 4.6 * Math.cos(a)), v3.mul(b2, 4.6 * Math.sin(a)))), e2 = v3.add(c, v3.add(v3.mul(b1, -4.6 * Math.cos(a)), v3.mul(b2, -4.6 * Math.sin(a))));
            const p1 = PJ(V, e1), p2 = PJ(V, e2), d = `M${f1(p1[0])},${f1(p1[1])}L${f1(p2[0])},${f1(p2[1])}`;
            part.cmds.push({ d, stroke: INKC, sw: Math.max(1.3, 1.7 * s) }, { d, stroke: "#5a6168", sw: Math.max(0.6, 0.85 * s) });
          }
          // the duct: a white guard ring (bold ink + white), its near half drawn over the blades
          const brk = L.broken ? (hash(String(L.seed) + i) % 100) / 100 : -1, duct = brk >= 0 ? pd(ring(5.6, brk * 6.283, brk * 6.283 + 3.6 + 1.6 * brk, 16), false) : pd(ring(5.6, 0, 2 * Math.PI, 22));
          part.cmds.push({ d: duct, fill: "none", stroke: INKC, sw: Math.max(1.3, 2.1 * s) }, { d: duct, fill: "none", stroke: L.burnt > 0.5 ? "#6d6a66" : col, sw: Math.max(0.6, 1.05 * s) });
        });
        // the ring of light round the waist (front half; a bright dash turning) — dark when off
        { const c = TP(T0, [0, 0, 0]), zc = DEPTH(V, c), b1 = v3.norm(MV(T0.R, [1, 0, 0])), b2 = v3.norm(MV(T0.R, [0, 0, 1])), on = L.ring && L.ring !== LIGHTC.off;
          const pts = []; for (let k = 0; k <= 40; k++) { const a = (k / 40) * 2 * Math.PI, p3 = v3.add(c, v3.add(v3.mul(b1, 8.42 * Math.cos(a)), v3.mul(b2, 8.42 * Math.sin(a)))); pts.push({ a, p: PJ(V, p3), z: DEPTH(V, p3) - zc }); }
          const runs = []; let cur = null; for (const q of pts) { if (q.z >= -0.4) { if (!cur) runs.push((cur = [])); cur.push(q); } else cur = null; }
          const part = { z: zc + 9, cmds: [] }; D.front.push(part);
          for (const R of runs) { if (R.length < 2) continue; const d = "M" + R.map((q) => f1(q.p[0]) + "," + f1(q.p[1])).join("L");
            if (on) part.cmds.push({ d, stroke: L.ring, sw: Math.max(2.4, 4.2 * s), op: 0.42 * (L.ringK ?? 1) }, { d, stroke: SHC.ring, sw: Math.max(1.2, 1.7 * s), op: 0.9 * (L.ringK ?? 1) }, { d, stroke: "#eafcff", sw: Math.max(0.6, 0.8 * s), op: (L.ringK ?? 1) });
            else part.cmds.push({ d, stroke: "#3b4a54", sw: Math.max(0.6, 0.9 * s) }); }
          if (on) { const ph = ((L.ringPh % 1) + 1) % 1 * 2 * Math.PI, dash = pts.filter((q) => { const da = Math.atan2(Math.sin(q.a - ph), Math.cos(q.a - ph)); return Math.abs(da) < 0.45 && q.z >= -0.4; });
            if (dash.length > 1) part.cmds.push({ d: "M" + dash.map((q) => f1(q.p[0]) + "," + f1(q.p[1])).join("L"), stroke: "#ffffff", sw: Math.max(1.2, 1.7 * s), op: 0.95 * (L.ringK ?? 1) }); }
        }
        // speaker puck / gun mount under the belly
        const bp = TP(T0, [0, -3.0, 0]), out = { belly: bp, bellyN: MV(T0.R, [0, -1, 0]), mount: null, spk: null };
        if (L.speaker) { const sp = addMesh(D, mCyl(3.0, 3.0, -4.3, -2.9, 14), T0, { fill: "#24282c", smooth: true, lw: 1.3 }); const n = MV(T0.R, [0, -1, 0]); for (const rr of [2.3, 1.5, 0.7]) circ3(D, sp, TP(T0, [0, -4.35, 0]), n, rr, { fill: "none", stroke: "#4a5058", sw: Math.max(0.4, 0.5 * s) }, 12); out.spk = TP(T0, [0, -4.3, 0]); }
        if (L.armed) { addMesh(D, mCyl(1.7, 1.3, -4.3, -2.9, 10), T0, { fill: "#1f2327", smooth: true, lw: 1.1 }); out.mount = TP(T0, [0, -4.0, 0]); }
        // belly text (seen from below)
        out.bellyText = L.belly && v3.dot(out.bellyN, V.v) > 0.08 ? { c: TP(T0, [0, -3.0, 0]), ex: MV(T0.R, [1, 0, 0]), ez: MV(T0.R, [0, 0, -1]) } : null;
        void belly; void bowl;
        return out;
      }
      // the cheap far drone (a few px across): projected ellipses only
      function glyph(E, st, L, V) {
        const s = st.s, c = PJ(V, [0, 0, 0]), ell = (r, y) => { const q = []; for (let k = 0; k < 16; k++) { const a = (k / 16) * 2 * Math.PI; q.push(PJ(V, [r * Math.cos(a), y, r * Math.sin(a)])); } return "M" + q.map((p) => f1(p[0]) + "," + f1(p[1])).join("L") + "Z"; };
        let rot = ""; for (const [mx, mz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const q = []; for (let k = 0; k < 10; k++) { const a = (k / 10) * 2 * Math.PI; q.push(PJ(V, [mx * 11.4 + 5.4 * Math.cos(a), 1.2, mz * 11.4 + 5.4 * Math.sin(a)])); } rot += "M" + q.map((p) => f1(p[0]) + "," + f1(p[1])).join("L") + "Z"; }
        let arms = ""; for (const [mx, mz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const a = PJ(V, [mx * 3, 0, mz * 3]), b = PJ(V, [mx * 11.4, 0.6, mz * 11.4]); arms += `M${f1(a[0])},${f1(a[1])}L${f1(b[0])},${f1(b[1])}`; }
        E.gR.setAttribute("d", rot); E.gR.setAttribute("stroke-width", f2(Math.max(0.5, 0.7 * s))); E.gR.setAttribute("fill", L.still ? "none" : "#f2f7fa"); E.gR.setAttribute("stroke", "#7d8a93");
        E.gA.setAttribute("d", arms); E.gA.setAttribute("stroke-width", f2(Math.max(0.8, 1.5 * s))); E.gA.setAttribute("stroke", L.burnt > 0.5 ? "#3a3a3a" : "#c9d3d9");
        E.gB.setAttribute("d", ell(8.2, 0.3)); E.gB.setAttribute("fill", L.burnt ? shadeHex(L.col, 1 - 0.55 * L.burnt) : "#ffffff"); E.gB.setAttribute("stroke-width", f2(Math.max(0.6, 0.9 * s))); E.gB.setAttribute("stroke", s * 32 < 16 ? "#5d6a73" : INKC);
        const on = L.ring && L.ring !== LIGHTC.off; E.gL.setAttribute("d", ell(8.5, 0)); E.gL.setAttribute("stroke", on ? L.ring : "#3b4a54"); E.gL.setAttribute("stroke-width", f2(Math.max(0.8, 1.5 * s))); E.gL.setAttribute("opacity", on ? f2(0.9 * (L.ringK ?? 1)) : 0.6);
        E.gU.setAttribute("d", ell(4.8, -2.6)); E.gU.setAttribute("stroke-width", f2(Math.max(0.4, 0.5 * s))); E.gU.setAttribute("opacity", s * 32 < 16 ? 0 : 1);
        void c;
      }
      // ---------------------------------------------------------------- the drone's elements
      function makeSp(g, o, id) {
        const S = o._stage, E = { sp: true, g, id: String(id).replace(/[^\w-]/g, "") };
        E.G = el("g", {}, g);
        if (o._sw && o._sw.sw.rise && o._sw.sw.rise.y != null) { const cid = `${E.id}rc`, cp = el("clipPath", { id: cid }, el("defs", {}, g)); el("rect", { x: -20000, y: -20000, width: 40000, height: 20000 + o._sw.sw.rise.y }, cp); E.G.setAttribute("clip-path", `url(#${cid})`); }
        E.smk = el("g", {}, E.G); { const d = el("defs", {}, E.smk); for (const [k, c] of [["b", "#1f1e1e"], ["g", "#6a6e72"]]) { const gr = el("radialGradient", { id: `${E.id}sm${k}` }, d); el("stop", { offset: 0, "stop-color": c, "stop-opacity": 1 }, gr); el("stop", { offset: 0.6, "stop-color": c, "stop-opacity": 0.65 }, gr); el("stop", { offset: 1, "stop-color": c, "stop-opacity": 0 }, gr); } }
        E.smP = Array.from({ length: 18 }, () => el("circle", { opacity: 0 }, E.smk));
        E.cone = el("g", {}, E.G); E.coneP = pthC(E.cone, { fill: SHC.glow, stroke: "none", opacity: 0 }); E.spotP = pthC(E.cone, { fill: SHC.glow, stroke: "#c8f3ff", opacity: 0 }); E.scanP = pthC(E.cone, { stroke: "#e9fbff", opacity: 0 });
        // two halves (a cut) share the draw list; the whole drone uses half 0 unclipped
        E.H = [0, 1].map((k) => { const outer = el("g", {}, E.G), cp = el("clipPath", { id: `${E.id}dh${k}` }, el("defs", {}, outer)), cpp = el("path", { d: "" }, cp), inner = el("g", {}, outer);
          const h = { outer, inner, cpp, GB: el("g", {}, inner), GM: el("g", {}, inner), GF: el("g", {}, inner) }; h.edgeG = pthC(inner, { stroke: "#ffb54a", opacity: 0 }); h.edge = pthC(inner, { stroke: "#fff4d0", opacity: 0 }); return h; });
        E.txt = el("text", { "font-family": "League Gothic, Impact, sans-serif", fill: "#f4f7f9", "text-anchor": "middle", "dominant-baseline": "middle", opacity: 0 }, E.G);
        E.gl = el("g", {}, E.G); E.gR = pthC(E.gl, { stroke: INKC }); E.gA = pthC(E.gl, { stroke: INKC }); E.gB = pthC(E.gl, { stroke: INKC }); E.gU = pthC(E.gl, { fill: "#2e3338", stroke: INKC }); E.gL = pthC(E.gl, {});
        E.gun = el("g", {}, E.G); E.gunB = pthC(E.gun, { fill: "#16191c", stroke: INKC }); E.gunR = pthC(E.gun, { fill: "#2a2f34", stroke: INKC });
        E.fireG = el("g", {}, E.G); E.fo = { type: "fire", x: 0, y: 0, w: 20, h: 26, n: 3, glow: false, at: 0 }; E.fire = OBJ.fire.make(E.fireG, E.fo, `${E.id}fi`);
        E.rings = Array.from({ length: 6 }, () => pthC(E.G, { stroke: "#dff7ff", opacity: 0 }));
        E.decal = pthC(E.G, { stroke: "#2b2a28", opacity: 0 }); E.scorch = el("g", {}, E.G); E.scP = Array.from({ length: 4 }, () => el("ellipse", { fill: "#1e1d1c", opacity: 0 }, E.scorch));
        // effects in front of everything: tracers, the muzzle flash, gun smoke, bits flying off, the hit flash
        E.FX = el("g", {}, S && S.front ? S.front : E.G);
        E.X = fxMake(E.FX, 1);
        E.trO = [0, 1, 2].map(() => pthC(E.FX, { stroke: "#ffb347", opacity: 0 })); E.trI = [0, 1, 2].map(() => pthC(E.FX, { stroke: "#fff6c8", opacity: 0 }));
        E.mfl = pthC(E.FX, { fill: "#ffd25a", stroke: "#f07d1a", opacity: 0 }); E.mco = el("circle", { fill: "#fffbe6", opacity: 0 }, E.FX);
        E.gsm = Array.from({ length: 6 }, () => el("circle", { fill: "#cfcac0", opacity: 0 }, E.FX));
        E.bits = Array.from({ length: 10 }, () => pthC(E.FX, { stroke: INKC, opacity: 0 }));
        E.hfl = pthC(E.FX, { fill: "#fff6d0", stroke: "#ffc23a", opacity: 0 });
        return E;
      }
      const hideAll = (E) => { E.G.setAttribute("opacity", 0); E.FX.setAttribute("opacity", 0); };
      function lightAt(o, t, st) {
        const D = deathOf(o), bf = burnFrom(o);
        if (st.mode === "wreck" || st.mode === "down" || st.mode === "cut") return { c: LIGHTC.off, k: 1 };
        if (st.mode === "fall") { const u = st.u || 0; return { c: Math.sin(t * 37) > 0.2 && u < 0.5 ? LIGHTC.blue : LIGHTC.off, k: 0.8 }; }
        if (bf != null && t >= bf) return { c: Math.sin(t * 29) > -0.1 ? SHC.glow : LIGHTC.off, k: 0.7 };
        let v = stepKC(o.light, t, "blue"); if (v === "flicker") v = Math.sin(t * 31) > 0 ? "blue" : "off";
        const talk = inR(o.talk, t) ? 0.55 + 0.45 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1)) : 1;
        void D; return { c: LIGHTC[v] || v, k: talk };
      }
      // the gun's screen angle (deg; 90 = straight down): at the round's target before / while firing, else its rest / `aim` keys / `track`
      function gunAng(o, t, st, S, mount) {
        const rest = o.aim != null ? smK(o.aim, t, 70) : st.v && Math.abs(st.v[0]) > 20 ? (st.v[0] > 0 ? 62 : 118) : 75;
        let best = null, w = 0;
        const R = o._rd || [];
        for (let i = 0; i < R.length; i++) { const r = R[i]; if (t < r.t - 0.45 || t > r.t + 0.35) continue; const k = t < r.t ? smooth(clamp((t - (r.t - 0.45)) / 0.3, 0, 1)) : smooth(clamp(1 - (t - r.t - 0.15) / 0.2, 0, 1)); if (k > w) { w = k; best = r; } }
        let A = rest;
        if (best) { const p = tgPtC(S, best.tg, t); if (p) A = Math.atan2(p[1] - mount[1], p[0] - mount[0]) / D2R; }
        else if (o.track) { const T = o.track, live = t >= (T.from ?? -1e9) && t <= (T.until ?? 1e9); if (live) { const p = tgPtC(S, typeof T === "string" ? { a: T, pt: "head" } : tgSpecC(S, T.actor || T.obj || T.point, T), t); if (p) { A = Math.atan2(p[1] - mount[1], p[0] - mount[0]) / D2R; w = 1; } } }
        const a = ((A % 360) + 360) % 360, cl = a > 200 && a < 340 ? (a < 270 ? 200 : 340) : a; // never up through the body
        if (!w) return rest;
        const diff = ((cl - rest + 540) % 360) - 180; return rest + diff * w;
      }
      // a target spec → { a: actor key, pt, miss } | { obj } | { p }
      function tgSpecC(S, v, o) {
        if (v == null) return null;
        if (typeof v === "string") { if (S.actors[v]) return { a: v, pt: (o && o.pt) || "head" }; if (S.objs.some((q) => q.o.id === v)) return { obj: v }; return null; }
        if (Array.isArray(v)) return { p: v };
        if (v.actor) return { a: v.actor, pt: v.pt || (o && o.pt) || "head", miss: v.miss, hit: v.hit, disarm: v.disarm, sp: v };
        if (v.obj) return { obj: v.obj };
        if (v.point) return { p: v.point };
        return null;
      }
      function tgPtC(S, g, t) {
        if (!g) return null;
        if (g.p) return g.p;
        if (g.a) { const B = S.actors[g.a]; if (B && B.J && B.cur) { const hb = (B.cur.rideS || B.cur.sNow || 1) * (B.spec.height || 1), q = bodyPt(B.J, g.pt || "head"); return [B.cur.x + B.cur.face * q[0] * hb, B.cur.y + q[1] * hb - (g.mi || 0) * hb]; } return null; }
        if (g.obj) { const ob = S.objs.find((q) => q.o.id === g.obj); const O = ob && ob.o; if (O && OBJ[O.type] && OBJ[O.type].pos) { const P = OBJ[O.type].pos(O, Math.min(t, g.until ?? 1e9), S); if (P) return [P.x, P.y]; } }
        return null;
      }
      function drawSp(E, o, t, on, S) {
        if (!on) return hideAll(E);
        const st = spState(o, t, S);
        if (st.M && st.M.gone) return hideAll(E);
        E.G.setAttribute("opacity", st.M ? f2(st.M.fade) : 1); E.FX.setAttribute("opacity", 1);
        o._z = o.z ?? (o._sw ? o._sw.sw.z ?? (o._sw.sw.ground ?? 300) : st.gy ?? o.ground ?? st.y + 400);
        const s = st.s, A0 = rbAngles(S, o, st.x, st.y), el0 = A0.el / D2R, elv = o.el != null ? o.el : st.mode === "wreck" || st.mode === "down" ? Math.max(el0, 22) : o.below ? Math.min(el0, -16) : clamp(Math.max(el0, 20), 20, 42); // seen a little from above (the white shell + the ring read); below: true = from under (the belly)
        const V = view3(A0.az, elv * D2R, s, st.x, st.y), yaw = st.yaw - A0.az / D2R;
        const T0 = TF(MM(MM(RY(yaw * D2R), RX(st.pitch * D2R)), RZ(st.roll * D2R)), [0, 0, 0]);
        const LT = lightAt(o, t, st), bf = burnFrom(o), D = deathOf(o);
        const burning = bf != null && t >= bf, burnt = clamp(o.burnt ?? (st.W && st.W.burnt) ?? (burning ? Math.min(1, (t - Math.max(bf, -5)) / 2.5) * 0.85 : 0), 0, 1);
        const gone = new Set(st.W ? st.W.arms : []); if (D && D.kind === "shot" && t >= D.t) gone.add(hash(String(o.id)) % 4); if (o.armsGone) o.armsGone.forEach((i) => gone.add(i));
        const L = { col: o.color || SHC.fill, burnt, still: st.still, broken: st.mode === "wreck" || st.mode === "down", seed: o.seed ?? o.id, gone, ring: LT.c, ringK: LT.k, ringPh: t * (o.spin ?? 0.55) + (o._sw ? o._sw.ph : 0), armed: !!(o.armed ?? (o._sw && o._sw.sw.armed)), speaker: !!o.speaker, t, slow: st.slow, belly: o.belly };
        E._s = s;
        const px = 32 * s, lod = px < (o.lodPx ?? 26) && st.mode !== "cut";
        // --- body (3-D, or the far glyph)
        const H0 = E.H[0], H1 = E.H[1];
        let geo = null;
        if (lod) { E.gl.setAttribute("opacity", 1); for (const h of E.H) h.outer.setAttribute("opacity", 0); glyph(E, st, L, V); E.txt.setAttribute("opacity", 0); }
        else {
          E.gl.setAttribute("opacity", 0);
          const Dl = DL(V, null); geo = bodyDL(Dl, T0, L);
          if (st.mode === "cut" || (st.mode === "wreck" && st.W && st.W.halves)) {
            // the two halves: one draw list, clipped either side of the blade's line, each falling and turning on its own
            const C = o._cutAuto || {}, ang = (C.ang ?? o.cutAng ?? -8) * D2R, d = [Math.cos(ang), Math.sin(ang)], n = [-d[1], d[0]], c = [st.x, st.y], BIG = 400 * s;
            const wk = st.mode === "wreck", tau = wk ? 99 : t - st.tc, F = o.fall || {}, floor = F.floor ?? o.floor ?? (o.ground ?? Math.min(1060, st.y + 420)), g = 544 * s, H00 = Math.max(10, floor - st.y), dur = F.dur ?? clamp(1.25 * Math.sqrt((2 * H00) / g), 0.5, 3.2);
            for (const [k, h] of [[0, H0], [1, H1]]) {
              const sg = k ? 1 : -1, poly = [[c[0] - d[0] * BIG, c[1] - d[1] * BIG], [c[0] + d[0] * BIG, c[1] + d[1] * BIG], [c[0] + d[0] * BIG + n[0] * sg * BIG, c[1] + d[1] * BIG + n[1] * sg * BIG], [c[0] - d[0] * BIG + n[0] * sg * BIG, c[1] - d[1] * BIG + n[1] * sg * BIG]];
              h.cpp.setAttribute("d", "M" + poly.map((p) => f1(p[0]) + "," + f1(p[1])).join("L") + "Z"); h.inner.setAttribute("clip-path", `url(#${E.id}dh${k})`);
              const dk = dur * (k ? 0.92 : 1.06), u = clamp(tau / dk, 0, 1), sep = (3 + 14 * Math.min(1, tau / 0.35)) * s, drift = wk ? sg * 9 * s : (C.dir || 1) * (k ? 34 : 18) * s * u + n[0] * sg * sep;
              const yy = wk ? 0 : (H00 - 4 * s) * Math.pow(u, 1.7) + n[1] * sg * sep * (1 - u), rot = wk ? sg * (k ? 14 : 9) : sg * (360 * (k ? 1 : -1) * Math.pow(u, 0.8) + (k ? 10 : -7) * u), bounce = !wk && tau > dk && tau - dk < 0.25 ? -Math.sin(((tau - dk) / 0.25) * Math.PI) * 5 * s : 0;
              h.outer.setAttribute("transform", `translate(${f1(drift)},${f1(yy + bounce)}) rotate(${f1(rot)},${f1(c[0])},${f1(c[1])})`); h.outer.setAttribute("opacity", 1);
              const hot = clamp(1 - tau / 2.4, 0, 1), eo = [c[0] + n[0] * sg * 0.7 * s, c[1] + n[1] * sg * 0.7 * s], ed = `M${f1(eo[0] - d[0] * 9 * s)},${f1(eo[1] - d[1] * 9 * s)}L${f1(eo[0] + d[0] * 9 * s)},${f1(eo[1] + d[1] * 9 * s)}`;
              h.edge.setAttribute("d", ed); h.edgeG.setAttribute("d", ed); h.edge.setAttribute("stroke-width", f2(1.1 * s)); h.edgeG.setAttribute("stroke-width", f2(3 * s));
              h.edge.setAttribute("stroke", hot > 0.6 ? "#ffffff" : hot > 0.25 ? "#ffd27a" : "#5a3a24"); h.edge.setAttribute("opacity", f2(0.25 + 0.75 * hot)); h.edgeG.setAttribute("opacity", f2(0.55 * hot));
              flushDL(h, Dl);
            }
            E.txt.setAttribute("opacity", 0);
          } else {
            H0.outer.setAttribute("opacity", 1); H0.outer.removeAttribute("transform"); H0.inner.removeAttribute("clip-path"); H0.edge.setAttribute("opacity", 0); H0.edgeG.setAttribute("opacity", 0);
            H1.outer.setAttribute("opacity", 0);
            flushDL(H0, Dl);
            // belly text (seen from below / a wreck belly up)
            if (geo.bellyText && px > 40) { const B = geo.bellyText, c = PJ(V, B.c), ex = PJ(V, v3.add(B.c, B.ex)), ez = PJ(V, v3.add(B.c, B.ez)), a = [(ex[0] - c[0]), (ex[1] - c[1])], b = [(ez[0] - c[0]), (ez[1] - c[1])];
              E.txt.textContent = String(o.belly).split("·").pop().trim(); E.txt.setAttribute("font-size", "1.6"); E.txt.setAttribute("transform", `matrix(${f3(a[0])},${f3(a[1])},${f3(b[0])},${f3(b[1])},${f1(c[0])},${f1(c[1])})`); E.txt.setAttribute("opacity", 0.95); }
            else E.txt.setAttribute("opacity", 0);
          }
        }
        // --- damage decals: cracks + scorch (the shell after a shot / burning / a wreck)
        const dmg = (D && t >= D.t && D.kind !== "cut") || st.mode === "wreck" ? 1 : 0;
        if ((dmg || burnt > 0.2) && !lod && st.mode !== "cut") {
          const r = rng(hash("dcr" + (o.id || "") + (o.seed || 0))); let d = "";
          for (let i = 0; i < 2 + dmg; i++) { let x = st.x + (r() - 0.5) * 10 * s, y = st.y - (0.5 + r() * 2.5) * s; d += `M${f1(x)},${f1(y)}`; for (let j = 0; j < 3; j++) { x += (r() - 0.5) * 5 * s; y += (r() - 0.2) * 2.2 * s; d += `L${f1(x)},${f1(y)}`; } }
          E.decal.setAttribute("d", d); E.decal.setAttribute("stroke-width", f2(Math.max(0.5, 0.5 * s))); E.decal.setAttribute("opacity", 0.85);
          E.scP.forEach((c, i) => { if (i >= Math.round(1 + burnt * 3)) { c.setAttribute("opacity", 0); return; } c.setAttribute("cx", f1(st.x + (r() - 0.5) * 9 * s)); c.setAttribute("cy", f1(st.y - r() * 2 * s)); c.setAttribute("rx", f1((1.5 + 2 * r()) * s)); c.setAttribute("ry", f1((0.8 + r()) * s)); c.setAttribute("opacity", f2(0.25 + 0.35 * burnt)); });
        } else { E.decal.setAttribute("opacity", 0); E.scP.forEach((c) => c.setAttribute("opacity", 0)); }
        // --- the gun under the belly (2-D, aims in screen space)
        if (L.armed && st.mode !== "cut") {
          const mt = geo && geo.mount ? PJ(V, geo.mount) : [st.x, st.y + 3.6 * s], ang = st.mode === "fly" ? gunAng(o, t, st, S, mt) : 100 + 40 * Math.sin(t * 3), a = ang * D2R, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]];
          const gl = (lod ? 7 : 8.5) * s, gw = Math.max(1.2, 1.25 * s), q = (u, v) => [mt[0] + d[0] * u + n[0] * v, mt[1] + d[1] * u + n[1] * v];
          const bar = [q(1.6 * s, -gw / 2), q(gl, -gw / 2), q(gl, gw / 2), q(1.6 * s, gw / 2)], rc = [q(-1.8 * s, -1.4 * s), q(2.8 * s, -1.4 * s), q(2.8 * s, 1.4 * s), q(-1.8 * s, 1.4 * s)];
          E.gunB.setAttribute("d", "M" + bar.map((p) => f1(p[0]) + "," + f1(p[1])).join("L") + "Z"); E.gunR.setAttribute("d", "M" + rc.map((p) => f1(p[0]) + "," + f1(p[1])).join("L") + "Z");
          E.gunB.setAttribute("stroke-width", f2(Math.max(0.5, 0.45 * s))); E.gunR.setAttribute("stroke-width", f2(Math.max(0.5, 0.55 * s))); E.gun.setAttribute("opacity", 1);
          E._muz = q(gl + 0.4 * s, 0); E._mdir = d;
        } else { E.gun.setAttribute("opacity", 0); E._muz = null; }
        // --- searching cone of light on the ground
        drawSweep(E, o, t, st, S);
        // --- speaker pulses (a voice: uneven rings out of the grille)
        { const talking = inR(o.talk, t) && st.mode === "fly", c = geo && geo.spk ? PJ(V, geo.spk) : [st.x, st.y + 4 * s];
          E.rings.forEach((p, i) => { if (!talking) { p.setAttribute("opacity", 0); return; } const per = 0.62, age = ((t + i * per / 3) % per) / per, amp = 0.5 + 0.5 * Math.abs(Math.sin(t * 6.1 + i)), sd = i % 2 ? 1 : -1, rr = Math.max(7, (6 + 16 * age) * s);
            const a0 = 20 * D2R, a1 = 80 * D2R; p.setAttribute("d", `M${f1(c[0] + sd * rr * Math.cos(a0))},${f1(c[1] + rr * Math.sin(a0))} A${f1(rr)},${f1(rr)} 0 0 ${sd > 0 ? 1 : 0} ${f1(c[0] + sd * rr * Math.cos(a1))},${f1(c[1] + rr * Math.sin(a1))}`);
            p.setAttribute("stroke-width", f2(Math.max(1.3, 1.1 * s))); p.setAttribute("opacity", f3(0.85 * (1 - age) * amp)); }); }
        // --- fire on the shell + black smoke trail (burning)
        const fireOn = burning && st.mode !== "cut" ? 1 : st.mode === "cut" && burning ? 1 : 0;
        if (fireOn) { const k = Math.min(1, (t - Math.max(bf, -5)) / 0.6), down = st.mode === "down" || st.mode === "wreck" ? (o.fire === false ? 0 : 0.7) : 1;
          E.fo.x = st.x; E.fo.y = st.y + 1.5 * s; E.fo.w = 15 * s * (st.mode === "fall" ? 1.15 : 1); E.fo.h = 19 * s * k * down; E.fo.at = Math.max(bf, -5); E.fo.n = 3;
          OBJ.fire.draw(E.fire, E.fo, t, down > 0); }
        else OBJ.fire.draw(E.fire, E.fo, t, false);
        drawSmoke(E, o, t, st, S, burning, bf);
        // --- rounds the drone fires: muzzle flash, tracers to the target, gun smoke
        drawRounds(E, o, t, S);
        // --- hit sparks, the shot burst, landing dust, bits flying off
        drawHits(E, o, t, st, S);
      }
      function drawSweep(E, o, t, st, S) {
        const W = o.sweep; if (!W || st.mode !== "fly") { E.cone.setAttribute("opacity", 0); return; }
        const C = W === true ? {} : W; if (C.on && !inR(C.on, t)) { E.cone.setAttribute("opacity", 0); return; }
        const s = st.s, floor = C.floor ?? o.ground ?? Math.min(1070, st.y + 300), H0 = Math.max(30, floor - st.y), amp = (C.amp ?? 26) * D2R, wid = (C.width ?? 15) * D2R;
        let a = amp * Math.sin(t * 2 * Math.PI * (C.rate ?? 0.22) + (C.phase ?? 0));
        for (const h of C.hold || []) { const [t0, t1, hx] = h, k = smooth(clamp((t - t0) / 0.5, 0, 1)) * smooth(clamp((t1 - t) / 0.5, 0, 1)); if (k > 0) { const ah = Math.atan2(hx - st.x, H0); a = lerp(a, ah, k); } }
        const cx = st.x + Math.tan(a) * H0, rx = Math.max(20 * s, Math.tan(wid) * H0 / Math.cos(a)), ry = rx * (C.flat ?? 0.26), top = [st.x, st.y + 3.5 * s];
        E.coneP.setAttribute("d", `M${f1(top[0] - 1.6 * s)},${f1(top[1])}L${f1(cx - rx)},${f1(floor)}A${f1(rx)},${f1(ry)} 0 0 0 ${f1(cx + rx)},${f1(floor)}L${f1(top[0] + 1.6 * s)},${f1(top[1])}Z`); E.coneP.setAttribute("opacity", f2(C.alpha ?? 0.13));
        E.spotP.setAttribute("d", `M${f1(cx - rx)},${f1(floor)}A${f1(rx)},${f1(ry)} 0 1 0 ${f1(cx + rx)},${f1(floor)}A${f1(rx)},${f1(ry)} 0 1 0 ${f1(cx - rx)},${f1(floor)}Z`); E.spotP.setAttribute("opacity", f2((C.alpha ?? 0.13) * 1.6)); E.spotP.setAttribute("stroke-width", f2(Math.max(0.8, 0.8 * s)));
        const sl = ((t * 1.7) % 1) * 2 - 1; E.scanP.setAttribute("d", `M${f1(cx + sl * rx * 0.95)},${f1(floor - ry * Math.sqrt(Math.max(0, 1 - sl * sl)) * 0.95)}L${f1(cx + sl * rx * 0.95)},${f1(floor + ry * Math.sqrt(Math.max(0, 1 - sl * sl)) * 0.95)}`); E.scanP.setAttribute("stroke-width", f2(Math.max(0.8, 0.9 * s))); E.scanP.setAttribute("opacity", 0.7);
        E.cone.setAttribute("opacity", 1);
      }
      function drawSmoke(E, o, t, st, S, burning, bf) {
        // puffs born on a fixed grid of times (seek-safe) at the drone's position then, rising and swelling: black while burning, grey after a shot
        const D = deathOf(o), from = burning ? Math.max(bf, -5) : D && D.kind === "shot" ? D.t : D && D.kind === "cut" ? D.t : o.wreck && o.smoke ? -5 : null; // a smoking wreck: grey wisps
        if (from == null || t < from) { E.smP.forEach((c) => c.setAttribute("opacity", 0)); return; }
        const dt = 0.075, n = E.smP.length, i0 = Math.floor(t / dt), dark = `url(#${E.id}sm${burning ? "b" : "g"})`;
        E.smP.forEach((c, j) => {
          const tb = (i0 - j) * dt, age = t - tb; if (tb < from || age > n * dt) { c.setAttribute("opacity", 0); return; }
          const P = spState(o, tb, S), u = age / (n * dt), life = st.mode === "down" || st.mode === "wreck" ? 0.6 : 1;
          if (P.M && P.M.gone) { c.setAttribute("opacity", 0); return; }
          c.setAttribute("cx", f1(P.x + Math.sin(tb * 7) * 3 * P.s + 10 * P.s * u)); c.setAttribute("cy", f1(P.y - 6 * P.s - 34 * P.s * u)); c.setAttribute("r", f1((4 + 12 * u) * P.s * (burning ? 1.25 : 0.85)));
          c.setAttribute("fill", dark); c.setAttribute("opacity", f3((burning ? 0.75 : 0.5) * (1 - u) * Math.min(1, age * 8) * life));
        });
      }
      function drawRounds(E, o, t, S) {
        const R = o._rd || []; let last = -1; for (let i = 0; i < R.length; i++) if (R[i].t <= t) last = i;
        const age = last >= 0 ? t - R[last].t : 99, m = E._muz, d = E._mdir;
        if (m && age < 0.06) { const sz = (E._s || 1.6) * 0.95, r = rng(hash("dmf" + last)); let p = ""; for (let i = 0; i < 14; i++) { const th = (i / 14) * 6.283, fw = Math.max(0, Math.cos(th)), L = (i % 2 ? 1.6 : 3 + 6 * fw * fw + 2 * r()) * sz; const lx = Math.cos(th) * L, ly = Math.sin(th) * L * 0.6; p += (i ? "L" : "M") + f1(m[0] + lx * d[0] - ly * d[1]) + "," + f1(m[1] + lx * d[1] + ly * d[0]); }
          E.mfl.setAttribute("d", p + "Z"); E.mfl.setAttribute("stroke-width", f2(Math.max(0.6, 0.5 * sz))); E.mfl.setAttribute("opacity", 1); E.mco.setAttribute("cx", f1(m[0] + d[0] * 2 * sz)); E.mco.setAttribute("cy", f1(m[1] + d[1] * 2 * sz)); E.mco.setAttribute("r", f1(1.8 * sz)); E.mco.setAttribute("opacity", 1); }
        else { E.mfl.setAttribute("opacity", 0); E.mco.setAttribute("opacity", 0); }
        // tracers of the last three rounds: from where the muzzle was to the target's live point, stopping there
        for (let j = 0; j < 3; j++) { const i = last - j, x = E.trO[j], y = E.trI[j]; if (i < 0 || !m) { x.setAttribute("opacity", 0); y.setAttribute("opacity", 0); continue; }
          const r = R[i], sa = t - r.t; if (sa > 0.14 || o.tracer === false) { x.setAttribute("opacity", 0); y.setAttribute("opacity", 0); continue; }
          let tp = tgPtC(S, r.tg, t); if (!tp) tp = [m[0] + d[0] * 1600, m[1] + d[1] * 1600]; if (r.tg && r.tg.mi && r.tg.a) tp = [tp[0] + (r.tg.mx || 0), tp[1]];
          const dx = tp[0] - m[0], dy = tp[1] - m[1], Lt = Math.hypot(dx, dy) || 1, dv = [dx / Lt, dy / Lt], head = Math.min(Lt * (r.tg && r.tg.mi ? 1.35 : 1), 20 + sa * 5200), tail = Math.max(0, head - 160);
          const dd = `M${f1(m[0] + dv[0] * tail)},${f1(m[1] + dv[1] * tail)}L${f1(m[0] + dv[0] * head)},${f1(m[1] + dv[1] * head)}`; x.setAttribute("d", dd); y.setAttribute("d", dd);
          x.setAttribute("stroke-width", f2(2.6)); y.setAttribute("stroke-width", f2(1.1)); x.setAttribute("opacity", 0.85); y.setAttribute("opacity", 1); }
        E.gsm.forEach((c, j) => { const i = last - j, sa = i >= 0 ? t - R[i].t : 99; if (!m || sa > 1.0) { c.setAttribute("opacity", 0); return; } const u = sa / 1.0;
          c.setAttribute("cx", f1(m[0] + d[0] * 6 * u)); c.setAttribute("cy", f1(m[1] + d[1] * 6 * u - 14 * u)); c.setAttribute("r", f1(2 + 6 * u)); c.setAttribute("opacity", f3(0.28 * (1 - u))); });
      }
      function drawHits(E, o, t, st, S) {
        const ev = [], D = deathOf(o), s = st.s;
        for (const ht of o._hits || []) if (t >= ht && t - ht < 0.6) { const P = spState(o, ht, S); ev.push({ t: ht, x: P.x, y: P.y, k: s / 2.2, n: 8, seed: (o.id || "d") + "h" + ht, kind: "spark" }); }
        if (D && t >= D.t) {
          const P = spState(o, D.t - 1e-4, S);
          if (t - D.t < 0.7) ev.push({ t: D.t, x: P.x, y: P.y, k: s / 1.6, n: 14, seed: (o.id || "d") + "d", kind: "spark", ...(D.kind === "cut" ? { spread: [-200, 20] } : {}) });
          if (D.kind !== "cut") { const F = fallPlan(o, S); if (F && t >= F.t0 + F.dur && t - F.t0 - F.dur < 1.2) { ev.push({ t: F.t0 + F.dur, x: F.x1, y: F.floor, k: s / 1.6, n: 6, seed: (o.id || "d") + "ld", kind: "dust", spread: [-170, -10] }); ev.push({ t: F.t0 + F.dur, x: F.x1, y: F.floor - 3 * s, k: s / 2, n: 7, seed: (o.id || "d") + "ls", kind: "spark" }); } }
        }
        fxBits(E.X, t, ev);
        // the shot: a flash, an arm with its rotor and white shards flying off (they land on the floor)
        if (D && D.kind !== "tumble" && t >= D.t) {
          const age = t - D.t, P0 = spState(o, D.t - 1e-4, S), c = [P0.x, P0.y], floor = (fallPlan(o, S) || {}).floor ?? o.floor ?? Math.min(1060, c[1] + 420), r = rng(hash("dbits" + (o.id || "d")));
          if (age < 0.1 && D.kind === "shot") { let p = ""; for (let i = 0; i < 16; i++) { const th = (i / 16) * 6.283, L = (i % 2 ? 4 : 11 + 4 * r()) * s * (1 + age * 5); p += (i ? "L" : "M") + f1(c[0] + Math.cos(th) * L) + "," + f1(c[1] + Math.sin(th) * L); } E.hfl.setAttribute("d", p + "Z"); E.hfl.setAttribute("stroke-width", f2(Math.max(0.8, 0.8 * s))); E.hfl.setAttribute("opacity", 1); }
          else E.hfl.setAttribute("opacity", 0);
          E.bits.forEach((b, i) => {
            if (D.kind === "cut" && i < 1) { b.setAttribute("opacity", 0); return; }
            const big = i === 0, vx0 = (r() - 0.5) * 300 * s / 2, vy0 = -(60 + 150 * r()) * s / 2, g2 = 540 * s / 2, sz = (big ? 5 : 1.2 + 1.8 * r()) * s, sp = (r() - 0.5) * 1300;
            const tl = (-vy0 + Math.sqrt(vy0 * vy0 + 2 * g2 * Math.max(1, floor - c[1]))) / g2, T = Math.min(age, tl), x = c[0] + vx0 * T, y = Math.min(floor, c[1] + vy0 * T + 0.5 * g2 * T * T), an = sp * T;
            if (big) b.setAttribute("d", `M${f1(-sz)},${f1(-0.5 * s)}L${f1(sz * 0.4)},${f1(-0.5 * s)}A${f1(sz * 0.6)},${f1(sz * 0.2)} 0 1,1 ${f1(sz * 0.4)},${f1(0.5 * s)}L${f1(-sz)},${f1(0.5 * s)}Z`);
            else { const k = 3 + (i % 2); let d = ""; for (let j = 0; j < k; j++) { const a = (j / k) * 6.283 + i, L = sz * (0.6 + 0.5 * ((i * 7 + j * 3) % 5) / 5); d += (j ? "L" : "M") + f1(Math.cos(a) * L) + "," + f1(Math.sin(a) * L); } b.setAttribute("d", d + "Z"); }
            b.setAttribute("fill", i % 4 === 3 ? "#2e3338" : o.color || SHC.fill); b.setAttribute("stroke-width", f2(Math.max(0.5, 0.5 * s)));
            b.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(an)})`); b.setAttribute("opacity", y > 1100 ? 0 : 1);
          });
        } else { E.hfl.setAttribute("opacity", 0); E.bits.forEach((b) => b.setAttribute("opacity", 0)); }
      }
      // ---------------------------------------------------------------- OBJ.drone: the sp01 model beside the old one (untouched)
      {
        const d0 = OBJ.drone;
        OBJ.drone = {
          ...d0,
          make: (g, o, id) => (isSp(o) ? makeSp(g, o, id) : d0.make(g, o, id)),
          draw: (E, o, t, on, S) => (E && E.sp ? drawSp(E, o, t, on, S) : d0.draw(E, o, t, on, S)),
          pos: (o, t, S) => { if (!isSp(o)) return d0.pos(o, t, S); const st = spState(o, t, S); return { x: st.x, y: st.y, s: st.s, gy: st.gy ?? o.ground ?? null }; },
        };
      }
      // ---------------------------------------------------------------- OBJ.drone_swarm (the container: a soft humming haze round the cloud)
      OBJ.drone_swarm = {
        make: (g, o, id) => { const E = { g }; const d = el("defs", {}, g), gr = el("radialGradient", { id: `${String(id).replace(/[^\w-]/g, "")}hz` }, d); el("stop", { offset: 0, "stop-color": "#ffffff", "stop-opacity": 0.8 }, gr); el("stop", { offset: 1, "stop-color": "#dff4ff", "stop-opacity": 0 }, gr);
          E.hz = el("ellipse", { fill: `url(#${String(id).replace(/[^\w-]/g, "")}hz)`, opacity: 0 }, g); return E; },
        draw: (E, o, t, on, S) => {
          if (!on || o.haze === false) { E.hz.setAttribute("opacity", 0); return; }
          const lagM = (o._lagMean ?? 0.6), L = leaderAt(o, t - lagM, S), sp = Array.isArray(o.spread) ? o.spread : [o.spread ?? 150, (o.spread ?? 150) * 0.45];
          let k = 1; if (o.into && o.into.point) { const d = Math.hypot(L[0] - o.into.point[0], L[1] - o.into.point[1]); k = clamp(d / (o.into.r ?? 320), 0.15, 1); const tEnd = (o.into.at ?? (o.path ? (o.path.at || 0) + (o.path.dur || 3) : 1e9)) + (o._lagMax ?? 1); if (t > tEnd) k = 0; }
          if (o.rise && o.rise.y != null && L[1] > o.rise.y + sp[1]) k = 0;
          E.hz.setAttribute("cx", f1(L[0])); E.hz.setAttribute("cy", f1(L[1])); E.hz.setAttribute("rx", f1(sp[0] * 1.45 * k + 1)); E.hz.setAttribute("ry", f1(sp[1] * 1.6 * k + 1)); E.hz.setAttribute("opacity", f2((o.haze ?? 0.5) * k * (0.85 + 0.15 * Math.sin(t * 9))));
        },
      };
      OBJ.drone_wrecks = { make: (g) => ({ g }), draw: () => {} };
      // ---------------------------------------------------------------- OBJ.drone_belly — the close insert: the wreck lying belly up, the stencil legible
      // { x, y (centre, screen px), w (px across the rotor guards, 980), rot? (deg, -8), text?: [line1, line2] | "a · b", burnt? (0.35),
      //   cracked? (true), smoke? (true), gun? (true), broken?: [arm indices] ([1]), at?, until? } — drawn flat, seen from straight above
      OBJ.drone_belly = {
        make: (g, o, id) => {
          const E = { G: el("g", {}, g) }, G = E.G, w = o.w ?? 980, k = w / 100, br = new Set(o.broken ?? [1]), r = rng(hash("belly" + (o.seed ?? 3)));
          const P = (d, a) => pthC(G, { d, ...a });
          // shadow
          el("ellipse", { cx: 0, cy: 4 * k, rx: 47 * k, ry: 44 * k, fill: "#000", opacity: 0.28 }, G);
          // arms + rotor guards (one snapped: the arm bent, the guard cracked open)
          [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([mx, my], i) => {
            const hx = mx * 31 * k, hy = my * 31 * k, b = br.has(i);
            const ex = b ? hx * 0.8 + my * 6 * k : hx, ey = b ? hy * 0.8 - mx * 4 * k : hy;
            P(`M${f1(mx * 12 * k)},${f1(my * 12 * k)}L${f1(ex)},${f1(ey)}`, { stroke: INKC, "stroke-width": f2(6.4 * k) }); P(`M${f1(mx * 12 * k)},${f1(my * 12 * k)}L${f1(ex)},${f1(ey)}`, { stroke: SHC.fill, "stroke-width": f2(4.2 * k) });
            const rr = 15.5 * k;
            if (!b) { el("circle", { cx: f1(ex), cy: f1(ey), r: f1(rr), fill: "#dfe6ea", "fill-opacity": 0.35, stroke: INKC, "stroke-width": f2(2.4 * k) }, G); el("circle", { cx: f1(ex), cy: f1(ey), r: f1(rr), fill: "none", stroke: SHC.fill, "stroke-width": f2(1.2 * k) }, G);
              const a = r() * 3; P(`M${f1(ex - Math.cos(a) * 13 * k)},${f1(ey - Math.sin(a) * 13 * k)}L${f1(ex + Math.cos(a) * 13 * k)},${f1(ey + Math.sin(a) * 13 * k)}`, { stroke: INKC, "stroke-width": f2(2.6 * k) }); }
            else { const arc = `M${f1(ex + rr * Math.cos(-1.1))},${f1(ey + rr * Math.sin(-1.1))}A${f1(rr)},${f1(rr)} 0 1,1 ${f1(ex + rr * Math.cos(2.0))},${f1(ey + rr * Math.sin(2.0))}`; P(arc, { stroke: INKC, "stroke-width": f2(2.4 * k) }); P(arc, { stroke: SHC.fill, "stroke-width": f2(1.1 * k) }); P(`M${f1(ex - 6 * k)},${f1(ey + 2 * k)}L${f1(ex + 7 * k)},${f1(ey - 3 * k)}`, { stroke: INKC, "stroke-width": f2(2.2 * k) }); }
            el("circle", { cx: f1(ex), cy: f1(ey), r: f1(4 * k), fill: "#2e3338", stroke: INKC, "stroke-width": f2(1.4 * k) }, G);
          });
          // the shell rim, the dead light ring, the belly bowl
          el("circle", { cx: 0, cy: 0, r: f1(27 * k), fill: SHC.fill, stroke: INKC, "stroke-width": f2(2.6 * k) }, G);
          el("circle", { cx: 0, cy: 0, r: f1(25.2 * k), fill: "none", stroke: "#4e6b7b", "stroke-width": f2(1.5 * k) }, G);
          el("circle", { cx: 0, cy: 0, r: f1(22.6 * k), fill: "#e3e9ed", stroke: "#9aa6ae", "stroke-width": f2(0.8 * k) }, G);
          // the graphite belly plate with the stencil
          P(`M${f1(-20 * k)},${f1(-8 * k)}Q${f1(-20 * k)},${f1(-10.5 * k)} ${f1(-17.5 * k)},${f1(-10.5 * k)}L${f1(17.5 * k)},${f1(-10.5 * k)}Q${f1(20 * k)},${f1(-10.5 * k)} ${f1(20 * k)},${f1(-8 * k)}L${f1(20 * k)},${f1(8 * k)}Q${f1(20 * k)},${f1(10.5 * k)} ${f1(17.5 * k)},${f1(10.5 * k)}L${f1(-17.5 * k)},${f1(10.5 * k)}Q${f1(-20 * k)},${f1(10.5 * k)} ${f1(-20 * k)},${f1(8 * k)}Z`, { fill: "#2e3338", stroke: INKC, "stroke-width": f2(1.6 * k) });
          for (const [x, y] of [[-18.3, -8.8], [18.3, -8.8], [-18.3, 8.8], [18.3, 8.8]]) el("circle", { cx: f1(x * k), cy: f1(y * k), r: f1(0.7 * k), fill: "#7d868d" }, G);
          const lines = Array.isArray(o.text) ? o.text : String(o.text ?? "NORTHGATE AERIAL WORKS · UNIT 0114").split("·").map((q) => q.trim());
          lines.forEach((ln, i) => { const tx = el("text", { x: 0, y: f1((lines.length === 1 ? 0 : i === 0 ? -3.6 : 4.4) * k), "font-family": "League Gothic, Impact, sans-serif", "font-size": f1((i === 0 ? 4.6 : 7.2) * k), textLength: f1((i === 0 ? 34 : Math.min(30, ln.length * 3.3)) * k), lengthAdjust: "spacingAndGlyphs", fill: "#f2f5f7", "text-anchor": "middle", "dominant-baseline": "middle" }, G); tx.textContent = ln; });
          // the gun stub (a short black gun under the belly, now pointing at nothing)
          if (o.gun !== false) { P(`M0,${f1(15 * k)}L${f1(13 * k)},${f1(29 * k)}`, { stroke: INKC, "stroke-width": f2(4.4 * k) }); P(`M0,${f1(15 * k)}L${f1(13 * k)},${f1(29 * k)}`, { stroke: "#1b1e21", "stroke-width": f2(2.6 * k) }); el("circle", { cx: 0, cy: f1(15 * k), r: f1(3.4 * k), fill: "#1f2327", stroke: INKC, "stroke-width": f2(1.2 * k) }, G); }
          // scorch + cracks (never across the letters)
          const bt = o.burnt ?? 0.35;
          for (let i = 0; i < 5; i++) { const a = r() * 6.283, d = (18 + 6 * r()) * k; el("ellipse", { cx: f1(Math.cos(a) * d), cy: f1(Math.sin(a) * d), rx: f1((4 + 5 * r()) * k), ry: f1((2.5 + 3 * r()) * k), fill: "#1e1d1c", opacity: f2(0.35 * bt + 0.15), transform: `rotate(${f1(a / D2R)},${f1(Math.cos(a) * d)},${f1(Math.sin(a) * d)})` }, G); }
          if (o.cracked !== false) { let d = ""; for (let i = 0; i < 4; i++) { const a = r() * 6.283; let x = Math.cos(a) * 24 * k, y = Math.sin(a) * 24 * k; d += `M${f1(x)},${f1(y)}`; for (let j = 0; j < 3; j++) { x -= Math.cos(a) * (1.6 + r() * 1.5) * k + (r() - 0.5) * 2 * k; y -= Math.sin(a) * (1.6 + r() * 1.5) * k + (r() - 0.5) * 2 * k; d += `L${f1(x)},${f1(y)}`; } } P(d, { stroke: INKC, "stroke-width": f2(0.9 * k) }); }
          E.sm = o.smoke === false ? [] : [0, 1, 2, 3].map(() => el("circle", { fill: "#6a6b6c", opacity: 0 }, g));
          return E;
        },
        draw: (E, o, t, on) => {
          const w = o.w ?? 980, k = w / 100;
          E.G.setAttribute("transform", `translate(${f1(o.x ?? 960)},${f1(o.y ?? 560)}) rotate(${f1(o.rot ?? -8)})`); E.G.setAttribute("opacity", on ? 1 : 0);
          E.sm.forEach((c, i) => { if (!on) { c.setAttribute("opacity", 0); return; } const u = ((t / 3 + i / 4) % 1 + 1) % 1; c.setAttribute("cx", f1((o.x ?? 960) - 30 * k + 8 * k * Math.sin(u * 4 + i))); c.setAttribute("cy", f1((o.y ?? 560) - 22 * k - 40 * k * u)); c.setAttribute("r", f1((4 + 12 * u) * k)); c.setAttribute("opacity", f2(0.3 * (1 - u) * Math.min(1, u * 5))); });
        },
      };
      // ---------------------------------------------------------------- mount (before every kit)
      const keyOfC = (a) => a.key;
      function propAtC(A, T) { let p = A.prop || null; for (const q of A.do || []) { if (q.t > T + 1e-6) break; if (q.prop !== undefined) p = q.prop; } return p; }
      const isBotC = (A) => !!(A && A.spec && (A.spec.body || []).some((b) => b && b.type === "security_robot"));
      const isMachine = (A) => !!(A && A.spec && (A.spec.body || []).some((b) => b && (b.type === "machine_shell" || b.type === "security_robot")));
      let addN = 0;
      const addObjC = (S, o, sortable, layer) => { o._stage = S; const g = el("g", {}, layer === "front" ? S.front : sortable ? null : S.back); S.objs.push({ o, g, E: OBJ[o.type].make(g, o, `${S.shot.id}sc${addN++}`), sortable }); return o; };
      const FALL_C = { side: ["spin", "fold", "back", "crumple", "knees"], back: ["fold", "spin", "crumple", "back", "knees"], down: ["crumple", "knees", "fold", "spin", "back"], thrust: ["back", "knees", "fold", "spin", "crumple"], up: ["back", "spin", "fold", "crumple", "knees"] };
      function preC(S) {
        const st = S.shot.stage || {};
        const hasCleave = S.list.some((A) => (A.do || []).some((q) => q.strike && Array.isArray(q.strike.cleave) && q.strike.cleave.length));
        const drones = () => S.objs.filter((ob) => ob.o.type === "drone" && !ob.o._parent).map((ob) => ob.o);
        if (!hasCleave && !S.objs.some((ob) => ob.o.type === "drone_swarm" || ob.o.type === "drone_wrecks" || (ob.o.type === "drone" && (isSp(ob.o) || ob.o.id)))) return;
        // 1) containers → drones (swarm members, scattered wrecks): each its own object, sorted with the actors
        for (const ob of S.objs.slice()) {
          const o = ob.o;
          if (o.type === "drone_swarm" && !o._done) {
            HID(o, "_done", true);
            const n = o.n ?? 60, r = rng(hash("swarm" + (o.seed ?? o.id ?? 1))), gap = o.gap ?? 0.028, lag0 = o.lag ?? 0.15, sc = o.depth || [0.72, 1.12], memb = [];
            for (let i = 0; i < n; i++) {
              const rank = i, rr = Math.sqrt(r()), lag = lag0 + rank * gap * (0.6 + 0.8 * r()), M = { sw: o, i, lag, rr, ph: r() * 6.283, dir: r() < 0.5 ? -1 : 1, sc: lerp(sc[0], sc[1], r()) };
              const ov = (o.members || {})[String(i + 1)] || {};
              memb.push({ type: "drone", model: "sp01", id: `${o.id || "sw"}${i + 1}`, armed: o.armed, light: o.light, burn: o.burn, lodPx: o.lodPx, yaw: Math.round(r() * 360), ...ov, _swi: M });
            }
            HID(o, "_lagMean", lag0 + (n * gap) / 2); HID(o, "_lagMax", lag0 + n * gap * 1.4);
            ob.sortable = false;
            memb.forEach((m) => { const M = m._swi; delete m._swi; HID(m, "_sw", M); addObjC(S, m, o.layer !== "back" && !o.front, o.layer === "back" ? "back" : o.front ? "front" : null); });
          }
          if (o.type === "drone_wrecks" && !o._done) {
            HID(o, "_done", true);
            const r = rng(hash("dwrecks" + (o.seed ?? o.id ?? 1))), out = [], vars = Array.isArray(o.variants) && o.variants.length ? o.variants : WRECK_C.map((_, i) => i);
            const one = (x, y, i) => ({ type: "drone", model: "sp01", wreck: true, id: `${o.id || "dw"}${i + 1}`, x, y, variant: vars[Math.floor(r() * vars.length)], yaw: Math.round(r() * 360), face: r() < 0.5 ? -1 : 1, burnt: r() < (o.burnt ?? 0.85) ? 0.6 + 0.4 * r() : 0, burn: r() < (o.fire ?? 0.12) ? true : undefined, smoke: r() < (o.smoke ?? 0.3), size: (o.size ?? 1) * (0.85 + 0.3 * r()), seed: Math.floor(r() * 1e6) });
            if (Array.isArray(o.rows)) for (const R of o.rows) { const nn = R.n || 6, g2 = (R.x1 - R.x0) / Math.max(1, nn); for (let i = 0; i < nn; i++) out.push(one(R.x0 + g2 * (i + 0.2 + 0.6 * r()), R.y + (r() - 0.5) * (R.jitter ?? 14), out.length)); }
            else if (Array.isArray(o.area)) { const [x0, y0, x1, y1] = o.area, nn = o.n || 12, pts = []; for (let i = 0, tries = 0; i < nn && tries < nn * 40; tries++) { const x = x0 + (x1 - x0) * r(), y = y0 + (y1 - y0) * r(), k = scaleAt(S.plate, y, x) * (o.size ?? 1); if (pts.some(([px, py]) => Math.abs(px - x) < 26 * k && Math.abs(py - y) < 8 * k)) continue; pts.push([x, y]); out.push(one(x, y, i)); i++; } }
            out.forEach((w) => addObjC(S, w, true, null));
          }
        }
        // 2) every sp01 drone: smoke on wrecks, the scale for its effects
        const DR = drones(), byId = new Map(DR.filter((o) => o.id).map((o) => [o.id, o]));
        const dPos = (o, T) => OBJ.drone.pos(o, T, S);
        // 3) hero gunfire at a drone: rounds at its live point, sparks + a jolt on each, it dies at the last round of its first run
        for (const ob of S.objs) {
          const o = ob.o; if (o.type !== "gunfire" || !o.actor || (o.target == null && !o.targets && !o._spOrig)) continue;
          const src = o._spOrig || { target: o.target, targets: o.targets }, ts = shotTimes(o), list = src.targets || []; let cur = src.target ?? null, any = false;
          const tg = ts.map((T, i) => { if (list[i] != null) cur = list[i]; return cur; });
          if (!tg.some((g) => typeof g === "string" && byId.has(g) && !S.actors[g])) continue;
          const A = S.actors[o.actor], pts = tg.map((g, i) => { if (typeof g === "string" && byId.has(g) && !S.actors[g]) { any = true; const P = dPos(byId.get(g), ts[i] + 0.04); return [Math.round(P.x), Math.round(P.y)]; } return g; });
          if (!any) continue;
          if (!o._spOrig) HID(o, "_spOrig", src); o.targets = pts; o.target = pts[0];
          const runs = new Map();
          tg.forEach((g, i) => { if (!(typeof g === "string" && byId.has(g))) return; const D = byId.get(g); if (!runs.has(g)) runs.set(g, []); const R = runs.get(g); if (!R.length || i - R[R.length - 1].i === 1) R.push({ i, t: ts[i] }); else R.done = true; });
          for (const [g, R] of runs) {
            const D = byId.get(g), ax = A ? posBefore(A, R[0].t)[0] : 960, fly = (T) => Math.max(0.02, Math.hypot(dPos(D, T).x - ax, 300) / 5200);
            const hits = R.map((q) => q.t + fly(q.t)), kill = o.kill !== false;
            if (isSp(D)) { if (kill && D.shot == null && D._shotAuto == null && D.cut == null) { HID(D, "_shotAuto", hits[hits.length - 1]); HID(D, "_hits", [...(D._hits || []), ...hits.slice(0, -1)]); } else HID(D, "_hits", [...(D._hits || []), ...hits]); HID(D, "_dth", undefined); HID(D, "_fp", null); }
            else if (kill && D.burst == null) D._burstAuto = hits[hits.length - 1];
          }
        }
        // 4) a blade strike at a drone: it is cut in two at the contact (the cut along the blade); `pose: "auto"` → the cut for its height
        for (const A of S.list) { if (!(A.do || []).some((q) => q.strike && typeof q.strike.target === "string" && !S.actors[q.strike.target] && byId.has(q.strike.target))) continue;
          const add = []; A.do = A.do.map((q0) => { const K = q0.strike; if (!K || typeof K.target !== "string" || S.actors[K.target] || !byId.has(K.target)) return q0; const q = { ...q0 };
          const D = byId.get(K.target), T = q.t, P = dPos(D, T), [ax, ay] = posBefore(A, T), hs = (A.s || scaleAt(S.plate, ay, ax)) * (A.spec.height || 1), f = Math.sign(P.x - ax) || 1;
          if (!K.pose || K.pose === "auto") { const h = (ay - P.y) / hs, C = h > 122 ? ["sword_cut_rise", "sword_low"] : h > 98 ? ["sword_cut_over", "sword_side_wind"] : h > 66 ? ["sword_cut_side", "sword_side_wind"] : h > 40 ? ["sword_mid", "sword_side_wind"] : ["sword_cut_low", "sword_high"];
            q.strike = { ...K, pose: C[0], wind: K.wind ?? C[1], vary: false, finisher: false, _air: true }; }
          else q.strike = { vary: false, finisher: false, ...K, _air: true };
          if (faceBefore(A, T - 0.3) !== f && !(A.do || []).some((r) => r.face != null && Math.abs(r.t - (T - 0.3)) < 0.2)) add.push({ t: T - 0.32, face: f });
          let ang = -8; try { const J = joints(poseOf(q.strike.pose)); if (J.sw) ang = f > 0 ? J.sw.aim : 180 - J.sw.aim; } catch (e) { /* keep */ }
          if (isSp(D) && D.cut == null && D._cutAuto == null) { HID(D, "_cutAuto", { t: T + 0.01, by: A.key, ang, dir: f }); HID(D, "_dth", undefined); }
          else if (!isSp(D) && D.burst == null) D._burstAuto = T + 0.01;
          return q; });
          if (add.length) A.do = [...A.do, ...add].sort((a, b) => a.t - b.t); }
        // 5) armed drones' rounds: AT targets (a dead one drops; a living one: over its head unless hit: true — sparks on a machine, a jolt;
        //    disarm: the held gun spins out of the hands and lands), a point (a spurt: hitKind), another drone (shot down)
        for (const o of DR) {
          if (!isSp(o) || !(o.fire || o.shots)) continue;
          const rate = o.rate ?? 7, ts = [];
          for (const w of rangesC(o.fire)) for (let t = w[0]; t < w[1] - 1e-6; t += 1 / rate) ts.push(+t.toFixed(4));
          for (const t of o.shots || []) ts.push(t);
          ts.sort((a, b) => a - b);
          const list = o.targets || []; let cur = o.target ?? null; const R = [], done = new Set(), D0 = deathOf(o);
          ts.forEach((T, i) => { if (D0 && T >= D0.t && !(o.fireFalling && D0.kind !== "cut")) return; if (list[i] != null) cur = list[i]; const g = tgSpecC(S, cur, o); R.push({ t: T, tg: g }); });
          HID(o, "_rd", R);
          for (const r of R) {
            const g = r.tg; if (!g) continue;
            const P = dPos(o, r.t);
            if (g.a) {
              const B = S.actors[g.a]; if (!B) continue;
              const [bx, by] = posBefore(B, r.t), fly = Math.max(0.03, Math.hypot(bx - P.x, by - P.y) / 5200), Th = r.t + fly, dir = Math.sign(bx - P.x) || 1;
              const dead = B.spec.kind === "zombie" || /^z_|^zo_/.test(B.who || "");
              if (dead && o.kill !== false) { if (done.has(g.a) || B._shotDead) continue; done.add(g.a); B._shotDead = true; B.do = [...(B.do || []), { t: Th, hit: { kind: "bullet", weight: "kill", pt: g.pt || "head", down: o.fall || "back", dir, stop: true, fx: false } }].sort((a, b) => a.t - b.t); continue; }
              const sp = g.sp || {};
              if (g.disarm || sp.disarm) {
                if (done.has("dis:" + g.a)) continue; done.add("dis:" + g.a);
                const pr = propAtC(B, Th); if (!pr) continue;
                const ty = typeof pr === "string" ? pr : pr.type, hb = (B.s || scaleAt(S.plate, by, bx)) * (B.spec.height || 1), fb = faceBefore(B, Th);
                let hp = [bx + fb * 24 * hb, by - 62 * hb]; try { const J = joints(poseOf(poseBefore(B, Th))); hp = [bx + fb * J.hand[1][0] * hb, by + J.hand[1][1] * hb]; } catch (e) { /* keep */ }
                const land = sp.to || [hp[0] + dir * (70 + 40 * (hash(g.a) % 3)) * hb / 1.8, by + 6 * hb];
                B.do = [...(B.do || []), { t: Th, prop: null }, { t: Th, hit: { kind: "bullet", weight: "light", pt: "chest", down: false, stop: false, fx: false, impact: false, dir, ...(sp.pose ? { pose: sp.pose } : {}) } }].sort((a, b) => a.t - b.t);
                addObjC(S, { type: "prop", prop: ty, x: hp[0], y: hp[1], scale: hb, rot: 0, flip: fb < 0, at: Th, go: { at: Th, dur: 0.75, to: land, arc: 60 * hb / 1.8, spin: dir * 560, ease: "in" } }, true, null);
                addObjC(S, { type: "robot_fx", kind: "hit", x: hp[0], y: hp[1], at: Th, dir: -dir, size: hb, floor: by }, false, "front");
                continue;
              }
              if (g.hit || sp.hit || o.kill === true) {
                const hb = (B.s || scaleAt(S.plate, by, bx)) * (B.spec.height || 1);
                let q2 = [6, -86]; try { q2 = bodyPt(joints(poseOf(poseBefore(B, Th))), g.pt || "head"); } catch (e) { /* keep */ }
                const fb = faceBefore(B, Th), hp = [bx + fb * q2[0] * hb, by + q2[1] * hb];
                if (isMachine(B)) addObjC(S, { type: "robot_fx", kind: "hit", x: hp[0], y: hp[1], at: Th, dir: -dir, size: hb, floor: by, sparks: 10, shards: 2 }, false, "front");
                if (!done.has("hit:" + g.a)) { done.add("hit:" + g.a); B.do = [...(B.do || []), { t: Th, hit: { kind: "bullet", weight: "light", pt: g.pt || "head", down: false, stop: false, fx: false, dir, ...(isMachine(B) ? { impact: false } : {}), ...(sp.hitStep || {}) } }].sort((a, b) => a.t - b.t); }
                continue;
              }
              g.mi = sp.miss ?? o.miss ?? 18; g.mx = ((hash(String(r.t)) % 21) - 10);
            } else if (g.obj) {
              const D2 = byId.get(g.obj); if (D2 && isSp(D2) && o.kill !== false && !done.has("o:" + g.obj) && D2.shot == null && D2._shotAuto == null) { done.add("o:" + g.obj); HID(D2, "_shotAuto", r.t + 0.06); HID(D2, "_dth", undefined); HID(D2, "_fp", null); }
            } else if (g.p && o.spurts !== false) addObjC(S, { type: "bullet_hit", x: g.p[0], y: g.p[1], at: r.t + 0.06, kind: o.hitKind || "ground", size: o.hitSize }, false, "front");
          }
        }
        // 6) the cleave: ONE stroke through two or three — each named dead one is hit as the blade passes it (gap apart), each with its
        //    own kill fall; robots are cut (rcut, default waist). The stroke itself is an ordinary strike at its `target`.
        if (hasCleave) for (const A of S.list) {
          if (!(A.do || []).some((q) => q.strike && Array.isArray(q.strike.cleave) && q.strike.cleave.length)) continue;
          A.do = A.do.map((q0) => {
            const K = q0.strike; if (!K || !Array.isArray(K.cleave) || !K.cleave.length) return q0; const q = { ...q0 };
            const T = q.t, gap = K.cleaveGap ?? 0.05, kind = H.MATRIX && K.pose ? H.MATRIX.blowKind(K.pose) : "side", pool = FALL_C[kind] || FALL_C.side;
            const r0 = Math.floor(((hash(`${S.shot.id}|${A.key}|${Math.round(T * 1000)}|cleave`) % 1000) / 1000) * pool.length);
            const K2 = { vary: false, finisher: false, weight: "kill", pt: "head", ...K };
            const main = S.actors[K.target];
            if (K2.down === undefined && main && !isBotC(main)) K2.down = pool[r0 % pool.length];
            q.strike = K2;
            const used = new Set([K2.down]);
            K.cleave.forEach((key, i) => {
              const B = S.actors[key]; if (!B || B === A) return;
              let fst = pool[(r0 + 1 + i) % pool.length]; for (let j = 0; used.has(fst) && j < pool.length; j++) fst = pool[(r0 + 2 + i + j) % pool.length]; used.add(fst);
              const Tb = T + (i + 1) * gap, dir = Math.sign(posBefore(B, Tb)[0] - posBefore(A, Tb)[0]) || faceBefore(A, T);
              const hit = { kind: "melee", weight: "kill", pt: "head", down: fst, dir, by: A.key, cleave: true, ...(K.tempo ? { tempo: K.tempo } : {}), ...(isBotC(B) ? { rcut: (Array.isArray(K.cleaveCut) ? K.cleaveCut[i] : K.cleaveCut) || ["chest", "waist", "head"][(i + (K.cut === "chest" ? 1 : 0)) % 3], down: undefined } : {}) };
              B.do = [...(B.do || []), { t: Tb, hit }].sort((a, b) => a.t - b.t);
            });
            return q;
          });
        }
      }
      HOOKS.onMount("sp01_c", { pre: preC });
    }
  }
  // ---- H2-SP01 engine pass C END (stage)
  // ---- H2-SP01 engine pass D (looks, GP-Altron screens, the time ring, 2026-11-19) — guide/set-pieces.md "H2-SP01 looks, screens and the
  // time ring (engine pass D)". OPT-IN: a shot changes only with stage.look "glitch" | "memory_glitch" | "prologue" | "grey" (or the fields
  // stage.glitch / stage.grey / stage.fadeBlack), the screen / tablet_ui app "altron", the cams field `archive`, the objects altron_kiosk /
  // time_ring, or a machine (BODY security_robot / machine_shell, an sp01 drone, robot / drone wrecks) under look "thermal".
  //   Looks: a frame-fixed overlay (HTML + svg) on the shot's host + a CSS grade on the camera; the glitch tears through an SVG filter on
  //   the host (horizontal bands shifted sideways by a y-only noise, RGB split), freezes / stutters hold the STAGE clock (the whole picture
  //   holds), `lost` = the picture collapses to a line, a dot, black. Everything is a pure function of the shot time (seeded by the shot id).
  let H2_SP01D = null;
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const SHD = (H.SP01 && H.SP01.SH) || { fill: "#eef3f6", seam: "#7fd3ff", glow: "#9fe6ff", ring: "#2f9fd6" };
    const INKD = "#141414", MONOD = "IBM Plex Mono, Consolas, monospace";
    const sid = (s) => String(s).replace(/[^a-zA-Z0-9_-]/g, "");
    const HIDD = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const segD = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a), 0, 1);
    const stepKD = (k, t, d0) => { if (k == null) return d0; if (!Array.isArray(k)) return k; let v = d0; for (const q of k) if (t >= q[0]) v = q[1]; return v; };
    const isHtml = (n) => { try { return !!(n && n.namespaceURI === "http://www.w3.org/1999/xhtml" && typeof document !== "undefined" && document.createElement); } catch (e) { return false; } };
    const divD = (parent, css, cls) => { const d = document.createElement("div"); d.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;" + css); if (cls) d.className = cls; parent.appendChild(d); return d; };
    const LOOKS = new Set(["glitch", "memory_glitch", "prologue", "grey"]);
    const want = (st) => !!st && (LOOKS.has(st.look) || !!st.glitch || !!st.grey || !!st.fadeBlack);
    // ---------------------------------------------------------------- the look's settings
    const GL = {
      glitch: { amount: 1, base: 0.1, tears: 2.4, freeze: 1.1, split: 4, noise: 0.55, scan: 0.12, flicker: 0.5, blocks: 1, color: 1, grade: "cold", tearPx: 120 },
      memory_glitch: { amount: 0.4, base: 0, tears: 0.55, freeze: 0.22, split: 1.6, noise: 0.3, scan: 0.06, flicker: 0.12, blocks: 0.25, color: 0.4, grade: "memory", tearPx: 60 },
      custom: { amount: 0.6, base: 0.04, tears: 1.2, freeze: 0.5, split: 3, noise: 0.45, scan: 0.1, flicker: 0.3, blocks: 0.6, color: 0.7, grade: null, tearPx: 90 },
    };
    function conf(st) {
      const L = st.look;
      const g0 = L === "glitch" ? GL.glitch : L === "memory_glitch" ? GL.memory_glitch : null;
      const gl = st.glitch ? { ...(g0 || GL.custom), ...(st.glitch === true ? {} : st.glitch) } : g0 ? { ...g0 } : null;
      let grade = null;
      if (L === "prologue") grade = { kind: "prologue", ...(st.prologue || {}) };
      else if (L === "grey" || st.grey) grade = { kind: "grey", ...(st.grey && typeof st.grey === "object" ? st.grey : {}) };
      else if (gl && gl.grade) grade = { kind: gl.grade };
      return { gl, grade, fade: Array.isArray(st.fadeBlack) ? st.fadeBlack : null };
    }
    // the glitch schedule (bursts of tearing, frozen frames, stutter) decided once per shot
    function schedule(S, gl) {
      const r = rng(hash("sp01D:" + seedId(S.shot) + ":" + (gl.seed ?? 0))), D = Math.max(0.5, S.shotDur || 4), A = gl.amount ?? 1;
      const bursts = (gl.bursts || []).map(([a, d, k]) => ({ a, d: d ?? 0.2, k: k ?? 1 }));
      if (gl.tears > 0) { let x = (0.05 + r() * 0.5) / gl.tears; while (x < D) { const d = 0.05 + r() * (0.12 + 0.14 * A); bursts.push({ a: x, d, k: 0.45 + 0.55 * r(), f: 0.004 + r() * 0.02 }); x += d + (0.12 + r() * 1.6) / gl.tears; } }
      const holds = (gl.holds || []).map(([a, d]) => [a, d ?? 0.2]);
      if (gl.freeze > 0) { let x = (0.2 + r() * 0.7) / gl.freeze; while (x < D) { const d = (0.07 + r() * 0.2) * (0.6 + 0.6 * A); holds.push([x, d]); x += d + (0.25 + r() * 1.5) / gl.freeze; } }
      const stut = (gl.stutter || []).map(([a, b, fps]) => [a, b, fps || 10]);
      const lost = gl.lost == null ? null : typeof gl.lost === "number" ? { at: gl.lost } : { ...gl.lost };
      if (lost) { bursts.push({ a: lost.at, d: 0.3, k: 1.25, f: 0.012 }); holds.push([lost.at + 0.06, 0.14]); }
      for (const b of bursts) if (b.f == null) b.f = 0.006 + r() * 0.016;
      return { bursts, holds, stut, lost };
    }
    function heldT(D, t) {
      if (D.lost && t >= D.lost.at + 0.28) return D.lost.at + 0.06;
      for (const [a, d] of D.holds) if (t >= a && t < a + d) return a;
      for (const [a, b, fps] of D.stut) if (t >= a && t < b) return a + Math.floor((t - a) * fps + 1e-6) / fps;
      return t;
    }
    // ---------------------------------------------------------------- mount: the overlay + the filters
    function mountD(S, C) {
      const host = S.cam && S.cam.parentNode; if (!isHtml(host)) return; // nested feeds / validator: only the clock is held
      const st = S.shot.stage, id = sid(S.shot.id) + "D" + Math.floor(rng(hash("sp01Dm" + S.shot.id))() * 1e6), O = { host, id };
      S._Dd = O;
      // the grade: a CSS filter on the camera (plate + figures + effects) + blend layers over it
      const G = C.grade, cam = S.cam;
      if (G && G.kind === "cold") { cam.style.filter = "grayscale(0.55) saturate(0.7) brightness(1.1) contrast(1.12)"; O.tint = divD(host, "background:#cfeaff;mix-blend-mode:color;opacity:0.22;"); O.edge = divD(host, "box-shadow:inset 0 0 300px 70px rgba(236,246,255,0.55), inset 0 0 120px 10px rgba(10,16,22,0.35);"); }
      if (G && G.kind === "memory") { cam.style.filter = st.memoryFilter || "saturate(0.22) brightness(1.06) contrast(0.95)"; O.tint = divD(host, "background:#bcdcff;mix-blend-mode:color;opacity:0.26;"); O.edge = divD(host, "box-shadow:inset 0 0 260px 80px rgba(214,232,248,0.62), inset 0 0 0 12px rgba(228,241,252,0.78), inset 0 0 0 15px rgba(127,211,255,0.35);"); }
      if (G && G.kind === "prologue") {
        cam.style.filter = `saturate(${G.sat ?? 0.42}) brightness(${G.bright ?? 0.78}) contrast(1.12)`;
        O.tint = divD(host, `background:${G.tint || "#6c8094"};mix-blend-mode:color;opacity:${G.tintAlpha ?? 0.34};`);
        O.cool = divD(host, "background:#1a2733;mix-blend-mode:lighten;opacity:0.35;"); // cold lifted shadows (ash-grey)
        O.edge = divD(host, `background:radial-gradient(ellipse 72% 70% at 50% 48%, rgba(0,0,0,0) 44%, rgba(5,8,11,${G.vignette ?? 0.72}) 100%);`);
      }
      if (G && G.kind === "grey") {
        O.greyLift = divD(host, `background:rgb(${Math.round(255 * (G.lift ?? 0.12))},${Math.round(255 * (G.lift ?? 0.12))},${Math.round(255 * (G.lift ?? 0.12))});mix-blend-mode:lighten;opacity:0;`);
        O.edge = divD(host, "background:radial-gradient(ellipse 75% 75% at 50% 50%, rgba(0,0,0,0) 55%, rgba(8,8,8,0.42) 100%);opacity:0;");
        O.cam0 = cam.style.filter || "";
      }
      // the svg overlay: grain, scanlines, colour tear bands, blocks, flicker, the lost line, black bars, fade
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 1920 1080"); svg.setAttribute("width", "1920"); svg.setAttribute("height", "1080");
      svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden");
      host.appendChild(svg); O.svg = svg;
      const defs = el("defs", {}, svg), gl = C.gl;
      if (gl) {
        // the tear filter on the host: y-only noise → discrete bands → sideways displacement → RGB split
        const f = el("filter", { id: id + "tear", x: "-4%", y: "0%", width: "108%", height: "100%", "color-interpolation-filters": "sRGB" }, defs);
        O.turb = el("feTurbulence", { type: "fractalNoise", baseFrequency: "0 0.01", numOctaves: 1, seed: 1, result: "n" }, f);
        const ct = el("feComponentTransfer", { in: "n", result: "b" }, f);
        O.fr = el("feFuncR", { type: "discrete", tableValues: "0.5" }, ct); el("feFuncG", { type: "discrete", tableValues: "0.5" }, ct); el("feFuncB", { type: "discrete", tableValues: "0.5" }, ct); el("feFuncA", { type: "discrete", tableValues: "1" }, ct);
        O.disp = el("feDisplacementMap", { in: "SourceGraphic", in2: "b", scale: 0, xChannelSelector: "R", yChannelSelector: "G", result: "d" }, f);
        el("feColorMatrix", { in: "d", type: "matrix", values: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0", result: "r" }, f);
        O.offR = el("feOffset", { in: "r", dx: 0, dy: 0, result: "ro" }, f);
        el("feColorMatrix", { in: "d", type: "matrix", values: "0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0", result: "gb" }, f);
        O.offB = el("feOffset", { in: "gb", dx: 0, dy: 0, result: "go" }, f);
        el("feBlend", { in: "ro", in2: "go", mode: "screen" }, f);
        O.host0 = host.style.filter || "";
        O.D = schedule(S, gl);
      }
      if (gl || (G && G.kind === "grey" && G.noise)) {
        const gf = el("filter", { id: id + "gr", x: 0, y: 0, width: "100%", height: "100%" }, defs);
        O.gturb = el("feTurbulence", { type: "fractalNoise", baseFrequency: 0.85, numOctaves: 1, seed: 1, result: "n" }, gf);
        el("feColorMatrix", { in: "n", type: "matrix", values: "0 0 0 0 0.92  0 0 0 0 0.95  0 0 0 0 1  0 0 0 2.8 -1.45" }, gf);
        O.grain = el("rect", { x: 0, y: 0, width: 1920, height: 1080, filter: `url(#${id}gr)`, opacity: 0 }, svg);
      }
      if (gl && gl.scan > 0) { let d = ""; for (let y = 0; y < 1080; y += 4) d += `M0,${y}h1920v1.6h-1920z`; O.scan = el("path", { d, fill: "#000", opacity: f3(gl.scan) }, svg); }
      if (gl) {
        O.bands = Array.from({ length: 4 }, () => el("rect", { x: 0, width: 1920, fill: "#7fe9ff", opacity: 0, style: "mix-blend-mode:screen" }, svg));
        O.blocks = Array.from({ length: 12 }, () => el("rect", { opacity: 0 }, svg));
        O.white = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#f4fbff", opacity: 0 }, svg);
        O.dim = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#000", opacity: 0 }, svg);
      }
      if (G && G.kind === "prologue" && ((G.dust ?? 18) > 0 || G.ash > 0)) {
        const r = rng(hash("sp01Dash" + S.shot.id)), n = (G.dust ?? 18) + (G.ash || 0);
        O.motes = Array.from({ length: n }, (_, i) => { const ash = i >= (G.dust ?? 18); return { ash, x0: r() * 1920, y0: r() * 1120, sp: ash ? 30 + r() * 50 : 6 + r() * 12, sw: 8 + r() * 26, ph: r() * 6.28, r: ash ? 1.6 + r() * 2.6 : 1 + r() * 1.8, e: el("circle", { r: 1, fill: ash ? "#cdd2d6" : "#e8edf0", opacity: f3(ash ? 0.35 + r() * 0.35 : 0.12 + r() * 0.22) }, svg) }; });
      }
      if (gl && gl.lost != null) {
        const sf = el("filter", { id: id + "sn", x: 0, y: 0, width: "100%", height: "100%" }, defs);
        O.sturb = el("feTurbulence", { type: "fractalNoise", baseFrequency: "0.9 0.35", numOctaves: 2, seed: 1, result: "n" }, sf);
        el("feColorMatrix", { in: "n", type: "matrix", values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0 1", result: "a" }, sf);
        el("feColorMatrix", { in: "n", type: "saturate", values: "0", result: "g" }, sf);
        el("feComponentTransfer", { in: "g" }, sf).append(el("feFuncR", { type: "linear", slope: 2.6, intercept: -0.8 }), el("feFuncG", { type: "linear", slope: 2.6, intercept: -0.8 }), el("feFuncB", { type: "linear", slope: 2.7, intercept: -0.75 }));
        O.snow = el("rect", { x: 0, y: 0, width: 1920, height: 1080, filter: `url(#${id}sn)`, opacity: 0 }, svg);
        O.barT = el("rect", { x: 0, y: 0, width: 1920, height: 0, fill: "#000" }, svg); O.barB = el("rect", { x: 0, y: 1080, width: 1920, height: 0, fill: "#000" }, svg);
        O.black = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#000", opacity: 0 }, svg);
        const lf = el("filter", { id: id + "lg", x: "-20%", y: "-800%", width: "140%", height: "1700%" }, defs); el("feGaussianBlur", { stdDeviation: 7 }, lf);
        O.lineG = el("rect", { x: 0, y: 534, width: 1920, height: 12, fill: SHD.glow, opacity: 0, filter: `url(#${id}lg)` }, svg);
        O.line = el("rect", { x: 0, y: 538, width: 1920, height: 4, fill: "#ffffff", opacity: 0 }, svg);
      }
      if (C.fade || (G && G.kind === "grey" && G.blink)) O.fade = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#000", opacity: 0 }, svg);
    }
    // ---------------------------------------------------------------- per frame
    function applyD(S, C, t) {
      const O = S._Dd; if (!O) return;
      const gl = C.gl, G = C.grade, f = Math.floor(t * 30 + 1e-6), rr = rng(hash(O.id + ":" + f));
      let K = 0, burst = null;
      if (gl) {
        for (const b of O.D.bursts) if (t >= b.a && t < b.a + b.d) { const k = b.k * (0.55 + 0.45 * rr()); if (k > K) { K = k; burst = b; } }
        K = Math.min(1.3, K * (gl.amount ?? 1) + (gl.base || 0) * (0.5 + 0.5 * rr()));
      }
      const L = gl && O.D.lost, la = L ? t - L.at : -1;
      const coll = L && la >= 0.28 ? (la < 0.46 ? 1 - EASE.in(segD(la, 0.28, 0.46)) * 0.994 : 0.006) : 1; // picture height left (1 = whole)
      const gone = L && la >= 0.46;
      if (gl) {
        // the tear + split filter on the host
        const tear = coll < 1 ? 0 : K, split = coll < 1 ? 0 : (gl.split || 0) * (1 + 3 * K);
        if (tear > 0.015 || split > 0.4) {
          const N = 20, m = Math.round(clamp(tear, 0, 1.3) * 6) + (tear > 0.015 ? 1 : 0), vals = Array(N).fill(0.5);
          for (let i = 0; i < m; i++) { const j = 4 + Math.floor(rr() * (N - 8)); vals[j] = 0.5 + (rr() < 0.5 ? -1 : 1) * (0.18 + 0.32 * rr()); }
          O.fr.setAttribute("tableValues", vals.map((v) => v.toFixed(3)).join(" "));
          O.turb.setAttribute("seed", String(burst ? 1 + (f % 997) : 1 + (Math.floor(f / 5) % 997)));
          O.turb.setAttribute("baseFrequency", `0 ${(burst ? burst.f : 0.008).toFixed(4)}`);
          O.disp.setAttribute("scale", f1(tear * (gl.tearPx ?? 100)));
          O.offR.setAttribute("dx", f2(split)); O.offB.setAttribute("dx", f2(-split * 0.6)); O.offR.setAttribute("dy", f2(K > 0.6 ? (rr() - 0.5) * 3 : 0));
          O.host.style.filter = `${O.host0 ? O.host0 + " " : ""}url(#${O.id}tear)`;
        } else O.host.style.filter = O.host0;
        // grain, scanlines, colour tear bands, blocks, flicker
        if (O.grain) { O.gturb.setAttribute("seed", String(1 + (f % 991))); O.grain.setAttribute("opacity", f3(gone ? 0 : la >= 0 && la < 0.3 ? 0.9 : (gl.noise || 0) * (0.18 + 0.3 * K))); }
        if (O.scan) O.scan.setAttribute("opacity", f3(gone || coll < 1 ? 0 : gl.scan));
        O.bands.forEach((b, i) => { const on = K > 0.3 && coll >= 1 && rr() < 0.75 * (gl.color ?? 1); b.setAttribute("opacity", on ? f3((0.12 + 0.3 * rr()) * Math.min(1, K)) : 0); if (on) { b.setAttribute("y", f1(rr() * 1080)); b.setAttribute("height", f1(2 + rr() * 16)); b.setAttribute("fill", ["#7fe9ff", "#ff5ad1", "#9fe6ff", "#ffffff"][i % 4]); } });
        const nb = coll < 1 ? 0 : Math.round(K * (gl.blocks ?? 1) * 8);
        O.blocks.forEach((b, i) => { if (i >= nb) { b.setAttribute("opacity", 0); return; } const w = 30 + rr() * 360, h = 4 + rr() * 24; b.setAttribute("x", f1(rr() * (1920 - w))); b.setAttribute("y", f1(rr() * 1080)); b.setAttribute("width", f1(w)); b.setAttribute("height", f1(h)); b.setAttribute("fill", ["#9fe6ff", "#ff4fd8", "#ffffff", "#0b0f12", "#7fd3ff", "#d8f6ff"][Math.floor(rr() * 6)]); b.setAttribute("opacity", f3(0.35 + 0.5 * rr())); });
        const fl = gl.flicker || 0;
        O.white.setAttribute("opacity", f3(gone ? 0 : burst && f === Math.floor(burst.a * 30 + 1e-6) && K > 0.6 && rr() < 0.6 * fl + 0.2 ? 0.25 + 0.35 * rr() : la >= 0.28 && la < 0.46 ? 0.35 : 0));
        O.dim.setAttribute("opacity", f3(gone ? 0 : rr() < fl * 0.18 ? 0.1 + 0.3 * rr() : 0));
        // signal lost: static burst → collapse to a line → the line to a dot → black
        if (O.black) {
          const band = 540 * coll;
          O.barT.setAttribute("height", f1(coll < 1 ? 540 - band : 0)); O.barB.setAttribute("y", f1(540 + band)); O.barB.setAttribute("height", f1(coll < 1 ? 540 - band + 2 : 0));
          const w = la < 0.46 ? 1920 : 1920 * Math.pow(1 - EASE.in(segD(la, 0.46, 0.7)), 1.6) + 6, lo = la < 0.36 ? 0 : la < 0.7 ? 1 : 1 - segD(la, 0.7, 0.9);
          for (const e of [O.line, O.lineG]) { e.setAttribute("x", f1(960 - w / 2)); e.setAttribute("width", f1(w)); e.setAttribute("opacity", f3(lo)); }
          O.black.setAttribute("opacity", gone ? 1 : 0);
          const sn = la >= 0 && la < 0.3 ? (la < 0.04 ? 0.5 : 0.62 + 0.25 * rr()) : 0; O.snow.setAttribute("opacity", f3(sn)); if (sn > 0) O.sturb.setAttribute("seed", String(1 + (f % 997)));
          if (coll < 1 && S.cam && S.cam.style && S.cam.style.transform) S.cam.style.transform = `translate(0px, ${f2(540 * (1 - coll))}px) scale(1, ${coll.toFixed(4)}) ${S.cam.style.transform}`;
        }
      }
      if (O.motes) for (const m of O.motes) { const y = m.ash ? (m.y0 + m.sp * t) % 1120 - 20 : (((m.y0 - m.sp * t) % 1120) + 1120) % 1120 - 20, x = m.x0 + m.sw * Math.sin(t * (m.ash ? 0.9 : 0.4) + m.ph); m.e.setAttribute("cx", f1(x)); m.e.setAttribute("cy", f1(y)); m.e.setAttribute("r", f1(m.r)); }
      if (G && G.kind === "grey") {
        const a = G.at ?? 0, d = G.dur ?? 0, k = d > 0 ? smooth(segD(t, a, a + d)) : t >= a ? 1 : 0;
        try { S.cam.style.filter = k > 0.001 ? `${O.cam0 ? O.cam0 + " " : ""}grayscale(${f3(k)}) contrast(${f3(1 - 0.1 * k)}) brightness(${f3(1 - 0.03 * k)})` : O.cam0; } catch (e) { /* */ }
        O.greyLift.style.opacity = f3(k); O.edge.style.opacity = f3(k);
        if (O.grain) { O.gturb.setAttribute("seed", String(1 + (f % 991))); O.grain.setAttribute("opacity", f3(k * 0.14 * G.noise)); }
      }
      if (O.fade) {
        let v = C.fade ? clamp(keyAt(C.fade, t, 0), 0, 1) : 0;
        if (G && G.kind === "grey" && G.blink) { const b = typeof G.blink === "number" ? G.blink : G.at ?? 0; if (t >= b && t < b + 0.1) v = Math.max(v, 0.85); else if (t >= b + 0.1 && t < b + 0.2) v = Math.max(v, 0.3); }
        O.fade.setAttribute("opacity", f3(v));
      }
    }
    function render(S, t, gt) {
      const st = S.shot.stage;
      if (!S._Dm) { S._Dm = true; S._Dc = conf(st); try { mountD(S, S._Dc); } catch (e) { S._Dd = null; } if (S._Dc.gl && !S._Dd) S._Dsch = schedule(S, S._Dc.gl); }
      const C = S._Dc, D = (S._Dd && S._Dd.D) || S._Dsch;
      const tt = C.gl && D ? heldT(D, t) : t;
      S._Din = true;
      try { renderShot(S, tt, gt == null ? gt : gt - (t - tt)); } finally { S._Din = false; }
      try { applyD(S, C, t); } catch (e) { /* validator DOM */ }
    }

    // ---------------------------------------------------------------- GP-Altron: the white ring on a screen (app "altron")
    // { app: "altron", at? (power on: a white flash, the ring opens), field?: "white" | "dark", text?: "WELCOME. YOU ARE ON TIME." |
    //   [[t, "text"], …] ("\n" = a line break), textAt?, cps? (22 letters / s), talk?: [[t0, t1], …] (the ring pulses with the voice),
    //   spin? (deg / s, 16), size? (1), crack?: t | { at, x?, y? (0..1 of the screen) } (a fist: cracks, white flash, flicker, dark),
    //   phases?: [[t, "off" | "on" | "glitch" | "dead"], …] }
    const APPS = OBJ.__tabApps || (Object.defineProperty(OBJ, "__tabApps", { value: {}, enumerable: false }), OBJ.__tabApps);
    const talkEnv = (o, t) => {
      let e = 0;
      for (const [a, b] of o.talk || []) if (t >= a && t < b) { const syl = rng(hash("alt" + Math.floor(t * 9)))(); e = Math.max(e, Math.min(1, (b - t) / 0.08, (t - a) / 0.08) * (0.45 + 0.55 * Math.abs(Math.sin(t * 19.5 + syl * 2)) * (0.55 + 0.45 * syl))); }
      return e;
    };
    const crackOf = (o) => (o.crack == null ? null : typeof o.crack === "number" ? { at: o.crack } : o.crack);
    function altState(o, t) {
      const at = o.power ?? o.at ?? 0, ck = crackOf(o);
      let ph = t < at ? "off" : "on";
      for (const [pt, p] of o.phases || []) if (t >= pt) ph = p;
      if (ck && t >= ck.at) ph = t < ck.at + 0.55 ? "crack" : "dead";
      const env = ph === "on" || ph === "glitch" ? talkEnv(o, t) : 0;
      return { ph, env, on: ph === "on" || ph === "glitch" || ph === "crack", k: smooth(segD(t, at, at + 0.5)), ck };
    }
    function splitText(s, max = 22) { s = String(s || ""); if (s.includes("\n")) return s.split("\n").slice(0, 3); if (s.length <= max) return [s]; const mid = s.length / 2; let best = -1; for (let i = 0; i < s.length; i++) if (s[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i; const dot = s.indexOf(". "); if (dot > 4 && dot < s.length - 5 && Math.abs(dot + 1 - mid) < s.length * 0.3) best = dot + 1; return best < 0 ? [s] : [s.slice(0, best).trim(), s.slice(best + 1).trim()]; }
    APPS.altron = {
      make(G, W, H, o, id) {
        const E = { W, H, id: sid(id) + "al" }, dark = o.field === "dark", hasText = o.text != null;
        const defs = el("defs", {}, G);
        const rg = el("radialGradient", { id: E.id + "bg", cx: "50%", cy: hasText ? "40%" : "50%", r: "75%" }, defs);
        (dark ? [[0, "#16222c"], [0.55, "#0b1218"], [1, "#05080b"]] : [[0, "#e6edf1"], [0.5, "#cdd7de"], [1, "#94a4b0"]]).forEach(([of, c]) => el("stop", { offset: of, "stop-color": c }, rg));
        const bl = el("filter", { id: E.id + "bl", x: "-60%", y: "-60%", width: "220%", height: "220%" }, defs);
        E.blur = el("feGaussianBlur", { stdDeviation: 10 }, bl);
        el("rect", { x: 0, y: 0, width: W, height: H, fill: `url(#${E.id}bg)` }, G);
        const big = !!o.big; E.big = big; E.cx = W / 2; E.cy = hasText ? H * (big ? 0.33 : 0.4) : H * 0.5; E.R = Math.min(W, H) * (hasText ? (big ? 0.17 : 0.22) : 0.27) * (o.size ?? 1);
        E.all = el("g", {}, G);
        const R = E.R;
        E.blur.setAttribute("stdDeviation", f1(R * 0.16));
        E.halo = el("circle", { cx: E.cx, cy: E.cy, r: R, fill: "none", stroke: dark ? "#d8f4ff" : "#c9f0ff", "stroke-width": f1(R * 0.34), filter: `url(#${E.id}bl)`, opacity: 0.7 }, E.all);
        E.core = el("circle", { cx: E.cx, cy: E.cy, r: f1(R * 0.82), fill: "#ffffff", opacity: dark ? 0.04 : 0.35 }, E.all);
        E.rip = [0, 1, 2].map(() => el("circle", { cx: E.cx, cy: E.cy, r: R, fill: "none", stroke: dark ? "#ffffff" : "#8fd9f5", "stroke-width": f1(Math.max(1.5, R * 0.03)), opacity: 0 }, E.all));
        E.ticks = el("circle", { cx: E.cx, cy: E.cy, r: f1(R * 1.34), fill: "none", stroke: dark ? "#6f8c9c" : "#93b3c3", "stroke-width": f1(Math.max(1.2, R * 0.035)), "stroke-dasharray": `${f1(R * 0.02)} ${f1(R * 0.12)}`, opacity: 0.8 }, E.all);
        E.arcs = el("circle", { cx: E.cx, cy: E.cy, r: f1(R * 1.17), fill: "none", stroke: dark ? "#cfefff" : "#a9dcef", "stroke-width": f1(Math.max(1.5, R * 0.05)), "stroke-linecap": "round", "stroke-dasharray": `${f1(R * 1.3)} ${f1(R * 1.15)} ${f1(R * 0.5)} ${f1(R * 2.4)}`, opacity: 0.85 }, E.all);
        E.edgeO = el("circle", { cx: E.cx, cy: E.cy, r: f1(R * 1.09), fill: "none", stroke: dark ? "#2f9fd6" : SHD.seam, "stroke-width": f1(Math.max(1, R * 0.022)), opacity: 0.9 }, E.all);
        E.edgeI = el("circle", { cx: E.cx, cy: E.cy, r: f1(R * 0.91), fill: "none", stroke: dark ? "#2f9fd6" : SHD.seam, "stroke-width": f1(Math.max(1, R * 0.022)), opacity: 0.9 }, E.all);
        const C2 = 2 * Math.PI * R;
        E.splitR = el("circle", { cx: E.cx, cy: E.cy, r: R, fill: "none", stroke: "#ff4a6a", "stroke-width": f1(R * 0.15), opacity: 0 }, E.all);
        E.splitB = el("circle", { cx: E.cx, cy: E.cy, r: R, fill: "none", stroke: "#4ae6ff", "stroke-width": f1(R * 0.15), opacity: 0 }, E.all);
        E.ring = el("circle", { cx: E.cx, cy: E.cy, r: R, fill: "none", stroke: "#ffffff", "stroke-width": f1(R * 0.15), "stroke-dasharray": `${f1(C2 * 0.47)} ${f1(C2 * 0.03)}`, transform: `rotate(0 ${f1(E.cx)} ${f1(E.cy)})` }, E.all);
        E.dot = el("circle", { r: f1(R * 0.07), fill: "#ffffff", opacity: 0.95 }, E.all);
        E.dotG = el("circle", { r: f1(R * 0.16), fill: dark ? "#ffffff" : SHD.glow, opacity: 0.5, filter: `url(#${E.id}bl)` }, E.all);
        // the words under the ring (typed in, a blinking block cursor)
        E.lines = []; E.textY = E.cy + R * (big ? 1.62 : 1.72);
        const fsz = H * (W / H > 1.3 ? (big ? 0.13 : 0.09) : big ? 0.075 : 0.06) * (o.textSize ?? 1);
        E.fs = fsz;
        for (let i = 0; i < 3; i++) E.lines.push(el("text", { x: 0, y: 0, "font-family": MONOD, "font-weight": 700, "font-size": f1(fsz), fill: dark ? "#eef6fb" : "#1b2731", "letter-spacing": "0.04em" }, E.all));
        E.cur = el("rect", { width: f1(fsz * 0.55), height: f1(fsz * 0.9), fill: dark ? "#eef6fb" : "#1b2731", opacity: 0 }, E.all);
        // glitch bars, the crack, the dark glass, the white flash
        E.gbars = Array.from({ length: 5 }, (_, i) => el("rect", { x: 0, width: W, fill: ["#ffffff", "#7fe9ff", "#0b0f12", "#ff5ad1", "#dfe8ee"][i], opacity: 0 }, G));
        E.dark = el("rect", { x: 0, y: 0, width: W, height: H, fill: "#06090c", opacity: 1 }, G);
        E.glint = el("path", { d: `M${f1(W * 0.62)},0 L${f1(W * 0.78)},0 L${f1(W * 0.42)},${f1(H)} L${f1(W * 0.26)},${f1(H)} Z`, fill: "#ffffff", opacity: 0.05 }, G);
        const ck = crackOf(o);
        if (ck) {
          const cx = W * (ck.x ?? 0.46), cy = H * (ck.y ?? 0.42), r = rng(hash("altcrack" + id)), D2 = Math.max(W, H);
          let d = "";
          for (let k = 0; k < 11; k++) { let a = (k / 11) * 6.283 + r() * 0.4, x = cx, y = cy; d += `M${f1(x)},${f1(y)} `; const n = 3 + Math.floor(r() * 3); for (let j = 0; j < n; j++) { const L = (0.06 + r() * 0.16) * D2; a += (r() - 0.5) * 0.6; x += Math.cos(a) * L; y += Math.sin(a) * L; d += `L${f1(x)},${f1(y)} `; if (r() < 0.35) { const a2 = a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), L2 = L * (0.3 + r() * 0.4); d += `M${f1(x)},${f1(y)} L${f1(x + Math.cos(a2) * L2)},${f1(y + Math.sin(a2) * L2)} M${f1(x)},${f1(y)} `; } } }
          for (const rad of [0.05, 0.1, 0.17]) { const rr2 = rad * D2; let a0 = r() * 6.283; for (let q = 0; q < 5; q++) { const a1 = a0 + 0.45 + r() * 0.5; d += `M${f1(cx + Math.cos(a0) * rr2)},${f1(cy + Math.sin(a0) * rr2)} L${f1(cx + Math.cos(a1) * rr2 * (0.9 + r() * 0.2))},${f1(cy + Math.sin(a1) * rr2 * (0.9 + r() * 0.2))} `; a0 = a1 + 0.3 + r() * 0.5; } }
          E.crackU = el("path", { d, fill: "none", stroke: "#1a2229", "stroke-width": f1(Math.max(2, W * 0.008)), "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, G);
          E.crack = el("path", { d, fill: "none", stroke: "#f2f8fb", "stroke-width": f1(Math.max(1, W * 0.0035)), "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0, "stroke-dasharray": "4000", "stroke-dashoffset": "4000" }, G);
          E.crackU.setAttribute("stroke-dasharray", "4000"); E.crackU.setAttribute("stroke-dashoffset", "4000");
          E.hole = el("circle", { cx: f1(cx), cy: f1(cy), r: f1(D2 * 0.03), fill: "#0b0f12", stroke: "#e6eef2", "stroke-width": f1(Math.max(1, W * 0.004)), opacity: 0 }, G);
          E.stuck = el("rect", { x: 0, y: f1(H * (0.25 + r() * 0.5)), width: W, height: f1(Math.max(1.5, H * 0.008)), fill: "#56e0ff", opacity: 0 }, G);
        }
        E.flash = el("rect", { x: 0, y: 0, width: W, height: H, fill: "#ffffff", opacity: 0 }, G);
        return E;
      },
      draw(E, o, t, on) {
        const s = altState(o, t), R0 = E.R, dark = o.field === "dark";
        const at = o.power ?? o.at ?? 0, ck = s.ck;
        const live = s.ph === "on" || s.ph === "glitch" || (s.ph === "crack" && t < ck.at + 0.06);
        // power on: flash white, the ring grows open
        const pop = EASE.out(segD(t, at + 0.08, at + 0.6)), env = s.env, breathe = 0.5 + 0.5 * Math.sin(t * 2.0);
        const R = R0 * (0.72 + 0.28 * pop) * (1 + 0.04 * env);
        let flick = 1;
        if (s.ph === "crack") { const u = t - ck.at, pat = [1, 0.25, 1, 0.1, 0.8, 0.05, 0.5, 0, 0.35, 0, 0.15, 0, 0, 0, 0, 0, 0]; flick = pat[Math.min(pat.length - 1, Math.floor(u * 30))]; }
        if (s.ph === "glitch") flick = rng(hash(E.id + Math.floor(t * 30)))() < 0.3 ? 0.35 : 1;
        E.all.setAttribute("opacity", f3(s.on ? pop * flick : 0));
        const sp = (o.spin ?? 16) * t;
        E.ring.setAttribute("r", f1(R)); E.ring.setAttribute("stroke-width", f1(R0 * 0.15 * (1 + 0.3 * env))); E.ring.setAttribute("transform", `rotate(${f1(sp)} ${f1(E.cx)} ${f1(E.cy)})`);
        E.halo.setAttribute("r", f1(R)); E.halo.setAttribute("opacity", f3(clamp(0.45 + 0.12 * breathe + 0.5 * env, 0, 1)));
        E.arcs.setAttribute("transform", `rotate(${f1(-sp * 0.7)} ${f1(E.cx)} ${f1(E.cy)})`); E.ticks.setAttribute("transform", `rotate(${f1(sp * 0.35)} ${f1(E.cx)} ${f1(E.cy)})`);
        E.edgeO.setAttribute("r", f1(R * 1.09)); E.edgeI.setAttribute("r", f1(R * 0.91));
        const da = (sp * 3.2 + 90) * D2R, dX = f1(E.cx + Math.cos(da) * R), dY = f1(E.cy + Math.sin(da) * R); for (const e of [E.dot, E.dotG]) { e.setAttribute("cx", dX); e.setAttribute("cy", dY); }
        E.rip.forEach((c, i) => { const u = ((t * 1.25 + i / 3) % 1); c.setAttribute("r", f1(R * (1.05 + 0.85 * u))); c.setAttribute("opacity", f3(env > 0.02 ? (1 - u) * 0.75 * Math.min(1, env * 1.6) : 0)); });
        const gs = s.ph === "glitch" ? (rng(hash(E.id + "g" + Math.floor(t * 30)))() - 0.5) * R0 * 0.25 : 0;
        for (const [e, sg] of [[E.splitR, 1], [E.splitB, -1]]) { e.setAttribute("r", f1(R)); e.setAttribute("cx", f1(E.cx + sg * (gs + (s.ph === "glitch" ? R0 * 0.05 : 0)))); e.setAttribute("opacity", s.ph === "glitch" ? 0.55 : 0); }
        // the words: [[t, text]] or one text from textAt
        const tl = Array.isArray(o.text) ? o.text.filter((q) => t >= q[0]).pop() : o.text != null && t >= (o.textAt ?? at + 0.9) ? [o.textAt ?? at + 0.9, o.text] : null;
        const shown = tl && live || (tl && s.ph === "crack") ? tl : null;
        const ls = shown ? splitText(shown[1], E.big ? 14 : 22) : [], n = shown ? Math.max(0, Math.floor((t - shown[0]) * (o.cps ?? 22))) : 0;
        const mx = Math.max(1, ...ls.map((x) => x.length)), fs = Math.min(E.fs, (E.W * 0.9) / (mx * 0.6)), lh = fs * 1.3, y0 = Math.min(E.textY, E.H - lh * ls.length - fs * 0.2) + fs * 0.35;
        let left = n, curX = 0, curY = 0, curOn = false;
        E.lines.forEach((e, i) => {
          const s1 = ls[i] || "", k = Math.max(0, Math.min(s1.length, left)); left -= s1.length;
          e.textContent = s1.slice(0, k); e.setAttribute("font-size", f1(fs));
          const x0 = E.W / 2 - (s1.length * 0.6 * fs) / 2; e.setAttribute("x", f1(x0)); e.setAttribute("y", f1(y0 + i * lh));
          if (s1 && k < s1.length && !curOn) { curOn = true; curX = x0 + k * 0.6 * fs; curY = y0 + i * lh; }
          if (s1 && i === ls.length - 1 && k >= s1.length && !curOn) { curOn = true; curX = x0 + k * 0.6 * fs + fs * 0.1; curY = y0 + i * lh; }
        });
        E.cur.setAttribute("x", f1(curX)); E.cur.setAttribute("y", f1(curY - fs * 0.78)); E.cur.setAttribute("width", f1(fs * 0.55)); E.cur.setAttribute("height", f1(fs * 0.9));
        E.cur.setAttribute("opacity", curOn && live && (n < mx * ls.length + 1 ? 1 : (t * 1.6) % 1 < 0.55 ? 1 : 0) ? 1 : 0);
        // glitch bars
        E.gbars.forEach((b, i) => { const r = rng(hash(E.id + "b" + i + Math.floor(t * 30))); const v = s.ph === "glitch" && r() < 0.6 || (s.ph === "crack" && t - ck.at < 0.3 && r() < 0.7); b.setAttribute("opacity", v ? f3(0.25 + 0.5 * r()) : 0); if (v) { b.setAttribute("y", f1(r() * E.H)); b.setAttribute("height", f1(2 + r() * E.H * 0.06)); } });
        // dark glass (off / dead), the crack, the flash
        E.dark.setAttribute("opacity", f3(s.ph === "off" ? 1 : s.ph === "dead" ? 0.97 : s.ph === "crack" ? 1 - flick * 0.8 : 1 - smooth(segD(t, at, at + 0.06))));
        E.glint.setAttribute("opacity", s.ph === "off" || s.ph === "dead" ? 0.06 : 0.02);
        if (E.crack) {
          const u = ck && t >= ck.at ? segD(t, ck.at, ck.at + 0.07) : 0, off = f1(4000 * (1 - u));
          E.crack.setAttribute("stroke-dashoffset", off); E.crackU.setAttribute("stroke-dashoffset", off);
          E.crack.setAttribute("opacity", u > 0 ? (s.ph === "dead" ? 0.55 : 0.95) : 0); E.crackU.setAttribute("opacity", u > 0 && !dark ? (s.ph === "dead" ? 0.15 : 0.7) : 0);
          E.hole.setAttribute("opacity", u > 0 ? 0.9 : 0); E.stuck.setAttribute("opacity", s.ph === "dead" ? 0.35 + 0.15 * Math.sin(t * 7) : 0);
        }
        const fon = t >= at && t < at + 0.32 ? (1 - segD(t, at + 0.06, at + 0.32)) * 0.9 : 0, fck = ck && t >= ck.at && t < ck.at + 0.12 ? 0.85 * (1 - segD(t, ck.at, ck.at + 0.12)) : 0;
        E.flash.setAttribute("opacity", f3(Math.max(fon, fck)));
        E.state = s;
      },
      // the light the screen throws (0..1) — the screen's halo, a kiosk's spill
      light(o, t) { const s = altState(o, t); if (s.ph === "off" || s.ph === "dead") return 0; if (s.ph === "crack") return t - s.ck.at < 0.3 ? 0.5 : 0; return s.k * (0.55 + 0.45 * s.env) * (o.field === "dark" ? 0.6 : 1); },
    };
    // screen { app: "altron" }: the halo round the screen pulses with the voice and dies with the screen (other screens untouched)
    if (OBJ.screen && !OBJ.screen.__d) {
      const sd0 = OBJ.screen.draw;
      OBJ.screen.draw = (E, o, t, on, S) => { sd0(E, o, t, on, S); if (o.app === "altron" && E && E.glow && o.glow !== false) E.glow.setAttribute("opacity", on ? f3(0.06 + 0.22 * APPS.altron.light(o, t)) : 0); };
      Object.defineProperty(OBJ.screen, "__d", { value: true, enumerable: false });
    }

    // ---------------------------------------------------------------- altron_kiosk: a white machine with GP-Altron's screen
    // { type: "altron_kiosk", kind: "pay" (car-park pay station, x, y = its foot) | "atm" (cash machine in a wall, x, y = the floor below it)
    //   | "post" (bus-stop info screen on a pole) | "doorbell" (a video doorbell, x, y = its centre), s?, face?, sign? (pay: the blue P),
    //   eye?: [[t0, t1]] (the lens glows: it is watching), shake?, + the app's fields (at, field, text, talk, spin, crack, phases) }
    const KIOSK = {
      pay: { scr: [-12.5, -84, 25, 17.5], h: 96 }, atm: { scr: [-11, -106, 22, 14.5], h: 120 }, post: { scr: [-9.5, -122, 19, 32], h: 128 }, doorbell: { scr: null, h: 8 },
    };
    const adoptD = (E, o, S) => { if (E._ad || !S) return; E._ad = true; if (o.layer === "back" || o.front) return; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; };
    OBJ.altron_kiosk = {
      make(g, o, id) {
        const S = o._stage, kind = KIOSK[o.kind] ? o.kind : "pay", K = KIOSK[kind], E = { kind, id: sid(id) + "ki" };
        E.G = el("g", {}, g); E.B = el("g", {}, E.G);
        const B = E.B, wf = SHD.fill, ink = { stroke: INKD, "stroke-width": 1.1, "stroke-linejoin": "round" };
        const defs = el("defs", {}, E.G), bl = el("filter", { id: E.id + "b", x: "-80%", y: "-80%", width: "260%", height: "260%" }, defs); el("feGaussianBlur", { stdDeviation: 2.2 }, bl);
        E.spill = el("ellipse", { cx: 0, cy: 0, rx: 46, ry: 9, fill: "#e8f8ff", opacity: 0, filter: `url(#${E.id}b)` }, B);
        if (kind === "pay") {
          el("path", { d: "M-18,0 L18,0 L19.5,-4 L-19.5,-4 Z", fill: "#3a4148", ...ink }, B); // plinth
          el("path", { d: "M17,-4 L21,-6 L21,-91 L17,-90 Z", fill: "#c7d1d8", ...ink }, B); // side face
          el("path", { d: "M-17,-4 L17,-4 L17,-90 Q17,-93 14,-93 L-14,-93 Q-17,-93 -17,-90 Z", fill: wf, ...ink }, B);
          el("path", { d: "M-19,-90 L19,-90 L22,-93 L22,-97 L-16,-97 L-19,-94 Z", fill: "#dfe6eb", ...ink }, B); // cap
          el("rect", { x: -14.5, y: -86, width: 29, height: 21.5, rx: 2, fill: "#2b3238", ...ink }, B); // screen bezel
          el("rect", { x: -9, y: -61, width: 18, height: 1.6, rx: 0.8, fill: "#1b2025" }, B); // card slot
          for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) el("rect", { x: -9 + j * 4.2, y: -56 + i * 3.6, width: 3.2, height: 2.6, rx: 0.5, fill: "#cfd8de", stroke: "#6b7780", "stroke-width": 0.4 }, B);
          for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) el("circle", { cx: 6 + j * 1.6, cy: -55 + i * 1.6, r: 0.45, fill: "#5d6870" }, B); // speaker
          el("rect", { x: -10, y: -36, width: 20, height: 4, rx: 1.4, fill: "#1b2025", ...ink }, B); // ticket slot
          el("rect", { x: -6, y: -24, width: 12, height: 7, rx: 1.2, fill: "#d6dee4", ...ink }, B); // coin cup
          el("path", { d: "M-17,-64 L17,-64", stroke: SHD.seam, "stroke-width": 0.8, opacity: 0.8 }, B);
          if (o.sign !== false) { el("path", { d: "M0,-97 L0,-104", stroke: "#3a4148", "stroke-width": 1.4 }, B); el("rect", { x: -5.5, y: -115, width: 11, height: 11, rx: 1.4, fill: "#1f5fae", ...ink }, B); const tx = el("text", { x: 0, y: -106.3, "text-anchor": "middle", "font-family": "Inter, Arial, sans-serif", "font-weight": 800, "font-size": 8.6, fill: "#ffffff" }, B); tx.textContent = "P"; }
          E.lens = [0, -88.3];
        } else if (kind === "atm") {
          el("rect", { x: -22, y: -126, width: 44, height: 70, rx: 1.5, fill: "#aab4bb", ...ink }, B); // steel fascia in the wall
          el("rect", { x: -19, y: -123, width: 38, height: 64, rx: 1, fill: "#c3ccd2", stroke: "#6b7780", "stroke-width": 0.6 }, B);
          el("path", { d: "M-15,-111 L15,-111 L17,-115 L-17,-115 Z", fill: "#8d979e", ...ink }, B); // hood
          el("rect", { x: -13, y: -108, width: 26, height: 18.5, rx: 1.5, fill: "#2b3238", ...ink }, B);
          for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) el("rect", { x: -9 + j * 4.2, y: -86 + i * 3.4, width: 3.2, height: 2.5, rx: 0.5, fill: "#e6ebee", stroke: "#6b7780", "stroke-width": 0.4 }, B);
          el("rect", { x: 7, y: -84, width: 8, height: 2, rx: 0.8, fill: "#1b2025" }, B); el("rect", { x: 6, y: -80, width: 10, height: 6, rx: 1, fill: "#2b8a3e", opacity: 0.0 }, B);
          el("rect", { x: -12, y: -68, width: 24, height: 2.2, rx: 1, fill: "#1b2025" }, B); // cash slot
          E.lens = [0, -117.5];
        } else if (kind === "post") {
          el("rect", { x: -1.8, y: -84, width: 3.6, height: 84, fill: "#3a4148", ...ink }, B);
          el("rect", { x: -4, y: -1.5, width: 8, height: 1.5, fill: "#2a3036" }, B);
          el("rect", { x: -12, y: -126, width: 24, height: 44, rx: 2, fill: "#2f363c", ...ink }, B);
          el("rect", { x: -11, y: -125, width: 22, height: 2.2, fill: SHD.fill, opacity: 0.6 }, B);
          E.lens = [0, -124.2];
        } else { // doorbell
          el("rect", { x: -3.2, y: -6.5, width: 6.4, height: 13, rx: 2.8, fill: "#2b3238", ...ink }, B);
          el("circle", { cx: 0, cy: 2.6, r: 1.9, fill: "#1b2025", stroke: "#8fa0aa", "stroke-width": 0.5 }, B);
          E.lens = [0, -2.8];
          E.bellRing = el("circle", { cx: 0, cy: 2.6, r: 2.25, fill: "none", stroke: "#ffffff", "stroke-width": 0.9, opacity: 0 }, B);
          E.bellGlow = el("circle", { cx: 0, cy: 2.6, r: 3.4, fill: "none", stroke: SHD.glow, "stroke-width": 2.4, opacity: 0, filter: `url(#${E.id}b)` }, B);
        }
        // the lens (its eye): a dark pupil, a pale-blue ring light when it watches
        E.lensR = el("circle", { cx: E.lens[0], cy: E.lens[1], r: kind === "doorbell" ? 1.3 : 1.25, fill: "#0b0f12", stroke: "#56636c", "stroke-width": 0.4 }, B);
        E.lensG = el("circle", { cx: E.lens[0], cy: E.lens[1], r: kind === "doorbell" ? 1.9 : 1.8, fill: "none", stroke: SHD.glow, "stroke-width": 0.7, opacity: 0 }, B);
        if (K.scr) {
          const [sx, sy, sw, sh] = K.scr, W = 400, Hh = (W * sh) / sw, cid = E.id + "c";
          const sg = el("g", { transform: `translate(${sx},${sy}) scale(${(sw / W).toFixed(5)})` }, B), cp = el("clipPath", { id: cid }, el("defs", {}, sg)); el("rect", { x: 0, y: 0, width: W, height: Hh, rx: 6 }, cp);
          E.scrHalo = el("rect", { x: sx - 3, y: sy - 3, width: sw + 6, height: sh + 6, rx: 3, fill: "#f2fbff", opacity: 0, filter: `url(#${E.id}b)` }, B);
          B.insertBefore(E.scrHalo, sg);
          E.A = APPS.altron.make(el("g", { "clip-path": `url(#${cid})` }, sg), W, Hh, o.big === false ? o : { ...o, big: true }, E.id);
          el("rect", { x: sx, y: sy, width: sw, height: sh, rx: 0.8, fill: "none", stroke: "#11161a", "stroke-width": 0.8 }, B);
          E.scr = [sx, sy, sw, sh];
          // shards that drop when the fist goes in
          const ck = crackOf(o);
          if (ck) { const r = rng(hash("shard" + id)); E.shards = Array.from({ length: 7 }, () => ({ x: sx + sw * (0.25 + 0.5 * r()), y: sy + sh * (0.3 + 0.5 * r()), vx: (r() - 0.5) * 30, vy: -8 - r() * 14, rot: r() * 360, vr: (r() - 0.5) * 900, sz: 0.8 + r() * 1.6, e: el("path", { d: "M0,-1 L1.1,0.8 L-0.9,0.6 Z", fill: "#dff4ff", stroke: "#5d6a72", "stroke-width": 0.25, opacity: 0 }, B) })); }
        }
        return E;
      },
      draw(E, o, t, on, S) {
        if (S) adoptD(E, o, S);
        const x = o.x ?? 960, y = o.y ?? 900, s = o.s ?? o.scale ?? (S ? scaleAt(S.plate, y, x) : 1), f = o.face ?? 1;
        const ck = crackOf(o);
        let dx = 0; if (ck && t >= ck.at && t < ck.at + 0.3) dx = Math.sin((t - ck.at) * 70) * 1.2 * (1 - (t - ck.at) / 0.3) * (o.shake ?? 1);
        for (const [a, d, amp] of o.shakes || []) if (t >= a && t < a + d) dx += Math.sin((t - a) * 60) * (amp ?? 1) * (1 - (t - a) / d);
        E.G.setAttribute("transform", `translate(${f1(x)},${f1(y)}) scale(${f3(s * f)},${f3(s)}) translate(${f2(dx)},0)`);
        E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        o._z = o.z ?? y;
        const lt = E.A ? APPS.altron.light(o, t) : 0;
        if (E.A) APPS.altron.draw(E.A, o.big === false ? o : (E._o2 && E._o2.src === o ? E._o2.v : (E._o2 = { src: o, v: { ...o, big: true } }).v), t, on, S);
        const watch = o.eye ? (o.eye === true ? true : o.eye.some(([a, b]) => t >= a && t < b)) : lt > 0.05;
        E.lensG.setAttribute("opacity", watch ? f3(0.55 + 0.35 * Math.sin(t * 3.1)) : 0);
        if (E.scrHalo) E.scrHalo.setAttribute("opacity", f3(0.55 * lt));
        if (E.spill) { const sp = E.kind === "doorbell" ? 0 : lt; E.spill.setAttribute("opacity", f3(0.35 * sp)); E.spill.setAttribute("cy", E.kind === "atm" ? -40 : 0); }
        if (E.bellRing) { const st = altState(o, t), v = st.on ? 0.6 + 0.4 * st.env + 0.15 * Math.sin(t * 2) : 0; E.bellRing.setAttribute("opacity", f3(v)); E.bellGlow.setAttribute("opacity", f3(v * 0.8)); }
        if (E.shards) { const gy = E.kind === "pay" || E.kind === "post" ? -0.5 : 30; for (const q of E.shards) { const u = t - ck.at; if (u < 0) { q.e.setAttribute("opacity", 0); continue; } const yy = Math.min(gy, q.y + q.vy * u + 160 * u * u), xx = q.x + q.vx * Math.min(u, (gy - q.y) / 60 + 0.4), rot = q.rot + (yy < gy ? q.vr * u : q.vr * 0.4); q.e.setAttribute("transform", `translate(${f2(xx)},${f2(yy)}) rotate(${f1(rot)}) scale(${f2(q.sz)})`); q.e.setAttribute("opacity", 0.95); } }
      },
    };

    // ---------------------------------------------------------------- cams `archive`: the security archive playing back on a terminal
    // screen / tablet_ui { app: "cams", archive: { date?: "DAY 0", rate?: n | [[t, n], …] (the clock's speed: 1 = real time, 21600 =
    //   a day in 4 s, step keys), bar?: true (the playback timeline + playhead), from?, to? (s of footage the bar spans) }, title,
    //   clock: "20:52:00", feeds: [{ label, cam, scene | shot }] } — LIVE becomes ▶ PLAYBACK (▶▶ 64× while it races), the clock = date +
    //   the integrated time, on the top bar and on every tile.
    if (APPS.cams && !APPS.cams.__d) {
      const c0 = APPS.cams;
      const integ = (rate, t) => { if (rate == null) return t; if (typeof rate === "number") return t * rate; const K = [...rate].sort((a, b) => a[0] - b[0]); let s = 0, prev = 0, r = 1; for (const [kt, kr] of K) { if (kt >= t) break; s += (Math.max(0, kt) - prev) * r; prev = Math.max(0, kt); r = kr; } return s + (t - prev) * r; };
      const clk = (base, sec) => { const m = /^(\d+):(\d+)(?::(\d+))?$/.exec(base || "00:00:00") || [0, 0, 0, 0]; let v = (+m[1]) * 3600 + (+m[2]) * 60 + (+(m[3] || 0)) + Math.floor(sec); const d = Math.floor(v / 86400); v = ((v % 86400) + 86400) % 86400; const p = (q) => String(q).padStart(2, "0"); return { txt: `${p(Math.floor(v / 3600))}:${p(Math.floor(v / 60) % 60)}:${p(v % 60)}`, d }; };
      APPS.cams = {
        make(G, W, H, o, id) {
          const E = c0.make(G, W, H, o, id);
          if (o.archive && E && E.live) {
            const A = o.archive, fs = W / 1000;
            E.live.setAttribute("fill", "#ffb43a"); E._arLive = E.live.nextSibling || null;
            if (E._arLive) { E._arLive.setAttribute("fill", "#ffb43a"); E._arLive.setAttribute("x", f1(W - 330 * fs)); E.live.setAttribute("cx", f1(W - 344 * fs)); }
            if (A.bar !== false) { const by = H - 12 * fs; E._arBar = el("rect", { x: f1(20 * fs), y: f1(by), width: f1(W - 40 * fs), height: f1(4 * fs), rx: f1(2 * fs), fill: "#2a3640" }, G); E._arFill = el("rect", { x: f1(20 * fs), y: f1(by), width: 0, height: f1(4 * fs), rx: f1(2 * fs), fill: "#ffb43a" }, G); E._arHead = el("circle", { cx: f1(20 * fs), cy: f1(by + 2 * fs), r: f1(7 * fs), fill: "#ffd78a", stroke: "#0a0f13", "stroke-width": f1(2 * fs) }, G); E._arW = W - 40 * fs; E._arX = 20 * fs; }
          }
          return E;
        },
        draw(E, o, t, on, S) {
          c0.draw(E, o, t, on, S);
          if (!o.archive || !E || !E.live || !on) return;
          const A = o.archive, sec = integ(A.rate, t), C = clk(o.clock || "20:52:00", sec), rt = typeof A.rate === "number" ? A.rate : stepKD(A.rate, t, 1);
          const day = A.date != null ? String(A.date).replace(/(\d+)\s*$/, (m0, n) => String(+n + C.d)) : null;
          const text = `${day ? day + "  " : ""}${C.txt}`;
          if (E.clock) E.clock.textContent = text;
          for (const c of E.cells || []) if (c.L && c.L.ts) c.L.ts.textContent = text;
          if (E._arLive) E._arLive.textContent = rt > 1.5 ? `▶▶ ${rt >= 3600 ? Math.round(rt / 3600) + " H/S" : rt >= 120 ? Math.round(rt / 60) + " MIN/S" : "×" + Math.round(rt)}` : "▶ PLAYBACK";
          E.live.setAttribute("opacity", rt > 1.5 ? ((t * 4) % 1 < 0.5 ? 1 : 0.4) : 1);
          if (E._arBar) { const span = Math.max(1, (A.to ?? Math.max(60, sec + 30)) - (A.from ?? 0)), u = clamp((sec - (A.from ?? 0)) / span, 0, 1); E._arFill.setAttribute("width", f1(E._arW * u)); E._arHead.setAttribute("cx", f1(E._arX + E._arW * u)); }
        },
      };
      Object.defineProperty(APPS.cams, "__d", { value: true, enumerable: false });
    }

    // ---------------------------------------------------------------- time_ring: the 2051 time ring round its steel table
    // { type: "time_ring", x, y (floor point under the ring's centre), s?, face?, view?: "front" | "three" | "side" | yaw° (0 = the table
    //   axis at the camera) | "pov" (lying on the table: the ring's band arching across the top of the frame; x, y = its centre in px,
    //   R? (px, 1150), band? (px, 190)), tilt? (0.22: how much the camera looks down), table?: true, cables?: true, hum? (1: the idle pulse),
    //   blaze?: t | { at, dur? (1.6), flood?: true, hold?: true } (the ring flares, rays, the light floods the frame white), z?, layer? }
    // Size: ring Ø ≈ 150 units (a figure is 100) — taller than a man; the table top at 50. A figure lying on the table sorts between the
    // ring's far half (E.back) and its near half.
    OBJ.time_ring = {
      make(g, o, id) {
        const S = o._stage, E = { id: sid(id) + "tr", pov: o.view === "pov" };
        const defs = el("defs", {}, g);
        for (const [k, sd] of [["b1", 3], ["b2", 9], ["b3", 22]]) { const fl = el("filter", { id: E.id + k, x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs); el("feGaussianBlur", { stdDeviation: sd }, fl); }
        const rg = el("radialGradient", { id: E.id + "dk", cx: "50%", cy: "50%", r: "50%" }, defs); [[0, "#ffffff", 0.95], [0.55, "#e9f9ff", 0.6], [1, "#bfefff", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, rg));
        const fg = el("radialGradient", { id: E.id + "fl", cx: "50%", cy: "50%", r: "50%" }, defs); [[0, "#ffffff", 1], [0.6, "#f4fcff", 1], [1, "#f4fcff", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, fg));
        const host0 = E.pov && S && S.front && o.layer !== "back" ? S.front : g; // POV: over the plate's occluders
        E.back = el("g", {}, host0); E.front = el("g", {}, host0);
        const P = (parent, a) => el("path", { "stroke-linejoin": "round", "stroke-linecap": "round", ...a }, parent);
        // back group: wall halo, floor glow, cables, plinth, the far half of the ring, the table, the light disc
        E.halo = el("circle", { r: 1, fill: `url(#${E.id}dk)`, opacity: 0 }, E.back);
        E.floor = el("ellipse", { rx: 1, ry: 1, fill: "#dff6ff", opacity: 0, filter: `url(#${E.id}b2)` }, E.back);
        E.cables = P(E.back, { fill: "none", stroke: "#15191c", "stroke-width": 3 });
        E.plinth = P(E.back, { fill: "#2e353b", stroke: INKD, "stroke-width": 1.4 });
        E.bloomF = P(E.back, { fill: "#ffffff", stroke: "none", opacity: 0, filter: `url(#${E.id}b3)` });
        E.farBack = P(E.back, { fill: "#d5dde3", stroke: INKD, "stroke-width": 1.2 }); E.farWall = P(E.back, { fill: "#a9b6bf", stroke: INKD, "stroke-width": 0.8 }); E.farFace = P(E.back, { fill: SHD.fill, stroke: INKD, "stroke-width": 1.6 }); E.farSeam = P(E.back, { fill: "none", stroke: "#6f7c86", "stroke-width": 0.9, opacity: 0.7 });
        E.disc = el("ellipse", { rx: 1, ry: 1, fill: `url(#${E.id}dk)`, opacity: 0 }, E.back);
        E.farGlow = P(E.back, { fill: "none", stroke: "#ffffff", "stroke-width": 2, opacity: 1 }); E.farGlowB = P(E.back, { fill: "none", stroke: SHD.glow, "stroke-width": 8, opacity: 0.6, filter: `url(#${E.id}b1)` });
        E.tableG = el("g", {}, E.back);
        E.legs = P(E.tableG, { fill: "none", stroke: "#3c454c", "stroke-width": 3 });
        E.shelf = P(E.tableG, { fill: "#66727b", stroke: INKD, "stroke-width": 1 });
        E.sides = P(E.tableG, { fill: "#5e6a73", stroke: INKD, "stroke-width": 1.2 });
        E.top = P(E.tableG, { fill: "#a4b0b9", stroke: INKD, "stroke-width": 1.6 });
        E.topHi = P(E.tableG, { fill: "none", stroke: "#eef3f6", "stroke-width": 1.2, opacity: 0.85 });
        E.topLit = P(E.tableG, { fill: "#e9f8ff", stroke: "none", opacity: 0 });
        // front group: the near half of the ring, its inner glow, the lights, the rays
        E.bloomN = P(E.front, { fill: "#ffffff", stroke: "none", opacity: 0, filter: `url(#${E.id}b3)` });
        E.nearWall = P(E.front, { fill: "#c3cdd4", stroke: INKD, "stroke-width": 0.8 }); E.nearFace = P(E.front, { fill: SHD.fill, stroke: INKD, "stroke-width": 1.8 }); E.nearSeam = P(E.front, { fill: "none", stroke: "#6f7c86", "stroke-width": 0.9, opacity: 0.7 });
        E.glowB = P(E.front, { fill: "none", stroke: SHD.glow, "stroke-width": 10, opacity: 0.7, filter: `url(#${E.id}b1)` });
        E.glow = P(E.front, { fill: "none", stroke: "#ffffff", "stroke-width": 2.6, opacity: 1 });
        E.lights = Array.from({ length: 10 }, () => el("circle", { r: 1, fill: SHD.glow, opacity: 0.8 }, E.front));
        E.orbs = Array.from({ length: 6 }, () => el("circle", { r: 1, fill: "#ffffff", opacity: 0 }, E.front));
        E.raysG = el("g", { opacity: 0, filter: `url(#${E.id}b1)` }, E.front);
        E.rays = Array.from({ length: 18 }, () => el("path", { fill: "#ffffff", opacity: 0.8 }, E.raysG));
        // the flood: over everything (the stage's front layer), and a frame-fixed white on the shot's host (pure white, no grade)
        E.floodG = el("g", { opacity: 0 }, (S && S.front) || g);
        E.flood = el("circle", { r: 1, fill: `url(#${E.id}fl)` }, E.floodG);
        E.floodAll = el("rect", { x: -6000, y: -6000, width: 14000, height: 14000, fill: "#f6fcff", opacity: 0 }, E.floodG);
        try { const host = S && S.cam && S.cam.parentNode; if (isHtml(host)) { const d = document.createElement("div"); d.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;background:#f8fdff;opacity:0;z-index:20;"); host.appendChild(d); E.hostWhite = d; } } catch (e) { /* validator */ }
        return E;
      },
      draw(E, o, t, on, S) {
        if (S && !E.pov) adoptD(E, o, S);
        E.back.setAttribute("opacity", on ? 1 : 0); E.front.setAttribute("opacity", on ? 1 : 0);
        if (!on) { E.floodG.setAttribute("opacity", 0); if (E.hostWhite) E.hostWhite.style.opacity = "0"; return; }
        const bz = o.blaze == null ? null : typeof o.blaze === "number" ? { at: o.blaze } : o.blaze, bd = bz ? bz.dur ?? 1.6 : 1;
        const flare = bz ? smooth(segD(t, bz.at, bz.at + bd * 0.5)) : 0, flood = bz && bz.flood !== false ? EASE.in(segD(t, bz.at + bd * 0.4, bz.at + bd)) : 0;
        const hum = (o.hum ?? 1) * (0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 0.8)), lit = clamp(0.6 + 0.3 * hum + 1.6 * flare, 0, 3);
        const x = o.x ?? 960, y = o.y ?? 900;
        let s, cx, cy, ring;
        const pd = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${f1(p[0])},${f1(p[1])}`).join(" ");
        if (E.pov) {
          // lying on the table: the ring's inner surface arching across the top of the frame (an annulus segment, centre below the frame)
          const R = o.R ?? 1150, bw = o.band ?? 190; cx = o.x ?? 960; cy = o.y ?? 1500; s = 1;
          const arc = (r, a0, a1, n = 64) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
          const A0 = -Math.PI * 1.02, A1 = Math.PI * 0.02, outer = arc(R + bw, A0, A1), inner = arc(R, A0, A1);
          const band = `${pd(outer)} ${pd(inner.slice().reverse()).replace(/^M/, "L")} Z`; E.nearFace.setAttribute("d", band);
          E.nearWall.setAttribute("d", "");
          let sm = ""; for (let k = 1; k < 16; k++) { const a = lerp(A0, A1, k / 16); sm += `M${f1(cx + R * Math.cos(a))},${f1(cy + R * Math.sin(a))} L${f1(cx + (R + bw) * Math.cos(a))},${f1(cy + (R + bw) * Math.sin(a))} `; }
          E.nearSeam.setAttribute("d", sm);
          E.glow.setAttribute("d", pd(inner)); E.glowB.setAttribute("d", pd(inner));
          E.glow.setAttribute("stroke-width", f1(9 + 14 * flare)); E.glowB.setAttribute("stroke-width", f1(46 + 90 * flare)); E.glowB.setAttribute("opacity", f3(clamp(0.55 + 0.25 * lit, 0, 1)));
          E.bloomN.setAttribute("d", band); E.bloomN.setAttribute("opacity", f3(clamp(0.3 + 0.1 * hum + 0.6 * flare, 0, 1)));
          for (const e of [E.farBack, E.farWall, E.farFace, E.farSeam, E.farGlow, E.farGlowB, E.plinth, E.cables, E.tableG, E.floor, E.bloomF, E.raysG]) e.setAttribute("opacity", 0);
          E.halo.setAttribute("cx", f1(cx)); E.halo.setAttribute("cy", f1(cy - R)); E.halo.setAttribute("r", f1(R * 0.9)); E.halo.setAttribute("opacity", f3(clamp(0.2 * lit, 0, 1)));
          E.disc.setAttribute("opacity", 0);
          E.lights.forEach((c, i) => { const a = lerp(A0, A1, (i + 0.5) / E.lights.length); c.setAttribute("cx", f1(cx + (R + bw * 0.8) * Math.cos(a))); c.setAttribute("cy", f1(cy + (R + bw * 0.8) * Math.sin(a))); c.setAttribute("r", 5); c.setAttribute("opacity", f3(0.4 + 0.5 * ((Math.sin(t * 2.2 + i * 1.3) + 1) / 2))); });
          E.orbs.forEach((c, i) => { const u = ((t * 0.09 + i / 6) % 1), a = lerp(A0, A1, u); c.setAttribute("cx", f1(cx + (R + 4) * Math.cos(a))); c.setAttribute("cy", f1(cy + (R + 4) * Math.sin(a))); c.setAttribute("r", 5); c.setAttribute("opacity", f3(0.85 * (o.hum ?? 1) * (1 - flare))); });
          ring = { cx, cy: cy - R, R: R * 0.4 };
        } else {
          s = o.s ?? o.scale ?? (S ? scaleAt(S.plate, y, x) : 1);
          const f = o.face ?? 1, yawD = o.view === "side" ? 90 : o.view === "three" ? 48 : typeof o.view === "number" ? o.view : 0, yaw = yawD * D2R, tilt = o.tilt ?? 0.22, ps = o.persp ?? 0.0018;
          const sy = Math.sin(yaw), cyw = Math.cos(yaw);
          // a = along the table axis (+ toward the camera at yaw 0), c = across, h = height (units); a light perspective on depth
          const Pt = (a, c, h) => { const d = a * cyw - c * sy, k = 1 / (1 - clamp(d * ps, -0.6, 0.6)); return [x + f * s * k * (a * sy + c * cyw), y + s * k * (tilt * d - h)]; };
          const Rr = 68, bw = 13, dep = 16, CH = 75, rin = Rr - bw / 2, rout = Rr + bw / 2;
          const ringPts = (r, a, th0, th1, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const th = lerp(th0, th1, i / n); return Pt(a, r * Math.cos(th), CH + r * Math.sin(th)); });
          const ann = (a, th0, th1) => `${pd(ringPts(rout, a, th0, th1))} ${pd(ringPts(rin, a, th1, th0)).replace(/^M/, "L")} Z`;
          const wall = (r, th0, th1) => `${pd(ringPts(r, dep / 2, th0, th1))} ${pd(ringPts(r, -dep / 2, th1, th0)).replace(/^M/, "L")} Z`;
          // near half: c < 0 when the ring turns (depth = −c·sin(yaw) > 0); at yaw ≈ 0 the whole ring sits behind a figure on the table
          const split = Math.abs(yawD) > 20;
          const halfA = [Math.PI / 2, Math.PI * 1.5], halfB = [-Math.PI / 2, Math.PI / 2]; // halfA: c < 0 (θ in 90°…270°)
          const near = split ? (sy > 0 ? halfA : halfB) : null, far = split ? (sy > 0 ? halfB : halfA) : [0, Math.PI * 2];
          E.farBack.setAttribute("d", ann(-dep / 2, far[0], far[1])); E.farWall.setAttribute("d", `${wall(rout, far[0], far[1])} ${wall(rin, far[0], far[1])}`); E.farFace.setAttribute("d", ann(dep / 2, far[0], far[1]));
          const seams = (th0, th1) => { let sm = ""; const full = th1 - th0 >= 2 * Math.PI - 1e-6; for (let k = 0; k < 12; k++) { let th = (k / 12) * Math.PI * 2 + 0.13; if (!full) { while (th < th0) th += 2 * Math.PI; if (th > th1) continue; } const p = Pt(dep / 2, rin * Math.cos(th), CH + rin * Math.sin(th)), q = Pt(dep / 2, rout * Math.cos(th), CH + rout * Math.sin(th)); sm += `M${f1(p[0])},${f1(p[1])} L${f1(q[0])},${f1(q[1])} `; } return sm; };
          E.farSeam.setAttribute("d", seams(far[0], far[1]));
          if (near) { E.nearWall.setAttribute("d", `${wall(rout, near[0], near[1])} ${wall(rin, near[0], near[1])}`); E.nearFace.setAttribute("d", ann(dep / 2, near[0], near[1])); E.nearSeam.setAttribute("d", seams(near[0], near[1])); }
          else { E.nearWall.setAttribute("d", ""); E.nearFace.setAttribute("d", ""); E.nearSeam.setAttribute("d", ""); }
          // the light: a soft white bloom round the whole ring, the inner glow edge (front face) + its far part
          E.bloomF.setAttribute("d", ann(dep / 2, far[0], far[1])); E.bloomN.setAttribute("d", near ? ann(dep / 2, near[0], near[1]) : "");
          for (const e of [E.bloomF, E.bloomN]) e.setAttribute("opacity", f3(clamp(0.22 + 0.18 * hum + 0.6 * flare, 0, 1)));
          const gl = (th) => pd(ringPts(rin + 0.6, dep / 2, th[0], th[1], 48));
          E.farGlow.setAttribute("d", gl(far)); E.farGlowB.setAttribute("d", gl(far));
          E.glow.setAttribute("d", near ? gl(near) : ""); E.glowB.setAttribute("d", near ? gl(near) : "");
          for (const e of [E.glow, E.farGlow]) e.setAttribute("stroke-width", f1(s * (1.6 + 2 * flare)));
          for (const e of [E.glowB, E.farGlowB]) { e.setAttribute("stroke-width", f1(s * (6 + 10 * flare))); e.setAttribute("opacity", f3(clamp(0.45 + 0.3 * lit, 0, 1))); }
          // plinth + cables
          const pl = [Pt(-dep, -32, 0), Pt(-dep, 32, 0), Pt(dep, 32, 0), Pt(dep, -32, 0)], plT = [Pt(-dep, -32, 5), Pt(-dep, 32, 5), Pt(dep, 32, 5), Pt(dep, -32, 5)];
          E.plinth.setAttribute("d", `${pd(plT)} Z ${pd([plT[3], plT[2], pl[2], pl[3]])} Z ${pd([plT[2], plT[1], pl[1], pl[2]])} Z`);
          if (o.cables !== false) { const c0 = Pt(-dep * 0.6, 30, 1), c1 = Pt(-30, 70, 0), c2 = Pt(-60, 110, 0), d0 = Pt(-dep * 0.6, -26, 1), d1 = Pt(-50, -60, 0), d2 = Pt(-110, -80, 0); E.cables.setAttribute("d", `M${f1(c0[0])},${f1(c0[1])} Q${f1(c1[0])},${f1(c1[1])} ${f1(c2[0])},${f1(c2[1])} M${f1(d0[0])},${f1(d0[1])} Q${f1(d1[0])},${f1(d1[1])} ${f1(d2[0])},${f1(d2[1])}`); E.cables.setAttribute("stroke-width", f1(2.2 * s)); } else E.cables.setAttribute("d", "");
          // the steel table: a slab (top + the faces turned to the camera), four legs, a low shelf
          if (o.table !== false) {
            const L2 = 60, W2 = 22, h = 50, th = 4, T = (hh) => [Pt(-L2, -W2, hh), Pt(-L2, W2, hh), Pt(L2, W2, hh), Pt(L2, -W2, hh)], Tt = T(h), Tb = T(h - th);
            const face = (i, j) => `${pd([Tt[i], Tt[j], Tb[j], Tb[i]])} Z`;
            let sd = ""; if (cyw > 0.02) sd += face(2, 3); if (cyw < -0.02) sd += face(0, 1); if (sy > 0.02) sd += face(3, 0); if (sy < -0.02) sd += face(1, 2);
            E.top.setAttribute("d", `${pd(Tt)} Z`); E.sides.setAttribute("d", sd);
            let lg = ""; for (const [a, c] of [[-L2 + 5, -W2 + 3], [-L2 + 5, W2 - 3], [L2 - 5, W2 - 3], [L2 - 5, -W2 + 3]]) { const p = Pt(a, c, h - th), q = Pt(a, c, 0); lg += `M${f1(p[0])},${f1(p[1])} L${f1(q[0])},${f1(q[1])} `; }
            E.legs.setAttribute("d", lg); E.legs.setAttribute("stroke-width", f1(2.6 * s));
            E.shelf.setAttribute("d", `${pd([Pt(-L2 + 5, -W2 + 3, 14), Pt(-L2 + 5, W2 - 3, 14), Pt(L2 - 5, W2 - 3, 14), Pt(L2 - 5, -W2 + 3, 14)])} Z`);
            E.topHi.setAttribute("d", pd([Pt(-L2 + 4, -W2 + 3, h), Pt(L2 - 4, -W2 + 3, h)]));
            E.topLit.setAttribute("d", `${pd([Pt(-14, -W2, h), Pt(-14, W2, h), Pt(14, W2, h), Pt(14, -W2, h)])} Z`); E.topLit.setAttribute("opacity", f3(clamp(0.18 * lit, 0, 0.9)));
            E.tableG.setAttribute("opacity", 1);
          } else E.tableG.setAttribute("opacity", 0);
          // glows: the wall halo, the floor pool, the light disc inside the ring
          const C0 = Pt(0, 0, CH); cx = C0[0]; cy = C0[1];
          E.halo.setAttribute("cx", f1(cx)); E.halo.setAttribute("cy", f1(cy)); E.halo.setAttribute("r", f1(Rr * s * (2.2 + 1.2 * flare))); E.halo.setAttribute("opacity", f3(clamp(0.3 * lit, 0, 1)));
          const F0 = Pt(0, 0, 0); E.floor.setAttribute("cx", f1(F0[0])); E.floor.setAttribute("cy", f1(F0[1])); E.floor.setAttribute("rx", f1(Rr * s * 1.6)); E.floor.setAttribute("ry", f1(Rr * s * 0.36)); E.floor.setAttribute("opacity", f3(clamp(0.32 * lit, 0, 0.95)));
          E.disc.setAttribute("cx", f1(cx)); E.disc.setAttribute("cy", f1(cy)); E.disc.setAttribute("rx", f1(rin * s * Math.max(0.08, Math.abs(cyw)))); E.disc.setAttribute("ry", f1(rin * s)); E.disc.setAttribute("opacity", f3(clamp(0.1 + 0.08 * hum + 0.95 * flare, 0, 1)));
          // status lights on the front face, light orbs running round the inner edge
          E.lights.forEach((c, i) => { const th2 = (i / E.lights.length) * Math.PI * 2 + 0.3, p = Pt(dep / 2, Rr * Math.cos(th2), CH + Rr * Math.sin(th2)), nearOk = !split || (Math.cos(th2) < 0) === (sy > 0); c.setAttribute("cx", f1(p[0])); c.setAttribute("cy", f1(p[1])); c.setAttribute("r", f1(1.1 * s)); c.setAttribute("opacity", nearOk ? f3(0.35 + 0.55 * ((Math.sin(t * 2.2 + i * 1.7) + 1) / 2)) : 0); });
          E.orbs.forEach((c, i) => { const th2 = -(t * 0.9 + (i / 6) * Math.PI * 2), p = Pt(dep / 2, (rin + 0.5) * Math.cos(th2), CH + (rin + 0.5) * Math.sin(th2)); c.setAttribute("cx", f1(p[0])); c.setAttribute("cy", f1(p[1])); c.setAttribute("r", f1(1.4 * s)); c.setAttribute("opacity", f3(0.9 * (o.hum ?? 1) * (1 - flare))); });
          ring = { cx, cy, R: Rr * s };
          o._z = o.z ?? y + 1;
        }
        // blaze: rays turning out of the ring, then the light floods the frame white
        E.raysG.setAttribute("opacity", E.pov ? 0 : f3(flare * (1 - 0.3 * flood)));
        if (flare > 0.001 && !E.pov) E.rays.forEach((r, i) => { const a = (i / E.rays.length) * Math.PI * 2 + t * 0.35 + (i % 2) * 0.1, w = 0.05 + 0.04 * ((i * 37) % 5) / 5, L = ring.R * (1.6 + 2.6 * flare) * (0.7 + 0.3 * ((i * 53) % 7) / 7), r0 = ring.R * 0.95;
          r.setAttribute("d", `M${f1(ring.cx + Math.cos(a - w) * r0)},${f1(ring.cy + Math.sin(a - w) * r0)} L${f1(ring.cx + Math.cos(a) * (r0 + L))},${f1(ring.cy + Math.sin(a) * (r0 + L))} L${f1(ring.cx + Math.cos(a + w) * r0)},${f1(ring.cy + Math.sin(a + w) * r0)} Z`); });
        const out = bz && bz.hold === false ? 1 - segD(t, bz.at + bd, bz.at + bd + 0.6) : 1;
        E.floodG.setAttribute("opacity", flood > 0 ? f3(out) : 0);
        const white = flood > 0 ? EASE.in(segD(flood, 0.45, 1)) * out : 0;
        if (flood > 0) { E.flood.setAttribute("cx", f1(ring.cx)); E.flood.setAttribute("cy", f1(ring.cy)); E.flood.setAttribute("r", f1(ring.R * (1 + 30 * flood))); E.flood.setAttribute("opacity", f3(Math.min(1, flood * 2.2))); E.floodAll.setAttribute("opacity", f3(white)); }
        if (E.hostWhite) E.hostWhite.style.opacity = f3(white);
      },
    };

    // ---------------------------------------------------------------- heat sight on machines: robots, Nine's shell, drones read cold
    // look "thermal" (H2_E025.mount): the living glow white, the dead flat grey; machines were "hot" (living) or untouched (drones):
    // now a machine reads darker than the dead (Day 10: "your shell runs cold, colder than the air"). `thermal: "machine"` forces it on
    // anything (actor / crowd / object); `thermal: "hot"` keeps a machine hot (a burning robot).
    const isMachineSpec = (sp) => !!(sp && (sp.body || []).some((b) => b && (b.type === "security_robot" || b.type === "machine_shell" || b.type === "machine_face")));
    const MACH_OBJ = (o) => (o.type === "drone" && (o.model === "sp01" || o._sw)) || /^(drone_swarm|drone_wrecks|drone_belly|robot_wreck|robot_wrecks|robot_bay)$/.test(o.type);
    function thermalD(S) {
      const st = S.shot.stage, look = st.look === "thermal";
      const need = (look && (S.list.some((A) => A.thermal == null && isMachineSpec(A.spec)) || S.objs.some((ob) => ob.o.thermal == null && MACH_OBJ(ob.o)))) || (st.actors || []).some((a) => a.thermal === "machine") || (st.objects || []).some((o) => o.thermal === "machine") || (st.crowd || []).some((c) => c.thermal === "machine");
      if (!need) return;
      const id = S.shot.id.replace(/[^a-zA-Z0-9_-]/g, "") + "th", defs = el("defs", {}, S.svg);
      const f = el("filter", { id: id + "machine", x: "-10%", y: "-10%", width: "120%", height: "120%", "color-interpolation-filters": "sRGB" }, defs);
      el("feColorMatrix", { type: "matrix", values: "0.05 0.17 0.017 0 0.055  0.05 0.17 0.017 0 0.06  0.05 0.17 0.017 0 0.07  0 0 0 0.96 0" }, f);
      const url = `url(#${id}machine)`;
      for (const A of S.list) if (A.thermal === "machine" || (look && A.thermal == null && isMachineSpec(A.spec))) A.F.g.setAttribute("filter", url);
      for (const c of S.crowds) if (c.C.thermal === "machine") c.m.forEach((mm) => mm.F.g.setAttribute("filter", url));
      for (const ob of S.objs) if (ob.o.thermal === "machine" || (look && ob.o.thermal == null && MACH_OBJ(ob.o))) { if (ob.g) ob.g.setAttribute("filter", url); }
    }
    HOOKS.onMount("sp01_d_thermal", { post: thermalD });

    H2_SP01D = { want, render, conf, isMachineSpec };
  }
  // ---- H2-SP01 engine pass D END (stage)
  // ---- H2-SP01 engine pass E (set pieces + episode props, 2026-11-19) — guide/set-pieces.md "H2-SP01 set pieces (engine pass E)". OPT-IN:
  // new object names only (phone_ring, beam_fall, dust_plume, mouth_blast, live_line, water_surge, dead_sea, charge_cable, searchlight,
  // machine_hit, frost_seep, arm_laser, sheet_cover, stretcher_carry, seat_coat, notebook_page, painted_sun) + three opt-in hooks: crowd kill
  // `shock` (a water_surge), drone_swarm `into.hole` / `into.behind` (members vanish behind the painted mouth), and a bullet hit on an actor
  // wearing machine_shell / machine_face (Nine) = sparks + white chips (machine_hit) instead of the dry body puff (only SP01 has that body).
  // Every effect is a pure function of the shot time, seeded by the object's id / the shot id (seekable).
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const sidE = (s) => String(s).replace(/[^a-zA-Z0-9_-]/g, "");
    const segE = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a), 0, 1);
    const sm = (u) => u * u * (3 - 2 * u);
    const RE = (s) => rng(hash("sp01E:" + s));
    const INKE = "#141414";
    // a number or smooth time keys [[t, v], …]
    const kE = (v, t, d) => { if (v == null) return d; if (typeof v === "number") return v; if (!Array.isArray(v) || !v.length) return d; if (t <= v[0][0]) return v[0][1]; for (let i = 1; i < v.length; i++) if (t <= v[i][0]) { const [t0, a0] = v[i - 1], [t1, a1] = v[i], u = sm(segE(t, t0, t1)); return a0 + (a1 - a0) * u; } return v[v.length - 1][1]; };
    // point keys [[t, [x, y]], …] | [x, y]
    const kP = (v, t, d) => { if (!v) return d; if (typeof v[0] === "number") return v; if (!v.length) return d; if (t <= v[0][0]) return v[0][1]; for (let i = 1; i < v.length; i++) if (t <= v[i][0]) { const [t0, a0] = v[i - 1], [t1, a1] = v[i], u = sm(segE(t, t0, t1)); return [lerp(a0[0], a1[0], u), lerp(a0[1], a1[1], u)]; } return v[v.length - 1][1]; };
    const winOn = (W, t) => !W || W === true || (Array.isArray(W) && W.some(([a, b]) => t >= a && t < (b ?? 1e9)));
    const circ = (x, y, r) => `M${f1(x - r)},${f1(y)}a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0`;
    const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1] || 1e-9) + a[0]) c = !c; } return c; };
    const polyD = (P) => "M" + P.map((q) => f1(q[0]) + "," + f1(q[1])).join("L") + "Z";
    const soft = (defs, id, c0, c1, a0 = 0.9) => { const g = el("radialGradient", { id }, defs); el("stop", { offset: 0, "stop-color": c0, "stop-opacity": a0 }, g); el("stop", { offset: 0.6, "stop-color": c1 || c0, "stop-opacity": a0 * 0.55 }, g); el("stop", { offset: 1, "stop-color": c1 || c0, "stop-opacity": 0 }, g); return `url(#${id})`; };
    const blurF = (defs, id, sd) => { const f = el("filter", { id, x: "-60%", y: "-60%", width: "220%", height: "220%" }, defs); el("feGaussianBlur", { stdDeviation: sd }, f); return `url(#${id})`; };
    // an actor's figure point (rig units) → stage px, this frame (objects draw after the actors)
    const hsOf = (A) => (A && A.cur ? (A.hsNow || (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1)) : 1);
    const actPt = (S, key, at, dx = 0, dy = 0) => { const A = S && S.actors[key]; if (!A || !A.J || !A.cur) return null; const q = typeof at === "function" ? at(A.J) : bodyPt(A.J, at || "chest"), hs = hsOf(A); return [A.cur.x + A.cur.face * (q[0] + dx) * hs, A.cur.y + (q[1] + dy) * hs, hs]; };
    const ptE = (S, v, t) => { if (!v) return null; if (typeof v[0] === "number") return v; if (Array.isArray(v)) return kP(v, t, null); if (v.actor) { const A = S.actors[v.actor]; if (v.hand != null && A && A.handPx) return A.handPx[v.hand]; return actPt(S, v.actor, v.pt || "chest"); } if (v.obj && OBJ.__point) return OBJ.__point(S, v.obj, v.pt ?? v.at, t); return null; };
    // sparks: n short bright streaks from a point (pure in age)
    const sparkD = (x, y, age, life, n, k, seed, dirA, spread) => { if (age < 0 || age > life) return ""; const r = RE(seed); let d = ""; for (let i = 0; i < n; i++) { const a = (dirA ?? -Math.PI / 2) + (r() - 0.5) * (spread ?? 6.283), v = (140 + 260 * r()) * k, g = 520 * k, u = age, px = x + Math.cos(a) * v * u, py = y + Math.sin(a) * v * u + 0.5 * g * u * u, L = (3 + 6 * r()) * k * (1 - age / life); const vx = Math.cos(a) * v, vy = Math.sin(a) * v + g * u, vl = Math.hypot(vx, vy) || 1; d += `M${f1(px)},${f1(py)}l${f1((-vx / vl) * L)},${f1((-vy / vl) * L)}`; } return d; };

    // ================================================================ phone_ring — every phone ringing (floor phones / windows on a façade)
    // { phones?: [[x, y, s?, rot?], …] (phones lying on a floor), scatter?: { box: [x0, y0, x1, y1] | poly, n, seed? } (phones laid at random),
    //   windows?: [[x0, y0, x1, y1], …] | { quad: [tl, tr, br, bl] (the façade's window grid), cols, rows, w? (0.42), h? (0.55), skip?: [[c, r]],
    //   only?: [[c, r]] }, at? (ringing starts), until?, stagger? (0.5 s: phones join within this), wave?: { from: [x, y], speed (px/s) } (rings
    //   spread street by street), cadence?: "uk" (default: two short rings, a pause) | "steady", period? (3.0), size? (phone px; default from
    //   the plate scale: 8 units), rings? (true: the sound arcs), pool? (true: light on the floor), halo? (true: a soft glow round a ringing
//   window - reads at city distance), color? ("#e6f6ff") }
    const PH = (o, S) => {
      if (o._ph) return o._ph;
      const L = [], r = RE("ph" + (o.seed ?? o.id ?? 0));
      for (const p of o.phones || []) L.push({ kind: "floor", x: p[0], y: p[1], s: p[2], rot: p[3] ?? (r() - 0.5) * 140 });
      if (o.scatter) { const sc = o.scatter, poly = Array.isArray(sc.box) ? (sc.box.length === 4 && typeof sc.box[0] === "number" ? [[sc.box[0], sc.box[1]], [sc.box[2], sc.box[1]], [sc.box[2], sc.box[3]], [sc.box[0], sc.box[3]]] : sc.box) : sc.poly; const xs = poly.map((q) => q[0]), ys = poly.map((q) => q[1]); let k = 0; while (L.filter((q) => q.kind === "floor").length < (o.phones || []).length + (sc.n ?? 20) && k++ < 4000) { const p = [lerp(Math.min(...xs), Math.max(...xs), r()), lerp(Math.min(...ys), Math.max(...ys), r())]; if (inPoly(p, poly)) L.push({ kind: "floor", x: p[0], y: p[1], rot: (r() - 0.5) * 160 }); } }
      const W = o.windows;
      if (Array.isArray(W)) for (const b of W) L.push({ kind: "win", box: b });
      else if (W && W.quad) { const [tl, tr, br, bl] = W.quad, C = W.cols || 6, Rr = W.rows || 6, ww = W.w ?? 0.42, hh = W.h ?? 0.55, skip = new Set((W.skip || []).map((q) => q.join(","))), only = W.only ? new Set(W.only.map((q) => q.join(","))) : null;
        const at = (u, v) => { const a = [lerp(tl[0], tr[0], u), lerp(tl[1], tr[1], u)], b = [lerp(bl[0], br[0], u), lerp(bl[1], br[1], u)]; return [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; };
        for (let c = 0; c < C; c++) for (let q = 0; q < Rr; q++) { if (skip.has(c + "," + q) || (only && !only.has(c + "," + q))) continue; const u0 = (c + 0.5 - ww / 2) / C, u1 = (c + 0.5 + ww / 2) / C, v0 = (q + 0.5 - hh / 2) / Rr, v1 = (q + 0.5 + hh / 2) / Rr; L.push({ kind: "win", quad: [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)] }); } }
      for (const q of L) { if (q.box) q.quad = [[q.box[0], q.box[1]], [q.box[2], q.box[1]], [q.box[2], q.box[3]], [q.box[0], q.box[3]]]; if (q.quad) { q.x = (q.quad[0][0] + q.quad[2][0]) / 2; q.y = (q.quad[0][1] + q.quad[2][1]) / 2; q.h = Math.abs(q.quad[3][1] - q.quad[0][1]); q.w = Math.abs(q.quad[1][0] - q.quad[0][0]); }
        q.ph = r() * (o.period ?? 3.0); q.join = r() * (o.stagger ?? 0.5); q.pos = [r(), r()];
        if (o.wave && o.wave.from) q.join += Math.hypot(q.x - o.wave.from[0], q.y - o.wave.from[1]) / Math.max(1, o.wave.speed ?? 400);
        if (q.kind === "floor") q.sz = q.s ? q.s : (o.size ?? Math.max(4.5, 8.3 * (S ? scaleAt(S.plate, q.y, q.x) : 1))); }
      Object.defineProperty(o, "_ph", { value: L, enumerable: false, writable: true, configurable: true }); return L;
    };
    const ringLvl = (o, q, t) => { const t0 = (o.at ?? 0) + q.join; if (t < t0 || (o.until != null && t >= o.until)) return 0; const P = o.period ?? 3.0, u = ((t - t0 + q.ph * (o.sync ? 0 : 1)) % P + P) % P; if (o.cadence === "steady") return 0.75 + 0.25 * Math.sin(t * 18 + q.ph); return (u < 0.4 || (u >= 0.6 && u < 1.0)) ? 1 : u < 1.6 ? 0.25 * (1 - (u - 1.0) / 0.6) : 0; };
    OBJ.phone_ring = {
      make(g, o, id) {
        const S = o._stage, E = { id: sidE(id) + "pr" }, defs = el("defs", {}, g);
        E.pool = soft(defs, E.id + "pl", o.color || "#e6f6ff", "#9fe6ff", 0.8);
        E.win = soft(defs, E.id + "wn", "#f2fbff", o.color || "#bfe8ff", 0.95);
        E.G = el("g", {}, g); E.L = PH(o, S);
        for (const q of E.L) {
          if (q.kind === "floor") { q.pl = el("ellipse", { fill: E.pool, opacity: 0 }, E.G); q.g = el("g", {}, E.G); const w = q.sz * 0.5, h = q.sz;
            el("rect", { x: f2(-w / 2), y: f2(-h / 2), width: f2(w), height: f2(h), rx: f2(w * 0.18), fill: "#1b1d20", stroke: INKE, "stroke-width": f2(Math.max(0.4, q.sz * 0.06)) }, q.g);
            q.scr = el("rect", { x: f2(-w * 0.36), y: f2(-h * 0.4), width: f2(w * 0.72), height: f2(h * 0.78), rx: f2(w * 0.08), fill: "#20262b" }, q.g);
            q.arcs = el("path", { fill: "none", stroke: o.color || "#e6f6ff", "stroke-width": f2(Math.max(0.7, q.sz * 0.1)), "stroke-linecap": "round", opacity: 0 }, E.G); }
          else { q.halo = o.halo === false ? null : el("ellipse", { cx: f1(q.x), cy: f1(q.y), rx: f1(q.w * 1.6 + 4), ry: f1(q.h * 1.3 + 4), fill: E.pool, opacity: 0 }, E.G); q.glow = el("path", { d: polyD(q.quad), fill: E.win, opacity: 0 }, E.G); q.dot = el("ellipse", { fill: "#ffffff", opacity: 0 }, E.G); q.arcs = el("path", { fill: "none", stroke: "#eaf7ff", "stroke-width": f2(Math.max(0.8, q.w * 0.06)), "stroke-linecap": "round", opacity: 0 }, E.G); }
        }
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        for (const q of E.L) {
          const v = ringLvl(o, q, t);
          if (q.kind === "floor") {
            const jx = v > 0.9 ? Math.sin(t * 190 + q.ph * 9) * q.sz * 0.07 : 0;
            q.g.setAttribute("transform", `translate(${f1(q.x + jx)},${f1(q.y)}) scale(1,0.55) rotate(${f1(q.rot)})`);
            q.scr.setAttribute("fill", v > 0.05 ? "#eaf8ff" : "#20262b"); q.scr.setAttribute("opacity", v > 0.05 ? f2(0.55 + 0.45 * v) : 1);
            if (o.pool !== false) { q.pl.setAttribute("cx", f1(q.x)); q.pl.setAttribute("cy", f1(q.y)); q.pl.setAttribute("rx", f1(q.sz * 3.2)); q.pl.setAttribute("ry", f1(q.sz * 1.3)); q.pl.setAttribute("opacity", f2(0.7 * v)); }
            if (o.rings !== false && v > 0.5) { const u = ((t * 2.4 + q.ph) % 1); let d = ""; for (const k of [0, 1]) { const rr = q.sz * (1.0 + 1.5 * ((u + k * 0.5) % 1)); for (const sgn of [-1, 1]) { const a0 = sgn > 0 ? -0.75 : Math.PI - 0.75 + 1.5 - 1.5, c = [q.x, q.y - q.sz * 0.3]; const A = (sgn > 0 ? -0.7 : Math.PI + 0.7), B = (sgn > 0 ? 0.35 : Math.PI - 0.35); d += `M${f1(c[0] + Math.cos(A) * rr)},${f1(c[1] + Math.sin(A) * rr * 0.8)}A${f1(rr)},${f1(rr * 0.8)} 0 0,${sgn > 0 ? 1 : 0} ${f1(c[0] + Math.cos(B) * rr)},${f1(c[1] + Math.sin(B) * rr * 0.8)}`; void a0; } } q.arcs.setAttribute("d", d); q.arcs.setAttribute("opacity", f2(0.85 * v)); }
            else q.arcs.setAttribute("opacity", 0);
          } else {
            q.glow.setAttribute("opacity", f2(0.72 * v)); if (q.halo) q.halo.setAttribute("opacity", f2(0.5 * v));
            const dx = (q.pos[0] - 0.5) * q.w * 0.5, dy = q.h * (0.15 + q.pos[1] * 0.2);
            q.dot.setAttribute("cx", f1(q.x + dx)); q.dot.setAttribute("cy", f1(q.y + dy)); q.dot.setAttribute("rx", f1(Math.max(1, q.w * 0.12))); q.dot.setAttribute("ry", f1(Math.max(1.2, q.w * 0.18))); q.dot.setAttribute("opacity", f2(v));
            if (o.rings !== false && v > 0.5 && q.w > 10) { const u = ((t * 2.2 + q.ph) % 1), rr = q.w * (0.45 + 0.4 * u), c = [q.x, q.y]; q.arcs.setAttribute("d", `M${f1(c[0] + q.w * 0.55)},${f1(c[1] - rr * 0.6)}a${f1(rr)},${f1(rr)} 0 0,1 0,${f1(rr * 1.2)}M${f1(c[0] - q.w * 0.55)},${f1(c[1] - rr * 0.6)}a${f1(rr)},${f1(rr)} 0 0,0 0,${f1(rr * 1.2)}`); q.arcs.setAttribute("opacity", f2(0.8 * v * (1 - u))); }
            else q.arcs.setAttribute("opacity", 0);
          }
        }
      },
    };
    OBJ.phone_ring.times = (o) => ({ first: o.at ?? 0 });

    // ================================================================ beam_fall — a roof beam crashing down (onto an arm), later prised up
    // { from: [x, y], to: [x, y] (the beam as it LIES, px), w? (px thickness, 6 % of its length), at (it lands), drop? (px it falls, 320),
    //   tilt? (deg it turns while falling, 24), kind?: "timber" (default) | "iron", color?, dust? (true), debris? (n bits with it, 12),
    //   lift?: { at, dur? (0.9), end?: 1 (the `to` end rises; 0 = the `from` end), h? (px, 0.35 × w × 6) }, roll?: { at, dur? (0.7), dx?, dy? }
    //   (shoved off after the lift), shake? (px: the landing jolts the frame — fx.shake is the planner's), layer: "actors", z? }
    OBJ.beam_fall = {
      make(g, o, id) {
        const E = { id: sidE(id) + "bf" }, defs = el("defs", {}, g), r = RE("bf" + (o.seed ?? id));
        E.dust = soft(defs, E.id + "d", "#c9c0b2", "#a39d93", 0.85);
        E.sh = el("ellipse", { fill: "#000", opacity: 0 }, g);
        E.B = el("g", {}, g);
        const [a, b] = [o.from, o.to], L = Math.hypot(b[0] - a[0], b[1] - a[1]), w = o.w ?? Math.max(10, L * 0.06), iron = o.kind === "iron";
        E.L = L; E.w = w; E.ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        const col = o.color || (iron ? "#4a4f54" : "#6e4b2e"), dk = iron ? "#2e3236" : "#4a3019";
        // drawn along +x from 0 to L, centred on y 0
        const jag = (x0, s) => { let d = ""; for (let i = 0; i <= 4; i++) d += `L${f1(x0 + s * (i % 2 ? 6 + r() * 6 : r() * 3))},${f1(-w / 2 + (w * i) / 4)}`; return d; };
        el("path", { d: `M${f1(4)},${f1(-w / 2)}L${f1(L - 4)},${f1(-w / 2)}${jag(L - 4, 1)}L${f1(4)},${f1(w / 2)}${jag(4, -1).replace(/L/g, "L")}Z`, fill: col, stroke: INKE, "stroke-width": f2(Math.max(1.2, w * 0.1)), "stroke-linejoin": "round" }, E.B);
        el("path", { d: `M8,${f1(w * 0.18)}L${f1(L - 8)},${f1(w * 0.18)}`, stroke: dk, "stroke-width": f2(w * 0.32), opacity: 0.55 }, E.B);
        if (iron) { el("path", { d: `M6,${f1(-w * 0.22)}L${f1(L - 6)},${f1(-w * 0.22)}M6,${f1(w * 0.22)}L${f1(L - 6)},${f1(w * 0.22)}`, stroke: "#73797f", "stroke-width": f2(w * 0.08) }, E.B); for (let x = 20; x < L - 10; x += 34) el("circle", { cx: x, cy: 0, r: f2(w * 0.07), fill: "#2b2f33" }, E.B); }
        else { let d = ""; for (let i = 0; i < 5; i++) { const y = -w * 0.3 + (w * 0.6 * i) / 4, x0 = 10 + r() * L * 0.2, x1 = L * (0.55 + r() * 0.4); d += `M${f1(x0)},${f1(y)}C${f1(x0 + 40)},${f1(y + (r() - 0.5) * 3)} ${f1(x1 - 40)},${f1(y + (r() - 0.5) * 3)} ${f1(x1)},${f1(y)}`; } el("path", { d, fill: "none", stroke: dk, "stroke-width": f2(Math.max(0.6, w * 0.06)), opacity: 0.8 }, E.B); for (const u of [0.2, 0.62]) el("ellipse", { cx: f1(L * u), cy: f1((r() - 0.5) * w * 0.3), rx: f1(w * 0.35), ry: f1(w * 0.16), fill: "none", stroke: dk, "stroke-width": f2(w * 0.05) }, E.B); for (const u of [0.08, 0.93]) el("circle", { cx: f1(L * u), cy: f1(-w * 0.2), r: f2(w * 0.06), fill: "#2b2f33" }, E.B); }
        // debris bits + dust puffs at the landing
        E.bits = Array.from({ length: o.debris ?? 12 }, (_, i) => ({ u: r(), vx: (r() - 0.5) * 380, vy: -120 - r() * 260, sp: (r() - 0.5) * 1100, sz: w * (0.18 + r() * 0.35), slate: r() < 0.5, e: el("path", { d: "M-1,-0.6L1,-0.8L0.8,0.7L-0.9,0.5Z", fill: r() < 0.5 ? "#4d5258" : col, stroke: INKE, "stroke-width": 0.1, opacity: 0 }, g) }));
        E.puffs = Array.from({ length: 9 }, () => ({ u: r(), dx: (r() - 0.5), up: r(), e: el("circle", { fill: E.dust, opacity: 0 }, g) }));
        return E;
      },
      draw(E, o, t, on) {
        const [a, b] = [o.from, o.to], at = o.at ?? 0, drop = o.drop ?? 320, T = Math.sqrt((2 * drop) / 2200), u = t < at ? segE(t, at - T, at) : 1;
        E.B.setAttribute("opacity", on && t >= at - T ? 1 : 0); E.sh.setAttribute("opacity", 0);
        let x = a[0], y = a[1], ang = E.ang / D2R;
        if (t < at) { y -= drop * (1 - u * u); ang += (o.tilt ?? 24) * (1 - u); x -= (o.tilt ?? 24) * 0.6 * (1 - u); }
        else { const bt = t - at; if (bt < 0.32) y -= Math.abs(Math.sin((bt / 0.32) * Math.PI)) * E.w * 0.9 * (1 - bt / 0.32); }
        let piv = null, rot = 0, dxy = [0, 0];
        const Lf = o.lift; if (Lf && t >= Lf.at) { const lu = sm(segE(t, Lf.at, Lf.at + (Lf.dur ?? 0.9))), h = Lf.h ?? E.w * 2.2, end1 = (Lf.end ?? 1) === 1; rot = (end1 ? -1 : 1) * Math.atan2(h * lu, E.L) / D2R * (b[0] >= a[0] ? 1 : -1); piv = end1 ? 0 : E.L; }
        const Ro = o.roll; if (Ro && t >= Ro.at) { const ru = sm(segE(t, Ro.at, Ro.at + (Ro.dur ?? 0.7))); dxy = [(Ro.dx ?? E.w * 2.5) * ru, (Ro.dy ?? E.w * 0.6) * ru]; rot *= 1 - ru; }
        E.B.setAttribute("transform", `translate(${f1(x + dxy[0])},${f1(y + dxy[1])}) rotate(${f2(ang)}) ${piv != null ? `rotate(${f2(rot)},${f1(piv)},0)` : ""}`);
        o._z = o.z ?? Math.max(a[1], b[1]) + 3;
        // shadow on the floor while it falls
        if (on && t < at && t >= at - T) { const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2 + E.w * 0.6; E.sh.setAttribute("cx", f1(cx)); E.sh.setAttribute("cy", f1(cy)); E.sh.setAttribute("rx", f1(E.L * 0.5 * (0.6 + 0.4 * u))); E.sh.setAttribute("ry", f1(E.w * 0.6)); E.sh.setAttribute("opacity", f2(0.3 * u)); }
        const age = t - at;
        for (const q of E.bits) { if (!on || age < 0 || age > 2.2) { q.e.setAttribute("opacity", 0); continue; } const px = lerp(a[0], b[0], q.u), floor = lerp(a[1], b[1], q.u) + E.w * 0.6, tl = Math.min(age, 0.9), xx = px + q.vx * tl, yy = Math.min(floor + (q.u - 0.5) * 20, lerp(a[1], b[1], q.u) + q.vy * tl + 0.5 * 1300 * tl * tl); q.e.setAttribute("transform", `translate(${f1(xx)},${f1(yy)}) rotate(${f1(q.sp * tl)}) scale(${f2(q.sz)})`); q.e.setAttribute("opacity", 1); }
        for (const q of E.puffs) { if (!on || o.dust === false || age < 0 || age > 2.6) { q.e.setAttribute("opacity", 0); continue; } const v = age / 2.6, px = lerp(a[0], b[0], q.u) + q.dx * 60 * v, py = lerp(a[1], b[1], q.u) - (10 + 70 * q.up) * Math.sqrt(v); q.e.setAttribute("cx", f1(px)); q.e.setAttribute("cy", f1(py)); q.e.setAttribute("r", f1(E.w * (1.2 + 3.2 * Math.sqrt(v)))); q.e.setAttribute("opacity", f2(0.85 * (1 - v) * Math.min(1, age * 8))); }
      },
    };

    // ================================================================ dust_plume — the dust cloud standing over a ruin "like a flag"
    // { x, y (the base centre), w? (base width px, 300), h? (height px, 520), at? (it starts rising), rise? (s to full height, 4), lean? (px the
    //   top drifts with the wind, 220), flag? (px the top streams out sideways, 0.9 × lean), n? (puffs, 46), speed? (s a puff takes base → top, 10),
    //   color? ("#bdb6aa"), shade? ("#8e877c"), alpha? (0.8), base? (false; true: a lumpy cartoon base with an outline), seed? }
    OBJ.dust_plume = {
      make(g, o, id) {
        const E = { id: sidE(id) + "dp" }, defs = el("defs", {}, g), r = RE("dp" + (o.seed ?? id));
        E.fL = soft(defs, E.id + "l", o.color || "#bdb6aa", o.color || "#bdb6aa", 1); E.fD = soft(defs, E.id + "s", o.shade || "#8e877c", o.shade || "#8e877c", 1);
        E.G = el("g", { opacity: o.alpha ?? 0.8 }, g);
        E.P = Array.from({ length: o.n ?? 46 }, () => ({ ph: r(), off: r() - 0.5, sz: 0.7 + 0.6 * r(), dk: r() < 0.35, e: null }));
        E.P.forEach((p) => { p.e = el("circle", { fill: p.dk ? E.fD : E.fL, opacity: 0 }, E.G); });
        if (o.base) { E.bO = el("path", { fill: "none", stroke: "#5b564f", "stroke-width": 2.4, opacity: 0 }, g); E.bF = el("path", { fill: o.color || "#bdb6aa", opacity: 0 }, g); E.bH = el("path", { fill: "#d6d0c4", opacity: 0 }, g); E.bl = Array.from({ length: 9 }, () => ({ u: r(), s: 0.6 + 0.5 * r(), ph: r() * 6 })); }
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? o.alpha ?? 0.8 : 0);
        const x = o.x ?? 960, y = o.y ?? 700, w = o.w ?? 300, h = o.h ?? 520, tt = t - (o.at ?? 0), grow = clamp(tt / (o.rise ?? 4), 0, 1), lean = o.lean ?? 220, flag = o.flag ?? lean * 0.9, sp = o.speed ?? 10;
        const C = (u) => [x + lean * Math.pow(u, 1.7) + flag * Math.pow(Math.max(0, u - 0.62) / 0.38, 1.4), y - h * u];
        for (const p of E.P) {
          if (!on || tt < 0) { p.e.setAttribute("opacity", 0); continue; }
          const u = ((tt / sp + p.ph) % 1 + 1) % 1, top = Math.max(0.08, grow);
          if (u > top) { p.e.setAttribute("opacity", 0); continue; }
          const c = C(u), wid = w * (0.5 + 0.8 * u) * (u > 0.62 ? 1 + 1.6 * (u - 0.62) : 1), rr = w * 0.32 * p.sz * (0.7 + 1.1 * u);
          const px = c[0] + p.off * wid + Math.sin(t * 0.4 + p.ph * 9) * 8, py = c[1] + (u > 0.62 ? p.off * 40 : 0);
          p.e.setAttribute("cx", f1(px)); p.e.setAttribute("cy", f1(py)); p.e.setAttribute("r", f1(rr));
          p.e.setAttribute("opacity", f2(Math.min(1, u / 0.08) * (1 - Math.pow(u / top, 3) * 0.75) * (u > 0.8 ? 1 - (u - 0.8) / 0.2 * 0.7 : 1)));
        }
        if (E.bO) {
          if (!on || tt < 0) { for (const e of [E.bO, E.bF, E.bH]) e.setAttribute("opacity", 0); return; }
          let d = "", dh = ""; const k = Math.min(1, tt / 1.2);
          for (const b of E.bl) { const bx = x + (b.u - 0.5) * w * 1.1, br = w * 0.17 * b.s * k * (1 + 0.05 * Math.sin(t * 0.8 + b.ph)), by = y - br * 0.6; d += circ(bx, by, br); dh += circ(bx - br * 0.2, by - br * 0.35, br * 0.55); }
          E.bO.setAttribute("d", d); E.bF.setAttribute("d", d); E.bH.setAttribute("d", dh);
          E.bO.setAttribute("opacity", 0.8); E.bF.setAttribute("opacity", 1); E.bH.setAttribute("opacity", 0.55);
        }
      },
    };

    // ================================================================ mouth_blast — fire out of a tunnel mouth ("the tunnel breathes in, and then fire comes out")
    // { mouths: [{ x, y (the opening's floor centre), w, h (the opening), dir?: [dx, dy] (the way out, screen; default [0, 1] = at the camera),
    //   reach? (px the fireball throws out, 1.6 × w), up? (px the smoke climbs, 520), s? }], at (the bang), breathe? (s before at: the dark
    //   draw-in, 0.7), dur? (s of fireball, 2.4), burn? (true: flames keep licking out of the opening), smoke? (true), glow? ("#ffb050"), seed?,
    //   front? (true: drawn in the front layer, over a plate_fade to the burning twin; false = the object layer), puff? (46: the biggest fireball
    //   puff's radius in units at the mouth's s — a wide mouth seen close throws more, not fatter, balls) }
    OBJ.mouth_blast = {
      make(g, o, id) {
        if (o.front !== false && o._stage && o._stage.front && g.parentNode !== o._stage.front) o._stage.front.appendChild(g); // over plate_fade twins (the painted fire) and the occluders
        const E = { id: sidE(id) + "mb", M: [] }, defs = el("defs", {}, g);
        E.gl = soft(defs, E.id + "g", "#ffe7a0", o.glow || "#ffb050", 0.9); E.dk = soft(defs, E.id + "k", "#000000", "#000000", 0.85); E.sk = soft(defs, E.id + "s", "#2b2624", "#2b2624", 0.95);
        (o.mouths || []).forEach((m, k) => {
          const r = RE("mb" + (o.seed ?? id) + k), M = { m, G: el("g", {}, g) };
          M.glow = el("ellipse", { fill: E.gl, opacity: 0 }, M.G); M.dark = el("ellipse", { fill: E.dk, opacity: 0 }, M.G);
          M.specks = el("path", { fill: "none", stroke: "#3a3a30", "stroke-width": 1.4, "stroke-linecap": "round", opacity: 0 }, M.G);
          M.smoke = Array.from({ length: 16 }, () => ({ ph: r(), off: r() - 0.5, sz: 0.7 + 0.6 * r(), e: el("circle", { fill: E.sk, opacity: 0 }, M.G) }));
          M.puffs = Array.from({ length: 34 }, () => ({ a: (r() - 0.5) * 1.4, v: 0.45 + 0.6 * r(), d: r() * 0.4, sz: 0.55 + 0.7 * r(), rise: r(), hi: r() })).sort((p, q) => p.d - q.d);
          M.pe = M.puffs.map(() => ({ b: el("circle", { stroke: "#6e1b0b", opacity: 0 }, M.G), c: el("circle", { opacity: 0 }, M.G) }));
          M.flick = el("path", { fill: "#ff9a2a", stroke: "#7a1d0a", "stroke-width": 1.2, opacity: 0 }, M.G); M.flickC = el("path", { fill: "#ffd34d", opacity: 0 }, M.G);
          M.tongues = Array.from({ length: 6 }, (_, i) => ({ u: (i + 0.5) / 6 + (r() - 0.5) * 0.08, ph: r() * 6, L: 0.6 + 0.6 * r() }));
          M.sp = Array.from({ length: 10 }, () => ({ u: r(), a: r() * 6.283, d: 0.6 + r() * 0.6 }));
          E.M.push(M);
        });
        return E;
      },
      draw(E, o, t, on) {
        const at = o.at ?? 1, br = o.breathe ?? 0.7, dur = o.dur ?? 2.4;
        for (const M of E.M) {
          const m = M.m, w = m.w ?? 120, h = m.h ?? 90, s = m.s ?? w / 120, cx = m.x, cy = m.y - h * 0.45, dir = m.dir || [0, 1], dl = Math.hypot(dir[0], dir[1]) || 1, dv = [dir[0] / dl, dir[1] / dl], reach = m.reach ?? w * 1.6;
          M.G.setAttribute("opacity", on ? 1 : 0); if (!on) continue;
          // the breath in: the opening darkens, specks streak in
          const bu = segE(t, at - br, at), dk = t < at ? bu : Math.max(0, 1 - (t - at) * 8);
          M.dark.setAttribute("cx", f1(cx)); M.dark.setAttribute("cy", f1(cy)); M.dark.setAttribute("rx", f1(w * 0.5)); M.dark.setAttribute("ry", f1(h * 0.5)); M.dark.setAttribute("opacity", f2(0.55 * dk));
          if (t >= at - br && t < at) { let d = ""; const r = RE("spk" + m.x); for (let i = 0; i < 14; i++) { const a = r() * 6.283, d0 = w * (0.9 + r() * 1.6) * (1 - bu * (0.6 + 0.4 * r())), px = cx + Math.cos(a) * d0, py = cy + Math.sin(a) * d0 * 0.6, L = 6 * s + 10 * s * bu; d += `M${f1(px)},${f1(py)}l${f1(-Math.cos(a) * L)},${f1(-Math.sin(a) * L * 0.6)}`; } M.specks.setAttribute("d", d); M.specks.setAttribute("opacity", f2(0.7 * bu)); } else M.specks.setAttribute("opacity", 0);
          // the glow on everything round it
          const age = t - at, flash = age >= 0 ? Math.exp(-age * 1.6) : 0, burnK = o.burn === false ? 0 : age > 0 ? clamp(age / 1.5, 0, 1) : 0;
          M.glow.setAttribute("cx", f1(cx + dv[0] * reach * 0.3)); M.glow.setAttribute("cy", f1(cy + dv[1] * reach * 0.25)); M.glow.setAttribute("rx", f1(w * (2 + 2.5 * flash))); M.glow.setAttribute("ry", f1(h * (1.5 + 1.8 * flash))); M.glow.setAttribute("opacity", f2(age >= 0 ? Math.min(1, 0.9 * flash + 0.35 * burnK * (0.85 + 0.15 * Math.sin(t * 13))) : 0));
          // the fireball: lobed puffs thrown out of the opening along dir — each its own cartoon ball (dark-red outline), white-hot → yellow →
          // orange → red as it ages, then a dark smoke ball rising (older puffs behind)
          const FC = (u) => (u < 0.12 ? "#fff3c4" : u < 0.3 ? "#ffd34d" : u < 0.5 ? "#ffa22e" : u < 0.68 ? "#f06a22" : u < 0.8 ? "#b8401c" : "#3a302c");
          M.puffs.forEach((p, i) => {
            const pe = M.pe[i], lt = age - p.d, life = dur * (0.65 + 0.5 * p.v);
            if (age < 0 || lt < 0 || lt > life) { pe.b.setAttribute("opacity", 0); pe.c.setAttribute("opacity", 0); return; }
            const u = lt / life, ex = 1 - Math.pow(1 - Math.min(1, lt / (life * 0.5)), 2.2), ca = Math.cos(p.a), sa = Math.sin(p.a);
            const ox = (dv[0] * ca - dv[1] * sa) * reach * p.v * ex, oy = (dv[1] * ca + dv[0] * sa) * reach * p.v * ex * 0.7 - u * u * 160 * s * (0.5 + p.rise);
            const Rr = Math.min(w * (0.11 + 0.2 * ex), (o.puff ?? 46) * s * (0.6 + ex)) * p.sz * (u > 0.8 ? 1 + (u - 0.8) * 2 : 1), x = cx + ox, y = cy + oy, smk = u >= 0.8;
            pe.b.setAttribute("cx", f1(x)); pe.b.setAttribute("cy", f1(y)); pe.b.setAttribute("r", f1(Rr)); pe.b.setAttribute("fill", FC(u)); pe.b.setAttribute("stroke", smk ? "#1d1816" : "#6e1b0b"); pe.b.setAttribute("stroke-width", f2(Math.max(1, 2.2 * s)));
            pe.b.setAttribute("opacity", f2(smk ? 0.9 * (1 - (u - 0.8) / 0.2) : 1));
            if (!smk && u < 0.6) { pe.c.setAttribute("cx", f1(x - Rr * 0.18)); pe.c.setAttribute("cy", f1(y - Rr * 0.2)); pe.c.setAttribute("r", f1(Rr * 0.5)); pe.c.setAttribute("fill", u < 0.3 ? "#ffffff" : "#ffe48a"); pe.c.setAttribute("opacity", f2(0.75 * (1 - u / 0.6))); } else pe.c.setAttribute("opacity", 0);
          });
          // flames still licking out of the opening (the top of the arch) + black smoke climbing
          if (burnK > 0) { let d = "", dc = ""; for (const q of M.tongues) { const du = q.u - 0.5, bx = cx + du * w * 0.86, by = m.y - h * (1 - 1.5 * du * du) + h * 0.08, Lq = h * 0.42 * q.L * burnK * (0.8 + 0.25 * Math.sin(t * 9 + q.ph)), sw = w * 0.085; const tip = [bx + du * Lq * 0.9 + dv[0] * Lq * 0.4 + Math.sin(t * 7 + q.ph) * 5 * s, by - Lq * 0.85]; d += `M${f1(bx - sw)},${f1(by)}C${f1(bx - sw * 1.8)},${f1(by - Lq * 0.45)} ${f1(tip[0] - sw * 0.6)},${f1(tip[1] + Lq * 0.3)} ${f1(tip[0])},${f1(tip[1])}C${f1(tip[0] + sw * 0.5)},${f1(tip[1] + Lq * 0.4)} ${f1(bx + sw * 1.8)},${f1(by - Lq * 0.4)} ${f1(bx + sw)},${f1(by)}Z`; dc += `M${f1(bx - sw * 0.5)},${f1(by)}Q${f1(bx)},${f1(by - Lq * 0.4)} ${f1((bx + tip[0]) / 2)},${f1((by + tip[1]) / 2 + Lq * 0.2)}Q${f1(bx + sw * 0.4)},${f1(by - Lq * 0.2)} ${f1(bx + sw * 0.5)},${f1(by)}Z`; } M.flick.setAttribute("d", d); M.flickC.setAttribute("d", dc); M.flick.setAttribute("opacity", 1); M.flickC.setAttribute("opacity", 1); }
          else { M.flick.setAttribute("opacity", 0); M.flickC.setAttribute("opacity", 0); }
          for (const p of M.smoke) { if (o.smoke === false || age < 0.3) { p.e.setAttribute("opacity", 0); continue; } const sp = 4.5, u = (((age - 0.3) / sp + p.ph) % 1), grow = clamp((age - 0.3) / 2.5, 0, 1); if (u > Math.max(0.1, grow)) { p.e.setAttribute("opacity", 0); continue; } const up = m.up ?? 520 * s, px = cx + dv[0] * reach * 0.25 + p.off * w * (0.6 + 1.6 * u) + u * u * 90 * s, py = cy - h * 0.4 - up * u; p.e.setAttribute("cx", f1(px)); p.e.setAttribute("cy", f1(py)); p.e.setAttribute("r", f1(w * 0.3 * p.sz * (0.7 + 1.6 * u))); p.e.setAttribute("opacity", f2(Math.min(1, u * 8) * (1 - u * 0.6))); }
        }
      },
    };
    OBJ.mouth_blast.times = (o) => ({ breathe: (o.at ?? 1) - (o.breathe ?? 0.7), bang: o.at ?? 1 });

    // ================================================================ live_line — a live power line snapping loose and dropping into water
    // { from: [x, y] (the end that tears off the frame), to: [x, y] (the end still fixed), at (the snap), drop: [x, y] (the loose end lands),
    //   dur? (0.85 s fall), sag? (px, 0.08 × span), w? (4), color? ("#1c1f22"), sparks? (true), arc?: true (crackling at the live end once
    //   it lies in the water) , until? }
    OBJ.live_line = {
      make(g, o, id) {
        const E = { id: sidE(id) + "ll" }, defs = el("defs", {}, g);
        E.bl = blurF(defs, E.id + "b", 3); E.gl = soft(defs, E.id + "g", "#ffffff", "#7fd3ff", 0.95);
        E.lg = el("path", { fill: "none", stroke: "#7fd3ff", "stroke-width": (o.w ?? 4) * 3, "stroke-linecap": "round", opacity: 0, filter: E.bl }, g);
        E.ink = el("path", { fill: "none", stroke: INKE, "stroke-width": (o.w ?? 4) + 1.6, "stroke-linecap": "round" }, g);
        E.p = el("path", { fill: "none", stroke: o.color || "#1c1f22", "stroke-width": o.w ?? 4, "stroke-linecap": "round" }, g);
        E.halo = el("circle", { fill: E.gl, opacity: 0 }, g);
        E.sp = el("path", { fill: "none", stroke: "#fff3c4", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, g);
        E.arc = el("path", { fill: "none", stroke: "#e8f8ff", "stroke-width": 2, opacity: 0 }, g); E.arcG = el("path", { fill: "none", stroke: "#7fd3ff", "stroke-width": 6, opacity: 0, filter: E.bl }, g);
        return E;
      },
      draw(E, o, t, on) {
        for (const e of [E.ink, E.p]) e.setAttribute("opacity", on ? 1 : 0);
        if (!on) { for (const e of [E.halo, E.sp, E.arc, E.arcG, E.lg]) e.setAttribute("opacity", 0); return; }
        const A = o.to, F0 = o.from, D = o.drop || [F0[0], F0[1] + 300], at = o.at ?? 1, dur = o.dur ?? 0.85, span = Math.hypot(F0[0] - A[0], F0[1] - A[1]);
        let end = F0, sag = o.sag ?? span * 0.08, wig = 0;
        if (t >= at) { const u = segE(t, at, at + dur), e = u * u; const mid = [lerp(F0[0], D[0], 0.5) + (D[0] - A[0]) * 0.25, Math.min(F0[1], D[1]) - 20]; end = [(1 - e) * (1 - e) * F0[0] + 2 * (1 - e) * e * mid[0] + e * e * D[0], (1 - e) * (1 - e) * F0[1] + 2 * (1 - e) * e * mid[1] + e * e * D[1]]; wig = Math.sin((t - at) * 26) * 40 * Math.exp(-(t - at) * 3); sag = lerp(sag, Math.hypot(D[0] - A[0], D[1] - A[1]) * 0.18, u); }
        const m = [(A[0] + end[0]) / 2 + wig * 0.4, (A[1] + end[1]) / 2 + sag + wig];
        const d = `M${f1(A[0])},${f1(A[1])}Q${f1(m[0])},${f1(m[1])} ${f1(end[0])},${f1(end[1])}`; E.ink.setAttribute("d", d); E.p.setAttribute("d", d); E.lg.setAttribute("d", d); E.lg.setAttribute("opacity", t >= at && (o.until == null || t < o.until) ? f2(0.45 + 0.35 * Math.abs(Math.sin(t * 23))) : 0);
        // sparks: the snap at the frame, a trail while it falls, the landing + spitting in the water
        const age = t - at; let sd = "";
        if (o.sparks !== false && age >= 0) { sd += sparkD(F0[0], F0[1], age, 0.6, 18, 1, "lls", null, null); if (age < dur) sd += sparkD(end[0], end[1], ((age * 20) % 1) * 0.12, 0.3, 4, 0.7, "llt" + Math.floor(age * 20), null, null); const la = age - dur; if (la >= 0) { sd += sparkD(D[0], D[1], la, 0.7, 22, 1.2, "lll", -Math.PI / 2, 2.4); const k = Math.floor(la * 7); sd += sparkD(D[0], D[1], la - k / 7, 0.3, 6, 0.8, "llr" + k, -Math.PI / 2, 2.6); } }
        E.sp.setAttribute("d", sd); E.sp.setAttribute("opacity", sd ? 1 : 0);
        const live = age >= 0 && (o.until == null || t < o.until), fl = live ? 0.6 + 0.4 * Math.abs(Math.sin(t * 37) * Math.sin(t * 11)) : 0;
        E.halo.setAttribute("cx", f1(end[0])); E.halo.setAttribute("cy", f1(end[1])); E.halo.setAttribute("r", f1(28 * (age < 0.1 ? 2.5 : 1))); E.halo.setAttribute("opacity", f2(live ? fl : 0));
        if (o.arc !== false && live) { const r = RE("arc" + Math.floor(t * 24)); let a = `M${f1(end[0])},${f1(end[1])}`; let x = end[0], y = end[1]; for (let i = 0; i < 6; i++) { x += (r() - 0.5) * 36; y += (r() - 0.3) * 14; a += `L${f1(x)},${f1(y)}`; } x = end[0]; y = end[1]; a += `M${f1(x)},${f1(y)}`; for (let i = 0; i < 5; i++) { x += (r() - 0.5) * 30; y -= r() * 16; a += `L${f1(x)},${f1(y)}`; } E.arc.setAttribute("d", a); E.arcG.setAttribute("d", a); E.arc.setAttribute("opacity", f2(fl)); E.arcG.setAttribute("opacity", f2(0.8 * fl)); }
        else { E.arc.setAttribute("opacity", 0); E.arcG.setAttribute("opacity", 0); }
      },
    };
    OBJ.live_line.times = (o) => ({ snap: o.at ?? 1, lands: (o.at ?? 1) + (o.dur ?? 0.85) });

    // ================================================================ water_surge — white light running across flooded ground from a point
    // { id, from: [x, y], area: poly (the water; nothing outside it), at, speed? (px/s, 1100), dur? (s live, 2.6), veins? (14), flatten? (0.45:
    //   veins squashed onto the ground plane), color? ("#eef9ff"), glow? ("#7fd3ff"), sheet? (0.45: the water's glow), seed? }
    //   Crowd kill wave `{ shock: "<surge id>", style? ("fold"), fall? (0.7), jitter? (0.06), frac? }` — each dead one standing IN the area
    //   stops and folds into the water as the light front reaches its feet (the ones on dry ground keep going). `dead_sea { shock }` too.
    //   Actors: `kill?: [actor keys]` on the surge → a `down` (fold) step when the front reaches each one's feet (if in the area).
    const surgeOf = (S, id) => { const ob = S && S.objs.find((q) => q.o.type === "water_surge" && q.o.id === id); return ob ? ob.o : null; };
    const surgeT = (o, p) => (inPoly(p, o.area || [[0, 0], [1920, 0], [1920, 1080], [0, 1080]]) ? (o.at ?? 0) + Math.hypot(p[0] - o.from[0], (p[1] - o.from[1]) / (o.flatten ?? 0.45)) / (o.speed ?? 1100) : null);
    OBJ.water_surge = {
      make(g, o, id) {
        const E = { id: sidE(id) + "ws" }, defs = el("defs", {}, g), r = RE("ws" + (o.seed ?? id)), cp = el("clipPath", { id: E.id + "c" }, defs);
        el("path", { d: polyD(o.area || [[0, 0], [1920, 0], [1920, 1080], [0, 1080]]) }, cp);
        E.bl = blurF(defs, E.id + "b", 5);
        E.rg = el("radialGradient", { id: E.id + "r", gradientUnits: "userSpaceOnUse", cx: o.from[0], cy: o.from[1], r: 10 }, defs);
        el("stop", { offset: 0, "stop-color": "#ffffff", "stop-opacity": 0.95 }, E.rg); el("stop", { offset: 0.7, "stop-color": o.glow || "#7fd3ff", "stop-opacity": 0.55 }, E.rg); el("stop", { offset: 1, "stop-color": o.glow || "#7fd3ff", "stop-opacity": 0 }, E.rg);
        E.G = el("g", { "clip-path": `url(#${E.id}c)` }, g);
        E.sheet = el("path", { d: polyD(o.area || [[0, 0], [1920, 0], [1920, 1080], [0, 1080]]), fill: `url(#${E.id}r)`, opacity: 0 }, E.G);
        // the veins: forked jagged lines out of `from` (points with their distance along)
        const fl = o.flatten ?? 0.45, V = [];
        const grow = (x, y, a, len, d0, depth) => { const pts = [[x, y, d0]]; let cx = x, cy = y, d = d0; const n = Math.max(3, Math.round(len / 34)); for (let i = 0; i < n; i++) { a += (r() - 0.5) * 0.9; const st = len / n; cx += Math.cos(a) * st; cy += Math.sin(a) * st * fl; d += st; pts.push([cx, cy, d]); if (depth < 2 && r() < 0.28) grow(cx, cy, a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), len * (0.35 + r() * 0.3), d, depth + 1); } V.push({ pts, w: depth === 0 ? 2.6 : depth === 1 ? 1.7 : 1.1 }); };
        const nv = o.veins ?? 14; for (let i = 0; i < nv; i++) grow(o.from[0], o.from[1], (i / nv) * 6.283 + (r() - 0.5) * 0.4, 700 + r() * 900, 0, 0);
        E.V = V;
        E.vg = el("path", { fill: "none", stroke: o.glow || "#7fd3ff", "stroke-width": 9, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0, filter: E.bl }, E.G);
        E.v = V.map((q) => el("path", { fill: "none", stroke: o.color || "#eef9ff", "stroke-width": q.w, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, E.G));
        E.cr = el("path", { fill: "none", stroke: "#f2fbff", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, g); // crackles on the bodies
        return E;
      },
      draw(E, o, t, on, S) {
        const at = o.at ?? 0, age = t - at, dur = o.dur ?? 2.6, live = on && age >= 0 && age < dur + 0.5, front = Math.max(0, age) * (o.speed ?? 1100), fade = age > dur ? 1 - (age - dur) / 0.5 : 1;
        E.G.setAttribute("opacity", live ? 1 : 0); if (!live) { E.cr.setAttribute("opacity", 0); return; }
        const fl = (0.55 + 0.45 * Math.abs(Math.sin(t * 31) * Math.sin(t * 7.3 + 1))) * fade;
        E.rg.setAttribute("r", f1(Math.max(10, front * 1.05))); E.sheet.setAttribute("opacity", f2((o.sheet ?? 0.45) * fl));
        let all = "";
        E.V.forEach((q, i) => { let d = ""; for (let j = 0; j < q.pts.length; j++) { const p = q.pts[j]; if (p[2] > front) { if (j > 0) { const a = q.pts[j - 1], u = (front - a[2]) / (p[2] - a[2]); d += `L${f1(lerp(a[0], p[0], u))},${f1(lerp(a[1], p[1], u))}`; } break; } d += (j ? "L" : "M") + f1(p[0]) + "," + f1(p[1]); } E.v[i].setAttribute("d", d); E.v[i].setAttribute("opacity", f2(fl)); all += d; });
        E.vg.setAttribute("d", all); E.vg.setAttribute("opacity", f2(0.85 * fl));
        // crackles on every body the front has reached (crowd members with kill.shock = this surge), 0.35 s each
        let cd = "";
        if (S) for (const c of S.crowds) { const ws = (Array.isArray(c.C.kill) ? c.C.kill : c.C.kill ? [c.C.kill] : []).filter((W) => W.shock === o.id); if (!ws.length || !c.C._kills) continue; c.C._kills.forEach((K, i) => { if (!K || !K._sh || t < K.t - 0.05 || t > K.t + 0.35) return; const p = crowdState(c.C, c.m[i], K.t), r = RE("cr" + i + Math.floor(t * 20)); let x = p.x, y = p.y; cd += `M${f1(x)},${f1(y)}`; for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 16; y -= 8 + r() * 14; cd += `L${f1(x)},${f1(y)}`; } }); }
        E.cr.setAttribute("d", cd); E.cr.setAttribute("opacity", cd ? f2(fl) : 0);
      },
    };
    OBJ.water_surge.times = (o) => ({ start: o.at ?? 0, across: (o.at ?? 0) + 1920 / (o.speed ?? 1100) });
    Object.defineProperty(OBJ, "__sp01Ekills", { enumerable: false, value: (C, members, W, out) => {
      const S = CUR, o = surgeOf(S, W.shock); if (!o) return;
      members.forEach((m, i) => {
        if (out[i] != null || ((m.ph * 613.7) % 1) >= (W.frac ?? 1)) return;
        const p0 = crowdState(C, m, o.at ?? 0); let tk = surgeT(o, [p0.x, p0.y]); if (tk == null) return;
        const p1 = crowdState(C, m, tk), t2 = surgeT(o, [p1.x, p1.y]); if (t2 == null) return; tk = t2 + ((m.ph * 131.7) % 1) * (W.jitter ?? 0.06);
        out[i] = { t: tk, style: W.style || "fold", fx: false, dur: W.fall ?? 0.7, _sh: true };
      });
    } });

    // ================================================================ dead_sea — the far rows of a wading horde (tiny dead, ankle-deep, shocked)
    // { quad: [farL, farR, nearR, nearL], rows? (14), per? (40 at the near edge), size?: [far px, near px] (default the plate scale), toward?:
    //   [x, y] (they shamble toward it), speed? (px/s at the near edge, 14), at?, shock?: "<water_surge id>", water? (true: rings at the feet),
    //   holes?: [[x, y, r]], seed? } — each = a grey-green head + a short dark body + two arms forward; shocked: a white flash, then it folds
    //   into the water and lies there as a low dark lump with a ring.
    OBJ.dead_sea = {
      make(g, o, id) {
        const S = o._stage, E = { G: el("g", {}, g), P: [] }, [fL, fR, nR, nL] = o.quad, rows = o.rows ?? 14, per = o.per ?? 40, r = RE("ds" + (o.seed ?? id));
        const sz0 = o.size ? o.size[0] : 100 * scaleAt(S.plate, (fL[1] + fR[1]) / 2, (fL[0] + fR[0]) / 2), sz1 = o.size ? o.size[1] : 100 * scaleAt(S.plate, (nL[1] + nR[1]) / 2, (nL[0] + nR[0]) / 2);
        for (let q = 0; q < rows; q++) {
          const v = rows > 1 ? q / (rows - 1) : 1, vv = Math.pow(v, 1.4), L = [lerp(fL[0], nL[0], vv), lerp(fL[1], nL[1], vv)], R = [lerp(fR[0], nR[0], vv), lerp(fR[1], nR[1], vv)], sz = lerp(sz0, sz1, vv);
          const n = Math.max(3, Math.round(per * (Math.hypot(R[0] - L[0], R[1] - L[1]) / Math.max(1, Math.hypot(nR[0] - nL[0], nR[1] - nL[1]))) * (sz1 / Math.max(1, sz)) * 0.9));
          for (let i = 0; i < n; i++) { const u = (i + 0.5 + (r() - 0.5) * 0.8) / n, x = lerp(L[0], R[0], u), y = lerp(L[1], R[1], u) + (r() - 0.5) * sz * 0.15; if ((o.holes || []).some(([hx, hy, hr]) => Math.hypot(x - hx, (y - hy) * 2) < hr)) continue; E.P.push({ x, y, sz, ph: r() * 6.283, w: r(), k: E.P.length }); }
        }
        E.P.sort((a, b) => a.y - b.y);
        E.ring = el("path", { fill: "none", stroke: "#cfe4ea", "stroke-width": 0.8, opacity: 0.55 }, E.G);
        E.body = el("path", { fill: "none", stroke: INKE, "stroke-linecap": "round" }, E.G);
        E.heads = el("path", { fill: "#9fb08f", stroke: INKE }, E.G);
        E.lump = el("path", { fill: "none", stroke: INKE, "stroke-linecap": "round" }, E.G);
        E.flash = el("path", { fill: "none", stroke: "#f2fbff", "stroke-width": 1.2, opacity: 0 }, E.G);
        return E;
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const so = o.shock ? surgeOf(S, o.shock) : null, tw = o.toward, sp = o.speed ?? 14, tt = Math.max(0, t - (o.at ?? 0));
        let b = "", h = "", lp = "", rg = "", fl = "", mx = 0;
        for (const P of E.P) {
          const s = P.sz, k = s / 100;
          let x = P.x, y = P.y; if (tw) { const dx = tw[0] - x, dy = tw[1] - y, L = Math.hypot(dx, dy) || 1, d = Math.min(L * 0.9, sp * (s / ((o.size && o.size[1]) || s)) * tt * (0.7 + 0.6 * P.w)); x += (dx / L) * d; y += (dy / L) * d * 0.5; }
          let tk = null; if (so) { if (P._tk === undefined) P._tk = surgeT(so, [P.x, P.y]); tk = P._tk != null ? P._tk + P.w * 0.05 : null; if (tk != null && tw) { const dx = tw[0] - P.x, dy = tw[1] - P.y, L = Math.hypot(dx, dy) || 1, d = Math.min(L * 0.9, sp * (s / ((o.size && o.size[1]) || s)) * Math.max(0, tk - (o.at ?? 0)) * (0.7 + 0.6 * P.w)); if (t >= tk) { x = P.x + (dx / L) * d; y = P.y + (dy / L) * d * 0.5; } } }
          const dead = tk != null && t >= tk, fu = dead ? sm(segE(t, tk + 0.12, tk + 0.8)) : 0;
          if (o.water !== false) rg += `M${f1(x - s * 0.13)},${f1(y)}a${f1(s * 0.13)},${f1(s * 0.035)} 0 1,0 ${f1(s * 0.26)},0a${f1(s * 0.13)},${f1(s * 0.035)} 0 1,0 ${f1(-s * 0.26)},0`;
          if (fu >= 1) { const d0 = tw ? Math.sign(tw[0] - x) || 1 : 1; lp += `M${f1(x - d0 * s * 0.2)},${f1(y)}q${f1(d0 * s * 0.12)},${f1(-s * 0.09)} ${f1(d0 * s * 0.3)},${f1(-s * 0.02)}`; h += circ(x + d0 * s * 0.16, y - s * 0.04, s * 0.075); continue; }
          const sway = dead ? 0 : Math.sin(t * 2.4 + P.ph) * s * 0.025, bob = dead ? 0 : Math.abs(Math.sin(t * 2.4 + P.ph)) * s * 0.02;
          const lean = fu * 1.35, dirx = tw ? Math.sign(tw[0] - x) || 1 : 1, hd = s * 0.62 * (1 - fu * 0.55);
          const top = [x + sway + Math.sin(lean) * hd * dirx * 0.6, y - bob - Math.cos(lean) * hd + fu * s * 0.12], hr = s * 0.1;
          b += `M${f1(x)},${f1(y - s * 0.02)}L${f1(top[0])},${f1(top[1] + hr)}`;
          const ar = [top[0] + dirx * s * 0.2, top[1] + hr * 2.6 + fu * s * 0.1]; b += `M${f1(top[0])},${f1(top[1] + hr * 2.2)}L${f1(ar[0])},${f1(ar[1])}M${f1(top[0])},${f1(top[1] + hr * 2.6)}L${f1(ar[0] - dirx * s * 0.02)},${f1(ar[1] + s * 0.04)}`;
          h += circ(top[0], top[1], hr);
          if (dead && t < tk + 0.14) fl += circ(top[0], top[1], hr * 1.35);
          mx = Math.max(mx, s);
        }
        const sw = Math.max(0.8, mx * 0.02);
        E.body.setAttribute("d", b); E.body.setAttribute("stroke-width", f2(sw * 1.5)); E.heads.setAttribute("d", h); E.heads.setAttribute("stroke-width", f2(sw * 0.7)); E.lump.setAttribute("d", lp); E.lump.setAttribute("stroke-width", f2(sw * 1.5)); E.ring.setAttribute("d", rg); E.flash.setAttribute("d", fl); E.flash.setAttribute("opacity", fl ? 0.8 : 0);
      },
    };

    // ================================================================ charge_cable — Nine's heavy charging cable from the port under his ribs
    // { actor, to: [x, y] | { obj, pt } | { actor, hand } (the clamp / the other end), port?: "rib" (default: under his ribs, left side) |
    //   "hand0" | [ux, uy] (rig units), pair? (true: two cables), sag? (px), w? (px; default 2.4 units at his scale), color? ("#1b1d20"),
    //   clamp? (true: a big copper clamp at `to`), flow?: true | [[t0, t1]] (pale-blue pulses run along it INTO him while it charges), surge?:
    //   t | { at, dur? (0.35) } (a white-hot flash races from `to` up the cable into his chest: sparks at both ends, the cable glows orange and
    //   smokes after), unplug?: t (the plug pops out: the free end drops to the floor where he stood then; unplugDx? px) }
    const portPt = (J, o) => { if (Array.isArray(o.port)) return o.port; if (o.port === "hand0") return J.hand[0]; const c = lerpP2(J.neck, J.hip, 0.7), side = J.view === "front" ? Math.sign(J.hand[0][0] - J.neck[0]) * 3.2 : J.view === "back" ? 0 : 1.6; return [c[0] + side, c[1]]; };
    const lerpP2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    OBJ.charge_cable = {
      make(g, o, id) {
        const E = { id: sidE(id) + "cc" }, defs = el("defs", {}, g);
        E.bl = blurF(defs, E.id + "b", 3); E.gl = soft(defs, E.id + "g", "#ffffff", "#9fe6ff", 0.9);
        const n = o.pair === false ? 1 : 2;
        E.C = Array.from({ length: n }, () => ({ ink: el("path", { fill: "none", stroke: INKE, "stroke-linecap": "round" }, g), p: el("path", { fill: "none", stroke: o.color || "#1b1d20", "stroke-linecap": "round" }, g), hot: el("path", { fill: "none", stroke: "#ff9a3a", "stroke-linecap": "round", opacity: 0 }, g), fl: el("path", { fill: "none", stroke: "#bff0ff", "stroke-linecap": "round", opacity: 0 }, g), sg: el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0, filter: E.bl }, g) }));
        E.plug = el("path", { fill: "#2a2e33", stroke: INKE, "stroke-linejoin": "round" }, g); E.plugG = el("circle", { fill: E.gl, opacity: 0 }, g);
        E.clamp = el("path", { fill: "#b8742f", stroke: INKE, "stroke-linejoin": "round" }, g); E.clampH = el("path", { fill: "#c8322a", stroke: INKE, "stroke-linejoin": "round" }, g);
        E.sp = el("path", { fill: "none", stroke: "#fff3c4", "stroke-width": 1.4, "stroke-linecap": "round", opacity: 0 }, g);
        E.sm = Array.from({ length: 6 }, () => el("circle", { fill: "#9a9a96", opacity: 0 }, g));
        return E;
      },
      draw(E, o, t, on, S) {
        const A = S && S.actors[o.actor], hide = () => { for (const c of E.C) for (const k of ["ink", "p", "hot", "fl", "sg"]) c[k].setAttribute("opacity", 0); for (const e of [E.plug, E.plugG, E.clamp, E.clampH, E.sp]) e.setAttribute("opacity", 0); E.sm.forEach((e) => e.setAttribute("opacity", 0)); };
        if (!on || !A || !A.J || !A.cur || A.cur.hidden) return hide();
        const hs = hsOf(A), J = A.J, q = portPt(J, o), P0 = [A.cur.x + A.cur.face * q[0] * hs, A.cur.y + q[1] * hs], T0 = ptE(S, o.to, t) || [P0[0] + 200, P0[1] + 60];
        const w = o.w ?? Math.max(2.2, 2.4 * hs), sag = o.sag ?? Math.hypot(T0[0] - P0[0], T0[1] - P0[1]) * 0.16;
        const un = o.unplug != null && t >= o.unplug, ud = un ? sm(segE(t, o.unplug, o.unplug + 0.45)) : 0;
        // unplugged: the plug end stays where his port was at `unplug` (his feet then + the port height) and drops to that floor
        let Pp = P0; if (un) { const pf = posBefore(A, o.unplug), hu = (A.s || scaleAt(S.plate, pf[1], pf[0])) * (A.spec.height || 1), q0 = [pf[0] + (o.unplugDx ?? 0), pf[1] - 52 * hu]; Pp = [q0[0], lerp(q0[1], pf[1] - 2 * hu, ud * ud)]; }
        const su = o.surge != null ? (typeof o.surge === "number" ? { at: o.surge } : o.surge) : null, sAge = su ? t - su.at : -1, sDur = su ? su.dur ?? 0.35 : 0;
        E.C.forEach((c, i) => {
          const off = (i - (E.C.length - 1) / 2) * w * 1.5, a = [Pp[0] + off * 0.4, Pp[1] + off * 0.5], b = [T0[0] + off, T0[1] + off * 0.3], m = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + sag * (1 + 0.15 * i)];
          const d = `M${f1(a[0])},${f1(a[1])}Q${f1(m[0])},${f1(m[1])} ${f1(b[0])},${f1(b[1])}`;
          for (const k of ["ink", "p", "hot", "fl", "sg"]) c[k].setAttribute("d", d);
          c.ink.setAttribute("stroke-width", f2(w + 1.8)); c.p.setAttribute("stroke-width", f2(w)); c.ink.setAttribute("opacity", 1); c.p.setAttribute("opacity", 1);
          const flowing = o.flow && winOn(o.flow, t) && !un && !(sAge >= 0);
          if (flowing) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) + sag; c.fl.setAttribute("stroke-width", f2(w * 0.38)); c.fl.setAttribute("stroke-dasharray", `${f1(w * 0.9)} ${f1(w * 11)}`); c.fl.setAttribute("stroke-dashoffset", f1(-((t * 110 + i * 37) % L))); c.fl.setAttribute("opacity", 0.75); } else c.fl.setAttribute("opacity", 0);
          if (sAge >= 0) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) + sag, u = clamp(sAge / sDur, 0, 1), seg0 = L * u; c.sg.setAttribute("stroke-width", f2(w * 2.6)); c.sg.setAttribute("stroke-dasharray", `${f1(L * 0.22)} ${f1(L * 2)}`); c.sg.setAttribute("stroke-dashoffset", f1(-(L - seg0) + L * 0.11)); c.sg.setAttribute("opacity", u < 1 ? 1 : 0); const hot = clamp(1 - (sAge - sDur) / 4, 0, 1) * (sAge > sDur * 0.3 ? 1 : 0); c.hot.setAttribute("stroke-width", f2(w * 0.7)); c.hot.setAttribute("opacity", f2(hot)); }
          else { c.sg.setAttribute("opacity", 0); c.hot.setAttribute("opacity", 0); }
        });
        // the plug at his ribs (a dark connector, a cyan ring while it charges) and the clamp at the far end
        const k = w / 2.4, pa = Pp; E.plug.setAttribute("d", `M${f1(pa[0] - 3 * k)},${f1(pa[1] - 2.4 * k)}h${f1(6 * k)}v${f1(4.8 * k)}h${f1(-6 * k)}Z`); E.plug.setAttribute("stroke-width", f2(Math.max(0.6, 0.6 * k))); E.plug.setAttribute("opacity", 1);
        E.plugG.setAttribute("cx", f1(pa[0])); E.plugG.setAttribute("cy", f1(pa[1])); E.plugG.setAttribute("r", f1(7 * k)); E.plugG.setAttribute("opacity", f2(o.flow && winOn(o.flow, t) && !un ? 0.5 + 0.3 * Math.sin(t * 5) : sAge >= 0 && sAge < 0.6 ? 1 : 0));
        if (o.clamp !== false) { const c = T0; E.clamp.setAttribute("d", `M${f1(c[0] - 7 * k)},${f1(c[1] - 3 * k)}l${f1(9 * k)},${f1(-4 * k)}l${f1(6 * k)},${f1(3 * k)}l${f1(-2 * k)},${f1(5 * k)}l${f1(-6 * k)},${f1(-1 * k)}l${f1(-6 * k)},${f1(4 * k)}Z`); E.clampH.setAttribute("d", `M${f1(c[0] - 7 * k)},${f1(c[1] - 3 * k)}l${f1(-9 * k)},${f1(-2 * k)}l${f1(-1 * k)},${f1(3 * k)}l${f1(9 * k)},${f1(3 * k)}Z`); for (const e of [E.clamp, E.clampH]) { e.setAttribute("stroke-width", f2(Math.max(0.6, 0.7 * k))); e.setAttribute("opacity", 1); } }
        else { E.clamp.setAttribute("opacity", 0); E.clampH.setAttribute("opacity", 0); }
        let sd = ""; if (sAge >= 0) { sd += sparkD(T0[0], T0[1], sAge, 0.5, 16, k, "ccT", null, null); sd += sparkD(pa[0], pa[1], sAge - sDur, 0.6, 20, k * 1.2, "ccP", null, null); }
        E.sp.setAttribute("d", sd); E.sp.setAttribute("opacity", sd ? 1 : 0);
        E.sm.forEach((e, i) => { if (!(sAge > sDur)) { e.setAttribute("opacity", 0); return; } const life = 2.2, u = ((sAge - sDur) / life + i / E.sm.length) % 1, fade = clamp(1 - (sAge - sDur) / 6, 0, 1); e.setAttribute("cx", f1(pa[0] + Math.sin(u * 5 + i) * 6 * k)); e.setAttribute("cy", f1(pa[1] - 40 * k * u)); e.setAttribute("r", f1((3 + 9 * u) * k)); e.setAttribute("opacity", f2(0.5 * (1 - u) * fade)); });
      },
    };

    // ================================================================ searchlight — a tower searchlight sweeping, then locking on someone
    // { x, y (the lamp), aim?: [x, y] | [[t, [x, y]], …] (the pool on the ground), sweep?: { a: [x, y], b: [x, y], period? (5) } (back and
    //   forth), lock?: { actor, at, dur? (0.5: the swing onto him) }, r? (px pool radius, 70), tilt? (0.32: ry / rx), color? ("#fff6dc"),
    //   alpha? (0.3), lamp? (true: a flare at the lamp), front? (false) }
    OBJ.searchlight = {
      make(g, o, id) {
        const E = { id: sidE(id) + "sl" }, defs = el("defs", {}, g);
        E.lg = el("linearGradient", { id: E.id + "l", gradientUnits: "userSpaceOnUse" }, defs); el("stop", { offset: 0, "stop-color": o.color || "#fff6dc", "stop-opacity": 0.9 }, E.lg); el("stop", { offset: 1, "stop-color": o.color || "#fff6dc", "stop-opacity": 0.25 }, E.lg);
        E.pg = soft(defs, E.id + "p", "#ffffff", o.color || "#fff6dc", 0.9); E.fg = soft(defs, E.id + "f", "#ffffff", o.color || "#fff6dc", 1);
        E.cone = el("path", { fill: `url(#${E.id}l)`, opacity: 0 }, g); E.pool = el("ellipse", { fill: E.pg, opacity: 0 }, g); E.flare = el("circle", { fill: E.fg, opacity: 0 }, g);
        E.star = el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, g);
        return E;
      },
      aimAt(o, t, S) {
        let p = o.aim ? kP(o.aim, t, [o.x, o.y + 400]) : [o.x, o.y + 400];
        if (o.sweep) { const P = o.sweep.period ?? 5, u = 0.5 - 0.5 * Math.cos(((t - (o.at ?? 0)) / P) * 6.283); p = [lerp(o.sweep.a[0], o.sweep.b[0], u), lerp(o.sweep.a[1], o.sweep.b[1], u)]; }
        const L = o.lock; if (L && t >= L.at && S) { const A = S.actors[L.actor]; if (A && A.cur) { const q = A.feetPx || [A.cur.x, A.cur.y], u = sm(segE(t, L.at, L.at + (L.dur ?? 0.5))); p = [lerp(p[0], q[0], u), lerp(p[1], q[1], u)]; } }
        return p;
      },
      draw(E, o, t, on, S) {
        for (const e of [E.cone, E.pool, E.flare, E.star]) e.setAttribute("opacity", 0); if (!on) return;
        const p = OBJ.searchlight.aimAt(o, t, S), lk = o.lock && t >= o.lock.at ? sm(segE(t, o.lock.at, o.lock.at + (o.lock.dur ?? 0.5))) : 0;
        const rx = (o.r ?? 70) * (1 - 0.25 * lk) * (S ? clamp(scaleAt(S.plate, p[1], p[0]) / 0.9, 0.35, 2.5) : 1), ry = rx * (o.tilt ?? 0.32), L = [o.x, o.y];
        const dx = p[0] - L[0], dy = p[1] - L[1], ln = Math.hypot(dx, dy) || 1, n = [-dy / ln, dx / ln];
        const e1 = [p[0] + n[0] * rx, p[1] + n[1] * ry * 2.2], e2 = [p[0] - n[0] * rx, p[1] - n[1] * ry * 2.2], w0 = 6;
        E.cone.setAttribute("d", `M${f1(L[0] + n[0] * w0)},${f1(L[1] + n[1] * w0)}L${f1(e1[0])},${f1(e1[1])}A${f1(rx)},${f1(ry)} 0 0,${dy > 0 ? 1 : 0} ${f1(e2[0])},${f1(e2[1])}L${f1(L[0] - n[0] * w0)},${f1(L[1] - n[1] * w0)}Z`);
        E.lg.setAttribute("x1", f1(L[0])); E.lg.setAttribute("y1", f1(L[1])); E.lg.setAttribute("x2", f1(p[0])); E.lg.setAttribute("y2", f1(p[1]));
        const a = (o.alpha ?? 0.3) * (1 + 0.4 * lk);
        E.cone.setAttribute("opacity", f2(a)); E.pool.setAttribute("cx", f1(p[0])); E.pool.setAttribute("cy", f1(p[1])); E.pool.setAttribute("rx", f1(rx * 1.15)); E.pool.setAttribute("ry", f1(ry * 1.15)); E.pool.setAttribute("opacity", f2(Math.min(1, a * 2.2)));
        if (o.lamp !== false) { E.flare.setAttribute("cx", f1(L[0])); E.flare.setAttribute("cy", f1(L[1])); E.flare.setAttribute("r", f1(16 + 6 * lk)); E.flare.setAttribute("opacity", 0.95); const rr = 22 + 8 * lk; E.star.setAttribute("d", `M${f1(L[0] - rr)},${f1(L[1])}L${f1(L[0] + rr)},${f1(L[1])}M${f1(L[0])},${f1(L[1] - rr * 0.7)}L${f1(L[0])},${f1(L[1] + rr * 0.7)}`); E.star.setAttribute("opacity", 0.8); }
      },
    };

    // ================================================================ machine_hit — rounds on Nine's shell: sparks + white chips, no blood
    // { actor, pt? ("chest"), at: t | [t…], dx?, dy? (rig units), size? (1.4), marks? (true: a dark pock stays on the shell, riding the body) }
    // A gunfire round that hits an actor wearing machine_shell / machine_face becomes this automatically (the dry body puff is dropped).
    OBJ.machine_hit = {
      make(g, o, id) {
        const E = { id: sidE(id) + "mh", T: (Array.isArray(o.at) ? o.at : [o.at ?? 0]).slice().sort((a, b) => a - b) }, defs = el("defs", {}, g);
        E.gl = soft(defs, E.id + "g", "#ffffff", "#ffd27a", 1);
        E.flash = el("circle", { fill: E.gl, opacity: 0 }, g); E.sp = el("path", { fill: "none", stroke: "#ffe9a6", "stroke-width": 1.4, "stroke-linecap": "round", opacity: 0 }, g);
        E.ch = el("path", { fill: "#f4f7f9", stroke: INKE, "stroke-width": 0.5, opacity: 0 }, g); E.sm = el("path", { fill: "#c9ced2", opacity: 0 }, g);
        E.pk = el("path", { fill: "#2a2e33", stroke: "#7fd3ff", "stroke-width": 0.5, opacity: 0 }, g);
        E.off = E.T.map((_, i) => { const r = RE("mho" + (o.seed ?? id) + i); return [(r() - 0.5) * 4, (r() - 0.5) * 5]; });
        return E;
      },
      draw(E, o, t, on, S) {
        for (const e of [E.flash, E.sp, E.ch, E.sm, E.pk]) e.setAttribute("opacity", 0); if (!on) return;
        const P = actPt(S, o.actor, o.pt || "chest", o.dx || 0, o.dy || 0); if (!P) return; const hs = P[2], k = hs * (o.size ?? 1.4) * 0.9;
        let sd = "", cd = "", md = "", pk = "", fl = 0, fx = P;
        E.T.forEach((T0, i) => {
          const age = t - T0, off = E.off[i], pp = [P[0] + off[0] * hs, P[1] + off[1] * hs];
          if (age >= 0 && o.marks !== false) pk += circ(pp[0], pp[1], Math.max(0.9, 0.9 * hs));
          if (age < 0 || age > 1.2) return;
          if (age < 0.08) { fl = Math.max(fl, 1 - age / 0.08); fx = pp; }
          sd += sparkD(pp[0], pp[1], age, 0.32, 9, k, "mhs" + i + (o.seed ?? ""), null, null);
          const r = RE("mhc" + i + (o.seed ?? "")), floor = S.actors[o.actor] ? S.actors[o.actor].cur.y : pp[1] + 80 * hs;
          for (let j = 0; j < 5; j++) { const vx = (r() - 0.5) * 180 * k, vy = -(60 + 120 * r()) * k, g2 = 900 * k, tl = Math.min(age, 1.2), x = pp[0] + vx * tl, y = Math.min(floor, pp[1] + vy * tl + 0.5 * g2 * tl * tl), sz = (1 + r() * 1.4) * k, a = r() * 6 + tl * 14; cd += `M${f1(x + Math.cos(a) * sz)},${f1(y + Math.sin(a) * sz)}L${f1(x + Math.cos(a + 2.2) * sz)},${f1(y + Math.sin(a + 2.2) * sz)}L${f1(x + Math.cos(a + 4.1) * sz * 0.8)},${f1(y + Math.sin(a + 4.1) * sz * 0.8)}Z`; }
          if (age < 0.7) { const u = age / 0.7; md += circ(pp[0] + u * 6 * k, pp[1] - u * 14 * k, (2 + 6 * u) * k); }
        });
        if (fl > 0) { E.flash.setAttribute("cx", f1(fx[0])); E.flash.setAttribute("cy", f1(fx[1])); E.flash.setAttribute("r", f1(7 * k)); E.flash.setAttribute("opacity", f2(fl)); }
        E.sp.setAttribute("d", sd); E.sp.setAttribute("opacity", sd ? 1 : 0); E.ch.setAttribute("d", cd); E.ch.setAttribute("opacity", cd ? 1 : 0);
        E.sm.setAttribute("d", md); E.sm.setAttribute("opacity", md ? 0.4 : 0); E.pk.setAttribute("d", pk); E.pk.setAttribute("opacity", pk ? 0.9 : 0);
      },
    };

    // ================================================================ frost_seep — cold mist pouring out of a freezer door's seams
    // { ring?: [cx, cy, rx, ry] (a round vault door) | rect?: [x0, y0, x1, y1] | seams?: [[x0, y0, x1, y1] …] (several doors), at?, rate? (wisps per s
    //   per door, 9), fall? (px the wisps sink, 110), floor?: y (the mist settles and creeps along it), crawl? (px/s toward the camera, 30),
    //   spread? (px the floor mist widens to, 600), burst?: t | [t…] (the door opens: a big cold cloud rolls out of the whole shape),
    //   color? ("#f3fbff"), edge? ("#a9c6d6": the cold blue rim that makes white mist read on a white wall), alpha? (0.85), seed? }
    OBJ.frost_seep = {
      make(g, o, id) {
        const E = { id: sidE(id) + "fs", D: [] }, defs = el("defs", {}, g), r = RE("fs" + (o.seed ?? id));
        E.fw = soft(defs, E.id + "w", o.color || "#f3fbff", o.edge || "#a9c6d6", 1);
        E.G = el("g", { opacity: o.alpha ?? 0.85 }, g);
        const shapes = o.ring ? [{ ring: o.ring }] : o.rect ? [{ rect: o.rect }] : (o.seams || []).map((b) => ({ rect: b }));
        shapes.forEach((sh, k) => {
          const pts = []; const N = 40;
          if (sh.ring) { const [cx, cy, rx, ry] = sh.ring; for (let i = 0; i < N; i++) { const a = (i / N) * 6.283; pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, Math.cos(a), Math.sin(a)]); } sh.c = [cx, cy]; sh.foot = cy + ry; sh.w = rx * 2; }
          else { const [x0, y0, x1, y1] = sh.rect; for (let i = 0; i < N; i++) { const u = i / N, per = 2 * (x1 - x0) + 2 * (y1 - y0), d = u * per; let p; if (d < x1 - x0) p = [x0 + d, y0, 0, -1]; else if (d < x1 - x0 + y1 - y0) p = [x1, y0 + d - (x1 - x0), 1, 0]; else if (d < 2 * (x1 - x0) + y1 - y0) p = [x1 - (d - (x1 - x0) - (y1 - y0)), y1, 0, 1]; else p = [x0, y1 - (d - 2 * (x1 - x0) - (y1 - y0)), -1, 0]; pts.push(p); } sh.c = [(x0 + x1) / 2, (y0 + y1) / 2]; sh.foot = y1; sh.w = x1 - x0; }
          sh.pts = pts;
          sh.W = Array.from({ length: Math.round((o.rate ?? 9) * 2.2) }, () => ({ i: Math.floor(r() * N), ph: r(), sz: 0.6 + 0.6 * r(), e: el("circle", { fill: E.fw, opacity: 0 }, E.G) }));
          sh.F = Array.from({ length: 14 }, () => ({ u: r() - 0.5, ph: r(), sz: 0.7 + 0.6 * r(), e: el("ellipse", { fill: E.fw, opacity: 0 }, E.G) }));
          sh.B = Array.from({ length: 16 }, () => ({ a: (r() - 0.5) * 2.4, v: 0.5 + 0.6 * r(), sz: 0.7 + 0.6 * r(), e: el("circle", { fill: E.fw, opacity: 0 }, E.G) }));
          sh.curl = el("path", { fill: "none", stroke: o.edge || "#9cbccd", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, E.G);
          E.D.push(sh);
        });
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? o.alpha ?? 0.85 : 0); if (!on) return;
        const tt = t - (o.at ?? 0), life = 2.2, fall = o.fall ?? 110, bursts = o.burst == null ? [] : Array.isArray(o.burst) ? o.burst : [o.burst];
        for (const sh of E.D) {
          const k = sh.w / 190, floor = o.floor ?? sh.foot;
          let cd = "";
          for (const w of sh.W) { if (tt < 0) { w.e.setAttribute("opacity", 0); continue; } const u = ((tt / life + w.ph) % 1), p = sh.pts[w.i], out = 10 * k + 22 * k * u, x = p[0] + p[2] * out + Math.sin(u * 5 + w.ph * 9) * 6 * k, y = Math.min(floor, p[1] + p[3] * out * 0.6 + fall * k * u * u); w.e.setAttribute("cx", f1(x)); w.e.setAttribute("cy", f1(y)); w.e.setAttribute("r", f1((6 + 16 * u) * k * w.sz)); w.e.setAttribute("opacity", f2(Math.min(1, u * 6) * (1 - u) * 0.9)); if (u < 0.6 && w.sz > 1) cd += `M${f1(x - 6 * k)},${f1(y)}q${f1(6 * k)},${f1(-8 * k)} ${f1(12 * k)},0`; }
          sh.curl.setAttribute("d", cd); sh.curl.setAttribute("opacity", cd ? 0.7 : 0);
          const grow = clamp(tt / 6, 0, 1);
          for (const f of sh.F) { if (tt < 0) { f.e.setAttribute("opacity", 0); continue; } const u = ((tt / 7 + f.ph) % 1), cr = (o.crawl ?? 30) * (tt * 0.6 + u * 2), sp = (o.spread ?? 600) * k * (0.25 + 0.75 * grow); f.e.setAttribute("cx", f1(sh.c[0] + f.u * sp + Math.sin(t * 0.5 + f.ph * 7) * 10)); f.e.setAttribute("cy", f1(floor + Math.min(cr, 200 * k) * (0.3 + 0.7 * u) * 0.5)); f.e.setAttribute("rx", f1((40 + 50 * u) * k * f.sz * (0.5 + grow))); f.e.setAttribute("ry", f1((10 + 8 * u) * k * f.sz)); f.e.setAttribute("opacity", f2(0.75 * Math.min(1, tt / 1.2) * (1 - 0.6 * u))); }
          for (const b of sh.B) { let best = null; for (const bt of bursts) if (t >= bt && t - bt < 3.5) best = bt; if (best == null) { b.e.setAttribute("opacity", 0); continue; } const age = t - best, u = clamp(age / 3.5, 0, 1), ex = 1 - Math.pow(1 - Math.min(1, age / 1.4), 2), x = sh.c[0] + Math.sin(b.a) * sh.w * 0.9 * ex * b.v, y = Math.min(floor + 20 * k, sh.c[1] + Math.cos(b.a) * 30 * k + 120 * k * ex * b.v); b.e.setAttribute("cx", f1(x)); b.e.setAttribute("cy", f1(y)); b.e.setAttribute("r", f1((20 + 60 * ex) * k * b.sz)); b.e.setAttribute("opacity", f2((1 - u) * 0.95)); }
        }
      },
    };

    // ================================================================ arm_laser — the LEFT-forearm laser (Day 0 memory only)
    // { actor, hand? (0), to: [x, y] | [[t, [x, y]], …] (a sweep) | { actor, pt? ("chest") }, on?: [[t0, t1]] (firing windows; else at → until),
    //   w? (px, 1.6 units at his scale), color? ("#9fe6ff") }
    OBJ.arm_laser = {
      make(g, o, id) {
        const E = { id: sidE(id) + "al" }, defs = el("defs", {}, g);
        E.bl = blurF(defs, E.id + "b", 4); E.gl = soft(defs, E.id + "g", "#ffffff", o.color || "#9fe6ff", 1);
        E.glow = el("path", { fill: "none", stroke: o.color || "#9fe6ff", "stroke-linecap": "round", opacity: 0, filter: E.bl }, g);
        E.mid = el("path", { fill: "none", stroke: "#cdf3ff", "stroke-linecap": "round", opacity: 0 }, g); E.core = el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, g);
        E.muz = el("circle", { fill: E.gl, opacity: 0 }, g); E.hit = el("circle", { fill: E.gl, opacity: 0 }, g);
        E.sp = el("path", { fill: "none", stroke: "#fff3c4", "stroke-width": 1.4, "stroke-linecap": "round", opacity: 0 }, g);
        return E;
      },
      draw(E, o, t, on, S) {
        const live = on && (!o.on || winOn(o.on, t)), A = S && S.actors[o.actor];
        for (const e of [E.glow, E.mid, E.core, E.muz, E.hit, E.sp]) e.setAttribute("opacity", 0);
        if (!live || !A || !A.handPx || !A.J) return;
        const hs = hsOf(A), J = A.J, i = o.hand ?? 0, h = J.hand[i], e0 = J.elbow[i], dir = [h[0] - e0[0], h[1] - e0[1]], dl = Math.hypot(dir[0], dir[1]) || 1;
        const tip = [A.cur.x + A.cur.face * (h[0] + (dir[0] / dl) * 1.5) * hs, A.cur.y + (h[1] + (dir[1] / dl) * 1.5) * hs];
        const T = o.to && !Array.isArray(o.to) ? ptE(S, o.to, t) : kP(o.to, t, null) || [tip[0] + A.cur.face * 1200, tip[1]];
        const d = `M${f1(tip[0])},${f1(tip[1])}L${f1(T[0])},${f1(T[1])}`, w = o.w ?? Math.max(1.6, 1.6 * hs), fl = 0.85 + 0.15 * Math.sin(t * 57);
        E.glow.setAttribute("d", d); E.mid.setAttribute("d", d); E.core.setAttribute("d", d);
        E.glow.setAttribute("stroke-width", f2(w * 5 * fl)); E.mid.setAttribute("stroke-width", f2(w * 1.9)); E.core.setAttribute("stroke-width", f2(w * 0.8));
        E.glow.setAttribute("opacity", 0.8); E.mid.setAttribute("opacity", 1); E.core.setAttribute("opacity", 1);
        E.muz.setAttribute("cx", f1(tip[0])); E.muz.setAttribute("cy", f1(tip[1])); E.muz.setAttribute("r", f1(w * 4 * fl)); E.muz.setAttribute("opacity", 1);
        E.hit.setAttribute("cx", f1(T[0])); E.hit.setAttribute("cy", f1(T[1])); E.hit.setAttribute("r", f1(w * 6 * fl)); E.hit.setAttribute("opacity", 1);
        const k = Math.floor(t * 12); E.sp.setAttribute("d", sparkD(T[0], T[1], t - k / 12, 0.25, 6, hs * 0.8, "als" + k, null, null)); E.sp.setAttribute("opacity", 1);
      },
    };

    // ================================================================ sheet_cover — a white sheet over a body on a steel table (Fort Ashby lab)
    // { x, y (the table top's centre line, where the body lies), len? (px; 108 units at the plate scale), s?, face? (1: the head to the right),
    //   color? ("#f4f6f7"), table? (true: the steel table under it), h? (px the body lifts the sheet; 15 units), drop? (px the sheet hangs over the
    //   edge; 22 units), breathe? (false: he does not breathe), layer: "actors", z? }
    OBJ.sheet_cover = {
      make(g, o, id) { const E = { G: el("g", {}, g) }; E.tab = el("g", {}, E.G); E.sheet = el("path", { fill: o.color || "#f4f6f7", stroke: INKE, "stroke-linejoin": "round" }, E.G); E.fold = el("path", { fill: "none", stroke: "#b9c2c8", "stroke-linecap": "round" }, E.G); E.sh = el("path", { fill: "#d4dbe0", opacity: 0.8 }, E.G); return E; },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const s = o.s ?? (S ? scaleAt(S.plate, o.y + (o.legs ?? 40), o.x) : 1), u = s, f = o.face ?? 1, L = o.len ?? 108 * u, x0 = o.x - L / 2, y = o.y, hh = o.h ?? 15 * u, dr = o.drop ?? 22 * u;
        o._z = o.z ?? y + 30 * u;
        if (o.table !== false && !E._tb) { E._tb = 1; const tl = L * 1.12, tx = o.x - tl / 2, th = 7 * u, leg = 44 * u, lw = 3.2 * u; el("path", { d: `M${f1(tx + 8 * u)},${f1(y + th)}v${f1(leg)}M${f1(tx + tl - 8 * u)},${f1(y + th)}v${f1(leg)}M${f1(tx + 14 * u)},${f1(y + th + leg * 0.7)}h${f1(tl - 28 * u)}`, stroke: INKE, "stroke-width": f2(lw + 1.4), fill: "none" }, E.tab); el("path", { d: `M${f1(tx + 8 * u)},${f1(y + th)}v${f1(leg)}M${f1(tx + tl - 8 * u)},${f1(y + th)}v${f1(leg)}M${f1(tx + 14 * u)},${f1(y + th + leg * 0.7)}h${f1(tl - 28 * u)}`, stroke: "#9aa3a9", "stroke-width": f2(lw), fill: "none" }, E.tab); el("rect", { x: f1(tx), y: f1(y), width: f1(tl), height: f1(th), rx: f1(1.5 * u), fill: "#b8c0c6", stroke: INKE, "stroke-width": f2(Math.max(1, 1.2 * u)) }, E.tab); el("path", { d: `M${f1(tx + 3)},${f1(y + 2 * u)}h${f1(tl - 6)}`, stroke: "#e6ecef", "stroke-width": f2(1.2 * u) }, E.tab); }
        const br = o.breathe ? Math.sin(t * 1.6) * 0.6 * u : 0;
        // the profile along the length (from the feet to the head): toes, shins, knees, thighs, hips, belly, chest, head
        const prof = [[0, 0.55], [0.04, 0.95], [0.08, 0.6], [0.3, 0.45], [0.36, 0.55], [0.55, 0.62], [0.68, 0.66], [0.8, 0.78 + br / hh], [0.86, 0.58], [0.9, 0.85], [0.96, 0.82], [1, 0.2]];
        const P = (q) => [o.x + f * (q[0] - 0.5) * L, y - q[1] * hh];
        let d = `M${f1(P([0, 0])[0] - f * 4 * u)},${f1(y + dr)}`;
        d += `L${f1(P([0, 0])[0] - f * 3 * u)},${f1(y)}`;
        for (let i = 0; i < prof.length; i++) { const a = P(prof[i]); if (i === 0) { d += `L${f1(a[0])},${f1(a[1])}`; continue; } const b = P(prof[i - 1]); d += `Q${f1((a[0] + b[0]) / 2)},${f1(Math.min(a[1], b[1]) - hh * 0.06)} ${f1(a[0])},${f1(a[1])}`; }
        const end = P([1, 0]); d += `L${f1(end[0] + f * 3 * u)},${f1(y)}L${f1(end[0] + f * 4 * u)},${f1(y + dr)}`;
        // the hem (wavy) back along the front edge
        for (let i = 10; i >= 0; i--) { const xx = lerp(P([0, 0])[0] - f * 4 * u, end[0] + f * 4 * u, i / 10); d += `L${f1(xx)},${f1(y + dr + Math.sin(i * 1.7) * 1.5 * u)}`; }
        E.sheet.setAttribute("d", d + "Z"); E.sheet.setAttribute("stroke-width", f2(Math.max(1, 1.3 * u)));
        let fd = ""; for (let i = 1; i < 9; i++) { const xx = lerp(P([0, 0])[0], end[0], i / 9); fd += `M${f1(xx)},${f1(y + 1.5 * u)}l${f1(Math.sin(i) * 1.5 * u)},${f1(dr - 4 * u)}`; }
        for (const q of [[0.36, 0.5], [0.62, 0.6], [0.84, 0.6]]) { const a = P(q); fd += `M${f1(a[0] - 6 * u)},${f1(a[1] + 2 * u)}q${f1(6 * u)},${f1(4 * u)} ${f1(12 * u)},0`; }
        E.fold.setAttribute("d", fd); E.fold.setAttribute("stroke-width", f2(Math.max(0.6, 0.8 * u)));
        E.sh.setAttribute("d", `M${f1(P([0, 0])[0])},${f1(y + 2 * u)}L${f1(end[0])},${f1(y + 2 * u)}L${f1(end[0])},${f1(y + dr * 0.55)}L${f1(P([0, 0])[0])},${f1(y + dr * 0.55)}Z`);
      },
    };

    // ================================================================ stretcher_carry — an army canvas stretcher between two bearers
    // { a: <front bearer key>, b: <back bearer key>, color? ("#5b5f3a" canvas), pole? ("#6b5233"), sag? (px 4) } — the poles run from the back
    //   bearer's hands to the front bearer's hands (both hand 0 / 1 averaged), the canvas between. Rider: actor `ride: "<id>", seat: "bed"`
    //   (pose lie_back, along the canvas, head toward `b` unless `headFront: true`). Bearers: pose `stand` / a walk with `hands` held low
    //   (front bearer behind his hips, back bearer in front): use `strap_carry_top` / `strap_carry_bottom`-like arms or `hands` keys.
    OBJ.stretcher_carry = {
      make(g, o, id) { const E = { G: el("g", {}, g) }; E.can = el("path", { fill: o.color || "#5b5f3a", stroke: INKE, "stroke-linejoin": "round" }, E.G); E.pl = el("path", { fill: "none", stroke: INKE, "stroke-linecap": "round" }, E.G); E.pc = el("path", { fill: "none", stroke: o.pole || "#6b5233", "stroke-linecap": "round" }, E.G); return E; },
      ends(o, t, S) {
        const A = S.actors[o.a], B = S.actors[o.b]; if (!A || !B) return null;
        const pa = posBefore(A, t), pb = posBefore(B, t), sa = (A.s || scaleAt(S.plate, pa[1], pa[0])) * (A.spec.height || 1), sb = (B.s || scaleAt(S.plate, pb[1], pb[0])) * (B.spec.height || 1);
        const ha = A.handPx ? [(A.handPx[0][0] + A.handPx[1][0]) / 2, (A.handPx[0][1] + A.handPx[1][1]) / 2] : [pa[0], pa[1] - 42 * sa], hb = B.handPx ? [(B.handPx[0][0] + B.handPx[1][0]) / 2, (B.handPx[0][1] + B.handPx[1][1]) / 2] : [pb[0], pb[1] - 42 * sb];
        return { ha, hb, sa, sb, pa, pb };
      },
      seat(o, seat, t, S) {
        const A = S.actors[o.a], B = S.actors[o.b]; if (!A || !B) return { x: NaN, y: NaN };
        const pa = posBefore(A, t), pb = posBefore(B, t), sa = (A.s || scaleAt(S.plate, pa[1], pa[0])) * (A.spec.height || 1), sb = (B.s || scaleAt(S.plate, pb[1], pb[0])) * (B.spec.height || 1), s = (sa + sb) / 2;
        const f = Math.sign(pa[0] - pb[0]) || 1, x = (pa[0] + pb[0]) / 2, y = (pa[1] + pb[1]) / 2 - 44 * s;
        return { x, y, s, face: (o.headFront ? 1 : -1) * f, z: Math.max(pa[1], pb[1]) + 0.5, pose: "lie_back" };
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !S) return;
        const Q = OBJ.stretcher_carry.ends(o, t, S); if (!Q) return;
        const s = (Q.sa + Q.sb) / 2, ex = 12 * s, dir = [Q.ha[0] - Q.hb[0], Q.ha[1] - Q.hb[1]], L = Math.hypot(dir[0], dir[1]) || 1, u = [dir[0] / L, dir[1] / L];
        const p0 = [Q.hb[0] - u[0] * ex * 0.3, Q.hb[1] - u[1] * ex * 0.3], p1 = [Q.ha[0] + u[0] * ex * 0.3, Q.ha[1] + u[1] * ex * 0.3], c0 = [Q.hb[0] + u[0] * ex, Q.hb[1] + u[1] * ex], c1 = [Q.ha[0] - u[0] * ex, Q.ha[1] - u[1] * ex], sg = o.sag ?? 4 * s, th = 4 * s;
        E.can.setAttribute("d", `M${f1(c0[0])},${f1(c0[1] - th)}L${f1(c1[0])},${f1(c1[1] - th)}L${f1(c1[0])},${f1(c1[1] + th * 0.4)}Q${f1((c0[0] + c1[0]) / 2)},${f1((c0[1] + c1[1]) / 2 + sg + th)} ${f1(c0[0])},${f1(c0[1] + th * 0.4)}Z`); E.can.setAttribute("stroke-width", f2(Math.max(0.8, s)));
        const pd = `M${f1(p0[0])},${f1(p0[1] - th * 0.6)}L${f1(p1[0])},${f1(p1[1] - th * 0.6)}`; E.pl.setAttribute("d", pd); E.pc.setAttribute("d", pd); E.pl.setAttribute("stroke-width", f2(3.2 * s + 1.4)); E.pc.setAttribute("stroke-width", f2(3.2 * s));
        o._z = o.z ?? Math.max(Q.pa[1], Q.pb[1]) + 0.2;
      },
    };

    // ================================================================ seat_coat — a coat draped over a car seat's headrest (the decoy)
    // { ride: "<vehicle id>", seat? ("driver"), color? ("#5d6b3a"), window?: [[[x, y] …] …] (vehicle units; default the car's two side windows),
    //   at? } — a coat hung on the headrest, seen through the car's window (drawn just above the car, clipped to its windows, glass tint on top).
    OBJ.seat_coat = {
      make(g, o, id) { const cid = sidE(id) + "sc", d0 = el("defs", {}, g), cp = el("clipPath", { id: cid }, d0), E = { G: el("g", { "clip-path": `url(#${cid})` }, g), cpP: el("path", { d: "" }, cp) }; E.c = el("path", { fill: o.color || "#5d6b3a", stroke: INKE, "stroke-width": 1, "stroke-linejoin": "round" }, E.G); E.col = el("path", { fill: "none", stroke: INKE, "stroke-width": 0.8, "stroke-linecap": "round" }, E.G); E.hr = el("path", { fill: "#2b2f33", stroke: INKE, "stroke-width": 0.8 }, E.G); E.gl = el("path", { fill: "#8fb3c4", opacity: 0.3, stroke: INKE, "stroke-width": 1.6 }, g); return E; },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", 0); E.gl.setAttribute("opacity", 0); if (!on || !S) return;
        const ob = S.objs.find((x) => x.o.id === o.ride && (x.o.type === "vehicle" || (OBJ[x.o.type] && OBJ[x.o.type].seat))); if (!ob) return;
        let p;
        let win = null;
        if (ob.o.type === "vehicle") { const V = ob.o, MV = VEH[V.kind || "van"] || VEH.van, [tx, ty] = tractorAt(V, t), ts = V.s || scaleAt(S.plate, ty), f = V.face || 1, sk = o.seat || "driver", st = (MV.seatFor && MV.seatFor(V, sk, t)) || MV.seats[sk] || MV.seats.driver; p = { x: tx + f * st[0] * ts, y: ty + st[1] * ts, s: ts, face: f, z: (V.z ?? ty) + 0.5, pose: (MV.seatPose && MV.seatPose[sk]) || "sit_chair" };
          const W = o.window || ((V.kind || "car") === "car" ? [[[-56, -63], [-36, -84], [-4, -84], [-4, -63]], [[2, -63], [2, -84], [40, -84], [64, -63]]] : null); // the car's two side windows (vehicle units, nose right)
          if (W) win = W.map((P) => P.map(([x, y]) => [tx + f * x * ts, ty + (y - 0.8) * ts])); }
        else p = OBJ[ob.o.type].seat(ob.o, o.seat || "driver", t, S);
        if (!p || !Number.isFinite(p.x)) return;
        const J = joints(poseOf(p.pose || "sit_chair")), s = p.s, f = p.face || 1, X = (q) => f1(p.x + f * q[0] * s), Y = (q) => f1(p.y + q[1] * s);
        const sh = J.sh, hd = J.head.c, hp = J.hip, back = -3;
        // the headrest (a dark pad where the head would be) and the coat hanging from it over the seat back
        E.hr.setAttribute("d", `M${X([hd[0] + back - 4, hd[1] - 5])},${Y([hd[0] + back - 4, hd[1] - 5])}L${X([hd[0] + back + 4, hd[1] - 5])},${Y([0, hd[1] - 5])}L${X([hd[0] + back + 4, hd[1] + 4])},${Y([0, hd[1] + 4])}L${X([hd[0] + back - 4, hd[1] + 4])},${Y([0, hd[1] + 4])}Z`);
        const tp = [hd[0] + back, hd[1] - 2], q1 = [sh[0] + back - 8, sh[1] + 2], q2 = [sh[0] + back + 8, sh[1] + 1], b1 = [hp[0] + back - 9, hp[1] - 6], b2 = [hp[0] + back + 9, hp[1] - 6];
        E.c.setAttribute("d", `M${X(tp)},${Y(tp)}Q${X([q1[0], tp[1] + 2])},${Y([0, tp[1] + 2])} ${X(q1)},${Y(q1)}L${X(b1)},${Y(b1)}Q${X([(b1[0] + b2[0]) / 2, b1[1] + 3])},${Y([0, b1[1] + 3])} ${X(b2)},${Y(b2)}L${X(q2)},${Y(q2)}Q${X([q2[0], tp[1] + 2])},${Y([0, tp[1] + 2])} ${X(tp)},${Y(tp)}Z`);
        E.col.setAttribute("d", `M${X([tp[0] - 4, tp[1] + 4])},${Y([0, tp[1] + 4])}L${X([tp[0], tp[1] + 9])},${Y([0, tp[1] + 9])}L${X([tp[0] + 4, tp[1] + 4])},${Y([0, tp[1] + 4])}M${X([tp[0], tp[1] + 9])},${Y([0, tp[1] + 9])}L${X([tp[0], b1[1]])},${Y([0, b1[1]])}`);
        E.G.setAttribute("opacity", 1); o._z = (p.z ?? p.y) + 0.05;
        const wd = win ? win.map(polyD).join(" ") : "M-9999,-9999H9999V9999H-9999Z"; E.cpP.setAttribute("d", wd); E.gl.setAttribute("d", win ? wd : ""); E.gl.setAttribute("opacity", win ? 0.3 : 0);
      },
    };

    // ================================================================ notebook_page — Sara's notebook: the pencil drawing + her handwriting
    // { full?: true (the readable insert: the page fills the frame) | x, y, w (a page on a bench), art?: "hand" | "arm" | "both" (default "hand"),
    //   draw?: [t0, t1] (the pencil lines go down in order; default already drawn), text?: "Unit Nine. I'll see you in the future.", textAt? (t:
    //   the line is written), cps? (13), pencil? (true: a pencil follows the newest stroke / letter), shade? (true: hatching), paper? ("#f3eedf"),
    //   lines? (true: ruled lines), rot? (deg), at? } — `full` draws in the front layer (over the plate's occluders; front: false = not)
    const NB = { W: 1000, H: 700 };
    function nbArt(kind, r) {
      // strokes = polylines in page units (1000 × 700), drawn in order; each { p: [[x, y] …], w, c }
      const S0 = [], add = (p, w = 2.4, c = "#3c3c3a") => S0.push({ p, w, c });
      const wob = (pts, k = 1.2) => pts.map(([x, y]) => [x + (r() - 0.5) * k, y + (r() - 0.5) * k]);
      const line = (a, b, n = 6) => wob(Array.from({ length: n + 1 }, (_, i) => [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]));
      const arcP = (cx, cy, rx, ry, a0, a1, n = 18) => wob(Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; }));
      const plate = (cx, cy, w, h, ang) => { const c = Math.cos(ang), s = Math.sin(ang), P = (x, y) => [cx + x * c - y * s, cy + x * s + y * c], q = [P(-w / 2 + 6, -h / 2), P(w / 2 - 6, -h / 2), P(w / 2, -h / 2 + 6), P(w / 2, h / 2 - 6), P(w / 2 - 6, h / 2), P(-w / 2 + 6, h / 2), P(-w / 2, h / 2 - 6), P(-w / 2, -h / 2 + 6), P(-w / 2 + 6, -h / 2)]; add(wob(q, 1.4), 2.6); add(line(P(-w / 2 + 8, 0), P(w / 2 - 8, 0), 4), 1.2, "#7a7a76"); return P; };
      if (kind === "hand" || kind === "both") {
        const ox = kind === "both" ? 590 : 430, oy = kind === "both" ? 380 : 360;
        // the back of the hand: wrist ring, the palm plate, five fingers plate by plate with joint rings
        add(arcP(ox, oy + 210, 70, 18, 0, Math.PI * 2, 24), 2.4); add(arcP(ox, oy + 196, 64, 14, Math.PI * 0.1, Math.PI * 0.9, 12), 1.2, "#7a7a76");
        const palm = [[ox - 74, oy + 186], [ox - 86, oy + 40], [ox - 50, oy - 6], [ox + 62, oy - 4], [ox + 84, oy + 50], [ox + 70, oy + 186]]; add(wob([...palm, palm[0]], 1.4), 2.8);
        add(line([ox - 40, oy + 20], [ox - 46, oy + 170], 5), 1.2, "#7a7a76"); add(line([ox + 30, oy + 20], [ox + 36, oy + 170], 5), 1.2, "#7a7a76"); add(line([ox - 70, oy + 100], [ox + 74, oy + 104], 6), 1.2, "#7a7a76");
        const F = [[-62, -10, -0.22, 3], [-22, -18, -0.08, 3], [18, -18, 0.04, 3], [54, -10, 0.16, 3]];
        for (const [fx, fy, a, n] of F) { let x = ox + fx, y = oy + fy; const L = [62, 50, 40]; for (let i = 0; i < n; i++) { const l = L[i] * (fx < -40 || fx > 40 ? 0.86 : 1), cx = x + Math.sin(a) * l / 2, cy = y - Math.cos(a) * l / 2; plate(cx, cy, 30 - i * 3, l - 6, a); add(arcP(x, y, 9, 6, 0, Math.PI * 2, 12), 1.8); x += Math.sin(a) * l; y -= Math.cos(a) * l; } add(arcP(x, y + 3, 11, 8, Math.PI, Math.PI * 2, 10), 2.2); }
        // the thumb: two plates angled out
        { let x = ox - 84, y = oy + 120; const a = -0.95; for (let i = 0; i < 2; i++) { const l = 56 - i * 10, cx = x + Math.sin(a) * l / 2, cy = y - Math.cos(a) * l / 2; plate(cx, cy, 30, l - 6, a); add(arcP(x, y, 10, 7, 0, Math.PI * 2, 12), 1.8); x += Math.sin(a) * l; y -= Math.cos(a) * l; } }
        // hatching on the shadow side
        for (let i = 0; i < 9; i++) add(line([ox + 60 - i * 3, oy + 30 + i * 16], [ox + 80 - i * 2, oy + 22 + i * 16], 2), 1, "#8a8a86");
      }
      if (kind === "arm" || kind === "both") {
        const ox = kind === "both" ? 70 : 150, oy = kind === "both" ? 260 : 300, L = kind === "both" ? 420 : 640, k = L / 640;
        // the forearm shell: a long tapered tube in plates, the seam, the blade slot, the elbow joint, a cross-section
        add(wob([[ox, oy - 52 * k], [ox + L, oy - 34 * k]], 1), 2.8); add(wob([[ox, oy + 52 * k], [ox + L, oy + 34 * k]], 1), 2.8);
        add(arcP(ox, oy, 24 * k, 52 * k, Math.PI * 0.5, Math.PI * 1.5, 14), 2.8); add(arcP(ox + L, oy, 14 * k, 34 * k, -Math.PI * 0.5, Math.PI * 0.5, 12), 2.8);
        for (const u of [0.22, 0.48, 0.74]) add(arcP(ox + L * u, oy, 14 * k, lerp(52, 34, u) * k, -Math.PI * 0.5, Math.PI * 0.5, 10), 1.8);
        add(line([ox + 30 * k, oy - 6 * k], [ox + L - 30 * k, oy - 4 * k], 10), 1.4, "#7a7a76");
        add(wob([[ox + L * 0.3, oy - 20 * k], [ox + L * 0.95, oy - 14 * k], [ox + L * 0.95, oy - 8 * k], [ox + L * 0.3, oy - 12 * k], [ox + L * 0.3, oy - 20 * k]], 1), 2.2);
        add(arcP(ox - 40 * k, oy, 40 * k, 46 * k, 0, Math.PI * 2, 22), 2.4); add(arcP(ox - 40 * k, oy, 18 * k, 20 * k, 0, Math.PI * 2, 14), 1.6);
        // the cross-section sketch below, with a leader line
        const cx = ox + L * 0.55, cy = oy + 170 * k; add(arcP(cx, cy, 70 * k, 46 * k, 0, Math.PI * 2, 24), 2.4); add(arcP(cx, cy, 46 * k, 28 * k, 0, Math.PI * 2, 18), 1.6); add(arcP(cx + 10 * k, cy - 6 * k, 10 * k, 8 * k, 0, Math.PI * 2, 10), 1.6); add(line([cx, cy - 46 * k], [cx - 10 * k, oy + 40 * k], 4), 1, "#7a7a76");
        for (let i = 0; i < 12; i++) add(line([ox + 40 * k + i * 44 * k, oy + 40 * k], [ox + 60 * k + i * 44 * k, oy + 30 * k], 2), 1, "#8a8a86");
      }
      return S0.map((q) => { let len = 0; for (let i = 1; i < q.p.length; i++) len += Math.hypot(q.p[i][0] - q.p[i - 1][0], q.p[i][1] - q.p[i - 1][1]); return { ...q, len }; });
    }
    OBJ.notebook_page = {
      make(g, o, id) {
        const E = { id: sidE(id) + "nb" }, r = RE("nb" + (o.seed ?? id)), W = NB.W, Hh = NB.H;
        if (o.full && o.front !== false && o._stage && o._stage.front && g.parentNode !== o._stage.front) o._stage.front.appendChild(g); // the readable insert sits over the plate's occluders
        E.G = el("g", {}, g); const P = el("g", {}, E.G); E.P = P;
        if (o.full) el("rect", { x: -2000, y: -2000, width: 6000, height: 6000, fill: "#2a2522" }, P);
        el("rect", { x: -18, y: -14, width: W + 36, height: Hh + 30, rx: 10, fill: "#1d1f22", stroke: INKE, "stroke-width": 3 }, P); // the black cover behind the page
        el("rect", { x: 0, y: 0, width: W, height: Hh, rx: 4, fill: o.paper || "#f3eedf", stroke: "#8c8574", "stroke-width": 1.5 }, P);
        if (o.lines !== false) for (let y = 70; y < Hh - 20; y += 34) el("path", { d: `M24,${y}L${W - 24},${y}`, stroke: "#b7c7d6", "stroke-width": 1.1, opacity: 0.7 }, P);
        el("path", { d: `M80,10L80,${Hh - 10}`, stroke: "#d9a0a0", "stroke-width": 1.4, opacity: 0.7 }, P);
        for (let y = 30; y < Hh; y += 52) el("circle", { cx: -6, cy: y, r: 5, fill: "#2a2522", stroke: "#6c6c6c", "stroke-width": 1.4 }, P); // the spiral
        E.S = nbArt(o.art || "hand", r);
        E.paths = E.S.map((q) => { const pd = "M" + q.p.map((p) => f1(p[0]) + "," + f1(p[1])).join("L"); return el("path", { d: pd, fill: "none", stroke: q.c, "stroke-width": q.w, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.88, "stroke-dasharray": `${f1(q.len + 1)} ${f1(q.len + 1)}`, "stroke-dashoffset": 0 }, P); });
        E.total = E.S.reduce((a, q) => a + q.len, 0);
        if (o.text) { E.tx = el("text", { x: 120, y: Hh - 60, "font-family": "H2Hand, 'Segoe Print', 'Comic Sans MS', cursive", "font-size": 44, fill: "#2c2b29" }, P); E.tx.textContent = ""; }
        if (o.pencil !== false) { E.pen = el("g", { opacity: 0 }, P); el("path", { d: "M0,0 L14,-60 L34,-54 L16,4 Z", fill: "#e7b33a", stroke: INKE, "stroke-width": 2, "stroke-linejoin": "round" }, E.pen); el("path", { d: "M0,0 L5,-20 L14,-17 Z", fill: "#e9d2a6", stroke: INKE, "stroke-width": 1.4 }, E.pen); el("path", { d: "M0,0 L2,-7 L5,-6 Z", fill: "#3c3c3a" }, E.pen); el("path", { d: "M14,-60 L34,-54 L37,-66 L17,-72 Z", fill: "#e48a9a", stroke: INKE, "stroke-width": 2 }, E.pen); }
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const W = NB.W, Hh = NB.H;
        if (o.full) { const k = Math.min(1700 / W, 960 / Hh); E.P.setAttribute("transform", `translate(${f1(960 - (W * k) / 2)},${f1(540 - (Hh * k) / 2)}) scale(${f3(k)}) rotate(${f2(o.rot ?? -1.2)},${W / 2},${Hh / 2})`); }
        else { const k = (o.w ?? 300) / W; E.P.setAttribute("transform", `translate(${f1(o.x ?? 800)},${f1(o.y ?? 600)}) scale(${f3(k)}) rotate(${f2(o.rot ?? 0)})`); }
        const dr = o.draw, u = dr ? segE(t, dr[0], dr[1]) : 1; let left = E.total * u, pen = null;
        E.S.forEach((q, i) => { const shown = clamp(left, 0, q.len); left -= q.len; E.paths[i].setAttribute("stroke-dashoffset", f1(q.len + 1 - shown)); if (shown > 0 && shown < q.len) { let acc = 0; for (let j = 1; j < q.p.length; j++) { const l = Math.hypot(q.p[j][0] - q.p[j - 1][0], q.p[j][1] - q.p[j - 1][1]); if (acc + l >= shown) { const v = (shown - acc) / l; pen = [lerp(q.p[j - 1][0], q.p[j][0], v), lerp(q.p[j - 1][1], q.p[j][1], v)]; break; } acc += l; } } });
        if (E.tx) { const ta = o.textAt ?? (dr ? dr[1] + 0.5 : 0), n = Math.floor(Math.max(0, t - ta) * (o.cps ?? 13)), txt = String(o.text); E.tx.textContent = txt.slice(0, n); if (n > 0 && n < txt.length) { const w = n * 22; pen = [120 + w, Hh - 64]; } }
        if (E.pen) { if (pen) { E.pen.setAttribute("transform", `translate(${f1(pen[0])},${f1(pen[1])})`); E.pen.setAttribute("opacity", 1); } else E.pen.setAttribute("opacity", 0); }
      },
    };

    // ================================================================ painted_sun — a child's yellow sun painted on concrete (Nine's 2051 memory)
    // { x, y (centre), r (px, 80), rays? (12), color? ("#f2c230"), drips? (true), wall?: "#7d7a72" (a concrete patch behind it; false = none),
    //   faded? (0: 0..1), full? (true: the concrete fills the frame, drawn in the front layer — the memory insert), at? }
    OBJ.painted_sun = {
      make(g, o, id) {
        if (o.full && o.front !== false && o._stage && o._stage.front && g.parentNode !== o._stage.front) o._stage.front.appendChild(g);
        const E = { G: el("g", {}, g) }, r = RE("sun" + (o.seed ?? id)), R = o.r ?? 80, c = o.color || "#f2c230", n = o.rays ?? 12;
        if (o.wall !== false) { const ww = o.full ? 2400 : R * 5.2, wh = o.full ? 1500 : R * 4.4; el("rect", { x: -ww / 2, y: o.full ? -750 : -R * 2, width: ww, height: wh, fill: o.wall || "#7d7a72" }, E.G); if (o.full) for (let i = 0; i < 9; i++) el("path", { d: `M${f1(-1200 + r() * 2400)},${f1(-500 + r() * 1000)}l${f1(80 + r() * 260)},${f1((r() - 0.5) * 30)}`, stroke: "#66635b", "stroke-width": 3, opacity: 0.5 }, E.G); for (let i = 0; i < 14; i++) el("path", { d: `M${f1((r() - 0.5) * R * 5)},${f1((r() - 0.5) * R * 4)}l${f1(20 + r() * 50)},${f1((r() - 0.5) * 6)}`, stroke: "#6b685f", "stroke-width": 2, opacity: 0.6 }, E.G); }
        const G2 = el("g", { opacity: 1 - (o.faded ?? 0) * 0.6 }, E.G);
        let d = ""; for (let i = 0; i <= 28; i++) { const a = (i / 28) * 6.283, rr = R * (0.96 + (r() - 0.5) * 0.08); d += (i ? "L" : "M") + f1(Math.cos(a) * rr) + "," + f1(Math.sin(a) * rr); }
        el("path", { d: d + "Z", fill: c, stroke: "#c89414", "stroke-width": 3 }, G2);
        for (let i = 0; i < 7; i++) { const a = r() * 6.283, rr = R * (0.2 + r() * 0.6); el("path", { d: `M${f1(Math.cos(a) * rr - 18)},${f1(Math.sin(a) * rr)}q18,-6 36,0`, stroke: "#ffe27a", "stroke-width": 5, fill: "none", "stroke-linecap": "round", opacity: 0.7 }, G2); }
        for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + (r() - 0.5) * 0.15, r0 = R * 1.18, r1 = R * (1.55 + r() * 0.35); el("path", { d: `M${f1(Math.cos(a) * r0)},${f1(Math.sin(a) * r0)}L${f1(Math.cos(a) * r1)},${f1(Math.sin(a) * r1)}`, stroke: c, "stroke-width": f1(R * (0.13 + r() * 0.05)), "stroke-linecap": "round" }, G2); }
        if (o.drips !== false) for (let i = 0; i < 5; i++) { const x = (r() - 0.5) * R * 1.4, y0 = Math.sqrt(Math.max(0, R * R - x * x)) * 0.95, L = R * (0.2 + r() * 0.6); el("path", { d: `M${f1(x)},${f1(y0)}l0,${f1(L)}`, stroke: c, "stroke-width": f1(R * 0.05), "stroke-linecap": "round" }, G2); el("circle", { cx: f1(x), cy: f1(y0 + L), r: f1(R * 0.04), fill: c }, G2); }
        return E;
      },
      draw(E, o, t, on) { E.G.setAttribute("transform", `translate(${f1(o.x ?? 960)},${f1(o.y ?? 540)})`); E.G.setAttribute("opacity", on ? 1 : 0); },
    };

    // ================================================================ drone_swarm `into.hole` / `into.behind` — vanish BEHIND the painted mouth
    // into: { point, r?, at?, hole?: poly (the tunnel opening as painted: a member that has come within `r` of the point is drawn only INSIDE
    //   it — the portal round the arch hides it — and darkens into the tunnel instead of fading in the air), behind?: poly (the hill / portal
    //   face in front of the tunnel, side views: a member within `r` is hidden where it overlaps it), dark? (0.85: how dark at the point) }
    if (OBJ.drone && !OBJ.drone.__e) {
      const d0 = OBJ.drone;
      OBJ.drone = {
        ...d0,
        draw: (E, o, t, on, S) => {
          d0.draw(E, o, t, on, S);
          const IN = o._sw && o._sw.sw && o._sw.sw.into; if (!IN || !(IN.hole || IN.behind) || !E || !E.G) return;
          if (!E._eClip) { const id = sidE((o.id || "dr") + "_" + Math.round((o._sw.ph || 0) * 1e6)) + "ih", defs = el("defs", {}, E.G.parentNode || E.G); const cp = el("clipPath", { id, clipPathUnits: "userSpaceOnUse" }, defs); E._eClipP = el("path", { "clip-rule": "evenodd", d: IN.hole ? polyD(IN.hole) : `M-4000,-4000H6000V6000H-4000Z ${polyD(IN.behind)}` }, cp); E._eClip = id; }
          const st = typeof OBJ.drone.pos === "function" ? OBJ.drone.pos(o, t, S) : null, P = st ? [st.x, st.y] : null;
          const d = P ? Math.hypot(P[0] - IN.point[0], P[1] - IN.point[1]) : 1e9, near = d < (IN.r ?? 320) * (IN.clipK ?? 0.7);
          const tgt = [E.G, E.FX].filter(Boolean);
          for (const g of tgt) { if (near) g.setAttribute("clip-path", `url(#${E._eClip})`); else g.removeAttribute("clip-path"); }
          if (near) { const k = clamp(d / ((IN.r ?? 320) * 0.7), 0, 1), dk = (IN.dark ?? 0.85) * (1 - k); E.G.setAttribute("opacity", 1); E.G.style.filter = dk > 0.02 ? `brightness(${f2(1 - dk)})` : ""; }
          else if (E.G.style) E.G.style.filter = "";
        },
      };
      Object.defineProperty(OBJ.drone, "__e", { value: true, enumerable: false });
    }

    // ================================================================ hooks at the end of mountShot (called from the end of mountShot)
    const isMachineE = (A) => !!(A && A.spec && (A.spec.body || []).some((b) => b && (b.type === "machine_shell" || b.type === "machine_face")) && !(A.spec.body || []).some((b) => b && b.type === "security_robot"));
    let nE = 0;
    Object.defineProperty(OBJ, "__sp01Epost", { enumerable: false, value: (S) => {
      // (1) a bullet hit on Nine: machine_hit (sparks + white chips) instead of the dry body puff
      const mach = new Set(S.list.filter(isMachineE).map((A) => A.key));
      if (mach.size) for (let i = S.objs.length - 1; i >= 0; i--) { const ob = S.objs[i], o = ob.o; if (o.type === "bullet_hit" && o.actor && mach.has(o.actor) && (o.kind || "body") === "body" && !o._e) { if (ob.g && ob.g.parentNode) ob.g.parentNode.removeChild(ob.g); S.objs.splice(i, 1); const n = { type: "machine_hit", actor: o.actor, pt: o.pt || "chest", at: Array.isArray(o.at) ? o.at : [o.at ?? 0], seed: `${S.shot.id}${nE}`, _e: 1 }; n._stage = S; const g = el("g", {}, S.front); S.objs.push({ o: n, g, E: OBJ.machine_hit.make(g, n, `${S.shot.id}mh${nE++}`), sortable: false }); } }
      // (2) water_surge `kill: [actor keys]` → a fold-down step when the light front reaches each one's feet (standing in the water)
      for (const ob of S.objs) { const o = ob.o; if (o.type !== "water_surge" || !Array.isArray(o.kill)) continue; for (const k of o.kill) { const A = S.actors[k]; if (!A) continue; const p = posBefore(A, o.at ?? 0), tk = surgeT(o, p); if (tk == null) continue; (A.do ||= []).push({ t: tk, jolt: { lean: 6, dur: 0.25 } }, { t: tk + 0.14, down: { style: "fold", dur: 0.7 } }); A.do.sort((a, b) => a.t - b.t); } }
    } });
  }
  // ---- H2-SP01 engine pass E END (stage)
  // ---- H2-SP01 engine pass v13 START (stage, 2026-11-20) — the v13 script (owner re-lock 2026-11-20): guide/set-pieces.md "H2-SP01 v13"
  // + guide/robots.md "H2-SP01 v13: mirror shields and the reflected laser". OPT-IN: new object names only (pov_arms, shutter_drop,
  // floor_charge, valve_amp, speaker_cabinet) + opt-in fields on existing objects: arm_laser `bounce` / `emitter` / `burn` / `spit` /
  // `pulses` / `to: { actor, pt: "shield" }`, cctv `archive` / `grey` / `line`, charge_cable `audio: true` (without them each object
  // draws exactly as before). Every effect is a pure function of the shot time, seeded by the object's id (seekable).
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const sidV = (s) => String(s).replace(/[^a-zA-Z0-9_-]/g, "");
    const segV = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a), 0, 1);
    const smV = (u) => u * u * (3 - 2 * u);
    const RV = (s) => rng(hash("sp01V:" + s));
    const INKV = "#141414";
    const kV = (v, t, d) => { if (v == null) return d; if (typeof v === "number") return v; if (!Array.isArray(v) || !v.length) return d; if (t <= v[0][0]) return v[0][1]; for (let i = 1; i < v.length; i++) if (t <= v[i][0]) { const [t0, a0] = v[i - 1], [t1, a1] = v[i], u = smV(segV(t, t0, t1)); return a0 + (a1 - a0) * u; } return v[v.length - 1][1]; };
    const kPV = (v, t, d) => { if (!v) return d; if (typeof v[0] === "number") return v; if (!v.length) return d; if (t <= v[0][0]) return v[0][1]; for (let i = 1; i < v.length; i++) if (t <= v[i][0]) { const [t0, a0] = v[i - 1], [t1, a1] = v[i], u = smV(segV(t, t0, t1)); return [lerp(a0[0], a1[0], u), lerp(a0[1], a1[1], u)]; } return v[v.length - 1][1]; };
    const stepV = (v, t, d) => { if (!Array.isArray(v) || !v.length || !Array.isArray(v[0])) return v ?? d; let r = d, tk = -1e9; for (const q of v) if (t >= q[0]) { r = q[1]; tk = q[0]; } return r; };
    const stepTk = (v, t) => { if (!Array.isArray(v) || !Array.isArray(v[0])) return -1e9; let tk = -1e9; for (const q of v) if (t >= q[0]) tk = q[0]; return tk; };
    const winV = (W, t) => !W || W === true || (Array.isArray(W) && W.some((w) => (Array.isArray(w) ? t >= w[0] && t < (w[1] ?? 1e9) : false)));
    const polyDV = (P) => "M" + P.map((q) => f1(q[0]) + "," + f1(q[1])).join("L") + "Z";
    const softV = (defs, id, c0, c1, a0 = 0.9) => { const g = el("radialGradient", { id }, defs); el("stop", { offset: 0, "stop-color": c0, "stop-opacity": a0 }, g); el("stop", { offset: 0.6, "stop-color": c1 || c0, "stop-opacity": a0 * 0.55 }, g); el("stop", { offset: 1, "stop-color": c1 || c0, "stop-opacity": 0 }, g); return `url(#${id})`; };
    const blurV = (defs, id, sd) => { const f = el("filter", { id, x: "-60%", y: "-60%", width: "220%", height: "220%" }, defs); el("feGaussianBlur", { stdDeviation: sd }, f); return `url(#${id})`; };
    const hsV = (A) => (A && A.cur ? (A.hsNow || (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1)) : 1);
    const actPtV = (S, key, at) => { const A = S && S.actors[key]; if (!A || !A.J || !A.cur) return null; const q = typeof at === "function" ? at(A.J) : bodyPt(A.J, at || "chest"), hs = hsV(A); return [A.cur.x + A.cur.face * q[0] * hs, A.cur.y + q[1] * hs, hs]; };
    // sparks: n short bright streaks from a point (pure in age); dirA / spread in radians; g = gravity px/s²
    const sparkV = (x, y, age, life, n, k, seed, dirA, spread, g0) => { if (age < 0 || age > life) return ""; const r = RV(seed); let d = ""; for (let i = 0; i < n; i++) { const a = (dirA ?? -Math.PI / 2) + (r() - 0.5) * (spread ?? 6.283), v = (140 + 260 * r()) * k, g = (g0 ?? 520) * k, u = age, px = x + Math.cos(a) * v * u, py = y + Math.sin(a) * v * u + 0.5 * g * u * u, L = (3 + 6 * r()) * k * (1 - age / life); const vx = Math.cos(a) * v, vy = Math.sin(a) * v + g * u, vl = Math.hypot(vx, vy) || 1; d += `M${f1(px)},${f1(py)}l${f1((-vx / vl) * L)},${f1((-vy / vl) * L)}`; } return d; };
    // a continuous spray: bursts every 1/rate s, each living `life` s (pure in t)
    const sprayV = (x, y, t, t0, t1, rate, life, n, k, seed, dirA, spread, g) => { let d = ""; const i0 = Math.max(Math.ceil((t - life - t0) * rate), 0), i1 = Math.floor((Math.min(t, t1) - t0) * rate); for (let i = i0; i <= i1; i++) { const tb = t0 + i / rate; if (tb > t || tb > t1) break; d += sparkV(x, y, t - tb, life, n, k, seed + ":" + i, dirA, spread, g); } return d; };
    // a full-frame svg fixed over the camera (screen space: the camera may drift / zoom under it)
    const screenSvgV = (S, g) => { const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null); try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden"); ((S && S.cam && S.cam.parentNode) || g).appendChild(svg); } catch (e) { g.appendChild(svg); } return svg; };
    const hexLV = (a, b, u) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), c = (s) => Math.round(((A >> s) & 255) + (((B >> s) & 255) - ((A >> s) & 255)) * clamp(u, 0, 1)); return "#" + [16, 8, 0].map((s) => c(s).toString(16).padStart(2, "0")).join(""); };
    const heatColV = (h, cold, warm, hot) => (h < 0.55 ? hexLV(cold, warm, h / 0.55) : hexLV(warm, hot, (h - 0.55) / 0.45));
    const add2 = (a, b) => [a[0] + b[0], a[1] + b[1]], mul2 = (a, k) => [a[0] * k, a[1] * k], nrm2 = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };

    // ================================================================ pov_arms — Nine's own forearms in first-person view (screen space)
    // { right?: ARM, left?: ARM, w? (px: forearm width where it enters the frame, 170), sleeve? ("#4a4d52" = his jacket | false), cuff? (0.46:
    //   where the sleeve ends along the forearm), halo? ("#f3efe4": the light rim round his black limbs, as on his cast figure), dead?: DEAD,
    //   glass?: true | n (broken-glass shards at the frame edges, out of focus), shake?: [[t, dur, amp]], strain? (px: the struggle jitter),
    //   bgBlur? (px: the plate behind goes soft — depth), bgDim? (0..1), at?, until?, roll? (v13b: default the dead face follows cam.roll;
    //   false = screen-fixed; deg = its own tilt) }
    // ARM: { wrist: [x, y] | [[t, [x, y]], …] | "neck" | "collar" | [[t, "neck" | "collar" | [x, y]], …] (the dead man's throat / collar:
    //   the hand rides on them), from? ([x, y]: the root of the forearm below the frame edge; default 300 px out to its side under the frame),
    //   hand?: "relax" | "open" | "claw" | "fist" | "grip" | "point" | [[t, shape], …] (blended 0.12 s), torn? (left: true — the torn skin with
    //   the white shell and the laser emitter), emitter?: "blue" | "red" | "black" | "off" | [[t, state], …] (left default "black": burnt out),
    //   sparks?: [t, …] | [[t0, t1], …] (blue sparks bursting / pouring out through the torn skin), fizz?: [t, …] (a failed shot: the emitter
    //   flickers weak and dies — "Nothing."), fire?: [[t0, t1]] + beam?: [x, y] (a working laser beam from the emitter; Day 0 only),
    //   blade?: { out: 0..1 | [[t, v], …], heat?, len? (px, 760) } (right: the laser blade sliding out of the forearm and back in),
    //   tremble?: px | [[t0, t1, px], …] ("your right hand trembles"), rot? (deg) }
    // DEAD: { x, y | xy: [[t, [x, y]], …] (head centre), r? (px, 330) | [[t, r], …] ("closer" = r keys), fill? (world head colour),
    //   snap?: [t, …] (each a bite: the jaw drops, then slams shut, teeth showing), tilt? (deg | keys), strain? (px jitter), collar? ("#8b8f86"
    //   | false: a torn shirt collar round the neck), arms? (true: its stick arms reaching past him to the frame's lower corners) }
    const HANDS = {
      // [palm half-width at the wrist, at the knuckles], fingers [x0, l1, a1, l2, a2] ×4 (Wh units, deg from forward, + toward the hand's
      // outer side), thumb [x0 (× side), y0, l1, a1 (× side), l2, a2 (× side)]
      relax: { pw: [0.36, 0.5], f: [[-0.36, 0.3, -9, 0.24, -4], [-0.12, 0.34, -3, 0.26, -2], [0.12, 0.33, 3, 0.25, 2], [0.36, 0.27, 9, 0.2, 5]], th: [0.42, 0.22, 0.28, 52, 0.2, 22] },
      open: { pw: [0.36, 0.52], f: [[-0.38, 0.36, -24, 0.3, -6], [-0.13, 0.4, -8, 0.32, -2], [0.13, 0.39, 8, 0.31, 2], [0.38, 0.32, 24, 0.26, 6]], th: [0.42, 0.22, 0.32, 74, 0.26, 18] },
      claw: { pw: [0.36, 0.52], f: [[-0.38, 0.3, -18, 0.16, -40], [-0.13, 0.33, -6, 0.18, -30], [0.13, 0.33, 6, 0.18, 30], [0.38, 0.27, 18, 0.15, 40]], th: [0.42, 0.22, 0.3, 64, 0.16, -30] },
      fist: { pw: [0.38, 0.52], f: [[-0.36, 0.13, -4, 0.05, 0], [-0.12, 0.15, -1, 0.05, 0], [0.12, 0.15, 1, 0.05, 0], [0.36, 0.12, 4, 0.05, 0]], th: [0.44, 0.3, 0.24, -62, 0.16, -20] },
      grip: { hook: true, pw: [0.38, 0.54], f: [[-0.38, 0.34, -6, 0.26, -64], [-0.13, 0.38, -2, 0.3, -66], [0.13, 0.37, 2, 0.3, -68], [0.38, 0.31, 6, 0.24, -66]], th: [0.44, 0.24, 0.36, 26, 0.3, 58] },
      point: { pw: [0.36, 0.5], f: [[-0.36, 0.13, -4, 0.05, 0], [-0.12, 0.15, -1, 0.05, 0], [0.12, 0.42, 0, 0.32, 0], [0.36, 0.12, 4, 0.05, 0]], th: [0.44, 0.3, 0.24, -62, 0.16, -20] },
    };
    const lerpArr = (a, b, u) => (Array.isArray(a) ? a.map((x, i) => lerpArr(x, b[i], u)) : lerp(a, b, u));
    const handAt = (spec, t) => { if (!Array.isArray(spec)) return HANDS[spec] || HANDS.relax; let prev = null, cur = spec[0][1], tk = spec[0][0]; for (const q of spec) if (t >= q[0]) { prev = cur; cur = q[1]; tk = q[0]; } const H1 = HANDS[cur] || HANDS.relax; if (!prev || prev === cur) return H1; const u = smV(segV(t, tk, tk + 0.12)); return u >= 1 ? H1 : { hook: H1.hook, pw: lerpArr((HANDS[prev] || HANDS.relax).pw, H1.pw, u), f: lerpArr((HANDS[prev] || HANDS.relax).f, H1.f, u), th: lerpArr((HANDS[prev] || HANDS.relax).th, H1.th, u) }; };
    const deadGeom = (o, t) => {
      const D = o.dead; if (!D) return null;
      const xy = D.xy ? kPV(D.xy, t, [960, 420]) : [D.x ?? 960, D.y ?? 420], r = kV(D.r, t, 330), tilt = kV(D.tilt, t, 0) * D2R;
      const j = D.strain ? (() => { const q = RV("dj" + Math.floor(t * 20) + (o.id || "")); return [(q() - 0.5) * 2 * D.strain, (q() - 0.5) * 2 * D.strain]; })() : [0, 0];
      const c = [xy[0] + j[0], xy[1] + j[1]], rot = (p) => [c[0] + p[0] * Math.cos(tilt) - p[1] * Math.sin(tilt), c[1] + p[0] * Math.sin(tilt) + p[1] * Math.cos(tilt)];
      return { c, r, tilt, rot, neck: rot([0, 1.1 * r]), collar: rot([0, 1.34 * r]), base: rot([0, 1.48 * r]) };
    };
    OBJ.pov_arms = {
      make(g, o, id) {
        const S = o._stage, E = { id: sidV(id) + "pv" };
        E.svg = screenSvgV(S, g); E.root = el("g", { opacity: 0 }, E.svg);
        const defs = el("defs", {}, E.root);
        E.bl = blurV(defs, E.id + "b", 9); E.blS = blurV(defs, E.id + "bs", 3.2); E.gl = softV(defs, E.id + "g", "#ffffff", "#9fe6ff", 1); E.rd = softV(defs, E.id + "r", "#ffd0a8", "#ff4a2a", 1);
        E.cam0 = (S && S.cam && S.cam.style && S.cam.style.filter) || "";
        // the dead man (behind the arms)
        if (o.dead) {
          const D = o.dead, G = (E.dead = { g: el("g", {}, E.root) });
          const fills = (data().world || {}).head_fills || ["#a9b8a3"], fill = D.fill || fills[Math.floor(RV("df" + (o.id || id))() * fills.length)];
          G.arms = el("path", { fill: "none", stroke: INKV, "stroke-linecap": "round", "stroke-linejoin": "round" }, G.g);
          G.fing = el("path", { fill: "none", stroke: INKV, "stroke-linecap": "round" }, G.g);
          G.body = el("path", { fill: "none", stroke: INKV, "stroke-linecap": "round" }, G.g);
          G.collar = D.collar === false ? null : el("path", { fill: D.collar || "#d6d1bf", stroke: INKV, "stroke-linejoin": "round" }, G.g);
          G.collarL = D.collar === false ? null : el("path", { fill: "none", stroke: shadeCol15(D.collar || "#d6d1bf", 0.62), "stroke-linecap": "round" }, G.g);
          G.head = el("circle", { fill, stroke: INKV }, G.g);
          G.shade = el("path", { fill: "#000", opacity: 0.08 }, G.g);
          G.eyes = [0, 1].map(() => el("ellipse", { fill: "#f4f6f2", stroke: INKV }, G.g));
          G.mouth = el("path", { fill: "#5a2b2b", stroke: INKV, "stroke-linejoin": "round" }, G.g);
          G.teeth = el("path", { fill: "#f2efe4", stroke: INKV, "stroke-linejoin": "round" }, G.g);
        }
        // the arms (left first: the right hand grips over it)
        E.arms = {};
        for (const side of ["left", "right"]) {
          if (!o[side]) continue;
          const A = (E.arms[side] = { g: el("g", {}, E.root) }), g2 = A.g;
          A.blade = { glow: el("path", { fill: "none", "stroke-linecap": "round", opacity: 0, filter: E.bl }, g2), mid: el("path", { fill: "none", "stroke-linecap": "round", opacity: 0 }, g2), core: el("path", { fill: "none", "stroke-linecap": "round", opacity: 0 }, g2) };
          A.halo = el("path", { fill: o.halo || "#f3efe4", stroke: o.halo || "#f3efe4", "stroke-linejoin": "round" }, g2);
          A.arm = el("path", { fill: INKV, stroke: "none" }, g2);
          A.sleeve = o.sleeve === false ? null : el("path", { fill: o.sleeve || "#4a4d52", stroke: INKV, "stroke-linejoin": "round" }, g2);
          A.folds = o.sleeve === false ? null : el("path", { fill: "none", stroke: shadeCol15(o.sleeve || "#4a4d52", 0.7), "stroke-linecap": "round" }, g2);
          A.shell = el("path", { fill: "#eef3f6", stroke: INKV, "stroke-linejoin": "round", opacity: 0 }, g2);
          A.shellSeam = el("path", { fill: "none", stroke: "#7fd3ff", "stroke-linecap": "round", opacity: 0 }, g2);
          A.torn = el("path", { fill: "none", stroke: INKV, "stroke-linejoin": "round", opacity: 0 }, g2);
          A.emG = el("circle", { fill: E.gl, opacity: 0 }, g2); A.emRing = el("circle", { fill: "#2e3338", stroke: INKV, opacity: 0 }, g2); A.em = el("circle", { fill: "#9fe6ff", opacity: 0 }, g2); A.emCrack = el("path", { fill: "none", stroke: "#0b0d0f", "stroke-linecap": "round", opacity: 0 }, g2);
          A.slot = el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, g2); A.slotG = el("path", { fill: "none", stroke: "#9fe6ff", "stroke-linecap": "round", opacity: 0, filter: E.blS }, g2);
          A.hHalo = el("path", { fill: o.halo || "#f3efe4", stroke: o.halo || "#f3efe4", "stroke-linecap": "round", "stroke-linejoin": "round" }, g2);
          A.hInk = el("path", { fill: INKV, stroke: INKV, "stroke-linecap": "round", "stroke-linejoin": "round" }, g2);
          A.tend = el("path", { fill: "none", stroke: "#3a4046", "stroke-linecap": "round" }, g2);
          A.beam = { glow: el("path", { fill: "none", stroke: "#9fe6ff", "stroke-linecap": "round", opacity: 0, filter: E.bl }, g2), core: el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, g2) };
          A.spG = el("path", { fill: "none", stroke: "#7fd3ff", "stroke-linecap": "round", opacity: 0, filter: E.blS }, g2);
          A.sp = el("path", { fill: "none", stroke: "#eefaff", "stroke-linecap": "round", opacity: 0 }, g2); A.sp2 = el("path", { fill: "none", stroke: "#ffcf7a", "stroke-linecap": "round", opacity: 0 }, g2);
          A.smoke = Array.from({ length: 5 }, () => el("circle", { fill: "#9a9a96", opacity: 0 }, g2));
        }
        // broken glass at the frame edges (in front, out of focus)
        if (o.glass) {
          const r = RV("gl" + (o.id || id)), n = o.glass === true ? 10 : +o.glass, G = (E.glass = el("g", { filter: E.blS }, E.root));
          E.shards = [];
          for (let i = 0; i < n; i++) {
            const edge = i % 4 === 3 ? (r() < 0.5 ? "l" : "r") : "b", s = 50 + 120 * r();
            const c = edge === "b" ? [80 + r() * 1760, 1080 - 10 * r()] : [edge === "l" ? 10 * r() : 1910 + 10 * r(), 700 + 380 * r()];
            const pts = [0, 1, 2].map((k) => { const a = (k / 3) * 6.283 + r() * 1.4; return [c[0] + Math.cos(a) * s * (0.5 + 0.5 * r()), c[1] + Math.sin(a) * s * 0.7 * (0.5 + 0.5 * r())]; });
            el("path", { d: polyDV(pts), fill: "#dff2f8", "fill-opacity": 0.42, stroke: INKV, "stroke-width": 4, "stroke-linejoin": "round" }, G);
            el("path", { d: `M${f1(lerp(pts[0][0], pts[1][0], 0.3))},${f1(lerp(pts[0][1], pts[1][1], 0.3))}L${f1(lerp(pts[0][0], pts[2][0], 0.45))},${f1(lerp(pts[0][1], pts[2][1], 0.45))}`, stroke: "#ffffff", "stroke-width": 5, "stroke-linecap": "round", opacity: 0.8 }, G);
          }
        }
        return E;
      },
      draw(E, o, t, on0, S) {
        const on = on0 && (o.at == null || t >= o.at) && (o.until == null || t < o.until);
        E.root.setAttribute("opacity", on ? 1 : 0); try { E.svg.style.opacity = on ? "1" : "0"; } catch (e) { /* validator */ }
        if (S && S.cam && S.cam.style && (o.bgBlur || o.bgDim)) S.cam.style.filter = on ? `${E.cam0 ? E.cam0 + " " : ""}blur(${f1(o.bgBlur || 0)}px) brightness(${f2(1 - (o.bgDim || 0))})` : E.cam0;
        if (!on) return;
        let sx = 0, sy = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) { const k = 1 - (t - a) / d; sx += Math.sin((t - a) * 63) * amp * k; sy += Math.cos((t - a) * 51) * amp * k * 0.7; }
        E.root.setAttribute("transform", `translate(${f1(sx)},${f1(sy)})`);
        const DG = deadGeom(o, t), w0 = o.w ?? 170, halo = Math.max(3, w0 * 0.055), ink = Math.max(3, w0 * 0.045);
        // SP01 v13b (2026-11-20): the view's roll. The dead man is in the world: he tilts with the plate under `cam.roll` (about the frame
        // centre, as the camera does); the forearms belong to the viewer — their roots stay under the frame, only the gripped point
        // (neck / collar) follows the tilted face. `roll: false` = the old screen-fixed layer; `roll: deg` = a fixed tilt of its own.
        const rlV = o.roll === false ? 0 : typeof o.roll === "number" ? o.roll : (() => { const C = S && S.shot && S.shot.stage && S.shot.stage.cam; return C && C.roll != null ? (typeof C.roll === "number" ? C.roll : keyAt(C.roll, t, 0)) : 0; })();
        const rlA = rlV * D2R, rlP = (p) => (rlV ? [960 + (p[0] - 960) * Math.cos(rlA) - (p[1] - 540) * Math.sin(rlA), 540 + (p[0] - 960) * Math.sin(rlA) + (p[1] - 540) * Math.cos(rlA)] : p);
        if (E.dead && (rlV || E._rl)) { E.dead.g.setAttribute("transform", rlV ? `rotate(${f2(rlV)} 960 540)` : ""); E._rl = !!rlV; }
        // ---- the dead man
        if (E.dead && DG) {
          const D = o.dead, G = E.dead, r = DG.r, rot = DG.rot;
          const lw = r * 0.27, base = DG.base;
          G.body.setAttribute("d", `M${f1(DG.neck[0])},${f1(DG.neck[1])}L${f1(base[0])},${f1(base[1])}L${f1(rot([0, 4.2 * r])[0])},${f1(rot([0, 4.2 * r])[1])}`); G.body.setAttribute("stroke-width", f1(lw));
          if (D.arms !== false) {
            const ph = t * 1.7, arm = (sg) => { const e = rot([sg * 1.4 * r, 1.72 * r + 0.06 * r * Math.sin(ph + sg)]), h = rot([sg * 2.25 * r, 2.08 * r + 0.1 * r * Math.sin(ph * 1.3 + sg)]); return { e, h }; };
            let d = "", fd = ""; for (const sg of [-1, 1]) { const { e, h } = arm(sg); d += `M${f1(base[0])},${f1(base[1])}L${f1(e[0])},${f1(e[1])}L${f1(h[0])},${f1(h[1])}`; for (let k = 0; k < 4; k++) { const a = Math.atan2(h[1] - e[1], h[0] - e[0]) + (k - 1.5) * 0.28, L = 0.42 * r; fd += `M${f1(h[0])},${f1(h[1])}l${f1(Math.cos(a) * L)},${f1(Math.sin(a) * L)}`; } }
            G.arms.setAttribute("d", d); G.arms.setAttribute("stroke-width", f1(lw)); G.fing.setAttribute("d", fd); G.fing.setAttribute("stroke-width", f1(lw * 0.38));
          } else { G.arms.setAttribute("d", ""); G.fing.setAttribute("d", ""); }
          if (G.collar) {
            const q = (x, y) => rot([x * r, y * r]), P2 = (p) => `${f1(p[0])},${f1(p[1])}`;
            G.collar.setAttribute("d", `M${P2(q(-0.13, 1.22))}L${P2(q(-0.5, 1.36))}L${P2(q(-0.46, 1.5))}L${P2(q(-0.04, 1.62))}L${P2(q(-0.1, 1.4))}Z M${P2(q(0.13, 1.22))}L${P2(q(0.52, 1.34))}L${P2(q(0.5, 1.48))}L${P2(q(0.06, 1.63))}L${P2(q(0.12, 1.41))}Z`);
            G.collar.setAttribute("stroke-width", f1(r * 0.04));
            G.collarL.setAttribute("d", `M${P2(q(-0.38, 1.4))}L${P2(q(-0.18, 1.5))}M${P2(q(0.4, 1.39))}L${P2(q(0.2, 1.5))}`); G.collarL.setAttribute("stroke-width", f1(r * 0.018));
          }
          G.head.setAttribute("cx", f1(DG.c[0])); G.head.setAttribute("cy", f1(DG.c[1])); G.head.setAttribute("r", f1(r)); G.head.setAttribute("stroke-width", f1(r * 0.075));
          { const q = (x, y) => rot([x * r, y * r]), a = q(-0.62, 0.62), b = q(0.1, 0.96), c2 = q(0.8, 0.5); G.shade.setAttribute("d", `M${f1(a[0])},${f1(a[1])}Q${f1(b[0])},${f1(b[1])} ${f1(c2[0])},${f1(c2[1])}Q${f1(q(0.2, 1.0)[0])},${f1(q(0.2, 1.0)[1])} ${f1(a[0])},${f1(a[1])}Z`); }
          G.eyes.forEach((e, i) => { const p = rot([(i ? 0.33 : -0.33) * r, -0.05 * r]); e.setAttribute("cx", f1(p[0])); e.setAttribute("cy", f1(p[1])); e.setAttribute("rx", f1(0.2 * r)); e.setAttribute("ry", f1(0.2 * r)); e.setAttribute("stroke-width", f1(r * 0.05)); });
          // the mouth: hungry, half open, chewing; a snap = the jaw drops wide (0.16 s), then slams shut (0.06 s), teeth showing
          let open = 0.42 + 0.12 * Math.sin(t * 7.3);
          for (const s0 of D.snap || []) { const u = t - s0; if (u >= -0.16 && u < 0) open = Math.max(open, lerp(0.42, 1.25, smV((u + 0.16) / 0.16))); else if (u >= 0 && u < 0.07) open = lerp(1.25, 0.08, u / 0.07); else if (u >= 0.07 && u < 0.22) open = Math.min(open, lerp(0.08, 0.42, (u - 0.07) / 0.15)); }
          const mc = rot([0, 0.5 * r]), mrx = 0.19 * r * (0.9 + 0.2 * Math.min(1, open)), mry = 0.13 * r * open, P2 = (p) => `${f1(p[0])},${f1(p[1])}`;
          const ml = rot([-mrx / 1, 0.5 * r]), mr = rot([mrx, 0.5 * r]), mt = rot([0, 0.5 * r - mry]), mb = rot([0, 0.5 * r + mry]);
          G.mouth.setAttribute("d", `M${P2(ml)}Q${P2(rot([-mrx, 0.5 * r - mry * 1.3]))} ${P2(mt)}Q${P2(rot([mrx, 0.5 * r - mry * 1.3]))} ${P2(mr)}Q${P2(rot([mrx, 0.5 * r + mry * 1.3]))} ${P2(mb)}Q${P2(rot([-mrx, 0.5 * r + mry * 1.3]))} ${P2(ml)}Z`);
          G.mouth.setAttribute("stroke-width", f1(r * 0.03));
          let td = ""; if (mry > r * 0.03) { const tw = mrx * 0.36, th = Math.min(mry * 0.55, r * 0.07); for (const [sy2, k0] of [[-1, 0], [1, 1]]) for (let k = 0; k < 4 - k0; k++) { const x0 = -mrx * 0.78 + k * tw * 1.12 + k0 * tw * 0.55, y0 = 0.5 * r + sy2 * mry * 0.92; const a = rot([x0, y0]), b = rot([x0 + tw, y0]), c3 = rot([x0 + tw * 0.5, y0 - sy2 * th]); td += `M${P2(a)}L${P2(b)}L${P2(c3)}Z`; } }
          G.teeth.setAttribute("d", td); G.teeth.setAttribute("stroke-width", f1(r * 0.012));
          void mc;
        }
        // ---- the arms
        for (const side of ["left", "right"]) {
          const A = E.arms[side], X = o[side]; if (!A || !X) continue;
          const sg = side === "right" ? 1 : -1;
          // the wrist: a point, point keys, or the dead man's neck / collar (named keys blend 0.25 s)
          const tgt = (v) => (v === "neck" || v === "collar" ? (DG ? rlP(DG[v]) : [960, 760]) : v);
          const Lh0 = (o.w ?? 170) * 0.74 * 1.18 * 0.95; // the hand's reach from the wrist to the gripped point
          const named = typeof X.wrist === "string" || (Array.isArray(X.wrist) && Array.isArray(X.wrist[0]) && X.wrist.some((q) => typeof q[1] === "string"));
          let wr, from = X.from || null;
          if (named) {
            from = from || [(DG ? rlP(DG.neck)[0] : 960) + sg * 420, 1260];
            const res = (v) => { const p = tgt(v); if (typeof v !== "string") return p; const dd = nrm2([p[0] - from[0], p[1] - from[1]]); return [p[0] - dd[0] * Lh0, p[1] - dd[1] * Lh0]; };
            if (typeof X.wrist === "string") wr = res(X.wrist);
            else { let prev = null, cur = X.wrist[0][1], tk = X.wrist[0][0]; for (const q of X.wrist) if (t >= q[0]) { prev = cur; cur = q[1]; tk = q[0]; } const p1 = res(cur); if (prev == null || prev === cur) wr = p1; else { const p0 = res(prev), u = smV(segV(t, tk, tk + 0.25)); wr = [lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u)]; } }
          } else { wr = kPV(X.wrist, t, [960 + sg * 360, 820]); from = from || [wr[0] + sg * 300, 1260]; }
          let trem = 0; if (typeof X.tremble === "number") trem = X.tremble; else for (const [a, b, amp] of X.tremble || []) if (t >= a && t < b) trem = Math.max(trem, amp);
          if (trem) { const q = RV(side + "tr" + Math.floor(t * 30)); wr = [wr[0] + (q() - 0.5) * 2 * trem, wr[1] + (q() - 0.5) * 2 * trem]; }
          if (o.strain) { const q = RV(side + "st" + Math.floor(t * 20)); wr = [wr[0] + (q() - 0.5) * o.strain, wr[1] + (q() - 0.5) * o.strain]; }
          const d = nrm2([wr[0] - from[0], wr[1] - from[1]]), n = [-d[1], d[0]], rot0 = (X.rot || 0) * D2R;
          const dR = rot0 ? [d[0] * Math.cos(rot0) - d[1] * Math.sin(rot0), d[0] * Math.sin(rot0) + d[1] * Math.cos(rot0)] : d, nR = [-dR[1], dR[0]];
          const wA = w0, wB = w0 * 0.74, Lf = Math.hypot(wr[0] - from[0], wr[1] - from[1]);
          const at = (u, k) => [from[0] + d[0] * Lf * u + n[0] * k, from[1] + d[1] * Lf * u + n[1] * k], wAt = (u) => lerp(wA, wB, u) / 2;
          const P2 = (p) => `${f1(p[0])},${f1(p[1])}`;
          const armPoly = [at(0, -wAt(0)), at(1, -wAt(1)), at(1.04, 0), at(1, wAt(1)), at(0, wAt(0))];
          A.arm.setAttribute("d", polyDV(armPoly)); A.halo.setAttribute("d", polyDV(armPoly)); A.halo.setAttribute("stroke-width", f1(halo * 2));
          const cuff = X.cuff ?? o.cuff ?? 0.46;
          if (A.sleeve) {
            const k = 1.12, ragged = (u0) => { let s = ""; const r = RV(side + "cf"); for (let i = 0; i <= 6; i++) { const kk = -wAt(u0) * k + (2 * wAt(u0) * k * i) / 6, uu = u0 + (i % 2 ? 0.015 : 0) + (r() - 0.5) * 0.01; s += `L${P2(at(uu, kk))}`; } return s; };
            A.sleeve.setAttribute("d", `M${P2(at(-0.05, -wAt(0) * k))}${ragged(cuff).replace(/^L/, "L")}L${P2(at(-0.05, wAt(0) * k))}Z`.replace(/L([^L]*)$/, "L$1"));
            A.sleeve.setAttribute("stroke-width", f1(ink));
            A.folds.setAttribute("d", `M${P2(at(0.12, -wAt(0.12) * 0.7))}Q${P2(at(0.2, 0))} ${P2(at(0.16, wAt(0.16) * 0.6))}M${P2(at(0.3, -wAt(0.3) * 0.5))}L${P2(at(0.36, wAt(0.36) * 0.3))}`); A.folds.setAttribute("stroke-width", f1(ink * 0.7));
          }
          // the torn skin + the white shell + the laser emitter (left forearm)
          const torn = X.torn ?? side === "left";
          if (torn) {
            const u0 = Math.max(cuff + 0.06, 0.52), u1 = 0.93, r = RV(side + "tn"), zz = (u, s) => { let p = ""; for (let i = 0; i <= 6; i++) { const kk = -wAt(u) * 0.86 + (1.72 * wAt(u) * i) / 6; p += `${i ? "L" : ""}${P2(at(u + s * (i % 2 ? 0.03 : 0) + (r() - 0.5) * 0.012, kk))}`; } return p; };
            const top = zz(u0, -1), bot = zz(u1, 1).split("L").reverse().join("L");
            A.shell.setAttribute("d", `M${top}L${bot}Z`); A.shell.setAttribute("stroke-width", f1(ink * 0.8)); A.shell.setAttribute("opacity", 1);
            A.torn.setAttribute("d", `M${top}M${zz(u1, 1)}`); A.torn.setAttribute("stroke-width", f1(ink * 0.9)); A.torn.setAttribute("opacity", 1);
            A.shellSeam.setAttribute("d", `M${P2(at(u0 + 0.05, -wAt(u0) * 0.4))}L${P2(at(u1 - 0.05, -wAt(u1) * 0.4))}M${P2(at(u0 + 0.08, wAt(u0) * 0.42))}L${P2(at(lerp(u0, u1, 0.5), wAt(u0) * 0.42))}`); A.shellSeam.setAttribute("stroke-width", f1(ink * 0.45)); A.shellSeam.setAttribute("opacity", 0.95);
            // the emitter lens near the wrist
            const ec = at(0.8, wAt(0.8) * 0.12), er = wAt(0.8) * 0.42;
            const st0 = stepV(X.emitter, t, side === "left" ? "black" : "blue"), fizzA = (X.fizz || []).map((q) => t - q).filter((a) => a >= 0 && a < 0.6).sort((a, b) => a - b)[0];
            let col = "#9fe6ff", glow = 0.25;
            if (st0 === "red") { col = "#ff5a2a"; glow = 0.75 + 0.2 * Math.sin(t * 19); }
            else if (st0 === "black" || st0 === "off") { col = st0 === "black" ? "#16181a" : "#3a4248"; glow = 0; }
            if (fizzA != null) { const fl = Math.sin(fizzA * 80) > 0 ? 1 : 0.2; col = "#bfefff"; glow = 0.55 * fl * (1 - fizzA / 0.6); }
            const firing = X.fire && winV(X.fire, t) && st0 !== "black";
            if (firing) { col = "#ffffff"; glow = 1; }
            for (const e of [A.emG, A.emRing, A.em]) { e.setAttribute("cx", f1(ec[0])); e.setAttribute("cy", f1(ec[1])); }
            A.emRing.setAttribute("r", f1(er * 1.3)); A.emRing.setAttribute("stroke-width", f1(ink * 0.6)); A.emRing.setAttribute("opacity", 1);
            A.em.setAttribute("r", f1(er)); A.em.setAttribute("fill", col); A.em.setAttribute("opacity", 1);
            A.emG.setAttribute("r", f1(er * 4.2)); A.emG.setAttribute("fill", st0 === "red" ? E.rd : E.gl); A.emG.setAttribute("opacity", f2(glow));
            A.emCrack.setAttribute("d", st0 === "black" ? `M${P2(add2(ec, [-er * 0.8, -er * 0.3]))}L${P2(add2(ec, [er * 0.1, er * 0.15]))}L${P2(add2(ec, [er * 0.7, -er * 0.6]))}M${P2(add2(ec, [er * 0.1, er * 0.15]))}L${P2(add2(ec, [-er * 0.1, er * 0.85]))}` : ""); A.emCrack.setAttribute("stroke-width", f1(ink * 0.35)); A.emCrack.setAttribute("opacity", 1);
            // the beam (Day 0) and the sparks through the torn skin
            if (firing && X.beam) { const bd = `M${P2(ec)}L${P2(X.beam)}`; A.beam.glow.setAttribute("d", bd); A.beam.core.setAttribute("d", bd); A.beam.glow.setAttribute("stroke-width", f1(er * 3)); A.beam.core.setAttribute("stroke-width", f1(er * 0.6)); A.beam.glow.setAttribute("opacity", 0.85); A.beam.core.setAttribute("opacity", 1); }
            else { A.beam.glow.setAttribute("opacity", 0); A.beam.core.setAttribute("opacity", 0); }
            // big screen-space sparks: long bright streaks thrown up and out off the torn skin, falling (gravity), + a blue bloom while they spit
            const povSp = (x, y, age, life, n, seed, ang, spread) => { if (age < 0 || age > life) return ""; const r = RV(seed); let dd = ""; for (let i = 0; i < n; i++) { const a = ang + (r() - 0.5) * spread, v = (380 + 900 * r()) * (w0 / 170), g = 2600 * (w0 / 170), u = age * (0.7 + 0.3 * r()), px = x + Math.cos(a) * v * u, py = y + Math.sin(a) * v * u + 0.5 * g * u * u, vx = Math.cos(a) * v, vy = Math.sin(a) * v + g * u, vl = Math.hypot(vx, vy) || 1, Ls = (14 + 40 * r()) * (w0 / 170) * (1 - age / life); dd += `M${f1(px)},${f1(py)}l${f1((-vx / vl) * Ls)},${f1((-vy / vl) * Ls)}`; } return dd; };
            let sd = "", sd2 = "", bloom = 0; const k = w0 / 170, up = -Math.PI / 2 + (side === "left" ? 0.35 : -0.35);
            const sp = X.sparks || [];
            for (const q of sp) {
              if (Array.isArray(q)) { const i0 = Math.max(0, Math.ceil((t - 0.5 - q[0]) * 12)), i1 = Math.floor((Math.min(t, q[1]) - q[0]) * 12); for (let ii = i0; ii <= i1; ii++) { const tb = q[0] + ii / 12; if (tb > t || tb > q[1]) break; sd += povSp(ec[0], ec[1], t - tb, 0.5, 5, side + "sp" + q[0] + ":" + ii, up, 2.4); sd2 += povSp(ec[0], ec[1], t - tb, 0.42, 2, side + "so" + q[0] + ":" + ii, up, 2.0); } if (t >= q[0] && t < q[1] + 0.2) bloom = Math.max(bloom, 0.55 + 0.35 * Math.abs(Math.sin(t * 31))); }
              else { sd += povSp(ec[0], ec[1], t - q, 0.6, 22, side + "b" + q, up, 2.6); sd2 += povSp(ec[0], ec[1], t - q, 0.5, 8, side + "c" + q, up, 2.2); if (t >= q && t < q + 0.35) bloom = Math.max(bloom, 1 - (t - q) / 0.35); }
            }
            A.spG.setAttribute("d", sd); A.spG.setAttribute("stroke-width", f1(14 * k)); A.spG.setAttribute("opacity", sd ? 0.9 : 0);
            A.sp.setAttribute("d", sd); A.sp.setAttribute("stroke-width", f1(5 * k)); A.sp.setAttribute("opacity", sd ? 1 : 0);
            A.sp2.setAttribute("d", sd2); A.sp2.setAttribute("stroke-width", f1(4 * k)); A.sp2.setAttribute("opacity", sd2 ? 1 : 0);
            if (bloom > 0) { A.emG.setAttribute("fill", E.gl); A.emG.setAttribute("r", f1(er * (5 + 2 * bloom))); A.emG.setAttribute("opacity", f2(Math.max(glow, bloom))); }
            // a smoke wisp after sparks
            const lastSp = sp.map((q) => (Array.isArray(q) ? Math.min(t, q[1]) : q)).filter((q) => q <= t).sort((a, b) => b - a)[0];
            A.smoke.forEach((e, i) => { if (lastSp == null || t - lastSp > 2.6) { e.setAttribute("opacity", 0); return; } const u = ((t * 0.6 + i / A.smoke.length) % 1), f = clamp(1 - (t - lastSp) / 2.6, 0, 1); e.setAttribute("cx", f1(ec[0] + Math.sin(u * 5 + i) * er)); e.setAttribute("cy", f1(ec[1] - u * er * 9)); e.setAttribute("r", f1(er * (0.6 + 1.6 * u))); e.setAttribute("opacity", f2(0.4 * (1 - u) * f)); });
          } else { for (const e of [A.shell, A.shellSeam, A.torn, A.emG, A.emRing, A.em, A.emCrack, A.sp, A.sp2, A.spG, A.beam.glow, A.beam.core]) e.setAttribute("opacity", 0); A.smoke.forEach((e) => e.setAttribute("opacity", 0)); }
          // the blade slot + the blade (right)
          const B = X.blade, out = B ? clamp(kV(B.out, t, 1), 0, 1) : 0, heat = B ? clamp(kV(B.heat, t, 0), 0, 1) : 0;
          if (B && out > 0.01) {
            const s0 = at(0.6, -wAt(0.6) * 0.15), s1 = at(0.99, -wAt(0.99) * 0.15);
            A.slot.setAttribute("d", `M${P2(s0)}L${P2(s1)}`); A.slotG.setAttribute("d", `M${P2(s0)}L${P2(s1)}`); A.slot.setAttribute("stroke-width", f1(ink * 0.9)); A.slotG.setAttribute("stroke-width", f1(ink * 3)); A.slot.setAttribute("opacity", f2(0.6 + 0.4 * out)); A.slotG.setAttribute("opacity", f2(0.8 * out));
            const Lh0 = wB * 1.28, b0 = [wr[0] + dR[0] * Lh0 * 0.25 - nR[0] * wB * 0.12, wr[1] + dR[1] * Lh0 * 0.25 - nR[1] * wB * 0.12], Lb = (B.len ?? 760) * out, b1 = [b0[0] + dR[0] * Lb, b0[1] + dR[1] * Lb];
            const wb = wB * 0.3, tipW = wb * 0.4, nn = nR, bladePoly = (k) => polyDV([[b0[0] + nn[0] * wb * k, b0[1] + nn[1] * wb * k], [b1[0] + nn[0] * tipW * k, b1[1] + nn[1] * tipW * k], [b1[0] + dR[0] * tipW * k, b1[1] + dR[1] * tipW * k], [b1[0] - nn[0] * tipW * k, b1[1] - nn[1] * tipW * k], [b0[0] - nn[0] * wb * k, b0[1] - nn[1] * wb * k]]);
            A.blade.glow.setAttribute("d", bladePoly(3.2)); A.blade.mid.setAttribute("d", bladePoly(1.25)); A.blade.core.setAttribute("d", bladePoly(0.55));
            const fl = heat > 0.7 ? 1 + 0.08 * Math.sin(t * 41) : 1;
            A.blade.glow.setAttribute("fill", heatColV(heat, "#7fd3ff", "#ffc56b", "#ff5a2a")); A.blade.mid.setAttribute("fill", heatColV(heat, "#9fe6ff", "#fff0c0", "#ff9a5c")); A.blade.core.setAttribute("fill", heatColV(heat, "#ffffff", "#fffdf2", "#ffe7c8"));
            A.blade.glow.setAttribute("opacity", f2(0.6 * fl)); A.blade.mid.setAttribute("opacity", 1); A.blade.core.setAttribute("opacity", 1);
          } else { for (const e of [A.slot, A.slotG, A.blade.glow, A.blade.mid, A.blade.core]) e.setAttribute("opacity", 0); }
          // the hand (seen from its back): palm, four finger strokes, the thumb; a light rim round it (reads on the black neck)
          const H = handAt(X.hand || (side === "right" && o.dead ? "grip" : "relax"), t), Wh = wB * 1.18, side2 = side === "right" ? -1 : 1;
          const hp = (x, y) => [wr[0] + nR[0] * x * Wh + dR[0] * y * Wh, wr[1] + nR[1] * x * Wh + dR[1] * y * Wh];
          const dirP = (p, a, l) => { const c = Math.cos(a * D2R), s = Math.sin(a * D2R); return [p[0] + (dR[0] * c + nR[0] * s) * l * Wh, p[1] + (dR[1] * c + nR[1] * s) * l * Wh]; };
          const palm = [hp(-H.pw[0], -0.02), hp(H.pw[0], -0.02), hp(H.pw[1], 0.68), hp(H.pw[1] * 0.7, 0.8), hp(-H.pw[1] * 0.7, 0.8), hp(-H.pw[1], 0.68)];
          let fd = ""; for (const f of H.f) { const k0 = hp(f[0], 0.74), a1 = f[2], p1 = dirP(k0, a1, f[1]), p2 = dirP(p1, a1 + (H.hook ? f[4] * -side2 : f[4]), f[3]); fd += `M${P2(k0)}L${P2(p1)}L${P2(p2)}`; }
          const th = H.th, tb = hp(side2 * th[0], th[1]), ta = th[3] * side2, t1 = dirP(tb, ta, th[2]), t2 = dirP(t1, ta + th[5] * (H.hook ? -side2 : side2), th[4]); fd += `M${P2(tb)}L${P2(t1)}L${P2(t2)}`;
          const pd = polyDV(palm), fw2 = Wh * 0.2;
          A.hHalo.setAttribute("d", pd + fd); A.hHalo.setAttribute("stroke-width", f1(fw2 + halo * 2));
          A.hInk.setAttribute("d", pd + fd); A.hInk.setAttribute("stroke-width", f1(fw2));
          A.tend.setAttribute("d", [-0.24, 0, 0.24].map((x) => `M${P2(hp(x * 0.7, 0.12))}L${P2(hp(x, 0.6))}`).join("")); A.tend.setAttribute("stroke-width", f1(ink * 0.5));
        }
      },
    };

    // ================================================================ arm_laser v13 — the reflected beam (Day 30 footage of Day 0)
    // New fields (any of them switches the object to this mode; without them pass E draws it unchanged):
    //   to: { actor: "<robot>", pt: "shield" } (the face of its mirror shield), pulses?: [[t0, t1], …] | { at, n, on? (0.16), off? (0.12) }
    //   (firing again and again), bounce?: true | { from? } (the beam comes STRAIGHT BACK off a mirror shield into his own left forearm: a
    //   white star on the shield, the return beam, a hot burst on the forearm each pulse), emitter?: "auto" (with bounce) | [[t, "blue" |
    //   "red" | "black"], …] (the lens on his forearm: auto = blue → red as the returns heat it → black at `burn`), burn?: t (the emitter
    //   burns out: a burst, then black; firing after it = no beam, sparks only), spit?: [[t0, t1], …] | [t, …] (sparks POURING out through
    //   the skin: default burn → burn + 2.6 s), heatTime? (0.9 s of returns = red)
    const al0 = OBJ.arm_laser;
    const isV13L = (o) => !!(o.bounce || o.emitter || o.burn != null || o.spit || o.pulses || (o.to && !Array.isArray(o.to) && o.to.pt === "shield"));
    const pulseWins = (o) => { if (o._pw) return o._pw; let W = null; const p = o.pulses; if (Array.isArray(p)) W = p; else if (p && typeof p === "object") { W = []; const on = p.on ?? 0.16, off = p.off ?? 0.12; for (let i = 0; i < (p.n ?? 5); i++) W.push([(p.at ?? 0) + i * (on + off), (p.at ?? 0) + i * (on + off) + on]); } else if (o.on) W = o.on; else W = [[o.at ?? 0, o.until ?? 1e9]]; Object.defineProperty(o, "_pw", { value: W, enumerable: false, configurable: true }); return W; };
    const shieldPx = (S, key) => { const A = S && S.actors[key]; if (!A || !A.F || !A.cur) return null; const x = (A.F.acc || []).find((q) => q.a && q.a.type === "security_robot"); const sh = x && x.o && x.o._shield; if (!sh || !sh.on || !sh.c) return null; const hs = hsV(A); return [A.cur.x + A.cur.face * sh.c[0] * hs, A.cur.y + sh.c[1] * hs, hs]; };
    OBJ.arm_laser = {
      ...al0,
      make(g, o, id) {
        const E = al0.make(g, o, id); if (!isV13L(o)) return E;
        const S = o._stage, host = (S && S.front && o.front !== false) ? el("g", {}, S.front) : el("g", {}, g), defs = el("defs", {}, host), uid = sidV(id) + "v";
        const V = (E.v13 = { g: host, bl: blurV(defs, uid + "b", 4), gl: softV(defs, uid + "g", "#ffffff", "#9fe6ff", 1), rd: softV(defs, uid + "r", "#ffe0c0", "#ff4a2a", 1) });
        const P = (a) => el("path", { fill: "none", "stroke-linecap": "round", opacity: 0, ...a }, host);
        V.glow = P({ stroke: o.color || "#9fe6ff", filter: V.bl }); V.mid = P({ stroke: "#cdf3ff" }); V.core = P({ stroke: "#ffffff" });
        V.rglow = P({ stroke: o.color || "#9fe6ff", filter: V.bl }); V.rcore = P({ stroke: "#ffffff" });
        V.muz = el("circle", { fill: V.gl, opacity: 0 }, host); V.star = P({ stroke: "#ffffff" }); V.flare = el("circle", { fill: V.gl, opacity: 0 }, host);
        V.emG = el("circle", { fill: V.gl, opacity: 0 }, host); V.em = el("circle", { fill: "#9fe6ff", stroke: INKV, opacity: 0 }, host);
        V.burnG = el("circle", { fill: V.rd, opacity: 0 }, host);
        V.sp = P({ stroke: "#dff6ff" }); V.sp2 = P({ stroke: "#ffcf7a" });
        V.smoke = Array.from({ length: 6 }, () => el("circle", { fill: "#9a9a96", opacity: 0 }, host));
        return E;
      },
      draw(E, o, t, on, S) {
        if (!E || !E.v13) return al0.draw(E, o, t, on, S);
        al0.draw(E, o, t, false, S); // pass E's own beam stays hidden
        const V = E.v13, A = S && S.actors[o.actor], hide = () => { for (const k of ["glow", "mid", "core", "rglow", "rcore", "muz", "star", "flare", "emG", "em", "burnG", "sp", "sp2"]) V[k].setAttribute("opacity", 0); V.smoke.forEach((e) => e.setAttribute("opacity", 0)); };
        if (!on || !A || !A.J || !A.cur || A.cur.hidden) return hide();
        const hs = hsV(A), J = A.J, i = o.hand ?? 0, h = J.hand[i], e0 = J.elbow[i], dir = [h[0] - e0[0], h[1] - e0[1]], dl = Math.hypot(dir[0], dir[1]) || 1;
        const px = (q) => [A.cur.x + A.cur.face * q[0] * hs, A.cur.y + q[1] * hs];
        const tip = px([h[0] + (dir[0] / dl) * 1.5, h[1] + (dir[1] / dl) * 1.5]), emP = px([lerp(e0[0], h[0], 0.74), lerp(e0[1], h[1], 0.74) - 0.4]);
        const toSh = o.to && !Array.isArray(o.to) && o.to.pt === "shield", shp = toSh ? shieldPx(S, o.to.actor) : null;
        const T = shp ? [shp[0] + (o.to.dx || 0), shp[1] + (o.to.dy || 0)] : o.to && !Array.isArray(o.to) ? (o.to.actor ? actPtV(S, o.to.actor, o.to.pt || "chest") : null) : kPV(o.to, t, null);
        const Tt = T || [tip[0] + A.cur.face * 1200, tip[1]];
        const W = pulseWins(o), firingW = W.find((w) => t >= w[0] && t < w[1]), burn = o.burn, burnt = burn != null && t >= burn;
        const bounce = o.bounce && (shp || o.bounce === "always" || (o.bounce.to)), bFrom = typeof o.bounce === "object" ? o.bounce.from ?? -1e9 : -1e9;
        // heat from the returns: the time spent firing into the mirror up to t
        let hot = 0; if (bounce || o.emitter === "auto") for (const w of W) { if (w[0] >= t) break; hot += Math.max(0, Math.min(t, w[1]) - Math.max(w[0], bFrom)); }
        const heat = clamp(hot / (o.heatTime ?? 0.9), 0, 1);
        let em = Array.isArray(o.emitter) ? stepV(o.emitter, t, "blue") : burnt ? "black" : heat > 0.35 ? "red" : "blue";
        const w = o.w ?? Math.max(1.6, 1.6 * hs), fl = 0.85 + 0.15 * Math.sin(t * 57);
        const live = firingW && !burnt && em !== "black";
        const P2 = (p) => `${f1(p[0])},${f1(p[1])}`;
        if (live) {
          const d = `M${P2(tip)}L${P2(Tt)}`; V.glow.setAttribute("d", d); V.mid.setAttribute("d", d); V.core.setAttribute("d", d);
          V.glow.setAttribute("stroke-width", f2(w * 5 * fl)); V.mid.setAttribute("stroke-width", f2(w * 1.9)); V.core.setAttribute("stroke-width", f2(w * 0.8));
          V.glow.setAttribute("opacity", 0.8); V.mid.setAttribute("opacity", 1); V.core.setAttribute("opacity", 1);
          V.muz.setAttribute("cx", f1(tip[0])); V.muz.setAttribute("cy", f1(tip[1])); V.muz.setAttribute("r", f1(w * 4 * fl)); V.muz.setAttribute("opacity", 1);
          const age = t - firingW[0];
          if (bounce && t >= bFrom) {
            // straight back: a hair off the out-going beam so both read, into the emitter
            const nx = -(Tt[1] - emP[1]), ny = Tt[0] - emP[0], nl = Math.hypot(nx, ny) || 1, off = w * 1.6, a2 = [Tt[0] + (nx / nl) * off, Tt[1] + (ny / nl) * off], b2 = [emP[0] + (nx / nl) * off * 0.3, emP[1] + (ny / nl) * off * 0.3];
            const u = clamp(age / 0.05, 0, 1), bEnd = [lerp(a2[0], b2[0], u), lerp(a2[1], b2[1], u)], rd = `M${P2(a2)}L${P2(bEnd)}`;
            V.rglow.setAttribute("d", rd); V.rcore.setAttribute("d", rd); V.rglow.setAttribute("stroke-width", f2(w * 4.4 * fl)); V.rcore.setAttribute("stroke-width", f2(w * 0.9)); V.rglow.setAttribute("stroke", heat > 0.35 ? "#ffb48a" : o.color || "#9fe6ff");
            V.rglow.setAttribute("opacity", 0.85); V.rcore.setAttribute("opacity", 1);
            // the mirror star on the shield
            const R0 = w * (9 + 3 * Math.sin(t * 40)); let sd = ""; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4 + 0.2, L0 = R0 * (k % 2 ? 0.55 : 1.4); sd += `M${f1(Tt[0] - Math.cos(a) * L0)},${f1(Tt[1] - Math.sin(a) * L0)}L${f1(Tt[0] + Math.cos(a) * L0)},${f1(Tt[1] + Math.sin(a) * L0)}`; }
            V.star.setAttribute("d", sd); V.star.setAttribute("stroke-width", f2(w * 0.7)); V.star.setAttribute("opacity", 1);
            V.flare.setAttribute("cx", f1(Tt[0])); V.flare.setAttribute("cy", f1(Tt[1])); V.flare.setAttribute("r", f1(w * 10 * fl)); V.flare.setAttribute("opacity", 1);
          } else { V.rglow.setAttribute("opacity", 0); V.rcore.setAttribute("opacity", 0); V.star.setAttribute("opacity", 0); V.flare.setAttribute("cx", f1(Tt[0])); V.flare.setAttribute("cy", f1(Tt[1])); V.flare.setAttribute("r", f1(w * 6 * fl)); V.flare.setAttribute("opacity", 1); }
        } else { for (const k of ["glow", "mid", "core", "rglow", "rcore", "muz", "star", "flare"]) V[k].setAttribute("opacity", 0); }
        // the emitter lens on his forearm
        const er = Math.max(1.4, 1.5 * hs), col = em === "red" ? hexLV("#ff9a5c", "#ff3a1a", heat) : em === "black" ? "#141618" : live ? "#ffffff" : "#9fe6ff";
        V.em.setAttribute("cx", f1(emP[0])); V.em.setAttribute("cy", f1(emP[1])); V.em.setAttribute("r", f1(er)); V.em.setAttribute("fill", col); V.em.setAttribute("stroke-width", f2(Math.max(0.6, 0.35 * hs))); V.em.setAttribute("opacity", 1);
        V.emG.setAttribute("cx", f1(emP[0])); V.emG.setAttribute("cy", f1(emP[1])); V.emG.setAttribute("r", f1(er * (em === "red" ? 5 + 2 * heat : 3.6))); V.emG.setAttribute("fill", em === "red" ? V.rd : V.gl);
        V.emG.setAttribute("opacity", f2(em === "black" ? 0 : em === "red" ? 0.55 + 0.4 * heat * (0.8 + 0.2 * Math.sin(t * 23)) : live ? 0.9 : 0.3));
        // the hit on his own forearm each pulse (bounce), the burn-out burst, the sparks pouring out through the skin
        const bAge = burn != null ? t - burn : -1;
        V.burnG.setAttribute("cx", f1(emP[0])); V.burnG.setAttribute("cy", f1(emP[1])); V.burnG.setAttribute("r", f1(er * 9 * clamp(bAge / 0.08, 0, 1))); V.burnG.setAttribute("opacity", f2(bAge >= 0 && bAge < 0.5 ? 1 - bAge / 0.5 : 0));
        let sd = "", sd2 = "", spitOn = false; const k = Math.max(0.8, hs * 0.7);
        if (bounce) for (const w2 of W) { if (w2[0] > t || w2[0] < bFrom || (burn != null && w2[0] >= burn)) continue; sd += sparkV(emP[0], emP[1], t - w2[0] - 0.04, 0.4, 10, k, "bh" + w2[0], null, null, 520); sd2 += sparkV(emP[0], emP[1], t - w2[0] - 0.05, 0.36, 4 + Math.round(6 * heat), k, "bo" + w2[0], null, null, 520); }
        if (burn != null) sd2 += sparkV(emP[0], emP[1], bAge, 0.7, 34, k * 1.4, "burn", null, null, 520);
        const spit = o.spit || (burn != null ? [[burn, burn + 2.6]] : []);
        for (const q of spit) { if (Array.isArray(q)) { sd += sprayV(emP[0], emP[1], t, q[0], q[1], 22, 0.55, 6, k, "sp" + q[0], -Math.PI / 2, 3.4, 600); sd2 += sprayV(emP[0], emP[1], t, q[0], q[1], 12, 0.45, 3, k, "so" + q[0], -Math.PI / 2, 3, 600); if (t >= q[0] && t < q[1]) spitOn = true; } else { sd += sparkV(emP[0], emP[1], t - q, 0.5, 18, k, "s1" + q, null, null, 520); if (t >= q && t < q + 0.3) spitOn = true; } }
        // firing after the burn: no beam, the sparks spit
        if (burnt) for (const w2 of W) if (t >= w2[0] && w2[0] >= burn && t < w2[0] + 0.5) sd += sparkV(emP[0], emP[1], t - w2[0], 0.45, 12, k, "f" + w2[0], A.cur.face > 0 ? 0 : Math.PI, 1.6, 400);
        if (spitOn && em === "black") { V.emG.setAttribute("fill", V.gl); V.emG.setAttribute("r", f1(er * (4 + 1.5 * Math.abs(Math.sin(t * 29))))); V.emG.setAttribute("opacity", 0.75); }
        V.sp.setAttribute("d", sd); V.sp.setAttribute("stroke-width", f2(Math.max(1.2, 1.1 * k))); V.sp.setAttribute("opacity", sd ? 1 : 0);
        V.sp2.setAttribute("d", sd2); V.sp2.setAttribute("stroke-width", f2(Math.max(1.1, 1.0 * k))); V.sp2.setAttribute("opacity", sd2 ? 1 : 0);
        V.smoke.forEach((e, j) => { if (!(bAge > 0) || bAge > 4) { e.setAttribute("opacity", 0); return; } const u = ((bAge * 0.5 + j / V.smoke.length) % 1), f = clamp(1 - bAge / 4, 0, 1); e.setAttribute("cx", f1(emP[0] + Math.sin(u * 5 + j) * 4 * k)); e.setAttribute("cy", f1(emP[1] - 46 * k * u)); e.setAttribute("r", f1((2.5 + 8 * u) * k)); e.setAttribute("opacity", f2(0.5 * (1 - u) * f)); });
      },
    };
    OBJ.arm_laser.times = (o) => ({ pulses: pulseWins(o).map((w) => w[0]), burn: o.burn ?? null });

    // ================================================================ shutter_drop — steel shutters dropping all at once (the lobby, "as if on cue")
    // { doors: ["<plates_meta door>", …] | "all" (every measured roll door of the plate, incl. the shot's own `stage.doors`), at, dur? (0.34 s
    //   to the floor), stagger? (0: all at once; s between doors), from? (1 = as painted), to? (0 = shut), bounce? (true: a small bounce at
    //   the floor), dust? (true: a dust puff along the floor line at the slam), sparks? (false), shake? (px: the curtain rattles after the
    //   slam), layer? / z? (as rolldoor) } — each door is the plate's own painted door (rolldoor `door`), so a measured roll door of any plate
    //   works; a door painted UP needs its `src.plate` twin painted DOWN (core guide "Doors that move").
    OBJ.shutter_drop = {
      make(g, o, id) {
        const S = o._stage, pm = S ? plateMeta(S.plate) : {}, sd = (S && S.shot && S.shot.stage && S.shot.stage.doors) || {};
        const all = { ...(pm.doors || {}), ...sd };
        const names = o.doors === "all" || o.doors == null ? Object.keys(all).filter((k) => all[k] && all[k].kind !== "leaf") : [].concat(o.doors).filter((k) => all[k]);
        const E = { subs: [], id: sidV(id) + "sd" }, defs = el("defs", {}, g);
        E.dust = softV(defs, E.id + "d", "#d6d2c8", "#a7a39a", 0.85);
        names.forEach((name, k) => {
          const at = (o.at ?? 0) + k * (o.stagger ?? 0), dur = o.dur ?? 0.34, from = o.from ?? 1, to = o.to ?? 0;
          const keys = [[0, from], [at, from]]; for (let q = 1; q <= 4; q++) keys.push([at + (dur * q) / 4, lerp(from, to, (q / 4) * (q / 4))]);
          if (o.bounce !== false) keys.push([at + dur + 0.06, to + 0.035 * (from - to)], [at + dur + 0.13, to]);
          const so = { type: "rolldoor", door: name, open: keys, shake: o.shake ? [[at + dur, 0.5, o.shake]] : undefined, layer: o.layer, z: o.z, _stage: S };
          const sg = el("g", {}, g), q = all[name].quad || [[0, 0], [0, 0], [0, 0], [0, 0]];
          E.subs.push({ o: so, E: OBJ.rolldoor.make(sg, so, `${id}r${k}`), at, dur, bot: [q[3], q[2]] });
        });
        E.puffs = el("g", {}, g); E.P = []; const r = RV("sd" + (o.id || id));
        for (const s of E.subs) for (let i = 0; i < 9; i++) E.P.push({ s, u: (i + 0.5) / 9 + (r() - 0.5) * 0.06, up: r(), dx: (r() - 0.5) * 2, e: el("circle", { fill: E.dust, opacity: 0 }, E.puffs) });
        E.sp = el("path", { fill: "none", stroke: "#fff3c4", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, g);
        return E;
      },
      draw(E, o, t, on, S) {
        for (const s of E.subs) OBJ.rolldoor.draw(s.E, s.o, t, on, S);
        let sd = "";
        for (const p of E.P) {
          const a = t - (p.s.at + p.s.dur), [L0, R0] = p.s.bot, x = lerp(L0[0], R0[0], p.u), y = lerp(L0[1], R0[1], p.u), wd = Math.hypot(R0[0] - L0[0], R0[1] - L0[1]);
          if (!on || o.dust === false || a < 0 || a > 1.6) { p.e.setAttribute("opacity", 0); continue; }
          const u = a / 1.6, rr = wd * (0.035 + 0.09 * Math.sqrt(u)) * (0.7 + 0.6 * p.up);
          p.e.setAttribute("cx", f1(x + p.dx * wd * 0.08 * Math.sqrt(u))); p.e.setAttribute("cy", f1(y - rr * 0.4 - wd * 0.03 * u * p.up)); p.e.setAttribute("r", f1(rr)); p.e.setAttribute("opacity", f2(0.75 * (1 - u)));
          if (o.sparks && p.u < 0.5 && a < 0.4) sd += sparkV(x, y, a, 0.4, 2, Math.max(0.5, wd / 300), "sds" + p.u, -Math.PI / 2, 2.4, 600);
        }
        E.sp.setAttribute("d", sd); E.sp.setAttribute("opacity", sd ? 1 : 0);
      },
    };
    OBJ.shutter_drop.times = (o) => ({ slam: (o.at ?? 0) + (o.dur ?? 0.34) });

    // ================================================================ floor_charge — the floor blows apart under his feet in a white flash
    // { x, y (the floor point under his feet), at, size? (1: the blast's radius ≈ 46 figure units at that depth), flash? (true: a white
    //   dome + rays and a full-frame white flash 0.3 s — no fireball), tiles? (16: white floor slabs thrown up, spinning, falling back),
    //   hole? (true: a jagged crater stays, its rim glowing hot → dark over 2 s), smoke? (true: white-grey smoke rolling up, lingering),
    //   tell? (false | s: a thin white line flickers along the floor seam that long before — the trap arming), tile? ("#eef1f2"), seed? }
    // The crater draws on the floor (under the actors); the burst, the slabs and the smoke over them. Throw him with his own steps:
    // `{ t: at, jolt: { lean: -16, dur: 0.2 } }` + `{ t: at + 0.02, go: { to, dur: 0.5, arc: 160 }, pose: "fall_back" }` (guide).
    OBJ.floor_charge = {
      make(g, o, id) {
        const S = o._stage, E = { id: sidV(id) + "fc" }, r = RV("fc" + (o.seed ?? o.id ?? id));
        const s = (S ? scaleAt(S.plate, o.y ?? 900, o.x ?? 960) : 4) * (o.size ?? 1); E.R = 46 * s; E.s = s;
        const defs = el("defs", {}, g); E.dk = softV(defs, E.id + "k", "#0b0c0d", "#2a2724", 0.95); E.hot = softV(defs, E.id + "h", "#fff2c8", "#ff7a2a", 0.9);
        E.crater = el("path", { fill: E.dk, stroke: INKV, "stroke-width": Math.max(1, 0.6 * s), "stroke-linejoin": "round", opacity: 0 }, g);
        E.rim = el("path", { fill: "none", "stroke-linejoin": "round", opacity: 0 }, g);
        E.cracks = el("path", { fill: "none", stroke: INKV, "stroke-linecap": "round", "stroke-width": Math.max(1, 0.5 * s), opacity: 0 }, g);
        E.tellP = el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, g);
        const top = (S && S.front) || g, G = (E.G = el("g", {}, top)), d2 = el("defs", {}, G);
        E.wg = softV(d2, E.id + "w", "#ffffff", "#e9f6ff", 1); E.sg = softV(d2, E.id + "s", "#e6e8e8", "#b8bcbe", 0.85);
        E.dome = el("ellipse", { fill: E.wg, opacity: 0 }, G); E.rays = el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, G);
        E.ring = el("ellipse", { fill: "none", stroke: "#ffffff", opacity: 0 }, G);
        const nT = o.tiles ?? 16; E.tiles = Array.from({ length: nT }, () => ({ a: (r() - 0.5) * 2.6 - Math.PI / 2, v: 0.6 + 0.8 * r(), sp: (r() - 0.5) * 900, sz: 4 + 7 * r(), land: (r() - 0.5) * 2, dark: r() < 0.25, e: el("path", { d: "M-1,-0.6L1,-0.66L0.94,0.6L-0.96,0.64Z", fill: r() < 0.25 ? "#5d6368" : o.tile || "#eef1f2", stroke: INKV, "stroke-width": 0.14, opacity: 0 }, G) }));
        E.bits = el("path", { fill: "none", stroke: "#2a2d30", "stroke-linecap": "round", opacity: 0 }, G);
        E.sm = Array.from({ length: 12 }, (_, i) => ({ dx: (r() - 0.5) * 2, up: 0.4 + 0.6 * r(), ph: r(), e: el("circle", { fill: E.sg, opacity: 0 }, G) }));
        E.scr = screenSvgV(S, g); E.white = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#ffffff", opacity: 0 }, E.scr);
        // the crater outline (seeded jagged ellipse)
        const k = 14, pts = []; for (let i = 0; i < k; i++) { const a = (i / k) * 6.283, j = 0.78 + 0.32 * r(); pts.push([Math.cos(a) * j, Math.sin(a) * j * 0.34]); } E.cpts = pts;
        E.crk = Array.from({ length: 7 }, () => { const a = r() * 6.283; return [a, 1.1 + 0.9 * r()]; });
        return E;
      },
      draw(E, o, t, on) {
        const x = o.x ?? 960, y = o.y ?? 900, at = o.at ?? 0, a = t - at, R = E.R, s = E.s;
        const showC = on && o.hole !== false && a >= 0.02;
        E.crater.setAttribute("d", showC ? polyDV(E.cpts.map((q) => [x + q[0] * R, y + q[1] * R])) : ""); E.crater.setAttribute("opacity", showC ? 1 : 0);
        E.rim.setAttribute("d", showC ? polyDV(E.cpts.map((q) => [x + q[0] * R * 1.02, y + q[1] * R * 1.02])) : ""); E.rim.setAttribute("stroke", hexLV("#ffffff", "#ff7a2a", clamp(a / 0.6, 0, 1))); E.rim.setAttribute("stroke-width", f2(Math.max(1, 1.6 * s * clamp(1 - a / 2.2, 0.15, 1)))); E.rim.setAttribute("opacity", showC ? f2(clamp(1 - a / 2.4, 0, 1)) : 0);
        E.cracks.setAttribute("d", showC ? E.crk.map(([aa, l]) => `M${f1(x + Math.cos(aa) * R * 0.9)},${f1(y + Math.sin(aa) * R * 0.3)}L${f1(x + Math.cos(aa) * R * l * 1.25)},${f1(y + Math.sin(aa) * R * l * 0.42)}`).join("") : ""); E.cracks.setAttribute("opacity", showC ? 0.85 : 0);
        const tell = o.tell ? (typeof o.tell === "number" ? o.tell : 0.3) : 0, ta = t - (at - tell);
        E.tellP.setAttribute("d", `M${f1(x - R * 0.8)},${f1(y)}L${f1(x + R * 0.8)},${f1(y + R * 0.05)}`); E.tellP.setAttribute("stroke-width", f2(Math.max(1, 0.8 * s))); E.tellP.setAttribute("opacity", on && tell && ta >= 0 && a < 0 ? f2(Math.sin(ta * 60) > 0 ? 0.9 : 0.3) : 0);
        const live = on && a >= 0;
        // the white dome + rays (0–0.4 s), the floor ring
        const du = clamp(a / 0.12, 0, 1), dd = clamp(1 - (a - 0.12) / 0.4, 0, 1);
        E.dome.setAttribute("cx", f1(x)); E.dome.setAttribute("cy", f1(y - R * 0.5 * du)); E.dome.setAttribute("rx", f1(R * (0.4 + 2.2 * du))); E.dome.setAttribute("ry", f1(R * (0.3 + 1.9 * du))); E.dome.setAttribute("opacity", live && o.flash !== false ? f2(dd) : 0);
        let rd = ""; if (live && a < 0.35 && o.flash !== false) for (let i = 0; i < 14; i++) { const aa = -Math.PI * (0.05 + 0.9 * (i / 13)), L0 = R * (1.2 + 2.6 * du) * (i % 2 ? 0.7 : 1); rd += `M${f1(x + Math.cos(aa) * R * 0.4)},${f1(y - R * 0.3 + Math.sin(aa) * R * 0.4)}L${f1(x + Math.cos(aa) * L0)},${f1(y - R * 0.3 + Math.sin(aa) * L0)}`; }
        E.rays.setAttribute("d", rd); E.rays.setAttribute("stroke-width", f2(Math.max(1.5, 2.2 * s))); E.rays.setAttribute("opacity", rd ? f2(1 - a / 0.35) : 0);
        const ru = clamp(a / 0.7, 0, 1); E.ring.setAttribute("cx", f1(x)); E.ring.setAttribute("cy", f1(y)); E.ring.setAttribute("rx", f1(R * (0.6 + 3.4 * ru))); E.ring.setAttribute("ry", f1(R * (0.2 + 1.15 * ru))); E.ring.setAttribute("stroke-width", f2(Math.max(1, 3 * s * (1 - ru)))); E.ring.setAttribute("opacity", live && a < 0.7 ? f2(0.85 * (1 - ru)) : 0);
        E.white.setAttribute("opacity", live && o.flash !== false ? f2(a < 0.05 ? 0.95 : clamp(0.95 * (1 - (a - 0.05) / 0.3), 0, 1)) : 0); try { E.scr.style.opacity = live && a < 0.4 && o.flash !== false ? "1" : "0"; } catch (e) { /* validator */ }
        // the slabs
        const g0 = 1900 * s / 4;
        for (const q of E.tiles) {
          if (!live) { q.e.setAttribute("opacity", 0); continue; }
          const v = R * 9 * q.v, vx = Math.cos(q.a) * v, vy = Math.sin(q.a) * v, tl = (-2 * vy) / g0 + 0.05, u = Math.min(a, tl), px = x + vx * u, py = y - R * 0.2 + vy * u + 0.5 * g0 * u * u, rest = a >= tl;
          const fy = rest ? y + q.land * R * 0.5 * 0.34 + R * 0.1 : py, fx = rest ? x + vx * tl : px, rot = rest ? q.sp * tl * 0.2 : q.sp * u;
          q.e.setAttribute("transform", `translate(${f1(fx)},${f1(fy)}) rotate(${f1(rot)}) scale(${f2(q.sz * s)},${f2(q.sz * s * (rest ? 0.45 : 1))})`); q.e.setAttribute("opacity", 1);
        }
        let bd = ""; if (live && a < 1.2) bd = sparkV(x, y - R * 0.2, a, 1.2, 22, s * 0.9, "fcb" + (o.seed ?? ""), -Math.PI / 2, 2.6, 900 * s / 4);
        E.bits.setAttribute("d", bd); E.bits.setAttribute("stroke-width", f2(Math.max(1.2, 1.4 * s))); E.bits.setAttribute("opacity", bd ? 1 : 0);
        for (const m of E.sm) { if (!live || o.smoke === false || a > 5) { m.e.setAttribute("opacity", 0); continue; } const u = clamp(a / 5, 0, 1), rr = R * (0.5 + 1.6 * Math.sqrt(u)) * (0.6 + 0.6 * m.up); m.e.setAttribute("cx", f1(x + m.dx * R * (0.4 + 1.6 * Math.sqrt(u)))); m.e.setAttribute("cy", f1(y - R * 0.2 - R * 2.6 * m.up * Math.sqrt(u))); m.e.setAttribute("r", f1(rr)); m.e.setAttribute("opacity", f2(0.7 * clamp(a / 0.15, 0, 1) * (1 - u))); }
      },
    };
    OBJ.floor_charge.times = (o) => ({ blast: o.at ?? 0 });

    // ================================================================ cctv v13 — the security archive on ONE full-frame camera
    // New cctv fields (opt-in): archive?: { rate?: n | [[t, n], …] (the footage clock's speed: 21600 = a day in 4 s), playback?: true (an
    //   amber ▶ PLAYBACK / ▶▶ 6 H/S tag by the clock), bar?: true (an amber timeline + playhead along the bottom), from?, to? } — `date` rolls
    //   over the day as the clock passes midnight ("DAY 0" → "DAY 1"); grey?: true (the grey security-footage look: no colour, a cold grey
    //   cast); line?: true (one corner line "CAM 03 · LOBBY · DAY 0 20:31:07" bottom-left, ticking; `corner`: "bl" | "tl" | "tr" | "br").
    if (OBJ.cctv && !OBJ.cctv.__v13) {
      const c0 = OBJ.cctv;
      const integ = (rate, t) => { if (rate == null) return t; if (typeof rate === "number") return t * rate; const K = [...rate].sort((a, b) => a[0] - b[0]); let s = 0, prev = 0, r = 1; for (const [kt, kr] of K) { if (kt >= t) break; s += (Math.max(0, kt) - prev) * r; prev = Math.max(0, kt); r = kr; } return s + (t - prev) * r; };
      const clk = (base, sec) => { const m = /^(\d+):(\d+)(?::(\d+))?$/.exec(base || "00:00:00") || [0, 0, 0, 0]; let v = (+m[1]) * 3600 + (+m[2]) * 60 + (+(m[3] || 0)) + Math.floor(sec); const d = Math.floor(v / 86400); v = ((v % 86400) + 86400) % 86400; const p = (q) => String(q).padStart(2, "0"); return { txt: `${p(Math.floor(v / 3600))}:${p(Math.floor(v / 60) % 60)}:${p(v % 60)}`, d }; };
      const isV = (o) => !!(o.archive || o.grey || o.line);
      const o2Of = (o) => { if (o._v13o) return o._v13o; const o2 = { ...o }; if (o.grey) { if (o.sat == null) o2.sat = 0.02; if (o.tint == null) o2.tint = "#8f989c"; if (o.tintAlpha == null) o2.tintAlpha = 0.12; } Object.defineProperty(o, "_v13o", { value: o2, enumerable: false, configurable: true }); return o2; };
      OBJ.cctv = {
        ...c0,
        make: (g, o, id) => {
          if (!isV(o)) return c0.make(g, o, id);
          const o2 = o2Of(o), E = c0.make(g, o2, id), fs = 1.92 * (o.size ?? 1.15);
          E.v13 = { fs };
          if (o.archive) {
            const A = o.archive;
            E.v13.tag = el("text", { "font-family": "IBM Plex Mono, monospace", "font-weight": 700, "font-size": f1(14 * fs), fill: "#ffb43a", "text-anchor": "end", x: f1(1920 - 10 * fs), y: f1(44 * fs) }, E.G);
            if (A.bar !== false) { const by = 1080 - 34 * fs; E.v13.bar = el("rect", { x: f1(20 * fs), y: f1(by), width: f1(1920 - 40 * fs), height: f1(4 * fs), rx: f1(2 * fs), fill: "#2a3640", opacity: 0.85 }, E.G); E.v13.fill = el("rect", { x: f1(20 * fs), y: f1(by), width: 0, height: f1(4 * fs), rx: f1(2 * fs), fill: "#ffb43a" }, E.G); E.v13.head = el("circle", { cx: f1(20 * fs), cy: f1(by + 2 * fs), r: f1(6 * fs), fill: "#ffd78a", stroke: "#0a0f13", "stroke-width": f1(2 * fs) }, E.G); }
          }
          return E;
        },
        draw: (E, o, t, on, S) => {
          if (!E || !E.v13) return c0.draw(E, o, t, on, S);
          const o2 = o2Of(o); c0.draw(E, o2, t, on, S);
          if (!on) return;
          const A = o.archive || {}, sec = integ(A.rate, t), C = clk(o.clock || "00:00:00", sec);
          const day = o.date != null ? String(o.date).replace(/(\d+)\s*$/, (m0, n) => String(+n + C.d)) : null, clock = `${day ? day + " " : ""}${C.txt}`;
          const label = `CAM ${String(o.cam ?? 1).padStart(2, "0")} · ${o.label || "CAM"}`;
          if (o.line) { const cn = o.corner || "bl", fs = E.v13.fs; E.L.ts.textContent = ""; E.L.lab.textContent = `${label} · ${clock}`; if (cn !== "bl") { E.L.lab.setAttribute("text-anchor", cn.endsWith("r") ? "end" : "start"); E.L.lab.setAttribute("x", f1(cn.endsWith("r") ? 1920 - 10 * fs : 10 * fs)); E.L.lab.setAttribute("y", f1(cn.startsWith("t") ? 44 * fs : 1080 - 10 * fs)); } }
          else E.L.ts.textContent = clock;
          if (E.v13.tag) { const rt = typeof A.rate === "number" ? A.rate : stepV(A.rate, t, 1); E.v13.tag.textContent = A.playback === false ? "" : rt > 1.5 ? `▶▶ ${rt >= 3600 ? Math.round(rt / 3600) + " H/S" : rt >= 120 ? Math.round(rt / 60) + " MIN/S" : "×" + Math.round(rt)}` : "▶ PLAYBACK"; E.v13.tag.setAttribute("opacity", rt > 1.5 ? ((t * 4) % 1 < 0.5 ? 1 : 0.45) : 1); }
          if (E.v13.bar) { const span = Math.max(1, (A.to ?? Math.max(60, sec + 30)) - (A.from ?? 0)), u = clamp((sec - (A.from ?? 0)) / span, 0, 1), W0 = 1920 - 40 * E.v13.fs, x0 = 20 * E.v13.fs; E.v13.fill.setAttribute("width", f1(W0 * u)); E.v13.head.setAttribute("cx", f1(x0 + W0 * u)); }
        },
      };
      Object.defineProperty(OBJ.cctv, "__v13", { value: true, enumerable: false });
    }

    // ================================================================ valve_amp — the lecture theatres' old valve amplifier
    // { x, y (the floor point under its front), s? (px per unit; default the plate scale at y), face? (1), lit? (0: the valves glow from t;
    //   false = cold), switch?: t (the big switch thrown: the lever flips up, a spark, the valves flare, the meter needle slams over),
    //   howl?: [[t0, t1], …] (the valves pulse with the siren; default switch → end), crushed?: true | t (from t: the case smashed flat,
    //   the valves in pieces — glass on the floor, no glow), smoke? (with crushed: a thin wisp), z?, layer: "actors" }
    // Points for rope / cable ends (`{ obj: "<id>", pt }`): "input" (the front jack: charge_cable `audio`), "out" (the speaker terminals at
    //   its side), "power" (the mains lead at the back), "switch", "top". ≈ 52 × 30 units (a figure is 100): a waist-high box on the floor.
    const AMP = { W: 52, H: 22, D: 12, input: [-19, -8], out: [26, -12], power: [-26, -14], sw: [17, -9], top: [0, -30] };
    const ampS = (o, S) => o.s || (S ? scaleAt(S.plate, o.y ?? 900, o.x ?? 960) : 4);
    const crushAt = (o) => (o.crushed === true ? -1e9 : typeof o.crushed === "number" ? o.crushed : null);
    OBJ.valve_amp = {
      point(E, o, name, t, S) { const s = ampS(o, S), f = o.face || 1, c = crushAt(o), cr = c != null && t >= c, q = name === "input" ? AMP.input : name === "out" ? AMP.out : name === "power" ? AMP.power : name === "switch" ? AMP.sw : name === "top" ? AMP.top : Array.isArray(name) ? name : null; if (!q) return null; return [(o.x ?? 960) + f * q[0] * s, (o.y ?? 900) + q[1] * s * (cr ? 0.5 : 1)]; },
      make(g, o, id) {
        const E = { G: el("g", {}, g), id: sidV(id) + "va" }, G = E.G, r = RV("va" + (o.seed ?? o.id ?? id)), defs = el("defs", {}, G);
        E.vg = softV(defs, E.id + "v", "#fff2c8", "#ff9a3a", 1);
        E.body = el("g", {}, G);
        const W = AMP.W, H = AMP.H, D = AMP.D, wood = o.color || "#6b4426", P = (d, a) => el("path", { d, "stroke-linejoin": "round", "stroke-linecap": "round", ...a }, E.body);
        // the wooden case: front, top face (depth), side; the graphite front plate
        P(`M${-W / 2},0 L${W / 2},0 L${W / 2},${-H} L${-W / 2},${-H} Z`, { fill: wood, stroke: INKV, "stroke-width": 1.1 });
        P(`M${-W / 2},${-H} L${-W / 2 + D * 0.5},${-H - D * 0.45} L${W / 2 + D * 0.5},${-H - D * 0.45} L${W / 2},${-H} Z`, { fill: shadeCol15(wood, 1.18), stroke: INKV, "stroke-width": 1.1 });
        P(`M${W / 2},0 L${W / 2 + D * 0.5},${-D * 0.45} L${W / 2 + D * 0.5},${-H - D * 0.45} L${W / 2},${-H} Z`, { fill: shadeCol15(wood, 0.78), stroke: INKV, "stroke-width": 1.1 });
        P(`M${-W / 2 + 2.4},-2.4 L${W / 2 - 2.4},-2.4 L${W / 2 - 2.4},${-H + 2.6} L${-W / 2 + 2.4},${-H + 2.6} Z`, { fill: "#2c3034", stroke: INKV, "stroke-width": 0.7 });
        P(`M${-W / 2 + 1},-0.8 L${-W / 2 + 1},${-H + 1}M${W / 2 - 1},-0.8 L${W / 2 - 1},${-H + 1}`, { fill: "none", stroke: shadeCol15(wood, 0.7), "stroke-width": 0.5 }); // grain
        // knobs, the VU meter, the input jack, the pilot lamp
        for (const kx of [-6, 1, 8]) { el("circle", { cx: kx, cy: -8, r: 2.1, fill: "#1b1d20", stroke: INKV, "stroke-width": 0.5 }, E.body); el("path", { d: `M${kx},-8 L${kx + 1.2},-9.6`, stroke: "#c9cdd1", "stroke-width": 0.5 }, E.body); }
        el("rect", { x: -14, y: -19.5, width: 14, height: 8, rx: 1, fill: "#efe6cc", stroke: INKV, "stroke-width": 0.6 }, E.body);
        el("path", { d: "M-12.5,-13.6 Q-7,-18 -1.5,-13.6", fill: "none", stroke: "#7a6a4a", "stroke-width": 0.4 }, E.body);
        E.needle = el("path", { stroke: "#b8241c", "stroke-width": 0.5, "stroke-linecap": "round" }, E.body);
        el("circle", { cx: AMP.input[0], cy: AMP.input[1], r: 1.6, fill: "#c9cdd1", stroke: INKV, "stroke-width": 0.5 }, E.body); el("circle", { cx: AMP.input[0], cy: AMP.input[1], r: 0.7, fill: "#0b0c0d" }, E.body);
        E.lamp = el("circle", { cx: 8, cy: -16, r: 1.2, fill: "#5a2a1a", stroke: INKV, "stroke-width": 0.4 }, E.body); E.lampG = el("circle", { cx: 8, cy: -16, r: 3.4, fill: E.vg, opacity: 0 }, E.body);
        // the big switch: a chrome plate and a black lever
        el("rect", { x: 13.5, y: -14, width: 7, height: 10, rx: 0.8, fill: "#c9cdd1", stroke: INKV, "stroke-width": 0.6 }, E.body);
        E.lever = el("path", { fill: "#1b1d20", stroke: INKV, "stroke-width": 0.5, "stroke-linejoin": "round" }, E.body);
        // the valves on the top face (glass bulbs, glowing filaments) + two black transformers
        E.valves = [-17, -10, -3, 4].map((vx, i) => { const vy = -H - D * 0.2, h = 9 + (i % 2) * 2, Gv = el("g", {}, E.body);
          const glow = el("ellipse", { cx: vx, cy: vy - h * 0.5, rx: 4.6, ry: h * 0.75, fill: E.vg, opacity: 0 }, Gv);
          const glass = el("path", { d: `M${vx - 2},${vy} L${vx - 2},${vy - h + 2} Q${vx - 2},${vy - h - 1} ${vx},${vy - h - 1} Q${vx + 2},${vy - h - 1} ${vx + 2},${vy - h + 2} L${vx + 2},${vy} Z`, fill: "#dfeef3", "fill-opacity": 0.45, stroke: INKV, "stroke-width": 0.6 }, Gv);
          const fil = el("path", { d: `M${vx - 0.8},${vy - 1} L${vx - 0.8},${vy - h + 3} L${vx + 0.8},${vy - h + 3} L${vx + 0.8},${vy - 1}`, fill: "none", stroke: "#ff9a3a", "stroke-width": 0.5, opacity: 0.2 }, Gv);
          el("rect", { x: vx - 2.6, y: vy - 1.4, width: 5.2, height: 1.6, fill: "#1b1d20", stroke: INKV, "stroke-width": 0.4 }, Gv);
          return { g: Gv, glow, glass, fil, vx, vy, h }; });
        for (const [tx, tw] of [[12, 8], [22, 6]]) el("path", { d: `M${tx - tw / 2},${-H - D * 0.2} L${tx - tw / 2},${-H - D * 0.2 - 6} L${tx + tw / 2},${-H - D * 0.2 - 6} L${tx + tw / 2},${-H - D * 0.2} Z`, fill: "#1f2226", stroke: INKV, "stroke-width": 0.6 }, E.body);
        // crushed: the flattened case, broken valve stumps, glass on the floor, splinters
        E.crush = el("g", { opacity: 0 }, G);
        const C = (d, a) => el("path", { d, "stroke-linejoin": "round", "stroke-linecap": "round", ...a }, E.crush);
        C(`M${-W / 2 - 2},0 L${W / 2 + 3},0 L${W / 2 + 1},-8 L${W / 4},-11 L${2},-9 L${-W / 4},-12 L${-W / 2},-8 Z`, { fill: wood, stroke: INKV, "stroke-width": 1.1 });
        C(`M${-W / 2 + 3},-2 L${W / 2 - 2},-2 L${W / 2 - 3},-7 L${-W / 2 + 4},-7.5 Z`, { fill: "#2c3034", stroke: INKV, "stroke-width": 0.7 });
        C(`M${-W / 4},-12 L${-W / 4 + 3},-6 M${W / 4},-11 L${W / 4 - 2},-5 M${-6},-9 L${-3},-4`, { fill: "none", stroke: INKV, "stroke-width": 0.8 });
        C("M-13,-7.2 L-2,-7.6 L-2.4,-3 L-12.6,-2.8 Z", { fill: "#efe6cc", stroke: INKV, "stroke-width": 0.6 }); C("M-11,-6.6 L-6,-4 L-4.6,-6.8 M-8,-7.4 L-9.6,-3.2", { fill: "none", stroke: INKV, "stroke-width": 0.35 });
        for (const kx of [6, 12]) { el("circle", { cx: kx, cy: -4.6, r: 1.7, fill: "#1b1d20", stroke: INKV, "stroke-width": 0.5 }, E.crush); }
        C(`M${W / 2 - 6},-6 l3,-5 l2,1 l-2.6,5 Z`, { fill: "#1b1d20", stroke: INKV, "stroke-width": 0.5 }); // the bent switch lever
        for (const vx of [-17, -10, -3, 4]) C(`M${vx - 2},-10 L${vx - 1.6},-13 L${vx - 0.4},-11.6 L${vx + 0.6},-14 L${vx + 1.4},-11.8 L${vx + 2},-10 Z`, { fill: "#dfeef3", "fill-opacity": 0.5, stroke: INKV, "stroke-width": 0.5 });
        for (let i = 0; i < 16; i++) { const x0 = (r() - 0.5) * (W + 30), y0 = r() * 4 - 1, s0 = 0.8 + 1.6 * r(), a = r() * 6.28; C(`M${f2(x0)},${f2(y0)} l${f2(Math.cos(a) * s0)},${f2(Math.sin(a) * s0 * 0.5)} l${f2(Math.cos(a + 2) * s0 * 0.8)},${f2(Math.sin(a + 2) * s0 * 0.4)} Z`, { fill: "#e6f2f6", "fill-opacity": 0.8, stroke: INKV, "stroke-width": 0.25 }); }
        for (let i = 0; i < 5; i++) { const x0 = (r() - 0.5) * W, a = (r() - 0.5) * 1.2; C(`M${f2(x0)},${f2(-1)} l${f2(Math.cos(a) * 7)},${f2(Math.sin(a) * 2 - 0.5)}`, { fill: "none", stroke: shadeCol15(wood, 0.8), "stroke-width": 1.1 }); }
        E.sm = Array.from({ length: 5 }, () => el("circle", { fill: "#9a9a96", opacity: 0 }, G));
        E.sp = el("path", { fill: "none", stroke: "#fff3c4", "stroke-linecap": "round", opacity: 0 }, G);
        return E;
      },
      draw(E, o, t, on, S) {
        const s = ampS(o, S), f = o.face || 1, x = o.x ?? 960, y = o.y ?? 900;
        E.G.setAttribute("transform", `translate(${f1(x)},${f1(y)}) scale(${f3(f * s)},${f3(s)})`); E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        const c = crushAt(o), cr = c != null && t >= c;
        E.body.setAttribute("opacity", cr ? 0 : 1); E.crush.setAttribute("opacity", cr ? 1 : 0);
        const lit = o.lit === false ? false : t >= (o.lit ?? 0), sw = o.switch, sa = sw != null ? t - sw : -1, thrown = sa >= 0;
        const howl = o.howl ? winV(o.howl, t) : thrown;
        // the lever: down (off) → up (on) in 0.12 s
        const lu = thrown ? smV(clamp(sa / 0.12, 0, 1)) : 0, la = lerp(35, -35, lu) * D2R, px0 = 17, py0 = -9;
        E.lever.setAttribute("d", `M${f2(px0 - 1)},${f2(py0)} L${f2(px0 + Math.sin(la) * 9 - 0.9)},${f2(py0 - Math.cos(la) * 9)} L${f2(px0 + Math.sin(la) * 9 + 0.9)},${f2(py0 - Math.cos(la) * 9)} L${f2(px0 + 1)},${f2(py0)} Z`);
        E.lever.setAttribute("transform", f < 0 ? "" : "");
        // the needle
        const nv = lit ? (howl ? 0.75 + 0.22 * Math.sin(t * 23) * Math.sin(t * 7.1) : 0.12 + 0.03 * Math.sin(t * 2)) : 0, na = lerp(-55, 55, clamp(nv, 0, 1)) * D2R;
        E.needle.setAttribute("d", `M-7,-12 L${f2(-7 + Math.sin(na) * 6)},${f2(-12 - Math.cos(na) * 6)}`);
        // the valves: a warm idle glow; a flare at the switch; pulsing with the howl
        const flare = thrown && sa < 0.3 ? 1 - sa / 0.3 : 0;
        E.valves.forEach((v, i) => { const k = lit ? (howl ? 0.6 + 0.4 * Math.abs(Math.sin(t * 9 + i * 1.3)) : 0.45 + 0.05 * Math.sin(t * 3 + i)) : 0; v.glow.setAttribute("opacity", f2(Math.min(1, k * 0.85 + flare))); v.fil.setAttribute("opacity", f2(lit ? 0.6 + 0.4 * k : 0.15)); v.fil.setAttribute("stroke", howl ? "#ffe0a0" : "#ff9a3a"); });
        E.lamp.setAttribute("fill", lit ? "#ff7a3a" : "#5a2a1a"); E.lampG.setAttribute("opacity", lit ? 0.7 : 0);
        let sd = ""; if (thrown && sa < 0.45) sd = sparkV(px0, py0 - 4, sa, 0.45, 9, 0.08, "vasw" + (o.id || ""), -Math.PI / 2, 2.4, 60);
        if (c != null && cr && t - c < 0.6) sd += sparkV(0, -10, t - c, 0.6, 14, 0.1, "vacr" + (o.id || ""), -Math.PI / 2, 2.8, 60);
        E.sp.setAttribute("d", sd); E.sp.setAttribute("stroke-width", f2(0.5)); E.sp.setAttribute("opacity", sd ? 1 : 0); E.sp.setAttribute("transform", "");
        E.sm.forEach((e, i) => { if (!(cr && o.smoke !== false) || t - c > 8) { e.setAttribute("opacity", 0); return; } const u = ((t * 0.35 + i / E.sm.length) % 1); e.setAttribute("cx", f1(Math.sin(u * 5 + i) * 3)); e.setAttribute("cy", f1(-10 - u * 34)); e.setAttribute("r", f1(2 + 6 * u)); e.setAttribute("opacity", f2(0.35 * (1 - u) * clamp(1 - (t - c) / 8, 0, 1))); });
      },
    };

    // ================================================================ speaker_cabinet — a wooden speaker cabinet the size of a wardrobe
    // { x, y (the floor point under its front), s? (px per unit; default the plate scale), face? (1: its side shows on the right), size? (1;
    //   ≈ 46 × 96 units: as tall as a man), howl?: t | [[t0, t1], …] (his voice out of it as a siren: the cone pumps, sound rings roll out of
    //   it, the cabinet shudders, dust shakes off the front), power? (1: how hard), rings? (true), ringColor? ("#f2f6ff"), grille? (false: the
    //   bare cones show; true = a cloth grille over them), tilt? (deg: knocked over / leaning), z?, layer: "actors" }
    // Points: "in" (the speaker terminals low on its side: the cable from the amp's "out"), "cone", "top".
    const CAB = { W: 46, H: 96, D: 16 };
    const cabS = (o, S) => (o.s || (S ? scaleAt(S.plate, o.y ?? 900, o.x ?? 960) : 4)) * (o.size ?? 1);
    const howlOn = (o, t) => (o.howl == null ? false : typeof o.howl === "number" ? t >= o.howl : winV(o.howl, t));
    OBJ.speaker_cabinet = {
      point(E, o, name, t, S) { const s = cabS(o, S), f = o.face || 1, q = name === "in" ? [CAB.W / 2 + CAB.D * 0.25, -8] : name === "cone" ? [0, -54] : name === "top" ? [0, -CAB.H] : Array.isArray(name) ? name : null; if (!q) return null; return [(o.x ?? 960) + f * q[0] * s, (o.y ?? 900) + q[1] * s]; },
      make(g, o, id) {
        const E = { G: el("g", {}, g), id: sidV(id) + "sc" }, G = E.G, W = CAB.W, H = CAB.H, D = CAB.D, wood = o.color || "#7a4e2c";
        E.box = el("g", {}, G);
        const P = (d, a, p = E.box) => el("path", { d, "stroke-linejoin": "round", "stroke-linecap": "round", ...a }, p);
        P(`M${W / 2},0 L${W / 2 + D * 0.5},${-D * 0.4} L${W / 2 + D * 0.5},${-H - D * 0.4} L${W / 2},${-H} Z`, { fill: shadeCol15(wood, 0.74), stroke: INKV, "stroke-width": 1.2 });
        P(`M${-W / 2},${-H} L${-W / 2 + D * 0.5},${-H - D * 0.4} L${W / 2 + D * 0.5},${-H - D * 0.4} L${W / 2},${-H} Z`, { fill: shadeCol15(wood, 1.15), stroke: INKV, "stroke-width": 1.2 });
        P(`M${-W / 2},0 L${W / 2},0 L${W / 2},${-H} L${-W / 2},${-H} Z`, { fill: wood, stroke: INKV, "stroke-width": 1.2 });
        P(`M${-W / 2 + 3},-3 L${W / 2 - 3},-3 L${W / 2 - 3},${-H + 3} L${-W / 2 + 3},${-H + 3} Z`, { fill: o.grille ? "#3b3631" : shadeCol15(wood, 0.62), stroke: INKV, "stroke-width": 0.7 });
        P(`M${-W / 2 + 1.4},-1 L${-W / 2 + 1.4},${-H + 1}M${W / 2 + D * 0.25},${-D * 0.2 - 4} L${W / 2 + D * 0.25},${-H}`, { fill: "none", stroke: shadeCol15(wood, 0.66), "stroke-width": 0.5 });
        el("circle", { cx: W / 2 + D * 0.25, cy: -8, r: 1.3, fill: "#c9a24a", stroke: INKV, "stroke-width": 0.4 }, E.box);
        el("rect", { x: -W / 2 + 4, y: -2.4, width: 6, height: 2.4, fill: "#2b2420" }, E.box); el("rect", { x: W / 2 - 10, y: -2.4, width: 6, height: 2.4, fill: "#2b2420" }, E.box);
        // the big cone + the horn above it (bare); the cone's rings move with the howl
        E.coneG = el("g", {}, E.box);
        E.cone = [15.5, 12, 8.5, 5.2].map((rr, i) => el("circle", { cx: 0, cy: -46, r: rr, fill: ["#2a2622", "#d8cbb0", "#cdbd9e", "#c2b08c"][i], stroke: INKV, "stroke-width": i ? 0.45 : 0.9 }, E.coneG));
        E.cap = el("circle", { cx: 0, cy: -46, r: 2.6, fill: "#2c2824", stroke: INKV, "stroke-width": 0.5 }, E.coneG);
        el("path", { d: "M-11,-80 L11,-80 L7,-72 L-7,-72 Z", fill: "#2a2622", stroke: INKV, "stroke-width": 0.8 }, E.box);
        el("path", { d: "M-4,-77 L4,-77 L3,-74 L-3,-74 Z", fill: "#14110f", stroke: "none" }, E.box);
        el("circle", { cx: 0, cy: -22, r: 6, fill: "#2a2622", stroke: INKV, "stroke-width": 0.6 }, E.box); el("circle", { cx: 0, cy: -22, r: 2, fill: "#14110f" }, E.box);
        if (o.grille) { let d = ""; for (let yy = -H + 5; yy < -4; yy += 2.6) d += `M${-W / 2 + 4},${yy} L${W / 2 - 4},${yy}`; P(d, { fill: "none", stroke: "#4b4540", "stroke-width": 0.4, opacity: 0.8 }); E.coneG.setAttribute("opacity", 0.18); }
        E.rings = Array.from({ length: 5 }, () => el("path", { fill: "none", stroke: o.ringColor || "#f2f6ff", "stroke-linecap": "round", opacity: 0 }, G));
        E.dust = Array.from({ length: 8 }, () => el("circle", { fill: "#d8cfbe", opacity: 0 }, G));
        return E;
      },
      draw(E, o, t, on, S) {
        const s = cabS(o, S), f = o.face || 1, x = o.x ?? 960, y = o.y ?? 900, hw = howlOn(o, t), pw = o.power ?? 1;
        const j = hw ? [Math.sin(t * 71) * 0.35 * pw, Math.cos(t * 59) * 0.22 * pw] : [0, 0];
        E.G.setAttribute("transform", `translate(${f1(x + j[0] * s)},${f1(y + j[1] * s)}) rotate(${f1(o.tilt || 0)}) scale(${f3(f * s)},${f3(s)})`); E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        // the cone pumps: the inner rings swell and drop at the siren's pitch (+ a slow sweep, as a siren rises and falls)
        const sweep = 0.5 + 0.5 * Math.sin(t * 2.4), pump = hw ? (Math.sin(t * (60 + 40 * sweep)) * 0.5 + 0.5) * pw : 0;
        E.cone.forEach((c, i) => { if (!i) return; c.setAttribute("r", f2([15.5, 12, 8.5, 5.2][i] * (1 + 0.07 * pump * (i / 3)))); });
        E.cap.setAttribute("r", f2(2.6 * (1 + 0.25 * pump)));
        E.rings.forEach((p, k) => {
          if (!hw || o.rings === false) { p.setAttribute("opacity", 0); return; }
          const per = 0.55, age = ((t + k * per / E.rings.length) % per) / per, R = 18 + 70 * age, a0 = -62 * D2R, a1 = 62 * D2R;
          let d = ""; for (const sg of [-1, 1]) { const cx = 0, cy = -46; d += `M${f1(cx + sg * R * Math.cos(a0))},${f1(cy + R * Math.sin(a0))}A${f1(R)},${f1(R)} 0 0 ${sg > 0 ? 1 : 0} ${f1(cx + sg * R * Math.cos(a1))},${f1(cy + R * Math.sin(a1))}`; }
          p.setAttribute("d", d); p.setAttribute("stroke-width", f2((3.2 - 2 * age) * (0.7 + 0.3 * pw))); p.setAttribute("opacity", f2(0.85 * (1 - age) * Math.min(1, pw)));
        });
        E.dust.forEach((e, i) => { if (!hw) { e.setAttribute("opacity", 0); return; } const u = ((t * 0.9 + i / E.dust.length) % 1), x0 = (((i * 37) % 40) - 20); e.setAttribute("cx", f1(x0 + Math.sin(u * 6 + i) * 2)); e.setAttribute("cy", f1(-80 + 70 * u + (i % 3) * 6)); e.setAttribute("r", f2(0.6 + 0.5 * (i % 2))); e.setAttribute("opacity", f2(0.55 * Math.sin(Math.PI * u))); });
      },
    };

    // ================================================================ charge_cable `audio: true` — the amplifier's input lead in his rib port
    // { type: "charge_cable", actor, audio: true, to: { obj: "<amp id>", pt: "input" } | [x, y], flow?: [[t0, t1]] (white pulses running OUT
    //   of him along the lead: his voice going into the amp), jack? (true: a chrome jack plug at the amp end), + charge_cable's other fields }
    //   — one thin black lead (not the copper pair), a small black plug at his ribs.
    if (OBJ.charge_cable && !OBJ.charge_cable.__v13) {
      const cc0 = OBJ.charge_cable;
      const leadO = (o, S) => { const A = S && S.actors[o.actor], hs = hsV(A); return { ...o, pair: false, clamp: false, w: o.w ?? Math.max(1.1, 1.05 * hs), color: o.color || "#121314" }; };
      OBJ.charge_cable = {
        ...cc0,
        make: (g, o, id) => {
          if (!o.audio) return cc0.make(g, o, id);
          const S0 = o._stage; if (S0 && S0.front && o.front !== false && g.parentNode !== S0.front) S0.front.appendChild(g); // the jack is on the amp's front: the lead lies over it
          const E = cc0.make(g, { ...o, pair: false }, id);
          E.v13 = { jack: el("path", { fill: "#c9cdd1", stroke: INKV, "stroke-linejoin": "round", opacity: 0 }, g), sleeve: el("path", { fill: "#1b1d20", stroke: INKV, "stroke-linejoin": "round", opacity: 0 }, g) };
          return E;
        },
        draw: (E, o, t, on, S) => {
          if (!E || !E.v13) return cc0.draw(E, o, t, on, S);
          const o2 = leadO(o, S); cc0.draw(E, o2, t, on, S);
          const A = S && S.actors[o.actor], T0 = on && A && A.cur && !A.cur.hidden ? ptE13(S, o.to, t) : null;
          if (!T0 || o.jack === false) { E.v13.jack.setAttribute("opacity", 0); E.v13.sleeve.setAttribute("opacity", 0); return; }
          const ch = actPtV(S, o.actor, "chest") || [T0[0] - 100, T0[1] - 40], m = [(ch[0] + T0[0]) / 2, Math.max(ch[1], T0[1]) + (o.sag ?? 40)], dv = nrm2([T0[0] - m[0], T0[1] - m[1]]), nv = [-dv[1], dv[0]], k = o2.w;
          const q = (a, b) => `${f1(T0[0] - dv[0] * a + nv[0] * b)},${f1(T0[1] - dv[1] * a + nv[1] * b)}`;
          E.v13.jack.setAttribute("d", `M${q(0, -k * 0.5)}L${q(-k * 2.2, -k * 0.35)}L${q(-k * 2.2, k * 0.35)}L${q(0, k * 0.5)}Z`); E.v13.jack.setAttribute("stroke-width", f2(Math.max(0.4, k * 0.25))); E.v13.jack.setAttribute("opacity", 1);
          E.v13.sleeve.setAttribute("d", `M${q(0, -k * 1.1)}L${q(k * 4, -k * 0.9)}L${q(k * 4, k * 0.9)}L${q(0, k * 1.1)}Z`); E.v13.sleeve.setAttribute("stroke-width", f2(Math.max(0.4, k * 0.25))); E.v13.sleeve.setAttribute("opacity", 1);
        },
      };
      Object.defineProperty(OBJ.charge_cable, "__v13", { value: true, enumerable: false });
    }
    const ptE13 = (S, v, t) => { if (!v) return null; if (typeof v[0] === "number") return v; if (Array.isArray(v)) return kPV(v, t, null); if (v.actor) { const A = S.actors[v.actor]; if (v.hand != null && A && A.handPx) return A.handPx[v.hand]; return actPtV(S, v.actor, v.pt || "chest"); } if (v.obj && OBJ.__point) return OBJ.__point(S, v.obj, v.pt ?? v.at, t); return null; };
  }
  // ---- H2-SP01 engine pass v13 END (stage)