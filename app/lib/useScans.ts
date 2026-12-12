"use client";

import { useCallback, useEffect, useState } from "react";
import {
  clearScans,
  deleteScan,
  listScans,
  putScan,
  setCameHome as persistCameHome,
} from "./db";
import type { CameHome, Scan } from "./types";

export function useScans() {
  const [scans, setScans] = useState<Scan[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    listScans()
      .then((next) => {
        if (active) setScans(next);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setScans([]);
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not read your saved lunches.",
        );
      });

    return () => {
      active = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    try {
      const next = await listScans();
      setScans(next);
      setError(null);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not read your saved lunches.",
      );
    }
  }, []);

  const addScan = useCallback(async (scan: Scan) => {
    await putScan(scan);
    setScans(await listScans());
    return scan;
  }, []);

  const addScans = useCallback(async (items: Scan[]) => {
    for (const item of items) {
      await putScan(item);
    }
    setScans(await listScans());
  }, []);

  const recordCameHome = useCallback(
    async (id: string, value: CameHome) => {
      const updated = await persistCameHome(id, value);
      if (updated) {
        setScans((current) =>
          current
            ? current.map((scan) => (scan.id === id ? updated : scan))
            : current,
        );
      }
      return updated;
    },
    [],
  );

  const removeScan = useCallback(async (id: string) => {
    await deleteScan(id);
    setScans((current) =>
      current ? current.filter((scan) => scan.id !== id) : current,
    );
  }, []);

  const clearHistory = useCallback(async () => {
    await clearScans();
    setScans([]);
  }, []);

  return {
    scans,
    error,
    refresh,
    addScan,
    addScans,
    recordCameHome,
    removeScan,
    clearHistory,
  };
}
