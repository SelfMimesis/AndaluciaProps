import { PageArrival } from "@/components/public/page-motion";
import { ContentBoundary } from "@/components/public/content-boundary";
import { notFound } from "next/navigation";
import { measurementConfig } from "@/features/measurement/config";
import { ProductMeasurement } from "@/features/measurement/product";
import Link from "next/link";
import { CatalogReturn } from "@/components/public/catalog-navigation";
import { getProduct, search, neighbors } from "@/features/catalog/repository";
import { catalogUrl, emptyQuery, queryFrom, type Params } from "@/features/catalog/model";
import { Gallery } from "@/components/public/gallery";
import { SelectProduct } from "@/components/public/selection-controls";
import { ProductGallery } from "@/components/public/product-gallery";
import s from "./piece.module.css";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const p = await getProduct(slug);
  return p
    ? {
        title: p.name,
        description: p.description?.slice(0, 155) || p.name,
        alternates: { canonical: "/catalogo/" + slug },
        openGraph: {
          title: p.name,
          url: "/catalogo/" + p.slug,
          description: p.description?.slice(0, 155) || p.name,
          images: p.images.slice(0, 1).map((i) => i.src),
        },
      }
    : {};
}
export default async function Detail({
  params,
  searchParams,
}: Props & { searchParams: Promise<Params> }) {
  const p = await getProduct((await params).slug);
  const query = queryFrom(await searchParams);
  if (!p) notFound();
  return <ContentBoundary piece><PieceContent p={p} query={query} /></ContentBoundary>;
}

async function PieceContent({ p, query }: {
  p: NonNullable<Awaited<ReturnType<typeof getProduct>>>; query: ReturnType<typeof queryFrom>;
}) {
  const { pickup, due } = query;
  const [{ products }, adjacent] = await Promise.all([search(
    { ...emptyQuery, category: p.categories[0] || "" },
    11,
  ), neighbors(p.slug, query)]);
  const others = products.filter((r) => r.id !== p.id).slice(0, 10);
  const facts = Object.entries({ ...p.attributes, ...p.dimensions }).filter(([,v]) => v != null && v !== "");
  return (
    <>
    <section className={s.page}>
      <PageArrival path={"/catalogo/" + p.slug} />
      {measurementConfig(process.env) && <ProductMeasurement id={p.id} />}
      <nav className={s.nav} aria-label="Catálogo">
        <CatalogReturn href={catalogUrl(query)} />
        {adjacent.before && (
          <Link className="textlink" href={adjacent.before}>
            Pieza anterior
          </Link>
        )}
        {adjacent.after && (
          <Link className="textlink" href={adjacent.after}>
            Pieza siguiente
          </Link>
        )}
      </nav>
      <div className={s.spread}>
        <Gallery images={p.images} name={p.name} />
        <div className={s.info}>
          <header className={s.record}>
          <div className={s.meta}><span>{p.categories.join(" · ")}</span>{p.sku && <span>Ref. {p.sku}</span>}</div>
          <h1>{p.name}</h1>
          {p.description && <p data-reload-copy className={s.description}>{p.description}</p>}
          {facts.length > 0 && (
            <dl className={s.facts} aria-label="Ficha técnica">
              {facts.map(([key, value]) => (
                <div data-arrival-row key={key}><dt>{key}</dt><dd>{String(value)}</dd></div>
              ))}
            </dl>
          )}
          </header>
          <SelectProduct
            dates={pickup && due ? { pickup, due } : undefined}
            product={{
              id: p.id,
              slug: p.slug,
              name: p.name,
              image: p.images[0]?.src ?? null,
            }}
          />

        </div>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name: p.name,
            sku: p.sku,
            description: p.description,
            image: p.images.map(
              (i) =>
                new URL(
                  i.src,
                  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
                ).href,
            ),
          }).replace(/</g, "\\u003c"),
        }}
      />
    </section>
    <ProductGallery id="piezas-relacionadas" layout="full-width" title="Piezas relacionadas" products={others} />
    </>
  );
}
