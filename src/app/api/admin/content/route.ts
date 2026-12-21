import { NextResponse } from "next/server";
import { z } from "zod";

import { requirePermission } from "@/lib/auth";
import { formatUpdateDate, PRIVACY_DATE_KEYS } from "@/lib/privacy-policy";
import { updateSiteContent } from "@/server/content/repository";

const PROTECTED_PREFIXES = ["maintenance_"];

const updateContentSchema = z.object({
  items: z.array(
    z.object({
      key: z.string().min(1),
      value: z.string(),
    }),
  ),
});

export async function PUT(request: Request) {
  await requirePermission("content");

  const body = await request.json();
  const parsed = updateContentSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Données de contenu invalides.",
      },
      {
        status: 400,
      },
    );
  }

  const items = parsed.data.items.filter(
    (item) =>
      !PROTECTED_PREFIXES.some((prefix) =>
        item.key.startsWith(prefix),
      ) &&
      !Object.values(PRIVACY_DATE_KEYS).includes(item.key),
  );

  const today = formatUpdateDate(new Date());

  for (const item of parsed.data.items) {
    const dateKey = PRIVACY_DATE_KEYS[item.key];

    if (dateKey) {
      items.push({ key: dateKey, value: today });
    }
  }

  try {
    await updateSiteContent(
      items,
    );

    return NextResponse.json({
      ok: true,
      message: "Contenu enregistré.",
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        message:
          "Impossible d’enregistrer le contenu.",
      },
      {
        status: 500,
      },
    );
  }
}
