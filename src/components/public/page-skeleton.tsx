import catalog from "./catalog.module.css";
import s from "./page-skeleton.module.css";

function LoadingStatus() {
  return <span className={s.status} role="status">Cargando contenido…</span>;
}

export function CatalogSkeletonCards({ count = 12 }: { count?: number }) {
  return Array.from({ length: count }, (_, index) => (
    <div key={index} aria-hidden="true" className={s.card}>
      <div className={s.photo} data-image-loading="" />
      <div className={s.cardCaption} />
    </div>
  ));
}

export function CatalogLoading() {
  return (
    <section className={catalog.catalog} aria-busy="true">
      <header className={catalog.top}>
        <div className={catalog.title}><h1>Catálogo</h1></div>
        <div className={s.catalogStatus} role="status">Cargando contenido…</div>
        <div className={s.mobileSearch} aria-hidden="true" />
      </header>
      <div className={catalog.layout}>
        <div className={s.filters} aria-hidden="true"><div className={s.cardCaption} /></div>
        <div className={catalog.grid}><CatalogSkeletonCards /></div>
      </div>
    </section>
  );
}

export function PieceLoading() {
  return (
    <section className={s.page} aria-busy="true">
      <LoadingStatus />
      <div className={s.copy} aria-hidden="true">
        <div className={s.title} /><div className={s.line} /><div className={s.short} />
      </div>
      <div className={s.media} data-image-loading="" aria-hidden="true" />
    </section>
  );
}
