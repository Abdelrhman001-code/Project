"use client";

import { useCallback, useEffect, useState } from "react";
import { loadAnalytics } from "../api";
import type {
  AnalyticsError,
  AnalyticsLoadStatus,
  StudentAnalyticsData,
  StudentAnalyticsState,
} from "../types";

interface AnalyticsSnapshot {
  status: AnalyticsLoadStatus;
  data: StudentAnalyticsData | null;
  error: AnalyticsError | null;
}

export function useStudentAnalytics(): StudentAnalyticsState {
  const [reloadKey, setReloadKey] = useState(0);
  const [snapshot, setSnapshot] = useState<AnalyticsSnapshot>({
    status: "loading",
    data: null,
    error: null,
  });

  useEffect(() => {
    let active = true;

    void loadAnalytics().then((result) => {
      if (!active) {
        return;
      }

      if (result.ok) {
        setSnapshot({ status: "success", data: result.data, error: null });
      } else {
        setSnapshot({ status: "error", data: null, error: result.error });
      }
    });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const retry = useCallback(() => {
    setSnapshot({ status: "loading", data: null, error: null });
    setReloadKey((prev) => prev + 1);
  }, []);

  return {
    status: snapshot.status,
    data: snapshot.data,
    error: snapshot.error,
    retry,
  };
}
