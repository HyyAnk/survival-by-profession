import { wear } from './conditions.js';
import { harbor } from './harbor.js';
import { terminal } from './freight.js';
import { serviceBerth } from './marine.js';
import { bankDetail } from './banks.js';
import { surfaces } from './geometry.js';
import { approaches, underpass } from './approaches.js';
export function installWaterfront(ctx) {
  const { layout, group, toon, kit, stats } = ctx;
  if (!layout.waterfront) return [];
  const { frame, finish } = surfaces(group, toon);
  const footprints = layout.place.filter((p) => !p.prop && !p.submerged);
  const occupied = (x, z, r) =>
    footprints.some((p) => Math.hypot(x - p.at[0], z - p.at[1]) < r + Math.hypot(p.p.w || 8, p.p.d || 8) / 2);
  const env = { ...ctx, frame, occupied, bridge: kit?.walkAt };
  const report = (stats.waterfront = { shore: bankDetail(env) });
  if (kit && layout.waterfront.approaches) {
    report.maintenance = approaches(env, kit);
    report.passage = underpass(env);
  }
  if (layout.waterfront.service) report.boats = env.piers.reduce((n, p) => n + serviceBerth(env, p), 0);
  if (layout.waterfront.terminal) report.freight = terminal(env);
  if (layout.waterfront.harbor) report.harbor = harbor(env);
  wear(env);
  return finish();
}
