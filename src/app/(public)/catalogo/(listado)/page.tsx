import { PageArrival } from "@/components/public/page-motion";
import Link from "next/link";
import { CatalogMeasurement } from "@/features/measurement/catalog";
import { measurementConfig } from "@/features/measurement/config";
import { Fragment } from "react";
import { SelectedColor } from "@/components/public/color-wheel";
import { ArrowLeft, ArrowRight, Search, X } from "lucide-react";
import { search, filters, pageSize } from "@/features/catalog/repository";
import {
  catalogUrl,
  categoryParts,
  queryFrom,
  toggleChoice,
  type Params,
} from "@/features/catalog/model";
import { CatalogStream } from "@/components/public/catalog-stream";
import { CategoryScroll } from "@/components/public/category-scroll";
import { filmGenre, stylePeriod } from "@/features/catalog/classification";
import { ProductCard } from "@/components/public/cards";
import {
  Choices,
  DateFilter,
  FilterGroup,
  FilterRail,
  HiddenQuery,
  Sort,
} from "@/components/public/catalog-filters";
import s from "@/components/public/catalog.module.css";
export async function generateMetadata({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const q = queryFrom(params);
  const filtered = Object.keys(params).some(k => k !== "pagina");
  const canonical = !filtered && q.page > 1 ? "/catalogo?pagina=" + q.page : "/catalogo";
  return {
    title: q.page > 1 && !filtered ? "Catálogo · Página " + q.page : "Catálogo",
    description: "Explora el mobiliario y atrezo de alquiler de Andalucía Props.",
    alternates: { canonical },
    openGraph: { title: "Catálogo de atrezo · Andalucía Props", url: canonical, type: "website", images: ["/sample/hero.webp"] },
    ...(filtered && { robots: { index: false, follow: true } }),
  };
}
export default async function Catalog({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const q = queryFrom(await searchParams);
  const [{ products, total }, options] = await Promise.all([
    search(q, q.page === 1 ? 2 * pageSize : pageSize),
    filters(),
  ]);
  const loadedPage = q.page === 1 ? 2 : q.page;
  const last = Math.ceil(total / pageSize);
  const roots = [
    ...new Set(options.categories.map((c) => categoryParts(c)[0])),
  ];
  const branch = categoryParts(q.category)[0];
  const children = options.categories.filter(
    (c) => c !== branch && categoryParts(c)[0] === branch,
  );
  const chips = [
    ...(q.q ? [{ label: q.q, href: catalogUrl(q, { q: "", page: 1 }) }] : []),
    ...(q.category
      ? [{ label: q.category, href: catalogUrl(q, { category: "", page: 1 }) }]
      : []),
    ...Object.entries(q.facets).filter(([k]) => k !== "Color").flatMap(([k, values]) =>
      values.map((v) => ({ label: v, href: toggleChoice(q, k, v) })),
    ),
    ...q.tags.map((v) => ({ label: v, href: toggleChoice(q, null, v) })),
    ...(q.pickup
      ? [
          {
            label: [q.pickup, q.due]
              .map((d) => d.split("-").reverse().join("/"))
              .join(" – "),
            href: catalogUrl(q, { pickup: "", due: "", page: 1 }),
          },
        ]
      : []),
  ];
  const groups = [...new Set(["Color", ...Object.keys(options.facets)])].sort(
    (a, b) =>
      Number(b === "Color") - Number(a === "Color") ||
      Number(b === "Material") - Number(a === "Material") ||
      Number(b === stylePeriod) - Number(a === stylePeriod) ||
      a.localeCompare(b, "es"),
  );
  return (
    <section className={s.catalog}>
      <PageArrival path="/catalogo" />
      {measurementConfig(process.env) && <CatalogMeasurement query={q} total={total}
        root={roots.includes(branch) ? branch : ""} />}
      <header className={s.top}>
        <div className={s.title}>
          <h1>Catálogo</h1>
          <span>
            {total} {total === 1 ? "pieza" : "piezas"}
          </span>
        </div>
        <form className={s.search} action="/catalogo" role="search" key={q.q}>
          <HiddenQuery q={q} omit={["q"]} />
          <input
            name="q"
            type="search"
            autoComplete="off"
            enterKeyHint="search"
            aria-label="Nombre, material o estilo"
            placeholder="Nombre, material o estilo"
            defaultValue={q.q}
            maxLength={150}
          />
          <button aria-label="Aplicar búsqueda">
            <Search size={18} />
          </button>
        </form>
        <Sort key={q.sort} q={q} />
      </header>
      <div className={s.layout}>
        <FilterRail count={chips.length + Number(!!q.facets.Color?.length)} total={total}>
          <FilterGroup label="Categorías">
            <CategoryScroll>
              <Link
                scroll={false}
                href={catalogUrl(q, { category: "", page: 1 })}
                aria-current={!q.category ? "true" : undefined}
              >
                Todas las piezas
              </Link>
              {roots.map((root) => (
                <div key={root}>
                  <Link
                    scroll={false}
                    href={catalogUrl(q, { category: root, page: 1 })}
                    prefetch={false}
                    data-branch={root === branch}
                    aria-current={root === q.category ? "true" : undefined}
                  >
                    {root}
                  </Link>
                  {root === branch &&
                    children.map((c) => (
                      <Link
                        scroll={false}
                        className={s.sub}
                        key={c}
                        href={catalogUrl(q, { category: c, page: 1 })}
                        prefetch={false}
                        aria-current={q.category === c ? "true" : undefined}
                      >
                        {categoryParts(c).slice(1).join(" / ")}
                      </Link>
                    ))}
                </div>
              ))}
            </CategoryScroll>
          </FilterGroup>
          {groups.map((group) => (<Fragment key={group}>
            <FilterGroup
              key={group}
              label={group}
            >
              {group === filmGenre && !options.facets[group]?.length
                ? <p className={s.emptyGenre}>Aún no hay piezas clasificadas por género.</p>
                : <Choices q={q} group={group} values={options.facets[group] || []} />}
            </FilterGroup>
            {group === "Color" && <SelectedColor q={q}/>}
          </Fragment>))}
          {!!options.tags.length && (
            <FilterGroup label="Etiquetas">
              <Choices q={q} group={null} values={options.tags} />
            </FilterGroup>
          )}
          <FilterGroup label="Disponibilidad">
            <DateFilter key={q.pickup + q.due} q={q} />
          </FilterGroup>
        </FilterRail>
        <div className={s.results}>
          {!!chips.length && (
            <div className={s.active} aria-label="Filtros activos">
              {chips.map((chip) => (
                <Link
                  key={chip.href}
                  scroll={false}
                  href={chip.href}
                  aria-label={"Quitar filtro " + chip.label}
                >
                  {chip.label}
                  <X size={12} />
                </Link>
              ))}
              <Link className={s.reset} href="/catalogo">
                Limpiar filtros
              </Link>
            </div>
          )}
          {products.length ? (
            <CatalogStream query={q} localMedia={!!process.env.AP_LOCAL_MEDIA_ROOT || process.env.AP_REVISION_LIVE === "1"} key={JSON.stringify([catalogUrl(q), products.map(p=>p.id), total])} ids={products.map(p=>p.id)} url={catalogUrl(q)} firstPage={loadedPage} more={loadedPage < last}>
              {products.map((p, index) => (
                <ProductCard key={p.id} product={p} priority={index === 0}
                  query={{ ...q, page: q.page + Math.floor(index / pageSize) }} />
              ))}
            </CatalogStream>
          ) : (
            <div className={s.empty}>
              <h2>Sin piezas en esta búsqueda</h2>
              <p>
                {q.pickup
                  ? "Prueba con otras fechas o cambia los filtros de búsqueda."
                  : "Prueba a quitar algún filtro o a cambiar el texto de búsqueda."}
              </p>
              <Link href="/catalogo" className="textlink">
                Ver todo el catálogo <ArrowRight size={14} />
              </Link>
            </div>
          )}
          {last > 1 && (
            <noscript><nav className="pagination" aria-label="Páginas">
              {q.page > 1 && (
                <Link href={catalogUrl(q, { page: q.page - 1 })}>
                  <ArrowLeft size={14} /> Anterior
                </Link>
              )}
              <span>
                {q.page === 1 && last > 1 ? "Páginas 1–2" : `Página ${q.page}`} de {last}
              </span>
              {loadedPage < last && (
                <Link href={catalogUrl(q, { page: loadedPage + 1 })}>
                  Siguiente <ArrowRight size={14} />
                </Link>
              )}
            </nav></noscript>
          )}
        </div>
      </div>
    </section>
  );
}
