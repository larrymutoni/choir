import { NextResponse } from "next/server";

import { documentsSession, errorResponse } from "@/server/documents/access";
import { createResourceUploadToken, getResourceWorkerUrl } from "@/server/resources/access-token";

export const runtime = "nodejs";

export async function POST() {
  const { session, error } = await documentsSession(true);

  if (error) {
    return error;
  }

  try {
    const token = createResourceUploadToken(session.user_id);

    return NextResponse.json({
      uploadUrl: `${getResourceWorkerUrl()}/v1/resource-upload?token=${encodeURIComponent(token)}`,
    });
  } catch (cause) {
    return errorResponse(cause, "Impossible de préparer l’envoi.");
  }
}
