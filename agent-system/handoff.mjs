// Read the room's own ledger in place. Production owns its source and never writes back through this command.
import path from "node:path";
import {pathToFileURL} from "node:url";
import {roomRoot, video} from "./registry/roots.mjs";
import {styleText} from "node:util";

try {
  const entry = pathToFileURL(path.join(roomRoot(), "tools/handoff.mjs"));
  const {run} = await import(entry);
  await run(process.argv.slice(2), video);
} catch {
  const label = process.stderr.isTTY ? styleText(["bold", "red"], "[ERROR]") : "[ERROR]";
  process.stderr.write(new Date().toISOString() + " " + label +
    " [T:main] [STEP:handoff] Cannot load Script Room. Check SBP_SCRIPT_ROOM and tools/handoff.mjs.\n");
  process.exitCode = 1;
}
