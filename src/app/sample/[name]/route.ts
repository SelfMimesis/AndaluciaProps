import { readFile } from "node:fs/promises";
import path from "node:path";
import sample from "../../../../data/sample.json";
import { configured, publicDatabase } from "@/lib/supabase";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  const product = sample.products.find((p) =>
    p.images.some((i) => i.src === "/sample/" + name),
  );
  const photo = product?.images.find((i) => i.src === "/sample/" + name);
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (!product || !photo) return new Response(null, { status: 404, headers });
  if (configured) {
    const { data, error } = await publicDatabase()
      .from("product_images")
      .select("storage_path,products!inner(original_id)")
      .eq("products.original_id", Number(product.id))
      .eq("source_url", photo.sourceUrl)
      .limit(1)
      .maybeSingle();
    if (error) return new Response(null, { status: 503, headers });
    if (
      !data ||
      !/^(uploads|migration)\/[a-f0-9-]+\.webp$/.test(data.storage_path)
    )
      return new Response(null, { status: 404, headers });
    return new Response(null, {
      status: 307,
      headers: { ...headers, Location: "/media/" + data.storage_path },
    });
  }
  if (process.env.ENABLE_INDEXING === "true")
    return new Response(null, { status: 503, headers });
  const bytes = await readFile(
    path.join(process.cwd(), "data/sample-media", name),
  );
  return new Response(new Uint8Array(bytes), {
    headers: { ...headers, "Content-Type": "image/webp" },
  });
}
