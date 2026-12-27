"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  listStudents,
  listTeachers,
  updateStudentName,
  updateTeacherName,
} from "../api";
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

const getStudentId = (row: StudentRow) => row.student_id;
const getTeacherId = (row: TeacherRow) => row.teacher_id;

function useTableSection<TRow>(
  fetcher: () => Promise<DashboardResult<TRow[]>>,
  updater: (id: number, name: string) => Promise<DashboardResult<TRow>>,
  getRowId: (row: TRow) => number,
): TableSectionState<TRow> {
  const [reloadKey, setReloadKey] = useState(0);
  const [snapshot, setSnapshot] = useState<SectionSnapshot<TRow>>({
    status: "loading",
    data: [],
    error: null,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<DashboardError | null>(null);

  const mountedRef = useRef(true);
  const savingRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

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
    setSaveError(null);
    setReloadKey((prev) => prev + 1);
  }, []);

  const clearSaveError = useCallback(() => {
    setSaveError(null);
  }, []);

  const updateName = useCallback(
    async (id: number, name: string): Promise<DashboardResult<TRow>> => {
      if (savingRef.current) {
        return {
          ok: false,
          error: {
            code: "update_failed",
            message: "Unable to save the name. Please try again.",
          },
        };
      }

      savingRef.current = true;
      setIsSaving(true);
      setSaveError(null);

      try {
        const result = await updater(id, name);

        if (!mountedRef.current) {
          return result;
        }

        if (result.ok) {
          setSnapshot((prev) => ({
            ...prev,
            data: prev.data.map((row) =>
              getRowId(row) === id ? result.data : row,
            ),
          }));
        } else {
          setSaveError(result.error);
        }

        return result;
      } finally {
        savingRef.current = false;
        if (mountedRef.current) {
          setIsSaving(false);
        }
      }
    },
    [getRowId, updater],
  );

  return {
    status: snapshot.status,
    data: snapshot.data,
    error: snapshot.error,
    isSaving,
    saveError,
    retry,
    updateName,
    clearSaveError,
  };
}

export interface DashboardSectionsState {
  students: TableSectionState<StudentRow>;
  teachers: TableSectionState<TeacherRow>;
}

export function useDashboardData(): DashboardSectionsState {
  const students = useTableSection(
    listStudents,
    updateStudentName,
    getStudentId,
  );
  const teachers = useTableSection(
    listTeachers,
    updateTeacherName,
    getTeacherId,
  );

  return { students, teachers };
}
