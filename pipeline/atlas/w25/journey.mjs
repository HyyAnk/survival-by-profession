import { drive } from './roads.mjs';
import { rail, ferry, exchanges, ports } from './transit.mjs';
function between(a, b, mode) {
  if (mode === 'car') return drive(a, b);
  if (!['rail', 'ferry', 'auto'].includes(mode)) throw Error('Expected car, rail, ferry or auto');
  for (const [type, nodes] of [
    ['rail', exchanges],
    ['ferry', ports],
  ]) {
    if (mode !== 'auto' && mode !== type) continue;
    const x = nodes[a] ?? a,
      y = nodes[b] ?? b;
    const service = type === 'rail' ? rail(x, y) : ferry(x, y);
    if (service) return [...(a === x ? [] : drive(a, x)), ...[service].flat(), ...(b === y ? [] : drive(y, b))];
  }
  if (mode === 'auto') {
    const islands = ['RUR-gullrock', 'RUR-pelican'];
    if (islands.includes(b) && !islands.includes(a)) return [...drive(a, ports.THW), ...ferry(ports.THW, b)];
    if (islands.includes(a) && !islands.includes(b)) return [...ferry(a, ports.THW), ...drive(ports.THW, b)];
    return drive(a, b);
  }
  throw Error('No ' + mode + ' service between ' + a + ' and ' + b);
}
export function journey(from, to, { mode = 'auto', via } = {}) {
  if (!from || !to) throw Error('Two endpoints required');
  const legs = via ? [...between(from, via, mode), ...between(via, to, mode)] : between(from, to, mode);
  return {
    from,
    to,
    mode,
    estimated: true,
    legs,
    km: legs.reduce((s, p) => s + p.km, 0),
    minutes: legs.reduce((s, p) => s + p.minutes, 0),
  };
}
export function runJourney(args, opts) {
  const t = Date.now();
  const log = (level, text) =>
    console.error(
      new Date().toISOString() +
        ' \x1b[' +
        { INFO: 36, OK: 32, ERROR: '1;31' }[level] +
        'm[' +
        level +
        '] [STEP:W25]\x1b[0m ' +
        text,
    );
  if (!opts.json) log('INFO', opts.mode + ' · 1 journey · local Atlas');
  try {
    const r = journey(args[0], args[1], opts);
    if (opts.json) console.log(JSON.stringify(r));
    else {
      for (const s of r.legs)
        log(
          'INFO',
          s.mode +
            ' · ' +
            s.name +
            ' · ' +
            s.km.toFixed(2) +
            ' km · ' +
            s.minutes.toFixed(1) +
            ' min (wait ' +
            s.wait +
            ')',
        );
      log(
        'OK',
        r.from +
          ' → ' +
          r.to +
          ' · ' +
          r.km.toFixed(2) +
          ' km · ~' +
          Math.round(r.minutes) +
          ' min · 1 passed · 0 failed · ' +
          (Date.now() - t) +
          ' ms',
      );
    }
    return 0;
  } catch (e) {
    if (opts.json) console.log(JSON.stringify({ error: e.message }));
    else log('ERROR', e.message + ' · check stops and mode');
    return 1;
  }
}
