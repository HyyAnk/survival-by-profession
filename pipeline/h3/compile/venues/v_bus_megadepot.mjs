export const meta = {
  id: "v_bus_megadepot", author: "codex-busdepot", status: "review", version: 1,
  types: ["bus_depot"], sites: ["BEL-busdepot"],
  research: [
    "Trade functions follow FTA NTD 2022, exhibit 52, https://www.transit.dot.gov/sites/fta.dot.gov/files/2022-09/2022-NTD-Full-Reporting-Policy-Manual-1-0_0.pdf#page=183",
    "Southport is a fictional operating depot. Its dimensions are set design choices for the 12.5 m coach and 1.83 m figure.",
    "A 30 × 16 m garage provides six 5 m pitches for overnight coach stabling under a high steel roof.",
    "An apron separates the passenger waiting area from the maintenance spine and gives the six buses a common turning area.",
    "A 9 × 16 m service bay has a covered inspection pit and pairs of lifting columns beside the rolling tool carts.",
    "The separate 7 × 16 m through wash lane takes a coach through two brush arches to a rear service exit.",
    "An isolated raised fuel island with twin hoses and yellow guard posts occupies the far end of the yard.",
    "A 8 × 8 m operations office has a roster board, dispatch screens, key hooks and a clear view of the apron.",
    "The staff entrance opens into the mess, where a long table doubles as a map table at changeover.",
    "Staff lockers, counter storage, a water dispenser and a tea shelf stand clear of the dining seats.",
    "The staff wing has a separate side exit and an external maintenance ladder leading to the flat roof.",
    "The street approach ends at a pedestrian crossing. A fence opening frames the windscreen of the last coach.",
  ],
};

const steel="#344954", zinc="#89999b", ivory="#e8e1cf", safety="#e9ad38", ink="#202e36";
const jade="#27726e", rust="#9e4635", pale="#9bc5ce", wood="#ad8059", slab="#7a8283";
const rooms=[], links=[], windows=[];
export const marks={};
export const program={
  floors:1, storeyHeight:6.2, rooms, links, windows,
  site:{buildings:[{id:"shed",rect:[-28,20,18,36]},{id:"staff",rect:[18,20,26,36]}]},
};

function room(id,rect,names,building) {
  const words=names.split("|");
  const r={id,rect,words,name:words[0],row:"back",floor:0,marks:[],components:[],furnish:false,
    ...(building?{building,kind:"station"}:{outdoor:true,kind:"grounds"})};
  rooms.push(r);
  return r;
}
const drive=room("drive",[-90,15.5,-28,20],"service access|street drive|entry lane|bus driveway|approach road|access road");
const yard=room("yard",[-28,5,26,20],"rear yard|fuel island|bus yard|forecourt|fuel pump|refueling|depot drive|refuelling|bus apron");
const wash=room("wash",[-28,20,-21,36],"wash line|bus wash|wash bay|brush rollers|wash lane|drying arch|vehicle wash","shed");
const pits=room("pits",[-21,20,-12,36],"inspection pits|service bay|maintenance shop|workshop|bus lifts|repair garage|vehicle hoist","shed");
const hall=room("hall",[-12,20,18,36],"huge bus hall|bus garage|bus depot|bus shed|coach garage|main garage|bay six|bus barn|bus bays","shed");
const control=room("control",[18,20,26,28],"control room|office|dispatch|dispatch office|control desk|radio room|traffic office","staff");
const mess=room("mess",[18,28,26,36],"drivers' mess|drivers room|drivers' room|break room|staff lounge|canteen|lunch room|crew room","staff");

function spot(r,id,x,z,description) {
  const [a,b,c,d]=r.rect;
  r.marks.push([id,"point",(x-a)/(c-a),(z-b)/(d-b),{description}]);
  marks[id]=description;
}
function aperture(id,r,other,wall,at,width=.96,kind="hinged") {
  const [a,b,c,d]=r.rect;
  const x=wall==="left"?a+.92:wall==="right"?c-.92:at;
  const z=wall==="back"?b+.92:wall==="front"?d-.92:at;
  if(kind==="window") windows.push({id,room:r.id,wall,at,w:width,h:1.36});
  else {
    links.push({id,between:[r.id,other?.id??"outside"],at,kind,width,height:width>3?4.6:2.15,
      state:width>3?"open":"closed",...(!other?{wall}:{})});
    if(!other||other.outdoor) spot(r,"entry_"+id,x,z,"Inside approach to "+id);
  }
  spot(r,"brace_"+id,x,z,"Barricade point at "+id);
}

aperture("street_drive",drive,null,"front",-85,8,"passage");
aperture("apron_link",drive,yard,"right",17.75,4,"passage");
aperture("wash_entry",wash,yard,"back",-24.5,4,"roller");
aperture("wash_out",wash,null,"front",-24.5,4,"roller");
aperture("service_gate",pits,yard,"back",-16.5,4,"roller");
aperture("mechanics_exit",pits,null,"front",-13.4);
for(let i=0;i<6;i++) aperture("bay_"+(i+1),hall,yard,"back",-9.5+5*i,3.46,"roller");
aperture("yard_door",control,yard,"back",20,1.95,"double");
aperture("crew_door",mess,control,"back",18.86);
aperture("drivers_exit",mess,null,"right",32);
aperture("office_window",control,null,"back",23.5,3.2,"window");
aperture("mess_window",mess,null,"front",22,3.8,"window");
for(let i=0;i<3;i++) aperture("garage_light_"+i,hall,null,"front",-7+10*i,4,"window");
spot(yard,"fuel_source",-21.2,11,"Fuel dispenser hose beside the raised curb");
spot(hall,"bay_six",17.3,23.5,"Passenger steps of the last coach");
spot(hall,"bus_gap",13,25,"Chokepoint between the last two coaches");
spot(control,"key_stash",24,25,"Spare keys and shifts drawer");
spot(mess,"locker_hide",24.8,34,"Sheltered space at the end of the lockers");
spot(mess,"roof_access",25,30,"Side exit to the outside roof ladder");
spot(pits,"high_ground",-14,30,"Raised inspection platform next to a lift");
spot(wash,"brush_cover",-26,30,"Cover behind the last brush assembly");

// The Atlas lot tapers towards the gate. Keep the 54 m campus in its broad east end.
const atlasPoint=([x,y,z])=>[x+85,y,z-20];
for(const row of [...program.site.buildings,...rooms]) {
  const [x,z,X,Z]=row.rect;
  row.rect=[x+85,z-20,X+85,Z-20];
}
for(const entry of [...links,...windows]) {
  entry.at+=entry.id==="apron_link"||["left","right"].includes(entry.wall)?-20:85;
}

// World-space parts work both in the venue dressing pool and in the episode's wider exterior.
function assembly(id,setFeature) {
  const parts=[],colliders=[];
  const box=(x,y,z,w,h,d,c)=>parts.push({k:"box",p:[x,y,z],s:[w,h,d],c});
  const solid=(x,y,z,w,h,d,c)=>{
    box(x,y,z,w,h,d,c);
    colliders.push({p:[x,y,z],s:[w,h,d]});
  };
  const prefab=()=>({id,type:"dressing",cut:"keep",pos:parts[0].p,size:[.05,.05,.05],parts,colliders,
    ...(setFeature?{setFeature}:{})});
  return {box,solid,prefab};
}

function dispatch({box,solid},x,z) {
  solid(x,.4,z,4,.8,.86,jade);
  box(x,.85,z,4.12,.1,.95,wood);
  for(const u of [-1.25,0,1.25]) {
    box(x+u,1.08,z,.11,.36,.12,steel);
    box(x+u,1.35,z,.93,.56,.09,ink);
    box(x+u,1.35,z+.058,.82,.47,.03,pale);
    for(let i=0;i<3;i++) box(x+u-.08,1.49-i*.12,z+.086,.51-i*.08,.035,.03,jade);
    box(x+u,.93,z+.29,.68,.05,.23,steel);
  }
  box(x,1.94,z-1,3.6,1.43,.1,wood);
  for(let i=0;i<8;i++) {
    box(x-1.47+i*.42,1.92,z-.93,.32,1.12,.04,ivory);
    for(let j=0;j<4;j++) box(x-1.47+i*.42,2.31-j*.22,z-.895,.21,.045,.03,(i+j)%3?jade:rust);
  }
}
function breakRoom({box,solid},x,z) {
  solid(x,.76,z,3.25,.12,1.3,wood);
  for(const side of [-1,1]) {
    for(const u of [-1.38,1.38]) box(x+u,.35,z+side*.49,.1,.7,.1,steel);
    for(const u of [-1.15,0,1.15]) {
      solid(x+u,.25,z+side*1.12,.5,.5,.48,jade);
      box(x+u,.74,z+side*1.34,.5,.48,.085,steel);
      box(x+u,.91,z+side*.43,.14,.18,.14,u===0?rust:ivory);
    }
  }
  for(let i=0;i<5;i++) box(x-.42+i*.19,.834,z,.043,.02,.31,ivory);
  for(let i=0;i<5;i++) {
    const lx=x-1.84+i*.85;
    solid(lx,1,z-3.25,.82,2,.58,i%2?steel:jade);
    for(let j=0;j<4;j++) box(lx,1.8-j*.073,z-2.944,.48,.035,.04,ink);
    box(lx+.26,1,z-2.93,.065,.24,.065,safety);
  }
  for(const side of [-1,1]) {
    const px=x+side*3.51;
    box(px,1.86,z, .1,1.46,2.45,wood);
    for(let i=0;i<6;i++) {
      const pz=z-.77+i%3*.75;
      box(px-side*.08,1.55+Math.floor(i/3)*.63,pz,.04,.53,.57,i%4?ivory:pale);
      box(px-side*.115,1.72+Math.floor(i/3)*.63,pz,.03,.06,.32,rust);
    }
  }
}
function service({box,solid},x,z,washing) {
  box(x,.023,z,1.3,.034,11,ink);
  for(let j=-12;j<=12;j++) box(x,.052,z+j*.43,1.27,.025,.07,zinc);
  for(const side of [-1,1]) {
    box(x+side*.78,.024,z,.1,.04,11,safety);
    for(const v of [-3,3]) {
      const u=x+side*2.22;
      solid(u,washing?2.1:2.24,z+v,.43,washing?4.2:3.92,.51,washing?jade:rust);
      box(u,1.22,z+v+.29,.25,.47,.11,ink);
      box(u,1.28,z+v+.37,.12,.14,.07,safety);
      if(washing) {
        for(let j=0;j<15;j++) box(x+side*1.67,.4+j*.24,z+v,.61,.2,.82,j%4?jade:pale);
        box(x+side*1.67,2.26,z+v,.12,3.96,.12,steel);
      } else {
        box(u,.14,z+v,1.12,.28,1.13,steel);
        box(x+side*1.61,.49,z+v,.98,.17,.44,safety);
      }
    }
  }
  for(const v of [-3,3]) box(x,4.39,z+v,4.92,.38,.62,washing?pale:steel);
}
function island({box,solid},x,z) {
  solid(x,.11,z,2,.22,9,slab);
  for(const side of [-1,1]) {
    const v=z+side*2.5;
    solid(x,1.12,v,.85,1.8,1.04,ivory);
    box(x,1.96,v,.92,.32,1.1,jade);
    for(const dir of [-1,1]) {
      box(x+dir*.44,1.5,v,.05,.38,.73,ink);
      box(x+dir*.48,1.5,v,.04,.2,.47,pale);
      box(x+dir*.51,.94,v+.38,.1,1.06,.09,steel);
      solid(x+dir*.75,.68,z+side*4,.17,1,.17,safety);
      box(x+dir*.75,.99,z+side*4,.19,.15,.19,ink);
    }
    solid(x,2.42,z+side*1.28,.22,4.4,.24,steel);
  }
  box(x,4.72,z,5.4,.28,10,jade);
  box(x,4.51,z,5.34,.1,9.95,ivory);
}

function numberPanel(a,n,x,y,z,scale=1) {
  const {box}=a;
  box(x,y,z,1.04*scale,1.08*scale,.085,ink);
  const segments=["bc","abged","abgcd","fgbc","afgcd","afgecd"][n-1];
  for(const [k,u,v,h] of [["a",0,.36,1],["b",.22,.18],["c",.22,-.18],["d",0,-.36,1],
    ["e",-.22,-.18],["f",-.22,.18],["g",0,0,1]]) {
    if(segments.includes(k)) box(x+u*scale,y+v*scale,z+.062,(h?.415:.07)*scale,(h?.07:.285)*scale,.035,safety);
  }
}
function coach(n,x,z) {
  return {id:"southport_coach_"+n,type:"kit_item",item:"bus",cut:"keep",pos:[x,0,z],
    size:[2.55,3.5,12.5],lod:n===6?0:1,params:{variant:"coach",seed:[2,1,8,3,7,6][n-1],state:"clean",seats:n!==6},
    ...(n===6?{pose:{door_front:82,door_mid:78}}:{})};
}

export function dress(api,ctx) {
  for(const r of rooms) {
    if(!ctx.world.rooms[r.id]) continue;
    const a=assembly(r.id+"_plant");
    if(r===hall) {
      for(let i=0;i<6;i++) {
        const x=-9.5+i*5;
        a.box(x-2.15,.02,28,.1,.027,14,safety);
        a.box(x,5.38,20.26,4.8,.96,.25,jade);
        numberPanel(a,i+1,x,5.4,20.45,.79);
        a.box(x,5.77,28,.32,.15,12,ivory);
        if(i===1||i===4) {
          const {id,pos:local,size,params}=coach(i+1,x,28);
          const pos=atlasPoint(local);
          ctx.add({id,room:r.id,tier:"base",at:pos,kit:api.kitItem("bus",pos,size,params)});
        }
      }
    }
    if(r===drive) {
      for(let i=0;i<20;i++) a.box(-88+3*i,.02,17.8,1.15,.02,.1,ivory);
      for(let i=0;i<12;i++) {
        a.box(-88+i*5,.58,15.8,.2,1.16,.2,safety);
        a.box(-88+i*5,.86,15.8,.22,.16,.22,steel);
      }
    }
    if(r===yard) island(a,-23,11);
    if(r===pits||r===wash) service(a,r===pits?-16.5:-24.5,28,r===wash);
    if(r===control||r===mess) a.box(22,.023,r===mess?32:24,7.97,.033,7.97,slab);
    if(r===control) dispatch(a,22,25.9);
    if(r===mess) breakRoom(a,22,32);
    const {id,parts,colliders}=a.prefab();
    for(const part of [...parts,...colliders]) part.p=atlasPoint(part.p);
    ctx.add({id,tier:"base",room:r.id,at:parts[0].p,parts,colliders});
  }
}
function weathering({world,state}) {
  const add=[];
  for(const r of rooms.filter(r=>world.rooms[r.id])) {
    const [x,z,X,Z]=r.rect;
    const a=assembly("depot_"+state+"_"+r.id);
    if(state==="barricaded") {
      for(let i=0;i<4;i++) a.box(x+1,.18+i*.28,z+.32,1.7,.22,.19,wood);
    } else {
      const group={id:"trace_"+r.id,type:"dressing",cut:"keep",parts:Array.from({length:10},(_,i)=>({
        k:"decal",t:state==="overrun"?"stain":state==="looted"?"scuff":"paper",v:i%4,n:"y",r:.61*i,
        p:[(X+x)/2+Math.sin(i*2.4)*(X-x)*.35,.026,(Z+z)/2+Math.cos(i*1.75)*(Z-z)*.32],s:[.32,.43],
      }))};
      add.push(group);
      continue;
    }
    add.push(a.prefab());
  }
  return {add};
}
export const states={clean:{},abandoned:weathering,looted:weathering,barricaded:weathering,overrun:weathering};

function garage(out,hasCoach) {
  const a=assembly("southport_garage");
  a.box(3.5,6.38,0,30.9,.26,16.8,zinc);
  a.solid(-11.5,3.1,0,.21,6.2,16,steel);
  a.box(3.5,1.9,-8,30,3.8,.24,slab);
  a.box(3.5,5.94,-8,30,.56,.24,steel);
  for(let i=0;i<=6;i++) {
    const x=-11.5+5*i;
    a.solid(x,3.11,7.75,.34,6.22,.44,steel);
    a.box(x,.72,7.75,.38,1.44,.48,safety);
    a.box(x,1.19,7.75,.42,.16,.52,ink);
    a.box(x,3.12,-8,.28,6.24,.33,steel);
    a.box(x,6,0,.24,.37,15.6,steel);
    if(i===6) continue;
    const b=assembly("southport_bay_"+(i+1),"bays");
    b.box(x+2.5,5.38,7.8,4.69,1.63,.3,i===5?rust:jade);
    b.box(x+2.5,4.66,7.99,4.64,.11,.12,ivory);
    b.box(x+2.5,5.94,0,.38,.11,11.5,ivory);
    for(const d of [-2.05,2.05]) b.box(x+2.5+d,.017,1,.085,.026,15.9,safety);
    numberPanel(b,i+1,x+2.5,5.42,8.01);
    out.push(b.prefab());
    const w=assembly("southport_clerestory_"+i,"windows");
    w.box(x+2.5,3.84,-8,4.72,.11,.36,steel);
    for(let k=1;k<4;k++) w.box(x+k*1.25,4.75,-8,.073,1.82,.15,zinc);
    w.box(x+2.5,4.88,-8,4.7,.07,.14,zinc);
    out.push(w.prefab());
    if(i!==5||!hasCoach) out.push(coach(i+1,x+2.5,0));
  }
  if(!hasCoach) {
    const sign=assembly("southport_route_6");
    numberPanel(sign,6,16.61,2.44,6.27,.53);
    for(let i=0;i<3;i++) sign.box(17.55-i*.18,.115+.23*i,5.26,.19,.23,1,safety);
    out.push(sign.prefab());
  }
  out.push(a.prefab());
}
function staffWing(out) {
  const a=assembly("southport_crew_room");
  a.box(22.6,3.61,0,8.8,.22,16.8,jade);
  a.box(22.6,3.33,8.19,8.66,.34,.37,ivory);
  a.solid(26.56,1.74,0,.2,3.48,16,slab);
  a.solid(22.54,1.74,-7.93,8,3.48,.2,slab);
  a.solid(18.55,1.74,-.1,.14,3.48,15.63,slab);
  a.solid(23.94,.5,7.94,5.04,1,.18,jade);
  a.box(23.94,2.92,7.94,5.04,.44,.18,jade);
  for(const x of [21.49,22.7,23.94,25.18,26.43]) a.box(x,1.87,7.94,.1,1.79,.18,ivory);
  a.box(23.94,1.79,7.94,5,.06,.14,ivory);
  for(const x of [18.83,21.26]) {
    a.solid(x,1.42,8,.21,2.84,.34,rust);
    a.solid(x,1.28,6.87,.12,2.54,1.91,jade);
    a.box(x,1.76,6.87,.15,.86,1.52,pale);
    a.box(x,1.04,6.18,.21,.22,.1,safety);
  }
  a.box(20.04,2.91,8,2.62,.31,.36,rust);
  a.solid(24,1.6,0,5,3.2,.18,slab);
  dispatch(a,23.67,1.54);
  breakRoom(a,22.46,-3.94);
  for(let i=0;i<13;i++) a.box(26.97,.24+i*.29,-3,.105,.046,.65,steel);
  for(const z of [-3.36,-2.64]) a.box(26.97,1.98,z,.1,3.96,.08,steel);
  out.push(a.prefab());
}
function approach(out) {
  const a=assembly("kingswell_crosswalk");
  a.box(5,.017,20,83,.026,10.7,"#454d55");
  for(let x=-32;x<=43;x+=5) if(Math.abs(x-16)>3) a.box(x,.049,20,2.62,.024,.14,ivory);
  for(let i=0;i<12;i++) a.box(16,.05,15.7+i*.79,3.5,.03,.38,ivory);
  for(const z of [14.43,25.57]) for(const x of [-9,39]) a.box(x,.083,z,45,.16,.34,zinc);
  for(let x=-25;x<=36;x+=2) {
    if(x>13&&x<19) continue;
    a.solid(x,1.26,13.8,.11,2.52,.12,steel);
    if(x===13) continue;
    for(const h of [.28,1.27,2.35]) a.box(x+1,h,13.8,1.92,.06,.07,zinc);
    for(const dx of [.4,.8,1.2,1.6]) a.box(x+dx,1.24,13.8,.032,2.29,.035,zinc);
  }
  for(const [i,x] of [1,7.1,22,30].entries()) out.push({
    id:"kingswell_car_"+i,type:"kit_item",item:"car",pos:[x,.032,16.25],size:[1.78,1.45,4.58],
    rotY:Math.PI*.5,params:{variant:"sedan",state:i===1?"wrecked":"abandoned",seed:10+i},
  });
  out.push(a.prefab());
}
function railCut(out) {
  const a=assembly("southport_tracks","rail");
  a.box(4,.025,-12,84,.045,4.1,slab);
  for(let x=-35;x<45;x+=.8) a.box(x,.12,-12,.23,.14,2.7,wood);
  for(const z of [-12.76,-11.24]) a.box(4,.23,z,84,.14,.13,steel);
  for(let i=0;i<5;i++) {
    const x=-28+i*15;
    a.box(x,.88,-12,14.6,.32,2.83,ink);
    a.box(x,2.24,-12,14.27,2.36,2.76,[rust,jade,steel,wood,jade][i]);
    for(let j=0;j<18;j++) a.box(x-6.8+j*.8,2.25,-10.56,.1,2.28,.12,zinc);
    for(const u of [-5.6,5.6]) a.box(x+u,.53,-12,2.16,.48,2,ink);
  }
  out.push(a.prefab());
}

const view=(eye,target,fov=45)=>({eye,target,fov});
export function filmSet({place,scene,layout,coaches}) {
  const road=place==="kingswell boulevard";
  if(!road&&place!=="southport depot") return null;
  const points=road?{median:[16,20],curb:[13.5,15.1],steps:[17.3,13],crossing:[16,17.9],boulevard:[16,19]}:
    {bay_six:scene===44?[13.86,5.3]:[17.95,5.15],yard:[15,11],office:[20,4],curb:[16.83,7.32],depot:[16,9],yard_door:[20,8]};
  if(scene===41) Object.assign(points,{office:[20.2,-4],yard:[20.6,-2.4],curb:[24.72,-3.8],bay_six:[24.18,-2.19]});
  const views=road?[view([9,3.7,25],[16,1.1,17],53),view([16,1.62,19],[16,2.4,6],37)]:
    [view([18,4.6,13.5],[6.2,2.4,4.6],65),view([13.12,1.42,7.3],[14.9,2.14,5.1],58),
      view([18.26,1.32,4.69],[17.02,1.02,5.24],70),view([19.52,1.82,-.65],[22.5,1.1,-4.5],64)];
  return {
    layout:{...layout,outdoor:true,category:"bus_depot",
      zones:layout.zones.map(z=>({...z,kind:"yard",at:[5,7],size:[53,41],outdoor:true,furnish:false})),
      marks:layout.marks.map(m=>({...m,kind:"point",pos:points[m.id]}))},
    views,
    build(set) {
      const out=set.world.prefabs;
      out.length=0;
      set.road=null;
      out.push({id:"southport_apron",type:"floor_plane",pos:[5,0,5],size:[114,84],color:"#727d80"});
      garage(out,Boolean(coaches?.length));
      staffWing(out);
      approach(out);
      railCut(out);
      const plant=assembly("southport_service_line");
      island(plant,-18,7);
      service(plant,-23,-1,true);
      service(plant,-16,-4,false);
      out.push(plant.prefab());
      for(const [id,[x,z]] of Object.entries(points)) {
        const mark=set.marks.get(id);
        if(mark) Object.assign(mark,{x,z,stand:[x,z]});
        const opening=set.openings.find(o=>o.id===id);
        if(opening) opening.pos=[x,0,z];
      }
    },
  };
}
