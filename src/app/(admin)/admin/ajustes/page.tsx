import { getSettings } from "@/features/editorial/settings";
import { requireStaff } from "@/lib/supabase";
import { CompanyForm } from "@/components/admin/company-form";
export default async function Settings() {
  await requireStaff();
  const { value, version } = await getSettings();
  return (
    <>
      <p className="eyebrow">Web pública</p>
      <h1>Datos de la empresa</h1>
      <CompanyForm value={value} version={version} />
    </>
  );
}
