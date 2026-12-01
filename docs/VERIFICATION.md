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

## Revisión de Nosotros, Contacto y Proyectos

Se reprodujo el problema de la columna estrecha en pantallas grandes. El contenedor anterior combinaba un ancho máximo de 900 px con el margen interior calculado para toda la ventana. Las tres páginas tienen ahora su propio contenedor y columnas adaptadas al contenido.

Se revisaron capturas de las tres cabeceras en **2547 × 1267** y en móvil, y las páginas completas a **1440 px**. También se comprobó que a **820 y 360 px** no hay desplazamiento horizontal. A 360 px, las fotografías de cabecera ocupan 320 px, con 20 px de margen a cada lado.

La compilación pasó las diez pruebas de navegador en Chrome (cinco recorridos, escritorio y móvil). Los casos editoriales comprueban la carga de las nueve fotografías, el ancho del texto, el salto al equipo, los destinos de correo, teléfono y mapa, y el visor de Proyectos con flechas, Escape y devolución de foco. Los enlaces externos de contacto se comprobaron por su destino. También pasaron las diez pruebas de Vitest, ESLint y la comprobación de TypeScript.

## Panel del almacén y cuentas

La validación de esta ampliación utiliza una instancia separada de PostgreSQL 17, Supabase Auth, PostgREST y Mailpit. La prueba crea un administrador y un cliente distintos, sube una fotografía en el editor, publica un prop inventariado e introduce un descuento. El cliente se registra, recupera un código real del buzón SMTP local y envía la selección que preparó antes de identificarse. Se comprueban mensajes en ambos sentidos y la protección del panel frente a la cuenta de cliente.

Se verifica en el navegador el cálculo de 100 € de alquiler con un cupón del 10 %, transporte cero e impuesto de prueba del 21 %, con total de 108,90 €. Se recorre la aceptación, confirmación, consulta en agenda, entrega, devolución, versión imprimible y solicitud de visita. Las pruebas SQL comprueban también que una segunda cuenta no puede leer o responder en expedientes ajenos, que un reintento conserva un solo mensaje, y que el cupón respeta el mínimo y el límite de usos. La facturación real del almacén se determina en el presupuesto.

En esa entrega se ejecutaron 11 pruebas de datos y migración y 12 recorridos de navegador repartidos entre escritorio y móvil. Los datos sintéticos se guardan en la instancia de pruebas. La [guía local](ALMACEN_LOCAL.md) explica cómo repetirlo. En este equipo los archivos se guardan en el directorio privado de desarrollo; el envío público por SMTP y Storage del proyecto externo requieren su propia validación.

## Calendario público por pieza

Pasaron las 15 pruebas de Vitest, ESLint, TypeScript y la compilación de producción. PostgreSQL distinguió el stock desconocido del cero verificado y aplicó el pico de ocupación, el margen logístico y los bloqueos al comprobar tanto días como intervalos completos.

En Chrome de escritorio y emulación móvil se verificaron la selección entre febrero bisiesto y marzo, la conservación de las fechas, la recuperación tras un fallo de red y el rechazo de un intervalo que atravesaba una reserva confirmada. En la primera ejecución de los 16 recorridos, una aserción de búsqueda encontró dos elementos durante la navegación. Se cambió para consultar el resultado visible del contenido principal. Al repetir el grupo pasaron sus 10 recorridos de catálogo. Los otros seis recorridos de alquiler y contenido habían pasado en la misma compilación.

Se inspeccionaron las capturas de la ficha y del selector rápido. También se comprobó el catálogo y la ficha a 320 px tras corregir el desbordamiento de la cabecera y el pie.

## Catálogo con colores y etiquetas

Pasaron las 16 pruebas de Vitest, los 18 recorridos Playwright de escritorio y móvil, ESLint, TypeScript y la compilación optimizada. Se comprobó la unión de dos colores, su combinación con una etiqueta, la conservación al recargar y el estado vacío al quitar un color. Con fechas de ensayo en la instancia aislada se verificó que la ficha y el selector rápido reciben el mismo periodo que el catálogo.

A 320 y 390 px se revisaron la anchura del catálogo, la ficha, la selección, la portada y las tres páginas editoriales. También se inspeccionaron las fotografías y la distribución del catálogo a 1440 px.

## Proyectos, periodos por pieza y tipografía

Se completó en Chrome, en escritorio y móvil, una solicitud con dos piezas con periodos distintos. La comprobación incluyó registro, presupuesto, descuento, confirmación, agenda filtrada e impresión. Una selección guardada en el formato anterior mantuvo las fechas de cada pieza después de editar una de ellas y recargar.

En PostgreSQL se comprobó la agrupación de varias reservas bajo un mismo proyecto, la privacidad entre clientes con proyectos homónimos y la disponibilidad en los días que separan dos alquileres de la misma pieza. Un solapamiento sin stock revirtió la reserva entera.

Chrome cargó la fuente local Instrument Serif y mostró el título de portada en redonda. La selección con dos piezas se comprobó a 320 y 1440 px sin desplazamiento horizontal.
# Catálogo local del 1 de diciembre de 2026

Los registros del servidor de desarrollo mostraban respuestas de 25,5 a 25,8 segundos en fichas del catálogo y fotos al coincidir con reintentos de Supabase Auth. La web pública ahora utiliza un cliente sin sesión para las lecturas públicas. El listado general consulta una página de la vista pública con recuento exacto. Los filtros y la búsqueda siguen ejecutándose en PostgreSQL.

En tres navegadores Chromium de escritorio recién abiertos, en este equipo y con la compilación local activa en el puerto 3000, se midieron 258, 367 y 143 ms desde el clic en «Explorar el catálogo» hasta ver el recuento y la cuadrícula. La decodificación de las seis primeras fotos terminó a los 363, 399 y 172 ms desde el clic. Esas mismas seis imágenes suman 785.474 bytes a tamaño de ficha y 93.276 bytes en las tarjetas. Las dos fuentes Junicode conservan sus mapas de caracteres y ocupan 560.272 bytes en WOFF2 frente a 1.561.108 bytes en TTF.

Se verificaron los filtros en escritorio y móvil, dos resultados para Verde con Madera, dos para la etiqueta Floral, la ficha Victoriano, la búsqueda por referencia y las ocho piezas de la página 76. La revalidación de una miniatura devolvió 304 y la petición de una ruta de imagen inexistente devolvió 404. Nosotros, Portfolio, Contacto, Novedades y Selección respondieron con HTTP 200. Administración redirigió al acceso. Pasaron la compilación, la comprobación de tipos, ESLint de la aplicación y las 18 pruebas de Vitest.
