/* H2 puppet rig — the channel's stick-figure engine (style v4.1, owner-approved look).
   Browser global: window.H2. No dependencies, deterministic (no clocks, no unseeded random).

   Units: every figure is 100 units tall; origin = the ground point under the hip; y points down.
   A figure always faces RIGHT internally; facing left is the same drawing mirrored (scale(-s, s)),
   so every hair / headwear / accessory path is authored once, for a right-facing head of radius 10.

   Views: "side" (the 3/4 profile used for almost everything), "front", "back".
   Pose:  { view, lean, sway, ht, bob, hipX, rot, pivot, lift, legs:[leg, leg], arms:[arm, arm] }
          leg = { a, k } (angle from straight down, + = forward / outward; knee bend) or { ik:[x,y] }
          arm = { a, e } (upper-arm angle; elbow bend forward)                          or { ik:[x,y] }
   Face:  { eyes, gaze:[dx,dy], mouth, talk (0..1 open), sweat, tear, zz }  — see H2.EXPR */
(function () {