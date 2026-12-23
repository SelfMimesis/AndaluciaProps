export const serviceUrl =
  process.env.AP_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
export const serviceKey =
  process.env.AP_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const localHosts = ["127.0.0.1", "localhost", "[::1]"];
const localService =
  serviceUrl && localHosts.includes(new URL(serviceUrl).hostname);
if (serviceUrl && !localService && new URL(serviceUrl).protocol !== "https:")
  throw Error("El servicio remoto requiere HTTPS.");
export const sessionCookies = {
  httpOnly: true,
  secure: !localService,
  sameSite: "lax" as const,
  path: "/",
};

export const localAuthNotice =
  "El servicio de acceso del almacén está detenido. Si este equipo usa Docker Desktop, abre Docker y espera a que el motor esté en marcha. La ventana de iniciar.cmd muestra el estado del servicio.";

export async function localAuthUnavailable() {
  if (
    !process.env.AP_LOCAL_MEDIA_ROOT ||
    !serviceUrl ||
    new URL(serviceUrl).hostname !== "127.0.0.1"
  )
    return false;
  try {
    const response = await fetch(serviceUrl + "/health", {
      cache: "no-store",
      signal: AbortSignal.timeout(1000),
    });
    return response.headers.get("x-andalucia-auth") === "unavailable";
  } catch {
    return false;
  }
}
