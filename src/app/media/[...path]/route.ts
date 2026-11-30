import { configured, database } from "@/lib/supabase";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
export async function GET(
  _req: Request,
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
    const { data, error } = await (
      await database()
    ).rpc("visible_catalog_media", { object_path: key });
    if (error || data !== true) return new Response(null, { status: 404 });
    try {
      return new Response(
        new Uint8Array(
          await readFile(join(process.env.AP_LOCAL_MEDIA_ROOT, key)),
        ),
        {
          headers: {
            "Content-Type": "image/webp",
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
          },
        },
      );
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
