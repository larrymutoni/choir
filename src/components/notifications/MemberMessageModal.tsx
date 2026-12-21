"use client";

import { LoaderCircle, Send, X } from "lucide-react";
import { useState } from "react";

import { NotifyMembersField } from "@/components/notifications/NotifyMembersField";
import { showToast } from "@/lib/toast";

export function MemberMessageModal({ onClose }: { onClose: () => void }) {
  const [message, setMessage] = useState("");
  const [sendEmail, setSendEmail] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function send() {
    if (message.trim().length < 3) {
      setError("Écrivez un message.");
      return;
    }

    setSending(true);
    setError("");

    try {
      const response = await fetch("/api/member/notifications/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, sendEmail }),
      });
      const result = (await response.json().catch(() => ({}))) as { message?: string };

      if (!response.ok) {
        throw new Error(result.message ?? "Le message n’a pas pu être envoyé.");
      }

      showToast("Message envoyé.");
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Le message n’a pas pu être envoyé.");
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-950">Message aux membres</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            aria-label="Fermer"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3 p-5">
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={1000}
            rows={5}
            autoFocus
            placeholder="Ex. : Pensez à activer la double authentification."
            className="w-full resize-none rounded-lg border border-slate-200 p-3 text-base outline-none focus:border-blue-500"
          />
          <NotifyMembersField checked={sendEmail} onCheckedChange={setSendEmail} disabled={sending} />
          {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={() => void send()}
            disabled={sending}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {sending ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />}
            Envoyer
          </button>
        </div>
      </div>
    </div>
  );
}
