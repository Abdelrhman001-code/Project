---
task: student-analytics
depends_on: students-teachers-dashboard
---
# Task: Student analytics page

> Stop and report — never work around — if the DB contract, an Auth or Storage setting, or an env var doesn't match this brief. No database changes, elevated keys or invented fields. Follow the project structure; implementation is your call.

## 1. Goal
A signed-in user opens `/analytics` from a new `Analytics` sidebar item and sees the live total student count plus four interactive, animated breakdowns from `students` and `info_student`.

## 2. Out of Scope
- Any table writes; editing names, statuses or balances.
- Schema, RLS, Auth, RPC or view changes (user-owned).
- Teacher/financial reports, filters, exports, Arabic/RTL (English UI).
- `/login`, auth flows, `proxy.ts`.

## 3. DB Contract
Types: `src/lib/supabase/database.types.ts`
- `students` (select): `student_id` number, `status` string?, `balance` number?, `info_student_id` number? (`?` = nullable)
- `info_student` (select): `info_id` number, `gender` string?, `address` string?
- Relation: `students.info_student_id` → `info_student.info_id`, one-to-one (`students_info_student_id_fkey`); null/unmatched IDs still count toward total, in `Other`/`Unknown`.
Assumed (user-owned, not in types): RLS `SELECT` on both tables for the signed-in user · `status` = `active`/`inactive`, `gender` = `male`/`female`, `address` like `Giza - Dokki, St. 129` (city before first dash).

## 4. Build (bottom → top)

### Layer 1 — Types & rules
- Types: total count, reusable segment (`label`, `count`, `percentage`, `description`) for all four breakdowns, load result/error union.
- Pure aggregation (case-insensitive, trimmed):
  - Status: `active`, `inactive`, else `Other`.
  - Balance: `[0,200)` `0–200`, `[200,500)` `200–500`, `[500,1000)` `500–1000`, `>=1000` `1000+`, negative/null/non-finite `Other`.
  - Gender: `male`, `female`, else `Other` (includes unmatched students).
  - City: from `address`, before first dash (`-`, `–`, `—`), else before first comma; trim/collapse whitespace, empty → `Unknown`; group case-insensitively, display first-seen spelling; count desc (ties alphabetical); top 10 + `Other cities` only if >10 distinct.
  - Percentages of total count to 1 decimal; each breakdown sums to the total (0% when empty); each segment has a short English tooltip description.
Files: `src/features/student-analytics/types.ts`, `src/features/student-analytics/utils/` (new)

### Layer 2 — Data & actions
- `loadAnalytics()` → total + four breakdowns · browser via `@/lib/supabase/client` under RLS · explicit column lists (`student_id`, `status`, `balance`, `info_student_id`; `info_id`, `gender`, `address`), joined in browser on IDs · no route, RPC or admin client.
- Errors: either query fails → error with Retry; zero students → empty state, not error.
Files: `src/features/student-analytics/api.ts`, `src/features/student-analytics/hooks/` (new)

### Layer 3 — UI & states
- Add `analytics: "/analytics"` to `APP_ROUTES` and second nav item `Analytics` to `APP_NAV_ITEMS`; add `"analytics"` icon case in `getNavIcon` using a `lucide-react` chart icon. Update `src/components/shared/__tests__/app-sidebar.test.tsx` for the new link and active state.
- `/analytics` in `(app)` shell, English LTR: header with total-student KPI from `students`, four cards — Active vs Inactive (donut), Balance (vertical bars), Gender (donut), Cities (horizontal bars).
- Entry animation on first load: staggered cards, count-up numbers, bars/slices growing from zero; reduced motion shows final state immediately.
- Hover/focus on any segment, bar or legend item highlights it and shows a tooltip with label, count, percentage and one-line description.
- States: loading skeleton, success, error with Retry, empty (zero students, no NaN). Existing theme tokens; no new packages.
Libraries (optional): `recharts`, `motion`, `lucide-react`
Files: `src/config/app.ts`, `src/components/shared/app-sidebar.tsx`, `src/app/(app)/analytics/page.tsx` (new), `src/features/student-analytics/components/` (new)

## 5. Acceptance
- [ ] `Analytics` appears in desktop/mobile sidebar, links to `/analytics`, active only there; `Dashboard` stays first.
- [ ] Total equals `students` row count and refreshes on reload; zero students → 0 everywhere, no error/NaN.
- [ ] Breakdowns sum to total; `Giza - Dokki, St. 129` → `Giza`; missing/unexpected values → `Other`/`Unknown`/`Other cities`.
- [ ] Entry animation is progressive and respects reduced motion.
- [ ] Hover/focus on any segment, bar or legend item shows tooltip with count and percentage and highlights it.
- [ ] Failed `students` or `info_student` read shows error with working Retry, never partial numbers as final.

## 6. Security Notes
- Address-derived city text is user-controlled: plain text only, never HTML or interpolated into URLs/CSS.
- Select only listed columns; no password hashes or unrelated fields in the browser.
- Empty `info_student` data is not proof of complete info rows (unmatched → `Other`/`Unknown`); a failed query must show the error state.
- Balance is read-only; never write to `students.balance`.

## 7. Supabase Notes (for the user, not the Builder)
- No `city` column exists; cities come from `address` assuming `Giza - Dokki, St. 129`. Varied formats would later need a user-owned `city` column.
- Confirm RLS `SELECT` on `info_student` for the signed-in user and that both tables are readable by the same role (dashboard reads `students` only).
- No RPCs/views in `database.types.ts`; this read-only feature needs none.
