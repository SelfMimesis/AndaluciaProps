import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { clientSession, day, money, labels } from "@/features/rental/desk";
import { PrintOffer } from "@/components/rental/form";
import { QuotePayment } from "@/components/rental/quote-payment";
export const metadata = { title: "Presupuesto de alquiler" };
export default async function QuotePrint({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = (await params).id;
  if (!z.uuid().safeParse(id).success) notFound();
  const { db } = await clientSession();
  const { data: q, error } = await db
    .from("quotes")
    .select(
      "id,request_id,status,snapshot,issued_at,valid_until,quote_items(id,pickup,due,name,quantity,sku,unit_price)",
    )
    .eq("id", id)
    .not("issued_at", "is", null)
    .maybeSingle();
  if (error) throw Error("No se pudo leer el presupuesto.");
  if (!q?.snapshot) notFound();
  const s = q.snapshot;
  return (
    <article className="quote-sheet">
      <p className="eyebrow">Andalucía Props · Alquiler de atrezzo</p>
      <h1>Presupuesto de alquiler</h1>
      <p>Referencia {q.id}</p>
      <h2>{s.production}</h2>
      <dl className="desk-facts">
        <div>
          <dt>Fechas del proyecto</dt>
          <dd>
            {day(s.pickup)} — {day(s.due)}
          </dd>
        </div>
        <div>
          <dt>Emitido</dt>
          <dd>{day(q.issued_at)}</dd>
        </div>
        <div>
          <dt>Válido hasta</dt>
          <dd>{day(q.valid_until)}</dd>
        </div>
        <div>
          <dt>Estado</dt>
          <dd>{labels[q.status]}</dd>
        </div>
      </dl>
      <dl className="offer-lines">
        {q.quote_items.map(
          (l: {
            name: string;
            id: string;
            pickup: string | null;
            due: string | null;
            quantity: number;
            sku: string | null;
            unit_price: number;
          }) => (
            <div key={l.id}>
              <dt>
                <span className="piece-name" title={l.name}>{l.quantity} × {l.name}</span> {money(l.unit_price)}/ud.
                <small className="period-note">
                  {day(l.pickup ?? s.pickup)} — {day(l.due ?? s.due)}
                </small>
              </dt>
              <dd>{money(l.quantity * l.unit_price)}</dd>
            </div>
          ),
        )}
        <div>
          <dt>Subtotal</dt>
          <dd>{money(s.subtotal)}</dd>
        </div>
        {s.code && (
          <div>
            <dt>Descuento · {s.code}</dt>
            <dd>−{money(s.discount)}</dd>
          </div>
        )}
        <div>
          <dt>Transporte</dt>
          <dd>{money(s.transport)}</dd>
        </div>
        <div>
          <dt>Impuesto ({s.tax} %)</dt>
          <dd>{money(s.vat)}</dd>
        </div>
        <div>
          <dt>Total</dt>
          <dd>{money(s.total)}</dd>
        </div>
      </dl>
      <QuotePayment />
      <div className="desk-tools">
        <PrintOffer />
        <Link href="/cuenta" className="textlink">
          Ir a mi cuenta
        </Link>
      </div>
    </article>
  );
}
