import { readFile } from "node:fs/promises";
import path from "node:path";
import { languages } from "@/features/i18n/languages";
import { hasStoryRotation, storyFiles } from "@/features/rebranding/stories";
const files: Record<string, string> = {
  "Utrera-Serif-1.208.zip": "presentacion/Utrera-Serif-1.208.zip",
  ...Object.fromEntries((Object.keys(languages) as (keyof typeof languages)[]).flatMap(lang =>
    [...storyFiles(lang).flatMap(name=>[
      [name+".svg", "presentacion/Instagram/Stories/"+name+".svg"],
      [name+"-giro.svg", "presentacion/Instagram/Stories/"+name+(hasStoryRotation(name)?"-giro.svg":".svg")],
    ]), ["stories-"+lang+".zip","presentacion/Instagram/Stories/stories-"+lang+".zip"]])),
  ...Object.fromEntries(Object.keys(languages).flatMap(lang => {
    const suffix = lang === "es" ? "" : "-" + lang;
    return [["factura","docx"],["factura","png"],["post-pieza","svg"],["post-pieza","png"],["post-minimal","svg"],["post-minimal","png"]].map(([base,ext]) => {
      const file = base + suffix + "." + ext;
      return [file, "presentacion/" + (base === "factura" ? "Papeleria/" : "Instagram/") + file];
    });
  })),
  "letras-verde.svg": "presentacion/Instagram/letras-verde.svg",
  "letras-blanca.svg": "presentacion/Instagram/letras-blanca.svg",
  ...Object.fromEntries(Object.keys(languages).flatMap(lang=>["docx","png"].map(ext=>{const file="documento"+(lang==="es"?"":"-"+lang)+"."+ext;return [file,"presentacion/Papeleria/"+file]}))),
  ...Object.fromEntries(["firma-verde.svg","firma-blanca.svg","firma-vertical.svg","avatar.svg","post-pieza.svg","post-escena.svg","story.svg","story.png","avatar.png","post-pieza.png","post-escena.png"].map(file => [file,"presentacion/Instagram/"+file])),
  ...Object.fromEntries(["tarjeta-anverso.svg","tarjeta-reverso.svg","tarjeta.pdf","favicon.svg","marca-pequena.svg","reduccion.pdf","documento.png","documento.docx"].map(file=>[file,"presentacion/Papeleria/"+file])),
};
export async function resourceResponse(asset: string) {
  if (!Object.hasOwn(files, asset))
    return new Response(null, { status: 404 });
  const mime = asset.endsWith(".svg")
    ? "image/svg+xml"
    : asset.endsWith(".zip") ? "application/zip"
    : asset.endsWith(".pdf") ? "application/pdf"
    : asset.endsWith(".docx") ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      : "image/png";
  return new Response(
    new Uint8Array(await readFile(path.join(process.cwd(), files[asset]))),
    {
      headers: {
        "Content-Type": mime,
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "private, no-store",
      },
    },
  );
}
