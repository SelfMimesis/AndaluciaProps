import { redirect } from "next/navigation";
import { today } from "@/features/rental/desk";

export default async function LegacyRentals({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const old = await searchParams;
  const params = new URLSearchParams();
  for (const key of ["desde", "hasta", "pieza", "pagina"]) {
    if (typeof old[key] === "string" && old[key]) params.set(key, old[key]);
  }
  if (!params.has("desde")) params.set("desde", today().slice(0, 7) + "-01");
  redirect("/admin/calendario?" + params);
}
