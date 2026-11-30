import { normalize } from "./model";
const colors: Record<string, string> = {
  amarillo: "#e5be4d",
  rosa: "#d8a1ae",
  dorado: "#b79a59",
  verde: "#74846c",
  marron: "#845d48",
  negro: "#292929",
  gris: "#9c9d9b",
  blanco: "#fff",
  azul: "#587b9c",
  rojo: "#b24540",
  naranja: "#d48a4a",
  beige: "#d8c9b2",
  crema: "#eee6cf",
  violeta: "#907da5",
  morado: "#84608f",
  plateado: "#b9baba",
  cobre: "#ac775c",
};
export const swatch = (name: string) => colors[normalize(name)];
