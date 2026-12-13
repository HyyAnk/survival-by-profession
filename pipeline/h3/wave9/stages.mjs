import { SEATING } from "../../../channel/h3/engine/clips/seating.js";
import { GROUND_REST } from "../../../channel/h3/engine/clips/ground-rest.js";
import { DESK } from "../../../channel/h3/engine/clips/desk.js";
import { RECLINING } from "../../../channel/h3/engine/clips/reclining.js";
import { POSTURE_TRANSITIONS } from "../../../channel/h3/engine/clips/posture-transitions.js";
import { REST_DETAILS } from "../../../channel/h3/engine/clips/rest-details.js";
import { checkSupport } from "../../../channel/h3/engine/motion-support.js";
import { dimsForRig } from "../../../channel/h3/engine/motion-ik.js";

export const groups=[
  ["seating","Ghế và sofa",SEATING],["rest","Nằm nghỉ",RECLINING],
  ["transitions","Chuyển tư thế",POSTURE_TRANSITIONS],["desk","Làm việc tại bàn",DESK],
  ["terrain","Địa hình",GROUND_REST],["daily","Cử động khi nghỉ",REST_DETAILS],
];
export const box=(pos,size,color)=>({type:"wall_box",pos,size,color});
export const camera=(t0,t1,pos0,look0,pos1=pos0,look1=look0)=>({t0,t1,pos0,look0,pos1,look1,fov:38,ease:"linear"});
export const person=(segs,x=0,z=0,extra={})=>({motion:{start:{pos:[x,z],yaw:0},segs,...extra}});
export function table(x,h,edge,z=0) {
  return [box([x,h-.021,z+edge+.36],[1.28,.042,.72],"#b4875d"),
    ...[-.55,.55].flatMap(dx=>[.06,.66].map(dz=>box([x+dx,h/2-.02,z+edge+dz],[.055,h-.04,.055],"#364959")))];
}
export function bed(x,h,z=0) {
  return [box([x,(h-.13)/2,z],[1.32,h-.13,2.22],"#365062"),
    box([x,h-.065,z],[1.39,.13,2.27],"#d7e3de"),box([x,h*.63,z-1.16],[1.44,h*1.26,.065],"#334b57")];
}
export function stage(title,duration,actors,prefabs,cameras,height=1) {
  const colors=["#c55936","#1c7879","#e5a645","#5e677e"];
  const cast=Object.fromEntries(Object.keys(actors).map((id,i)=>[id,{height,expr:"calm",jacket:colors[i%4],
    trousers:"#293941",shoes:"#253035",hair:i%2?"bob":"crop",hairColor:"#3c2b24"}]));
  return {cast:{rig:"d",actors:cast},scene:{title,duration,actors,camera:{fov:38,shots:cameras},audio:{},contacts:[],shots:[]},
    world:{name:title,background:"#b9cdd1",outline:.48,fx:{},
      textures:{floorConcrete:{file:"common/floor_concrete.jpg",repeatX:2,repeatY:2}},
      prefabs:[{type:"floor_plane",pos:[0,-.003,0],size:[44,46],tex:"floorConcrete",repeat:[9,9],color:"#859697"},
        box([0,2.6,-3.15],[44,5.2,.16],"#a6bfc0"),box([0,.47,-3.02],[43,.94,.07],"#52757e"),
        box([0,.97,-3.01],[42,.045,.09],"#e9c898"),...prefabs],
      lights:[{type:"hemisphere",sky:"#e4f1ff",ground:"#c7b6a0",intensity:1.42},
        {type:"directional",id:"sun",pos:[4,8,5],target:[0,0,0],color:"#fff0d5",intensity:2.16,castShadow:true,
          shadowSize:2048,bounds:[-8,8,8,-8],far:36}]}};
}

export function preview(query) {
  const [id,seat,desk,slope,height,angle]=query.split(",");
  const [h,top,grade,scale,view]=[seat,desk,slope,height,angle].map(Number);
  const clip=groups.flatMap(g=>g[2]).find(c=>c.name===id);
  if(!clip||![h,top,grade,scale,view].every(Number.isFinite)||h<18||h>80||top<55||top>115||
    Math.abs(grade)>30||scale<85||scale>115||Math.abs(view)>180) throw Error("Thông số ngoài phạm vi");
  const spec={t0:0,clip:id},extra={},prefabs=[];
  const s={...clip.support};
  if(clip.kind==="additive") {
    spec.clip="sit_upright";s.kind="seat";
    extra.add=[{t0:0,t1:8,clip:id}];
  }
  if(s.kind==="seat"){
    s.at=[0,h/100,0];
    if (clip.name==="ground_step" || clip.name==="ground_curb")
      prefabs.push(box([0,h/200,-.2],[1.9,h/100,.82],"#8b9696"));
    else if (clip.name==="sit_sofa_sink") {
      prefabs.push(box([0,h/200-.02,0],[1.22,h/100-.04,.66],"#396577"),
        box([0,h/100+.18,-.32],[1.18,.56,.105],"#527984"));
    } else if (clip.name==="sit_stool" || clip.name==="sit_high_stool") {
      prefabs.push(box([0,h/100-.025,0],[.5,.05,.5],"#9b7246"),box([0,h/200-.025,0],[.08,h/100-.05,.08],"#364959"),
        box([0,.02,0],[.43,.04,.43],"#364959"));
    } else prefabs.push({type:"chair",id:"seat",pos:[0,0,0],seatH:h/100});
    if (clip.slide) s.chair="seat";
    if (clip.seat?.arms) for(const x of [-.27,.27]) prefabs.push(box([x,h/100+.2,.05],[.06,.04,.41],"#826341"));
  } else if(s.kind==="bed") {
    s.at=[0,h/100,0];prefabs.push(...bed(0,h/100));
  } else if(s.kind==="ground" && grade) {
    prefabs.push({type:"ramp",from:[0,.55-grade*.016,-1.6],run:3.2,rise:grade*.032,width:3.3});
  }
  if(clip.desk) {
    s.table={...s.table,height:top/100};
    prefabs.push(...table(0,s.table.height,s.table.edge));
  }
  if (id==="ground_tree") {
    s.back=.224;
    prefabs.push(box([0,1.2,-.96],[.48,2.4,.33],"#765942"));
  }
  if (id==="ground_under_table") prefabs.push(...table(0,.82,-.9));
  spec.support=s;
  checkSupport(s,clip,dimsForRig("d",{height:scale/100}));
  const a=view*Math.PI/180;
  const data=stage(clip.label,8,{you:person([spec],0,s.kind==="seat"?.4:0,extra)},prefabs,
    [camera(0,8,[3.65*Math.sin(a),1.94,3.65*Math.cos(a)],[0,.78,.03])],scale/100);
  // Move the studio wall out of the orbit so the rear view remains clear.
  for (const panel of data.world.prefabs.slice(1,4)) panel.pos[2]-=2;
  return data;
}
