import test from "node:test";
import { installRigAssets } from "./headless-rig.mjs";

export function useRigAssets(names) {
  let restore;
  test.before(async () => { restore = await installRigAssets(names); });
  test.after(() => restore?.());
}
