"use server";

import { redirect } from "next/navigation";
import { database } from "@/lib/supabase";

export type FactorState = {
  message?: string;
  factor?: string;
  secret?: string;
  qr?: string;
};
export async function verifyFactor(
  previous: FactorState,
  form: FormData,
): Promise<FactorState> {
  const db = await database();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect("/acceso?panel=1");
  const { data: profile } = await db
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile || !["admin", "employee"].includes(profile.role))
    redirect("/acceso?denegado=1");
  const factors = await db.auth.mfa.listFactors();
  if (factors.error)
    return {
      message: "No se pudieron consultar tus factores. Vuelve a intentarlo.",
    };
  const existing = factors.data.totp[0];
  if (!existing && form.get("mode") === "enroll") {
    const enrollment = await db.auth.mfa.enroll({
      factorType: "totp",
      issuer: "Andalucía Props",
    });
    if (enrollment.error)
      return { message: "No se pudo iniciar la vinculación." };
    const { secret, qr_code } = enrollment.data.totp;
    const prefix = "data:image/svg+xml;utf-8,";
    const qr = qr_code.startsWith(prefix)
      ? "data:image/svg+xml;base64," + Buffer.from(qr_code.slice(prefix.length)).toString("base64")
      : undefined;
    return { factor: enrollment.data.id, secret, qr };
  }
  const id = existing?.id ?? String(form.get("factor") || "");
  const code = String(form.get("code") || "").trim();
  if (!id || !/^\d{6}$/.test(code))
    return {
      ...previous,
      message: "Introduce los seis dígitos de tu aplicación.",
    };
  const result = await db.auth.mfa.challengeAndVerify({ factorId: id, code });
  if (result.error)
    console.warn("auth.second_factor_failed", result.error.status);
  if (result.error)
    return {
      ...previous,
      message: "Código no válido o caducado. Prueba con el código actual.",
    };
  redirect("/admin");
}
