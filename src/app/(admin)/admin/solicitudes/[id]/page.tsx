import { Ticket } from "@/components/rental/ticket";
export default async function Detail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mensajes?: string }>;
}) {
  return (
    <Ticket
      history={(await searchParams).mensajes}
      id={(await params).id}
      staff
    />
  );
}
