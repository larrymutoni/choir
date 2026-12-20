"use client";

import { Check, LoaderCircle, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";

import { callApi, errorMessage } from "@/components/documents/api";
import { Modal, buttonClass } from "@/components/documents/Modal";
import type { DocumentCategory } from "@/lib/documents";
import { showToast } from "@/lib/toast";

const iconButton =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30";

export function CategoriesModal({
  categories,
  counts,
  onClose,
  onChanged,
}: {
  categories: DocumentCategory[];
  counts: Record<string, number>;
  onClose: () => void;
  onChanged: () => Promise<unknown>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true);

    try {
      await action();
      await onChanged();
      showToast(message);
    } catch (cause) {
      showToast(errorMessage(cause), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Catégories"
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose} className={buttonClass.secondary}>
          Fermer
        </button>
      }
    >
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {categories.map((category) => {
          const count = counts[category.id] ?? 0;

          return (
            <li key={category.id} className="flex items-center gap-2 px-3 py-2">
              {editingId === category.id ? (
                <>
                  <input
                    value={editName}
                    maxLength={80}
                    autoFocus
                    onChange={(event) => setEditName(event.target.value)}
                    className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-base outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    disabled={busy || !editName.trim()}
                    aria-label="Enregistrer"
                    onClick={() =>
                      run(async () => {
                        await callApi(`/api/member/documents/categories/${category.id}`, "PATCH", { name: editName });
                        setEditingId(null);
                      }, "Catégorie renommée.")
                    }
                    className={iconButton}
                  >
                    <Check size={18} />
                  </button>
                  <button type="button" aria-label="Annuler" onClick={() => setEditingId(null)} className={iconButton}>
                    <X size={18} />
                  </button>
                </>
              ) : (
                <>
                  <span className="min-w-0 flex-1 truncate text-base text-slate-900">{category.name}</span>
                  <span className="text-xs text-slate-400">{count}</span>
                  <button
                    type="button"
                    aria-label="Renommer"
                    title="Renommer"
                    onClick={() => {
                      setEditingId(category.id);
                      setEditName(category.name);
                    }}
                    className={iconButton}
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    type="button"
                    aria-label="Supprimer"
                    title={count > 0 ? "Videz d’abord la catégorie" : "Supprimer"}
                    disabled={busy || count > 0}
                    onClick={() =>
                      run(
                        () => callApi(`/api/member/documents/categories/${category.id}`, "DELETE"),
                        "Catégorie supprimée.",
                      )
                    }
                    className={`${iconButton} hover:bg-red-50 hover:text-red-600`}
                  >
                    <Trash2 size={17} />
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ul>

      <form
        className="mt-4 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();

          if (newName.trim()) {
            void run(async () => {
              await callApi("/api/member/documents/categories", "POST", { name: newName });
              setNewName("");
            }, "Catégorie ajoutée.");
          }
        }}
      >
        <input
          value={newName}
          maxLength={80}
          placeholder="Nouvelle catégorie"
          onChange={(event) => setNewName(event.target.value)}
          className="h-11 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-base outline-none focus:border-blue-500"
        />
        <button type="submit" disabled={busy || !newName.trim()} className={buttonClass.primary}>
          {busy ? <LoaderCircle size={16} className="animate-spin" /> : <Plus size={18} />}
          Ajouter
        </button>
      </form>
    </Modal>
  );
}
