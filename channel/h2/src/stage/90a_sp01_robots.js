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