// Cold open (owner 2026-11-18): the signature of a source shot (its stage + sfx + length). cold-open.mjs stores it on each cold shot
// (`src_sig`); h2-merge compares it to warn when the source was re-planned after the import.
export const srcSig = (s) => {
  const str = JSON.stringify([s.stage, s.sfx || [], +(((s.end ?? 0) - (s.start ?? 0)).toFixed(2))]);
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
};
