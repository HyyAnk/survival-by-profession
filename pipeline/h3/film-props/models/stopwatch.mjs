export const meta = {
  id: "stopwatch", author: "codex-timer", kit: 2, group: "item", status: "review",
  title: "Bayfront meet stopwatch",
  params: { variant: { list: ["meet"] }, state: { list: ["new", "worn", "alarm"] } },
  defaults: { variant: "meet", state: "new", seed: 1 },
  anchors: ["grip_r", "screen", "wrist"],
  samples: [
    { name: "Race timer", variant: "meet", state: "new", seed: 1 },
    { name: "After use", variant: "meet", state: "worn", seed: 2 },
    { name: "Alarm", variant: "meet", state: "alarm", seed: 3 },
  ],
};

const front = [0, 0, 1];
const up = [0, 1, 0];
const wrist = [0, -0.09, 0];
const yellow = "plastic_yellow";

// One continuous cord through a pinched rubber ferrule. Its opening follows the
// wrist anchor rather than the grip, which lies in the body of the stopwatch.
function cord(k) {
  k.torus(wrist, 0.047, 0.0036, yellow, {axis:"z", seg:[24,12,6][k.lod], tubeSeg:k.lod ? 4 : 6, lod:2});
  k.box([0,-0.052,0], [0.018,0.012,0.012], "rubber", {lod:1});
  for (const y of [-0.053,-0.049]) k.box([0,y,0.006], [0.014,0.002,0.003], "metal_dark", {lod:0});
}

function plunger(k, name, x, cap) {
  const pivot = [x,0.032,0];
  k.cyl([x,0.026,0], 0.010, 0.009, "rubber", {lod:1,seg:k.lod ? 6 : 10});
  k.joint(name, {kind:"slide",pivot,axis:[0,-1,0],min:0,max:0.003}, () => {
    k.cyl(pivot, 0.006, 0.009, "metal", {lod:1,seg:6});
    k.cyl([x,0.039,0], 0.009, 0.006, cap, {lod:1,seg:k.lod ? 6 : 12,rTop:0.008});
    for (const dx of [-0.0035,0,0.0035])
      k.box([x+dx,0.044,0], [0.002,0.002,0.009], cap, {lod:0});
  });
}

function casework(k, worn) {
  k.limb([0,-0.006,-0.011], [0,-0.006,0.007], 0.042, yellow, {seg:[16,10,4][k.lod],lod:2});
  k.limb([0,-0.006,-0.011], [0,-0.006,-0.015], 0.017, "metal_dark", {seg:12,lod:0});
  k.box([0,-0.008,-0.015], [0.019,0.004,0.003], "rubber", {lod:0});
  for (const side of [-1,1]) {
    k.limb([side*0.029,0.015,-0.011], [side*0.029,0.015,-0.0145], 0.0025, "chrome", {seg:6,lod:0});
    for (let i=0; i<4; i++)
      k.box([side*0.04,-0.013+i*0.006,0], [0.004,0.003,0.015], "rubber", {lod:0});
    if (worn) {
      k.limb([side*0.028,-0.025,0.007], [side*0.034,-0.016,0.007], 0.0024, "canvas", {seg:5,lod:1});
      k.box([side*0.033,0.014,0.007], [0.005,0.004,0.003], "chrome", {lod:0});
    }
  }
}

function face(k, alarm) {
  if (k.lod === 2) return;
  for (const x of [-0.0295,0.0295])
    k.box([x,-0.008,0.0115], [0.005,0.024,0.010], "screen_off", {lod:1});
  for (const y of [-0.013,0.016])
    k.box([0,y,0.0115], [0.064,0.005,0.010], "screen_off", {lod:1});
  k.box([0,-0.008,0.011], [0.054,0.024,0.009], alarm ? "screen_on" : "glass", {lod:1,skip:["-z"]});
  k.limb([0,0.026,0.007], [0,0.026,0.011], 0.0037, alarm ? "light_red" : "plastic_red", {seg:8,lod:0});
  for (let i=-2; i<=2; i++) {
    const h = 0.010 - 0.002*Math.abs(i);
    k.box([i*0.005,-0.024-h/2,0.007], [0.0025,h,0.003], "rubber", {lod:0});
  }
}

export function build(k, p) {
  k.grip("grip_r", [0,0,0], up, [1,0,0]);
  k.point("screen", [0,0.004,0.016], front, {kind:"screen", size:[0.052,0.020], up});
  k.point("wrist", wrist, front, {up});
  casework(k, p.state === "worn");
  cord(k);
  plunger(k, "reset", -0.022, "plastic_black");
  plunger(k, "start", 0.022, "plastic_red");
  face(k, p.state === "alarm");
}
