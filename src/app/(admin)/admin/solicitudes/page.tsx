import { RequestList } from "@/components/rental/list";
export default async function Requests({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; estado?: string }>;
}) {
  return (
    <>
      <p className="eyebrow">Atención a producciones</p>
      <h1>Solicitudes</h1>
      <RequestList staff params={await searchParams} />
    </>
  );
}
