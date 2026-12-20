"use client";

import { CheckCircle2, Download, ExternalLink, LoaderCircle, PenLine, Send } from "lucide-react";
import { useState } from "react";

import { downloadUrl, resourceUrl } from "@/components/resources/types";
import { callApi, errorMessage, notifyDocumentsChanged } from "@/components/documents/api";
import { Modal, buttonClass } from "@/components/documents/Modal";
import { openInNewTab, pdfViewUrl, useInlinePdf } from "@/components/documents/pdf";
import { type MemberDocument, formatDocumentDate } from "@/lib/documents";
import { showToast } from "@/lib/toast";

export function AnswerButtons({
  value,
  onChange,
}: {
  value: boolean | null;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      {[true, false].map((choice) => {
        const selected = value === choice;

        return (
          <button
            key={String(choice)}
            type="button"
            onClick={() => onChange(choice)}
            className={`h-12 rounded-lg border text-base font-semibold ${
              selected
                ? choice
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-red-600 bg-red-600 text-white"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {choice ? "Oui" : "Non"}
          </button>
        );
      })}
    </div>
  );
}

export function AnswerBadge({ value }: { value: boolean | undefined }) {
  if (value === undefined) {
    return <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">—</span>;
  }

  return value ? (
    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">Oui</span>
  ) : (
    <span className="rounded-md bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">Non</span>
  );
}

export function DocumentViewer({
  document,
  name,
  onClose,
  onDone,
  onPublish,
}: {
  document: MemberDocument;
  name: string;
  onClose: () => void;
  onDone: () => void;
  onPublish?: () => void;
}) {
  const inline = useInlinePdf();
  const response = document.response;
  const [opened, setOpened] = useState(false);
  const [editing, setEditing] = useState(!response);
  const [answers, setAnswers] = useState<(boolean | null)[]>(
    document.questions.map((_, index) => response?.answers?.[index] ?? null),
  );
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const url = document.file ? resourceUrl(document.file) : null;
  const canRead = inline || opened;
  const published = document.status === "published";
  const sign = document.type === "sign";

  async function submit() {
    if (sign && answers.some((value) => value === null)) {
      setError("Répondez à toutes les questions.");
      return;
    }

    if (sign && !confirmed) {
      setError("Cochez « Je confirme mon choix ».");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await callApi(`/api/member/documents/${document.id}/respond`, "POST", {
        answers: sign ? answers : null,
        confirm: true,
      });
      notifyDocumentsChanged();
      showToast(sign ? "Votre choix est enregistré." : "C’est noté, merci.");
      onDone();
    } catch (cause) {
      setError(errorMessage(cause));
      setSaving(false);
    }
  }

  function footer() {
    if (!published) {
      return onPublish ? (
        <button type="button" onClick={onPublish} className={buttonClass.publish}>
          <Send size={16} />
          Publier
        </button>
      ) : null;
    }

    if (sign && editing) {
      return (
        <>
          {response ? (
            <button type="button" onClick={() => setEditing(false)} disabled={saving} className={buttonClass.secondary}>
              Annuler
            </button>
          ) : (
            <button type="button" onClick={onClose} disabled={saving} className={buttonClass.secondary}>
              Plus tard
            </button>
          )}
          <button type="button" onClick={submit} disabled={saving || !canRead} className={buttonClass.primary}>
            {saving ? <LoaderCircle size={16} className="animate-spin" /> : <PenLine size={16} />}
            Signer
          </button>
        </>
      );
    }

    if (!sign && !response) {
      return (
        <>
          <button type="button" onClick={onClose} className={buttonClass.secondary}>
            Plus tard
          </button>
          <button type="button" onClick={submit} disabled={saving || !canRead} className={buttonClass.primary}>
            {saving ? <LoaderCircle size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
            J’ai lu
          </button>
        </>
      );
    }

    return (
      <button type="button" onClick={onClose} className={buttonClass.secondary}>
        Fermer
      </button>
    );
  }

  return (
    <Modal wide title={document.title} onClose={onClose} footer={footer()}>
      {url &&
        (inline ? (
          <iframe
            src={pdfViewUrl(url)}
            title={document.title}
            className={`w-full rounded-xl border border-slate-200 bg-slate-50 ${sign ? "h-[38dvh]" : "h-[58dvh]"}`}
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setOpened(true);
              openInNewTab(url);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-4 text-base font-semibold text-white hover:bg-blue-700"
          >
            <ExternalLink size={18} />
            {opened ? "Rouvrir le document" : "Ouvrir le document"}
          </button>
        ))}

      {document.file && published && (
        <a
          href={downloadUrl(document.file)}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <Download size={15} />
          Télécharger
        </a>
      )}

      {published && !canRead && (sign ? editing : !response) && (
        <p className="mt-3 text-sm text-slate-500">Ouvrez le document avant de répondre.</p>
      )}

      {published && !sign && response && (
        <p className="mt-4 flex items-center gap-2 text-base font-semibold text-emerald-700">
          <CheckCircle2 size={18} />
          Lu le {formatDocumentDate(response.createdAt)}
        </p>
      )}

      {published && sign && !editing && response && (
        <div className="mt-4 space-y-2">
          {document.questions.map((question, index) => (
            <div
              key={index}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3"
            >
              <span className="text-base text-slate-800">{question}</span>
              <AnswerBadge value={response.answers?.[index]} />
            </div>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-sm text-slate-500">
              {response.source === "admin"
                ? `Réponse papier, saisie le ${formatDocumentDate(response.createdAt)}`
                : `Signé le ${formatDocumentDate(response.createdAt)} par ${response.signatureName ?? name}`}
            </p>
            <button type="button" onClick={() => setEditing(true)} className={buttonClass.secondary}>
              Modifier mon choix
            </button>
          </div>
        </div>
      )}

      {published && sign && editing && (
        <div className="mt-4">
          {document.questions.map((question, index) => (
            <div key={index} className="mb-3 rounded-xl border border-slate-200 p-4">
              <p className="text-base font-semibold text-slate-900">{question}</p>
              <AnswerButtons
                value={answers[index]}
                onChange={(value) =>
                  setAnswers((current) => current.map((item, position) => (position === index ? value : item)))
                }
              />
            </div>
          ))}

          <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-slate-50 p-4">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-slate-900"
            />
            <span className="text-base text-slate-800">
              Je confirme mon choix.
              <span className="mt-1 block text-sm text-slate-500">Signé par {name}</span>
            </span>
          </label>
        </div>
      )}

      {!published && <p className="mt-4 text-sm text-amber-700">Brouillon : les membres ne le voient pas encore.</p>}

      {error && <p className="mt-3 text-sm font-semibold text-red-600">{error}</p>}
    </Modal>
  );
}
