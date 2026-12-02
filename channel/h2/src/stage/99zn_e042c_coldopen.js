  // ================================================================ H2-E042 ENGINE PASS C · CINEMATIC BULLET-TIME COLD OPEN (stage, 2026-12-02)
  // Director-grade 3-beat Cold Open for H2-E042 (Outlaw Biker) & future sniper/crossbow openings — guide/set-pieces.md "Cold open — bullet-time arrow-cam".
  // Strictly opt-in (new OBJ `crossbow_ecu` + opt-in `mode: "bullet_time"` on `OBJ.bolt_cam`): zero change on any existing shot.
  //   1. `crossbow_ecu { mode: "eye", hairColor?, narrow?: [t0, t1], breath?, push?, at?, until? }`
  //      — Extreme close-up (ECU) of the protagonist (style v4.1 bold ink + shaggy hair) narrowing his eye behind the silhouetted
  //        crossbow optic tube with a glowing neon-green reflex dot reflected directly inside the eye pupil.
  //   2. `crossbow_ecu { mode: "release", at?, fire?, dur?, boltColor?, fletchColor? }`
  //      — Macro 3/4 side view of the tactical crossbow rail, bent steel limbs, taut bowstring & trigger finger:
  //        slow-mo trigger squeeze → sear flash → elastic S-wave bowstring whip → limbs unbending → Mach air rings & dust sparks → steel bolt launches off the rail!
  //   3. `bolt_cam { mode: "bullet_time", at?, hit, dur?, target?: "<actorKey>", targetHead?: [x, y], cars?: [...], spin?, camTrack?, stick? }`
  //      — True 3-D orbiting bullet-time chase camera tracking a shaded 3-D spinning steel bolt (8-facet shaft, 3-blade broadhead,
  //        depth-sorted helical white vanes, double-helix corkscrew vapor ribbons, Mach shock-cones, perspective speed lines) past
  //        3 true 3-D perspective wrecked cars directly into the live `target` zombie's forehead → 2-frame hit-stop + radial kinetic
  //        shockwave + dust burst (zero gore) + embedded vibrating bolt pinned to `A.J.head` through the knockback fall & Pass CO rewind!
  {
    const f1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const f2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString();
    const f3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const rndC = (s) => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296; };

    // ================================================================ 1. OBJ `crossbow_ecu` (Beat 1: Eye ECU · Beat 2: Slow-Mo Trigger & Launch)
    if (!OBJ.crossbow_ecu) {
      OBJ.crossbow_ecu = {
        make(g, o) {
          const S = o._stage; if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g);
          const root = el("g", {}, g);
          const mode = o.mode || "eye";
          const uid = "ce42_" + Math.floor(rndC(mode + String(o.id || "") + (o.at || 0)) * 1e6);
          const defs = el("defs", {}, root);

          if (mode === "front") {
            // ---------------- MODE "front": DOWN-THE-BARREL CINEMATIC HEAD-ON POV (0:00 opening!)
            // Looking straight past the gleaming 3-blade steel broadhead & wide bent crossbow limbs right through the
            // circular glowing neon-green optic lens into the protagonist's narrowing aiming eye!
            const vg = el("radialGradient", { id: uid + "_fvg", cx: "50%", cy: "44%", r: "65%" }, defs);
            el("stop", { offset: "0%", "stop-color": "#091018", "stop-opacity": "0.10" }, vg);
            el("stop", { offset: "58%", "stop-color": "#070c12", "stop-opacity": "0.55" }, vg);
            el("stop", { offset: "100%", "stop-color": "#020305", "stop-opacity": "0.94" }, vg);
            const gg = el("radialGradient", { id: uid + "_fgr" }, defs);
            el("stop", { offset: "0%", "stop-color": "#e8fff0", "stop-opacity": "1" }, gg);
            el("stop", { offset: "24%", "stop-color": "#2eff68", "stop-opacity": "0.95" }, gg);
            el("stop", { offset: "62%", "stop-color": "#00d948", "stop-opacity": "0.38" }, gg);
            el("stop", { offset: "100%", "stop-color": "#00b83a", "stop-opacity": "0" }, gg);
            const lg = el("radialGradient", { id: uid + "_flg", cx: "38%", cy: "35%", r: "68%" }, defs);
            el("stop", { offset: "0%", "stop-color": "#2c5444", "stop-opacity": "0.28" }, lg);
            el("stop", { offset: "68%", "stop-color": "#091812", "stop-opacity": "0.22" }, lg);
            el("stop", { offset: "100%", "stop-color": "#06100c", "stop-opacity": "0.52" }, lg);
            // Right aiming eye dynamic eyelid clipPath
            const ec = el("clipPath", { id: uid + "_fec" }, defs);
            const eyeClipP = el("path", {}, ec);

            el("rect", { x: -120, y: -120, width: 2160, height: 1320, fill: `url(#${uid}_fvg)` }, root);
            const faceG = el("g", {}, root);
            const motes = Array.from({ length: 18 }, () => el("circle", { fill: "#fff2d0", opacity: 0 }, faceG));

            const hairCol = o.hairColor || "#3d281a";
            // Broad black leather biker vest shoulders braced behind the crossbow stock
            el("path", { d: "M540,1080 L595,730 Q750,645 960,650 Q1170,645 1325,730 L1380,1080 Z", fill: "#181a1d", stroke: INK, "stroke-width": 10, "stroke-linejoin": "round" }, faceG);
            // Notched leather vest lapels framing collar
            el("path", { d: "M845,655 L920,765 L865,865 L775,705 Z M1075,655 L1000,765 L1055,865 L1145,705 Z", fill: "#26292e", stroke: INK, "stroke-width": 7, "stroke-linejoin": "round" }, faceG);
            // Neck line + massive crisp round white stick-figure head (style v4.1 bold ink!)
            el("rect", { x: 928, y: 615, width: 64, height: 70, fill: "#181a1d" }, faceG);
            el("circle", { cx: 960, cy: 448, r: 222, fill: "#f7f6f2", stroke: INK, "stroke-width": 13 }, faceG);
            // Subtle chiaroscuro shading along left & bottom jaw so head has cinematic sculptural depth
            el("path", { d: "M742,410 A222,222 0 0,0 1125,600 A205,205 0 0,1 765,375 Z", fill: "#d5dae0", opacity: 0.45 }, faceG);
            // Neon-green optic spill illuminating the right aiming cheek & brow!
            const faceSpill = el("circle", { cx: 1038, cy: 455, r: 105, fill: `url(#${uid}_fgr)`, opacity: 0.25 }, faceG);

            // LEFT OFF-EYE (viewer's left, cx=872, cy=452): clenched tightly shut while sighting!
            const leftEye = el("path", { fill: "none", stroke: INK, "stroke-width": 11, "stroke-linecap": "round" }, faceG);
            const leftBrow = el("path", { fill: "none", stroke: INK, "stroke-width": 14, "stroke-linecap": "round" }, faceG);

            // RIGHT AIMING EYE (viewer's right, cx=1044, cy=452 — centered right behind the circular optic lens!):
            const eyeOpenG = el("g", { "clip-path": `url(#${uid}_fec)` }, faceG);
            el("rect", { x: 950, y: 365, width: 190, height: 175, fill: "#ffffff" }, eyeOpenG);
            el("circle", { cx: 1044, cy: 452, r: 36, fill: "#111316" }, eyeOpenG);
            el("circle", { cx: 1044, cy: 452, r: 17, fill: "#050708" }, eyeOpenG);
            el("circle", { cx: 1032, cy: 439, r: 6.5, fill: "#ffffff", opacity: 0.85 }, eyeOpenG);
            // Shimmering neon-green dot reflected directly inside the aiming pupil!
            const eyeGreenHalo = el("circle", { cx: 1046, cy: 452, r: 22, fill: `url(#${uid}_fgr)` }, eyeOpenG);
            const eyeGreenCore = el("circle", { cx: 1046, cy: 452, r: 5.2, fill: "#e4ffec" }, eyeOpenG);
            const rightUpperLid = el("path", { fill: "none", stroke: INK, "stroke-width": 11, "stroke-linecap": "round" }, faceG);
            const rightLowerLid = el("path", { fill: "none", stroke: INK, "stroke-width": 7.5, "stroke-linecap": "round" }, faceG);
            const rightBrow = el("path", { fill: "none", stroke: INK, "stroke-width": 14, "stroke-linecap": "round" }, faceG);

            // Layered shaggy dark-brown biker hair sweeping across forehead & temples (animated breeze!)
            const hairG = el("g", {}, faceG);
            el("path", { d: "M736,418 C725,275 820,185 960,182 C1105,180 1198,270 1185,418 L1145,355 L1100,322 L1065,372 L1005,305 L955,368 L895,308 L845,370 L795,332 Z", fill: hairCol, stroke: INK, "stroke-width": 10, "stroke-linejoin": "round" }, hairG);
            const hairLocks = [
              el("path", { fill: hairCol, stroke: INK, "stroke-width": 8, "stroke-linejoin": "round" }, hairG),
              el("path", { fill: shadeHex(hairCol, 0.82), stroke: INK, "stroke-width": 7.5, "stroke-linejoin": "round" }, hairG),
              el("path", { fill: shadeHex(hairCol, 1.15), stroke: INK, "stroke-width": 7, "stroke-linejoin": "round" }, hairG),
            ];

            // ---- FOREGROUND CROSSBOW POINTED DEAD-STRAIGHT AT THE CAMERA LENS (dramatic deep foreshortened perspective!) ----
            const bowG = el("g", {}, root);
            // Wide bent steel prod limbs sweeping symmetrically out LEFT & RIGHT across the entire 1920px frame!
            el("path", { d: "M960,678 C710,672 440,695 145,768 L130,722 C435,642 710,618 960,624 C1210,618 1485,642 1790,722 L1775,768 C1480,695 1210,672 960,678 Z", fill: "#23282f", stroke: INK, "stroke-width": 9, "stroke-linejoin": "round" }, bowG);
            // Specular metallic ridge catching cool overcast skylight along top edge of both prod limbs
            el("path", { d: "M160,728 C445,656 715,632 960,636 C1205,632 1475,656 1760,728", fill: "none", stroke: "#59636e", "stroke-width": 4.5, opacity: 0.72 }, bowG);
            // Twin compound pulley cams at outer tips + taut braided bowstring stretching across under 180-lb tension!
            el("ellipse", { cx: 148, cy: 748, rx: 32, ry: 44, fill: "#3e464f", stroke: INK, "stroke-width": 7 }, bowG);
            el("ellipse", { cx: 1772, cy: 748, rx: 32, ry: 44, fill: "#3e464f", stroke: INK, "stroke-width": 7 }, bowG);
            const frontStr = el("path", { fill: "none", stroke: "#d6dbe0", "stroke-width": 4.5 }, bowG);
            // Foreshortened central crossbow barrel, forend & bottom steel foot stirrup projecting right into the bottom of frame!
            el("path", { d: "M875,605 L1045,605 L1085,1080 L835,1080 Z", fill: "#1b1f24", stroke: INK, "stroke-width": 9, "stroke-linejoin": "round" }, bowG);
            el("path", { d: "M908,615 L1012,615 L1028,790 L892,790 Z", fill: "#2e343c", stroke: INK, "stroke-width": 6 }, bowG);
            // Heavy steel foot stirrup looping under the barrel nose
            el("path", { d: "M835,775 C785,845 815,930 960,938 C1105,930 1135,845 1085,775", fill: "none", stroke: "#282e35", "stroke-width": 22, "stroke-linecap": "round" }, bowG);
            el("path", { d: "M835,775 C785,845 815,930 960,938 C1105,930 1135,845 1085,775", fill: "none", stroke: INK, "stroke-width": 6, "stroke-linecap": "round" }, bowG);

            // THE RAZOR 3-BLADE STEEL BROADHEAD CHĨA THẲNG VÀO GIỮA ỐNG KÍNH CAMERA (cx=960, cy=710)!
            const headG = el("g", {}, bowG);
            // Subtle white fletching vanes glimpsed deep behind the broadhead along the rail
            el("path", { d: "M960,695 L932,648 L960,664 L988,648 Z M938,718 L902,732 L928,708 Z M982,718 L1018,732 L992,708 Z", fill: "#e6e5de", stroke: INK, "stroke-width": 2.5, opacity: 0.78 }, headG);
            // Circular dark gunmetal shaft barrel receding into depth + gleaming 3-blade razor broadhead star!
            el("circle", { cx: 960, cy: 712, r: 22, fill: "#38414a", stroke: INK, "stroke-width": 5 }, headG);
            el("path", { d: "M960,625 L978,704 L960,714 L942,704 Z", fill: "#eef4fa", stroke: INK, "stroke-width": 4.5, "stroke-linejoin": "round" }, headG); // top razor blade
            el("path", { d: "M886,762 L948,702 L960,714 L956,732 Z", fill: "#aeb8c2", stroke: INK, "stroke-width": 4.5, "stroke-linejoin": "round" }, headG); // bottom-left blade
            el("path", { d: "M1034,762 L972,702 L960,714 L964,732 Z", fill: "#6f7984", stroke: INK, "stroke-width": 4.5, "stroke-linejoin": "round" }, headG); // bottom-right blade
            el("circle", { cx: 960, cy: 712, r: 7.5, fill: "#ffffff", stroke: INK, "stroke-width": 2.5 }, headG);
            const tipGlint = el("path", { fill: "#ffffff", opacity: 0.9 }, headG);

            // CIRCULAR REFLEX OPTIC TUBE DIRECTLY IN FRONT OF HIS RIGHT AIMING EYE (cx=1044, cy=458)!
            // Translucent glass lets you see his narrowing right eye straight through the scope behind the glowing green dot!
            const scopeG = el("g", {}, bowG);
            // Scope riser mounting bridge connecting barrel (960,605) up to the optic ring (1044,458)
            el("path", { d: "M968,540 L1052,540 L1022,616 L944,616 Z", fill: "#1e2228", stroke: INK, "stroke-width": 7, "stroke-linejoin": "round" }, scopeG);
            // Top elevation & right windage turret knobs on scope housing
            el("rect", { x: 1020, y: 332, width: 48, height: 34, rx: 4, fill: "#282e35", stroke: INK, "stroke-width": 6 }, scopeG);
            el("rect", { x: 1138, y: 436, width: 32, height: 46, rx: 4, fill: "#282e35", stroke: INK, "stroke-width": 6 }, scopeG);
            // Thick matte-black circular scope bezel ring
            el("circle", { cx: 1044, cy: 456, r: 102, fill: "none", stroke: "#181c21", "stroke-width": 26 }, scopeG);
            el("circle", { cx: 1044, cy: 456, r: 114, fill: "none", stroke: INK, "stroke-width": 5 }, scopeG);
            el("circle", { cx: 1044, cy: 456, r: 90, fill: `url(#${uid}_flg)`, stroke: "#3a4542", "stroke-width": 4 }, scopeG);
            // Subtle oblique glass reflection highlight across top-left of lens
            el("path", { d: "M984,404 Q1016,380 1054,378 L1042,396 Q1014,398 994,416 Z", fill: "#d4ffe6", opacity: 0.22 }, scopeG);
            // Crisp green crosshair ticks + glowing neon-green reflex dot floating in front of his aiming pupil!
            const retCross = el("path", { fill: "none", stroke: "#2eff68", "stroke-width": 2.2, opacity: 0.62 }, scopeG);
            const retRing = el("circle", { cx: 1044, cy: 456, r: 28, fill: "none", stroke: "#2eff68", "stroke-width": 1.8, opacity: 0.48 }, scopeG);
            const retHalo = el("circle", { cx: 1044, cy: 456, r: 34, fill: `url(#${uid}_fgr)` }, scopeG);
            const retDot = el("circle", { cx: 1044, cy: 456, r: 6.2, fill: "#eafff2" }, scopeG);

            return { mode, root, faceG, bowG, motes, faceSpill, leftEye, leftBrow, eyeClipP, eyeGreenHalo, eyeGreenCore, rightUpperLid, rightLowerLid, rightBrow, hairLocks, frontStr, tipGlint, retCross, retRing, retHalo, retDot };
          }

          if (mode === "eye") {
            // Cinematic dark DOF vignette + subtle warm directional rim glow
            const vg = el("radialGradient", { id: uid + "_vg", cx: "48%", cy: "50%", r: "65%" }, defs);
            el("stop", { offset: "0%", "stop-color": "#05090d", "stop-opacity": "0.18" }, vg);
            el("stop", { offset: "62%", "stop-color": "#05090d", "stop-opacity": "0.62" }, vg);
            el("stop", { offset: "100%", "stop-color": "#020406", "stop-opacity": "0.94" }, vg);
            // Glowing green reflex dot gradient (both in optic glass and reflected in eye!)
            const gg = el("radialGradient", { id: uid + "_gr" }, defs);
            el("stop", { offset: "0%", "stop-color": "#e8fff0", "stop-opacity": "1" }, gg);
            el("stop", { offset: "26%", "stop-color": "#2eff68", "stop-opacity": "0.95" }, gg);
            el("stop", { offset: "65%", "stop-color": "#00d948", "stop-opacity": "0.42" }, gg);
            el("stop", { offset: "100%", "stop-color": "#00b83a", "stop-opacity": "0" }, gg);
            // Optic lens dark tinted glass
            const lg = el("linearGradient", { id: uid + "_lg", x1: "0", y1: "0", x2: "1", y2: "1" }, defs);
            el("stop", { offset: "0%", "stop-color": "#1a3b2e", "stop-opacity": "0.52" }, lg);
            el("stop", { offset: "48%", "stop-color": "#081410", "stop-opacity": "0.34" }, lg);
            el("stop", { offset: "100%", "stop-color": "#10281e", "stop-opacity": "0.65" }, lg);
            // Eye clipPath so lids clamp cleanly over the pure-black iris & green reflection
            const ec = el("clipPath", { id: uid + "_ec" }, defs);
            const eyeClipP = el("path", {}, ec);

            const bgWash = el("rect", { x: -120, y: -120, width: 2160, height: 1320, fill: `url(#${uid}_vg)` }, root);
            const rigG = el("g", {}, root);
            // Subtle sunlit dust motes drifting across the overpass air
            const motes = Array.from({ length: 18 }, () => el("circle", { fill: "#fff2d0", opacity: 0 }, rigG));

            // Back hair volume + black leather biker vest shoulder silhouette (lower-left)
            const hairCol = o.hairColor || "#3d281a";
            el("path", { d: "M-80,1080 L-80,780 Q130,720 340,765 L520,860 L580,1080 Z", fill: "#181a1d", stroke: INK, "stroke-width": 10, "stroke-linejoin": "round" }, rigG);
            el("path", { d: "M270,760 L375,850 L290,940 L215,820 Z", fill: "#26292e", stroke: INK, "stroke-width": 7, "stroke-linejoin": "round" }, rigG);
            // Bold stick-figure head silhouette (massive ECU scale, crisp white face, bold pure-black outline!)
            el("path", { d: "M120,160 C470,70 860,180 915,495 C955,725 815,935 520,975 C230,1010 50,820 40,540 C30,330 70,210 120,160 Z", fill: "#f7f6f2", stroke: INK, "stroke-width": 14, "stroke-linejoin": "round" }, rigG);
            // Subtle cool shadow crescent on left cheek/jaw for cinematic chiaroscuro depth (stays clean H2 white on focal right side!)
            el("path", { d: "M115,240 C75,450 95,770 365,945 C195,910 68,750 56,535 C48,370 80,285 115,240 Z", fill: "#d8dce0", opacity: 0.45 }, rigG);

            // Narrowing eye assembly (clipped by dynamic eyelid aperture!)
            const eyeOpenG = el("g", { "clip-path": `url(#${uid}_ec)` }, rigG);
            el("rect", { x: 560, y: 400, width: 320, height: 260, fill: "#ffffff" }, eyeOpenG);
            const iris = el("circle", { cx: 742, cy: 525, r: 54, fill: "#111316" }, eyeOpenG);
            const pupil = el("circle", { cx: 746, cy: 525, r: 24, fill: "#050708" }, eyeOpenG);
            const eyeSpec = el("circle", { cx: 726, cy: 506, r: 9, fill: "#ffffff", opacity: 0.85 }, eyeOpenG);
            // Neon-green optic dot reflection shimmering RIGHT inside his eye!
            const eyeGreenHalo = el("circle", { cx: 756, cy: 525, r: 28, fill: `url(#${uid}_gr)` }, eyeOpenG);
            const eyeGreenCore = el("circle", { cx: 756, cy: 525, r: 6.5, fill: "#dcffe8" }, eyeOpenG);

            // Bold upper & lower eyelid ink strokes + furrowing brow
            const upperLid = el("path", { fill: "none", stroke: INK, "stroke-width": 13, "stroke-linecap": "round" }, rigG);
            const lowerLid = el("path", { fill: "none", stroke: INK, "stroke-width": 9, "stroke-linecap": "round" }, rigG);
            const brow = el("path", { fill: "none", stroke: INK, "stroke-width": 16, "stroke-linecap": "round" }, rigG);
            const crease = el("path", { fill: "none", stroke: "#8a8f96", "stroke-width": 4, "stroke-linecap": "round", opacity: 0.65 }, rigG);

            // Layered shaggy dark-brown biker hair locks (sweeping across forehead + temple, animated wind sway!)
            const hairG = el("g", {}, rigG);
            el("path", { d: "M65,455 C20,270 155,75 455,62 C730,50 885,180 915,345 L845,320 C780,255 680,235 580,260 L640,340 L515,285 L445,375 L385,290 C285,335 200,455 150,625 L80,585 Z", fill: hairCol, stroke: INK, "stroke-width": 11, "stroke-linejoin": "round" }, hairG);
            const hairLocks = [
              el("path", { fill: hairCol, stroke: INK, "stroke-width": 9, "stroke-linejoin": "round" }, hairG),
              el("path", { fill: shadeHex(hairCol, 0.8), stroke: INK, "stroke-width": 8, "stroke-linejoin": "round" }, hairG),
              el("path", { fill: shadeHex(hairCol, 1.15), stroke: INK, "stroke-width": 7, "stroke-linejoin": "round" }, hairG),
            ];

            // Foreground Right: Silhouetted tactical crossbow optic tube & bevelled glowing reflex lens
            const opticG = el("g", {}, root);
            // Crossbow stock & top rail rising diagonally from bottom-right
            el("path", { d: "M995,775 L1960,670 L1960,1080 L1035,1080 Z", fill: "#191c20", stroke: INK, "stroke-width": 10, "stroke-linejoin": "round" }, opticG);
            el("path", { d: "M1045,745 L1960,645 L1960,695 L1030,795 Z", fill: "#2e333a", stroke: INK, "stroke-width": 7 }, opticG);
            // Scope riser mount & cylindrical body extending from right edge to the eye
            el("path", { d: "M1195,695 L1390,672 L1390,745 L1195,768 Z", fill: "#25292f", stroke: INK, "stroke-width": 7 }, opticG);
            el("path", { d: "M1070,315 L1960,235 L1960,725 L1070,695 Z", fill: "#1b1f24", stroke: INK, "stroke-width": 10, "stroke-linejoin": "round" }, opticG);
            // Metallic top specular streak + windage turret knob
            el("path", { d: "M1120,342 L1960,268 L1960,305 L1120,375 Z", fill: "#38404a", opacity: 0.72 }, opticG);
            el("path", { d: "M1455,215 L1575,205 L1575,275 L1455,286 Z", fill: "#2a2f36", stroke: INK, "stroke-width": 7, "stroke-linejoin": "round" }, opticG);
            // Bevelled circular ocular eyepiece lens facing the eye (left side of tube, foreshortened ellipse!)
            el("ellipse", { cx: 1075, cy: 505, rx: 118, ry: 192, fill: "#14181c", stroke: INK, "stroke-width": 12 }, opticG);
            el("ellipse", { cx: 1075, cy: 505, rx: 98, ry: 168, fill: `url(#${uid}_lg)`, stroke: "#3b4642", "stroke-width": 4 }, opticG);
            // Subtle optic glass reflection diagonal streak
            el("path", { d: "M1010,395 L1115,355 L1135,380 L1022,425 Z", fill: "#c8ffe0", opacity: 0.16 }, opticG);
            // Glowing green reflex reticle inside the eyepiece glass!
            const retCross = el("path", { fill: "none", stroke: "#28f066", "stroke-width": 2.4, opacity: 0.65 }, opticG);
            const retRing = el("ellipse", { cx: 1072, cy: 508, rx: 28, ry: 44, fill: "none", stroke: "#2eff68", "stroke-width": 2.2, opacity: 0.55 }, opticG);
            const retHalo = el("circle", { cx: 1072, cy: 508, r: 44, fill: `url(#${uid}_gr)` }, opticG);
            const retDot = el("circle", { cx: 1072, cy: 508, r: 7.5, fill: "#e8fff0" }, opticG);
            // Subtle green spill light cast onto the bridge of the nose & brow!
            const faceSpill = el("circle", { cx: 880, cy: 515, r: 145, fill: `url(#${uid}_gr)`, opacity: 0.28 }, rigG);

            return { mode, root, bgWash, rigG, opticG, eyeClipP, iris, pupil, eyeSpec, eyeGreenHalo, eyeGreenCore, upperLid, lowerLid, brow, crease, hairLocks, retCross, retRing, retHalo, retDot, faceSpill, motes };
          }

          // ---------------- MODE "release": Slow-Mo Macro Trigger Squeeze + Bowstring Whip + Bolt Launch!
          const rg = el("radialGradient", { id: uid + "_rvg", cx: "55%", cy: "50%", r: "68%" }, defs);
          el("stop", { offset: "0%", "stop-color": "#090d12", "stop-opacity": "0.14" }, rg);
          el("stop", { offset: "65%", "stop-color": "#070b10", "stop-opacity": "0.62" }, rg);
          el("stop", { offset: "100%", "stop-color": "#020305", "stop-opacity": "0.94" }, rg);
          const sf = el("radialGradient", { id: uid + "_sf" }, defs);
          el("stop", { offset: "0%", "stop-color": "#ffffff", "stop-opacity": "1" }, sf);
          el("stop", { offset: "35%", "stop-color": "#c6eeff", "stop-opacity": "0.8" }, sf);
          el("stop", { offset: "100%", "stop-color": "#6cc4ff", "stop-opacity": "0" }, sf);

          el("rect", { x: -120, y: -120, width: 2160, height: 1320, fill: `url(#${uid}_rvg)` }, root);
          const sceneG = el("g", {}, root);

          // Upper & lower curved carbon-steel crossbow prod limbs (animated unbending on release!)
          const limbTop = el("path", { fill: "#282e35", stroke: INK, "stroke-width": 8, "stroke-linejoin": "round" }, sceneG);
          const limbBot = el("path", { fill: "#20252b", stroke: INK, "stroke-width": 8, "stroke-linejoin": "round" }, sceneG);
          const camTop = el("circle", { r: 22, fill: "#4b545e", stroke: INK, "stroke-width": 6 }, sceneG);
          const camBot = el("circle", { r: 22, fill: "#3e464f", stroke: INK, "stroke-width": 6 }, sceneG);

          // Crossbow stock, trigger guard, tactical receiver & machined flight rail
          el("path", { d: "M-120,590 L380,535 L580,545 L620,665 L495,705 L380,670 L185,785 L-120,835 Z", fill: "#1e2227", stroke: INK, "stroke-width": 9, "stroke-linejoin": "round" }, sceneG);
          // Trigger guard loop
          el("path", { d: "M375,660 C385,758 430,785 520,765 C575,752 605,715 612,658", fill: "none", stroke: "#2b3138", "stroke-width": 16, "stroke-linecap": "round" }, sceneG);
          el("path", { d: "M375,660 C385,758 430,785 520,765 C575,752 605,715 612,658", fill: "none", stroke: INK, "stroke-width": 5, "stroke-linecap": "round" }, sceneG);
          // Curved steel trigger blade + gloved biker grip hand & forefinger squeezing it!
          el("path", { d: "M175,770 C215,675 290,645 365,675 C395,705 385,785 330,835 L205,865 Z", fill: "#181b1f", stroke: "#5c646e", "stroke-width": 4.5, "stroke-linejoin": "round" }, sceneG);
          const trig = el("path", { fill: "#a4b0bc", stroke: INK, "stroke-width": 5, "stroke-linejoin": "round" }, sceneG);
          const finger = el("path", { fill: "none", stroke: INK, "stroke-width": 28, "stroke-linecap": "round", "stroke-linejoin": "round" }, sceneG);
          const fingerHi = el("path", { fill: "none", stroke: "#48505a", "stroke-width": 12, "stroke-linecap": "round", "stroke-linejoin": "round" }, sceneG);
          // Machined crossbow barrel / rail + front steel foot stirrup
          el("path", { d: "M240,468 L1380,468 L1410,505 L1385,575 L560,575 L350,555 L240,545 Z", fill: "#363c44", stroke: INK, "stroke-width": 8, "stroke-linejoin": "round" }, sceneG);
          el("path", { d: "M320,482 L1370,482 L1370,502 L320,502 Z", fill: "#5a636e" }, sceneG); // machined steel groove glint
          // Optic rail + silhouetted scope base above receiver
          el("path", { d: "M320,395 L810,395 L830,455 L300,455 Z", fill: "#1a1e23", stroke: INK, "stroke-width": 7, "stroke-linejoin": "round" }, sceneG);
          el("path", { d: "M1345,452 L1495,432 L1520,500 L1495,585 L1345,565", fill: "none", stroke: "#23282e", "stroke-width": 16, "stroke-linejoin": "round" }, sceneG);

          // Live elastic bowstring (S-wave whip!)
          const stringGlow = el("path", { fill: "none", stroke: "#d6eeff", "stroke-width": 11, "stroke-linecap": "round", opacity: 0 }, sceneG);
          const stringEl = el("path", { fill: "none", stroke: "#e4e6e8", "stroke-width": 5.5, "stroke-linecap": "round" }, sceneG);
          const stringInk = el("path", { fill: "none", stroke: INK, "stroke-width": 9, "stroke-linecap": "round", opacity: 0.7 }, sceneG);

          // Hero steel bolt launching off the rail (with 3 spinning white vanes + bevelled broadhead!)
          const boltG = el("g", {}, sceneG);
          el("path", { d: "M-440,-10 L290,-8 L290,8 L-440,10 Z", fill: "#515b66", stroke: INK, "stroke-width": 5 }, boltG);
          el("path", { d: "M-430,-4.5 L285,-3.5", stroke: "#e4eef7", "stroke-width": 3.5, "stroke-linecap": "round" }, boltG);
          el("path", { d: "M282,-24 L405,0 L282,24 L305,0 Z", fill: "#d2dce6", stroke: INK, "stroke-width": 5.5, "stroke-linejoin": "round" }, boltG);
          el("path", { d: "M304,-9 L392,0 L304,0 Z", fill: "#ffffff", opacity: 0.85 }, boltG);
          const bVanes = [0, 1, 2].map(() => el("path", { fill: "#f4f3ee", stroke: INK, "stroke-width": 4.2, "stroke-linejoin": "round" }, boltG));
          const bWake = el("path", { fill: "none", stroke: "#e4f4ff", "stroke-width": 4, "stroke-linecap": "round", opacity: 0 }, boltG);

          // Sear spark flash + 3 concentric air-compression shock rings + 26 flying oil/dust sparks!
          const searFlash = el("circle", { cx: 430, cy: 486, r: 58, fill: `url(#${uid}_sf)`, opacity: 0 }, sceneG);
          const shockRings = [0, 1, 2].map(() => el("ellipse", { fill: "none", stroke: "#e6f6ff", "stroke-width": 4, opacity: 0 }, sceneG));
          const sparks = Array.from({ length: 26 }, () => el("path", { fill: "none", "stroke-linecap": "round", opacity: 0 }, sceneG));

          return { mode, root, sceneG, limbTop, limbBot, camTop, camBot, trig, finger, fingerHi, stringInk, stringGlow, stringEl, boltG, bVanes, bWake, searFlash, shockRings, sparks };
        },

        draw(E, o, t, on) {
          E.root.setAttribute("opacity", on ? 1 : 0);
          if (!on) return;
          if (E.mode === "front") {
            const nt0 = Array.isArray(o.narrow) ? o.narrow[0] : 0.38;
            const nt1 = Array.isArray(o.narrow) ? o.narrow[1] : 1.75;
            const nu = smooth(clamp((t - nt0) / Math.max(0.15, nt1 - nt0), 0, 1));
            const uShot = smooth(clamp(t / Math.max(0.5, o.dur || 2.4), 0, 1));
            // Subtle slow breath settling completely still as he locks on, plus true 2-layer parallax push-in down the barrel!
            const br = (o.breath === false ? 0 : (1 - 0.78 * nu)) * Math.sin(t * 2.4) * 5.0;
            const pushFace = 1 + (o.push ?? 0.085) * uShot;
            const pushBow = 1 + ((o.push ?? 0.085) * 1.65) * uShot;
            E.faceG.setAttribute("transform", `translate(${f1(960 * (1 - pushFace))},${f1(460 * (1 - pushFace) + br)}) scale(${f3(pushFace)})`);
            E.bowG.setAttribute("transform", `translate(${f1(960 * (1 - pushBow))},${f1(560 * (1 - pushBow) + br * 0.55)}) scale(${f3(pushBow)})`);

            // Left off-eye squints tightly shut; left brow clamps firmly down
            const lc = lerp(16, 2, nu);
            E.leftEye.setAttribute("d", `M828,${f1(452 - lc * 0.25)} Q872,${f1(456 + lc * 0.4)} 914,${f1(450 + lc * 0.15)}`);
            E.leftBrow.setAttribute("d", `M816,${f1(lerp(408, 424, nu))} Q868,${f1(lerp(402, 422, nu))} 920,${f1(lerp(420, 434, nu))}`);

            // Right aiming eye (centered dead behind the glowing green-dot optic lens) narrows into a razor sniper squint!
            const topY = lerp(406, 434, nu), botY = lerp(498, 470, nu);
            const lx = 986, rx = 1102, my = 452;
            E.eyeClipP.setAttribute("d", `M${lx},${my} Q1044,${f1(topY - 16)} ${rx},${my} Q1044,${f1(botY + 14)} ${lx},${my} Z`);
            E.rightUpperLid.setAttribute("d", `M${lx - 8},${f1(my + 2)} Q1044,${f1(topY - 18)} ${rx + 8},${my}`);
            E.rightLowerLid.setAttribute("d", `M${lx + 4},${f1(my + 4)} Q1044,${f1(botY + 12)} ${rx - 4},${f1(my + 2)}`);
            E.rightBrow.setAttribute("d", `M984,${f1(lerp(418, 432, nu))} Q1044,${f1(lerp(398, 418, nu))} 1108,${f1(lerp(406, 422, nu))}`);

            // Pulsing neon-green reflex dot shimmering inside both optic glass & aiming cornea!
            const pulse = 0.88 + 0.14 * Math.sin(t * 9.5);
            const swayX = (1 - 0.85 * nu) * Math.sin(t * 4.8) * 2.8, swayY = (1 - 0.85 * nu) * Math.cos(t * 3.9) * 2.2;
            const gx = 1044 + swayX, gy = 452 + swayY;
            E.eyeGreenHalo.setAttribute("cx", f1(gx)); E.eyeGreenHalo.setAttribute("cy", f1(gy));
            E.eyeGreenHalo.setAttribute("r", f1((18 + 9 * nu) * pulse)); E.eyeGreenHalo.setAttribute("opacity", f2(0.75 + 0.25 * nu));
            E.eyeGreenCore.setAttribute("cx", f1(gx)); E.eyeGreenCore.setAttribute("cy", f1(gy));
            E.faceSpill.setAttribute("opacity", f2(0.2 + 0.16 * nu * pulse));

            const rx0 = 1044 + swayX * 1.4, ry0 = 456 + swayY * 1.4;
            E.retCross.setAttribute("d", `M${f1(rx0 - 72)},${f1(ry0)} L${f1(rx0 - 20)},${f1(ry0)} M${f1(rx0 + 20)},${f1(ry0)} L${f1(rx0 + 72)},${f1(ry0)} M${f1(rx0)},${f1(ry0 - 72)} L${f1(rx0)},${f1(ry0 - 20)} M${f1(rx0)},${f1(ry0 + 20)} L${f1(rx0)},${f1(ry0 + 72)}`);
            E.retRing.setAttribute("cx", f1(rx0)); E.retRing.setAttribute("cy", f1(ry0));
            E.retHalo.setAttribute("cx", f1(rx0)); E.retHalo.setAttribute("cy", f1(ry0)); E.retHalo.setAttribute("r", f1(34 * pulse));
            E.retDot.setAttribute("cx", f1(rx0)); E.retDot.setAttribute("cy", f1(ry0));

            // Taut bowstring with subtle 180-lb tension micro-tremor + razor glint star on the steel broadhead tip!
            const tr = Math.sin(t * 52) * (0.9 + nu * 1.4);
            E.frontStr.setAttribute("d", `M152,748 Q560,${f1(712 + tr)} 960,710 Q1360,${f1(712 - tr)} 1768,748`);
            const gl = 18 + 14 * Math.abs(Math.sin(t * 7.5 + 0.6));
            E.tipGlint.setAttribute("d", `M${f1(960 - gl)},712 L960,${f1(712 - gl * 0.22)} L${f1(960 + gl)},712 L960,${f1(712 + gl * 0.22)} Z M960,${f1(712 - gl * 0.9)} L${f1(960 + gl * 0.22)},712 L960,${f1(712 + gl * 0.9)} L${f1(960 - gl * 0.22)},712 Z`);

            // Overpass breeze swaying shaggy dark-brown hair tips
            const w = Math.sin(t * 3.8) * 5.5;
            E.hairLocks[0].setAttribute("d", `M830,275 Q875,315 ${f1(892 + w)},374 Q848,338 806,310 Z`);
            E.hairLocks[1].setAttribute("d", `M965,260 Q1008,305 ${f1(1022 - w * 0.7)},366 Q975,332 938,302 Z`);
            E.hairLocks[2].setAttribute("d", `M1080,272 Q1125,318 ${f1(1148 + w * 1.1)},380 Q1100,342 1062,312 Z`);

            E.motes.forEach((m, i) => {
              const r1 = rndC("fm1" + i), r2 = rndC("fm2" + i);
              const mx = ((r1 * 2100 + t * (26 + 32 * r2)) % 2100) - 90;
              const my = 140 + r2 * 800 + Math.sin(t * 2 + i) * 14;
              m.setAttribute("cx", f1(mx)); m.setAttribute("cy", f1(my));
              m.setAttribute("r", f1(2 + 3.2 * r1));
              m.setAttribute("opacity", f2(0.18 + 0.34 * Math.sin(t * 3 + i * 1.7) ** 2));
            });
            return;
          }

          if (E.mode === "eye") {
            const nt0 = Array.isArray(o.narrow) ? o.narrow[0] : 0.35;
            const nt1 = Array.isArray(o.narrow) ? o.narrow[1] : 1.65;
            const nu = smooth(clamp((t - nt0) / Math.max(0.15, nt1 - nt0), 0, 1));
            // Slow breathing that settles flat as he locks in on the target
            const br = (o.breath === false ? 0 : (1 - 0.72 * nu)) * Math.sin(t * 2.4) * 5.5;
            const push = 1 + (o.push ?? 0.085) * smooth(clamp(t / Math.max(0.5, o.dur || 2.8), 0, 1));
            E.rigG.setAttribute("transform", `translate(${f1(960 * (1 - push) - nu * 14)},${f1(540 * (1 - push) + br)}) scale(${f3(push)})`);
            E.opticG.setAttribute("transform", `translate(${f1(960 * (1 - push) - nu * 26)},${f1(540 * (1 - push) + br * 0.65)}) scale(${f3(push * 1.01)})`);

            // Animated eyelid narrowing (wide focused → razor squint!)
            const topY = lerp(455, 502, nu), botY = lerp(595, 550, nu);
            const lx = 635, rx = 835, my = 526;
            const lidD = `M${lx},${my} Q738,${f1(topY - 26)} ${rx},${f1(my - 4)} Q738,${f1(botY + 22)} ${lx},${my} Z`;
            E.eyeClipP.setAttribute("d", lidD);
            E.upperLid.setAttribute("d", `M${lx - 14},${f1(my + 2)} Q738,${f1(topY - 28)} ${rx + 14},${f1(my - 6)}`);
            E.lowerLid.setAttribute("d", `M${lx + 6},${f1(my + 6)} Q738,${f1(botY + 20)} ${rx - 4},${f1(my + 2)}`);
            // Intense furrowed brow dropping down toward eye
            const bY0 = lerp(418, 466, nu), bY1 = lerp(395, 434, nu);
            E.brow.setAttribute("d", `M610,${f1(bY1)} Q735,${f1(bY0 - 10)} 858,${f1(bY0 + 18)}`);
            E.crease.setAttribute("d", `M845,${f1(bY0 - 18)} Q860,${f1(bY0 + 8)} 848,${f1(bY0 + 30)}`);

            // Micro-saccade focus lock + pulsing neon-green dot inside eye & optic glass
            const lockSway = (1 - 0.85 * nu) * Math.sin(t * 5.2) * 3.5;
            const gx = 756 + lockSway, gy = 524 + Math.cos(t * 4.1) * (1 - 0.8 * nu) * 2.2;
            const pulse = 0.88 + 0.14 * Math.sin(t * 9.5);
            E.eyeGreenHalo.setAttribute("cx", f1(gx)); E.eyeGreenHalo.setAttribute("cy", f1(gy));
            E.eyeGreenHalo.setAttribute("r", f1((22 + 12 * nu) * pulse)); E.eyeGreenHalo.setAttribute("opacity", f2(0.75 + 0.25 * nu));
            E.eyeGreenCore.setAttribute("cx", f1(gx)); E.eyeGreenCore.setAttribute("cy", f1(gy));
            E.eyeGreenCore.setAttribute("r", f1((5.5 + 2.2 * nu) * pulse));
            E.faceSpill.setAttribute("opacity", f2(0.22 + 0.18 * nu * pulse));

            const rx0 = 1072 + lockSway * 1.6, ry0 = 508 + Math.cos(t * 3.7) * (1 - 0.82 * nu) * 4;
            E.retCross.setAttribute("d", `M${f1(rx0 - 82)},${f1(ry0)} L${f1(rx0 - 20)},${f1(ry0)} M${f1(rx0 + 20)},${f1(ry0)} L${f1(rx0 + 82)},${f1(ry0)} M${f1(rx0)},${f1(ry0 - 110)} L${f1(rx0)},${f1(ry0 - 22)} M${f1(rx0)},${f1(ry0 + 22)} L${f1(rx0)},${f1(ry0 + 122)}`);
            E.retRing.setAttribute("cx", f1(rx0)); E.retRing.setAttribute("cy", f1(ry0));
            E.retHalo.setAttribute("cx", f1(rx0)); E.retHalo.setAttribute("cy", f1(ry0)); E.retHalo.setAttribute("r", f1(44 * pulse));
            E.retDot.setAttribute("cx", f1(rx0)); E.retDot.setAttribute("cy", f1(ry0));

            // Overpass breeze gently swaying shaggy hair tips
            const w = Math.sin(t * 3.8) * 6;
            E.hairLocks[0].setAttribute("d", `M510,235 Q640,260 ${f1(745 + w)},358 Q655,315 545,305 Z`);
            E.hairLocks[1].setAttribute("d", `M350,245 Q440,320 ${f1(485 - w * 0.6)},410 Q405,355 320,310 Z`);
            E.hairLocks[2].setAttribute("d", `M680,175 Q805,210 ${f1(895 + w * 1.1)},315 Q825,270 725,245 Z`);

            E.motes.forEach((m, i) => {
              const r1 = rndC("em1" + i), r2 = rndC("em2" + i);
              const mx = ((r1 * 2100 + t * (28 + 34 * r2)) % 2100) - 90;
              const my = 140 + r2 * 800 + Math.sin(t * 2 + i) * 14;
              m.setAttribute("cx", f1(mx)); m.setAttribute("cy", f1(my));
              m.setAttribute("r", f1(2 + 3.5 * r1));
              m.setAttribute("opacity", f2(0.18 + 0.34 * Math.sin(t * 3 + i * 1.7) ** 2));
            });
            return;
          }

          // ---------------- MODE "release": Slow-Mo Macro Trigger Pull → Elastic String Whip → Bolt Launch!
          const t0 = o.at ?? 0.05, tFire = o.fire ?? 1.05, dur = Math.max(0.6, o.dur ?? 2.2);
          const sq = smooth(clamp((t - t0) / Math.max(0.18, tFire - t0), 0, 1));
          const fired = t >= tFire, tau = Math.max(0, t - tFire);
          const recoil = fired ? Math.exp(-tau * 7.5) * Math.sin(tau * 34) * 10 : 0;
          const push = 1 + 0.1 * sq + (fired ? 0.04 * smooth(clamp(tau / 0.5, 0, 1)) : 0);
          const panX = fired ? -smooth(clamp(tau / 0.8, 0, 1)) * 95 : 0;
          E.sceneG.setAttribute("transform", `translate(${f1(960 * (1 - push) + panX - recoil)},${f1(540 * (1 - push))}) rotate(${f2(-5.5 + recoil * 0.08)},960,540) scale(${f3(push)})`);

          // Trigger blade & forefinger squeeze
          const pull = fired ? 1 : sq;
          const tx = 482 - pull * 28;
          E.trig.setAttribute("d", `M488,650 Q${f1(tx - 6)},695 ${f1(tx + 12)},736 L${f1(tx + 26)},726 Q${f1(tx + 12)},692 504,650 Z`);
          const fx = 502 - pull * 26;
          E.finger.setAttribute("d", `M300,725 L395,705 L${f1(fx)},704`);
          E.fingerHi.setAttribute("d", `M305,721 L395,701 L${f1(fx - 2)},700`);

          // Prod limb flexure (0 = full draw bent back, 1 = snapped forward with spring overshoot!)
          const relU = fired ? clamp(tau / 0.28, 0, 1) : 0;
          const limbSnap = fired ? (1 - Math.pow(1 - relU, 2.4) + Math.exp(-tau * 7.5) * Math.sin(tau * 42) * 0.12) : 0;
          const tipX = lerp(915, 1295, limbSnap), tipYTop = lerp(190, 140, limbSnap), tipYBot = lerp(835, 885, limbSnap);
          E.limbTop.setAttribute("d", `M1330,475 Q${f1(lerp(1275, 1345, limbSnap))},295 ${f1(tipX)},${f1(tipYTop)} L${f1(tipX - 24)},${f1(tipYTop + 14)} Q${f1(lerp(1235, 1305, limbSnap))},310 1285,475 Z`);
          E.limbBot.setAttribute("d", `M1330,552 Q${f1(lerp(1275, 1345, limbSnap))},730 ${f1(tipX)},${f1(tipYBot)} L${f1(tipX - 24)},${f1(tipYBot - 14)} Q${f1(lerp(1235, 1305, limbSnap))},715 1285,552 Z`);
          E.camTop.setAttribute("cx", f1(tipX)); E.camTop.setAttribute("cy", f1(tipYTop));
          E.camBot.setAttribute("cx", f1(tipX)); E.camBot.setAttribute("cy", f1(tipYBot));

          // Bowstring center x & live S-wave elastic vibration
          const strRest = 1285, strDraw = 435;
          const strX = fired ? lerp(strDraw, strRest, clamp(tau / 0.24, 0, 1)) + Math.exp(-tau * 4.2) * Math.sin(tau * 48) * 58 : strDraw + Math.sin(t * 58) * (1.2 + sq * 2.2);
          const wave = fired ? Math.exp(-tau * 3.8) * Math.sin(tau * 56) * 44 : 0;
          const sPath = `M${f1(tipX)},${f1(tipYTop)} Q${f1(lerp(tipX, strX, 0.5) + wave)},${f1(lerp(tipYTop, 488, 0.5))} ${f1(strX)},488 Q${f1(lerp(tipX, strX, 0.5) - wave)},${f1(lerp(tipYBot, 488, 0.5))} ${f1(tipX)},${f1(tipYBot)}`;
          E.stringInk.setAttribute("d", sPath);
          E.stringEl.setAttribute("d", sPath);
          E.stringGlow.setAttribute("d", sPath);
          E.stringGlow.setAttribute("opacity", fired ? f2(clamp(0.75 * Math.exp(-tau * 3.5), 0, 0.75)) : "0");

          // Steel bolt accelerating smoothly off the rail & starting its axial spin!
          const boltSlide = fired ? Math.pow(tau / 0.58, 1.55) * 1450 : 0;
          const bx = 875 + boltSlide, by = 488;
          E.boltG.setAttribute("transform", `translate(${f1(bx)},${f1(by)})`);
          const spin = fired ? Math.pow(tau, 1.35) * 20 : 0.22;
          for (let i = 0; i < 3; i++) {
            const ph = spin + (i * Math.PI * 2) / 3, h = Math.sin(ph) * 44, vis = Math.abs(h) > 3;
            E.bVanes[i].setAttribute("opacity", vis ? f2(0.78 + 0.22 * Math.abs(Math.sin(ph))) : "0");
            if (vis) E.bVanes[i].setAttribute("d", `M-430,${f1(Math.sign(h) * 8)} L-395,${f1(h)} L-285,${f1(h * 0.8)} L-265,${f1(Math.sign(h) * 6)} Z`);
          }
          E.bWake.setAttribute("d", `M-445,-20 Q${f1(-580 - boltSlide * 0.12)},${f1(-32 + Math.sin(tau * 36) * 8)} ${f1(-720 - boltSlide * 0.18)},-24 M-445,20 Q${f1(-560 - boltSlide * 0.12)},${f1(32 - Math.sin(tau * 34) * 8)} ${f1(-700 - boltSlide * 0.18)},24`);
          E.bWake.setAttribute("opacity", fired ? f2(clamp(tau / 0.15, 0, 0.7)) : "0");

          // Sear spark flash at launch
          const sfOp = fired && tau < 0.18 ? Math.pow(1 - tau / 0.18, 1.6) : 0;
          E.searFlash.setAttribute("opacity", f2(sfOp));
          E.searFlash.setAttribute("r", f1(34 + tau * 360));

          // 3 concentric translucent Mach air-compression shock rings erupting off rail mouth!
          E.shockRings.forEach((rk, i) => {
            const dt = tau - (0.04 + i * 0.085);
            if (!fired || dt < 0 || dt > 0.65) { rk.setAttribute("opacity", "0"); return; }
            const u = dt / 0.65;
            const cx = lerp(1140 + i * 115, 1420 + i * 130, u);
            rk.setAttribute("cx", f1(cx)); rk.setAttribute("cy", "488");
            rk.setAttribute("rx", f1(14 + u * 52)); rk.setAttribute("ry", f1(32 + u * (155 + i * 28)));
            rk.setAttribute("stroke-width", f1(Math.max(1.2, (5.5 - i * 0.8) * (1 - u))));
            rk.setAttribute("opacity", f2(0.76 * (1 - u) * Math.min(1, dt / 0.05)));
          });

          // 26 oil/dust micro-sparks bursting forward off the rail groove
          E.sparks.forEach((sp, i) => {
            if (!fired) { sp.setAttribute("opacity", "0"); return; }
            const r1 = rndC("rs1" + i), r2 = rndC("rs2" + i), dt = tau - r1 * 0.09, life = 0.45 + 0.55 * r2;
            if (dt < 0 || dt > life) { sp.setAttribute("opacity", "0"); return; }
            const u = dt / life, sx0 = 460 + r1 * 880, sy0 = 488 + (r2 - 0.5) * 26;
            const vx = 420 + r1 * 980, vy = (r2 - 0.5) * 440;
            const px = sx0 + vx * dt * (1 - 0.25 * u), py = sy0 + vy * dt + 160 * dt * dt;
            const tail = 14 + 34 * r1 * (1 - u * 0.5);
            sp.setAttribute("d", `M${f1(px)},${f1(py)} L${f1(px - tail)},${f1(py - vy * 0.025)}`);
            sp.setAttribute("stroke", i % 3 === 0 ? "#ffffff" : i % 3 === 1 ? "#ffd98a" : "#ccecff");
            sp.setAttribute("stroke-width", f1(1.6 + 2.2 * (1 - u)));
            sp.setAttribute("opacity", f2(0.88 * (1 - u)));
          });
          void dur;
        },
      };
    }

    // ================================================================ 2. `OBJ.bolt_cam` v2 UPGRADE (`mode: "bullet_time"`)
    // Wraps existing `OBJ.bolt_cam` so non-bullet_time shots remain 100% byte-identical!
    const origBolt = OBJ.bolt_cam;

    // Tiny clean 3-D camera & projection helper for the orbiting bullet-time chase camera
    const vSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const vDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const vCross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const vNorm = (a) => { const L = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / L, a[1] / L, a[2] / L]; };

    function makeCam3D(yawDeg, pitchDeg, dist, fLen, cx, cy, sc) {
      const y = yawDeg * D2R, p = pitchDeg * D2R;
      const pos = [dist * Math.cos(p) * Math.cos(y), dist * Math.sin(p), dist * Math.cos(p) * Math.sin(y)];
      const fwd = vNorm([-pos[0], -pos[1], -pos[2]]);
      const right = vNorm(vCross([0, 1, 0], fwd));
      const up = vCross(fwd, right);
      return {
        pos, fwd, right, up, fLen, cx, cy, sc,
        proj(pt) {
          const d = vSub(pt, pos);
          const z = vDot(d, fwd);
          if (z < 18) return null;
          const x = vDot(d, right), yv = vDot(d, up);
          const k = (fLen * sc) / z;
          return [cx + x * k, cy - yv * k, z, k];
        },
      };
    }

    // Transform & shade a 3-D wrecked car box-sedan passing solidly ON the highway deck under/beside the bullet-time bolt
    function buildCarFaces(carPos, yawDeg, rollDeg, col) {
      const cy = Math.cos(yawDeg * D2R), sy = Math.sin(yawDeg * D2R);
      const cr = Math.cos(rollDeg * D2R), sr = Math.sin(rollDeg * D2R);
      const X = (p) => {
        const rx = p[0], ry = p[1] * cr - p[2] * sr, rz = p[1] * sr + p[2] * cr;
        return [carPos[0] + rx * cy + rz * sy, carPos[1] + ry, carPos[2] - rx * sy + rz * cy];
      };
      const G = (p) => [carPos[0] + p[0] * cy + p[2] * sy, carPos[1] + 2, carPos[2] - p[0] * sy + p[2] * cy];
      // Sedan dimensions in 3D bolt-space units (massive beside a 320-unit bolt!)
      const L = 330, W = 132, H0 = 26, H1 = 104, H2 = 172;
      const b = [
        [-L, H0, -W], [L, H0, -W], [L, H0, W], [-L, H0, W],
        [-L, H1, -W], [L, H1, -W], [L, H1, W], [-L, H1, W],
        [-L * 0.56, H2, -W * 0.78], [L * 0.34, H2, -W * 0.78], [L * 0.34, H2, W * 0.78], [-L * 0.56, H2, W * 0.78],
        [-L * 0.68, H1, -W * 0.92], [L * 0.52, H1, -W * 0.92], [L * 0.52, H1, W * 0.92], [-L * 0.68, H1, W * 0.92],
      ].map(X);
      const colTop = shadeHex(col, 1.12), colSide = shadeHex(col, 0.82), colDark = shadeHex(col, 0.56), glass = "#1b242c";
      return [
        // grounded dark drop-shadow flat on asphalt deck right underneath the tyres
        { pts: [G([-L * 1.06, 0, -W * 1.12]), G([L * 1.06, 0, -W * 1.12]), G([L * 1.06, 0, W * 1.12]), G([-L * 1.06, 0, W * 1.12])], fill: "#101216", shadow: true },
        // lower chassis + hood + trunk
        { pts: [b[4], b[5], b[6], b[7]], fill: colTop },
        { pts: [b[0], b[1], b[5], b[4]], fill: colSide },
        { pts: [b[3], b[2], b[6], b[7]], fill: colDark },
        { pts: [b[1], b[2], b[6], b[5]], fill: colDark },
        { pts: [b[0], b[3], b[7], b[4]], fill: colDark },
        // upper cabin greenhouse + shattered dark windshield & roof
        { pts: [b[8], b[9], b[10], b[11]], fill: colTop },
        { pts: [b[13], b[14], b[10], b[9]], fill: glass },  // windshield
        { pts: [b[12], b[15], b[11], b[8]], fill: glass },  // rear glass
        { pts: [b[12], b[13], b[9], b[8]], fill: glass },   // side glass L
        { pts: [b[15], b[14], b[10], b[11]], fill: glass }, // side glass R
      ];
    }

    function targetHeadPos(S, o) {
      if (o.target && S && S.actors && S.actors[o.target]) {
        const A = S.actors[o.target], c = A.cur;
        if (c && A.J && A.J.head && A.J.head.c) {
          const hs = (c.rideS || c.sNow || scaleAt(S.plate, c.y, c.x)) * ((A.spec && A.spec.height) || 1);
          const f = c.face || 1;
          return {
            x: c.x + f * A.J.head.c[0] * hs,
            y: c.y + A.J.head.c[1] * hs,
            ang: (A.J.head.ang || 0) * f,
            s: hs,
            face: f,
          };
        }
      }
      const p = o.targetHead || [1360, 690];
      return { x: p[0], y: p[1], ang: 0, s: 1.0, face: -1 };
    }

    const DEFAULT_CARS = [
      { p0: 0.06, p1: 0.34, y: -235, z: -265, yaw: 14, roll: 2, color: "#526374" },
      { p0: 0.28, p1: 0.56, y: -235, z: 270, yaw: -22, roll: -2, color: "#7d453c" },
      { p0: 0.48, p1: 0.76, y: -235, z: -235, yaw: 16, roll: 3, color: "#3d434a" },
    ];

    function makeBulletTime(g, o) {
      const S = o._stage; if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g);
      const root = el("g", {}, g);
      const uid = "bt42_" + Math.floor(rndC("bt" + String(o.id || "") + (o.hit || 3)) * 1e6);
      const defs = el("defs", {}, root);
      // 3-D Highway Chase Corridor gradients (keeps wrecked cars solidly on asphalt during p=0..0.66, then clears cleanly into the live garage doorway!)
      const cSky = el("linearGradient", { id: uid + "_sky", x1: "0", y1: "0", x2: "0", y2: "1" }, defs);
      el("stop", { offset: "0%", "stop-color": "#4f6275" }, cSky);
      el("stop", { offset: "62%", "stop-color": "#b7a38c" }, cSky);
      el("stop", { offset: "100%", "stop-color": "#d8bc95" }, cSky);
      const cRd = el("linearGradient", { id: uid + "_rd", x1: "0", y1: "0", x2: "0", y2: "1" }, defs);
      el("stop", { offset: "0%", "stop-color": "#60646b" }, cRd);
      el("stop", { offset: "100%", "stop-color": "#34373d" }, cRd);
      const vf = el("radialGradient", { id: uid + "_vf", cx: "54%", cy: "48%", r: "68%" }, defs);
      el("stop", { offset: "0%", "stop-color": "#111a24", "stop-opacity": "0.06" }, vf);
      el("stop", { offset: "65%", "stop-color": "#091018", "stop-opacity": "0.38" }, vf);
      el("stop", { offset: "100%", "stop-color": "#03060a", "stop-opacity": "0.84" }, vf);
      const ig = el("radialGradient", { id: uid + "_ig" }, defs);
      el("stop", { offset: "0%", "stop-color": "#ffffff", "stop-opacity": "1" }, ig);
      el("stop", { offset: "35%", "stop-color": "#dff6ff", "stop-opacity": "0.85" }, ig);
      el("stop", { offset: "100%", "stop-color": "#88d4ff", "stop-opacity": "0" }, ig);

      // 3-D Highway Corridor layer (sky, distant smoke, asphalt road deck, rushing 3-D perspective lane stripes & jersey barriers)
      const corrG = el("g", { opacity: 0 }, root);
      const corrSky = el("rect", { x: -120, y: -120, width: 2160, height: 700, fill: `url(#${uid}_sky)` }, corrG);
      const corrSmoke = el("path", { fill: "#444950", opacity: 0.48 }, corrG);
      const corrRoad = el("rect", { x: -120, y: 490, width: 2160, height: 720, fill: `url(#${uid}_rd)` }, corrG);
      const corrHorizon = el("line", { x1: -120, x2: 2040, y1: 490, y2: 490, stroke: "#2d3238", "stroke-width": 4 }, corrG);
      const corrRails = el("path", { fill: "none", stroke: "#8f969e", "stroke-width": 7, opacity: 0.85 }, corrG);
      const corrStripes = Array.from({ length: 12 }, () => el("path", { fill: "#d8c370", opacity: 0 }, corrG));

      const veil = el("rect", { x: -120, y: -120, width: 2160, height: 1320, fill: `url(#${uid}_vf)`, opacity: 0 }, root);
      // Perspective vanishing-point speed streaks + floating sunlit dust motes
      const streaks = Array.from({ length: 34 }, () => el("path", { fill: "none", stroke: "#eef6ff", "stroke-linecap": "round", opacity: 0 }, root));
      const motes = Array.from({ length: 20 }, () => el("circle", { fill: "#fff0cc", opacity: 0 }, root));
      // 3-D sorted polygon pool for the 3 wrecked cars (up to 42 faces incl. grounded asphalt shadows + 9 smoke puffs)
      const carsG = el("g", {}, root);
      const carPolys = Array.from({ length: 44 }, () => el("path", { stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round", opacity: 0 }, carsG));
      const carSmokes = Array.from({ length: 9 }, () => el("circle", { fill: "#484d54", opacity: 0 }, carsG));
      // Double-helix corkscrew air-vortex ribbons + Mach shock-cones
      const fxBack = el("g", {}, root);
      const helixA = el("path", { fill: "none", stroke: "#e2f5ff", "stroke-width": 4.2, "stroke-linecap": "round", opacity: 0 }, fxBack);
      const helixB = el("path", { fill: "none", stroke: "#bfe6ff", "stroke-width": 3.0, "stroke-linecap": "round", opacity: 0 }, fxBack);
      const machA = el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 3.6, opacity: 0 }, fxBack);
      const machB = el("path", { fill: "none", stroke: "#c4ecff", "stroke-width": 2.4, opacity: 0 }, fxBack);
      // 3-D depth-sorted bolt polygon pool (8 shaft facets + 3 broadhead blades + 3 white vanes + nock = 24 polys)
      const boltG = el("g", {}, root);
      const boltPolys = Array.from({ length: 26 }, () => el("path", { stroke: INK, "stroke-linejoin": "round", opacity: 0 }, boltG));
      const tipGlint = el("path", { fill: "#ffffff", opacity: 0 }, boltG);

      // IMPACT LAYER (t >= hit: 2-frame kinetic flash + shock rings + dust plume + sparks + wall-pin concrete cracks/debris + embedded bolt!)
      const impG = el("g", {}, root);
      // Permanent concrete wall-pin crater + 8-branch spiderweb cracks + wall dust: mounted in `S.back` BEHIND all actors so cracks sit
      // directly on the concrete wall behind the zombie's head and NEVER overlap or hide its unconscious face!
      const wallHost = (S && S.back) || impG;
      const wallG = el("g", { opacity: 0 }, wallHost);
      const wallCrater = el("circle", { fill: "#1b1f24", stroke: "#101215", "stroke-width": 2.2 }, wallG);
      const wallCracks = el("path", { fill: "none", stroke: "#1c2026", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, wallG);
      const wallCracksHi = el("path", { fill: "none", stroke: "#cfc9be", "stroke-width": 1.0, "stroke-linecap": "round", opacity: 0.65 }, wallG);
      const wallDust = Array.from({ length: 7 }, () => el("circle", { fill: "#d8d2c6", stroke: "none", opacity: 0 }, wallG));
      // Falling concrete chunks stay in foreground (`impG`) showering down past the shoulder/floor
      const wallDebris = Array.from({ length: 14 }, () => el("polygon", { fill: "#8f897e", stroke: INK, "stroke-width": 1.0, opacity: 0 }, impG));

      const impHalo = el("circle", { fill: `url(#${uid}_ig)`, opacity: 0 }, impG);
      const impStar = el("path", { fill: "#ffffff", stroke: "#bde8ff", "stroke-width": 1.8, opacity: 0 }, impG);
      const impRing1 = el("ellipse", { fill: "none", stroke: "#ffffff", "stroke-width": 4.2, opacity: 0 }, impG);
      const impRing2 = el("ellipse", { fill: "none", stroke: "#cdeeff", "stroke-width": 2.6, opacity: 0 }, impG);
      const impDust = Array.from({ length: 10 }, () => el("circle", { fill: "#e6e2d8", stroke: "#a8a49c", "stroke-width": 1.0, opacity: 0 }, wallG));
      const impSparks = Array.from({ length: 8 }, () => el("path", { fill: "none", stroke: "#fff6cc", "stroke-linecap": "round", opacity: 0 }, impG));
      // Sleek 1:1 realistic hunting crossbow bolt pinned into UPPER FOREHEAD (`-30..0` protruding neatly above the eyes — NEVER covers the face!)
      const stuckG = el("g", { opacity: 0 }, impG);
      // Dark entry point dot right where steel enters upper brow
      el("circle", { cx: 0, cy: 0, r: 1.9, fill: "#16191d" }, stuckG);
      // Sleek tapered steel shaft protruding out of upper forehead (length 29 rig units ≈ 1.3x head diameter, razor thin!)
      el("path", { d: "M-29,-1.35 L0,-1.05 L0,1.05 L-29,1.35 Z", fill: "#434d58", stroke: INK, "stroke-width": 1.05 }, stuckG);
      el("path", { d: "M-27,-0.45 L-1,-0.35", stroke: "#e0ecf6", "stroke-width": 0.7 }, stuckG);
      // Optional steel broadhead exit tip (only visible during mid-air carry BEFORE burying into concrete wall)
      const stuckTip = el("path", { d: "M10,-3.2 L20,0 L10,3.2 L12.5,0 Z", fill: "#dce4ec", stroke: INK, "stroke-width": 1.0 }, stuckG);
      // Compact sharp white fletching vanes near tail (-28..-16, ±5.4 tall) + crimson nock
      el("path", { d: "M-28.5,-1.2 L-24.5,-5.8 L-16.5,-4.4 L-15,-1.0 Z M-28.5,1.2 L-24.5,5.8 L-16.5,4.4 L-15,1.0 Z", fill: "#f6f5f0", stroke: INK, "stroke-width": 0.95, "stroke-linejoin": "round" }, stuckG);
      el("rect", { x: -30.5, y: -1.4, width: 2.4, height: 2.8, fill: "#b8362a", stroke: INK, "stroke-width": 0.65 }, stuckG);

      return { _bt: true, root, corrG, corrSky, corrSmoke, corrRoad, corrHorizon, corrRails, corrStripes, veil, streaks, motes, carPolys, carSmokes, helixA, helixB, machA, machB, boltPolys, tipGlint, impG, wallG, wallCrater, wallCracks, wallCracksHi, wallDebris, wallDust, impHalo, impStar, impRing1, impRing2, impDust, impSparks, stuckG, stuckTip };
    }

    // Shared camera solver so `HOOKS.onCam` and `drawBulletTime` stay 100% locked even during 3.1x extreme close-up wall-pin hold!
    function bulletCamState(S, o, t, baseC) {
      const t0 = o.at ?? 0, tHit = o.hit ?? 3.3, dir = o.dir ?? 1;
      const head = targetHeadPos(S, o);
      const p = clamp((t - t0) / Math.max(0.3, tHit - t0), 0, 1);
      const startP = o.tight ? 0.52 : 0.55;
      const kIn = p < startP ? 0 : smooth(clamp((p - startP) / (1 - startP), 0, 1));
      const zPeak = o.camZoom ?? (o.tight ? 3.1 : 1.48);
      let z = lerp(baseC.z, Math.max(baseC.z, zPeak), kIn);
      // Frame right onto the zombie's face & upper forehead pin!
      let tx = head.x - (o.tight ? 12 : 40) * dir;
      let ty = head.y + (o.tight ? 8 : 45);
      // Post-wall-pin: HOLD tight 3.1x close-up on unconscious pinned face first, then pull smoothly back to full standing silhouette!
      if (o.wall_pin && t > tHit) {
        const pullAt = o.camPullAt ?? (tHit + 0.85), pullDur = o.camPullDur ?? 0.9;
        const kOut = smooth(clamp((t - pullAt) / Math.max(0.15, pullDur), 0, 1));
        const zEnd = o.camPullZoom ?? 1.55;
        z = lerp(z, zEnd, kOut);
        ty = lerp(ty, head.y + 82, kOut);
        tx = lerp(tx, head.x - 32 * dir, kOut);
      }
      const zClamped = Math.max(1, z);
      const x = clamp(lerp(baseC.x, clamp(tx, 260, 1660), kIn * 0.98), 960 / zClamped, 1920 - 960 / zClamped);
      const y = clamp(lerp(baseC.y, clamp(ty, 190, 860), kIn * 0.98), 540 / zClamped, 1080 - 540 / zClamped);
      return { x, y, z: zClamped, head };
    }

    function drawBulletTime(E, o, t, on, S) {
      E.root.setAttribute("opacity", on ? 1 : 0);
      if (!on) return;
      const t0 = o.at ?? 0, tHit = o.hit ?? 3.3, dur = Math.max(0.3, tHit - t0);
      const dir = o.dir ?? 1;
      const head = targetHeadPos(S, o);

      if (t < t0) { E.root.setAttribute("opacity", 0); return; }

      // ---- PHASE B: IMPACT + STANDING WALL-PIN CRACKS/DEBRIS + EMBEDDED BOLT (t >= tHit) ----
      if (t >= tHit) {
        const tau = t - tHit;
        // Hide mid-flight layers cleanly
        E.corrG.setAttribute("opacity", "0");
        E.veil.setAttribute("opacity", "0");
        E.streaks.forEach((e) => e.setAttribute("opacity", "0"));
        E.motes.forEach((e) => e.setAttribute("opacity", "0"));
        E.carPolys.forEach((e) => e.setAttribute("opacity", "0"));
        E.carSmokes.forEach((e) => e.setAttribute("opacity", "0"));
        E.helixA.setAttribute("opacity", "0"); E.helixB.setAttribute("opacity", "0");
        E.machA.setAttribute("opacity", "0"); E.machB.setAttribute("opacity", "0");
        E.boltPolys.forEach((e) => e.setAttribute("opacity", "0"));
        E.tipGlint.setAttribute("opacity", "0");

        // Upper forehead impact point (keeps BOTH closed eyes & slack mouth 100% uncovered and readable!)
        const browX = head.x - dir * 5.2 * head.s, browY = head.y - 5.8 * head.s;
        // Record exact initial contact spot on first hit frame (for dust/shockwave expansion)
        if (!o._hitPt || Math.abs(t - tHit) < 0.04) o._hitPt = [browX, browY, head.s];
        const [ix, iy, isc] = o._hitPt;

        // 2-frame crisp kinetic impact star + radial halo focused tightly at upper forehead (fades rapidly by 0.19s so face stays clear!)
        const fl = tau < 0.068 ? 1 : clamp(1 - (tau - 0.068) / 0.13, 0, 1);
        E.impHalo.setAttribute("cx", f1(ix)); E.impHalo.setAttribute("cy", f1(iy));
        E.impHalo.setAttribute("r", f1((22 + tau * 240) * isc)); E.impHalo.setAttribute("opacity", f2(0.88 * fl));
        if (fl > 0.02) {
          let sd = "";
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * Math.PI * 2 + 0.14, r = (k % 2 ? 7 + tau * 38 : 34 + tau * 175) * isc;
            sd += (k ? "L" : "M") + f1(ix + Math.cos(a) * r) + "," + f1(iy + Math.sin(a) * r);
          }
          E.impStar.setAttribute("d", sd + "Z"); E.impStar.setAttribute("opacity", f2(0.95 * fl));
        } else E.impStar.setAttribute("opacity", "0");

        // 2 crisp expanding air-shockwave rings perpendicular to the bolt entry angle
        const r1u = clamp(tau / 0.30, 0, 1), r2u = clamp((tau - 0.04) / 0.34, 0, 1);
        E.impRing1.setAttribute("cx", f1(ix)); E.impRing1.setAttribute("cy", f1(iy));
        E.impRing1.setAttribute("rx", f1((10 + r1u * 48) * isc)); E.impRing1.setAttribute("ry", f1((18 + r1u * 96) * isc));
        E.impRing1.setAttribute("stroke-width", f1(Math.max(1.0, 4.5 * (1 - r1u)))); E.impRing1.setAttribute("opacity", f2(0.86 * (1 - r1u)));
        E.impRing2.setAttribute("cx", f1(ix + dir * 12 * isc)); E.impRing2.setAttribute("cy", f1(iy));
        E.impRing2.setAttribute("rx", f1((7 + r2u * 34) * isc)); E.impRing2.setAttribute("ry", f1((14 + r2u * 72) * isc));
        E.impRing2.setAttribute("stroke-width", f1(Math.max(0.8, 2.8 * (1 - r2u)))); E.impRing2.setAttribute("opacity", tau > 0.04 ? f2(0.7 * (1 - r2u)) : "0");

        // Cartoon kinetic air-dust plume (drawn in `S.back` behind the head so the face stays 100% sharp!)
        E.impDust.forEach((d, i) => {
          const du = clamp(tau / (0.38 + 0.22 * rndC("id" + i)), 0, 1);
          if (du >= 1) { d.setAttribute("opacity", "0"); return; }
          const ang = (rndC("ia" + i) - 0.5) * 1.6;
          const dist = (18 + rndC("ir" + i) * 78) * isc * (1 - (1 - du) * (1 - du));
          d.setAttribute("cx", f1(ix + Math.cos(ang) * dist * dir));
          d.setAttribute("cy", f1(iy + Math.sin(ang) * dist * 0.7 - du * 12 * isc));
          d.setAttribute("r", f1((5 + 11 * rndC("is" + i) * (0.4 + 0.7 * du)) * isc));
          d.setAttribute("opacity", f2(0.62 * (1 - du)));
        });
        E.impSparks.forEach((sp, i) => {
          const su = clamp(tau / 0.24, 0, 1);
          if (su >= 1) { sp.setAttribute("opacity", "0"); return; }
          const ang = (rndC("ka" + i) - 0.5) * 1.9 + (dir > 0 ? 0 : Math.PI);
          const d0 = (14 + su * (72 + 65 * rndC("kr" + i))) * isc, L = (12 + 18 * (1 - su)) * isc;
          sp.setAttribute("d", `M${f1(ix + Math.cos(ang) * d0)},${f1(iy + Math.sin(ang) * d0)} L${f1(ix + Math.cos(ang) * (d0 - L))},${f1(iy + Math.sin(ang) * (d0 - L))}`);
          sp.setAttribute("stroke-width", f1(Math.max(1.0, 2.2 * isc * (1 - su))));
          sp.setAttribute("opacity", f2(0.92 * (1 - su)));
        });

        // STANDING WALL-PIN: permanent radial concrete spiderweb cracks on `S.back` BEHIND the pinned head + tumbling gravel chunks!
        const wp = o.wall_pin;
        let pinnedNow = false;
        if (wp) {
          const tWall = wp.at ?? (tHit + 0.16);
          if (t >= tWall) {
            pinnedNow = true;
            const wt = t - tWall;
            // Crack center sits squarely behind the zombie's head on the concrete wall!
            const wx = wp.wall_x ?? (head.x + dir * 6 * head.s);
            const wy = wp.wall_y ?? (head.y - 4 * head.s);
            const wsc = head.s;
            E.wallG.setAttribute("opacity", "1");
            E.wallCrater.setAttribute("cx", f1(wx)); E.wallCrater.setAttribute("cy", f1(wy)); E.wallCrater.setAttribute("r", f1(4.5 * wsc));
            // 8 jagged spiderweb fracture branches radiating outward across concrete wall behind the head!
            const grow = clamp(wt / 0.08, 0.25, 1);
            let cd = "", ch = "";
            for (let k = 0; k < 8; k++) {
              const a0 = (k / 8) * Math.PI * 2 + (rndC("wa" + k) - 0.5) * 0.42;
              const L1 = (24 + 30 * rndC("wl" + k)) * wsc * grow;
              const midX = wx + Math.cos(a0 + 0.16) * L1 * 0.52, midY = wy + Math.sin(a0 + 0.16) * L1 * 0.52;
              const endX = wx + Math.cos(a0) * L1, endY = wy + Math.sin(a0) * L1;
              cd += `M${f1(wx)},${f1(wy)} L${f1(midX)},${f1(midY)} L${f1(endX)},${f1(endY)} `;
              ch += `M${f1(wx + 1.2)},${f1(wy + 1.2)} L${f1(midX + 1.2)},${f1(midY + 1.2)} L${f1(endX + 1.2)},${f1(endY + 1.2)} `;
              if (k % 2 === 0 && grow > 0.6) {
                const subA = a0 + (k % 4 === 0 ? 0.55 : -0.55), subL = L1 * 0.42;
                cd += `M${f1(midX)},${f1(midY)} L${f1(midX + Math.cos(subA) * subL)},${f1(midY + Math.sin(subA) * subL)} `;
              }
            }
            E.wallCracks.setAttribute("d", cd); E.wallCracksHi.setAttribute("d", ch);
            // 14 tumbling concrete gravel/plaster chunks spraying OUTWARD from behind the head and falling to the floor!
            const floorY = wp.floor_y ?? (head.y + 165 * wsc);
            E.wallDebris.forEach((db, i) => {
              const r1 = rndC("wd1" + i), r2 = rndC("wd2" + i), life = 0.65 + 0.75 * r2;
              if (wt > life) { db.setAttribute("opacity", "0"); return; }
              const side = i % 2 === 0 ? 1 : -1;
              const vx = (side * (26 + 85 * r1)) * wsc;
              const vy0 = -(35 + 95 * r2) * wsc;
              const px = wx + side * 12 * wsc + vx * wt, py = Math.min(floorY, wy + vy0 * wt + 460 * wsc * wt * wt);
              const sz = (2.2 + 3.4 * r1) * wsc, rot = wt * (260 + 280 * r2);
              const a1 = rot * D2R, a2 = a1 + 2.1, a3 = a1 + 4.2;
              db.setAttribute("points", `${f1(px + Math.cos(a1) * sz)},${f1(py + Math.sin(a1) * sz)} ${f1(px + Math.cos(a2) * sz * 0.8)},${f1(py + Math.sin(a2) * sz * 0.8)} ${f1(px + Math.cos(a3) * sz * 1.1)},${f1(py + Math.sin(a3) * sz * 1.1)}`);
              db.setAttribute("opacity", f2(clamp(1 - (wt / life) * 0.65, 0, 0.92)));
            });
            // Subtle plaster dust drifting down behind the head on `S.back` (never hides the face!)
            E.wallDust.forEach((ds, i) => {
              const r1 = rndC("ws1" + i), r2 = rndC("ws2" + i), du = clamp(wt / (0.85 + 0.55 * r2), 0, 1);
              if (du >= 1) { ds.setAttribute("opacity", "0"); return; }
              const side = i % 2 === 0 ? 1 : -1;
              const px = wx + side * (16 + r1 * 28) * wsc;
              const py = wy + du * (72 + 58 * r2) * wsc;
              ds.setAttribute("cx", f1(px)); ds.setAttribute("cy", f1(py));
              ds.setAttribute("r", f1((6 + 13 * r1 * (0.4 + 0.8 * du)) * wsc));
              ds.setAttribute("opacity", f2(0.45 * (1 - du)));
            });
          } else {
            E.wallG.setAttribute("opacity", "0");
            E.wallDebris.forEach((db) => db.setAttribute("opacity", "0"));
          }
        } else {
          E.wallG.setAttribute("opacity", "0");
          E.wallDebris.forEach((db) => db.setAttribute("opacity", "0"));
        }

        // Sleek 1:1 vibrating steel bolt pinned cleanly into the UPPER FOREHEAD (`browX, browY`, angled +11° from overpass — 100% clear of eyes & mouth!)
        if (o.stick !== false) {
          const vibT = pinnedNow ? Math.max(0, t - (wp.at ?? (tHit + 0.16))) : tau;
          const vib = Math.exp(-vibT * 8.2) * Math.sin(vibT * 98) * 6.0;
          const bAng = (pinnedNow ? (wp.ang ?? 11) : (o.impactAng ?? 11)) * dir + (pinnedNow ? 0 : head.ang) + vib;
          const bSc = Math.max(0.42, head.s); // exact 1:1 rig scale with head!
          E.stuckTip.setAttribute("opacity", pinnedNow ? "0" : "1");
          E.stuckG.setAttribute("opacity", "1");
          E.stuckG.setAttribute("transform", `translate(${f1(browX)},${f1(browY)}) rotate(${f2(bAng)}) scale(${f2(bSc * dir)},${f2(bSc)})`);
        }
        return;
      }

      // ---- PHASE A: TRUE 3-D BULLET-TIME ORBITING ARROW-CAM FLIGHT (t0 <= t < tHit) ----
      E.wallG.setAttribute("opacity", "0");
      E.wallDebris.forEach((db) => db.setAttribute("opacity", "0"));
      E.impHalo.setAttribute("opacity", "0"); E.impStar.setAttribute("opacity", "0");
      E.impRing1.setAttribute("opacity", "0"); E.impRing2.setAttribute("opacity", "0");
      E.impDust.forEach((e) => e.setAttribute("opacity", "0"));
      E.impSparks.forEach((e) => e.setAttribute("opacity", "0"));
      E.stuckG.setAttribute("opacity", "0");

      const p = clamp((t - t0) / dur, 0, 1);
      // Speed-ramp curve: hypnotic bullet-time slow-mo (0..0.82), then vicious snap acceleration into the upper forehead!
      const u = p < 0.82 ? (p / 0.82) * 0.78 : 0.78 + Math.pow((p - 0.82) / 0.18, 1.35) * 0.22;

      // Resolve current live stage camera so foreground macro 3-D bolt & corridor stay viewport-locked during 3.1x close-up zoom!
      const stCam = S && S.shot && S.shot.stage && S.shot.stage.cam;
      const baseC = stCam && stCam.from ? { x: stCam.from[0], y: stCam.from[1], z: stCam.from[2] ?? 1 } : { x: 960, y: 540, z: 1 };
      const curC = o.camTrack !== false && o.target ? bulletCamState(S, o, t, baseC) : { x: 960, y: 540, z: 1 };
      const invZ = 1 / Math.max(0.5, curC.z);

      // 3-D Highway Corridor stays solid during the 3-car chase (p=0..0.56), then clears cleanly into the live garage doorway & zombie as Car #3 whips past!
      const corrEnd = o.tight ? 0.56 : 0.60;
      const corrOp = p < corrEnd ? 1.0 : p < corrEnd + 0.16 ? lerp(1.0, 0.0, smooth((p - corrEnd) / 0.16)) : 0;
      const veilOp = p < corrEnd + 0.04 ? 0.62 : p < corrEnd + 0.22 ? lerp(0.62, 0.0, smooth((p - (corrEnd + 0.04)) / 0.18)) : 0;
      E.corrG.setAttribute("opacity", f2(corrOp));
      E.corrG.setAttribute("transform", `translate(${f1(curC.x - 960 * invZ)},${f1(curC.y - 540 * invZ)}) scale(${f3(invZ)})`);
      E.veil.setAttribute("opacity", f2(veilOp));
      E.veil.setAttribute("transform", `translate(${f1(curC.x - 960 * invZ)},${f1(curC.y - 540 * invZ)}) scale(${f3(invZ)})`);

      // Dynamic 3-D orbiting chase camera angles (`tight: true` pulls camera ultra-close to the spinning steel bolt!)
      const tight = !!o.tight;
      let camYaw, camPitch, camDist;
      if (p < 0.44) {
        const k = smooth(p / 0.44);
        camYaw = lerp(tight ? -152 : -148, tight ? -114 : -108, k);
        camPitch = lerp(tight ? 12 : 14, 4, k);
        camDist = lerp(tight ? 226 : 355, tight ? 208 : 330, k);
      } else if (p < 0.76) {
        const k = smooth((p - 0.44) / 0.32);
        camYaw = lerp(tight ? -114 : -108, tight ? -156 : -154, k);
        camPitch = lerp(4, 2, k);
        camDist = lerp(tight ? 208 : 330, tight ? 245 : 385, k);
      } else {
        const k = smooth((p - 0.76) / 0.24);
        camYaw = lerp(tight ? -156 : -154, tight ? -166 : -166, k);
        camPitch = lerp(2, 1, k);
        camDist = lerp(tight ? 245 : 385, tight ? 280 : 420, k);
      }
      if (dir < 0) camYaw = 180 - camYaw;

      // Smooth 1:1 perspective convergence onto the UPPER FOREHEAD (`browX, browY`) so the flying bolt matches the real embedded bolt size!
      const diveStart = tight ? 0.73 : 0.76;
      const dive = p > diveStart ? Math.pow((p - diveStart) / (1 - diveStart), 1.25) : 0;
      const heroOffX = dir > 0 ? lerp(-115, -45, p) : lerp(115, 45, p);
      const heroX = curC.x + heroOffX * invZ;
      const heroY = curC.y + (lerp(-24, -12, p) + Math.sin(t * 16) * 3.0 * (1 - dive)) * invZ;
      const targetX = head.x - dir * 18 * head.s, targetY = head.y - 6.2 * head.s;
      const cx = lerp(heroX, targetX, dive);
      const cy = lerp(heroY, targetY, dive);
      // Converge smoothly to exact 1:1 crossbow bolt proportion (head.s * 0.132 ≈ 44 rig units total length, sleek & believable!)
      const boltSc = lerp((tight ? 1.18 : 1.04) * invZ, Math.max(0.11, head.s * 0.132), dive);
      const cam = makeCam3D(camYaw, camPitch, camDist, 720, cx, cy, boltSc);
      const carCam = makeCam3D(camYaw, camPitch, tight ? camDist * 1.42 : camDist, 720, heroX, heroY, invZ);
      const corrCam = makeCam3D(camYaw, camPitch, tight ? camDist * 1.42 : camDist, 720, 960 + heroOffX, 540, 1.0);

      // Update 3-D highway corridor horizon, smoke columns, jersey barriers & rushing yellow lane stripes!
      const vp = carCam.proj([2400, -40, 0]) || [curC.x + dir * 520 * invZ, curC.y];
      if (corrOp > 0.01) {
        const vpC = corrCam.proj([2400, -40, 0]) || [960 + dir * 520, 520];
        const hy = clamp(vpC[1] - 42, 340, 560);
        E.corrSky.setAttribute("height", f1(hy + 120));
        E.corrRoad.setAttribute("y", f1(hy)); E.corrRoad.setAttribute("height", f1(1200 - hy));
        E.corrHorizon.setAttribute("y1", f1(hy)); E.corrHorizon.setAttribute("y2", f1(hy));
        const sx = vpC[0] + dir * 80;
        E.corrSmoke.setAttribute("d", `M${f1(sx - 440)},${f1(hy)} Q${f1(sx - 380)},${f1(hy - 210)} ${f1(sx - 280)},80 L${f1(sx - 150)},80 Q${f1(sx - 270)},${f1(hy - 190)} ${f1(sx - 350)},${f1(hy)} Z M${f1(sx + 120)},${f1(hy)} Q${f1(sx + 180)},${f1(hy - 180)} ${f1(sx + 290)},95 L${f1(sx + 400)},95 Q${f1(sx + 290)},${f1(hy - 170)} ${f1(sx + 210)},${f1(hy)} Z`);
        const rL0 = corrCam.proj([2400, -235, -520]), rL1 = corrCam.proj([180, -235, -520]);
        const rR0 = corrCam.proj([2400, -235, 520]), rR1 = corrCam.proj([180, -235, 520]);
        let rd = "";
        if (rL0 && rL1) rd += `M${f1(rL0[0])},${f1(rL0[1])} L${f1(rL1[0])},${f1(rL1[1])} `;
        if (rR0 && rR1) rd += `M${f1(rR0[0])},${f1(rR0[1])} L${f1(rR1[0])},${f1(rR1[1])} `;
        E.corrRails.setAttribute("d", rd);
        const stripeStep = 310, shiftX = (u * 5200) % stripeStep;
        E.corrStripes.forEach((sp, i) => {
          const xFar = 2300 - i * stripeStep - shiftX, xNear = xFar - 135;
          if (xNear < 140) { sp.setAttribute("opacity", "0"); return; }
          const q = [
            corrCam.proj([xFar, -235, -14]), corrCam.proj([xFar, -235, 14]),
            corrCam.proj([xNear, -235, 14]), corrCam.proj([xNear, -235, -14]),
          ];
          if (q.some((pt) => !pt || pt[2] < 130)) { sp.setAttribute("opacity", "0"); return; }
          sp.setAttribute("d", "M" + q.map((pt) => f1(pt[0]) + "," + f1(pt[1])).join("L") + "Z");
          sp.setAttribute("opacity", f2(clamp((xNear - 140) / 300, 0, 0.85)));
        });
      }

      const streakOp = (1 - dive * 0.82);
      E.streaks.forEach((st, i) => {
        const r1 = rndC("bt1" + i), r2 = rndC("bt2" + i), ang = r1 * Math.PI * 2;
        const cyc = (u * (4.2 + 3.0 * r2) + r1) % 1;
        const rad0 = (85 + Math.pow(cyc, 1.8) * 1150) * invZ, rad1 = rad0 + (90 + 260 * cyc) * invZ;
        const x0 = vp[0] + Math.cos(ang) * rad0, y0 = vp[1] + Math.sin(ang) * rad0 * 0.62;
        const x1 = vp[0] + Math.cos(ang) * rad1, y1 = vp[1] + Math.sin(ang) * rad1 * 0.62;
        st.setAttribute("d", `M${f1(x0)},${f1(y0)} L${f1(x1)},${f1(y1)}`);
        st.setAttribute("stroke-width", f1((1.2 + 2.6 * cyc) * invZ));
        st.setAttribute("opacity", f2(streakOp * (0.14 + 0.36 * Math.sin(cyc * Math.PI))));
      });
      E.motes.forEach((m, i) => {
        const r1 = rndC("bm1" + i), r2 = rndC("bm2" + i);
        const px = curC.x + ((((r1 * 2100 - dir * u * (420 + 620 * r2)) % 2100 + 2100) % 2100) - 1050) * invZ;
        const py = curC.y + ((r2 - 0.5) * 860) * invZ;
        m.setAttribute("cx", f1(px)); m.setAttribute("cy", f1(py));
        m.setAttribute("r", f1((2 + 3.2 * r1) * invZ));
        m.setAttribute("opacity", f2(streakOp * (0.2 + 0.3 * r2)));
      });

      // ---- 3 TRUE 3-D WRECKED CARS RUSHING PAST ON THE ASPHALT ROAD DECK ----
      const cars = Array.isArray(o.cars) && o.cars.length ? o.cars : DEFAULT_CARS;
      const drawFaces = [];
      let smIdx = 0;
      for (let ci = 0; ci < cars.length; ci++) {
        const c = cars[ci], cp0 = c.p0 ?? (0.06 + ci * 0.21), cp1 = c.p1 ?? (cp0 + 0.28);
        const cu = (p - cp0) / Math.max(0.05, cp1 - cp0);
        if (cu < 0 || cu > 1) continue;
        // Sweep car smoothly from far ahead (+1750) cleanly past the lens (-160) with strict near-plane safety!
        const carX = lerp(1750, -160, cu);
        const carY = c.y ?? -235;
        const carZ = (c.z ?? (ci % 2 ? 270 : -265)) * dir;
        const fade = Math.sin(clamp(cu, 0, 1) * Math.PI);
        const faces = buildCarFaces([carX, carY, carZ], (c.yaw ?? 14) * dir, c.roll ?? 2, c.color || "#4b5968");
        for (const fc of faces) {
          const pr = fc.pts.map((pt) => carCam.proj(pt));
          // Strict near-plane clip guard (z >= 135) prevents any near-lens polygon stretching!
          if (pr.some((q) => !q || q[2] < 135)) continue;
          const avgZ = pr.reduce((a, q) => a + q[2], 0) / pr.length;
          drawFaces.push({ pr, fill: fc.fill, z: fc.shadow ? avgZ + 500 : avgZ, shadow: !!fc.shadow, op: (fc.shadow ? 0.42 : 0.96) * clamp(fade * 1.45, 0, 1) * (1 - dive * 0.75) });
        }
        // Thin slow-motion smoke curls rising off wrecked hood
        for (let k = 0; k < 3 && smIdx < E.carSmokes.length; k++) {
          const sp = carCam.proj([carX + 120, carY + 125 + k * 42 + cu * 25, carZ + Math.sin(t * 2 + k) * 14]);
          if (sp && sp[2] >= 135) {
            const elS = E.carSmokes[smIdx++];
            elS.setAttribute("cx", f1(sp[0])); elS.setAttribute("cy", f1(sp[1]));
            elS.setAttribute("r", f1(Math.max(4, (22 + k * 14) * sp[3])));
            elS.setAttribute("opacity", f2(0.32 * fade * (1 - k * 0.22) * (1 - dive)));
          }
        }
      }
      for (let i = smIdx; i < E.carSmokes.length; i++) E.carSmokes[i].setAttribute("opacity", "0");
      drawFaces.sort((a, b) => b.z - a.z);
      for (let i = 0; i < E.carPolys.length; i++) {
        const fc = drawFaces[i], pe = E.carPolys[i];
        if (!fc) { pe.setAttribute("opacity", "0"); continue; }
        pe.setAttribute("d", "M" + fc.pr.map((q) => f1(q[0]) + "," + f1(q[1])).join("L") + "Z");
        pe.setAttribute("fill", fc.fill); pe.setAttribute("stroke", fc.shadow ? "none" : INK); pe.setAttribute("opacity", f2(fc.op));
      }

      // ---- DOUBLE-HELIX CORKSCREW AIR-VORTEX RIBBONS & MACH SHOCK-CONES ----
      const spinRad = t * (o.spin ?? 2.6) * Math.PI * 2;
      const buildHelix = (phaseOff) => {
        const pts = [];
        for (let k = 0; k <= 20; k++) {
          const ku = k / 20, hx = lerp(-128, -560, ku), hr = lerp(24, 62, ku);
          const ha = spinRad + phaseOff - ku * 5.8;
          const q = cam.proj([hx, Math.sin(ha) * hr, Math.cos(ha) * hr]);
          if (q) pts.push(q);
        }
        return pts.length > 2 ? "M" + pts.map((q) => f1(q[0]) + "," + f1(q[1])).join("L") : "";
      };
      E.helixA.setAttribute("d", buildHelix(0)); E.helixA.setAttribute("opacity", f2(0.64 * (1 - dive * 0.6)));
      E.helixB.setAttribute("d", buildHelix(Math.PI)); E.helixB.setAttribute("opacity", f2(0.46 * (1 - dive * 0.6)));

      const buildMach = (xTip, xBack, rBack) => {
        const pts = [];
        for (let k = 0; k <= 16; k++) {
          const a = (k / 16) * Math.PI * 2;
          const q = cam.proj([xBack, Math.sin(a) * rBack, Math.cos(a) * rBack]);
          if (q) pts.push(q);
        }
        const qt = cam.proj([xTip, 0, 0]);
        if (!qt || pts.length < 6) return "";
        const top = pts[4], bot = pts[12];
        return `M${f1(top[0])},${f1(top[1])} L${f1(qt[0])},${f1(qt[1])} L${f1(bot[0])},${f1(bot[1])} ` + "M" + pts.map((q) => f1(q[0]) + "," + f1(q[1])).join("L") + "Z";
      };
      const pulse = 0.86 + 0.14 * Math.sin(t * 28);
      E.machA.setAttribute("d", buildMach(152, 62, 34 * pulse)); E.machA.setAttribute("opacity", f2(0.55 * (1 - dive * 0.55)));
      E.machB.setAttribute("d", buildMach(96, -24, 52 * pulse)); E.machB.setAttribute("opacity", f2(0.32 * (1 - dive * 0.65)));

      // ---- TRUE 3-D SHADED SPINNING STEEL BOLT (8-FACET SHAFT + 3-BLADE BROADHEAD + 3 HELICAL VANES) ----
      const light = vNorm([0.35, 0.85, -0.4]);
      const bPolys = [];
      const push3D = (pts3, fill, sw = 1.6) => {
        const pr = pts3.map((pt) => cam.proj(pt));
        if (pr.some((q) => !q)) return;
        const avgZ = pr.reduce((a, q) => a + q[2], 0) / pr.length;
        bPolys.push({ pr, fill, sw: Math.max(0.8, sw * boltSc), z: avgZ });
      };
      // 1) 8-segment tapered cylindrical steel shaft (-174 .. +94) with rolling metallic specular shading!
      const N = 8, rTail = 8.4, rTip = 6.8;
      for (let i = 0; i < N; i++) {
        const a0 = spinRad + (i / N) * Math.PI * 2, a1 = spinRad + ((i + 1) / N) * Math.PI * 2, am = (a0 + a1) * 0.5;
        const n = [0, Math.sin(am), Math.cos(am)];
        // Backface cull vs camera view vector
        if (vDot(n, vSub(cam.pos, [0, 0, 0])) < -40) continue;
        const ndl = clamp(vDot(n, light), -1, 1);
        const fill = ndl > 0.68 ? "#e0ecf6" : ndl > 0.25 ? "#8b98a6" : ndl > -0.25 ? "#4a535e" : "#21262c";
        push3D([
          [-174, Math.sin(a0) * rTail, Math.cos(a0) * rTail],
          [94, Math.sin(a0) * rTip, Math.cos(a0) * rTip],
          [94, Math.sin(a1) * rTip, Math.cos(a1) * rTip],
          [-174, Math.sin(a1) * rTail, Math.cos(a1) * rTail],
        ], fill, 1.3);
      }
      // Crimson/brass nock cap at tail (-182 .. -174)
      push3D([[-182, -6, -6], [-174, -8, -8], [-174, 8, 8], [-182, 6, 6]], "#b8362a", 1.4);
      // 2) 3-Blade Bevelled Steel Broadhead (+92 .. +154)
      for (let i = 0; i < 3; i++) {
        const a = spinRad + (i * Math.PI * 2) / 3, n = [0.25, Math.cos(a), -Math.sin(a)];
        const lit = vDot(vNorm(n), light) > 0;
        const r = 21;
        push3D([
          [92, Math.sin(a) * r, Math.cos(a) * r],
          [154, 0, 0],
          [104, Math.sin(a) * 4, Math.cos(a) * 4],
        ], lit ? "#edf4fa" : "#5e6873", 1.8);
      }
      // 3) 3 Helical White Fletching Vanes (-170 .. -104, slight 7° aerodynamic twist!)
      for (let i = 0; i < 3; i++) {
        const aBack = spinRad + (i * Math.PI * 2) / 3, aFront = aBack + 0.14;
        const rOut = 29, rIn = 8.2;
        const lit = Math.sin(aBack) > -0.15;
        push3D([
          [-170, Math.sin(aBack) * rIn, Math.cos(aBack) * rIn],
          [-158, Math.sin(aBack) * rOut, Math.cos(aBack) * rOut],
          [-112, Math.sin(aFront) * (rOut * 0.78), Math.cos(aFront) * (rOut * 0.78)],
          [-104, Math.sin(aFront) * rIn, Math.cos(aFront) * rIn],
        ], lit ? "#f7f6f0" : "#cfd4dc", 1.9);
      }
      bPolys.sort((a, b) => b.z - a.z);
      for (let i = 0; i < E.boltPolys.length; i++) {
        const bp = bPolys[i], pe = E.boltPolys[i];
        if (!bp) { pe.setAttribute("opacity", "0"); continue; }
        pe.setAttribute("d", "M" + bp.pr.map((q) => f1(q[0]) + "," + f1(q[1])).join("L") + "Z");
        pe.setAttribute("fill", bp.fill); pe.setAttribute("stroke-width", f1(bp.sw)); pe.setAttribute("opacity", "1");
      }
      // Razor metallic star glint right on the broadhead tip!
      const tipP = cam.proj([154, 0, 0]);
      if (tipP) {
        const gl = (12 + 10 * Math.abs(Math.sin(t * 22))) * boltSc;
        E.tipGlint.setAttribute("d", `M${f1(tipP[0] - gl)},${f1(tipP[1])} L${f1(tipP[0])},${f1(tipP[1] - gl * 0.25)} L${f1(tipP[0] + gl)},${f1(tipP[1])} L${f1(tipP[0])},${f1(tipP[1] + gl * 0.25)} Z M${f1(tipP[0])},${f1(tipP[1] - gl * 0.9)} L${f1(tipP[0] + gl * 0.22)},${f1(tipP[1])} L${f1(tipP[0])},${f1(tipP[1] + gl * 0.9)} L${f1(tipP[0] - gl * 0.22)},${f1(tipP[1])} Z`);
        E.tipGlint.setAttribute("opacity", f2(0.92 * (1 - dive * 0.4)));
      } else E.tipGlint.setAttribute("opacity", "0");
    }

    if (origBolt && !origBolt._e42BulletTime) {
      OBJ.bolt_cam = {
        make(g, o, id) {
          if (o && o.mode === "bullet_time") return makeBulletTime(g, o);
          return origBolt.make(g, o, id);
        },
        draw(E, o, t, on, S) {
          if (E && E._bt) return drawBulletTime(E, o, t, on, S);
          return origBolt.draw(E, o, t, on, S);
        },
      };
      OBJ.bolt_cam._e42BulletTime = true;
    }

    // Live-stage camera tracking onto the zombie's head during bullet_time terminal dive + optional post-wall-pin pull-back reveal!
    // Exact HOOKS.onCam signature: (S, C, c, t) mutating `c` in place!
    HOOKS.onCam("e042c_boltcam", (S, C, c, t) => {
      if (!S || !S.objs) return;
      const ob = S.objs.find((x) => x.o && x.o.type === "bolt_cam" && x.o.mode === "bullet_time" && x.o.camTrack !== false && x.o.target);
      if (!ob) return;
      const r = bulletCamState(S, ob.o, t, c);
      c.x = r.x; c.y = r.y; c.z = r.z;
    });

    // ================================================================ 3. AUTO FOLEY EVENTS (`H2Stage.E042C.events`)
    function events42C(S) {
      const out = [];
      if (!S || !S.objs || (S.shot && S.shot.stage && S.shot.stage.cold && S.shot.stage.cold.rw)) return out;
      for (const ob of S.objs) {
        const o = ob.o; if (!o) continue;
        if (o.type === "crossbow_ecu") {
          if ((o.mode || "eye") === "eye" || o.mode === "front") {
            out.push({ T: o.at ?? 0.25, g: "heartbeat-slow", vol: 0.72, why: "crossbow eye ECU tension", key: (o.id || "ce") + "_hb", x: 960 });
          } else if (o.mode === "release") {
            const tf = o.fire ?? 1.05;
            out.push({ T: Math.max(0, tf - 0.14), g: "rifle-dry-click", vol: 0.65, why: "crossbow trigger sear click", key: (o.id || "cr") + "_clk", x: 640 });
            out.push({ T: tf, g: "string-crack", vol: 0.92, why: "crossbow bowstring snaps forward", key: (o.id || "cr") + "_twang", x: 960 });
          }
        } else if (o.type === "bolt_cam" && o.mode === "bullet_time") {
          const t0 = o.at ?? 0, tHit = o.hit ?? 3.3;
          out.push({ T: t0, g: "airborne-hush", vol: 0.78, why: "bullet-time slow-mo air rush", key: (o.id || "bt") + "_hush", x: 960 });
          out.push({ T: t0 + 0.25, g: "arrow-hiss-sky", vol: 0.88, why: "steel bolt screams past cars", key: (o.id || "bt") + "_hiss", x: 960 });
          out.push({ T: tHit, g: "arrow-hit", vol: 1.0, why: "steel bolt strikes zombie head", key: (o.id || "bt") + "_hit", x: 1320 });
          if (o.wall_pin) {
            const tw = o.wall_pin.at ?? (tHit + 0.16);
            out.push({ T: tw, g: "stone-crack-cobbles", vol: 0.95, why: "bolt pins zombie into concrete wall", key: (o.id || "bt") + "_wcrk", x: o.wall_pin.wall_x ?? 1420 });
            out.push({ T: tw + 0.08, g: "concrete-grit-trickle", vol: 0.75, why: "cracked concrete grit trickles down", key: (o.id || "bt") + "_wgrit", x: o.wall_pin.wall_x ?? 1420 });
          }
        }
      }
      return out;
    }
    window.H2Stage = window.H2Stage || {};
    window.H2Stage.E042C = { events: events42C };
  }
  // ---- H2-E042 engine pass C · Cinematic Bullet-Time Cold Open END
