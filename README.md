# Andalucía Props

Aplicación de alquiler de mobiliario y atrezzo para equipos de cine, televisión, publicidad, teatro y eventos. El visitante reúne piezas y fechas en una selección. El almacén revisa la solicitud antes de ofrecer un presupuesto y confirmar una reserva.

Abre el [catálogo local de 1.808 piezas](.local/catalogo.html) para revisar las fichas y sus fotografías en este equipo. La aplicación guarda el catálogo, las cuentas, los mensajes y las reservas en PostgreSQL. El estado del panel y del servicio de acceso está en la [guía del almacén local](docs/ALMACEN_LOCAL.md).

## 1. Abrir la web en este equipo

Haz doble clic en **iniciar.cmd** en la carpeta del proyecto. También puedes iniciarla desde PowerShell con el siguiente comando.

```powershell
.\iniciar.cmd
```

El lanzador usa Node.js instalado en Windows o el runtime local de Codex disponible en este equipo. Las dependencias del proyecto se gestionan con pnpm. La terminal indica la dirección. Abre [la portada local](http://127.0.0.1:3000). Mantén la terminal abierta mientras trabajas. Para detener la aplicación, pulsa `Ctrl+C`.

### Primer acceso del propietario

1. Deja **iniciar.cmd** abierto. En Windows x64 el lanzador prepara y arranca PostgreSQL, Supabase Auth, PostgREST, las fotografías y la bandeja local de verificación. En este equipo las herramientas ya están instaladas.
2. Haz doble clic en **[configurar-administrador.cmd](configurar-administrador.cmd)**. Elige el correo y la contraseña del propietario. La contraseña no aparece al escribirla. También puedes dar permisos a una cuenta que ya hayas registrado y verificado. El configurador solo funciona en la instancia local y se ejecuta desde el ordenador del propietario.
3. Entra en el [panel del almacén](http://127.0.0.1:3000/admin). Para las siguientes sesiones basta con el acceso del panel y tus credenciales. Un cliente que se registra desde la web recibe una cuenta de cliente.
4. Para hacer el recorrido como cliente, abre otra ventana privada. Regístrate desde **Mi selección**, escribe el código de confirmación y envía la solicitud. En este entorno, **Abrir bandeja de pruebas local** muestra el código de desarrollo. Para la operación diaria, el cliente y el almacén trabajan desde la web.

La base de datos y las imágenes subidas en Windows se conservan en `.local`. Esta carpeta contiene también secretos de la instancia. Consérvala al actualizar o mover la aplicación. La [guía del entorno local](docs/ALMACEN_LOCAL.md) explica servicios, copias y pruebas.

**En otro equipo**, instala Node.js 24.13 o posterior y la versión de pnpm fijada en `package.json`. Desde la raíz del proyecto:

```sh
pnpm install --frozen-lockfile
```

En Windows x64, ejecuta después `iniciar.cmd`. Para usar Supabase gestionado o la pila de Docker, configura las variables indicadas en el apartado 4 y ejecuta `pnpm dev --hostname 127.0.0.1`.

Si el puerto 3000 ya está ocupado, puedes elegir otro con `pnpm dev --hostname 127.0.0.1 --port 3002` y abrir la dirección indicada por la terminal.

## 2. Qué puedes probar ahora

| Dirección local | Para qué sirve |
| --- | --- |
| [Inicio](http://127.0.0.1:3000/) | Portada, categorías del almacén, piezas destacadas y proceso de alquiler |
| [Catálogo](http://127.0.0.1:3000/catalogo) | Buscar piezas, filtrar, ordenar, abrir fichas y añadir artículos |
| [Ejemplo de búsqueda por SKU](http://127.0.0.1:3000/catalogo?q=BUTACA-0003) | Encontrar el sillón victoriano de la muestra |
| [Mi selección](http://127.0.0.1:3000/seleccion) | Ver fotografías, modificar cantidades, indicar fechas y preparar los datos de producción |
| [Nosotros](http://127.0.0.1:3000/nosotros) | Conocer a Sergio, Nuria y Vanesa y consultar los servicios de alquiler, ambientación y construcción |
| [Proyectos dentro de Nosotros](http://127.0.0.1:3000/nosotros#proyectos) | Recorrer seis escenas del archivo original y ampliar sus fotografías. Con Supabase aparecen también los proyectos publicados |
| [Contacto](http://127.0.0.1:3000/contacto) | Llamar al equipo, escribir con un dossier, pedir cita para visitar el almacén en Utrera y abrir la ruta en Google Maps |
| [Novedades](http://127.0.0.1:3000/novedades) | Leer las noticias publicadas por el equipo |
| [Mi cuenta](http://127.0.0.1:3000/cuenta) | Seguir solicitudes, responder presupuestos y hablar con el almacén |
| [Panel del equipo](http://127.0.0.1:3000/admin) | Gestionar props, solicitudes, alquileres por fecha, publicaciones y datos de empresa |

### Un recorrido de ejemplo

1. Abre el catálogo y busca **BUTACA-0003**. La URL conserva el texto de la búsqueda. Puedes copiarla y compartirla.
2. Abre la ficha del sillón o pulsa **+** en la fotografía del catálogo para consultar el calendario. Indica cuántas unidades necesitas y marca primero la recogida y después la devolución. Puedes cambiar de mes entre ambos días o escribir las fechas en los campos. Pulsa **Añadir a mi selección**. También puedes guardar la pieza y elegir las fechas más tarde.
3. En **Mi selección**, revisa la recogida y devolución de cada pieza e indica el **Nombre del proyecto**. Puedes elegir un nombre anterior para agrupar más alquileres en ese proyecto. Elige recogida en almacén o transporte y añade las observaciones que necesite el equipo.
4. Recarga la página. La selección sigue en ese navegador. También puedes cambiar cantidades o quitar una pieza.
5. Crea tu cuenta con correo y contraseña, verifica el código recibido y pulsa **Enviar solicitud**. Se abrirá su conversación y el almacén podrá revisarla en el panel. Las existencias solo se comprometen al confirmar una reserva.

La muestra contiene **ocho productos reales, cuatro familias, seis subcategorías y trece fotografías**. Ocho fotografías corresponden a productos, cuatro a categorías y una al portfolio. Las fichas conservan su nombre, SKU y enlace original. En el calendario, **Disponible** permite solicitar una pieza en fechas libres. Con un recuento verificado se comprueban también las cantidades. **Sin disponibilidad** indica que no caben las unidades o hay un bloqueo. **Por confirmar** permite consultar cantidades múltiples pendientes de recuento. Cada pieza conserva sus fechas. Para alquilar la misma pieza en dos periodos, añádela una vez por periodo.

### Cómo funcionan las páginas del equipo, proyectos y contacto

En **Nosotros**, «Conoce al equipo» lleva a los tres retratos y sus biografías. El apartado de servicios enlaza el alquiler con el catálogo y la construcción a medida con ejemplos del archivo.

En **Nosotros**, «Ver nuestros proyectos» lleva al archivo. Desliza el carrusel o usa sus flechas para recorrer las escenas. Pulsa una fotografía para verla completa y ciérrala con la cruz o con Escape. Los proyectos publicados desde el panel aparecen con su título, texto y portada encima del archivo.

En **Contacto**, «Pedir cita en la web» crea una solicitud de visita en la cuenta. El equipo acepta la cita y acuerda la hora en la conversación. El teléfono y el correo siguen disponibles para consultas directas. «Cómo llegar» abre Google Maps en el punto del almacén.

En **Panel → Datos de la empresa** puedes cambiar correo, teléfono, dirección, mapa, Instagram, presentaciones de las tres páginas y biografías. **Contenidos** permite crear o editar proyectos y novedades con fotografía, texto y estado de publicación. Las nueve fotografías del archivo inicial se identifican en el [manifiesto editorial](data/editorial-images.json).

## 3. Cómo se elige el catálogo

**Vista previa sin servicios.** El servidor lee `data/sample.json` y muestra las fotos de las fichas desde `data/sample-media`. Las imágenes editoriales de la muestra están en `public/sample`. Puedes buscar por nombre o referencia, filtrar por categoría, ampliar fotografías y conservar la selección.

**Modo conectado.** Cuando fijas la URL y la clave pública de Supabase, las fichas, categorías, facetas y solicitudes proceden de PostgreSQL. Una base recién creada muestra un catálogo vacío hasta importar o crear y publicar piezas. Una caída del servicio genera un estado de error. Los ID de la muestra corresponden a WooCommerce y las fichas conectadas utilizan UUID. Si el catálogo conectado contiene la pieza importada, al enviar se resuelve su referencia antigua y se conserva la selección anterior. Si falta una pieza, revisa la selección.

En **Catálogo**, puedes buscar una referencia, abrir una categoría o combinar colores, materiales, estilos y etiquetas. Dos colores amplían la búsqueda a cualquiera de ellos. Al añadir un material o una etiqueta, la pieza debe cumplir también ese criterio. Cada filtro activo se puede quitar por separado. La URL conserva la búsqueda, la ordenación y las fechas para compartirla con producción.

En móvil, **Filtros** abre las opciones junto al listado. **Disponibilidad** muestra las piezas disponibles durante todo el periodo elegido. Las fechas pasan al calendario de la ficha y al botón **+**. El almacén puede incorporar colores, materiales y etiquetas en **Productos → Editar producto**. Las opciones públicas proceden de las fichas publicadas.

La búsqueda conectada normaliza tildes y mayúsculas, prioriza la referencia exacta y emplea índices de texto completo y trigramas. Los precios y las notas del almacén son privados.

### Tipografía de los encabezados

Los encabezados de la web usan Utrera Serif Regular. El logotipo usa Junicode. La maqueta prueba MD UI para lectura y controles, MD UI XS para textos pequeños y MD UI XL para la entradilla y el menú móvil.

Next.js carga las fuentes estáticas Regular e Italic de [Utrera Serif](Utrera-Serif/README.md) desde `Utrera-Serif/woff2/`. Ambas corresponden al peso 400 y tamaño óptico 48 del espécimen. [Licencia OFL](Utrera-Serif/licenses/OFL.txt)

Para probar MD UI en Windows, ejecuta `scripts/local/install-md-ui.ps1 -ArchivePath "ruta\Mass-Driver Trial Fonts.zip"` en PowerShell y vuelve a abrir el almacén. El instalador conserva los OTF originales de las tres variantes en `public/fonts/md-ui/`. Las instalaciones sin este paquete utilizan Manrope.

## 4. Activar Supabase y entrar en administración

El lanzador de Windows ya conecta la aplicación con sus servicios locales. Las siguientes instrucciones son la alternativa con Docker y la CLI oficial de Supabase para otro entorno. En un proyecto externo, configura SMTP y las plantillas de código y restringe las cuentas de personal mediante roles.

1. Desde la raíz, ejecuta `supabase start`. En un proyecto local nuevo la CLI inicia PostgreSQL, Auth, Storage y Studio y aplica las migraciones. Para una base local existente, revisa el estado y aplica las migraciones pendientes con `supabase migration up --local`.
2. Copia `.env.example` a `.env.local`. Obtén la URL y la clave pública de la instancia local con `supabase status`. Pega los valores en `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Reinicia Next.js tras cambiar estas variables.
3. Crea una cuenta del equipo en **Authentication → Users** de Studio del proyecto de desarrollo. Verifica el correo y copia el UUID de esa cuenta. Este es un paso de configuración inicial del responsable técnico.
4. En el editor SQL del mismo proyecto, sustituye el marcador por el UUID real y asigna el rol. Usa `employee` para personal autorizado de almacén o `admin` para el propietario. La primera entrega permite a ambos operar el catálogo.

```sql
insert into public.profiles (id, role)
values ('<uuid-de-la-cuenta-verificada>'::uuid, 'admin')
on conflict (id) do update set role = excluded.role;
```

5. Abre [el acceso del equipo](http://127.0.0.1:3000/acceso?panel=1), introduce el correo y la contraseña de esa cuenta y entra en **Productos**. El trabajo diario se hace desde el panel.

El panel también pide el segundo factor de la cuenta del equipo. Las acciones del editor utilizan la sesión verificada. El importador, el trabajador de correo y la carga de fotografías usan credenciales separadas. [Acceso y operaciones en Windows](docs/ALMACEN_LOCAL.md)

### Variables del entorno

| Variable | Uso |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Conectar la aplicación al proyecto elegido |
| `SUPABASE_SERVICE_ROLE_KEY` | Proceso privado de importación |
| `MAIL_WORKER_TOKEN`, `CATALOG_UPLOAD_TOKEN` | Credenciales privadas de los roles limitados de correo y carga en Supabase Storage, respectivamente |
| `NEXT_PUBLIC_SITE_URL` | Origen de URL canónicas, sitemap y metadatos. Por defecto, localhost |
| `ENABLE_INDEXING` | Mantén `false` en desarrollo y staging. Requiere aprobación del sitio definitivo para cambiarlo |
| `WC_CONSUMER_KEY`, `WC_CONSUMER_SECRET` | Opcionales. Solo lectura autorizada de la API original |
| `MIGRATION_MEDIA_ORIGINS` | Orígenes adicionales autorizados para fotografías |
| `RESEND_API_KEY`, `MAIL_FROM`, `WAREHOUSE_EMAIL` | Credencial privada, remitente autorizado y correo de recepción del almacén |

## 5. Trabajar en el panel

### Crear o editar una pieza

En **Productos → Crear producto**, escribe el nombre. El editor propone un slug que puedes revisar. Ese slug identifica la URL pública. Añade referencia, descripción, etiquetas, categorías y atributos si conoces los valores.

El apartado de fotografías admite varios archivos en una selección. Se procesan en orden, se validan en el servidor y se guardan en Supabase Storage. Mueve una imagen con arrastrar y soltar o con las flechas. La primera es la fotografía principal. Escribe un texto alternativo que describa lo que aparece.

En **Datos internos del almacén**, registra las unidades conocidas, la ubicación y las notas. Un campo de cantidad vacío significa *pendiente de inventariar* y cero significa *cero unidades*. Guarda como **Borrador** mientras preparas la ficha. Selecciona **Publicado** para hacerla visible o **Archivado** para retirarla del catálogo. Puedes volver a borrador para despublicar.

La edición comprueba si otra persona guardó una versión posterior. Si aparece un conflicto, vuelve a abrir la ficha y revisa los cambios. En la ficha existente puedes desplegar el historial. **Duplicar** abre una copia en borrador y solicita una nueva referencia y URL.

### Organizar categorías y atributos

Desde **Categorías**, crea una raíz o elige una categoría superior. Edita nombre, slug, posición, descripción y fotografía. Las raíces ordenadas dan acceso al catálogo desde la portada. El árbol rechaza ciclos. Los atributos se pueden crear directamente en la ficha con una línea por atributo y valores separados por comas.

### Operaciones de varias piezas

En la lista de productos puedes seleccionar filas de una página y cambiar su estado conjuntamente. **Exportar CSV** descarga las fichas administrativas. El CSV contiene ID, versión, nombre, slug, SKU, descripción y estado. **Importar CSV** admite hasta 100 filas y 1 MiB por archivo. Conserva ID y versión para editar. Déjalos vacíos para crear una ficha. El resultado indica las filas guardadas y los conflictos que debes revisar. El importador de WooCommerce tiene un formato y recorrido propios, descritos más abajo.

## 6. Gestionar solicitudes, conversaciones y alquileres

| Paso | Qué hace el cliente o el equipo |
| --- | --- |
| Enviar solicitud | El cliente prepara piezas y fechas, inicia sesión y pulsa **Enviar solicitud**. Puede solicitar transporte |
| Revisar | En **Solicitudes**, el almacén abre el expediente, comprueba las unidades disponibles por pieza, responde en la conversación y acepta o rechaza |
| Presupuestar | Tras aceptar la solicitud, introduce el precio por unidad para **todo el periodo**, el transporte, el impuesto y la validez. Los precios desconocidos se completan en ese momento |
| Consultar el presupuesto | El cliente puede imprimirlo desde **Mi cuenta** y acordar las condiciones en privado. Las fechas ya están reservadas desde que el almacén pulsó **Aceptar solicitud** |
| Entregar y devolver | En el expediente, pulsa **Registrar entrega** y después **Registrar devolución**. El **Calendario del equipo** permite consultar días, intervalos y piezas. También se abre desde la ficha del prop |

**Chat privado.** Cada solicitud y cada cita tienen su propia conversación. Los mensajes aparecen en la cuenta del cliente y en el panel, se actualizan con la página abierta y se conservan al salir. La lista de solicitudes muestra el último mensaje.

Los presupuestos anteriores conservan el descuento con el que se emitieron. Los códigos están desactivados para las nuevas solicitudes y presupuestos.

**Existencias.** Las ocho fichas de la muestra se importaron con cantidad desconocida. Se ofrecen por defecto en fechas libres para solicitar una unidad. Para publicar la disponibilidad de varias unidades, abre **Productos → Datos internos del almacén**, introduce el recuento y marca **Existencias verificadas para el calendario público**. Una cantidad registrada de cero impide ofrecer la pieza.

### Verificación y avisos opcionales

La selección anónima se guarda en el navegador. Para enviarla, el cliente verifica su correo mediante Supabase Auth. Las plantillas locales muestran el código que debe introducir. En el entorno de Windows, abre la [bandeja local](http://127.0.0.1:45485). Con Docker usa la dirección de pruebas que muestre `supabase status`. En un proyecto alojado, configura las plantillas de confirmación y acceso para incluir el código `{{ .Token }}`.

La solicitud y sus artículos se guardan juntos. Si falla la conexión durante el envío, repetir la misma solicitud conserva su identificador. En **Mi cuenta** y **Panel → Solicitudes**, cada proyecto reúne sus expedientes. En el **Calendario del equipo**, **Reservas del periodo** agrupa las reservas por proyecto y muestra las piezas que coinciden con el filtro. Dos clientes pueden usar el mismo nombre de proyecto en cuentas independientes. El sistema deja dos avisos en cola, uno para el cliente y otro para el almacén.

El almacén local entrega los avisos a Mailpit. En un entorno con Resend, el trabajador usa `MAIL_WORKER_TOKEN`, la conexión pública de Supabase y un remitente verificado. `pnpm mail:deliver` procesa hasta 25 avisos por ejecución y envía correo real. Si falla la entrega, la solicitud queda guardada.

El modelo incluye presupuestos y reservas y la función transaccional de confirmación. Recogida y devolución cuentan como días ocupados. La base compara el stock con el **máximo de unidades ocupadas a la vez** e incluye los bloqueos y márgenes logísticos. Puedes comprobar dos intentos de reserva simultáneos en una instancia local de pruebas con `pnpm test:concurrency`. Requiere `TEST_STAFF_ACCESS_TOKEN` de una sesión de empleado y deja una pieza de prueba en borrador para auditar el resultado. El [flujo de alquiler](docs/RENTAL_WORKFLOW.md) detalla los estados y las reglas de ocupación.

## 7. Recuperar el catálogo y las fotografías

La [guía de migración](docs/MIGRATION.md) explica las fuentes, las opciones de cada comando, los errores, la reanudación y la conciliación. El recorrido habitual es **descubrir → descargar → importar en borrador → revisar → publicar fichas**.

| Comando | Resultado |
| --- | --- |
| `pnpm catalog:sample` | Reconstruye el lote de trabajo de las ocho piezas conocidas y sus asociaciones |
| `pnpm catalog:discover --limit 5` | Recupera una muestra de la API y genera productos, categorías, redirecciones e informe |
| `pnpm catalog:discover --csv ruta/productos.csv --limit 5` | Lee el CSV oficial entregado por la empresa |
| `pnpm catalog:images --limit 8` | Verifica los originales presentes y procesa asociaciones pendientes |
| `pnpm catalog:import --limit 8` | Comprueba hashes, sube imágenes optimizadas al bucket privado e importa el lote en borrador |

Los comandos operan sobre el directorio de migración activo. `catalog:sample` y `catalog:discover` generan listas distintas. Para experimentar con otra fuente, apunta `MIGRATION_DIR` a una carpeta nueva y conserva la evidencia previa. La importación necesita un Supabase de destino. Las operaciones completas usan una confirmación expresa del operador. En esta entrega la extracción fue acotada.

**Dónde mirar el resultado.** `data/migration/sample-report.json` y `sample-image-manifest.json` son la evidencia de la muestra. El informe de trabajo `data/migration/migration-report.json` cuenta descargas, duplicados, faltantes, bytes e importaciones. Los originales están en `data/images` fuera de Git y las fotos de muestra de los productos en `data/sample-media`.

## 8. Organización del proyecto

| Ruta | Qué encontrarás |
| --- | --- |
| `src/app` | Páginas públicas, rutas del panel, autenticación y entrega de medios |
| `src/components` | Navegación, galerías, formularios y controles administrativos |
| `src/features` | Reglas del catálogo y selección del navegador |
| `src/lib`, `src/types` | Conexión SSR, autorización y tipos generados desde PostgreSQL |
| `src/styles/global.css` | Colores, fuentes, componentes y reglas responsive |
| `supabase` | Configuración local, migraciones versionadas y plantillas de correo |
| `scripts`, `data`, `public/sample` | Extracción, operaciones, evidencia y recursos de la muestra |
| `tests` | Pruebas de normalización, SQL, permisos y recorridos de navegador |
| `docs` | Encargo original, requisitos, decisiones y estado de cada fase |

## 9. Comprobaciones

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Vitest aplica las migraciones en **PostgreSQL temporal mediante PGlite**, con tablas auxiliares de Auth y Storage que existen solo en la prueba. Los casos comprueban permisos, búsqueda, importación repetida, solicitudes y ocupación de reservas. Mantienen los datos sintéticos separados del catálogo real.

Para Playwright, instala su Chromium con `pnpm exec playwright install chromium` o utiliza Chrome instalado en Windows con `$env:PLAYWRIGHT_CHANNEL='chrome'`. Abre primero el servidor local. Ejecuta `pnpm test:e2e`. Para probar una compilación optimizada, ejecuta `pnpm start --hostname 127.0.0.1 --port 3001` después del build y define `E2E_BASE_URL=http://127.0.0.1:3001` en el terminal de pruebas. Los recorridos públicos buscan un SKU real conocido. Las pruebas que crean cuentas y reservas se ejecutan contra el [almacén de pruebas independiente](docs/ALMACEN_LOCAL.md).

Los resultados de esta entrega, incluida la prueba con dos sesiones PostgreSQL y la medición de Lighthouse, están en el [informe de verificación](docs/VERIFICATION.md).

## 10. Diagnóstico rápido

| Síntoma | Qué comprobar |
| --- | --- |
| El panel pide conectar Supabase | En Windows abre `iniciar.cmd`. Si usas Supabase externo, comprueba su URL, la clave pública y las migraciones |
| El acceso funciona, pero la cuenta no puede entrar en administración | Comprueba el UUID en `profiles` y el rol asignado |
| El catálogo conectado está vacío | Revisa el entorno de destino, la importación y el estado **Publicado** |
| Un filtro no aparece | Debe existir el atributo con valores en productos publicados |
| Una foto no carga | Comprueba el manifiesto, el objeto en Storage, la asociación y la política de lectura |
| El cliente recibió el código pero no el aviso del presupuesto | Son servicios distintos. Auth verifica la identidad. El trabajador de Resend procesa los avisos de solicitudes |
| El origen responde 401, 403 o limita las lecturas | Consulta el informe y solicita un CSV o un acceso autorizado al propietario |
| Faltan herramientas en Windows | El lanzador detecta el runtime de este equipo. En una instalación nueva se requieren Node y pnpm, y Docker y Supabase CLI para el entorno conectado |

## Documentación de referencia

- [Encargo original](docs/CLIENT_BRIEF.md), [requisitos y decisiones pendientes](docs/PRD.md) y [estado por fases](docs/ROADMAP.md).
- [Adaptación de WooCommerce y WooCommerce Bookings](docs/references/WOOCOMMERCE.md) y [operación del almacén local](docs/ALMACEN_LOCAL.md).
- [Arquitectura](docs/ARCHITECTURE.md), [base de datos](docs/DATABASE.md) y [seguridad y copias](docs/SECURITY.md).
- [Sistema de diseño](docs/DESIGN_SYSTEM.md), [flujo de alquiler](docs/RENTAL_WORKFLOW.md) y [migración del catálogo](docs/MIGRATION.md).
- [Investigación de la web original](docs/references/CATALOGO_ORIGINAL.md), [referencias visuales y funcionales](docs/references/REFERENCES.md) y [documentación oficial del stack](docs/references/TECHNOLOGY.md).
