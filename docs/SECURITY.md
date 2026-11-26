# Seguridad y operación

Las sesiones utilizan Supabase Auth y cookies gestionadas por el cliente SSR. Cada consulta administrativa y cada Server Action comprueba la identidad y el rol. Los usuarios no pueden asignarse privilegios editando su perfil. El cliente verificado accede solo a sus solicitudes en la base de datos.

Las imágenes subidas desde el editor se limitan a 12 MiB y 48 megapíxeles. El servidor identifica el formato, decodifica y convierte los píxeles a WebP antes de guardarlos. El bucket es privado. Las reglas de Storage controlan quién puede solicitar un enlace firmado. La primera asociación de una galería determina la portada. Retirar una asociación conserva otras piezas que reutilizan el mismo archivo.

Los datos internos se guardan fuera de la ficha pública. El importador y el trabajador de correo reciben secretos únicamente desde el entorno de servidor. Las claves de servicio permiten saltarse RLS. Usa un archivo local excluido de Git o el gestor de secretos del despliegue. Limita las claves de WooCommerce a lectura. Los logs de entrega registran identificadores y estado.

La solicitud utiliza Zod, validación SQL, verificación de correo, identificador de reintento y un máximo de cinco solicitudes por cuenta y hora. Auth aplica sus propios límites al envío de códigos. Los campos de texto se presentan escapados por React. Las plantillas del correo contienen el código de verificación.

## Preparación operativa

1. Usa proyectos y secretos distintos para desarrollo, staging y producción. Mantén la indexación desactivada en pruebas.
2. Configura copias de PostgreSQL, incluyendo Auth cuando proceda. Exporta también el contenido de Storage a un destino controlado por el propietario. Un volcado SQL por sí solo contiene metadatos de objetos.
3. Verifica la restauración en staging. Contrasta las asociaciones de imágenes y hashes y ensaya la recuperación de un presupuesto emitido y una reserva.
4. Valida con el titular los textos legales, los plazos de conservación, el contacto y la política de acceso del personal antes de publicar.
5. Revisa periódicamente los miembros del equipo, el remitente, los avisos de correo pendientes y los archivos sin referencias.

Las copias programadas, alertas y restauración deben configurarse en la infraestructura real. No se ha aprovisionado ningún servicio remoto para esta entrega.
