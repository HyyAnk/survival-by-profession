  // ================================================================ INJURY PASS — motion 47 (2026-11-24). Guide: pipeline/h2/guide/injuries.md
  // Scripts hurt the hero and the allies over the 60 days; the engine had pieces (gait limp on leg 0 only, bandage_leg, arm_sling,
  // limp_arm, clutch_* poses, tired { wound }, motion-29 tend) and nothing tying them together. Gate S.m47 (cast / shot motion ≥ 47).
  //  · ONE injury state per actor: cast.json `characters.<id>.injury` (or a variant's), `stage.injury.<key>` (written per shot by
  //    h2-merge from the shot's day: entries + `k`), or the shot's actor `injury` (wins; `false` = none) — entries
  //    { at: leg_l|leg_r|arm_l|arm_r|hand_l|hand_r|side|shoulder(_l|_r)|head, sev: light|bad, from?: day, heal?: day, item?, treated? }.
  //    From it, in every shot: the dressing on the right limb (rig BODY.inj47: wrap / splint / tq / mitt / patch / ribs / head / sling),
  //    a bad leg limps on THAT leg (walk / run / sprint / sneak → limp; the core limp favours leg 0, the legs are swapped for leg 1)
  //    and never kicks / lunges / gets a space-maker kick, a light leg keeps a soft limp (fades with `k`), a bad arm is pinned in its
  //    sling, ribs clutch + breathe hard after every exertion, a head injury winces now and then.
  //  · step `hurt: { at, by?: graze|cut|fall|blast|crush|strain, sev?, dur? }` — the jolt, the free hand clutching the spot, the
  //    hunch, the hurt face, a hard breath; a leg goes to clutch_knee / down on one knee (fall, crush, blast or bad); no blood.
  //  · step `treat: { at?, how: tourniquet|splint|sling|bandage|stitch|pills|water, dur?, by? }` — self (one hand when the other is
  //    the hurt arm) or an ally (`by` → its motion-29 `tend`); the dressing appears when the step ends.
  // Hooks: mount pre `injury47` (runs before every other pre hook: the passes after it see the limp gaits / kick-free strikes),
  // onJoints `injury47`, + INJ47.afterAuto(S) called once in mountShot after the fight matrix (a kick it picked becomes a shove).
  // The shot's own data is never written to (copies; hidden fields). H2Stage.INJ47.events(S) → pipeline/h2/foley.mjs.
  let INJ47 = null;
  {
    const SIDE47 = { leg_l: ["leg", 0], leg_r: ["leg", 1], arm_l: ["arm", 0], arm_r: ["arm", 1], hand_l: ["hand", 0], hand_r: ["hand", 1],
      side: ["side", 0], ribs: ["side", 0], shoulder: ["shoulder", 0], shoulder_l: ["shoulder", 0], shoulder_r: ["shoulder", 1], head: ["head", 0] };
    const HOW47 = { tourniquet: 2.2, splint: 3.2, sling: 2.4, bandage: 3, stitch: 3.6, pills: 2, water: 2 };
    const BY47 = ["graze", "cut", "fall", "blast", "crush", "strain"];
    const hid47 = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const D47 = Math.PI / 180;
    const env47 = (t, a, b, i, o) => (t <= a || t >= b ? 0 : Math.min(1, (t - a) / (i || 0.12), (b - t) / (o || 0.3)));
    const inW = (w, t) => w.some((x) => t >= x[0] && t < x[1]);

    function norm47(e) {
      if (!e) return null;
      if (typeof e === "string") e = { at: e };
      const m = SIDE47[e.at]; if (!m) return null;
      return { at: e.at, part: m[0], idx: m[1], sev: e.sev === "bad" ? "bad" : "light", from: e.from, heal: e.heal, item: e.item, treated: e.treated, k: Number.isFinite(e.k) ? e.k : null };
    }
    // how much of it is left on that day (0 = healed / not yet): a bad injury stays whole until `heal`; a light one fades to 0.3
    function kAt47(e, day) {
      if (e.k != null) return e.k;
      if (day == null) return e.from != null ? 0 : 1;
      if (e.from != null && day < e.from) return 0;
      if (e.heal != null && day >= e.heal) return 0;
      if (e.sev === "light" && e.heal != null) { const a = e.from ?? day; return Math.max(0.3, Math.min(1, 1 - (0.7 * (day - a)) / Math.max(1, e.heal - a))); }
      return 1;
    }
    // the dressing(s) an injury shows (an explicit `item` wins; a treatment names its own)
    function kinds47(e, how) {
      if (!how && (e.item === false || e.item === "none")) return [];
      if (!how && e.item) return [].concat(e.item).filter((k) => ["wrap", "splint", "tq", "mitt", "patch", "ribs", "head", "sling"].includes(k));
      const P = e.part, bad = e.sev === "bad", limb = P === "leg" || P === "arm" || P === "shoulder" || P === "hand";
      if (how === "tourniquet") return limb ? ["tq"] : [];
      if (how === "splint") return P === "leg" || P === "arm" ? ["splint"] : P === "hand" ? ["mitt"] : [];
      if (how === "sling") return P === "arm" || P === "shoulder" ? ["wrap", "sling"] : P === "hand" ? ["mitt", "sling"] : [];
      if (how === "stitch") return P === "side" ? ["ribs"] : P === "head" ? ["head"] : ["patch"];
      if (how === "pills" || how === "water") return null; // no dressing of its own (keeps what is there)
      let k;
      if (P === "leg") k = bad && how !== "bandage" ? ["splint"] : ["wrap"];
      else if (P === "arm" || P === "shoulder") k = bad && how !== "bandage" ? ["wrap", "sling"] : ["wrap"];
      else if (P === "hand") k = ["mitt"];
      else if (P === "side") k = ["ribs"];
      else k = ["head"];
      if (!bad && e.k != null && e.k < 0.4 && !how) k = k.map((x) => (x === "wrap" ? "patch" : x));
      return k;
    }
    function list47(S, A) {
      const st = S.shot.stage || {};
      if (A.injury === false) return [];
      let src = Array.isArray(A.injury) ? A.injury : st.injury && st.injury[A.key] !== undefined ? st.injury[A.key] : A.spec.injury;
      if (!Array.isArray(src)) src = src ? [src] : [];
      const day = Number.isFinite(+A.day) && A.day != null ? +A.day : Number.isFinite(+st.day) && st.day != null ? +st.day : null;
      return src.map(norm47).filter(Boolean).map((e) => ({ ...e, k: kAt47(e, day) })).filter((e) => e.k > 0);
    }
    const poseAt47 = (A, t) => { let p = A.pose ?? "stand"; for (const q of A.do || []) { if ((q.t ?? 0) > t + 1e-6) break; if (q.pose !== undefined) p = q.pose; } return p; };
    const propAt47 = (A, t, k) => { let p = A[k]; for (const q of A.do || []) { if ((q.t ?? 0) > t + 1e-6) break; if (q[k] !== undefined) p = q[k]; } return p; };
    const movingAt47 = (A, t) => (A.do || []).some((q) => q.go && (q.t ?? 0) <= t && (q.t ?? 0) + (q.go.dur || 1) > t);
    const LOW47 = /^(lie_|sit_|kneel|crouch|all_fours|hug_knees|sleep|cower|z_prone|cradled|lie)/;

    function pre47(S) {
      const st = S.shot.stage || {};
      const has = (A) => A && A.spec && (A.injury || A.spec.injury || (st.injury && st.injury[A.key]) || (A.do || []).some((q) => q && (q.hurt || q.treat)));
      if (!S.list.some(has)) return;
      const warn = hid47(S, "_i47warn", S._i47warn || []);
      if (!S.m47) { for (const A of S.list) if ((A.do || []).some((q) => q && (q.hurt || q.treat))) warn.push(`${A.key}: hurt / treat need motion 47 — ignored`); return; }
      const dur = S.shotDur || st.dur || 99;
      for (const A of S.list) {
        if (!has(A) || A.spec.kind === "zombie" || A.spec.kind === "animal") continue;
        const L = list47(S, A).map((e) => ({ ...e, t0: -Infinity, tl: [{ t: -Infinity, kinds: e.treated === false ? [] : kinds47(e) }] }));
        const I = { L, hurts: [], treats: [], clutch: [], winces: [], swap: [], sling: [], noKick: null, legLight: null, legBad: null };
        const steps = (A.do || []).slice().sort((a, b) => (a.t ?? 0) - (b.t ?? 0)), out = [], add = [];
        const find = (at) => L.find((e) => e.at === at) || (at == null ? L.find((e) => e.tl[e.tl.length - 1].kinds.length === 0) || L[0] : null);
        for (const q of steps) {
          if (!q || (!q.hurt && !q.treat)) { out.push(q); continue; }
          const { hurt, treat, ...rest } = q; if (Object.keys(rest).length > 1) out.push(rest);
          const t = q.t ?? 0;
          if (hurt) {
            const H0 = typeof hurt === "string" ? { at: hurt } : hurt, n = norm47({ sev: H0.sev || (H0.by === "crush" || H0.by === "blast" ? "bad" : "light"), ...H0 });
            if (!n) { warn.push(`${A.key}: hurt at "${H0.at}" — unknown place (leg_l / leg_r / arm_l / arm_r / hand_l / hand_r / side / shoulder / head)`); continue; }
            let e = L.find((x) => x.at === n.at);
            if (!e) { e = { ...n, k: 1, t0: t, tl: [{ t: -Infinity, kinds: [] }] }; L.push(e); }
            else { e.t0 = t; e.tl = [{ t: -Infinity, kinds: [] }]; if (H0.sev) e.sev = n.sev; }
            const by = BY47.includes(H0.by) ? H0.by : "graze", hd = H0.dur ?? (by === "fall" || by === "crush" || by === "blast" ? 1.8 : 1.2);
            const moving = movingAt47(A, t), low = LOW47.test(String(poseAt47(A, t)));
            let hand = e.part === "arm" || e.part === "hand" || e.part === "shoulder" ? 1 - e.idx : propAt47(A, t, "prop") ? 0 : propAt47(A, t, "prop2") ? 1 : 0;
            if (propAt47(A, t, hand === 1 ? "prop" : "prop2")) hand = -1; // the free hand clutches; a hand that holds a weapon keeps it (jolt + hunch + face only)
            I.hurts.push({ t, dur: hd, e, by, hand, moving });
            let hp = null;
            if (e.part === "leg" && !moving && !low) hp = by === "fall" || by === "crush" || by === "blast" || e.sev === "bad" ? "kneel_hurt47" : "clutch_knee";
            else if ((by === "fall" || by === "crush") && e.sev === "bad" && !moving && !low) hp = "kneel_hurt47";
            if (hp) {
              const prev = poseAt47(A, t), nxt = steps.find((r) => r !== q && (r.t ?? 0) > t && (r.t ?? 0) < t + hd + 0.3 && (r.pose !== undefined || r.go || r.strike));
              add.push({ t: t + 0.06, pose: hp, blend: 0.16 });
              if (!nxt) add.push({ t: t + hd, pose: prev, blend: 0.55 });
              if (e.idx === 1) I.swap.push([t, nxt ? nxt.t ?? t + hd : t + hd + 0.55]);
            }
            if (!steps.some((r) => r.breath !== undefined && Math.abs((r.t ?? 0) - t) < 0.8)) add.push({ t: t + 0.1, breath: "hard" });
          }
          if (treat) {
            const T0 = typeof treat === "string" ? { how: treat } : treat, how = HOW47[T0.how] ? T0.how : "bandage", e = find(T0.at);
            if (!e) { warn.push(`${A.key}: treat ${how}${T0.at ? " at " + T0.at : ""} — no injury there`); continue; }
            const td = T0.dur ?? HOW47[how];
            let t1 = t + td, ally = null;
            if (T0.by) {
              ally = S.actors[T0.by];
              if (!ally || ally === A) { warn.push(`${A.key}: treat by "${T0.by}" — no such actor`); ally = null; }
            }
            if (ally && how !== "pills" && how !== "water") { // the ally tends (motion 29): walks in when it stands too far, both hands on the spot
              const bp = String(poseAt47(A, t)), lying = /^(lie|sleep|z_prone|cradled)/.test(bp), low = LOW47.test(bp);
              const [ax, ay] = posBefore(ally, t), [bx, by] = posBefore(A, t), hs = scaleAt(S.plate, by) * (ally.spec.height || 1), dir = Math.sign(bx - ax) || ally.face || 1;
              const gapU = lying ? 26 : low ? 21 : 17, want = [bx - dir * gapU * hs, by], dist = Math.hypot(want[0] - ax, want[1] - ay);
              const walk = dist <= 4 * hs ? 0 : Math.max(0.4, dist / ((SPEED.walk || 95) * scaleAt(S.plate, by)));
              t1 = t + walk + td;
              const tat = { leg: "leg", arm: "arm", hand: "arm", shoulder: "arm", side: "side", head: "head" }[e.part];
              ally.do = [...(ally.do || []), { t, tend: { target: A.key, at: tat, dur: td, bandage: false } }].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
            } else {
              // a leg is treated sitting on the floor; anything else standing (a low pose stays low); pills / water keep the pose
              const cur = String(poseAt47(A, t)), low = LOW47.test(cur), pw = how === "pills" || how === "water";
              const tp = pw ? null : e.part === "leg" ? "sit_treat47" : low ? null : "treat47_stand";
              if (tp) { add.push({ t, pose: tp, blend: 0.5 }); if (!steps.some((r) => r !== q && (r.t ?? 0) > t && (r.t ?? 0) < t1 + 0.3 && r.pose !== undefined)) add.push({ t: t1, pose: cur, blend: 0.6 }); }
              if (tp === "sit_treat47" && e.idx === 1) I.swap.push([t, t1 + 0.6]);
              if (how === "water" && !propAt47(A, t, "prop2")) add.push({ t, prop2: { type: "bottle_water" } }, { t: t1, prop2: null });
              const hand = e.part === "arm" || e.part === "hand" || e.part === "shoulder" ? 1 - e.idx : propAt47(A, t, "prop") ? 0 : 1;
              I.treats.push({ t0: t, t1, how, e, hand, self: true });
            }
            if (ally) I.treats.push({ t0: t, t1, how, e, by: ally.key, self: false });
            const kn = kinds47(e, how);
            if (kn) { const last = e.tl[e.tl.length - 1].kinds; e.tl.push({ t: t1, kinds: how === "sling" ? [...new Set([...last.filter((k) => k !== "patch"), ...kn])] : kn }); }
            if (!steps.some((r) => r.breath !== undefined && Math.abs((r.t ?? 0) - t1) < 0.8)) add.push({ t: t1 + 0.05, breath: { level: "light", calm: 3 } });
          }
        }
        let doL = [...out, ...add].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
        // ---- persistent effects of each injury (from its t0 in this shot)
        for (const e of L) {
          const from = Number.isFinite(e.t0) ? e.t0 : -Infinity;
          if (e.part === "leg") {
            const bad = e.sev === "bad"; // a light leg keeps a soft limp inside the walk (fading with k), never the full limp
            if (bad) I.legBad = { idx: e.idx, from, k: e.k }; else if (!I.legBad) I.legLight = { idx: e.idx, from, k: e.k };
            if (bad || e.k >= 0.5) I.noKick = Math.min(I.noKick ?? Infinity, from);
            doL = doL.map((q) => {
              if (!q.go || (q.t ?? 0) + (q.go.dur || 1) <= from) return q;
              const g = q.go.gait || "walk";
              if (bad && ["walk", "run", "sprint", "sneak", "jog"].includes(g) && !q.go.cycle && !q.go.pose) return { ...q, go: { ...q.go, gait: "limp" } };
              if (bad && (g === "walk_back" || g === "run_back") && Array.isArray(q.go.to) && q.go.face === undefined) { // backing off across the screen: a limp backwards, facing kept
                const p0 = posBefore(A, q.t ?? 0); if (Math.abs(q.go.to[0] - p0[0]) >= Math.abs(q.go.to[1] - p0[1])) return { ...q, go: { ...q.go, gait: "limp", face: faceBefore(A, (q.t ?? 0) - 0.02) || 1 } };
              }
              if (!bad && (g === "sprint")) return { ...q, go: { ...q.go, gait: "run" } };
              return q;
            });
            if (bad && from > -Infinity) for (const q of doL) if (q.go && (q.go.gait === "limp") && (q.t ?? 0) < from && (q.t ?? 0) + (q.go.dur || 1) > from) warn.push(`${A.key}: a go running over the hurt at ${from} is a limp all the way — split it at the hurt`);
          }
          if (e.part === "side") { // exertion → clutch the ribs + a hard breath
            const ex = doL.filter((q) => (q.t ?? 0) >= from && (q.strike || q.combo || (q.go && /run|sprint|limp|jump|climb/.test(q.go.gait || "")))).map((q) => [(q.t ?? 0), (q.t ?? 0) + (q.go ? q.go.dur || 1 : 0.3)]);
            const ends = [];
            for (let i = 0; i < ex.length; i++) { const nx = ex[i + 1]; if (!nx || nx[0] > ex[i][1] + 1.5) ends.push(ex[i][1]); else ex[i + 1] = [nx[0], Math.max(nx[1], ex[i][1])]; }
            for (const E of ends) {
              const a = E + 0.2, b = a + (e.sev === "bad" ? 3 : 1.8) * Math.max(0.5, e.k);
              if (a >= dur) continue;
              I.clutch.push({ t0: a, t1: b, e, hand: propAt47(A, a, "prop") ? 0 : 1 });
              if (!doL.some((r) => r.breath !== undefined && Math.abs((r.t ?? 0) - a) < 1)) doL.push({ t: a, breath: e.sev === "bad" ? "spent" : "hard" });
            }
            doL.sort((p, q) => (p.t ?? 0) - (q.t ?? 0));
          }
          if (e.part === "head") { // a wince now and then (not on a blow, not in the hurt itself)
            const gap = (e.sev === "bad" ? 4.6 : 6.4) / Math.max(0.4, e.k);
            let s = Math.max(from + 1.4, 0.9) + (hash(A.key + "w47") % 100) / 60;
            for (; s < dur - 0.6; s += gap + (hash(A.key + s.toFixed(1)) % 100) / 80) {
              if (doL.some((q) => (q.strike || q.combo) && Math.abs((q.t ?? 0) - s) < 0.7)) continue;
              I.winces.push([s, s + 0.45]);
            }
          }
          // the dressings: one inj47 item per kind with its on-windows (shot time)
          const kindsAll = new Set(e.tl.flatMap((x) => x.kinds));
          for (const kd of kindsAll) {
            const on = [];
            for (let i = 0; i < e.tl.length; i++) if (e.tl[i].kinds.includes(kd)) on.push([Math.max(e.tl[i].t, -1e9), i + 1 < e.tl.length ? e.tl[i + 1].t : 1e9]);
            if (!on.length) continue;
            if (kd === "sling") { I.sling.push({ idx: e.idx, on }); }
            addItem47(A, { type: "inj47", kind: kd, part: e.part, idx: e.idx, on, hideLow: kd === "head" ? false : undefined });
          }
        }
        // a written `go { gait: "limp", leg: 1 }` (no injury state) limps on leg 1 too
        for (const q of doL) if (q.go && q.go.gait === "limp" && q.go.leg === 1) I.swap.push([q.t ?? 0, (q.t ?? 0) + (q.go.dur || 1)]);
        // a hurt leg: no space-maker kick (motion 14); a WRITTEN kick / knee / sweep at a standing one is a shove before the fight
        // passes read it (kick14's knockdown, the matrix aiming the next blows where it leaves the body); a stomp at the floor stays (warned)
        if (I.noKick != null) doL = doL.map((q) => {
          if (!q.strike || (q.t ?? 0) < I.noKick) return q;
          let K = q.strike.space === undefined ? { ...q.strike, space: false } : q.strike;
          const base = typeof K.pose === "string" ? K.pose.split("~")[0].replace(/^hk_/, "") : "";
          if (/kick|knee|sweep/.test(base) && !K.ground) K = { ...K, pose: "shove", vary: false, wind: false, _inj47: base };
          return K === q.strike ? q : { ...q, strike: K };
        });
        A.do = doL;
        hid47(A, "_inj47", I);
        hid47(A.F, "_bo47", A.blinkOff || 0);
      }
    }
    function addItem47(A, a) {
      const F = A.F; if (!F || !F.acc) return;
      const g = el("g", {}, null);
      if (a.kind === "ribs") F.g.insertBefore(g, F.halo || F.body); else if (F.armTop && F.armTop.parentNode === F.g) F.g.insertBefore(g, F.armTop); else F.g.appendChild(g);
      F.acc.push({ a, def: H.BODY.inj47, o: H.BODY.inj47.make(F, a, g), g });
    }

    // ---- joints: the limp leg, the light limp, the sling, the hurt (jolt, clutch, hunch), the treatment hands, the ribs, the face
    const cpJ = (J) => ({ ...J, hip: J.hip.slice(), neck: J.neck.slice(), sh: J.sh.slice(), head: { ...J.head, c: J.head.c.slice() }, elbow: J.elbow.map((p) => p.slice()), hand: J.hand.map((p) => p.slice()), knee: J.knee.map((p) => p.slice()), foot: J.foot.map((p) => p.slice()), toe: J.toe.map((p) => p.slice()) });
    const rot47 = (p, c, deg) => { const r = deg * D47, cs = Math.cos(r), sn = Math.sin(r); return [c[0] + (p[0] - c[0]) * cs - (p[1] - c[1]) * sn, c[1] + (p[0] - c[0]) * sn + (p[1] - c[1]) * cs]; };
    function upper47(J, deg, pivot) { const c = pivot || J.hip; J.neck = rot47(J.neck, c, deg); J.sh = rot47(J.sh, c, deg); J.head.c = rot47(J.head.c, c, deg); J.head.ang = (J.head.ang || 0) + deg; for (let i = 0; i < 2; i++) { J.elbow[i] = rot47(J.elbow[i], c, deg); J.hand[i] = rot47(J.hand[i], c, deg); } }
    function reIK47(J, i, target, w) {
      if (w <= 0) return;
      const tg = w >= 1 ? target : [J.hand[i][0] + (target[0] - J.hand[i][0]) * w, J.hand[i][1] + (target[1] - J.hand[i][1]) * w];
      const a = H.ik(J.sh, tg, H.L.upper, H.L.lower, "fwd"), b = H.ik(J.sh, tg, H.L.upper, H.L.lower, "back"), e0 = J.elbow[i], d = (p) => (p[0] - e0[0]) ** 2 + (p[1] - e0[1]) ** 2;
      const s = d(a[0]) <= d(b[0]) ? a : b; J.elbow[i] = s[0]; J.hand[i] = s[1];
    }
    function spot47(J, e) {
      const side = !J.view || J.view === "side", fw = side ? 1 : 0;
      if (e.part === "leg") return lerpP2(J.knee[e.idx], J.hip, 0.3); // the thigh just above the knee
      if (e.part === "arm") return lerpP2(J.elbow[e.idx], J.hand[e.idx], 0.5);
      if (e.part === "hand") return J.hand[e.idx].slice();
      if (e.part === "shoulder") return lerpP2(J.sh, J.elbow[e.idx], 0.28);
      if (e.part === "side") { const p = lerpP2(J.hip, J.neck, 0.48); return [p[0] + 4.2 * fw + (side ? 0 : e.idx ? 6 : -6), p[1]]; }
      return [J.head.c[0] + 3 * fw, J.head.c[1] - 7.5];
    }
    const lerpP2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    function joints47(A, st, t, depth, J) {
      const I = A._inj47; if (!I || !J || !J.neck || !J.knee || J.knee.length < 2) return J;
      if (!depth && A.F) A.F._t47 = t;
      if (st.down && t >= st.down.t0) return J;
      const lying = J.head && J.head.c[1] > -40;
      let o = null; const cp = () => (o ||= cpJ(J));
      // 1. the leg: a bad leg limps on its own leg (the core limp favours leg 0); a light leg keeps a soft limp in a walk
      const mv = st.moving, gait = mv && !mv.depth && !mv.pose && !mv.cycle ? mv.gait : null;
      const swapNow = inW(I.swap, t) || (gait === "limp" && I.legBad && I.legBad.idx === 1 && t >= I.legBad.from);
      if (gait === "walk" && I.legLight && t >= I.legLight.from && CYCLE.limp) {
        const w = 0.5 * Math.min(1, I.legLight.k), Jl = joints(CYCLE.limp((st.movePh || 0) + (A.phase || 0))), c = cp(), li = I.legLight.idx;
        const dh = [(Jl.hip[0] - c.hip[0]) * w, (Jl.hip[1] - c.hip[1]) * w];
        for (let i = 0; i < 2; i++) { const s = li === 1 ? 1 - i : i; c.knee[i] = lerpP2(c.knee[i], Jl.knee[s], w); c.foot[i] = lerpP2(c.foot[i], Jl.foot[s], w); c.toe[i] = lerpP2(c.toe[i], Jl.toe[s], w); }
        c.hip = [c.hip[0] + dh[0], c.hip[1] + dh[1]];
        for (const k of ["neck", "sh"]) c[k] = [c[k][0] + dh[0], c[k][1] + dh[1]];
        c.head.c = [c.head.c[0] + dh[0], c.head.c[1] + dh[1]];
        for (let i = 0; i < 2; i++) { c.elbow[i] = [c.elbow[i][0] + dh[0], c.elbow[i][1] + dh[1]]; c.hand[i] = [c.hand[i][0] + dh[0], c.hand[i][1] + dh[1]]; }
      } else if (swapNow) { const c = cp(); c.knee.reverse(); c.foot.reverse(); c.toe.reverse(); }
      // 2. the sling pins its arm (not on a body lying down)
      if (!lying && A.F && H.BODY.arm_sling) for (const s of I.sling) if (inW(s.on, t)) { const c = cp(); H.BODY.arm_sling.lockArm(c, { type: "arm_sling", hand: s.idx }, A.F); }
      let face = null;
      // 3. the hurt: a jolt back, the free hand clutching the spot, the hunch toward it
      for (const h of I.hurts) {
        const u = t - h.t; if (u < 0 || u > h.dur + 0.4) continue;
        const c = cp(), wv = env47(t, h.t, h.t + h.dur, 0.1, 0.4), jolt = u < 0.35 ? Math.sin((Math.PI * u) / 0.35) : 0;
        if (jolt) upper47(c, -(h.by === "blast" ? 14 : 8) * jolt);
        if (!lying) {
          const sp = spot47(c, h.e);
          if (h.e.part === "arm" || h.e.part === "hand") reIK47(c, h.e.idx, [c.sh[0] + 7, c.sh[1] + 18], wv * 0.8); // the hurt arm drawn in to the body
          if (h.hand >= 0 && !(h.e.part === "leg" && !h.moving)) reIK47(c, h.hand, h.e.part === "arm" || h.e.part === "hand" ? spot47(c, h.e) : sp, wv);
          if (h.e.part !== "leg") upper47(c, 9 * wv);
        }
        if (u < h.dur * 0.9) face = "squint_hurt";
      }
      // 4. treatment hands: wrapping circles, a tourniquet's pull, the needle's arcs, pills / water to the mouth
      for (const r of I.treats) {
        if (!r.self || t < r.t0 || t > r.t1 + 0.3) continue;
        const c = cp(), w = env47(t, r.t0, r.t1, 0.35, 0.35), u = t - r.t0, e = r.e, sp = spot47(c, e), oth = 1 - r.hand;
        const limbArm = e.part === "arm" || e.part === "hand" || e.part === "shoulder";
        if (r.how === "pills" || r.how === "water") {
          const mouth = [c.head.c[0] + 5, c.head.c[1] + 4.5], dip = r.how === "pills" ? env47(t, r.t0 + 0.25, r.t0 + 0.85, 0.15, 0.15) + env47(t, r.t0 + 1.05, r.t0 + 1.6, 0.15, 0.15) : env47(t, r.t0 + 0.35, r.t1 - 0.25, 0.25, 0.3);
          reIK47(c, r.hand === 1 && propAt47(A, t, "prop") ? 0 : r.hand, mouth, dip);
          if (r.how === "water") { c.head.c = rot47(c.head.c, c.neck, -14 * dip); c.head.ang = (c.head.ang || 0) - 14 * dip; }
          continue;
        }
        if (limbArm && e.part !== "shoulder") reIK47(c, e.idx, [c.sh[0] + 13, c.sh[1] + 13], w); // the hurt forearm held out in front
        const sp2 = spot47(c, e), rad = r.how === "tourniquet" ? 0 : 2.6, ph = 2 * Math.PI * 1.6 * u;
        if (r.how === "tourniquet") {
          const pull = Math.abs(Math.sin(2 * Math.PI * 0.9 * u));
          reIK47(c, r.hand, [sp2[0] + 2, sp2[1] - 3 - 6 * pull], w);
          if (!limbArm) reIK47(c, oth, [sp2[0] - 2, sp2[1] + 2 + 3 * pull], w);
          else { c.head.c = rot47(c.head.c, c.neck, 16 * w); c.head.ang = (c.head.ang || 0) + 16 * w; } // the teeth hold the strap end
        } else if (r.how === "stitch") {
          const arc = Math.max(0, Math.sin(2 * Math.PI * 0.75 * u));
          reIK47(c, r.hand, [sp2[0] + 3 * arc, sp2[1] - 9 * arc], w);
        } else {
          reIK47(c, r.hand, [sp2[0] + rad * Math.cos(ph), sp2[1] + 0.8 * rad * Math.sin(ph)], w);
          if (!limbArm && e.part !== "head") reIK47(c, oth, [sp2[0] - rad * Math.cos(ph), sp2[1] - 0.8 * rad * Math.sin(ph)], w);
        }
        if (r.how === "tourniquet" || r.how === "stitch") { const pk = r.how === "tourniquet" ? Math.abs(Math.sin(2 * Math.PI * 0.9 * u)) : Math.max(0, Math.sin(2 * Math.PI * 0.75 * u)); if (pk > 0.8 && w > 0.5) face = "wince47"; }
      }
      // 5. the ribs after exertion: the free hand pressed to the side, bent toward it
      for (const r of I.clutch) {
        const w = env47(t, r.t0, r.t1, 0.25, 0.6); if (!w || lying) continue;
        const c = cp(); upper47(c, 7 * w); reIK47(c, r.hand, spot47(c, r.e), w);
        if (t - r.t0 < 0.7) face = face || "wince47";
      }
      if (!face && inW(I.winces, t)) face = "wince47";
      if (face && !depth && !(st.expr && /^(zombie|dead|sleeping|eyes_closed|terrified)$/.test(st.expr))) st.expr = face;
      return o || J;
    }
    HOOKS.onJoints("injury47", (A, st, t, depth, J) => (A && A._inj47 && st ? joints47(A, st, t, depth, J) : J));
    // an ally's motion-29 tend grips the knee of leg 0 / hand 1 (its own table): a leg-1 / arm-0 injury gets the hands on ITS limb
    function post47(S) {
      for (const B of S.list) {
        const I = B && B._inj47; if (!I || !I.treats.some((r) => !r.self)) continue;
        for (const r of I.treats) {
          if (r.self) continue;
          const ally = S.actors[r.by], e = r.e; if (!ally || !Array.isArray(ally.do)) continue;
          const want = e.part === "leg" ? (e.idx === 1 ? "knee2" : null) : e.part === "arm" || e.part === "hand" ? (e.idx === 0 ? "hand0" : null) : e.part === "shoulder" ? "shoulder" : null;
          if (!want) continue;
          ally.do = ally.do.map((q) => (q && q.grip && q.grip.actor === B.key && (q.t ?? 0) >= r.t0 - 0.01 && (q.t ?? 0) <= r.t1 + 0.01 && (q.grip.at === "knee" || q.grip.at === "hand1") ? { ...q, grip: { ...q.grip, at: want } } : q));
        }
      }
    }
    HOOKS.onMount("injury47", { pre: pre47, post: post47 });

    // a kick / lunge the variety engine or the fight matrix picked for a fighter on a hurt leg → the written blow / a shove
    function afterAuto47(S) {
      for (const A of S.list) {
        const I = A && A._inj47; if (!I || I.noKick == null || !Array.isArray(A.do)) continue;
        const M = H.MATRIX || {};
        A.do = A.do.map((q) => {
          if (!q || !q.strike || (q.t ?? 0) < I.noKick) return q;
          const K = q.strike, base = typeof K.pose === "string" ? K.pose.split("~")[0].replace(/^hk_/, "") : "";
          const kick = /kick|knee|sweep/.test(base) || (M.FAMILY_OF && M.FAMILY_OF[base] === "boot" && !/stomp|stamp/.test(base));
          if (/lunge/.test(base)) { if (typeof K._varied === "string" && !/lunge/.test(K._varied)) return { ...q, strike: { ...K, pose: K._varied, wind: K._wind0 } }; return q; }
          if (!kick) return q;
          if (typeof K._varied === "string" && !/kick|knee|sweep|stomp|stamp/.test(K._varied)) return { ...q, strike: { ...K, pose: K._varied, wind: K._wind0 } };
          const B = K.target && S.actors[K.target];
          if (K.ground || (B && LOW47.test(String(poseAt47(B, q.t ?? 0))))) { (S._i47warn ||= []).push(`${A.key}: a ${base} at ${q.t} on a hurt leg — no kick replaces it at the floor`); return q; }
          return { ...q, strike: { ...K, pose: "shove", wind: false, _inj47: base } };
        });
      }
    }

    // ---- foley events (pipeline/h2/foley.mjs, FOLEY_V 11): hurts, winces, the ribs, dressings torn / pulled / stitched, pills
    function events47(S) {
      const out = [];
      for (const A of S.list) {
        const I = A && A._inj47; if (!I) continue;
        for (const h of I.hurts) out.push({ t: h.t + 0.03, kind: h.by === "fall" || h.by === "crush" || h.by === "blast" || h.e.sev === "bad" ? "hurt_bad" : "hurt", key: A.key, by: h.by, at: h.e.at });
        for (const r of I.treats) {
          const who = r.self ? A.key : r.by;
          if (r.how === "pills") { out.push({ t: r.t0 + 0.2, kind: "pills", key: who }); continue; }
          if (r.how === "water") { out.push({ t: r.t0 + 0.5, kind: "drink", key: A.key }); continue; }
          out.push({ t: r.t0 + 0.35, kind: r.how === "tourniquet" ? "strap" : r.how === "splint" ? "tear" : "tear", key: who });
          if (r.how === "tourniquet") out.push({ t: r.t0 + Math.min(1.3, (r.t1 - r.t0) * 0.6), kind: "wince", key: A.key });
          if (r.how === "stitch") for (let s = r.t0 + 0.33; s < r.t1 - 0.3; s += 1.33) out.push({ t: s, kind: "wince", key: A.key });
          if (r.how === "splint" || r.how === "sling") out.push({ t: r.t0 + 0.7 * (r.t1 - r.t0), kind: "wince", key: A.key });
        }
        for (const r of I.clutch) out.push({ t: r.t0 + 0.1, kind: "wince", key: A.key });
        for (const w of I.winces) out.push({ t: w[0], kind: "wince", key: A.key, soft: true });
      }
      return out.sort((a, b) => a.t - b.t);
    }
    INJ47 = { afterAuto: afterAuto47, events: events47, list: list47, norm: norm47, kAt: kAt47, kinds: kinds47, SIDE: SIDE47 };
    window.H2Stage && (window.H2Stage.INJ47 = INJ47);
  }
