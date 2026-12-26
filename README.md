# FitStake

**Show up. Build stronger habits. Your fit journey begins here.**

FitStake is a mobile-first fitness accountability web app created for the Sarvam AI Year-End Hackathon. It combines attendance-based challenges, nutrition logging, and a multilingual AI coach in a charcoal-and-lime interface.

The goal is consistency—not physique, weight loss, or workout intensity.

> **Simulated money only.** All credits, challenge commitments, refunds, and rewards are trial money. FitStake does not collect payments, offer cash withdrawals, or connect Razorpay or another payment gateway.

## Contents

- [What you can do](#what-you-can-do)
- [Quick walkthrough](#quick-walkthrough)
- [Challenge and wallet rules](#challenge-and-wallet-rules)
- [Attendance verification](#attendance-verification)
- [Nutrition and AI coach](#nutrition-and-ai-coach)
- [Technology and architecture](#technology-and-architecture)
- [Local development](#local-development)
- [Configuration and secrets](#configuration-and-secrets)
- [Accounts, administrators, and email](#accounts-administrators-and-email)
- [Privacy and security](#privacy-and-security)
- [Testing](#testing)
- [GitHub and publishing](#github-and-publishing)
- [Known limitations](#known-limitations)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)

## What you can do

| Area            | Features                                                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Accounts        | Email/password registration, sign-in, recovery, persistent sessions, and optional profile onboarding                           |
| Home            | Personal progress, league activity, nutrition summaries, and clearly separated signed-out examples                             |
| Leagues         | Public, private-group, 1v1, and gym-specific challenges; creation, invitations, joining, leaving, cancellation, and settlement |
| Wallet          | Persistent simulated credits, challenge commitments, refunds, rewards, and a transaction ledger                                |
| Attendance      | Fresh entry/exit photos, current location checks, session duration, persisted active sessions, and appeals                     |
| Nutrition       | Food search, serving conversion, manual meal logging/editing/deletion, daily totals, recent history, and optional targets      |
| AI Coach        | Formatted conversations, personal progress context, six language options, voice input, and response playback controls          |
| Gyms and review | Gym discovery/submission, membership approval, authorized gym management, and private attendance review                        |
| Notifications   | In-app transaction updates and deduplicated reminders generated when the signed-in workspace is visited                        |
| Layout          | Desktop sidebar, mobile bottom navigation, and home-screen manifest metadata                                                   |

Core navigation: **Home · Leagues · Nutrition · AI Coach · Profile**. Wallet, Attendance, and Admin also have dedicated pages; private pages require sign-in, and administrative actions require the appropriate role.

## Quick walkthrough

1. Create an account and confirm your email when prompted.
2. Sign in and complete your profile. Optional personal information and nutrition goals can be skipped.
3. Open **Wallet → Add credits**, choose **₹500**, **₹1,000**, or **₹2,500**, and confirm using the button labeled **simulated trial money**. No real payment is taken.
4. Browse or create a league and review its dates, schedule, minimum session duration, and simulated commitment before joining.
5. For real attendance, use an approved gym and capture both entry and exit evidence inside the app.
6. Log meals in **Nutrition** and optionally set your daily targets.
7. In **AI Coach**, choose a language, review the consent notice, and ask about your logged meals or challenge progress.

The signed-out dashboard and demo gyms are illustrative. They are not proof of real attendance or records belonging to an authenticated member.

## Challenge and wallet rules

### Joining and progress

- A 1v1 league allows at most two participants.
- Joining is subject to league status, dates, capacity, available simulated balance, and gym membership where applicable.
- Commitments are locked through transactional database operations, not only client-side checks.
- Attendance is counted against the agreed schedule or weekly quota; completion is capped so extra exercise does not create unlimited credit.
- Rest days do not break fixed-schedule streaks. Flexible schedules show weekly attendance instead of an invented daily streak.
- Equal consistency scores share ranks.

### Trial credits

Balances are stored as integer paise and displayed in rupees. The Add credits operation accepts only the three listed amounts, requires an authenticated account with a profile, and uses a request ID to avoid crediting the same retry twice.

Trial credits are for challenges only. There are no paid premium features or real-money checkout flows.

### Settlement

Qualifying finishers recover their simulated deposits and divide the forfeited pool from non-finishers. Settlement is protected against duplicate execution, and cancelled leagues refund commitments.

**Example:** Ten members commit ₹500 each. If eight qualify, each receives their ₹500 back plus ₹125 from the ₹1,000 forfeited pool.

If nobody qualifies, the participant with the highest schedule-aware consistency receives the simulated forfeited pool. Tied leaders divide it equally; an all-zero tie includes everyone. Integer-paise remainders are allocated deterministically.

Settlement is an organizer action; there is no automatic background settlement job.

## Attendance verification

A verified visit requires all of the following:

1. A fresh in-app entry photo.
2. A fresh in-app exit photo.
3. Current location evidence with acceptable accuracy.
4. Presence within the approved gym's geofence.
5. Server-recorded timestamps and the required minimum duration.

Entry alone does not verify a visit. The workflow prevents simultaneous active sessions and duplicate counting for a league/date. Closing the app does not reset an active session.

Authenticated server logic checks uploaded photo bytes before invoking the restricted final attendance operation. Reviewers handle appeals without bypassing the mandatory evidence and duration requirements.

**Important:** Demo gyms cannot validate real attendance. Location and photos support presence verification; they do not prove workout intensity or eliminate cheating. Successful physical check-in/out still needs validation at a real approved gym on a real device.

## Nutrition and AI coach

### Nutrition

Food records carry serving/preparation information and source or estimate labels. Logged portions drive calorie, protein, carbohydrate, and fat calculations. Common Indian foods can vary significantly by recipe and brand; estimates are not laboratory measurements or dietary prescriptions.

AI-extracted meals require user confirmation before saving. Manual logging remains available when AI is unavailable.

### Coach context

The coach receives the signed-in member's relevant records after consent, including:

- Profile preferences and optional nutrition targets.
- Joined league dates, days left, and schedule-aware workouts done/remaining.
- Logged meals from the last seven days and today's nutrition totals.
- Saved personal exercises, schedules, sets/reps targets, validated tutorial links, today's checklist marks, and the last seven days of checks for exercises still in the plan.
- Recent attendance status and session duration.
- Simulated wallet summaries and recent conversation messages.

Answers render through AI Elements and `MessageResponse`, so Markdown is displayed as formatted text rather than raw symbols. The coach uses a dumbbell identity and is instructed not to invent missing records, diagnose conditions, prescribe extreme diets, or recommend exercising through injury. No joined league should be described as “0 days left”; the coach should explain that no league is joined.

**Language choices:** English, Telugu, Hindi, Tamil, Kannada, and Malayalam. Most ordinary forms remain in English; this is not full automatic translation of the interface.

Ringo can review the current workout plan, explain what is scheduled or marked complete, suggest adjustments and share links from the free tutorial catalogue. Suggestions do not automatically save a plan or mark exercises complete: apply them in **Workouts**. Checklist marks are self-reported, never verified league attendance or measured reps. Unchecked exercises do not prove inactivity, and unscheduled days may be rest days. Camera training has no saved session history available to Ringo yet. Text and voice use the same fresh, owner-scoped planner context after consent.

### Sarvam status

The Sarvam key was saved in the connected project's secret settings, and live text replies were previously checked with a temporary test account. Secrets are not included in GitHub exports or fresh clones, so another environment needs its own configuration.

Voice input and playback controls and server adapters are implemented, but end-to-end voice behavior still needs a real-device check. Provider model/speaker availability can vary; the defaults below describe the code, not a guarantee of account access.

## Technology and architecture

| Layer                        | Technology                                                                   |
| ---------------------------- | ---------------------------------------------------------------------------- |
| Interface                    | React 19, TypeScript, reusable shadcn/Radix controls, Lucide icons, Motion   |
| Routing and server rendering | TanStack Start and TanStack Router                                           |
| Data coordination            | TanStack Query and authenticated server functions                            |
| Styling                      | Tailwind CSS 4 and semantic charcoal/lime tokens                             |
| Conversations                | AI Elements, Streamdown, and formatted message rendering                     |
| Backend                      | Lovable Cloud accounts, PostgreSQL, and private file storage                 |
| AI                           | Server-only Sarvam adapters for chat, transcription, speech, and translation |
| Tooling                      | Bun, Vite, ESLint, Prettier, and Vitest                                      |
| Database-rule tests          | PGlite temporary PostgreSQL instances                                        |

```text
Browser / mobile browser
  ├─ TanStack routes and shared workspace UI
  ├─ Session-aware queries and mutations
  └─ Authenticated server functions
       ├─ Lovable Cloud records and private storage
       ├─ Transactional wallet / attendance / settlement functions
       └─ Sarvam adapters — secret stays on the server
```

Private mutations authenticate independently of page access checks. Wallet and attendance invariants are enforced inside restricted PostgreSQL functions. Production server code targets a Cloudflare-compatible Worker runtime through the project's managed Vite configuration; do not assume a persistent Node.js server.

### Repository map

```text
src/
  routes/                 File-based pages and protected layout
  components/
    fitstake-*.tsx        Feature screens, shared shell, and workspace provider
    ai-elements/          Conversation and formatted-message controls
    ui/                   Reusable UI controls
  lib/
    fitstake.functions.ts Authenticated workspace reads and mutations
    sarvam.functions.ts   Consent-gated AI operations and context loading
    sarvam.server.ts      Server-only Sarvam HTTP adapter
    coach-context.ts      Record-to-coach context calculations
    fitness.ts            Shared fitness, money, and nutrition rules
  integrations/           Generated Cloud clients, auth helpers, and types
  test/                   Routing, fitness, coach, storage, and credits tests
  styles.css              Visual tokens and layouts
  start.ts                Request/session integration
  server.ts               Server-rendering entry wrapper
  router.tsx              Router setup
public/                   Favicon, robots file, and home-screen manifest
drizzle/migrations/       Managed schema and policy history
AGENTS.md                 Contributor and architecture instructions
roadmap.md                Current work and external prerequisites
```

## Local development

### Prerequisites

- Bun installed locally.
- A clone or downloaded copy of this repository.
- Valid configuration for the connected backend to exercise persistent features.
- A modern browser. Physical camera and location workflows also need permissions and a secure browser context.

### Install and start

Run these commands from the repository root:

```bash
bun install
bun run dev
```

Open the local address printed by Vite. In the Lovable workspace, the preview server is supervised by the platform and is available on port 8080; do not start a second server there.

A clone does **not** automatically provision accounts, tables, storage policies, server secrets, or the existing Cloud instance. Configure those through the project environment; the repository is not a standalone backend installer.

### Useful commands

| Command                       | Purpose                                        |
| ----------------------------- | ---------------------------------------------- |
| `bun run dev`                 | Start local development                        |
| `bun run test --maxWorkers=2` | Run the test suite with limited workers        |
| `bun run test:watch`          | Watch tests during development                 |
| `bun run lint`                | Run ESLint                                     |
| `bun run format`              | Format the project; this changes files         |
| `bun run build`               | Produce the production build                   |
| `bun run build:dev`           | Build using development mode                   |
| `bun run preview`             | Preview build output locally; not a deployment |

There is no dedicated `typecheck` package script. Lovable supplies build/typecheck feedback after edits; do not interpret the test command as a complete typecheck.

## Configuration and secrets

### Backend configuration

The generated integration reads these environment variable names:

| Variable                        | Use                                                   |
| ------------------------------- | ----------------------------------------------------- |
| `VITE_SUPABASE_URL`             | Browser-facing Cloud endpoint configuration           |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser publishable key; not an administrative secret |
| `SUPABASE_URL`                  | Server endpoint configuration                         |
| `SUPABASE_PUBLISHABLE_KEY`      | Server publishable client/auth configuration          |

These identifiers reflect the underlying client library; the app's managed backend is **Lovable Cloud**. Use configuration supplied for your environment. Never substitute guessed credentials or another project's values.

Some generated privileged helpers reference `SUPABASE_SERVICE_ROLE_KEY`. Lovable Cloud manages privileged execution; its service-role key and database password are not available for manual retrieval. Do not place a privileged credential in frontend code or try to obtain one from a dashboard.

Database migration configuration references `LOVABLE_DB_MIGRATION_URL` for platform-managed schema work. Do not run schema changes against the shared backend blindly or hand-edit generated migrations/types.

### Sarvam configuration

In Lovable, open **Project Settings → Secrets** and add `SARVAM_API_KEY` securely. If a secure secret-entry card is shown in chat, enter the value there—not as an ordinary message.

| Server variable      | Code default / purpose                         |
| -------------------- | ---------------------------------------------- |
| `SARVAM_API_KEY`     | Required private Sarvam credential; no default |
| `SARVAM_LLM_MODEL`   | `sarvam-105b-conversations`                    |
| `SARVAM_STT_MODEL`   | `saaras:v4`                                    |
| `SARVAM_TTS_MODEL`   | `bulbul:v4-flash`                              |
| `SARVAM_TTS_SPEAKER` | `shubh_enhi_ads`                               |

Never give these private variables a `VITE_` prefix. Do not commit secret values, paste them into chat, or include them in logs. Protect any local secret file from version control before writing credentials to it.

Saved secrets are available to preview; republish for the published app to receive secret changes. Without the key, the app does not present a canned answer as real AI and manual tools remain available. The connection indicator checks key presence, not provider health.

Sarvam API references:

- [Getting started](https://docs.sarvam.ai/api/getting-started/quickstart)
- [Chat completions](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2)
- [Speech to text](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe)
- [Text to speech](https://docs.sarvam.ai/api-reference/text-to-speech/convert)
- [Translation](https://docs.sarvam.ai/api-reference/text/translate-text)

## Accounts, administrators, and email

- Register normally; do not create or confirm authentication accounts by editing system account rows.
- Administrative permissions belong in the protected `user_roles` table—not editable profile fields or user metadata.
- The first administrator must register before trusted provisioning grants the role. This README deliberately does not publish the owner's nominated email address.
- Gym-owner and administrator actions require authorized provisioning; users cannot grant themselves roles.
- The project name is **FitStake**. Custom verification-email wording such as **“Your fit journey begins here”** requires an email domain the owner controls and email configuration in Lovable.
- Delivery, confirmation, and password-recovery links must be checked in a real inbox. Project naming alone is not proof that a correctly branded email arrived.

## Privacy and security

- Attendance evidence and avatars are stored in private buckets with owner-prefixed paths.
- File-read policies restrict access to the uploader. Attendance evidence also has a dedicated path for administrators and that gym's authorized owner, linked to the actual evidence/session records.
- Private evidence is opened through expiring signed URLs.
- Detailed GPS and attendance photos are excluded from the coach context. Consent notices cover messages, recordings, meals, and relevant fitness progress used by AI.
- There is no facial recognition, continuous background location tracking, or public evidence gallery.
- Page guards are supplemented by authenticated server handlers and database access policies.
- Financial operations use simulated integer-paise amounts and transactional rules, including duplicate-safe trial-credit requests and settlement protections.

This is a description of implemented safeguards, not a compliance certification or a guarantee that every attack is prevented. Review permissions, dependencies, and data exposure before a production launch.

## Testing

```bash
bun run test --maxWorkers=2
```

The suite includes:

| File                             | Coverage                                                                                                                             |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `src/test/fitness.test.ts`       | Evidence requirements, GPS/geofence/duration checks, distance, eligibility, pool distribution, ties, streaks, and serving arithmetic |
| `src/test/app-routing.test.tsx`  | Application routing behavior                                                                                                         |
| `src/test/coach-context.test.ts` | League timing, workout counts, logged nutrition, and missing-league context                                                          |
| `src/test/file-access.test.ts`   | Owner/reviewer/stranger file visibility using temporary PostgreSQL policies                                                          |
| `src/test/trial-credits.test.ts` | Allowed credit amounts, authentication requirements, and duplicate-safe retries                                                      |

Previous browser checks exercised account onboarding, simulated commitments/refunds, trial-credit persistence, meal edits/deletion, protected-page redirects, formatted coach replies using a logged meal, and mobile/desktop overflow checks. These are historical checks—not a substitute for rerunning validation after changes.

Temporary database tests do not prove a real user's permissions in the deployed app. Real-device camera/location, voice behavior, privileged review, and email delivery need separate end-to-end checks.

## GitHub and publishing

### Connect GitHub

1. In Lovable, open **Project settings → Git**, or **+ → Project → GitHub**.
2. Connect the intended GitHub account or organization and authorize the project connection.
3. Lovable creates a new private repository for the project and syncs the selected branch.
4. Confirm the connected repository and sync status in those settings.

Git sync cannot attach this project to an already-existing repository. Provider API access is separate from the project Git connection. Connecting or switching the synced branch is a Lovable UI action, not an app feature or a chat-driven `git push`.

Keep the connected branch working. Avoid force-pushes or rewriting already-published Git history. See `AGENTS.md` before making repository changes.

### Publish the app

Use **Publish** in Lovable to deploy the web app. Saving code or syncing GitHub does **not** publish it. After changing server secrets, publish again for the live app to receive them.

The preview and published app share this project's Cloud backend. Do not use the live shared records as disposable test data. Git sync does not apply database migrations or deploy Cloud functions; backend changes must be managed explicitly through Lovable.

Self-hosting requires deployment-compatible server configuration, environment variables, and a separately arranged backend. A source download alone does not include the managed database contents or private secrets.

## Known limitations

- Real money, Razorpay, cash withdrawals, paid memberships, and real-money prizes are intentionally unsupported.
- First-administrator provisioning waits for the nominated account to register; real privileged workflows need account-based verification.
- Real gym approval and physical camera/GPS validation remain prerequisites for real attendance testing.
- Voice input/playback still needs a real-device test. Recordings stop at 28 seconds in the current interface.
- Custom email branding requires an owner-controlled email domain; real-inbox confirmation/recovery delivery needs checking.
- The home-screen manifest does not implement an offline app. There is no service worker, offline attendance/wallet support, or web push.
- Reminders run when the signed-in workspace is visited, not as background push jobs.
- Recent-history queries are bounded. Larger deployments need pagination and appropriately scoped aggregate/history queries; the coach's recent context is not an unlimited historical archive.
- Private invitation codes/links exist; individualized recipient email delivery is not implemented.
- Full automatic interface translation, voice-assisted league creation, achievement badges, and social progress export are not implemented.

See [roadmap.md](roadmap.md) for tracked prerequisites. This repository describes a web app; it does not contain a native App Store or Google Play release.

## Troubleshooting

| Symptom                                    | What to check                                                                                                                          |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| Coach says setup is pending                | Confirm `SARVAM_API_KEY` is saved in the correct project's server secrets; republish after changes for the live app                    |
| Coach looks connected but replies fail     | The indicator only checks key presence. Check provider access/model configuration and server errors without exposing credentials       |
| Coach cannot describe a meal               | Confirm the meal was saved on the same account and within the recent context window; unlogged food is unknown                          |
| No league days/workouts appear             | Join a league and check its dates. No league record is different from an ended league                                                  |
| Attendance is rejected                     | Check gym approval, camera/location permissions, GPS accuracy, geofence, both photos, and minimum duration                             |
| Wallet amount appears unchanged            | Confirm the Add credits request succeeded and review the ledger; retries with the same request ID intentionally do not add money twice |
| Admin tools are missing                    | The registered account needs a trusted role assignment; changing profile metadata will not grant access                                |
| Verification email has unexpected branding | Check the project name and email-domain/template configuration, then test a newly sent message in a real inbox                         |
| Local clone cannot load records            | Verify backend configuration; installing packages alone does not recreate Cloud resources                                              |
| Changes are absent from GitHub             | Inspect Project settings → Git for the connected repository, selected branch, and sync status                                          |
| Published app lacks preview changes        | Publish again; GitHub sync and preview updates are not deployment                                                                      |

## Contributing

1. Read [AGENTS.md](AGENTS.md) and the relevant feature code before changing it.
2. Keep the simulated-money, privacy, attendance, and consent rules intact.
3. Use existing TanStack routes, shared controls, and authenticated server functions.
4. Request managed database changes through Lovable; do not rewrite migration history or generated types.
5. Add a focused test when changing a rule that determines eligibility, verification, balances, rewards, or calculations.
6. Run relevant tests and lint, review build feedback, and exercise affected user flows.
7. Keep secrets and private user records out of commits, screenshots, and documentation.

**FitStake is about showing up consistently, with honest progress and safe, simulated challenges.**
