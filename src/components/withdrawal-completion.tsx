import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { completeExampleWithdrawal } from "@/lib/withdrawals.functions";
import { completeWithdrawalSchema, profitSplit, withdrawalNumber, type WithdrawalClient, type WithdrawalRecord } from "@/lib/withdrawals";
import { withdrawalDate, withdrawalMoney } from "./withdrawal-shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function WithdrawalCompletion({ client, record, today, close }: { client: WithdrawalClient; record: WithdrawalRecord; today: string; close: () => void }) {
  const [form, setForm] = useState({ actual: today, gross: "", net: "", received: "", reference: "", notes: "", confirmed: false });
  const [error, setError] = useState("");
  const qc = useQueryClient();
  const complete = useServerFn(completeExampleWithdrawal);
  const mutation = useMutation({
    mutationFn: complete,
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["withdrawals"] }); close(); toast.success("Withdrawal completed. Next monthly withdrawal created."); },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't complete the withdrawal. Please try again."),
  });
  const parsedNet = completeWithdrawalSchema.shape.net.safeParse(Number(form.net));
  const split = form.net !== "" && parsedNet.success ? profitSplit(parsedNet.data) : null;
  const update = (key: "actual" | "gross" | "net" | "received" | "reference" | "notes", value: string) => setForm({ ...form, [key]: value });
  return <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
    <DialogHeader><DialogTitle>Mark Withdrawal as Successful</DialogTitle><DialogDescription>Confirm actual recorded profit and receipt. No profit is assumed or guaranteed.</DialogDescription></DialogHeader>
    <form className="space-y-5" onSubmit={(e) => {
      e.preventDefault(); setError("");
      const result = completeWithdrawalSchema.safeParse({ clientId: client.id, joined: record.joined_date, number: record.withdrawal_number, scheduled: record.scheduled_date, actual: form.actual, gross: Number(form.gross), net: Number(form.net), received: Number(form.received), reference: form.reference, notes: form.notes, confirmed: form.confirmed });
      if (!result.success) { setError(result.error.issues[0]?.message ?? "Check the withdrawal details."); return; }
      mutation.mutate({ data: result.data });
    }}>
      <dl className="grid gap-3 rounded-lg border bg-muted/30 p-4 sm:grid-cols-3">
        <div><dt className="text-xs text-muted-foreground">Client Name</dt><dd className="break-words font-medium">{client.name}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Withdrawal Number</dt><dd className="font-medium">{withdrawalNumber(record.withdrawal_number)}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Scheduled Date</dt><dd className="font-medium">{withdrawalDate(record.scheduled_date)}</dd></div>
      </dl>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="withdrawal-actual">Actual Withdrawal Date</Label><Input id="withdrawal-actual" type="date" min={record.scheduled_date} max={today} required value={form.actual} onChange={(e) => update("actual", e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="withdrawal-gross">Total Profit Generated</Label><Input id="withdrawal-gross" type="number" min="0" step="0.01" required placeholder="Actual gross profit" value={form.gross} onChange={(e) => update("gross", e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="withdrawal-net">Actual Net Profit</Label><Input id="withdrawal-net" type="number" min="0" step="0.01" required placeholder="After costs and deductions" value={form.net} onChange={(e) => update("net", e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="withdrawal-received">Amount Received by Company</Label><Input id="withdrawal-received" type="number" min="0" step="0.01" required value={form.received} onChange={(e) => update("received", e.target.value)} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/30 p-4">
        <div><p className="text-xs text-muted-foreground">Client Profit Share (50%)</p><p className="mt-1 font-bold">{withdrawalMoney(split?.client ?? null)}</p></div>
        <div><p className="text-xs text-muted-foreground">Company Profit Share (50%)</p><p className="mt-1 font-bold text-primary">{withdrawalMoney(split?.company ?? null)}</p></div>
        <p className="col-span-2 text-xs text-muted-foreground">Calculated from actual net profit only. Any indivisible cent goes to the client, keeping the total exact.</p>
      </div>
      <div className="space-y-2"><Label htmlFor="withdrawal-reference">Payment Reference</Label><Input id="withdrawal-reference" maxLength={200} value={form.reference} onChange={(e) => update("reference", e.target.value)} /></div>
      <div className="space-y-2"><Label htmlFor="withdrawal-notes">Notes</Label><Textarea id="withdrawal-notes" maxLength={5000} value={form.notes} onChange={(e) => update("notes", e.target.value)} /></div>
      <div className="flex items-start gap-3"><Checkbox id="withdrawal-confirm" checked={form.confirmed} onCheckedChange={(v) => setForm({ ...form, confirmed: v === true })} /><Label htmlFor="withdrawal-confirm" className="leading-5">I confirm the actual profit, 50% split and amount received are correct.</Label></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <DialogFooter><Button type="button" variant="outline" disabled={mutation.isPending} onClick={close}>Cancel</Button><Button type="submit" disabled={!form.confirmed || mutation.isPending}>{mutation.isPending ? "Saving…" : "Confirm Successful Withdrawal"}</Button></DialogFooter>
    </form>
  </DialogContent>;
}
