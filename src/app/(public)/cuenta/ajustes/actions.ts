"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { clientSession } from "@/features/rental/desk";

const contactFields = z.object({
  name: z.string().trim().min(1).max(120),
  company: z.string().trim().max(160),
  mobile: z.string().trim().max(32).refine(value =>
    !value || (/^\+?[\d() .-]+$/.test(value) && /^\d{4,15}$/.test(value.replace(/\D/g, "")))),
});

export async function saveContact(_previous: string, form: FormData) {
  const { db } = await clientSession();
  const parsed = contactFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return parsed.error.issues[0].path[0] === "mobile"
    ? "Introduce un número de móvil válido." : "Comprueba el nombre y la empresa.";
  const { name, company, mobile } = parsed.data;
  const { error } = await db.rpc("save_my_contact", {
    contact_name: name, contact_company: company, contact_mobile: mobile,
  });
  if (error) return "No se han podido guardar los datos de contacto.";
  revalidatePath("/cuenta/ajustes");
  redirect("/cuenta?contacto=guardado");
}

export async function changePassword(_previous: string, form: FormData) {
  const { db } = await clientSession();
  const password = form.get("password");
  if (typeof password !== "string" || password.length < 8 || password.length > 128)
    return "Usa una contraseña de 8 a 128 caracteres.";
  if (password !== form.get("confirm")) return "Las contraseñas no coinciden.";
  const { error } = await db.auth.updateUser({ password });
  if (!error) return "Contraseña actualizada.";
  if (error.code === "reauthentication_needed" || error.code === "session_not_found")
    return "Vuelve a iniciar sesión para cambiar la contraseña.";
  if (error.code === "same_password") return "Elige una contraseña distinta de la actual.";
  if (error.code === "weak_password") return "Elige una contraseña más segura.";
  return "No se ha podido cambiar la contraseña.";
}
