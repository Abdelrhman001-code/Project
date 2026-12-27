"use client";

import { useState } from "react";
import { useDashboardData } from "../hooks/use-dashboard-data";
import {
  STUDENT_COLUMNS,
  TEACHER_COLUMNS,
  type StudentRow,
  type TeacherRow,
} from "../types";
import { DataTableSection } from "./data-table-section";
import { EditNameDialog } from "./edit-name-dialog";

type EditingTarget =
  | { kind: "student"; row: StudentRow }
  | { kind: "teacher"; row: TeacherRow };

export function StudentsTeachersDashboard() {
  const { students, teachers } = useDashboardData();
  const [editingTarget, setEditingTarget] = useState<EditingTarget | null>(
    null,
  );

  const activeSection =
    editingTarget?.kind === "student"
      ? students
      : editingTarget?.kind === "teacher"
        ? teachers
        : null;

  function openStudentEdit(row: StudentRow) {
    students.clearSaveError();
    setEditingTarget({ kind: "student", row });
  }

  function openTeacherEdit(row: TeacherRow) {
    teachers.clearSaveError();
    setEditingTarget({ kind: "teacher", row });
  }

  function handleDialogOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      activeSection?.clearSaveError();
      setEditingTarget(null);
    }
  }

  async function handleSave(trimmedName: string) {
    if (!editingTarget) {
      return;
    }

    const result =
      editingTarget.kind === "student"
        ? await students.updateName(editingTarget.row.student_id, trimmedName)
        : await teachers.updateName(editingTarget.row.teacher_id, trimmedName);

    if (result.ok) {
      setEditingTarget(null);
    }
  }

  const dialogTitle =
    editingTarget?.kind === "student"
      ? "Edit student name"
      : "Edit teacher name";

  const dialogFormKey = editingTarget
    ? editingTarget.kind === "student"
      ? `student-${editingTarget.row.student_id}-${editingTarget.row.name}`
      : `teacher-${editingTarget.row.teacher_id}-${editingTarget.row.name}`
    : "closed";

  return (
    <article
      aria-labelledby="dashboard-title"
      className="border-border bg-surface divide-border w-full divide-y rounded-lg border"
    >
      <header className="p-5 sm:p-6">
        <h1
          id="dashboard-title"
          className="text-foreground text-xl leading-7 font-semibold tracking-tight"
        >
          Dashboard
        </h1>
        <p className="text-muted-foreground mt-1 text-sm leading-5">
          View and edit names for students and teachers.
        </p>
      </header>

      <DataTableSection
        id="students-section"
        title="Students"
        columns={STUDENT_COLUMNS}
        state={students}
        emptyMessage="No students found."
        getRowKey={(row) => row.student_id}
        getRowName={(row) => row.name}
        onEditRow={openStudentEdit}
      />

      <DataTableSection
        id="teachers-section"
        title="Teachers"
        columns={TEACHER_COLUMNS}
        state={teachers}
        emptyMessage="No teachers found."
        getRowKey={(row) => row.teacher_id}
        getRowName={(row) => row.name}
        onEditRow={openTeacherEdit}
      />

      <EditNameDialog
        open={editingTarget !== null}
        formKey={dialogFormKey}
        title={dialogTitle}
        initialName={editingTarget?.row.name ?? ""}
        isSaving={activeSection?.isSaving ?? false}
        saveError={activeSection?.saveError?.message ?? null}
        onOpenChange={handleDialogOpenChange}
        onSave={handleSave}
      />
    </article>
  );
}
