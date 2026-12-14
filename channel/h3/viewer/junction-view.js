import { junctionModes } from '../engine/junctions/state.js';
const labels = {
  normal: 'Bình thường',
  evacuation: 'Sơ tán',
  blackout: 'Mất điện',
  flood: 'Ngập hầm',
  abandoned: 'Bỏ hoang',
};
export function junctionView(layout, q, viewParams) {
  if (!layout.junction) return null;
  const select = document.getElementById('junction');
  for (const key of junctionModes) {
    if (key === 'flood' && !layout.junction.tunnel) continue;
    select.add(new Option(labels[key], key));
  }
  select.value = q.get('junction') ?? (q.get('blackout') === '1' ? 'blackout' : 'normal');
  if (!select.value) select.value = 'normal';
  select.parentElement.hidden = false;
  select.onchange = () => {
    const next = new URL(location.href);
    next.search = viewParams().toString();
    next.searchParams.delete('blackout');
    if (select.value === 'normal') next.searchParams.delete('junction');
    else next.searchParams.set('junction', select.value);
    const load = document.getElementById('load');
    select.disabled = true;
    load.textContent = 'Đang đổi trạng thái…';
    load.style.display = 'flex';
    location.assign(next.href);
  };
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
  });
  return select.value === 'normal' ? null : select.value;
}
export function drawJunction(g, junction, closed, project, scale) {
  g.save();
  for (const road of [...junction.decks, ...(junction.tunnel ? [junction.tunnel] : [])]) {
    g.setLineDash(road.kind === 'tunnel' ? [3, 2] : []);
    g.lineWidth = Math.max(1.5, road.width * scale);
    g.strokeStyle = closed.includes(road.id) ? '#ac3e30' : '#30586a';
    g.beginPath();
    road.line.forEach(([x, , z], i) => (i ? g.lineTo(...project(x, z)) : g.moveTo(...project(x, z))));
    g.stroke();
  }
  g.restore();
}
