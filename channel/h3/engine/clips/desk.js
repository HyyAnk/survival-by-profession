import { SEATING } from "./seating.js";
import { HUMAN_STAND } from "./human.js";

const sit=SEATING[0].base;
function task(id,label,lean,pitch,dur,opts={}) {
  const base={...(opts.stand?HUMAN_STAND:sit),lowSpineRot:[lean*.6,0,0],
    upChestRot:[lean*.4,0,0],headRot:[pitch,0,0],...opts.pose};
  return {name:"desk_"+id,label,kind:opts.once?"oneshot":"pose",dur,base,
    desk:id,stand:opts.stand,contacts:{L:[[0,1]],R:[[0,1]]},hands:"flat",expr:opts.expr??"focused",
    support:{kind:opts.stand?"stand":"seat",height:opts.stand?0:.42,table:{height:.76,edge:opts.stand?.22:.31}},
    keys:[{u:0,pose:{headRot:base.headRot,upChestRot:base.upChestRot}},
      {u:.48,pose:{headRot:[pitch+.04,opts.scan??.06,0],upChestRot:[lean*.4+.028,0,0]}},
      ...(opts.once?[{u:1,pose:{headRot:base.headRot,upChestRot:base.upChestRot}}]:[])]};
}
const slide=(id,label)=>({...task(id,label,.45,-.14,1.65,{once:true}),desk:null,slide:id==="pull_in"?1:-1,
  support:{kind:"seat",height:.42}});
export const DESK = [
  task("palms","Đặt hai tay lên bàn",.31,.1,4),
  task("one_hand","Đặt một tay lên bàn",.28,.04,4.2),
  task("chin","Chống cằm suy nghĩ",.51,.26,5,{scan:-.24}),
  task("elbows","Tì khuỷu lên bàn",.66,.08,4.6),
  task("nap","Gục đầu trên bàn",1.48,.27,6.4,{expr:"blink"}),
  task("brace","Đứng chống tay lên bàn",.84,-.23,4.3,{stand:true}),
  task("read","Cúi đọc tài liệu",.51,.34,3.7,{scan:-.28}),
  task("write","Viết trên bàn",.49,.29,2.8),
  task("sign","Ký giấy",.42,.3,1.75,{once:true}),
  task("page","Lật trang",.47,.25,1.9,{once:true,scan:.25}),
  task("type","Gõ phím tại bàn",.29,.04,1.4),
  task("mouse","Di chuột",.24,.1,1.8),
  task("eat","Đưa thức ăn lên miệng",.4,.18,3.1),
  task("reach","Với tay qua bàn",.73,-.12,2.2,{once:true}),
  task("push","Đẩy đồ trên bàn",.6,.04,1.95,{once:true}),
  slide("pull_in","Kéo ghế sát bàn"),slide("push_out","Đẩy ghế ra"),
];
