# Analítica, experiencia de usuario y SEO

## Activación en el dominio definitivo

1. Crea una cuenta de Google Analytics a nombre de la empresa y una propiedad GA4 estándar. Elige la zona horaria de España y crea un flujo **Web** con la URL canónica. Copia el ID de medición que empieza por `G-`. En ese flujo desactiva la medición mejorada completa, la recogida de datos proporcionados por los usuarios y la detección automática de formularios. Mantén Google Signals y la personalización publicitaria desactivados. En conservación de datos elige dos meses para los datos de eventos y usuarios y desactiva el reinicio por nueva actividad. [Configuración oficial de GA4](https://support.google.com/analytics/answer/9304153?hl=es) · [Medición mejorada](https://support.google.com/analytics/answer/9216061?hl=es) · [Conservación](https://support.google.com/analytics/answer/7667196?hl=es)
2. En la administración de GA4, abre **Visualización de datos → Eventos** y marca `generate_lead` como evento clave. Puedes crear la marca con ese nombre antes de que llegue la primera solicitud. Si quieres desgloses en informes y exploraciones, registra dimensiones personalizadas de evento con los parámetros `filter_type`, `filter_action`, `category_group`, `result_range` y `error_class`. [Eventos clave](https://support.google.com/analytics/answer/13128484?hl=es)
3. Crea un proyecto gratuito de Microsoft Clarity con el dominio público de la web. En **Settings → Overview** copia el **Project ID**. Activa el requisito de consentimiento para cookies en la configuración del proyecto y selecciona el enmascaramiento **Strict**. Mantén desactivadas las conexiones publicitarias y las reglas de desenmascaramiento. [Alta del proyecto](https://learn.microsoft.com/en-us/clarity/setup-and-installation/getting-started) · [Enmascaramiento](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-masking)
4. En Google Search Console añade una propiedad **Dominio**. Crea en el DNS el registro TXT exacto que entrega Google, verifica la propiedad y conserva el registro. Si solo puedes verificar un **prefijo de URL**, elige etiqueta HTML y copia exclusivamente el valor de `content` en la variable de verificación. Search Console funciona con independencia del banner. [Verificación de propiedad](https://support.google.com/webmasters/answer/9008080?hl=es)
5. Asigna un subdominio HTTPS del mismo sitio a esta aplicación mediante el alojamiento y el DNS, por ejemplo `medicion.andaluciaprops.es`. Elige un subdominio sin cuentas, sesiones ni aplicaciones anteriores. La página principal y el subdominio deben ser **orígenes distintos**. La aplicación sirve allí el documento de medición y su JavaScript y descarta las rutas de interfaz. El certificado debe cubrir el subdominio. En el CDN conserva la cabecera CSP de la aplicación para `/medicion/ga`, sin añadir `X-Frame-Options: DENY` a esa respuesta.
6. Configura estas variables en el **entorno de producción, tanto para la compilación como para la ejecución**, y recompila en el despliegue autorizado. Conserva los indicadores apagados en desarrollo y vistas previas. En el almacén local no se necesitan cuentas ni identificadores.

| Variable | Valor que debe proporcionar el titular |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Origen HTTPS público canónico de la web |
| `GA4_MEASUREMENT_ID` | ID público del flujo web de GA4 |
| `GA4_FRAME_ORIGIN` | Origen HTTPS del subdominio de medición |
| `CLARITY_PROJECT_ID` | ID público del proyecto de Clarity |
| `GOOGLE_SITE_VERIFICATION` | Solo el token público de la metaetiqueta, si eliges ese método |
| `ANALYTICS_ENABLED` | `true` para ofrecer los proveedores configurados |
| `ENABLE_INDEXING` | `true` cuando el sitio esté listo para indexarse |

Las variables de muestra están en `.env.example`. Cada proveedor de analítica se habilita individualmente. El identificador de propiedad numérico de GA4 es distinto del ID de medición del flujo. La integración usa los servicios gratuitos, la etiqueta web de Google y la etiqueta de Clarity. Ningún conector necesita credenciales de Supabase, acceso a WordPress ni secretos de la API de Google.

## Qué se mide

| Evento de GA4 | Momento y datos |
| --- | --- |
| `page_view` | Una vista por navegación pública y entrada en selección. Las fichas se agrupan como `/catalogo/ficha`. Solo se reconocen orígenes de referencia predefinidos, sin rutas ni parámetros. |
| `catalog_search` | Consulta aplicada. Solo el tramo de resultados, desde cero hasta más de 50. |
| `catalog_filter` | Cambio de familia, color, material, época, género, etiquetas, orden o disponibilidad. Se indica aplicación o retirada. Las familias conocidas tienen códigos estables. Las nuevas se agrupan en `other` hasta incorporarlas a la lista. |
| `view_item` | Se muestra una ficha publicada. ID de inventario y cantidad 1. |
| `add_to_cart`, `remove_from_cart` | Piezas añadidas y líneas eliminadas de la selección. ID de inventario y cantidad. |
| `begin_checkout` | Primera interacción con los campos de una selección o primer envío. |
| `generate_lead` | El servidor devuelve la confirmación de una solicitud guardada. El almacén revisa y confirma el alquiler en una fase posterior. |
| `request_error` | Validación del formulario, fallo de envío o de conexión. Solo se envía la clase de error. |

GA4 usa eventos enviados explícitamente al marco de otro origen. El marco recibe una página normalizada y parámetros reconstruidos desde listas permitidas. Su etiqueta carece de acceso al DOM, la URL completa y el almacenamiento de la web principal. El texto buscado, los valores y fechas introducidos, los proyectos, las referencias de expedientes y los mensajes quedan fuera de los eventos. Las dimensiones de adquisición y de interacción automática pueden diferir de las de una instalación con etiquetado automático. Los informes reflejan exclusivamente visitas con consentimiento y sin bloqueo del proveedor.

Clarity se carga en **Nosotros** y **Proyectos** al entrar en un documento editorial limpio. Se omiten entradas con parámetros, fragmentos o referente y documentos con imágenes del almacén que pueden redirigir a enlaces firmados. El salto a otra zona sustituye el documento y sus observadores. El catálogo, la portada con selección rápida, los formularios de alquiler, contacto, acceso, cuenta, presupuestos y administración quedan fuera de la grabación. El cuerpo del documento tiene enmascaramiento explícito. En medición editorial, los enlaces al correo y al teléfono usan rutas fijas de la web para evitar que sus destinos aparezcan en la grabación.

## Consentimiento y operación

Aceptar y rechazar están en la primera capa con el mismo estilo. En el panel se puede autorizar cada finalidad por separado. La elección versionada se guarda en el navegador durante 180 días y se comunica entre pestañas. El rechazo conserva la navegación. La retirada está en **Configurar cookies** en el pie público y en el panel. Se comunica mediante Consent Mode de Google y Consent V2 de Clarity, se eliminan las cookies propias accesibles y se destruye el contexto del proveedor. El sitio no instala etiquetas ni envía señales de medición antes del permiso. El consentimiento publicitario permanece denegado. [Guía de la AEPD](https://www.aepd.es/guias/guia-cookies.pdf) · [Consent Mode de Google](https://developers.google.com/tag-platform/security/guides/consent) · [Consent V2 de Microsoft](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-consent-api-v2)

La segunda capa se encuentra en `/privacidad#cookies`. Antes de publicar, la empresa debe comprobar su identidad y contacto legal, el inventario real de cookies y los plazos, contratos y transferencias internacionales que correspondan a sus cuentas. Los proveedores reciben datos técnicos de conexión, incluida la IP en la conexión de red, y utilizan identificadores seudónimos. Guarda la versión desplegada del aviso y la configuración de los proyectos. Ante un cambio de finalidades o proveedores, revisa el aviso e invalida la versión de consentimiento. [Cookies de Clarity](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-cookies) · [Prevención de datos identificativos en GA](https://support.google.com/analytics/answer/6366371?hl=es)

## Verificación tras publicar

1. Abre una ventana privada limpia y la pestaña **Red** con conservación del registro. Antes de decidir, y después de **Rechazar todas** y recargar, comprueba que no hay solicitudes a Google Tag Manager, Google Analytics o Clarity. Comprueba también el almacenamiento de ambos orígenes.
2. Activa solo GA4. Entra en el catálogo, busca una palabra de prueba, cambia un filtro, abre una ficha y añade y elimina una pieza. En las peticiones de Analytics comprueba los eventos y los parámetros de la tabla. El valor de `page_location` solo lleva el grupo de página. Para el embudo completo usa una cuenta y una solicitud identificadas como prueba. Envía una solicitud y comprueba una sola aparición de `generate_lead` en **Tiempo real**. La creación del evento clave corresponde al titular de GA4. [Comprobar la recogida](https://support.google.com/analytics/answer/9333790?hl=es)
3. Activa solo Clarity. Desde la navegación de la web entra en `/nosotros` o en `/portfolio` sin parámetros. Recorre la página y, a continuación, entra en selección, acceso y cuenta. En Clarity comprueba que el recorrido editorial aparece en grabaciones y mapas de calor, el texto está enmascarado y las páginas privadas quedan fuera. Repite desde un móvil.
4. Abre dos pestañas, retira ambos permisos y comprueba las peticiones posteriores, las cookies propias y la persistencia tras recargar. Los datos ya recibidos se rigen por la conservación y los mecanismos de eliminación de cada proveedor.
5. Con la indexación ya habilitada, abre `/robots.txt` y `/sitemap.xml` en el dominio público. En Search Console envía el sitemap e inspecciona la portada y una ficha publicada. Comprueba la URL canónica, la respuesta HTTP y el HTML renderizado. Las consultas filtradas llevan `noindex`, las fichas tienen Open Graph y JSON-LD Product, y las áreas privadas tienen cabecera `X-Robots-Tag`. La traducción se aplica en el navegador y todas las lenguas comparten URL. Los informes de indexación y posicionamiento se completan después del rastreo de Google. [Sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) · [Inspección de URL](https://support.google.com/webmasters/answer/9012289?hl=es)
