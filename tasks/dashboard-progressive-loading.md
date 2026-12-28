---
task: dashboard-progressive-loading
depends_on: dashboard-edit-names
---
# Task: Progressive loading on the dashboard

> Stop and report — never work around — if the DB contract, an Auth or Storage setting, or an env var doesn't match this brief. No database changes, elevated keys or invented fields. Follow the project structure; implementation is your call.

## 1. Goal
A signed-in user on `/dashboard` sees the first 20 students and first 20 teachers instead of every row at once, and uses a `Load more` button under each table to request the next 20; this keeps each database read to a single page.

## 2. Out of Scope
- Search, filters, sorting changes, numbered pages, auto-load on scroll, or a user-selectable page size.
- Displaying a total row count or issuing a full-table count query.
- Schema, RLS, trigger, SQL/RPC, or Auth changes (user-owned).
- Editing any field other than `name`, or changing the Edit dialog behaviour.

## 3. DB Contract
Types: `src/lib/supabase/database.types.ts`
- `students` (select): `student_id` number (not null, stable ascending order key), `name` string, `status` string?, `balance` number?, `account_id` number?, `info_student_id` number? (`?` = nullable)
- `teachers` (select): `teacher_id` number (not null, stable ascending order key), `name` string, `status` string?, `available_balance` number?, `pending_balance` number?, `account_id` number?, `info_teacher_id` number?
- No RPC, view, enum, Storage or Auth capability is used. Browser-side reads under RLS via `src/lib/supabase/client.ts`, signed-in user only.
Assumed (user-owned, not in the types): the existing `SELECT` RLS policies on both tables already allow the dashboard's reads; paging applies after RLS so only policy-visible rows are ever returned.

## 4. Build (bottom → top)

### Layer 1 — Types & rules
- Fixed page size of 20 for both sections (one shared constant).
- A page result carries at most 20 rows plus a boolean saying whether more rows exist after that page; no total-count read is performed.
- Section state gains: whether more pages exist, whether a `Load more` request is in flight, a `loadMore` action, and a dedicated load-more error. Keep the existing `status`, `data`, `error`, `isSaving`, `saveError`, `retry`, `updateName` and `clearSaveError` behaviour.
- Page offset comes only from the count of rows already loaded for that section; no client-side cache of the full table.
Files: `src/features/students-teachers-dashboard/types.ts`

### Layer 2 — Data & actions
- `listStudents` / `listTeachers` return one page of at most 20 rows plus `hasMore`, using the exact existing select column lists and ascending `student_id` / `teacher_id` ordering.
- Initial load failure → existing error state with `Retry`, which resets that section and reloads the first page.
- `loadMore` appends the next page without refetching earlier pages; a duplicate id already present in the loaded list is not added again. Requests are guarded against overlapping calls and stale responses after unmount or retry.
- Load-more failure → generic `load_failed` message ("Unable to load more students. Please try again." / "Unable to load more teachers. Please try again."); loaded rows stay intact and `loadMore` can be retried for the same next page. Raw backend text never reaches the user.
- `updateName` continues to replace the single edited row in the loaded list without refetching; the two sections remain fully independent.
Files: `src/features/students-teachers-dashboard/api.ts`, `src/features/students-teachers-dashboard/hooks/use-dashboard-data.ts`

### Layer 3 — UI & states
- `/dashboard`: both `Students` and `Teachers` tables render at most 20 rows on first load, with the existing columns, horizontal scroll and Edit buttons.
- Below a non-empty table, show a `Load more` button when more rows exist; hide it when all rows are loaded, and in loading, empty and initial-error states.
- While loading more: disable the button and show a loading indicator; all loaded rows stay visible and usable. An in-flight page append never removes loaded rows or discards a concurrent name edit.
- On load-more failure: show an inline generic error with a retry action below the table; loaded rows and their Edit buttons stay unchanged.
Libraries (optional): `lucide-react`
Files: `src/features/students-teachers-dashboard/components/data-table-section.tsx`, `src/features/students-teachers-dashboard/__tests__/api.test.ts`, `src/features/students-teachers-dashboard/__tests__/students-teachers-dashboard.test.tsx`, `src/features/students-teachers-dashboard/hooks/__tests__/use-dashboard-data.test.ts` (new)

## 5. Acceptance
- [ ] First load shows at most 20 rows per section in ascending id order, and zero rows if the table is empty; initial loading skeleton, empty state, error-with-retry and Edit dialog work as before.
- [ ] Each initial and subsequent read fetches only one page with no full-table count query.
- [ ] `Load more` appends exactly the next 20 rows of its own section only; the other section is untouched, and the button disappears once no more rows exist.
- [ ] Repeated or rapid clicks cannot fire overlapping requests; loaded rows remain visible during loading.
- [ ] A name edit on an already loaded row survives the arrival of the next page.
- [ ] A failed `Load more` shows a generic inline error with retry, keeps loaded rows and Edit working, and retrying loads the same next page in ascending id order without duplicating already loaded rows.
- [ ] `pnpm run check` passes with tests covering page size, `hasMore`, append, concurrency guard and both load-more error paths.

## 6. Security Notes
- Keep the exact displayed column list on every page query; hidden columns must not reach the browser.
- An RLS-denied read can return an empty page with no error; do not work around it with elevated keys or client-side permission checks.
- Render names as plain text in rows and dialog, never as HTML; show generic load-more errors without raw backend text.

## 7. Supabase Notes (for the user, not a task for the Builder)
- No new table, column, policy or RPC is needed: the existing `SELECT` policies cover paged reads, and RLS is applied before the page window.
- Offset-based paging over ascending `student_id` / `teacher_id` can repeat or skip a row if rows are inserted or deleted outside the app between two `Load more` clicks. Name edits do not change IDs, so this is low risk today; if inserts/deletes become common, ask for a separate brief to switch to keyset paging.
- No total row count is displayed; adding one later requires an extra read over all visible rows.
