import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { redirect } from "next/navigation";

export const configured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);
export async function database() {
  if (!configured)
    throw new Error("Configura Supabase para acceder al servicio.");
  const jar = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll(values) {
          try {
            for (const { name, value, options } of values)
              jar.set(name, value, options);
          } catch {
            /* Server Components delegate session refresh to the proxy. */
          }
        },
      },
    },
  );
}
export async function requireStaff() {
  if (!configured) redirect("/acceso?panel=1");
  const db = await database();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect("/acceso?panel=1");
  const { data, error } = await db.rpc("is_staff");
  if (error || data !== true) redirect("/acceso?denegado=1");
  return db;
}
