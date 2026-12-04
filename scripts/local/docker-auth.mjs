import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { root } from "./config.mjs";

const exec = promisify(execFile);
const localCli = path.join(process.env.LOCALAPPDATA || "", "Programs/DockerDesktop/resources/bin/docker.exe");
const project = "andalucia-auth-" + createHash("sha256").update(root).digest("hex").slice(0, 12);
export function composeAuth(env, args) {
  // Pass credentials through the process environment, never through argv or console output.
  return exec(existsSync(localCli) ? localCli : "docker", [
    "--context", "desktop-linux", "compose", "--project-name", project,
    "--file", path.resolve("scripts/local/auth.compose.yaml"), ...args,
  ], { env: { ...process.env, ...env }, windowsHide: true, timeout: 120000 });
}
