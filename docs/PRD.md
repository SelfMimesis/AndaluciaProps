# Requisitos de producto

Andalucía Props alquila mobiliario y atrezzo para producciones y eventos. Una persona del departamento de arte debe poder localizar una pieza, identificarla por referencia y proponer fechas y cantidades. El equipo de almacén debe poder gestionar el catálogo y comprometer unidades desde un panel privado. El encargo íntegro, el orden de las fases y la primera entrega solicitada figuran en [CLIENT_BRIEF.md](CLIENT_BRIEF.md).

## Usuarios y permisos

| Persona | Acción principal | Condición de acceso |
| --- | --- | --- |
| Visitante | Buscar, consultar fichas y preparar una selección persistente en su navegador | Acceso público a productos publicados |
| Cliente | Enviar una solicitud y consultar los datos que le pertenezcan | Correo verificado |
| Personal de almacén | Mantener fotografías, fichas, cantidades y operaciones de alquiler | Sesión y permisos comprobados en servidor y base de datos |
| Propietario | Administrar el catálogo, las condiciones comerciales y los contenidos | Rol administrativo |

## Primera entrega local

1. Inicializar el repositorio y la aplicación Next.js. Incluir instrucciones de desarrollo, diseño, modelo relacional, migraciones y políticas de acceso.
2. Registrar las fuentes disponibles, extraer una muestra real y asociar cada fotografía con su artículo. Conservar los datos desconocidos y demostrar que una reejecución mantiene las asociaciones.
3. Preparar el descubrimiento, extracción, validación, optimización e importación del catálogo completo. La descarga masiva requiere autorización sobre acceso y reutilización.
4. Preparar la administración de productos con edición protegida y borradores. Construir la primera web pública navegable sobre los artículos recuperados y fotografías servidas por el proyecto.

## Criterios de aceptación del producto por flujo

| Flujo | Resultado comprobable |
| --- | --- |
| Descubrir | La portada enlaza a categorías y fichas reales. El buscador prioriza coincidencias exactas de SKU y tolera tildes. La búsqueda, los filtros combinados y el orden se pueden compartir mediante URL. Las consultas paginan en el servidor. |
| Elegir | La ficha tiene enlace estable, fotografías ampliables, campos presentes en el origen, cantidad y fechas. Los precios y las notas internas quedan fuera de las respuestas públicas. La selección anónima admite cambios y sobrevive a una recarga. |
| Solicitar | El cliente verificado envía la selección con fechas, datos de producción y recogida o transporte. La solicitud queda en la base de datos, accesible al personal. La empresa recibe un aviso y el cliente recibe acuse. |
| Presupuestar | El personal ajusta las líneas, descuentos, transporte, impuestos y vigencia. La emisión crea una copia histórica inmutable y un documento PDF. La aceptación queda registrada. |
| Reservar | La confirmación comprueba las existencias en una transacción y admite entradas manuales. El cálculo usa el máximo de ocupación simultánea, los bloqueos y los márgenes aplicables. Preparar una selección y enviar una solicitud conservan las existencias previas. |
| Gestionar catálogo | Desde /admin se crean, editan, duplican y archivan piezas. Las fotografías pueden subirse en lote, ordenarse y elegirse como principal. Los cambios importantes dejan historial. Categorías, atributos, operaciones masivas y CSV forman parte del alcance administrativo. |
| Comunicar | El personal publica proyectos y novedades. La web ofrece información corporativa, contacto y páginas legales configuradas con los datos del titular. |
| Migrar | La importación conserva IDs, URL, SKU, jerarquía, atributos y galerías. El informe distingue hallazgos, descargas validadas, duplicados, errores e importaciones. Las redirecciones antiguas apuntan a rutas verificadas. |

## Condiciones de aceptación transversal

- Navegación en español, utilizable con teclado y a anchos de escritorio, tableta y móvil. El diseño contempla estados vacíos, errores y carga.
- La aplicación funciona de forma independiente de WordPress. La web pública sirve sus fotografías desde el proyecto y protege los datos internos también frente a consultas directas.
- El entorno de pruebas permanece fuera de los índices de búsqueda. La transición a producción exige revisión de inventario, redirecciones, permisos y autorización del propietario.
- Unitarias para reglas de negocio, integración para persistencia y políticas, concurrencia real al confirmar reservas y pruebas de navegación sobre las tareas principales. El estado verificado de cada fase corresponde al roadmap y a sus resultados de ejecución.

## Decisiones pendientes del propietario

| Tema | Decisión necesaria | Comportamiento mientras tanto |
| --- | --- | --- |
| Catálogo completo | Alcance autorizado, fotografías reutilizables y disponibilidad de exportación administrativa | Muestra acotada con trazabilidad |
| Precios e inventario | Política de visibilidad de tarifas y fiabilidad del stock físico | Precios privados y disponibilidad pendiente de confirmación |
| Operación | Márgenes logísticos, horarios y tratamiento de devoluciones el mismo día | Documentar el convenio temporal de la versión e impedir promesas públicas de disponibilidad |
| Comunicación | Remitente verificado, destinatarios, identidad legal, textos y contenidos aprobados | Preparar los campos y proteger los secretos por entorno |
| Publicación | Aprobación de imágenes, proyectos, identidad final, dominio y fecha de corte | Desarrollo y comprobaciones en local |

La primera versión excluye cobro en línea y facturación electrónica. Las referencias de producto y las decisiones derivadas se recogen en [la investigación comparativa](references/REFERENCES.md).
