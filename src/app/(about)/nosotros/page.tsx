import { PageArrival } from "@/components/public/page-motion";
import { ContentImage } from "@/components/public/content-image";
import { AboutTile } from "@/components/public/about-tile";
import { PencilUnderline } from "@/components/public/pencil-underline";
import { EditorialMeasurement } from "@/features/measurement/editorial";
import { measurementConfig } from "@/features/measurement/config";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { EditorialPhoto } from "@/components/public/editorial-photo";
import { SceneGallery } from "@/components/public/scene-gallery";
import { BrandStrip } from "@/components/public/brand-strip";
import { WorkProcess } from "@/components/public/work-process";
import { editorial } from "@/features/catalog/repository";
import { archive, team } from "@/features/editorial/archive";
import posters from "../../../../data/project-posters.json";
import { getSettings } from "@/features/editorial/settings";
import { companyCopy } from "@/features/i18n/company-copy";
import styles from "@/features/editorial/editorial.module.css";

export const metadata = {
  title: "Nosotros",
  description:
    "Del taller de Utrera al plató. Conoce al equipo de Andalucía Props y explora sus proyectos de carpintería, ambientación y dirección de arte.",
  alternates: { canonical: "/nosotros" },
  openGraph: {
    title: "El equipo y sus proyectos · Andalucía Props",
    url: "/nosotros",
    images: [archive.props.src],
  },
};

const scenes = posters.map(({ title, src, width, height, original }) => ({
  src, width, height, original, caption: title, alt: title,
}));
const chapters = [
  { section: "equipo", title: "Conoce al equipo", short: "El equipo" },
  { section: "como-trabajamos", title: "Cómo trabajamos", short: "Proceso" },
  { section: "proyectos", title: "Ver nuestros proyectos", short: "Proyectos" },
];
const processSteps = [
  { title: "Leemos el guion", body: companyCopy.brief.es, photo: archive.set },
  { title: "Elegimos las piezas", body: companyCopy.rental.es, photo: archive.props },
  { title: "Construimos a medida", body: companyCopy.construction.es, photo: archive.exterior },
  { title: "Vestimos la escena", body: companyCopy.dressing.es, photo: archive.monitors },
];

export default async function About() {
  const [{ value }, projects] = await Promise.all([getSettings(), editorial("projects")]);
  const bios = [value.sergio, value.nuria, value.vanesa];
  return (
    <div className={styles.shell} data-recordable={!projects.some(project => project.cover_path) || undefined}>
      {measurementConfig(process.env)?.clarity && <EditorialMeasurement />}
      <section className={styles.aboutLead} aria-labelledby="about-heading">
        <PageArrival path="/nosotros" />
        <AboutTile />
        <div className={styles.coverContent}>
          <p className={styles.kicker}>Nosotros</p>
          <div className={styles.coverStory}>
            <h1 data-arrival-lines className={styles.title} id="about-heading">
              <span>Del taller</span>{" "}<PencilUnderline>a escena.</PencilUnderline>
            </h1>
            <p data-arrival-copy className={styles.lede}>{value.about}</p>
          </div>
          <nav data-arrival-copy className={styles.chapterLinks} aria-label="Nosotros">
            {chapters.map(({ section, title, short }) => (
              <a key={section} className={styles.inlineLink} href={`#${section}`}>
                <span className={styles.chapterFull}>{title}</span>
                <span className={styles.chapterShort}>{short}</span>
                <ArrowDown size={16} aria-hidden="true" />
              </a>
            ))}
          </nav>
        </div>
      </section>
      <section
        className={styles.teamSection}
        id="equipo"
        aria-labelledby="team-heading"
      >
        <header data-section-reveal className={styles.teamIntro}>
          <h2 id="team-heading">El equipo</h2>
          <p>{companyCopy.team.es}</p>
        </header>
        <div className={styles.teamGrid}>
          {team.map((person, index) => (
            <article data-section-reveal className={styles.person} key={person.name}>
              <div className={styles.role}>
                <span>{person.role}</span>
                <bdi aria-hidden="true">{String(index + 1).padStart(2, "0")}</bdi>
              </div>
              <div className={styles.portrait}>
                <ContentImage
                  src={person.photo.src}
                  alt={person.photo.alt}
                  width={person.photo.width}
                  height={person.photo.height}
                  sizes="(max-width: 699px) 90vw, min(29vw, 512px)"
                  quality={85}
                />
              </div>
              <h3 translate="no">{person.name}</h3>
              <p className={styles.personBio}>{bios[index]}</p>
            </article>
          ))}
        </div>
      </section>
      <div className={styles.services}>
        <WorkProcess steps={processSteps.map(({ title, body, photo }) => ({
          title, body,
          photograph: <EditorialPhoto photo={photo} sizes="(max-width: 699px) 90vw, (max-width: 999px) 42vw, min(31vw, 480px)" />,
        }))}>
          <BrandStrip />
          <nav data-section-reveal className={styles.serviceLinks} aria-labelledby="service-heading">
            <Link className={styles.inlineLink} href="/catalogo">Explorar el catálogo <ArrowRight size={16} /></Link>
            <a className={styles.inlineLink} href="#proyectos">Ver nuestros proyectos <ArrowDown size={16} /></a>
          </nav>
        </WorkProcess>
      </div>
      <section id="proyectos" className={styles.projects} aria-labelledby="project-heading">
        <div className={styles.archiveSpread}>
          <header data-section-reveal className={styles.projectHeading}>
            <h2 id="project-heading">Nuestros proyectos.</h2>
            <p className={styles.lede}>{value.projects}</p>
          </header>
          <SceneGallery photos={scenes} />
          {projects.length > 0 && (
            <section className={styles.published} aria-label="Proyectos publicados">
              {projects.map(project => (
                <article key={project.id}>
                  {project.cover_path && <ContentImage unoptimized src={"/media/" + project.cover_path}
                    width={1400} height={900} alt={project.title} />}
                  <div>
                    <h3>{project.title}</h3>
                    {project.body && <p>{project.body}</p>}
                  </div>
                </article>
              ))}
            </section>
          )}
          <div data-section-reveal className={styles.nextStep}>
            <p>¿Qué estás preparando?</p>
            <Link className={styles.inlineLink} href="/contacto">
              Contactar con el equipo <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
