"use client";

import { useActionState, useState } from "react";
import { saveContact, changePassword } from "./actions";
import styles from "./settings.module.css";

type Contact = { name: string | null; company: string | null; mobile: string | null };

export function ContactForm({ contact }: { contact: Contact | null }) {
  const [message, action, pending] = useActionState(saveContact, "");
  const [name, setName] = useState(contact?.name ?? "");
  const [company, setCompany] = useState(contact?.company ?? "");
  const [mobile, setMobile] = useState(contact?.mobile ?? "");
  return <form className={styles.form} action={action}>
    <label>Nombre<input name="name" autoComplete="name" dir="auto" maxLength={120} required
      value={name} onChange={event => setName(event.target.value)} /></label>
    <label>Empresa (opcional)<input name="company" autoComplete="organization" dir="auto" maxLength={160}
      value={company} onChange={event => setCompany(event.target.value)} /></label>
    <label>Móvil (opcional)<input type="tel" name="mobile" autoComplete="tel" dir="ltr" maxLength={32}
      value={mobile} onChange={event => setMobile(event.target.value)} /></label>
    <button className="darkbutton" disabled={pending}>Guardar y continuar</button>
    <p role="status">{message}</p>
  </form>;
}

export function PasswordForm() {
  const [message, action, pending] = useActionState(changePassword, "");
  return <form className={styles.form} action={action}>
    <label>Nueva contraseña<input type="password" name="password" autoComplete="new-password"
      required minLength={8} maxLength={128} aria-describedby="account-password-hint" /></label>
    <label>Confirmar contraseña<input type="password" name="confirm" autoComplete="new-password"
      required minLength={8} maxLength={128} /></label>
    <p id="account-password-hint" className="hint">Usa una contraseña de 8 a 128 caracteres.</p>
    <button className="darkbutton" disabled={pending}>Cambiar contraseña</button>
    <p role="status">{message}</p>
  </form>;
}
