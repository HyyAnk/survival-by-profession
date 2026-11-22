/* H2 motion reel: 12 s showing the cast moving (walk, run, sneak, blink, talk, zombies shamble / sprint / freeze).
   Every frame is a pure function of t (proxy tween + onUpdate), same contract as an H2 scene. */
(function () {
  const { el, POSE, CYCLE, resolve, figure, draw, breathe, seg, smooth, lerp } = window.H2;
  const D = window.H2_DATA, cast = D.cast, world = D.world, DUR = D.duration;
  const svg = document.getElementById("stage");
  const R = (ref, k) => resolve(cast, ref, world, k);
  const GY = 860;
  el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#ecebe6" }, svg);
  el("rect", { x: 0, y: GY, width: 1920, height: 220, fill: "#dedbd2" }, svg);
  el("path", { d: `M0,${GY} L1920,${GY}`, stroke: "#c9c5ba", "stroke-width": 3 }, svg);
  const cap = el("text", { x: 60, y: 80, "font-family": "IBM Plex Mono, monospace", "font-size": 30, "font-weight": 700, fill: "#2b2b2b" }, svg);
  const sub = el("text", { x: 60, y: 118, "font-family": "IBM Plex Mono, monospace", "font-size": 20, fill: "#7a776f" }, svg);

  const ROLES = ["protagonist", "loved_one", "supporting"];
  const M = Object.keys(cast.characters).filter((k) => ROLES.includes(cast.characters[k].role)).sort((a, b) => ROLES.indexOf(cast.characters[a].role) - ROLES.indexOf(cast.characters[b].role));
  // fewer than 4 mains: fill with living extras first (e.g. the figure in the yellow helmet), then repeat
  const pad = Object.keys(cast.characters).filter((k) => !M.includes(k) && cast.characters[k].kind !== "zombie" && cast.characters[k].role !== "creature");
  while (M.length < 4) M.push(pad.shift() || M[M.length - 1]);
  const fast = Object.keys(cast.characters).find((k) => cast.characters[k].kind === "zombie") || Object.keys(world.variants)[0];
  const A = {
    you: figure(svg, R(M[0])), zoe: figure(svg, R(M[1]), { tag: ":b" }), marta: figure(svg, R(M[2]), { tag: ":c" }), ben: figure(svg, R(M[3]), { tag: ":d" }),
    z: [0, 1, 2, 3, 4].map((k) => figure(svg, R(["z_plain", "z_cap", "z_tie", "z_strands", "z_beanie"][k], k))), grey: figure(svg, R(fast)),
  };
  const heads = el("g", {}, svg);
  const H = { you: figure(heads, R(M[0]), { tag: ":h" }), zoe: figure(heads, R(M[1]), { tag: ":h2" }), marta: figure(heads, R(M[2]), { tag: ":h3" }), ben: figure(heads, R(M[3]), { tag: ":h4" }) };
  const S = 2.9;
  const hide = (F) => F.g.setAttribute("opacity", 0);
  const show = (F) => F.g.setAttribute("opacity", 1);

  function render(t) {
    Object.values(A).flat().forEach(hide); Object.values(H).forEach(hide);
    if (t < 4.5) {
      cap.textContent = "CAST · WALK · RUN · SNEAK"; sub.textContent = "walk and run cycles, idle breathing, eyes blink on their own";
      const u = t / 4.5;
      [["you", 160, 1700, (x) => CYCLE.walk(x / 176)], ["zoe", 80, 1300, (x) => CYCLE.walk(x / 170)], ["ben", -200, 2200, (x) => CYCLE.run(x / 300)]].forEach(([id, x0, x1, cyc]) => {
        const x = lerp(x0, x1, u); show(A[id]); draw(A[id], { x, y: GY + (id === "zoe" ? -40 : 0), s: S * (id === "zoe" ? 0.92 : 1), pose: cyc(x), t });
      });
      show(A.marta); draw(A.marta, { x: 1500, y: GY - 60, s: S * 0.9, face: -1, pose: breathe(POSE.stand(), t, "marta"), expr: "worried", t, prop: ((cast.characters[M[2]] || {}).props || [])[0] ? { ...(typeof cast.characters[M[2]].props[0] === "object" ? cast.characters[M[2]].props[0] : { type: cast.characters[M[2]].props[0] }), hand: 1 } : null });
    } else if (t < 8.5) {
      const tt = t - 4.5, frozen = tt > 2.2 && tt < 3.2;
      cap.textContent = "ZOMBIES · SHAMBLE · SPRINT · FREEZE"; sub.textContent = frozen ? "silence — everything stops dead" : "the crowd shambles; the grey woman can run";
      const zc = frozen ? 2.2 : tt < 2.2 ? tt : tt - 1;
      A.z.forEach((F, k) => { const x = 1900 - zc * 120 - k * 150; show(F); draw(F, { x, y: GY - (k % 2) * 30, s: S * 0.95, face: -1, pose: CYCLE.shamble(zc * 0.55 + k * 0.21), t: zc }); });
      const gx = 2200 - zc * 520; show(A.grey); draw(A.grey, { x: gx, y: GY + 10, s: S, face: -1, pose: CYCLE.sprint(zc * 1.6), t: zc });
      show(A.you); const sneak = tt < 2.2 ? tt : tt < 3.2 ? 2.2 : tt - 1;
      draw(A.you, { x: 260 + sneak * 60, y: GY + 20, s: S, pose: frozen ? CYCLE.sneak(2.2 * 0.6) : CYCLE.sneak(sneak * 0.6), expr: frozen ? "scared" : "worried", exprOver: frozen ? { sweat: 1 } : {}, t });
    } else {
      const tt = t - 8.5;
      cap.textContent = "FACES · TALK · SHOUT · CRY · FEAR"; sub.textContent = "mouth only when speaking or terrified (style v4.1)";
      const mouth = (k) => Math.max(0, Math.sin(tt * 13 + k) * 0.6 + Math.sin(tt * 7.3 + k * 2) * 0.4);
      [["you", 330, "talk", { talk: mouth(0) }], ["zoe", 780, "shout", {}], ["marta", 1230, "crying", {}], ["ben", 1680, tt < 1.6 ? "neutral" : "terrified", {}]].forEach(([id, cx, ex, o]) => {
        const F = H[id], sp = F.spec, s = 8 / (sp.height || 1);
        show(F); draw(F, { x: cx - 3 * 8, y: 560 + 85.5 * 8, s, pose: breathe(POSE.stand(), t, id), expr: ex, talk: o.talk, t });
      });
    }
  }
  const proxy = { t: 0 };
  const tl = gsap.timeline({ paused: true });
  tl.to(proxy, { t: DUR, duration: DUR, ease: "none", onUpdate: () => render(proxy.t) }, 0);
  render(0);
  window.__timelines["main"] = tl;
})();
