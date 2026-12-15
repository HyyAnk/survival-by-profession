import { warpStageTime } from "../../../channel/h3/engine/looks.js";
import { TOPS } from "../../../channel/h3/engine/wardrobe.js";
import { simulateCrowds } from "../compile/crowd-audit.mjs";
import { wardrobeProjection } from "../compile/film-view.mjs";
import { adjustableMember, garmentColour, softenDye } from "../compile/wardrobe-colour.mjs";

// A Part can retime a scene or replace its camera. Project on the actual playback clock.
function shotTimes(scene, place, windows) {
  const times = new Map();
  const shots = scene.camera.shots;
  const covers = windows.filter(w => w.opaque && w.end > place.start && w.start < place.start + scene.duration);
  for (let frame = Math.ceil((place.fadeIn ?? 0) * 30); frame / 30 < scene.duration - (place.fadeOut ?? 0); frame++) {
    const at = place.start + frame / 30;
    if (covers.some(w => at >= w.start - .0001 && at < w.end - .0001)) continue;
    const t = warpStageTime(scene.time, frame / 30);
    const shot = shots.findIndex(s => t >= s.t0 && t < s.t1);
    if (shot < 0) continue;
    if (!times.has(shot)) times.set(shot, []);
    times.get(shot).push({ shot, t, at: +at.toFixed(3) });
  }
  return times;
}

function costumes(scene, cast, sim, plan) {
  const figures = new Map();
  for (const [id, look] of Object.entries(cast.actors)) {
    const role = plan.roles[id];
    figures.set(id, { id, dye: garmentColour(look), locked: !role || role === "locked",
      soften() {
        const field = TOPS.find(k => look[k]);
        if (field) look[field] = softenDye(look[field]);
      } });
  }
  const groups = new Map((scene.crowds ?? []).map(g => [g.id, g]));
  for (const m of sim?.members ?? []) {
    const group = groups.get(m.crowdId);
    figures.set(m.idx, { id: m.crowdId + "/" + m.localIdx, dye: m.shirt, locked: !adjustableMember(m, group),
      soften() {
        const dyes = (group.wardrobeDyes ??= {})[m.localIdx] ??= {};
        dyes.shirt = softenDye(m.shirt);
      } });
  }
  return figures;
}

export function pickSamples({ scene, cast, world, place, windows = [] }) {
  const plan = scene.compiled?.filmQA?.colour;
  if (!plan || !scene.camera?.shots || !cast.actors[plan.hero]) return [];
  const clockByShot = shotTimes(scene, place, windows);
  if (!clockByShot.size) return [];
  const source = scene.time?.dur ? { ...scene, duration: scene.time.dur } : scene;
  const sim = scene.crowds?.length ? simulateCrowds(source, cast, world) : null;
  const figures = costumes(scene, cast, sim, plan);
  const view = wardrobeProjection(source, cast, world, sim);
  const candidates = [];
  for (const [index, times] of clockByShot) {
    const project = view(scene.camera.shots[index]);
    let best;
    for (const fraction of [.5, .25, .75]) {
      const clock = times[Math.floor(times.length * fraction)];
      const bodies = (project(clock.t) ?? []).filter(b => b.r >= .018 && figures.get(b.id)?.dye);
      const hero = bodies.find(b => b.id === plan.hero);
      if (!hero || bodies.length < 2) continue;
      const others = bodies.filter(b => b !== hero);
      const rank = Math.max(...others.map(b => b.r / hero.r)) + .18 * others.length;
      const identify = b => ({ ...b, costume: figures.get(b.id) });
      if (!best || best.rank < rank) best = { ...clock, rank, place: place.id,
        hero: identify(hero), others: others.map(identify) };
    }
    if (best) candidates.push(best);
  }
  return candidates.sort((a, b) => b.rank - a.rank).slice(0, 6);
}

// Measure brightness and chroma over the projected torso. Reject highlights on skin,
// hair and nearby objects whose colour is inconsistent with the garment.
function readCloth(rgb, width, height, body, quantile) {
  const { x, y, r, costume } = body;
  if (!/^#[0-9a-f]{6}$/i.test(costume.dye)) return;
  const base = costume.dye.slice(1).match(/../g).map(v => parseInt(v, 16));
  const mean = base.reduce((a, b) => a + b) / 3;
  const scores = [];
  for (let i = -5; i <= 5; i++) for (let j = -4; j <= 9; j++) {
    const col = Math.round((1 + x) * width / 2 + i * .058 * r * height);
    const row = Math.round((1 - y) * height / 2 + j * .06 * r * height);
    if (col < 0 || row < 0 || col >= width || row >= height) continue;
    const p = (row * width + col) * 3;
    const a = rgb[p], b = rgb[p + 1], c = rgb[p + 2];
    const avg = (a + b + c) / 3;
    if (avg < 14 || avg > 244 || avg > mean + 95) continue;
    const scale = Math.min(1.3, avg / Math.max(1, mean));
    if ([a,b,c].some((v,k) => Math.abs((v - avg) - (base[k] - mean) * scale) > 25)) continue;
    scores.push(.213 * a + .715 * b + .072 * c + .24 * (Math.max(a,b,c) - Math.min(a,b,c)));
  }
  if (scores.length >= 18) return Math.round(scores.sort((a,b) => a - b)[Math.floor(scores.length * quantile)]);
}

export function measureSample(sample, rgb, width, height) {
  // The hero often crosses dark sleeves or a prop over the chest. Prefer the lit fabric.
  const hero = readCloth(rgb, width, height, sample.hero, .75);
  const measured = [], conflicts = [];
  if (hero != null) for (const body of sample.others) {
    const score = readCloth(rgb, width, height, body, .5);
    if (score == null) continue;
    const foreground = body.r > sample.hero.r * 1.25;
    const entry = { id: body.costume.id, score, foreground, locked: body.costume.locked };
    measured.push(entry);
    if (score >= Math.max(108, hero * (foreground ? .82 : .95))) conflicts.push(entry.id);
  }
  return { place: sample.place, at: sample.at, shot: sample.shot, hero: hero ?? null, measured, conflicts };
}
