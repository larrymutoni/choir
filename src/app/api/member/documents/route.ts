import { NextResponse } from "next/server";
import { z } from "zod";

import { documentsSession, errorResponse } from "@/server/documents/access";
import { createDocument, getDocumentsForUser } from "@/server/documents/service";

export const runtime = "nodejs";

const schema = z.object({
  fileId: z.string().min(1),
  categoryId: z.string().min(1),
  title: z.string().trim().min(1).max(150),
  type: z.enum(["read", "sign"]),
  questions: z.array(z.string().max(200)).max(10).default([]),
});

export async function GET() {
  const { session, error } = await documentsSession();

  if (error) {
    return error;
  }

  try {
    return NextResponse.json(await getDocumentsForUser(session));
  } catch (cause) {
    return errorResponse(cause, "Impossible de charger les documents.");
  }
}

export async function POST(request: Request) {
  const { session, error } = await documentsSession(true);

  if (error) {
    return error;
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ message: "Remplissez tous les champs." }, { status: 400 });
  }

  try {
    return NextResponse.json(await createDocument(session, parsed.data), { status: 201 });
  } catch (cause) {
    return errorResponse(cause, "Impossible d’ajouter le document.");
  }
}
