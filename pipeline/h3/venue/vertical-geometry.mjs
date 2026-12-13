// Each stage is local to its active floor. Adjacent storeys appear only inside a core or atrium.
const steel = "#405763", concrete = "#838b88";

export function panel(id, rect, y, ceiling = false) {
  const [a,b,c,d] = rect;
  return { id, type: ceiling ? "ceiling_plane" : "floor_plane", pos: [(a+c)/2,y,(b+d)/2],
    size: [c-a,d-b], color: ceiling ? "#bec6c4" : "#697779", ...(!ceiling ? { cut: "keep" } : {}) };
}

function ring(prefabs, id, outer, inner, y, ceiling) {
  const [x,z,X,Z] = outer, [a,b,c,d] = inner;
  [[x,z,X,b], [x,d,X,Z], [x,b,a,d], [c,b,X,d]].forEach((r,i) => {
    if (r[2] > r[0] && r[3] > r[1]) prefabs.push(panel(id+"_"+i,r,y,ceiling));
  });
}

function rails(box, [a,b,c,d], y, landing) {
  const half = 0.0275, gap = 1.44;
  const levels = [0.52, 1.04];
  // Butt the returns against continuous side rails. Recess each post face by 10.5 mm.
  for (const x of [a,c]) {
    for (const h of levels) box([x,y+h,(b+d)/2], [2*half,0.045,d-b+2*half], steel);
    box.collider([x,y+0.52,(b+d)/2],[0.08,1.04,d-b+2*half]);
    const n = Math.ceil((d-b)/1.5);
    for (let i=0; i<=n; i++) box([x,y+0.50875,b+(d-b)*i/n], [0.034,1.0175,0.034], steel);
  }
  // At an intermediate landing the next flight starts at b. Keep that lane open too.
  for (const [z,start] of [[b,landing === "top" ? a+half : a+gap],[d,a+gap]]) {
    const end = c-half;
    if (end <= start) continue;
    for (const h of levels) box([(start+end)/2,y+h,z], [end-start,0.045,2*half], steel);
    box.collider([(start+end)/2,y+0.52,z],[end-start,1.04,0.08]);
  }
}

function wallLoop(box, [a,b,c,d], bottom, top) {
  const mid = (top+bottom)/2;
  for (const x of [a+0.05,c-0.05]) box([x,mid,(b+d)/2],[0.1,top-bottom,d-b],concrete);
  for (const z of [b+0.05,d-0.05]) box([(a+c)/2,mid,z],[c-a-0.2,top-bottom,0.1],concrete);
}

export function verticalGeometry({ room, storey, prefabs, box, remove }) {
  const { id, rect, kind } = room;
  const [a,b,c,d] = rect;
  const down = storey.connections.find(l => l.between[1] === id);
  const up = storey.connections.find(l => l.between[0] === id);
  const H = storey.height;
  if (kind === "lift_core") {
    const x = (a+c)/2;
    // The wall face is inset 110 mm and the skirting projects another 18 mm.
    // Leave room for the side-wall finish and raised trim as well.
    const fascia = d-0.20, sideInset = 0.20;
    box([x,1.24,fascia],[c-a-2*sideInset,2.48,0.12],steel,true);
    for (const side of [-1,1]) box([x+side*0.405,1.1,fascia-0.075],[0.79,2.2,0.03],"#aebabb");
    box([x,2.34,fascia-0.075],[0.5,0.14,0.03],"#8fcbae");
    return;
  }
  if (kind === "mezzanine") {
    const y = H/2, z = b+(d-b)*0.62;
    if (H < 4.8) throw new Error("Mezzanine requires storeyHeight >= 4.8");
    box([(a+c)/2,y-0.09,(z+d)/2],[c-a-0.18,0.18,d-z-0.18],concrete,true);
    prefabs.push({ id:id+"_steps", type:"stairs", from:[a+1,0,z-y*1.45], to:[a+1,y,z], width:1.35, steps:Math.ceil(y/0.18) });
    box([(a+1.8+c)/2,y+1,z+0.06],[c-a-1.95,0.06,0.06],steel,true);
    for (let x=a+1.85; x<c-0.1; x+=1.25) box([x,y+0.47,z+0.06],[0.05,0.94,0.05],steel);
    return;
  }
  if (!down && !up) return;
  const atrium = kind === "atrium" || kind === "gallery";
  const inset = atrium ? 1.65 : 0.27;
  // Allow side-door swings on the landings while preserving the minimum run in short cores.
  const extra = atrium ? 0 : Math.min(0.23, Math.max(0, (d-b-4.25)/2));
  const hole = [a+inset,b+1.4+extra,atrium ? c-inset : a+inset+1.45,d-1.35-extra];
  if (hole[2]-hole[0] < 1.4 || hole[3]-hole[1] < 1.5 || c-hole[2] < 0.3) throw new Error("Core or atrium too small " + id);
  const [x,z,X,Z] = hole;
  const flight = (name, y) => {
    prefabs.push({ id:id+"_"+name, type:"stairs", from:[x+0.72,y,z],
      to:[x+0.72,y+H,Z], steps:Math.ceil(H/0.18), width:1.34 });
  };
  // Only the active level is dressed. Through an atrium, the other gallery edges remain visible
  // down to the true base and up to the roof, including when a shot starts on an intermediate floor.
  const below = room.shaft ? room.floor - room.shaft.bottom : 1;
  const above = room.shaft ? room.shaft.top - room.floor : 1;
  if (down) {
    remove.add("floor_"+id);
    ring(prefabs, id+"_gallery", rect, hole, 0, false);
    rails(box, hole, 0, up ? "through" : "top");
    wallLoop(box, rect, -below*H, 0);
    prefabs.push(panel(id+"_lower",rect,-below*H));
    for (let i=1; i<=below; i++) {
      flight(i === 1 ? "down" : "down_"+i, -i*H);
      if (i < below) {
        ring(prefabs, id+"_below_"+i, rect, hole, -i*H, false);
        rails(box,hole,-i*H,"through");
      }
    }
  }
  if (up) {
    remove.add("ceil_"+id);
    wallLoop(box, rect, H-0.14, (above+1)*H-0.15);
    prefabs.push(panel(id+"_cap", rect, (above+1)*H-0.12, true));
    for (let i=1; i<=above; i++) {
      ring(prefabs, id+"_soffit_"+i, rect, hole, i*H-0.12, true);
      ring(prefabs, id+"_landing_"+i, rect, hole, i*H, false);
      rails(box, hole, i*H, i < above || storey.continuesAbove?.includes(up.between[1]) ? "through" : "top");
      flight(i === 1 ? "up" : "up_"+i, (i-1)*H);
    }
  }
  return hole;
}
