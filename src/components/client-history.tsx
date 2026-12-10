import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { depositTotals, nextCoverage, vpsSummary, type DepositKind } from "@/lib/history";
import { localDate, vpsStatus } from "@/lib/vps-status";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const money = (n: number) => "$" + n.toLocaleString("en-US", { maximumFractionDigits: 2 });
const fmt = (s: string) => new Date(`${s}T00:00:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
const short = (s: string) => new Date(`${s}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });

function useRefresh(clientId: string) {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["clients"] });
    qc.invalidateQueries({ queryKey: ["vps-clients"] });
    qc.invalidateQueries({ queryKey: ["deposits", clientId] });
    qc.invalidateQueries({ queryKey: ["vps-payments", clientId] });
  };
}

export type DepositClient = { id: string; joined: string | null; initialDeposit: number; additionalDeposit: number };

export function DepositHistory({ client }: { client: DepositClient }) {
  const refresh = useRefresh(client.id);
  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["deposits", client.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("deposits").select("*").eq("client_id", client.id).order("deposit_date").order("created_at");
      if (error) throw error;
      return data.map((d) => ({ ...d, amount: Number(d.amount), kind: d.kind as DepositKind }));
    },
  });
  const today = localDate(new Date());
  const [form, setForm] = useState({ date: today, amount: "", kind: "" as DepositKind | "" });
  const kind: DepositKind = form.kind || (rows.length === 0 && client.initialDeposit === 0 ? "Initial" : "Additional");

  const sync = async (list: { amount: number; kind: DepositKind }[]) => {
    const t = depositTotals(list);
    const { error } = await supabase.from("clients").update({ initial_deposit: t.initial, additional_deposit: t.additional }).eq("id", client.id);
    if (error) throw error;
  };
  const add = useMutation({
    mutationFn: async () => {
      const amount = Number(form.amount);
      const fresh: { client_id: string; deposit_date: string; amount: number; kind: DepositKind }[] = [];
      // Keep amounts typed before the history existed, so totals never drop.
      if (rows.length === 0) {
        if (client.initialDeposit > 0) fresh.push({ client_id: client.id, deposit_date: client.joined || form.date, amount: client.initialDeposit, kind: "Initial" });
        if (client.additionalDeposit > 0) fresh.push({ client_id: client.id, deposit_date: client.joined || form.date, amount: client.additionalDeposit, kind: "Additional" });
      }
      fresh.push({ client_id: client.id, deposit_date: form.date, amount, kind });
      const { error } = await supabase.from("deposits").insert(fresh);
      if (error) throw error;
      await sync([...rows, ...fresh]);
    },
    onSuccess: () => { refresh(); setForm({ date: today, amount: "", kind: "" }); toast.success("Deposit added"); },
    onError: () => toast.error("Couldn't add the deposit"),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("deposits").delete().eq("id", id);
      if (error) throw error;
      await sync(rows.filter((r) => r.id !== id));
    },
    onSuccess: () => { refresh(); toast.success("Deposit removed"); },
    onError: () => toast.error("Couldn't remove the deposit"),
  });

  const t = rows.length ? depositTotals(rows) : { initial: client.initialDeposit, additional: client.additionalDeposit, total: client.initialDeposit + client.additionalDeposit };
  return (
    <div className="rounded-lg border bg-muted/20 p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-sidebar-primary">Deposit History</h3>
        <Badge variant="secondary">{rows.length} {rows.length === 1 ? "deposit" : "deposits"}</Badge>
      </div>
      {isLoading ? <p className="mt-3 text-sm text-muted-foreground">Loading…</p> : rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">No deposits recorded yet. Add one below — any amount already entered on the client is kept as its first entry.</p>
      ) : (
        <ul className="mt-3 divide-y">
          {rows.map((r) => (
            <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 py-2">
              <div className="min-w-0"><p className="text-sm font-medium">{fmt(r.deposit_date)}</p><p className="text-xs text-muted-foreground">{r.kind}</p></div>
              <p className="text-sm font-semibold">{money(r.amount)}</p>
              <Button size="icon" variant="ghost" aria-label={`Remove deposit of ${money(r.amount)} on ${fmt(r.deposit_date)}`} onClick={() => confirm("Remove this deposit?") && remove.mutate(r.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </li>
          ))}
        </ul>
      )}
      <dl className="mt-3 grid grid-cols-3 gap-2 border-t pt-3 text-sm">
        <div><dt className="text-xs text-muted-foreground">Initial</dt><dd className="font-medium">{money(t.initial)}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Additional</dt><dd className="font-medium">{money(t.additional)}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Total</dt><dd className="font-bold text-primary">{money(t.total)}</dd></div>
      </dl>
      <form className="mt-3 grid gap-2 border-t pt-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
        <div className="space-y-1"><Label htmlFor={`dep-date-${client.id}`}>Deposit date</Label><Input id={`dep-date-${client.id}`} type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
        <div className="space-y-1"><Label htmlFor={`dep-amt-${client.id}`}>Deposit amount</Label><Input id={`dep-amt-${client.id}`} type="number" min="0.01" step="any" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
        <div className="space-y-1"><Label htmlFor={`dep-kind-${client.id}`}>Deposit type</Label>
          <select id={`dep-kind-${client.id}`} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm" value={kind} onChange={(e) => setForm({ ...form, kind: e.target.value as DepositKind })}>
            <option>Initial</option><option>Additional</option>
          </select>
        </div>
        <Button type="submit" disabled={add.isPending}><Plus className="h-4 w-4" />Add Deposit</Button>
      </form>
    </div>
  );
}

export type VpsClient = { id: string; name: string; vpsCharge: number; lastPayment: string | null; nextVps: string | null };

export function VpsHistory({ client }: { client: VpsClient }) {
  const refresh = useRefresh(client.id);
  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["vps-payments", client.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("vps_payments").select("*").eq("client_id", client.id).order("paid_on").order("created_at");
      if (error) throw error;
      return data.map((p) => ({ ...p, amount: Number(p.amount) }));
    },
  });
  const today = localDate(new Date());
  const [form, setForm] = useState({ paidOn: today, amount: "" });

  const sync = async (list: { paid_on: string; coverage_end: string }[]) => {
    const s = vpsSummary(list);
    const { error } = await supabase.from("clients").update({ last_payment: s.lastPaid, next_vps: s.nextDue }).eq("id", client.id);
    if (error) throw error;
  };
  const add = useMutation({
    mutationFn: async () => {
      const cov = nextCoverage(rows, rows.length ? null : client.nextVps, form.paidOn);
      const entry = { client_id: client.id, paid_on: form.paidOn, amount: Number(form.amount || client.vpsCharge), coverage_start: cov.start, coverage_end: cov.end };
      const { error } = await supabase.from("vps_payments").insert(entry);
      if (error) throw error;
      await sync([...rows, entry]);
    },
    onSuccess: () => { refresh(); setForm({ paidOn: today, amount: "" }); toast.success("VPS payment added"); },
    onError: () => toast.error("Couldn't add the VPS payment"),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("vps_payments").delete().eq("id", id);
      if (error) throw error;
      const left = rows.filter((r) => r.id !== id);
      if (left.length) await sync(left);
    },
    onSuccess: () => { refresh(); toast.success("VPS payment removed"); },
    onError: () => toast.error("Couldn't remove the VPS payment"),
  });

  const summary = rows.length ? vpsSummary(rows) : { lastPaid: client.lastPayment, nextDue: client.nextVps };
  const status = vpsStatus(summary.lastPaid, summary.nextDue, today);
  const variant = status === "Paid" ? "default" : status === "Overdue" ? "destructive" : "secondary";
  const totalPaid = rows.reduce((s, r) => s + r.amount, 0);
  return (
    <div className="rounded-lg border bg-muted/20 p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-sidebar-primary">VPS Payment History</h3>
        <Badge variant="secondary">{rows.length} {rows.length === 1 ? "payment" : "payments"}</Badge>
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="min-w-0"><p className="text-xs text-muted-foreground">Next VPS due date</p><p className="text-2xl font-bold text-primary">{summary.nextDue ? fmt(summary.nextDue) : "—"}</p></div>
        <Badge variant={variant}>{status}</Badge>
      </div>
      {isLoading ? <p className="mt-3 text-sm text-muted-foreground">Loading…</p> : rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">No VPS payments recorded yet.</p>
      ) : (
        <ul className="mt-3 divide-y border-t">
          {rows.map((r) => (
            <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 py-2">
              <div className="min-w-0"><p className="text-sm font-medium">{fmt(r.paid_on)}</p><p className="text-xs text-muted-foreground">Coverage: {short(r.coverage_start)} – {short(r.coverage_end)}</p></div>
              <div className="text-right"><p className="text-sm font-semibold">{money(r.amount)}</p><Badge variant="default" className="mt-1">Paid</Badge></div>
              <Button size="icon" variant="ghost" aria-label={`Remove VPS payment on ${fmt(r.paid_on)}`} onClick={() => confirm("Remove this VPS payment?") && remove.mutate(r.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </li>
          ))}
        </ul>
      )}
      <dl className="mt-3 grid grid-cols-2 gap-2 border-t pt-3 text-sm">
        <div><dt className="text-xs text-muted-foreground">Total VPS Payments</dt><dd className="font-bold">{money(totalPaid)}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Monthly fee</dt><dd className="font-medium">{money(client.vpsCharge)}</dd></div>
      </dl>
      <form className="mt-3 grid gap-2 border-t pt-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
        <div className="space-y-1"><Label htmlFor={`vps-date-${client.id}`}>Paid on</Label><Input id={`vps-date-${client.id}`} type="date" required value={form.paidOn} onChange={(e) => setForm({ ...form, paidOn: e.target.value })} /></div>
        <div className="space-y-1"><Label htmlFor={`vps-amt-${client.id}`}>Amount paid</Label><Input id={`vps-amt-${client.id}`} type="number" min="0" step="any" placeholder={String(client.vpsCharge)} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
        <Button type="submit" disabled={add.isPending}><Plus className="h-4 w-4" />Add VPS Payment</Button>
      </form>
      <p className="mt-2 text-xs text-muted-foreground">Each payment covers one month, continuing from the previous one.</p>
    </div>
  );
}
