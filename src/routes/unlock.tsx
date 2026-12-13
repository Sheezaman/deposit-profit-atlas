import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { LockKeyhole } from "lucide-react";
import { unlockSite } from "@/lib/gate.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/theme-provider";

export const Route = createFileRoute("/unlock")({
  head: () => ({ meta: [
    { title: "Unlock Dashboard — SynthicatorX Algo" },
    { name: "description", content: "Enter your shared password to open the client dashboard. No account sign-up." },
    { property: "og:title", content: "Unlock Dashboard — SynthicatorX Algo" },
    { property: "og:description", content: "Private client dashboard. No account sign-up." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: Unlock,
});

function Unlock() {
  const unlock = useServerFn(unlockSite);
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return <main className="flex min-h-screen items-center justify-center bg-background px-4" style={{ background: "var(--hero)" }}>
    <div className="absolute right-4 top-4"><ThemeToggle /></div>
    <section className="w-full max-w-sm rounded-2xl border bg-card p-7 shadow-lg">
      <LockKeyhole className="mb-5 h-8 w-8 text-primary" />
      <p className="text-sm font-medium text-primary">SynthicatorX Algo</p>
      <h1 className="mt-2 text-2xl font-bold">Unlock your dashboard</h1>
      <p className="mt-2 text-sm text-muted-foreground">One password for your clients and payment history. No account or sign-up needed.</p>
      <form className="mt-6 space-y-4" onSubmit={async (event) => {
        event.preventDefault();
        const password = String(new FormData(event.currentTarget).get("password") ?? "");
        setError(""); setBusy(true);
        try {
          const result = await unlock({ data: { password } });
          if (result.ok) await navigate({ to: "/dashboard", replace: true });
          else setError("Incorrect password. Please try again.");
        } catch { setError("Couldn't unlock the dashboard. Please try again."); }
        finally { setBusy(false); }
      }}>
        <div className="space-y-2"><Label htmlFor="dashboard-password">Dashboard password</Label><Input id="dashboard-password" name="password" type="password" autoComplete="current-password" required maxLength={512} /></div>
        {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
        <Button className="w-full" type="submit" disabled={busy}>{busy ? "Unlocking…" : "Unlock Dashboard"}</Button>
      </form>
    </section>
  </main>;
}