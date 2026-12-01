import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { serviceUrl, serviceKey, localAuthUnavailable } from "./lib/connection";
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = serviceUrl,
    key = serviceKey;
  if (!url || !key) return response;
  response.headers.set("Cache-Control", "private, no-store");
  if (!request.cookies.getAll().some(c => c.name.startsWith("sb-")) || await localAuthUnavailable())
    return response;
  const db = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values) {
        for (const { name, value } of values) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of values)
          response.cookies.set(name, value, options);
      },
    },
  });
  await db.auth.getClaims();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = {
  matcher: ["/admin/:path*", "/cuenta/:path*", "/acceso", "/seleccion"],
};
