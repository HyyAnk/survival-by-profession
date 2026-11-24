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
  "rope-tie": { mix: "soft", opt: ["--first", "--len", "1.2"], src: ["rope-creak-soft", "rope-zip"] },
  "boost-grunt": { mix: "soft", opt: ["--first", "--len", "0.8"], src: ["grunt-haul", "stack-shove-grunt"] },
  "paper-flip": { mix: "soft", opt: ["--first", "--len", "0.7"], src: ["paper-flip", "page-turn"] },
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
  for (const sid of r.src) {
    const it = byId[sid];
    if (!it) { log(`  ! ${g}: source ${sid} not in the library`); continue; }
    const pre = path.join(tmp, `${g}__${sid}`);
    const p = spawnSync("python", [py, path.join(CHANNEL_DIR, "audio", it.file), pre, ...r.opt], { encoding: "utf8" });
    if (p.status) { log(`  ! ${g}: ${sid} failed ${(p.stderr || "").slice(-200)}`); continue; }
    for (const s of JSON.parse(p.stdout || "[]")) {
      if (s.lead_db > -14 && !r.opt.includes("--first")) continue; // the slice starts inside the tail of the previous hit
      const n = ids.length + 1, id = `fol-${g}-${n}`, rel = `sfx/foley/${g}_${n}.mp3`;
      const q = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", s.file, "-ar", "48000", "-b:a", "192k", path.join(CHANNEL_DIR, "audio", rel)], { encoding: "utf8" });
      if (q.status) { log(`  ! ${id}: ${q.stderr}`); continue; }
      lib.items.push({ id, type: "sfx", file: rel, tags: ["foley", g], duration: s.dur, mix: r.mix, foley: g, source: `sliced from ${sid} (pipeline/foley-kit.mjs)`, license: it.license || "" });
      ids.push(id);
    }
  }
  kit.groups[g] = ids;
  made += ids.length;
  log(`${g}: ${ids.length} hit(s)`);
}
kit.updated = new Date().toISOString().slice(0, 10);
writeJson(kitP, kit);
writeJson(libP, lib);
fs.rmSync(tmp, { recursive: true, force: true });
log(`foley kit: ${made} new hits · ${Object.keys(kit.groups).length} groups → ${path.relative(CHANNEL_DIR, kitP)}`);
