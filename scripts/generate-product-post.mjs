import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const folder = "presentacion/Instagram";
const photo = "data/sample-media/26313-01.webp";
const wordmark = await readFile(folder + "/firma-verde.svg", "utf8");
const font = (await readFile("Utrera-Serif/woff2/UtreraSerif-Regular.woff2")).toString("base64");
const uri = bytes => "data:image/webp;base64," + bytes.toString("base64");
const whole = uri(await readFile(photo));
const detail = async (left, top, width, height) =>
  uri(await sharp(photo).extract({ left, top, width, height }).webp({quality: 94}).toBuffer());
const cane = await detail(430, 120, 242, 346);
const textile = await detail(400, 490, 242, 298);

// Short editorial names and material descriptions for this real inventory piece.
const copy = {
  es: ["Atrezo de alquiler", "Sillón victoriano", "Madera, rejilla y asiento tapizado"],
  en: ["Prop hire", "Victorian armchair", "Wood, cane and upholstered seat"],
  fr: ["Location d’accessoires", "Fauteuil victorien", "Bois, cannage et assise tapissée"],
  de: ["Requisitenverleih", "Viktorianischer Sessel", "Holz, Rohrgeflecht und Polstersitz"],
  it: ["Noleggio oggetti di scena", "Poltrona vittoriana", "Legno, paglia di Vienna e seduta imbottita"],
  nl: ["Rekwisietenverhuur", "Victoriaanse fauteuil", "Hout, vlechtwerk en gestoffeerde zitting"],
  pt: ["Aluguer de adereços", "Poltrona vitoriana", "Madeira, palhinha e assento estofado"],
  ru: ["Прокат реквизита", "Викторианское кресло", "Дерево, плетёная спинка и мягкое сиденье"],
  ar: ["تأجير مستلزمات التصوير", "كرسي بذراعين من العصر الفيكتوري", "خشب وظهر مجدول ومقعد منجّد"],
  zh: ["影视道具租赁", "维多利亚式扶手椅", "木质框架、藤编椅背与软包座面"],
};

function poster(lang, [category, title, materials]) {
  const rtl = lang === "ar";
  const label = rtl ? 'x="52" text-anchor="end"' : 'x="1028" text-anchor="end"';
  const start = rtl ? 1028 : 52;
  const logo = wordmark.replace('<svg xmlns=', '<svg x="' + (rtl ? 694 : 52) + '" y="39" xmlns=')
    .replace('width="1000" height="176"', 'width="334" height="59"');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350" lang="${lang}">
<title>${title}</title>
<style>@font-face{font-family:UtreraSerif;src:url(data:font/woff2;base64,${font})}text{font-family:Arial,sans-serif}.display{font-family:UtreraSerif,Georgia,serif}</style>
<rect width="1080" height="1350" fill="#faf8f2"/>
${logo}
<text ${label} y="78" direction="${rtl?'rtl':'ltr'}" font-size="26" fill="#20362a">${category}</text>
<path d="M52 130H1028" stroke="#99a294"/>
<g id="fotografia">
<image x="24" y="156" width="764" height="812" href="${whole}" style="mix-blend-mode:multiply"/>
</g>
<g id="detalles">
<image x="801" y="175" width="227" height="362" preserveAspectRatio="xMidYMid slice" href="${cane}"/>
<image x="801" y="549" width="227" height="362" preserveAspectRatio="xMidYMid slice" href="${textile}"/>
</g>
<rect y="987" width="1080" height="363" fill="#20362a"/>
<g id="nombre-y-materiales" fill="#faf8f2" direction="${rtl?'rtl':'ltr'}">
<text class="display" x="${start}" y="1158" font-size="${rtl?63:lang==='de'||lang==='ru'?88:104}">${title}</text>
<path d="M52 1210H1028" stroke="#849785"/>
<text x="${start}" y="1281" font-size="32">${materials}</text>
</g></svg>`;
}

function minimalPoster(lang, [, title]) {
  const logo = wordmark.replace('<svg xmlns=', '<svg id="firma" x="357" y="71" xmlns=')
    .replace('width="1000" height="176"', 'width="366" height="65"');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350" lang="${lang}">
<title>${title}</title>
<rect width="1080" height="1350" fill="#f5f4ee"/>
${logo}
<image id="fotografia" x="45" y="178" width="990" height="990" preserveAspectRatio="xMidYMid meet" href="${whole}" style="mix-blend-mode:multiply"/>
<text id="nombre" x="540" y="1258" text-anchor="middle" direction="${lang === "ar" ? "rtl" : "ltr"}" font-family="Arial,sans-serif" font-size="46" fill="#20362a">${title}</text>
</svg>`;
}

const browser = await chromium.launch({channel: "msedge"});
try {
  const page = await browser.newPage({viewport: {width: 1080, height: 1350}});
  for (const [lang, words] of Object.entries(copy)) {
    for (const [prefix, render] of [["post-pieza", poster], ["post-minimal", minimalPoster]]) {
    const base = folder + "/" + prefix + (lang === "es" ? "" : "-" + lang);
    const svg = render(lang, words);
    await writeFile(base + ".svg", svg);
    await page.setContent('<style>*{margin:0}svg{display:block}</style>' + svg);
    await page.evaluate(() => document.fonts.ready);
    const fits = await page.locator("text").evaluateAll(nodes => nodes.every(node => {
      const bounds = node.getBBox();
      return bounds.x >= 0 && bounds.x + bounds.width <= 1080;
    }));
    if (!fits) throw new Error("Texto fuera del lienzo: " + lang);
    await page.screenshot({path: base + ".png"});
    }
  }
} finally {
  await browser.close();
}
