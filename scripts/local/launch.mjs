import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { setTimeout as pause } from "node:timers/promises";
import { prepareWeb } from "./web-build.mjs";
import { dockerAuth, protectWorkspace } from "./config.mjs";
const envFile = existsSync(".env.local")
  ? readFileSync(".env.local", "utf8")
  : "";
const explicit =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  /^NEXT_PUBLIC_SUPABASE_URL=(.+)$/m.exec(envFile)?.[1]?.trim();
const localBase = "http://127.0.0.1:55480";
const run = (file, args) =>
  spawn(file, args, { stdio: "inherit", windowsHide: true });
const finished = (child) =>
  new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("exit", (code) => resolve(code ?? 1));
  });
async function ready() {
  try {
    const health = await fetch(localBase + "/health");
    return (
      health.ok &&
      (await fetch(localBase + "/rest/v1/")).ok &&
      (health.headers.get("x-andalucia-auth") === "unavailable" ||
        (await fetch(localBase + "/auth/v1/health")).ok)
    );
  } catch {
    return false;
  }
}
let stack;
try {
  await protectWorkspace();
  if (!explicit || explicit === localBase) {
    if (await ready()) {
      if (
        (await finished(
          run(process.execPath, ["scripts/local/update.mjs"]),
        )) !== 0
      )
        throw Error("No se pudieron aplicar las migraciones locales.");
    } else {
      if (
        ![...(dockerAuth ? [] : ["auth.exe"]), "rest/postgrest.exe", "mailpit.exe"].every((f) =>
          existsSync(".tools/native-stack/" + f),
        )
      ) {
        const installation = await finished(
          run("powershell.exe", [
            "-NoProfile",
            "-ExecutionPolicy",
            "Bypass",
            "-File",
            "scripts/local/install-windows.ps1",
            ...(dockerAuth ? ["-DockerAuth"] : []),
          ]),
        );
        if (installation !== 0)
          throw Error("No se pudieron preparar las herramientas locales.");
      }
      stack = spawn(process.execPath, ["scripts/local/stack.mjs"], {
        stdio: ["inherit", "inherit", "inherit", "ipc"],
        windowsHide: true,
      });
      for (let n = 0; n < (dockerAuth ? 360 : 160); n++) {
        if (stack.exitCode !== null)
          throw Error("El almacén no pudo arrancar.");
        if (existsSync(".env.local") && (await ready())) break;
        await pause(500);
      }
      if (!(await ready()))
        throw Error("Los servicios del almacén aún no responden.");
    }
  }
  const args = process.argv.slice(2),
    index = args.findIndex((a) => a === "--port" || a === "-p");
  const port = index === -1 ? 3000 : Number(args[index + 1]),
    address = "http://127.0.0.1:" + port;
  function openBrowser() {
    if (process.platform === "win32" && process.env.AP_OPEN_BROWSER === "1")
      run("rundll32.exe", ["url.dll,FileProtocolHandler", address]).on("error", () => console.log(address));
  }
  let alreadyOpen = false;
  if (Number.isInteger(port) && port > 0 && port < 65536) {
    try {
      const r = await fetch(address + "/acceso?panel=1", {
        signal: AbortSignal.timeout(4500),
      });
      const body = await r.text();
      alreadyOpen =
        r.ok &&
        body.includes("Acceso al panel") &&
        body.includes("Andalucía Props");
    } catch {}
  }
  if (alreadyOpen) {
    openBrowser();
    console.log("La web del almacén ya está abierta en " + address + "/admin");
    if (stack) process.exitCode = await finished(stack);
  } else {
    await prepareWeb(async () => {
      if (await finished(run(process.execPath, ["node_modules/next/dist/bin/next", "build", "--webpack"])) !== 0)
        throw Error("No se pudo compilar la web local.");
    });
    const web = run(process.execPath, [
      "node_modules/next/dist/bin/next",
      "start",
      "--hostname",
      "127.0.0.1",
      ...process.argv.slice(2),
    ]);
    const exit = finished(web);
    for (let i = 0; i < 80 && web.exitCode === null; i++) {
      try {
        const response = await fetch(address, {signal: AbortSignal.timeout(15000)});
        if (response.ok && (await response.text()).includes("Andalucía Props")) {
          openBrowser();
          break;
        }
      } catch {}
      await pause(500);
    }
    process.exitCode = await exit;
  }
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  if (stack?.connected) stack.send("shutdown");
}
