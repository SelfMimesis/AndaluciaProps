import { EditorialSection, sectionMetadata } from "@/components/public/editorial-section";

export const metadata = sectionMetadata("novedades");

export default function Page() {
  return <EditorialSection section="novedades" />;
}
