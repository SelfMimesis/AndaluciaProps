# Estado por fases

En el menú, la página activa conserva el mismo filete oliva que se dibuja al pasar el puntero. Se comprobó el caso de «Proyectos» en escritorio y móvil.

Estado del almacén local a 1 de diciembre de 2026.

El lanzador de Windows abre la web local en el navegador. Si Windows bloquea el ejecutable de Auth en un almacén ya inicializado, PostgreSQL y el catálogo público pueden arrancar. El servicio de cuentas devuelve HTTP 503 hasta disponer de una instalación de Auth admitida. El panel mantiene su comprobación de sesión.

El catálogo navegable en el puerto 3000 incluye las 1.808 fichas del CSV. Tras la revisión se publicaron en esta instancia las 1.800 fichas importadas en borrador. Se restauró la clasificación editorial de las ocho piezas iniciales contrastando ID, URL y descripción. El importador local vuelve a aplicar esas anotaciones cuando corresponden al lote. Color, Material, Estilo y Etiquetas vuelven a estar disponibles. El CSV contiene atributos estructurados en una sola ficha, que enumera cuarenta valores por atributo. Queda pendiente clasificar las demás piezas e identificar cuáles de esos valores describen físicamente la pieza.

La navegación pública consulta PostgreSQL con el rol anónimo. La lectura de medios privados conserva la comprobación de permisos. El lanzador reutiliza la compilación local y las tarjetas utilizan miniaturas de 640 px. Las mediciones y las comprobaciones del navegador están en [Verificación](VERIFICATION.md).

| Fase | Archivos y funcionalidad entregada | Comprobación, decisiones y pendientes |
| --- | --- | --- |
| 0 · Investigación | `docs/CLIENT_BRIEF.md`, `PRD.md`, `references/`. Investigación de las cinco referencias, rutas del origen y datos disponibles | Se recibió el CSV y la autorización para la migración local de fichas y fotografías. Quedan por validar el stock físico, las tarifas, los datos legales y los créditos de proyectos |
| 1 · Arquitectura | Git, `AGENTS.md`, Next.js, React, TypeScript estricto, Tailwind, tokens, configuración Supabase, migraciones y tipos generados en `src/types` | PostgreSQL local y Supabase Auth en Docker verificados. Quedan pendientes las pruebas de Storage y SMTP del destino |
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

El 3 de diciembre se restableció el acceso local después de que Windows bloquease el ejecutable nativo de Auth. Tras reiniciar el equipo, Docker Desktop 4.101.0 y WSL 2 ejecutaron la imagen oficial de Supabase Auth v2.199.0. El servicio de trabajo devolvió HTTP 200 y la web mostró el formulario de acceso. En una base aislada se verificaron en Chrome el acceso con contraseña, la apertura del [calendario del equipo](CALENDARIO.md), la recarga y el cierre de sesión. Quedan pendientes la aceptación por los propietarios con sus propias cuentas y la configuración del remitente de correo externo.

El calendario del equipo solo enseñaba las citas manuales. Ahora consulta también las fechas de cada línea de los expedientes en preparación y de las reservas. Agrupa las unidades del mismo movimiento y conserva el color del proyecto al confirmar la reserva. Las horas de los movimientos quedan sin especificar porque el expediente registra días. Las pruebas cubren cambios de estado, fechas por pieza, cancelaciones y acceso del personal. Se comprobaron en Chrome las cuatro vistas a 320, 390 y 1440 px, la persistencia del color, los filtros y la apertura del expediente desde una devolución.

La ocupación diaria y el detalle de las reservas se integraron en el calendario del equipo para eliminar la segunda cuadrícula. Los enlaces antiguos conservan las fechas, la pieza y la página solicitadas. El filtro por pieza se aplica también a los movimientos antes de sumar sus unidades. La selección de piezas ya incluye el catálogo completo. Sigue pendiente la gestión visual de los bloqueos de mantenimiento.

En la portada, «Categorías» y «Últimas incorporaciones» pasan de dos cuadrículas a galerías horizontales según la referencia de Made Good. Cada una tiene navegación táctil, por ratón y por teclado. La primera consulta hasta ocho familias y la segunda hasta diez fichas publicadas. El acceso a las categorías, las fichas y la selección rápida se mantiene.

Se redujeron la altura de las fotografías y los márgenes verticales de ambas galerías para acomodar también pantallas bajas. Los encabezados llevan una serif de peso 300 y un tamaño de 23 a 36 px.

Las instrucciones para reproducir la aplicación y las pruebas están en el [README](../README.md). Las cifras y el alcance están en el [informe de verificación](VERIFICATION.md). La evidencia de la muestra está en [el informe de origen](references/CATALOGO_ORIGINAL.md).

## Seguridad del almacén · 3 de diciembre de 2026

Se aplicaron las dos migraciones de seguridad a la instalación local. Se comprobó que las tablas de `public` y `storage` tienen RLS, que la confirmación interna de reservas está cerrada al rol autenticado y que Mailpit pide credenciales. El personal vincula su autenticador en el siguiente acceso. El propietario revisa los cambios de rol y los avisos atascados desde el panel.

La copia previa a las migraciones arrancó en otro PostgreSQL. Se recuperaron 1.808 fichas, dos cuentas y una solicitud. Se leyeron y verificaron por SHA-256 los 1.823 archivos distintos referenciados por productos y categorías. En la copia había cero presupuestos y cero reservas confirmadas. El recorrido de esos estados se ensaya con expedientes sintéticos en la instancia de pruebas.

La copia queda en el mismo disco. Sigue pendiente elegir un destino cifrado fuera del equipo y la frecuencia de las copias. La protección de `main` exige una revisión y el control de CI. La [propuesta de CI y dependencias](https://github.com/SelfMimesis/AndaluciaProps/pull/1) queda pendiente de revisión humana. El alcance operativo actual es exclusivamente local. [Guía de seguridad](SECURITY.md)

La compilación de producción, ESLint, TypeScript, las 33 pruebas de lógica y base de datos y los 32 recorridos de Chrome en escritorio y móvil terminaron correctamente. El ensayo incluyó la entrega en el buzón protegido y dos reservas simultáneas sobre la última unidad. Se corrigieron la reutilización de una foto existente al subirla de nuevo y un fallo de la caché de compilación de webpack en Windows.

## Pie público y marca

Se retiró de la portada el bloque «Del almacén a la escena» a petición del cliente. La guía de alquiler sigue disponible en la cabecera visual de la portada. Las últimas incorporaciones dan paso al pie con navegación, redes, contacto, accesos de cuenta y enlaces legales. El favicon tiene versiones SVG e ICO. La composición toma como referencia el [pie de Casa Momo](https://www.casamomo.at/).

El pie usa el verde de la cabecera, tipografía más pequeña y la altura disponible bajo la barra. Al llegar al final se oculta el menú central repetido y vuelve al subir. El botijo viaja delante de las letras en un bucle de borde a borde. Se retiró el botón de pausa a petición del cliente y se mantiene la alternativa estática para movimiento reducido.

Se ajustaron las posiciones de las columnas, la firma y los créditos a las guías de la comparativa. «Novedades» comparte columna con Instagram. La etiqueta «Contacto» abre la página de visitas al almacén y deja el correo y el teléfono alineados con las primeras filas del menú.

El pie sustituyó la tira de ocho imágenes por `public/marca/botijo-blanco.json` y una pose estática de las mismas líneas. Se regeneran con `node scripts/generate-footer-botijo.mjs` a partir de las curvas de las 23 vistas del botijo de la cabecera. La interpolación genera dos poses intermedias por vista, incluida la transición que cierra el giro. Los contornos crema quedan perforados y dejan ver el fondo.

Se limpiaron las motas aisladas del vientre en el giro del pie. La imagen de reposo se obtiene del primer fotograma limpio. Para valorar la marca a tamaño pequeño se probó un botijo SVG de una tinta en la cabecera, con el mismo nombre tipográfico y el giro de una vuelta por cada 512 px de desplazamiento.

Se conserva la versión minimalista elegida y se corrige el perfil que aplastaba el asa al girar. La cabecera pasa de 82 a 64 px en escritorio y de 66 a 56 px en móvil. El menú desplegado y la altura del pie usan la misma medida de la barra.

Las incorporaciones usan tarjetas verticales 2:3 que muestran la pieza completa. El botijo de cabecera toma la altura del botón de selección en escritorio y mide 28 px en el menú compacto.
La marca visible lleva A mayúscula en cabecera, pie y panel de administración.
Se recupera la inicial minúscula del logotipo. La cabecera mantiene el cristal hasta el pie, donde la navegación central se desvanece con desenfoque. El texto de la marca baja 2 px junto al botijo.
El filtro Color del catálogo combina rueda cromática, muestras neutras y metalizadas y selección por nombre con los tonos reales del inventario.
Los filtros del catálogo funcionan como un acordeón exclusivo. Categorías se abre al entrar y utiliza tipografía de 12 px y una barra de desplazamiento discreta.
Se admite un único color visual en el catálogo. Las fotos locales existentes y las nuevas cargas se indexan por tonos OKLab. La coincidencia cuenta detalles de cualquiera de las fotos de la pieza y se ordena antes de paginar. Los títulos largos se abrevian visualmente en una línea.
En las páginas interiores, una franja verde de la altura de la cabecera queda detrás del cristal al inicio y se desplaza con el contenido.
El catálogo añade tandas de 24 piezas al acercarse al final de la lista, con filtros, orden y reintento de carga. El cristal de la cabecera se funde con el verde en los últimos 160 px de aproximación al pie.
El catálogo muestra hasta 48 piezas iniciales y añade 24 con peticiones de lectura independientes; el pie aparece al acabar los resultados. Las referencias públicas del catálogo quedan en la ficha. La cabecera incorpora selector de diez idiomas y el menú móvil utiliza un único botón que se transforma en aspa en la esquina superior derecha.
El catálogo mantiene los filtros accesibles al bajar entre tandas. En móvil, abrirlos conserva la posición de las piezas. El selector de idioma usa un globo con meridianos, navegación por teclado y despliegue GSAP. Los campos de formulario muestran el foco de edición en el borde inferior.
La barra de categorías adopta la paleta verde y comparte eje con las flechas de los filtros.
Corregido el cambio de aspecto tras recargar el catálogo. El indicador de categorías se dibuja dentro del panel y la barra nativa queda fuera del área visible, incluso si su estilo cambia después de la carga.

El catálogo y el editor reúnen Estilo y Época en un filtro y permiten clasificar las piezas por género cinematográfico. Queda pendiente que el equipo de almacén asigne géneros a las fichas que correspondan.
La prueba del editor con inicio de sesión queda pendiente mientras Supabase Auth siga sin responder en el entorno local de pruebas. El guardado de clasificaciones se comprueba por separado en PostgreSQL.

La galería de categorías de la portada pasa de las primeras ocho familias del catálogo a una selección editorial ordenada. Cada tarjeta usa una fotografía facilitada por el cliente y enlaza al filtro correspondiente en PostgreSQL. El archivo `src/features/catalog/featured.ts` conserva el nombre y la huella SHA-256 de cada original.
Las ocho escenas de categorías se muestran completas a una altura más baja, con su proporción fotográfica y sin ampliación al pasar el cursor. El navegador elige la resolución según el ancho que ocupa cada imagen y la densidad de la pantalla.

Se retiró el botón de pausa del vídeo de portada a petición del cliente. El vídeo de fondo sigue la preferencia de movimiento del dispositivo y da paso a la fotografía cuando está activada la reducción de movimiento.
Se verificó que el MP4 de portada contiene una única pista de vídeo. La prueba de escritorio y móvil comprueba también que el reproductor está silenciado.

La analítica opcional incorpora consentimiento por proveedor, GA4 aislado de los formularios y grabaciones de Clarity en documentos editoriales. El sitemap lee únicamente slugs publicados. El bloque de controles de las galerías reserva su espacio al cargar para estabilizar el enlace directo al pie.

Queda pendiente del titular configurar los proyectos gratuitos, preparar el subdominio de medición, revisar el aviso de cookies y verificar los informes y la indexación en el dominio definitivo. La guía de activación y las comprobaciones están en [Analítica y SEO](ANALITICA_Y_SEO.md).

La página 404 utiliza el botijo de línea blanca en movimiento y enlaza al catálogo. La versión de movimiento reducido conserva el dibujo estático. El expediente y la versión imprimible del presupuesto emitido incluyen los datos del almacén para gestionar el pago en privado.
La pantalla de carga del catálogo pertenece al listado. Una ficha inexistente devuelve HTTP 404. Las páginas de novedades, privacidad y aviso legal conservan sus direcciones explícitas, de modo que la 404 global puede responder a las direcciones desconocidas incluso con JavaScript desactivado.

La marca de la cabecera móvil permanece visible al abrir y cerrar el menú. El selector de idioma centra la abreviatura con el globo tanto en móvil como en escritorio.
