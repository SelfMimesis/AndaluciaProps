"use client";
import { useActionState } from "react";
import { authenticate } from "@/app/(public)/acceso/actions";
export function SignIn({ staff }: { staff: boolean }) {
  const [message, action, busy] = useActionState(authenticate, "");
  return (
    <form className="stack" action={action}>
      <input type="hidden" name="panel" value={staff ? "1" : ""} />
      <label>
        Correo electrónico
        <input name="email" type="email" autoComplete="email" required />
      </label>
      {staff ? (
        <>
          <label>
            Contraseña
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button
            className="darkbutton"
            name="mode"
            value="password"
            disabled={busy}
          >
            Acceder al panel
          </button>
        </>
      ) : (
        <>
          <button
            className="lightbutton"
            disabled={busy}
            name="mode"
            value="otp"
          >
            Recibir código por correo
          </button>
          <label>
            Código recibido
            <input
              name="token"
              autoComplete="one-time-code"
              inputMode="numeric"
              maxLength={12}
            />
          </label>
          <button
            className="darkbutton"
            disabled={busy}
            name="mode"
            value="verify"
          >
            Verificar correo
          </button>
        </>
      )}
      <p role="status">{message}</p>
    </form>
  );
}
