import Link from "next/link";
import { Search, X, ArrowRight, SlidersHorizontal } from "lucide-react";
import { search, filters, pageSize } from "@/features/catalog/repository";
import { catalogUrl, queryFrom, type Params } from "@/features/catalog/model";
import { ProductCard } from "@/components/public/cards";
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
  const last = Math.max(1, Math.ceil(total / pageSize));
  const chips = [
    ...(q.q ? [[q.q, catalogUrl(q, { q: "", page: 1 })]] : []),
    ...(q.category
      ? [[q.category, catalogUrl(q, { category: "", page: 1 })]]
      : []),
    ...Object.entries(q.facets).map(([k, v]) => [
      v,
      catalogUrl(q, {
        facets: Object.fromEntries(
          Object.entries(q.facets).filter(([key]) => key !== k),
        ),
        page: 1,
      }),
    ]),
  ];
  return (
    <section className="section inner">
      <span className="eyebrow">
        <span /> ARCHIVO DE OBJETOS
      </span>
      <h1>
        El <em>catálogo</em>
      </h1>
      <form className="catalogfilters" key={catalogUrl(q)}>
        <div className="searchfield">
          <Search size={17} />
          <input
            name="q"
            aria-label="Buscar por nombre o referencia"
            placeholder="Busca por nombre o referencia"
            defaultValue={q.q}
            maxLength={150}
          />
        </div>
        <label>
          Categoría
          <select name="categoria" defaultValue={q.category}>
            <option value="">Todas las categorías</option>
            {options.categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        {Object.entries(options.facets).map(([k, vs]) => (
          <label key={k}>
            {k}
            <select name={"a." + k} defaultValue={q.facets[k] || ""}>
              <option value="">Todos</option>
              {vs.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
        <label>
          Orden
          <select name="orden" defaultValue={q.sort === "name" ? "nombre" : ""}>
            <option value="">Incorporación reciente</option>
            <option value="nombre">Nombre A–Z</option>
          </select>
        </label>
        <button className="darkbutton">
          <SlidersHorizontal size={15} /> Aplicar
        </button>
      </form>
      <div className="results">
        <span>
          {total} {total === 1 ? "pieza" : "piezas"}
        </span>
        {chips.map(([v, h], i) => (
          <Link
            className="chip"
            href={h}
            key={i}
            aria-label={"Quitar filtro " + v}
          >
            {v} <X size={12} />
          </Link>
        ))}
        {chips.length > 0 && (
          <Link className="underline" href="/catalogo">
            Limpiar filtros
          </Link>
        )}
      </div>
      <div className="productgrid">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
      {!products.length && (
        <div className="empty">
          <h2>Sin piezas en esta búsqueda</h2>
          <Link className="textlink" href="/catalogo">
            Volver al catálogo <ArrowRight size={16} />
          </Link>
        </div>
      )}
      {last > 1 && (
        <nav className="pagination" aria-label="Páginas">
          {q.page > 1 && (
            <Link href={catalogUrl(q, { page: q.page - 1 })}>← Anterior</Link>
          )}
          <span>
            Página {q.page} de {last}
          </span>
          {q.page < last && (
            <Link href={catalogUrl(q, { page: q.page + 1 })}>Siguiente →</Link>
          )}
        </nav>
      )}
    </section>
  );
}
