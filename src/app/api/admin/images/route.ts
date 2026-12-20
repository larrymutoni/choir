import { NextResponse } from "next/server";
import { z } from "zod";

import { requirePermission } from "@/lib/auth";
import { IMAGE_SLOTS } from "@/lib/constants";
import { dbRequest } from "@/server/db/client";
import { updateSiteContent } from "@/server/content/repository";

const MAX_IMAGE_SIZE = 8 * 1024 * 1024;

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const keySchema = z.object({
  key: z.string().min(1),
  alt_text: z.string().trim().max(300).optional().default(""),
});

function slotExists(key: string) {
  return IMAGE_SLOTS.some((slot) => slot.key === key);
}

function workerUrl(key: string) {
  const baseUrl = process.env.DB_PROXY_URL?.replace(/\/$/, "");

  return `${baseUrl}/v1/public-files/site/${key}`;
}

async function sendToWorker(key: string, method: "PUT" | "DELETE", file?: File) {
  const response = await fetch(workerUrl(key), {
    method,
    headers: {
      Authorization: `Bearer ${process.env.DB_PROXY_SECRET}`,
      ...(file ? { "Content-Type": file.type } : {}),
    },
    body: file ? await file.arrayBuffer() : undefined,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Worker storage failed: ${response.status}`);
  }
}

export async function POST(request: Request) {
  await requirePermission("images");

  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ message: "Choisissez une image." }, { status: 400 });
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { message: "Format accepté : JPG, PNG ou WebP." },
      { status: 400 },
    );
  }

  if (file.size > MAX_IMAGE_SIZE) {
    return NextResponse.json(
      { message: "L’image ne doit pas dépasser 8 Mo." },
      { status: 400 },
    );
  }

  const parsed = keySchema.safeParse({
    key: formData.get("key"),
    alt_text: formData.get("alt_text") ?? "",
  });

  if (!parsed.success || !slotExists(parsed.data.key)) {
    return NextResponse.json(
      { message: "Emplacement d’image introuvable." },
      { status: 404 },
    );
  }

  try {
    await sendToWorker(parsed.data.key, "PUT", file);

    await updateSiteContent([
      { key: `image_${parsed.data.key}_version`, value: new Date().toISOString() },
      { key: `image_${parsed.data.key}_alt`, value: parsed.data.alt_text },
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Image upload failed:", error);

    return NextResponse.json(
      { message: "Impossible d’enregistrer l’image." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  await requirePermission("images");

  const parsed = keySchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success || !slotExists(parsed.data.key)) {
    return NextResponse.json(
      { message: "Emplacement d’image introuvable." },
      { status: 404 },
    );
  }

  await updateSiteContent([
    { key: `image_${parsed.data.key}_alt`, value: parsed.data.alt_text },
  ]);

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  await requirePermission("images");

  const parsed = keySchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success || !slotExists(parsed.data.key)) {
    return NextResponse.json(
      { message: "Emplacement d’image introuvable." },
      { status: 404 },
    );
  }

  try {
    await sendToWorker(parsed.data.key, "DELETE");

    await updateSiteContent([
      { key: `image_${parsed.data.key}_version`, value: "" },
      { key: `image_${parsed.data.key}_alt`, value: "" },
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Image delete failed:", error);

    return NextResponse.json(
      { message: "Impossible de supprimer l’image." },
      { status: 500 },
    );
  }
}
