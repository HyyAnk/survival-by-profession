// Props driven by the motion core. Opt-in through cast.json (`"longGun": true | { wood, metal }`): a long gun
// that lives in the chest's space and is placed by the weapon frame of the motion track every frame — the
// hands are then put on it by hand IK (motion-track.js), so both stay on the gun whatever the body does.
import * as THREE from "../vendor/three.module.js";

const hex = (c, fallback) => (c == null ? fallback : typeof c === "string" ? parseInt(c.replace("#", ""), 16) : c);

/**
 * Build a pump shotgun in the weapon frame: origin = the pistol grip (where the right hand closes), +z = barrel,
 * +y = up. Returns { group, muzzleNode }.
 */
export function makeLongGun(cfg = {}) {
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
  add(new THREE.BoxGeometry(0.042, 0.042, 0.17), wood, 0, 0.004, 0.31); // fore-end (the left hand)
  add(new THREE.BoxGeometry(0.03, 0.085, 0.04), wood, 0, -0.045, -0.012, 0.32); // pistol grip
  add(new THREE.BoxGeometry(0.032, 0.062, 0.27), wood, 0, -0.012, -0.165, -0.1); // stock
  add(new THREE.BoxGeometry(0.034, 0.09, 0.018), metal, 0, -0.026, -0.305, -0.1); // butt plate
  const muzzleNode = new THREE.Object3D();
  muzzleNode.position.set(0, 0.034, 0.64);
  g.add(muzzleNode);
  return { group: g, muzzleNode };
}

/** Hang a long gun on a figure (chest space). The figure gets `longGun` and, when it has no pistol, `muzzleNode`. */
export function attachLongGun(fig, cfg = {}) {
  const { group, muzzleNode } = makeLongGun(cfg === true ? {} : cfg);
  fig.upperChest.add(group);
  fig.longGun = group;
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

const PROP_MAKERS = { phone: phoneIn, can: canIn };

/** Place the props of a figure for one evaluated frame (res = evalTrack result). */
export function applyProps(fig, res) {
  // `prop: "<kind>:<L|R>"` (phone, can): that one is shown, every other prop made for this figure is hidden
  const [kind, hand] = typeof res.prop === "string" ? res.prop.split(":") : [null, null];
  for (const [k, make] of Object.entries(PROP_MAKERS)) {
    for (const side of ["L", "R"]) {
      if (k === kind && (hand === "R" ? "R" : "L") === side) make(fig, side).visible = true;
      else if (fig[k + side]) fig[k + side].visible = false;
    }
  }
  // a reverse grip (the clip says so): the weapon points out of the little-finger side of the fist
  if (fig.melee) fig.melee.rotation.y = res.reverseGrip ? Math.PI : 0;
  if (fig.longGun && res.weapon) {
    fig.longGun.position.copy(res.weapon.pos);
    fig.longGun.quaternion.copy(res.weapon.q);
  }
}
