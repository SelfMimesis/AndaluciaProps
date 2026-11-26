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

Las fechas son días de calendario. Recogida y devolución cuentan como días ocupados. Un alquiler con salida lunes y devolución miércoles puede volver a utilizarse el jueves. Los márgenes almacenados se aplican antes de la recogida y después de la devolución y quedan registrados en las líneas confirmadas.

Para calcular disponibilidad, PostgreSQL recorta los periodos al intervalo solicitado. Ordena entradas y salidas, acumula cambios en cada fecha y obtiene el máximo simultáneo. Dos alquileres sucesivos de dos unidades dejan una unidad libre en un stock de tres durante todo el intervalo. Se cuentan también los bloqueos activos.

La función transaccional acepta un canal para operaciones manuales, por ejemplo teléfono. El estado actual del editor de presupuestos, calendario y gestión de transiciones se detalla en el roadmap. La confirmación pública de disponibilidad sigue pendiente de validación física por el almacén.
