# Verificación de la primera entrega

Pruebas ejecutadas el 26 de noviembre de 2026 en Windows. La web se sirvió en localhost y se utilizó la muestra del catálogo recuperado.

| Comprobación | Resultado observado |
| --- | --- |
| `pnpm lint`, `pnpm typecheck`, `pnpm build` | ESLint y TypeScript sin errores. Compilación optimizada de Next.js completada |
| `pnpm test` | 10 pruebas aprobadas con Vitest. Aplicación de las siete migraciones, privilegios por rol, SKU/tildes/trigramas, reenvío idempotente de solicitudes, pico de ocupación, edición con versión, importación repetida, CSV, HTML y filtrado de URL |
| Dos conexiones SQL independientes | Se aplicaron las mismas migraciones a un servidor PostgreSQL 17.12 temporal. Con una unidad, una transacción mantuvo el bloqueo mientras la segunda intentaba reservar el mismo periodo. Se observó la espera de bloqueo en PostgreSQL. Tras el primer commit, la segunda reserva se rechazó y quedó una sola reserva confirmada |
| `pnpm test:e2e` contra `next start` | 6 pruebas aprobadas. Chrome de escritorio y emulación móvil. Búsqueda por SKU, fotografía ampliable, cantidades y persistencia tras recarga, eliminación, navegación por categoría, acceso administrativo protegido, redirección 301 y ancho de página |
| Migración inicial | 13 originales verificados en el manifiesto del lote. 13 copias WebP. Prueba adicional del extractor TypeScript con dos registros de la Store API y del descargador con las dos fotos de esos registros |
| Documentación | Comprobados los destinos de los enlaces locales de Markdown |

## Rendimiento de la portada

Lighthouse 13.6.0, Chrome 158 headless, compilación de producción, perfil móvil de Lighthouse, una ejecución local tras la precarga de fuentes. Rendimiento **94/100**, accesibilidad automática **100/100**, LCP **3,0 s** y CLS **0,001**. La medición anterior a la mejora de fuentes obtuvo 78/100 en rendimiento y CLS 0,185. Estos datos describen la portada de muestra en ese equipo. El rendimiento del alojamiento definitivo, las fotografías migradas y la red de usuarios requerirá sus propias mediciones.

## Alcance de las pruebas

La prueba multiusuario utilizó PostgreSQL nativo. Las pruebas de esquema, roles y negocio de Vitest utilizaron PostgreSQL embebido PGlite. En ambos casos los datos de prueba de identidad y almacenamiento estaban aislados. El recorrido real de Supabase Auth, PostgREST, subida a Storage y entrega de correos requiere una instancia conectada. El comando `pnpm test:concurrency` permite repetir desde dos clientes de API en Supabase local con una cuenta de pruebas.

El navegador integrado de la aplicación de trabajo no estuvo disponible. Se realizaron las verificaciones y capturas con Playwright contra Chrome local. Se verificó el comportamiento en la compilación que se entrega.
