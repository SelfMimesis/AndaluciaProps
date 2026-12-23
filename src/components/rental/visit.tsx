"use client";
import { useActionState, useRef, startTransition } from "react";
import { visitAction } from "@/features/rental/actions";
export function VisitForm({ min }: { min: string }) {
  const [message, send, busy] = useActionState(visitAction, ""),
    key = useRef("");
  return (
    <form
      className="stack"
      style={{ maxWidth: 560, marginBlock: 24 }}
      onSubmit={(e) => {
        e.preventDefault();
        key.current ||= crypto.randomUUID();
        const f = new FormData(e.currentTarget);
        f.set("submission", key.current);
        startTransition(() => send(f));
      }}
    >
      <label>
        Día de la visita
        <input type="date" name="day" min={min} required />
      </label>
      <label>
        Hora de la visita (Madrid)
        <input type="time" name="time" required />
      </label>
      <label>
        ¿Qué te gustaría consultar?
        <textarea name="details" maxLength={3000} required rows={4} />
      </label>
      <button className="darkbutton" disabled={busy}>
        Enviar solicitud de cita
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
