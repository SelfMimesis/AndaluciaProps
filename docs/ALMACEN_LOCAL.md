# Almacén local y cuentas

## Abrir el panel en Windows

La [vista de revisión local](../.local/catalogo.html) reúne las 1.808 piezas de la importación del 1 de diciembre. Se abre desde el disco y permite buscar por nombre, referencia o ID, filtrar por familia y revisar las galerías. Es una copia de lectura de ese lote. PostgreSQL conserva las fichas editables.

Abre Docker Desktop y ejecuta `iniciar.cmd`. Mantén abierto el lanzador y entra en el [panel](http://127.0.0.1:3000/admin) con tu cuenta de equipo. Para habilitar una cuenta de equipo por primera vez, el responsable de este entorno local puede usar `configurar-administrador.cmd`. Una cuenta existente conserva su contraseña.

Este equipo está configurado con `AP_LOCAL_AUTH_RUNTIME=docker` en su entorno privado. Tras reiniciar Windows, abre Docker Desktop y espera a que el motor de contenedores Linux esté en marcha. Después abre `iniciar.cmd`. El lanzador inicia únicamente la imagen oficial `supabase/gotrue:v2.199.0` y la conecta al PostgreSQL y al correo locales del almacén. En un almacén ya inicializado vuelve a intentar la conexión cada 30 segundos si Docker aún estaba arrancando. El acceso se comprueba en `http://127.0.0.1:55480/auth/v1/health`. Para las pruebas aisladas, se puede elegir el mismo motor con la variable `AP_LOCAL_AUTH_RUNTIME=docker` al ejecutar la prueba.

El alta pública de clientes solo pide correo y contraseña. Supabase envía un código de verificación que se usa una vez al registrarse. En esta instancia los mensajes se entregan a la [bandeja de desarrollo](http://127.0.0.1:55485) de este ordenador. En un entorno para clientes, Auth debe utilizar un remitente y SMTP configurados para entregar a sus direcciones. Después del registro, el cliente puede entrar con su contraseña. Las conversaciones y las decisiones se guardan en la solicitud.

## Pantallas de trabajo

Al entrar por primera vez con una cuenta del equipo, pulsa **Vincular autenticador**. En tu aplicación de autenticación añade una cuenta con la clave que muestra el panel, elige el modo basado en tiempo e introduce los seis dígitos. En los siguientes accesos basta con el código que genera tu aplicación. El código de registro por correo tiene otra función y caduca a los diez minutos.

Mailpit pide las credenciales locales que guarda Windows en `.local/mailpit.auth`. Los mensajes del almacén llegan a esa bandeja mientras el servicio está en marcha. Los ajustes de empresa y la exportación masiva del inventario requieren una cuenta de propietario.

| Pantalla | Tareas |
| --- | --- |
| [Panel del almacén](http://127.0.0.1:3000/admin) | Revisar solicitudes pendientes, alquileres activos o previstos, catálogo y promociones |
| [Calendario del equipo](http://127.0.0.1:3000/admin/calendario) | Organizar citas y avisos, ver recogidas y devoluciones por proyecto y consultar las unidades comprometidas y las reservas por pieza y fechas. [Guía del calendario](CALENDARIO.md) |
| [Productos](http://127.0.0.1:3000/admin/productos) | Crear y editar props, subir y ordenar fotos, publicar, inventariar unidades, duplicar e importar o exportar CSV |
| [Solicitudes](http://127.0.0.1:3000/admin/solicitudes) | Revisar disponibilidad en las fechas solicitadas, contestar mensajes, aceptar o rechazar, preparar el presupuesto y confirmar la reserva |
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

Con el lanzador cerrado, ejecuta `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/local/backup.ps1`. Imprime la ruta de una copia privada en `.local/backups`. Para comprobarla, ejecuta `node scripts/local/verify-backup.mjs "<ruta de la copia>"`. La prueba arranca una segunda base en el puerto 55679, cuenta las fichas y expedientes y comprueba las huellas SHA-256 de las fotos de producto y categoría referenciadas. La copia contiene datos personales y credenciales. Para recuperar el almacén tras una pérdida del disco hace falta una segunda copia cifrada en otro dispositivo.

Tras instalar las dependencias con la versión de pnpm del proyecto, en otro Windows x64 el lanzador obtiene los ejecutables que falten. La primera preparación necesita Internet, Git, PowerShell, curl.exe y tar.exe. El [instalador](../scripts/local/install-windows.ps1) fija las versiones, verifica los archivos y reproduce la compilación de Supabase Auth con el listener TCP de Windows. La instancia local usa PostgREST 16.6, Supabase Auth 2.199.0 y Mailpit 1.34.0. [PostgREST](https://github.com/PostgREST/postgrest/releases/tag/v16.6) · [Supabase Auth](https://github.com/supabase/auth/releases/tag/v2.199.0) · [Mailpit](https://github.com/axllent/mailpit/releases/tag/v1.34.0)

Los puertos locales son 55479 para PostgreSQL, 55480 para la entrada a Auth y REST, 55482 para Auth, 55483 para PostgREST, 55484 para SMTP y 55485 para la bandeja. El lanzador aplica las migraciones pendientes una vez y guarda su registro en PostgreSQL. Las ocho fichas de arranque se importan una vez y respetan las ediciones posteriores. Las cantidades y precios desconocidos quedan pendientes para el almacén.

## Idiomas de la web

El selector de idioma recuerda la preferencia del navegador. Los controles principales tienen traducciones en el glosario y el inventario se traduce al mostrarse con M2M100 en el equipo que sirve la web. Los originales se conservan en español. En una instalación nueva, con Python 3.12 de 64 bits, ejecuta `py -3.12 scripts/local/install-translator.py` para descargar el modelo y crear su entorno en `.tools/translator`. Después de la instalación, la traducción funciona sin conexión a servicios externos.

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
