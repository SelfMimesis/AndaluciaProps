import "server-only";
import { cache } from "react";
import { z } from "zod";
import { configured, database } from "@/lib/supabase";
import { contact, mapDirections, team } from "./archive";
const text = z.string().trim().min(1).max(2500);
const url = z.url().refine((v) => new URL(v).protocol === "https:");
export const settingsSchema = z.object({
  email: z.email(),
  phone: z.string().regex(/^\+?[\d\s()-]{6,25}$/),
  address: text,
  map: url,
  instagram: url,
  about: text,
  projects: text,
  contactIntro: text,
  sergio: text,
  nuria: text,
  vanesa: text,
});
export const defaults = {
  email: contact.email,
  phone: contact.phone,
  address: contact.address,
  map: mapDirections,
  instagram: contact.instagram,
  about:
    "Reunimos mobiliario, construimos decorados y buscamos ese objeto que hace reconocible una escena. En Andalucía Props trabajamos con equipos de cine, televisión, teatro, publicidad y eventos.",
  projects:
    "Del plató al exterior, cada espacio pide objetos distintos. Trabajamos en cine y televisión, campañas de publicidad, videoclips, sesiones de moda y eventos.",
  contactIntro:
    "Prepara tu selección con las piezas y las fechas del rodaje. El equipo revisará tu solicitud y podréis hablar de los detalles en la conversación de tu cuenta.",
  sergio: team[0].bio,
  nuria: team[1].bio,
  vanesa: team[2].bio,
};
export const getSettings = cache(async () => {
  if (!configured) return { value: defaults, version: "" };
  const { data, error } = await (
    await database()
  )
    .from("site_settings")
    .select("value,updated_at")
    .eq("key", "public_company")
    .maybeSingle();
  if (error) throw Error("No se pudo leer la información de la empresa.");
  return {
    value: data
      ? settingsSchema.parse({ ...defaults, ...data.value })
      : defaults,
    version: data?.updated_at ?? "",
  };
});
