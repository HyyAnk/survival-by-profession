import {readFileSync} from "node:fs";
import path from "node:path";
import {isDeepStrictEqual} from "node:util";
import {capabilityRows} from "../registry/discovery/features.mjs";
import {readBrief} from "./sources.mjs";
import {fingerprint,regression} from "./regression.mjs";

export function compareBridge(rows,catalog,brief) {
  const issues = [], warnings = [];
  const byId = new Map(catalog.entries.map(item=>[item.id,item]));
  const received = new Map(brief.entries.map(item=>[item.id,item]));
  if (!rows.length || brief.source!=="live" || !catalog.compilerRevision || !brief.compilerAvailable ||
      !isDeepStrictEqual(catalog.proof,brief.proof))
    issues.push("Nguồn compiler hoặc bằng chứng demo không khớp giữa V và S.");
  if ([byId.size,received.size,catalog.entries.length,brief.entries.length].some(n=>n!==rows.length))
    issues.push("Số năng lực khác nhau hoặc ID bị trùng.");
  const levels = {engine:0,compiler:0,demo:0};
  for (const [,id,,marker,,label,idea,limit] of rows) {
    const entry = byId.get(id), card = received.get(id);
    if (!entry?.engine || !card) {
      issues.push(id+" · thiếu nguồn hoặc hướng dẫn ở S");
      continue;
    }
    if ((entry.compiler?.symbol ?? null)!==marker) issues.push(id+" · điểm nối compiler khác khai báo");
    const evidence = id==="wardrobe" ? catalog.proof?.wardrobe : catalog.proof;
    const measured = evidence?.verified?.[id]===true && !!entry.compiler && !!evidence?.source;
    const level = measured ? "demo" : entry.compiler ? "compiler" : "engine";
    levels[level]++;
    if (entry.build!==(measured ? evidence.source : null) || card.level!==level)
      issues.push(id+" · mức bằng chứng không khớp");
    if (card.label!==label || card.idea!==idea || card.limit!==limit ||
        !isDeepStrictEqual(entry.writing,{label,idea,limit})) issues.push(id+" · hướng dẫn kể chuyện bị lệch");
  }
  if (catalog.proof?.reason && catalog.proof.source)
    warnings.push("Demo hiện có không khớp. Không dùng làm bằng chứng dựng.");
  return {summary:rows.length+" năng lực · "+levels.demo+" có số liệu demo, "+levels.compiler+
    " có dấu hiệu compiler, "+levels.engine+" chỉ có nguồn",issues,warnings,data:{levels}};
}

async function inspectBridge(roots) {
  const file = path.join(roots.video,"pipeline/h3/bridge/capabilities.mjs");
  const rows = capabilityRows(readFileSync(file,"utf8"));
  const {capabilities} = await import("../../pipeline/h3/bridge/capabilities.mjs");
  return compareBridge(rows,capabilities(),readBrief(roots));
}

export function compatibilityPlan(roots,checks,getRegistry) {
  let initial;
  const ready = ()=>checks.every(c=>c.status==="ok" || c.status==="warning");
  return {
    start:["compatibility.sources","Kiểm tra danh mục và quyền đọc cả hai kho.",()=>{
      if (!ready()) return;
      initial = fingerprint(roots,getRegistry());
      return {summary:"Đã ghi nhận dấu kiểm nguồn V và S trong bộ nhớ",data:initial};
    }],
    finish:[
      ["compatibility.h3","Kiểm tra catalog, brief và dấu hiệu compiler theo A8.4.",
        ()=>ready() && inspectBridge(roots)],
      ["compatibility.tests","Chạy node --test <tệp> ở kho tương ứng để xem lỗi chi tiết.",
        ()=>ready() && regression(roots)],
      ["compatibility.stable","Đối chiếu thay đổi phát sinh và chạy lại --compatibility.",()=>{
        if (!initial) return;
        const latest = fingerprint(roots,getRegistry());
        const changed = Object.keys(initial).filter(repo=>initial[repo]!==latest[repo]);
        return {summary:changed.length ? "Nguồn đã thay đổi trong lúc kiểm tra" : "Nguồn kiểm tra ổn định",
          issues:changed.map(repo=>repo+" · kết quả không còn đại diện cho nguồn hiện tại"),data:{changed}};
      }],
    ],
  };
}

export function gateResult(checks,strict) {
  const blocked = checks.filter(c=>c.status==="error" || c.status==="skipped").map(c=>c.id);
  const warnings = checks.filter(c=>c.status==="warning").map(c=>c.id);
  const exitCode = blocked.length ? 1 : strict && warnings.length ? 2 : 0;
  return {decision:exitCode===1 ? "blocked" : exitCode===2 ? "review" : "passed",exitCode,blocked,warnings};
}
