import { NextResponse } from "next/server";

import { documentsSession, errorResponse } from "@/server/documents/access";
import { markHandled } from "@/server/documents/service";

export const runtime = "nodejs";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { session, error } = await documentsSession(true);

  if (error) {
    return error;
  }

  try {
    await markHandled((await context.params).id, session.user_id);

    return NextResponse.json({ ok: true });
  } catch (cause) {
    return errorResponse(cause, "Impossible d’enregistrer.");
  }
}
