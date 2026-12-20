"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(min-width: 768px)";

function subscribe(callback: () => void) {
  const media = window.matchMedia(QUERY);

  media.addEventListener("change", callback);

  return () => media.removeEventListener("change", callback);
}

function snapshot() {
  return window.matchMedia(QUERY).matches && navigator.pdfViewerEnabled !== false;
}

export function useInlinePdf() {
  return useSyncExternalStore(subscribe, snapshot, () => true);
}

export function pdfViewUrl(url: string) {
  return `${url}#navpanes=0&view=FitH`;
}

export function openInNewTab(url: string) {
  window.open(url, "_blank", "noopener");
}
