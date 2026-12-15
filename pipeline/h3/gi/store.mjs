import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const canonical = value => JSON.stringify(value, (_, v) =>
  v && typeof v === "object" && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
export const hash = value => digest(canonical(value));

export function readEntry(file, key, version, field, valid) {
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return { status: "miss" };
    throw error;
  }
  try {
    const entry = JSON.parse(text);
    if (entry?.version === version && entry.key === key && valid(entry[field]) &&
        entry.checksum === hash([key, entry[field]])) return { status: "hit", value: entry[field] };
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }
  return { status: "repaired" };
}

// Immutable content addresses, no shared "latest" pointer. Concurrent producers
// may duplicate a cold calculation but only publish complete equivalent files.
export function publish(file, key, version, field, value) {
  const tmp = file + "." + randomUUID() + ".tmp";
  fs.mkdirSync(path.dirname(file), { recursive: true });
  try {
    fs.writeFileSync(tmp, JSON.stringify({ version, key, [field]: value, checksum: hash([key, value]) }), { flag: "wx" });
    try {
      fs.renameSync(tmp, file);
    } catch (error) {
      // Windows may deny replacement while a concurrent reader has the
      // winning file open. Only accept an identical, checksummed result.
      if (!["EPERM", "EACCES", "EEXIST"].includes(error.code)) throw error;
      const winner = readEntry(file, key, version, field, () => true);
      if (winner.status !== "hit" || hash(winner.value) !== hash(value)) throw error;
    }
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}
