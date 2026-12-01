  // ================================================================ UNPOP — crowd hand-off (no motion level, opt-in keys, 2026-12-01)
  // Owner 2026-12-01 (after H2-E040's render, 483 POPIN in its gates: "sửa triệt để"): a dead one "bursting out of the crowd" was planned
  // as an actor `hidden: true` + a `show` step inside the picture — the crowd draws behind every actor and had no "one member steps out"
  // hand-off, so the figure appeared out of nothing. Two actor keys (opt-in: a shot without them draws exactly as before):
  //   · `enter: { from: "crowd", crowd?: <index | crowd id>, r?: px, at?: s, look?: "crowd" | "actor" }` — at the actor's entry (`at`, else
  //     its first `show` step) the crowd member nearest its spot (within r: default max(140 px, 1.1 figure heights), same kind — dead /
  //     living —, not killed or shot, its scale within ±25 % of the actor's) LEAVES the crowd and the actor takes its place: it starts
  //     where the member stood, facing its way; a nameless dead actor (a world variant without body edits) also takes the member's look
  //     (`look: "actor"` keeps its own). If the actor's next step is not a `go`, a short go back to its planned spot is added (a run for the
  //     dead at 2.4 heights / s, a walk for the living). The member is gone from that moment (it IS the actor now).
  //   · `exit: { into: "crowd", crowd?, r?, at?, blend?: 0.8 }` — the mirror: at its last `hide` step (or `at`) the actor becomes the
  //     nearest member, which was held out of the crowd until then and slides from the actor's spot into its own crowd place over `blend` s.
  // In a Master Take (fuse-takes.mjs) the keys ride on the actor (a continuing actor's later `enter` / `exit` gets `at` on the take clock).
  // Pure in t: the choice is made once at mount; the member is hidden / offset by a chained crowd hook (C._e25, the tank pass's contract).
  // `H2Stage.UNPOP.summary(S)` → { enter: [{ key, crowd, member, t, d }], exit: [...], miss: [{ key, why }] } for pop-check / unpop.mjs.
  {
    const hidU = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
    const baseU = (w) => String(w || "").split("@")[0];
    const isZU = (A) => !!(A && A.spec && A.spec.kind === "zombie");
    const firstShowU = (A) => { const L = (A.do || []).filter((q) => q && q.show && typeof q.t === "number" && q.t >= 0.02).sort((a, b) => a.t - b.t); return L.length ? L[0].t : null; };
    const lastHideU = (A) => { const L = (A.do || []).filter((q) => q && q.hide && typeof q.t === "number" && q.t >= 0.02).sort((a, b) => b.t - a.t); return L.length ? L[0].t : null; };
    // the actor's planned spot at t (stage px): its start, then every `go.to` (linear inside a go) — enough for a hand-off point
    function spotU(A, t) {
      let x = A.x, y = A.y;
      for (const q of (A.do || []).filter((s) => s && s.go && Array.isArray(s.go.to) && typeof s.t === "number").sort((a, b) => a.t - b.t)) {
        if (q.t > t) break;
        const d = q.go.dur ?? 1, u = d > 0 ? clamp((t - q.t) / d, 0, 1) : 1;
        x = lerp(x, q.go.to[0], u); y = lerp(y, q.go.to[1], u);
      }
      return [x, y];
    }
    function crowdsU(S, spec, wantZ) {
      const out = [];
      S.crowds.forEach((cw, k) => {
        const C = cw.C; if (!C || C.kind === "animal" || !cw.m || !cw.m.length) return;
        if (spec != null && !(spec === k || (C.id != null && C.id === spec))) return;
        if ((C.kind === "zombie") !== wantZ) return;
        out.push({ cw, k });
      });
      return out;
    }
    // the member nearest (x, y) at stage time T, free, alive, of a scale that matches the actor's there
    function pickU(S, A, E, T, x, y, used, nextGo) {
      const plate = S.plate, wantZ = isZU(A), list = crowdsU(S, E.crowd, wantZ);
      const fh = 100 * (A.s || scaleAt(plate, y, x, A.ground) * (A.scale || 1)) * ((A.spec && A.spec.height) || 1);
      const R = E.r ?? Math.max(180, 1.6 * fh);
      let best = null; const why = { crowds: list.length, killed: 0, shot: 0, swarm: 0, scale: 0, far: 0, fast: 0, slow: 0, side: 0, nearest: null };
      for (const { cw, k } of list) {
        const C = cw.C, had = Object.prototype.hasOwnProperty.call(C, "_kills"), K0 = C._kills;
        let K = null; try { K = crowdKills(C, cw.m); } catch (e) { K = null; }
        if (!had) { try { delete C._kills; } catch (e) { /* */ } } else C._kills = K0; // never leave a cache the passes after us did not make
        const tz = crowdClock(C, T);
        cw.m.forEach((m, mi) => {
          if (used.has(`${k}:${mi}`)) return;
          if (K && K[mi] && K[mi].t <= tz + 0.4) { why.killed++; return; } // killed by then (or about to be)
          if (C._e25ev && C._e25ev[mi] && C._e25ev[mi].length) { why.shot++; return; } // shot / run over by the gun pass: not a free member
          let cs; try { cs = crowdState(C, m, tz); } catch (e) { return; }
          if (!cs || !Number.isFinite(cs.x) || !Number.isFinite(cs.y) || (cs.P && cs.P.behavior === "swarm")) { why.swarm++; return; }
          const ms = scaleAt(plate, cs.y, cs.x, C.ground) * (C.scale || 1), as = A.s || scaleAt(plate, cs.y, cs.x, A.ground) * (A.scale || 1);
          if (!(ms > 0) || as / ms > 1.25 || as / ms < 0.8) { why.scale++; return; }
          const d = Math.hypot(cs.x - x, (cs.y - y) * 1.6);
          if (why.nearest == null || d < why.nearest) why.nearest = Math.round(d);
          if (d > R) { why.far++; return; }
          // the go that follows the hand-off must stay a run (≤ 3.6 heights / s for the dead, 2.8 for the living — fight-read RUSH is 3.2), never a skid
          if (nextGo) {
            const hpx = 100 * as * ((A.spec && A.spec.height) || 1), dN = Math.hypot(nextGo.to[0] - cs.x, nextGo.to[1] - cs.y), dO = Math.hypot(nextGo.to[0] - x, nextGo.to[1] - y), du = Math.max(0.15, nextGo.dur ?? 1);
            if (dN / du > (wantZ ? 3.6 : 2.8) * hpx) { why.fast++; return; }
            // a charge stays a charge (fight-read SLOW: ≥ 2 heights / s for a run / sprint / lunge; 2.3 with the perspective margin) and never slows below 0.7 of the plan
            if ((/^(run|sprint|lunge|charge)$/.test(nextGo.gait || "") && dN / du < 2.3 * hpx) || (dO > 0.5 * hpx && dN < 0.7 * dO)) { why.slow++; return; }
            // it comes from the planned side (a hand-off on the other side turns the fighters round: fight-read FLIP)
            if (dO > 0.5 * hpx && ((nextGo.to[0] - cs.x) * (nextGo.to[0] - x) < 0 || ((nextGo.to[0] - cs.x) * (nextGo.to[0] - x) + (nextGo.to[1] - cs.y) * (nextGo.to[1] - y)) / (dN * dO || 1) < 0.5)) { why.side++; return; }
          }
          const same = wantZ && m.F && m.F.spec && baseU(m.F.spec.id || "").split(":")[0] === baseU(A.who) ? 0.85 : 1; // the same variant a little nearer
          if (!best || d * same < best.score) {
            const face = cs.mv && cs.mv.u < 1 && Math.abs(cs.mv.tx - cs.mv.sx) > 2 ? (cs.mv.tx > cs.mv.sx ? 1 : -1) : cs.phased && cs.P.face !== undefined ? (Array.isArray(cs.P.face) ? (cs.P.face[0] >= cs.x ? 1 : -1) : cs.P.face) : cs.dir || m.face;
            best = { cw, k, mi, m, x: cs.x, y: cs.y, face: face === -1 ? -1 : 1, d, score: d * same, tz };
          }
        });
      }
      if (!best) hidU(A, "_unpopWhy", { ...why, r: Math.round(R) });
      return best;
    }
    // one chained crowd hook per crowd (the tank pass's C._e25 contract: true = drawn here, { tz, dx, dy } = shifted, null = as usual)
    function hookU(C) {
      if (C._e25 && C._e25.__unpop) return;
      const prev = C._e25;
      const fn = (C2, m, mi, tz, pl, zz) => {
        const L = C2.__unpopM && C2.__unpopM[mi];
        if (L) {
          if (L.kind === "enter" ? tz >= L.tz : tz < L.tz) { m.F.g.setAttribute("opacity", 0); m._unpopOff = 1; return true; }
          if (m._unpopOff) { m._unpopOff = 0; m.F.g.setAttribute("opacity", 1); }
          const r = prev ? prev(C2, m, mi, tz, pl, zz) : null;
          if (L.kind === "exit" && r !== true) {
            const u = clamp((tz - L.tz) / (L.blend || 0.8), 0, 1), k = 1 - u * u * (3 - 2 * u);
            if (k > 0) return { tz: r ? r.tz : tz, dx: (r ? r.dx || 0 : 0) + L.dx * k, dy: (r ? r.dy || 0 : 0) + L.dy * k };
          }
          return r;
        }
        return prev ? prev(C2, m, mi, tz, pl, zz) : null;
      };
      fn.__unpop = true;
      C._e25 = fn;
    }
    function postU(S) {
      const withE = S.list.filter((A) => (A.enter && A.enter.from === "crowd") || (A.exit && A.exit.into === "crowd"));
      if (!withE.length) return;
      const rep = { enter: [], exit: [], miss: [] }, used = new Set(), marks = new Map(); // crowd → { mi: link }
      const mark = (C, mi, L) => { let M = marks.get(C); if (!M) marks.set(C, (M = {})); M[mi] = L; used.add(`${L.k}:${mi}`); };
      for (const A of withE) {
        const E = A.enter;
        if (E && E.from === "crowd") {
          const T = typeof E.at === "number" ? E.at : firstShowU(A);
          if (T == null) { rep.miss.push({ key: A.key, kind: "enter", why: "no show step" }); }
          else {
            const [x, y] = spotU(A, T);
            const ng = (A.do || []).filter((q) => typeof q.t === "number" && q.t >= T - 0.01 && q.t <= T + 0.6 && q.go).sort((p, q) => p.t - q.t)[0]; // the go that carries it on
            const b = pickU(S, A, E, T, x, y, used, ng && ng.go && Array.isArray(ng.go.to) ? { to: ng.go.to, dur: (ng.go.dur ?? 1) + (ng.t - T), gait: ng.go.gait } : null);
            if (!b) rep.miss.push({ key: A.key, kind: "enter", why: "no free crowd member near", t: T, n: A._unpopWhy });
            else {
              mark(b.cw.C, b.mi, { kind: "enter", tz: b.tz, k: b.k });
              // the actor starts where the member stood: a hidden actor moved there (a go that runs into T is shifted to start there)
              const steps = (A.do || []).map((q) => ({ ...q }));
              const pre = steps.filter((q) => q.go && Array.isArray(q.go.to) && typeof q.t === "number" && q.t < T);
              if (!pre.length) { A.x = b.x; A.y = b.y; } else steps.push({ t: +(T - 0.02).toFixed(3), go: { to: [b.x, b.y], dur: 0.01 } });
              const sh = steps.find((q) => q.show && Math.abs((q.t ?? 0) - T) < 0.03); if (sh && sh.face === undefined) sh.face = b.face;
              if (!pre.length) A.face = b.face;
              const nextGo = steps.filter((q) => typeof q.t === "number" && q.t >= T - 0.01 && q.t <= T + 0.6).sort((p, q) => p.t - q.t).find((q) => q.go || q.pose || q.strike || q.hit);
              const d0 = Math.hypot(x - b.x, y - b.y), fh = 100 * (A.s || scaleAt(S.plate, y, x, A.ground) * (A.scale || 1)) * ((A.spec && A.spec.height) || 1);
              if (!(nextGo && nextGo.go) && d0 > 0.08 * fh) {
                const z = isZU(A), v = (z ? 2.4 : 1.1) * fh;
                steps.push({ t: +(T + 0.01).toFixed(3), go: { to: [x, y], dur: +Math.max(0.3, d0 / v).toFixed(2), gait: z ? "run" : "walk" } });
              }
              A.do = steps.sort((p, q) => (p.t ?? 0) - (q.t ?? 0));
              // a nameless dead actor wears the member's look (the planner's variant pick was arbitrary): the same figure keeps going
              const wv = (data().world || {}).variants || {};
              if (isZU(A) && E.look !== "actor" && !A.body_add && !A.body_hide && !A.dress && wv[baseU(A.who)] && b.m.F && b.m.F.spec && b.m.F.spec.kind === "zombie") {
                try {
                  const old = A.F, F2 = figure(S.actL, { ...b.m.F.spec }, { tag: `:${S.seed}:u${A.key}` });
                  if (old && old.g && old.g.parentNode) old.g.parentNode.removeChild(old.g);
                  A.F = F2; A.spec = F2.spec;
                } catch (e) { /* keep the actor's own look */ }
              }
              rep.enter.push({ key: A.key, crowd: b.k, member: b.mi, t: +T.toFixed(3), d: Math.round(b.d) });
            }
          }
        }
        const X = A.exit;
        if (X && X.into === "crowd") {
          const T = typeof X.at === "number" ? X.at : lastHideU(A);
          if (T == null) { rep.miss.push({ key: A.key, kind: "exit", why: "no hide step" }); continue; }
          const [x, y] = spotU(A, T), b = pickU(S, A, X, T, x, y, used);
          if (!b) { rep.miss.push({ key: A.key, kind: "exit", why: "no free crowd member near", t: T, n: A._unpopWhy }); continue; }
          mark(b.cw.C, b.mi, { kind: "exit", tz: b.tz, k: b.k, dx: x - b.x, dy: y - b.y, blend: X.blend ?? 0.8 });
          rep.exit.push({ key: A.key, crowd: b.k, member: b.mi, t: +T.toFixed(3), d: Math.round(b.d) });
        }
      }
      for (const [C, M] of marks) { hidU(C, "__unpopM", M); hookU(C); }
      hidU(S, "_unpop", rep);
    }
    HOOKS.onMount("unpop", { post: postU });
    window.H2Stage = window.H2Stage || {};
    window.H2Stage.UNPOP = { summary(S) { return (S && S._unpop) || { enter: [], exit: [], miss: [] }; } };
  }
