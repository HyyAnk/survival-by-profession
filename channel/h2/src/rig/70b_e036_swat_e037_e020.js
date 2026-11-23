  // ---- H2-E036 engine pass A (SWAT items, 2026-11-15) — guide/cast-items.md "Cast items (H2-E036 SWAT)". Additive: new names and
  // opt-in options only (riot_shield without `color` / `window`, cuff_wrist without `chain`, bandage_arm without `upper`, pistol without
  // kind "flare", tablet without `case` draw exactly as before). Headwear visor_helmet, body halligan_back / flashbangs, facewear
  // gas_mask, props halligan (fight matrix bar family, len 34), belt_mg (a belt-fed machine gun: GUN kind hmg, low tripod to the
  // ground + belt + ammo can), flashbang, pistol kind "flare" (+ free flare_pistol), bolt_cutters, cold_crate, ship_label, poses
  // shield_aim / shield_cover / shield_walk / mg_prone / mg_kneel / mg_feed.
  {
    const ink = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const line = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    const rot2 = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];

    // ================================================================ 1. HEADWEAR visor_helmet
    // { type: "visor_helmet", color? (#1b1c1f black), visor? (clear #d4e8f2 | any colour), dark?: true (a smoked visor: the eyes are
    // hidden), opacity? (the clear visor's, 0.22), up?: true (the visor raised onto the brow), lineColor? (chin strap / rim, #4a4f57) }
    // — a tactical helmet (the combat_helmet dome) with a full clear face VISOR hinged at the temples, down over the whole face: the
    // eyes, the mouth and the expression show through the pale glass (two glints). `dark` = Hale's men (matte grey, dark visor).
    {
      const CH = HEADWEAR.combat_helmet;
      HEADWEAR.visor_helmet = {
        fill: "#1b1c1f", strokeW: 1.3, bandKey: "visor", bandFill: "#d4e8f2", bandW: 0.9,
        side: CH.side, front: CH.front, back: CH.back,
        band: {
          side: "M-1,-3.4 C4.6,-4.6 11,-4.2 13.8,-2.2 C14.8,1.4 14.6,5.6 13,8.8 C9.2,10.8 3.4,10.8 -0.6,9.6 C-1.4,5.2 -1.6,0.6 -1,-3.4 Z",
          front: "M-11,-3 C-5,-4.8 5,-4.8 11,-3 C12,1.2 11.6,6.2 10,9.2 C5.2,11.2 -5.2,11.2 -10,9.2 C-11.6,6.2 -12,1.2 -11,-3 Z",
          back: "",
        },
        lines: { side: CH.lines.side + " M-1,-3.2 L-2.6,-2.4", front: CH.lines.front, back: CH.lines.back },
        lineColor: "#4a4f57", lineW: 0.7,
        peakHi: {
          side: "M9.6,-1.6 L12.2,3.4 M11.6,-2 L12.6,0 M-9.4,-6.8 C-8.6,-10.6 -5.6,-13.2 -2,-14",
          front: "M5.4,-2.2 L8.2,3.2 M7.6,-2.6 L8.6,-0.6 M-9.6,-8 C-8.4,-11.6 -5,-14 -1.6,-14.6",
          back: "M-8,-10.6 C-5,-13.6 5,-13.6 8,-10.6",
        },
        hiColor: "#ffffff", hiW: 0.75,
        opts: {
          up: {
            band: {
              side: "M-0.8,-14.2 C4.8,-16.4 11.6,-14.6 13.8,-10 C14.2,-8.4 13.8,-6.8 13,-6 C8.8,-8.4 3.8,-9.4 -0.8,-9.2 C-1.4,-10.8 -1.4,-12.8 -0.8,-14.2 Z",
              front: "M-11,-12.8 C-5.4,-15 5.4,-15 11,-12.8 L11.6,-8.4 C5.4,-10.2 -5.4,-10.2 -11.6,-8.4 Z",
              back: "",
            },
            peakHi: { side: "M5,-13.6 L9.6,-12.8 M-9.4,-6.8 C-8.8,-9 -8,-10.4 -6.6,-11.8", front: "M-6,-12.6 L-2,-13.2", back: "M-8,-10.6 C-5,-13.6 5,-13.6 8,-10.6" },
          },
        },
        init: (F, w, i) => {
          const b = F.wearBand && F.wearBand[i];
          if (!b) return;
          if (w.dark) { if (!w.visor && !w.band) b.setAttribute("fill", "#262b33"); b.setAttribute("fill-opacity", w.opacity ?? 0.94); }
          else b.setAttribute("fill-opacity", w.opacity ?? 0.22);
        },
      };
    }

    // ================================================================ 2. halligan (prop) + halligan_back (body)
    // PROP halligan { color? (#8e959b steel), lying? } — the forcible-entry bar: a steel shaft along the forearm (the fist on it), the far
    // end a HEAD with a flat adze on one side and a tapered pick on the other, a flat two-prong CLAW (fork) poking out behind the fist.
    // Fight matrix: bar family, len 34 (strike pose "auto", fight-gen hit / chop_down, every bar_* pose; reach-check tip 34).
    const halliganDraw = (g, o) => {
      const c = (o && o.color) || "#8e959b", dk = shadeOf(c, 0.62), G = o && o.lying ? el("g", { transform: "translate(-12,-1.6) rotate(-90)" }, g) : g;
      const shaft = "M0,-7.4 L0,32.6";
      line(G, shaft, INK, 3.6); line(G, shaft, c, 2.1);
      line(G, "M0.5,-6 L0.5,31", "#cfd5da", 0.5); // shine
      // the fork (claw) behind the fist: two flat prongs, splayed a little and curved
      ink(G, "M-1.5,-7 L1.5,-7 L1.9,-9.6 C2.2,-11.2 2.8,-12.6 3.2,-13.8 L1.6,-13.6 C1.2,-12.2 0.6,-11 0.2,-10 C-0.2,-11 -0.8,-12.2 -1.2,-13.6 L-2.8,-13.8 C-2.4,-12.6 -1.8,-11.2 -1.6,-9.6 Z", c, 0.7);
      // the head: the adze (flat blade, forward) and the pick (tapered spike, back), a collar on the shaft
      ink(G, "M-1.6,31.2 L1.6,31.2 L1.6,36.4 L-1.6,36.4 Z", dk, 0.7);
      ink(G, "M1.4,32 L9.2,33 C9.8,33.1 10,33.6 10,34.2 L10,35.2 C10,35.6 9.6,35.8 9.2,35.8 L1.4,36 Z", c, 0.75); // adze
      ink(G, "M-1.4,32 C-4.6,32.2 -7.8,32.8 -10.8,34.2 C-7.8,34.8 -4.6,35.4 -1.4,35.8 Z", c, 0.75); // pick
      line(G, "M2.4,33.6 L8.8,34", "#cfd5da", 0.45);
    };
    PROPS.halligan = (g, o) => halliganDraw(g, o);
    if (H2_MATRIX) H2_MATRIX.WEAPON.halligan = { fam: "bar", len: 34 };
    // BODY halligan_back { color? } — the bar carried diagonally across the back (head up over the far shoulder, the claw at the
    // near hip); hidden while a halligan is in either hand.
    BODY.halligan_back = {
      behind: true,
      make: (F, a, g) => { const gg = el("g", {}, g); halliganDraw(gg, { color: a.color }); return { g: gg, s: el("path", { fill: "none", stroke: "#2a2a24", "stroke-width": 0.9, "stroke-linecap": "round" }, g) }; },
      draw: (o, J, a, st, F) => {
        const held = F && ((F.prop && F.prop.type === "halligan") || (F.prop2 && F.prop2.type === "halligan"));
        if (held) { o.g.setAttribute("opacity", 0); o.s.setAttribute("d", ""); return; }
        o.g.setAttribute("opacity", 1);
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        const c = add(lerpP(J.sh, J.hip, side ? 0.5 : 0.3), mul(perp, side ? -3.6 : 0));
        // the bar's local +y (toward the head) runs up the back: side view tilted back ≈ 18° (the head over the back shoulder,
        // behind the helmet), front / back view ≈ 16° (the head over one shoulder, the claw hidden behind the torso)
        const d = rot2(u, (side ? -18 : 16) * D2R), phi = Math.atan2(-d[0], d[1]) / D2R;
        o.g.setAttribute("transform", `translate(${P(c)}) rotate(${n2(phi)}) scale(0.82) translate(0,-17)`);
        o.s.setAttribute("d", side ? `M${P(add(J.sh, mul(perp, -1.2)))} L${P(add(c, mul(perp, -0.6)))}` : "");
      },
    };

    // ================================================================ 3. flashbangs (body) + flashbang (prop)
    // BODY flashbangs { n? (2, 0–3), color? (#1c1d20) } — small black cylinder cans standing on the upper chest (over the vest /
    // chest rig: list it after them): front view a row of n, side view one standing proud at the chest; hidden from behind.
    BODY.flashbangs = {
      over: true,
      make: (F, a, g) => ({ c: [0, 1, 2].map(() => ({ b: el("path", { fill: a.color || "#1c1d20", stroke: "#6a7078", "stroke-width": 0.45, "stroke-linejoin": "round" }, g), t: el("path", { fill: "#9aa0a6", stroke: INK, "stroke-width": 0.4, "stroke-linejoin": "round" }, g) })) }),
      draw: (o, J, a) => {
        const n = Math.max(0, Math.min(3, a.n ?? 2)), u = J.up, perp = [-u[1], u[0]], view = J.view;
        o.c.forEach((C, k) => {
          if (view === "back" || k >= n || (view === "side" && k > 0)) { C.b.setAttribute("d", ""); C.t.setAttribute("d", ""); return; }
          const x = view === "side" ? 3.4 : n === 1 ? 3.6 : (k - (n - 1) / 2) * (n === 2 ? 7.4 : 3.6), base = add(lerpP(J.sh, J.hip, view === "side" ? 0.3 : 0.2), mul(perp, x));
          const q = (pts) => "M" + pts.map(([px, py]) => P(add(add(base, mul(perp, px)), mul(u, py)))).join(" L") + " Z";
          C.b.setAttribute("d", q([[-1.3, -0.4], [1.3, -0.4], [1.3, 4.2], [-1.3, 4.2]]));
          C.t.setAttribute("d", q([[-0.9, 4.4], [0.9, 4.4], [0.9, 5.7], [-0.9, 5.7]]));
        });
      },
    };
    // PROP flashbang { color? (#1c1d20), pin?: false, lever?: false, centered?: true } — the stun grenade: a short black cylinder with
    // a grey fuse head, the spoon lever down its side and the pin ring (1.3× life size, upright in the fist). Thrown / rolled = a free
    // `prop` object like the grenade (centered, go { to, at, dur, arc, spin }) from H2.E032A.GRENADE_HAND[pose]; the bang = stage
    // object `flash_burst` where it stops (guide/cast-items.md).
    PROPS.flashbang = (g, o) => {
      const c = (o && o.color) || "#1c1d20", G = el("g", { transform: (o && o.centered ? "translate(0,2.4) " : "") + "scale(1.3)" }, g);
      ink(G, "M-1.6,-0.4 L1.6,-0.4 L1.6,-4.4 L-1.6,-4.4 Z", c, 0.7);
      line(G, "M-1.6,-1.6 L1.6,-1.6 M-1.6,-3.2 L1.6,-3.2", "#4a4d52", 0.4); // two vent bands (dark grey, no text)
      ink(G, "M-0.9,-4.4 L0.9,-4.4 L1,-5.8 L-1,-5.8 Z", "#8c9399", 0.5); // fuse head
      if (!(o && o.lever === false)) line(G, "M1,-5.6 L2.2,-5.2 C2.5,-4 2.4,-2 2.1,-0.6", "#8c9399", 0.7);
      if (!(o && o.pin === false)) el("circle", { cx: -1.9, cy: -5.6, r: 1, fill: "none", stroke: "#b7bcc2", "stroke-width": 0.5 }, G);
    };
    PROP_UPRIGHT.add("flashbang");

    // ================================================================ 4. belt_mg (a belt-fed machine gun on a low tripod)
    // PROP belt_mg { color? (#1e1f22), tripod?: false (carried: legs folded, no can), belt?: true | false | n (links left: the belt
    // shortens; false = run out), can?: false, stand?: true (free prop: on its tripod, origin = the ground under the grip) }.
    // In hand 1 it is a GUN (kind hmg: gunfire { actor } fires hmg bursts, tracers every 3rd, brass) — the tripod legs and the ammo
    // can are drawn down to the figure's ground (y 0) whatever the pose: poses mg_prone (lying behind it), mg_kneel (kneeling, the
    // gun at chest height); the loader beside it: mg_feed. Free (`{ type: "prop", prop: "belt_mg", stand: true, x, y, scale }`) =
    // the gun left on its tripod.
    {
      GUN.belt_mg = { muzzle: [41.4, -3.6], eject: [5.4, -0.6], kind: "hmg" };
      if (H2_MATRIX) H2_MATRIX.WEAPON.belt_mg = { fam: "longgun", len: 0 };
      const MOUNT = [21, -1.2], FEED = [3.2, -1.4];
      const drawGun = (G, o) => {
        const c = (o && o.color) || "#1e1f22", c2 = "#2c2e31";
        ink(G, "M-17.2,-6.8 L-4.4,-5.6 L-3.4,-2.2 L-4.6,0.4 L-17.6,-0.6 C-18.4,-1 -18.4,-6.4 -17.2,-6.8 Z", c2, 0.8); // butt stock
        ink(G, "M-2.6,-2.4 L2.2,-2.4 L1.2,4.4 L-3.2,3.8 Z", c2, 0.75); // pistol grip
        line(G, "M2.2,-1.6 C2.6,0.8 4.8,0.9 5.4,-1.2", INK, 0.7); // trigger guard
        ink(G, "M-4.6,-8 L14.6,-8 L15.4,-0.8 L-4.6,-0.8 Z", c, 0.85); // receiver
        ink(G, "M-3.6,-8 L9.6,-8 L10.4,-9.8 L-2.4,-9.8 Z", c2, 0.6); // feed cover
        ink(G, "M4,-9.8 L9.4,-9.8 L9.4,-12.2 C9.4,-12.8 4,-12.8 4,-12.2 Z", "none", 0.7); // carry handle
        ink(G, "M15,-6.2 L22.6,-6.2 L22.6,-1.6 L15,-1.6 Z", c2, 0.65); // gas block / handguard
        ink(G, "M22.6,-5 L40,-5 L40,-2.4 L22.6,-2.4 Z", c, 0.65); // barrel
        ink(G, "M38.2,-5.4 L41.4,-5.4 L41.4,-1.8 L38.2,-1.8 Z", c2, 0.55); // flash hider
        ink(G, "M36.4,-5 L36.4,-7.6 L37.4,-7.6 L37.4,-5 Z", c2, 0.45); // front sight
        line(G, "M-3,-6.6 L13,-6.6", "#4a4f55", 0.45);
      };
      // tripod + can + belt in the gun's frame: `toL` maps a figure / ground point to gun-local units (or identity for a free prop)
      const drawMount = (S, o, toL, gy) => {
        const steel = "#3b3e43", m = MOUNT;
        // the mount point in figure units (via fromL) is passed in as `mF`; the feet sit on the ground at gy
        const mF = toL.fromL(m), feet = [[mF[0] + 9, gy], [mF[0] + 3, gy], [mF[0] - 13, gy]];
        const lg = feet.map((f) => toL.toL(f));
        let d = "";
        lg.forEach((f) => { d += `M${P(m)} L${P(f)} `; });
        line(S, d, INK, 2.4); line(S, d, steel, 1.2);
        lg.forEach((f) => ink(S, `M${n2(f[0] - 1.2)},${n2(f[1])} L${n2(f[0] + 1.2)},${n2(f[1])}`, "none", 1.2));
        ink(S, `M${n2(m[0] - 2)},${n2(m[1] - 0.6)} L${n2(m[0] + 2)},${n2(m[1] - 0.6)} L${n2(m[0] + 1.4)},${n2(m[1] + 2.2)} L${n2(m[0] - 1.4)},${n2(m[1] + 2.2)} Z`, steel, 0.6); // cradle
        if (o.can === false) return null;
        // the ammo can on the ground beside the tripod (upright in the figure frame), the belt from the feed tray down into it
        const cx = mF[0] - 6, cw = 4.6, ch = 5.6;
        const box = [[cx - cw, gy], [cx + cw, gy], [cx + cw, gy - ch], [cx - cw, gy - ch]].map((q) => toL.toL(q));
        ink(S, "M" + box.map(P).join(" L") + " Z", "#4f5a3a", 0.75);
        const lid = [[cx - cw, gy - ch + 1.2], [cx + cw, gy - ch + 1.2]].map((q) => toL.toL(q));
        line(S, `M${P(lid[0])} L${P(lid[1])}`, "#39422a", 0.5);
        return toL.toL([cx + 1, gy - ch]);
      };
      const drawBelt = (S, o, from, to, n) => {
        if (o.belt === false || !to) return;
        const mid = [(from[0] + to[0]) / 2 - 3, Math.max(from[1], to[1]) + 3.2];
        const d = `M${P(from)} Q${P(mid)} ${P(to)}`;
        line(S, d, INK, 2.6); line(S, d, "#c9a03a", 1.6, { "stroke-dasharray": n != null && n !== true ? "0.9 0.55" : "0.9 0.55" });
      };
      const flat = { toL: (q) => q, fromL: (q) => q };
      PROPS.belt_mg = (g, o) => {
        o = o || {};
        const free = o.type === "prop";
        if (free) {
          const G = el("g", { transform: "translate(0,-13)" }, g), S = el("g", {}, G);
          drawGun(G, o);
          if (o.tripod !== false) { const top = drawMount(S, o, flat, 13); if (o.belt !== false) drawBelt(S, o, FEED, top || [FEED[0] - 3, 12], o.belt); }
          return;
        }
        const S = el("g", {}, g), G = el("g", {}, g);
        drawGun(G, o);
        if (o.tripod === false) { if (o.belt !== false) drawBelt(S, o, FEED, [FEED[0] - 2, FEED[1] + 8], o.belt); }
        const place0 = gunPlace(g);
        g.__place = (J, st) => {
          place0(J, st);
          if (o.tripod === false) return true;
          const pr = (st && typeof st.prop === "object" && st.prop) || {};
          const i = pr.hand ?? 1, h = J.hand[i], e = J.elbow[i];
          const ang = (J.aim != null && i === 1 ? J.aim : Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R) + (pr.rot || 0), r = ang * D2R, sc = pr.scale || 1;
          const T = { fromL: (q) => add(h, mul(rot2(q, r), sc)), toL: (q) => rot2(mul(sub(q, h), 1 / sc), -r) };
          while (S.firstChild) S.removeChild(S.firstChild);
          const top = drawMount(S, o, T, 0);
          drawBelt(S, o, FEED, top, o.belt);
          return true;
        };
      };
      // the gunner: lying behind the tripod (the support hand on the butt stock), kneeling behind it (chest height), the loader
      const P0 = POSE.aim_prone ? POSE.aim_prone() : null;
      if (P0) POSE.mg_prone = (arg) => ({ ...P0, aim: -90 + (arg ?? 0), aimRot: -90, grip2: [-10, -6.4] }); // aimRot: an aimed-gunfire mix adds it
      POSE.mg_kneel = (arg) => ({ lean: 10, ht: 4, bob: 30, legs: [{ ik: [12, 0], bend: "up" }, { ik: [-14, 0], bend: "down" }], arms: [{ a: 60, e: -10 }, { ik: [14, -40], elbow: "down" }], aim: arg ?? 0, grip2: [-10, -6.4] });
      POSE.mg_feed = () => ({ lean: 18, ht: 10, bob: 30, legs: [{ ik: [12, 0], bend: "up" }, { ik: [-14, 0], bend: "down" }], arms: [{ ik: [22, -30], elbow: "down" }, { ik: [18, -26], elbow: "down" }] });
    }

    // ================================================================ 5. flare pistol: { type: "pistol", kind: "flare" } (+ free flare_pistol)
    // the orange flare pistol from a freighter's emergency kit: a fat short barrel with a wide bore, a chunky orange grip, a hammer —
    // every one-hand pistol pose / holster / gunfire (kind pistol: a small flash) works; the flare itself = stage object `flare_shot`
    // (a burning red-orange ball on an arc, smoke trail, burning where it lands). Free: { type: "prop", prop: "flare_pistol", lying? }.
    {
      GUN["pistol:flare"] = { muzzle: [12.8, -4.6], eject: [1, -6.4], kind: "pistol" };
      const flareGun = (g, o) => {
        const c = (o && o.color) || "#f07d1a", dk = shadeOf(c, 0.72);
        ink(g, "M-2.6,-7.4 L12.8,-7.4 L12.8,-2 L-2.6,-2 Z", c, 0.8); // the fat barrel
        ink(g, "M11.4,-7.6 L13.4,-7.6 L13.4,-1.8 L11.4,-1.8 Z", dk, 0.6); // muzzle ring
        el("ellipse", { cx: 12.9, cy: -4.7, rx: 0.5, ry: 1.8, fill: "#2b2b2b" }, g); // the wide bore (seen edge-on)
        ink(g, "M-2.4,-2 L2.8,-2 L1.6,5 L-3.2,4.4 Z", dk, 0.75); // grip
        line(g, "M2.8,-2 C3,0.6 5.2,0.6 5.6,-1.8", INK, 0.7); // trigger guard
        ink(g, "M-3.4,-7 L-2.2,-8.6 L-1.2,-7.4 Z", "#2b2b2b", 0.5); // hammer
        line(g, "M-1,-6.2 L10.6,-6.2", shadeOf(c, 1.25), 0.5);
      };
      const p0 = PROPS.pistol;
      PROPS.pistol = (g, o) => { if (!(o && o.kind === "flare")) return p0(g, o); flareGun(g, o); g.__place = gunPlace(g); };
      PROPS.flare_pistol = (g, o) => { const G = el("g", { transform: o && o.lying ? "translate(-5,-2.6)" : "" }, g); flareGun(G, o); };
    }

    // ================================================================ 6. cuff_wrist { chain: "cut" } and bandage_arm { upper: true }
    {
      const cw = BODY.cuff_wrist;
      if (cw) {
        const d0 = cw.draw;
        cw.draw = (o, J, a, st, F) => {
          if (a.chain !== "cut") return d0(o, J, a, st, F);
          const i = a.hand ?? 1, e = J.elbow[i], h = J.hand[i], p = lerpP(e, h, 0.82);
          const dx = h[0] - e[0], dy = h[1] - e[1], l = Math.hypot(dx, dy) || 1, ax = [dx / l, dy / l], nx = [-ax[1], ax[0]];
          const a1 = add(p, mul(nx, 1.9)), a2 = add(p, mul(nx, -1.9));
          let d = `M${P(a1)} Q${P(add(p, mul(ax, 1.6)))} ${P(a2)} Q${P(add(p, mul(ax, -1.6)))} ${P(a1)}`;
          // two short links hanging from the ring and the cut end of a third (an open hook)
          const l1 = add(p, [0.2, 2.6]), l2 = add(p, [0.5, 4.6]), l3 = add(p, [0.7, 6.3]);
          d += ` M${P(add(l1, [0, -0.95]))} a0.55,0.95 0 1,0 0.01,0 Z M${P(add(l2, [-0.9, 0]))} a0.9,0.55 0 1,0 0.01,0 Z M${P(add(l3, [-0.5, -0.6]))} C${P(add(l3, [-0.9, 0.4]))} ${P(add(l3, [0.6, 0.9]))} ${P(add(l3, [0.6, 0.1]))}`;
          o.ink.setAttribute("d", d); o.col.setAttribute("d", d);
        };
      }
      const ba = BODY.bandage_arm;
      if (ba) {
        const d0 = ba.draw;
        ba.draw = (o, J, a, st, F) => {
          if (!a.upper) return d0(o, J, a, st, F);
          const i = a.hand ?? 1, s = J.sh, e = J.elbow[i];
          o.b.setAttribute("d", `M${P(lerpP(s, e, 0.18))} L${P(lerpP(s, e, 0.62))}`); o.o.setAttribute("d", "");
        };
      }
    }

    // ================================================================ 7. riot_shield { color, window } — the black SWAT shield
    // { type: "riot_shield", color: "#1c1d20", window?: true (default with a colour: a small clear viewing window at eye level) } —
    // opaque, held UPRIGHT by its back handle whatever the forearm does (prop2 = hand 0, the left arm; the gun in hand 1); poses
    // shield_aim (arg = the gun's aim), shield_cover (crouched behind it, the gun held low), shield_walk (an arm layer for a walk).
    // Without `color` / `window` the old clear riot shield is unchanged.
    {
      const rs0 = PROPS.riot_shield;
      PROPS.riot_shield = (g, o) => {
        if (!(o && (o.color || o.window))) return rs0(g, o);
        const c = o.color || "#1c1d20";
        const G = el("g", {}, g);
        ink(G, "M-1,-36 L13,-34 L13,24 L-1,27 Z", c, 1.5);
        line(G, "M0.8,-33.4 L11.2,-31.8 L11.2,22.4 L0.8,24.8 Z", shadeOf(c, 2.6), 0.55, { opacity: 0.85 }); // the inner rim (reads on a dark plate)
        if (o.window !== false) {
          ink(G, "M1.6,-29.2 L10.6,-28 L10.6,-22.6 L1.6,-23.4 Z", "#cfe4ee", 0.8, { "fill-opacity": 0.7 });
          line(G, "M3,-27.8 L5.4,-27.5", "#ffffff", 0.7);
        }
        ink(G, "M-1,-1.6 L3,-1.6 L3,1.6 L-1,1.6 Z", "#2b2b2b", 0.6);
        g.__place = (J, st, pr) => { const i = (pr && pr.hand) ?? 1, h = J.hand[i]; g.setAttribute("transform", `translate(${P(h)}) rotate(${n2((pr && pr.rot) || 0)}) scale(${n2((pr && pr.scale) || 1)})`); return true; };
      };
      POSE.shield_aim = (arg) => ({ lean: 8, bob: 4, ht: 4, legs: [{ a: 16, k: 14 }, { a: -20, k: 6 }], arms: [{ ik: [16, -48], elbow: "down" }, { ik: [17, -86], elbow: "down" }], aim: arg ?? 0, grip2: false }); // the gun over the shield's top edge
      POSE.shield_cover = () => ({ lean: 16, bob: 14, ht: 10, legs: [{ a: 30, k: 40 }, { a: -24, k: 16 }], arms: [{ ik: [17, -52], elbow: "down" }, { ik: [8, -46], elbow: "down" }], aim: 40, grip2: false });
      POSE.shield_walk = () => ({ lean: 6, legs: [{ a: 8, k: 4 }, { a: -8, k: 2 }], arms: [{ ik: [15, -60], elbow: "down" }, { ik: [10, -62], elbow: "down" }], aim: 20, grip2: false });
    }

    // ================================================================ 8. small things: bolt_cutters, cold_crate, ship_label, tablet case
    // PROP bolt_cutters { color? (#c8322b handle grips), open?: true } — long-handled bolt cutters along the forearm (the fist on the
    // grips), short steel jaws at the far end (≈ 0.6 m). `open` = the handles spread, the jaws apart.
    PROPS.bolt_cutters = (g, o) => {
      const red = (o && o.color) || "#c8322b", op = o && o.open ? 1 : 0, sp = 1 + op * 2.2;
      const hd = `M${n2(-sp)},20 L-0.6,-4 M${n2(sp)},20 L0.6,-4`;
      line(g, hd, INK, 2.4); line(g, hd, "#7d8288", 1.2);
      line(g, "M-0.6,-4 L-0.9,3 M0.6,-4 L0.9,3", INK, 3); line(g, "M-0.6,-4 L-0.9,3 M0.6,-4 L0.9,3", red, 1.9);
      ink(g, `M${n2(-sp)},19.4 L${n2(sp)},19.4 L${n2(sp * 0.6 + 0.8)},23.4 L${n2(-sp * 0.6 - 0.8)},23.4 Z`, "#5d636b", 0.6);
      ink(g, `M${n2(-0.6 - op * 1.4)},23.2 L${n2(-0.3 - op * 1.8)},27.4 L0,24.6 Z M${n2(0.6 + op * 1.4)},23.2 L${n2(0.3 + op * 1.8)},27.4 L0,24.6 Z`, "#8e959b", 0.55);
    };
    // PROP cold_crate { color? (#f4f5f2 white), seal? (#1e7bff bright blue), broken?: true (the seal snapped: the tag split, a strap
    // end hanging), cracked?: true (a dark crack down one side), label?: false | "torn" (the white shipping label on the side; torn =
    // a pale patch where it was), stack?: n | [cols, rows] (free prop: a stack, origin = the floor under its middle), lid?: false } — the
    // insulated white cold-chain medicine crate (≈ 0.6 × 0.4 m): rounded white box, a lid seam with a bright blue strap seal and a round
    // blue seal tag on the front. Carried in BOTH hands (carry_front / carry_heavy: it sits level between the fists); free `prop` = on
    // its foot. No text.
    {
      const crate = (G, o, x, y) => {
        const c = o.color || "#f4f5f2", seal = o.seal || "#1e7bff", T = (d) => d.replace(/(-?\d+\.?\d*),(-?\d+\.?\d*)/g, (m0, a, b) => `${n2(+a + x)},${n2(+b + y)}`);
        ink(G, T("M-10,-12.4 C-10,-13 -9.6,-13.4 -9,-13.4 L9,-13.4 C9.6,-13.4 10,-13 10,-12.4 L10,-0.6 C10,0 9.6,0.4 9,0.4 L-9,0.4 C-9.6,0.4 -10,0 -10,-0.6 Z"), c, 0.95);
        el("path", { d: T("M-9.4,-1.6 L9.4,-1.6 L9.4,-0.4 L-9.4,-0.4 Z"), fill: shadeOf(c, 0.86) }, G);
        line(G, T("M-10,-10.2 L10,-10.2"), shadeOf(c, 0.7), 0.6); // the lid seam
        if (o.lid !== false) ink(G, T("M-8.6,-13.4 L-7.2,-14.6 L7.2,-14.6 L8.6,-13.4 Z"), shadeOf(c, 0.93), 0.6);
        // the blue strap over the lid seam + the round seal tag on the front
        if (!o.broken) { ink(G, T("M-1.1,-14.6 L1.1,-14.6 L1.1,-7.8 L-1.1,-7.8 Z"), seal, 0.5); ink(G, T("M-2,-8.6 C-2,-10 2,-10 2,-8.6 C2,-7.2 -2,-7.2 -2,-8.6 Z"), seal, 0.55); line(G, T("M-0.8,-9.2 L0.6,-9.4"), "#bcd8ff", 0.45); }
        else { ink(G, T("M-1.1,-14.6 L1.1,-14.6 L1.1,-11.2 L-1.1,-11.6 Z"), seal, 0.5); ink(G, T("M1.4,-9.6 C1,-10.6 3.4,-10.8 3.8,-9.6 C4.2,-8.2 2,-7.6 1.4,-9.6 Z"), seal, 0.5); ink(G, T("M-1.6,-8.4 L-0.4,-6.6 L-1.4,-4.2 L-2.4,-4.4 L-1.6,-6.4 Z"), seal, 0.5); }
        if (o.label !== false) {
          if (o.label === "torn") el("path", { d: T("M3.6,-6.6 L8.4,-6.6 L8.2,-2.8 L4.4,-2.6 L3.8,-3.6 Z"), fill: shadeOf(c, 0.9) }, G);
          else { ink(G, T("M3.4,-6.8 L8.6,-6.8 L8.6,-2.6 L3.4,-2.6 Z"), "#ffffff", 0.45); line(G, T("M4.2,-5.8 L4.2,-4 M4.8,-5.8 L4.8,-4 M5.6,-5.8 L5.6,-4 M6.1,-5.8 L6.1,-4 M6.9,-5.8 L6.9,-4 M7.6,-5.8 L7.6,-4"), "#2b2b2b", 0.35); line(G, T("M4.2,-3.3 L7.8,-3.3"), "#9aa0a6", 0.3); }
        }
        if (o.cracked) line(G, T("M-6.4,-10 L-5.6,-7.8 L-6.8,-5.6 L-5.8,-3.4 L-6.6,-1.2"), "#3a3d42", 0.6);
      };
      PROPS.cold_crate = (g, o) => {
        o = o || {};
        const free = o.type === "prop";
        if (free) {
          const st = o.stack, cols = Array.isArray(st) ? st[0] : 1, rows = Array.isArray(st) ? st[1] : st || 1;
          for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) crate(g, { ...o, lid: r === rows - 1 ? o.lid : false }, (k - (cols - 1) / 2) * 20.4, -r * 14);
          return;
        }
        const G = el("g", {}, g);
        crate(G, o, 0, 9);
        g.__place = (J, st, pr) => { const q = lerpP(J.hand[0], J.hand[1], 0.5); g.setAttribute("transform", `translate(${P(q)}) rotate(${n2((pr && pr.rot) || 0)}) scale(${n2((pr && pr.scale) || 1)})`); return true; };
      };
      // PROP ship_label { color? (#ffffff), torn?: true } — the white shipping label torn off a crate: a barcode block + three grey
      // address lines (no legible text: the words go on an insert / paper close-up), held up by its edge (upright).
      PROPS.ship_label = (g, o) => {
        const c = (o && o.color) || "#ffffff", torn = o && o.torn !== false;
        ink(g, torn ? "M-0.8,-9 L8.4,-9 L8.4,-1.4 L7.4,-0.6 L6.6,-1.6 L5.4,-0.4 L4.4,-1.4 L3,-0.4 L2,-1.4 L0.6,-0.6 L-0.8,-1.4 Z" : "M-0.8,-9 L8.4,-9 L8.4,-0.6 L-0.8,-0.6 Z", c, 0.6);
        line(g, "M0.4,-8 L0.4,-5.6 M1,-8 L1,-5.6 M1.8,-8 L1.8,-5.6 M2.3,-8 L2.3,-5.6 M3.1,-8 L3.1,-5.6 M3.9,-8 L3.9,-5.6 M4.4,-8 L4.4,-5.6 M5.2,-8 L5.2,-5.6", "#1d1e20", 0.38);
        line(g, "M0.4,-4.4 L7.2,-4.4 M0.4,-3.2 L6,-3.2 M0.4,-2 L6.8,-2", "#8e959b", 0.32);
      };
      PROP_UPRIGHT.add("ship_label");
      // tablet { case: "<colour>" } — a rugged black case round the tablet (the silver flight-bag tablet: color "#c9ced3", case
      // "#18191b"); without `case` unchanged.
      const t0 = PROPS.tablet;
      PROPS.tablet = (g, o) => {
        if (o && o.case) { ink(g, "M-2.6,0.4 L14,0.4 L14,-21 L-2.6,-21 Z", o.case, 0.9); el("path", { d: "M-2.2,-12 L-2.2,-8 M13.6,-12 L13.6,-8", stroke: shadeOf(o.case, 1.8), "stroke-width": 0.6 }, g); }
        t0(g, o);
      };
    }

    // ================================================================ 9. FACEWEAR gas_mask
    // { type: "gas_mask", color? (#2a2c30), filter? } — a black half-face respirator over the nose and mouth (the eyes stay free) with a
    // round filter canister at the front and a thin head strap (the talking mouth is hidden under it).
    FACEWEAR.gas_mask = {
      side: "M1.2,0.6 C5,0 9.6,0.8 11,2.6 C11.8,5.4 10.6,8.6 7.6,9.6 C4.6,10.2 2,9.2 0.8,7 C0.2,4.8 0.4,2.4 1.2,0.6 Z M9.6,6 C9.6,3.8 12.6,3.4 14.2,4.6 C15.8,6 15.4,9 13.4,9.6 C11.4,10.2 9.6,8.6 9.6,6 Z M1,2.2 L-9.6,-0.2 M0.8,6.6 L-9.2,4.4",
      front: "M-6.6,1 C-3,-0.6 3,-0.6 6.6,1 C7.4,5 4.6,9.4 0,9.6 C-4.6,9.4 -7.4,5 -6.6,1 Z M-3.2,7.4 C-3.2,5.2 3.2,5.2 3.2,7.4 C3.2,9.8 -3.2,9.8 -3.2,7.4 Z M-6.6,2 L-10.4,0.6 M6.6,2 L10.4,0.6",
      back: "M-10,0.6 C-4,2.6 4,2.6 10,0.6 M-9.6,4.6 C-4,6.2 4,6.2 9.6,4.6",
      fill: "#2a2c30", strokeW: 0.8,
    };
  }
  // ---- H2-E036 engine pass A END (rig)
  // ---- H2-E036 engine pass B (SWAT set pieces, 2026-11-15) — guide/cast-items.md "H2-E036 pass B props": new props only (braid_cut,
  // scissors, headset). Nothing old changes.
  {
    const ink = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const line = (g, d, col, w) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    // PROP braid_cut { color? (#1b1b1d black), band? (#c8322b: the hair tie at the cut end), len? (22), lying?: true } — a long plait cut
    // off at the top: held by the cut end it hangs straight down from the fist (the barber's chair, Day 43); `lying` = on the floor.
    PROPS.braid_cut = (g, o) => {
      o = o || {}; const c = o.color || "#1b1b1d", L = o.len ?? 22, G = el("g", o.lying ? { transform: "rotate(-90)" } : {}, g);
      let d = "M-1.6,0 "; const n = 6, seg = (L - 3) / n;
      for (let i = 0; i < n; i++) { const y0 = 1.5 + i * seg, y1 = y0 + seg, w = 2.1 - i * 0.18; d += `C${n2(-w - 0.6)},${n2(y0 + seg * 0.3)} ${n2(-w - 0.6)},${n2(y0 + seg * 0.7)} ${n2(-w * 0.5)},${n2(y1)} `; }
      d += `L0,${n2(L + 2.4)} L${n2(0.5)},${n2(L - 0.2)} `;
      for (let i = n - 1; i >= 0; i--) { const y0 = 1.5 + i * seg, w = 2.1 - i * 0.18; d += `C${n2(w + 0.6)},${n2(y0 + seg * 0.7)} ${n2(w + 0.6)},${n2(y0 + seg * 0.3)} ${n2(i ? w * 0.5 : 1.6)},${n2(y0)} `; }
      d += "Z"; ink(G, d, c, 0.7);
      let ch = ""; for (let i = 1; i < n; i++) { const y = 1.5 + i * seg; ch += `M-1.2,${n2(y - 0.8)} L0,${n2(y)} L1.2,${n2(y - 0.8)} `; }
      line(G, ch, shadeOf(c, 2.6), 0.4);
      ink(G, "M-1.8,-0.6 L1.8,-0.6 L1.8,1.6 L-1.8,1.6 Z", o.band || "#c8322b", 0.5); // the tie at the cut end
      line(G, "M-1.4,-0.6 L-1.8,-1.8 M-0.4,-0.6 L-0.5,-2.1 M0.6,-0.6 L0.8,-2 M1.5,-0.6 L1.9,-1.7", c, 0.6); // the cut bristles
    };
    // PROP scissors { color? (#c9ced3 steel), handles? (#1b1b1d), open?: 0..1 (the blades apart), lying?: true } — barber's scissors held
    // by the finger rings, blades pointing up out of the fist.
    PROPS.scissors = (g, o) => {
      o = o || {}; const op = Math.max(0, Math.min(1, +o.open || 0)), a = 4 + op * 16, G = el("g", o.lying ? { transform: "rotate(90)" } : {}, g);
      for (const sd of [-1, 1]) {
        const B = el("g", { transform: `rotate(${n2(sd * a / 2)})` }, G);
        ink(B, `M${n2(sd * 0.2)},-1 L${n2(sd * 1.1)},-1 L${n2(sd * 0.3)},-12.5 L${n2(sd * 0.05)},-12 Z`, o.color || "#c9ced3", 0.5);
        ink(B, `M${n2(sd * 1.4)},2.6 m-1.3,0 a1.3,1.3 0 1,0 2.6,0 a1.3,1.3 0 1,0 -2.6,0 M${n2(sd * 0.4)},-0.6 L${n2(sd * 1.2)},1.4`, "none", 0.9, { stroke: o.handles || "#1b1b1d" });
      }
      el("circle", { cx: 0, cy: -1, r: 0.45, fill: "#6d7378" }, G);
    };
    PROP_UPRIGHT.add("scissors");
    // PROP headset { color? (#1d1e20), lying?: true (default as a free prop: on the road, the boom mic bent out) } — a radio headset:
    // the band, one ear cup with its pad, the boom mic and a short coiled cord end (Hale's, left on the road, Day 60).
    PROPS.headset = (g, o) => {
      o = o || {}; const c = o.color || "#1d1e20";
      line(g, "M-6.2,-0.6 C-6,-7.4 4.6,-8 5.6,-1.6", INK, 2.2); line(g, "M-6.2,-0.6 C-6,-7.4 4.6,-8 5.6,-1.6", "#3a3d41", 1.1);
      ink(g, "M3.2,-2.6 C3.2,-4.4 7.8,-4.4 7.8,-2.6 L7.8,0.6 C7.8,2.4 3.2,2.4 3.2,0.6 Z", c, 0.7);
      ink(g, "M-8.2,-2 C-8.2,-3.2 -4.4,-3.2 -4.4,-2 L-4.4,0.4 C-4.4,1.6 -8.2,1.6 -8.2,0.4 Z", "#4a4e53", 0.6);
      line(g, "M5.4,0.8 C2.4,2.8 -0.6,2.6 -2.6,1.2", INK, 0.9); ink(g, "M-3.8,0.4 L-2,0.4 L-2,2 L-3.8,2 Z", c, 0.5); // the boom + mic
      line(g, "M7.8,-0.4 C9.4,0.4 9.6,1.6 10.8,1.4 C11.8,1.2 11.6,2.6 12.8,2.6", "#2a2c2f", 0.7); // the cord end
    };
  }
  // ---- H2-E036 engine pass B END (rig)
  // ---- H2-E036 engine pass M14 (melee: halligan / long-bar blows + kicks, 2026-11-18) — guide/fight-variety.md "Motion 14",
  // guide/fight-matrix.md "Motion 14". Additive: new pose names only; the matrix offers them ONLY at motion 14 (h2/cast.json
  // `motion: 14`, or a shot's `stage.motion: 14` — stage.js sets MATRIX._shot14 while it mounts that shot). Below 14 every
  // candidates / pickBlow / blowKind answer is exactly the old one.
  if (H2_MATRIX) {
    const M = H2_MATRIX;
    const M14on = () => { const c = typeof window !== "undefined" && window.H2_DATA && window.H2_DATA.cast; return !!((c && c.motion >= 14) || M._shot14); };
    // hand 0 ON the shaft `along` units from the fist (+ toward the head end, − toward the claw), computed from hand 1's arm
    const grip0 = (P, along, elbow) => {
      const J = joints({ ...P, arms: [{ a: 0, e: 0 }, P.arms[1]] }), h = J.hand[1], e = J.elbow[1], l = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1;
      return { ...P, arms: [{ ik: [h[0] + ((h[0] - e[0]) / l) * along, h[1] + ((h[1] - e[1]) / l) * along], elbow: elbow || "down" }, P.arms[1]] };
    };
    const once = (f) => { let c = null; return () => { if (!c) c = f(); return JSON.parse(JSON.stringify(c)); }; };
    // side view facing right, the bar on along hand 1's forearm (its head 31–36 past the fist: the pick points DOWN when the bar
    // points forward, so every level blow drops the pick / adze onto the head). Striking points (len 34, attacker units): hook
    // [69, −79] · overhead [66, −80] · rise [52, −91] · return [60, −75] · spike_down [68, −38] · pick_up [48, −114] · haft (the fist) [26, −78]
    const HP = {
      // 1. HOOK (side): one hand, cocked high behind the head, swung flat into the temple; the off arm flung back, the rear heel turning
      hal_hook_wind: () => ({ lean: -12, bob: 4, ht: -6, legs: [{ ik: [20, 0] }, { ik: [-22, 0] }], arms: [{ a: 70, e: 50 }, { a: 150, e: 105 }] }),
      hal_hook: () => ({ lean: 16, bob: 6, ht: 6, legs: [{ ik: [27, 0] }, { ik: [-14, -6], bend: "fwd" }], arms: [{ a: -40, e: 30 }, { a: 100, e: 2 }] }),
      // 2. OVERHEAD (down): both fists on the shaft, raised straight back over the head, brought down so the pick drops onto the crown
      hal_overhead_wind: once(() => grip0({ lean: -10, bob: 2, ht: -10, legs: [{ ik: [18, 0] }, { ik: [-22, 0] }], arms: [null, { a: 172, e: 36 }] }, -8, "up")),
      hal_overhead: once(() => grip0({ lean: 18, bob: 8, ht: 10, legs: [{ ik: [28, 0] }, { ik: [-26, 0] }], arms: [null, { a: 140, e: -44 }] }, -8, "down")),
      // 3. RISE (up): the hook brought up from low behind the hip under the chin, the body rising onto the rear toes
      hal_rise_wind: () => ({ lean: 22, bob: 14, ht: 12, legs: [{ ik: [22, 0] }, { ik: [-22, 0] }], arms: [{ a: 50, e: 60 }, { a: -40, e: -20 }] }),
      hal_rise: () => ({ lean: -4, bob: 0, ht: -8, legs: [{ ik: [24, 0] }, { ik: [-16, -5], bend: "fwd" }], arms: [{ a: -30, e: 40 }, { a: 62, e: 60 }] }),
      // 4. RETURN (back): the backhand that chains off a forehand — its wind-up IS a forehand's follow-through (the bar low across the
      // body), whipped back out with the chest opened, the off arm thrown back
      hal_return_wind: () => ({ lean: 26, bob: 10, ht: 8, legs: [{ ik: [26, 0] }, { ik: [-20, 0] }], arms: [{ a: 20, e: 30 }, { a: 10, e: -60 }] }),
      hal_return: () => ({ lean: -6, bob: 4, ht: -4, legs: [{ ik: [22, 0] }, { ik: [-24, 0] }], arms: [{ a: -60, e: 20 }, { a: 102, e: -8 }] }),
      // 5. SPIKE DOWN (down, a head BELOW: a stair below, crouching, kneeling): both fists drive the pick steeply down (wind = overhead)
      hal_spike_down: once(() => grip0({ lean: 26, bob: 6, ht: 18, legs: [{ ik: [24, 0] }, { ik: [-24, 0] }], arms: [null, { a: 86, e: -28 }] }, -8, "down")),
      // 6. PICK UP (up, a head a stair ABOVE): one hand, from low, the pick hooked up over the head
      hal_pick_wind: () => ({ lean: 4, bob: 8, ht: 2, legs: [{ ik: [22, 0] }, { ik: [-22, 0] }], arms: [{ a: 50, e: 70 }, { a: -20, e: 40 }] }),
      hal_pick_up: () => ({ lean: 2, bob: 0, ht: -14, legs: [{ ik: [26, 0] }, { ik: [-20, -3], bend: "fwd" }], arms: [{ a: 20, e: 40 }, { a: 140, e: -12 }] }),
      // 7. HAFT (thrust, CLOSE): the bar upright in both fists, the shaft driven into the face of one too close to swing at — its
      // striking point is the fist (reachTip 2): the auto pick offers it only when the head is < 46 units away
      hal_haft_wind: once(() => grip0({ lean: -8, bob: 4, ht: -4, legs: [{ ik: [18, 0] }, { ik: [-22, 0] }], arms: [null, { a: 30, e: 140 }], reachTip: 2 }, 13, "down")),
      hal_haft: once(() => grip0({ lean: 18, bob: 6, ht: 6, legs: [{ ik: [28, 0] }, { ik: [-24, 0] }], arms: [null, { a: 78, e: 92 }], reachTip: 2 }, 13, "down")),
    };
    // kicks with a bar in hand 1 (motion 14): the kick's legs, the bar arm cocked high (raised for the head blow that follows), the
    // off arm out for balance — stage.js swaps a kick for its hk_* twin when its kicker holds a long bar
    const KICK = ["front_kick_load", "front_kick", "push_kick", "side_kick_load", "side_kick", "back_kick_load", "back_kick"];
    for (const k of KICK) if (POSE[k]) HP["hk_" + k] = () => { const P = POSE[k](), back = /^back/.test(k); return { ...P, arms: [{ a: back ? 40 : 64, e: back ? 70 : 50 }, { a: back ? 120 : 150, e: back ? 60 : 40 }] }; };
    for (const k in HP) { if (POSE[k]) throw new Error("H2 rig: motion-14 pose name taken: " + k); POSE[k] = HP[k]; }
    // [pose, wind, kind, close?] — the bar family's extra head blows at motion 14 (a long bar: len ≥ 30 — halligan, pry bar, steel bar, axe)
    const HAL = [["hal_hook", "hal_hook_wind", "side"], ["hal_overhead", "hal_overhead_wind", "down"], ["hal_rise", "hal_rise_wind", "up"], ["hal_return", "hal_return_wind", "back"],
      ["hal_spike_down", "hal_overhead_wind", "down"], ["hal_pick_up", "hal_pick_wind", "up"], ["hal_haft", "hal_haft_wind", "thrust", 1]];
    const K14 = {}; for (const [pz, , k] of HAL) { K14[pz] = k; if (!M.FAMILY_OF[pz]) M.FAMILY_OF[pz] = "bar"; }
    const longBar = (fam, len) => fam === "bar" && len != null && len >= 30;
    const cand0 = M.candidates, pick0 = M.pickBlow, kind0 = M.blowKind;
    // + the HAL blows within `tol` of the head (the close haft only with o.close: the auto pick sets it for a head < 46 units away)
    M.candidates = (fam, headY, tol = 13, len, o) => {
      const L = cand0(fam, headY, tol, len);
      if (!M14on() || !longBar(fam, len)) return L;
      for (const [pz, w, k, close] of HAL) { if (close && !(o && o.close)) continue; const sp = M.strikePoint(pz, "bar", len), d = Math.abs(sp[1] - headY); if (d <= tol) L.push({ pose: pz, wind: w, kind: k, sp, d, ...(close ? { close: true } : {}) }); }
      return L;
    };
    // the high / low ends of the family: pick_up (a head a stair above) and spike_down (one below) when nearer than the old blows
    M.pickBlow = (type, headY, o = {}) => {
      const b = pick0(type, headY, o), W = type ? M.WEAPON[type] : null;
      if (!b || !M14on() || o.lying || !W || !longBar(W.fam, W.len)) return b;
      let best = b;
      for (const [pz, w] of [["hal_pick_up", "hal_pick_wind"], ["hal_spike_down", "hal_overhead_wind"]]) { const sp = M.strikePoint(pz, "bar", W.len), d = Math.abs(sp[1] - headY); if (d < best.off) best = { ...b, pose: pz, wind: w, sp, off: d }; }
      return best;
    };
    M.blowKind = (pose) => K14[String(pose || "").split("~")[0]] || kind0(pose);
    // stage.js: the kicker's twin with the bar cocked (null = keep the pose)
    const kickBar = (pose) => (typeof pose === "string" && KICK.includes(pose) && POSE["hk_" + pose] ? "hk_" + pose : null);
    M.M14 = { on: M14on, HAL, KICK, kickBar, longBar };
  }
  // ---- H2-E036 engine pass M14 END (rig)
  // ---- H2-E037 engine pass A (electrician items, 2026-11-17) — guide/cast-items.md "H2-E037 items". Additive: a new `look` on an
  // existing prop and new names only (nothing drawn before changes).
  {
    // PROP halligan { look: "bender" } — the electrician's CONDUIT BENDER: a metre-long steel pipe handle (rubber grip cap at the butt)
    // with a curved cast-iron SHOE at the far end (a crescent along the bend + a hook lip at its tip, a short heel behind the shaft).
    // Same frame, same reach as the halligan (fight matrix bar family, len 34, every motion-14 long-bar blow): only the drawing differs.
    const ink = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const line = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    const fpath = (g, d, fill, sw, extra) => el("path", { d, fill, stroke: sw ? INK : "none", "stroke-width": sw ?? 0.8, "stroke-linejoin": "round", ...(extra || {}) }, g);
    const halC = PROPS.halligan;
    const benderDraw = (g, o) => {
      const c = (o && o.color) || "#8e959b", iron = (o && o.shoe) || "#4d5359", G = o && o.lying ? el("g", { transform: "translate(-12,-1.6) rotate(-90)" }, g) : g;
      const shaft = "M0,-9.4 L0,30.4";
      line(G, shaft, INK, 3.4); line(G, shaft, c, 1.9);
      line(G, "M0.45,-6 L0.45,28.6", "#cfd5da", 0.45); // shine
      ink(G, "M-1.9,-11.2 L1.9,-11.2 L1.9,-7.2 L-1.9,-7.2 Z", "#24272b", 0.7); // the rubber grip cap at the butt
      ink(G, "M-1.7,26.6 L1.7,26.6 L1.7,30.2 L-1.7,30.2 Z", shadeOf(iron, 0.8), 0.7); // the shoe's socket on the pipe
      ink(G, "M-1.6,27.4 C5.6,27.2 11,30.6 11.8,37.2 L8.8,37.8 C8.2,33.4 4.2,30.6 -1.6,30.6 Z", iron, 0.8); // the curved shoe
      ink(G, "M8.8,37.8 L11.8,37.2 L11.6,40 L9.4,39.6 Z", iron, 0.7); // the hook lip at the shoe's tip
      ink(G, "M-1.6,27.4 L-4.8,28.8 L-4.4,31.2 L-1.6,30.6 Z", iron, 0.7); // the heel
      line(G, "M1.4,28.6 C5.6,28.8 9.4,31.4 10.4,36", "#8c949b", 0.45); // the groove
    };
    PROPS.halligan = (g, o) => (o && o.look === "bender" ? benderDraw(g, o) : halC(g, o));
    // PROP padlock { color? } — the body colour (default brass, unchanged): Hollis's red lockout padlock = { type: "padlock", color: "#c8302a" }
    const padC = PROPS.padlock;
    PROPS.padlock = (g, o) => {
      const r = padC(g, o);
      if (o && o.color) { const body = g.querySelector && g.querySelector("rect"); if (body) body.setAttribute("fill", o.color); const sh = g.lastChild; if (sh && sh.getAttribute && sh.getAttribute("stroke") === "#f3d27a") sh.setAttribute("stroke", shadeOf(o.color, 1.35)); }
      return r;
    };

    // HEADWEAR cowboy_hat { color? (#7a5230) } — the stunt-show cowboy hat: a creased crown and a wide brim curled up at both sides.
    // One solid colour, no band (look rule 5.9). Nonzero fill so the crown over the brim stays solid.
    HEADWEAR.cowboy_hat = {
      fill: "#7a5230", fillRule: "nonzero",
      side: "M-7.6,-8.6 C-8.2,-14.6 -4.2,-17.8 0.4,-16.4 C4.2,-17.8 8.4,-15 7.8,-8.6 Z M-15.4,-10.6 C-13,-8.2 -8,-7.8 0,-8 C8,-7.8 13,-8.2 15.4,-10.6 C14,-6.6 8,-6 0,-6.2 C-8,-6 -14,-6.6 -15.4,-10.6 Z",
      front: "M-7.4,-8.4 C-8,-14 -6,-17.2 -2.4,-17.2 L0,-15.8 L2.4,-17.2 C6,-17.2 8,-14 7.4,-8.4 Z M-16,-11.6 C-13.6,-7.8 -8,-7.2 0,-7.2 C8,-7.2 13.6,-7.8 16,-11.6 C15.6,-6.6 9,-4.8 0,-4.8 C-9,-4.8 -15.6,-6.6 -16,-11.6 Z",
      back: "M-7.4,-8.4 C-8,-14 -6,-17.2 -2.4,-17.2 L0,-15.8 L2.4,-17.2 C6,-17.2 8,-14 7.4,-8.4 Z M-16,-11.6 C-13.6,-7.8 -8,-7.2 0,-7.2 C8,-7.2 13.6,-7.8 16,-11.6 C15.6,-6.6 9,-4.8 0,-4.8 C-9,-4.8 -15.6,-6.6 -16,-11.6 Z",
    };

    // ---- MASCOT LUMO (the firefly): HEADWEAR firefly_head + PROP firefly_head. The suit = BODY fox_suit { color: "#4c8c3c",
    // bib: "#f2d23c" } (green body, yellow chest point, the tail's tip yellow = the glowing tail). Colours: yellow #f2d23c, dark #1b1b1d.
    const FF = { y: "#f2d23c", d: "#1b1b1d", w: "#ffffff" };
    // a fuzzy (scalloped) circle: n bumps round radius r
    const fuzz = (cx, cy, r, n) => {
      let d = "";
      for (let k = 0; k <= n; k++) {
        const a = (k / n) * Math.PI * 2, p = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
        if (k === 0) { d = `M${n2(p[0])},${n2(p[1])}`; continue; }
        const am = ((k - 0.5) / n) * Math.PI * 2, q = [cx + (r + 1.7) * Math.cos(am), cy + (r + 1.7) * Math.sin(am)];
        d += ` Q${n2(q[0])},${n2(q[1])} ${n2(p[0])},${n2(p[1])}`;
      }
      return d + " Z";
    };
    const BALL = fuzz(0, -3, 14.2, 22);
    // parts per view: [d, fill key, strokeW]
    const FFHEAD = {
      side: [
        [BALL, "y", 1.3],
        ["M-2,-16.4 C-3,-21 -5.4,-25 -8.6,-27.6", "none", 1.1], [ell(-9.2, -28.2, 2.3, 2.3), "y", 0.9],
        ["M3,-16.6 C3.4,-21.2 2.6,-25.4 0.8,-28.8", "none", 1.1], [ell(0.6, -29.6, 2.3, 2.3), "y", 0.9],
        [ell(7.4, -4, 3.2, 4.6), "d", 0.6], [ell(8.4, -5.6, 0.9, 1.2), "w", 0],
        ["M8.4,4.4 Q10.6,6.2 12.6,4.2", "none", 0.85],
      ],
      front: [
        [BALL, "y", 1.3],
        ["M-3.4,-16.4 C-5.4,-20.6 -7.6,-24 -10.4,-26.4", "none", 1.1], [ell(-11, -27, 2.3, 2.3), "y", 0.9],
        ["M3.4,-16.4 C5.4,-20.6 7.6,-24 10.4,-26.4", "none", 1.1], [ell(11, -27, 2.3, 2.3), "y", 0.9],
        [ell(-5.2, -3.6, 3.4, 4.8) + " " + ell(5.2, -3.6, 3.4, 4.8), "d", 0.6], [ell(-4.2, -5.4, 0.95, 1.25) + " " + ell(6.2, -5.4, 0.95, 1.25), "w", 0],
        ["M-4.4,4.6 Q0,8.4 4.4,4.6", "none", 0.85],
      ],
      back: [
        [BALL, "y", 1.3],
        ["M-3.4,-16.4 C-5.4,-20.6 -7.6,-24 -10.4,-26.4", "none", 1.1], [ell(-11, -27, 2.3, 2.3), "y", 0.9],
        ["M3.4,-16.4 C5.4,-20.6 7.6,-24 10.4,-26.4", "none", 1.1], [ell(11, -27, 2.3, 2.3), "y", 0.9],
      ],
    };
    const ffCol = (k, o) => (k === "y" ? (o && o.color) || FF.y : k === "d" ? FF.d : k === "w" ? FF.w : "none");
    const ffEls = (g) => Array.from({ length: 8 }, () => el("path", { stroke: INK, "stroke-linejoin": "round", "stroke-linecap": "round" }, g));
    const ffDraw = (els, view, o) => { const parts = FFHEAD[view] || FFHEAD.side; els.forEach((e, i) => { const p = parts[i]; if (!p) { e.setAttribute("d", ""); return; } e.setAttribute("d", p[0]); e.setAttribute("fill", ffCol(p[1], o)); e.setAttribute("stroke-width", p[2]); e.setAttribute("stroke", p[2] ? INK : "none"); }); };
    // HEADWEAR firefly_head { color? } — worn over the whole stick head (the dot face hidden); details per view from the init hook.
    HEADWEAR.firefly_head = { fill: FF.y, side: BALL, front: BALL, back: BALL };
    HEADWEAR.firefly_head.init = (F, w, i) => {
      const g = el("g", {}); const ref = F.wear[i]; if (ref && ref.nextSibling) F.head.insertBefore(g, ref.nextSibling); else F.head.appendChild(g);
      const els = ffEls(g); let last = null, lh = "";
      (F.hooks ||= []).push((view) => { if ((F.lieHat || "") !== lh) { lh = F.lieHat || ""; if (lh) g.setAttribute("transform", lh); else g.removeAttribute("transform"); } if (view === last) return; last = view; ffDraw(els, view, w); els[0].setAttribute("d", ""); });
    };
    // PROP firefly_head { color?, lying?, sit?, float?, worn?, rope? } — the costume head as a thing.
    //   held (default): in both hands in front of the chest (pose hold_head_big; origin = hand 1).
    //   sit: true — standing upright on a shelf / the floor, face forward (origin = its bottom): the costume-tunnel shelves (other mascot
    //     heads = the same with another `color`).
    //   lying: true — tipped on its side on the floor (origin = the floor).
    //   float: true — bobbing in water, face up to the sky, the lower third under a dark water line (origin = the water line); rope: true
    //     adds a short cord from its top to the left (tied to a boat rail: put the prop's origin next to the rail).
    //   worn: true — drawn ON the wearer's head (as fox_head worn).
    PROPS.firefly_head = (g, o) => {
      o = o || {};
      if (o.sit) { const k = el("g", { transform: "translate(0,-12.6) scale(0.82)" }, g); el("ellipse", { cx: 0, cy: 12.8, rx: 11, ry: 1.6, fill: "#000", opacity: 0.18 }, g); ffDraw(ffEls(k), "front", o); return; }
      if (o.lying) { const k = el("g", { transform: "translate(0,-12.4) rotate(-78) scale(0.9)" }, g); el("ellipse", { cx: 0, cy: 0, rx: 15, ry: 1.8, fill: "#000", opacity: 0.2 }, g); ffDraw(ffEls(k), "side", o); return; }
      if (o.float) {
        const k = el("g", { transform: "translate(0,-6) rotate(-62) scale(0.86)" }, g); ffDraw(ffEls(k), "front", o);
        // the water over its lower part: `water` = its colour (match the plate's water), `water: false` = only the ripple line
        // (the head's lower part then needs an occluder / the plate's own water in front)
        if (o.water !== false) fpath(g, "M-16,0.4 C-10,-1.4 -4,1.6 2,0 C8,-1.6 12,1.2 17,0 L17,7 L-16,7 Z", o.water || "#2c4656", 0, o.waterOpacity != null ? { "fill-opacity": o.waterOpacity } : undefined);
        line(g, "M-14,0.2 C-9,-1.2 -4,1.4 2,-0.2 C7,-1.4 11,1 15.6,-0.2", "#9fc0cf", 0.6);
        if (o.rope) line(g, "M-4,-16 C-10,-20 -16,-19 -22,-15", "#cfc6ae", 0.9);
        return;
      }
      const hand = el("g", {}, g), hk = el("g", { transform: "translate(3,-5) scale(0.9)" }, hand); ffDraw(ffEls(hk), "side", o);
      const fig = g.parentNode && g.parentNode.parentNode; let front = null, fe = null, fview = null;
      if (fig) { front = el("g", {}); const head = g.parentNode.nextSibling; fig.insertBefore(front, head && head.nextSibling ? head.nextSibling : null); fe = ffEls(front); g.__front = front; }
      g.__place = (J, st, pr) => {
        const cur = pr || o, i = cur.hand ?? 1, h = J.hand[i];
        if (cur.worn && front) {
          hand.setAttribute("opacity", 0); front.setAttribute("opacity", 1);
          if (J.view !== fview) { fview = J.view; ffDraw(fe, J.view || "side", o); }
          front.setAttribute("transform", `translate(${P(J.head.c)}) rotate(${n2(J.head.ang)})`);
        } else { hand.setAttribute("opacity", 1); if (front) front.setAttribute("opacity", 0); }
        g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(cur.rot || 0)}) scale(${n2(cur.scale || 1)})`);
        return true;
      };
    };
  }
  // ---- H2-E037 engine pass A END (rig)
  // ---- H2-E020 engine pass A (Morrow Park robotics factory items, 2026-11-18) — guide/cast-items.md "H2-E020 Morrow Park items".
  // Additive only: two `look` options on PROPS.halligan (`fence_post`, `torque_wrench`) + BODY/PROP `teach_pendant` + PROP `multimeter`.
  {
    const ink = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const line = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    const halPrev = PROPS.halligan;
    // PROP halligan { look: "fence_post" } — the intern's 1 m square extruded aluminium profile post from a robot cell fence,
    // grooved along its faces with a wrenched base bracket tab at the far end (bar family, len 34, motion-14 long-bar blows).
    const fencePostDraw = (g, o) => {
      const c = (o && o.color) || "#ced5dc", slot = shadeOf(c, 0.58), G = o && o.lying ? el("g", { transform: "translate(-12,-1.8) rotate(-90)" }, g) : g;
      ink(G, "M-1.85,-10.2 L1.85,-10.2 L1.85,34.2 L-1.85,34.2 Z", c, 0.85); // square extruded aluminium bar
      line(G, "M-0.95,-9.6 L-0.95,33.6", "#eef2f6", 0.5); // edge highlight
      line(G, "M0.35,-9.6 L0.35,33.6", slot, 0.65); // T-slot groove down the face
      ink(G, "M-2.05,-10.8 L2.05,-10.8 L2.05,-9.4 L-2.05,-9.4 Z", "#2a2d32", 0.65); // black plastic end cap at the butt
      ink(G, "M-2.2,32.6 L3.6,32.6 L3.2,34.6 L-2.2,34.6 Z", shadeOf(c, 0.82), 0.75); // sheared base bracket lug at the striking end
    };
    // PROP halligan { look: "torque_wrench" } — Juno's long steel torque wrench with a black knurled grip, silver micrometer collar,
    // steel shaft and teardrop ratchet head with a square drive lug (bar family, len 34, motion-14 long-bar blows).
    const torqueWrenchDraw = (g, o) => {
      const c = (o && o.color) || "#bcc4cc", head = "#6c747c", grip = "#1e2126", G = o && o.lying ? el("g", { transform: "translate(-12,-1.6) rotate(-90)" }, g) : g;
      const shaft = "M-1.6,-1.6 L0,-1.6 M0,-1.6 L0,29.6";
      line(G, "M0,-1.6 L0,29.6", INK, 3.2); line(G, "M0,-1.6 L0,29.6", c, 1.8);
      line(G, "M0.4,-1 L0.4,28.8", "#e8edf2", 0.45);
      ink(G, "M-1.8,-11.2 L1.8,-11.2 L1.8,-2.2 L-1.8,-2.2 Z", grip, 0.8); // black knurled handle
      line(G, "M-1.1,-9.6 L1.1,-9.6 M-1.1,-7.6 L1.1,-7.6 M-1.1,-5.6 L1.1,-5.6 M-1.1,-3.8 L1.1,-3.8", "#484e56", 0.45);
      ink(G, "M-2.0,-2.2 L2.0,-2.2 L2.0,-0.4 L-2.0,-0.4 Z", "#dde3e8", 0.65); // micrometer lock collar
      ink(G, "M-2.3,29.2 C-2.6,32.8 -1.5,34.8 0,34.8 C1.5,34.8 2.6,32.8 2.3,29.2 Z", head, 0.85); // teardrop ratchet head
      ink(G, "M2.1,30.8 L4.1,30.8 L4.1,33.1 L2.1,33.1 Z", "#23262b", 0.65); // 1/2-inch square drive lug
      el("circle", { cx: 0, cy: 32.1, r: 0.9, fill: "#3b4046", stroke: INK, "stroke-width": 0.45 }, G);
    };
    PROPS.halligan = (g, o) => (o && o.look === "fence_post" ? fencePostDraw(g, o) : o && o.look === "torque_wrench" ? torqueWrenchDraw(g, o) : halPrev(g, o));

    // BODY teach_pendant { color? (#8f969e), cord? (#282b30), lit?: true } — Ansel's grey handheld robot teach pendant on a neck strap,
    // with a glowing pale-cyan screen and a bright red emergency stop button; hidden while a teach_pendant prop is held.
    BODY.teach_pendant = {
      over: true,
      make: (F, a, g) => ({
        cord: el("path", { fill: "none", stroke: a.cord || "#282b30", "stroke-width": 0.95, "stroke-linecap": "round", "stroke-linejoin": "round" }, g),
        box: el("path", { fill: a.color || "#8f969e", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g),
        scr: el("path", { fill: a.lit === false ? "#2b333a" : "#8ee0f5", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g),
        stop: el("circle", { r: 1.05, fill: "#db2c24", stroke: INK, "stroke-width": 0.5 }, g),
      }),
      draw: (o, J, a, st, F) => {
        const held = F && ((F.prop && F.prop.type === "teach_pendant") || (F.prop2 && F.prop2.type === "teach_pendant"));
        const n = J.neck, u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        if (J.view === "back" || held) {
          o.cord.setAttribute("d", held && J.view !== "back" ? "" : `M${P(add(n, [-4, 0.4]))} Q${P(add(n, [0, -1.6]))} ${P(add(n, [4, 0.4]))}`);
          o.box.setAttribute("d", ""); o.scr.setAttribute("d", ""); o.stop.setAttribute("opacity", 0);
          return;
        }
        o.stop.setAttribute("opacity", 1);
        const tip = add(add(J.sh, mul(u, -10.2)), mul(perp, side ? 5.8 : 0.4));
        let ang = 0;
        if (st && st.sec) ang = Math.max(-22, Math.min(22, side ? 0.8 * ((st.sec.s || 0) + 1.1 * (st.sec.b || 0)) : 0.55 * (st.sec.w || 0)));
        const r = ang * (Math.PI / 180), R = (q) => add(tip, [q[0] * Math.cos(r) - q[1] * Math.sin(r), q[0] * Math.sin(r) + q[1] * Math.cos(r)]);
        const poly = (pts) => `M${pts.map((q) => P(R(q))).join(" L")} Z`;
        o.cord.setAttribute("d", `M${P(add(n, mul(perp, side ? -1.6 : -3.6)))} L${P(tip)} L${P(add(n, mul(perp, side ? 2.8 : 3.6)))}`);
        o.box.setAttribute("d", poly(side ? [[-1.6, 0.8], [2.2, 0.8], [2.2, 7.6], [-1.6, 7.6]] : [[-3.4, 0.8], [3.4, 0.8], [3.4, 7.8], [-3.4, 7.8]]));
        o.scr.setAttribute("d", poly(side ? [[-0.8, 2.0], [1.5, 2.0], [1.5, 5.2], [-0.8, 5.2]] : [[-2.3, 2.1], [2.3, 2.1], [2.3, 5.3], [-2.3, 5.3]]));
        const sp = R(side ? [1.7, 1.1] : [2.7, 1.1]);
        o.stop.setAttribute("cx", n2(sp[0])); o.stop.setAttribute("cy", n2(sp[1]));
      },
    };
    // PROP teach_pendant { color? (#8f969e), lit?: true, lying?: true } — the handheld robot controller held up (screen + red stop button).
    PROP_UPRIGHT.add("teach_pendant");
    PROPS.teach_pendant = (g, o) => {
      const c = (o && o.color) || "#8f969e", scr = o && o.lit === false ? "#2b333a" : "#8ee0f5";
      const G = o && o.lying ? el("g", { transform: "translate(0,-1.8) scale(1,0.58)" }, g) : el("g", { transform: "translate(0,-3.8)" }, g);
      ink(G, "M-4.2,-5.4 L4.2,-5.4 L4.6,4.8 L-4.6,4.8 Z", "#3d4249", 0.75); // side rubber bumpers
      ink(G, "M-3.4,-5.2 L3.4,-5.2 L3.6,4.6 L-3.6,4.6 Z", c, 0.75); // grey housing
      ink(G, "M-2.5,-3.8 L2.5,-3.8 L2.5,0.4 L-2.5,0.4 Z", scr, 0.55); // cyan screen
      line(G, "M-1.7,2.0 L1.7,2.0 M-1.7,3.3 L1.7,3.3", "#43484f", 0.65); // keypad rows
      el("circle", { cx: 3.1, cy: -5.2, r: 1.35, fill: "#db2c24", stroke: INK, "stroke-width": 0.6 }, G); // big red E-stop button
      if (!(o && o.lying)) line(G, "M0,4.8 C0.4,7.8 -1.4,9.6 -0.2,12.2", "#23262b", 0.9); // cable tail
    };
    // PROP multimeter { color? (#f2c424), battery_out?: true, lying?: true } — Juno's small yellow pocket multimeter (Day 55).
    PROP_UPRIGHT.add("multimeter");
    PROPS.multimeter = (g, o) => {
      const c = (o && o.color) || "#f2c424";
      const G = o && o.lying ? el("g", { transform: "translate(0,-1.4) scale(1,0.6)" }, g) : el("g", { transform: "translate(0,-3.2)" }, g);
      ink(G, "M-2.8,-4.4 L2.8,-4.4 L2.8,4.2 L-2.8,4.2 Z", c, 0.75);
      ink(G, "M-2.0,-3.5 L2.0,-3.5 L2.0,-1.2 L-2.0,-1.2 Z", "#5d6b63", 0.5); // LCD
      el("circle", { cx: 0, cy: 1.4, r: 1.35, fill: "#2a2d32", stroke: INK, "stroke-width": 0.5 }, G); // rotary dial
      line(G, "M-1.2,4.2 C-2.4,6.6 -1.8,8.4 -2.8,9.8", "#1d1f22", 0.65);
      line(G, "M1.2,4.2 C2.4,6.6 1.8,8.4 2.8,9.8", "#c8302a", 0.65);
      if (o && o.battery_out) ink(G, "M3.6,-1.6 L5.8,-1.6 L5.8,1.8 L3.6,1.8 Z", "#2b5ea8", 0.55); // 9V block beside it
    };
    // FACEWEAR beard { style: "thick", color? (#e8e5dc) } — Gus's thick bushy full beard + moustache hanging below the chin
    // (scalloped tufts so a white beard on a white head never reads as a flat surgical mask).
    {
      const THICK = {
        side: "M-5.2,-1.2 C-3.2,2.2 0.2,3.0 4.6,2.2 C7.8,1.7 10.6,2.1 11.4,3.5 C11.8,6.2 10.8,9.4 11.2,11.6 C9.6,13.8 8.0,15.6 5.2,15.8 C3.6,14.8 2.4,15.8 0.2,15.0 C-2.4,14.2 -4.2,11.8 -5.0,8.4 C-5.8,5.2 -5.8,1.8 -5.2,-1.2 Z",
        front: "M-10.1,-0.2 C-8.2,1.8 -5.4,2.8 -2.8,2.2 C-1.2,1.8 1.2,1.8 2.8,2.2 C5.4,2.8 8.2,1.8 10.1,-0.2 C11.2,3.8 10.6,8.2 8.8,11.8 C7.6,13.8 5.6,15.2 3.4,14.8 C2.0,16.0 -2.0,16.0 -3.4,14.8 C-5.6,15.2 -7.6,13.8 -8.8,11.8 C-10.6,8.2 -11.2,3.8 -10.1,-0.2 Z",
        back: "",
      };
      const frPrev = FACEWEAR.beard.frame;
      FACEWEAR.beard.frame = (p, w, F, view, ex, gz) => {
        if (frPrev) frPrev(p, w, F, view, ex, gz);
        if (w.style === "thick") { const want = THICK[view] || ""; if (p.getAttribute("d") !== want) p.setAttribute("d", want); }
      };
    }
    // PROP torch { look: "heavy" } — Gus's big black security flashlight along the forearm (flared head + warm lens).
    {
      const torchPrev = PROPS.torch;
      PROPS.torch = (g, o) => {
        if (!o || o.look !== "heavy") return torchPrev(g, o);
        const G = o.lying ? el("g", { transform: "translate(-4,-1.8) rotate(-90)" }, g) : g;
        ink(G, "M-1.7,-4.4 L1.7,-4.4 L1.8,9.8 L-1.8,9.8 Z", "#1d2025", 0.8);
        line(G, "M-1.0,-2.4 L1.0,-2.4 M-1.0,0 L1.0,0 M-1.0,2.4 L1.0,2.4", "#464c54", 0.45);
        ink(G, "M-1.8,9.6 L1.8,9.6 L2.9,13.8 L-2.9,13.8 Z", "#282c33", 0.8);
        ink(G, "M-2.7,13.5 L2.7,13.5 L2.7,14.6 L-2.7,14.6 Z", "#fff0a6", 0.65);
      };
    }
  }
  // ---- H2-E020 engine pass A END (rig)
  // ---- H2-E037 engine pass C (rig, 2026-11-19; guide/everyday-acting.md "Arm in front of the head"): pose `shush` (side view: the
  // near hand's index finger up across the lips, the arm drawn OVER the head, the head dipped a little), `shush_front` (front view),
  // `hand_over_mouth` (the near palm over the mouth: a gasp held in), `hands_over_eyes` (front view, both hands over the eyes).
  {
    const mouthAt = (p, mx, my) => { const J = joints(p), a = J.head.ang * D2R; return [J.head.c[0] + mx * Math.cos(a) - my * Math.sin(a), J.head.c[1] + mx * Math.sin(a) + my * Math.cos(a)]; };
    const C37 = {
      shush: () => { const p = { lean: 2, ht: 5, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 8, e: 8 }, { a: 20, e: 120 }] }, m = mouthAt(p, 3.8, 5.4); return { ...p, arms: [p.arms[0], { ik: [m[0] + 2.2, m[1] + 4.6], elbow: "down" }], armFront: 1, finger: [0.6, -8.4] }; },
      shush_front: () => { const p = { view: "front", ht: 3, legs: [{ a: 7, k: 0 }, { a: 7, k: 0 }], arms: [{ a: 14, e: -4 }, { a: 14, e: -4 }] }, m = mouthAt(p, 0, 5.4); return { ...p, arms: [p.arms[0], { ik: [m[0] + 0.4, m[1] + 4.4] }], armFront: 1, finger: [0, -8.4] }; },
      hand_over_mouth: () => { const p = { lean: -2, ht: -4, legs: [{ a: 5, k: 2 }, { a: -6, k: 1 }], arms: [{ a: 10, e: 10 }, { a: 20, e: 120 }] }, m = mouthAt(p, 3.8, 5.4); return { ...p, arms: [p.arms[0], { ik: [m[0] + 1.2, m[1] + 0.6], elbow: "down" }], armFront: 1 }; },
      hands_over_eyes: () => { const p = { view: "front", ht: 6, legs: [{ a: 7, k: 0 }, { a: 7, k: 0 }], arms: [{ a: 14, e: -4 }, { a: 14, e: -4 }] }, a = mouthAt(p, -3.4, -0.6), b = mouthAt(p, 3.4, -0.6); return { ...p, arms: [{ ik: a }, { ik: b }], armFront: "both" }; },
    };
    for (const k in C37) { if (POSE[k]) throw new Error("H2 rig: pose name taken: " + k); POSE[k] = C37[k]; }
  }
  // ---- H2-E037 engine pass C3 (rig, 2026-11-19; guide/cast-items.md "H2-E037 pass C3", guide/fight-matrix.md "Motion 15: the wrench").
  // Additive: PROP wrench { look: "torque" } (the old adjustable wrench unchanged without it), BODY belt_wrench, and the fight matrix's
  // `wrench` (bar family, len 23 — short: no swing_low) gated at motion 15 (h2/cast.json, or a shot's stage.motion: 15 → MATRIX._shot15).
  {
    // the chrome torque wrench, forearm frame (+x away from the fist): black rubber grip at the butt (in the fist), chrome collar and
    // round shaft, a round ratchet head with the square drive and the little direction lever at the far end (≈ 32 units ≈ half a metre)
    const torqueDraw = (g, o) => {
      const ch = (o && o.color) || "#cfd6dc", gr = (o && o.grip) || "#2a2d31";
      el("path", { d: "M-4,-2 L7,-2 L7,2 L-4,2 C-5.4,2 -5.4,-2 -4,-2 Z", fill: gr, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-2,-2 L-2,2 M0.5,-2 L0.5,2 M3,-2 L3,2 M5.5,-2 L5.5,2", stroke: "#4a4f55", "stroke-width": 0.5 }, g);
      el("path", { d: "M7,-2.3 L8.6,-2.3 L8.6,2.3 L7,2.3 Z", fill: ch, stroke: INK, "stroke-width": 0.7 }, g);
      el("path", { d: "M8.6,-1.4 L21.4,-1.2 L21.4,1.2 L8.6,1.4 Z", fill: ch, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
      el("path", { d: "M9.2,-0.6 L20.8,-0.5", stroke: "#f6f8fa", "stroke-width": 0.6, "stroke-linecap": "round" }, g);
      el("path", { d: "M9.2,0.9 L20.8,0.8", stroke: "#8a949c", "stroke-width": 0.5, "stroke-linecap": "round" }, g);
      el("path", { d: "M24.6,-2.8 L26.4,-4.6", stroke: INK, "stroke-width": 1.1, "stroke-linecap": "round" }, g);
      el("circle", { cx: 23.4, cy: 0, r: 3.4, fill: ch, stroke: INK, "stroke-width": 0.9 }, g);
      el("circle", { cx: 23.4, cy: 0, r: 2.2, fill: "none", stroke: "#8a949c", "stroke-width": 0.5 }, g);
      el("path", { d: "M22.5,-0.9 L24.3,-0.9 L24.3,0.9 L22.5,0.9 Z", fill: "#4a5056", stroke: INK, "stroke-width": 0.4 }, g);
      el("path", { d: "M21.4,-2.3 C22.2,-3 23,-3.2 23.6,-3.2", fill: "none", stroke: "#f6f8fa", "stroke-width": 0.5, "stroke-linecap": "round" }, g);
    };
    const wr0 = PROPS.wrench;
    PROPS.wrench = (g, o) => (o && o.look === "torque" ? torqueDraw(g, o) : wr0(g, o));
    // BODY belt_wrench { color?, grip?, side?: "near" (default) | "far" (hip?: "right" | "left" also read) } — the torque wrench hung by
    // its grip on the belt, head DOWN along the thigh; hidden while either hand holds a `wrench` (the belt_cleaver hand-off: arm layer
    // `belt_reach` → prop: { type: "wrench", look: "torque" }, then the arm back)
    BODY.belt_wrench = {
      make: (F, a, g) => { const k = el("g", {}, g); torqueDraw(k, a); return { k, g, layer: null }; },
      draw: (o, J, a, st, F) => {
        const held = F && ((F.prop && F.prop.type === "wrench") || (F.prop2 && F.prop2.type === "wrench"));
        if (held) { o.k.setAttribute("opacity", 0); return; }
        o.k.setAttribute("opacity", 1);
        const far = a.side === "far" || a.hip === "left", side = J.view === "side", back = J.view === "back";
        const want = far && side ? "behind" : "over";
        if (F && o.layer !== want && F.g && F.armTop) { if (want === "behind") F.g.insertBefore(o.g, F.halo || F.body); else F.g.insertBefore(o.g, F.armTop); o.layer = want; }
        const u = J.up, perp = [-u[1], u[0]], sgn = far ? -1 : 1;
        const c = add(add(J.hip, mul(u, 3.2)), mul(perp, side ? (far ? -1.2 : 1.8) : back ? 5.6 * sgn : -5.6 * sgn));
        const d = [perp[0] * (side ? 0.12 : 0.05 * (back ? sgn : -sgn)) - u[0], perp[1] * (side ? 0.12 : 0.05 * (back ? sgn : -sgn)) - u[1]];
        o.k.setAttribute("transform", `translate(${P(c)}) rotate(${n2(Math.atan2(d[1], d[0]) / D2R)}) scale(0.8)`);
      },
    };
    if (H2_MATRIX && H2_MATRIX.WEAPON && !Object.getOwnPropertyDescriptor(H2_MATRIX.WEAPON, "wrench")) {
      const M15w = () => { const c = typeof window !== "undefined" && window.H2_DATA && window.H2_DATA.cast; return !!((c && c.motion >= 15) || H2_MATRIX._shot15); };
      const WR = Object.freeze({ fam: "bar", len: 23 });
      Object.defineProperty(H2_MATRIX.WEAPON, "wrench", { get: () => (M15w() ? WR : undefined), enumerable: false, configurable: true });
    }
  }