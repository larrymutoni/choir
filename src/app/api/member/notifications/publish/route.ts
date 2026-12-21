import { hasRolePermission } from "@/lib/permissions";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentSession } from "@/server/auth/session";
import { notifyMembersOfUpdate } from "@/server/notifications/service";

export const runtime = "nodejs";

const schema = z.object({
  area: z.enum(["calendar", "resources", "gallery"]),
  sendEmail: z.boolean().optional().default(false),
  detail: z.string().trim().max(120).optional(),
});

type Area = z.infer<typeof schema>["area"];

const permissions: Record<Area, "calendar" | "resources" | "gallery"> = {
  calendar: "calendar",
  resources: "resources",
  gallery: "gallery",
};

function update(area: Area, detail?: string) {
  if (area === "calendar") {
    return {
      message: detail
        ? `Événement mis à jour : « ${detail} ».`
        : "Le calendrier a été mis à jour.",
      href: "/membre/calendrier",
    };
  }

  if (area === "resources") {
    return {
      message: detail
        ? `Chant mis à jour : « ${detail} ».`
        : "Le répertoire a été mis à jour.",
      href: "/membre/ressources",
    };
  }

  return {
    message: detail
      ? `Nouvelles photos dans l’album « ${detail} ».`
      : "De nouvelles photos sont dans la galerie.",
    href: "/membre/galerie",
  };
}

export async function POST(request: Request) {
  const session = await getCurrentSession();

  if (!session) {
    return NextResponse.json({ message: "Connexion requise." }, { status: 401 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ message: "Notification invalide." }, { status: 400 });
  }

  const { area, sendEmail, detail } = parsed.data;

  if (!hasRolePermission(session, permissions[area])) {
    return NextResponse.json({ message: "Accès refusé." }, { status: 403 });
  }

  try {
    const result = await notifyMembersOfUpdate({
      ...update(area, detail || undefined),
      kind: area,
      createdByUserId: session.user_id,
      appUrl: new URL(request.url).origin,
      sendEmail,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("Publish member update:", error);

    return NextResponse.json(
      { message: "La mise à jour a été enregistrée, mais la notification n'a pas pu être créée." },
      { status: 500 },
    );
  }
}
