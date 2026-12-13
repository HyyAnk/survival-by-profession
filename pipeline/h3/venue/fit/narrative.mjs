// Narrow bilingual cues. Do not infer exact dimensions from adjectives such as "huge".
const fold = text => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replaceAll("đ","d");
const ordinal = String.raw`(\d+|mot|hai|ba|bon|nam|sau|first|second|third|fourth|fifth|sixth|one|two|three|four|five|six)`;
function number(word) {
  for (const names of ["mot hai ba bon nam sau", "one two three four five six", "first second third fourth fifth sixth"]) {
    const index = names.split(" ").indexOf(word);
    if (index >= 0) return index + 1;
  }
  return Number(word);
}
const levelAt = new RegExp("\\b(?:tang|level|floor) (?:thu )?"+ordinal+"\\b|\\b"+ordinal+"(?:st|nd|rd|th)? (?:floor|level)\\b");
const storeys = new RegExp("\\b"+ordinal+"[ -](?:storeys?|stories|story|tang(?! (?:ham|tret)\\b)|floors?|levels?)\\b");
const flags = {
  atrium:/\b(?:atrium|thong tang|multi[ -](?:storey|story|level) (?:lobby|hall)|double[ -]height lobby)\b/,
  glazedGallery:/\b(?:(?:glass|glazed)[ -](?:galler(?:y|ies)|corridors?|walkways?)|hanh lang (?:bang )?kinh)\b/,
  visibleStairs:/\b(?:(?:visible|central|grand|lobby|open) stairs?|(?:stairs?|staircase|cau thang).{0,32}(?:lobby|hall|sanh|nhin thay)|sanh.{0,28}cau thang)\b/,
  hiddenBasement:/\b(?:(?:secret|hidden|concealed) (?:basement|cellar)|(?:tang )?ham (?:bi mat|an))\b/,
  rooftopPool:/\b(?:(?:rooftop|roof)[ -](?:swimming )?pool|pool (?:on|at) the roof|(?:ho|be) boi (?:tren )?(?:san thuong|mai))\b/,
  interchange:/\b(?:interchange|transfer hub|multi[ -]level (?:train |rail(?:way)? )?station|nha ga (?:co )?nhieu tang|ga trung chuyen)\b/,
  clearSpan:/\b(?:column[ -]free|clear[ -]span|khong (?:co )?cot|no columns)\b/,
  continuous:/\b(?:one take|continuous shot|single shot|cu may lien tuc|khong cat canh)\b/,
  revisit:/\b(?:return(?:s|ed)? to|revisit|quay lai|tro lai)\b/,
};
const camera = {
  wide:/\b(?:wide shot|wide angle|frames? the whole|goc toan|toan canh)\b/,
  track:/\b(?:tracking shot|camera follows|bam theo|may quay theo)\b/,
  orbit:/\b(?:orbit|camera circles?|quay vong quanh|may quay di vong)\b/,
  high:/\b(?:high angle|overhead shot|nhin tu tren xuong)\b/,
  reverse:/\b(?:reverse shot|goc nguoc)\b/,
};
const measurements = /(\d+(?:\.\d+)?)\s*m?\s*[x×]\s*(\d+(?:\.\d+)?)(?:\s*m?\s*[x×]\s*(\d+(?:\.\d+)?))?\s*(?:m\b|metres?|meters?|met\b)/;
const negative = /\b(?:no|never|not|without|cannot|can't|doesn't|don't|khong|chang)\b/;
function extractClause(text, add, unknown, lobby) {
  const t = fold(text).replace(/(\d),(\d)/g,"$1.$2");
  const priority = /\b(?:optional|freely|tuy y|tuy chon)\b/.test(t) ? "free" :
    /\b(?:prefer(?:red|ably)?|ideally|uu tien|neu co the)\b/.test(t) ? "preferred" : "required";
  const emit = (kind, value) => add({kind,value,priority});
  if (/chưa/iu.test(text) || negative.test(t.replace(/\b(?:khong (?:co )?cot|no columns|khong cat canh)\b/g,""))) {
    if (Object.values(flags).some(re=>re.test(t)) || /\b(?:model|mo hinh|stairs?|cau thang)\b/.test(t))
      unknown("negatedClause", priority);
    return;
  }
  for (const [kind, re] of Object.entries(flags)) if (re.test(t)) emit(kind,true);
  for (const [value, re] of Object.entries(camera)) if (re.test(t)) emit("camera",value);
  if (/\b(?:lobby|foyer|sanh)\b/.test(t)) emit("room","lobby");
  const storey = t.match(storeys);
  if (storey) emit(flags.atrium.test(t) ? "span" : "floors",number(storey[1]));
  else if (/\b(?:nhieu tang|multi[ -](?:level|story|storey))\b/.test(t)) emit("floors",2);
  if (/\b(?:(?:dai )?sanh (?:to|lon|rong)|dai sanh|(?:large|grand|huge) (?:lobby|hall))\b/.test(t))
    unknown("roomSize",priority);
  const level = t.replace(/\b(?:ground floor|tang (?:mot|1|tret)|first floor)\b/,"").match(levelAt);
  const height = t.match(/(?:clear height|headroom|thong thuy|tran cao)\s*(\d+(?:\.\d+)?)\s*m\b/);
  if (height) emit("clearHeight",Number(height[1]));
  const crowd = t.match(/\b(\d+) (?:people|passengers|nguoi|hanh khach)\b/);
  if (crowd) emit("crowd",Number(crowd[1]));
  if (/\b(?:sees?|spots?|saw|looks? up|nhin|thay|quan sat)\b/.test(t)) {
    if (level && (lobby || /\b(?:lobby|ground floor|sanh|tang tret|tang 1|tang mot|first floor)\b/.test(t))) {
      emit("sightline",{from:1,to:number(level[1] ?? level[2])});
    } else if (flags.glazedGallery.test(t)) unknown("sightline",priority);
  }
  if (/\b(?:runs?|chay)\b/.test(t)) emit("action","run");
  if (/\b(?:climbs?|up the stairs?|len cau thang|len thang)\b/.test(t)) emit("action","climb");
  const dims = t.match(measurements);
  const display = /\b(?:model|mo hinh|exhibition display)\b/.test(t);
  if (display) emit("prop","display");
  if (dims && (display || /\b(?:hall|room|lobby|sanh|phong)\b/.test(t))) {
    const [,w,d,h] = dims;
    emit(display ? "display" : "roomSize",{width:Number(w),depth:Number(d),...(h?{height:Number(h)}:{})});
  } else if (display) unknown("display",priority);
  const gap = t.match(/(?:clearance|clear route|loi di|khoang trong|chua)(?: (?:rong|at least|toi thieu))?\s*(\d+(?:\.\d+)?)\s*m\b|(\d+(?:\.\d+)?)\s*m\s*(?:clearance|clear route|aisle|xung quanh|all around)/);
  if (gap) emit("clearance",Number(gap[1] ?? gap[2]));
}

export function parseNarrative(text, add, unknown) {
  let lobby=false;
  for (const clause of text.split(/[;|·!?\n]|\.(?=\s|$)|,\s+(?=\D)|\s+(?:but|nhưng)\s+/iu)) {
    if (!clause.trim()) continue;
    extractClause(clause,add,unknown,lobby);
    lobby = /\b(?:lobby|sanh|ground floor|tang tret)\b/.test(fold(clause)) && !negative.test(fold(clause));
  }
}
