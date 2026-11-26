import { Cart } from "@/components/public/cart";
import { configured, database } from "@/lib/supabase";
export const metadata = { title: "Mi selección" };
export default async function Selection() {
  const user = configured
    ? (await (await database()).auth.getUser()).data.user
    : null;
  return (
    <section className="section inner">
      <p className="eyebrow">
        <span /> SOLICITUD DE PRESUPUESTO
      </p>
      <h1>
        Mi <em>selección</em>
      </h1>
      <Cart
        connected={configured}
        email={user?.email_confirmed_at ? (user.email ?? null) : null}
      />
    </section>
  );
}
