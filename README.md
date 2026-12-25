# FitStake

A mobile-first fitness accountability web application for the Sarvam AI Year-End Hackathon. Compete on attendance consistency, not physique or workout intensity. **Every balance, deposit, refund and reward is simulated. No real payment gateway is connected.**

## Development

Use Bun: `bun install`, `bun run dev`, `bun run test --maxWorkers=2`. The Lovable environment supervises the preview server. `bun run build` creates the production output. TypeScript checks are supplied by Lovable after edits.

## Architecture

React 19, TypeScript, TanStack Start and Router, TanStack Query, Tailwind 4 and reusable shadcn controls. Routes are in `src/routes`; shared feature screens in `src/components`; validated server functions and pure rules in `src/lib`.

Lovable Cloud provides email/password accounts, PostgreSQL and private storage. Public initial reads use a publishable server client and narrow anonymous policies. Protected functions verify the caller through generated authentication middleware. Browser sessions attach a bearer through `src/start.ts`. Private Profile, Wallet, Attendance and Admin pages use a client-only protected layout. All private actions are independently authenticated on the server.

Schema history lives in `drizzle/migrations`. Do not hand-edit generated migrations or database types. App records: profiles, separate user_roles, gyms, gym_memberships, leagues, league_members, league_invitations, attendance_sessions, attendance_evidence, league_attendance, attendance_appeals, wallet_transactions, league_settlements, rewards, food_items, food_logs, nutrition_goals, coach_conversations, coach_messages, notifications and audit_logs.

## Implemented workflows

- Email signup, confirmation state, login, persistent sessions, sign-out, forgotten-password request and public recovery page.
- Optional onboarding information, private avatar, languages, gym preferences and optional nutrition targets.
- Personalized dashboard and isolated, explicitly labeled signed-out demonstration metrics.
- Public/private/group/1v1/gym league rules, multistep creation, draft publication, invitation code/link review, capacity/membership checks, joining and pre-start leaving.
- Transactional simulated commitment locking and refunds; complete-ledger balance aggregation.
- Fresh in-app entry and exit photo capture, on-demand precise GPS, geofence/accuracy validation, server timestamps and duration, one active session, unique evidence and per-league daily visit counting.
- Camera photo bytes are downloaded and hashed by the authenticated handler before a service-only attendance function runs; clients cannot invoke the final verification function directly.
- Session timer restoration, incomplete/rejected results and private appeals. Authorized review preserves mandatory dual evidence and minimum duration.
- Schedule-aware capped completion, tied ranks and fixed-schedule streaks that skip rest days. Flexible quotas show weekly attendance instead of a fabricated daily streak.
- One-time ended-league settlement and cancellation refunds. Qualifiers recover deposits and share forfeitures. When nobody qualifies, highest-consistency leaders share the whole forfeited pool equally; all-zero ties include everyone. Integer-paise remainder allocation is deterministic.
- Food search, sourced/estimated common Indian food records, quantity conversion, manual log/edit/delete, daily totals, recent seven-day history and optional targets.
- Persistent coach conversation interface, consent gates, multilingual text/voice adapters and user-confirmed food extraction.
- Gym submission/discovery, authorized gym-profile editing, gym/member approval, recent engagement counts and private evidence review. Users cannot assign roles to themselves.
- In-app transactional notifications plus deduplicated upcoming/workout reminders when the signed-in workspace is visited. These are not background push notifications.
- Desktop sidebar, mobile bottom navigation and manifest-only home-screen metadata. No service worker or offline transaction/attendance support.

## Sarvam setup (pending)

The user requested the plain server secret `SARVAM_API_KEY` and will supply it after the initial implementation. Add it in Project Settings → Secrets; never put it in frontend code, chat or the repository. Preview uses newly saved secrets; publish again for the published app.

Adapters use official API references read during implementation:
- https://docs.sarvam.ai/api/getting-started/quickstart
- https://docs.sarvam.ai/api-reference/chat/chat-completions-v2
- https://docs.sarvam.ai/api-reference/speech-to-text/transcribe
- https://docs.sarvam.ai/api-reference/text-to-speech/convert
- https://docs.sarvam.ai/api-reference/text/translate-text

Defaults: `sarvam-105b-conversations`, `saaras:v4`, `bulbul:v4-flash`, speaker `shubh_enhi_ads`. Optional server configuration: `SARVAM_LLM_MODEL`, `SARVAM_STT_MODEL`, `SARVAM_TTS_MODEL`, `SARVAM_TTS_SPEAKER`. Confirm current provider access and supported language/speaker combinations when the real key is available. Voice recordings stop at 28 seconds, below the documented 30-second REST transcription limit.

Without the key no provider call occurs and no canned answer is presented as AI. Manual workflows remain available. Consent is required before text, recordings or relevant fitness context is transmitted. Attendance photos and precise GPS are not sent to Sarvam. Live generation, transcription, speech and translation remain unverified until key setup. Full automatic interface translation and voice-assisted league creation are not implemented; current forms are in English with multilingual coach preparation.

## Demo and privacy

Signed-out dashboard examples use fictional Alex and illustrative progress, separate from actual authenticated records. Seeded leagues carry demo labels. The demo gym is not a verified gym and cannot validate real attendance. The generated workout image depicts a fictional athlete.

Nutrition estimates include preparation and serving assumptions. USDA generic-food references are approximate; dal, chapati, paneer, idli and dosa vary substantially by recipe/brand. These are not laboratory-verified values or dietary prescriptions. A larger catalog can replace records later.

Private evidence and avatars use owner-prefixed paths in private buckets. Detailed GPS is excluded from league views. Reviewers can access permitted gym/session evidence only; signed URLs expire. No facial recognition or background location tracking. This validates presence evidence, not exercise intensity, and cannot eliminate cheating.

## Verification completed

- 18 unit/routing tests cover dual evidence, GPS accuracy, geofence, duration, Haversine distance, eligibility, simulated reward examples, zero-completer leaders/ties, integer rounding, tied ranking, rest-day streaks and serving arithmetic.
- Browser checks passed desktop/mobile dashboard rendering, mobile overflow, league filtering/detail navigation and account-required joining.
- A temporary test account—not the owner’s account—completed onboarding and reload persistence, created/joined a league with a ₹500 simulated deposit, observed ₹2,000 remaining from ₹2,500, logged/edited/deleted meals with persistence, cancelled the test league and recovered ₹2,500, and signed out with protected wallet access redirected to sign-in.

## Pending and limitations

- Initial administrator/gym-owner assignment intentionally waits for the owner to identify an account. Trusted provisioning must write protected user_roles, never user metadata. Privileged workflows are not browser-tested with a real owner/admin.
- Real gym approval and physical camera/GPS quality must be checked on a real device. Successful real-gym dual check-in/out was not exercised because no verified real gym is available.
- Email delivery/confirmation and recovery-link delivery need a real inbox check; a temporary test session does not test mail delivery.
- Live Sarvam requires the user-supplied key and follow-up provider tests.
- The app shows bounded recent lists (100 leagues/transactions/notifications/sessions, 200 meal entries); aggregate balances and daily dashboard totals use the full ledger. A larger production deployment needs pagination for long histories and server-side weekly-history aggregates.
- Invite codes support shareable private invitations; individualized recipient delivery is not implemented. Achievement badges/social progress export are not yet implemented.
- League active state is derived by dates for joining/attendance; organizer actions support under-review and final settlement. No automatic background settlement.
- No PWA offline caching or push notifications. Mobile home-screen support varies by browser; native App Store/Google Play distribution is out of scope.
