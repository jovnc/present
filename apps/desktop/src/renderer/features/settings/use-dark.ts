import { useLayoutEffect, useSyncExternalStore } from "react";

const dark = window.matchMedia("(prefers-color-scheme: dark)");

export function useDark(): boolean {
  const isDark = useSyncExternalStore(watch, () => dark.matches);
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);
  return isDark;
}

function watch(onChange: () => void) {
  dark.addEventListener("change", onChange);
  return () => dark.removeEventListener("change", onChange);
}
