// Diagnostics only. Sample the displayed pose after attachment, never the pose
// solver's intermediate evaluations or frames baked for other effects.
const limit = 64;
const sides = ["L","R"];

function reportWindow(warn) {
  const findings = new Map();
  let overflow = false, frames = 0, hands = 0, time = 0;
  function flag(code, actor, side, value, target = "") {
    const key = JSON.stringify([code,actor,side,target]);
    const previous = findings.get(key);
    if (!previous && findings.size >= limit) { overflow = true; return; }
    const sample = {code,actor,side,target,time:+time.toFixed(4),value};
    if (!previous) {
      findings.set(key,sample);
      warn(sample);
    } else if (Math.abs(value)>Math.abs(previous.value) ||
      Math.abs(value)===Math.abs(previous.value) && sample.time<previous.time) {
      findings.set(key,sample);
    }
  }
  return {
    reset() { findings.clear(); overflow=false; frames=hands=time=0; },
    frame(t) { frames++; time=t; },
    hand() { hands++; },
    flag,
    report:()=>({frames,hands,overflow,findings:Array.from(findings.values(),x=>({...x}))}),
  };
}

function inspectSide(fig,actor,side,shape,dead,flag) {
  const joint=fig["hand"+side], living=fig.handShape(side,shape);
  const claws=joint.children.find(node=>node.name==="turn:claws");
  const turned=claws?.visible && claws.children.filter(n=>n.visible).length===1;
  const show=!!(living?.visible && living.parent?.visible);
  if (dead ? !turned || show : !show || claws?.visible)
    flag("hand-model",actor,side,1,dead?"zombie":"living");
  if (dead) return;
  const q=joint.quaternion;
  const angle=2*Math.acos(Math.min(1,Math.hypot(q.w,q.y)))*180/Math.PI;
  if (!Number.isFinite(angle) || !(Math.abs(q.lengthSq()-1)<1e-4))
    flag("invalid-wrist",actor,side,1);
  else if (angle>75) flag("wrist-degrees",actor,side,+angle.toFixed(2));
}

export function handAudit(context, contacts, warn=issue=>console.warn("[H3 HAND]",JSON.stringify(issue))) {
  const log=reportWindow(warn);
  const actors=Array.from(context.figures).filter(([,f])=>!f.isZombie && f.handShape?.("L","rest"));
  function inspect(t) {
    log.frame(t);
    for (const [id,fig] of actors) {
      if (!fig.root.visible) continue;
      const shapes=fig.getHands(), dead=context.turns?.isDead(id,t)??false;
      for (const side of sides) {
        log.hand();
        inspectSide(fig,id,side,shapes[side],dead,log.flag);
      }
    }
    contacts?.(t,log.flag);
  }
  return {inspect,report:log.report,reset:log.reset};
}
