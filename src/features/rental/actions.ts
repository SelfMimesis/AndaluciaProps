"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/supabase";
import { clientSession } from "./desk";
import sharp from "sharp";
export type Feedback = { message: string; ok: boolean };
export async function markRequestRead(ticket: string, displayed: number) {
  if (!z.uuid().safeParse(ticket).success || !Number.isSafeInteger(displayed) || displayed < 1) return false;
  const { db } = await clientSession();
  const { error } = await db.rpc("mark_request_read", { ticket, displayed });
  return !error;
}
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
  const db = action === "message"
    ? (await clientSession()).db
    : await requireStaff();
  let result;
  switch (action) {
    case "message": {
      const file = f.get("photo");
      const photo = file instanceof File && file.size > 0 ? file : null;
      if (
        !z.uuid().safeParse(ticket).success ||
        (!value("message") && !photo) || !z.uuid().safeParse(value("nonce")).success ||
        value("message").length > 3000
      )
        return invalid;
      if (photo) {
        const invalidPhoto = {ok:false, message:"Elige una imagen JPG, PNG o WebP de hasta 8 MB."};
        if (photo.size > 8 * 1024 * 1024) return invalidPhoto;
        const access = await db.from("rental_requests").select("id").eq("id",ticket).maybeSingle();
        if (!access.data) return invalid;
        let bytes: Buffer;
        try {
          const image = sharp(Buffer.from(await photo.arrayBuffer()), {limitInputPixels: 48000000});
          if (!["jpeg","png","webp"].includes((await image.metadata()).format)) return invalidPhoto;
          bytes = await image.rotate().resize({width:1600,height:1600,fit:"inside",withoutEnlargement:true}).webp({quality:78}).toBuffer();
        } catch { return invalidPhoto; }
        if (bytes.length > 2097152) return invalidPhoto;
        result = await db.rpc("post_image_message", {ticket, message:value("message"), submission:value("nonce"), photo:bytes.toString("base64")});
        break;
      }
      result = await db.rpc("post_message", {
        ticket,
        message: value("message"),
        submission: value("nonce"),
      });
      break;
    }
    case "review":
      result = await db.rpc("review_scheduled_request", {
        schedule: Object.fromEntries([...f.entries()].filter(([key]) => /^(pickup|due)_time:/.test(key))),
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
          transport: 0,
          tax: value("tax"),
        },
      });
      break;
    }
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
  const time = z.iso.time({ precision: -1 }).safeParse(f.get("time"));
  if (!time.success) return "Indica la hora de la visita.";
  const { data, error } = await db.rpc("request_visit", {
    visit_time: time.data,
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
