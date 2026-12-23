"use client";
import {
  createContext,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { z } from "zod";
import { track } from "@/features/measurement/browser";
const line = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  image: z.string().nullable(),
  quantity: z.number().int().min(1).max(9999),
});
export type Line = z.infer<typeof line>;
const datedLine = line.extend({
  key: z.string().optional(),
  pickup_time: z.string().optional(),
  due_time: z.string().optional(),
  pickup: z.string().optional(),
  due: z.string().optional(),
});
const selection = z
  .object({
    items: z.array(datedLine).max(200),
    pickup: z.string().optional(),
    due: z.string().optional(),
    notes: z.string(),
    production: z.string(),
    submission: z.string(),
  })
  .transform(({ pickup, due, items, ...details }) => ({
    ...details,
    items: items.map((item) => ({
      ...item,
      key: item.key ?? item.id,
      pickup: item.pickup ?? pickup ?? "",
      due: item.due ?? due ?? "",
    })),
  }));
type Cart = z.infer<typeof selection>;
const initial: Cart = {
  items: [],
  notes: "",
  production: "",
  submission: "",
};
const CartContext = createContext<{
  cart: Cart;
  ready: boolean;
  change: (patch: Partial<Cart>) => void;
  add: (item: Line, dates?: { pickup: string; due: string }) => void;
  clear: () => void;
} | null>(null);
const key = "andalucia-selection";
let lastValue: string | null | undefined;
let cachedCart = initial;
function snapshot() {
  let raw: string | null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return cachedCart;
  }
  if (raw !== lastValue) {
    lastValue = raw;
    try {
      const parsed = selection.safeParse(JSON.parse(raw || "null"));
      cachedCart = parsed.success
        ? parsed.data
        : { ...initial, submission: crypto.randomUUID() };
    } catch {
      cachedCart = { ...initial, submission: crypto.randomUUID() };
    }
  }
  return cachedCart;
}
function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("selection-change", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("selection-change", listener);
  };
}
function set(update: Cart | ((prev: Cart) => Cart)) {
  cachedCart = typeof update === "function" ? update(snapshot()) : update;
  try {
    lastValue = JSON.stringify(cachedCart);
    localStorage.setItem(key, lastValue);
  } catch {}
  window.dispatchEvent(new Event("selection-change"));
}
export function CartProvider({ children }: { children: ReactNode }) {
  const cart = useSyncExternalStore(subscribe, snapshot, () => initial);
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const change = (patch: Partial<Cart>) =>
    set((c) => ({ ...c, ...patch, submission: crypto.randomUUID() }));
  const add = (item: Line, dates?: { pickup: string; due: string }) =>
    set((c) => {
      const period = dates ?? { pickup: "", due: "" };
      const match = c.items.find(
        (i) =>
          i.id === item.id &&
          i.pickup === period.pickup &&
          i.due === period.due,
      );
      const items = match
        ? c.items.map((i) =>
            i.key === match.key
              ? { ...i, quantity: Math.min(9999, i.quantity + item.quantity) }
              : i,
          )
        : [...c.items, { ...item, ...period, key: crypto.randomUUID() }];
      const added = match ? Math.min(item.quantity, 9999 - match.quantity) : item.quantity;
      if (added > 0) track({ name: "add_to_cart", product: item.id, quantity: added });
      return { ...c, items, submission: crypto.randomUUID() };
    });
  return (
    <CartContext.Provider
      value={{
        cart,
        ready,
        change,
        add,
        clear: () => set({ ...initial, submission: crypto.randomUUID() }),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
export function useCart() {
  const c = useContext(CartContext);
  if (!c) throw Error("Falta el proveedor de selección");
  return c;
}
