// Extents along each surveyed straight, measured from the intersection or the
// specified mid-block station. The two plateau distances precede the taper ends.
const storefront = { furniture: 1.5, clear: 2.15, front: 0.85 };
const narrow = { furniture: 1.6, clear: 2.2, front: 0.7 };
const garden = { furniture: 1.8, clear: 2.25, front: 0.7 };
const freight = { furniture: 1.8, clear: 2.2, front: 0.5 };
export const districts = {
  ALD_river: {
    at: [39, 29.95],
    tree: 'birch',
    lamp: 3,
    stone: 'granite',
    // The Dam Road bridge railing runs across both street elevations on the west bank.
    retain: (p) => p.lot === 'ALD-OLD-0712' && [92439, 97360].includes(p.p.seed),
    sections: [
      { axes: [136, '191~1'], surface: 'alpine', main: [65, 94, 83, 119], cross: [21, 81, 31, 105] },
      {
        axes: [219, 354],
        surface: 'alpine',
        main: [134, 64, 175, 97],
        walk: { negative: { furniture: 1.85, clear: 3.4, front: 1 }, positive: storefront },
      },
      { axes: [3, 1337], surface: 'alpine', main: [108, 110, 130, 136] },
    ],
  },
  SLT_downtown: {
    at: [95.8, 89.15],
    tree: 'palm',
    lamp: 4,
    sections: [
      { axes: [68, 141], surface: 'terracotta', main: [65, 87, 85, 108], cross: [108, 35, 135, 54] },
      { axes: [70, 617], surface: 'terracotta', main: [77, 71, 101, 95] },
    ],
  },
  SLT_harbor: {
    at: [94.3, 86.5],
    size: [1600, 1200],
    tree: 'palm',
    lamp: 4,
    stone: 'slate',
    sections: [
      { axes: [67, 586], surface: 'coastal', main: [52, 106, 76, 136], walk: { negative: garden, positive: garden } },
      { axes: [69, 6], surface: 'coastal', main: [68, 55, 92, 72], cross: [16, 123, 22, 150] },
    ],
  },
  SLT_port: {
    at: [98.4, 91.3],
    size: [1800, 1200],
    tree: 'tall',
    lamp: 1,
    brickShops: true,
    sections: [
      // Walley runs uninterrupted between freight yards. No phantom junction at its centre.
      {
        axes: [151],
        station: { segment: 2, metres: 620 },
        surface: 'works',
        main: [128, 132, 192, 196],
        lanes: 6,
        carriageway: 20,
        walk: { negative: freight, positive: freight },
      },
      {
        axes: [7],
        station: { segment: 11, metres: 118 },
        surface: 'coastal',
        main: [82, 88, 108, 119],
        walk: { negative: { furniture: 2, clear: 3.5, front: 1 }, positive: storefront },
      },
      { axes: [75, 667], surface: 'works', main: [142, 115, 177, 143] },
    ],
  },
  THW_downtown: {
    at: [139.4, 88.45],
    tree: 'conifer',
    lamp: 3,
    stone: 'slate',
    brickShops: true,
    sections: [
      { axes: [50, 80], surface: 'forest', main: [84, 122, 109, 153], cross: [130, 134, 159, 162] },
      {
        axes: [5, 1245],
        surface: 'forest',
        main: [81, 141, 111, 179],
        walk: { negative: { furniture: 2.1, clear: 3.9, front: 1 }, positive: narrow },
      },
      { axes: ['51~1', 906], surface: 'forest', main: [143, 135, 173, 167] },
    ],
  },
};
