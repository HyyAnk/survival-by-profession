// Props driven by the motion core. Opt-in through cast.json (`"longGun": true | { wood, metal }`): a long gun
// that lives in the chest's space and is placed by the weapon frame of the motion track every frame — the
// hands are then put on it by hand IK (motion-track.js), so both stay on the gun whatever the body does.
import * as THREE from "../vendor/three.module.js";
import { setPistolHolstered, setPistolSlideKick } from "./rig.js";

const hex = (c, fallback) => (c == null ? fallback : typeof c === "string" ? parseInt(c.replace("#", ""), 16) : c);

/**
 * Where the moving parts of the long guns sit (weapon frame: origin = the pistol grip, +z = barrel, +y = up) — shared
 * with the firearm clips (clips/firearms.js), which put the support hand on them. `travel` = how far a part may move
 * back along the barrel when a hand works it (pump slide, rifle charging handle).
 */
export const GUN_PARTS = {
  fore: { z: 0.31, travel: 0.12 }, // pump shotgun: the fore-end (slide) under the barrel — the support hand's grip is on it
  bolt: { pos: [0.028, 0.05, -0.0], travel: 0.07 }, // rifle: the charging handle, right of the receiver's top rear
  mag: { pos: [0, -0.1, 0.11], size: [0.03, 0.13, 0.055], tilt: 0.18 }, // rifle: the box magazine under the receiver
  port: [0, -0.024, 0.1], // shotgun: the loading port under the receiver (shells go in here)
  gripL: [0, -0.05, 0.22], // (= motion-track WEAPONS.longgun.gripL: the support hand's wrist on the fore-end)
};

/**
 * Build a pump shotgun in the weapon frame: origin = the pistol grip (where the right hand closes), +z = barrel,
 * +y = up. Returns { group, muzzleNode, fore }. `kind: "rifle"` builds a rifle instead (box magazine, charging
 * handle; no pump): { group, muzzleNode, fore: null, mag, bolt }. `kind: "heavy"` builds a heavy support gun
 * (long fluted barrel + shroud, muzzle brake, optic, box drum, folded bipod) in the same weapon frame.
 */
export function makeLongGun(cfg = {}) {
  if (cfg.kind === "rifle") return makeRifle(cfg);
  if (cfg.kind === "crossbow") return makeCrossbow(cfg);
  if (cfg.kind === "heavy") return makeHeavyGun(cfg);
  const wood = new THREE.MeshStandardMaterial({ color: hex(cfg.wood, 0x6b4a32), roughness: 0.62 });
  const metal = new THREE.MeshStandardMaterial({ color: hex(cfg.metal, 0x23272d), roughness: 0.42, metalness: 0.35 });
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z, rxAngle = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.x = rxAngle;
    m.castShadow = true;
    g.add(m);
    return m;
  };
  add(new THREE.BoxGeometry(0.034, 0.056, 0.24), metal, 0, 0.018, 0.08); // receiver
  const barrel = add(new THREE.CylinderGeometry(0.0105, 0.0105, 0.44, 12), metal, 0, 0.034, 0.41);
  barrel.rotation.x = Math.PI / 2;
  const tube = add(new THREE.CylinderGeometry(0.0095, 0.0095, 0.34, 10), metal, 0, 0.008, 0.36);
  tube.rotation.x = Math.PI / 2;
  const fore = add(new THREE.BoxGeometry(0.042, 0.042, 0.17), wood, 0, 0.004, GUN_PARTS.fore.z); // fore-end (the left hand) — the pump slide
  add(new THREE.BoxGeometry(0.03, 0.085, 0.04), wood, 0, -0.045, -0.012, 0.32); // pistol grip
  add(new THREE.BoxGeometry(0.032, 0.062, 0.27), wood, 0, -0.012, -0.165, -0.1); // stock
  add(new THREE.BoxGeometry(0.034, 0.09, 0.018), metal, 0, -0.026, -0.305, -0.1); // butt plate
  const muzzleNode = new THREE.Object3D();
  muzzleNode.position.set(0, 0.034, 0.64);
  g.add(muzzleNode);
  return { group: g, muzzleNode, fore };
}

/** A rifle in the same weapon frame (grip, stock and length as the shotgun, so every long-gun clip fits it). */
function makeRifle(cfg) {
  const furn = new THREE.MeshStandardMaterial({ color: hex(cfg.wood, 0x2b2e2a), roughness: 0.7 });
  const metal = new THREE.MeshStandardMaterial({ color: hex(cfg.metal, 0x1d2024), roughness: 0.42, metalness: 0.4 });
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z, rxAngle = 0, parent = g) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.x = rxAngle;
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  add(new THREE.BoxGeometry(0.034, 0.058, 0.26), metal, 0, 0.02, 0.06); // receiver
  const barrel = add(new THREE.CylinderGeometry(0.009, 0.009, 0.36, 12), metal, 0, 0.03, 0.46);
  barrel.rotation.x = Math.PI / 2;
  add(new THREE.BoxGeometry(0.044, 0.05, 0.22), furn, 0, 0.022, 0.3); // handguard (the left hand)
  add(new THREE.BoxGeometry(0.03, 0.085, 0.04), furn, 0, -0.045, -0.012, 0.32); // pistol grip
  add(new THREE.BoxGeometry(0.032, 0.062, 0.27), furn, 0, -0.012, -0.165, -0.1); // stock
  add(new THREE.BoxGeometry(0.034, 0.09, 0.018), metal, 0, -0.026, -0.305, -0.1); // butt plate
  add(new THREE.BoxGeometry(0.012, 0.04, 0.012), metal, 0, 0.065, 0.6); // front sight
  const M = GUN_PARTS.mag;
  const mag = add(new THREE.BoxGeometry(...M.size), metal, ...M.pos, M.tilt);
  const bolt = new THREE.Group();
  bolt.position.set(...GUN_PARTS.bolt.pos);
  add(new THREE.BoxGeometry(0.03, 0.014, 0.022), metal, 0, 0, 0, 0, bolt);
  g.add(bolt);
  const muzzleNode = new THREE.Object3D();
  muzzleNode.position.set(0, 0.03, 0.64);
  g.add(muzzleNode);
  return { group: g, muzzleNode, fore: null, mag, bolt };
}

/** A tactical crossbow in the same weapon frame (grip at origin, +z forward, fore-end at gripL). */
function makeCrossbow(cfg) {
  const bodyMat = new THREE.MeshStandardMaterial({ color: hex(cfg.wood, 0x262a2e), roughness: 0.58, metalness: 0.2 });
  const metal = new THREE.MeshStandardMaterial({ color: hex(cfg.metal, 0x1b1e23), roughness: 0.4, metalness: 0.5 });
  const prodMat = new THREE.MeshStandardMaterial({ color: hex(cfg.prod, 0x353b42), roughness: 0.48, metalness: 0.35 });
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z, rxA = 0, ryA = 0, rzA = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rxA, ryA, rzA);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  add(new THREE.BoxGeometry(0.036, 0.05, 0.52), bodyMat, 0, 0.015, 0.22); // rail + main frame
  add(new THREE.BoxGeometry(0.044, 0.046, 0.19), bodyMat, 0, -0.025, 0.22); // foregrip
  add(new THREE.BoxGeometry(0.03, 0.085, 0.04), bodyMat, 0, -0.045, -0.012, 0.32); // pistol grip
  add(new THREE.BoxGeometry(0.032, 0.058, 0.25), bodyMat, 0, -0.012, -0.155, -0.1); // stock
  add(new THREE.BoxGeometry(0.022, 0.032, 0.14), metal, 0, 0.056, 0.08); // optic rail
  // prod limbs (swept back left and right at front of rail)
  add(new THREE.BoxGeometry(0.28, 0.024, 0.036), prodMat, 0.13, 0.025, 0.44, 0, -0.32, 0);
  add(new THREE.BoxGeometry(0.28, 0.024, 0.036), prodMat, -0.13, 0.025, 0.44, 0, 0.32, 0);
  // foot stirrup at nose
  add(new THREE.BoxGeometry(0.09, 0.012, 0.012), metal, 0, 0.015, 0.54);
  // bowstring (moves back from z=0.39 to latch z=0.14)
  const string = new THREE.Group();
  const strMat = new THREE.MeshStandardMaterial({ color: 0xc2b8a3, roughness: 0.7 });
  const sL = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.27, 6), strMat);
  sL.position.set(0.13, 0.025, 0.06);
  sL.rotation.set(0, -0.45, Math.PI / 2);
  const sR = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.27, 6), strMat);
  sR.position.set(-0.13, 0.025, 0.06);
  sR.rotation.set(0, 0.45, Math.PI / 2);
  string.add(sL, sR);
  string.position.set(0, 0, 0.14);
  g.add(string);
  const boltArrow = add(new THREE.CylinderGeometry(0.005, 0.005, 0.42, 8), metal, 0, 0.044, 0.34, Math.PI / 2);
  const muzzleNode = new THREE.Object3D();
  muzzleNode.position.set(0, 0.042, 0.56);
  g.add(muzzleNode);
  return { group: g, muzzleNode, fore: null, mag: null, bolt: null, string, boltArrow };
}

/** A heavy gun (LMG / anti-materiel support weapon) in the same weapon frame so every long-gun clip fits it. */
function makeHeavyGun(cfg) {
  const furn = new THREE.MeshStandardMaterial({ color: hex(cfg.wood, 0x262925), roughness: 0.68 });
  const metal = new THREE.MeshStandardMaterial({ color: hex(cfg.metal, 0x171a1f), roughness: 0.36, metalness: 0.48 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb89642, roughness: 0.35, metalness: 0.65 });
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z, rxAngle = 0, parent = g) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.x = rxAngle;
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  // heavy receiver + top feed cover + rail + optic
  add(new THREE.BoxGeometry(0.052, 0.074, 0.32), metal, 0, 0.026, 0.08);
  add(new THREE.BoxGeometry(0.044, 0.018, 0.24), metal, 0, 0.072, 0.08);
  const scope = add(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 12), metal, 0, 0.1, 0.07);
  scope.rotation.x = Math.PI / 2;
  add(new THREE.BoxGeometry(0.022, 0.022, 0.025), metal, 0, 0.082, 0.03);
  add(new THREE.BoxGeometry(0.022, 0.022, 0.025), metal, 0, 0.082, 0.11);
  // heavy barrel + perforated shroud + gas block + muzzle brake
  const barrel = add(new THREE.CylinderGeometry(0.0135, 0.0135, 0.52, 12), metal, 0, 0.034, 0.50);
  barrel.rotation.x = Math.PI / 2;
  const shroud = add(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 12), metal, 0, 0.034, 0.36);
  shroud.rotation.x = Math.PI / 2;
  const gasTube = add(new THREE.CylinderGeometry(0.01, 0.01, 0.28, 10), metal, 0, 0.008, 0.38);
  gasTube.rotation.x = Math.PI / 2;
  add(new THREE.BoxGeometry(0.034, 0.034, 0.062), metal, 0, 0.034, 0.77); // muzzle brake
  add(new THREE.BoxGeometry(0.012, 0.042, 0.014), metal, 0, 0.068, 0.72); // front sight post
  // ribbed handguard (under `gripL` = [0, -0.05, 0.22]) + folded bipod legs under front shroud
  add(new THREE.BoxGeometry(0.054, 0.056, 0.2), furn, 0, 0.014, 0.28);
  for (const sx of [-0.026, 0.026]) {
    const leg = add(new THREE.CylinderGeometry(0.007, 0.007, 0.18, 8), metal, sx, -0.016, 0.54);
    leg.rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(0.016, 0.02, 0.022), metal, sx, -0.016, 0.63);
  }
  // pistol grip + reinforced stock + thick recoil buttpad
  add(new THREE.BoxGeometry(0.034, 0.088, 0.044), furn, 0, -0.045, -0.012, 0.32);
  add(new THREE.BoxGeometry(0.038, 0.074, 0.27), furn, 0, -0.012, -0.165, -0.1);
  add(new THREE.BoxGeometry(0.042, 0.105, 0.024), metal, 0, -0.024, -0.305, -0.1);
  // ammo drum / belt box + brass feed links
  const mag = add(new THREE.BoxGeometry(0.078, 0.105, 0.088), metal, 0, -0.078, 0.11, 0.08);
  add(new THREE.BoxGeometry(0.018, 0.036, 0.06), brass, 0.036, -0.015, 0.105);
  const bolt = new THREE.Group();
  bolt.position.set(...GUN_PARTS.bolt.pos);
  add(new THREE.BoxGeometry(0.034, 0.016, 0.026), metal, 0, 0, 0, 0, bolt);
  g.add(bolt);
  const muzzleNode = new THREE.Object3D();
  muzzleNode.position.set(0, 0.034, 0.80);
  g.add(muzzleNode);
  return { group: g, muzzleNode, fore: null, mag, bolt };
}

/** Hang a heavy gun on a figure (chest space). */
export function attachHeavyGun(fig, cfg = {}) {
  return attachLongGun(fig, { ...(cfg === true ? {} : cfg), kind: "heavy" });
}

/** Hang a long gun on a figure (chest space). The figure gets `longGun` and, when it has no pistol, `muzzleNode`. */
export function attachLongGun(fig, cfg = {}) {
  const { group, muzzleNode, fore, mag, bolt, string, boltArrow } = makeLongGun(cfg === true ? {} : cfg);
  fig.upperChest.add(group);
  fig.longGun = group;
  fig.longGunParts = { fore: fore || null, mag: mag || null, bolt: bolt || null, string: string || null, boltArrow: boltArrow || null };
  if (!fig.muzzleNode) fig.muzzleNode = muzzleNode;
  return group;
}

/**
 * A melee weapon in the right fist (cast.json `"melee": "bat" | "pipe" | "machete" | { kind, color }`). It stands
 * square to the forearm, out of the thumb side of the fist (the hand's +z), the way a closed fist holds a handle.
 */
export function attachMelee(fig, cfg) {
  const spec = typeof cfg === "string" ? { kind: cfg } : cfg === true ? { kind: "bat" } : cfg;
  const g = new THREE.Group();
  const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: hex(c, 0x777777), roughness: 0.6, ...extra });
  const rod = (r0, r1, len, z0, m) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 14), m);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.z = z0 + len / 2;
    mesh.castShadow = true;
    g.add(mesh);
  };
  // (the handle runs 0.16 below the right fist: room for the second fist under it)
  if (spec.kind === "pipe") rod(0.014, 0.014, 0.84, -0.16, mat(spec.color ?? "#6f7880", { metalness: 0.5, roughness: 0.4 }));
  else if (/sledge|maul/.test(spec.kind)) {
    // (a sledgehammer: a long wooden handle, a heavy iron head across its end — owner 2026-12-10, the head smash)
    rod(0.015, 0.017, 0.86, -0.16, mat(spec.color ?? "#8a623c"));
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.22, 0.085), mat("#4a4e54", { metalness: 0.5, roughness: 0.45 }));
    head.position.set(0, 0, 0.66);
    head.castShadow = true;
    g.add(head);
  }
  else if (spec.kind === "machete") {
    rod(0.016, 0.016, 0.16, -0.08, mat("#2a2622"));
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.055, 0.46), mat(spec.color ?? "#9aa3ab", { metalness: 0.6, roughness: 0.35 }));
    blade.position.set(0, -0.012, 0.31);
    blade.castShadow = true;
    g.add(blade);
  } else if (spec.kind === "knife") {
    rod(0.014, 0.014, 0.11, -0.06, mat("#2a2622"));
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.026, 0.17), mat(spec.color ?? "#aeb6bd", { metalness: 0.6, roughness: 0.3 }));
    blade.position.set(0, -0.004, 0.135);
    blade.castShadow = true;
    g.add(blade);
  } else if (/lance|spear|pole/.test(spec.kind)) {
    rod(0.014, 0.014, 1.45, -0.35, mat(spec.color ?? "#7a5838"));
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.16, 8), mat("#a5aeb5", { metalness: 0.65, roughness: 0.3 }));
    tip.rotation.x = Math.PI / 2;
    tip.position.set(0, 0, 1.16);
    tip.castShadow = true;
    g.add(tip);
  } else {
    rod(0.014, 0.017, 0.36, -0.16, mat(spec.color ?? "#8a623c"));
    rod(0.017, 0.031, 0.5, 0.2, mat(spec.color ?? "#8a623c"));
  }
  g.position.set(0.012, -0.071, 0.0);
  fig.handR.add(g);
  fig.melee = g;
  return g;
}

/** A phone (clips `hold_phone`, `phone_to_ear`: `prop: "phone:L"` / `"phone:R"`): made on first use, one per hand. */
function phoneIn(fig, side) {
  const key = "phone" + side;
  if (fig[key]) return fig[key];
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.15, 0.011), new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.45, metalness: 0.2 }));
  body.castShadow = true;
  g.add(body);
  // the screen faces the hand's -z (the palm side): a lit face, a little in front of the body (never coplanar)
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.064, 0.128), new THREE.MeshBasicMaterial({ color: 0x8fc6ff }));
  screen.position.z = -0.0065;
  screen.rotation.y = Math.PI;
  g.add(screen);
  g.position.set(side === "L" ? -0.01 : 0.01, -0.075, 0.01);
  if (side === "L") {
    // the left hand reads it (clip `hold_phone`): its lower end in the fingers, the screen turned up to the eyes, the back
    // of the phone toward whoever faces the reader (the rotation was solved for that clip's hand)
    g.rotation.set(2.242, -0.23, -0.985);
    g.position.set(-0.01, -0.06, 0.01).addScaledVector(new THREE.Vector3(0, 1, 0).applyEuler(g.rotation), 0.05);
  }
  g.visible = false;
  fig["hand" + side].add(g);
  return (fig[key] = g);
}

/** A drink can (shared with the `can` prefab, so the one picked up off the floor is the same object). */
export function makeCan(color = 0xc0392b) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.1, 16), new THREE.MeshStandardMaterial({ color: hex(color, 0xc0392b), roughness: 0.4, metalness: 0.3 }));
  body.castShadow = true;
  g.add(body);
  const metal = new THREE.MeshStandardMaterial({ color: 0xb9bec4, roughness: 0.3, metalness: 0.7 });
  for (const y of [-0.06, 0.06]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(y > 0 ? 0.028 : 0.03, y > 0 ? 0.033 : 0.028, 0.02, 16), metal);
    cap.position.y = y;
    cap.castShadow = true;
    g.add(cap);
  }
  return g;
}

/** A can held by its top in the fist (`prop: "can:R"` / `"can:L"`): along the hand, under the knuckles; made on first use. */
function canIn(fig, side) {
  const key = "can" + side;
  if (fig[key]) return fig[key];
  const g = makeCan();
  g.position.set(0, -0.1, 0.008);
  g.visible = false;
  fig["hand" + side].add(g);
  return (fig[key] = g);
}

// --- ammunition in the support hand (clips/firearms.js `prop` tags). Each sits in the hand the way the clip puts that
// hand on the gun, so the hand-off (gun -> hand, hand -> gun) shows no jump: `HAND_ON` = the hand's turn in the weapon
// frame there, `at` = the wrist's spot in the weapon frame, `item` = where the item sits in the weapon frame.
// (the support hand on a long gun: HAND_ON_WPN x ry(1.15), as motion-track WEAPONS.longgun.handL)
const HAND_ON_LG = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 1.15));
/** The rifle magazine's grip: the wrist under the magazine, a little behind it (the fist closes round its lower end). */
export const MAG_GRIP = { at: [0, -0.2, 0.04] };
/** A shell's grip: thumb and fingers at the loading port, the wrist below and behind it. */
export const SHELL_GRIP = { at: [0, -0.1, 0.03] };
// item pose in the hand = HAND_ON^-1 x (item - at) (weapon frame -> hand frame)
function inHand(g, at, itemPos, itemQ = new THREE.Quaternion()) {
  const inv = HAND_ON_LG.clone().invert();
  g.position.copy(new THREE.Vector3(...itemPos).sub(new THREE.Vector3(...at)).applyQuaternion(inv));
  g.quaternion.copy(inv.multiply(itemQ));
}
function magIn(fig, side) {
  const key = "mag" + side;
  if (fig[key]) return fig[key];
  const M = GUN_PARTS.mag;
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(...M.size), new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.42, metalness: 0.4 }));
  m.castShadow = true;
  g.add(m);
  inHand(g, MAG_GRIP.at, M.pos, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), M.tilt));
  g.visible = false;
  fig["hand" + side].add(g);
  return (fig[key] = g);
}
function shellIn(fig, side) {
  const key = "shell" + side;
  if (fig[key]) return fig[key];
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.06, 10), new THREE.MeshStandardMaterial({ color: 0xa8261d, roughness: 0.5 }));
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.012, 10), new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.35, metalness: 0.6 }));
  head.position.y = -0.034;
  for (const m of [hull, head]) (m.castShadow = true), g.add(m);
  // (the shell lies along the barrel, its brass end back, just under the port)
  inHand(g, SHELL_GRIP.at, [0, -0.045, 0.1], new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2));
  g.visible = false;
  fig["hand" + side].add(g);
  return (fig[key] = g);
}
// a pistol magazine (`pmag:L`): a short dark box standing in the fist (the hand under it pushes it up into the grip)
function pmagIn(fig, side) {
  const key = "pmag" + side;
  if (fig[key]) return fig[key];
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.075, 0.034), new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.45, metalness: 0.3 }));
  m.castShadow = true;
  m.position.set(0, -0.06, 0.018);
  g.add(m);
  g.visible = false;
  fig["hand" + side].add(g);
  return (fig[key] = g);
}

// a bucket (`bucket:R` / `bucket:L`, for `douse_water`): carried by its bail handle, water surface inside
function bucketIn(fig, side) {
  const key = "bucket" + side;
  if (fig[key]) return fig[key];
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x62707a, roughness: 0.45, metalness: 0.45 });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.082, 0.21, 14, 1, false), metal);
  wall.position.set(0, -0.22, 0);
  wall.castShadow = true;
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.02, 14), new THREE.MeshStandardMaterial({ color: 0x4ca3d9, roughness: 0.2, transparent: true, opacity: 0.85 }));
  water.position.set(0, -0.14, 0);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.008, 6, 16), metal);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, -0.115, 0);
  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.006, 6, 14, Math.PI), new THREE.MeshStandardMaterial({ color: 0x2b3035, roughness: 0.5, metalness: 0.6 }));
  bail.position.set(0, -0.115, 0);
  g.add(wall, water, rim, bail);
  g.position.set(side === "L" ? -0.01 : 0.01, -0.071, 0.01);
  g.visible = false;
  fig["hand" + side].add(g);
  return (fig[key] = g);
}

/**
 * Fire extinguisher (`cast.extinguisher: true | "powder" | "co2" | { kind, color, band }`):
 * tank held at the handle in `handR` (hangs upright to carry/spray, rotates forward as a ram for `ext_ram` / `ext_*` blows),
 * nozzle / CO2 horn in `handL` when spraying, flexible hose connecting valve to nozzle.
 */
export function attachExtinguisher(fig, cfg = {}) {
  if (fig.extTank) return fig.extTank;
  const spec = typeof cfg === "string" ? { kind: cfg } : cfg === true ? {} : cfg;
  const co2 = spec.kind === "co2";
  const red = new THREE.MeshStandardMaterial({ color: hex(spec.color, 0xc8261f), roughness: 0.42, metalness: 0.2 });
  const bandMat = new THREE.MeshStandardMaterial({ color: hex(spec.band, co2 ? 0x17191b : 0x2f6fd0), roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.5, metalness: 0.4 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb89642, roughness: 0.35, metalness: 0.65 });

  const tank = new THREE.Group();
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.34, 16), red);
  cyl.position.y = -0.25;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), red);
  dome.position.y = -0.08;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0695, 0.0695, 0.065, 16), bandMat);
  band.position.y = -0.17;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.045, 12), brass);
  neck.position.y = -0.015;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.095), dark);
  handle.position.set(0, 0.006, -0.025);
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.012, 0.08), dark);
  lever.position.set(0, 0.024, -0.025);
  lever.rotation.x = -0.16;
  const valve = new THREE.Object3D();
  valve.position.set(0, -0.01, 0.028);
  const restTip = new THREE.Object3D();
  restTip.position.set(0.065, -0.26, 0.04);
  tank.add(cyl, dome, band, neck, handle, lever, valve, restTip);
  tank.traverse((m) => m.isMesh && (m.castShadow = true));
  tank.position.set(0.012, -0.071, 0);
  fig.handR.add(tank);

  // spray nozzle / CO2 horn held in left hand while spraying
  const nz = new THREE.Group();
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.09, 10), dark);
  grip.rotation.x = Math.PI / 2;
  grip.position.set(0, 0, 0.02);
  const cone = co2
    ? new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.016, 0.16, 12), dark)
    : new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.1, 10), dark);
  cone.rotation.x = Math.PI / 2;
  cone.position.set(0, 0, co2 ? 0.12 : 0.09);
  const tip = new THREE.Object3D();
  tip.position.set(0, 0, co2 ? 0.2 : 0.145);
  const hoseEnd = new THREE.Object3D();
  hoseEnd.position.set(0, 0, -0.025);
  nz.add(grip, cone, tip, hoseEnd);
  nz.traverse((m) => m.isMesh && (m.castShadow = true));
  nz.position.set(-0.012, -0.071, 0.01);
  nz.visible = false;
  fig.handL.add(nz);

  // connecting rubber hose in root space
  const hose = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 8), dark);
  hose.castShadow = true;
  fig.root.add(hose);

  fig.extTank = tank;
  fig.extValve = valve;
  fig.extRest = restTip;
  fig.extNozzle = nz;
  fig.extHoseEnd = hoseEnd;
  fig.extNozzleNode = tip;
  fig.extHose = hose;
  fig.extKind = co2 ? "co2" : "powder";
  return tank;
}

/** Fire-hose brass branchpipe nozzle held in `handL` (`prop: "hose"`). */
export function attachHoseNozzle(fig) {
  if (fig.hoseNozzle) return fig.hoseNozzle;
  const g = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: 0xc29c44, roughness: 0.35, metalness: 0.65 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x262b30, roughness: 0.55 });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.24, 12), brass);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0, 0.09);
  const tipRing = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.04, 12), dark);
  tipRing.rotation.x = Math.PI / 2;
  tipRing.position.set(0, 0, 0.21);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 12), new THREE.MeshStandardMaterial({ color: 0xd0a838, roughness: 0.6 }));
  tail.rotation.x = Math.PI / 2;
  tail.position.set(0, 0, -0.14);
  const tip = new THREE.Object3D();
  tip.position.set(0, 0, 0.23);
  const tailNode = new THREE.Object3D();
  tailNode.position.set(0, 0, -0.24);
  g.add(barrel, tipRing, tail, tip, tailNode);
  g.traverse((m) => m.isMesh && (m.castShadow = true));
  g.position.set(-0.012, -0.071, 0.02);
  g.visible = false;
  fig.handL.add(g);
  fig.hoseNozzle = g;
  fig.hoseNozzleNode = tip;
  fig.hoseTailNode = tailNode;
  return g;
}

const PROP_MAKERS = { phone: phoneIn, can: canIn, mag: magIn, shell: shellIn, pmag: pmagIn, bucket: bucketIn };

const _v = new THREE.Vector3(), _va = new THREE.Vector3(), _vb = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
/** How far (weapon-frame z) the left hand is from `z0` along the gun — for a part that the hand works (pump, bolt). */
function handAlongGun(fig, z0) {
  fig.handL.updateWorldMatrix(true, false);
  fig.longGun.updateWorldMatrix(true, false);
  fig.handL.getWorldPosition(_v);
  return fig.longGun.worldToLocal(_v).z - z0;
}

/** Place the props of a figure for one evaluated frame (res = evalTrack result). */
export function applyProps(fig, res) {
  // `prop: "<kind>:<L|R>"` (phone, can, mag, shell, pmag, bucket): that one is shown, every other prop made for this figure is hidden
  const [kind, hand] = typeof res.prop === "string" ? res.prop.split(":") : [null, null];
  for (const [k, make] of Object.entries(PROP_MAKERS)) {
    for (const side of ["L", "R"]) {
      if (k === kind && (hand === "R" ? "R" : "L") === side) make(fig, side).visible = true;
      else if (fig[k + side]) fig[k + side].visible = false;
    }
  }
  if (fig.extTank) {
    const spray = res.prop === "ext_spray", ram = res.prop === "ext_ram";
    fig.extTank.rotation.set(ram ? Math.PI / 2 : 0, 0, 0);
    if (fig.extNozzle) fig.extNozzle.visible = spray;
    if (fig.extHose) {
      fig.root.updateMatrixWorld(true);
      fig.extValve.getWorldPosition(_va);
      (spray ? fig.extHoseEnd : fig.extRest).getWorldPosition(_vb);
      fig.root.worldToLocal(_va);
      fig.root.worldToLocal(_vb);
      const d = _vb.clone().sub(_va), len = d.length();
      fig.extHose.visible = len > 0.02;
      if (fig.extHose.visible) {
        fig.extHose.position.copy(_va).addScaledVector(d, 0.5);
        fig.extHose.scale.set(1, len, 1);
        fig.extHose.quaternion.setFromUnitVectors(_up, d.normalize());
      }
    }
  }
  if (fig.hoseNozzle) fig.hoseNozzle.visible = res.prop === "hose";
  // a reverse grip (the clip says so): the weapon points out of the little-finger side of the fist
  if (fig.melee) fig.melee.rotation.y = res.reverseGrip ? Math.PI : 0;
  if (fig.longGun && res.weapon) {
    fig.longGun.position.copy(res.weapon.pos);
    fig.longGun.quaternion.copy(res.weapon.q);
    // moving parts (clips/firearms.js): `pump` = the fore-end rides back and forward with the support hand;
    // `charge` = the rifle's charging handle goes back with it; `mag:L` = the rifle's magazine is out (in the hand)
    const P = fig.longGunParts;
    if (P) {
      if (P.fore) P.fore.position.z = GUN_PARTS.fore.z + (kind === "pump" ? Math.max(-GUN_PARTS.fore.travel, Math.min(0, handAlongGun(fig, GUN_PARTS.gripL[2]))) : 0);
      if (P.bolt) P.bolt.position.z = GUN_PARTS.bolt.pos[2] + (kind === "charge" ? Math.max(-GUN_PARTS.bolt.travel, Math.min(0, handAlongGun(fig, GUN_PARTS.bolt.pos[2] + 0.04))) : 0);
      if (P.mag) P.mag.visible = kind !== "mag" && kind !== "nomag";
      if (P.string) {
        const span = res.prop === "xbow_span";
        P.string.position.z = span ? 0.24 : 0.14;
        if (P.boltArrow) P.boltArrow.visible = !span;
      }
    }
  }
  // the pistol (rig prop): `holster` = it is back on the hip (the clip `holster`, or a segment's own `prop: "holster"`
  // after it); `prack` = the slide is held back (a reload's rack); `pmag:L` shows the new magazine in the support hand
  if (fig.pistolGroup) {
    if (kind === "holster") setPistolHolstered(fig, true);
    if (kind === "prack" && fig.pistolSlide) setPistolSlideKick(fig, 1);
  }
}
