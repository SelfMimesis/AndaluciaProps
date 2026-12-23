import { describe, expect, it, vi } from "vitest";
import { measurementConfig } from "../src/features/measurement/config";
import {
  consentLifetime,
  pageGroup,
  parseChoice,
  safeEvent,
} from "../src/features/measurement/policy";
const live = {
  NODE_ENV: "production",
  NEXT_PUBLIC_SITE_URL: "https://www.example.org",
  ANALYTICS_ENABLED: "true",
  GA4_FRAME_ORIGIN: "https://stats.example.org",
  GA4_MEASUREMENT_ID: "G-TEST12345",
  CLARITY_PROJECT_ID: "test12345",
};
vi.mock(
  "@/features/measurement/config",
  async () => import("../src/features/measurement/config"),
);

describe("perímetro de medición", () => {
  it("sirve el marco solo para su host, con CSP limitada al sitio titular", async () => {
    const { GET } = await import("../src/app/medicion/ga/route");
    try {
      for (const [k, v] of Object.entries(live)) vi.stubEnv(k, v);
      const response = GET(
        new Request(live.GA4_FRAME_ORIGIN + "/medicion/ga", {
          headers: { host: "stats.example.org" },
        }),
      );
      expect(response.status).toBe(200);
      expect(response.headers.get("content-security-policy")).toContain(
        "frame-ancestors " + live.NEXT_PUBLIC_SITE_URL,
      );
      expect(response.headers.get("referrer-policy")).toBe("no-referrer");
      const html = await response.text();
      expect(html).toContain("/measurement-ga.js");
      expect(html).not.toContain("googletagmanager.com");
      expect(
        GET(
          new Request(live.NEXT_PUBLIC_SITE_URL + "/medicion/ga", {
            headers: { host: "www.example.org" },
          }),
        ).status,
      ).toBe(404);
    } finally {
      vi.unstubAllEnvs();
    }
  });
  it.each([
    { NODE_ENV: "development" },
    { ANALYTICS_ENABLED: "false" },
    { VERCEL_ENV: "preview" },
    { NEXT_PUBLIC_SITE_URL: "http://localhost:3000" },
    { NEXT_PUBLIC_SITE_URL: "https://127.0.0.1" },
    { AP_LOCAL_MEDIA_ROOT: "warehouse" },
  ])("desactiva %j", (override) => {
    expect(measurementConfig({ ...live, ...override })).toBeNull();
  });
  it("exige un origen independiente para Google y valida los identificadores", () => {
    expect(
      measurementConfig({
        ...live,
        GA4_FRAME_ORIGIN: live.NEXT_PUBLIC_SITE_URL,
      })?.ga,
    ).toBe("");
    expect(
      measurementConfig({
        ...live,
        CLARITY_PROJECT_ID: "/mal",
        GA4_MEASUREMENT_ID: "<bad>",
      }),
    ).toBeNull();
    expect(measurementConfig(live)?.frame).toBe(live.GA4_FRAME_ORIGIN);
    for (const unsafe of [
      live.NEXT_PUBLIC_SITE_URL,
      live.NEXT_PUBLIC_SITE_URL + ":8080",
      "https://stats.example.com",
    ]) {
      expect(
        measurementConfig({ ...live, GA4_FRAME_ORIGIN: unsafe })?.frame,
      ).toBe("");
    }
  });
  it("descarta decisiones caducadas, futuras, incompletas y de otra versión", () => {
    const now = Date.now(),
      c = { ga: true, clarity: false, at: now, version: 1 };
    expect(parseChoice(JSON.stringify(c), now)).toEqual(c);
    for (const patch of [
      { at: now - consentLifetime },
      { at: now + 1 },
      { version: 2 },
      { ga: 1 },
    ]) {
      expect(parseChoice(JSON.stringify({ ...c, ...patch }), now)).toBeNull();
    }
  });
  it("solo permite grupos públicos y el embudo de selección", () => {
    for (const p of [
      "/admin",
      "/acceso",
      "/cuenta/solicitudes/secreto",
      "/presupuestos/abc",
      "/api/catalogo",
    ])
      expect(pageGroup(p)).toBeNull();
    expect(pageGroup("/catalogo/silla")).toBe("/catalogo/ficha");
    expect(safeEvent({ name: "page_view" }, "/catalogo/silla")).toBeNull();
  });
  it("reconstruye los eventos y bloquea valores libres incluso si llegan en una matriz", () => {
    const personal = "cliente@example.test";
    expect(
      safeEvent(
        { name: "catalog_search", results: "1-10", query: personal },
        "/catalogo",
      ),
    ).toEqual({ name: "catalog_search", params: { result_range: "1-10" } });
    expect(
      safeEvent({ name: "catalog_search", results: ["1-10"] }, "/catalogo"),
    ).toBeNull();
    expect(
      safeEvent(
        { name: "view_item", product: personal, quantity: 1 },
        "/catalogo/ficha",
      ),
    ).toBeNull();
    expect(
      safeEvent({ name: "request_error", reason: personal }, "/seleccion"),
    ).toBeNull();
    expect(
      safeEvent(
        { name: "generate_lead", email: personal, token: personal },
        "/seleccion",
      ),
    ).toEqual({ name: "generate_lead", params: {} });
    expect(safeEvent({ name: "generate_lead" }, "/acceso")).toBeNull();
    expect(
      safeEvent(
        {
          name: "catalog_filter",
          filter: "category",
          action: "apply",
          category: personal,
        },
        "/catalogo",
      )?.params.category_group,
    ).toBe("other");
    for (const name of ["add_to_cart", "remove_from_cart", "view_item"]) {
      expect(
        safeEvent(
          { name, product: "125", quantity: 2, project: personal },
          "/catalogo/ficha",
        )?.params,
      ).toEqual({ items: [{ item_id: "125", quantity: 2 }] });
    }
  });
});
