"use server";
import { z } from "zod";
import { publicDatabase } from "@/lib/supabase";
export async function subscribePopup(id: string, _: string, form: FormData) {
  const email = z.email().max(254).safeParse(form.get("email"));
  if (
    !z.uuid().safeParse(id).success ||
    !email.success ||
    form.get("consent") !== "on"
  )
    return "Revisa tu correo y acepta la suscripción.";
  const { error } = await publicDatabase().rpc("subscribe_popup", {
    campaign: id,
    address: email.data,
    consent: true,
  });
  return error
    ? "No se pudo completar la suscripción. Inténtalo más tarde."
    : "Gracias por suscribirte.";
}
