import type { Settings } from "@shared/features/settings/settings";
import { use, useSyncExternalStore } from "react";

const loading = window.api.getSettings();
const listeners = new Set<() => void>();
let changed: Settings | null = null;

window.api.onSettingsChanged((settings) => {
  changed = settings;
  for (const listener of listeners) listener();
});

export function useSettings(): Settings {
  const atStart = use(loading);
  return useSyncExternalStore(watch, () => changed) ?? atStart;
}

function watch(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
