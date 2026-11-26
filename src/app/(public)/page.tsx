import Image from "next/image";
import Link from "next/link";
import { configured } from "@/lib/supabase";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { sample, search } from "@/features/catalog/repository";
import { emptyQuery } from "@/features/catalog/model";
import { Hero } from "@/components/public/hero";
import { ProductCard } from "@/components/public/cards";
export const metadata = { alternates: { canonical: "/" } };
import { featuredCategories } from "@/features/catalog/featured";
export default async function Home() {
  const [{ hero }, { products }, featured] = await Promise.all([
    sample(),
    search(emptyQuery, 4),
    featuredCategories(),
  ]);
  return (
    <>
      <Hero photo={hero} />
      <section className="section" id="categorias">
        <div className="sectionhead">
          <div>
            <p className="eyebrow">
              <span /> EL CATÁLOGO
            </p>
            <h2>
              Explora por <em>categoría</em>
            </h2>
          </div>
          <Link className="textlink" href="/catalogo">
            Ver todo el catálogo <ArrowRight size={16} />
          </Link>
        </div>
        <div className="categorygrid">
          {featured.map((c) => (
            <Link
              className="categorycard"
              key={c.name}
              href={"/catalogo?categoria=" + encodeURIComponent(c.name)}
            >
              {c.src && (
                <div className="categoryimg">
                  <Image
                    unoptimized={c.src.startsWith("/media/")}
                    src={c.src}
                    alt={c.alt}
                    fill
                    sizes="(max-width: 650px) 50vw, 25vw"
                  />
                </div>
              )}
              <div>
                <h3>{c.name}</h3>
                <ArrowUpRight size={20} />
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="section newsection">
        <div className="sectionhead">
          <div>
            <p className="eyebrow">
              <span /> MOBILIARIO Y ATREZZO
            </p>
            <h2>
              {configured ? (
                <>
                  Nuevas <em>incorporaciones</em>
                </>
              ) : (
                <>
                  Selección del <em>archivo</em>
                </>
              )}
            </h2>
          </div>
          <Link className="textlink" href="/catalogo">
            Ver todas las piezas <ArrowRight size={16} />
          </Link>
        </div>
        <div className="productgrid">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
      <section className="aboutstrip">
        <div>
          <p className="eyebrow light">
            <span /> ANDALUCÍA PROPS
          </p>
          <h2>
            Del almacén
            <br />a la <em>escena.</em>
          </h2>
          <Link className="textlink" href="/portfolio">
            Explorar proyectos <ArrowUpRight size={16} />
          </Link>
        </div>
        <div>
          <p>
            Desde Utrera acompañamos a los equipos de arte en la selección de
            mobiliario y objetos para sus producciones.
          </p>
          <h3>Cómo alquilar</h3>
          <ol>
            <li>Prepara tu selección de piezas.</li>
            <li>Indica las fechas y los datos de tu producción.</li>
            <li>Recibe la confirmación de disponibilidad y el presupuesto.</li>
          </ol>
          <Link className="textlink" href="/contacto">
            Contactar con el almacén <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>
    </>
  );
}
