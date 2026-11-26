import { describe, it, expect } from "vitest";
import { apiProduct, csvRecords, htmlPage } from "../scripts/migration/parse";
import { allowed } from "../scripts/migration/io";
import { queryFrom, catalogUrl } from "../src/features/catalog/model";
describe("Extracción y navegación", () => {
  it("mantiene asociaciones de galería y datos desconocidos", () => {
    const p = apiProduct({
      id: 42,
      name: "Pieza de prueba",
      images: [
        { src: "https://andaluciaprops.es/a.jpg", alt: "A" },
        { src: "https://andaluciaprops.es/b.jpg" },
      ],
    });
    expect(p.images.map((i) => i.alt)).toEqual(["A", null]);
    expect(p.quantity).toBeNull();
    expect(p.sku).toBeNull();
  });
  it("normaliza CSV español y jerarquías", () => {
    const { products, categories } = csvRecords(
      'ID,Nombre,Categorías,Imágenes\n12,"Prueba, interna",Muebles > Mesas,"https://andaluciaprops.es/1.jpg, https://andaluciaprops.es/2.jpg"',
    );
    expect(categories).toHaveLength(2);
    expect(categories[1].parent).toBe(categories[0].key);
    expect(products[0].images).toHaveLength(2);
  });
  it("elige la imagen original y reconoce paginación del catálogo", () => {
    const page = htmlPage(
      '<h1 class="product_title">Prueba</h1><div class="woocommerce-product-gallery"><img src="mini.jpg" data-large_image="/original.jpg"></div><a href="/catalogo/page/2/">Siguiente</a>',
      "https://andaluciaprops.es/tienda/fixture/",
    );
    expect(page.product?.images[0].url).toBe(
      "https://andaluciaprops.es/original.jpg",
    );
    expect(page.links[0]).toContain("/page/2/");
  });
  it("comprueba orígenes, protocolo y rutas", () => {
    for (const s of [
      "https://otro.example/file",
      "http://andaluciaprops.es/file",
      "https://andaluciaprops.es/?add-to-cart=1",
      "https://andaluciaprops.es/wp-admin/",
    ])
      expect(() => allowed(s)).toThrow();
  });
  it("conserva filtros compartibles y limita la paginación", () => {
    const q = queryFrom({ q: "Sillón", "a.Color": "Verde", pagina: "-2" });
    expect(q.page).toBe(1);
    expect(catalogUrl(q)).toBe("/catalogo?q=Sill%C3%B3n&a.Color=Verde");
  });
});
