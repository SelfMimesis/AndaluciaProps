import { notFound } from "next/navigation";
import BookDocument from "./document";
export { metadata } from "./document";
export default function Layout({children}: {children: React.ReactNode}) {
  if (process.env.NODE_ENV !== "development") notFound();
  return <BookDocument>{children}</BookDocument>;
}
