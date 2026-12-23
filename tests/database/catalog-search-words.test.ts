import { expect, test } from "vitest";
import { searchWords, sampleSearchScore } from "../../src/features/catalog/search-words";
import { temporaryDatabase } from "./harness";

test("las variantes de sillón encuentran butacas y conservan el material solicitado", async () => {
  const db = await temporaryDatabase();
  try {
    await db.exec(`insert into products(name,slug,status) values
      ('Butaca de mimbre','qa-butaca','published'),('Mesa de cristal','qa-mesa','published'),
      ('Sillón de mimbre privado','qa-privado','draft'); set role anon`);
    for (const term of ["sillón", "sillno de mimbre", "sillones de mimbre"]) {
      const groups = searchWords(term);
      const { rows } = await db.query<{ slug: string }>(
        "select item->>'slug' slug from jsonb_array_elements(browse_catalog_words($1,$2,'','{}','{}','recent',1,24)->'products') item",
        [JSON.stringify(groups),term],
      );
      expect(rows.map(row => row.slug)).toEqual(["qa-butaca"]);
      expect(sampleSearchScore(term, groups, "Butaca de mimbre")).toBeGreaterThan(0);
    }
  } finally {
    await db.close();
  }
});
