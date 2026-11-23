
  // ================================================================ ONE TAKE IN ONE PLACE — the carried camera (2026-11-23, owner on H2-E018 2:38: "same
  // place, the story goes on, but it keeps jumping to a new shot and zooming in" → shots on one plate run as one continuous take).
  // Data-driven, no motion level: only h2-merge writes `stage.carry` (pipeline/h2/carry.mjs, cast.json `carry: 1`), so a shot without it
  // draws exactly as before. `stage.carry.cam = [x, y, z]` = the frame the previous shot ENDED on (same plate); over `carry.glide` seconds
  // the camera eases from there into this shot's own planned camera (push-in / pull-back / pan instead of a jump cut). The actors' side
  // of the carry (start where they stood, in the pose they had) is written into the stage data by carry.mjs — nothing to draw here.
  // Guide: pipeline/h2/H2_SHOT_GUIDE.md §3 rule 2 "One place = one take".
  {
    const sm41 = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    HOOKS.onCam("carry_take", (S, C, c, t) => {
      const K = S.shot && S.shot.stage && S.shot.stage.carry;
      if (!K || !Array.isArray(K.cam) || C.follow) return;
      const g = Math.max(0.05, K.glide || 0.8);
      if (t >= g) return;
      const u = sm41(t / g), a = K.cam;
      // zoom eased in log space (a push from 0.65 to 1.6 reads as an even move, not a lurch at the end)
      const za = Math.max(0.05, a[2] || 1), zb = Math.max(0.05, c.z || 1);
      c.x = lerp(a[0], c.x, u); c.y = lerp(a[1], c.y, u); c.z = za * Math.pow(zb / za, u);
    }, 1);
  }
