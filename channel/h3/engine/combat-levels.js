// H3 combat levels x weapon tiers (owner rules, docs/fight-rules.md "Combat levels" + "Dead per shot by WEAPON"; the H2 numbers of
// pipeline/h2/combat-tiers.mjs and pipeline/h2/guide/fight-levels.md, copied here because the engine also runs in the browser).
// Plain data + small pure helpers, no DOM. Read by motion-track.js (the attack expansion: default tempo, chain spacing, blow pool,
// the zombie refusal) and by pipeline/h3/fight-check.mjs (the gates).
//
// Where a level comes from (the H2 way): cast.json `actors.<id>.combat = { level, main_weapon, gun?, tempo? }` (or just
// `combat: "SKILLED"`), a scene may override per actor: scene.json `combat: { <id>: "ORDINARY" | { level, tempo, gun } }`.
// No combat block = no level = the attack expansion works exactly as before (old stages unchanged).

// ---- weapon tiers (H2 combat-tiers.mjs)
//   bare    empty hands, improvised things          melee  a real hand weapon (bat, pipe, machete, knife, axe, crowbar …)
//   pistol  pistol / revolver, bow, crossbow        long   carbine, rifle, shotgun, SMG        heavy  a mounted MG, LMG
export const TIERS = ["bare", "melee", "pistol", "long", "heavy"];
// max = dead one fighter takes in one shot / fight passage (null = no limit), gap = min seconds between two kills with that tier
export const LIMITS = {
  ELITE: { bare: { max: 12, gap: 0.45 }, melee: { max: 16, gap: 0.45 }, pistol: { max: 20, gap: 0.4 }, long: { max: 30, gap: 0.3 }, heavy: { max: null, gap: 0.15 } },
  SKILLED: { bare: { max: 7, gap: 0.7 }, melee: { max: 10, gap: 0.7 }, pistol: { max: 12, gap: 0.6 }, long: { max: 20, gap: 0.45 }, heavy: { max: null, gap: 0.2 } },
  ORDINARY: { bare: { max: 4, gap: 1.2 }, melee: { max: 6, gap: 1.2 }, pistol: { max: 8, gap: 1.0 }, long: { max: 12, gap: 0.8 }, heavy: { max: 40, gap: 0.3 } },
  SPECIAL: { bare: { max: 20, gap: 0.3 }, melee: { max: 40, gap: 0.22 }, pistol: { max: 30, gap: 0.3 }, long: { max: 45, gap: 0.22 }, heavy: { max: null, gap: 0.12 } },
};
const HEAVY = /hmg|coax|machine_?gun|\blmg|minigun|gatling|mounted_gun|belt_mg|mounted_mg|^heavy$/;
const LONG = /carbine|rifle|marksman|shotgun|sniper|smg|assault|musket|longgun|long_gun|^long$/;
const PISTOL = /pistol|revolver|handgun|crossbow|longbow|\bbow\b|^bow$|flare_gun|flare_pistol|nail_gun|taser/;
const MELEE = /knife|dagger|sword|katana|axe|hatchet|_bar\b|^bar$|crowbar|halligan|bat\b|^bat$|hammer|sledge|baton|club|machete|spear|pitchfork|staff|pole|shovel|spade|pickaxe|wrench|pipe|cleaver|scythe|sickle|billhook|trident|harpoon|tonfa|boat_hook|bike_chain|broom|^blade$|mace|gavel/;
/** One weapon / prop name -> its tier ("" / unknown = bare). */
export const tierOf = (name) => {
  const s = String(name || "").toLowerCase();
  if (!s) return "bare";
  if (HEAVY.test(s)) return "heavy";
  if (LONG.test(s)) return "long";
  if (PISTOL.test(s)) return "pistol";
  if (MELEE.test(s)) return "melee";
  return "bare";
};
export const isGunTier = (t) => t === "pistol" || t === "long" || t === "heavy";
const rankTier = (t) => TIERS.indexOf(t);
export const maxTier = (list) => list.reduce((a, t) => (rankTier(t) > rankTier(a) ? t : a), "bare");
/** The tiers an H3 cast entry fights with: { hand (melee / bare), gun (pistol / long / heavy | null), main (strongest) }. */
export function castTiers(cfg = {}) {
  const melee = cfg.melee ? (typeof cfg.melee === "string" ? cfg.melee : cfg.melee.kind || "bat") : null;
  const main = cfg.combat && typeof cfg.combat === "object" ? cfg.combat.main_weapon : null;
  const hand = melee ? "melee" : main && tierOf(main) === "melee" ? "melee" : "bare";
  const guns = [cfg.heavyGun ? "heavy" : null, cfg.longGun ? "long" : null, cfg.pistol ? "pistol" : null, main && isGunTier(tierOf(main)) ? tierOf(main) : null].filter(Boolean);
  const gun = guns.length ? maxTier(guns) : null;
  return { hand, gun, main: gun ? maxTier([hand, gun]) : hand };
}

// ---- the three skill sets (H2 fight-levels.md) — what the attack expansion does with a level
//   tempo   the blow's default tempo (below); dt = the default spacing of a chained blow (`t: "meet"` + no `dt`)
//   ban     blow kinds (clip `blow`) the picker never takes for this level (ORDINARY: no technique, no combo backhand)
//   flow    the picker prefers the blow that flows on from the last one (a combo) — ELITE / SKILLED only
//   fin / miss / recoil  H2's set-up share, miss share of set-ups (both drawn by the attack expansion since fight v2a,
//                        2026-12-11: motion-track.js "set-up"), gun recoil factor (read by the gates; not drawn yet)
export const LEVELS = {
  ELITE: { tempo: "fierce", dt: 0.45, ban: [], flow: true, fin: 0.12, miss: 0, recoil: 0.8 },
  SKILLED: { tempo: "firm", dt: 0.55, ban: ["upper", "elbow", "knee"], flow: true, fin: 0.33, miss: 0, recoil: 1 },
  ORDINARY: { tempo: "rough", dt: 0.65, ban: ["upper", "hook", "elbow", "knee", "back"], flow: false, fin: 0.5, miss: 0.5, recoil: 1.7 },
  SPECIAL: { tempo: "fierce", dt: 0.4, ban: [], flow: true, fin: 0.06, miss: 0, recoil: 0.6 },
};
/** "SPECIAL (beyond ELITE)" / "elite" / { level } -> "SPECIAL" / "ELITE" / null */
export function normLevel(v) {
  const s = String(v && typeof v === "object" ? v.level : v || "").toUpperCase();
  for (const k of Object.keys(LEVELS)) if (s.startsWith(k)) return k;
  return null;
}
/**
 * The fighting level of an actor in this scene (null = none: no block, the dead, H2's "generic people").
 * cfg = its cast entry, sceneSpec = scene.json (its `combat: { <id>: … }` overrides the cast, like H2's stage.combat).
 * -> { level, tempo, gun (level for guns), tiers: castTiers, ...LEVELS[level] }
 */
export function combatOf(id, cfg = {}, sceneSpec = null) {
  if (!cfg || cfg.zombie) return null;
  const norm = (v) => (typeof v === "string" ? { level: v } : v && typeof v === "object" ? v : null);
  const base = norm(cfg.combat), ov = norm(sceneSpec && sceneSpec.combat ? sceneSpec.combat[id] : null);
  const level = normLevel((ov && ov.level) || (base && base.level));
  if (!level) return null;
  const gun = normLevel((ov && (ov.gun || ov.gun_level)) || (base && (base.gun || base.gun_level))) || level;
  const tempo = (ov && ov.tempo) || (base && base.tempo) || LEVELS[level].tempo;
  const tiers = castTiers(cfg);
  // killGap = the min spacing of two kills by hand (the attack expansion holds a `t: "meet"` kill back to it)
  return { ...LEVELS[level], level, gun, tempo, tiers, killGap: LIMITS[level][tiers.hand].gap };
}
export const limitFor = (level, tier) => (LIMITS[level] ? LIMITS[level][tier] || LIMITS[level].bare : null);
/** The picker's pool for a level: its banned kinds out (unless nothing would be left). */
export function levelPool(pool, lv) {
  if (!lv || !lv.ban.length) return pool;
  const left = pool.filter((k) => !lv.ban.includes(k.blow));
  return left.length ? left : pool;
}

// ---- the dead never use martial moves (owner rule; H2 validate.mjs ZOMBIE_MARTIAL)
// A zombie move = a clip named `z_…` or of family "zombie". A human martial / weapon / gun clip = any other clip that strikes
// (has a `strike`), belongs to a fighting family (unarmed, bat, blade, knife, longgun, pistol …), carries a weapon, or is
// named like one (stances, gun handling, mocap fight clips) — decided by the clip's metadata first, the name second.
const MARTIAL_NAME = /^(punch|kick|knee|elbow|shove|fend|pin(_|$)|butt|muzzle|gun_|bat_|blade_|knife_|melee_|pistol_|longgun_|rifle_|shotgun_|ext_|brace|ground_push|ground_guard|slash|sword|chop|boxing|back_punch|headbutt|stomp|uppercut|hook|jab|cross|throw_over|slam|reload|aim_|fire_|shoot)/;
export const isZombieClip = (k) => !!k && (String(k.name || "").startsWith("z_") || k.family === "zombie");
export function isMartialClip(k) {
  if (!k || isZombieClip(k)) return false;
  return !!(k.strike || (k.family && k.family !== "zombie") || k.weapon || MARTIAL_NAME.test(String(k.name || "")));
}
/** Throw if a zombie is told to use a move that is not a zombie move (the attack expansion calls this). */
export function assertZombieMove(byZombie, clip, c) {
  if (!byZombie || !clip || isZombieClip(clip)) return;
  throw new Error(`[H3 motion] ZOMBIE_MARTIAL: the dead "${c.by}" cannot use "${clip.name}" (family ${clip.family || "-"}${clip.weapon ? ", weapon" : ""}) — the dead only claw, lunge, grab and bite: use a z_* move or "auto"`);
}

// ---- zombies only walk stairs (stairs_up/down, z_stairs_up/down), NEVER climb ladders (owner rule 2026-12-10)
const LADDER_RE = /^(ladder_on|climb_ladder|ladder_off|ladder_down_on|climb_ladder_down|ladder_down_off)$/;
const ROPE_PARKOUR_RE = /^(rope_on|climb_rope|climb_rope_down|rope_off|rope_down_off|climb_fence|vault|vault_left|wall_climb|mantle|heli_ladder_in|heli_ladder_in_m|heli_ladder_out|heli_ladder_out_m|heli_board_skid|heli_board_skid_m|heli_alight_skid|heli_alight_skid_m|heli_jump_out|heli_jump_out_m)$/;
export const isLadderClip = (k) => !!k && (LADDER_RE.test(String(k.name || "")) || (!!k.climb && !k.climb.rope));
export const isBlockedZombieTraversal = (k, seg = null) => {
  if (seg && seg.ladder && !k?.climb?.rope) return true;
  if (!k) return false;
  if (isLadderClip(k)) return true;
  return ROPE_PARKOUR_RE.test(String(k.name || ""));
};
export function assertZombieTraversal(byZombie, segs, actorId = "zombie") {
  if (!byZombie) return;
  for (const s of segs || []) {
    const k = s && s.clip && typeof s.clip === "object" ? s.clip : null;
    const nm = k ? k.name : s?.clip;
    if (isLadderClip(k) || (nm && LADDER_RE.test(String(nm))) || s?.ladder) {
      throw new Error(`[H3 motion] ZOMBIE_LADDER: the dead "${actorId}" cannot climb ladders ("${nm || "ladder"}") — zombies can only walk stairs (z_stairs_up / z_stairs_down), never ladders`);
    }
    if ((k && ROPE_PARKOUR_RE.test(String(k.name || ""))) || (nm && ROPE_PARKOUR_RE.test(String(nm)))) {
      throw new Error(`[H3 motion] ZOMBIE_CLIMB: the dead "${actorId}" cannot use "${nm}" — zombies can only walk stairs (z_stairs_up / z_stairs_down), not climb ropes/walls/fences or vault`);
    }
  }
}
