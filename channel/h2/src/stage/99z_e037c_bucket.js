  // ================================================================ H2-E037 ENGINE PASS C · 1. IN / OUT OF A RAISED LINE-TRUCK BUCKET (stage, 2026-11-29)
  // Guide: pipeline/h2/guide/vehicles.md "H2-E037 pass C: in / out of the bucket where it is". No motion level (opt-in keys only).
  // Before: the line_truck's `bucket` entry sits at the truck's tail (the stowed bucket), so `alight` from a bucket up in the air sent the rider
  // off to the tail (out of frame) — plans faked it with a hidden rider + a ground twin (board-check TWIN, cross-check THROUGH).
  // Now, ONE actor throughout:
  //   actor step { t, alight: { vehicle, from: "bucket", to?: [x, y] | "<plates_meta spot>", how?: "step_over" | "hop", via?: [[x, y] …],
  //                over?: "front" | "left" | "right" | "back", dur?, ground?: "<ground id>" | "plate" } }
  //     t = he lets go of the controls; he turns to the rim, hands on it, a knee up, over the rim at the bucket's CURRENT boom pose (the wall
  //     nearest `to` unless `over` names one — the bucket's own sides), and steps (step_over) or hops (hop) down onto `to` (default: just
  //     outside the wall at the bucket floor's level = the bucket resting on a deck). `via` = stage points he steps on on the way (a crash
  //     barrier's top). His legs stay behind the bucket wall (a clip by the bucket's own silhouette) until he is over the rim; over a far
  //     wall (the face the camera cannot see) he stays behind the bucket and lands behind it. The size carries on from the bucket (a stage
  //     ground of that size) unless `ground` names one (`"plate"` = the plate's ground lines) or the actor has `s`.
  //   actor step { t, board: { vehicle, entry: "bucket", how: "step_over" | "hop", seat?: "bucket" | "bucket2", over?, dur?, pose? } } on a
  //     bucket that is NOT stowed (or with how step_over / hop): he walks to the wall nearest him, climbs over the rim INTO the bucket where it
  //     is, and rides from the climb's start (legs behind the wall once inside). A stowed bucket without `how` keeps pass B's tail entry.
  // Implemented as a mount pre hook (runs before the boarding pass: its steps are marked done for it), a wrap of V24.rider (the climb path
  // while the ride carries him) and an onJoints hook (drops the clip). board-check reads the records (no SEATPOP / LEFT); foley: climb + land.
  {
    const V = typeof V24 !== "undefined" ? V24 : null, E037B = window.H2Stage && window.H2Stage.E037B;
    if (V && V.kit && V.KIND && V.KIND.line_truck && E037B && E037B.truck) {
      const { TPt, TT2, PJ } = V.kit;
      const hidK = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
      const isLT = (o) => !!(o && o.type === "vehicle" && o.kind === "line_truck");
      const objK = (S, id) => (S.objs || []).find((x) => x.o && x.o.id === id);
      const sm = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
      const kvK = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : Array.isArray(k) ? keyAt(k, t, d0) : d0);
      const stowed = (o, t) => { const b = o.boom || {}; return kvK(b.elev, t, -3) <= 2 && kvK(b.ext, t, 0) < 0.05 && Math.abs(kvK(b.slew, t, 0)) < 8; };
      // the bucket box (its own frame, pass B): x 4..50 (out from the boom tip), y −70 (floor) .. −8 (rim), z −32..32
      const BX = [4, 50], BY = [-70, -8], BZ = [-32, 32], IN = 12, OUT = 14;
      const bkT = (o, t) => { const P = V.pose(o, t), B = E037B.truck.boom(o, t); void B; return P; };
      const bkM = (o, t) => { const P = V.pose(o, t); return { P, M: TT2(P.T, boomBk(o, t)) }; };
      // pass B's boom state (the level bucket frame) — re-derived through the exported boom() + the vehicle's cached _bm37
      function boomBk(o, t) { E037B.truck.boom(o, t); return o._bm37.B.Bk; }
      const scr = (o, t, q) => { const { P, M } = bkM(o, t), w = TPt(M, q), p = PJ(P.C, w); return [p[0], p[1], (P.kS * P.C.F) / Math.max(P.C.dmin, w[2]), w[2]]; };
      void bkT;
      // the four walls: the crossing point on the rim, a floor point inside, a point outside (rim height and floor height)
      function wallPts(name, sq) {
        const zc = clamp(sq[2], BZ[0] + 10, BZ[1] - 10), xc = clamp(sq[0], BX[0] + 10, BX[1] - 8);
        if (name === "front") return { rim: [BX[1], BY[1], zc], inn: [BX[1] - IN, BY[0], zc], outR: [BX[1] + OUT, BY[1], zc], outF: [BX[1] + OUT, BY[0], zc] };
        if (name === "back") return { rim: [BX[0], BY[1], zc], inn: [BX[0] + IN, BY[0], zc], outR: [BX[0] - OUT, BY[1], zc], outF: [BX[0] - OUT, BY[0], zc] };
        const s = name === "left" ? -1 : 1, z = s * BZ[1];
        return { rim: [xc, BY[1], z], inn: [xc, BY[0], z - s * IN], outR: [xc, BY[1], z + s * OUT], outF: [xc, BY[0], z + s * OUT] };
      }
      const seatQ = (sk, A) => { const st = E037B.truck.SEATB[sk] || E037B.truck.SEATB.bucket; return [st[0] + ((A && A.seatDx) || 0), st[1] - ((A && A.seatDy) || 0), st[2] + ((A && A.seatDz) || 0)]; };
      // the wall to cross: named, else the one whose outside point is nearest the target on screen (the boom side only when named)
      function pickWall(o, t, sq, target, name) {
        if (name && /^(front|back|left|right)$/.test(name)) return name;
        let best = "front", bd = 1e18;
        for (const n of ["front", "left", "right"]) { const W = wallPts(n, sq), p = scr(o, t, W.outF), d = Math.hypot(p[0] - target[0], p[1] - target[1]); if (d < bd) { bd = d; best = n; } }
        return best;
      }
      // a wall the camera sees (its outside point nearer the camera than its inside point)
      const wallSeen = (o, t, W) => scr(o, t, W.outR)[3] < scr(o, t, W.inn)[3];
      // the bucket's silhouette below the rim on screen (convex hull of the box corners)
      function hull(o, t) {
        const pts = [];
        for (const x of BX) for (const y of BY) for (const z of BZ) { const p = scr(o, t, [x, y, z]); pts.push([p[0], p[1]]); }
        pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        const cr = (O, A, B) => (A[0] - O[0]) * (B[1] - O[1]) - (A[1] - O[1]) * (B[0] - O[0]), lo = [], up = [];
        for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
        for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
        return lo.slice(0, -1).concat(up.slice(0, -1));
      }
      // poses (figure units, root = the standing foot, y down; the rim RIM units above the floor)
      const RIM = BY[1] - BY[0];
      const P_REACH = { lean: 8, legs: [{ ik: [4, 0] }, { ik: [-6, 0] }], arms: [{ ik: [IN + 1, -RIM + 1], elbow: "down" }, { ik: [IN + 3, -RIM + 2], elbow: "down" }] };
      const P_KNEE = { lean: 16, bob: 3, legs: [{ ik: [IN - 1, -RIM + 6], bend: "up" }, { ik: [-4, 0] }], arms: [{ ik: [IN, -RIM + 1], elbow: "down" }, { ik: [IN + 4, -RIM + 1], elbow: "down" }] };
      const LIFT = 22; // the push up on locked arms: the root off the floor by LIFT
      const P_PUSH = { lean: 20, bob: 2, legs: [{ ik: [IN - 2, -(RIM - LIFT) + 1], bend: "up" }, { ik: [-5, 3], bend: "fwd" }], arms: [{ ik: [IN + 1, -(RIM - LIFT) - 1], elbow: "down" }, { ik: [IN + 5, -(RIM - LIFT) - 1], elbow: "down" }] };
      const P_RIM = { lean: 22, bob: 16, legs: [{ ik: [6, 0] }, { ik: [-11, -5], bend: "up" }], arms: [{ ik: [16, -26], elbow: "down" }, { ik: [11, -28], elbow: "down" }] };
      const P_DOWN = { lean: 10, bob: 8, legs: [{ ik: [12, 14], bend: "fwd" }, { ik: [-8, 0], bend: "up" }], arms: [{ ik: [14, -40], elbow: "down" }, { ik: [-6, -38], elbow: "down" }] };
      const P_TUCK = { lean: 18, bob: 20, legs: [{ ik: [10, -6], bend: "up" }, { ik: [2, -10], bend: "up" }], arms: [{ ik: [18, -46], elbow: "down" }, { ik: [10, -50], elbow: "down" }] };
      // the path keys (u along the climb) for the climb OUT; the climb IN is the same list backwards
      // each key: { u, at: "seat" | "inn" | "push" | "rim" | "via:N" | "land", pose }
      function keysOut(how, nVia) {
        const K = [{ u: 0, at: "seat", pose: P_REACH }, { u: 0.16, at: "inn", pose: P_REACH }, { u: 0.36, at: "inn", pose: P_KNEE }, { u: 0.52, at: "push", pose: P_PUSH }, { u: 0.68, at: "rim", pose: P_RIM }];
        const n = nVia || 0, rest = 1 - 0.68;
        for (let i = 0; i < n; i++) K.push({ u: 0.68 + (rest * (i + 0.8)) / (n + 1), at: "via:" + i, pose: P_RIM });
        K.push({ u: 1, at: "land", pose: how === "hop" ? "crouch" : P_DOWN });
        return K;
      }
      // a screen point for a path key at t
      function keyPt(S, o, W, at, t) {
        const G = W.G;
        if (at === "seat") return scr(o, t, W.sq);
        if (at === "inn") return scr(o, t, G.inn);
        if (at === "push") return scr(o, t, [G.inn[0] + (G.rim[0] - G.inn[0]) * 0.35, BY[0] + LIFT, G.inn[2] + (G.rim[2] - G.inn[2]) * 0.35]);
        if (at === "rim") return scr(o, t, G.rim);
        if (at === "land") return [W.land[0], W.land[1], W.sLand, -1];
        const i = +at.split(":")[1], p = W.via[i], s0 = scr(o, t, G.rim)[2]; return [p[0], p[1], s0 + (W.sLand - s0) * ((i + 1) / (W.via.length + 1)), -1];
      }
      // where he is at t inside a climb window: [x, y, s]
      function climbAt(S, o, W, t) {
        const u = clamp((t - W.t0) / (W.t1 - W.t0), 0, 1), K = W.keys;
        let i = 0; while (i < K.length - 2 && u >= K[i + 1].u) i++;
        const a = K[i], b = K[i + 1], v = (u - a.u) / Math.max(1e-6, b.u - a.u), e = sm(v);
        const pa = keyPt(S, o, W, a.at, t), pb = keyPt(S, o, W, b.at, t);
        let x = pa[0] + (pb[0] - pa[0]) * e, y = pa[1] + (pb[1] - pa[1]) * e, s = pa[2] + (pb[2] - pa[2]) * e;
        const offRim = (a.at === "rim" || a.at.startsWith("via")) || (b.at === "rim" || b.at.startsWith("via"));
        const down = W.mode === "out" ? (a.at === "rim" || a.at.startsWith("via")) : (b.at === "rim" || b.at.startsWith("via"));
        if (offRim && down && (W.how === "hop" || W.how === "step_over")) y -= Math.sin(Math.PI * v) * (W.how === "hop" ? 26 : 9) * s; // the hop's arc / the step's lift
        return [x, y, s];
      }
      // ---------------------------------------------------------------- the pre hook: alight / board on a line truck's bucket → steps + a climb window
      let GIDK = 0;
      function groundK(S, px) { const st = S.shot.stage || (S.shot.stage = {}), id = `bk37:${++GIDK}`; st.grounds = (st.grounds || []).concat([{ id, only: true, ground: [[0, px], [2000, px]] }]); STAGE_GROUNDS = st.grounds; return id; }
      const spotK = (S, v) => (Array.isArray(v) ? v : typeof v === "string" ? ((plateMeta(S.plate).spots || {})[v] || null) : null);
      const wantK = (q, o) => {
        if (q.alight) { const B = q.alight; return B.from === "bucket" || /^(step_over|hop)$/.test(B.how || "") ? true : false; }
        const B = q.board; if (!(B.entry === "bucket" || /^bucket/.test(B.seat || ""))) return false;
        return /^(step_over|hop)$/.test(B.how || "") || !stowed(o, q.t ?? 0);
      };
      function hereK(A, t, S) { try { const st = actorState(A, t, S.plate); if (Number.isFinite(st.x)) return { x: st.x, y: st.y, s: st.sNow }; } catch (er) { /* none */ } return Number.isFinite(A.x) ? { x: A.x, y: A.y, s: A.s || 1 } : null; }
      const evK = (S, t, kind, o, A, P) => (S._bdEv ||= []).push({ t, kind, ob: o.id, vk: "line_truck", fam: "v24", key: A.key, x: P[0], y: P[1], s: P[2] });
      function planOut(S, A, q, ob) {
        const o = ob.o, B = q.alight, t0 = q.t ?? 0, sk = /^bucket/.test(String(A.seat || "")) ? A.seat : null;
        if (!sk || A.ride !== o.id) { (S._bdbad ||= []).push({ code: "NOTIN", t: t0, key: A.key, obj: o.id, msg: `alight from the bucket of ${o.id} at ${t0.toFixed(2)} s but ${A.key} does not ride in its bucket` }); return; }
        const how = B.how === "hop" ? "hop" : "step_over", sq = seatQ(sk, A), via = (B.via || []).map((v) => spotK(S, v)).filter(Boolean);
        let land = spotK(S, B.to);
        const name = pickWall(o, t0, sq, land || scr(o, t0, wallPts("front", sq).outF), B.over), G = wallPts(name, sq);
        if (!land) { const p = scr(o, t0, G.outF); land = [p[0], p[1]]; }
        const sB = scr(o, t0, G.rim)[2];
        let sLand = sB, gid = null;
        if (A.s) sLand = A.s;
        else if (B.ground === "plate") sLand = scaleAt(S.plate, land[1], land[0]);
        else if (typeof B.ground === "string") { gid = B.ground; sLand = scaleAt(S.plate, land[1], land[0], gid); }
        else gid = groundK(S, 100 * sB);
        const D = B.dur || (how === "hop" ? 1.35 : 1.7) + 0.25 * via.length, t1 = t0 + D;
        const seen = wallSeen(o, t0, G), rimT = t0 + 0.68 * D;
        const W = { mode: "out", ob: o.id, sk, sq, G, wall: name, how, land, via, sLand, t0, t1, keys: keysOut(how, via.length), holeTo: seen ? rimT : t1, seen };
        const sp = scr(o, t0, G.rim);
        hidK(W, "face", Math.sign(land[0] - scr(o, t0, sq)[0]) || 1);
        (A._bk37 || hidK(A, "_bk37", [])).push(W);
        // the ride ends on landing; his own track takes over there
        if (!Array.isArray(A.rideOn)) A.rideOn = [[-1e9, t1]]; else A.rideOn = A.rideOn.map(([a, b]) => (t1 >= a && t1 < b ? [a, t1] : [a, b])).filter(([a, b]) => b > a);
        const steps = [];
        for (const k of W.keys) if (typeof k.pose === "object" || k.u > 0) steps.push({ t: +(t0 + k.u * D - (k.u > 0 ? 0.16 * D : 0)).toFixed(3), pose: k.pose, blend: +(0.16 * D).toFixed(3), flow: false });
        steps[0].t = t0; steps[0].blend = 0.2;
        steps.push({ t: t1, go: { to: land, dur: 0.001, ...(gid ? { ground: gid } : {}) } }, ...(gid ? [{ t: t1, ground: gid }] : []), { t: t1 + 0.02, pose: "stand", blend: how === "hop" ? 0.35 : 0.25 }, { t: t1, face: W.face });
        if (!seen) steps.push({ t: t1, z: V.pose(o, t1).z - 2 });
        for (const s of steps) hidK(s, "_bd", true);
        A.do = (A.do || []).concat(steps).sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
        evK(S, t0 + 0.36 * D, "climb", o, A, sp); evK(S, t1 - 0.02, how === "hop" ? "land" : "climb", o, A, [land[0], land[1], sLand]);
        (S._bdRec ||= []).push({ key: A.key, kind: "alight", ob: o.id, e: "bucket", et: "bucket_rim", seat: sk, how, t0, tA: t1, tB: rimT, tC: t1, D: null, own: false, side: 0, wall: name });
      }
      function planIn(S, A, q, ob, taken) {
        const o = ob.o, B = q.board, t0 = q.t ?? 0, how = B.how === "hop" ? "hop" : "step_over";
        let sk = /^bucket/.test(B.seat || "") ? B.seat : null;
        if (!sk) { const occ = new Set((S.list || []).filter((X) => X !== A && X.ride === o.id).map((X) => X.seat)); sk = !occ.has("bucket") && !taken.has("bucket") ? "bucket" : "bucket2"; }
        taken.add(sk);
        if (A.ride && A.ride !== o.id) { (S._bdwarn ||= []).push(`${A.key}: rides "${A.ride}" already — one actor rides one vehicle per shot`); return; }
        const P0 = hereK(A, t0 - 1e-3, S) || { x: 960, y: 900, s: 1 }, sq = seatQ(sk, A);
        const name = pickWall(o, t0, sq, [P0.x, P0.y], B.over), G = wallPts(name, sq);
        const foot0 = scr(o, t0, G.outF), sp = Math.max(95, 0.85 * 100 * (P0.s || 1)), dWalk = Math.hypot(foot0[0] - P0.x, foot0[1] - P0.y);
        const tA = t0 + (dWalk > 6 ? Math.max(0.35, dWalk / sp) : 0), foot = scr(o, tA, G.outF);
        const D = B.dur || (how === "hop" ? 1.3 : 1.6), t1 = tA + D, seen = wallSeen(o, tA, G);
        const W = { mode: "in", ob: o.id, sk, sq, G, wall: name, how, land: [foot[0], foot[1]], via: [], sLand: P0.s || foot[2], t0: tA, t1, holeFrom: seen ? tA + 0.32 * D : tA, seen };
        // the same keys backwards: land → rim → push → inn → seat
        W.keys = keysOut(how, 0).map((k) => ({ ...k, u: 1 - k.u })).reverse();
        hidK(W, "face", Math.sign(scr(o, tA, sq)[0] - foot[0]) || 1);
        (A._bk37 || hidK(A, "_bk37", [])).push(W);
        if (!A.ride) { A.ride = o.id; A.seat = sk; A.rideOn = [[tA, 1e9]]; }
        else if (Array.isArray(A.rideOn)) { A.rideOn = A.rideOn.concat([[tA, 1e9]]).sort((a, b) => a[0] - b[0]); A.seat = sk; }
        const steps = [];
        if (dWalk > 6) steps.push({ t: t0, go: { to: [foot0[0], foot0[1]], dur: +(tA - t0).toFixed(3), gait: B.gait || "walk" } });
        if (!seen) steps.push({ t: t0, z: V.pose(o, t0).z - 2 });
        const PIN = [{ u: 0, pose: P_REACH }, { u: 0.22, pose: P_KNEE }, { u: 0.36, pose: P_PUSH }, { u: 0.5, pose: P_RIM }, { u: 0.7, pose: P_DOWN }, { u: 0.9, pose: B.pose || "stand" }];
        for (const k of PIN) steps.push({ t: +(tA + k.u * D).toFixed(3), pose: k.pose, blend: +(k.u ? 0.14 * D : 0.2).toFixed(3), flow: false });
        steps.push({ t: t1, z: null });
        for (const s of steps) hidK(s, "_bd", true);
        A.do = (A.do || []).concat(steps).sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
        evK(S, tA + 0.22 * D, "climb", o, A, foot); evK(S, tA + 0.75 * D, "climb", o, A, scr(o, tA + 0.75 * D, G.inn));
        (S._bdRec ||= []).push({ key: A.key, kind: "board", ob: o.id, e: "bucket", et: "bucket_rim", seat: sk, how, t0, tA, tB: t1, tC: tA, D: null, own: false, side: 0, wall: name });
      }
      HOOKS.onMount("e037c_bucket", {
        pre(S) {
          if (S._bk37Done) return;
          const has = (S.list || []).some((A) => (A.do || []).some((q) => q && !q._bd && ((q.alight && q.alight.vehicle) || (q.board && q.board.vehicle)) && isLT((objK(S, (q.alight || q.board).vehicle) || {}).o)));
          if (!has) return;
          S._bk37Done = true; GIDK = 0;
          for (const A of S.list) if (Array.isArray(A.do)) A.do = A.do.map((q) => (q && typeof q === "object" ? Object.defineProperties({}, Object.getOwnPropertyDescriptors(q)) : q));
          for (const A of S.list) if (A._bk37) A._bk37.length = 0;
          const todo = [];
          for (const A of S.list) for (const q of A.do || []) { if (!q || q._bd || !(q.alight || q.board)) continue; const B = q.alight || q.board, ob = objK(S, B.vehicle); if (!ob || !isLT(ob.o) || !wantK(q, ob.o)) continue; todo.push({ A, q, ob }); }
          todo.sort((a, b) => (a.q.t ?? 0) - (b.q.t ?? 0));
          const taken = new Map();
          for (const { A, q, ob } of todo) {
            hidK(q, "_bd", true);
            if (!taken.has(ob.o.id)) taken.set(ob.o.id, new Set());
            if (q.alight) planOut(S, A, q, ob); else planIn(S, A, q, ob, taken.get(ob.o.id));
          }
        },
      });
      // ---------------------------------------------------------------- the ride carries him along the climb path; the bucket wall hides his legs
      const r1 = V.rider;
      V.rider = function (o, sk, A, cur, t, S) {
        r1.call(this, o, sk, A, cur, t, S);
        if (!isLT(o) || !A._bk37 || !A._bk37.length) return;
        const W = A._bk37.find((w) => w.ob === o.id && t >= w.t0 && t < w.t1);
        if (!W) return;
        const p = climbAt(S, o, W, t);
        cur.x = p[0]; cur.y = p[1]; cur.rideS = p[2]; cur.rideRot = 0; cur.face = W.face; cur.leanGy = null; cur.cutHoles = null;
        if (W.mode === "out" && !W.seen && t >= W.t0 + 0.68 * (W.t1 - W.t0)) cur.z = V.pose(o, t).z - 2; // over the far wall: behind the bucket
        const hole = W.mode === "out" ? t < W.holeTo : t >= W.holeFrom;
        const F = A.F; if (!F || !S || !S.sinkDefs) return;
        if (!hole) { if (F._bk37On) { F.g.removeAttribute("clip-path"); F._bk37On = false; } return; }
        cur._bk37hole = true;
        const hs = p[2] * (A.spec.height || 1), f = W.face, H = hull(o, t).map(([x, y]) => [((x - p[0]) * f) / hs, (y - p[1]) / hs]);
        if (!F._bk37) { const id = `${S.shot.id}a${A.key}bk37`.replace(/[^a-zA-Z0-9_-]/g, ""); const cp = el("clipPath", { id }, S.sinkDefs); F._bk37 = el("path", { "clip-rule": "evenodd" }, cp); F._bk37Id = id; }
        F._bk37.setAttribute("d", `M-600,-900 L600,-900 L600,600 L-600,600 Z M${H.map((q) => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" L")} Z`);
        F.g.setAttribute("clip-path", `url(#${F._bk37Id})`); F._bk37On = true; F._leanOn = false;
      };
      HOOKS.onJoints("e037c_bucket", (A, st, t, depth, J) => {
        if (!depth && A && A.F && A.F._bk37On && !(st && st._bk37hole) && A.cur === st) { A.F.g.removeAttribute("clip-path"); A.F._bk37On = false; }
        return J;
      });
      // planners' helper: the bucket's wall points on screen at t (to place `to` / `via`)
      E037B.bucketWalls = (S, id, t, seat) => { const ob = objK(S, id); if (!ob || !isLT(ob.o)) return null; const sq = seatQ(seat || "bucket"), out = {}; for (const n of ["front", "back", "left", "right"]) { const G = wallPts(n, sq); out[n] = { rim: scr(ob.o, t, G.rim).slice(0, 2), out: scr(ob.o, t, G.outF).slice(0, 2), seen: wallSeen(ob.o, t, G) }; } return out; };
    }
  }
  // ---- H2-E037 engine pass C · 1. bucket END
