import Link from "next/link";
import { PageArrival } from "./page-motion";
import { getSettings } from "@/features/editorial/settings";
const titles = {
  novedades: "Novedades",
  privacidad: "Privacidad",
  legal: "Legal",
};
type SectionName = keyof typeof titles;
export function sectionMetadata(section: SectionName) {
  return { title: titles[section], alternates: { canonical: "/" + section }, openGraph: { title: titles[section] + " · Andalucía Props", url: "/" + section, images: ["/sample/hero.webp"] } };
}
export async function EditorialSection({ section }: { section: SectionName }) {
  const { value: company } = await getSettings();
  return (
    <section className="section inner editorial">
      <PageArrival path={"/" + section} />
      <p className="eyebrow">
        <span /> ANDALUCÍA PROPS
      </p>
      <h1>{titles[section]}</h1>
      {section === "legal" && (
        <nav data-section-reveal aria-label="Documentos legales">
          <p>
            <Link className="underline" href="/privacidad#cookies">Política de cookies</Link>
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
          <section data-section-reveal id="cookies">
            <h2>Política de cookies</h2>
            <p>La web utiliza almacenamiento necesario para la sesión, la seguridad, el idioma y la selección. Guardamos tus preferencias de cookies en este navegador durante 180 días. Puedes cambiarlas desde «Configurar cookies» en el pie de página.</p>
            <p>Si aceptas Google Analytics, Google recibe datos de visitas, categorías de filtros e interacciones con piezas y solicitudes. Las cookies propias _ga y _ga_* duran hasta 180 días. Las búsquedas se cuentan sin enviar el texto escrito.</p>
            <p>Si aceptas Microsoft Clarity, Microsoft recibe interacciones en Nosotros y Proyectos para elaborar mapas de calor y grabaciones enmascaradas. Sus cookies propias _clck y _clsk duran, respectivamente, un año y un día. En el enlace de Microsoft puedes consultar también sus cookies de terceros.</p>
            <p>Los proveedores reciben información técnica de conexión y pueden tratar datos fuera del Espacio Económico Europeo. Consulta sus avisos sobre tratamiento, transferencias y conservación.</p>
            <p>Puedes retirar cada permiso con «Configurar cookies». La retirada detiene la medición futura. También puedes eliminar las cookies de terceros desde los ajustes de privacidad de tu navegador.</p>
            <p><a className="underline" href="https://policies.google.com/privacy">Google · Privacidad</a>{" · "}
              <a className="underline" href="https://privacy.microsoft.com/privacystatement">Microsoft · Privacidad</a>{" · "}
              <a className="underline" href="https://learn.microsoft.com/clarity/setup-and-installation/clarity-cookies">Microsoft Clarity · Cookies</a></p>
          </section>
          <p>
            Para consultar o solicitar la eliminación de tus datos, escribe a{" "}
            <a className="underline" href={"mailto:" + company.email}>
              {company.email}
            </a>
            .
          </p>
        </>
      )}
    </section>
  );
}
