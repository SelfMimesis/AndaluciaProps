"use client";
import Link from "next/link";
export default function ErrorView({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="section inner" id="contenido">
      <h1>El archivo no responde</h1>
      <p>
        Se ha interrumpido la consulta. Tu selección sigue en este navegador.
      </p>
      <div className="actions">
        <button className="darkbutton" onClick={reset}>
          Reintentar
        </button>
        <Link className="textlink" href="/contacto">
          Contacto
        </Link>
      </div>
    </main>
  );
}
