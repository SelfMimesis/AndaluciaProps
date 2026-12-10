import Link from "next/link";
import { ArrowRight, ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { EditorialPhoto } from "@/components/public/editorial-photo";
import { archive } from "@/features/editorial/archive";
import styles from "@/features/editorial/editorial.module.css";

export const metadata = {
  title: "Contacto",
  description:
    "Pide cita en el almacén de atrezzo de Andalucía Props en Utrera o consulta con el equipo las piezas y fechas de tu producción.",
  alternates: { canonical: "/contacto" },
  openGraph: {
    title: "Contacto · Almacén de Utrera",
    url: "/contacto",
    images: [archive.interior.src],
  },
};
import { getSettings } from "@/features/editorial/settings";
export default async function Contact() {
  const { value: contact } = await getSettings();
  return (
    <div className={styles.shell}>
      <section className={styles.contactLead} aria-labelledby="contact-heading">
        <div className={styles.contactIntro}>
          <p className="eyebrow">
            <span /> Contacto
          </p>
          <h1 className={styles.title} id="contact-heading">
            Hablemos de tu producción.
          </h1>
          <p className={styles.lede}>{contact.contactIntro}</p>
          <div className="desk-tools">
            <Link className="darkbutton" href="/catalogo">
              Preparar una solicitud
            </Link>
            <Link className="textlink" href="/cuenta">
              Mis conversaciones ↗
            </Link>
          </div>
          <address className={styles.methods}>
            <a href={"mailto:" + contact.email}>
              <Mail size={20} aria-hidden="true" />
              <span>
                <small>Correo electrónico</small>
                <strong>{contact.email}</strong>
              </span>
              <ArrowUpRight size={17} />
            </a>
            <a href={"tel:" + contact.phone.replace(/[^\d+]/g, "")}>
              <Phone size={20} aria-hidden="true" />
              <span>
                <small>Teléfono del equipo</small>
                <strong>{contact.phone}</strong>
              </span>
              <ArrowUpRight size={17} />
            </a>
          </address>
        </div>
        <EditorialPhoto
          photo={archive.interior}
          sizes="(max-width: 760px) 94vw, (max-width: 1850px) 48vw, 830px"
          preload
          className={styles.contactImage}
        />
      </section>
      <section className={styles.visit} aria-labelledby="visit-heading">
        <div className={styles.visitTitle}>
          <MapPin size={25} strokeWidth={1.4} />
          <h2 id="visit-heading">
            Visita el almacén
          </h2>
        </div>
        <div>
          <h3>Utrera, Sevilla</h3>
          <address>{contact.address}</address>
          <a href={contact.map} className={styles.inlineLink}>
            Cómo llegar en Google Maps <ArrowUpRight size={16} />
          </a>
        </div>
        <div>
          <h3>Atención con cita previa</h3>
          <p>
            Pide una cita en tu cuenta para acordar el día y la hora con el
            equipo. También gestionamos la entrega y la recogida de material en
            Andalucía según la localización y el volumen del pedido.
          </p>
          <Link className={styles.inlineLink} href="/cuenta/visita">
            Pedir cita en la web <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>
      <div className={styles.nextStep}>
        <p>¿Ya has elegido las piezas?</p>
        <Link className={styles.inlineLink} href="/seleccion">
          Revisar mi selección <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
