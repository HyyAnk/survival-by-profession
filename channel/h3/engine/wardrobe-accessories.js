// Rig D slots. Purpose is independent of whether the renderer can hide a piece.
// In particular, an authored loss of prescription glasses is still valid.
const headwear = {
  cap: "utility", peakedCap: "identity", chefHat: "identity", beanie: "utility",
  hardhat: "protective", helmet: "protective",
};
const detachable = {
  ...headwear, glasses: "essential", backpack: "utility", scarf: "utility",
  lanyard: "restrictive", tie: "restrictive", apron: "restrictive",
  towel: "utility", stole: "identity",
};
const purposes = {
  ...detachable, jacket: "utility", shoes: "utility", vest: "protective", gloves: "utility",
};

export const HEADWEAR = Object.freeze(Object.keys(headwear));
export const REMOVABLE = Object.freeze(Object.keys(detachable));

// Describe only pieces actually worn at scene entry. Never dress an actor from a job title.
export function accessoryRoles(look, profession = "", description = "") {
  const roles = {};
  for (const [key, purpose] of Object.entries(purposes)) {
    if (look[key]) roles[key] = purpose;
  }
  const job = String(profession).replaceAll("_", " ");
  if (look.cap && /\b(police|cop|security guard|pilot|chef|cook)\b/i.test(job)
      && !/\b(baseball|sun|sports?) cap\b/i.test(description)) roles.cap = "identity";
  if (look.glasses && /\b(safety|protective) glasses\b/i.test(description)) roles.glasses = "protective";
  if (look.trim === "turnout") {
    for (const key of ["jacket", "shoes", "gloves"]) if (look[key]) roles[key] = "protective";
  }
  return roles;
}
