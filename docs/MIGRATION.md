# Recuperación del catálogo

## Lote del 1 de diciembre de 2026

Se conciliaron 1.808 IDs de WooCommerce con 1.808 fichas en PostgreSQL local. Las 1.800 altas entraron como borradores y las ocho fichas que ya estaban publicadas conservaron su estado. Las 168 categorías se distribuyen en 25 familias y 143 subcategorías. Hay 1.801 asociaciones de fotos de producto y 167 portadas de categoría. Tras comparar SHA-256 se obtuvieron 1.823 archivos distintos. Se verificaron los originales y sus copias locales. Las diez fichas sin foto también carecen de galería en la consulta pública de WooCommerce del mismo día.

El [informe de conciliación](../data/migration/work/2026-12-01/conciliacion-local.json) y la [vista local del catálogo](../.local/catalogo.html) están en este equipo. El informe compara identidad, categorías, existencias, fotos y permisos de las fichas. El almacén debe validar las cantidades antes de ofrecer disponibilidad.

## Muestra inicial de noviembre

La Store API respondió. Se recuperaron ocho productos, sus ocho fotos, cuatro imágenes de categoría y una fotografía de portfolio. Se conserva la respuesta original de las consultas limitadas en `data/migration/raw`. Los trece originales ocuparon 2.287.627 bytes. Existe un WebP local para cada uno. Los dos sitemaps examinados devolvieron 404. En una verificación adicional de dos fichas, la API anunció 1.808 productos en la cabecera de total.

Consulta [la evidencia de origen](references/CATALOGO_ORIGINAL.md) y [el informe de muestra](../data/migration/sample-report.json). Se desconocen el stock numérico y las dimensiones de las ocho fichas. Los precios públicos se mantienen ocultos.

## Preparar una ejecución

Ejecuta los comandos desde la raíz. `MIGRATION_DIR` permite elegir otra carpeta para manifiestos, datos e informes. `MIGRATION_IMAGES_DIR` cambia la carpeta donde se guardan los originales. Usa una carpeta de ejecución distinta para cada extracción que quieras conservar. El descubrimiento vuelve a generar las listas. El descargador reanuda sobre el mismo manifiesto.

El propietario debe confirmar acceso y reutilización antes de una descarga completa. El flag `--authorized-full` registra la decisión del operador en la invocación. El origen permitido por defecto es `https://andaluciaprops.es`. Añade otros orígenes de medios a `MIGRATION_MEDIA_ORIGINS` únicamente con autorización específica. Las entradas son orígenes HTTPS separados por comas. Revisa las reglas de acceso del origen antes de comenzar.

### Reproducir la muestra incluida

```sh
pnpm catalog:sample
pnpm catalog:images --limit 8
```

El primer comando reconstruye los JSON de trabajo del lote conocido. Si los originales aún están en `data/images`, el segundo comprueba sus hashes. En otro equipo, los estados pendientes permiten recuperar originales por sus URL verificadas. Los WebP de presentación ya van incluidos. En un checkout limpio, ejecuta otra pasada para recuperar la parte pendiente de los trece archivos.

### Selección de fuente

| Fuente | Ejecución | Cobertura |
| --- | --- | --- |
| Exportación oficial | `pnpm catalog:discover --csv ruta/productos.csv --limit 5` | Cabeceras estándar en castellano o inglés, categorías jerárquicas, imágenes y atributos |
| API autorizada | Configura `WC_CONSUMER_KEY` y `WC_CONSUMER_SECRET` y ejecuta `pnpm catalog:discover --limit 5` | WooCommerce REST con credenciales de lectura |
| API pública | `pnpm catalog:discover --limit 5` sin claves WooCommerce | Productos, clasificación, galerías y paginación |
| Sitemaps y HTML | Alternativa automática cuando el endpoint de productos está ausente | Recorre enlaces de catálogo, subcategorías, paginación y fichas enlazadas |
| Archivo entregado | `pnpm catalog:discover --archive ruta/carpeta --limit 5` | HTML, respuestas JSON y contenido HAR autorizado. Se aprovecha el cuerpo disponible de las respuestas |

Indica el CSV si el propietario puede facilitarlo. Los formatos offline pueden omitir jerarquías, cantidades o fotografías. Una página guardada solo aporta los datos que contiene. Revisa los enlaces canónicos en el HTML facilitado. No uses datos de la tienda de una referencia estética.

### Descarga completa, una vez autorizado el alcance

```sh
pnpm catalog:discover --all --authorized-full
pnpm catalog:images --all --authorized-full
pnpm catalog:import --all --authorized-full
```

Si existe CSV oficial, agrega `--csv ruta/productos.csv` al primer comando. La descarga usa un trabajador secuencial y una pausa mínima de 650 ms entre peticiones. Valida cada origen y cada salto de redirección. Respeta HTTP 429 y las esperas del servidor, usa reintentos limitados para errores transitorios y detiene la ejecución con HTTP 401, 403 o limitación persistente. Reanuda después de resolver el acceso con el propietario.

Cada asociación se conserva incluso cuando varias fichas utilizan el mismo archivo. La URL evita una segunda descarga y el SHA-256 identifica archivos idénticos con distinta URL. Sharp valida formato y decodificación. El manifiesto registra orden, alt, origen, ruta, hash, dimensiones, formato, bytes, estado y errores. Los archivos se escriben primero en una ruta temporal. La siguiente pasada comprueba la huella del archivo guardado y recupera los corruptos. En HTML se priorizan enlazados originales, atributos de galería, srcset de mayor resolución, lazy loading y JSON-LD.

Para material corporativo, añade a `authorized-assets.json` asociaciones con `kind` igual a `portfolio`, `corporate` o `branding`, una clave `owner` y una lista `images` con `url` y `alt`. La muestra contiene un ejemplo de portfolio. Estos originales quedan en carpetas separadas.

### Importar y revisar

Introduce la URL del Supabase **de desarrollo** y su clave privada en el entorno del importador. El destino remoto también requiere `--authorized-remote`. El importador comprueba los hashes, crea WebP optimizados en Storage y enlaza la jerarquía y cada galería. Las fichas nuevas entran como borradores. El mismo identificador y huella evita duplicarlas. El almacén revisa y publica desde el panel.

El exportador de WordPress utilizado el 1 de diciembre entrega columnas `post_title`, `product_page_url`, `tax:product_cat` y `attribute:…`. Cada entrada de `images` conserva la URL y el texto alternativo. La barra vertical separa las fotos de la galería. Para conciliar las categorías con sus IDs, portadas y nombres originales, pasa al descubrimiento `--csv-categories ruta/source-categories.json`. Este archivo reúne las páginas de categorías de la Store API del sitio original. La correspondencia exige que coincidan el nombre y la rama completa. Se importan las categorías de las fichas del CSV y sus ascendientes.

En Windows, con PostgreSQL del almacén local iniciado, ejecuta `pnpm catalog:import --local-warehouse --all --authorized-full` con el mismo `MIGRATION_DIR` usado al descubrir y descargar. El importador comprueba el directorio de datos, cambia al rol de migración, usa la función transaccional del catálogo y guarda los WebP en `.local/media/migration`. Las claves de la instancia se leen del archivo privado del almacén. Las copias WebP de trabajo se guardan en la carpeta de la ejecución y se comprueban por SHA-256 antes de reutilizarlas. Conserva el CSV original, el listado de categorías y los manifiestos con el lote.

Para una muestra de ocho fichas usa `pnpm catalog:import --limit 8`. Las imágenes faltantes o categorías sin ascendiente detienen la importación de esa ficha y quedan registradas. La ausencia de fotos en el propio origen aparece en el informe para revisión. Los precios solo se normalizan si se facilita `--authorized-prices` y quedan en metadatos privados.

## Conciliación

Comprueba `discovery-report.json`, `migration-report.json`, `products.json`, `categories.json`, `image-manifest.json` y `redirects.json`. Contrasta recuentos con el exportador, las galerías y la base de destino. Revisa duplicados de SKU, productos sin imágenes, familias huérfanas y errores. Comprueba las redirecciones 301 con el nuevo catálogo publicado. El indicador de verificación final permanece pendiente hasta esta reconciliación y la aprobación del propietario.
