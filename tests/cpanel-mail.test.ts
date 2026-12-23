import { it, expect } from "vitest";
import { activityRecipients, adminMailbox } from "../scripts/mail-policy.mjs";
import { mailArgs, processBatch } from "../scripts/cpanel/avisos.mjs";
const customer = "cliente@example.invalid";
it("no acepta destinos en las cabeceras ni en el contenido", () => {
  const { args, input } = mailArgs(
    { subject: "Aviso\r\nBcc: " + customer, text: "Prueba", to: customer },
    "x",
  );
  expect(args).toEqual([
    "-i",
    "-f",
    "noreply@andaluciaprops.es",
    adminMailbox,
  ]);
  expect(input).not.toContain(customer);
  expect(input).not.toMatch(/^Bcc:/im);
  expect(() => mailArgs({ subject: "A", text: "B" }, "id", customer)).toThrow();
});
it("solo admite contactos autorizados por tipo en una fase futura", () => {
  const opt = [{ address: customer, recogida: true }];
  expect(activityRecipients("recogida", customer)).toEqual([adminMailbox]);
  expect(activityRecipients("recogida", customer, opt)).toEqual([
    adminMailbox,
    customer,
  ]);
  expect(activityRecipients("entrega", customer, opt)).toEqual([adminMailbox]);
  expect(
    activityRecipients("recogida", customer + "\nBcc:a@b.test", opt),
  ).toEqual([adminMailbox]);
});
it("entrega al administrador, omite cancelaciones y no confirma fallos", async () => {
  const messages: string[] = [];
  const calls: string[] = [];
  const data = {
    id: "e1",
    version: 1,
    email: customer,
    kind: "evento",
    title: "Ensayo",
    starts_at: "2030-01-02T10:00:00Z",
    ends_at: "2030-01-02T11:00:00Z",
  };
  const id = "00000000-0000-4000-8000-000000000001";
  const rpc = async (op: string, args?: { ref?: string }) => {
    calls.push(op);
    if (op === "solicitudes")
      return [
        {
          id,
          claim_id: id,
          recipient: "customer",
          rental_requests: {
            id,
            production: "QA",
            customers: { email: customer },
            request_items: [],
          },
        },
      ];
    if (op === "eventos") return [data, { ...data, id: "cancelado" }];
    if (op === "movimientos")
      return [
        {
          source_id: id,
          kind: "pickup",
          title: "Recogida",
          event_day: "2030-01-02",
          claim: id,
        },
      ];
    return args?.ref !== "cancelado";
  };
  const result = await processBatch(
    rpc,
    async (
      key: string,
      msg: { subject: string; text: string },
      to?: string[],
    ) => {
      expect(to).toBeUndefined();
      expect(mailArgs(msg, key).args.at(-1)).toBe(adminMailbox);
      if (key.startsWith("agenda")) throw Error("Prueba");
      messages.push(key);
    },
  );
  expect(messages).toHaveLength(2);
  expect(result).toEqual({ sent: 2, failed: 1 });
  expect(calls).toContain("solicitud_ok");
  expect(calls).not.toContain("movimiento_ok");
});
