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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## FreshMind architecture
- Keep the six product sections as TanStack file routes and reusable UI in `src/components/freshmind`; this keeps navigation shareable and presentation consistent.
- Keep typed synthetic fixtures and the replaceable demo provider in `src/lib/demo-data.ts`; future backend integration must replace the provider, not introduce browser-side forecasting.
- Real assistant calls Google Gemini with the owner-provided secret only in server execution; keep product and profile writes authenticated and owner-scoped.
- Keep the demonstration analytics provider separate from saved inventory; synthetic forecasts must never imply analysis of real rows.
- Expose public JSON Gemini analysis at `/api/gemini-analyze` as a TanStack server route using `GEMINI_API_KEY`, wildcard CORS and demo-only context, never private catalog/profile data; this stack does not deploy Edge Functions.
