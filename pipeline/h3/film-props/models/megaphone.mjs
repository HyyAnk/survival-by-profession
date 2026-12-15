// The grip is the origin. Both bells face +Z, with the microphone at the back.
export const meta = {
  id: "megaphone", kit: 2, group: "item", author: "codex-horn", status: "review",
  title: "Portable loudhailer",
  params: {
    variant: { list: ["portable", "depot"] },
    state: { list: ["new", "worn", "broken"] },
  },
  defaults: { variant: "portable", state: "new", seed: 1 },
  anchors: ["grip_r", "mouth", "speaker", "strap"],
  samples: [
    { name: "Pool official", variant: "portable" },
    { name: "Pool official after evacuation", variant: "portable", state: "worn" },
    { name: "Depot marshal", variant: "depot" },
    { name: "Dropped at the crossing", variant: "depot", state: "broken" },
  ],
};

const shapes = {
  portable: { y: .106, mouth: -.08, lip: .205, throat: .051, radius: .086, body: .042, sag: .12 },
  depot: { y: .119, mouth: -.1, lip: .242, throat: .075, radius: .104, body: .052, sag: .15 },
};

// Sweep two semicircular walls. The inside and outside have opposite winding,
// so a view into the bell shows a real recess without two-sided materials.
function bell(k, shape, shell, damaged) {
  const { y, throat, lip, radius, body } = shape;
  const blue = "plastic_blue";
  const ring = [20, 8, 4][k.lod];
  const rim = damaged ? "metal_dark" : blue;
  const n = ring / 2;
  for (const side of [-1, 1]) {
    const section = i => {
      const r = i ? radius : body * .89;
      const arc = rr => Array.from({length: n + 1}, (_, j) => {
        const a = Math.PI * j / n;
        return [side * rr * Math.sin(a), rr * Math.cos(a)];
      });
      return [...arc(r), ...arc(r - .004).reverse()];
    };
    k.loft([[0,y,throat],[0,y,lip]], section, shell, { caps:false, lod:2 });
  }
  k.limb([0,y,lip-.014],[0,y,lip],radius-.001,rim,{rEnd:radius+.005,caps:false,seg:ring,lod:2});
  k.torus([0,y,lip],radius,.007,rim,{axis:"z",seg:ring,tubeSeg:k.lod ? 4 : 6,lod:1});

  const tip = damaged ? throat+.036 : lip-.036;
  k.limb([0,y,throat],[0,y,tip],body*.55,"plastic_white",{rEnd:.014,seg:8,lod:1});
  k.limb([0,y,tip],[0,y,tip+.008],.014,damaged ? "soot" : blue,{seg:12,lod:0});
  if (damaged) {
    k.limb([.01,y,tip],[.023,y-.023,tip+.035],.003,"plastic_red",{lod:0,seg:5});
    k.limb([.006,y,tip],[-.013,y-.019,tip+.021],.003,"rubber",{lod:0,seg:5});
  }
}

function handle(k, shape, broken) {
  const {y, body, sag} = shape;
  k.grip("grip_r",[0,0,0],[0,1,0],[1,0,0]);
  k.limb([0,-.064,-.009],[0,y-body+.012,.01],.016,"rubber",{rEnd:.021,seg:[12,6,4][k.lod],lod:2});
  k.limb([0,-.067,-.009],[0,-.055,-.009],.021,"plastic_blue",{seg:12,lod:0});
  for (let i=0; i<4; i++) {
    k.torus([0,-.04+i*.014,-.005+i*.002],.017,.0025,"plastic_black",{axis:"y",seg:10,tubeSeg:4,lod:0});
  }
  k.joint("talk",{kind:"slide",axis:[0,0,-1],pivot:[0,.034,.023],min:0,max:.005},()=>{
    k.box([0,.016,.022],[.017,.034,.014],broken ? "metal" : "plastic_red",{lod:1});
  });
  const loop = [[.012,.065,-.02],[.039,-.046,-.052],[.053,-sag+.014,-.054],
    [.044,-sag,-.027],[.027,-sag+.008,.003],[.013,-.056,-.006]];
  k.loft(loop,[[-.006,-.002],[.006,-.002],[.006,.002],[-.006,.002]],"car_11",{lod:1});
  k.point("strap",loop[3],[0,-1,0]);
}

function microphone(k, shape, depot, worn) {
  const {y, mouth, body, throat} = shape;
  k.limb([0,y,mouth+.014],[0,y,throat+.002],body,"plastic_blue",
    {rEnd:body*.94,seg:[16,8,5][k.lod],lod:2});
  k.limb([0,y,mouth],[0,y,mouth+.015],body*.74,"rubber",{rEnd:body,seg:12,lod:0});
  k.limb([0,y,mouth-.003],[0,y,mouth+.001],body*.6,"metal_dark",{seg:12,lod:0});
  for (let i=-2; i<=2; i++)
    k.box([0,y+i*.008-.002,mouth-.004],[body*.92-.004*Math.abs(i),.004,.004],"rubber",{lod:0});
  k.limb([0,y,throat-.016],[0,y,throat-.006],body+.001,"car_11",{seg:12,lod:0});
  if (depot) {
    k.box([0,y+body-.007,-.003],[.064,.025,.099],"plastic_white",{lod:1});
    for (const z of [-.037,.03])
      k.box([0,y+body+.017,z],[.023,.029,.017],"rubber",{lod:0});
    k.limb([0,y+body+.045,-.045],[0,y+body+.045,.038],.01,"rubber",{seg:8,lod:0});
    for (const side of [-1,1]) k.limb([side*.044,y,-.032],[side*.056,y,-.032],.014,"metal",{seg:8,lod:0});
  }
  if (worn) for (const side of [-1,1]) {
    k.box([side*body*.975,y-.002,.002],[.004,.006,.039],"chrome",{lod:0});
    k.box([side*body*.955,y+.008,-.01],[.004,.004,.022],"bark_light",{lod:0});
  }
}

export function build(k,p) {
  k.ground(-1);
  const shape = shapes[p.variant];
  const worn = p.state !== "new", broken = p.state === "broken";
  k.point("mouth",[0,shape.y,shape.mouth-.006],[0,0,-1]);
  k.point("speaker",[0,shape.y,shape.lip+.007],[0,0,1]);
  microphone(k,shape,p.variant === "depot",worn);
  handle(k,shape,broken);
  bell(k,shape,worn ? "bark_light" : "plastic_white",broken);
}
