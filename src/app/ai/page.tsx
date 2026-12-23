import Link from "next/link";
import { formats, organization, services } from "@/features/editorial/public-profile";
import { rentalSteps } from "@/features/editorial/rental-steps";
import { LanguageSelect } from "@/features/i18n/language-select";
import { companyCopy } from "@/features/i18n/company-copy";
import { AsciiBotijo } from "./ascii-botijo";
import s from "./profile.module.css";

export const metadata = {
  title: "Ficha de empresa",
  description: companyCopy.profile.es,
  alternates: { canonical: "/ai", types: { "text/markdown": "/index.md" } },
};

export default async function Profile() {
  const org = await organization();
  const schema = {
    "@context": "https://schema.org", "@type": "AboutPage",
    "@id": org.subjectOf["@id"], url: org.subjectOf["@id"], name: org.name, mainEntity: org,
  };
  return <main className={s.page} id="contenido">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    <header>
      <Link href="/" prefetch={false} translate="no" dir="ltr">andalucía<i>props</i><b>.</b></Link>
      <span translate="no" dir="ltr">/ai</span>
      <LanguageSelect />
    </header>
    <div className={s.grid}>
      <aside aria-hidden="true"><AsciiBotijo /></aside>
      <article>
        <p className={s.label}>Ficha de empresa</p>
        <h1 translate="no">{org.name}</h1>
        <p className={s.lead}>{org.description}</p>
        {services.map(service => <section key={service.title}>
          <h2>{service.href ? <a href={service.href}>{service.title}</a> : service.title}</h2>
          <p>{service.text}</p>
        </section>)}
        <section>
          <h2>Cómo alquilar</h2>
          <ol>{rentalSteps.map(step => <li key={step.title}>{step.text}</li>)}</ol>
        </section>
        <section>
          <h2><a href="/contacto">Contacto</a></h2>
          <address translate="no">
            <a href={"mailto:" + org.email}>{org.email}</a>
            <a href={"tel:" + org.telephone.replace(/[^+\d]/g, "")}><bdi>{org.telephone}</bdi></a>
            <a href="/contacto">{org.address}</a>
          </address>
        </section>
        <section>
          <h2>Archivos para agentes</h2>
          <div className={s.files} translate="no" dir="ltr">
            {formats.map(file => <a key={file} href={"/" + file}>{file}</a>)}
          </div>
        </section>
      </article>
    </div>
  </main>;
}
