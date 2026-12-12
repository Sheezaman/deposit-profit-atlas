import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Server, ArrowLeft, Pencil } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { loadPrivateRows } from "@/lib/dashboard-access";
import { toast } from "sonner";
import { getVpsClients, updateVpsPayment } from "@/lib/vps.functions";
import { VpsHistory } from "@/components/client-history";
import { localDate, vpsStatus } from "@/lib/vps-status";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-provider";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const vpsOptions = (userId: string | null) => queryOptions({ queryKey: ["vps-clients", userId], queryFn: () => loadPrivateRows(userId, () => getVpsClients()) });

export const Route = createFileRoute("/vps-management")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    return { userId: data.user?.id ?? null };
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(vpsOptions(context.userId)),
  pendingComponent: () => <div className="p-8 text-muted-foreground">Loading VPS details…</div>,
  errorComponent: ({ reset }) => {
    const router = useRouter();
    return <div className="p-8"><p>Couldn't load VPS details.</p><Button onClick={() => { router.invalidate(); reset(); }}>Try again</Button></div>;
  },
  notFoundComponent: () => <div className="p-8">VPS details not found.</div>,
  head: () => ({ meta: [
    { title: "VPS Management — SynthicatorX Algo" },
    { name: "description", content: "Manage client VPS fees, payment dates and status." },
    { property: "og:title", content: "VPS Management — SynthicatorX Algo" },
    { property: "og:description", content: "Manage client VPS fees, payment dates and status." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: VpsManagement,
});

type PaymentEdit = { id: string; name: string; monthlyFee: string; lastPaid: string; nextDue: string };
const money = (value: number) => "$" + value.toLocaleString("en-US", { maximumFractionDigits: 2 });
const dateLabel = (value: string | null) => value ? new Date(value + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";

function VpsManagement() {
  const { userId } = Route.useRouteContext();
  const { data: clients } = useSuspenseQuery(vpsOptions(userId));
  const qc = useQueryClient();
  const savePayment = useServerFn(updateVpsPayment);
  const [editing, setEditing] = useState<PaymentEdit | null>(null);
  const [today, setToday] = useState("");
  useEffect(() => {
    const refresh = () => setToday(localDate(new Date()));
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const save = useMutation({
    mutationFn: savePayment,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vps-clients"] });
      qc.invalidateQueries({ queryKey: ["clients"] });
      setEditing(null);
      toast.success("VPS details saved");
    },
    onError: () => toast.error("Couldn't save VPS details. Please try again."),
  });
  return (
    <div className="min-h-screen bg-background">
      <header className="px-4 pb-20 pt-8 sm:px-8" style={{ background: "var(--hero)" }}>
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 sm:flex-row">
          <div><h1 className="flex items-center gap-3 text-2xl font-bold sm:text-4xl"><Server className="shrink-0 text-primary" />VPS Management</h1><p className="mt-2 text-sm text-muted-foreground">VPS & Payments · SynthicatorX Algo</p></div>
          <div className="flex flex-wrap gap-2"><ThemeToggle /><Button asChild variant="secondary" size="sm"><Link to="/dashboard"><ArrowLeft />Dashboard</Link></Button></div>
        </div>
      </header>
      <main className="mx-auto -mt-14 max-w-7xl px-4 pb-12 sm:px-8">
        <section className="rounded-xl border bg-card shadow-sm">
          <div className="border-b p-5"><h2 className="text-lg font-semibold">VPS & Payments</h2><p className="mt-1 text-sm text-muted-foreground">Select a client to see their VPS payment history, add a payment, or update their monthly fee.</p></div>
          <Table>
            <TableHeader><TableRow>{["Client", "Monthly Fee", "Last Paid", "Next Due", "Status"].map((label) => <TableHead key={label} className="whitespace-nowrap">{label}</TableHead>)}</TableRow></TableHeader>
            <TableBody>
              {clients.map((client) => {
                const status = today ? vpsStatus(client.last_payment, client.next_vps, today) : null;
                return <TableRow key={client.id}>
                  <TableCell><button className="flex items-center gap-2 rounded-sm text-left font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2" aria-label={`View VPS history for ${client.name}`} onClick={() => setEditing({ id: client.id, name: client.name, monthlyFee: String(client.vps_charge), lastPaid: client.last_payment ?? "", nextDue: client.next_vps ?? "" })}>{client.name}<Pencil className="h-3 w-3 shrink-0" /></button>{client.account && <p className="mt-1 text-xs text-muted-foreground">{client.account}</p>}</TableCell>
                  <TableCell className="whitespace-nowrap font-semibold">{money(Number(client.vps_charge))}</TableCell>
                  <TableCell className="whitespace-nowrap">{dateLabel(client.last_payment)}</TableCell>
                  <TableCell className="whitespace-nowrap">{dateLabel(client.next_vps)}</TableCell>
                  <TableCell>{status ? <Badge variant={status === "Overdue" ? "destructive" : status === "Paid" ? "default" : "secondary"}>{status}</Badge> : "—"}</TableCell>
                </TableRow>;
              })}
              {clients.length === 0 && <TableRow><TableCell colSpan={5} className="py-12 text-center text-muted-foreground">{userId ? "No clients yet. Add a client from the dashboard to manage their VPS payments." : "Saved VPS payments are not shown in this preview."}</TableCell></TableRow>}
            </TableBody>
          </Table>
          <p className="border-t p-4 text-xs text-muted-foreground">Past due dates are Overdue. Recorded payments with a current due date are Paid. Missing dates are Pending.</p>
        </section>
      </main>
      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>{editing?.name} – VPS Management</DialogTitle><DialogDescription>{editing?.name} · Changes also appear in your client dashboard.</DialogDescription></DialogHeader>
          {editing && <VpsHistory key={editing.id} client={{ id: editing.id, name: editing.name, vpsCharge: Number(editing.monthlyFee), lastPayment: clients.find((c) => c.id === editing.id)?.last_payment ?? null, nextVps: clients.find((c) => c.id === editing.id)?.next_vps ?? null }} />}
          {editing && <form onSubmit={(event) => { event.preventDefault(); save.mutate({ data: { id: editing.id, monthlyFee: Number(editing.monthlyFee), lastPaid: clients.find((c) => c.id === editing.id)?.last_payment ?? null, nextDue: clients.find((c) => c.id === editing.id)?.next_vps ?? null } }); }} className="space-y-4">
            <div className="space-y-2"><Label htmlFor="monthly-fee">Monthly Fee</Label><Input id="monthly-fee" type="number" min="0" step="any" required value={editing.monthlyFee} onChange={(event) => setEditing({ ...editing, monthlyFee: event.target.value })} /></div>
            <DialogFooter><Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save"}</Button></DialogFooter>
          </form>}
        </DialogContent>
      </Dialog>
    </div>
  );
}