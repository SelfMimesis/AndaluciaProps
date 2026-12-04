import { getSettings } from "@/features/editorial/settings";

// The recording document contains only these fixed links, including when clicked.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ medio: string }> },
) {
  const { medio } = await params;
  if (medio !== "correo" && medio !== "telefono")
    return new Response(null, { status: 404 });
  const { value } = await getSettings();
  const destination =
    medio === "correo"
      ? "mailto:" + encodeURI(value.email)
      : "tel:" + value.phone.replace(/[^\d+]/g, "");
  return new Response(null, {
    status: 302,
    headers: {
      Location: destination,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
