import { PageArrival } from "@/components/public/page-motion";
import Link from "next/link";
import { ArrowUpRight, Camera, Mail, Phone } from "lucide-react";
import { ContactScene } from "@/components/public/contact-scene";
import { WarehouseMap } from "@/components/public/warehouse-map";
import styles from "./contact.module.css";

export const metadata = {
  title: "Contacto",
  description:
    "Pide cita en el almacén de atrezo de Andalucía Props en Utrera o consulta con el equipo las piezas y fechas de tu producción.",
  alternates: { canonical: "/contacto" },
  openGraph: {
    title: "Contacto · Almacén de Utrera",
    url: "/contacto",
    images: ["/contacto-entrevista.webp"],
  },
};
import { getSettings } from "@/features/editorial/settings";
export default async function Contact() {
  const { value: contact } = await getSettings();
  const map = new URL("https://maps.google.com/maps");
  map.search = new URLSearchParams({
    q: new URL(contact.map).searchParams.get("destination") || contact.address,
    z: "16", t: "m", output: "embed",
  }).toString();
  const key = process.env.GOOGLE_MAPS_BROWSER_KEY;
  const destination = map.searchParams.get("q") || "";
  const [latitude, longitude] = destination.split(",").map(Number);
  const coordinates = /^-?\d+(?:\.\d+)?,\s*-?\d+(?:\.\d+)?$/.test(destination)
    && Math.abs(latitude) <= 85 && Math.abs(longitude) <= 180;
  const styled = Boolean(key && coordinates);
  const mapDocument = styled && key ? `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="strict-origin-when-cross-origin"><style>html,body,#map{height:100%;margin:0;background:#d7dbc5}</style><div id="map" data-key="${encodeURIComponent(key)}" data-destination="${encodeURIComponent(destination)}"></div><script src="/contact-map.js"></script>` : undefined;
  return (
    <section className={styles.stage} aria-labelledby="contact-heading">
      <PageArrival path="/contacto" />
      <div className={styles.intro}>
        <p className="eyebrow"><span /> Contacto</p>
        <h1 id="contact-heading">Hablemos de tu producción.</h1>
      </div>
      <div data-arrival-copy className={styles.details}>
        <div className={styles.copy}>{contact.contactIntro.split(/\r?\n\s*\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
        <div className={styles.actions}>
          <Link className="darkbutton" href="/catalogo">Preparar una solicitud</Link>
          <Link className="textlink" href="/cuenta">Mis conversaciones ↗</Link>
        </div>
        <address className={styles.methods}>
          <a href={"mailto:" + contact.email}><Mail size={18} /><span><small>Correo electrónico</small>{contact.email}</span></a>
          <a href={"tel:" + contact.phone.replace(/[^\d+]/g, "")}><Phone size={18} /><span><small>Llámanos y concierta una visita.</small><bdi>{contact.phone}</bdi></span></a>
        </address>
        <a className={styles.social} href={contact.instagram}>
          <span><Camera size={18} aria-hidden="true" />Instagram</span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
      <ContactScene />
      <section className={styles.visit} aria-labelledby="visit-heading">
        <div data-section-reveal className={styles.location}>
          <p className={`eyebrow ${styles.locationLabel}`}><span /> Dónde estamos</p>
          <h2 id="visit-heading">Visita el almacén</h2>
          <address>{contact.address}</address>
          <a href={contact.map}>Cómo llegar en Google Maps <ArrowUpRight size={15} /></a>
          <Link href="/cuenta/visita">Pedir cita en la web <ArrowUpRight size={15} /></Link>
        </div>
        {coordinates && !styled
          ? <WarehouseMap className={styles.vectorMap} latitude={latitude} longitude={longitude} href={contact.map} />
          : <iframe srcDoc={mapDocument} src={map.href} title="Utrera, Sevilla" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />}
      </section>
    </section>
  );
}
