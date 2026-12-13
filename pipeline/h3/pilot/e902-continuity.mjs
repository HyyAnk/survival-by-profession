const group = ["you","pruitt","kit","rhona","teo"];
const cue = (line,who,data) => ({ line:"s1_"+line,who,...data });

export function custodyContinuity(stages) {
  if (stages.map(s => s.scene.duration).join(",") !== "80.964,55.082,8.45,43.765")
    throw new Error("Review E902 Part 1 timing before using the authored performance");
  const [,gym,locker,control] = stages;
  // Pruitt brings both objects. Only the chain is handed over in the recording.
  const keys = gym.scene.items.find(i => i.name === "custody_keys");
  if (keys.attach[0].actor !== "pruitt") throw new Error("Check Pruitt's keys");
  keys.attach = [keys.attach[0]];
  const shield = locker.scene.items.find(i => i.name === "long_shield");
  locker.cast.actors.you.shield = false;
  shield.attach = [{ t:0,mode:"world",pos:[1.38,.61,-1.62],rot:[-.12,0,0] }];
  locker.scene.actors.you.motion.layers = locker.scene.actors.you.motion.layers.filter(l => l.mask !== "armL");
  const belt = locker.scene.items.find(i => i.name === "you_baton_stow");
  belt.attach = [{t:0,mode:"hidden"}];
  locker.transfers = { you_baton_stow:"Left with equipment during the locker pause", long_shield:"Set beside lockers during the 19-minute interval" };
  control.transfers = { you_baton_stow:"Back on belt before control", long_shield:"Collected before walking to control" };
  return [
    cue("016",["pruitt"],{ emotion:"worried",condition:"distressed",fatigue:.35 }),
    cue("018",["you"],{ emotion:"focused",condition:"strained",fatigue:.47 }),
    cue("020",["constable","you","pruitt"],{ fact:"gym_ties_failing" }),
    cue("022",["you"],{ span:2.5,breath:true }),
    cue("022",["pruitt"],{ span:3.2,breath:true }),
    cue("024",["you","pruitt","rhona","kit"],{ fact:"gym_bolt_failed" }),
    cue("026",["you","kit"],{ delay:.24,emotion:"grim",span:2.2 }),
    cue("032",["you","rhona","kit"],{ condition:"strained",fatigue:.82,emotion:"exhausted",span:1.95,breath:true }),
    cue("034",["you"],{ delay:4.1,fact:"gym_chained",emotion:"exhausted",span:1.1,breath:true }),
    cue("036",["you"],{ fact:"private_tremor",condition:"trembling",emotion:"worried",span:4.94,breath:true }),
    cue("037",["you"],{ condition:"recovering",emotion:"exhausted",fatigue:.58,span:2.75 }),
    cue("039",["you"],{ span:2.42,breath:true }),
    cue("040",["you"],{ emotion:"focused",fatigue:.37,condition:"recovering",span:4.1 }),
    cue("042",group,{ fact:"camera_feeds_lost" }),
    cue("044",group,{ fact:"u9_missing" }),
    cue("045",group,{ fact:"u9_signal_lost" }),
    cue("045",["you"],{ delay:.47,emotion:"worried",span:3.56 }),
    cue("046",group,{ fact:"danny_assigned_u9" }),
    cue("047",["you","pruitt","kit"],{ delay:.38,emotion:"worried",span:3.3 }),
  ];
}
