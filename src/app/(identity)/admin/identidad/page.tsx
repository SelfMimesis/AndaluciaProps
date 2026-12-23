import { requireStaff } from "@/lib/supabase";
import { Book } from "@/features/rebranding/book";
import { hasSeasonReference } from "@/features/rebranding/private-reference";

export default async function IdentityPage() {
  await requireStaff();
  return <Book admin hasSeason={hasSeasonReference()} />;
}
