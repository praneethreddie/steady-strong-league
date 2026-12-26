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

## FitStake architecture
- Use TanStack Start routes with shared workspace providers and authenticated server functions; this keeps navigation consistent and private mutations verified.
- Keep wallet and attendance invariants in restricted transactional PostgreSQL functions; client validation alone cannot protect commitments or verification.
- Integrate the explicitly requested Sarvam service through server-only adapters and SARVAM_API_KEY with user consent; absent credentials must never produce fake AI output.
- Keep colours, radii and fonts as semantic tokens in src/styles.css and shared visual primitives (cards, rings, gauges, mini charts) in fitstake-ui.tsx, so screens stay consistent; charts plot only stored records.
- Manifest-only home-screen support; offline wallet and attendance actions are intentionally unsupported.
- Build chat surfaces from the AI Elements components in src/components/ai-elements and render assistant text with MessageResponse; hand-built bubbles showed raw markdown.
- Ringo's voice conversation is a browser turn loop (silence detection, then the Sarvam speech, chat and voice server functions) rather than a realtime call, keeping one consent, context and history path.
- Personal workout plans use authenticated server functions and owner-scoped exercise/completion tables, separate from attendance verification so checklist actions cannot affect league eligibility.
- Camera training runs pose detection in the browser with self-hosted files and @mediapipe/tasks-vision pinned to 0.10.35, serves the engine binary as a Lovable asset loaded by URL (importing .wasm breaks deploy and it exceeds the repo file limit), and counts reps with deterministic code in src/lib/training; newer releases send usage data to Google and camera data must stay on the device.
