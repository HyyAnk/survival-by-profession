import { groups, stage, bed, table, camera, person, box } from "./stages.mjs";

const chair=(x,seatH=.42,id)=>({type:"chair",pos:[x,0,0],width:.5,depth:.46,seatH,id,color:"#8f6242"});
const hold=(clip,support,mood)=>({t0:0,clip,support,mood});
const mount=(x,h)=>({kind:"seat",at:[x,h,0]});
const wide=(duration,y=.76)=>[camera(0,duration,[2.65,1.88,4.92],[0,y,0],[1.76,1.68,4.65],[0,y,0])];
const mattress={kind:"bed",at:[0,.5,0],depth:2.16};
const builds={
  seating:()=>[7,{
    you:person([hold("seat_lower",mount(-1.36,.42)),{t0:1.67,clip:"sit_upright",support:mount(-1.36,.42)},
      {t0:3.27,clip:"sit_lean_forward",support:mount(-1.36,.42),fade:.65},{t0:4.58,clip:"seat_rise",support:mount(-1.36,.42),fade:.43}],-1.36,.4),
    ally:person([hold("sit_sofa_sink",mount(0,.38),"relaxed")],0,.4),
    visitor:person([hold("sit_high_stool",{...mount(1.4,.75),footrest:.33},"alert")],1.4,.4)},
    [chair(-1.36),box([0,.16,0],[1.18,.32,.74],"#3f6570"),box([0,.33,0],[1.13,.05,.68],"#51858a"),
      box([0,.53,-.32],[1.2,.69,.15],"#426c79"),...[-.57,.57].map(x=>box([x,.39,0],[.14,.39,.7],"#426c79")),
      box([1.4,.72,0],[.51,.06,.5],"#ac7742"),box([1.4,.35,0],[.07,.7,.07],"#39444b"),
      box([1.4,.025,0],[.48,.05,.48],"#303d46"),box([1.4,.31,.4],[.44,.04,.14],"#45545f"),
      box([1.4,.31,.165],[.04,.016,.33],"#45545f")],wide(7,.92)],
  rest:()=>[8,{
    you:person([hold("lie_supine",mattress),{t0:1,clip:"roll_left",support:mattress},
      {t0:2.67,clip:"lie_left",support:mattress},{t0:3.6,clip:"left_to_prone",support:mattress},
      {t0:5.55,clip:"prop_elbows",support:mattress},{t0:6.8,clip:"lie_prone_elbows",support:mattress}])},
    bed(0,.5),[camera(0,8,[3.3,2.43,1.2],[0,.64,0],[3.15,1.88,-1.54],[0,.66,-.15])]],
  transitions:()=>[8,{you:person([hold("bed_recline",mattress),{t0:3.05,clip:"lie_supine",support:mattress},
    {t0:4.15,clip:"bed_rise",support:mattress}])},bed(0,.5),
    [camera(0,8,[3.92,1.84,2.25],[0,.8,.25],[3.92,1.59,1.5],[0,.8,.25])]],
  desk:()=>[8,{you:person([hold("desk_pull_in",{...mount(0,.42),chair:"chair",travel:.18}),
    ...["desk_type","desk_mouse","desk_type"].map((clip,i)=>({t0:1.66+i*1.88,clip,fade:.3,
      support:{kind:"seat",at:[0,.42,.18],table:{height:.76,edge:.31}}}))],0,.4)},
    [chair(0,.42,"chair"),...table(0,.76,.49),box([.04,.772,.66],[.37,.023,.14],"#344957"),
      box([-.23,.775,.67],[.075,.03,.099],"#273944"),box([0,.78,.96],[.25,.04,.17],"#344957"),
      box([0,.86,.96],[.06,.13,.08],"#344957"),box([0,1.12,.96],[.62,.39,.045],"#304250")],
    [camera(0,4.25,[2.36,1.64,-1.53],[0,.91,.51],[2.15,1.6,-1.4],[0,.9,.51]),
      camera(4.25,8,[2.36,1.48,.76],[0,.92,.37])]],
  terrain:()=>[7,{you:person([hold("ground_slope",undefined,"relaxed")],-1.38,.27),
    ally:person([hold("ground_cross",undefined,"cold")],.15,.51),
    visitor:person([hold("ground_step",mount(1.43,.34))],1.43,.4)},
    [{type:"ramp",from:[-1.38,.68,-1.75],width:1.36,run:3.6,rise:-.63},
      box([1.43,.17,-.21],[1.13,.34,.82],"#7b827e"),box([1.43,.34,-.92],[1.08,.68,.6],"#808481")],wide(7,.55)],
  daily:()=>[8,{you:person([hold("sit_relaxed",mount(-.8,.42))],-.8,.41,
    {add:[{t0:.15,t1:3.52,clip:"rest_scan",rate:1.5},{t0:3.55,t1:7.8,clip:"rest_stretch",rate:1.49}]}),
    ally:person([hold("sit_sleep",mount(.8,.42),"sleep"),{t0:4.1,clip:"sit_alert",support:mount(.8,.42),fade:.58}],
      .8,.41,{add:[{t0:4,t1:6.9,clip:"rest_startle"}]})},
    [chair(-.8),chair(.8)],[camera(0,8,[1.24,1.35,3.85],[0,.9,0],[-.24,1.32,3.62],[0,.86,0])]],
};
export function demo(id) {
  return stage(groups.find(g=>g[0]===id)[1],...builds[id]());
}
