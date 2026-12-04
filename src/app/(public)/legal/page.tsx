import { EditorialSection, sectionMetadata } from "@/components/public/editorial-section";

export const metadata = sectionMetadata("legal");

export default function Page() {
  return <EditorialSection section="legal" />;
}
