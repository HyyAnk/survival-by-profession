export function corrin({ l, prop, building, grade }) {
  const upper = (x) => 884 - (Math.abs(x) * 9) / (x < 0 ? 115 : 110);
  const lower = (x) => 838 + ((210 + x) * 29) / 350;
  const path = (line, width, color = '#b2a58c', lift = -0.025) =>
    (l.landStrips ??= []).push({ line, width, color, lift });
  // Church, shops and a lay-by share the grade of the lower bend.
  for (const [x, tenant] of [
    [-202, 'bakery'],
    [-179, 'pharmacy'],
    [-156, 'cafe'],
    [109, 'restaurant'],
  ]) {
    building(
      'shopfront_walkup',
      [x, 87],
      180,
      { w: 16, d: 12, floors: 2, tenant },
      lower(x),
      'CORRIN ' + tenant.toUpperCase(),
    );
    path(
      [
        [x, 72],
        [x, 82],
      ],
      17,
    );
    prop('bench', [x - 6, 76], 180);
  }
  building('parish_church', [-126, 94], 180, { w: 16, d: 24, style: 'timber' }, lower(-126), 'ST ANNE');
  for (const [i, x] of [-72, -32, 8, 48, 88].entries())
    building('detached_house', [x, 87], 180, { w: 10, d: 10, floors: (i % 2) + 1 }, lower(x));
  for (const [i, x] of [108, 131].entries())
    building(
      'shopfront_walkup',
      [x, -19],
      0,
      { w: 16, d: 12, floors: 2, tenant: i ? 'cafe' : 'clinic' },
      i ? 873.81 : upper(x),
      i ? 'PASS CAFE' : 'SUMMIT CLINIC',
    );
  for (const p of l.place.filter((p) => !p.prop)) {
    const [x, z] = p.at,
      top = z < 0,
      side = top ? -1 : 1,
      street = top ? 0 : 67;
    path(
      [
        [x, street + 5 * side],
        [x, z - side * (p.p.d / 2 - 1)],
      ],
      p.m === 'shopfront_walkup' ? 6 : 3,
    );
    if (p.m === 'shopfront_walkup' || p.m === 'parish_church') continue;
    prop('fence', [x - 6.3, street + side * 9], 0, { w: 7, variant: 1 }, 'yard_kit');
    prop('tree', [x + 7, street + side * 12], 0, { kind: top ? 'conifer' : 'birch' });
    prop('bed', [x - 4, street + side * 11], 0, { w: 3, d: 1.2 }, 'ground_kit');
    if (x % 3) prop('shed', [x + 5, z + side * 9], 0, { w: 5, d: 4 }, 'yard_kit');
  }
  // Walk around the gentle east end of the spur instead of crossing the steep scree face.
  const walk = [
    [142, 6.8, 873.1],
    [136, 18, 871.94],
    [124, 30, 870.4],
    [133, 46, 868.8],
    [139, 60.8, 866.92],
  ];
  grade(walk, 5, 19);
  l.draft.ridgeWalk = walk.map(([x, z]) => [x, z]);
  path([[142, 5], ...l.draft.ridgeWalk, [139, 62]], 3.4, '#bfa888', 0.028);
  for (const [x, z] of walk.slice(1, -1)) prop('lamp', [x - 2.3, z]);
  for (const x of [-87, -55, -23, 9, 42, 74]) {
    const z = 20 + Math.sin(x) * 2;
    grade(
      [
        [x, z, upper(x)],
        [x, z, upper(x)],
      ],
      6,
      21,
    );
    prop(x === 9 ? 'gazebo' : 'picnic', [x, z], 0, { size: 6 }, 'park_kit');
    path(
      [
        [x, 6],
        [x, z],
      ],
      2.3,
    );
  }
  for (let x = -106; x <= 100; x += 8) {
    if ([-87, -55, -23, 9, 42, 74].some((q) => Math.abs(x - q) < 5)) continue;
    prop('fence', [x, 12], 0, { w: 7.5, variant: 1 }, 'yard_kit');
  }
  l.draft.windbreaks = [
    [-194, -113, 32],
    [-102, -53, 34],
    [-29, 13, 36],
    [39, 95, 34],
  ];
  for (let i = 0; i < 26; i++) {
    const x = -185 + i * 11;
    prop('wall', [x, 49 + Math.sin(i) * 1.8], 0, { w: 11, d: 1 }, 'ground_kit');
    if (i % 4 === 0) prop('lamp', [x, 61]);
  }
  prop('bus_stop', [-159, 60], 180);
  prop('bus_stop', [112, 7]);
  path(
    [
      [-193, 55],
      [-152, 55],
    ],
    9,
  );
  path(
    [
      [92, 10],
      [120, 10],
    ],
    8,
  );
  for (const x of [-188, -177, -166]) prop('car', [x, 55]);
  for (const x of [94, 104]) prop('car', [x, 10]);
  l.draft.communities = ['Lower Corrin', 'Lookout Terrace'];
}
