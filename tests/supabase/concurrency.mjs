// Run against an explicitly selected local Supabase test instance.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
if (
  !url ||
  !["127.0.0.1", "localhost", "[::1]"].includes(new URL(url).hostname)
)
  throw Error("Se requiere una instancia Supabase local de pruebas.");
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  token = process.env.TEST_STAFF_ACCESS_TOKEN;
if (!key || !token)
  throw Error("Configura la clave pública y un token de empleado de pruebas.");
const client = () =>
  createClient(url, key, {
    global: { headers: { Authorization: "Bearer " + token } },
    auth: { persistSession: false },
  });
const db = client();
const id = randomUUID();
const { error } = await db.rpc("save_product", {
  payload: {
    id: null,
    name: "TEST concurrencia " + id,
    slug: "test-" + id,
    sku: null,
    description: "Prueba de integración local",
    status: "draft",
    quantity: 1,
    categories: [],
    attributes: {},
    images: [],
    tags: [],
  },
});
if (error) throw error;
const { data: product, error: lookup } = await db
  .from("products")
  .select("id")
  .eq("slug", "test-" + id)
  .single();
if (lookup) throw lookup;
const day = "2040-01-02";
const reserve = () =>
  client().rpc("confirm_reservation", {
    first_day: day,
    last_day: day,
    items: [{ product_id: product.id, quantity: 1 }],
    origin: "prueba automatizada",
  });
const results = await Promise.all([reserve(), reserve()]);
assert.equal(results.filter((r) => !r.error).length, 1);
assert.equal(
  results.filter((r) => r.error?.message.includes("Existencias insuficientes"))
    .length,
  1,
);
console.log(
  "Dos sesiones concurrentes: una confirmación y un rechazo. Pieza de prueba:",
  product.id,
);
