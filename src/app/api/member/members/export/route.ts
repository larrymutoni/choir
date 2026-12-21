import ExcelJS from "exceljs-hardened";
import { NextResponse } from "next/server";

import { hasRolePermission } from "@/lib/permissions";
import { voiceLabel } from "@/lib/voices";
import { getCurrentSession } from "@/server/auth/session";
import { listMemberEntries, type MemberEntry } from "@/server/members/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function accountLabel(member: MemberEntry) {
  if (member.accountStatus === "active") {
    return "Actif";
  }

  if (member.accountStatus === "rejected") {
    return "Refusé";
  }

  if (member.isOfficial && !member.userId) {
    return "Non inscrit";
  }

  return "À valider";
}

export async function GET() {
  const session = await getCurrentSession();

  if (!session) {
    return NextResponse.json({ message: "Connexion requise." }, { status: 401 });
  }

  if (!hasRolePermission(session, "members")) {
    return NextResponse.json({ message: "Accès refusé." }, { status: 403 });
  }

  try {
    const members = (await listMemberEntries()).sort(
      (a, b) =>
        a.lastname.localeCompare(b.lastname, "fr") || a.firstname.localeCompare(b.firstname, "fr"),
    );

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Membres");

    workbook.creator = "Chorale Rayon de Soleil Lyon 6";

    sheet.columns = [
      { header: "Nom", key: "lastname", width: 22 },
      { header: "Prénom", key: "firstname", width: 20 },
      { header: "E-mail", key: "email", width: 32 },
      { header: "Téléphone", key: "phone", width: 16 },
      { header: "Pupitre", key: "voice", width: 14 },
      { header: "Rôle", key: "role", width: 22 },
      { header: "Compte", key: "account", width: 14 },
    ];

    for (const member of members) {
      sheet.addRow({
        lastname: member.lastname,
        firstname: member.firstname,
        email: member.email,
        phone: member.phone ?? "",
        voice: member.voiceType ? voiceLabel(member.voiceType) : "",
        role: member.roleName,
        account: accountLabel(member),
      });
    }

    sheet.getRow(1).font = { bold: true };
    sheet.views = [{ state: "frozen", ySplit: 1 }];
    sheet.autoFilter = { from: "A1", to: "G1" };

    const buffer = await workbook.xlsx.writeBuffer();
    const date = new Date().toISOString().slice(0, 10);

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="membres-${date}.xlsx"`,
      },
    });
  } catch (error) {
    console.error("Members export:", error);

    return NextResponse.json({ message: "Export impossible." }, { status: 500 });
  }
}
