import { readFile } from "node:fs/promises";
import { preloadRigAssets, rigAsset } from "../../channel/h3/engine/assets.js";

// Exercise the production GLB loader, including quantisation and node transforms.
export async function loadShoe() {
  const { fetch, ProgressEvent } = globalThis;
  try {
    globalThis.ProgressEvent ??= class {};
    globalThis.fetch = async request => new Response(await readFile(new URL(request.url)));
    await preloadRigAssets(["shoe"]);
    const parts = rigAsset("shoe");
    if (!parts?.sole || !parts.upper) throw new Error("Could not load shoe.glb");
    return parts;
  } finally {
    globalThis.fetch = fetch;
    if (!ProgressEvent) delete globalThis.ProgressEvent;
  }
}
