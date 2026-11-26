"use client";
import Image from "next/image";
import Link from "next/link";
import { Trash2, ArrowRight } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/features/cart/store";
import { submit } from "@/app/(public)/seleccion/actions";
export function Cart({
  connected,
  email,
}: {
  connected: boolean;
  email: string | null;
}) {
  const { cart, ready, change, clear } = useCart();
  const [message, set] = useState(""),
    [busy, wait] = useState(false);
  if (!ready) return <p>Cargando selección…</p>;
  if (!cart.items.length)
    return (
      <div className="empty">
        <p role="status">{message || "Tu selección está vacía."}</p>
        <Link className="textlink" href="/catalogo">
          Explorar el catálogo <ArrowRight size={15} />
        </Link>
      </div>
    );
  return (
    <div className="cartgrid">
      <div>
        {cart.items.map((i) => (
          <div className="cartrow" key={i.id}>
            {i.image ? (
              <Image
                unoptimized={i.image.startsWith("/media/")}
                src={i.image}
                width={74}
                height={74}
                alt=""
              />
            ) : (
              <span />
            )}
            <Link href={"/catalogo/" + i.slug}>{i.name}</Link>
            <input
              aria-label={"Cantidad de " + i.name}
              type="number"
              min={1}
              max={9999}
              value={i.quantity}
              onChange={(e) =>
                change({
                  items: cart.items.map((l) =>
                    l.id === i.id
                      ? {
                          ...l,
                          quantity: Math.max(
                            1,
                            Math.min(9999, Number(e.target.value) || 1),
                          ),
                        }
                      : l,
                  ),
                })
              }
            />
            <button
              aria-label={"Eliminar " + i.name}
              onClick={() =>
                change({ items: cart.items.filter((l) => l.id !== i.id) })
              }
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}
      </div>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          wait(true);
          try {
            const result = await submit(cart);
            if (result.id) {
              clear();
              set("Solicitud recibida. Referencia " + result.id);
            } else set(result.error || "No se pudo enviar.");
          } catch {
            set("Error de conexión. Tu selección está guardada.");
          } finally {
            wait(false);
          }
        }}
      >
        <h2>Tu producción</h2>
        <label>
          Nombre de la producción
          <input
            value={cart.production}
            onChange={(e) => change({ production: e.target.value })}
            maxLength={240}
            required
          />
        </label>
        <div className="fields">
          <label>
            Recogida
            <input
              type="date"
              value={cart.pickup}
              onChange={(e) => change({ pickup: e.target.value })}
              required
            />
          </label>
          <label>
            Devolución
            <input
              type="date"
              min={cart.pickup}
              value={cart.due}
              onChange={(e) => change({ due: e.target.value })}
              required
            />
          </label>
        </div>
        <label>
          Entrega
          <select
            value={cart.transport ? "transport" : "pickup"}
            onChange={(e) =>
              change({ transport: e.target.value === "transport" })
            }
          >
            <option value="pickup">Recogida en almacén</option>
            <option value="transport">Solicitar transporte</option>
          </select>
        </label>
        <label>
          Observaciones
          <textarea
            maxLength={3000}
            value={cart.notes}
            onChange={(e) => change({ notes: e.target.value })}
          />
        </label>
        <p className="hint">
          El equipo confirmará la disponibilidad al revisar tu solicitud.
        </p>
        {!connected ? (
          <p className="notice">
            Puedes preparar tu selección aquí. Para consultar el presupuesto de
            esta muestra, escribe a{" "}
            <a className="underline" href="mailto:info@andaluciaprops.es">
              info@andaluciaprops.es
            </a>
            .
          </p>
        ) : email ? (
          <>
            <small>Correo verificado · {email}</small>
            <button className="darkbutton" disabled={busy}>
              Enviar solicitud
            </button>
          </>
        ) : (
          <Link className="darkbutton" href="/acceso">
            Verificar correo para enviar
          </Link>
        )}
        <p aria-live="polite">{message}</p>
      </form>
    </div>
  );
}
