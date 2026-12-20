import { NextResponse } from "next/server";
import { z } from "zod";

import { documentsSession, errorResponse } from "@/server/documents/access";
import { createCategory } from "@/server/documents/service";

export const runtime = "nodejs";

const schema = z.object({ name: z.string().trim().min(1).max(80) });

export async function POST(request: Request) {
  const { error } = await documentsSession(true);

  if (error) {
    return error;
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ message: "Écrivez un nom." }, { status: 400 });
  }

  try {
    return NextResponse.json(await createCategory(parsed.data.name), { status: 201 });
  } catch (cause) {
    return errorResponse(cause, "Impossible d’ajouter la catégorie.");
  }
}
