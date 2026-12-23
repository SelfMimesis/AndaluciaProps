export const resource = (file: string) => "/rebranding/recursos/" + file;
export const colors = {
  green: "#20362A",
  paper: "#F6F7F2",
  olive: "#9DA373",
  almond: "#E9D9C2",
  clay: "#A8786C",
};
export type Identity = "firma" | "ilustrado" | "silueta" | "linea";
export const identities: Record<
  Identity,
  {
    name: string;
    concept: string;
    detail: string;
    test: string;
    use: string;
    caution: string;
    ink: string;
    ground: string;
    accent: string;
    asset: string | null;
    type: string;
  }
> = {
  firma: {
    name: "Firma tipográfica",
    concept: "Dos ritmos en un nombre",
    detail:
      "La redonda sostiene «andalucía» y la cursiva cambia el ritmo en «props». El punto oliva remata la firma. Esta composición ya aparecía sola en la primera cabecera.",
    test: "Al reducir la firma, el punto y el acento son los primeros detalles que conviene comprobar en papel.",
    use: "Documentos y créditos editoriales",
    caution: "Sin el nombre completo se pierde su rasgo más reconocible.",
    ink: colors.green,
    ground: colors.paper,
    accent: colors.olive,
    asset: null,
    type: "Junicode",
  },
  ilustrado: {
    name: "Botijo ilustrado",
    concept: "El dibujo de la pieza",
    detail:
      "Dos tintas separan el cuerpo crema de las líneas verdes. La boca, el asa y las bandas del vientre se leen como en una lámina de objetos.",
    test: "En tamaños pequeños, los filetes del vientre se acercan hasta confundirse. Reservar aire alrededor del asa.",
    use: "Carteles y publicaciones de gran formato",
    caution:
      "La ilustración exige una prueba de registro y detalle al imprimir.",
    ink: colors.green,
    ground: colors.almond,
    accent: colors.olive,
    asset: "/marca/botijo-reposo.svg",
    type: "Junicode",
  },
  silueta: {
    name: "Botijo en silueta",
    concept: "Una figura de una tinta",
    detail:
      "La marca de la cabecera concentra el cuerpo en una masa. El hueco del asa y el corte del hombro bastan para reconocer el recipiente.",
    test: "El borde continuo da más presencia a 16 px. Revisar que el asa quede abierta en bordado y vinilo.",
    use: "Cabecera, etiquetas y señalización",
    caution:
      "A gran escala se ve menos información sobre la superficie de la pieza.",
    ink: colors.green,
    ground: colors.paper,
    accent: colors.almond,
    asset: resource("silueta.svg"),
    type: "Junicode",
  },
  linea: {
    name: "Botijo en línea",
    concept: "El fondo entra en el dibujo",
    detail:
      "El dibujo blanco del pie conserva los dobles contornos del asa y las curvas del vientre. El interior transparente deja pasar el color del soporte.",
    test: "Las líneas finas necesitan contraste y espacio. En una imagen con mucha textura, buscar una reserva de color liso.",
    use: "Cierres de vídeo, pie web y soportes oscuros",
    caution:
      "Los trazos pueden cerrarse o desaparecer en una etiqueta pequeña.",
    ink: colors.paper,
    ground: colors.green,
    accent: colors.olive,
    asset: "/marca/botijo-blanco.svg",
    type: "Junicode",
  },
};
export const keys = Object.keys(identities) as Identity[];
export const pieces = [
  {
    id: "26313",
    ref: "BUTACA-0003",
    name: "Sillón victoriano",
    material: "Madera, rejilla y tapizado",
  },
  {
    id: "26604",
    ref: "RECURSOS-0173",
    name: "Bandeja de mimbre",
    material: "Mimbre trenzado",
  },
  {
    id: "26596",
    ref: "RECURSOS-0172",
    name: "Botella forrada",
    material: "Vidrio y arpillera",
  },
  {
    id: "26606",
    ref: "ACC-JARDIN-0047",
    name: "Carretilla de mano",
    material: "Madera",
  },
  {
    id: "26612",
    ref: "RECURSOS-0175",
    name: "Remate arquitectónico",
    material: "Hierro",
  },
];
export type PageKind =
  | "cover"
  | "brief"
  | "origin"
  | "strategy"
  | "signature"
  | "proof"
  | "system"
  | "photo"
  | "facade"
  | "packing"
  | "paper"
  | "field"
  | "browse"
  | "detail"
  | "desk"
  | "compare"
  | "decision";
export type Plate = {
  kind: PageKind;
  title: string;
  chapter: string;
  identity?: Identity;
};
const editions: Plate[] = keys.flatMap((id, index) => {
  const brand = identities[id],
    chapter = "0" + (index + 2) + " / " + brand.name;
  return [
    { kind: "signature", title: brand.concept },
    { kind: "proof", title: "La marca a distintas escalas" },
    { kind: "system", title: "Tinta, letra y superficie" },
    { kind: "photo", title: "Una página de inventario" },
  ].map((p) => ({ ...p, kind: p.kind as PageKind, chapter, identity: id }));
});
export const slides: Plate[] = [
  {
    kind: "cover",
    chapter: "01 / Punto de partida",
    title: "Cuaderno de identidad",
  },
  {
    kind: "brief",
    chapter: "01 / Punto de partida",
    title: "El almacén y el rodaje",
  },
  {
    kind: "origin",
    chapter: "01 / Punto de partida",
    title: "La firma de origen",
  },
  {
    kind: "strategy",
    chapter: "01 / Punto de partida",
    title: "Qué debe resolver la marca",
  },
  ...editions,
  {
    kind: "facade",
    chapter: "06 / Aplicaciones físicas",
    title: "La llegada al almacén",
  },
  {
    kind: "packing",
    chapter: "06 / Aplicaciones físicas",
    title: "Del estante a la caja",
  },
  {
    kind: "paper",
    chapter: "06 / Aplicaciones físicas",
    title: "Papeles que viajan con la pieza",
  },
  {
    kind: "field",
    chapter: "06 / Aplicaciones físicas",
    title: "La marca en circulación",
  },
  {
    kind: "browse",
    chapter: "07 / Aplicaciones digitales",
    title: "Entrar, buscar y filtrar",
  },
  {
    kind: "detail",
    chapter: "07 / Aplicaciones digitales",
    title: "De la ficha a la solicitud",
  },
  {
    kind: "desk",
    chapter: "07 / Aplicaciones digitales",
    title: "Los dos lados de una solicitud",
  },
  {
    kind: "compare",
    chapter: "08 / Decisión",
    title: "Cuatro lecturas del mismo nombre",
  },
  {
    kind: "decision",
    chapter: "08 / Decisión",
    title: "Una marca, varias escalas",
  },
];
export const application = (p: Plate) =>
  p.chapter.startsWith("06") || p.chapter.startsWith("07");
export function contrast(a: string, b: string) {
  const light = (hex: string) => {
    const [r, g, b] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const l = light(a),
    r = light(b);
  return ((Math.max(l, r) + 0.05) / (Math.min(l, r) + 0.05)).toFixed(2);
}
