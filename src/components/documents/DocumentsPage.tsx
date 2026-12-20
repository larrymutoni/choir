"use client";

import {
  CheckCircle2,
  Download,
  Eye,
  FileText,
  FolderCog,
  LoaderCircle,
  Pencil,
  PenLine,
  Plus,
  Send,
  Trash2,
  UsersRound,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { downloadUrl } from "@/components/resources/types";
import { callApi, errorMessage, notifyDocumentsChanged } from "@/components/documents/api";
import { CategoriesModal } from "@/components/documents/CategoriesModal";
import { DocumentForm } from "@/components/documents/DocumentForm";
import { DocumentViewer } from "@/components/documents/DocumentViewer";
import { FollowUpPanel } from "@/components/documents/FollowUpPanel";
import { Modal, buttonClass } from "@/components/documents/Modal";
import { type DocumentsData, type MemberDocument, formatDocumentDate, isTodo } from "@/lib/documents";
import { showToast } from "@/lib/toast";

const iconButton =
  "inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900";

function Status({ document }: { document: MemberDocument }) {
  if (document.status === "draft") {
    return <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-bold text-amber-800">Brouillon</span>;
  }

  if (document.response) {
    return (
      <span className="inline-flex items-center gap-1 text-sm text-emerald-700">
        <CheckCircle2 size={14} />
        {document.type === "sign" ? "Signé" : "Lu"} le {formatDocumentDate(document.response.createdAt)}
      </span>
    );
  }

  return <span className="text-sm font-semibold text-amber-700">À faire</span>;
}

export function DocumentsPage() {
  const [data, setData] = useState<DocumentsData | null>(null);
  const [error, setError] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [viewing, setViewing] = useState<MemberDocument | null>(null);
  const [editing, setEditing] = useState<MemberDocument | "new" | null>(null);
  const [publishing, setPublishing] = useState<MemberDocument | null>(null);
  const [deleting, setDeleting] = useState<MemberDocument | null>(null);
  const [following, setFollowing] = useState<string | null>(null);
  const [managingCategories, setManagingCategories] = useState(false);
  const [sendEmail, setSendEmail] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () =>
      callApi<DocumentsData>("/api/member/documents")
        .then(setData)
        .catch((cause) => setError(errorMessage(cause))),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  if (!data) {
    return error ? (
      <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
    ) : (
      <div className="flex min-h-[300px] items-center justify-center gap-3 text-sm text-slate-500">
        <LoaderCircle size={20} className="animate-spin" />
        Chargement…
      </div>
    );
  }

  const { categories, documents, canManage, name } = data;

  const counts = Object.fromEntries(
    categories.map((category) => [category.id, documents.filter((item) => item.categoryId === category.id).length]),
  );

  const visibleCategories = canManage ? categories : categories.filter((category) => counts[category.id] > 0);
  const selectedId =
    visibleCategories.find((category) => category.id === categoryId)?.id ?? visibleCategories[0]?.id ?? null;
  const list = documents.filter((item) => item.categoryId === selectedId);
  const todo = documents.filter(isTodo);
  const categoryName = (id: string) => categories.find((category) => category.id === id)?.name ?? "";

  async function publish() {
    if (!publishing) {
      return;
    }

    setBusy(true);

    try {
      await callApi(`/api/member/documents/${publishing.id}/publish`, "POST", { sendEmail });
      showToast(sendEmail ? "Document publié, e-mail envoyé." : "Document publié.");
      setPublishing(null);
      setViewing(null);
      setSendEmail(false);
      notifyDocumentsChanged();
      await load();
    } catch (cause) {
      showToast(errorMessage(cause), "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleting) {
      return;
    }

    setBusy(true);

    try {
      await callApi(`/api/member/documents/${deleting.id}`, "DELETE");
      showToast("Document supprimé.");
      setDeleting(null);
      notifyDocumentsChanged();
      await load();
    } catch (cause) {
      showToast(errorMessage(cause), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="w-full space-y-5">
      {canManage && (
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={() => setManagingCategories(true)} className={buttonClass.secondary}>
            <FolderCog size={18} />
            Catégories
          </button>
          <button type="button" onClick={() => setEditing("new")} className={buttonClass.primary}>
            <Plus size={18} />
            Ajouter un document
          </button>
        </div>
      )}

      {todo.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-amber-200 bg-amber-50 shadow-sm">
          <p className="px-5 pt-4 text-base font-bold text-amber-900">
            À faire ({todo.length})
          </p>
          <ul className="space-y-2 p-3 sm:p-4">
            {todo.map((document) => (
              <li
                key={document.id}
                className="flex flex-col gap-3 rounded-xl bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <FileText size={22} className="shrink-0 text-red-600" />
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-slate-900">{document.title}</p>
                    <p className="text-sm text-slate-500">{categoryName(document.categoryId)}</p>
                  </div>
                </div>
                <button type="button" onClick={() => setViewing(document)} className={buttonClass.primary}>
                  {document.type === "sign" ? <PenLine size={18} /> : <Eye size={18} />}
                  {document.type === "sign" ? "Lire et signer" : "Lire"}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {visibleCategories.length === 0 ? (
        <p className="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center text-base text-slate-500">
          Aucun document pour le moment.
        </p>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:grid md:grid-cols-[240px_1fr]">
          <nav className="flex gap-1.5 overflow-x-auto border-b border-slate-200 p-3 md:block md:space-y-1 md:border-b-0 md:border-r">
            {visibleCategories.map((category) => {
              const active = category.id === selectedId;

              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setCategoryId(category.id)}
                  className={`flex h-10 shrink-0 items-center justify-between gap-3 rounded-lg px-3 text-left text-sm font-semibold md:w-full ${
                    active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span className="truncate">{category.name}</span>
                  <span className={`text-xs ${active ? "text-white/70" : "text-slate-400"}`}>{counts[category.id]}</span>
                </button>
              );
            })}
          </nav>

          <div className="min-w-0">
            {list.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-slate-500">Aucun document dans cette catégorie.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {list.map((document) => (
                  <li key={document.id} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <FileText size={22} className="shrink-0 text-red-600" />
                      <div className="min-w-0">
                        <p className="truncate text-base font-semibold text-slate-900">{document.title}</p>
                        <Status document={document} />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      {canManage && document.status === "draft" && (
                        <button
                          type="button"
                          onClick={() => setPublishing(document)}
                          className="mr-1 inline-flex h-10 items-center gap-2 rounded-lg bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700"
                        >
                          <Send size={16} />
                          Publier
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setViewing(document)}
                        className={
                          isTodo(document)
                            ? "mr-1 inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
                            : "mr-1 inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        }
                      >
                        {document.type === "sign" && document.status === "published" ? (
                          <PenLine size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                        {isTodo(document)
                          ? document.type === "sign"
                            ? "Lire et signer"
                            : "Lire"
                          : document.type === "sign" && document.response
                            ? "Voir / modifier"
                            : "Ouvrir"}
                      </button>
                      {document.file && document.status === "published" && (
                        <a href={downloadUrl(document.file)} title="Télécharger" aria-label="Télécharger" className={iconButton}>
                          <Download size={19} />
                        </a>
                      )}
                      {canManage && (
                        <>
                          {document.status === "published" && (
                            <button
                              type="button"
                              onClick={() => setFollowing(document.id)}
                              title="Suivi"
                              aria-label="Suivi"
                              className={iconButton}
                            >
                              <UsersRound size={19} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setEditing(document)}
                            title="Modifier"
                            aria-label="Modifier"
                            className={iconButton}
                          >
                            <Pencil size={18} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleting(document)}
                            title="Supprimer"
                            aria-label="Supprimer"
                            className={`${iconButton} hover:bg-red-50 hover:text-red-600`}
                          >
                            <Trash2 size={18} />
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {viewing && (
        <DocumentViewer
          key={`${viewing.id}-${viewing.response?.id ?? "none"}`}
          document={viewing}
          name={name}
          onClose={() => setViewing(null)}
          onDone={() => {
            setViewing(null);
            void load();
          }}
          onPublish={canManage ? () => setPublishing(viewing) : undefined}
        />
      )}

      {editing && (
        <DocumentForm
          document={editing === "new" ? undefined : editing}
          categories={categories}
          defaultCategoryId={selectedId ?? undefined}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            showToast(message);
            void load();
          }}
        />
      )}

      {publishing && (
        <Modal
          title="Publier ce document ?"
          onClose={busy ? undefined : () => setPublishing(null)}
          footer={
            <>
              <button type="button" onClick={() => setPublishing(null)} disabled={busy} className={buttonClass.secondary}>
                Annuler
              </button>
              <button type="button" onClick={publish} disabled={busy} className={buttonClass.publish}>
                {busy ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />}
                Publier
              </button>
            </>
          }
        >
          <p className="text-base font-semibold text-slate-900">{publishing.title}</p>
          <p className="mt-2 text-base text-slate-600">Les membres le verront dans « À faire ».</p>
          <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl bg-slate-50 p-4">
            <input
              type="checkbox"
              checked={sendEmail}
              onChange={(event) => setSendEmail(event.target.checked)}
              className="h-5 w-5 shrink-0 accent-slate-900"
            />
            <span className="text-base text-slate-800">Envoyer aussi un e-mail aux membres</span>
          </label>
        </Modal>
      )}

      {deleting && (
        <Modal
          title="Supprimer ce document ?"
          onClose={busy ? undefined : () => setDeleting(null)}
          footer={
            <>
              <button type="button" onClick={() => setDeleting(null)} disabled={busy} className={buttonClass.secondary}>
                Annuler
              </button>
              <button type="button" onClick={remove} disabled={busy} className={buttonClass.danger}>
                {busy ? <LoaderCircle size={16} className="animate-spin" /> : <Trash2 size={16} />}
                Supprimer
              </button>
            </>
          }
        >
          <p className="text-base font-semibold text-slate-900">{deleting.title}</p>
          <p className="mt-2 text-base text-slate-600">Le document et ses réponses seront supprimés.</p>
        </Modal>
      )}

      {following && <FollowUpPanel documentId={following} onClose={() => setFollowing(null)} onChanged={load} />}

      {managingCategories && (
        <CategoriesModal
          categories={categories}
          counts={counts}
          onClose={() => setManagingCategories(false)}
          onChanged={load}
        />
      )}
    </main>
  );
}
