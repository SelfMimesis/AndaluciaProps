import { expect, it, vi } from "vitest";
import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { encodeCatalogPhoto } from "../src/lib/catalog-photo";
import { importCsv } from "../src/app/(admin)/admin/productos/importar/actions";
import { reminderMessage } from "../scripts/calendar-reminders.mjs";
const insert = vi.hoisted(() => vi.fn(async () => ({ error: null })));
vi.mock("@/lib/supabase", () => ({
  requireStaff: async () => ({ from: () => ({ insert }) }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

it("convierte fotos, limita píxeles y rechaza contenido sin imagen", async () => {
  const bytes = await sharp({
    create: { width: 8, height: 8, channels: 3, background: "white" },
  })
    .png()
    .toBuffer();
  expect(
    (await sharp(await encodeCatalogPhoto(bytes, 64)).metadata()).format,
  ).toBe("webp");
  await expect(encodeCatalogPhoto(bytes, 63)).rejects.toThrow();
  await expect(
    encodeCatalogPhoto(Buffer.from("Archivo incompleto"), 64),
  ).rejects.toThrow();
});
it("conserva los fotogramas, la duración y el bucle del GIF de la ventana", async () => {
  const gif = await readFile("public/marca/botijo.gif");
  const original = await sharp(gif).metadata();
  const result = await sharp(await encodeCatalogPhoto(gif, 48000000, true)).metadata();
  expect(original.pages).toBeGreaterThan(1);
  expect(result).toMatchObject({ format: "webp", pages: original.pages, delay: original.delay, loop: original.loop });
});
it("comprueba todas las cabeceras antes de escribir ninguna fila", async () => {
  const header = "ID,Versión,Nombre,Slug,SKU,Descripción,Estado";
  const send = (columns: string) => {
    const data = new FormData();
    data.set(
      "csv",
      new File(
        [columns + "\n,,Pieza de prueba,pieza-qa,QA,Prueba,draft"],
        "prueba.csv",
      ),
    );
    return importCsv("", data);
  };
  for (const columns of [
    header.replace("Nombre", "ID"),
    header.replace("SKU", "Otro"),
  ]) {
    expect(await send(columns)).toContain("Formato no válido");
    expect(insert).not.toHaveBeenCalled();
  }
  expect(await send(header)).toContain("1 filas guardadas");
  expect(insert).toHaveBeenCalledTimes(1);
});
it("mantiene las notas y el lugar dentro del calendario", () => {
  const msg = reminderMessage({
    title: "Turno",
    starts_at: "2035-01-03T08:00:00Z",
    ends_at: "2035-01-03T09:00:00Z",
    notes: "Nota interna QA",
    location: "Lugar privado QA",
    assignee: "Responsable QA",
  });
  expect(msg.text).toContain("Madrid");
  for (const privateText of [
    "Nota interna QA",
    "Lugar privado QA",
    "Responsable QA",
  ])
    expect(msg.text).not.toContain(privateText);
});
