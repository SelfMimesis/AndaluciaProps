import { cookies } from "next/headers";
import { configured, database } from "@/lib/supabase";

export async function GET() {
  const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
  if (!configured || !(await cookies()).getAll().some(c => c.name.startsWith("sb-"))) {
    return Response.json([], { headers });
  }
  const db = await database();
  const { data, error } = await db.rpc("unread_requests");
  if (error?.code === "42501") return Response.json([], { headers });
  return Response.json(data ?? [], { headers, status: error ? 503 : 200 });
}
