// Continuity checks on a parsed script (docs/script-h3-bridge.md Đ5, owner go-ahead 2026-12-10; writer rule
// docs/script-agent-continuity-prompt.md). Each check bites only once the script uses what it checks, so older scripts are untouched:
//   [BEAT] ≤ 15 % of the narration lines              (once any [BEAT] is used)
//   travel between two map places fits the atlas      (once Situation Bars name places with a `site`, and carry a time)
//   long talk (≥ ~17 s of dialogue in a row) has a % SHOW in its scene   (once dialogue lines are used)
// Returns { warnings, advice }: warnings are errors of fact (faster than a car), advice is taste (no % SHOW, a walk with no word of it).
import { placeOfBar } from "./atlas-sites.mjs";

const VEHICLE = /\b(car|cars|van|truck|lorry|drive|drives|drove|driving|bike|bicycle|motorbike|motorcycle|boat|ferry|bus|pickup|jeep|ambulance|cruiser|train|tram|engine|wheel|road)\b/i;
const TALK_WORDS = 45; // ≈ 17 s at the channel's 162 wpm (owner 2026-11-28: talk-only ≥ 15–20 s needs motion graphics or cutaways)
const clock = (text) => { const m = String(text).match(/\b(\d{1,2}):(\d{2})\b/); return m ? Number(m[1]) + Number(m[2]) / 60 : null; };
const wc = (s) => String(s || "").split(/\s+/).filter(Boolean).length;

export async function checkContinuity(front, lines) {
  const warnings = [], advice = [];
  const nar = lines.filter((l) => l.kind === "narration");

  // 1. [BEAT] share
  const beats = nar.filter((l) => (l.tags || []).includes("BEAT"));
  if (beats.length && beats.length > 0.15 * nar.length) warnings.push(`[BEAT] on ${beats.length} of ${nar.length} lines (${Math.round((100 * beats.length) / nar.length)} %) — keep it to ≤ 15 %, the moments that earn a cinematic camera`);

  // 2. travel between Situation Bars that name map places
  const bars = lines.filter((l) => l.kind === "bar" && l.day != null && !l.memory && !l.cold && !l.recap && !l.prologue && !l.exhibit);
  const hops = [];
  for (let i = 1; i < bars.length; i++) {
    const A = bars[i - 1], B = bars[i];
    const pa = placeOfBar(front, A.text), pb = placeOfBar(front, B.text);
    if (!pa?.site || !pb?.site || pa.site === pb.site) continue;
    const ta = clock(A.text), tb = clock(B.text);
    if (ta == null || tb == null) continue;
    hops.push({ A, B, pa, pb, hours: (B.day - A.day) * 24 + (tb - ta) });
  }
  if (hops.length) {
    const { route } = await import("../atlas/atlas-route.mjs"); // loads the road graph (~2 s) only when needed
    const seen = new Map();
    for (const h of hops) {
      const key = `${h.pa.site}>${h.pb.site}`;
      const r = seen.get(key) || route(h.pa.site, h.pb.site);
      seen.set(key, r);
      if (r.error) continue;
      const between = lines.filter((l) => l.kind === "narration" && ((l.scene === h.A.scene) || (l.scene === h.B.scene))).map((l) => l.text).join(" ");
      const byVehicle = VEHICLE.test(between);
      const footH = r.foot_h <= 10 ? r.foot_h : r.foot_d * 24;
      const where = `${h.A.id || h.A.text.slice(0, 30)} → ${h.B.id || h.B.text.slice(0, 30)}`;
      if (h.hours < 0) warnings.push(`${where}: the clock goes backwards (Day ${h.A.day} → Day ${h.B.day})`);
      else if (h.hours + 0.05 < r.car_h) warnings.push(`${where}: ${h.pa.site} → ${h.pb.site} is ${r.km.toFixed(1)} km by road (${Math.round(r.car_h * 60)} min by car), the bars allow ${Math.round(h.hours * 60)} min`);
      else if (!byVehicle && h.hours + 0.05 < footH) advice.push(`${where}: ${r.km.toFixed(1)} km by road ≈ ${footH.toFixed(1)} h on foot, the bars allow ${h.hours.toFixed(1)} h and the scenes name no vehicle — say how they travel, or move the clock`);
    }
  }

  // 3. long talk without % SHOW
  if (nar.some((l) => l.dialogue)) {
    const shows = new Set(lines.filter((l) => l.kind === "cast" && l.show?.length).map((l) => l.scene));
    let run = [], flagged = new Set();
    const flush = () => {
      const w = run.reduce((s, l) => s + wc(l.text), 0);
      if (w >= TALK_WORDS && !shows.has(run[0].scene) && !flagged.has(run[0].scene)) {
        flagged.add(run[0].scene);
        advice.push(`${run[0].id || "scene " + run[0].scene}: ${run.length} dialogue lines in a row (${w} words ≈ ${Math.round((w / 162) * 60)} s of talk) — give the scene a % SHOW (a map, a plan, an object they talk about) or break it with action`);
      }
      run = [];
    };
    for (const l of nar) {
      if (l.dialogue && (!run.length || run[0].scene === l.scene)) run.push(l);
      else { flush(); if (l.dialogue) run.push(l); }
    }
    flush();
  }
  return { warnings, advice };
}
