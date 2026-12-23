import { profileResponse } from "@/features/editorial/public-profile";

export const dynamic = "force-dynamic";

export function GET() {
  return profileResponse("llms.txt");
}
