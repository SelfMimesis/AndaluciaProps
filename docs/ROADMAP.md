# Estado por fases

Estado del almacén local a 1 de diciembre de 2026.

El lanzador de Windows abre la web local en el navegador. Si Windows bloquea el ejecutable de Auth en un almacén ya inicializado, PostgreSQL y el catálogo público pueden arrancar. El servicio de cuentas devuelve HTTP 503 hasta disponer de una instalación de Auth admitida. El panel mantiene su comprobación de sesión.

El catálogo navegable en el puerto 3000 incluye las 1.808 fichas del CSV. Tras la revisión se publicaron en esta instancia las 1.800 fichas importadas en borrador. Se restauró la clasificación editorial de las ocho piezas iniciales contrastando ID, URL y descripción. El importador local vuelve a aplicar esas anotaciones cuando corresponden al lote. Color, Material, Estilo y Etiquetas vuelven a estar disponibles. El CSV contiene atributos estructurados en una sola ficha, que enumera cuarenta valores por atributo. Queda pendiente clasificar las demás piezas e identificar cuáles de esos valores describen físicamente la pieza.

La navegación pública consulta PostgreSQL con el rol anónimo. La lectura de medios privados conserva la comprobación de permisos. El lanzador reutiliza la compilación local y las tarjetas utilizan miniaturas de 640 px. Las mediciones y las comprobaciones del navegador están en [Verificación](VERIFICATION.md).

| Fase | Archivos y funcionalidad entregada | Comprobación, decisiones y pendientes |
| --- | --- | --- |
| 0 · Investigación | `docs/CLIENT_BRIEF.md`, `PRD.md`, `references/`. Investigación de las cinco referencias, rutas del origen y datos disponibles | Se recibió el CSV y la autorización para la migración local de fichas y fotografías. Quedan por validar el stock físico, las tarifas, los datos legales y los créditos de proyectos |
| 1 · Arquitectura | Git, `AGENTS.md`, Next.js, React, TypeScript estricto, Tailwind, tokens, configuración Supabase, migraciones y tipos generados en `src/types` | PostgreSQL local verificado. El control de aplicaciones de Windows bloquea el binario local de Supabase Auth al arrancar el panel. Pendientes una distribución de Auth admitida por el equipo y las pruebas de Storage y SMTP del destino |
| 2 · Migración inicial | `scripts/discover.ts`, `download.ts`, `import.ts`, `prepare-sample.ts`, `data/sample.json`, manifiestos y `public/sample` | Ocho fichas reales y trece fotos verificadas. Prueba adicional del pipeline contra dos productos de la API. Se verificaron asociación, apertura de imágenes, hashes, reanudación y operación SQL idempotente. Importación en Supabase pendiente |
| 3 · Gestión de productos | `src/app/(admin)`, `src/components/admin`, `src/components/ui`. Dashboard, editor, borrador/publicación/archivo, duplicado, galerías, datos privados, categorías, atributos en ficha, CSV e historial | Se probaron la escritura transaccional, los conflictos de edición y el acceso denegado sin rol. Subida y publicación verificadas en el almacén local. Pendientes la validación del personal y Storage del entorno externo |
| 4 · Web pública | Catálogo con colores, materiales, etiquetas, categorías y fechas, URL compartible y filtros adaptados al móvil. La ficha y el selector rápido heredan el intervalo. Los encabezados usan Instrument Serif en redonda | Las fechas pendientes de recuento figuran por confirmar. Quedan pendientes las facetas numéricas y la validación de medidas |
| 5 · Solicitudes | Registro rápido, verificación, cuenta, proyectos privados por cliente, expedientes, último mensaje, conversación paginada, visitas y bandeja de revisión | En local la cuenta recibe un código real en Mailpit. La solicitud se envía íntegramente en la web. Pendiente configurar entrega SMTP al público |
| 6 · Presupuestos y reservas | Precios por periodo, cupón fijo o porcentual con restricciones, transporte, impuestos, caducidad, aceptación, impresión/PDF del navegador, confirmación atómica con fechas por línea, agenda agrupada por proyecto, entrega, devolución y cancelación | Pruebas con SQL y dos sesiones de navegador. Pendientes interfaz de reservas telefónicas y reprogramación, gestión visual de bloqueos de mantenimiento y validación de existencias reales |
| 7 · Contenidos | Nosotros presenta tres perfiles con sus retratos originales. Contacto permite llamar, solicitar cita y abrir la ruta al almacén. Proyectos muestra seis escenas ampliables y los proyectos publicados en la base. Novedades lee las noticias publicadas | Procedencia de nueve fotografías en `data/editorial-images.json`. El origen no identifica las producciones de estas escenas. El panel permite editar noticias, proyectos, datos públicos y biografías. Quedan pendientes créditos aprobados, textos legales y plazos de conservación |
| 8 · Migración completa | Importación del CSV en PostgreSQL local. Originales y copias WebP, conciliación por ID, jerarquía, galería y hash | 1.808 fichas locales, 168 categorías, 1.801 asociaciones de fotos de producto y 167 portadas de categoría. Las 1.800 fichas nuevas son borradores. Pendientes revisión de almacén, publicación y pruebas de redirecciones en destino |
| 9 · Calidad y preparación | `tests/`, Vitest, Playwright, comprobación de tipos, lint, build y diagnóstico Lighthouse | Continúa con Auth, Storage y correo reales, concurrencia en PostgreSQL multiusuario, restauración de copias y métricas con catálogo completo. Producción requiere aprobación expresa |

Las selecciones guardadas por versiones anteriores heredan sus fechas iniciales por pieza. Los presupuestos antiguos conservan las fechas de la copia emitida.

## Qué revisar antes de la siguiente entrega

La guía de portada empieza por seleccionar piezas y después elegir fechas. GSAP coordina la entrada del menú, las dos líneas del titular, la guía y las categorías. El párrafo bajo el titular equilibra sus líneas dentro de un ancho máximo de 32 ch. Con movimiento reducido, la página se presenta directamente y los saltos internos son inmediatos.

Al desplazarse por la portada, el vídeo y su fotografía de respaldo avanzan más despacio que el contenido. «Objetos con historia» se desenfoca progresivamente al acercarse a la cabecera fija y recupera la nitidez al volver arriba. Las instrucciones y los controles siguen legibles. Ambos efectos respetan el ajuste de movimiento reducido.

La cabecera y sus desplegables usan cristal sobre el banner de inicio. GSAP los lleva al verde corporativo durante el scroll. En las páginas interiores se muestran en verde sólido. Los saltos internos dejan espacio para el menú.

La portada superpone el menú y una guía de cinco pasos sobre el vídeo facilitado `202611301619-e13cefe1-0a7c-44fa-99b0-544202531418.mp4`. El bucle usa un fundido. Con movimiento reducido se presentan la fotografía y la guía estática.

La marca y los titulares recuperan las tildes originales. El margen público es fluido, entre 16 y 48 px, también en monitores ultrapanorámicos.

La marca y los titulares utilizan Junicode Regular e Italic del archivo junicode-1.002.zip. Los encabezados llevan un espaciado de −0,015 em.

El botijo de la cabecera se reconstruyó a partir del vídeo original `202611301757-cc96c8dd-c02f-4470-8601-9d16344102b2.mp4`. Potrace simplificó los contornos de 23 vistas y el flujo óptico permitió interpolar sus curvas hasta cerrar la vuelta. La animación `public/marca/botijo.json` dibuja dos rellenos SVG compuestos en verde y crema sobre fondo transparente. El dibujo ocupa el mismo marco de 1,12 em y queda elevado 0,075 em junto a Junicode.

El reproductor SVG ligero de lottie-web avanza una vuelta por cada 512 px de scroll y conserva la orientación al parar. Con movimiento reducido se sirve `botijo-reposo.svg`, que coincide con la primera pose. En Chrome se verificaron las 230 posiciones del giro, la continuidad al cerrar el bucle y la correspondencia con el SVG de reposo. Las pruebas de escritorio y móvil cubren también el giro inverso, la estabilidad de las dimensiones y el cambio de preferencia durante la sesión.

La comprobación de ESLint de `src` y `tests` pasa. Queda pendiente el lint global de la herramienta instalada `design-taste-frontend`, que comunica 15 errores en sus archivos `fx.js` y `photo.js`.

La portada, el catálogo, las cabeceras editoriales, las fichas, el pie y el panel comparten una cuadrícula fluida de doce columnas en escritorio. El enlace «Volver arriba» utiliza el desplazamiento nativo y respeta la preferencia de movimiento reducido.

La web pública comparte un desplazamiento con inercia para rueda y trackpad. Adopta los parámetros observados en [Cipher Digital](https://cipherdigital.com/) con Lenis (interpolación 0,08 y multiplicador de rueda 0,85), sincronizado con GSAP. Sustituye al controlador de rueda que solo actuaba en la portada. El gesto táctil y el movimiento reducido utilizan el desplazamiento nativo.

El pie público enlaza a `/legal`, que reúne privacidad y los documentos de cookies y condiciones publicados en la web original. Antes del cambio de dominio, conservar las dos rutas originales o migrar sus documentos y actualizar los enlaces.

El acceso indica la bandeja de entrega del código según el entorno. El reenvío conserva el tipo de código (alta o acceso) y avisa si el servicio limita o rechaza el intento.

Al probar el calendario a 320 px se detectó que la cabecera desbordaba la ficha y el catálogo. Se ajustaron los espacios de navegación y las columnas del pie, y se comprobó el ancho de ambas páginas. Las ocho piezas de muestra siguen pendientes de verificación física.

El catálogo adopta las proporciones de las capturas de Rialto. La columna de filtros ocupa un 9 % del ancho, con límites de 148 y 232 px, y se pliega en móvil. Las tarjetas muestran la fotografía completa en un marco cuadrado, la categoría, el nombre y la referencia cuando consta. Las etiquetas y colores se consultan en el panel de filtros para dejar espacio a las fotos. Se muestran seis piezas por fila desde 1440 px y una hasta 600 px. La cabecera móvil y sus desplegables cubren todo el ancho de la pantalla. El logotipo y los controles conservan el margen interior de la página al desplazarse.

Hasta 960 px, el botón de tres líneas abre el menú. El fondo claro baja desde el borde superior de la pantalla y el logotipo, fijo en la cabecera, transiciona a verde oscuro al paso del fondo. Los enlaces empiezan debajo de la barra con «Mi cuenta» como primer acceso destacado. La selección sigue accesible en la barra y el contacto y la búsqueda quedan al pie del menú. La animación respeta la preferencia de movimiento reducido.

Los códigos de descuento están pausados en la selección, la emisión de presupuestos y el panel. PostgreSQL conserva los importes históricos y rechaza códigos al emitir presupuestos nuevos.

1. Crear la cuenta del propietario con el configurador de Windows. Para staging, preparar el Supabase de destino y contrastar Auth, Storage, SMTP y la importación antes de su uso público.
2. Pedir al almacén que revise las asociaciones, la jerarquía, el contenido de las fichas y el dato de existencias. Validar edición de fotografías desde un teléfono.
3. Validar tarifas, descuentos, transporte, impuestos y márgenes del almacén con una producción real. Verificar la recepción en el correo externo de las cuentas al preparar staging.
4. Revisar las diez piezas sin foto, las cuatro sin SKU y las 957 sin cantidad en el CSV. Las diez fichas sin imagen también tienen la galería vacía en la Store API. Con la autorización de staging, importar el lote conciliado y verificar las redirecciones de las fichas que se publiquen.

El [calendario del equipo](CALENDARIO.md) comparte el panel con la agenda de alquileres. Quedan pendientes el acceso de aceptación con una cuenta del almacén en un entorno con Supabase Auth operativo y la programación del trabajador de correo con el remitente verificado de la empresa. En este Windows, la directiva de firma bloquea el ejecutable local de Auth (evento 3077 de Code Integrity).

Las instrucciones para reproducir la aplicación y las pruebas están en el [README](../README.md). Las cifras y el alcance están en el [informe de verificación](VERIFICATION.md). La evidencia de la muestra está en [el informe de origen](references/CATALOGO_ORIGINAL.md).
