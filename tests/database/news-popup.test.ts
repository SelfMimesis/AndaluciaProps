import { expect, test } from "vitest";
import { temporaryDatabase } from "./harness";
import { popupForPage } from "../../src/features/editorial/popup-pages";

test("Nosotros conserva los avisos del portfolio y da prioridad al de la página unificada", () => {
  const former = {popup_page: "/portfolio"}, about = {popup_page: "/nosotros"}, general = {popup_page: "*"};
  expect(popupForPage([general, former], "/nosotros")).toBe(former);
  expect(popupForPage([former, general, about], "/nosotros")).toBe(about);
});

test("una ventana global cubre las páginas públicas y cede ante una específica", async () => {
  const db = await temporaryDatabase();
  try {
    await db.exec("insert into popups(title,popup_page,status) values('Global','*','published'),('Local','/catalogo','published')");
    await expect(db.exec("insert into popups(title,popup_page,status) values('Otra','*','published')")).rejects.toMatchObject({code:"23505"});
    await db.exec("set role anon");
    const {rows} = await db.query<{popup_page:string}>("select popup_page from popups");
    expect(popupForPage(rows,"/catalogo")?.popup_page).toBe("/catalogo");
    for (const path of ["/","/catalogo/sillon","/portfolio","/contacto","/seleccion","/legal","/privacidad"])
      expect(popupForPage(rows,path)?.popup_page).toBe("*");
    for (const path of ["/cuenta","/admin","/acceso/segundo-factor","/presupuestos/1"])
      expect(popupForPage(rows,path)).toBeUndefined();
  } finally { await db.close(); }
});

test("las ventanas son independientes y las altas del boletín son privadas", async () => {
  const db = await temporaryDatabase();
  try {
    const {rows:[{id}]} = await db.query<{id:string}>("insert into popups(title,popup_page,status,newsletter) values('QA','/','published',true) returning id");
    await db.exec("insert into popups(title,popup_page,status) values('Privada','/','draft')");
    await expect(db.exec("update popups set status='published' where title='Privada'")).rejects.toMatchObject({code:"23505"});
    await db.exec("set role anon");
    expect((await db.query("select title from popups")).rows).toEqual([{title:"QA"}]);
    expect((await db.query("select title from news")).rows).toEqual([]);
    await expect(db.query("select subscribe_popup($1,'qa@example.test',false)",[id])).rejects.toThrow();
    await db.query("select subscribe_popup($1,'QA@example.test',true)",[id]);
    await db.query("select subscribe_popup($1,'qa@example.test',true)",[id]);
    await expect(db.exec("select email from popup_subscriptions")).rejects.toMatchObject({code:"42501"});
    await db.exec("reset role");
    expect((await db.query("select email from popup_subscriptions")).rows).toEqual([{email:"qa@example.test"}]);
  } finally { await db.close(); }
});

test("solo una novedad publicada puede destacarse y los borradores siguen siendo privados", async () => {
  const db = await temporaryDatabase();
  try {
    await db.exec(`
      insert into news (title, slug, status, homepage_popup) values
        ('QA vigente', 'qa-vigente', 'published', true),
        ('QA futura', 'qa-futura', 'draft', true);
    `);
    await expect(db.exec("update news set status='published' where slug='qa-futura'"))
      .rejects.toMatchObject({code: "23505"});
    await db.exec("insert into news (title,slug,status,homepage_popup,popup_page) values ('QA catálogo','qa-catalogo','published',true,'/catalogo')");
    await expect(db.exec("update news set popup_page='/admin' where slug='qa-catalogo'")).rejects.toMatchObject({code: "23514"});
    await db.exec("set role anon");
    const active = () => db.query("select slug from news where homepage_popup and popup_page='/'");
    expect((await active()).rows).toEqual([{slug: "qa-vigente"}]);
    await db.exec("reset role");
    await db.exec("update news set status='archived' where slug='qa-vigente'");
    await db.exec("update news set status='published' where slug='qa-futura'");
    await db.exec("set role anon");
    expect((await active()).rows).toEqual([{slug: "qa-futura"}]);
  } finally {
    await db.close();
  }
});
