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
        : e.code === "23505"
          ? "Ese código ya existe."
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
      const prices = Object.fromEntries(
        [...f.entries()]
          .filter(([k]) => k.startsWith("price:"))
          .map(([k, v]) => [k.slice(6), String(v)]),
      );
      result = await db.rpc("issue_rental_quote", {
        ticket,
        offer: {
          prices,
          code: value("code"),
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
    case "coupon": {
      const id = value("id"),
        input = z
          .object({
            code: z.string().regex(/^[A-Z0-9_-]{1,40}$/),
            kind: z.enum(["percent", "fixed"]),
            amount: z.number().positive().max(999999999),
            minimum: z.number().min(0),
            valid_until: z.iso.date().nullable(),
            usage_limit: z.number().int().positive().nullable(),
            active: z.boolean(),
          })
          .safeParse({
            code: value("code").toUpperCase(),
            kind: value("kind"),
            amount: Number(value("amount")),
            minimum: Number(value("minimum")),
            valid_until: value("until") || null,
            usage_limit: value("limit") ? Number(value("limit")) : null,
            active: f.has("active"),
          });
      if (
        !input.success ||
        (input.data.kind === "percent" && input.data.amount > 100)
      )
        return invalid;
      result = id
        ? await db.from("discount_codes").update(input.data).eq("id", id)
        : await db.from("discount_codes").insert(input.data);
      break;
    }
    default:
      return invalid;
  }
  if (result.error) return fail(result.error);
  for (const url of [
    "/admin",
    "/admin/solicitudes",
    "/admin/alquileres",
    "/admin/descuentos",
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
