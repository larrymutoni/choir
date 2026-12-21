import { NextResponse } from "next/server";
import { z } from "zod";

import { hasRolePermission } from "@/lib/permissions";
import { getCurrentSession } from "@/server/auth/session";
import { saveMaintenance } from "@/server/maintenance";

const schema = z.object({
  enabled: z.boolean(),
  message: z.string().max(500).default(""),
});

export async function POST(request: Request) {
  const session = await getCurrentSession();

  if (!session) {
    return NextResponse.json({ message: "Connexion requise." }, { status: 401 });
  }

  if (!hasRolePermission(session, "technical")) {
    return NextResponse.json({ message: "Accès refusé." }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ message: "Données invalides." }, { status: 400 });
  }

  try {
    await saveMaintenance(parsed.data);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Maintenance:", error);

    return NextResponse.json({ message: "Impossible d’enregistrer." }, { status: 500 });
  }
}
