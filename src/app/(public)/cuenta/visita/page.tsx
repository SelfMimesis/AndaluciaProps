import { clientSession, today } from "@/features/rental/desk";
import { VisitForm } from "@/components/rental/visit";
export default async function Visit() {
  await clientSession("visita");
  return (
    <section className="account-shell">
      <p className="eyebrow">Almacén de Utrera</p>
      <h1>Pedir una cita</h1>
      <p>
        Elige el día que te interesa. El equipo confirmará la visita y acordará
        contigo la hora en la conversación de tu cuenta.
      </p>
      <VisitForm min={today()} />
    </section>
  );
}
