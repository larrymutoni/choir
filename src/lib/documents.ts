import type { ResourceFile } from "@/components/resources/types";

export type DocumentType = "read" | "sign";

export type DocumentStatus = "draft" | "published";

export type DocumentCategory = {
  id: string;
  name: string;
  sortOrder: number;
};

export type DocumentResponse = {
  id: string;
  answers: boolean[] | null;
  signatureName: string | null;
  source: "member" | "admin";
  note: string | null;
  recordedBy: string | null;
  withdrawal: boolean;
  handledAt: string | null;
  handledBy: string | null;
  archivedAt: string | null;
  createdAt: string;
};

export type MemberDocument = {
  id: string;
  title: string;
  categoryId: string;
  type: DocumentType;
  questions: string[];
  status: DocumentStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  file: ResourceFile | null;
  response: DocumentResponse | null;
};

export type DocumentsData = {
  categories: DocumentCategory[];
  documents: MemberDocument[];
  canManage: boolean;
  name: string;
};

export type FollowUpMember = {
  userId: string;
  name: string;
  email: string;
  response: DocumentResponse | null;
  history: DocumentResponse[];
};

export type FollowUpData = {
  document: MemberDocument;
  members: FollowUpMember[];
};

export const DOCUMENT_FILE_CATEGORY = "member-document";

export const DOCUMENTS_CHANGED_EVENT = "chorale:documents-changed";

export function isTodo(document: MemberDocument) {
  return document.status === "published" && !document.response;
}

export function formatDocumentDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "short" }).format(new Date(value));
}
