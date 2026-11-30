import { Ticket } from "@/components/rental/ticket";
export const metadata = { title: "Mi solicitud" };
export default async function Detail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mensajes?: string }>;
}) {
  return (
    <div className="account-shell">
      <Ticket
        history={(await searchParams).mensajes}
        id={(await params).id}
        staff={false}
      />
    </div>
  );
}
