---
task: sidebar-account-settings
depends_on: auth-login-otp-gate
---
# Task: Sidebar settings popover — sign out and account deletion

> Stop and report — never work around — if the DB contract, an Auth or Storage setting, or an env var doesn't match this brief. No database changes, elevated keys or invented fields. Follow the project structure; implementation is your call.

## 1. Goal
A signed-in user opens a settings popover from the gear button at the bottom of the sidebar to sign out or permanently delete their Supabase Auth account; both actions return to `/login`, where the existing `Sign in` (email + password) and `Create account` controls are available.

## 2. Out of Scope
- Any change to public tables, RLS, triggers, SQL/RPC functions, or Auth provider settings (user-owned).
- Deleting rows in `accounts`, `staff`, `students`, `teachers`, `permissions` or any other public table.
- Changes to `/login`, sign-in/sign-up/OTP steps, Google OAuth, or the `proxy.ts` redirect rules.
- Password change, profile editing, roles/permissions, and new packages.

## 3. DB Contract
Types: `src/lib/supabase/database.types.ts`
- No table, view, enum or RPC access. `Functions` contains only `hello` and `hello_supabase`; no account-deletion RPC exists.
- Auth capabilities: browser `signOut()`; server-side `getUser()` to authenticate the caller; Admin API `deleteUser(userId)` with the service-role key to permanently remove the Auth user.
- Env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (existing); `SUPABASE_SERVICE_ROLE_KEY` (server-only, supplied by the user).
Assumed (user-owned, not in the types): `SUPABASE_SERVICE_ROLE_KEY` is present in the server environment and belongs to this Supabase project · Auth users are not linked by any column to `accounts`/`staff`/`students`/`teachers`/`permissions` · deleting the Auth user invalidates its session and blocks sign-in with that email and password until a new account is created · `/login` is reachable without a session.

## 4. Build (bottom → top)

### Layer 1 — Types & rules
- No new database types; `Database` from the generated types stays unchanged.
- Server environment validation adds the service-role key alongside the existing public env values; browser env stays limited to the two `NEXT_PUBLIC_*` values.
- UI copy stays English, matching the existing sidebar and auth screens.

### Layer 2 — Data & actions
- `signOut` (browser, Supabase Auth): ends the session and clears Supabase auth cookies, then returns to `/login`.
- `deleteAccount` (server-only route, e.g. `POST /api/account/delete`): authenticates with `getUser()` from the request cookies, rejects unauthenticated callers with 401, calls Admin API `deleteUser` for the caller's own user ID only, clears the session, returns 200. Thin gatekeeper delegating to the server-only admin client.
- Admin client: `src/lib/supabase/admin.ts` (`import 'server-only'`); key read only in `src/lib/env.server.ts`.
- Pending OTP state (`AUTH_CONFIG.pendingOtpStorageKey`) is cleared on successful sign-out and deletion.
- Errors: missing/expired session → 401 on deletion, `/login` on sign-out; deletion or network failure → safe retry message, user stays signed in on the current page.
- Files: `src/lib/env.server.ts`, `src/lib/supabase/admin.ts` (existing, empty); `src/features/auth/api.ts`; `src/app/api/account/delete/route.ts` (new); `src/config/app.ts`.

### Layer 3 — UI & states
- Gear button at the bottom of the desktop sidebar and at the bottom of the mobile navigation drawer; accessible label and keyboard support.
- Clicking the gear opens a popover anchored above it with `Sign out` and `Delete account`; closes on outside click, Escape, route navigation, or after an action completes. The mobile drawer uses the same popover and closes after the action.
- `Sign out`: no confirmation step; disabled while pending; on success redirect to `/login` with `router.replace` + `router.refresh()` so `proxy.ts` observes cleared cookies.
- `Delete account`: opens a simple confirmation dialog warning that the account is permanently deleted and a new account will be required, with Cancel and Confirm delete. Confirm performs the server deletion once; on success clear the local session, redirect to `/login`, and show that the account was deleted and the user must create a new account. Cancel closes the dialog with no side effects.
- States: popover closed/open · sign-out pending · delete confirmation open · delete pending · delete error · success redirect. Failed deletion never redirects.
- Files: `src/components/shared/app-sidebar.tsx`, `src/features/auth/components/` (new as needed), `src/features/auth/hooks/use-auth-flow.ts`.
- Libraries (optional): `radix-ui`, `lucide-react`, `sonner`.

## 5. Acceptance
- [ ] Gear appears at the bottom of the desktop sidebar and at the bottom of the mobile drawer; clicking it opens a popover above the gear containing `Sign out` and `Delete account`.
- [ ] `Sign out` ends the Supabase session, clears cookies and pending OTP state, and lands on `/login`; revisiting `/dashboard` redirects to `/login`, and `Sign in` with the account's email and password works again.
- [ ] `Delete account` opens a confirmation dialog; Cancel makes no request and performs no navigation.
- [ ] Confirming deletion removes the Supabase Auth user via the server route, clears the session, and returns to `/login`; signing in with the deleted email and password fails and `Create account` is required to enter again.
- [ ] An unauthenticated call to the deletion route returns 401 and deletes nothing; any user ID sent from the browser is ignored.
- [ ] A deletion failure shows a safe error and keeps the user signed in on the current page; both action buttons expose a pending state and cannot double-submit.
- [ ] `SUPABASE_SERVICE_ROLE_KEY` never appears in browser code, client bundles, logs, or responses; no public table rows are read, modified, or deleted.

## 6. Security Notes
- **Broken Server Auth:** Verify the caller inside the deletion route with `getUser()` (or claim verification), never `getSession()`; a `proxy.ts` redirect alone is not authorization.
- **Privilege Escalation / IDOR:** Take the target user ID solely from the verified session; never accept a user ID or email from the request body, query, or headers.
- **Secret Leakage:** Keep the service-role key only in `src/lib/env.server.ts` and server-only `src/lib/supabase/admin.ts` (`import 'server-only'`); never use `NEXT_PUBLIC_*`, never return it or raw provider errors to the client.
- **Auth & Cookie Pitfalls:** Do not force `httpOnly` on Supabase auth cookies (the browser client reads them).
- **Missing Rate Limit:** Disable the confirm button while the request is in flight and rely on server/Supabase Auth limits; a UI busy state is not a security boundary.

## 7. Supabase Notes (for the user, not a task for the Builder)
- Provide `SUPABASE_SERVICE_ROLE_KEY` for this Supabase project in the server environment; the anon key cannot delete Auth users.
- `auth.users` has no linking column to `accounts` (`account_id`, `name`, `hash_password`, `status`), `staff`, `students`, `teachers`, or `permissions`; deleting the Auth user will leave those business rows in place. Cascading deletion of business data would require a schema relation and one user-owned RPC — out of scope here.
- Auth rate limits and the `/login` redirect allowlist remain under your Supabase Auth settings.
