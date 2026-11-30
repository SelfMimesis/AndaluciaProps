# Catálogo de RIALTO Hire

Revisión directa en Chrome de escritorio y a 390 px, el 26 de noviembre de 2026. Se recorrieron el catálogo público de Londres, el directorio de colecciones, las categorías, el selector de color, la búsqueda y el selector de fechas. [Catálogo de RIALTO](https://hire.rialto.global/) · [Una categoría compartida](https://hire.rialto.global/?category=Chairs)

| Observación en RIALTO | Adaptación a Andalucía Props |
| --- | --- |
| El escritorio dedica una columna estrecha a la navegación. La mayor parte del ancho queda para comparar fotografías. Las referencias y el botón de selección ocupan poco espacio. | Cuadrícula sobre fondo claro, fotografías completas, referencia y nombre debajo. El botón **+** abre el calendario de la pieza. |
| Al elegir sillas, el contador pasó a 182. Combinarlas con la primera muestra oscura dejó 46 en esa consulta. La URL registró categoría, color y tolerancia. El selector incluye muestras y acabados como latón y vidrio. | Los colores se eligen por nombre y muestra. El almacén puede registrar varios por pieza. Los materiales tienen su propio grupo. Los resultados se calculan con la descripción catalogada y el inventario en PostgreSQL. |
| El buscador se abre desde la cabecera. En móvil las categorías y los colores se despliegan por encima del listado. | Búsqueda siempre visible por nombre, material o referencia. En móvil se agrupan los filtros en un panel plegable. El contador, el orden y los filtros activos acompañan al listado. |
| Se pueden seleccionar recogida y devolución para consultar disponibilidad y precios. El directorio permite explorar colecciones de distintas casas. | Las fechas se comprueban contra el inventario verificado del almacén de Utrera. Los presupuestos conservan su circuito privado. Las categorías y etiquetas orientan la exploración de este único almacén. |

Las clasificaciones de la muestra se editaron a partir del título y la descripción de cada pieza en `data/sample.json`, donde también se conserva su URL original. Por ejemplo, los detalles amarillos y rosados de la tulipa justifican ambos colores, y el patrón floral de la butaca y la tulipa permite encontrarlas con una misma etiqueta. Estas clasificaciones se pueden corregir en el editor de productos.
