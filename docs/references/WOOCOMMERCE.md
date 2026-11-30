# WooCommerce y Bookings como referencia para el alquiler

Consulta del 26 de noviembre de 2026. Las guías explican el funcionamiento de WooCommerce y de su extensión Bookings. Para Andalucía Props, la unidad de trabajo es una **producción con varias piezas, cantidades y un intervalo de alquiler**. Las decisiones descritas aquí son criterios de producto. La última sección identifica la base que ya existe en el repositorio.

## Catálogo y trabajo de almacén

WooCommerce distingue categorías jerárquicas, etiquetas libres y atributos que sirven para describir, filtrar y construir variaciones. Una variación puede tener SKU, fotografía y stock propios. En el CSV oficial los campos multivalor siguen reglas de formato y la primera imagen de la lista es la principal. La edición masiva parte de una selección de filas y permite aplicar cambios comunes. [Gestión de productos](https://woocommerce.com/document/managing-products/) · [Taxonomías](https://woocommerce.com/document/managing-product-taxonomies/) · [Variaciones](https://woocommerce.com/document/variable-product/) · [CSV](https://woocommerce.com/document/product-csv-importer-exporter/) · [Edición masiva](https://woocommerce.com/document/bulk-editing-products/)

| Situación en el almacén | Criterio de adaptación |
| --- | --- |
| Un sillón pertenece a mobiliario, asientos y una ambientación de época | Conservar categoría y ascendientes por ID de origen. Registrar época o material como atributos cuando el origen los identifique. Mantener etiquetas independientes y admitir varias clasificaciones por pieza. |
| Dos variantes comparten una ficha original | Examinar sus IDs, SKU, imágenes y ámbito de stock. Si cada variante representa un objeto inventariable distinto, preservar su identidad. Si el stock es común al padre, contabilizarlo una sola vez. Elevar los casos ambiguos a revisión antes de publicar unidades. |
| El mismo objeto tiene varias vistas | Conservar orden, pie o texto alternativo y foto principal. Distinguir galerías de variaciones y fotos de categoría. Validar los archivos y registrar cada asociación aunque dos piezas compartan el mismo archivo. |
| El propietario quiere corregir una familia desde el móvil | Filtrar por familia o estado, seleccionar explícitamente los objetos y ver cuántos se modificarán. Registrar el resultado por fila. Una corrección de clasificación no debe borrar valores que el operador no esté editando. |
| Una pieza deja de ofrecerse | Archivar la ficha, retirarla de búsquedas públicas y conservar su identidad en el historial de solicitudes y presupuestos. |

## Expediente de producción y notas

La pantalla de un pedido permite consultar cliente, líneas, cantidades, cargos y estado. WooCommerce también admite el alta manual y documenta qué estados permiten editar los importes. Sus notas distinguen eventos automáticos del sistema, comentarios privados del personal y mensajes al cliente. Estos últimos se envían por correo y aparecen en el detalle de la cuenta. Eliminar el registro en el panel no recupera un correo ya entregado. [Edición de pedidos y notas](https://woocommerce.com/document/managing-orders/view-edit-or-add-an-order/) · [Estados de pedido](https://woocommerce.com/document/managing-orders/order-statuses/)

Para alquiler, una solicitud describe lo que pide la producción. Un presupuesto contiene las condiciones que ofrece Andalucía Props. Una reserva registra las unidades que el almacén ha comprometido. Es posible revisar cantidades y transporte durante la negociación. Al emitir el presupuesto deben fijarse líneas, referencias, importes, impuestos, vigencia y datos relevantes de las partes. Un cambio comercial posterior debe producir una nueva versión identificable.

El expediente debe permitir distinguir cuatro tipos de información desde la escritura hasta la respuesta del servidor.

| Información | Destinatario y efecto |
| --- | --- |
| Observación del solicitante | Forma parte de su solicitud. El equipo puede leerla para preparar el presupuesto. |
| Nota operativa privada | Solo personal autorizado. Puede contener ubicación o necesidades de reparación. Queda fuera del correo, PDF y área del cliente. |
| Mensaje para la producción | Acción explícita de envío, destinatario identificado y registro de resultado. Un reintento técnico debe reutilizar el identificador de envío. |
| Evento de historial | El sistema registra actor, fecha, entidad y operación. Sirve para reconstruir cambios y resolver incidencias sin copiar datos personales innecesarios. |

Al recibir un pedido por teléfono, el personal debe poder introducir el canal, las fechas y las piezas. Si se confirma una reserva manual, debe superar la misma comprobación de existencias que una procedente de la web.

## Cuentas y visibilidad

WooCommerce permite configurar compra como invitado, creación de cuentas y conservación de datos. Su área personal reúne operaciones del propio cliente. Los perfiles de cliente y gestor tienen capacidades diferentes. [Cuentas y privacidad](https://woocommerce.com/document/configuring-woocommerce-settings/accounts-and-privacy/) · [Área personal](https://woocommerce.com/document/the-my-account-page/) · [Roles y capacidades](https://woocommerce.com/document/roles-capabilities/)

En Andalucía Props, el visitante puede navegar libremente y conservar su selección en el dispositivo. Para enviar la solicitud necesita verificar el correo con Supabase Auth. Cada lectura del expediente debe comprobar la relación entre la identidad autenticada y el cliente propietario. La referencia de una solicitud puede aparecer en un PDF o correo reenviado y, por sí sola, carece de valor como autorización.

El empleado necesita acceso a fichas, solicitudes y operaciones de almacén según sus funciones. La asignación de privilegios corresponde al propietario. Los destinatarios de correo y los plazos de conservación requieren decisiones del negocio antes de activar las comunicaciones y los borrados programados.

## Descuentos y cupones

WooCommerce distingue descuento porcentual, importe fijo por producto e importe fijo por carrito. Permite acotar la elegibilidad por producto o categoría, establecer mínimos, máximos y caducidad, impedir acumulación y limitar usos por cupón o cliente. Sus reglas distinguen la cantidad de unidades beneficiadas del número de operaciones donde se puede canjear el código. [Gestión de cupones](https://woocommerce.com/document/coupon-management/)

Para la negociación profesional, el requisito confirmado es que el personal pueda **aplicar un descuento al presupuesto**. Deben quedar visibles la base, el ajuste, el transporte, los impuestos y el importe resultante. La copia emitida debe reproducir el mismo total aunque cambie después una tarifa. La existencia de descuentos comerciales no presupone una campaña de cupones públicos.

Si se aprueban códigos promocionales, habrá que definir primero sobre qué líneas operan, si incluyen transporte, dónde se redondea, si se acumulan, en qué momento se consume el uso y qué ocurre al caducar o cancelar el presupuesto. El límite global o por cliente requeriría actualización atómica y una clave de operación para impedir dobles consumos en reintentos. Estas reglas de campañas son una decisión comercial adicional.

## Disponibilidad, calendario y confirmación

Bookings calcula cupos por bloques y puede asociar recursos con capacidad propia. Admite ventanas de antelación, reglas de disponibilidad por fecha y márgenes logísticos. Las reglas admiten prioridad explícita. Un recurso compartido puede afectar a varios productos. [Reglas de disponibilidad](https://woocommerce.com/document/introduction-to-woocommerce-bookings/woocommerce-bookings-store-manager-guide/availability-settings/) · [Recursos y capacidad](https://woocommerce.com/document/introduction-to-woocommerce-bookings/woocommerce-bookings-store-manager-guide/resources-in-bookings/)

El comportamiento del carrito es una diferencia operativa importante. Bookings retiene capacidad desde que un visitante añade un producto reservable. También computa las reservas pendientes de confirmación. En su flujo de aprobación, el cliente solicita confirmación y el gestor responde después. La edición manual de fechas admite saltarse las reglas de disponibilidad, mientras que la opción de reprogramar comprueba las franjas. [Reservas en carrito](https://woocommerce.com/document/introduction-to-woocommerce-bookings/managing-woocommerce-bookings/in-cart-bookings/) · [Relación entre pedido y reserva](https://woocommerce.com/document/introduction-to-woocommerce-bookings/managing-woocommerce-bookings/relationship-between-bookings-and-orders-understanding-the-connection/) · [Flujo del cliente](https://woocommerce.com/document/introduction-to-woocommerce-bookings/woocommerce-bookings-store-manager-guide/customer-booking-process/) · [Edición de reservas](https://woocommerce.com/document/introduction-to-woocommerce-bookings/managing-woocommerce-bookings/view-or-edit-a-booking/)

En Andalucía Props la disponibilidad responde a estas reglas.

1. Selección, solicitud, presupuesto y aceptación conservan la capacidad previa. El momento que compromete las unidades es la confirmación efectiva de la reserva por el personal.
2. Tanto el día de recogida como el de devolución ocupan stock. Los márgenes de preparación y revisión amplían el intervalo cuando estén configurados. Una pieza devuelta el miércoles vuelve a estar disponible el jueves si tiene margen posterior cero.
3. Del stock total se deduce el máximo simultáneo de unidades comprometidas por reservas efectivas y bloqueos del intervalo. Con tres sillas, dos reservadas el lunes y otras dos el miércoles, se puede comprometer una silla de lunes a miércoles. Dos reservas separadas de dos unidades no equivalen a cuatro sillas ocupadas en el mismo día.
4. Una confirmación con varias líneas debe tener éxito para todas. Si otra producción acaba de reservar la última unidad de una pieza, se revierte el conjunto y se informa del conflicto. Una reprogramación debe comprobar el nuevo intervalo y ajustar el anterior dentro de la misma transacción.
5. La disponibilidad pública seguirá pendiente de confirmación hasta contrastar las existencias con el almacén. Los periodos de mantenimiento y las reservas telefónicas también deben estar recogidos antes de activar un calendario público.

## Estado de la aplicación al hacer la investigación

| Área | Base observada en el repositorio | Qué debe comprobarse al ampliar el flujo |
| --- | --- | --- |
| Catálogo | Editor protegido, funciones de guardado transaccional, galerías, taxonomías e importador. | Variaciones con stock compartido o independiente en una exportación real, revisión móvil y escritura en Storage del entorno de destino. |
| Solicitudes y cuentas | Modelo de clientes y solicitudes, verificación con Supabase Auth, listado administrativo y cola de notificaciones. | Recorrido real con dos clientes, visibilidad entre cuentas, destinatarios y recepción de avisos. |
| Presupuesto y descuentos | Tablas de cabecera y líneas, importe de descuento decimal, impuesto, transporte, vigencia y protección de presupuestos emitidos. | Probar el ciclo del editor, emisión, PDF y aceptación. Un campo de descuento en SQL no acredita canje de cupones. |
| Disponibilidad y notas | Confirmación transaccional, bloqueos y auditoría. El modelo inicial contiene observaciones en solicitudes y presupuestos. | Validar reprogramación, cancelación y conflictos en el entorno de destino. Un campo de observaciones o un registro de auditoría no acredita mensajería con el cliente. |

Para el estado actualizado de la implementación, consultar el [roadmap](../ROADMAP.md), el [flujo de alquiler](../RENTAL_WORKFLOW.md) y las [pruebas documentadas](../VERIFICATION.md).
