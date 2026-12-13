import {spawn} from "node:child_process";

// A-B-A luminance changes flag a possible one-frame visibility reversal.
// Scan triples within one shot only. A flash is a candidate, not a diagnosis.
const width=480, height=270, stride=width*height;
export function changedPixels(a,b,c) {
  let count=0;
  for(let i=0;i<b.length;i++) {
    if (Math.abs(a[i]-c[i])<6 && Math.abs(a[i]-b[i])>18 && Math.abs(c[i]-b[i])>18) count++;
  }
  return count;
}

export async function reviewFrames(file,first,frames,shots,fps=30) {
  const cuts=new Set(shots.map(s=>Math.round(s.t0*fps)));
  const child=spawn("ffmpeg",["-nostdin","-v","error","-xerror","-ss",String(first/fps),"-i",file,
    "-vf","scale=480:270:flags=area,format=gray","-frames:v",String(frames),"-f","rawvideo","pipe:1"],
    {windowsHide:true,stdio:["ignore","pipe","pipe"]});
  let error="";
  child.stderr.on("data",data=>{error=(error+data).slice(-2048);});
  const status=new Promise(resolve=>{
    child.once("error",e=>{error=e.message;resolve(-1);});
    child.once("close",resolve);
  });
  let rest=Buffer.alloc(0), a, b, n=0;
  const changes=[];
  for await (const chunk of child.stdout) {
    rest=Buffer.concat([rest,chunk]);
    while (rest.length>=stride) {
      const c=rest.subarray(0,stride);
      rest=rest.subarray(stride);
      if(a && !cuts.has(n) && !cuts.has(n-1)) {
        const pixels=changedPixels(a,b,c);
        changes.push({frame:n-1,time:+((n-1)/fps).toFixed(3),pixels});
      }
      a=b; b=c; n++;
    }
  }
  if (await status!==0 || rest.length || n!==frames)
    throw new Error("Incomplete decode "+n+"/"+frames+" "+error);
  changes.sort((x,y)=>y.pixels-x.pixels);
  return {frames:n,peak:changes[0],candidates:changes.filter(c=>c.pixels>=stride*.01)};
}
