import { hasRolePermission } from "@/lib/permissions";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/server/auth/session";
import { findUserByEmail } from "@/server/auth/repository";
import { listMemberEntries } from "@/server/members/repository";
import { makeInvitationUrl } from "@/server/auth/invitation";
import { sendMemberInvitationEmail } from "@/server/email/member";
import {
  addAuthorizedEmail,
  deleteAuthorizedEmail,
  listAuthorizedEmails,
} from "@/server/auth/repository";

const emailSchema = z.object({
  email: z.string().trim().email().max(254),
});

const deleteSchema = z.object({
  id: z.string().uuid(),
});

async function requireAdmin() {
  const session = await getCurrentSession();

  if (!session) {
    return {
      error: NextResponse.json(
        { message: "Connexion requise." },
        { status: 401 },
      ),
    };
  }

  if (!hasRolePermission(session, "members")) {
    return {
      error: NextResponse.json({ message: "Accès refusé." }, { status: 403 }),
    };
  }

  return { session };
}

export async function GET() {
  try {
    const auth = await requireAdmin();

    if ("error" in auth) {
      return auth.error;
    }

    const emails = await listAuthorizedEmails();

    return NextResponse.json({ emails });
  } catch (error) {
    console.error("Unable to retrieve authorized emails:", error);

    return NextResponse.json(
      { message: "Impossible de charger les adresses email." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdmin();

    if ("error" in auth) {
      return auth.error;
    }

    const body = await request.json().catch(() => null);
    const parsed = emailSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ message: "Adresse email invalide." }, { status: 400 });
    }

    const email = parsed.data.email.trim().toLowerCase();
    await addAuthorizedEmail(email);
    let invitationSent = false;
    const existing = await findUserByEmail(email);
    if (!existing) {
      try {
        const member = (await listMemberEntries()).find(
          (entry) => entry.membershipId && entry.email.trim().toLowerCase() === email,
        );
        if (member?.membershipId) {
          await sendMemberInvitationEmail(
            email, makeInvitationUrl(request.url, email, member.membershipId),
          );
          invitationSent = true;
        }
      } catch (error) {
        console.error("Authorized email invitation failed:", error);
      }
    }
    return NextResponse.json({ ok: true, invitationSent }, { status: 201 });
  } catch (error) {
    console.error("Unable to add authorized email:", error);

    return NextResponse.json(
      { message: "Impossible d’ajouter l’adresse email." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAdmin();

    if ("error" in auth) {
      return auth.error;
    }

    const body = await request.json().catch(() => null);
    const parsed = deleteSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { message: "Adresse email invalide." },
        { status: 400 },
      );
    }

    await deleteAuthorizedEmail(parsed.data.id);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Unable to delete authorized email:", error);

    return NextResponse.json(
      { message: "Impossible de supprimer l’adresse email." },
      { status: 500 },
    );
  }
}


