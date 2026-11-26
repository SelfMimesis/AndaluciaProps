import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { editorial, sample } from "@/features/catalog/repository";
const titles: Record<string, string> = {
  nosotros: "Nosotros",
  portfolio: "Proyectos",
  contacto: "Contacto",
  novedades: "Novedades",
  privacidad: "Privacidad",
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
  const content =
    section === "portfolio" || section === "novedades"
      ? await editorial(section === "portfolio" ? "projects" : "news")
      : [];
  const { hero } = await sample();
  return (
    <section className="section inner editorial">
      <p className="eyebrow">
        <span /> ANDALUCÍA PROPS
      </p>
      <h1>{titles[section]}</h1>
      {section === "contacto" && (
        <>
          <h3>Almacén de Utrera</h3>
          <p>
            Colada de Piedra Hincada, s/n
            <br />
            41710 Utrera, Sevilla
          </p>
          <a className="contactlink" href="mailto:info@andaluciaprops.es">
            info@andaluciaprops.es
          </a>
          <a className="contactlink" href="tel:+34686940662">
            +34 686 940 662
          </a>
          <a
            className="contactlink"
            href="https://www.instagram.com/andaluciaprops/"
          >
            Instagram ↗
          </a>
        </>
      )}
      {section === "nosotros" && (
        <>
          <p>
            Andalucía Props alquila mobiliario, atrezzo y elementos de
            ambientación para cine, televisión, publicidad, teatro y eventos
            desde su almacén en Utrera.
          </p>
          {hero && (
            <Image src={hero.src} alt={hero.alt} width={1040} height={540} />
          )}
          <Link className="textlink" href="/contacto">
            Contactar con el equipo ↗
          </Link>
        </>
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
            <a className="underline" href="mailto:info@andaluciaprops.es">
              info@andaluciaprops.es
            </a>
            .
          </p>
        </>
      )}
      {section === "portfolio" && !content.length && hero && (
        <figure>
          <Image src={hero.src} alt={hero.alt} width={1040} height={600} />
          <figcaption>
            Fotografía del archivo de producciones de Andalucía Props.
          </figcaption>
        </figure>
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
