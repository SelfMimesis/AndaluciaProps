import Link from "next/link";
import { ArrowLeft, ArrowRight, Search, X } from "lucide-react";
import { search, filters, pageSize } from "@/features/catalog/repository";
import {
  catalogUrl,
  categoryParts,
  queryFrom,
  toggleChoice,
  type Params,
} from "@/features/catalog/model";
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
export const metadata = {
  title: "Catálogo",
  alternates: { canonical: "/catalogo" },
};
export default async function Catalog({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const q = queryFrom(await searchParams);
  const [{ products, total }, options] = await Promise.all([
    search(q),
    filters(),
  ]);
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
    ...Object.entries(q.facets).flatMap(([k, values]) =>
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
  const groups = Object.keys(options.facets).sort(
    (a, b) =>
      Number(b === "Color") - Number(a === "Color") ||
      Number(b === "Material") - Number(a === "Material") ||
      a.localeCompare(b, "es"),
  );
  return (
    <section className={s.catalog}>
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
            aria-label="Buscar por nombre o referencia"
            placeholder="Buscar por nombre, material o referencia"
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
        <FilterRail count={chips.length} total={total}>
          <FilterGroup label="Categorías">
            <nav aria-label="Categorías del catálogo" className={s.categories}>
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
            </nav>
          </FilterGroup>
          {groups.map((group) => (
            <FilterGroup
              key={group}
              label={group === "Epoca/Estilo" ? "Época / Estilo" : group}
              open={
                ["color", "material"].includes(group.toLowerCase()) ||
                !!q.facets[group]?.length
              }
            >
              <Choices q={q} group={group} values={options.facets[group]} />
            </FilterGroup>
          ))}
          {!!options.tags.length && (
            <FilterGroup label="Etiquetas">
              <Choices q={q} group={null} values={options.tags} />
            </FilterGroup>
          )}
          <FilterGroup label="Disponibilidad" open={!!q.pickup}>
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
            <div className={s.grid}>
              {products.map((p) => (
                <ProductCard key={p.id} product={p} query={q} />
              ))}
            </div>
          ) : (
            <div className={s.empty}>
              <h2>Sin piezas en esta búsqueda</h2>
              <p>
                {q.pickup
                  ? "Solo se incluyen piezas con existencias verificadas para esas fechas."
                  : "Prueba a quitar algún filtro o a cambiar el texto de búsqueda."}
              </p>
              <Link href="/catalogo" className="textlink">
                Ver todo el catálogo <ArrowRight size={14} />
              </Link>
            </div>
          )}
          {last > 1 && (
            <nav className="pagination" aria-label="Páginas">
              {q.page > 1 && (
                <Link href={catalogUrl(q, { page: q.page - 1 })}>
                  <ArrowLeft size={14} /> Anterior
                </Link>
              )}
              <span>
                Página {q.page} de {last}
              </span>
              {q.page < last && (
                <Link href={catalogUrl(q, { page: q.page + 1 })}>
                  Siguiente <ArrowRight size={14} />
                </Link>
              )}
            </nav>
          )}
        </div>
      </div>
    </section>
  );
}
