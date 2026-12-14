import fs from "node:fs";
import path from "node:path";
import {ROOT} from "../../lib/common.mjs";
import {loadAtlas} from "../../lib/atlas-sites.mjs";
import {VERBS, VEHICLE_MODELS} from "../compile/lexicon.mjs";
import {demoEvidence, compilerCode, compilerUses, readSource} from "./evidence.mjs";
import {hash} from "./packet.mjs";

// Literal JSON for static discovery. Group, ID, module, compiler marker, keywords, label, idea, limit.
const features = [
  ["World", "city-anchor", "city.js", "resolveCityAnchor", "city districts roads", "Thành phố và đường đi", "Một đường vòng buộc nhân vật chọn giữa đúng hẹn và giữ lời hứa.", "Đối chiếu địa điểm, đường và thời gian di chuyển trên Atlas."],
  ["Buildings", "venue", "venue-runtime.js", "prepareVenue", "rooms portals layout", "Tòa nhà, phòng và tầm nhìn", "Để hai người nhìn thấy nhau qua tầng thông nhưng không thể đến gần.", "Đo tầm nhìn và diễn tập lối đi ở đúng địa điểm."],
  ["Characters", "wardrobe", "wardrobe.js", "wardrobeForPerson", "appearance costume", "Trang phục và nhận dạng", "Chiếc áo đổi chủ khiến một người được nhận nhầm từ xa.", "Kiểm tra mẫu, người mặc và thời điểm thay đồ qua các cảnh."],
  ["Characters", "visemes", "visemes.js", "timeDialogue", "speech face acting", "Khẩu hình và nét mặt", "Người đứng sau kính chỉ mấp máy một cái tên.", "Kiểm tra cận mặt và âm tiết. Khẩu hình theo thoại chưa chứng minh diễn xuất im lặng."],
  ["Animation", "motion", "motion.js", "VERBS", "walk run posture traversal", "Di chuyển, dáng đi và chạy", "Nhịp bước chậm dần làm lộ chấn thương trước khi nhân vật thú nhận.", "Thử đúng động tác, vật cản và thời gian của câu kể."],
  ["Animation", "swim", "swim-fx.js", "swimSegments", "water", "Bơi và xuống nước", "Cho nhân vật bỏ lại món đồ nặng để đủ sức bơi về.", "Kiểm tra mép nước, đường bơi và thao tác thả vật riêng."],
  ["Props", "props", "items.js", "compileSceneProps", "items carry", "Đạo cụ và cầm nắm", "Một chiếc chìa khóa đổi tay cho biết ai đã đổi phe.", "Kiểm tra mẫu đồ, tay cầm, lần chuyển và người giữ sau đó."],
  ["Survival", "survival", "item-keys.js", "compileSurvival", "drink food bandage", "Sinh tồn, ăn uống và băng bó", "Ai nhận ngụm nước cuối cùng sẽ cho thấy nhóm còn tin ai.", "Kiểm tra động tác, vật tư tiêu hao và trạng thái ở cảnh tiếp."],
  ["Vehicles", "vehicles", "motion-vehicle.js", "compileSceneVehicles", "drive park", "Xe cộ và phương tiện", "Ghế trống cuối cùng biến cuộc sơ tán thành một lựa chọn.", "Kiểm tra loại xe, số chỗ, đường chạy và việc lên xuống."],
  ["Environment", "disaster", "city-disaster.js", "set.disaster", "decay blackout", "Mất điện và xuống cấp", "Tín hiệu quen thuộc biến mất khi cả khu phố tắt điện.", "Kiểm tra vùng ảnh hưởng, thời điểm và nguồn sáng còn hoạt động."],
  ["Environment", "sky", "sky.js", null, "weather lighting", "Bầu trời, thời tiết và ánh sáng", "Một vệt sáng sớm làm lộ dấu chân mà đêm qua không ai thấy.", "Thử điều khiển ánh sáng theo cảnh và kiểm tra dấu chân riêng."],
  ["Camera", "shots", "cine.js", "directSequence", "composition cuts", "Máy quay, góc nhìn và điểm cắt", "Chỉ cho khán giả thấy bàn tay trống khi người kia đã đi xa.", "Kiểm tra khung hình và vật che ở đúng khoảnh khắc."],
  ["Audio", "dialogue", "speech.js", "timeDialogue", "voice timing", "Lời thoại và giọng nói", "Một câu trả lời đến quá trễ khiến lời nói dối lộ ra.", "Nghe bản thu, kiểm tra người nói và khoảng ngừng."],
  ["Audio", "music", "pipeline/h3/audio-score.mjs", "planSceneMusicCues", "score cues", "Âm nhạc và nhịp kể", "Ngắt giai điệu quen thuộc ngay khi người nghe nhận ra tín hiệu.", "Nghe lại điểm vào ra và độ rõ của lời thoại."],
  ["Audio", "ambience", "pipeline/h3/audio-score.mjs", "resolveStageAmbience", "sound", "Âm thanh môi trường và tiếng động", "Tiếng máy vốn chạy đều bỗng ngừng, báo cho người thợ biết có chuyện.", "Kiểm tra đúng nguồn âm và khả năng thay đổi theo thời điểm."]
];
const json = file => JSON.parse(fs.readFileSync(file, "utf8"));
const normalize = value => value.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replaceAll("đ","d")
  .replace(/\s+/g," ").trim();

export const clips = v => [v.move,v.full,v.traversal,v.posture,v.survival,...(v.upper??[])]
  .filter(x=>typeof x==="string");
export function capabilities(query="") {
  const proof = demoEvidence(ROOT), compiler = "pipeline/h3/compile-scene.mjs";
  const code = readSource(path.join(ROOT,compiler));
  const calls = compilerCode(code);
  const term = normalize(query);
  const entries = features.map(row=>{
    const [group,id,module,symbol,keywords,label,idea,limit] = row;
    const file = module.includes("/") ? module : "channel/h3/engine/"+module;
    const source = readSource(path.join(ROOT,file));
    const wired = compilerUses(calls,symbol);
    const writing = [label,idea,limit].every(v=>typeof v==="string" && v.trim()) ? {label,idea,limit} : null;
    return {group,id,keywords,writing,revision:hash(JSON.stringify([row,hash(source)])),
      engine:source ? file : null,compiler:wired ? {file:compiler,symbol} : null,
      build:source && wired && proof.verified?.[id]===true ? proof.source : null};
  });
  const result = entries.filter(e=>normalize([e.group,e.id,e.keywords,e.writing?.label].join(" ")).includes(term));
  const matches = [];
  if (term) {
    const atlas = loadAtlas();
    const add = (kind,values) => {
      for (const value of values) if (typeof value==="string" && normalize(value).includes(term))
        matches.push({kind,value});
    };
    add("site",[...atlas.cities,...atlas.landmarks,...(atlas.reserves??[])].map(s=>[s.id,s.name].join(" ")));
    add("item",json(path.join(ROOT,"channel/atlas/kit/items.json")).models.flatMap(m=>
      [m.id,...Object.keys(m.variants??{}).map(v=>m.id+"."+v)]));
    add("compiler cue",new Set(VERBS.flatMap(clips)));
    add("vehicle cue",new Set(VEHICLE_MODELS.map(m=>[m.id,m.variant].filter(Boolean).join("."))));
  }
  return {entries:result,proof,matches,compilerRevision:code ? hash(code) : null};
}
