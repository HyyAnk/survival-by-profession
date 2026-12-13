export function install(useSource) {
  const lab=document.querySelector("#lab"),form=document.querySelector("#labForm");
  const status=document.querySelector("#labStatus"),button=form.querySelector("button");
  const {pose,seat,slope,desk}=form.elements;
  let list=[],request,selected;
  function cancel() {
    request?.abort();
    request=null;
    button.disabled=false;
    status.textContent="";
  }
  function display() {
    const clip=list.find(c=>c.name===pose.value);
    if(!clip) return;
    seat.parentElement.hidden=!["seat","bed"].includes(clip.kind);
    document.querySelector("#seatLabel").textContent=clip.kind==="bed"?"Giường (cm)":"Ghế (cm)";
    seat.value=Math.round(100*(clip.height||.42));
    slope.parentElement.hidden=clip.kind!=="ground";
    desk.parentElement.hidden=!clip.desk;
    for(const field of [seat,slope,desk]) field.disabled=field.parentElement.hidden;
  }
  async function catalog() {
    const controller=request=new AbortController();
    status.textContent="Đang tải tư thế…";
    button.disabled=true;
    try {
      const res=await fetch("/api/postures",{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(10000)])});
      if(!res.ok) throw Error();
      const groups=await res.json();
      if(request!==controller) return;
      list=groups.flatMap(g=>g.clips);
      if(!list.length) throw Error();
      pose.replaceChildren(...groups.map(g=>{
        const group=document.createElement("optgroup");
        group.label=g.label;
        for(const c of g.clips) group.append(new Option(c.label,c.name));
        return group;
      }));
      pose.value=selected;
      if(!pose.value) pose.selectedIndex=0;
      display();
      cancel();
    } catch {
      if(request!==controller) return;
      cancel();
      const retry=document.createElement("button");
      retry.textContent="Thử lại";retry.onclick=catalog;
      status.replaceChildren("Chưa tải được danh sách. ",retry);
      button.disabled=true;
    }
  }
  window.addEventListener("posture-reset",cancel);
  window.addEventListener("posture-select",({detail})=>{
    cancel();
    lab.hidden=detail.group!=="wave9"||!detail.live;
    lab.open=false;
    selected=detail.moves[0]?.clip;
    if(!lab.hidden && list.length) {pose.value=selected;if(!pose.value) pose.selectedIndex=0;display();}
  });
  lab.ontoggle=()=>{ if(!lab.open) cancel(); else if(!list.length) catalog(); };
  form.oninput=cancel;
  pose.onchange=display;
  form.onsubmit=async event=>{
    event.preventDefault();
    if(button.disabled || !pose.value) return;
    const param=["pose","seat","desk","slope","height","angle"].map(k=>{
      const field=form.elements[k];
      return field.disabled?field.defaultValue:field.value;
    }).join(",");
    const controller=request=new AbortController();
    button.disabled=true;
    status.textContent="Đang kiểm tra…";
    try {
      const response=await fetch("/api/postures/"+encodeURIComponent(param),
        {signal:AbortSignal.any([controller.signal,AbortSignal.timeout(10000)])});
      if(request!==controller) return;
      if(!response.ok) {
        status.textContent="Kiểm tra khoảng cách và chênh lệch chiều cao giữa bàn và ghế.";
        return;
      }
      useSource({kind:"live",name:"preview",preview:param},.58);
      status.textContent=pose.selectedOptions[0].textContent;
    } catch {
      if(request===controller) status.textContent="Mất kết nối. Hãy chọn Xem thử lần nữa.";
    } finally {
      if(request===controller) {request=null;button.disabled=false;}
    }
  };
}
