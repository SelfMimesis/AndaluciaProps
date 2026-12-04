import { test, expect } from "@playwright/test";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";

// Virtual HTTPS origins and vendor scripts. Every request in this browser context is fulfilled or aborted.
const app = "https://www.example.org",
  frame = "https://stats.example.org";
let bundle = "";

test("el sitio local cambia de documento al salir del área grabable", async ({
  page,
}) => {
  const vendorRequests: string[] = [];
  page.on("request", (r) => {
    if (/clarity\.ms|googletagmanager\.com|google-analytics\.com/.test(r.url()))
      vendorRequests.push(r.url());
  });
  await page.goto("/nosotros");
  await expect(page.locator("[data-recordable]")).toHaveCount(1);
  await page.evaluate(() => {
    document.documentElement.dataset.documentProbe = "editorial";
  });
  await page
    .getByRole("link", { name: "Explorar el catálogo" })
    .first()
    .click();
  await expect(page).toHaveURL(/\/catalogo$/);
  await expect(page.locator("html")).not.toHaveAttribute(
    "data-document-probe",
    "editorial",
  );
  await expect(page.locator("[data-recordable]")).toHaveCount(0);
  expect(vendorRequests).toEqual([]);
});
test.beforeAll(async () => {
  const localRequire = createRequire(process.cwd() + "/package.json");
  const compiler = localRequire(
    localRequire.resolve("esbuild", { paths: [localRequire.resolve("tsx")] }),
  );
  const built = await compiler.build({
    stdin: {
      contents: `
      import React from "react"; import {createRoot} from "react-dom/client";
      import {Consent,CookieSettings} from "./src/features/measurement/consent";
      import {CatalogMeasurement} from "./src/features/measurement/catalog";
      import {ProductMeasurement} from "./src/features/measurement/product";
      import {TranslationLayer} from "./src/features/i18n/client";
      import {CartProvider, useCart} from "./src/features/cart/store";
      import {Cart} from "./src/components/public/cart";
      function Browse() {
        const [q,setQ] = React.useState("");
        const {add} = useCart();
        return <><CatalogMeasurement query={{q,category:q?"Sillas":"",tags:[],facets:{},pickup:"",due:"",sort:"recent",page:1}} total={0}/>
          <button onClick={()=>setQ("private@example.test")}>Search fixture</button>
          <button onClick={()=>add({id:"125",name:"Pieza de prueba",slug:"prueba",image:null,quantity:1},{pickup:"2099-01-02",due:"2099-01-03"})}>Add fixture</button></>;
      }
      const cfg = {origin:"${app}",frame:"${frame}",ga:"G-TEST12345",clarity:"test12345"};
      createRoot(document.querySelector("main")).render(<><TranslationLayer/><Consent config={cfg}/><CookieSettings/>
        <CartProvider>{location.pathname==="/catalogo" ? <Browse/> : location.pathname==="/seleccion" ?
          <Cart projects={[]} connected={true} email="private@example.test"/> : location.pathname.startsWith("/catalogo/") ?
          <ProductMeasurement id="125"/> : null}</CartProvider></>);
    `,
      resolveDir: process.cwd(),
      loader: "tsx",
    },
    bundle: true,
    write: false,
    outfile: "fixture.js",
    jsx: "automatic",
    format: "iife",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [
      {
        name: "fixture-router",
        setup(build: {
          onResolve: (
            filter: { filter: RegExp },
            cb: (v: { path: string }) => object,
          ) => void;
          onLoad: (
            filter: { filter: RegExp; namespace: string },
            cb: (v: { path: string }) => object,
          ) => void;
        }) {
          build.onResolve({ filter: /^next\/(navigation|link)$/ }, (v) => ({
            path: v.path,
            namespace: "test",
          }));
          build.onResolve(
            { filter: /seleccion\/actions$|^next\/image$/ },
            (v) => ({ path: v.path, namespace: "test" }),
          );
          build.onLoad({ filter: /.*/, namespace: "test" }, (v) => ({
            contents: v.path.endsWith("link")
              ? 'export default "a"'
              : v.path === "next/image"
                ? 'export default "img"'
                : v.path.endsWith("actions")
                  ? 'let calls=0; export async function submit(){return ++calls===1 ? {error:"private failure"} : {id:"private-request-id"}}'
                  : "export const usePathname=()=>location.pathname; export const useRouter=()=>({push(){}})",
          }));
        },
      },
    ],
  });
  bundle = built.outputFiles.find((file: { path: string }) =>
    file.path.endsWith(".js"),
  ).text;
});

test("consentimiento granular, aislamiento de URLs y revocación", async ({
  context,
  page,
}) => {
  const vendors: string[] = [];
  const gaScript = await readFile("public/measurement-ga.js", "utf8");
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    const html = (body: string) =>
      route.fulfill({
        contentType: "text/html",
        body,
        headers: { "Referrer-Policy": "no-referrer" },
      });
    const js = (body: string) =>
      route.fulfill({ contentType: "application/javascript", body });
    if (url.origin === app && url.pathname === "/app.js") return js(bundle);
    if (url.origin === app && url.pathname === "/api/traduccion")
      return route.fulfill({
        json: { texts: route.request().postDataJSON().texts },
      });
    if (url.origin === app)
      return html(
        '<html><body data-clarity-mask="true"><main ' +
          (url.pathname === "/nosotros" ? "data-recordable" : "") +
          '></main><script src="/app.js"></script></body></html>',
      );
    if (url.origin === frame && url.pathname === "/medicion/ga")
      return html(
        '<html data-app="' +
          app +
          '" data-ga="G-TEST12345"><head><script defer src="/measurement-ga.js"></script></head></html>',
      );
    if (url.origin === frame && url.pathname === "/measurement-ga.js")
      return js(gaScript);
    if (["www.googletagmanager.com", "www.clarity.ms"].includes(url.hostname)) {
      vendors.push(url.hostname);
      return js("");
    }
    return route.abort();
  });
  await page.goto(app + "/catalogo?q=private%40example.test#secret");
  const panel = page.locator("[aria-labelledby=cookie-heading]");
  await expect(panel).toBeVisible();
  expect(vendors).toEqual([]);
  await panel.getByText("Rechazar todas").click();
  await page.reload();
  await expect(panel).toHaveCount(0);
  expect(vendors).toEqual([]);
  await page.getByText("Configurar cookies").click();
  await panel.getByLabel("Google Analytics").check();
  await panel.getByText("Guardar preferencias").click();
  await expect.poll(() => vendors).toEqual(["www.googletagmanager.com"]);
  await page.getByText("Search fixture").click();
  const commands = () =>
    page
      .frames()
      .find((f) => f.url().startsWith(frame))
      ?.evaluate(() =>
        (
          window as unknown as { dataLayer: ArrayLike<unknown>[] }
        ).dataLayer.map((args) => Array.from(args)),
      );
  await expect
    .poll(async () => JSON.stringify(await commands()))
    .toContain("catalog_search");
  const data = JSON.stringify(await commands());
  expect(data).not.toMatch(/private|secret|example\.test/);
  expect(data).toContain("analytics_storage");
  expect(data).toContain("chairs");
  await page.getByText("Add fixture").click();
  await expect
    .poll(async () => JSON.stringify(await commands()))
    .toContain("add_to_cart");
  await page.goto(app + "/catalogo/prueba");
  await expect
    .poll(async () => JSON.stringify(await commands()))
    .toContain("view_item");
  await page.goto(app + "/seleccion");
  await page.getByLabel("Nombre del proyecto").fill("private project");
  await page.getByRole("button", { name: "Enviar solicitud" }).click();
  await expect
    .poll(async () => JSON.stringify(await commands()))
    .toContain("request_error");
  expect(JSON.stringify(await commands())).not.toContain("generate_lead");
  await page.getByRole("button", { name: "Enviar solicitud" }).click();
  await expect
    .poll(async () => JSON.stringify(await commands()))
    .toContain("generate_lead");
  const checkout = JSON.stringify(await commands());
  expect(checkout).toContain("begin_checkout");
  expect(checkout).not.toContain("private");
  const second = await context.newPage();
  await second.goto(app + "/catalogo");
  await expect(second.locator("iframe")).toHaveCount(1);
  await second.getByText("Add fixture").click();
  await page.reload();
  await page.getByRole("button", { name: "Eliminar Pieza de prueba" }).click();
  await expect
    .poll(async () => JSON.stringify(await commands()))
    .toContain("remove_from_cart");
  const gaLoads = vendors.length;
  await page.getByText("Configurar cookies").click();
  await panel.getByText("Rechazar todas").click();
  await expect(page.locator("iframe")).toHaveCount(0);
  await expect(second.locator("iframe")).toHaveCount(0);
  await second.close();
  await page.goto(app + "/nosotros");
  await page.getByText("Configurar cookies").click();
  await panel.getByLabel("Microsoft Clarity").check();
  await panel.getByText("Guardar preferencias").click();
  await expect
    .poll(() => vendors.filter((v) => v.includes("clarity")).length)
    .toBe(1);
  await page.goto(app + "/acceso#access_token=secret");
  await expect(page.getByText("Configurar cookies")).toBeVisible();
  expect(await page.evaluate(() => typeof window.clarity)).toBe("undefined");
  expect(vendors).toHaveLength(gaLoads + 1);
  await page.evaluate(() => {
    localStorage.setItem("ap-language", "ar");
    window.dispatchEvent(new Event("ap-language"));
  });
  await page
    .getByRole("button", { name: "إدارة ملفات تعريف الارتباط" })
    .click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(panel.getByRole("button", { name: "رفض الكل" })).toBeVisible();
});
