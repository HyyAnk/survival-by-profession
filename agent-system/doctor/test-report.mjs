import path from "node:path";

// The parent accepts only counts per test file. Do not forward logs, fixture data or stack traces.
export default async function* report(events) {
  const files = new Map();
  for await (const {type,data} of events) {
    if (type!=="test:pass" && type!=="test:fail") continue;
    const {file,line} = data;
    const counts = files.get(file) ?? {passed:0,failed:0,skipped:0};
    if (data.skip || data.todo) counts.skipped++;
    else if (type==="test:fail") counts.failed++;
    else if (line>0 && path.resolve(data.name)!==file) counts.passed++;
    files.set(file,counts);
  }
  yield JSON.stringify([...files]);
}
