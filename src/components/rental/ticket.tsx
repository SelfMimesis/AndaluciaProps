import Link from "next/link";
import { CalendarDays, Package, MessageSquare } from "lucide-react";
import { DeskForm, ConversationRefresh } from "./form";
import { getTicket, labels, day, money, today } from "@/features/rental/desk";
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
      (q) =>
        q.status === "accepted" ||
        (q.status === "sent" && q.valid_until && q.valid_until >= today()),
    ),
    booking = current?.reservations;
  const status = booking?.status ?? r.status;
  return (
    <div className="ticket">
      <ConversationRefresh />
      <Link
        className="textlink"
        href={staff ? "/admin/solicitudes" : "/cuenta"}
      >
        ← {staff ? "Solicitudes" : "Mis solicitudes"}
      </Link>
      <header className="ticket-head">
        <p className="eyebrow">Solicitud · {id.slice(0, 8)}</p>
        <h1>{r.production}</h1>
        <span className="desk-badge">
          {r.kind === "visit" && status === "closed"
            ? "Cita confirmada"
            : labels[status]}
        </span>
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
              {r.kind === "rental" && (
                <>
                  <div>
                    <dt>Última devolución</dt>
                    <dd>{day(r.due)}</dd>
                  </div>
                  <div>
                    <dt>Entrega</dt>
                    <dd>
                      {r.transport
                        ? "Transporte solicitado"
                        : "Recogida en almacén"}
                    </dd>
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
                    <strong>{i.item_name}</strong>
                    <small>{i.item_sku}</small>
                    <small>
                      {day(i.pickup)} — {day(i.due)}
                    </small>
                    {staff && r.status !== "closed" && (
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
              {r.requested_coupon && (
                <p>
                  Código solicitado · <b>{r.requested_coupon}</b>
                </p>
              )}
            </section>
          )}
          {staff && r.status === "received" && (
            <section className="desk-section">
              <h2>Revisión del almacén</h2>
              <DeskForm action="review" ticket={id}>
                <button className="darkbutton" name="decision" value="accept">
                  {r.kind === "visit" ? "Confirmar cita" : "Aceptar solicitud"}
                </button>{" "}
                <button className="lightbutton" name="decision" value="reject">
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
                    {i.item_sku || i.item_name} · {day(i.pickup)} — {day(i.due)}{" "}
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
                    Transporte (€)
                    <input
                      name="transport"
                      type="number"
                      min="0"
                      step=".01"
                      defaultValue="0"
                      required
                    />
                  </label>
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
                <label>
                  Cupón aplicable
                  <input
                    name="code"
                    maxLength={40}
                    defaultValue={r.requested_coupon || ""}
                  />
                </label>
                <label>
                  Válido hasta
                  <input name="until" type="date" min={today()} required />
                </label>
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
              const expired = q.status === "sent" && q.valid_until! < today();
              return (
                <section className="desk-section offer" key={q.id}>
                  <p className="eyebrow">Presupuesto · {q.id.slice(0, 8)}</p>
                  <h2>{money(s.total)}</h2>
                  <p>
                    {expired ? "Caducado" : labels[q.status]} · Válido hasta{" "}
                    {q.valid_until && day(q.valid_until)}
                  </p>
                  <dl className="offer-lines">
                    {q.quote_items.map((i) => (
                      <div key={i.id}>
                        <dt>
                          {i.quantity} × {i.name}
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
                  <Link className="textlink" href={"/presupuestos/" + q.id}>
                    Versión para imprimir o guardar PDF ↗
                  </Link>
                  {!staff && q.status === "sent" && !expired && (
                    <DeskForm action="reply" ticket={id}>
                      <input type="hidden" name="offer" value={q.id} />
                      <button className="darkbutton" name="accept" value="yes">
                        Aceptar presupuesto
                      </button>{" "}
                      <button className="lightbutton" name="accept" value="no">
                        Rechazar presupuesto
                      </button>
                    </DeskForm>
                  )}
                  {staff &&
                    r.status === "in_review" &&
                    ["sent", "accepted"].includes(q.status) &&
                    !q.reservations && (
                      <details>
                        <summary>Revisar condiciones</summary>
                        <p>
                          Al retirar esta versión podrás emitir un nuevo
                          presupuesto que el cliente tendrá que aceptar.
                        </p>
                        <DeskForm action="withdraw" ticket={id}>
                          <input type="hidden" name="offer" value={q.id} />
                          <button className="lightbutton">
                            Retirar presupuesto
                          </button>
                        </DeskForm>
                      </details>
                    )}
                  {staff && q.status === "accepted" && !q.reservations && (
                    <DeskForm action="book" ticket={id}>
                      <button className="darkbutton">
                        Confirmar reserva y comprobar stock
                      </button>
                    </DeskForm>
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
              <textarea required name="message" maxLength={3000} rows={3} />
            </label>
            <button className="darkbutton">Enviar mensaje</button>
          </DeskForm>
        </section>
      </div>
    </div>
  );
}
