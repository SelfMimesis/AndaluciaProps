import "server-only";
import { cache } from "react";
import { z } from "zod";
import { configured, publicDatabase } from "@/lib/supabase";
import { contact, mapDirections, team } from "./archive";
import { companyCopy } from "@/features/i18n/company-copy";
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
  about: companyCopy.about.es,
  projects: companyCopy.projects.es,
  contactIntro: [companyCopy.visit.es, companyCopy.art.es].join("\n\n"),
  sergio: team[0].bio,
  nuria: team[1].bio,
  vanesa: team[2].bio,
};
const previousDefaults = {
  about: [
    "En nuestro almacén de atrezzo elegimos contigo los muebles y objetos que pide el guion. Si una pieza solo existe sobre el papel, le damos forma en el taller.",
    "En el almacén elegimos contigo los muebles y objetos que pide el guion. Si una pieza solo existe sobre el papel, le damos forma en el taller.",
    "Reunimos mobiliario, construimos decorados y buscamos ese objeto que hace reconocible una escena. En Andalucía Props trabajamos con equipos de cine, televisión, teatro, publicidad y eventos.",
    "Alquilamos mobiliario y construimos decorados en Utrera.",
  ],
  projects: [
    "Hemos vestido platós de cine y televisión y preparado atrezzo para anuncios, videoclips y sesiones de moda. También diseñamos espacios para eventos de empresa y celebraciones privadas, donde el público entra en el decorado.",
    "Del plató al exterior, cada espacio pide objetos distintos. Trabajamos en cine y televisión, campañas de publicidad, videoclips, sesiones de moda y eventos.",
  ],
  contactIntro: [
    "Elige piezas y fechas para pedir presupuesto. El catálogo es solo una muestra de las más de 10.000 piezas que guardamos en Utrera. Puedes visitar el almacén con cita previa.\n\n¿Necesitas un decorado? Podemos asumir la dirección de arte de tu película y construirlo en el taller, del boceto al montaje.",
    "Prepara tu selección con las piezas y las fechas del rodaje. El equipo revisará tu solicitud y podréis hablar de los detalles en la conversación de tu cuenta.",
    "Si buscas atrezo para un rodaje, elige las piezas del catálogo e indícanos las fechas para pedir presupuesto. ¿No encuentras lo que necesitas? Llámanos para visitar el almacén de Utrera y ver el resto de la colección. Tenemos más de 10.000 piezas. También podemos encargarnos de la dirección de arte y la construcción de decorados para tu película.",
    "Si buscas atrezo para un rodaje, elige las piezas del catálogo e indícanos las fechas para pedir presupuesto. ¿No encuentras lo que necesitas? Llámanos para visitar el almacén de Utrera y ver el resto de la colección. Tenemos más de 10.000 piezas y también podemos encargarnos de la dirección de arte y la construcción de decorados para tu película.",
    "Elige tus piezas y fechas. El catálogo muestra parte de las más de 10.000 piezas de nuestro almacén en Utrera. También podemos ser el equipo de arte de tu película o construir sus decorados.",
    "Elige las piezas del catálogo e indícanos las fechas del rodaje para pedir presupuesto. En nuestro almacén de Utrera tenemos más de 10.000 piezas. Llámanos si quieres verlas en persona.\n\nSi tu película necesita decorados, nuestro equipo puede asumir la dirección de arte y construirlos a medida para el rodaje.",
  ],
};
export const getSettings = cache(async () => {
  if (!configured) return { value: defaults, version: "" };
  const { data, error } = await publicDatabase()
    .from("site_settings")
    .select("value,updated_at")
    .eq("key", "public_company")
    .maybeSingle();
  if (error) throw Error("No se pudo leer la información de la empresa.");
  const value = settingsSchema.parse({ ...defaults, ...data?.value });
  for (const key of ["about", "projects", "contactIntro"] as const) {
    if (previousDefaults[key].includes(value[key].replace(/\r\n/g, "\n"))) value[key] = defaults[key];
  }
  return {
    value,
    version: data?.updated_at ?? "",
  };
});
