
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

    // A PLATE DOOR GOES WITH ITS PLATE (owner 2026-11-24, H2-E018 14:43: "the door of the scene before is still drawn in the next").
    // A `plate_fade` to ANOTHER place (the back stair → the biology prep room inside one shot) swept the new picture in, but a moving
    // door measured on the old plate (hinge / rolldoor / slidedoor / shutter { door }) is cut from the OLD painting and stayed on top —
    // a stair-landing door floating over the prep room's cabinets. At motion ≥ 44 such a door fades out under the same sweep, at
    // its own spot (the mask's coverage at the door's centre), when the faded-in plate has no door of that name in plates_meta
    // (a lights-off twin of the same camera keeps its doors: the door stays, as before). Region-limited fades are left alone.
    const covAt44 = (P, x, y) => {
      const E = P.E, o = P.o; if (!E || !E.st || !E.img || E.img.getAttribute("opacity") === "0") return 0;
      if (E.st[0].getAttribute("stop-color") === "#000") return 0;
      const o1 = +E.st[1].getAttribute("offset") || 0, o2 = Math.max(o1, +E.st[2].getAttribute("offset") || 0), dir = o.dir || "right";
      const s = dir === "left" ? 1 - x / 1920 : dir === "down" ? y / 1080 : dir === "up" ? 1 - y / 1080 : x / 1920;
      if (s <= o1) return 1; if (s >= o2) return 0; return 1 - (s - o1) / Math.max(1e-6, o2 - o1);
    };
    // TEXT READS BEFORE THE VOICE ENDS, AND FITS (owner 2026-11-24, H2-E018 25:05: "the paper's text comes up far slower than the voice —
    // it should be written before the voice finishes"; 5:47: "notes cropped, the content does not all show"). At motion ≥ 44:
    //  · paper (plain or `fit`) / screen rows: the last row is written by 70 % of the shot (the narration reads them; a reveal that
    //    started late gets until 85 %) — `step` shrinks to fit (never under 0.3 s a row); an earlier plan stays as written;
    //  · word (painted / written word): its reveal ends by 75 % of the shot;
    //  · a plain paper whose rows do not fit its height / width (title + lines at the 46 px pitch) is drawn with the auto-fit layout
    //    (`fit: true`, H2-E033: smaller hand, wrapped lines) instead of running off the sheet.
    // Copies only (the shot's data stays as written); the draw reads the copy. Guide: pipeline/h2/guide/everyday-acting.md "Motion 44 also".
    {
      const fitEnd44 = (at, n, step, dur, tail, minStep = 0.3) => {
        if (!(dur > 0) || !(n > 0)) return step;
        const T = at > 0.5 * dur ? Math.max(at + 0.3 + n * minStep, 0.85 * dur) : 0.7 * dur, end = at + 0.3 + (n - 0.1) * step + (tail || 0);
        return end <= T ? step : Math.max(minStep, (T - at - 0.3 - (tail || 0)) / (n - 0.1));
      };
      const wrap44 = (name, fix) => {
        const P0 = OBJ[name]; if (!P0) return;
        OBJ[name] = { ...P0, make: (g, o, id) => { const S = o && o._stage; if (!S || !S.m44) return P0.make(g, o, id); const o2 = fix({ ...o }, S); const E = P0.make(g, o2, id); if (E && typeof E === "object") E._o44 = o2; return E; },
          draw: (E, o, t, on, S) => P0.draw(E, (E && E._o44) || o, t, on, S) };
      };
      wrap44("paper", (o, S) => {
        if (o.chalk) return o;
        const n = (o.lines || []).length + (o.title ? 1 : 0), w = o.w || 520, h = o.h || 380, at = +o.at || 0;
        const longest = Math.max(0, ...(o.lines || []).map((s) => String(s).length * 32 * 0.56), o.title ? String(o.title).length * 32 * 0.62 : 0);
        if (!o.fit && (60 + (n - 1) * 46 + 22 > h || longest > w - (o.notebook ? 80 : 50))) o.fit = true;
        // Master Take / timed-window fix (2026-11-27): when `until` ends well before S.shotDur, fit the writing inside its own visible window [at, until]
        const winEnd = o.until != null && +o.until > at && +o.until < S.shotDur - 0.05 ? +o.until : null;
        o.step = winEnd != null ? fitEnd44(0, n, o.step || 0.6, winEnd - at, 0, 0.22) : fitEnd44(at, n, o.step || 0.6, S.shotDur, 0);
        return o;
      });
      wrap44("screen", (o, S) => {
        const n = (o.lines || []).length, at = +o.at || 0;
        if (n) {
          const winEnd = o.until != null && +o.until > at && +o.until < S.shotDur - 0.05 ? +o.until : null;
          o.step = winEnd != null ? fitEnd44(0, n, o.step || 0.35, winEnd - at, 0, 0.2) : fitEnd44(at, n, o.step || 0.35, S.shotDur, 0);
        }
        return o;
      });
      wrap44("word", (o, S) => {
        const at = +o.at || 0, d = o.dur || 1.5, dur = S.shotDur;
        const winEnd = o.until != null && +o.until > at && +o.until < dur - 0.05 ? +o.until : null;
        if (winEnd != null) { const wd = winEnd - at; if (d > 0.75 * wd) o.dur = Math.max(0.4, 0.75 * wd); }
        else if (dur > 0 && at + d > 0.75 * dur && at < 0.6 * dur) o.dur = Math.max(0.5, 0.75 * dur - at);
        return o;
      });
    }

    // FLOATING NOTES / PAPER / PHONE_UI NEVER CROP OUTSIDE THE LIVE VIEWPORT (owner 2026-11-27, H2-E040: "note text frequently cropped off screen").
    // At motion ≥ 44, after camera clamping, any active floating `paper` or `phone_ui` (not `hud`, `pin`, `chalk`, `quad`, `quad4`) whose
    // bounding box would cross outside the visible viewport + 24 px screen margin is nudged (and gently scaled only if larger than the
    // viewport) cleanly inside the frame so text is never clipped by a camera pan or zoom. Well-placed notes inside the frame are untouched.
    HOOKS.onFrame("m44_text_clamp", (S) => {
      if (!S.m44 || !S.objs || !S._camNow) return;
      const { x, y, z } = S._camNow;
      if (!(z > 0)) return;
      const pad = 24 / z;
      const vx0 = x - 960 / z + pad, vx1 = x + 960 / z - pad;
      const vy0 = y - 540 / z + pad, vy1 = y + 540 / z - pad;
      const maxW = Math.max(80 / z, vx1 - vx0), maxH = Math.max(80 / z, vy1 - vy0);
      for (const ob of S.objs) {
        const o = ob && ob.o;
        if (!o || !ob.g || o.hud || o.pin || o.chalk || o.quad || o.quad4) continue;
        if (o.type !== "paper" && o.type !== "phone_ui") continue;
        let cx, cy, bw, bh;
        if (o.type === "paper") {
          cx = +o.x; cy = +o.y;
          const w = (+o.w || 520) + 12, h = (+o.h || 380) + 14;
          const rad = ((+o.rot || 0) * Math.PI) / 180, cs = Math.abs(Math.cos(rad)), sn = Math.abs(Math.sin(rad));
          bw = w * cs + h * sn; bh = w * sn + h * cs;
        } else {
          cx = o.x != null ? +o.x : 1380; cy = o.y != null ? +o.y : 560;
          const w = +o.w || 430;
          bw = w + 12; bh = w * 2.02 + 12;
        }
        if (!Number.isFinite(cx) || !Number.isFinite(cy)) continue;
        const sc = Math.min(1, maxW / Math.max(1, bw), maxH / Math.max(1, bh));
        const hw = (bw * sc) / 2, hh = (bh * sc) / 2;
        const nx = clamp(cx, vx0 + hw, vx1 - hw), ny = clamp(cy, vy0 + hh, vy1 - hh);
        const dx = nx - cx, dy = ny - cy;
        if (sc < 0.999 || Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
          ob.g.setAttribute("transform", sc < 0.999
            ? `translate(${nx.toFixed(2)},${ny.toFixed(2)}) scale(${sc.toFixed(4)}) translate(${(-cx).toFixed(2)},${(-cy).toFixed(2)})`
            : `translate(${dx.toFixed(2)},${dy.toFixed(2)})`);
          ob._tc44 = true;
        } else if (ob._tc44) {
          if (ob.g.removeAttribute) ob.g.removeAttribute("transform"); else ob.g.setAttribute("transform", "");
          ob._tc44 = false;
        }
      }
    }, 8);

    HOOKS.onFrame("m44_door_fade", (S) => {
      if (!S.m44 || !S.objs) return;
      const fades = S.objs.filter((ob) => ob.o && ob.o.type === "plate_fade" && !ob.o.region && ob.o.plate && ob.o.plate !== S.plate);
      if (!fades.length) return;
      for (const ob of S.objs) {
        const E = ob.E; if (!E || !E.plateDoor || !E.D || !E.G || typeof ob.o.door !== "string") continue;
        const Q = E.D.quad || []; if (!Q.length) continue;
        const cx = Q.reduce((a, p) => a + p[0], 0) / Q.length, cy = Q.reduce((a, p) => a + p[1], 0) / Q.length;
        let keep = 1;
        for (const P of fades) {
          const m = typeof plateMeta === "function" ? plateMeta(P.o.plate) : (data().plates || {})[P.o.plate];
          if (m && m.doors && m.doors[ob.o.door]) continue; // the new picture has this door too
          keep = Math.min(keep, 1 - covAt44(P, cx, cy));
        }
        if (keep < 0.999) { E.G.style.opacity = keep.toFixed(3); E._pf44 = true; } else if (E._pf44) { E.G.style.opacity = ""; E._pf44 = false; }
      }
    }, 5);
  }
