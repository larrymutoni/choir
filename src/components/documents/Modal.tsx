"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";

export const buttonClass = {
  primary:
    "inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 text-base font-semibold text-white hover:bg-slate-800 disabled:opacity-40",
  secondary:
    "inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-base font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40",
  danger:
    "inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-red-600 px-5 text-base font-semibold text-white hover:bg-red-700 disabled:opacity-40",
  publish:
    "inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-amber-600 px-5 text-base font-semibold text-white hover:bg-amber-700 disabled:opacity-40",
};

export function Modal({
  title,
  icon,
  wide = false,
  onClose,
  footer,
  children,
}: {
  title: string;
  icon?: ReactNode;
  wide?: boolean;
  onClose?: () => void;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl ${
          wide ? "sm:max-w-3xl" : "sm:max-w-lg"
        }`}
      >
        <div className="flex shrink-0 items-center gap-3 bg-slate-900 px-5 py-4 text-white">
          {icon}
          <p className="min-w-0 flex-1 truncate text-base font-bold sm:text-lg">{title}</p>
          {onClose && (
            <button type="button" onClick={onClose} aria-label="Fermer" className="rounded-md p-1 hover:bg-white/10">
              <X size={20} />
            </button>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {footer && (
          <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-4">{footer}</div>
        )}
      </div>
    </div>
  );
}
