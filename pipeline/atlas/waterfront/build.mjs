import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { BUILD_DIR } from '../lib.mjs';
import { survey } from './survey.mjs';
import { pathToFileURL } from 'node:url';
import { read, publish } from '../draft/publish.mjs';
import { run } from './log.mjs';
import { repairRoads } from './roads.mjs';

import { connectPiers } from './piers.mjs';
import { banks, coast } from './banks.mjs';
import { freight } from './freight.mjs';
export const sources = [
  'KES_narrows_w21',
  'IRV_company_w22',
  'IRV_thornley_w26',
  'BEL_oldharbor_w21',
  'THW_downtown_w21',
  'ALD_river_w21',
  'ALD_wren_w23',
  'KES_flats_w23',
  'KES_flood_w23',
  'SLT_sandwick',
  'SLT_freight',
];
export function develop(base) {
  if (base === 'SLT_freight') return freight();
  if (base === 'SLT_sandwick') return coast();
  const layout = read('layout', base),
    name = base.replace(/_w\d+$/, '_w47');
  layout.waterfront = { base, approaches: ['KES_narrows_w21', 'ALD_river_w21'].includes(base) };
  if (base === 'KES_narrows_w21' || base === 'ALD_river_w21' || layout.city === 'IRV')
    repairRoads(layout, layout.city === 'IRV' ? read('streets', 'IRV') : null);
  if (layout.piers?.length) connectPiers(layout);
  if (base === 'KES_narrows_w21') layout.waterfront.service = true;
  if (base === 'BEL_oldharbor_w21') {
    layout.waterfront.harbor = true;
    const roles = {
      1769: 'repair',
      1776: 'park',
      1783: 'market',
      1790: 'ferry',
      1797: 'marina',
      1804: 'heritage',
      1811: 'rescue',
    };
    for (const p of layout.piers) p.use = roles[p.id.split(':').at(-1)];
  }
  banks(layout);
  return { layout, name, base };
}
export function buildWaterfront() {
  return run('waterfront', sources.length, async (progress) => {
    const outputs = sources.map((base, i) => {
      progress(i + 1, base);
      return develop(base);
    });
    const layouts = outputs.map(({ name, layout: l, base }) => {
      const report = survey(l);
      if (report.piers.some((p) => p.max) || report.ends.some((e) => !e.tie))
        throw Error('Disconnected landing or road in ' + name);
      return {
        name,
        base,
        roads: report.roads,
        piers: report.piers.length,
        shore: l.waterfront.edge.length,
        sha256: createHash('sha256').update(JSON.stringify(l)).digest('hex'),
      };
    });
    publish(outputs);
    // The viewer resolves a bare name by first finding its family in the layout list.
    for (const { name, base } of outputs)
      if (!base) {
        const file = path.join(BUILD_DIR, 'layout', name + '.json'),
          alias = file.replace(/_w\d+\.json$/, '.json');
        if (!fs.existsSync(alias) || !fs.readFileSync(file).equals(fs.readFileSync(alias))) {
          const tmp = alias + '.' + process.pid + '.tmp';
          fs.copyFileSync(file, tmp);
          fs.renameSync(tmp, alias);
        }
      }
    const dir = path.join(BUILD_DIR, 'draft');
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'waterfront.json'),
      tmp = file + '.' + process.pid + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify({ wave: 47, status: 'draft', layouts }, null, 2));
    fs.renameSync(tmp, file);
  });
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await buildWaterfront();
