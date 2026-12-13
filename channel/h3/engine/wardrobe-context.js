import { outfitLook, TOPS } from "./wardrobe.js";

// Relative casting weights, sampled once at the point of origin. Never re-evaluate on movement.
const profiles = {
  hospital: {patient:30,nurse:25,doctor:15,medic:10,cleaner:3,security:2,everyday:10,commuter:5},
  ward: {patient:55,nurse:22,doctor:10,medic:3,cleaner:3,everyday:7},
  nurses: {nurse:55,doctor:20,medic:15,patient:5,cleaner:5},
  waiting: {everyday:33,commuter:18,patient:22,nurse:12,doctor:5,security:6,cleaner:4},
  fire_station: {fireCrew:21,fireCoat:14,duty:30,casual:15,officer:10,everyday:10},
  bay: {fireCrew:38,fireCoat:27,duty:22,maintenance:8,officer:5},
  bunk: {duty:42,casual:28,sleepwear:21,fireCoat:9},
  office: {office:30,blouse:15,formal:10,executive:15,polo:10,commuter:5,security:5,cleaner:5,everyday:5},
  boardroom: {executive:40,office:25,formal:20,blouse:15},
  lobby: {security:24,office:20,commuter:18,blouse:13,cleaner:10,everyday:15},
  residential: {everyday:27,casual:20,pajamas:14,sleepwear:14,housecoat:10,office:10,commuter:5},
  bedroom: {pajamas:35,sleepwear:30,housecoat:20,everyday:15},
};

export function wardrobeProfile(category, room = "") {
  const zone = room.toLowerCase().replaceAll("_"," ");
  switch(category) {
    case "hospital":
      if (/nurs(?:e|ing)|charting/.test(zone) && !/nursery/.test(zone)) return "nurses";
      if (/waiting|lobby|reception|entrance/.test(zone)) return "waiting";
      if (/ward|patient|icu|bedside/.test(zone)) return "ward";
      return category;
    case "fire_station": return /garage|bay|apparatus/.test(zone) ? "bay" : /bunk|dorm|sleep|rest room/.test(zone) ? "bunk" : category;
    case "office": return /boardroom|meeting|conference/.test(zone) ? "boardroom" : /lobby|entrance|reception/.test(zone) ? "lobby" : category;
    case "residential": return /bedroom|sleep/.test(zone) ? "bedroom" : category;
    default: return null;
  }
}

export function outfitAt(profile, id, index=0) {
  if (!profile) return null;
  if (!Object.hasOwn(profiles,profile)) throw new RangeError("Unknown wardrobe profile: "+profile);
  let h=2166136261;
  for (const c of id) h=Math.imul(h ^ c.charCodeAt(0),16777619);
  // A coprime step distributes every complete hundred exactly, even for small groups.
  let roll=((h>>>0) % 100 + 37 * index) % 100;
  for (const [outfit,weight] of Object.entries(profiles[profile])) {
    roll-=weight;
    if (roll<0) return outfit;
  }
  throw new RangeError("Incomplete wardrobe weights: "+profile);
}

export function crowdOutfits(crowds) {
  const names=new Set();
  for(const crowd of crowds??[]) {
    if (crowd.outfit) names.add(crowd.outfit);
    if (crowd.wardrobe && Object.hasOwn(profiles,crowd.wardrobe))
      for(const name of Object.keys(profiles[crowd.wardrobe])) names.add(name);
    for(const member of crowd.members??[]) if(member.outfit) names.add(member.outfit);
  }
  return [...names].map(outfit=>[outfit,{outfit}]);
}

// Different dye lots keep adjacent civilians distinct without creating another rig.
const colours = {
  everyday:["#996052","#637f90","#8d805c","#69586d","#63847a"],
  casual:["#697758","#475a72","#83504c"],
  commuter:["#575479","#726259","#485f6a"],
  nurse:["#428b91","#5683aa","#716998"],
  patient:["#b1cfd1","#bec9d8","#c7d7c8"],
  office:["#9bb3ca","#d4d3d0","#ada4be"],
  pajamas:["#8493ac","#9c858b","#60828a"],
};

export function dressMember(member, crowd, override) {
  const outfit=override.outfit ?? crowd.outfit ?? outfitAt(crowd.wardrobe, crowd.id ?? "crowd", member.localIdx);
  if (!outfit) return member;
  const cfg=outfitLook({outfit});
  const top=TOPS.find(key=>cfg[key]);
  const palette=colours[outfit];
  const dye=palette?.[Math.floor(member.seed * palette.length)] ?? cfg[top];
  const shirt=override.shirt ?? (crowd.palette?.shirts ? member.shirt : dye);
  const matching=outfit==="nurse" || outfit==="pajamas" || cfg.overalls;
  const trousers=override.trousers ?? (crowd.palette?.trousers ? member.trousers : matching ? shirt : cfg.trousers ?? shirt);
  member.outfit=outfit;
  member.clothingDamage=override.clothingDamage ?? crowd.clothingDamage ?? 0;
  member.shirt=shirt;
  member.trousers=trousers;
  return member;
}
