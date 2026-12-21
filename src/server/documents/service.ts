import "server-only";

import type { ResourceFile } from "@/components/resources/types";
import type {
  DocumentResponse,
  DocumentsData,
  FollowUpData,
  MemberDocument,
} from "@/lib/documents";
import { listUsers } from "@/server/auth/repository";
import { type DocumentsSession, canManageDocuments } from "@/server/documents/access";
import {
  type DocumentRow,
  type ResponseRow,
  archiveResponseRows,
  createCategoryRow,
  createDocumentRow,
  createResponseRow,
  deleteCategoryRow,
  handleResponseRow,
  listDocumentRows,
  listResponseRows,
  updateCategoryRow,
  updateDocumentRow,
} from "@/server/documents/repository";
import { createMemberNotification } from "@/server/notifications/repository";
import { notifyMembersOfUpdate } from "@/server/notifications/service";
import { deleteResourceFile, listResources, updateResourceFile } from "@/server/resources/repository";

export class DocumentError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

type Names = Map<string, string>;

function fullName(user: { firstname: string; lastname: string }) {
  return `${user.firstname} ${user.lastname}`;
}

async function userNames() {
  const users = await listUsers();

  return { users, names: new Map(users.map((user) => [user.id, fullName(user)])) as Names };
}

function mapResponse(row: ResponseRow, names: Names): DocumentResponse {
  return {
    id: row.id,
    answers: row.answers ? (JSON.parse(row.answers) as boolean[]) : null,
    signatureName: row.signature_name,
    source: row.source,
    note: row.note,
    recordedBy: row.recorded_by_user_id ? names.get(row.recorded_by_user_id) ?? null : null,
    withdrawal: Boolean(row.withdrawal),
    handledAt: row.handled_at,
    handledBy: row.handled_by_user_id ? names.get(row.handled_by_user_id) ?? null : null,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
  };
}

function mapDocument(row: DocumentRow, files: Map<string, ResourceFile>): MemberDocument {
  return {
    id: row.id,
    title: row.title,
    categoryId: row.category_id,
    type: row.type,
    questions: JSON.parse(row.questions) as string[],
    status: row.status,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    file: files.get(row.file_id) ?? null,
    response: null,
  };
}

async function loadFiles() {
  const { documents } = await listResources(true);

  return new Map(documents.map((file) => [file.id, file]));
}

async function findDocument(id: string) {
  const { documents } = await listDocumentRows();
  const row = documents.find((item) => item.id === id);

  if (!row) {
    throw new DocumentError("Document introuvable.", 404);
  }

  return row;
}

function latestByDocument(rows: ResponseRow[]) {
  const latest = new Map<string, ResponseRow>();

  for (const row of rows) {
    if (!latest.has(row.document_id)) {
      latest.set(row.document_id, row);
    }
  }

  return latest;
}

export async function getDocumentsForUser(session: DocumentsSession): Promise<DocumentsData> {
  const canManage = canManageDocuments(session);

  const [{ categories, documents }, files, responses, { names }] = await Promise.all([
    listDocumentRows(),
    loadFiles(),
    listResponseRows({ userId: session.user_id }),
    userNames(),
  ]);

  const latest = latestByDocument(responses);

  return {
    canManage,
    name: fullName(session),
    categories: categories.map((category) => ({
      id: category.id,
      name: category.name,
      sortOrder: category.sort_order,
    })),
    documents: documents
      .filter((row) => canManage || row.status === "published")
      .map((row) => {
        const response = latest.get(row.id);

        return {
          ...mapDocument(row, files),
          response: response ? mapResponse(response, names) : null,
        };
      }),
  };
}

export async function countTodo(userId: string) {
  const [{ documents }, responses] = await Promise.all([listDocumentRows(), listResponseRows({ userId })]);
  const done = new Set(responses.map((row) => row.document_id));

  return documents.filter((row) => row.status === "published" && !done.has(row.id)).length;
}

function cleanQuestions(type: "read" | "sign", questions: string[]) {
  const list = type === "sign" ? questions.map((item) => item.trim()).filter(Boolean) : [];

  if (type === "sign" && list.length === 0) {
    throw new DocumentError("Ajoutez au moins une question.");
  }

  return list;
}

export async function createDocument(
  session: DocumentsSession,
  input: { fileId: string; categoryId: string; title: string; type: "read" | "sign"; questions: string[] },
) {
  return createDocumentRow({
    ...input,
    questions: cleanQuestions(input.type, input.questions),
    createdByUserId: session.user_id,
  });
}

export async function updateDocument(input: {
  id: string;
  title?: string;
  categoryId?: string;
  questions?: string[];
  fileId?: string;
  resetAll?: boolean;
}) {
  const row = await findDocument(input.id);

  if (input.questions && row.status === "published") {
    const before = JSON.parse(row.questions) as string[];

    if (JSON.stringify(before) !== JSON.stringify(input.questions.map((item) => item.trim()))) {
      throw new DocumentError("Les questions ne peuvent plus changer après la publication.");
    }
  }

  if (input.fileId) {
    const files = await loadFiles();
    const file = files.get(input.fileId);

    if (!file) {
      throw new DocumentError("Fichier introuvable.");
    }

    if (row.status === "published") {
      await updateResourceFile({
        id: file.id,
        title: file.title,
        category: file.category,
        description: file.description,
        downloadable: file.downloadable,
        published: true,
        sortOrder: file.sortOrder,
      });
    }
  }

  await updateDocumentRow({
    id: input.id,
    title: input.title,
    categoryId: input.categoryId,
    questions: input.questions && row.status === "draft" ? cleanQuestions(row.type, input.questions) : undefined,
    fileId: input.fileId,
  });

  if (input.fileId && input.fileId !== row.file_id) {
    await deleteResourceFile(row.file_id);
  }

  if (input.resetAll && row.status === "published") {
    await archiveResponseRows(input.id);
  }
}

export async function publishDocument(
  session: DocumentsSession,
  id: string,
  options: { sendEmail: boolean; appUrl: string },
) {
  const row = await findDocument(id);
  const files = await loadFiles();
  const file = files.get(row.file_id);

  if (file) {
    await updateResourceFile({
      id: file.id,
      title: file.title,
      category: file.category,
      description: file.description,
      downloadable: file.downloadable,
      published: true,
      sortOrder: file.sortOrder,
    });
  }

  await updateDocumentRow({ id, status: "published" });

  if (options.sendEmail) {
    await notifyMembersOfUpdate({
      message: `Nouveau document : ${row.title}`,
      href: "/membre/documents",
      kind: "documents",
      createdByUserId: session.user_id,
      appUrl: options.appUrl,
      sendEmail: true,
    });
  }
}

export async function deleteDocument(id: string) {
  const row = await findDocument(id);

  await deleteResourceFile(row.file_id);
}

export async function createCategory(name: string) {
  return createCategoryRow(name.trim());
}

export async function renameCategory(id: string, name: string) {
  await updateCategoryRow(id, name.trim());
}

export async function deleteCategory(id: string) {
  try {
    await deleteCategoryRow(id);
  } catch (cause) {
    if (cause instanceof Error && cause.message.includes("409")) {
      throw new DocumentError("Cette catégorie contient encore des documents.", 409);
    }

    throw cause;
  }
}

export async function respondToDocument(session: DocumentsSession, id: string, answers: boolean[] | null) {
  const row = await findDocument(id);

  if (row.status !== "published") {
    throw new DocumentError("Ce document n’est pas publié.");
  }

  const questions = JSON.parse(row.questions) as string[];

  if (row.type === "sign" && (!answers || answers.length !== questions.length)) {
    throw new DocumentError("Répondez à toutes les questions.");
  }

  const name = fullName(session);

  const result = await createResponseRow({
    documentId: id,
    userId: session.user_id,
    answers: row.type === "sign" ? answers : null,
    signatureName: row.type === "sign" ? name : null,
    source: "member",
    note: null,
    recordedByUserId: session.user_id,
  });

  if (result.withdrawal) {
    const users = await listUsers();
    const managers = users.filter(
      (user) =>
        user.status === "active" &&
        user.id !== session.user_id &&
        (user.role === "admin" || user.role === "super_admin"),
    );

    if (managers.length > 0) {
      await createMemberNotification({
        id: crypto.randomUUID(),
        message: `${name} a changé sa réponse : ${row.title}`,
        href: "/membre/documents",
        kind: "documents",
        createdByUserId: session.user_id,
        recipientUserIds: managers.map((user) => user.id),
        createdAt: new Date().toISOString(),
      });
    }
  }
}

export async function getFollowUp(id: string): Promise<FollowUpData> {
  const [row, files, responses, { users, names }] = await Promise.all([
    findDocument(id),
    loadFiles(),
    listResponseRows({ documentId: id, archived: true }),
    userNames(),
  ]);

  return {
    document: mapDocument(row, files),
    members: users
      .filter((user) => user.status === "active")
      .sort((a, b) => `${a.lastname} ${a.firstname}`.localeCompare(`${b.lastname} ${b.firstname}`))
      .map((user) => {
        const history = responses.filter((item) => item.user_id === user.id).map((item) => mapResponse(item, names));

        return {
          userId: user.id,
          name: fullName(user),
          email: user.email,
          response: history.find((item) => !item.archivedAt) ?? null,
          history,
        };
      }),
  };
}

export async function recordPaperResponse(
  session: DocumentsSession,
  input: { id: string; userId: string; answers: boolean[]; note: string },
) {
  const row = await findDocument(input.id);
  const questions = JSON.parse(row.questions) as string[];

  const sign = row.type === "sign";

  if (sign ? input.answers.length !== questions.length : input.answers.length > 0) {
    throw new DocumentError("Répondez à toutes les questions.");
  }

  await createResponseRow({
    documentId: input.id,
    userId: input.userId,
    answers: sign ? input.answers : null,
    signatureName: null,
    source: "admin",
    note: input.note,
    recordedByUserId: session.user_id,
  });
}

export async function resetResponses(id: string, userId?: string) {
  await findDocument(id);
  await archiveResponseRows(id, userId);
}

export async function markHandled(responseId: string, adminId: string) {
  await handleResponseRow(responseId, adminId);
}
