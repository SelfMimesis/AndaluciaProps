# Andalucía Props

Aplicación de alquiler de mobiliario y atrezzo para equipos de cine, televisión, publicidad, teatro y eventos. El visitante reúne piezas y fechas en una selección. El almacén revisa la solicitud antes de ofrecer un presupuesto y confirmar una reserva.

Esta **primera entrega local** incluye una web navegable, un editor de productos protegido, las migraciones de PostgreSQL y las herramientas para recuperar el catálogo original. Puedes empezar por la muestra incluida, incluso si todavía no tienes cuenta de Supabase.

## 1. Abrir la web en este equipo

Haz doble clic en **iniciar.cmd** en la carpeta del proyecto. También puedes iniciarla desde PowerShell con el siguiente comando.

```powershell
.\iniciar.cmd
```

El lanzador usa Node.js instalado en Windows o el runtime local de Codex disponible en este equipo. Las dependencias del proyecto se gestionan con pnpm. La terminal indica la dirección. Abre [la portada local](http://127.0.0.1:3000). Mantén la terminal abierta mientras trabajas. Para detener la aplicación, pulsa `Ctrl+C`.

**En otro equipo**, instala Node.js 24.13 o posterior y la versión de pnpm fijada en `package.json`. Desde la raíz del proyecto:

```sh
pnpm install --frozen-lockfile
pnpm dev --hostname 127.0.0.1
```

Si el puerto 3000 ya está ocupado, puedes elegir otro con `pnpm dev --hostname 127.0.0.1 --port 3002` y abrir la dirección indicada por la terminal.

## 2. Qué puedes probar ahora

| Dirección local | Para qué sirve |
| --- | --- |
| [Inicio](http://127.0.0.1:3000/) | Portada, categorías del almacén, piezas destacadas y proceso de alquiler |
| [Catálogo](http://127.0.0.1:3000/catalogo) | Buscar piezas, filtrar, ordenar, abrir fichas y añadir artículos |
| [Ejemplo de búsqueda por SKU](http://127.0.0.1:3000/catalogo?q=BUTACA-0003) | Encontrar el sillón victoriano de la muestra |
| [Mi selección](http://127.0.0.1:3000/seleccion) | Ver fotografías, modificar cantidades, indicar fechas y preparar los datos de producción |
| [Proyectos](http://127.0.0.1:3000/portfolio), [novedades](http://127.0.0.1:3000/novedades) y [nosotros](http://127.0.0.1:3000/nosotros) | Consultar el archivo editorial y la información de la empresa |
| [Contacto](http://127.0.0.1:3000/contacto) | Consultar dirección del almacén, teléfono, correo e Instagram verificados |
| [Panel del equipo](http://127.0.0.1:3000/admin) | Acceder con una cuenta autorizada de Supabase |

### Un recorrido de ejemplo

1. Abre el catálogo y busca **BUTACA-0003**. La URL conserva el texto de la búsqueda. Puedes copiarla y compartirla.
2. Abre la ficha del sillón. Pulsa la fotografía para ampliarla. Elige dos unidades y añade la pieza a tu selección. La cantidad expresa lo que solicita la producción.
3. En **Mi selección**, introduce las fechas y el nombre de la producción. Elige recogida en almacén o transporte y añade las observaciones que necesite el equipo.
4. Recarga la página. La selección sigue en ese navegador. También puedes cambiar cantidades o quitar una pieza.
5. Con Supabase conectado y piezas publicadas en él, verifica tu dirección de correo y envía la solicitud. El panel del equipo muestra los artículos y las fechas. Las existencias solo se comprometen al confirmar una reserva.

La muestra contiene **ocho productos reales, cuatro familias, seis subcategorías y trece fotografías**. Ocho fotografías corresponden a productos, cuatro a categorías y una al portfolio. Las fichas conservan su nombre, SKU y enlace original. Las cantidades de almacén y las dimensiones siguen sin verificar. La ficha muestra la disponibilidad pendiente y omite los campos desconocidos.

## 3. Cómo se elige el catálogo

**Modo muestra.** Sin configuración de Supabase, el servidor lee `data/sample.json` y sirve los archivos de `public/sample`. Puedes navegar, buscar por nombre o referencia, filtrar por categoría, ampliar fotografías y conservar la selección. El acceso privado explica la dependencia que falta.

**Modo conectado.** Cuando fijas la URL y la clave pública de Supabase, las fichas, categorías, facetas y solicitudes proceden de PostgreSQL. Una base recién creada muestra un catálogo vacío hasta importar o crear y publicar piezas. Una caída del servicio genera un estado de error. Los ID de la muestra corresponden a WooCommerce y las fichas conectadas utilizan UUID. Para enviar una selección iniciada en modo muestra, vuelve a elegir las piezas en el catálogo conectado.

La búsqueda conectada normaliza tildes y mayúsculas, prioriza la referencia exacta y emplea índices de texto completo y trigramas. Solo aparecen filtros para atributos registrados. En la muestra actual, las categorías son el filtro disponible. La web pública mantiene ocultos los precios y las notas del almacén.

## 4. Activar Supabase y entrar en administración

Para desarrollo local necesitas Docker con el motor en marcha y la CLI oficial de Supabase disponible en el terminal. En esta máquina se ha verificado el esquema con PostgreSQL temporal. La pila completa de Auth y Storage requiere esos servicios.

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

La clave `SUPABASE_SERVICE_ROLE_KEY` se utiliza en procesos privados de importación y entrega de correo. Las acciones del editor utilizan la sesión del miembro del equipo y sus permisos. Mantén todos los secretos fuera de Git.

### Variables del entorno

| Variable | Uso |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Conectar la aplicación al proyecto elegido |
| `SUPABASE_SERVICE_ROLE_KEY` | Importar y procesar la cola de avisos desde el servidor |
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

## 6. Solicitudes, correo y reservas

La selección anónima se guarda en el navegador. Para enviarla, el cliente verifica su correo mediante Supabase Auth. Las plantillas locales muestran el código que debe introducir. En el entorno local, consulta la bandeja de pruebas en la URL que muestre `supabase status`. En un proyecto alojado, configura las plantillas de confirmación y acceso para incluir el código `{{ .Token }}`.

La solicitud y sus artículos se guardan juntos. Si falla la conexión durante el envío, repetir la misma solicitud conserva su identificador. El panel **Solicitudes** muestra fechas, producción, transporte, contacto y cantidades. El sistema deja dos avisos en cola, uno para el cliente y otro para el almacén.

Con un remitente verificado en Resend y las tres variables configuradas, `pnpm mail:deliver` procesa hasta 25 avisos pendientes. **Este comando envía correos reales.** Durante las pruebas usa destinatarios y credenciales del entorno de pruebas. La automatización periódica del trabajador forma parte de la configuración del entorno definitivo. Un envío de correo fallido conserva la solicitud recibida.

El modelo incluye presupuestos y reservas y la función transaccional de confirmación. Recogida y devolución cuentan como días ocupados. La base compara el stock con el **máximo de unidades ocupadas a la vez** e incluye los bloqueos y márgenes logísticos. Puedes comprobar dos intentos de reserva simultáneos en una instancia local de pruebas con `pnpm test:concurrency`. Requiere `TEST_STAFF_ACCESS_TOKEN` de una sesión de empleado y deja una pieza de prueba en borrador para auditar el resultado. La emisión de PDF, el editor comercial y el calendario tienen su estado en el [roadmap](docs/ROADMAP.md).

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

**Dónde mirar el resultado.** `data/migration/sample-report.json` y `sample-image-manifest.json` son la evidencia de la muestra. El informe de trabajo `data/migration/migration-report.json` cuenta descargas, duplicados, faltantes, bytes e importaciones. Los originales están en `data/images` fuera de Git. Las copias web de la pequeña muestra están en `public/sample`.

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

Para Playwright, instala su Chromium con `pnpm exec playwright install chromium` o utiliza Chrome instalado en Windows con `$env:PLAYWRIGHT_CHANNEL='chrome'`. Abre primero el servidor local. Ejecuta `pnpm test:e2e`. Para probar una compilación optimizada, ejecuta `pnpm start --hostname 127.0.0.1 --port 3001` después del build y define `E2E_BASE_URL=http://127.0.0.1:3001` en el terminal de pruebas. Los recorridos de muestra buscan un SKU real conocido y necesitan el modo muestra.

Los resultados de esta entrega, incluida la prueba con dos sesiones PostgreSQL y la medición de Lighthouse, están en el [informe de verificación](docs/VERIFICATION.md).

## 10. Diagnóstico rápido

| Síntoma | Qué comprobar |
| --- | --- |
| El panel pide conectar Supabase | Copia la URL y la clave pública a `.env.local` y reinicia el servidor |
| El acceso funciona, pero la cuenta no puede entrar en administración | Comprueba el UUID en `profiles` y el rol asignado |
| El catálogo conectado está vacío | Revisa el entorno de destino, la importación y el estado **Publicado** |
| Un filtro no aparece | Debe existir el atributo con valores en productos publicados |
| Una foto no carga | Comprueba el manifiesto, el objeto en Storage, la asociación y la política de lectura |
| El cliente recibió el código pero no el aviso del presupuesto | Son servicios distintos. Auth verifica la identidad. El trabajador de Resend procesa los avisos de solicitudes |
| El origen responde 401, 403 o limita las lecturas | Consulta el informe y solicita un CSV o un acceso autorizado al propietario |
| Faltan herramientas en Windows | El lanzador detecta el runtime de este equipo. En una instalación nueva se requieren Node y pnpm, y Docker y Supabase CLI para el entorno conectado |

## Documentación de referencia

- [Encargo original](docs/CLIENT_BRIEF.md), [requisitos y decisiones pendientes](docs/PRD.md) y [estado por fases](docs/ROADMAP.md).
- [Arquitectura](docs/ARCHITECTURE.md), [base de datos](docs/DATABASE.md) y [seguridad y copias](docs/SECURITY.md).
- [Sistema de diseño](docs/DESIGN_SYSTEM.md), [flujo de alquiler](docs/RENTAL_WORKFLOW.md) y [migración del catálogo](docs/MIGRATION.md).
- [Investigación de la web original](docs/references/CATALOGO_ORIGINAL.md), [referencias visuales y funcionales](docs/references/REFERENCES.md) y [documentación oficial del stack](docs/references/TECHNOLOGY.md).
