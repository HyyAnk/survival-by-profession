/* H2 character sheets: draws every page of the cast book from window.H2_DATA = { cast, world }.
   Each page is one 1920×1080 <svg> inside a 1 s clip; pipeline/h2/sheets.mjs snapshots each page. */
(function () {
  const { el, POSE, CYCLE, EXPR, resolve, generic, figure, draw, joints } = window.H2;
  const D = window.H2_DATA, cast = D.cast, world = D.world;
  const PAPER = "#ecebe6", INKT = "#2b2b2b", MUTED = "#7a776f";
  const pages = [];

  function page(title, sub) {
    const host = document.getElementById("pages");
    const i = pages.length;
    const clip = document.createElement("div");
    clip.className = "clip page"; clip.id = "page-" + i;
    clip.setAttribute("data-start", String(i)); clip.setAttribute("data-duration", "1"); clip.setAttribute("data-track-index", "0");
    host.appendChild(clip);
    const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null);
    clip.appendChild(svg);
    el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: PAPER }, svg);
    text(svg, 60, 70, title, 40, INKT, 700);
    if (sub) text(svg, 60, 108, sub, 20, MUTED, 400);
    text(svg, 1860, 70, "H2 · CAST BOOK · " + (cast.episode_label || "SURVIVAL BY PROFESSION"), 16, MUTED, 400, "end");
    pages.push(svg);
    return svg;
  }
  function text(svg, x, y, s, size, fill, weight, anchor) {
    const t = el("text", { x, y, "font-family": "IBM Plex Mono, monospace", "font-size": size, "font-weight": weight || 400, fill, "text-anchor": anchor || "start" }, svg);
    t.textContent = s; return t;
  }
  function put(svg, spec, x, y, s, pose, o) {
    o = o || {};
    const F = figure(svg, spec, { tag: ":" + x + ":" + y, prop: o.prop });
    draw(F, { x, y, s, face: o.face || 1, pose, expr: o.expr, exprOver: Object.assign({ noBlink: true }, o.exprOver || {}), t: o.t || 0.3, talk: o.talk });
    return F;
  }
  function head(svg, spec, cx, cy, w, h, expr, label, o) {
    o = o || {};
    const id = "c" + Math.round(cx) + "_" + Math.round(cy) + "_" + pages.length;
    const defs = el("defs", {}, svg), cp = el("clipPath", { id }, defs);
    el("rect", { x: cx - w / 2, y: cy - h / 2, width: w, height: h, rx: 14 }, cp);
    el("rect", { x: cx - w / 2, y: cy - h / 2, width: w, height: h, rx: 14, fill: "#f7f6f2", stroke: "#d6d3ca", "stroke-width": 2 }, svg);
    const g = el("g", { "clip-path": `url(#${id})` }, svg);
    const s = (o.s || 5.2) / (spec.height || 1);
    const pose = o.pose || POSE.stand(), x0 = cx - 3 * s * (spec.height || 1), y0 = cy + 85.5 * s * (spec.height || 1) + 0.18 * h, po = { expr, exprOver: o.exprOver, talk: o.talk, face: o.face };
    const F = put(g, spec, x0, y0, s, pose, po);
    // H2-E045 A2: a body item that moves the head (stoop) pushed it out of the crop — re-centre on where the head was actually drawn
    const h0 = joints(pose).head.c, h1 = F && F.J && F.J.head && F.J.head.c, k = s * (spec.height || 1);
    if (h1 && Math.hypot(h1[0] - h0[0], h1[1] - h0[1]) > 0.5) draw(F, { x: x0 - (o.face === -1 ? -1 : 1) * k * (h1[0] - h0[0]), y: y0 - k * (h1[1] - h0[1]), s, face: o.face || 1, pose, expr, exprOver: Object.assign({ noBlink: true }, o.exprOver || {}), t: o.t || 0.3, talk: o.talk });
    if (label) text(svg, cx, cy + h / 2 + 24, label, 17, MUTED, 400, "middle");
  }
  const label = (svg, x, y, s) => text(svg, x, y, s, 17, MUTED, 400, "middle");

  // ------------------------------------------------ main character page
  const POSES_COMMON = [
    ["walk", () => CYCLE.walk(0.2)], ["run", () => CYCLE.run(0.3)], ["sneak", () => CYCLE.sneak(0.2)], ["crouch", POSE.crouch],
    ["point", POSE.point], ["kneel", POSE.kneel], ["sit", POSE.sit_floor], ["hands on head", POSE.hands_on_head],
  ];
  // two extra poses per character from its own props (episode-agnostic)
  const PROP_POSE = { phone: "hold_phone", insulin_pen: "hold_phone", thermometer: "hold_phone", glucose: "reach_forward", key: "hold_phone", note: "hold_phone", notebook: "carry_front", paint_tin: "carry_front", cool_bag: "carry_front", rescue_board: "carry_front", binoculars: "hold_phone", kickboard: "carry_front", torch: "point", crook: "stand", hazel_stick: "stand", sack: "stand", bin: "carry_front",
    // H2-E005 (construction worker): tools shown in use
    pry_bar: "bar_brace", impact_wrench: "point", hand_saw: "reach_forward", cricket_bat: "stand", shoes_pair: "stand", chalk: "write_board", throw_bag: "stand", wrench: "stand", lunch_box: "stand", hammer: "stand",
    disc_cutter: () => ({ lean: 6, legs: [{ a: 10, k: 6 }, { a: -10, k: 2 }], arms: [{ ik: [23.5, -61], elbow: "down" }, { ik: [13, -50], elbow: "down" }] }),
    // H2-E013 (bus driver): carried as on stage (stage.js CARRY): the big mirror / the bundle at the side, the inside mirror held
    // up, the bread crate and the bench in both hands; hanging things at the side
    bus_mirror: () => ({ lean: 2, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: -6, e: 10 }, { ik: [6, -50], elbow: "down" }] }),
    mirror_bundle: () => ({ lean: 2, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: -6, e: 10 }, { ik: [6, -50], elbow: "down" }] }),
    bus_mirror_small: () => ({ lean: 0, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ ik: [10, -91], elbow: "down" }, { ik: [16, -92], elbow: "down" }] }),
    bread_crate: () => ({ lean: -2, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ ik: [13, -53], elbow: "down" }, { ik: [16, -54], elbow: "down" }] }),
    bench: () => ({ lean: 4, legs: [{ a: 10, k: 6 }, { a: -10, k: 2 }], arms: [{ ik: [9, -56], elbow: "down" }, { ik: [20, -58], elbow: "down" }] }),
    first_aid_box: "stand", mop: "stand", padlock_bunch: "stand", oat_bag: "stand",
    // H2-E025 (tank commander): the sledgehammer at the port in both hands, the firing box held at the chest in both hands, the
    // signal lamp held up, the belt box / jerrycan hanging, the radio at the mouth
    sledgehammer: "sledge_ready", belt_box: "stand", jerrycan: "stand", walkie: "hold_phone", signal_lamp: "point",
    firing_box: () => ({ lean: 2, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ ik: [13, -57], elbow: "down" }, { ik: [16, -58], elbow: "down" }] }),
    // H2-E027 (F1 driver): the helmet under the arm, the laser measure held out, the gas lance aimed, the flag overhead, the mirror up
    race_helmet: "helmet_carry", laser_measure: "laser_aim", gas_lance: "lance_aim", green_flag: () => CYCLE.flag_wave(0.25), wing_mirror: "mirror_up", hand_bell: "point", mic_hand: "hold_phone", tweezers: "hold_phone",
    // H2-E020 / E036 / E037: long bar weapons (halligan, bender, fence_post, torque_wrench) in two-hand bar_ready; controllers held up
    halligan: "bar_ready", teach_pendant: "hold_phone", multimeter: "hold_phone" };
  // H2-E027: extra fields for a prop shown in its pose (the helmet carried under the arm)
  const PROP_EXTRA = { race_helmet: { hold: "arm" }, hand_bell: { rot: 90 } };
  const UPRIGHT =["crook", "hazel_stick", "sack", "jerrycan", "bottle", "bin", "pry_bar", "disc_cutter", "shoes_pair", "throw_bag", "lunch_box"];
  // H2-E029: a cast prop may be an object ({ type: "pistol", halo: true } or { type: "halligan", look: "fence_post" }) — label by look || type
  const propName = (pr) => (pr && typeof pr === "object" ? pr.type : pr) || "";
  const propLabel = (pr) => (pr && typeof pr === "object" ? (pr.type === "halligan" && pr.look ? pr.look : pr.type) : pr) || "";
  const propSpec = (pr) => (pr && typeof pr === "object" ? { ...pr } : { type: pr });
  const specialFor = (id) => ((cast.characters[id] || {}).props || []).slice(0, 2).map((pr0) => { const pr = propName(pr0); const pp = PROP_POSE[pr] || "hold_phone"; return [propLabel(pr0).replace(/_/g, " "), typeof pp === "function" ? pp : POSE[pp], { ...propSpec(pr0), hand: 1, upright: UPRIGHT.includes(pr) || undefined, ...(PROP_EXTRA[pr] || {}) }]; });
  const ROLES = ["protagonist", "loved_one", "supporting"];
  const MAINS = Object.keys(cast.characters).filter((k) => ROLES.includes(cast.characters[k].role)).sort((a, b) => ROLES.indexOf(cast.characters[a].role) - ROLES.indexOf(cast.characters[b].role));
  const isAnimal = (k) => cast.characters[k].kind === "animal";
  const ANIMALS = Object.keys(cast.characters).filter(isAnimal);
  const EXTRAS = Object.keys(cast.characters).filter((k) => !ROLES.includes(cast.characters[k].role) && !isAnimal(k)).concat(
    Object.keys(cast.characters).filter((k) => !isAnimal(k)).flatMap((k) => Object.keys(cast.characters[k].variants || {}).map((v) => `${k}@${v}`)));
  function mainPage(id) {
    const spec = resolve(cast, id, world);
    const c = cast.characters[id];
    const svg = page(c.name.toUpperCase() + "  ·  " + c.role.replace("_", " "), c.who);
    const ys = 640, sc = 3.9;
    [["FRONT", POSE.stand_front(), 1], ["SIDE · RIGHT", POSE.stand(), 1], ["SIDE · LEFT", POSE.stand(), -1], ["BACK", POSE.stand_back(), 1]].forEach(([lab, pose, face], k) => {
      const x = 150 + k * 245;
      put(svg, spec, x, ys, sc, pose, { face });
      label(svg, x, ys + 36, lab);
    });
    // height ruler against the protagonist
    const you = resolve(cast, MAINS[0], world), hy = ys - 100 * sc * (you.height || 1);
    el("path", { d: `M70,${hy} L1250,${hy}`, stroke: "#c9c5ba", "stroke-width": 2, "stroke-dasharray": "8 8" }, svg);
    text(svg, 1255, hy + 6, id === MAINS[0] ? "1.0" : "you", 15, MUTED);
    // identity notes
    const ids = [];
    if (spec.hair && spec.hair.style !== "bald") ids.push("hair: " + spec.hair.style.replace("_", " "));
    (spec.headwear || []).forEach((w) => ids.push(w.type.replace("_", " ")));
    (spec.face || []).forEach((w) => ids.push(w.type));
    (spec.body || []).forEach((w) => ids.push(w.type.replace("_", " ")));
    text(svg, 60, 150, "identity: " + ids.join(" · ") + (c.props ? "   |   props: " + c.props.map(propLabel).join(", ").replace(/_/g, " ") : ""), 18, INKT);
    // expressions 3×3
    const ex = [["neutral", "neutral"], ["scared", "scared"], ["terrified", "terrified"], ["worried", "worried"], ["sad", "sad"], ["crying", "crying"], ["happy", "happy"], ["determined", "determined"], ["talking", "talk"]];
    ex.forEach(([lab, e], k) => head(svg, spec, 1440 + (k % 3) * 170, 240 + Math.floor(k / 3) * 190, 150, 140, e, lab, { talk: 0.8 }));
    // poses row
    const list = POSES_COMMON.concat(specialFor(id));
    list.forEach(([lab, fn, prop, expr], k) => {
      const x = 95 + k * 178, y = 1000;
      put(svg, spec, x, y, 2.35, fn(), { prop, expr });
      label(svg, x, y + 28, lab);
    });
    // variants
    if (c.variants) {
      let k = 0;
      // H2-E023 (2026-10-31): 4+ variants pack closer (they ran into the expression panel); runs of parts print as "1–5"
      const nV = Object.keys(c.variants).length, vdx = nV > 2 ? Math.min(140, 330 / (nV - 1)) : 150, vx0 = nV > 2 ? 975 : 1060; // H2-E026: 3 variants pack too (the third ran into the expressions)
      const runs = (a) => (a.length > 2 && a.every((p, i) => !i || p === a[i - 1] + 1) ? `${a[0]}–${a[a.length - 1]}` : a.join(", "));
      for (const v of Object.keys(c.variants)) {
        const vs = resolve(cast, id + "@" + v, world), x = vx0 + k * vdx;
        put(svg, vs, x, ys, nV > 2 ? 2.6 : 2.9, vs.kind === "zombie" ? POSE.z_stand() : POSE.stand());
        const dy = nV > 4 && k % 2 ? 46 : 0; // H2-E026: 5+ variants stagger their labels on two rows (they overlapped)
        label(svg, x, ys + 36 + dy, "@" + v);
        if (c.variants[v].parts) label(svg, x, ys + 58 + dy, "part " + runs(c.variants[v].parts));
        k++;
      }

    }
  }

  // ------------------------------------------------ extras
  function extrasPage(ids, k0) {
    const svg = page("EXTRAS" + (k0 ? " (" + (k0 / 12 + 1) + ")" : ""), "one look each, kept for every appearance; variants = the same person later");
    ids.forEach((ref, k) => {
      const spec = resolve(cast, ref, world), col = k % 6, row = Math.floor(k / 6);
      const x = 120 + col * 300, y = 560 + row * 450;
      const z = spec.kind === "zombie";
      put(svg, spec, x, y, 2.9, z ? POSE.z_front() : POSE.stand_front());
      const pr = spec.props || (cast.characters[ref.split("@")[0]] || {}).props || []; // H2-E027: a variant's own props (you@nohelmet)
      put(svg, spec, x + 110, y, 2.9, z ? CYCLE.sprint(0.3) : POSE.stand(), { prop: pr[0] ? { ...propSpec(pr[0]), hand: 1 } : null });
      const nm = (cast.characters[ref.split("@")[0]].name + (ref.includes("@") ? " @" + ref.split("@")[1] : ""));
      label(svg, x + 55, y + 30, nm.length > 26 ? nm.slice(0, 25) + "…" : nm);
    });
  }

  // ------------------------------------------------ animals (H2-E005): one row per species — poses, gaits, variants
  function animalPage(IDS, title) { // H2-E024: 4 species per page (more pages when the cast has more)
    const svg = page(title || "ANIMALS", "kind \"animal\" · bold black outline + one body colour and the species' own markings · side view · dot eyes blink · the dead ignore them");
    const A = window.H2.APOSE, CY = window.H2.ANIMAL_CYCLE, BP = window.H2.BIRD_POSE, BC = window.H2.BIRD_CYCLE;
    const you = resolve(cast, MAINS[0], world);
    const scOf = (sp) => (sp === "cow" || sp === "bullock" ? 1.75 : sp === "peacock" ? 2.6 : 2.3);
    (IDS || ANIMALS).forEach((id, row) => {
      const spec = resolve(cast, id, world), c = cast.characters[id], bird = (window.H2.SPECIES[spec.species] || {}).bird;
      const y = 300 + row * 215 + (bird ? 40 : 0), sc = scOf(spec.species);
      text(svg, 60, y - 150 + (row ? 0 : 20), c.name.toUpperCase() + " · " + spec.species, 20, INKT, 700);
      if (row === 0) { const ys = scOf(spec.species); put(svg, you, 1800, 990, ys, POSE.stand()); text(svg, 1860, 1016, "(you, same scale as row 1)", 17, MUTED, 400, "end"); }
      // birds (H2-E005 peacock): two legs, own poses — perched on a ridge line, flapping, flying (go gait "fly")
      const list = bird ? [["stand", BP.stand()], ["alert", BP.alert()], ["call (shriek)", BP.call()], ["peck", BP.peck()], ["walk", BC.walk(0.2)], ["run", BC.run(0.3)], ["perch (ridge)", BP.perch()], ["flap", BC.flap(0.25)], ["fly", BC.fly(0.2)]]
        : [["stand", A.stand()], ["alert", A.alert()], ["graze", A.graze()], ["walk", CY.walk(0.2)], ["trot", CY.trot(0.3)], ["run", CY.run(0.15)], ["lie", A.lie()],
          ...(spec.species === "collie" ? [["crouch (working)", A.crouch()], ["sit", A.sit()], ["limp", CY.limp(0.3)]] : [["look back", A.look_back()]]), ...(A.lie_dead && !bird && spec.species !== "collie" ? [["fall", A.fall()], ["lie dead", A.lie_dead()]] : [])];
      const dx = bird ? 196 : spec.species === "collie" ? 140 : 165, x0 = bird ? 200 : 200;
      list.forEach(([lab, p], k) => {
        const x = x0 + k * dx, F = figure(svg, spec, { tag: ":a" + row + ":" + k }), yy = p.fly ? y - 60 : p.perch ? y - 50 : y;
        if (p.perch) el("path", { d: `M${x - 60},${yy} L${x + 40},${yy}`, stroke: "#8a5a3a", "stroke-width": 5, "stroke-linecap": "round" }, svg);
        draw(F, { x, y: yy, s: sc, face: 1, pose: p, t: 0.3 }); label(svg, p.perch ? x + 50 : x, y + 26, lab);
      });
      let k = list.length;
      for (const v of Object.keys(c.variants || {})) { const vs = resolve(cast, id + "@" + v, world), x = 200 + k * (spec.species === "collie" ? 140 : 165), F = figure(svg, vs, { tag: ":av" + row + ":" + k }); draw(F, { x, y, s: sc, face: 1, pose: A.stand(), t: 0.3 }); label(svg, x, y + 26, "@" + v + (c.variants[v].parts ? " · part " + c.variants[v].parts.join(",") : "")); k++; }
    });
  }

  // ------------------------------------------------ zombies
  function zombiePage() {
    const svg = page("ZOMBIES · " + world.world + " " + world.name.toUpperCase(), "shared by every " + world.world + " episode — grey-green head, blank eyes, small dark mouth, hunched, reaching");
    let ids = Object.keys(world.variants);
    // H2-E013: the whole W01 kit (115 variants) no longer fits one page — show the crowd mixes this cast uses (cast.json
    // `crowd_mixes`, else the mix names quoted in cast.json `note`) + "street"
    if (ids.length > 42 && world.crowd_mix) {
      const mixes = cast.crowd_mixes || [...new Set([...String(cast.note || "").matchAll(/"([a-z_]+)"/g)].map((m) => m[1]).filter((m) => world.crowd_mix[m]))];
      const pick = [...new Set(["street", ...mixes].flatMap((m) => world.crowd_mix[m] || []))].filter((v) => world.variants[v]);
      if (pick.length > 1) ids = pick;
    }
    // more than 10 variants (frost, resort, gala … sets): up to 14 per row, 2–3 rows, smaller figures and labels
    const rows0 = ids.length > 10 ? Math.ceil(ids.length / 14) : 1;
    // H2-E043 pass A (E5): 3+ rows (more than 28 variants) overlapped the header / the motion line / the pose row (H2-E043 page 17) — they now
    // share the band 175..650 (up to 16 per row, figures sized to the row height); 1–2 rows are laid out as before
    const fit = rows0 > 2, per = fit ? Math.min(16, Math.ceil(ids.length / Math.ceil(ids.length / 16))) : Math.ceil(ids.length / rows0), rows = Math.ceil(ids.length / per), many = rows > 1, dx = Math.min(180, 1740 / per);
    const rowH = fit ? 475 / rows : 0, sc = fit ? Math.min(1.45, (rowH - 34) / 100) : many ? 1.85 : 2.7, y0 = fit ? 175 + rowH - 26 : many ? 330 : 470, dy = fit ? rowH : 250;
    ids.forEach((v, k) => {
      const spec = resolve(null, v, world, k), x = 110 + (k % per) * dx, y = y0 + Math.floor(k / per) * dy;
      put(svg, spec, x, y, sc, POSE.z_stand());
      text(svg, x + 10, y + (fit ? 17 : 22), v.replace(/^z_/, "").replace(/_/g, " "), fit && rows > 3 ? 11 : many ? 13 : 17, MUTED, 400, "middle");
    });
    const z = resolve(null, "z_plain", world, 3);
    const poses = [["shamble", CYCLE.shamble(0.2)], ["shamble", CYCLE.shamble(0.7)], ["sprint", CYCLE.sprint(0.15)], ["sprint", CYCLE.sprint(0.6)], ["crouched over", POSE.z_crouch_over()], ["bang on glass", POSE.z_bang()], ["front", POSE.z_front()], ["back", POSE.z_back()]];
    poses.forEach(([lab, p], k) => { const x = 130 + k * 220, y = 960; put(svg, z, x, y, ids.length > 10 ? 2.4 : 2.9, p); label(svg, x, y + 28, lab); });
    text(svg, 60, ids.length > 10 ? (ids.length > 28 ? 688 : 650) : 560, "MOTION: idle sway · shamble · sprint (they CAN run) · freeze on silence · crowd heads turn to sound", 18, INKT);
  }

  // ------------------------------------------------ crowd
  function crowdPage() {
    const svg = page("CROWD · GENERIC HUMANS", "seeded mix for the waiting room, swimmers and the camp — never a named character's look");
    for (let k = 0; k < 30; k++) {
      const spec = generic(cast, k), col = k % 15, row = Math.floor(k / 15);
      const x = 90 + col * 122 + (row % 2) * 40, y = 560 + row * 400;
      const views = [POSE.stand(), POSE.stand_front(), POSE.stand(), POSE.arms_crossed(), POSE.stand_back()];
      put(svg, spec, x, y, 2.9, views[k % views.length], { face: k % 3 === 0 ? -1 : 1, expr: ["neutral", "worried", "scared", "neutral", "tired"][k % 5] });
    }
  }

  // ------------------------------------------------ pose library
  function posePage() {
    const spec = resolve(cast, "you", world);
    const svg = page("POSE LIBRARY", "H2.POSE (key poses) and H2.CYCLE (walk, run, sneak, climb, paddle, wave …) — any character can use any pose");
    const list = [
      ["stand", POSE.stand()], ["alert", POSE.alert()], ["point", POSE.point()], ["raise hand", POSE.raise_hand()], ["hands on head", POSE.hands_on_head()], ["hold phone", POSE.hold_phone(), { type: "phone", hand: 1 }],
      ["carry", POSE.carry_front(), { type: "cool_bag", hand: 1 }], ["reach", POSE.reach_forward()], ["push", POSE.push()], ["pull / drag", POSE.pull()], ["crouch", POSE.crouch()], ["kneel", POSE.kneel()],
      ["sit (chair)", POSE.sit_chair()], ["sit (floor)", POSE.sit_floor()], ["hug knees", POSE.hug_knees()], ["cower", POSE.cower(), null, "scared"], ["arms crossed", POSE.arms_crossed()], ["hands to face", POSE.hands_to_face(), null, "crying"],
      ["write on board", POSE.write_board()], ["throw (wind)", POSE.throw_wind(), { type: "kickboard", hand: 1 }], ["throw (release)", POSE.throw_release()], ["slap switch", POSE.slap_down()], ["climb", CYCLE.climb(0.25)], ["paddle", CYCLE.paddle(0.3)],
      ["walk", CYCLE.walk(0.0)], ["walk", CYCLE.walk(0.25)], ["run", CYCLE.run(0.1)], ["run", CYCLE.run(0.55)], ["sneak", CYCLE.sneak(0.4)], ["wave", CYCLE.wave(0.2)],
    ];
    list.forEach(([lab, p, prop, expr], k) => {
      const col = k % 10, row = Math.floor(k / 10), x = 110 + col * 180, y = 450 + row * 290;
      put(svg, spec, x, y, 2.3, p, { prop, expr });
      label(svg, x, y + 26, lab);
    });
    put(svg, spec, 1620, 168, 1.6, POSE.lie_back(), { expr: "sleeping" }); text(svg, 1640, 160, "lie (asleep)", 17, MUTED);
  }

  // ------------------------------------------------ expression library
  function exprPage() {
    const svg = page("EXPRESSIONS", "style v4.1: no eyebrows, no nose; emotion = eye shape + pose; a mouth only when talking, shouting or terrified · eyes blink on their own");
    const spec = resolve(cast, MAINS[0], world), zoe = resolve(cast, MAINS[1] || MAINS[0], world);
    const keys = Object.keys(EXPR).filter((k) => k !== "zombie");
    // H2-E043 pass A (E5): more than 16 expressions ran a third row into the bottom row (H2-E043 page 20) — they now fit the band 160..700
    // (up to 12 per row, cells scaled to the row height); up to 16 are laid out as before
    if (keys.length <= 16) keys.forEach((k, i) => head(svg, i % 2 ? zoe : spec, 150 + (i % 8) * 230, 280 + Math.floor(i / 8) * 260, 200, 190, k, k, { s: 7, talk: 0.8 }));
    else {
      const per = Math.min(12, Math.max(8, Math.ceil(keys.length / 3))), rows = Math.ceil(keys.length / per), rowH = Math.min(260, 540 / rows), q = Math.min(1, rowH / 260, (1740 / per) / 230), dx = Math.min(230, 1740 / per);
      keys.forEach((k, i) => head(svg, i % 2 ? zoe : spec, 60 + dx / 2 + (i % per) * dx, 160 + rowH / 2 + Math.floor(i / per) * rowH, 200 * q, 190 * q, k, k, { s: 7 * q, talk: 0.8 }));
    }
    [0, 0.35, 0.7, 1].forEach((v, i) => head(svg, spec, 1080 + i * 200, 820, 170, 170, "talk", "talk " + Math.round(v * 100) + "%", { s: 7, talk: v }));
    head(svg, spec, 150, 820, 200, 190, "neutral", "front view", { s: 7, pose: POSE.stand_front() });
    head(svg, spec, 380, 820, 200, 190, "neutral", "look back", { s: 7, exprOver: { gaze: [-2.2, 0] } });
    head(svg, spec, 610, 820, 200, 190, "scared", "sweat", { s: 7, exprOver: { sweat: 1 } });
    const z = resolve(null, "z_plain", world, 1);
    head(svg, z, 840, 820, 200, 190, "zombie", "zombie", { s: 7, pose: POSE.z_front() });
  }

  const names = [];
  MAINS.forEach((id) => { mainPage(id); names.push(id); });
  for (let k = 0; k < EXTRAS.length; k += 12) { extrasPage(EXTRAS.slice(k, k + 12), k); names.push("extras" + (k ? k / 12 + 1 : "")); }
  for (let i = 0; i < ANIMALS.length; i += 4) { animalPage(ANIMALS.slice(i, i + 4), i ? "ANIMALS (" + (i / 4 + 1) + ")" : "ANIMALS"); names.push(i ? "animals" + (i / 4 + 1) : "animals"); }
  zombiePage(); crowdPage(); posePage(); exprPage();
  names.push("threats", "crowd", "poses", "expressions");
  window.H2_PAGE_NAMES = names;
  window.H2_PAGES = pages.length;
})();
