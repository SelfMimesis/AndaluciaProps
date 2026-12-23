import { isLanguage } from "@/features/i18n/languages";
import { translate } from "@/lib/local-translation";
import { preparedCatalog } from "@/lib/catalog-translation";
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (
    (origin &&
      origin !== new URL(request.url).origin &&
      URL.parse(origin)?.host !== request.headers.get("host")) ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return new Response(null, { status: 403 });
  const reader = request.body?.getReader();
  if (!reader) return new Response(null, { status: 400 });
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  for (;;) {
    const part = await reader.read();
    if (part.done) break;
    bytes += part.value.byteLength;
    if (bytes > 60000) {
      await reader.cancel();
      return new Response(null, { status: 413 });
    }
    chunks.push(part.value);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  const data = await Promise.resolve()
    .then(() => JSON.parse(raw))
    .catch(() => null);
  if (
    !isLanguage(data?.lang) ||
    !Array.isArray(data.texts) ||
    data.texts.length > 24 ||
    !data.texts.every((t: unknown) => typeof t === "string" && t.length <= 8000)
  )
    return new Response(null, { status: 400 });
  try {
    const prepared =
      data.lang === "es" ? null : await preparedCatalog(data.lang, data.texts);
    const result = prepared ?? {
      texts: data.lang === "es" ? data.texts : await translate(data.lang, data.texts),
    };
    return Response.json(
      result,
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return new Response(null, { status: 503, headers: { "Retry-After": "3" } });
  }
}
