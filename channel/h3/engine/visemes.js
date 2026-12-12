// One code per 30 Hz frame. Half width, gap, upper teeth, tongue height,
// amount of rounding. Teeth and tongue heights are fractions of the opening.
const shapes = {
  R:[31,0,0,0,0], M:[42,0,0,0,0], F:[36,14,.78,0,.05],
  A:[42,63,.16,.24,.48], E:[53,23,.44,.08,.1], O:[29,51,.04,0,1],
  U:[17,27,0,0,1], L:[36,34,.23,.8,.3], S:[44,13,.65,0,.1],
  C:[27,21,.45,.06,.76], T:[37,21,.24,.66,.1], D:[35,19,.4,.12,.14],
};
export const VISEMES = Object.freeze(Object.keys(shapes));

export function sampleViseme(win,t) {
  if (typeof win?.visemes !== "string" || t<win.t0 || t>=win.t1) return null;
  const frame=(t-win.t0)*30;
  const index=Math.floor(frame + 1e-7);
  const code=win.visemes[index];
  if(!shapes[code]) return null;
  const next=win.visemes[index+1] ?? "R";
  const after=win.visemes[index+2] ?? "R";
  // Start preparing the next sound one frame early. Keep closures fully sealed.
  const k=code==="M" ? 0 : next==="M" ? .68 : next!==code ? .35+.4*(frame-index) : after!==code ? .12 : 0;
  const to=next===code && after!==code ? after : next;
  return { code, values:shapes[code].map((v,i)=>v+((shapes[to]?.[i] ?? v)-v)*k) };
}

export function drawViseme(sample,level,pose,{ctx,cy,stroke,ink}) {
  const [width,gap,teeth,tongue,round]=sample.values;
  const w=width*(1+(pose[6]-32)*.006);
  const h=gap*(.71+.095*level+pose[7]*.0025);
  const drop=pose[8]*(1-.86*round)*.67;
  const skew=pose[9]*.45;
  if(h<3 || sample.code==="M"){
    stroke(256-w,cy+drop-skew,256+w,cy+drop+skew,sample.code==="M"?15:11,ink,256,cy-drop);
    return;
  }
  const top=cy-h*.33;
  const edge=top+h*(.21+.28*round)+drop;
  const path=()=>{
    ctx.beginPath();
    ctx.moveTo(256-w,edge-skew);
    ctx.quadraticCurveTo(256-w*.84,top,256,top);
    ctx.quadraticCurveTo(256+w*.84,top,256+w,edge+skew);
    ctx.quadraticCurveTo(256+w*.84,top+h,256,top+h);
    ctx.quadraticCurveTo(256-w*.84,top+h,256-w,edge-skew);
    ctx.closePath();
  };
  path();
  ctx.fillStyle="#331714";
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle="#fff6e6";
  ctx.fillRect(256-w,top-1,2*w,1+teeth*h);
  if(tongue>.03) {
    ctx.fillStyle="#b85b52";
    ctx.beginPath();
    ctx.ellipse(256,top+h,w*.57,h*tongue,0,0,Math.PI*2);
    ctx.fill();
  }
  ctx.restore();
  path();
  ctx.strokeStyle=ink;
  ctx.lineWidth=8;
  ctx.stroke();
}
