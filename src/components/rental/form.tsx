"use client";
import {
  useActionState,
  useEffect,
  useRef,
  startTransition,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { rentalAction } from "@/features/rental/actions";
export function DeskForm({
  action,
  ticket = "",
  children,
}: {
  action: string;
  ticket?: string;
  children: ReactNode;
}) {
  const form = useRef<HTMLFormElement>(null),
    nonce = useRef("");
  const [state, submit, busy] = useActionState(rentalAction, {
    ok: false,
    message: "",
  });
  useEffect(() => {
    if (state.ok && action === "message") {
      form.current?.reset();
      nonce.current = "";
    }
  }, [state, action]);
  return (
    <form
      ref={form}
      className="desk-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (busy) return;
        const native = e.nativeEvent as SubmitEvent,
          data = new FormData(e.currentTarget, native.submitter);
        data.set("action", action);
        data.set("ticket", ticket);
        if (action === "message") {
          nonce.current ||= crypto.randomUUID();
          data.set("nonce", nonce.current);
        }
        startTransition(() => submit(data));
      }}
    >
      <fieldset
        disabled={busy}
        onChange={() => {
          nonce.current = "";
        }}
      >
        {children}
      </fieldset>
      {state.message && (
        <p className={state.ok ? "desk-feedback" : "notice"} role="status">
          {state.message}
        </p>
      )}
    </form>
  );
}
export function ConversationRefresh() {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = setInterval(refresh, 8000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [router]);
  return null;
}
export function PrintOffer() {
  return (
    <button
      type="button"
      className="lightbutton print-command"
      onClick={() => window.print()}
    >
      Imprimir o guardar PDF
    </button>
  );
}
