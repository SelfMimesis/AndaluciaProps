import { resourceResponse } from "@/features/rebranding/resource-response";
export async function GET(_: Request, {params}: {params: Promise<{asset:string}>}) {
  if (process.env.NODE_ENV !== "development") return new Response(null,{status:404});
  return resourceResponse((await params).asset);
}
