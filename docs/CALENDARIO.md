# Calendario del equipo

En el panel, **Calendario del equipo** abre `/admin/calendario`. En ordenador empieza en Semana y en móvil en Agenda. El selector permite pasar a Día, Semana, Mes y Agenda. Las flechas cambian de periodo y Hoy vuelve al actual. En Filtros se puede saltar a una fecha, buscar un proyecto o una cita y elegir responsable.

## Recogidas y devoluciones automáticas

Cuando el almacén acepta una solicitud para prepararla, el calendario muestra una **Recogida prevista** y una **Devolución prevista** en las fechas de cada línea, con el estado **En preparación**. Las piezas de un mismo expediente que entran o salen el mismo día se agrupan con su cantidad. Una cita abre el expediente. Los movimientos se muestran como citas de día completo porque el alquiler se registra por fecha.

Al confirmar la reserva se usan las líneas confirmadas. La siguiente lectura del calendario refleja los cambios de fecha, estado o cantidad. Las cancelaciones y solicitudes rechazadas desaparecen de los movimientos previstos. Las reservas registradas directamente en almacén abren el detalle de ese día en el mismo calendario. El calendario se actualiza al navegar, al volver a la ventana y cada minuto mientras está visible.

## Ocupación y reservas

El botón **Ocupación** muestra u oculta las unidades comprometidas de cada día. La cifra incluye los alquileres activos con sus márgenes y los bloqueos vigentes. Pulsa una cifra para abrir el día y consultar **Reservas del periodo**, con las piezas, cantidades y expedientes agrupados por proyecto. Una devolución prevista puede aparecer antes de que haya unidades comprometidas.

En **Filtros** puedes elegir una pieza y las fechas de consulta. La pieza seleccionada se aplica a los movimientos automáticos, las unidades y el detalle de reservas. Las citas de equipo siguen visibles. Para intervalos de hasta 63 días, la vista Intervalo muestra las fechas exactas. En consultas más largas, el listado de reservas cubre todo el intervalo y el calendario se abre en su primera fecha. Los enlaces guardados de la antigua agenda conducen a esta pantalla con sus filtros.

## Colores, leyenda y citas del equipo

Cada proyecto tiene un color estable compartido por sus citas y movimientos en las cuatro vistas. La leyenda muestra los nombres de los proyectos del periodo. Los botones **Recogidas** (caja abierta), **Entregas y devoluciones** (camión) y **Evento** (calendario) permiten mostrar u ocultar cada tipo. Las citas de la clasificación anterior se muestran como Evento. Una cita sin asignar aparece en gris y lleva la etiqueta «Sin proyecto».

«Crear evento» abre el editor. En las cuadrículas también se puede seleccionar una franja. Elige el tipo, selecciona un proyecto de alquiler o crea uno interno y añade título, responsable, lugar, notas y fechas. Arrastrar una cita manual o su borde abre el editor con el nuevo horario para confirmar. Las mismas operaciones se pueden hacer con los campos del formulario. Si se solapan dos citas del mismo responsable en el periodo cargado, se muestra un aviso y el equipo decide si continúa.

Los horarios se introducen y se muestran en Europe/Madrid. El último día de un evento de día completo está incluido. PostgreSQL guarda los instantes y calcula cada repetición en la hora peninsular, incluidos los cambios de hora. Se pueden crear hasta 52 ocurrencias diarias, laborables (lunes a viernes), semanales o mensuales. Las mensuales que exceden la longitud del mes caen en su último día. Se puede modificar una fecha sin alterar las demás y eliminar una ocurrencia o esa y las siguientes. Duplicar abre un borrador con los mismos datos, con el destinatario en blanco.

PostgreSQL conserva los eventos en `team_events`. El panel y las acciones comprueban el rol de almacén (administrador o empleado) en el servidor. La política de lectura excluye clientes y visitantes. Las escrituras pasan por funciones con control de versión para detectar cambios simultáneos. Los turnos no producen movimientos de inventario.

## Avisos

El campo **Correo del destinatario** activa un aviso por evento. Se puede elegir al guardar, al inicio, 10 o 30 minutos antes, una hora o un día antes. En una serie, el aviso se calcula por ocurrencia. Los días completos comienzan a medianoche. Si el momento del aviso ha pasado se intenta la entrega mientras el evento siga vigente. Editar reprograma el aviso y cancelar anula el que siga pendiente.

Al iniciar la pila local, el trabajador comprueba los avisos cada 30 segundos y deposita el correo en la [bandeja local de Mailpit](http://127.0.0.1:55485). La ventana del navegador puede estar cerrada. La pila local debe seguir en ejecución.

Mailpit protege la bandeja con las credenciales guardadas en `.local/mailpit.auth`. El aviso incluye el título y el horario de Madrid. Si se habilita un alojamiento con correo externo, el trabajador `npm run calendar:reminders` necesita la URL, la clave pública de Supabase, `MAIL_WORKER_TOKEN` del rol limitado, `RESEND_API_KEY` y `MAIL_FROM`. Resend recibe una clave de idempotencia por evento y versión.

## Verificación local

Se comprobó la pantalla unificada en Chrome a 320, 390 y 1440 px. La prueba abrió una URL de la agenda antigua con fechas y pieza, contrastó los movimientos y la ocupación, ocultó y mostró las unidades y abrió las reservas de un día desde la cifra del calendario. El recorrido de alquiler completo también verificó la consulta tras confirmar una reserva.

Se probó el componente en Chrome a 320, 390, 768 y 1440 px, con una base de pruebas aislada. Se verificaron las cuatro vistas, la búsqueda, la creación, edición y eliminación, el arrastre en escritorio y el ancho del editor en móvil. Un mensaje llegó a Mailpit con el horario de Madrid y el segundo ciclo de envío procesó cero avisos. Las pruebas de base de datos cubren roles, concurrencia, cancelación de series y cambios de hora.

El 3 de diciembre, después del reinicio de Windows, la instancia de trabajo respondió con Supabase Auth v2.199.0 y mostró el formulario de acceso. En una instancia aislada con la misma imagen, Chrome verificó el inicio de sesión con una cuenta de equipo de prueba, la apertura del calendario desde el panel, la persistencia de la sesión al recargar y la vuelta a la pantalla de acceso después de cerrar sesión.

## Documentación de Google Calendar

La navegación por fecha y vista, la selección de franjas, las series y los avisos toman como referencia la documentación de Google Calendar. Los datos se guardan en la base de Andalucía Props. [Vistas](https://support.google.com/calendar/answer/6110849?hl=es) · [Creación de eventos](https://support.google.com/calendar/answer/72143?hl=es) · [Repeticiones](https://support.google.com/calendar/answer/37115?hl=es) · [Notificaciones](https://support.google.com/calendar/answer/37242?hl=es).
