import { storePhoto } from "@/lib/store-catalog-photo";
import { requireStaff } from "@/lib/supabase";

export async function POST(request: Request) {
  // Cross-origin forms cannot set the editor header.
  if (request.headers.get("X-Catalog-Upload") !== "1") {
    return new Response(null, { status: 403 });
  }
  const db = await requireStaff();
  const limit = 12 * 1024 * 1024;
  const tooLarge = () => Response.json({ error: "Selecciona una imagen de hasta 12 MiB." }, { status: 413 });
  if (Number(request.headers.get("content-length")) > limit) return tooLarge();
  const reader = request.body?.getReader();
  if (!reader) return Response.json({ error: "Selecciona una imagen de hasta 12 MiB." }, { status: 400 });
  const chunks: ArrayBuffer[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      return tooLarge();
    }
    chunks.push(value.slice().buffer);
  }
  const result = await storePhoto(db, new File(chunks, "foto"), true);
  return Response.json(result, { status: result.path ? 201 : 422 });
}
