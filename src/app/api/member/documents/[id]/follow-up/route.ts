import { NextResponse } from "next/server";

import { documentsSession, errorResponse } from "@/server/documents/access";
import { getFollowUp } from "@/server/documents/service";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { error } = await documentsSession(true);

  if (error) {
    return error;
  }

  try {
    return NextResponse.json(await getFollowUp((await context.params).id));
  } catch (cause) {
    return errorResponse(cause, "Impossible de charger le suivi.");
  }
}
