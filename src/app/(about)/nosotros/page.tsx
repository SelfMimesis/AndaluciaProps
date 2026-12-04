import Image from "next/image";
import { EditorialMeasurement } from "@/features/measurement/editorial";
import { measurementConfig } from "@/features/measurement/config";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { EditorialPhoto } from "@/components/public/editorial-photo";
import { archive, team } from "@/features/editorial/archive";
import styles from "@/features/editorial/editorial.module.css";

export const metadata = {
  title: "Nosotros",
  description:
    "Conoce al equipo de Andalucía Props en Utrera. Carpintería, decoración y dirección de arte para rodajes, teatro y eventos.",
  alternates: { canonical: "/nosotros" },
  openGraph: {
    title: "El equipo de Andalucía Props",
    url: "/nosotros",
    images: [archive.props.src],
  },
};

import { getSettings } from "@/features/editorial/settings";
export default async function About() {
  const { value } = await getSettings();
  const bios = [value.sergio, value.nuria, value.vanesa];
  return (
    <div className={styles.shell} data-recordable>
      {measurementConfig(process.env)?.clarity && <EditorialMeasurement />}
      <section className={styles.aboutLead} aria-labelledby="about-heading">
        <div className={styles.aboutIntro}>
          <p className="eyebrow">
            <span /> Nosotros
          </p>
          <h1 className={styles.title} id="about-heading">
            Una casa de atrezzo en Utrera.
          </h1>
          <p className={styles.lede}>{value.about}</p>
          <a className={styles.inlineLink} href="#equipo">
            Conoce al equipo <ArrowDown size={16} />
          </a>
        </div>
        <EditorialPhoto
          photo={archive.props}
          sizes="(max-width: 760px) 94vw, (max-width: 1850px) 52vw, 940px"
          preload
          className={styles.aboutImage}
        />
      </section>
      <section
        className={styles.teamSection}
        id="equipo"
        aria-labelledby="team-heading"
      >
        <div className={styles.sectionIntro}>
          <h2 id="team-heading">
            El equipo
          </h2>
          <p>
            En cada proyecto se encuentran tres oficios. La dirección de arte
            define el ambiente, la decoración escoge las piezas y la carpintería
            les da un lugar en el espacio.
          </p>
        </div>
        <div className={styles.teamGrid}>
          {team.map((person, index) => (
            <article className={styles.person} key={person.name}>
              <div className={styles.portrait}>
                <Image
                  src={person.photo.src}
                  alt={person.photo.alt}
                  fill
                  sizes="(max-width: 640px) 94vw, (max-width: 1850px) 30vw, 552px"
                />
              </div>
              <div className={styles.personBio}>
                <p className={styles.role}>{person.role}</p>
                <h3>{person.name}</h3>
                <p>{bios[index]}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className={styles.services} aria-labelledby="service-heading">
        <h2 id="service-heading">
          Cómo trabajamos
        </h2>
        <div>
          <h3>Alquiler y ambientación</h3>
          <p>
            Si ya tienes referencias, puedes reunir las piezas en una selección.
            Si aún estás definiendo el ambiente, cuéntanos qué época, espacio o
            materiales buscas y te ayudamos a elegir.
          </p>
          <Link className={styles.inlineLink} href="/catalogo">
            Explorar el catálogo <ArrowRight size={16} />
          </Link>
        </div>
        <div>
          <h3>Construcción a medida</h3>
          <p>
            Diseñamos y construimos decorados y estructuras efímeras. Partimos
            del espacio disponible y de lo que necesita la producción para
            decidir materiales, proporciones y acabados.
          </p>
          <Link className={styles.inlineLink} href="/portfolio">
            Ver nuestros proyectos <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
}
