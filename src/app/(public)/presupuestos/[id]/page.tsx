import Image from "next/image";
import signature from "../../../../../presentacion/Instagram/firma-verde.svg";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { clientSession, day, money, labels } from "@/features/rental/desk";
import { PrintOffer } from "@/components/rental/form";
import { QuotePayment } from "@/components/rental/quote-payment";
import { StatusBadge } from "@/components/rental/status-badge";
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
      "id,request_id,status,snapshot,issued_at,quote_items(id,pickup,due,name,quantity,sku,unit_price)",
    )
    .eq("id", id)
    .not("issued_at", "is", null)
    .maybeSingle();
  if (error) throw Error("No se pudo leer el presupuesto.");
  if (!q?.snapshot) notFound();
  const s = q.snapshot;
  return (
    <article className="quote-sheet">
      <Image className="quote-signature" src={signature} alt="Andalucía Props" unoptimized />
      <p className="quote-reference">Referencia <bdi translate="no">{q.id}</bdi></p>
      <h1>Presupuesto de alquiler</h1>
      <dl className="quote-facts">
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
          <dt>Estado</dt>
          <dd>{q.status === "accepted" ? <StatusBadge status={q.status} /> : labels[q.status]}</dd>
        </div>
      </dl>
      <h2><span>Proyecto</span> <bdi translate="no">{s.production}</bdi></h2>
      <table className="quote-items">
        <thead><tr><th scope="col">Pieza</th><th scope="col">Unidades</th><th scope="col">Precio unitario</th><th scope="col">Importe</th></tr></thead>
        <tbody>
          {q.quote_items.map((l: { id: string; name: string; quantity: number; unit_price: number; pickup: string | null; due: string | null }) => (
            <tr key={l.id}>
              <td>{l.name}<small className="period-note">{day(l.pickup ?? s.pickup)} — {day(l.due ?? s.due)}</small></td>
              <td>{l.quantity}</td><td>{money(l.unit_price)}</td><td>{money(l.quantity * l.unit_price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="quote-totals">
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
        {s.transport > 0 && <div>
          <dt>Transporte</dt>
          <dd>{money(s.transport)}</dd>
        </div>}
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
