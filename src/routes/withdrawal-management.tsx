import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { ArrowLeft, CheckCircle2, CalendarClock, Clock, Users, Wallet, Search, ArrowDownToLine, Building2 } from "lucide-react";
import { withdrawalOptions } from "@/lib/withdrawal-query";
import { pendingWithdrawal, withdrawalAnniversary, withdrawalFilters, withdrawalNumber, withdrawalStatistics, withdrawalStatus, type WithdrawalClient, type WithdrawalRecord } from "@/lib/withdrawals";
import { WithdrawalCompletion } from "@/components/withdrawal-completion";
import { WithdrawalBadge, useWithdrawalToday, withdrawalDate, withdrawalMoney } from "@/components/withdrawal-shared";
import { ThemeToggle } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/withdrawal-management")({
  ssr: false,
  validateSearch: z.object({ q: z.string().optional(), status: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(withdrawalOptions()),
  pendingComponent: () => <p className="p-8 text-muted-foreground">Loading withdrawal schedules…</p>,
  errorComponent: ({ reset }) => {
    const router = useRouter();
    return <div className="space-y-4 p-8"><p>Couldn't load withdrawal schedules.</p><Button onClick={() => { router.invalidate(); reset(); }}>Try again</Button><Button asChild variant="outline"><Link to="/dashboard">Dashboard</Link></Button></div>;
  },
  notFoundComponent: () => <p className="p-8">Withdrawal schedules not found.</p>,
  head: () => ({ meta: [
    { title: "Withdrawal Management — SynthicatorX Algo" },
    { name: "description", content: "Track example clients' individual monthly withdrawals, actual profit splits and completion history." },
    { property: "og:title", content: "Withdrawal Management — SynthicatorX Algo" },
    { property: "og:description", content: "Track example clients' individual monthly withdrawals, actual profit splits and completion history." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: WithdrawalManagement,
});

function WithdrawalManagement() {
  const { data: { clients, records } } = useSuspenseQuery(withdrawalOptions());
  const today = useWithdrawalToday();
  const { q = "", status = "All" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const filter = withdrawalFilters.find((f) => f === status) ?? "All";
  const [selection, setSelection] = useState<{ client: WithdrawalClient; record: WithdrawalRecord } | null>(null);
  const stats = withdrawalStatistics(clients, records, today);
  const cards = [
    { label: "Total Clients", value: String(stats.totalClients), icon: Users },
    { label: "Withdrawals Due This Month", value: today ? String(stats.dueThisMonth) : "—", icon: CalendarClock },
    { label: "Upcoming Withdrawals", value: today ? String(stats.upcoming) : "—", icon: Clock },
    { label: "Overdue Withdrawals", value: today ? String(stats.overdue) : "—", icon: CalendarClock },
    { label: "Completed Withdrawals", value: String(stats.completed), icon: CheckCircle2 },
  ];
  const profitCards = [
    { label: "Total Profit Withdrawn", value: stats.netWithdrawn, icon: Wallet, description: "Total net profit settled across all completed withdrawals, before the split.", company: false },
    { label: "Total Company Profit Share Received", value: stats.received, icon: Building2, description: "Your company's profit share actually received, as recorded at completion.", company: true },
    { label: "Total Client Profit Share Paid", value: stats.clientPaid, icon: Users, description: "Total client profit share recorded across completed withdrawals.", company: false },
  ];
  const rows = clients.flatMap((client) => {
    const current = pendingWithdrawal(client, records);
    const history = records.filter((r) => r.client_id === client.id && r.payment_status === "Completed");
    const matches = [client.name, client.account].join(" ").toLowerCase().includes(q.toLowerCase());
    if (!matches) return [];
    if (filter === "Completed") return history.map((record) => ({ client, record, current, completed: history.length }));
    if (filter !== "All" && (!current || !today || withdrawalStatus(current, today) !== filter)) return [];
    return [{ client, record: current, current, completed: history.length }];
  });
  return <div className="min-h-screen bg-background">
    <header className="px-4 pb-20 pt-8 sm:px-8" style={{ background: "var(--hero)" }}>
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 sm:flex-row">
        <div className="min-w-0"><h1 className="flex items-center gap-3 text-2xl font-bold sm:text-4xl"><ArrowDownToLine className="shrink-0 text-primary" />Withdrawal Management</h1><p className="mt-2 text-sm text-muted-foreground">Individual monthly schedules · SynthicatorX Algo</p></div>
        <div className="flex shrink-0 flex-wrap gap-2"><ThemeToggle /><Button asChild variant="secondary" size="sm"><Link to="/dashboard"><ArrowLeft />Dashboard</Link></Button></div>
      </div>
    </header>
    <main className="mx-auto -mt-14 max-w-7xl space-y-6 px-4 pb-12 sm:px-8">
      <p className="rounded-xl border bg-card p-3 text-sm text-muted-foreground"><span className="font-semibold text-foreground">Public example workspace.</span> Example withdrawals save in Lovable Cloud for this browser only. Keep this browser's cookies to retain access; real saved clients are not used.</p>
      <section aria-label="Withdrawal statistics" className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {cards.map(({ label, value, icon: Icon }) => <div key={label} className="rounded-xl border bg-card p-4 shadow-sm"><Icon className="h-5 w-5 text-primary" /><p className="mt-3 text-xs text-muted-foreground">{label}</p><p className="mt-1 break-words text-xl font-bold">{value}</p></div>)}
      </section>
      <section aria-label="Withdrawal profit totals" className="grid gap-4 lg:grid-cols-3">
        {profitCards.map(({ label, value, icon: Icon, description, company }) => <article key={label} aria-label={label} className="min-w-0 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
          <h2 className="flex items-start gap-3 text-lg font-semibold"><Icon aria-hidden="true" className={`mt-0.5 h-6 w-6 shrink-0 ${company ? "text-success" : "text-primary"}`} /><span className="min-w-0">{label}</span></h2>
          <p className={`mt-4 break-words text-4xl font-bold tracking-tight ${company ? "text-success" : "text-foreground"}`}>{withdrawalMoney(value)}</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{description}</p>
        </article>)}
      </section>
      <section className="rounded-xl border bg-card shadow-sm">
        <div className="space-y-4 border-b p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-lg font-semibold">Monthly Withdrawals</h2><p className="text-xs text-muted-foreground">Complete the current withdrawal to create the next monthly anniversary.</p></div><div className="relative min-w-0 sm:w-72"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input aria-label="Search withdrawals" className="pl-9" placeholder="Search name or trading account" value={q} onChange={(e) => navigate({ search: (prev) => ({ ...prev, q: e.target.value || undefined }), replace: true })} /></div></div>
          <div className="flex flex-wrap gap-2" aria-label="Withdrawal status filters">{withdrawalFilters.map((f) => <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} aria-pressed={filter === f} onClick={() => navigate({ search: (prev) => ({ ...prev, status: f === "All" ? undefined : f }) })}>{f}</Button>)}</div>
        </div>
        <Table>
          <TableHeader><TableRow>{["No.", "Client Name", "Trading Account Number", "Joining Date", "First Withdrawal Date", "Current Withdrawal Number", "Next Withdrawal Due Date", "Total Completed Withdrawals", "Withdrawal Status", "Actions"].map((label) => <TableHead key={label} className={label === "Actions" ? "sticky right-0 bg-card" : "whitespace-nowrap"}>{label}</TableHead>)}</TableRow></TableHeader>
          <TableBody>{rows.map(({ client, record, current, completed }, index) => {
            const anchor = record?.joined_date ?? client.joined;
            const rowStatus = record && today ? withdrawalStatus(record, today) : null;
            return <TableRow key={record?.id ?? client.id}>
              <TableCell>{index + 1}</TableCell>
              <TableCell><Link className="whitespace-nowrap font-medium text-primary underline-offset-4 hover:underline" to="/withdrawal-history/$clientId" params={{ clientId: client.id }}>{client.name}</Link></TableCell>
              <TableCell className="whitespace-nowrap">{client.account || "—"}</TableCell>
              <TableCell className="whitespace-nowrap">{withdrawalDate(anchor)}</TableCell>
              <TableCell className="whitespace-nowrap">{anchor ? withdrawalDate(withdrawalAnniversary(anchor, 1)) : "—"}</TableCell>
              <TableCell>{record ? withdrawalNumber(record.withdrawal_number) : "—"}</TableCell>
              <TableCell className="whitespace-nowrap">{withdrawalDate(filter === "Completed" ? current?.scheduled_date ?? null : record?.scheduled_date ?? null)}</TableCell>
              <TableCell>{completed}</TableCell>
              <TableCell>{rowStatus ? <WithdrawalBadge status={rowStatus} /> : record ? "—" : <span className="whitespace-nowrap text-xs text-muted-foreground">Add joining date</span>}</TableCell>
              <TableCell className="sticky right-0 bg-card"><div className="flex gap-2"><Button variant="outline" size="sm" asChild><Link to="/withdrawal-history/$clientId" params={{ clientId: client.id }}>History</Link></Button>{record && record.payment_status !== "Completed" && <Button size="sm" disabled={!today || rowStatus === "Upcoming"} onClick={() => setSelection({ client, record })}>Mark as Successful</Button>}</div></TableCell>
            </TableRow>;
          })}{rows.length === 0 && <TableRow><TableCell colSpan={10} className="py-12 text-center text-muted-foreground">{clients.length ? "No withdrawals match these filters." : "No clients yet. Add an example client from the dashboard."}</TableCell></TableRow>}</TableBody>
        </Table>
        <p className="border-t p-4 text-xs text-muted-foreground">Dates and due status use UTC. Upcoming: future date. Due: today. Overdue: past and not completed. Completed entries stay in History and the Completed filter. Missing joining dates must be added in the dashboard.</p>
      </section>
    </main>
    <Dialog open={!!selection} onOpenChange={(open) => !open && setSelection(null)}>{selection && <WithdrawalCompletion key={selection.record.id} client={selection.client} record={selection.record} today={today} close={() => setSelection(null)} />}</Dialog>
  </div>;
}
