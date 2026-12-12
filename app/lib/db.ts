"use client";

import type { CameHome, Scan } from "./types";

const DB_NAME = "lunchly";
const DB_VERSION = 1;
const STORE = "scans";

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("This browser does not support local storage for scans."));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("createdAt", "createdAt");
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Could not open the scan library."));
    request.onblocked = () =>
      reject(new Error("Close other Lunchly tabs and try again."));
  });

  return dbPromise;
}

function toPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("The scan library did not respond."));
  });
}

export async function listScans(): Promise<Scan[]> {
  const db = await openDb();
  const store = db.transaction(STORE, "readonly").objectStore(STORE);
  const scans = await toPromise(store.getAll() as IDBRequest<Scan[]>);
  return scans.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getScan(id: string): Promise<Scan | null> {
  const db = await openDb();
  const store = db.transaction(STORE, "readonly").objectStore(STORE);
  const scan = await toPromise(store.get(id) as IDBRequest<Scan | undefined>);
  return scan ?? null;
}

export async function putScan(scan: Scan): Promise<void> {
  const db = await openDb();
  const store = db.transaction(STORE, "readwrite").objectStore(STORE);
  await toPromise(store.put(scan));
}

export async function setCameHome(
  id: string,
  cameHome: CameHome,
): Promise<Scan | null> {
  const scan = await getScan(id);
  if (!scan) return null;

  const updated: Scan = { ...scan, cameHome };
  await putScan(updated);
  return updated;
}

export async function deleteScan(id: string): Promise<void> {
  const db = await openDb();
  const store = db.transaction(STORE, "readwrite").objectStore(STORE);
  await toPromise(store.delete(id));
}

export async function clearScans(): Promise<void> {
  const db = await openDb();
  const store = db.transaction(STORE, "readwrite").objectStore(STORE);
  await toPromise(store.clear());
}

export function newScanId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `scan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
