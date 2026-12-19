import { useSyncExternalStore } from "react";

const preference = "deadbrain.reminders";

function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener(preference, refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener(preference, refresh);
  };
}

function read() {
  try {
    return localStorage.getItem(preference) ?? "";
  } catch {
    return "";
  }
}

export function useReminders() {
  return useSyncExternalStore(subscribe, read, () => "");
}

export function saveReminders(text: string) {
  localStorage.setItem(preference, text);
  window.dispatchEvent(new Event(preference));
}
