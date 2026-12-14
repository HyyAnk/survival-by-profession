import path from "node:path";
import {fileURLToPath} from "node:url";

export const video = path.resolve(fileURLToPath(new URL("../../", import.meta.url)));

export function roomRoot(base = video) {
  const override = process.env.SBP_SCRIPT_ROOM;
  return override ? path.resolve(base, override) : path.resolve(base, "../SBP Script Room");
}
