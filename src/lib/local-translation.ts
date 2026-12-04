import "server-only";
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createInterface } from "node:readline";
import path from "node:path";

type Job = {
  resolve: (text: string[]) => void;
  reject: (error: Error) => void;
};
const jobs = new Map<number, Job>();
let sequence = 0;
let worker: ChildProcessWithoutNullStreams | null = null;
function engine() {
  if (worker) return worker;
  const proc = spawn(
    path.resolve(
      ".tools/translator/venv",
      process.platform === "win32" ? "Scripts/python.exe" : "bin/python",
    ),
    ["-X", "utf8", "-u", "scripts/local/translate.py"],
    { windowsHide: true, stdio: "pipe" },
  );
  worker = proc;
  proc.stderr.resume();
  const fail = () => {
    if (worker !== proc) return;
    worker = null;
    for (const job of jobs.values())
      job.reject(Error("Translation unavailable"));
    jobs.clear();
  };
  proc.once("error", fail);
  proc.once("close", fail);
  proc.stdin.on("error", fail);
  createInterface({ input: proc.stdout }).on("line", (line) => {
    try {
      const { id, texts, error } = JSON.parse(line);
      const job = jobs.get(id);
      jobs.delete(id);
      if (error || !Array.isArray(texts))
        job?.reject(Error("Translation unavailable"));
      else job?.resolve(texts);
    } catch {
      proc.kill();
      fail();
    }
  });
  return proc;
}
export function translate(lang: string, texts: string[]) {
  if (jobs.size >= 12) throw Error("Translation busy");
  const proc = engine();
  const id = ++sequence;
  return new Promise<string[]>((resolve, reject) => {
    jobs.set(id, { resolve, reject });
    proc.stdin.write(JSON.stringify({ id, lang, texts }) + "\n");
  });
}
