import { notFound } from "next/navigation";
import { Book } from "#identity-view";

export default function Rebranding() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <Book />;
}
