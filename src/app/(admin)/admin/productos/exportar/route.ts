import { requireOwner } from "@/lib/supabase";
const headers = [
  "ID",
  "Versión",
  "Nombre",
  "Slug",
  "SKU",
  "Descripción",
  "Estado",
];
function cell(v: unknown) {
  let s = String(v ?? "");
  if (/^[=+@\-\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
export async function GET() {
  const db = await requireOwner();
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (s: string) =>
        controller.enqueue(new TextEncoder().encode(s));
      try {
        emit("\uFEFF" + headers.join(",") + "\r\n");
        let after = "";
        for (;;) {
          let q = db
            .from("products")
            .select("id,updated_at,name,slug,sku,description,status")
            .order("id")
            .limit(200);
          if (after) q = q.gt("id", after);
          const { data, error } = await q;
          if (error) throw error;
          for (const p of data)
            emit(
              [
                p.id,
                p.updated_at,
                p.name,
                p.slug,
                p.sku,
                p.description,
                p.status,
              ]
                .map(cell)
                .join(",") + "\r\n",
            );
          if (data.length < 200) break;
          after = data[data.length - 1].id;
        }
        controller.close();
      } catch (e) {
        controller.error(e);
      }
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="andalucia-productos.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
