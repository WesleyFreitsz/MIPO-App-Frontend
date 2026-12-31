import { useSyncExternalStore } from "react";

const SLOW_REQUEST_MS = 4_000;
const FORGET_AFTER_TIMEOUT_MS = 8_000;

let waking = false;
let forgetTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function setWaking(next: boolean) {
  clearTimeout(forgetTimer);
  if (waking === next) return;
  waking = next;
  listeners.forEach((listener) => listener());
}

export function watchRequest(): (answered: boolean) => void {
  const timer = setTimeout(() => setWaking(true), SLOW_REQUEST_MS);
  return (answered) => {
    clearTimeout(timer);
    if (answered) return setWaking(false);
    if (waking) {
      clearTimeout(forgetTimer);
      forgetTimer = setTimeout(() => setWaking(false), FORGET_AFTER_TIMEOUT_MS);
    }
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const isServerWaking = () => waking;

export function useServerWaking(): boolean {
  return useSyncExternalStore(subscribe, isServerWaking, isServerWaking);
}
