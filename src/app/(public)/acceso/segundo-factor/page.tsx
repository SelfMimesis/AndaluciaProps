import { redirect } from "next/navigation";
import { database } from "@/lib/supabase";
import { FactorForm } from "./form";
export default async function SecondFactor() {
  const db = await database();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect("/acceso?panel=1");
  const { data } = await db
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (!data || !["admin", "employee"].includes(data.role))
    redirect("/acceso?denegado=1");
  const factors = await db.auth.mfa.listFactors();
  if (factors.error)
    throw Error("No se pudieron consultar los factores de acceso.");
  return (
    <section className="login">
      <h1>Verificación en dos pasos</h1>
      <FactorForm enrolled={factors.data.totp.length > 0} />
    </section>
  );
}
