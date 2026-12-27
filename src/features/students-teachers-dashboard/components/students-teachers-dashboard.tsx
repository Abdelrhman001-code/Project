"use client";

import { useDashboardData } from "../hooks/use-dashboard-data";
import { STUDENT_COLUMNS, TEACHER_COLUMNS } from "../types";
import { DataTableSection } from "./data-table-section";

export function StudentsTeachersDashboard() {
  const { students, teachers } = useDashboardData();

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
          Read-only view of students and teachers records.
        </p>
      </header>

      <DataTableSection
        id="students-section"
        title="Students"
        columns={STUDENT_COLUMNS}
        state={students}
        emptyMessage="No students found."
        getRowKey={(row) => row.student_id}
      />

      <DataTableSection
        id="teachers-section"
        title="Teachers"
        columns={TEACHER_COLUMNS}
        state={teachers}
        emptyMessage="No teachers found."
        getRowKey={(row) => row.teacher_id}
      />
    </article>
  );
}
