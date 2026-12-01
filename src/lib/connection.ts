export const serviceUrl =
  process.env.AP_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
export const serviceKey =
  process.env.AP_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export async function localAuthUnavailable() {
  if (!process.env.AP_LOCAL_MEDIA_ROOT || !serviceUrl || new URL(serviceUrl).hostname !== "127.0.0.1")
    return false;
  try {
    const response = await fetch(serviceUrl + "/health", { cache: "no-store", signal: AbortSignal.timeout(1000) });
    return response.headers.get("x-andalucia-auth") === "unavailable";
  } catch {
    return false;
  }
}
