// Older atlas sheets store a service kind, newer sheets may store a boolean
// flag alongside the actual filler. Never serialize the flag as a tenant.
export function lotUse(lot) {
  return [lot.service, lot.filler?.kind, lot.type].find((value) => typeof value === 'string' && value.trim()) || null;
}
