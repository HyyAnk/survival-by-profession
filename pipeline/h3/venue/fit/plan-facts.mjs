import {encloses} from "../lot-geometry.mjs";

const validRect = r => Array.isArray(r) && r.length===4 && r.every(Number.isFinite) && r[2]>r[0] && r[3]>r[1];
const features = ["glazedGallery","visibleStairs","hiddenBasement","rooftopPool","interchange"];

function checkGeometry(id,g) {
  if (!g || typeof g!=="object" || Array.isArray(g) ||
      features.some(k=>g[k]!==undefined && typeof g[k]!=="boolean") ||
      (g.clearHeight!==undefined && (!Number.isFinite(g.clearHeight) || g.clearHeight<=0)) ||
      (g.props!==undefined && (!Array.isArray(g.props) || g.props.some(p=>typeof p!=="string"))) ||
      (g.obstacles!==undefined && (!Array.isArray(g.obstacles) ||
        g.obstacles.some(o=>!validRect(o?.rect) || (o.movable!==undefined && typeof o.movable!=="boolean")))))
    throw new TypeError("Invalid geometry for "+id);
}

function sharedEdge([a,b,c,d],[x,z,X,Z]) {
  return ((a===X || c===x) && Math.min(d,Z)>Math.max(b,z)) ||
    ((b===Z || d===z) && Math.min(c,X)>Math.max(a,x));
}

export function planFacts({plan,geometry={}}) {
  const rooms=new Map(), levels=new Set(), findings=[];
  if (typeof plan?.site!=="string" || !plan.site.trim() || !Array.isArray(plan.floors) || !plan.floors.length)
    throw new TypeError("A site and floors are required on each plan");
  for (const {level,rooms:entries} of plan.floors) {
    if (!Number.isSafeInteger(level) || levels.has(level) || !Array.isArray(entries) || !entries.length)
      throw new TypeError("Invalid or duplicate level "+level);
    levels.add(level);
    for (const r of entries) {
      if (typeof r.id!=="string" || !r.id.trim() || r.id==="outside" || rooms.has(r.id) || !validRect(r.rect)) throw new TypeError("Invalid room "+r.id);
      const [x,z,X,Z]=r.rect;
      if (r.floor!==undefined && r.floor!==level) findings.push("Floor mismatch: "+r.id);
      for (const other of rooms.values()) if (other.floor===level) {
        const [a,b,c,d]=other.rect;
        if (Math.min(X,c)-Math.max(x,a)>.001 && Math.min(Z,d)-Math.max(z,b)>.001)
          findings.push("Overlapping rooms: "+r.id+" and "+other.id);
      }
      const facts=Object.hasOwn(geometry,r.id)?geometry[r.id]:{};
      checkGeometry(r.id,facts);
      rooms.set(r.id,{...r,floor:level,facts});
    }
  }
  for (const key of Object.keys(geometry)) if (!rooms.has(key)) throw new TypeError("Unknown geometry room "+key);
  const {shell}=plan;
  const storeys=[...levels].filter(n=>n>=0);
  const height=plan.storeyHeight;
  if (height!==undefined && (!Number.isFinite(height) || height<=0)) throw new TypeError("Invalid storey height");
  if (shell?.poly!==undefined && (!Array.isArray(shell.poly) || shell.poly.length<3 ||
      shell.poly.some(v=>!Array.isArray(v) || v.length!==2 || !v.every(Number.isFinite))))
    throw new TypeError("Invalid shell polygon");
  if ((shell?.height!==undefined && (!Number.isFinite(shell.height) || shell.height<=0)) ||
      (shell?.floors!==undefined && (!Number.isSafeInteger(shell.floors) || shell.floors<=0)))
    throw new TypeError("Invalid shell height or floors");
  const count=Math.max(...storeys)+1;
  if (count>shell?.floors || count*height>shell?.height) findings.push("Plan exceeds shell levels or height");
  if (shell?.poly) for (const r of [...rooms.values(),...(plan.campus?.buildings||[])])
    if (!encloses(shell.poly,r.rect)) findings.push("Outside shell: "+r.id);
  const edges=[],doors=plan.doors||[],vertical=plan.verticalLinks||[];
  const ids=new Set();
  for (const e of [...doors,...vertical]) {
    if (!e?.id || ids.has(e.id) || !Array.isArray(e.between) || e.between.length!==2)
      throw new TypeError("Invalid or duplicate link "+e?.id);
    ids.add(e.id);
    if ([e.width,e.height,e.rise].some(n=>n!==undefined && (!Number.isFinite(n) || n<=0)))
      findings.push("Invalid dimensions: "+e.id);
    const [a,b]=e.between||[];
    const A=rooms.get(a), B=rooms.get(b);
    if (!A || (b!=="outside" && !B) || a===b) throw new TypeError("Invalid link "+e.id);
    if (vertical.includes(e)) {
      if (!B || Math.abs(A.floor-B.floor)!==1 || !["lift","stairs"].includes(e.kind) ||
          A.rect.some((v,i)=>Math.abs(v-B.rect[i])>.001) ||
          (e.rise!==undefined && height!==undefined && Math.abs(e.rise-height)>.001))
        findings.push("Invalid floor connection: "+e.id);
    } else if (B && (A.floor!==B.floor || !sharedEdge(A.rect,B.rect)))
      findings.push("Invalid shared wall: "+e.id);
    if (!["locked","blocked","sealed"].includes(e.state) && e.width!==0) edges.push(e);
  }
  return {rooms,levels,storeys,edges,doors,vertical,findings,height};
}

export function resolveRoom(rooms,name) {
  if (!name) return null;
  if (rooms.has(name)) return rooms.get(name);
  const normalized=String(name).trim().toLowerCase();
  const matches=[...rooms.values()].filter(r=>[r.name,r.id,...(r.words||[])].some(w=>w?.toLowerCase()===normalized));
  return matches.length===1 ? matches[0] : null;
}

// A request for an actor path can target a room, mark, or one side of a named door.
function endpoints(facts,id) {
  if (id==="outside") return [id];
  const room=resolveRoom(facts.rooms,id);
  if (room) return [room.id];
  const marks=[...facts.rooms.values()].filter(r=>r.marks?.some(m=>(m.id??m[0])===id));
  if (marks.length===1) return [marks[0].id];
  return facts.edges.find(e=>e.id===id)?.between.filter(r=>r!=="outside")||[];
}

export function routeExists(facts,{from,to,via}) {
  const goals=endpoints(facts,to);
  const queue=endpoints(facts,from).map(room=>({room,hit:!via||via===room}));
  const visited=new Set();
  for (const {room,hit} of queue) {
    const key=JSON.stringify([room,hit]);
    if (visited.has(key)) continue;
    visited.add(key);
    if (goals.includes(room) && hit) return true;
    if (room==="outside" && from!=="outside") continue;
    for (const edge of facts.edges) if (edge.between.includes(room)) {
      const next=edge.between.find(r=>r!==room);
      if (next==="outside" && to!=="outside") continue;
      if (["stairs","lift"].includes(via) && facts.vertical.includes(edge) && via!==edge.kind) continue;
      queue.push({room:next,hit:hit||[edge.id,edge.kind,next].includes(via)});
    }
  }
  return false;
}

export function volume(facts,room) {
  const base=room.kind==="gallery" ? facts.rooms.get(room.atrium) : room;
  const layers=[base||room];
  if (base?.kind==="atrium" && !base.outdoor) {
    for (let level=base.floor+1;level<base.floor+facts.levels.size;level++) {
      const gallery=[...facts.rooms.values()].find(r=>r.floor===level && r.kind==="gallery" &&
        r.atrium===base.id && r.rect.every((v,i)=>v===base.rect[i]));
      if (!gallery) break;
      layers.push(gallery);
    }
  }
  return layers.includes(room)?layers:[room];
}
