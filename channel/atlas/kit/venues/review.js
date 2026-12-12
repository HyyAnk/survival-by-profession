import {$,el,endpoint,request,states,statuses} from './ui.js';

function diagnostics(data) {
  const checks=$('checks'), media=$('media');
  checks.replaceChildren();
  media.replaceChildren();
  $('issuesCount').textContent=data.checks.filter(c=>c.passed).length+' / 5 đạt';
  for (const [id,title] of Object.entries(states)) {
    const c=data.checks.find(c=>c.state===id), issues=c?.issues || [];
    const status=!c?'Chưa chạy':!c.current?'Đã cũ':!c.complete?'Chưa đủ':c.passed?'Đạt':issues.length+' lỗi';
    const details=el('details',''), summary=el('summary',title);
    summary.append(el('small',status));
    details.append(summary);
    if (c) {
      const list=el('ul','');
      list.append(el('li',c.rooms.length+' phòng · '+c.site));
      for(const issue of issues) list.append(el('li',issue));
      details.append(list);
    } else details.append(el('small','Chưa có báo cáo kiểm tra'));
    checks.append(details);
    if (!c?.current || !c.sheets.length) continue;
    const links=id==='clean'?media:details;
    const files=c.plans.map(p=>[p.file,c.plans.length===1?'Mặt bằng':p.level<0?'Hầm '+(-p.level):'Tầng '+(p.level+1)]);
    files.push(...c.sheets.map((file,i)=>[file,'Ảnh '+(i+1)]));
    for (const [file,label] of files) {
      const a=el('a',label);
      a.href=endpoint(data.unit.id)+'/media/'+id+'~'+file;
      a.target='_blank';
      a.rel='noopener';
      links.append(a,' ');
    }
  }
}
export function reviewer(refresh) {
  let current;
  const drafts=new Map(), pending=new Set(), messages=new Map();
  const form=$('form'), note=$('note'), dialog=$('confirm');
  function draft(id,text) {
    const key='venue.draft.'+id;
    if (text!==undefined) drafts.set(id,text);
    try {
      if (text!==undefined) localStorage.setItem(key,text);
      return drafts.get(id) ?? localStorage.getItem(key) ?? '';
    } catch {return drafts.get(id) || '';}
  }
  function controls() {
    const id=current.unit.id, saving=pending.has(id), editable=current.status==='review';
    form.hidden=!editable;
    note.disabled=saving;
    form.querySelector('[value=approved]').disabled=saving || !current.passed;
    form.querySelector('[value=changes]').disabled=saving;
    $('reason').textContent=current.passed?'':current.checks.filter(c=>c.passed).length<5
      ?'Chỉ duyệt khi cả 5 hiện trạng đều đạt.':current.blocked.length
      ?'Đang chờ '+current.blocked.join(', '):'Kiểm tra số tầng, địa điểm và danh sách phòng giữa 5 báo cáo.';
    const msg=messages.get(id);
    $('feedback').textContent=saving?'Đang lưu…':msg?.text || (editable?'':statuses[current.status]);
    $('feedback').classList.toggle('error',!!msg?.error);
  }
  note.oninput=()=>{
    draft(current.unit.id,note.value);
    note.setCustomValidity('');
    messages.delete(current.unit.id);
    controls();
  };
  async function submit(data,decision,text) {
    const id=data.unit.id;
    pending.add(id);
    controls();
    try {
      await request(endpoint(id)+'/review',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({decision,note:text,revision:data.revision})});
      draft(id,'');
      messages.set(id,{text:'Đã lưu · '+statuses[decision]});
    } catch(error) {
      messages.set(id,{error:true,text:error.status?error.message:'Không lưu được. Hãy kiểm tra kết nối và thử lại.'});
    } finally {
      await refresh();
      pending.delete(id);
      if(current?.unit.id===id) controls();
    }
  }
  form.onsubmit=e=>{
    e.preventDefault();
    const data=current, decision=e.submitter?.value, text=note.value.trim();
    if (!decision || pending.has(data.unit.id)) return;
    if (decision==='changes' && !text) {
      note.setCustomValidity('Hãy ghi rõ nội dung cần sửa.');
      note.reportValidity();
      return;
    }
    $('confirmTitle').textContent=decision==='approved'?'Duyệt phim trường?':'Trả về sửa?';
    $('confirmText').textContent=data.unit.name.split(' — ')[0]+(text?'\n\n'+text:'');
    dialog.returnValue='cancel';
    dialog.onclose=()=>{
      if(dialog.returnValue==='save' && current===data) submit(data,decision,text);
    };
    dialog.showModal();
  };
  return data=>{
    if(dialog.open) dialog.close('cancel');
    current=data;
    $('review').hidden=!data;
    if (!data) return;
    diagnostics(data);
    note.setCustomValidity('');
    note.value=draft(data.unit.id);
    controls();
    $('history').replaceChildren(...data.notes.slice().reverse().map(event=>{
      const item=el('div',statuses[event.decision]+' · '+new Date(event.at).toLocaleString('vi-VN')+'\n'+event.note);
      item.className='note';
      return item;
    }));
  };
}
