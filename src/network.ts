import { useSyncExternalStore } from "react";

let reachable = true;
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((listener) => listener());

export const setReachable = (value: boolean) => {
  if (value === reachable) return;
  reachable = value;
  notify();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
};

export const useOnline = (): boolean =>
  useSyncExternalStore(subscribe, () => reachable && navigator.onLine, () => true);
