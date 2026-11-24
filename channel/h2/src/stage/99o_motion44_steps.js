
  // ================================================================ MOTION 44 — STEPS KEEP THE FACING (2026-11-23, owner on H2-E018: "the fights look chaotic,
  // the figures move erratically, not like a normal fight"). Measured on E018: 1,208 short `go`s (a half step, a shuffle, a back-off of
  // 5–60 px) — 564 of them turned the figure round to face the way it slid (the core turns a figure to ANY go longer than 2 px), so in a
  // fight the dead and the living spun left / right every second; and 27 sideways `go`s written with gait walk_back / run_back /
  // shamble_back (the BACK-VIEW depth walk: the figure showed its back while backing off across the screen).
  // At motion ≥ 44 (cast or stage.motion), in the mount pre hook:
  //  · a ground `go` whose sideways distance is under 0.35 × the figure's height (≈ one step) and that names no `face` keeps the
  //    facing it has at that moment (whatever set it: a face step, a blow, an aim) — it steps / shuffles / hops back without turning;
  //  · a `go` with gait walk_back / run_back / shamble_back that moves mostly ACROSS the screen = backing off: the side gait (walk /
  //    run / shamble) keeping the facing (along the depth it stays the back-view walk it names);
  //  · `face` on the go still wins; long moves turn as before; crawls, climbs, slides, flights, rides are untouched.
  // The mark is a hidden `_k44` on a copy of the go (the shot's own data is never written to); the one line that reads it is the go
  // facing line in 00_core_timeline.js. Guide: pipeline/h2/guide/everyday-acting.md "Motion 44".
  {
    const NOTURN44 = /^(jump|fly|climb|climb_back|slide|crawl|low_crawl|z_crawl|traverse|tuck_roll|swim|wade|fast_rope|rope)/;
    const BACK44 = { walk_back: "walk", run_back: "run", shamble_back: "shamble" };
    const hid44 = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    // the actor's next blow / round / grab within 1.2 s after this step: is its target on the side the step goes to?
    const ACT44 = ["strike", "combo", "fend", "pin", "trip", "takedown", "clinch", "slam", "shoot", "gunfire", "grip", "kick", "stab", "shove", "attack", "bite", "muzzle_shove"];
    function towardNext44(S, A, L, q, x1, dx) {
      const t0 = q.t ?? 0;
      for (const r of L) {
        if (typeof r.t !== "number" || r.t < t0 || r.t > t0 + (q.go.dur || 0.5) + 1.2) continue;
        const k = ACT44.find((k) => r[k]); if (!k) continue;
        const v = r[k], tg = typeof v === "string" ? v : v && (v.target || (Array.isArray(v.targets) ? v.targets[0] : null) || v.actor);
        const B = typeof tg === "string" && S.actors[tg]; if (!B) continue;
        const bx = Number.isFinite(B.x) ? B.x : null; if (bx == null) continue;
        return Math.sign(bx - x1) === Math.sign(dx) || Math.abs(bx - x1) < 4;
      }
      return false;
    }
    function pre44(S) {
      if (!S.m44) return;
      for (const A of S.list) {
        if (!A || !A.spec || A.spec.kind === "animal" || A.ride || A.seat || !Array.isArray(A.do)) continue;
        let x = Number.isFinite(A.x) ? A.x : null, y = Number.isFinite(A.y) ? A.y : null, changed = false;
        const L = A.do.slice().sort((p, q) => (p.t ?? 0) - (q.t ?? 0)), out = new Map();
        for (const q of L) {
          const g = q.go;
          if (!g || !Array.isArray(g.to)) continue;
          const fx = x ?? g.to[0], fy = y ?? g.to[1], dx = g.to[0] - fx, dy = g.to[1] - fy;
          x = g.to[0]; y = g.to[1];
          if (g.face !== undefined || g.cycle || g.pose || g.back) continue;
          const gait = g.gait || "walk";
          if (NOTURN44.test(gait)) continue;
          let ng = null;
          if (BACK44[gait] && Math.abs(dx) >= Math.abs(dy)) ng = { ...g, gait: BACK44[gait], depth: false };
          else if (towardNext44(S, A, L, q, g.to[0], dx)) continue; // a step in toward the one it is about to hit / shoot turns to it, as before
          else {
            const h = 100 * (scaleAt(S.plate, fy, fx) || 1) * ((A.spec && A.spec.height) || 1);
            if (Math.abs(dx) > 2 && Math.abs(dx) < 0.35 * h && Math.abs(dy) < 0.5 * h) ng = { ...g };
          }
          if (!ng) continue;
          hid44(ng, "_k44", true);
          out.set(q, { ...q, go: ng }); changed = true;
        }
        if (changed) A.do = A.do.map((q) => out.get(q) || q);
      }
    }
    // BRACE (owner 2026-11-24, H2-E018 13:40: "waiting for the dead to charge, the figures twitch non-stop — a ready stance holds"), any
    // motion level (a new key): { t, brace: <s> | true | { dur, breath, pose } } = take the pose (if given) and hold it, feet planted,
    // breathing hard (or `breath`) — the gates read it as ready, not idle (pipeline/h2/brace.mjs). Written as the steps the core knows.
    function preBrace(S) {
      for (const A of S.list) {
        if (!A || !Array.isArray(A.do) || !A.do.some((q) => q && q.brace !== undefined && q.brace !== false && q.brace !== null)) continue;
        const add = [];
        A.do = A.do.map((q) => {
          if (!q || q.brace === undefined || q.brace === false || q.brace === null) return q;
          const b = q.brace && typeof q.brace === "object" ? q.brace : {}, { brace, ...rest } = q;
          if (b.pose && rest.pose === undefined) { rest.pose = b.pose; if (rest.blend === undefined) rest.blend = b.blend ?? 0.35; }
          const br = b.breath === undefined ? "hard" : b.breath;
          if (br && rest.breath === undefined && !A.do.some((r) => r && r.breath !== undefined && Math.abs((r.t ?? 0) - (q.t ?? 0)) < 0.6)) rest.breath = br;
          return rest;
        });
      }
    }
    HOOKS.onMount("m44_steps", { pre: (S) => { preBrace(S); pre44(S); } });
  }
