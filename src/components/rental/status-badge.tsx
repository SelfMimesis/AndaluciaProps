import { labels } from "@/features/rental/presentation";

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <span className="desk-badge" data-status={status}>{label ?? labels[status]}</span>;
}
