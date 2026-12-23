import Link from "next/link";
import { StatusBadge } from "./status-badge";
import { ReadDisplayedActivity } from "@/features/rental/activity";
import Image from "next/image";
import { CalendarDays, Package, MessageSquare } from "lucide-react";
import { DeskForm, ConversationRefresh } from "./form";
import { QuotePayment } from "./quote-payment";
import { getTicket, day, money } from "@/features/rental/desk";
export async function Ticket({
  id,
  staff,
  history,
}: {
  id: string;
  staff: boolean;
  history?: string;
}) {
  const page = Math.max(
    1,
    Math.min(100000, Number.parseInt(history || "1", 10) || 1),
  );
  const { r, messages, messageCount, availability } = await getTicket(
    id,
    staff,
    page,
  );
  const current = r.quotes.find(
      (q) => q.status === "accepted" || q.status === "sent",
    ),
    booking = r.reservations;
  const status = booking?.status ?? r.status;
  return (
    <div className="ticket">
      <ConversationRefresh />
      {!staff && page === 1 && r.request_activity && r.request_activity.revision > r.request_activity.seen && (
        <ReadDisplayedActivity ticket={id} revision={r.request_activity.revision} />
      )}
      <Link
        className="textlink"
        href={staff ? "/admin/solicitudes" : "/cuenta"}
      >
        ← {staff ? "Solicitudes" : "Mis solicitudes"}
      </Link>
      <header className="ticket-head">
        <p className="eyebrow">Solicitud · {id.slice(0, 8)}</p>
        <h1>{r.production}</h1>
        <StatusBadge status={status} label={r.kind === "visit" && status === "closed" ? "Cita confirmada" : undefined} />
      </header>
      <div className="ticket-grid">
        <div>
          <section className="desk-section">
            <h2>
              <CalendarDays size={22} />{" "}
              {r.kind === "visit" ? "Datos de la visita" : "Fechas y entrega"}
            </h2>
            <dl className="desk-facts">
              <div>
                <dt>
                  {r.kind === "visit" ? "Día solicitado" : "Primera recogida"}
                </dt>
                <dd>{day(r.pickup)}</dd>
              </div>
              {r.kind === "visit" && r.visit_time && (
                <div><dt>Hora de la visita (Madrid)</dt><dd>{r.visit_time.slice(0, 5)}</dd></div>
              )}
              {r.kind === "rental" && (
                <>
                  <div>
                    <dt>Última devolución</dt>
                    <dd>{day(r.due)}</dd>
                  </div>
                </>
              )}
              <div>
                <dt>Cliente</dt>
                <dd>{r.customers.email}</dd>
              </div>
            </dl>
            {r.notes && <p className="desk-note">{r.notes}</p>}
          </section>
          {r.kind === "rental" && (
            <section className="desk-section">
              <h2>
                <Package size={22} /> Piezas solicitadas
              </h2>
              {r.request_items.map((i) => (
                <div className="desk-row" key={i.line_id}>
                  <div>
                    <strong className="piece-name" title={i.item_name}>{i.item_name}</strong>
                    <small>{i.item_sku}</small>
                    <small>
                      {day(i.pickup)} {i.pickup_time?.slice(0, 5)} — {day(i.due)} {i.due_time?.slice(0, 5)}
                    </small>
                    {staff && !booking && r.status !== "closed" && (
                      <small>
                        {availability.get(i.line_id) == null
                          ? "Existencias pendientes de inventariar"
                          : String(availability.get(i.line_id)) +
                            " disponibles en estas fechas"}
                      </small>
                    )}
                  </div>
                  <span>× {i.quantity}</span>
                  {staff && (
                    <Link
                      className="textlink"
                      href={"/admin/productos/" + i.product_id}
                    >
                      Ficha
                    </Link>
                  )}
                </div>
              ))}
            </section>
          )}
          {staff && r.status === "received" && (
            <section className="desk-section">
              <h2>Revisión del almacén</h2>
              <DeskForm action="review" ticket={id}>
                {r.kind === "rental" && r.request_items.filter(i => !i.pickup_time || !i.due_time).map(i => (
                  <fieldset key={i.line_id}><legend>{i.item_name} · {day(i.pickup)} — {day(i.due)}</legend>
                    <label>Hora de recogida<input type="time" required name={"pickup_time:" + i.line_id} /></label>
                    <label>Hora de devolución<input type="time" required name={"due_time:" + i.line_id} /></label>
                  </fieldset>
                ))}
                <button className="darkbutton" name="decision" value="accept">
                  {r.kind === "visit" ? "Confirmar cita" : "Aceptar solicitud"}
                </button>{" "}
                <button className="lightbutton" formNoValidate name="decision" value="reject">
                  Rechazar solicitud
                </button>
              </DeskForm>
            </section>
          )}
          {staff && r.status === "in_review" && !current && (
            <section className="desk-section">
              <h2>Preparar presupuesto</h2>
              <p>
                Indica el precio de alquiler por unidad para las fechas de cada
                pieza.
              </p>
              <DeskForm action="quote" ticket={id}>
                {r.request_items.map((i) => (
                  <label key={i.line_id}>
                    <span className="piece-name" title={i.item_name}>{i.item_sku || i.item_name}</span> · {day(i.pickup)} — {day(i.due)}{" "}
                    · Precio por unidad (€)
                    <input
                      required
                      type="number"
                      min="0"
                      step=".01"
                      name={"price:" + i.line_id}
                    />
                  </label>
                ))}
                <div className="fields">
                  <label>
                    Impuesto (%)
                    <input
                      name="tax"
                      type="number"
                      min="0"
                      max="100"
                      step=".01"
                      placeholder="0–100"
                      required
                    />
                  </label>
                </div>
                <button className="darkbutton">
                  Enviar presupuesto al cliente
                </button>
              </DeskForm>
            </section>
          )}
          {r.quotes
            .filter((q) => q.snapshot)
            .map((q) => {
              const s = q.snapshot!;
              return (
                <section className="desk-section offer" key={q.id}>
                  <p className="eyebrow">Presupuesto · {q.id.slice(0, 8)}</p>
                  <h2>{money(s.total)}</h2>
                  <StatusBadge status={q.status} />
                  <dl className="offer-lines">
                    {q.quote_items.map((i) => (
                      <div key={i.id}>
                        <dt>
                          <span className="piece-name" title={i.name}>{i.quantity} × {i.name}</span>
                          <small className="period-note">
                            {day(i.pickup ?? s.pickup)} — {day(i.due ?? s.due)}
                          </small>
                        </dt>
                        <dd>{money(i.unit_price * i.quantity)}</dd>
                      </div>
                    ))}
                    <div>
                      <dt>Subtotal alquiler</dt>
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
                  {q.issued_at && <QuotePayment />}
                  <Link className="textlink" href={"/presupuestos/" + q.id}>
                    Versión para imprimir o guardar PDF ↗
                  </Link>
                  {staff &&
                    r.status === "in_review" &&
                    ["sent", "accepted"].includes(q.status) &&
                    !q.reservations && (
                      <details>
                        <summary>Revisar condiciones</summary>
                        <p>
                          Al retirar esta versión podrás emitir un nuevo
                          presupuesto.
                        </p>
                        <DeskForm action="withdraw" ticket={id}>
                          <input type="hidden" name="offer" value={q.id} />
                          <button className="lightbutton">
                            Retirar presupuesto
                          </button>
                        </DeskForm>
                      </details>
                    )}
                </section>
              );
            })}
          {staff &&
            booking &&
            ["confirmed", "delivered", "in_progress"].includes(
              booking.status,
            ) && (
              <section className="desk-section">
                <h2>Movimiento de almacén</h2>
                <DeskForm action="booking" ticket={id}>
                  <input type="hidden" name="booking" value={booking.id} />
                  {booking.status === "confirmed" ? (
                    <>
                      <button
                        name="step"
                        value="delivered"
                        className="darkbutton"
                      >
                        Registrar entrega
                      </button>{" "}
                      <button
                        name="step"
                        value="cancelled"
                        className="lightbutton"
                      >
                        Cancelar reserva
                      </button>
                    </>
                  ) : (
                    <button name="step" value="returned" className="darkbutton">
                      Registrar devolución
                    </button>
                  )}
                </DeskForm>
              </section>
            )}
        </div>
        <section className="desk-chat">
          <h2>
            <MessageSquare size={22} /> Conversación
          </h2>
          <p>
            Mensajes entre el cliente y el equipo de almacén para esta
            solicitud.
          </p>
          <div className="message-feed" aria-label="Historial de conversación">
            {messages.length === 0 ? (
              <p className="desk-empty">Aún no hay mensajes.</p>
            ) : (
              messages.map((m) => (
                <article
                  key={m.id}
                  className={m.staff ? "msg msg-staff" : "msg"}
                >
                  <small>
                    {m.staff ? "Almacén" : "Cliente"} ·{" "}
                    {new Intl.DateTimeFormat("es-ES", {
                      dateStyle: "short",
                      timeStyle: "short",
                      timeZone: "Europe/Madrid",
                    }).format(new Date(m.created_at))}
                  </small>
                  <p>{m.body}</p>
                  {m.request_message_images && (!Array.isArray(m.request_message_images) || m.request_message_images.length > 0) && (
                    <a href={"/api/conversacion/imagen/"+m.id} target="_blank" rel="noopener noreferrer">
                      <Image src={"/api/conversacion/imagen/"+m.id} alt="Imagen adjunta" width={240} height={180}
                        unoptimized style={{objectFit:"contain",objectPosition:"left",maxWidth:"100%"}} />
                    </a>
                  )}
                </article>
              ))
            )}
          </div>
          <div className="pagination">
            {page * 50 < messageCount && (
              <Link href={"?mensajes=" + (page + 1)}>Mensajes anteriores</Link>
            )}
            {page > 1 && (
              <Link href={"?mensajes=" + (page - 1)}>
                Mensajes más recientes
              </Link>
            )}
          </div>
          <DeskForm action="message" ticket={id}>
            <label>
              Tu mensaje
              <textarea name="message" maxLength={3000} rows={3} />
            </label>
            <label>Adjuntar imagen<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" /></label>
            <button className="darkbutton">Enviar mensaje</button>
          </DeskForm>
        </section>
      </div>
    </div>
  );
}
