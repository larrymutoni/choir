"use client";

import { FileText, LoaderCircle, Plus, Trash2, X } from "lucide-react";
import { useRef, useState } from "react";

import { callApi, errorMessage } from "@/components/documents/api";
import { Modal, buttonClass } from "@/components/documents/Modal";
import { DOCUMENT_FILE_CATEGORY, type DocumentCategory, type MemberDocument } from "@/lib/documents";

const MAX_MB = 50;

const inputClass =
  "mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base outline-none focus:border-blue-500";

async function uploadPdf(file: File) {
  const { uploadUrl } = await callApi<{ uploadUrl: string }>("/api/member/documents/upload-ticket", "POST");
  const body = new FormData();

  body.set("file", new File([file], file.name, { type: "application/pdf" }));
  body.set("kind", "document");
  body.set("title", file.name.replace(/\.[^.]+$/, ""));
  body.set("category", DOCUMENT_FILE_CATEGORY);
  body.set("published", "false");
  body.set("downloadable", "true");

  const response = await fetch(uploadUrl, { method: "POST", body });
  const result = (await response.json().catch(() => ({}))) as { id?: string };

  if (!response.ok || !result.id) {
    throw new Error("L’envoi du fichier a échoué.");
  }

  return result.id;
}

export function DocumentForm({
  document,
  categories,
  defaultCategoryId,
  onClose,
  onSaved,
}: {
  document?: MemberDocument;
  categories: DocumentCategory[];
  defaultCategoryId?: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const editing = Boolean(document);
  const locked = document?.status === "published";

  const [title, setTitle] = useState(document?.title ?? "");
  const [categoryId, setCategoryId] = useState(document?.categoryId ?? defaultCategoryId ?? categories[0]?.id ?? "");
  const [type, setType] = useState<"read" | "sign">(document?.type ?? "read");
  const [questions, setQuestions] = useState<string[]>(document?.questions.length ? document.questions : [""]);
  const [file, setFile] = useState<File | null>(null);
  const [resetAll, setResetAll] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function pick(list: FileList | null) {
    const chosen = list?.[0];

    if (!chosen) {
      return;
    }

    if (!chosen.name.toLowerCase().endsWith(".pdf")) {
      setError("PDF seulement.");
      return;
    }

    if (chosen.size > MAX_MB * 1024 * 1024) {
      setError(`Le fichier dépasse ${MAX_MB} Mo.`);
      return;
    }

    setError("");
    setFile(chosen);

    if (!title) {
      setTitle(chosen.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
    }
  }

  async function submit() {
    const cleanQuestions = questions.map((item) => item.trim()).filter(Boolean);

    if (!title.trim() || !categoryId) {
      setError("Écrivez un titre et choisissez une catégorie.");
      return;
    }

    if (!editing && !file) {
      setError("Choisissez un PDF.");
      return;
    }

    if (type === "sign" && cleanQuestions.length === 0) {
      setError("Ajoutez au moins une question.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const fileId = file ? await uploadPdf(file) : undefined;

      if (document) {
        await callApi(`/api/member/documents/${document.id}`, "PATCH", {
          title: title.trim(),
          categoryId,
          questions: type === "sign" && !locked ? cleanQuestions : undefined,
          fileId,
          resetAll: fileId ? resetAll : undefined,
        });
        onSaved("Document enregistré.");
      } else {
        await callApi("/api/member/documents", "POST", {
          fileId,
          categoryId,
          title: title.trim(),
          type,
          questions: type === "sign" ? cleanQuestions : [],
        });
        onSaved("Ajouté en brouillon.");
      }
    } catch (cause) {
      setError(errorMessage(cause));
      setSaving(false);
    }
  }

  return (
    <Modal
      title={editing ? "Modifier le document" : "Ajouter un document"}
      onClose={saving ? undefined : onClose}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={saving} className={buttonClass.secondary}>
            Annuler
          </button>
          <button type="button" onClick={submit} disabled={saving} className={buttonClass.primary}>
            {saving && <LoaderCircle size={16} className="animate-spin" />}
            {editing ? "Enregistrer" : "Ajouter"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label htmlFor="document-title" className="text-sm font-semibold text-slate-700">
            Titre
          </label>
          <input
            id="document-title"
            value={title}
            maxLength={150}
            onChange={(event) => setTitle(event.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="document-category" className="text-sm font-semibold text-slate-700">
            Catégorie
          </label>
          <select
            id="document-category"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            className={inputClass}
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        {!editing && (
          <div>
            <p className="text-sm font-semibold text-slate-700">Ce que le membre doit faire</p>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(
                [
                  ["read", "Lire"],
                  ["sign", "Répondre et signer"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setType(key)}
                  className={`h-11 rounded-lg border text-sm font-semibold ${
                    type === key
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {type === "sign" && (
          <div>
            <p className="text-sm font-semibold text-slate-700">Questions (réponse Oui ou Non)</p>
            {locked ? (
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-600">
                {questions.map((question, index) => (
                  <li key={index}>{question}</li>
                ))}
              </ul>
            ) : (
              <div className="mt-1.5 space-y-2">
                {questions.map((question, index) => (
                  <div key={index} className="flex gap-2">
                    <input
                      value={question}
                      maxLength={200}
                      placeholder="Ex. : Photos sur le site public"
                      onChange={(event) =>
                        setQuestions((current) =>
                          current.map((item, position) => (position === index ? event.target.value : item)),
                        )
                      }
                      className="h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-base outline-none focus:border-blue-500"
                    />
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setQuestions((current) => current.filter((_, position) => position !== index))}
                        aria-label="Retirer la question"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                ))}
                {questions.length < 10 && (
                  <button
                    type="button"
                    onClick={() => setQuestions((current) => [...current, ""])}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-blue-700 hover:bg-blue-50"
                  >
                    <Plus size={16} />
                    Ajouter une question
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <div>
          <p className="text-sm font-semibold text-slate-700">{editing ? "Remplacer le PDF" : "Fichier PDF"}</p>
          {file ? (
            <div className="mt-1.5 flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5">
              <FileText size={18} className="shrink-0 text-red-600" />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800">{file.name}</span>
              <button
                type="button"
                onClick={() => setFile(null)}
                aria-label="Retirer"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-1.5 flex h-12 w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 text-base font-semibold text-blue-700 hover:bg-blue-50"
            >
              <Plus size={18} />
              Choisir un PDF
            </button>
          )}
          <input
            ref={inputRef}
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={(event) => {
              pick(event.target.files);
              event.target.value = "";
            }}
          />
        </div>

        {editing && locked && file && (
          <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-slate-50 p-4">
            <input
              type="checkbox"
              checked={resetAll}
              onChange={(event) => setResetAll(event.target.checked)}
              className="h-5 w-5 shrink-0 accent-slate-900"
            />
            <span className="text-base text-slate-800">Redemander à tout le monde</span>
          </label>
        )}

        {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      </div>
    </Modal>
  );
}
