import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { editorial } from "@/features/catalog/repository";
import { getSettings } from "@/features/editorial/settings";
const titles: Record<string, string> = {
  novedades: "Novedades",
  privacidad: "Privacidad",
  legal: "Legal",
};
export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  return { title: titles[section], alternates: { canonical: "/" + section } };
}
export default async function Section({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!Object.hasOwn(titles, section)) notFound();
  const { value: company } = await getSettings();
  const content = section === "novedades" ? await editorial("news") : [];
  return (
    <section className="section inner editorial">
      <p className="eyebrow">
        <span /> ANDALUCÍA PROPS
      </p>
      <h1>{titles[section]}</h1>
      {section === "legal" && (
        <nav aria-label="Documentos legales">
          <p>
            <a className="underline" href="https://andaluciaprops.es/politica-de-cookies/">
              Política de cookies
            </a>
          </p>
          <p>
            <a className="underline" href="https://andaluciaprops.es/terminos-y-condiciones/">
              Términos y condiciones
            </a>
          </p>
          <p><Link className="underline" href="/privacidad">Privacidad</Link></p>
        </nav>
      )}
      {section === "privacidad" && (
        <>
          <p>
            La selección se guarda en el almacenamiento local de tu navegador.
            Al enviar una solicitud, el equipo recibe tu correo verificado, las
            piezas, las fechas y los datos de producción que indiques para
            preparar el presupuesto.
          </p>
          <p>
            Para consultar o solicitar la eliminación de tus datos, escribe a{" "}
            <a className="underline" href={"mailto:" + company.email}>
              {company.email}
            </a>
            .
          </p>
        </>
      )}
      {section === "novedades" && !content.length && (
        <>
          <p>Todavía no hay novedades publicadas.</p>
          <Link className="textlink" href="/catalogo">
            Explorar las piezas del archivo ↗
          </Link>
        </>
      )}
      {content.map((c) => (
        <article key={c.id}>
          <h3>{c.title}</h3>
          {c.cover_path && (
            <Image
              unoptimized
              src={"/media/" + c.cover_path}
              width={1000}
              height={600}
              alt={c.title}
            />
          )}
          <p style={{ whiteSpace: "pre-line" }}>{c.body}</p>
        </article>
      ))}
    </section>
  );
}
