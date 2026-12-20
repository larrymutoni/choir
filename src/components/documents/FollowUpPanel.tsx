"use client";

import { AlertTriangle, Download, LoaderCircle, RotateCcw, X } from "lucide-react";
import { useEffect, useState } from "react";

import { callApi, errorMessage, notifyDocumentsChanged } from "@/components/documents/api";
import { AnswerBadge, AnswerButtons } from "@/components/documents/DocumentViewer";
import { buttonClass } from "@/components/documents/Modal";
import {
  type DocumentResponse,
  type FollowUpData,
  type FollowUpMember,
  type MemberDocument,
  formatDocumentDate,
} from "@/lib/documents";
import { showToast } from "@/lib/toast";

type Filter = "todo" | "done" | "handle";

const smallButton = "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold disabled:opacity-40";

function toHandle(member: FollowUpMember) {
  return member.history.find((item) => item.withdrawal && !item.handledAt && !item.archivedAt) ?? null;
}

function origin(response: DocumentResponse) {
  if (response.source === "admin") {
    return `papier, saisi par ${response.recordedBy ?? "un admin"}${response.note ? ` (${response.note})` : ""}`;
  }

  return "en ligne";
}

function PaperForm({
  document,
  member,
  onCancel,
  onSaved,
}: {
  document: MemberDocument;
  member: FollowUpMember;
  onCancel: () => void;
  onSaved: (data: FollowUpData) => void;
}) {
  const [answers, setAnswers] = useState<(boolean | null)[]>(document.questions.map(() => null));
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    if (answers.some((value) => value === null) || note.trim().length < 3) {
      setError(answers.length ? "Répondez aux questions et indiquez d’où vient la réponse." : "Indiquez une note.");
      return;
    }

    setSaving(true);

    try {
      onSaved(
        await callApi<FollowUpData>(`/api/member/documents/${document.id}/paper`, "POST", {
          userId: member.userId,
          answers,
          note,
        }),
      );
      showToast("Réponse enregistrée.");
    } catch (cause) {
      setError(errorMessage(cause));
      setSaving(false);
    }
  }

  return (
    <div className="mt-3 space-y-3 rounded-xl bg-slate-50 p-3">
      {document.questions.map((question, index) => (
        <div key={index}>
          <p className="text-sm font-semibold text-slate-800">{question}</p>
          <AnswerButtons
            value={answers[index]}
            onChange={(value) =>
              setAnswers((current) => current.map((item, position) => (position === index ? value : item)))
            }
          />
        </div>
      ))}
      <input
        value={note}
        maxLength={300}
        placeholder={document.type === "sign" ? "Ex. : formulaire papier du 12/12" : "Ex. : lu en répétition le 12/12"}
        onChange={(event) => setNote(event.target.value)}
        className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base outline-none focus:border-blue-500"
      />
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={saving} className={buttonClass.secondary}>
          Annuler
        </button>
        <button type="button" onClick={save} disabled={saving} className={buttonClass.primary}>
          {saving && <LoaderCircle size={16} className="animate-spin" />}
          Enregistrer
        </button>
      </div>
    </div>
  );
}

export function FollowUpPanel({
  documentId,
  onClose,
  onChanged,
}: {
  documentId: string;
  onClose: () => void;
  onChanged: () => Promise<unknown>;
}) {
  const [data, setData] = useState<FollowUpData | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("todo");
  const [open, setOpen] = useState<string | null>(null);
  const [paper, setPaper] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    callApi<FollowUpData>(`/api/member/documents/${documentId}/follow-up`)
      .then(setData)
      .catch((cause) => setError(errorMessage(cause)));
  }, [documentId]);

  async function run(action: () => Promise<FollowUpData | void>, message: string) {
    setBusy(true);

    try {
      const result = await action();

      setData(result ?? (await callApi<FollowUpData>(`/api/member/documents/${documentId}/follow-up`)));
      setConfirm(null);
      showToast(message);
      notifyDocumentsChanged();
      void onChanged();
    } catch (cause) {
      showToast(errorMessage(cause), "error");
    } finally {
      setBusy(false);
    }
  }

  const document = data?.document;
  const members = data?.members ?? [];
  const done = members.filter((member) => member.response);
  const handle = members.filter(toHandle);
  const sign = document?.type === "sign";
  const verb = sign ? "signé" : "lu";

  const lists: Record<Filter, FollowUpMember[]> = {
    todo: members.filter((member) => !member.response),
    done,
    handle,
  };

  const filters: { key: Filter; label: string }[] = [
    { key: "todo", label: `Pas encore (${lists.todo.length})` },
    { key: "done", label: `Fait (${done.length})` },
    ...(handle.length > 0 ? [{ key: "handle" as const, label: `À traiter (${handle.length})` }] : []),
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40" onClick={onClose}>
      <aside
        className="flex h-full w-full flex-col bg-white shadow-2xl sm:max-w-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-center gap-3 bg-slate-900 px-5 py-4 text-white">
          <p className="min-w-0 flex-1 truncate text-base font-bold">Suivi · {document?.title ?? "…"}</p>
          <button type="button" onClick={onClose} aria-label="Fermer" className="rounded-md p-1 hover:bg-white/10">
            <X size={20} />
          </button>
        </div>

        {!data ? (
          <div className="flex flex-1 items-center justify-center gap-2 text-sm text-slate-500">
            {error || (
              <>
                <LoaderCircle size={16} className="animate-spin" />
                Chargement…
              </>
            )}
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="space-y-3 border-b border-slate-100 px-5 py-4">
              <p className="text-base font-semibold text-slate-900">
                {done.length} / {members.length} ont {verb}
              </p>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${members.length ? (done.length / members.length) * 100 : 0}%` }}
                />
              </div>

              {confirm === "all" ? (
                <div className="flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                  <span className="flex-1">Tout le monde devra recommencer. Sûr ?</span>
                  <button type="button" onClick={() => setConfirm(null)} className={`${smallButton} bg-white text-slate-700`}>
                    Non
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      run(
                        () => callApi<FollowUpData>(`/api/member/documents/${documentId}/reset`, "POST", {}),
                        "C’est redemandé à tout le monde.",
                      )
                    }
                    className={`${smallButton} bg-amber-600 text-white`}
                  >
                    Oui
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirm("all")}
                    disabled={done.length === 0}
                    className={`${smallButton} border border-slate-200 text-slate-700 hover:bg-slate-50`}
                  >
                    <RotateCcw size={15} />
                    Redemander à tout le monde
                  </button>
                  <button
                    type="button"
                    onClick={() => window.location.assign(`/api/member/documents/${documentId}/export`)}
                    className={`${smallButton} border border-slate-200 text-slate-700 hover:bg-slate-50`}
                  >
                    <Download size={15} />
                    Excel
                  </button>
                </div>
              )}
            </div>

            <div className="flex gap-1.5 overflow-x-auto border-b border-slate-100 px-5 py-3">
              {filters.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setFilter(item.key)}
                  className={`h-9 shrink-0 rounded-lg px-3 text-sm font-semibold ${
                    filter === item.key ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {lists[filter].length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-slate-500">Personne ici.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {lists[filter].map((member) => {
                  const response = member.response;
                  const alert = toHandle(member);

                  return (
                    <li key={member.userId} className={`px-5 py-4 ${alert ? "bg-amber-50/60" : ""}`}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900">{member.name}</p>
                          <p className="truncate text-xs text-slate-500">{member.email}</p>
                        </div>
                        {response && (
                          <span className="text-xs text-slate-500">
                            {verb === "lu" ? "Lu" : "Signé"} le {formatDocumentDate(response.createdAt)}
                          </span>
                        )}
                      </div>

                      {alert && (
                        <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-800">
                          <AlertTriangle size={13} />
                          A changé une réponse en Non le {formatDocumentDate(alert.createdAt)}
                        </p>
                      )}

                      {sign && response?.answers && (
                        <div className="mt-2 space-y-1">
                          {document?.questions.map((question, index) => (
                            <p key={index} className="flex items-center justify-between gap-3 text-sm text-slate-700">
                              <span className="min-w-0 truncate">{question}</span>
                              <AnswerBadge value={response.answers?.[index]} />
                            </p>
                          ))}
                        </div>
                      )}

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {alert && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              run(
                                () => callApi(`/api/member/documents/responses/${alert.id}/handled`, "POST").then(() => {}),
                                "Marqué comme traité.",
                              )
                            }
                            className={`${smallButton} bg-amber-600 text-white hover:bg-amber-700`}
                          >
                            Traité
                          </button>
                        )}
                        {(sign || !response) && (
                          <button
                            type="button"
                            onClick={() => setPaper(paper === member.userId ? null : member.userId)}
                            className={`${smallButton} border border-slate-200 text-slate-700 hover:bg-slate-50`}
                          >
                            Papier
                          </button>
                        )}
                        {member.history.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setOpen(open === member.userId ? null : member.userId)}
                            className={`${smallButton} text-blue-700 hover:bg-blue-50`}
                          >
                            Historique
                          </button>
                        )}
                        {response &&
                          (confirm === member.userId ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                run(
                                  () =>
                                    callApi<FollowUpData>(`/api/member/documents/${documentId}/reset`, "POST", {
                                      userId: member.userId,
                                    }),
                                  "Remis à zéro.",
                                )
                              }
                              className={`${smallButton} bg-red-600 text-white`}
                            >
                              Confirmer la remise à zéro
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirm(member.userId)}
                              className={`${smallButton} text-slate-600 hover:bg-slate-100`}
                            >
                              <RotateCcw size={14} />
                              Remettre à zéro
                            </button>
                          ))}
                      </div>

                      {open === member.userId && (
                        <ul className="mt-2 space-y-1 border-l-2 border-slate-200 pl-3 text-xs text-slate-600">
                          {member.history.map((item) => (
                            <li key={item.id}>
                              {formatDocumentDate(item.createdAt)} ·{" "}
                              {item.answers ? `${item.answers.map((value) => (value ? "Oui" : "Non")).join(" / ")} · ` : ""}
                              {origin(item)}
                              {item.handledAt ? ` · traité par ${item.handledBy ?? "?"}` : ""}
                              {item.archivedAt ? ` · remis à zéro le ${formatDocumentDate(item.archivedAt)}` : ""}
                            </li>
                          ))}
                        </ul>
                      )}

                      {paper === member.userId && document && (
                        <PaperForm
                          document={document}
                          member={member}
                          onCancel={() => setPaper(null)}
                          onSaved={(result) => {
                            setData(result);
                            setPaper(null);
                            notifyDocumentsChanged();
                            void onChanged();
                          }}
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
