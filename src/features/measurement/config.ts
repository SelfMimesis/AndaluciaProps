export type Measurement = {
  origin: string;
  ga: string;
  frame: string;
  clarity: string;
};
type Settings = Record<string, string | undefined>;
function publicOrigin(raw?: string) {
  try {
    const url = new URL(raw || "");
    if (
      url.protocol === "https:" &&
      url.href === url.origin + "/" &&
      /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname) &&
      !/\.(?:localhost|local|test|invalid)$/i.test(url.hostname)
    )
      return url.origin;
  } catch {}
  return "";
}

export function productionOrigin(env: Settings) {
  if (
    env.NODE_ENV !== "production" ||
    env.AP_LOCAL_MEDIA_ROOT ||
    (env.VERCEL_ENV && env.VERCEL_ENV !== "production")
  )
    return "";
  return publicOrigin(env.NEXT_PUBLIC_SITE_URL);
}

export function measurementConfig(env: Settings): Measurement | null {
  const origin = productionOrigin(env);
  if (!origin || env.ANALYTICS_ENABLED !== "true") return null;
  const frame = publicOrigin(env.GA4_FRAME_ORIGIN);
  const siteHost = new URL(origin).hostname.replace(/^www\./, "");
  const ga =
    frame &&
    new URL(frame).hostname !== new URL(origin).hostname &&
    new URL(frame).hostname.endsWith("." + siteHost) &&
    /^G-[A-Z0-9]{4,20}$/.test(env.GA4_MEASUREMENT_ID || "")
      ? env.GA4_MEASUREMENT_ID!
      : "";
  const clarity = /^[a-z0-9]{5,24}$/.test(env.CLARITY_PROJECT_ID || "")
    ? env.CLARITY_PROJECT_ID!
    : "";
  return ga || clarity ? { origin, ga, frame: ga ? frame : "", clarity } : null;
}
