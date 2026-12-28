import { useSyncExternalStore } from "react";

const mobile = window.matchMedia("(max-width: 767px)");
function subscribe(change: () => void) {
  mobile.addEventListener("change", change);
  return () => mobile.removeEventListener("change", change);
}

export function useIsMobile() {
  return useSyncExternalStore(subscribe, () => mobile.matches);
}
