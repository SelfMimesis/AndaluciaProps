import { z } from "zod";
import { database } from "@/lib/supabase";

export async function GET(_request: Request, {params}: {params: Promise<{id:string}>}) {
  const {id} = await params;
  const headers = {"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
  const missing = () => new Response(null,{status:404,headers});
  if (!z.uuid().safeParse(id).success) return missing();
  const db = await database();
  const {data} = await db.from("request_message_images").select("image_base64").eq("message_id",id).maybeSingle();
  if (!data) return missing();
  return new Response(new Uint8Array(Buffer.from(data.image_base64,"base64")), {
    headers:{...headers,"Content-Type":"image/webp","Content-Security-Policy":"default-src 'none'; sandbox"},
  });
}
