import Image from "next/image";
import { EditorialMeasurement } from "@/features/measurement/editorial";
import { measurementConfig } from "@/features/measurement/config";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { editorial } from "@/features/catalog/repository";
import { archive } from "@/features/editorial/archive";
import { SceneGallery } from "@/components/public/scene-gallery";
import styles from "@/features/editorial/editorial.module.css";

export const metadata = {
  title: "Proyectos",
  description:
    "Fotografías de escenografías, ambientación y trabajo en plató del portfolio de Andalucía Props.",
  alternates: { canonical: "/portfolio" },
  openGraph: {
    title: "Proyectos · Andalucía Props",
    url: "/portfolio",
    images: [archive.exterior.src],
  },
};
import { getSettings } from "@/features/editorial/settings";
export default async function Projects() {
  const { value } = await getSettings();
  const projects = await editorial("projects");
  const photos = [
    archive.exterior,
    archive.monitors,
    archive.interior,
    archive["blue-room"],
    archive.set,
    archive.props,
  ];
  return (
    <div className={styles.shell} data-recordable={!projects.some(project => project.cover_path) || undefined}>
      {measurementConfig(process.env)?.clarity && <EditorialMeasurement />}
      <div className={styles.projectHeading}>
        <div>
          <p className="eyebrow">
            <span /> Portfolio
          </p>
          <h1 className={styles.title}>
            Nuestros proyectos.
          </h1>
        </div>
        <p className={styles.lede}>{value.projects}</p>
      </div>
      {projects.length > 0 && (
        <section className={styles.published} aria-label="Proyectos publicados">
          {projects.map((p) => (
            <article key={p.id}>
              <h2>{p.title}</h2>
              {p.cover_path && (
                <Image
                  unoptimized
                  src={"/media/" + p.cover_path}
                  width={1400}
                  height={900}
                  alt={p.title}
                />
              )}
              {p.body && <p>{p.body}</p>}
            </article>
          ))}
        </section>
      )}
      <section aria-label="Archivo fotográfico de Andalucía Props">
        <SceneGallery photos={photos} />
      </section>
      <div className={styles.nextStep}>
        <p>¿Estás preparando un rodaje?</p>
        <Link className={styles.inlineLink} href="/contacto">
          Contactar con el equipo <ArrowUpRight size={16} />
        </Link>
      </div>
    </div>
  );
}
