import { NextResponse } from "next/server";

import { documentsSession, errorResponse } from "@/server/documents/access";
import { countTodo } from "@/server/documents/service";

export const runtime = "nodejs";

export async function GET() {
  const { session, error } = await documentsSession();

  if (error) {
    return error;
  }

  try {
    return NextResponse.json({ count: await countTodo(session.user_id) });
  } catch (cause) {
    return errorResponse(cause, "Impossible de compter les documents.");
  }
}
