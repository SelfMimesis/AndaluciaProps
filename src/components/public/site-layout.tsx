import { NavigationMotion } from "@/components/public/page-motion";
import "./page-motion.css";
import { ContentBoundary } from "./content-boundary";
import { configured, publicDatabase } from "@/lib/supabase";
import { PageAnnouncement } from "./news-popup";
import { EssentialCookieNotice } from "@/features/measurement/consent";
import { Header } from "@/components/public/header";
import { Footer } from "@/components/public/footer";
import { measurementConfig } from "@/features/measurement/config";
import { SmoothScroll } from "@/components/public/smooth-scroll";
import { HoverUnderlines } from "./hover-underlines";
import { BrandEntrance } from "./brand-entrance";
import { CartProvider } from "@/features/cart/store";
import { AccountActivity } from "@/features/rental/activity";
import { filters } from "@/features/catalog/repository";
import { categoryParts } from "@/features/catalog/model";
import { getSettings } from "@/features/editorial/settings";

export default async function Layout({
  children, recordable = false,
}: {
  children: React.ReactNode;
  recordable?: boolean;
}) {
  const [{ categories }, { value: company }, announcements, ranking] = await Promise.all([
    filters(),
    getSettings(),
    configured ? publicDatabase().from("popups").select("*")
      .eq("status", "published") : null,
    configured ? publicDatabase().rpc("popular_categories") : null,
  ]);
  const roots = new Set(categories.map(c => categoryParts(c)[0]).filter(Boolean));
  const ranked = (ranking?.data ?? []) as { category: string }[];
  const menuCategories = [...new Set([...ranked.map(row => row.category).filter(name => roots.has(name)), ...roots])];
  return (
    <CartProvider>
      <AccountActivity>
      {!measurementConfig(process.env) && <EssentialCookieNotice />}
      <SmoothScroll />
      <HoverUnderlines />
      <NavigationMotion />
      <div id="inicio-pagina" aria-hidden="true" />
      <Header
        instagram={company.instagram}
        categories={menuCategories}
      />
      <BrandEntrance />
      <main id="contenido"><ContentBoundary>{children}</ContentBoundary></main>
      {announcements?.data?.length ? <PageAnnouncement news={announcements.data} /> : null}
      <Footer company={company} recordable={recordable && !!measurementConfig(process.env)?.clarity} />
      </AccountActivity>
    </CartProvider>
  );
}
