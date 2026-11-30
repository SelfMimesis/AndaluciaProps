"use client";
import { useActionState } from "react";
import { settingsAction } from "@/app/(admin)/admin/ajustes/actions";
const names = {
  email: "Correo público",
  phone: "Teléfono",
  address: "Dirección del almacén",
  map: "Enlace del mapa",
  instagram: "Instagram",
  about: "Presentación de Nosotros",
  projects: "Presentación de Proyectos",
  contactIntro: "Presentación de Contacto",
  sergio: "Biografía de Sergio",
  nuria: "Biografía de Nuria",
  vanesa: "Biografía de Vanesa",
};
export function CompanyForm({
  value,
  version,
}: {
  value: Record<keyof typeof names, string>;
  version: string;
}) {
  const [msg, action, busy] = useActionState(settingsAction, "");
  return (
    <form className="stack" action={action}>
      <input name="version" type="hidden" value={version} />
      {Object.entries(names).map(([k, label]) => (
        <label key={k}>
          {label}
          {["email", "phone", "address", "map", "instagram"].includes(k) ? (
            <input
              name={k}
              type={
                k === "email"
                  ? "email"
                  : k === "map" || k === "instagram"
                    ? "url"
                    : "text"
              }
              defaultValue={value[k as keyof typeof names]}
              required
            />
          ) : (
            <textarea
              name={k}
              defaultValue={value[k as keyof typeof names]}
              required
              rows={3}
              maxLength={2500}
            />
          )}
        </label>
      ))}
      <button className="darkbutton" disabled={busy}>
        Guardar ajustes
      </button>
      <p role="status">{msg}</p>
    </form>
  );
}
