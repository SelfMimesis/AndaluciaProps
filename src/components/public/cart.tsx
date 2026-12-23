"use client";
import { AppointmentPicker } from "./appointment-picker";
import { ProjectName } from "./project-name";
import Image from "next/image";
import Link from "next/link";
import { Trash2, ArrowRight, Copy } from "lucide-react";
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
  const [copyTimes, setCopyTimes] = useState(true);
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
        <p className="hint">Hora de Madrid</p>
        {cart.items.map((i, index) => (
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
              {(["pickup", "pickup_time", "due", "due_time"] as const).map(field => (
                <AppointmentPicker key={field}
                  label={{pickup:"Recogida", pickup_time:"Hora de recogida", due:"Devolución", due_time:"Hora de devolución"}[field]}
                  type={field.endsWith("_time") ? "time" : "date"}
                  min={field === "pickup" ? todayInMadrid() : field === "due" ? i.pickup || todayInMadrid() : undefined}
                  value={i[field] ?? ""}
                  onChange={value => change({items: cart.items.map(l => l.key === i.key ? {...l, [field]:value} : l)})}
                />
              ))}
            </div>
            {index === 0 && cart.items.length > 1 && (
              <div className="shared-dates" role="group" aria-labelledby="shared-dates-title">
                <h3 id="shared-dates-title">Aplicar a todas las piezas</h3>
                <label className="shared-dates-hours">
                  <input type="checkbox" checked={copyTimes} onChange={e => setCopyTimes(e.target.checked)} />
                  <span>Copiar también las horas</span>
                </label>
                <div className="shared-dates-actions">
                  {(["pickup", "due"] as const).map(field => {
                    const clock = field === "pickup" ? "pickup_time" : "due_time";
                    return (
                      <button type="button" key={field} disabled={!i[field]}
                        onClick={() => change({items: cart.items.map(line => ({
                          ...line, [field]: i[field], ...(copyTimes && i[clock] ? {[clock]: i[clock]} : {}),
                        }))})}>
                        <Copy size={15} aria-hidden="true" />
                        {field === "pickup" ? "Aplicar la fecha de recogida a todas las piezas" : "Aplicar la fecha de devolución a todas las piezas"}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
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
            if (cart.items.some(i => i.pickup === i.due && (i.due_time ?? "") <= (i.pickup_time ?? ""))) {
              set("La devolución debe ser posterior a la recogida.");
              return;
            }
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
        <ProjectName projects={projects} value={cart.production} onChange={production => change({ production })} />
        <p className="project-group-note" id="project-group-note">
          Si varias personas trabajáis en el mismo proyecto, usad el mismo nombre. El almacén agrupará vuestras peticiones y cada cuenta verá solo las suyas.
        </p>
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
