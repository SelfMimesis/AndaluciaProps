# Muestra del catálogo de Andalucía Props

La comprobación del 26 de noviembre de 2026 se hizo mediante lecturas públicas del sitio original. El espacio de trabajo estaba vacío y el único adjunto era el encargo. El origen ofrecía WooCommerce Store API. Se eligió esta vía porque no se había entregado un CSV de WooCommerce ni credenciales para la API de administración.

| Recurso comprobado | HTTP | Observación |
| --- | --- | --- |
| [Reglas de acceso](https://andaluciaprops.es/robots.txt) | 200 | Las restricciones cubren administración, rutas internas de WooCommerce y enlaces que añaden artículos al carrito. |
| [Portada](https://andaluciaprops.es/) y [catálogo](https://andaluciaprops.es/catalogo/) | 200 | Las categorías enlazan a archivos de productos. Las fichas utilizan rutas bajo `/tienda/`. |
| [Índice REST](https://andaluciaprops.es/wp-json/) | 200 | Índice disponible. |
| [Productos](https://andaluciaprops.es/wp-json/wc/store/v1/products?per_page=8) | 200 | Una página de ocho fichas. Dos búsquedas adicionales de dos resultados permitieron incluir asientos e iluminación. |
| [Categorías](https://andaluciaprops.es/wp-json/wc/store/v1/products/categories?per_page=8) | 200 | Las categorías incluyen ID, imagen y referencia jerárquica. |
| [Mapa de WordPress](https://andaluciaprops.es/wp-sitemap.xml) y [sitemap_index.xml](https://andaluciaprops.es/sitemap_index.xml) | 404 | Ambas rutas se registran como inaccesibles. |
| [Portfolio](https://andaluciaprops.es/portfolio/) y [contacto](https://andaluciaprops.es/contacto/) | 200 | El portfolio identifica las fotografías de producción. Contacto contiene los datos corporativos. |

## Piezas recuperadas

Cada pieza elegida tiene una imagen en la respuesta original y conserva su ID, SKU, descripción, categoría y enlace. La selección contiene seis subcategorías de cuatro familias. Las ocho fichas carecen de dimensiones, atributos estructurados y stock numérico en la respuesta de la API. La existencia física y disponibilidad para alquiler necesitan validación de almacén.

| ID | Referencia | Pieza |
| --- | --- | --- |
| 26313 | BUTACA-0003 | Sillón Victoriano de Madera con Respaldo de Rejilla y Asiento Tapizado |
| 26542 | LAMPARAS-TECHO-0005 | Pantalla de lámpara de vidrio esmerilado con motivos florales |
| 26604 | RECURSOS-0173 | Bandeja rectangular de mimbre trenzado |
| 26600 | BAÑO-0063 | Botella o aspersor de perfume oriental antiguo |
| 26606 | ACC-JARDIN-0047 | Carretilla de mano antigua de madera |
| 26598 | BAR-COCINA-0060 | Lote de utensilios de cocina y cacerolas vintage de metal |
| 26612 | RECURSOS-0175 | Remate arquitectónico decorativo de hierro |
| 26596 | RECURSOS-0172 | Antigua botella de vidrio forrada con arpillera y cuerda |

## Fotografías y comprobaciones

Se descargaron los ocho originales de producto, las imágenes de cuatro categorías y una fotografía horizontal del portfolio. La portada procede del archivo [DSC4855-scaled.jpeg](https://andaluciaprops.es/wp-content/uploads/2026/01/DSC4855-scaled.jpeg). La galería original carece de título de producción para esa imagen. Los nombres de proyecto y créditos quedan pendientes de identificación por el cliente.

Se verificó la apertura y decodificación de cada original, se aplicó su orientación EXIF y se generaron copias WebP para el sitio local. Se inspeccionaron visualmente las hojas de contacto de productos, categorías y escenas. Los originales de la muestra ocupan 2.287.627 bytes, y las copias de presentación, 1.009.970 bytes. El manifiesto registra 13 SHA-256 distintos. El texto alternativo de presentación utiliza el nombre de la pieza si el origen lo dejó vacío.

- `data/sample.json` contiene el catálogo público de muestra y los enlaces de procedencia.
- `data/migration/sample-categories.json` conserva las seis subcategorías asociadas a las fichas.
- `data/migration/sample-image-manifest.json` enlaza cada original con su copia WebP y registra dimensiones, tamaño, hash y estado de importación.
- `data/migration/sample-report.json` delimita la cobertura y registra los dos mapas no encontrados.
- `data/migration/raw/` guarda las respuestas originales y miniaturas de inspección fuera de Git.
- `data/images/` conserva los originales locales fuera de Git. `public/sample/` incluye únicamente las copias destinadas a esta primera versión navegable.

Se recuperaron ocho de las doce fichas observadas en las consultas limitadas. El recuento total del inventario, la descarga masiva y la verificación de derechos de reutilización para publicación siguen pendientes. La muestra se preparó en local y su informe registra cero productos importados en Supabase.

## Fuentes de Nosotros, Proyectos y Contacto

- **Equipo y servicios.** Los nombres, oficios y trayectorias de Sergio Mauriño, Nuria y Vanesa de la Haza proceden de la presentación de la empresa. En la portada se describen el alquiler, la construcción efímera y el servicio de entrega y recogida en Andalucía. [Equipo original](https://andaluciaprops.es/about/) · [Servicios](https://andaluciaprops.es/)
- **Proyectos.** La galería reúne seis fotografías de la empresa. Los pies identifican elementos visibles de cada escena. El original describe los sectores en los que trabaja y no asocia estas imágenes con títulos de producciones, autores o clientes específicos. [Portfolio original](https://andaluciaprops.es/portfolio/)
- **Contacto.** El cuerpo de la página publica el correo `info@andaluciaprops.es` y el teléfono +34 686 940 662. El pie invita a pedir cita. El enlace de ruta de la nueva web usa el punto del mapa original, 37.175944, −5.766639. [Contacto original](https://andaluciaprops.es/contacto/)
- **Fotografías.** El [manifiesto editorial](../../data/editorial-images.json) registra la URL de la página y de la imagen original, las dimensiones WebP y los hashes del original y de la copia. Los tres retratos y las seis escenas se sirven desde `public/editorial`.
- **Referencias de diseño.** De Oggetti tomamos la prioridad visual de las fotografías. De Somos Cuadratura, la presentación del equipo a través de sus oficios. En Contacto, la acción principal cambia según la necesidad de producción, como ocurre en las guías de petición y alquiler del sector. [Oggetti](https://oggetti.es/) · [Somos Cuadratura](https://somoscuadratura.com/quienes-somos/) · [Guía de Propa](https://propa.art/es/como-ordenar-el-espanol/)
