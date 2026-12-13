// Chainage on a named regional segment. Each coordinate is an access junction, not a building centroid.
const sites = [
  ['corrin', 'Corrin Pass', 'R1', 2, 0.8, 'village', 'mountain lodge', 'ALD'],
  ['firbank', 'Firbank', 'R1', 5, 0.25, 'village', 'forestry', 'ALD'],
  ['westgate', 'Westgate', 'R30', 2, 0.5, 'town', 'market', 'ALD'],
  ['upland', 'Upland Cross', 'R37', 2, 0.5, 'hamlet', 'hill farms', 'ALD'],
  ['pineford', 'Pineford', 'R9', 2, 0.5, 'village', 'timber', 'ALD'],
  ['woodend', 'Woodend', 'R9', 3, 0.75, 'hamlet', 'orchards', 'ALD'],
  ['ashby', 'Ashby Common', 'R9', 4, 0.75, 'village', 'dairy', 'ALD'],
  ['westvale', 'Westvale Green', 'R9', 5, 0.45, 'town', 'grain market', 'ALD'],
  ['mead', 'Mead End', 'R9', 5, 0.75, 'hamlet', 'grazing', 'ALD'],
  ['millbank', 'Millbank', 'R9', 6, 0.5, 'town', 'mill', 'SLT'],
  ['cliffhaven', 'Cliffhaven', 'R9', 7, 0.75, 'village', 'coastal trade', 'SLT'],
  ['sandwick', 'Sandwick', 'R9', 8, 0.75, 'hamlet', 'fishing', 'SLT'],
  ['granite', 'Granite Cross', 'R1', 9, 0.75, 'village', 'road services', 'IRV'],
  ['halfway', 'Halfway Green', 'R1', 15, 0.5, 'village', 'coach stop', 'SLT'],
  ['coalbeck', 'Coalbeck', 'R12', 2, 0.5, 'village', 'mining', 'IRV'],
  ['stonegate', 'Stonegate', 'R20', 1, 0.75, 'hamlet', 'quarry', 'IRV'],
  ['eastbridge', 'Eastbridge', 'R20', 2, 0.5, 'village', 'produce', 'IRV'],
  ['eastmoor', 'Eastmoor', 'R20', 3, 0.5, 'town', 'dairy market', 'IRV'],
  ['ridge', 'Ridge End', 'R20', 4, 0.5, 'hamlet', 'wind farms', 'THW'],
  ['rushmere', 'Rushmere', 'R7', 4, 0.5, 'village', 'reeds', 'KES'],
  ['fen', 'Fenwick', 'R5', 3, 0.5, 'hamlet', 'marsh farms', 'BEL'],
  ['heath', 'Heath Cross', 'R21', 2, 0.5, 'village', 'stockyards', 'THW'],
  ['cape', 'Cape Orchard', 'R38', 2, 0.5, 'hamlet', 'orchards', 'THW'],
];
export function settlements(world) {
  return sites.map(([key, name, road, index, f, tier, role, hub]) => {
    const line = world.roads.find((r) => r.id === road).line,
      a = line[index - 1],
      b = line[index];
    const at = a.map((v, i) => +(v + (b[i] - v) * f).toFixed(6));
    return { id: 'V-' + key, name, at, road, tier, role, hub, bearing: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  });
}
