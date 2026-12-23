import { configured, database, publicDatabase } from "@/lib/supabase";
import { catalogThumbnail } from "@/lib/catalog-thumbnail";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  if (!configured) return new Response(null, { status: 404 });
  const parts = (await params).path;
  if (
    parts.some(
      (s) => !s || !/^[-a-zA-Z0-9_.]+$/.test(s) || s === ".." || s === ".",
    )
  )
    return new Response(null, { status: 400 });
  if (process.env.AP_LOCAL_MEDIA_ROOT) {
    const key = parts.join("/");
    if (!/^(uploads|migration)\/[a-f0-9-]+\.webp$/.test(key))
      return new Response(null, { status: 404 });
    const params = { object_path: key };
    const visible = await publicDatabase().rpc("visible_catalog_media", params);
    if (visible.data !== true) {
      if (!req.headers.has("cookie") || (await (await database()).rpc("visible_catalog_media", params)).data !== true)
        return new Response(null, { status: 404 });
    }
    try {
      const root = process.env.AP_LOCAL_MEDIA_ROOT;
      const file = join(root, key);
      const info = await stat(file);
      const version = Math.trunc(info.mtimeMs) + "-" + info.size;
      const size = new URL(req.url).searchParams.get("size");
      const etag = '"' + key + "-" + version + (size === "card" ? "-640-v1" : size === "cover" ? "-cover-v1" : "") + '"';
      const headers = { "Content-Type": "image/webp", "Cache-Control": "private, no-cache", ETag: etag, "X-Content-Type-Options": "nosniff" };
      if (req.headers.get("if-none-match") === etag)
        return new Response(null, {status: 304, headers});
      const bytes = size === "card" || size === "cover" ? await catalogThumbnail(root, key, version, size) : await readFile(file);
      return new Response(new Uint8Array(bytes), {headers});
    } catch {
      return new Response(null, { status: 404 });
    }
  }
  const { data, error } = await (
    await database()
  ).storage
    .from("catalog")
    .createSignedUrl(parts.join("/"), 120);
  if (error || !data) return new Response(null, { status: 404 });
  return new Response(null, {
    status: 307,
    headers: { Location: data.signedUrl, "Cache-Control": "private, no-store" },
  });
}
