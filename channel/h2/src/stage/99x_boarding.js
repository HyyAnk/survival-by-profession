
  // ================================================================ BOARDING pass (2026-11-24, no motion level — additive: new steps / keys only;
  // guide pipeline/h2/guide/boarding.md). Getting ON and OFF every kind of vehicle with ONE model: entry points per vehicle kind (in its own frame —
  // the 3-D frame of a motion-24 vehicle, the side-view frame of a 2-D one, the car / door frame of a train), the door / ramp / hatch animated on
  // screen by the step, and the rider in exactly ONE place at every frame (the ride ↔ ground handover happens at the threshold, never a second copy).
  //   actor step { t, board: { vehicle, entry?, seat?, how?, by?, help?, side?, close?, gait?, dur? } }
  //   actor step { t, alight: { vehicle, entry?, to?, how?, by?, help?, side?, close?, gait?, dur? } }
  //     t = the moment he sets off (board: from where he stands, he walks / runs to the entry's foot first; alight: the door starts to open).
  //   vehicle keys (crowds): `boarding: [{ t, actors: [..], entry?, seats?, gap?, last?: { how, by? } }]` (a queue at one door, in order),
  //     `alighting: [{ t, actors, entry?, gap?, how?, to?: [[x, y] …] }]` (a group / passengers spilling out of a crash), `pile: { t, actors,
  //     entry?, arms? }` (the dead charge the door that just shut and bang on it; arms through a car window with `arms: true`).
  // The old `get_in` / `get_out` keep their drawing (99t_get_in_out.js); a get_in / get_out carrying `entry` or `how` runs through this model.
  // Hooks: mount pre "boarding" (registered last → runs FIRST: its steps become ordinary go / z / ground / pose / haul / hide / show steps that every
  // later pass reads), OBJ `bd_airstair` / `bd_bridge` / `bd_ladder` / `bd_slide` / `bd_hoist` / `__bd_leaf` (doors the old drawing lacks), the
  // gate `H2Stage.BOARD.check(S, dur)` (pipeline/h2/board-check.mjs) and `H2Stage.BOARD.events(S)` (foley).
  {
    const hidB = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const objB = (S, id) => (S.objs || []).find((x) => x.o && x.o.id === id);
    const kindB = (o) => (o.type === "tractor" ? "tractor" : o.kind || "van");
    const famB = (ob) => {
      const o = ob && ob.o; if (!o) return null;
      if (o.type === "vehicle" || o.type === "tractor") { if (V24 && V24.isMesh(o)) { const K = V24.KIND[kindB(o)]; return K && K.twoW ? "tw" : "v24"; } return "veh2"; }
      if (o.type === "train") return "train"; if (o.type === "boat") return "boat"; return null;
    };
    const keyB = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : Array.isArray(k) ? keyAt(k, t, d0) : d0);
    const STEPPY = /^(board|alight|get_in|get_out|mount|dismount|climb_cab|climb_aboard|ashore|haul|haul_aboard|show|hide|emerge|surface|climb_out|fast_rope|abseil|rope)$/;

    // ---------------------------------------------------------------- 1. entry points per kind
    // 3-D kinds (motion 24): local [x along the body (+ = nose), y up from the ground, z across] — entries name x, the sill height y, the door part
    //   they open (`part`: "cab" | "side" | "rear" = the van / humvee `door` / `doors[]`; "back" = the car's rear door leaf this pass draws), the seats
    //   behind them and `end` (−1 = at the tail, +1 = at the nose: the foot is beyond the end, not beside the body).
    // 2-D kinds: local [x, y] of the side view (y up = negative), `key` the vehicle key that opens it (`door`, `ramp`).
    // type: door | slide | fold | ramp | tailgate | bed | roof | hatch | skid | airstair | bridge | ladder | overwing | window | step | gap | train
    const E24 = {
      car: (K) => sedanE(K), saloon: (K) => sedanE(K), police_car: (K) => sedanE(K),
      pickup: () => ({ front: { type: "door", x: 44, y: 24, part: "cab", leaf: [12, 68, 18, 72], seats: ["driver", "passenger"] }, bed: { type: "bed", x: -100, y: 74, seats: ["bed", "bed2"], stand: true },
        tailgate: { type: "tailgate", x: -152, y: 60, end: -1, seats: ["bed", "bed2"], stand: true }, roof: { type: "roof", x: 30, y: 112, seats: ["roof"], stand: true } }),
      van: () => ({ front: { type: "door", x: 96, y: 30, part: "cab", seats: ["driver", "passenger"] }, side: { type: "slide", x: 25, y: 22, part: "side", seats: ["cargo", "cargo2"] },
        rear: { type: "door", x: -152, y: 24, end: -1, part: "rear", seats: ["cargo", "cargo2"] }, roof: { type: "roof", x: 0, y: 142, seats: ["roof"], stand: true } }),
      box_truck: () => ({ front: { type: "door", x: 168, y: 40, part: "cab", leaf: [134, 211, 34, 96], high: true, seats: ["driver", "passenger"] }, rear: { type: "tailgate", x: -225, y: 40, end: -1, seats: ["cargo", "cargo2"] }, roof: { type: "roof", x: -40, y: 204, seats: ["roof"], stand: true } }),
      lorry: () => ({ front: { type: "door", x: 230, y: 44, part: "cab", leaf: [196, 286, 38, 112], high: true, seats: ["driver", "passenger"] }, rear: { type: "tailgate", x: -300, y: 42, end: -1, seats: ["cargo", "cargo2"] }, roof: { type: "roof", x: -60, y: 226, seats: ["roof"], stand: true } }),
      army_truck: () => ({ front: { type: "door", x: 150, y: 40, part: "cab", leaf: [118, 176, 34, 104], high: true, seats: ["driver", "passenger"] }, tailgate: { type: "tailgate", x: -214, y: 72, end: -1, seats: ["back", "back2", "back3", "back4"] }, roof: { type: "roof", x: 150, y: 152, seats: ["cab_roof"], stand: true } }),
      humvee: () => ({ front: { type: "door", x: 34, y: 24, part: "cab", seats: ["driver", "passenger"] }, back: { type: "door", x: -30, y: 24, part: "rear", seats: ["back", "back2"] }, hatch: { type: "hatch", x: -10, y: 96, seats: ["hatch", "ring"], stand: true } }),
      tractor: () => ({ step: { type: "step", x: -50, y: 48, high: true, seats: ["driver"] }, back: { type: "step", x: -112, y: 26, end: -1, seats: ["back", "back2"], stand: true } }),
      cattle_trailer: () => ({ rear: { type: "ramp", x: -182, y: 30, end: -1, seats: ["in1", "in2"], stand: true } }),
    };
    function sedanE(K) {
      const d = K.seats.driver, b = K.seats.back || d, rf = (K.points && K.points.roof) || [0, 82, 0], win = (K.points && K.points.window) || [d[0], 62, 0];
      return { front: { type: "door", x: d[0] + 4, y: 18, part: "door", seats: ["driver", "passenger"], car: true }, back: { type: "door", x: b[0] - 2, y: 18, part: "back", seats: ["back", "back2"], car: true, leafB: true },
        window: { type: "window", x: d[0], y: win[1] - 10, seats: ["driver", "passenger", "back", "back2"], car: true }, roof: { type: "roof", x: rf[0], y: rf[1], seats: ["roof"], stand: true } };
    }
    // extra seats the entries lead to (riders seat on them like any seat; nobody used these names before → nothing old changes)
    const SEATS24 = { car: { roof: [0, 84, 0] }, saloon: { roof: [0, 80, 0] }, police_car: { roof: [0, 84, 0] }, van: { cargo: [10, 24, -22], cargo2: [-70, 24, 22], roof: [0, 142, 0] },
      pickup: { roof: [30, 112, 0] }, box_truck: { cargo: [-60, 42, -24], cargo2: [-150, 42, 24], roof: [-40, 204, 0] }, lorry: { cargo: [-80, 44, -24], cargo2: [-200, 44, 24], roof: [-60, 226, 0] },
      army_truck: { cab_roof: [150, 152, 0] } };
    const SEATPOSE24 = { cargo: "sit_floor", cargo2: "sit_floor", roof: "crouch", cab_roof: "crouch" };
    let seatsAdded = false;
    function addSeats24() {
      if (seatsAdded || !V24) return; seatsAdded = true;
      for (const [k, add] of Object.entries(SEATS24)) {
        const K = V24.KIND[k]; if (!K) continue;
        for (const [s, q] of Object.entries(add)) if (!K.seats[s]) K.seats[s] = q;
        K.seatPose = K.seatPose || {}; for (const s of Object.keys(add)) if (SEATPOSE24[s] && !K.seatPose[s]) K.seatPose[s] = SEATPOSE24[s];
        K.front = K.front || []; for (const s of Object.keys(add)) if (/roof/.test(s) && !K.front.includes(s)) K.front.push(s); // on top: drawn in front
      }
    }
    addSeats24(); // at load: the same seats for every shot, whatever mounts first
    const E2 = {
      bus: { door: { type: "fold", x: 106, y: -24, key: "door" }, roof: { type: "roof", x: -190, y: -158, seats: ["roof", "roof2"], stand: true } },
      school_bus: { door: { type: "fold", x: 203, y: -34, key: "door" }, rear: { type: "door", x: -346, y: -48, end: -1, seats: ["rear"] }, roof: { type: "roof", x: -300, y: -185, seats: ["roof", "roof2"], stand: true } },
      minibus: { door: { type: "slide", x: 66, y: -24, key: "door" } },
      ambulance: { front: { type: "door", x: 90, y: -22, key: "door", seats: ["driver"] }, rear: { type: "door", x: -160, y: -22, end: -1, seats: ["back"] } },
      riot_van: { front: { type: "door", x: 90, y: -22, key: "door", seats: ["driver"] }, rear: { type: "door", x: -160, y: -22, end: -1, seats: ["back"] } },
      air_ambulance: { door: { type: "slide", x: 23, y: -44, key: "door", rotor: true, seats: ["door", "door2", "stretcher", "pilot", "copilot"] }, skid: { type: "skid", x: 64, y: -4, rotor: true, seats: ["sill"], stand: true } },
      utility_heli: { door: { type: "slide", x: 19, y: -48, key: "door", rotor: true, seats: ["cabin1", "cabin2", "cabin3", "door", "door2", "pilot", "copilot"] }, skid: { type: "skid", x: 74, y: -4, rotor: true, seats: ["sill", "sill2"], stand: true } },
      transport_heli: { ramp: { type: "ramp", x: -470, y: 0, key: "ramp", rotor: true, end: -1, seats: ["cabin1", "cabin2", "cabin3", "cabin4", "ramp", "ramp2"] }, door: { type: "door", x: 210, y: -46, key: "door", rotor: true, seats: ["door", "pilot", "copilot"] } },
      heli: { door: { type: "door", x: 10, y: -10, rotor: true } },
      jet: { front: { type: "airstair", x: 760, y: -160, seats: ["inside", "cockpit"] }, bridge: { type: "bridge", x: 760, y: -160, seats: ["inside", "cockpit"] }, overwing: { type: "overwing", x: 60, y: -150, seats: ["inside"] },
        rear: { type: "airstair", x: -560, y: -160, seats: ["inside"] }, slide: { type: "slide_chute", x: 760, y: -160, seats: ["inside"] }, slide_rear: { type: "slide_chute", x: -560, y: -160, seats: ["inside"] } },
      fighter: { ladder: { type: "ladder", x: 300, y: -120 } },
      apc: { rear: { type: "door", x: -168, y: -30, end: -1, seats: ["back"] }, hatch: { type: "hatch", x: -46, y: -121, seats: ["hatch", "roof"], stand: true } },
      tank: { hatch: { type: "hatch", x: -40, y: -99, seats: ["hatch", "hatch2", "deck", "deck2", "deck3"], stand: true }, front: { type: "step", x: 182, y: -82, end: 1, seats: ["glacis", "driver"], stand: true } },
      army_truck: { front: { type: "door", x: 150, y: -40, seats: ["driver"] }, tailgate: { type: "tailgate", x: -215, y: -60, end: -1, seats: ["back", "back2"] } },
      fire_engine: { front: { type: "door", x: 172, y: -40, seats: ["driver"] } },
      humvee: { front: { type: "door", x: 30, y: -24, seats: ["driver", "passenger"] }, back: { type: "door", x: -30, y: -24, seats: ["back", "back2"] } },
    };
    const ROTOR = new Set(["air_ambulance", "utility_heli", "transport_heli", "heli"]);
    // a train: every car door `car:N:W` (car N from 1, W = 0 | 1 leaf pair), `gap:N` (between car N and N+1), `roof:N`; seats behind a door:
    // "door" (standing in the doorway, as before) or "inside" (gone in: hidden while riding)

    // the entries of one vehicle object: { name: spec } (resolved, with defaults from its seats when the kind has no table)
    function entriesOf(ob) {
      const o = ob.o, fam = famB(ob), k = kindB(o);
      if (ob._bdE) return ob._bdE;
      let E = {};
      if (fam === "v24") {
        const K = V24.KIND[k], f = E24[k];
        if (f) E = f(K);
        else { const s = K.seats || {}, d = s.driver || [0, 30, 0]; E = { front: { type: "door", x: d[0], y: Math.max(10, d[1] - 8), seats: Object.keys(s) } }; }
      } else if (fam === "veh2") {
        E = E2[k] ? JSON.parse(JSON.stringify(E2[k])) : null;
        if (!E) { const M = VEH[k] || VEH.van, s = (M && M.seats) || {}, d = s.driver || Object.values(s)[0] || [0, -40]; E = { door: { type: "door", x: d[0], y: Math.min(-10, d[1] + 30), key: M && M.doorRect ? "door" : null } }; }
        const crew = (s) => (/^(driver|pilot|copilot|cockpit)$/.test(s) ? 1 : 0);
        for (const e of Object.values(E)) if (!e.seats) { const M = VEH[k] || VEH.van; e.seats = Object.keys((M && M.seats) || {}).filter((s) => !/^roof|^hatch|^rope/.test(s)).sort((a, b) => crew(a) - crew(b)); }
      } else if (fam === "train") {
        const T = ob.E; E = {};
        (T.cars || []).forEach((c, ci) => { (c.doors || []).forEach((cx, w) => { E[`car:${ci + 1}:${w}`] = { type: "train", x: cx, y: TR_FLOOR, car: ci + 1, w, seats: ["inside", "door"] }; });
          E[`roof:${ci + 1}`] = { type: "roof", x: (c.xa + c.xb) / 2, y: TR_TOP, seats: [`roof:${ci + 1}`], stand: true };
          if (ci < T.cars.length - 1) E[`gap:${ci + 1}`] = { type: "gap", x: (c.xb + T.cars[ci + 1].xa) / 2, y: TR_FLOOR + 6, seats: [`gap:${ci + 1}`, "inside"], stand: true }; });
        const first = Object.keys(E).find((n) => /^car:/.test(n)); if (first) E.door = E[first];
      }
      for (const [n, e] of Object.entries(E)) e.name = n;
      return (ob._bdE = E);
    }
    // the entry a step uses: named, else the one whose seats hold the seat, else the first
    function pickEntry(ob, name, seat) {
      const E = entriesOf(ob);
      if (name && E[name]) return E[name];
      if (name && /^car:\d+$/.test(name) && E[name + ":0"]) return E[name + ":0"];
      if (seat) { const e = Object.values(E).find((x) => (x.seats || []).includes(seat) && x.type !== "window" && x.type !== "roof"); if (e) return e; const r = Object.values(E).find((x) => (x.seats || []).includes(seat)); if (r) return r; }
      return Object.values(E)[0] || null;
    }

    // a train's new seats: `roof:N` (standing / crouching on car N's roof, in front) and `gap:N` (on the coupling between car N and N + 1);
    // every other seat is the old trainSeat (side view only — a perspective / front-view train keeps its own seats)
    {
      const ts0 = trainSeat;
      trainSeat = function (T, o, seat, t, S) {
        const m = /^(roof|gap):(\d+)$/.exec(String(seat || ""));
        if (!m || T.persp || T.front || !T.cars) return ts0(T, o, seat, t, S);
        const [x, y, s] = trainAt(o, t, S), f = o.face || 1, z = o.z ?? y, ci = clamp(+m[2] - 1, 0, T.cars.length - 1), c = T.cars[ci];
        if (m[1] === "roof") return { x: x + f * ((c.xa + c.xb) / 2) * s, y: y + TR_TOP * s, s, face: f, z: z + 1, pose: "crouch" };
        const n = T.cars[Math.min(ci + 1, T.cars.length - 1)], gx = (c.xb + n.xa) / 2;
        return { x: x + f * gx * s, y: y + (TR_FLOOR + 6) * s, s, face: f, z: z + 1, pose: "hang_grip" };
      };
    }
    // ---------------------------------------------------------------- 2. points on a vehicle at time t → [x, y, s (px per unit), z (draw depth)]
    function sideOf(ob, e, want, t) {
      if (e.end) return 0;
      if (want === 1 || want === "right") return 1; if (want === -1 || want === "left") return -1;
      const o = ob.o, P = V24.pose(o, t), K = V24.KIND[kindB(o)], w = (K.halfW || 50) + 18, a = P.spt([e.x, 0, w]), b = P.spt([e.x, 0, -w]);
      const near = a[1] >= b[1] ? 1 : -1; return want === "far" ? -near : near;
    }
    function ptV24(o, q, t) { const P = V24.pose(o, t), w = V24.kit.TPt(P.T, q), p = V24.kit.PJ(P.C, w); return [p[0], p[1], (P.kS * P.C.F) / Math.max(P.C.dmin, w[2]), P.z]; }
    function ptV2(S, o, q, t) { const [tx, ty] = tractorAt(o, t), s = o.s || scaleAt(S.plate, ty, M13() ? tx : undefined), f = o.face || 1; return [tx + f * q[0] * s, ty + q[1] * s, s, o.z ?? ty]; }
    function ptTrain(S, ob, q, t) { const o = ob.o, [x, y, s] = trainAt(o, t, S), f = ob.E && ob.E.front ? 1 : o.face || 1; return [x + f * q[0] * s, y + q[1] * s, s, o.z ?? y]; }
    // the four points of an entry: foot (on the ground outside), sill (the threshold), inner (the floor point under the seat), seat (the rider's seat)
    function geo(S, ob, e, seat, t, side) {
      const o = ob.o, fam = famB(ob);
      if (fam === "v24") {
        const K = V24.KIND[kindB(o)], hw = K.halfW || 50, sd = side ?? sideOf(ob, e, null, t), seats = K.seatsOf ? K.seatsOf(o) : K.seats, sq = seats[seat] || seats.driver || [0, 30, 0];
        const standS = standSeat(ob, seat);
        let foot, sill;
        if (e.end) { const xe = e.end < 0 ? K.foot[0] : K.foot[1]; foot = [xe + e.end * 34, 0, 0]; sill = [xe - e.end * 6, e.y, 0]; }
        else { foot = [e.x, 0, sd * (hw + 20)]; sill = [e.x, e.y, sd * (hw - 2)]; }
        if (e.type === "window") foot = [e.x, 0, sd * (hw + 26)];
        const inner = standS ? sq : [sq[0], Math.min(sq[1], e.type === "window" ? sq[1] : e.y) - (e.car ? 4 : 0), sq[2]];
        const P = (q) => ptV24(o, q, t);
        return { foot: P(foot), sill: P(sill), inner: P(standS ? sq : [inner[0], e.car ? Math.max(4, sq[1] - 18) : e.y, inner[2]]), seat: P([sq[0] + 0, sq[1], sq[2]]), sit: !standS, side: sd, zV: V24.pose(o, t).z, hS: e.y };
      }
      if (fam === "veh2") {
        const M = VEH[kindB(o)] || VEH.van, seats = M.seats || {}, sq = (M.seatFor && M.seatFor(o, seat, t)) || seats[seat] || seats.driver || [e.x, e.y - 30];
        const standS = standSeat(ob, seat);
        let foot = e.end ? [e.x + e.end * 40, 0] : [e.x, 0], sill = [e.x, e.y];
        if (e.type === "ramp" && M.seatFor) { foot = [e.x, 0]; sill = M.seatFor(o, "ramp", t) || [e.x + 40, -20]; }
        const P = (q) => ptV2(S, o, q, t), fp = P(foot);
        fp[1] += 5 * fp[2]; // just in front of the body's near side
        const X = e._stair || e._ladder; if (X) { fp[0] = X.x0; fp[1] = X.y0 + 3 * fp[2]; } // up the drawn stairs / ladder from its foot
        if (e._bridge) { fp[0] = e._bridge.x1; fp[1] = e._bridge.y; } // along the jet bridge from its far end (at the door's floor)
        const inner = standS ? sq : [sq[0], e.y];
        return { foot: fp, sill: P(sill), inner: P(inner), seat: P(sq), sit: !standS, side: 1, zV: o.z ?? fp[1] - 5 * fp[2], hS: -e.y };
      }
      if (fam === "train") {
        const fp = ptTrain(S, ob, [e.x, 0], t); fp[1] += 4 * fp[2];
        const sl = ptTrain(S, ob, [e.x, e.y], t), inn = ptTrain(S, ob, [e.x + (seat === "door" ? 0 : 12), e.y], t);
        let seatP = inn; if (seat === "door" || seat === "cab" || seat === "rear_cab" || /^(roof|gap):\d+$/.test(String(seat))) { try { const p = trainSeat(ob.E, o, seat, t, S); seatP = [p.x, p.y, p.s, p.z]; } catch (er) { /* the first door */ } }
        const onTop = /^(roof|gap):\d+$/.test(String(seat));
        return { foot: fp, sill: onTop ? seatP : sl, inner: onTop ? seatP : inn, seat: seatP, sit: false, side: 1, zV: o.z ?? ptTrain(S, ob, [0, 0], t)[1], hS: -e.y, top: onTop };
      }
      return null;
    }
    // the speed of the vehicle near an entry (figures per second)
    function speedAt(S, ob, e, t) {
      try { const a = geo(S, ob, e, (e.seats || [])[0], t - 0.08), b = geo(S, ob, e, (e.seats || [])[0], t + 0.08); if (!a || !b) return 0; return Math.hypot(b.foot[0] - a.foot[0], b.foot[1] - a.foot[1]) / 0.16 / Math.max(0.05, 100 * a.foot[2]); } catch (er) { return 0; }
    }
    const rotorOn = (o, t) => { try { return typeof spinAt === "function" ? spinAt(o, t).v > 0.25 : !!o.spin; } catch (er) { return false; } };

    // ---------------------------------------------------------------- 3. doors: one key per entry, written only when the plan has not
    const DOOR_OPEN = 0.35, DOOR_SHUT = 0.3;
    function doorTarget(ob, e) {
      const o = ob.o, fam = famB(ob);
      if (fam === "v24") { if (e.part === "door" || e.leaf) return { kind: "door" }; if (e.part === "back") return { kind: "back" }; if (e.part) return { kind: "part", part: e.part }; return null; }
      if (fam === "veh2") return e.key ? { kind: e.key } : null;
      if (fam === "train") return e.type === "train" ? { kind: "train", car: e.car, w: e.w } : null;
      return null;
    }
    // planner-written? then leave it (the gate reads it)
    function plannerOwns(ob, D) {
      const o = ob.o;
      if (!D) return true;
      if (D.kind === "door") return o.door != null && !o.door._bd;
      if (D.kind === "ramp") return o.ramp != null && !o.ramp._bd;
      if (D.kind === "back") return o.door_back != null && !o.door_back._bd;
      if (D.kind === "part") return (o.doors || []).some((d) => d && (d.part || "cab") === D.part && !d._bd) || (o.door != null && !o.door._bd && ((typeof o.door === "object" && !Array.isArray(o.door) ? o.door.part || "cab" : "cab") === D.part));
      if (D.kind === "train") { const L = (ob.E && ob.E.doorList) || []; const d = L.find((x) => x.c && x.c.k === D.car - 1 && x.w === D.w); return !d || (d._bd ? false : d.open && d.open.length && !(d.open.length === 1 && d.open[0][0] === 0 && d.open[0][1] === 1)); }
      return true;
    }
    function doorValue(ob, D, t) {
      const o = ob.o;
      if (!D) return 1;
      if (D.kind === "door") { const d = o.door; return d == null ? 0 : Array.isArray(d) || typeof d === "number" ? clamp(keyB(d, t, 0), 0, 1) : clamp(objDoor(d, t), 0, 1); }
      if (D.kind === "back") return clamp(keyB(o.door_back, t, 0), 0, 1);
      if (D.kind === "ramp") { const r = o.ramp; return r == null ? 0 : Array.isArray(r) || typeof r === "number" ? clamp(keyB(r, t, 0), 0, 1) : clamp(objDoor({ dur: 1.6, ...r }, t), 0, 1); }
      if (D.kind === "part") { let v = 0; for (const d of [o.door, ...(o.doors || [])]) { if (!d) continue; const p = (typeof d === "object" && !Array.isArray(d) && d.part) || "cab"; if (p !== D.part) continue; v = Math.max(v, Array.isArray(d) || typeof d === "number" ? keyB(d, t, 0) : objDoor(d, t)); } return clamp(v, 0, 1); }
      if (D.kind === "train") { const L = (ob.E && ob.E.doorList) || []; const d = L.find((x) => x.c && x.c.k === D.car - 1 && x.w === D.w); return d ? clamp(keyAt(d.open, t, 0), 0, 1) : 0; }
      return 1;
    }
    function objDoor(d, t) { const a = d.at ?? 0, du = d.dur ?? 0.45, op = d.open ?? 1; let v = op * EASE.out(clamp((t - a) / du, 0, 1)); if (d.close != null) v *= 1 - EASE.in(clamp((t - d.close) / du, 0, 1)); return v; }
    // the open intervals asked by the steps, merged (two boarders 1 s apart = one opening) → key frames
    function writeDoors(S, plans) {
      const by = new Map();
      for (const p of plans) { if (!p.D || p.own) continue; const k = p.ob.o.id + "|" + JSON.stringify(p.D); if (!by.has(k)) by.set(k, { ob: p.ob, D: p.D, iv: [] }); by.get(k).iv.push(p.door); }
      for (const { ob, D, iv } of by.values()) {
        // one opening per run of passes less than 0.9 s apart (a queue keeps it open; `close: null` = it stays open)
        iv.sort((a, b) => a.open - b.open);
        const M = [];
        for (const v of iv) { const L = M[M.length - 1]; if (L && (L.close == null || v.open <= L.close + 0.9)) { L.close = v.close == null ? null : Math.max(L.close ?? -1e9, v.close); L.last = v; } else M.push({ ...v, last: v }); }
        for (const m of M) if (m.close != null) { m.slam = m.last.slam; }
        const K = [[-1, 0]];
        for (const m of M) { const od = m.od ?? DOOR_OPEN, cd = D.kind === "ramp" ? 1.6 : m.slam ? 0.12 : DOOR_SHUT; K.push([m.open, 0], [m.open + od, 1]); if (m.close != null) K.push([m.close, 1], [m.close + cd, 0]); }
        K.sort((a, b) => a[0] - b[0]); hidB(K, "_bd", true);
        const o = ob.o;
        if (D.kind === "door") o.door = K;
        else if (D.kind === "back") o.door_back = K;
        else if (D.kind === "ramp") o.ramp = K;
        else if (D.kind === "part") o.doors = (o.doors || []).concat(M.map((m) => { const d = { part: D.part, at: m.open, dur: m.od ?? DOOR_OPEN, ...(m.close != null ? { close: m.close } : {}) }; hidB(d, "_bd", true); return d; }));
        else if (D.kind === "train") { const L = (ob.E && ob.E.doorList) || []; const d = L.find((x) => x.c && x.c.k === D.car - 1 && x.w === D.w); if (d) { d.open = K; hidB(d, "_bd", true); } else (S._bdwarn ||= []).push(`${o.id}: car ${D.car} door ${D.w} is not in the train's \`doors\` list — it cannot open on screen (add { car: ${D.car}, door: ${D.w} })`); }
        const fam = famB(ob), vk = kindB(o);
        for (const m of M) {
          const base = { door: D.kind === "part" ? D.part : D.kind, et: m.et, ob: o.id, vk, fam, e: m.e, x: m.x, y: m.y, s: m.s };
          (S._bdEv ||= []).push({ t: m.open, kind: "open", ...base });
          if (m.close != null) S._bdEv.push({ t: m.close + (D.kind === "ramp" ? 1.4 : m.slam ? 0.1 : DOOR_SHUT - 0.05), kind: m.slam ? "slam" : "close", ...base });
        }
      }
    }

    // ---------------------------------------------------------------- 4. where an actor is at time t (the plan so far)
    function hereB(S, A, t) {
      try { const st = actorState(A, t, S.plate); if (Number.isFinite(st.x) && Number.isFinite(st.y)) return { x: st.x, y: st.y, s: st.sNow, hidden: st.hidden, ground: st.ground }; } catch (er) { /* none */ }
      return Number.isFinite(A.x) ? { x: A.x, y: A.y, s: 1, hidden: !!A.hidden } : null;
    }
    const ridingAt = (A, vid, t) => A.ride === vid && (!Array.isArray(A.rideOn) ? true : A.rideOn.some(([a, b]) => t >= a && t < b));
    function addRide(S, A, vid, seat, t0) {
      if (A.ride && A.ride !== vid) { (S._bdwarn ||= []).push(`${A.key}: rides "${A.ride}" already — one actor rides one vehicle per shot (use a second key)`); return false; }
      if (!A.ride) { A.ride = vid; A.seat = seat; A.rideOn = [[t0, 1e9]]; return true; }
      if (!Array.isArray(A.rideOn)) { (S._bdwarn ||= []).push(`${A.key}: already rides "${vid}" the whole shot — board skipped`); return false; }
      A.rideOn = A.rideOn.concat([[t0, 1e9]]).sort((a, b) => a[0] - b[0]); if (seat && A.seat !== seat) { if (A._bdSeats) A._bdSeats.push([t0, seat]); else hidB(A, "_bdSeats", [[t0, seat]]); A.seat = A.seat || seat; }
      return true;
    }
    function endRide(A, t1) { if (!Array.isArray(A.rideOn)) A.rideOn = [[-1e9, t1]]; else A.rideOn = A.rideOn.map(([a, b]) => (t1 >= a && t1 < b ? [a, t1] : [a, b])).filter(([a, b]) => b > a); if (!A.rideOn.length) A.rideOn = [[-1e9, -1e9 + 1]]; }
    let GID = 0;
    function sizeGround(S, px) { const st = S.shot.stage || (S.shot.stage = {}), id = `bd:${++GID}`; st.grounds = (st.grounds || []).concat([{ id, only: true, ground: [[0, px], [2000, px]] }]); STAGE_GROUNDS = st.grounds; return id; }

    // ---------------------------------------------------------------- 5. one board / alight → ordinary steps
    const HOWS = ["walk", "step", "climb", "duck", "dive", "moving", "pulled", "jump", "hop", "slide", "roll", "dragged", "helped", "slow", "hoist", "spill", "crawl"];
    function autoHow(S, A, ob, e, board, t) {
      const fam = famB(ob), h = Math.abs(fam === "v24" ? e.y : -(e.y || 0)), hurt = legHurt(S, A);
      if (e.type === "slide_chute") return "slide";
      if (e.type === "window") return "dive";
      if (e.type === "ladder" || e.type === "hatch" || e.type === "roof") return "climb";
      if (fam === "veh2" && e.rotor && rotorOn(ob.o, t) && board) return "duck";
      if (hurt === "bad") return "helped";
      if (e.type === "airstair" || e.type === "bridge" || e.type === "ramp") return "walk";
      if (h >= 60 || e.high) return board ? "climb" : h >= 90 ? "climb" : "hop";
      if (h >= 30) return board ? "step" : "hop";
      return e.car ? "step" : "walk";
    }
    function legHurt(S, A) { try { if (typeof INJ47 === "undefined" || !INJ47) return null; const L = INJ47.list(S, A) || []; const l = L.filter((x) => x.part === "leg"); return l.some((x) => x.sev === "bad") ? "bad" : l.length ? "light" : null; } catch (er) { return null; } }
    function freeSeat(S, ob, e, t, taken) {
      const occ = new Set((S.list || []).filter((B) => B.ride === ob.o.id && (B.rideOn ? B.rideOn.some(([a, b]) => b > t) : true)).map((B) => B.seat || "driver"));
      for (const s of e.seats || []) if (s === "inside" || (!occ.has(s) && !taken.has(s))) return s; // "inside" holds any number
      return (e.seats || [])[0] || "driver";
    }
    const climbDur = (how, e, h) => ({ walk: 0.4, step: 0.5, climb: e.type === "hatch" || e.type === "ladder" || e.type === "roof" ? 1.1 : 0.85, duck: 0.5, dive: 0.32, moving: 0.45, pulled: 0.9, jump: 0.42, helped: 1.3, slow: 1.0, hoist: 0.6, crawl: 0.9, hop: 0.45, slide: 0.5, roll: 0.45, dragged: 0.9, spill: 0.9 }[how] ?? 0.5) * (h > 120 && (how === "climb" || how === "helped") ? 1.4 : 1);
    // gait speeds in figure heights per second (the engine's SPEED is raw px / s: too slow for a big figure, too fast for a far one)
    const SPF = { walk: 0.85, run: 2.6, limp: 0.6, sneak: 0.7, st_lowrun: 1.9, crawl: 0.35, shamble: 0.6, sprint: 3.2 };
    const pxSpeed = (gait, s) => Math.max(SPEED[gait] || 95, (SPF[gait] ?? 0.85) * 100 * (s || 1));
    function addSteps(A, list) { for (const q of list) hidB(q, "_bd", true); A.do = (A.do || []).concat(list); A.do.sort((a, b) => (a.t ?? 0) - (b.t ?? 0)); }

    // who opens a door by hand (a hinged car / cab door); the rest (bus, train, sliding cabin doors, ramps) are opened by the crew / the driver
    const selfOpens = (e) => e.type === "door" || e.type === "window";
    const doorDur = (D) => (D && D.kind === "ramp" ? 1.6 : DOOR_OPEN);
    function planBoard(S, A, st, B, ob, taken, plans) {
      const o = ob.o, vid = o.id, fam = famB(ob), t0 = st.t ?? 0;
      let seat = B.seat || null; const e = pickEntry(ob, B.entry, seat);
      if (!e) { (S._bdwarn ||= []).push(`${A.key}: board — ${vid} has no entry "${B.entry}"`); return null; }
      if (!seat) seat = freeSeat(S, ob, e, t0, taken);
      taken.add(seat);
      const realSeat = seat === "inside" ? (e.seats || []).find((s) => s !== "inside") || (fam === "train" ? "door" : "driver") : seat;
      const how = HOWS.includes(B.how) ? B.how : B.how === "run" ? "moving" : autoHow(S, A, ob, e, true, t0);
      const hurt = legHurt(S, A), slowK = how === "helped" || how === "slow" ? 1 : hurt === "bad" ? 1.8 : hurt === "light" ? 1.3 : 1;
      const side = fam === "v24" ? sideOf(ob, e, B.side, t0) : 1;
      const P0 = hereB(S, A, t0 - 1e-3), G0 = geo(S, ob, e, realSeat, t0, side);
      if (!G0) return null;
      const fast = how === "dive" || how === "moving" || how === "pulled" || how === "jump" || B.gait === "run";
      const gait = B.gait || (hurt && how !== "moving" ? "limp" : how === "duck" ? (GAIT.st_lowrun ? "st_lowrun" : "sneak") : fast ? "run" : "walk");
      const sp = pxSpeed(gait, (P0 && P0.s) || G0.foot[2]), steps = [];
      // the approach: catch the foot of the entry where it will be (a moving vehicle: the first moment he can reach it); the hoist starts where he stands
      let tA = t0;
      if (P0 && !P0.hidden && how !== "hoist") {
        let found = false;
        for (let k = 0; k <= 160 && !found; k++) { const tt = t0 + 0.05 * k, G = geo(S, ob, e, realSeat, tt, side), d = Math.hypot(G.foot[0] - P0.x, G.foot[1] - P0.y); if (d <= 6 || d / sp <= tt - t0) { tA = d <= 6 ? t0 : tt; found = true; } }
        if (!found) tA = t0 + Math.hypot(G0.foot[0] - P0.x, G0.foot[1] - P0.y) / sp;
      }
      const v0 = speedAt(S, ob, e, tA), moving = v0 > 0.3;
      if (moving && !["moving", "pulled", "jump", "hoist"].includes(how)) (S._bdbad ||= []).push({ code: "MOVING", t: tA, key: A.key, obj: vid, msg: `boards ${vid} while it moves (${v0.toFixed(1)} figures/s) — stop it first or write how: "moving" / "jump" / "pulled" (+ by)` });
      const GA = geo(S, ob, e, realSeat, tA, side);
      if (tA > t0 + 0.01) steps.push({ t: t0, go: { to: [GA.foot[0], GA.foot[1]], dur: +(tA - t0).toFixed(3), gait } });
      if (how === "duck") steps.push({ t: t0, head: 16 }, { t: tA + 0.15, head: 0 });
      const D = doorTarget(ob, e), own = plannerOwns(ob, D), shut = !!D && (own ? doorValue(ob, D, tA) < 0.5 : true), od = doorDur(D);
      const hand = D && shut && !own && selfOpens(e) && !B.opener && how !== "pulled" && how !== "hoist" && how !== "dive";
      let tC0 = tA;
      if (hand) { steps.push({ t: tA, pose: "reach_forward", blend: 0.15 }); tC0 = tA + 0.3; }
      const doorOpenAt = hand ? tA : Math.max(-1, tA - od - 0.05);
      let dC = climbDur(how, e, GA.hS) * slowK * (B.dur ? B.dur / 1.2 : 1);
      if (how === "hoist") { const Gs = geo(S, ob, e, realSeat, t0 + 1, side), from = P0 ? [P0.x, P0.y] : [GA.foot[0], GA.foot[1]]; dC = B.dur || clamp(Math.abs(from[1] - Gs.sill[1]) / (150 * Math.max(0.05, Gs.sill[2])), 1.2, 6); }
      if (["airstair", "bridge", "ramp", "ladder"].includes(e.type) && !B.dur) { const Gs = geo(S, ob, e, realSeat, tC0, side), d = Math.hypot(Gs.sill[0] - Gs.foot[0], Gs.sill[1] - Gs.foot[1]); dC = Math.max(dC, (d / (pxSpeed(gait, Gs.sill[2]) * (e.type === "ladder" ? 0.35 : 0.6))) * slowK); } // up the flight / the ramp at a step's pace
      let tB = tC0 + dC;
      const GB = geo(S, ob, e, realSeat, tB, side), px = 100 * GB.sill[2], gid = sizeGround(S, px), zF = Math.max(GA.foot[1], GB.foot[1], (GA.zV ?? -1e9) + 1, (GB.zV ?? -1e9) + 1) + 2;
      const zBack = GB.top ? zF : fam === "v24" ? GB.zV - 1.5 : (GB.zV ?? GB.foot[1]) - 1; // on a roof / a coupling he stays in front
      const fromFront = fam === "v24" && P0 && !P0.hidden && P0.y >= GA.foot[1] - 4 * GA.foot[2]; // coming from the camera side: in front all the way (a 3-D body would hide him along its side)
      steps.push({ t: fromFront ? t0 : Math.max(t0, tA - 0.45), z: zF }, { t: tC0, ground: gid }); // in front of the whole body while he stands at its side (a 3-D vehicle sorts at its nearest corner)
      const ev = (t, kind, P, more) => (S._bdEv ||= []).push({ t, kind, ob: vid, vk: kindB(o), fam, key: A.key, x: P[0], y: P[1], s: P[2], ...(more || {}) });
      if (how === "pulled" && B.by && S.actors[B.by]) {
        // run alongside, take the hand, hauled up and in (the H2-E030 haul kit: the hauler riding the vehicle leans out and pulls)
        const tR = tC0 + 0.45, GR = geo(S, ob, e, realSeat, tR, side);
        steps.push({ t: tC0, go: { to: [GR.foot[0], GR.foot[1]], dur: 0.45, gait: "run" } });
        const tE = tR + 1.0, GE = geo(S, ob, e, realSeat, tE, side), hs = seatOf(S, S.actors[B.by], tE);
        steps.push({ t: tR, haul: { by: B.by, dur: 1.0, ...(hs ? { toRel: [GE.sill[0] - hs[0], GE.sill[1] - hs[1]] } : { to: [GE.sill[0], GE.sill[1]] }), land: "crouch", z: zF } });
        tB = tE + 0.02; ev(tR + 0.2, "grunt", GR.foot);
      } else if (how === "hoist") {
        steps.push({ t: tC0, pose: "harness_hang", blend: 0.3 }, { t: tC0 + 0.05, go: { to: [GB.sill[0], GB.sill[1] + 40 * GB.sill[2]], dur: +(tB - tC0 - 0.05).toFixed(3), gait: "walk", pose: "harness_hang", ground: gid, ease: "inOut" } });
        ev(tC0, "winch", GB.sill);
      } else {
        const tGo = how === "moving" || how === "jump" ? tC0 + 0.35 : tC0;
        if (tGo > tC0) { const GR = geo(S, ob, e, realSeat, tGo, side); steps.push({ t: tC0, go: { to: [GR.foot[0], GR.foot[1]], dur: 0.35, gait: "run" } }); tB = tGo + dC; }
        const GT = geo(S, ob, e, realSeat, tB, side), g = { to: [GT.sill[0], GT.sill[1]], dur: +dC.toFixed(3), ground: gid };
        if (how === "dive") { g.pose = "dive"; g.ease = "out"; g.arc = 10 * GT.sill[2]; }
        else if (how === "jump" || how === "moving") { g.gait = "jump"; g.arc = 22 * GT.sill[2]; }
        else if (how === "climb" || how === "helped" || how === "slow") { g.gait = "climb"; g.ease = "inOut"; }
        else if (how === "duck" || e.car) { g.pose = "crouch"; g.ease = "inOut"; }
        else if (how === "step") { g.gait = "walk"; g.arc = 7 * GT.sill[2]; }
        else if (how === "crawl") g.gait = "crawl";
        else g.gait = hurt ? "limp" : "walk";
        steps.push({ t: tGo, go: g });
        if (e.type === "airstair" || e.type === "bridge" || e.type === "ramp" || e.type === "ladder") { const n = Math.max(2, Math.round(dC / 0.32)); for (let k = 0; k < n; k++) ev(tGo + ((k + 0.5) * dC) / n, e.type === "ramp" ? "ramp_step" : e.type === "ladder" ? "climb" : "stair_step", GT.sill); }
        else if (how === "climb" || how === "helped" || (how === "step" && !e.car) || e.type === "tailgate" || e.type === "hatch") ev(tGo + 0.15, e.type === "tailgate" ? "tailgate" : e.type === "hatch" ? "hatch" : "climb", GT.sill);
        if (how === "jump" || how === "moving") ev(tB, "land_on", GT.sill);
        if (how === "dive") ev(tB, "dive", GT.sill);
      }
      if (e.rotor && rotorOn(o, tA)) ev(Math.max(t0, tA - 0.4), "rotor", GA.foot);
      if (B.help && S.actors[B.help]) { // the helper comes to the entry's foot beside him and gives a hand while he climbs
        const H = S.actors[B.help], tH = Math.max(t0, tC0 - 0.9), Ph = hereB(S, H, tH), dir = P0 && P0.x >= GA.foot[0] ? 1 : -1, spot = [GA.foot[0] - dir * 30 * GA.foot[2], GA.foot[1] + 6 * GA.foot[2]];
        const dh = Ph ? Math.hypot(spot[0] - Ph.x, spot[1] - Ph.y) : 0, du = Math.max(0.3, dh / pxSpeed("walk", GA.foot[2])), tg = Math.max(t0, tC0 - 0.2 - du);
        addSteps(H, [...(dh > 6 ? [{ t: tg, go: { to: spot, dur: +du.toFixed(3), gait: "walk" } }] : []), ...(fam === "v24" ? [{ t: tg, z: zF - 0.5 }] : []), { t: Math.max(tg + du, tC0 - 0.2), face: dir, pose: "help_pull46", blend: 0.2 }, { t: tB + 0.2, pose: "stand", blend: 0.3 }]);
      }
      // through the threshold to the seat (behind the body from here); the seat's own pose when the ride takes over
      const dT = e.car ? 0.42 : e.type === "window" ? 0.3 : 0.32, tC = tB + dT, GC = geo(S, ob, e, realSeat, tC, side), sP = seatPoseB(ob, realSeat);
      steps.push({ t: tB, z: zBack });
      if (e.car && GC.sit) steps.push({ t: tB + 0.001, pose: sP, blend: dT }, { t: tB + 0.002, go: { to: [GC.seat[0], GC.seat[1]], dur: dT, pose: sP, ease: "inOut", ground: gid } }); // into the seat: the body lowers as he slides in (no legs under the car)
      else steps.push({ t: tB + 0.001, go: { to: [GC.inner[0], GC.inner[1]], dur: dT, gait: "walk", ...(e.type === "window" ? { pose: "dive" } : {}), ground: gid } });
      steps.push({ t: tC, z: null }, { t: tC, pose: sP, blend: e.car && GC.sit ? 0.05 : 0.22 });
      if (seat === "inside") steps.push({ t: tC, hide: true });
      if (D) plans.push({ ob, D, own, door: { open: doorOpenAt, od, close: B.close === false ? null : typeof B.close === "number" ? B.close : how === "dive" ? tB + 0.04 : tC + 0.12, slam: how === "dive" || B.slam === true, e: e.name, et: e.type, x: GB.sill[0], y: GB.sill[1], s: GB.sill[2] } });
      const rec = { key: A.key, kind: "board", ob: vid, e: e.name, et: e.type, seat, how, t0, tA, tB, tC, D, own, side };
      (S._bdRec ||= []).push(rec);
      if (addRide(S, A, vid, realSeat, tC) && seat === "inside") hidB(A, "_bdInside", true);
      addSteps(A, steps);
      if (how === "dive" && B.arms && fam === "v24") pileArms(S, ob, e, side, tB + 0.25, B.arms);
      if (!["moving", "pulled", "jump", "hoist"].includes(how) && !moving && !B.half) for (let tt = tA; tt < tC; tt += 0.1) if (speedAt(S, ob, e, tt) > 0.3) { (S._bdbad ||= []).push({ code: "HALF", t: tt, key: A.key, obj: vid, msg: `${vid} drives off while ${A.key} is still getting in (${tA.toFixed(2)}–${tC.toFixed(2)} s) — start it after ${tC.toFixed(2)} s or write how: "moving"` }); break; }
      return rec;
    }
    function seatOf(S, B, t) { // a rider's seat point at t (the hauler)
      const ob = objB(S, B.ride); if (!ob) { const h = hereB(S, B, t); return h ? [h.x, h.y] : null; }
      const fam = famB(ob), seat = B.seat || "driver";
      try {
        if (fam === "v24") { const K = V24.KIND[kindB(ob.o)], s = K.seatsOf ? K.seatsOf(ob.o) : K.seats, q = s[seat] || s.driver; return ptV24(ob.o, q, t); }
        if (fam === "veh2") { const M = VEH[kindB(ob.o)] || VEH.van, q = (M.seatFor && M.seatFor(ob.o, seat, t)) || M.seats[seat] || M.seats.driver; return ptV2(S, ob.o, q, t); }
        if (fam === "train") { const p = trainSeat(ob.E, ob.o, seat, t, S); return [p.x, p.y]; }
      } catch (er) { return null; }
      return null;
    }

    function planAlight(S, A, st, B, ob, plans) {
      const o = ob.o, vid = o.id, fam = famB(ob), t0 = st.t ?? 0;
      // a ground twin of a rider (the old two-copy plans): he takes over the twin's seat
      let twin = null;
      if (!ridingAt(A, vid, t0)) { const base = String(A.who || "").split("@")[0]; twin = (S.list || []).find((R) => R !== A && R.ride === vid && ridingAt(R, vid, t0) && String(R.who || "").split("@")[0] === base) || null; }
      const R = twin || A, seat = R.seat || "driver";
      if (!ridingAt(R, vid, t0)) { (S._bdbad ||= []).push({ code: "NOTIN", t: t0, key: A.key, obj: vid, msg: `alight from ${vid} at ${t0.toFixed(2)} s but ${A.key} does not ride it then` }); return null; }
      const e = pickEntry(ob, B.entry, seat); if (!e) return null;
      const how = HOWS.includes(B.how) ? B.how : autoHow(S, A, ob, e, false, t0);
      const hurt = legHurt(S, A), slowK = how === "helped" ? 1 : hurt === "bad" ? 1.8 : hurt === "light" ? 1.25 : 1;
      const side = fam === "v24" ? sideOf(ob, e, B.side, t0) : 1;
      const v0 = speedAt(S, ob, e, t0), moving = v0 > 0.3;
      if (moving && !["jump", "roll", "hoist", "dragged"].includes(how)) (S._bdbad ||= []).push({ code: "MOVING", t: t0, key: A.key, obj: vid, msg: `gets off ${vid} while it moves (${v0.toFixed(1)} figures/s) — stop it first or write how: "jump"` });
      const D = doorTarget(ob, e), own = plannerOwns(ob, D), shut = !!D && (own ? doorValue(ob, D, t0 + 0.3) < 0.5 : true), od = doorDur(D);
      const hand = D && shut && !own && selfOpens(e) && how !== "dragged";
      const tR = t0 + (D && shut && !own ? (hand ? 0.3 : od) : 0.04);
      const G = geo(S, ob, e, seat, tR, side), px = 100 * G.sill[2], gid = sizeGround(S, px), steps = [];
      const zBack = G.top ? Math.max(G.foot[1], (G.zV ?? -1e9) + 1) + 2 : fam === "v24" ? G.zV - 1.5 : (G.zV ?? G.foot[1]) - 1;
      const ev = (t, kind, P, more) => (S._bdEv ||= []).push({ t, kind, ob: vid, vk: kindB(o), fam, key: A.key, x: P[0], y: P[1], s: P[2], ...(more || {}) });
      // the handover: the seat → his own steps at the same point, in the seat's pose (the twin hides there), then up off the seat
      endRide(R, tR);
      if (twin) { addSteps(twin, [{ t: tR, hide: true }]); steps.push({ t: tR, show: true }); }
      if (A._bdInside || seat === "inside") steps.push({ t: tR, show: true });
      const tI = tR + (G.sit && !e.car ? 0.28 : 0.02), GI = geo(S, ob, e, seat, tI, side);
      steps.push({ t: tR, go: { to: [G.seat[0], G.seat[1]], dur: 0.001, ground: gid } }, { t: tR, z: zBack }, { t: tR, pose: seatPoseB(ob, seat), blend: 0 });
      if (!e.car) steps.push({ t: tR + 0.002, go: { to: [GI.inner[0], GI.inner[1]], dur: Math.max(0.02, +(tI - tR - 0.002).toFixed(3)), gait: "walk", pose: "stand", ground: gid } }, { t: tR + 0.003, pose: "stand", blend: Math.max(0.15, tI - tR) });
      const dT = e.car ? 0.45 : 0.32, tB = tI + dT, GB = geo(S, ob, e, seat, tB, side);
      if (e.car) steps.push({ t: tI + 0.001, pose: "crouch", blend: dT }, { t: tI + 0.002, go: { to: [GB.sill[0], GB.sill[1]], dur: dT, pose: "crouch", ease: "inOut", ground: gid } });
      else steps.push({ t: tI + 0.001, go: { to: [GB.sill[0], GB.sill[1]], dur: dT, gait: "walk", ground: gid } });
      const zFa = Math.max(GB.foot[1], GB.sill[1], (GB.zV ?? -1e9) + 1) + 2;
      steps.push({ t: tB, z: zFa });
      let dD = climbDur(how, e, G.hS) * slowK * (B.dur ? B.dur / 1.2 : 1), tA = tB + dD;
      const GA = geo(S, ob, e, seat, tA, side);
      let land = [GA.foot[0], GA.foot[1]];
      if (how === "jump" || how === "roll") { const a = geo(S, ob, e, seat, tB - 0.1, side).foot, b = geo(S, ob, e, seat, tB + 0.1, side).foot; land = [GA.foot[0] + (b[0] - a[0]) * 2.5, GA.foot[1] + 14 * GA.foot[2] + (b[1] - a[1]) * 2.5]; }
      if (how === "slide" && e.type === "slide_chute") { addSlide(S, ob, e, tB - 0.5); land = slideEnd(S, ob, e, tA); dD = Math.max(dD, 0.9); tA = tB + dD; }
      if (how === "hoist") { land = Array.isArray(B.to) ? B.to : [GB.sill[0], GB.foot[1]]; dD = B.dur || clamp(Math.abs(land[1] - GB.sill[1]) / (150 * Math.max(0.05, GB.sill[2])), 1.2, 6); tA = tB + dD; ev(tB, "winch", GB.sill); }
      if (["airstair", "bridge", "ramp", "ladder"].includes(e.type) && !B.dur) { const d = Math.hypot(GB.sill[0] - GA.foot[0], GB.sill[1] - GA.foot[1]); dD = Math.max(dD, (d / (pxSpeed("walk", GB.sill[2]) * (e.type === "ladder" ? 0.35 : 0.6))) * slowK); tA = tB + dD; }
      const g = { to: land, dur: +dD.toFixed(3), ground: gid };
      if (how === "hop" || how === "jump" || how === "roll") { g.gait = "jump"; g.arc = 16 * GB.sill[2]; }
      else if (how === "climb" || how === "helped" || how === "slow") { g.gait = "climb"; g.ease = "inOut"; g.face = GB.sill[0] >= land[0] ? 1 : -1; }
      else if (how === "slide") { g.pose = e.type === "slide_chute" ? "slide_feet" : "crouch"; g.ease = e.type === "slide_chute" ? "in" : "inOut"; }
      else if (how === "dive") { g.pose = "exit_dive"; g.arc = 8 * GB.sill[2]; }
      else if (how === "spill" || how === "crawl") g.gait = "crawl";
      else if (how === "dragged") { g.pose = "collar_dragged"; g.ease = "inOut"; }
      else if (how === "hoist") { g.pose = "harness_hang"; g.ease = "inOut"; g.gait = "walk"; }
      else { g.gait = hurt ? "limp" : "walk"; if (e.car) g.pose = "crouch"; }
      steps.push({ t: tB + 0.001, go: g }, { t: tA, ground: null });
      if (how === "roll" || how === "jump") { const dir = land[0] >= GB.sill[0] ? 1 : -1; steps.push({ t: tA + 0.02, go: { to: [land[0] + dir * 70 * GA.foot[2], land[1]], dur: 0.6, gait: "tuck_roll" } }); ev(tA + 0.05, "roll", [land[0], land[1], GA.foot[2]]); tA += 0.62; }
      if (how === "spill" || how === "slide" || how === "dive" || how === "dragged" || how === "hoist" || e.car) steps.push({ t: tA + 0.04, pose: "stand", blend: how === "spill" ? 0.6 : 0.4 });
      if (how === "hop" || how === "jump" || how === "dive") ev(tA - 0.02, "land", [land[0], land[1], GA.foot[2]]);
      if (how === "slide" && e.type === "slide_chute") ev(tB + 0.1, "slide_down", GB.sill);
      if (how === "climb" || how === "helped") ev(tB + 0.15, "climb", GB.sill);
      if (e.type === "airstair" || e.type === "ramp" || e.type === "bridge" || e.type === "ladder") { const n = Math.max(2, Math.round(dD / 0.32)); for (let k = 0; k < n; k++) ev(tB + ((k + 0.5) * dD) / n, e.type === "ramp" ? "ramp_step" : e.type === "ladder" ? "climb" : "stair_step", GB.sill); }
      // dragged out: the one at the door hauls him by the collar and backs off
      if (how === "dragged" && B.by && S.actors[B.by]) {
        const X = S.actors[B.by], dir = land[0] - GB.sill[0] >= 0 ? 1 : -1, back = [land[0] + dir * 60 * GA.foot[2], land[1] + 6 * GA.foot[2]];
        addSteps(X, [{ t: t0, pose: "lean_out_grab", blend: 0.2 }, { t: tB, pose: "collar_drag", blend: 0.15 }, { t: tB + 0.05, go: { to: back, dur: +(dD + 0.5).toFixed(3), gait: "walk", face: -dir, pose: "collar_drag" } }, { t: tA + 0.6, pose: "stand", blend: 0.4 }]);
        steps.push({ t: tA + 0.02, go: { to: [back[0] - dir * 30 * GA.foot[2], back[1]], dur: 0.5, pose: "collar_dragged" } });
        ev(tB, "grunt", GB.sill);
      }
      if (B.help && S.actors[B.help]) addSteps(S.actors[B.help], [{ t: tB, pose: "catch_one_hand", blend: 0.2 }, { t: tA + 0.2, pose: "stand", blend: 0.3 }]);
      if (Array.isArray(B.to) && how !== "hoist") { const gt = B.gait || (hurt ? "limp" : "walk"), dd = Math.hypot(B.to[0] - land[0], B.to[1] - land[1]) / pxSpeed(gt, GA.foot[2]); steps.push({ t: tA + 0.15, go: { to: B.to, gait: gt, dur: +Math.max(0.3, dd).toFixed(3) } }, { t: tA + 0.15 + Math.max(0.3, dd), z: null }); }
      else if (fam !== "v24") steps.push({ t: tA + 0.02, z: null }); // beside a 2-D body his feet sort in front of it anyway
      if (D) plans.push({ ob, D, own, door: { open: hand ? t0 : t0 - 0.02, od, close: B.close === false ? null : typeof B.close === "number" ? B.close : tA + 0.25, slam: B.slam === true, e: e.name, et: e.type, x: GB.sill[0], y: GB.sill[1], s: GB.sill[2] } });
      const rec = { key: A.key, kind: "alight", ob: vid, e: e.name, et: e.type, seat, how, t0, tA, tB, tC: tR, D, own, side, twin: twin && twin.key };
      (S._bdRec ||= []).push(rec);
      addSteps(A, steps);
      if (!["jump", "roll", "hoist", "dragged"].includes(how) && !moving && !B.half) for (let tt = t0; tt < tA; tt += 0.1) if (speedAt(S, ob, e, tt) > 0.3) { (S._bdbad ||= []).push({ code: "HALF", t: tt, key: A.key, obj: vid, msg: `${vid} moves while ${A.key} is still getting out (${t0.toFixed(2)}–${tA.toFixed(2)} s)` }); break; }
      return rec;
    }
    // ---------------------------------------------------------------- 6. crowds: a queue at one door, a group out, the dead at a shut door
    function planQueue(S, ob, Q, plans) {
      const e = pickEntry(ob, Q.entry, (Q.seats || [])[0]); if (!e) return;
      const keys = (Q.actors || []).filter((k) => S.actors[k]), t = Q.t ?? 0, taken = new Set();
      const hw = autoHow(S, S.actors[keys[0]] || {}, ob, e, true, t), gap = Q.gap ?? Math.max(0.75, climbDur(Q.how || hw, e, Math.abs(e.y || 0)) + 0.4);
      if (!keys.length) return;
      const side = famB(ob) === "v24" ? sideOf(ob, e, Q.side, t) : 1, G = geo(S, ob, e, (e.seats || [])[0], t, side);
      // the line runs away from the door toward where most of them stand
      const cx = keys.reduce((a, k) => a + (hereB(S, S.actors[k], t) || { x: G.foot[0] }).x, 0) / keys.length, dir = cx >= G.foot[0] ? 1 : -1, q = 34 * G.foot[2];
      const slot = (j) => [G.foot[0] + dir * j * q, G.foot[1] + j * 2 * G.foot[2]];
      // each one runs to his place in the line, steps up one place each time the one at the door is in, boards from the door's foot
      const run = pxSpeed("run", G.foot[2]), clr = 0.45, T = [];
      keys.forEach((k, i) => {
        const A = S.actors[k], P = hereB(S, A, t) || { x: slot(i)[0], y: slot(i)[1] };
        let j0 = i, arr = 0;
        for (let it = 0; it < 3; it++) { arr = t + Math.hypot(slot(j0)[0] - P.x, slot(j0)[1] - P.y) / run; let n = 0; for (let m = 0; m < i; m++) if (T[m] + clr < arr) n++; j0 = i - n; }
        const st = [{ t, go: { to: slot(j0), gait: "run", dur: +Math.max(0.2, arr - t).toFixed(3) } }];
        let tAt0 = j0 === 0 ? arr : 0;
        for (let m = i - j0; m < i; m++) { const jj = i - m - 1, tm = Math.max(T[m] + clr, arr); st.push({ t: tm, go: { to: slot(jj), dur: 0.35, gait: "walk" } }); if (jj === 0) tAt0 = tm + 0.35; }
        addSteps(A, st);
        T[i] = Math.max(tAt0, i ? T[i - 1] + gap : t);
        const last = i === keys.length - 1 && Q.last, how = last ? Q.last.how || "dive" : Q.how || null;
        const bst = { t: T[i], board: { vehicle: ob.o.id, entry: e.name, ...(Q.seats && Q.seats[i] ? { seat: Q.seats[i] } : {}), ...(how ? { how } : {}), ...(last && Q.last.by ? { by: Q.last.by } : {}), ...(i < keys.length - 1 ? { close: false } : {}), ...(last && Q.last.arms ? { arms: Q.last.arms } : {}) } };
        hidB(bst, "_bdq", true); planBoard(S, A, bst, bst.board, ob, taken, plans);
      });
    }
    function planSpill(S, ob, Q, plans) {
      const keys = (Q.actors || []).filter((k) => S.actors[k]), gap = Q.gap ?? 0.6, t = Q.t ?? 0;
      keys.forEach((k, i) => { const A = S.actors[k], st = { t: t + i * gap, alight: { vehicle: ob.o.id, entry: Q.entry, how: Q.how || "spill", ...(i < keys.length - 1 ? { close: false } : {}), ...(Q.to && Q.to[i] ? { to: Q.to[i] } : {}) } }; planAlight(S, A, st, st.alight, ob, plans); });
    }
    function planPile(S, ob, Q) {
      const e = pickEntry(ob, Q.entry, null); if (!e) return;
      const t = Q.t ?? 0, side = famB(ob) === "v24" ? sideOf(ob, e, Q.side, t) : 1, G = geo(S, ob, e, (e.seats || [])[0], t, side);
      (Q.actors || []).filter((k) => S.actors[k]).forEach((k, i) => {
        const A = S.actors[k], P0 = hereB(S, A, t), ang = (i % 2 ? 1 : -1) * (14 + 12 * Math.floor(i / 2)), to = [G.foot[0] + ang * G.foot[2], G.foot[1] + (3 + 3 * i) * G.foot[2]];
        const d = P0 ? Math.hypot(to[0] - P0.x, to[1] - P0.y) : 0, du = Math.max(0.3, d / pxSpeed("run", G.foot[2]));
        const zz = famB(ob) === "v24" ? Math.max(to[1], (G.zV ?? -1e9) + 1) + 2 + i * 0.1 : null; // in front of a 3-D body (it sorts at its nearest corner)
        addSteps(A, [{ t, go: { to, dur: +du.toFixed(3), gait: "run" } }, ...(zz != null ? [{ t: t + Math.max(0, du - 0.5), z: zz }] : []), { t: t + du, pose: "z_bang", blend: 0.15 }, { t: t + du + 0.02, cycle: { name: "bang", rate: 1.6 + 0.2 * (i % 3) } }]);
        for (let b = 0; b < 4; b++) (S._bdEv ||= []).push({ t: t + du + 0.25 + b * 0.62 + i * 0.13, kind: "bang", ob: ob.o.id, key: k, x: to[0], y: to[1], s: G.foot[2] });
      });
      if (Q.arms && famB(ob) === "v24") pileArms(S, ob, e, side, t + 0.6, Q.arms);
    }
    // the dead's arms in through the car window (the barricade pass's gap_arms car_window)
    function pileArms(S, ob, e, side, at, arms) {
      if (!OBJ.gap_arms) return;
      const o = ob.o, K = V24.KIND[kindB(o)], hw = K.halfW || 50, win = (K.points && K.points.window) || [e.x, 60, hw], x0 = e.x - 26, x1 = e.x + 26, y0 = win[1] - 12, y1 = win[1] + 10;
      const quad = [[x0, y1], [x1, y1], [x1, y0], [x0, y0]].map(([x, y]) => { const p = ptV24(o, [x, y, side * (hw + 1)], at); return [p[0], p[1]]; });
      const s = ptV24(o, [e.x, 0, side * hw], at)[2], wy = (y0 + y1) / 2, pa = ptV24(o, [e.x, wy, side * hw], at), pb = ptV24(o, [e.x, wy, 0], at), dl = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) || 1;
      addObjB(S, { type: "gap_arms", id: `bd_arms_${o.id}`, shape: "car_window", quad, n: typeof arms === "number" ? arms : 3, at, s, reach: 24, z: (V24.pose(o, at).z ?? 0) + 3, toward: [(pb[0] - pa[0]) / dl, (pb[1] - pa[1]) / dl] }, true);
    }
    function addObjB(S, o, sortable, layer) { o._stage = S; const g = el("g", {}, sortable ? null : layer === "front" ? S.front : S.back); const ob = { o, g, E: OBJ[o.type].make(g, o, `${S.shot.id}bd${S.objs.length}`), sortable: !!sortable }; S.objs.push(ob); return ob; }

    // ---------------------------------------------------------------- 7. drawn extras: door leaves the old drawing lacks, airstairs, a jet bridge,
    // a cockpit ladder, the escape slide, the winch hoist (all only when a board / alight asks for them)
    const INKB = "#141414";
    function addLeaves(S, ob) {
      const o = ob.o, k = kindB(o), E = entriesOf(ob), m = ob.E && ob.E.m; if (!m || !Array.isArray(m.parts) || ob._bdLeaf) return; ob._bdLeaf = true;
      const kit = V24.kit, col = o.color || V24.KIND[k].color || "#777";
      const doorV = (o2, t, kk) => clamp(keyB(o2[kk], t, 0), 0, 1);
      for (const e of Object.values(E)) {
        if (e.leaf && e.part === "cab") { // pickup / trucks: the cab door (the cab() helper only draws its seams)
          const [xa, xb, ya, yb] = e.leaf, hw = V24.KIND[k].halfW, side = (o2) => sideOfDoor(o2);
          m.parts.push({ when: (o2, t) => o2.door && o2.door._bd && doorV(o2, t, "door") > 0.01, M: kit.box(xa, xb, ya, yb, -1.5, 1.5), T: (o2, t) => { const ds = side(o2), v = doorV(o2, t, "door"); return kit.TT2(kit.Tl([0, 0, ds * (hw + 0.5)]), kit.Tpiv(kit.RYl(ds * v * 64 * D2R), [xb, 0, 0])); }, mat: { fill: col, lw: 1.8 },
            dec: (o2) => { const ds = side(o2); return [{ p: [[xa + 4, ya + 4, -ds * 1.6], [xb - 4, ya + 4, -ds * 1.6], [xb - 4, yb - 2, -ds * 1.6], [xa + 4, yb - 2, -ds * 1.6]], n: [0, 0, -ds], fill: "#3a3f45", stroke: INKB, sw: 0.5 }, { p: [[xb - 16, yb - 14, ds * 1.6], [xb - 6, yb - 14, ds * 1.6], [xb - 6, yb - 11, ds * 1.6], [xb - 16, yb - 11, ds * 1.6]], n: [0, 0, ds], fill: "#25292d" }]; } });
          m.parts.push({ when: (o2, t) => o2.door && o2.door._bd && doorV(o2, t, "door") > 0.01, M: kit.box(xa + 2, xb - 2, ya + 2, yb - 2, -0.4, 0.4), T: (o2) => kit.Tl([0, 0, sideOfDoor(o2) * (hw + 0.6)]), mat: { fill: "#15181b", lw: 0.6 } });
        }
        if (e.leafB) { // the car's rear door (a new key `door_back`, written by the steps)
          const K = V24.KIND[k], hw = K.halfW, xb = e.x + 26, xa = e.x - 22, yb = (K.points && K.points.window ? K.points.window[1] - 12 : 50);
          m.parts.push({ when: (o2, t) => doorV(o2, t, "door_back") > 0.01, M: kit.box(xa, xb, 14, yb, -1.5, 1.5), T: (o2, t) => { const ds = sideOfDoor(o2), v = doorV(o2, t, "door_back"); return kit.TT2(kit.Tl([0, 0, ds * (hw + 0.5)]), kit.Tpiv(kit.RYl(ds * v * 62 * D2R), [xb, 0, 0])); }, mat: { fill: col, lw: 1.8 },
            dec: (o2) => { const ds = sideOfDoor(o2); return [{ p: [[xa + 3, 18, -ds * 1.6], [xb - 3, 18, -ds * 1.6], [xb - 3, yb - 2, -ds * 1.6], [xa + 3, yb - 2, -ds * 1.6]], n: [0, 0, -ds], fill: "#3a3f45", stroke: INKB, sw: 0.5 }]; } });
          m.parts.push({ when: (o2, t) => doorV(o2, t, "door_back") > 0.01, M: kit.box(xa + 2, xb - 2, 16, yb - 1, -0.4, 0.4), T: (o2) => kit.Tl([0, 0, sideOfDoor(o2) * (hw + 0.6)]), mat: { fill: "#15181b", lw: 0.6 } });
        }
      }
    }
    const sideOfDoor = (o) => { const near = (o._f0 ?? o.face ?? 1) > 0 ? 1 : -1, s = o._bdSide; return s === 1 || s === -1 ? s : near; };

    // OBJ bd_airstair: mobile stairs from the ground to a door { x0, y0 (foot), x1, y1 (top), s, steps?, color?, at?, until? }
    OBJ.bd_airstair = {
      make(g, o) { const E = { g: el("g", {}, g) }; E.side = el("path", { fill: o.color || "#d9dcd8", stroke: INKB, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.g); E.tr = el("path", { fill: "none", stroke: "#5a6066", "stroke-width": 2 }, E.g); E.rail = el("path", { fill: "none", stroke: INKB, "stroke-width": 2.2, "stroke-linecap": "round" }, E.g); E.wh = el("path", { fill: "#2a2c2e", stroke: INKB, "stroke-width": 1.6 }, E.g); return E; },
      draw(E, o, t) {
        const on = t >= (o.at ?? -1e9) && t < (o.until ?? 1e9); E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const s = o.s || 1, [x0, y0, x1, y1] = [o.x0, o.y0, o.x1, o.y1], n = o.steps || Math.max(4, Math.round((y0 - y1) / (18 * s))), th = 9 * s, f = (v) => v.toFixed(1);
        E.side.setAttribute("d", `M${f(x0)},${f(y0)} L${f(x1)},${f(y1)} L${f(x1 + (x1 > x0 ? 1 : -1) * 30 * s)},${f(y1)} L${f(x1 + (x1 > x0 ? 1 : -1) * 30 * s)},${f(y0)} Z`);
        let d = ""; for (let i = 1; i < n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u; d += `M${f(x - th)},${f(y)} L${f(x + th)},${f(y)} `; } E.tr.setAttribute("d", d);
        E.rail.setAttribute("d", `M${f(x0)},${f(y0 - 50 * s)} L${f(x1)},${f(y1 - 50 * s)} M${f(x0)},${f(y0)} L${f(x0)},${f(y0 - 50 * s)} M${f(x1)},${f(y1)} L${f(x1)},${f(y1 - 50 * s)}`);
        const xr = x1 + (x1 > x0 ? 1 : -1) * 30 * s; E.wh.setAttribute("d", `M${f(x0 + 8 * s)},${f(y0)} a${f(7 * s)},${f(7 * s)} 0 1,0 0.1,0 Z M${f(xr - 8 * s)},${f(y0)} a${f(7 * s)},${f(7 * s)} 0 1,0 0.1,0 Z`);
      },
    };
    // OBJ bd_bridge: a jet bridge (a boxed tunnel at the door's height) { x0 (door end), x1 (terminal end), y (floor), s, h? }
    OBJ.bd_bridge = {
      make(g, o) { const E = { g: el("g", {}, g) }; E.tube = el("path", { fill: o.color || "#c9cdd0", stroke: INKB, "stroke-width": 2.6, "stroke-linejoin": "round" }, E.g); E.win = el("path", { fill: "#2c3a44", "fill-opacity": 0.85, stroke: INKB, "stroke-width": 1.4 }, E.g); E.leg = el("path", { fill: "none", stroke: INKB, "stroke-width": 5, "stroke-linecap": "round" }, E.g); return E; },
      draw(E, o) {
        const s = o.s || 1, h = (o.h ?? 130) * s, y = o.y, x0 = o.x0, x1 = o.x1, f = (v) => v.toFixed(1), dx = x1 > x0 ? 1 : -1;
        E.tube.setAttribute("d", `M${f(x0)},${f(y + 8 * s)} L${f(x1)},${f(y + 8 * s)} L${f(x1)},${f(y - h)} L${f(x0 + dx * 14 * s)},${f(y - h)} Q${f(x0)},${f(y - h)} ${f(x0)},${f(y - h + 14 * s)} Z`);
        let w = ""; for (let x = x0 + dx * 40 * s; dx * (x1 - 30 * dx * s - x) > 0; x += dx * 70 * s) w += `M${f(x)},${f(y - h * 0.72)} l${f(dx * 40 * s)},0 l0,${f(h * 0.3)} l${f(-dx * 40 * s)},0 Z `; E.win.setAttribute("d", w);
        const lx = x0 + (x1 - x0) * 0.62; E.leg.setAttribute("d", `M${f(lx)},${f(y + 8 * s)} L${f(lx)},${f(o.ground ?? y + 170 * s)}`);
      },
    };
    // OBJ bd_ladder: a short boarding ladder hooked on a rim { x0, y0 (foot), x1, y1 (top), s }
    OBJ.bd_ladder = {
      make(g, o) { const E = { g: el("g", {}, g) }; E.p = el("path", { fill: "none", stroke: o.color || "#c9ced3", "stroke-width": 4, "stroke-linecap": "round" }, E.g); E.k = el("path", { fill: "none", stroke: INKB, "stroke-width": 1.4 }, E.g); return E; },
      draw(E, o, t) { const on = t >= (o.at ?? -1e9) && t < (o.until ?? 1e9); E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return; const s = o.s || 1, w = 9 * s, f = (v) => v.toFixed(1); let d = `M${f(o.x0 - w)},${f(o.y0)} L${f(o.x1 - w)},${f(o.y1)} M${f(o.x0 + w)},${f(o.y0)} L${f(o.x1 + w)},${f(o.y1)} `; const n = Math.max(3, Math.round((o.y0 - o.y1) / (14 * s))); for (let i = 1; i < n; i++) { const u = i / n, x = o.x0 + (o.x1 - o.x0) * u, y = o.y0 + (o.y1 - o.y0) * u; d += `M${f(x - w)},${f(y)} L${f(x + w)},${f(y)} `; } E.p.setAttribute("d", d); E.k.setAttribute("d", d); },
    };
    // OBJ bd_slide: an inflatable escape slide { x0, y0 (the door sill), x1, y1 (the foot), s, at (inflates over 0.5 s) }
    OBJ.bd_slide = {
      make(g, o) { const E = { g: el("g", {}, g) }; E.p = el("path", { fill: o.color || "#f2c230", stroke: INKB, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.g); E.l = el("path", { fill: "none", stroke: "#c99a12", "stroke-width": 2 }, E.g); return E; },
      draw(E, o, t) {
        const u = smooth(clamp((t - (o.at ?? 0)) / 0.5, 0, 1)); E.g.setAttribute("opacity", u > 0.01 ? 1 : 0); if (u <= 0.01) return;
        const s = o.s || 1, f = (v) => v.toFixed(1), x1 = o.x0 + (o.x1 - o.x0) * u, y1 = o.y0 + (o.y1 - o.y0) * u, w = 16 * s;
        E.p.setAttribute("d", `M${f(o.x0)},${f(o.y0 - w)} Q${f((o.x0 + x1) / 2)},${f((o.y0 + y1) / 2 - w * 1.4)} ${f(x1)},${f(y1 - w)} L${f(x1 + (o.x1 > o.x0 ? 1 : -1) * 20 * s)},${f(y1)} L${f(x1)},${f(y1 + w * 0.4)} Q${f((o.x0 + x1) / 2)},${f((o.y0 + y1) / 2 + w * 0.6)} ${f(o.x0)},${f(o.y0 + w * 0.6)} Z`);
        E.l.setAttribute("d", `M${f(o.x0)},${f(o.y0 - w * 0.2)} Q${f((o.x0 + x1) / 2)},${f((o.y0 + y1) / 2 - w * 0.4)} ${f(x1)},${f(y1 - w * 0.2)}`);
      },
    };
    // OBJ bd_hoist: the winch cable from the helicopter's hoist arm to a hoisted actor's harness { heli, arm: [x, y] (local), actor, at, until }
    OBJ.bd_hoist = {
      make(g, o) { const E = { g: el("g", {}, g) }; E.c = el("path", { fill: "none", stroke: "#2a2c2e", "stroke-width": 1.8 }, E.g); E.h = el("path", { fill: "#e0b52a", stroke: INKB, "stroke-width": 1.2 }, E.g); return E; },
      draw(E, o, t) {
        const S = o._stage, on = t >= (o.at ?? -1e9) && t < (o.until ?? 1e9); E.g.setAttribute("opacity", on ? 1 : 0); if (!on || !S) return;
        const hob = objB(S, o.heli), A = S.actors[o.actor]; if (!hob || !A || !A.cur) return;
        const top = ptV2(S, hob.o, o.arm || [60, -150], t), c = A.cur, hs = (c.sNow || c.rideS || 1) * (A.spec.height || 1), hx = c.x, hy = c.y - 74 * hs, f = (v) => v.toFixed(1);
        E.c.setAttribute("d", `M${f(top[0])},${f(top[1])} L${f(hx)},${f(hy)}`); E.h.setAttribute("d", `M${f(hx - 3 * hs)},${f(hy)} l${f(6 * hs)},0 l0,${f(5 * hs)} l${f(-6 * hs)},0 Z`);
      },
    };
    function airstairFor(S, ob, e, seat, t, side) {
      const id = `bd_st_${ob.o.id}_${e.name}`; if (objB(S, id)) return;
      const G = geo(S, ob, e, seat, t, side), s = G.sill[2], dir = -(ob.o.face || 1) * (e.name === "rear" ? -1 : 1), run = (G.foot[1] - G.sill[1]) * 1.15;
      const o = { type: "bd_airstair", id, x1: G.sill[0] + dir * 8 * s, y1: G.sill[1], x0: G.sill[0] + dir * run, y0: G.foot[1], s, z: G.foot[1] + 2 };
      addObjB(S, o, true); hidB(e, "_stair", o);
    }
    function bridgeFor(S, ob, e, seat, t) {
      const id = `bd_br_${ob.o.id}`; if (objB(S, id)) return;
      const G = geo(S, ob, e, seat, t, 1), s = G.sill[2], dir = -(ob.o.face || 1);
      const o = { type: "bd_bridge", id, x0: G.sill[0] + dir * 10 * s, x1: G.sill[0] + dir * 520 * s, y: G.sill[1], s, ground: G.foot[1], z: G.foot[1] + 30 };
      addObjB(S, o, true); hidB(e, "_bridge", o);
    }
    function ladderFor(S, ob, e, seat, t) {
      const id = `bd_ld_${ob.o.id}`; if (objB(S, id)) return;
      const G = geo(S, ob, e, seat, t, 1), s = G.sill[2];
      const o = { type: "bd_ladder", id, x0: G.sill[0] - (ob.o.face || 1) * 40 * s, y0: G.foot[1], x1: G.sill[0], y1: G.sill[1], s, z: G.foot[1] + 2 };
      addObjB(S, o, true); hidB(e, "_ladder", o);
    }
    // a seat he stands / kneels on (its point = his feet) or sits on (its point = his hip: the floor is under it)
    function standSeat(ob, seat) { const p = seatPoseB(ob, seat), n = typeof p === "string" ? p : p && typeof p.base === "string" ? p.base : p && p.legs ? String(p.legs) : "stand"; return !/^(sit|drive|lie|tw_|ride)/.test(n); }
    // the pose a rider is drawn in on that seat (what the ride branch would give an unposed rider)
    function seatPoseB(ob, seat) {
      const o = ob.o, fam = famB(ob);
      if (fam === "v24") { const K = V24.KIND[kindB(o)]; return (K.seatPose && K.seatPose[seat]) || ((K.front || []).includes(seat) ? "stand" : "sit_chair"); }
      if (fam === "veh2") { const M = VEH[kindB(o)] || VEH.van, sits = seat === "driver" || seat === "passenger" || seat === "front" || /^s\d$/.test(seat); return (M.seatPose && M.seatPose[seat]) || (sits ? "sit_chair" : "stand"); }
      if (fam === "train") return /^roof:/.test(String(seat)) ? "crouch" : /^gap:/.test(String(seat)) ? "hang_grip" : "stand";
      return "stand";
    }
    function slideEnd(S, ob, e, t) { const G = geo(S, ob, e, null, t, 1), s = G.sill[2], dir = -(ob.o.face || 1); return [G.sill[0] + dir * (G.foot[1] - G.sill[1]) * 1.6, G.foot[1] + 10 * s]; }
    function addSlide(S, ob, e, at) {
      const id = `bd_sl_${ob.o.id}_${e.name}`; if (objB(S, id)) return; const G = geo(S, ob, e, null, at, 1), end = slideEnd(S, ob, e, at);
      addObjB(S, { type: "bd_slide", id, x0: G.sill[0], y0: G.sill[1] + 6 * G.sill[2], x1: end[0], y1: end[1], s: G.sill[2], at, z: G.foot[1] + 1 }, true);
      (S._bdEv ||= []).push({ t: at, kind: "slide_inflate", ob: ob.o.id, x: G.sill[0], y: G.sill[1], s: G.sill[2] });
    }

    // ---------------------------------------------------------------- 8. the pre hook
    function preBoarding(S) {
      const has = (S.list || []).some((A) => (A.do || []).some((q) => q && !q._bd && (q.board && !q.board.boat || q.alight || ((q.get_in || q.get_out) && typeof (q.get_in || q.get_out) === "object" && ((q.get_in || q.get_out).entry || (q.get_in || q.get_out).how)))))
        || (S.objs || []).some((ob) => ob.o && (ob.o.boarding || ob.o.alighting || ob.o.pile))
        || (S.list || []).some((A) => A.ride && /^(cargo|inside)/.test(String(A.seat || "")));
      if (!has) return;
      if (S._bdDone) return; S._bdDone = true; GID = 0;
      addSeats24();
      // the shot's own data is shared with the next mount of the same shot (lazy remount): work on copies of the steps, and put back any
      // door key an earlier mount wrote on a vehicle
      for (const A of S.list) if (Array.isArray(A.do)) A.do = A.do.map((q) => (q && typeof q === "object" ? Object.defineProperties({}, Object.getOwnPropertyDescriptors(q)) : q)); // (other passes' hidden marks kept)
      for (const ob of S.objs) { const o = ob.o; if (!o || !famB(ob)) continue; if (o._bdOrig) { for (const [k, v] of Object.entries(o._bdOrig)) { if (v === undefined) delete o[k]; else o[k] = v; } } else hidB(o, "_bdOrig", { door: o.door, doors: o.doors, ramp: o.ramp, door_back: o.door_back }); }
      // a planner's rider `seat: "inside"` (gone in: out of sight) rides the kind's first seat, hidden; alight shows him at the threshold
      for (const A of S.list) {
        if (A.seat !== "inside" || !A.ride) continue; const ob = objB(S, A.ride), fam = ob && famB(ob); if (!fam) continue;
        hidB(A, "_bdInside", true);
        const sk = fam === "v24" ? Object.keys(V24.KIND[kindB(ob.o)].seats || {}) : fam === "veh2" ? Object.keys((VEH[kindB(ob.o)] || VEH.van).seats || {}) : ["door"];
        A.seat = sk.find((k) => !/^(driver|pilot|copilot|cockpit|roof|hatch)/.test(k)) || sk[0] || "door";
        if (!Array.isArray(A.rideOn) || A.rideOn.some(([a]) => a <= 0)) A.hidden = true;
      }
      const plans = [], taken = new Map();
      const tk = (vid) => { if (!taken.has(vid)) taken.set(vid, new Set()); return taken.get(vid); };
      // the kinds with their own way on / off: boats (board { boat, seat } / ashore { to }), two-wheelers and horses (mount / dismount),
      // the combine (climb_cab)
      for (const A of S.list) for (const q of A.do || []) {
        if (!q || typeof q !== "object") continue;
        if (q.board && q.board.vehicle && !q.board.boat) {
          const vid = q.board.vehicle, ob = objB(S, vid), H = !ob && S.actors[vid];
          if (ob && famB(ob) === "boat") q.board = { boat: vid, seat: q.board.seat, dur: q.board.dur };
          else if (ob && famB(ob) === "tw") { q.mount = { vehicle: vid, ...(q.board.seat ? { seat: q.board.seat } : {}), ...(q.board.dur ? { dur: q.board.dur } : {}) }; delete q.board; }
          else if (ob && ob.o.type === "vehicle" && ob.o.kind === "combine") { q.climb_cab = { vehicle: vid, ...(q.board.seat ? { seat: q.board.seat } : {}) }; delete q.board; }
          else if (H && H.spec && H.spec.kind === "animal") { q.mount = { horse: vid, ...(q.board.dur ? { dur: q.board.dur } : {}) }; delete q.board; }
        }
        if (q.alight && q.alight.vehicle) {
          const vid = q.alight.vehicle, ob = objB(S, vid), H = !ob && S.actors[vid];
          if (ob && famB(ob) === "boat") { q.ashore = { to: q.alight.to || [A.x, A.y], dur: q.alight.dur, ...(q.alight.via ? { via: q.alight.via } : {}), ...(q.alight.hop != null ? { hop: q.alight.hop } : {}) }; delete q.alight; }
          else if (ob && famB(ob) === "tw") { q.dismount = { ...(q.alight.dur ? { dur: q.alight.dur } : {}) }; delete q.alight; }
          else if (ob && ob.o.type === "vehicle" && ob.o.kind === "combine") { q.climb_cab = { vehicle: vid, down: true }; delete q.alight; }
          else if (H && H.spec && H.spec.kind === "animal") { q.dismount = { ...(q.alight.to ? { to: q.alight.to } : {}), ...(q.alight.dur ? { dur: q.alight.dur } : {}) }; delete q.alight; }
        }
        // get_in / get_out with the new keys → board / alight (the plain ones keep 99t_get_in_out.js)
        for (const [ok, nk] of [["get_in", "board"], ["get_out", "alight"]]) { const G = q[ok]; if (G && typeof G === "object" && (G.entry || G.how)) { q[nk] = { vehicle: G.vehicle || A.ride, ...G }; delete q[ok]; } }
      }
      // crowds on the vehicle objects
      for (const ob of S.objs.slice()) { const o = ob.o; if (!famB(ob) || famB(ob) === "boat") continue;
        for (const Q of [].concat(o.boarding || [])) planQueue(S, ob, Q, plans);
        for (const Q of [].concat(o.alighting || [])) planSpill(S, ob, Q, plans);
      }
      // single steps in time order
      const todo = [];
      for (const A of S.list) for (const q of (A.do || []).slice()) if (q && !q._bd && !q._bdq && ((q.board && !q.board.boat && q.board.vehicle) || (q.alight && q.alight.vehicle))) todo.push({ A, q });
      todo.sort((a, b) => (a.q.t ?? 0) - (b.q.t ?? 0));
      for (const { A, q } of todo) {
        hidB(q, "_bd", true);
        const B = q.board || q.alight, ob = objB(S, B.vehicle), fam = ob && famB(ob);
        if (!ob || !fam || fam === "boat" || fam === "tw") { (S._bdwarn ||= []).push(`${A.key}: ${q.board ? "board" : "alight"} — no vehicle "${B.vehicle}" (car / van / truck / bus / train / aircraft / helicopter / tank; boats and bikes have board / ashore and mount / dismount)`); continue; }
        if (fam === "v24") addLeaves(S, ob);
        const e = pickEntry(ob, B.entry, B.seat);
        if (e && e.type === "airstair") airstairFor(S, ob, e, B.seat, q.t ?? 0, 1);
        if (e && e.type === "bridge") bridgeFor(S, ob, e, B.seat, q.t ?? 0);
        if (e && e.type === "ladder") ladderFor(S, ob, e, B.seat, q.t ?? 0);
        if (fam === "v24" && e && !e.end && B.side != null) hidB(ob.o, "_bdSide", sideOf(ob, e, B.side, q.t ?? 0));
        const H = B.how === "hoist" && fam === "veh2" ? hoistFor(S, A, ob, q) : null;
        const rec = q.board ? planBoard(S, A, q, B, ob, tk(ob.o.id), plans) : planAlight(S, A, q, B, ob, plans);
        if (H) { if (rec) H.o.until = q.board ? rec.tB + 0.05 : rec.tA + 0.3; else H.o.until = -1; }
      }
      for (const ob of S.objs.slice()) { const o = ob.o; if (o && o.pile && famB(ob) && famB(ob) !== "boat") for (const Q of [].concat(o.pile)) planPile(S, ob, Q); }
      writeDoors(S, plans);
      // in a closed cargo box (van / truck `cargo` seats) a rider is out of sight: hidden while he rides there (the 3-D body draws its box
      // behind cab riders, so a cargo rider would show through it)
      for (const A of S.list) {
        if (!A.ride || !/^cargo/.test(String(A.seat || ""))) continue; const ob = objB(S, A.ride); if (!ob || famB(ob) !== "v24") continue;
        if (!Array.isArray(A.rideOn)) { A.hidden = true; continue; }
        const st = []; for (const [a, b] of A.rideOn) { st.push({ t: Math.max(0, a), hide: true }); if (b < 1e8) st.push({ t: b, show: true }); }
        if (A.rideOn.some(([a]) => a <= 0)) A.hidden = true;
        addSteps(A, st);
      }
      // a planner-written door that stays shut while someone passes
      for (const r of S._bdRec || []) if (r.D && r.own) { const tt = r.kind === "board" ? r.tB : r.tB - 0.1; const ob = objB(S, r.ob); if (ob && doorValue(ob, r.D, tt) < 0.3) (S._bdbad ||= []).push({ code: "NODOOR", t: tt, key: r.key, obj: r.ob, msg: `${r.key} goes through the ${r.e} entry of ${r.ob} at ${tt.toFixed(2)} s but its door (written in the plan) is shut — open it then, or drop the key and let the step open it` }); }
    }
    // the hoist: a cable from the heli's hoist arm (above its door) to his harness; he rides up / down on it
    function hoistFor(S, A, ob, q) {
      const id = `bd_ho_${ob.o.id}_${A.key}`; if (objB(S, id)) return objB(S, id);
      const e = pickEntry(ob, q.board ? q.board.entry : q.alight.entry, null) || {}, arm = [(e.x ?? 20) + 20, (e.y ?? -48) - 110];
      return addObjB(S, { type: "bd_hoist", id, heli: ob.o.id, actor: A.key, arm, at: (q.t ?? 0) - 0.01, until: (q.t ?? 0) + 6, z: 1e5 }, false, "front");
    }
    HOOKS.onMount("boarding", { pre: preBoarding });

    // ---------------------------------------------------------------- 9. the gate (pipeline/h2/board-check.mjs) and foley events
    function check(S, dur) {
      const out = [].concat(S._bdbad || []).map((p) => ({ ...p }));
      for (const w of S._bdwarn || []) out.push({ code: "WARN", t: 0, obj: "-", msg: w });
      dur = dur || S.shotDur || 99;
      // E043 pass D2: an `alight { via }` walks the aisle and out of the canopy door first — its ride ends up to its `dur` after the step's t
      const viaEnd = (q) => q.alight && typeof q.alight === "object" && q.alight.via ? (q.t ?? 0) + (q.alight.dur ?? 3.5) : null;
      const near = (A, t) => (A.do || []).some((q) => (Math.abs((q.t ?? 0) - t) < 0.7 && Object.keys(q).some((k) => STEPPY.test(k))) || (viaEnd(q) != null && t >= (q.t ?? 0) - 0.05 && t <= viaEnd(q) + 0.7)) || (S._bdRec || []).some((r) => r.key === A.key && Math.abs(r.tC - t) < 0.1);
      const riders = (S.list || []).filter((A) => A.ride && typeof A.ride === "string" && Array.isArray(A.rideOn));
      for (const A of riders) {
        const ob = objB(S, A.ride); if (!ob) continue;
        for (const [a, b] of A.rideOn) {
          if (a > 0.05 && a < dur - 0.05 && !near(A, a) && !A.hidden) out.push({ code: "SEATPOP", t: a, key: A.key, obj: A.ride, msg: `${A.key} appears on the ${A.seat || "driver"} seat of ${A.ride} at ${a.toFixed(2)} s with no board / get_in / mount there — write a board step` });
          if (b > 0.05 && b < dur - 0.05 && !near(A, b)) out.push({ code: "LEFT", t: b, key: A.key, obj: A.ride, msg: `${A.key}'s ride on ${A.ride} ends at ${b.toFixed(2)} s with no alight / get_out there — he vanishes off the seat` });
        }
      }
      // two copies of one person: a rider and a ground twin both visible at once
      for (const A of riders.concat((S.list || []).filter((A) => A.ride && !Array.isArray(A.rideOn)))) {
        const base = String(A.who || "").split("@")[0]; if (!base) continue;
        for (const B of S.list || []) {
          if (B === A || B.ride === A.ride || String(B.who || "").split("@")[0] !== base || /^(generic|g\d+)$/.test(base)) continue;
          // one cast entry is often several extras (soldier, dead …): a twin is the only other copy, or a key made from the rider's (leo → leo_g)
          const same = (S.list || []).filter((X) => String(X.who || "").split("@")[0] === base).length, ka = String(A.key), kb = String(B.key);
          if (same > 2 && !(kb.startsWith(ka) || ka.startsWith(kb))) continue;
          if (B.spec && (B.spec.kind === "zombie" || B.spec.kind === "animal")) continue;
          for (let t = 0.05; t < dur; t += 0.25) { if (!ridingAt(A, A.ride, t)) continue; const h = hereB(S, B, t); if (h && !h.hidden) { out.push({ code: "TWIN", t, key: B.key, obj: A.ride, msg: `${B.key} stands on the ground while ${A.key} (the same person) rides ${A.ride} — one actor: alight / board instead of a second copy` }); break; } }
        }
      }
      // two riders on one seat at once
      const bySeat = {};
      for (const A of S.list || []) { if (!A.ride || typeof A.ride !== "string" || A._bdInside || /^(inside|cargo)/.test(String(A.seat || ""))) continue; const k = A.ride + "|" + (A.seat || "driver"); (bySeat[k] ||= []).push(A); }
      for (const [k, L] of Object.entries(bySeat)) if (L.length > 1 && !/inside|cargo|bed|roof|deck|floor|ramp/.test(k)) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const w = (A) => (Array.isArray(A.rideOn) ? A.rideOn : [[-1e9, 1e9]]); const ov = w(L[i]).some(([a, b]) => w(L[j]).some(([c, d]) => Math.min(b, d) - Math.max(a, c) > 0.1)); if (ov && !(L[i].seatDx || L[i].seatDy || L[i].seatDz) && !(L[j].seatDx || L[j].seatDy || L[j].seatDz)) out.push({ code: "SEAT", t: 0, key: L[i].key + "+" + L[j].key, obj: k.split("|")[0], msg: `${L[i].key} and ${L[j].key} sit on the same seat (${k.split("|")[1]}) of ${k.split("|")[0]} at the same time — give one another seat (or seatDx)` }); }
      return out;
    }
    function events(S) { return (S._bdEv || []).slice().sort((a, b) => a.t - b.t); }
    BOARD = { check, events, entriesOf: (S, id) => { const ob = objB(S, id); return ob ? entriesOf(ob) : null; }, records: (S) => (S._bdRec || []).slice(), E24, E2, geo, HOWS };
    if (window.H2Stage) window.H2Stage.BOARD = BOARD;
  }
