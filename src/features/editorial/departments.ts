import { featuredCategories } from "@/features/catalog/featured";
import { archive } from "./archive";
import drawings from "../../../data/caballe-drawings.json";
import constructionFilm from "../../../data/construction-film.json";
import costumeFilm from "../../../data/costume-film.json";

type Plate = keyof typeof drawings.plates;
export type DepartmentPhoto = { src: string; width: number; height: number; alt: string };
export type StoryChapter = {
  title: string; body: string; photo: DepartmentPhoto; caption: string;
  detail: { x: number; y: number; label?: string };
};

function drawing(key: Plate, alt: string): DepartmentPhoto {
  const { src, width, height } = drawings.plates[key];
  return { src, width, height, alt };
}

const plates = {
  rehearsal: drawing("walkure-ensayo", "Figura de espaldas ante grandes telas iluminadas"),
  platform: drawing("walkure-plataforma", "Plataforma móvil vacía ante un telón azul"),
  stage: drawing("walkure-montserrat", "Montserrat en la plataforma elevada, entre pliegues azules"),
  sewing: drawing("taller-costura", "Boceto de un taller de los años cincuenta con sastras y máquinas de coser"),
  dressing: drawing("camerino", "Boceto de una mujer frente a los espejos del camerino"),
};

export const caballeAlbum = [
  { title: "Teatro", photo: drawing("teatro", "Vista de la sala desde el patio de butacas") },
  { title: "Plaça de Catalunya", photo: drawing("plaza-catalunya", "Plaza nocturna pintada en el escenario") },
  { title: "La Bohème", photo: drawing("la-boheme", "Fachada enmarcada por cortinas de teatro") },
  { title: "Bambalinas", photo: drawing("bambalinas", "Pasillo técnico entre bastidores") },
  { title: "Die Walküre · I", photo: drawing("walkure-presentacion", "Figuras entre los pliegues de un telón azul") },
  { title: "Die Walküre · II", photo: plates.rehearsal },
  { title: "Die Walküre · III", photo: plates.platform },
  { title: "Die Walküre · IV", photo: plates.stage },
  { title: "La Rambla", photo: drawing("chocolateria", "Interior de la chocolatería con mesas y ventanales") },
  { title: "Piso nuevo", photo: drawing("piso-nuevo", "Una mujer frente al televisor, junto al dibujo de un teatro") },
  { title: "Taller de costura", photo: plates.sewing },
  { title: "Camerino", photo: plates.dressing },
];

function categoryPhoto(name: string) {
  const entry = featuredCategories.find(category => category.name === name);
  if (!entry) throw new Error(`Falta la fotografía editorial de ${name}`);
  const { src, alt, dimensions: [width, height] } = entry.image;
  return { src, alt, width, height };
}

export const departments = {
  decorados: {
    title: "Construcción y realización de decorados",
    intro: "En Utrera construimos decorados para cine, televisión y eventos. Nuestro taller de carpintería trabaja con tu equipo de arte, desde una pieza a medida hasta el montaje de un decorado completo.",
    workshopIntro: "Empezamos con el guion, los planos y el presupuesto sobre la mesa. Contigo decidimos qué construir, qué adaptar y qué muebles y objetos puede aportar nuestro almacén de atrezo.",
    workshopPhoto: archive.set,
    film: constructionFilm,
    filmAlt: plates.stage.alt,
    credit: "Caballé · Die Walküre",
    storyLabel: "Entre bastidores",
    storyTitle: "Decorados a medida",
    storyIntro: "Construimos decorados en plató y transformamos localizaciones para el rodaje. Con tu equipo de arte coordinamos la carpintería, los acabados y el montaje.",
    chapters: [
      { title: "Definir la escala", body: "Antes de cortar madera, situamos a los intérpretes en el espacio. En este boceto de Caballé, la altura de la plataforma marca la posición de la cantante frente al telón.", photo: plates.platform, caption: "Die Walküre · III", detail: { x: 35, y: 36, label: "Plataforma" } },
      { title: "Levantar la estructura", body: "Una fachada empieza por el bastidor. Sobre él encajan los tablones, los huecos de las ventanas y la puerta. En el montaje comprobamos que todo abre, cierra y queda en su sitio para el rodaje.", photo: archive.exterior, caption: archive.exterior.caption, detail: { x: 25, y: 36, label: "Fachada" } },
      { title: "Trabajar el acabado", body: "Una pared recién pintada cuenta una historia distinta de una gastada. Ajustamos el color, el brillo y las huellas de uso a la época de la escena y a lo cerca que estará la cámara.", photo: archive.interior, caption: archive.interior.caption, detail: { x: 60, y: 48, label: "Pared" } },
    ],
    services: [
      ["Carpintería de decorados", "Construimos estructuras y carpintería a medida. Una puerta que se abre en primer plano pide otros herrajes y otro acabado que una fachada vista desde lejos. Acordamos esos detalles con dirección de arte antes del montaje."],
      ["Moldes, réplicas y reproducción en 3D", "Nuestro departamento de reproducción fabrica moldes de silicona y réplicas de objetos. Si una pieza necesita dobles para distintos planos, podemos acordar contigo la escala, el acabado y el número de copias."],
    ],
  },
  vestuario: {
    title: "Vestuario, sastrería y estilismo",
    intro: "En nuestro taller de Utrera, tres sastras confeccionan vestuario para cine y televisión. Del cuello al largo de la falda, cada corte ayuda a situar al personaje en su época.",
    workshopIntro: "Sobre la mesa ponemos el figurín, las medidas y las referencias de época. Con el equipo de vestuario decidimos dónde cae el hombro, cuánto vuelo necesita la falda y qué se verá en primer plano.",
    workshopPhoto: categoryPhoto("Sillones"),
    film: costumeFilm,
    filmAlt: plates.sewing.alt,
    credit: "Caballé",
    storyLabel: "Proceso",
    storyTitle: "Del figurín a escena",
    storyIntro: "El figurín fija una silueta. En el patrón le damos volumen y en la prueba vemos qué ocurre cuando la persona que lleva la prenda se mueve.",
    chapters: [
      { title: "Documentar la silueta", body: "Para vestir una época miramos también la ropa de trabajo. En este boceto de un taller de los años cincuenta, el delantal de una sastra deja a la vista las mangas estampadas.", photo: plates.sewing, caption: "Caballé · Taller de costura", detail: { x: 38, y: 56 } },
      { title: "Cortar y probar", body: "Pasamos las medidas al patrón y cortamos el tejido. En la prueba prendemos el bajo con alfileres y comprobamos que la manga acompañe el brazo sin tirar del hombro.", photo: plates.dressing, caption: "Caballé · Camerino", detail: { x: 40, y: 66 } },
      { title: "Vestir para la cámara", body: "En este plano de Tin y Tina, dos camisas claras comparten encuadre. Fíjate en los cuellos y en el largo de las mangas. Esos detalles separan las dos siluetas incluso cuando el color es parecido.", photo: categoryPhoto("Cuadros"), caption: "Tin y Tina", detail: { x: 56, y: 59 } },
    ],
    services: [
      ["Sastrería y confección", "Del dibujo al patrón, elegimos el tejido por cómo cae, lo cortamos y ajustamos la prenda sobre quien va a llevarla. También preparamos el estilismo para estrenos, eventos y alfombras rojas."],
      ["Textiles de escena y tapicería", "Del taller han salido los telones de Caballé, tiendas de campaña y tapizados para coches de caballos y sillones. También atendemos encargos textiles especiales a partir de las medidas y del uso que tendrá cada pieza."],
    ],
  },
} as const;

export type Department = keyof typeof departments;
