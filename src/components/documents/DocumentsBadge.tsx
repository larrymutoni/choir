"use client";

import { useEffect, useState } from "react";

import { DOCUMENTS_CHANGED_EVENT } from "@/lib/documents";

export function DocumentsBadge({ active }: { active: boolean }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    function load() {
      fetch("/api/member/documents/todo", { cache: "no-store" })
        .then((response) => (response.ok ? response.json() : null) as Promise<{ count: number } | null>)
        .then((result) => setCount(result?.count ?? 0))
        .catch(() => {});
    }

    load();
    window.addEventListener(DOCUMENTS_CHANGED_EVENT, load);

    return () => window.removeEventListener(DOCUMENTS_CHANGED_EVENT, load);
  }, []);

  if (count === 0) {
    return null;
  }

  return (
    <span
      aria-label={`${count} document${count > 1 ? "s" : ""} à voir`}
      className={`flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-xs font-bold ${
        active ? "bg-white text-slate-900" : "bg-red-600 text-white"
      }`}
    >
      {count}
    </span>
  );
}
