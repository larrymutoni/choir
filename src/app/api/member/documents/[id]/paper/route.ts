import { NextResponse } from "next/server";
import { z } from "zod";

import { documentsSession, errorResponse } from "@/server/documents/access";
import { getFollowUp, recordPaperResponse } from "@/server/documents/service";

export const runtime = "nodejs";

const schema = z.object({
  userId: z.string().min(1),
  answers: z.array(z.boolean()).max(10),
  note: z.string().trim().min(3).max(300),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { session, error } = await documentsSession(true);

  if (error) {
    return error;
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json(
      { message: "Répondez aux questions et indiquez d’où vient la réponse." },
      { status: 400 },
    );
  }

  try {
    const { id } = await context.params;

    await recordPaperResponse(session, { id, ...parsed.data });

    return NextResponse.json(await getFollowUp(id));
  } catch (cause) {
    return errorResponse(cause, "Impossible d’enregistrer.");
  }
}
