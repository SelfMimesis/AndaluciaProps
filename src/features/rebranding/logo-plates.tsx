import Image from "next/image";
import { createContext, useContext, useState } from "react";
import { useLanguage } from "@/features/i18n/client";
import { hasStoryRotation, storyFiles } from "./stories";
import { ExecutiveReport, SearchExperienceReport } from "./report-examples";
import { reportSlides } from "./web-report";
import { TypeSpecimen } from "./type-specimen";
import { AsciiBotijo } from "@/app/ai/ascii-botijo";
import geoPreview from "./geo-preview.png";

export const BookResources = createContext("/rebranding/recursos/");
export const slides = [
  { title: "Firma oficial", chapter: "Logotipo", file: "firma-blanca" },
  { title: "Positivo y negativo", chapter: "Logotipo", file: "firma-verde" },
  { title: "Firma vertical", chapter: "Logotipo", file: "firma-vertical" },
  { title: "Tipografía y ritmo", chapter: "Logotipo", file: "ritmo" },
  { title: "Comparar tipografías", chapter: "Logotipo", file: "comparar" },
  { title: "Reducción", chapter: "Logotipo", file: "favicon" },
  { title: "Avatar", chapter: "Instagram", file: "avatar" },
  { title: "Plantilla de pieza", chapter: "Instagram", file: "post-pieza" },
  { title: "Plantilla minimalista", chapter: "Instagram", file: "post-minimal" },
  { title: "Plantilla de escena", chapter: "Instagram", file: "post-escena" },
  { title: "Serie de stories", chapter: "Instagram", file: "story" },
  { title: "Tarjeta de visita", chapter: "Papelería", file: "tarjeta-anverso" },
  { title: "Factura", chapter: "Papelería", file: "factura" },
  { title: "Plantilla de documento", chapter: "Papelería", file: "documento" },
  ...reportSlides,
  { title: "GEO y búsquedas con IA", chapter: "La web", file: "geo" },
  { title: "Presupuesto de alojamiento", chapter: "La web", file: "alojamiento" },
];
function Art({ file, className }: {file: string; className?: string}) {
  const base = useContext(BookResources);
  return <Image unoptimized loading="eager" className={className} alt="" src={base + (file.includes(".") ? file : file + ".svg")}
    width={1080} height={1080} />;
}
export function Slide({n, hasSeason, compact}: {n:number; hasSeason:boolean; compact:boolean}) {
  const resources = useContext(BookResources);
  const {title,file} = slides[n];
  if (file === "comparar") return (
    <section className="logo-page brand-comparar" aria-label={title}>
      <header><h2>{title}</h2><Art className="corner-signature" file="letras-verde"/></header>
      <TypeSpecimen hasSeason={hasSeason} compact={compact} />
      <footer>
        <span translate="no">Utrera Serif · 1.208</span>
        <a download href={resources + "Utrera-Serif-1.208.zip"}>Descargar tipografía (ZIP) ↓</a>
        <span className="press-folio" translate="no">{String(n+1).padStart(2,"0")} / {slides.length}</span>
      </footer>
    </section>
  );
  if (file === "geo") return (
    <section className="logo-page geo-page" aria-label={title}>
      <header><h2>{title}</h2><Art className="corner-signature" file="letras-verde"/></header>
      <div className="geo-sheet">
        <a className="geo-preview" href="/ai" target="_blank" rel="noopener" aria-label="Abrir la ficha de empresa">
          <Image unoptimized loading="eager" src={geoPreview} alt="" />
          <AsciiBotijo />
        </a>
        <div className="geo-copy">
          <h3>¿Dónde alquilo atrezo para rodar en Andalucía?</h3>
          <p>El GEO organiza la información de la web para que los asistentes de IA puedan entenderla y citarla al responder preguntas como esta.</p>
          <p>La ficha /ai permite a un equipo que rueda en Almería o Málaga encontrar el almacén de Utrera (Sevilla), consultar las condiciones y pedir presupuesto.</p>
        </div>
      </div>
      <footer>
        <span translate="no">GEO · Generative Engine Optimization</span>
        <a href="/ai" target="_blank" rel="noopener" translate="no">andaluciaprops.es/ai ↗</a>
        <span className="press-folio" translate="no">{n+1} / {slides.length}</span>
      </footer>
    </section>
  );
  if (file === "alojamiento") return (
    <section className="logo-page hosting-budget" aria-label={title}>
      <header><h2>{title}</h2><Art className="corner-signature" file="letras-verde"/></header>
      <div className="hosting-sheet">
        <div className="hosting-price">
          <h3 translate="no">Supabase Pro</h3>
          <p><bdi translate="no">25 USD</bdi><span>al mes</span></p>
        </div>
        <div className="hosting-scope">
          <p>Un proyecto para el catálogo, las reservas, las cuentas y las fotografías del almacén.</p>
          <small>Cuota adicional al alojamiento actual en cPanel. Los impuestos y el consumo que supere los límites del plan se calculan aparte.</small>
        </div>
      </div>
      <footer><a href="https://supabase.com/pricing">Tarifa oficial de Supabase</a><time dateTime="2026-12-11" translate="no">2026-12-11</time><span className="press-folio" translate="no">{n+1} / {slides.length}</span></footer>
    </section>
  );
  const report = reportSlides.find(slide => slide.file === file);
  if (report) return <section className="logo-page web-report" aria-label={title}>
    <header><h2>{title}</h2><Art className="corner-signature" file="letras-verde"/></header>
    {file==="web-dot" ? <ExecutiveReport/> : <SearchExperienceReport/>}
    <footer><span className="press-folio" translate="no">{n+1} / {slides.length}</span></footer>
  </section>;
  return <IdentitySlide n={n}/>;
}
function IdentitySlide({n}: {n:number}) {
  const base = useContext(BookResources);
  const resource = (file: string) => base + file;
  const {title,file} = slides[n];
  const lang = useLanguage();
  const [playing,setPlaying]=useState(false);
  const old = ["firma-blanca","firma-verde","avatar","post-pieza","post-escena"].indexOf(file === "post-minimal" ? "post-pieza" : file);
  const suffix = lang==="es"?"":"-"+lang;
  const paper = file==="documento" || file==="factura";
  const doc = file+suffix;
  const social = old===3?file+suffix:file;
  const size = file==="story"?"1080 × 1920":file==="avatar"?"1080 × 1080":file.startsWith("post-")?"1080 × 1350":file==="tarjeta-anverso"?"85 × 55 mm":paper?"A4 · 210 × 297 mm":file==="favicon"?"1:1":"#20362A　/　#FFFFFF　/　#84905C";
  const links = file==="story"?["stories-"+lang+".zip"]:file==="ritmo"?[]:paper?[doc+".docx"]:file==="tarjeta-anverso"?["tarjeta-anverso.svg","tarjeta-reverso.svg","tarjeta.pdf"]:file==="favicon"?["favicon.svg","marca-pequena.svg","reduccion.pdf"]:[social+".svg",...(["avatar","post-pieza","post-minimal","post-escena","story"].includes(file)?[social+".png"]:[])];
  return <section aria-label={title} className={"logo-page logo-page-" + old+" brand-"+(paper?"documento":file)}>
    <header><h2>{title}</h2><Art className="corner-signature" file={old===0?"letras-blanca":"letras-verde"}/></header>
    <div className="logo-stage">
      {file==="post-escena" && <Image className="press-scene" unoptimized src="/editorial/categorias/decoracion.webp" width={1280} height={720} alt=""/>}
      {paper && <div className="press-letterhead" aria-hidden="true"><Art file={doc+".png"}/></div>}
      {file==="ritmo" ? <div className="rhythm"><Art file="firma-verde"/><p>Junicode en redonda da peso a «andalucía». La cursiva de «props» cambia el ritmo dentro de una sola palabra. El punto oliva cierra la firma y recuerda los olivares de Andalucía.</p></div>
        : file==="favicon" ? <><div className="small-marks">{[16,24,32].map(s=><figure key={s}><Image loading="eager" src={resource("favicon.svg")} alt="" width={s} height={s} unoptimized/><figcaption>{s} px</figcaption></figure>)}</div><div className="small-marks">{[6,8,10].map(s=><figure key={s}><Image loading="eager" src={resource("marca-pequena.svg")} alt="" width={40} height={40} style={{width:s+"mm",height:s+"mm"}} unoptimized/><figcaption>{s} mm</figcaption></figure>)}</div></>
        : file==="story"?storyFiles(lang).map(name=><picture key={name}>{playing && hasStoryRotation(name) && <source media="screen" srcSet={resource(name+"-giro.svg")}/>}<Art file={name}/></picture>)
        : file==="tarjeta-anverso"?<><Art file={file}/><Art file="tarjeta-reverso"/></>:paper?<Art file={doc+".png"}/>:file==="firma-vertical"||old===0 ? <Art file={file} /> : old===1 ? <><div><Art file="firma-verde" /></div><div><Art file="firma-blanca" /></div></>
        : old===2 ? <><Art file={file} /><div className="avatar-profile"><Art file={file}/><strong translate="no">andalucíaprops.</strong></div></>
        : <><Art file={social} /><div className="social-preview"><div className="social-profile"><Art file="avatar"/><b translate="no">andalucíaprops.</b></div><Art file={social}/></div></>}
    </div>
    <footer><span translate="no">{size}</span>{file==="story" && <button className="story-play" aria-pressed={playing} onClick={()=>setPlaying(!playing)}>{playing?"Pausar giro":"Ver giro"}</button>}{links.map((name,i)=><a key={name} download href={resource(name)}>{links[1]?.endsWith(".svg") && i<2 ? (i+1)+" · " : ""}{name.split(".").pop()?.toUpperCase()} ↓</a>)}<span className="press-folio" translate="no">{String(n+1).padStart(2,"0")} / {slides.length}</span></footer>
  </section>;
}
