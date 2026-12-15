// Phrase suggestions are deliberately separate from looking up a known task ID.
function fold(value) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replaceAll("đ", "d")
    .replace(/[^a-z0-9]+/g, " ").trim();
}

const has = (text, phrase) => (" " + text + " ").includes(" " + fold(phrase) + " ");
// "Chưa đăng ký" describes the requested inventory, e.g. "tìm module chưa đăng ký".
const negation = /(?:^|\s)(?:không|khong|(?:chưa|chua)(?!\s+(?:đăng ký|dang ky)(?=\s|$))|đừng|chớ|tránh|khỏi|do not|don['’]t|without|never|no|not)(?=\s|$)/iu;
const risky = new Set(["decision", "lock", "publish"]);
export const needsDecision = plan => risky.has(plan.mode);

function beforeDecision(clause) {
  const [request, later] = clause.split(/\s+(?:trước khi|truoc khi)\s+/iu, 2);
  if (later && /\b(?:doc|xem|nhan xet|gop y|danh gia)\b/.test(fold(request)) &&
      /^(?:(?:toi|minh) )?(?:duyet|khoa|chot)\b/.test(fold(later))) return request;
  return clause;
}

function positiveClauses(query) {
  // Keep a deferred owner decision with the preceding request even across a comma.
  const joined = query.replace(/\b(a\d+)\.(?=\d+\b)/giu, "$1 ")
    .replace(/,?\s+(?:rồi|roi|sau đó|sau do)\s+(?:tôi|toi|mình|minh)\s+(?:mới|moi)\s+/giu, " trước khi ");
  return joined.split(/[,;.!?\n]+|\s+(?:nhưng|nhung|but|sau đó|sau do|then)\s+/iu).flatMap(raw => {
    // Keep a trailing question particle, but discard a negated list before splitting on "và".
    raw = raw.replace(/(\s(?:không|khong|chưa|chua))\s+(?:nhỉ|nhé|vậy|ạ|nhi|nhe|vay)\s*$/iu, "$1");
    const negative = negation.exec(raw);
    const positive = negative && /\s+\S/.test(raw.slice(negative.index).trim()) ? raw.slice(0, negative.index) : raw;
    return beforeDecision(positive).split(/\s+(?:rồi|roi|tiếp đó|và|va|and)\s+/iu).map(s => s.trim()).filter(Boolean);
  });
}

function detectClause(clause, catalog) {
  const text = fold(clause);
  if (!text) return [];
  const matches = [];
  for (const [id, rule] of Object.entries(catalog.rules)) {
    if (rule.context && !rule.context.some(p => has(text, p))) continue;
    for (const phrase of rule.match) {
      if (phrase === "thay" && /(?:^|\s)thấy(?:\s|$)/u.test(clause)) continue;
      if (has(text, phrase)) matches.push({id, phrase: fold(phrase)});
    }
  }
  // "Xuất video" inside "sản xuất video" is not a second deliverable.
  const specific = matches.filter(m => !matches.some(n => n.phrase !== m.phrase && has(n.phrase, m.phrase)));
  const ids = [...new Set(specific.map(m => m.id))];
  // Resolve questions about existing decisions through the read-only story record.
  if (/\bchua$/.test(text) && (ids.includes("story.approve") || ids.includes("story.lock") ||
      /\b(?:da khoa|co ban khoa|(?:outline|de cuong|kich ban|cau chuyen|tap|e\d{3})\b.*\b(?:duyet|khoa))\b/.test(text)))
    return ["story.resume"];
  if (/\bdung e\d{3}\b/.test(text) && !ids.includes("production.build")) ids.push("production.build");
  if (ids.includes("ops.metadata") && has(text, "chuẩn bị đăng") && ids.every(id => id.startsWith("ops.")))
    return ["ops.metadata"];
  if (ids.some(id => needsDecision(catalog.plans.get(id)))) return ids;
  // A feature named inside an impact question is the subject of the review.
  if (ids.includes("ops.impact")) return ["ops.impact"];
  if (ids.includes("story.feasibility")) return ["story.feasibility"];
  if (ids.includes("story.review") && !ids.includes("story.revise")) return ["story.review"];
  if (ids.includes("story.create") && ids.includes("story.write")) return ["story.write"];
  if (ids.includes("production.preview")) return ["production.preview"];
  if (ids.includes("render.patch")) return ["render.patch"];
  if (ids.includes("story.revise") && has(text, "viết lại")) return ["story.revise"];
  return ids;
}

export function suggest(input, catalog) {
  if (typeof input !== "string" || !input.trim()) return {status: "unknown", candidates: []};
  const query = input.trim().normalize("NFC").toLowerCase();
  if (catalog.plans.has(query)) return {status: "matched", ids: [query]};
  if (/^[a-z0-9-]+\.[a-z0-9-]+$/.test(query)) return {status: "unknown", candidates: []};

  // A short reply inherits its subject from the conversation, never from the latest file alone.
  if (/^(?:tôi\s+)?duyệt[.!]*$/iu.test(query))
    return {status: "ambiguous", candidates: ["story.approve", "story.lock"]};

  const clauses = positiveClauses(query);
  const normalized = fold(clauses.join(" "));
  if (has(normalized, "h2")) {
    if (/\b(?:moi|new|tao|viet|h3)\b/.test(normalized))
      return {status: "unsupported", reason: "H2 chỉ dành cho bảo trì tập đã hoàn thành.", candidates: []};
    if (/\b(?:sua|bao tri|fix|maintain|maintenance)\b/.test(normalized) || /(?:^|\s)vá\s/iu.test(query))
      return {status: "matched", ids: ["h2.maintain"]};
    return {status: "ambiguous", candidates: ["h2.maintain"]};
  }
  if (/\b(?:shorts?|trailer|9 16)\b/.test(normalized))
    return {status: "unsupported", reason: "Tập H3 chỉ xuất 16:9. Kiểm tra lại loại yêu cầu.", candidates: []};

  const groups = clauses.map(s => detectClause(s, catalog)).filter(ids => ids.length);
  const ids = [...new Set(groups.flat())];
  if (!ids.length && /\bdung lai canh\b/.test(normalized))
    return {status: "ambiguous", candidates: ["production.preview", "render.patch"]};
  if (!ids.length) return {status: "unknown", candidates: []};
  // Inferred approval, locking or publication is always a candidate, never an instruction.
  if (groups.some(group => group.length > 1))
    return {status: "ambiguous", candidates: ids};
  if (ids.some(id => needsDecision(catalog.plans.get(id)))) return {status: "review", ids};
  return {status: ids.length === 1 ? "matched" : "multiple", ids};
}
