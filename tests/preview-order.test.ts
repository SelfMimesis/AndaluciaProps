import { expect, it, vi } from "vitest";
import { emptyQuery } from "../src/features/catalog/model";
import { neighbors, search } from "../src/features/catalog/repository";
import { GET } from "../src/app/api/disponibilidad/[slug]/route";

it("no promete disponibilidad de una pieza en borrador sin inventario", async () => {
  vi.stubEnv("AP_REVISION_LIVE", "1");
  try {
    const request = new Request("https://example.test/api/disponibilidad/test-1?from=2099-01-03&to=2099-01-05&units=1&view=range");
    const result = await GET(request, { params: Promise.resolve({ slug: "test-1" }) });
    expect(await result.json()).toEqual([{ day: "2099-01-03", state: "unknown" }]);
  } finally {
    vi.unstubAllEnvs();
  }
});

vi.mock("server-only", () => ({}));
vi.mock("@/features/catalog/repository", () => import("../src/features/catalog/repository"));
vi.mock("@/features/catalog/availability", () => import("../src/features/catalog/availability"));
vi.mock("@/lib/supabase", () => ({ configured: false }));
vi.mock("@/lib/photo-palette", () => ({}));
vi.mock("node:fs/promises", () => ({
  readFile: async () => JSON.stringify({
    hero: null,
    products: [
      { id: "test-1", slug: "test-1", name: "Prueba ABC", sku: "OTRA" },
      { id: "test-2", slug: "test-2", name: "Prueba ABC", sku: null },
      { id: "test-3", slug: "test-3", name: "Prueba", sku: "ABC" },
    ],
  }),
}));

it("conserva el orden sin buscar y prioriza solo referencias exactas no vacías", async () => {
  for (const q of ["", "  "]) {
    const result = await search({ ...emptyQuery, q });
    expect(result.products.map(p => p.id)).toEqual(["test-1", "test-2", "test-3"]);
  }
  const result = await search({ ...emptyQuery, q: "abc" });
  expect(result.products[0].id).toBe("test-3");
});

it("recorre los resultados en el orden de búsqueda y conserva las fechas", async () => {
  const query = { ...emptyQuery, q: "abc", pickup: "2099-01-03", due: "2099-01-05" };
  const suffix = "?q=abc&recogida=2099-01-03&devolucion=2099-01-05";
  expect(await neighbors("test-1", query)).toEqual({
    before: "/catalogo/test-3" + suffix, after: "/catalogo/test-2" + suffix,
  });
  expect((await neighbors("test-3", query)).before).toBeUndefined();
  expect((await neighbors("test-2", query)).after).toBeUndefined();
  expect(await neighbors("test-1", {...query, q: "inexistente"})).toEqual({});
});
