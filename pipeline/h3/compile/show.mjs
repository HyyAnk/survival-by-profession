// S3 scene compiler — % SHOW Motion Graphics & 3D Animated Screen Compiler (2026-12-10).
// Turns `% SHOW · <description>` + scene context (atlas city roads/landmarks, set layout zones/marks/doors,
// narration cues like "cameras die" or "U-9 went off") into:
//   1. `overlays.shows[]` (2D HUD / cutaway motion graphics for show-overlay.js)
//   2. Live 3D screen specs attached to `screen_wall` / `booking_desk` / `display_screen` prefabs in world.json
import { currentAtlas as loadAtlasData } from "../../atlas/current/catalogue.mjs";
import fs from "node:fs";
import { timedTracker } from "./tracker-cues.mjs";
import path from "node:path";
import { ROOT, readJson } from "../../lib/common.mjs";

const r3 = (n) => Math.round(n * 1000) / 1000;
const clamp01 = (v) => Math.max(0, Math.min(1, v));

const _streetsCache = new Map();

function loadCityStreets(cityId) {
  if (!cityId) return null;
  if (_streetsCache.has(cityId)) return _streetsCache.get(cityId);
  const p = path.join(ROOT, "channel", "atlas", "build", "streets", `${cityId}.json`);
  const data = fs.existsSync(p) ? readJson(p, null) : null;
  _streetsCache.set(cityId, data);
  return data;
}

function decimateLine(pts, maxPts = 12) {
  if (!Array.isArray(pts) || pts.length <= maxPts) return pts;
  const out = [pts[0]];
  const step = (pts.length - 1) / (maxPts - 1);
  for (let i = 1; i < maxPts - 1; i++) out.push(pts[Math.round(i * step)]);
  out.push(pts[pts.length - 1]);
  return out;
}

function cleanTitle(raw, max = 44) {
  const s = String(raw || "").replace(/^\s*(the|a|an)\s+/i, "").trim();
  if (s.length <= max) return s;
  const firstClause = s.split(/[,;—–]\s*/)[0].trim();
  if (firstClause.length >= 14 && firstClause.length <= max) {
    return firstClause.replace(/[,:;.\s]+$/, "");
  }
  const cut = s.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  return (sp > 18 ? cut.slice(0, sp) : cut).replace(/[,:;.\s]+$/, "");
}

function shortLandmarkLabel(name) {
  return String(name || "")
    .replace(/\b(International|Memorial|Central|General|Municipal|Community)\b/gi, "")
    .replace(/\b(Aldercrest|Ironvale|Saltmere|Bellhaven|Kestrel|Thornwood)\b\s*/gi, "")
    .replace(/\bPolice Station\b/gi, "POLICE")
    .replace(/\bPolice HQ\b/gi, "POLICE HQ")
    .replace(/\bCentral Station\b|\bTrain Station\b|\bRail Station\b/gi, "RAIL STN")
    .replace(/\bUniversity\b/gi, "UNI")
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 14);
}

/**
 * Project city arterial/freeway roads & landmarks into normalized [0.06..0.94] map space.
 */
function buildCityMapData(cityId, siteId = null, focusText = "") {
  const atlas = loadAtlasData();
  const streets = loadCityStreets(cityId);
  const landmarks = (atlas?.landmarks || []).filter((l) => l.city === cityId);
  const focusSite = landmarks.find((l) => l.id === siteId) || landmarks.find((l) => l.type === "city_hall") || landmarks[0];

  const mainRoads = (streets?.roads || []).filter(
    (r) => !r.closed && (r.cls === "freeway" || r.cls === "arterial") && Array.isArray(r.line) && r.line.length > 1
  );

  // Compute bounding box around core city roads (or landmarks if no street plan)
  const pts = [];
  for (const r of mainRoads) for (const pt of r.line) pts.push(pt);
  for (const l of landmarks) if (Array.isArray(l.at)) pts.push(l.at);
  if (!pts.length) {
    return {
      roads: [
        { cls: "freeway", pts: [[0.08, 0.25], [0.45, 0.38], [0.92, 0.42]] },
        { cls: "arterial", pts: [[0.22, 0.12], [0.35, 0.55], [0.48, 0.88]] },
        { cls: "arterial", pts: [[0.65, 0.10], [0.60, 0.52], [0.72, 0.88]] },
      ],
      landmarks: [],
      arterialLines: [
        [[0.12, 0.27], [0.45, 0.38], [0.85, 0.41]],
        [[0.25, 0.18], [0.35, 0.55], [0.45, 0.82]],
        [[0.65, 0.15], [0.60, 0.52], [0.70, 0.84]],
      ],
    };
  }

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const span = Math.max(2, maxX - minX, maxY - minY);
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const proj = ([x, y]) => [
    r3(clamp01(0.5 + ((x - cx) / span) * 0.84)),
    r3(clamp01(0.5 + ((y - cy) / span) * 0.84)),
  ];

  // Keep up to 75 representative roads so scene.json stays compact & fast
  const step = Math.max(1, Math.floor(mainRoads.length / 75));
  const roads = [];
  const arterialLines = [];
  for (let i = 0; i < mainRoads.length; i++) {
    const r = mainRoads[i];
    const dec = decimateLine(r.line, 10).map(proj);
    if (r.cls === "freeway" || i % step === 0) roads.push({ cls: r.cls, pts: dec });
    if (r.name && dec.length >= 2) arterialLines.push({ name: r.name, pts: dec });
  }

  // Pick up to 6 key landmarks (focus site + police/hospital/station/bridge/central)
  const picked = [];
  const addLm = (l) => {
    if (!l || picked.includes(l) || !Array.isArray(l.at)) return;
    picked.push(l);
  };
  addLm(focusSite);
  for (const l of landmarks) {
    if (picked.length >= 6) break;
    if (new RegExp(l.type.replace(/_/g, "|"), "i").test(focusText) || /police|hospital|rail_station|city_hall|bridge|airport/.test(l.type)) {
      addLm(l);
    }
  }
  for (const l of landmarks) {
    if (picked.length >= 6) break;
    addLm(l);
  }

  return {
    roads,
    landmarks: picked.map((l) => ({ at: proj(l.at), label: shortLandmarkLabel(l.name) })),
    arterialLines,
    proj,
  };
}

/**
 * Build normalized 2D floorplan spec from compiled `set` (`zones`, `marks`, `openings`, `fortify`, `people`).
 */
function buildFloorplanSpec({ showText, set, people, at, fortify, t0, t1, layout = "card" }) {
  const zones = [...(set?.zones?.values() || [])];
  const minX = set?.bounds?.minX ?? -6;
  const maxX = set?.bounds?.maxX ?? 6;
  const minZ = set?.bounds?.minZ ?? -5;
  const maxZ = set?.bounds?.maxZ ?? 5;
  const span = Math.max(4, maxX - minX, maxZ - minZ);
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const proj = ([x, z]) => [
    r3(clamp01(0.5 + (x - cx) / span)),
    r3(clamp01(0.5 + (z - cz) / span)),
  ];

  const fpZones = zones.map((z) => {
    const [x0, y0] = proj([z.x0, z.z0]);
    const [x1, y1] = proj([z.x1, z.z1]);
    return { id: z.id, label: z.name || z.id, rect: [x0, y0, x1, y1], state: z.state || "held" };
  });

  const low = showText.toLowerCase();
  const fpDoors = (set?.openings || []).map((o) => {
    const Z = set.zones.get(o.zone);
    if (!Z) return null;
    const horiz = o.wall === "back" || o.wall === "front";
    const x = horiz ? o.c : o.wall === "left" ? Z.x0 : Z.x1;
    const z = horiz ? (o.wall === "back" ? Z.z0 : Z.z1) : o.c;
    const st = o.kind === "open" ? "open" : fortify?.some((f) => f.at === o.id) ? "barricaded" : "closed";
    return {
      id: o.id,
      label: o.id.replace(/_/g, " ").toUpperCase(),
      at: proj([x, z]),
      dir: horiz ? "h" : "v",
      state: st,
    };
  }).filter(Boolean);

  const fpMarks = [...(set?.marks?.values() || [])]
    .filter((m) => m.kind !== "zone")
    .map((m) => ({
      id: m.id,
      label: (m.name || m.id.replace(/_/g, " ")).slice(0, 14).toUpperCase(),
      at: proj([m.x, m.z]),
      highlight: low.includes(m.id.replace(/_/g, " ")) || Boolean(m.name && low.includes(m.name.toLowerCase())),
    }));

  const fpActors = (people || [])
    .filter((p) => !p.behind)
    .slice(0, 10)
    .map((p) => ({
      id: p.id,
      label: p.id === "you" ? "YOU" : p.zombie ? "" : p.id.toUpperCase(),
      at: proj(at?.get(p.id) || p.pos),
      zombie: !!p.zombie,
    }));

  const arrows = [];
  const youP = people?.find((p) => p.id === "you");
  const hiMark = fpMarks.find((m) => m.highlight);
  if (youP && hiMark) {
    arrows.push({ from: proj(at?.get("you") || youP.pos), to: hiMark.at, color: "warn", t0: 0.4 });
  }

  return {
    mode: "floorplan",
    theme: "blueprint",
    layout,
    t0: r3(t0),
    t1: r3(t1),
    title: cleanTitle(showText),
    zones: fpZones,
    doors: fpDoors,
    marks: fpMarks,
    actors: fpActors,
    arrows,
    footer: "TACTICAL FLOORPLAN",
  };
}

/**
 * Build a route / city map / unit tracker spec from `% SHOW` + dialogue lines.
 */
function buildRouteMapSpec({ showText, lines, front, entry, t0, t1, layout = "card" }) {
  const cityId = entry?.site?.split("-")[0] || front?.home_city || "BEL";
  const allText = `${showText} ${lines.map((l) => l.text).join(" ")}`;
  const map = buildCityMapData(cityId, entry?.site, allText);

  const dots = [];
  const rings = [];
  const nodes = [];
  let footer = `${cityId} SECTOR MAP`;

  // Detect unit/van dots ("little blue dots on the streets", "U-9 never came in")
  if (/\b(van|vans|dot|dots|unit|units|tracker|patrol|convoy|car|cars|vehicle)\b/i.test(allText)) {
    const unitCode = (allText.match(/\b([A-Z]-\d{1,3}|UNIT\s*\d+)\b/) || [])[1] || null;
    const lostLine = lines.find((l) => /\b(never came in|went off|offline|lost|dark|bridge|stopped)\b/i.test(l.text));
    const pool = map.arterialLines.length ? map.arterialLines : [{ pts: [[0.18, 0.3], [0.82, 0.35]] }];
    const count = Math.min(8, Math.max(4, pool.length));
    for (let i = 0; i < count; i++) {
      const road = pool[(i * 7 + 3) % pool.length];
      const pts = road.pts || road;
      if (i === 0 && unitCode) {
        const pt = pts[Math.floor(pts.length * 0.5)] || [0.52, 0.44];
        const offAt = lostLine ? r3(Math.min(t1 - 0.8, Math.max(t0 + 0.6, lostLine.a + 0.4))) : r3(t0 + 1.8);
        dots.push({ id: unitCode, label: unitCode, at: pt, color: "blue", offAt });
        rings.push({ at: pt, r: 22, label: "SIGNAL LOST", color: "bad", atT: offAt });
      } else {
        const sub = pts.length >= 2 ? pts : [[0.2, 0.25], [0.6, 0.4]];
        dots.push({ id: `V-${i + 1}`, path: sub, color: "blue", speed: 0.035 + (i % 3) * 0.012 });
      }
    }
    footer = unitCode ? `${unitCode} TRACKER LOST · ${count - 1} ACTIVE` : `${count} UNITS ON STREETS`;
  }

  // Detect circled locks / checkpoints ("three locks circled")
  if (/\b(circled|locks?|checkpoints?|stations?|towers?)\b/i.test(showText)) {
    const countMatch = showText.match(/\b(two|three|four|five|\d+)\b/i);
    const wordNum = { two: 2, three: 3, four: 4, five: 5 };
    const n = countMatch ? (wordNum[countMatch[1].toLowerCase()] || Number(countMatch[1]) || 3) : 3;
    const noun = (showText.match(/\b(locks?|checkpoints?|stations?|bridges?|gates?)\b/i) || ["TARGET"])[0].replace(/s$/, "").toUpperCase();
    for (let i = 0; i < Math.min(5, n); i++) {
      const u = r3(0.22 + (i / Math.max(1, n - 1)) * 0.56);
      const v = r3(0.35 + ((i % 2) ? 0.22 : -0.05));
      nodes.push({ id: `${noun}_${i + 1}`, label: `${noun} ${i + 1}`, at: [u, v] });
      rings.push({ at: [u, v], r: 20, color: "bad", atT: r3(0.4 + i * 0.55) });
    }
    footer = `${n} ${noun}S MARKED`;
  }

  return {
    mode: "route",
    layout,
    t0: r3(t0),
    t1: r3(t1),
    title: cleanTitle(showText),
    map: { roads: map.roads, landmarks: map.landmarks },
    ...(nodes.length ? { nodes, path: nodes.map((n) => n.id) } : {}),
    ...(dots.length ? { dots } : {}),
    ...(rings.length ? { rings } : {}),
    footer,
  };
}

/**
 * Compile `% SHOW` lines and live 3D screen updates for one stage.
 * Returns `{ shows: [...], screensUpdated: boolean, unresolved: [...] }`.
 */
export function compileShowForScene({ scene, L, front, entry, placeName, set, people, at, fortify, camShots, timedTrackers = false }) {
  const showTexts = [].concat(scene.cast?.show || []);
  const D = L.length ? L[L.length - 1].b : 10;

  // Detect camera-death lines ("screens go grey", "cameras die", "turning toward")
  const dieLine = L.find((l) => /\b(cameras? die|go grey|screens? go|lose signal|signal dies)\b/i.test(l.text));
  const alertLine = L.find((l) => /\b(street camera|turning toward|outside.*dead)\b/i.test(l.text));

  const shows = [];
  const unresolved = [];

  for (const raw of showTexts) {
    const txt = String(raw || "").trim();
    if (!txt) continue;
    // This is a direction to the editor. Keep the physical clock on the review list.
    if (scene.bar?.cold && /\bclock\b.*\b\d{1,2}:\d{2}\b.*\bcut to\b.*\bearlier\b/i.test(txt)) {
      unresolved.push({ t0: 0, t1: D, what: txt, why: "Check clock placement in the opening shot against the time bar." });
      continue;
    }

    // Anchor window to the dialogue block (+ the line right before it that mentions the % SHOW subject)
    const talk = L.filter((l) => l.dialogue);
    const kws = txt.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length >= 4 && !/^(the|this|that|with|from|into|little|city|room|wall)$/.test(w));
    const talkStart = talk[0]?.a ?? D * 0.2;
    const mention = L.filter((l) => !l.dialogue && l.a <= talkStart && kws.some((k) => l.text.toLowerCase().includes(k))).pop()
      || L.filter((l) => !l.dialogue && l.a <= talkStart && /\b(map|scrolls?|plan|blueprint|diagram|radar|lock|route|chart)\b/i.test(l.text)).pop();
    const t0 = r3(Math.max(0.2, mention ? Math.max(mention.a, talkStart - 5.5) : Math.max(0.2, talkStart - 0.6)));
    const t1 = r3(Math.min(D - 0.15, Math.max(talk[talk.length - 1]?.b ?? t0 + 6, t0 + 4.5)));

    // Choose card placement on side away from sitbar (top-left) by default
    const layout = /\b(full|cutaway)\b/i.test(txt) ? "full" : "card";

    let spec;
    const zoneOrMarkMatch = [...(set?.zones?.values() || []), ...(set?.marks?.values() || [])].some(
      (z) => txt.toLowerCase().includes(z.id.replace(/_/g, " ")) || (z.name && txt.toLowerCase().includes(z.name.toLowerCase()))
    );

    if (/\b(cctv|cameras?|monitors?|feeds?|surveillance)\b/i.test(txt)) {
      const feeds = [
        { id: "CAM-01", label: "STREET", status: "ok", ...(alertLine ? { alertAt: r3(alertLine.a) } : {}) },
        { id: "CAM-02", label: "BRIDGE", status: "ok", ...(dieLine ? { offAt: r3(dieLine.a + 0.5) } : {}) },
        { id: "CAM-03", label: "GATE N", status: "ok", ...(dieLine ? { offAt: r3(dieLine.a + 1.3) } : {}) },
        { id: "CAM-04", label: "YARD", status: "ok", ...(dieLine ? { offAt: r3(dieLine.a + 2.1) } : {}) },
      ];
      spec = {
        mode: "cctv_grid",
        layout,
        t0,
        t1,
        title: cleanTitle(txt),
        feeds,
        footer: dieLine ? "SIGNAL LOSS DETECTED" : "LIVE SURVEILLANCE",
      };
    } else if (/\b(radar|sonar|surrounded|herd|swarm|converg|perimeter)\b/i.test(txt)) {
      spec = {
        mode: "radar",
        layout,
        t0,
        t1,
        title: cleanTitle(txt),
        center: placeName.toUpperCase().slice(0, 14),
        groups: [
          { n: 18, label: "HOSTILES", color: "bad", dir: "in", at: 0 },
          { n: 6, label: "UNITS", color: "info", dir: "orbit", at: 0.4 },
        ],
        footer: "PERIMETER SCAN",
      };
    } else if (/\b(floor ?plan|blueprint|building|exits?|rooms?|layout|corridors?|cells?|basement|vent)\b/i.test(txt) || (zoneOrMarkMatch && !/\b(city|streets?|vans?|map)\b/i.test(txt))) {
      spec = buildFloorplanSpec({ showText: txt, set, people, at, fortify, t0, t1, layout });
    } else if (/\b(map|route|streets?|roads?|city|vans?|dots?|tracker|bridge|river|canal|locks?|highway|convoy)\b/i.test(txt)) {
      spec = buildRouteMapSpec({ showText: txt, lines: L, front, entry, t0, t1, layout });
      // A code in a visual direction alone has no recorded cue to time against.
      if (timedTrackers) spec = timedTracker(spec, L, { requireMention: false });
    } else if (/\b(compare|option|choice|vs)\b/i.test(txt)) {
      spec = {
        mode: "compare",
        layout,
        t0,
        t1,
        title: cleanTitle(txt),
        left: { title: "HOLD", lines: ["Barricade intact", "Low visibility"], tone: "warn" },
        right: { title: "MOVE", lines: ["Clear exit line", "Risk on street"], tone: "info" },
        footer: "TACTICAL ASSESSMENT",
      };
    } else {
      // Fallback: live dispatch / tactical terminal card carrying the % SHOW subject
      const dlgLines = L.filter((l) => l.dialogue).slice(0, 5).map((l, i) => ({
        text: `${l.speaker.toUpperCase()}: ${l.text}`,
        at: r3(Math.max(0, l.a - t0)),
      }));
      spec = {
        mode: "terminal",
        layout,
        t0,
        t1,
        title: cleanTitle(txt),
        lines: dlgLines.length ? dlgLines : [{ text: txt.toUpperCase(), at: 0 }],
        footer: "ACTIVE BRIEF",
      };
    }

    shows.push(spec);
  }

  // Enrich any 3D screen_wall / booking_desk prefabs in the room so they match the scene!
  let screensUpdated = false;
  const primaryShow = shows[0] || null;
  // Physical displays also get stage-local time. Timed maps need their cue origin.
  const screenSpec = () => ({ ...primaryShow, t0: primaryShow.tracker ? primaryShow.t0 : 0 });
  for (const pf of set?.world?.prefabs || []) {
    if (pf.type === "screen_wall") {
      screensUpdated = true;
      if (primaryShow) {
        pf.main = screenSpec();
      }
      if (dieLine || alertLine) {
        pf.screens = Array.from({ length: 11 }, (_, idx) => {
          if (idx === 0 && alertLine) {
            return {
              mode: "cctv_grid",
              title: "CAM-01 STREET",
              cols: 1,
              feeds: [{ id: "CAM-01", label: "STREET", status: "ok", alertAt: r3(alertLine.a), ...(dieLine ? { offAt: r3(dieLine.a + 3.2) } : {}) }],
            };
          }
          if (idx % 4 === 3) {
            return { mode: "terminal", title: "DISPATCH", lines: ["NET ONLINE", alertLine ? "PERIMETER ALERT" : "MONITORING"] };
          }
          return {
            mode: "cctv_grid",
            title: `CAM-${String(idx + 1).padStart(2, "0")}`,
            cols: 1,
            feeds: [{
              id: `C-${idx + 1}`,
              label: ["BRIDGE", "GATE", "DOCK", "ALLEY", "YARD", "ROOF"][idx % 6],
              status: "ok",
              ...(dieLine ? { offAt: r3(dieLine.a + 0.3 + (idx % 6) * 0.55) } : {}),
            }],
          };
        });
      }
    } else if (pf.type === "booking_desk" && primaryShow) {
      screensUpdated = true;
      pf.screens = [
        screenSpec(),
        {
          mode: "cctv_grid",
          title: "CAM FEED",
          cols: 1,
          feeds: [{ id: "EXT-01", label: "STREET", status: "ok", ...(alertLine ? { alertAt: r3(alertLine.a) } : {}), ...(dieLine ? { offAt: r3(dieLine.a + 1.2) } : {}) }],
        },
      ];
    } else if (pf.type === "kit_item" && pf.params?.state !== "broken" && pf.params?.state !== "off") {
      const variant = pf.params?.variant || "";
      const hasScreen = (pf.item === "workstation" && /^(desktop_pc|tv|server_rack|radio_desk)$/.test(variant))
        || (pf.item === "appliances" && /^(vending|atm)$/.test(variant))
        || (pf.item === "utility_panel" && variant === "keypad");
      if (hasScreen) {
        screensUpdated = true;
        if (pf.item === "workstation" && primaryShow && !pf.id?.startsWith("auto_")) {
          pf.screen = screenSpec();
        } else if (pf.item === "workstation") {
          pf.screen = primaryShow && variant === "tv"
            ? screenSpec()
            : {
                mode: "terminal",
                title: variant === "server_rack" ? "NODE STATUS" : variant === "radio_desk" ? "DISPATCH" : "SYS LOG",
                lines: ["NET: ACTIVE", alertLine ? "PERIMETER ALERT" : "LINK: 98%", ...(dieLine ? ["SIGNAL DROP"] : [])],
              };
        } else if (pf.item === "appliances" && variant === "atm") {
          pf.screen = { mode: "terminal", title: "ATM TERMINAL", lines: ["SERVICE READY", "NETWORK: OK"] };
        } else if (pf.item === "utility_panel" && variant === "keypad") {
          pf.screen = { mode: "terminal", title: "ACCESS", lines: ["LOCKED", "ENTER PIN"] };
        }
      }
    }
  }

  return { shows, screensUpdated, unresolved };
}
