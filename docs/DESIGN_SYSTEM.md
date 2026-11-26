# Sistema de diseño

La dirección visual combina la fotografía de un decorado del portfolio con las familias verificadas del almacén. La portada enlaza primero al catálogo. La navegación de categorías muestra un grupo reducido y la búsqueda conserva su propia página.

- Instrument Serif para titulares y wordmark provisional. Manrope para navegación, formularios y referencias. Ambas familias se sirven localmente desde Fontsource.
- `src/styles/global.css` define fondo `#F6F7F2`, verde oscuro `#20362A`, oliva `#9DA373`, almendra `#E9D9C2` y terracota `#A8786C`.
- La portada y las categorías usan recortes editoriales. Las imágenes de producto usan ajuste contenido para mostrar la pieza completa.
- En escritorio se muestran cuatro columnas. En móviles se muestran dos. La ficha y la selección se convierten en una sola columna.
- El usuario puede ampliar una fotografía, recorrer la web por teclado y reducir el movimiento desde el sistema. GSAP aplica un desplazamiento breve al texto de portada.
- El panel emplea controles de formulario con etiqueta, tablas desplazables, botón del sistema shadcn y alternativas de teclado a arrastrar imágenes.
- El wordmark está centralizado en `src/components/public/header.tsx`. Las fotografías no sustituyen un inventario verificado. Las imágenes corporativas y de proyecto conservan procedencia independiente.
