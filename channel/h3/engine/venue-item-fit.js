// W10 furniture uses the same atlas model and poses as other kit items.
// Keep its authoring pivot local to the item. The parent frame owns the fitted collision envelope.
import * as THREE from "../vendor/three.module.js";

export function venueItemKit(kit, color) {
  if (!color) return kit;
  const slots = { ...kit.palette.slots };
  for (const key of ["wood","wood_stock","wood_light","door","fabric","canvas","tan","olive","leather",
    "metal","plastic_white","plastic_black","wall_a","wall_b","cardboard","glass_bottle"]) slots[key] = color;
  return { ...kit, palette:{ ...kit.palette, slots } };
}

export function fitVenueItem(item, spec) {
  const group = new THREE.Group();
  if (spec.venueFit.toppled) item.group.rotation.x = Math.PI / 2;
  group.add(item.group);
  const box = new THREE.Box3().setFromObject(group,true);
  const span = box.getSize(new THREE.Vector3());
  if (Math.min(span.x,span.y,span.z) <= 0) throw new Error("Empty venue kit item " + spec.id);
  const center = box.getCenter(new THREE.Vector3());
  item.group.position.sub(center.setY(box.min.y));
  const [w,h,d] = spec.size;
  group.scale.set(w/span.x,h/span.y,d/span.z);
  return { group, bbox:{ min:[-w/2,0,-d/2], max:[w/2,h,d/2] } };
}
