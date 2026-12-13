// Coordinates in Atlas km. Restrict this catchment change to the V3 draft.
export function correctNorth(world) {
  const lake = world.terrain.lakes.find((l) => l.name.startsWith('Lake Wren'));
  const river = world.terrain.rivers.find((r) => r.name === 'Greywater River');
  if (!lake || !river || river.line[0].join() !== '47,20') throw Error('Unexpected Wren basin');
  // Follow the existing north face of the dam. Leave the crest dry between the pool and outlet.
  lake.poly.splice(4, 0, [47.35, 19.35], [47.15, 19.53], [46.83, 19.48]);
  lake.pool_m = 181;
  river.outlet_m = 175;
  river.line.unshift([47, 19.82]);
  const transfer = world.cities.find((c) => c.id === 'ALD').metro.find((r) => r.name === 'Summit Cable Car');
  transfer.stations[1][0] = 'Corrin Foothill Transfer';
  const dock = world.pois.find((p) => p.id === 'P22');
  dock.at = [52.4, 17.25];
  return world;
}
