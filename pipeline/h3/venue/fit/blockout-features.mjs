// Optional modules consume a shared volume in stage coordinates. No venue-specific ids.
export function fitFeatures({box},plan,spec,out,geometry) {
  const ground=plan.floors.find(f=>f.level===0).rooms[0];
  const [a,b,c,d]=ground.rect, x=(a+c)/2,z=(b+d)/2;
  const at=plan.doors[0].at;
  out.entrance={room:ground.id,point:[at,0,b],width:plan.doors[0].width,height:plan.doors[0].height};
  out.routes.unshift({from:"outside",to:ground.id,via:"street",
    points:[[at,0,b-.9],[at,0,b+.9],out.anchors[ground.id]]});
  if (spec.atrium) {
    out.views={};
    for (const {level,elevation,rooms:[r]} of plan.floors) {
      if (level<0) continue;
      // Both endpoints stand on the slab. Upper observers stand behind the glazed guard.
      out.views[level+1]=[x,elevation,level?d-2:b+4];
    }
  }
  if (spec.display) {
    const {width:w,height:h,depth:l}=spec.display;
    const model=box("display",[x,h/2,z],[w,h,l],"accent");
    out.display={id:model.id,p:model.p,s:model.s,clearance:spec.gap,orbitRadius:spec.orbit};
    geometry[ground.id].props.push("display");
  }
  if (spec.basement) {
    const [l,t,r,u]=out.openings[0].rect;
    // The preview shows the opening exposed. Sliding the floor panel back hides the stair.
    const panel=box("hatch",[(l+r)/2-2.15,.025,(t+u)/2],[r-l,.05,u-t],"concrete",true);
    out.hatch={id:panel.id,open:true,closedPosition:[(l+r)/2,-.025,(t+u)/2],
      connects:plan.verticalLinks[0].between};
  }
  if (spec.pool) {
    const {elevation:y,rooms:[deck]}=plan.floors.at(-1);
    const cx=x+2, w=6, l=7;
    const water=box("water",[cx,y+.44,z],[w,.88,l],"water");
    for (const side of [-1,1]) {
      box("coping",[cx+side*(w/2+.1),y+.5,z],[.2,1,l+.4],"stone");
      box("coping",[cx,y+.5,z+side*(l/2+.1)],[w,1,.2],"stone");
    }
    out.pool={id:water.id,p:water.p,s:water.s,level:deck.floor};
    geometry[deck.id].obstacles.push({rect:[cx-w/2-.2,z-l/2-.2,cx+w/2+.2,z+l/2+.2]});
  }
  if (spec.transfer) {
    out.platforms=[];
    for (const {level,elevation:y,rooms:[r]} of plan.floors) {
      const edge=c-2.4;
      for (const dx of [.6,1.8]) box("track",[edge+dx,y+.065,z],[.09,.13,d-b-.5],"metal_dark");
      box("platform_edge",[edge,y+.04,z],[.18,.08,d-b-.5],"accent");
      out.platforms.push({room:r.id,level,point:[edge-1.25,y,z]});
      geometry[r.id].obstacles.push({rect:[edge-.1,b,c,d]});
    }
  }
}
