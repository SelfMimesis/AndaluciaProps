import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Run from the repository root. Never copy a working .next, credentials or uploads.
mkdirSync(".local", { recursive: true });
const folder = mkdtempSync(".local/cpanel-");
const root = join(folder, "previa");
const json = file => JSON.parse(readFileSync(file, "utf8"));
const pkg = json("package.json");
const dependencies = {};
for (const name of [...Object.keys(pkg.dependencies), "@tailwindcss/postcss", "tailwindcss",
  "typescript", "@types/node", "@types/react", "@types/react-dom"]) {
  dependencies[name] = json("node_modules/" + name + "/package.json").version;
}
for (const source of [
  "src", "public", "tsconfig.json", "next.config.ts", "postcss.config.mjs",
  "data/sample.json", "data/sample-media", "data/editorial-images.json",
  "data/project-brands.json", "data/project-posters.json", "data/caballe-drawings.json",
  "data/construction-film.json", "data/costume-film.json",
  "Utrera-Serif/licenses", "Utrera-Serif/woff2/UtreraSerif-Roman-VF.woff2",
  "Utrera-Serif/woff2/UtreraSerif-Italic-VF.woff2",
  "Utrera-Serif/specimen/assets/Newsreader-Roman.woff2",
  "Utrera-Serif/specimen/assets/Newsreader-Italic.woff2",
  "presentacion/Instagram/firma-verde.svg",
]) {
  cpSync(source, join(root, source), {
    recursive: true,
    filter: path => !/(^|\/)\.|trial|^public\/(fonts|editorial\/(caballe|del-plano-al-rodaje)|video\/(vestuario|construccion))|\.(log|bak|zip)$/i.test(path.replaceAll("\\", "/")),
  });
}
cpSync("scripts/cpanel/inicio.cjs", join(root, "inicio.cjs"));
writeFileSync(join(root, "package.json"), JSON.stringify({
  name: "andalucia-props-previa", private: true, engines: pkg.engines,
  scripts: { build: pkg.scripts.build, start: "node inicio.cjs" }, dependencies,
}, null, 2));
console.log(folder);
