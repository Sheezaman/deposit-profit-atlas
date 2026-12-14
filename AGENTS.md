<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Decisions
- VPS Management projects the public example clients' VPS charge and payment dates rather than duplicating records; browser-local mutations invalidate both client and VPS queries to keep views consistent.
- ThemeProvider owns the app-wide dark/light appearance via root CSS classes and a preference cookie; keep both palettes royal blue and use semantic colour tokens so all screens follow the selection.
- Client records live in the Lovable Cloud `clients` table, scoped per user via RLS on user_id — client data is private.
- Dashboard and VPS pages are public and use fictional example records stored only in the current browser; they never call the private saved-record server functions. `/`, legacy `/auth`, and `/unlock` redirect to `/dashboard`. The retained private server functions still require the server-verified shared-password session and fixed workspace owner, preserving RLS for direct API access.

- VPS payer is stored on each payment as nullable `who_paid`; new payments validate Client/Admin, while legacy nulls show Not recorded to avoid inventing a payer.

- Withdrawal Management uses `withdrawals.ts` for joining-date-anchored monthly anniversaries, actual-net-profit splits and statuses; keep independent client schedules and immutable completed history.
- Example withdrawals persist in Cloud `withdrawal_records`, scoped by a server-minted encrypted browser workspace cookie; public handlers never use private client owners or accept workspace identity from input. Example client_id links to browser example clients rather than the private clients table.
- Withdrawal completion uses one service-role-only SECURITY INVOKER RPC with a per-workspace/client transaction lock and unique sequence number; complete the current record and create the next anniversary atomically. Never grant direct public access to the example withdrawal table or RPC.
- Withdrawal filters/search live in URL state, and client mutations invalidate withdrawal queries so deleted or changed example clients cannot leave stale visible schedules.
- Withdrawal profit cards use completed records for current clients: recorded net profit before splitting, actual company receipts, and recorded client shares; keep totals independent of table filters to avoid misrepresenting overall settlements.
- Dashboard overview calculations stay in `dashboard-overview.ts`; company revenue uses only completed withdrawal receipts, while VPS totals stay separate, so both company receipt cards remain consistent.
