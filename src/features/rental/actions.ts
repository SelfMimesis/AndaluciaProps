"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/supabase";
import { clientSession } from "./desk";
export type Feedback = { message: string; ok: boolean };
export async function rentalAction(
  _prev: Feedback,
  f: FormData,
): Promise<Feedback> {
  const action = String(f.get("action")),
    ticket = String(f.get("ticket") || ""),
    value = (k: string) => String(f.get(k) ?? "").trim();
  const invalid = { ok: false, message: "Revisa los datos del formulario." };
  const fail = (e: { code?: string; message: string }) => ({
    ok: false,
    message:
      e.code === "P0001"
        ? e.message
        : "No se pudo guardar. Comprueba los datos y el estado actual.",
  });
  const db = ["message", "reply"].includes(action)
    ? (await clientSession()).db
    : await requireStaff();
  let result;
  switch (action) {
    case "message":
      if (
        !z.uuid().safeParse(ticket).success ||
        !value("message") ||
        value("message").length > 3000
      )
        return invalid;
      result = await db.rpc("post_message", {
        ticket,
        message: value("message"),
        submission: value("nonce"),
      });
      break;
    case "review":
      result = await db.rpc("review_request", {
        ticket,
        decision: value("decision"),
      });
      break;
    case "quote": {
      if (value("code"))
        return {
          ok: false,
          message: "Los códigos de descuento están desactivados.",
        };
      const prices = Object.fromEntries(
        [...f.entries()]
          .filter(([k]) => k.startsWith("price:"))
          .map(([k, v]) => [k.slice(6), String(v)]),
      );
      result = await db.rpc("issue_rental_quote", {
        ticket,
        offer: {
          prices,
          transport: value("transport"),
          tax: value("tax"),
          until: value("until"),
        },
      });
      break;
    }
    case "reply":
      if (!["yes", "no"].includes(value("accept"))) return invalid;
      result = await db.rpc("reply_rental_quote", {
        offer_id: value("offer"),
        accepted: value("accept") === "yes",
      });
      break;
    case "withdraw":
      result = await db.rpc("withdraw_rental_quote", {
        offer_id: value("offer"),
      });
      break;
    case "book":
      result = await db.rpc("book_request", { ticket });
      break;
    case "booking":
      result = await db.rpc("change_booking", {
        booking: value("booking"),
        step: value("step"),
      });
      break;
    default:
      return invalid;
  }
  if (result.error) return fail(result.error);
  for (const url of [
    "/admin",
    "/admin/solicitudes",
    "/admin/calendario",
    "/cuenta",
    ...(z.uuid().safeParse(ticket).success
      ? ["/admin/solicitudes/" + ticket, "/cuenta/solicitudes/" + ticket]
      : []),
  ])
    revalidatePath(url);
  return {
    ok: true,
    message: action === "message" ? "Mensaje enviado." : "Cambios guardados.",
  };
}

export async function visitAction(_prev: string, f: FormData) {
  const { db } = await clientSession("visita");
  const { data, error } = await db.rpc("request_visit", {
    visit_day: f.get("day"),
    details: String(f.get("details") || "").trim(),
    submission: f.get("submission"),
  });
  if (error)
    return error.code === "P0001"
      ? error.message
      : "No se pudo registrar la cita.";
  redirect("/cuenta/solicitudes/" + data);
}
