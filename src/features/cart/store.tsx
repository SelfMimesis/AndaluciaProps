"use client";
import {
  createContext,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { z } from "zod";
const line = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  image: z.string().nullable(),
  quantity: z.number().int().min(1).max(9999),
});
export type Line = z.infer<typeof line>;
const selection = z.object({
  items: z.array(line).max(200),
  pickup: z.string(),
  due: z.string(),
  notes: z.string(),
  production: z.string(),
  transport: z.boolean(),
  submission: z.string(),
});
type Cart = z.infer<typeof selection>;
const initial: Cart = {
  items: [],
  pickup: "",
  due: "",
  notes: "",
  production: "",
  transport: false,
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
    set((c) => ({
      ...c,
      ...(dates?.pickup ? dates : {}),
      submission: crypto.randomUUID(),
      items: c.items.some((i) => i.id === item.id)
        ? c.items.map((i) =>
            i.id === item.id
              ? { ...i, quantity: Math.min(9999, i.quantity + item.quantity) }
              : i,
          )
        : [...c.items, item].slice(0, 200),
    }));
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
