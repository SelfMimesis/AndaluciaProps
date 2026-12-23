import Image from "next/image";

export function ExecutiveReport() {
  return <div className="report-example executive-example">
    <article className="mail-proof">
      <div className="mail-banner">
        <strong translate="no">Dot</strong>
        <span className="hello-note">¡Hola!</span>
        <Image src="/marca/dot-correo.png" width={238} height={234} alt="Dot" unoptimized />
      </div>
      <div className="mail-body">
        <small>30 de noviembre · Informe de muestra</small>
        <h3>Noviembre en el almacén</h3>
        <p>Este mes recibimos 30 solicitudes de presupuesto desde la web. En octubre fueron 24.</p>
        <span className="mail-cta">Ver el informe</span>
      </div>
    </article>
    <div className="report-reading">
      <small>Dirección · Datos simulados</small>
      <h3>Seis solicitudes más</h3>
      <p>De 50 solicitudes iniciadas en noviembre, se enviaron 30 (60 %). En octubre se enviaron 24 de 48 (50 %).</p>
      <p><b>Decisión del mes.</b> Revisar en qué paso se interrumpieron las otras 20 solicitudes antes de cambiar el formulario.</p>
      <aside>En el piloto, Dot prepararía el correo con cifras agregadas de GA4. El equipo revisaría los datos antes del envío.</aside>
    </div>
  </div>;
}

export function SearchExperienceReport() {
  return <div className="report-example experience-example">
    <figure className="heat-proof">
      <div className="heat-screen">
        <Image src="/marca/portada-muestra.jpg" alt="Portada con un mapa de clics simulado sobre Explorar el catálogo y Ver el catálogo." width={1180} height={800} unoptimized/>
        <i className="hotspot hot-first" aria-hidden="true"/><i className="hotspot hot-second" aria-hidden="true"/>
      </div>
      <figcaption><span>Portada · Mapa simulado</span><span className="heat-scale">Menos clics <i/> Más clics</span></figcaption>
    </figure>
    <div className="report-reading">
      <small>Noviembre · Datos simulados</small>
      <h3>Qué atrae las visitas y dónde hacen clic</h3>
      <p><b>SEO.</b> En este ejemplo, la portada apareció 2000 veces en Google y recibió 80 clics (4 %). Search Console permite revisar qué búsquedas trajeron esas visitas.</p>
      <p><b>UX.</b> De 100 clics simulados, 62 recaen en «Explorar el catálogo» y 23 en «Ver el catálogo», junto a las categorías. Probaríamos si «Ver todas las piezas» aclara el destino del segundo enlace.</p>
      <aside>La portada está excluida de las grabaciones de Clarity. Los puntos de calor ilustran una hipótesis de diseño.</aside>
    </div>
  </div>;
}
