"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { configured, database } from "@/lib/supabase";
export type AuthResult = { message: string; verify?: string; loginCode?: boolean };
export async function authenticate(
  prev: AuthResult,
  form: FormData,
): Promise<AuthResult> {
  if (!configured)
    return {
      message: "Inicia el almacén desde iniciar.cmd para conectar el acceso.",
    };
  const email = z.email().max(254).safeParse(form.get("email"));
  if (!email.success) return { message: "Introduce un correo válido." };
  const db = await database(),
    mode = form.get("mode"),
    password = String(form.get("password") || "");
  const common = "No se pudo completar el acceso. Revisa tus datos.";
  const codeLocation = process.env.AP_LOCAL_INBOX
    ? "Abre la bandeja de pruebas de este equipo y copia el código del mensaje más reciente."
    : "Consulta tu correo e introduce el código del mensaje más reciente.";
  if (mode === "register") {
    if (password.length < 8 || password.length > 128)
      return { message: "Usa una contraseña de 8 a 128 caracteres." };
    const { data, error } = await db.auth.signUp({
      email: email.data,
      password,
    });
    if (error)
      return {
        message:
          error.status === 429
            ? "Espera un momento antes de volver a intentarlo."
            : "No se pudo crear la cuenta. Si ya tienes una, entra con tu contraseña.",
      };
    if (!data.session)
      return {
        verify: email.data,
        message: codeLocation,
      };
  } else if (mode === "otp" || (mode === "resend" && prev.loginCode)) {
    const { error } = await db.auth.signInWithOtp({
      email: email.data,
      options: { shouldCreateUser: false },
    });
    return {
      verify: email.data,
      loginCode: true,
      message: error
        ? error.status === 429
          ? "Espera un minuto antes de volver a pedir un código."
          : "No se pudo solicitar el código de acceso. Comprueba que ya tienes cuenta y vuelve a intentarlo."
        : codeLocation,
    };
  } else if (mode === "verify") {
    const { error } = await db.auth.verifyOtp({
      email: email.data,
      token: String(form.get("token") || "").trim(),
      type: "email",
    });
    if (error)
      return {
        verify: email.data,
        loginCode: prev.loginCode,
        message: "El código es incorrecto o ha caducado.",
      };
  } else if (mode === "resend") {
    const { error } = await db.auth.resend({ type: "signup", email: email.data });
    return {
      verify: email.data,
      message: error
        ? error.status === 429
          ? "Espera un minuto antes de volver a pedir un código."
          : "No se pudo reenviar el código. Vuelve a intentarlo."
        : codeLocation,
    };
  } else if (mode === "password") {
    const { error } = await db.auth.signInWithPassword({
      email: email.data,
      password,
    });
    if (error)
      return error.code === "email_not_confirmed"
        ? {
            verify: email.data,
            message: codeLocation,
          }
        : { message: common };
  } else return { message: common };
  redirect(
    form.get("panel") === "1"
      ? "/admin"
      : form.get("next") === "seleccion"
        ? "/seleccion"
        : form.get("next") === "visita"
          ? "/cuenta/visita"
          : "/cuenta",
  );
}
export async function signOut() {
  if (configured) await (await database()).auth.signOut();
  redirect("/");
}
