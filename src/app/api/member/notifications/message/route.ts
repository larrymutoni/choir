import { NextResponse } from "next/server";
import { z } from "zod";

import { hasRolePermission } from "@/lib/permissions";
import { getCurrentSession } from "@/server/auth/session";
import { notifyMembersOfUpdate } from "@/server/notifications/service";

export const runtime = "nodejs";

const schema = z.object({
  message: z.string().trim().min(3).max(1000),
  sendEmail: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  const session = await getCurrentSession();

  if (!session) {
    return NextResponse.json({ message: "Connexion requise." }, { status: 401 });
  }

  if (!hasRolePermission(session, "members")) {
    return NextResponse.json({ message: "Accès refusé." }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ message: "Écrivez un message." }, { status: 400 });
  }

  try {
    const result = await notifyMembersOfUpdate({
      message: parsed.data.message,
      href: "/membre",
      kind: "message",
      createdByUserId: session.user_id,
      appUrl: new URL(request.url).origin,
      sendEmail: parsed.data.sendEmail,
      subject: "Message de la chorale",
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("Member message:", error);

    return NextResponse.json({ message: "Le message n’a pas pu être envoyé." }, { status: 500 });
  }
}
