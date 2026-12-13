// Local English SAPI reference -> stage recording. The guide is never mixed into the film.
// 60 Hz log spectral bands and loudness, normalised separately for the two voices.
const RATE = 60;
const bands = [210,350,520,730,970,1250,1580,1990,2490,3100,3850,4700];
const sapi = ["R","A","A","O","E","E","E","U","O","A","O","A","D","U","L","S","C","T","F","D","D","M"];

function features(wav, t0, t1) {
  const n = Math.ceil((t1-t0)*RATE);
  const hop = wav.sr/RATE;
  const width = Math.round(hop*1.65);
  const window = Float32Array.from({length:width},(_,k)=>.5-.5*Math.cos(2*Math.PI*k/width));
  const coeff = bands.map(f=>2*Math.cos(2*Math.PI*f/wav.sr));
  const frames = [];
  let peak = 1e-9;
  for(let i=0;i<n;i++){
    const start = Math.round(t0*wav.sr+(i+.5)*hop-width/2);
    const samples = window.map((w,k)=>w*(wav.x[start+k] || 0));
    const power = samples.reduce((a,x)=>a+x*x,0);
    peak=Math.max(peak,power);
    const row = coeff.map(c=>{
      let a=0,b=0;
      for(const x of samples) { const y=x+c*a-b; b=a; a=y; }
      return Math.log(.002+(a*a+b*b-c*a*b)/(power+1e-9));
    });
    frames.push({row,power});
  }
  for(const f of frames) {
    const energy = Math.max(-6,Math.log(f.power/peak));
    f.row=f.row.map(x=>energy<=-6 ? 0 : x*.24);
    f.row.push(energy*.72);
  }
  return frames.map(f=>f.row);
}

// Monotone dynamic time warping. A band and duration limit bound CPU/memory on bad input.
function timeMap(source, target) {
  const n=source.length, m=target.length;
  const path=new Uint8Array(n*m);
  let prev=new Float64Array(m+1).fill(Infinity);
  prev[0]=0;
  for(let i=0;i<n;i++){
    const row=new Float64Array(m+1).fill(Infinity);
    const center=(i+.5)*m/n, radius=Math.max(12,m*.25,m/n);
    for(let j=Math.max(0,Math.floor(center-radius));j<Math.min(m,center+radius);j++){
      let cost=prev[j], step=0;
      if(prev[j+1]+.75<cost){ cost=prev[j+1]+.75; step=1; }
      if(row[j]+.75<cost){ cost=row[j]+.75; step=2; }
      for(let k=0;k<source[i].length;k++) cost+=(source[i][k]-target[j][k])**2;
      row[j+1]=cost+Math.abs(i/n-j/m)*7;
      path[i*m+j]=step;
    }
    prev=row;
  }
  const map=new Int32Array(m);
  for(let i=n-1,j=m-1;i>=0 && j>=0;){
    map[j]=i;
    const step=path[i*m+j];
    if(step!==2) i--;
    if(step!==1) j--;
  }
  return map;
}

export function alignVisemes(guide, events, wav, {t0,t1,env}) {
  const duration = guide.x.length/guide.sr;
  if (!events?.length || !env || !/[123]/.test(env) || !(t1>t0) || t1-t0>45 || !duration || duration>60) return null;
  const source=features(guide,0,duration), target=features(wav,t0,t1);
  const raw=timeMap(source,target);
  // Regularise the time warp against the spoken span. A long pause in either
  // performance must not collapse a whole word to one frame in the other.
  const first=events.find(e=>e.id!==0)?.t ?? 0;
  const last=events.at(-1).id===0 ? events.at(-1).t : duration;
  const lo=env.search(/[123]/)*2, hi=Math.max(lo+1,env.replace(/0+$/,"").length*2);
  const map=Float64Array.from(raw,(v,i)=>{
    const linear=RATE*(first+(last-first)*(i-lo)/(hi-lo));
    return .46*v+.54*linear;
  });
  const frames=Array.from(env,(_,i)=>Math.min(map.length-1,i*2+1));
  const shapes=frames.map((f,i)=>{
    if(env[i]==="0" && env[i-1]==="0" && env[i+1]==="0") return "R";
    const cue=events.findLast(e=>e.t*RATE<=map[f]+.5);
    return sapi[cue?.id] ?? "R";
  });
  // Preserve a brief seal even if the guide's consonant fell between display frames.
  for(const e of events) if([21,18,17].includes(e.id)){
    const i=frames.findIndex(f=>map[f]>=e.t*RATE);
    if(i>=0 && /[123]/.test(env.slice(Math.max(0,i-2),i+3))) shapes[i]=sapi[e.id];
  }
  return shapes.join("");
}
