"use client";
// Local-first, on-device store (Phase 1). Every record lives only in this browser's
// storage. Phase 2 syncs the same shapes to Postgres with row-level security
// (see supabase/migrations). Nothing here is sent anywhere unless the user consents.
import { useSyncExternalStore } from "react";
import type { AppState, Settings } from "./types";

const KEY = "almat.v1";

export const DEFAULT_SETTINGS: Settings = {
  waterGoalMl: 2000,
  hydrationReminders: false,
  reminderEveryMin: 60,
  quietStart: "22:00",
  quietEnd: "07:00",
  reportDay: 0,
  shareWithAI: false,
  aiMemory: true,
  reducedMotion: false,
  theme: "system",
  notify: { hydration: true, workout: true, meals: false, report: true, achievements: true, sleep: false },
};

export const INITIAL: AppState = {
  version: 1,
  profile: null,
  settings: DEFAULT_SETTINGS,
  meals: [],
  water: [],
  activities: [],
  workouts: [],
  favourites: { foods: [], activities: [], recipes: [] },
  chat: [],
  journal: [],
  companion: { color: "#10e39a", accessory: "none", scene: "studio" },
};

let state: AppState = INITIAL;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      state = { ...INITIAL, ...parsed, settings: { ...DEFAULT_SETTINGS, ...parsed.settings, notify: { ...DEFAULT_SETTINGS.notify, ...parsed.settings?.notify } } };
    }
  } catch {
    // Corrupt or blocked storage: start fresh but don't crash.
  }
}

function persist() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full / private mode — state stays in memory for this session.
  }
}

export function getState(): AppState {
  load();
  return state;
}

export function setState(update: (s: AppState) => AppState) {
  load();
  state = update(state);
  persist();
  listeners.forEach((l) => l());
}

export function resetAll() {
  try { window.localStorage.removeItem(KEY); } catch {}
  state = INITIAL;
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) { loaded = false; load(); l(); }
  };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(l); window.removeEventListener("storage", onStorage); };
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, () => INITIAL);
}

export const uid = () =>
  (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export function exportData(): string {
  return JSON.stringify({ exportedAt: new Date().toISOString(), app: "ALMAT", data: getState() }, null, 2);
}

export function importData(json: string) {
  const parsed = JSON.parse(json);
  const data = (parsed.data ?? parsed) as AppState;
  if (data.version !== 1 || !Array.isArray(data.meals)) throw new Error("Not an ALMAT export file");
  setState(() => ({ ...INITIAL, ...data }));
}
