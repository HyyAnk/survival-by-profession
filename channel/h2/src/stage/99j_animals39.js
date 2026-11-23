  // ================================================================ ANIMALS PASS 1, 2026-11-23 (owner: "làm gói 1 trước") — stage side
  // Guide: pipeline/h2/guide/animals-farm-site.md "Animals pass 1 (2026-11-23)". All opt-in (new steps / a new species):
  //  - a HORSE's go without dur / speed moves at a horse's pace (walk × 1.15, trot × 1.6, run × 1.9 of a person's)
  //  - riders: actor `ride: "<animal key>"` (on it from the start) and steps `mount: { horse?, dur? (0.8) }` / `dismount: { dur? (0.7),
  //    to?: [x, y] }`: the rider sits on the saddle point every frame (rising and dipping with the gait, tilting with a rear / buck),
  //    `ride_horse` at a walk / trot, `ride_gallop` at a gallop; a named pose on the rider keeps the ride legs (aim poses too)
  //  - dogs: steps `bite: { target, part?: "leg" | "arm", hold? (1.2), pull? (14 units), topple?: true, getup?, lunge?: false, after? }`,
  //    `bark_at: { target, dur? (1.6), rate? }`, `knocked: { by?, dir?, dist? (70), getup? (1.2) }`
  let H2_ANIM39 = null;
  {
    const HORSE_PACE = { walk: 1.15, trot: 1.6, run: 1.9, sprint: 1.9 };
    const isAnimal = (A) => !!(A && A.spec && A.spec.kind === "animal");
    const hsOf39 = (S, A, y) => (A.s || scaleAt(S.plate, y)) * (A.spec.height || 1);
    function pre(S) {
      // 1) horses at a horse's pace
      for (const A of S.list) if (isAnimal(A) && A.spec.species === "horse") for (const q of A.do || []) if (q.go && q.go.dur == null && q.go.speed == null) { const g = q.go.gait || "walk"; q.go = { ...q.go, speed: Math.round((SPEED[g] || 95) * (HORSE_PACE[g] || 1)) }; }
      // 2) riders
      for (const A of S.list) {
        if (isAnimal(A)) continue;
        const rideKey = typeof A.ride === "string" && isAnimal(S.actors[A.ride]) ? A.ride : null;
        const steps = (A.do || []).filter((q) => typeof q.t === "number" && (q.mount || q.dismount)).sort((a, b) => a.t - b.t);
        if (!steps.length && !rideKey) continue;
        const M = { horse: rideKey, wins: [], up: [], down: [] };
        let on = rideKey ? -1e9 : null;
        for (const q of steps) {
          if (q.mount) { const K = q.mount === true ? {} : q.mount; if (K.horse) M.horse = K.horse; M.up.push({ t: q.t, dur: K.dur ?? 0.8 }); on = q.t; }
          if (q.dismount) { const K = q.dismount === true ? {} : q.dismount, dur = K.dur ?? 0.7; if (on != null) M.wins.push([on, q.t + dur]); M.down.push({ t: q.t, dur, to: K.to }); on = null; }
        }
        if (on != null) M.wins.push([on, 1e9]);
        const H = M.horse && S.actors[M.horse]; if (!isAnimal(H)) continue;
        const add = [];
        for (const d of M.down) { // where it lands: beside the horse where it stands then; the rider's own walks carry on from there
          const [hx, hy] = posBefore(H, d.t + d.dur), f = faceBefore(H, d.t) || 1, hs = hsOf39(S, H, hy);
          d.land = Array.isArray(d.to) ? d.to : [hx - f * 20 * hs, hy];
          add.push({ t: d.t + d.dur - 0.002, go: { to: d.land, dur: 0.001 } }, { t: d.t + d.dur - 0.001, pose: "stand", blend: 0.25 });
        }
        if (add.length) A.do = [...(A.do || []), ...add].sort((a, b) => a.t - b.t);
        Object.defineProperty(A, "_mt39", { value: M, configurable: true, enumerable: false });
      }
      // 3) dogs
      for (const D of S.list) {
        if (!isAnimal(D)) continue;
        const extra = [];
        for (const q of D.do || []) {
          if (typeof q.t !== "number") continue;
          if (q.bite) bite39(S, D, q, extra);
          if (q.bark_at) { const K = q.bark_at === true ? {} : q.bark_at, B = K.target && S.actors[K.target], T = q.t, dur = K.dur ?? 1.6, jaw = ["labrador", "terrier"].includes(D.spec.species);
            if (B) { const [bx] = posBefore(B, T), [dx] = posBefore(D, T); extra.push({ t: T, face: Math.sign(bx - dx) || 1 }); }
            extra.push({ t: T, cycle: { name: jaw ? "woof" : "bark", rate: K.rate ?? (jaw ? 1.6 : 2.5) } }, { t: T + dur, cycle: null, pose: "alert", blend: 0.2 }); }
          if (q.knocked) { const K = q.knocked === true ? {} : q.knocked, T = q.t; let [dx, dy] = posBefore(D, T); const hs = hsOf39(S, D, dy), B = K.by && S.actors[K.by];
            let dir = K.dir ?? -(faceBefore(D, T) || 1), fD = faceBefore(D, T) || 1;
            if (B) { // weak-spot pass: knocked BY a figure — the dog is in its reach (it springs in first when it is not) and that figure swats
              const [bx, by] = posBefore(B, T), side = Math.sign(dx - bx) || -1, reach = 42 * hsOf39(S, B, by);
              if (Math.abs(dx - bx) > reach + 6 * hs) { const to = [bx + side * reach, by]; extra.push({ t: T - 0.4, go: { to, dur: 0.34, pose: "lunge", face: -side } }); dx = to[0]; dy = to[1]; }
              fD = -side; if (K.dir == null) dir = side;
              (B.do ||= []).push({ t: T - 0.2, pose: B.spec && B.spec.kind === "zombie" ? "z_reach_down" : "kick", blend: 0.14 }, { t: T + 0.45, pose: poseBefore(B, T - 0.25) || "stand", blend: 0.3 }); B.do.sort((a, b) => a.t - b.t);
            }
            const dist = (K.dist ?? 70) * hs;
            extra.push({ t: T, go: { to: [dx + dir * dist, dy], dur: 0.42, pose: "fall", face: fD, arc: 22 * hs } }, { t: T + 0.43, pose: "lie", blend: 0.12 });
            if (K.getup !== false) extra.push({ t: T + 0.43 + (K.getup ?? 1.2), pose: "stand", blend: 0.35 }); }
        }
        if (extra.length) D.do = [...(D.do || []), ...extra].sort((a, b) => a.t - b.t);
      }
    }
    // a dog's bite: it lunges in (a leap, jaws open), shuts its jaws on the leg (or, reared up, the arm), braces back and tugs — the dead one
    // jerks and is dragged toward it; `topple` pulls it down (a knockdown: it sits down hard and gets up). Never a kill (head blows kill).
    function bite39(S, D, q, extra) {
      const K = q.bite, T = q.t, B = S.actors[K.target]; if (!B) return;
      const high = K.part === "arm" || K.part === "hand", hold = K.hold ?? 1.2, bp = high ? "bite_high" : "bite_pull";
      const [bx, by] = posBefore(B, T), fb = faceBefore(B, T) || 1, hb = hsOf39(S, B, by);
      const [dx0] = posBefore(D, T - 0.6), f = Math.sign(bx - dx0) || 1, hD = hsOf39(S, D, by);
      const P = [bx + (high ? fb * 10 : -f * 3) * hb, by]; // the part's x (the near calf / the forearm reaching out)
      const pts = window.H2.animalPts(D.spec, bp), spot = [P[0] - f * pts.mouth[0] * hD, by];
      // weak-spot pass: an arm bite by a dog too small to reach it reared up — it leaps and HANGS off the forearm by its jaws (attached to the
      // dead one, legs dangling, drawn in front of it), drops off at the end
      if (high && by + pts.mouth[1] * hD > by - 40 * hb) {
        const ph = window.H2.animalPts(D.spec, "bite_hang"), armY = by - 44 * hb, root = [P[0] - f * ph.mouth[0] * hD, armY - ph.mouth[1] * hD];
        if (K.lunge !== false) { const d0 = Math.abs(root[0] - dx0), dur = clamp(d0 / 620, 0.2, 0.55); extra.push({ t: T - dur, go: { to: [root[0], by], dur, pose: "lunge", face: f } }); }
        extra.push({ t: T, attach: { to: K.target, dx: root[0] - bx, dy: root[1] - by, blend: 0.1 }, pose: "bite_hang", blend: 0.08, face: f });
        extra.push({ t: T + hold, attach: null }, { t: T + hold + 0.01, go: { to: [root[0], by], dur: 0.24, pose: "fall", face: f } }, { t: T + hold + 0.26, cycle: { name: "snarl", rate: 1.8 } }, { t: T + hold + 0.26 + (K.after ?? 1.4), cycle: null, pose: "alert", blend: 0.3 });
        (D._hang39 ||= []).push([T, T + hold, K.target]);
        (B.do ||= []).push({ t: T, struggle: { dur: hold, amp: 6, rate: 2.2, lean: 4 } });
        if (K.topple) B.do.push({ t: T + hold, hit: { kind: "melee", weight: "heavy", pt: "chest", down: "back", getup: K.getup ?? 1.4, push: 8, dir: -f, fx: false } });
        B.do.sort((a, b) => a.t - b.t);
        return;
      }
      const dist = Math.abs(spot[0] - dx0), lunge = K.lunge !== false && dist > 6 * hD;
      if (lunge) { const dur = clamp(dist / 620, 0.2, 0.55); extra.push({ t: T - dur, go: { to: spot, dur, pose: "lunge", face: f } }); }
      else extra.push({ t: T - 0.15, face: f });
      extra.push({ t: T, pose: bp, blend: 0.08 });
      const pull = K.pull ?? 14;
      if (pull > 0) { extra.push({ t: T + 0.12, go: { to: [spot[0] - f * pull * hb, spot[1]], dur: Math.max(0.3, hold - 0.12), pose: bp, face: f } }); (B.do ||= []).push({ t: T + 0.12, slide: { d: pull, dir: -f, dur: Math.max(0.3, hold - 0.12) } }); }
      (B.do ||= []).push({ t: T, struggle: { dur: hold, amp: 4, rate: 2.6, lean: 3 } });
      if (K.topple) B.do.push({ t: T + hold, hit: { kind: "melee", weight: "heavy", pt: "chest", down: "back", getup: K.getup ?? 1.4, push: 8, dir: -f, fx: false } });
      B.do.sort((a, b) => a.t - b.t);
      extra.push({ t: T + hold, cycle: { name: "snarl", rate: 1.8 } }, { t: T + hold + (K.after ?? 1.4), cycle: null, pose: "alert", blend: 0.3 }); // holding its ground, snapping
    }
    // weak-spot pass: an animal's VIEW now — `view: "front" | "back" | "side" | "auto"` on the actor, steps { t, view }, and at motion 39 (or
    // view "auto") a walk / run mostly along the depth turns it head-on (coming down the screen) / from behind (going up it). Also the z of a
    // dog hanging off an arm (in front of the one it hangs on).
    function viewAt(S, A, cur, t) {
      let v = A.view ?? null;
      for (const q of A.do || []) { if (typeof q.t !== "number" || q.t > t) break; if (q.view !== undefined) v = q.view; }
      if (v === "front" || v === "back") return v;
      if (v === "side") return null;
      if ((v === "auto" || S.m39) && cur.moving && cur.moving.from && cur.moving.to) { const dx = cur.moving.to[0] - cur.moving.from[0], dy = cur.moving.to[1] - cur.moving.from[1]; if (Math.abs(dy) > 1.2 * Math.abs(dx) && Math.abs(dy) > 8) return dy > 0 ? "front" : "back"; }
      return null;
    }
    function view(S, A, cur, t) {
      if (A._hang39) for (const [a, b, k] of A._hang39) if (t >= a && t < b && S.actors[k] && S.actors[k].cur) cur.z = S.actors[k].cur.y + 1;
      const v = viewAt(S, A, cur, t);
      return v ? { view: v } : {};
    }
    // the rider on the saddle (renderShot, after the rider's own state): every frame from the horse's own state and gait pose
    function ride(S, A, cur, t) {
      const M = A._mt39, H = S.actors[M.horse];
      if (!H || !M.wins.some(([a, b]) => t >= a && t < b)) return;
      const hc = actorState(H, aClock(H, t), S.plate), sH = hc.rideS || hc.sNow || 1, hsH = sH * (H.spec.height || 1), f = hc.face || 1;
      const hv = viewAt(S, H, hc, t), ap = animalPoseAt(H, hc, t, sH), pts = window.H2.animalPts(H.spec, ap, hv);
      let x = hc.x + (hv ? 0 : f * pts.saddle[0] * hsH), y = hc.y + pts.saddle[1] * hsH;
      const gal = !!(hc.moving && /run|sprint/.test(hc.moving.gait || ""));
      let base = hv === "front" ? "ride_horse_front" : hv === "back" ? "ride_horse_back" : gal ? "ride_gallop" : "ride_horse", tween = false;
      for (const u of M.up) if (t >= u.t && t < u.t + u.dur) { const k = smooth((t - u.t) / u.dur); x = cur.x + (x - cur.x) * k; y = cur.y + (y - cur.y) * k - Math.sin(k * Math.PI) * 10 * hsH; base = k < 0.75 ? "horse_mount" : base; tween = true; }
      for (const d of M.down) if (t >= d.t && t < d.t + d.dur) { const k = smooth((t - d.t) / d.dur); x = x + (d.land[0] - x) * k; y = y + (d.land[1] - y) * k - Math.sin(k * Math.PI) * 8 * hsH; base = k < 0.7 ? "horse_mount" : "stand"; tween = true; }
      cur.x = x; cur.y = y; cur.face = f * (A.rideFace || 1); cur.rideS = sH; cur.z = hc.y + (hv === "front" ? -1 : 1); cur.moving = null; cur.cyc = null; // head-on: the rider sits behind the horse's head and neck
      if (pts.tilt && !hv) cur.rideRot = f * pts.tilt * 0.85;
      // the rider's own pose (after the last mount): a named pose keeps the ride legs
      let own = null; const t0 = M.up.length ? Math.max(...M.up.filter((u) => u.t <= t).map((u) => u.t), -1e9) : -1e9;
      for (const q of A.do || []) { if (q.t > t) break; if (q.pose && q.t >= t0 && !q.mount && !q.dismount) own = q; }
      if (tween || hv || !own || typeof own.pose !== "string" || /^(ride_|horse_mount|stand$)/.test(own.pose)) cur.pose = base;
      else cur.pose = AIM_POSES.has(own.pose) ? { base: own.pose, legs: base, ...(cur.poseArg != null ? { aim: cur.poseArg } : {}) } : { legs: base, arms: own.pose };
    }
    H2_ANIM39 = { ride, view };
    HOOKS.onMount("animals39", { pre });
  }
