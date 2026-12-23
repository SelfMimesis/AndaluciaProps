import { PageArrival } from "@/components/public/page-motion";
import { ContentImage } from "@/components/public/content-image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { caballeAlbum, departments, type Department } from "@/features/editorial/departments";
import { DepartmentSequence } from "./department-sequence";
import { DepartmentDrawing } from "./department-drawing";
import { DrawingArchive } from "./drawing-archive";
import { DepartmentScene } from "./department-scene";
import styles from "./department-page.module.css";

export function departmentMetadata(key: Department) {
  const { title, intro, film } = departments[key];
  return {
    title, description: intro, alternates: { canonical: `/${key}` },
    openGraph: { title, description: intro, url: `/${key}`, images: [film.poster] },
  };
}

export function DepartmentPage({ department }: { department: Department }) {
  const { title, intro, film, filmAlt, credit, services, storyLabel, storyTitle, storyIntro, chapters, workshopIntro, workshopPhoto } = departments[department];
  const construction = department === "decorados";
  const study = (
    <figure className={styles.study}>
      <ContentImage src={workshopPhoto.src} width={workshopPhoto.width} height={workshopPhoto.height}
        alt={workshopPhoto.alt} sizes={construction ? "(max-width:760px) 90vw, (max-width:1100px) 100vw, min(62vw, 1060px)" : "(max-width:760px) 90vw, 36vw"} />
      {!construction && <>
        <DepartmentDrawing department={department} />
        <figcaption>Textiles en escena</figcaption>
      </>}
    </figure>
  );
  const contact = <Link className={styles.link} href="/contacto">Contactar con el equipo <ArrowUpRight aria-hidden="true" size={18} /></Link>;
  const header = (
    <header className={styles.hero} aria-labelledby="departamento-titulo">
      <PageArrival path={"/" + department} />
      <DepartmentScene key={department} construction={construction} src={film.src} poster={film.poster} width={film.width} height={film.height} alt={filmAlt} />
      <div className={styles.opening}>
        <p className={styles.kicker}>Taller de Utrera</p>
        <h1 id="departamento-titulo">{title}</h1>
        <p data-arrival-copy className={styles.heroIntro}>{intro}</p>
      </div>
      <div className={styles.credit}><span>{construction ? "Boceto escenográfico" : "Taller de costura"}</span><cite translate="no">{credit}</cite></div>
    </header>
  );
  return (
    <article className={styles.page} data-department={department}>
      <div data-film-track="" className={styles.filmTrack}>{header}</div>
      <section className={styles.work} aria-labelledby="taller-titulo">
        <div className={styles.workIntro}>
          <h2 id="taller-titulo">{construction ? "En el taller" : "El taller de sastrería"}</h2>
          <p>{workshopIntro}</p>
          {!construction && study}
        </div>
        {construction && study}
        <div className={styles.services}>
          {services.map(([heading, body]) => (
            <section data-section-reveal key={heading}><h3>{heading}</h3><p>{body}</p></section>
          ))}
          {construction ? <div className={styles.workFoot}>{contact}<DepartmentDrawing department={department} /></div> : contact}
        </div>
      </section>
      <section id="cuaderno" className={styles.story} aria-labelledby="cuaderno-titulo">
        {construction ? (
          <div className={styles.drawingBoard}>
            <div className={styles.bannerPhoto}>
              <ContentImage src="/editorial/del-plano-al-rodaje.jpg" alt="" fill sizes="(max-width:760px) 1120px, min(100vw, 1664px)" />
            </div>
            <div className={styles.bannerCopy}>
              <p className={styles.kicker}>{storyLabel}</p>
              <h2 id="cuaderno-titulo">{storyTitle}</h2>
              <p>{storyIntro}</p>
              <SetElevation />
            </div>
          </div>
        ) : (
          <div className={styles.storyHead}>
            <div><p className={styles.kicker}>{storyLabel}</p><h2 id="cuaderno-titulo">{storyTitle}</h2></div>
            <p className={styles.standfirst}>{storyIntro}</p>
          </div>
        )}
        <DepartmentSequence chapters={chapters} />
      </section>
      {construction && <DrawingArchive sheets={caballeAlbum} />}
    </article>
  );
}

// Front elevation of a stage flat with a double door, fanlight and dimension lines.
function SetElevation() {
  return (
    <svg className={styles.elevation} viewBox="0 0 440 112" fill="none" stroke="currentColor"
      strokeWidth="1" aria-hidden="true" focusable="false">
      <path opacity=".6" strokeDasharray="4 4" d="M5 38H435M5 94H435M220 0V111M55 8V111M385 8V111" />
      <path pathLength="1" d="M34 94H406M55 94V33H161L220 7L279 33H385V94M48 33H162L220 13L278 33H392M55 38H385M160 33V94M280 33V94" />
      <path pathLength="1" d="M190 94V49A30 30 0 0 1 250 49V94M196 94V49A24 24 0 0 1 244 49V94M196 49H244M220 25V94M203 32L220 49L237 32M201 55H215V86H201ZM225 55H239V86H225Z" />
      <path pathLength="1" d="M79 94V48H136V94M79 62H136M98 48V94M117 48V94M304 94V48H361V94M304 62H361M323 48V94M342 48V94" />
      <path pathLength="1" d="M47 104H393M51 108L59 100M156 108L164 100M276 108L284 100M381 108L389 100M160 96V110M280 96V110M24 28V100M20 37L28 29M20 98L28 90M14 33H43M412 28V100M408 37L416 29M408 98L416 90M397 33H424" />
    </svg>
  );
}
