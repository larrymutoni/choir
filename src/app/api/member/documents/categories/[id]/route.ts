import { NextResponse } from "next/server";
import { z } from "zod";

import { documentsSession, errorResponse } from "@/server/documents/access";
import { deleteCategory, renameCategory } from "@/server/documents/service";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

const schema = z.object({ name: z.string().trim().min(1).max(80) });

export async function PATCH(request: Request, context: Context) {
  const { error } = await documentsSession(true);

  if (error) {
    return error;
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ message: "Écrivez un nom." }, { status: 400 });
  }

  try {
    await renameCategory((await context.params).id, parsed.data.name);

    return NextResponse.json({ ok: true });
  } catch (cause) {
    return errorResponse(cause, "Impossible de renommer.");
  }
}

export async function DELETE(_request: Request, context: Context) {
  const { error } = await documentsSession(true);

  if (error) {
    return error;
  }

  try {
    await deleteCategory((await context.params).id);

    return NextResponse.json({ ok: true });
  } catch (cause) {
    return errorResponse(cause, "Impossible de supprimer.");
  }
}
