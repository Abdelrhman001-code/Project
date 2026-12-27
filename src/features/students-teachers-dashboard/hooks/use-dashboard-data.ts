"use client";

import { useCallback, useEffect, useState } from "react";
import { listStudents, listTeachers } from "../api";
import type {
  DashboardError,
  DashboardResult,
  StudentRow,
  TableSectionState,
  TableSectionStatus,
  TeacherRow,
} from "../types";

interface SectionSnapshot<TRow> {
  status: TableSectionStatus;
  data: TRow[];
  error: DashboardError | null;
}

function useTableSection<TRow>(
  fetcher: () => Promise<DashboardResult<TRow[]>>,
): TableSectionState<TRow> {
  const [reloadKey, setReloadKey] = useState(0);
  const [snapshot, setSnapshot] = useState<SectionSnapshot<TRow>>({
    status: "loading",
    data: [],
    error: null,
  });

  useEffect(() => {
    let active = true;

    void fetcher().then((result) => {
      if (!active) {
        return;
      }

      if (result.ok) {
        setSnapshot({ status: "success", data: result.data, error: null });
      } else {
        setSnapshot({ status: "error", data: [], error: result.error });
      }
    });

    return () => {
      active = false;
    };
  }, [fetcher, reloadKey]);

  const retry = useCallback(() => {
    setSnapshot({ status: "loading", data: [], error: null });
    setReloadKey((prev) => prev + 1);
  }, []);

  return {
    status: snapshot.status,
    data: snapshot.data,
    error: snapshot.error,
    retry,
  };
}

export interface DashboardSectionsState {
  students: TableSectionState<StudentRow>;
  teachers: TableSectionState<TeacherRow>;
}

export function useDashboardData(): DashboardSectionsState {
  const students = useTableSection(listStudents);
  const teachers = useTableSection(listTeachers);

  return { students, teachers };
}
