# Proceso de alquiler

| Momento | Operación | Efecto en inventario |
| --- | --- | --- |
| Selección | El visitante añade piezas, cantidades y fechas. El navegador guarda el proyecto | Ninguno |
| Solicitud recibida | Se verifica el correo. PostgreSQL guarda la solicitud, líneas y avisos pendientes | Ninguno |
| Revisión y presupuesto | El equipo revisa cantidades y disponibilidad. El modelo admite descuentos, transporte, impuestos, validez y copia histórica | Ninguno |
| Aceptación | La aceptación permite al equipo confirmar las condiciones | Ninguno |
| Confirmación | Una transacción obtiene los bloqueos de inventario y comprueba la capacidad antes de insertar todas las líneas | Descuenta las unidades del intervalo |
| Entrega y alquiler en curso | La reserva sigue siendo efectiva | Conserva la ocupación |
| Devolución, finalización o cancelación | La reserva deja de estar en un estado efectivo | Libera ocupación |

Las fechas son días de calendario. Recogida y devolución cuentan como días ocupados. Un alquiler con salida lunes y devolución miércoles puede volver a utilizarse el jueves. Cada línea tiene su propia recogida y devolución, incluso cuando se solicita el mismo producto dos veces. La primera recogida y la última devolución resumen el proyecto. Los días intermedios solo se ocupan cuando coinciden con un periodo reservado o sus márgenes. Los márgenes almacenados se aplican antes de la recogida y después de la devolución y quedan registrados en las líneas confirmadas.

Para calcular disponibilidad, PostgreSQL recorta los periodos al intervalo solicitado. Ordena entradas y salidas, acumula cambios en cada fecha y obtiene el máximo simultáneo. Dos alquileres sucesivos de dos unidades dejan una unidad libre en un stock de tres durante todo el intervalo. Se cuentan también los bloqueos activos.

La función transaccional acepta un canal para operaciones manuales, por ejemplo teléfono. El estado actual del editor de presupuestos, calendario y gestión de transiciones se detalla en el roadmap.

El calendario público de la ficha y del botón **+** consulta `catalog_availability` en PostgreSQL. El equipo activa la publicación del recuento en el editor de cada pieza. Si faltan el recuento o la verificación, el visitante puede elegir fechas que el almacén confirmará. Para inventario verificado, cada día se calcula con la cantidad solicitada para ese producto e intervalo. Antes de añadirla con fechas se vuelve a comprobar el intervalo completo, incluso entre meses. La consulta pública solo devuelve fechas y estados de piezas publicadas. Se usa el día de Madrid para impedir elegir fechas pasadas.

## Operación desde el panel

El equipo acepta la solicitud para comenzar la revisión. Crea un presupuesto con precios unitarios para todo el periodo, calcula el cupón sobre el subtotal de alquiler y suma transporte e impuestos. El cliente responde desde su cuenta. Al emitir el presupuesto, el expediente y la copia imprimible muestran el correo y el teléfono configurados en los ajustes del almacén. El cliente acuerda el pago en privado con el equipo. Aceptar el presupuesto en la web comunica la decisión del cliente. Una confirmación posterior del almacén comprueba todas las líneas y registra la reserva en una transacción. La conversación se mantiene en el mismo expediente durante todo el alquiler. La cita de visita también tiene conversación y su confirmación no afecta a las existencias.

Los importes, líneas, nombre del proyecto y fechas de un presupuesto emitido quedan registrados. Retirar una oferta antes de confirmar la reserva permite emitir otra, que requiere una nueva aceptación. La devolución o cancelación de la reserva libera las unidades. Desde el calendario se puede consultar una sola pieza y abrir su expediente. Instrucciones de uso en el [README](../README.md).

Cada cliente puede reutilizar una referencia de proyecto en sucesivas solicitudes. La bandeja de cliente y la de almacén agrupan los expedientes por esa referencia. La agenda agrupa las reservas y filtra los periodos individuales, incluidos los márgenes del almacén. Los mensajes y los presupuestos siguen vinculados a su solicitud.
