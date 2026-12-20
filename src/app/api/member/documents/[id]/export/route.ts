import ExcelJS from "exceljs-hardened";
import { NextResponse } from "next/server";

import type { DocumentResponse } from "@/lib/documents";
import { documentsSession, errorResponse } from "@/server/documents/access";
import { getFollowUp } from "@/server/documents/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function date(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

function how(response: DocumentResponse) {
  return response.source === "admin" ? "Papier" : "En ligne";
}

function recordedBy(response: DocumentResponse) {
  return response.source === "admin" ? (response.recordedBy ?? "") : "";
}

function slug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { error } = await documentsSession(true);

  if (error) {
    return error;
  }

  try {
    const { document, members } = await getFollowUp((await context.params).id);
    const workbook = new ExcelJS.Workbook();

    workbook.creator = "Chorale Rayon de Soleil Lyon 6";

    const answersColumns = document.questions.map((question, index) => ({
      header: question,
      key: `q${index}`,
      width: 24,
    }));

    const current = workbook.addWorksheet("Suivi");

    current.columns = [
      { header: "Membre", key: "name", width: 28 },
      { header: "E-mail", key: "email", width: 30 },
      { header: "État", key: "state", width: 14 },
      { header: "Date", key: "date", width: 18 },
      ...answersColumns,
      { header: "Comment", key: "how", width: 12 },
      { header: "Saisi par", key: "recordedBy", width: 24 },
      { header: "Note", key: "note", width: 36 },
    ];

    for (const member of members) {
      const response = member.response;

      current.addRow({
        name: member.name,
        email: member.email,
        state: response ? (document.type === "sign" ? "Signé" : "Lu") : "Pas encore",
        date: response ? date(response.createdAt) : "",
        ...Object.fromEntries(
          document.questions.map((_, index) => [
            `q${index}`,
            response?.answers ? (response.answers[index] ? "Oui" : "Non") : "",
          ]),
        ),
        how: response ? how(response) : "",
        recordedBy: response ? recordedBy(response) : "",
        note: response?.note ?? "",
      });
    }

    const history = workbook.addWorksheet("Historique");

    history.columns = [
      { header: "Date", key: "date", width: 18 },
      { header: "Membre", key: "name", width: 28 },
      ...answersColumns,
      { header: "Comment", key: "how", width: 12 },
      { header: "Saisi par", key: "recordedBy", width: 24 },
      { header: "Remis à zéro le", key: "archived", width: 18 },
      { header: "Note", key: "note", width: 36 },
    ];

    const rows = members
      .flatMap((member) => member.history.map((response) => ({ member, response })))
      .sort((a, b) => b.response.createdAt.localeCompare(a.response.createdAt));

    for (const { member, response } of rows) {
      history.addRow({
        date: date(response.createdAt),
        name: member.name,
        ...Object.fromEntries(
          document.questions.map((_, index) => [
            `q${index}`,
            response.answers ? (response.answers[index] ? "Oui" : "Non") : "",
          ]),
        ),
        how: how(response),
        recordedBy: recordedBy(response),
        archived: response.archivedAt ? date(response.archivedAt) : "",
        note: response.note ?? "",
      });
    }

    for (const sheet of [current, history]) {
      sheet.getRow(1).font = { bold: true };
      sheet.views = [{ state: "frozen", ySplit: 1 }];
    }

    const buffer = await workbook.xlsx.writeBuffer();

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="suivi-${slug(document.title) || "document"}.xlsx"`,
      },
    });
  } catch (cause) {
    return errorResponse(cause, "Export impossible.");
  }
}
