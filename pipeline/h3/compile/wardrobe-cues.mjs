import { barPlace } from "../../lib/atlas-sites.mjs";

// Only an elapsed story interval or a real absence permits an inferred change.
// A new camera, Part or room alone may continue the same action.
function minute(scene) {
  const match = scene.bar.text?.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

export function transition(previous, current) {
  if (current.scene.day > previous.scene.day) return "new-day";
  if (current.scene.day < previous.scene.day) return null;
  const a = minute(previous.scene), b = minute(current.scene);
  if (a != null && b != null && b < a) return null;
  if (current.index > previous.index + 1) return "off-screen";
  if (a != null && b != null && (b-a)*60 > previous.duration + 15) return "elapsed-time";
  if (/\b(?:hours?|minutes?|days?) later\b/i.test(current.scene.bar.text)) return "elapsed-time";
  return null;
}

const work = {
  kitchen: /\b(kitchen|restaurant|bakery|galley|diner|cookhouse)\b/i,
  flight: /\b(cockpit|flight deck|aircraft|airport|hangar|plane|airliner)\b/i,
  station: /\b(precinct|police station|patrol car|custody suite|guard post|security office)\b/i,
};

export function atWork(row, job, key) {
  const location = barPlace(row.scene.bar.text);
  if (!location) return null;
  if (/\b(outside|exterior)\b/i.test(location)) return false;
  const place = key === "chefHat" || /\b(chef|cook)\b/i.test(job) ? work.kitchen
    : /\bpilot\b/i.test(job) ? work.flight
    : /\b(police|officer|security|cop|constable)\b/i.test(job) ? work.station : null;
  return place ? place.test(location) : null;
}

const actions = [
  ["escape", /^(?:flee(?:s|ing)?|fled|escape[sd]?|evacuat(?:e[sd]?|ing)|bolt(?:s|ed)?|sprint(?:s|ed)?|dash(?:es|ed)?|(?:runs?|ran)(?=$|[.!]| (?:away|out(?! of (?:time|water|food|air))|for|through|from|down|towards?|into|across|to)\b))\b/i],
  ["squeeze", /^(?:squeez(?:e[sd]?|ing)|crawl(?:s|ed|ing)?|sli(?:p|ps|pped)) (?:through|under|into)\b/i],
  ["impact", /^(?:(?:falls?|fell)(?! (?:asleep|silent|behind|in love|back|into line))|tumble[sd]?|trip(?:s|ped)?|stumble[sd]?|hits? the ground|crash(?:es|ed)? into)\b/i],
  ["departure", /^(?:leave[sd]?|left|exit(?:s|ed)?|walk(?:s|ed)? out of) (?:the |your |his |her )?(?:kitchen|restaurant|bakery|cockpit|station|precinct|aircraft|airport|workplace)\b/i],
];

export function castCue(state) {
  for (const phrase of state.split(/[,;]/)) {
    const action = phrase.trim();
    if (/^(?:running away|fleeing|escaping|evacuating|sprinting)\b/i.test(action)) return {reason:"escape"};
    if (/^(?:squeezing|crawling) (?:through|under|into)\b/i.test(action)) return {reason:"squeeze"};
  }
}

// Match the subject and its own verb together. Quoted commands, negation and
// "You watch June run" are not evidence that the speaker or observer ran.
export function actorCue(line, person) {
  if (line.dialogue || !line.text) return null;
  const names = [person.id, person.char?.name, person.char?.who, person.char?.name?.split(" ")[0]]
    .filter(Boolean).map(s => s.toLowerCase().replace(/^the\s+/, ""));
  const text = line.text.trim().toLowerCase().replace(/^the\s+/, "");
  const name = names.sort((a,b) => b.length-a.length).find(n => text.startsWith(n+" "));
  if (!name && line.direction?.actor !== person.id) return null;
  const verb = name ? text.slice(name.length+1).trimStart() : text;
  const match = actions.find(([,pattern]) => pattern.test(verb));
  return match ? { reason:match[0], line:line.id } : null;
}

const piece = {
  cap: "cap|hat", peakedCap: "cap|hat", chefHat: "toque|hat|cap",
  helmet: "helmet", hardhat: "hard ?hat|helmet", tie: "tie", lanyard: "lanyard", apron: "apron",
};

export function wornState(state, key) {
  if (!piece[key] || !state) return;
  const noun = "\\b(?:" + piece[key] + ")\\b";
  if (new RegExp(noun + " (?:is )?off\\b|\\b(?:without|no|not wearing) (?:\\w+ ){0,2}" + noun, "i").test(state)) return "off";
  if (new RegExp(noun, "i").test(state)) return "on";
}

// A falling hat, unlike a transitive removal, is itself the grammatical subject.
export function fallingHat(line, person) {
  const text = line.text.trim().toLowerCase().replaceAll("’","'");
  const owners = person.protagonist ? ["your"] : [person.id,person.char?.name,person.char?.name?.split(" ")[0]]
    .filter(Boolean).map(n => n.toLowerCase()+"'s");
  const owner = owners.find(o => text.startsWith(o+" "));
  if (!owner) return;
  return text.slice(owner.length+1).match(/^(?:[a-z']+ ){0,3}(hard ?hat|hat|helmet|cap|toque) (?:falls?|fell|flies|flew|slips?|slipped|comes?|came) off\b/)?.[1];
}

// A later reference to the actor's own piece reserves it for that scene.
export function scriptedPiece(row, key) {
  const cast = wornState(row.person.state,key);
  if (!piece[key]) return {cast};
  const owner = row.person.protagonist ? "your|the" : "her|his|their|the";
  const noun = new RegExp("\\b(?:" + owner + ") (?:[a-z'’]+ ){0,3}(?:" + piece[key] + ")\\b","i");
  const fallen = l => new RegExp("^(?:"+piece[key]+")$","i").test(fallingHat(l,row.person) ?? "");
  const line = row.actions.findLast(l => noun.test(l.text) || fallen(l));
  if (!line) return {cast};
  if (fallen(line)) return {cast,line:line.id,removed:true,fall:true};
  const remove = /\b(?:takes? off|pulls? off|removes?|discards?|drops?|toss(?:es)?|throws? away|leaves? behind)\s*$/i;
  const denied = /\b(?:not|never|cannot|\w+n['’]t|if|might|could|would|should)\b/i;
  const before = line.text.slice(0,line.text.search(noun));
  const removed = remove.test(before) && !denied.test(before) && !/\b(?:watch|see|help|ask|tell|make)\b/i.test(before);
  return {cast, line:line.id, removed};
}

// A quiet room or a pause in the chase alone says nothing about head protection.
export function stoodDown(row) {
  const {scene, person} = row;
  if (!/\b(?:off duty|stood down|out of danger|safe at home)\b/i.test(person.state)) return false;
  return /\b(?:shelter|safe room|home|apartment|bunk room|locker room)\b/i.test(barPlace(scene.bar.text));
}

export function protectionNeeded({scene, person}) {
  return [scene.bar.text,person.state,...scene.lines.map(l => l.text)].some(text =>
    /\b(?:fire|flames?|smoke|burning|collaps\w*|debris|rubble|falling|unstable|rescue|on duty|construction site|aftershock)\b/i.test(text));
}
