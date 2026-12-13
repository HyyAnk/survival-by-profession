import path from "node:path";

export async function prepareCustody(dir, input, output) {
  // The authored performance is tied to one specific recording and layout.
  const { preparePilot } = await import("./prepare.mjs");
  const { prepareTake } = await import("./phase2.mjs");
  const { prepareEdits } = await import("./phase3.mjs");
  const takes = path.join(output, "takes");
  preparePilot("custody", dir, input, takes);
  await prepareTake("B", path.join(takes, "custody"), path.join(takes, "B"));
  prepareEdits(path.join(takes, "B"), takes);
  const { prepareFourth } = await import("./phase4.mjs");
  prepareFourth(takes);
  const { prepareFifth } = await import("./phase5.mjs");
  prepareFifth(takes);
  const { prepareSolidTake } = await import("./solid-take.mjs");
  prepareSolidTake(takes);
  const { prepareSixth } = await import("./phase6.mjs");
  return prepareSixth(takes);
}
