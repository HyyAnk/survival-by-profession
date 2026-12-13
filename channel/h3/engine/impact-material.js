// Width and length are the half-extents of a single fleck in scene metres.
const styles = {
  cloth:    { life: .15, count: 5, width: .006, length: .015, spread: 1, colors: [0xd6cbb6, 0xaba18e], mark: .024 },
  skin:     { life: .12, count: 3, width: .005, length: .009, spread: .7, colors: [0xb9c3ac, 0x82897b], mark: .016 },
  concrete: { life: .24, count: 6, width: .014, length: .018, spread: 1.4, colors: [0xc3c1ba, 0x878787], mark: .032 },
  wood:     { life: .22, count: 5, width: .005, length: .032, spread: 1.3, colors: [0xf3c88d, 0xb78b5c], mark: .026 },
  metal:    { life: .11, count: 5, width: .003, length: .034, spread: 1.6, colors: [0xfffaca, 0xffb158], mark: .019 },
  glass:    { life: .26, count: 6, width: .009, length: .024, spread: 1.5, colors: [0xd4f7ff, 0x90baca], mark: .065 },
  dirt:     { life: .23, count: 6, width: .017, length: .014, spread: 1.1, colors: [0x967757, 0xb49b81], mark: 0 },
};

export function impactStyle(kind) {
  return Object.hasOwn(styles, kind) ? styles[kind] : styles.cloth;
}

export function actorSurface(material, zone) {
  if (material?.metalness > .45) return "metal";
  const kind = material?.userData?.rigSurface;
  if (kind === "cloth" || kind === "leather") return "cloth";
  if (["skin", "body", "undead"].includes(kind) || zone === "head") return "skin";
  return "cloth";
}

const prefabKinds = {
  wall_box: "concrete", floor_plane: "concrete", ceiling_plane: "concrete", glass_pane: "glass",
  cell_door: "metal", roller_shutter: "metal", conduit_pipe: "metal", can: "metal", ladder: "metal",
  chair: "wood", booking_desk: "wood", holding_bench: "wood", pier: "wood", grass_patch: "dirt",
};

export function prefabSurface(spec) {
  if (Object.hasOwn(styles, spec.impactMaterial)) return spec.impactMaterial;
  if (/wood|plank/i.test(spec.tex)) return "wood";
  if (/soil|dirt|sand|grass/i.test(spec.tex)) return "dirt";
  if (/metal|steel/i.test(spec.tex)) return "metal";
  return prefabKinds[spec.type];
}
