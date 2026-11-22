  // ---- motion 31 pass: ATMOSPHERIC DEPTH TINT & ORGANIC HANDHELD MICRO-DRIFT (stage, 2026-11-22) — gated:
  // cast / stage motion ≥ 31, or opt-in at any motion level via `stage.atmos` / `cam.handheld`.
  //  1. ATMOSPHERIC DEPTH TINT (`stage.atmos`): softens very far actors & crowd members (screen height < near, 230 px → far, 50 px)
  //     toward the plate's ambient air colour via 3 shared single-primitive <feColorMatrix> filters (alpha = 1, zero ghosting, zero
  //     conflict with thermal / silhouette / M29 rim lights). `stage.atmos: false` = off; string = hex colour; `{ color?, strength?,
  //     near?, far? }` = tuned.
  //  2. ORGANIC HANDHELD MICRO-DRIFT (`cam.handheld`): deterministic, seek-safe multi-harmonic camera breathe + micro-roll on tense /
  //     combat shots (or `cam.handheld: true | "subtle" | "tense" | "action" | number | { amp?, roll?, rate? }`; `false` = off).
  //     Adds a tiny zoom cushion and folds roll into the corner-safe auto-scale so plate edges never show.
  let H2_M31 = null;
  {
    const M31 = (S) => { const c = window.H2_DATA && window.H2_DATA.cast, st = S && S.shot && S.shot.stage; return !!((c && c.motion >= 31) || (st && st.motion >= 31)); };
    const hexRGB = (c) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(c || "").trim()); if (!m) return null; const v = parseInt(m[1], 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
    const HH_PRESET = {
      subtle: { amp: 3.2, roll: 0.12, rate: 0.75 },
      tense: { amp: 5.8, roll: 0.22, rate: 1.15 },
      action: { amp: 9.0, roll: 0.34, rate: 1.45 },
      combat: { amp: 9.0, roll: 0.34, rate: 1.45 },
    };
    const TENSE_FEEL = /^(fear|tense|shock|panic|dread|alert|terrified)$/;
    function hhCfg(S, C) {
      if (S._hh31 !== undefined) return S._hh31;
      const st = S.shot.stage || {}, raw = C && C.handheld;
      if (raw === false) return (S._hh31 = null);
      let cfg = null;
      if (raw === true) cfg = { amp: 5.5, roll: 0.20, rate: 1.0 };
      else if (typeof raw === "number" && raw > 0) cfg = { amp: raw, roll: raw * 0.036, rate: 1.0 };
      else if (typeof raw === "string" && HH_PRESET[raw]) cfg = HH_PRESET[raw];
      else if (raw && typeof raw === "object") cfg = { amp: raw.amp ?? 5.5, roll: raw.roll ?? (raw.amp ?? 5.5) * 0.036, rate: raw.rate ?? 1.0 };
      else if (raw === undefined && M31(S)) {
        const lk = st.look;
        if (lk !== "recap" && lk !== "cold_open" && lk !== "cctv" && !S.camMod && C.roll == null && !S.objs.some((ob) => ob.o && ob.o.hud)) {
          let combat = S.objs.some((ob) => ob.o && (ob.o.type === "gunfire" || ob.o.type === "explosion"));
          let tense = false;
          for (const A of S.list) {
            if (A.feel && TENSE_FEEL.test(String(A.feel))) tense = true;
            for (const q of A.do || []) {
              if (q.strike || q.takedown || q.clinch || q.fend || q.pin || q.trip) combat = true;
              if ((q.feel && TENSE_FEEL.test(String(q.feel))) || q.notice || (q.go && (q.go.gait === "run" || q.go.gait === "sprint"))) tense = true;
            }
          }
          if (combat) cfg = { amp: 6.5, roll: 0.24, rate: 1.25 };
          else if (tense) cfg = { amp: 4.0, roll: 0.14, rate: 0.90 };
        }
      }
      if (!cfg || !(cfg.amp > 0)) return (S._hh31 = null);
      const p0 = (hash(String(S.shot.id || S.plate || "h31")) % 1000) * 0.017;
      return (S._hh31 = { amp: clamp(cfg.amp, 0.5, 24), roll: clamp(cfg.roll ?? 0, 0, 1.5), rate: clamp(cfg.rate ?? 1, 0.2, 4), p0 });
    }
    function handheld31(S, C, t) {
      const Hh = hhCfg(S, C);
      if (!Hh) return null;
      const w = t * Hh.rate, p = Hh.p0;
      const dx = Hh.amp * (0.55 * Math.sin(w * 1.13 + p) + 0.30 * Math.sin(w * 2.71 + p * 1.7 + 1.3) + 0.15 * Math.sin(w * 5.09 + p * 2.9 + 0.4));
      const dy = Hh.amp * 0.72 * (0.55 * Math.cos(w * 0.89 + p * 1.3 + 0.7) + 0.30 * Math.sin(w * 2.17 + p * 2.1 + 2.4) + 0.15 * Math.cos(w * 4.31 + p * 0.9 + 1.1));
      const dr = Hh.roll * (0.62 * Math.sin(w * 0.73 + p * 0.6 + 2.1) + 0.38 * Math.sin(w * 1.91 + p * 1.9 + 0.8));
      return { dx, dy, dr, amp: Hh.amp };
    }

    function atmosColor(S, raw) {
      if (typeof raw === "string") { const rgb = hexRGB(raw); if (rgb) return { rgb, defStr: 0.34 }; }
      if (raw && typeof raw === "object" && raw.color) { const rgb = hexRGB(raw.color); if (rgb) return { rgb, defStr: 0.34 }; }
      const st = S.shot.stage || {};
      const fog = S.objs.find((ob) => ob.o && ob.o.type === "fog_bank" && ob.o.color);
      if (fog) { const rgb = hexRGB(fog.o.color); if (rgb) return { rgb, defStr: 0.38 }; }
      const pl = String(S.plate || "").toLowerCase(), lt = String(st.light || "").toLowerCase();
      const night = lt === "night" || lt === "dark" || /(night|dark|_off\b)/.test(pl);
      const dusk = !night && (lt === "dusk" || lt === "dawn" || lt === "evening" || /(dusk|dawn|evening)/.test(pl));
      const fire = S.objs.some((ob) => ob.o && (ob.o.type === "bonfire" || ob.o.type === "fire" || ob.o.type === "path_fire"));
      let base = night ? [46, 59, 78] : dusk ? [106, 102, 114] : [157, 170, 184];
      let defStr = night ? 0.28 : dusk ? 0.32 : 0.36;
      if (fire) base = night ? [86, 65, 56] : dusk ? [126, 98, 84] : [150, 138, 125];
      if (st.tint && st.tint.color) {
        const tr = hexRGB(st.tint.color);
        if (tr) base = base.map((v, i) => Math.round(v * 0.55 + tr[i] * 0.45));
      }
      return { rgb: base, defStr };
    }
    function atmosCfg(S) {
      if (S._at31 !== undefined) return S._at31;
      const st = S.shot.stage || {}, raw = st.atmos;
      if (raw === false || st.look === "thermal") return (S._at31 = null);
      if (raw === undefined && !M31(S)) return (S._at31 = null);
      const { rgb, defStr } = atmosColor(S, raw);
      const o = raw && typeof raw === "object" ? raw : {};
      const str = clamp(typeof raw === "number" ? raw : (o.strength ?? defStr), 0, 0.72);
      if (str < 0.02) return (S._at31 = null);
      const near = o.near ?? 230, far = o.far ?? 50;
      const D = S.sinkDefs || (S.sinkDefs = el("defs", {}, S.svg));
      const uid = String((S.root && S.root.id) || S.shot.id || "s").replace(/[^a-zA-Z0-9_-]/g, "");
      const ids = [""];
      const [ar, ag, ab] = rgb.map((v) => v / 255);
      for (const [idx, frac] of [[1, 0.38], [2, 0.68], [3, 1.0]]) {
        const k = str * frac, c = 1 - k, id = `at31_${uid}_${idx}`;
        const f = el("filter", { id, x: "-15%", y: "-10%", width: "130%", height: "120%", "color-interpolation-filters": "sRGB" }, D);
        const m = [
          c.toFixed(4), 0, 0, (k * ar).toFixed(4), 0,
          0, c.toFixed(4), 0, (k * ag).toFixed(4), 0,
          0, 0, c.toFixed(4), (k * ab).toFixed(4), 0,
          0, 0, 0, 1, 0,
        ].join(" ");
        el("feColorMatrix", { type: "matrix", values: m }, f);
        ids.push(`url(#${id})`);
      }
      return (S._at31 = { ids, near, far });
    }
    function atmos31(S, z) {
      const A = atmosCfg(S);
      if (!A) return;
      const apply = (F) => {
        if (!F || !F.g || !F._xy || F.g.getAttribute("opacity") === "0") return;
        const cur = F.g.getAttribute("filter") || "";
        if (cur && !/^url\(#at31_/.test(cur)) return;
        const h = 100 * F._xy[3] * z;
        const u = clamp((A.near - h) / Math.max(1, A.near - A.far), 0, 1);
        const b = u < 0.2 ? 0 : u < 0.5 ? 1 : u < 0.8 ? 2 : 3;
        const want = A.ids[b];
        if (want === cur) return;
        if (want) F.g.setAttribute("filter", want);
        else F.g.removeAttribute("filter");
      };
      for (const ac of S.list) if (ac.F && ac.cur && !ac.cur.hidden) apply(ac.F);
      for (const cw of S.crowds) for (const m of cw.m || []) if (m && m.F) apply(m.F);
    }
    H2_M31 = { handheld: handheld31, atmos: atmos31 };
    HOOKS.onCam("m31_handheld", (S, C, c, t, out) => { const hh = handheld31(S, C, t); if (hh) { c.x += hh.dx; c.y += hh.dy; c.z *= 1 + (2.2 * hh.amp) / 1080; out.roll += hh.dr; } }, 20);
    HOOKS.onFrame("m31_atmos", (S, t, z) => atmos31(S, z), 20);
  }
  window.H2Stage = { FIRE, DOWN, STRIKE, segment, mountShot, renderShot, scaleAt, OBJ, BIKE, TRACTOR, VEH, BOAT, TRAIN, CARRY, trainDebug, warp: H2R.warp, shotTimes, fireKind, hooks: HOOKS }; // warp: H2-E037 pass C4 (tools map a warped stage's clock); shotTimes / fireKind: pipeline/h2/foley.mjs (auto foley, 2026-11-22)