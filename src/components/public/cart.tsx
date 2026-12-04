"use client";
import Image from "next/image";
import Link from "next/link";
import { Trash2, ArrowRight } from "lucide-react";
import { useRef, useState } from "react";
import { track } from "@/features/measurement/browser";
import { useRouter } from "next/navigation";
import { useCart } from "@/features/cart/store";
import { todayInMadrid } from "@/features/catalog/availability";
import { submit } from "@/app/(public)/seleccion/actions";
export function Cart({
  connected,
  projects,
  email,
}: {
  connected: boolean;
  projects: string[];
  email: string | null;
}) {
  const { cart, ready, change, clear } = useCart();
  const router = useRouter();
  const [message, set] = useState(""),
    [busy, wait] = useState(false);
  const started = useRef(false);
  const completed = useRef("");
  function begin() {
    if (started.current) return;
    started.current = true;
    track({ name: "begin_checkout" });
  }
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
    <div className="cartgrid" onFocusCapture={e => { if (e.target.matches("input,textarea,select")) begin(); }}
      onInvalidCapture={e => {
        if (e.target === e.currentTarget.querySelector("input:invalid,textarea:invalid,select:invalid")) {
          begin(); track({ name: "request_error", reason: "validation" });
        }
      }}>
      <div>
        {cart.items.map((i) => (
          <section key={i.key} className="selection-line" aria-label={i.name}>
            <div className="cartrow">
              {i.image ? (
                <Image
                  unoptimized
                  src={i.image}
                  width={74}
                  height={74}
                  alt=""
                />
              ) : (
                <span />
              )}
              <Link className="piece-name" title={i.name} href={"/catalogo/" + i.slug}>{i.name}</Link>
              <input
                aria-label={"Cantidad de " + i.name}
                type="number"
                min={1}
                max={9999}
                value={i.quantity}
                onChange={(e) =>
                  change({
                    items: cart.items.map((l) =>
                      l.key === i.key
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
                onClick={() => {
                  change({ items: cart.items.filter((l) => l.key !== i.key) });
                  track({ name: "remove_from_cart", product: i.id, quantity: i.quantity });
                }}
              >
                <Trash2 size={17} />
              </button>
            </div>
            <div className="line-dates">
              {(["pickup", "due"] as const).map((field) => (
                <label key={field}>
                  {field === "pickup" ? "Recogida" : "Devolución"}
                  <input
                    type="date"
                    form="rental-checkout"
                    required
                    min={
                      field === "due" && i.pickup ? i.pickup : todayInMadrid()
                    }
                    value={i[field]}
                    onChange={(e) =>
                      change({
                        items: cart.items.map((l) =>
                          l.key === i.key
                            ? { ...l, [field]: e.target.value }
                            : l,
                        ),
                      })
                    }
                  />
                </label>
              ))}
            </div>
          </section>
        ))}
      </div>
      <form
        id="rental-checkout"
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          begin();
          wait(true);
          try {
            const result = await submit(cart);
            if (result.id) {
              if (completed.current !== result.id) {
                completed.current = result.id;
                track({ name: "generate_lead" });
              }
              clear();
              set("Solicitud recibida. Referencia " + result.id);
              router.push("/cuenta/solicitudes/" + result.id);
            } else {
              track({ name: "request_error", reason: "submission" });
              set(result.error || "No se pudo enviar.");
            }
          } catch {
            track({ name: "request_error", reason: "connection" });
            set("Error de conexión. Tu selección está guardada.");
          } finally {
            wait(false);
          }
        }}
      >
        <h2>Tu proyecto</h2>
        <label>
          Nombre del proyecto
          <input
            list="project-references"
            placeholder="Ej. Rodaje en Utrera"
            value={cart.production}
            onChange={(e) => change({ production: e.target.value })}
            maxLength={240}
            required
          />
        </label>
        <datalist id="project-references">
          {projects.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <p className="hint">
          Usa el mismo nombre para reunir los alquileres de tu proyecto.
        </p>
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
            Inicia el almacén con iniciar.cmd para enviar la solicitud. Tu
            selección está guardada.
          </p>
        ) : email ? (
          <>
            <small>Correo verificado · {email}</small>
            <button className="darkbutton" disabled={busy}>
              Enviar solicitud
            </button>
          </>
        ) : (
          <>
            <Link className="darkbutton" href="/acceso?alta=1&next=seleccion">
              Crear cuenta para enviar
            </Link>
            <Link className="textlink" href="/acceso?next=seleccion">
              Ya tengo cuenta · iniciar sesión
            </Link>
          </>
        )}
        <p aria-live="polite">{message}</p>
      </form>
    </div>
  );
}
