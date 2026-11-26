"use client";
import { useState } from "react";
import { Plus, Check, ShoppingBag } from "lucide-react";
import { useCart, type Line } from "@/features/cart/store";
type Item = Omit<Line, "quantity">;
export function PlusButton({ product }: { product: Item }) {
  const { add, ready } = useCart();
  const [added, set] = useState(false);
  return (
    <button
      disabled={!ready}
      className="quickadd"
      aria-label={"Añadir " + product.name + " a mi selección"}
      onClick={() => {
        add({ ...product, quantity: 1 });
        set(true);
        setTimeout(() => set(false), 1600);
      }}
    >
      {added ? <Check size={17} /> : <Plus size={17} />}
    </button>
  );
}
export function SelectProduct({ product }: { product: Item }) {
  const { add, cart, ready } = useCart();
  const [notice, setNotice] = useState("");
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        const v = new FormData(e.currentTarget);
        const pickup = String(v.get("pickup") || ""),
          due = String(v.get("due") || "");
        if ((pickup || due) && (!pickup || !due || due < pickup)) {
          setNotice("Indica un intervalo de fechas válido.");
          return;
        }
        add(
          { ...product, quantity: Number(v.get("quantity")) },
          { pickup, due },
        );
        setNotice("Pieza añadida a tu selección.");
      }}
    >
      <div className="fields">
        <label>
          Unidades
          <input
            type="number"
            name="quantity"
            min="1"
            max="9999"
            defaultValue="1"
            required
          />
        </label>
        <label>
          Recogida
          <input type="date" name="pickup" defaultValue={cart.pickup} />
        </label>
        <label>
          Devolución
          <input type="date" name="due" defaultValue={cart.due} />
        </label>
      </div>
      <button disabled={!ready} className="darkbutton">
        <ShoppingBag size={16} /> Añadir a mi selección
      </button>
      <small aria-live="polite">
        {notice || "Disponibilidad pendiente de confirmación."}
      </small>
    </form>
  );
}
