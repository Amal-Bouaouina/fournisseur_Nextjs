export const ALERTS_CHANGED = "alerts:changed";

export function emitAlertsChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(ALERTS_CHANGED));
  }
}