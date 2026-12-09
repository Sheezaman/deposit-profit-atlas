export function vpsStatus(lastPaid: string | null, nextDue: string | null, today: string): "Paid" | "Overdue" | "Pending" {
  if (!lastPaid || !nextDue) return "Pending";
  return nextDue < today ? "Overdue" : "Paid";
}

export function localDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}