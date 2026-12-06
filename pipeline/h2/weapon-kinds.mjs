// H2 — the weapon lists the pipeline uses, in ONE place (2026-11-23 debt pass: they were copied into combat-tiers.mjs and foley.mjs, and the
// engine kept two copies of its own). The engine's list lives in the rig (`window.H2.WEAP_RE`, src/rig/90_motion_21_30.js);
// `node pipeline/h2/weapon-check.mjs` loads the engine and checks every fight-matrix weapon against all of them.
//   MELEE — the tier table's "real hand weapon" (combat-tiers.mjs: max dead / kill spacing per level)
//   BLADE — the foley hit class (a blade's cut vs a blunt thud; foley.mjs)
export const MELEE = /laser_?blade|knife|dagger|sword|katana|axe|hatchet|_bar\b|^bar$|crowbar|halligan|bat\b|cricket_bat|hammer|sledge|baton|club|machete|spear|pitchfork|staff|pole|processional_cross|podger|marlinspike|lab_point|coat_stand|pallet_stand|shovel|spade|pickaxe|wrench|pipe|cleaver|scythe|sickle|slasher|billhook|trident|harpoon|nunchaku|tonfa|bo\b|kunai|boat_hook|bat_handle|bike_chain|broom/; // + kunai / boat_hook / bat_handle 2026-11-23 + bike_chain 2026-12-02 (H2-E042) + broom 2026-12-06 (H2-E045 pass C)
export const BLADE = /knife|machete|sword|katana|cleaver|axe|blade|kunai|bayonet|sickle|scythe|spear|pitchfork|scissors|shard|glass/;
// fight-matrix weapons that are NOT a real hand weapon on purpose (CLAUDE.md tiers: improvised things count as bare hands; the flame
// weeder is a burner with its own reach) — weapon-check.mjs accepts these as listed
export const NOT_MELEE = { fire_extinguisher: "improvised (bare)", light_clamp: "improvised (bare)", sling_shackle: "improvised (bare)", retort_stand: "improvised (bare)", pruning_shears: "improvised (bare)", weeder_wand: "burner (long, BURN_REACH)" };
