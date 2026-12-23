"use server";
import { z } from "zod";
import { configured, database } from "@/lib/supabase";
const schema = z.object({
  submission: z.uuid(),
  production: z.string().trim().min(1).max(240),
  notes: z.string().max(3000),
  items: z
    .array(
      z
        .object({
          id: z.union([z.uuid(), z.string().regex(/^\d{1,15}$/)]),
          pickup: z.iso.date(),
          due: z.iso.date(),
          pickup_time: z.iso.time({precision: -1}),
          due_time: z.iso.time({precision: -1}),
          quantity: z.number().int().min(1).max(9999),
        })
        .refine((line) => line.due > line.pickup || (line.due === line.pickup && line.due_time > line.pickup_time)),
    )
    .min(1)
    .max(200),
});
export async function submit(
  input: unknown,
): Promise<{ id?: string; error?: string }> {
  if (!configured)
    return {
      error:
        "Para enviar la solicitud es necesario conectar el servicio de presupuestos.",
    };
  const value = schema.safeParse(input);
  if (!value.success)
    return {
      error:
        "Revisa las fechas y tu selección. Las piezas deben pertenecer al catálogo publicado.",
    };
  const db = await database();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user?.email_confirmed_at)
    return { error: "Verifica tu correo para enviar la solicitud." };
  const { data, error } = await db.rpc("submit_request", {
    payload: value.data,
  });
  return error
    ? {
        error:
          error.code === "P0001"
            ? error.message
            : "La solicitud no se ha guardado. Revisa las fechas y las piezas o inténtalo más tarde.",
      }
    : { id: String(data) };
}
