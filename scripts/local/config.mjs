import path from "node:path";
import { existsSync, readFileSync } from "node:fs";
import { parseEnv, promisify } from "node:util";
import { execFile } from "node:child_process";
// Browser tests use a separate database cluster, inbox, runtime secrets and photo directory.
export const testing = process.env.AP_STACK_TEST === "1";
export const root = path.resolve(testing ? ".tools/rental-qa" : ".local");
export const envPath = testing ? path.join(root, "app.env") : ".env.local";
const localEnv = existsSync(envPath) ? parseEnv(readFileSync(envPath, "utf8")) : {};
export const dockerAuth = (process.env.AP_LOCAL_AUTH_RUNTIME ?? localEnv.AP_LOCAL_AUTH_RUNTIME) === "docker";
export const nativePrograms = dockerAuth ? ["mailpit.exe"] : ["auth.exe", "rest/postgrest.exe", "mailpit.exe"];
export const host = "127.0.0.1";
// Keep existing installations on their configured gateway until explicitly moved.
const configuredUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || localEnv.NEXT_PUBLIC_SUPABASE_URL;
const warehousePort = configuredUrl === "http://127.0.0.1:55480" ? 55479 : 45479;
const start = testing ? 55579 : warehousePort;
export const ports = {
  db: start,
  gateway: start + 1,
  auth: start + 3,
  rest: start + 4,
  smtp: start + 5,
  inbox: start + 6,
};
export const base = "http://" + host + ":" + ports.gateway;
export const inbox = "http://" + host + ":" + ports.inbox;
export const media = path.join(root, "media");

export async function protectWorkspace() {
  if (process.platform !== "win32") return;
  await promisify(execFile)("powershell.exe", [
    "-NoProfile", "-ExecutionPolicy", "Bypass", "-File",
    path.resolve("scripts/local/protect-workspace.ps1"),
  ], { windowsHide: true });
}
