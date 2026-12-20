import { NextResponse } from "next/server";
import { z } from "zod";

import { documentsSession, errorResponse } from "@/server/documents/access";
import { deleteDocument, updateDocument } from "@/server/documents/service";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

const schema = z.object({
  title: z.string().trim().min(1).max(150).optional(),
  categoryId: z.string().min(1).optional(),
  questions: z.array(z.string().max(200)).max(10).optional(),
  fileId: z.string().min(1).optional(),
  resetAll: z.boolean().optional(),
});

export async function PATCH(request: Request, context: Context) {
  const { error } = await documentsSession(true);

  if (error) {
    return error;
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ message: "Données invalides." }, { status: 400 });
  }

  try {
    await updateDocument({ id: (await context.params).id, ...parsed.data });

    return NextResponse.json({ ok: true });
  } catch (cause) {
    return errorResponse(cause, "Impossible d’enregistrer.");
  }
}

export async function DELETE(_request: Request, context: Context) {
  const { error } = await documentsSession(true);

  if (error) {
    return error;
  }

  try {
    await deleteDocument((await context.params).id);

    return NextResponse.json({ ok: true });
  } catch (cause) {
    return errorResponse(cause, "Impossible de supprimer.");
  }
}
