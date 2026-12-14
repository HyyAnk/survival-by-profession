// Local metres in each authored crop. Keep older, explicitly pinned layouts untouched.
const charts = {
  SLT_seaport: {
    berths: { 1206: 'yard', 1223: 'fish', 1240: 'cargo', 1256: 'cargo', 1273: 'passenger' },
    lanes: [
      ['coastal', [935, -1940], [1160, 1530], 45],
      ['shipping', [1640, 1540], [1450, -2240], 85],
      ['leisure', [635, -960], [785, -635], 18],
    ],
  },
  BEL_oldharbor: {
    berths: {
      1769: 'fish',
      1776: 'marina',
      1783: 'ferry',
      1790: 'marina',
      1797: 'passenger',
      1804: 'fish',
      1811: 'marina',
    },
    lanes: [
      ['coastal', [-1390, -1570], [-1590, 1050], 50],
      ['leisure', [-1850, 940], [-1720, -1550], 25],
    ],
  },
  KES_narrows: {
    berths: { 1406: 'fish', 1415: 'cargo', 1424: 'tug', 1433: 'tug', 1442: 'cargo', 1451: 'fish', 1459: 'yard' },
    lanes: [
      ['shipping', [-1830, 1280], [-220, 1170], 60],
      ['coastal', [550, 1110], [1840, 1230], 35],
    ],
  },
  THW_downtown: {
    berths: {
      1370: 'fish',
      1378: 'marina',
      1386: 'fish',
      1394: 'marina',
      1402: 'fish',
      1410: 'marina',
      1418: 'fish',
    },
    lanes: [['leisure', [-1510, -1440], [-1330, 1290], 18]],
  },
  ALD_river: {
    river: ['river', [192, 0], [-2, -1], 55, 12],
    lanes: [['leisure', [192, -335], [-105, 260], 15]],
  },
  IRV_downtown: {
    river: ['barge', [-107, 0], [-3, -2], 22, 13],
    lanes: [['barge', [70, -355], [-420, 380], 9]],
  },
};

function riverPier([role, root, v, length, width]) {
  const dir = v.map((n) => n / Math.hypot(...v));
  const corner = (u, s) => [
    root[0] + dir[0] * u - (dir[1] * s * width) / 2,
    root[1] + dir[1] * u + (dir[0] * s * width) / 2,
  ];
  return {
    id: 'pier:' + role,
    district: role,
    root,
    dir,
    role,
    poly: [corner(-3, -1), corner(-3, 1), corner(length, 1), corner(length, -1)],
  };
}

export function chartLayout(layout) {
  const area = layout.draft?.base?.replace(/_w\d+$/, '');
  const chart = charts[area];
  if (!chart || layout.maritime) return layout;
  const piers = (layout.piers || []).map((p) => ({ ...p, role: chart.berths?.[p.id.split(':').at(-1)] }));
  if (chart.river) piers.push(riverPier(chart.river));
  const lanes = chart.lanes.map(([kind, a, b, halfWidth]) => ({ kind, a, b, halfWidth }));
  return { ...layout, piers, maritime: { area, lanes } };
}
