// Thumbnail rules shared by the long-video thumbnails (thumbnail.mjs) and the H3 trailer covers (h3/trailer.mjs).
// owner 2026-10-24 (H2-E010): wide shots with a small hero did not stand out — the camera is close, the hero and 2–4 big
// threat heads/hands within arm's reach fill the foreground, and the threat reads as a huge disaster (a dense horde to the
// horizon behind the close ones). owner 2026-10-26 (H2-E011): head-and-shoulders crops hid WHERE it happens — medium shot,
// hero from the waist up, the place's signature landmark big and unmistakable behind him (SETTING clause)
export const BIG = "Camera medium-close: the protagonist is seen from the waist up and fills about 40–50% of the frame height, and two to four LARGE threat heads and reaching clawed hands are right next to him, lunging in from close range, rim-lit so they pop; behind them the threat comes in overwhelming numbers — a dense horde filling the background to the horizon, a huge disaster, never just a few. ACTION, never passive (owner 2026-10-25): every threat figure is in violent motion toward him — lunging, sprinting, leaping, clawing, mouths wide open, long arms stretched out to grab him, bodies leaning forward and piling over each other, the horde surging and crushing forward behind them; dust and debris kicked up, a sense of rush and panic; nobody in the threat just stands or waits. NO CONTACT (owner 2026-11-05, replaces the 2026-10-26 contact rule): the threat lunges, leaps and claws at him from very close but NEVER touches him — no hand, arm or mouth on his body, clothes, shoulders or head; keep a clear sliver of empty space between every threat hand and the hero, the instant BEFORE the grab; he is free to act (fight, raise his weapon), the danger is that they are about to reach him. SETTING (owner 2026-10-26): the place must be recognisable at a glance on a phone — its signature landmark (the vehicle, building or structure the scene names) is shown big, whole and clearly lit behind the figures, filling a large part of the background, never cropped to an unreadable fragment or lost in darkness; three things read instantly: WHERE (the place), WHO (the hero and his job), WHAT THREAT (the horde on him).";
// how the hero stands out depends on the JOB (owner 2026-10-24: the stage spotlight is only for stars, singers and actors;
// every job its own fitting way). First match on the profession name; thumbnail.json → "hero_light" overrides it.
export const HERO_LIGHT = [
  [/singer|star|actor|actress|idol|musician|rapper|dancer|comedian|magician|performer/i, "A bright white-gold STAGE SPOTLIGHT beam falls on him from above through the haze: his white head and clothes glow with a warm rim light, he is the brightest thing in the picture."],
  [/firefight/i, "Roaring orange flames right behind him throw a hot orange rim light round his silhouette; his face is lit by the fire glow, the brightest, warmest part of the picture."],
  // soldiers have no siren (H2-E021 trailer covers 2026-11-01 grew police cars and red-and-blue strobes)
  [/soldier|marine|paratrooper|sniper|infantry/i, "The hot orange muzzle flash of his own weapon and a burning red signal flare light his face and helmet from below, an orange rim of light round his silhouette against the dark; no police cars, no sirens, no red-and-blue lights."],
  [/police|officer|security|guard|detective/i, "His own torch beam cuts through the dark and flashing red-and-blue siren light rims his silhouette, so he stands out sharply against the dark."],
  [/paramedic|doctor|nurse|surgeon|medic/i, "A cold white emergency light falls on him and red ambulance strobes rim his silhouette; his white head is the clearest, brightest shape in the picture."],
  [/pilot|captain|conductor|driver|sailor/i, "The big headlight / searchlight of his own vehicle blazes behind him, a strong white backlight that rims his whole silhouette and makes him pop from the dark."],
  [/construction|builder|worker|mechanic|electrician|welder/i, "Showering welding sparks and a harsh yellow work floodlight light him from the side, a bright rim of yellow light round his silhouette."],
  [/photograph|camera|journalist|reporter/i, "A blinding camera-flash burst lights him from the front, freezing him crisp and bright against the darker scene."],
  [/designer|programmer|developer|ceo|office|manager|accountant|streamer/i, "A cold glow from a screen or a lightning flash lights his face from the front, a sharp pale rim round his silhouette against the dark."],
];

/** the fitting hero light for a job (first match), or a neutral one */
export function heroLight(job) {
  return (HERO_LIGHT.find(([re]) => re.test(String(job || ""))) || [null, "A clear light source from the scene itself falls on him so his white head and figure are the brightest, highest-contrast shapes in the picture, against a darker background."])[1];
}
