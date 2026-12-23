import Embedded from "embedded-postgres";
import { randomBytes, createHmac } from "node:crypto";
import { execFile, spawn } from "node:child_process";
import { parseEnv, promisify } from "node:util";
import { createServer, request as httpRequest } from "node:http";
import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { migrate } from "./migrate.mjs";
import { localReminders } from "../calendar-reminders.mjs";
import { composeAuth } from "./docker-auth.mjs";
import { root, envPath, host, ports, base, media, inbox, dockerAuth, nativePrograms, protectWorkspace, testing } from "./config.mjs";
const tools = path.resolve(".tools/native-stack");
const children = [];
let pg,
  db,
  gateway,
  stopDockerAuth,
  ending = false;
function launch(program, args, env = {}) {
  const child = spawn(program, args, {
    env: { ...process.env, ...env },
    stdio: ["ignore", "ignore", "inherit"],
    windowsHide: true,
  });
  children.push(child);
  child.on("error", () => {
    if (!ending) void stop(1);
  });
  child.on("exit", () => {
    if (!ending) void stop(1);
  });
  return child;
}
async function stop(code) {
  if (ending) return;
  ending = true;
  gateway?.close();
  await stopDockerAuth?.();
  for (const child of children) child.kill();
  await db?.end().catch(() => {});
  await pg?.stop().catch(() => {});
  process.exit(code);
}
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
if (process.send) {
  process.on("message", (m) => {
    if (m === "shutdown") void stop(0);
  });
  process.on("disconnect", () => void stop(0));
}
async function wait(url) {
  for (let i = 0; i < 200; i++) {
    try {
      if ((await fetch(url, { signal: AbortSignal.timeout(800) })).ok) return;
    } catch {}
    await delay(250);
  }
  throw Error("No responde " + url);
}
function sign(jwt, role) {
  const b = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
  const payload =
    b({ alg: "HS256", typ: "JWT" }) +
    "." +
    b({
      role,
      iss: "supabase",
      exp: Math.floor(Date.now() / 1000) + 3600 * 24 * 3650,
    });
  return (
    payload +
    "." +
    createHmac("sha256", jwt).update(payload).digest("base64url")
  );
}
async function main() {
  await protectWorkspace();
  await mkdir(root, { recursive: true });
  const secretsFile = path.join(root, "instance.json");
  if (!existsSync(secretsFile))
    await writeFile(
      secretsFile,
      JSON.stringify({
        db: randomBytes(32).toString("hex"),
        rest: randomBytes(32).toString("hex"),
        auth: randomBytes(32).toString("hex"),
        jwt: randomBytes(48).toString("hex"),
      }),
      { flag: "wx", mode: 0o600 },
    );
  const secrets = JSON.parse(await readFile(secretsFile, "utf8"));
  for (const name of nativePrograms)
    await access(path.join(tools, name));
  const dir = path.join(root, "postgres");
  pg = new Embedded({
    databaseDir: dir,
    port: ports.db,
    user: "postgres",
    password: secrets.db,
    authMethod: "scram-sha-256",
    persistent: true,
    postgresFlags: ["-c", "listen_addresses=127.0.0.1"],
    onLog: () => {},
    onError: () => {},
  });
  if (!existsSync(path.join(dir, "PG_VERSION"))) await pg.initialise();
  await pg.start().catch((error) => {
    throw error ?? new Error(
      `PostgreSQL no ha arrancado en ${host}:${ports.db}. Comprueba si el puerto está ocupado o reservado por Windows.`,
    );
  });
  db = pg.getPgClient();
  await db.connect();
  const uri = (who, pwd) =>
    "postgresql://" +
    who +
    ":" +
    pwd +
    "@" +
    host +
    ":" +
    ports.db +
    "/postgres";
  // Role passwords below are hex strings randomly generated on this machine.
  if (
    !(
      await db.query(
        "select 1 from pg_roles where rolname='supabase_auth_admin'",
      )
    ).rowCount
  ) {
    await db.query(`begin;create role anon;create role authenticated;create role service_role bypassrls;
 create role authenticator noinherit login password '${secrets.rest}';grant anon,authenticated,service_role to authenticator;
 create role supabase_auth_admin login password '${secrets.auth}';create schema auth authorization supabase_auth_admin;
 grant usage on schema auth to anon,authenticated;
 create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);alter table storage.objects enable row level security;
 grant usage on schema storage to anon,authenticated;grant select on storage.objects to anon,authenticated;
 commit;`);
  }
  // GoTrue creates its own auth schema functions.
  const mailAuthFile = path.join(root, "mailpit.auth");
  if (!existsSync(mailAuthFile))
    await writeFile(mailAuthFile, "almacen:" + randomBytes(32).toString("base64url") + "\n", {flag:"wx",mode:0o600});
  const mailAuth = "Basic " + Buffer.from((await readFile(mailAuthFile, "utf8")).trim()).toString("base64");
  launch(path.join(tools, "mailpit.exe"), [
    "--smtp",
    host + ":" + ports.smtp,
    "--listen",
    host + ":" + ports.inbox,
    "--ui-auth-file", mailAuthFile,
    "--disable-version-check",
  ]);
  const authEnv = {
    DATABASE_URL:
      uri("supabase_auth_admin", secrets.auth) +
      "?search_path=auth&sslmode=disable",
    DB_NAMESPACE: "auth",
    GOTRUE_DB_DRIVER: "postgres",
    GOTRUE_API_HOST: host,
    PORT: String(ports.auth),
    API_EXTERNAL_URL: base + "/auth/v1",
    GOTRUE_SITE_URL: "http://127.0.0.1:3000",
    LOG_LEVEL: "warn",
    GOTRUE_LOG_LEVEL: "warn",
    GOTRUE_JWT_SECRET: secrets.jwt,
    GOTRUE_JWT_AUD: "authenticated",
    GOTRUE_JWT_DEFAULT_GROUP_NAME: "authenticated",
    GOTRUE_JWT_ADMIN_ROLES: "service_role",
    GOTRUE_EXTERNAL_EMAIL_ENABLED: "true",
    GOTRUE_MAILER_AUTOCONFIRM: "false",
    GOTRUE_MAILER_OTP_EXP: "600",
    GOTRUE_SMTP_HOST: host,
    GOTRUE_SMTP_PORT: String(ports.smtp),
    GOTRUE_SMTP_ADMIN_EMAIL: "almacen@andaluciaprops.local",
    GOTRUE_SMTP_SENDER_NAME: "Andalucía Props local",
    GOTRUE_MAILER_TEMPLATES_CONFIRMATION: base + "/templates/confirmation",
    GOTRUE_MAILER_TEMPLATES_MAGIC_LINK: base + "/templates/magic_link",
  };
  const authProgram = path.join(tools, "auth.exe");
  let authAvailable = !dockerAuth;
  if (!dockerAuth) {
    try {
      await promisify(execFile)(authProgram, ["version"], { windowsHide: true });
    } catch (error) {
      if (!["UNKNOWN", "EACCES", "EPERM"].includes(error.code) ||
          !(await db.query("select to_regclass('auth.users') as existing")).rows[0].existing)
        throw error;
      authAvailable = false;
      console.warn("Windows ha bloqueado Supabase Auth. La web pública está disponible; el acceso a cuentas requiere Auth.");
    }
  }
  let failedLogins = 0, windowStart = Date.now();
  gateway = createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/health") {
      res.writeHead(200, { "X-Andalucia-Auth": authAvailable ? "enabled" : "unavailable",
        "X-Andalucia-Environment": process.env.AP_STACK_TEST === "1" ? "test" : "local" });
      res.end("andalucia-local");
      return;
    }
    if (
      ["/templates/confirmation", "/templates/magic_link"].includes(
        url.pathname,
      )
    ) {
      readFile(
        "supabase/templates/" + url.pathname.split("/").pop() + ".html",
      ).then(
        (b) => {
          res.setHeader("content-type", "text/html");
          res.end(b);
        },
        () => {
          res.writeHead(404);
          res.end();
        },
      );
      return;
    }
    const auth = url.pathname.startsWith("/auth/v1/"),
      rest = url.pathname.startsWith("/rest/v1/");
    if (auth && !authAvailable) {
      res.writeHead(503, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ message: "Inicio de sesión local no disponible." }));
      return;
    }
    if (!auth && !rest) {
      res.writeHead(404);
      res.end();
      return;
    }
    const upstream = httpRequest(
      {
        hostname: host,
        port: auth ? ports.auth : ports.rest,
        path: req.url.slice(8),
        method: req.method,
        headers: {
          ...req.headers,
          host: host + ":" + (auth ? ports.auth : ports.rest),
        },
      },
      (response) => {
        if (auth && response.statusCode >= 400 && ["/auth/v1/token","/auth/v1/verify"].includes(url.pathname)) {
          if (Date.now()-windowStart >= 60000) { failedLogins=0; windowStart=Date.now(); }
          if (++failedLogins === 10) console.warn("Alerta de acceso: 10 verificaciones fallidas en el último minuto.");
        }
        if (auth && req.method === "POST" && url.pathname === "/auth/v1/otp" && response.statusCode === 422) {
          response.resume();
          res.writeHead(200, {"Content-Type":"application/json","Cache-Control":"no-store"});
          res.end("{}");
          return;
        }
        res.writeHead(response.statusCode, response.headers);
        response.pipe(res);
      },
    );
    upstream.on("error", () => {
      res.writeHead(503);
      res.end();
    });
    req.pipe(upstream);
  });
  await new Promise((resolve, reject) =>
    gateway.once("error", reject).listen(ports.gateway, host, resolve),
  );
  const restEnv = {
    PGRST_DB_URI: uri("authenticator", secrets.rest),
    PGRST_LOG_LEVEL: "warn",
    PGRST_DB_SCHEMAS: "public",
    PGRST_DB_ANON_ROLE: "anon",
    PGRST_JWT_SECRET: secrets.jwt,
    PGRST_DB_EXTRA_SEARCH_PATH: "public,extensions",
  };
  if (dockerAuth) {
    const dockerHost = "host.docker.internal";
    const env = {
      ...authEnv,
      ...restEnv,
      REST_PORT: String(ports.rest),
      PGRST_DB_URI: restEnv.PGRST_DB_URI.replace("@" + host + ":", "@" + dockerHost + ":"),
      DATABASE_URL: authEnv.DATABASE_URL.replace("@" + host + ":", "@" + dockerHost + ":"),
      GOTRUE_SMTP_HOST: dockerHost,
      GOTRUE_MAILER_TEMPLATES_CONFIRMATION: authEnv.GOTRUE_MAILER_TEMPLATES_CONFIRMATION.replace(host, dockerHost),
      GOTRUE_MAILER_TEMPLATES_MAGIC_LINK: authEnv.GOTRUE_MAILER_TEMPLATES_MAGIC_LINK.replace(host, dockerHost),
    };
    let update;
    async function ensureAuth() {
      const live = await fetch("http://" + host + ":" + ports.auth + "/health", {
        signal: AbortSignal.timeout(1500),
      }).catch(() => undefined);
      if (authAvailable && live?.ok) return;
      authAvailable = false;
      await composeAuth(env, ["up", "--detach", "--wait", "--wait-timeout", "40", "auth"]);
      if (!ending) authAvailable = true;
    }
    const refreshAuth = () => {
      if (!ending && !update) update = ensureAuth().catch(() => {
        authAvailable = false;
      }).finally(() => { update = null; });
      return update;
    };
    stopDockerAuth = async () => {
      await update;
      await composeAuth(env, ["down", "--timeout", "4"]).catch(() => {});
    };
    try {
      await composeAuth(env, ["up", "--detach", "rest"]);
    } catch {
      throw Error("No se pudo iniciar PostgREST en Docker. Comprueba que Docker Desktop esté en marcha y vuelve a abrir iniciar.cmd.");
    }
    const initialized = (await db.query("select to_regclass('auth.users') as existing")).rows[0].existing;
    if (initialized) {
      void refreshAuth().then(() => {
        if (!ending && !authAvailable)
          console.warn("Supabase Auth está pendiente de Docker Desktop. Se reintentará el inicio en segundo plano.");
      });
    } else {
      await refreshAuth();
      if (!authAvailable) throw Error("Abre Docker Desktop e inicia el motor antes de preparar las cuentas.");
    }
    setInterval(refreshAuth, 30000).unref();
  } else if (authAvailable) {
    launch(authProgram, [], authEnv);
    await wait(base + "/auth/v1/health");
  }
  await migrate(db, media);
  if (!dockerAuth) launch(path.join(tools, "rest/postgrest.exe"), [], {
    ...restEnv,
    PGRST_SERVER_HOST: host,
    PGRST_SERVER_PORT: String(ports.rest),
  });
  await wait(base + "/rest/v1/");
  const anon = sign(secrets.jwt, "anon");

  const before = existsSync(envPath) ? await readFile(envPath, "utf8") : "";
  const active = /^NEXT_PUBLIC_SUPABASE_URL=(.*)$/m.exec(before)?.[1]?.trim();
  if (active && active !== base)
    throw Error(
      "La configuración pertenece a otro servicio. Se conserva el archivo de entorno.",
    );
  const values = {
    NEXT_PUBLIC_SUPABASE_URL: base,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: anon,
    AP_LOCAL_MEDIA_ROOT: media.split(path.sep).join("/"),
    AP_LOCAL_INBOX: inbox,
  };
  const additions = Object.entries(values)
    .filter(([k]) => !new RegExp("^" + k + "=.+$", "m").test(before))
    .map(([k, v]) => k + "=" + v);
  if (additions.length)
    await writeFile(
      envPath,
      (before.endsWith("\n") ? before : before + "\n") +
        additions.join("\n") +
        "\n",
      { mode: 0o600 },
    );
  await db.end();
  db = null;
  let delivering = false;
  const deliver = async () => {
    if (ending || delivering) return;
    delivering = true;
    try {
      const mailSettings = testing ? {} : parseEnv(await readFile(envPath, "utf8"));
      const ownerMail = testing ? {} : {
        token: process.env.RESEND_API_KEY || mailSettings.RESEND_API_KEY,
        from: process.env.MAIL_FROM || mailSettings.MAIL_FROM,
      };
      const { failed } = await localReminders(pg, inbox, mailAuth, ownerMail);
      if (failed) console.warn("Hay avisos del almacén pendientes de reintento.");
    } catch {
      if (!ending) console.warn("No se pudieron consultar los avisos del calendario.");
    } finally { delivering = false; }
  };
  void deliver();
  setInterval(deliver, 30000).unref();
  console.log(
    "Almacén local listo. PostgreSQL y catálogo activos. Bandeja de verificación: " +
      inbox,
  );
}
main().catch((e) => {
  console.error(
    "Inicio del almacén: " +
      String(e.message).replace(/postgresql:\/\/[^\s]+/g, "[conexión privada]"),
  );
  void stop(1);
});
