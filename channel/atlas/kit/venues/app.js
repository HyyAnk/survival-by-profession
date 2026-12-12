import {$,el,endpoint,request,states,statuses,directory} from './ui.js';
import {reviewer} from './review.js';

const renderList=directory(id=>select(id)), review=reviewer(refresh);
let catalog=[], selected, detail, currentRoom, loaded, viewer;
let syncRequest, detailRequest, roomRequest, drawId=0;

function notice(message,retry) {
  $('notice').hidden=!message;
  $('notice').querySelector('span').textContent=message || '';
  $('retry').onclick=retry;
}
function loading(message,retry) {
  const node=$('loading');
  node.hidden=!message;
  node.textContent=message || '';
  if (retry) {
    const button=el('button','Thử lại');
    button.onclick=retry;
    node.append(button);
  }
}
async function redraw(reset=false) {
  if (!loaded) return;
  const serial=++drawId;
  loading('Đang dựng cảnh…');
  try {
    const {createViewer}=await import('./viewer.js');
    if (serial!==drawId) return;
    viewer ??= createViewer();
    const opts=Object.fromEntries(['state','power','weather','hour'].map(k=>[k,$(k).value]));
    opts.hour=Number(opts.hour);
    await viewer.draw(loaded,opts,reset,()=>serial===drawId);
    if (serial===drawId) loading('');
  } catch(error) {
    if(serial!==drawId) return;
    console.error(error);
    loading('Không dựng được cảnh 3D. Kiểm tra kết nối và WebGL.',()=>redraw(true));
  }
}
function roomOptions() {
  const {unit}=detail;
  const count=loaded.floors.length;
  const floors=count===unit.floors?count+' tầng':count+'/'+unit.floors+' tầng đã dựng';
  $('meta').textContent='Đợt '+unit.wave+' · '+floors+' · '+unit.id;
  const floor=loaded.floors.find(f=>f.rooms.some(r=>r.id===loaded.room));
  const room=floor.rooms.find(r=>r.id===loaded.room);
  $('floor').replaceChildren(...loaded.floors.map(f=>new Option(f.level<0?'Hầm '+(-f.level):'Tầng '+(f.level+1),f.level,false,f===floor)));
  $('room').replaceChildren(...floor.rooms.map(r=>new Option(r.name || r.id,r.id,false,r===room)));
  const [a,b,c,d]=room.rect;
  $('area').textContent=Math.abs(c-a).toFixed(1)+' × '+Math.abs(d-b).toFixed(1)+' m';
}
async function loadRoom(room) {
  roomRequest?.abort();
  const {signal}=roomRequest=new AbortController();
  ++drawId;
  loaded=null;
  loading('Đang tải phòng…');
  $('floor').disabled=true;
  $('room').disabled=true;
  try {
    const data=await request(endpoint(selected)+'/room'+(room?'/'+encodeURIComponent(room):''),{signal});
    if (signal.aborted) return;
    if (data.revision!==detail.revision) return select(selected,room);
    loaded=data;
    currentRoom=loaded.room;
    roomOptions();
    $('floor').disabled=false;
    $('room').disabled=false;
    redraw(true);
  } catch(error) {
    if(signal.aborted) return;
    if(error.status===404 && room) return loadRoom();
    loading(error.status?error.message:'Không tải được phòng.',()=>loadRoom(room));
  }
}
async function select(id,room) {
  detailRequest?.abort();
  roomRequest?.abort();
  const {signal}=detailRequest=new AbortController();
  ++drawId;
  loaded=detail=null;
  selected=id;
  currentRoom=room;
  const row=catalog.find(u=>u.id===id);
  renderList(catalog,id);
  review(null);
  notice('');
  $('viewer').hidden=true;
  $('empty').hidden=true;
  $('name').textContent=row.name;
  $('meta').textContent='Đang tải…';
  $('badge').textContent=statuses[row.status];
  $('badge').dataset.status=row.status;
  try {
    const data=await request(endpoint(id),{signal});
    if(signal.aborted) return;
    detail=data;
    const {unit,status,blocked}=data;
    $('meta').textContent='Đợt '+unit.wave+' · '+unit.floors+' tầng dự kiến · '+unit.id;
    if (status==='blocked' || status==='free') {
      $('empty').hidden=false;
      $('empty').querySelector('p').textContent=blocked.length?'Đang chờ '+blocked.join(', '):'Chưa có người nhận dựng.';
      $('empty').querySelector('ul').replaceChildren(...unit.must.map(t=>el('li',t)));
      return;
    }
    review(data);
    $('viewer').hidden=false;
    loadRoom(room);
  } catch(error) {
    if(signal.aborted) return;
    $('meta').textContent='Không tải được thông tin';
    notice(error.status?error.message:'Không đọc được phim trường.',()=>select(id,room));
  }
}
async function refresh() {
  syncRequest?.abort();
  const {signal}=syncRequest=new AbortController();
  try {
    const rows=await request('/api/venues',{signal});
    if(signal.aborted) return;
    $('sync').className='live';
    $('sync').textContent='Đã kết nối';
    if ($('retry').onclick===refresh) notice('');
    const changed=rows.length!==catalog.length || rows.some((u,i)=>catalog[i]?.revision!==u.revision);
    catalog=rows;
    if (!rows.length) {
      detailRequest?.abort();
      roomRequest?.abort();
      ++drawId;
      selected=loaded=detail=currentRoom=null;
      review(null);
      $('viewer').hidden=$('empty').hidden=true;
      $('badge').textContent=$('meta').textContent='';
      $('name').textContent='Danh mục trống';
      return renderList([],null);
    }
    const row=rows.find(u=>u.id===selected);
    if(!row) return select((rows.find(u=>u.status==='review') || rows[0]).id);
    if(detail && row.revision!==detail.revision) return select(row.id,currentRoom);
    if(changed) renderList(rows,selected);
  } catch {
    if(signal.aborted) return;
    $('sync').className='';
    $('sync').textContent='Mất kết nối';
    notice('Mất kết nối với Kho 3D.',refresh);
  }
}

for (const [id,title] of Object.entries(states)) $('state').add(new Option(title,id));
for (const id of ['state','power','weather','hour']) $(id).onchange=()=>redraw();
$('floor').onchange=()=>loadRoom(loaded.floors.find(f=>f.level===Number($('floor').value)).rooms[0].id);
$('room').onchange=()=>loadRoom($('room').value);
async function poll() {
  if (!document.hidden) await refresh();
  setTimeout(poll,5000);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden) refresh();});
poll();
