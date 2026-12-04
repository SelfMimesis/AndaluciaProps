import { expect, test } from "vitest";
import sharp from "sharp";
import { temporaryDatabase } from "./harness";
import { photoPalette } from "../../src/lib/photo-palette";
import { packColor } from "../../src/features/catalog/color-space";

test("ordena por un detalle de cualquier foto antes de paginar y excluye borradores y tonos lejanos", async () => {
  const db = await temporaryDatabase();
  try {
    const target = packColor(24, 100, 210);
    const paper = sharp({
      create: { width: 80, height: 80, channels: 3, background: "white" },
    });
    const detail = await sharp({
      create: {
        width: 8,
        height: 8,
        channels: 3,
        background: { r: 24, g: 100, b: 210 },
      },
    })
      .png()
      .toBuffer();
    const palette = await photoPalette(
      await paper
        .composite([{ input: detail, left: 30, top: 40 }])
        .png()
        .toBuffer(),
    );
    expect(palette).toEqual([target]);
    for (const [slug, status, colors] of [
      ["exacta", "published", [target]],
      ["similar", "published", [target + 5]],
      ["lejana", "published", [packColor(250, 20, 20)]],
      ["privada", "draft", [target]],
    ] as const) {
      await db.query(
        "insert into products(name,slug,status) values($1,$1,$2)",
        [slug, status],
      );
      await db.query(
        "insert into product_images(product_id,storage_path,position) select id,$1,2 from products where slug=$1",
        [slug],
      );
      await db.query("insert into photo_palettes values($1,$2)", [
        slug,
        colors,
      ]);
    }
    await db.exec(
      "insert into product_images(product_id,storage_path,position) select id,'otra',0 from products where slug='exacta'; set role anon",
    );
    for (const [index, slug] of ["exacta", "similar"].entries()) {
      const { rows } = await db.query<{
        result: { total: number; products: { slug: string }[] };
      }>("select browse_catalog('','',$1,'{}','recent',$2,1) result", [
        JSON.stringify({ Color: target }),
        index + 1,
      ]);
      expect(rows[0].result.total).toBe(2);
      expect(rows[0].result.products.map((p) => p.slug)).toEqual([slug]);
    }
  } finally {
    await db.close();
  }
});
