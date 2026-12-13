import { cut } from '../draft/cut.mjs';
import { segDist } from '../blocks/geom.mjs';
import { shapeSkyline } from '../w20/skyline.mjs';
import { profileStreets } from '../w21/streets.mjs';
import { reconcile } from '../w19/services.mjs';
import { bakeStreets } from '../../../channel/h3/engine/city-streets.js';
const avenue = 'IRV-S171';
const round = (n) => +n.toFixed(3);
function select(l) {
  const [a, b] = l.roads.find((r) => r.id === avenue).line;
  const near = (p) => segDist(p, a, b) <= 216;
  l.lots = l.lots.filter((o) => o.poly.some(near));
  const ids = new Set(l.lots.map((o) => o.id));
  l.place = l.place.filter((p) => (p.lot ? ids.has(p.lot) : near(p.at)));
  l.mass = l.mass.filter((p) => ids.has(p.lot));
}
function inherit(l, src, idx) {
  const offset = src.frame.origin_km.map((v, i) => round((v - l.frame.origin_km[i]) * 1000));
  const move = (p) => p.map((v, i) => round(v + offset[i]));
  const own = new Set(src.lots.map((p) => p.id)),
    shared = new Set(l.lots.filter((p) => own.has(p.id)).map((p) => p.id));
  if (!shared.size) throw Error('No shared blocks with ' + src.trial.base);
  const shift = (p) => ({ ...p, poly: p.poly.map(move) });
  const lots = new Map(src.lots.filter((p) => shared.has(p.id)).map((p) => [p.id, shift(p)]));
  l.lots = l.lots.map((p) => lots.get(p.id) ?? p);
  l.mass = l.mass.filter((p) => !shared.has(p.lot)).concat(src.mass.filter((p) => shared.has(p.lot)).map(shift));
  const [a, b] = l.roads.find((r) => r.id === avenue).line;
  const inside = (p) => p.every((v, i) => Math.abs(v - offset[i]) <= src.size_m[i] / 2);
  l.place = l.place.filter((p) => (p.lot ? !shared.has(p.lot) : !inside(p.at)));
  for (const p of src.place) {
    const at = move(p.at);
    if (p.lot ? !shared.has(p.lot) : !inside(at) || segDist(at, a, b) > 216) continue;
    l.place.push({ ...p, at, ...(p.lightSite == null ? {} : { lightSite: idx }) });
  }
  const [x, z, w, h] = src.streetFinish.sites[0];
  l.streetFinish.sites.push([...move([x, z]), w, h]);
  for (const r of l.roads) {
    const old = src.roads.find((s) => s.id === r.id);
    if (!old?.section) continue;
    const origin = move(old.section.origin);
    if (segDist(origin, a, b) > 216) continue;
    r.section = { ...old.section, origin };
    r.role = old.role;
  }
  return [...shared];
}
export function corridor(entries, locked, source) {
  const l = cut('IRV_thornley', [72.65, 56.25, 75.75, 58.55], { select });
  l.streetFinish = { sites: [], density: 2 };
  l.draft = { wave: 26 };
  reconcile(l, source, locked);
  shapeSkyline(l, locked);
  profileStreets(l);
  const parents = ['IRV_downtown_w21', 'IRV_station_w21'];
  l.draft.parents = parents.map((name, i) => ({
    name,
    lots: inherit(l, entries.find((e) => e.name === name).layout, i),
  }));
  const [a, b] = l.roads.find((r) => r.id === avenue).line;
  l.place = l.place.filter((p) => p.lot || segDist(p.at, a, b) <= 216);
  l.draft.spine = avenue;
  l.lodDist = [115, 340];
  l.trial = { phase: 'W26', frontages: l.place.filter((p) => p.frontage).length };
  // The street engine memoizes clipped roads. Bake once, after both station sections are in place.
  l.streets = bakeStreets(l);
  l.stats.lots = l.lots.length;
  return { name: 'IRV_thornley_w26', layout: l };
}
