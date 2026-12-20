"use client";

import { DOCUMENTS_CHANGED_EVENT } from "@/lib/documents";

export async function callApi<T = unknown>(url: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    cache: "no-store",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const result = (await response.json().catch(() => ({}))) as T & { message?: string };

  if (!response.ok) {
    throw new Error(result.message ?? "Une erreur est survenue.");
  }

  return result;
}

export function errorMessage(cause: unknown, fallback = "Une erreur est survenue.") {
  return cause instanceof Error ? cause.message : fallback;
}

export function notifyDocumentsChanged() {
  window.dispatchEvent(new Event(DOCUMENTS_CHANGED_EVENT));
}
