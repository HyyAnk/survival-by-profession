const still=(t0,yaw,clip="idle_alert")=>({t0,clip,yaw,fade:.28});
const walk=(t0,arrive,to,yaw,clip="walk")=>({t0,arrive,to,clip,fade:.24,
  ...(yaw==null?{}:{yaw,strafe:true})});

function corridor(scene) {
  const {you,rhona,kit,pruitt}=scene.actors;
  const left=-Math.PI/2;
  // Both actors start clear of the swept area of the two leaves.
  you.motion.start={pos:[-5.85,-.27],yaw:left};
  you.motion.segs=[still(0,left),still(11.6,left,"brace"),
    walk(15.5,16.25,[-6.02,-.12],left),still(16.25,left,"brace"),
    walk(29.66,31.18,[-5.04,-.39],left),still(31.18,left,"brace"),
    {...walk(42.85,44.4,[-5.87,-.36],left),over:true},still(44.4,left),
    still(47.65,.85),walk(49.12,49.802,[-6.46,0],left),
    still(49.802,left,"chain_handles"),still(54.802,left)];
  rhona.motion.corpses="over";
  rhona.motion.start={pos:[-5.71,.79],yaw:-1.98};
  rhona.motion.segs=[still(0,-1.98),still(11.51,-1.98,"brace"),still(19.47,-2.83),
    still(21.02,-1.98,"brace"),walk(30,31.42,[-4.91,.84],-1.98),
    still(31.42,-1.98,"brace"),{...walk(42.25,44.85,[-4.43,1.04],-1.85),over:true},still(45.3,-1.85)];
  kit.motion.start={pos:[-2.58,-.91],yaw:-1.42};
  kit.motion.segs=[still(0,-1.42),walk(24.9,26.15,[-3.53,-.88],-1.42),
    still(26.15,-1.42),still(42.65,-1.36)];
  pruitt.motion.start={pos:[-2.24,.42],yaw:left};
  pruitt.motion.segs=[still(0,left),walk(42.832,44.04,[.11,-.41],null,"jog"),
    still(44.04,1.86),{...walk(45.23,47.88,[-5.09,.22],null,"jog"),over:true},still(47.88,-2.2),
    walk(49.25,50.55,[-3.95,.09],-1.81),still(50.55,-1.81)];
  const chain=scene.items.find(i=>i.id==="chain1");
  chain.at={world:[.15,.23,-.42,0]};
  pruitt.motion.items=[{t:45.05,act:"take",item:chain.id,hand:"L",from:chain.at,hang:true}];
  const transfer=you.motion.items.find(i=>i.item===chain.id && i.act==="take");
  Object.assign(transfer,{t:48.83,from:{actor:"pruitt",hand:"L"}});
  // Let the wrapping clip own the torso after the pass. The chain rests
  // on the corridor face of the bars, clear of the tilted panels.
  const shield=scene.items.find(i=>i.name==="long_shield");
  shield.attach.push({t:49.12,mode:"world",pos:[-6.24,.61,1.44],rot:[.12,0,0],blend:.65});
  you.motion.upper.push({t0:49.662,clip:null,fade:.12});
  const release=you.motion.items.find(i=>i.item===chain.id && i.act==="put");
  release.to.world=[-6.88,1.04,0,1.571];
  const belt=scene.items.find(i=>i.name==="you_baton_stow");
  belt.attach= belt.attach.slice(0,1);
}

// Stage twelve distinct performers. Three cross the central opening in a
// staggered group. The last rows remain inside the gym, never at a side wall.
function arrivals(scene) {
  const marks=[
    [1,20.12,22.18,-7.32,0],[2,29.72,33.27,-5.91,-.28],
    [3,30.02,33.75,-6.38,.32],[4,30.43,34.12,-6.28,-.44],
    [5,35.9,37.66,-7.51,.11],[6,36.5,38.69,-6.98,-.23],
    [7,36.88,39.39,-7.47,-.5],[8,36.93,38.42,-7.98,.49],
    [9,37.62,39.88,-8.05,-.04],[10,38.28,41.12,-9.52,-.43],
    [11,38.48,40.82,-8.48,.23],[12,37.2,39.1,-8.55,.81],
  ];
  for(const [id,start,arrive,x,z] of marks) {
    const m=scene.actors["dead"+id].motion;
    m.start={pos:[-7.89-Math.floor((id-1)/3)*.76,[0,-.83,.83][(id-1)%3]],yaw:1.571};
    m.segs=[{t0:0,clip:"z_idle"},{t0:start,clip:"z_chase",to:[x,z],arrive,over:true,fade:.24},
      {t0:arrive,clip:id===1?"z_reach_door_slit":"z_grapple",yaw:1.571,fade:.22}];
  }
}

export function stageGym(scene,door,group) {
  const draft=scene.todo.find(t=>t.kind==="fight");
  if (draft?.generated?.arrivals!==12 || group.handoffs?.length || group.count!==48)
    throw new Error("Review gym arrivals before applying the E902 marks");
  Object.assign(door.openAnim,{openAngle:.51,surge:{start:29.52,duration:1.32,angle:1.24}});
  corridor(scene);
  arrivals(scene);
  // The narration counts the same twelve throughout. A secondary background
  // fall would duplicate one of these performers.
  scene.crowdKills=[];
  // Back rows tumble under the pressure of the crowd. Do not pull a
  // corridor performer through the swinging leaves to meet those rows.
  const falls={dead5:38.25,dead8:39.44,dead12:40.63};
  scene.contacts=scene.contacts.map(c=>{
    if (falls[c.on]) return {kind:"fall",actor:c.on,t:falls[c.on],cause:"push",dir:"back",kill:true,clip:"z_knockdown_back"};
    if (["dead2","dead4"].includes(c.actor)) return {...c,clip:"z_dead_crumple"};
    return c;
  });
  group.spawn.box=[-14.1,-1.32,-10.94,1.32];
  group.target=[-7.63,0];
  draft.performance={arrivals:scene.contacts.filter(c=>c.kind==="fall" || c.kind==="attack").length,background:group.count};
  draft.draft=false;
  draft.done_by="E902 gym blocking";
  for (const person of draft.actors) {
    const m=scene.actors[person.id].motion;
    person.pos=m.start.pos;
    person.pos_end=m.segs.findLast(s=>s.to)?.to ?? m.start.pos;
  }
}
