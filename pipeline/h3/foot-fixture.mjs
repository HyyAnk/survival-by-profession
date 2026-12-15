import { readFile } from "node:fs/promises";
import { preloadRigAssets, rigAsset } from "../../channel/h3/engine/assets.js";

// Exercise the production GLB loader, including quantisation and node transforms.
export async function loadRigParts(name) {
  const { fetch, ProgressEvent } = globalThis;
  try {
    globalThis.ProgressEvent ??= class {};
    globalThis.fetch = async request => new Response(await readFile(new URL(request.url)));
    await preloadRigAssets([name]);
    const parts = rigAsset(name);
    if (!parts) throw new Error("Could not load "+name+".glb");
    return parts;
  } finally {
    globalThis.fetch = fetch;
    if (!ProgressEvent) delete globalThis.ProgressEvent;
  }
}

export async function loadShoe() {
  const parts = await loadRigParts("shoe");
  if (!parts.sole || !parts.upper) throw new Error("Missing sole or upper in shoe.glb");
  return parts;
}
