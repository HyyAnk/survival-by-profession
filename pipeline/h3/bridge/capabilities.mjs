import fs from "node:fs";
import path from "node:path";
import {ROOT} from "../../lib/common.mjs";
import {loadAtlas} from "../../lib/atlas-sites.mjs";
import {VERBS, VEHICLE_MODELS} from "../compile/lexicon.mjs";
import {demoEvidence, compilerCode, compilerUses, readSource} from "./evidence.mjs";
import {wardrobeEvidence} from "./wardrobe-evidence.mjs";
import {hash} from "./packet.mjs";

// Literal JSON for static discovery. Group, ID, module, compiler marker, keywords, label, idea, limit.
const features = [
  ["World", "city-anchor", "city.js", "resolveCityAnchor", "city districts roads", "Thành phố và đường đi", "Một đường vòng buộc nhân vật chọn giữa đúng hẹn và giữ lời hứa.", "Đối chiếu địa điểm, đường và thời gian di chuyển trên Atlas."],
  ["Buildings", "venue", "venue-runtime.js", "prepareVenue", "rooms portals layout", "Tòa nhà, phòng và tầm nhìn", "Để hai người nhìn thấy nhau qua tầng thông nhưng không thể đến gần.", "Đo tầm nhìn và diễn tập lối đi ở đúng địa điểm."],
  ["Characters", "wardrobe", "wardrobe.js", "planHatMotion", "appearance costume WP1 WP2 WP3 WP4 WP5 kiểm tra liên tục diễn tiến trang phục phụ kiện mũ nghề nghiệp tháo mũ rơi mũ đầu bếp mũ phi công mũ cảnh sát mũ cứu hỏa tóc", "Trang phục và nhận dạng", "Người đầu bếp dùng tay trống tháo mũ. Khi quay lại bếp, chiếc mũ vẫn nằm trên sàn.", "S3 có thể dựng động tác tháo mũ, mũ rơi hoặc bỏ phụ kiện qua điểm cắt. Ghi rõ người đội và món cần giữ trong CAST. Giữ mũ bảo hộ khi chưa rõ tình huống. Kiểm tra tay, thời gian, chỗ đáp và cảnh quay lại. Mốc 45 giây chỉ nhắc duyệt mũ nhận diện."],
  ["Characters", "visemes", "visemes.js", "timeDialogue", "speech face acting", "Khẩu hình và nét mặt", "Người đứng sau kính chỉ mấp máy một cái tên.", "Kiểm tra cận mặt và âm tiết. Khẩu hình theo thoại chưa chứng minh diễn xuất im lặng."],
  ["Characters", "hands", "hand-performance.js", "stageHandModel", "bàn tay người tay zombie cầm nắm bấm nút ngón trỏ ngón cái móc ngón út đan ngón tì tay trên đùi ghế giữ cổ tay đặt tay lên vai mở chai viết ký", "Bàn tay và tiếp xúc", "Cô đặt tay lên vai bạn rồi buông khi anh bước đi.", "Cảnh mới dùng tay người và đổi mẫu khi biến thành zombie. Bấm nút mặc định bằng ngón trỏ, chỉ dùng ngón cái khi nêu rõ. Đan ngón, giữ cổ tay và đặt tay lên vai cần dàn cảnh riêng. Kiểm tra lúc chạm và rời trên hình."],
  ["Characters", "performance", "face-performance.js", "directPerformance", "Character Performance Persistent State Đợt 11 diễn xuất xuyên cảnh trạng thái nhân vật", "Diễn xuất và trạng thái xuyên cảnh", "Sau khi nhận bộ đàm, June vẫn lo lắng cho tới khi nghe giọng quen.", "Dùng performance cho người diễn, reaction cho người đáp. Chỉ giữ nét mặt khi có persist. Kiểm tra tay, khoảnh khắc phản ứng và cảnh kế tiếp."],
  ["Characters", "crowd", "crowd-flow.js", "directCrowds", "Crowd Behavior Environment Interaction Đợt 12 đám đông xếp hàng qua cửa phản ứng nhóm", "Đám đông và lối đi", "Giữa sân chờ, chỉ bốn người quay lại khi nghe tiếng gọi.", "Chỉ định đúng nhóm CAST và số người. Kiểm tra số người quay lại, thời gian mở cửa, lối đi và số người qua cửa trên bản dựng."],
  ["Animation", "motion", "motion.js", "VERBS", "walk run posture traversal spatial planning đường đi trong cảnh Đợt 9 Z13 zombie quay đầu nghe động Z14 đổi hướng theo tiếng động nguồn âm Z15 tìm kiếm mất dấu nghe ngóng nhìn quanh Z16 đường vòng qua cửa mở phòng bên vật cản Z17 chờ cửa mở cửa đóng Z18 cào cửa móng tay Z19 tiếng cào thu hút đám đông Z20 vai riêng nghe tiếng cào bên cửa", "Di chuyển, dáng đi và chạy", "Nhịp bước chậm dần làm lộ chấn thương trước khi nhân vật thú nhận.", "Dùng spatial.mark hoặc spatial.to để đến mốc hoặc gặp người trên tầng trệt. Thử đúng vật cản và thời lượng của nhịp. Z13 cho zombie quay đầu trước khi đuổi. Z14 cho zombie rảnh tiến tới vị trí phát tiếng khi cảnh có nguồn âm. Z15 cho zombie dừng nghe và nhìn quanh tại chỗ khoảng bốn giây. Tiếng mới có thể cắt ngang. Z16 cho zombie vòng qua vật cản và cửa đang mở trên cùng tầng để tới nguồn âm gần. Z17 cho zombie chờ trước cửa khoảng bốn giây và đi tiếp nếu cửa mở kịp. Cảnh cần có lịch mở cửa. Z18 cho zombie vai riêng cào cửa đặc trong tầm tay khi chờ khoảng hai giây. Z19 tự phối tiếng cào. Khi đặt motion.scratchRadius theo mét, zombie trong nhóm có thể nghe và tiến đến cửa. Z20 cho zombie vai riêng đang rảnh nghe cùng tiếng cào rồi dừng bên khung cửa. Dùng motion.hearScratches: false để một vai bỏ qua tiếng cào. Lời kể chưa tự đặt nguồn."],
  ["Animation", "swim", "swim-fx.js", "swimSegments", "water", "Bơi và xuống nước", "Cho nhân vật bỏ lại món đồ nặng để đủ sức bơi về.", "Kiểm tra mép nước, đường bơi và thao tác thả vật riêng."],
  ["Props", "props", "items.js", "compileSceneProps", "items carry trao đạo cụ đổi tay spatial interaction Đợt 9", "Đạo cụ và cầm nắm", "Một chiếc chìa khóa đổi tay cho biết ai đã đổi phe.", "S5 spatial dùng ID riêng và hai tay để trao đồ cầm một tay trong cảnh. Kiểm tra đường đi, tay còn trống, thời điểm trao và người giữ sau đó."],
  ["Survival", "survival", "item-keys.js", "compileSurvival", "drink food bandage", "Sinh tồn, ăn uống và băng bó", "Ai nhận ngụm nước cuối cùng sẽ cho thấy nhóm còn tin ai.", "Kiểm tra động tác, vật tư tiêu hao và trạng thái ở cảnh tiếp."],
  ["Vehicles", "vehicles", "motion-vehicle.js", "compileSceneVehicles", "drive park", "Xe cộ và phương tiện", "Ghế trống cuối cùng biến cuộc sơ tán thành một lựa chọn.", "Kiểm tra loại xe, số chỗ, đường chạy và việc lên xuống."],
  ["Environment", "disaster", "city-disaster.js", "set.disaster", "decay blackout", "Mất điện và xuống cấp", "Tín hiệu quen thuộc biến mất khi cả khu phố tắt điện.", "Kiểm tra vùng ảnh hưởng, thời điểm và nguồn sáng còn hoạt động."],
  ["Environment", "sky", "sky.js", null, "weather lighting", "Bầu trời, thời tiết và ánh sáng", "Một vệt sáng sớm làm lộ dấu chân mà đêm qua không ai thấy.", "Thử điều khiển ánh sáng theo cảnh và kiểm tra dấu chân riêng."],
  ["Camera", "shots", "cine.js", "directSequence", "composition cuts Cinematic Camera V3 Đợt 10 góc máy trao đồ cận tay phản ứng", "Máy quay, góc nhìn và điểm cắt", "Chỉ cho khán giả thấy bàn tay trống khi người kia đã đi xa.", "S5 camera chọn giữ góc, theo bước đi, phản ứng hoặc cận tay khi trao đồ. Cần xem bản dựng để kiểm tra vật che, mép hình và nhịp cắt."],
  ["Camera", "film-qa", "pipeline/h3/compile/film-qa.mjs", "auditFilm", "Automated Film QA Đợt 13 kiểm tra chất lượng phim", "Kiểm tra tầm nhìn và bản dựng", "Khán giả cần thấy đủ bốn người quay lại để hiểu ai nhận ra giọng nói.", "Đọc filmQA theo dòng. Tầm nhìn được ước tính từ mô phỏng. Xem lại cảnh tối và nghe bản phối ở mốc mà báo cáo MP4 đánh dấu."],
  ["Audio", "dialogue", "speech.js", "timeDialogue", "voice timing lời kể ngôi thứ ba nhịp hành động không lời AI Director Đợt 8", "Lời thoại và giọng nói", "Một câu trả lời đến quá trễ khiến lời nói dối lộ ra.", "S5 nhận beats để diễn trong lời kể hoặc thêm thời gian không lời. Đối chiếu giọng riêng, khẩu hình, phản ứng và chi tiết còn thiếu trong cảnh thực tế."],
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
  const wardrobe = wardrobeEvidence(ROOT);
  if (wardrobe) {
    proof.verified = {...proof.verified,...wardrobe.verified};
    proof.wardrobe = wardrobe;
  }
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
      build:source && wired && proof.verified?.[id]===true ? (id==="wardrobe" ? wardrobe.source : proof.source) : null};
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
