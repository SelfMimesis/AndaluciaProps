# Arquitectura

El navegador solicita páginas de Next.js App Router. Los Server Components resuelven la consulta y entregan HTML con la página actual de resultados. Los componentes de cliente se ocupan de la galería, selección, menús, animación y edición. El contenido público está en español. Los identificadores de datos, tipos y funciones están en inglés.

## Fuentes de lectura

Con URL y clave pública de Supabase configuradas, el repositorio consulta el proyecto indicado. Los errores de ese proyecto muestran un estado de error. La muestra solo se utiliza como catálogo cuando faltan ambos ajustes de conexión o uno de ellos. La portada usa una fotografía editorial local. Las categorías de portada proceden de la base conectada y su orden de presentación. La edición administrativa invalida las rutas de Next.

Sin credenciales, las ocho fichas verificadas de `data/sample.json` permiten desarrollar y recorrer la web. El filtrado de esta muestra se ejecuta en el servidor. El catálogo conectado se busca y pagina en PostgreSQL. El navegador recibe las piezas necesarias para la página solicitada.

## Límites entre módulos

| Módulo | Responsabilidad |
| --- | --- |
| `src/app/(public)` | Navegación, catálogo, ficha, contacto, contenidos, acceso y selección |
| `src/app/(admin)/admin` | Consultas administrativas y acciones de escritura autorizadas |
| `src/features/catalog` | Proyección pública, búsqueda, URL de filtros y contrato del editor |
| `src/features/cart` | Persistencia de selección anónima y sincronización entre pestañas |
| `src/lib/supabase.ts` y `src/proxy.ts` | Sesión SSR y autorización administrativa |
| `src/app/media` | Genera enlaces temporales de lectura desde el bucket privado |
| `supabase/migrations` | Tablas, integridad, permisos, búsqueda, transacciones y trazabilidad |
| `scripts` | Descubrimiento, descarga, validación, importación y entrega de avisos |

El importador intercambia ficheros JSON y manifiestos. La interfaz pública sirve archivos propios. El sitio de origen solo interviene en la extracción. Para producción se prevé Vercel con Supabase separado por entorno. La configuración de hosting y el corte de dominio necesitan aprobación.
