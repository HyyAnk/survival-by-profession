import { action } from "./loot-pose.js";

export const POCKETS = {
  front: ["túi quần trước",[-.143,.82,.129],.1],
  rear: ["túi quần sau",[-.139,.847,-.139],.1],
  cargo: ["túi hộp",[-.226,.674,.036],.24],
  jacket: ["túi áo khoác",[-.173,.99,.152],.18],
  chest: ["túi ngực",[-.103,1.265,.154],.09],
  sling: ["túi đeo chéo",[-.222,.936,.187],.32],
};
function pocket([slot,[label,[x,y,z]]], draw) {
  const contact = { R:[x,y+.05,z], turn:z < 0 ? .32 : -.13, look:.27, roll:-.06 };
  const lift = {...contact,R:[x-.048,y+.167,z+.04]};
  const carry = {R:[-.145,1.1,.295],look:.15};
  const poses = [carry,lift,contact,contact,lift,null];
  const u = draw ? .44 : .56;
  if (draw) poses.reverse();
  return action("pocket_"+(draw?"draw_":"stow_")+slot,(draw?"Lấy từ ":"Cất vào ")+label,1.18,
    poses.map((p,i)=>[[0,.27,.44,.56,.77,1][i],p]), {
      [draw?"grab":"release"]:{u,hand:"R"},
      hands:[[0,{R:draw?"open":"grip"}],[u,{R:draw?"grip":"open"}]],
    });
}

const hold = {L:[.166,1.068,.3],look:.28,lean:.18};
const high = {L:[.182,1.344,.097],R:[-.174,1.349,.085],look:.16};
const side = {L:[.374,1.138,.094],R:[-.122,1.215,.201],turn:.32,gaze:.28};
const down = {height:.473,lean:.93,look:-.17,L:[.164,.398,.42]};
function zip(open, ground) {
  const p = ground ? down : hold;
  const y = ground ? .421 : 1.085, z = ground ? .405 : .32;
  const sign = open ? 1 : -1;
  const pull = x => ({ ...p, L:[x,y,z], R:ground ? [-.22,.52,.28] : [-.233,1.176,.248] });
  return action("pack_"+(open?"open":"close")+(ground?"_floor":""), (open?"Mở":"Đóng")+" khóa ba lô"+(ground?" dưới đất":""),1.4,
    [[0,p],[.23,pull(.13*sign)],[.5,pull(0)],[.76,pull(-.13*sign)],[1,p]],
    {hands:[[0,"open"],[.23,{L:"pinch",R:"grip"}],[.77,"open"]]});
}
function access(type, ground) {
  const p = ground ? down : hold;
  const draw = type === "draw", big = type === "large", y = ground ? .4 : 1.04, z = ground ? .41 : .335;
  const reach = {...p,R:[0,y-.04,z],...(big ? {L:[.093,y,z]} : {})};
  const up = {...p,R:[-.082,y+.17,z-.02]};
  const poses = [{R:[-.127,1.17,.32]},up,reach,reach,up,null];
  if (draw) poses.reverse();
  return action("pack_"+type+(ground?"_floor":""),(draw?"Lấy đồ từ ba lô":big?"Cất món lớn vào ba lô":"Cất món nhỏ vào ba lô")+(ground?" dưới đất":""),
    ground ? 2.35 : big ? 1.93 : 1.58,poses.map((p,i)=>[[0,.29,.46,.56,.76,1][i],p]),
    {[draw?"grab":"release"]:{u:draw ? .46 : .56,hand:"R"},hands:[[0,draw?"open":"grip"],[draw ? .46 : .56,draw?"grip":"open"]]});
}
export const STORAGE_CLIPS = [
  ...Object.entries(POCKETS).flatMap(e=>[pocket(e,false),pocket(e,true)]),
  action("pack_slip","Tháo một quai ba lô",1.1,[[0],[.34,high],[.73,{...side,roll:.14}],[1,side]]),
  action("pack_front","Xoay ba lô ra trước",1.2,[[0,side],[.45,{...side,L:[.31,1.103,.308]}],[1,hold]]),
  action("pack_lower","Đặt ba lô xuống sàn",1.78,[[0,hold],[.51,down],[.72,down],[1]]),
  action("pack_lift","Nhấc ba lô lên",1.76,[[0],[.33,down],[.53,down],[1,hold]]),
  action("pack_hold","Giữ miệng ba lô",1.1,[[0,hold],[.48,{...hold,R:[-.151,1.06,.326]}],[1,hold]]),
  action("pack_sort","Sắp lại đồ trong ba lô",1.74,[[0,hold],[.3,{...hold,R:[-.078,1.02,.3]}],
    [.52,{...hold,R:[.079,1.012,.32]}],[.73,{...hold,R:[-.04,1.12,.299]}],[1,hold]]),
  action("pack_wear","Đeo lại ba lô",1.95,[[0,hold],[.38,side],[.72,high],[1]]),
  action("pack_tighten","Chỉnh quai ba lô",1.25,[[0],[.27,high],[.62,{L:[.14,1.185,.135],R:[-.15,1.18,.13]}],[1]]),
  ...[true,false].flatMap(ground=>[zip(true,ground),zip(false,ground), ...["small","large","draw"].map(type=>access(type,ground))]),
];
