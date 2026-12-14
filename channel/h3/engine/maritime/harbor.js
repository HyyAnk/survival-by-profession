import * as T from '../../vendor/three.module.js';
import { buildDocks } from './docks.js';
import { arrange } from './placement.js';
import { harborState, markerLights } from './conditions.js';
import { shipping } from './traffic.js';
import { fleet } from './hulls.js';
import { vessel } from './vessels.js';

export function buildHarbor(layout, ground, toon, palette, disaster) {
  const state = harborState(disaster);
  if (state.aging) {
    const rust = new T.Color(palette.chimney);
    palette = Object.fromEntries(
      Object.entries(palette)
        .map(([slot, c]) => [slot, new T.Color(c).lerp(rust, state.aging * 0.56).getHexString()])
        .map(([k, c]) => [k, '#' + c]),
    );
  }
  const material = toon('#ffffff'),
    colour = toon('#ffffff', true);
  const sail = toon(palette.line + '~sail');
  sail.side = T.DoubleSide;
  const docks = buildDocks(layout, ground, material, palette);
  const fine = [];
  for (const pier of docks.group.children) {
    pier.updateMatrix();
    for (const mesh of pier.children)
      if (mesh.name.includes(':fine:')) {
        fine.push({ mesh, center: mesh.boundingSphere.center.clone().applyMatrix4(pier.matrix) });
      }
  }
  const templates = new Map();
  const boats = arrange(layout, ground.waterAt).filter((b) => b.pier || !state.abandoned);
  for (const b of boats) {
    if (!templates.has(b.type)) templates.set(b.type, vessel(b.type, { material, colour, sail, palette }));
    const model = templates.get(b.type).clone();
    model.position.set(b.x, ground.waterAt(b.x, b.z).level, b.z);
    model.rotation.y = b.angle;
    docks.group.add(model);
    b.model = model;
  }
  docks.stats.moored = boats.filter((b) => b.pier).length;
  docks.stats.offshore = boats.length - docks.stats.moored;
  const animate = shipping(boats, docks.group, ground.waterAt, palette, state);
  const light = markerLights(docks, boats, palette, state, layout);
  let time = 0,
    swell = 1;
  docks.setTime = (t) => {
    time = t;
    animate(t, swell);
  };
  docks.setNight = (night, weather) => {
    const next = 1 + Math.min(1, (weather?.rain || 0) * 0.65 + Math.hypot(...(weather?.wind || [0, 0])) * 0.028);
    if (next !== swell) {
      swell = next;
      animate(time, swell);
    }
    light(night);
  };
  docks.update = (camera) => {
    for (const { mesh, center } of fine)
      mesh.visible = center.distanceToSquared(camera) < (mesh.visible ? 225 : 195) ** 2;
    for (const { model, type, wake } of boats) {
      const distance = model.position.distanceToSquared(camera);
      const reach = Math.min(4900, 760 + fleet[type][0] * 56);
      model.visible = distance < (reach + (model.visible ? 90 : 0)) ** 2;
      if (wake) wake.visible = model.visible && distance < 1800 ** 2;
      for (const child of model.children) if (child.name.includes(':fine:')) child.visible = distance < 480 ** 2;
    }
  };
  docks.setTime(0);
  return docks;
}
