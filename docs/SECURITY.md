# Seguridad y operación

Las sesiones utilizan Supabase Auth y cookies gestionadas por el cliente SSR. Cada consulta administrativa y cada Server Action comprueba la identidad y el rol. Los usuarios no pueden asignarse privilegios editando su perfil. El cliente verificado accede solo a sus solicitudes en la base de datos.

Las imágenes subidas desde el editor se limitan a 12 MiB y 48 megapíxeles. El servidor identifica el formato, decodifica y convierte los píxeles a WebP antes de guardarlos. El bucket es privado. Las reglas de Storage controlan quién puede solicitar un enlace firmado. La primera asociación de una galería determina la portada. Retirar una asociación conserva otras piezas que reutilizan el mismo archivo.

Los datos internos se guardan fuera de la ficha pública. El importador y el trabajador de correo reciben secretos únicamente desde el entorno de servidor. Las claves de servicio permiten saltarse RLS. Usa un archivo local excluido de Git o el gestor de secretos del despliegue. Limita las claves de WooCommerce a lectura. Los logs de entrega registran identificadores y estado.

La solicitud utiliza Zod, validación SQL, verificación de correo, identificador de reintento y un máximo de cinco solicitudes por cuenta y hora. Auth aplica sus propios límites al envío de códigos. Los campos de texto se presentan escapados por React. Las plantillas del correo contienen el código de verificación.

## Controles del almacén local

| Área | Control y comprobación |
| --- | --- |
| Identidad y acceso | El servidor y PostgreSQL exigen AAL2 para el personal. El propietario controla los ajustes y la exportación. Las pruebas ejercitan cuentas de cliente, empleado y propietario, incluida una sesión sin segundo factor. |
| Navegador | Las sesiones usan cookies HttpOnly y SameSite=Lax. Los servicios externos exigen HTTPS. Las páginas de acceso y trabajo generan una política de scripts con nonce por petición y desactivan la caché compartida. Cerrar sesión elimina las cookies locales incluso si Auth está caído. |
| Inventario y conversación | La reserva se confirma dentro de una transacción con bloqueo de existencias y clave de reintento. El límite de mensajes cuenta por autor y por expediente. La auditoría guarda el actor y los cambios de estado. |
| Fotografías y CSV | La importación valida las columnas admitidas. La web vuelve a codificar los píxeles y consulta si la imagen es visible antes de servirla. Las direcciones antiguas de las fotos de muestra pasan por el mismo control. |
| Avisos | El trabajador tiene un rol propio en PostgreSQL. Las solicitudes se reclaman por turnos de diez minutos, con ocho intentos como máximo. El panel del propietario señala los avisos atrasados o agotados y los cambios recientes de privilegios. El servicio local registra al décimo intento fallido de acceso o verificación en un minuto. |
| Equipo y dependencias | El lanzador limita el acceso a la carpeta de trabajo al usuario de Windows, administradores y SYSTEM. El bloqueo de dependencias y las acciones de CI con revisión fija se verifican en GitHub. |

Las reglas de acceso, reserva y entrega están cubiertas por las pruebas de PostgreSQL. El recorrido de Chrome usa una segunda instancia y su propio buzón. La copia física y el ensayo de restauración se describen en la [guía del almacén](ALMACEN_LOCAL.md).

La clasificación de riesgos sigue [OWASP Top 10:2025](https://top10.owasp.org/2025/es/). Los controles propios de un proyecto alojado se revisarán si cambia el entorno. [Lista de seguridad de Supabase](https://supabase.com/docs/guides/security/production-checklist)

## Antes de habilitar un alojamiento externo

1. Usa proyectos y secretos distintos para desarrollo, staging y producción. Mantén la indexación desactivada en pruebas.
2. Configura copias de PostgreSQL, incluyendo Auth cuando proceda. Exporta también el contenido de Storage a un destino controlado por el propietario. Un volcado SQL por sí solo contiene metadatos de objetos.
3. Verifica la restauración en staging. Contrasta las asociaciones de imágenes y hashes y ensaya la recuperación de un presupuesto emitido y una reserva.
4. Valida con el titular los textos legales, los plazos de conservación, el contacto y la política de acceso del personal antes de publicar.
5. Revisa periódicamente los miembros del equipo, el remitente, los avisos de correo pendientes y los archivos sin referencias.

En el equipo actual funcionan los avisos locales y la restauración manual. Quedan pendientes el calendario de copias externas y la confirmación del cifrado del disco por el responsable de Windows.
