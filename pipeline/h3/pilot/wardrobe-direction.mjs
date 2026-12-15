import { auditAccessories, accessoryHistory } from "../compile/wardrobe-qa.mjs";
import { settleTime } from "../../../channel/h3/engine/hat-cue.js";

// Frame the S3 blocking without touching marks, wardrobe events or landing coordinates.
function shotsFor(scene, clock) {
  const start = id => clock.beats.find(b => b.id === id).t0 - scene.compiled.from;
  const shots = [];
  const shot = (t1, pos0, look0, fov, pos1 = pos0, look1 = look0) => {
    const t0 = shots.at(-1)?.t1 ?? 0;
    if (!(t1 > t0 && t1 <= scene.duration)) throw new Error("Invalid wardrobe cut at " + t1);
    shots.push({ t0, t1, pos0, pos1, look0, look1, fov });
  };
  switch (scene.compiled.scene) {
    case 1:
      shot(start("police"), [-1.03, 2.96, 4.83], [-.13, 1.34, .9], 28, [-.97, 2.76, 4.52]);
      shot(start("chef"), [.39, 1.94, .24], [-.46, 1.7, 1.32], 57, [.52, 2.3, .11], [-.3, .76, 1.17]);
      shot(start("pilot"), [.06, 2.17, 1.93], [-.05, 1.67, 0], 48, [.13, 2.65, 2.15], [-.28, .88, 0]);
      shot(scene.duration, [-.75, 1.96, 2.62], [.48, 1.51, 1.32], 42, [-.73, 2.5, 2.7], [.31, .65, 1.12]);
      break;
    case 2:
      shot(start("guard"), [-1.14, 2.72, 5], [-.14, 1.14, .8], 32, [-1.05, 2.55, 4.63]);
      shot(scene.duration, [-1.81, 1.62, 2.1], [-.89, 1.47, .64], 34);
      break;
    case 3:
      shot(start("fire"), [-.12, 2.94, .73], [-.15, .09, .49], 44, [-.13, 2.78, .75]);
      shot(start("end"), [-2.03, 1.8, 2.37], [-.98, 1.62, .74], 46, [-2.42, 2.35, 2.85], [-1.09, .84, .94]);
      shot(scene.duration, [-.38, 2.95, .89], [-.39, .09, .56], 51, [-.4, 3.06, .96]);
      break;
    default:
      throw new Error("Expected the three wardrobe study scenes");
  }
  return shots;
}

export function directStudy(stages, clock) {
  const history = accessoryHistory();
  for (const { scene, cast, world } of stages) {
    const shots = shotsFor(scene, clock);
    scene.camera = { shots, fov: 40 };
    const qa = scene.compiled.filmQA;
    // Keep source warnings unrelated to framing. Re-evaluate the directed camera.
    const review = qa.accessories.review.filter(note => note.code !== "HAT_COVERAGE");
    qa.accessories = auditAccessories({ scene, cast, world, history, decisions: [], review });
    if (qa.accessories.status !== "pass") throw new Error(JSON.stringify(qa.accessories));
    for (const h of scene.hatMotions ?? []) {
      if (h.resting) continue;
      const shot = shots.find(s => s.t0 <= h.at && s.t1 > h.at);
      if (!shot || shot.t1 < settleTime(h)) throw new Error("Cut before landing " + h.id);
    }
  }
}
