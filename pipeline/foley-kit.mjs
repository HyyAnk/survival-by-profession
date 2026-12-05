#!/usr/bin/env node
// Foley kit (auto foley pass, 2026-11-22): single hits for pipeline/h2/foley.mjs, cut out of the channel's multi-hit SFX
// (pipeline/foley_kit.py) → channel/audio/sfx/foley/<group>_<n>.mp3, registered in channel/audio/library.json as `fol-<group>-<n>`
// (`foley: "<group>"`, an explicit `mix` class) and listed in channel/audio/foley_kit.json { groups: { <group>: [ids] } }.
//   node pipeline/foley-kit.mjs [--only <group prefix>] [--force]
// Run once for the channel (the kit is shared by every episode); re-run with --force after changing a recipe.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CHANNEL_DIR, readJson, writeJson, parseArgs, log } from "./lib/common.mjs";

const args = parseArgs();
// group → { src: [library ids], mix, opt: slicer options }
const STEP = { mix: "soft", opt: ["--len", "0.34", "--min-gap", "0.26", "--max", "4"] };
const RUN = { mix: "soft", opt: ["--len", "0.28", "--min-gap", "0.17", "--max", "4"] };
const FALL = { mix: "normal", opt: ["--first", "--len", "0.95"] };
const HIT = { mix: "normal", opt: ["--first", "--len", "0.55"] };
const SWISH = { mix: "soft", opt: ["--first", "--len", "0.5"] };
const GUN = { mix: "loud", opt: ["--first", "--len", "1.1"] };
const DOOR = { mix: "normal", opt: ["--first", "--len", "1.6"] };
const WXBED = { mix: "soft", opt: ["--bed", "--len", "4", "--fade", "0.6", "--max", "3"] }; // weather beds (the last two options = the count)
const R = {
  // footsteps: walk / run per surface
  "step-concrete-walk": { ...STEP, src: ["footsteps-walk-concrete", "footsteps-concrete-slow", "footsteps-soft-concrete", "footsteps-out-concrete", "footsteps-concrete-night"] },
  "step-concrete-run": { ...RUN, src: ["footsteps-running-concrete", "footsteps-run-concrete"] }, // not footsteps-concrete-quick: a woman's "hah" in it (2026-11-22)
  "step-road-walk": { ...STEP, src: ["footsteps-walk-tarmac", "footsteps-road-slow"] },
  "step-road-run": { ...RUN, src: ["footsteps-running-tarmac", "footsteps-run-concrete"] },
  "step-wood-walk": { ...STEP, src: ["footsteps-planks-slow", "footsteps-wood-slow", "footsteps-wood-floor"] },
  "step-wood-run": { ...RUN, src: ["footsteps-run-wood", "footsteps-running-wood", "footsteps-run-wood-floor", "footsteps-wood-jetty-run"] },
  "step-grass-walk": { ...STEP, src: ["footsteps-walk-grass", "footsteps-grass-slow", "footsteps-grass-soft"] },
  "step-grass-run": { ...RUN, src: ["footsteps-grass-run", "footsteps-run-grass", "footsteps-run-stubble"] },
  "step-gravel-walk": { ...STEP, src: ["footsteps-gravel-road-slow", "footsteps-gravel-slow", "footsteps-gravel-pair"] },
  "step-gravel-run": { ...RUN, src: ["footsteps-gravel-two", "footsteps-gravel-tunnel"] },
  "step-dirt-walk": { ...STEP, src: ["footsteps-soil-pair", "footsteps-grass-slow"] },
  "step-mud-walk": { ...STEP, src: ["footsteps-mud-walk", "footsteps-mud-slow"] },
  "step-wet-walk": { ...STEP, src: ["footsteps-wet-road-pair"] },
  "step-wet-run": { ...RUN, src: ["footsteps-splash-tiles"] },
  "step-metal-walk": { ...STEP, src: ["footsteps-iron-deck", "footsteps-iron-soft", "footsteps-metal-grate"] },
  "step-metal-run": { ...RUN, src: ["footsteps-running-metal", "footsteps-iron-run"] },
  "step-tile-walk": { ...STEP, src: ["footsteps-tile-hall", "footsteps-two-tiles", "footsteps-soft-lino"] },
  "step-tile-run": { ...RUN, src: ["footsteps-run-tiles", "footsteps-running-marble"] },
  "step-carpet-walk": { ...STEP, src: ["footsteps-carpet-slow", "footsteps-carpet-soft"] },
  "step-carpet-run": { ...RUN, src: ["footsteps-run-carpet"] },
  "step-stone-walk": { ...STEP, src: ["footsteps-stone", "footsteps-stone-soft"] },
  "step-stone-run": { ...RUN, src: ["footsteps-stone-run", "footsteps-stone-quick"] },
  "step-snow-walk": { ...STEP, src: ["footsteps-snow"] },
  "step-sand-walk": { ...STEP, src: ["footsteps-sand-slow", "footsteps-shingle-slow"] },
  // a body hitting the ground per surface
  "fall-concrete": { ...FALL, src: ["body-fall-concrete", "body-drop-concrete", "body-fall-floor", "body-fall-thud"] },
  "fall-road": { ...FALL, src: ["body-fall-tarmac", "body-fall-asphalt"] },
  "fall-wood": { ...FALL, src: ["body-fall-wood-floor", "body-drop-wood"] },
  "fall-grass": { ...FALL, src: ["body-drop-grass", "body-drop-wet-grass"] },
  "fall-dirt": { ...FALL, src: ["body-fall-dirt", "body-drop-grass"] },
  "fall-hay": { ...FALL, src: ["body-fall-hay", "body-drop-straw"] },
  "fall-tile": { ...FALL, src: ["body-fall-tiles", "body-lands-tiles-soft", "body-drop-marble"] },
  "fall-carpet": { ...FALL, src: ["body-drop-carpet", "body-fall-carpet"] },
  "fall-metal": { ...FALL, src: ["body-fall-steel-floor", "body-slump-steel", "body-drop-cargo-deck"] },
  "fall-mud": { ...FALL, src: ["body-mud-splat"] },
  "fall-sand": { ...FALL, src: ["body-drop-sand"] },
  "fall-soft": { ...FALL, src: ["body-slump-soft", "body-knees-concrete"] },
  // blows (contact) and the swing before it
  "hit-fist": { ...HIT, src: ["punch-hit", "punch-body-thud"] },
  "hit-blunt": { ...HIT, src: ["gun-club-thud", "rifle-butt-hit", "body-hit-thud"] },
  "hit-blade": { ...HIT, src: ["knife-stab-dull", "knife-thrust"] },
  // motion 32 (2026-11-22): the fire extinguisher — its base on a head / body, a burst of the discharge, the pin pulled
  "hit-ext": { ...HIT, src: ["extinguisher-head-clang", "extinguisher-head-hit", "extinguisher-body-thud"] },
  "spray-ext": { mix: "normal", opt: ["--first", "--len", "1.0"], src: ["extinguisher-burst"] },
  "pin-ext": { mix: "soft", opt: ["--first", "--len", "0.6"], src: ["extinguisher-pin-pull"] },
  "swish-light": { ...SWISH, src: ["knife-swish", "punch-whoosh", "sword-swish", "staff-swish"] },
  "swish-heavy": { ...SWISH, src: ["bar-swing-whoosh", "swing-whoosh-heavy", "bat-swish", "blade-whoosh-heavy", "baton-swing-whoosh"] },
  // gunfire outdoors / indoors
  "gun-pistol": { ...GUN, src: ["pistol-shot-outdoor", "pistol-shot-rooftop", "pistol-shots"] },
  "gun-pistol-in": { ...GUN, src: ["pistol-shot-indoor", "pistol-shot-indoor-echo"] },
  "gun-rifle": { ...GUN, src: ["rifle-shot", "carbine-crack", "rifle-shot-alley", "rifle-shot-apart"] },
  "gun-rifle-in": { ...GUN, src: ["carbine-crack-stair", "rifle-crack-wall", "rifle-shot-tunnel"] },
  "gun-shotgun": { ...GUN, src: ["shotgun-blast", "shotgun-boom-far-marsh"] },
  "gun-shotgun-in": { ...GUN, src: ["shotgun-blast-indoor", "shotgun-boom-hall-echo"] },
  // archery (2026-11-23): the bow / crossbow release, the arrow in flight and where it lands, the crossbow's crank, an arrow pulled out /
  // drawn from the quiver
  "bow-release": { mix: "normal", opt: ["--first", "--len", "0.6"], src: ["bow-release"] },
  "xbow-shot": { mix: "normal", opt: ["--first", "--len", "0.7"], src: ["crossbow-shot"] },
  "xbow-span": { mix: "soft", opt: ["--first", "--len", "1.2"], src: ["crossbow-crank-ratchet", "crossbow-crank"] },
  "xbow-hand": { mix: "soft", opt: ["--first", "--len", "1.0"], src: ["bow-draw", "longbow-creak"] }, // spanned by hand: the string creaking back
  "xbow-latch": { mix: "soft", opt: ["--first", "--len", "0.4"], src: ["rifle-bolt-click", "rifle-bolt-cock"] },
  "arrow-flight": { ...SWISH, src: ["arrow-flight", "arrow-hiss-sky"] },
  "arrow-body": { ...HIT, src: ["arrow-hit"] },
  "arrow-wood": { ...HIT, src: ["arrow-wood", "shuriken-thunk"] },
  "arrow-ground": { ...HIT, src: ["arrow-grass"] },
  "arrow-pull": { mix: "soft", opt: ["--first", "--len", "0.6"], src: ["arrow-pull"] },
  "quiver-draw": { mix: "soft", opt: ["--first", "--len", "0.6"], src: ["quiver-draw"] },
  // animals (2026-11-23): hooves by gait, the horse's whinny / snort, the dog's bark / growl / yelp
  "hoof-walk": { mix: "soft", opt: ["--first", "--len", "1.2"], src: ["horse-hooves-walk"] },
  "hoof-trot": { mix: "soft", opt: ["--first", "--len", "1.0"], src: ["horse-trot-dirt"] },
  "hoof-gallop": { mix: "normal", opt: ["--first", "--len", "1.0"], src: ["horse-gallop-dirt", "cattle-gallop-grass"] },
  "horse-whinny": { mix: "normal", opt: ["--first", "--len", "2.0"], src: ["horse-whinny"] },
  "horse-snort": { mix: "soft", opt: ["--first", "--len", "1.2"], src: ["horse-snort"] },
  "dog-bark": { mix: "normal", opt: ["--len", "0.55", "--min-gap", "0.3", "--max", "3"], src: ["dog-bark-frantic", "dog-bark-inside", "dog-bark"] },
  "dog-bark-small": { mix: "normal", opt: ["--first", "--len", "0.5"], src: ["terrier-bark-once"] },
  "dog-growl": { mix: "normal", opt: ["--first", "--len", "1.6"], src: ["dog-growl"] },
  "dog-yelp": { mix: "normal", opt: ["--first", "--len", "0.8"], src: ["dog-yelp"] },
  // animals pass 2 (2026-11-30, P1-5, additive without bumping FOLEY_V): cat, goat, pig, chicken, wolf
  "cat-meow": { mix: "soft", opt: ["--first", "--len", "1.4", "--allow-voice"], src: ["cat-meow"] },
  "cat-hiss": { mix: "normal", opt: ["--first", "--len", "1.2"], src: ["cat-hiss"] },
  "goat-bleat": { mix: "normal", opt: ["--first", "--len", "1.6", "--allow-voice"], src: ["goat-bleat"] },
  "goat-butt": { mix: "normal", opt: ["--first", "--len", "1.2"], src: ["goat-butt"] },
  "pig-oink": { mix: "soft", opt: ["--first", "--len", "1.5", "--allow-voice"], src: ["pig-oink"] },
  "pig-squeal": { mix: "normal", opt: ["--first", "--len", "1.6", "--allow-voice"], src: ["pig-squeal"] },
  "chicken-cluck": { mix: "soft", opt: ["--first", "--len", "1.4", "--allow-voice"], src: ["chicken-cluck"] },
  "chicken-squawk": { mix: "normal", opt: ["--first", "--len", "1.6", "--allow-voice"], src: ["chicken-squawk"] },
  "wolf-howl": { mix: "normal", opt: ["--first", "--len", "3.0", "--allow-voice"], src: ["wolf-howl"] },
  "wolf-growl": { mix: "normal", opt: ["--first", "--len", "2.2", "--allow-voice"], src: ["wolf-growl"] },
  // water (motion 43, 2026-11-23): a step in water, a swimmer's stroke, a body dropping in, a small splash (breaking the surface), climbing out
  // (water pouring off), water lapping at a hull
  "wade-walk": { mix: "soft", opt: ["--len", "0.55", "--min-gap", "0.4", "--max", "4"], src: ["wade-knee-tunnel", "ford-wade-pair"] },
  "wade-run": { mix: "soft", opt: ["--len", "0.45", "--min-gap", "0.3", "--max", "4"], src: ["water-splash-wade"] },
  "swim-stroke": { mix: "soft", opt: ["--len", "0.6", "--min-gap", "0.4", "--max", "4"], src: ["swim-strokes-night", "swim-strokes-far", "swim-strokes-flood"] },
  "splash-body": { mix: "normal", opt: ["--first", "--len", "1.5"], src: ["body-splash-lock", "body-fall-splash-river", "body-splash-water"] },
  "splash-small": { mix: "soft", opt: ["--first", "--len", "0.9"], src: ["water-arm-sweep", "cup-splash-sea"] },
  "water-climb": { mix: "soft", opt: ["--first", "--len", "1.4"], src: ["water-arm-sweep", "fleece-wring-drip"] },
  "water-lap": { mix: "soft", opt: ["--first", "--len", "2.2"], src: ["water-lap-posts", "water-lap", "water-lap-night"] },
  // H2-E039 prison kit (2026-11-23; engine H2Stage.E039.events → pipeline/h2/foley.mjs): the live fence, the generator, tear gas, grates,
  // chains, the noise trap, the yard camera, cell doors, the roof gun's dry clack + belt feed, taps on a pipe / duct
  "arc-crackle": { mix: "normal", opt: ["--first", "--len", "1.6"], src: ["electric-arc-crackle", "welding-arc-crackle"] },
  "zap": { mix: "normal", opt: ["--first", "--len", "0.9"], src: ["zap-spark-burn", "cable-snip-spark", "drone-hit-sparks"] },
  "gen-start": { mix: "loud", opt: ["--first", "--len", "2.6"], src: ["generator-start", "generator-start-shed", "generator-roar"] },
  "gen-stop": { mix: "normal", opt: ["--first", "--len", "2.4"], src: ["generator-stop", "generator-cough"] },
  "switch-throw": { mix: "normal", opt: ["--first", "--len", "0.7"], src: ["breaker-lever-clunk", "amp-switch-clunk", "light-switch-clunk"] },
  "gas-hiss": { mix: "normal", opt: ["--first", "--len", "2.4"], src: ["gas-tap-hiss", "gas-hiss-many-taps"] },
  "can-roll": { mix: "soft", opt: ["--first", "--len", "1.4"], src: ["tin-roll", "empty-tin-roll"] },
  "grate-clang": { mix: "loud", opt: ["--first", "--len", "1.2"], src: ["metal-clang", "steel-bar-clatter-grate", "metal-bar-drop-concrete"] },
  "tap-pipe": { mix: "soft", opt: ["--first", "--len", "0.5"], src: ["bin-clang", "cloth-tap-dull", "pipe-tap"] }, // pipe-tap / metal-tap-ring ring like a voice to the slicer (dropped): a dedicated "pipe-tap-single" would be better (SFX fill)
  "cans-ring": { mix: "normal", opt: ["--first", "--len", "1.4"], src: ["can-rattle", "tin-rattle-once", "tin-rattle-empty"] },
  "chain-rattle": { mix: "normal", opt: ["--first", "--len", "1.4"], src: ["chain-rattle-padlock", "chain-rattle-lock", "chain-link-rattle"] },
  "chain-cut": { mix: "loud", opt: ["--first", "--len", "1.2"], src: ["bolt-cutters-chain"] },
  "gate-roll": { mix: "normal", opt: ["--first", "--len", "2.6"], src: ["gate-rail"] },
  "cam-servo": { mix: "soft", opt: ["--first", "--len", "1.2"], src: ["cctv-servo-turn", "cctv-servo-whirr", "cctv-motor-whir"] },
  "cough-gas": { mix: "normal", opt: ["--first", "--len", "1.3"], src: ["cough-dust-man", "cough-choke-burst"] },
  "gun-dry": { mix: "normal", opt: ["--first", "--len", "0.5"], src: ["rifle-bolt-click"] },
  "belt-feed": { mix: "normal", opt: ["--first", "--len", "0.8"], src: ["rifle-bolt-cock", "rifle-bolt-click"] },
  // H2-E039 pass B (2026-11-23; engine H2Stage.E039B.events → pipeline/h2/foley.mjs): the scrapyard stacks, the crane drop, the forklift,
  // the cage, the rung, tying hands, boosts, a calendar, a tin boiling (the cage's chain = chain-rattle, its door = gate-roll)
  "stack-groan": { mix: "normal", opt: ["--first", "--len", "1.8"], src: ["scaffold-lean-groan", "steel-walkway-groan", "metal-door-strain"] },
  "stack-crash": { mix: "loud", opt: ["--first", "--len", "2.4"], src: ["shed-roof-collapse", "roof-collapse", "cage-wall-collapse"] },
  "dust-rumble": { mix: "soft", opt: ["--first", "--len", "2.2"], src: ["dust-falling-ceiling", "bridge-collapse"] },
  "cabin-crash": { mix: "loud", opt: ["--first", "--len", "2.2"], src: ["shed-roof-collapse", "truck-crane-hits-brick", "roof-collapse"] },
  "chain-release": { mix: "normal", opt: ["--first", "--len", "1.2"], src: ["chain-drop-far", "winch-cable-run"] },
  "crane-slew": { mix: "soft", opt: ["--first", "--len", "1.8"], src: ["crane-slew", "crane-creak"] },
  "forklift-hydraulic": { mix: "normal", opt: ["--first", "--len", "1.4"], src: ["crane-hydraulic-lift", "hydraulic-jack-pump", "ramp-hydraulics-rise"] },
  "forklift-engine": { mix: "soft", opt: ["--first", "--len", "2.6"], src: ["forklift-motor", "plough-engine-idle", "amb-idle-diesel"] },
  "rung-snap": { mix: "loud", opt: ["--first", "--len", "0.8"], src: ["bolt-snap-steel", "boot-slip-rung"] },
  // H2-E040 pass A (2026-11-25; engine H2Stage.E040A.events → pipeline/h2/foley.mjs): the tandem helicopter (rotor beat, spin-up / wind-down,
  // ramp, wash, strain, tail strike, crash, fall), containers (doors, slam, tip), machine guns (bursts, dry click, belt feed — the E039 groups
  // reused), the PA speakers, the horde pouring over a wall, the canopy (flap, cut away), the plank, the pole shove. SFX fill wanted (missing
  // sources, add them to the library then re-run this kit): heli-tandem-rotor-loop, heli-overload-strain, canopy-cutaway-snap,
  // steel-pole-shove-thud, container-tip-crash, pa-evac-loop ("Proceed to the northeast evacuation point." through a horn speaker).
  "heli-rotor": { mix: "normal", opt: ["--first", "--len", "2.8"], src: ["rotor-heavy", "helicopter-idle-close", "rotor-thud-far"] },
  "heli-spinup": { mix: "normal", opt: ["--first", "--len", "2.8"], src: ["heli-landing-close", "helicopter-idle-close"] },
  "heli-winddown": { mix: "normal", opt: ["--first", "--len", "2.8"], src: ["helicopter-wind-down"] },
  "heli-ramp": { mix: "normal", opt: ["--first", "--len", "2.2"], src: ["ramp-hydraulics-rise", "crane-hydraulic-lift"] },
  "heli-wash": { mix: "soft", opt: ["--first", "--len", "2.6"], src: ["cloth-flap-wind", "helicopter-river-pass"] },
  "heli-strain": { mix: "normal", opt: ["--first", "--len", "2.6"], src: ["helicopter-lurch-far", "helicopter-lift-away"] },
  "heli-tail-strike": { mix: "loud", opt: ["--first", "--len", "1.4"], src: ["tail-rotor-strike-steel"] },
  "heli-crash": { mix: "loud", opt: ["--first", "--len", "2.4"], src: ["heli-crash-slam"] },
  "heli-fall": { mix: "normal", opt: ["--first", "--len", "2.8"], src: ["helicopter-lurch-far", "helicopter-lift-away"] },
  "container-door": { mix: "normal", opt: ["--first", "--len", "1.4"], src: ["container-door", "steel-door-creak-open"] },
  "container-slam": { mix: "loud", opt: ["--first", "--len", "1.2"], src: ["steel-door-slam", "container-clang-set", "door-steel-slam"] },
  "container-crash": { mix: "loud", opt: ["--first", "--len", "2.4"], src: ["container-grind-concrete", "shed-roof-collapse"] },
  "mg-burst": { mix: "loud", opt: ["--first", "--len", "2.4"], src: ["hmg-burst", "mg-burst", "mg-long", "hmg-burst-short"] },
  "pa-call": { mix: "normal", opt: ["--first", "--len", "2.8", "--allow-voice"], src: ["pa-voice-muffled-man", "megaphone-voice-distant", "speaker-voice-echo"] },
  "horde-pour": { mix: "loud", opt: ["--first", "--len", "2.8", "--allow-voice"], src: ["horde-pour-stairs", "horde-surge-roar", "horde-run-approach"] },
  "canopy-flap": { mix: "soft", opt: ["--first", "--len", "2.6"], src: ["cloth-flap-wind"] },
  "canopy-cut": { mix: "normal", opt: ["--first", "--len", "1.2"], src: ["canopy-crack-open", "cloth-flap-wind"] },
  "plank-creak": { mix: "soft", opt: ["--first", "--len", "1.6"], src: ["timber-creak-load", "rope-creak", "wood-creak-soft"] },
  "pole-shove": { mix: "normal", opt: ["--first", "--len", "0.7"], src: ["pole-grip-creak", "body-slam-steel-door"] },
  // H2-E041 pass B (2026-12-01; engine H2Stage.E041B.events → pipeline/h2/foley.mjs): the double-deck jet outside (touchdown, reverse thrust,
  // an engine starting, the flame-out cough, the nose gear cracking, the belly scrape, the hangar wall, the fence), the evacuation slides (bang,
  // slide down, the dead clawing, the release), the runway edge lamps going out / coming on. SFX fill wanted (missing sources): jet-touchdown-
  // squeal (main wheels slamming down, a tyre squeal + thump), jet-reverse-roar (reverse thrust roaring up), jet-flameout-cough (an engine
  // coughing fire and dying), gear-collapse-crack (a nose gear leg snapping, the nose dropping), belly-scrape-grind (a jet's belly grinding
  // across concrete and grass), hangar-wall-crash (a jet nose caving in a steel hangar wall), slide-claw-vinyl (hands clawing up a soft vinyl
  // slide), slide-release-drop (a slide's girt released, the slide dropping away), lamps-out-clack (lamps clicking off one by one, far).
  "jet-touchdown": { mix: "loud", opt: ["--first", "--len", "2.2"], src: ["jet-touchdown-squeal", "tyre-screech"] },
  "jet-reverse": { mix: "loud", opt: ["--first", "--len", "2.8"], src: ["jet-reverse-roar", "jet-go-around-far", "jet-engine-spool-up"] },
  "jet-engine-start": { mix: "loud", opt: ["--first", "--len", "2.8"], src: ["jet-engine-spool-up", "apu-start-whine"] },
  "jet-flameout": { mix: "loud", opt: ["--first", "--len", "2.6"], src: ["jet-flameout-cough", "jet-spool-down"] },
  "jet-gear-crack": { mix: "loud", opt: ["--first", "--len", "1.4"], src: ["gear-collapse-crack", "metal-snap-crack"] },
  "jet-belly-scrape": { mix: "loud", opt: ["--first", "--len", "2.8"], src: ["belly-scrape-grind", "blast-door-slide", "belt-sander"] },
  "jet-crash-wall": { mix: "loud", opt: ["--first", "--len", "2.6"], src: ["hangar-wall-crash", "screen-wall-crash", "cage-wall-collapse"] },
  "fence-burst": { mix: "loud", opt: ["--first", "--len", "2.2"], src: ["fence-crash", "chain-link-fence-collapse"] },
  "slide-claw": { mix: "soft", opt: ["--first", "--len", "1.6"], src: ["slide-claw-vinyl", "claw-scrape-metal"] },
  "slide-release": { mix: "normal", opt: ["--first", "--len", "1.6"], src: ["slide-release-drop", "slide-drag"] },
  "lamps-out-clack": { mix: "soft", opt: ["--first", "--len", "1.2"], src: ["lamps-out-clack", "lamp-block-out", "switch-click"] },
  "lamps-on-hum": { mix: "soft", opt: ["--first", "--len", "1.2"], src: ["lamp-click-buzz", "switch-click"] },
  // H2-E037 pass A (2026-11-29; engine H2Stage.E037A.events → pipeline/h2/foley.mjs): the scissor lift, the bale wall, the baler, the garden
  // lights, the switch + arcs + power down, sprinklers, tyre cage, floor chain, pallet jack, singing toy, heater. SFX fill wanted (missing
  // sources): lift-estop-clunk (a red mushroom stop slammed), bale-thud (a pressed cardboard bale dropping), baler-press (a hydraulic baler
  // ram), toy-song-tinny (a plush toy's tinny jingle — no melody that exists), lights-blaze-hum (rows of lights clicking on with a hum).
  "lift-motor-hum": { mix: "soft", opt: ["--first", "--len", "2.8"], src: ["scissor-lift-whine", "service-lift-hum", "hoist-motor"] },
  "lift-estop-clunk": { mix: "loud", opt: ["--first", "--len", "0.8"], src: ["button-slam", "lift-button-punch", "breaker-clunk-big"] },
  "lift-jolt-clank": { mix: "loud", opt: ["--first", "--len", "1.2"], src: ["lift-scrape", "barrier-step-clank", "crate-clank-steel-deck"] },
  "rail-rattle": { mix: "normal", opt: ["--first", "--len", "1.2"], src: ["fence-rattle", "cart-rattle", "cage-rattle"] },
  "bale-drag-scrape": { mix: "normal", opt: ["--first", "--len", "2.4"], src: ["hay-bale-drag", "sacks-drag-floor", "sack-heavy-drag"] },
  "bale-thud": { mix: "normal", opt: ["--first", "--len", "0.8"], src: ["hay-bale-drop", "cardboard-box-bump", "throw-bag-thud"] },
  "wire-twist": { mix: "soft", opt: ["--first", "--len", "1.6"], src: ["wire-twist-tight", "wire-twist-snip"] },
  "bale-wall-creak": { mix: "normal", opt: ["--first", "--len", "1.0"], src: ["door-pressure-oak", "cardboard-box-shake", "rack-lift-creak"] },
  "bale-wall-collapse": { mix: "loud", opt: ["--first", "--len", "2.6"], src: ["cage-wall-collapse", "shed-roof-collapse", "frame-collapse"] },
  "fire-catch": { mix: "normal", opt: ["--first", "--len", "2.0"], src: ["fire-whoosh", "fire-crackle-pop"] },
  "baler-press": { mix: "soft", opt: ["--first", "--len", "2.8"], src: ["hydraulic-jack-pump", "crane-hydraulic-lift"] },
  "baler-eject": { mix: "normal", opt: ["--first", "--len", "1.4"], src: ["hay-bale-drag", "ramp-hydraulics-rise"] },
  "lights-blaze-hum": { mix: "soft", opt: ["--first", "--len", "2.4"], src: ["electric-buzz-flicker", "light-switch-clunk"] },
  "switch-throw-clunk": { mix: "loud", opt: ["--first", "--len", "0.9"], src: ["master-switch-on-clunk", "breaker-clunk-big", "master-switch-clunk"] },
  "arc-crackle-big": { mix: "loud", opt: ["--first", "--len", "2.6"], src: ["electric-surge-water", "electric-arc-crackle", "zap-burn-crowd"] },
  "power-down-thunk": { mix: "normal", opt: ["--first", "--len", "1.6"], src: ["power-cut-thunk", "power-down-hum", "power-down"] },
  "sprinkler-burst": { mix: "normal", opt: ["--first", "--len", "2.8"], src: ["sprinklers-indoor-burst", "sprinklers-hiss-pitch"] },
  "cage-roll-rattle": { mix: "normal", opt: ["--first", "--len", "2.4"], src: ["cage-trolley", "trolley-rattle-run", "cage-rattle"] },
  "chain-snap-taut": { mix: "normal", opt: ["--first", "--len", "0.9"], src: ["hand-chain-rattle", "chain-snap-gate"] },
  "jack-crack": { mix: "loud", opt: ["--first", "--len", "1.0"], src: ["pallet-jack", "glass-crack-strain", "bridge-crack"] },
  "toy-song-tinny": { mix: "soft", opt: ["--first", "--len", "2.8"], src: ["song-phone-in-van", "phone-alarm-song"] },
  "heater-hiss": { mix: "soft", opt: ["--first", "--len", "2.8"], src: ["camp-stove-hiss", "heater-hum-room"] },
  // H2-E037 pass B (2026-11-29; engine H2Stage.E037B.events → pipeline/h2/foley.mjs): the code knocked on a steel door (taps / heavy knocks),
  // the line truck (starter, catch, boom rattle, bonnet, tool bins — its boom hydraulics = forklift-hydraulic), the arc flash (crackle =
  // arc-crackle, the boom, the glass rattling, fires = fire-roar), the switchyard's hum, a cable clamped on, streetlights buzzing on (bolts
  // sliding back = lk-bolt). SFX fill wanted (missing sources): knuckle-tap-steel-door, arc-flash-whiteout-boom, bucket-truck-boom-whine,
  // sodium-streetlight-strike-buzz.
  "knock-tap": { mix: "soft", opt: ["--first", "--len", "0.4"], src: ["knock-steel-hatch", "steel-panel-knock", "knock-two-steel-stair"] },
  "knock-heavy": { mix: "normal", opt: ["--first", "--len", "0.6"], src: ["fists-on-steel-door-far", "steel-door-pounded", "door-thump"] },
  "engine-crank": { mix: "normal", opt: ["--first", "--len", "1.4"], src: ["diesel-crank", "diesel-crank-cough", "van-starter-click-dead"] },
  "engine-catch": { mix: "loud", opt: ["--first", "--len", "2.6"], src: ["truck-engine-start", "diesel-start", "generator-cough-catch"] },
  "boom-rattle": { mix: "normal", opt: ["--first", "--len", "2.2"], src: ["crane-creak", "cage-rattle", "steel-ladder-rattle"] },
  "bonnet-open": { mix: "soft", opt: ["--first", "--len", "1.0"], src: ["hood-push-back", "steel-door-creak-open"] },
  "bonnet-slam": { mix: "normal", opt: ["--first", "--len", "0.8"], src: ["car-bonnet-slam", "bonnet-slam"] },
  "bin-latch": { mix: "soft", opt: ["--first", "--len", "0.7"], src: ["door-lock-click", "tool-rack-rattle"] },
  "arc-flash-boom": { mix: "loud", opt: ["--first", "--len", "2.9"], src: ["fuel-explosion-big", "bridge-blast", "electric-surge-water"] },
  "glass-rattle": { mix: "normal", opt: ["--first", "--len", "1.6"], src: ["window-rattle", "window-thump"] },
  "yard-hum": { mix: "soft", opt: ["--first", "--len", "2.8"], src: ["amb-substation-hum-night", "transformer-hum-rise"] },
  "clamp-on": { mix: "soft", opt: ["--first", "--len", "0.7"], src: ["cable-clamp-terminal", "battery-clamp-on"] },
  "lamp-buzz": { mix: "soft", opt: ["--first", "--len", "1.6"], src: ["streetlights-on-hum", "lamp-click-buzz", "electric-buzz-flicker"] },
  // H2-E037 pass E (2026-11-30; engine H2Stage.E037E.events, heard through pass B's E037B block in pipeline/h2/foley.mjs): the yard's hum
  // rising (yard_corona), each arc jump of an arc_chain, the grounding cables whipping / burning through, the arc flash's shockwave thump,
  // hot steel ticking as it cools (yard_burn). Existing groups reused: arc-crackle, arc-crackle-big, lamp-buzz, cp-glass-crack, fire-roar;
  // the transformer bursts are motion-45 explosions (their bangs come from the blast foley). SFX fill wanted (missing sources):
  // arc-jump-zap-big, cable-burn-through-snap, shockwave-thump-low, hot-steel-cooling-ticks.
  "hum-rise": { mix: "soft", opt: ["--first", "--len", "2.8"], src: ["transformer-hum-rise", "charge-hum-rise", "amb-substation-hum-night"] },
  "arc-zap": { mix: "loud", opt: ["--first", "--len", "1.2"], src: ["arc-jump-zap-big", "electric-arc-crackle", "welding-arc-crackle", "zap-burn-crowd"] },
  "cable-whip-snap": { mix: "normal", opt: ["--first", "--len", "1.4"], src: ["cable-burn-through-snap", "winch-cable-snap", "chain-snap-gate"] },
  "shock-thump": { mix: "loud", opt: ["--first", "--len", "2.2"], src: ["shockwave-thump-low", "bridge-blast", "fuel-explosion-big"] },
  "metal-cool-tick": { mix: "soft", opt: ["--first", "--len", "2.6"], src: ["hot-steel-cooling-ticks", "brake-cool-tick", "metal-creak-settle"] },
  // locks pass (2026-11-24; engine H2Stage.LOCKS.events → pipeline/h2/foley.mjs): keys, a key turning / missing, bolts, padlocks, a locked
  // door / a chained gate rattling, a round off a padlock, a jamb splintering, a crowbar, picks, a keypad, a bar dropped into its brackets
  "lk-jingle": { mix: "soft", opt: ["--first", "--len", "0.7"], src: ["keys-jingle", "key-ring-jingle", "keys-jingle-small", "keys-jingle-soft"] },
  "lk-turn": { mix: "soft", opt: ["--first", "--len", "0.5"], src: ["key-turn-click", "key-lock-turn", "key-in-lock-click", "door-lock-click"] },
  "lk-fumble": { mix: "soft", opt: ["--first", "--len", "0.6"], src: ["key-miss-lock", "padlock-turn-fingers"] },
  "lk-keys-drop": { mix: "normal", opt: ["--first", "--len", "0.7"], src: ["keys-drop-wood", "keys-drop-gravel"] },
  "lk-bolt": { mix: "normal", opt: ["--first", "--len", "0.6"], src: ["bolt-slide", "door-bolt-slide", "bolt-slide-heavy", "bolt-slam-home"] },
  "lk-snap": { mix: "normal", opt: ["--first", "--len", "0.4"], src: ["padlock-snap", "chain-padlock-snap-shut", "padlock-click"] },
  "lk-unsnap": { mix: "soft", opt: ["--first", "--len", "0.5"], src: ["padlock-click-open", "padlock-unlock-clatter"] },
  "lk-rattle": { mix: "normal", opt: ["--first", "--len", "0.7"], src: ["door-rattle-locked", "door-lock-rattle", "door-bolt-rattle"] },
  "lk-gate-rattle": { mix: "normal", opt: ["--first", "--len", "0.8"], src: ["gate-chain-rattle", "gate-bars-rattle", "chain-link-rattle"] },
  "lk-ricochet": { mix: "loud", opt: ["--first", "--len", "0.9"], src: ["bullet-ricochet-metal", "bullet-ricochet"] },
  "lk-splinter": { mix: "loud", opt: ["--first", "--len", "1.0"], src: ["door-kick-lock-break", "wood-splinter", "door-burst"] },
  "lk-pry": { mix: "normal", opt: ["--first", "--len", "0.9"], src: ["crowbar-pry", "pry-bar-wedge-door", "iron-padlock-wrench"] },
  "lk-pick": { mix: "soft", opt: ["--first", "--len", "0.4"], src: ["tweezers-pick", "padlock-turn-fingers"] },
  "lk-beep": { mix: "soft", opt: ["--first", "--len", "0.25"], src: ["keypad-beep", "key-press"] },
  "lk-ok": { mix: "soft", opt: ["--first", "--len", "0.8"], src: ["keypad-accept-tone", "keycard-beep", "scanner-beep"] },
  "lk-bad": { mix: "soft", opt: ["--first", "--len", "0.8"], src: ["keycard-reject"] },
  "lk-maglock": { mix: "soft", opt: ["--first", "--len", "0.8"], src: ["maglock-release-row"] },
  "lk-bar": { mix: "normal", opt: ["--first", "--len", "0.9"], src: ["door-bar-drop", "bolt-slam-home"] },
  "lk-fall": { mix: "soft", opt: ["--first", "--len", "0.8"], src: ["chain-clink-dust", "padlock-unlock-clatter"] },
  "rope-tie": { mix: "soft", opt: ["--first", "--len", "1.2"], src: ["rope-creak-soft", "rope-zip"] },
  "boost-grunt": { mix: "soft", opt: ["--first", "--len", "0.8"], src: ["grunt-haul", "stack-shove-grunt"] },
  "paper-flip": { mix: "soft", opt: ["--first", "--len", "0.7"], src: ["paper-flip", "page-turn"] },
  // engine pass G (2026-11-30, additive without bumping FOLEY_V): the zoom bubble (OBJ loupe) — a soft paper pop as it opens, a pen
  // scratching while its lines write on, a soft slide as it closes (its page turns use "paper-flip")
  "loupe-pop": { mix: "soft", opt: ["--first", "--len", "0.6"], src: ["paper-flutter-draft", "paper-touch-soft"] },
  "loupe-write": { mix: "soft", opt: ["--first", "--len", "1.6"], src: ["pen-write-paper", "pencil-scratch-paper"] },
  "loupe-out": { mix: "soft", opt: ["--first", "--len", "0.5"], src: ["paper-slide", "paper-rustle-soft"] },
  "water-boil": { mix: "soft", opt: ["--first", "--len", "2.0"], src: ["water-simmer-tin", "pot-boil-bubbles"] },
  // blasts, fire, smoke (motion 45, 2026-11-23): a bang near / indoors / far, debris pattering down after a big one, a fire catching (big /
  // small), a bottle smashing, a burning bottle thrown, the crackle bed of a fire on screen (small / big), a smoke grenade's hiss, a cough
  "bang-near": { mix: "loud", opt: ["--first", "--len", "2.6"], src: ["quarry-blast-boom", "bridge-blast", "he-shell-impact", "labs-gas-blast"] },
  "bang-in": { mix: "loud", opt: ["--first", "--len", "2.4"], src: ["grenade-blast-indoor", "floor-charge-blast", "store-burst-boom"] },
  "bang-far": { mix: "normal", opt: ["--first", "--len", "2.6"], src: ["mid-air-explosion", "city-boom-roll", "door-blast-far"] },
  "debris-fall": { mix: "soft", opt: ["--first", "--len", "2.4"], src: ["debris-settle"] },
  "ignite": { mix: "normal", opt: ["--first", "--len", "2.0"], src: ["fire-whoosh-ignite", "petrol-water-ignite", "straw-fire-roar-up"] },
  "ignite-small": { mix: "soft", opt: ["--first", "--len", "1.4"], src: ["rag-catch", "lighter-strike", "fire-whoosh"] },
  "glass-smash": { mix: "normal", opt: ["--first", "--len", "1.2"], src: ["bottle-smash-glass-floor", "champagne-bottle-burst"] },
  "throw-burn": { mix: "soft", opt: ["--first", "--len", "1.0"], src: ["burning-bundle-whoosh"] },
  "fire-bed": { mix: "soft", opt: ["--first", "--len", "2.9"], src: ["fire-crackle", "fire-crackle-close", "fire-crackle-pop", "fire-crackle-distant"] },
  "fire-roar": { mix: "soft", opt: ["--first", "--len", "2.9"], src: ["fire-roar-deep", "barn-fire-roar", "water-fire-roar"] },
  "smoke-hiss": { mix: "soft", opt: ["--first", "--len", "2.6"], src: ["smoke-hiss", "car-floor-hiss"] },
  "cough": { mix: "soft", opt: ["--first", "--len", "1.6"], src: ["cough-dust-man", "cough-muffled", "cough-dry-young-man", "cough-choke-burst"] },
  // injury pass (motion 47, 2026-11-24; engine H2Stage.INJ47.events → pipeline/h2/foley.mjs): a pained grunt / cry on a hurt (man / woman,
  // light / bad), a sharp breath through the teeth on a wince (a tourniquet pulled, a stitch, the ribs after a fight), cloth torn for a
  // dressing, a strap pulled tight, pills shaken out, a gulp of water
  "hurt-m": { mix: "normal", opt: ["--allow-voice", "--first", "--len", "1.0"], src: ["pain-grunt-man", "man-gasp-pain", "man-cry-pain-short"] },
  "hurt-bad-m": { mix: "normal", opt: ["--allow-voice", "--first", "--len", "1.6"], src: ["man-cry-pain", "groan-pain-young-man", "muscle-cramp-groan"] },
  "hurt-f": { mix: "normal", opt: ["--allow-voice", "--first", "--len", "1.0"], src: ["woman-pain-gasp", "woman-gasp-pain"] },
  "hurt-bad-f": { mix: "normal", opt: ["--allow-voice", "--first", "--len", "1.5"], src: ["woman-cry-pain-water", "woman-cry-ankle-tear"] },
  "wince-m": { mix: "soft", opt: ["--allow-voice", "--first", "--len", "0.9"], src: ["breath-pain-hiss", "breath-pain-low"] },
  "wince-f": { mix: "soft", opt: ["--allow-voice", "--first", "--len", "0.8"], src: ["woman-pain-gasp", "gasp-behind-hand"] },
  "dress-tear": { mix: "soft", opt: ["--first", "--len", "1.2"], src: ["cloth-wrap-tear", "cloth-tear", "tape-rip"] },
  "dress-strap": { mix: "soft", opt: ["--first", "--len", "1.4"], src: ["cloth-strip-tear", "tape-rip-wrap"] },
  "pills": { mix: "soft", opt: ["--first", "--len", "1.1"], src: ["pills-shake", "pill-box-rattle"] },
  "drink-gulp": { mix: "soft", opt: ["--first", "--len", "1.2"], src: ["drink-gulp-small", "bottle-gulp"] },
  // restraints pass (2026-11-24; engine H2Stage.RST.events → pipeline/h2/foley.mjs, FOLEY_V 12): a handcuff click / its ratchet, a zip tie
  // zipped and pulled, a rope worked into a knot / creaking, a chain clanking taut at its end, a padlock snapped shut, a lock picked, a key in
  // a cuff, a rope / zip cut or snapped (chain-rattle, chain-cut, rope-tie are the E039 groups, reused)
  "rs-cuff-click": { mix: "normal", opt: ["--first", "--len", "0.45"], src: ["cuff-click-open", "lock-click"] },
  "rs-cuff-ratchet": { mix: "soft", opt: ["--first", "--len", "0.6"], src: ["tower-clock-wind", "seatbelt-clicks"] },
  "rs-zip": { mix: "soft", opt: ["--first", "--len", "0.55"], src: ["bag-zip", "plastic-bag-knot"] },
  "rs-rope-creak": { mix: "soft", opt: ["--first", "--len", "0.9"], src: ["rope-creak", "laces-knot-tug"] },
  "rs-chain-clank": { mix: "normal", opt: ["--first", "--len", "0.8"], src: ["chain-snap-gate", "pier-chain-clink", "chain-frozen-clink"] },
  "rs-padlock": { mix: "normal", opt: ["--first", "--len", "0.9"], src: ["chain-padlock-snap-shut", "lock-click"] },
  "rs-lock-pick": { mix: "soft", opt: ["--first", "--len", "0.7"], src: ["key-miss-lock", "combo-lock-dial"] },
  "rs-key": { mix: "soft", opt: ["--first", "--len", "0.9"], src: ["keys-jingle-small", "key-lock-turn"] },
  "rs-rope-cut": { mix: "normal", opt: ["--first", "--len", "0.5"], src: ["rope-cut-snap", "axe-chop-rope"] },
  // small fire / cooking (2026-11-24; engine H2Stage.SF.events → pipeline/h2/foley.mjs): striking a light, laying / feeding / poking the fire, blowing on
  // it, the crackle bed by size, gas burners, boiling, a lid rattling, a kettle whistling, a pan sizzling, dousing (water / dirt / stamping / a blanket),
  // a candle pinched / blown out, stirring, a pot lifted / set down, hot water poured, paper catching and burning
  "match-strike": { mix: "soft", opt: ["--first", "--len", "1.2"], src: ["match-strike"] },
  "lighter-flick": { mix: "soft", opt: ["--first", "--len", "0.9"], src: ["lighter-flick", "lighter-strike"] },
  "ferro-scrape": { mix: "soft", opt: ["--first", "--len", "0.6"], src: ["ferro-rod-scrape", "lighter-strike"] },
  "wood-pick": { mix: "soft", opt: ["--first", "--len", "0.7"], src: ["twig-snap-small", "twig-snap"] },
  "wood-place": { mix: "soft", opt: ["--first", "--len", "0.6"], src: ["twig-snap-small"] },
  "wood-drop-fire": { mix: "soft", opt: ["--first", "--len", "1.6"], src: ["fire-stick-sparks", "stove-door-logs"] },
  "poke-sparks": { mix: "soft", opt: ["--first", "--len", "1.2"], src: ["fire-stick-sparks", "ember-tick-pop", "fire-rake-embers"] },
  "blow-embers": { mix: "soft", opt: ["--first", "--len", "1.2"], src: ["breath-out-slow", "breath-slow-out", "breath-out-relief"] },
  "crackle-small": { mix: "soft", opt: ["--first", "--len", "2.6"], src: ["fire-crackle", "fire-crackle-close", "fire-crackle-pop"] },
  "crackle-camp": { mix: "soft", opt: ["--first", "--len", "2.8"], src: ["fire-crackle-close", "fire-crackle-pop", "fire-crackle"] },
  "embers-tick": { mix: "soft", opt: ["--first", "--len", "1.6"], src: ["ember-tick-pop", "oven-embers-tick"] },
  "gas-burner": { mix: "soft", opt: ["--first", "--len", "2.6"], src: ["camp-stove-gas-hiss", "gas-burner-low"] },
  "gas-light": { mix: "soft", opt: ["--first", "--len", "1.2"], src: ["gas-burner-low", "camp-stove-gas-hiss"] },
  "lid-rattle": { mix: "soft", opt: ["--first", "--len", "1.6"], src: ["pot-lid-rattle"] },
  "kettle-whistle": { mix: "normal", opt: ["--first", "--len", "2.6"], src: ["kettle-whistle"] },
  "sizzle": { mix: "soft", opt: ["--first", "--len", "2.4"], src: ["pan-sizzle-low"] },
  "douse-hiss": { mix: "normal", opt: ["--first", "--len", "2.2"], src: ["steam-quench-hiss", "steam-hiss-short", "burning-sink"] },
  "dirt-throw": { mix: "soft", opt: ["--first", "--len", "0.9"], src: ["soil-scoop-hand", "compost-spray"] },
  "stomp-embers": { mix: "soft", opt: ["--first", "--len", "0.7"], src: ["boot-stamp-fire"] },
  "smother": { mix: "soft", opt: ["--first", "--len", "1.0"], src: ["blanket-drop", "cloth-bundle-drop"] },
  "candle-out": { mix: "soft", opt: ["--first", "--len", "0.9"], src: ["candle-pinch-out"] },
  "stir": { mix: "soft", opt: ["--first", "--len", "1.1"], src: ["ladle-scrape-empty-pot", "spoon-scrape", "spoon-tin"] },
  "pot-lift": { mix: "soft", opt: ["--first", "--len", "0.6"], src: ["spoon-set-on-plate", "bucket-scrape"] },
  "pot-set": { mix: "soft", opt: ["--first", "--len", "0.6"], src: ["spoon-set-on-plate", "bucket-scrape"] },
  "pour-hot": { mix: "soft", opt: ["--first", "--len", "2.0"], src: ["tea-pour-shaking", "ladle-soup-bowl"] },
  "paper-catch": { mix: "soft", opt: ["--first", "--len", "1.4"], src: ["paper-burning", "rag-catch"] },
  "paper-burn": { mix: "soft", opt: ["--first", "--len", "2.2"], src: ["paper-burning"] },
  // climbing / crossing (climb pass 2026-11-24): hands and boots on a chain-link fence / steel / a wall / a rope, a landing on both feet,
  // a fence shaken by a climber, hit and strained by the dead, coming down
  "climb-fence": { mix: "normal", opt: ["--first", "--len", "0.9"], src: ["fence-rattle", "wire-fence-twang", "fence-wire-rattle"] },
  "climb-metal": { mix: "normal", opt: ["--first", "--len", "0.9"], src: ["climb-scramble-metal", "climb-steel-lattice", "boots-climb-truck"] },
  "climb-wall": { mix: "soft", opt: ["--first", "--len", "0.9"], src: ["brick-set-down", "boxes-climb-scramble", "body-slide-wall"] },
  "climb-rope": { mix: "soft", opt: ["--first", "--len", "0.9"], src: ["rope-creak", "rope-creak-wind", "rope-ladder-climb"] },
  "land-feet": { mix: "normal", opt: ["--first", "--len", "0.8"], src: ["jump-land-tarmac", "boots-land-concrete", "boots-land-stone", "drop-land-concrete"] },
  "fence-rattle": { mix: "normal", opt: ["--first", "--len", "1.4"], src: ["fence-rattle", "fence-wire-rattle"] },
  "fence-hit": { mix: "loud", opt: ["--first", "--len", "1.6"], src: ["zombies-hit-mesh-fence"] },
  "fence-strain": { mix: "normal", opt: ["--first", "--len", "2.6"], src: ["chain-link-fence-strain", "fence-wire-sing", "fence-sing"] },
  "fence-collapse": { mix: "loud", opt: ["--first", "--len", "2.4"], src: ["chain-link-fence-collapse", "fence-crash"] },
  // doors
  "door-open":{ ...DOOR, src: ["door-creak-open", "door-wood-open", "door-creak-open-soft", "door-creak-push"] },
  "door-open-metal": { ...DOOR, src: ["door-open-metal", "door-creak-metal", "door-creak-steel"] },
  "door-close": { ...DOOR, src: ["door-close-soft", "door-handle-click"] },
  "door-slam": { ...DOOR, mix: "loud", src: ["door-slam-wood", "door-slam", "door-slam-oak"] },
  "door-slam-metal": { ...DOOR, mix: "loud", src: ["door-slam-metal"] },
  // crowd-push pass (motion 48, FOLEY_V 13): things knocked over by a crowd / the dead (H2Stage.PUSH.events)
  "cp-scrape-metal": { mix: "normal", opt: ["--first", "--len", "1.2"], src: ["crowd-barrier-scrape", "skip-scrape", "counter-shove-scrape"] },
  "cp-rattle-metal": { mix: "soft", opt: ["--first", "--len", "1.1"], src: ["fence-rattle", "cart-rattle"] },
  "cp-clang": { ...HIT, mix: "loud", opt: ["--first", "--len", "1.0"], src: ["metal-clang", "bin-clang", "pot-crash", "ladder-crash-tiles"] },
  "cp-creak": { mix: "soft", opt: ["--first", "--len", "1.3"], src: ["door-creak", "cases-creak-lean", "scaffold-groan"] },
  "cp-crash-wood": { mix: "loud", opt: ["--first", "--len", "1.2"], src: ["wood-splinter", "cartons-crash"] },
  "cp-crash-shelf": { mix: "loud", opt: ["--first", "--len", "1.8"], src: ["shelves-crash", "tins-tumble"] },
  "cp-crash-scaffold": { mix: "loud", opt: ["--first", "--len", "2.2"], src: ["scaffold-fold-crash", "scaffold-flight-crash"] },
  "cp-glass-crack": { mix: "normal", opt: ["--first", "--len", "1.0"], src: ["glass-crack", "glass-crack-strain"] },
  "cp-glass-burst": { mix: "loud", opt: ["--first", "--len", "1.6"], src: ["glass-shatter-big", "glass-break"] },
  "cp-cans-roll": { mix: "soft", opt: ["--first", "--len", "1.4"], src: ["can-rattle", "empty-tin-roll", "tins-tumble"] },
  "cp-cart-rattle": { mix: "normal", opt: ["--first", "--len", "1.4"], src: ["trolley-rattle-run", "cart-rattle", "trolley-squeak"] },
  "cp-plastic": { ...HIT, opt: ["--first", "--len", "0.7"], src: ["cable-drum-rattle", "bottles-bounce-concourse"] },
  "cp-cloth": { mix: "soft", opt: ["--first", "--len", "1.0"], src: ["tent-pole-snap", "tarp-flap", "tent-canvas-flap"] },
  // stealth pass (2026-11-24): a thrown thing (whoosh, clatter / smash), a misstep (glass crunch, a can kicked, a board creak, a twig), the
  // dead sniffing (a wet rasping breath — the library has no true sniff) / growling as they hear / snarling as they spot, the held breath's
  // heartbeat and the shaky breath out after it
  "sl-throw": { ...SWISH, opt: ["--first", "--len", "0.6"], src: ["throw-whoosh-soft", "whoosh-throw"] },
  "sl-clatter-stone": { mix: "normal", opt: ["--first", "--len", "1.2"], src: ["loose-stones-tumble", "metal-clatter-small"] },
  "sl-clatter-can": { mix: "normal", opt: ["--first", "--len", "1.4"], src: ["empty-tin-roll", "can-rattle"] },
  "sl-bottle-smash": { mix: "loud", opt: ["--first", "--len", "1.5"], src: ["bottle-smash-glass-floor", "glass-break"] },
  "sl-glass-crunch": { mix: "normal", opt: ["--first", "--len", "0.9"], src: ["glass-crunch-step", "glass-crunch"] },
  "sl-board-creak": { mix: "normal", opt: ["--first", "--len", "1.2"], src: ["floorboard-creak", "floorboard-creak-inside"] },
  "sl-twig": { mix: "normal", opt: ["--first", "--len", "0.7"], src: ["twig-snap", "branch-snap", "twig-snap-small"] },
  "sl-sniff": { mix: "soft", opt: ["--first", "--len", "1.6"], src: ["zombie-sniff-close", "zombie-sniff-low"] },
  "sl-growl": { mix: "normal", opt: ["--first", "--len", "1.5"], src: ["zombie-growl-close", "zombie-groan-low", "turned-nurse-rasp"] },
  "sl-snarl": { mix: "loud", opt: ["--first", "--len", "1.4"], src: ["zombie-snarl-close", "zombie-snarl-lunge"] },
  "sl-heartbeat": { mix: "soft", opt: ["--first", "--len", "2.8"], src: ["heartbeat-tense", "heartbeat-slow"] },
  "sl-breath-out": { mix: "soft", opt: ["--first", "--len", "1.6"], src: ["exhale-relief", "breath-slow-out"] },
  // boats 3-D pass (motion 49, FOLEY_V 15; engine H2Stage.B49.events → pipeline/h2/foley.mjs)
  "boat-outboard": { mix: "normal", opt: ["--first", "--len", "2.6"], src: ["boat-outboard-run"] },
  "boat-inboard": { mix: "normal", opt: ["--first", "--len", "2.6"], src: ["boat-inboard-run"] },
  "boat-ship": { mix: "soft", opt: ["--first", "--len", "2.8"], src: ["boat-ship-engine"] },
  "boat-jetski": { mix: "normal", opt: ["--first", "--len", "2.6"], src: ["boat-jetski-run"] },
  "boat-start": { mix: "normal", opt: ["--first", "--len", "2.8"], src: ["boat-outboard-start"] },
  "boat-cord": { mix: "normal", opt: ["--first", "--len", "1.2"], src: ["boat-pull-cord"] },
  "boat-slam": { mix: "loud", opt: ["--first", "--len", "1.4"], src: ["boat-slam"] },
  "boat-slap": { mix: "soft", opt: ["--first", "--len", "1.2"], src: ["boat-slap", "water-lap"] },
  "boat-oar": { mix: "soft", opt: ["--first", "--len", "1.3", "--allow-voice"], src: ["boat-oar"] },
  "boat-paddle": { mix: "soft", opt: ["--first", "--len", "1.1"], src: ["boat-paddle"] },
  "boat-anchor-drop": { mix: "loud", opt: ["--first", "--len", "2.6"], src: ["boat-anchor-drop"] },
  "boat-anchor-haul": { mix: "normal", opt: ["--first", "--len", "2.6"], src: ["boat-anchor-haul"] },
  "boat-horn": { mix: "loud", opt: ["--first", "--len", "1.8", "--allow-voice"], src: ["boat-horn"] },
  "boat-ship-horn": { mix: "loud", opt: ["--first", "--len", "2.8", "--allow-voice"], src: ["boat-ship-horn"] },
  "boat-thud": { mix: "normal", opt: ["--first", "--len", "1.4"], src: ["boat-hull-thud"] },
  "boat-gurgle": { mix: "normal", opt: ["--first", "--len", "2.6"], src: ["boat-sink-gurgle"] },
  // H2-E040 engine pass B (2026-11-25): the tide gates, the swept herd, the brake wheel, flares, tunnels, the float, the radio
  "e40-brake-clunk": { mix: "loud", opt: ["--first", "--len", "1.4"], src: ["machine-jolt-groan", "gate-grind-stone"] },
  "e40-gate-groan": { mix: "normal", opt: ["--first", "--len", "2.8"], src: ["iron-gate-groan", "iron-gate-groan-crowd", "gate-grind-stone"] },
  "e40-gate-slam": { mix: "loud", opt: ["--first", "--len", "2.2"], src: ["sluice-gate-thud", "machine-jolt-groan"] },
  "e40-river-roar": { mix: "normal", opt: ["--first", "--len", "2.8"], src: ["flood-water-rush", "lock-water-rush", "river-ford-rush"] },
  "e40-herd-swept": { mix: "loud", opt: ["--first", "--len", "2.8"], src: ["horde-splash-into-water", "flood-water-rush"] },
  "e40-ratchet": { mix: "soft", opt: ["--first", "--len", "0.5"], src: ["crossbow-crank-ratchet", "cuffs-ratchet"] },
  "e40-oar-knock": { mix: "soft", opt: ["--first", "--len", "1.0"], src: ["boat-oar", "oars-creak"] },
  "e40-flare-pop": { mix: "loud", opt: ["--first", "--len", "1.2"], src: ["flare-pop"] },
  "e40-flare-hiss": { mix: "normal", opt: ["--first", "--len", "2.6"], src: ["flare-ignite-fizz"] },
  "e40-tunnel-scrape": { mix: "soft", opt: ["--first", "--len", "1.0"], src: ["crawl-brick-scrape", "boot-scrape-grate"] },
  "e40-radio-static": { mix: "soft", opt: ["--first", "--len", "2.0"], src: ["radio-static-short", "radio-static"] },
  // H2-E041 pass A (2026-12-01, additive without bumping FOLEY_V; engine H2Stage.E041A.events -> pipeline/h2/foley.mjs): meal carts,
  // turbulence, the cabin kit, the smoke-crawl steps. Event name = group name. SFX fill wanted (better sources, add them to the library
  // then re-run this kit with --only <group>): aed-charge-whine, aed-shock-thump, turbulence-rumble-cabin, luggage-slide-aisle,
  // handset-lift-cradle, throttle-quadrant-slide.
  "cart-brake-clack": { mix: "normal", opt: ["--first", "--len", "0.6"], src: ["cart-brake-stamp", "galley-latch"] },
  "cart-brake-squeal": { mix: "normal", opt: ["--first", "--len", "1"], src: ["cart-brake-slip"] },
  "cart-roll": { mix: "soft", opt: ["--first", "--len", "2"], src: ["trolley-rattle", "cage-trolley"] },
  "cart-rattle": { mix: "normal", opt: ["--first", "--len", "1.2"], src: ["cart-rattle"] },
  "net-strain": { mix: "soft", opt: ["--first", "--len", "1.6"], src: ["film-strain", "chain-link-fence-strain"] },
  "turbulence-rumble": { mix: "soft", opt: ["--first", "--len", "2.9"], src: ["amb-cabin-hum", "crowd-feet-rumble-through-steel"] },
  "cabin-drop": { mix: "normal", opt: ["--first", "--len", "1.4"], src: ["machine-jolt-groan", "lamp-bar-jolt"] },
  "cabin-slam": { mix: "normal", opt: ["--first", "--len", "1"], src: ["food-lift-car-stop-thunk", "body-fall-steel-floor"] },
  "cabin-lurch": { mix: "normal", opt: ["--first", "--len", "1.6"], src: ["machine-jolt-groan"] },
  "body-ceiling-thud": { mix: "normal", opt: ["--first", "--len", "0.7"], src: ["body-hit-thud", "body-fall-thud"] },
  "luggage-slide": { mix: "normal", opt: ["--first", "--len", "2"], src: ["bodies-slide", "body-slide-drawers"] },
  "seat-drop": { mix: "soft", opt: ["--first", "--len", "1.4"], src: ["audience-leaving-seats"] },
  "cabin-lights-off": { mix: "soft", opt: ["--first", "--len", "0.5"], src: ["relay-click", "switch-click-panel"] },
  "cabin-lights-on": { mix: "soft", opt: ["--first", "--len", "0.8"], src: ["lamp-click-buzz"] },
  "blind-pull": { mix: "soft", opt: ["--first", "--len", "0.8"], src: ["window-blind-soft"] },
  "handset-lift": { mix: "soft", opt: ["--first", "--len", "0.4"], src: ["handset-clatter"] },
  "handset-hang": { mix: "soft", opt: ["--first", "--len", "0.5"], src: ["handset-clatter"] },
  "pa-chime": { mix: "soft", opt: ["--first", "--len", "1"], src: ["pa-chime", "interphone-buzz"] },
  "defib-open": { mix: "soft", opt: ["--first", "--len", "0.6"], src: ["galley-latch"] },
  "defib-charge": { mix: "soft", opt: ["--first", "--len", "1.2"], src: ["charge-arm-beep"] },
  "defib-shock": { mix: "normal", opt: ["--first", "--len", "0.6"], src: ["shockwave-thump-low"] },
  "ext-rip": { mix: "normal", opt: ["--first", "--len", "1"], src: ["extinguisher-clip-unclip", "axe-off-wall-hooks"] },
  "hatch-open": { mix: "normal", opt: ["--first", "--len", "1.2"], src: ["food-lift-hatch-up", "bolt-rattle"] },
  "hatch-slam": { mix: "normal", opt: ["--first", "--len", "1"], src: ["food-lift-hatch-shut", "bolt-slam"] },
  "panel-drop": { mix: "normal", opt: ["--first", "--len", "1"], src: ["bolt-slam-home", "ammo-crate-drop"] },
  "bolt-drive": { mix: "soft", opt: ["--first", "--len", "0.8"], src: ["ratchet-tool-turn"] },
  "strap-ratchet": { mix: "soft", opt: ["--first", "--len", "1"], src: ["strap-ratchet-tick", "ratchet-muffled-release"] },
  "curtain-slide": { mix: "soft", opt: ["--first", "--len", "0.8"], src: ["curtain-slide"] },
  "curtain-rip": { mix: "normal", opt: ["--first", "--len", "1.2"], src: ["curtain-rip"] },
  "throttle-push": { mix: "soft", opt: ["--first", "--len", "0.8"], src: ["lever-clunk-heavy", "breaker-lever-clunk"] },
  "park-brake": { mix: "normal", opt: ["--first", "--len", "0.9"], src: ["brake-release-clunk", "cradle-brake-release"] },
  "window-slide": { mix: "soft", opt: ["--first", "--len", "1"], src: ["cockpit-window-slide", "window-latch-slide"] },
  "rope-pay": { mix: "soft", opt: ["--first", "--len", "1.4"], src: ["fast-rope-slide"] },
  "body-drop-floor": { mix: "normal", opt: ["--first", "--len", "0.9"], src: ["body-fall-steel-floor", "body-fall-thud"] },
  "crawl-grab": { mix: "soft", opt: ["--first", "--len", "0.8"], src: ["cloth-rustle-crawl"] },
  "axe-chop-floor": { mix: "normal", opt: ["--first", "--len", "0.7"], src: ["stomp-head", "axe-handle-thump-drop"] },
  "pull-down": { mix: "soft", opt: ["--allow-voice", "--first", "--len", "0.9"], src: ["man-grunt-fall"] },
  // weather pass (2026-11-24; engine H2Stage.WX.events → pipeline/h2/foley.mjs, FOLEY_V 17). BEDS (rain / wind / sand / snow / whirl / hail): the
  // engine cues one every ≈ 3.2 s while the weather lasts → 4 s slices of the steadiest stretches, 0.6 s equal-power fades, levelled (foley_kit.py
  // --bed), mix "soft" (sfxmix never cuts a soft cue at the next line, it only ducks it). `wx-*` sources = ElevenLabs takes made for this pass
  // (audio-lib gen-sfx, 2026-11-24); the bright EL rain / hail takes are low-passed (--lp) against hiss (their hf share 0.58–0.78). A source
  // written [id, [opts]] adds its own slicer options (a gale low-passed = heard from indoors; a clipped source declipped with --af).
  "wx-rain-light": { ...WXBED, src: [["wx-drizzle", ["--lp", "7500"]]] },
  "wx-rain": { ...WXBED, src: [["wx-rain-steady", ["--lp", "7500"]]] },
  "wx-rain-heavy": { ...WXBED, opt: [...WXBED.opt.slice(0, -2), "--max", "2"], src: ["amb-storm-downpour", "amb-storm-downpour--take2", "amb-downpour-river", "amb-rain-heavy-night"] },
  "wx-rain-roof": { ...WXBED, src: ["wx-rain-tin-roof", "rain-on-tarp-night"] }, // rain-heavy-roof left out: clipped source (0.28 % of samples)
  "wx-rain-muffled": { ...WXBED, opt: [...WXBED.opt.slice(0, -2), "--max", "2"], src: ["amb-rain-window", "amb-rain-window--take2", ["wx-rain-steady", ["--lp", "900", "--max", "1"]]] },
  "wx-wind-breeze": { ...WXBED, opt: [...WXBED.opt.slice(0, -2), "--max", "2"], src: ["amb-motorway-day-wind", "night-wind-yard", "wind-day-high"] }, // not amb-fields-dusk-wind: 80 % of it is > 5 kHz hiss
  "wx-wind-strong": { ...WXBED, opt: [...WXBED.opt.slice(0, -2), "--max", "2"], src: ["amb-wind", "amb-wind--take2", "amb-moor-wind"] },
  "wx-wind-gale": { ...WXBED, src: ["wx-gale-howl", "wind-high-balcony"] },
  "wx-wind-muffled": { ...WXBED, src: [["wx-gale-howl", ["--lp", "650"]], ["wind-high-balcony", ["--lp", "650"]]] },
  "wx-sand": { ...WXBED, opt: [...WXBED.opt.slice(0, -2), "--max", "2"], src: ["amb-dust-storm", "amb-dust-storm--take2"] },
  "wx-blizzard": { ...WXBED, src: ["wx-blizzard"] },
  "wx-whirl": { ...WXBED, src: ["wx-whirlwind"] },
  "wx-hail": { ...WXBED, src: [["wx-hail-ground", ["--lp", "9000"]]] },
  // one-shots: a gust swelling and passing (one window around its loudest moment), thunder (near = the crack at the start; far = the roll
  // around its peak, soft so it rides under a line), hail on metal, debris, a banging sign / window, flapping cloth, a tree split by lightning,
  // rain hissing on a fire, an umbrella turned inside out
  "wx-gust": { mix: "soft", opt: ["--bed", "--peak", "--len", "2.8", "--pre", "1.3", "--fade", "0.5", "--fade-out", "0.8"], src: ["wind-gust-low", "pine-gust", "wind-ridge-gust", ["wind-cold-gust", ["--af", "volume=-6dB,adeclip"]], ["wind-high-gust", ["--af", "volume=-6dB,adeclip"]]] },
  "wx-thunder-near": { mix: "loud", opt: ["--first", "--len", "5.5"], src: [["wx-thunder-crack-a", ["--af", "volume=-6dB,adeclip"]], "wx-thunder-crack-b"] },
  "wx-thunder-far": { mix: "soft", opt: ["--bed", "--peak", "--len", "5", "--pre", "2", "--fade", "0.3", "--fade-out", "1.2"], src: ["wx-thunder-far", ["thunder-distant", ["--af", "volume=-6dB,adeclip"]]] },
  "wx-hail-metal": { mix: "normal", opt: ["--bed", "--peak", "--len", "2.2", "--pre", "0.3", "--fade", "0.15", "--fade-out", "0.5"], src: ["hail-clatter-metal", "amb-hail-storm"] },
  "wx-debris-clatter": { mix: "soft", opt: ["--first", "--len", "1.4", "--af", "volume=-6dB,adeclip"], src: ["empty-tin-roll", "tin-roll"] },
  "wx-debris-soft": { mix: "soft", opt: ["--bed", "--peak", "--len", "1.6", "--pre", "0.3", "--fade", "0.05", "--fade-out", "0.4", "--lp", "10000"], src: ["wx-leaves-skitter", "leaves-dry-scrape", "paper-flutter-draft"] },
  "wx-bang": { mix: "normal", opt: ["--first", "--len", "1.4"], src: ["wind-gust-sign", "window-bang-far", "window-casement-bang", "steel-shutter-rattle-wind"] },
  "wx-flap": { mix: "soft", opt: ["--bed", "--peak", "--len", "1.6", "--pre", "0.3", "--fade", "0.05", "--fade-out", "0.4"], src: [["tarp-flap", ["--af", "volume=-6dB,adeclip"]], "sheets-snap-wind", "netting-wind-flap", "tarp-shake-out"] },
  "wx-tree-split": { mix: "loud", opt: ["--first", "--len", "2.9", "--af", "volume=-6dB,adeclip"], src: ["willow-split-crash"] }, // its source clips (2.2 % of samples)
  "wx-fire-hiss": { mix: "soft", opt: ["--bed", "--len", "2.6", "--max", "2", "--fade", "0.25", "--lp", "9000"], src: ["wx-rain-on-fire"] },
  "wx-umbrella": { mix: "soft", opt: ["--first", "--len", "1.6"], src: ["wx-umbrella-flip"] },
  // boarding pass (2026-11-24, FOLEY_V 17): doors of every kind of vehicle, the threshold, the landing, rotors, the winch, the escape slide
  "bd-car-open": { mix: "normal", opt: ["--first", "--len", "1.0"], src: ["car-door-open-old", "van-door-night-yard"] },
  "bd-car-close": { mix: "normal", opt: ["--first", "--len", "0.9"], src: ["car-door-close", "van-door-soft"] },
  "bd-car-slam": { mix: "loud", opt: ["--first", "--len", "0.9"], src: ["car-door-slam", "car-door-thunk"] },
  "bd-truck-open": { mix: "normal", opt: ["--first", "--len", "1.1"], src: ["truck-door-open"] },
  "bd-truck-slam": { mix: "loud", opt: ["--first", "--len", "1.0"], src: ["truck-door-slam"] },
  "bd-slide-door": { mix: "normal", opt: ["--first", "--len", "1.4"], src: ["helicopter-door-slide", "metro-door-hand-open", "metro-door-hand-slam"] },
  "bd-bus-door": { mix: "normal", opt: ["--first", "--len", "1.6"], src: ["bus-door-fold-creak", "bus-air-brake-release"] },
  "bd-train-door": { mix: "normal", opt: ["--first", "--len", "1.8"], src: ["train-door-slide", "train-doors-close"] },
  "bd-train-chime": { mix: "soft", opt: ["--first", "--len", "1.6", "--allow-voice"], src: ["train-door-alarm-far", "pa-chime"] },
  "bd-ramp": { mix: "loud", opt: ["--first", "--len", "1.8"], src: ["ramp-slam", "ramp-hydraulics-rise"] },
  "bd-tailgate": { mix: "normal", opt: ["--first", "--len", "1.0"], src: ["tailgate-climb", "boots-land-steel-tailgate"] },
  "bd-hatch": { mix: "normal", opt: ["--first", "--len", "1.0"], src: ["hatch-release", "hatch-ladder-climb"] },
  "bd-land-metal": { mix: "normal", opt: ["--first", "--len", "0.9"], src: ["boots-land-steel-tailgate"] },
  "bd-roll": { mix: "normal", opt: ["--first", "--len", "1.0"], src: ["body-roll-tarmac", "body-roll-concrete", "gravel-landing-roll"] },
  "bd-rotor": { mix: "loud", opt: ["--first", "--len", "2.6"], src: ["rotor-heavy", "helicopter-idle-close"] },
  "bd-winch": { mix: "normal", opt: ["--first", "--len", "2.6"], src: ["winch-motor-haul"] },
  "bd-slide": { mix: "loud", opt: ["--first", "--len", "1.8"], src: ["slide-inflate-bang"] },
  "bd-slide-down": { mix: "normal", opt: ["--first", "--len", "1.4"], src: ["slide-drag"] },
  "bd-bang": { mix: "normal", opt: ["--first", "--len", "0.7"], src: ["car-door-thud-pushed", "van-door-kick", "door-thump"] },
  // H2-E045 engine pass A (2026-12-05): a church bell stroke, a bite snap / tear, a candle dropped (H2Stage.E045A.events)
  "e45-bell-toll": { mix: "loud", opt: ["--first", "--len", "3.0"], src: ["tower-bell-strike", "tower-bell-single-strike"] },
  "e45-bite": { mix: "normal", opt: ["--first", "--len", "0.6"], src: ["bite-snap", "bite-jacket-tear"] },
  "e45-candle-drop": { mix: "soft", opt: ["--first", "--len", "0.9"], src: ["candle-knock-roll"] },
};

const libP = path.join(CHANNEL_DIR, "audio", "library.json"), kitP = path.join(CHANNEL_DIR, "audio", "foley_kit.json");
const lib = readJson(libP), kit = readJson(kitP, { groups: {} });
const byId = Object.fromEntries(lib.items.map((x) => [x.id, x]));
const outDir = path.join(CHANNEL_DIR, "audio", "sfx", "foley");
fs.mkdirSync(outDir, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "foley-"));
const py = path.join(path.dirname(fileURLToPath(import.meta.url)), "foley_kit.py");
let made = 0;
for (const [g, r] of Object.entries(R)) {
  if (args.only && !g.startsWith(args.only)) continue;
  if (kit.groups[g] && kit.groups[g].length && !args.force) continue;
  // drop the old items of this group
  lib.items = lib.items.filter((x) => x.foley !== g);
  const ids = [];
  const qcs = [];
  for (const src of r.src) {
    const [sid, xo] = Array.isArray(src) ? src : [src, []]; // [id, [options of this source]] — first in the list, so they win
    const it = byId[sid];
    if (!it) { log(`  ! ${g}: source ${sid} not in the library`); continue; }
    const pre = path.join(tmp, `${g}__${sid}`);
    const p = spawnSync("python", [py, path.join(CHANNEL_DIR, "audio", it.file), pre, ...xo, ...r.opt], { encoding: "utf8" });
    if (p.status) { log(`  ! ${g}: ${sid} failed ${(p.stderr || "").slice(-200)}`); continue; }
    for (const s of JSON.parse(p.stdout || "[]")) {
      if (s.lead_db > -14 && !r.opt.includes("--first")) continue; // the slice starts inside the tail of the previous hit
      const n = ids.length + 1, id = `fol-${g}-${n}`, rel = `sfx/foley/${g}_${n}.mp3`;
      const q = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", s.file, "-ar", "48000", "-b:a", "192k", path.join(CHANNEL_DIR, "audio", rel)], { encoding: "utf8" });
      if (q.status) { log(`  ! ${id}: ${q.stderr}`); continue; }
      lib.items.push({ id, type: "sfx", file: rel, tags: ["foley", g], duration: s.dur, mix: r.mix, foley: g, source: `sliced from ${sid} (pipeline/foley-kit.mjs)`, license: it.license || "" });
      ids.push(id);
      if (s.hf != null) qcs.push(`${s.dur}s hf ${s.hf} clip ${s.clip}`);
    }
  }
  kit.groups[g] = ids;
  made += ids.length;
  log(`${g}: ${ids.length} hit(s)${g.startsWith("wx-") && qcs.length ? ` · ${qcs.join(" | ")}` : ""}`); // weather pass: the slicer's measurement (hf = energy share > 5 kHz, clip = |x| > 0.98)
}
kit.updated = new Date().toISOString().slice(0, 10);
writeJson(kitP, kit);
writeJson(libP, lib);
fs.rmSync(tmp, { recursive: true, force: true });
log(`foley kit: ${made} new hits · ${Object.keys(kit.groups).length} groups → ${path.relative(CHANNEL_DIR, kitP)}`);
