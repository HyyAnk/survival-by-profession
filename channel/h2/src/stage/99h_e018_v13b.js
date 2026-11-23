  // ---- H2-E018 v13b pass (2026-11-23, the v13 weak-spot list). No motion level: every item is a NEW field / step / object, a shot
  // without them renders as before. Guide: pipeline/h2/guide/cast-items.md "H2-E018 v13b items" (+ everyday-acting.md "Motion 25" for
  // the pair_carry bench). Rig side: channel/h2/src/rig/97b_e018_v13b.js.
  //  1. step `mag: false | true` — the held carbine / marksman's magazine out / back in (= a prop step with the same gun + `mag`).
  //  2. prop fire_axe `carry: "shoulder"` — the holding arm takes the haft in front of the chest (IK), the rig lays it over the shoulder;
  //     a one-arm gesture pose (point, hand_over_mouth, shush, raise_hand, wave …) or prop `free: true` moves the gesture to the other arm.
  //     (motion ≥ 36) a low crawl (gait low_crawl) with a fire_axe in hand drags it (rig: lying flat in the leading hand).
  //  3. (motion ≥ 36, cast or stage) step `drop` for ANY held prop (motion-21 `drop` takes weapons only): a prop that is not a weapon — and a fire_axe (it lay upright) —
  //     leaves the hand at t, falls to the floor and lies there for the rest of the shot (OBJ v13_drop). `drop: true | { hand?, to?: [x, y],
  //     ahead? (units, 12), dur? (0.42), rot? (its angle lying, deg), id? }`.
  //  4. OBJ roll { kind: "drum" | "steel_drum" | "cooler_bottle", by?: "<actor>" (rolled ahead of that walker: he bends over it, both
  //     hands on it), ahead? (units), from?: [x, y], to?: [x, y] (without `by`), at, dur?, until, r?, len? (units), color?, yaw? (deg, 24),
  //     dir?: 1 | -1, z? } — a drum / water-cooler bottle on its side, turned by the distance it travels.
  //  5. pair_carry `load: "bench"` — a steel lab bench (worktop + four legs + a foot rail), PC25.LOAD.bench + a draw hook (`sp.draw`).
  //  6. smoke `area: [x0, y0, x1, y1]` (the motes form) — the source = the area's bottom edge, w = its width, h = its height.
  //     (motion ≥ 36, or `z` / `sort: true`) smoke is DEPTH-SORTED at its source line (`z` = override; `front: true` = over everything,
  //     `sort: false` / `layer: "back"` = the old back layer under every figure and cut-out). Before, it lay UNDER every plate cut-out, so a
  //     shot's occluder polygons (walls, a bench stack) cut it into hard straight-edged blocks — the H2-E018 V04 "white rectangle".
  //  7. weapon light: carbine / marksman `light: true | { len? (units, 260), spread? (deg, 9), color?, k? }` — a torch beam from the
  //     gun's light that follows the gun, and a light on the figures it falls on (motion 29 rim).
  {
    const D2R13B = Math.PI / 180, sm13b = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const hid13b = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const asP13b = (p) => (p ? (typeof p === "string" ? { type: p } : p) : null);
    const WEAP13B = H.WEAP_RE; // = motion 21 isW21 (the one list, rig 90_motion_21_30.js)
    const isW13b = (ty) => !!ty && ((H.isGun && H.isGun(ty)) || (H.isMelee ? H.isMelee(ty) : WEAP13B.test(ty))); // debt pass 3: = motion 21 isW21
    const LIE13B = new Set(["fire_axe"]); // weapons whose motion-21 drop lay wrong: taken here
    const GUNL13B = new Set(["carbine", "marksman"]);
    const FREE13B = new Set(["point", "point_up", "raise_hand", "hand_over_mouth", "shush", "salute", "hold_phone", "beckon", "wipe_brow", "wave"]);
    const hsOf13b = (A, st) => (st.rideS || st.sNow || 1) * (A.spec.height || 1);

    // ---------------- 4. roll: geometry shared by the object and the pusher's joints
    const ROLL13B = { drum: { r: 16, len: 26, color: "#2f6fd0" }, steel_drum: { r: 16, len: 26, color: "#7d858c" }, cooler_bottle: { r: 7.7, len: 26, color: "#9fd0ee" } };
    const rollSpec13b = (o) => { const K = ROLL13B[o.kind] || ROLL13B.drum, r = o.r ?? K.r; return { K, r, len: o.len ?? K.len, ahead: o.ahead ?? r + 15, color: o.color || K.color }; };
    const rollOn13b = (o, t) => t >= (o.at ?? 0) && (o.until == null || t < o.until);

    // ---------------- mount: steps (mag, drop), roll pushers, weapon lights
    function pre13b(S) {
      const st = S.shot.stage || {};
      const on36 = !!S.m36; // the drop of any prop + the crawl drag change what an old `drop` / crawl drew: on at motion ≥ 36 only (H2-E018 on)
      for (const A of S.list) {
        if (on36) hid13b(A, "_v13b", true);
        const L = A.do || [];
        if (L.some((q) => q && (typeof q.mag === "boolean" || (on36 && q.drop)))) {
          let p1 = asP13b(A.prop), p0 = asP13b(A.prop2), changed = false;
          const order = L.map((q, k) => [q, k]).filter(([q]) => q && typeof q.t === "number").sort((a, b) => a[0].t - b[0].t || a[1] - b[1]);
          const out = L.slice();
          for (const [q, k] of order) {
            if (q.prop !== undefined) p1 = asP13b(q.prop);
            if (q.prop2 !== undefined) p0 = asP13b(q.prop2);
            if (typeof q.mag === "boolean" && q.prop === undefined && p1 && GUNL13B.has(p1.type)) {
              const n = { ...q, prop: { ...p1, mag: q.mag } }; delete n.mag; out[k] = n; p1 = n.prop; changed = true; continue;
            }
            const D = !on36 ? null : q.drop === true ? {} : q.drop && typeof q.drop === "object" && !Array.isArray(q.drop) ? q.drop : null;
            if (!D) continue;
            const i = D.hand ?? (p1 ? 1 : p0 ? 0 : 1), P0 = i ? p1 : p0;
            if (!P0 || (isW13b(P0.type) && !LIE13B.has(P0.type))) continue; // a weapon: the motion-21 drop
            const n = { ...q, [i ? "prop" : "prop2"]: null }; delete n.drop; out[k] = n; changed = true;
            if (i) p1 = null; else p0 = null;
            const o = { type: "v13_drop", id: D.id || `${A.key}_drop13b_${k}`, actor: A.key, hand: i, item: { ...P0 }, at: q.t, dur: D.dur ?? 0.42, to: D.to || null, ahead: D.ahead ?? 12, rot: D.rot ?? null };
            hid13b(o, "_stage", S); const g = el("g", {}); S.objs.push({ o, g, E: OBJ.v13_drop.make(g, o), sortable: true });
          }
          if (changed) A.do = out;
        }
        // 7. weapon light: any carbine / marksman with `light` this actor holds in the shot
        const props = [A.prop, ...L.map((q) => q && q.prop)].map(asP13b).filter((p) => p && GUNL13B.has(p.type) && p.light);
        if (props.length) {
          const Lt = { x: NaN, y: NaN, color: "#e9f1ff", reach: 400, k: 0 };
          const o = { type: "v13_wlight", actor: A.key, _L: Lt };
          hid13b(o, "_stage", S); const g = el("g", {}, S.front); S.objs.push({ o, g, E: OBJ.v13_wlight.make(g, o), sortable: false });
          const cfg = S.shot.stage.lights;
          if (cfg !== false) {
            const nc = Array.isArray(cfg) ? [...cfg, Lt] : cfg && typeof cfg === "object" ? { ...cfg, list: [...(cfg.list || []), Lt] } : [Lt];
            S.shot = { ...S.shot, stage: { ...S.shot.stage, lights: nc } };
          }
        }
      }
      for (const ob of S.objs) { // 6c. smoke sorted by depth (its source line) among the figures and the plate cut-outs
        const o = ob.o; if (o.type !== "smoke" || o.front || o.layer === "back") continue;
        if (!(typeof o.z === "number" || o.sort === true || (on36 && o.sort !== false))) continue;
        ob.sortable = true;
        if (typeof o.z !== "number" && o.y == null && Array.isArray(o.area)) hid13b(o, "_z", Math.max(o.area[1], o.area[3]));
      }
      for (const ob of S.objs) {
        if (ob.o.type !== "roll") continue;
        ob.sortable = true;
        const B = ob.o.by && S.actors[ob.o.by];
        if (B) (B._roll13b || hid13b(B, "_roll13b", [])).push(ob.o);
      }
    }
    HOOKS.onMount("v13b", { pre: (S) => { try { pre13b(S); } catch (e) { /* a broken opt-in field must not stop the shot */ } } });

    // ---------------- joints: shoulder carry, the crawl drag marker, the drum pusher
    function pushJ13b(A, st, J, o, t) {
      const f = st.face || 1, R = rollSpec13b(o), C = [R.ahead, -R.r];
      const top = [[C[0] - 0.22 * R.r, C[1] - 0.98 * R.r], [C[0] - 0.58 * R.r, C[1] - 0.8 * R.r]];
      const crouch = o.crouch ?? (R.r < 11 ? 14 : 6), hip = [J.hip[0], J.hip[1] + crouch], phiMax = R.r < 11 ? 70 : 74;
      let phi = 20;
      for (; phi < phiMax; phi += 4) { const r = phi * D2R13B, sh = [hip[0] + 30 * Math.sin(r), hip[1] - 30 * Math.cos(r)]; if (Math.hypot(top[1][0] - sh[0], top[1][1] - sh[1]) <= 26.5) break; }
      const r = phi * D2R13B, rot = (p) => { const x = p[0] - J.hip[0], y = p[1] - J.hip[1], c = Math.cos(r), s = Math.sin(r); return [hip[0] + x * c - y * s, hip[1] + x * s + y * c]; };
      const out = { ...J, hip, neck: rot(J.neck), sh: rot(J.sh), up: [J.up[0] * Math.cos(r) - J.up[1] * Math.sin(r), J.up[0] * Math.sin(r) + J.up[1] * Math.cos(r)], head: { ...J.head, c: rot(J.head.c), ang: (J.head.ang || 0) + phi * 0.55 } };
      out.knee = []; out.foot = []; out.toe = [];
      for (let i = 0; i < J.foot.length; i++) { const [k, fo] = H.ik(hip, J.foot[i], H.L.thigh, H.L.shin, "fwd"); out.knee.push(k); out.foot.push(fo); out.toe.push([fo[0] + J.toe[i][0] - J.foot[i][0], fo[1] + J.toe[i][1] - J.foot[i][1]]); }
      out.elbow = []; out.hand = [];
      for (let i = 0; i < 2; i++) { const [e, h] = H.ik(out.sh, top[i], H.L.upper, H.L.lower, "down"); out.elbow.push(e); out.hand.push(h); }
      delete out.aim;
      return out;
    }
    const lerpJ13b = (a, b, u) => {
      const L2 = (p, q) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
      return { ...b, hip: L2(a.hip, b.hip), neck: L2(a.neck, b.neck), sh: L2(a.sh, b.sh), up: L2(a.up, b.up), head: { ...b.head, c: L2(a.head.c, b.head.c), ang: a.head.ang + (b.head.ang - a.head.ang) * u },
        knee: b.knee.map((p, i) => L2(a.knee[i], p)), foot: b.foot.map((p, i) => L2(a.foot[i], p)), toe: b.toe.map((p, i) => L2(a.toe[i], p)), elbow: b.elbow.map((p, i) => L2(a.elbow[i], p)), hand: b.hand.map((p, i) => L2(a.hand[i], p)) };
    };
    HOOKS.onJoints("v13b", (A, st, t, depth, J) => {
      if (!A || !st || !J || !J.sh || !J.hand || (st.down && t >= st.down.t0)) return J;
      const pr = asP13b(st.prop), side = !J.view || J.view === "side";
      if (pr && pr.type === "fire_axe") {
        if (A._v13b && st.moving && st.moving.gait === "low_crawl") return { ...J, _lc13b: true };
        if (pr.carry === "shoulder" && J.aim == null) {
          const i = pr.hand ?? 1, o2 = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() };
          if (pr.free || (typeof st.pose === "string" && FREE13B.has(st.pose))) { o2.elbow[1 - i] = J.elbow[i]; o2.hand[1 - i] = J.hand[i]; if (J.front === i) o2.front = 1 - i; }
          const u = J.up || [0, -1], fw = [-u[1], u[0]];
          const G = side ? [J.sh[0] + fw[0] * 10.5 - u[0] * 3.2, J.sh[1] + fw[1] * 10.5 - u[1] * 3.2] : [J.sh[0] + (i ? 7 : -7), J.sh[1] + 4];
          const [e, h] = H.ik(J.sh, G, H.L.upper, H.L.lower, "down"); o2.elbow[i] = e; o2.hand[i] = h;
          return o2;
        }
      }
      const RL = A._roll13b;
      if (RL && side && CUR) {
        for (const o of RL) {
          const a = o.at ?? 0, b = o.until ?? 1e9, ramp = o.ramp ?? 0.25;
          if (t < a - ramp || t >= b + ramp) continue;
          const w = sm13b(Math.min((t - (a - ramp)) / ramp, (b + ramp - t) / ramp));
          const P2 = pushJ13b(A, st, J, o, t);
          return w >= 1 ? P2 : lerpJ13b(J, P2, w);
        }
      }
      return J;
    });

    // ---------------- 3. OBJ v13_drop — a held prop let go: from the hand at `at` to the floor, then lying there
    const DROPK13B = { // per type: how the falling drawing is held (c = its middle in its frame), its thickness lying (units), the drawing used
      fire_axe: { c: [17, 0], th: 1.6, a0: (fa) => fa, lie: true },
      fire_extinguisher: { c: [0, 10], th: 3.6, a0: () => 0, item: (P) => ({ type: "fire_extinguisher", color: P.color, band: P.band, hang: true }) },
    };
    OBJ.v13_drop = {
      make(g, o) {
        const K = DROPK13B[o.item.type] || {}, it = K.item ? K.item(o.item) : { ...o.item };
        delete it.carry; delete it.rot; delete it.upright; delete it.hand; delete it.e32fwd;
        const E = { F: el("g", { opacity: 0 }, g), R: el("g", { opacity: 0 }, g), K };
        (H.PROPS[it.type] || H.PROPS.bottle)(E.F, it);
        if (K.lie) { const yaw = o.rot ?? 8; H.V13B.lyingAxe(E.R, yaw, 17); }
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage;
        const off = () => { E.F.setAttribute("opacity", 0); E.R.setAttribute("opacity", 0); };
        if (!on || !S || t < o.at) return off();
        const A = S.actors[o.actor]; if (!A) return off();
        if (!E.k) {
          const st = actorState(A, o.at - 1e-3, S.plate, 1), J = actorJoints(A, st, o.at - 1e-3, 1);
          if (!J || !J.hand || !Number.isFinite(st.x)) return off();
          const f = st.face === -1 ? -1 : 1, s = hsOf13b(A, st), i = o.hand ?? 1, h = J.hand[i], e = J.elbow[i];
          const fa = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R13B, K = E.K, up = H.PROP_UPRIGHT && H.PROP_UPRIGHT.has(o.item.type);
          const a0 = K.a0 ? K.a0(fa) : up ? 0 : fa - 90, c = K.c || [0, 0];
          const rc = (a) => { const r = a * D2R13B; return [c[0] * Math.cos(r) - c[1] * Math.sin(r), c[0] * Math.sin(r) + c[1] * Math.cos(r)]; };
          const q0 = rc(a0), hp = [st.x + f * h[0] * s, st.y + h[1] * s];
          const to = o.to || [st.x + f * o.ahead * s, st.y + 2];
          // lying: the long axis level — +x for the axe's old frame (0 / 180), +y for every other drawing (±90), the nearest turn
          const a1 = K.lie ? Math.round(a0 / 180) * 180 : o.rot != null ? o.rot : 90 + 180 * Math.round((a0 - 90) / 180);
          E.k = { f, s, c, P0: [hp[0] + f * q0[0] * s, hp[1] + q0[1] * s], P1: [to[0], to[1] - (K.th ?? 2) * s], a0, a1, fy: to[1] };
          o._z = to[1] + 1;
        }
        const k = E.k, dur = o.dur || 0.42, tau = t - o.at, u = clamp(tau / dur, 0, 1);
        let x = lerp(k.P0[0], k.P1[0], u), y = k.P0[1] + (k.P1[1] - k.P0[1]) * u * u, ang = lerp(k.a0, k.a1, u);
        const tb = tau - dur; if (tb > 0 && tb < 0.22) { const b = Math.sin(Math.PI * tb / 0.22) * (1 - tb / 0.22); y -= 3.2 * k.s * b; ang += 6 * b; }
        if (E.K.lie && u >= 1) { // lying: the flat drawing (its origin = the middle of the haft on the floor)
          E.F.setAttribute("opacity", 0);
          E.R.setAttribute("transform", `translate(${x.toFixed(2)},${(k.fy - 0.4 * k.s).toFixed(2)}) scale(${(k.f * k.s).toFixed(4)},${k.s.toFixed(4)})`); E.R.setAttribute("opacity", 1);
          return;
        }
        E.R.setAttribute("opacity", 0);
        E.F.setAttribute("transform", `translate(${x.toFixed(2)},${y.toFixed(2)}) scale(${(k.f * k.s).toFixed(4)},${k.s.toFixed(4)}) rotate(${ang.toFixed(2)}) translate(${-k.c[0]},${-k.c[1]})`);
        E.F.setAttribute("opacity", 1);
      },
    };

    // ---------------- 4. OBJ roll
    const PDs = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("") + "Z";
    const ellD = (cx, cy, rx, ry) => `M${(cx - rx).toFixed(1)},${cy.toFixed(1)}a${rx.toFixed(1)},${ry.toFixed(1)} 0 1,0 ${(2 * rx).toFixed(1)},0a${rx.toFixed(1)},${ry.toFixed(1)} 0 1,0 ${(-2 * rx).toFixed(1)},0Z`;
    const halfD = (cx, cy, rx, ry, d) => `M${cx.toFixed(1)},${(cy - ry).toFixed(1)}A${rx.toFixed(1)},${ry.toFixed(1)} 0 0,${d > 0 ? 1 : 0} ${cx.toFixed(1)},${(cy + ry).toFixed(1)}`;
    const shd13b = (hex, k) => { const c = parseInt(String(hex).slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)))); return "#" + [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((v) => f(v).toString(16).padStart(2, "0")).join(""); };
    OBJ.roll = {
      make(g, o) {
        const p = (attrs) => el("path", { stroke: "#141414", "stroke-linejoin": "round", "stroke-linecap": "round", ...attrs }, g);
        return { sh: el("ellipse", { fill: "#000", opacity: 0 }, g), back: p({ fill: "none" }), body: p({}), wat: p({ stroke: "none" }), stripe: p({ fill: "none" }), rings: p({ fill: "none" }), neck: p({}), cap: p({}), face: p({}), rim: p({ fill: "none" }), wface: p({ stroke: "none" }), bung: p({}), vent: p({}), hi: p({ fill: "none", stroke: "#ffffff" }) };
      },
      draw(E, o, t, on, S) {
        S = S || o._stage;
        // the SVG parts only: E also caches the start x (`E.x0`, a number) — hiding "every value" after `until` threw
        // `e.setAttribute is not a function` (2026-11-23, found in the H2-E018 carry pass: a drum rolled `by` a walker with `until`)
        const parts = Object.values(E).filter((e) => e && typeof e.setAttribute === "function");
        if (!on || !S) { parts.forEach((e) => e.setAttribute("opacity", 0)); return; }
        const R = rollSpec13b(o);
        let x, y, s, d = o.dir || 1, x0;
        const B = o.by && S.actors[o.by];
        if (B) {
          if (!B.cur || !Number.isFinite(B.cur.x)) { parts.forEach((e) => e.setAttribute("opacity", 0)); return; }
          const f = B.cur.face || 1; s = B.hsNow || hsOf13b(B, B.cur); x = B.cur.x + f * R.ahead * s; y = B.cur.y; d = o.dir || f;
          if (E.x0 == null) { const s0 = actorState(B, o.at ?? 0, S.plate, 1), h0 = hsOf13b(B, s0); E.x0 = s0.x + (s0.face || 1) * R.ahead * h0; }
          x0 = E.x0;
        } else {
          const a = o.from || [o.x ?? 960, o.y ?? 900], b = o.to || a, u = sm13b(((t - (o.at ?? 0)) / Math.max(0.05, o.dur ?? 2)));
          const lin = o.ease === false ? clamp((t - (o.at ?? 0)) / Math.max(0.05, o.dur ?? 2), 0, 1) : u;
          x = lerp(a[0], b[0], lin); y = lerp(a[1], b[1], lin); s = scaleAt(S.plate, y, x) * (o.scale ?? 1); x0 = a[0]; d = o.dir || (b[0] >= a[0] ? 1 : -1);
        }
        const r = R.r * s, L = R.len * s, yaw = (o.yaw ?? 24) * D2R13B, rx = r * Math.cos(yaw), ry = r;
        const th = (x - x0) / Math.max(1, r) + (o.phase || 0) * D2R13B; // the turn: distance travelled / radius
        const cf = [x, y - r], ob = [d * L * Math.sin(yaw), -L * 0.12], cb = [cf[0] + ob[0], cf[1] + ob[1]];
        const col = R.color, bottle = o.kind === "cooler_bottle";
        const vis = (e, v) => e.setAttribute("opacity", v);
        E.sh.setAttribute("cx", ((cf[0] + cb[0]) / 2).toFixed(1)); E.sh.setAttribute("cy", (y - L * 0.06 + 0.02 * r).toFixed(1)); E.sh.setAttribute("rx", (Math.abs(ob[0]) / 2 + rx * 1.05).toFixed(1)); E.sh.setAttribute("ry", (r * 0.22).toFixed(1)); vis(E.sh, 0.22);
        const sw = Math.max(1.1, 0.95 * s);
        for (const e of [E.back, E.body, E.stripe, E.rings, E.neck, E.cap, E.face, E.rim, E.bung, E.vent]) e.setAttribute("stroke-width", sw.toFixed(2));
        // the far end + the body between the two ends (a bottle narrows into its neck there)
        const rb = bottle ? 0.82 : 1;
        E.back.setAttribute("d", ellD(cb[0], cb[1], rx * rb, ry * rb)); E.back.setAttribute("fill", shd13b(col, -0.35)); vis(E.back, bottle ? 0 : 1);
        E.body.setAttribute("d", PDs([[cf[0], cf[1] - ry], [cb[0], cb[1] - ry * rb], [cb[0] + d * rx * rb, cb[1]], [cb[0], cb[1] + ry * rb], [cf[0], cf[1] + ry]]));
        E.body.setAttribute("fill", bottle ? col : shd13b(col, -0.12)); E.body.setAttribute("fill-opacity", bottle ? 0.6 : 1); vis(E.body, 1);
        // the turn read on the body: a seam stripe running round it (on the near side only)
        const sa = Math.sin(th), ca = Math.cos(th);
        E.stripe.setAttribute("d", `M${cf[0].toFixed(1)},${(cf[1] + ry * sa).toFixed(1)}L${cb[0].toFixed(1)},${(cb[1] + ry * rb * sa).toFixed(1)}`);
        E.stripe.setAttribute("stroke", bottle ? "#e8f6ff" : shd13b(col, -0.45)); vis(E.stripe, ca > 0.15 ? Math.min(1, ca * 1.6) * (bottle ? 0.9 : 0.85) : 0);
        // rings round the body (barrel hoops / bottle ribs): the half on the far side of each
        const ringAt = bottle ? [0.3, 0.55] : [0.33, 0.66];
        E.rings.setAttribute("d", ringAt.map((k) => halfD(cf[0] + ob[0] * k, cf[1] + ob[1] * k, rx * (bottle ? 1 - 0.05 * k : 1), ry * (bottle ? 1 - 0.05 * k : 1), d)).join(""));
        E.rings.setAttribute("stroke", bottle ? "#5d8fb0" : shd13b(col, -0.5)); vis(E.rings, 1);
        if (bottle) { // the neck + cap at the far end (it stays on the axis: a bottle turns about it)
          const nl = L * 0.16, nr = ry * 0.32, nc = [cb[0] + d * nl * 0.6, cb[1]];
          E.neck.setAttribute("d", PDs([[cb[0], cb[1] - nr * 1.6], [nc[0], nc[1] - nr], [nc[0], nc[1] + nr], [cb[0], cb[1] + nr * 1.6]])); E.neck.setAttribute("fill", col); E.neck.setAttribute("fill-opacity", 0.75); vis(E.neck, 1);
          E.cap.setAttribute("d", ellD(nc[0] + d * nr * 0.45, nc[1], nr * 0.55, nr * 1.05)); E.cap.setAttribute("fill", o.cap || "#2a64b8"); vis(E.cap, 1);
          // the water inside stays at the bottom: a darker band in the lower part of the body + base
          const wl = 0.25; E.wat.setAttribute("d", PDs([[cf[0] - rx * Math.sqrt(1 - wl * wl), cf[1] + ry * wl], [cb[0] - rx * 0.8 * Math.sqrt(1 - wl * wl), cb[1] + ry * rb * wl], [cb[0], cb[1] + ry * rb], [cf[0], cf[1] + ry]]));
          E.wat.setAttribute("fill", "#3f8fd0"); vis(E.wat, 0.45);
        } else { vis(E.neck, 0); vis(E.cap, 0); vis(E.wat, 0); }
        // the near end: the face (a drum's lid with its bung + vent, a bottle's round base with its moulded ring), turning with th
        E.face.setAttribute("d", ellD(cf[0], cf[1], rx, ry)); E.face.setAttribute("fill", bottle ? shd13b(col, 0.25) : shd13b(col, 0.12)); E.face.setAttribute("fill-opacity", bottle ? 0.75 : 1); vis(E.face, 1);
        E.rim.setAttribute("d", ellD(cf[0], cf[1], rx * 0.84, ry * 0.84)); E.rim.setAttribute("stroke", bottle ? "#5d8fb0" : shd13b(col, -0.4)); vis(E.rim, 1);
        if (bottle) { const wl = 0.25, ww = rx * 0.84 * Math.sqrt(1 - wl * wl); E.wface.setAttribute("d", `M${(cf[0] - ww).toFixed(1)},${(cf[1] + ry * 0.84 * wl).toFixed(1)}A${(rx * 0.84).toFixed(1)},${(ry * 0.84).toFixed(1)} 0 0,0 ${(cf[0] + ww).toFixed(1)},${(cf[1] + ry * 0.84 * wl).toFixed(1)}Z`); E.wface.setAttribute("fill", "#3f8fd0"); vis(E.wface, 0.5); } else vis(E.wface, 0);
        const P1 = (k, a) => [cf[0] + rx * k * Math.cos(a), cf[1] + ry * k * Math.sin(a)];
        const bp = P1(0.58, th), vp = P1(0.58, th + Math.PI * 0.85);
        E.bung.setAttribute("d", ellD(bp[0], bp[1], rx * (bottle ? 0.1 : 0.15), ry * (bottle ? 0.1 : 0.15))); E.bung.setAttribute("fill", bottle ? "#e8f6ff" : shd13b(col, -0.3)); vis(E.bung, 1);
        E.vent.setAttribute("d", ellD(vp[0], vp[1], rx * 0.08, ry * 0.08)); E.vent.setAttribute("fill", shd13b(col, -0.3)); vis(E.vent, bottle ? 0 : 1);
        E.hi.setAttribute("d", `M${(cf[0] - rx * 0.55).toFixed(1)},${(cf[1] - ry * 0.55).toFixed(1)}A${(rx * 0.7).toFixed(1)},${(ry * 0.7).toFixed(1)} 0 0,1 ${(cf[0] - rx * 0.05).toFixed(1)},${(cf[1] - ry * 0.7).toFixed(1)}`); E.hi.setAttribute("stroke-width", (sw * 0.8).toFixed(2)); vis(E.hi, 0.5);
        o._z = o.z ?? (B ? B.cur.y + 0.3 : y);
      },
    };

    // ---------------- 7. OBJ v13_wlight — the weapon light's beam (made by the mount hook for an actor whose carbine has `light`)
    OBJ.v13_wlight = {
      make(g, o) {
        const D = el("defs", {}, g), id = `wl13b_${hash(o.actor + (o._stage && o._stage.shot ? o._stage.shot.id : "")) % 999983}`;
        const gr = el("linearGradient", { id, gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 100, y2: 0 }, D);
        const s0 = el("stop", { offset: 0, "stop-color": "#eef4ff", "stop-opacity": 0.55 }, gr), s1 = el("stop", { offset: 0.55, "stop-color": "#eef4ff", "stop-opacity": 0.2 }, gr); el("stop", { offset: 1, "stop-color": "#eef4ff", "stop-opacity": 0 }, gr);
        const fl = el("filter", { id: id + "b", x: "-20%", y: "-60%", width: "140%", height: "220%" }, D); const blur = el("feGaussianBlur", { stdDeviation: 3 }, fl);
        const G = el("g", { opacity: 0, style: "mix-blend-mode:screen" }, g);
        const cone = el("path", { fill: `url(#${id})`, filter: `url(#${id}b)` }, G), core = el("path", { fill: `url(#${id})`, opacity: 0.8 }, G);
        const hot = el("circle", { fill: "#ffffff", opacity: 0.9 }, g), halo = el("circle", { fill: "#eef4ff", opacity: 0 }, g);
        return { G, cone, core, gr, s0, s1, blur, hot, halo };
      },
      draw(E, o, t, on, S) {
        S = S || o._stage;
        const L = o._L, off = () => { E.G.setAttribute("opacity", 0); E.hot.setAttribute("opacity", 0); E.halo.setAttribute("opacity", 0); if (L) L.k = 0; };
        const A = S && S.actors[o.actor];
        if (!on || !A || !A.cur || A.cur.hidden || !A.J) return off();
        const pr = asP13b(A.cur.prop);
        if (!pr || !GUNL13B.has(pr.type) || !pr.light) return off();
        const J = A.J, i = pr.hand ?? 1, h = J.hand[i], e = J.elbow[i], f = A.cur.face || 1, hs = A.hsNow || hsOf13b(A, A.cur);
        const ang = (J.aim != null && i === 1 ? J.aim : Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R13B) + (pr.rot || 0), r = ang * D2R13B, sc = pr.scale || 1;
        const LN = (H.V13B && H.V13B.LENS[pr.type]) || [22.2, 0.2], lx = h[0] + sc * (LN[0] * Math.cos(r) - LN[1] * Math.sin(r)), ly = h[1] + sc * (LN[0] * Math.sin(r) + LN[1] * Math.cos(r));
        const P0 = [A.cur.x + f * lx * hs, A.cur.y + ly * hs], dir = [f * Math.cos(r), Math.sin(r)], sa = Math.atan2(dir[1], dir[0]) / D2R13B;
        const cfg = typeof pr.light === "object" ? pr.light : {}, len = (cfg.len ?? 260) * hs, sp = Math.tan((cfg.spread ?? 9) * D2R13B), w0 = 1.6 * hs;
        E.gr.setAttribute("x2", len.toFixed(1)); if (cfg.color) { E.s0.setAttribute("stop-color", cfg.color); E.s1.setAttribute("stop-color", cfg.color); }
        E.blur.setAttribute("stdDeviation", (1.2 * hs).toFixed(2));
        E.cone.setAttribute("d", `M0,${-w0.toFixed(1)}L${len.toFixed(1)},${(-len * sp - w0).toFixed(1)}L${len.toFixed(1)},${(len * sp + w0).toFixed(1)}L0,${w0.toFixed(1)}Z`);
        E.core.setAttribute("d", `M0,${(-w0 * 0.6).toFixed(1)}L${(len * 0.7).toFixed(1)},${(-len * 0.7 * sp * 0.35).toFixed(1)}L${(len * 0.7).toFixed(1)},${(len * 0.7 * sp * 0.35).toFixed(1)}L0,${(w0 * 0.6).toFixed(1)}Z`);
        E.G.setAttribute("transform", `translate(${P0[0].toFixed(1)},${P0[1].toFixed(1)}) rotate(${sa.toFixed(2)})`);
        const k = cfg.k ?? 1, fl = 0.96 + 0.04 * Math.sin(t * 37 + 1.3);
        E.G.setAttribute("opacity", (k * fl).toFixed(3));
        E.hot.setAttribute("cx", P0[0].toFixed(1)); E.hot.setAttribute("cy", P0[1].toFixed(1)); E.hot.setAttribute("r", (1.6 * hs).toFixed(1)); E.hot.setAttribute("opacity", 0.95);
        E.halo.setAttribute("cx", P0[0].toFixed(1)); E.halo.setAttribute("cy", P0[1].toFixed(1)); E.halo.setAttribute("r", (5 * hs).toFixed(1)); E.halo.setAttribute("opacity", 0.25);
        if (L) { L.x = P0[0] + dir[0] * len * 0.38; L.y = P0[1] + dir[1] * len * 0.38; L.reach = len * 0.62; L.k = 1.1 * k; if (cfg.color) L.color = cfg.color; }
      },
    };

    // ---------------- 5. pair_carry load "bench": worktop + 4 legs + a foot rail, drawn by the hook `sp.draw` in draw25
    if (PC25 && PC25.LOAD && !PC25.LOAD.bench) {
      PC25.LOAD.bench = { kind: "box", span: 70, over: 6, w: 30, h: 40, color: "#8d9399", top: "#2b2f33", draw: (X) => {
        const { sp, p0, p1, u, sd, up, sw, P3, face, line, vis } = X, hw = sp.w / 2, kt = sp.h * 0.2, kb = -sp.h * 0.8, tt = Math.max(2.4, sp.h * 0.08), top = sp.top || "#2b2f33", leg = sp.color;
        const sh = X.shade, C = (a, j, k) => P3(a === 0 ? p0 : p1, j * hw, k);
        // the worktop slab (kt − tt … kt)
        face([C(0, -1, kt), C(1, -1, kt), C(1, 1, kt), C(0, 1, kt)], up, sh(top, 0.18));
        face([C(0, -1, kt - tt), C(0, 1, kt - tt), C(1, 1, kt - tt), C(1, -1, kt - tt)], X.v3.mul(up, -1), sh(top, -0.3));
        face([C(0, 1, kt - tt), C(0, 1, kt), C(1, 1, kt), C(1, 1, kt - tt)], sd, top);
        face([C(0, -1, kt - tt), C(1, -1, kt - tt), C(1, -1, kt), C(0, -1, kt)], X.v3.mul(sd, -1), sh(top, -0.08));
        face([C(0, -1, kt - tt), C(0, -1, kt), C(0, 1, kt), C(0, 1, kt - tt)], X.v3.mul(u, -1), sh(top, -0.15));
        face([C(1, -1, kt - tt), C(1, 1, kt - tt), C(1, 1, kt), C(1, -1, kt)], u, sh(top, -0.15));
        // the steel frame: four legs, a rail round under the top, a foot rail low along both long sides
        const inset = (a) => X.v3.add(a === 0 ? p0 : p1, X.v3.mul(u, a === 0 ? 2.2 : -2.2));
        const LP = (a, j, k) => P3(inset(a), j * (hw - 2.2), k);
        for (const a of [0, 1]) for (const j of [-1, 1]) { line(LP(a, j, kt - tt), LP(a, j, kb), sw * 2.4, "#141414"); line(LP(a, j, kt - tt), LP(a, j, kb), sw * 1.3, leg); }
        for (const j of [-1, 1]) { const k = kb + 6; line(LP(0, j, k), LP(1, j, k), sw * 1.9, "#141414"); line(LP(0, j, k), LP(1, j, k), sw * 1, leg); }
        for (const a of [0, 1]) { const k = kb + 6; line(LP(a, -1, k), LP(a, 1, k), sw * 1.9, "#141414"); line(LP(a, -1, k), LP(a, 1, k), sw * 1, leg); }
        void vis;
      } };
    }
    // ---------------- 6b. smoke: a gradient id with characters a url(#…) cannot carry (a shot id with a space / dot / #) is cleaned
    { const mk0 = OBJ.smoke.make; OBJ.smoke.make = (g, o, id) => mk0(g, o, /[^A-Za-z0-9_-]/.test(String(id)) ? "sm13b_" + String(id).replace(/[^A-Za-z0-9_-]/g, "_") : id); }
    // ---------------- 6. smoke `area: [x0, y0, x1, y1]` (an area like motes / dust): the puffs rise from its bottom edge over its height
    { const sm0 = OBJ.smoke.draw; OBJ.smoke.draw = (E, o, t, on, S) => { if (o.area && o.x == null && Array.isArray(o.area)) { const [a0, b0, a1, b1] = o.area; return sm0(E, { ...o, x: (a0 + a1) / 2, y: Math.max(b0, b1), w: o.w ?? Math.abs(a1 - a0), h: o.h ?? Math.abs(b1 - b0) }, t, on, S); } return sm0(E, o, t, on, S); }; }
  }
  // ---- H2-E018 v13b pass END (stage)
