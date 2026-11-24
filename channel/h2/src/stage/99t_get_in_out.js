
  // ================================================================ GET IN / GET OUT of a car, van or truck (2026-11-24, owner on H2-E018 27:58:
  // "the schoolboy and a dead one suddenly appear — why does the engine so often forget people or make them pop in?"). Only the combine
  // (`climb_cab`) and the two-wheelers (`mount` / `dismount`) had a way on and off; for a 3-D car / van / truck the plans hid the rider
  // and SHOWED a second copy of him standing on the road (leo → leo_g, jess → jess_g): he popped out of thin air beside the cab.
  // Additive (new keys, any motion level; the vehicle must be a 3-D one: motion ≥ 24, army_truck ≥ 30):
  //   { t, get_out: true | { vehicle?, seat?, dur? (0.7), side? (1 | -1; default the side nearer the camera), to?: [x, y], face? (1 | -1: facing while he climbs down) } }
  //     · on a RIDER of that vehicle: his ride ends at t, he leaves the seat through the door and steps / hops down to the ground beside
  //       it (`to` = where he lands, default the door's foot), then stands there as any actor;
  //     · on a GROUND actor (a twin key for the same person, e.g. leo_g while leo rides): he appears at t ON THE SEAT and climbs down the
  //       same way, and the rider of that seat with the same base name is hidden at t — the old two-copy plans read right with one step.
  //   { t, get_in: { vehicle, seat? ("driver"), dur? (0.7) } } — from the door's foot (walk him there first) up onto the seat; he rides
  //     from t + dur (ride / seat / rideOn written unless he already rides something).
  // A cab higher than ≈ 0.45 m hops down / climbs up (gait jump / climb); a car seat steps out (walk). Guide: guide/vehicles.md "Get in / out".
  {
    const hidT = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const kindT = (o) => (o.type === "tractor" ? "tractor" : o.kind || "van");
    const seatQ = (vo, seat) => { const K = V24 && V24.KIND && V24.KIND[kindT(vo)]; if (!K) return null; const seats = K.seatsOf ? K.seatsOf(vo) : K.seats; return { K, q: (seats && (seats[seat] || seats.driver)) || [0, 30, 0] }; };
    function seatPtT(vo, seat, t) { const s = seatQ(vo, seat); return s ? V24.pose(vo, t).spt(s.q) : null; }
    function doorPtT(vo, seat, t, side) {
      const s = seatQ(vo, seat); if (!s) return null;
      const P = V24.pose(vo, t), w = (s.K.halfW || (s.K.W || 120) / 2) + 16, a = P.spt([s.q[0], 0, w]), b = P.spt([s.q[0], 0, -w]);
      return side === 1 ? a : side === -1 ? b : a[1] >= b[1] ? a : b; // the side nearer the camera
    }
    const clipRide = (B, t0) => { const w = Array.isArray(B.rideOn) && B.rideOn.length ? B.rideOn : [[-1e9, 1e9]]; B.rideOn = w.map(([a, b]) => [a, Math.min(b, t0)]).filter(([a, b]) => b > a); if (!B.rideOn.length) B.rideOn = [[-1e9, t0]]; };
    function preGetInOut(S) {
      if (!V24) return;
      for (const A of S.list || []) {
        if (!A || !Array.isArray(A.do)) continue; let ch = false;
        for (const st of A.do.slice()) {
          if (!st || st._gio || !(st.get_out || st.get_in)) continue; hidT(st, "_gio", true);
          const K = st.get_out || st.get_in, k = typeof K === "object" ? K : {}, vid = k.vehicle || A.ride;
          const ob = (S.objs || []).find((x) => x.o && x.o.id === vid), vo = ob && ob.o; if (!vo || !V24.isMesh(vo)) continue;
          const t0 = st.t ?? 0, du = k.dur ?? 0.7, seat = k.seat || (A.ride === vid ? A.seat : null) || "driver";
          const sp = seatPtT(vo, seat, t0), dp = Array.isArray(k.to) ? k.to : doorPtT(vo, seat, t0, k.side); if (!sp || !dp) continue;
          const sq = seatQ(vo, seat), high = sq && sq.q[1] > 40, add = (q) => { hidT(q, "_gio", true); A.do.push(q); ch = true; };
          if (st.get_out) {
            if (A.ride === vid) clipRide(A, t0);
            else { // a ground twin: appears on the seat, the rider of that seat (same base name) goes
              add({ t: t0, show: true });
              const base = String(A.who || "").split("@")[0];
              for (const B of S.list) if (B !== A && B.ride === vid && String(B.who || "").split("@")[0] === base) { clipRide(B, t0); if (Array.isArray(B.do)) { const h = { t: t0, hide: true }; hidT(h, "_gio", true); B.do.push(h); B.do.sort((a, b) => (a.t ?? 0) - (b.t ?? 0)); } }
            }
            if (!Number.isFinite(A.x) || !Number.isFinite(A.y)) { A.x = sp[0]; A.y = sp[1]; }
            add({ t: t0, go: { to: sp, dur: 0.001 } });
            add({ t: t0, z: Math.max(dp[1], sp[1]) + 6 });
            add({ t: t0 + 0.02, go: { to: dp, gait: high ? "jump" : "walk", dur: du, ...(k.face ? { face: k.face } : {}) } });
            add({ t: t0 + 0.04 + du, z: null });
          } else {
            add({ t: t0, z: Math.max(dp[1], sp[1]) + 6 });
            add({ t: t0, go: { to: sp, gait: high ? "climb" : "walk", dur: du } });
            add({ t: t0 + du + 0.02, z: null });
            if (!A.ride) { A.ride = vid; A.seat = seat; A.rideOn = [[t0 + du, 1e9]]; }
          }
        }
        if (ch) A.do.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
      }
    }
    HOOKS.onMount("get_in_out", { pre: preGetInOut });
  }
