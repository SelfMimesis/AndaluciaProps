import { createClient } from "@supabase/supabase-js";
import { measurementConfig } from "@/features/measurement/config";
import { serviceUrl } from "@/lib/connection";

export async function POST(request: Request) {
  const config = measurementConfig(process.env);
  if (!config?.ga || request.headers.get("origin") !== config.origin)
    return new Response(null, { status: 403 });
  const root = request.headers.get("x-category");
  if (!root || root.length > 700) return new Response(null, { status: 400 });
  let name: string;
  try { name = decodeURIComponent(root); }
  catch { return new Response(null, { status: 400 }); }
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceUrl || !key) return new Response(null, { status: 503 });
  const db = createClient(serviceUrl, key, {auth: {persistSession: false, autoRefreshToken: false}});
  const { error } = await db.rpc("record_category_visit", { root_name: name });
  return new Response(null, { status: error ? 503 : 204 });
}
