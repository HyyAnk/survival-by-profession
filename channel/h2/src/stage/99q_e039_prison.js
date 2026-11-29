  // ================================================================ H2-E039 ENGINE PASS A · 2–5. THE PRISON KIT (stage, 2026-11-23)
  // Arms Dealer × Zombie, Act 1 (Black Ridge). Guide: pipeline/h2/guide/set-pieces.md "H2-E039 items". Opt-in by name only (no motion
  // level): new object types, a new crowd kill style, a crowd phase alias, new step keys. A shot that names none of them draws as before.
  //   OBJ fence_wire · crowd kill style "shock" · crowd phase "climb_over" · OBJ body_pile · OBJ generator + step `switch` · OBJ tear_gas +
  //   steps `pull_pin` / `gassed` · OBJ duct · OBJ vent_grate · steps `drop_down` / `tap` · OBJ camera_pole · OBJ cell_doors · OBJ bar_chain ·
  //   OBJ noise_trap · OBJ bin_fire · OBJ torch_flash · H2Stage.E039.events(S) (foley) · OBJ[type].light29 (the one hook line in 94a).
  {
    const f1 = (v) => (Math.round(v * 10) / 10).toString(), f3 = (v) => (Math.round(v * 1000) / 1000).toString();
    const pt = (p) => f1(p[0]) + "," + f1(p[1]);
    const hidQ = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const kvQ = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : Array.isArray(k) ? keyAt(k, t, d0) : d0);
    const winQ = (w, t) => (w === true ? true : Array.isArray(w) ? (typeof w[0] === "number" ? w.some((a) => t >= a && t < a + 0.6) : w.some(([a, b]) => t >= a && t < b)) : false);
    const rndQ = (s) => (hash(String(s)) % 100003) / 100003;
    const pathQ = (parent, attrs) => el("path", Object.assign({ fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round" }, attrs || {}), parent);
    const pxM = (S, x, y, m) => (m * 100 / 1.8) * scaleAt(S ? S.plate : null, y, x); // metres → px on the floor at (x, y)
    const lerpP = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const flickQ = (t, s) => 0.78 + 0.14 * Math.sin(t * 23 + s) + 0.08 * Math.sin(t * 61 + s * 2.3);
    const sortQ = (S, o, z) => { if (!S || o._srt39) return; const ob = S.objs.find((x) => x.o === o); if (ob) { ob.sortable = true; if (ob.g.parentNode) try { ob.g.parentNode.removeChild(ob.g); } catch (e) { /* */ } } hidQ(o, "_srt39", true); hidQ(o, "_z", z); };
    const toFrontQ = (S, g) => { if (S && S.front && g.parentNode !== S.front) try { S.front.appendChild(g); } catch (e) { /* validator */ } };
    const guard = (k) => { if (OBJ[k]) throw new Error("H2 stage: E039 object name taken: " + k); };

    // ================================================================ 2. THE ELECTRIFIED FENCE
    // OBJ fence_wire { from, to (the FOOT line under the wires), h? (m, 2.6: the top strand), low? (m, 0.35: the lowest), strands? (5),
    //   posts? (n, every ≈ 3 m), sag? (px, 3), color? ("#8f969c"), insul? ("#f1f2ee": the insulator knobs), live?: [[t0, t1]] (fed: blue arcs
    //   crawl along the strands, a hum glow, blue light on the figures near it), arcs? (4: arcs alive at once), across?: true (arcs jump
    //   between strands too), bow?: [[t, m]] (the run bows toward the camera in the middle — the crowd leaning on it; dir? −1 = away),
    //   u? (0.5) / w? (0.5) (where / how wide the bow is), touch?: [[t, u]] (extra spark bursts), auto?: true (every crowd member killed
    //   with kill style "shock" in this shot sparks + spits fire where it is, then smokes), smoke? (3 s), glow?: true, z? }
    guard("fence_wire");
    function fwGeo(o, S, t) {
      const a = o.from || [400, 800], b = o.to || [1500, 800], m = (x, y, v) => pxM(S, x, y, v);
      const hA = m(a[0], a[1], o.h ?? 2.6), hB = m(b[0], b[1], o.h ?? 2.6), lA = m(a[0], a[1], o.low ?? 0.35), lB = m(b[0], b[1], o.low ?? 0.35);
      const bw = kvQ(o.bow, t, 0), bu = o.u ?? 0.5, bwid = o.w ?? 0.5, mid = lerpP(a, b, bu), bpx = m(mid[0], mid[1], Math.abs(bw)) * Math.sign(bw || 0) * (o.dir ?? 1);
      const bowAt = (u) => { const d = Math.abs(u - bu) / (bwid / 2); return d >= 1 ? 0 : bpx * 0.5 * (1 + Math.cos(Math.PI * d)); };
      const ns = Math.max(2, o.strands ?? 5);
      const wire = (k, u) => { const f = lerpP(a, b, u), ht = lerp(lA, hA, 0) * 0 + lerp(lerp(lA, lB, u), lerp(hA, hB, u), k / (ns - 1)), sag = (o.sag ?? 3) * Math.sin(Math.PI * ((u * 8) % 1)) * 0, by = bowAt(u); return [f[0], f[1] - ht + by * 0.55 + sag - by * 0.25 * (k / (ns - 1))]; };
      return { a, b, ns, wire, bowAt, hA, hB, lA, lB };
    }
    OBJ.fence_wire = {
      make(g, o) {
        const E = { G: el("g", {}, g) };
        E.posts = pathQ(E.G, { stroke: INK, "stroke-width": 4.2 }); E.posts2 = pathQ(E.G, { stroke: "#6d7378", "stroke-width": 2.4 });
        E.wires = pathQ(E.G, { stroke: INK, "stroke-width": 1.8 }); E.wires2 = pathQ(E.G, { stroke: o.color || "#9aa1a7", "stroke-width": 0.9 });
        E.ins = pathQ(E.G, { stroke: INK, "stroke-width": 4.6 }); E.ins2 = pathQ(E.G, { stroke: o.insul || "#f1f2ee", "stroke-width": 3 });
        E.fx = el("g", {}, null); E.hum = pathQ(E.fx, { stroke: "#7cc6ff", "stroke-width": 9, opacity: 0 }); E.arcO = pathQ(E.fx, { stroke: "#5fb4ff", "stroke-width": 6.5, opacity: 0 }); E.arcI = pathQ(E.fx, { stroke: "#f4fbff", "stroke-width": 2, opacity: 0 });
        E.spk = pathQ(E.fx, { stroke: "#fff6c8", "stroke-width": 2.4 }); E.fire = el("path", { fill: "#ffb347", stroke: "none", opacity: 0.9 }, E.fx); E.flash = el("path", { fill: "#cfe9ff", stroke: "none", opacity: 0 }, E.fx);
        E.smoke = Array.from({ length: 36 }, () => el("circle", { fill: o.smokeColor || "#9a9fa4", opacity: 0 }, E.fx));
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; const G = fwGeo(o, S, t), Lx = Math.hypot(G.b[0] - G.a[0], G.b[1] - G.a[1]) || 1;
        sortQ(S, o, o.z ?? Math.max(G.a[1], G.b[1])); toFrontQ(S, E.fx);
        E.G.setAttribute("opacity", on ? 1 : 0); E.fx.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const np = o.posts ?? Math.max(2, Math.round(Lx / Math.max(60, pxM(S, G.a[0], G.a[1], 3))) + 1);
        let dp = "", dw = "", di = "";
        for (let i = 0; i < np; i++) { const u = i / (np - 1), f = lerpP(G.a, G.b, u), top = G.wire(G.ns - 1, u), by = G.bowAt(u); dp += `M${pt(f)} L${pt([top[0], top[1] - 6])} `; for (let k = 0; k < G.ns; k++) { const w = G.wire(k, u); di += `M${pt([w[0] - 1.2, w[1]])} L${pt([w[0] + 1.2, w[1]])} `; } void by; }
        for (let k = 0; k < G.ns; k++) { let d = ""; for (let i = 0; i <= 40; i++) { const w = G.wire(k, i / 40); d += (i ? "L" : "M") + pt(w); } dw += d + " "; }
        E.posts.setAttribute("d", dp); E.posts2.setAttribute("d", dp); E.wires.setAttribute("d", dw); E.wires2.setAttribute("d", dw); E.ins.setAttribute("d", di); E.ins2.setAttribute("d", di);
        const live = winQ(o.live, t), sd = Math.floor(t * 24);
        // the hum (a soft blue glow along the strands) + the arcs crawling along: jagged, flickering, jumping between strands
        if (live) {
          E.hum.setAttribute("d", dw); E.hum.setAttribute("opacity", f3(0.16 * flickQ(t, 1.3))); let ad = "";
          const na = o.arcs ?? 4, jag = (p0, p1, n, amp, tag) => { let d = ""; for (let j = 0; j <= n; j++) { const q = lerpP(p0, p1, j / n), e = j === 0 || j === n ? 0 : 1, dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, r = (rndQ(tag + "j" + j + sd) - 0.5) * 2 * amp * e; d += (j ? "L" : "M") + pt([q[0] + nx * r, q[1] + ny * r]); } return d + " "; };
          for (let i = 0; i < na; i++) {
            const r0 = rndQ((o.id || "fw") + i), sp = 0.08 + 0.1 * r0, uc = (r0 * 7.3 + t * sp * (i % 2 ? 1 : -1) + 10) % 1, span = 0.04 + 0.05 * rndQ(i + "s" + Math.floor(t * 3));
            if (rndQ(i + "on" + sd) < 0.16) continue; // flicker off now and then
            const k0 = Math.floor(rndQ(i + "k" + sd) * G.ns), u0 = clamp(uc - span / 2, 0, 1), u1 = clamp(uc + span / 2, 0, 1), amp = 3 + 5 * rndQ(i + "a" + sd);
            // along its strand: a crackling run of short jagged bolts
            const m = 3; for (let j = 0; j < m; j++) ad += jag(G.wire(k0, lerp(u0, u1, j / m)), G.wire(k0, lerp(u0, u1, (j + 1) / m)), 4, amp, i + "r" + j);
            // now and then it jumps to the next strand: a diagonal bolt between them
            if (o.across !== false && rndQ(i + "x" + sd) > 0.45) { const k1 = k0 + (k0 < G.ns - 1 && (k0 === 0 || rndQ(i + "d" + sd) > 0.5) ? 1 : -1), ub = lerp(u0, u1, rndQ(i + "b" + sd)); ad += jag(G.wire(k0, ub), G.wire(k1, ub + (rndQ(i + "c" + sd) - 0.5) * span), 5, amp * 1.3, i + "b"); }
          }
          E.arcO.setAttribute("d", ad); E.arcI.setAttribute("d", ad); E.arcO.setAttribute("opacity", f3(0.55 * flickQ(t, 2))); E.arcI.setAttribute("opacity", 0.95);
        } else { E.hum.setAttribute("opacity", 0); E.arcO.setAttribute("opacity", 0); E.arcI.setAttribute("opacity", 0); }
        // contacts: written touches + every crowd member killed with style "shock" (sparks, a spit of fire, then its body smokes)
        const C = fwContacts(o, S); let sk = "", fr = "", fl = "", si = 0;
        for (const c of C) {
          const u = t - c.t; if (u < -0.02) continue;
          if (u < 0.5) { const r = rndQ(c.key); for (let j = 0; j < 9; j++) { const an = (j / 9) * 2 * Math.PI + r * 3, d0 = 3 + 50 * u * (0.6 + rndQ(c.key + j)), d1 = d0 + 9 * (1 - u * 1.6); sk += `M${pt([c.x + Math.cos(an) * d0 * c.k, c.y + Math.sin(an) * d0 * c.k + 60 * u * u * c.k])} L${pt([c.x + Math.cos(an) * d1 * c.k, c.y + Math.sin(an) * d1 * c.k + 60 * u * u * c.k])} `; } }
          if (u < 0.12) { const R = 22 * c.k * (1 - u / 0.12); fl += `M${f1(c.x - R)},${f1(c.y)} a${f1(R)},${f1(R)} 0 1,0 ${f1(2 * R)},0 a${f1(R)},${f1(R)} 0 1,0 ${f1(-2 * R)},0 Z `; }
          if (u < 0.6 && c.fire) { const hh = 26 * c.k * (1 - u / 0.6) * (0.7 + 0.3 * Math.sin(t * 40 + c.x)); fr += `M${pt([c.x - 6 * c.k, c.y])} Q${pt([c.x - 3 * c.k, c.y - hh * 0.6])} ${pt([c.x, c.y - hh])} Q${pt([c.x + 3 * c.k, c.y - hh * 0.6])} ${pt([c.x + 6 * c.k, c.y])} Z `; }
          if (c.smoke && u > 0.2 && u < c.smoke && si < E.smoke.length - 2) for (let j = 0; j < 3; j++) { const age = ((u - 0.2) * 0.45 + j / 3) % 1, el2 = E.smoke[si++]; el2.setAttribute("cx", f1(c.sx + (o.wind ?? 8) * age * c.k * 4)); el2.setAttribute("cy", f1(c.sy - 70 * age * c.k)); el2.setAttribute("r", f1((3 + 10 * age) * c.k)); el2.setAttribute("opacity", f3(0.45 * (1 - age) * clamp((c.smoke - u) / 0.8, 0, 1))); }
        }
        for (; si < E.smoke.length; si++) E.smoke[si].setAttribute("opacity", 0);
        E.spk.setAttribute("d", sk); E.fire.setAttribute("d", fr); E.flash.setAttribute("d", fl); E.flash.setAttribute("opacity", fl ? 0.75 : 0);
      },
      light29(o, t, S) {
        if (!winQ(o.live, t) || o.glow === false) return null; const G = fwGeo(o, S, t), out = [];
        for (const u of [0.15, 0.5, 0.85]) { const w = G.wire(Math.floor(G.ns / 2), u); out.push({ x: w[0], y: w[1], c: "#8fd0ff", r: 480, k: 0.55 * flickQ(t, u * 9) }); }
        for (const c of fwContacts(o, S)) { const u = t - c.t; if (u >= 0 && u < 0.4) out.push({ x: c.x, y: c.y, c: "#d8f0ff", r: 380, k: 1.3 * (1 - u / 0.4) }); }
        return out;
      },
    };
    function fwContacts(o, S) {
      if (o._fwc && o._fwc.S === S) return o._fwc.list; const list = [];
      const G0 = fwGeo(o, S, 0), Lx = Math.hypot(G0.b[0] - G0.a[0], G0.b[1] - G0.a[1]) || 1;
      for (const [tt, u] of o.touch || []) { const w = G0.wire(1, u); list.push({ t: tt, x: w[0], y: w[1], sx: w[0], sy: w[1], k: scaleAt(S.plate, w[1], w[0]), fire: true, smoke: 0, key: "t" + tt + u }); }
      if (o.auto !== false) for (const cw of S.crowds || []) {
        const K = cw.C.kill ? crowdKills(cw.C, cw.m) : null; if (!K) continue;
        cw.m.forEach((m, i) => {
          const k = K[i]; if (!k || k.style !== "shock") return;
          const cs = crowdState(cw.C, m, k.t), ms = scaleAt(S.plate, cs.y, cs.x, cw.C.ground) * (cw.C.scale || 1), f = cs.dir || m.face || 1;
          // the nearest point of the wire run to its reaching hand
          const hx = cs.x + f * 14 * ms, u = clamp(((hx - G0.a[0]) * (G0.b[0] - G0.a[0]) + (cs.y - G0.a[1]) * (G0.b[1] - G0.a[1])) / (Lx * Lx), 0, 1), w = G0.wire(Math.min(G0.ns - 1, 2), u);
          list.push({ t: k.t, x: Math.abs(w[0] - hx) < 120 * ms ? w[0] : hx, y: Math.abs(w[0] - hx) < 120 * ms ? w[1] : cs.y - 62 * ms, sx: cs.x, sy: cs.y - 40 * ms, k: ms * 1.2, fire: true, smoke: o.smoke ?? 3, key: "c" + i + "_" + k.t });
        });
      }
      hidQ(o, "_fwc", { S, list }); return list;
    }
    // crowd kill style "shock" (any wave: `kill: { at, dur, n, style: "shock", fall? (1.3) }`): the body stiffens with the arms jerked
    // out, shudders, smokes (with a fence_wire in the shot), then drops back flat — cartoon, no burns drawn
    if (!DOWN.shock) {
      const SK = (j) => ({ lean: -8 + j * 2.5, bob: 0, ht: -14 + j * 4, legs: [{ a: 4 - j, k: 0 }, { a: -5 + j, k: 0 }], arms: [{ a: 104 + j * 7, e: -4 }, { a: 96 - j * 6, e: 2 }] });
      DOWN.shock = [[SK(0), 0.04], [SK(1), 0.1], [SK(-1), 0.16], [SK(1), 0.22], [SK(-1), 0.28], [SK(0.5), 0.36], [{ lean: -30, bob: 6, ht: -20, legs: [{ a: 20, k: 10 }, { a: 4, k: 16 }], arms: [{ a: 140, e: 20 }, { a: 120, e: 30 }] }, 0.6], ["lie_back", 0.9]];
    }

    // ================================================================ body_pile — the burnt dead piled against a gate / the wire
    // OBJ body_pile { id, from, to (its foot line), h?: m | [[t, m]] (its height now: it grows with the kills), depth? (m, 1.4: how far it spills
    //   toward the camera), burnt?: true (charred grey-black, smoke wisps), smoke?: true, seed?, climb?: true (a stage ground with this id
    //   is added: a crowd / actor with `ground: "<id>"` keeps the pile foot's size while it climbs it — crowd phase move `go.to` up the
    //   heap), z? } — a mound of tangled bodies: heads, arms and legs out of it at every angle, more of them as it rises.
    guard("body_pile");
    OBJ.body_pile = {
      make(g, o) { const E = { G: el("g", {}, g) }; E.mound = el("path", { stroke: "none" }, E.G); E.base = el("path", { stroke: "none" }, E.G); E.bodies = el("g", {}, E.G); E.smoke = Array.from({ length: 14 }, () => el("circle", { fill: "#55585b", opacity: 0 }, E.G)); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const a = o.from || [600, 800], b = o.to || [1300, 800], burnt = o.burnt !== false, mid = lerpP(a, b, 0.5), ms = o.s ?? scaleAt(S.plate, mid[1], mid[0], o.ground); // motion 51 pass: `s` / `ground` (a named stage ground) set the pile's size
        sortQ(S, o, o.z ?? Math.max(a[1], b[1]) + 2); E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const H = (Math.max(0, kvQ(o.h, t, 1.2)) * 100 / 1.8) * ms, Dp = ((o.depth ?? 1.4) * 100 / 1.8) * ms * 0.35, N = 28, top = [], bot = [], mid30 = [];
        const envAt = (u) => Math.pow(Math.sin(Math.PI * clamp(u * 1.08 - 0.04, 0, 1)), 0.55);
        for (let i = 0; i <= N; i++) { const u = i / N, f = lerpP(a, b, u), env = envAt(u), bump = 1 + 0.08 * Math.sin(u * 23 + (o.seed || 1)) + 0.05 * Math.sin(u * 51); top.push([f[0], f[1] - H * env * bump]); bot.push([f[0], f[1] + Dp * env]); mid30.push([f[0], f[1] - H * env * 0.22]); }
        // pass B (owner: "a brown mud mound with dots"): only a dark shadow inside the heap (the gaps between the bodies) and a thin dark base;
        // the heap itself is bodies: lying stick figures in W01 colours, a few in orange overalls, charred dark when burnt
        E.mound.setAttribute("d", "M" + top.map(pt).join("L") + "L" + bot.slice().reverse().map(pt).join("L") + "Z"); E.mound.setAttribute("fill", "#1d1c1a"); E.mound.setAttribute("opacity", 0.5);
        E.base.setAttribute("d", "M" + mid30.map(pt).join("L") + "L" + bot.slice().reverse().map(pt).join("L") + "Z"); E.base.setAttribute("fill", "#161513"); E.base.setAttribute("opacity", 0.85);
        const ch = (c) => (burnt ? shadeHex(c, 0.55) : c), headC = ch("#a9b89a"), skinLine = ch("#7d8a74"), cloth = [ch("#d9772b"), ch("#6d7580"), ch("#7b6a58"), ch("#5d6b7a"), ch("#8a8f93"), ch("#d9772b"), ch("#55614f")];
        const bl = 62 * ms, rows = Math.max(1, Math.round(H / (11 * ms))), items = [];
        for (let r = 0; r < rows; r++) {
          const fy = (r + 0.5) / rows; // 0 = the foot, 1 = the top
          for (let i = 0; i < 40; i++) {
            const r1 = rndQ((o.seed || 0) + "u" + r + "_" + i), r2 = rndQ((o.seed || 0) + "v" + r + "_" + i), r3 = rndQ((o.seed || 0) + "a" + r + "_" + i);
            const u = (i + 0.3 + 0.4 * r1) * (bl * 0.62) / Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1])); if (u > 1) break;
            const env = envAt(u); if (env * 0.98 < fy + 0.02) continue;
            const f = lerpP(a, b, u), y0 = f[1] + Dp * env * (0.55 - fy * 0.5) - H * env * fy * (0.92 + 0.06 * r2), an = (r3 - 0.5) * (fy > 0.75 ? 1.2 : 0.9) + (r2 > 0.82 ? 1.3 : 0);
            items.push({ c: [f[0] + (r2 - 0.5) * 10 * ms, y0], k: ms * (0.95 + 0.15 * r1), an, r1, r2, r3, fy, flip: r1 > 0.5 ? 1 : -1, col: cloth[Math.floor(r2 * cloth.length * 0.999)] });
          }
        }
        items.sort((p, q) => q.fy - p.fy || p.c[1] - q.c[1]);
        if (!E.pool) E.pool = [];
        items.forEach((b0, i) => {
          let q = E.pool[i]; if (!q) { q = { g: el("g", {}, E.bodies) }; q.l1 = pathQ(q.g, { stroke: INK }); q.l2 = pathQ(q.g, {}); q.t1 = pathQ(q.g, { stroke: INK }); q.t2 = pathQ(q.g, {}); q.h = el("path", { stroke: INK }, q.g); E.pool.push(q); }
          const { c, k, an, r1, r2, r3, flip } = b0, ca = Math.cos(an), sa = Math.sin(an), P2 = (x, y) => [c[0] + (flip * x * ca - y * sa) * k, c[1] + (flip * x * sa + y * ca) * k];
          // a body lying along x: head at −30, the trunk to +2, legs on to +34, arms out from the shoulders (bent every which way)
          const limbs = `M${pt(P2(-18, 0))} L${pt(P2(-8 + 12 * r1, -12 + 4 * r2))} L${pt(P2(2 + 14 * r2, -18 + 10 * r3))} M${pt(P2(-18, 0))} L${pt(P2(-10 + 10 * r3, 10))} L${pt(P2(-2 + 8 * r1, 16 - 6 * r2))} M${pt(P2(2, 0))} L${pt(P2(16, -4 + 8 * r3))} L${pt(P2(32, -2 + 10 * r1 - 5))} M${pt(P2(2, 0))} L${pt(P2(17, 5))} L${pt(P2(30 + 4 * r2, 10 - 8 * r3))}`;
          q.l1.setAttribute("d", limbs); q.l2.setAttribute("d", limbs); q.l1.setAttribute("stroke-width", f1(3.2 * k)); q.l2.setAttribute("stroke-width", f1(1.5 * k)); q.l2.setAttribute("stroke", skinLine);
          const trunk = `M${pt(P2(-22, 0))} L${pt(P2(2, 0))}`; q.t1.setAttribute("d", trunk); q.t2.setAttribute("d", trunk); q.t1.setAttribute("stroke-width", f1(7.4 * k)); q.t2.setAttribute("stroke-width", f1(5.2 * k)); q.t2.setAttribute("stroke", b0.col);
          const hc = P2(-30, 0), R = 6.8 * k; q.h.setAttribute("d", `M${f1(hc[0] - R)},${f1(hc[1])} a${f1(R)},${f1(R)} 0 1,0 ${f1(2 * R)},0 a${f1(R)},${f1(R)} 0 1,0 ${f1(-2 * R)},0 Z`); q.h.setAttribute("fill", headC); q.h.setAttribute("stroke-width", f1(1.4 * k)); q.g.setAttribute("opacity", 1);
        });
        for (let i = items.length; i < E.pool.length; i++) E.pool[i].g.setAttribute("opacity", 0);
        E.smoke.forEach((c, j) => { if (!burnt || o.smoke === false) { c.setAttribute("opacity", 0); return; } const u = rndQ("ps" + j), f = lerpP(a, b, 0.1 + 0.8 * u), env = Math.sin(Math.PI * (0.1 + 0.8 * u)), age = (t * 0.22 + rndQ("pa" + j)) % 1; c.setAttribute("cx", f1(f[0] + 30 * age * ms)); c.setAttribute("cy", f1(f[1] - H * env - 90 * age * ms)); c.setAttribute("r", f1((5 + 18 * age) * ms)); c.setAttribute("opacity", f3(0.35 * (1 - age) * clamp(H / (40 * ms), 0, 1))); });
      },
    };

    // ================================================================ the generator + step `switch`
    // OBJ generator { id, x, y (the front bottom edge's middle, on the floor), w? (m, 2.6), color? ("#e2b322" yellow), face? (1: the control
    //   panel + main switch on the right end), lever?: [[t, 0 | 1]] (the main switch: 1 = on), run?: [[t0, t1]] (roaring; none = while the
    //   lever is on, starting 0.3 s after it with a black cough), cables?: [[x, y], …] (a heavy cable run from the box: to the fence),
    //   dead?: t (it dies: a last cough, the shake stops), light? (0..1, 0.5: the room's light on it; 1 = daylight yellow) } — a big yellow
    //   standby generator box on skids (pass B: shaded by the room, its end wall, louvre vents, a lit panel): louvres, an exhaust stack, a control
    //   panel with a green lamp and the heavy main switch handle. Running: the box shakes, exhaust smoke puffs, the louvres glow a little.
    // Step `switch: "<generator id>" | { obj, to?: "on" | "off" (default: the other way), dur? (0.55) }` — the actor reaches up to the
    //   handle (both hands on it), throws it (lever_up → lever_down for "on"), the generator's lever key at t + 0.6 × dur.
    guard("generator");
    function genGeo(o, S) { const s = o.s || scaleAt(S.plate, o.y, o.x), W = (o.w ?? 2.6) * 100 / 1.8 * s, H = W * 0.52, f = o.face ?? 1; return { s, W, H, f, x0: o.x - W / 2, x1: o.x + W / 2, y: o.y }; }
    const genLever = (o, t) => clamp(kvQ(o._lever39 || o.lever, t, 0), 0, 1);
    function genRun(o, t) {
      if (o.dead != null && t >= o.dead + 0.6) return 0;
      if (o.run) return winQ(o.run, t) ? 1 : 0;
      const L = o._lever39 || o.lever; if (!Array.isArray(L)) return 0; let on = 0, since = -1;
      for (const [k, v] of L) if (t >= k) { if (v >= 0.5 && !on) since = k; on = v >= 0.5 ? 1 : 0; }
      return on && t >= since + 0.3 ? 1 : 0;
    }
    function genKnob(o, t, S) { const G = genGeo(o, S), lv = genLever(o, t), px = G.f > 0 ? G.x1 - 0.08 * G.W : G.x0 + 0.08 * G.W, py = G.y - 0.62 * G.H, an = (-40 + 80 * lv) * D2R, L = 0.2 * G.H; return [px + G.f * Math.sin(an) * L * 0.4, py - Math.cos(an) * L]; }
    OBJ.generator = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }; E.box = el("g", {}, E.G);
        E.end = el("path", { stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, E.box); // pass B: the end wall (depth)
        E.cab = el("path", { stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.box); E.top = el("path", { stroke: INK, "stroke-width": 2 }, E.box);
        E.shadeG = el("path", { stroke: "none" }, E.box); E.rim = pathQ(E.box, { stroke: "#fff1c4", "stroke-width": 1.4 }); // pass B: shading + a highlight edge
        E.lvBox = el("path", { stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, E.box); // pass B: recessed louvre panels (vents)
        E.lv = pathQ(E.box, { stroke: INK, "stroke-width": 1.6 }); E.lvGlow = pathQ(E.box, { stroke: "#ff8a3a", "stroke-width": 1.2, opacity: 0 }); E.lvLip = pathQ(E.box, { stroke: "#d8c27a", "stroke-width": 0.8 });
        E.skid = el("path", { fill: "#2e3134", stroke: INK, "stroke-width": 1.8 }, E.box); E.stack = el("path", { fill: "#3c4044", stroke: INK, "stroke-width": 1.6 }, E.box);
        E.panel = el("path", { fill: "#3d4146", stroke: INK, "stroke-width": 1.4 }, E.box); E.lamp = el("circle", { stroke: INK, "stroke-width": 0.8 }, E.box);
        E.panelGlow = el("path", { fill: "#bfe8c8", stroke: "none", opacity: 0 }, E.box); E.lamp2 = el("circle", { stroke: INK, "stroke-width": 0.6 }, E.box); E.gauge = el("circle", { fill: "#e8e4d6", stroke: INK, "stroke-width": 0.6 }, E.box); E.needle = pathQ(E.box, { stroke: "#c8322a", "stroke-width": 0.8 }); E.handle = pathQ(E.box, { stroke: INK, "stroke-width": 5 }); E.handle2 = pathQ(E.box, { stroke: "#c8322a", "stroke-width": 3 });
        E.cable = pathQ(E.G, { stroke: INK, "stroke-width": 5 }); E.cable2 = pathQ(E.G, { stroke: "#2b2b2b", "stroke-width": 3.2 });
        E.smoke = Array.from({ length: 10 }, () => el("circle", { fill: "#3a3a3a", opacity: 0 }, E.G));
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; const G = genGeo(o, S); sortQ(S, o, o.z ?? o.y); E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const run = genRun(o, t), sh = run ? [Math.sin(t * 71) * 1.1 * G.s, Math.sin(t * 53 + 1) * 0.9 * G.s] : [0, 0], col = o.color || "#e2b322";
        E.box.setAttribute("transform", `translate(${f1(sh[0])},${f1(sh[1])})`);
        const { x0, x1, y, W, H } = G, d = H * 0.22; // d = the box's top face depth (seen from a little above)
        E.skid.setAttribute("d", `M${f1(x0 - 4)},${f1(y)} L${f1(x1 + 4)},${f1(y)} L${f1(x1 + 4)},${f1(y - 0.07 * H)} L${f1(x0 - 4)},${f1(y - 0.07 * H)} Z`);
        // pass B (owner: "flat bright yellow in a dark room"): lit by the room (`light` 0..1, 0.62), a darker shaded body with a lit top edge,
        // the end wall for depth, recessed LOUVRE panels (slats with a light lip: vents, not lines of writing), a lit control panel
        const lt = clamp(o.light ?? 0.5, 0.2, 1), mixG = (p, q, u) => "#" + [0, 2, 4].map((i) => Math.round(lerp(parseInt(p.slice(1 + i, 3 + i), 16), parseInt(q.slice(1 + i, 3 + i), 16), u)).toString(16).padStart(2, "0")).join(""), body = mixG(shadeHex(col, 0.42 + 0.58 * lt), "#2c3644", 0.34 * (1 - lt)); // the room's cool dark pulls the paint down
        E.end.setAttribute("d", G.f > 0 ? `M${f1(x0)},${f1(y - 0.07 * H)} L${f1(x0 - d * 0.55)},${f1(y - 0.07 * H - d * 0.5)} L${f1(x0 - d * 0.55)},${f1(y - H - d * 0.5)} L${f1(x0)},${f1(y - H)} Z` : `M${f1(x1)},${f1(y - 0.07 * H)} L${f1(x1 + d * 0.55)},${f1(y - 0.07 * H - d * 0.5)} L${f1(x1 + d * 0.55)},${f1(y - H - d * 0.5)} L${f1(x1)},${f1(y - H)} Z`); E.end.setAttribute("fill", shadeHex(body, 0.68));
        E.cab.setAttribute("d", `M${f1(x0)},${f1(y - 0.07 * H)} L${f1(x1)},${f1(y - 0.07 * H)} L${f1(x1)},${f1(y - H)} L${f1(x0)},${f1(y - H)} Z`); E.cab.setAttribute("fill", body);
        E.shadeG.setAttribute("d", `M${f1(x0)},${f1(y - 0.07 * H)} L${f1(x1)},${f1(y - 0.07 * H)} L${f1(x1)},${f1(y - 0.45 * H)} L${f1(x0)},${f1(y - 0.45 * H)} Z`); E.shadeG.setAttribute("fill", "#0d0e10"); E.shadeG.setAttribute("opacity", f3(0.28 * (1.1 - lt)));
        E.top.setAttribute("d", `M${f1(x0)},${f1(y - H)} L${f1(x1)},${f1(y - H)} L${f1(x1 - d * 0.6)},${f1(y - H - d)} L${f1(x0 + d * 0.6)},${f1(y - H - d)} Z`); E.top.setAttribute("fill", shadeHex(body, 1.16));
        E.rim.setAttribute("d", `M${f1(x0 + 2)},${f1(y - H + 1.5)} L${f1(x1 - 2)},${f1(y - H + 1.5)}`); E.rim.setAttribute("opacity", f3(0.35 + 0.4 * lt));
        let lv = "", lb = "", lp = ""; const pW = 0.24 * W, pH = 0.42 * H, py0 = y - 0.24 * H, nS = 6;
        for (const px0 of [x0 + 0.08 * W, x0 + 0.38 * W]) { lb += `M${f1(px0)},${f1(py0)} L${f1(px0 + pW)},${f1(py0)} L${f1(px0 + pW)},${f1(py0 - pH)} L${f1(px0)},${f1(py0 - pH)} Z `; for (let k = 0; k < nS; k++) { const yy = py0 - pH * (k + 0.55) / nS; lv += `M${f1(px0 + 3)},${f1(yy)} L${f1(px0 + pW - 3)},${f1(yy)} `; lp += `M${f1(px0 + 3)},${f1(yy - pH / nS * 0.42)} L${f1(px0 + pW - 3)},${f1(yy - pH / nS * 0.42)} `; } }
        E.lvBox.setAttribute("d", lb); E.lvBox.setAttribute("fill", shadeHex(body, 0.52));
        E.lv.setAttribute("d", lv); E.lv.setAttribute("stroke-width", f1(Math.max(1.4, pH / nS * 0.42))); E.lv.setAttribute("stroke", "#15171a"); E.lvLip.setAttribute("d", lp); E.lvLip.setAttribute("stroke", shadeHex(body, 1.25)); E.lvLip.setAttribute("opacity", 0.8);
        E.lvGlow.setAttribute("d", lv); E.lvGlow.setAttribute("opacity", f3(run ? 0.35 * flickQ(t, 3) : 0));
        const sx = x0 + 0.24 * W; E.stack.setAttribute("d", `M${f1(sx)},${f1(y - H - d * 0.5)} L${f1(sx)},${f1(y - H - 0.5 * H)} L${f1(sx + 0.05 * W)},${f1(y - H - 0.5 * H)} L${f1(sx + 0.05 * W)},${f1(y - H - d * 0.5)} Z`);
        const pxp = G.f > 0 ? x1 - 0.22 * W : x0 + 0.06 * W; E.panel.setAttribute("d", `M${f1(pxp)},${f1(y - 0.86 * H)} L${f1(pxp + 0.16 * W)},${f1(y - 0.86 * H)} L${f1(pxp + 0.16 * W)},${f1(y - 0.42 * H)} L${f1(pxp)},${f1(y - 0.42 * H)} Z`);
        E.lamp.setAttribute("cx", f1(pxp + 0.05 * W)); E.lamp.setAttribute("cy", f1(y - 0.76 * H)); E.lamp.setAttribute("r", f1(0.025 * W)); E.lamp.setAttribute("fill", run ? "#5dff7a" : "#2f5236");
        // pass B: the panel lit from within while it runs (a pale glow on its face), a second amber lamp, a gauge with a needle
        E.panelGlow.setAttribute("d", `M${f1(pxp + 2)},${f1(y - 0.84 * H)} L${f1(pxp + 0.16 * W - 2)},${f1(y - 0.84 * H)} L${f1(pxp + 0.16 * W - 2)},${f1(y - 0.44 * H)} L${f1(pxp + 2)},${f1(y - 0.44 * H)} Z`); E.panelGlow.setAttribute("opacity", f3(run ? 0.22 * flickQ(t, 7) : 0.04));
        E.lamp2.setAttribute("cx", f1(pxp + 0.11 * W)); E.lamp2.setAttribute("cy", f1(y - 0.76 * H)); E.lamp2.setAttribute("r", f1(0.02 * W)); E.lamp2.setAttribute("fill", run ? "#ffb347" : "#5a4424");
        const gc = [pxp + 0.08 * W, y - 0.58 * H], gr = 0.035 * W; E.gauge.setAttribute("cx", f1(gc[0])); E.gauge.setAttribute("cy", f1(gc[1])); E.gauge.setAttribute("r", f1(gr)); const na = (run ? -30 + 6 * Math.sin(t * 9) : -130) * D2R; E.needle.setAttribute("d", `M${pt(gc)} L${pt([gc[0] + Math.sin(na) * gr * 0.85, gc[1] - Math.cos(na) * gr * 0.85])}`);
        const kb = genKnob(o, t, S), pv = [G.f > 0 ? x1 - 0.08 * W : x0 + 0.08 * W, y - 0.62 * H], hd = `M${pt(pv)} L${pt(kb)}`; E.handle.setAttribute("d", hd); E.handle2.setAttribute("d", hd);
        if (o.cables && o.cables.length) { const p0 = [x0 + 0.04 * W, y - 0.1 * H], dd = `M${pt(p0)} ` + o.cables.map((p) => "L" + pt(p)).join(" "); E.cable.setAttribute("d", dd); E.cable2.setAttribute("d", dd); } else { E.cable.setAttribute("d", ""); E.cable2.setAttribute("d", ""); }
        // exhaust: steady grey puffs while it runs, a black cough at the start and at the end
        const st0 = genStart(o, S), dead = o.dead;
        E.smoke.forEach((c, j) => {
          const age = (t * 1.6 + j / 10) % 1, cough = (st0 != null && t - st0 >= 0 && t - st0 < 1.2) || (dead != null && t - dead >= 0 && t - dead < 1);
          if (!run && !cough) { c.setAttribute("opacity", 0); return; }
          c.setAttribute("cx", f1(sx + 0.025 * W + 30 * age * G.s)); c.setAttribute("cy", f1(y - 1.5 * H - 80 * age * G.s)); c.setAttribute("r", f1((4 + (cough ? 22 : 12) * age) * G.s)); c.setAttribute("fill", cough ? "#1d1d1d" : "#6b6d70"); c.setAttribute("opacity", f3((cough ? 0.75 : 0.4) * (1 - age)));
        });
      },
      point(E, o, name, t, S) { return name === "switch" || name === "lever" ? genKnob(o, t ?? 0, S || o._stage) : null; },
      light29(o, t, S) { if (!genRun(o, t)) return null; const G = genGeo(o, S), px = G.f > 0 ? G.x1 - 0.14 * G.W : G.x0 + 0.14 * G.W; return [{ x: o.x, y: o.y - 0.5 * G.H, c: "#ffcf7a", r: 240, k: 0.5 }, { x: px, y: o.y - 0.65 * G.H, c: "#bfe8c8", r: 160, k: 0.35 }]; },
    };
    function genStart(o, S) { const L = o._lever39 || o.lever; if (o.run && o.run[0]) return o.run[0][0]; if (!Array.isArray(L)) return null; for (const [k, v] of L) if (v >= 0.5) return k + 0.3; return null; }

    // ================================================================ 3. TEAR GAS
    // OBJ tear_gas { id, x, y (where the canister comes to rest on the floor) | roll: { from: [x, y], to: [x, y], at?, dur? (0.9) } (rolled in,
    //   tumbling, through bars), hiss? (t: the gas starts — default the roll's end / 0), area?: [x0, y0, x1, y1] (the corridor / room: the cloud
    //   fills it in `fill` s and stays inside) | r? (m, 4), fill? (4 s), density? (0.82), color? ("#eef1f2"), clear?: t (it thins away over 6 s),
    //   canister?: true, s? } — the grey canister spinning on the floor with a white jet out of its head, the cloud rolling out low and
    //   rising, filling the space; drawn over the figures (the people inside are in it). Pass B: translucent wisps (≈ 50 % at most),
    //   thicker at the floor — the figures read through it; `density` scales it (1.2 = a thick fill, 0.5 = a haze).
    guard("tear_gas");
    function tgState(o, S, t) {
      const R = o.roll, at = R ? R.at ?? o._roll39 ?? 0 : 0, du = R ? R.dur ?? 0.9 : 0, end = R ? R.to || [o.x, o.y] : [o.x, o.y];
      let p = end, rot = 0;
      if (R && t < at + du) { const u = clamp((t - at) / du, 0, 1), e = 1 - (1 - u) * (1 - u); p = t < at ? R.from : [lerp(R.from[0], end[0], e), lerp(R.from[1], end[1], e) - Math.abs(Math.sin(u * Math.PI * 3)) * 6 * (1 - u)]; rot = e * 720; }
      else if (R) rot = 720 + (t - at - du) * 90;
      const hs = o.hiss ?? (R ? at + du : 0), s = o.s || scaleAt(S.plate, end[1], end[0]);
      return { p, rot, hs, s, end };
    }
    OBJ.tear_gas = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), id: String(id || "tg").replace(/[^a-zA-Z0-9_-]/g, "") + "tg" };
        E.can = el("g", {}, E.G); const cg = el("g", { transform: "scale(1.3)" }, E.can); // the canister: drawn here (no rig call: a stage object)
        el("path", { d: "M-6,-3.4 L6,-3.4 L6,3.4 L-6,3.4 Z", fill: "#8f969c", stroke: INK, "stroke-width": 1.2 }, cg); el("path", { d: "M-2,-3.4 L-0.6,-3.4 L-0.6,3.4 L-2,3.4 Z", fill: "#41464b" }, cg); el("path", { d: "M6,-1.8 L8.6,-1.8 L8.6,1.8 L6,1.8 Z", fill: "#6c7378", stroke: INK, "stroke-width": 0.9 }, cg);
        E.cloud = el("g", {}, null); E.low = el("g", {}, E.cloud); E.high = el("g", {}, E.cloud); E.puffs = Array.from({ length: 56 }, (_, j) => el("ellipse", { opacity: 0 }, j % 3 === 2 ? E.high : E.low)); /* pass B: two soft layers (thick at the floor, thin above), each puff ≤ its layer's opacity: never a white wall */ E.jet = pathQ(E.cloud, { stroke: "#f6f8f9", "stroke-width": 6, opacity: 0 }); E.jp = Array.from({ length: 8 }, () => el("circle", { fill: "#f6f8f9", opacity: 0 }, E.cloud));
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; const st = tgState(o, S, t); sortQ(S, o, o.z ?? st.end[1]); toFrontQ(S, E.cloud);
        if (!E._blur) { E._blur = true; try { const D = S.sinkDefs || (S.sinkDefs = el("defs", {}, S.svg)), f = el("filter", { id: E.id + "b", x: "-20%", y: "-30%", width: "140%", height: "160%" }, D); el("feGaussianBlur", { stdDeviation: f1(Math.max(3, 7 * st.s)) }, f); E.cloud.setAttribute("filter", `url(#${E.id}b)`); } catch (e) { /* validator DOM */ } }
        E.G.setAttribute("opacity", on && o.canister !== false ? 1 : 0); E.cloud.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        E.can.setAttribute("transform", `translate(${f1(st.p[0])},${f1(st.p[1] - 4.4 * st.s)}) rotate(${f1(st.rot % 360)}) scale(${f3(st.s)})`);
        const u = t - st.hs, col = o.color || "#eef1f2", fill = o.fill ?? 4, dens = o.density ?? 0.82, clr = o.clear != null ? clamp(1 - (t - o.clear) / 6, 0, 1) : 1;
        if (u < 0) { E.jet.setAttribute("opacity", 0); E.puffs.forEach((c) => c.setAttribute("opacity", 0)); E.jp.forEach((c) => c.setAttribute("opacity", 0)); return; }
        const jl = (28 + 8 * Math.sin(t * 30)) * st.s * 1.6, ja = -70 * D2R + Math.sin(t * 9) * 0.3; E.jet.setAttribute("d", `M${pt([st.p[0], st.p[1] - 6 * st.s])} Q${pt([st.p[0] + Math.cos(ja) * jl * 0.5 + 4, st.p[1] - 6 * st.s + Math.sin(ja) * jl * 0.5])} ${pt([st.p[0] + Math.cos(ja) * jl, st.p[1] - 6 * st.s + Math.sin(ja) * jl])}`); E.jet.setAttribute("stroke-width", f1(3.4 * st.s)); E.jet.setAttribute("opacity", f3(0.55 * clr));
        E.jp.forEach((c, j) => { const age = (t * 2.2 + j / 8) % 1, r = (2 + 9 * age) * st.s * 1.3; c.setAttribute("cx", f1(st.p[0] + Math.cos(ja) * jl * age * 1.4 + Math.sin(t * 7 + j) * 3)); c.setAttribute("cy", f1(st.p[1] - 6 * st.s + Math.sin(ja) * jl * age * 1.4)); c.setAttribute("r", f1(r)); c.setAttribute("opacity", f3(0.7 * (1 - age) * clr)); });
        const A = o.area || (() => { const r = pxM(S, st.end[0], st.end[1], o.r ?? 4); return [st.end[0] - r, st.end[1] - r * 0.9, st.end[0] + r, st.end[1] + r * 0.15]; })(), grow = clamp(u / fill, 0, 1);
        // pass B (owner: "an opaque white wall"): translucent and wispy — soft puffs with gaps between them, drifting, the low layer
        // (hugging the floor) thicker than the high one; the LAYER carries the opacity (overlaps never add up past it): the people in
        // it read through at ≈ 50 %. density scales both layers (default 0.8 → floor ≈ 0.46, above ≈ 0.26).
        E.low.setAttribute("opacity", f3(clamp(dens * 0.58, 0, 0.85) * (0.35 + 0.65 * grow) * clr)); E.high.setAttribute("opacity", f3(clamp(dens * 0.33, 0, 0.6) * (0.2 + 0.8 * grow) * clr));
        const Aw = A[2] - A[0], Ah = A[3] - A[1];
        E.puffs.forEach((c, j) => {
          const r1 = rndQ((o.id || "tg") + "a" + j), r2 = rndQ((o.id || "tg") + "b" + j), r3 = rndQ((o.id || "tg") + "c" + j), born = r3 * fill * 0.9, hi = j % 3 === 2;
          if (u < born) { c.setAttribute("opacity", 0); return; }
          const v = clamp((u - born) / (fill * 0.8), 0, 1), e = 1 - (1 - v) * (1 - v);
          // its place: spread along the space with gaps (a jittered row), the low ones near the floor line, the high ones up in the air
          const tx = A[0] + Aw * ((j * 0.618 + r1 * 0.35) % 1), ty = hi ? A[1] + Ah * (0.15 + 0.45 * r2) : A[3] - Ah * (0.04 + 0.34 * r2 * r2);
          const drift = Math.sin(t * (0.28 + 0.2 * r2) + j * 1.7) * 26 * st.s + (t - born) * 6 * st.s * (r1 - 0.5);
          const x = lerp(st.end[0], tx, e) + drift, y = lerp(st.end[1] - 8 * st.s, ty, e) - 5 * Math.sin(t * 0.4 + j * 2) * st.s;
          const R = (12 + 26 * e + 6 * Math.sin(t * 0.7 + j)) * st.s * (0.75 + 0.6 * r2) * (hi ? 1.25 : 1), ry = R * (hi ? 0.5 : 0.62);
          c.setAttribute("cx", f1(x)); c.setAttribute("cy", f1(y)); c.setAttribute("rx", f1(R * (1.35 + 0.4 * r1))); c.setAttribute("ry", f1(ry)); c.setAttribute("fill", j % 4 ? col : shadeHex(col, 0.92)); c.setAttribute("opacity", f3((0.55 + 0.45 * r3) * (0.4 + 0.6 * e)));
        });
      },
    };

    // ================================================================ 4. THE VENTS
    // OBJ duct { id, from, to | points: [[x, y], …] (the duct's FLOOR line inside, on screen; bends = more points), h? (px: its inside height —
    //   default 0.62 m at the floor's size), wall? (px, 7), color? ("#a3abb2" galvanised), inside? ("#1d2226"), seams? (px, 110), torch?:
    //   "<actor key>" (a torch beam inside from that actor's head along the duct), grates?: [{ u (0..1 along), w? (px, 60), open?: [[t, 0..1]]
    //   (lifted out of the floor of the duct), side?: "bottom" }], dust?: true, z? } — the duct cut away along its length (the near wall gone):
    //   the dark inside, the far wall's seams, the top + bottom walls in section; a figure crawling inside (actor gait `low_crawl` along the
    //   floor line, `scale` ≈ 0.6 for a child) sits between the far wall and the near cut edge.
    guard("duct");
    function ductPts(o) { return o.points && o.points.length >= 2 ? o.points : [o.from || [600, 300], o.to || [1300, 300]]; }
    OBJ.duct = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), cid: String(id || "dc").replace(/[^a-zA-Z0-9_-]/g, "") + "dc" };
        E.inside = el("path", { stroke: "none" }, E.G); E.seams = pathQ(E.G, { stroke: "#2a3035", "stroke-width": 1.4 });
        E.beamG = el("g", {}, E.G); E.beam = el("path", { fill: "#fff3b8", opacity: 0 }, E.beamG);
        E.topW = el("path", { stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, E.G); E.grates = el("g", {}, E.G);
        E.front = el("g", {}, null); E.botW = el("path", { stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, E.front); E.lip = pathQ(E.front, { stroke: "#e3e7ea", "stroke-width": 1 });
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; const P = ductPts(o), ys = P.map((p) => p[1]);
        const h = o.h ?? pxM(S, P[0][0], Math.max(...ys), 0.62), w = o.wall ?? Math.max(4, h * 0.11), col = o.color || "#a3abb2";
        sortQ(S, o, o.z ?? Math.min(...ys) - 2); E.G.setAttribute("opacity", on ? 1 : 0); E.front.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        if (!E._fr) { E._fr = true; const ob = S.objs.find((x) => x.o === o); if (ob) { const z2 = (o.z ?? Math.max(...ys)) + 2, go = { type: "__ductfront", _E: E }; hidQ(go, "_z", z2); const g2 = el("g", {}, null); g2.appendChild(E.front); S.objs.push({ o: go, g: g2, E: {}, sortable: true }); } }
        const up = (p, k) => [p[0], p[1] - k], topI = P.map((p) => up(p, h)), topO = P.map((p) => up(p, h + w)), botO = P.map((p) => up(p, -w));
        E.inside.setAttribute("d", "M" + P.map(pt).join("L") + "L" + topI.slice().reverse().map(pt).join("L") + "Z"); E.inside.setAttribute("fill", o.inside || "#4a5258");
        let sd = ""; const segL = o.seams ?? Math.max(60, h * 1.7);
        for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = segL; d < L; d += segL) { const q = lerpP(a, b, d / L); sd += `M${pt(q)} L${pt(up(q, h))} `; } if (i > 0) sd += `M${pt(a)} L${pt(up(a, h))} `; }
        sd += "M" + P.map((p) => pt(up(p, h * 0.5))).join("L"); E.seams.setAttribute("d", sd); E.seams.setAttribute("opacity", 0.5);
        E.topW.setAttribute("d", "M" + topI.map(pt).join("L") + "L" + topO.slice().reverse().map(pt).join("L") + "Z"); E.topW.setAttribute("fill", col);
        E.botW.setAttribute("d", "M" + P.map(pt).join("L") + "L" + botO.slice().reverse().map(pt).join("L") + "Z"); E.botW.setAttribute("fill", shadeHex(col, 0.85));
        E.lip.setAttribute("d", "M" + topI.map(pt).join("L") + " M" + P.map(pt).join("L"));
        // grates in the floor of the duct: a dark gap where one is lifted out
        let gd = ""; while (E.grates.firstChild) E.grates.removeChild(E.grates.firstChild);
        for (const gr of o.grates || []) { const op = clamp(kvQ(gr.open, t, 0), 0, 1), L = P.length - 1, uu = clamp(gr.u ?? 0.5, 0, 1) * L, i = Math.min(L - 1, Math.floor(uu)), q = lerpP(P[i], P[i + 1], uu - i), gw = gr.w ?? h, x0 = q[0] - gw / 2;
          el("path", { d: `M${f1(x0)},${f1(q[1] - 1)} L${f1(x0 + gw)},${f1(q[1] - 1)} L${f1(x0 + gw)},${f1(q[1] + w)} L${f1(x0)},${f1(q[1] + w)} Z`, fill: op > 0.05 ? "#050607" : "#6f777d", stroke: INK, "stroke-width": 1.2 }, E.grates);
          if (op <= 0.05) { for (let k = 1; k < 6; k++) gd += `M${f1(x0 + (gw * k) / 6)},${f1(q[1])} L${f1(x0 + (gw * k) / 6)},${f1(q[1] + w)} `; }
        }
        if (gd) pathQ(E.grates, { d: gd, stroke: INK, "stroke-width": 1.2 });
        // the torch beam from the crawler's head along the duct, clipped to the inside
        const A = o.torch ? S.actors[o.torch] : null;
        if (A && A.headPx && A.cur && !A.cur.hidden) {
          if (!E._clip) { const D = S.sinkDefs || (S.sinkDefs = el("defs", {}, S.svg)), cp = el("clipPath", { id: E.cid }, D); E._clip = el("path", {}, cp); E.beamG.setAttribute("clip-path", `url(#${E.cid})`); }
          E._clip.setAttribute("d", E.inside.getAttribute("d"));
          const f = A.cur.face || 1, hp = A.headPx, L = pxM(S, hp[0], hp[1] + h * 0.5, 7), spr = h * 0.9;
          E.beam.setAttribute("d", `M${pt(hp)} L${pt([hp[0] + f * L, hp[1] - spr])} L${pt([hp[0] + f * L, hp[1] + spr])} Z`); E.beam.setAttribute("opacity", f3(0.34 * flickQ(t, 5)));
        } else E.beam.setAttribute("opacity", 0);
      },
    };
    OBJ.__ductfront = { make: () => ({}), draw: (E, o, t, on) => { if (o._E && o._E.front) o._E.front.setAttribute("opacity", on ? 1 : 0); } };
    // OBJ vent_grate { id, quad: [tl, tr, br, bl] (the painted vent opening) | x, y, w, h, bars? (7), color? ("#a7afb5"), hole? ("#0b0e10": what
    //   shows behind), open?: [[t, 0..1]] (lifted: swings up on its top edge / away), fall?: t (clangs down: drops off its opening, turning,
    //   bounces once on `floor`, rattles flat), floor?: y, z? } — a steel vent grate (louvres / bars, a frame, four screws).
    guard("vent_grate");
    function vgQuad(o) { if (o.quad && o.quad.length === 4) return o.quad; const x = o.x ?? 900, y = o.y ?? 300, w = o.w ?? 90, h = o.h ?? 50; return [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]]; }
    OBJ.vent_grate = {
      make(g) { const E = { G: el("g", {}, g) }; E.hole = el("path", { stroke: INK, "stroke-width": 1.4 }, E.G); E.plate = el("g", {}, E.G); E.frame = el("path", { stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, E.plate); E.bars = pathQ(E.plate, { stroke: INK, "stroke-width": 2.6 }); E.bars2 = pathQ(E.plate, { stroke: "#5f676d", "stroke-width": 1.2 }); E.screws = el("path", { fill: "#d7dbde", stroke: INK, "stroke-width": 0.6 }, E.plate); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const Q = vgQuad(o), cy = (Q[0][1] + Q[3][1]) / 2; sortQ(S, o, o.z ?? (o.floor ?? Q[3][1]) + 1); E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        E.hole.setAttribute("d", "M" + Q.map(pt).join("L") + "Z"); E.hole.setAttribute("fill", o.hole || "#0b0e10");
        const op = clamp(kvQ(o.open, t, 0), 0, 1); let Tq = Q, tr = "";
        if (o.fall != null && t >= o.fall) { // falls: drops straight, lands flat on the floor (squashed into the floor's perspective), one bounce, a small skid
          const u = t - o.fall, fl = o.floor ?? Q[3][1] + 160, drop = Math.max(1, fl - Q[3][1]), land = Math.sqrt(2 * drop / 2600), dy = Math.min(drop, 0.5 * 2600 * u * u), b = u > land ? Math.abs(Math.sin((u - land) * 16)) * 12 * Math.exp(-(u - land) * 8) : 0;
          const flat = clamp((u - land * 0.55) / (land * 0.6), 0, 1), sy = 1 - 0.78 * flat, skid = u > land ? Math.min(1, (u - land) * 4) * 14 : 0, tilt = Math.sin(clamp(u / land, 0, 1) * Math.PI) * 14;
          tr = `translate(${f1(skid)},${f1(dy - b)}) translate(0,${f1(Q[3][1])}) rotate(${f1(tilt * (1 - flat))},${f1((Q[0][0] + Q[1][0]) / 2)},0) scale(1,${f3(sy)}) translate(0,${f1(-Q[3][1])})`;
        } else if (op > 0) { const yT = Q[0][1]; tr = `translate(0,${f1(yT)}) scale(1,${f3(Math.cos(op * 0.5 * Math.PI) * 0.9 + 0.1)}) translate(0,${f1(-yT)}) translate(${f1(op * 6)},${f1(-op * 6)})`; }
        E.plate.setAttribute("transform", tr);
        E.frame.setAttribute("d", "M" + Tq.map(pt).join("L") + "Z"); E.frame.setAttribute("fill", "none"); E.frame.setAttribute("stroke", o.color || "#a7afb5"); E.frame.setAttribute("stroke-width", 4);
        let bd = ""; const nb = o.bars ?? 7; for (let k = 1; k < nb; k++) { const u = k / nb, a = lerpP(Q[0], Q[1], u), b = lerpP(Q[3], Q[2], u); bd += `M${pt(a)} L${pt(b)} `; } bd += "M" + Q.map(pt).join("L") + "Z";
        E.bars.setAttribute("d", bd); E.bars2.setAttribute("d", bd); E.bars2.setAttribute("stroke", o.color || "#a7afb5");
        let sc = ""; for (const p of Q) { const c = lerpP(p, [(Q[0][0] + Q[2][0]) / 2, cy], 0.1); sc += `M${f1(c[0] - 2)},${f1(c[1])} a2,2 0 1,0 4,0 a2,2 0 1,0 -4,0 Z `; } E.screws.setAttribute("d", sc);
      },
    };

    // ================================================================ 5. PRISON BITS
    // OBJ camera_pole { id, x, y (the pole's foot), h? (m, 6), s?, pan?: deg | [[t, deg]] (0 = the lens looking at the camera, ±90 = side-on;
    //   + turns to screen right), tilt? (deg down, 16), arm? (m, 0.7: the bracket; out to the right, `side: -1` to the left), color? ("#e6e8e8"),
    //   rec?: true (a red lamp blinking) } — the yard camera on its tall pole: housing + sun hood + lens turning on the bracket (seen 3/4).
    guard("camera_pole");
    OBJ.camera_pole = {
      make(g) { const E = { G: el("g", {}, g) }; E.pole = pathQ(E.G, { stroke: INK, "stroke-width": 7 }); E.pole2 = pathQ(E.G, { stroke: "#5d6368", "stroke-width": 4.2 }); E.box = el("path", { stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, E.G); E.hood = el("path", { stroke: INK, "stroke-width": 1.4, "stroke-linejoin": "round" }, E.G); E.lens = el("path", { fill: "#111417", stroke: INK, "stroke-width": 1 }, E.G); E.glint = el("circle", { fill: "#9fd0ff", opacity: 0.7 }, E.G); E.rec = el("circle", { stroke: INK, "stroke-width": 0.6 }, E.G); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const s = o.s || scaleAt(S.plate, o.y, o.x), H = (o.h ?? 6) * 100 / 1.8 * s, side = o.side ?? 1, arm = (o.arm ?? 0.7) * 100 / 1.8 * s;
        sortQ(S, o, o.z ?? o.y); E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const top = [o.x, o.y - H], hub = [o.x + side * arm, o.y - H + 4 * s];
        E.pole.setAttribute("d", `M${pt([o.x, o.y])} L${pt(top)} L${pt(hub)}`); E.pole2.setAttribute("d", `M${pt([o.x, o.y])} L${pt(top)} L${pt(hub)}`);
        const pan = kvQ(o.pan, t, 0) * D2R, tilt = (o.tilt ?? 16) * D2R, L = (o.size ?? 1) * 44 * s, W = (o.size ?? 1) * 14 * s, c = Math.cos(pan), sn = Math.sin(pan);
        // the housing: a box seen by its long side (sn) and its front (c) — foreshortened as it turns
        const fwd = [sn * L, Math.sin(tilt) * L * 0.6 + (1 - Math.abs(c)) * 0], back = [hub[0] - fwd[0] * 0.35, hub[1] - fwd[1] * 0.35], front = [hub[0] + fwd[0] * 0.65, hub[1] + fwd[1] * 0.65 + 2 * s];
        const hw = W * (0.55 + 0.45 * Math.abs(c)), fw = W * 0.6 * Math.abs(c), xa = Math.min(back[0], front[0]) - fw, xb = Math.max(back[0], front[0]) + fw, d = `M${pt([xa, Math.min(back[1], front[1]) - hw])} L${pt([xb, Math.min(back[1], front[1]) - hw])} L${pt([xb, Math.max(back[1], front[1]) + hw * 0.8])} L${pt([xa, Math.max(back[1], front[1]) + hw * 0.8])} Z`;
        E.box.setAttribute("d", d); E.box.setAttribute("fill", o.color || "#e6e8e8");
        E.hood.setAttribute("d", `M${pt([back[0] - 2 * s, back[1] - hw - 3 * s])} L${pt([front[0] + sn * 4 * s, front[1] - hw - 3 * s])} L${pt([front[0] + sn * 4 * s, front[1] - hw])} L${pt([back[0] - 2 * s, back[1] - hw])} Z`); E.hood.setAttribute("fill", shadeHex(o.color || "#e6e8e8", 0.85));
        const lr = W * 0.62 * (0.35 + 0.65 * Math.max(0, c)), lc = [front[0] + sn * 1.5 * s, front[1] - hw * 0.1];
        E.lens.setAttribute("d", `M${f1(lc[0] - lr * Math.max(0.25, Math.abs(c)))},${f1(lc[1])} a${f1(lr * Math.max(0.25, Math.abs(c)))},${f1(lr)} 0 1,0 ${f1(2 * lr * Math.max(0.25, Math.abs(c)))},0 a${f1(lr * Math.max(0.25, Math.abs(c)))},${f1(lr)} 0 1,0 ${f1(-2 * lr * Math.max(0.25, Math.abs(c)))},0 Z`); E.lens.setAttribute("opacity", c > -0.2 ? 1 : 0);
        E.glint.setAttribute("cx", f1(lc[0] - lr * 0.3)); E.glint.setAttribute("cy", f1(lc[1] - lr * 0.3)); E.glint.setAttribute("r", f1(lr * 0.25)); E.glint.setAttribute("opacity", c > 0.3 ? 0.7 : 0);
        const recOn = o.rec !== false && (t * 1.2) % 1 < 0.5; E.rec.setAttribute("cx", f1(back[0] + 3 * s)); E.rec.setAttribute("cy", f1(back[1] - hw * 0.3)); E.rec.setAttribute("r", f1(1.6 * s)); E.rec.setAttribute("fill", recOn ? "#ff3b2f" : "#6a1c18");
      },
    };
    // OBJ cell_doors { doors: ["<plates_meta slide door>", …], open: [[t, 0..1]] (the whole tier) | at + dur? (0.9), stagger? (s between doors:
    //   0 = every door at once), order?: "left" | "right" } — many measured sliding cell doors on one key: one `slidedoor` per name, made at
    //   mount (each sorted at its own foot like a written slidedoor). "21:14 one chime and every cell door slides open at once".
    guard("cell_doors");
    OBJ.cell_doors = { make: () => ({}), draw: () => {} };
    // OBJ bar_chain { id, a: [x, y], b: [x, y] (the two bars / gate post it is wrapped round, at the wrap height), wraps? (2), slack? (px, 14),
    //   lock?: true | { color? ("#d9a93a" brass) } (a padlock where the ends meet), rattle?: [[t0, t1]] | [t…] (shaken: the links jump, the lock
    //   swings), cut?: t (bolt cutters: a link snaps with a spark at `u` (0.5), both ends drop and swing, the lock falls to `floor`), floor?: y,
    //   color? ("#9aa1a7"), size? (px a link), z? } — a heavy steel chain looped round two bars.
    guard("bar_chain");
    OBJ.bar_chain = {
      make(g) { const E = { G: el("g", {}, g) }; E.l1 = pathQ(E.G, { stroke: INK, "stroke-width": 3.4 }); E.l2 = pathQ(E.G, { stroke: "#9aa1a7", "stroke-width": 1.6 }); E.lock = el("g", {}, E.G); E.body = el("path", { stroke: INK, "stroke-width": 1.2 }, E.lock); E.shk = pathQ(E.lock, { stroke: INK, "stroke-width": 2.2 }); E.spk = pathQ(E.G, { stroke: "#fff3b0", "stroke-width": 1.4 }); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const a = o.a || [900, 600], b = o.b || [1000, 600], s = scaleAt(S.plate, Math.max(a[1], b[1]) + 200, (a[0] + b[0]) / 2), ls = o.size ?? Math.max(2.4, 2.6 * s);
        sortQ(S, o, o.z ?? Math.max(a[1], b[1]) + 300); E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const shake = winQ(o.rattle, t) ? Math.sin(t * 42) * 3 : 0, cut = o.cut != null && t >= o.cut, cu = o.u ?? 0.5, sl = o.slack ?? 14;
        const curve = (p0, p1, sag, n) => { const out = []; for (let i = 0; i <= n; i++) { const u = i / n, q = lerpP(p0, p1, u); out.push([q[0] + shake * Math.sin(u * 9) * 0.4, q[1] + sag * Math.sin(Math.PI * u) + shake * Math.sin(u * 7 + 1)]); } return out; };
        let pts = [];
        const wraps = o.wraps ?? 2, loop = (c) => { for (let k = 0; k < wraps; k++) { const yy = c[1] - 5 * s + k * 5 * s, rx = 4.5 * s; for (let j = 0; j <= 6; j++) { const an = Math.PI * (j / 6); pts.push([c[0] - Math.cos(an) * rx, yy + Math.sin(an) * 2.2 * s + k * 1.2 * s + shake * 0.2]); } pts.push(null); } };
        let lockAt;
        if (!cut) { loop(a); pts.push(...curve(a, b, sl, 14)); loop(b); lockAt = lerpP(a, b, cu); lockAt = [lockAt[0], lockAt[1] + sl]; }
        else { const u = t - o.cut, sw = Math.exp(-u * 2.2) * Math.sin(u * 7), mid = lerpP(a, b, cu), Lh = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.5 + sl;
          loop(a); pts.push(...curve(a, [a[0] + Lh * 0.35 * sw, a[1] + Lh * Math.min(1, u * 5)], 2, 8)); pts.push(null); loop(b); pts.push(...curve(b, [b[0] - Lh * 0.35 * sw, b[1] + Lh * Math.min(1, u * 5)], 2, 8));
          const fl = o.floor ?? Math.max(a[1], b[1]) + 220, dy = Math.min(fl - mid[1] - sl, 0.5 * 2400 * u * u); lockAt = [mid[0], mid[1] + sl + dy]; }
        // links: a heavy dashed line (ink + steel, the dash = one link) along the wraps and the hanging run
        let d = ""; { let pen = false; for (const q of pts) { if (!q) { pen = false; continue; } d += (pen ? "L" : "M") + pt(q) + " "; pen = true; } }
        E.l1.setAttribute("d", d); E.l2.setAttribute("d", d); E.l2.setAttribute("stroke", o.color || "#9aa1a7"); E.l1.setAttribute("stroke-width", f1(Math.max(2.2, ls * 1.1))); E.l2.setAttribute("stroke-width", f1(Math.max(1.1, ls * 0.55))); for (const e of [E.l1, E.l2]) e.setAttribute("stroke-dasharray", `${f1(ls * 1.25)} ${f1(ls * 0.45)}`);
        if (o.lock !== false) { const lc = (o.lock && o.lock.color) || "#d9a93a", k = ls / 4; E.lock.setAttribute("transform", `translate(${pt(lockAt)}) rotate(${f1(shake * 3)}) scale(${f3(k)})`); E.body.setAttribute("d", "M-6,2 L6,2 L6,14 L-6,14 Z"); E.body.setAttribute("fill", lc); E.shk.setAttribute("d", cut ? "M-4,2 L-4,-4 A4,4 0 0,1 4,-4 L4,-1" : "M-4,2 L-4,-4 A4,4 0 0,1 4,-4 L4,2"); E.lock.setAttribute("opacity", 1); } else E.lock.setAttribute("opacity", 0);
        let sk = ""; if (o.cut != null) { const u = t - o.cut; if (u >= 0 && u < 0.35) { const c = lerpP(a, b, cu); for (let j = 0; j < 8; j++) { const an = j * 0.8, r0 = 3 + 40 * u, r1 = r0 + 7; sk += `M${pt([c[0] + Math.cos(an) * r0 * s, c[1] + sl + Math.sin(an) * r0 * s])} L${pt([c[0] + Math.cos(an) * r1 * s, c[1] + sl + Math.sin(an) * r1 * s])} `; } } }
        E.spk.setAttribute("d", sk);
      },
    };
    // OBJ noise_trap { id, from, to (the wire's two ends, e.g. post to post across a road, at its height), cans? (7), chains? (2), sag? (px,
    //   from the length), ring?: [[t0, t1]] | [t…] (shaken: everything swings and clatters, small ring arcs over it), s?, color? } — the
    //   tripwire noise trap: cans and short lengths of chain strung on a wire across the road.
    guard("noise_trap");
    OBJ.noise_trap = {
      make(g) { const E = { G: el("g", {}, g) }; E.wire = pathQ(E.G, { stroke: INK, "stroke-width": 3.4 }); E.wire2 = pathQ(E.G, { stroke: "#b9c0c5", "stroke-width": 1.1 }); E.str = pathQ(E.G, { stroke: "#3c4044", "stroke-width": 1.2 }); E.cans = el("path", { fill: "#b9c0c5", stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, E.G); E.ch = pathQ(E.G, { stroke: INK, "stroke-width": 3.4, "stroke-dasharray": "3.4 1.8" }); E.ch2 = pathQ(E.G, { stroke: "#9aa1a7", "stroke-width": 1.6, "stroke-dasharray": "3.4 1.8" }); E.rings = pathQ(E.G, { stroke: "#f4f4f0", "stroke-width": 1.6, opacity: 0.85 }); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const a = o.from || [500, 700], b = o.to || [1400, 700], s = o.s || scaleAt(S.plate, Math.max(a[1], b[1]) + 60, (a[0] + b[0]) / 2), L = Math.hypot(b[0] - a[0], b[1] - a[1]), sag = o.sag ?? L * 0.03;
        sortQ(S, o, o.z ?? Math.max(a[1], b[1]) + 60); E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const ring = winQ(o.ring, t), wob = ring ? 1 : 0.06;
        const W = (u) => { const q = lerpP(a, b, u); return [q[0], q[1] + sag * Math.sin(Math.PI * u) + (ring ? Math.sin(t * 17 + u * 9) * 3 * s : 0)]; };
        let wd = ""; for (let i = 0; i <= 24; i++) wd += (i ? "L" : "M") + pt(W(i / 24)); E.wire.setAttribute("d", wd); E.wire2.setAttribute("d", wd);
        const nc = o.cans ?? 7, nh = o.chains ?? 2; let sd = "", cd = "", chd = "", rd = "";
        for (let i = 0; i < nc + nh; i++) {
          const u = (i + 0.5) / (nc + nh), p = W(u), isCh = i % Math.max(2, Math.round((nc + nh) / Math.max(1, nh))) === 1 && nh > 0, sw = wob * Math.sin(t * (ring ? 13 : 1.3) + i * 1.7) * (ring ? 0.5 : 0.08);
          const len = (isCh ? 26 : 13) * s, q = [p[0] + Math.sin(sw) * len, p[1] + Math.cos(sw) * len];
          if (isCh) chd += `M${pt(p)} L${pt(q)} `; else { sd += `M${pt(p)} L${pt(q)} `; const cw = 6.6 * s, ch = 12 * s, rr = 1.6 * s; cd += `M${pt([q[0] - cw, q[1] + rr])} Q${pt([q[0], q[1] - rr])} ${pt([q[0] + cw, q[1] + rr])} L${pt([q[0] + cw, q[1] + ch])} Q${pt([q[0], q[1] + ch + 2 * rr])} ${pt([q[0] - cw, q[1] + ch])} Z M${pt([q[0] - cw, q[1] + 3.4 * rr])} Q${pt([q[0], q[1] + 5 * rr])} ${pt([q[0] + cw, q[1] + 3.4 * rr])} `; }
          if (ring && i % 2 === 0) { const ph = (t * 2.2 + i * 0.3) % 1, R = (6 + 18 * ph) * s; rd += `M${f1(q[0] - R)},${f1(q[1] - 6 * s)} a${f1(R)},${f1(R * 0.7)} 0 0,1 ${f1(2 * R)},0 `; }
        }
        E.str.setAttribute("d", sd); E.cans.setAttribute("d", cd); E.ch.setAttribute("d", chd); E.ch2.setAttribute("d", chd); E.rings.setAttribute("d", rd); E.rings.setAttribute("stroke-width", f1(1.4 * s + 0.4)); E.ch.setAttribute("stroke-width", f1(2.6 * s + 1)); E.ch2.setAttribute("stroke-width", f1(1.2 * s + 0.4)); E.wire.setAttribute("stroke-width", f1(1.6 * s + 1.2));
      },
    };
    // OBJ bin_fire { id, x, y (the drum's foot), s?, lit?: true | [[t0, t1]], spit?: true (a steel rod over the fire on two forks), birds? (2:
    //   chickens roasting on it, browning from `at` over `cook` s, 30), turn?: true (the spit turns now and then), color? ("#5d6267") } — a fire in a
    //   steel drum: holes glowing, flames licking over the rim, sparks rising; warm light on the figures near it.
    guard("bin_fire");
    OBJ.bin_fire = {
      make(g) { const E = { G: el("g", {}, g) }; E.drum = el("path", { stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, E.G); E.ribs = pathQ(E.G, { stroke: INK, "stroke-width": 1.2 }); E.holes = el("path", { stroke: "none" }, E.G); E.fl = el("path", { fill: "#ff9c34", stroke: "#c7471a", "stroke-width": 1 }, E.G); E.fl2 = el("path", { fill: "#ffe27a", stroke: "none" }, E.G); E.spit = pathQ(E.G, { stroke: INK, "stroke-width": 2.4 }); E.birds = el("path", { stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, E.G); E.legs = pathQ(E.G, { stroke: INK, "stroke-width": 1.4 }); E.spk = el("path", { fill: "#ffcc66", stroke: "none" }, E.G); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const s = o.s || scaleAt(S.plate, o.y, o.x), W = 0.62 * 100 / 1.8 * s, H = 0.9 * 100 / 1.8 * s, x0 = o.x - W / 2, x1 = o.x + W / 2, yT = o.y - H, lit = o.lit === undefined || o.lit === true || winQ(o.lit, t);
        sortQ(S, o, o.z ?? o.y); E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const col = o.color || "#5d6267", e = W * 0.12;
        E.drum.setAttribute("d", `M${f1(x0)},${f1(yT)} L${f1(x1)},${f1(yT)} L${f1(x1)},${f1(o.y - e)} Q${f1(o.x)},${f1(o.y + e)} ${f1(x0)},${f1(o.y - e)} Z`); E.drum.setAttribute("fill", col);
        E.ribs.setAttribute("d", `M${f1(x0)},${f1(yT + H * 0.33)} Q${f1(o.x)},${f1(yT + H * 0.33 + e)} ${f1(x1)},${f1(yT + H * 0.33)} M${f1(x0)},${f1(yT + H * 0.66)} Q${f1(o.x)},${f1(yT + H * 0.66 + e)} ${f1(x1)},${f1(yT + H * 0.66)} M${f1(x0)},${f1(yT)} Q${f1(o.x)},${f1(yT + e)} ${f1(x1)},${f1(yT)} Q${f1(o.x)},${f1(yT - e)} ${f1(x0)},${f1(yT)}`);
        let hd = ""; for (let k = 0; k < 4; k++) { const hx = x0 + W * (0.2 + 0.2 * k), hy = yT + H * (0.5 + 0.1 * (k % 2)), r = 2.4 * s; hd += `M${f1(hx - r)},${f1(hy)} a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0 Z `; }
        E.holes.setAttribute("d", hd); E.holes.setAttribute("fill", lit ? "#ffb347" : "#1b1c1d");
        let fd = "", f2 = "", sp = "";
        if (lit) for (let k = 0; k < 5; k++) { const fx = x0 + W * (0.12 + 0.19 * k), hh = H * (0.45 + 0.25 * Math.abs(Math.sin(t * (5 + k) + k * 1.7))), lean = Math.sin(t * 3 + k) * 5 * s; fd += `M${f1(fx - 7 * s)},${f1(yT + 2)} Q${f1(fx - 4 * s + lean)},${f1(yT - hh * 0.6)} ${f1(fx + lean * 1.6)},${f1(yT - hh)} Q${f1(fx + 4 * s + lean)},${f1(yT - hh * 0.5)} ${f1(fx + 7 * s)},${f1(yT + 2)} Z `; f2 += `M${f1(fx - 3 * s)},${f1(yT + 2)} Q${f1(fx + lean * 0.5)},${f1(yT - hh * 0.55)} ${f1(fx + 3 * s)},${f1(yT + 2)} Z `; }
        if (lit) for (let k = 0; k < 6; k++) { const age = (t * 0.8 + k / 6) % 1, r = 1.4 * s; sp += `M${f1(o.x + Math.sin(k * 3 + t) * W * 0.4 - r)},${f1(yT - H * 0.4 - age * H * 1.6)} a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0 Z `; }
        E.fl.setAttribute("d", fd); E.fl2.setAttribute("d", f2); E.spk.setAttribute("d", sp);
        if (o.spit !== false) {
          const sy = yT - H * 0.55, sx0 = x0 - W * 0.25, sx1 = x1 + W * 0.25; E.spit.setAttribute("d", `M${f1(sx0)},${f1(o.y)} L${f1(sx0)},${f1(sy)} M${f1(sx0 - 5 * s)},${f1(sy - 6 * s)} L${f1(sx0)},${f1(sy)} L${f1(sx0 + 5 * s)},${f1(sy - 6 * s)} M${f1(sx1)},${f1(o.y)} L${f1(sx1)},${f1(sy)} M${f1(sx1 - 5 * s)},${f1(sy - 6 * s)} L${f1(sx1)},${f1(sy)} L${f1(sx1 + 5 * s)},${f1(sy - 6 * s)} M${f1(sx0 - 6 * s)},${f1(sy)} L${f1(sx1 + 6 * s)},${f1(sy)}`);
          const nb = o.birds ?? 2, cook = clamp((t - (o.at ?? 0)) / (o.cook ?? 30), 0, 1), bc = "#" + [[0xe8, 0x9a], [0xc9, 0x5a], [0x9e, 0x2e]].map(([p, q]) => Math.round(lerp(p, q, cook)).toString(16).padStart(2, "0")).join("");
          let bd = "", ld = ""; const rot = o.turn === false ? 0 : Math.sin(t * 0.8) * 0.5;
          for (let k = 0; k < nb; k++) { const cx = lerp(sx0, sx1, (k + 1) / (nb + 1)), rx = 9 * s, ry = 6.5 * s * (0.85 + 0.15 * Math.cos(rot)); bd += `M${f1(cx - rx)},${f1(sy)} a${f1(rx)},${f1(ry)} 0 1,0 ${f1(2 * rx)},0 a${f1(rx)},${f1(ry)} 0 1,0 ${f1(-2 * rx)},0 Z `; ld += `M${f1(cx + rx * 0.6)},${f1(sy - 2 * s)} L${f1(cx + rx * 1.25)},${f1(sy - 6 * s)} M${f1(cx + rx * 0.6)},${f1(sy + 1 * s)} L${f1(cx + rx * 1.3)},${f1(sy - 1 * s)} `; }
          E.birds.setAttribute("d", bd); E.birds.setAttribute("fill", bc); E.legs.setAttribute("d", ld);
        } else { E.spit.setAttribute("d", ""); E.birds.setAttribute("d", ""); E.legs.setAttribute("d", ""); }
      },
      light29(o, t, S) { const lit = o.lit === undefined || o.lit === true || winQ(o.lit, t); if (!lit) return null; const s = o.s || scaleAt(S.plate, o.y, o.x); return [{ x: o.x, y: o.y - 60 * s, c: "#ff9a4a", r: 380, k: 1.0 * flickQ(t, o.x % 13) }]; },
    };
    // OBJ torch_flash { actor (the torch's holder: the flash at the hand) | x, y, at? (0), n? (3), on? (0.25 s), off? (0.25 s), every?: s (repeat the
    //   group), color? ("#fff6cc"), size? (1) } — a torch signal: bright star flashes with a halo, n at a time (the tower's torch signals); lights
    //   the figures near it.
    guard("torch_flash");
    function tfOn(o, t) { const a = o.at ?? 0, n = o.n ?? 3, on = o.on ?? 0.25, off = o.off ?? 0.25, per = n * (on + off); let u = t - a; if (u < 0) return 0; if (o.every) u %= Math.max(per + 0.2, o.every); else if (u > per) return 0; const k = u % (on + off); return k < on ? 1 - Math.pow(k / on - 0.5, 4) * 8 : 0; }
    OBJ.torch_flash = {
      make(g) { const E = { G: el("g", {}, null) }; E.halo = el("circle", { fill: "#fff6cc", opacity: 0 }, E.G); E.star = el("path", { fill: "#ffffff", stroke: "none", opacity: 0 }, E.G); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; toFrontQ(S, E.G); const k = on ? clamp(tfOn(o, t), 0, 1) : 0, A = o.actor ? S.actors[o.actor] : null, s = (A && A.hsNow) || 1, p = A && A.handPx ? [A.handPx[1][0] + (A.cur ? A.cur.face : 1) * 7 * s, A.handPx[1][1]] : [o.x ?? 960, o.y ?? 400], sz = (o.size ?? 1) * 9 * s;
        E.halo.setAttribute("cx", f1(p[0])); E.halo.setAttribute("cy", f1(p[1])); E.halo.setAttribute("r", f1(sz * 2)); E.halo.setAttribute("fill", o.color || "#fff6cc"); E.halo.setAttribute("opacity", f3(0.35 * k));
        const r0 = sz, r1 = sz * 0.18; let d = ""; for (let i = 0; i < 8; i++) { const an = (i * Math.PI) / 4, r = i % 2 ? r0 * 0.55 : r0; d += (i ? "L" : "M") + pt([p[0] + Math.cos(an) * r, p[1] + Math.sin(an) * r]) + " L" + pt([p[0] + Math.cos(an + Math.PI / 8) * r1, p[1] + Math.sin(an + Math.PI / 8) * r1]); } E.star.setAttribute("d", d + "Z"); E.star.setAttribute("opacity", f3(k));
      },
      light29(o, t, S) { const k = tfOn(o, t); if (k <= 0.05) return null; const A = o.actor ? S.actors[o.actor] : null, p = A && A.handPx ? A.handPx[1] : [o.x, o.y]; return p ? [{ x: p[0], y: p[1], c: o.color || "#fff6cc", r: 360, k: 1.2 * k }] : null; },
    };
    // tap rings (made by the `tap` step): small sound rings at the knocking hand
    OBJ.__tap39 = {
      make(g) { const E = { G: el("g", {}, null) }; E.r = pathQ(E.G, { stroke: "#f1f1ea", "stroke-width": 1.6, opacity: 0.9 }); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; toFrontQ(S, E.G); const A = S.actors[o.actor]; let d = "";
        if (A && A.handPx && A.cur && !A.cur.hidden) for (const T of o.times) { const u = t - T; if (u < 0 || u > 0.45) continue; const h = o.at || A.handPx[o.hand ?? 1], s = A.hsNow || 1, R = (4 + 30 * u) * s * (o.hard ? 1.4 : 1); d += `M${f1(h[0] - R)},${f1(h[1])} a${f1(R)},${f1(R * 0.8)} 0 1,0 ${f1(2 * R)},0 a${f1(R)},${f1(R * 0.8)} 0 1,0 ${f1(-2 * R)},0 `; }
        E.r.setAttribute("d", d);
      },
    };

    // ================================================================ mount: steps → poses / object keys
    // step `switch` (above) · `pull_pin: true | { roll?: "<tear_gas id>" }` (the canister in both hands, the ring yanked out at t + 0.35, then
    //   — with roll — a low underarm roll: grenade_roll_wind / grenade_roll, the canister leaves the hand at t + 1.1 and that tear_gas's roll starts
    //   there) · `gassed: true | { until?, cough?: true }` (eyes screwed shut and streaming, hands grinding at the eyes, coughing fits) ·
    //   `drop_down: { to: [x, y], hang? (0.35), dur? (0.42) }` (the actor written at its hanging place — feet below the opening — hangs by both hands,
    //   lets go at t, falls to `to`, lands in a crouch and stands; it keeps the landing spot's size) · `tap: n | { n?, gap? (0.3), low?: true, hard?:
    //   true, rings?: true, at?: [x, y] }` (n knocks of the near hand — up at a pipe / a duct overhead, or `low` ahead at a low pipe; a crawler in a
    //   duct (a low_crawl go over t) only knocks — rings + sound — without the arm pose)
    function preQ(S) {
      const st = S.shot.stage || {};
      // crowd phase climb_over → move with an arc (members spilling over the fallen)
      for (const cw of S.crowds) { const C = cw.C; for (const P of Array.isArray(C.phases) ? C.phases : []) if (P && P.behavior === "climb_over" && !P._co39) { hidQ(P, "_co39", true); P.behavior = "move"; P.go = { gait: "shamble", arc: P.arc ?? 46, ...(P.go || {}) }; if (P.go.arc == null) P.go.arc = 46; } if (C.behavior === "climb_over") { C.behavior = "move"; C.go = { gait: "shamble", arc: C.arc ?? 46, ...(C.go || {}) }; } hidQ(C, "_kills", null); }
      // body_pile climb grounds
      for (const ob of S.objs) { const o = ob.o; if (o.type === "body_pile" && o.climb !== false && o.id) { const a = o.from || [600, 800], b = o.to || [1300, 800], m = lerpP(a, b, 0.5), px = (o.s ?? scaleAt(S.plate, m[1], m[0], o.ground)) * 100; st.grounds = (st.grounds || []).concat([{ id: o.id, only: true, ground: [[0, px], [2000, px]] }]); STAGE_GROUNDS = st.grounds; } } // S.shot.stage is the shot's own copy (pct)
      // cell_doors → one slidedoor per name
      for (const ob of S.objs.slice()) {
        const o = ob.o; if (o.type !== "cell_doors" || !Array.isArray(o.doors) || !OBJ.slidedoor) continue;
        const ord = o.order === "right" ? o.doors.slice().reverse() : o.doors;
        ord.forEach((name, i) => {
          const dt = (o.stagger ?? 0) * i, open = o.open ? o.open.map(([k, v]) => [k + dt, v]) : [[(o.at ?? 0) + dt, 0], [(o.at ?? 0) + dt + (o.dur ?? 0.9), 1]];
          const o2 = { type: "slidedoor", door: name, open, ...(o.insidePlate ? { insidePlate: o.insidePlate } : {}) }; o2._stage = S;
          const g = el("g", {}, null); try { S.objs.push({ o: o2, g, E: OBJ.slidedoor.make(g, o2, `${S.shot.id}cd${i}`), sortable: true }); } catch (e) { /* a name that is not a measured slide door */ }
        });
      }
      const objById = (id) => { const ob = S.objs.find((x) => x.o.id === id); return ob ? ob.o : null; };
      for (const A of S.list) {
        const L = A.do || []; if (!L.some((q) => q && (q.switch || q.pull_pin || q.gassed || q.drop_down || q.tap))) continue;
        const add = [];
        for (const q of L) {
          if (typeof q.t !== "number") continue; const T = q.t;
          if (q.switch) {
            const W = typeof q.switch === "string" ? { obj: q.switch } : q.switch, go = objById(W.obj); if (!go || go.type !== "generator") continue;
            const dur = W.dur ?? 0.55, keys = (go._lever39 || hidQ(go, "_lever39", (go.lever || [[0, 0]]).slice())), cur = keys.filter(([k]) => k <= T).pop(), to = W.to === "on" ? 1 : W.to === "off" ? 0 : cur && cur[1] >= 0.5 ? 0 : 1;
            keys.push([T + 0.6 * dur, to]); keys.sort((x, y) => x[0] - y[0]);
            (A._sw39 || hidQ(A, "_sw39", [])).push({ t: T, dur, obj: go });
            add.push({ t: T, pose: to ? "lever_up" : "lever_down", blend: 0.2 }, { t: T + 0.6 * dur, pose: to ? "lever_down" : "lever_up", blend: 0.14 }, { t: T + dur + 0.5, pose: "stand", blend: 0.5 });
          }
          if (q.pull_pin) {
            const W = q.pull_pin === true ? {} : q.pull_pin;
            add.push({ t: T, prop: { type: "gas_canister" }, pose: "pull_pin_a", blend: 0.25 }, { t: T + 0.35, pose: "pull_pin", blend: 0.12, prop: { type: "gas_canister", pin: false } });
            if (W.roll) { const tg = objById(W.roll); if (tg && tg.roll && tg.roll.at == null) hidQ(tg, "_roll39", T + 1.1); add.push({ t: T + 0.8, pose: "grenade_roll_wind", blend: 0.25 }, { t: T + 1.1, pose: "grenade_roll", blend: 0.12, prop: null }, { t: T + 1.6, pose: "stand", blend: 0.5 }); }
          }
          if (q.gassed) {
            const W = q.gassed === true ? {} : q.gassed, end = W.until ?? T + 6;
            add.push({ t: T, expr: "gassed", pose: "eyes_shut_hold", blend: 0.15 }, { t: T + 0.3, cycle: { name: "eye_rub", rate: 2 } });
            if (W.cough !== false) for (let k = T + 1.8; k < end - 0.8; k += 2.6) add.push({ t: k, cycle: { name: "cough", rate: 1.4 } }, { t: k + 1.1, cycle: { name: "eye_rub", rate: 2 } });
            if (W.until != null) add.push({ t: end, cycle: null, pose: "eyes_shut_hold", blend: 0.4 });
          }
          if (q.drop_down) {
            const W = q.drop_down, to = W.to || [A.x, (A.y ?? 800) + 200], hang = W.hang ?? 0.35, du = W.dur ?? 0.42;
            if (A.s == null) A.s = scaleAt(S.plate, to[1], to[0]);
            add.push({ t: Math.max(0, T - hang), pose: "hang_grip", blend: 0.05 }, { t: T, go: { to, dur: du, gait: "jump", ease: "in", arc: 0.01, face: A.face ?? 1 } }, { t: T + du, pose: "crouch", blend: 0.08 }, { t: T + du + 0.4, pose: "stand", blend: 0.45 });
          }
          if (q.tap) {
            const W = typeof q.tap === "number" ? { n: q.tap } : q.tap === true ? {} : q.tap, n = W.n ?? 1, gap = W.gap ?? 0.3, times = [];
            const crawling = L.some((g) => g.go && g.go.gait === "low_crawl" && g.t <= T + 0.01 && g.t + (g.go.dur ?? 3) >= T) || (A.do || []).some((g) => g.cycle && g.cycle.name === "low_crawl" && g.t <= T);
            for (let k = 0; k < n; k++) { const tk = T + 0.15 + k * gap; times.push(tk); if (!crawling) add.push({ t: tk - 0.15, pose: W.low ? "tap_low_up" : "tap_up", blend: 0.12 }, { t: tk, pose: W.low ? "tap_low" : "tap_hit", blend: 0.06 }); }
            if (!crawling) add.push({ t: T + 0.15 + n * gap + 0.1, pose: "stand", blend: 0.35 });
            const o2 = { type: "__tap39", actor: A.key, times, hard: !!W.hard, ...(W.at ? { at: W.at } : {}) }; o2._stage = S; hidQ(o2, "_tapEv", { key: A.key, times, hard: !!W.hard, low: !!W.low });
            if (W.rings !== false) { const g = el("g", {}, null); S.objs.push({ o: o2, g, E: OBJ.__tap39.make(g, o2), sortable: false }); }
            (S._taps39 || hidQ(S, "_taps39", [])).push({ key: A.key, times, hard: !!W.hard });
          }
        }
        if (add.length) A.do = [...L, ...add].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
      }
      void st;
    }
    HOOKS.onMount("e039_prison", { pre: (S) => { try { preQ(S); } catch (e) { /* a broken opt-in field must not stop the shot */ } } });
    // the switch: both hands on the handle while it is thrown
    HOOKS.onJoints("e039_switch", (A, st, t, depth, J) => {
      if (!A || !A._sw39 || !st || !J || !J.sh || (J.view && J.view !== "side")) return J;
      const S = CUR; if (!S) return J;
      for (const w of A._sw39) {
        if (t < w.t + 0.05 || t > w.t + w.dur + 0.35) continue;
        const kb = genKnob(w.obj, t, S), hs = (st.rideS || st.sNow || 1) * ((A.spec && A.spec.height) || 1), f = st.face || 1, G = [(kb[0] - st.x) / (hs * f), (kb[1] - st.y) / hs];
        const out = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() }; for (const i of [0, 1]) { const [e, h] = H.ik(J.sh, [G[0] + (i ? 1.5 : -1.5), G[1]], H.L.upper, H.L.lower, "down"); out.elbow[i] = e; out.hand[i] = h; }
        return out;
      }
      return J;
    });

    // ================================================================ foley: the events of this kit (read by pipeline/h2/foley.mjs)
    // → [{ T (stage seconds), g (foley kit group), why, key, x?, y?, actor?, vol? }]
    function eventsQ(S) {
      const ev = [], dur = S.shotDur || 10;
      for (const ob of S.objs || []) {
        const o = ob.o; if (!o) continue;
        if (o.type === "fence_wire") {
          for (const w of Array.isArray(o.live) ? o.live : []) if (Array.isArray(w)) { ev.push({ T: w[0], g: "arc-crackle", why: "the fence goes live", key: "fwl" + w[0], x: ((o.from || [960])[0] + (o.to || [960])[0]) / 2, vol: 1 }); for (let T = w[0] + 1.3; T < Math.min(w[1], dur); T += 1.6) ev.push({ T, g: "arc-crackle", why: "arcs crackle along the wire", key: "fwa" + T.toFixed(2), x: ((o.from || [960])[0] + (o.to || [960])[0]) / 2, vol: 0.55 }); }
          let last = -9; for (const c of fwContacts(o, S).slice().sort((a, b) => a.t - b.t)) { if (c.t - last < 0.14) continue; last = c.t; ev.push({ T: c.t, g: "zap", why: "a body touches the live wire", key: "fwz" + c.key, x: c.x, vol: 0.8 }); }
        }
        if (o.type === "generator") {
          const L = o._lever39 || o.lever || []; let prev = (L[0] && L[0][1]) || 0;
          for (const [k, v] of L.slice(1)) { if ((v >= 0.5) !== (prev >= 0.5)) { ev.push({ T: k, g: "switch-throw", why: "the main switch thrown", key: "gsw" + k, x: o.x, vol: 0.9 }); ev.push({ T: k + 0.3, g: v >= 0.5 ? "gen-start" : "gen-stop", why: v >= 0.5 ? "the generator roars into life" : "the generator dies", key: "gen" + k, x: o.x, vol: 1 }); } prev = v; }
          if (o.run) for (const [a, b] of o.run) { ev.push({ T: a, g: "gen-start", why: "the generator roars into life", key: "genr" + a, x: o.x, vol: 1 }); if (b < dur) ev.push({ T: b, g: "gen-stop", why: "the generator stops", key: "gens" + b, x: o.x, vol: 1 }); }
          if (o.dead != null) ev.push({ T: o.dead, g: "gen-stop", why: "the generator dies mid-breath", key: "gend", x: o.x, vol: 1 });
        }
        if (o.type === "tear_gas") { const st = tgState(o, S, 0); if (o.roll) ev.push({ T: o.roll.at ?? o._roll39 ?? 0, g: "can-roll", why: "the canister rolls across the floor", key: "tgr", x: st.end[0], vol: 0.8 }); ev.push({ T: st.hs, g: "gas-hiss", why: "the canister hisses out gas", key: "tgh", x: st.end[0], vol: 0.9 }); }
        if (o.type === "vent_grate" && o.fall != null) { const Q = vgQuad(o), fl = o.floor ?? Q[3][1] + 160; ev.push({ T: o.fall + Math.sqrt(2 * Math.max(1, fl - Q[3][1]) / 2600), g: "grate-clang", why: "a vent grate clangs onto the floor", key: "vg" + (o.id || ""), x: Q[0][0], vol: 1 }); }
        if (o.type === "bar_chain") { for (const w of Array.isArray(o.rattle) ? o.rattle : []) { const a = Array.isArray(w) ? w[0] : w; ev.push({ T: a, g: "chain-rattle", why: "the chain rattles through the bars", key: "bcr" + a, x: (o.a || [960])[0], vol: 0.8 }); } if (o.cut != null) ev.push({ T: o.cut, g: "chain-cut", why: "bolt cutters bite through the chain", key: "bcc", x: (o.a || [960])[0], vol: 1 }); }
        if (o.type === "noise_trap") for (const w of Array.isArray(o.ring) ? o.ring : []) { const [a, b] = Array.isArray(w) ? w : [w, w + 0.6]; for (let T = a; T < Math.min(b, dur); T += 1.2) ev.push({ T, g: "cans-ring", why: "the cans on the wire ring", key: "nt" + T.toFixed(2), x: (o.from || [960])[0], vol: T === a ? 0.9 : 0.6 }); }
        if (o.type === "camera_pole" && Array.isArray(o.pan)) for (let i = 1; i < o.pan.length; i++) if (Math.abs(o.pan[i][1] - o.pan[i - 1][1]) > 5) ev.push({ T: o.pan[i - 1][0], g: "cam-servo", why: "the yard camera turns on its motor", key: "cp" + i, x: o.x, vol: 0.6 });
        if (o.type === "cell_doors") { const a = o.open ? (o.open.find(([, v]) => v > 0) || o.open[0])[0] : o.at ?? 0; ev.push({ T: a, g: "gate-roll", why: "every cell door slides open", key: "cd" + a, vol: 1 }); }
        if (o.type === "vehicle" && o.kind === "humvee" && H2Stage.HMV39) { const d = H2Stage.HMV39.dry(o); if (d != null) ev.push({ T: d, g: "gun-dry", why: "the roof gun's belt runs dry: a dry clack", key: "hdry", vol: 0.9 }); for (const f of [...(o.feeds || []), ...(o._feeds39 || [])]) ev.push({ T: f[0], g: "belt-feed", why: "a new belt slapped into the roof gun", key: "hfd" + f[0], vol: 0.8 }); }
      }
      for (const A of S.list) for (const q of A.do || []) {
        if (typeof q.t !== "number") continue;
        if (q.pull_pin) ev.push({ T: q.t + 0.35, g: "pin-ext", why: `${A.key} pulls the canister's pin`, key: A.key + "pin" + q.t, actor: A.key, vol: 0.7 });
        if (q.gassed && (q.gassed === true || q.gassed.cough !== false)) { const end = (q.gassed.until ?? q.t + 6); for (let k = q.t + 1.8; k < end - 0.8; k += 2.6) ev.push({ T: k, g: "cough-gas", why: `${A.key} coughs, blinded by the gas`, key: A.key + "cg" + k.toFixed(2), actor: A.key, vol: 0.75 }); }
      }
      for (const tp of S._taps39 || []) for (const T of tp.times) ev.push({ T, g: "tap-pipe", why: `${tp.key} taps the pipe / duct`, key: tp.key + "tap" + T.toFixed(2), actor: tp.key, vol: tp.hard ? 1 : 0.6 });
      return ev.filter((e) => Number.isFinite(e.T));
    }
    H2Stage.E039 = { events: eventsQ, fenceContacts: fwContacts, genRun, genKnob, tear: tgState };
  }
  // ---- H2-E039 engine pass A · 2–5. the prison kit END
