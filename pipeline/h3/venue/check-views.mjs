import { dressingApi } from "../compile/dressing.mjs";

// The authored fit-out is installed after the first camera pass. Keep the original
// composition unless a tall object obscures the foreground of a review angle.
export function clearReviewViews(shots, world, room, [actorX, actorZ]) {
  const [left, back, right, front] = room.rect;
  const boxes = dressingApi.footprints(world.prefabs).filter(f => !f.door && f.y + f.h >= 1.3);
  for (const sp of world.prefabs) for (const {p,s} of sp.colliders || []) {
    if (p && s && p[1]+s[1]/2 >= 1.3)
      boxes.push({x:p[0],z:p[2],y:p[1]-s[1]/2,h:s[1],hw:s[0]/2,hd:s[2]/2});
  }
  return shots.map((shot, index) => {
    const [x, y, z] = shot.pos0;
    const [tx, ty, tz] = shot.look0;
    function clear(cx, cz) {
      for (let i=0; i<=8; i++) {
        const t=i/16, px=cx+(tx-cx)*t, py=y+(ty-y)*t, pz=cz+(tz-cz)*t;
        if (boxes.some(b => py>=b.y-.08 && py<=b.y+b.h+.08 &&
          Math.abs(px-b.x)<b.hw+.13 && Math.abs(pz-b.z)<b.hd+.13)) return false;
        if (index===3 && Math.hypot(px-actorX,pz-actorZ)<.42) return false;
      }
      return true;
    }
    if (clear(x,z)) return shot;
    const distance = Math.hypot(x-tx,z-tz);
    for (const step of [1,2,3,4,5,6,7,8]) for (const side of [1,-1]) {
      const a = Math.PI*step*side/8;
      const cx = Math.min(right-.45,Math.max(left+.45,tx+(x-tx)*Math.cos(a)-(z-tz)*Math.sin(a)));
      const cz = Math.min(front-.45,Math.max(back+.45,tz+(x-tx)*Math.sin(a)+(z-tz)*Math.cos(a)));
      if (Math.hypot(cx-tx,cz-tz)<distance*.55 || !clear(cx,cz)) continue;
      const pos = [cx,y,cz];
      return {...shot,pos0:pos,pos1:pos};
    }
    return shot;
  });
}
