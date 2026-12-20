import { NextResponse } from "next/server";
import { z } from "zod";

import { documentsSession, errorResponse } from "@/server/documents/access";
import { publishDocument } from "@/server/documents/service";

export const runtime = "nodejs";

const schema = z.object({ sendEmail: z.boolean().default(false) });

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { session, error } = await documentsSession(true);

  if (error) {
    return error;
  }

  const parsed = schema.safeParse(await request.json().catch(() => ({})));

  if (!parsed.success) {
    return NextResponse.json({ message: "Données invalides." }, { status: 400 });
  }

  try {
    await publishDocument(session, (await context.params).id, {
      sendEmail: parsed.data.sendEmail,
      appUrl: new URL(request.url).origin,
    });

    return NextResponse.json({ ok: true });
  } catch (cause) {
    return errorResponse(cause, "Impossible de publier.");
  }
}
