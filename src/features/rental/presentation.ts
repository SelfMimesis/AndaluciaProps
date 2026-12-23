export const labels: Record<string, string> = {
  received: "Pendiente",
  in_review: "En preparación",
  closed: "Reserva confirmada",
  rejected: "Rechazada",
  cancelled: "Cancelada",
  sent: "Enviado",
  accepted: "Aceptado",
  expired: "Versión anterior",
  confirmed: "Confirmada",
  delivered: "Entregada",
  in_progress: "En alquiler",
  returned: "Devuelta",
  completed: "Finalizada",
  draft: "Borrador",
};

export const day = (v: string) =>
  new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(v.slice(0, 10) + "T12:00:00Z"));
