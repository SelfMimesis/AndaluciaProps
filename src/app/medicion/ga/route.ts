import { measurementConfig } from "@/features/measurement/config";

export const dynamic = "force-dynamic";
export function GET(request: Request) {
  const config = measurementConfig(process.env);
  if (!config?.ga || request.headers.get("host") !== new URL(config.frame).host)
    return new Response(null, { status: 404 });
  // Only the configured application can embed this document. It has no application data or session UI.
  const policy = [
    "default-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors " + config.origin,
    "script-src 'self' https://www.googletagmanager.com",
    "connect-src https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com",
    "img-src https://*.google-analytics.com https://www.googletagmanager.com",
  ].join("; ");
  return new Response(
    `<!doctype html><html data-app="${config.origin}" data-ga="${config.ga}"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Analytics</title><script defer src="/measurement-ga.js"></script></head><body></body></html>`,
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Content-Security-Policy": policy,
        "Referrer-Policy": "no-referrer",
        "X-Robots-Tag": "noindex, nofollow",
      },
    },
  );
}
