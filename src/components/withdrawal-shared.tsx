import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import type { WithdrawalStatus } from "@/lib/withdrawals";

export const withdrawalMoney = (n: number | null) => n === null ? "—" : "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const withdrawalDate = (date: string | null) => date ? new Date(date + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";
export function useWithdrawalToday() {
  const [today, setToday] = useState("");
  useEffect(() => {
    const refresh = () => setToday(new Date().toISOString().slice(0, 10));
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return today;
}
export function WithdrawalBadge({ status }: { status: WithdrawalStatus }) {
  return <Badge variant={status === "Overdue" ? "destructive" : status === "Completed" || status === "Due" ? "default" : "secondary"}>{status}</Badge>;
}
