import Document from "../site-document";
export { metadata } from "../site-document";
export const dynamic = "force-dynamic";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Document>{children}</Document>;
}
