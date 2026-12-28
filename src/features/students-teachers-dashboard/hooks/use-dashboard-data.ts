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
  PageResult,
  StudentRow,
  TableSectionState,
  TableSectionStatus,
  TeacherRow,
} from "../types";

interface SectionSnapshot<TRow> {
  status: TableSectionStatus;
  data: TRow[];
  error: DashboardError | null;
  hasMore: boolean;
}

interface SectionMeta {
  status: TableSectionStatus;
  hasMore: boolean;
  offset: number;
}

const getStudentId = (row: StudentRow) => row.student_id;
const getTeacherId = (row: TeacherRow) => row.teacher_id;

function useTableSection<TRow>(
  fetcher: (offset?: number) => Promise<DashboardResult<PageResult<TRow>>>,
  updater: (id: number, name: string) => Promise<DashboardResult<TRow>>,
  getRowId: (row: TRow) => number,
): TableSectionState<TRow> {
  const [reloadKey, setReloadKey] = useState(0);
  const [snapshot, setSnapshot] = useState<SectionSnapshot<TRow>>({
    status: "loading",
    data: [],
    error: null,
    hasMore: false,
  });
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<DashboardError | null>(
    null,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<DashboardError | null>(null);

  const mountedRef = useRef(true);
  const savingRef = useRef(false);
  const loadingMoreRef = useRef(false);
  const requestVersionRef = useRef(0);
  const stateRef = useRef<SectionMeta>({
    status: "loading",
    hasMore: false,
    offset: 0,
  });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    stateRef.current = {
      status: snapshot.status,
      hasMore: snapshot.hasMore,
      offset: snapshot.data.length,
    };
  }, [snapshot.status, snapshot.hasMore, snapshot.data.length]);

  useEffect(() => {
    let active = true;
    const version = ++requestVersionRef.current;
    loadingMoreRef.current = false;
    stateRef.current = { status: "loading", hasMore: false, offset: 0 };

    void fetcher(0).then((result) => {
      if (
        !active ||
        !mountedRef.current ||
        requestVersionRef.current !== version
      ) {
        return;
      }

      if (result.ok) {
        stateRef.current = {
          status: "success",
          hasMore: result.data.hasMore,
          offset: result.data.rows.length,
        };
        setSnapshot({
          status: "success",
          data: result.data.rows,
          error: null,
          hasMore: result.data.hasMore,
        });
      } else {
        stateRef.current = { status: "error", hasMore: false, offset: 0 };
        setSnapshot({
          status: "error",
          data: [],
          error: result.error,
          hasMore: false,
        });
      }
      setIsLoadingMore(false);
      setLoadMoreError(null);
    });

    return () => {
      active = false;
    };
  }, [fetcher, reloadKey]);

  const retry = useCallback(() => {
    requestVersionRef.current += 1;
    loadingMoreRef.current = false;
    stateRef.current = { status: "loading", hasMore: false, offset: 0 };
    setSnapshot({ status: "loading", data: [], error: null, hasMore: false });
    setIsLoadingMore(false);
    setLoadMoreError(null);
    setSaveError(null);
    setReloadKey((prev) => prev + 1);
  }, []);

  const loadMore = useCallback(() => {
    const current = stateRef.current;
    if (
      loadingMoreRef.current ||
      current.status !== "success" ||
      !current.hasMore
    ) {
      return;
    }

    const version = requestVersionRef.current;
    const offset = current.offset;
    loadingMoreRef.current = true;
    setIsLoadingMore(true);
    setLoadMoreError(null);

    void (async () => {
      try {
        const result = await fetcher(offset);

        if (!mountedRef.current || requestVersionRef.current !== version) {
          return;
        }

        if (result.ok) {
          setSnapshot((prev) => {
            if (prev.status !== "success") {
              return prev;
            }

            const existingIds = new Set(prev.data.map(getRowId));
            const newRows = result.data.rows.filter(
              (row) => !existingIds.has(getRowId(row)),
            );

            return {
              status: "success",
              data: newRows.length > 0 ? [...prev.data, ...newRows] : prev.data,
              error: null,
              hasMore: result.data.hasMore,
            };
          });
        } else {
          setLoadMoreError(result.error);
        }
      } finally {
        if (requestVersionRef.current === version) {
          loadingMoreRef.current = false;
          if (mountedRef.current) {
            setIsLoadingMore(false);
          }
        }
      }
    })();
  }, [fetcher, getRowId]);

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
    hasMore: snapshot.hasMore,
    isLoadingMore,
    loadMoreError,
    isSaving,
    saveError,
    retry,
    loadMore,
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
