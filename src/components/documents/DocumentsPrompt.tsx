"use client";

import { Eye, FileText, PenLine } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { callApi } from "@/components/documents/api";
import { DocumentViewer } from "@/components/documents/DocumentViewer";
import { Modal, buttonClass } from "@/components/documents/Modal";
import { type DocumentsData, type MemberDocument, isTodo } from "@/lib/documents";

export function DocumentsPrompt() {
  const pathname = usePathname();
  const [data, setData] = useState<DocumentsData | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [viewing, setViewing] = useState<MemberDocument | null>(null);

  function load() {
    return callApi<DocumentsData>("/api/member/documents")
      .then(setData)
      .catch(() => {});
  }

  useEffect(() => {
    void load();
  }, []);

  if (!data || dismissed || pathname.startsWith("/membre/documents")) {
    return null;
  }

  const todo = data.documents.filter(isTodo);

  if (viewing) {
    return (
      <DocumentViewer
        document={viewing}
        name={data.name}
        onClose={() => setViewing(null)}
        onDone={() => {
          setViewing(null);
          void load();
        }}
      />
    );
  }

  if (todo.length === 0) {
    return null;
  }

  return (
    <Modal
      icon={<FileText size={22} />}
      title={todo.length > 1 ? `${todo.length} documents à voir` : "1 document à voir"}
      footer={
        <button type="button" onClick={() => setDismissed(true)} className={buttonClass.secondary}>
          Plus tard
        </button>
      }
    >
      <ul className="space-y-2">
        {todo.map((document) => (
          <li
            key={document.id}
            className="flex flex-col gap-3 rounded-xl border border-slate-200 px-4 py-3 sm:flex-row sm:items-center"
          >
            <span className="min-w-0 flex-1 truncate text-base font-semibold text-slate-900">{document.title}</span>
            <button type="button" onClick={() => setViewing(document)} className={buttonClass.primary}>
              {document.type === "sign" ? <PenLine size={18} /> : <Eye size={18} />}
              {document.type === "sign" ? "Lire et signer" : "Lire"}
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
