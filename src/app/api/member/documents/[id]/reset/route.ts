import { NextResponse } from "next/server";
import { z } from "zod";

import { documentsSession, errorResponse } from "@/server/documents/access";
import { getFollowUp, resetResponses } from "@/server/documents/service";

export const runtime = "nodejs";

const schema = z.object({ userId: z.string().min(1).optional() });

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { error } = await documentsSession(true);

  if (error) {
    return error;
  }

  const parsed = schema.safeParse(await request.json().catch(() => ({})));

  if (!parsed.success) {
    return NextResponse.json({ message: "Données invalides." }, { status: 400 });
  }

  try {
    const { id } = await context.params;

    await resetResponses(id, parsed.data.userId);

    return NextResponse.json(await getFollowUp(id));
  } catch (cause) {
    return errorResponse(cause, "Impossible de remettre à zéro.");
  }
}
