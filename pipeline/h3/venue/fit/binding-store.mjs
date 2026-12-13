import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {createHash, randomUUID} from "node:crypto";
import {ROOT} from "../../../lib/common.mjs";

export const digest=value=>createHash("sha256").update(JSON.stringify(value)).digest("hex");

function localPath(directory) {
  if (typeof directory!=="string" || !directory.trim()) throw new TypeError("Specify a binding directory");
  const target=path.resolve(directory);
  const roots=[path.join(ROOT,"scratchpad"),os.tmpdir()];
  const base=roots.find(r=>{
    const rel=path.relative(r,target);
    return rel && !rel.startsWith("..") && !path.isAbsolute(rel);
  });
  if (!base) throw new Error("Use a dedicated local subdirectory of scratchpad or OS temp");
  // Never follow workspace junctions into production or shared storage.
  for (let dir=target;;dir=path.dirname(dir)) {
    if (fs.existsSync(dir) && fs.lstatSync(dir).isSymbolicLink()) throw new Error("Linked binding directory");
    if (path.relative(base,dir)==="") break;
  }
  return path.join(target,"venue-bindings.json");
}

export function readBindings(directory) {
  const file=localPath(directory);
  if (!fs.existsSync(file)) return {version:1,sites:[],episodes:[]};
  if (!fs.lstatSync(file).isFile()) throw new Error("Invalid bindings file");
  const {sha256,data}=JSON.parse(fs.readFileSync(file,"utf8"));
  if (data?.version!==1 || !Array.isArray(data.sites) || !Array.isArray(data.episodes) || digest(data)!==sha256)
    throw new Error("Damaged venue binding registry");
  return data;
}

// A directory lock covers the entire read/rehearse/write transaction. Never steal a stale lock.
export function updateBindings(directory,update) {
  const file=localPath(directory), lock=file+".lock", pending=file+"."+randomUUID()+".tmp";
  fs.mkdirSync(path.dirname(file),{recursive:true});
  try { fs.mkdirSync(lock); } catch(error) {
    if (error.code==="EEXIST") throw new Error("Binding writer busy. Check the lock before retrying.");
    throw error;
  }
  try {
    const data=readBindings(directory);
    const result=update(data);
    if (!result.replayed) {
      const fd=fs.openSync(pending,"wx");
      try {
        fs.writeFileSync(fd,JSON.stringify({sha256:digest(data),data})+"\n");
        fs.fsyncSync(fd);
      } finally { fs.closeSync(fd); }
      fs.renameSync(pending,file);
    }
    return result;
  } finally {
    try { fs.rmSync(pending,{force:true}); } finally { fs.rmdirSync(lock); }
  }
}
