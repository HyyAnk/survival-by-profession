  // ================================================================ H2-E041 engine pass B (stage, motion 54, 2026-12-02): views + t 0 poses
  // Gate S.m54. Guide pipeline/h2/guide/everyday-acting.md "Seated front / back view (motion 54)" + "A pose at t 0 (motion 54)".
  //   · H.M54now(): the rig's seated depth legs / lap belt / low_bun back hair (rig/99zo_e041B_seat.js) are on while an m54 shot draws.
  //   · actor key `view: "back" | "front"` (+ step key `view`, from that step on): every held pose of the actor without its own view is
  //     drawn in that view — `stand` → `stand_back` / `stand_front`, `z_stand` → `z_back` / `z_front`, any other name → `{ base, view }`
  //     (a view step without a pose re-draws the held pose in the new view; `view: "side"` = back to the side view). Before motion 54 the
  //     key was silently ignored for people (animals had it already). Cycles keep the held view (00_core_timeline seatCycle15, m54 line).
  //   · a pose step at t ≤ 0.05 with no `blend` = the figure is in that pose from frame 0 (blend 0): a seated / kneeling pose written at
  //     t 0 no longer stands the figure up for the default 0.25 s blend (E041 P07: ~5 frames upright). Carry steps (`_carry`) and an
  //     explicit `blend` are left as written.
  {
    H.M54now = () => !!(CUR && CUR.m54);
    const VSTAND54 = { stand: { back: "stand_back", front: "stand_front" }, z_stand: { back: "z_back", front: "z_front" } };
    const wrapV54 = (p, v) => {
      if (!v || v === "side" || p == null) return p;
      if (typeof p === "string") return (VSTAND54[p] && VSTAND54[p][v]) || { base: p, view: v };
      if (typeof p === "object" && !Array.isArray(p) && !p.view) return { ...p, view: v };
      return p;
    };
    const cp54 = (q) => Object.defineProperties({}, Object.getOwnPropertyDescriptors(q)); // keeps hidden step marks (_tn53, _carry …)
    HOOKS.onMount("e041B_seat54", {
      pre(S) {
        if (!S.m54) return;
        for (const A of S.list || []) {
          if (!A || !A.spec || A.spec.kind === "animal" || !Array.isArray(A.do) && A.view === undefined) continue;
          const steps = Array.isArray(A.do) ? A.do : [];
          let changed = false, out = steps;
          // a pose at t 0: start in it
          if (steps.some((q) => q && q.pose !== undefined && typeof q.t === "number" && q.t <= 0.05 && q.blend === undefined && !q._carry)) {
            out = out.map((q) => (q && q.pose !== undefined && typeof q.t === "number" && q.t <= 0.05 && q.blend === undefined && !q._carry ? Object.assign(cp54(q), { blend: 0 }) : q)); changed = true;
          }
          // the actor's view (+ view steps)
          const vSteps = out.some((q) => q && typeof q.t === "number" && typeof q.view === "string");
          if ((A.view === "back" || A.view === "front") || vSteps) {
            let v = A.view === "back" || A.view === "front" ? A.view : "side";
            const raw0 = A.pose !== undefined ? A.pose : A.spec.kind === "zombie" ? "z_stand" : "stand";
            let held = raw0;
            if (v !== "side") A.pose = wrapV54(raw0, v);
            const ord = out.map((q, i) => [q, i]).sort((a, b) => (a[0] && typeof a[0].t === "number" ? a[0].t : 0) - (b[0] && typeof b[0].t === "number" ? b[0].t : 0) || a[1] - b[1]).map((x) => x[0]);
            out = ord.map((q) => {
              if (!q || typeof q.t !== "number") return q;
              const hasV = typeof q.view === "string";
              if (hasV) v = q.view;
              if (q.pose !== undefined) { held = q.pose; return v !== "side" || hasV ? Object.assign(cp54(q), { pose: wrapV54(q.pose, v) }) : q; }
              if (hasV && !q.go && !q.cycle && !q.down && !q.rise) return Object.assign(cp54(q), { pose: wrapV54(held, v) });
              return q;
            });
            changed = true;
          }
          if (changed) A.do = out;
        }
      },
    });
  }
