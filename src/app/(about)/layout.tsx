import Document from "../site-document";
import PublicLayout from "@/components/public/site-layout";
export { metadata } from "../site-document";
export const dynamic = "force-dynamic";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Document><PublicLayout recordable>{children}</PublicLayout></Document>;
}
