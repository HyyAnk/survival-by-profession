// A cell stores six RGB directions (+X,-X,+Y,-Y,+Z,-Z) for each of two
// independent fields: diffuse sky through panes, then fixed ceiling fixtures.
// Quantize sqrt(linear return) so a byte still resolves dim reflected colour.
// Transfer data is optional so existing room caches and old packages stay valid.
export const TRANSFER_VERSION = 1;
export const MAX_TRANSFERS = 48;
export const PROBE_VERSION = 1;
export const PROBE_BYTES = 36;
export const MAX_ROOMS = 24;
export const MAX_GRID = [20, 5, 20];

export function validVolume(v) {
  const { grid, box, data } = v ?? {};
  if (!Array.isArray(grid) || grid.length !== 3 ||
      !grid.every((n, i) => Number.isInteger(n) && n >= 2 && n <= MAX_GRID[i])) return false;
  if (!Array.isArray(box) || box.length !== 2 ||
      !box.every(p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite)) ||
      !box[0].every((n, i) => n < box[1][i])) return false;
  return typeof data === "string" && data.length === grid[0]*grid[1]*grid[2]*PROBE_BYTES*4/3 &&
    /^[a-zA-Z0-9+/]+$/.test(data);
}
