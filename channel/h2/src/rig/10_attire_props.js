  // ---------------------------------------------------------------- hair & headwear (right-facing head, r = 10)
  // each: { side, front, back, under?: {side, front, back} drawn behind the head circle }
  const HAIR = {
    messy_short: {
      side: "M-10.4,-0.5 C-11.4,-9.5 -5,-13.2 0.5,-12.6 C6,-13.2 11.2,-9 10.6,-1.5 L8.6,-4.6 L7.4,-1.8 L5.2,-5.8 L2.6,-3.2 L0.4,-6.6 L-2.6,-3.8 L-4.8,-6.8 L-7.4,-3.2 L-8.6,-5.2 Z",
      front: "M-10.4,-1 C-11.2,-9.5 -5,-13 0,-12.8 C5,-13 11.2,-9.5 10.4,-1 L8.6,-4.4 L6.8,-2.2 L4.8,-5.6 L2.2,-3.4 L0,-6.4 L-2.4,-3.6 L-4.8,-5.8 L-7,-2.4 L-8.8,-4.6 Z",
      back: "M-10.7,2.4 C-11.8,-9 -5,-13 0,-12.8 C5,-13 11.8,-9 10.7,2.4 C9.6,6.2 5.6,8.9 2,9.1 L0,8.3 L-2,9.1 C-5.6,8.9 -9.6,6.2 -10.7,2.4 Z",
    },
    bun: {
      side: "M-10.3,-0.5 C-11,-9.8 -4,-12.9 1,-12.5 C6,-12 10.6,-8 10.2,-3.5 C7,-6.6 3,-7.8 -1,-7.6 C-5,-7.4 -8.4,-4.6 -10.3,-0.5 Z M-1.6,-12.6 a4.4,4.4 0 1,0 -8.8,0 a4.4,4.4 0 1,0 8.8,0 Z",
      front: "M-10.3,-1 C-11,-10 -5,-12.8 0,-12.6 C5,-12.8 11,-10 10.3,-1 C8.6,-6 4.6,-7.6 0.6,-7.4 L0,-9.2 L-0.6,-7.4 C-4.6,-7.6 -8.6,-6 -10.3,-1 Z M4.2,-14 a4.2,4 0 1,0 -8.4,0 a4.2,4 0 1,0 8.4,0 Z",
      // H2-E026 fix: the bun circle wound the same way as the hair (it was reversed: the overlap cut a white "grin" out of the bun)
      back: "M-10.6,1.6 C-11.6,-9.4 -5,-12.9 0,-12.7 C5,-12.9 11.6,-9.4 10.6,1.6 C6,3.6 -6,3.6 -10.6,1.6 Z M4.4,-10.6 a4.4,4.2 0 1,1 -8.8,0 a4.4,4.2 0 1,1 8.8,0 Z",
    },
    bob: {
      side: "M-10.6,4.4 C-12.4,-8 -6,-13.2 0.5,-12.8 C6.5,-12.6 11,-8.5 10.6,-3 C7,-6.4 2,-7.6 -2,-7 C-4.2,-4 -5,0 -5.6,4.8 C-7.4,5.8 -9.6,5.4 -10.6,4.4 Z",
      front: "M-11,4.6 C-12.4,-8 -6,-13 0,-12.8 C6,-13 12.4,-8 11,4.6 C10,5.4 8.6,5.4 7.8,4.6 C8,-1 7,-5.6 0,-6.8 C-7,-5.6 -8,-1 -7.8,4.6 C-8.6,5.4 -10,5.4 -11,4.6 Z",
      back: "M-11.2,5.2 C-12.6,-8 -6,-13 0,-12.8 C6,-13 12.6,-8 11.2,5.2 C7,7.2 -7,7.2 -11.2,5.2 Z",
    },
    curly: {
      side: "M-10.4,0 C-12.6,-2 -12.2,-6 -10.6,-7.2 C-11.4,-10.6 -8,-13 -5.4,-12.4 C-4,-14.6 0,-14.8 1.6,-13 C4.6,-14.4 8,-12.6 8.2,-10 C11,-9.4 11.8,-6 10.4,-4.2 C8.6,-6 6.6,-5.4 5.4,-6.8 C3.6,-5 1,-5.6 0,-7 C-1.6,-5.4 -4,-5.8 -5,-7.4 C-6.6,-5 -8.6,-3.4 -10.4,0 Z",
      front: "M-10.6,-0.4 C-12.8,-2.4 -12.4,-6.4 -10.6,-7.6 C-11,-11 -7.6,-13.4 -5,-12.6 C-3.4,-14.8 0.4,-15 2,-13.2 C5,-14.6 8.4,-12.6 8.4,-10 C11.4,-9.6 12.6,-5.6 10.6,-0.4 C9.6,-4.2 8.4,-5.6 6,-6.4 C4,-5 1.6,-5.6 0,-7 C-1.6,-5.6 -4,-5 -6,-6.4 C-8.4,-5.6 -9.6,-4.2 -10.6,-0.4 Z",
      back: "M-11,3 C-13,0 -12.6,-6.4 -10.6,-7.6 C-11,-11 -7.6,-13.4 -5,-12.6 C-3.4,-14.8 0.4,-15 2,-13.2 C5,-14.6 8.4,-12.6 8.4,-10 C11.4,-9.6 13,-4 11,3 C9.8,6.8 5.6,9.2 0,9.5 C-5.6,9.2 -9.8,6.8 -11,3 Z",
    },
    ponytail: {
      side: "M-10.3,-0.5 C-11,-9.8 -4,-12.9 1,-12.5 C6,-12 10.6,-8 10.2,-3.5 C7,-6.6 3,-7.8 -1,-7.6 C-5,-7.4 -8.4,-4.6 -10.3,-0.5 Z",
      front: "M-10.3,-1 C-11,-10 -5,-12.8 0,-12.6 C5,-12.8 11,-10 10.3,-1 C8.6,-6 4.6,-7.6 0.6,-7.4 L0,-9.2 L-0.6,-7.4 C-4.6,-7.6 -8.6,-6 -10.3,-1 Z",
      back: "M-10.6,1.6 C-11.6,-9.4 -5,-12.9 0,-12.7 C5,-12.9 11.6,-9.4 10.6,1.6 C6,3.6 -6,3.6 -10.6,1.6 Z",
      under: { side: "M-9,-7 C-14,-6 -16,0 -14.6,8 C-13.6,11 -11.6,11 -11.2,8.4 C-11.8,3 -11,-1.4 -8,-4 Z", front: "", back: "M-2.6,-2 C-3.4,4 -2.6,10 0,13 C2.6,10 3.4,4 2.6,-2 Z" },
    },
    long_straggly: {
      side: "M-10.4,0 C-11.4,-9.6 -5,-13 0.5,-12.6 C6,-12.8 10.8,-9 10.4,-3.6 C7,-6.8 2,-7.6 -2.6,-6.6 C-4,-3 -4.2,1 -5,5 Z",
      front: "M-10.6,0 C-11.4,-9.6 -5,-13 0,-12.8 C5,-13 11.4,-9.6 10.6,0 C9,-5 6,-7.4 1.4,-7.6 L0,-6 L-1.4,-7.6 C-6,-7.4 -9,-5 -10.6,0 Z",
      back: "M-10.8,3 C-12,-9.4 -5,-13 0,-12.8 C5,-13 12,-9.4 10.8,3 C7,5 -7,5 -10.8,3 Z",
      under: {
        side: "M-6,-8 C-12,-6 -13.4,2 -12.6,12 L-10.6,9.6 L-9.6,14 L-7.4,10 L-6,14.4 L-4.4,9 C-4.4,3 -4,-2 -3,-6 Z",
        front: "M-9.6,-5 C-12.6,0 -12.6,7 -11.6,13 L-9.8,10.6 L-8.8,14 L-7.4,6 Z M9.6,-5 C12.6,0 12.6,7 11.6,13 L9.8,10.6 L8.8,14 L7.4,6 Z",
        back: "M-10.6,0 C-11.6,6 -10.6,12 -9.8,15 L-7.4,12.4 L-5.4,16 L-3,12.6 L-0.6,16.4 L1.6,12.6 L4,16 L6.2,12.4 L8.4,15.4 C10.4,10 11.4,5 10.6,0 Z",
      },
    },
    strands: { side: "M-6,-8.6 l-2.4,-5 M-2,-9.8 l-0.8,-5.4 M2.4,-9.8 l1.4,-5 M6,-8 l3,-4", front: "M-6,-8.6 l-2.4,-5 M-2,-9.8 l-0.8,-5.4 M2.4,-9.8 l1.4,-5 M6,-8.6 l3,-4", back: "M-6,-8.6 l-2.4,-5 M-2,-9.8 l-0.8,-5.4 M2.4,-9.8 l1.4,-5 M6,-8.6 l3,-4", stroke: true },
    // ---- women's hair set v2 (2026-10-17, owner: "seamless, a bit more detail, no overlapping circles") ----
    // Each style = ONE closed outline over the head (a bun or a ponytail root is part of that outline, never a second
    // circle), an optional `under` mass behind head and body whose seam is hidden under the head, and `lines` = a few
    // thin strand strokes. Where hair meets the head at the back it runs ON the head circle (A10,10 …) so no seam shows.
    // One style per heroine per STORY (both videos, every part); channel/h2/hair_registry.json spreads styles across stories.
    pixie: {
      side: "M-9.8,2.6 C-11.8,-6 -6.4,-12.6 0.8,-12.4 C6,-12.4 10,-10 11,-6.2 C11.6,-4.2 11.2,-2.6 10.4,-1.6 C9.6,-3.8 7.6,-5.6 5,-6.2 C2.6,-6.6 0,-5.8 -1.8,-4.2 C-3.4,-2.6 -4.4,0 -5.8,3.6 C-6.6,5.6 -7.4,6.4 -8.6,5.2 A10,10 0 0,1 -9.8,2.6 Z",
      front: "M-9.6,2 C-11.6,-6.6 -6.6,-12.8 0,-12.8 C6.6,-12.8 11.6,-6.6 9.6,2 C9.2,-2 8,-4.8 6,-6.2 C3,-4.6 -1,-4.4 -4.2,-5.6 C-6.6,-4.4 -8.6,-2 -9.6,2 Z",
      back: "M-10.2,1.4 C-11.2,-7.8 -6,-12.8 0,-12.8 C6,-12.8 11.2,-7.8 10.2,1.4 C7,4.6 3.4,4 0,5.4 C-3.4,4 -7,4.6 -10.2,1.4 Z",
      lines: {
        side: "M2,-12 C5,-10 8,-7.6 10.2,-3.4 M-2,-11.6 C-1,-9 1,-7.4 3.6,-6.8 M-6,-9 C-6.6,-5 -7.2,-1 -7.6,3",
        front: "M-6,-11 C-3,-8 1,-6 5.6,-6 M0,-12.6 C2,-10 4.6,-8 8,-7",
        back: "M0,-12.6 L0,3 M-5,-11.6 C-7,-6 -7.6,-2 -7.4,2.6 M5,-11.6 C7,-6 7.6,-2 7.4,2.6",
      },
    },
    sleek_bob: {
      side: "M-11,5.5 C-12.6,-6 -6.5,-12.4 0.5,-12 C6.8,-11.8 11.2,-8 10.8,-2.2 C8.6,-5.2 5.2,-6.6 1.8,-6.4 C-0.6,-6.2 -2.8,-4.6 -3.6,-1.6 C-4.2,1 -4,4 -3,6.4 C-5.6,7.6 -8.8,7.4 -11,5.5 Z",
      front: "M-11.6,6 C-13,-6 -7,-12.8 0,-12.8 C7,-12.8 13,-6 11.6,6 C10.4,6.8 8.8,6.6 8,5.8 C8.6,1 8.2,-3 6.4,-5.6 C3.8,-7.4 -1,-7.6 -4.6,-6.2 C-7.2,-4.8 -8.4,-1 -8,5.8 C-8.8,6.6 -10.4,6.8 -11.6,6 Z",
      back: "M-11.8,6.4 C-13,-6 -7,-12.8 0,-12.8 C7,-12.8 13,-6 11.8,6.4 C7.6,8 -7.6,8 -11.8,6.4 Z",
      lines: {
        side: "M-1,-10.8 C-4,-8 -6.5,-3 -7.2,4 M4,-11.4 C0,-9.6 -1.6,-7 -2.2,-4",
        front: "M-2,-12.4 C-5,-10 -8.4,-6 -9.8,2 M2.6,-12.2 C5.6,-10 8.6,-6 10,2 M-1,-12.6 C1,-10 3.8,-8 7,-6.6",
        back: "M0,-12.6 L0,-4 M-4,-12 C-6,-6 -7,0 -7,6 M4,-12 C6,-6 7,0 7,6",
      },
    },
    high_ponytail: {
      side: "M-9.8,2 C-11.6,-6.6 -6,-12.6 0.6,-12.2 C6.6,-12 10.8,-8.6 10.6,-3.6 C8,-6.4 4.6,-7.6 1.2,-7.4 C-1.6,-7.2 -3.6,-5.4 -4.4,-2.6 C-5,-0.6 -6.4,1.6 -8.2,5.6 A10,10 0 0,1 -9.8,2 Z",
      front: "M-9.4,3.4 C-11.8,-6 -6.6,-12.8 0,-12.8 C6.6,-12.8 11.8,-6 9.4,3.4 C8.4,-2.4 6,-6.6 0,-7.2 C-6,-6.6 -8.4,-2.4 -9.4,3.4 Z",
      back: "M-10,0 C-11,-8 -6,-12.8 0,-12.8 C6,-12.8 11,-8 10,0 A10,10 0 0,1 -10,0 Z",
      under: {
        side: "M-5,-9.6 C-9.6,-13.4 -15.6,-11 -16.8,-5.4 C-17.8,-0.2 -16.2,5.8 -13.4,10.2 C-14.6,5 -14,0 -11.8,-3 C-10.6,-4.4 -8.6,-5.2 -6,-5.8 Z",
        front: "M4,-8 C9,-13.2 14.2,-10.4 14.6,-4.4 C15,0.8 13.2,5 11.4,8 C11.6,3 11,-1 8.6,-3.6 Z",
        back: "M-3.4,-9 C-5.4,-4 -5.2,5 -4,14.6 C-2.4,16.6 2.4,16.6 4,14.6 C5.2,5 5.4,-4 3.4,-9 Z",
      },
      lines: {
        side: "M-2,-11.8 C-5,-10.4 -7,-8.6 -8.2,-7.2 M3,-11.8 C-1,-10.6 -4.4,-9.2 -7.8,-7.6",
        front: "M0,-12.6 C-0.4,-10.6 -0.4,-8.8 0,-7.4 M-5,-11.6 C-6.8,-9 -8.2,-5.6 -8.8,-1.6 M5,-11.6 C6.8,-9 8.2,-5.6 8.8,-1.6",
        back: "M-6.6,-11 C-4.4,-10.2 -2,-9.6 0,-9.4 M6.6,-11 C4.4,-10.2 2,-9.6 0,-9.4 M-5,-6 C-3,-7.6 -1.4,-8.6 0,-9.4 M5,-6 C3,-7.6 1.4,-8.6 0,-9.4",
      },
    },
    top_bun: {
      side: "M-9.8,2 C-11.6,-5.4 -8.8,-10.6 -4.4,-12.2 C-4.6,-15.4 -1.8,-17.6 1.4,-17.2 C4.6,-16.8 6.2,-14.2 5.4,-11.8 C8.8,-10.2 10.8,-7.4 10.6,-3.6 C8,-6.4 4.6,-7.6 1.2,-7.4 C-1.6,-7.2 -3.6,-5.4 -4.4,-2.6 C-5,-0.6 -6.4,1.6 -8.2,5.6 A10,10 0 0,1 -9.8,2 Z",
      front: "M-9.4,3.4 C-11.8,-6 -7.6,-12 -3.6,-12.8 C-4,-16 -2.2,-18 0,-18 C2.2,-18 4,-16 3.6,-12.8 C7.6,-12 11.8,-6 9.4,3.4 C8.4,-2.4 6,-6.6 0,-7.2 C-6,-6.6 -8.4,-2.4 -9.4,3.4 Z",
      back: "M-10,0 C-11,-7.6 -7,-12 -3.6,-12.8 C-4,-16 -2.2,-18 0,-18 C2.2,-18 4,-16 3.6,-12.8 C7,-12 11,-7.6 10,0 A10,10 0 0,1 -10,0 Z",
      lines: {
        side: "M-3.6,-12.6 C-1.6,-11.6 2,-11.6 4.6,-12.6 M-2.8,-15.6 C-0.6,-14.2 2,-14.2 4,-15 M0,-11.8 C-3,-10.8 -5.6,-8.6 -7.4,-5.4",
        front: "M-3.4,-13 C-1.4,-12.2 1.4,-12.2 3.4,-13 M-2.6,-15.8 C-0.8,-14.8 0.8,-14.8 2.6,-15.8 M0,-12.6 C-2,-10.4 -3,-8.8 -3.6,-7.4",
        back: "M-3.4,-13 C-1.4,-12.2 1.4,-12.2 3.4,-13 M-2.6,-15.8 C-0.8,-14.8 0.8,-14.8 2.6,-15.8 M0,-12.4 L0,4 M-6,-10 C-7.4,-5 -7.6,0 -7,5 M6,-10 C7.4,-5 7.6,0 7,5",
      },
    },
    long_wavy: {
      side: "M-9.2,3.9 C-11.6,-4 -7.4,-12.6 0.5,-12.2 C6.8,-12 11.2,-8 10.8,-2.2 C8.6,-5.2 5.2,-6.6 1.8,-6.4 C-0.6,-6.2 -2.8,-4.6 -3.6,-1.6 C-4.4,1.6 -4.8,5 -6,7.9 A10,10 0 0,1 -9.2,3.9 Z",
      front: "M-9.6,2.8 C-12.6,-6 -7,-12.8 0,-12.8 C7,-12.8 12.6,-6 9.6,2.8 C8.8,-2 7.6,-4.8 5.2,-6.2 C2.8,-7.4 -1.6,-7.4 -4.6,-6 C-7,-4.6 -8.4,-1.8 -9.6,2.8 Z",
      back: "M-10,0 C-11,-8 -6,-12.8 0,-12.8 C6,-12.8 11,-8 10,0 A10,10 0 0,1 -10,0 Z",
      under: {
        side: "M-5,-1 C-10.6,-3 -12.8,3 -12.8,9.6 C-12.8,14.6 -12.2,18.6 -10.8,22 C-9.6,20.4 -8.2,21.6 -6.8,22.8 C-5.8,21 -5,22 -4.2,22.4 C-4.6,17 -3.6,11 -2.2,7 Z",
        front: "M-8.4,-2.6 C-12.4,0 -13.2,8 -12.8,15.6 C-12.6,18.8 -11.4,21 -9.8,22.2 C-9,20.6 -8,21.4 -7.2,21.8 L-6.6,13.8 C-7,8 -7.4,2 -7,-1.2 Z M8.4,-2.6 C12.4,0 13.2,8 12.8,15.6 C12.6,18.8 11.4,21 9.8,22.2 C9,20.6 8,21.4 7.2,21.8 L6.6,13.8 C7,8 7.4,2 7,-1.2 Z",
        back: "M-10,-2 C-12.8,4 -12.8,14 -11.2,22 C-9.4,20.6 -7.6,22.6 -5.6,22.8 C-3.6,21.4 -1.8,23.2 0,23 C1.8,23.2 3.6,21.4 5.6,22.8 C7.6,22.6 9.4,20.6 11.2,22 C12.8,14 12.8,4 10,-2 Z",
      },
      lines: {
        side: "M-1,-11 C-4.4,-9 -7,-4.6 -7.8,1.6 M4.4,-11.4 C0.6,-9.6 -1.6,-7 -2.4,-4",
        front: "M-2.4,-12.4 C-5.4,-10.4 -8.2,-6.4 -9.4,-0.6 M2.4,-12.4 C5.4,-10.4 8.2,-6.4 9.4,-0.6 M0,-12.8 C0.4,-10.6 1,-8.6 2,-7.2",
        back: "M0,-12.6 L0,9 M-5,-11.4 C-8,-4 -8.6,4 -7.6,9 M5,-11.4 C8,-4 8.6,4 7.6,9",
      },
    },
    curly_cloud: {
      side: "M-9.6,4.6 C-13.4,4.6 -14,0.6 -12.2,-1.4 C-14.4,-3.8 -13,-8 -10,-8.4 C-10.2,-12 -6.6,-14.6 -3.4,-13.2 C-1.8,-15.6 2.6,-15.6 4,-13.2 C7.2,-14.2 10.6,-11.4 10,-8.4 C12.6,-7.2 12.8,-3.6 10.8,-2.4 C9.6,-4.8 7.6,-6.6 4.6,-6.8 C2.6,-6.2 0.6,-6.8 -1,-5.6 C-2.8,-4.6 -3.8,-2.4 -4.4,0 C-4.8,2.6 -5.4,5.4 -6.8,7.2 C-8.6,7.4 -9.6,6.2 -9.6,4.6 Z",
      front: "M-9.4,4 C-13.6,4.2 -14.4,-0.4 -12.4,-2.4 C-14.2,-5.4 -12,-9.4 -8.8,-9.4 C-8.6,-13 -4.6,-15.2 -1.6,-13.8 C0.6,-16 4.6,-15.4 5.4,-12.8 C9,-13.6 12.2,-10.6 11,-7.6 C13.6,-6 14,-1.4 12,0.4 C12.6,2.8 11.4,4.4 9.4,4 C9,0 8,-3.6 5.6,-5.4 C2.4,-4.4 -1.6,-4.6 -4.6,-5.6 C-7,-4 -8.8,-0.6 -9.4,4 Z",
      back: "M-10,4.8 C-14,4.4 -14.4,-0.4 -12.4,-2.4 C-14.2,-5.4 -12,-9.4 -8.8,-9.4 C-8.6,-13 -4.6,-15.2 -1.6,-13.8 C0.6,-16 4.6,-15.4 5.4,-12.8 C9,-13.6 12.2,-10.6 11,-7.6 C13.6,-6 14,-1.4 12,0.4 C13,3.6 11.4,6.2 9,5.6 C6,9.6 -6,9.6 -10,4.8 Z",
      lines: {
        side: "M-8.6,-4 c1,-1.4 2.6,-1.2 3,0.2 M-5.4,-10 c1,-1.4 2.6,-1.2 3,0.2 M1.6,-11 c1,-1.4 2.6,-1.2 3,0.2 M-10.6,1 c1,-1.4 2.6,-1.2 3,0.2",
        front: "M-7.4,-8 c1,-1.4 2.6,-1.2 3,0.2 M0.8,-11.2 c1,-1.4 2.6,-1.2 3,0.2 M6,-7.6 c1,-1.4 2.6,-1.2 3,0.2 M-11.4,-2 c1,-1.4 2.6,-1.2 3,0.2",
        back: "M-7.4,-8 c1,-1.4 2.6,-1.2 3,0.2 M0.8,-11.2 c1,-1.4 2.6,-1.2 3,0.2 M6,-7.6 c1,-1.4 2.6,-1.2 3,0.2 M-11.4,-2 c1,-1.4 2.6,-1.2 3,0.2 M-3,2 c1,-1.4 2.6,-1.2 3,0.2 M5,1 c1,-1.4 2.6,-1.2 3,0.2",
      },
    },
    // H2-E002 (waiter): slicked-back men's hair, one smooth cap with a high front line and two shine strokes
    slick_back: {
      side: "M-10.6,1.2 C-11.8,-8 -6,-12.8 0,-12.6 C5.2,-12.6 9.6,-10.2 10.3,-6.2 C6,-8.6 1,-8.8 -3,-7.6 C-6.2,-6.2 -8.8,-3 -10.6,1.2 Z",
      front: "M-10.5,-1.6 C-11.2,-10.6 -5,-13.1 0,-13 C5,-13.1 11.2,-10.6 10.5,-1.6 C9.4,-6.4 6,-8.8 2.4,-9.2 L1.2,-7.6 L0,-9.2 C-5,-9 -9,-6.6 -10.5,-1.6 Z",
      back: "M-10.7,2 C-11.8,-9 -5,-12.9 0,-12.8 C5,-12.9 11.8,-9 10.7,2 C9.6,6 5.6,8.8 0,9.2 C-5.6,8.8 -9.6,6 -10.7,2 Z",
      lines: { side: "M-6.4,-9.4 C-2.4,-11 2.6,-11.2 6.6,-9.8 M-8.4,-5.6 C-5,-8.2 -1,-9.4 3,-9.6", front: "M-6.6,-10.2 C-3,-11.6 3,-11.6 6.6,-10.2", back: "M-7,-9 C-3,-11 3,-11 7,-9" },
    },
    bald: { side: "", front: "", back: "" },
  };
  const HEADWEAR = {
    swim_cap: { side: "M-10.4,-0.4 C-11,-10.4 -4,-13.6 1,-13.2 C6.6,-12.8 11,-8.8 10.5,-2.6 C4,-4.4 -4,-3.6 -10.4,-0.4 Z", front: "M-10.5,-1.6 C-10.8,-11 -5,-13.6 0,-13.5 C5,-13.6 10.8,-11 10.5,-1.6 C4.6,-3.6 -4.6,-3.6 -10.5,-1.6 Z", back: "M-10.7,1.4 C-11.4,-10.4 -5,-13.6 0,-13.5 C5,-13.6 11.4,-10.4 10.7,1.4 C5,3 -5,3 -10.7,1.4 Z" },
    scrub_cap: { side: "M-10.4,-1 C-11,-10.6 -4,-13.4 1,-13 C6.6,-12.8 11,-9 10.4,-3.6 C4,-5.4 -4,-4.6 -10.4,-1 Z M-10.2,-2.4 C-4,-6 4,-6.8 10.4,-5", front: "M-10.5,-2.4 C-10.8,-11.2 -5,-13.4 0,-13.4 C5,-13.4 10.8,-11.2 10.5,-2.4 C4.6,-4.6 -4.6,-4.6 -10.5,-2.4 Z M-10.4,-4 C-4,-6.4 4,-6.4 10.4,-4", back: "M-10.7,0.8 C-11.4,-10.6 -5,-13.4 0,-13.4 C5,-13.4 11.4,-10.6 10.7,0.8 C5,2.4 -5,2.4 -10.7,0.8 Z" },
    paper_cap: { side: "M-10.8,-1.6 C-13,-8 -9.6,-14.8 -1,-14.8 C7.6,-15.2 12.4,-10 10.8,-3.8 C4,-6 -4,-5.4 -10.8,-1.6 Z", front: "M-11,-2.6 C-13.2,-9.6 -7,-15 0,-15 C7,-15 13.2,-9.6 11,-2.6 C4.6,-5 -4.6,-5 -11,-2.6 Z", back: "M-11.2,0.6 C-13.4,-9.4 -7,-15 0,-15 C7,-15 13.4,-9.4 11.2,0.6 C5,2.4 -5,2.4 -11.2,0.6 Z" },
    beanie: { side: "M-10.6,-2 C-11.2,-11 -4,-14.2 1,-13.8 C6.6,-13.4 11.2,-9.6 10.6,-4 Z M-11,-1.6 L10.8,-3.8 L11,-6.6 L-11.2,-4.6 Z", front: "M-10.8,-3 C-11,-12 -5,-14.4 0,-14.4 C5,-14.4 11,-12 10.8,-3 Z M-11.2,-2.4 L11.2,-2.4 L11.2,-5.6 L-11.2,-5.6 Z", back: "M-10.9,-1 C-11.2,-12 -5,-14.4 0,-14.4 C5,-14.4 11.2,-12 10.9,-1 Z M-11.2,0 L11.2,0 L11.2,-3.4 L-11.2,-3.4 Z" },
    bucket_hat: { side: "M-9.6,-4.6 C-9.8,-12.4 -4,-15 1,-14.6 C6,-14.2 9.6,-11.4 9.4,-5.4 Z M-14,-4.4 C-8,-6.6 8,-7 14.4,-4.4 C10,-2.4 -10,-2.2 -14,-4.4 Z", front: "M-8.8,-5.4 C-9,-13 -4,-15 0,-15 C4,-15 9,-13 8.8,-5.4 Z M-14.4,-4.6 C-8,-7 8,-7 14.4,-4.6 C9,-2.6 -9,-2.6 -14.4,-4.6 Z", back: "M-8.8,-5.4 C-9,-13 -4,-15 0,-15 C4,-15 9,-13 8.8,-5.4 Z M-14.4,-4.6 C-8,-7 8,-7 14.4,-4.6 C9,-2.6 -9,-2.6 -14.4,-4.6 Z" },
    cap: { side: "M-10,-3.5 C-10.5,-11 -3,-12.6 2,-12 C7,-11.6 9.8,-8.4 9.6,-4.2 L14.4,-3.4 C14.6,-2.2 10,-2 6,-2.6 L-10,-3.5 Z", front: "M-10.2,-3.6 C-10.4,-11.6 -5,-13.2 0,-13.2 C5,-13.2 10.4,-11.6 10.2,-3.6 Z M-9,-3.6 C-5,-1.4 5,-1.4 9,-3.6 C5,-5 -5,-5 -9,-3.6 Z", back: "M-10.4,-2.6 C-10.6,-11.6 -5,-13.2 0,-13.2 C5,-13.2 10.6,-11.6 10.4,-2.6 Z" },
    hood: {
      side: "M-12.6,6 C-14.6,-7 -7,-14.6 1,-14 C7,-13.6 11.4,-10 11.8,-5.2 C8.4,-7.8 5,-8.2 2,-7.6 C-2,-6.6 -4.2,-2 -4.6,5 C-7.4,7.6 -11,7.6 -12.6,6 Z",
      front: "M-13.2,7 C-14.8,-6 -8,-14.6 0,-14.6 C8,-14.6 14.8,-6 13.2,7 C11.6,8.6 9.6,8.4 8.6,6.6 C9.4,-1 6,-7.6 0,-7.8 C-6,-7.6 -9.4,-1 -8.6,6.6 C-9.6,8.4 -11.6,8.6 -13.2,7 Z",
      back: "M-13.4,8 C-15,-6 -8,-14.6 0,-14.6 C8,-14.6 15,-6 13.4,8 C8,10.4 -8,10.4 -13.4,8 Z",
      under: { side: "M-12,4 C-13,10 -9,13 -3,12 L-4,6 Z", front: "", back: "" },
    },
    headtorch: { side: "M-10.6,-4.4 C-4,-7.2 4,-7.2 10.4,-5.4 L10.4,-4 C4,-5.8 -4,-5.8 -10.6,-3 Z M8.6,-8.4 L12.8,-7.6 L12.6,-3.2 L8.4,-3.6 Z", front: "M-10.8,-5 C-4,-7.2 4,-7.2 10.8,-5 L10.8,-3.6 C4,-5.8 -4,-5.8 -10.8,-3.6 Z M-3,-8.8 L3,-8.8 L3,-4.2 L-3,-4.2 Z", back: "M-10.8,-3.8 C-4,-1.8 4,-1.8 10.8,-3.8 L10.8,-2.4 C4,-0.4 -4,-0.4 -10.8,-2.4 Z" },
    goggles_up: { side: "M-10.4,-6.8 C-4,-9.6 4,-9.8 10.2,-7.6 L10.2,-6.6 C4,-8.8 -4,-8.6 -10.4,-5.8 Z M3.6,-11.6 C3.6,-13.4 8.6,-13.2 8.6,-11.2 C8.6,-9.4 3.6,-9.6 3.6,-11.6 Z", front: "M-10.6,-8 C-4,-10.6 4,-10.6 10.6,-8 L10.6,-7 C4,-9.6 -4,-9.6 -10.6,-7 Z M-6.6,-11.4 C-6.6,-13.2 -1.2,-13.2 -1.2,-11.4 C-1.2,-9.6 -6.6,-9.6 -6.6,-11.4 Z M1.2,-11.4 C1.2,-13.2 6.6,-13.2 6.6,-11.4 C6.6,-9.6 1.2,-9.6 1.2,-11.4 Z", back: "M-10.8,-6 C-4,-4 4,-4 10.8,-6 L10.8,-5 C4,-3 -4,-3 -10.8,-5 Z" },
    // firefighter helmet (H2-E001): dome, long sloping back brim, short front brim; `deco` = the front shield.
    // headwear entry: { type: "fire_helmet", color, shield?: "#f3efe4", badge?: "9" } (badge digits drawn on the shield)
    fire_helmet: {
      side: "M-10.4,-3.6 C-10.8,-10.6 -5,-13.6 1,-13.3 C6.4,-13 10.6,-9.8 10.4,-5 Z M-10.4,-3.6 L10.4,-5 L12.6,-4.6 C12,-3.7 10.8,-3.5 9.6,-3.6 L-6,-2.6 C-9.6,-2.3 -12.6,-1.2 -15,0.2 C-14.4,-1.6 -12.8,-2.9 -10.4,-3.6 Z",
      front: "M-10.8,-4 C-11.2,-11.2 -6,-14 0,-14 C6,-14 11.2,-11.2 10.8,-4 Z M-10.8,-4 L10.8,-4 C12.6,-3.8 13.6,-3.1 13.6,-2.4 C9.6,-3.1 -9.6,-3.1 -13.6,-2.4 C-13.6,-3.1 -12.6,-3.8 -10.8,-4 Z",
      back: "M-10.8,-3.4 C-11.2,-11 -6,-13.8 0,-13.8 C6,-13.8 11.2,-11 10.8,-3.4 Z M-10.8,-3.4 L10.8,-3.4 C13.4,-2.6 14.4,0 13.8,2 C8.6,0.8 -8.6,0.8 -13.8,2 C-14.4,0 -13.4,-2.6 -10.8,-3.4 Z",
      deco: {
        side: "M7.2,-14 L10.4,-12.4 L10.9,-7.8 C10.2,-6.6 8.8,-6.4 7.9,-7.1 Z",
        front: "M-3.2,-15.6 L3.2,-15.6 L3.6,-9.6 C2.2,-7.8 -2.2,-7.8 -3.6,-9.6 Z",
        back: "",
        badge: { side: [9.1, -10.2, 0.62], front: [0, -11.9, 0.95] },
      },
    },
  };
  // H2-E002 (waiter): plain safety helmet (dome + all-round brim, longer peak) and a tall chef's toque (band + puff)
  HEADWEAR.hard_hat = {
    side: "M-10.2,-4 C-10.6,-11.6 -5,-14.2 0.6,-14 C6.4,-13.8 10.6,-10.6 10.2,-5 Z M-12.4,-3.6 L10.2,-5 L14.8,-4.4 C14.6,-3.2 12.6,-3 10.6,-3.2 L-12,-2.2 C-12.9,-2.4 -13,-3.2 -12.4,-3.6 Z",
    front: "M-10.6,-4.4 C-11,-12 -6,-14.6 0,-14.6 C6,-14.6 11,-12 10.6,-4.4 Z M-12.8,-4.4 L12.8,-4.4 C13.4,-3.6 13.2,-2.8 12.4,-2.6 L-12.4,-2.6 C-13.2,-2.8 -13.4,-3.6 -12.8,-4.4 Z",
    back: "M-10.6,-4.4 C-11,-12 -6,-14.6 0,-14.6 C6,-14.6 11,-12 10.6,-4.4 Z M-12.8,-4.4 L12.8,-4.4 C13.4,-3.6 13.2,-2.8 12.4,-2.6 L-12.4,-2.6 C-13.2,-2.8 -13.4,-3.6 -12.8,-4.4 Z",
  };
  HEADWEAR.chef_hat = {
    side: "M-9.8,-5 L9.8,-6.4 L9.4,-11 L-9.4,-9.8 Z M-9.4,-9.8 C-14,-12 -13,-22 -6,-22 C-4,-27 4,-27 6,-22.6 C13,-23 14,-13 9.4,-11 Z",
    front: "M-10,-5.6 L10,-5.6 L10,-10.6 L-10,-10.6 Z M-10,-10.6 C-15,-12 -14,-22.4 -6.4,-22 C-4.4,-27.4 4.4,-27.4 6.4,-22 C14,-22.4 15,-12 10,-10.6 Z",
    back: "M-10,-5.6 L10,-5.6 L10,-10.6 L-10,-10.6 Z M-10,-10.6 C-15,-12 -14,-22.4 -6.4,-22 C-4.4,-27.4 4.4,-27.4 6.4,-22 C14,-22.4 15,-12 10,-10.6 Z",
  };
  // H2-E003 (police): peaked police cap — flat top flaring wider than the head, straight band, short glossy peak
  HEADWEAR.police_cap = {
    side: "M-10.6,-3.6 L10.4,-4.2 L10.7,-7.6 L12.6,-11.4 C12.9,-12.8 11.8,-13.4 10.2,-13.4 L-10.6,-12.8 C-12.2,-12.6 -12.8,-11.8 -12.2,-11 L-10.8,-7.4 Z M9.4,-4.4 L15.6,-3.2 C15.8,-1.9 12.2,-1.5 9.2,-2.4 Z",
    front: "M-10.9,-3.8 L10.9,-3.8 L11.1,-7.6 L13.4,-11.2 C13.8,-12.8 11.8,-13.6 0,-13.6 C-11.8,-13.6 -13.8,-12.8 -13.4,-11.2 L-11.1,-7.6 Z M-9.8,-4 C-5,-1.3 5,-1.3 9.8,-4 C5,-5 -5,-5 -9.8,-4 Z",
    back: "M-10.9,-3.2 L10.9,-3.2 L11.1,-7.4 L13.4,-11.2 C13.8,-12.8 11.8,-13.6 0,-13.6 C-11.8,-13.6 -13.8,-12.8 -13.4,-11.2 L-11.1,-7.4 Z",
  };  // H2-E004 (security guard): fur hat (the plough leader) and frost — a white crust of ice/snow on top of the head
  // (headwear entry { type: "frost", color: "#f4f8fb" }, drawn over any other headwear when listed last)
  HEADWEAR.fur_hat = {
    side: "M-11.6,-1.6 C-12.8,-9.4 -8,-15.8 0.4,-15.8 C8.4,-15.8 12.6,-10 11.6,-3.2 C8,-4.6 -6,-3.8 -11.6,-1.6 Z M-11.6,-1.6 C-13,2 -12.4,5.4 -10,6.4 C-8.6,3.6 -8.6,0 -9,-2.6 Z",
    front: "M-12.2,-2.4 C-13.2,-10 -8,-16 0,-16 C8,-16 13.2,-10 12.2,-2.4 C8,-4.2 -8,-4.2 -12.2,-2.4 Z M-12.2,-2.4 C-13.6,1.6 -12.8,5.6 -10.4,6.8 C-9,3.6 -9.2,-0.4 -9.6,-3.2 Z M12.2,-2.4 C13.6,1.6 12.8,5.6 10.4,6.8 C9,3.6 9.2,-0.4 9.6,-3.2 Z",
    back: "M-12.2,-2.4 C-13.2,-10 -8,-16 0,-16 C8,-16 13.2,-10 12.2,-2.4 C12.8,3 11,6.6 8,7 C3,4.4 -3,4.4 -8,7 C-11,6.6 -12.8,3 -12.2,-2.4 Z",
  };
  HEADWEAR.frost = {
    side: "M-10.4,-4.6 C-10.8,-11.2 -5.4,-12.8 0.4,-12.6 C5.8,-12.4 10.4,-10 10.4,-5.4 C9.2,-6.6 8.4,-4.8 7,-6.2 C5.6,-7.6 4.4,-5.4 2.8,-6.8 C1.2,-8 0,-5.6 -1.6,-6.8 C-3.2,-8 -4.4,-5.6 -6,-6.8 C-7.6,-7.8 -8.6,-5.2 -10.4,-4.6 Z",
    front: "M-10.6,-4.6 C-11,-11.2 -6,-12.8 0,-12.8 C6,-12.8 11,-11.2 10.6,-4.6 C9.2,-6.2 8,-4.2 6.4,-5.8 C4.8,-7.4 3.6,-5 1.8,-6.6 C0,-8 -1.4,-5.2 -3.2,-6.6 C-5,-7.8 -6.2,-5 -8,-6.2 C-9.2,-7 -9.8,-4.6 -10.6,-4.6 Z",
    back: "M-10.6,-4 C-11,-11 -6,-12.8 0,-12.8 C6,-12.8 11,-11 10.6,-4 C9,-5.6 7.6,-3.6 6,-5.2 C4.4,-6.8 3,-4.4 1.2,-6 C-0.6,-7.4 -2,-4.8 -3.8,-6 C-5.6,-7.2 -6.8,-4.4 -8.6,-5.6 C-9.6,-6.2 -10,-4.2 -10.6,-4 Z",
  };


  const FACEWEAR = {
    // beard (owner 2026-10-20, style "B · short"): one solid colour from the sideburns round the jaw and chin, a moustache
    // edge over the mouth, a little below the chin; drawn UNDER the eyes and mouth (the talking mouth stays visible on it)
    beard: {
      side: "M-4.8,-0.6 C-4.2,2.4 -2.4,4.2 0.4,4.4 C2.4,4.6 3.6,3.6 5.4,3.4 C7,3.2 8.4,3.2 9.8,2.6 A10.4,10.4 0 0 1 8.4,7.4 C8.4,9.8 6.8,11.8 3.6,11.9 C0.6,12 -2.4,10.8 -3.8,8.2 C-4.8,6 -5.4,2.6 -4.8,-0.6 Z",
      front: "M-9.9,0.2 A10.4,10.4 0 0 0 -7.6,7.2 C-6.2,9.8 -3.4,11.7 0,11.8 C3.4,11.7 6.2,9.8 7.6,7.2 A10.4,10.4 0 0 0 9.9,0.2 C8.6,1.6 7.2,2.6 5.6,3.1 C4,3.6 2.2,2.8 0,3.3 C-2.2,2.8 -4,3.6 -5.6,3.1 C-7.2,2.6 -8.6,1.6 -9.9,0.2 Z",
      back: "",
      under: true, fill: "#9a9a9a", patch: [1.1, 1.0],
    },
    // H2-E005 (construction worker): a thick moustache (Mack, mockup option A "chevron", h2/mockups/moustache_options.png) —
    // a solid block over the upper lip, two lobes parted under the nose line; drawn UNDER the eyes and mouth, the mouth sits
    // a little lower (mouthDy) and gets a thin skin rim when it opens. { type: "moustache", color, thin?: true } = a pencil line.
    moustache: {
      side: "M-0.9,4 C-0.5,2.1 1.8,1.3 3.8,1.7 C5.6,1.2 8.3,1.4 10.3,2.3 C10.8,3.5 10.2,4.7 8.9,4.7 C7.4,4.7 5.6,4.3 3.8,4.6 C2.2,4.9 0.1,5.3 -0.9,4 Z",
      front: "M-5.8,3.8 C-5.4,1.8 -3,1.4 -1.2,1.8 C-0.6,1.9 -0.2,2.2 0,2.4 C0.2,2.2 0.6,1.9 1.2,1.8 C3,1.4 5.4,1.8 5.8,3.8 C6,5 5.1,5.4 4,4.9 C2.6,4.4 1.2,4.5 0,4.9 C-1.2,4.5 -2.6,4.4 -4,4.9 C-5.1,5.4 -6,5 -5.8,3.8 Z",
      back: "",
      thin: {
        side: "M0.2,3.8 C1.4,2.5 3,2.3 3.9,2.8 C5.6,2.1 8,2.2 9.8,2.9 C8,3.6 5.6,3.6 3.8,3.9 C2.6,4.1 1.2,4.2 0.2,3.8 Z",
        front: "M-4.8,3.6 C-3.6,2.4 -1.6,2.2 0,2.8 C1.6,2.2 3.6,2.4 4.8,3.6 C3.6,3.6 1.6,3.5 0,3.9 C-1.6,3.5 -3.6,3.6 -4.8,3.6 Z",
        back: "",
      },
      under: true, fill: "#b9b9b3", patch: [0.6, 0.5], mouthDy: 0.8,
    },
    glasses: { side: "M-0.8,-0.4 a2.6,2.6 0 1,0 5.2,0 a2.6,2.6 0 1,0 -5.2,0 Z M4.8,-0.4 a2.4,2.6 0 1,0 4.6,0 a2.4,2.6 0 1,0 -4.6,0 Z M4.4,-0.6 L4.8,-0.6 M-0.8,-0.8 L-8,-1.6", front: "M-6.2,-0.5 a2.7,2.7 0 1,0 5.4,0 a2.7,2.7 0 1,0 -5.4,0 Z M0.8,-0.5 a2.7,2.7 0 1,0 5.4,0 a2.7,2.7 0 1,0 -5.4,0 Z M-0.8,-0.8 L0.8,-0.8", back: "" },
    mask: { side: "M-0.6,2.4 C2,1.2 8,1.4 10.2,2.8 C10.6,6 9,8.6 5.6,9.2 C2.6,9.4 0.4,7.6 -0.6,5.6 Z M-0.6,3 L-9.4,0.6 M-0.4,5.4 L-9,4.6", front: "M-6.6,2.4 C-3,1.2 3,1.2 6.6,2.4 C7,6.4 4,9 0,9 C-4,9 -7,6.4 -6.6,2.4 Z M-6.6,2.8 L-9.8,1.6 M6.6,2.8 L9.8,1.6", back: "M-10,1.6 C-4,3.4 4,3.4 10,1.6" },
  };

  // ---------------------------------------------------------------- body accessories (drawn from joints)
  // make(F, a, layer) creates elements; draw(F, J, a) updates them. a = { type, color, ... } from the cast spec
  const BODY = {
    stethoscope: {
      make: (F, a, g) => ({ tube: el("path", { fill: "none", stroke: INK, "stroke-width": 1.5, "stroke-linecap": "round" }, g), chest: el("circle", { r: 1.9, fill: "#c9d0d6", stroke: INK, "stroke-width": 1 }, g) }),
      draw: (o, J) => {
        const n = J.neck, cp = add(J.sh, [3, 11]);
        if (J.view === "back") { o.tube.setAttribute("d", `M${P(add(n, [-4.4, 0.4]))} Q${P(add(n, [0, -1.8]))} ${P(add(n, [4.4, 0.4]))}`); o.chest.setAttribute("opacity", 0); return; }
        const fr = J.view === "front";
        const c = fr ? add(J.sh, [3.4, 11]) : cp;
        o.tube.setAttribute("d", `M${P(add(n, [-4.4, 0.6]))} C${P(add(n, [-5, 9]))} ${P(add(n, [5, 9]))} ${P(add(n, [4.4, 0.6]))} M${P(add(n, [2.4, 5.6]))} Q${P(add(n, [4.5, 9]))} ${P(c)}`);
        o.chest.setAttribute("opacity", 1); o.chest.setAttribute("cx", n2(c[0])); o.chest.setAttribute("cy", n2(c[1] + 1.6));
      },
    },
    cord_whistle: {
      make: (F, a, g) => ({ cord: el("path", { fill: "none", stroke: a.color || "#d33a2c", "stroke-width": 1.1, "stroke-linecap": "round" }, g), w: el("path", { fill: a.item || "#d9dde0", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g), ring: a.ring ? el("circle", { r: 1.3, fill: "none", stroke: "#e2b23a", "stroke-width": 1 }, g) : null }),
      draw: (o, J) => {
        const n = J.neck, tip = add(J.sh, [J.view === "side" ? 2.4 : 0.6, 9.6]);
        if (J.view === "back") { o.cord.setAttribute("d", `M${P(add(n, [-4, 0.4]))} Q${P(add(n, [0, -1.6]))} ${P(add(n, [4, 0.4]))}`); o.w.setAttribute("opacity", 0); if (o.ring) o.ring.setAttribute("opacity", 0); return; }
        o.cord.setAttribute("d", `M${P(add(n, [-3.8, 0.6]))} L${P(tip)} L${P(add(n, [3.8, 0.6]))}`);
        o.w.setAttribute("opacity", 1); o.w.setAttribute("d", `M${P(add(tip, [-1.6, 0]))} l3.4,0 l0.6,2.6 l-4.4,0.6 Z`);
        if (o.ring) { o.ring.setAttribute("opacity", 1); o.ring.setAttribute("cx", n2(tip[0] + 2.2)); o.ring.setAttribute("cy", n2(tip[1] - 1.4)); }
      },
    },
    lanyard_keys: {
      make: (F, a, g) => ({ cord: el("path", { fill: "none", stroke: a.color || "#2a4f8f", "stroke-width": 1.4, "stroke-linecap": "round" }, g), k: el("path", { fill: a.keyColor || "#d9b24a", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g) }),
      draw: (o, J) => {
        const n = J.neck, tip = add(J.sh, [J.view === "side" ? 2 : 0.4, 12]);
        if (J.view === "back") { o.cord.setAttribute("d", `M${P(add(n, [-4, 0.4]))} Q${P(add(n, [0, -1.6]))} ${P(add(n, [4, 0.4]))}`); o.k.setAttribute("opacity", 0); return; }
        o.cord.setAttribute("d", `M${P(add(n, [-3.6, 0.6]))} L${P(tip)} L${P(add(n, [3.6, 0.6]))}`);
        o.k.setAttribute("opacity", 1); const kx = tip[0], ky = tip[1]; o.k.setAttribute("d", `M${n2(kx - 1.6)},${n2(ky + 1.6)} a1.6,1.6 0 1,0 3.2,0 a1.6,1.6 0 1,0 -3.2,0 Z M${n2(kx - 0.5)},${n2(ky + 3)} L${n2(kx + 0.5)},${n2(ky + 3)} L${n2(kx + 0.5)},${n2(ky + 7.6)} L${n2(kx + 1.6)},${n2(ky + 7.6)} L${n2(kx + 1.6)},${n2(ky + 6.6)} L${n2(kx + 0.5)},${n2(ky + 6.6)} L${n2(kx + 0.5)},${n2(ky + 5.8)} L${n2(kx + 1.4)},${n2(ky + 5.8)} L${n2(kx + 1.4)},${n2(ky + 5)} L${n2(kx + 0.5)},${n2(ky + 5)} L${n2(kx - 0.5)},${n2(ky + 7.6)} Z`);
      },
    },
    id_badge: {
      make: (F, a, g) => ({ cord: el("path", { fill: "none", stroke: a.color || "#3a3f44", "stroke-width": 1.1 }, g), card: el("rect", { width: 4.2, height: 5.4, rx: 0.6, fill: a.card || "#f2f2ee", stroke: INK, "stroke-width": 0.8 }, g) }),
      draw: (o, J) => {
        const n = J.neck, tip = add(J.sh, [J.view === "side" ? 2 : 0, 10.4]);
        if (J.view === "back") { o.cord.setAttribute("d", `M${P(add(n, [-4, 0.4]))} Q${P(add(n, [0, -1.6]))} ${P(add(n, [4, 0.4]))}`); o.card.setAttribute("opacity", 0); return; }
        o.cord.setAttribute("d", `M${P(add(n, [-3.6, 0.6]))} L${P(tip)} L${P(add(n, [3.6, 0.6]))}`);
        o.card.setAttribute("opacity", 1); o.card.setAttribute("x", n2(tip[0] - 2.1)); o.card.setAttribute("y", n2(tip[1]));
      },
    },
    towel: {
      make: (F, a, g) => ({ t: el("path", { fill: a.color || "#3d7fc4", stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g), st: el("path", { fill: "none", stroke: "#f2f4f6", "stroke-width": 1.1, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        const s = J.sh, u = J.up, side = J.view === "side";
        const perp = [-u[1], u[0]];
        const w = side ? 6.4 : 9, dn = mul(u, -6.5);
        const a = add(s, mul(perp, -w)), b = add(s, mul(perp, w));
        o.t.setAttribute("d", `M${P(add(a, mul(u, 2.4)))} Q${P(add(s, mul(u, 6.4)))} ${P(add(b, mul(u, 2.4)))} L${P(add(add(b, dn), mul(perp, 1)))} Q${P(add(add(s, dn), mul(u, -3)))} ${P(add(add(a, dn), mul(perp, -1)))} Z`);
        o.st.setAttribute("d", `M${P(add(add(a, mul(u, -2.6)), mul(perp, 0.6)))} Q${P(add(s, mul(u, 1.2)))} ${P(add(add(b, mul(u, -2.6)), mul(perp, -0.6)))}`);
      },
    },
    tie_torn: {
      make: (F, a, g) => ({ t: el("path", { fill: a.color || "#3c3f3e", stroke: INK, "stroke-width": 0.8 }, g) }),
      draw: (o, J) => { if (J.view === "back") { o.t.setAttribute("d", ""); return; } const n = add(J.neck, [0.4, 1.5]); o.t.setAttribute("d", `M${P(n)} l1.6,0 l0.8,9 l-1.4,3 l-1.6,-3 Z`); },
    },
    // H2 look rule 5.9 (2026-10-17): ONE main garment in one solid colour — a jacket/coat/cardigan drawn as a torso
    // panel + long sleeves over the stick body (legs stay sticks). a = { type: "jacket", color, length: "jacket"|"coat" }
    jacket: {
      make: (F, a, g) => {
        const fill = a.color || "#c49a5c";
        const sl = (k) => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": 6.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), col: el("path", { fill: "none", stroke: fill, "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round" }, g) });
        const back = sl(0);
        const torso = el("path", { fill, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, g);
        const front = sl(1);
        return { sleeves: [back, front], torso };
      },
      draw: (o, J, a, st) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", coat = a.length === "coat";
        const w1 = side ? 4.2 : 6.4, w2 = side ? (coat ? 5.2 : 4.4) : coat ? 7.6 : 6.4;
        const top = add(J.sh, mul(u, 1.6)), bot = add(J.hip, mul(u, coat ? -5 : 1));
        let tl = add(top, mul(perp, -w1)), tr = add(top, mul(perp, w1)), br = add(bot, mul(perp, w2)), bl = add(bot, mul(perp, -w2));
        if (coat && side && st && st.sec) { const k = Math.max(-6, Math.min(6, 0.26 * ((st.sec.s || 0) + 0.6 * (st.sec.b || 0)))); bl = add(add(bl, mul(perp, -k)), mul(u, 0.25 * Math.abs(k))); br = add(br, mul(perp, -0.45 * k)); } // motion 3: the hem trails
        o.torso.setAttribute("d", `M${P(tl)} Q${P(add(top, mul(u, 1.4)))} ${P(tr)} L${P(br)} L${P(bl)} Z`);
        [0, 1].forEach((i) => {
          const s0 = side ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * w1 * 0.75));
          const d = `M${P(s0)} L${P(J.elbow[i])} L${P(lerpP(J.elbow[i], J.hand[i], 0.78))}`;
          o.sleeves[i].ink.setAttribute("d", d); o.sleeves[i].col.setAttribute("d", d);
        });
      },
    },
    // delivery backpack: a box on the back (side / back view), two straps over the shoulders (front view)
    backpack: {
      make: (F, a, g) => ({ box: el("path", { fill: a.color || "#f07d1a", stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, g), st: el("path", { fill: "none", stroke: a.color || "#f07d1a", "stroke-width": 1.8, "stroke-linecap": "round" }, g) }),
      draw: (o, J, a, st) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        const c = add(lerpP(J.sh, J.hip, 0.36), mul(J.up, -((st && st.sec && st.sec.bob) || 0))); // motion 3: the pack bounces on each footfall
        const quad = (cc, hw, hh) => { const p1 = add(add(cc, mul(perp, -hw)), mul(u, hh)), p2 = add(add(cc, mul(perp, hw)), mul(u, hh)), p3 = add(add(cc, mul(perp, hw)), mul(u, -hh)), p4 = add(add(cc, mul(perp, -hw)), mul(u, -hh)); return `M${P(p1)} L${P(p2)} L${P(p3)} L${P(p4)} Z`; };
        if (J.view === "front") { o.box.setAttribute("d", ""); o.st.setAttribute("d", `M${P(add(J.sh, mul(perp, -3.4)))} l${P(mul(u, -9))} M${P(add(J.sh, mul(perp, 3.4)))} l${P(mul(u, -9))}`); return; }
        o.st.setAttribute("d", "");
        o.box.setAttribute("d", side ? quad(add(c, mul(perp, -9.4)), 4.6, 7.4) : quad(c, 7, 7.6));
      },
    },
    // a carried can (fuel can, jerrycan) hanging from one hand: a = { type: "hand_can", hand: 0|1, color }
    hand_can: {
      make: (F, a, g) => ({ c: el("path", { fill: a.color || "#c8102e", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g), h: el("path", { fill: "none", stroke: INK, "stroke-width": 1.1, "stroke-linecap": "round" }, g) }),
      draw: (o, J, a) => {
        const h = J.hand[a.hand ?? 1];
        o.h.setAttribute("d", `M${n2(h[0] - 1.6)},${n2(h[1] + 1.2)} L${n2(h[0])},${n2(h[1] - 0.4)} L${n2(h[0] + 1.6)},${n2(h[1] + 1.2)}`);
        o.c.setAttribute("d", `M${n2(h[0] - 3)},${n2(h[1] + 1.2)} L${n2(h[0] + 3)},${n2(h[1] + 1.2)} L${n2(h[0] + 3)},${n2(h[1] + 8.6)} L${n2(h[0] - 3)},${n2(h[1] + 8.6)} Z`);
      },
      over: true,
    },
    // breathing set worn on the back: yellow cylinder + black frame (side / back view), straps in front view
    air_pack: {
      make: (F, a, g) => ({ c: el("path", { fill: a.color || "#f2c230", stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, g), st: el("path", { fill: "none", stroke: "#2b2f33", "stroke-width": 1.8, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], c = lerpP(J.sh, J.hip, 0.38);
        const quad = (cc, hw, hh) => { const p1 = add(add(cc, mul(perp, -hw)), mul(u, hh)), p2 = add(add(cc, mul(perp, hw)), mul(u, hh)), p3 = add(add(cc, mul(perp, hw)), mul(u, -hh)), p4 = add(add(cc, mul(perp, -hw)), mul(u, -hh)); return `M${P(p1)} L${P(p2)} L${P(p3)} L${P(p4)} Z`; };
        if (J.view === "front") { o.c.setAttribute("d", ""); o.st.setAttribute("d", `M${P(add(J.sh, mul(perp, -3.6)))} l${P(mul(u, -10))} M${P(add(J.sh, mul(perp, 3.6)))} l${P(mul(u, -10))}`); return; }
        o.st.setAttribute("d", "");
        o.c.setAttribute("d", J.view === "side" ? quad(add(c, mul(perp, -8.4)), 3.4, 8.6) : quad(c, 4.4, 9));
      },
    },
    // neck wrap: a scarf (tail down the chest) or a turnout-coat collar with a reflective stripe (a.stripe)
    scarf: {
      make: (F, a, g) => ({ w: el("path", { fill: a.color || "#c8102e", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g), tail: a.tail === false ? null : el("path", { fill: a.color || "#c8102e", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g), st: a.stripe ? el("path", { fill: "none", stroke: a.stripe, "stroke-width": 1.3, "stroke-linecap": "round" }, g) : null }),
      draw: (o, J, a, st) => {
        const collar = a.tail === false, u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        const sl = side && st && st.sec ? -Math.max(-4, Math.min(4, 0.12 * ((st.sec.s || 0) + (st.sec.b || 0)))) : 0; // motion 3: the ends trail
        const n = add(J.neck, mul(u, collar ? -1.6 : -2));
        const w = collar ? (side ? 5.4 : 7.4) : side ? 5 : 6.8, h = collar ? 2.4 : 3.2;
        const l = add(n, mul(perp, -w)), r = add(n, mul(perp, w));
        o.w.setAttribute("d", `M${P(add(l, mul(u, h)))} Q${P(add(n, mul(u, h + 1.6)))} ${P(add(r, mul(u, h)))} L${P(add(r, mul(u, -1.6)))} Q${P(add(n, mul(u, -3.4)))} ${P(add(l, mul(u, -1.6)))} Z`);
        if (o.st) o.st.setAttribute("d", `M${P(add(add(l, mul(u, 0.2)), mul(perp, 0.6)))} Q${P(add(n, mul(u, -1.2)))} ${P(add(add(r, mul(u, 0.2)), mul(perp, -0.6)))}`);
        if (o.tail) {
          // two short, wide ends hanging off to one side (never a tie down the middle)
          const t0 = add(n, mul(perp, J.view === "back" ? -3.4 : side ? -2.4 : 3.6));
          const end = (dx, len, w2, lean) => { const a = add(t0, mul(perp, dx)), b = add(add(a, mul(u, -len)), mul(perp, lean)); return `M${P(add(a, mul(perp, -w2)))} L${P(add(a, mul(perp, w2)))} L${P(add(b, mul(perp, w2 + 0.5)))} L${P(add(b, mul(perp, -w2 - 0.5)))} Z`; };
          o.tail.setAttribute("d", `${end(1.4, 10, 1.9, 1.6 + sl)} ${end(-1.2, 7.6, 1.8, 0.4 + sl * 0.8)}`);
        }
      },
    },
    bandage_hand: {
      make: (F, a, g) => ({ b: el("circle", { r: 2.6, fill: "#f4f1ea", stroke: INK, "stroke-width": 0.9 }, g) }),
      draw: (o, J, a) => { const h = J.hand[a.hand ?? 1]; o.b.setAttribute("cx", n2(h[0])); o.b.setAttribute("cy", n2(h[1])); },
      over: true,
    },
    bandage_arm: {
      make: (F, a, g) => ({ b: el("path", { fill: "none", stroke: "#f4f1ea", "stroke-width": 3.4, "stroke-linecap": "butt" }, g), o: el("path", { fill: "none", stroke: INK, "stroke-width": 0.8 }, g) }),
      draw: (o, J, a) => { const i = a.hand ?? 1, e = J.elbow[i], h = J.hand[i], p1 = lerpP(e, h, 0.3), p2 = lerpP(e, h, 0.72); o.b.setAttribute("d", `M${P(p1)} L${P(p2)}`); o.o.setAttribute("d", ""); },
      over: true,
    },
  };

  // H2-E002 (waiter, 2026-10-18): garments and signature items, one solid colour each (look rule 5.9)
  const quadAt = (u, perp, cc, hw, hh) => { const p1 = add(add(cc, mul(perp, -hw)), mul(u, hh)), p2 = add(add(cc, mul(perp, hw)), mul(u, hh)), p3 = add(add(cc, mul(perp, hw)), mul(u, -hh)), p4 = add(add(cc, mul(perp, -hw)), mul(u, -hh)); return `M${P(p1)} L${P(p2)} L${P(p3)} L${P(p4)} Z`; };
  const thick = (g, color, wi, wc) => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": wi, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), col: el("path", { fill: "none", stroke: color, "stroke-width": wc, "stroke-linecap": "round", "stroke-linejoin": "round" }, g) });
  const setD = (o, d) => { o.ink.setAttribute("d", d); o.col.setAttribute("d", d); };
  Object.assign(BODY, {
    // H2-E004: white frost/snow resting on the shoulders (a = { type: "frost", color? }), pairs with headwear "frost"
    frost: {
      make: (F, a, g) => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": 4.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), col: el("path", { fill: "none", stroke: a.color || "#f4f8fb", "stroke-width": 2.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", w = side ? 3.6 : 6.6;
        const c = add(J.sh, mul(u, 1.4));
        const d = side ? `M${P(add(c, mul(perp, -w)))} Q${P(add(c, mul(u, 1.2)))} ${P(add(c, mul(perp, w)))}`
          : `M${P(add(c, mul(perp, -w)))} L${P(add(c, mul(perp, -2.4)))} M${P(add(c, mul(perp, 2.4)))} L${P(add(c, mul(perp, w)))}`;
        o.ink.setAttribute("d", d); o.col.setAttribute("d", d);
      },
      over: true,
    },
    // sleeveless waistcoat: torso panel with a V cut at the neck (arms stay sticks = shirt sleeves)
    waistcoat: {
      make: (F, a, g) => ({ torso: el("path", { fill: a.color || "#1d1d1d", stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        const w1 = side ? 4.2 : 6.2, w2 = side ? 4.6 : 6;
        const top = add(J.sh, mul(u, 1.4)), bot = add(J.hip, mul(u, -1.2));
        const tl = add(top, mul(perp, -w1)), tr = add(top, mul(perp, w1)), br = add(bot, mul(perp, w2)), bl = add(bot, mul(perp, -w2));
        if (J.view === "back") { o.torso.setAttribute("d", `M${P(tl)} L${P(tr)} L${P(br)} L${P(bl)} Z`); return; }
        if (side) { const nk = add(add(J.sh, mul(u, -7.4)), mul(perp, w1 + 0.2)); o.torso.setAttribute("d", `M${P(tl)} L${P(add(top, mul(perp, 0.6)))} L${P(nk)} L${P(br)} L${P(bl)} Z`); return; }
        const v = add(J.sh, mul(u, -9));
        o.torso.setAttribute("d", `M${P(tl)} L${P(add(top, mul(perp, -2)))} L${P(v)} L${P(add(top, mul(perp, 2)))} L${P(tr)} L${P(br)} L${P(bl)} Z`);
      },
    },
    // overalls: bib on the torso + two straps + both legs covered to the ankle (feet stay as shoes)
    overalls: {
      make: (F, a, g) => { const c = a.color || "#f07d1a"; return { legs: [thick(g, c, 6.4, 4.2), thick(g, c, 6.4, 4.2)], bib: el("path", { fill: c, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, g), st: el("path", { fill: "none", stroke: c, "stroke-width": 1.8, "stroke-linecap": "round" }, g) }; },
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        [0, 1].forEach((i) => setD(o.legs[i], `M${P(J.hip)} L${P(J.knee[i])} L${P(lerpP(J.knee[i], J.foot[i], 0.86))}`));
        const w = side ? 4.4 : 5.8, top = lerpP(J.sh, J.hip, 0.3), bot = add(J.hip, mul(u, -1));
        o.bib.setAttribute("d", `M${P(add(top, mul(perp, -w * 0.8)))} L${P(add(top, mul(perp, w * 0.8)))} L${P(add(bot, mul(perp, w)))} L${P(add(bot, mul(perp, -w)))} Z`);
        const sw = side ? 2.4 : 4;
        o.st.setAttribute("d", `M${P(add(top, mul(perp, -sw)))} L${P(add(J.sh, mul(perp, -sw)))} M${P(add(top, mul(perp, sw)))} L${P(add(J.sh, mul(perp, sw)))}`);
      },
    },
    // dress: torso + a skirt that flares to just below the knees and follows the legs
    dress: {
      make: (F, a, g) => ({ d: el("path", { fill: a.color || "#7b4fa3", stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        const w1 = side ? 4 : 6, wh = side ? 4.2 : 5.2;
        const top = add(J.sh, mul(u, 1.2)), hip = add(J.hip, mul(u, 3));
        const s0 = lerpP(J.knee[0], J.foot[0], 0.22), s1 = lerpP(J.knee[1], J.foot[1], 0.22), mid = lerpP(s0, s1, 0.5);
        const spread = Math.abs((s0[0] - s1[0]) * perp[0] + (s0[1] - s1[1]) * perp[1]) / 2;
        const hw = Math.max(spread + 4, side ? 8 : 9.5);
        o.d.setAttribute("d", `M${P(add(top, mul(perp, -w1)))} Q${P(add(top, mul(u, 1.2)))} ${P(add(top, mul(perp, w1)))} L${P(add(hip, mul(perp, wh)))} L${P(add(mid, mul(perp, hw)))} Q${P(add(mid, mul(u, -1.4)))} ${P(add(mid, mul(perp, -hw)))} L${P(add(hip, mul(perp, -wh)))} Z`);
      },
    },
    // kitchen apron: neck strap + a panel from the chest to the knees on the front of the body (back view: waist tie)
    apron: {
      make: (F, a, g) => ({ p: el("path", { fill: a.color || "#3f8f4f", stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g), st: el("path", { fill: "none", stroke: a.color || "#3f8f4f", "stroke-width": 1.4, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        const top = lerpP(J.sh, J.hip, 0.2), kn = lerpP(J.knee[0], J.knee[1], 0.5), bot = add(kn, mul(u, -2));
        // motion 25 fix (2026-11-21, H2-E038: "a dead one in an apron runs away from the camera as a bare stick figure"): at motion ≥ 25
        // (cast or shot — stage sets H2.M25now) the back view keeps the apron readable in its colour: the straps crossed over the back,
        // the waist band with a bow and its two tails, and the panel's edges showing either side of the legs. Below 25: the waist tie only.
        if (J.view === "back" && window.H2 && window.H2.M25now && window.H2.M25now()) {
          const w0 = add(J.hip, mul(u, 2)), at = (c, x, y) => add(add(c, mul(perp, x)), mul(u, y));
          const flap = (s) => `M${P(at(J.hip, s * 1.4, 2.6))} L${P(at(J.hip, s * 6.6, 2.6))} L${P(at(bot, s * 7.4, 0))} L${P(at(bot, s * 2.4, 0))} Z`; // the two halves of the skirt, open down the middle
          const band = (a, b, w) => { const d = sub(b, a), l = Math.hypot(d[0], d[1]) || 1, n = [(-d[1] / l) * w, (d[0] / l) * w]; return `M${P(add(a, n))} L${P(add(b, n))} L${P(sub(b, n))} L${P(sub(a, n))} Z`; };
          const bow = (s) => `M${P(w0)} L${P(at(w0, s * 3.6, 1.9))} L${P(at(w0, s * 3.6, -1.9))} Z`;
          o.p.setAttribute("d", [flap(-1), flap(1), band(at(J.sh, -4, 0), at(J.hip, 5.4, 3), 0.85), band(at(J.sh, 4, 0), at(J.hip, -5.4, 3), 0.85), band(at(J.hip, -6.6, 2), at(J.hip, 6.6, 2), 1.1), bow(-1), bow(1), band(w0, at(w0, -1.8, -7.5), 0.6), band(w0, at(w0, 2, -6.8), 0.6)].join(" "));
          o.st.setAttribute("d", "");
          return;
        }
        if (J.view === "back") { o.p.setAttribute("d", ""); o.st.setAttribute("d", `M${P(add(J.hip, mul(add(perp, mul(u, -0.2)), -5)))} L${P(add(add(J.hip, mul(u, 2)), mul(perp, 5)))}`); return; }
        if (side) {
          const tb = add(top, mul(perp, 1)), tf = add(top, mul(perp, 4.6)), bf = add(bot, mul(perp, 7.4)), bb = add(bot, mul(perp, -1.6));
          o.p.setAttribute("d", `M${P(tb)} L${P(tf)} L${P(add(J.hip, mul(perp, 6)))} L${P(bf)} L${P(bb)} L${P(add(J.hip, mul(perp, 0.4)))} Z`);
          o.st.setAttribute("d", `M${P(tf)} L${P(add(J.neck, mul(perp, 1.6)))}`);
          return;
        }
        o.p.setAttribute("d", `M${P(add(top, mul(perp, -4)))} L${P(add(top, mul(perp, 4)))} L${P(add(J.hip, mul(perp, 6.4)))} L${P(add(bot, mul(perp, 7)))} L${P(add(bot, mul(perp, -7)))} L${P(add(J.hip, mul(perp, -6.4)))} Z`);
        o.st.setAttribute("d", `M${P(add(top, mul(perp, -3.4)))} L${P(add(J.neck, mul(perp, -1.6)))} L${P(add(J.neck, mul(perp, 1.6)))} L${P(add(top, mul(perp, 3.4)))}`);
      },
    },
    // white cloth draped over a forearm (the waiter's serviette): a = { type: "arm_cloth", hand: 0|1, color }
    arm_cloth: {
      make: (F, a, g) => ({ c: el("path", { fill: a.color || "#f6f4ee", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g) }),
      draw: (o, J, a) => {
        const i = a.hand ?? 1, e = J.elbow[i], h = J.hand[i], p1 = lerpP(e, h, 0.22), p2 = lerpP(e, h, 0.7);
        o.c.setAttribute("d", `M${P(add(p1, [0, -0.8]))} L${P(add(p2, [0, -0.8]))} L${P(add(p2, [0.6, 7.2]))} L${P(add(p1, [-0.4, 6]))} Z`);
      },
      over: true,
    },
    // rope coil slung across the body from one shoulder (two loops), a = { type: "rope_coil", color }
    rope_coil: {
      // optional a.color2 (second strand) / a.wrap (binding) for a natural rope (H2-E006 bosun); defaults keep the blue climbing rope
      make: (F, a, g) => { const c = a.color || "#2f6fd0"; return { r: [0, 1, 2, 3].map((k) => thick(g, k % 2 ? (a.color2 || "#5a8fe0") : c, 2.3, 1.25)), w: el("path", { fill: "none", stroke: a.wrap || "#1d3f80", "stroke-width": 1.5, "stroke-linecap": "round" }, g) }; },
      draw: (o, J) => {
        // a coil of climbing rope worn bandolier-style: three long loops from the shoulder to the opposite hip
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const A = add(J.sh, mul(perp, side ? -1.6 : back ? 4.4 : -4.4)), B = add(add(J.hip, mul(u, 4)), mul(perp, side ? 2.6 : back ? -5.6 : 5.6));
        const d = sub(B, A), L = Math.hypot(d[0], d[1]) || 1, nrm = [-d[1] / L, d[0] / L];
        [5.2, 4.0, 2.8, 1.6].forEach((w, k) => {
          const m1 = add(lerpP(A, B, 0.33), mul(nrm, w)), m2 = add(lerpP(A, B, 0.66), mul(nrm, w)), m3 = add(lerpP(A, B, 0.66), mul(nrm, -w)), m4 = add(lerpP(A, B, 0.33), mul(nrm, -w));
          const a0 = add(A, mul(d, -0.3 * k / L)), b0 = add(B, mul(d, (1.2 + 0.9 * k) / L));
          setD(o.r[k], `M${P(a0)} C${P(m1)} ${P(m2)} ${P(b0)} C${P(m3)} ${P(m4)} ${P(a0)} Z`);
        });
        const w1 = lerpP(A, B, 0.16), w2 = lerpP(A, B, 0.24);
        o.w.setAttribute("d", `M${P(add(w1, mul(nrm, 2.6)))} L${P(add(w1, mul(nrm, -2.6)))} M${P(add(w2, mul(nrm, 2.6)))} L${P(add(w2, mul(nrm, -2.6)))}`);
      },
    },
    // coloured trainers: a thick stroke along each foot
    shoes: {
      make: (F, a, g) => ({ s: [thick(g, a.color || "#f07d1a", 4.2, 2.6), thick(g, a.color || "#f07d1a", 4.2, 2.6)] }),
      draw: (o, J) => [0, 1].forEach((i) => { const f = J.foot[i], t = J.toe[i], b = add(f, mul(sub(f, t), 0.18)); setD(o.s[i], `M${P(b)} L${P(t)}`); }),
      over: true,
    },
    // H2-E003 (police): a plain hi-vis vest — straight sleeveless tabard, round neck, wider over the shoulders
    // (look rule 5.9 + README 2026-10-19: one solid colour, no stripes, lettering, zips or pockets)
    police_vest: {
      make: (F, a, g) => ({ torso: el("path", { fill: a.color || "#f2d21b", stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, g), zip: el("path", { fill: "none", stroke: a.zip || "#3a3a32", "stroke-width": 0.8, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const w1 = side ? 4.8 : 7.4, w2 = side ? 4.9 : 6.6;
        const top = add(J.sh, mul(u, 1.6)), bot = add(J.hip, mul(u, -2.2));
        const tl = add(top, mul(perp, -w1)), tr = add(top, mul(perp, w1)), br = add(bot, mul(perp, w2)), bl = add(bot, mul(perp, -w2));
        if (side) { o.torso.setAttribute("d", `M${P(tl)} L${P(tr)} L${P(br)} L${P(bl)} Z`); o.zip.setAttribute("d", ""); return; }
        const nl = add(top, mul(perp, -2.8)), nr = add(top, mul(perp, 2.8)), nb = add(J.sh, mul(u, -2.2));
        o.torso.setAttribute("d", back ? `M${P(tl)} L${P(tr)} L${P(br)} L${P(bl)} Z` : `M${P(tl)} L${P(nl)} Q${P(nb)} ${P(nr)} L${P(tr)} L${P(br)} L${P(bl)} Z`);
        o.zip.setAttribute("d", ""); // README 2026-10-19 look rule: no zips/pockets/laces on clothing
      },
    },
    // H2-E003 (police): a call handler's headset worn round the neck — a band under the chin + two ear cups
    headset_neck: {
      make: (F, a, g) => ({ band: el("path", { fill: "none", stroke: INK, "stroke-width": 4.2, "stroke-linecap": "round" }, g), col: el("path", { fill: "none", stroke: a.color || "#f4f4f0", "stroke-width": 2.6, "stroke-linecap": "round" }, g), cups: [0, 1].map(() => el("ellipse", { rx: 3, ry: 3.4, fill: a.color || "#f4f4f0", stroke: INK, "stroke-width": 1 }, g)) }),
      draw: (o, J) => {
        const n = J.neck, side = J.view === "side", back = J.view === "back";
        const L = add(n, [side ? -3.6 : -7.2, 2.6]), R = add(n, [side ? 4.6 : 7.2, 2.6]), mid = add(n, [0.2, back ? 1 : 6.4]);
        const d = `M${P(L)} Q${P(mid)} ${P(R)}`;
        o.band.setAttribute("d", d); o.col.setAttribute("d", d);
        const cs = side ? [R] : [L, R];
        o.cups.forEach((c, i) => { const p = cs[i]; c.setAttribute("opacity", p && !back ? 1 : 0); if (p) { c.setAttribute("cx", n2(p[0])); c.setAttribute("cy", n2(p[1] + 0.6)); } });
      },
    },
    // H2-E003 (custody sergeant): a big ring of keys hanging at the belt on the near hip
    belt_keys: {
      make: (F, a, g) => ({ ring: el("circle", { r: 2.6, fill: "none", stroke: INK, "stroke-width": 1.2 }, g), k: el("path", { fill: a.color || "#c9a44a", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g), sock: a.sock ? el("path", { fill: a.sock === true ? "#8d9096" : a.sock, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g) : null }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        const c = add(add(J.hip, mul(u, -2.6)), mul(perp, side ? 1.2 : 5.4));
        o.ring.setAttribute("cx", n2(c[0])); o.ring.setAttribute("cy", n2(c[1]));
        if (o.sock) { o.ring.setAttribute("opacity", 0); o.k.setAttribute("d", ""); o.sock.setAttribute("d", `M${n2(c[0] - 1.6)},${n2(c[1] - 2.6)} L${n2(c[0] + 1.6)},${n2(c[1] - 2.6)} L${n2(c[0] + 3.6)},${n2(c[1] + 5.4)} C${n2(c[0] + 4.4)},${n2(c[1] + 8.6)} ${n2(c[0] - 4.2)},${n2(c[1] + 9)} ${n2(c[0] - 3.4)},${n2(c[1] + 5.4)} Z`); return; }
        const keys = [[-2.2, 1.6, -2.8, 6.2], [0, 2.6, 0.4, 7.4], [2.2, 1.6, 3.2, 6]];
        o.k.setAttribute("d", keys.map(([x0, y0, x1, y1]) => { const a = add(c, [x0, y0]), b = add(c, [x1, y1]); const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, px = -dy / l * 0.9, py = dx / l * 0.9; return `M${n2(a[0] + px)},${n2(a[1] + py)} L${n2(b[0] + px)},${n2(b[1] + py)} L${n2(b[0] - px)},${n2(b[1] - py)} L${n2(a[0] - px)},${n2(a[1] - py)} Z`; }).join(" "));
      },
      over: true,
    },
  });

  // ---------------------------------------------------------------- props held in a hand
  // draw in a local frame: origin = hand, x along the forearm
  // PROP_UPRIGHT (H2-E011): props drawn screen-up by default (no cast `carry` needed; a prop's own `upright: false` opts out).
  // A prop drawing may set g.__tick(t) (animated on the figure's clock: flare flame, spray mist) and g.__place(J) (draws itself
  // in the figure frame and returns true: points_crank while the `crank` cycle turns it).
  const PROP_UPRIGHT = new Set();
  // a darker / lighter shade of a hex colour (k < 1 darker)
  const shadeOf = (hex, k) => { const n = parseInt(String(hex).replace("#", ""), 16), c = (v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, "0"); return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`; };
  // H2-E030 engine pass D: the phone's glass when off and / or cracked (called by PROPS.phone only for those options)
  function phoneE030D(g, o) {
    const off = o.screen === "off" || !!o.off;
    if (off) {
      el("rect", { x: -1.15, y: -5.7, width: 3.3, height: 7, rx: 0.5, fill: "#0b0e11", class: "h2-screen" }, g);
      el("path", { d: "M-0.6,-5.2 L1.7,-3.2 M-0.7,-3.9 L0.6,-2.8", stroke: "#56606b", "stroke-width": 0.3, "stroke-linecap": "round", opacity: 0.7 }, g); // a dull glint on black glass
    } else {
      el("rect", { x: -1.15, y: -5.7, width: 3.3, height: 7, rx: 0.5, fill: "#cfe9f6", class: "h2-screen" }, g);
      el("rect", { x: -1.15, y: -5.7, width: 3.3, height: 0.9, rx: 0.4, fill: "#2f6f9a" }, g);
      el("path", { d: "M-0.7,-4.1 L1.6,-4.1 M-0.7,-3.3 L0.9,-3.3", stroke: "#5c7f95", "stroke-width": 0.35, "stroke-linecap": "round" }, g);
      el("rect", { x: -0.75, y: -2.6, width: 2.5, height: 2.2, rx: 0.3, fill: "#7cc49a" }, g);
      el("circle", { cx: 0.6, cy: -1.5, r: 0.55, fill: "#e8c53a" }, g);
      el("path", { d: "M-0.7,0.6 L1.7,0.6", stroke: "#5c7f95", "stroke-width": 0.35, "stroke-linecap": "round" }, g);
    }
    if (o.cracked) {
      // an impact point low on the glass + jagged cracks running out to the edges (one long one right across), a small chip ring
      const d = "M1.3,-0.4 L0.6,-1.6 L0.9,-2.9 L0.2,-4.2 L0.5,-5.7 M1.3,-0.4 L-0.2,-0.9 L-1.15,-1.9 M1.3,-0.4 L2.15,-1.5 M1.3,-0.4 L0.8,0.4 L1,1.3 M1.3,-0.4 L2.15,0.5 M0.9,-2.9 L2.15,-3.6 M0.6,-1.6 L-0.6,-2.6";
      el("path", { d, fill: "none", stroke: off ? "#c9d3da" : "#26303a", "stroke-width": 0.26, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
      el("path", { d: "M0.75,-0.75 L1.5,-1.05 L1.85,-0.35 L1.25,0.15 Z", fill: off ? "#3a434c" : "#e6f3fa", stroke: off ? "#c9d3da" : "#26303a", "stroke-width": 0.2, "stroke-linejoin": "round" }, g);
    }
  }
  const PROPS = {
    // H2-E030 engine pass D: { screen: "off" (or off: true) = black glass, no app (a flat dead phone); cracked: true = a crack
    // star across the glass (lit or off) }. Without them the drawing is unchanged.
    phone: (g, o) => {
      el("rect", { x: -1.8, y: -6.4, width: 4.6, height: 8.4, rx: 1, fill: "#1d2226", stroke: INK, "stroke-width": 0.8 }, g);
      el("path", { d: "M2.9,-4.6 L2.9,-3", stroke: INK, "stroke-width": 0.7, "stroke-linecap": "round" }, g);
      if (o && (o.screen === "off" || o.off || o.cracked)) { phoneE030D(g, o); return; }
      el("rect", { x: -1.15, y: -5.7, width: 3.3, height: 7, rx: 0.5, fill: "#cfe9f6", class: "h2-screen" }, g);
      el("rect", { x: -1.15, y: -5.7, width: 3.3, height: 0.9, rx: 0.4, fill: "#2f6f9a" }, g);
      el("path", { d: "M-0.7,-4.1 L1.6,-4.1 M-0.7,-3.3 L0.9,-3.3", stroke: "#5c7f95", "stroke-width": 0.35, "stroke-linecap": "round" }, g);
      el("rect", { x: -0.75, y: -2.6, width: 2.5, height: 2.2, rx: 0.3, fill: "#7cc49a" }, g);
      el("circle", { cx: 0.6, cy: -1.5, r: 0.55, fill: "#e8c53a" }, g);
      el("path", { d: "M-0.7,0.6 L1.7,0.6", stroke: "#5c7f95", "stroke-width": 0.35, "stroke-linecap": "round" }, g);
    },
    insulin_pen: (g) => { el("rect", { x: -1, y: -7.4, width: 2.2, height: 10, rx: 1, fill: "#e8eef2", stroke: INK, "stroke-width": 0.8 }, g); el("rect", { x: -1, y: -7.4, width: 2.2, height: 2.6, rx: 0.8, fill: "#e2873a", stroke: INK, "stroke-width": 0.6 }, g); },
    thermometer: (g) => { el("path", { d: "M-1.6,-1 L1.6,-1 L2.6,-7 C2.6,-8.6 -2.6,-8.6 -2.6,-7 Z", fill: "#f4f6f8", stroke: INK, "stroke-width": 0.8 }, g); el("rect", { x: -1.4, y: -7, width: 2.8, height: 2, fill: "#7fd3a4" }, g); },
    binoculars: (g) => { el("rect", { x: -3.4, y: -4, width: 3, height: 5.6, rx: 1.2, fill: "#2b2f33", stroke: INK, "stroke-width": 0.8 }, g); el("rect", { x: 0.4, y: -4, width: 3, height: 5.6, rx: 1.2, fill: "#2b2f33", stroke: INK, "stroke-width": 0.8 }, g); },
    cool_bag: (g) => { el("path", { d: "M-1,-1 C-1,-4 3,-4 3,-1", fill: "none", stroke: INK, "stroke-width": 1.2 }, g); el("rect", { x: -6, y: -1, width: 14, height: 10, rx: 1.6, fill: "#3b78c9", stroke: INK, "stroke-width": 1.1 }, g); el("path", { d: "M-6,2.6 L8,2.6", stroke: "#cfe3ff", "stroke-width": 0.9 }, g); },
    kickboard: (g) => { el("path", { d: "M-2,-8 C-2,-10.4 8,-10.4 8,-8 L8,6 C8,8 -2,8 -2,6 Z", fill: "#f3c53b", stroke: INK, "stroke-width": 1 }, g); },
    rescue_board: (g) => { el("path", { d: "M-22,0 C-22,-3 18,-4 26,-1 C28,0 28,1 26,2 C18,5 -22,4 -22,1 Z", fill: "#d63b2f", stroke: INK, "stroke-width": 1.2 }, g); el("path", { d: "M-16,0.4 L20,0.2", stroke: "#f6f1e6", "stroke-width": 0.9 }, g); },
    paint_tin: (g) => { el("path", { d: "M-1,-1 C-1,-4 4,-4 4,-1", fill: "none", stroke: INK, "stroke-width": 1 }, g); el("rect", { x: -2.6, y: -1, width: 8.4, height: 8, rx: 1, fill: "#c9ced2", stroke: INK, "stroke-width": 1 }, g); el("rect", { x: -2.6, y: 1.6, width: 8.4, height: 2.6, fill: "#d63b2f" }, g); },
    note: (g) => { el("path", { d: "M-1,-6 L5,-6.6 L5.6,1 L-0.4,1.6 Z", fill: "#f6f1e2", stroke: INK, "stroke-width": 0.8 }, g); el("path", { d: "M0.6,-4 L4,-4.3 M0.7,-2.4 L4.1,-2.7 M0.8,-0.8 L3,-1", stroke: "#7a7f86", "stroke-width": 0.5 }, g); },
    notebook: (g, o) => { el("rect", { x: -1.4, y: -7, width: 7, height: 9, rx: 0.5, fill: (o && o.color) || "#2f5d8a", stroke: INK, "stroke-width": 0.9 }, g); },
    glucose: (g) => { el("path", { d: "M-1,-1 L1,-1 L1.6,-6.4 L-1.6,-6.4 Z M-0.6,-6.4 L0.6,-6.4 L0.4,-8 L-0.4,-8 Z", fill: "#f3a63a", stroke: INK, "stroke-width": 0.7 }, g); },
    key: (g) => { el("path", { d: "M-6.6,0 a3,3 0 1,0 6,0 a3,3 0 1,0 -6,0 Z M-4.7,0 a1.1,1.1 0 1,0 2.2,0 a1.1,1.1 0 1,0 -2.2,0 Z", fill: "#d9b24a", stroke: INK, "stroke-width": 0.7, "fill-rule": "evenodd" }, g); el("path", { d: "M-0.8,-0.85 L9,-0.85 L9,0.85 L8.4,0.85 L8.4,2.8 L7,2.8 L7,0.85 L6.2,0.85 L6.2,2.2 L5,2.2 L5,0.85 L-0.8,0.85 Z", fill: "#d9b24a", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g); el("path", { d: "M0.4,-0.3 L8.2,-0.3 M-5.6,-1.6 C-5,-2.4 -4,-2.6 -3.2,-2.2", stroke: "#f6e3a2", "stroke-width": 0.5, "stroke-linecap": "round", fill: "none" }, g); },
    // H2-E003 (police): handcuffs (two steel rings + short chain), sealed evidence bag, mug, fingerprint brush
    cuffs: (g) => { el("path", { d: "M-1.2,0 a3,3 0 1,0 6,0 a3,3 0 1,0 -6,0 Z M7.4,0.6 a3,3 0 1,0 6,0 a3,3 0 1,0 -6,0 Z", fill: "none", stroke: INK, "stroke-width": 2.4 }, g); el("path", { d: "M-1.2,0 a3,3 0 1,0 6,0 a3,3 0 1,0 -6,0 Z M7.4,0.6 a3,3 0 1,0 6,0 a3,3 0 1,0 -6,0 Z", fill: "none", stroke: "#b8bfc5", "stroke-width": 1.2 }, g); el("path", { d: "M4.8,0.2 L7.4,0.5", stroke: "#8e959b", "stroke-width": 1, "stroke-dasharray": "0.8 0.5" }, g); },
    evidence_bag: (g) => { el("path", { d: "M-4,-1 L5,-1 L5.4,9 L-4.4,9 Z", fill: "#eef4f6", "fill-opacity": 0.85, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g); el("rect", { x: -4.2, y: 0.2, width: 9.4, height: 1.6, fill: "#c8102e" }, g); el("rect", { x: -1.6, y: 3.6, width: 4.4, height: 3, rx: 0.6, fill: "#4a4f55", stroke: INK, "stroke-width": 0.5 }, g); },
    mug: (g) => { el("path", { d: "M-2.8,-6 L2.8,-6 L2.6,0 C2.6,0.8 -2.6,0.8 -2.6,0 Z", fill: "#f2efe6", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g); el("path", { d: "M2.7,-4.6 C5,-4.6 5,-1.4 2.6,-1.4", fill: "none", stroke: INK, "stroke-width": 0.8 }, g); },
    print_brush: (g) => { el("path", { d: "M-2,0 L8,0", stroke: "#3b3f44", "stroke-width": 1.4, "stroke-linecap": "round" }, g); el("path", { d: "M8,-1.6 C11,-2.4 13,-1 13,0 C13,1 11,2.4 8,1.6 Z", fill: "#2a2a2a", stroke: INK, "stroke-width": 0.5 }, g); },
    // H2-E001 (firefighter): steel bar (halligan-like), wooden wedge, radio, make-up mirror, orange spray can
    // o.bent = degrees (H2-E018, 2026-11-07): the bar kinked 8 units past the grip (the bent lab stand), the far part turned by `bent`
    steel_bar: (g, o) => { if (o && o.bent) { const a = o.bent * D2R, k = [8 + 12 * Math.cos(a), 12 * Math.sin(a)], d = `M-6,0 L8,0 L${n2(k[0])},${n2(k[1])}`; el("path", { d, fill: "none", stroke: "#8e959b", "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); el("path", { d, fill: "none", stroke: INK, "stroke-width": 0.4, opacity: 0.5, "stroke-linejoin": "round" }, g); el("circle", { cx: 8, cy: 0, r: 1.1, fill: "none", stroke: "#6f767c", "stroke-width": 0.5 }, g); return; } el("path", { d: "M-6,0 L20,0", stroke: "#8e959b", "stroke-width": 1.8, "stroke-linecap": "round" }, g); el("path", { d: "M20,0 l2.4,-2.6 M20,0 l2.6,1.6 M-6,0 l-1.6,2.4", stroke: "#8e959b", "stroke-width": 1.4, "stroke-linecap": "round" }, g); el("path", { d: "M-6,0 L20,0", stroke: INK, "stroke-width": 0.4, opacity: 0.5 }, g); },
    wedge: (g) => { el("path", { d: "M-1,-2.2 L7,-0.4 L7,1.2 L-1,1.2 Z", fill: "#c9934f", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g); },
    radio: (g) => { el("rect", { x: -1.8, y: -6.6, width: 4.4, height: 7.4, rx: 0.8, fill: "#2a2e33", stroke: INK, "stroke-width": 0.8 }, g); el("path", { d: "M1.6,-6.6 L1.6,-10", stroke: INK, "stroke-width": 1, "stroke-linecap": "round" }, g); el("rect", { x: -1, y: -5.6, width: 2.8, height: 1.8, fill: "#8fd18a" }, g); },
    mirror: (g) => { el("circle", { cx: 2.6, cy: -3.4, r: 3, fill: "#d9eef7", stroke: INK, "stroke-width": 0.9, class: "h2-mirror" }, g); el("path", { d: "M1.2,-4.6 l2,-1.2", stroke: "#ffffff", "stroke-width": 0.8, "stroke-linecap": "round" }, g); },
    spray_can: (g) => { el("rect", { x: -1.4, y: -7.6, width: 3.6, height: 8.6, rx: 1, fill: "#f07d1a", stroke: INK, "stroke-width": 0.8 }, g); el("rect", { x: -0.6, y: -9.2, width: 2, height: 1.6, fill: "#d9dde0", stroke: INK, "stroke-width": 0.6 }, g); },
    // H2-E001-2 props (2026-10-18): hammer, lighter, shoulder bag, fishing rod, folded city map
    hammer: (g) => { el("path", { d: "M-2,0 L14,0", stroke: "#8a5a32", "stroke-width": 1.8, "stroke-linecap": "round" }, g); el("path", { d: "M12.5,-3.6 L16.5,-3.6 L16.5,3 L12.5,3 Z", fill: "#6f767c", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g); el("path", { d: "M16.5,-3.6 L18.6,-4.8", stroke: "#6f767c", "stroke-width": 1.4, "stroke-linecap": "round" }, g); },
    lighter: (g) => { el("rect", { x: -1.4, y: -3.6, width: 2.8, height: 4.6, rx: 0.5, fill: "#d23b2f", stroke: INK, "stroke-width": 0.6 }, g); el("rect", { x: -1.2, y: -4.6, width: 2.4, height: 1.1, fill: "#b9bec2", stroke: INK, "stroke-width": 0.4 }, g); },
    satchel: (g) => { el("path", { d: "M-1.4,0 C-1.4,-4 3,-4 3,0", fill: "none", stroke: INK, "stroke-width": 0.8 }, g); el("path", { d: "M-4.6,0 L7,0 L7.4,7.6 C7.4,8.4 -5,8.4 -5,7.6 Z", fill: "#6b4a2f", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g); el("path", { d: "M-4.6,0 L7,0 L6.6,3.2 L-4.2,3.2 Z", fill: "#5a3d25", stroke: INK, "stroke-width": 0.6 }, g); },
    fishing_rod: (g) => { el("path", { d: "M-3,0 L34,-12", stroke: "#3b3b3b", "stroke-width": 1.1, "stroke-linecap": "round" }, g); el("path", { d: "M34,-12 C36,-4 35,6 34,14", fill: "none", stroke: "#d9d9d9", "stroke-width": 0.4 }, g); el("circle", { cx: 1.4, cy: -0.6, r: 1.4, fill: "#6f767c", stroke: INK, "stroke-width": 0.5 }, g); },
    map: (g) => { el("path", { d: "M-2,-8 L4,-9 L10,-8 L10,2 L4,1 L-2,2 Z", fill: "#efe6cf", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g); el("path", { d: "M4,-9 L4,1", stroke: "#a39b8a", "stroke-width": 0.5 }, g); el("path", { d: "M-0.6,-5 L2.6,-3.6 L6,-6 L8.6,-2.4", fill: "none", stroke: "#c8102e", "stroke-width": 0.7 }, g); },
    // H2-E001 props (2026-10-17): plain shapes, one solid colour each, thin dark outline
    air_set: (g) => { el("rect", { x: -3.2, y: -2, width: 6.4, height: 14, rx: 3, fill: "#f2c230", stroke: INK, "stroke-width": 0.9 }, g); el("rect", { x: -4.2, y: 1, width: 8.4, height: 9, rx: 1.5, fill: "none", stroke: "#2b2f33", "stroke-width": 1.4 }, g); el("rect", { x: -1, y: -4, width: 2, height: 2.4, fill: "#5b6166", stroke: INK, "stroke-width": 0.6 }, g); el("circle", { cx: 3.6, cy: 9, r: 1.5, fill: "#d23b2f", stroke: INK, "stroke-width": 0.6 }, g); },
    // water can (H2-E010 rev): a pale translucent plastic can (same box as before: x −5…5, y −2.6…10) with a top grip, a screw cap
    // and the water inside — `level` 0..1 (default 0.7) = how full it is; `color` tints the plastic (old blue cans: "#3d6fb8")
    jerrycan: (g, o) => { const lv = Math.max(0, Math.min(1, (o && o.level) ?? 0.7)), c = (o && o.color) || "#e9f1f4", wy = 9.2 - 8 * lv;
      el("path", { d: "M-4.6,0 L4.2,0 C4.8,0 5.2,0.4 5.2,1 L5.2,9.2 C5.2,9.8 4.8,10.2 4.2,10.2 L-4.2,10.2 C-4.8,10.2 -5.2,9.8 -5.2,9.2 L-5.2,0.6 C-5.2,0.2 -5,0 -4.6,0 Z", fill: c, "fill-opacity": 0.92, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
      if (lv > 0.02) el("path", { d: `M-4.7,${wy} L4.7,${wy} L4.7,9.2 C4.7,9.6 4.5,9.7 4.2,9.7 L-4.2,9.7 C-4.5,9.7 -4.7,9.6 -4.7,9.2 Z`, fill: "#6fb4dc", "fill-opacity": 0.85 }, g);
      el("path", { d: "M-3.6,1.6 L-3.6,8.6 M3.4,2.6 L3.4,8.6", stroke: "#b9c8cf", "stroke-width": 0.6, "stroke-linecap": "round" }, g);
      el("path", { d: "M-3.6,0 L-3.6,-2.4 C-3.6,-2.9 -3.2,-3 -2.8,-3 L0.4,-3 C0.8,-3 1.1,-2.8 1.1,-2.4 L1.1,0 M-2.4,0 L-2.4,-1.6 L0,-1.6 L0,0", fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
      el("rect", { x: 2.4, y: -2, width: 2.2, height: 2, rx: 0.4, fill: "#2f6fb0", stroke: INK, "stroke-width": 0.6 }, g); },
    fuel_can: (g) => { el("path", { d: "M-4.5,0 L4.5,0 L4.5,9 L-4.5,9 Z", fill: "#c8102e", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g); el("path", { d: "M-2.6,0 L-2.6,-2.4 L1,-2.4 L1,0", fill: "none", stroke: INK, "stroke-width": 1.2 }, g); el("path", { d: "M3,0 L5.4,-3", stroke: INK, "stroke-width": 1.4 }, g); },
    tin: (g) => { el("rect", { x: -2.2, y: -2.6, width: 4.4, height: 5.4, rx: 0.6, fill: "#b9bec2", stroke: INK, "stroke-width": 0.7 }, g); el("rect", { x: -2.2, y: -1.2, width: 4.4, height: 2.6, fill: "#d9a441" }, g); },
    pot: (g) => { el("path", { d: "M-5,-1 L5,-1 L4.4,5 C4.2,6 -4.2,6 -4.4,5 Z", fill: "#7d858b", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g); el("path", { d: "M-5,0 L-7,0 M5,0 L7,0", stroke: INK, "stroke-width": 1.4 }, g); },
    camp_stove: (g) => { el("rect", { x: -4, y: 1, width: 8, height: 4, rx: 1, fill: "#4a5560", stroke: INK, "stroke-width": 0.8 }, g); el("path", { d: "M-4,1 L-5,-1 M4,1 L5,-1", stroke: INK, "stroke-width": 0.9 }, g); el("path", { d: "M-1.6,1 C-1.8,-1 -0.4,-2.4 0,-3.4 C0.4,-2.4 1.8,-1 1.6,1 Z", fill: "#5aa8f0", stroke: "#2c6aa8", "stroke-width": 0.5 }, g); },
    shopping_bag: (g) => { el("path", { d: "M-4.5,0 L4.5,0 L5.4,10 L-5.4,10 Z", fill: "#eef1f3", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g); el("path", { d: "M-2.6,0 C-2.6,-3.4 2.6,-3.4 2.6,0", fill: "none", stroke: INK, "stroke-width": 1 }, g); },
    bottle: (g) => { el("path", { d: "M-1.6,-1 L1.6,-1 L1.8,8 C1.8,9 -1.8,9 -1.8,8 Z M-0.8,-1 L-0.8,-3 L0.8,-3 L0.8,-1", fill: "#a9dcf3", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g); el("rect", { x: -0.9, y: -3.6, width: 1.8, height: 0.8, fill: "#2f7fd0" }, g); },
    bucket: (g) => { el("path", { d: "M-5,1 L5,1 L4,10 L-4,10 Z", fill: "#8a9196", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g); el("path", { d: "M-5,1 C-5,-4 5,-4 5,1", fill: "none", stroke: INK, "stroke-width": 0.9 }, g); },
    hose_roll: (g) => { el("circle", { cx: 0, cy: 4, r: 6.5, fill: "#d8d2c4", stroke: INK, "stroke-width": 0.9 }, g); el("circle", { cx: 0, cy: 4, r: 4.2, fill: "none", stroke: "#a39b8a", "stroke-width": 0.8 }, g); el("circle", { cx: 0, cy: 4, r: 2, fill: "#5d574b", stroke: INK, "stroke-width": 0.6 }, g); },
    torch: (g) => { el("rect", { x: -1.2, y: -1.4, width: 7.6, height: 2.8, rx: 0.8, fill: "#3b3f44", stroke: INK, "stroke-width": 0.8 }, g); },
    // H2-E002 props (waiter, 2026-10-18; redrawn after owner review: real proportions, soft shading, highlights).
    // Drawn screen-up around the hand (origin): with cast "carry" they stay level (stage.js CARRY).
    tray: (g) => {
      el("ellipse", { cx: 0, cy: 0.9, rx: 12.5, ry: 2.4, fill: "#7f878e", stroke: INK, "stroke-width": 0.8 }, g);
      el("ellipse", { cx: 0, cy: -0.1, rx: 12.5, ry: 2.4, fill: "#d7dce0", stroke: INK, "stroke-width": 0.8 }, g);
      el("ellipse", { cx: -1, cy: -0.3, rx: 9.5, ry: 1.4, fill: "#eef1f3" }, g);
      const tumbler = (x) => { el("path", { d: `M${x - 2},-0.6 L${x - 2.4},-8 L${x + 2.4},-8 L${x + 2},-0.6 Z`, fill: "#e6f4f9", "fill-opacity": 0.9, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g); el("path", { d: `M${x - 2.05},-1 L${x - 2.3},-5.2 L${x + 2.3},-5.2 L${x + 2.05},-1 Z`, fill: "#8fcbe6" }, g); el("path", { d: `M${x - 1.3},-7 L${x - 1.1},-2`, stroke: "#ffffff", "stroke-width": 0.6, "stroke-linecap": "round" }, g); };
      tumbler(-5.5); tumbler(-0.5);
      el("path", { d: "M3.3,-10.4 L7.9,-10.4 C8.1,-6.9 6.8,-5.7 5.95,-5.5 L5.95,-1.3 L7.5,-0.6 L3.7,-0.6 L5.25,-1.3 L5.25,-5.5 C4.4,-5.7 3.1,-6.9 3.3,-10.4 Z", fill: "#eef7fb", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
      el("path", { d: "M3.45,-8.4 L7.75,-8.4 C7.7,-6.6 6.7,-5.9 5.6,-5.85 C4.5,-5.9 3.5,-6.6 3.45,-8.4 Z", fill: "#a8323f" }, g);
      el("path", { d: "M4.1,-9.8 L4.3,-8.8", stroke: "#ffffff", "stroke-width": 0.5, "stroke-linecap": "round" }, g);
    },
    plates: (g) => {
      for (let k = 0; k < 4; k++) { const y = -k * 1.5; el("ellipse", { cx: 0, cy: y, rx: 8.5, ry: 1.7, fill: "#f6f4ee", stroke: INK, "stroke-width": 0.6 }, g); el("ellipse", { cx: 0, cy: y - 0.25, rx: 5.6, ry: 0.9, fill: "none", stroke: "#c9c4b8", "stroke-width": 0.4 }, g); }
      el("path", { d: "M-8.6,-6 C-6,-8.4 4,-8.6 8.8,-6.4 L8.6,-4.6 C4,-6.6 -6,-6.4 -8.4,-4.6 Z", fill: "#ffffff", stroke: INK, "stroke-width": 0.5 }, g);
    },
    pan: (g) => { el("path", { d: "M-1,0 L9,0", stroke: "#2b2f33", "stroke-width": 1.8, "stroke-linecap": "round" }, g); el("path", { d: "M9,-2 L22,-2 L21,1.6 C18,3.2 13,3.2 10,1.6 Z", fill: "#5f676d", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g); el("path", { d: "M11,-1.2 L20.4,-1.2", stroke: "#9aa3a9", "stroke-width": 0.6 }, g); },
    match: (g) => { el("path", { d: "M0,1 L0,-6", stroke: "#e8d3a6", "stroke-width": 1, "stroke-linecap": "round" }, g); el("ellipse", { cx: 0, cy: -6.6, rx: 1, ry: 1.2, fill: "#b8352a" }, g); el("path", { d: "M0,-12.6 C2.4,-9.6 2,-7.2 0,-6.6 C-2,-7.2 -2.4,-9.6 0,-12.6 Z", fill: "#ffcf5a", stroke: "#f08a2a", "stroke-width": 0.6 }, g); el("path", { d: "M0,-10.6 C0.9,-9.2 0.8,-8 0,-7.6 C-0.8,-8 -0.9,-9.2 0,-10.6 Z", fill: "#fff6cf" }, g); },
    matchbox: (g) => { el("rect", { x: -2.8, y: -2, width: 5.6, height: 3.8, rx: 0.4, fill: "#d9a441", stroke: INK, "stroke-width": 0.6 }, g); el("rect", { x: -2.8, y: -0.6, width: 5.6, height: 1, fill: "#7a3b2a" }, g); },
    napkin_bottle: (g) => {
      el("path", { d: "M-2.4,-1 L2.4,-1 L2.4,-11 C2.4,-12.6 1,-13.2 0.9,-14.6 L0.9,-18 L-0.9,-18 L-0.9,-14.6 C-1,-13.2 -2.4,-12.6 -2.4,-11 Z", fill: "#bfe3f2", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      el("rect", { x: -1.1, y: -19.2, width: 2.2, height: 1.4, rx: 0.3, fill: "#2f7fd0", stroke: INK, "stroke-width": 0.5 }, g);
      el("path", { d: "M-1.6,-11 L-1.4,-2.4", stroke: "#ffffff", "stroke-width": 0.7, "stroke-linecap": "round" }, g);
      el("path", { d: "M-3.4,-9.8 L3.4,-10.6 L3.6,-2.4 L1.6,-0.4 L-0.4,-1.6 L-3.2,-0.6 Z", fill: "#f8f6f0", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1.6,-9.6 L-1,-2 M1.4,-9.8 L1.2,-2.6", stroke: "#d6d1c4", "stroke-width": 0.5 }, g);
    },
    wine_glass: (g) => { el("path", { d: "M-2.4,-11 L2.4,-11 C2.6,-7 1.2,-5.6 0.35,-5.4 L0.35,-1 L2.2,-0.3 L-2.2,-0.3 L-0.35,-1 L-0.35,-5.4 C-1.2,-5.6 -2.6,-7 -2.4,-11 Z", fill: "#e6f4f9", "fill-opacity": 0.9, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g); el("path", { d: "M-1.6,-10 L-1.3,-7.4", stroke: "#ffffff", "stroke-width": 0.5 }, g); },
    ticket: (g) => { el("path", { d: "M-2.4,-12 L3.6,-12 L3.6,1.2 L2.6,0.4 L1.6,1.2 L0.6,0.4 L-0.4,1.2 L-1.4,0.4 L-2.4,1.2 Z", fill: "#fbfaf4", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g); el("path", { d: "M-1.4,-10.4 L2.6,-10.4 M-1.4,-8.6 L2.2,-8.6 M-1.4,-6.8 L2.6,-6.8 M-1.4,-5 L1.6,-5 M-1.4,-2.6 L2.6,-2.6", stroke: "#6d727a", "stroke-width": 0.55 }, g); },
    padlock: (g) => { el("path", { d: "M-2.6,-3.6 L-2.6,-6 C-2.6,-10.2 3.6,-10.2 3.6,-6 L3.6,-3.6", fill: "none", stroke: INK, "stroke-width": 2.8, "stroke-linecap": "round" }, g); el("path", { d: "M-2.6,-3.6 L-2.6,-6 C-2.6,-10.2 3.6,-10.2 3.6,-6 L3.6,-3.6", fill: "none", stroke: "#b8bfc5", "stroke-width": 1.5, "stroke-linecap": "round" }, g); el("rect", { x: -4, y: -4.2, width: 9, height: 7.4, rx: 1.3, fill: "#d9a93a", stroke: INK, "stroke-width": 0.8 }, g); el("path", { d: "M0.5,-1.6 a1.05,1.05 0 1,0 0.01,0 Z M0.05,-0.8 L-0.4,1.6 L1.4,1.6 L0.95,-0.8 Z", fill: "#2a2216" }, g); el("path", { d: "M-3,-3.4 L-3,2.2", stroke: "#f3d27a", "stroke-width": 0.8, "stroke-linecap": "round" }, g); },
    // H2-E002-2 (2026-10-19): glass jars and syrups — clean, readable at small size
    jar: (g) => { el("path", { d: "M-3.4,-0.6 L3.4,-0.6 L3.6,-8.4 C3.6,-9.6 -3.6,-9.6 -3.6,-8.4 Z", fill: "#e6f2f6", "fill-opacity": 0.85, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g); el("path", { d: "M-3.3,-1.2 L3.3,-1.2 L3.45,-6.6 L-3.45,-6.6 Z", fill: "#c8402e" }, g); el("rect", { x: -3.2, y: -11, width: 6.4, height: 2, rx: 0.5, fill: "#b9a24a", stroke: INK, "stroke-width": 0.6 }, g); el("path", { d: "M-2.4,-8 L-2.2,-2", stroke: "#ffffff", "stroke-width": 0.6, "stroke-linecap": "round", opacity: 0.8 }, g); },
    napkin_jar: (g) => { PROPS.jar(g); el("path", { d: "M-4.4,-9 L4.4,-9.6 L4.6,-1.6 L2,0.4 L-0.4,-0.8 L-4.2,0.2 Z", fill: "#f8f6f0", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g); el("rect", { x: -3.2, y: -11, width: 6.4, height: 2, rx: 0.5, fill: "#b9a24a", stroke: INK, "stroke-width": 0.6 }, g); el("path", { d: "M-2,-8.6 L-1.6,-1.4 M1.8,-8.8 L1.6,-1.8", stroke: "#d6d1c4", "stroke-width": 0.5 }, g); },
    syrup: (g) => { el("path", { d: "M-2.2,-0.6 L2.2,-0.6 L2.2,-10 C2.2,-11.4 0.9,-12 0.8,-13 L0.8,-15.4 L-0.8,-15.4 L-0.8,-13 C-0.9,-12 -2.2,-11.4 -2.2,-10 Z", fill: "#e8f3f6", "fill-opacity": 0.9, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g); el("path", { d: "M-2.1,-1.2 L2.1,-1.2 L2.1,-8.6 L-2.1,-8.6 Z", fill: "#d9542a" }, g); el("path", { d: "M-0.9,-15.4 L0.9,-15.4 L1.6,-17 L-0.2,-17.4 Z", fill: "#9aa1a7", stroke: INK, "stroke-width": 0.5 }, g); el("path", { d: "M-1.3,-8 L-1.2,-2", stroke: "#ffffff", "stroke-width": 0.6, opacity: 0.7 }, g); },
    syrup_jar: (g) => { el("path", { d: "M-3.4,-0.6 L3.4,-0.6 L3.6,-8.4 C3.6,-9.6 -3.6,-9.6 -3.6,-8.4 Z", fill: "#e6f2f6", "fill-opacity": 0.85, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g); el("path", { d: "M-3.3,-1.2 L3.3,-1.2 L3.45,-7.2 L-3.45,-7.2 Z", fill: "#e2a12a" }, g); el("rect", { x: -3.2, y: -11, width: 6.4, height: 2, rx: 0.5, fill: "#c8402e", stroke: INK, "stroke-width": 0.6 }, g); el("path", { d: "M-2.4,-6.6 L-2.2,-2", stroke: "#fff3c8", "stroke-width": 0.7, "stroke-linecap": "round" }, g); },
    stew_bowl: (g) => { el("path", { d: "M-5,-2 L5,-2 C5,1.6 2.6,2.6 0,2.6 C-2.6,2.6 -5,1.6 -5,-2 Z", fill: "#f4f2ec", stroke: INK, "stroke-width": 0.7 }, g); el("ellipse", { cx: 0, cy: -2, rx: 4.6, ry: 0.9, fill: "#a5562e" }, g); el("path", { d: "M-1,-4 C-1.6,-5.4 -0.4,-6 -1,-7.4 M1.4,-4 C0.8,-5.4 2,-6 1.4,-7.4", fill: "none", stroke: "#d8d8d8", "stroke-width": 0.5 }, g); },
    cracker: (g) => { el("rect", { x: -2.2, y: -2.2, width: 4.4, height: 4.4, rx: 0.6, fill: "#e0b46a", stroke: INK, "stroke-width": 0.6 }, g); el("path", { d: "M-1,-1 h0.1 M1,-1 h0.1 M-1,1 h0.1 M1,1 h0.1", stroke: "#8a6230", "stroke-width": 0.7, "stroke-linecap": "round" }, g); },
    // a steel bucket hanging from the hand by its handle; bucket_full shows water inside
    bucket_full: (g) => { PROPS.bucket(g); el("ellipse", { cx: 0, cy: 4.6, rx: 5.3, ry: 1.05, fill: "#8fcbe6", stroke: "#5c9dbd", "stroke-width": 0.4 }, g); },
    // a shrink-wrapped case of small water bottles (2 × 3), carried in front with both hands
    bottle_case: (g) => {
      el("path", { d: "M-9,-1 L9,-1 L9,-9 L-9,-9 Z", fill: "#cfe8f4", "fill-opacity": 0.85, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
      for (let k = 0; k < 4; k++) { const x = -6.8 + k * 4.5; el("path", { d: `M${x - 1.6},-1.6 L${x - 1.6},-6.6 C${x - 1.6},-7.6 ${x - 0.6},-7.8 ${x - 0.6},-8.6 L${x + 0.6},-8.6 C${x + 0.6},-7.8 ${x + 1.6},-7.6 ${x + 1.6},-6.6 L${x + 1.6},-1.6 Z`, fill: "#a9dcf3", stroke: "#4f8fb0", "stroke-width": 0.45 }, g); el("rect", { x: x - 0.7, y: -9.4, width: 1.4, height: 0.9, fill: "#2f7fd0" }, g); }
      el("path", { d: "M-9,-4.6 L9,-4.6", stroke: "#ffffff", "stroke-width": 0.7, opacity: 0.8 }, g);
    },
  };
  // H2-E002 redraws of shared containers (same size and anchor as before, more detail)
  PROPS.bucket = (g) => {
    el("path", { d: "M-5.8,4.4 C-5.8,-1.2 5.8,-1.2 5.8,4.4", fill: "none", stroke: INK, "stroke-width": 0.9 }, g);
    el("path", { d: "M-6,4.4 L6,4.4 L4.9,15.6 L-4.9,15.6 Z", fill: "#a7afb6", stroke: INK, "stroke-width": 0.95, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-5.6,8.4 L5.6,8.4 M-5.2,12.2 L5.2,12.2", stroke: "#848c93", "stroke-width": 0.6 }, g);
    el("path", { d: "M-3.6,5.8 L-3,14.4", stroke: "#e6eaed", "stroke-width": 0.9, "stroke-linecap": "round", opacity: 0.8 }, g);
    el("ellipse", { cx: 0, cy: 4.4, rx: 6, ry: 1.3, fill: "#6e767c", stroke: INK, "stroke-width": 0.7 }, g);
  };
  PROPS.pot = (g) => {
    el("path", { d: "M-6.4,0 L6.4,0 L6,9.4 C6,10.6 -6,10.6 -6,9.4 Z", fill: "#9aa2a8", stroke: INK, "stroke-width": 0.95, "stroke-linejoin": "round" }, g);
    el("ellipse", { cx: 0, cy: 0, rx: 6.4, ry: 1.3, fill: "#6e767c", stroke: INK, "stroke-width": 0.7 }, g);
    el("path", { d: "M-6.4,1.6 C-8.6,1.4 -8.6,4 -6.3,3.8 M6.4,1.6 C8.6,1.4 8.6,4 6.3,3.8", fill: "none", stroke: INK, "stroke-width": 1.1 }, g);
    el("path", { d: "M-4,1.8 L-3.6,8.6", stroke: "#e6eaed", "stroke-width": 0.9, "stroke-linecap": "round", opacity: 0.8 }, g);
  };  // H2-E004 (security guard): brass hand bell (hangs below the hand), snow globe, chocolate bar, logbook
  PROPS.hand_bell = (g) => {
    el("path", { d: "M-0.9,-1.2 L0.9,-1.2 L0.9,4 L-0.9,4 Z", fill: "#5a3b22", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-4,11.6 C-4,6.4 -2.6,4 0,4 C2.6,4 4,6.4 4,11.6 L5,12.8 L-5,12.8 Z", fill: "#d1a640", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-2,6.4 C-2.6,8 -2.8,9.8 -2.8,11.4", stroke: "#f3dc95", "stroke-width": 0.9, "stroke-linecap": "round", fill: "none" }, g);
    el("circle", { cx: 0, cy: 13.8, r: 1.1, fill: "#8a6a24", stroke: INK, "stroke-width": 0.6 }, g);
  };
  PROPS.snow_globe = (g) => {
    el("path", { d: "M-3.6,0 L3.6,0 L3,-2.2 L-3,-2.2 Z", fill: "#7a5233", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
    el("circle", { cx: 0, cy: -6, r: 4.2, fill: "#d9eef7", "fill-opacity": 0.9, stroke: INK, "stroke-width": 0.8 }, g);
    el("path", { d: "M-2.4,-3 L0,-7.4 L2.4,-3 Z", fill: "#3f7d4a" }, g);
    el("path", { d: "M-2,-8.2 l1.2,-0.8", stroke: "#ffffff", "stroke-width": 0.8, "stroke-linecap": "round" }, g);
  };
  PROPS.chocolate = (g) => {
    el("rect", { x: -1, y: -3, width: 9, height: 4.4, rx: 0.5, fill: "#5a3420", stroke: INK, "stroke-width": 0.7 }, g);
    el("rect", { x: 3.6, y: -3.2, width: 4.6, height: 4.8, fill: "#c23a2e", stroke: INK, "stroke-width": 0.6 }, g);
  };
  PROPS.logbook = (g) => {
    el("rect", { x: -1, y: -5.6, width: 8.4, height: 6.4, rx: 0.4, fill: "#2c3e63", stroke: INK, "stroke-width": 0.8 }, g);
    el("path", { d: "M0.2,-4.6 L6.4,-4.6", stroke: "#e9e4d4", "stroke-width": 0.7 }, g);
  };
  // H2-E005 (farmer): shepherd's crook and hazel stick (drawn screen-up: carry them `upright`, the foot reaches the ground),
  // a grain / potato sack hanging from the hand, a small pedal bin
  const staff = (g, top, hook) => {
    const d = hook ? `M0,45 L0,${top} C0,${top - 8} 8.6,${top - 8.4} 8.8,${top - 1.6} C8.9,${top + 1.4} 6.6,${top + 2.4} 5.4,${top + 0.6}` : `M0,45 L0,${top}`;
    el("path", { d, fill: "none", stroke: INK, "stroke-width": 3.1, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    el("path", { d, fill: "none", stroke: hook ? "#9a6a3a" : "#7b5a36", "stroke-width": 1.7, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
  };
  PROPS.crook = (g) => staff(g, -30, true);
  PROPS.hazel_stick = (g) => staff(g, -16, false);
  // rev 3 (H2-E014, owner 2026-10-26: "held things look crude"): a woven burlap sack hanging by its gathered neck — frayed
  // ears above a twine tie, a slumped full body with a flat base, the weave, a stitched side seam, folds from the neck, a
  // shaded side and a faded red band (no lettering); `color` tints the cloth
  let sackN = 0;
  PROPS.sack = (g, o) => {
    const cl = (o && o.color) || "#c4ae7c", id = "sk" + (++sackN);
    const BODY = "M-2.6,2.6 C-8.8,4.2 -10.2,13 -9.2,18.4 C-8.6,20.4 -4.2,21.2 0,21.2 C4.2,21.2 8.6,20.4 9.2,18.4 C10.2,13 8.8,4.2 2.6,2.6 Z";
    el("path", { d: "M-1.9,-0.8 C-3.6,-2.6 -2.8,-4.6 -0.9,-3.2 L0,-2.2 L0.8,-3.4 C2.8,-4.8 3.8,-2.8 1.9,-0.8 Z", fill: cl, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1.9,-0.8 L1.9,-0.8 L2.7,2.7 L-2.7,2.7 Z", fill: cl, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-0.8,-0.6 L-1.1,2.4 M0.7,-0.6 L1,2.4", stroke: "#8d7a4f", "stroke-width": 0.4 }, g);
    el("path", { d: BODY, fill: cl, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    const cp = el("clipPath", { id }, el("defs", {}, g)); el("path", { d: BODY }, cp);
    const W = el("g", { "clip-path": `url(#${id})` }, g);
    let wv = ""; for (let k = -12; k <= 12; k += 0.9) wv += `M${k},2 L${k},22 `; for (let k = 2; k <= 22; k += 0.9) wv += `M-12,${k} L12,${k} `;
    el("path", { d: wv, stroke: shadeOf(cl, 0.86), "stroke-width": 0.16, opacity: 0.45 }, W);
    el("path", { d: "M-11,11.6 L11,11.6 L11,14.6 L-11,14.6 Z", fill: "#b8473a", opacity: 0.5 }, W);
    el("path", { d: "M5.2,4.6 C8.4,8 9.2,14 8.4,19.6 C7.2,20.6 5.6,20.9 4.2,21 C6.4,15.4 6.6,9.2 5.2,4.6 Z", fill: shadeOf(cl, 0.72), opacity: 0.85 }, W);
    el("path", { d: "M-9.4,19 C-6,20.6 6,20.6 9.4,19 L9.4,22 L-9.4,22 Z", fill: shadeOf(cl, 0.7), opacity: 0.6 }, W);
    el("path", { d: "M-6.4,6.4 C-7.6,9.6 -7.6,13.6 -6.6,16.8", fill: "none", stroke: shadeOf(cl, 1.16), "stroke-width": 0.9, "stroke-linecap": "round" }, W);
    el("path", { d: BODY, fill: "none", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1.6,3 C-3.2,5.2 -3.8,7.4 -3.6,9.4 M1.4,3 C2.6,5.2 3,7 2.8,8.8 M0,3.2 L0,6", fill: "none", stroke: shadeOf(cl, 0.6), "stroke-width": 0.5, "stroke-linecap": "round" }, g);
    el("path", { d: "M-8.2,8.4 C-8.9,12 -8.8,15.6 -8.1,18.6", fill: "none", stroke: shadeOf(cl, 0.55), "stroke-width": 0.45, "stroke-dasharray": "0.9 0.7" }, g);
    el("path", { d: "M-2.5,1.3 L2.5,1.3 M-2.6,2.1 L2.6,2.1", stroke: "#6e5130", "stroke-width": 0.6, "stroke-linecap": "round" }, g);
    el("path", { d: "M2.5,1.6 C3.6,2 3.8,3.2 3.2,4", fill: "none", stroke: "#6e5130", "stroke-width": 0.5, "stroke-linecap": "round" }, g);
    // H2-E026: `shoulder: true` = slung over the shoulder, the body hanging down the back (pose carry_shoulder: the near fist grips
    // the twisted neck in front of the shoulder). Side / front view: drawn behind the body lines; back view: over the back.
    const home = g.parentNode, root = home && home.parentNode;
    const tw = el("path", { fill: "none", stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round" }, g), tw2 = el("path", { fill: "none", stroke: cl, "stroke-width": 1.5, "stroke-linecap": "round" }, g);
    g.__place = (J, st, pr) => {
      if (!(pr ? pr.shoulder : o && o.shoulder)) { if (home && g.parentNode !== home) { home.appendChild(g); g.__front = null; } tw.setAttribute("d", ""); tw2.setAttribute("d", ""); return false; }
      const u = J.up, perp = [-u[1], u[0]], tilt = Math.atan2(u[0], -u[1]) / D2R, sc = (pr && pr.scale) || (o && o.scale) || 1.1, view = J.view || "side";
      const fig = root && root.getAttribute && root.getAttribute("class") === "h2-fig";
      if (fig) { if (view === "back") { if (g.parentNode !== home) home.appendChild(g); } else if (g.parentNode === home && root.insertBefore) root.insertBefore(g, (root.childNodes && root.childNodes[2]) || null); g.__front = g.parentNode === home ? null : g; }
      const n = view === "side" ? add(add(J.sh, mul(u, 2.6)), mul(perp, -1.6)) : add(add(J.sh, mul(u, 2)), mul(perp, view === "back" ? 3 : 6.5)), rot = tilt + (view === "side" ? 30 : view === "back" ? 8 : -6);
      g.setAttribute("transform", `translate(${P(n)}) rotate(${n2(rot)}) scale(${n2(sc)})`);
      // the gathered neck runs on to the fist when it is up at the shoulder (local frame of the sack)
      const h = J.hand[(pr && pr.hand) ?? 1], d0 = [h[0] - n[0], h[1] - n[1]];
      if (view === "side" && Math.hypot(d0[0], d0[1]) < 16) {
        const r = -rot * D2R, lx = (d0[0] * Math.cos(r) - d0[1] * Math.sin(r)) / sc, ly = (d0[0] * Math.sin(r) + d0[1] * Math.cos(r)) / sc;
        const d = `M0,-2.4 Q${n2(lx * 0.3)},${n2(ly * 0.5 - 2.4)} ${n2(lx)},${n2(ly)}`;
        tw.setAttribute("d", d); tw2.setAttribute("d", d);
      } else { tw.setAttribute("d", ""); tw2.setAttribute("d", ""); }
      return true;
    };
  };
  PROPS.bin = (g) => {
    el("path", { d: "M-4.6,0 L4.6,0 L4,11 L-4,11 Z", fill: "#5d7d6a", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-5.2,-1.6 L5.2,-1.6 L5.2,0 L-5.2,0 Z", fill: "#4a6656", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
  };
  // engine pass 3 (2026-10-21) props, screen-up (carry them `upright`; cast `carry` sets the arms): a hay bale held in front
  // with both hands, a hose / pump nozzle, a hanging chain, a folded blanket, a big ring of keys, a canteen tray of food
  PROPS.hay_bale = (g) => {
    el("path", { d: "M-11,-15 L11,-15 L12,0 L-12,0 Z", fill: "#d9b75e", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-11,-15 L-8,-18 L14,-18 L11,-15 Z M11,-15 L14,-18 L15,-3 L12,0 Z", fill: "#c4a04a", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-5,-15 L-5,0 M5,-15 L5,0 M-2,-18 L-5,-15 M8,-18 L5,-15", fill: "none", stroke: "#8a6a2a", "stroke-width": 0.8 }, g);
    el("path", { d: "M-9,-11 l3,-1 M-1,-7 l3,1 M6,-10 l3,0 M-8,-4 l2,1", fill: "none", stroke: "#f0dc9a", "stroke-width": 0.6, "stroke-linecap": "round" }, g);
  };
  PROPS.hose_nozzle = (g) => { el("path", { d: "M-1.2,1 L1.4,1 L1.6,-3 L8,-3.6 L8.6,-1.4 L2,-0.8 Z", fill: "#2b2f33", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g); el("path", { d: "M0,1 C-1,5 -3,8 -6,11", fill: "none", stroke: "#2b2f33", "stroke-width": 1.8, "stroke-linecap": "round" }, g); };
  PROPS.chain = (g) => { for (let k = 0; k < 7; k++) el("ellipse", { cx: (k % 2) * 0.4, cy: 1.6 + k * 2.1, rx: k % 2 ? 0.7 : 1.3, ry: 1.3, fill: "none", stroke: "#8e959b", "stroke-width": 0.9 }, g); el("rect", { x: -2.6, y: 15.2, width: 5.2, height: 4.4, rx: 0.8, fill: "#d9a93a", stroke: INK, "stroke-width": 0.6 }, g); };
  PROPS.blanket = (g) => { el("path", { d: "M-8,-1 L8,-1 L8.6,7 C4,8.4 -4,8.4 -8.6,7 Z", fill: "#7d858b", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g); el("path", { d: "M-8,2.4 L8.2,2.4 M-8.3,5 L8.4,5", stroke: "#9aa2a8", "stroke-width": 0.7 }, g); };
  PROPS.key_ring = (g) => {
    el("circle", { cx: 0, cy: 2.6, r: 2.6, fill: "none", stroke: "#b8bfc5", "stroke-width": 0.9 }, g);
    [[-3.4, 9, -16], [-1.2, 10, -5], [1.2, 10, 6], [3.4, 9, 18], [0, 10.6, 0]].forEach(([x, y, r], k) => { const kg = el("g", { transform: "rotate(" + r + " 0 2.6)" }, g); el("path", { d: "M" + (x - 0.5) + ",4.4 L" + (x + 0.5) + ",4.4 L" + (x + 0.5) + "," + y + " L" + (x + 1.4) + "," + y + " L" + (x + 1.4) + "," + (y - 1.2) + " L" + (x + 0.5) + "," + (y - 1.2) + " L" + (x - 0.5) + "," + y + " Z", fill: k % 2 ? "#d9b24a" : "#b8bfc5", stroke: INK, "stroke-width": 0.5 }, kg); });
  };
  PROPS.food_tray = (g) => {
    el("path", { d: "M-12,-1 L12,-1 L11,1.4 L-11,1.4 Z", fill: "#a9b0b5", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-9,-1 C-9,-4.6 -2,-4.6 -2,-1 Z", fill: "#f4f2ec", stroke: INK, "stroke-width": 0.6 }, g); el("ellipse", { cx: -5.5, cy: -2.4, rx: 2.8, ry: 0.6, fill: "#c8823a" }, g);
    el("path", { d: "M0,-1 C0,-3.6 5,-4 6,-1.6 Z", fill: "#d9a45a", stroke: INK, "stroke-width": 0.6 }, g);
    el("path", { d: "M7.6,-1 L7.4,-5 L10.4,-5 L10.2,-1 Z", fill: "#f2efe6", stroke: INK, "stroke-width": 0.6 }, g);
  };
  // H2-E005 (construction worker) props (2026-10-21). Two frames as before: hand tools are drawn in the FOREARM frame (local
  // +y = on along the forearm, local +x = across it), hanging / two-handed things screen-up (stage.js CARRY `upright`).
  // pry bar ≈ 0.75 m (43 units) in line with the forearm: the flat chisel end pokes out behind the fist, the gooseneck claw is
  // the far end (hangs by the leg; a jab / hook reaches forward). Poses bar_brace / bar_hook hold it with both hands.
  PROPS.pry_bar = (g) => {
    const d = "M0,-12.6 L0,25.4 C0,30.6 -2.6,33.6 -5.8,33.2 C-7.6,33 -8.6,31.8 -8.4,30.4";
    el("path", { d, fill: "none", stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    el("path", { d, fill: "none", stroke: "#434a50", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1.1,-12.4 L-0.5,-16.6 L2.2,-17.4 L1.1,-12.4 Z", fill: "#434a50", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-8.4,30.4 L-10.2,29.4 M-8.4,30.4 L-9.2,28.4", fill: "none", stroke: INK, "stroke-width": 1.3, "stroke-linecap": "round" }, g);
    el("path", { d: "M0.45,-10 L0.45,24", stroke: "#8e979e", "stroke-width": 0.5, "stroke-linecap": "round" }, g);
  };
  // petrol disc cutter (cut-off saw), screen-up, origin = the rear handle in the near hand; the other hand on the front bar at
  // (10.5, -11) (CARRY arm2); orange body, black handles, a big grey disc ahead with its guard over the back / top
  PROPS.disc_cutter = (g) => {
    el("path", { d: "M14.6,0.6 L29.6,0.4 L29.6,4.2 L14.6,4.4 Z", fill: "#5a6066", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("circle", { cx: 30, cy: 2.4, r: 9, fill: "#c3c8cc", stroke: INK, "stroke-width": 1 }, g);
    el("circle", { cx: 30, cy: 2.4, r: 7.4, fill: "none", stroke: "#9aa1a7", "stroke-width": 0.7 }, g);
    el("circle", { cx: 30, cy: 2.4, r: 1.8, fill: "#3a3f44", stroke: INK, "stroke-width": 0.6 }, g);
    el("path", { d: "M19.6,4.6 A10.6,10.6 0 1,1 40.4,1.2 L38.4,1.6 A8.6,8.6 0 1,0 21.6,4.2 Z", fill: "#6c737a", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M2,-3.6 C2,-6.2 5,-7 8,-7 L14,-6.6 C16.4,-6.4 17,-4.2 17,-2 L17,3 C17,4.6 15.6,5.2 14,5.2 L4,5.2 C2.6,5.2 2,4 2,3 Z", fill: "#f07d1a", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    el("circle", { cx: 8.6, cy: -0.6, r: 2.4, fill: "#2b2f33", stroke: INK, "stroke-width": 0.6 }, g);
    const hd = "M5,4.4 C5,-6 6.4,-11.2 10.4,-11.2 C13.6,-11.2 14.6,-9 14.6,-6.4 M-3,0.6 L-3,-1.4 C-3,-4 1,-4.4 2.4,-2.6";
    el("path", { d: hd, fill: "none", stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    el("path", { d: hd, fill: "none", stroke: "#2b2f33", "stroke-width": 1.3, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    el("path", { d: "M-3.4,0.6 L2.4,0.6", fill: "none", stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round" }, g);
  };
  // cordless impact wrench, forearm frame: grip in the fist, motor body on the far side of the hand, socket nose pointing on
  // along the forearm (held forward = aimed like a pistol), battery pack under the grip
  PROPS.impact_wrench = (g) => {
    el("path", { d: "M-2.8,-1.5 L3.6,-1.7 L3.8,1.7 L-2.8,1.5 Z", fill: "#26292c", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-7,-3.2 L-2.8,-3.2 L-2.8,4.4 L-7,4.4 C-7.6,4.4 -7.8,3.8 -7.8,3.4 L-7.8,-2.2 C-7.8,-2.8 -7.6,-3.2 -7,-3.2 Z", fill: "#26292c", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M3.4,-3.6 C3.4,-4.6 4.2,-5 5.2,-5 L8.4,-5 C9.4,-5 9.8,-4.4 9.8,-3.6 L9.8,5.6 L3.4,5.6 Z", fill: "#f07d1a", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M4.6,5.6 L8.6,5.6 L8.2,8.8 L5,8.8 Z", fill: "#3a3f44", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
    el("path", { d: "M5.2,8.8 L8,8.8 L8,11.8 L5.2,11.8 Z", fill: "#b8bfc5", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
    el("path", { d: "M2.2,2.4 L3.4,2.4 L3.4,4", fill: "none", stroke: INK, "stroke-width": 0.8, "stroke-linecap": "round" }, g);
  };
  // carpenter's hand saw, forearm frame: closed wooden handle round the fist, the blade on along the forearm, teeth on one edge
  PROPS.hand_saw = (g) => {
    el("path", { d: "M-3.4,3 L3,3 L2.4,30 L-1.2,30 Z", fill: "#d4d9dd", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    let t = "M-3.4,3.4"; for (let k = 0; k < 13; k++) { const y0 = 3.4 + k * 2, x0 = -3.4 + k * 0.17; t += ` L${n2(x0 - 1.1)},${n2(y0 + 1)} L${n2(x0 + 0.17)},${n2(y0 + 2)}`; }
    el("path", { d: t, fill: "none", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "miter" }, g);
    el("path", { d: "M1.6,6 L1.2,27.4", stroke: "#f2f5f7", "stroke-width": 0.7, "stroke-linecap": "round" }, g);
    el("path", { d: "M-3.8,3.6 L-3.8,-3 C-3.8,-6.8 4.2,-6.8 4.2,-3 L4.2,3.6 Z M-1.9,-0.6 a1.9,2.5 0 1,0 3.8,0 a1.9,2.5 0 1,0 -3.8,0 Z", fill: "#b5793e", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round", "fill-rule": "evenodd" }, g);
  };
  // cricket bat, forearm frame: dark grip in the fist, the willow blade angled on and away (hangs forward-down at the side)
  PROPS.cricket_bat = (g) => {
    const b = el("g", { transform: "rotate(-40)" }, g);
    el("path", { d: "M-1.6,13 C-3.2,13.4 -3.2,15 -3.1,16 L-3.1,44.6 C-3.1,46.2 3.1,46.2 3.1,44.6 L3.1,16 C3.2,15 3.2,13.4 1.6,13 Z", fill: "#e8d29a", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, b);
    el("path", { d: "M1.4,17 L1.4,43.4", stroke: "#c9ae6e", "stroke-width": 0.7, "stroke-linecap": "round" }, b);
    el("path", { d: "M-1.3,-3 L1.3,-3 L1.5,13.4 L-1.5,13.4 Z", fill: "#2b2b2b", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, b);
  };
  // a pair of black shoes held together by the heels in one hand, hanging toe-down (screen-up; no laces — look rule)
  PROPS.shoes_pair = (g) => {
    el("path", { d: "M0,0 L4.4,0.6", stroke: INK, "stroke-width": 1.4, "stroke-linecap": "round" }, g); // two fingers hooked in the heels
    const shoe = (dx, dy, far) => {
      const s = el("g", { transform: `translate(${dx},${dy}) rotate(90) translate(-0.6,-2.8)` }, g);
      el("path", { d: "M0,0 L0,-5.4 C1.6,-5.8 3.4,-5.4 4.4,-4.4 C6,-3.6 8,-3.6 10.4,-3.4 C13.6,-3 15.8,-2 16.2,-0.2 L16.2,0 Z", fill: far ? "#0d0d0d" : "#222222", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, s);
      el("path", { d: "M-0.2,0 L16.4,0 C16.4,1.1 15.6,1.4 14.6,1.4 L4.4,1.4 L4.4,2.4 L0.6,2.4 C-0.1,2.4 -0.2,1.8 -0.2,1.2 Z", fill: far ? "#6e6e6e" : "#8f8f8f", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, s);
      el("path", { d: "M5.6,-3.2 C8.4,-2.6 12,-2.4 14.6,-1.4", fill: "none", stroke: "#5a5a5a", "stroke-width": 0.7, "stroke-linecap": "round" }, s);
      el("path", { d: "M0.7,-5 C1.9,-5.3 3.2,-5 3.9,-4.3", fill: "none", stroke: "#7a7a7a", "stroke-width": 0.8, "stroke-linecap": "round" }, s);
    };
    shoe(5.8, 1.2, true); shoe(3.6, 0.6, false);
  };
  // a stick of chalk between the fingers (forearm frame, pokes out past the fist)
  PROPS.chalk = (g) => { el("path", { d: "M-0.8,-0.8 L0.8,-0.8 L0.9,5.2 C0.9,5.8 -0.9,5.8 -0.9,5.2 Z", fill: "#f6f6f2", stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, g); };
  // a small weighted throw bag hanging on its thin line (screen-up): red pouch, gathered top; a `rope` object can carry it
  PROPS.throw_bag = (g) => {
    el("path", { d: "M0,0 L0,4.8", stroke: INK, "stroke-width": 1.5, "stroke-linecap": "round" }, g);
    el("path", { d: "M0,0 L0,4.8", stroke: "#f2e6a0", "stroke-width": 0.7, "stroke-linecap": "round" }, g);
    el("path", { d: "M-2.4,5 C-4.2,7 -4.4,11.8 -3,13.6 C-2,14.6 2,14.6 3,13.6 C4.4,11.8 4.2,7 2.4,5 Z", fill: "#d63b2f", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-2.6,5.4 L2.6,5.4", stroke: INK, "stroke-width": 1.3, "stroke-linecap": "round" }, g);
    el("path", { d: "M-2.2,8 C-2.6,10 -2.4,11.8 -1.8,13", fill: "none", stroke: "#f08a7e", "stroke-width": 0.8, "stroke-linecap": "round" }, g);
  };
  // heavy steel adjustable wrench (the bridge keeper's), forearm frame like the hammer: handle across the fist, open jaw at the end
  PROPS.wrench = (g) => {
    el("path", { d: "M-2,-1.4 L16.6,-1.8 L16.6,1.8 L-2,1.4 C-2.8,1.4 -3,-1.4 -2,-1.4 Z", fill: "#9aa2a8", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M16,-3.2 C16.6,-4.8 19,-5 21,-4.8 L25,-4.6 C26,-4.4 26.4,-3.4 26,-2.6 L25.6,-1.6 L21.2,-1.6 L21.2,1 L25.2,1 C26,1.6 25.8,3 24.8,3.4 L18,3.8 C16.8,3.8 16,3 16,2 Z", fill: "#9aa2a8", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("circle", { cx: 18.6, cy: 1.6, r: 1, fill: "#5d646a", stroke: INK, "stroke-width": 0.5 }, g);
    el("path", { d: "M0,-0.5 L15,-0.7", stroke: "#e3e7ea", "stroke-width": 0.6, "stroke-linecap": "round" }, g);
  };
  // bird-watcher's spotting scope on a small tripod — a free `prop` object (origin = the tripod feet, screen-up), e.g. on a sill
  PROPS.telescope = (g) => {
    el("path", { d: "M0,-9 L-5.4,0 M0,-9 L5,0 M0,-9 L1.2,0", fill: "none", stroke: "#2b2f33", "stroke-width": 1.1, "stroke-linecap": "round" }, g);
    el("rect", { x: -1.2, y: -10.8, width: 2.4, height: 2, fill: "#2b2f33", stroke: INK, "stroke-width": 0.5 }, g);
    el("path", { d: "M-6.6,-12.2 L-9.6,-16.2 L-8,-17.2 L-5,-13 Z", fill: "#1f1f1f", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-8,-12.4 L6,-14.6 L6.4,-11.2 L-7.6,-9.8 Z", fill: "#3c5a46", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M6,-15.4 L11,-16.2 L11.6,-10.8 L6.4,-10.8 Z", fill: "#3c5a46", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M11,-15.6 L11.5,-11.2", stroke: "#bfe3f2", "stroke-width": 0.8, "stroke-linecap": "round" }, g);
  };
  // blue plastic lunch box hanging by its handle (screen-up)
  PROPS.lunch_box = (g) => {
    el("path", { d: "M-3,1.8 C-3,-1.6 3,-1.6 3,1.8", fill: "none", stroke: INK, "stroke-width": 1.2 }, g);
    el("path", { d: "M-6,1.8 L6,1.8 L6,9 C6,9.8 5.4,10.4 4.6,10.4 L-4.6,10.4 C-5.4,10.4 -6,9.8 -6,9 Z", fill: "#2f6fd0", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-6,4 L6,4", stroke: "#1f4f9e", "stroke-width": 0.8 }, g);
    el("rect", { x: -1.2, y: 3.2, width: 2.4, height: 1.8, rx: 0.4, fill: "#5f95e6", stroke: INK, "stroke-width": 0.4 }, g);
  };
  // the hammer with its head wrapped in cloth (to knock quietly): { type: "hammer", wrapped: true } or prop "hammer_wrapped"
  const hammerPlain = PROPS.hammer;
  PROPS.hammer = (g, o) => {
    hammerPlain(g);
    if (!(o && o.wrapped)) return;
    el("path", { d: "M11.6,-5 C13.6,-6.6 17.6,-6.4 19.2,-4.6 C20.2,-2.6 20,2 19,3.8 C17.4,5.2 13,5.2 11.8,4 C11,2 11,-3 11.6,-5 Z", fill: "#d9d2c3", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M12.4,3.6 C11.4,5.6 10.4,6.8 9,7.6 L10,8.6 C11.6,7.4 12.6,6 13.4,4.4 Z", fill: "#d9d2c3", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
    el("path", { d: "M12.8,-4.8 L12.6,4.4 M15.4,-5.6 C15,-2 15.2,1.6 15.6,4.8", fill: "none", stroke: "#a39b8a", "stroke-width": 0.8, "stroke-linecap": "round" }, g);
  };
  PROPS.hammer_wrapped = (g) => PROPS.hammer(g, { wrapped: true });
  // H2-E005 (construction worker): ear-muff ear defenders worn OVER a hard hat (list it after the hat: headwear [hard_hat,
  // ear_defenders]) — a band arching over the hat + a round cup on the ear (side: one cup behind the eye; front/back: both)
  HEADWEAR.ear_defenders = {
    side: "M-4.7,-2.7 C-5,-8 -4.4,-12.8 -2.6,-16.2 L-0.5,-15.9 C-2.2,-12.6 -2.7,-8 -2.5,-2.7 Z M-6.4,0.9 a2.8,3.6 0 1,0 5.6,0 a2.8,3.6 0 1,0 -5.6,0 Z",
    front: "M-12.6,-3 C-15.4,-9 -11,-16.8 0,-16.8 C11,-16.8 15.4,-9 12.6,-3 L10.4,-3 C12.8,-9 9.6,-14.6 0,-14.6 C-9.6,-14.6 -12.8,-9 -10.4,-3 Z M-13.9,0.8 a2.4,3.8 0 1,0 4.8,0 a2.4,3.8 0 1,0 -4.8,0 Z M9.1,0.8 a2.4,3.8 0 1,0 4.8,0 a2.4,3.8 0 1,0 -4.8,0 Z",
    back: "M-12.6,-3 C-15.4,-9 -11,-16.8 0,-16.8 C11,-16.8 15.4,-9 12.6,-3 L10.4,-3 C12.8,-9 9.6,-14.6 0,-14.6 C-9.6,-14.6 -12.8,-9 -10.4,-3 Z M-13.9,0.8 a2.4,3.8 0 1,0 4.8,0 a2.4,3.8 0 1,0 -4.8,0 Z M9.1,0.8 a2.4,3.8 0 1,0 4.8,0 a2.4,3.8 0 1,0 -4.8,0 Z",
    // H2-E026: `head: true` = worn on the bare head / hair (no hat): the band sits on the hair top, bigger padded cups over the ears
    opts: {
      head: {
        side: "M-4.9,-1.6 C-5.2,-6.6 -4.6,-11 -3,-14.4 L-0.8,-14.1 C-2.4,-10.8 -2.9,-6.6 -2.7,-1.6 Z M-6.6,1.2 a3.3,4.5 0 1,0 6.6,0 a3.3,4.5 0 1,0 -6.6,0 Z",
        front: "M-12.4,-1 C-14.6,-8 -10.4,-14.8 0,-14.8 C10.4,-14.8 14.6,-8 12.4,-1 L10.4,-1 C12.2,-7.6 9,-12.8 0,-12.8 C-9,-12.8 -12.2,-7.6 -10.4,-1 Z M-14.7,1 a3.1,4.5 0 1,0 6.2,0 a3.1,4.5 0 1,0 -6.2,0 Z M8.5,1 a3.1,4.5 0 1,0 6.2,0 a3.1,4.5 0 1,0 -6.2,0 Z",
        back: "M-12.4,-1 C-14.6,-8 -10.4,-14.8 0,-14.8 C10.4,-14.8 14.6,-8 12.4,-1 L10.4,-1 C12.2,-7.6 9,-12.8 0,-12.8 C-9,-12.8 -12.2,-7.6 -10.4,-1 Z M-14.7,1 a3.1,4.5 0 1,0 6.2,0 a3.1,4.5 0 1,0 -6.2,0 Z M8.5,1 a3.1,4.5 0 1,0 6.2,0 a3.1,4.5 0 1,0 -6.2,0 Z",
      },
    },
  };
  HEADWEAR.flat_cap = {
    side: "M-10.6,-3 C-11.2,-8.6 -6.8,-11.2 -0.8,-11 C4.8,-10.8 9.4,-9.2 11.6,-6.6 L14.2,-5.2 C14.2,-3.9 11.2,-3.6 8.8,-4 L-10.6,-3 Z",
    front: "M-11,-3.8 C-11.4,-9.6 -6,-11.8 0,-11.8 C6,-11.8 11.4,-9.6 11,-3.8 Z M-9.8,-4 C-5,-1.8 5,-1.8 9.8,-4 C5,-5.2 -5,-5.2 -9.8,-4 Z",
    back: "M-11,-2.8 C-11.4,-9.6 -6,-11.8 0,-11.8 C6,-11.8 11.4,-9.6 11,-2.8 C6,-1.4 -6,-1.4 -11,-2.8 Z",
  };
  Object.assign(BODY, {
    // engine pass 3: a wool blanket over the shoulders, wrapped round to the knees (two people under one = one each)
    blanket: {
      make: (F, a, g) => ({ b: el("path", { fill: a.color || "#7d858b", stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g), f: el("path", { fill: "none", stroke: a.fold || "#9aa2a8", "stroke-width": 0.8, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", w1 = side ? 6.4 : 9, w2 = side ? 8.4 : 10.5;
        const top = add(J.neck, mul(u, -1.5)), kn = lerpP(J.knee[0], J.knee[1], 0.5), bot = add(lerpP(J.hip, kn, 0.85), mul(u, -1));
        const sl = add(add(J.sh, mul(u, -3)), mul(perp, -w1)), sr = add(add(J.sh, mul(u, -3)), mul(perp, w1));
        o.b.setAttribute("d", "M" + P(add(top, mul(perp, -w1 * 0.6))) + " Q" + P(add(top, mul(u, 2))) + " " + P(add(top, mul(perp, w1 * 0.6))) + " L" + P(sr) + " L" + P(add(bot, mul(perp, w2))) + " Q" + P(add(bot, mul(u, -2))) + " " + P(add(bot, mul(perp, -w2))) + " L" + P(sl) + " Z");
        o.f.setAttribute("d", "M" + P(add(lerpP(J.sh, bot, 0.4), mul(perp, -w1 * 0.6))) + " L" + P(add(lerpP(J.sh, bot, 0.5), mul(perp, w1 * 0.7))) + " M" + P(add(lerpP(J.sh, bot, 0.75), mul(perp, -w2 * 0.7))) + " L" + P(add(lerpP(J.sh, bot, 0.82), mul(perp, w2 * 0.6))));
      },
      over: true,
    },
    // H2-E005: a recovery driver's tow strap worn over one shoulder, a flat yellow band with a coil at the hip
    tow_strap: {
      make: (F, a, g) => ({ band: thick(g, a.color || "#f2c230", 3.6, 2.2), coil: el("ellipse", { rx: 3.4, ry: 2.4, fill: "none", stroke: a.color || "#f2c230", "stroke-width": 1.6 }, g), coilInk: null }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const A = add(J.sh, mul(perp, side ? -1.2 : back ? 4 : -4)), B = add(add(J.hip, mul(u, 3)), mul(perp, side ? 2.4 : back ? -5.4 : 5.4));
        setD(o.band, `M${P(A)} L${P(B)}`);
        o.coil.setAttribute("cx", n2(B[0])); o.coil.setAttribute("cy", n2(B[1] + 2));
      },
    },
    // a short-sleeved shirt (polo): torso panel + sleeves to just above the elbow
    polo: {
      make: (F, a, g) => { const c = a.color || "#c8322a"; return { sleeves: [thick(g, c, 6.2, 4), thick(g, c, 6.2, 4)], torso: el("path", { fill: c, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, g) }; },
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        const w1 = side ? 4.2 : 6.4, w2 = side ? 4.4 : 6.2;
        const top = add(J.sh, mul(u, 1.6)), bot = add(J.hip, mul(u, 1));
        o.torso.setAttribute("d", `M${P(add(top, mul(perp, -w1)))} Q${P(add(top, mul(u, 1.4)))} ${P(add(top, mul(perp, w1)))} L${P(add(bot, mul(perp, w2)))} L${P(add(bot, mul(perp, -w2)))} Z`);
        [0, 1].forEach((i) => { const s0 = side ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * w1 * 0.75)); setD(o.sleeves[i], `M${P(s0)} L${P(lerpP(J.sh, J.elbow[i], 0.62))}`); });
      },
    },
    // H2-E008: a long cardboard drawing tube slung diagonally on the back (strap across the chest in front view)
    drawing_tube: {
      make: (F, a, g) => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": 6.6, "stroke-linecap": "butt" }, g), col: el("path", { fill: "none", stroke: a.color || "#b98a52", "stroke-width": 4.4, "stroke-linecap": "butt" }, g), cap: el("path", { fill: "none", stroke: "#3b3f44", "stroke-width": 4.4, "stroke-linecap": "butt" }, g), st: el("path", { fill: "none", stroke: "#3b3f44", "stroke-width": 1.3, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]];
        let a, b;
        if (J.view === "front") { a = add(add(J.sh, mul(u, 6)), mul(perp, 7)); b = add(add(J.sh, mul(u, 16)), mul(perp, 9)); o.st.setAttribute("d", `M${P(add(J.sh, mul(perp, 4)))} L${P(add(J.hip, mul(perp, -5)))}`); }
        else if (J.view === "back") { a = add(add(J.hip, mul(u, 3)), mul(perp, -7)); b = add(add(J.sh, mul(u, 15)), mul(perp, 8)); o.st.setAttribute("d", ""); }
        else { a = add(add(J.hip, mul(u, 3)), mul(perp, -7)); b = add(add(J.sh, mul(u, 15)), mul(perp, -1.5)); o.st.setAttribute("d", `M${P(add(J.sh, mul(perp, 1)))} L${P(add(lerpP(J.sh, J.hip, 0.7), mul(perp, 3.6)))}`); }
        const d = `M${P(a)} L${P(b)}`, ab = sub(b, a), L = Math.hypot(ab[0], ab[1]) || 1, e = mul(ab, 2.2 / L);
        o.ink.setAttribute("d", d); o.col.setAttribute("d", d);
        o.cap.setAttribute("d", `M${P(a)} L${P(add(a, e))} M${P(sub(b, e))} L${P(b)}`);
      },
    },
    // wellies: the lower shin and the foot in one colour
    boots: {
      make: (F, a, g) => ({ s: [thick(g, a.color || "#2f6b3a", 4.6, 3), thick(g, a.color || "#2f6b3a", 4.6, 3)] }),
      draw: (o, J) => [0, 1].forEach((i) => setD(o.s[i], `M${P(lerpP(J.knee[i], J.foot[i], 0.42))} L${P(J.foot[i])} L${P(J.toe[i])}`)),
      over: true,
    },
  });

  // ---------------------------------------------------------------- H2-E006 (ship captain, 2026-10-21)
  // captain_cap: white peaked cap — a tall round crown (`color`, default white) over a near-black band + glossy peak (`band`
  // path, its own colour: headwear entry `band`, default near-black). seaweed: limp dark-green strands draped over the head and
  // hanging down one side (the dead walking out of the sea) — list it LAST to drape over hair / another hat, like frost.
  // `fill` = the default colour when the cast entry gives none.
  HEADWEAR.captain_cap = {
    fill: "#f4f4f0",
    side: "M-10.8,-6.6 L-12.6,-11.4 C-13.3,-13.2 -12.4,-14.5 -10.4,-14.7 L10.2,-17 C12.6,-17.3 14,-16.1 13.6,-14.2 L11,-7.2 Z",
    front: "M-10.9,-6.8 L-13.8,-12.6 C-14.5,-15 -12.2,-16.8 0,-17 C12.2,-16.8 14.5,-15 13.8,-12.6 L10.9,-6.8 Z",
    back: "M-10.9,-6.6 L-13.8,-12.4 C-14.5,-14.8 -12.2,-16.6 0,-16.8 C12.2,-16.6 14.5,-14.8 13.8,-12.4 L10.9,-6.6 Z",
    band: {
      side: "M-10.7,-3.4 L10.5,-4 L11,-7.2 L-10.8,-6.6 Z M9.6,-4.3 L16,-2.8 C16.2,-1.4 12.4,-1.1 9.3,-2.2 Z",
      front: "M-10.9,-3.6 L10.9,-3.6 L10.9,-6.8 L-10.9,-6.8 Z M-9.9,-3.8 C-5,-0.8 5,-0.8 9.9,-3.8 C5,-4.9 -5,-4.9 -9.9,-3.8 Z",
      back: "M-10.9,-3.2 L10.9,-3.2 L10.9,-6.6 L-10.9,-6.6 Z",
    },
  };
  HEADWEAR.seaweed = {
    fill: "#2f6a3a",
    side: "M7.4,-8.4 C5.6,-12.4 -2,-13.8 -7.6,-10.6 C-10.8,-8.6 -11.8,-5 -11.6,-1 L-9.6,-3.6 L-8.8,-0.4 L-7.6,-4.8 C-6.2,-7.2 -3,-8.6 0.6,-8.8 L1.8,-6.8 L3.2,-9 C4.8,-9 6.2,-8.6 7.4,-8.4 Z " +
      "M-11.6,-2.4 C-13.2,1.8 -11.8,5.8 -13,9.8 C-13.6,12.4 -12.4,14.8 -13.2,17.2 C-10.6,14.8 -10.4,12 -10,9.6 C-9.4,6 -10.6,2.2 -8.8,-2 Z " +
      "M-8.6,-3.4 C-9,0.8 -7.2,4 -8,7.6 C-8.4,9.6 -7.4,11.4 -8,13.4 C-5.8,11.4 -5.8,9.6 -5.6,7.8 C-5.2,4.4 -6.6,1 -5.8,-3.4 Z " +
      "M5.8,-8.8 C8,-6.8 7.4,-3.4 8.6,-0.6 C6.6,-2.2 5.8,-4.6 4.2,-6.8 Z",
    front: "M-10,-5.6 C-11.6,-10.4 -6.4,-13.8 0,-13.6 C5.8,-13.6 10.4,-11 10.8,-7.2 L8.6,-8.2 L7.6,-5.6 L5.6,-8.6 L3.2,-7 L1.2,-9.4 L-1.6,-7.4 L-3.6,-9.4 L-6.2,-6.6 L-7.8,-8.6 Z " +
      "M-10.2,-6.4 C-12.2,-1.8 -11.2,2.4 -12.6,6.4 C-13.2,9 -12,11.6 -12.8,14.4 C-10.2,12 -10,9.2 -9.6,6.6 C-9,2.8 -9.8,-1.4 -8,-5.6 Z " +
      "M-7.8,-7.8 C-8.2,-3.6 -6.6,-0.4 -7.2,3 C-7.6,5 -6.8,6.8 -7.4,8.8 C-5.4,6.8 -5.4,5 -5.2,3.2 C-4.8,-0.2 -6,-3.6 -5.4,-8 Z " +
      "M9.4,-8 C11.4,-5.6 10.8,-2.2 12,0.8 C9.8,-0.8 9.6,-3.6 8,-6.4 Z",
    back: "M10,-5.6 C11.6,-10.4 6.4,-13.8 0,-13.6 C-5.8,-13.6 -10.4,-11 -10.8,-7.2 L-8.6,-8.2 L-7.6,-5.6 L-5.6,-8.6 L-3.2,-7 L-1.2,-9.4 L1.6,-7.4 L3.6,-9.4 L6.2,-6.6 L7.8,-8.6 Z " +
      "M10.2,-6.4 C12.2,-1.8 11.2,2.4 12.6,6.4 C13.2,9 12,11.6 12.8,14.4 C10.2,12 10,9.2 9.6,6.6 C9,2.8 9.8,-1.4 8,-5.6 Z " +
      "M7.8,-7.8 C8.2,-3.6 6.6,-0.4 7.2,3 C7.6,5 6.8,6.8 7.4,8.8 C5.4,6.8 5.4,5 5.2,3.2 C4.8,-0.2 6,-3.6 5.4,-8 Z " +
      "M2.6,-9.2 C3.4,-6 2.4,-3 3,0 C1.6,-2 1.2,-5 1,-8.6 Z",
  };
  // tiny filled outline round an axis-aligned point set (lifejacket collar pads): an ellipse along the torso axes
  const blobAt = (c, u, perp, a, b) => { let d = ""; for (let k = 0; k < 20; k++) { const th = (k / 20) * 2 * Math.PI, p = add(add(c, mul(perp, a * Math.cos(th))), mul(u, b * Math.sin(th))); d += (k ? " L" : "M") + P(p); } return d + " Z"; };
  Object.assign(BODY, {
    // H2-E006: a gold medal (≈3 units) on a short ribbon at the left chest (a = { type: "medal", color: ribbon, disc? }); no back view
    medal: {
      make: (F, a, g) => ({ r: el("path", { fill: a.color || "#1f3a8a", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g), d: el("circle", { r: 1.65, fill: a.disc || "#e0b13a", stroke: INK, "stroke-width": 0.7 }, g), hi: el("path", { fill: "none", stroke: "#fbe7a6", "stroke-width": 0.5, "stroke-linecap": "round" }, g) }),
      draw: (o, J) => {
        if (J.view === "back") { o.r.setAttribute("d", ""); o.d.setAttribute("opacity", 0); o.hi.setAttribute("d", ""); return; }
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        const top = add(add(J.sh, mul(u, -2.6)), mul(perp, side ? 2.4 : 3.4)), bot = add(top, mul(u, -3.2)), w = 1.1;
        o.r.setAttribute("d", `M${P(add(top, mul(perp, -w)))} L${P(add(top, mul(perp, w)))} L${P(add(bot, mul(perp, w * 0.8)))} L${P(add(bot, mul(perp, -w * 0.8)))} Z`);
        const c = add(bot, mul(u, -1.4));
        o.d.setAttribute("opacity", 1); o.d.setAttribute("cx", n2(c[0])); o.d.setAttribute("cy", n2(c[1]));
        o.hi.setAttribute("d", `M${P(add(c, [-0.9, -0.2]))} Q${P(add(c, [-0.8, -1.1]))} ${P(add(c, [0.1, -1.2]))}`);
      },
    },
    // bright orange inflatable life vest: two puffy front panels over the torso + a collar round the neck (all views)
    lifejacket: {
      make: (F, a, g) => { const c = a.color || "#f26b1d"; return { p: el("path", { fill: c, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, g), c: el("path", { fill: c, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g), seam: el("path", { fill: "none", stroke: INK, "stroke-width": 0.9, "stroke-linecap": "round" }, g), arms: (() => { const jk = (F.spec.body || []).find((b) => b.type === "jacket"); return [0, 1].map(() => (jk ? thick(g, jk.color || "#c49a5c", 6.2, 4) : { ink: el("path", { fill: "none", stroke: INK, "stroke-width": F.spec.line || 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), col: null, stick: true })); })() }; },
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const top = add(J.sh, mul(u, 1.2)), bot = add(J.hip, mul(u, 2.4)), A = (p, k) => add(p, mul(perp, k)), D = (p, k) => add(p, mul(u, k));
        // the arms come out over the vest (else the puffy panels swallow them): sleeves when a jacket is worn under it
        o.arms.forEach((a, i) => { const s0 = side ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * 5.6)), d = `M${P(s0)} L${P(J.elbow[i])} L${P(a.stick ? J.hand[i] : lerpP(J.elbow[i], J.hand[i], 0.78))}`; a.ink.setAttribute("d", d); if (a.col) a.col.setAttribute("d", d); });
        if (side) {
          o.p.setAttribute("d", `M${P(A(top, -5.2))} L${P(A(top, 3.6))} C${P(D(A(top, 9), -2))} ${P(D(A(bot, 9.6), 4))} ${P(A(bot, 7.2))} L${P(A(bot, -5.6))} C${P(D(A(bot, -7), 3))} ${P(D(A(top, -6.8), -3))} ${P(A(top, -5.2))} Z`);
          o.c.setAttribute("d", blobAt(A(D(J.neck, -0.8), -3.4), u, perp, 2.8, 4.6));
          o.seam.setAttribute("d", "");
          return;
        }
        const tl = A(top, -7.8), tr = A(top, 7.8), bl = A(bot, -7.2), br = A(bot, 7.2);
        if (back) {
          o.p.setAttribute("d", `M${P(tl)} L${P(tr)} C${P(D(A(tr, 1.2), -6))} ${P(D(A(br, 1.2), 3))} ${P(br)} Q${P(D(bot, -1.4))} ${P(bl)} C${P(D(A(bl, -1.2), 3))} ${P(D(A(tl, -1.2), -6))} ${P(tl)} Z`);
          o.c.setAttribute("d", blobAt(D(J.neck, -1.4), u, perp, 6.4, 2.8));
          o.seam.setAttribute("d", "");
          return;
        }
        const nl = A(top, -3), nr = A(top, 3), nb = D(J.sh, -3.6);
        o.p.setAttribute("d", `M${P(nl)} Q${P(nb)} ${P(nr)} L${P(tr)} C${P(D(A(tr, 1.2), -6))} ${P(D(A(br, 1.2), 3))} ${P(br)} Q${P(D(bot, -1.4))} ${P(bl)} C${P(D(A(bl, -1.2), 3))} ${P(D(A(tl, -1.2), -6))} ${P(tl)} Z`);
        o.c.setAttribute("d", blobAt(A(D(J.neck, -1.8), -4), u, perp, 2.6, 4.2) + " " + blobAt(A(D(J.neck, -1.8), 4), u, perp, 2.6, 4.2));
        o.seam.setAttribute("d", `M${P(D(nb, -0.6))} L${P(D(bot, -0.4))}`);
      },
    },
    // water dripping off a figure that came out of the sea: 3–5 drops forming at the hands / hem / knee and falling (period
    // ≈ 1 s, from the figure's own clock: deterministic). a = { type: "wet", n?: 3..5, period?, color? }
    wet: {
      make: (F, a, g) => ({ seed: hash(String(F.id || "wet")), hem: ((F.spec.body || []).find((b) => b.type === "dress" || (b.type === "jacket" && b.length === "coat")) || {}).type || null, dr: Array.from({ length: Math.max(1, Math.min(5, a.n || 5)) }, () => ({ s: el("path", { fill: "none", stroke: a.color || "#a8d8ee", "stroke-width": 0.8, "stroke-linecap": "round" }, g), d: el("path", { fill: a.color || "#a8d8ee", stroke: "#3f7896", "stroke-width": 0.5, "stroke-linejoin": "round" }, g) })) }),
      draw: (o, J, a, st) => {
        const u = J.up, perp = [-u[1], u[0]], t = (st && st.t) || 0, per = a.period || 1.05;
        // drips from the hands, the hem (a dress / coat) or the knees, and the hair / seaweed hanging at the back of the head
        const hem = (i, k) => (o.hem === "dress" ? add(lerpP(J.knee[i], J.foot[i], 0.24), mul(perp, k * 3)) : o.hem ? add(add(J.hip, mul(u, -5)), mul(perp, k * 4.4)) : lerpP(J.knee[i], J.foot[i], 0.1));
        const hd = add(J.head.c, J.view === "back" ? [12, 15] : [-12, 15]);
        const src = [J.hand[1], hem(1, 1), J.hand[0], hd, hem(0, -1)];
        o.dr.forEach((q, k) => {
          const off = ((o.seed >>> (k * 5)) % 97) / 97, ph = (((t / (per * (0.9 + 0.08 * k)) + off + k * 0.37) % 1) + 1) % 1;
          const s0 = src[k], fall = Math.min(14 * ph * ph, Math.max(0, -s0[1] - 3)), c = [s0[0], s0[1] + 1.8 + fall];
          const al = ph < 0.12 ? ph / 0.12 : 1 - Math.max(0, (ph - 0.72) / 0.28);
          q.d.setAttribute("d", `M${n2(c[0])},${n2(c[1] - 1.9)} C${n2(c[0] + 1.1)},${n2(c[1] - 0.3)} ${n2(c[0] + 1.05)},${n2(c[1] + 1)} ${n2(c[0])},${n2(c[1] + 1)} C${n2(c[0] - 1.05)},${n2(c[1] + 1)} ${n2(c[0] - 1.1)},${n2(c[1] - 0.3)} ${n2(c[0])},${n2(c[1] - 1.9)} Z`);
          q.s.setAttribute("d", fall > 1.5 ? `M${n2(c[0])},${n2(c[1] - 2.2)} L${n2(c[0])},${n2(c[1] - 2.2 - Math.min(3.2, fall * 0.4))}` : "");
          q.d.setAttribute("opacity", n2(clamp01(al))); q.s.setAttribute("opacity", n2(clamp01(al) * 0.8));
        });
      },
      over: true,
    },
    // a cloth wrap round one shin (strips torn from a green dress): a = { type: "bandage_leg", leg: 0|1, color }
    bandage_leg: {
      make: (F, a, g) => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": 5.2, "stroke-linecap": "butt" }, g), col: el("path", { fill: "none", stroke: a.color || "#1f5a3a", "stroke-width": 3.7, "stroke-linecap": "butt" }, g), w: el("path", { fill: "none", stroke: INK, "stroke-width": 0.55, opacity: 0.75, "stroke-linecap": "round" }, g) }),
      draw: (o, J, a) => {
        const i = a.leg ?? 1, p1 = lerpP(J.knee[i], J.foot[i], 0.2), p2 = lerpP(J.knee[i], J.foot[i], 0.66);
        const d = sub(p2, p1), L = Math.hypot(d[0], d[1]) || 1, dir = [d[0] / L, d[1] / L], nrm = [-dir[1], dir[0]];
        o.ink.setAttribute("d", `M${P(add(p1, mul(dir, -0.75)))} L${P(add(p2, mul(dir, 0.75)))}`);
        o.col.setAttribute("d", `M${P(p1)} L${P(p2)}`);
        const q1 = lerpP(p1, p2, 0.36), q2 = lerpP(p1, p2, 0.7);
        o.w.setAttribute("d", [q1, q2].map((q) => `M${P(add(add(q, mul(nrm, -1.8)), mul(dir, -0.7)))} L${P(add(add(q, mul(nrm, 1.8)), mul(dir, 0.7)))}`).join(" "));
      },
      over: true,
    },
  });
  // H2-E006 props. Tools held in the fist lie along +x across the hand (like the hammer); long poles, instruments, the bottle
  // and the ring are drawn screen-up (CARRY upright in stage.js: with cast "carry" they stay upright, poles reach the ground).
  // grand_piano and music_stand are FREE `prop` objects: origin = the floor under them (give `scale` = the figure size / 100).
  const pole = (g, d, col, wi, wc) => { el("path", { d, fill: "none", stroke: INK, "stroke-width": wi || 3.1, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); el("path", { d, fill: "none", stroke: col, "stroke-width": wc || 1.7, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); };
  PROPS.fire_axe = (g, o) => {
    // ---- H2-E032 engine pass 2 (2026-11-09): the axe in the FOREARM frame (stage.js sets `e32fwd` at motion 10). The old drawing
    // lies along +x ACROSS the fist with the blade on −y (toward the elbow), but the bar-family poses and the fight matrix
    // (WEAPON fire_axe = bar, 34 past the fist) hold the tool ON ALONG the forearm: the handle stood at 90° to every swing and the
    // edge faced the holder. Here the handle runs on along the forearm (+y, head at its far end ≈ 34), the cutting edge on −x =
    // the side that LEADS in every forward / downward chop (the arm turns forward → the tool's end moves to −x), the spike (+x)
    // toward the holder. Same art, mirrored across the handle (x ↔ y), the head a touch smaller (blade edge 12 off the handle).
    if (o && o.e32fwd) {
      const q = el("g", { transform: "matrix(0,1,1,0,0,0)" }, g);
      pole(q, "M-4,0 L38,0", "#b9874e", 3.2, 1.9);
      const h = el("g", { transform: "translate(36.2,0) scale(1,0.84) translate(-36.2,0)" }, q);
      el("path", { d: "M32.4,-2.8 L32.6,-5.6 C31.6,-8 30,-10.4 28.4,-12.6 C33,-14.6 39.4,-14.6 44,-12.6 C42.4,-10.4 40.8,-8 39.8,-5.6 L40,-2.8 L40,2.8 L37.6,7.8 L34.8,7.8 L32.4,2.8 Z", fill: "#c8102e", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, h);
      el("path", { d: "M29.4,-11.8 C33.6,-13.4 38.8,-13.4 43,-11.8", fill: "none", stroke: "#e4e8ea", "stroke-width": 1.1, "stroke-linecap": "round" }, h);
      el("path", { d: "M32.4,-2.8 L40,-2.8 M32.4,2.8 L40,2.8", fill: "none", stroke: "#8e1020", "stroke-width": 0.7 }, h);
      return;
    }
    pole(g, "M-4,0 L38,0", "#b9874e", 3.2, 1.9);
    el("path", { d: "M32.4,-2.8 L32.6,-5.6 C31.6,-8 30,-10.4 28.4,-12.6 C33,-14.6 39.4,-14.6 44,-12.6 C42.4,-10.4 40.8,-8 39.8,-5.6 L40,-2.8 L40,2.8 L37.6,7.8 L34.8,7.8 L32.4,2.8 Z", fill: "#c8102e", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    el("path", { d: "M29.4,-11.8 C33.6,-13.4 38.8,-13.4 43,-11.8", fill: "none", stroke: "#e4e8ea", "stroke-width": 1.1, "stroke-linecap": "round" }, g);
    el("path", { d: "M32.4,-2.8 L40,-2.8 M32.4,2.8 L40,2.8", fill: "none", stroke: "#8e1020", "stroke-width": 0.7 }, g);
  };
  PROPS.spanner = (g) => {
    el("path", { d: "M-2,-1.4 L13.4,-1.5 C13.8,-3.6 16,-4.6 18.2,-4 L20.6,-2.4 L17.6,-1.2 L17.6,1.2 L20.6,2.4 L18.2,4 C16,4.6 13.8,3.6 13.4,1.5 L-2,1.4 Z", fill: "#aab2b8", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-6.6,0 a2.9,2.9 0 1,0 5.8,0 a2.9,2.9 0 1,0 -5.8,0 Z M-5,0 a1.3,1.3 0 1,0 2.6,0 a1.3,1.3 0 1,0 -2.6,0 Z", fill: "#aab2b8", stroke: INK, "stroke-width": 0.8, "fill-rule": "evenodd" }, g);
    el("path", { d: "M0,-0.5 L12.4,-0.6", stroke: "#e6eaed", "stroke-width": 0.6, "stroke-linecap": "round" }, g);
  };
  // H2-E028 (crane operator): steel_shackle — a heavy galvanised D-shackle (≈ 0.15–0.2 m), the screw pin across the fist (x 0),
  // the U-bow out past the knuckles to +x (tip ≈ 12.6 = the striking end). Free `prop` too (lies flat: rot 0 = bow to the right).
  // (The stage OBJECT `shackle` — a catwalk release shackle, set-pieces.md — is a different thing; this hand prop has its own name.)
  PROPS.steel_shackle = (g) => {
    const bow = "M0.4,-3.7 C7.6,-4.9 12.6,-3.9 12.6,0 C12.6,3.9 7.6,4.9 0.4,3.7";
    el("path", { d: bow, fill: "none", stroke: INK, "stroke-width": 3.6, "stroke-linecap": "round" }, g);
    el("path", { d: bow, fill: "none", stroke: "#8a9096", "stroke-width": 2.0, "stroke-linecap": "round" }, g);
    el("path", { d: "M3,-3.9 C8.4,-4.5 11.4,-3.4 11.6,-0.8", fill: "none", stroke: "#c3c8cc", "stroke-width": 0.6, "stroke-linecap": "round" }, g);
    for (const y of [-3.7, 3.7]) el("circle", { cx: 0.6, cy: y, r: 1.75, fill: "#8a9096", stroke: INK, "stroke-width": 0.75 }, g); // the bow's eyes
    el("rect", { x: -1.05, y: -5.2, width: 2.1, height: 10.6, rx: 0.8, fill: "#8a9096", stroke: INK, "stroke-width": 0.75 }, g); // screw pin
    el("circle", { cx: 0, cy: -5.6, r: 1.9, fill: "#8a9096", stroke: INK, "stroke-width": 0.75 }, g); // pin head (eye)
    el("circle", { cx: 0, cy: -5.6, r: 0.7, fill: "#3a3f44" }, g);
    el("path", { d: "M-1,4.1 L1,4.6 M-1,4.9 L1,5.4", stroke: "#4c5257", "stroke-width": 0.4 }, g); // thread
  };
  // H2-E028 v06 (the sling, his signature weapon from Day 3): sling_shackle — the steel_shackle on a short orange lifting sling,
  // gripped by its webbing eye: the band runs from the fist along +x (like a bar prop) and the shackle's pin sits at its end, the
  // bow pointing on (striking tip ≈ x 33 → strike `smear: { hand: 1, tip: 33 }`). `hang: true` (+ `upright: true` on the actor's
  // prop) = carried loose, the band hanging straight down from the fist with the shackle at the bottom. `len` = band length (19).
  PROPS.sling_shackle = (g, o) => {
    const L = (o && o.len) || 19, gg = el("g", { transform: o && o.hang ? "rotate(90)" : "" }, g);
    el("ellipse", { cx: 0.4, cy: 0, rx: 2.6, ry: 2.1, fill: "none", stroke: INK, "stroke-width": 2.6 }, gg); // the webbing eye round the fist
    el("ellipse", { cx: 0.4, cy: 0, rx: 2.6, ry: 2.1, fill: "none", stroke: (o && o.color) || "#e8742a", "stroke-width": 1.3 }, gg);
    const d = `M2.4,0 C${n2(L * 0.35)},-1.3 ${n2(L * 0.68)},1.3 ${n2(L)},0`;
    el("path", { d, fill: "none", stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round" }, gg);
    el("path", { d, fill: "none", stroke: (o && o.color) || "#e8742a", "stroke-width": 2.0, "stroke-linecap": "round" }, gg);
    PROPS.steel_shackle(el("g", { transform: `translate(${n2(L + 1.2)},0)` }, gg));
  };
  // Body `lifting_sling { color? (#e8742a) }`: the same sling worn across the body — an orange band from the far shoulder down to the
  // near hip, the steel shackle hanging at the hip. Hidden while the actor holds `sling_shackle` (it is in his hand then).
  BODY.lifting_sling = {
    over: true,
    make: (F, a, g) => {
      const s = { ink: el("path", { fill: "none", stroke: INK, "stroke-width": 3.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), col: el("path", { fill: "none", stroke: a.color || "#e8742a", "stroke-width": 1.9, "stroke-linecap": "round", "stroke-linejoin": "round" }, g) };
      const k = el("g", {}, g); PROPS.steel_shackle(k);
      return { s, k };
    },
    draw: (o, J, a, st, F) => {
      const held = F && F.prop && F.prop.type === "sling_shackle";
      if (held) { o.s.ink.setAttribute("d", ""); o.s.col.setAttribute("d", ""); o.k.setAttribute("opacity", 0); return; }
      o.k.setAttribute("opacity", 1);
      const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
      const s0 = add(J.neck, add(mul(perp, side ? -3.2 : 4.6), mul(u, -1.2)));
      const h0 = add(J.hip, add(mul(perp, side ? 4.2 : -6.2), mul(u, 1.6)));
      const m = add(lerpP(s0, h0, 0.5), mul(perp, side ? 1.2 : -1.4));
      const d = `M${P(s0)} Q${P(m)} ${P(h0)}`;
      o.s.ink.setAttribute("d", d); o.s.col.setAttribute("d", d);
      const ang = Math.atan2(-u[1], -u[0]) / D2R; // the shackle hangs down from the band's end
      o.k.setAttribute("transform", `translate(${P(h0)}) rotate(${n2(ang - 8)}) scale(0.9)`);
    },
  };
  // conductor's baton: a thin white stick pointing on along the forearm from a small cork grip
  PROPS.baton = (g) => { pole(g, "M0,0 L1.4,18", "#f6f4ee", 1.6, 0.85); el("ellipse", { cx: 0, cy: 0.6, rx: 1.15, ry: 2, fill: "#c9a46a", stroke: INK, "stroke-width": 0.6 }, g); };
  // long cello bow across the fist: dark stick, pale hair under it, black frog at the hand
  PROPS.cello_bow = (g) => {
    el("path", { d: "M-2,1.6 L33.6,1.5", fill: "none", stroke: "#efe9d6", "stroke-width": 0.75, "stroke-linecap": "round" }, g);
    pole(g, "M-4,0 C8,-0.9 22,-0.9 34,0 L34.4,1.8", "#5a3420", 1.7, 0.8);
    el("path", { d: "M-2.6,-0.4 L1.8,-0.4 L1.4,2.6 L-2.2,2.6 Z", fill: "#1c1c1c", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g);
  };
  // cello held upright by the neck (screen-up): scroll above the hand, body below, the endpin reaches the floor (carry arm 46)
  PROPS.cello = (g) => {
    el("path", { d: "M0,40 L0,46", stroke: INK, "stroke-width": 1.8, "stroke-linecap": "round" }, g);
    el("path", { d: "M0,40 L0,46", stroke: "#b8bfc5", "stroke-width": 0.8, "stroke-linecap": "round" }, g);
    el("path", { d: "M0,1.6 C5.4,1.6 9.6,3.4 9.8,8.6 C10,13.2 6.8,15.2 6.8,19.4 C6.8,23.4 12,25 12,31 C12,37.4 6.4,40.2 0,40.2 C-6.4,40.2 -12,37.4 -12,31 C-12,25 -6.8,23.4 -6.8,19.4 C-6.8,15.2 -10,13.2 -9.8,8.6 C-9.6,3.4 -5.4,1.6 0,1.6 Z", fill: "#a0582a", stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-7.8,6.4 C-8.2,10.2 -5.2,13 -5.4,17.4 M-10,27 C-10.2,31 -9,34.8 -6,37.2", fill: "none", stroke: "#cf8a4e", "stroke-width": 0.9, "stroke-linecap": "round" }, g);
    el("path", { d: "M-3.6,17 C-4.4,18.6 -4.4,22 -3.4,24.4 M3.6,17 C4.4,18.6 4.4,22 3.4,24.4", fill: "none", stroke: INK, "stroke-width": 0.7, "stroke-linecap": "round" }, g);
    el("path", { d: "M-1.3,-14 L1.3,-14 L1.3,3 L-1.3,3 Z", fill: "#7a4520", stroke: INK, "stroke-width": 0.7 }, g);
    el("path", { d: "M-1,-13 L1,-13 L1.9,22 L-1.9,22 Z", fill: "#1c1c1c", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1.8,29.6 L1.8,29.6 L1.1,37 L-1.1,37 Z", fill: "#1c1c1c", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-3.4,27.6 L3.4,27.6", stroke: "#e7d3a8", "stroke-width": 1.1, "stroke-linecap": "round" }, g);
    el("path", { d: "M-0.5,-12.6 L-0.9,29.2 M0.5,-12.6 L0.9,29.2", stroke: "#e9e4d0", "stroke-width": 0.3 }, g);
    el("path", { d: "M-2.6,-12.4 L2.6,-12.4 M-2.6,-10.2 L2.6,-10.2", stroke: INK, "stroke-width": 0.9, "stroke-linecap": "round" }, g);
    el("path", { d: "M-1.2,-14 C-2.6,-16 -1.6,-19.4 0.8,-19.2 C2.8,-19 3.2,-16.4 1.4,-15.8 C0.4,-15.6 0,-16.6 0.6,-17.2", fill: "#7a4520", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
  };
  // hard cello case carried by its side handle, hanging level below the hand (screen-up; wide end behind, neck end forward)
  PROPS.cello_case = (g) => {
    el("path", { d: "M-3,4.4 C-3,-1 3,-1 3,4.4", fill: "none", stroke: INK, "stroke-width": 1.4, "stroke-linecap": "round" }, g);
    el("path", { d: "M-37,13 C-37,6 -33,2.4 -25,2.4 C-17,2.4 -14,5 -8,5 C-2,5 0,4.2 6,4.6 C10,5 12,7.6 16,8.4 L30,8.8 C32.6,9 33,10.8 33,13 C33,15.2 32.6,17 30,17.2 L16,17.6 C12,18.4 10,21 6,21.4 C0,21.8 -2,21 -8,21 C-14,21 -17,23.6 -25,23.6 C-33,23.6 -37,20 -37,13 Z", fill: "#1f4a36", stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-33,9 C-31,5.6 -27,4.6 -22,4.8 M-4,7 L5,6.6", fill: "none", stroke: "#3d7258", "stroke-width": 0.9, "stroke-linecap": "round" }, g);
  };
  // boat-hook gaff (carried upright like the crook): wooden pole, steel hook at the top
  PROPS.gaff_hook = (g) => {
    pole(g, "M0,44 L0,-26", "#9a6a3a");
    pole(g, "M0,-25 L0,-31 C0,-39 9,-40 9.6,-32.4 C9.8,-29.8 8.2,-28.6 6.6,-29.4", "#b8bfc5", 2.8, 1.5);
    el("path", { d: "M0,-31 L0,-35.6", stroke: INK, "stroke-width": 1.6, "stroke-linecap": "round" }, g);
  };
  // underarm crutch (carried upright, foot on the floor, pad under the arm): two rails, hand grip at the hand, rubber tip
  PROPS.crutch = (g) => {
    pole(g, "M-4.4,-26 L0,22 L4.4,-26 M0,22 L0,43", "#b8bfc5", 2.4, 1.1);
    pole(g, "M-2.6,0 L2.6,0", "#2b2f33", 2.6, 1.4);
    el("path", { d: "M-6.4,-29 C-6.4,-30.6 6.4,-30.6 6.4,-29 L6.4,-26.6 C6.4,-25.4 -6.4,-25.4 -6.4,-26.6 Z", fill: "#2b2f33", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1.3,42 L1.3,42 L1.5,46 L-1.5,46 Z", fill: "#2b2f33", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
  };
  // lifebuoy ring hanging from the hand: orange with four white bands (the only allowed "pattern"), ≈ 38 across
  PROPS.lifebuoy = (g) => {
    el("circle", { cx: 0, cy: 19, r: 15.6, fill: "none", stroke: INK, "stroke-width": 8.8 }, g);
    el("circle", { cx: 0, cy: 19, r: 15.6, fill: "none", stroke: "#f2661c", "stroke-width": 6.6 }, g);
    el("circle", { cx: 0, cy: 19, r: 15.6, fill: "none", stroke: "#f6f4ee", "stroke-width": 6.6, "stroke-dasharray": "7.6 16.9", "stroke-dashoffset": -8.45 }, g);
    el("path", { d: "M-9.6,8.4 C-6.4,6 -2.6,5.4 1,5.8", fill: "none", stroke: "#ffb27a", "stroke-width": 1.1, "stroke-linecap": "round", opacity: 0.9 }, g);
  };
  // music stand (free prop on the floor; origin = the floor): tripod, pole, a tilted black desk with a blank pale sheet
  PROPS.music_stand = (g) => {
    pole(g, "M0,-12 L-9,0 M0,-12 L9,0 M0,-12 L1.6,0", "#1c1c1c", 2.6, 1.3);
    pole(g, "M0,-12 L0,-52", "#1c1c1c", 2.8, 1.5);
    el("path", { d: "M-10.6,-51 L10.6,-53.4 L9.4,-67.4 L-9.4,-64.6 Z", fill: "#262626", stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-8.4,-53.4 L8.4,-55.4 L7.6,-65.4 L-7.6,-63.2 Z", fill: "#f1ece0", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-6.6,-61.4 L6.4,-63.2 M-6.8,-58.8 L6.6,-60.6 M-7,-56.2 L6.8,-58", fill: "none", stroke: "#b8b2a4", "stroke-width": 0.45 }, g);
    el("path", { d: "M-11,-50.6 L11,-53", stroke: INK, "stroke-width": 1.8, "stroke-linecap": "round" }, g);
  };
  // hand-bearing compass held up: dark grip, round housing, cream dial, red north needle
  PROPS.compass = (g) => {
    el("rect", { x: -1.1, y: -2.2, width: 2.2, height: 3.4, rx: 0.6, fill: "#2b2f33", stroke: INK, "stroke-width": 0.6 }, g);
    el("circle", { cx: 0, cy: -5, r: 3.2, fill: "#2b2f33", stroke: INK, "stroke-width": 0.8 }, g);
    el("circle", { cx: 0, cy: -5, r: 2.2, fill: "#f3efe2" }, g);
    el("path", { d: "M0,-7 L0.75,-5 L-0.75,-5 Z", fill: "#c8322a" }, g);
    el("path", { d: "M0,-3 L0.75,-5 L-0.75,-5 Z", fill: "#7a7f86" }, g);
  };
  // champagne bottle held round the body (screen-up): dark green glass, gold foil over the neck
  PROPS.champagne = (g) => {
    el("path", { d: "M-2.6,6 L-2.6,-2.4 C-2.6,-4.4 -1.1,-5 -1.1,-6.6 L-1.1,-11 L1.1,-11 L1.1,-6.6 C1.1,-5 2.6,-4.4 2.6,-2.4 L2.6,6 C2.6,6.7 -2.6,6.7 -2.6,6 Z", fill: "#1f4a2a", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1.45,-6.2 L1.45,-6.2 L1.3,-11.4 C1.3,-12.1 -1.3,-12.1 -1.3,-11.4 Z", fill: "#d9b44a", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1.6,-1.6 L-1.6,4.8", stroke: "#5f8f6a", "stroke-width": 0.7, "stroke-linecap": "round" }, g);
  };
  // concert grand piano seen from the side (free prop; origin = the floor, keyboard at +x): black case ≈ 55 tall, lid up on its
  // stick showing the gold frame, three legs on casters, brass pedal lyre. Mirror it with the prop object's `flip: true`.
  PROPS.grand_piano = (g) => {
    const K = "#151515";
    pole(g, "M24,-36 L26,-4", "#2a2a2a", 3.4, 2); // far front leg
    el("path", { d: "M36,-55 L38.6,-82 L32,-84 Z", fill: K, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-54,-57 L-48,-61 L30,-62.4 L36,-57 Z", fill: "#c9a24a", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-52,-58 L-50,-74 C-30,-86 4,-92 30,-90 L40,-60 Z", fill: "#262626", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-6,-57 L-3,-84", stroke: INK, "stroke-width": 1.6, "stroke-linecap": "round" }, g);
    el("path", { d: "M-56,-55 L44,-55 L44,-38 L-50,-36 C-55,-36 -57,-40 -57,-45 Z", fill: K, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-52,-51 L40,-51", fill: "none", stroke: "#3a3a3a", "stroke-width": 1.1, "stroke-linecap": "round" }, g);
    el("path", { d: "M38,-44 L50,-44 L50,-38.6 L38,-38.6 Z", fill: K, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g);
    el("path", { d: "M38.6,-46.4 L50,-46.4 L50,-44 L38.6,-44 Z", fill: "#f6f4ee", stroke: INK, "stroke-width": 0.6 }, g);
    el("path", { d: "M41,-46.4 L41,-45 M43.4,-46.4 L43.4,-45 M46.6,-46.4 L46.6,-45", stroke: INK, "stroke-width": 0.9 }, g);
    el("path", { d: "M28,-37 L26.8,-8 M31,-37 L31.4,-8", fill: "none", stroke: "#b8913a", "stroke-width": 1.3 }, g);
    el("path", { d: "M25.6,-8 L33,-8", stroke: "#d9b44a", "stroke-width": 1.8, "stroke-linecap": "round" }, g);
    for (const x of [36, -46]) { pole(g, `M${x},-37 L${x + 0.6},-4.6`, K, 4.4, 2.8); el("circle", { cx: x + 0.6, cy: -2.4, r: 2.4, fill: "#8e959b", stroke: INK, "stroke-width": 0.9 }, g); }
    el("circle", { cx: 26, cy: -2.2, r: 2.2, fill: "#6f767c", stroke: INK, "stroke-width": 0.8 }, g);
    el("path", { d: "M-40,-74 C-20,-82 6,-86 24,-86", fill: "none", stroke: "#4a4a4a", "stroke-width": 1, "stroke-linecap": "round" }, g);
  };
  // wooden oar (carried upright like the crook: blade up, grip near the floor)
  PROPS.oar = (g) => {
    pole(g, "M0,40 L0,-16", "#c9a46a");
    pole(g, "M0,33 L0,40", "#6b4a2f", 3.3, 1.9);
    el("path", { d: "M-1.2,-14 C-4,-18 -4.4,-34 -3.4,-39 C-2,-41.4 2,-41.4 3.4,-39 C4.4,-34 4,-18 1.2,-14 Z", fill: "#c9a46a", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-1.6,-20 C-2.4,-26 -2.4,-32 -1.8,-37", fill: "none", stroke: "#e6cfa0", "stroke-width": 0.8, "stroke-linecap": "round" }, g);
  };

  // H2-E008 (graphic designer, quarry). Held in the fist along +x (follow the forearm): megaphone (mouth end forward),
  // fire_extinguisher and bar_stool (swung like clubs), rifle, crowbar = pry_bar. Upright (CARRY): candle, jug, the five
  // pictogram cards (card_water card_danger card_quiet card_come card_no: a white card, a thick black pictogram, no letters),
  // hard_hat_lamp (Oduya's orange helmet with its lamp, carried by the brim or lying on the floor as a free prop).
  PROPS.megaphone = (g) => {
    el("path", { d: "M-1.4,-1.6 L1.6,-1.6 L1.6,5.4 L-1.4,5.4 Z", fill: "#e4e6e2", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-3,-3.2 L4,-3.2 L14,-8.4 L14,6.2 L4,1.2 L-3,1.2 Z", fill: "#f4f4f0", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    el("path", { d: "M14,-8.4 C15.6,-6 15.6,3.8 14,6.2", fill: "#3b3f44", stroke: INK, "stroke-width": 0.9 }, g);
  };
  PROPS.fire_extinguisher = (g) => {
    el("path", { d: "M2,-3.4 L19,-3.4 C21.6,-3.4 22.6,-2 22.6,0 C22.6,2 21.6,3.4 19,3.4 L2,3.4 C0.6,3.4 0,2.4 0,0 C0,-2.4 0.6,-3.4 2,-3.4 Z", fill: "#c8102e", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    el("path", { d: "M0,-1.2 L-3.2,-1.6 L-3.2,1.6 L0,1.2 M-3.2,0 C-5.6,0.4 -6.6,3 -6,6", fill: "#2b2f33", stroke: INK, "stroke-width": 0.9, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
  };
  PROPS.bar_stool = (g) => {
    pole(g, "M-3,0 L26,0", "#9aa3aa", 2.6, 1.3);
    pole(g, "M10,0 L22,-6 M10,0 L22,6", "#9aa3aa", 2.2, 1.1);
    el("path", { d: "M26,-8 L29.6,-8 C31,-8 31.4,-6 31.4,0 C31.4,6 31,8 29.6,8 L26,8 Z", fill: "#2b2b2b", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
  };
  PROPS.rifle = (g) => {
    el("path", { d: "M-8,-1.2 L-2,-1.4 L4,-2 L30,-2 L30,0.4 L4,0.6 L1.6,3.2 L-1.2,3.2 L0.2,0.8 L-8,1.8 C-9.6,1.8 -9.6,-1.2 -8,-1.2 Z", fill: "#3a2e24", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M8,-2 L28,-2", stroke: "#1c1c1c", "stroke-width": 1.4 }, g);
  };
  PROPS.candle = (g) => {
    el("rect", { x: -0.9, y: -5, width: 1.8, height: 6.4, fill: "#f2a6c2", stroke: INK, "stroke-width": 0.5 }, g);
    el("path", { d: "M0,-5.4 C-1.2,-6.8 -0.6,-8.6 0,-9.4 C0.6,-8.6 1.2,-6.8 0,-5.4 Z", fill: "#ffd25a", stroke: "#e08a1e", "stroke-width": 0.4 }, g);
  };
  // rev 3 (H2-E014, owner 2026-10-26: pours must tip the container): held by the handle at the hand, the body forward of it,
  // the lip at the front top (spout point ≈ (9.4, −2.8), stage.js POUR) — a pour tilts it forward about the hand
  PROPS.jug = (g) => {
    el("path", { d: "M1.2,-1.6 L7.6,-1.6 L9.6,-2.9 L8.6,-0.9 L8.4,8 C8.4,9.2 1.6,9.2 1.6,8 Z", fill: "#cfe8f2", "fill-opacity": 0.92, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M2,4.2 L8.2,4.2 L8.2,8 C8.2,8.8 2,8.8 2,8 Z", fill: "#9fd2e8", "fill-opacity": 0.85 }, g);
    el("path", { d: "M1.4,0.2 C-1.6,0.2 -1.8,5.2 1.5,5.2", fill: "none", stroke: INK, "stroke-width": 2 }, g);
    el("path", { d: "M1.4,0.2 C-1.6,0.2 -1.8,5.2 1.5,5.2", fill: "none", stroke: "#e2f0f6", "stroke-width": 0.9 }, g);
    el("path", { d: "M2.8,0.4 L2.8,7.2", stroke: "#ffffff", "stroke-width": 0.6, "stroke-linecap": "round", opacity: 0.8 }, g);
  };
  // a round tea pot held by its handle at the hand: lid with a knob, a spout rising forward (spout tip ≈ (11.4, −4.6))
  PROPS.teapot = (g, o) => {
    const c = (o && o.color) || "#f2efe6";
    el("path", { d: "M7.4,3.2 C9.6,2.4 10.4,-1.6 11.6,-4.4 L12.2,-4 C11.6,-1 11,3.6 7.8,6.2 Z", fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M1.6,1.4 C0.2,4.6 0.8,8.2 3,9.2 C4.8,9.8 6.8,9.8 8.4,9.2 C10.6,8.2 11,4.4 9.6,1.4 C8.2,-0.6 3,-0.6 1.6,1.4 Z", fill: c, stroke: INK, "stroke-width": 0.85, "stroke-linejoin": "round" }, g);
    el("path", { d: "M2.6,0.6 C4,-0.6 7.2,-0.6 8.6,0.6", fill: "none", stroke: INK, "stroke-width": 0.7 }, g);
    el("path", { d: "M4.4,-0.2 C4.4,-1.4 6.8,-1.4 6.8,-0.2 Z M5.2,-1.2 C5.2,-2 6,-2 6,-1.2", fill: c, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
    el("path", { d: "M1.6,2 C-1.6,1.6 -1.8,7 1.4,6.6", fill: "none", stroke: INK, "stroke-width": 2 }, g);
    el("path", { d: "M1.6,2 C-1.6,1.6 -1.8,7 1.4,6.6", fill: "none", stroke: c, "stroke-width": 0.9 }, g);
    el("path", { d: "M1.4,5 C3.6,5.8 7.6,5.8 9.8,5", fill: "none", stroke: "#3f7fa8", "stroke-width": 0.7 }, g);
    el("path", { d: "M2.8,2.6 C2.4,4 2.4,6 2.9,7.2", fill: "none", stroke: "#ffffff", "stroke-width": 0.6, "stroke-linecap": "round", opacity: 0.85 }, g);
  };
  const card = (g, icon) => {
    el("path", { d: "M-6,-14 L6,-14 L6,-1 L-6,-1 Z", fill: "#fbfaf4", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: icon, fill: "none", stroke: INK, "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
  };
  PROPS.card_water = (g) => card(g, "M0,-12 C-2.6,-8.4 -3.4,-6.8 -3.4,-5.6 C-3.4,-3.6 -1.8,-2.6 0,-2.6 C1.8,-2.6 3.4,-3.6 3.4,-5.6 C3.4,-6.8 2.6,-8.4 0,-12 Z");
  PROPS.card_danger = (g) => card(g, "M0,-12.4 L4.8,-3 L-4.8,-3 Z M0,-9.6 L0,-6.4 M0,-4.6 L0,-4.4");
  PROPS.card_quiet = (g) => card(g, "M-3.4,-7.6 C-3.4,-11 3.4,-11 3.4,-7.6 C3.4,-4.6 -3.4,-4.6 -3.4,-7.6 Z M-4.6,-12.2 L4.6,-3");
  PROPS.card_come = (g) => card(g, "M-4,-7.6 L3.4,-7.6 M0.6,-10.6 L3.8,-7.6 L0.6,-4.6");
  PROPS.card_no = (g) => card(g, "M-4,-11.6 L4,-3.4 M4,-11.6 L-4,-3.4");
  PROPS.hard_hat_lamp = (g) => {
    el("path", { d: "M-10.2,4 C-10.6,-3.6 -5,-6.2 0.6,-6 C6.4,-5.8 10.6,-2.6 10.2,3 Z M-12.4,4.4 L10.2,3 L14.8,3.6 C14.6,4.8 12.6,5 10.6,4.8 L-12,5.8 C-12.9,5.6 -13,4.8 -12.4,4.4 Z", fill: "#f07d1a", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M6.4,-3.6 L10.4,-3.2 L10.6,0 L6.6,-0.2 Z", fill: "#fff2c0", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
  };

  // H2-E007 (paramedic, university campus, 2026-10-22). Headwear: mortarboard (graduates: square board + skull cap; `color`,
  // `tassel`), bonnet (the dean's soft black velvet Tudor bonnet). Body: chest_lamp (Wes's red bike lamp clipped to his fleece,
  // a small red glow; `color`). Props, upright (CARRY): roses (a bunch of yellow roses in a paper cone), kit_bag (big orange
  // paramedic bag hanging from the hand), tablecloth (a white cloth hanging / waved), crate (a plastic crate held in both hands),
  // oil_bottle, iv_bag (a fluid bag held up); along the forearm: mic_stand (the base forward, jabbed like a pole). Free props
  // on the floor (origin = the floor, facing right): stretcher (wheeled trolley stretcher), carry_chair (tracked evacuation
  // chair, handles at the back = left).
  HEADWEAR.mortarboard = {
    side: "M-10,-4.4 C-10.4,-10.6 -4,-12.6 1,-12.4 C6,-12.2 10.4,-10 10,-5 Z M-15.4,-12.2 L14.6,-14.4 L14.8,-12.6 L-15.2,-10.4 Z",
    front: "M-10.2,-4.6 C-10.4,-11 -5,-12.4 0,-12.4 C5,-12.4 10.4,-11 10.2,-4.6 Z M-16.6,-13.4 L0,-16.8 L16.6,-13.4 L0,-10.2 Z",
    back: "M-10.2,-4.2 C-10.4,-11 -5,-12.4 0,-12.4 C5,-12.4 10.4,-11 10.2,-4.2 Z M-16.6,-13.4 L0,-16.8 L16.6,-13.4 L0,-10.2 Z",
  };
  HEADWEAR.bonnet = {
    side: "M-12.4,-5.6 C-14,-11.4 -8,-15.6 1,-15.6 C9.4,-15.6 14.6,-11.8 13,-6.4 C6,-8.6 -6,-8.4 -12.4,-5.6 Z",
    front: "M-13.6,-6 C-14.8,-12.2 -7,-16.2 0,-16.2 C7,-16.2 14.8,-12.2 13.6,-6 C6,-8.4 -6,-8.4 -13.6,-6 Z",
    back: "M-13.6,-5.6 C-14.8,-12.2 -7,-16.2 0,-16.2 C7,-16.2 14.8,-12.2 13.6,-5.6 C6,-8 -6,-8 -13.6,-5.6 Z",
  };
  BODY.chest_lamp = {
    make: (F, a, g) => ({ halo: el("circle", { r: 7, fill: a.color || "#ff3b2f", opacity: 0.28 }, g), lamp: el("rect", { width: 3.2, height: 4.4, rx: 0.8, fill: a.color || "#ff3b2f", stroke: INK, "stroke-width": 0.8 }, g) }),
    draw: (o, J) => {
      const p = add(J.sh, [J.view === "side" ? 2.6 : 0.8, 6.4]), off = J.view === "back";
      o.lamp.setAttribute("opacity", off ? 0 : 1); o.halo.setAttribute("opacity", off ? 0 : 0.28);
      o.lamp.setAttribute("x", n2(p[0] - 1.6)); o.lamp.setAttribute("y", n2(p[1] - 2.2)); o.halo.setAttribute("cx", n2(p[0])); o.halo.setAttribute("cy", n2(p[1]));
    },
  };
  PROPS.roses = (g, o) => { // `color` = the flower heads (H2-E019: Mara's white lilies)
    el("path", { d: "M-1,0 L-3.4,-8 M0,0 L0,-9 M1,0 L3.4,-8", stroke: "#3f7a34", "stroke-width": 0.8, "stroke-linecap": "round" }, g);
    el("path", { d: "M-2.4,4.6 L-5.6,-6.4 L5.6,-6.4 L2.4,4.6 Z", fill: "#f4efe2", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    for (const [x, y] of [[-3.6, -9.4], [0, -11], [3.6, -9.4], [-1.8, -7.6], [1.8, -7.8]]) el("circle", { cx: x, cy: y, r: 2.1, fill: (o && o.color) || "#f2c81e", stroke: INK, "stroke-width": 0.7 }, g);
  };
  PROPS.kit_bag = (g) => {
    el("path", { d: "M-3,3 C-3,-1 3,-1 3,3", fill: "none", stroke: INK, "stroke-width": 1.2, "stroke-linecap": "round" }, g);
    el("path", { d: "M-9,3 L9,3 C10.6,3 11,4 11,6 L11,15 C11,16.4 10.4,17 9,17 L-9,17 C-10.4,17 -11,16.4 -11,15 L-11,6 C-11,4 -10.6,3 -9,3 Z", fill: "#f07d1a", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-11,8 L11,8", stroke: "#b8580e", "stroke-width": 0.9 }, g);
  };
  PROPS.tablecloth = (g) => {
    el("path", { d: "M-6,0 L8,-1 C9,6 7,14 9,22 C4,23.6 -2,22.6 -7,24 C-5.4,16 -7.4,8 -6,0 Z", fill: "#fbfaf4", stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
    el("path", { d: "M0,2 C1,8 -0.4,14 0.8,21", fill: "none", stroke: "#d6d1c4", "stroke-width": 0.6 }, g);
  };
  // crate { color? }: default the blue plastic crate; `color` (H2-E030 engine pass F) = any crate, e.g. wooden "#8a6a44" (slats
  // drawn in the colour × 0.7)
  const crateShade = (hex, k) => { const v = parseInt(String(hex).replace("#", ""), 16), c = (x) => Math.max(0, Math.min(255, Math.round(x * k))).toString(16).padStart(2, "0"); return `#${c((v >> 16) & 255)}${c((v >> 8) & 255)}${c(v & 255)}`; };
  PROPS.crate = (g, o) => {
    const c = o && o.color;
    el("path", { d: "M-9,-2 L9,-2 L9,10 L-9,10 Z", fill: c || "#3f6fa8", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-9,2 L9,2 M-3,-2 L-3,10 M3,-2 L3,10", stroke: c ? crateShade(c, 0.7) : "#2a4f7a", "stroke-width": 0.8 }, g);
  };
  PROPS.oil_bottle = (g) => {
    el("path", { d: "M-1.8,-1 L1.8,-1 L2,7.6 C2,8.6 -2,8.6 -2,7.6 Z M-0.8,-1 L-0.8,-3.4 L0.8,-3.4 L0.8,-1", fill: "#c9b43a", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
  };
  PROPS.iv_bag = (g) => {
    el("path", { d: "M-3.4,-12 L3.4,-12 L3.8,-2 C3.8,0 -3.8,0 -3.8,-2 Z", fill: "#e6f2f6", "fill-opacity": 0.95, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: "M0,0 C0,6 4,8 6,14", fill: "none", stroke: "#8fb3c4", "stroke-width": 0.7 }, g);
  };
  PROPS.mic_stand = (g) => {
    pole(g, "M-16,0 L30,0", "#1c1c1c", 2.6, 1.3);
    pole(g, "M30,0 L36,-7 M30,0 L36,7 M30,0 L37,0", "#1c1c1c", 2.2, 1.1);
    el("path", { d: "M-16,-1.6 L-21,-2.4 C-22.6,-2.4 -22.6,2.4 -21,2.4 L-16,1.6 Z", fill: "#2b2f33", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
  };
  PROPS.stretcher = (g) => {
    el("path", { d: "M-40,-30 L40,-30 L40,-24 L-40,-24 Z", fill: "#f4f4f0", stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g);
    el("path", { d: "M-42,-34 L-36,-34 L-36,-28 L-42,-28 Z", fill: "#2f8a3a", stroke: INK, "stroke-width": 0.8 }, g);
    pole(g, "M-30,-24 L-24,-6 M30,-24 L24,-6 M-30,-6 L30,-6", "#9aa3aa", 2.2, 1.1);
    for (const x of [-26, 26]) el("circle", { cx: x, cy: -3, r: 3, fill: "#2b2f33", stroke: INK, "stroke-width": 0.8 }, g);
  };
  PROPS.carry_chair = (g) => {
    pole(g, "M-8,-46 L-12,-4 M-8,-46 L-14,-50", "#9aa3aa", 2.4, 1.2);
    el("path", { d: "M-10,-26 L8,-26 L8,-22 L-10,-22 Z", fill: "#2f8a3a", stroke: INK, "stroke-width": 0.9 }, g);
    el("path", { d: "M-10,-26 L-8,-44 L-4,-44 L-6,-26 Z", fill: "#2f8a3a", stroke: INK, "stroke-width": 0.9 }, g);
    pole(g, "M6,-22 L10,-4 M-12,-4 L10,-4", "#9aa3aa", 2.2, 1.1);
    el("path", { d: "M-15,-6 L-6,-2 L-12,0 Z", fill: "#2b2f33", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    for (const x of [-12, 10]) el("circle", { cx: x, cy: -2.4, r: 2.4, fill: "#2b2f33", stroke: INK, "stroke-width": 0.8 }, g);
  };
