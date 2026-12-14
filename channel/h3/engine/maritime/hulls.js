import * as T from '../../vendor/three.module.js';

// Waterline profiles of ambient craft. Length, beam, freeboard, livery, draft (m).
export const fleet = {
  container: [232, 32, 8, 'car_11', 3.5],
  feeder: [125, 21, 5, 'car_9', 3],
  tanker: [188, 29, 7, 'car_8', 3.5],
  cruise: [218, 31, 8, 'car_3', 3.5],
  ferry: [63, 14, 3.4, 'car_2', 2],
  excursion: [23, 6, 1.6, 'car_9', 1],
  barge: [34, 7, 1.4, 'metal_dark', 1.1],
  tug: [24, 8, 2.1, 'car_8', 1.65],
  trawler: [18, 5.4, 1.65, 'car_9', 1.2],
  yacht: [28, 6.8, 2.1, 'car_3', 1.3],
  sail: [13, 3.9, 1.12, 'car_3', 0.8],
  launch: [9, 2.85, 0.8, 'car_2', 0.48],
  speedboat: [7, 2.5, 0.68, 'car_1', 0.43],
  jetski: [3.1, 1.2, 0.45, 'car_5', 0.32],
  kayak: [4.3, 0.82, 0.29, 'car_5', 0.19],
  skiff: [5.7, 1.9, 0.55, 'car_9', 0.36],
};

export function hull([l, b, h, slot, draft], palette, material) {
  const positions = [],
    colours = [];
  const face = (a, b, c, d, s) => {
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    const rgb = new T.Color(palette[s]).toArray();
    for (let i = 0; i < 6; i++) colours.push(...rgb);
  };
  const stations = [
    [-0.5, 0.72],
    [-0.45, 0.96],
    [-0.33, 1],
    [0.22, 1],
    [0.34, 0.88],
    [0.43, 0.55],
    [0.5, 0.025],
  ];
  const bands = [
    [-draft, 0.56],
    [0, 0.9],
    [h * 0.14, 0.92],
    [h * 0.89, 1],
    [h, 1],
  ];
  const at = (i, j, s) => {
    const [x, w] = stations[i],
      [y, k] = bands[j];
    return [l * x * (0.94 + 0.06 * k), y, (s * w * k * b) / 2];
  };
  const end = stations.length - 1;
  for (let i = 0; i < end; i++) {
    for (const s of [-1, 1])
      for (let j = 0; j < 4; j++) {
        const a = s === 1 ? i : i + 1,
          c = s === 1 ? i + 1 : i;
        face(at(a, j, s), at(c, j, s), at(c, j + 1, s), at(a, j + 1, s), ['car_8', 'tire', slot, 'line'][j]);
      }
    face(at(i, 4, 1), at(i + 1, 4, 1), at(i + 1, 4, -1), at(i, 4, -1), 'metal');
    face(at(i, 0, -1), at(i + 1, 0, -1), at(i + 1, 0, 1), at(i, 0, 1), 'car_8');
  }
  for (const i of [0, end])
    for (let j = 0; j < 4; j++) {
      const s = i === 0 ? -1 : 1;
      face(at(i, j, s), at(i, j, -s), at(i, j + 1, -s), at(i, j + 1, s), j === 0 ? 'car_8' : slot);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  geo.computeVertexNormals();
  return new T.Mesh(geo, material);
}
