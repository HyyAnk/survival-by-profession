import { action } from "./loot-pose.js";
import { SURVIVAL_SEARCH_CLIPS } from "./survival-search.js";

function reach(name, label, y, z, brace) {
  const bend = Math.max(0, 1.16-y);
  const stance = { height: .858 - .43*bend, lean: .19 + .72*bend, look: (1.24-y)*.55 };
  const grip = { ...stance, turn: -.12, L: brace, R: [-.06, y, z] };
  return action(name, label, 1.65, [
    [0], [.2, {...stance, L: brace, R: [-.24, y+.09, z*.5]}],
    [.44, grip], [.5, grip], [.68, {...grip, R:[-.117, Math.min(y+.12,1.295), Math.max(.335,z*.7)]}],
    [1, {R:[-.11,1.13,.32], look:.23}],
  ], { grab: { u:.46, hand:"R" }, hands:[[0,"open"],[.46,{R:"grip",L:"open"}]] });
}
function close(name, label, original, dur) {
  const c = SURVIVAL_SEARCH_CLIPS.find(c => c.name === original);
  return { name, label, dur, kind:"oneshot", base:c.base,
    root:[...c.root].reverse().map(k=>({u:1-k.u, x:0, z:k.z-c.root.at(-1).z})).concat({u:1,x:0,z:-c.root.at(-1).z}),
    contacts:Object.fromEntries(Object.entries(c.contacts).map(([side,ranges])=>
      [side,ranges.map(([a,b])=>[1-b,1-a]).reverse()])), expr:"focused",
    keys: c.keys.slice().reverse().map(k => ({ ...k, u:1-k.u, ease:"inOut" })),
    grab:{u:1-c.release.u,hand:c.release.hand}, release:{u:1-c.grab.u,hand:c.grab.hand},
    hands:[[0,"open"],[1-c.release.u,"grip"],[1-c.grab.u,"open"]] };
}

export const CONTAINER_CLIPS = [
  reach("take_drawer", "Lấy đồ trong ngăn kéo", 1.29, .344, [.28,1.14,.27]),
  reach("take_low", "Lấy đồ ngăn dưới", .66, .46, [.25,.88,.33]),
  reach("take_high", "Với lấy đồ ngăn trên", 1.62, .45, [.28,1.22,.38]),
  reach("take_braced", "Giữ cửa và lấy đồ", 1.17, .51, [.43,1.09,.31]),
  reach("take_next", "Lấy tiếp món bên cạnh", 1.1, .41, [.19,1.03,.24]),
  action("cabinet_look","Cúi nhìn vào tủ",1.25,[[0],[.32,{lean:.46,look:.32,gaze:.33}],
    [.73,{lean:.47,look:.15,gaze:-.35}],[1,{lean:.2}]]),
  action("drawer_sweep","Gạt đồ sang hai bên",1.55,[[0],[.25,{lean:.36,R:[.063,1.29,.465]}],
    [.48,{lean:.4,R:[-.24,1.32,.36],L:[.082,1.285,.465]}],[.77,{lean:.38,L:[.24,1.27,.448]}],[1]]),
  action("drawer_crouch","Ngồi xổm lục ngăn thấp",2.1,[[0],[.3,{height:.55,lean:.65,L:[.19,.66,.39]}],
    [.51,{height:.52,lean:.67,R:[.04,.6,.42]}],[.73,{height:.54,lean:.61,R:[-.24,.64,.38]}],[1]]),
  action("container_empty","Tìm trong ngăn trống",1.8,[[0],[.28,{lean:.44,look:.39,gaze:.31}],
    [.62,{lean:.47,look:.35,gaze:-.33,R:[-.13,1.11,.41]}],[.82,{lean:.2,look:.31}],[1]]),
  close("cabinet_close_soft","Khép cửa tủ nhẹ", "open_cabinet",2.35),
  close("cabinet_close_fast","Đóng tủ vội", "open_cabinet",1.18),
];
