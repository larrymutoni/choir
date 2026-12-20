import "server-only";

import { dbRequest } from "@/server/db/client";

export type CategoryRow = {
  id: string;
  name: string;
  sort_order: number;
};

export type DocumentRow = {
  id: string;
  file_id: string;
  category_id: string;
  title: string;
  type: "read" | "sign";
  questions: string;
  status: "draft" | "published";
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ResponseRow = {
  id: string;
  document_id: string;
  user_id: string;
  answers: string | null;
  signature_name: string | null;
  source: "member" | "admin";
  note: string | null;
  recorded_by_user_id: string | null;
  withdrawal: number;
  handled_at: string | null;
  handled_by_user_id: string | null;
  archived_at: string | null;
  created_at: string;
};

function send<T>(path: string, method: string, body: unknown) {
  return dbRequest<T>(path, { method, body: JSON.stringify(body) });
}

export function listDocumentRows() {
  return dbRequest<{ categories: CategoryRow[]; documents: DocumentRow[] }>("/v1/documents");
}

export function createDocumentRow(input: {
  fileId: string;
  categoryId: string;
  title: string;
  type: "read" | "sign";
  questions: string[];
  createdByUserId: string;
}) {
  return send<{ id: string }>("/v1/documents", "POST", input);
}

export function updateDocumentRow(input: {
  id: string;
  title?: string;
  categoryId?: string;
  questions?: string[];
  fileId?: string;
  status?: "published";
}) {
  return send<{ ok: true; previousFileId: string }>("/v1/documents", "PATCH", input);
}

export function createCategoryRow(name: string) {
  return send<{ id: string }>("/v1/document-categories", "POST", { name });
}

export function updateCategoryRow(id: string, name: string) {
  return send<{ ok: true }>("/v1/document-categories", "PATCH", { id, name });
}

export function deleteCategoryRow(id: string) {
  return send<{ ok: true }>("/v1/document-categories", "DELETE", { id });
}

export async function listResponseRows(filters: { documentId?: string; userId?: string; archived?: boolean }) {
  const params = new URLSearchParams();

  if (filters.documentId) {
    params.set("documentId", filters.documentId);
  }

  if (filters.userId) {
    params.set("userId", filters.userId);
  }

  if (filters.archived) {
    params.set("archived", "1");
  }

  const query = params.size > 0 ? `?${params}` : "";
  const result = await dbRequest<{ responses: ResponseRow[] }>(`/v1/document-responses${query}`);

  return result.responses;
}

export function createResponseRow(input: {
  documentId: string;
  userId: string;
  answers: boolean[] | null;
  signatureName: string | null;
  source: "member" | "admin";
  note: string | null;
  recordedByUserId: string;
}) {
  return send<{ id: string; withdrawal: boolean }>("/v1/document-responses", "POST", input);
}

export function archiveResponseRows(documentId: string, userId?: string) {
  return send<{ ok: true; archived: number }>("/v1/document-responses/archive", "POST", { documentId, userId });
}

export function handleResponseRow(id: string, userId: string) {
  return send<{ ok: true }>("/v1/document-responses/handled", "POST", { id, userId });
}
