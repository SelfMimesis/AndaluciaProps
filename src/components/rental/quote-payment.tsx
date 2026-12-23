import { getSettings } from "@/features/editorial/settings";

export async function QuotePayment() {
  const { value: company } = await getSettings();
  return (
    <aside className="quote-payment" aria-label="Pago del alquiler">
      <strong>Pago del alquiler</strong>
      <p>El pago se acuerda en privado con el almacén, fuera de la web. Puedes escribirnos o llamarnos.</p>
      <div dir="ltr" translate="no">
        <a href={"mailto:" + company.email}>{company.email}</a>
        <a href={"tel:" + company.phone.replace(/[^\d+]/g, "")}>{company.phone}</a>
      </div>
    </aside>
  );
}
