import {
  NextResponse,
} from "next/server";

import {
  getCurrentSession,
} from "@/server/auth/session";

import { listMemberEntries } from "@/server/members/repository";

function workerConfig() {
  const url =
    process.env.DB_PROXY_URL;

  const secret =
    process.env.DB_PROXY_SECRET;

  if (!url || !secret) {
    throw new Error(
      "DB proxy configuration is missing.",
    );
  }

  return {
    url:
      url.replace(/\/$/, ""),
    secret,
  };
}

export async function GET(
  _request: Request,
  context: {
    params: Promise<{
      userId: string;
    }>;
  },
) {
  const session =
    await getCurrentSession();

  if (!session) {
    return NextResponse.json(
      {
        message:
          "Connexion requise.",
      },
      {
        status: 401,
      },
    );
  }

  if (
    session.role !== "admin" &&
    session.role !==
      "super_admin"
  ) {
    return NextResponse.json(
      {
        message:
          "Accès refusé.",
      },
      {
        status: 403,
      },
    );
  }

  const {
    userId,
  } =
    await context.params;

  if (!userId) {
    return NextResponse.json(
      {
        message:
          "Membre invalide.",
      },
      {
        status: 400,
      },
    );
  }

  try {
    const config =
      workerConfig();

    const target =
      new URL(
        `${config.url}/v1/users/avatar`,
      );

    target.searchParams.set(
      "userId",
      userId,
    );

    const response =
      await fetch(
        target,
        {
          headers: {
            Authorization:
              `Bearer ${config.secret}`,
          },
          cache:
            "no-store",
        },
      );

    if (
      response.status ===
      404
    ) {
      return new Response(
        null,
        {
          status: 404,
        },
      );
    }

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            "Impossible de charger la photo.",
        },
        {
          status:
            response.status,
        },
      );
    }

    const headers =
      new Headers();

    headers.set(
      "Content-Type",
      response.headers.get(
        "Content-Type",
      ) ??
        "application/octet-stream",
    );

    headers.set(
      "Cache-Control",
      "private, max-age=300",
    );

    const etag =
      response.headers.get(
        "ETag",
      );

    if (etag) {
      headers.set(
        "ETag",
        etag,
      );
    }

    return new Response(
      response.body,
      {
        status: 200,
        headers,
      },
    );
  } catch (error) {
    console.error(
      "Member avatar:",
      error,
    );

    return NextResponse.json(
      {
        message:
          "Impossible de charger la photo.",
      },
      {
        status: 500,
      },
    );
  }
}

const MAX_AVATAR_SIZE = 4 * 1024 * 1024;

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

async function editableTarget(context: { params: Promise<{ userId: string }> }) {
  const session = await getCurrentSession();

  if (!session) {
    return { error: NextResponse.json({ message: "Connexion requise." }, { status: 401 }) };
  }

  if (session.role !== "admin" && session.role !== "super_admin") {
    return { error: NextResponse.json({ message: "Accès refusé." }, { status: 403 }) };
  }

  const { userId } = await context.params;
  const target = (await listMemberEntries()).find((member) => member.userId === userId);

  if (!target) {
    return { error: NextResponse.json({ message: "Membre introuvable." }, { status: 404 }) };
  }

  if (target.role === "super_admin" && session.role !== "super_admin") {
    return { error: NextResponse.json({ message: "Accès refusé." }, { status: 403 }) };
  }

  return { userId };
}

export async function POST(request: Request, context: { params: Promise<{ userId: string }> }) {
  const { userId, error } = await editableTarget(context);

  if (error) {
    return error;
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ message: "Photo manquante." }, { status: 400 });
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json({ message: "Utilisez une image JPG, PNG ou WebP." }, { status: 400 });
  }

  if (file.size > MAX_AVATAR_SIZE) {
    return NextResponse.json({ message: "La photo est trop lourde." }, { status: 400 });
  }

  const config = workerConfig();
  const body = new FormData();

  body.set("userId", userId);
  body.set("file", file);

  const response = await fetch(`${config.url}/v1/users/avatar`, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.secret}` },
    body,
  });

  if (!response.ok) {
    return NextResponse.json({ message: "Impossible d’enregistrer la photo." }, { status: response.status });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, context: { params: Promise<{ userId: string }> }) {
  const { userId, error } = await editableTarget(context);

  if (error) {
    return error;
  }

  const config = workerConfig();

  const response = await fetch(`${config.url}/v1/users/avatar`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${config.secret}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ userId }),
  });

  if (!response.ok) {
    return NextResponse.json({ message: "Impossible de supprimer la photo." }, { status: response.status });
  }

  return NextResponse.json({ ok: true });
}
