import { requireStaff } from "@/lib/supabase";
import { resourceResponse } from "@/features/rebranding/resource-response";
import { referenceResponse } from "@/features/rebranding/private-reference";
export async function GET(_: Request, {params}: {params: Promise<{asset:string}>}) {
  await requireStaff();
  const { asset } = await params;
  return asset.endsWith(".woff2") ? referenceResponse(asset) : resourceResponse(asset);
}
