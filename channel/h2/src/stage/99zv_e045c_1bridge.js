  // ================================================================ H2-E045 ENGINE PASS C · 1 · suspension_bridge riders (stage, 2026-12-06, no motion level)
  // Guide: pipeline/h2/guide/set-pieces.md "suspension_bridge riders (H2-E045 pass C)". Wraps OBJ.suspension_bridge.seat (pass B).
  //   FIX: a rider gone below the gorge had a NaN seat → a NaN sort depth that scrambled the z-order of the whole actor layer (an actor listed
  //     before the riders sorted under a plate occluder and vanished, MK2 sh_s9_023). A gone rider now sorts at the very back (z −1e6).
  //   NEW (opt-in) keyed seats with a sideways offset: `seat: [[t, u, w], …]` (w = m across the deck from its centre line, + = the deck's
  //     R edge; an entry without w keeps the last one) or `seat: { u: u | [[t, u], …], w: m | [[t, w], …] }` — runners spread across the deck
  //     instead of single file. Plain `u` / "deck:u" / `{ u, w }` / `[[t, u]]` seats draw exactly as before.
  //   NEW (opt-in) step `alight: { to?: [x, y] | "<plates_meta spot>", gait? ("walk"), dur?, pose? }` on a rider of a suspension_bridge (no
  //     `vehicle`, or `vehicle` = the bridge id): at t the rider steps off the deck where his seat has him (run his seat to u 0 / 1 = the deck
  //     end first) and walks to `to` (default: 0.8 m past the nearer deck end); his ride ends at t (rideOn clipped), his ground x / y = that
  //     deck point. board-check counts it as an alight (no LEFT).
  {
    const E45 = (window.H2Stage && window.H2Stage.E045B) || {}, B = E45.bridge, SB = OBJ.suspension_bridge;
    if (B && SB && SB.seat) {
      const hidC = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
      const kvC = (k, t, d0) => { if (k == null) return d0; if (typeof k === "number") return k; if (!Array.isArray(k) || !k.length) return d0; if (t <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], (t - k[i][0]) / Math.max(1e-6, k[i + 1][0] - k[i][0])); return k[k.length - 1][1]; };
      const REST = (o, S) => ({ G: B.geo(o, S), t: 0, load: 0, amp: 0, per: 3.2, sag: o.sag ?? 1.2, th: 0, side: "L", first: null, tf: null, tauF: -1, sn: [] });
      // a keyed seat with a lateral key → { U: [[t, u]], W: [[t, w]] } | null (null = the pass-B forms, untouched)
      const keyed = (seat) => {
        if (Array.isArray(seat) && seat.length && seat.every((k) => Array.isArray(k)) && seat.some((k) => k.length >= 3)) {
          let w = 0; const U = [], W = [];
          for (const k of seat) { U.push([k[0], k[1]]); if (Number.isFinite(k[2])) w = k[2]; W.push([k[0], w]); }
          return { U, W };
        }
        if (seat && typeof seat === "object" && !Array.isArray(seat) && (Array.isArray(seat.u) || Array.isArray(seat.w))) return { U: seat.u ?? 0.5, W: seat.w ?? 0 };
        return null;
      };
      // the seat's deck point is known exactly: hand move() its (screen fraction, across fraction) instead of inverting the screen point
      const exact = (G, u, w) => { const k = 1 / (1 + u * (G.r - 1)); return { _inv45: [u * G.r * k, w / G.W + 0.5] }; };
      SB.seat = function (o, seat, t, S) {
        S = S || o._stage;
        const K = keyed(seat), G = B.geo(o, S);
        let u = 0.5, w = 0, key;
        if (K) { u = clamp(kvC(K.U, t, 0.5), 0, 1); w = clamp(kvC(K.W, t, 0), -G.W / 2, G.W / 2); key = `${o.id}k${String(JSON.stringify(seat)).length}`; }
        else { // the pass-B forms, parsed as pass B did (same random key per rider)
          if (Array.isArray(seat)) u = kvC(seat, t, 0.5); else if (seat && typeof seat === "object") { u = seat.u ?? 0.5; w = seat.w ?? 0; } else if (seat != null) u = +String(seat).replace(/^deck:/, "") || 0.5;
          u = clamp(u, 0, 1); key = `${o.id}a${String(JSON.stringify(seat)).length}${u.toFixed(2)}`;
        }
        const R = B.move(o, S, B.deckPt(REST(o, S), u, w, 0), t, key, exact(G, u, w));
        if (R.gone || !(Number.isFinite(R.p[0]) && Number.isFinite(R.p[1]))) return { x: NaN, y: NaN, z: -1e6 };
        return { x: R.p[0], y: R.p[1], s: R.s, face: 1, z: R.p[1], rot: R.rot || 0 };
      };
      SB.seat.__e45c = true;

      // ---------------------------------------------------------------- the alight step
      function preAlight(S) {
        for (const A of S.list || []) {
          if (!A || !A.ride || typeof A.ride !== "string" || !Array.isArray(A.do)) continue;
          const ob = (S.objs || []).find((x) => x.o && x.o.type === "suspension_bridge" && x.o.id === A.ride); if (!ob) continue;
          const q = A.do.find((s) => s && s.alight && !s._bd && (typeof s.alight !== "object" || !s.alight.vehicle || s.alight.vehicle === A.ride)); if (!q) continue;
          const o = ob.o, t0 = q.t ?? 0, C = typeof q.alight === "object" ? q.alight : {};
          const p = SB.seat(o, A.seat, Math.max(-50, t0 - 1e-3), S);
          if (!(Number.isFinite(p.x) && Number.isFinite(p.y))) { (S._e45warn || hidC(S, "_e45warn", [])).push(`alight: ${A.key} is not on ${o.id} at ${t0.toFixed(2)} s`); continue; }
          const G = B.geo(o, S), R0 = REST(o, S), K = keyed(A.seat), uNow = K ? kvC(K.U, t0, 0.5) : Array.isArray(A.seat) ? kvC(A.seat, t0, 0.5) : typeof A.seat === "object" && A.seat ? A.seat.u ?? 0.5 : +String(A.seat ?? 0.5).replace(/^deck:/, "") || 0.5;
          let to = C.to;
          if (typeof to === "string") { const pm = S.plate ? plateMeta(S.plate) : null, sp = pm && pm.spots && pm.spots[to]; to = Array.isArray(sp) ? sp : null; }
          if (!Array.isArray(to)) { const end = uNow < 0.5 ? 0 : 1, a = B.deckPt(R0, end, 0, 0), b = B.deckPt(R0, end === 0 ? 0.06 : 0.94, 0, 0), d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m = 0.8 * G.mpx * (end === 0 ? 1 : 1 / G.r); to = [Math.round(p.x + ((a[0] - b[0]) / d) * m), Math.round(p.y + ((a[1] - b[1]) / d) * m)]; }
          const gait = C.gait || "walk", dist = Math.hypot(to[0] - p.x, to[1] - p.y), dur = C.dur ?? Math.max(0.45, Math.min(2.5, dist / (gait === "run" ? 260 : 110)));
          // the ride ends at t0; on the ground he starts where the deck had him
          const win = Array.isArray(A.rideOn) ? A.rideOn.filter(([a]) => a < t0).map(([a, b]) => [a, Math.min(b, t0)]) : [[-1e9, t0]];
          A.rideOn = win.length ? win : [[-1e9, t0]];
          A.x = Math.round(p.x * 10) / 10; A.y = Math.round(p.y * 10) / 10;
          const { vehicle, ...rest } = C; q.alight = { ...rest, bridge: o.id }; hidC(q, "_bd", true);
          const face = Math.abs(to[0] - p.x) > 2 ? (to[0] > p.x ? 1 : -1) : A.face || 1;
          const add = [{ t: t0, go: { to, gait, dur: +dur.toFixed(3), face } }];
          if (A.do.some((s) => s && (s.t ?? 0) < t0 && s.cycle)) add.push({ t: +(t0 + dur).toFixed(3), pose: C.pose || "stand", blend: 0.3 });
          for (const s of add) hidC(s, "_bd", true);
          A.do = A.do.concat(add).sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
          (S._bdRec || hidC(S, "_bdRec", [])).push({ key: A.key, kind: "alight", ob: o.id, e: "deck_end", et: "bridge_deck", seat: A.seat, how: "step", t0, tA: t0, tB: t0 + dur, tC: t0, D: null, own: false, side: 0 });
        }
      }
      HOOKS.onMount("e045c_bridge", { pre: (S) => { try { preAlight(S); } catch (e) { /* keep safe */ } } });
    }
  }
