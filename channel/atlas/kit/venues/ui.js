import {pilotRooms} from './pilot.js';
export const $ = id=>document.getElementById(id);
export const statuses = {review:'Chờ duyệt', changes:'Cần sửa', approved:'Đã duyệt', wip:'Đang dựng', free:'Chưa dựng', blocked:'Chờ nền tảng'};
export const states = {clean:'Nguyên vẹn', abandoned:'Bỏ hoang', looted:'Bị cướp phá', barricaded:'Gia cố', overrun:'Thất thủ'};
export const endpoint = id=>'/api/venues/'+encodeURIComponent(id);
export function el(tag,text) {
  const node=document.createElement(tag);
  node.textContent=text;
  return node;
}
export async function request(url,{signal,...options}={}) {
  const timer=AbortSignal.timeout(65000);
  const response=await fetch(url,{cache:'no-store',...options,signal:signal?AbortSignal.any([timer,signal]):timer});
  const data=await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error),{status:response.status});
  return data;
}

export function directory(select) {
  let catalog=[], selected;
  const pane=$('directory');
  function drawer(open) {
    pane.classList.toggle('open',open);
    $('openList').setAttribute('aria-expanded',open);
    for(const node of document.querySelectorAll('header,article,#review,#notice')) node.inert=open;
    (open?$('query'):$('openList')).focus();
  }
  $('openList').onclick=()=>drawer(true);
  $('closeList').onclick=()=>drawer(false);
  pane.onkeydown=e=>{ if (e.key==='Escape' && pane.classList.contains('open')) drawer(false); };
  matchMedia('(min-width:1061px)').onchange=()=>drawer(false);
  for (const [id,title] of Object.entries(statuses)) $('filter').add(new Option(title,id));
  $('wave').add(new Option('Pilot','pilot'));
  if (location.hash.startsWith('#pilot')) $('wave').value='pilot';
  for (let n=1;n<=4;n++) $('wave').add(new Option('Đợt '+n,n));

  function render() {
    const term=$('query').value.trim().toLowerCase(), filter=$('filter').value, wave=$('wave').value;
    const group=wave==='pilot'?catalog.filter(u=>Object.hasOwn(pilotRooms,u.id)):catalog;
    const rows=group.filter(u=>(!filter || u.status===filter) && (!wave || wave==='pilot' || String(u.wave)===wave) &&
      (u.id+' '+u.name).toLowerCase().includes(term));
    $('count').textContent=rows.length;
    const done=group.filter(u=>u.status==='approved').length;
    $('progress').max=group.length||1;
    $('progress').value=done;
    $('summary').textContent=done+' / '+group.length+' đã duyệt';
    const active=document.activeElement?.dataset.venue;
    const buttons=rows.map(u=>{
      const b=el('button',u.name);
      b.dataset.venue=u.id;
      b.setAttribute('aria-current',u.id===selected);
      b.append(el('small','Đợt '+u.wave+' · '+statuses[u.status]));
      b.onclick=()=>{
        if (pane.classList.contains('open')) drawer(false);
        select(u.id);
      };
      return b;
    });
    $('list').replaceChildren(...buttons);
    if (!rows.length) $('list').append(el('p','Không có kết quả'));
    if (active) buttons.find(b=>b.dataset.venue===active)?.focus({preventScroll:true});
  }
  for (const id of ['query','filter','wave']) $(id).oninput=render;
  $('wave').onchange=()=>{
    const mode=$('wave').value==='pilot';
    history.replaceState(null,'',location.pathname+(mode?'#pilot':''));
    if (mode && !Object.hasOwn(pilotRooms,selected)) {
      const first=$('list').querySelector('button');
      if (first) select(first.dataset.venue);
    }
  };
  return (data,id)=>{catalog=data;selected=id;render();};
}
