import { DeskForm } from "@/components/rental/form";
import { requireStaff } from "@/lib/supabase";
import { money } from "@/features/rental/desk";
import type { TableRows } from "@/types/database";
type Code = TableRows["discount_codes"];
function Fields({ code: c }: { code?: Code }) {
  return (
    <DeskForm action="coupon">
      <input type="hidden" name="id" value={c?.id || ""} />
      <div className="fields">
        <label>
          Código
          <input
            name="code"
            required
            pattern="(?:[A-Za-z0-9_]|-){1,40}"
            maxLength={40}
            defaultValue={c?.code}
            placeholder="Ej. RODAJE10"
          />
        </label>
        <label>
          Tipo
          <select name="kind" defaultValue={c?.kind ?? "percent"}>
            <option value="percent">Porcentaje (%)</option>
            <option value="fixed">Importe fijo (€)</option>
          </select>
        </label>
      </div>
      <div className="fields">
        <label>
          Valor del descuento
          <input
            required
            type="number"
            min=".01"
            step=".01"
            name="amount"
            defaultValue={c?.amount}
          />
        </label>
        <label>
          Subtotal mínimo (€)
          <input
            required
            type="number"
            min="0"
            step=".01"
            name="minimum"
            defaultValue={c?.minimum ?? 0}
          />
        </label>
      </div>
      <div className="fields">
        <label>
          Caducidad opcional
          <input type="date" name="until" defaultValue={c?.valid_until ?? ""} />
        </label>
        <label>
          Límite de usos opcional
          <input
            type="number"
            name="limit"
            min="1"
            defaultValue={c?.usage_limit ?? ""}
          />
        </label>
      </div>
      <label className="check">
        <input
          type="checkbox"
          name="active"
          defaultChecked={c?.active ?? true}
        />{" "}
        Activo
      </label>
      <button className="darkbutton">
        {c ? "Guardar descuento" : "Crear descuento"}
      </button>
    </DeskForm>
  );
}
export default async function Coupons() {
  const db = await requireStaff();
  const { data, error } = await db
    .from("discount_codes")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw Error("No se pudieron leer los descuentos.");
  return (
    <>
      <p className="eyebrow">Gestión comercial</p>
      <h1>Descuentos</h1>
      <p>Aplica un cupón al alquiler antes de sumar transporte e impuestos.</p>
      <section className="desk-section">
        <h2>Nuevo descuento</h2>
        <Fields />
      </section>
      <section className="desk-section">
        <h2>Cupones del almacén</h2>
        {!data?.length && <p>Aún no hay cupones creados.</p>}
        {(data ?? []).map((c) => (
          <details key={c.id}>
            <summary>
              {c.code} ·{" "}
              {c.kind === "percent" ? c.amount + " %" : money(c.amount)} ·{" "}
              {c.active ? "Activo" : "Inactivo"}
            </summary>
            <Fields code={c} />
          </details>
        ))}
      </section>
    </>
  );
}
