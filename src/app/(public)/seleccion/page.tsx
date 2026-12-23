import { PageArrival } from "@/components/public/page-motion";
import { Cart } from "@/components/public/cart";
import { configured, database } from "@/lib/supabase";
export const metadata = { title: "Mi selección" };
export default async function Selection() {
  const db = configured ? await database() : null;
  const user = db ? (await db.auth.getUser()).data.user : null;
  const projects =
    db && user
      ? await db
          .from("rental_projects")
          .select("name, customers!inner(user_id), rental_requests!inner()")
          .eq("customers.user_id", user.id)
          .in("rental_requests.status", ["received", "in_review"])
          .order("name")
      : null;
  return (
    <section className="section inner">
      <PageArrival path="/seleccion" />
      <p className="eyebrow">
        <span /> SOLICITUD DE PRESUPUESTO
      </p>
      <h1>Mi selección</h1>
      <Cart
        projects={projects?.data?.map((p) => p.name) ?? []}
        connected={configured}
        email={user?.email_confirmed_at ? (user.email ?? null) : null}
      />
    </section>
  );
}
