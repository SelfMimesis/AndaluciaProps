import { spawn } from "node:child_process";
import { readFile, access } from "node:fs/promises";
import { parseEnv } from "node:util";
import { setTimeout as pause } from "node:timers/promises";
const env = { ...process.env, AP_STACK_TEST: "1" };
const url = "http://127.0.0.1:3084",
  api = "http://127.0.0.1:55580";
async function responds(address) {
  try {
    return (await fetch(address, { signal: AbortSignal.timeout(1000) })).ok;
  } catch {
    return false;
  }
}
function start(args, environment, ipc = false) {
  return spawn(process.execPath, args, {
    env: environment,
    windowsHide: true,
    stdio: ipc ? ["inherit", "inherit", "inherit", "ipc"] : "inherit",
  });
}
const finished = (child) =>
  new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("exit", (n) => resolve(n ?? 1));
  });
async function ready(address, child) {
  for (let i = 0; i < 160; i++) {
    if (child?.exitCode != null) throw Error("Terminó el servicio de pruebas.");
    if (await responds(address)) return;
    await pause(500);
  }
  throw Error("No responde " + address);
}
let stack, web;
try {
  await access(".next/BUILD_ID");
  const { routes } = JSON.parse(await readFile(".next/prerender-manifest.json", "utf8"));
  if (Object.hasOwn(routes, "/admin"))
    throw Error("El panel está precompilado sin sesión. Vuelve a compilar antes de probar el almacén.");
  if (await responds(url))
    throw Error("El puerto de pruebas 3084 ya está ocupado.");
  if (!(await responds(api + "/rest/v1/"))) {
    stack = start(["scripts/local/stack.mjs"], env, true);
    await ready(api + "/rest/v1/", stack);
  }
  const health = await fetch(api + "/health", { signal: AbortSignal.timeout(2000) });
  if (!health.ok || health.headers.get("x-andalucia-environment") !== "test")
    throw Error("El servicio no se identifica como almacén de pruebas.");
  if ((await finished(start(["scripts/local/update.mjs"], env))) !== 0)
    throw Error("Error al actualizar las tablas de pruebas.");
  const vars = parseEnv(await readFile(".tools/rental-qa/app.env", "utf8"));
  if (vars.NEXT_PUBLIC_SUPABASE_URL !== api)
    throw Error("Entorno de pruebas inesperado.");
  const app = {
    ...env,
    ...vars,
    AP_SUPABASE_URL: api,
    AP_SUPABASE_PUBLISHABLE_KEY: vars.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
  web = start(
    [
      "node_modules/next/dist/bin/next",
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      "3084",
    ],
    app,
  );
  await ready(url, web);
  process.exitCode = await finished(
    start(
      [
        "node_modules/@playwright/test/cli.js",
        "test",
        ...process.argv.slice(2),
      ],
      {
        ...app,
        E2E_BASE_URL: url,
        PLAYWRIGHT_CHANNEL: process.env.PLAYWRIGHT_CHANNEL || "chrome",
      },
    ),
  );
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  if (web?.exitCode === null) web.kill();
  if (stack?.connected) stack.send("shutdown");
}
