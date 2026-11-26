import { configured, database } from "@/lib/supabase";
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
