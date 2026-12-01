# H2 shot guide — puppet animation on empty plates

H2 = the channel's stick-figure cast (style v4.1) animated in code over AI-painted EMPTY backgrounds,
in the manner of `ref & docs/references video 2`: hard cuts every ~3–7 s, characters that walk, turn,
blink and talk, props that pop in, a slow camera. Everything else (situation bars, chapter cards, status
cards, FILE NOTE, lesson strips, scorecard, the case-file ending, SFX placement, music cues, mix) is the
H1 builder, unchanged. A shot is H2 when it carries `stage`; status/scorecard/fileclosed shots keep their
H1 layouts.

Files: engine `channel/h2/rig.js` + `channel/h2/stage.js`; cast `episodes/<ep>/h2/cast.json` (approved —
never restyle a character in a shot); plates `episodes/<ep>/h2/plates/<id>.jpg` + coordinates
`episodes/<ep>/h2/plates_meta.json`; world zombies `channel/h2/worlds/W01.json`.

## Modules (read only the ones your part needs)

This file is the CORE: every planner reads all of it. The rest of the engine is documented by topic in `pipeline/h2/guide/`;
`pipeline/h2/ENGINE_INDEX.md` lists every engine name (object type, vehicle/boat/train kind, pose, cycle, prop, body item, hair,
headwear, species, step) with the module that documents it — look a name up there instead of reading `rig.js` / `stage.js`.
The episode's `plan_brief.md` names the modules each part needs. New engine passes go into the matching module (or a new one,
added to this table and to `pipeline/h2/engine-index.mjs`), never appended here; re-run `node pipeline/h2/engine-index.mjs`.

| Module | Covers |
|---|---|
| `guide/animals-farm-site.md` | Animals and birds (actors + crowds), the tractor, farm props, the construction-site kit (moustache, ear defenders, pry bar, sparks, rope traverse), peacock, resort dead; E038: cattle coats / bawling, a stampede in any view that tramples the dead, pen gates swinging open in a row, hurdles toppling, troughs and tubs filling, flies; motion 18: the herd at a real gallop, trample contact (each body struck by one beast, thrown / spun / over / under / into, dust bursts) |
| `guide/boats.md` | Boats (launch, cruiser, lifeboat, trawler, ferry, rowboat, houseboat line, E033 small white motor boat): riders (a dog in the bow), wakes, waves, sea dead; captain props and headwear; E033 the sluice wheel + a current that dies, swimmers in a channel; E033 pass 2C hands kept above the water / in a grab (`keepHands`) **Boats 3-D (motion 49, 2026-11-24)**: hulls in the plate's perspective cut at the water, headings from the path, sea / planing / slams / heel / drift / sinking / fire, new kinds canoe · kayak · speedboat · rib · jetski · sailboat · yacht · tug · barge · patrol_boat · cargo_ship · container_ship, paddling / rowing / tiller / pull-start / wheel / balance / board / ashore, the dead at the gunwale + run down, OBJ mooring / buoy_throw, anchor, boat-check gate |
| `guide/fights-combat.md` | Fights and kills: grips, struggle, strike/hit/combo/down, knocked down + rise, reach rule, mocap poses, guns + gunfire + bullet_hit + aimed fire, knives, crowd kill, apc, fireman's carry, martial arts (E023), the sword kit (E026) |
| `guide/ground-fights.md` | Fights at the floor: the dead lying / crawling (also along the depth) / coming up through the floor (`emerge`) or a hole in the wall / a vent (`wall_out`), blows / stamps / rounds aimed down for every weapon (knife, bar, sledge, staff, sword, guns, knife + pistol), ankle grab, the HERO knocked down (`fall`, fight-gen `knocked` / `stab_up` / `kick_off` / `roll` / `getup`), grabbed from behind (`grabbed` → `elbow_back` / `headbutt_back` / `stab_back` / `duck_out`), swarmed by a crowd (`behavior: "swarm"`); E033 pass 2F rest shapes (`rest`: on the back / face down / curled / slumped `against` a wall, crowd `rest: "mixed"`) and bodies on steep stairs; motion 18 body heaps (piled, draped over bodies and rails, varied orientation, lie fields in piles) — any part with a fight where someone is on the floor, grabbed or mobbed, or a mass kill that leaves bodies |
| `guide/fight-variety.md` | Motion 8: fights that never repeat — blow variants by kind and height, falls by the blow (crumple / knees / spin / thrown), wind-up / follow-through / back-step life, set-up blows before kills, `vary` / `finisher` flags, the gate `fight-variety.mjs` — every fight part |
| `guide/fight-levels.md` | Motion 10: combat levels by job (ELITE / SKILLED / ORDINARY) — where the level comes from (script `combat`, cast, arc by day, `stage.combat`), each level's tempo, set-up / miss rate, kill spacing, dead per shot, kit and guns; fight-gen `level`; the gate `fight-level.mjs` — every fight part |
| `guide/fight-matrix.md` | The blow by weapon × head height: strike `pose: "auto"` (stairs above / below, crouching, kneeling, on the floor, coming up), fight-gen `hit`, the weapon families and their blows, the matrix test `fight-matrix.mjs`; E033 pass 2F blows on a stair (`slope_fix`) — every melee fight part |
| `guide/extinguisher.md` | Motion 32: the fire extinguisher handled for real — carry by the handle, pin, spray from the nozzle in the free hand (hose, CO2 horn, the jet bursts on the first body, runs dry), two-hand base blows (ram / smash / hook / upper / low / floor drop), family `ext`, old plans converted, auto foley |
| `guide/riot-axe.md` | Motion 40: riot baton + riot shield (shield guard through every blow, shield bash to the shield face, over-the-rim kills, `shield_take` / `shield_pin`, `baton_2h` / `baton_poke`) and the splitting axe (sledge family, `split_wood` on a `chop_block`, `woodpile`) |
| `guide/gunmen.md` | Motion 34: living gunmen who shoot back — rounds at the hero miss on purpose (high / feet / into cover), duck / run to cover, pop up to fire, a gunman shot down / wounded / disarmed, surrender; gunfire `miss` / `wound` / `disarm`; fight-gen `gunmen` + enemy_fire / take_cover / fire_at / reload / surrender — every fight with armed living enemies |
| `guide/hand-to-hand.md` | Motion 35: hand to hand — people vs people (block / parry / slip / duck, exchanges in time order, knock-downs, knockouts), empty hands vs the dead (kicks, `slam` the head into a wall); fight-gen `opponents` + attack / slam — every unarmed fight |
| `guide/close-quarters.md` | Close quarters (E029 CQB kit): a thing in each hand, per-arm pose layers, gunfire that aims only the gun arm (over the shoulder too), twin knives and their poses, sheaths, holster, a pistol in one or two hands, blows by either hand against several targets with a turn between, bodies thrown over rails / tumbling down stairs / dragged clear, racking a shotgun, the empty click, a gun swung as a club |
| `guide/vehicles.md` | Road and airport vehicles: jet, minibus, forklift, airstairs, police car, school bus, tow truck, sinking, riders (seatDx/seatDy), air ambulance; mirror, glint, ladder; the delivery scooter (E030: path + lean, kick-start, fallen / pinned, rider + pillion); the reach truck (E031: side / 3q, mast lift, ram, buried heap of racking), car door + tyre colour (E031 pass 2B); the SWAT armoured truck + the box truck tail-on (tip over, split, spill) (E036 pass B); the park utility buggy (E037 pass B); the crawler bulldozer (E019 pass B); the combine harvester (side / front / rear, header, reel, choke, headland turn, hands on the glass, climbing into the cab) + the towed cattle trailer (E038 v08); van doors cab / side / rear (kit 2026-11-23) |
| `guide/trains.md` | Trains (diesel, express, sleeper, commuter, freight, shunter, stone wagons), perspective tracks, flood, rail trolley, railway props, station crowd mixes; E034 the yellow diesel track trolley (start / run / reverse, headlight, gauge, riders, the dead grabbing on and dropping off); E037 the launched coaster train (launch, a climb straight up a top hat, rolling back; the packed canyon run down by a crowd kill wave tied to the train) and the dark-ride cars that jam; E016 pass B: the silver metro, its wheel chocks knocked out, figures running inside behind the windows, faces at the glass, a ladder on the cab end + riders on the roof, cars tipping off a broken bridge into a river; the handcar pumped kneeling and slamming onto its side; horn blasts (shunter, bus) |
| `guide/aircraft.md` | Flying: fighter jets, cockpit/pilot's-eye shots, airflow, missiles, flight feel (E022); E034 the private jet with its rear door open, the jump out of it and the parachute (canopy opening, swaying, landing collapse, sunk / gathered); E034 pass B2 the night jet cockpit POV and loose things sucked out of a burst door; transport_heli with a rear ramp (kit 2026-11-23) |
| `guide/archery.md` | Bows, archery poses, step `shoot`, arrows in flight / stuck, quiver count, hunt kit, birds and animals of the hunt (E024) |
| `guide/baseballs.md` | Thrown things (E031): the throw step (crow hop / hip / turnless / down / lob), the ball object in flight (line, arc, lob, down; depth, trail) and its ends — a head kill, a wrist disarm, a jaw, a clang on steel that turns the dead, a skylight roll into the gutter, bounce / land at someone's feet, piles; thrown tins; the note ball close (marker words on the sphere, written letter by letter); E034 blades that stay in (thrown kunai / shuriken stuck in the body part they hit, in a wall, glancing off a helmet, left in by a blow, pulled out, already in bodies) — any part where something is thrown or a note ball is read |
| `guide/tanks-rail.md` | Tanks (main gun, run-over, coax MG, turning), the E025 cast items, rail + set pieces of E025 |
| `guide/set-pieces.md` | Story set pieces and big objects: TV studio (seat_bank, robot_cam, ob_truck, barrier, fence, shelf, bike styles), hand siren, scope cart, glass_burst, tackle, lightning, the Stone, glass case, Walker, shackle, phone cord, glass lift, cradle, lock gates, wall text, E027 objects + recipes, E029 rope descent / water line / underwater / stair core collapse / charge / rifle-scope sway / fountain, E030 roll-cage run (mass kill) / coins / coin carpet / scaffold + trap hatch / delivery app / arms through closing doors / foil blanket, E031 rack fold (mass kill) / net booth / batting cages / speed sign / light tower / mown letters / veg rows / roller gate / padlock, E031 pass 2B rack palette + per-bay reveal / pallet (heave, spill) / oranges / booth low front / storage cages / scope path / back-view bang, E033 SEQUEL OPENING (series_open card, re-staged recap shots `src` / `window` / `ramp`, stage `time` warp, look `recap`, `recap_wipe`), E033 pass O dated wall notes / a charcoal wall drawing / scratch marks / light signal patterns / a cracked tablet / face scan / wired charges / see-through glass doors / the fort collapse kit (a hill sinking, a wall falling, dust waves), E033 pass 2C a moving door that hands off to its twin plate (hinge `twin`) / paper and wall notes whose text fits (`fit`), E034 pass B1 a mark cut into paint / stone / steel, a line slide / hand over hand / sacks hauled on a rope, a ladder laid across a gap, crawled over and kicked off, dust rising from below, dropping through a skylight, a tin on a thread stepped over, a worn item slipping off and clanging below, E034 pass B2 a steel keypad (cover levered open, code typed), steel glowing red-hot, rows of wall nozzles shooting fire that sweeps a tunnel and sputters dry, a measured slide door written with words, rain pouring down vent shafts, a hose jet from the hand sweeping a door (water actor / aim / spray, smoke fade), a pram that rocks, the bunker monitor recipe; E037 pass B the stunt airbag (inflates, riders sink and bounce, a dead climbing it), breakers thrown by a hand, canyon wall speakers, the dead dropping off a rim / out of a vent, hatch light / pounding / bolt, a stair ringing like a bell, a rope pulled taut, coloured schedule lines, berries flying, the show tablet app; E019 pass B a fifty-thousand crowd to the horizon, a buckling crush rail, balloons tearing loose, sprinklers, a painted machine running, the voice-alarm panel, the hand bell high in the dark, the lit window (shadow, sign, falling), tents torn, binoculars, the run that spreads from one dead to all, the dead pouring in through a door; E019 pass C a building collapse kit (a roof folding into a hall onto the dead, a facade folding down with its last lit window, round cartoon dust); E038: a bonfire, fire racing down paths, a fire carried in the hand, embers, grain funnels swallowing the dead, a body sinking in grain, a conveyor, a farm wire fence that bulges and tears, the dead following an actor / walking painted paths / heaving packed, the big wheel, a windmill wheel, a hand pump, rolling fog, wind across the crop; H2-SP01 pass D: looks glitch / memory_glitch / prologue / grey + fadeBlack, heat sight on machines, GP-Altron ring screens (app altron, its white kiosks), the security archive (cams archive), the time ring; H2-SP01 pass E: phones ringing on floors / facades, a beam falling across an arm and prised off, a dust plume like a flag, fire out of both tunnel mouths, a live line into water + white light across it folding the dead, a wading horde, the charging cable, searchlights, rounds sparking on a machine, frost from freezer seams, the arm laser, a sheet over a body, a stretcher carry, a coat on a car headrest, the pencil notebook page, the painted sun; H2-E016 pass B: a work cradle that rises / sinks / stalls on the facade and boarding it from a window (hauled in by the collar), a whisper / knocks running round a dome wall, oak double doors that bow, crack, thump and burst (locked from outside), a ring burst on a blow, the dead filling a room's seats, a steel fire door dropping off its glowing link, fires catching one after another, smoke rolling under a ceiling, heat haze, tearing free of a grip, a fumbled prop, a chain-link gate bowing and tearing + squeezing through, a sash window, one blanket round two, chalk marks, bubbles, a sliding bar gate with arms through it, two on one rope worked from above; motion 42 thermal cut-outs, pov_arms roll, hill_sink hold, low flames (2026-11-23) |
| `guide/threat-staging.md` | The hero and the dead in one frame (owner 2026-11-16, H2-E035): never a stroll beside live dead, cover that is in the plate, far dead staged far, fast dead when the line says pour / surge / charge, the hero reacting at once, `stage.nearOk`; the gate `threat-check.mjs` (NEAR / HERD / FROZEN / SLOW) — every part with the dead on screen |
| `guide/action-detail.md` | The bar for every [FIGHT] and mass kill (owner 2026-11-19, after H2-E038): blocking map, contact of every kill on screen, density by level, nobody idle, reactions, natural heaps, a mass kill in four phases (build-up / contact / peak / aftermath); the gate `action-detail.mjs`; choreography agents read `pipeline/h2/FIGHT_BRIEF.md` — every fight / mass-kill part |
| `guide/camera-depth.md` | Motion 28/29 camera, light and air: light on the figures (rims, lit heads, shadows from every light; `stage.lights`), motes (dust, ash, paper, moths, pollen, leaves), suspense (`notice`, `under_door`); plate parallax (depth maps from `plate-depth.mjs`, automatic on moving cameras: near things sweep past, far ones lag; `stage.parallax`) and slow motion on a key beat (`stage.slowmo`: stage-clock warp, look, SFX re-timed + whoosh) |
| `guide/foley.md` | Auto foley (2026-11-22): footfalls, body falls, blows + swings, rounds, door open / shut heard from the engine's events at the exact frame (`foley.mjs` → `h2/foley.json`, build places them); surfaces per plate (`plates_meta.surface` / `indoor`), what to plan by hand instead, `foley: false` — every planner (do not cue steps / blows / falls / gunshots by hand) |
| `guide/director.md` | Direction gate (2026-11-22): `director-check.mjs` — `notice` where someone sees / hears the threat, `feel` on the person the line says feels it, one slow-motion peak per part, air in fire / lamp light, no frozen 6 s shot; `dirOk` / `dirWhy` — every planner and reviewer |
| `guide/everyday-acting.md` | Natural motion (motion 2/3: blends, overlap, anticipation, idle life, talk gestures, steps, turns, walk ramps, gaze, takes, zombie life) + everyday poses and cycles (attitudes, eat/drink, first aid, desk, sitting, sleep, beckon, nod, sob, scrub, fidget); E033 pass 2C crowds walking into a door / tunnel mouth and dimming away (`enter`), waiting crowds that live (`restless`); E034 hiding as a tight ball and the slow outer-edge walk — any part with people living, waiting, talking, working |
| `guide/cast-items.md` | Rig items added per story for CAST DESIGN: hair (women's set v2), headwear, body items, facewear, props and poses of each story, W01 crowd mixes; two variants at once (`id@a+b`); pair carry, glasses_off / glasses_on, bed_line (kit 2026-11-23) |
| `guide/cars.md` | Cars (E027: the four story cars + show cars): keys, motion, spin, jumps, objects and recipes for car shots |
| `guide/writing-text.md` | Writing and signs in a scene (2026-11-23): `writing` — words written stroke by stroke in an engine hand font (no font file) on any surface in perspective (board, blackboard, wall, door, fridge, page on a desk, road, dusty window), tools pen / pencil / marker / chalk / brush / spray / finger / scratch, the writer's hand on the tool + side steps + stepping aside, marks (underline / strike / circle / box / tick / arrow), erase with a duster; `sign` — a card held in both hands, raised, turned to the camera (never mirrored); `word.quad`; legibility warning — any part where someone writes, marks or holds up words |
| `guide/briefing.md` | Briefing motion graphics (2026-11-28): OBJ `briefing` — a card on screen whose words and numbers all come from the JSON: `bars`, `trend` (with a limit line), `compare` (two options, the pick glows), `progress`, `radar` (groups drawn in / out / circling), `route` (a path node to node, blocked legs, hazards), `checklist`; director-check TALK flags ≥ 18 s of talk only — any part with a long briefing, plan, argument or radio talk |
| `guide/car-interior.md` | Scenes INSIDE a moving car (2026-11-23): the car cabin object in three set-ups (side = the car cut away on a tracking shot, front = through the windscreen from the bonnet, rear = from the back seat), named seats driver / passenger / back / back2 / back3 with seated poses (hands on the wheel, posed riders stay seated), the drive (speed, steer, brake, bumps, crash: riders lurch / lean / bounce), the outside sliding or flowing past, night lamps, rain + wipers, a cracked windscreen, dead hands on the glass; a car held in frame while the plate slides by (wheels rolling in place) — any part with people in a car on the move |
| `guide/water.md` | Water pass (motion 43, 2026-11-23): swimmers AT the surface (`swim` crawl, `swim_breast`, `tread`; the actor's y = the water line, cut there by itself with foam / strokes / wake), floating bodies (`float_face` / `float_back` / `z_float`), steps `climb_out` (onto a dock / deck / boat side / up a ladder), `tow` (a rescue), `surface` (the dead rising out of the water); ONE water level over time (`stage.water { level \| depth }` read by wade / floodwater / float_debris — a flood rising knee → waist → chest); rain on figures and ground (`puddle`, footfall crowns, drips, `stage.wet`, `dry` cover); water foley; the fight matrix in the water — any part with water, a flood, rain, a swim or a body in the water |
| `guide/blasts-smoke.md` | Blasts, fire, smoke (motion 45, 2026-11-23): one `explosion` look (F17 fireball, shock + dust ring, debris that lies, scorch, lingering column), the living near a blast thrown / knocked / flinching (`blast`), camera shake + flash on real explosions, molotov (`light_molotov` / `throw_molotov`, object `molotov`: a burning `fuel_sheet` pool, the dead `burn`), `room_smoke` (a layer over the figures, cover mouth / crouch), `smoke_grenade` / `throw_smoke`, `scorch` + `stage.aftermath` (carried to later shots on the plate), blast / fire / smoke foley |
| `guide/barricades.md` | Barricade pass (motion 46, 2026-11-23): the dead's arms / faces / whole bodies through ANY gap (`gap_arms`: door slit, between boards, bars / fence, a hole in a wall, under a door, a car window, over a wall top), grabs (wrist / collar / pack, an ally pulls him free), `hit_arm` + chops (cartoon: a dust puff, the forearm drops), stabbing a head through the bars (`actors` behind are cut to the gap, strike as usual); `boards` nailed one by one (`by`: hold + hammer at the board's height), crack / spring off; `furniture` in 3-D (desk, table, wardrobe, fridge, sofa, bookshelf, cabinet, chair, mattress — pushed `moves[].by`, carried by two `pair_carry`, tilted under a handle, stacked, toppling); `assault` (the door gives a finger's width per hit, pieces skid, boards crack, bracers jolt, breach, collapse); brace poses — any part with a barricade, a door held shut, boards, a fence / gate / wall the dead press against |
| `guide/crowd-push.md` | Crowd push (motion 48, 2026-11-24): things knocked over by a crowd / the dead / a shove / a vehicle — 3-D kit (crowd_barrier, road_barrier, cone, bin, cart, street_sign, stall, shop_shelf, scaffold_tower, glass_pane, camp_tent), a PAINTED thing cut out of the plate (`pushable` + plates_meta `pushables` + a twin), `pushable` on any object; pressure by count → wobble / skid / tip / rest, spills, glass bursts, carts roll; crowds held at the face then flood over (stumbles); steps `press` / `shove_obj` / `topple`; carry `stage.pushDown`; gate `push-check.mjs` (CROSS / STAND / HEAVY) — any part where a crowd / the dead meet barriers, stalls, shelves, glass, fences, or the hero shoves something into them |
| `guide/injuries.md` | Injury pass (motion 47, 2026-11-24): ONE injury state per character (cast.json `injury: [{ at: leg_l|leg_r|arm_l|arm_r|hand_l|hand_r|side|shoulder|head, sev, from, heal, item }]`, per shot `injury`) → the dressing on the right limb, the limp on that leg, no kicks / run on a bad leg, a bad arm in its sling (one-hand blows, `aim1_long`), ribs clutch after exertion, head winces; step `hurt { at, by }` (jolt, clutch, knee, cry), step `treat { how: tourniquet|splint|sling|bandage|stitch|pills|water, by? }` (the dressing appears at the end); fight-level / fight-gen handicap; gate `injury-check.mjs` (SIDE / RUN / TWOHAND / HAND / KICK / POP / GONE / ITEM / LOW) |
| `guide/locks.md` | Locks pass (2026-11-24, no motion level): a lock on any measured door / gate / shutter (`lock` on the door object or `doors[name].lock`: padlock_hasp, chain_padlock round a double gate, bolt, deadbolt, door_chain, crossbar, zip_handles, keypad) drawn on the painted door, the door held at its limit while locked (`strain`: the dead push, it rattles, the chain goes taut, `arms` through the gap), a painted lock patched out (`painted.patch`), steps `try_door`, `unlock` / `lock` (fumble, dropped keys), `slide_bolt`, `chain_up`, `bar_door`, `keypad`, `pick_lock`, `cut_lock`, `shoot_lock`, `pry`, `kick_in`, `shoulder_door`; lock foley; the state carried across cuts; gate lock-check — any part with a locked / chained / barred door or gate, keys, a keypad, a door kicked in |
| `guide/restraints.md` | Restraints (2026-11-24, no motion level): ONE `bound` state per actor (hands front / back, rope / cuffs / zip / chain, ankles, tied / chained to a chair / post / pipe / ring / an actor, gag / blindfold / hood) drawn in every pose; steps `cuff` / `zip_tie` / `tie_hands { how }` / `chain_to` / `lead_prisoner` / `free { by }` / `struggle` / `slip_out` / `step_through`; a chained / pole-held dead one snaps at the chain's end; blows with tied hands; gate `bound-check.mjs` |
| `guide/small-fires.md` | Small fires + cooking (2026-11-24, no motion level): `campfire` that is laid / lit / grows (smoke → flame → blaze) and dies (embers → out), signal smoke; `stove` (camp gas / hob / wood stove), `candle`, `lantern` (+ a held one's `lamp`); steps `gather_wood` / `lay_fire` / `strike` (match burns down, lighter, ferro sparks) / `light` / `blow` / `fan` / `add_wood` / `poke` / `douse` (water / dirt / stomp / blanket) / `blow_out` / `stir` / `take_pot` / `put_pot` / `pour_hot`; `pot` / `kettle` / `pan` / `can` (`on_fire`, heat → simmer → boil, steam, lid rattle, spout jet, sizzle), `roast_stick`, `burn_item` (paper / letter / photo / map / rag / book / cloth), rag torch; carried across cuts, gate fire-check.mjs — any part with a camp, cooking, candles / lanterns, burning a letter, a signal fire, putting a fire out |
| `guide/climbing.md` | Climb / cross pass (2026-11-24, no motion level): obstacles measured like doors (`plates_meta.obstacles`: kind fence_chain / fence_bars / gate / barrier / wall / sill / roof_edge / crate / car / pipe / rope / ladder, foot `line` + painted `top`; `obstacle_zoom.py`), step `cross` (auto vault / step / mantle / scramble / climb_over / pull_up / under / squeeze by height, combat level and injury; hands on the painted top, occlusion behind it, run-in, landing, roll from high; `boost`, `pass`, ankle `grab`), step `climb` up / down (mantle, pull_up, ladder, pipe, rope, holds, jump, hang_drop, `help` = a haul), the dead's `press` (fingers through mesh, arms through bars, drawn fences bulge / collapse), fence sway; gate `cross-check.mjs` (THROUGH / HANDS / INJURY / HIGH / LONGGUN / DEAD) — any part with a fence, wall, gate, roof, ladder to get over / onto |
| `guide/stealth.md` | Stealth (2026-11-24, no motion level): AWARE dead (opt-in per shot: a stealth step / `aware`) hear noises with a radius (footfalls by gait × surface, missteps, thrown things, talk / shouts, gunfire, doors …) and see in a cone (blocked by cut-outs / obstacles in 3-D, darkness, smoke; low / still / hidden figures hard to see) → hear / investigate / sniff / search / lose interest and wander back, or spot / snarl / charge — simulated at mount; hiding spots `hide { spot: behind / under_table / under_bed / under_car / closet / locker / in_vehicle / among_bodies / tall_grass / water }` (`hide_box`, `tall_grass`), `play_dead`, `hold_breath`, `sneak_to` (creep that freezes while a head turns this way, dash legs), `misstep`, `distract { throw, to }`, `peek`, the dead's `near_miss` / `sniff` / `search`, `stage.pov_mask` (slats / keyhole / gap); gate `stealth-check.mjs` (SEEN / SPOTTED / UNHEARD / NOSPOT / BODIES), threat-check OPEN — any part where someone hides, sneaks past, plays dead or throws a distraction |
| `guide/weather.md` | Weather (2026-11-24, no motion level): ONE `stage.weather` per scene (`kind` clear / drizzle / rain / storm / snow / blizzard / hail / sandstorm / fog, `wind { dir, speed, gust }`, `ramp`, `indoor` / `window` / `cover`) drives precipitation in perspective (slant from the wind, splash rings, mist), the grade + one haze layer (never a figure depth fade), wind on the cast (lean into it, gust stagger, forearm over the face, hair / coats streaming), debris, plate `sway` regions, lightning `strikes` with thunder after the distance + a flash lighting the figures, a strike that splits a tree / starts a fire, OBJ `whirlwind`, sandstorm `front`, snow `settle` + footprints, step `blown` (umbrella flip, map torn); fires doused, stealth senses, boats' sea from it; carried across a scene by carry.mjs; gate `weather-check.mjs` (JUMP / INDOOR / THUNDER / STILL / PLATE) |
| `guide/darkness.md` | Darkness + light beams (2026-11-28, no motion level): `stage.dark { k, keys, plate, region, pools, auto, beams, haze, above }` lays the dark over the whole stage and every light cuts a soft hole — carriers light by themselves (prop `torch`, `phone` `torch`, headwear `headtorch`), OBJ `light_beam { follow, from, aim keys (the arm points the torch), angle, m, clip, stutter / fail }`, lamps (`pools`: a ceiling lamp throws a cone down; `stutter` tube on, `fail` bulb dying, `flicker`), found lights (fire, glow, explosions, muzzle flash + a burst down the line of fire); stealth sees less in it; gate `dark-check.mjs` (NOLIGHT / UNSEEN / HERO / PLATE) — any basement, tunnel, power-cut or night-inside scene where only the light shows |
| `guide/scavenge.md` | Scavenge kit (2026-11-28, no motion level): OBJ `stash` (painted shelves measured in the plate, or a drawn shelving unit / table / crate / box / duffel / backpack) holds real things (18 kinds, `items`) that thin out; step `rummage` (the hand travels to each thing — crouch / bend / reach up —, side steps along a long shelf, into the pack / a bag that swells / laid on a table; a hurried pace flings junk aside and knocks things off), `unpack`, `count_items`; foley automatic — any looting, packing, stocktaking or sharing-out scene |
| `guide/timelapse.md` | Time-lapse (2026-11-28, no motion level): `stage.timelapse { days, start, plates: { day, night, dusk?, dawn? }, sun, tally }` runs the light through the day over and over in ONE still shot (the plate's light variants cross-fade, or a tint cycle), a sun patch slides over the floor, a chalk tally gains a mark each dawn; actors `routine` (the day's chores at spots, fast) + `night` (where they sleep); carry cuts into / out of it — any "days pass" stretch at one base |
| `guide/traps.md` | Trap kit (2026-11-29, no motion level): OBJ `trap` (kind wire with cans / bells, stakes, covered pit, lure) — the engine finds who walks through it on the final paths and plays it: the alarm rings and a dead one trips and gets up, the dead are held at the stakes and pound on them, the pit cover breaks and the dead one drops out of sight, a lure's beats are noises the aware dead hear; step `set_trap` (kneel and set it, it appears as it is set) — any scene where the job's skill builds a trap |
| `guide/boarding.md` | Boarding (2026-11-24, no motion level): getting ON / OFF every vehicle with steps `board { vehicle, entry?, seat?, how? }` / `alight { vehicle, entry?, to?, how? }` — entries per kind (car / pickup / van / truck doors, bed, tailgate, roof; bus folding door; train `car:N:W` / `gap:N` / `roof:N`; jet airstairs / bridge / overwing / escape slide; helicopter door / skid / ramp / winch hoist; APC / tank hatch), the door opened and shut on screen, one actor per person (the seat ↔ ground handover at the threshold), how walk / step / climb / duck / dive / moving / jump / pulled / hop / slide / roll / dragged / helped / hoist / spill, crowds (`boarding` queue, `alighting`, `pile` at a shut door), gate `board-check.mjs` (SEATPOP / LEFT / TWIN / SEAT / NODOOR / MOVING / HALF) |
| `guide/saddle-combat.md` | Saddle combat (motion 52, 2026-12-01): fighting from a two-wheeler's seat or on horseback — step `ride_strike { target | targets | crowd, kind }` (the engine finds the contact time as the mount passes; kinds over / under / back / thrust / lance; a plain `strike` / `combo` on a rider is converted; a crowd = one blow at each member in reach), long guns from the seat (`ride_shoot` / `gunfire`, also `{ crowd }`: both hands for the pillion, a stopped driver or a horse rider, one arm on the move; the driver ducks), the crossbow (`shoot`, `span` in the saddle) and the bow (mounted archery), the carry, the combat level in the saddle (ORDINARY: one blow in three goes wide); blocking rules, recipes; gate `saddle-check.mjs` (REACH / MISS / BORE / FAST / M52) |
| `guide/cranes.md` | Cranes (E028): crane_hook (wire ropes, swing, loads: beam, skip + riders, dragged road plate, girder, cage, bottles), jib (luffing, slew, bend, tear, cab drop), crane_tie, mobile_crane, hookcam, plate_patch, vehicle tip (bus onto its side) + recipes |
| `guide/robots.md` | Robots (E032): floor turrets rising out of hatches, robot arms with guns or grippers unfolding from wall recesses (and a ceiling sculpture), gate / shore turret domes (rows, folding open), the robot dog (gaits, a dragging leg, stop, siren, carried), the drone (ringing, a dangling key card, burst), aimed fire that hunts a crowd, the turret tablet app; E033: the white rail cart (sliding door, riders) + its windscreen POV frame, the white harbour robot (brush, beacon, rolls off a quay) and the crowd phase where the dead trail a moving object (pass 2C `trail`: strung out along its path) — any part with turrets, robot arms, robot dogs, drones, the cart or the robot; was_cut pieces across a cut (kit 2026-11-23) |

## 1. Coordinates

Every plate is drawn on a 1920×1080 stage (the plate image covers it). `x, y` = stage pixels; for a figure,
`y` is where its FEET touch the ground. Figure size is automatic from the plate's ground line
(`plates_meta.json → ground: [[y1, px1], [y2, px2]]` = figure height in px at two foot heights) — never
set `s` by hand unless the plate has no usable ground (a close-up), then `s` = height_px / 100.
Each plate's meta also lists `walk` (the walkable band `[x0, y0, x1, y1]`) and named `spots`
(`"door": [x, y]`, `"counter": [x, y]` …). Use the spots; keep feet inside `walk`.

## 2. shot.stage

```json
"stage": {
  "plate": "pool_hall",
  "cam": { "from": [960, 600, 1.15], "to": [1000, 620, 1.22], "ease": "inOut" },
  "tint": { "color": "#06142a", "alpha": 0.3 },
  "actors": [
    { "who": "you", "x": 300, "y": 980, "face": 1, "expr": "worried",
      "do": [ { "t": 0.4, "go": { "to": [900, 980], "gait": "sneak" } },
              { "t": 4.2, "pose": "crouch", "expr": "scared", "look": [-1, -0.5] } ] }
  ],
  "crowd": [ { "kind": "zombie", "mix": "pool", "n": 3, "area": [1200, 760, 1700, 860], "face": -1, "behavior": "idle" } ],
  "objects": [ { "type": "label", "text": "20 m", "x": 1300, "y": 900, "at": 1.0 } ],
  "fx": { "shake": [[2.1, 0.4, 6]], "flash": [[2.1, 0.15, "#ffffff"]] }
}
```

- `cam`: `[x, y, zoom]` = the stage point at the frame centre. Zoom 1.0 shows the whole plate; ≤ 2.2 keeps it
  sharp. `follow: "you", fy: 760, z: 1.5` tracks an actor. Camera grammar = SHOT_GUIDE §4 (≈40 % still:
  `from` = `to`; ≈45 % slow drift ≤ 6 % zoom; accents ≤ 15 %: a push to 1.6–2.0 on a face/threat, `shake`).
- `tint`: night / fear grade over the plate only (figures stay crisp). Night plates already dark: alpha ≤ 0.25.
- times (`t`, `at`, `until`, `on`) are seconds from the START OF THE SHOT. The shot length is the narration
  of its line(s) (`start`/`end` in shots.json) — keep every action inside it.

### actors
`who`: a cast id or `id@variant` (`"you@headtorch"`, `"triage_nurse@turned"`, `"ben@cut_hand"`), or a W01
zombie variant (`"z_cap"`); `key` names a second copy (two zombies of one variant). Fields: `x, y` start,
`face` 1 (right) / -1 (left), `expr`, `prop` (`"phone"` or `{type, hand: 0|1, rot, scale}`), `hidden`,
`hands` (IK targets in the figure's own units — figure 100 tall, feet at 0, facing right; e.g. a handlebar
`[[8,-56],[9.5,-56]]`), `z` (draw order; default = feet y).
`do` = steps in time order; each changes only what it names, the rest persists:
- `pose`: `stand stand_front stand_back alert point raise_hand hands_on_head hold_phone carry_front
  reach_forward push pull crouch kneel sit_chair sit_floor hug_knees lie_back lie_side cower arms_crossed
  hands_to_face write_board throw_wind throw_release slap_down ride ride_foot_down` · zombies `z_stand z_back
  z_front z_crouch_over z_bang`. Changes blend over 0.25 s. Everyday acting (hands_on_hips, think_chin, look_far,
  kneel_tend, sit_type, sleep_curl …, cycles beckon / type / pant / nod / sob / scrub / fidget) → `guide/everyday-acting.md`.
- **Natural motion** (`h2/cast.json → motion: 7`, set by `h2-init` for every new episode; 7 = the ground-fight kit's automatic parts): limbs keep their length through a
  blend, the body leads / arms trail / head last, big changes get a small anticipation + follow-through, living people held
  still breathe, shift and glance, and gesture with the free hand while they `say`; feet step (no skating), turns pass the
  front view, walks speed up / slow down, eyes follow the talker / the threat, faces blink and jerk on a scare, lone dead sway
  and twitch, hanging hair / coat hems / scarf ends / backpacks swing with the body; moves up / down
  the screen walk front / back view, still poses ease into a walk, heads turn back to a talker behind, people flinch at bangs,
  walks follow mood / load, feet sit on stairs (on the treads when the ground has `steps`) / slopes, talking mouths follow
  the voice's shapes, snappy hand / foot moves and jumps smear (`go.depth: false`, `flinch: false`, step `smear: false` = off). Nothing to write for it — give slow,
  big changes a real `blend` (0.5–0.9 s) and let the engine act; `flow: false` on a step / `idle: false` on an actor = off.
- `go: { to:[x,y], gait, dur | speed, arc, ease, face }` — gaits `walk run sneak shamble sprint`
  (speeds ≈ 95 / 330 / 55 / 60 / 420 px/s). Facing turns automatically. `arc` = jump height (vault a counter).
- `cycle: { name: "wave"|"climb"|"paddle", rate, x }` — a loop in place (`climb` x = ladder offset).
- `expr`: `neutral alert scared terrified worried sad crying happy relieved determined tired sleeping
  shout talk`; `look: [dx, dy]` gaze (−2.5…2.5; + = forward, − = back; dy − = up).
- `say: seconds` — mouth follows the real narration (quoted dialogue only: Zoe's text, "Back doors",
  the nurse, the instructor, the note). `tremble: 0..1` shaking (fear, cold, the key at the lock).
- `prop`, `hands` (set / `null`), `face`, `hide` / `show`, `fade: seconds` (fade out).

### crowd
`{ kind: "zombie"|"human", mix: "street"|"pool" (zombie variant pool), n, area: [x0,y0,x1,y1] (feet),
face: 1 | -1 | [tx, ty] (look at a point → profiles at the sides, backs in front), view: "side"|"back"|"auto",
behavior: "idle" | "still" (H2-E010: arms hanging, slumped — the dead that stopped hearing; a phase into it lowers the arms over `blend` s) | "bang" | "crouch" | "move" (with go: {to, dur, at, spread, gait}), stagger, freeze:
[[t0,t1]] (their clock stops: silence), jerk: [t] (heads snap to a sound), seed, who: [ids…] (fixed list) }`.
Humans: `pose` (`stand`, `mix`, `sit_floor`, `lie_back` …), `expr`, `panic: true`. Keep crowds ≤ 30 figures.
Walking in through a door / tunnel mouth (phase `enter`) and restless waiting (`restless`) → `guide/everyday-acting.md`; trailing a
moving object (`follow`, `trail`) → `guide/robots.md`.

### objects (stage space unless `front: true` = drawn above the actors)
`ringwaves {x,y,scale,notes:[cycle,on]}` sound rings (motion 10: `notes: [[t0, t1], …]` = time windows) · `glow {x,y,r,color,alpha,pulse,flicker,follow}` ·
`label {text,x,y,size,font:"mono"|"hand",at}` short English tag ("1 m", "39.5°C", "20 m") — rare, only a
fact the eye needs · `route {points,at,dur}` dashed path · `measure {x,y1,y2,text,at}` · `tally {x,y,n,at,step}` ·
`prop {prop,x,y,scale,rot,go:{to,at,dur,arc,spin}}` a free object (cool bag on the steps, a thrown kickboard) ·
`bike {x,y,with:"you",dx,face}` the e-bike (with = rolls along with that actor) · `phone_ui {from,text|photo,x,y,w,at,front:true}`
the phone held up to camera with Zoe's message / photo · `doors {x,y,w,h,open:[[t,0..1],…]}` sliding glass ·
`crack {x,y,w,h,at,dur}` glass cracking · `word {text,x,y,size,color,font,at,dur,skew,quad}` paint / whiteboard
writing revealed left→right (someone writing by hand on a surface, a held sign: `writing` / `sign`, guide/writing-text.md) · `splash {x,y,at}` · `footprints {points}` · `beam {follow,len,angle}` head-torch
beam · `bubble {x,y,w,h,at,items:[{prop,dx,dy,at}]}` thought bubble with props (memories, plans) ·
`shape {d,fill,stroke,w}` any SVG path (a locked door bar, a rope). All take `at` / `until` / `on`.

**Effects and set pieces (engine 2026-10-17, H2-E001)** — use these instead of hand-drawn `shape` stand-ins:
- `fire {x, y (base), w, h, n?, grow?, die?:[t,dur], glow?}` — animated flames (two layers, ember bed). Painted fire
  on a plate stays; add `fire` where the fire is NEW or must grow/spread in the shot.
- `smoke {x, y, w, h (rise), n?, period?, drift? (px sideways over the rise), color?, alpha?, thick?}` — rising puffs.
- `water {from:[x,y], to:[x,y], arc?, w?, grow?, splash?}` — a jet (a hose, a burst pipe). NOT for pouring from a container or a tap.
- **Pours (owner 2026-10-26: "the jug never tips but water comes out; the stream misses")** — always `pour`:
  `pour { actor, into: <index of a prop object> | to: [x, y], at, until, tilt?, rise?, color?, core?, w? }` — the actor's HELD
  container (jug, teapot, bottle_water, steel_bottle, mug) tips forward over `rise` (0.55 s); past ~70 % of the tilt the stream
  leaves the SPOUT, falls on a gravity curve, thins and lands in the receiver's mouth (rings, droplets); at `until` it tips back,
  the stream breaks off and a drip follows. `into` = a free `prop` (mug, bottle_water) — its mouth is known; anything else:
  `to` = the mouth point. Put the receiver on a real surface (counter, table, floor) a little ahead of and below the spout, and
  raise the pouring hand so the spout is above the mouth (`hands: [null, [x, y]]`). Tea: `color "#a8651f", core "#d9a05a"`.
  A fixed source (a tap, a pipe, a tarp edge): `pour { from: [x, y], into | to }` — the stream falls STRAIGHT down; the receiver
  must be under it (validate warns). A tank or wall with no painted tap gets `tap { x, y (spout mouth), face, s?, color?, open?:
  [[t, 0..1]] }` (brass, cross handle). Both draw in front of the plate's cut-outs. Containers: `jug` (handle at the hand, lip
  forward), `teapot` (new), `mug`; held `bottle_water` stays upright.
- **Lights going out** (owner 2026-10-26: never black shapes / a dark tint): draw the SAME view with every light off as a `base`
  variant plate, then `plate_fade { plate, at, dur, dir: "right"|"left"|"down"|"up", feather?, beats? (district by district),
  to? (0..1, how far), region?: [[x,y],…] (only there, soft edge), out?: t | { at, dur?, beats? } }` — the lights-off twin fades in over the
  lit plate in one direction; the shot's cut-outs fade too. dur 0 = already out. `out` = power back on: the twin pulls back the way it came. Fast `dur` (0.3–0.5) = a power cut. The same tool removes a
  painted object someone picks up: a twin plate without it + a small `region` fade at the pick-up beat (H2-E014: the rice sacks).
- `rope {from:[x,y] | {actor, hand}, to:… , sag?, w?, color?, throw?:{at,dur,arc}, sway?:{amp,period},
  load?:{prop, scale, from:t0, to:t1, swing?}}` — a thrown / hanging rope; `load` carries a prop along it
  (the bag, the jerrycan). Ropes and water draw ABOVE occluders by default (`front: false` to put them behind).
- **Doors that move = the plate's painted door (owner 2026-10-21).** Never a guessed box: measure the painted door ONCE per
  plate into `plates_meta[plate].doors[name]` and name it in the shot — `rolldoor { door, open, shake, layer: "actors", z }`
  or `hinge { door, open, shake }`. The engine cuts the moving door out of the plate (its own slats / leaf, lines, colour and
  light, night/dawn variants included) and moves it along the measured perspective. Measure with
  `python pipeline/h2/plate_zoom.py h2/plates/<plate>.jpg x0,y0,x1,y1 out.png --step 10 [--quad x,y,…]` (stage coordinates,
  the quad drawn over the painting to check it); every light variant of the place gets the same `doors`.
  - roll shutter: `{ kind: "roll", quad: [tl,tr,br,bl] (top = where the painted curtain's bottom strip — rail + handle —
    starts, bottom = the floor), rail: u (that strip's height / the quad's), src: { quad: the painted slats above, slats: n,
    cycle?: 1 } }` — `open` 1 = as painted, 0 = shut to the floor (old values keep their meaning).
    A shutter painted rolled UP shows no slats: add `src.plate: "<twin painted SHUT>"` (pixel-locked `base` twin) and the
    slats + the bottom rail (from the twin's floor) come from it; put a `plate_fade` to that twin in the shot (dur 0.05, once
    it is shut) so build/preview ship it. Example: H2-E019 sh_s1_003 (mouth_open_day / mouth_shut_day, a rear-view code car
    cut by the slam: body behind the curtain once past the plane, bumper in front).
  - hinged leaf (door, gate, lorry ramp, hatch): `{ kind: "leaf", quad: closed corners, hinge: "left"|"right"|"top"|"bottom",
    open: the corners swung 90° (hinge corners repeat), painted: "closed"|"open", inside?: colour of the opening behind a
    painted-closed door, patch?: { poly, from: [dx, dy] } (plate copied from an offset over a painted-open leaf once it
    moves — pick an offset along the ground's lines), tex?: { u: [a,b], v: [c,d] } (only the clean part of the painted leaf,
    e.g. where a painted barrier crosses it), z? }` — `open` 0 = closed, 1 = 90°. The free edge runs on the ellipse through
    the closed and open corners, so a ramp, a door into the room or a gate toward the camera all keep the plate's angle.
  - `validate.mjs` warns on any `rolldoor` / `hinge` without `door`. The old box forms (`quad` / `x,y,w,h`) stay only for
    plates with no painted door at all.
  - Measuring a door does NOT open it: every shot that opens it needs the object, e.g. `{ "type": "hinge", "door": "cabin",
    "open": [["20%", 0], ["30%", 1]] }` (H2-E025 sh_s7_028_1 had only the door SFX). A door painted on an object that is itself
    a plate occluder (a cabin / building in `fg` with all four door corners inside its polygon) is lifted above that occluder
    together with its dark opening (engine 2026-11-03; before, the occluder's painted closed door covered the moving one).
- `tint` may change in the shot: `tint: {color, alpha, to:{alpha, color?, at, dur}}` (lights off / on).
- Gaits: `go: {to, gait: "climb"}` (side-on ladder), `"climb_back"` (face-on ladder, seen from behind),
  `"crawl"` (hands and knees under smoke), `"slide"` (down a pole). Poses `crawl`, `pole_slide`, `climb_hold`.
  On ladders and poles the feet leave the floor: give the actor a fixed `s` (plates_meta notes) and `offWalk: true`.
- Expression `eyes_closed` (no "z z"). Props (`prop` in hand, or a free `prop` object): `air_set` (breathing set),
  `jerrycan` (water, blue), `fuel_can` (red), `tin`, `pot`, `camp_stove`, `shopping_bag`, `bottle`, `bucket`,
  `hose_roll`. Body item `air_pack` = a breathing set worn on the back (add it with a variant or a one-shot `who`
  variant). Cast variant `nell@no_backpack` once she has shrugged the backpack off indoors.

**Carrying props (H2-E002, owner 2026-10-18).** With `cast.json → "carry": true` a held prop keeps screen-up
(a tray stays level, a bucket hangs straight) and some set the holding arm: `tray` is held flat at shoulder height,
`plates` / `napkin_bottle` on the palm at waist height, `bottle_case` in front with both hands. Upright props:
`tray plates napkin_bottle bottle_case wine_glass bottle ticket padlock radio bucket bucket_full pot jerrycan fuel_can
shopping_bag cool_bag paint_tin satchel`. Props have real sizes (a bucket ≈ knee-high when it hangs). A prop that is
put down must reappear as a free `prop` object where it was put; never let a held prop just vanish.

**Sound beds.** A looped id (`amb-*`, panic crowds) in a shot's `sfx` runs to the END OF THE SCENE unless the cue has
`dur` — cue a bed once, give it a `dur`, and switch the scene bed with `scenes[n].ambience_until`; `scenes[n].ambience_from: "<shot id>"` starts the scene bed
with that shot (a quiet opener before a loud hit). The build drops a
repeat of the same bed while it still plays (anomaly). The scene ambience must fit the place and the moment (a busy
restaurant only while the diners are there; a quiet room after).

**Now vs. not-now (owner 2026-10-18, H2-E002-1).** A line that comments, explains a general fact, remembers, imagines
or speculates ("People think a waiter just carries plates", "It's the staff's test code, learned by every new starter",
"you have walked this floor ten thousand times") must NEVER be staged like the live story — the viewer reads it as
"happening now" and the plot gets confused. Give it `stage.look: "memory"` (sepia, washed, vignette, cream edge) or
show it through the live action itself (the character doing exactly that now). A memory shot may use a past state of a
place (the busy dining room) — the live story never does.

**No explanatory thought bubbles.** A `bubble` that only illustrates the narration (a tray and glasses for "a waiter
never walks past a guest") reads as fake. Show it in-world (an action, a written ticket / order pad / note in the scene,
a phone screen) or as a memory shot. Bubbles only for a character truly picturing something specific, rarely.

> Moved to modules: `guide/animals-farm-site.md` (see "Modules" at the top).

**Engine pass 2026-10-21 (after H2-E005) — use these instead of the old workarounds:**
- **Vehicles**: `{ type: "vehicle", id, kind: "car"|"van"|"pickup"|"recovery"|"lorry"|"livestock"|"plough", x, y (wheels on the
  ground), s?, face?, color?, cabColor?, glass? (0..1), moves: [{ at, dur, to: [x, y], ease? }] (reversing = moving against
  `face`), run: [[t0,t1]] (shake + exhaust), lights: [[t0,t1]], beacon: [[t0,t1]] (flashing roof light: recovery, plough),
  ramp: [[t, 0..1]] (livestock: 1 = rear ramp down on the ground, 0 = shut), z? }`. Riders: actors with `ride: <id>` and
  `seat` — car `driver`/`passenger`, van `driver`, pickup `driver`/`bed`/`bed2`, recovery `driver`/`bed`, lorry/livestock
  `driver`, plough `driver`/`back`/`back2`; they are drawn inside, seen through the window. When a vehicle painted on the plate
  must move, frame the shot so the painted one is out of view (or cover it with a `shape` in the ground colour) and use a
  code vehicle instead.
- **Hinged doors and gates**: `{ type: "hinge", kind: "door"|"steel"|"field_gate"|"bars", x, y (hinge foot), w, h, side: 1|-1
  (which way the free edge lies), open: [[t, 0..1]] (0 shut → 1 swung ~85°), toward?: true (swings toward the camera),
  color?, shake?: [[t, dur, amp]], z? }` — sorted with the actors (people walk in front of / behind it). Two leaves = two
  objects. Over a gate painted shut, cut the painted one out of the shot's frame or cover it.
- **Turning a held prop over time**: step `propTo: { rot, dur, ease }` (degrees, + = clockwise in the figure's facing frame;
  works on upright props too: a crook swung forward at an ankle ≈ `rot: 90`). `prop: {type, rot}` on a later step now
  re-aims the same prop instead of being ignored.
- **Pose mixer**: `pose: { legs: "kneel", arms: "reach_forward", lean?, ht?, bob?, sway?, view? }` (or `base: "…"` + one
  part) — the legs/body height of one pose with the arms of another. New poses `kick` (near leg swung high forward) and
  `hook_low` (both arms low forward: a crook hook, a jab).
- **Moving with a cycle**: `go: { to, gait, cycle: "climb"|"wave"|"paddle"|"crawl"|…, rate?, cx? }` runs that cycle while
  moving (phase from the distance, or `rate` cycles per second; `cx` = the ladder offset for `climb`). Animals: `go: { gait:
  "climb" }` (or `cycle: "climb"`) scrambles up a ladder; pose `dangle` = carried / lowered on a strap (use `offWalk` + a rope).
- **Crowds always depth-sort** with the actors, objects and occluders by their feet y (a herd you walk inside, a crowd behind
  a gate). A crowd that must stay behind everything (a far view through a window) takes `layer: "back"`.

**Engine pass 2 (2026-10-21):**
- **Strides are calibrated**: each gait's stride is measured from its own leg swing and scales with the figure's size, so the
  planted foot stays put for big and small (far) figures alike. Default speeds are unchanged (stage px/s): give a far,
  small walker its own `speed` or `dur` so it does not race.
- **Torch beam from the hand**: `beam { follow, from?: "hand"|"head", hand?, aim?: [x, y] | angle?, len?, spread? }` — comes
  from the hand when the actor holds a `torch` (from the head for a head torch); `aim` points it at a stage point.
- **Crowds turn their heads**: crowd `look: [{ at, to: "up"|"down"|"camera"|[x, y], dur?, spread? }]` — "every face turns up
  to the glass" (`up`: they lean back and look up), "turns toward your voice" (`[x, y]`: they face it and tilt to it), one
  after another over `spread` seconds. Works on animal crowds too (necks rise / turn).
- **Actor head tilt**: step `head: deg` (− = looking up, + = down).
- **Talking without a quoted line**: `expr: "talk"` or a step `chat: seconds` moves the mouth in a speech rhythm (reported
  speech, someone explaining off-mic); `say` stays for quoted lines (lip-sync to the voice).
- **No blinking**: actor `blink: false` (or a step `blink: false|true`) — a stare.
- **Light check**: `node pipeline/run.mjs h2-light <ID> --scenes` before writing plates.json (the lights each place needs);
  `h2-merge` reports plate light vs scene time shot by shot. A line that moves the time itself ("At dusk…", "Last night…")
  sets `stage.light: "dusk"|"night"|…`.

**Engine pass 3 (2026-10-21):**
- **Several ground lines**: `plates_meta.<plate>.grounds` (or a one-off `stage.grounds`) = `[{ id, area: [x0,y0,x1,y1] |
  poly: [[x,y]…], ground: [[y, px], [y, px]] }]` — a raised cow standing, a stair, a deck on the water, a rooftop. Feet inside
  an area take its size; an actor (or crowd) with `ground: "<id>"` uses that line anywhere; a step `ground: "<id>" | null`
  switches it (climbed up / stepped down). Parlour plates have `stalls` (the raised standing, s 3.1).
  A STAIR flight: an entry with `line: [[x,y],[x,y]]` (bottom nosing → top nosing) and `steps: n` (count the treads on the
  plate) — at motion 6 the feet stand on the treads (without `steps`: on the slope line).
- **Size never jumps**: during a `go` the size blends from the take-off size to the landing size (an `arc` no longer shrinks the
  figure); `go.ground` names the line at the landing.
- **Resize over time**: step `resize: { scale: k | s: px-per-unit, dur, ease }` (× the plate size, or an absolute size now).
- **Jumping / dropping down**: `go: { to, gait: "jump", dur?, arc?, ground? }` — an airborne tuck along an arc (default arc
  ≈ 45 figure units), then a short landing crouch (`land: false` to skip) before the next pose. Poses `jump_air`, `land`.
- **Props**: `hay_bale` (both hands, in front), `food_tray` (canteen tray, both hands), `blanket` (folded, both hands),
  `key_ring`, `chain` (hanging, with a padlock), `hose_nozzle`; body item `blanket` (wrapped over the shoulders: cast
  variants `you@blanket`, `esme@blanket`); `prop: { type, hand: "mouth" }` holds a prop in the teeth (a torch while climbing —
  a `beam` follows it from the mouth).
- **Coloured pours**: `water { …, color, core }` — grain `#d9b75e`/`#f4e2a6`, diesel `#c8322a`/`#f08a6a`, milk `#f4f2ec`.
- **Rope styles**: `rope { style: "chain" }` (steel links: a chained gate, a chain across doors) and `style: "hose"` (a black
  rubber hose from a tank tap to a hand).

**Engine pass 4 (2026-10-21):**
- **Anonymous people as actors**: `who: "generic"` (+ `seed`, + `key` when there are several) or `who: "g<seed>"` (the same
  person as generic crowd member <seed>) is a full actor — `do` steps, props, `say`/`chat`, poses. Generic actors (only
  they) take `dress: { hair, headwear, body, face, height }` to look like someone specific: the grandfather in a memory
  (grey `flat_cap`, white `beard`, brown coat), a passer-by in a red coat. Never use `dress` to restyle the approved cast.
- **Crowds change behaviour in a shot**: `phases: [{ at, behavior, go?, face?, pose?, panic?, expr? }]` after the crowd's own
  `behavior`/`go` — each phase picks up where the crowd was (a move stops where they got to when the next phase starts);
  `go.at` is relative to the phase. `go.away: [x, y]` (+ `dist`) scatters every member away from a point (a flock bolting, a
  crowd fleeing a bite) instead of toward `go.to`. Works for zombie, human and animal crowds; `look`, `jerk`, `freeze` still
  apply on top. A crowd that finished a move keeps facing the way it went.

**Engine pass 5 (2026-10-21):**
- **Partial occlusion — `sink`**: an actor (field or step) or a crowd takes `sink: depth` (0..1 of a person's height hidden
  from the feet up) or `{ depth, edge: "straight"|"grass"|"leaves"|"crowd"|"water", to?, at?, dur? }` (`to` sinks / rises over
  time: crouching down into the maize, wading out of a pond). The cut follows the figure. Use it only where something in
  the picture explains it (stalks, bushes, a pond, a packed crowd in front) — on open ground it reads as cut-off legs.
  Occluders still do the solid things (counters, cars); `z` on an actor still forces it in front of / behind an occluder.
- **Phone signal**: `phone_ui { signal: 0..4 | [[t, n], …], notice: { text, at, until? } }` — the bars change on their beat;
  at 0 they grey out and the line under the contact reads "No service"; `notice` puts a grey pill across the chat ("Call
  failed", "Message not sent").
- **Flashes of other plates in one shot**: `stage.flash: [{ at, dur, plate, cam?: { from: [x,y,z], to: [x,y,z] }, look?:
  "memory" }]` — quick cut-ins of other places inside one narration line ("the hooter, the stair, the sale ring, the
  parlour"), plate only (no figures), ≥ 1 s each (no FLASH CUT), the stage underneath carries on.
- **Moving shapes**: `shape { d, …, keys: [[t, { x?, y?, rot?, scale?, alpha? }], …], origin?, ease? }` — a plank swung onto a
  window, a board sliding, a sign falling.
- **Mouths on beards**: a bearded face now opens a small skin-coloured patch round the mouth when it talks or gapes, so the
  mouth reads on the beard (no change for faces without a beard).

> Moved to modules: `guide/boats.md` (see "Modules" at the top).

**Precipitation (H2-E005).** `{ type: "precip", kind: "hail"|"rain"|"snow", n?, area?: [x0,y0,x1,y1], speed?, angle?, size?,
color?, alpha?, grow? (s to full density), front: true }` — falling hailstones / rain streaks / snowflakes over the stage
(`front: true` to fall in front of the actors). Pair hail with `fx.shake` on impacts and the hail sound.

> Moved to modules: `guide/animals-farm-site.md`, `guide/fights-combat.md` (see "Modules" at the top).

## 3. Rules

1. **One idea per shot, staged so a viewer gets it in one second — and ACT WHILE NARRATING (owner 2026-11-27, H2-E040)** — who, where, what changes. Show the ACTION of the line continuously **while the voice is speaking** (never pause/freeze waiting for a line or clause to finish before starting the next move, weapon draw, or blow; chain compound actions seamlessly across beats and cuts).
2. **Continuity — ONE PLACE = ONE TAKE (owner 2026-11-23, H2-E018 2:38: "same place, the story goes on, but it keeps jumping to a
   new shot and zooming in")**: a plate is ONE painted camera angle, so a cut between two shots on the same plate can only re-zoom the
   same picture = a jump cut. With `cast.json → carry: 1` (h2-init writes it) h2-merge runs `pipeline/h2/carry.mjs`: consecutive shots
   of one scene on one plate become one continuous take — the next shot opens on the exact frame the previous one ended on and the
   camera GLIDES into its own framing (push-in / pull-back / pan, `stage.carry.glide` ≈ 0.6–1.4 s), every figure starts where it stood,
   facing the same way, in the pose it had (a short walk / turn / pose blend brings it to your planned start), a body still falling keeps
   falling, and anyone visible at the end of the previous shot whom you left out stays where they were. So PLAN THE PLACE AS A TAKE:
   - each shot starts where the one before ends — same people, same spots (same `ground`), same props in hand, the dead still down;
   - nobody appears out of nothing: a newcomer enters from off-frame / through a door, or is already in the shot before;
   - the people in the room stay in the room: a medium / close shot that leaves someone out must frame AWAY from where they stand;
   - framing changes are camera MOVES (wide → push in on the beat → ease back), never a new set-up of the same picture;
   - a real cut in one place only with a reason: another plate of the place (another angle), a time skip in the line ("At noon…",
     "Later…" — detected), or `"cut": "<reason>"` on the shot in the part file.
   A boundary that breaks these stays a hard cut and is reported: `node pipeline/h2/carry.mjs <ep> --check --parts N` (read-only,
   reads the part files) → POP (appears from nothing), JUMP (more than a step away at the seam / changes ground / a left-out figure
   fills the new framing), STATE (knocked down → standing: give it a rise), plus notes PROP (holds something else: `stow` / `draw` /
   `swap`), DEAD_IDLE (a live dead one kept standing: give it its move). Report after h2-merge: `h2/carry_report.json`.
   Characters keep their cast look; story variants (`@headtorch`, `@cut_hand`, `@engaged`) only in the parts listed in cast.json.
3. **Scale & ground**: feet on the plate's ground line inside `walk`; nobody floats or stands in a wall. In a
   close-up, zoom the camera — do not blow the figure up past the plate.
4. **Faces read**: in a crowd scene the protagonist is nearest the camera or clearly separated; the threat
   is visible in the same frame when the line is about danger.
5. **Content limits**: no gore, no bites shown, nobody killed on screen (a zombie lunges → cut away); death
   by absence; no children in danger. "Goes down under her" = the nurse is knocked out of frame, cut.
6. **Text on screen** only via `label` / `word` / `writing` / `sign` / `phone_ui`, English, short. Never the episode code.
7. **Sound**: list SFX the action makes on the shot (`sfx`), e.g. a slam on `doors` closing, `glass-break` on
   `crack`. Ambience per scene (`scenes[n].ambience`). Music only on a few `music_cues`.
8. Calm camera, accents only on the hits (SHOT_GUIDE §4). Never two accents in a row.
9. **Framing (owner 2026-11-01, H2-E020 review — "too many close shots, the people fill the frame, I can't see the
   setting"; make it cinematic).** Measure by the biggest figure's height on screen (feet → head top, as a share of
   the 1080 frame height; `validate.mjs` prints it per shot and per part):
   - **wide / establishing ≤ 25 %** — the place reads first: every new place and every scene opens here (or pulls
     back to here within the first 2 s), and big events (crowds, the mass kill, vehicles, weather) live here. ≈ 30–50 %
     of a part's shots (owner 2026-11-09: "I like many wide shots, 40–50 % is fine" — never cut wides just to lower the share).
   - **full / medium-wide 25–45 %** — the default: whole body, feet on the floor, the room around them, the props and
     the threat in the same frame. ≈ 30–50 %.
   - **medium 45–60 %** — dialogue, quoted lines, a prop in the hands, reactions. ≈ 15 %.
   - **close > 60 %** — ONLY a key beat: a reveal, a confession, a face at the twist, a hand on a key/lever. Mark it
     `stage.framing: "close"` (validate warns on any unmarked one), at most ≈ 10–12 % of a part's shots, never two in a
     row, and better reached by a slow push-in from a wider frame than started cold.
   - Composition: figures on the thirds, not dead centre; headroom above heads (the head never touches the top edge);
     use the plate's depth (figures mid-ground, an occluder or furniture in the foreground) instead of bigger figures;
     move figures back along the ground line (smaller `s` from the plate's measured ground) rather than zooming in;
     an object close-up (key, phone, note) is fine as an insert — it is not a figure close-up.
   - Deep zooms (≥ 1.6) are for objects/inserts and the key beats; a scene of people talking sits at zoom 1.0–1.35.
   - **Tools (2026-11-01, H2-E023).** `node pipeline/h2/framing.mjs <ep dir> [--file h2/parts/pNN.json] [--list]` runs the
     engine at five moments of each shot and reports the bands by screen time, per part, plus composition breaks (head cut
     or < 4 % headroom, feet cut at the ankles, a new place not opened wide, two closes in a row); `h2-merge` prints its
     summary. `--fix [--dry]` rewrites `stage.cam` in the part files (old copies in `h2/parts/_preframe/`): pulls back toward
     the band (new place / breather after 3 medium+ shots ≤ 25 %, others compressed, never above 45 %), fixes headroom and
     ankle cuts, keeps `framing: "close"` shots, accent pushes and readable screens/papers, and NEVER reveals a figure the old
     frame kept out (an actor waiting off frame, one that walked out, a vehicle's start/end) — its report names the shots a
     close plate still holds back.
   - **Close plates → painted margin.** When zoom 1.0 of a plate is already too close (the dojo: a figure at 55 % of the frame),
     `node pipeline/h2/plate-extend.mjs <ep dir> --only a,b` has the image API paint the world around the plate (the original
     sits pixel-exact in the middle) → `h2/plates/<id>__ext.jpg` + `plates_meta[id].ext = [left, top, right, bottom]` (fractions
     of the plate). The camera may then go below zoom 1 on that plate (to 1 / (1 + left + right)); coordinates, occluders,
     doors and spots stay as measured, tint covers the margin. Not under rain/snow without an `area` or a `plate_fade` (they
     are drawn for 1920 × 1080). Look at every `__ext.jpg` (a wall opened onto the street, a second copy of the room, a seam)
     and redraw with `--only <id> --force`. Twins are painted with their base's extension as a reference. NB merge_meta.cjs
     style re-generation of plates_meta.json must keep `ext`.
     Since 2026-11-09 (owner: seams, doubled doors, "a room inside a room", H2-E018 5:20 / 5:30 / 6:20): the painter draws the
     middle up to ~20 % bigger than the canvas had it; the fit searches scale 0.70–1.10, bends the painting onto the plate's lines
     (smooth dense flow) and feathers 7 % INSIDE the plate's edge, so the plate is pixel-exact except that band. Each side is
     checked (`agree` < 0.6 → that side is cut: no margin there, the camera stops at the plate's edge on that side). Default
     `--m 0.35` (lands near 0.2 a side), up to `--tries 3` paintings per plate, the best kept; `--paste-only` re-fits a kept
     painting (its m in `h2/extend/<id>__painted.json`).
   - **`cam.frame` for new plans:** `"cam": { "frame": "you" | ["you", "ines"], "size": "wide" | "full" | "medium" | "close"
     | 0..1, "place": "left" | "right" | "centre", "drift": 0.03 }` — the engine works out x, y, zoom from where the subjects
     stand at t = 0 (thirds: the subject looks into the open side; feet at 82–86 % of the frame for wide/full, 10 % headroom for
     medium/close). Prefer it to hand-typed zooms; `from`/`to`/`keys` still work.
10. **Detailed motion — every future episode, where the line needs it (owner 2026-11-02, after the E023 big-hall pass).**
   The detailed movement kits built so far are channel tools, not one-episode tricks: plan with them whenever a line shows an
   action, and add a new pose / step to the engine (with a demo) when the story needs one the kits lack. Nobody stands stiff
   through a line — someone moves, turns, reacts.
   - **Fights**: one `strike` / `combo` step per blow (wind-up, hit-stop, recoil are automatic), martial-arts mocap poses
     (guard, jab/cross/hook/uppercut, front/round/side/back kicks, knee clinch, sweep, blocks, bow, horse stance, `shuffle` /
     `bounce` guard cycles), joint locks (`arm_lock`), `grip`, breakfalls, `hit.getup` + `rise` for body blows, head blows
     kill; weapons (staff, crowbar, guns with aim poses, `reload`, knife); `reach-check.mjs` on every fight part.
     **Fights are FAST and continuous (owner 2026-11-02, H2-E023):** the narration says 1–2 short lines ("All four are down
     in seconds") and the line's `pause_after` (1.5–2.6 s) gives the shot room; the stage is ONE dense sequence — attackers
     already close or rushing in, a blow every ≈ 0.6–0.9 s, the hero turning / stepping between targets, the partner taking
     one, `cam.keys` pushes on the big hits, SFX on every contact. Never stretch blows to fit a long sentence; never stage
     one blow per narrated line.
   - **Small acting**: `expr` changes on the beat (scared → determined, `kiai`, `shout`), `look` turns to the sound,
     `tremble`, `hands_on_head`, `cower`, `hands_to_face`, `point`, `raise_hand`, hand signals (`sig_fist`, `sig_flat`), kneel
     to check someone, `hand_on_shoulder_walk`, carries, pours that tip the container, phones used (`phone_ui`).
   - **Crowds that live**: seated audiences (human crowd `pose: "sit_chair"` on each tier with its own `grounds` line, faces on
     the action), crowd `look` (heads turn), `jerk`, `freeze`, `phases` (sit → stand → panic run to the exit, `panic: true`),
     crowd `kill` waves for mass kills, zombie `bang` / `still` / `lie` → `rise`.
   - **Bodies in space**: walk / run / sneak / sprint / `low_crawl` / jumps (`arc`), climbs that slide behind occluders, doors
     measured in `plates_meta.doors` that actually open, vehicles with riders.
   Check the previews for motion, not only for the picture: if a shot's line is an action and nothing moves, restage it.
11. **The hero never strolls beside the dead (owner 2026-11-16, H2-E035 13:59 / 16:29 / 18:22).** Live dead within ≈ 5 m = he
   fights, flees or is hidden by something IN the plate; a herd within ≈ 20 m = he sneaks, hides or runs; dead the line puts far
   away ("behind you", "far below") are staged far or without him; "pour / surge / charge / stream" = the dead RUN; he reacts
   within 0.5 s of being seen. `stage.nearOk: "<why>"` only where the script wants the closeness (stand still in the dark). Gate
   `node pipeline/h2/threat-check.mjs <ep dir> --part N` clean — `guide/threat-staging.md`.

## 4. Workflow for one part (agents)

1. Read: this guide (the core), `pipeline/h2/ENGINE_INDEX.md`, the modules your brief names (`pipeline/h2/guide/`), `pipeline/SHOT_GUIDE.md` §4 (camera tiers).
   Your part's data in ONE call: `node pipeline/h2/part-pack.mjs <ep dir> --part N [--from <id> --to <id>]` — scenes with their
   % CAST lines, every shot (id, video time, dur, layout, tags, day card, the clause to draw), the plates meant for the part
   (light, twin, subject, spot / ground / door / occluder names, `measured`), the cast ids and variants valid in the part, the
   crowd mixes. `--plate id,id` = coordinates of the plates you stage on. Do not dump shots.json / plates_meta.json /
   cast.json / plates.json / timeline.json with `node -e`, `cat` or `sed` (they were ~10 % of all planning tokens).
   Look at the plates you will use (`episodes/<ep>/h2/plates/<id>.jpg`, coordinate grids in `h2/grids/`,
   `h2/grids2/`, or make one: `python pipeline/h2/plate_grid.py <ep>/h2/plates <out dir> id,id`).
2. Write `episodes/<ep>/h2/parts/pNN.json` (NN = part, two digits):
   `{ "part": N, "shots": [ { "id", "stage", "sfx"? , "fx"? } ], "scenes": { "<scene n>": { "location", "ambience", "ambience_vol"? } },
     "music_cues": [ { "from": "<line id>", "to": "<line id>", "mood" } ], "facts": { "<line id>": "short real fact" } }`.
   Every `layout: "full"` shot of the part gets a `stage`; `card` / `scorecard` / `fileclosed` shots keep
   their H1 layout (leave them out). Timings: prefer `"40%"` strings (they scale when the voice is re-timed);
   seconds only for short physical beats (a 0.3 s slam).
3. `node pipeline/h2/validate.mjs <ep dir> --file h2/parts/pNN.json` → fix every ERROR and warning. Shots with a `strike` /
   `combo` also run reach-check (a blow out of reach = a warning to fix). ERROR on a drawn `NaN` and on a `region` that is not a
   polygon `[[x, y], …]` (never a box); `nan-scan.mjs <ep dir> [--file …]` is the same NaN check alone (`run.mjs build` runs it).
4. `node pipeline/h2/preview.mjs <ep dir> --file h2/parts/pNN.json --tag pNN` → look at
   `h2/preview/pNN/snaps/contact-sheet.jpg` (and single frames there). Check: figures stand on the floor at a
   believable size, nobody inside a wall/desk, faces readable, the action of the line is visible, no two shots
   in a row look the same. Fix what is broken, then STOP and report: the picky visual pass is done by a FRESH review
   agent with `pipeline/h2/REVIEW_BRIEF.md` (one per 1–2 parts, after the planners; 2026-11-04 — a small context per
   look and an eye without the planner's assumptions). Use `--shots id,id` to re-check a few.
   Token budget (2026-11-04): every image and every output line stays in your context until you finish — open the contact
   sheet first and a single frame only for a shot that looks wrong there; re-preview only the shots you changed; validate
   prints only problems (`--verbose` adds the per-shot lines); pipe any other long output through `| tail -n 40`; look names
   up in `pipeline/h2/ENGINE_INDEX.md` and read only the modules you need — never `channel/h2/rig.js` / `stage.js`.
5. SFX names: search the channel library — `node pipeline/sfx-find.mjs door slam metal` (`--amb` ambience beds, `--bgm`
   music by mood); never print the whole `library.json` (~2,600 items).
   A new sound = `{ "name": "new-id", "at": 1.2, "desc": "what it sounds like (ElevenLabs prompt)" }`.
   Ambience ids start with `amb-`. Music moods: tension, suspense, curious, somber, warm, hopeful, calm,
   climax, ending — 1–2 short cues per part at most, on the emotional peak.
6. Never edit shared files (rig.js, stage.js, cast.json, plates_meta.json, shots.json, other parts). If a plate's
   scale/walk is wrong, compensate with `scale` on the actor/crowd and REPORT the correction.
7. Engine passes only (not planners): before the first edit to rig.js / stage.js take a regression baseline —
   `node pipeline/h2/regress.mjs baseline --set <name>` (~600 shots of recent episodes + their `_demo` shots, rendered in node, no
   browser, ~15 s) — and after every change `node pipeline/h2/regress.mjs compare --set <name>`: every old frame must be identical
   (exit 1 + the first differing characters of each changed frame otherwise). `--engine <dir>` renders a backup copy of the engine.

## 5. Occluders, screens and paper (2026-10-17, owner feedback on the first render)

**Occluders (masks) — never fake them with drawn shapes again.** A figure goes BEHIND furniture, cars, counters,
glass, reeds… through a piece of the plate itself: `episodes/<ep>/h2/fg/<plate>.json` =
`{ "fg": [ { "id": "desk", "poly": [[x,y], …], "z": 770, "alpha"?: 0.4, "tint"?: "#9fc4d6", "tintAlpha"?: 0.18 } ] }`.
The polygon is cut out of the plate image and drawn over every actor / crowd member whose feet y < `z` (they stand
behind it); feet y > `z` = in front. Rules: hug the object tightly (a loose polygon also hides people in the aisle
next to it); only solid things with a clear front edge (counter, desk front, car body, bus side, bed, railing panel,
boat hull, foreground reeds/plants, door frames); `z` = the object's front base line on the floor; glass = `alpha`
0.35–0.5 (+ a faint `tint`) so people behind it read as "behind glass". A shot can drop one with
`stage.fgOff: ["desk"]` or add a one-off with `stage.fg: [...]`. Check with preview: nobody's feet vanish where
they should not. Open railings (stairs, decks, landings; H2-E036): never one polygon round the railing (it hides people
behind the gaps) — measure handrails / posts / stringers into `h2/rails/<name>.json` and build them with
`python pipeline/h2/rail-fg.py <ep dir> h2/rails/<name>.json --plates <plate>[,twins]` (one fg polygon per group, gaps open).

**Phone screens are always detailed** (owner 2026-10-26) — never a phone built from `shape`s. `phone_ui` apps: `app: "weather"`
{ place, loaded (s, "Loading radar…" before), move: [from, to], moveEnd, days, day, headline, detail, updated, signal, notice } = a
rain radar (map with river, island, streets, the hospital pin "You", a storm cell crossing, timeline, forecast card); `app:
"alarm"` { alarm, label, setAt (the switch flips on), rings, others } = the clock app. The held `phone` prop has a lit screen.
**Screens.** `phone_ui` is a real messaging app now: `{ from, time, avatarHair, messages: [ { from: "them"|"me",
text | photo: "<insert id>", time, at, typing? } ] }` — older messages with `at: 0, typing: false` give context;
new ones appear on their beat with a typing indicator, the chat scrolls. `screen { quad: [tl, tr, bl], insert |
lines: [...] | ui: "vitals", at, step, flicker, glow }` puts a picture / text / monitor UI onto any monitor, TV,
tablet or window in the plate (quad = three corners in stage px). `paper { x, y, w, h, rot, title, lines, notebook,
at, step, ink, front }` = a note / notebook page whose handwriting writes on line by line (notes, lists, the camp
rule, the pharmacist's notebook). Use them wherever the line is ABOUT something written or shown — never an empty
grey box.

**Inserts** (illustrations shown inside the animation: a phone photo, a TV picture, a page in a bubble):
add `{ "inserts": { "<id>": { "kind": "photo"|"diagram", "aspect": "3:4"|"4:3"|"16:9", "prompt": "…" } } }` to
`episodes/<ep>/h2/inserts.d/pNN.json` and run `node pipeline/h2/inserts.mjs <ep dir>` (image API, ≈ 1 min).
No text in the picture — put text in `lines` / `paper`.

**No FILE NOTE** (owner 2026-10-17, H1-E001-1 review, both methods): no case-file pages, no fact tabs, no `facts` in
part files — the job knowledge lives in the narration and the stage action. Never draw fact labels in a shot.

**Script system v5** (H2-E001 on, owner 2026-10-17): every `@ RULE` card carries a big illustration (left half of the
card): `diagram_art: { "rule_<rule shot id>": "objects only — the thing the rule is about, no people, no text" }` in the
part file, drawn after h2-merge by `node pipeline/diagram-art.mjs <ep>` (h2-merge and the build flag a card without
one). Ep. 1's open case file has a loud CASE OPEN stamp and the narrator's "Case still open." (tts adds it). The v5 card shots need no stage and are drawn by the builder: `layout: "rule"` (`@ RULE` card),
`card` (`@ STATUS`), the day card (any shot with `day_card` — the first ~1.3 s of the scene are covered, so start the
stage action after it), `scorecard` + `fileclosed` (Ep. 2) and `fileopen` (Ep. 1's open case file). Ep. 1's last part
still gets the top-level `portrait` stage: it becomes the photo on the open case file.

**Engine pass (H2-E008, 2026-10-22):**
- **Haul truck** `{ type: "vehicle", kind: "haul", id, x, y (wheels on the ground — or the lake bottom: wheels may stand in
  water), s?, face?, moves, run, lights, flash: [[t0, t1, rate?]] }`: a two-storey mine haul truck (900 × 470 rig units: a
  person = 100), yellow, tipper body over the rear wheels, canopy over the cab, the cab up on the front deck reached by a steep
  steel ladder from the front bumper (ladder foot at rig [432, 0], top [392, -300] — climbers use these × s), deck rail. `flash`
  = the blast code on its roof work lights (three short, one long, repeating; `rate` 2 = twice as fast) with a big halo that
  reads even when the truck is tiny (far shots: s 0.03–0.08). Seats `cab` (standing at the wheel behind the windscreen) and
  `deck` / `deck2` (the open front walkway left / right of the cab: drawn IN FRONT of the body). Any `vehicle` takes `water: <stage y>`:
  everything below that y is cut away (wheels standing in a lake). Moss is never painted on a plate: always this object. **Helicopter** `kind: "heli"` (small, no wheels; `y` = its belly
  in the sky; `moves` to fly it; the rotor spins while `run` or always when no `run`).
- **The blast code on any light**: `glow` objects take `code: true | rate` → the glow follows the three-short-one-long pattern
  from its `at` (a phone flashed back from the roof, the truck's lights when the truck itself is off screen).
- **Props** (rig.js): `megaphone`, `fire_extinguisher`, `bar_stool` (both swung like clubs along the forearm), `rifle`, `candle`
  (upright; add a small warm `glow` that follows the hand for its light), `jug`, the five pictogram cards `card_water`,
  `card_danger`, `card_quiet`, `card_come`, `card_no` (held up upright: white card, thick black pictogram, no letters), and
  `hard_hat_lamp` (Oduya's orange helmet with its lamp: carried by the brim, or a FREE prop lying on the floor; add a `glow`/
  `beam` for the lamp). Body item `drawing_tube` (a long cardboard tube slung on the back). W01 crowd mix `quarry` (the dusty
  dead of the quarry: overalls grey/orange, hard hats, opening-party dress and grey suit, plain street dead).

**Engine pass (H2-E007, 2026-10-22):**
- **Ambulance** `{ type: "vehicle", kind: "ambulance", id, x, y (wheels on the ground), s?, face?, moves, run, lights,
  beacon: [[t0, t1]] (the two roof beacons flash blue), rear: [[t, 0..1]] (the back doors at the left end: 0 = shut, 1 = wide
  open, dark empty body), z? }`: a white box ambulance (320 × 176 rig units: a person = 100; ≈ 6.5 m long, 2.8 m tall — size it
  from the plate's ground line), cab to the right, a red side band (as the painted Kiln Lane ambulances). Seats `driver` (behind the windscreen) and `back`.
  A silent roll = `moves` with no `run`; driving = `moves` + `run`; turning round = `face`.
- **Headwear** `mortarboard` (graduates: black square board + skull cap) and `bonnet` (the dean's soft velvet bonnet). **Body**
  `chest_lamp` (a small red bike lamp clipped to the chest with a red glow; `color`).
- **Props** (rig.js): upright (CARRY) `roses` (a bunch of yellow roses in a paper cone), `kit_bag` (big orange paramedic bag),
  `tablecloth` (white cloth hanging from the hand — waved), `oil_bottle`, `iv_bag` (a fluid bag with its line), `crate` (in both
  hands); along the forearm `mic_stand` (the base forward — jabbed); FREE floor props `stretcher` (wheeled trolley stretcher: a
  lying figure goes on top, feet line ≈ the mattress) and `carry_chair` (tracked evacuation chair, handles at the back = left;
  a sitting figure on it; move chair and rider with the same `moves`).
- **Crowds**: generic_humans entries may carry a 3rd "extra fields" object (graduation gowns = `["jacket", "#1b1b1b",
  { "length": "coat" }]`). W01 mixes `campus` (the dead in black graduation gowns, mortarboards, library staff with lanyards),
  `hospital` (nurses in blue scrubs `zh_nurse`, a porter in white `zh_porter`, a patient in a dressing gown `zh_patient`) and
  `crew` (ambulance crews in green uniforms `zk_crew`).

## 6. Motion layer, marks and code diagrams (2026-10-17, both methods)

H2 stage shots take the same `motion` and `marks` lists as H1 (pipeline/SHOT_GUIDE.md §8; part files may give `at`/`dur`
as "40%" of the shot like stage times): shake on slams, sound-wave `rings` on screams/alarms/engines, `puffs` from vents,
`glow`/`tint`, and marks (box, circle, ✓/✗, label with leader, arrow, tag, counter, popup supply card, gauge, countdown).
Image marks ride the stage camera; screen marks stay put. No full-frame diagram pages over a shot (owner
2026-10-17: `diagrams` stays empty, as in SHOT_GUIDE §8). `transition` is H1-only (H2 plates
change state with `base` plates + the stage's own fades).

## 7. Owner review notes (H2-E002-1, 2026-10-18) — check these before every render

- **Continuity of a running event**: a crowd / chase spread over several shots runs on ONE clock — each shot starts
  where the previous one ended (positions, how far the crowd got, the room's state: knocked chairs, dropped props).
  Never reset a scene to an earlier state in the next shot. The threat stays where the story put it.
- **Signature items are situational**: a costume item tied to an activity (a rope coil, a breathing set, a backpack)
  is a cast VARIANT worn only in the scenes where the character does that activity (`rae@rope`), not all the time.
- **Props must read at a glance**: drawn clean and big enough — keys with a round bow, shaft and teeth (brass);
  padlocks with a thick shackle, body and keyhole; glassware as ONE connected outline (bowl, stem, foot). Check props at
  close-up size (a test frame with figures at `s` ≈ 9) whenever a new prop is drawn.
- **Steel doors are opaque**: the `doors` object is glass (translucent); lift/steel doors are drawn as opaque panels.

> Moved to modules: `guide/vehicles.md`, `guide/cast-items.md`, `guide/animals-farm-site.md` (see "Modules" at the top).

- **Engine pass 2 (H2-E010, after review):** zombie crowd `behavior: "still"` (arms hanging, slumped, head low — the dead that
  stopped hearing; a phase into it lowers the arms over `blend` s, default 1.2) and actor pose `z_still`; poses `sing` (the near
  hand holds a mic at the mouth — `prop: { type: "mic_gold" }`, no `rot`), `sing_out` (arms flung wide, head back),
  `carry_back` + `ride_back` (piggyback: the rider `attach`es to the carrier with dx ≈ dy ≈ −0.11…−0.2 × the figure's px height,
  `z` just behind the carrier); actor `sweat: 0..1` (field or step: a drop at the temple, over the hair); prop `honey_jar`
  (amber, gold lid — `jar` stays the red jam jar); `fire { gas: true }` (blue gas-hob / camp-stove flame); `glow` / `ringwaves`
  with `follow: <actor>` + `from: "head" | "hand" (hand 0|1) | "feet"` + `dx` / `dy` ride on that actor (a phone glowing in a moving
  hand); `hinge { door, insidePlate: "<plate id>" }` fills the opening with another plate of the same camera (a variant painted
  with the gate open) instead of the flat `inside` colour — build and preview copy that plate.

**Engine pass (H2-E012, 2026-10-24 — police officer, prison):**
- **Zombie crowds lying and rising**: crowd `behavior: "lie"` (every member lying on its side in the grass / on a street, a faint
  breathing sway — the starved dead that go still) and a phase `{ at, behavior: "rise", spread?: s (1.4), blend?: s (1.6) }` (each
  member sits up and gets to its feet, lie → sit → stand, starting within `spread` s of the phase, one after another). After a
  `rise` a later phase can `move`. Actors keep `lie_side`/`lie_back` → `sit_floor` → `z_stand` steps.
> Moved to modules: `guide/vehicles.md`, `guide/cast-items.md`, `guide/trains.md` (see "Modules" at the top).

- **Props — upright by default** (new rig list `PROP_UPRIGHT`: screen-up without cast `carry`; `upright: false` opts out):
  `signal_lamp` (tall lamp box hanging from its top handle, the big lens on the front face; `light: "white"|"red"|"green"|"off"`
  = lens colour + a soft halo and a forward beam of that colour, `beam: false` = halo only; point it with pose `point` / held at
  the chest in `bar_drive` / `push` it stays a lamp — add a `glow` that follows the hand in the dark), `flare` (red railway hand
  flare: burning red-orange head + sparks that FLICKER on the figure's clock when held; a free `prop` object shows it at rest —
  lying on the ground = `rot: 90` / `-90`; always add a red `glow { follow, from: "hand", color: "#ff4a2a", flicker: true }`),
  `track_maps` (a fat sheaf of yellowed folded track maps held by its top edge), `crisps` (crinkly packet held by the crimp,
  `color` default yellow), `bottle_water` (clear plastic water bottle, blue cap, plain label band, `level` 0..1 — `bottle` stays the
  old solid pale-blue bottle), `trolley` (see below).
> Moved to modules: `guide/trains.md`, `guide/animals-farm-site.md`, `guide/vehicles.md`, `guide/cast-items.md` (see "Modules" at the top).

**Engine pass (H2-E014, 2026-10-25 — surgeon, hospital: rig items):**
- **Hand index** (all items, all views): hand / arm 0 is drawn to screen-LEFT in front and back views — with `face: 1` hand 0 = the
  figure's RIGHT hand in front view and its LEFT hand in back view (`face: -1` mirrors both). Side view draws both arms as one line (no near /
  far): hand 1 stays the default prop hand.
> Moved to modules: `guide/cast-items.md`, `guide/vehicles.md`, `guide/set-pieces.md` (see "Modules" at the top).

- **Rain sheet** — `precip` (`kind: "rain"`) adds `sheet: true` = a wind-driven downpour that turns the scene grey: dense long streaks
  (n 900, angle 20°, speed 2100), soft gust curtains sweeping across, splashes on the ground band `ground: [y0, y1]` (default the
  bottom 18 % of `area`) and a grey wash (`wash` 0..1, default 0.5, `washColor`); `front: true` to fall over the actors. Any precip:
  `stop: t` (+ `fade` s, default 3) = it thins and has stopped by t (with `grow` for the start: "the rain comes down like a curtain").
> Moved to modules: `guide/cast-items.md` (see "Modules" at the top).

**Plate detail for deep zooms (owner 2026-10-25, H2-E013 review: "a zoom into a wide plate looks soft — redraw the zoomed part").**
After the parts are final: `node pipeline/h2/plate-detail.mjs <ep dir> [--min-zoom 1.5] [--only plate,…] [--dry]`. It finds every
region a shot's camera shows at zoom ≥ 1.5 (from / to / keys / follow), crops it from the plate, has the image API (Muse first →
imgstudio) redraw it "same framing, nothing moved, more detail", aligns the redraw onto the plate (ORB + ECC, edge-match ≥ 0.22 else
skipped) and composes a bigger plate file (1920 × the deepest zoom px wide, ≤ 4800) with the redraws feathered in. The stage still
draws a plate at 1920×1080 stage px, so ground lines, spots, doors and occluders stay valid. Originals stay in `h2/plates_src/`
(compose always starts from them: `--compose-only` re-pastes), crops/redraws/regions in `h2/detail/` (`compose.json` = the line match
per region, lowest first — look at the lowest few side by side). Re-run it after a camera change; then h2-merge + build.

**Dropping through a hatch / climbing out (owner 2026-10-25, "the climb looks cut off, like a sudden fade").** Never end a climb with a
short `sink` + `hide` (reads as a fade): lower the figure with `go: { to: [x, y + body height], gait: "slide", dur: ≥ 1 s, ease:
"in"|"inOut" }` behind the occluder in front of the opening (the plate's hatch lip / the bus body: give the actor a `z` below it), and
`hide` only after the go has finished. Keep the figure's size fixed while it drops (`s` on the actor, or the occluder hides it at the
size it had) — a ground line that rescales with y makes it grow as it falls.

> Moved to modules: `guide/trains.md` (see "Modules" at the top).

**Engine pass (H2-E015, 2026-10-28 — owner: "0:00–1:11 too sparse, needs more detail and precision"):**
- **Vehicles look real**: `van` now has a darker lower panel (`"shade"` = the body colour darkened), wheel arches, sliding-door rail,
  handles, bumpers, mirror and tail light; `armoured` (the black armoured SUV) is a tall boxy SUV with roof rails, chrome window line,
  door seams + handles, mirror, side step, headlight and tail light, and **`door: [[t, 0..1]]`** swings the DRIVER's door toward the
  camera, showing the empty cab (seat, wheel) behind it. VEH `extra` entries accept the colour `"shade"`.
- **See-through gates**: `hinge { door, seeThrough: true }` moves only the painted ironwork (the plate's `<plate>__iron.png`, cut
  with `python pipeline/h2/iron.py h2/plates/<plate>.jpg --rect x0,y0,x1,y1 [--lo 55 --hi 105]`) and leaves no flat opening, so a
  crowd pressed on the far side shows between the bulging bars; pair it with the shot's `fgOff: ["bars"]`. build.mjs / preview.mjs
  copy the `__iron.png` next to the plate.
- **Staging lessons from the restage**: a beat must be the picture — a crowd "pressing on the bars" needs the gate closed in that plate
  (lawn_gates_dusk was drawn for it) and the gate bulging with it; men who "study faces" need room in front of the crowd, a camera
  close enough (zoom ≥ 1.6) and something that tells them apart (head torches lit); a car "with its horn blaring" = small blinking
  indicators + horn ring waves, not big ground glows; "climbing over a tram" = 8–10 climbers on the roof jumping down on the near side.

> Moved to modules: `guide/aircraft.md`, `guide/set-pieces.md`, `guide/cast-items.md`, `guide/fights-combat.md`, `guide/archery.md`, `guide/tanks-rail.md` (see "Modules" at the top).

### Crowd behaviors (phases or the crowd's own `behavior`; parameters on the phase, or on the crowd for its base behavior)
- `slump` — sitting on the floor against a wall, head dropped, eyes down, arms hanging (Day 23 "switched off").
- `sit_down` `{ at, spread? (4), blend? (1.4), order?: left | right | random }` — standing → slumped, one by one.
- `sit_up` `{ at, spread? (0.15), blend? (0.32), face?, order? }` — from `lie` or `slump` / `sit_down`: all snap upright, arms up.
- `rise` after `slump` / `sit_down` / `sit_up`: sit → stand (spread 1.4, blend 1.3), then any later phase (`move` …).
- `pour_edge` `{ at, edge: x | [x, y], from?: [x, y], speed? (400), gap? (0.3), dur?, lanes? (50), drop? (520), clip?: true | false,
  tumble? (120) }` — a line of sprinting dead (arms out) runs to the edge and goes over with a little tumble; members recycle, keep
  n ≥ (run + fall) ÷ gap. As the crowd's own `behavior` the line is already full at t 0 (`start`, default −60 s, is when it began;
  `dur` counts from there); as a phase it starts at `at` (negative = began in an earlier shot). `clip: true` cuts them away below the edge line (an edge seen from the track: they drop BEHIND it); `false` =
  side-on, they fall in the open. ≤ 30 members per crowd: 2 crowds (near + far, small `scale`) for "hundreds".

> Moved to modules: `guide/set-pieces.md`, `guide/cast-items.md`, `guide/cars.md` (see "Modules" at the top).

(The "Engine pass (H2-E026 fixes)" notes moved to `guide/set-pieces.md` on 2026-11-09 — the core keeps no engine-pass sections.)
