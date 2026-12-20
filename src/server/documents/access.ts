import "server-only";

import { NextResponse } from "next/server";

import { hasRolePermission } from "@/lib/permissions";
import { getCurrentSession } from "@/server/auth/session";

export type DocumentsSession = NonNullable<Awaited<ReturnType<typeof getCurrentSession>>>;

export function canManageDocuments(session: DocumentsSession) {
  return hasRolePermission(session, "documents");
}

export async function documentsSession(manage = false) {
  const session = await getCurrentSession();

  if (!session) {
    return {
      session: null,
      error: NextResponse.json({ message: "Connexion requise." }, { status: 401 }),
    };
  }

  if (manage && !canManageDocuments(session)) {
    return {
      session: null,
      error: NextResponse.json({ message: "Accès refusé." }, { status: 403 }),
    };
  }

  return { session, error: null };
}

export function errorResponse(cause: unknown, fallback: string) {
  if (cause instanceof Error && "status" in cause && typeof cause.status === "number") {
    return NextResponse.json({ message: cause.message }, { status: cause.status });
  }

  console.error(`${fallback}:`, cause);

  return NextResponse.json({ message: fallback }, { status: 500 });
}
