import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";

import { serviceUrl, serviceKey, localAuthUnavailable, sessionCookies } from "./connection";
export const configured = Boolean(serviceUrl && serviceKey);
// Public pages always read through the anonymous role, also when a visitor has a session.
export function publicDatabase() {
  if (!configured) throw new Error("Configura Supabase para acceder al servicio.");
  return createClient(serviceUrl!, serviceKey!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
export async function database() {
  if (!configured)
    throw new Error("Configura Supabase para acceder al servicio.");
  const jar = await cookies();
  const unavailable = jar.getAll().some(c => c.name.startsWith("sb-")) && await localAuthUnavailable();
  return createServerClient(serviceUrl!, serviceKey!, {
    cookieOptions: sessionCookies,
    cookies: {
      getAll: () => unavailable ? [] : jar.getAll(),
      setAll(values) {
        if (unavailable) return;
        try {
          for (const { name, value, options } of values)
            jar.set(name, value, options);
        } catch {
          /* Server Components delegate session refresh to the proxy. */
        }
      },
    },
  });
}
export async function requireStaff() {
  if (!configured) redirect("/acceso?panel=1");
  const db = await database();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect("/acceso?panel=1");
  const { data, error } = await db.rpc("is_staff");
  if (error) redirect("/acceso?denegado=1");
  if (data !== true) {
    const { data: profile } = await db.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role === "admin" || profile?.role === "employee") redirect("/acceso/segundo-factor");
    redirect("/acceso?denegado=1");
  }
  return db;
}
export async function requireOwner() {
  const db = await requireStaff();
  const { data, error } = await db.rpc("is_owner");
  if (error || data !== true) redirect("/admin?permiso=propietario");
  return db;
}
