import palette from "../../../../channel/atlas/kit/palette.json" with { type: "json" };
import { resolvePalette } from "../../../../channel/atlas/kit/kit.mjs";

export const meta = {
  id:"v_olympic_stadium", author:"codex-stadium", status:"review", version:1,
  types:["olympic_stadium"], sites:["BEL-olympic"],
  research:[
    "Bayfront is fictional. Measurements are set choices for the E047 source and its 1.83 m scale figure.",
    "The street entrance opens into a 50 × 20 m transfer apron with a team lane and a separate spectator queue.",
    "The 6 m team opening narrows into a double-height tunnel framing the ochre track and grass in the bowl.",
    "Turnstiles stand under the public wing, leaving an open equipment route down the middle.",
    "The call room has checking desks, kit bags and a waiting bench between the warm-up straight and the track.",
    "A dedicated outside warm-up straight has lane paint and alternating start markers.",
    "The public concourses rise above the call room on four levels with a separate stair at the east end.",
    "Concourse levels have a rail, paired benches, event strips and sheltered landings.",
    "A side exit and a separate field gate serve the apron. The top landing leads to the light gantry.",
    "A wall of empty rental stretchers and return slips sits beside the team benches.",
    "The arrivals board stands off the main aisle. A pair of water tanks serves the benches.",
    "Empty coach pitches are 4.2 m wide and 14 m deep. The cart route runs clear of the parked cars.",
  ],
};
const rooms=[], links=[], windows=[], verticalLinks=[];
export const marks={};
export const program={floors:4, storeyHeight:4, rooms, links, windows, verticalLinks,
  site:{buildings:[{id:"east",rect:[-10,20,30,32]}]}};
function room(id,rect,names,kind="grounds",floor=0) {
  const words=names.split("|");
  const r={id,rect,name:words[0],words,kind,floor,row:"back",furnish:false,components:[],marks:[],
    ...(kind==="grounds"?{outdoor:true}:{building:"east"})};
  rooms.push(r);
  return r;
}
function mark(r,id,x,z,description) {
  const [a,b,c,d]=r.rect;
  marks[id]=description;
  r.marks.push([id,"point",(x-a)/(c-a),(z-b)/(d-b),{description}]);
}
function door(id,a,b,at,width=1.9,wall) {
  const r=rooms.find(v=>v.id===a),[x,z,X,Z]=r.rect;
  const next=rooms.find(v=>v.id===b);
  const side=wall??(next.rect[0]===X?"right":next.rect[2]===x?"left":next.rect[1]===Z?"front":"back");
  links.push({id,between:[a,b],at,width,height:width>3?3.5:2.2,kind:width>3?"passage":"double",
    state:width>3?"open":"closed",...(wall?{wall}:{})});
  mark(r,"brace_"+id,side==="left"?x+.8:side==="right"?X-.8:at,
    side==="back"?z+.8:side==="front"?Z-.8:at,"Inside threshold and brace position at "+id);
}
const apron=room("apron",[-10,0,40,20],"team road|team entrance|coach park|bus bays|destination board|transfer apron");
const bowl=room("bowl",[-10,32,100,54],"bowl + track|athletics track|stadium field|infield|trackside|stands|olympic stadium");
const warm=room("warm",[100,23,144,43],"warm-up track|warm up track|practice straight|training lane|practice track|sprint lane");
room("passage",[-10,20,4,32],"team tunnel|team gate|tunnel mouth|players tunnel|field entrance|passage","hall");
const call=room("call",[4,20,14,32],"call room|assembly room|check in|marshal station|kit desk|athlete check","room");
door("vehicle_access","apron","outside",0,5,"back");
door("team_gate","passage","apron",0,6);
door("service_exit","passage","outside",23,2,"left");
door("field_gate","passage","bowl",0,6);
door("call_gate","call","passage",26);
door("warm_gate","warm","bowl",38,4);
door("sprint_exit","warm","outside",31,4,"right");
for(let i=0;i<4;i++) {
  const hall=room("ring"+i,[14,20,24,32],"concourse "+(i+1)+"|public hall|seat access|concourse|concessions|viewing deck","hall",i);
  room("core"+i,[24,20,30,32],"stairs "+i+"|staircase|stairwell|east stair|upper landing|roof access","stair_core",i);
  door("landing_"+i,hall.id,"core"+i,20.83,1.15);
  if(i) verticalLinks.push({id:"flight_"+i,kind:"stairs",between:["core"+(i-1),"core"+i]});
  if(i) {
    windows.push({id:"ring_glass_"+i,room:hall.id,wall:"front",at:19,w:6,h:1.9});
    mark(hall,"window_"+i,19,31,"Barricade point under the trackside window");
  }
  mark(hall,"seats_"+i,16,25,"Covered waiting bench at level "+i);
}
door("public_gate","ring0","apron",20.6,2.4);
door("turnstiles","ring0","bowl",19,2.4);
mark(apron,"bus_stop",9,11,"First empty pitch opposite the tunnel");
mark(apron,"water",12,17,"Water supply beside the rail");
mark(call,"kit_store",11,23,"Locker stash behind the call desk");
mark(call,"shelter",5,30,"Cover in the corner beyond the team door");
mark(bowl,"track_entry",0,34,"Runner exit at the edge of the track");
mark(warm,"start_line",103,37,"Warm-up start and service route");
mark(rooms.find(r=>r.id==="ring3"),"roof",22,26,"High ground at the light gantry stair");

const colors=resolvePalette(palette,"BEL",47);
function group(id,setFeature) {
  return {id,type:"dressing",cut:"keep",parts:[],colliders:[],...(setFeature?{setFeature}:{})};
}
function box(g,x,y,z,w,h,d,c,solid=false) {
  const p=[x,y,z],s=[w,h,d];
  g.parts.push({k:"box",id:g.id+"_"+g.parts.length,p,s,c:colors[c]});
  if(solid) g.colliders.push({p,s});
}
function bench(g,x,z) {
  for(const u of [-1.22,1.22]) box(g,x+u,.22,z,.18,.44,.46,"metal_dark",true);
  for(const v of [-.18,0,.18]) box(g,x,.475,z+v,3.1,.07,.155,"wood_light");
  for(const u of [-1.15,1.15]) box(g,x+u,.74,z+.28,.08,.65,.08,"metal");
  for(const h of [.79,.99]) box(g,x,h,z+.202,3.1,.15,.07,"wood");
}
function lanes(g,x,z,w,n) {
  box(g,x,.018,z,w,.026,n*1.15+.3,"leaf_red");
  for(let i=0;i<=n;i++) box(g,x,.046,z+(i-n/2)*1.15,w-.05,.02,.065,"line");
  for(let i=0;i<n;i++) box(g,x-w/2+1+i*.7,.047,z+(i-n/2+.5)*1.15,.14,.02,.92,"line");
}
export function dress(api,ctx) {
  for(const r of rooms) {
    if(!ctx.world.rooms[r.id] || r.kind==="stair_core") continue;
    const g=group("stadium_"+r.id),[x,z,X,Z]=r.rect;
    if(r===bowl||r===warm) {
      lanes(g,(x+X)/2,z+6,X-x-1,8);
      for(let i=0;i<6;i++) bench(g,x+3+i*6,Z-2);
    } else if(r===apron) {
      for(let i=0;i<=6;i++) box(g,5+4.2*i,.02,8,.12,.03,14,"line");
      for(let i=0;i<4;i++) bench(g,-6,4+i*3);
    } else {
      const start=r.id==="passage"?-7:r===call?7.65:x+2;
      for(let i=0;i<3;i++) bench(g,start,z+2+i*3.8);
      for(let i=0;i<7;i++) {
        box(g,x+1+i,2.68,Z-.28,.91,.37,.08,i%2?"car_2":"car_9");
        box(g,x+1+i,2.68,Z-.34,.45,.065,.025,"sign");
      }
      if(r===call) for(let i=0;i<3;i++) {
        box(g,11,.43,22+i*3,2,.86,.88,"metal_dark",true);
        box(g,11,.89,22+i*3,2.08,.06,.93,"wood");
        box(g,11,.94,22+i*3,.32,.038,.23,"paper");
      }
    }
    ctx.add({id:g.id,room:r.id,tier:"base",at:g.parts[0].p,parts:g.parts,colliders:g.colliders});
  }
}
function patch({world,state}) {
  const add=[];
  for(const r of rooms.filter(r=>world.rooms[r.id]&&r.kind!=="stair_core")) {
    const g=group("stadium_"+state+"_"+r.id),[x,z]=r.rect;
    if(state==="barricaded") for(let i=0;i<4;i++) box(g,x+2,.2+i*.3,z+.4,2,.24,.13,"wood");
    else for(let i=0;i<8;i++) box(g,x+1+(i%4)*.59,.027,z+1+Math.sin(i)*.56,.26,.028,.17,
      state==="looted"?"cardboard":state==="overrun"?"soot":"paper");
    add.push(g);
  }
  return {add};
}
export const states={clean:{},abandoned:patch,looted:patch,barricaded:patch,overrun:patch};

// Both episode views face the same team tunnel, looking along +Z.
function stadium() {
  const g=group("olympic_portal","tunnel");
  for(const sign of [-1,1]) {
    box(g,sign*19,3,15,32,6,8,"concrete",true);
    box(g,sign*3.24,2.72,16,.5,5.44,10,"metal_dark",true);
    for(let i=0;i<8;i++) {
      const x=sign*(4.7+i*4);
      box(g,x,3.05,10.67,.45,6.1,.64,"metal");
      box(g,x,7.91,11,3.79,2.95,.55,i%3===0?"car_9":"car_2");
      box(g,x,8.89,10.66,3.73,.24,.09,"sign");
      box(g,x,5.24,10.92,3.23,.95,.09,"glass_dark");
    }
    for(let i=0;i<3;i++) {
      const x=sign*(5+i*1.6);
      box(g,x,.55,9.55,.35,1.1,.45,"metal_dark",true);
      box(g,x,1.13,9.55,.42,.09,.51,"car_9");
      box(g,x+.65,.83,9.55,.94,.056,.056,"chrome");
    }
    for(const z of [18,55]) {
      const x=sign*(z===18?23:34);
      for(const a of [-.74,.74]) box(g,x+a,13,z,.4,26,.4,"door");
      for(let j=0;j<10;j++) box(g,x,2+j*2.4,z,1.39,.17,.19,"metal_dark");
      box(g,x,25,z,7,3.5,.6,"metal_dark");
      for(let j=0;j<18;j++) box(g,x+(j%6-2.5)*1.09,23.92+Math.floor(j/6)*1.09,z-.4,.91,.91,.24,"sign");
    }
  }
  box(g,0,5.75,15,6,.5,8,"roof_pitch");
  box(g,0,7.8,12,6,3.6,1.9,"car_11");
  box(g,0,9.82,13,72,.4,7.6,"metal_dark");
  box(g,0,6.07,10.64,70,.18,.47,"plastic_yellow");
  for(const z of [12,15,18]) box(g,0,5.42,z,4,.1,.22,"lamp_glow");
  for(let i=-2;i<=2;i++) box(g,i*.84,7.78,10.98,.51,1.17-.28*Math.abs(i),.11,"sign");
  lanes(g,0,26,75,8);
  box(g,0,.014,42,80,.024,21,"canvas");
  for(let j=0;j<8;j++) {
    box(g,0,j*.57+.26,54+j*.86,90,.52,.86,"stone");
    for(let k=-7;k<=7;k++) box(g,k*5.9,j*.57+.71,54+j*.86,5.45,.39,.52,j%3?"car_2":"car_9");
  }
  return g;
}
function apronSet() {
  const g=group("rental_fence"),board=group("arrivals","scoreboard");
  for(let i=0;i<7;i++) {
    const x=-4.7-i*1.37;
    box(g,x,1.3,5.9,.08,2.6,.08,"metal_dark",true);
    for(let j=0;j<5;j++) box(g,x-.24*j,1.26,5.9,.021,2.45,.03,"metal");
    for(let j=0;j<2;j++) box(g,x-.495+j*.63,1.36,5.74,.057,2.24,.06,"chrome");
    box(g,x-.18,1.34,5.74,.56,1.85,.045,i%2?"canvas":"olive");
    for(const h of [.66,1.95]) box(g,x-.18,h,5.69,.62,.085,.034,"wood");
    box(g,x-.19,1.7,5.68,.26,.19,.034,"paper");
  }
  for(const y of [.29,2.35]) box(g,-8.9,y,5.95,10,.08,.08,"metal_dark");
  for(let i=0;i<3;i++) bench(g,8.9,1.6+i*2.3);
  for(const x of [12.7,15.1]) {
    box(g,x,1.43,8,2.13,2.86,2.24,"car_9",true);
    for(const y of [.15,1.56,2.69]) box(g,x,y,8,2.18,.12,2.31,"metal");
    box(g,x,.84,6.78,.12,.12,.28,"chrome");
  }
  for(const x of [3.47,5.98]) box(board,x,1.3,4,.11,2.6,.13,"metal_dark",true);
  box(board,4.72,1.71,4,2.41,1.51,.12,"car_11");
  box(board,4.72,2.27,3.92,2.29,.28,.047,"car_9");
  for(let i=0;i<4;i++) {
    box(board,4.12+i*.09,1.97-i*.21,3.91,.83+i*.18,.058,.05,i===3?"light_amber":"line");
    box(board,5.6,1.97-i*.21,3.91,.31,.058,.05,"line");
  }
  box(board,4.66,1.08,3.89,1.64,.22,.044,"paper");
  const bays=[];
  for(let i=0;i<6;i++) {
    const b=group("empty_pitch_"+i,"bays"),x=4.2*(i-2.5);
    for(const d of [-2,2]) box(b,x+d,.019,-7,.096,.03,14,"line");
    box(b,x,.019,-.04,3.88,.03,.1,"line");
    box(b,x,.086,-.65,2.08,.17,.23,"plastic_yellow");
    bays.push(b);
  }
  return [g,board,...bays];
}
function avenue() {
  const g=group("team_road"),ad=group("meet_poster","billboard");
  box(g,0,-.15,4,225,.29,212,"asphalt");
  for(const x of [-8.2,8.2]) {
    box(g,x,.072,-38,4,.155,44,"sidewalk");
    for(let j=0;j<13;j++) box(g,x*.74,.02,-19-3*j,.12,.025,2,"line");
    for(let j=0;j<8;j++) {
      const z=-19-j*6,w=7+(j%3)*2;
      box(g,x*2.13,w/2,z,12,w,5.98,j%2?"wall_b":"wall_a");
      for(let i=0;i<3;i++) box(g,x*2.13-Math.sign(x)*6.09,1.9+i*2.3,z,.16,1.16,4.94,"glass_dark");
    }
    for(let i=0;i<9;i++) {
      const h=7+(i*7%17);
      box(g,x*6,h/2,-60+i*15,13,h,13,i%2?"wall_c":"roof_flat");
      for(let row=0;row<Math.floor(h/3);row++) for(let col=-1;col<=1;col++)
        box(g,x*6-Math.sign(x)*6.58,2.2+row*3,-60+i*15+col*3.8,.12,1.38,2.71,
          (i+row+col)%5?"glass_dark":"glass");
    }
    for(let i=0;i<7;i++) {
      const z=-18.9-i*6.1, side=Math.sign(x);
      box(g,x+side*2.99,1.39,z,.52,2.78,1.34,"door");
      box(g,x+side*2.54,2.85,z,1.65,.19,4.26,i%2?"awning":"car_8");
      box(g,x+side*2.38,1.34,z+1.95,.12,2.68,.12,"metal");
      box(g,x+side*2.38,1.34,z-1.95,.12,2.68,.12,"metal");
    }
    for(let i=0;i<5;i++) {
      const z=-13+i*5;
      box(g,x*3.25,.38,z,2.54,.76,4.4,"wall_b");
      box(g,x*3.25,1.01,z,2.35,.53,4.25,"leaf_dark");
      box(g,x*3.25,2.2,z,.38,2.24,.4,"trunk");
      box(g,x*3.25,4.2,z,3.1,2.11,3.17,i%2?"leaf_a":"leaf_b");
      box(g,x*3.25,5.55,z,2.22,.66,2.38,"leaf_c");
    }
  }
  for(const x of [-9.8,-4.8]) box(ad,x,3,-19,.28,6,.3,"metal_dark",true);
  box(ad,-7.3,6.3,-19,8.9,4.22,.33,"car_11");
  box(ad,-7.3,6.3,-19.19,8.56,3.9,.083,"car_9");
  for(let j=0;j<5;j++) box(ad,-9.3,7.36-j*.47,-19.26,3.49-j*.42,.21,.049,j===0?"plastic_yellow":"line");
  // Meet poster, stylised swimmer with a gold medal and raised arms.
  for(const sign of [-1,1]) for(let j=0;j<6;j++)
    box(ad,-5.58+sign*(.62+j*.17),5.77+j*.31,-19.3,.23,.31,.08,"tan");
  box(ad,-5.58,5.21,-19.3,1.24,1.55,.08,"car_2");
  box(ad,-5.58,6.43,-19.3,.93,.89,.09,"tan");
  box(ad,-5.58,6.99,-19.3,1.09,.33,.09,"plastic_yellow");
  for(const x of [-5.78,-5.38]) box(ad,x,6.57,-19.39,.083,.11,.055,"tire");
  box(ad,-5.58,6.27,-19.38,.41,.088,.045,"line");
  box(ad,-5.58,5.52,-19.39,.37,.39,.058,"plastic_yellow");
  const cars=[];
  for(let i=0;i<14;i++) {
    const x=[-3.6,.07,3.25][i%3],z=-24-6.7*Math.floor(i/3)+(i%2)*1.22,pickup=i===5;
    cars.push({type:"kit_item",id:"abandoned_"+i,item:pickup?"pickup":"car",pos:[x,0,z],rotY:(i%5-2)*.115,
      size:pickup?[2,1.9,5.5]:[1.8,1.47,4.58],params:{variant:pickup?"crew_cab":"sedan",seed:39+i,
        state:i%4===1?"burnt":i%3?"abandoned":"wrecked"},pose:{door_fr:i%3===1?48:0,door_fl:i%3===0?55:0}});
  }
  return [g,ad,...cars];
}
const roadMarks={road:[5.15,-31],car:[4.91,-29.2],verge:[6.75,-27.5],poster:[-2.18,-19],access:[4.94,-34.7]};
const stadiumMarks={stadium:[.1,4.2],bay:[1.7,.95],board:[4.45,2.98],aisle:[-.94,2.5],tunnel:[0,10.5]};
const view=(eye,target,fov=49)=>({eye,target,fov});
export function filmSet({place,layout}) {
  const road=place==="team road";
  if(!road&&place!=="olympic stadium") return null;
  const points=road?roadMarks:stadiumMarks;
  const views=road?[view([5.21,1.59,-40],[4,2.44,-23],57),view([7.2,3.75,-33],[-2,1.42,-28]),
    view([-3,2.3,-31],[-6,5.8,-18],50),view([5.62,1.4,-24.9],[4.5,1,-33],52)]:
    [view([13,10,-15.2],[0,1.7,3],57),view([-1.2,1.54,1.88],[-8.76,1.33,5.9],48),
      view([1,1.5,-1],[4.8,1.85,4.3],51),view([0,1.71,10],[0,1.3,23],46)];
  return {views,layout:{...layout,category:"stadium",outdoor:true,
    zones:layout.zones.map(z=>({...z,at:road?[0,-36]:[0,1],size:road?[24,48]:[44,36],outdoor:true,furnish:false})),
    marks:layout.marks.map(m=>({...m,pos:points[m.id],kind:"point"}))},
    build(set) {
      set.world.prefabs=[...avenue(),stadium(),...apronSet()];
      set.road=null;
      for(const [id,[x,z]] of Object.entries(points)) {
        const mark=set.marks.get(id);
        if(mark) Object.assign(mark,{x,z,stand:[x,z]});
        const opening=set.openings.find(o=>o.id===id);
        if(opening) opening.pos=[x,0,z];
      }
    }};
}
