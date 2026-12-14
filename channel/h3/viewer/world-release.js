import { areaOf } from '../engine/atlas-area.js';
// Load all parts of one release. A promotion during loading restarts the same view.
async function request(url) {
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(30000) });
  if (response.status === 409) location.reload();
  if (!response.ok) throw Error('Không tải được dữ liệu thế giới (' + response.status + ')');
  return response;
}

export async function chooseArea(q, select) {
  const layouts = await (await request('/api/layouts')).json();
  if (!Array.isArray(layouts) || !layouts.length || !layouts[0].release) throw Error('Hãy chạy lại Mo The Gioi.bat');
  const asked = areaOf(q.get('layout') || 'BEL_downtown').toLowerCase();
  const selected = layouts.find((row) => row.base.toLowerCase() === asked);
  for (const [label, cut] of [
    ['Khu vực', false],
    ['Cảnh tập phim', true],
  ]) {
    const group = document.createElement('optgroup');
    group.label = label;
    for (const row of layouts.filter((l) => (l.group === 'cut') === cut)) {
      const pins = row.open_pins ? ' · ' + row.open_pins + ' ghim' : '';
      group.append(new Option(row.base + pins, row.base, false, row === selected));
    }
    if (group.children.length) select.append(group);
  }
  if (!selected) {
    select.selectedIndex = -1;
    select.onchange = () => (location.search = new URLSearchParams({ layout: select.value }));
    throw Error('Không tìm thấy khu vực. Hãy chọn một khu vực khác.');
  }
  q.set('layout', selected.base);
  q.delete('exact');
  history.replaceState(null, '', '?' + q);
  return selected;
}

export async function loadArea(row, q) {
  const get = (url) => request(url + (url.includes('?') ? '&' : '?') + 'release=' + row.release);
  const asset = (dir, ext) => get('/channel/atlas/build/' + dir + '/' + row.name + '.' + ext);
  const layout = await (await asset('layout', 'json')).json();
  const aerial = row.group !== 'cut' && q.get('aerial') !== '0';
  const pair = async (dir) => {
    const [meta, data] = await Promise.all([asset(dir, 'json'), asset(dir, 'bin')]);
    return { meta: await meta.json(), bytes: new Uint8Array(await data.arrayBuffer()) };
  };
  const far = layout.terrain && q.get('far') !== '0';
  const [shadeFile, farFile, districts] = await Promise.all([
    layout.terrain && q.get('erosion') !== '0' ? pair('terrain/shade') : null,
    far ? pair('far') : null,
    far && aerial ? get('/api/districts?host=' + row.name).then((r) => r.json()) : [],
  ]);
  if (farFile) farFile.districts = districts;
  return { layout, aerial, shadeFile, farFile };
}

export function followRelease(row, reload) {
  let pending;
  async function poll() {
    try {
      const stamp = await (await request('/api/stamp')).json();
      const key = stamp.release + '/' + stamp.kit;
      if (stamp.release === row.release && stamp.kit === row.kit) pending = null;
      else if (pending !== key) pending = key;
      else if (
        document.getElementById('note').style.display !== 'block' &&
        !document.activeElement?.matches('input,textarea,select')
      ) {
        reload();
        return;
      }
    } catch {
      pending = null;
    } // Keep the current view during a server restart.
    setTimeout(poll, 3000);
  }
  setTimeout(poll, 3000);
}
