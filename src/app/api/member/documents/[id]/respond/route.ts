import { NextResponse } from "next/server";
import { z } from "zod";

import { documentsSession, errorResponse } from "@/server/documents/access";
import { respondToDocument } from "@/server/documents/service";

export const runtime = "nodejs";

const schema = z.object({
  answers: z.array(z.boolean()).max(10).nullable().default(null),
  confirm: z.literal(true),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { session, error } = await documentsSession();

  if (error) {
    return error;
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ message: "Données invalides." }, { status: 400 });
  }

  try {
    await respondToDocument(session, (await context.params).id, parsed.data.answers);

    return NextResponse.json({ ok: true });
  } catch (cause) {
    return errorResponse(cause, "Impossible d’enregistrer.");
  }
}
