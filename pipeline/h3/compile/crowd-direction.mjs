// Only explicit background cues opt a CAST group into the living simulator.
export function directedGroup(lines, who, numbered, named) {
  const requests = lines.map((l) => l.direction?.crowd).filter((c) => c?.group === who);
  if (!requests.length || named) return;
  const count = numbered?.n ?? requests.find((c) => c.count)?.count;
  if (!count || requests.some((c) => c.count && c.count !== count)) return;
  return numbered ?? { n: count, noun: who.toLowerCase() };
}

function opening(door, c, t) {
  if (door.venueDoors || door.openAnim?.closeStart != null || door.crowdBreak)
    return { reason: "Check independently controlled doorway" };
  if (door.state === "open" || door.state === "broken") return { ready: t };
  if (door.state === "locked") return { reason: "Door is locked" };
  if (door.openAnim) {
    const a = door.openAnim;
    if ((a.openAngle ?? 1.38) < 1.1) return { reason: "Insufficient door opening" };
    return { ready: Math.max(t, a.openStart + (a.openDur ?? 0.8)) };
  }
  if (!c.open || !["ajar", "closed"].includes(door.state)) return { reason: "Door is not open for passage" };
  const openAnim = { openStart: t, openDur: 0.85, openAngle: 1.46 };
  return { openAnim, ready: t + openAnim.openDur };
}

// Keep unmarked listeners close enough to read behind the speaker. Never move an authored spawn.
function gather(cr, spec, person) {
  const box = cr.spawn?.box,
    pos = person.motion?.start?.pos;
  if (!box || !pos || spec.stage_at || spec.stage_from) return;
  const [x, z] = pos,
    radius = Math.max(3.2, Math.sqrt(cr.count) * 0.95);
  const [left, back, right, front] = box;
  const a = Math.max(left, x - radius),
    b = Math.min(right, x + radius);
  const near = Math.min(front, z - 0.95),
    far = Math.max(back, near - radius);
  if ((b - a) * (near - far) >= cr.count * 0.85 && a < b && near > far) cr.spawn.box = [a, far, b, near];
}

export function directCrowds(scene, world, lines, specs, issue) {
  const records = [];
  for (const line of lines) {
    const c = line.direction?.crowd;
    if (!c) continue;
    const spec = specs.find((s) => s.living && s.who === c.group);
    const cr = scene.crowds?.find((g) => g.id === spec?.id);
    const actor = line.direction.actor;
    const record = {
      line: line.id,
      group: c.group,
      action: c.action,
      actor,
      t: line.a,
      door: c.door,
      status: "planned",
    };
    records.push(record);
    const block = (reason) => {
      // A failed first order must not start the automatic exit flow instead.
      if (cr?.kind === "living" && !cr.behavior && !spec.fgCount && !cr.panic) {
        cr.behavior = [{ action: "hold", t: 0 }];
      }
      Object.assign(record, { status: "blocked", reason });
      issue(record);
    };
    if (!cr || cr.kind !== "living" || spec.fgCount || spec.total !== (c.count ?? spec.total)) {
      block("Expected a living background group and matching count");
      continue;
    }
    Object.assign(record, { id: cr.id, count: cr.count });
    if (c.responders > cr.count) {
      block("More listeners than people in this group");
      continue;
    }
    const person = scene.actors[actor];
    if (!person || person.showAt > line.a || (person.hideAt ?? Infinity) <= line.a) {
      block("Missing or hidden leader");
      continue;
    }
    const door =
      c.door && world.prefabs.find((d) => d.id === c.door && ["gym_double_doors", "hinged_door"].includes(d.type));
    if (c.door && (!door || !door.pos || Math.abs(door.pos[1]) > 0.1)) {
      block("No supported ground-floor door " + c.door);
      continue;
    }
    const result = c.action === "pass" ? opening(door, c, line.a) : { ready: line.a };
    const t = +result.ready?.toFixed(3);
    if (result.reason || !Number.isFinite(t) || t + 0.55 > line.b) {
      block(result.reason ?? "Allow time to react after the door opens");
      continue;
    }
    if (cr.behavior?.at(-1)?.t >= t) {
      block("Crowd cues are out of order");
      continue;
    }
    if (result.openAnim) door.openAnim = result.openAnim;
    // Keep normal flight and collision handling. Explicit cues replace only automatic departure at scene start.
    if (!cr.behavior) {
      if (c.action === "listen") gather(cr, spec, person);
      cr.behavior = [];
      cr.panic = false;
      cr.pace = "walk";
    }
    cr.behavior.push({ t, action: c.action, ...(c.door ? { door: c.door } : { actor, responders: c.responders }) });
    if (c.action === "listen") record.responders = c.responders ?? cr.count;
    record.ready = t;
    if (result.openAnim) record.opened = true;
  }
  return records;
}
