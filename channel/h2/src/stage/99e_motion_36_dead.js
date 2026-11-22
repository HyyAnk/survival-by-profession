  // ---- motion 36 (2026-11-22, owner: "a second blow at a body already down throws it again"): A BLOW AT ONE ALREADY KILLED in the shot.
  // Gate: S.m36 (cast motion ≥ 36 or the shot's `stage.motion: 36`). DEAD36.pre(S) runs before resolveAutoBlows:
  //  - a body killed by a strike (weight "kill", not a miss / clash / combo) that is struck AGAIN later: its kill fall is fixed to "back"
  //    when none is written (a known resting place; `_keep36` keeps it from the motion-8 "never the same fall twice" swap) and from
  //    0.5 s after the kill it LIES: poseBefore / spotBefore / posBefore read `lie_back` (or `lie_front` for a written "fwd") at its spot
  //    + the kill's push — so `pose: "auto"` picks the floor blow at its head, the step-in walks to the head, rounds aim at it there;
  //  - every later blow at it lands on the body where it lies: no push, no recoil, no second fall (`down: false`) — the dust puff of a
  //    head blow stays.
  const DEAD36 = (() => {
    function pre(S) {
      const byT = new Map();
      for (const A of S.list) for (const q of A.do || []) {
        const K = q.strike; if (!K || typeof K !== "object" || !K.target || K.clash || K.combo || K.miss || K._miss) continue;
        const B = S.actors[K.target]; if (!B) continue;
        (byT.get(B) || byT.set(B, []).get(B)).push({ A, q });
      }
      for (const [B, L] of byT) {
        L.sort((a, b) => a.q.t - b.q.t);
        const i = L.findIndex(({ q }) => (q.strike.weight || "heavy") === "kill"); if (i < 0 || i === L.length - 1) continue;
        const { A: A1, q: q1 } = L[i], K1 = q1.strike, T1 = q1.t;
        const dn = K1.down !== undefined ? K1.down : K1.hit && K1.hit.down !== undefined ? K1.hit.down : undefined;
        if (dn !== undefined && dn !== "back" && dn !== "fwd") continue; // a written fall we cannot place: as before
        if (dn === undefined) q1.strike = { ...K1, down: "back", rest: K1.rest ?? false, _keep36: true }; else q1.strike = { ...K1, rest: K1.rest ?? false, _keep36: true };
        const W = strikeW(K1.weight, K1.tempo), H0 = K1.hit || {}, push = H0.push ?? W.push ?? 0;
        const [bx, by] = posBefore(B, T1), hb = (B.s || scaleAt(S.plate, by)) * (B.spec.height || 1), dir = H0.dir || Math.sign(bx - posBefore(A1, T1)[0]) || -faceBefore(B, T1) || 1;
        Object.defineProperty(B, "_d36", { value: { t: T1 + 0.5, x: bx + dir * push * hb, y: by, pose: (dn || "back") === "fwd" ? "lie_front" : "lie_back" }, configurable: true });
        for (const { q } of L.slice(i + 1)) q.strike = { ...q.strike, down: false, finisher: false, hit: { ...(q.strike.hit || {}), push: 0, lean: 0, ht: 0 }, _onDead36: true };
      }
    }
    return { pre };
  })();
  // ---- motion 36 END (stage)
