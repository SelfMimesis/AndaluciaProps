import { describe, expect, it } from "vitest";
import { catalogLookup } from "../src/features/i18n/catalog-lookup";
import { catalogText } from "../src/features/i18n/catalog-text";

describe("traducción del catálogo de revisión", () => {
  const en = catalogLookup("en", {
    Banco: "Bank",
    "Banco de madera": "Wooden bench",
    "Banco de madera, plegable": "Folding wooden bench",
    "Mueble 24 cm": "Furniture 24 cm",
  });
  it("usa el glosario editorial y conserva la frase completa antes de separar listas", () => {
    expect(en([" Banco ", "Banco de madera, plegable", "Banco de  madera", "Mueble 24 cm"]).texts)
      .toEqual(["Bench", "Folding wooden bench", "Wooden bench", "Furniture 24 cm"]);
  });
  it("traduce jerarquías y materiales sin tocar sus separadores", () => {
    expect(en(["Madera, Metal", "Mesa / Metal · Banco"]).texts)
      .toEqual(["Wood, Metal", "Table / Metal · Bench"]);
  });
  it("reutiliza el título en las acciones y en la pestaña", () => {
    expect(en(["Añadir Banco de madera a mi selección", "Cantidad de Banco de madera",
      "Eliminar Banco de madera", "Banco de madera | Andalucía Props", "Filtrar por Material: Madera"]).texts)
      .toEqual(["Add Wooden bench to my selection", "Quantity of Wooden bench",
        "Remove Wooden bench", "Wooden bench | Andalucía Props", "Filter by Material: Wood"]);
  });
  it("marca faltas por índice y mantiene literalmente el original desconocido", () => {
    const inputs = ["constructor", "Banco", "__proto__", " Banco / Nuevo ", "Añadir pieza nueva a mi selección"];
    expect(en(inputs)).toEqual({ texts: [inputs[0], "Bench", ...inputs.slice(2)], missing: [0,2,3,4] });
  });
  it("mantiene los nueve destinos y los marcadores de las plantillas", () => {
    expect(new Set(catalogText.map(row => row[0])).size).toBe(catalogText.length);
    for (const row of catalogText) {
      expect(row).toHaveLength(10);
      for (const term of row) {
        expect(term.trim()).not.toBe("");
        expect(term.match(/\{\w+\}/g)?.sort()).toEqual(row[0].match(/\{\w+\}/g)?.sort());
      }
    }
    const ar = catalogLookup("ar", {"Ejemplo": "مثال"});
    expect(ar(["Añadir Ejemplo a mi selección"]).texts[0]).toContain("مثال");
  });
});
