// Additive acting beats in local rig space. No root, leg or prop channels.
const key = (u, bend, turn, tip, chin, tilt = 0, lift = 0) => ({
  u, ease: "inOut", pose: {
    lowSpineRot: [bend * .45, turn * .38, tip * .55],
    upChestRot: [bend * .55, turn * .62, tip * .45],
    headRot: [chin, turn * .23, tilt],
    shL: [0, 0, lift], shR: [0, 0, -lift],
  },
});
const rest = u => key(u, 0, 0, 0, 0);
function beat(name, keys) {
  return { name, kind: "additive", mask: "upper", dur: 1, loop: false, keys: [rest(0), ...keys, rest(1)] };
}

export const ATTENTION_CLIPS = [
  ...[-1, 1].map(d => beat(d < 0 ? "listen_right" : "listen_left", [
    key(.09, -.13, .13*d, -.07*d, .18, -.09*d, .24),
    key(.27, .05, .54*d, .11*d, -.13, .21*d, .04),
    key(.67, .14, .46*d, .16*d, -.03, .27*d),
    key(.79, .09, .34*d, .09*d, -.12, .13*d),
  ])),
  beat("catch_breath", [
    key(.09, -.17, -.09, -.08, .28, -.09, .39),
    key(.28, .32, .16, .13, .22, .13, .17),
    key(.62, .24, .08, .11, -.08, .11, .06),
  ]),
  beat("sag_forward", [
    key(.23, .36, -.17, .18, .28, .14),
    key(.56, .47, -.09, .21, .31, .19),
    key(.64, .36, .06, .14, -.09, -.16),
    key(.83, .22, .19, .04, -.22, -.21),
  ]),
  beat("appeal", [
    key(.15, .29, -.18, .09, -.23, -.11, .13),
    key(.39, .11, .11, -.03, -.06, .09, .04),
    key(.54, .36, .14, -.08, -.19, .11, .18),
    key(.84, .18, -.16, .03, .03, -.06),
  ]),
];
