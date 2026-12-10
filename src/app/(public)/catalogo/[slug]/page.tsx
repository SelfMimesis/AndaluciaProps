import { notFound } from "next/navigation";
import { measurementConfig } from "@/features/measurement/config";
import { ProductMeasurement } from "@/features/measurement/product";
import Link from "next/link";
import { CatalogReturn } from "@/components/public/catalog-navigation";
import { getProduct, search, neighbors } from "@/features/catalog/repository";
import { emptyQuery, queryFrom, type Params } from "@/features/catalog/model";
import { Gallery } from "@/components/public/gallery";
import { SelectProduct } from "@/components/public/selection-controls";
import { ProductCard } from "@/components/public/cards";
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
  const { pickup, due } = queryFrom(await searchParams);
  if (!p) notFound();
  const { products } = await search(
    { ...emptyQuery, category: p.categories[0] || "" },
    5,
  );
  const adjacent = await neighbors(p.slug);
  const others = products.filter((r) => r.id !== p.id).slice(0, 4);
  return (
    <section className="section inner">
      {measurementConfig(process.env) && <ProductMeasurement id={p.id} />}
      <div className="actions">
        <CatalogReturn />
        {adjacent.before && (
          <Link className="textlink" href={"/catalogo/" + adjacent.before}>
            Pieza anterior
          </Link>
        )}
        {adjacent.after && (
          <Link className="textlink" href={"/catalogo/" + adjacent.after}>
            Pieza siguiente
          </Link>
        )}
      </div>
      <div className="detail">
        <Gallery images={p.images} name={p.name} />
        <div>
          <p className="eyebrow">{p.categories.join(" · ")}</p>
          <h1 className="piece-name" title={p.name}>{p.name}</h1>
          {p.sku && <p className="tiny">REF. {p.sku}</p>}
          {p.description && <p className="description">{p.description}</p>}
          <dl className="specs">
            {Object.entries({ ...p.attributes, ...p.dimensions })
              .filter(([, v]) => v != null && v !== "")
              .map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{String(v)}</dd>
                </div>
              ))}
          </dl>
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
      {others.length > 0 && (
        <>
          <h2>Piezas relacionadas</h2>
          <div className="productgrid">
            {others.map((r) => (
              <ProductCard key={r.id} product={r} />
            ))}
          </div>
        </>
      )}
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
  );
}
