# Base de datos

Las migraciones se aplican en el orden numérico de `supabase/migrations`. Los objetos públicos están bajo RLS. Los datos personales, el inventario interno, los movimientos, la auditoría y la evidencia de migración tienen permisos diferenciados.

| Área | Entidades y relaciones principales |
| --- | --- |
| Catálogo | `products` y sus `product_images`. `categories.parent_id` forma el árbol. `product_categories` asigna varias categorías por pieza. `attributes`, `attribute_values` y `product_attributes` conservan facetas reutilizables |
| Inventario | Una fila de `inventory` por producto inventariado. `inventory_blocks` registra cantidades y periodos de mantenimiento o bloqueo |
| Personas | `profiles.id` corresponde a Auth. `customers.user_id` relaciona la identidad verificada con solicitudes propias |
| Operaciones | `rental_requests` y `request_items`, seguidas de presupuestos y líneas, reservas y líneas. Las tarifas privadas tienen precisión decimal |
| Comunicación | `news`, `projects`, `site_settings` y `notification_outbox` |
| Procedencia | `migration_records` enlaza la clave original y la huella de importación. `audit_logs` registra actor, entidad, operación y fecha |

Las tablas funcionales principales tienen UUID, fechas y claves foráneas. Las relaciones de asignación usan claves compuestas. El estado `archived` retira una pieza de la web. El estado desconocido de las existencias se representa con `NULL`.

## Lectura y escritura

`catalog_entries` es una vista con permisos del invocador y proyección de fichas publicadas. `search_catalog` pagina dentro de PostgreSQL. Normaliza acentos, prioriza el SKU exacto y combina texto completo con trigramas. Los disparadores actualizan el documento indexado cuando cambian el producto o sus clasificaciones.

`save_product` actualiza ficha, imágenes, categorías, atributos e inventario en una transacción. Comprueba la versión de la ficha para detectar ediciones concurrentes. `import_catalog_product` se ejecuta con el rol privado de importación y utiliza una clave estable para reintentos.

El catálogo agrupa los atributos históricos de estilo y época bajo «Estilo / Época». La migración conserva sus asociaciones de origen y los enlaces existentes siguen funcionando. Cada ficha admite varios valores de «Género cinematográfico». Las opciones públicas se obtienen de piezas publicadas. Al seleccionar varios valores de un grupo basta con que coincida uno, y al combinar grupos debe haber coincidencia en cada uno.

`submit_request` valida el usuario, serializa sus envíos, limita su frecuencia y registra objetivo de notificación y líneas en la misma transacción. `confirm_reservation` y `add_inventory_block` bloquean las filas de existencias antes de calcular el pico de ocupación.

## Tipos

El personal confirma un presupuesto aceptado mediante `book_request`. Para una reserva manual usa `book_manual` con un identificador estable de reintento. El navegador carece de permiso de ejecución sobre la función interna `confirm_reservation`. PostgreSQL comprueba el rol y el nivel de autenticación AAL2 en las operaciones del equipo. Las cuentas de cliente conservan el acceso a sus propios expedientes.

`pnpm db:model` aplica las migraciones en un PostgreSQL temporal y genera `src/types/database.ts` a partir del esquema efectivo. Con Supabase local arrancado, `pnpm db:types` emite además los tipos completos de PostgREST mediante la CLI. Repite la generación al modificar SQL.
