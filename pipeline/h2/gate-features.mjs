// Which feature-specific QA gates a set of shots needs (shared by merge.mjs and part-gates.mjs, 2026-12-01).
// stageBlob = the shots' stages joined as JSON lines; metaVals = Object.values(plates_meta); castInjury = castHasInjury(cast).
export function gateFeatures(stageBlob, metaVals = [], castInjury = false) {
  const has = (m, k) => m && m[k] && (Array.isArray(m[k]) ? m[k].length : Object.keys(m[k]).length);
  return {
    fight: /"(strike|combo|gunfire|flame_jet|burn|kill|swarm|fend|pin|trip|takedown|clinch|slam|bite|shoot|arrow|grenade|molotov|explosion|he_burst|drone_swarm)"/.test(stageBlob),
    injury: castInjury || /"(hurt|treat|injury)"/.test(stageBlob),
    cross: metaVals.some((m) => has(m, "obstacles")) || /"(cross|climb|press|obstacles)"/.test(stageBlob),
    push: metaVals.some((m) => has(m, "pushables")) || /"(pushable|shove_obj|topple|furniture|barrier|fence|shelf|barricade)"/.test(stageBlob),
    stealth: /"(aware|hide_box|tall_grass|sneak_to|misstep|distract|near_miss|play_dead|st_creep|st_lowrun)"/.test(stageBlob),
    weather: /"(weather|weather_carry|whirlwind|precip|downpour|blown)"/.test(stageBlob),
    dark: /"(dark|light_beam)"/.test(stageBlob),
    boat: /"type":"boat"|"mooring"|"buoy_throw"/.test(stageBlob),
    board: /"(ride|board|alight|get_in|get_out|boarding|alighting|pile)"/.test(stageBlob),
    saddle: /"kind":"(motorbike|police_bike|dirt_bike|scooter|bicycle)"|animal:horse|"ride_strike"/.test(stageBlob), // saddle combat (motion 52): a two-wheeler in the episode
    text: /"type":"(phone_ui|screen|paper|tablet_ui|writing|sign|label|placard|briefing|tactical_card|word|wall_notes|notebook_page|logbook_open|log_screen|licence_card|loupe)"/.test(stageBlob),
    lock: metaVals.some((m) => Object.values((m && m.doors) || {}).some((d) => d && d.lock)) || /"(lock|unlock|pick_lock|cut_lock|try_door|bar_door|slide_bolt|fumble)"/.test(stageBlob),
    bound: /"(bound|cuff|zip_tie|tie_hands|chain_to|chain_line|lead_prisoner|rs_bind|slip_out|step_through)"/.test(stageBlob),
    fire: /"type":"(campfire|stove|candle|lantern|pot|kettle|pan|can|roast_stick|camp_stove)"|"on_fire"|"gather_wood"|"light_held"/.test(stageBlob),
    showHide: /"(show|hide)"/.test(stageBlob),
    lie: /lie_/.test(stageBlob),
    tired: /"(tired|breath|pant|hands_on_knees|lean_wall|sit_wall|slide_down|kneel_spent|clutch_|retch|lie_gasp|sit_slump|sit_elbows_knees|all_fours|hips_bent|bent_hold)"/.test(stageBlob),
  };
}
