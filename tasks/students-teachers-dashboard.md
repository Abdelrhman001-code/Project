---
task: students-teachers-dashboard
depends_on: auth-login-otp-gate
---
# Task: Students and teachers dashboard

## 1. Goal
A signed-in user landing on `/dashboard` sees the authenticated app shell with a sidebar whose first item is Dashboard, and a full-width card showing the data of the `students` and `teachers` tables. Read-only; no other table is displayed.

## 2. Intent → Technical Terms
- "the page after signing in" → authenticated `/dashboard` route inside the `(app)` shell; `/login` stays unchanged and the existing proxy gate still redirects unauthenticated visitors to `/login`.
- "sidebar with dashboard as the first button" → app shell sidebar owned by `(app)/layout.tsx`; first navigation item "Dashboard" → `/dashboard`, active on that route.
- "card taking the full page width" → one card spanning the full width of the content area next to the sidebar, containing two labeled sections: Students and Teachers.
- "student and teacher table data only" → direct selects from `public.students` and `public.teachers`; all rows and all columns; no joins and no derived fields.
- "read-only display" → no inserts, updates or deletes; no forms or row actions.

## 3. Scope
- App shell in `src/app/(app)/layout.tsx`: sidebar plus main content area, shared by every page in `(app)`.
- Sidebar: first item `Dashboard` linking to `/dashboard`, visually marked active while on `/dashboard`; reachable on narrow/mobile viewports (drawer/collapsible or equivalent); navigation structure ready for future items, but only Dashboard is required now.
- Replace the placeholder `/dashboard` content with a thin page rendering the dashboard feature's card.
- One full-width card with two sections: Students and Teachers. Each lists every returned row and every column of its table with clear column labels; null values render as a neutral placeholder.
- Loading, success, per-section empty, and per-section error with retry. Rows are read directly from Supabase under RLS.
- Sidebar and card stay usable on narrow viewports; wide content scrolls horizontally inside its section instead of breaking the layout.

## 4. Out of Scope
- Any change to schema, RLS, triggers, SQL/RPC functions, or Auth settings (user-owned).
- Any write to `students` or `teachers`; add/edit/delete flows, row actions, forms.
- Joining or displaying `accounts`, `info_student`, `info_teachers`, or any other table; resolving foreign keys to names.
- Search, filter, sort controls, pagination, export, charts, counters or summary statistics.
- Other sidebar destinations, sign-out, user menu, theme switching, top navbar.
- Changes to `/login`, the OTP flow, celebration, `src/proxy.ts`, or the auth feature.
- Installing packages.

## 5. Database Contract (read-only)
Source of truth: `src/lib/supabase/database.types.ts`.
- Table `students` (`select` only, all rows allowed by RLS): `student_id` (number, not null), `name` (string, not null), `status` (string | null), `balance` (number | null), `account_id` (number | null), `info_student_id` (number | null).
- Table `teachers` (`select` only, all rows allowed by RLS): `teacher_id` (number, not null), `name` (string, not null), `status` (string | null), `available_balance` (number | null), `pending_balance` (number | null), `account_id` (number | null), `info_teacher_id` (number | null).
- No view, enum or RPC is used. No insert, update or delete.
- Supabase Auth: existing signed-in session only (required to reach `/dashboard`).

### Assumed DB behaviour (user-owned, not verifiable from types)
- RLS is enabled on `students` and `teachers` with a `select` policy for the `authenticated` role covering the rows meant for display; no `select` access is needed for anonymous visitors.
- Foreign key columns are plain numbers; no related rows need to be read for this card.
- No trigger or constraint affects these reads.
- If RLS filters rows, the dashboard simply displays the rows the signed-in user is allowed to read; the read is never escalated.

## 6. Vertical Slice (bottom → top)

### Layer 1 — Types & Data Contract
- `StudentRow` derived from the generated `students` Row; `TeacherRow` derived from the generated `teachers` Row. No hand-written duplicate shapes and no invented fields.
- `DashboardData { students: StudentRow[]; teachers: TeacherRow[] }` (or equivalent) as the card's read model.
- Display rules: every column listed in section 5 is shown for each row, named after its database column; null values render as one consistent neutral placeholder (e.g. an em dash). Numeric values are displayed as returned, with no currency or unit assumed.
- Outcomes: [ ] types come from `Database` in the generated types file [ ] displayed columns are exactly the two tables' columns [ ] no calculations or business rules invented

### Layer 2 — Data Access & Actions
- `listStudents()`: reads all columns of `students` ordered by `student_id` ascending · inputs none · outputs `StudentRow[]` · auth: signed-in session · execution side: browser under RLS via `src/lib/supabase/client.ts`.
- `listTeachers()`: reads all columns of `teachers` ordered by `teacher_id` ascending · inputs none · outputs `TeacherRow[]` · auth: signed-in session · execution side: browser under RLS via `src/lib/supabase/client.ts`.
- Both reads run in parallel for the card; each table is an independent read, so a failure in one does not hide the other.
- No RPC (none needed for a plain read), no `/api` route (no secrets or privileged access), no writes.
- Error mapping: permission/RLS denial, network failure, or expired/invalid session → generic user-facing load error for that section with a retry action; raw Supabase/Postgres error text never reaches the user. A denied read is a stop-and-report condition, not something to work around.
- Data hook(s) own loading/error/refetch state per table so UI components have no direct Supabase calls.
- Outcomes: [ ] only `students` and `teachers` are queried, with no joins [ ] every read returns a typed success/error result [ ] retry re-runs the failed read without reloading the page [ ] no admin/service-role key or server route is involved

### Layer 3 — UI & States
- Shell in `src/app/(app)/layout.tsx`: a shared sidebar component (`components/shared/`) beside a main content region; used by `/dashboard` now and any future `(app)` page.
- Sidebar behaviour: `Dashboard` is the first navigation item, links to `/dashboard`, and shows an active state on that route; on narrow screens the sidebar is hidden behind an accessible menu trigger or collapses so content stays usable.
- `/dashboard` page (`src/app/(app)/dashboard/page.tsx`): thin page replacing the placeholder; metadata plus the dashboard feature component.
- Card: one full-width card in the content area beside the sidebar; heading for the dashboard; two labeled sections, Students and Teachers; each section renders its table's rows and all its columns (tabular layout or equivalent); horizontal scroll inside a section when columns exceed the available width.
- States per section: loading (placeholder/skeleton) · success with rows · empty (table returned zero rows) with a clear empty message · error with message and retry button. Both sections use the same patterns.
- Outcomes: [ ] after sign-in the user lands on `/dashboard` and sees the sidebar plus full-width card [ ] the card spans the full content width beside the sidebar [ ] one failing section still lets the other section show its data [ ] a section with zero rows shows an empty state, not an error [ ] layout works on mobile widths [ ] unauthenticated visits to `/dashboard` still redirect to `/login`

## 7. Library Hints (optional)
- `@tanstack/react-query` — may help with loading/error/retry state for the two table reads.
- `lucide-react` — may help with sidebar and state icons.
- `radix-ui` — may help with an accessible mobile sidebar drawer if needed.
- `@tanstack/react-table` — may help if a tabular layout for the rows is chosen.
Use if they fit; the Builder decides.

## 8. Expected File Locations (per project structure; `(new)` = not created yet)
- Layer 1: `src/features/students-teachers-dashboard/types.ts` (new)
- Layer 2: `src/features/students-teachers-dashboard/api.ts` (new), `src/features/students-teachers-dashboard/hooks/` (new), `src/lib/supabase/client.ts` (exists), `src/lib/supabase/database.types.ts` (exists)
- Layer 3: `src/components/shared/app-sidebar.tsx` (new, or equivalent shared sidebar component), `src/features/students-teachers-dashboard/components/` (new), `src/config/app.ts` (exists — may hold the dashboard nav item/route constant), `src/app/(app)/layout.tsx` (exists — add the shell), `src/app/(app)/dashboard/page.tsx` (exists — replace the placeholder)

## 9. Acceptance Criteria
- [ ] A signed-in user opening `/dashboard` sees the app shell with a sidebar whose first item is `Dashboard`, and a card spanning the full width of the content area beside the sidebar.
- [ ] The card shows two sections, Students and Teachers, displaying every returned row and every column of `students` and `teachers`; no other table's data appears.
- [ ] Null values appear as a consistent neutral placeholder; no raw `null` text or ambiguous blank cells.
- [ ] While reading, each section shows a loading state; when a table has no rows, that section shows an empty state.
- [ ] A failed or denied read shows a generic error state in that section only, with a retry that re-runs the read; raw backend error text is never displayed.
- [ ] The sidebar is reachable and the card stays usable on narrow/mobile viewports; wide tables scroll horizontally without breaking the page.
- [ ] `/dashboard` is reachable only with a valid session; unauthenticated visitors are still redirected to `/login`, and `/login` is unchanged.
- [ ] No write operation, join to another table, RPC, or server-side route is introduced.

## 10. Builder Notes
Implementation approach, component structure, styling, testing and wiring are yours; follow the project structure and your own skills, and create files only when needed. If a table or column does not match section 5, a read is denied (missing RLS `select` policy or insufficient permission), or the session/auth setup seems wrong: stop and report to the user. Do not change the database, work around it with elevated keys, or invent fields.
