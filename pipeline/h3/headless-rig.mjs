import { readFile } from "node:fs/promises";
import { preloadRigAssets, rigAsset } from "../../channel/h3/engine/assets.js";

// Serial Node-only setup. Canvas painting is inert, geometry and bones use
// the same production loaders and transforms as a WebGL figure.
export async function installRigAssets(names) {
  const { fetch, ProgressEvent, document } = globalThis;
  try {
    globalThis.ProgressEvent ??= class {};
    globalThis.fetch = async request => new Response(await readFile(new URL(request.url)));
    await preloadRigAssets(names);
    for (const name of names) if (!rigAsset(name)) throw new Error(`Missing rig asset: ${name}`);
  } finally {
    globalThis.fetch = fetch;
    if (!ProgressEvent) delete globalThis.ProgressEvent;
  }
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  return () => {
    if (document === undefined) delete globalThis.document;
    else globalThis.document = document;
  };
}
