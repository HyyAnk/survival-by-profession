import { drawViseme } from "./visemes.js";

// Film portrait controls in the 512px face space. Inner/outer brow heights, arch,
// asymmetry, lid aperture, sclera, mouth half-width, opening, corner drop and skew.
const poses = {
  calm:       [66,66, 0, 0,1,   0,32, 0, 0, 0],
  focused:    [50,72, 7, 3,.82, 0,36, 0, 2, 0],
  curious:    [82,71,20, 9,1,  .3,19,17, 0, 4],
  skeptical:  [62,67,13,18,.72, 0,30, 0, 2,10],
  smile:      [68,70, 8, 2,.94, 0,39, 0,-15,2],
  happy:      [73,69,18, 0,.05, 0,47,48,-12,0],
  relieved:   [78,58, 5, 3,.61, 0,34, 0,-12,0],
  hopeful:    [82,62,12, 2,1,  .2,37,14, -8,2],
  sad:        [84,49, 9,-3,.76, 0,38, 0, 12,0],
  disappointed:[72,54,4, 8,.6,  0,35, 0,  5,5],
  despair:    [95,52,12, 4,.42,.3,45,32, 15,0],
  grieving:   [88,47, 8,-4,0,   0,38, 8, 14,2],
  worried:    [87,60,10, 6,.92, 0,31, 0,  9,3],
  uneasy:     [77,63,14,10,.82,.3,26, 9,  4,7],
  surprised:  [91,88,26, 0,1,   1,19,36,  1,0],
  panic:      [99,65,18, 6,1,   1,29,44,  6,1],
  annoyed:    [54,69, 4,10,.65, 0,33, 0,  4,7],
  grim:       [40,64, 5,-4,.68, 0,38, 0, 10,0],
  furious:    [36,81,10, 4,.75,.4,51,21,  9,0],
  shout:      [39,83, 9, 0,.88, 0,50,70,  7,0],
  exhausted:  [58,51, 2, 4,.38, 0,29,17,  4,1],
  pain:       [58,78, 9, 9,.06, 0,44,20, 11,6],
  determined: [45,75, 8, 0,.84, 0,41, 0,  2,0],
  dazed:      [76,72, 4,13,.76,.8,21,23,  1,6],
};
export const HUMAN_POSES = Object.freeze(Object.keys(poses));
const unit = x => Math.max(0, Math.min(1, x));
const mix = (a,b,k) => a + (b-a)*k;

export function expressionAt(track, previous, t, blink = false) {
  const fade = Number.isFinite(track.fade) ? Math.max(0,track.fade) : 0.18;
  const u = fade ? unit((t-track.t0)/fade) : 1;
  const from = track.from ?? (previous?.t1 === track.t0 ? previous.expr : "calm");
  return { from, blend: u*u*(3-2*u), blink,
    intensity: Number.isFinite(track.intensity) ? unit(track.intensity) : 1,
    fromIntensity: Number.isFinite(previous?.intensity) ? unit(previous.intensity) : 1 };
}

export function poseValues(name, layer = {}) {
  if (!Object.hasOwn(poses,name)) return null;
  const start = Object.hasOwn(poses,layer.from) ? poses[layer.from] : poses.calm;
  return poses[name].map((value,i) => mix(
    mix(poses.calm[i],start[i],unit(layer.fromIntensity ?? 1)),
    mix(poses.calm[i],value,unit(layer.intensity ?? 1)),unit(layer.blend ?? 1)));
}

function paintEye(v, layer, {ctx,cx,cy,side,stroke,ell,ink}) {
  const [inner,outer,arch,tilt,open,white] = v;
  const aperture = open * (1 - unit(Number(layer.blink || 0)));
  const y = cy + (1-aperture)*7;
  if (aperture < .12) {
    stroke(cx-26,y,cx+26,y,12,ink,cx,y+(v[8]<0?-23:13));
  } else {
    const r = 37 * aperture;
    if (white > .1) ell(ctx,cx,y,26+5*white,r+3*white,"#fbfaf6",7);
    const rx = 25 - white * (inner > 95 ? 12 : 8);
    const ry = r*(1-.49*white);
    const x = cx + (layer.gazeX ?? 0)*(1-white*.4);
    const pupilY = y + (layer.gazeY ?? 0)*aperture;
    ell(ctx,x,pupilY,rx,ry,ink);
    if (ry > 9) ell(ctx,x+rx*.29,pupilY-ry*.38,5,Math.min(7,ry*.32),"#fff");
  }
  const a = cy-outer-side*tilt, b = cy-inner-side*tilt;
  stroke(cx+side*44,a,cx-side*40,b,22,ink,cx,(a+b)/2-arch);
}

function paintMouth(v, level, {ctx,cy,stroke,ink}) {
  const [, , , , , ,width,gap,drop,skew] = v;
  const w = level ? (22+level*6)*(.64+width*.01) : width;
  const h = level ? (11+gap*.08)*level : gap;
  const c = drop * (level ? .6 : 1);
  if (h < 4) {
    stroke(256-w,cy+c-skew,256+w,cy+c+skew,12,ink,256,cy-c);
    return;
  }
  const y = cy-h*.28;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(256-w,y+c-skew);
    ctx.quadraticCurveTo(256,y-c-h*.14,256+w,y+c+skew);
    ctx.quadraticCurveTo(256+w*.86,y+h,256,y+h);
    ctx.quadraticCurveTo(256-w*.86,y+h,256-w,y+c-skew);
    ctx.closePath();
  };
  path();
  ctx.fillStyle="#381916";
  ctx.fill();
  if (h>18) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle="#f6ede2";
    ctx.fillRect(256-w,y-h,w*2,h*1.19);
    ctx.fillStyle="#a45048";
    ctx.beginPath();
    ctx.ellipse(256,y+h,w*.63,h*.31,0,0,Math.PI*2);
    ctx.fill();
    ctx.restore();
    path();
  }
  ctx.strokeStyle=ink;
  ctx.lineWidth=8;
  ctx.stroke();
}

export function performanceFace(name, level, layer = {}) {
  const v = poseValues(name, layer);
  if (!v) return null;
  const cue = layer.acting;
  if (cue && Object.hasOwn(poses,cue.pose)) {
    for (let i=0;i<v.length;i++) v[i]=mix(v[i],poses[cue.pose][i],cue.weight);
    // Keep a listener's mouth at rest. A reaction is never a second voice.
    if (cue.listening) v[7]=Math.min(12,v[7]);
    level *= cue.volume;
  }
  return {
    drawEye: tools => paintEye(v,layer,tools),
    drawMouth: tools => layer.viseme ? drawViseme(layer.viseme,level,v,tools) : paintMouth(v,level,tools),
  };
}
