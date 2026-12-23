"use client";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Plus, ShoppingBag, X } from "lucide-react";
import { useCart, type Line } from "@/features/cart/store";
import { todayInMadrid } from "@/features/catalog/availability";
import {
  AvailabilityCalendar,
  availabilityUrl,
  readAvailability,
} from "./availability-calendar";
import styles from "./availability.module.css";

type Item = Omit<Line, "quantity">;
type Dates = { pickup: string; due: string };
export function PlusButton({
  product,
  dates,
}: {
  product: Item;
  dates?: Dates;
}) {
  const { ready } = useCart();
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);
  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), 2000);
    return () => window.clearTimeout(timer);
  }, [added]);
  return (
    <>
      <button
        disabled={!ready}
        className="quickadd"
        aria-haspopup="dialog"
        aria-label={"Añadir " + product.name + " a mi selección"}
        onClick={() => setOpen(true)}
      >
        {added ? <Check size={17} /> : <Plus size={17} />}
      </button>
      {open &&
        createPortal(
          <dialog
            ref={dialog}
            className={styles.dialog}
            aria-labelledby={title}
            onClose={() => setOpen(false)}
            onClick={(e) => {
              if (e.target === e.currentTarget) dialog.current?.close();
            }}
          >
            <div className={styles.dialogInner}>
              <div className={styles.dialogTitle}>
                <p className="piece-name" title={product.name} id={title}>{product.name}</p>
                <button
                  type="button"
                  aria-label="Cerrar calendario"
                  onClick={() => dialog.current?.close()}
                >
                  <X size={19} />
                </button>
              </div>
              <SelectProduct
                product={product}
                dates={dates}
                onAdded={() => {
                  setAdded(true);
                  dialog.current?.close();
                }}
              />
            </div>
          </dialog>,
          document.body,
        )}
    </>
  );
}
export function SelectProduct({
  product,
  onAdded,
  dates,
}: {
  product: Item;
  onAdded?: () => void;
  dates?: Dates;
}) {
  const { ready } = useCart();
  if (!ready)
    return (
      <p className={styles.hint} aria-busy="true">
        Cargando calendario…
      </p>
    );
  return (
    <SelectionForm
      key={[product.id, dates?.pickup, dates?.due].join("/")}
      product={product}
      initialPickup={dates?.pickup || ""}
      initialDue={dates?.due || ""}
      onAdded={onAdded}
    />
  );
}
function SelectionForm({
  product,
  initialPickup,
  initialDue,
  onAdded,
}: {
  product: Item;
  initialPickup: string;
  initialDue: string;
  onAdded?: () => void;
}) {
  const { add, cart } = useCart();
  const [quantity, setQuantity] = useState("1");
  const [dates, setDates] = useState({
    pickup: initialPickup,
    due: initialDue,
  });
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const refresh = () => setRevision((n) => n + 1);
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);
  const title = useId();
  const existing = cart.items
    .filter(
      (i) =>
        i.id === product.id && i.pickup === dates.pickup && i.due === dates.due,
    )
    .reduce((n, line) => n + line.quantity, 0);
  const total =
    quantity && Number(quantity) > 0 ? existing + Number(quantity) : 0;
  const today = todayInMadrid();
  return (
    <form
      className={styles.panel}
      data-piece={onAdded ? undefined : ""}
      aria-labelledby={title}
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const { pickup, due } = dates;
        if (
          (pickup || due) &&
          (!pickup || !due || pickup < today || due < pickup)
        ) {
          setNotice("Indica una recogida y una devolución válidas.");
          return;
        }
        if (!Number.isInteger(total) || total < 1 || total > 9999) {
          setNotice("Revisa el número total de unidades de esta pieza.");
          return;
        }
        if (!existing && cart.items.length >= 200) {
          setNotice("La selección admite hasta 200 líneas.");
          return;
        }
        setBusy(true);
        try {
          if (pickup) {
            const [range] = await readAvailability(
              availabilityUrl(product.slug, total, pickup, due, "range"),
            );
            if (range?.state === "unavailable") {
              setRevision((n) => n + 1);
              setNotice("No hay suficientes unidades para esas fechas.");
              return;
            }
            if (!range) throw new Error();
          }
          add({ ...product, quantity: Number(quantity) }, dates);
          setNotice("Pieza añadida a tu selección.");
          onAdded?.();
        } catch {
          setNotice(
            "No se han podido comprobar las fechas. Vuelve a intentarlo.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className={styles.heading}>
        <h2 id={title} hidden={!onAdded}>Disponibilidad</h2>
        <label className={styles.units}>
          Unidades
          <input
            type="number"
            min="1"
            max="9999"
            required
            value={quantity}
            disabled={busy}
            onChange={(e) => {
              setQuantity(e.target.value);
              setNotice("");
            }}
          />
        </label>
      </div>
      {existing > 0 && (
        <p className={styles.existing}>
          Ya tienes {existing} {existing === 1 ? "unidad" : "unidades"} de esta
          pieza para estas fechas. El calendario cuenta también las que vas a
          añadir.
        </p>
      )}
      <AvailabilityCalendar
        slug={product.slug}
        units={total}
        revision={revision}
        onRefresh={() => setRevision((n) => n + 1)}
        today={today}
        {...dates}
        disabled={busy}
        onDates={(pickup, due) => {
          setDates({ pickup, due });
          setNotice("");
        }}
      />
      <div className={styles.bottom}>
        <button disabled={busy} className="darkbutton">
          <ShoppingBag size={16} />
          {busy ? "Comprobando…" : "Añadir a mi selección"}
        </button>
        <span role="status">{notice}</span>
      </div>
    </form>
  );
}
