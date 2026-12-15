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

## Project rules
- The visitor introduction lives at / and the session-aware collection at /decks; study flows return to /decks — keeps visitor navigation separate from study data.
- AccountProvider owns the single root auth listener and account-scoped browser caches; decks/history retain their original guest keys, and explicit one-time browser import leaves guest originals intact — prevents account switching from exposing or overwriting another collection.
- Private account/profile reads and workspace writes use authenticated server functions and owner-only RLS; workspace revision checks plus three-way reconciliation reject concurrent same-deck edits — preserves cross-device updates without silent overwrites.
- Spaced repetition logic lives in src/lib/srs.ts with tests in src/test/srs.test.ts — keep rules testable.
- File text extraction (pdfjs, mammoth, Tesseract OCR for slide images) runs in the browser in src/lib/extract.ts via dynamic import; each source's extracted text is editable and included in saved deck sourceText — keeps SSR safe and quizzes grounded in the same materials.
- AI calls go through src/lib/ai.server.ts (strict json_schema on Responses) — one place for error mapping.
- Material diagrams are generated alongside flashcards, validated against source quotations in src/lib/diagrams.ts, and saved as an optional deck field — keeps existing decks compatible and avoids separate paid generation requests.
- Daily study history is recorded by src/lib/history.ts on each answer and syncs atomically with deck progress in account workspaces; reconcile adds only unsynced review deltas — avoids double-counting across devices.
- Normalize optional deck fields at the workspace schema boundary by omitting undefined properties — keeps old decks compatible with exact optional types without weakening application models.
- Keep /auth and /account as public session-aware pages with private operations behind authenticated server functions — account links resolve without SSR session gates.

- Sitemap URLs derive from required route staticData.sitemap decisions; include public discovery pages only and exclude personal collections, account flows, and study records — prevents private URLs being advertised to crawlers.
- Arcade-game rules live in src/lib/arcade.ts with tests beside the existing study tests; /game/$id uses saved cards without changing mastery or making AI requests — keeps games grounded and study progress separate.
- The shared header logo and browser icon use public/favicon.svg — keeps the playful flashcard artwork consistent across pages and tabs.
