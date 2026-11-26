"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { configured, database } from "@/lib/supabase";
export async function authenticate(_prev: string, form: FormData) {
  if (!configured)
    return "El acceso requiere conectar Supabase a este entorno.";
  const email = z.email().max(254).safeParse(form.get("email"));
  if (!email.success) return "Introduce un correo válido.";
  const db = await database(),
    mode = form.get("mode");
  if (mode === "otp") {
    const { error } = await db.auth.signInWithOtp({ email: email.data });
    return error
      ? "No se ha podido solicitar el código. Inténtalo más tarde."
      : "Revisa tu correo e introduce el código recibido.";
  }
  const result =
    mode === "verify"
      ? await db.auth.verifyOtp({
          email: email.data,
          token: String(form.get("token") || ""),
          type: "email",
        })
      : await db.auth.signInWithPassword({
          email: email.data,
          password: String(form.get("password") || ""),
        });
  if (result.error) return "No se pudo verificar el acceso. Revisa tus datos.";
  redirect(form.get("panel") === "1" ? "/admin" : "/seleccion");
}
export async function signOut() {
  if (configured) await (await database()).auth.signOut();
  redirect("/");
}
