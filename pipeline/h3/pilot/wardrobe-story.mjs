// Isolated compiler input. The episode key never resolves to a production folder.
const front = {
  production_method: "H3",
  story_id: "H3-E999",
  world: { id: "W01" },
  profession: { name: "police officer" },
  protagonist: { id: "you", name: "Evan", look: "navy police cap, navy shirt, glasses" },
  supporting: [
    { id: "pruitt", name: "Pruitt", who: "chef", look: "white chef's hat, grey hair, white shirt, apron" },
    { id: "rhona", name: "Rhona", who: "pilot", look: "black pilot's cap, brown bob, white shirt, black tie", sex: "F" },
    { id: "sam", name: "Sam", who: "firefighter", look: "red firefighter helmet, firefighter turnout" },
  ],
};

const bars = ["08:00 · THE KITCHEN", "08:03 · THE STREET", "08:20 · THE KITCHEN"];
const line = (scene, id, text, visual, after = .52) => ({ scene, id, text, visual, after, kind: "narration" });
export const study = {
  format: "h3-narrated-preview/1",
  voices: { narrator: "am_michael" },
  beats: [
    line(1, "intro", "Four of you are waiting in the kitchen.", "All four hats"),
    line(1, "police", "You take off your police cap.", "Glasses stay on", .85),
    line(1, "chef", "Pruitt removes his chef's hat.", "Lift and release", .85),
    line(1, "pilot", "Rhona's pilot cap falls off.", "Free fall", .78),
    line(2, "street", "Across the street, there's still smoke in the windows.", "Clear pavement"),
    line(2, "guard", "Sam keeps his helmet on.", "Helmet retained", .8),
    line(3, "return", "Back in the kitchen, the air is clear.", "Three hats at rest"),
    line(3, "fire", "Sam removes his helmet.", "Last release", .95),
    line(3, "end", "Four hats on the floor.", "Four bare heads", .8),
  ],
};

export function wardrobeInput({ beats, duration }) {
  const lines = [], entries = [];
  const people = ["You", ...front.supporting.map(p => p.name)];
  const split = beats.find(b => b.scene === 3).t0;
  const parts = [{ part: 1, start: 0, end: split }, { part: 2, start: split, end: duration }];
  for (const [index, bar] of bars.entries()) {
    const scene = index + 1, part = scene === 3 ? 2 : 1;
    const add = (id, kind, start, end, data) => {
      const ref = { id, kind, scene, part, segment: part };
      entries.push({ ...ref, start, end });
      lines.push({ ...ref, ...data });
    };
    const spoken = beats.filter(b => b.scene === scene);
    const start = spoken[0].t0;
    add("bar_" + scene, "bar", start, start, { text: "DAY 0 · " + bar, day: 0 });
    add("cast_" + scene, "cast", start, start, {
      text: "CAST · " + people.join(" · "),
      cast: { items: people.map(who => ({ who, state: "" })), total: String(people.length) },
    });
    for (const b of spoken) add(b.id, b.kind, b.t0, b.t1, { text: b.text, tags: [] });
  }
  const segments = parts.map(({ part, ...times }) => ({ segment: part, ...times }));
  return {
    episode: { method: "H3", episode_id: front.story_id, front: structuredClone(front), lines },
    timeline: { duration, parts, segments, entries },
  };
}
