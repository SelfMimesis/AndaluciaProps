import s from "@/components/public/catalog.module.css";
export default function Loading() {
  return (
    <section className={s.catalog} aria-busy="true">
      <header className={s.top}><div className={s.title}><h1>Catálogo</h1></div></header>
      <p role="status">Consultando el archivo…</p>
    </section>
  );
}
