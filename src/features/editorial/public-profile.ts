import "server-only";
import { companyCopy } from "@/features/i18n/company-copy";
import { productionOrigin } from "@/features/measurement/config";
import { departments } from "./departments";
import { rentalSteps } from "./rental-steps";
import { getSettings } from "./settings";

const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const absolute = (path: string) => new URL(path, site).href;
export const services = [
  { title: "Alquiler de mobiliario y atrezo", href: "/catalogo", text: companyCopy.rental.es },
  { title: departments.decorados.title, text: departments.decorados.storyIntro },
  { title: departments.vestuario.title, text: departments.vestuario.intro },
];
export const formats = ["llms.txt", "llms-full.txt", "index.md"] as const;

export async function organization() {
  const { value: { email, phone, address, instagram } } = await getSettings();
  return {
    "@type": "Organization", "@id": absolute("/#organization"),
    name: "Andalucía Props", url: absolute("/"), logo: absolute("/icon.svg"),
    description: companyCopy.profile.es, email, telephone: phone, address,
    sameAs: [instagram], subjectOf: { "@id": absolute("/ai") },
    makesOffer: services.map(({ title, href, text }) => ({
      "@type": "Offer", itemOffered: {
        "@type": "Service", name: title, url: href && absolute(href), description: text,
      },
    })),
  };
}

export async function profileResponse(format: typeof formats[number]) {
  const org = await organization();
  const short = format === "llms.txt";
  const full = format === "llms-full.txt";
  const link = (label: string, href: string) => `- [${label}](${absolute(href)})`;
  const lines = [
    "# " + org.name, "", "> " + org.description, "",
    "## Servicios", "",
    ...services.map(s => (s.href ? link(s.title, s.href) : "- " + s.title) + (short ? "" : " — " + s.text)),
    "", "## Cómo alquilar", "",
    ...(short ? [rentalSteps.at(-1)!.text] : rentalSteps.map((step, i) => `${i + 1}. ${step.text}`)),
    "", "## Contacto", "", link("Contacto y visitas", "/contacto"),
    "- " + org.email, "- " + org.telephone, "- " + org.address.replace(/\s+/g, " "),
  ];
  if (full) {
    lines.push("", "## Taller", "");
    for (const department of [departments.decorados, departments.vestuario]) {
      for (const [title, body] of department.services) lines.push("### " + title, "", body, "");
    }
  }
  lines.push("", "## Enlaces", "", link(org.name, "/"), link("Ficha de empresa", "/ai"),
    link("Nosotros", "/nosotros"), link("Novedades", "/novedades"), link("Mapa del sitio", "/sitemap.xml"),
    ...formats.filter(f => f !== format).map(f => link(f, "/" + f)), "");
  const live = productionOrigin(process.env) && process.env.ENABLE_INDEXING === "true";
  return new Response(lines.join("\n"), { headers: {
    "Content-Type": (format === "index.md" ? "text/markdown" : "text/plain") + "; charset=utf-8",
    "X-Robots-Tag": live ? "noindex, follow" : "noindex, nofollow",
  } });
}
