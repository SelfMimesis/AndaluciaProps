import { normalize } from "./model";
const colors: Record<string, string> = {
  aguamarina: "#79cdb8",
  arena: "#c5b69d",
  "azul marino": "#243652",
  burdeos: "#793347",
  canela: "#ae7852",
  ciruela: "#784867",
  cyan: "#48dce7",
  fucsia: "#da329d",
  "gris perla": "#d3d4cf",
  indigo: "#494a89",
  lavanda: "#bcadd3",
  lima: "#a4d653",
  magenta: "#b73792",
  malva: "#b795ba",
  melocoton: "#efb18a",
  mostaza: "#b69536",
  ocre: "#b08540",
  oliva: "#808349",
  "rojo ladrillo": "#a34f3c",
  salmon: "#ed9987",
  terracota: "#bc7253",
  turquesa: "#45b6b0",
  "verde esmeralda": "#39866a",
  amarillo: "#e5be4d",
  rosa: "#d8a1ae",
  dorado: "#b79a59",
  verde: "#74846c",
  marron: "#845d48",
  negro: "#292929",
  gris: "#9c9d9b",
  blanco: "#ffffff",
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
export const swatch = (name: string) =>
  /^#[a-f0-9]{6}$/i.test(name)
    ? name
    : Object.hasOwn(colors, normalize(name))
      ? colors[normalize(name)]
      : undefined;
