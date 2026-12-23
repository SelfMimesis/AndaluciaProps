"use client";

import { useActionState } from "react";
import Image from "next/image";
import { verifyFactor, type FactorState } from "./actions";

export function FactorForm({ enrolled }: { enrolled: boolean }) {
  const [state, action, busy] = useActionState(verifyFactor, {} as FactorState);
  return (
    <form className="stack" action={action}>
      {state.qr && (
        <div>
          <p>Escanea el código QR con tu aplicación de autenticación.</p>
          <Image unoptimized src={state.qr} alt="QR" width={240} height={240}
            style={{ display: "block", maxWidth: "100%", height: "auto", padding: 12, background: "white" }} />
        </div>
      )}
      {state.secret && (
        <label>
          Clave para tu aplicación de autenticación
          <input readOnly value={state.secret} autoComplete="off" />
        </label>
      )}
      {enrolled || state.factor ? (
        <>
          <input type="hidden" name="factor" value={state.factor || ""} />
          <label>
            Código del autenticador
            <input
              name="code"
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
            />
          </label>
          <button className="darkbutton" disabled={busy}>
            Verificar y entrar
          </button>
        </>
      ) : (
        <>
          <button
            className="darkbutton"
            name="mode"
            value="enroll"
            disabled={busy}
          >
            Vincular autenticador
          </button>
        </>
      )}
      <p role="status">{state.message}</p>
    </form>
  );
}
