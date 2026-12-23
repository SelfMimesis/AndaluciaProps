import images from "../../../data/editorial-images.json";
import sample from "../../../data/sample.json";

export const archive = images;
export const contact = sample.contact;
export const mapDirections =
  "https://www.google.com/maps/dir/?api=1&destination=37.175944%2C-5.766639";

export type ArchivePhoto = {
  src: string;
  original?: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
};

export const team = [
  {
    name: "Sergio Mauriño",
    role: "Maestro carpintero",
    photo: archive.sergio,
    bio: "Lleva más de veinte años trabajando la madera y ha participado en más de veinte producciones. En el taller se ocupa de las estructuras y de cómo se distribuye el espacio para que el decorado funcione en rodaje.",
  },
  {
    name: "Nuria",
    role: "Decoradora",
    photo: archive.nuria,
    bio: "Su oficio viene de vestir eventos, comercios y espacios de restauración. Trabaja con el color, los materiales y los objetos para dar a cada ambiente un carácter propio.",
  },
  {
    name: "Vanesa de la Haza",
    role: "Directora de arte",
    photo: archive.vanesa,
    bio: "Con más de veinticinco años en cine y audiovisual, coordina el trabajo artístico y traduce las necesidades del guion en decisiones de espacio, mobiliario y ambientación.",
  },
];
