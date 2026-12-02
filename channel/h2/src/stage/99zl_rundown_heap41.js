  // ================================================================ RUNDOWN VARIETY + HEAPS (H2-E041 pass B fix, 2026-12-02, no motion level)
  // The dead the moving `bigjet` runs over (crowd `rundown`, 99t_e041b_a_jet.js) all landed in ONE shape and facing, laid out one by one
  // (action-detail SAMEDEATH 41 % "thrown", GRID "identical bodies" / "no heaps" on H2-E041 MK1). Now, seeded per victim (crowd seed + member):
  //   · the death varies by what hit it — engine pod at speed: thrown along the travel (`thrown`), flipped over the pod lip and dropped
  //     behind it (`fold`), spun aside (`spin`), knocked down and slid face first (`fwd`); slow pod: spin / knees / slid; nose + main gear:
  //     crumpled under the wheel (`crumple`), knocked down and slid (`fwd`), flat on the back (`back`), legs swept, knees then over (`knees`);
  //     the wing's wash (no getup): back / knees / spin. The label = the crowd kill style the gates read (C._kills[i].style).
  //   · the rest: a rest shape of its family (back: rest_back / _arms / _knee / curl; front: rest_front_reach / _leg / knees_fold; crumple:
  //     curl / knees_fold / lie_side), its own facing (≈ 40–50 % turned round on landing), laid across / diagonal / slanted into the depth.
  //   · heaps: in landing order a body that lands near an earlier one (same depth band) is pulled onto it (`heap.pull`, default 0.6 = the
  //     share pulled) and DRAPES over it (lifted where they overlap, drawn on top, at most ≈ 2–3 high) — the motion-18 drape; `heap.at`:
  //     [[x, y], …] world px = pile centres the bodies gather to (the gear's track, a fence foot); bodies of an m18 lie field on the same
  //     plate (no scroll) count as bodies to drape over.
  // Crowd `rundown.vary: false` = the old single fall; `rundown.heap: false` = no piles. Ingested and washed-then-getting-up members keep
  // the old drawing. Pass-B's kill list keeps its entries (t, fx, dur, _jet41) — only `style` is set to the variant's label.
  // H2Stage.E041B.rdVary(S) → [{ crowd, n: { <label>: count }, piles, touching }] for the gates / a quick check.
  {
    const X41 = window.H2Stage && window.H2Stage.E041B;
    if (X41 && X41.jetAt) {
      const hidV = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
      const fr = (s) => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
      const mapJ = (J, f) => { const o = { ...J }; for (const k of ["hip", "neck", "sh"]) if (J[k]) o[k] = f(J[k]); for (const k of ["knee", "foot", "toe", "elbow", "hand"]) if (J[k]) o[k] = J[k].map(f); if (J.head) o.head = { ...J.head, c: f(J.head.c) }; return o; };
      const ptsJ = (J) => { const P = [J.head.c, J.hip, J.neck, J.sh]; for (const k of ["knee", "foot", "elbow", "hand"]) for (const p of J[k] || []) if (p) P.push(p); return P.filter(Boolean); };
      const lowY = (J) => Math.max(J.head.c[1] + 9.5, ...ptsJ(J).map((p) => p[1]));
      const mirror = (J) => { const o = mapJ(J, (p) => [-p[0], p[1]]); if (o.head) o.head = { ...o.head, ang: -(J.head.ang || 0) }; return o; };
      const rotJ = (J, deg, c) => { const a = deg * D2R, ca = Math.cos(a), sa = Math.sin(a); const o = mapJ(J, (p) => { const x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * ca - y * sa, c[1] + x * sa + y * ca]; }); o.head = { ...o.head, ang: (J.head.ang || 0) + deg }; return o; };
      const SHUT = { eyes: "closed", mouth: "none", noBlink: true };
      const pick = (L, u) => { const tot = L.reduce((a, q) => a + q[1], 0); let acc = 0; for (const q of L) { acc += q[1] / tot; if (u < acc) return q[0]; } return L[L.length - 1][0]; };
      // variant → { label (the gates' fall style), fall (downJ style | "over"), rest family }
      const VAR = {
        thrown: { label: "thrown", fall: "thrown", fam: "back" }, over: { label: "fold", fall: "over", fam: "front" }, aside: { label: "spin", fall: "spin", fam: "any" },
        slid: { label: "fwd", fall: "fwd", fam: "front" }, flat: { label: "back", fall: "back", fam: "back" }, crumple: { label: "crumple", fall: "crumple", fam: "curl" },
        knees: { label: "knees", fall: "knees", fam: "front" },
      };
      const MIX = { podFast: [["thrown", 0.3], ["over", 0.2], ["aside", 0.25], ["slid", 0.25]], podSlow: [["aside", 0.4], ["knees", 0.3], ["slid", 0.3]],
        gear: [["crumple", 0.34], ["slid", 0.3], ["flat", 0.18], ["knees", 0.18]], wash: [["flat", 0.4], ["knees", 0.3], ["aside", 0.3]] };
      const FAM = { back: ["rest_back", "rest_back_arms", "rest_back_knee", "rest_curl"], front: ["rest_front_reach", "rest_front_leg", "rest_knees_fold", "rest_front_reach"], curl: ["rest_curl", "rest_knees_fold", "lie_side"] };
      const restOf = (fam, key) => { const L = fam === "any" ? FAM.back.concat(FAM.front) : FAM[fam], nm = L[Math.floor(fr(key + "|s") * L.length) % L.length], v = fr(key + "|v");
        let J = joints((POSE[nm] || POSE.lie_side)(v));
        const r = fr(key + "|o"); // across (55 %) | diagonal (30 %) | slanted steeply into the depth (15 %)
        if (r >= 0.55) { const steep = r >= 0.85, kx = steep ? 0.5 + 0.1 * fr(key + "|kx") : 0.6 + 0.2 * fr(key + "|kx"), sh = (fr(key + "|sh") < 0.5 ? -1 : 1) * (steep ? 0.55 + 0.2 * fr(key + "|sv") : 0.15 + 0.2 * fr(key + "|sv")); J = mapJ(J, (p) => [p[0] * kx, p[1] + p[0] * sh]); }
        return J; };
      // trajectory + timing of one variant (metres along the travel d / sideways in body sizes)
      function plan(V, e, key, ms, ppm, dk) {
        const sp = Math.min(40, e.v || 0), r = e.r, d = e.dir, side = (fr(key + "|sd") < 0.5 ? -1 : 1), H = 100 * ms;
        let dist = 0, lat = 0, Hm = 0, Tair = 0, T = 0.6, Tf = 0.8, Ts = 0.6, spin = 0;
        switch (V) {
          case "thrown": dist = (2.6 + sp * 0.3) * (0.7 + 0.6 * r); Hm = 0.8 + sp * 0.05; Tair = 0.6; T = 0.66; Tf = 0.78; Ts = 0.6; lat = side * (0.04 + 0.1 * fr(key + "|la")); break;
          case "over": dist = -(0.4 + 1.2 * r); Hm = 1.4 + sp * 0.05; Tair = 0.78; T = 0.8; Tf = 0.8; Ts = 0.76; spin = d * (300 + 120 * fr(key + "|sp")); lat = side * (0.02 + 0.06 * fr(key + "|la")); break;
          case "aside": dist = 1.2 + 1.5 * r; Hm = 0.3; Tair = 0.4; T = 0.62; Tf = 0.72; Ts = 0.6; lat = side * (0.08 + 0.1 * fr(key + "|la")); break;
          case "slid": dist = (1.4 + sp * 0.07) * (0.6 + 0.8 * r); T = 1.0; Tf = 0.45; Ts = 0.5; lat = side * 0.03 * fr(key + "|la"); break;
          case "flat": dist = 0.7 + 1.1 * r + sp * 0.04; T = 0.6; Tf = 0.42; Ts = 0.45; lat = side * 0.03 * fr(key + "|la"); break;
          case "crumple": dist = 0.3 + 0.6 * r; T = 0.5; Tf = 0.5; Ts = 0.46; lat = side * 0.02 * fr(key + "|la"); break;
          case "knees": dist = 0.4 + 0.6 * r; T = 0.6; Tf = 0.7; Ts = 0.66; lat = side * 0.03 * fr(key + "|la"); break;
        }
        if (e.rs === "wash") dist = -Math.abs(dist) * 0.6; // blown back from the wing
        return { X: e.x0 + d * dist * ppm, Y: e.y0 + lat * H, Hm, Tair, T, Tf, Ts, spin };
      }
      const flail = (v) => joints({ lean: -30, ht: -20, air: true, legs: [{ a: -20 - 30 * v, k: 30 }, { a: 30 + 20 * v, k: 40 }], arms: [{ a: 150, e: 20 }, { a: 100 + 40 * v, e: 30 }] });

      function varyCrowd(S, cw, q, o) {
        const C = cw.C, R = C.rundown || {}, members = cw.m, ev = q.ev, K = C._kills, z = C.kind === "zombie", dk = o.depthK ?? (o.art ? 0.06 : 0.3);
        const G = o._g41 || { noseGear: 30, mainSpan: 7.5 }, ci = S.crowds.indexOf(cw), L = [];
        ev.forEach((e, mi) => {
          if (!e || e.rs === "ingest" || (e.rs === "wash" && R.getup != null && R.getup !== false)) return;
          const key = `${C.seed ?? ci}|${mi}|rd41`, A = X41.jetAt(o, e.t, S), ppm = A.ppm, ms = scaleAt(S.plate, e.y0, e.x0, C.ground) * (C.scale || 1);
          const mix = e.rs === "wash" ? MIX.wash : e.kind === "pod" ? (e.v > 9 ? MIX.podFast : MIX.podSlow) : MIX.gear, Vn = pick(mix, fr(key + "|k")), Vd = VAR[Vn];
          const P = plan(Vn, e, key, ms, ppm, dk);
          // the fall's facing (physical: a body thrown back faces the jet, one knocked forward faces away), the rest facing its own
          const d = e.dir, ff = Vd.fall === "back" || Vd.fall === "thrown" || Vd.fall === "spin" ? -d : Vd.fall === "crumple" ? (fr(key + "|cf") < 0.5 ? -1 : 1) : d;
          const flip = fr(key + "|rf") < (Vn === "thrown" || Vn === "flat" ? 0.4 : 0.5), rf = flip ? -ff : ff;
          const V = { n: Vn, label: Vd.label, fall: Vd.fall, ff, rf, Jr0: restOf(Vd.fam, key), ...P, hs: (m0(members, mi).F.spec && m0(members, mi).F.spec.height) || 1, key, mi, e, gear: e.kind !== "pod" && e.rs !== "wash",
            pass: (e.kind === "nose" ? 1.6 : G.mainSpan) / Math.max(1.5, e.v || 1.5), fv: fr(key + "|fv"), tL: e.t + P.T };
          L.push(V);
        });
        return L;
      }
      const m0 = (members, mi) => members[mi];
      // heaps: pull near landings together, then drape in landing order (motion-18 bumps)
      function settle(S, all, crowdsOf, extra) {
        all.sort((a, b) => a.tL - b.tL);
        const done = extra.slice();
        for (const V of all) {
          const Hc = crowdsOf.get(V), Hp = Hc.heap, ms = scaleAt(S.plate, V.Y, V.X, Hc.C.ground) * (Hc.C.scale || 1), len = 80 * ms * V.hs;
          if (Hp !== false) {
            const pull = (Hp && Hp.pull) ?? 0.6, u = fr(V.key + "|pl");
            let best = null, bd = 1e9;
            for (const B of done) { if (B.scroll !== Hc.scroll) continue; const dx = Math.abs(B.X - V.X), dy = Math.abs(B.Y - V.Y); if (dy > 30 * ms || dx > 2.2 * len) continue; const dd = dx + 3 * dy; if (dd < bd) { bd = dd; best = B; } }
            if (Hp && Hp.at && Hp.at.length) { let c = null, cd = 1e9; for (const p of Hp.at) { const dd = Math.hypot(p[0] - V.X, (p[1] - V.Y) * 2); if (dd < cd) { cd = dd; c = p; } } if (c && cd < 4 * len) { const w = 0.35 + 0.5 * fr(V.key + "|pa"); V.X = lerp(V.X, c[0], w); V.Y = lerp(V.Y, c[1], w * 0.6); } }
            else if (best && u < pull) { const sgn = fr(V.key + "|ps") < 0.5 ? -1 : 1; V.X = (best.x0 + best.x1) / 2 + sgn * (0.12 + 0.3 * fr(V.key + "|po")) * len - midOf(V.Jr0, V.rf, ms * V.hs); V.Y = best.Y + (fr(V.key + "|py") - 0.5) * 7 * ms; }
          }
          V.s = scaleAt(S.plate, V.Y, V.X, Hc.C.ground) * (Hc.C.scale || 1); V.scroll = Hc.scroll;
          const wp = (J) => ptsJ(J).map((p) => [V.X + V.rf * V.s * V.hs * p[0], V.Y + V.s * V.hs * p[1]]);
          let J = V.Jr0; V.bumps = []; V.z = V.Y;
          const P0 = wp(J), x0 = Math.min(...P0.map((p) => p[0])), x1 = Math.max(...P0.map((p) => p[0]));
          if (Hp !== false) for (const B of done) {
            if (B.scroll !== V.scroll || Math.abs(V.Y - B.Y) > 18 * Math.max(B.s, V.s)) continue;
            const ox0 = Math.max(x0, B.x0), ox1 = Math.min(x1, B.x1), ow = ox1 - ox0; if (ow <= 0.22 * Math.min(x1 - x0, B.x1 - B.x0)) continue;
            const cx = (ox0 + ox1) / 2, th = 11 * B.s * B.hs, hu = th * (1 + 0.6 * Math.min(1, B.liftAt(cx) / th));
            V.bumps.push([cx, ow / 2, hu]); V.z = Math.max(V.z, B.z + 0.4);
          }
          const liftAt = (wx) => { let l = 0; for (const [c, hw, h] of V.bumps) { const dd = Math.abs(wx - c) / Math.max(4, hw); l = Math.max(l, h * (dd < 0.75 ? 1 : dd < 1.5 ? 1 - smooth((dd - 0.75) / 0.75) : 0)); } return l; };
          if (V.bumps.length) { const k = V.s * V.hs; J = mapJ(J, (p) => [p[0], p[1] - liftAt(V.X + V.rf * k * p[0]) / k]); }
          V.Jr = J; V.Jd = V.rf === V.ff ? J : mirror(J); // the rest in the drawn (fall) facing
          const P = wp(J); V.x0 = Math.min(...P.map((p) => p[0])); V.x1 = Math.max(...P.map((p) => p[0])); V.liftAt = liftAt;
          done.push(V);
        }
      }
      function drawV(S, C, m, V, tau, plate, z, o) {
        const e = V.e, A = X41.jetAt(o, e.t + tau, S), f0 = A.face0, scr = (wx) => wx - f0 * A.w;
        const J0 = joints(z ? POSE.z_stand() : POSE.stand());
        const ue = V.fall === "fwd" && V.n === "slid" ? EASE.out(clamp(tau / V.T, 0, 1)) : EASE.out(clamp(tau / (V.T * 0.9), 0, 1));
        let x = lerp(e.x0, V.X, ue), y = lerp(e.y0, V.Y, ue), lift = 0;
        if (V.Tair > 0) { const ul = clamp(tau / V.Tair, 0, 1); lift = V.Hm * (A.ppm || 20) * 4 * ul * (1 - ul); }
        let J;
        if (V.fall === "over") { const ul = clamp(tau / V.Tair, 0, 1), ang = V.spin * Math.pow(ul, 1.3); J = rotJ(flail(V.fv), ang * (V.ff === 1 ? 1 : -1), [0, -50]); const lo = lowY(J); if (lo > 0) J = mapJ(J, (p) => [p[0], p[1] - lo]); }
        else J = downJ(V.fall, tau, J0, V.Tf);
        const w = smooth(clamp((tau - V.Ts) / 0.3, 0, 1)), rest = w >= 1;
        if (w > 0) J = rest ? V.Jd : blendJ(J, V.Jd, w);
        let cy = rest ? V.z : y;
        if (V.gear && tau < V.pass + 0.1) cy = A.Y - 3; // hidden behind the bogie while it rolls over
        m.cy = cy;
        draw(m.F, { x: scr(x), y: y - lift, s: V.s, face: V.ff, joints: J, expr: z ? "zombie" : "worried", exprOver: tau > 0.14 ? SHUT : null, t: tau, noShadow: lift > 1, alpha: 1 });
        bodyPuff(m.F, J, tau, true);
        if (!m.F._d41) m.F._d41 = el("ellipse", { fill: "#cdbf9e", opacity: 0 }, m.F.g);
        const ua = tau - (V.Tair > 0 ? V.Tair : V.Tf * 0.62); // the landing (a slide: the dust along its run)
        if (ua < 0 || ua > 0.7) m.F._d41.setAttribute("opacity", 0); else { m.F._d41.setAttribute("cx", -12); m.F._d41.setAttribute("cy", Math.round((-2 - 6 * ua) * 10) / 10); m.F._d41.setAttribute("rx", Math.round((10 + 22 * ua) * 10) / 10); m.F._d41.setAttribute("ry", Math.round((3 + 5 * ua) * 10) / 10); m.F._d41.setAttribute("opacity", Math.round(0.5 * (1 - ua / 0.7) * 1000) / 1000); }
        return true;
      }
      // the motion-18 lie fields of a jet shot (the bodies the jet left on its path): the same piling — a body near an earlier one is pulled
      // onto it and drapes over it (B.X / B.Y / B.Jr / bumps rewritten from the unlifted B.J; member18 draws them from these fields)
      const k0 = (B) => B.s * B.hs;
      const midOf = (J, face, k) => { const xs = ptsJ(J).map((p) => face * k * p[0]); return (Math.min(...xs) + Math.max(...xs)) / 2; }; // the body's middle from its anchor (px)
      function pileLie(S) {
        const H = S._h18; if (!H || !H.list || H.list.length < 4) return;
        if (!(S.objs || []).some((ob) => ob.o && ob.o.type === "bigjet")) return;
        const L = H.list.filter((B) => B.kind === "lie" && B.okind !== "drape" && B.J && B.C && B.C.heap !== false && !(B.C.heap && B.C.heap.pile === false)).sort((a, b) => a.tS - b.tS);
        if (L.length < 4) return;
        const done = [];
        for (const B of L) {
          const C = B.C, Hp = C.heap && typeof C.heap === "object" ? C.heap : {}, pp = Hp.pile && typeof Hp.pile === "object" ? Hp.pile : {}, key = `${C.seed ?? ""}|${B.mi}|lie41`, len = 80 * B.s * B.hs;
          let best = null, bd = 1e9;
          for (const A of done) { const dx = Math.abs(A.X - B.X), dy = Math.abs(A.Y - B.Y); if (dy > 40 * B.s || dx > 3.5 * len) continue; const dd = dx + 3 * dy; if (dd < bd) { bd = dd; best = A; } }
          if (best && fr(key + "|pl") < (pp.pull ?? 0.8)) { const sgn = fr(key + "|ps") < 0.5 ? -1 : 1; B.X = (best.x0 + best.x1) / 2 + sgn * (0.12 + 0.3 * fr(key + "|po")) * len - midOf(B.J, B.face, k0(B)); B.Y = best.Y + (fr(key + "|py") - 0.5) * 7 * B.s; B.s = scaleAt(S.plate, B.Y, B.X, C.ground) * (C.scale || 1); }
          const k = B.s * B.hs, wp = (J) => ptsJ(J).map((p) => [B.X + B.face * k * p[0], B.Y + k * p[1]]);
          const P0 = wp(B.J), x0 = Math.min(...P0.map((p) => p[0])), x1 = Math.max(...P0.map((p) => p[0]));
          B.bumps = []; B.z = B.Y;
          for (const A of done) { if (Math.abs(B.Y - A.Y) > 18 * Math.max(A.s, B.s)) continue; const ox0 = Math.max(x0, A.x0), ox1 = Math.min(x1, A.x1), ow = ox1 - ox0; if (ow <= 0.22 * Math.min(x1 - x0, A.x1 - A.x0)) continue;
            const cx = (ox0 + ox1) / 2, th = (11 + (A.okind === "depth" ? 6 : 0)) * A.s * A.hs; B.bumps.push([cx, ow / 2, th * (1 + 0.6 * Math.min(1, A.liftAt(cx) / th))]); B.z = Math.max(B.z, A.z + 0.4); }
          const bumps = B.bumps, liftAt = (wx) => { let l = 0; for (const [c, hw, h] of bumps) { const dd = Math.abs(wx - c) / Math.max(4, hw); l = Math.max(l, h * (dd < 0.75 ? 1 : dd < 1.5 ? 1 - smooth((dd - 0.75) / 0.75) : 0)); } return l; };
          B.Jr = bumps.length ? mapJ(B.J, (p) => [p[0], p[1] - liftAt(B.X + B.face * k * p[0]) / k]) : B.J;
          const P = wp(B.Jr); B.x0 = Math.min(...P.map((p) => p[0])); B.x1 = Math.max(...P.map((p) => p[0])); B.liftAt = liftAt;
          done.push(B);
        }
      }
      function mountVary(S) {
        pileLie(S);
        const Q = S._rd41; if (!Q || !Q.length) return;
        const all = [], crowdsOf = new Map(), sum = [];
        for (const q of Q) {
          const cw = S.crowds[q.crowd]; if (!cw) continue; const C = cw.C, R = C.rundown || {}; if (R.vary === false) continue;
          const o = X41.findJet(S, q.jet); if (!o) continue;
          const L = varyCrowd(S, cw, q, o), scroll = R.scroll !== false && o.cruise != null, info = { C, heap: R.heap === false ? false : R.heap || null, scroll };
          for (const V of L) { crowdsOf.set(V, info); all.push(V); }
          const byMi = new Map(L.map((V) => [V.mi, V]));
          // the gates' kill list: the variant's label
          if (C._kills) for (const V of L) { const k = C._kills[V.mi]; if (k && k._jet41 === V.e) k.style = V.label; }
          const prev = C._e25;
          hidV(C, "_e25", (C2, m, mi, tz, plate, z) => { const V = byMi.get(mi); if (V && tz >= V.e.t) return drawV(S, C2, m, V, tz - V.e.t, plate, z, o); return prev ? prev(C2, m, mi, tz, plate, z) : null; });
          sum.push({ crowd: q.crowd, L });
        }
        if (!all.length) return;
        // bodies of an m18 lie field / kill wave on this plate (not scrolled) to drape over
        const extra = ((S._h18 && S._h18.list) || []).filter((B) => B.Jr && B.okind !== "drape" && B.liftAt).map((B) => ({ X: B.X, Y: B.Y, s: B.s, hs: B.hs, x0: B.x0, x1: B.x1, z: B.z, liftAt: B.liftAt, scroll: false }));
        settle(S, all, crowdsOf, extra);
        hidV(S, "_rdv41", sum);
      }
      HOOKS.onMount("e041_rdvary", { post: mountVary });
      X41.rdVary = (S) => (S._rdv41 || []).map(({ crowd, L }) => { const n = {}; for (const V of L) n[V.label] = (n[V.label] || 0) + 1; return { crowd, n, piled: L.filter((V) => V.bumps && V.bumps.length).length, total: L.length }; });
    }
  }
