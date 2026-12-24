---
task: auth-login-otp-gate
depends_on: none
---
# Task: Login / sign-up gate, email OTP verification, and celebration

## 1. Goal
A visitor who is not signed in is redirected to a single auth screen where they can sign in with email + password, create an account with name + email + password + confirmation, verify a 6-digit emailed OTP, or start Google OAuth; GitHub shows an availability notice. A successful sign-in or OTP verification establishes a session, plays a brief celebration animation, and lands the user on `/dashboard`.

## 2. Intent → Technical Terms
- "any page redirects to login if not signed in / access tokens not working" → `src/proxy.ts` session refresh + server-validated user check and redirect with a `config.matcher` allowlist
- "one page, sign-up or sign-in" → single auth screen with sign-in and sign-up modes outside the authenticated app shell
- "takes name, email, password, confirm password" → sign-up form; name passed as Supabase Auth user metadata
- "Supabase sends a 6-digit number, entered automatically" → signup email OTP verification with auto-submit on 6 digits
- "60-second countdown, then resend" → OTP resend cooldown timer
- "Google configured, GitHub not yet" → Supabase Auth `signInWithOAuth` for Google; availability modal for GitHub (no provider call)
- "birthday paper scraps on both sides" → lightweight celebratory confetti animation at the left and right viewport edges before redirect
- "dashboard is empty for now" → minimal placeholder `/dashboard` route as the post-auth destination

## 3. Scope
- `src/proxy.ts`: refresh the Supabase session from cookies, check the current user on every matched request, redirect unauthenticated visitors to `/login`, and redirect authenticated visitors away from `/login` to `/dashboard`.
- `src/app/(auth)/login/page.tsx`: one screen with sign-in ⇄ sign-up mode switching, Google OAuth button, GitHub notice button, and an OTP verification step.
- Sign-up: `name`, `email`, `password`, `confirmPassword`; on success advances to the OTP step (no active session yet).
- Sign-in: `email`, `password` only.
- OTP step: exactly 6 digits, auto-submits on completion, wrong/expired code stays on the step with an inline error, resend disabled during a 60-second countdown and enabled afterwards.
- Celebration animation after correct OTP: birthday-style paper confetti on both left and right edges of the screen, brief, non-blocking, then redirect to `/dashboard`.
- Google OAuth: redirect through Supabase to the provider, then exchange the returned code server-side at `/api/auth/callback` and redirect to `/dashboard`.
- GitHub button: modal/dialog stating the service is not available yet; no Supabase or OAuth call.
- Minimal placeholder `/dashboard` inside `(app)` so the post-auth destination resolves.

## 4. Out of Scope
- Any change to schema, RLS, triggers, SQL/RPC functions, or Auth provider settings (user-owned).
- Writing to `accounts` or any public table, profile/onboarding screens, password reset, email template design.
- Enabling GitHub OAuth, account deletion, or role/permission checks.
- Dashboard content, Navbar/Sidebar implementation, and protection rules for specific app routes beyond the proxy gate.
- Installing new packages.

## 5. Database Contract (read-only)
Source of truth: `src/lib/supabase/database.types.ts` (exists; `Database` type with `public.Tables`, `Views: never`, `Functions: never`, `Enums: never`).
- No table, view, enum, or RPC access in this task. All data operations go through Supabase Auth.
- Note: `accounts` (`account_id`, `name`, `hash_password`, `status`) and related domain tables exist in the generated types but have no auth-user link column and are not touched here.
- Auth capabilities used: email/password sign-up with user metadata (`name`), sign-in with password, signup email OTP verification, OTP resend, `signInWithOAuth` (Google), OAuth code exchange, `getUser`/session read, sign-out is not required.

### Assumed DB behaviour (user-owned, not verifiable from types)
- Email confirmation by 6-digit OTP is enabled in Supabase Auth settings; `signUp` sends an OTP and does not create a session until verification.
- Supabase Auth "Prevent email enumeration" is enabled so sign-up with an existing email does not disclose account existence.
- Password minimum length is 8 (matches the form rule below); OTP length is 6 digits; OTP expiry and resend rate limits are managed by Auth settings.
- Google provider is enabled on Supabase; Site URL and redirect allowlist include the app origin, `/api/auth/callback`, and `/dashboard`.
- Environment variables `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are present in the runtime environment.

## 6. Vertical Slice (bottom → top)

### Layer 1 — Types & Data Contract
- `SignInInput { email, password }`, `SignUpInput { name, email, password, confirmPassword }`, `VerifyOtpInput { email, code }`; derived `AuthMode = 'sign-in' | 'sign-up'`.
- Business rules: `name` required, trimmed, 2–100 characters; `email` required and well-formed; `password` required, minimum 8 characters; `confirmPassword` must equal `password`; `code` exactly 6 digits.
- Shared validation rules live in one module used by both form modes and the OTP step.
- Outcomes: [ ] input shapes and validation rules defined once [ ] no new DB types invented [ ] `Database` from the generated types is available to the Supabase clients

### Layer 2 — Data Access & Actions
- `signUp(input)`: email/password sign-up with `name` in Auth user metadata · inputs `SignUpInput` · outputs OTP step (no session) · errors weak password / rate-limited / network / generic sign-up failure · auth none · execution side: browser (Supabase Auth client).
- `verifySignupOtp(email, code)`: confirm the 6-digit signup code · outputs established session · errors invalid code / expired code / rate-limited / network · auth none · execution side: browser.
- `resendSignupOtp(email)`: sends a fresh signup OTP after the 60-second cooldown · errors rate-limited / network · auth none · execution side: browser.
- `signIn(input)`: email/password sign-in · outputs established session · errors invalid credentials / unconfirmed email / rate-limited / network · auth none · execution side: browser. Unconfirmed email routes to the OTP step.
- `signInWithGoogle()`: starts Google OAuth with `redirectTo` the `/api/auth/callback` route · errors provider not configured / network / user cancelled · auth none · execution side: browser.
- `/api/auth/callback` code exchange: validates the OAuth `code`, exchanges it for a session with the SSR server client, then redirects to `/dashboard` · errors missing/invalid/expired code → redirect to `/login` with a user-safe error state · auth none at entry · execution side: server-only (thin route handler, no business logic).
- `proxy.ts` session gate: `config.matcher` covers app pages and excludes `/login`, `/api/auth/callback`, `/_next/*`, and static assets; refreshes session cookies and validates the current user · missing, expired, revoked, or invalid access token → redirect to `/login` unless refresh succeeds · authenticated user on `/login` → redirect to `/dashboard` · execution side: server (proxy).
- Infrastructure to fill in existing empty files: `src/lib/env.public.ts` (explicit `NEXT_PUBLIC_*` references only), `src/lib/supabase/client.ts` (browser anon client, RLS enforced, typed with `Database`), `src/lib/supabase/server.ts` (cookie-based SSR client), `src/lib/supabase/session.ts` (server-side session/user helpers), `src/config/app.ts` (non-secret route constants: `/login`, `/dashboard`, `/api/auth/callback`, OTP cooldown 60 seconds).
- Error mapping: invalid credentials → one generic message; existing email on sign-up → same neutral success/no-enumeration outcome; invalid/expired OTP → inline code error; rate-limited → "try again later"; network/OAuth failure → generic retry message. No raw backend error text reaches the user.
- Outcomes: [ ] every operation returns a typed success/error result [ ] no secrets or service-role key in browser code [ ] no public table access [ ] proxy never trusts an unverified/expired token

### Layer 3 — UI & States
- `src/app/(auth)/login/page.tsx` renders the auth feature outside the `(app)` shell; thin page (metadata + feature component).
- Flow: sign-in ⇄ sign-up → (sign-up or unconfirmed sign-in) OTP step → celebration → `/dashboard`; Google → OAuth → `/api/auth/callback` → `/dashboard`; GitHub → modal notice, stays on page.
- Mode switching keeps the typed email; switching away from the OTP step allows editing the email.
- States per form step: initial · field validation · submitting · success · error. OTP step adds: waiting for code · auto-submitting · cooldown countdown (`60` → `0`, resend disabled while positive) · resending · invalid/expired code · change email.
- Celebration: birthday paper confetti strips falling along the left and right edges of the viewport, simple lightweight animation, `pointer-events-none`, respects reduced-motion preference, short duration before navigation; does not block or delay navigation on failure.
- GitHub dialog: accessible modal with a clear "not available yet" message and a close action; no provider call and no form state loss.
- `/dashboard` placeholder route inside `(app)`: minimal content confirming successful entry; no shell/navigation required yet.
- Outcomes: [ ] 6 digits trigger verification without pressing a button [ ] resend is unavailable for the full 60 seconds [ ] refresh on the OTP step leaves no broken state [ ] confetti appears only after successful verification [ ] unauthenticated visit to any matched route ends at `/login`

## 7. Library Hints (optional)
- `@supabase/ssr` — cookie-based Supabase clients for the proxy, callback route, and browser.
- `@supabase/supabase-js` — Supabase Auth calls.
- `react-hook-form` + `@hookform/resolvers` + `zod` — form state and shared field validation.
- `input-otp` — 6-digit code entry and auto-submit.
- `motion` — lightweight confetti animation.
- `radix-ui` — accessible GitHub availability dialog.
- `sonner` — transient error/feedback toasts.
Use if they fit; the Builder decides.

## 8. Expected File Locations (per project structure; `(new)` = not created yet)
- Layer 1: `src/features/auth/types.ts` (new), `src/features/auth/schema.ts` (new), `src/config/app.ts` (exists, empty).
- Layer 2: `src/lib/env.public.ts` (exists, empty); `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/session.ts`, `src/lib/supabase/database.types.ts` (all exist); `src/features/auth/api.ts` (new), `src/features/auth/hooks/` (new); `src/proxy.ts` (exists, empty); `src/app/api/auth/callback/route.ts` (new).
- Layer 3: `src/features/auth/components/` (new); `src/app/(auth)/login/page.tsx` (new); `src/app/(app)/layout.tsx` (exists, empty — minimal or unchanged), `src/app/(app)/dashboard/page.tsx` (new).

## 9. Acceptance Criteria
- [ ] Visiting any matched route without a valid session (missing, expired, or invalid access token) redirects to `/login`; a successful refresh keeps the user on the requested route.
- [ ] Signed-in user visiting `/login` is redirected to `/dashboard`.
- [ ] Sign-up requires name, valid email, password ≥ 8, and matching confirmation, with inline validation feedback before submit.
- [ ] Valid sign-up sends a 6-digit OTP and shows the OTP step; entering the correct 6 digits auto-submits, creates a session, plays the edge confetti animation, and navigates to `/dashboard`.
- [ ] Wrong or expired OTP stays on the OTP step with an inline error; resend is disabled during the 60-second countdown and works once it reaches zero.
- [ ] Sign-in works with email + password only; invalid credentials show one generic message that does not reveal whether the email exists.
- [ ] Google button starts Supabase Google OAuth and returns to `/dashboard` with a session; failures show a generic retry message.
- [ ] GitHub button opens a modal stating the service is not available yet and makes no OAuth call.
- [ ] No raw Supabase error text is shown to the user; no browser code uses a service-role key or writes to any public table.

## 10. Builder Notes
Implementation approach, component structure, styling, testing and wiring are yours; follow the project structure and your own skills, and create files only when needed. If an Auth setting seems wrong, an environment variable is missing, or an OAuth redirect is rejected, stop and report to the user. Do not change the database or Auth configuration, work around it with elevated keys, or invent fields.

## 11. Follow-ups
- None; this is one self-contained vertical slice.
