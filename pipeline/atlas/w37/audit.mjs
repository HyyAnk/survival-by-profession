export const wave = 37;
export function surveySummary(l) {
  if (!l.regional) throw Error('Missing regional survey for ' + l.city);
  return {
    distantSettlements: l.regional.villages.map((v) => v.id),
    ...(l.countryside
      ? {
          ends: l.roadEnds.reduce((o, e) => ({ ...o, [e.type]: (o[e.type] ?? 0) + 1 }), {}),
          communities: l.draft.communities ?? [],
          fields: l.fields?.length ?? 0,
          shore: l.waterside?.edge.length ?? 0,
        }
      : {}),
  };
}
