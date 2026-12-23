import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

// Next embeds public settings, fonts and the source of each route in the build.
async function signature() {
  const hash = createHash("sha256").update(process.version);
  const files = ["next.config.ts", "package.json", "pnpm-lock.yaml", "tsconfig.json",
    "Utrera-Serif/woff2/UtreraSerif-Regular.woff2", "Utrera-Serif/woff2/UtreraSerif-Italic.woff2", "public/fonts/md-ui/faces.css",
    "Utrera-Serif/woff2/UtreraSerif-Roman-VF.woff2", "Utrera-Serif/woff2/UtreraSerif-Italic-VF.woff2",
    "Utrera-Serif/specimen/assets/Newsreader-Roman.woff2", "Utrera-Serif/specimen/assets/Newsreader-Italic.woff2",
    "postcss.config.mjs", "data/sample.json", "data/editorial-images.json", "data/caballe-drawings.json", "data/construction-film.json", "data/costume-film.json", "data/project-posters.json", "data/project-brands.json",
    "data/migration/products.json", ".env", ".env.local", ".env.production", ".env.production.local"];
  for (const entry of await readdir("src", { recursive: true, withFileTypes: true }))
    if (entry.isFile()) files.push(path.join(entry.parentPath, entry.name));
  for (const file of files.sort()) {
    try {
      hash.update(file).update(await readFile(file));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  for (const key of Object.keys(process.env).filter(key => key.startsWith("NEXT_PUBLIC_") || key === "ENABLE_INDEXING").sort())
    hash.update(key).update(process.env[key]);
  return hash.digest("hex");
}

export async function prepareWeb(build) {
  const source = await signature();
  const stamp = ".next/local-build.json";
  try {
    const saved = JSON.parse(await readFile(stamp, "utf8"));
    if (saved.source === source && saved.id === await readFile(".next/BUILD_ID", "utf8")) return;
  } catch (error) {
    if (error.code !== "ENOENT" && !(error instanceof SyntaxError)) throw error;
  }
  console.log("Preparando la web local para abrir las páginas sin compilarlas al navegar…");
  await build();
  await writeFile(stamp, JSON.stringify({source, id: await readFile(".next/BUILD_ID", "utf8")}));
}
