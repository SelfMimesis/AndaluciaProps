# Almacén local y cuentas

## Abrir el panel en Windows

La [vista de revisión local](../.local/catalogo.html) reúne las 1.808 piezas de la importación del 1 de diciembre. Se abre desde el disco y permite buscar por nombre, referencia o ID, filtrar por familia y revisar las galerías. Es una copia de lectura de ese lote. PostgreSQL conserva las fichas editables.

El panel se inicia con `iniciar.cmd`. En la revisión del 1 de diciembre, el control de aplicaciones de Windows bloqueó `.tools/native-stack/auth.exe`. Para volver a entrar en el panel se necesita una instalación de Supabase Auth admitida por el equipo. Cuando Auth esté disponible, mantén abierto el lanzador y usa `configurar-administrador.cmd` para el primer acceso. El configurador abre el [panel](http://127.0.0.1:3000/admin). Una cuenta existente conserva su contraseña.

El alta pública de clientes solo pide correo y contraseña. Supabase envía un código de verificación que se usa una vez al registrarse. En esta instancia los mensajes se entregan a la [bandeja de desarrollo](http://127.0.0.1:55485) de este ordenador. En un entorno para clientes, Auth debe utilizar un remitente y SMTP configurados para entregar a sus direcciones. Después del registro, el cliente puede entrar con su contraseña. Las conversaciones y las decisiones se guardan en la solicitud.

## Pantallas de trabajo

| Pantalla | Tareas |
| --- | --- |
| [Panel del almacén](http://127.0.0.1:3000/admin) | Revisar solicitudes pendientes, alquileres activos o previstos, catálogo y promociones |
| [Calendario del equipo](http://127.0.0.1:3000/admin/calendario) | Organizar turnos y ausencias, coordinar responsables y programar avisos. [Guía del calendario](CALENDARIO.md) |
| [Productos](http://127.0.0.1:3000/admin/productos) | Crear y editar props, subir y ordenar fotos, publicar, inventariar unidades, duplicar e importar o exportar CSV |
| [Solicitudes](http://127.0.0.1:3000/admin/solicitudes) | Revisar disponibilidad en las fechas solicitadas, contestar mensajes, aceptar o rechazar, preparar el presupuesto y confirmar la reserva |
| [Agenda](http://127.0.0.1:3000/admin/alquileres) | Consultar por pieza y fechas. El calendario cuenta unidades comprometidas por alquiler y bloqueos. Selecciona un día para ver el detalle |
| [Contenidos](http://127.0.0.1:3000/admin/contenidos) | Crear proyectos y novedades, subir una portada y gestionar publicación, borrador o archivo |
| [Datos de la empresa](http://127.0.0.1:3000/admin/ajustes) | Actualizar datos de contacto, enlaces, textos de presentación y biografías |
| [Mi cuenta](http://127.0.0.1:3000/cuenta) | Abrir conversaciones, consultar y responder a presupuestos, guardar una copia en PDF o pedir cita |

## Qué se instala y dónde se guarda

En Windows x64, el lanzador usa PostgreSQL 17 mediante `embedded-postgres`, el servidor de Supabase Auth, PostgREST y Mailpit. Todos los servicios de desarrollo escuchan en `127.0.0.1`. El servidor web gestiona las fotografías de esta instancia en una carpeta privada. Comprueba los permisos de lectura en PostgreSQL antes de servir cada imagen. En una instalación Supabase con Storage se utiliza el bucket privado y su política de acceso.

| Recurso | Ubicación |
| --- | --- |
| Base de datos persistente | `.local/postgres` |
| Fotografías migradas y nuevas | `.local/media` |
| Configuración privada de la instancia | `.local/instance.json` |
| Conexión pública de la aplicación local y ruta de las fotos | `.env.local` |
| Ejecutables, fuentes y herramientas descargadas | `.tools/native-stack` |
| Base, credenciales y medios de pruebas automáticas | `.tools/rental-qa` |

Las carpetas de datos y secretos quedan excluidas de Git y de la web pública. Para obtener una copia física consistente, detén los servicios del almacén antes de copiar `.local` junto a su configuración `.env.local` y protege esa copia. Comprueba la restauración en una instancia aparte antes de utilizarla con datos de clientes. Un backup del código por sí solo no contiene las cuentas, fotos ni reservas.

Tras instalar las dependencias con la versión de pnpm del proyecto, en otro Windows x64 el lanzador obtiene los ejecutables que falten. La primera preparación necesita Internet, Git, PowerShell, curl.exe y tar.exe. El [instalador](../scripts/local/install-windows.ps1) fija las versiones, verifica los archivos y reproduce la compilación de Supabase Auth con el listener TCP de Windows. La instancia local usa PostgREST 16.6, Supabase Auth 2.199.0 y Mailpit 1.34.0. [PostgREST](https://github.com/PostgREST/postgrest/releases/tag/v16.6) · [Supabase Auth](https://github.com/supabase/auth/releases/tag/v2.199.0) · [Mailpit](https://github.com/axllent/mailpit/releases/tag/v1.34.0)

Los puertos locales son 55479 para PostgreSQL, 55480 para la entrada a Auth y REST, 55482 para Auth, 55483 para PostgREST, 55484 para SMTP y 55485 para la bandeja. El lanzador aplica las migraciones pendientes una vez y guarda su registro en PostgreSQL. Las ocho fichas de arranque se importan una vez y respetan las ediciones posteriores. Las cantidades y precios desconocidos quedan pendientes para el almacén.

## Probar el recorrido sin tocar el inventario de trabajo

En este equipo, con las dependencias y ejecutables del almacén instalados, ejecuta desde la raíz:

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:almacen
```

El último comando inicia o reutiliza un almacén de pruebas en puertos distintos, abre la web compilada en el puerto 3084 y utiliza Chrome local. Cada ejecución crea clientes y piezas de ensayo identificados en esa base independiente. Las pruebas comprueban el código realmente entregado al buzón SMTP local. El panel del almacén principal sigue en el puerto de tu web habitual.

Para un entorno externo, aplica las migraciones en Supabase, configura Auth y sus plantillas, prepara Storage y asigna el primer rol administrativo según el [README](../README.md). No publiques la configuración del almacén de desarrollo ni la bandeja local.
