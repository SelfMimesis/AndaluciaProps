# Sistema de diseño

La dirección visual combina la fotografía de un decorado del portfolio con las familias verificadas del almacén. La portada enlaza primero al catálogo. La navegación de categorías muestra un grupo reducido y la búsqueda conserva su propia página.

- Junicode en redonda para titulares y Manrope para lectura y controles. Las dos familias se sirven localmente. El logotipo conserva su composición original.
- `src/styles/global.css` define fondo `#F6F7F2`, verde oscuro `#20362A`, oliva `#9DA373`, almendra `#E9D9C2` y terracota `#A8786C`.
- La cabecera de portada usa un recorte editorial. Las tarjetas de categorías muestran el fotograma completo y adoptan la proporción de cada escena. Las imágenes de producto usan ajuste contenido para mostrar la pieza completa.
- Las dos galerías de la portada comparten fondo marfil, fotografías de igual altura, pies numerados y una barra que permite recorrerlas. En móvil se ve el comienzo de la tarjeta siguiente. El número del título indica cuántas tarjetas contiene esa galería.
- En categorías, la altura común es la menor de 38 vw, 39 svh y 336 px. En últimas incorporaciones la altura de foto tiene un máximo de 49 svh y 480 px en escritorio y de 40 svh en móvil. Sus títulos usan Cormorant Garamond Light (300), servida localmente con licencia SIL OFL.
- El catálogo ordena categorías, colores, materiales y etiquetas en una columna lateral. Las fotografías ocupan de tres a cinco columnas en escritorio y dos en móvil, donde los filtros se pueden plegar. Cada muestra de color lleva un nombre accesible.
- El usuario puede ampliar una fotografía, recorrer la web por teclado y reducir el movimiento desde el sistema. GSAP aplica un desplazamiento breve al texto de portada.
- El vídeo de fondo de la portada se exporta únicamente con la pista de imagen. El reproductor lleva `muted` y cualquier vídeo que lo sustituya debe conservar ambas condiciones.
- El panel emplea controles de formulario con etiqueta, tablas desplazables, botón del sistema shadcn y alternativas de teclado a arrastrar imágenes.
- La cabecera y el pie comparten el logotipo de `src/components/public/wordmark.tsx`. El favicon reduce el botijo a una silueta crema con el asa calada sobre verde. Las imágenes corporativas y de proyecto conservan procedencia independiente.
- El pie comparte el verde de la cabecera y ocupa la altura visible de la ventana menos la altura real de la barra. La cabecera mantiene el efecto de cristal durante el recorrido. Al unirse con el pie pasa a verde sólido y la navegación central desaparece con una transición de opacidad y desenfoque de 240 ms. Con movimiento reducido el cambio es inmediato. La marca y las herramientas laterales siguen disponibles. En la franja de lado a lado, cada botijo gira y avanza delante del nombre. Con movimiento reducido se muestra una sola firma centrada y en reposo.
- En escritorio, las etiquetas del pie se alinean cerca del primer cuarto de la pantalla. Las columnas de menú, actualidad y contacto comparten la primera línea de enlaces. La firma ocupa la banda inferior y los créditos cierran al pie. En móvil, menú y actualidad comparten fila y el contacto pasa debajo.
- El botijo del pie usa contornos blancos puros con los interiores transparentes. La vuelta tiene 69 poses vectoriales a 24 fps. Una sola reproducción Lottie sincroniza todos los botijos y se detiene fuera de pantalla. El mismo espacio separa el botijo de las dos firmas contiguas.
- La cabecera pública mide 64 px de alto en escritorio y 56 px en pantallas de hasta 700 px. El botijo SVG comparte tinta con el nombre. El asa de sección oval conserva cuatro quintas partes de su anchura al verse de canto. El hueco y la pared interior se proyectan por separado y las bocas se superponen según su profundidad. El símbolo gira con el desplazamiento y queda en reposo con movimiento reducido.

El filtro de color muestra la muestra activa bajo el selector, con una cruz para retirarla. Una nueva elección sustituye a la anterior. Los nombres de las piezas conservan el texto accesible completo y muestran puntos suspensivos si exceden su ancho.

Los filtros permanecen bajo la cabecera mientras se recorre el catálogo. En móvil se fija el botón Filtros y las opciones se despliegan sobre las piezas. Los campos editables indican el foco con una línea inferior. El selector de idioma comparte la escala de la bolsa de selección y abre una lista en papel con una marca junto al idioma activo. El despliegue dura 240 ms y es inmediato con movimiento reducido.

La barra de categorías usa el verde de la cabecera sobre una pista oliva clara. Su eje coincide con el centro de las flechas de los filtros, también en lectura de derecha a izquierda. La lista se desplaza de forma nativa y, cuando hay categorías fuera de vista, un indicador propio de 4 px sigue la posición real. Admite arrastre, clic en la pista y teclado.

La 404 utiliza Junicode sobre el verde de la marca. El botijo de fondo comparte el reproductor del pie y muestra el dibujo estático al activar movimiento reducido. El menú móvil conserva un botón de 44 × 44 px en la esquina superior derecha en ambos sentidos de lectura. Sus tres trazos forman un aspa al abrir el menú y recuperan su posición al cerrarlo.

El panel móvil se despliega por detrás del botijo y del nombre. La tinta pasa de clara a verde al cruzar el fondo marfil y recupera su color al cerrar. Las dos letras del selector de idioma se centran con el globo según la altura de las mayúsculas de Manrope.
