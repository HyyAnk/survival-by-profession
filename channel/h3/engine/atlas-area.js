// Stable identities shared by film compilation, asset serving and the viewer.
// The early Langwick trials used a different naming convention.
export function areaOf(name) {
  if (/^BEL_W(?:11_(?:A|B2?|C)|12)$/i.test(name)) return 'BEL_downtown';
  return name.replace(/_w\d+$/i, '');
}
