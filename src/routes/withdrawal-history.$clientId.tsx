import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { withdrawalOptions } from "@/lib/withdrawal-query";
import { pendingWithdrawal, withdrawalAnniversary, withdrawalNumber, withdrawalStatus } from "@/lib/withdrawals";
import { WithdrawalBadge, useWithdrawalToday, withdrawalDate, withdrawalMoney } from "@/components/withdrawal-shared";
import { ThemeToggle } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/withdrawal-history/$clientId")({
  ssr: false,
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(withdrawalOptions());
    if (!data.clients.some((client) => client.id === params.clientId)) throw notFound();
  },
  pendingComponent: () => <p className="p-8 text-muted-foreground">Loading withdrawal history…</p>,
  errorComponent: ({ reset }) => {
    const router = useRouter();
    return <div className="space-y-4 p-8"><p>Couldn't load withdrawal history.</p><Button onClick={() => { router.invalidate(); reset(); }}>Try again</Button></div>;
  },
  notFoundComponent: () => <div className="space-y-4 p-8"><p>Example client not found in this browser.</p><Button asChild><Link to="/withdrawal-management">Withdrawal Management</Link></Button></div>,
  head: () => ({ meta: [
    { title: "Withdrawal History — SynthicatorX Algo" }, { name: "description", content: "Review an example client's preserved withdrawal dates, actual profit and company receipts." },
    { property: "og:title", content: "Withdrawal History — SynthicatorX Algo" }, { property: "og:description", content: "Review an example client's preserved withdrawal dates, actual profit and company receipts." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: WithdrawalHistory,
});

function WithdrawalHistory() {
  const { clientId } = Route.useParams();
  const { data: { clients, records } } = useSuspenseQuery(withdrawalOptions());
  const client = clients.find((c) => c.id === clientId);
  const today = useWithdrawalToday();
  if (!client) return <p className="p-8">Example client not found.</p>;
  const completed = records.filter((r) => r.client_id === client.id && r.payment_status === "Completed").sort((a, b) => b.withdrawal_number - a.withdrawal_number);
  const pending = pendingWithdrawal(client, records);
  const anchor = pending?.joined_date ?? completed[0]?.joined_date ?? client.joined;
  const received = completed.reduce((sum, r) => sum + Number(r.amount_received ?? 0), 0);
  return <div className="min-h-screen bg-background">
    <header className="px-4 pb-20 pt-8 sm:px-8" style={{ background: "var(--hero)" }}><div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 sm:flex-row"><div className="min-w-0"><h1 className="break-words text-2xl font-bold sm:text-4xl">{client.name}</h1><p className="mt-2 text-sm text-muted-foreground">Withdrawal History · {client.account || "No trading account"}</p></div><div className="flex flex-wrap gap-2"><ThemeToggle /><Button asChild variant="secondary" size="sm"><Link to="/withdrawal-management"><ArrowLeft />Withdrawal Management</Link></Button></div></div></header>
    <main className="mx-auto -mt-14 max-w-7xl space-y-6 px-4 pb-12 sm:px-8">
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-5"><p className="text-xs text-muted-foreground">Completed Withdrawals</p><p className="mt-2 text-2xl font-bold">{completed.length}</p></div>
        <div className="rounded-xl border bg-card p-5"><p className="text-xs text-muted-foreground">Company Profit Share Received</p><p className="mt-2 text-2xl font-bold text-primary">{withdrawalMoney(received)}</p></div>
        <div className="rounded-xl border bg-card p-5"><p className="text-xs text-muted-foreground">Next Withdrawal Due Date</p><p className="mt-2 text-xl font-bold">{withdrawalDate(pending?.scheduled_date ?? null)}</p>{pending && today && <div className="mt-2 flex items-center gap-2 text-sm"><WithdrawalBadge status={withdrawalStatus(pending, today)} />{withdrawalNumber(pending.withdrawal_number)} withdrawal</div>}</div>
      </section>
      <div className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">Joining date: {withdrawalDate(anchor)} · First withdrawal: {anchor ? withdrawalDate(withdrawalAnniversary(anchor, 1)) : "Add a joining date in the dashboard"}. Completed dates and amounts are preserved. Example records save in Lovable Cloud for this browser.</div>
      <section className="rounded-xl border bg-card shadow-sm"><div className="border-b p-5"><h2 className="text-lg font-semibold">Withdrawal History</h2><p className="mt-1 text-sm text-muted-foreground">All previous successful withdrawals, newest first. No previous entry is overwritten.</p></div>
        <Table><TableHeader><TableRow>{["Withdrawal Number", "Scheduled Date", "Actual Withdrawal Date", "Total Profit Generated", "Actual Net Profit", "Client Share (50%)", "Company Share (50%)", "Amount Received by Company", "Status", "Payment Reference", "Notes"].map((label) => <TableHead key={label} className="whitespace-nowrap">{label}</TableHead>)}</TableRow></TableHeader>
          <TableBody>{completed.map((r) => <TableRow key={r.id}><TableCell>{withdrawalNumber(r.withdrawal_number)}</TableCell><TableCell className="whitespace-nowrap">{withdrawalDate(r.scheduled_date)}</TableCell><TableCell className="whitespace-nowrap">{withdrawalDate(r.actual_completion_date)}</TableCell><TableCell>{withdrawalMoney(r.gross_profit)}</TableCell><TableCell>{withdrawalMoney(r.net_profit)}</TableCell><TableCell>{withdrawalMoney(r.client_share)}</TableCell><TableCell>{withdrawalMoney(r.company_share)}</TableCell><TableCell>{withdrawalMoney(r.amount_received)}</TableCell><TableCell><WithdrawalBadge status="Completed" /></TableCell><TableCell className="min-w-32 break-words">{r.transaction_reference || "—"}</TableCell><TableCell className="min-w-48 whitespace-pre-wrap break-words">{r.notes || "—"}</TableCell></TableRow>)}
          {completed.length === 0 && <TableRow><TableCell colSpan={11} className="py-12 text-center text-muted-foreground">No completed withdrawals yet. Mark the current due withdrawal as successful in Withdrawal Management.</TableCell></TableRow>}</TableBody>
        </Table>
      </section>
    </main>
  </div>;
}
