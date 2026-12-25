# FitStake implementation plan

## Outcome
Create a functional, mobile-first fitness accountability web app for the Sarvam AI Year-End Hackathon. Deliver connected workflows with persistent records, not a landing page or disconnected mockups. The starting project contains no app source; first scaffold the supported TanStack Start web app, then enable Lovable Cloud.

All deposits, balances, refunds and rewards remain explicitly simulated. No real payment integration.

## Visual direction
Use charcoal surfaces, lime-green accents, white typography, restrained borders, bold compact statistics and subtle motion. Mobile navigation: Home, Leagues, Nutrition, AI Coach and Profile, fixed at the bottom; desktop uses a sidebar. Provide readable progress rings, schedule calendars, accessible controls and loading, empty, permission-denied and failure states.

## Implementation order

### 1. Structure, accounts and onboarding
- Scaffold React/TypeScript with TanStack Start, Tailwind and reusable UI elements.
- Enable Lovable Cloud and email/password sign-in; implement registration, email-confirmation state, login, logout, persistent sessions and protected pages.
- Provide forgot-password and public reset-password workflows; do not silently enable automatic email confirmation.
- Create owner-controlled profiles, automatic profile creation and onboarding for display name, language, experience, workout frequency, goals and preferred gym. Avatar, measurements and dietary details are optional and skippable.
- Ask the required profile-data confirmation before writing authentication code; the brief already requests profile data, so recommend profiles.

### 2. Persistent records and security
- Create the requested profile, gym, membership, league, invitation, attendance, appeal, wallet, settlement, reward, food, nutrition, coach, notification and audit records.
- Add separate user roles and explicit league schedule/rule records where needed for authorization and agreed attendance requirements.
- Enforce owner-only access to sensitive user records, member-only private leagues and gym-scoped owner permissions. Public participant views expose only approved display information and consistency statistics.
- Create private storage for attendance evidence and avatars, with scoped access and short-lived authorized evidence viewing. Keep detailed GPS out of public views.
- Validate every mutation on the server and client. Privileged state changes are transactional, auditable and unavailable through direct client table edits.

### 3. Dashboard and demonstration
- Show actual profile, schedule, active league, attendance, streak, rank, simulated commitment, reward estimate, nutrition totals and upcoming events.
- New accounts get genuine empty states, not manufactured achievements.
- Include clearly labeled demo leagues and sample history in an isolated demonstration context; no fabricated verified activity on normal accounts.
- Include a development-only configurable demo gym. Never mark submitted gyms verified automatically.

### 4. Leagues and gyms
- Build discovery with duration, deposit and workout filters; detail pages show rules, members, schedules and progress.
- Implement multi-step creation and rules preview for public, private group, 1v1 and gym-specific leagues.
- Support invitation codes/links, accepting invitations, joining and permitted leaving. Enforce invitation expiry, capacity, sufficient demo balance, gym eligibility and two-person 1v1 limits on the server.
- Snapshot each participant's agreed rules; prevent silent material changes after start.
- Implement draft, open, active, under-review, completed and cancelled lifecycle transitions with validated permissions.
- Provide gym discovery, selection, submission for approval and gym membership management.

### 5. Dual attendance verification
- Request camera and GPS permissions only on check-in/check-out. Capture a fresh image directly from the camera for both actions; no ordinary gallery evidence upload.
- Validate membership, allowed gym, coordinates, accuracy and geofence on the server. Record server timestamps, private evidence and an active session.
- Restore elapsed time from the saved start timestamp after refresh or reopening.
- Check-out validates the same session, exit evidence, geofence and minimum duration before marking a visit verified.
- Support active, verified, incomplete, pending-review and rejected results, actionable failure messages and appeals.
- Enforce one active session per user and at most one qualifying visit per agreed attendance slot within a league. A visit may support multiple eligible leagues only once in each.
- Detect duplicate evidence where practical and flag suspicious sessions for human review; do not claim proof of exercise or foolproof anti-cheating.

### 6. Simulated wallet, consistency and settlement
- Maintain an append-only simulated transaction ledger for demo credits, locked deposits, refunds and rewards; users cannot edit balances.
- Join and deposit locking happen in one transaction. Prevent duplicate joins, double spending, duplicate refunds and repeated settlements.
- Calculate schedule-aware completion and weekly consistency, capped at agreed requirements. Planned rest days do not break streaks; equal completion results share ranks.
- Clearly distinguish estimated pools from finalized rewards. Finalize only after league end and resolution of relevant reviews.
- Equal distribution refunds qualifying deposits and splits forfeitures among eligible finishers. Store currency as integer paise and distribute rounding remainders deterministically.
- Validate the brief's example: ten ₹500 deposits, eight eligible participants, ₹1,000 pool and ₹125 reward per eligible participant.
- Refund cancelled leagues; when everyone qualifies, refund deposits with zero forfeiture rewards.
- If nobody completes the league, award the simulated forfeited pool to the participant with the highest schedule-aware consistency. If multiple participants tie for highest consistency, split the pool equally among those leaders. If everyone has zero consistency, everyone ties and shares the pool. Keep this fallback distinct from normal completion-based deposit refunds.

### 7. Nutrition
- Build daily macro totals, optional goals, meals, food search, serving conversion, manual entry, editing/deletion and weekly history.
- Seed the requested common Indian foods using documented sources where available; record source, preparation, units and serving assumptions, labeling estimates clearly.
- Perform nutrient arithmetic deterministically from food records, never from unverified AI-generated values.
- Add a conversational food-entry confirmation screen that permits corrections before saving; manual logging works without Sarvam.

### 8. Sarvam coach and voice preparation
- Build persistent conversations, preferred-language selection, quick questions, microphone controls, playback and real-data progress summaries.
- Prepare authenticated server-only adapters for Saaras transcription, Sarvam LLM coaching/food extraction, Bulbul speech and Translate, using official documentation and configurable supported models.
- Use the explicitly requested SARVAM_API_KEY secret, never a frontend credential. Without it, show an honest setup-required state and make no provider calls; never label canned content as AI output.
- Restrict coach context to the signed-in user's necessary records. Obtain clear consent before transmitting text, recordings or fitness context to Sarvam; do not send attendance photos or detailed GPS.
- Guard against invented metrics, unsafe dieting, medical diagnosis and injury-related exercise advice. Unknown foods require clarification or manual entry.
- Live multilingual text/voice quality and provider compatibility remain pending until the real key is supplied and tested.

### 9. Owner/admin features, notifications and settings
- Authorized gym owners manage their gyms and leagues, view permitted participants and aggregate engagement, review flagged attendance and respond to appeals.
- Administrators handle gym approvals and demo rewards through audited actions. No self-service role escalation; initial privileged access requires trusted provisioning.
- Provide in-app invitations, schedule reminders, attendance results, completion and wallet-event notifications, with read state and preferences.
- Include language, gym, diet, nutrition goals, privacy, notification settings and wallet history in Profile.

### 10. Verification, mobile polish and documentation
- Keep tests for membership/capacity eligibility, active-session uniqueness, Haversine distance, poor accuracy, minimum duration, entry-only rejection, duplicate counting, schedule/rest-day streaks, tied ranks and wallet/settlement edge cases.
- Test zero-completer settlement: a unique consistency leader receives the pool, tied leaders split it equally, and an all-zero tie shares it among all participants. Compare exact completion ratios before display rounding.
- Test authorization boundaries and nutrition serving arithmetic, and exercise core workflows in the running app: signup/onboarding, create/join, dual check-in/out, reload recovery, meal edit/delete, appeals and simulated settlement.
- Check mobile and desktop layouts, keyboard operation and denied camera/microphone/location scenarios. Real device camera/GPS quality requires device testing and must not be claimed from automated browser checks alone.
- Add manifest and icons for home-screen support; no offline caching or service worker because offline operation was not requested. Attendance verification and wallet changes require connectivity.
- Provide README covering setup, architecture, schema, security, demo usage, tested workflows, known limitations and pending Sarvam setup.

## Technical details
- TanStack Start routes and server functions; client-safe schemas separate from server-only helpers. Lovable Cloud provides authentication, PostgreSQL, storage and secure functions.
- Use migrations for schema, constraints, policies and trusted database functions; keep migration history in the repository. Storage buckets are created through storage tools, not SQL bucket inserts.
- Server handlers validate the signed-in user and input; database constraints and restricted transactional functions enforce wallet and attendance invariants under concurrent requests.
- League rules include timezone and explicit attendance slots or weekly quota windows. Default to Asia/Kolkata for this India-focused prototype while allowing explicit league timezone selection; use server UTC timestamps for evidence.
- Secure role checks use separate user_roles, not editable profile fields. Reviewer evidence access is narrowly scoped to assigned gym/league cases.
- Refresh affected dashboard, league, wallet and nutrition views after mutations. Live subscriptions are unnecessary unless later requested.

## Reference documentation
- Sarvam official quickstart: https://docs.sarvam.ai/api/getting-started/quickstart
- Sarvam API overview: https://docs.sarvam.ai/api-reference/introduction
- Saaras model guidance: https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras
- Chat reference: https://docs.sarvam.ai/api-reference/chat/chat-completions-v2.md
- Translation reference: https://docs.sarvam.ai/api-reference/text/translate-text

## Boundaries and pending inputs
- Zero-completer settlement is resolved: highest consistency wins, with equal splits among tied leaders.
- SARVAM_API_KEY after initial implementation, followed by live provider verification.
- Trusted identification of initial gym owners/admins before privileged real-account testing.
- Real-world gym approval, physical camera/GPS checks and nutrition source verification must be distinguished from demonstration data.
- No real money, facial recognition, background location tracking, medical claims or fake AI functionality.
