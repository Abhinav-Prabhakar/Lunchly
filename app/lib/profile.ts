"use client";

import { useSyncExternalStore } from "react";
import { normalizeProfile, type Profile } from "./types";

const PROFILE_KEY = "lunchly.profile.v1";
const PROFILE_EVENT = "lunchly-profile-change";

let cachedRaw: string | null | undefined;
let cachedProfile: Profile | null = null;

function readRaw(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(PROFILE_KEY);
  } catch {
    return null;
  }
}

export function getProfile(): Profile | null {
  const raw = readRaw();
  if (raw === cachedRaw) return cachedProfile;

  cachedRaw = raw;
  if (!raw) {
    cachedProfile = null;
    return null;
  }

  try {
    cachedProfile = normalizeProfile(JSON.parse(raw));
  } catch {
    cachedProfile = null;
  }
  return cachedProfile;
}

function emitChange(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PROFILE_EVENT));
  }
}

export function saveProfile(profile: Profile): Profile {
  if (typeof window === "undefined") return profile;

  const current = getProfile();
  const next = normalizeProfile({
    ...profile,
    id: "default",
    createdAt: current?.createdAt ?? profile.createdAt,
    updatedAt: new Date().toISOString(),
  });

  window.localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
  cachedRaw = undefined;
  emitChange();
  return next;
}

export function clearProfile(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(PROFILE_KEY);
  cachedRaw = undefined;
  cachedProfile = null;
  emitChange();
}

function subscribe(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(PROFILE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(PROFILE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

const subscribeToClient = () => () => {};

export function useProfile(): Profile | null {
  return useSyncExternalStore(subscribe, getProfile, () => null);
}

/** False during server rendering, true after hydration. */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribeToClient,
    () => true,
    () => false,
  );
}
