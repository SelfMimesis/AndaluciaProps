import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import {
  serviceUrl,
  serviceKey,
  localAuthUnavailable,
  sessionCookies,
} from "./lib/connection";
export async function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const script =
    "'nonce-" +
    nonce +
    "' 'strict-dynamic'" +
    (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "");
  const policy =
    "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src " +
    script;
  const next = () => {
    const headers = new Headers(request.headers);
    headers.set("Content-Security-Policy", policy);
    const outgoing = NextResponse.next({ request: { headers } });
    outgoing.headers.set("Content-Security-Policy", policy);
    outgoing.headers.set("Cache-Control", "private, no-store");
    return outgoing;
  };
  let response = next();
  const url = serviceUrl,
    key = serviceKey;
  if (!url || !key) return response;
  response.headers.set("Cache-Control", "private, no-store");
  if (
    !request.cookies.getAll().some((c) => c.name.startsWith("sb-")) ||
    (await localAuthUnavailable())
  )
    return response;
  const db = createServerClient(url, key, {
    cookieOptions: sessionCookies,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values) {
        for (const { name, value } of values) request.cookies.set(name, value);
        response = next();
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
  matcher: [
    "/admin/:path*",
    "/cuenta/:path*",
    "/acceso/:path*",
    "/presupuestos/:path*",
    "/seleccion",
  ],
};
