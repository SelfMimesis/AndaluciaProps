# Calendario del equipo

En el panel, **Calendario del equipo** abre `/admin/calendario`. En ordenador empieza en Semana y en móvil en Agenda. El selector permite pasar a Día, Semana, Mes y Agenda. Las flechas cambian de periodo, Hoy vuelve al actual y en Filtros se puede saltar a una fecha, buscar por texto y elegir responsable y tipos de evento. La agenda de alquileres conserva su consulta de proyectos, piezas y ocupación.

## Turnos y eventos

«Crear evento» abre el editor. En las cuadrículas también se puede seleccionar una franja. Un evento puede ser un turno, reunión, tarea o ausencia, con título, responsable, lugar, notas y fechas. Arrastrar una cita o su borde abre el editor con el nuevo horario para confirmar. Las mismas operaciones se pueden hacer con los campos del formulario. Si se solapan dos eventos del mismo responsable en el periodo cargado, se muestra un aviso y el equipo decide si continúa.

Los horarios se introducen y se muestran en Europe/Madrid. El último día de un evento de día completo está incluido. PostgreSQL guarda los instantes y calcula cada repetición en la hora peninsular, incluidos los cambios de hora. Se pueden crear hasta 52 ocurrencias diarias, laborables (lunes a viernes), semanales o mensuales. Las mensuales que exceden la longitud del mes caen en su último día. Se puede modificar una fecha sin alterar las demás y eliminar una ocurrencia o esa y las siguientes. Duplicar abre un borrador con los mismos datos, con el destinatario en blanco.

PostgreSQL conserva los eventos en `team_events`. El panel y las acciones comprueban el rol de almacén (administrador o empleado) en el servidor. La política de lectura excluye clientes y visitantes. Las escrituras pasan por funciones con control de versión para detectar cambios simultáneos. Los turnos no producen movimientos de inventario.

## Avisos

El campo **Correo del destinatario** activa un aviso por evento. Se puede elegir al guardar, al inicio, 10 o 30 minutos antes, una hora o un día antes. En una serie, el aviso se calcula por ocurrencia. Los días completos comienzan a medianoche. Si el momento del aviso ha pasado se intenta la entrega mientras el evento siga vigente. Editar reprograma el aviso y cancelar anula el que siga pendiente.

Al iniciar la pila local, el trabajador comprueba los avisos cada 30 segundos y deposita el correo en la [bandeja local de Mailpit](http://127.0.0.1:55485). La ventana del navegador puede estar cerrada. La pila local debe seguir en ejecución.

Para correo externo, el alojamiento debe ejecutar `npm run calendar:reminders` cada minuto, con `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY` y `MAIL_FROM` (remitente verificado) en el entorno privado del trabajador. Cada ejecución procesa hasta 20 avisos. Un fallo deja pendiente el envío y permite reintentarlo al expirar el bloqueo de cinco minutos. Resend recibe una clave de idempotencia por evento y versión. No se deben incluir las claves privadas en el cliente web.

## Verificación local

Se probó el componente en Chrome a 320, 390, 768 y 1440 px, con una base de pruebas aislada. Se verificaron las cuatro vistas, la búsqueda, la creación, edición y eliminación, el arrastre en escritorio y el ancho del editor en móvil. Un mensaje llegó a Mailpit con el horario de Madrid y el segundo ciclo de envío procesó cero avisos. Las pruebas de base de datos cubren roles, concurrencia, cancelación de series y cambios de hora.

La compilación local contiene la ruta protegida. En el equipo de desarrollo, Windows bloquea Supabase Auth por la directiva de firma. La prueba completa desde el inicio de sesión de un propietario queda pendiente de un servicio Auth admitido.

## Documentación de Google Calendar

La navegación por fecha y vista, la selección de franjas, las series y los avisos toman como referencia la documentación de Google Calendar. Los datos se guardan en la base de Andalucía Props. [Vistas](https://support.google.com/calendar/answer/6110849?hl=es) · [Creación de eventos](https://support.google.com/calendar/answer/72143?hl=es) · [Repeticiones](https://support.google.com/calendar/answer/37115?hl=es) · [Notificaciones](https://support.google.com/calendar/answer/37242?hl=es).
