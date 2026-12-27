---
task: dashboard-edit-names
depends_on: students-teachers-dashboard
---
# Task: Edit student and teacher names from the dashboard

> Stop and report — never work around — if the DB contract, an Auth or Storage setting, or an env var doesn't match this brief. No database changes, elevated keys or invented fields. Follow the project structure; implementation is your call.

## 1. Goal
A signed-in user on `/dashboard` can change the `name` of any student or teacher shown in the card using an Edit button on each row; the new name appears immediately in the table and persists after reload, and no other field changes.

## 2. Out of Scope
- Editing any column other than `name` (`status`, `balance`, `available_balance`, `pending_balance`, `account_id`, `info_student_id`, `info_teacher_id`); editing other tables.
- Creating, deleting or bulk-editing rows, or undoing an edit.
- Schema, RLS, triggers, SQL/RPC changes or Auth changes (user-owned).
- Search, sort, filter, pagination, other sidebar destinations, `/login` or auth flows.

## 3. DB Contract
Types: `src/lib/supabase/database.types.ts`
- `students` (select, update `name` by `student_id`): `student_id` number, `name` string (not null), `status` string?, `balance` number?, `account_id` number?, `info_student_id` number? (`?` = nullable)
- `teachers` (select, update `name` by `teacher_id`): `teacher_id` number, `name` string (not null), `status` string?, `available_balance` number?, `pending_balance` number?, `account_id` number?, `info_teacher_id` number?
- No RPC, view or enum is used. Supabase Auth: existing signed-in session only.
Assumed (user-owned, not in the types): the RLS `select` policy already allows the card's reads; an RLS `update` policy lets `authenticated` update the editable rows.

## 4. Build (bottom → top)

### Layer 1 — Types & rules
- Update-name result: updated row on success, generic error on failure; add `update_failed` to `DashboardErrorCode`; raw backend text never reaches the user.
- Name rule: trim leading/trailing whitespace; the trimmed value must be non-empty (`name` is not null) and is what gets saved. No maximum length or other rule.
Files: `src/features/students-teachers-dashboard/types.ts`, `src/features/students-teachers-dashboard/schema.ts` (new)

### Layer 2 — Data & actions
- `updateStudentName(student_id, name)` / `updateTeacherName(teacher_id, name)` → updated `StudentRow` / `TeacherRow` · browser under RLS via `src/lib/supabase/client.ts` · signed-in user who can load the dashboard. Sends only `name`, filters by `student_id` / `teacher_id`, returns all columns the card displays.
- Success only when exactly one updated row comes back; zero rows (blocked by RLS or missing row), an error or network failure → `update_failed` ("Unable to save the name. Please try again."). A denied write is stop-and-report, never worked around.
- Hooks own saving and error state; on success replace that row in the section's list with the returned row (no full refetch, other section untouched).
Files: `src/features/students-teachers-dashboard/api.ts`, `src/features/students-teachers-dashboard/hooks/use-dashboard-data.ts`

### Layer 3 — UI & states
- Both tables get a final `Actions` column with an accessible Edit button per row; absent in loading, empty and error states.
- Edit opens an accessible dialog (`Edit student name` / `Edit teacher name`) with the current name prefilled, Save and Cancel. Cancel, Escape or overlay click closes it without writing, except while saving.
- While saving, Save, Cancel and dismissal are disabled against double writes. Invalid input shows an inline message and writes nothing. Save failure keeps the dialog open with the entered value and a generic inline error, allowing retry. Success closes the dialog and updates that row's name.
- Change the card helper text away from "Read-only view"; all other card behaviour stays.
Libraries (optional): `radix-ui`, `lucide-react`, `zod`
Files: `src/features/students-teachers-dashboard/components/students-teachers-dashboard.tsx`, `src/features/students-teachers-dashboard/components/data-table-section.tsx`, `src/features/students-teachers-dashboard/components/edit-name-dialog.tsx` (new), `src/features/students-teachers-dashboard/__tests__/students-teachers-dashboard.test.tsx`

## 5. Acceptance
- [ ] Every loaded row in both sections has an Edit button; none in loading, empty or error states.
- [ ] Edit opens with the current name; Cancel, Escape or overlay click closes without a write.
- [ ] Empty or whitespace-only name is rejected inline without a write; a valid name is trimmed and saved.
- [ ] Saving changes only `name` on the row with the matching `student_id` or `teacher_id`; the new name shows immediately and survives reload.
- [ ] A save blocked by RLS, a missing row or a network failure shows a generic inline error, keeps the entered value, allows retry and leaves the row unchanged; no raw backend text appears.
- [ ] While saving, Save cannot fire twice and the dialog cannot be dismissed.
- [ ] Editing a student never changes teachers and vice versa; a failure in one section does not disturb the other.
- [ ] Existing loading, empty, error-with-retry and horizontal-scroll behaviour is unchanged.

## 6. Security Notes
- Mass assignment: the update sends only `name` with the row's id filter; never the whole row or form object, and never `balance`, `status`, `account_id` or `info_*_id`.
- Silent RLS failure: Supabase returns no error when zero rows are updated; treat it as success only when the updated row comes back.
- Names are user-written text: render them as plain text in the table and dialog, never as HTML.
- Do not allow or hide editing from client-side role or metadata checks; the RLS `update` policy alone decides who may change a row.

## 7. Supabase Notes (for the user, not the Builder)
- Add an `UPDATE` RLS policy and privilege on `public.students` and `public.teachers` for `authenticated` on the rows meant to be editable. Until then every save is blocked and the dialog shows the generic error.
- RLS protects rows, not columns: updating a row also permits changing `balance`, `status`, `account_id` and `info_*_id` unless column privileges or a trigger restrict it to `name`. Restrict the `UPDATE` privilege to `name` if only names should be editable.
- The existing `SELECT` policy on both tables must stay for the card to load.
