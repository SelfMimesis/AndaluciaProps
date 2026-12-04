import Embedded from "embedded-postgres";
import { readFile } from "node:fs/promises";
import { createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { root, envPath, ports, base as local, protectWorkspace } from "./config.mjs";
import path from "node:path";
async function run() {
  await protectWorkspace();
  const config = await readFile(envPath, "utf8");
  if (!config.split(/\r?\n/).includes("NEXT_PUBLIC_SUPABASE_URL=" + local))
    throw Error(
      "Esta herramienta solo gestiona el almacén local de este equipo.",
    );
  const health = await fetch(local + "/auth/v1/health", {
    signal: AbortSignal.timeout(3000),
  }).catch(() => undefined);
  if (!health?.ok)
    throw Error(
      "El servicio de acceso local no responde. Consulta el estado en la ventana de iniciar.cmd antes de configurar la cuenta.",
    );
  const secrets = JSON.parse(
    await readFile(path.join(root, "instance.json"), "utf8"),
  );
  const data = [];
  for await (const part of process.stdin) data.push(part);
  const { email, password } = z
    .object({ email: z.email(), password: z.string().max(128) })
    .parse(
      JSON.parse(
        Buffer.concat(data)
          .toString("utf8")
          .replace(/^\uFEFF/, ""),
      ),
    );
  const pg = new Embedded({
      user: "postgres",
      password: secrets.db,
      port: ports.db,
    }),
    db = pg.getPgClient();
  await db.connect();
  try {
    const existing = (
      await db.query(
        "select id,email_confirmed_at from auth.users where lower(email)=lower($1)",
        [email],
      )
    ).rows[0];
    if (existing && !existing.email_confirmed_at)
      throw Error("Verifica primero esta cuenta en la web.");
    let id = existing?.id;
    if (!id) {
      if (password.length < 8)
        throw Error(
          "Una cuenta nueva necesita una contraseña de al menos ocho caracteres.",
        );
      const b = (x) => Buffer.from(JSON.stringify(x)).toString("base64url"),
        payload =
          b({ alg: "HS256", typ: "JWT" }) +
          "." +
          b({ role: "service_role", exp: Math.floor(Date.now() / 1000) + 60 });
      const token =
        payload +
        "." +
        createHmac("sha256", secrets.jwt).update(payload).digest("base64url");
      const auth = createClient(local, token, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data, error } = await auth.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
      if (error)
        throw Error("No se pudo crear la cuenta de equipo: " + error.message);
      id = data.user.id;
    }
    await db.query(
      "insert into public.profiles(id,role) values($1,'admin') on conflict(id) do update set role='admin'",
      [id],
    );
    console.log(
      "Acceso de administrador listo. Entra con tu correo y contraseña en http://127.0.0.1:3000/admin",
    );
  } finally {
    await db.end();
  }
}
run().catch((e) => {
  console.error(
    e instanceof z.ZodError ? "Correo o contraseña no válidos." : e.message,
  );
  process.exitCode = 1;
});
