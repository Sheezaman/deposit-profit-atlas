import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getClients, saveClient, deleteClient, getDeposits, getVpsHistory } from "@/lib/public-dashboard";
import type { Tables } from "@/integrations/supabase/types";
import { toast } from "sonner";
import { Pencil, Trash2, Plus, Users, Wallet, UserCheck, Search, Eye, TrendingUp, Building2, Server } from "lucide-react";
import { vpsStatus, localDate } from "@/lib/vps-status";
import { getExampleWithdrawals } from "@/lib/withdrawals.functions";
import { dashboardOverview } from "@/lib/dashboard-overview";
import logo from "@/assets/synthicatorx-logo.png.asset.json";
import { Button } from "@/components/ui/button";
import { DepositHistory, VpsHistory } from "@/components/client-history";
import { ThemeToggle } from "@/components/theme-provider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/dashboard")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "SynthicatorX Algo" },
      { name: "description", content: "Public example dashboard for clients, deposits and VPS dues." },
      { property: "og:title", content: "SynthicatorX Algo" },
      { property: "og:description", content: "Public example dashboard for clients, deposits and VPS dues." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Client = {
  id: string; name: string; account: string; whatsapp: string; email: string; broker: string;
  joined: string; agreement: string; initialDeposit: number; additionalDeposit: number;
  accountStatus: string; algoFeePaid: string; lastPayment: string; nextVps: string; vpsCharge: number;
  profitPeriod: string; profitSharePct: number; profitSettlement: string;
  referredThrough: string; referralPct: number; cancellation: string;
};

type Row = Tables<"clients">;
const fromRow = (r: Row): Client => ({
  id: r.id, name: r.name, account: r.account, whatsapp: r.whatsapp, email: r.email, broker: r.broker,
  joined: r.joined ?? "", agreement: r.agreement, initialDeposit: Number(r.initial_deposit), additionalDeposit: Number(r.additional_deposit),
  accountStatus: r.account_status, algoFeePaid: r.algo_fee_paid, lastPayment: r.last_payment ?? "", nextVps: r.next_vps ?? "",
  vpsCharge: Number(r.vps_charge), profitPeriod: r.profit_period, profitSharePct: Number(r.profit_share_pct),
  profitSettlement: r.profit_settlement ?? "", referredThrough: r.referred_through,
  referralPct: Number(r.referral_pct), cancellation: r.cancellation ?? "",
});
const toRow = (c: Client) => ({
  name: c.name, account: c.account, whatsapp: c.whatsapp, email: c.email, broker: c.broker, joined: c.joined || null,
  agreement: c.agreement, initial_deposit: c.initialDeposit, additional_deposit: c.additionalDeposit, account_status: c.accountStatus,
  algo_fee_paid: c.algoFeePaid, last_payment: c.lastPayment || null, next_vps: c.nextVps || null, vps_charge: c.vpsCharge,
  profit_period: c.profitPeriod, profit_share_pct: c.profitSharePct, profit_settlement: c.profitSettlement || null,
  referred_through: c.referredThrough, referral_pct: c.referralPct, cancellation: c.cancellation || null,
});

const blank: Client = { id: "", name: "", account: "", whatsapp: "", email: "", broker: "", joined: "", agreement: "Pending", initialDeposit: 0, additionalDeposit: 0, accountStatus: "Active", algoFeePaid: "No", lastPayment: "", nextVps: "", vpsCharge: 0, profitPeriod: "Monthly", profitSharePct: 0, profitSettlement: "", referredThrough: "", referralPct: 0, cancellation: "" };

const money = (n: number) => "$" + n.toLocaleString("en-US", { maximumFractionDigits: 2 });
const total = (c: Client) => c.initialDeposit + c.additionalDeposit;
const dash = (s: string) => s || "—";
const waLink = (n: string) => `https://wa.me/${n.replace(/\D/g, "")}`;
const fmtDate = (s: string) => {
  if (!s) return "—";
  const d = new Date(`${s}T00:00:00`);
  return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

type Field = { key: keyof Client; label: string; type?: "number" | "date"; options?: string[] };
const fields: Field[] = [
  { key: "name", label: "Client Name" }, { key: "account", label: "Trading Account Number" },
  { key: "whatsapp", label: "WhatsApp Number" }, { key: "email", label: "Email" },
  { key: "broker", label: "Broker" }, { key: "joined", label: "Joined Date", type: "date" },
  { key: "agreement", label: "Agreement Status", options: ["Signed", "Pending", "Not Sent"] },
  { key: "initialDeposit", label: "Initial Deposit", type: "number" },
  { key: "additionalDeposit", label: "Additional Deposit", type: "number" },
  { key: "accountStatus", label: "Account Status", options: ["Active", "Inactive", "Cancelled"] },
  { key: "algoFeePaid", label: "Algo Fee Paid", options: ["Yes", "No"] },
  { key: "lastPayment", label: "Last Payment Date", type: "date" },
  { key: "nextVps", label: "Next VPS Due Date", type: "date" },
  { key: "vpsCharge", label: "VPS Charge", type: "number" },
  { key: "profitPeriod", label: "Profit Period", options: ["Weekly", "Monthly", "Quarterly", "Yearly"] },
  { key: "profitSharePct", label: "Profit Share %", type: "number" },
  { key: "profitSettlement", label: "Profit Settlement Date", type: "date" },
  { key: "referredThrough", label: "Referred Through" },
  { key: "referralPct", label: "Referral Commission %", type: "number" },
  { key: "cancellation", label: "Cancellation Date", type: "date" },
];

function statusVariant(s: string): "default" | "secondary" | "destructive" | "outline" {
  if (s === "Active" || s === "Signed" || s === "Yes") return "default";
  if (s === "Cancelled" || s === "No") return "destructive";
  return "secondary";
}

function Index() {
  const qc = useQueryClient();
  const { data: clients = [], isLoading } = useQuery({
    queryKey: ["clients", "public-demo"],
    queryFn: async () => (await getClients()).map(fromRow),
  });
  const { data: withdrawalRecords = [], isLoading: withdrawalsLoading, isError: withdrawalsError } = useQuery({
    queryKey: ["withdrawals", "public-example", "records"],
    queryFn: async () => getExampleWithdrawals(),
  });
  const saveMut = useMutation({
    mutationFn: async (c: Client) => {
      return saveClient({ data: { id: c.id || null, client: toRow(c) } });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["clients"] }); qc.invalidateQueries({ queryKey: ["vps-clients"] }); qc.invalidateQueries({ queryKey: ["withdrawals"] }); setEditing(null); toast.success("Example client saved in this browser"); },
    onError: () => toast.error("Couldn't save the example client"),
  });
  const delMut = useMutation({
    mutationFn: async (id: string) => {
      return deleteClient({ data: { id } });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["clients"] }); qc.invalidateQueries({ queryKey: ["vps-clients"] }); qc.invalidateQueries({ queryKey: ["withdrawals"] }); },
    onError: () => toast.error("Couldn't delete the example client"),
  });
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Client | null>(null);
  const [selectedClient, setViewing] = useState<Client | null>(null);
  const viewing = selectedClient ? clients.find((c) => c.id === selectedClient.id) ?? selectedClient : null;
  const { data: hasDepositHistory = false } = useQuery({
    queryKey: ["deposits-exist", editing?.id], enabled: !!editing?.id,
    queryFn: async () => {
      return (await getDeposits({ data: { clientId: editing?.id ?? "" } })).length > 0;
    },
  });
  const { data: hasVpsHistory = false } = useQuery({
    queryKey: ["vps-history-exists", editing?.id], enabled: !!editing?.id,
    queryFn: async () => {
      return (await getVpsHistory({ data: { clientId: editing?.id ?? "" } })).length > 0;
    },
  });
  const vps = viewing ? vpsStatus(viewing.lastPayment, viewing.nextVps, localDate(new Date())) : "Pending";

  const stats = useMemo(
    () => dashboardOverview(clients, withdrawalRecords, localDate(new Date())),
    [clients, withdrawalRecords],
  );

  const shown = clients.filter((c) =>
    [c.name, c.account, c.email, c.broker, c.whatsapp].join(" ").toLowerCase().includes(query.toLowerCase()),
  );

  const save = () => {
    if (editing) saveMut.mutate(editing);
  };

  const withdrawalsReady = !withdrawalsLoading && !withdrawalsError;
  const cards = [
    { label: "Total Clients", value: String(stats.count), icon: Users },
    { label: "Active Accounts", value: String(stats.active), icon: UserCheck },
    { label: "Total Deposits", value: money(stats.deposit), icon: Wallet },
    { label: "Total Company Revenue", value: withdrawalsReady ? money(stats.companyRevenue) : "—", icon: TrendingUp },
    { label: "Company Profit Share Received", value: withdrawalsReady ? money(stats.companyReceived) : "—", icon: Building2 },
    { label: "Client Profit Share Paid", value: withdrawalsReady ? money(stats.clientPaid) : "—", icon: Users },
    { label: "VPS Charges", value: money(stats.vps), icon: Server },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="px-4 pb-20 pt-8 text-sidebar-foreground sm:px-8" style={{ background: "var(--hero)" }}>
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 sm:flex-row">
          <div className="flex min-w-0 items-center gap-3">
            <img src={logo.url} alt="SynthicatorX Algo logo" className="h-12 w-12 shrink-0 rounded-xl" />
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-bold sm:text-4xl">SynthicatorX Algo</h1>
              <p className="text-sm uppercase tracking-widest text-sidebar-primary">Client Dashboard</p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button asChild variant="secondary" size="sm"><Link to="/vps-management">VPS Management</Link></Button>
            <Button asChild variant="secondary" size="sm"><Link to="/withdrawal-management">Withdrawal Management</Link></Button>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto -mt-14 max-w-7xl space-y-6 px-4 pb-12 sm:px-8">
        <p className="rounded-xl border bg-card p-3 text-sm text-muted-foreground shadow-sm"><span className="font-semibold text-foreground">Public example workspace.</span> Fictional records only; additions and edits stay in this browser.</p>
        <section aria-labelledby="business-overview-title" className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
          <div className="flex flex-col items-start justify-between gap-4 min-[430px]:flex-row">
            <div>
              <h2 id="business-overview-title" className="text-2xl font-bold tracking-tight sm:text-3xl">SynthicatorX Algo</h2>
              <p className="mt-2 text-sm text-muted-foreground">Live totals from your example workspace</p>
            </div>
            <Badge variant="outline" className="shrink-0 border-success/30 bg-success/10 px-3 py-1 text-success">Business Overview</Badge>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4">
            {cards.map(({ label, value, icon: Icon }) => (
              <article key={label} aria-label={label} className="min-w-0 rounded-xl border bg-background/60 p-4 sm:p-5">
                <Icon aria-hidden="true" className="h-6 w-6 text-primary sm:h-7 sm:w-7" />
                <h3 className="mt-4 text-sm leading-snug text-muted-foreground sm:text-base">{label}</h3>
                <p className="mt-2 break-words text-2xl font-bold tracking-tight text-card-foreground sm:text-3xl">{value}</p>
              </article>
            ))}
          </div>
          <p className="mt-5 text-xs leading-relaxed text-muted-foreground">Total Company Revenue combines actual company profit receipts with monthly VPS charges for active accounts. VPS Charges shows those active-account monthly charges.</p>
        </section>

        <section className="rounded-xl border bg-card shadow-sm">
          <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold">Clients</h2>
              <p className="text-xs text-muted-foreground">Click a client row to see every detail</p>
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input className="pl-8" placeholder="Search clients" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              <Button onClick={() => setEditing({ ...blank })}><Plus className="h-4 w-4" />Add Client</Button>
            </div>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>No.</TableHead>
                {fields.slice(0, 9).map((f) => <TableHead key={f.key} className="whitespace-nowrap">{f.label}</TableHead>)}
                <TableHead className="whitespace-nowrap">Total Deposit</TableHead>
                {fields.slice(9).map((f) => <TableHead key={f.key} className="whitespace-nowrap">{f.label}</TableHead>)}
                <TableHead className="sticky right-0 bg-card">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((c, i) => (
                <TableRow
                  key={c.id}
                  className="cursor-pointer hover:bg-muted/50"
                  tabIndex={0}
                  onClick={() => setViewing(c)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setViewing(c); } }}
                >
                  <TableCell>{i + 1}</TableCell>
                  {fields.slice(0, 9).map((f) => <Cell key={f.key} f={f} c={c} />)}
                  <TableCell className="whitespace-nowrap font-semibold">{money(total(c))}</TableCell>
                  {fields.slice(9).map((f) => <Cell key={f.key} f={f} c={c} />)}
                  <TableCell className="sticky right-0 bg-card">
                    <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                      <Button size="icon" variant="ghost" aria-label={`View ${c.name}`} onClick={() => setViewing(c)}><Eye className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" aria-label={`Edit ${c.name}`} onClick={() => setEditing({ ...c })}><Pencil className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" aria-label={`Delete ${c.name}`} onClick={() => confirm(`Delete ${c.name}?`) && delMut.mutate(c.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {shown.length === 0 && (
                <TableRow><TableCell colSpan={23} className="py-10 text-center text-muted-foreground">{isLoading ? "Loading…" : "No clients yet — add your first client"}</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </section>
      </main>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>{editing?.id ? "Edit Client" : "Add Client"}</DialogTitle></DialogHeader>
          {editing && (
            <div className="grid gap-3 sm:grid-cols-2">
              {fields.map((f) => (
                <div key={f.key} className="space-y-1">
                  <Label htmlFor={f.key}>{f.label}</Label>
                  {f.options ? (
                    <select id={f.key} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm" value={String(editing[f.key])} onChange={(e) => setEditing({ ...editing, [f.key]: e.target.value })}>
                      {f.options.map((o) => <option key={o}>{o}</option>)}
                    </select>
                  ) : (
                    <Input id={f.key} disabled={(hasDepositHistory && (f.key === "initialDeposit" || f.key === "additionalDeposit")) || (hasVpsHistory && (f.key === "lastPayment" || f.key === "nextVps"))} type={f.type ?? "text"} value={String(editing[f.key])} onChange={(e) => setEditing({ ...editing, [f.key]: f.type === "number" ? Number(e.target.value) : e.target.value })} />
                  )}
                </div>
              ))}
              {hasDepositHistory && <p className="text-sm text-muted-foreground sm:col-span-2">Deposit amounts come from Deposit History. Open the client details to add or remove deposits.</p>}
              {hasVpsHistory && <p className="text-sm text-muted-foreground sm:col-span-2">VPS dates come from VPS Payment History.</p>}
              <p className="text-sm text-muted-foreground sm:col-span-2">Total Deposit: <span className="font-semibold text-foreground">{money(total(editing))}</span></p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={save} disabled={!editing?.name || saveMut.isPending}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          {viewing && (
            <>
              <DialogHeader>
                <DialogTitle className="pr-8">{viewing.name || "Unnamed client"}</DialogTitle>
                <DialogDescription>
                  Trading account {viewing.account || "—"} · joined {fmtDate(viewing.joined)}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <Section title="Contact" items={[
                  { label: "Client Name", value: dash(viewing.name) },
                  { label: "Trading Account Number", value: dash(viewing.account) },
                  { label: "WhatsApp Number", value: viewing.whatsapp ? <a className="underline hover:text-primary" href={waLink(viewing.whatsapp)} target="_blank" rel="noreferrer">{viewing.whatsapp}</a> : "—" },
                  { label: "Email", value: viewing.email ? <a className="underline hover:text-primary" href={`mailto:${viewing.email}`}>{viewing.email}</a> : "—" },
                  { label: "Broker", value: dash(viewing.broker) },
                  { label: "Joined Date", value: fmtDate(viewing.joined) },
                ]} />
                <Section title="Status" items={[
                  { label: "Agreement Status", value: <Badge variant={statusVariant(viewing.agreement)}>{viewing.agreement}</Badge> },
                  { label: "Account Status", value: <Badge variant={statusVariant(viewing.accountStatus)}>{viewing.accountStatus}</Badge> },
                  { label: "VPS Status", value: <Badge variant={vpsVariant(vps)}>{vps}</Badge> },
                  { label: "Cancellation Date", value: fmtDate(viewing.cancellation) },
                ]} />
                <Section title="Deposits" items={[
                  { label: "Initial Deposit", value: money(viewing.initialDeposit) },
                  { label: "Additional Deposit", value: money(viewing.additionalDeposit) },
                  { label: "Total Deposit", value: <span className="text-base font-bold text-primary">{money(total(viewing))}</span> },
                ]} />
                <DepositHistory key={`deposit-${viewing.id}`} client={viewing} />
                <VpsHistory key={`vps-${viewing.id}`} client={viewing} />
                <Section title="Algo & VPS" items={[
                  { label: "Algo Fee Paid", value: <Badge variant={statusVariant(viewing.algoFeePaid)}>{viewing.algoFeePaid}</Badge> },
                  { label: "Last Payment Date", value: fmtDate(viewing.lastPayment) },
                  { label: "Next VPS Due Date", value: fmtDate(viewing.nextVps) },
                  { label: "VPS Charge", value: money(viewing.vpsCharge) },
                ]} />
                <Section title="Profit Share" items={[
                  { label: "Profit Period", value: dash(viewing.profitPeriod) },
                  { label: "Profit Share %", value: `${viewing.profitSharePct}%` },
                  { label: "Profit Settlement Date", value: fmtDate(viewing.profitSettlement) },
                ]} />
                <Section title="Referral" items={[
                  { label: "Referred Through", value: dash(viewing.referredThrough) },
                  { label: "Referral Commission %", value: `${viewing.referralPct}%` },
                ]} />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setViewing(null)}>Close</Button>
                <Button onClick={() => { setEditing({ ...viewing }); setViewing(null); }}><Pencil className="h-4 w-4" />Edit</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function vpsVariant(s: string): "default" | "secondary" | "destructive" {
  if (s === "Paid") return "default";
  if (s === "Overdue") return "destructive";
  return "secondary";
}

function Section({ title, items }: { title: string; items: { label: string; value: ReactNode }[] }) {
  return (
    <div className="rounded-lg border bg-muted/20 p-4">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-sidebar-primary">{title}</h3>
      <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {items.map((it) => (
          <div key={it.label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{it.label}</dt>
            <dd className="break-words text-sm font-medium text-foreground">{it.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Cell({ f, c }: { f: Field; c: Client }) {
  const v = c[f.key];
  let content: ReactNode = v === "" ? "—" : String(v);
  if (f.options && (f.key === "agreement" || f.key === "accountStatus" || f.key === "algoFeePaid")) content = <Badge variant={statusVariant(String(v))}>{String(v)}</Badge>;
  else if (f.type === "number") content = f.key.endsWith("Pct") ? `${v}%` : money(Number(v));
  return <TableCell className="whitespace-nowrap">{content}</TableCell>;
}
