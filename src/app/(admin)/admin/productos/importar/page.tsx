"use client";
import { useActionState } from "react";
import { importCsv } from "./actions";
import { Button } from "@/components/ui/button";
export default function Import() {
  const [message, action, busy] = useActionState(importCsv, "");
  return (
    <>
      <h1>Importar CSV</h1>
      <form className="stack" action={action}>
        <p>
          Usa el CSV exportado desde Productos. Para crear una ficha deja vacíos
          ID y Versión. Puedes actualizar hasta 100 fichas por archivo.
        </p>
        <label>
          Archivo CSV
          <input required type="file" accept=".csv,text/csv" name="csv" />
        </label>
        <Button disabled={busy}>Importar fichas</Button>
        <p role="status">{message}</p>
      </form>
    </>
  );
}
