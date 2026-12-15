import { featureGeometry } from "../film-sets.mjs";
// Cues describe local set geometry. A mark, a place name or an Atlas entry
// alone is never evidence that the compiler produced the corresponding object.
const fold = s => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replaceAll("đ","d");
const counts = ["one mot","two hai","three ba","four bon","five nam","six sau","seven bay","eight tam","nine chin","ten muoi"];
function quantity(text,re) {
  const word=text.match(re)?.[1];
  return Number(word) || counts.findIndex(pair=>pair.split(" ").includes(word))+1 || null;
}

const rules=[
  ["water","mặt nước hồ bơi",/\b(?:(?:competition|swimming|lap|rooftop) pool|(?:be|ho) boi)\b/,["water_surface","water"]],
  ["lanes","làn bơi",/\b(?:swim(?:ming)? lanes?|lan boi)\b/,["swim_lane","pool_lane"],/(\w+)[ -](?:(?:swimming|swim) )?(?:lanes|lan boi)\b/],
  ["stands","khu ghế khán đài",/\b(?:tiered (?:\w+ )?seat(?:s|ing)|bleachers|grandstand|khan dai)\b/,["bleachers","grandstand","tiered_seating"],/(\w+) (?:bays|sections|khu|khoi)\b/],
  ["glazing","vách kính",/\b(?:behind glass|glass booth|glazed (?:gallery|wall)|vach kinh|buong kinh)\b/,["glass_wall","glass_panel","glazed_partition"]],
  ["gap","nhịp cầu hoặc mặt đường bị đứt",/\b(?:broken (?:\w+[ -]){0,3}(?:freeway|span|bridge|highway)|collapsed bridge|cau (?:bi )?(?:gay|sap)|lanes end in open air)\b/,["broken_span","bridge_gap"]],
  ["rail","đường ray bên dưới",/\b(?:(?:freight|rail|railway) cut|duong ray|railroad tracks)\b/,["rail_track","railway_track","train_track"]],
  ["walkway","lối qua cầu thấp riêng",/\b(?:lower (?:crossing|walkway|footbridge)|offset (?:intact )?walkway|cau bo hanh (?:o )?thap)\b/,["footbridge","pedestrian_bridge"]],
  ["windows","cửa sổ",/\b(?:windows?|cua so)\b/,["window_frame","window"],/(\w+) (?:windows|cua so)\b/],
  ["double","cửa đôi",/\b(?:double doors?|cua doi)\b/,["gym_double_doors","double_door"]],
  ["ramp","đường dốc",/\b(?:ramp|duong doc)\b/,["ramp"]],
  ["tunnel","đường hầm",/\b(?:tunnel|duong ham)\b/,["tunnel","tunnel_entry"]],
  ["bays","vị trí đỗ xe",/\b(?:(?:bus|active|coach) bays|vi tri do xe)\b/,["bus_bay","parking_bay"],/(\w+) (?:active |bus |coach )?bays\b/],
  ["lockers","tủ cá nhân",/\b(?:lockers?|tu ca nhan)\b/,["metal_locker","locker","locker_safe"]],
  ["bench","ghế băng",/\b(?:bench(?:es)?|ghe bang)\b/,["holding_bench","bench","stone_bench"]],
  ["clock","đồng hồ",/\b(?:clock|dong ho)\b/,["wall_clock","clock","station_clock"]],
  ["cabinet","tủ đựng đồ",/\b(?:cabinet|tu dung do)\b/,["cabinet","filing_cabinet"]],
  ["table","bàn",/\b(?:tables?|ban gap)\b/,["table","folding_table","table_rect"]],
  ["scoreboard","bảng hiển thị",/\b(?:scoreboard|destination board|bang diem|bang diem den)\b/,["scoreboard","destination_board"]],
  ["billboard","biển quảng cáo",/\b(?:billboard|bien quang cao)\b/,["billboard"]],
];
const dressing=new Set(["lockers","bench","clock","table","cabinet","scoreboard","billboard"]);
const sceneCues=new Set(["double","gap","rail","walkway"]);
const negated=/\b(?:no|without|not|khong|never|chua)\b/;
const tokens=p=>[p.type,p.item,p.params?.variant];
const has=(p,allowed,id)=>id==="water"?allowed.includes(p.type):tokens(p).some(token=>allowed.includes(token));

const rehearsal=[
  ["access",/\b(?:stretcher|wheelchair|cart|cang|xe lan)\b.{0,65}\b(?:turn|corner|jam|jams|sticks|door|swing|swings|cua|re|ket)\b/,
    "Đo bề rộng thông thủy và bán kính quay với người đi kèm. Kiểm tra cả lúc bị kẹt và lúc đi lọt."],
  ["view",/\b(?:through (?:the )?(?:glass|window)|overlook(?:s|ing)|qua (?:cua so|kinh)|nhin xuong)\b/,
    "Đặt máy ở điểm nhìn của nhân vật và kiểm tra vật cần thấy phía bên kia."],
  ["edge",/\b(?:end in open air|across the gap|broken (?:freeway|bridge)|lower crossing|cau bi gay)\b/,
    "Lấy góc rộng thấy hai mép đường và lối đi thay thế. Đối chiếu hướng nhìn ở lần trở lại."],
  ["rail",/\b(?:freight train|tau hang|doan tau)\b/,
    "Kiểm tra vị trí đoàn tàu trên đường ray trong góc nhìn từ trên cao."],
  ["water",/\b(?:underwater|swims? (?:back|across|to)|swimming lane|duoi nuoc|boi qua)\b/,
    "Kiểm tra mặt nước phủ cả đường di chuyển, điểm xuống nước và chỗ lên bờ."],
  ["traffic",/\b(?:bus bays|active bays|coach turn|turning circle|bai do xe)\b/,
    "Đo đường vào, bán kính quay và lối hành khách giữa các vị trí đỗ."],
];

export function rehearsalNotes(scene,entry) {
  const lines=[{id:"look",text:entry.look},...(scene.lines??[]).filter(l=>!l.dialogue && l.kind!=="dialogue")];
  return rehearsal.flatMap(([kind,re,test])=>{
    const source=lines.find(l=>re.test(fold(l.direction?.visual??l.text??"")));
    return source?[{kind,test,line:source.id,text:source.direction?.visual??source.text}]:[];
  });
}

export function setChecks(scene,entry,world) {
  const title=fold(scene.place), look=fold(entry.look??"");
  const local=[{field:"place",text:scene.place},{field:"look",text:entry.look??""}];
  const action=scene.lines.filter(l=>!l.dialogue && ["narration","action","stage","camera"].includes(l.kind))
    .map(l=>({line:l.id,field:l.kind,text:l.direction?.visual??l.text??""}));
  const checks=[];
  // A room's floor diagonal is an upper bound, not a measurement of a clear route.
  const lengths={ten:10,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
  for (const source of action) {
    const phrase=fold(source.text);
    const span=phrase.match(/\b(\d+(?:\.\d+)?|[a-z]+)[ -](?:meters?|metres?|m|met) (?:of (?:glass|wall)|straight (?:hallway|corridor)|tuong kinh|vach kinh)\b/);
    if (!span || negated.test(phrase)) continue;
    const metres=Number(span[1]) || lengths[span[1]];
    if (!Number.isFinite(metres) || metres<=0) continue;
    const rooms=worldFacts(world)?.rooms;
    const size=world?.outdoor===false && rooms?.length===1 && rooms[0].size;
    const diagonal=size?Math.hypot(size[0],size[1]):null;
    checks.push({id:"linearSpan",label:"chiều dài "+metres+" m",metres,source,action:"variant",
      status:diagonal && diagonal<metres?"short":"verify",diagonal:diagonal?Number(diagonal.toFixed(2)):null});
  }
  for (const [id,label,cue,allowed,count] of rules) {
    const pool=/\b(?:competition pool|swimming pool|ho boi|be boi)\b/.test(title+" "+look);
    const sources=sceneCues.has(id)?[...local,...action]:local;
    const source=sources.find(s=>fold(s.text).split(/[.,;!?]/).some(part=>!negated.test(part) &&
      (cue.test(part) || (id==="lanes" && pool && /\blanes\b/.test(part)))));
    if (!source) continue;
    const required=count ? quantity(look,count) : null;
    const matches=world?.prefabs.filter(p=>has(p,allowed,id) ||
      (world.filmSet && id!=="water" && (p.setFeature===id || p.setFeatures?.includes(id)) && featureGeometry(p)))??[];
    // Dialogue and recollections may refer to another room. Keep indirect cues for rehearsal.
    const indirect=!local.includes(source) || (id==="water" && /\b(overlooking|view of|nhin ra)\b/.test(look));
    const status=indirect?"verify":!world?"unknown":!matches.length?"absent":required>matches.length?"measure":"present";
    checks.push({id,label,required,source,status,action:dressing.has(id)?"refurnish":"variant",
      found:world?matches.map(p=>p.id??p.type):null});
  }
  return checks;
}

export function worldFacts(world) {
  if (!world) return null;
  return {category:world.category,city:world.city?.layout??null,outdoor:world.outdoor,
    ...(world.filmSet ? {filmSet:world.filmSet} : {}),
    rooms:Object.entries(world.rooms??{}).map(([id,r])=>{
      const [min,max]=r.box??[];
      const size=min && max ? [0,2,1].map(i=>Number((max[i]-min[i]).toFixed(2))) : null;
      return {id,size};
    }),prefabs:world.prefabs.length};
}
