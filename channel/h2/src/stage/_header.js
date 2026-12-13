/* H2 stage runtime — renders shots.json → shot.stage on top of the H2 composition builder (pipeline/build.mjs).
   Needs window.H2 (rig.js) and window.H2_DATA = { cast, world, plates: {id: meta}, env: {fps, v: [...]}}.
   Everything is a pure function of the shot-local time t (seek-safe).

   shot.stage = {
     plate: "bridge_side",                      // h2/plates/<plate>.jpg (placed by build.mjs)
     cam: { from:[x,y,z], to:[x,y,z], ease:"none"|"in"|"out"|"inOut", follow:"you", fy:780, z:1.5 },
     tint: { color:"#06142a", alpha:0.35 },     // night / mood grade over the plate (actors stay crisp)
     actors: [ { who:"you", x, y, s?, face?, z?, prop?, hidden?, do:[ step, … ] } ],
     crowd:  [ { kind:"zombie"|"human", mix:"street", n, area:[x0,y0,x1,y1], face:1|-1|[tx,ty], behavior, … } ],
     objects:[ { type, …, at?, until? } ],
     fx: { shake:[[t,dur,amp]], flash:[[t,dur,color]] }
   }
   step = { t, pose?, expr?, look?, face?, prop?, say?(dur), tremble?, hide?, show?,
            go?:{ to:[x,y], dur|speed, gait:"walk"|"run"|"sneak"|"shamble"|"sprint", arc? },
            cycle?:{ name:"wave"|"climb"|"paddle"|"row", dur, rate } } */
(function () {