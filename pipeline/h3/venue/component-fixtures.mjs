// Normalized local geometry. Origins are floor centre, with a front at +Z.
// Box arguments are centre x/y/z, then width/height/depth in fractions of the envelope.
function plumbing({ kind, box, color, slots:s }) {
  if (kind === "toilet") {
    box(0,.195,-.035,.69,.39,.56,color);
    box(0,.47,.08,1,.16,.84,color);
    box(0,.56,.11,.74,.02,.55,s.glass_dark);
    box(0,.775,-.36,.91,.45,.28,color);
    box(.28,.89,-.205,.18,.045,.03,s.chrome);
    return;
  }
  box(0,.35,-.12,.4,.7,.54,color);
  box(0,.775,0,1,.15,1,color);
  box(0,.854,.04,.78,.008,.6,s.glass);
  box(0,.925,-.36,.055,.15,.08,s.chrome);
  box(0,.982,-.215,.06,.036,.21,s.chrome);
}

function wallFitting({ kind, box, decal, color, slots:s, size }) {
  switch (kind) {
    case "socket":
      box(0,.5,-.18,1,1,.64,color);
      for (const x of [-.17,.17]) box(x,.5,.32,.1,.34,.36,s.metal_dark);
      break;
    case "ac":
      box(0,.5,-.075,1,1,.85,color);
      box(0,.23,.4,.91,.28,.1,s.metal_dark);
      for (const y of [.2,.3]) box(0,y,.475,.87,.028,.05,s.metal);
      box(.39,.64,.445,.08,.05,.09,s.light_blue);
      break;
    case "notice_board":
      box(0,.5,0,1,1,1,color);
      decal("cork",0,.5,.5,.94,.9);
      for (const x of [-.29,0,.29]) decal("notice",x,.57+x*.24,.5+.012/size[2],.215,.49);
      break;
    case "paper": case "dust":
      decal(kind === "paper" ? "paper" : "stain",0,0,0,1,1,true,kind === "dust" ? .46 : .98);
      break;
    case "crack":
      decal("crack",0,.5,0,1,1);
      break;
    case "rail": {
      const n = Math.max(2, Math.ceil(size[0] / 1.1) + 1);
      for (let i=0; i<n; i++) box(-.48+.96*i/(n-1),.477,0,.028,.954,.7,color);
      box(0,.977,0,1,.046,1,color);
      break;
    }
  }
}

function retail({ kind, box, slots:s, color, roll, condition }) {
  if (kind === "checkout") {
    box(0,.338,0,.92,.676,.88,color);
    box(0,.7,0,1,.048,1,s.metal_dark);
    box(-.18,.78,0,.045,.112,.04,s.plastic_black);
    box(-.18,.918,0,.24,.164,.075,s.plastic_black);
    box(-.18,.918,.054,.21,.126,.033,condition === "broken" ? s.screen_off : s.screen_on);
    box(.23,.764,.08,.16,.08,.25,s.metal);
    return;
  }
  if (kind === "printer") {
    box(0,.42,-.04,1,.84,.92,color);
    box(0,.92,-.16,.82,.16,.61,s.metal);
    box(0,.47,.438,.75,.18,.036,s.metal_dark);
    box(0,.44,.478,.64,.06,.044,s.paper);
    return;
  }
  box(0,.5,-.06,1,1,.88,color);
  if (kind === "fridge") {
    for (const [y,h] of [[.325,.628],[.826,.33]]) {
      box(0,y,.431,.975,h,.102,s.wall_a);
      box(-.387,y,.49,.045,.135,.045,s.metal_dark);
    }
    return;
  }
  box(-.1,.586,.415,.7,.693,.07,s.glass_dark);
  const products = [s.plastic_blue,s.plastic_red,s.plastic_yellow,s.paper,s.accent];
  for (let i=0;i<4;i++) for (let j=0;j<4;j++)
    box(-.35+i*.165,.35+j*.155,.472,.115,.104,.044,products[(i+j*2+roll)%products.length]);
  box(.355,.6,.42,.14,.37,.08,s.metal_dark);
  box(.355,.73,.474,.115,.047,.028,condition === "broken" ? s.screen_off : s.light_blue);
  box(-.1,.13,.415,.55,.086,.07,s.plastic_black);
}

export function fixtureGeometry(ctx) {
  if (["toilet","basin"].includes(ctx.kind)) plumbing(ctx);
  else if (["checkout","printer","vending","fridge"].includes(ctx.kind)) retail(ctx);
  else wallFitting(ctx);
}
