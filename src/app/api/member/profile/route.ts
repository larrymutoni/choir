import { NextResponse } from "next/server";
import { z } from "zod";

import { VOICE_TYPES } from "@/lib/voices";
import { getCurrentSession } from "@/server/auth/session";
import { updateMemberProfile } from "@/server/auth/service";

const schema = z.object({
  firstname: z.string().trim().min(2).max(80),
  lastname: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(30).optional().nullable(),
  voiceType: z.enum(VOICE_TYPES).nullable().optional(),
});

export async function PATCH(request: Request) {
  try {
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        { message: "Connexion requise." },
        { status: 401 },
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { message: "Informations du profil invalides." },
        { status: 400 },
      );
    }

    await updateMemberProfile(session.user_id, parsed.data);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Profile update failed:", error);

    if (
      error instanceof Error &&
      error.message.includes("Database request failed: 409")
    ) {
      return NextResponse.json(
        {
          message:
            "Cette adresse email est déjà utilisée.",
        },
        {
          status: 409,
        },
      );
    }

    return NextResponse.json(
      { message: "Impossible de modifier le profil." },
      { status: 500 },
    );
  }
}
