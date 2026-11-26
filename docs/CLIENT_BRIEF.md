# ANDALUCÍA PROPS — FULL-STACK WEB APPLICATION

## 1. Rol y objetivo

Actúa como un equipo senior de desarrollo compuesto por un arquitecto de software, desarrollador full-stack, diseñador UI/UX, especialista en bases de datos y especialista en rendimiento web.

Vamos a desarrollar desde cero la nueva plataforma web de Andalucía Props, una empresa especializada en alquiler de mobiliario, atrezzo y elementos de ambientación para cine, televisión, publicidad, teatro y eventos.

Web actual:

https://andaluciaprops.es/

La web actual utiliza WordPress, WooCommerce, Elementor Pro y el tema comercial Turbo.

El objetivo es sustituir completamente esta arquitectura por una aplicación propia, moderna, rápida, escalable, visualmente cuidada y fácil de mantener.

**No utilizar WordPress, WooCommerce, Elementor ni ningún CMS basado en WordPress en la nueva aplicación.**

La aplicación debe ser funcional, no simplemente una maqueta visual.

## 2. Stack tecnológico

Utiliza las siguientes tecnologías:

- Next.js con App Router.
- React.
- TypeScript en modo estricto.
- PostgreSQL mediante Supabase.
- Supabase Auth para autenticación.
- Supabase Storage para almacenamiento de fotografías.
- Tailwind CSS y CSS personalizado.
- shadcn/ui para los componentes del panel administrativo.
- Lucide Icons.
- GSAP para animaciones puntuales de la web pública.
- Zod para validación de datos.
- React Hook Form para formularios.
- TanStack Table para tablas administrativas.
- Resend para comunicaciones por correo electrónico.
- Playwright para pruebas end-to-end.
- Vitest para pruebas unitarias.
- pnpm como gestor de dependencias.
- Git para control de versiones.
- Vercel como plataforma prevista de despliegue.

Utiliza versiones estables y compatibles de las dependencias. Comprueba la documentación oficial antes de introducir librerías o APIs.

Evita dependencias innecesarias y no añadas servicios externos si PostgreSQL, Next.js o Supabase ya permiten resolver la funcionalidad adecuadamente.

La aplicación debe poder ejecutarse localmente durante el desarrollo.

## 3. Referencias visuales y funcionales

Analiza las siguientes páginas web antes de desarrollar el diseño.

### Referencias estéticas

- https://somoscuadratura.com/
- https://oggetti.es/

Oggetti es la principal referencia estética del cliente.

Estudia especialmente:

- Composición visual.
- Jerarquía tipográfica.
- Menús desplegables.
- Navegación por categorías.
- Presentación de productos.
- Espaciados.
- Proporciones de las fotografías.
- Fichas individuales.
- Diseño responsive.
- Simplicidad visual.

### Referencias funcionales

- https://propart.es/
- https://propa.art/es/
- https://crockery.es/

Estudia:

- Organización de categorías.
- Buscadores.
- Filtros.
- Información de los artículos.
- Selección de productos.
- Carritos.
- Solicitudes de presupuesto.
- Disponibilidad por fechas.
- Procesos de alquiler.

Utiliza estas referencias como inspiración, no copies literalmente sus diseños, textos, identidad ni código propietario.

Si alguna web no puede consultarse, documenta la limitación y continúa utilizando los requisitos disponibles.

## 4. Dirección artística

La web debe transmitir una estética editorial, cinematográfica, orgánica, sofisticada y minimalista.

Debe parecer un archivo profesional de objetos y mobiliario con historia, no una tienda online genérica ni una plantilla comercial.

El producto y sus fotografías deben ser los protagonistas.

### Paleta cromática principal

- Background: #F6F7F2
- Dark green: #20362A
- Olive green: #9DA373
- Almond beige: #E9D9C2
- Muted terracotta: #A8786C

### Paleta secundaria de referencia

- #706A46
- #3A3D2A
- #BD9478
- #AA9D8D
- #C2B5AC

Utiliza variables CSS y design tokens centralizados.

### Tipografía

Explora una combinación de:

- Instrument Serif o Bodoni Moda para titulares editoriales.
- Manrope o Inter para textos, navegación y elementos funcionales.

Selecciona una combinación coherente y utiliza tipografías con licencia adecuada, preferiblemente alojadas localmente.

### Principios de diseño

- Mucho espacio negativo.
- Fotografías grandes.
- Composiciones editoriales.
- Cuadrículas limpias.
- Líneas y bordes finos.
- Colores naturales.
- Contraste accesible.
- Jerarquía tipográfica clara.
- Transiciones suaves.
- Interfaces compactas cuando sean necesarias.
- Evitar sombras exageradas.
- Evitar gradientes decorativos.
- Evitar exceso de tarjetas redondeadas.
- Evitar la estética de un dashboard SaaS genérico en la web pública.
- Evitar animaciones que interfieran con la navegación.
- Diseñar especialmente para pantallas de escritorio grandes, tablets y móviles.

No inventes el logotipo definitivo. Si todavía no está disponible, utiliza temporalmente un wordmark tipográfico claramente reemplazable.

## 5. PRIORIDAD: migración y descarga del catálogo existente

La empresa dispone de un catálogo existente en:

https://andaluciaprops.es/

Tenemos autorización del propietario para plantear la reconstrucción de la web. Antes de realizar una descarga masiva, verifica que el acceso y la reutilización de los archivos estén autorizados dentro del encargo.

El catálogo actual está basado en WooCommerce y contiene numerosas categorías, subcategorías, productos y fotografías alojadas en WordPress.

### Objetivo obligatorio

Desarrolla un sistema de extracción y migración que permita recuperar todas las fotografías autorizadas del catálogo existente y utilizarlas en la nueva aplicación.

No te limites a descargar las fotografías visibles en la página de inicio.

Debes recorrer el catálogo completo, todas las categorías, todas las subcategorías, todas las páginas de resultados y todas las fichas individuales accesibles.

### 5.1. Orden de preferencia para la extracción

Utiliza los siguientes métodos por orden de preferencia:

1. Exportación oficial CSV de productos de WooCommerce, si está disponible.
2. API oficial de WooCommerce con credenciales autorizadas, si están disponibles.
3. API pública WooCommerce Store API, si está habilitada.
4. Sitemaps y enlaces públicos del catálogo.
5. Extracción del HTML de las páginas públicas.
6. Archivos HTML, HAR y recursos proporcionados por el desarrollador.

Examina, cuando estén disponibles, las rutas:

- https://andaluciaprops.es/catalogo/
- https://andaluciaprops.es/wp-json/
- https://andaluciaprops.es/wp-json/wc/store/v1/products
- https://andaluciaprops.es/wp-json/wc/store/v1/products/categories
- https://andaluciaprops.es/wp-sitemap.xml
- https://andaluciaprops.es/sitemap_index.xml

No asumas que estas rutas están habilitadas.

Si el servidor devuelve errores 403, requiere autenticación o restringe el acceso automatizado, respeta las restricciones. No intentes eludir mecanismos de protección. Documenta los recursos inaccesibles y prepara el importador para continuar mediante una exportación autorizada del administrador.

### 5.2. Datos que deben recuperarse

Por cada artículo intenta recuperar:

- Identificador original de WooCommerce.
- Nombre.
- Slug.
- Referencia SKU.
- URL original.
- Descripción corta.
- Descripción completa.
- Categorías.
- Subcategorías.
- Etiquetas.
- Atributos.
- Dimensiones.
- Material.
- Color.
- Época.
- Estilo.
- Cantidad disponible registrada, si existe.
- Precio, si existe y está autorizado.
- Imagen principal.
- Todas las imágenes adicionales de la galería.
- Texto alternativo de las fotografías.
- Orden de las fotografías.
- Metadatos públicos relevantes.

No inventes valores que no existan en la web original.

Los datos desconocidos deben conservarse como null o marcarse como pendientes de completar.

### 5.3. Descarga de imágenes

Crea un script en TypeScript para descargar y almacenar localmente las fotografías originales de los productos.

Busca imágenes en:

- Atributos src.
- Atributos srcset.
- Atributos data-src y otros mecanismos de lazy loading.
- Galerías de WooCommerce.
- Datos estructurados JSON-LD.
- Respuestas de las APIs.
- Enlaces a fotografías originales.
- Exportaciones CSV.

Prioriza las versiones originales o de mayor resolución disponibles y evita descargar todas las variantes de una misma fotografía si no son necesarias.

Descarga también las fotografías de categorías y subcategorías.

Las imágenes corporativas, fotografías de proyectos, imágenes del portfolio y logotipos autorizados deben almacenarse por separado de las fotografías de producto.

No descargues imágenes de las webs de referencia externas para utilizarlas como productos de Andalucía Props.

### 5.4. Organización de las imágenes

Utiliza una estructura similar a:

```text
data/
├── migration/
│   ├── raw/
│   ├── products.json
│   ├── categories.json
│   ├── image-manifest.json
│   ├── redirects.json
│   └── migration-report.json
│
└── images/
    ├── products/
    │   └── [original-product-id]/
    │       ├── 01-original.jpg
    │       ├── 02-original.jpg
    │       └── 03-original.jpg
    │
    ├── categories/
    ├── portfolio/
    ├── corporate/
    └── branding/
```

Cada fotografía debe estar asociada al identificador del producto correspondiente.

El manifiesto debe incluir:

- ID original del producto.
- SKU.
- URL de origen.
- Ruta local.
- Nombre original.
- Hash SHA-256.
- Dimensiones.
- Formato.
- Tamaño del archivo.
- Orden en la galería.
- Estado de descarga.
- Estado de importación.
- Errores encontrados.

### 5.5. Requisitos del descargador

El descargador debe:

- Permitir reanudar descargas interrumpidas.
- Evitar duplicados por URL y hash.
- Detectar archivos corruptos.
- Validar formatos de imagen.
- Utilizar concurrencia limitada.
- Respetar los límites del servidor.
- Implementar reintentos con backoff.
- Detenerse ante restricciones persistentes de acceso.
- Registrar errores.
- Mostrar progreso en terminal.
- Conservar una relación fiable entre productos e imágenes.
- Poder ejecutarse repetidamente sin duplicar archivos ni productos.
- Verificar que las URLs de descarga pertenecen a orígenes autorizados.

No satures el servidor original.

No utilices técnicas de evasión de bloqueos.

No modifiques ni elimines datos de la web original.

La migración debe ser inicialmente de solo lectura.

### 5.6. Scripts de migración

Crea scripts independientes para:

```text
scripts/
├── discover-catalog.ts
├── extract-products.ts
├── import-woocommerce-csv.ts
├── download-images.ts
├── validate-images.ts
├── optimize-images.ts
├── import-categories.ts
├── import-products.ts
├── upload-to-storage.ts
├── generate-redirects.ts
└── migration-report.ts
```

Añade comandos documentados en package.json, por ejemplo:

```bash
pnpm migrate:discover
pnpm migrate:extract
pnpm migrate:images
pnpm migrate:validate
pnpm migrate:optimize
pnpm migrate:import
pnpm migrate:report
```

Incluye opciones dry-run y limit para realizar pruebas con un pequeño conjunto de productos.

La descarga completa debe poder iniciarse cuando el acceso esté autorizado y se hayan validado las primeras pruebas.

### 5.7. Optimización de fotografías

Conserva los originales y genera variantes optimizadas mediante Sharp u otra solución adecuada.

Genera tamaños orientativos de:

- 320 px.
- 640 px.
- 960 px.
- 1600 px.

Utiliza WebP o AVIF cuando proceda.

Respeta las proporciones originales de los objetos. No recortes ni modifiques las fotografías originales de forma destructiva.

No utilices hotlinking de la web antigua en la aplicación definitiva.

Los archivos finales deben servirse desde el almacenamiento propio del nuevo proyecto.

No subas miles de fotografías al repositorio GitHub. Excluye los archivos masivos del control de versiones y utiliza Supabase Storage para el almacenamiento de producción.

### 5.8. Informe de migración

Genera un informe con:

- Número de productos descubiertos.
- Número de productos extraídos.
- Categorías y subcategorías recuperadas.
- Imágenes encontradas.
- Imágenes descargadas correctamente.
- Duplicados detectados.
- Imágenes que faltan.
- Productos sin SKU.
- Productos con datos incompletos.
- Errores de acceso.
- Volumen total de almacenamiento.
- Productos importados correctamente.

No declares la migración completa si existen páginas o recursos inaccesibles o pendientes de verificar.

## 6. Arquitectura de la aplicación

Construye dos interfaces independientes que compartan la misma base de datos.

### Aplicación pública

- Inicio.
- Catálogo.
- Categorías.
- Subcategorías.
- Fichas de producto.
- Buscador.
- Filtros.
- Carrito de selección.
- Solicitud de presupuesto.
- Portfolio.
- Novedades.
- Información corporativa.
- Contacto.
- Área privada de clientes cuando corresponda.

### Aplicación administrativa

Disponible bajo /admin.

Debe estar protegida mediante autenticación y autorización.

Los propietarios deben poder administrar el negocio sin acceder al código, a GitHub ni al panel técnico de Supabase.

## 7. Página de inicio

Diseña una home visual, editorial y cinematográfica.

Debe contener:

- Cabecera con logotipo, navegación, buscador y acceso a la selección.
- Hero visual con fotografías reales de Andalucía Props.
- Acceso destacado al catálogo.
- Categorías principales mediante una cuadrícula visual.
- Selección de nuevas incorporaciones.
- Presentación de la empresa.
- Proyectos destacados.
- Información sobre el proceso de alquiler.
- Llamadas a la acción.
- Contacto.
- Footer con información legal y redes sociales.

No reproduzcas el problema de la web anterior, que incluye cientos de categorías dentro de un mismo carrusel.

Muestra únicamente las categorías relevantes en la home.

## 8. Catálogo público

Esta es la sección más importante del proyecto.

Diseña una cuadrícula responsive de productos que permita visualizar numerosos objetos rápidamente.

### Cada tarjeta debe incluir

- Fotografía principal.
- Nombre.
- Referencia SKU, si existe.
- Información breve relevante.
- Botón para añadir a la selección.
- Acceso a la ficha individual.

No mostrar precios públicamente hasta confirmar esta decisión con el cliente.

### Filtros

Implementa filtros combinables por:

- Categoría.
- Subcategoría.
- Época o década.
- Estilo.
- Material.
- Color.
- Tipo de ambientación.
- Dimensiones.
- Cantidad.
- Etiquetas.
- Disponibilidad, cuando el inventario esté validado.

Los filtros deben utilizar datos reales de los productos. Si un atributo todavía no está disponible, no simules resultados.

Los filtros deben conservarse en la URL para permitir compartir búsquedas.

Incorpora:

- Número de resultados.
- Filtros activos.
- Eliminación individual de filtros.
- Botón para limpiar todos los filtros.
- Ordenación.
- Paginación.
- Estados de carga.
- Estados sin resultados.
- Navegación responsive.
- Conservación de la posición de navegación al volver desde un producto.

### Buscador

Implementa búsquedas mediante PostgreSQL Full Text Search, índices adecuados y, si procede, pg_trgm y unaccent.

El buscador debe consultar nombres, referencias, descripciones, categorías, etiquetas y atributos.

Debe tolerar tildes, mayúsculas y errores ortográficos menores.

Prioriza las coincidencias exactas por SKU.

No descargues todo el catálogo al navegador para realizar el filtrado.

## 9. Ficha individual de producto

Cada producto debe disponer de una página propia con una URL estable.

Incluye:

- Galería de fotografías.
- Ampliación de imágenes.
- Nombre.
- Referencia.
- Descripción.
- Categorías.
- Dimensiones.
- Material.
- Color.
- Época.
- Unidades, cuando proceda.
- Selector de cantidad.
- Selector de fechas de alquiler.
- Información de disponibilidad.
- Botón para añadir a selección.
- Productos relacionados.

No muestres campos vacíos innecesariamente.

Permite navegar fácilmente al producto anterior y siguiente cuando sea posible.

Utiliza fotografías reales recuperadas del catálogo existente.

## 10. Carrito de selección

No se trata de un ecommerce convencional.

El cliente no compra los productos directamente. Prepara una selección de materiales para solicitar un presupuesto de alquiler.

Debe poder:

- Añadir varios artículos.
- Modificar cantidades.
- Eliminar artículos.
- Consultar las fotografías.
- Añadir observaciones.
- Indicar fechas de recogida y devolución.
- Elegir recogida en almacén o solicitud de transporte.
- Introducir datos de la producción.
- Enviar una solicitud de presupuesto.

Conserva la selección en el navegador mientras el usuario no esté identificado.

No obligues a registrarse para navegar por el catálogo ni para preparar la selección.

Solicita identificación mediante correo electrónico verificado para enviar solicitudes.

Implementa protección contra spam y abuso.

**Añadir un producto al carrito nunca debe bloquear inventario.**

**Enviar una solicitud de presupuesto tampoco debe bloquear inventario.**

## 11. Panel de administración

Construye un panel completo y funcional, con una interfaz mucho más sencilla que WooCommerce.

Utiliza shadcn/ui, tablas administrativas, formularios accesibles y una navegación lateral.

### Secciones

- Dashboard.
- Productos.
- Categorías.
- Atributos.
- Inventario.
- Solicitudes.
- Presupuestos.
- Reservas.
- Calendario.
- Clientes.
- Portfolio.
- Novedades.
- Configuración.

### Gestión de productos

Los administradores deben poder:

- Crear productos.
- Editar productos.
- Duplicar productos.
- Guardar borradores.
- Publicar productos.
- Despublicar productos.
- Archivar productos.
- Subir varias fotografías simultáneamente.
- Reordenar fotografías mediante drag and drop.
- Seleccionar una imagen principal.
- Eliminar fotografías.
- Asignar categorías y subcategorías.
- Crear atributos.
- Editar cantidades.
- Añadir referencias.
- Realizar ediciones masivas.
- Importar y exportar CSV.
- Consultar el historial de modificaciones.

Diseña el editor para que pueda utilizarse desde un móvil dentro del almacén.

Distingue los datos públicos de los datos internos.

Los datos internos pueden incluir:

- Ubicación física dentro de la nave.
- Estado de conservación.
- Observaciones.
- Coste de adquisición.
- Reparaciones pendientes.

Estos datos nunca deben exponerse públicamente.

### Gestión de categorías

Permite crear, editar, ordenar y organizar categorías jerárquicas.

Permite asignar imágenes a categorías y gestionar sus nombres, descripciones y slugs.

### Gestión de novedades

Desarrolla un pequeño editor de contenidos que permita publicar noticias con:

- Título.
- Imagen principal.
- Galería.
- Texto enriquecido.
- Fecha.
- Estado de publicación.

No es necesario desarrollar un CMS genérico. Solo las funcionalidades necesarias para la empresa.

## 12. Solicitudes y presupuestos

Cuando un cliente envíe una solicitud, esta debe guardarse en la base de datos y aparecer en el panel administrativo.

Envía una notificación a Andalucía Props y un mensaje de recepción al cliente.

Los administradores deben poder:

- Revisar solicitudes.
- Consultar datos del cliente.
- Modificar cantidades.
- Añadir y eliminar artículos.
- Añadir precios.
- Aplicar descuentos.
- Añadir gastos de transporte.
- Configurar impuestos.
- Añadir observaciones.
- Establecer la validez del presupuesto.
- Guardar borradores.
- Enviar presupuestos.
- Generar un PDF del presupuesto.
- Registrar la aceptación del cliente.
- Confirmar la reserva.

Los presupuestos emitidos deben conservar una copia histórica de los precios, cantidades y datos relevantes.

No modificar retrospectivamente presupuestos emitidos.

No implementar pagos online ni facturación electrónica en la primera versión salvo que el cliente lo solicite posteriormente.

## 13. Reservas y disponibilidad

Diseña un sistema de reservas basado en intervalos de fechas y cantidades.

Un producto puede tener varias unidades y reservas simultáneas.

La disponibilidad debe calcularse teniendo en cuenta:

- Stock total.
- Reservas confirmadas.
- Fechas de recogida.
- Fechas de devolución.
- Material en mantenimiento.
- Bloqueos administrativos.
- Márgenes logísticos, cuando estén configurados.

No basta con un campo booleano available.

La confirmación de una reserva debe ejecutar una comprobación transaccional en PostgreSQL para evitar sobreventa y reservas incompatibles.

Para productos con varias unidades, calcula la ocupación simultánea máxima durante el intervalo solicitado, no simplemente la suma de todas las reservas que coincidan parcialmente.

Define claramente cómo se contabilizan los días de recogida y devolución.

### Estados del proceso

- Solicitud recibida.
- En revisión.
- Presupuesto preparado.
- Presupuesto enviado.
- Presupuesto aceptado.
- Reserva confirmada.
- Material entregado.
- Alquiler en curso.
- Material devuelto.
- Finalizado.
- Cancelado.
- Rechazado.
- Caducado.

Solo los estados definidos como reservas efectivas o bloqueos administrativos deben descontar disponibilidad.

La empresa debe poder introducir manualmente reservas procedentes de teléfono, WhatsApp o atención presencial.

Hasta confirmar que el inventario digital es fiable, la disponibilidad pública debe mostrarse como pendiente de confirmación.

## 14. Base de datos PostgreSQL

Diseña un modelo relacional normalizado.

Contempla inicialmente las siguientes entidades:

```text
products
product_images
categories
product_categories
attributes
attribute_values
product_attributes
inventory
inventory_blocks
profiles
customers
rental_requests
request_items
quotes
quote_items
reservations
reservation_items
news
projects
audit_logs
site_settings
migration_records
```

Utiliza:

- UUID.
- Claves foráneas.
- Restricciones de integridad.
- Índices.
- Campos created_at y updated_at.
- Estados de publicación.
- Archivado lógico.
- Identificadores originales de WooCommerce.
- Migraciones SQL versionadas.
- Tipos TypeScript generados desde la base de datos.
- Campos monetarios con precisión adecuada.

Define los permisos para cada entidad.

No expongas tablas privadas directamente a usuarios anónimos.

## 15. Seguridad

Implementa seguridad desde el inicio.

Requisitos:

- Supabase Auth.
- Row Level Security.
- Autorización administrativa en el servidor.
- Roles de administrador, empleado y cliente, cuando sean necesarios.
- Validación de datos mediante Zod.
- Protección contra spam.
- Rate limiting.
- Validación de archivos.
- Límites de subida.
- Protección de datos personales.
- Gestión segura de secretos.
- Registro de acciones administrativas importantes.
- Copias de seguridad de datos y fotografías.
- Separación entre desarrollo, staging y producción.

Nunca incluyas claves privadas, contraseñas o service role keys en el código del navegador.

Nunca subas archivos .env con credenciales a GitHub.

Incluye .env.example.

Aplica minimización de datos personales y contempla los requisitos de privacidad y protección de datos aplicables al negocio.

No ejecutes migraciones destructivas ni publiques la aplicación en producción sin autorización expresa.

## 16. Rendimiento y SEO

El rendimiento es una prioridad.

La web anterior y algunas referencias presentan problemas de velocidad que queremos evitar.

Utiliza:

- React Server Components cuando sea apropiado.
- Renderizado en servidor.
- Caché selectiva.
- Invalidación de caché al editar productos.
- Imágenes optimizadas.
- CDN.
- Lazy loading.
- Paginación.
- Consultas SQL eficientes.
- Carga bajo demanda.
- Fuentes optimizadas.
- JavaScript mínimo en páginas públicas.

No cargues miles de productos o imágenes simultáneamente.

Implementa SEO técnico:

- Metadatos dinámicos.
- Títulos y descripciones.
- URLs canónicas.
- Sitemap.
- Robots.txt.
- Open Graph.
- Datos estructurados adecuados al contenido.
- Redirecciones 301 desde las URLs antiguas.
- Páginas 404 útiles.

El entorno de pruebas debe permanecer fuera de la indexación. La web pública definitiva debe permitir la indexación cuando se publique.

Utiliza Lighthouse y pruebas de rendimiento como herramientas de diagnóstico. No inventes resultados de pruebas que no se hayan ejecutado.

## 17. Organización del repositorio

Utiliza una arquitectura modular similar a:

```text
andalucia-props/
├── AGENTS.md
├── README.md
├── .env.example
├── package.json
├── docs/
│   ├── CLIENT_BRIEF.md
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── DESIGN_SYSTEM.md
│   ├── RENTAL_WORKFLOW.md
│   ├── SECURITY.md
│   ├── MIGRATION.md
│   ├── ROADMAP.md
│   └── references/
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   ├── (admin)/
│   │   ├── (account)/
│   │   └── api/
│   ├── components/
│   │   ├── public/
│   │   ├── admin/
│   │   └── ui/
│   ├── features/
│   │   ├── catalog/
│   │   ├── search/
│   │   ├── inventory/
│   │   ├── cart/
│   │   ├── quotes/
│   │   ├── reservations/
│   │   ├── auth/
│   │   └── news/
│   ├── lib/
│   ├── styles/
│   └── types/
├── supabase/
│   ├── migrations/
│   └── seed.sql
├── scripts/
├── data/
├── public/
└── tests/
```

Separa la lógica de negocio de los componentes visuales.

Evita componentes excesivamente grandes.

Utiliza nombres de variables, archivos y funciones en inglés.

La interfaz de usuario debe estar inicialmente en español, pero preparada para incorporar inglés en el futuro.

## 18. Metodología de trabajo

No intentes implementar todo el proyecto de forma desordenada en una sola operación.

Trabaja por fases.

### Fase 0 — Investigación

- Analiza las webs de referencia.
- Analiza la web original.
- Determina cómo recuperar su catálogo.
- Examina los archivos HTML y CSV que se proporcionen.
- Identifica las limitaciones de acceso.
- Documenta los requisitos confirmados y las decisiones pendientes.

### Fase 1 — Arquitectura

- Inicializa el repositorio.
- Crea AGENTS.md.
- Genera la documentación técnica.
- Define el modelo de datos.
- Configura Next.js.
- Configura Supabase local.
- Establece las reglas de seguridad.
- Crea el sistema de diseño.

### Fase 2 — Migración inicial

- Desarrolla los scripts de extracción.
- Recupera una muestra de productos reales.
- Descarga sus imágenes.
- Comprueba la asociación entre fotografías y productos.
- Valida el modelo de datos.
- Prepara la migración completa.

### Fase 3 — Panel administrativo

- Autenticación.
- Dashboard.
- Gestión de productos.
- Gestión de imágenes.
- Gestión de categorías.
- Gestión de atributos.

### Fase 4 — Web pública

- Home.
- Navegación.
- Catálogo.
- Buscador.
- Filtros.
- Fichas de producto.
- Diseño responsive.

### Fase 5 — Solicitudes

- Carrito.
- Selección de fechas.
- Datos del cliente.
- Solicitud de presupuesto.
- Notificaciones.
- Gestión administrativa.

### Fase 6 — Presupuestos y reservas

- Editor de presupuestos.
- Generación de PDF.
- Estados.
- Disponibilidad.
- Reservas.
- Calendario.
- Pruebas de concurrencia.

### Fase 7 — Contenidos

- Portfolio.
- Novedades.
- Contacto.
- Información corporativa.
- Configuración general.

### Fase 8 — Migración completa

- Importar todos los productos autorizados recuperados.
- Importar todas las categorías.
- Migrar todas las fotografías.
- Optimizar imágenes.
- Verificar integridad.
- Generar el informe final.
- Preparar redirecciones.

### Fase 9 — Control de calidad

- Pruebas unitarias.
- Pruebas de integración.
- Playwright.
- Accesibilidad.
- Seguridad.
- Rendimiento.
- Responsive.
- Documentación.
- Preparación del despliegue.

## 19. Reglas para el agente de desarrollo

Mantén estas instrucciones en AGENTS.md.

- Lee la documentación relevante antes de modificar código.
- Implementa funcionalidades pequeñas y verificables.
- No elimines funcionalidades existentes sin justificarlo.
- Evita duplicación de código.
- Ejecuta lint y type checking.
- Ejecuta las pruebas correspondientes.
- Documenta decisiones arquitectónicas.
- Mantén actualizado el roadmap.
- Identifica errores y funcionalidades incompletas.
- No simules funcionalidades que deben estar conectadas a la base de datos.
- No utilices datos ficticios como si fueran productos reales.
- Si necesitas datos de prueba, sepáralos claramente del inventario real.
- No inventes credenciales.
- No comprometas la seguridad para acelerar el desarrollo.
- No publiques cambios directamente en producción.
- No modifiques la instalación original de WordPress.
- Continúa con tareas locales que no dependan de credenciales cuando algún servicio externo no esté disponible.
- Solicita autorización antes de operaciones destructivas, despliegues o descargas masivas cuyos permisos no estén confirmados.
- Conserva la trazabilidad de todos los productos y archivos migrados.

## 20. Primera instrucción de ejecución

Comienza ahora.

Primero inspecciona el directorio de trabajo y los archivos disponibles.

Después:

1. Crea AGENTS.md.
2. Crea la documentación del proyecto.
3. Inicializa la aplicación Next.js.
4. Configura el sistema de diseño.
5. Diseña el modelo inicial de PostgreSQL.
6. Crea las migraciones.
7. Implementa el sistema de descubrimiento y extracción del catálogo existente.
8. Intenta recuperar una muestra autorizada de productos e imágenes reales de andaluciaprops.es.
9. Crea el descargador completo de fotografías y documenta cómo ejecutarlo.
10. Prepara el panel de administración de productos.
11. Construye una primera versión navegable de la web pública con los datos recuperados.

Si el catálogo original no puede consultarse debido a restricciones de acceso, prepara igualmente todo el sistema de importación y utiliza los archivos autorizados disponibles. No inventes productos reales.

No te limites a responder con una explicación de cómo construirías la aplicación: crea los archivos y desarrolla efectivamente el proyecto dentro del entorno de trabajo.

Al finalizar cada fase, indica:

- Qué archivos has creado.
- Qué funcionalidades están implementadas.
- Qué pruebas has ejecutado.
- Qué decisiones has tomado.
- Qué errores o limitaciones existen.
- Qué tareas quedan pendientes.

El resultado final debe ser una plataforma de alquiler de atrezzo profesional, completamente independiente de WordPress, visualmente sofisticada, rápida y autogestionable por los propietarios de Andalucía Props.