  // ================================================================ COMBAT (H2-E021 soldier, 2026-10-30)
  // README 2026-10-29: every video now puts the dead down on screen (≥ 2 rescue kills + one job-based mass kill), cartoon-like,
  // no blood, no wounds. This block is the channel's weapon kit; stage.js adds the effects (gunfire, bullet_hit, the `down`
  // step, crowd `kill`, the armoured car's heavy machine gun). Guide: H2_SHOT_GUIDE "Combat".
  //
  // GUNS are drawn in their own frame: origin = the trigger hand on the pistol grip, +x = toward the muzzle, the bore line at
  // y = −3. Placed by J.aim (rig joints: a gun pose) or, without an aim, along the forearm (a rifle carried by the hand).
  // GUN[type] = { muzzle, eject (ejection port), len, kind } — stage.js reads them (muzzle flash, brass, tracers).
  const GUN = {
    carbine: { muzzle: [29.8, -3.3], eject: [4.2, -4.4], kind: "rifle" },
    marksman: { muzzle: [45.4, -3.3], eject: [4.2, -4.4], kind: "silenced" },
    shotgun: { muzzle: [33, -3.6], eject: [4, -4.6], kind: "shotgun" },
    pistol: { muzzle: [9.8, -3.8], eject: [3, -5.4], kind: "pistol" },
  };
  const GUN_HOLD = { ready: { h: [6.6, 11], aim: 32 }, port: { h: [6, 9.6], aim: -38 }, low: { h: [5, 16], aim: 58 } };
  const isGun = (type) => !!GUN[type];
  // the muzzle (and its angle) of the gun an actor holds, in figure units (stage.js turns it into stage px)
  function gunMuzzle(J, prop) {
    const type = typeof prop === "string" ? prop : prop && prop.type, G0 = GUN[type];
    if (!G0 || !J) return null;
    // H2-E032 A: a variant gun (`kind`: the revolver = GUN["pistol:revolver"]) and a suppressor (+ GUN[type].sup on the muzzle)
    const Gk = (prop && typeof prop === "object" && prop.kind && GUN[type + ":" + prop.kind]) || G0, sup = prop && typeof prop === "object" && prop.suppressor && Gk.sup ? Gk.sup : 0;
    const G = Gk === G0 && !sup ? G0 : { ...Gk, muzzle: [Gk.muzzle[0] + sup, Gk.muzzle[1]] };
    const i = (prop && prop.hand) ?? 1, h = J.hand[i], e = J.elbow[i];
    const ang = (J.aim != null && i === 1 ? J.aim : Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R) + ((prop && prop.rot) || 0), r = ang * D2R, sc = (prop && prop.scale) || 1;
    const at = (q) => [h[0] + sc * (q[0] * Math.cos(r) - q[1] * Math.sin(r)), h[1] + sc * (q[0] * Math.sin(r) + q[1] * Math.cos(r))];
    return { p: at(G.muzzle), eject: at(G.eject), ang };
  }
  const gunPlace = (g) => (J, st) => {
    const pr = (st && st.prop) || {}, i = pr.hand ?? 1, h = J.hand[i], e = J.elbow[i];
    const ang = (J.aim != null && i === 1 ? J.aim : Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R) + (pr.rot || 0);
    g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(ang)}) scale(${n2(pr.scale || 1)})`);
    if (g.__mag) g.__mag.setAttribute("opacity", J.magOut ? 0 : 1);
    if (g.__hmag) { // the magazine in the support hand during a reload (drawn in the gun frame, back-projected from the hand)
      if (!J.mag) g.__hmag.setAttribute("opacity", 0);
      else { const r = -ang * D2R, d = [J.hand[0][0] - h[0], J.hand[0][1] - h[1]], q = [d[0] * Math.cos(r) - d[1] * Math.sin(r), d[0] * Math.sin(r) + d[1] * Math.cos(r)]; g.__hmag.setAttribute("opacity", 1); g.__hmag.setAttribute("transform", `translate(${n2(q[0] - 6.6)},${n2(q[1] - 1.4)})`); }
    }
    if (J.shell || g.__shell) H2_E033F.shell(g, J, h, ang); // H2-E033 pass 2F hook: the shotgun shell being fed (created on first use)
    return true;
  };
  const gp = (g, d, fill, w, extra) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", ...(extra || {}) }, g);
  // M4-style carbine: collapsible stock, receiver, curved magazine, railed handguard, short barrel, compact red-dot sight
  PROPS.carbine = (g, o) => {
    const c = (o && o.color) || "#2b2e31", d = "#17191b", hi = "#4a4f55";
    gp(g, "M-11.6,-6 L-4.4,-5 L-3,-3.6 L-3,-2.2 L-4.6,-1.6 L-11.6,-0.4 C-12.4,-0.4 -12.4,-6 -11.6,-6 Z", c); // stock
    gp(g, "M-4.6,-3.6 L-2.6,-3.6", "none", 1.4, { stroke: d });
    gp(g, "M-3,-5.6 L9.4,-5.6 L9.4,-1 L-3,-1 Z", c); // receiver
    gp(g, "M-1.6,-1.2 L1.8,-1.2 L0.8,3.8 L-2.2,3.4 Z", d); // pistol grip
    gp(g, "M1.6,-1 C1.6,1.6 3.6,1.6 4.4,0.6", "none", 0.7); // trigger guard
    const mag = gp(g, "M4.6,-1 L8.6,-1 C9,1.8 9.8,4 10.8,5.6 L7.2,6.6 C6,4.8 5,2.4 4.6,-1 Z", d); g.__mag = mag; // magazine
    gp(g, "M9.4,-5.4 L21.6,-5.4 L21.6,-1.4 L9.4,-1.4 Z", c); // handguard
    gp(g, "M10.4,-4.4 L20.6,-4.4 M10.4,-2.4 L20.6,-2.4", "none", 0.45, { stroke: hi });
    gp(g, "M21.6,-3.9 L27.4,-3.9 L27.4,-2.7 L21.6,-2.7 Z", d, 0.6); // barrel
    gp(g, "M19.4,-5.4 L19.4,-7.4 L20.6,-7.4 L20.6,-5.4", "none", 0.7, { stroke: d }); // front sight post
    gp(g, "M27.2,-4.5 L29.8,-4.5 L29.8,-2.1 L27.2,-2.1 Z", d, 0.6); // muzzle device
    gp(g, "M1.4,-8.6 L7,-8.6 L7,-5.6 L1.4,-5.6 Z", d, 0.7); // red-dot sight
    el("circle", { cx: 6.6, cy: -7.1, r: 0.7, fill: "#c8322a" }, g);
    gp(g, "M-3,-5.6 L9.4,-5.6", "none", 0.5, { stroke: hi });
    g.__hmag = gp(g, "M0,0 L4,0 C4.4,2.8 5.2,5 6.2,6.6 L2.6,7.6 C1.4,5.8 0.4,3.4 0,0 Z", d, 0.8, { opacity: 0 });
    g.__place = gunPlace(g);
  };
  // the marksman's rifle (Sully): long, black, a fat silencer, a scope on top, a folded bipod under the handguard
  PROPS.marksman = (g, o) => {
    const c = (o && o.color) || "#232527", d = "#121314", hi = "#4a4f55";
    gp(g, "M-15,-7.2 L-6,-6.4 L-3,-5.4 L-3,-1.4 L-6,-1 L-15,0.4 C-15.8,0.2 -15.8,-7 -15,-7.2 Z", c); // stock with cheek riser
    gp(g, "M-13,-7 L-7,-6.4", "none", 1.2, { stroke: d });
    gp(g, "M-3,-5.6 L11,-5.6 L11,-1 L-3,-1 Z", c);
    gp(g, "M-1.6,-1.2 L1.8,-1.2 L0.8,3.8 L-2.2,3.4 Z", d);
    gp(g, "M1.6,-1 C1.6,1.6 3.6,1.6 4.4,0.6", "none", 0.7);
    const mag = gp(g, "M4.8,-1 L8.6,-1 L8.6,3.2 L4.8,3.2 Z", d); g.__mag = mag;
    gp(g, "M11,-5.2 L25,-5.2 L25,-1.6 L11,-1.6 Z", c); // handguard
    gp(g, "M14,-1.6 L22,0.2 M15,-1.6 L23,0.6", "none", 0.7, { stroke: d }); // folded bipod legs
    gp(g, "M25,-3.9 L33.6,-3.9 L33.6,-2.7 L25,-2.7 Z", d, 0.6); // barrel
    gp(g, "M33.4,-5.2 L45.4,-5.2 C45.9,-5.2 45.9,-1.4 45.4,-1.4 L33.4,-1.4 Z", d, 0.8); // the fat silencer
    gp(g, "M34.6,-4.4 L44.4,-4.4", "none", 0.45, { stroke: hi });
    gp(g, "M-1,-8.2 L1.6,-9.4 L10.6,-9.4 L13.4,-8.2 L13.4,-7 L-1,-7 Z", d, 0.7); // scope
    gp(g, "M2,-7 L2,-5.6 M9,-7 L9,-5.6", "none", 0.9, { stroke: d });
    el("path", { d: "M12.4,-9 L13,-7.2", stroke: "#8fb6d6", "stroke-width": 0.8 }, g); // lens glint
    g.__hmag = gp(g, "M0,0 L3.8,0 L3.8,4.2 L0,4.2 Z", d, 0.8, { opacity: 0 });
    g.__place = gunPlace(g);
  };
  // pump shotgun (the raider leader): brown wooden stock and pump, black receiver and barrel over a tube magazine
  PROPS.shotgun = (g, o) => {
    const w = (o && o.color) || "#7a4f2c", d = "#1c1d1f";
    gp(g, "M-13.6,-6.2 L-3,-4.8 L-1.2,-1 L-2,2.8 L-3.6,2.4 L-4,-0.6 L-13.6,0.6 C-14.4,0.4 -14.4,-6 -13.6,-6.2 Z", w); // stock + grip
    gp(g, "M-3,-5.8 L8,-5.8 L8,-0.8 L-3,-0.8 Z", d); // receiver
    gp(g, "M0.8,-0.8 C0.8,1.6 3,1.6 3.6,0.4", "none", 0.7);
    gp(g, "M8,-5.2 L32.6,-5.2 L32.6,-3.4 L8,-3.4 Z", d, 0.7); // barrel
    gp(g, "M8,-3.2 L28,-3.2 L28,-1.6 L8,-1.6 Z", "#2b2c2e", 0.6); // tube magazine
    g.__pump = [gp(g, "M12.6,-3.6 L21,-3.6 L21,-0.4 L12.6,-0.4 Z", w)]; // pump (H2-E029 CQB kit: g.__pump slides back on a rack)
    g.__pump.push(gp(g, "M14,-2.6 L19.6,-2.6 M14,-1.4 L19.6,-1.4", "none", 0.4, { stroke: "#4e3019" }));
    el("circle", { cx: 31.8, cy: -5.8, r: 0.6, fill: "#d9dcde", stroke: INK, "stroke-width": 0.4 }, g);
    g.__place = gunPlace(g);
  };
  // a black semi-automatic pistol (the looter): aimed along the forearm
  PROPS.pistol = (g, o) => {
    const c = (o && o.color) || "#1f2123";
    gp(g, "M-2.6,-5.6 L9.8,-5.6 L9.8,-2.6 L-2.6,-2.6 Z", c); // slide
    gp(g, "M-2.2,-2.6 L2.6,-2.6 L1.6,4 L-2.8,3.4 Z", "#2c2e30"); // grip
    gp(g, "M2.6,-2.6 C2.8,0 5,0 5.4,-2.4", "none", 0.7);
    gp(g, "M0,-5.6 L8,-5.6", "none", 0.45, { stroke: "#4a4f55" });
    g.__place = gunPlace(g);
  };
  // a black fixed-blade combat knife held point-forward (forearm frame: +y = on along the forearm, out of the fist)
  PROPS.combat_knife = (g, o) => {
    const c = (o && o.color) || "#3a3f44";
    el("path", { d: "M-1.3,-3.6 L1.3,-3.6 L1.5,1.2 L-1.5,1.2 Z", fill: "#1b1c1e", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g); // handle
    el("path", { d: "M-2.6,1.2 L2.6,1.2 L2.6,2.4 L-2.6,2.4 Z", fill: "#2a2c2e", stroke: INK, "stroke-width": 0.6 }, g); // guard
    el("path", { d: "M-1.4,2.4 L1.6,2.4 L1.6,9 L0.2,12.6 L-1.4,10 Z", fill: c, stroke: INK, "stroke-width": 0.75, "stroke-linejoin": "round" }, g); // blade
    el("path", { d: "M0.9,3 L0.9,9.2", stroke: "#b9c0c7", "stroke-width": 0.5, "stroke-linecap": "round" }, g); // edge shine
  };
  // a spare rifle magazine (held, or lying) and an ammunition can for the heavy gun
  PROPS.magazine = (g) => { el("path", { d: "M-1.6,-2 L2,-2 C2.4,1 3,3 4,4.6 L0.8,5.6 C-0.2,3.8 -1,1.6 -1.6,-2 Z", fill: "#17191b", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g); };
  PROPS.ammo_can = (g) => { el("rect", { x: -5, y: -1, width: 10, height: 7, rx: 0.8, fill: "#5b6340", stroke: INK, "stroke-width": 0.9 }, g); el("path", { d: "M-5,1 L5,1 M-2,-1 C-2,-3 2,-3 2,-1", fill: "none", stroke: INK, "stroke-width": 0.7 }, g); };
  // a port walkie-talkie (yellow + black, stubby antenna) and the lieutenant's radio handset (black, coiled cord)
  PROPS.walkie = (g, o) => {
    el("rect", { x: -1.9, y: -7, width: 4.4, height: 8, rx: 1, fill: (o && o.color) || "#f2c230", stroke: INK, "stroke-width": 0.8 }, g);
    el("rect", { x: -1.2, y: -6, width: 3, height: 2, fill: "#2a2e33" }, g);
    el("path", { d: "M1.4,-7 L1.4,-11", stroke: INK, "stroke-width": 1.2, "stroke-linecap": "round" }, g);
    el("path", { d: "M-1.9,-2 L2.5,-2", stroke: "#2a2e33", "stroke-width": 1.4 }, g);
  };
  PROPS.handset = (g, o) => {
    el("path", { d: "M-1.6,-6.4 C-1.6,-7.6 2.6,-7.6 2.6,-6.4 L2.4,1 C2.4,2.2 -1.4,2.2 -1.4,1 Z", fill: "#1d1f21", stroke: INK, "stroke-width": 0.8 }, g);
    if (o && o.taped) el("path", { d: "M-1.6,-6 L2.6,-6 L2.6,-3.6 L-1.6,-3.6 Z", fill: "#c9c2a8", stroke: INK, "stroke-width": 0.5 }, g); // tape where the mic was
    else el("path", { d: "M-0.6,-6.2 L1.6,-6.2 L1.6,-4.4 L-0.6,-4.4 Z", fill: "#4a4f55" }, g);
    el("path", { d: "M0.4,1.8 c-2,1 2,2 0,3 c-2,1 2,2 0,3 c-2,1 2,2 0,3", fill: "none", stroke: "#1d1f21", "stroke-width": 0.8 }, g);
  };
  ["walkie", "handset", "ammo_can"].forEach((k) => PROP_UPRIGHT.add(k));

  // women's hair (H2-E021 Kaya): crop — a short choppy cut, tufted fringe and nape (unused by any other story)
  HAIR.crop = {
    side: "M-10.2,1.6 C-11.6,-6.8 -7.2,-12.8 0,-13.2 C5.4,-13.4 9.6,-11 11.2,-7 L9,-7.2 L10.2,-4.6 L7.4,-6 L6.6,-3.8 L4.6,-6.4 C2,-6.2 -0.4,-5 -2.4,-3 L-3.6,0.2 L-5.4,-1.4 L-6.6,2.6 L-8.2,0.8 Z",
    front: "M-10.2,1.4 C-11.6,-7.6 -6.4,-13.2 0,-13.2 C6.4,-13.2 11.6,-7.6 10.2,1.4 L8.8,-2.2 L7.6,-0.4 L6.4,-4.6 L4.2,-3.4 L2.6,-6 L0.4,-4.4 L-1.8,-6.2 L-3.6,-3.8 L-5.8,-5.2 L-7,-1.8 L-8.6,-3 Z",
    // back (H2-E016 v04 fix): covers the back of the head down to the nape — the old short zig-zag edge left the lower half of
    // the white head showing and read as a grin from behind
    back: "M-10.8,3 C-12,-9 -6,-13 0,-13 C6,-13 12,-9 10.8,3 C10.2,5.6 8.4,7 7,7.4 L5.6,6.2 L4,7.8 L2,6.6 L0,8.2 L-2,6.6 L-4,7.8 L-5.6,6.2 L-7,7.4 C-8.4,7 -10.2,5.6 -10.8,3 Z",
  };
  // a folded cloth (Kaya keeps the flies off the open tin)
  PROPS.cloth = (g, o) => { el("path", { d: "M-5,-1 L6,-1.6 L6.6,3 L-4.6,3.6 Z", fill: (o && o.color) || "#e9e2cc", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g); el("path", { d: "M-4,1 L5.8,0.6", stroke: "#c9bfa4", "stroke-width": 0.6 }, g); };
  PROP_UPRIGHT.add("cloth");
  // headwear: olive combat helmet (dome, rim, chin strap), a soft green beret pulled to one side, the tank crew's padded helmet
  HEADWEAR.combat_helmet = {
    side: "M-11.4,-0.6 C-12.6,-10 -6.4,-15.6 0.6,-15.4 C7.6,-15.2 12.6,-10.4 11.8,-3.4 L13.2,-2.6 C13,-1.2 11.8,-0.8 10.4,-1.4 C5.6,-3.2 -4.4,-3 -11.4,-0.6 Z",
    front: "M-12.4,-1 C-13.4,-10.8 -7.2,-15.8 0,-15.8 C7.2,-15.8 13.4,-10.8 12.4,-1 C6.4,-3.4 -6.4,-3.4 -12.4,-1 Z",
    back: "M-12.4,1 C-13.4,-10.2 -7.2,-15.8 0,-15.8 C7.2,-15.8 13.4,-10.2 12.4,1 C6.4,-1.2 -6.4,-1.2 -12.4,1 Z",
    lines: { side: "M-7.4,-1.4 C-6.4,4 -1.4,8.4 3,9.2 M-9,-6.4 C-3,-8.4 5,-8.2 10.6,-5.6", front: "M-10.6,-1.4 C-9.8,4 -5,8.8 0,9.4 C5,8.8 9.8,4 10.6,-1.4 M-11.6,-6 C-4,-8.2 4,-8.2 11.6,-6", back: "M-11.6,-5 C-4,-7.2 4,-7.2 11.6,-5" },
    lineColor: "#2e3322", lineW: 0.7,
  };
  HEADWEAR.beret = {
    side: "M-10.8,-5.2 C-12,-10.8 -4.6,-14 2.6,-13.6 C8.8,-13.2 12.8,-11 12.2,-8.4 C10.6,-6.8 6.4,-6.4 2.4,-6.4 C-2.6,-6.4 -7,-5.6 -10.8,-3.6 Z",
    front: "M-10.6,-5.4 C-12.4,-10.6 -3,-14.8 5.4,-13.8 C12,-13 13.8,-9.6 11.4,-7.2 C4.6,-6.6 -3.6,-6 -10.6,-4.2 Z",
    back: "M-11,-4.6 C-12.6,-10.4 -3.4,-14.6 5,-13.8 C11.6,-13 13.4,-9.4 11.2,-6.8 C4.4,-6.2 -3.8,-5.6 -11,-3.4 Z",
  };
  HEADWEAR.tank_helmet = {
    side: "M-11.2,1.2 C-12.8,-9 -6.2,-14.8 0.6,-14.6 C7.2,-14.4 12,-9.6 11.2,-3.2 L9.6,-3.2 C9.2,-1 9.2,2 8.2,4.2 L4.6,4.2 C5.4,1.6 5.4,-1.6 4.6,-3.6 C-1,-4 -6.2,-2.4 -11.2,1.2 Z",
    front: "M-12.2,4.2 C-13.4,-9.4 -7,-15 0,-15 C7,-15 13.4,-9.4 12.2,4.2 L8.8,4.2 C9.4,0 9.4,-3.6 8.6,-5.4 C3,-6.6 -3,-6.6 -8.6,-5.4 C-9.4,-3.6 -9.4,0 -8.8,4.2 Z",
    back: "M-12.2,3.2 C-13.4,-9.4 -7,-15 0,-15 C7,-15 13.4,-9.4 12.2,3.2 C6,1.6 -6,1.6 -12.2,3.2 Z",
    lines: { side: "M-6,-13.2 C-8.4,-8.4 -9.6,-3.4 -10.4,1 M0,-14.6 C-1,-9 -1.4,-5.2 -1.6,-3.6 M6,-13.6 C6,-9.4 5.6,-6.2 5.2,-3.8", front: "M-6.6,-13.6 C-7.6,-9 -8,-6.6 -8.2,-5.6 M0,-15 L0,-6.4 M6.6,-13.6 C7.6,-9 8,-6.6 8.2,-5.6", back: "M-6.6,-13.6 C-7.6,-8 -8.4,-2 -8.8,2.4 M0,-15 L0,1.6 M6.6,-13.6 C7.6,-8 8.4,-2 8.8,2.4" },
    lineColor: "#4a4f55", lineW: 0.9,
  };

  // body: a gun slung across the back (`rifle_slung`: { gun: "carbine"|"marksman"|"shotgun" }, hidden while a gun is in hand),
  // a black knife in a sheath high on the chest (`knife_chest`: the handle disappears while the knife is held), the marksman's
  // shaggy hooded cape (`ghillie_cape`: { color, hood: true|false } — the hood itself is headwear "hood" in the same colour)
  BODY.rifle_slung = {
    behind: true,
    make: (F, a, g) => { const gg = el("g", {}, g); (PROPS[a.gun || "carbine"] || PROPS.carbine)(gg, { color: a.color }); return { g: gg, s: el("path", { fill: "none", stroke: "#2a2a24", "stroke-width": 0.9, "stroke-linecap": "round" }, g) }; },
    draw: (o, J, a, st, F) => {
      const held = F && F.prop && isGun(F.prop.type);
      if (held) { o.g.setAttribute("opacity", 0); o.s.setAttribute("d", ""); return; }
      o.g.setAttribute("opacity", 1);
      const u = J.up, perp = [-u[1], u[0]], front = J.view === "front", back = J.view === "back";
      const c = add(lerpP(J.sh, J.hip, 0.46), mul(perp, front || back ? 0 : -3.2));
      const tilt = Math.atan2(u[1], u[0]) / D2R + (a.where === "front" ? 210 : 150), sc = (a.gun === "marksman" ? 0.82 : 0.95);
      o.g.setAttribute("transform", `translate(${P(c)}) rotate(${n2(tilt)}) scale(${sc}) translate(-8,3)`);
      const s0 = add(J.sh, mul(perp, 1.6)), s1 = add(c, mul(u, -11));
      o.s.setAttribute("d", `M${P(s0)} L${P(add(c, mul(u, 9)))} M${P(s0)} L${P(s1)}`);
    },
  };
  BODY.knife_chest = {
    over: true,
    make: (F, a, g) => ({ sh: el("path", { fill: "#1b1c1e", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g), hd: el("path", { fill: "#2a2c2e", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g) }),
    draw: (o, J, a, st, F) => {
      if (J.view === "back") { o.sh.setAttribute("d", ""); o.hd.setAttribute("d", ""); return; }
      const u = J.up, perp = [-u[1], u[0]], fr = J.view === "front";
      const c = add(lerpP(J.sh, J.hip, 0.24), mul(perp, fr ? -3.4 : 2.2));
      const q = (pts) => "M" + pts.map(([x, y]) => P(add(add(c, mul(perp, x)), mul(u, -y)))).join(" L") + " Z";
      o.sh.setAttribute("d", q([[-1.4, -1.6], [1.4, -1.6], [1.2, 6.4], [0, 7.6], [-1.2, 6.4]]));
      const inHand = F && F.prop && F.prop.type === "combat_knife";
      o.hd.setAttribute("d", inHand ? "" : q([[-1.2, -1.6], [1.2, -1.6], [1, -5.6], [-1, -5.6]]));
    },
  };
  BODY.ghillie_cape = {
    behind: true, // hangs behind the stick body: the arms and the body line stay readable over it
    make: (F, a, g) => ({ c: el("path", { fill: a.color || "#5d6b3a", stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g), tufts: el("path", { fill: "none", stroke: a.tuft || "#46512a", "stroke-width": 0.8, "stroke-linecap": "round" }, g) }),
    draw: (o, J, a) => {
      const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
      const n = J.neck, hp = J.hip, w0 = side ? 5 : 9, w1 = side ? 9 : 12.5;
      const at = (base, x, y) => add(add(base, mul(perp, x)), mul(u, y));
      const pts = [at(n, -w0, 1.4), at(n, side ? 1.2 : w0, 1.4)];
      // the cape hangs from the shoulders to below the hips, its hem cut into shaggy strips
      const hemL = side ? -w1 - 2 : -w1, hemR = side ? 0.6 : w1, hemY = -7;
      const N = 9; let d = `M${P(pts[0])} Q${P(at(n, 0, 3.2))} ${P(pts[1])} L${P(at(hp, hemR, 4))}`;
      for (let i = 0; i <= N; i++) { const x = lerp(hemR, hemL, i / N), y = hemY + (i % 2 ? 0 : -3.2) - (Math.sin(i * 2.1) * 1.2); d += ` L${P(at(hp, x, y))}`; }
      d += " Z";
      o.c.setAttribute("d", d);
      let tf = "";
      for (let i = 0; i < 7; i++) { const yy = lerp(-6, 22, i / 6), xx = side ? lerp(-w1 + 2, 2.4, (i * 0.37) % 1) : lerp(-w1 + 2, w1 - 2, (i * 0.37) % 1), p0 = at(hp, xx, yy); tf += ` M${P(p0)} l${P(mul(u, -2.6))}`; }
      o.tufts.setAttribute("d", tf);
    },
  };

  // poses — `aim` family (support hand lands on the gun), the gun held at the ready, butt strokes, knife work, hand signals,
  // the pin, the stamp, the fireman's carry and the body draped across the shoulders, the gunner at a mounted gun
  Object.assign(POSE, {
    aim: () => ({ lean: 6, ht: 6, legs: [{ a: 16, k: 10 }, { a: -18, k: 4 }], arms: [{ a: 60, e: -10 }, { ik: [10.5, -71], elbow: "down" }], aim: 0 }),
    aim_up: () => ({ lean: 0, ht: -10, legs: [{ a: 14, k: 8 }, { a: -16, k: 4 }], arms: [{ a: 60, e: -10 }, { ik: [9.4, -72], elbow: "down" }], aim: -16 }),
    aim_down: () => ({ lean: 14, ht: 14, legs: [{ a: 18, k: 14 }, { a: -18, k: 4 }], arms: [{ a: 60, e: -10 }, { ik: [13, -68], elbow: "down" }], aim: 20 }),
    // motion 13 (H2-E036 fix pass, 2026-11-16; guide fights-combat.md "aim_kneel"): the old pose read as a deep squat (both knees bent,
    // hip low between the feet). Now a proper kneeling firing stance: the rear knee ON the ground under the hip with its shin flat
    // behind, the front foot planted ahead with the thigh level and the shin upright, the torso upright (lean 4), the gun shouldered.
    aim_kneel: () => { const c = typeof window !== "undefined" && window.H2_DATA && window.H2_DATA.cast;
      if (c && c.motion >= 13) return { lean: 4, ht: 6, bob: 23, legs: [{ ik: [21, 0], bend: "up" }, { ik: [-23, 0], bend: "down" }], arms: [{ a: 60, e: -10 }, { ik: [10.72, -47.79], elbow: "down" }], aim: 0 };
      return { lean: 8, ht: 6, bob: 20, legs: [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }], arms: [{ a: 60, e: -10 }, { ik: [12.6, -50.6], elbow: "down" }], aim: 0 }; },
    // prone: lying on the belly facing forward (rot 90 about the feet: the head is forward), propped on the elbows
    aim_prone: () => ({ lean: -18, rot: 90, pivot: [0, 0], lift: 3, ht: -86, legs: [{ a: 3, k: 0 }, { a: -5, k: 2 }], arms: [{ a: 150, e: 10 }, { ik: [-4, -78], elbow: "fwd" }], aim: -90, elbow2: "fwd" }),
    hip_fire: () => ({ lean: 10, bob: 4, ht: 4, legs: [{ a: 22, k: 24 }, { a: -24, k: 8 }], arms: [{ a: 60, e: -10 }, { ik: [10, -53], elbow: "down" }], aim: -5 }),
    ready: () => ({ lean: 4, ht: 4, legs: [{ a: 8, k: 4 }, { a: -8, k: 2 }], arms: [{ a: 30, e: 20 }, { a: 20, e: 60 }], gunHold: "ready" }),
    // a reload: the old magazine out, the new one from the chest pouch, a slap and the charging handle (use cycle "reload")
    butt_wind: () => ({ lean: -6, ht: -2, legs: [{ a: 20, k: 10 }, { a: -22, k: 6 }], arms: [{ a: 60, e: -10 }, { ik: [2.4, -63], elbow: "down" }], aim: 214 }),
    butt_strike: () => ({ lean: 24, bob: 6, ht: 8, legs: [{ a: 34, k: 30 }, { a: -34, k: 2 }], arms: [{ a: 60, e: -10 }, { ik: [27, -71], elbow: "down" }], aim: 196 }),
    // the butt driven DOWN at a head on the ground (a downed one at your boots)
    butt_down: () => ({ lean: 30, bob: 12, ht: 16, legs: [{ a: 26, k: 30 }, { a: -24, k: 6 }], arms: [{ a: 60, e: -10 }, { ik: [20, -40], elbow: "down" }], aim: 250 }),
    knife_ready: () => ({ lean: 14, bob: 6, ht: 6, legs: [{ a: 22, k: 24 }, { a: -20, k: 10 }], arms: [{ ik: [21, -63], elbow: "down" }, { ik: [15.5, -53], elbow: "down" }] }),
    knife_thrust: () => ({ lean: 26, bob: 8, ht: 6, legs: [{ a: 38, k: 34 }, { a: -36, k: 2 }], arms: [{ ik: [23, -76], elbow: "down" }, { ik: [32, -62], elbow: "down" }] }),
    knife_high: () => ({ lean: 14, bob: 2, ht: -6, legs: [{ a: 22, k: 14 }, { a: -24, k: 4 }], arms: [{ ik: [22, -74], elbow: "down" }, { ik: [25, -82], elbow: "down" }] }),
    knife_low: () => ({ lean: 38, bob: 22, ht: 16, legs: [{ ik: [12, 0], bend: "up" }, { ik: [-14, 0], bend: "down" }], arms: [{ ik: [26, -12], elbow: "back" }, { ik: [23, -7], elbow: "back" }] }),
    // hand signals (Kaya's: fist = stop, flat hand = get down, point = go — `point` is the existing pose)
    sig_fist: () => ({ lean: 2, ht: -2, legs: [{ a: 6, k: 2 }, { a: -5, k: 1 }], arms: [{ a: 8, e: 8 }, { a: 84, e: 94 }] }),
    sig_flat: () => ({ lean: 8, ht: 4, legs: [{ a: 8, k: 6 }, { a: -6, k: 2 }], arms: [{ a: 8, e: 8 }, { a: 64, e: 18 }] }),
    // pinning one down on the ground ahead (kneeling over it, both hands pressing), and the stamp (knee up → foot down)
    pin: () => ({ lean: 42, bob: 24, ht: 20, legs: [{ ik: [9, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }], arms: [{ ik: [27, -6], elbow: "back" }, { ik: [22, -5], elbow: "back" }] }),
    stamp_up: () => ({ lean: -6, ht: 10, legs: [{ a: 44, k: 76 }, { a: -4, k: 2 }], arms: [{ a: -30, e: 20 }, { a: 40, e: 30 }] }),
    stamp: () => ({ lean: 10, ht: 14, legs: [{ a: 18, k: 6 }, { a: -6, k: 4 }], arms: [{ a: -20, e: 20 }, { a: 30, e: 30 }] }),
    // the fireman's carry: the carrier bent under the weight, one arm wrapped over the rider's legs in front, the other steadying
    fireman: () => ({ lean: 16, ht: 6, legs: [{ a: 12, k: 16 }, { a: -10, k: 10 }], arms: [{ ik: [9, -82], elbow: "down" }, { ik: [13, -77], elbow: "down" }] }),
    // the rider: horizontal across the shoulders, face down, head and arms hanging one side, legs bent down the other
    draped: () => ({ lean: 0, rot: 90, pivot: [0, -46], ht: 34, legs: [{ a: 8, k: -72 }, { a: 0, k: -82 }], arms: [{ a: 98, e: 8 }, { a: 86, e: 14 }] }),
    // standing in a vehicle hatch at a mounted gun: both hands forward on the spade grips (use grip: { obj } for the exact grips)
    gunner: () => ({ lean: 10, ht: 4, legs: [{ a: 4, k: 2 }, { a: -4, k: 2 }], arms: [{ ik: [15, -70], elbow: "down" }, { ik: [16, -66], elbow: "down" }] }),
    // shot / struck: the generic hit reactions for the `down` step (stage.js) — lying face up / face down
    lie_front: () => ({ lean: 0, rot: 90, pivot: [0, 0], lift: -2, ht: -70, legs: [{ a: 4, k: 6 }, { a: -6, k: 10 }], arms: [{ a: 150, e: 10 }, { a: 120, e: 30 }] }),
  });
  // reload cycle (ph 0..1 over ~1.6 s): mag out → hand to the chest pouch → new mag up → slap → charging handle → handguard
  CYCLE.reload = (ph) => {
    const p = ((ph % 1) + 1) % 1, base = { lean: 6, ht: 12, legs: [{ a: 10, k: 6 }, { a: -10, k: 3 }], gunHold: "ready", aim: 22, arms: [{ a: 20, e: 40 }, { a: 20, e: 60 }] };
    // support hand target in gun units (stays ON the gun) or a body point (off the gun): keys
    const K = [[0, [15, -2]], [0.14, [6.6, 1]], [0.26, null, [5, -55]], [0.44, null, [5, -55]], [0.6, [6.6, 1]], [0.72, [-1.6, -6.4]], [0.86, [15, -2]], [1, [15, -2]]];
    let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++;
    const A = K[i], B = K[i + 1], u = smooth(clamp01((p - A[0]) / (B[0] - A[0])));
    const out = { ...base, mag: p > 0.16 && p < 0.6, magOut: p > 0.14 && p < 0.6 };
    if (A[1] && B[1]) out.grip2 = [lerp(A[1][0], B[1][0], u), lerp(A[1][1], B[1][1], u)];
    else {
      // off the gun: target in figure units (the chest pouch); the gun-frame points convert via the ready hold
      const G = GUN_HOLD.ready, sh = [Math.sin(6 * D2R) * 27, -46 - Math.cos(6 * D2R) * 27], h1 = add(sh, G.h), ar = 22 * D2R;
      const toFig = (q) => [h1[0] + q[0] * Math.cos(ar) - q[1] * Math.sin(ar), h1[1] + q[0] * Math.sin(ar) + q[1] * Math.cos(ar)];
      const a = A[1] ? toFig(A[1]) : A[2], b = B[1] ? toFig(B[1]) : B[2];
      out.grip2 = false; out.arms = [{ ik: [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], elbow: "down" }, base.arms[1]];
    }
    return out;
  };
  // belly crawl (dead ground): flat on the belly, head forward, elbows and knees working in turn (gait "low_crawl" in stage.js)
  CYCLE.low_crawl = (ph) => {
    const th = ph * 2 * Math.PI, s = Math.sin(th), c = Math.cos(th);
    return { lean: -6, rot: 90, pivot: [0, 0], lift: 3, ht: -88, legs: [{ a: 8 + 14 * Math.max(0, s), k: 30 * Math.max(0, s) }, { a: 8 + 14 * Math.max(0, -s), k: 30 * Math.max(0, -s) }],
      arms: [{ ik: [-4 + 3 * c, -88 - 6 * Math.max(0, -s)], elbow: "fwd" }, { ik: [-2 - 3 * c, -88 - 6 * Math.max(0, s)], elbow: "fwd" }] };
  };

  // ================================================================ H2-E022 (fighter pilot, Dunmarsh Air Base, 2026-10-30)
  // Hair long_braid (women's set v2: long black hair pulled back into ONE thick braid down the back to mid-back — Elin), headwear
  // flight_helmet (navy hard shell, gold visor down over the eyes or `up: true` on the brow; no oxygen mask), prop flight_helmet
  // (the same helmet carried by its chin edge / swung as a club), body boots_neck (a pair of black flight boots tied together
  // and slung round the neck), prop crossbow (a hunting crossbow held like a gun: aim poses, support hand under the fore-end, a
  // bolt shot = stage gunfire kind "bolt"). The small hand `mirror` prop already is a signal mirror (pair it with a `glint`).
  {
    // ---- long_braid: a sleek pulled-back cap (no fringe) + one thick braid. Side view: the braid hangs from the nape down behind
    // the neck and back (an `under` mass: behind the body line, turning with the head); back view: down the centre of the back,
    // part of the outline (over the back line); front view: the braid is hidden behind the head and neck.
    const sd = braid([-9.3, 2.4], [-4.9, 8.0], [-9.6, 12.6], [-9.2, 22.4], [-8.2, 33], 2.9, 2.05, 7);
    const bk = braid([-3.6, 9.33], [3.6, 9.33], [0.8, 14.8], [-0.6, 24], [0.2, 34.4], 3.0, 2.1, 7);
    HAIR.long_braid = {
      side: "M-9.8,2 C-11.6,-6.6 -6,-12.6 0.6,-12.2 C6.6,-12 10.8,-8.6 10.6,-3.6 C8,-6.4 4.6,-7.6 1.2,-7.4 C-1.6,-7.2 -3.6,-5.6 -4.6,-3 C-5.4,-0.6 -6.2,2.2 -7.4,6.2 A10,10 0 0,1 -9.8,2 Z",
      front: "M-9.8,2.4 C-11.8,-6.4 -6.6,-12.8 0,-12.8 C6.6,-12.8 11.8,-6.4 9.8,2.4 C9.4,-1.6 8.4,-4.8 6,-6.4 C3.6,-7.8 -3.6,-7.8 -6,-6.4 C-8.4,-4.8 -9.4,-1.6 -9.8,2.4 Z",
      back: "M-10,1 C-11,-8 -6,-12.8 0,-12.8 C6,-12.8 11,-8 10,1 A10,10 0 0,1 3.6,9.33" + bk.d + " A10,10 0 0,1 -10,1 Z",
      under: { side: `M${P([-4.9, 8.0])}` + sd.d + " Z", front: "", back: "" },
      lines: {
        side: "M0.6,-12.2 C-3.4,-11.2 -6.6,-8.4 -8.4,-3.4 M5,-11.6 C1.4,-10.8 -2,-8.8 -4,-5.6 M-1.6,-10 C-4.4,-8.4 -6.4,-5 -7.2,-1.4",
        front: "M-5.4,-11.6 C-3.6,-9.6 -1.6,-8.6 0,-8.4 M5.4,-11.6 C3.6,-9.6 1.6,-8.6 0,-8.4 M0,-12.8 L0,-8.4",
        back: "M0,-12.6 C-0.4,-6 -0.4,2 0,8.8 M-6.4,-10.6 C-5.2,-4 -3.4,3 -1.6,8.6 M6.4,-10.6 C5.2,-4 3.4,3 1.6,8.6" + bk.lines,
      },
      // the under braid's lines are drawn on the under mass (rig draws `lines` on the head only): bake them into a second path
      tip: { side: [-8.2, 36.6], back: [0.2, 38.2], front: [0, 26] },
    };
    HAIR.long_braid.underLines = { side: sd.lines };
  }
  {
    // ---- flight_helmet headwear: { type: "flight_helmet", color?: "#1f2f52" (shell), visor?: "#d9a838", up?: true }
    HEADWEAR.flight_helmet = {
      fill: "#1f2f52", strokeW: 1.3, bandKey: "visor", bandFill: "#d9a838", bandW: 1.1,
      side: "M-11.2,5 C-13.2,-6 -8,-15.4 0.4,-15.6 C7.6,-15.8 12.6,-11.4 12.4,-5.8 L11.6,-4.6 C8,-5.4 2.4,-5.2 -0.6,-4.2 C-2.2,-1 -2.4,3.4 -1,7.6 C-0.4,9.4 -1.6,10.6 -3.4,10.4 C-6.4,9.8 -9.6,7.8 -11.2,5 Z",
      front: "M-12.6,5.4 C-13.8,-8 -7.2,-16.2 0,-16.2 C7.2,-16.2 13.8,-8 12.6,5.4 L10.2,6.2 C10.6,1.6 10.2,-2.4 8.8,-4.6 C5,-6.4 -5,-6.4 -8.8,-4.6 C-10.2,-2.4 -10.6,1.6 -10.2,6.2 Z",
      back: "M-12.6,5.6 C-13.8,-8 -7.2,-16.2 0,-16.2 C7.2,-16.2 13.8,-8 12.6,5.6 C6.6,8.2 -6.6,8.2 -12.6,5.6 Z",
      // visor down over the eyes (gold, reflective)
      band: {
        side: "M-0.4,-5.2 C4,-6.4 9.6,-6.6 12.8,-5.6 C13.4,-3 12.8,0.6 11,2.2 C7.6,2.8 2.6,2.6 -1.2,1.6 C-1.8,-0.8 -1.4,-3.4 -0.4,-5.2 Z",
        front: "M-9.2,-5.4 C-4.6,-7.2 4.6,-7.2 9.2,-5.4 C10.2,-2.6 10,0.6 9,2.4 C4.6,3.6 -4.6,3.6 -9,2.4 C-10,0.6 -10.2,-2.6 -9.2,-5.4 Z",
        back: "",
      },
      // the visor cover ridge, the ear cup, the back seam (panel lines, not stripes)
      lines: {
        side: "M-3.6,-12.6 C2.4,-15.2 9,-13.6 11.4,-8.8 M-9.2,-1 C-7.8,-3.6 -4.2,-3.6 -3.8,0 C-3.6,3.4 -7.4,4.2 -9,1.8",
        front: "M-10.4,-11.6 C-5,-14.8 5,-14.8 10.4,-11.6 M0,-16 L0,-13.2",
        back: "M0,-16 L0,6.8 M-11.8,-6.4 C-4,-9 4,-9 11.8,-6.4",
      },
      lineColor: "#0c1428", lineW: 0.7, lineOpacity: 0.9,
      peakHi: { side: "M7.6,-4.2 L11.2,-3.4 M5.2,-2.6 L6.8,-2.3", front: "M3.2,-4.6 L6.6,-3.8 M-6.6,-3.6 L-5.2,-3.3", back: "M-6,-13 C-3,-14.6 2,-14.8 5,-13.6" }, hiColor: "#fff6d6", hiW: 0.8,
      opts: {
        up: {
          band: {
            side: "M-1.6,-12.4 C3.6,-15.6 10.2,-14.4 13,-9.6 C13.4,-8.2 13.2,-7 12.4,-6.2 C8.6,-8.8 3.4,-9.8 -1.2,-9 C-2,-10.2 -2.2,-11.4 -1.6,-12.4 Z",
            front: "M-9.8,-10.2 C-5,-12.4 5,-12.4 9.8,-10.2 L10.2,-6.8 C5,-8.8 -5,-8.8 -10.2,-6.8 Z",
            back: "",
          },
          peakHi: { side: "M4.4,-12.6 L8.6,-11.8", front: "M2.6,-10.8 L5.8,-10.4", back: "M-6,-13 C-3,-14.6 2,-14.8 5,-13.6" },
        },
      },
    };
    // ---- flight_helmet prop: the same helmet held by its chin edge, dome away from the fist (forearm frame: +y out of the fist).
    // The arm hanging = the helmet hangs at the side; swung (swing_wind → swing_through, or a `strike`) the hard dome leads.
    // { type: "flight_helmet", color?, visor?, up?: true (visor raised) }; smear tip ≈ 25.
    PROPS.flight_helmet = (g, o) => {
      const h = el("g", { transform: "rotate(180) translate(2,-9)" }, g), hw = HEADWEAR.flight_helmet, up = !!(o && o.up);
      el("path", { d: "M-1,7.6 C-0.4,9.4 -1.6,10.6 -3.4,10.4 C-6.4,9.8 -9.6,7.8 -11.2,5 L-8.6,4.4 C-6.8,7 -4.2,8.4 -2.2,8.2 Z", fill: "#14161c" }, h); // liner at the open edge
      el("path", { d: hw.side, fill: (o && o.color) || hw.fill, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, h);
      el("path", { d: hw.lines.side, fill: "none", stroke: hw.lineColor, "stroke-width": 0.7, opacity: 0.9, "stroke-linecap": "round" }, h);
      el("path", { d: "M-6,-12.8 C-2.4,-14.8 2.6,-14.8 6.6,-13", fill: "none", stroke: "#4a5a80", "stroke-width": 0.9, "stroke-linecap": "round", opacity: 0.8 }, h); // dome shine
      el("path", { d: (up ? hw.opts.up.band : hw.band).side, fill: (o && o.visor) || hw.bandFill, stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, h);
      el("path", { d: (up ? hw.opts.up.peakHi : hw.peakHi).side, fill: "none", stroke: "#fff6d6", "stroke-width": 0.8, "stroke-linecap": "round" }, h);
    };
    // ---- boots_neck body item: a pair of black flight boots (no laces: look rule) tied together at the tops and slung round the
    // neck on their cord, hanging on the chest. { type: "boots_neck", color?: "#1e1f22", cord?: "#3a3a3a" }
    BODY.boots_neck = {
      over: true,
      make: (F, a, g) => ({
        ink: el("path", { fill: "none", stroke: INK, "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, g),
        cord: el("path", { fill: "none", stroke: a.cord || "#4a4a46", "stroke-width": 0.7, "stroke-linecap": "round", "stroke-linejoin": "round" }, g),
        far: el("path", { fill: shadeC(a.color || "#1e1f22", 0.6), stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g),
        farSole: el("path", { fill: "#3c3c3e", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g),
        near: el("path", { fill: a.color || "#1e1f22", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g),
        sole: el("path", { fill: "#4e4e50", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g),
        hi: el("path", { fill: "none", stroke: "#6a6c70", "stroke-width": 0.55, "stroke-linecap": "round" }, g),
        knot: el("circle", { r: 0.9, fill: a.cord || "#4a4a46", stroke: INK, "stroke-width": 0.5 }, g),
      }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back", n = J.neck;
        const K = add(add(J.sh, mul(u, -6.4)), mul(perp, side ? 3.2 : 0));
        const at = (p, a, b) => add(add(p, mul(perp, a)), mul(u, -b)), path = (p, pts) => "M" + pts.map(([a, b]) => P(at(p, a, b))).join(" L") + " Z";
        if (back) {
          const d = `M${P(at(n, -4.2, -0.6))} Q${P(at(n, 0, 1.4))} ${P(at(n, 4.2, -0.6))}`;
          o.ink.setAttribute("d", d); o.cord.setAttribute("d", d);
          ["far", "farSole", "near", "sole", "hi"].forEach((k) => o[k].setAttribute("d", "")); o.knot.setAttribute("opacity", 0); return;
        }
        const nl = at(n, side ? -2.6 : -3.8, -0.8), nr = at(n, side ? 3.4 : 3.8, -0.8);
        const d = `M${P(nl)} L${P(K)} L${P(nr)}`;
        o.ink.setAttribute("d", d); o.cord.setAttribute("d", d);
        o.knot.setAttribute("opacity", 1); o.knot.setAttribute("cx", n2(K[0])); o.knot.setAttribute("cy", n2(K[1]));
        if (side) {
          // profile: shaft hanging from the knot, foot pointing forward; the far boot a little behind and higher
          const boot = [[-2.6, 0.6], [2.2, 0.6], [2.6, 9.6], [5.6, 10], [8.8, 11.2], [9.4, 13], [9.4, 13.6], [-3, 13.6], [-3.1, 6]];
          const sole = [[-3.1, 13.4], [9.5, 13.4], [9.5, 15], [-3.1, 15]];
          const Kf = at(K, -1.6, 1.4);
          o.far.setAttribute("d", path(Kf, boot)); o.farSole.setAttribute("d", path(Kf, sole));
          o.near.setAttribute("d", path(K, boot)); o.sole.setAttribute("d", path(K, sole));
          o.hi.setAttribute("d", `M${P(at(K, -1.8, 1.6))} L${P(at(K, 1.6, 1.6))} M${P(at(K, 3.4, 10.8))} C${P(at(K, 5.4, 11.2))} ${P(at(K, 7.4, 11.8))} ${P(at(K, 8.4, 12.8))}`);
        } else {
          // front: two shafts side by side, rounded toes at the bottom
          const bootL = [[-5.6, 0.6], [-0.6, 0.6], [-0.4, 9.6], [-0.2, 12.4], [-1.2, 14], [-3.2, 14.6], [-5.4, 14], [-6.2, 12.4], [-6, 9.6]];
          const bootR = bootL.map(([a, b]) => [-a, b]);
          const soleL = [[-6.3, 13.4], [-0.1, 13.4], [-0.6, 15.2], [-5.8, 15.2]], soleR = soleL.map(([a, b]) => [-a, b]);
          o.far.setAttribute("d", path(K, bootR)); o.farSole.setAttribute("d", path(K, soleR));
          o.near.setAttribute("d", path(K, bootL)); o.sole.setAttribute("d", path(K, soleL));
          o.hi.setAttribute("d", `M${P(at(K, -4.6, 1.6))} L${P(at(K, -1.4, 1.6))} M${P(at(K, 1.4, 1.6))} L${P(at(K, 4.6, 1.6))}`);
          o.far.setAttribute("fill", o.near.getAttribute("fill"));
        }
      },
    };
    // ---- crossbow (gun family: GUN.crossbow, kind "bolt"): black stock + pistol grip, flight rail, fore-end (the support hand's
    // place, grip2 [15, -2]), the bow limbs across the front (seen edge-on in side view: up and down from the riser), the string
    // drawn back to the latch with a bolt on the rail; `empty: true` = shot (no bolt, string forward). A small scope on top, a
    // foot stirrup at the front.
    // a club swung flat at head height (the helmet into a head): wind with swing_wind, contact on swing_high
    POSE.swing_high = () => ({ lean: 18, bob: 4, ht: 4, legs: [{ a: 28, k: 22 }, { a: -30, k: 4 }], arms: [{ ik: [30, -76], elbow: "down" }, { ik: [34, -79], elbow: "down" }] });
    GUN.crossbow = { muzzle: [26.4, -5.6], eject: [6, -5], kind: "bolt" };
    PROPS.crossbow = (g, o) => {
      const c = (o && o.color) || "#1d1f21", d = "#121314", hi = "#4a4f55", empty = !!(o && o.empty);
      gp(g, "M-15,-6.4 L-4,-5.4 L-1.6,-3.8 L-1.6,-1.2 L-4,-0.6 L-12,0.6 C-15.6,1.2 -16,-6 -15,-6.4 Z", c); // stock
      gp(g, "M-13.2,-5.4 L-5,-4.6", "none", 0.5, { stroke: hi });
      gp(g, "M-1.6,-1.2 L1.8,-1.2 L0.8,3.8 L-2.2,3.4 Z", d); // pistol grip
      gp(g, "M1.6,-1 C1.6,1.6 3.6,1.6 4.4,0.6", "none", 0.7); // trigger guard
      gp(g, "M-2,-5.6 L22.6,-5.4 L22.6,-2.4 L-2,-2.6 Z", "#2a2d30"); // the barrel / flight rail
      gp(g, "M0,-4 L21.4,-3.9", "none", 0.45, { stroke: hi });
      gp(g, "M8,-2.6 L18.6,-2.5 L18,-0.3 L9,-0.4 Z", c); // fore-end
      gp(g, "M10,-1.5 L17,-1.4", "none", 0.4, { stroke: hi });
      gp(g, "M1.6,-9 L11,-9 L11.6,-7.4 L1,-7.4 Z", d, 0.7); // scope
      gp(g, "M3.4,-7.4 L3.4,-5.6 M9,-7.4 L9,-5.6", "none", 0.9, { stroke: d });
      el("path", { d: "M10.6,-8.8 L11.2,-7.6", stroke: "#8fb6d6", "stroke-width": 0.7 }, g);
      gp(g, "M19.6,-7.4 L24,-7.4 L24,-0.4 L19.6,-0.4 Z", "#24272a"); // riser
      gp(g, "M24,-1 L27.4,-1 C28.8,-1 28.8,1.6 27.4,1.6 L24,1.6", "none", 0.9, { stroke: "#5b6166" }); // foot stirrup
      // limbs (prod), recurved, edge-on: black with a grey edge
      const limbs = "M22,-7.4 C21.6,-11 19.4,-14.2 17.2,-16 C16.6,-16.6 17.4,-17.4 18.2,-16.8 M22,-0.4 C21.6,3.2 19.4,6.4 17.2,8.2 C16.6,8.8 17.4,9.6 18.2,9";
      el("path", { d: limbs, fill: "none", stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
      el("path", { d: limbs, fill: "none", stroke: "#3a3e42", "stroke-width": 1.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
      // the string: drawn back to the latch (loaded) or straight between the tips (shot); archery pass 2026-11-23: `span: 0..1` = being
      // cranked back (no bolt), `latched: true` = back on the latch with no bolt yet
      const span38 = o && o.span != null ? Math.max(0, Math.min(1, +o.span)) : o && o.latched ? 1 : null;
      const sx38 = span38 == null ? null : (17.6 + (5.6 - 17.6) * span38).toFixed(2), sy38 = span38 == null ? null : (-3.9 + (-4.2 + 3.9) * span38).toFixed(2);
      if (!(o && o.nostring)) el("path", { d: span38 != null ? `M17.6,-16.4 L${sx38},${sy38} L17.6,8.6` : empty ? "M17.6,-16.4 L17.6,8.6" : "M17.6,-16.4 L5.6,-4.2 L17.6,8.6", fill: "none", stroke: "#d9d4c4", "stroke-width": 0.55, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); // nostring: the stage draws it (spanned by hand)
      if (!empty && span38 == null) { // the bolt on the rail: black shaft, white vanes at the back, steel point past the riser
        el("path", { d: "M5.6,-6 L25.4,-6", stroke: "#2b2b2b", "stroke-width": 0.9, "stroke-linecap": "round" }, g);
        gp(g, "M5.6,-6 L8.6,-6 L7.4,-7.8 L5.4,-7.6 Z", "#f2f2ee", 0.4);
        gp(g, "M25,-6.6 L27.4,-6 L25,-5.4 Z", "#c9ccd1", 0.4);
      }
      g.__place = gunPlace(g);
    };
  }
