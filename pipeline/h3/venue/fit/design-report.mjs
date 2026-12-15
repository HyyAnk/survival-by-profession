const actions={bespoke:"Lập phim trường mới",variant:"Cải tạo kiến trúc",refurnish:"Bổ sung vật dụng",inspect:"Khảo sát",reuse:"Đề xuất dùng lại"};
const states={blocked:"Thiếu điều kiện",review:"Cần kiểm tra",candidate:"Có thể dùng lại"};
const scene=n=>"S"+String(n).padStart(2,"0");
const unique=xs=>[...new Set(xs)].join(", ");
const cell=s=>String(s).replaceAll("|"," / ").replace(/\s+/g," ").trim();
const list=items=>items.map(v=>scene(v.scene)).join(", ");
const statuses={absent:"Chưa thấy trong cảnh",short:"Không đủ chỗ cho đoạn thẳng",measure:"Cần đo số lượng",verify:"Xác minh vị trí và đường nhìn",unknown:"Chưa kiểm chứng",present:"Đã tìm thấy thành phần"};
const evidence={kept:"Cảnh giữ lại",unmatched:"Nguồn cảnh khác",uncompiled:"Chưa biên dịch","missing-world":"Thiếu world.json"};

function brief(p) {
  const lines=["", "### "+cell(p.place)+" · "+list(p.visits),"",
    "**"+actions[p.action]+"** · "+(p.site??"Chưa gắn Atlas")+" · "+p.timeline+
    (p.days.length?" · Ngày "+p.days.join(", "):"")];
  if (p.look) lines.push("",cell(p.look));
  if (p.proposed) lines.push("","Vị trí dự kiến · "+[p.proposed.city,p.proposed.near && "gần "+p.proposed.near].filter(Boolean).join(", "));
  if (p.layout) {
    const marks=unique((p.layout.marks??[]).map(m=>m.id));
    const doors=unique((p.layout.doors??[]).map(d=>d.id+" ("+d.kind+")"));
    if (marks) lines.push("","Điểm diễn · "+marks);
    if (doors) lines.push("","Cửa · "+doors);
  }
  const rows=new Map();
  const add=(text,v)=>{
    if (!rows.has(text)) rows.set(text,new Set());
    rows.get(text).add(scene(v.scene));
  };
  for (const v of p.visits) {
    if (v.world) {
      const sizes=v.world.rooms.map(r=>r.id+(r.size?" "+r.size.join(" × ")+" m":"")).join(", ");
      add(["Bối cảnh",v.world.category,sizes].filter(Boolean).join(" · "),v);
      if (v.world.filmSet) add("Dựng thử · "+v.world.filmSet.id+" · "+v.world.filmSet.status,v);
    } else if (evidence[v.evidence]) add(evidence[v.evidence],v);
    if (v.issue==="AMBIGUOUS_SITE") add("Có nhiều địa điểm trùng tên, cần xác định lại",v);
    if (v.candidate) add("Phương án đối chiếu · "+v.candidate,v);
    for (const n of v.rehearsal) add("Diễn tập · "+n.test+" ("+n.line+")",v);
    for (const c of v.checks) add(statuses[c.status]+" · "+c.label+(c.required?" × "+c.required:"")+
      (c.diagonal?" · đường chéo sàn "+c.diagonal+" m":"")+
      (c.source.line?" · "+c.source.line:""),v);
    for (const n of v.requirements.filter(n=>n.priority==="required"))
      add("Yêu cầu · "+n.kind+" · "+(typeof n.value==="object"?JSON.stringify(n.value):n.value),v);
    for (const i of [...v.conflicts,...v.unresolved]) add("Rà lại · "+i.code+" · "+i.kind,v);
    for (const c of v.fit?.checks??[]) if (c.status!=="pass" && c.priority==="required")
      add("Mặt bằng · "+c.kind+" · "+c.status+" · "+c.resolution,v);
    for (const gap of v.layoutGaps) add("Cảnh báo bố cục · "+gap,v);
  }
  lines.push("",...[...rows].map(([text,ids])=>"- "+[...ids].join(", ")+" · "+cell(text)));
  return lines;
}

export function designMarkdown(plan,source) {
  const t=plan.totals;
  const local=plan.assets.filter(a=>a.localReview).length;
  const lines=["# "+plan.episode+" · Kế hoạch phim trường","",
    "**"+states[plan.status]+"** · "+t.scenes+" cảnh · "+t.locations+" địa điểm · "+
      (plan.phase==="script"?"Theo kịch bản":t.checked+" cảnh đã đối chiếu dữ liệu dựng"),
    "",t.blocked+" địa điểm thiếu điều kiện, "+t.review+" cần kiểm tra, "+t.candidates+" đủ căn cứ đề xuất dùng lại. "+
      (local?local+" mẫu dựng thử đang chờ duyệt. Còn thiếu "+(t.missingAssets-local)+" mẫu cho bản thử.":"Cần bổ sung "+t.missingAssets+" mẫu đạo cụ."),
    "", "Đây là kế hoạch trước khi quay. Thành phần được tìm thấy vẫn cần kiểm tra vị trí, kích thước, lối đi và tầm nhìn khi diễn tập.",
    "", "## Cụm phim trường",""];
  for (const g of plan.sites) {
    const units=g.units.map(u=>u.id+(u.module?" (có module)":" (chưa có module)"));
    lines.push("- **"+cell(g.site??g.places[0])+"** · "+cell(g.timeline)+(g.site?" · "+cell(g.places.join(", ")):" · Cần xác định vị trí")+
      (units.length?" · "+units.join(", "):""));
    for (const u of g.units) if (!u.module && u.must?.length)
      lines.push("  - Đối chiếu với thiết kế trong danh mục · "+cell(u.must.join(", ")));
  }
  lines.push("", "## Phân công theo địa điểm","", "| Địa điểm | Cảnh | Hướng xử lý | Ưu tiên kiểm tra |","|---|---|---|---|");
  for (const p of plan.locations) {
    const gaps=unique(p.visits.flatMap(v=>v.checks.filter(c=>c.status!=="present").map(c=>c.label)));
    lines.push("| "+cell(p.place)+" | "+list(p.visits)+" | "+actions[p.action]+" | "+cell(gaps||states[p.status])+" |");
  }
  if (plan.assets.length) lines.push("","## Đạo cụ","");
  for (const a of plan.assets) {
    const review=a.localReview;
    const status=a.available?"Kiểm tra vị trí":review?"Bản dựng thử cục bộ · "+review.scenes.length+" cảnh, chờ duyệt Atlas":"Cần model";
    lines.push("- **"+status+"** · "+cell(a.item??"Chưa có mã")+" · "+cell(a.name??a.id??"Chưa đặt tên")+" · "+cell(a.look??""));
    for (const use of review?.uses??[]) if (use.prop!==a.id)
      lines.push("  - "+scene(use.scene)+" · Đạo cụ riêng · "+cell(use.prop)+" · "+cell(use.variant));
  }
  if (plan.needs.length) lines.push("","## Yêu cầu riêng của kịch bản","",
    ...plan.needs.map(n=>"- "+(n.day!=null?"Ngày "+n.day+" · ":"")+cell(n.what??JSON.stringify(n))));
  lines.push("","## Hồ sơ từng địa điểm",...plan.locations.flatMap(brief),
    "","[Dữ liệu từng cảnh](production-design.json) · Mã nguồn tập `"+source+"`","");
  return lines.join("\n");
}
