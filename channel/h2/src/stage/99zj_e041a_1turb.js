  // ================================================================ H2-E041 ENGINE PASS A · 2. TURBULENCE + the cabin's crowd states (2026-12-01, no motion level)
  // Guide: pipeline/h2/guide/aircraft.md "H2-E041 items — the cabin (engine pass A)". Opt-in: a shot without `stage.turbulence` / these
  // steps / phases / objects draws exactly as before.
  //  stage.turbulence { from? (0), to? (the shot's end), amp? (0..1, 0.6), roll? (deg, 2.6 × amp / 0.6), heave? (px, 20 × amp / 0.6),
  //    drops?: [t | { t, g? (1), dur? (0.9) }]   the cabin falls away and slams back (a big world event: the camera drops and rolls)
  //    lurch?: [{ t, dir? (-1 = toward the nose, screen left), g? (1), dur? (1.1) }]   braking / a crash stop: everything pitches that way
  //    ceiling?: y (stage y of the cabin ceiling; default plates_meta `ceiling`), cam?: false (the cast only), cast?: false (the camera
  //    only), seed? }
  //   · the camera rolls ± `roll` and heaves ± `heave` on a slow irregular swell; each drop sinks it and kicks the roll
  //   · the cast reacts by itself: a SEATED figure sways about the hips and lifts off the cushion on a drop (a `lap_belt` holds it to a
  //     third), a STANDING one sways about the feet, hops on a drop and staggers on a lurch — actor `turb: false` = none, `belted: true`
  //   · it comes in / goes out over 0.6 s at `from` / `to`.
  //  STEP { t, thrown: { to?: "ceiling", ceil? (y), drift? (px along the cabin, ±), land? ("all_fours" | "lie" | pose), rise? (s after
  //    landing, 1.1; false = stays down), hang? (0.16) } } — thrown UP against the ceiling on a drop (flat against it for a beat), down
  //    in a heap, then up on hands and knees. Time it on a `drops` entry.
  //  CROWD PHASES (the engine's phases: `{ at, behavior, … }`)
  //   tumble   { ceil: y, drops?: [t…] (default the block's drops), drift? (px, 70), walls?: [x0, x1], rise? (1.0) } — the dead flung
  //            against the ceiling and the windows "like laundry in a drum": each drop throws every member up spinning, it hits the
  //            ceiling, slides, falls in a heap somewhere else along the deck, gets up again.
  //   luggage  { dir? (1), dist? (px, 420), dur? (1.5), stop?: x (the bulkhead they pile against), spin? } — thrown down the aisle
  //            lying, sliding, tumbling over each other, piled at `stop`.
  //   seated   { pose? ("sit_chair" | "sit_belt_grip" | "sleep_seat"), belted? } — (humans) in their seats; they ride the turbulence.
  //   seat_drop{ spread? (0.3), side? (px: each member's seat is that far to its left / right, alternating), duck? (true) } — "forty
  //            people drop into their seats as if you'd pulled a string": standing in the aisle → sitting (+ ducking), each ≤ `spread` s late.
  //   brace    { spread? (0.3), mix? (true: every third one head on the seat in front) } — the brace position, all at once.
  //  OBJECT loose_items { items?: [{ kind: "cup" | "bottle" | "bag" | "tray" | "pillow" | "book" | "can", x, y }], area?: [x0, y0, x1, y1]
  //    + n? (8), ceil? (y), floor? (y; default each item's y), seed? } — loose things that jump with every drop (up to the ceiling,
  //    spinning, down somewhere else) and slide with every lurch.
  //  H2Stage.E041A.events → turbulence-rumble (bed), cabin-drop, cabin-slam, cabin-lurch, body-ceiling-thud, luggage-slide, seat-drop.
  {
    const X = E37A, { f1, f2, sm } = X, hidT = X.hid;
    X.guard("loose_items");
    const E41 = (window.H2Stage.__E41A = window.H2Stage.__E41A || { fns: [] });
    const TAU = 2 * Math.PI;
    // ---------------------------------------------------------------- the block
    function turbOf(S) {
      if (!S || !S.shot || !S.shot.stage) return null;
      if (S._tb41 !== undefined) return S._tb41;
      const T = S.shot.stage.turbulence; if (!T) return hidT(S, "_tb41", null);
      const amp = T.amp ?? 0.6, r = rng(hash("tb41" + (T.seed ?? S.shot.id ?? "")));
      const N = { from: T.from ?? 0, to: T.to ?? 1e9, amp, roll: T.roll ?? (2.6 * amp) / 0.6, heave: T.heave ?? (20 * amp) / 0.6, cam: T.cam !== false, cast: T.cast !== false,
        drops: (T.drops || []).map((d) => (typeof d === "number" ? { t: d, g: 1, dur: 0.9 } : { t: d.t, g: d.g ?? 1, dur: d.dur ?? 0.9 })).sort((a, b) => a.t - b.t),
        lurch: (T.lurch || []).map((d) => (typeof d === "number" ? { t: d, dir: -1, g: 1, dur: 1.1 } : { t: d.t, dir: d.dir ?? -1, g: d.g ?? 1, dur: d.dur ?? 1.1 })).sort((a, b) => a.t - b.t),
        ceiling: T.ceiling ?? (plateMeta(S.plate) || {}).ceiling, ph: [r() * TAU, r() * TAU, r() * TAU, r() * TAU, r() * TAU, r() * TAU] };
      return hidT(S, "_tb41", N);
    }
    // a drop's pulse (0 → 1 weightless → slammed back a little past 0 → 0) and a lurch's (a hard shove, a rock back, settle)
    const dropW = (u) => (u <= 0 || u >= 1 ? 0 : u < 0.2 ? sm(u / 0.2) : u < 0.48 ? 1 : u < 0.7 ? 1 - sm((u - 0.48) / 0.22) * 1.2 : -0.2 * (1 - (u - 0.7) / 0.3));
    const lurchW = (u) => (u <= 0 || u >= 1 ? 0 : u < 0.16 ? sm(u / 0.16) : u < 0.4 ? 1 - 0.25 * sm((u - 0.16) / 0.24) : 0.75 * (1 - sm((u - 0.4) / 0.6)) * Math.cos((u - 0.4) * 5));
    function turbAt(S, t) {
      const N = turbOf(S); if (!N) return null;
      const k = clamp((t - N.from) / 0.6, 0, 1) * clamp((N.to - t) / 0.6, 0, 1); let w = 0, l = 0;
      for (const d of N.drops) w += d.g * dropW((t - d.t) / d.dur);
      for (const d of N.lurch) l += d.dir * d.g * lurchW((t - d.t) / d.dur);
      if (k <= 0 && !w && !l) return { k: 0, sway: 0, bump: 0, roll: 0, dy: 0, w: 0, l: 0, N };
      const p = N.ph, sway = 0.55 * Math.sin(1.25 * t + p[0]) + 0.3 * Math.sin(2.85 * t + p[1]) + 0.15 * Math.sin(6.3 * t + p[2]);
      const hv = 0.5 * Math.sin(1.7 * t + p[3]) + 0.32 * Math.sin(3.9 * t + p[4]) + 0.18 * Math.sin(8.1 * t + p[5]);
      return { k, sway: sway * k, bump: hv * k, roll: N.roll * sway * k, dy: N.heave * hv * k, w, l, N };
    }
    // ---------------------------------------------------------------- the camera
    HOOKS.onCam("e041a_turbulence", (S, C, c, t, out) => {
      const N = turbOf(S); if (!N || !N.cam) return;
      const Tb = turbAt(S, t), z = Math.max(1, c.z);
      out.roll += Tb.roll + Tb.w * 1.3 * Math.sin(t * 9 + N.ph[0]) + Tb.l * 1.6;
      c.y += (Tb.dy - 26 * Tb.w) / z; c.x += (0.35 * Tb.dy * Math.sin(t * 2.2 + N.ph[1]) + 22 * Tb.l) / z;
      if (Tb.w < -0.02) { c.x += Math.sin(t * 73) * 5 * -Tb.w * 5; c.y += Math.cos(t * 59) * 5 * -Tb.w * 5; } // the slam rattles
    }, 7);
    // ---------------------------------------------------------------- the cast: joints
    const mapJ = (J, R, dAng) => ({ ...J, hip: R(J.hip), neck: R(J.neck), sh: R(J.sh), knee: J.knee.map(R), foot: J.foot.map(R), toe: J.toe.map(R), elbow: J.elbow.map(R), hand: J.hand.map(R), head: { ...J.head, c: R(J.head.c), ang: J.head.ang + (dAng || 0) } });
    const rotAbout = (c, deg) => { const r = deg * D2R, cs = Math.cos(r), sn = Math.sin(r); return (q) => { const x = q[0] - c[0], y = q[1] - c[1]; return [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs]; }; };
    const rotDir = (v, deg) => { const r = deg * D2R; return [v[0] * Math.cos(r) - v[1] * Math.sin(r), v[0] * Math.sin(r) + v[1] * Math.cos(r)]; };
    const upperOnly = (J, c, deg, dy) => { const R = rotAbout(c, deg), T = (q) => { const p = R(q); return [p[0], p[1] + dy]; }, K = (q) => [q[0], q[1] + dy * 0.35];
      return { ...J, hip: [J.hip[0], J.hip[1] + dy], neck: T(J.neck), sh: T(J.sh), up: J.up ? rotDir(J.up, deg) : J.up, knee: J.knee.map(K), elbow: J.elbow.map(T), hand: J.hand.map(T), head: { ...J.head, c: T(J.head.c), ang: J.head.ang + deg } }; };
    const beltedA = (A) => A.belted === true || [...((A.spec && A.spec.body) || []), ...(A.body_add || [])].some((b) => b && b.type === "lap_belt");
    HOOKS.onJoints("e041a_turbulence", (A, st, t, depth, J) => {
      if (!J || !J.hip || !J.head) return J;
      // thrown up against the ceiling (step `thrown`)
      const Th = A && A._th41;
      if (Th) for (const b of Th) {
        const a = t - b.T0; if (a < 0 || a >= b.up + b.hang + b.down) continue;
        const u = a < b.up ? EASE.out(a / b.up) : a < b.up + b.hang ? 1 : 1 - EASE.in((a - b.up - b.hang) / b.down);
        const spin = a < b.up ? -86 * sm(a / b.up) : a < b.up + b.hang ? -86 + 3 * Math.sin(a * 40) : -86 * (1 - sm((a - b.up - b.hang) / b.down)) + 30 * Math.sin(Math.PI * (a - b.up - b.hang) / b.down);
        const R = rotAbout(J.hip, spin), dy = -b.H * u, dx = (b.dx || 0) * ((st && st.face) || A.face || 1) * (a / (b.up + b.hang + b.down));
        return mapJ(J, (q) => { const p = R(q); return [p[0] + dx, p[1] + dy]; }, spin);
      }
      const S = CUR, N = S && turbOf(S); if (!N || !N.cast || A.turb === false) return J;
      if (st && (st.down || st.hidden)) return J;
      const Tb = turbAt(S, t); if (!Tb.k && !Tb.w && !Tb.l) return J;
      const hipH = -J.hip[1], th = [J.knee[0][0] - J.hip[0], J.knee[0][1] - J.hip[1]], level = Math.abs(th[0]) > Math.abs(th[1]) * 0.9;
      const ph = ((A._tbph ?? (A._tbph = (hash("tb" + (A.key || A.who || "")) % 1000) / 1000)) * TAU);
      const own = 0.7 * Tb.sway + 0.3 * Tb.k * Math.sin(2.1 * t + ph), face = (st && st.face) || A.face || 1;
      if (A.turb === "seated" || (A.turb !== "stand" && hipH > 11 && hipH < 42 && level)) { // seated: sways about the hips, lifts off the cushion
        const belt = beltedA(A), lift = Math.max(0, Tb.w) * (belt ? 1.6 : 5.5) + Math.max(0, -Tb.w) * -1.2 + Tb.bump * 0.5;
        return upperOnly(J, J.hip, own * 6 * N.amp / 0.6 + Tb.l * face * 16 * (belt ? 0.7 : 1), -lift);
      }
      if (hipH <= 38) return J; // low on the floor: lying / crouched bodies ride it as they are
      // standing: sways about the feet, a hop on a drop, a stagger on a lurch
      const f = [(J.foot[0][0] + J.foot[1][0]) / 2, Math.max(J.foot[0][1], J.foot[1][1])];
      const R = rotAbout(f, own * 4.2 * N.amp / 0.6 + Tb.l * 11 * face), dy = -2.4 * Math.max(0, Tb.w) + 1.6 * Math.max(0, -Tb.w), dx = Tb.l * 5 * face;
      return mapJ(J, (q) => { const p = R(q); return [p[0] + dx, p[1] + dy]; }, own * 4.2 * N.amp / 0.6 + Tb.l * 11 * face);
    });
    // ---------------------------------------------------------------- mount: `thrown`, the crowd phases, events
    const MINE = new Set(["tumble", "luggage", "seated", "seat_drop", "brace"]);
    const usesMine = (C) => MINE.has(C.behavior) || (C.phases || []).some((p) => MINE.has(p.behavior));
    const evT = (S) => (S._e41tb || hidT(S, "_e41tb", []));
    const frac = (m, k) => ((m.ph * (k || 7)) % 1 + 1) % 1;
    const SITL = () => [{ ik: [21, 0], bend: "up" }, { ik: [19, 0], bend: "up" }];
    function seatPose(name, sw) { const p = poseOf(name); if (p.lean != null) p.lean += 1.2 * sw; return p; }
    // where a tumble member is at tz: { x, lift (px), rot, pose, air }
    function tumbleAt(S, C, P, m, x0, y0, ms, tz) {
      const N = turbOf(S), drops = (P.drops || (N ? N.drops.map((d) => d.t) : [])).filter((d) => d >= (P.at > -1e8 ? P.at : -1e9) - 0.01);
      const ceil = P.ceil ?? (N && N.ceiling) ?? y0 - 125 * ms, Hpx = Math.max(20, y0 - ceil - 30 * ms), drift = P.drift ?? 70, walls = P.walls || [-1e9, 1e9];
      let x = x0, out = { x, lift: 0, rot: 0, pose: null, air: false, heap: 0 };
      for (let i = 0; i < drops.length; i++) {
        const d0 = drops[i] + frac(m, 3 + i) * 0.14, a = tz - d0; if (a < 0) break;
        const up = 0.2 + 0.1 * frac(m, 5 + i), hang = 0.12 + 0.3 * frac(m, 11 + i), down = 0.3, lie = (P.rise ?? 1.0) * (0.7 + 0.8 * frac(m, 13 + i)), dir = frac(m, 17 + i) < 0.5 ? -1 : 1, dx = dir * drift * (0.4 + 0.9 * frac(m, 19 + i)) * ms / 2;
        const xe = clamp(x + dx, walls[0], walls[1]), spin = (frac(m, 23 + i) < 0.5 ? -1 : 1) * (200 + 240 * frac(m, 29 + i)), end = frac(m, 31 + i) < 0.5 ? 90 : -90;
        if (a < up) { const u = EASE.out(a / up); out = { x: lerp(x, lerp(x, xe, 0.4), u), lift: Hpx * u, rot: spin * 0.45 * u, pose: POSE.thrown_up(), air: true, heap: 0 }; break; }
        if (a < up + hang) { const u = (a - up) / hang; out = { x: lerp(lerp(x, xe, 0.4), lerp(x, xe, 0.7), u), lift: Hpx, rot: spin * 0.45 + 8 * Math.sin(a * 30), pose: POSE.ceiling_flat(), air: true, heap: 0 }; break; }
        if (a < up + hang + down) { const u = EASE.in((a - up - hang) / down); out = { x: lerp(lerp(x, xe, 0.7), xe, u), lift: Hpx * (1 - u), rot: lerp(spin * 0.45, end, u), pose: POSE.thrown_up(), air: true, heap: 0 }; break; }
        x = xe;
        if (a < up + hang + down + lie) { out = { x, lift: 0, rot: 0, pose: end > 0 ? POSE.lie_front() : POSE.lie_back(), air: false, heap: 1, land: a - (up + hang + down) }; continue; }
        const ur = clamp((a - up - hang - down - lie) / 0.9, 0, 1);
        out = { x, lift: 0, rot: 0, pose: null, air: false, heap: 0, riseU: ur, from: end > 0 ? POSE.lie_front() : POSE.lie_back() };
      }
      return out;
    }
    function hook41(S, C, m, mi, tz, plate) {
      const ph = crowdPhases(C); let i = 0; for (let k = 1; k < ph.length; k++) if (tz >= ph[k].at) i = k;
      const P = i === 0 ? { ...C, ...ph[0] } : ph[i], beh = P.behavior; if (!MINE.has(beh)) return null;
      const cs = crowdState(C, m, tz), x = cs.x, y = cs.y, ms = scaleAt(plate, y, x, C.ground) * (C.scale || 1), z = C.kind === "zombie";
      const t0 = P.at > -1e8 ? P.at : -60, sw = Math.sin((tz / m.per) * TAU + m.ph), Tb = turbAt(S, tz) || { k: 0, w: 0, l: 0, sway: 0, bump: 0, N: { amp: 0.6 } };
      let face = P.face !== undefined ? phaseFace(P, x, m.face) : m.face;
      if (beh === "tumble") {
        const R = tumbleAt(S, C, P, m, x, y, ms, tz); let pose = R.pose, J = null;
        if (!pose) { if (R.riseU != null && R.riseU < 1) { J = blendJ(joints(R.from), joints(POSE.z_stand()), sm(R.riseU)); pose = POSE.z_stand(); } else { pose = POSE.z_stand(); pose.sway = 3 * sw; pose.lean = (pose.lean || 0) + 6 * Tb.sway; } }
        else if (R.air) pose = { ...pose, rot: R.rot, pivot: [0, -50], lift: 0 };
        m.cy = y;
        draw(m.F, { x: R.x, y: y - R.lift, s: ms, face, pose, joints: J || undefined, expr: "zombie", t: tz, noShadow: R.air });
        return true;
      }
      if (beh === "luggage") {
        const dir = P.dir ?? 1, dur = (P.dur ?? 1.5) * (0.8 + 0.4 * frac(m, 5)), d0 = t0 + frac(m, 3) * 0.25, u = clamp((tz - d0) / dur, 0, 1), e = EASE.out(u);
        let xe = x + dir * (P.dist ?? 420) * (0.75 + 0.5 * frac(m, 7));
        let lift = 0;
        if (P.stop != null) { // the pile against the bulkhead: nearest the stop first, the later ones on top
          const rank = (C._lg41 || (C._lg41 = (() => { const o = C._m41.map((q, k) => [k, dir * q.x]).sort((a, b) => b[1] - a[1]); const r = []; o.forEach(([k], n) => (r[k] = n)); return r; })()))[mi] || 0;
          xe = P.stop - dir * (14 + (rank % 5) * 17 + Math.floor(rank / 5) * 6) * ms; lift = Math.floor(rank / 5) * 9 * ms * sm(clamp((u - 0.7) / 0.3, 0, 1));
          if (dir * (xe - x) < 0) xe = x;
        }
        const X1 = lerp(x, xe, e), lying = frac(m, 9) < 0.5 ? POSE.lie_back() : POSE.lie_front(), spin = (P.spin ?? 1) * (u > 0 && u < 1 ? 26 * Math.sin(u * Math.PI * (2 + 2 * frac(m, 11))) * (1 - u) : 0);
        let pose, J = null;
        if (u <= 0) { pose = z ? POSE.z_stand() : POSE.stand(); }
        else if (u < 0.16) { J = blendJ(joints(z ? POSE.z_stand() : POSE.stand()), joints(lying), sm(u / 0.16)); pose = lying; }
        else pose = { ...lying, rot: (lying.rot || 0) + spin };
        m.cy = y;
        draw(m.F, { x: X1, y: y - lift, s: ms, face: dir, pose, joints: J || undefined, expr: z ? "zombie" : "terrified", t: tz, noShadow: false });
        return true;
      }
      // ---- the living in their seats
      const prev = i > 0 ? ph[i - 1] : null, pb = prev && prev.behavior, belt = P.belted !== false;
      const sitName = P.pose && /sit|sleep|seat/.test(P.pose) ? P.pose : "sit_chair";
      const ride = (p) => { // a seated pose riding the turbulence
        const lift = Math.max(0, Tb.w) * (belt ? 1.6 : 5.5) + Tb.bump * 0.5, own = 0.7 * Tb.sway + 0.3 * Tb.k * Math.sin(2.1 * tz + m.ph * 3);
        return { ...p, lean: (p.lean || 0) + own * 6 * (Tb.N.amp || 0.6) / 0.6 + Tb.l * face * 14, bob: (p.bob || 0) - lift, ht: (p.ht || 0) + own * 4 };
      };
      // `seats: [[x, y], …]` (on the crowd or the phase): member k sits in seat k (the hip's floor point) — else where it stands (+ `side`)
      const seats = P.seats || C.seats, seat = Array.isArray(seats) && seats.length ? seats[mi % seats.length] : null, sideOf = (Q) => (Q && Q.side ? (mi % 2 ? 1 : -1) * Q.side : 0);
      let pose, J = null, X1 = seat ? seat[0] : x, Y1 = seat ? seat[1] ?? y : y, expr = P.expr || "worried";
      const V54 = (p) => (S.m54 && (m.view === "back" || m.view === "front") && p && !p.view ? { ...p, view: m.view } : p); // motion 54 (99zo_e041B_seat.js): seen from behind / the front
      if (beh === "seated") { pose = ride(seatPose(sitName, sw)); if (/sleep/.test(sitName)) expr = P.expr || "sleeping"; }
      else if (beh === "seat_drop") {
        const d0 = t0 + frac(m, 7) * (P.spread ?? 0.3), u = clamp((tz - d0) / (P.blend ?? 0.26), 0, 1);
        const A = breathe(POSE.stand(), tz, m.F.id), B = P.duck === false ? seatPose("sit_chair", sw) : POSE.brace_seat();
        X1 = lerp(x, seat ? seat[0] : x + sideOf(P), sm(u)); Y1 = lerp(y, seat ? seat[1] ?? y : y, sm(u)); pose = u >= 1 ? ride(B) : u <= 0 ? A : B; if (u > 0 && u < 1) J = blendJ(joints(V54(A)), joints(V54(B)),EASE.in(u));
        expr = u > 0 ? "scared" : expr;
      } else { // brace
        const d0 = t0 + frac(m, 7) * (P.spread ?? 0.3), u = clamp((tz - d0) / (P.blend ?? 0.22), 0, 1), fwd = P.mix !== false && mi % 3 === 2;
        const A = pb === "seat_drop" && (prev.duck !== false) ? POSE.brace_seat() : seatPose(sitName, sw), B = fwd ? POSE.brace_seat_fwd() : POSE.brace_seat();
        pose = u >= 1 ? ride(B) : u <= 0 ? ride(A) : B; if (u > 0 && u < 1) J = blendJ(joints(V54(A)), joints(V54(B)),sm(u));
        if (!seat && pb === "seat_drop") X1 = x + sideOf(prev);
        expr = u > 0 ? "terrified" : expr;
      }
      m.cy = Y1;
      pose = V54(pose);
      draw(m.F, { x: X1, y: Y1, s: scaleAt(plate, Y1, X1, C.ground) * (C.scale || 1), face, pose, joints: J || undefined, expr, t: tz, noShadow: false });
      return true;
    }
    HOOKS.onMount("e041a_turbulence", {
      pre(S) {
        // step `thrown`
        for (const A of S.list || []) {
          if (!(A.do || []).some((q) => q && q.thrown && !q._e41t)) continue;
          A.do = A.do.map((q) => (q && typeof q === "object" ? Object.defineProperties({}, Object.getOwnPropertyDescriptors(q)) : q));
          const add = [], N = turbOf(S); if (!A._th41) hidT(A, "_th41", []);
          for (const q of A.do) {
            if (!q || !q.thrown || q._e41t) continue; hidT(q, "_e41t", true);
            const W = q.thrown === true ? {} : q.thrown, T0 = q.t ?? 0, [px, py] = posBefore(A, T0), sc = scaleAt(S.plate, py, px) * ((A.spec && A.spec.height) || 1);
            const ceil = W.ceil ?? (N && N.ceiling) ?? py - 128 * sc, Hu = Math.max(8, (py - ceil) / sc - 62); // the hip ends ≈ 14 units under the ceiling, the body flat along it
            const b = { T0, up: 0.24, hang: W.hang ?? 0.16, down: 0.3, H: Hu, dx: (W.drift || 0) / sc };
            A._th41.push(b);
            const tl = T0 + b.up + b.hang + b.down, land = W.land === "lie" ? "lie_front" : W.land || "all_fours";
            add.push({ t: T0, pose: "thrown_up", blend: 0.1, expr: "terrified" }, { t: T0 + b.up - 0.03, pose: "ceiling_flat", blend: 0.08 }, { t: T0 + b.up + b.hang, pose: "thrown_up", blend: 0.12 }, { t: tl - 0.07, pose: land, blend: 0.1, expr: "scared" });
            if (W.drift) add.push({ t: tl, go: { to: [Math.round(px + W.drift), py], dur: 0.02, pose: land, ease: "none" } });
            if (W.rise !== false && !W.land) add.push({ t: tl + (W.rise ?? 1.1), pose: "kneel_spent", blend: 0.5 });
            evT(S).push({ T: T0 + b.up, g: "body-ceiling-thud", x: px, vol: 0.8, why: "thrown against the ceiling", key: A.key }, { T: tl, g: "body-floor-thud", x: px + (W.drift || 0), vol: 0.75, why: "comes down in a heap", key: A.key });
          }
          for (const s of add) hidT(s, "_e41t", true);
          A.do = A.do.concat(add).sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
        }
        const N = turbOf(S); if (!N) return;
        if (!S._e41tbev) { hidT(S, "_e41tbev", true);
          const end = Math.min(N.to, (S.shot.end ?? 0) - (S.shot.start ?? 0) || 60);
          for (let T = Math.max(0, N.from); T < end; T += 3) evT(S).push({ T, g: "turbulence-rumble", vol: 0.35 + 0.45 * N.amp, why: "turbulence", dur: 3 });
          for (const d of N.drops) evT(S).push({ T: d.t, g: "cabin-drop", vol: 0.5 + 0.3 * d.g, why: "the cabin drops" }, { T: d.t + d.dur * 0.62, g: "cabin-slam", vol: 0.6 + 0.3 * d.g, why: "the cabin slams back" });
          for (const d of N.lurch) evT(S).push({ T: d.t, g: "cabin-lurch", vol: 0.6 + 0.3 * d.g, why: "the cabin lurches" });
        }
      },
      post(S) {
        (S.crowds || []).forEach((cw) => {
          const C = cw.C; if (!C || C.kind === "animal" || !usesMine(C)) return;
          hidT(C, "_m41", cw.m); hidT(C, "_lg41", null);
          const prev = C._e25 && C._e25.__e41 ? C._e25.__prev : C._e25;
          const fn = (C2, m, mi, tz, plate, z) => { const r = hook41(S, C2, m, mi, tz, plate); if (r) return r; return prev ? prev(C2, m, mi, tz, plate, z) : null; };
          fn.__e41 = true; fn.__prev = prev; C._e25 = fn;
          if (!C._ev41) { hidT(C, "_ev41", true); for (const p of crowdPhases(C)) { if (p.behavior === "luggage") evT(S).push({ T: Math.max(0, p.at), g: "luggage-slide", x: (C.area[0] + C.area[2]) / 2, vol: 0.8, why: "bodies thrown down the aisle" }); if (p.behavior === "seat_drop") evT(S).push({ T: Math.max(0, p.at) + 0.15, g: "seat-drop", x: (C.area[0] + C.area[2]) / 2, vol: 0.7, why: "everyone drops into their seats" }); if (p.behavior === "tumble") { const N = turbOf(S); for (const d of p.drops || (N ? N.drops.map((q) => q.t) : [])) evT(S).push({ T: d + 0.28, g: "body-ceiling-thud", x: (C.area[0] + C.area[2]) / 2, vol: 0.7, why: "the dead hit the ceiling" }); } } }
        });
      },
    });
    E41.fns.push((S) => (S._e41tb || []).slice());
    // ---------------------------------------------------------------- loose_items
    const ITEM = {
      cup: (s) => ({ d: `M${f1(-2.2 * s)},${f1(-5 * s)} L${f1(2.2 * s)},${f1(-5 * s)} L${f1(1.6 * s)},0 L${f1(-1.6 * s)},0 Z`, fill: "#f1efe8" }),
      can: (s) => ({ d: `M${f1(-1.7 * s)},${f1(-5.4 * s)} L${f1(1.7 * s)},${f1(-5.4 * s)} L${f1(1.7 * s)},0 L${f1(-1.7 * s)},0 Z`, fill: "#c8362c" }),
      bottle: (s) => ({ d: `M${f1(-1.6 * s)},0 L${f1(-1.6 * s)},${f1(-6 * s)} L${f1(-0.7 * s)},${f1(-7.6 * s)} L${f1(-0.7 * s)},${f1(-9.6 * s)} L${f1(0.7 * s)},${f1(-9.6 * s)} L${f1(0.7 * s)},${f1(-7.6 * s)} L${f1(1.6 * s)},${f1(-6 * s)} L${f1(1.6 * s)},0 Z`, fill: "#9ccbe0" }),
      bag: (s) => ({ d: `M${f1(-8 * s)},0 L${f1(-8.6 * s)},${f1(-9 * s)} C${f1(-8 * s)},${f1(-12 * s)} ${f1(8 * s)},${f1(-12 * s)} ${f1(8.6 * s)},${f1(-9 * s)} L${f1(8 * s)},0 Z M${f1(-3 * s)},${f1(-11 * s)} C${f1(-3 * s)},${f1(-15 * s)} ${f1(3 * s)},${f1(-15 * s)} ${f1(3 * s)},${f1(-11 * s)}`, fill: "#51607a" }),
      tray: (s) => ({ d: `M${f1(-7.5 * s)},${f1(-1.6 * s)} L${f1(7.5 * s)},${f1(-1.6 * s)} L${f1(6.6 * s)},0 L${f1(-6.6 * s)},0 Z`, fill: "#8d949b" }),
      pillow: (s) => ({ d: `M${f1(-5.5 * s)},${f1(-0.4 * s)} C${f1(-7 * s)},${f1(-4 * s)} ${f1(-4 * s)},${f1(-5.6 * s)} 0,${f1(-5 * s)} C${f1(4 * s)},${f1(-5.6 * s)} ${f1(7 * s)},${f1(-4 * s)} ${f1(5.5 * s)},${f1(-0.4 * s)} Z`, fill: "#e9e6dc" }),
      book: (s) => ({ d: `M${f1(-4 * s)},${f1(-1.8 * s)} L${f1(4 * s)},${f1(-1.8 * s)} L${f1(4 * s)},0 L${f1(-4 * s)},0 Z`, fill: "#7a4a3a" }),
    };
    const KINDS = Object.keys(ITEM);
    OBJ.loose_items = {
      keys: X.keys("items", "area", "n", "ceil", "floor", "s", "drift"),
      make(g, o, id) { return { G: el("g", {}, g), L: [] }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !S) return;
        if (!E.items) {
          const r = rng(hash("li41" + (o.seed ?? o.id ?? "") + (S.shot.id || ""))), A = o.area || [300, 880, 1600, 880], L = (o.items || []).map((q) => ({ ...q }));
          if (!o.items) for (let k = 0; k < (o.n ?? 8); k++) L.push({ kind: KINDS[Math.floor(r() * KINDS.length)], x: lerp(A[0], A[2], r()), y: lerp(A[1], A[3], r()) });
          E.items = L.map((q, k) => ({ ...q, k, r: [r(), r(), r(), r(), r(), r()] }));
          for (const q of E.items) q.p = el("path", { stroke: INK, "stroke-linejoin": "round", "stroke-linecap": "round" }, E.G);
        }
        const N = turbOf(S), drops = N ? N.drops : [], lur = N ? N.lurch : [];
        for (const q of E.items) {
          const fy = o.floor ?? q.y, sc = o.s ?? scaleAt(S.plate, fy, q.x), ceil = o.ceil ?? (N && N.ceiling) ?? fy - 125 * sc, Hpx = Math.max(10, q.y - ceil - 8 * sc);
          let x = q.x, y = q.y, rot = 0;
          drops.forEach((d, i) => {
            const fr = (n) => (q.r[(i + n) % 6] * (3 + n * 1.7 + i)) % 1, d0 = d.t + fr(1) * 0.1, a = t - d0; if (a < 0) return;
            const up = 0.22 + 0.12 * fr(2), hang = 0.1 + 0.2 * fr(3), down = 0.34, dx = (fr(4) - 0.5) * 2 * (o.drift ?? 90) * sc / 2.4, hgt = Hpx * (0.55 + 0.45 * fr(5)) * Math.min(1, d.g), land = y === q.y ? fy : y;
            if (a < up) { const u = EASE.out(a / up); x += dx * 0.4 * u; y = lerp(y, land - hgt, u); rot = 300 * fr(0) * u; }
            else if (a < up + hang) { x += dx * (0.4 + 0.3 * (a - up) / hang); y = land - hgt; rot = 300 * fr(0) + 20 * Math.sin(a * 20); }
            else if (a < up + hang + down) { const u = EASE.in((a - up - hang) / down); x += dx * (0.7 + 0.3 * u); y = lerp(land - hgt, fy, u); rot = lerp(300 * fr(0), fr(2) < 0.5 ? 90 : 0, u); }
            else { x += dx; y = fy; const b = a - up - hang - down; rot = (fr(2) < 0.5 ? 90 : 0) + (b < 0.3 ? 14 * Math.sin(b * 30) * (1 - b / 0.3) : 0); }
          });
          for (const d of lur) { const a = t - d.t; if (a < 0) continue; x += d.dir * d.g * (60 + 120 * q.r[1]) * sc / 2.4 * EASE.out(clamp(a / (d.dur * 0.8), 0, 1)); }
          const sh = (ITEM[q.kind] || ITEM.cup)(sc * 0.95);
          q.p.setAttribute("d", sh.d); q.p.setAttribute("fill", q.color || sh.fill); q.p.setAttribute("stroke-width", f2(clamp(0.6 * sc, 0.8, 2)));
          q.p.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(rot)})`);
        }
      },
    };
    window.H2Stage.__E41A.turb = { of: turbOf, at: turbAt };
  }
  // ---- H2-E041 pass A · turbulence END
