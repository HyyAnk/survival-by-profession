// The story clock skips time between cuts. Only show an exact value when
// the script sets a duration or establishes the moment of the alarm.
export function stopwatchFace({start,seconds,alarm,jump,running,stop}, t) {
  if (stop != null && t >= stop) return {text:"STOP",flash:false,tick:false};
  const armed = alarm != null && t >= alarm;
  const flash = armed && t < alarm + 2 && Math.floor((t-alarm)*4)%2 === 0;
  let left = null;
  if (armed) left = 0;
  else if (alarm != null && (jump == null || t >= jump)) left = Math.ceil(alarm-t);
  else if (start != null) left = Math.max(0,seconds-Math.max(0,Math.floor(t-start)));
  const digits = n => String(n).padStart(2,"0");
  const text = left == null ? (running != null ? "RUN" : "--:--") : digits(Math.floor(left/60))+":"+digits(left%60);
  return {text,flash,tick:running != null && Math.floor(t*2)%2 === 0};
}

export function drawStopwatch(ctx,w,h,spec,t) {
  const {text,flash,tick} = stopwatchFace(spec,t);
  ctx.fillStyle = flash ? "#ffb24e" : "#b6c8a2";
  ctx.fillRect(0,0,w,h);
  ctx.fillStyle = "#162720";
  ctx.font = "bold " + Math.floor(h*0.8) + "px Consolas, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text,w/2,h*0.53,w*0.94);
  if (tick) ctx.fillRect(w*0.84,h*0.45,h*0.1,h*0.1);
}
