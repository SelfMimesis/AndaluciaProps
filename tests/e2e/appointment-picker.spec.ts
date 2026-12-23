import { expect, test } from "@playwright/test";

test("elige fechas y minutos exactos para una pieza", async ({ page }, info) => {
  await page.addInitScript(() => {
    localStorage.setItem("andalucia-selection", JSON.stringify({
      production: "QA horarios", notes: "", submission: crypto.randomUUID(),
      items: [{ id: "1", key: "qa", slug: "qa", name: "QA", image: null, quantity: 1,
        pickup: "2041-01-03", due: "2041-01-06", pickup_time: "16:37", due_time:"18:00" }],
    }));
  });
  await page.goto("/seleccion");
  const line = page.locator(".selection-line");
  await line.getByRole("button", { name: "Abrir calendario" }).last().click();
  const panel = page.getByRole("dialog", { name: "Devolución", exact: true });
  await expect(panel.getByRole("button", { name: /2 de enero de 2041/ }).first()).toBeDisabled();
  await panel.getByRole("button", { name: "Mes siguiente" }).click();
  await panel.screenshot({path: info.outputPath("calendario.png")});
  await panel.getByRole("button", { name: /, 5 de febrero de 2041/ }).click();
  await expect(line.getByLabel("Devolución", { exact:true })).toHaveValue("2041-02-05");
  await line.getByRole("button", { name: "Elegir hora" }).first().click();
  const clock = page.getByRole("dialog", {name: "Hora de recogida"});
  await clock.getByLabel("Hora", {exact:true}).fill("9");
  await clock.getByRole("button", {name: "15 min"}).click();
  await clock.getByLabel("Minutos").fill("07");
  await clock.screenshot({path: info.outputPath("hora.png")});
  await clock.getByLabel("Minutos").press("Enter");
  await expect(line.getByLabel("Hora de recogida",{exact:true})).toHaveValue("09:07");
  await line.getByRole("button",{name:"Elegir hora"}).first().click();
  await page.keyboard.press("Escape");
  await expect(clock).toHaveCount(0);
  await page.evaluate(() => { localStorage.setItem("ap-language","ar"); window.dispatchEvent(new Event("ap-language")); });
  await expect(page.locator("html")).toHaveAttribute("dir","rtl");
  await line.locator("button[aria-haspopup=dialog]").last().click();
  const bounds = await page.getByRole("dialog").boundingBox();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
});
