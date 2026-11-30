"use client";
import Link from "next/link";
import { useActionState } from "react";
import { authenticate } from "@/app/(public)/acceso/actions";
export function SignIn({
  staff,
  register,
  next,
  inbox,
}: {
  staff: boolean;
  register: boolean;
  next: string;
  inbox?: string;
}) {
  const [state, action, busy] = useActionState(authenticate, { message: "" });
  return (
    <form className="stack" action={action}>
      <input type="hidden" name="panel" value={staff ? "1" : ""} />
      <input type="hidden" name="next" value={next} />
      {state.verify ? (
        <>
          <input type="hidden" name="email" value={state.verify} />
          <p>{state.verify}</p>
          <label>
            Código de verificación
            <input
              name="token"
              autoComplete="one-time-code"
              inputMode="numeric"
              maxLength={12}
              required
              autoFocus
            />
          </label>
          <button
            className="darkbutton"
            name="mode"
            value="verify"
            disabled={busy}
          >
            Verificar y continuar
          </button>
          <button
            className="textlink"
            name="mode"
            value="resend"
            formNoValidate
            disabled={busy}
          >
            Reenviar código
          </button>
          {inbox && (
            <a
              className="textlink"
              href={inbox}
              target="_blank"
              rel="noreferrer"
            >
              Abrir bandeja de pruebas local ↗
            </a>
          )}
        </>
      ) : (
        <>
          <label>
            Correo electrónico
            <input required type="email" name="email" autoComplete="email" />
          </label>
          <label>
            Contraseña
            <input
              type="password"
              name="password"
              required
              minLength={register ? 8 : 1}
              maxLength={128}
              autoComplete={register ? "new-password" : "current-password"}
            />
          </label>
          <button
            className="darkbutton"
            name="mode"
            value={register ? "register" : "password"}
            disabled={busy}
          >
            {register
              ? "Crear mi cuenta"
              : staff
                ? "Acceder al panel"
                : "Iniciar sesión"}
          </button>
          {!register && !staff && (
            <button
              className="textlink"
              type="submit"
              name="mode"
              value="otp"
              formNoValidate
              disabled={busy}
            >
              Entrar con un código de un solo uso
            </button>
          )}
          {!staff && (
            <Link
              className="textlink"
              href={"/acceso?next=" + next + (register ? "" : "&alta=1")}
            >
              {register ? "Ya tengo cuenta" : "Crear una cuenta"}
            </Link>
          )}
        </>
      )}
      <p role="status">{state.message}</p>
    </form>
  );
}
