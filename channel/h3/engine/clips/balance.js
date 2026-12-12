// Short, non-looping offsets applied before the contact solver. The legs keep
// the original floor constraints and the hands still use the scene's targets.
const key = (u, pitch = 0, yaw = 0, roll = 0, chin = 0, turn = 0) => ({
  u, ease: "inOut", pose: {
    lowSpineRot: [pitch * .46, yaw * .37, roll * .56],
    upChestRot: [pitch * .54, yaw * .63, roll * .44],
    headRot: [chin, turn, -roll * .44],
  },
});
const accent = (name, label, ...keys) => ({
  name, label, kind: "additive", mask: "torso", loop: false, dur: 1,
  keys: [key(0), ...keys, key(1)],
});

export const BALANCE_CLIPS = [
  accent("weight_give", "Chao người rồi lấy lại thăng bằng",
    key(.13, -.11, -.12, -.08, .14),
    key(.38, -.02, .23, .21, -.08, -.19),
    key(.63, .17, .18, .14, -.18, -.16),
    key(.87, .09, -.05, -.03, .04)),
  accent("weight_follow", "Vai trễ theo chuyển động",
    key(.19, .12, .1, .09, -.11),
    key(.41, .04, -.19, -.18, .14, .08),
    key(.74, -.06, -.24, -.14, .08, .11)),
  accent("floor_settle", "Dội nhẹ rồi nằm lại",
    key(.11, .16, .08, .02, .22, -.12),
    key(.27, .035, -.06, -.025, .04, -.2),
    key(.53, .08, -.13, .02, .085, -.22)),
  accent("floor_recover", "Gắng nhấc vai rồi buông xuống",
    key(.26, .19, .12, -.08, .17, -.24),
    key(.52, .39, .27, -.18, .19, -.5),
    key(.67, .34, .18, -.17, .08, -.35),
    key(.88, .1, -.08, .04, .16, -.12)),
  accent("hesitate", "Khựng lại trước khi đáp",
    key(.12, -.085, -.05, .02, .08, .19),
    key(.42, -.055, -.12, .06, .14, .35),
    key(.7, .1, .08, -.06, -.08, -.15)),
];
